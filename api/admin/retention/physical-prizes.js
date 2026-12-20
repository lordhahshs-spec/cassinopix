import { supabaseAdmin } from '../../_lib.js';
import {
  setCors,
  requireAdmin,
  methodNotAllowed,
  isUuid,
  readBody,
  parsePagination,
  parseDateBoundary,
  sanitizeSearch,
  findProfileIdsBySearch,
  loadProfilesByIds,
  paginationMeta,
} from './_shared.js';

// ---------------------------------------------------------------------------
// /api/admin/retention/physical-prizes
//   GET -> lista paginada de public.physical_prizes + perfil do ganhador
//          filtros: status (all|pending|delivered|cancelled), search, from, to
//   PUT -> marca UM prêmio físico como entregue: { id }
//
// ÚNICA escrita permitida nesta tarefa:
//   physical_prizes.status = 'delivered'
//   physical_prizes.delivered_at = NOW()
//   physical_prizes.updated_at = NOW()
// Nenhum outro registro/tabela é alterado. Não há exclusão.
// ---------------------------------------------------------------------------

const PENDING_STATUSES = ['pending_review', 'approved', 'shipped'];
const ALLOWED_STATUS_FILTERS = ['all', 'pending', 'delivered', 'cancelled', 'pending_review', 'approved', 'shipped'];

function normalizeRow(row, profiles) {
  const profile = profiles.get(String(row.user_id)) || null;
  return {
    id: row.id,
    spin_id: row.spin_id,
    prize_id: row.prize_id !== null && row.prize_id !== undefined ? Number(row.prize_id) : null,
    prize_label: row.prize_label,
    status: row.status,
    user_id: row.user_id,
    user_name: profile?.name || null,
    user_email: profile?.email || null,
    model: row.model || null,
    capacity: row.capacity || null,
    condition: row.condition || null,
    serial_number: row.serial_number || null,
    notes: row.notes || null,
    tracking_code: row.tracking_code || null,
    approved_at: row.approved_at || null,
    shipped_at: row.shipped_at || null,
    delivered_at: row.delivered_at || null,
    created_at: row.created_at,
    updated_at: row.updated_at || null,
  };
}

export default async function handler(req, res) {
  setCors(res, 'GET, PUT, OPTIONS');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET' && req.method !== 'PUT') {
    return methodNotAllowed(res, ['GET', 'PUT', 'OPTIONS']);
  }

  if (!(await requireAdmin(req, res))) return;

  try {
    if (req.method === 'GET') {
      const q = req.query || {};
      const { page, pageSize, from, to } = parsePagination(q, { pageSize: 20 });

      const statusFilter = String(q.status || 'all').trim().toLowerCase();
      if (!ALLOWED_STATUS_FILTERS.includes(statusFilter)) {
        return res.status(400).json({
          status: false,
          code: 'INVALID_INPUT',
          error: 'Filtro de status inválido.',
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
            filters: { status: statusFilter, search, from: fromIso, to: toIso },
          });
        }
      }

      let query = supabaseAdmin
        .from('physical_prizes')
        .select(
          'id, spin_id, user_id, prize_id, prize_label, status, model, capacity, condition, serial_number, notes, tracking_code, approved_at, shipped_at, delivered_at, created_at, updated_at',
          { count: 'exact' }
        )
        .order('created_at', { ascending: false })
        .range(from, to);

      if (statusFilter === 'pending') query = query.in('status', PENDING_STATUSES);
      else if (statusFilter !== 'all') query = query.eq('status', statusFilter);

      if (fromIso) query = query.gte('created_at', fromIso);
      if (toIso) query = query.lte('created_at', toIso);
      if (searchIds) query = query.in('user_id', searchIds);

      const { data, error, count } = await query;

      if (error) {
        console.error('[admin-retention/physical-prizes] erro ao consultar:', error.message);
        return res.status(503).json({
          status: false,
          code: 'PHYSICAL_PRIZES_UNAVAILABLE',
          error: 'Não foi possível carregar os prêmios físicos agora.',
        });
      }

      const rows = data || [];
      const profiles = await loadProfilesByIds(rows.map((r) => r.user_id));

      return res.status(200).json({
        status: true,
        items: rows.map((row) => normalizeRow(row, profiles)),
        ...paginationMeta(count ?? rows.length, page, pageSize),
        search_truncated: searchTruncated,
        filters: { status: statusFilter, search, from: fromIso, to: toIso },
      });
    }

    // PUT -> marcar como entregue
    const body = readBody(req);
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return res.status(400).json({ status: false, code: 'INVALID_INPUT', error: 'Corpo da requisição inválido.' });
    }
    for (const key of Object.keys(body)) {
      if (key !== 'id') {
        return res.status(400).json({ status: false, code: 'INVALID_INPUT', error: `Parâmetro não permitido: ${key}` });
      }
    }
    const id = String(body.id || '').trim();
    if (!isUuid(id)) {
      return res.status(400).json({ status: false, code: 'INVALID_INPUT', error: 'Prêmio físico inválido (id).' });
    }

    const { data: current, error: loadErr } = await supabaseAdmin
      .from('physical_prizes')
      .select('id, status, delivered_at, prize_label')
      .eq('id', id)
      .maybeSingle();

    if (loadErr) {
      console.error('[admin-retention/physical-prizes] erro ao carregar registro:', loadErr.message);
      return res.status(503).json({
        status: false,
        code: 'PHYSICAL_PRIZE_UNAVAILABLE',
        error: 'Não foi possível carregar o prêmio físico agora.',
      });
    }
    if (!current) {
      return res.status(404).json({ status: false, code: 'PHYSICAL_PRIZE_NOT_FOUND', error: 'Prêmio físico não encontrado.' });
    }
    if (current.status === 'delivered') {
      return res.status(409).json({
        status: false,
        code: 'ALREADY_DELIVERED',
        error: 'Este prêmio já está marcado como entregue.',
      });
    }
    if (current.status === 'cancelled') {
      return res.status(409).json({
        status: false,
        code: 'CANCELLED',
        error: 'Prêmio cancelado não pode ser marcado como entregue.',
      });
    }

    const nowIso = new Date().toISOString();
    const { data: updated, error: saveErr } = await supabaseAdmin
      .from('physical_prizes')
      .update({ status: 'delivered', delivered_at: nowIso, updated_at: nowIso })
      .eq('id', id)
      .neq('status', 'delivered')
      .neq('status', 'cancelled')
      .select('id, status, delivered_at')
      .maybeSingle();

    if (saveErr) {
      console.error('[admin-retention/physical-prizes] erro ao marcar como entregue:', saveErr.message);
      return res.status(500).json({
        status: false,
        code: 'SAVE_FAILED',
        error: 'Não foi possível marcar o prêmio como entregue. Tente novamente.',
      });
    }
    if (!updated) {
      return res.status(409).json({
        status: false,
        code: 'CONFLICT',
        error: 'O registro foi alterado por outra operação. Atualize a lista e tente novamente.',
      });
    }

    return res.status(200).json({
      status: true,
      prize: { id: updated.id, status: updated.status, delivered_at: updated.delivered_at },
      message: 'Prêmio marcado como entregue.',
    });
  } catch (err) {
    if (err?.message === 'PROFILE_SEARCH_FAILED' || err?.message === 'PROFILES_UNAVAILABLE') {
      return res.status(503).json({
        status: false,
        code: 'PHYSICAL_PRIZES_UNAVAILABLE',
        error: 'Não foi possível carregar os prêmios físicos agora.',
      });
    }
    console.error('[admin-retention/physical-prizes] erro inesperado:', err?.message || err);
    return res.status(500).json({
      status: false,
      code: 'INTERNAL_ERROR',
      error: 'Erro interno ao processar a solicitação.',
    });
  }
}
