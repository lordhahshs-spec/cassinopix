import { supabaseAdmin } from '../../_lib.js';
import { setCors, requireAdmin, methodNotAllowed, loadSettingsRow } from './_shared.js';

// ---------------------------------------------------------------------------
// /api/admin/retention/overview
//   GET -> resumo somente-leitura do sistema de retenção para a Visão Geral.
//   Todas as métricas são consultas reais ao banco. Nunca grava nada.
// ---------------------------------------------------------------------------

const PENDING_PHYSICAL_STATUSES = ['pending_review', 'approved', 'shipped'];
const LEDGER_BATCH = 1000;
const LEDGER_MAX_BATCHES = 25; // limite de segurança (25k linhas)

function hoursAgo(hours) {
  return new Date(Date.now() - hours * 3600 * 1000).toISOString();
}

/**
 * Soma os créditos de public.bonus_ledger em lotes (evita carregar tudo de uma vez).
 * Retorna { total, truncated } — `truncated` indica que o limite de lotes foi atingido.
 */
async function sumBonusLedger() {
  let total = 0;
  for (let i = 0; i < LEDGER_MAX_BATCHES; i++) {
    const start = i * LEDGER_BATCH;
    const { data, error } = await supabaseAdmin
      .from('bonus_ledger')
      .select('amount')
      .order('created_at', { ascending: true })
      .range(start, start + LEDGER_BATCH - 1);

    if (error) {
      console.error('[admin-retention/overview] erro ao somar bonus_ledger:', error.message);
      return { total: null, truncated: true };
    }
    const rows = data || [];
    for (const row of rows) total += Number(row.amount) || 0;
    if (rows.length < LEDGER_BATCH) {
      return { total: Math.round(total * 100) / 100, truncated: false };
    }
  }
  return { total: Math.round(total * 100) / 100, truncated: true };
}

async function countHead(table, apply) {
  let q = supabaseAdmin.from(table).select('*', { count: 'exact', head: true });
  if (typeof apply === 'function') q = apply(q);
  const { count, error } = await q;
  if (error) {
    console.error(`[admin-retention/overview] erro ao contar ${table}:`, error.message);
    return 0;
  }
  return count ?? 0;
}

export default async function handler(req, res) {
  setCors(res, 'GET, OPTIONS');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') return methodNotAllowed(res, ['GET', 'OPTIONS']);

  if (!(await requireAdmin(req, res))) return;

  try {
    const [
      settingsRes,
      prizesRes,
      daysRes,
      totalSpins,
      spins24,
      spins7,
      recentSpinsRes,
      physicalPending,
      physicalDelivered,
      dailyClaims24,
      totalDailyClaims,
      totalBonusCredits,
      bonusSum,
    ] = await Promise.all([
      loadSettingsRow(),
      supabaseAdmin.from('roulette_prizes').select('id, is_active, weight, stock, prize_type'),
      supabaseAdmin.from('daily_bonus_days').select('day, amount, is_active').order('day', { ascending: true }),
      countHead('roulette_spins'),
      countHead('roulette_spins', (q) => q.gte('created_at', hoursAgo(24))),
      countHead('roulette_spins', (q) => q.gte('created_at', hoursAgo(24 * 7))),
      supabaseAdmin
        .from('roulette_spins')
        .select('id, prize_label, prize_type, amount, boost_applied, created_at')
        .order('created_at', { ascending: false })
        .limit(6),
      countHead('physical_prizes', (q) => q.in('status', PENDING_PHYSICAL_STATUSES)),
      countHead('physical_prizes', (q) => q.eq('status', 'delivered')),
      countHead('daily_bonus_claims', (q) => q.gte('claimed_at', hoursAgo(24))),
      countHead('daily_bonus_claims'),
      countHead('bonus_ledger'),
      sumBonusLedger(),
    ]);

    if (settingsRes.error) {
      console.error('[admin-retention/overview] erro ao carregar settings:', settingsRes.error.message);
      return res.status(503).json({
        status: false,
        code: 'OVERVIEW_UNAVAILABLE',
        error: 'Não foi possível carregar a visão geral agora.',
      });
    }

    const s = settingsRes.data || {};
    const prizes = prizesRes.data || [];
    const activePrizes = prizes.filter((p) => p.is_active);
    const totalWeight = activePrizes.reduce((acc, p) => acc + (Number(p.weight) || 0), 0);

    return res.status(200).json({
      status: true,
      settings: {
        roulette_enabled: s.roulette_enabled === true,
        roulette_min_deposit: Number(s.roulette_min_deposit) || 0,
        roulette_interval_hours: Number(s.roulette_interval_hours) || 24,
        roulette_boost_enabled: s.roulette_boost_enabled === true,
        roulette_boost_threshold: Number(s.roulette_boost_threshold) || 0,
        roulette_boost_factor: Number(s.roulette_boost_factor) || 0,
        daily_bonus_enabled: s.daily_bonus_enabled === true,
        daily_bonus_interval_hours: Number(s.daily_bonus_interval_hours) || 24,
        daily_bonus_window_hours: Number(s.daily_bonus_window_hours) || 0,
        updated_at: s.updated_at || null,
      },
      stats: {
        // Indicadores exigidos
        total_spins: totalSpins,
        spins_24h: spins24,
        spins_7d: spins7,
        total_bonus_granted: bonusSum.total,
        total_bonus_granted_truncated: bonusSum.truncated === true,
        total_bonus_credits: totalBonusCredits,
        physical_pending: physicalPending,
        physical_delivered: physicalDelivered,
        // Complementares
        prizes_total: prizes.length,
        prizes_active: activePrizes.length,
        prizes_physical_active: activePrizes.filter((p) => p.prize_type === 'physical').length,
        total_weight: Math.round(totalWeight * 1000000) / 1000000,
        daily_bonus_claims_total: totalDailyClaims,
        daily_bonus_claims_24h: dailyClaims24,
      },
      daily_bonus_days: (daysRes.data || []).map((row) => ({
        day: Number(row.day),
        amount: Number(row.amount) || 0,
        is_active: row.is_active === true,
      })),
      recent_spins: (recentSpinsRes.data || []).map((row) => ({
        id: row.id,
        prize_label: row.prize_label,
        prize_type: row.prize_type,
        amount: Number(row.amount) || 0,
        boost_applied: row.boost_applied === true,
        created_at: row.created_at,
      })),
    });
  } catch (err) {
    console.error('[admin-retention/overview] erro inesperado:', err?.message || err);
    return res.status(500).json({
      status: false,
      code: 'INTERNAL_ERROR',
      error: 'Erro interno ao processar a solicitação.',
    });
  }
}
