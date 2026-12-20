# CASSINO PIX — REPAIR PLAN & AUDIT REPORT

## 1. Diagnóstico do Problema Principal
- **Comportamento Reportado:** Saldo inicial de R$100 que, após apostas e premiações sucessivas, era restaurado para R$100 ou não refletia apostas sequenciais corretamente.
- **Causa Raiz Identificada:**
  1. No lançamento de jogos (`api/games/launch.js`), se `user_balance` fosse enviado ou omitido, havia caminhos onde o saldo real não era consultado de forma estrita ou sofria coerção.
  2. No frontend (`resources/js/Pages/GamePlayView.vue`), havia uma URL de fallback com query params incluindo `user_balance` e credenciais hardcoded, permitindo contornar o backend.
  3. No `api/gold_api/game_callback.js`, requisições com falhas parciais podiam emitir status de sucesso sem confirmação transacional atômica de persistência.
  4. Havia mutações diretas em `profiles.balance` pelo frontend (`auth.addBalance`, `auth.deductBalance`, `PromotionsView.vue`, `DepositModal.vue` e `AdminDashboardView.vue`).
  5. Ausência de endpoint seguro para auditoria de ajuste administrativo.

---

## 2. Tarefas e Status de Execução

| Tarefa | Descrição | Status | Arquivos Envolvidos |
|---|---|---|---|
| **T01** | Auditoria completa do projeto e fluxos de saldo | COMPLETED | `api/*`, `resources/js/*`, `app/*` |
| **T02** | Mapeamento de todas as alterações de saldo | COMPLETED | `auth.js`, `DepositModal.vue`, `PromotionsView.vue`, `AdminDashboardView.vue` |
| **T03** | Definição da fonte oficial da carteira (`profiles.balance`) | COMPLETED | `api/_lib.js`, `supabase/migrations/` |
| **T04** | Auditoria do schema Supabase e constraints | COMPLETED | `supabase/migrations/20261215_proft_atomic_bet.sql` |
| **T05** | Correção da arquitetura financeira e remoção de mutações diretas no frontend | COMPLETED | `auth.js`, `DepositModal.vue`, `PromotionsView.vue` |
| **T06** | RPC PostgreSQL Atômica `process_proft_bet` com `FOR UPDATE`, idempotência e `search_path` seguro | COMPLETED | `supabase/migrations/20261215_proft_atomic_bet.sql` |
| **T07** | Correção de `api/gold_api/game_callback.js` (rejeição de secret inválido, validação estrita de valores, sem sucesso fictício) | COMPLETED | `api/gold_api/game_callback.js` |
| **T08** | Correção de `api/gold_api/user_balance.js` (consulta direta sem mocks, suporte a saldo zero legítimo) | COMPLETED | `api/gold_api/user_balance.js` |
| **T09** | Correção de `api/games/launch.js` e `GamePlayView.vue` (autenticação real, consulta ao Supabase) | COMPLETED | `api/games/launch.js`, `GamePlayView.vue` |
| **T10** | Remoção de credenciais expostas e bypass de admin hardcoded | COMPLETED | `api/_lib.js`, `auth.js`, `.gitignore` |
| **T11** | Endpoint seguro para ajuste de saldo administrativo com auditoria | COMPLETED | `api/admin/adjust_balance.js`, `AdminDashboardView.vue` |
| **T12** | Testes e validação de build | COMPLETED | `docs/*` |
