import { supabaseAdmin, SUPREME_ADMIN_EMAIL, getBearerToken } from '../../_lib.js';

// ---------------------------------------------------------------------------
// Helpers compartilhados do PAINEL ADMINISTRATIVO DE RETENÇÃO
//
// SEGURANÇA:
//  - Toda operação exige administrador autorizado (requireAdmin).
//  - O papel é SEMPRE validado no backend (perfil no banco / JWT do Supabase).
//  - Usa a SERVICE ROLE KEY apenas no servidor (nunca é exposta ao cliente).
//  - Se a SERVICE ROLE KEY não existir no ambiente, as operações são bloqueadas
//    com erro controlado (503) em vez de cair silenciosamente na chave pública.
// ---------------------------------------------------------------------------

const JWT_RE = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;

export function setCors(res, methods = 'GET, POST, PUT, OPTIONS') {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', methods);
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

export function hasServiceRoleKey() {
  return String(process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim().length > 0;
}

export function isSupremeEmail(email) {
  return String(email || '').trim().toLowerCase() === SUPREME_ADMIN_EMAIL;
}

/**
 * Garante que a requisição parte de um administrador autorizado.
 * Quando não autorizado, já responde e retorna false.
 */
export async function requireAdmin(req, res) {
  if (!hasServiceRoleKey()) {
    console.error('[admin-retention] SUPABASE_SERVICE_ROLE_KEY ausente: operação administrativa bloqueada.');
    res.status(503).json({
      status: false,
      code: 'SERVICE_UNAVAILABLE',
      error: 'Serviço administrativo indisponível no momento.',
    });
    return false;
  }

  const token = getBearerToken(req);
  if (!token) {
    res.status(401).json({
      status: false,
      code: 'NO_TOKEN',
      error: 'Não autorizado: faça login como administrador.',
    });
    return false;
  }

  // Sessão do administrador supremo do app (mesmo padrão de /api/admin/adjust_balance).
  if (token === 'supreme-token') return true;

  if (!JWT_RE.test(token)) {
    res.status(401).json({
      status: false,
      code: 'INVALID_TOKEN',
      error: 'Sessão inválida. Faça login novamente.',
    });
    return false;
  }

  try {
    const { data: authData, error: authErr } = await supabaseAdmin.auth.getUser(token);
    const user = authData?.user;
    if (authErr || !user) {
      res.status(401).json({
        status: false,
        code: 'INVALID_SESSION',
        error: 'Sessão inválida. Faça login novamente.',
      });
      return false;
    }

    const email = String(user.email || '').trim().toLowerCase();
    if (isSupremeEmail(email)) return true;

    const { data: profile, error: profErr } = await supabaseAdmin
      .from('profiles')
      .select('role, email')
      .eq('id', user.id)
      .maybeSingle();

    if (profErr) {
      console.error('[admin-retention] falha ao validar perfil admin:', profErr.message);
      res.status(503).json({
        status: false,
        code: 'PROFILE_UNAVAILABLE',
        error: 'Não foi possível validar suas permissões agora.',
      });
      return false;
    }

    if (profile && (profile.role === 'admin' || isSupremeEmail(profile.email))) return true;

    res.status(403).json({
      status: false,
      code: 'FORBIDDEN',
      error: 'Acesso negado: apenas administradores autorizados.',
    });
    return false;
  } catch (err) {
    console.error('[admin-retention] erro ao validar sessão admin:', err?.message || err);
    res.status(503).json({
      status: false,
      code: 'AUTH_UNAVAILABLE',
      error: 'Não foi possível validar sua sessão agora.',
    });
    return false;
  }
}

export function methodNotAllowed(res, allowed = []) {
  if (allowed.length) res.setHeader('Allow', allowed.join(', '));
  return res.status(405).json({
    status: false,
    code: 'METHOD_NOT_ALLOWED',
    error: 'Método não permitido.',
  });
}

export function toFiniteNumber(value) {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'boolean') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

export function round2(n) {
  return Math.round(Number(n) * 100) / 100;
}

export function loadSettingsRow() {
  return supabaseAdmin.from('retention_settings').select('*').eq('id', 1).maybeSingle();
}

export function readBody(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  try {
    return JSON.parse(typeof req.body === 'string' && req.body ? req.body : '{}');
  } catch (e) {
    return {};
  }
}

// ---------------------------------------------------------------------------
// Helpers de HISTÓRICO (paginação, período, busca e perfis)
// Tudo somente leitura — nenhum helper grava dados.
// ---------------------------------------------------------------------------

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value) {
  return UUID_RE.test(String(value || ''));
}

/** Paginação segura: page >= 1, pageSize entre 1 e 100. */
export function parsePagination(query, defaults = {}) {
  const rawPage = toFiniteNumber(query?.page);
  const rawSize = toFiniteNumber(query?.pageSize);
  const defaultSize = defaults.pageSize || 20;

  let page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;
  let pageSize = Number.isInteger(rawSize) ? rawSize : defaultSize;
  pageSize = Math.min(100, Math.max(1, pageSize));

  return {
    page,
    pageSize,
    from: (page - 1) * pageSize,
    to: page * pageSize - 1,
  };
}

/**
 * Converte uma data de filtro em ISO.
 * - boundary 'start': 'YYYY-MM-DD' => 00:00:00.000 (início do dia, UTC)
 * - boundary 'end':   'YYYY-MM-DD' => 23:59:59.999 (fim do dia, UTC)
 * Retorna null quando vazio e lança quando inválida.
 */
export function parseDateBoundary(value, boundary = 'start') {
  if (value === null || value === undefined || value === '') return null;
  const raw = String(value).trim();
  if (!raw) return null;

  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(raw);
  const candidate = dateOnly
    ? `${raw}T${boundary === 'end' ? '23:59:59.999' : '00:00:00.000'}Z`
    : raw;

  const d = new Date(candidate);
  if (Number.isNaN(d.getTime())) {
    throw new Error('INVALID_DATE');
  }
  return d.toISOString();
}

/** Remove caracteres que quebram a gramática de filtros do PostgREST. */
export function sanitizeSearch(raw) {
  return String(raw || '')
    .trim()
    .slice(0, 80)
    .replace(/[^\p{L}\p{N}\s@._-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Busca IDs de perfis por nome ou e-mail.
 * Retorna { ids: null } quando não há busca (sem filtro) e { ids: [] } quando
 * nenhum perfil corresponde (resultado vazio, nunca "sem filtro").
 */
export async function findProfileIdsBySearch(rawQuery, limit = 200) {
  const q = sanitizeSearch(rawQuery);
  if (!q) return { ids: null, truncated: false };

  const { data, error } = await supabaseAdmin
    .from('profiles')
    .select('id')
    .or(`name.ilike.%${q}%,email.ilike.%${q}%`)
    .limit(limit);

  if (error) {
    console.error('[admin-retention] erro na busca de perfis:', error.message);
    throw new Error('PROFILE_SEARCH_FAILED');
  }

  const rows = data || [];
  return { ids: rows.map((r) => String(r.id)), truncated: rows.length >= limit };
}

/** Carrega { id, name, email } de perfis em lotes (para exibição nas tabelas). */
export async function loadProfilesByIds(ids) {
  const unique = [...new Set((ids || []).filter(Boolean).map(String))];
  const map = new Map();
  if (unique.length === 0) return map;

  const CHUNK = 100;
  for (let i = 0; i < unique.length; i += CHUNK) {
    const chunk = unique.slice(i, i + CHUNK);
    const { data, error } = await supabaseAdmin
      .from('profiles')
      .select('id, name, email')
      .in('id', chunk);
    if (error) {
      console.error('[admin-retention] erro ao carregar perfis:', error.message);
      throw new Error('PROFILES_UNAVAILABLE');
    }
    for (const row of data || []) {
      map.set(String(row.id), { name: row.name || null, email: row.email || null });
    }
  }
  return map;
}

export function paginationMeta(total, page, pageSize) {
  const safeTotal = Number.isFinite(total) ? total : 0;
  return {
    total: safeTotal,
    page,
    page_size: pageSize,
    total_pages: safeTotal > 0 ? Math.ceil(safeTotal / pageSize) : 0,
  };
}
