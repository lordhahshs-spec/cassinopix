import { supabaseAdmin } from '../../_lib.js';
import {
  setCors,
  requireAdmin,
  methodNotAllowed,
  toFiniteNumber,
  parsePagination,
  parseDateBoundary,
  sanitizeSearch,
  findProfileIdsBySearch,
  loadProfilesByIds,
  paginationMeta,
} from './_shared.js';

// ---------------------------------------------------------------------------
// /api/admin/retention/bonus-ledger
//   GET -> histórico SOMENTE LEITURA de public.bonus_ledger + perfil do jogador
//
// Filtros (query string):
//   search      nome ou e-mail do jogador
//   source      'roulette' | 'daily_bonus' | 'manual'
//   from / to   período (YYYY-MM-DD ou ISO)
//   min_amount / max_amount  faixa de valor creditado
//   page / pageSize
//
// Este endpoint NÃO cria, NÃO edita e NÃO exclui créditos.
// ---------------------------------------------------------------------------

const SOURCES = ['roulette', 'daily_bonus', 'manual'];

function describe(row) {
  const meta = row.metadata && typeof row.metadata === 'object' ? row.metadata : {};
  if (row.source === 'roulette') {
    const code = meta.prize_code ? ` (${String(meta.prize_code)})` : '';
    const boost = meta.boost_applied === true ? ' — chance dobrada' : '';
    return `Prêmio da roleta${code}${boost}`;
  }
  if (row.source === 'daily_bonus') {
    const day = meta.day !== undefined && meta.day !== null ? ` — dia ${Number(meta.day) || ''}`.trim() : '';
    return `Bônus diário${day}`.trim();
  }
  return 'Crédito promocional manual';
}

function normalizeRow(row, profiles) {
  const profile = profiles.get(String(row.user_id)) || null;
  const meta = row.metadata && typeof row.metadata === 'object' ? row.metadata : {};
  return {
    id: row.id,
    user_id: row.user_id,
    user_name: profile?.name || null,
    user_email: profile?.email || null,
    amount: Number(row.amount) || 0,
    source: row.source,
    description: describe(row),
    ref_type: row.ref_type,
    ref_id: row.ref_id,
    balance_after: Number(row.balance_after) || 0,
    day: meta.day !== undefined ? Number(meta.day) || null : null,
    prize_code: meta.prize_code ? String(meta.prize_code) : null,
    boost_applied: meta.boost_applied === true,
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

    const source = String(q.source || '').trim().toLowerCase();
    if (source && !SOURCES.includes(source)) {
      return res.status(400).json({
        status: false,
        code: 'INVALID_INPUT',
        error: 'Origem inválida (use roulette, daily_bonus ou manual).',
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

    let minAmount = toFiniteNumber(q.min_amount);
    let maxAmount = toFiniteNumber(q.max_amount);
    if (minAmount !== null && (minAmount < 0 || minAmount > 100000)) {
      return res.status(400).json({ status: false, code: 'INVALID_INPUT', error: 'Valor mínimo inválido.' });
    }
    if (maxAmount !== null && (maxAmount < 0 || maxAmount > 100000)) {
      return res.status(400).json({ status: false, code: 'INVALID_INPUT', error: 'Valor máximo inválido.' });
    }
    if (minAmount !== null && maxAmount !== null && minAmount > maxAmount) {
      return res.status(400).json({
        status: false,
        code: 'INVALID_INPUT',
        error: 'O valor mínimo não pode ser maior que o valor máximo.',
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
          filters: { search, source: source || null, from: fromIso, to: toIso, min_amount: minAmount, max_amount: maxAmount },
        });
      }
    }

    let query = supabaseAdmin
      .from('bonus_ledger')
      .select('id, user_id, amount, source, ref_type, ref_id, balance_after, metadata, created_at', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(from, to);

    if (source) query = query.eq('source', source);
    if (fromIso) query = query.gte('created_at', fromIso);
    if (toIso) query = query.lte('created_at', toIso);
    if (minAmount !== null) query = query.gte('amount', minAmount);
    if (maxAmount !== null) query = query.lte('amount', maxAmount);
    if (searchIds) query = query.in('user_id', searchIds);

    const { data, error, count } = await query;

    if (error) {
      console.error('[admin-retention/bonus-ledger] erro ao consultar:', error.message);
      return res.status(503).json({
        status: false,
        code: 'BONUS_LEDGER_UNAVAILABLE',
        error: 'Não foi possível carregar o histórico de bônus agora.',
      });
    }

    const rows = data || [];
    const profiles = await loadProfilesByIds(rows.map((r) => r.user_id));

    return res.status(200).json({
      status: true,
      items: rows.map((row) => normalizeRow(row, profiles)),
      ...paginationMeta(count ?? rows.length, page, pageSize),
      search_truncated: searchTruncated,
      filters: { search, source: source || null, from: fromIso, to: toIso, min_amount: minAmount, max_amount: maxAmount },
    });
  } catch (err) {
    if (err?.message === 'PROFILE_SEARCH_FAILED' || err?.message === 'PROFILES_UNAVAILABLE') {
      return res.status(503).json({
        status: false,
        code: 'BONUS_LEDGER_UNAVAILABLE',
        error: 'Não foi possível carregar o histórico de bônus agora.',
      });
    }
    console.error('[admin-retention/bonus-ledger] erro inesperado:', err?.message || err);
    return res.status(500).json({
      status: false,
      code: 'INTERNAL_ERROR',
      error: 'Erro interno ao processar a solicitação.',
    });
  }
}
