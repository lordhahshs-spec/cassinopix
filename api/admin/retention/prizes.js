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
// /api/admin/retention/prizes
//   GET -> lista de prêmios da roleta + probabilidades CALCULADAS NO BACKEND
//          (normal e com chance dobrada) + contagem de prêmios físicos
//   PUT -> atualiza UM prêmio (label, amount, weight, stock, is_active, prize_type)
//
// O sorteio continua EXCLUSIVAMENTE na RPC spin_roulette (servidor). Este
// endpoint nunca sorteia nem credita nada.
// ---------------------------------------------------------------------------

const ALLOWED_UPDATE_KEYS = new Set(['id', 'label', 'amount', 'weight', 'stock', 'is_active', 'prize_type']);

function num(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function computeProbabilities(prizes, settings) {
  const factor = num(settings?.roulette_boost_factor, 1) > 0 ? num(settings.roulette_boost_factor, 1) : 1;
  const boostEnabled = settings?.roulette_boost_enabled === true;

  const eligible = prizes.filter((p) => p.is_active && (p.stock === null || num(p.stock) > 0));

  let totalNormal = 0;
  let totalBoosted = 0;
  for (const p of eligible) {
    const w = Math.max(0, num(p.weight));
    totalNormal += w;
    totalBoosted += p.is_boost_exempt ? w : w * factor;
  }

  const byId = new Map();
  for (const p of eligible) {
    const w = Math.max(0, num(p.weight));
    const boostedW = p.is_boost_exempt ? w : w * factor;
    byId.set(p.id, {
      probability: totalNormal > 0 ? Math.round((w / totalNormal) * 100 * 10000) / 10000 : 0,
      boosted_probability: boostEnabled && totalBoosted > 0
        ? Math.round((boostedW / totalBoosted) * 100 * 10000) / 10000
        : null,
    });
  }

  return {
    byId,
    total_weight: Math.round(totalNormal * 1000000) / 1000000,
    boost_factor: factor,
    boost_enabled: boostEnabled,
  };
}

function normalizePrize(row, probs, physicalCounts) {
  const p = probs.byId.get(row.id);
  const counts = physicalCounts.get(row.id) || { pending: 0, delivered: 0 };
  return {
    id: Number(row.id),
    code: row.code,
    label: row.label,
    prize_type: row.prize_type,
    amount: num(row.amount),
    weight: num(row.weight),
    is_active: row.is_active === true,
    is_boost_exempt: row.is_boost_exempt === true,
    stock: row.stock === null || row.stock === undefined ? null : Number(row.stock),
    position: Number(row.position) || 0,
    color: row.color || null,
    probability: p ? p.probability : 0,
    boosted_probability: p ? p.boosted_probability : null,
    out_of_stock: row.stock !== null && row.stock !== undefined && Number(row.stock) <= 0,
    physical_pending: counts.pending,
    physical_delivered: counts.delivered,
    updated_at: row.updated_at || null,
  };
}

async function buildList() {
  const [prizesRes, settingsRes, physicalRes] = await Promise.all([
    supabaseAdmin
      .from('roulette_prizes')
      .select('*')
      .order('position', { ascending: true })
      .order('id', { ascending: true }),
    loadSettingsRow(),
    supabaseAdmin.from('physical_prizes').select('prize_id, status'),
  ]);

  if (prizesRes.error) {
    console.error('[admin-retention/prizes] erro ao carregar prêmios:', prizesRes.error.message);
    return { error: 'Não foi possível carregar os prêmios agora.' };
  }
  if (settingsRes.error) {
    console.error('[admin-retention/prizes] erro ao carregar settings:', settingsRes.error.message);
    return { error: 'Não foi possível carregar as configurações da roleta agora.' };
  }

  const rows = prizesRes.data || [];
  const settings = settingsRes.data || {};
  const probs = computeProbabilities(rows, settings);

  const physicalCounts = new Map();
  for (const row of physicalRes.data || []) {
    if (row.prize_id === null || row.prize_id === undefined) continue;
    const key = Number(row.prize_id);
    const entry = physicalCounts.get(key) || { pending: 0, delivered: 0 };
    if (row.status === 'pending_review' || row.status === 'approved' || row.status === 'shipped') entry.pending += 1;
    if (row.status === 'delivered') entry.delivered += 1;
    physicalCounts.set(key, entry);
  }

  return {
    prizes: rows.map((row) => normalizePrize(row, probs, physicalCounts)),
    meta: {
      total_weight: probs.total_weight,
      boost_factor: probs.boost_factor,
      boost_enabled: probs.boost_enabled,
      active_count: rows.filter((r) => r.is_active).length,
      total_count: rows.length,
    },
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
      const result = await buildList();
      if (result.error) {
        return res.status(503).json({ status: false, code: 'PRIZES_UNAVAILABLE', error: result.error });
      }
      return res.status(200).json({ status: true, ...result });
    }

    // PUT: atualiza um prêmio existente
    const body = readBody(req);
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return res.status(400).json({ status: false, code: 'INVALID_INPUT', error: 'Corpo da requisição inválido.' });
    }

    for (const key of Object.keys(body)) {
      if (!ALLOWED_UPDATE_KEYS.has(key)) {
        return res.status(400).json({
          status: false,
          code: 'INVALID_INPUT',
          error: `Parâmetro não permitido: ${key}`,
        });
      }
    }

    const id = toFiniteNumber(body.id);
    if (id === null || !Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ status: false, code: 'INVALID_INPUT', error: 'Prêmio inválido (id).' });
    }

    const { data: current, error: loadErr } = await supabaseAdmin
      .from('roulette_prizes')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (loadErr) {
      console.error('[admin-retention/prizes] erro ao carregar prêmio:', loadErr.message);
      return res.status(503).json({ status: false, code: 'PRIZE_UNAVAILABLE', error: 'Não foi possível carregar o prêmio agora.' });
    }
    if (!current) {
      return res.status(404).json({ status: false, code: 'PRIZE_NOT_FOUND', error: 'Prêmio não encontrado.' });
    }

    const update = {};

    // Tipo do prêmio (define a regra de valor: bônus > 0, físico = 0)
    let prizeType = current.prize_type;
    if (body.prize_type !== undefined) {
      if (body.prize_type !== 'bonus' && body.prize_type !== 'physical') {
        return res.status(400).json({ status: false, code: 'INVALID_INPUT', error: 'Tipo de prêmio inválido (bonus ou physical).' });
      }
      prizeType = body.prize_type;
      update.prize_type = prizeType;
    }

    if (body.label !== undefined) {
      if (typeof body.label !== 'string') {
        return res.status(400).json({ status: false, code: 'INVALID_INPUT', error: 'Nome do prêmio deve ser texto.' });
      }
      const label = body.label.trim();
      if (label.length < 1 || label.length > 80) {
        return res.status(400).json({ status: false, code: 'INVALID_INPUT', error: 'Nome do prêmio deve ter entre 1 e 80 caracteres.' });
      }
      update.label = label;
    }

    let amount = num(current.amount);
    if (body.amount !== undefined) {
      const n = toFiniteNumber(body.amount);
      if (n === null || n < 0 || n > 100000) {
        return res.status(400).json({ status: false, code: 'INVALID_INPUT', error: 'Valor do prêmio deve estar entre 0 e 100.000.' });
      }
      amount = round2(n);
    }

    // Regra do banco (chk_roulette_prize_amount):
    //   prêmio de bônus  => amount > 0
    //   prêmio físico    => amount = 0
    if (prizeType === 'physical') {
      if (body.amount !== undefined && amount !== 0) {
        return res.status(400).json({ status: false, code: 'INVALID_INPUT', error: 'Prêmios físicos precisam ter valor igual a zero.' });
      }
      if (amount !== 0) update.amount = 0;
    } else {
      if (!(amount > 0)) {
        return res.status(400).json({ status: false, code: 'INVALID_INPUT', error: 'Informe um valor maior que zero para o prêmio de bônus.' });
      }
      if (body.amount !== undefined) update.amount = amount;
    }

    if (body.weight !== undefined) {
      const n = toFiniteNumber(body.weight);
      if (n === null || n < 0 || n > 1000000) {
        return res.status(400).json({ status: false, code: 'INVALID_INPUT', error: 'Peso/probabilidade deve estar entre 0 e 1.000.000.' });
      }
      update.weight = Math.round(n * 1000000) / 1000000;
    }

    if (body.stock !== undefined) {
      if (body.stock === null || body.stock === '') {
        update.stock = null; // ilimitado
      } else {
        const n = toFiniteNumber(body.stock);
        if (n === null || !Number.isInteger(n) || n < 0 || n > 1000000) {
          return res.status(400).json({ status: false, code: 'INVALID_INPUT', error: 'Estoque deve ser um inteiro >= 0 (ou vazio para ilimitado).' });
        }
        update.stock = n;
      }
    }

    if (body.is_active !== undefined) {
      if (typeof body.is_active !== 'boolean') {
        return res.status(400).json({ status: false, code: 'INVALID_INPUT', error: 'is_active deve ser booleano.' });
      }
      update.is_active = body.is_active;
    }

    if (Object.keys(update).length === 0) {
      return res.status(400).json({ status: false, code: 'INVALID_INPUT', error: 'Nenhuma alteração informada.' });
    }

    const { data: saved, error: saveErr } = await supabaseAdmin
      .from('roulette_prizes')
      .update({ ...update, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .maybeSingle();

    if (saveErr) {
      console.error('[admin-retention/prizes] erro ao salvar prêmio:', saveErr.message);
      return res.status(500).json({
        status: false,
        code: 'SAVE_FAILED',
        error: 'Não foi possível salvar o prêmio. Verifique os valores e tente novamente.',
      });
    }
    if (!saved) {
      return res.status(404).json({ status: false, code: 'PRIZE_NOT_FOUND', error: 'Prêmio não encontrado.' });
    }

    const result = await buildList();
    if (result.error) {
      return res.status(200).json({
        status: true,
        prize: normalizePrize(saved, { byId: new Map() }, new Map()),
        message: 'Prêmio atualizado com sucesso.',
      });
    }

    return res.status(200).json({
      status: true,
      ...result,
      message: 'Prêmio atualizado com sucesso.',
    });
  } catch (err) {
    console.error('[admin-retention/prizes] erro inesperado:', err?.message || err);
    return res.status(500).json({
      status: false,
      code: 'INTERNAL_ERROR',
      error: 'Erro interno ao processar a solicitação.',
    });
  }
}
