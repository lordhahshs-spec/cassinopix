-- =========================================================================
-- GLADEPAY (PIX) — ESTRUTURA DE DEPÓSITOS + RPC DE CRÉDITO ATÔMICO/IDEMPOTENTE
-- Compatível com o schema real de public.deposits (id uuid, user_id, amount,
-- status, gateway, created_at...). Idempotente: pode ser executado novamente.
-- =========================================================================

-- 1. Colunas da cobrança GladePay na tabela de depósitos já existente
ALTER TABLE public.deposits ADD COLUMN IF NOT EXISTS public_id TEXT;
ALTER TABLE public.deposits ADD COLUMN IF NOT EXISTS tx_id TEXT;
ALTER TABLE public.deposits ADD COLUMN IF NOT EXISTS qr_code_text TEXT;
ALTER TABLE public.deposits ADD COLUMN IF NOT EXISTS qr_code_url TEXT;
ALTER TABLE public.deposits ADD COLUMN IF NOT EXISTS amount_cents BIGINT;
ALTER TABLE public.deposits ADD COLUMN IF NOT EXISTS paid_at TIMESTAMPTZ;
ALTER TABLE public.deposits ADD COLUMN IF NOT EXISTS credited_at TIMESTAMPTZ;
ALTER TABLE public.deposits ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- 2. public_id único (quando presente) — evita duas linhas vinculadas à mesma cobrança
CREATE UNIQUE INDEX IF NOT EXISTS uq_deposits_gladepay_public_id
    ON public.deposits (public_id)
    WHERE public_id IS NOT NULL;

-- 3. RPC transacional: credita o saldo UMA única vez por depósito
--    - Localiza o depósito por public_id (preferencial) ou pelo id (uuid = reference enviada à GladePay)
--    - Bloqueia a linha do depósito (FOR UPDATE) contra notificações duplicadas concorrentes
--    - Só credita se o depósito ainda estiver 'pending'
--    - Bloqueia a linha do perfil (FOR UPDATE) para não perder saldo em concorrência
CREATE OR REPLACE FUNCTION public.credit_gladepay_deposit(
    p_reference TEXT,
    p_public_id TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_dep RECORD;
    v_profile RECORD;
    v_status TEXT;
    v_new_balance NUMERIC(20, 2);
BEGIN
    SELECT * INTO v_dep
    FROM public.deposits
    WHERE gateway = 'gladepay'
      AND (
          (p_public_id IS NOT NULL AND public_id = p_public_id)
          OR (p_reference IS NOT NULL AND id::text = p_reference)
      )
    ORDER BY created_at DESC
    LIMIT 1
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('status', 'NOT_FOUND');
    END IF;

    v_status := LOWER(COALESCE(v_dep.status, 'pending'));

    IF v_status IN ('settled', 'paid', 'completed', 'credited') THEN
        SELECT balance INTO v_profile
        FROM public.profiles
        WHERE id::text = v_dep.user_id::text
        LIMIT 1;
        RETURN jsonb_build_object(
            'status', 'DUPLICATE',
            'duplicate', true,
            'balance', COALESCE(v_profile.balance, 0.00)
        );
    END IF;

    IF v_status <> 'pending' THEN
        -- Ex.: depósito marcado como 'failed' (cobrança não gerada) não deve ser creditado
        RETURN jsonb_build_object('status', 'INVALID_STATUS', 'deposit_status', v_status);
    END IF;

    SELECT id, balance INTO v_profile
    FROM public.profiles
    WHERE id::text = v_dep.user_id::text
    LIMIT 1
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('status', 'USER_NOT_FOUND');
    END IF;

    v_new_balance := ROUND(COALESCE(v_profile.balance, 0.00) + COALESCE(v_dep.amount, 0.00), 2);

    UPDATE public.profiles
    SET balance = v_new_balance,
        updated_at = NOW()
    WHERE id = v_profile.id;

    UPDATE public.deposits
    SET status = 'settled',
        public_id = COALESCE(p_public_id, public_id),
        paid_at = COALESCE(paid_at, NOW()),
        credited_at = NOW(),
        updated_at = NOW()
    WHERE id = v_dep.id;

    RETURN jsonb_build_object(
        'status', 'CREDITED',
        'credited', true,
        'user_id', v_dep.user_id,
        'amount', COALESCE(v_dep.amount, 0.00),
        'balance', v_new_balance
    );
END;
$$;

REVOKE ALL ON FUNCTION public.credit_gladepay_deposit(TEXT, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.credit_gladepay_deposit(TEXT, TEXT) FROM anon;
REVOKE ALL ON FUNCTION public.credit_gladepay_deposit(TEXT, TEXT) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.credit_gladepay_deposit(TEXT, TEXT) TO service_role;

NOTIFY pgrst, 'reload schema';
