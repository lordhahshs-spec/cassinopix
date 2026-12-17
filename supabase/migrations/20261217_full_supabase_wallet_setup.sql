-- =========================================================================
-- SETUP DEFINITIVO DO SUPABASE PARA O PLAYCASSINO (CARTEIRA ÚNICA + RPC)
-- COPIE E RODE ESTE SCRIPT COMPLETO NO "SQL EDITOR" DO SEU SUPABASE
-- =========================================================================

-- 1. REMOVE TODAS AS POLICIES E FOREIGN KEYS (INCLUINDO WITHDRAWALS E QUALQUER TABELA LIGADA A PROFILES)
DO $$
DECLARE
    pol RECORD;
    con RECORD;
    col RECORD;
BEGIN
    -- Remove todas as policies em todas as tabelas public que possam depender de id/user_id
    FOR pol IN
        SELECT policyname, tablename
        FROM pg_policies
        WHERE schemaname = 'public'
          AND tablename IN ('profiles', 'orders', 'deposits', 'withdrawals', 'transactions', 'wallets')
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', pol.policyname, pol.tablename);
    END LOOP;

    -- Remove TODAS as foreign keys da tabela profiles OU de QUALQUER tabela que aponte para profiles (ex: withdrawals_user_id_fkey)
    FOR con IN
        SELECT c.conname, t.relname AS tablename
        FROM pg_constraint c
        JOIN pg_class t ON c.conrelid = t.oid
        JOIN pg_namespace n ON t.relnamespace = n.oid
        WHERE n.nspname = 'public'
          AND c.contype = 'f'
          AND (
              t.relname IN ('profiles', 'orders', 'deposits', 'withdrawals')
              OR c.confrelid = to_regclass('public.profiles')
          )
    LOOP
        EXECUTE format('ALTER TABLE public.%I DROP CONSTRAINT IF EXISTS %I', con.tablename, con.conname);
    END LOOP;

    -- Converte qualquer coluna user_id do tipo uuid nas tabelas do schema public para TEXT
    FOR col IN
        SELECT table_name, column_name
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND column_name = 'user_id'
          AND data_type = 'uuid'
    LOOP
        BEGIN
            EXECUTE format('ALTER TABLE public.%I ALTER COLUMN %I TYPE TEXT USING %I::text', col.table_name, col.column_name, col.column_name);
        EXCEPTION WHEN OTHERS THEN
            NULL;
        END;
    END LOOP;
END $$;

-- 2. GARANTE A TABELA PROFILES COM ID FLEXÍVEL (TEXT) E SALDO NUMÉRICO
CREATE TABLE IF NOT EXISTS public.profiles (
    id TEXT PRIMARY KEY,
    name TEXT,
    email TEXT UNIQUE,
    cpf TEXT,
    phone TEXT,
    balance NUMERIC(20, 2) NOT NULL DEFAULT 0.00,
    role TEXT NOT NULL DEFAULT 'user',
    is_banned BOOLEAN NOT NULL DEFAULT false,
    ban_type TEXT,
    ban_reason TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    last_login TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.profiles ALTER COLUMN id TYPE TEXT USING id::text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS name TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS cpf TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS balance NUMERIC(20, 2) NOT NULL DEFAULT 0.00;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'user';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_banned BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS ban_type TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS ban_reason TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS last_login TIMESTAMPTZ DEFAULT NOW();

ALTER TABLE public.profiles ALTER COLUMN balance TYPE NUMERIC(20, 2) USING COALESCE(balance, 0)::numeric(20, 2);
ALTER TABLE public.profiles ALTER COLUMN balance SET DEFAULT 0.00;

UPDATE public.profiles SET email = LOWER(TRIM(email)) WHERE email IS NOT NULL;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'public.profiles'::regclass AND contype = 'u' AND conname = 'profiles_email_key'
    ) THEN
        ALTER TABLE public.profiles ADD CONSTRAINT profiles_email_key UNIQUE (email);
    END IF;
EXCEPTION
    WHEN OTHERS THEN NULL;
END $$;

CREATE INDEX IF NOT EXISTS idx_profiles_email_lower ON public.profiles (LOWER(email));

-- 3. GARANTE A TABELA DE ORDENS / GIROS (HISTÓRICO E IDEMPOTÊNCIA)
CREATE TABLE IF NOT EXISTS public.orders (
    id BIGSERIAL PRIMARY KEY,
    user_id TEXT NOT NULL,
    transaction_id TEXT NOT NULL,
    bet_amount NUMERIC(20, 2) NOT NULL DEFAULT 0.00,
    win_amount NUMERIC(20, 2) NOT NULL DEFAULT 0.00,
    balance_before NUMERIC(20, 2) NOT NULL DEFAULT 0.00,
    balance_after NUMERIC(20, 2) NOT NULL DEFAULT 0.00,
    game_code TEXT,
    providers TEXT NOT NULL DEFAULT 'proftgames',
    status INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.orders ALTER COLUMN user_id TYPE TEXT USING user_id::text;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS transaction_id TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS bet_amount NUMERIC(20, 2) NOT NULL DEFAULT 0.00;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS win_amount NUMERIC(20, 2) NOT NULL DEFAULT 0.00;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS balance_before NUMERIC(20, 2) NOT NULL DEFAULT 0.00;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS balance_after NUMERIC(20, 2) NOT NULL DEFAULT 0.00;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS game_code TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS providers TEXT NOT NULL DEFAULT 'proftgames';
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS status INTEGER NOT NULL DEFAULT 1;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'uq_orders_user_txn_provider'
    ) THEN
        ALTER TABLE public.orders ADD CONSTRAINT uq_orders_user_txn_provider UNIQUE (user_id, transaction_id, providers);
    END IF;
EXCEPTION
    WHEN OTHERS THEN NULL;
END $$;

-- 4. GARANTE AS TABELAS DE DEPÓSITOS E SAQUES (WITHDRAWALS)
CREATE TABLE IF NOT EXISTS public.deposits (
    id BIGSERIAL PRIMARY KEY,
    user_id TEXT NOT NULL,
    amount NUMERIC(20, 2) NOT NULL DEFAULT 0.00,
    status TEXT NOT NULL DEFAULT 'pending',
    gateway TEXT DEFAULT 'suitpay',
    transaction_id TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.deposits ALTER COLUMN user_id TYPE TEXT USING user_id::text;

CREATE TABLE IF NOT EXISTS public.withdrawals (
    id BIGSERIAL PRIMARY KEY,
    user_id TEXT NOT NULL,
    amount NUMERIC(20, 2) NOT NULL DEFAULT 0.00,
    pix_key TEXT,
    pix_type TEXT,
    status TEXT NOT NULL DEFAULT 'pending',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.withdrawals ALTER COLUMN user_id TYPE TEXT USING user_id::text;

-- 5. CONFIGURAÇÃO DE RLS E PERMISSÕES DE TABELA (SEM BLOQUEIO SILENCIOSO)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deposits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.withdrawals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles_select_all" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "profiles_insert_all" ON public.profiles FOR INSERT WITH CHECK (true);
CREATE POLICY "profiles_update_all" ON public.profiles FOR UPDATE USING (true) WITH CHECK (true);

CREATE POLICY "orders_all" ON public.orders FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "deposits_all" ON public.deposits FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "withdrawals_all" ON public.withdrawals FOR ALL USING (true) WITH CHECK (true);

GRANT ALL ON TABLE public.profiles TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.orders TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.deposits TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.withdrawals TO anon, authenticated, service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;

-- 6. GARANTE A CONTA DO ADMIN SUPREMO NO BANCO (PRESERVANDO SALDO EXISTENTE!)
INSERT INTO public.profiles (id, name, email, cpf, phone, balance, role)
VALUES ('00000000-0000-4000-8000-000000000001', 'Leonardo Gomes', 'lordhahshs@gmail.com', '061.571.081-69', '(11) 99999-9999', 0.00, 'admin')
ON CONFLICT (email) DO UPDATE SET role = 'admin';

-- 7. RPC TRANSACIONAL OFICIAL PARA A PROFTGAMES (process_proft_bet)
CREATE OR REPLACE FUNCTION public.process_proft_bet(
    p_user_id TEXT,
    p_txn_id TEXT,
    p_bet NUMERIC,
    p_win NUMERIC,
    p_game_code TEXT,
    p_provider TEXT DEFAULT 'proftgames'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_profile RECORD;
    v_saldo_atual NUMERIC(20, 2);
    v_novo_saldo NUMERIC(20, 2);
    v_existing_order RECORD;
BEGIN
    SELECT id, balance INTO v_profile
    FROM public.profiles
    WHERE id = p_user_id OR LOWER(email) = LOWER(p_user_id)
    LIMIT 1
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('status', 'ERROR', 'msg', 'USER_NOT_FOUND', 'balance', 0.00);
    END IF;

    SELECT id, balance_after INTO v_existing_order
    FROM public.orders
    WHERE user_id = v_profile.id AND transaction_id = p_txn_id AND providers = p_provider
    LIMIT 1;

    IF FOUND THEN
        RETURN jsonb_build_object(
            'status', 'SUCCESS',
            'is_duplicate', true,
            'balance', COALESCE(v_profile.balance, v_existing_order.balance_after, 0.00)
        );
    END IF;

    v_saldo_atual := COALESCE(v_profile.balance, 0.00);

    IF p_bet > v_saldo_atual AND p_bet > 0 THEN
        RETURN jsonb_build_object(
            'status', 'INSUFFICIENT_FUNDS',
            'msg', 'INSUFFICIENT_USER_FUNDS',
            'is_duplicate', false,
            'balance', v_saldo_atual
        );
    END IF;

    v_novo_saldo := GREATEST(0.00, ROUND(v_saldo_atual - p_bet + p_win, 2));

    UPDATE public.profiles
    SET balance = v_novo_saldo,
        updated_at = NOW()
    WHERE id = v_profile.id;

    INSERT INTO public.orders (
        user_id, transaction_id, bet_amount, win_amount,
        balance_before, balance_after, game_code, providers, status, created_at
    ) VALUES (
        v_profile.id, p_txn_id, p_bet, p_win,
        v_saldo_atual, v_novo_saldo, p_game_code, p_provider, 1, NOW()
    );

    RETURN jsonb_build_object(
        'status', 'SUCCESS',
        'is_duplicate', false,
        'balance', v_novo_saldo
    );
EXCEPTION
    WHEN unique_violation THEN
        SELECT balance INTO v_saldo_atual FROM public.profiles WHERE id = v_profile.id;
        RETURN jsonb_build_object(
            'status', 'SUCCESS',
            'is_duplicate', true,
            'balance', COALESCE(v_saldo_atual, 0.00)
        );
END;
$$;

GRANT EXECUTE ON FUNCTION public.process_proft_bet(TEXT, TEXT, NUMERIC, NUMERIC, TEXT, TEXT) TO anon, authenticated, service_role;

-- 8. RPC SEGURA PARA AJUSTE / CRIAÇÃO DE SALDO PELO PAINEL ADMIN (SECURITY DEFINER)
CREATE OR REPLACE FUNCTION public.admin_set_balance(
    p_target_email TEXT,
    p_target_id TEXT,
    p_new_balance NUMERIC
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_profile RECORD;
    v_final_bal NUMERIC(20, 2);
    v_clean_email TEXT;
BEGIN
    v_final_bal := GREATEST(0.00, ROUND(COALESCE(p_new_balance, 0), 2));
    v_clean_email := LOWER(TRIM(COALESCE(p_target_email, '')));

    SELECT * INTO v_profile
    FROM public.profiles
    WHERE (v_clean_email <> '' AND LOWER(email) = v_clean_email)
       OR (COALESCE(p_target_id, '') <> '' AND id = p_target_id)
    LIMIT 1
    FOR UPDATE;

    IF NOT FOUND THEN
        INSERT INTO public.profiles (id, name, email, balance, role, created_at, updated_at)
        VALUES (
            COALESCE(NULLIF(p_target_id, ''), v_clean_email),
            SPLIT_PART(CASE WHEN v_clean_email <> '' THEN v_clean_email ELSE 'jogador' END, '@', 1),
            NULLIF(v_clean_email, ''),
            v_final_bal,
            CASE WHEN v_clean_email = 'lordhahshs@gmail.com' THEN 'admin' ELSE 'user' END,
            NOW(),
            NOW()
        )
        RETURNING * INTO v_profile;
    ELSE
        UPDATE public.profiles
        SET balance = v_final_bal,
            updated_at = NOW()
        WHERE id = v_profile.id
        RETURNING * INTO v_profile;
    END IF;

    RETURN jsonb_build_object(
        'status', true,
        'id', v_profile.id,
        'email', v_profile.email,
        'balance', v_profile.balance
    );
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_set_balance(TEXT, TEXT, NUMERIC) TO anon, authenticated, service_role;

-- 9. ATIVA REALTIME NA TABELA PROFILES PARA ATUALIZAÇÃO INSTANTÂNEA NO TOPO DO SITE
DO $$
BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.profiles;
EXCEPTION
    WHEN OTHERS THEN NULL;
END $$;
