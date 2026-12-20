import { supabaseAdmin } from '../../_lib.js';
import {
  setCors,
  requireAdmin,
  methodNotAllowed,
  parsePagination,
  parseDateBoundary,
  sanitizeSearch,
  findProfileIdsBySearch,
  loadProfilesByIds,
  paginationMeta,
} from './_shared.js';

// ---------------------------------------------------------------------------
// /api/admin/retention/spins
//   GET -> histórico paginado de public.roulette_spins + perfil (nome/e-mail)
//
// Filtros (query string):
//   search      nome ou e-mail do jogador
//   prize_type  'bonus' | 'physical'
//   from / to   período (YYYY-MM-DD ou ISO)
//   sort        'asc' | 'desc' (por created_at, padrão desc)
//   page        >= 1 (padrão 1)
//   pageSize    1..100 (padrão 20)
//
// Somente leitura. Nunca expõe ip, request_id, chaves ou dados internos do
// prêmio além do necessário para o histórico.
// ---------------------------------------------------------------------------

function normalizeRow(row, profiles, physicalBySpin) {
  const profile = profiles.get(String(row.user_id)) || null;
  const physical = physicalBySpin.get(String(row.id)) || null;
  return {
    id: row.id,
    transaction_id: row.id,
    user_id: row.user_id,
    user_name: profile?.name || null,
    user_email: profile?.email || null,
    prize_code: row.prize_code,
    prize_label: row.prize_label,
    prize_type: row.prize_type,
    amount: Number(row.amount) || 0,
    boost_applied: row.boost_applied === true,
    weight_multiplier: Number(row.weight_multiplier) || 1,
    physical_prize_id: physical?.id || null,
    physical_status: physical?.status || null,
    created_at: row.created_at,
  };
}

export default async function handler(req, res) {
  setCors(res, 'GET, OPTIONS');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') return methodNotAllowed(res, ['GET', 'OPTIONS']);

  if (!(await requireAdmin(req, res))) return;

  try {
    const q = req.query || {};
    const { page, pageSize, from, to } = parsePagination(q, { pageSize: 20 });

    const prizeType = String(q.prize_type || '').trim().toLowerCase();
    if (prizeType && prizeType !== 'bonus' && prizeType !== 'physical') {
      return res.status(400).json({
        status: false,
        code: 'INVALID_INPUT',
        error: 'Filtro de tipo de prêmio inválido (use bonus ou physical).',
      });
    }

    let fromIso = null;
    let toIso = null;
    try {
      fromIso = parseDateBoundary(q.from, 'start');
      toIso = parseDateBoundary(q.to, 'end');
    } catch (e) {
      return res.status(400).json({ status: false, code: 'INVALID_INPUT', error: 'Data de período inválida.' });
    }
    if (fromIso && toIso && fromIso > toIso) {
      return res.status(400).json({
        status: false,
        code: 'INVALID_INPUT',
        error: 'A data inicial não pode ser posterior à data final.',
      });
    }

    const sort = String(q.sort || 'desc').trim().toLowerCase() === 'asc' ? 'asc' : 'desc';
    const search = sanitizeSearch(q.search);

    let searchIds = null;
    let searchTruncated = false;
    if (search) {
      const found = await findProfileIdsBySearch(search);
      searchIds = found.ids || [];
      searchTruncated = found.truncated === true;
      if (searchIds.length === 0) {
        return res.status(200).json({
          status: true,
          items: [],
          ...paginationMeta(0, page, pageSize),
          filters: { search, prize_type: prizeType || null, from: fromIso, to: toIso, sort },
        });
      }
    }

    let query = supabaseAdmin
      .from('roulette_spins')
      .select(
        'id, user_id, prize_code, prize_label, prize_type, amount, boost_applied, weight_multiplier, created_at',
        { count: 'exact' }
      )
      .order('created_at', { ascending: sort === 'asc' })
      .range(from, to);

    if (prizeType) query = query.eq('prize_type', prizeType);
    if (fromIso) query = query.gte('created_at', fromIso);
    if (toIso) query = query.lte('created_at', toIso);
    if (searchIds) query = query.in('user_id', searchIds);

    const { data, error, count } = await query;

    if (error) {
      console.error('[admin-retention/spins] erro ao consultar histórico:', error.message);
      return res.status(503).json({
        status: false,
        code: 'SPINS_UNAVAILABLE',
        error: 'Não foi possível carregar o histórico de giros agora.',
      });
    }

    const rows = data || [];

    const profiles = await loadProfilesByIds(rows.map((r) => r.user_id));

    // Status do prêmio físico vinculado (quando existir) — apenas leitura.
    const physicalBySpin = new Map();
    if (rows.length > 0) {
      const spinIds = rows.map((r) => r.id);
      const { data: physicalRows, error: physicalErr } = await supabaseAdmin
        .from('physical_prizes')
        .select('id, spin_id, status')
        .in('spin_id', spinIds);
      if (physicalErr) {
        console.error('[admin-retention/spins] erro ao consultar prêmios físicos:', physicalErr.message);
      } else {
        for (const p of physicalRows || []) {
          physicalBySpin.set(String(p.spin_id), p);
        }
      }
    }

    return res.status(200).json({
      status: true,
      items: rows.map((row) => normalizeRow(row, profiles, physicalBySpin)),
      ...paginationMeta(count ?? rows.length, page, pageSize),
      search_truncated: searchTruncated,
      filters: { search, prize_type: prizeType || null, from: fromIso, to: toIso, sort },
    });
  } catch (err) {
    if (err?.message === 'PROFILE_SEARCH_FAILED' || err?.message === 'PROFILES_UNAVAILABLE') {
      return res.status(503).json({
        status: false,
        code: 'HISTORY_UNAVAILABLE',
        error: 'Não foi possível carregar o histórico de giros agora.',
      });
    }
    console.error('[admin-retention/spins] erro inesperado:', err?.message || err);
    return res.status(500).json({
      status: false,
      code: 'INTERNAL_ERROR',
      error: 'Erro interno ao processar a solicitação.',
    });
  }
}
