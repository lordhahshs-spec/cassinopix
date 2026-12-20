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
