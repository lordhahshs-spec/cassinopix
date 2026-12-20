import { supabaseAdmin } from '../../_lib.js';
import { toNumber, toIso, toMs, RetentionError } from '../_shared.js';

// ---------------------------------------------------------------------------
// Helpers da ROLETA (Tarefa 5) — reaproveitam os utilitários de ../_shared.js
// sem alterá-lo. Toda regra (prêmios, pesos, elegibilidade, intervalo, boost)
// mora no banco (RPC spin_roulette + tabelas de retenção).
// ---------------------------------------------------------------------------

export const ROULETTE_SKEW_MS = 2000; // margem: nunca antecipa a liberação
export const CONFIRMED_DEPOSIT_STATUSES = ['settled', 'paid', 'completed', 'credited'];

function settingsNumber(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

/**
 * Carrega a configuração da roleta. Exige a existência do registro em
 * retention_settings (falha segura, sem presumir ativação).
 */
export async function loadRouletteSettings() {
  const { data, error } = await supabaseAdmin
    .from('retention_settings')
    .select('*')
    .eq('id', 1)
    .maybeSingle();

  if (error) {
    console.error('[roulette] falha ao carregar retention_settings:', error.message);
    throw new RetentionError(
      'ROULETTE_CONFIG_UNAVAILABLE',
      'Não foi possível carregar a configuração da roleta agora. Tente novamente em instantes.',
      503
    );
  }

  if (!data) {
    console.error('[roulette] retention_settings (id=1) ausente: roleta bloqueada por segurança.');
    throw new RetentionError(
      'ROULETTE_NOT_CONFIGURED',
      'Roleta indisponível no momento. Tente novamente mais tarde.',
      503
    );
  }

  return {
    enabled: data.roulette_enabled === true,
    minDeposit: settingsNumber(data.roulette_min_deposit, 25),
    intervalHours: Math.max(1, settingsNumber(data.roulette_interval_hours, 24)),
    boostEnabled: data.roulette_boost_enabled === true,
    boostThreshold: settingsNumber(data.roulette_boost_threshold, 50),
    boostFactor: Math.max(1, settingsNumber(data.roulette_boost_factor, 2)),
    boostValidityHours: Math.max(0, settingsNumber(data.roulette_boost_validity_hours, 0)),
    showProbabilities: data.roulette_show_probabilities !== false,
  };
}

export async function loadRoulettePrizes() {
  const { data, error } = await supabaseAdmin
    .from('roulette_prizes')
    .select('id, code, label, prize_type, amount, weight, is_active, is_boost_exempt, stock, position')
    .eq('is_active', true)
    .order('position', { ascending: true })
    .order('id', { ascending: true });

  if (error) {
    console.error('[roulette] falha ao carregar roulette_prizes:', error.message);
    throw new RetentionError(
      'ROULETTE_CONFIG_UNAVAILABLE',
      'Não foi possível carregar os prêmios da roleta agora. Tente novamente em instantes.',
      503
    );
  }

  return (data || [])
    .map((row) => ({
      id: Number(row.id),
      code: String(row.code || ''),
      label: String(row.label || ''),
      type: row.prize_type === 'physical' ? 'physical' : 'bonus',
      amount: toNumber(row.amount, 0),
      weight: Math.max(0, toNumber(row.weight, 0)),
      boostExempt: row.is_boost_exempt === true,
      stock: row.stock == null ? null : Number(row.stock),
      position: Number(row.position) || 0,
    }))
    .filter((p) => p.code && p.weight >= 0);
}

/**
 * Probabilidades efetivas (percentuais) — espelham exatamente a RPC:
 *  - normal: peso / soma dos pesos (apenas prêmios disponíveis)
 *  - boost: prêmios não isentos têm peso multiplicado por boost_factor,
 *           prêmios isentos mantêm o peso original; normaliza sobre o total.
 */
export function computeProbabilities(prizes, settings, boostApplied) {
  const available = prizes.filter((p) => p.stock == null || p.stock > 0);
  const effectiveWeight = (p) =>
    boostApplied && settings.boostEnabled && !p.boostExempt
      ? p.weight * settings.boostFactor
      : p.weight;

  const total = available.reduce((acc, p) => acc + Math.max(effectiveWeight(p), 0), 0);
  if (total <= 0) return [];

  return available.map((p) => ({
    code: p.code,
    label: p.label,
    type: p.type,
    amount: p.amount,
    probability: Math.round((Math.max(effectiveWeight(p), 0) / total) * 1000000) / 10000,
  }));
}

async function loadProfileBonusBalance(profileId) {
  const { data, error } = await supabaseAdmin
    .from('profiles')
    .select('bonus_balance')
    .eq('id', profileId)
    .maybeSingle();

  if (error) {
    console.error('[roulette] falha ao carregar saldo promocional:', error.message);
    throw new RetentionError(
      'PROFILE_UNAVAILABLE',
      'Não foi possível carregar o seu saldo promocional agora. Tente novamente em instantes.',
      503
    );
  }
  if (!data) {
    throw new RetentionError('PROFILE_NOT_FOUND', 'Perfil do jogador não encontrado.', 404);
  }

  const raw = data.bonus_balance;
  const balance = Number(raw);
  if (raw == null || !Number.isFinite(balance) || balance < 0) {
    console.error('[roulette] bonus_balance inválido para o perfil:', profileId, raw);
    throw new RetentionError(
      'INVALID_BONUS_BALANCE',
      'Não foi possível validar o seu saldo promocional agora. Tente novamente em instantes.',
      503
    );
  }
  return balance;
}

/**
 * Verifica o desbloqueio diretamente em public.deposits (fonte de verdade):
 * exige depósito com status confirmado e valor >= mínimo configurado.
 */
async function hasEligibleConfirmedDeposit(profileId, minDeposit) {
  const { data, error } = await supabaseAdmin
    .from('deposits')
    .select('id, status, amount')
    .eq('user_id', profileId)
    .gte('amount', minDeposit)
    .limit(50);

  if (error) {
    console.error('[roulette] falha ao consultar deposits:', error.message);
    throw new RetentionError(
      'ROULETTE_UNAVAILABLE',
      'Não foi possível validar sua elegibilidade agora. Tente novamente em instantes.',
      503
    );
  }

  return (data || []).some((d) => {
    const st = String(d.status || '').toLowerCase();
    return CONFIRMED_DEPOSIT_STATUSES.includes(st) && toNumber(d.amount, 0) >= minDeposit;
  });
}

/**
 * Estado completo da roleta para o usuário autenticado.
 * Espelha as mesmas regras de spin_roulette (margem de 2s para nunca antecipar).
 */
export async function buildRouletteState(profileId) {
  const settings = await loadRouletteSettings();
  const prizes = await loadRoulettePrizes();

  const [eligRes, lastSpinRes, historyRes, physicalRes, bonusBalance, unlockedByDeposit] =
    await Promise.all([
      supabaseAdmin
        .from('roulette_eligibility')
        .select('user_id, unlocked_at, unlock_deposit_id, boost_deposit_id, boost_expires_at, boost_used_at')
        .eq('user_id', profileId)
        .maybeSingle(),
      supabaseAdmin
        .from('roulette_spins')
        .select('created_at')
        .eq('user_id', profileId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabaseAdmin
        .from('roulette_spins')
        .select('id, prize_code, prize_label, prize_type, amount, boost_applied, created_at')
        .eq('user_id', profileId)
        .order('created_at', { ascending: false })
        .limit(10),
      supabaseAdmin
        .from('physical_prizes')
        .select('id, prize_label, status, created_at')
        .eq('user_id', profileId)
        .order('created_at', { ascending: false })
        .limit(5),
      loadProfileBonusBalance(profileId),
      hasEligibleConfirmedDeposit(profileId, settings.minDeposit),
    ]);

  if (eligRes.error) {
    console.error('[roulette] falha ao carregar elegibilidade:', eligRes.error.message);
    throw new RetentionError('ROULETTE_UNAVAILABLE', 'Não foi possível carregar a roleta agora. Tente novamente em instantes.', 503);
  }
  if (lastSpinRes.error || historyRes.error) {
    console.error('[roulette] falha ao carregar histórico:', (lastSpinRes.error || historyRes.error).message);
    throw new RetentionError('ROULETTE_UNAVAILABLE', 'Não foi possível carregar a roleta agora. Tente novamente em instantes.', 503);
  }
  if (physicalRes.error) {
    console.error('[roulette] falha ao carregar prêmios físicos:', physicalRes.error.message);
    throw new RetentionError('ROULETTE_UNAVAILABLE', 'Não foi possível carregar a roleta agora. Tente novamente em instantes.', 503);
  }

  const eligibility = eligRes.data || null;
  const eligible = !!eligibility || unlockedByDeposit;

  const nowMs = Date.now();
  const lastSpinMs = lastSpinRes.data ? toMs(lastSpinRes.data.created_at) : null;
  const nextAvailableMs =
    lastSpinMs != null ? lastSpinMs + settings.intervalHours * 3600 * 1000 : null;

  const timeReleased = nextAvailableMs == null || nowMs >= nextAvailableMs + ROULETTE_SKEW_MS;
  const canSpin = settings.enabled && eligible && timeReleased;

  // Chance dobrada disponível? (depósito > limite, ainda não consumido, dentro da validade)
  const boostExpiresMs = eligibility?.boost_expires_at ? toMs(eligibility.boost_expires_at) : null;
  const boostAvailable =
    settings.boostEnabled &&
    eligible &&
    !!eligibility?.boost_deposit_id &&
    !eligibility?.boost_used_at &&
    (boostExpiresMs == null || nowMs <= boostExpiresMs);

  const normalProbabilities = computeProbabilities(prizes, settings, false);
  const boostProbabilities = computeProbabilities(prizes, settings, true);

  const nextAvailableIso = canSpin ? null : toIso(nextAvailableMs);
  const secondsUntilNext =
    canSpin || nextAvailableMs == null
      ? 0
      : Math.max(0, Math.ceil((nextAvailableMs + ROULETTE_SKEW_MS - nowMs) / 1000));

  return {
    enabled: settings.enabled,
    eligible,
    min_deposit: settings.minDeposit,
    bonus_balance: bonusBalance,
    interval_hours: settings.intervalHours,
    can_spin: canSpin,
    next_available_at: nextAvailableIso,
    seconds_until_next: secondsUntilNext,
    last_spin_at: toIso(lastSpinRes.data?.created_at),
    unlocked_at: toIso(eligibility?.unlocked_at),
    unlock_deposit_id: eligibility?.unlock_deposit_id || null,
    boost: {
      enabled: settings.boostEnabled,
      available: boostAvailable,
      applied_to_next_spin: boostAvailable,
      threshold: settings.boostThreshold,
      factor: settings.boostFactor,
      validity_hours: settings.boostValidityHours,
      expires_at: boostAvailable ? toIso(boostExpiresMs) : null,
    },
    show_probabilities: settings.showProbabilities,
    probabilities: normalProbabilities,
    boost_probabilities: boostProbabilities,
    active_probabilities: boostAvailable ? boostProbabilities : normalProbabilities,
    prizes: prizes.map((p) => ({
      code: p.code,
      label: p.label,
      type: p.type,
      amount: p.amount,
      stock: p.stock,
      available: p.stock == null || p.stock > 0,
      boost_exempt: p.boostExempt,
    })),
    history: (historyRes.data || []).map((row) => ({
      id: row.id,
      code: row.prize_code,
      label: row.prize_label,
      type: row.prize_type,
      amount: toNumber(row.amount, 0),
      boost_applied: row.boost_applied === true,
      created_at: toIso(row.created_at),
    })),
    physical_prizes: (physicalRes.data || []).map((row) => ({
      id: row.id,
      label: row.prize_label,
      status: row.status,
      created_at: toIso(row.created_at),
    })),
    server_time: new Date(nowMs).toISOString(),
  };
}
