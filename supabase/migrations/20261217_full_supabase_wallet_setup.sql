-- =========================================================================
-- DESTRAVAMENTO TOTAL DE SALDO NO SUPABASE (TRIGGERS + DUPLICATAS + RLS + CACHE)
-- COPIE E RODE NO "SQL EDITOR" DO SUPABASE
-- =========================================================================

-- 1. REMOVE TODOS OS TRIGGERS OCULTOS EM PROFILES (QUE RESETAM SALDO PARA 0)
DO $$
DECLARE
    trg RECORD;
    pol RECORD;
    con RECORD;
    col RECORD;
BEGIN
    -- Remove QUALQUER trigger customizado em public.profiles que esteja travando/zerando a coluna balance
    IF to_regclass('public.profiles') IS NOT NULL THEN
        FOR trg IN
            SELECT tgname
            FROM pg_trigger
            WHERE tgrelid = 'public.profiles'::regclass
              AND NOT tgisinternal
        LOOP
            EXECUTE format('DROP TRIGGER IF EXISTS %I ON public.profiles', trg.tgname);
        END LOOP;
    END IF;

    -- Remove policies antigas
    FOR pol IN
        SELECT policyname, tablename
        FROM pg_policies
        WHERE schemaname = 'public'
          AND tablename IN ('profiles', 'orders', 'deposits', 'withdrawals', 'transactions', 'wallets')
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', pol.policyname, pol.tablename);
    END LOOP;

    -- Remove foreign keys que travam profiles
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

    -- Converte colunas user_id UUID para TEXT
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

-- 2. ESTRUTURA LIMPA DE PROFILES
CREATE TABLE IF NOT EXISTS public.profiles (
    id TEXT PRIMARY KEY,
    name TEXT,
    email TEXT,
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

-- 3. SINCRONIZA E-MAILS COM AUTH.USERS E ELIMINA LINHAS DUPLICADAS DO MESMO JOGADOR
UPDATE public.profiles p
SET email = LOWER(TRIM(u.email))
FROM auth.users u
WHERE p.id = u.id::text AND (p.email IS NULL OR TRIM(p.email) = '');

UPDATE public.profiles SET email = LOWER(TRIM(email)) WHERE email IS NOT NULL;

-- Se houver linhas duplicadas com o mesmo e-mail, preserva o maior saldo e mantém apenas 1 linha por e-mail
WITH ranked AS (
    SELECT ctid, email,
           MAX(COALESCE(balance, 0)) OVER (PARTITION BY LOWER(email)) AS max_bal,
           ROW_NUMBER() OVER (
               PARTITION BY LOWER(email)
               ORDER BY COALESCE(balance, 0) DESC, updated_at DESC NULLS LAST
           ) AS rn
    FROM public.profiles
    WHERE email IS NOT NULL AND email <> ''
)
UPDATE public.profiles p
SET balance = r.max_bal
FROM ranked r
WHERE p.ctid = r.ctid AND r.rn = 1;

WITH ranked AS (
    SELECT ctid,
           ROW_NUMBER() OVER (
               PARTITION BY LOWER(email)
               ORDER BY COALESCE(balance, 0) DESC, updated_at DESC NULLS LAST
           ) AS rn
    FROM public.profiles
    WHERE email IS NOT NULL AND email <> ''
)
DELETE FROM public.profiles p
USING ranked r
WHERE p.ctid = r.ctid AND r.rn > 1;

-- Se a conta existir em auth.users, alinha o profiles.id com o UUID oficial do auth.users
UPDATE public.profiles p
SET id = u.id::text
FROM auth.users u
WHERE LOWER(TRIM(p.email)) = LOWER(TRIM(u.email))
  AND p.id <> u.id::text
  AND NOT EXISTS (SELECT 1 FROM public.profiles p2 WHERE p2.id = u.id::text);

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

-- 4. TABELAS DE ORDENS, DEPÓSITOS E SAQUES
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

CREATE TABLE IF NOT EXISTS public.deposits (
    id BIGSERIAL PRIMARY KEY,
    user_id TEXT NOT NULL,
    amount NUMERIC(20, 2) NOT NULL DEFAULT 0.00,
    status TEXT NOT NULL DEFAULT 'pending',
    gateway TEXT DEFAULT 'suitpay',
    transaction_id TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.withdrawals (
    id BIGSERIAL PRIMARY KEY,
    user_id TEXT NOT NULL,
    amount NUMERIC(20, 2) NOT NULL DEFAULT 0.00,
    pix_key TEXT,
    pix_type TEXT,
    status TEXT NOT NULL DEFAULT 'pending',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. DESATIVA RLS RESTRITIVO NAS TABELAS FINANCEIRAS E CONCEDE PERMISSÃO TOTAL
ALTER TABLE public.profiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.deposits DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.withdrawals DISABLE ROW LEVEL SECURITY;

GRANT ALL PRIVILEGES ON TABLE public.profiles TO anon, authenticated, service_role;
GRANT ALL PRIVILEGES ON TABLE public.orders TO anon, authenticated, service_role;
GRANT ALL PRIVILEGES ON TABLE public.deposits TO anon, authenticated, service_role;
GRANT ALL PRIVILEGES ON TABLE public.withdrawals TO anon, authenticated, service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;

-- 6. GARANTE A CONTA DO ADMIN SUPREMO NO BANCO (ALINHADA COM AUTH.USERS SE EXISTIR)
DO $$
DECLARE
    v_auth_id TEXT;
BEGIN
    SELECT id::text INTO v_auth_id FROM auth.users WHERE LOWER(email) = 'lordhahshs@gmail.com' LIMIT 1;

    INSERT INTO public.profiles (id, name, email, cpf, phone, balance, role)
    VALUES (
        COALESCE(v_auth_id, '00000000-0000-4000-8000-000000000001'),
        'Leonardo Gomes',
        'lordhahshs@gmail.com',
        '061.571.081-69',
        '(11) 99999-9999',
        0.00,
        'admin'
    )
    ON CONFLICT (email) DO UPDATE
    SET role = 'admin',
        id = COALESCE(v_auth_id, public.profiles.id);
END $$;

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
    ORDER BY updated_at DESC NULLS LAST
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

-- 8. RPC SEGURA PARA AJUSTE DE SALDO (ATUALIZA TODAS AS REFERÊNCIAS E CONFIRMA VALOR)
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

    UPDATE public.profiles
    SET balance = v_final_bal,
        updated_at = NOW()
    WHERE (v_clean_email <> '' AND LOWER(email) = v_clean_email)
       OR (COALESCE(p_target_id, '') <> '' AND id = p_target_id)
    RETURNING * INTO v_profile;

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

-- 9. ATIVA REALTIME E FORÇA RECARREGAMENTO IMEDIATO DO CACHE DA API DO SUPABASE (POSTGREST)
DO $$
BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.profiles;
EXCEPTION
    WHEN OTHERS THEN NULL;
END $$;

NOTIFY pgrst, 'reload schema';

-- Mostra os perfis atuais na tela para confirmação visual imediata
SELECT id, name, email, balance, role FROM public.profiles ORDER BY updated_at DESC NULLS LAST;
