# ARQUITETURA FINANCEIRA — CASSINO PIX

## 1. Fonte Oficial da Verdade
- **Banco de Dados:** Supabase / PostgreSQL.
- **Tabela:** `public.profiles`.
- **Coluna Oficial:** `balance NUMERIC(20, 2)`.
- **Regra:** Nenhuma alteração financeira ocorre fora da camada de banco / RPC oficial. O frontend atua apenas como consumidor de leitura e renderização.

## 2. Processamento Atômico de Apostas e Premiações
- **Função PostgreSQL:** `process_proft_bet(p_user_id, p_txn_id, p_bet, p_win, p_game_code, p_provider)`
- **Fluxo Atômico:**
  1. `SELECT balance FROM profiles WHERE id = p_user_id FOR UPDATE;` (Bloqueio pessimista de linha contra race conditions).
  2. Idempotência por `orders(user_id, transaction_id, providers)`: se a transação já foi processada, o saldo persistido é retornado sem nova movimentação.
  3. Verificação de saldo disponível (`bet <= balance`). Se insuficiente, retorna `INSUFFICIENT_FUNDS` sem debitar.
  4. Cálculo exato: `balance_after = balance_before - bet + win`.
  5. Atualização de `profiles` e inserção em `orders` na mesma transação atômica.
  6. Permissões de execução restritas a `service_role`.

## 3. Endpoints Serverless
- `POST /api/games/launch`: Autentica o jogador via Supabase Auth JWT Bearer, obtém o saldo real de `profiles.balance` e solicita a sessão de jogo à ProftGames (`/gateway.php`).
- `POST /api/gold_api/user_balance`: Retorna o saldo oficial atualizado para a ProftGames a partir de `profiles.balance`.
- `POST /api/gold_api/game_callback`: Valida `agent_secret`, valida integridade numérica (`bet`, `win`, `txn_id`), e executa `process_proft_bet`.
- `POST /api/admin/adjust_balance`: Endpoint protegido por JWT que valida `role = 'admin'` e registra auditoria completa na tabela `orders`.
