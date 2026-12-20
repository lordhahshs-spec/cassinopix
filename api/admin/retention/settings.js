import { supabaseAdmin } from '../../_lib.js';
import {
  setCors,
  requireAdmin,
  methodNotAllowed,
  toFiniteNumber,
  round2,
  loadSettingsRow,
  readBody,
} from './_shared.js';

// ---------------------------------------------------------------------------
// /api/admin/retention/settings
//   GET  -> configurações atuais (retention_settings id = 1)
//   PUT  -> salva alterações parciais com validação estrita de tipo/limites
//
// Campos gerenciados (todos já existentes na tabela retention_settings):
//   Roleta:          roulette_enabled, roulette_min_deposit, roulette_interval_hours,
//                    roulette_boost_enabled, roulette_boost_threshold,
//                    roulette_boost_factor, roulette_boost_validity_hours,
//                    roulette_show_probabilities
//   Bônus diário:    daily_bonus_enabled, daily_bonus_interval_hours,
//                    daily_bonus_window_hours, daily_bonus_reset_on_miss
//
// NÃO altera saldos, depósitos, saques, apostas nem RPCs financeiras.
// ---------------------------------------------------------------------------

const BOOL_FIELDS = [
  'roulette_enabled',
  'roulette_boost_enabled',
  'roulette_show_probabilities',
  'daily_bonus_enabled',
  'daily_bonus_reset_on_miss',
];

const INT_FIELDS = {
  roulette_interval_hours: { min: 1, max: 720 },
  roulette_boost_validity_hours: { min: 0, max: 8760 },
  daily_bonus_interval_hours: { min: 1, max: 720 },
  daily_bonus_window_hours: { min: 0, max: 720 },
};

const MONEY_FIELDS = {
  roulette_min_deposit: { min: 0.01, max: 100000 },
  roulette_boost_threshold: { min: 0, max: 100000 },
  roulette_boost_factor: { min: 0.01, max: 100 },
};

const ALLOWED_KEYS = new Set([
  ...BOOL_FIELDS,
  ...Object.keys(INT_FIELDS),
  ...Object.keys(MONEY_FIELDS),
]);

function validate(body) {
  const updates = {};

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'Corpo da requisição inválido.' };
  }

  for (const key of Object.keys(body)) {
    if (!ALLOWED_KEYS.has(key)) {
      return { error: `Parâmetro não permitido: ${key}` };
    }
  }

  for (const field of BOOL_FIELDS) {
    if (body[field] === undefined) continue;
    if (typeof body[field] !== 'boolean') {
      return { error: `O campo ${field} deve ser booleano.` };
    }
    updates[field] = body[field];
  }

  for (const [field, limits] of Object.entries(INT_FIELDS)) {
    if (body[field] === undefined) continue;
    const n = toFiniteNumber(body[field]);
    if (n === null || !Number.isInteger(n) || n < limits.min || n > limits.max) {
      return { error: `O campo ${field} deve ser um inteiro entre ${limits.min} e ${limits.max}.` };
    }
    updates[field] = n;
  }

  for (const [field, limits] of Object.entries(MONEY_FIELDS)) {
    if (body[field] === undefined) continue;
    const n = toFiniteNumber(body[field]);
    if (n === null || n < limits.min || n > limits.max) {
      return { error: `O campo ${field} deve estar entre ${limits.min} e ${limits.max}.` };
    }
    updates[field] = field === 'roulette_boost_factor'
      ? Math.round(n * 10000) / 10000
      : round2(n);
  }

  if (Object.keys(updates).length === 0) {
    return { error: 'Nenhuma configuração informada para atualizar.' };
  }

  return { updates };
}

function normalizeSettings(row) {
  return {
    id: row.id,
    roulette_enabled: row.roulette_enabled === true,
    roulette_min_deposit: Number(row.roulette_min_deposit) || 0,
    roulette_interval_hours: Number(row.roulette_interval_hours) || 24,
    roulette_boost_enabled: row.roulette_boost_enabled === true,
    roulette_boost_threshold: Number(row.roulette_boost_threshold) || 0,
    roulette_boost_factor: Number(row.roulette_boost_factor) || 0,
    roulette_boost_validity_hours: Number(row.roulette_boost_validity_hours) || 0,
    roulette_show_probabilities: row.roulette_show_probabilities === true,
    daily_bonus_enabled: row.daily_bonus_enabled === true,
    daily_bonus_interval_hours: Number(row.daily_bonus_interval_hours) || 24,
    daily_bonus_window_hours: Number(row.daily_bonus_window_hours) || 0,
    daily_bonus_reset_on_miss: row.daily_bonus_reset_on_miss === true,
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
      const { data, error } = await loadSettingsRow();
      if (error) {
        console.error('[admin-retention/settings] erro ao carregar:', error.message);
        return res.status(503).json({
          status: false,
          code: 'SETTINGS_UNAVAILABLE',
          error: 'Não foi possível carregar as configurações agora.',
        });
      }
      if (!data) {
        return res.status(404).json({
          status: false,
          code: 'SETTINGS_NOT_FOUND',
          error: 'Registro de configurações (retention_settings id=1) não encontrado.',
        });
      }
      return res.status(200).json({ status: true, settings: normalizeSettings(data) });
    }

    // PUT
    const { updates, error: validationError } = validate(readBody(req));
    if (validationError) {
      return res.status(400).json({ status: false, code: 'INVALID_INPUT', error: validationError });
    }

    const { data, error } = await supabaseAdmin
      .from('retention_settings')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', 1)
      .select()
      .maybeSingle();

    if (error) {
      console.error('[admin-retention/settings] erro ao salvar:', error.message);
      return res.status(500).json({
        status: false,
        code: 'SAVE_FAILED',
        error: 'Não foi possível salvar as configurações. Verifique os valores e tente novamente.',
      });
    }
    if (!data) {
      return res.status(404).json({
        status: false,
        code: 'SETTINGS_NOT_FOUND',
        error: 'Registro de configurações (retention_settings id=1) não encontrado.',
      });
    }

    return res.status(200).json({
      status: true,
      settings: normalizeSettings(data),
      message: 'Configurações salvas com sucesso.',
    });
  } catch (err) {
    console.error('[admin-retention/settings] erro inesperado:', err?.message || err);
    return res.status(500).json({
      status: false,
      code: 'INTERNAL_ERROR',
      error: 'Erro interno ao processar a solicitação.',
    });
  }
}
