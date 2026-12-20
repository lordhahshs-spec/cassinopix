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
// /api/admin/retention/daily-bonus
//   GET -> { enabled, days: [{day, amount, is_active}] } (dias 1..7)
//   PUT -> { enabled?: boolean, days: [{ day, amount, is_active }] }
//
// Altera APENAS public.daily_bonus_days e retention_settings.daily_bonus_enabled.
// Não credita bônus, não toca em profiles.bonus_balance.
// ---------------------------------------------------------------------------

const ALLOWED_ROOT_KEYS = new Set(['enabled', 'days']);

async function loadDailyConfig() {
  const [settingsRes, daysRes] = await Promise.all([
    loadSettingsRow(),
    supabaseAdmin.from('daily_bonus_days').select('day, amount, is_active, updated_at').order('day', { ascending: true }),
  ]);

  if (settingsRes.error) {
    console.error('[admin-retention/daily-bonus] erro ao carregar settings:', settingsRes.error.message);
    return { error: 'Não foi possível carregar as configurações do bônus diário agora.' };
  }
  if (daysRes.error) {
    console.error('[admin-retention/daily-bonus] erro ao carregar dias:', daysRes.error.message);
    return { error: 'Não foi possível carregar os valores do bônus diário agora.' };
  }

  return {
    enabled: settingsRes.data?.daily_bonus_enabled === true,
    days: (daysRes.data || []).map((row) => ({
      day: Number(row.day),
      amount: Number(row.amount) || 0,
      is_active: row.is_active === true,
      updated_at: row.updated_at || null,
    })),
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
      const config = await loadDailyConfig();
      if (config.error) {
        return res.status(503).json({ status: false, code: 'DAILY_BONUS_UNAVAILABLE', error: config.error });
      }
      return res.status(200).json({ status: true, ...config });
    }

    const body = readBody(req);
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return res.status(400).json({ status: false, code: 'INVALID_INPUT', error: 'Corpo da requisição inválido.' });
    }

    for (const key of Object.keys(body)) {
      if (!ALLOWED_ROOT_KEYS.has(key)) {
        return res.status(400).json({ status: false, code: 'INVALID_INPUT', error: `Parâmetro não permitido: ${key}` });
      }
    }

    if (body.enabled !== undefined && typeof body.enabled !== 'boolean') {
      return res.status(400).json({ status: false, code: 'INVALID_INPUT', error: 'O campo enabled deve ser booleano.' });
    }

    const daysInput = body.days;
    if (!Array.isArray(daysInput)) {
      return res.status(400).json({ status: false, code: 'INVALID_INPUT', error: 'Informe os sete dias em "days".' });
    }
    if (daysInput.length !== 7) {
      return res.status(400).json({ status: false, code: 'INVALID_INPUT', error: 'O bônus diário deve ter exatamente 7 dias.' });
    }

    const seen = new Set();
    const days = [];
    for (const item of daysInput) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        return res.status(400).json({ status: false, code: 'INVALID_INPUT', error: 'Dia inválido na lista.' });
      }
      for (const key of Object.keys(item)) {
        if (!['day', 'amount', 'is_active'].includes(key)) {
          return res.status(400).json({ status: false, code: 'INVALID_INPUT', error: `Parâmetro não permitido no dia: ${key}` });
        }
      }
      const day = toFiniteNumber(item.day);
      if (day === null || !Number.isInteger(day) || day < 1 || day > 7 || seen.has(day)) {
        return res.status(400).json({ status: false, code: 'INVALID_INPUT', error: 'Cada dia de 1 a 7 deve aparecer exatamente uma vez.' });
      }
      seen.add(day);

      const amount = toFiniteNumber(item.amount);
      if (amount === null || amount <= 0 || amount > 100000) {
        return res.status(400).json({ status: false, code: 'INVALID_INPUT', error: `Valor do dia ${day} deve ser maior que zero e até 100.000.` });
      }
      if (typeof item.is_active !== 'boolean') {
        return res.status(400).json({ status: false, code: 'INVALID_INPUT', error: `O campo is_active do dia ${day} deve ser booleano.` });
      }
      days.push({ day, amount: round2(amount), is_active: item.is_active });
    }

    if (seen.size !== 7) {
      return res.status(400).json({ status: false, code: 'INVALID_INPUT', error: 'Cada dia de 1 a 7 deve aparecer exatamente uma vez.' });
    }

    if (body.enabled !== undefined) {
      const { data, error } = await supabaseAdmin
        .from('retention_settings')
        .update({ daily_bonus_enabled: body.enabled, updated_at: new Date().toISOString() })
        .eq('id', 1)
        .select('id')
        .maybeSingle();
      if (error) {
        console.error('[admin-retention/daily-bonus] erro ao salvar enabled:', error.message);
        return res.status(500).json({ status: false, code: 'SAVE_FAILED', error: 'Não foi possível salvar o status do bônus diário.' });
      }
      if (!data) {
        return res.status(404).json({ status: false, code: 'SETTINGS_NOT_FOUND', error: 'Registro de configurações (id=1) não encontrado.' });
      }
    }

    for (const day of days) {
      const { error } = await supabaseAdmin
        .from('daily_bonus_days')
        .update({
          amount: day.amount,
          is_active: day.is_active,
          updated_at: new Date().toISOString(),
        })
        .eq('day', day.day);
      if (error) {
        console.error('[admin-retention/daily-bonus] erro ao salvar dia', day.day, error.message);
        return res.status(500).json({
          status: false,
          code: 'SAVE_FAILED',
          error: `Não foi possível salvar o dia ${day.day}. Tente novamente.`,
        });
      }
    }

    const config = await loadDailyConfig();
    if (config.error) {
      return res.status(200).json({ status: true, message: 'Bônus diário salvo com sucesso.' });
    }
    return res.status(200).json({ status: true, ...config, message: 'Bônus diário salvo com sucesso.' });
  } catch (err) {
    console.error('[admin-retention/daily-bonus] erro inesperado:', err?.message || err);
    return res.status(500).json({ status: false, code: 'INTERNAL_ERROR', error: 'Erro interno ao processar a solicitação.' });
  }
}
