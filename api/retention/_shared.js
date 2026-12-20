import { supabaseAdmin } from '../_lib.js';

// ---------------------------------------------------------------------------
// Helpers compartilhados do módulo de retenção (bônus diário / roleta)
// Nenhuma função aqui confia em dados do navegador: o usuário é sempre
// resolvido a partir do JWT (resolvePlayerProfile) e as regras vivem no banco.
// ---------------------------------------------------------------------------

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value) {
  return UUID_RE.test(String(value || ''));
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

const DEFAULT_SETTINGS = {
  daily_bonus_enabled: true,
  daily_bonus_interval_hours: 24,
  daily_bonus_window_hours: 24,
  daily_bonus_reset_on_miss: true,
};

export async function loadRetentionSettings() {
  const { data, error } = await supabaseAdmin
    .from('retention_settings')
    .select('*')
    .eq('id', 1)
    .maybeSingle();

  if (error) throw new Error(`Falha ao carregar configurações: ${error.message}`);
  return { ...DEFAULT_SETTINGS, ...(data || {}) };
}

export async function loadDailyBonusDays() {
  const { data, error } = await supabaseAdmin
    .from('daily_bonus_days')
    .select('day, amount, is_active')
    .order('day', { ascending: true });

  if (error) throw new Error(`Falha ao carregar sequência de bônus: ${error.message}`);
  return (data || []).map((row) => ({
    day: Number(row.day),
    amount: toNumber(row.amount),
    is_active: row.is_active !== false,
  }));
}

// Extrai somente o ID do perfil autenticado (nunca de parâmetro do cliente)
export function resolveProfileId(resolved) {
  const id = resolved?.profile?.id || null;
  if (!id) return null;
  return isUuid(id) ? id : null;
}

/**
 * Monta o estado completo do bônus diário para o usuário autenticado.
 * Todas as decisões (dia atual, disponibilidade, reset por tolerância)
 * são calculadas no servidor a partir do relógio do banco/servidor.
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

  if (stateRes.error) throw new Error(`Falha ao carregar estado do bônus: ${stateRes.error.message}`);
  if (claimsRes.error) throw new Error(`Falha ao carregar histórico de bônus: ${claimsRes.error.message}`);

  const state = stateRes.data || null;
  const bonusBalance = toNumber(profileRes?.data?.bonus_balance, 0);

  const enabled = settings.daily_bonus_enabled !== false;
  const intervalHours = Math.max(1, toNumber(settings.daily_bonus_interval_hours, 24));
  const windowHours = Math.max(0, toNumber(settings.daily_bonus_window_hours, 24));
  const resetOnMiss = settings.daily_bonus_reset_on_miss !== false;

  const nowMs = Date.now();
  const nextAvailableMs = toMs(state?.next_available_at);
  const lastClaimMs = toMs(state?.last_claim_at);

  // Momento em que a sequência reinicia por inatividade (next_available + tolerância)
  const resetAtMs = nextAvailableMs != null ? nextAvailableMs + windowHours * 3600 * 1000 : null;

  let currentDay = state ? Number(state.current_day) || 1 : 1;
  let sequenceReset = false;

  if (state && resetOnMiss && resetAtMs != null && nowMs > resetAtMs) {
    // Passou da janela de tolerância: a sequência volta ao dia 1
    currentDay = 1;
    sequenceReset = true;
  }
  if (currentDay < 1 || currentDay > 7) currentDay = 1;

  const dayConfig = days.find((d) => d.day === currentDay) || null;

  // 1ª coleta (sem estado) está sempre liberada; depois respeita next_available_at
  const canClaim = enabled && (!state || nextAvailableMs == null || nowMs >= nextAvailableMs);
  const nextAvailableIso = canClaim ? null : toIso(state.next_available_at);

  return {
    enabled,
    bonus_balance: bonusBalance,
    days: days.filter((d) => d.is_active).map((d) => ({ day: d.day, amount: d.amount })),
    current_day: currentDay,
    current_amount: dayConfig ? dayConfig.amount : 0,
    current_day_active: !!(dayConfig && dayConfig.is_active),
    can_claim: canClaim,
    sequence_reset: sequenceReset,
    next_available_at: nextAvailableIso,
    seconds_until_next: canClaim ? 0 : Math.max(0, Math.ceil((nextAvailableMs - nowMs) / 1000)),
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
