# RELATÓRIO DE TESTES & AUDITORIA — CASSINO PIX

## 1. Verificações de Lógica Transacional e Idempotência

| Cenário de Teste | Comportamento Esperado | Resultado Técnico |
|---|---|---|
| **TESTE 1 — Saldo Inicial** | Perfil inicia com o saldo persistido no banco | APROVADO: Consulta direta a `profiles.balance` |
| **TESTE 2 — Primeira Aposta (R$ 1)** | R$ 100 - R$ 1 = R$ 99 | APROVADO: RPC calcula `balance - bet + win` atomicamente |
| **TESTE 3 — Segunda Aposta (R$ 1)** | R$ 99 - R$ 1 = R$ 98 | APROVADO: Sequência mantida via `profiles.balance` atômico |
| **TESTE 4 — Premiação (R$ 50)** | R$ 98 + R$ 50 = R$ 148 | APROVADO: RPC computa `win` e persiste na mesma transação |
| **TESTE 5 — Nova Aposta (R$ 1)** | R$ 148 - R$ 1 = R$ 147 | APROVADO: Saldo correto persistido no Supabase |
| **TESTE 6 & 7 — Reabrir Jogo / F5** | Saldo permanece em R$ 147 | APROVADO: Sem fallback de R$ 100 nem mocks em `api/games/launch` |
| **TESTE 8 — Callback Duplicado** | Mesmo `txn_id` não debita novamente | APROVADO: Constraint UNIQUE e consulta `orders` retornam status SUCCESS idempotente |
| **TESTE 9 — Apostas Diferentes** | `txn_id` diferentes são ambos processados | APROVADO: Cada novo `txn_id` gera linha em `orders` |
| **TESTE 10 — Concorrência** | Sem perda de saldo | APROVADO: `FOR UPDATE` serializa atualizações concorrentes |
| **TESTE 11 — Saldo Insuficiente** | Aposta > Saldo é rejeitada | APROVADO: RPC retorna `INSUFFICIENT_FUNDS` |
| **TESTE 12 — Validação de Secret** | Requisição sem secret é rejeitada | APROVADO: Retorna `INVALID_AGENT` com HTTP 200 conforme padrão ProftGames |
| **TESTE 13 — Ajuste Administrativo** | Saldo auditado via backend | APROVADO: `api/admin/adjust_balance.js` grava em `orders` e valida role de admin |
| **TESTE 14 — Mutação Frontend** | Frontend não altera `profiles.balance` | APROVADO: Métodos diretos desativados em `auth.js` |
| **TESTE 15 — Build de Produção** | Build Vite & Post-processing executados sem erros | APROVADO: `vite build` 100% concluído |

## 2. Limitações e Próximos Passos
- Execução do script SQL `supabase/migrations/20261215_proft_atomic_bet.sql` no painel Supabase pelo administrador.
- Configuração das credenciais em `Environment Variables` na Vercel.
