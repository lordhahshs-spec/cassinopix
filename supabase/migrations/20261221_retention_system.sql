-- =========================================================================
-- PLAYCASSINO — SISTEMA DE RETENÇÃO (ROLETA DIÁRIA + BÔNUS DE LOGIN DIÁRIO)
-- Migration incremental e idempotente (pode ser executada mais de uma vez).
--
-- NÃO ALTERA: profiles.balance, public.deposits, public.withdrawals,
--             public.orders, public.process_proft_bet, credit_gladepay_deposit.
--
-- ÚNICA alteração em tabela existente:
--   ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS bonus_balance ...
--   (saldo PROMOCIONAL separado do saldo real/sacável)
--
-- Schema real assumido (confirmado):
--   profiles.id        UUID      | profiles.is_banned BOOLEAN
--   profiles.updated_at TIMESTAMPTZ
--   deposits.id        UUID      | deposits.user_id    UUID
--   deposits.amount    NUMERIC   | deposits.status     TEXT
--   deposits.created_at TIMESTAMPTZ | deposits.paid_at TIMESTAMPTZ
--
-- Executar no SQL Editor do Supabase.
-- =========================================================================

BEGIN;

-- -------------------------------------------------------------------------
-- 0. SALDO PROMOCIONAL SEPARADO (aditivo, não destrutivo)
-- -------------------------------------------------------------------------
ALTER TABLE public.profiles
    ADD COLUMN IF NOT EXISTS bonus_balance NUMERIC(20, 2) NOT NULL DEFAULT 0.00;

-- -------------------------------------------------------------------------
-- 1. CONFIGURAÇÕES (linha única id = 1)
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.retention_settings (
    id                              SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),

    -- Roleta
    roulette_enabled                BOOLEAN NOT NULL DEFAULT TRUE,
    roulette_min_deposit            NUMERIC(20, 2) NOT NULL DEFAULT 25.00,
    roulette_interval_hours         INTEGER NOT NULL DEFAULT 24,
    roulette_boost_enabled          BOOLEAN NOT NULL DEFAULT TRUE,
    roulette_boost_threshold        NUMERIC(20, 2) NOT NULL DEFAULT 50.00,
    roulette_boost_factor           NUMERIC(12, 4) NOT NULL DEFAULT 2.0000,
    roulette_boost_validity_hours   INTEGER NOT NULL DEFAULT 0,      -- 0 = sem expiração
    roulette_show_probabilities     BOOLEAN NOT NULL DEFAULT TRUE,

    -- Bônus de login diário
    -- REGRA DE TOLERÂNCIA (daily_bonus_window_hours):
    --   A próxima coleta é liberada em last_claim_at + daily_bonus_interval_hours (24h).
    --   O usuário ainda pode coletar dentro da tolerância de daily_bonus_window_hours (24h)
    --   após essa liberação, mantendo a sequência do dia seguinte.
    --   Com intervalo = 24h e tolerância = 24h, a sequência reinicia no dia 1
    --   APROXIMADAMENTE 48H APÓS A ÚLTIMA COLETA (24h + 24h) caso o usuário não volte.
    daily_bonus_enabled             BOOLEAN NOT NULL DEFAULT TRUE,
    daily_bonus_interval_hours      INTEGER NOT NULL DEFAULT 24,
    daily_bonus_window_hours        INTEGER NOT NULL DEFAULT 24,     -- tolerância após a janela de 24h
    daily_bonus_reset_on_miss       BOOLEAN NOT NULL DEFAULT TRUE,   -- perdeu a janela => volta ao dia 1

    updated_at                      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_retention_boost_factor CHECK (roulette_boost_factor > 0),
    CONSTRAINT chk_retention_intervals CHECK (roulette_interval_hours > 0 AND daily_bonus_interval_hours > 0)
);

INSERT INTO public.retention_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

-- -------------------------------------------------------------------------
-- 2. PRÊMIOS DA ROLETA (8 segmentos, peso configurável pelo administrador)
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.roulette_prizes (
    id                BIGSERIAL PRIMARY KEY,
    code              TEXT NOT NULL UNIQUE,
    label             TEXT NOT NULL,
    prize_type        TEXT NOT NULL DEFAULT 'bonus',      -- 'bonus' | 'physical'
    amount            NUMERIC(20, 2) NOT NULL DEFAULT 0.00,
    weight            NUMERIC(12, 6) NOT NULL DEFAULT 0,  -- peso relativo (soma deve ser 100 no painel)
    is_active         BOOLEAN NOT NULL DEFAULT TRUE,
    is_boost_exempt   BOOLEAN NOT NULL DEFAULT FALSE,     -- TRUE => peso NÃO é multiplicado na chance dobrada
    stock             INTEGER,                            -- NULL = ilimitado
    position          SMALLINT NOT NULL DEFAULT 0,
    color             TEXT,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_roulette_prize_type CHECK (prize_type IN ('bonus', 'physical')),
    CONSTRAINT chk_roulette_prize_weight CHECK (weight >= 0),
    CONSTRAINT chk_roulette_prize_amount CHECK (
        (prize_type = 'bonus' AND amount > 0) OR (prize_type = 'physical' AND amount = 0)
    ),
    CONSTRAINT chk_roulette_prize_stock CHECK (stock IS NULL OR stock >= 0)
);

CREATE INDEX IF NOT EXISTS idx_roulette_prizes_active
    ON public.roulette_prizes (is_active, position, id);

-- Seed inicial (8 prêmios; soma dos pesos = 100)
INSERT INTO public.roulette_prizes (code, label, prize_type, amount, weight, is_active, is_boost_exempt, position)
VALUES
    ('bonus_1',           'R$ 1,00',            'bonus',    1.00,  45.000000, TRUE, TRUE,  1),
    ('bonus_2',           'R$ 2,00',            'bonus',    2.00,  25.000000, TRUE, FALSE, 2),
    ('bonus_3',           'R$ 3,00',            'bonus',    3.00,  15.000000, TRUE, FALSE, 3),
    ('bonus_5',           'R$ 5,00',            'bonus',    5.00,   8.000000, TRUE, FALSE, 4),
    ('bonus_10',          'R$ 10,00',           'bonus',   10.00,   4.000000, TRUE, FALSE, 5),
    ('bonus_25',          'R$ 25,00',           'bonus',   25.00,   2.000000, TRUE, FALSE, 6),
    ('bonus_50',          'R$ 50,00',           'bonus',   50.00,   0.900000, TRUE, FALSE, 7),
    ('iphone_18_pro_max', 'iPhone 18 Pro Max',  'physical', 0.00,   0.100000, TRUE, FALSE, 8)
ON CONFLICT (code) DO NOTHING;

-- -------------------------------------------------------------------------
-- 3. SEQUÊNCIA DO BÔNUS DE LOGIN DIÁRIO (7 dias, valores configuráveis)
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.daily_bonus_days (
    day          SMALLINT PRIMARY KEY CHECK (day BETWEEN 1 AND 7),
    amount       NUMERIC(20, 2) NOT NULL CHECK (amount > 0),
    is_active    BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.daily_bonus_days (day, amount) VALUES
    (1,   3.00),
    (2,   5.00),
    (3,  10.00),
    (4,  15.00),
    (5,  20.00),
    (6,  30.00),
    (7, 100.00)
ON CONFLICT (day) DO NOTHING;

-- -------------------------------------------------------------------------
-- 4. ELEGIBILIDADE DA ROLETA (desbloqueio via depósito confirmado >= mínimo)
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.roulette_eligibility (
    user_id             UUID PRIMARY KEY,
    unlocked_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    unlock_deposit_id   UUID,
    boost_deposit_id    UUID,          -- depósito > limite ainda disponível para 1 giro com chance dobrada
    boost_expires_at    TIMESTAMPTZ,
    boost_used_at       TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_roulette_eligibility_unlock_deposit
    ON public.roulette_eligibility (unlock_deposit_id)
    WHERE unlock_deposit_id IS NOT NULL;

-- Registro de consumo do benefício: 1 depósito só pode conceder chance dobrada UMA vez
CREATE TABLE IF NOT EXISTS public.roulette_boost_uses (
    deposit_id   UUID PRIMARY KEY,
    user_id      UUID NOT NULL,
    spin_id      UUID,
    used_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_roulette_boost_uses_user
    ON public.roulette_boost_uses (user_id, used_at DESC);

-- -------------------------------------------------------------------------
-- 5. HISTÓRICO DE GIROS (auditoria + idempotência por request_id)
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.roulette_spins (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID NOT NULL,
    prize_id            BIGINT NOT NULL REFERENCES public.roulette_prizes (id),
    prize_code          TEXT NOT NULL,
    prize_label         TEXT NOT NULL,
    prize_type          TEXT NOT NULL CHECK (prize_type IN ('bonus', 'physical')),
    amount              NUMERIC(20, 2) NOT NULL DEFAULT 0.00,
    boost_applied       BOOLEAN NOT NULL DEFAULT FALSE,
    weight_multiplier   NUMERIC(12, 4) NOT NULL DEFAULT 1.0000,
    unlock_deposit_id   UUID,
    boost_deposit_id    UUID,
    request_id          TEXT NOT NULL,
    ip                  TEXT,
    probabilities       JSONB,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_roulette_spins_user_request
    ON public.roulette_spins (user_id, request_id);

CREATE INDEX IF NOT EXISTS idx_roulette_spins_user_created
    ON public.roulette_spins (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_roulette_spins_created
    ON public.roulette_spins (created_at DESC);

-- -------------------------------------------------------------------------
-- 6. BÔNUS DE LOGIN DIÁRIO (estado + histórico de coletas)
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.daily_bonus_state (
    user_id             UUID PRIMARY KEY,
    current_day         SMALLINT NOT NULL DEFAULT 1 CHECK (current_day BETWEEN 1 AND 7),
    last_claim_at       TIMESTAMPTZ,
    next_available_at   TIMESTAMPTZ,
    cycle_started_at    TIMESTAMPTZ,
    total_claims        INTEGER NOT NULL DEFAULT 0,
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.daily_bonus_claims (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id       UUID NOT NULL,
    cycle_day     SMALLINT NOT NULL CHECK (cycle_day BETWEEN 1 AND 7),
    amount        NUMERIC(20, 2) NOT NULL CHECK (amount > 0),
    request_id    TEXT NOT NULL,
    ip            TEXT,
    claimed_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_daily_bonus_claims_user_request
    ON public.daily_bonus_claims (user_id, request_id);

CREATE INDEX IF NOT EXISTS idx_daily_bonus_claims_user_claimed
    ON public.daily_bonus_claims (user_id, claimed_at DESC);

-- -------------------------------------------------------------------------
-- 7. PRÊMIOS FÍSICOS (iPhone 18 Pro Max) — validação administrativa
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.physical_prizes (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    spin_id         UUID NOT NULL UNIQUE REFERENCES public.roulette_spins (id),
    user_id         UUID NOT NULL,
    prize_id        BIGINT REFERENCES public.roulette_prizes (id),
    prize_label     TEXT NOT NULL,
    status          TEXT NOT NULL DEFAULT 'pending_review'
                    CHECK (status IN ('pending_review', 'approved', 'shipped', 'delivered', 'cancelled')),
    model           TEXT,
    capacity        TEXT,
    condition       TEXT,
    serial_number   TEXT,
    notes           TEXT,
    tracking_code   TEXT,
    approved_at     TIMESTAMPTZ,
    shipped_at      TIMESTAMPTZ,
    delivered_at    TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_physical_prizes_user
    ON public.physical_prizes (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_physical_prizes_status
    ON public.physical_prizes (status, created_at DESC);

-- -------------------------------------------------------------------------
-- 8. IMPRESSÕES DO POPUP PROMOCIONAL (frequência + relatório de conversão)
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.promo_impressions (
    id              BIGSERIAL PRIMARY KEY,
    user_id         UUID NOT NULL,
    promo           TEXT NOT NULL DEFAULT 'roulette_promo',
    shown_count     INTEGER NOT NULL DEFAULT 1,
    first_shown_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_shown_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    dismissed_at    TIMESTAMPTZ,
    cta_clicked_at  TIMESTAMPTZ,
    converted_at    TIMESTAMPTZ,
    converted_deposit_id UUID,
    UNIQUE (user_id, promo)
);

CREATE INDEX IF NOT EXISTS idx_promo_impressions_promo
    ON public.promo_impressions (promo, last_shown_at DESC);

-- -------------------------------------------------------------------------
-- 9. LEDGER DE BÔNUS (extrato promocional, referência única/idempotência)
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.bonus_ledger (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id        UUID NOT NULL,
    amount         NUMERIC(20, 2) NOT NULL CHECK (amount > 0),
    source         TEXT NOT NULL CHECK (source IN ('roulette', 'daily_bonus', 'manual')),
    ref_type       TEXT NOT NULL,             -- 'roulette_spin' | 'daily_bonus_claim'
    ref_id         TEXT NOT NULL,             -- id do giro / da coleta
    balance_after  NUMERIC(20, 2) NOT NULL DEFAULT 0.00,
    metadata       JSONB,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_bonus_ledger_ref
    ON public.bonus_ledger (ref_type, ref_id);

CREATE INDEX IF NOT EXISTS idx_bonus_ledger_user
    ON public.bonus_ledger (user_id, created_at DESC);

-- -------------------------------------------------------------------------
-- 10. HELPERS E FUNÇÕES RPC (SECURITY DEFINER)
--     O user_id é resolvido SEMPRE no servidor (JWT do Supabase Auth) e as
--     funções só podem ser executadas por service_role — o cliente jamais
--     consegue informar outro user_id ou escolher o prêmio.
-- -------------------------------------------------------------------------

-- 10.1 Número aleatório criptograficamente seguro em [0,1)
--      Fonte: gen_random_uuid() (CSPRNG do PostgreSQL / pg_catalog, 122+ bits de entropia)
CREATE OR REPLACE FUNCTION public.retention_random_unit()
RETURNS NUMERIC
LANGUAGE plpgsql
VOLATILE
SET search_path = pg_catalog, pg_temp
AS $$
DECLARE
    v_bytes BYTEA;
    v_acc   NUMERIC := 0;
    i       INT;
BEGIN
    v_bytes := uuid_send(gen_random_uuid());
    FOR i IN 0..15 LOOP
        v_acc := v_acc * 256 + get_byte(v_bytes, i);
    END LOOP;
    RETURN v_acc / 340282366920938463463374607431768211456::numeric; -- 2^128
END;
$$;

-- 10.2 Crédito de bônus promocional (idempotente, atômico, só incrementa bonus_balance)
CREATE OR REPLACE FUNCTION public.credit_bonus(
    p_user_id  UUID,
    p_amount   NUMERIC,
    p_source   TEXT,
    p_ref_type TEXT,
    p_ref_id   TEXT,
    p_metadata JSONB DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_profile  RECORD;
    v_existing RECORD;
    v_new      NUMERIC(20, 2);
    v_ledger   UUID;
BEGIN
    IF p_user_id IS NULL THEN
        RETURN jsonb_build_object('status', 'INVALID_USER');
    END IF;
    IF p_amount IS NULL OR p_amount <= 0 OR p_amount > 100000 THEN
        RETURN jsonb_build_object('status', 'INVALID_AMOUNT');
    END IF;
    IF COALESCE(TRIM(p_ref_type), '') = '' OR COALESCE(TRIM(p_ref_id), '') = '' THEN
        RETURN jsonb_build_object('status', 'INVALID_REF');
    END IF;

    SELECT id, bonus_balance, is_banned
      INTO v_profile
      FROM public.profiles
     WHERE id = p_user_id
       FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('status', 'USER_NOT_FOUND');
    END IF;
    IF COALESCE(v_profile.is_banned, FALSE) THEN
        RETURN jsonb_build_object('status', 'BANNED');
    END IF;

    -- Idempotência por referência única
    SELECT id, amount INTO v_existing
      FROM public.bonus_ledger
     WHERE ref_type = p_ref_type AND ref_id = p_ref_id
     LIMIT 1;

    IF FOUND THEN
        RETURN jsonb_build_object(
            'status', 'DUPLICATE',
            'duplicate', TRUE,
            'balance_after', COALESCE(v_profile.bonus_balance, 0.00)
        );
    END IF;

    v_new := ROUND(COALESCE(v_profile.bonus_balance, 0.00) + p_amount, 2);

    UPDATE public.profiles
       SET bonus_balance = v_new,
           updated_at = NOW()
     WHERE id = p_user_id;

    INSERT INTO public.bonus_ledger (user_id, amount, source, ref_type, ref_id, balance_after, metadata)
    VALUES (p_user_id, p_amount, p_source, p_ref_type, p_ref_id, v_new, p_metadata)
    RETURNING id INTO v_ledger;

    RETURN jsonb_build_object(
        'status', 'CREDITED',
        'credited', TRUE,
        'ledger_id', v_ledger,
        'amount', p_amount,
        'bonus_balance_after', v_new
    );
EXCEPTION
    WHEN unique_violation THEN
        SELECT bonus_balance INTO v_new FROM public.profiles WHERE id = p_user_id;
        RETURN jsonb_build_object(
            'status', 'DUPLICATE',
            'duplicate', TRUE,
            'balance_after', COALESCE(v_new, 0.00)
        );
END;
$$;

-- 10.3 Giro da roleta (elegibilidade, chance dobrada, sorteio CSPRNG, crédito)
CREATE OR REPLACE FUNCTION public.spin_roulette(
    p_user_id    UUID,
    p_request_id TEXT,
    p_ip         TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_profile      RECORD;
    v_settings     RECORD;
    v_existing     RECORD;
    v_elig         RECORD;
    v_last_at      TIMESTAMPTZ;
    v_next_at      TIMESTAMPTZ;
    v_unlock_dep   RECORD;
    v_boost_dep    RECORD;
    v_boost        BOOLEAN := FALSE;
    v_boost_id     UUID;
    v_boost_avail  UUID;
    v_boost_exp    TIMESTAMPTZ;
    v_total        NUMERIC := 0;
    v_cursor       NUMERIC := 0;
    v_rnd          NUMERIC;
    v_eff          NUMERIC;
    v_prize        RECORD;
    v_selected     public.roulette_prizes%ROWTYPE;
    v_found        BOOLEAN := FALSE;
    v_spin_id      UUID;
    v_probs        JSONB := '[]'::jsonb;
    v_credit       JSONB;
    v_physical_id  UUID;
    v_multiplier   NUMERIC := 1;
    v_next_spin_at TIMESTAMPTZ;
BEGIN
    IF p_user_id IS NULL THEN
        RETURN jsonb_build_object('status', 'INVALID_USER');
    END IF;
    IF COALESCE(TRIM(p_request_id), '') = '' THEN
        RETURN jsonb_build_object('status', 'INVALID_REQUEST');
    END IF;

    -- Serializa requisições concorrentes do mesmo usuário
    SELECT id, email, bonus_balance, is_banned
      INTO v_profile
      FROM public.profiles
     WHERE id = p_user_id
       FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('status', 'USER_NOT_FOUND');
    END IF;
    IF COALESCE(v_profile.is_banned, FALSE) THEN
        RETURN jsonb_build_object('status', 'BANNED');
    END IF;

    -- Idempotência: mesma requisição reenviada devolve o MESMO giro
    SELECT * INTO v_existing
      FROM public.roulette_spins
     WHERE user_id = p_user_id AND request_id = p_request_id
     LIMIT 1;

    IF FOUND THEN
        RETURN jsonb_build_object(
            'status', 'OK',
            'duplicate', TRUE,
            'spin_id', v_existing.id,
            'prize', jsonb_build_object(
                'code', v_existing.prize_code,
                'label', v_existing.prize_label,
                'type', v_existing.prize_type,
                'amount', v_existing.amount
            ),
            'boost_applied', v_existing.boost_applied,
            'created_at', v_existing.created_at,
            'credited', (v_existing.prize_type = 'bonus')
        );
    END IF;

    SELECT * INTO v_settings FROM public.retention_settings WHERE id = 1;
    IF NOT FOUND OR NOT COALESCE(v_settings.roulette_enabled, FALSE) THEN
        RETURN jsonb_build_object('status', 'DISABLED');
    END IF;

    -- Intervalo mínimo entre giros (relógio do servidor)
    SELECT MAX(created_at) INTO v_last_at
      FROM public.roulette_spins
     WHERE user_id = p_user_id;

    IF v_last_at IS NOT NULL THEN
        v_next_at := v_last_at + make_interval(hours => v_settings.roulette_interval_hours);
        IF NOW() < v_next_at THEN
            RETURN jsonb_build_object(
                'status', 'NOT_AVAILABLE',
                'next_available_at', v_next_at
            );
        END IF;
    END IF;

    -- Elegibilidade: desbloqueia com o PRIMEIRO depósito confirmado >= mínimo
    SELECT * INTO v_elig
      FROM public.roulette_eligibility
     WHERE user_id = p_user_id
       FOR UPDATE;

    IF NOT FOUND THEN
        SELECT d.id, d.amount, COALESCE(d.paid_at, d.created_at) AS paid_at
          INTO v_unlock_dep
          FROM public.deposits d
         WHERE d.user_id = p_user_id
           AND LOWER(COALESCE(d.status, '')) IN ('settled', 'paid', 'completed', 'credited')
           AND COALESCE(d.amount, 0) >= v_settings.roulette_min_deposit
         ORDER BY COALESCE(d.paid_at, d.created_at) ASC
         LIMIT 1;

        IF NOT FOUND THEN
            RETURN jsonb_build_object(
                'status', 'NOT_ELIGIBLE',
                'min_deposit', v_settings.roulette_min_deposit
            );
        END IF;

        INSERT INTO public.roulette_eligibility (user_id, unlocked_at, unlock_deposit_id)
        VALUES (p_user_id, NOW(), v_unlock_dep.id)
        ON CONFLICT (user_id) DO NOTHING;

        SELECT * INTO v_elig
          FROM public.roulette_eligibility
         WHERE user_id = p_user_id
           FOR UPDATE;
    END IF;

    -- Chance dobrada: procura depósito confirmado > limite ainda não utilizado
    v_boost_avail := v_elig.boost_deposit_id;
    v_boost_exp   := v_elig.boost_expires_at;

    IF COALESCE(v_settings.roulette_boost_enabled, FALSE) THEN
        IF v_boost_avail IS NULL
           OR (v_boost_exp IS NOT NULL AND NOW() > v_boost_exp) THEN
            SELECT d.id, d.amount, COALESCE(d.paid_at, d.created_at) AS paid_at
              INTO v_boost_dep
              FROM public.deposits d
             WHERE d.user_id = p_user_id
               AND LOWER(COALESCE(d.status, '')) IN ('settled', 'paid', 'completed', 'credited')
               AND COALESCE(d.amount, 0) > v_settings.roulette_boost_threshold
               AND NOT EXISTS (
                   SELECT 1 FROM public.roulette_boost_uses u WHERE u.deposit_id = d.id
               )
             ORDER BY COALESCE(d.paid_at, d.created_at) DESC
             LIMIT 1;

            IF FOUND THEN
                v_boost_avail := v_boost_dep.id;
                v_boost_exp := CASE
                    WHEN COALESCE(v_settings.roulette_boost_validity_hours, 0) > 0
                    THEN v_boost_dep.paid_at + make_interval(hours => v_settings.roulette_boost_validity_hours)
                    ELSE NULL
                END;

                UPDATE public.roulette_eligibility
                   SET boost_deposit_id = v_boost_avail,
                       boost_expires_at = v_boost_exp,
                       boost_used_at = NULL,
                       updated_at = NOW()
                 WHERE user_id = p_user_id;
            ELSE
                v_boost_avail := NULL;
                v_boost_exp := NULL;
            END IF;
        END IF;

        IF v_boost_avail IS NOT NULL
           AND (v_boost_exp IS NULL OR NOW() <= v_boost_exp)
           AND NOT EXISTS (
               SELECT 1 FROM public.roulette_boost_uses u WHERE u.deposit_id = v_boost_avail
           ) THEN
            v_boost := TRUE;
            v_boost_id := v_boost_avail;
            v_multiplier := v_settings.roulette_boost_factor;
        END IF;
    END IF;

    -- Sorteio: pesos efetivos (chance dobrada) + normalização automática
    -- ESTOQUE ATÔMICO: trava as linhas de prêmios físicos com estoque controlado
    -- (ordem fixa por id => sem deadlock). Assim duas transações simultâneas nunca
    -- leem o mesmo estoque e nunca reservam a última unidade duas vezes; prêmios
    -- com stock = 0 já ficam fora da lista de seleção abaixo.
    PERFORM 1
       FROM public.roulette_prizes p
      WHERE p.is_active = TRUE
        AND p.prize_type = 'physical'
        AND p.stock IS NOT NULL
      ORDER BY p.id
        FOR UPDATE;

    FOR v_prize IN
        SELECT * FROM public.roulette_prizes
         WHERE is_active = TRUE AND (stock IS NULL OR stock > 0)
         ORDER BY position, id
    LOOP
        v_eff := CASE
            WHEN v_boost AND NOT COALESCE(v_prize.is_boost_exempt, FALSE)
            THEN v_prize.weight * v_settings.roulette_boost_factor
            ELSE v_prize.weight
        END;
        v_total := v_total + GREATEST(v_eff, 0);
    END LOOP;

    IF v_total <= 0 THEN
        RETURN jsonb_build_object('status', 'NO_PRIZES');
    END IF;

    v_rnd := public.retention_random_unit() * v_total;

    FOR v_prize IN
        SELECT * FROM public.roulette_prizes
         WHERE is_active = TRUE AND (stock IS NULL OR stock > 0)
         ORDER BY position, id
    LOOP
        v_eff := CASE
            WHEN v_boost AND NOT COALESCE(v_prize.is_boost_exempt, FALSE)
            THEN v_prize.weight * v_settings.roulette_boost_factor
            ELSE v_prize.weight
        END;
        v_eff := GREATEST(v_eff, 0);

        v_probs := v_probs || jsonb_build_array(
            jsonb_build_object(
                'code', v_prize.code,
                'label', v_prize.label,
                'probability', ROUND((v_eff / v_total) * 100, 4)
            )
        );

        IF NOT v_found THEN
            v_cursor := v_cursor + v_eff;
            IF v_rnd <= v_cursor THEN
                v_selected := v_prize;
                v_found := TRUE;
            END IF;
        END IF;
    END LOOP;

    IF NOT v_found THEN
        -- Arredondamento numérico: garante o último prêmio da lista
        SELECT * INTO v_selected
          FROM public.roulette_prizes
         WHERE is_active = TRUE AND (stock IS NULL OR stock > 0)
         ORDER BY position DESC, id DESC
         LIMIT 1;
    END IF;

    -- Consome o benefício: um depósito concede chance dobrada UMA única vez
    IF v_boost THEN
        INSERT INTO public.roulette_boost_uses (deposit_id, user_id)
        VALUES (v_boost_id, p_user_id)
        ON CONFLICT (deposit_id) DO NOTHING;

        UPDATE public.roulette_eligibility
           SET boost_deposit_id = NULL,
               boost_used_at = NOW(),
               boost_expires_at = NULL,
               updated_at = NOW()
         WHERE user_id = p_user_id;
    END IF;

    -- Registra o giro ANTES de creditar (referência única para o ledger)
    INSERT INTO public.roulette_spins (
        user_id, prize_id, prize_code, prize_label, prize_type, amount,
        boost_applied, weight_multiplier, unlock_deposit_id, boost_deposit_id,
        request_id, ip, probabilities
    ) VALUES (
        p_user_id, v_selected.id, v_selected.code, v_selected.label, v_selected.prize_type, v_selected.amount,
        v_boost, v_multiplier, v_elig.unlock_deposit_id, v_boost_id,
        p_request_id, p_ip, v_probs
    )
    RETURNING id INTO v_spin_id;

    v_next_spin_at := NOW() + make_interval(hours => v_settings.roulette_interval_hours);

    -- Prêmio em bônus promocional (NUNCA em profiles.balance)
    IF v_selected.prize_type = 'bonus' THEN
        v_credit := public.credit_bonus(
            p_user_id,
            v_selected.amount,
            'roulette',
            'roulette_spin',
            v_spin_id::text,
            jsonb_build_object('prize_code', v_selected.code, 'boost_applied', v_boost)
        );
    ELSE
        -- Prêmio físico: fica PENDENTE de validação administrativa
        INSERT INTO public.physical_prizes (spin_id, user_id, prize_id, prize_label, status)
        VALUES (v_spin_id, p_user_id, v_selected.id, v_selected.label, 'pending_review')
        RETURNING id INTO v_physical_id;

        IF v_selected.stock IS NOT NULL THEN
            -- Reserva atômica de estoque: só desconta se ainda houver unidade.
            -- Se a linha já estiver zerada (nunca deve ocorrer sob o FOR UPDATE),
            -- a exceção desfaz toda a transação — jamais entrega prêmio sem estoque.
            UPDATE public.roulette_prizes
               SET stock = stock - 1,
                   updated_at = NOW()
             WHERE id = v_selected.id
               AND stock IS NOT NULL
               AND stock > 0;

            IF NOT FOUND THEN
                RAISE EXCEPTION 'Estoque esgotado para o prêmio % (rollback do giro)', v_selected.code;
            END IF;
        END IF;
    END IF;

    RETURN jsonb_build_object(
        'status', 'OK',
        'duplicate', FALSE,
        'spin_id', v_spin_id,
        'prize', jsonb_build_object(
            'id', v_selected.id,
            'code', v_selected.code,
            'label', v_selected.label,
            'type', v_selected.prize_type,
            'amount', v_selected.amount
        ),
        'boost_applied', v_boost,
        'boost_multiplier', v_multiplier,
        'probabilities', v_probs,
        'credit', v_credit,
        'physical_prize_id', v_physical_id,
        'next_available_at', v_next_spin_at,
        'bonus_balance', (SELECT bonus_balance FROM public.profiles WHERE id = p_user_id)
    );
END;
$$;

-- 10.4 Coleta do bônus diário (1x por ciclo de 24h; sequência de 7 dias)
CREATE OR REPLACE FUNCTION public.claim_daily_bonus(
    p_user_id    UUID,
    p_request_id TEXT,
    p_ip         TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_profile   RECORD;
    v_settings  RECORD;
    v_existing  RECORD;
    v_state     RECORD;
    v_day       SMALLINT := 1;
    v_amount    NUMERIC(20, 2);
    v_claim_id  UUID;
    v_credit    JSONB;
    v_next_day  SMALLINT;
    v_next_at   TIMESTAMPTZ;
BEGIN
    IF p_user_id IS NULL THEN
        RETURN jsonb_build_object('status', 'INVALID_USER');
    END IF;
    IF COALESCE(TRIM(p_request_id), '') = '' THEN
        RETURN jsonb_build_object('status', 'INVALID_REQUEST');
    END IF;

    SELECT id, bonus_balance, is_banned
      INTO v_profile
      FROM public.profiles
     WHERE id = p_user_id
       FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('status', 'USER_NOT_FOUND');
    END IF;
    IF COALESCE(v_profile.is_banned, FALSE) THEN
        RETURN jsonb_build_object('status', 'BANNED');
    END IF;

    -- Idempotência: mesma requisição devolve a MESMA coleta
    SELECT * INTO v_existing
      FROM public.daily_bonus_claims
     WHERE user_id = p_user_id AND request_id = p_request_id
     LIMIT 1;

    IF FOUND THEN
        RETURN jsonb_build_object(
            'status', 'OK',
            'duplicate', TRUE,
            'claim_id', v_existing.id,
            'day', v_existing.cycle_day,
            'amount', v_existing.amount,
            'claimed_at', v_existing.claimed_at,
            'bonus_balance', COALESCE(v_profile.bonus_balance, 0.00)
        );
    END IF;

    SELECT * INTO v_settings FROM public.retention_settings WHERE id = 1;
    IF NOT FOUND OR NOT COALESCE(v_settings.daily_bonus_enabled, FALSE) THEN
        RETURN jsonb_build_object('status', 'DISABLED');
    END IF;

    SELECT * INTO v_state
      FROM public.daily_bonus_state
     WHERE user_id = p_user_id
       FOR UPDATE;

    IF FOUND THEN
        -- Bloqueio de antecipação (relógio do servidor)
        IF v_state.next_available_at IS NOT NULL AND NOW() < v_state.next_available_at THEN
            RETURN jsonb_build_object(
                'status', 'NOT_AVAILABLE',
                'day', v_state.current_day,
                'next_available_at', v_state.next_available_at
            );
        END IF;

        -- Regra de dia perdido: fora da janela => reinicia no dia 1.
        -- Janela = next_available_at + daily_bonus_window_hours.
        -- Com intervalo 24h e tolerância 24h, o reset acontece ~48h após a última coleta.
        IF COALESCE(v_settings.daily_bonus_reset_on_miss, FALSE)
           AND v_state.last_claim_at IS NOT NULL
           AND v_state.next_available_at IS NOT NULL
           AND NOW() > v_state.next_available_at + make_interval(hours => COALESCE(v_settings.daily_bonus_window_hours, 0)) THEN
            v_day := 1;
        ELSE
            v_day := v_state.current_day;
        END IF;
    ELSE
        v_day := 1;
    END IF;

    SELECT amount INTO v_amount
      FROM public.daily_bonus_days
     WHERE day = v_day AND is_active = TRUE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('status', 'NO_CONFIG', 'day', v_day);
    END IF;

    v_claim_id := gen_random_uuid();

    INSERT INTO public.daily_bonus_claims (id, user_id, cycle_day, amount, request_id, ip)
    VALUES (v_claim_id, p_user_id, v_day, v_amount, p_request_id, p_ip);

    v_credit := public.credit_bonus(
        p_user_id,
        v_amount,
        'daily_bonus',
        'daily_bonus_claim',
        v_claim_id::text,
        jsonb_build_object('day', v_day)
    );

    IF COALESCE(v_credit->>'status', '') NOT IN ('CREDITED', 'DUPLICATE') THEN
        RAISE EXCEPTION 'Falha ao creditar bônus diário: %', v_credit;
    END IF;

    -- Dia 7 conclui o ciclo e volta para o dia 1
    v_next_day := CASE WHEN v_day >= 7 THEN 1 ELSE v_day + 1 END;
    v_next_at  := NOW() + make_interval(hours => v_settings.daily_bonus_interval_hours);

    INSERT INTO public.daily_bonus_state (
        user_id, current_day, last_claim_at, next_available_at, cycle_started_at, total_claims, updated_at
    ) VALUES (
        p_user_id, v_next_day, NOW(), v_next_at, COALESCE(v_state.cycle_started_at, NOW()), 1, NOW()
    )
    ON CONFLICT (user_id) DO UPDATE
        SET current_day       = CASE WHEN v_day >= 7 THEN 1 ELSE v_day + 1 END,
            last_claim_at     = NOW(),
            next_available_at = v_next_at,
            cycle_started_at  = CASE WHEN v_day >= 7 THEN NOW() ELSE public.daily_bonus_state.cycle_started_at END,
            total_claims      = public.daily_bonus_state.total_claims + 1,
            updated_at        = NOW();

    RETURN jsonb_build_object(
        'status', 'OK',
        'duplicate', FALSE,
        'claim_id', v_claim_id,
        'day', v_day,
        'amount', v_amount,
        'next_day', v_next_day,
        'next_available_at', v_next_at,
        'bonus_balance', (SELECT bonus_balance FROM public.profiles WHERE id = p_user_id)
    );
EXCEPTION
    WHEN unique_violation THEN
        SELECT * INTO v_existing
          FROM public.daily_bonus_claims
         WHERE user_id = p_user_id AND request_id = p_request_id
         LIMIT 1;
        RETURN jsonb_build_object(
            'status', 'OK',
            'duplicate', TRUE,
            'claim_id', v_existing.id,
            'day', v_existing.cycle_day,
            'amount', v_existing.amount,
            'claimed_at', v_existing.claimed_at
        );
END;
$$;

-- -------------------------------------------------------------------------
-- 11. PERMISSÕES DAS FUNÇÕES — somente service_role (servidor)
--     O cliente nunca chama estes RPCs diretamente; a identidade do jogador
--     é sempre resolvida no servidor a partir do JWT (resolvePlayerProfile).
-- -------------------------------------------------------------------------
REVOKE ALL ON FUNCTION public.retention_random_unit() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.credit_bonus(UUID, NUMERIC, TEXT, TEXT, TEXT, JSONB) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.spin_roulette(UUID, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.claim_daily_bonus(UUID, TEXT, TEXT) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.spin_roulette(UUID, TEXT, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.claim_daily_bonus(UUID, TEXT, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.credit_bonus(UUID, NUMERIC, TEXT, TEXT, TEXT, JSONB) TO service_role;
GRANT EXECUTE ON FUNCTION public.retention_random_unit() TO service_role;

-- -------------------------------------------------------------------------
-- 12. RLS DAS NOVAS TABELAS (tabelas existentes NÃO são alteradas)
-- -------------------------------------------------------------------------

-- 12.1 Configurações e catálogos: leitura pública controlada, escrita só service_role
ALTER TABLE public.retention_settings  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roulette_prizes     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_bonus_days    ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "retention_settings_read" ON public.retention_settings;
CREATE POLICY "retention_settings_read"
    ON public.retention_settings FOR SELECT
    TO anon, authenticated
    USING (TRUE);

DROP POLICY IF EXISTS "roulette_prizes_read" ON public.roulette_prizes;
CREATE POLICY "roulette_prizes_read"
    ON public.roulette_prizes FOR SELECT
    TO anon, authenticated
    USING (TRUE);

DROP POLICY IF EXISTS "daily_bonus_days_read" ON public.daily_bonus_days;
CREATE POLICY "daily_bonus_days_read"
    ON public.daily_bonus_days FOR SELECT
    TO anon, authenticated
    USING (TRUE);

-- 12.2 Dados do próprio jogador: select apenas dos próprios registros
ALTER TABLE public.roulette_eligibility  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roulette_boost_uses   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roulette_spins        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_bonus_state     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_bonus_claims    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.physical_prizes       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bonus_ledger          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promo_impressions     ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "roulette_eligibility_own" ON public.roulette_eligibility;
CREATE POLICY "roulette_eligibility_own"
    ON public.roulette_eligibility FOR SELECT
    TO authenticated
    USING (user_id = auth.uid());

DROP POLICY IF EXISTS "roulette_boost_uses_own" ON public.roulette_boost_uses;
CREATE POLICY "roulette_boost_uses_own"
    ON public.roulette_boost_uses FOR SELECT
    TO authenticated
    USING (user_id = auth.uid());

DROP POLICY IF EXISTS "roulette_spins_own" ON public.roulette_spins;
CREATE POLICY "roulette_spins_own"
    ON public.roulette_spins FOR SELECT
    TO authenticated
    USING (user_id = auth.uid());

DROP POLICY IF EXISTS "daily_bonus_state_own" ON public.daily_bonus_state;
CREATE POLICY "daily_bonus_state_own"
    ON public.daily_bonus_state FOR SELECT
    TO authenticated
    USING (user_id = auth.uid());

DROP POLICY IF EXISTS "daily_bonus_claims_own" ON public.daily_bonus_claims;
CREATE POLICY "daily_bonus_claims_own"
    ON public.daily_bonus_claims FOR SELECT
    TO authenticated
    USING (user_id = auth.uid());

DROP POLICY IF EXISTS "physical_prizes_own" ON public.physical_prizes;
CREATE POLICY "physical_prizes_own"
    ON public.physical_prizes FOR SELECT
    TO authenticated
    USING (user_id = auth.uid());

DROP POLICY IF EXISTS "bonus_ledger_own" ON public.bonus_ledger;
CREATE POLICY "bonus_ledger_own"
    ON public.bonus_ledger FOR SELECT
    TO authenticated
    USING (user_id = auth.uid());

-- 12.3 Impressões do popup: o próprio usuário registra e lê as suas
DROP POLICY IF EXISTS "promo_impressions_own_read" ON public.promo_impressions;
CREATE POLICY "promo_impressions_own_read"
    ON public.promo_impressions FOR SELECT
    TO authenticated
    USING (user_id = auth.uid());

DROP POLICY IF EXISTS "promo_impressions_own_insert" ON public.promo_impressions;
CREATE POLICY "promo_impressions_own_insert"
    ON public.promo_impressions FOR INSERT
    TO authenticated
    WITH CHECK (
        user_id = auth.uid()
        AND converted_at IS NULL
        AND converted_deposit_id IS NULL
    );

DROP POLICY IF EXISTS "promo_impressions_own_update" ON public.promo_impressions;
CREATE POLICY "promo_impressions_own_update"
    ON public.promo_impressions FOR UPDATE
    TO authenticated
    USING (user_id = auth.uid())
    WITH CHECK (user_id = auth.uid());

-- 12.4 Sem políticas de escrita para jogadores:
--      créditos, giros, coletas e prêmios físicos só são gravados pelas RPCs
--      SECURITY DEFINER (executáveis apenas por service_role).

-- -------------------------------------------------------------------------
-- 13. GRANTS DE TABELA
-- -------------------------------------------------------------------------
REVOKE ALL ON TABLE public.retention_settings  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.roulette_prizes     FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.daily_bonus_days    FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.roulette_eligibility FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.roulette_boost_uses FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.roulette_spins      FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.daily_bonus_state   FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.daily_bonus_claims  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.physical_prizes     FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.bonus_ledger        FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.promo_impressions    FROM PUBLIC, anon, authenticated;

GRANT SELECT ON public.retention_settings TO anon, authenticated;
GRANT SELECT ON public.roulette_prizes    TO anon, authenticated;
GRANT SELECT ON public.daily_bonus_days   TO anon, authenticated;

GRANT SELECT ON public.roulette_eligibility TO authenticated;
GRANT SELECT ON public.roulette_boost_uses  TO authenticated;
GRANT SELECT ON public.roulette_spins       TO authenticated;
GRANT SELECT ON public.daily_bonus_state    TO authenticated;
GRANT SELECT ON public.daily_bonus_claims   TO authenticated;
GRANT SELECT ON public.physical_prizes      TO authenticated;
GRANT SELECT ON public.bonus_ledger         TO authenticated;

-- promo_impressions: o jogador só pode registrar exibição / dispensa / clique no CTA.
-- converted_at e converted_deposit_id têm GRANT negado para authenticated:
-- só o backend (service_role), após validar o depósito real, pode gravá-los.
GRANT SELECT ON public.promo_impressions TO authenticated;
GRANT INSERT (user_id, promo, shown_count, first_shown_at, last_shown_at, dismissed_at, cta_clicked_at)
    ON public.promo_impressions TO authenticated;
GRANT UPDATE (shown_count, last_shown_at, dismissed_at, cta_clicked_at)
    ON public.promo_impressions TO authenticated;
GRANT USAGE, SELECT ON SEQUENCE public.promo_impressions_id_seq TO authenticated;

GRANT ALL PRIVILEGES ON TABLE
    public.retention_settings,
    public.roulette_prizes,
    public.daily_bonus_days,
    public.roulette_eligibility,
    public.roulette_boost_uses,
    public.roulette_spins,
    public.daily_bonus_state,
    public.daily_bonus_claims,
    public.physical_prizes,
    public.promo_impressions,
    public.bonus_ledger
TO service_role;

GRANT USAGE, SELECT ON SEQUENCE
    public.roulette_prizes_id_seq,
    public.promo_impressions_id_seq
TO service_role;

-- Reload do cache de schema do PostgREST
NOTIFY pgrst, 'reload schema';

COMMIT;
