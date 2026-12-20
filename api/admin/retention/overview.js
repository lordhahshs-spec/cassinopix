import { supabaseAdmin } from '../../_lib.js';
import { setCors, requireAdmin, methodNotAllowed, loadSettingsRow } from './_shared.js';

// ---------------------------------------------------------------------------
// /api/admin/retention/overview
//   GET -> resumo somente-leitura do sistema de retenção para a Visão Geral.
//   Consulta apenas leitura; nunca grava nada.
// ---------------------------------------------------------------------------

function hoursAgo(hours) {
  return new Date(Date.now() - hours * 3600 * 1000).toISOString();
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
      spins24Res,
      spins7Res,
      recentSpinsRes,
      physicalPendingRes,
      dailyClaimsRes,
      ledgerRes,
    ] = await Promise.all([
      loadSettingsRow(),
      supabaseAdmin.from('roulette_prizes').select('id, is_active, weight, stock, prize_type'),
      supabaseAdmin.from('daily_bonus_days').select('day, amount, is_active').order('day', { ascending: true }),
      supabaseAdmin.from('roulette_spins').select('*', { count: 'exact', head: true }).gte('created_at', hoursAgo(24)),
      supabaseAdmin.from('roulette_spins').select('*', { count: 'exact', head: true }).gte('created_at', hoursAgo(24 * 7)),
      supabaseAdmin
        .from('roulette_spins')
        .select('id, prize_label, prize_type, amount, boost_applied, created_at')
        .order('created_at', { ascending: false })
        .limit(6),
      supabaseAdmin
        .from('physical_prizes')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'pending_review'),
      supabaseAdmin
        .from('daily_bonus_claims')
        .select('*', { count: 'exact', head: true })
        .gte('claimed_at', hoursAgo(24)),
      supabaseAdmin
        .from('bonus_ledger')
        .select('amount, created_at')
        .gte('created_at', hoursAgo(24 * 30))
        .limit(5000),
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
        prizes_total: prizes.length,
        prizes_active: activePrizes.length,
        prizes_physical_active: activePrizes.filter((p) => p.prize_type === 'physical').length,
        total_weight: Math.round(totalWeight * 1000000) / 1000000,
        spins_24h: spins24Res.count ?? 0,
        spins_7d: spins7Res.count ?? 0,
        physical_pending: physicalPendingRes.count ?? 0,
        daily_bonus_claims_24h: dailyClaimsRes.count ?? 0,
        bonus_credited_30d: Math.round(
          ((ledgerRes.data || []).reduce((acc, row) => acc + (Number(row.amount) || 0), 0) || 0) * 100
        ) / 100,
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
