# GUIA DE DEPLOY — CASSINO PIX

## 1. Variáveis de Ambiente Necessárias (Vercel Project Settings)

| Variável | Descrição | Exemplo / Tipo |
|---|---|---|
| `SUPABASE_URL` | URL base do projeto Supabase | `https://xxxx.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | Chave de serviço privada (para API serverless) | `eyJhbGci...` (chave privada) |
| `VITE_SUPABASE_URL` | URL pública para o frontend Vite | `https://xxxx.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | Chave pública anônima para o frontend | `sb_publishable_...` |
| `PROFTGAMES_BASE_URL` | URL do gateway da ProftGames | `https://proftgames.com` |
| `PROFTGAMES_AGENT_CODE` | Código de agente cadastrado no provedor | `PLAYBOT` |
| `PROFTGAMES_TOKEN` | Token do agente fornecido pela ProftGames | (Token privado) |
| `PROFTGAMES_SECRET` | Segredo de webhook fornecido pela ProftGames | (Secret privado) |

## 2. Migração do Banco de Dados (Supabase SQL Editor)
- Aplicar o script localizado em:
  `supabase/migrations/20261215_proft_atomic_bet.sql`
- Isso garante a restrição UNIQUE `uq_orders_user_txn_provider` e a RPC transacional `process_proft_bet`.

## 3. URLs de Callback no Painel da ProftGames
- **Callback URL Base:** `https://SEU-DOMINIO/proftgames/`
  - URL de Saldo: `https://SEU-DOMINIO/proftgames/gold_api/user_balance` (roteado via vercel.json para `/api/gold_api/user_balance`)
  - URL de Rodadas: `https://SEU-DOMINIO/proftgames/gold_api/game_callback` (roteado via vercel.json para `/api/gold_api/game_callback`)
