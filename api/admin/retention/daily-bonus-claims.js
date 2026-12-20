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
// /api/admin/retention/daily-bonus-claims
//   GET -> histórico paginado de coletas do bônus diário
//          (public.daily_bonus_claims) + perfil do jogador
//
// Filtros: search (nome/e-mail), from/to, page/pageSize
// Somente leitura. Não expõe o campo `ip`. Não altera a coleta.
// ---------------------------------------------------------------------------

function normalizeRow(row, profiles) {
  const profile = profiles.get(String(row.user_id)) || null;
  return {
    id: row.id,
    user_id: row.user_id,
    user_name: profile?.name || null,
    user_email: profile?.email || null,
    cycle_day: Number(row.cycle_day) || null,
    amount: Number(row.amount) || 0,
    claimed_at: row.claimed_at,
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
          filters: { search, from: fromIso, to: toIso },
        });
      }
    }

    let query = supabaseAdmin
      .from('daily_bonus_claims')
      .select('id, user_id, cycle_day, amount, claimed_at', { count: 'exact' })
      .order('claimed_at', { ascending: false })
      .range(from, to);

    if (fromIso) query = query.gte('claimed_at', fromIso);
    if (toIso) query = query.lte('claimed_at', toIso);
    if (searchIds) query = query.in('user_id', searchIds);

    const { data, error, count } = await query;

    if (error) {
      console.error('[admin-retention/daily-bonus-claims] erro ao consultar:', error.message);
      return res.status(503).json({
        status: false,
        code: 'DAILY_BONUS_CLAIMS_UNAVAILABLE',
        error: 'Não foi possível carregar o histórico de bônus diários agora.',
      });
    }

    const rows = data || [];
    const profiles = await loadProfilesByIds(rows.map((r) => r.user_id));

    return res.status(200).json({
      status: true,
      items: rows.map((row) => normalizeRow(row, profiles)),
      ...paginationMeta(count ?? rows.length, page, pageSize),
      search_truncated: searchTruncated,
      filters: { search, from: fromIso, to: toIso },
    });
  } catch (err) {
    if (err?.message === 'PROFILE_SEARCH_FAILED' || err?.message === 'PROFILES_UNAVAILABLE') {
      return res.status(503).json({
        status: false,
        code: 'DAILY_BONUS_CLAIMS_UNAVAILABLE',
        error: 'Não foi possível carregar o histórico de bônus diários agora.',
      });
    }
    console.error('[admin-retention/daily-bonus-claims] erro inesperado:', err?.message || err);
    return res.status(500).json({
      status: false,
      code: 'INTERNAL_ERROR',
      error: 'Erro interno ao processar a solicitação.',
    });
  }
}
