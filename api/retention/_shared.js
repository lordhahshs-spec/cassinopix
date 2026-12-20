import { supabaseAdmin } from '../_lib.js';

// ---------------------------------------------------------------------------
// Helpers compartilhados do módulo de retenção (bônus diário / roleta)
//
// SEGURANÇA:
//  - Autenticação EXCLUSIVA por JWT válido do Supabase Auth (resolveRetentionPlayer).
//    O token fixo 'supreme-token' é rejeitado aqui — não existe sessão de admin
//    no sistema de recompensas.
//  - Todas as operações usam a SERVICE ROLE KEY. Se ela não existir no ambiente,
//    as funções retornam erro controlado (503) em vez de cair no fallback de
//    chave pública do supabaseAdmin (api/_lib.js).
//  - Nada de dados do cliente é usado como identidade: o id vem do JWT.
//
// INTEGRIDADE:
//  - Configuração ausente em retention_settings => erro controlado (nunca
//    presume o sistema ativado).
//  - Falha de consulta de perfil/saldo => erro controlado (nunca saldo zero).
//  - Estado inconsistente (next_available_at nulo/inválido com registro
//    existente) => coleta bloqueada + erro controlado.
// ---------------------------------------------------------------------------

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const JWT_RE = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;

export function isUuid(value) {
  return UUID_RE.test(String(value || ''));
}

// Erro controlado do módulo de retenção (nunca expõe detalhes internos).
export class RetentionError extends Error {
  constructor(code, message, status = 503) {
    super(message);
    this.name = 'RetentionError';
    this.code = code;
    this.status = status;
  }
}

export function setCors(res, methods = 'GET, POST, OPTIONS') {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', methods);
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, Idempotency-Key');
}

export function getClientIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) return fwd.split(',')[0].trim().slice(0, 64);
  const real = req.headers['x-real-ip'];
  if (typeof real === 'string' && real.trim()) return real.trim().slice(0, 64);
  const sock = req.socket?.remoteAddress || req.connection?.remoteAddress || '';
  return String(sock || '').slice(0, 64) || null;
}

export function toNumber(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

export function toIso(value) {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function toMs(value) {
  if (!value) return null;
  const t = new Date(value).getTime();
  return Number.isNaN(t) ? null : t;
}

// ---------------------------------------------------------------------------
// SERVICE ROLE — sem ela, nenhuma operação administrativa é executada.
// ---------------------------------------------------------------------------
export function hasServiceRoleKey() {
  return String(process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim().length > 0;
}

/**
 * Resolve o jogador autenticado EXCLUSIVAMENTE pelo JWT do Supabase Auth.
 * Retorna { profileId, profile } ou { error, status, code }.
 * Nunca aceita 'supreme-token', nunca aceita user_id do cliente.
 */
export async function resolveRetentionPlayer(req) {
  if (!hasServiceRoleKey()) {
    console.error('[retention] SUPABASE_SERVICE_ROLE_KEY ausente: operação administrativa bloqueada.');
    return {
      error: 'Serviço de recompensas indisponível no momento.',
      status: 503,
      code: 'RETENTION_SERVICE_UNAVAILABLE',
    };
  }

  const authHeader = req.headers?.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  if (!token) {
    return { error: 'Não autorizado: faça login para continuar.', status: 401, code: 'NO_TOKEN' };
  }

  // Sessões administrativas fixas ('supreme-token') NÃO são aceitas aqui.
  if (token === 'supreme-token') {
    return {
      error: 'Sessão administrativa não é aceita nas recompensas. Entre com sua conta de jogador.',
      status: 401,
      code: 'ADMIN_TOKEN_NOT_ALLOWED',
    };
  }

  if (!JWT_RE.test(token)) {
    return { error: 'Sessão inválida. Faça login novamente.', status: 401, code: 'INVALID_TOKEN' };
  }

  let user = null;
  try {
    const { data: authData, error: authErr } = await supabaseAdmin.auth.getUser(token);
    if (authErr || !authData?.user) {
      return { error: 'Sessão inválida. Faça login novamente.', status: 401, code: 'INVALID_SESSION' };
    }
    user = authData.user;
  } catch (err) {
    console.error('[retention] erro ao validar JWT:', err?.message || err);
    return { error: 'Não foi possível validar sua sessão agora.', status: 503, code: 'AUTH_UNAVAILABLE' };
  }

  const profileId = String(user.id || '');
  if (!isUuid(profileId)) {
    return { error: 'Sessão inválida. Faça login novamente.', status: 401, code: 'INVALID_SESSION' };
  }

  const { data: profile, error: profErr } = await supabaseAdmin
    .from('profiles')
    .select('id, bonus_balance, is_banned')
    .eq('id', profileId)
    .maybeSingle();

  if (profErr) {
    console.error('[retention] erro ao carregar perfil:', profErr.message);
    return { error: 'Não foi possível validar seu perfil agora.', status: 503, code: 'PROFILE_UNAVAILABLE' };
  }

  if (!profile) {
    return { error: 'Perfil do jogador não encontrado.', status: 404, code: 'PROFILE_NOT_FOUND' };
  }

  if (profile.is_banned) {
    return { error: 'Conta suspensa.', status: 403, code: 'BANNED' };
  }

  return { profileId: profile.id, profile };
}

// Somente fallback por coluna nula; a EXISTÊNCIA do registro é obrigatória.
const SETTINGS_COLUMN_DEFAULTS = {
  daily_bonus_interval_hours: 24,
  daily_bonus_window_hours: 24,
};

/**
 * Carrega retention_settings (id = 1).
 * Se o registro não existir, lança RetentionError (nunca presume ativado).
 */
export async function loadRetentionSettings() {
  const { data, error } = await supabaseAdmin
    .from('retention_settings')
    .select('*')
    .eq('id', 1)
    .maybeSingle();

  if (error) {
    console.error('[retention] falha ao carregar retention_settings:', error.message);
    throw new RetentionError(
      'RETENTION_SETTINGS_UNAVAILABLE',
      'Não foi possível carregar a configuração das recompensas agora. Tente novamente em instantes.',
      503
    );
  }

  if (!data) {
    console.error('[retention] retention_settings (id=1) ausente: bônus bloqueado por segurança.');
    throw new RetentionError(
      'DAILY_BONUS_NOT_CONFIGURED',
      'Recompensa indisponível no momento. Tente novamente mais tarde.',
      503
    );
  }

  const settings = { ...data };

  // Colunas nulas recebem apenas o default estrutural (nunca habilitam nada).
  if (settings.daily_bonus_interval_hours == null) {
    settings.daily_bonus_interval_hours = SETTINGS_COLUMN_DEFAULTS.daily_bonus_interval_hours;
  }
  if (settings.daily_bonus_window_hours == null) {
    settings.daily_bonus_window_hours = SETTINGS_COLUMN_DEFAULTS.daily_bonus_window_hours;
  }
  // Sem valor explícito TRUE, o módulo permanece desativado.
  settings.daily_bonus_enabled = settings.daily_bonus_enabled === true;
  settings.daily_bonus_reset_on_miss = settings.daily_bonus_reset_on_miss === true;

  return settings;
}

export async function loadDailyBonusDays() {
  const { data, error } = await supabaseAdmin
    .from('daily_bonus_days')
    .select('day, amount, is_active')
    .order('day', { ascending: true });

  if (error) {
    console.error('[retention] falha ao carregar daily_bonus_days:', error.message);
    throw new RetentionError(
      'DAILY_BONUS_CONFIG_UNAVAILABLE',
      'Não foi possível carregar a sequência de recompensas agora. Tente novamente em instantes.',
      503
    );
  }

  return (data || []).map((row) => ({
    day: Number(row.day),
    amount: toNumber(row.amount),
    is_active: row.is_active === true,
  }));
}

/**
 * Verifica a consistência do registro em daily_bonus_state.
 * Se existir registro, next_available_at DEVE ser uma data válida.
 * Lança RetentionError quando inconsistente (coleta bloqueada).
 */
export async function assertDailyBonusStateConsistent(profileId) {
  const { data, error } = await supabaseAdmin
    .from('daily_bonus_state')
    .select('user_id, next_available_at')
    .eq('user_id', profileId)
    .maybeSingle();

  if (error) {
    console.error('[retention] falha ao validar daily_bonus_state:', error.message);
    throw new RetentionError(
      'DAILY_BONUS_UNAVAILABLE',
      'Não foi possível validar o seu bônus agora. Tente novamente em instantes.',
      503
    );
  }

  if (!data) return { hasState: false, nextAvailableMs: null };

  const nextAvailableMs = toMs(data.next_available_at);
  if (nextAvailableMs == null) {
    console.error('[retention] daily_bonus_state inconsistente (next_available_at inválido) para', profileId);
    throw new RetentionError(
      'DAILY_BONUS_STATE_INCONSISTENT',
      'Não foi possível validar o seu bônus agora. Fale com o suporte se o problema persistir.',
      409
    );
  }

  return { hasState: true, nextAvailableMs };
}

/**
 * Estado completo do bônus diário do usuário autenticado.
 *
 * Regras (idênticas às da RPC claim_daily_bonus no banco):
 *  1. Sem histórico  -> dia 1 disponível imediatamente.
 *  2. Após coletar   -> próximo dia libera em last_claim_at + interval_hours (24h).
 *  3. Tolerância     -> a sequência é mantida até next_available_at + window_hours (24h).
 *                       Ou seja: ~48h após a última coleta sem voltar => reinicia no dia 1.
 *  4. Dia com configuração inativa/inexistente => NÃO pode coletar.
 *  5. Configuração ausente / perfil ausente / saldo inválido => erro controlado.
 */
export async function buildDailyBonusState(profileId) {
  const settings = await loadRetentionSettings();
  const days = await loadDailyBonusDays();

  const [stateRes, claimsRes, profileRes] = await Promise.all([
    supabaseAdmin
      .from('daily_bonus_state')
      .select('user_id, current_day, last_claim_at, next_available_at, cycle_started_at, total_claims')
      .eq('user_id', profileId)
      .maybeSingle(),
    supabaseAdmin
      .from('daily_bonus_claims')
      .select('id, cycle_day, amount, claimed_at')
      .eq('user_id', profileId)
      .order('claimed_at', { ascending: false })
      .limit(10),
    supabaseAdmin
      .from('profiles')
      .select('bonus_balance')
      .eq('id', profileId)
      .maybeSingle(),
  ]);

  if (stateRes.error) {
    console.error('[retention] falha ao carregar daily_bonus_state:', stateRes.error.message);
    throw new RetentionError(
      'DAILY_BONUS_UNAVAILABLE',
      'Não foi possível carregar o seu bônus agora. Tente novamente em instantes.',
      503
    );
  }
  if (claimsRes.error) {
    console.error('[retention] falha ao carregar daily_bonus_claims:', claimsRes.error.message);
    throw new RetentionError(
      'DAILY_BONUS_UNAVAILABLE',
      'Não foi possível carregar o seu histórico de bônus agora. Tente novamente em instantes.',
      503
    );
  }
  if (profileRes.error) {
    console.error('[retention] falha ao carregar perfil/saldo promocional:', profileRes.error.message);
    throw new RetentionError(
      'PROFILE_UNAVAILABLE',
      'Não foi possível carregar o seu saldo promocional agora. Tente novamente em instantes.',
      503
    );
  }
  if (!profileRes.data) {
    throw new RetentionError('PROFILE_NOT_FOUND', 'Perfil do jogador não encontrado.', 404);
  }

  const rawBonus = profileRes.data.bonus_balance;
  const bonusBalance = Number(rawBonus);
  if (rawBonus === null || rawBonus === undefined || !Number.isFinite(bonusBalance) || bonusBalance < 0) {
    console.error('[retention] bonus_balance inválido para o perfil:', profileId, rawBonus);
    throw new RetentionError(
      'INVALID_BONUS_BALANCE',
      'Não foi possível validar o seu saldo promocional agora. Tente novamente em instantes.',
      503
    );
  }

  const state = stateRes.data || null;

  const enabled = settings.daily_bonus_enabled === true;
  const intervalHours = Math.max(1, toNumber(settings.daily_bonus_interval_hours, 24));
  const windowHours = Math.max(0, toNumber(settings.daily_bonus_window_hours, 24));
  const resetOnMiss = settings.daily_bonus_reset_on_miss === true;

  const nowMs = Date.now();
  const SKEW_MS = 2000; // margem: a liberação só ocorre APÓS next_available_at + margem

  let nextAvailableMs = null;
  let timeReleased = true;

  if (state) {
    nextAvailableMs = toMs(state.next_available_at);
    if (nextAvailableMs == null) {
      // Registro existe sem horário válido => estado inconsistente: bloqueia.
      console.error('[retention] daily_bonus_state inconsistente (next_available_at inválido) para', profileId);
      throw new RetentionError(
        'DAILY_BONUS_STATE_INCONSISTENT',
        'Não foi possível validar o seu bônus agora. Fale com o suporte se o problema persistir.',
        409
      );
    }
    // Só libera quando o servidor ultrapassar o horário + margem (nunca antecipa).
    timeReleased = nowMs >= nextAvailableMs + SKEW_MS;
  } else {
    // Sem histórico: primeira coleta imediatamente disponível.
    timeReleased = true;
  }

  // Momento em que a sequência reinicia por inatividade: next_available + tolerância.
  // Com intervalo 24h e tolerância 24h => ~48h após a última coleta.
  const resetAtMs = nextAvailableMs != null ? nextAvailableMs + windowHours * 3600 * 1000 : null;

  let currentDay = state ? Number(state.current_day) || 1 : 1;
  let sequenceReset = false;

  if (state && resetOnMiss && resetAtMs != null && nowMs > resetAtMs) {
    currentDay = 1;
    sequenceReset = true;
  }
  if (currentDay < 1 || currentDay > 7) currentDay = 1;

  const dayConfig = days.find((d) => d.day === currentDay) || null;
  const dayActive = !!(dayConfig && dayConfig.is_active && dayConfig.amount > 0);

  const canClaim = enabled && dayActive && timeReleased;
  const nextAvailableIso = canClaim ? null : toIso(nextAvailableMs);

  return {
    enabled,
    bonus_balance: bonusBalance,
    days: days.filter((d) => d.is_active).map((d) => ({ day: d.day, amount: d.amount })),
    current_day: currentDay,
    current_amount: dayActive ? dayConfig.amount : 0,
    current_day_active: dayActive,
    can_claim: canClaim,
    sequence_reset: sequenceReset,
    next_available_at: nextAvailableIso,
    // Usa a mesma margem (SKEW_MS) da liberação: 0 quando não há horário ou
    // quando a coleta já está liberada.
    seconds_until_next:
      canClaim || nextAvailableMs == null
        ? 0
        : Math.max(0, Math.ceil((nextAvailableMs + SKEW_MS - nowMs) / 1000)),
    last_claim_at: toIso(state?.last_claim_at),
    total_claims: state ? Number(state.total_claims) || 0 : 0,
    interval_hours: intervalHours,
    window_hours: windowHours,
    reset_on_miss: resetOnMiss,
    reset_at: resetOnMiss && resetAtMs != null ? toIso(resetAtMs) : null,
    history: (claimsRes.data || []).map((row) => ({
      id: row.id,
      day: Number(row.cycle_day),
      amount: toNumber(row.amount),
      claimed_at: toIso(row.claimed_at),
    })),
    server_time: new Date(nowMs).toISOString(),
  };
}
