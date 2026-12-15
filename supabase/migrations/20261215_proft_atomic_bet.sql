-- Script de Migração SQL para o Supabase / PostgreSQL
-- Garante Atomicidade, Concorrência e Restrição UNIQUE na Tabela de Ordens / Histórico

-- 1. Criação do índice/restrição UNIQUE para garantir que uma mesma transação não seja duplicada no banco
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'uq_orders_user_txn_provider'
    ) THEN
        ALTER TABLE orders ADD CONSTRAINT uq_orders_user_txn_provider UNIQUE (user_id, transaction_id, providers);
    END IF;
EXCEPTION
    WHEN duplicate_table THEN NULL;
    WHEN undefined_table THEN NULL;
END $$;

-- 2. Função RPC transacional atômica para processamento de apostas e prêmios da ProftGames
CREATE OR REPLACE FUNCTION process_proft_bet(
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
AS $$
DECLARE
    v_profile RECORD;
    v_saldo_atual NUMERIC(20, 2);
    v_novo_saldo NUMERIC(20, 2);
    v_existing_order RECORD;
BEGIN
    -- 1. Verifica Idempotência: Se o txn_id já existe para este jogador e provedor, retorna o saldo atual sem movimentação
    SELECT id, balance_after INTO v_existing_order
    FROM orders
    WHERE user_id = p_user_id AND transaction_id = p_txn_id AND providers = p_provider
    LIMIT 1;

    IF FOUND THEN
        SELECT balance INTO v_saldo_atual FROM profiles WHERE id = p_user_id;
        RETURN jsonb_build_object(
            'status', 'SUCCESS',
            'is_duplicate', true,
            'balance', COALESCE(v_saldo_atual, v_existing_order.balance_after, 0.00)
        );
    END IF;

    -- 2. Bloqueio pessimista de linha (FOR UPDATE) na tabela profiles para prevenir Race Conditions em concorrência
    SELECT id, balance INTO v_profile
    FROM profiles
    WHERE id = p_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        -- Tenta buscar por e-mail caso o id seja e-mail
        SELECT id, balance INTO v_profile
        FROM profiles
        WHERE email = p_user_id
        FOR UPDATE;
    END IF;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('status', 'ERROR', 'msg', 'USER_NOT_FOUND', 'balance', 0.00);
    END IF;

    v_saldo_atual := COALESCE(v_profile.balance, 0.00);

    -- 3. Verificação estrita de saldo insuficiente para bet
    -- Quando o valor apostado for superior ao saldo atual disponível do jogador,
    -- NÃO movimenta a carteira, NÃO registra a ordem como concluída e retorna INSUFFICIENT_FUNDS
    IF p_bet > v_saldo_atual AND p_bet > 0 THEN
        RETURN jsonb_build_object(
            'status', 'INSUFFICIENT_FUNDS',
            'msg', 'INSUFFICIENT_USER_FUNDS',
            'is_duplicate', false,
            'balance', v_saldo_atual
        );
    END IF;

    -- 4. Cálculo Atômico: Novo Saldo = Saldo Atual - Bet + Win
    v_novo_saldo := GREATEST(0.00, ROUND(v_saldo_atual - p_bet + p_win, 2));

    -- 5. Atualiza o saldo do perfil
    UPDATE profiles
    SET balance = v_novo_saldo,
        updated_at = NOW()
    WHERE id = v_profile.id;

    -- 6. Registra na tabela orders
    INSERT INTO orders (
        user_id,
        transaction_id,
        bet_amount,
        win_amount,
        balance_before,
        balance_after,
        game_code,
        providers,
        status,
        created_at
    ) VALUES (
        v_profile.id,
        p_txn_id,
        p_bet,
        p_win,
        v_saldo_atual,
        v_novo_saldo,
        p_game_code,
        p_provider,
        1,
        NOW()
    );

    RETURN jsonb_build_object(
        'status', 'SUCCESS',
        'is_duplicate', false,
        'balance', v_novo_saldo
    );
EXCEPTION
    WHEN unique_violation THEN
        -- Em caso de concorrência simultânea extrema (mesmo txn_id chegando no mesmo milissegundo),
        -- o PostgreSQL captura a violação de chave e devolve o saldo atualizado sem falhar
        SELECT balance INTO v_saldo_atual FROM profiles WHERE id = p_user_id;
        RETURN jsonb_build_object(
            'status', 'SUCCESS',
            'is_duplicate', true,
            'balance', COALESCE(v_saldo_atual, 0.00)
        );
END;
$$;

-- Restrição de permissões de execução (Apenas Service Role / Superuser tem acesso)
REVOKE ALL ON FUNCTION process_proft_bet(TEXT, TEXT, NUMERIC, NUMERIC, TEXT, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION process_proft_bet(TEXT, TEXT, NUMERIC, NUMERIC, TEXT, TEXT) FROM anon;
REVOKE ALL ON FUNCTION process_proft_bet(TEXT, TEXT, NUMERIC, NUMERIC, TEXT, TEXT) FROM authenticated;
GRANT EXECUTE ON FUNCTION process_proft_bet(TEXT, TEXT, NUMERIC, NUMERIC, TEXT, TEXT) TO service_role;

