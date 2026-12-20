import { supabaseAdmin, parseBody } from '../../_lib.js';
import {
  setCors,
  resolveRetentionPlayer,
  getClientIp,
  RetentionError,
} from '../_shared.js';
import { buildRouletteState } from './shared.js';

// POST /api/retention/roulette/spin
// Body obrigatório: { request_id } (ou header Idempotency-Key)
// Autenticação: EXCLUSIVAMENTE JWT do Supabase Auth (sem 'supreme-token').
// O backend (RPC spin_roulette) é a ÚNICA autoridade do resultado: o cliente
// não envia prêmio, valor, saldo nem user_id. Idempotência por request_id.
const REQUEST_ID_RE = /^[A-Za-z0-9_-]{8,100}$/;

// Exige o request_id enviado pelo cliente — nunca é gerado no servidor,
// para que uma nova tentativa reutilize exatamente o mesmo identificador.
function resolveRequestId(req, body) {
  const raw = String(
    body?.request_id ||
      req.headers['idempotency-key'] ||
      req.headers['x-idempotency-key'] ||
      ''
  ).trim();

  if (!raw) return null;
  return REQUEST_ID_RE.test(raw) ? raw : null;
}

export default async function handler(req, res) {
  setCors(res, 'POST, OPTIONS');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') {
    return res.status(405).json({ status: false, error: 'Method not allowed' });
  }

  try {
    const player = await resolveRetentionPlayer(req);
    if (player.error) {
      return res.status(player.status || 401).json({
        status: false,
        code: player.code,
        error: player.error,
      });
    }

    const profileId = player.profileId;

    const body = parseBody(req);
    const requestId = resolveRequestId(req, body);
    if (!requestId) {
      return res.status(400).json({
        status: false,
        code: 'INVALID_REQUEST_ID',
        error: 'Identificador de requisição (request_id) obrigatório e inválido.',
      });
    }

    const ip = getClientIp(req);

    // A RPC é a autoridade final: valida elegibilidade (deposits), intervalo de
    // 24h, consumo único do boost, estoque do prêmio físico, sorteia com CSPRNG
    // e credita exclusivamente em profiles.bonus_balance (via credit_bonus).
    let rpc = null;
    try {
      const { data, error } = await supabaseAdmin.rpc('spin_roulette', {
        p_user_id: profileId,
        p_request_id: requestId,
        p_ip: ip,
      });
      if (error) throw error;
      rpc = data;
    } catch (rpcErr) {
      console.error('[roulette/spin] erro na RPC:', rpcErr?.message || rpcErr);
      return res.status(503).json({
        status: false,
        code: 'ROULETTE_UNAVAILABLE',
        error: 'Não foi possível girar a roleta agora. Tente novamente.',
      });
    }

    const result = rpc && typeof rpc === 'object' ? rpc : null;
    const code = result ? String(result.status || '').toUpperCase() : '';

    if (!result || !code) {
      console.error('[roulette/spin] resposta inesperada da RPC:', rpc);
      return res.status(502).json({
        status: false,
        code: 'ROULETTE_INVALID_RESPONSE',
        error: 'Não foi possível confirmar o giro. Tente novamente.',
      });
    }

    if (code === 'NOT_ELIGIBLE') {
      let state = null;
      try {
        state = await buildRouletteState(profileId);
      } catch (e) {
        console.error('[roulette/spin] falha ao recalcular estado:', e?.message || e);
      }
      return res.status(403).json({
        status: false,
        code: 'ROULETTE_NOT_ELIGIBLE',
        error: `Desbloqueie a roleta com um depósito confirmado a partir de R$ ${Number(result.min_deposit || 0).toFixed(2).replace('.', ',')}.`,
        min_deposit: Number(result.min_deposit || 0),
        ...(state || {}),
      });
    }

    if (code === 'NOT_AVAILABLE') {
      let state = null;
      try {
        state = await buildRouletteState(profileId);
      } catch (e) {
        console.error('[roulette/spin] falha ao recalcular estado:', e?.message || e);
      }
      return res.status(409).json({
        status: false,
        code: 'ROULETTE_NOT_AVAILABLE',
        error: 'Você já girou nas últimas 24 horas. Volte no próximo horário liberado.',
        next_available_at: result.next_available_at || state?.next_available_at || null,
        ...(state || {}),
      });
    }

    if (code === 'DISABLED') {
      return res.status(403).json({
        status: false,
        code: 'ROULETTE_DISABLED',
        error: 'A roleta está desativada no momento.',
      });
    }

    if (code === 'BANNED') {
      return res.status(403).json({ status: false, code: 'BANNED', error: 'Conta suspensa.' });
    }

    if (code === 'NO_PRIZES') {
      return res.status(503).json({
        status: false,
        code: 'ROULETTE_NOT_CONFIGURED',
        error: 'Roleta indisponível no momento. Tente novamente mais tarde.',
      });
    }

    if (code === 'USER_NOT_FOUND') {
      return res.status(404).json({
        status: false,
        code: 'PROFILE_NOT_FOUND',
        error: 'Perfil do jogador não encontrado.',
      });
    }

    if (code === 'INVALID_USER' || code === 'INVALID_REQUEST') {
      return res.status(400).json({ status: false, code: 'INVALID_REQUEST', error: 'Requisição inválida.' });
    }

    if (code !== 'OK') {
      console.error('[roulette/spin] status inesperado da RPC:', result);
      return res.status(502).json({
        status: false,
        code: 'ROULETTE_FAILED',
        error: 'Não foi possível concluir o giro.',
      });
    }

    // Giro efetivado no banco. Atualização de estado é complementar.
    let state = null;
    let stateError = null;
    try {
      state = await buildRouletteState(profileId);
    } catch (e) {
      stateError = 'STATE_REFRESH_FAILED';
      console.error('[roulette/spin] falha ao recalcular estado:', e?.message || e);
    }

    const prize = result.prize && typeof result.prize === 'object' ? result.prize : {};

    return res.status(200).json({
      status: true,
      duplicate: result.duplicate === true,
      spin: {
        spin_id: result.spin_id,
        prize: {
          code: prize.code,
          label: prize.label,
          type: prize.type === 'physical' ? 'physical' : 'bonus',
          amount: Number(prize.amount || 0),
        },
        boost_applied: result.boost_applied === true,
        boost_multiplier: Number(result.boost_multiplier || 1),
        // Prêmio físico fica PENDENTE de validação administrativa
        physical_prize_id: result.physical_prize_id || null,
        requires_admin_review: prize.type === 'physical',
        credit: result.credit || null,
        created_at: result.created_at || null,
        next_available_at: result.next_available_at || null,
      },
      ...(state || {
        bonus_balance: result.bonus_balance != null ? Number(result.bonus_balance) : null,
      }),
      ...(stateError ? { state_error: stateError } : {}),
    });
  } catch (err) {
    if (err instanceof RetentionError) {
      return res.status(err.status || 503).json({
        status: false,
        code: err.code,
        error: err.message,
      });
    }
    console.error('[roulette/spin] erro inesperado:', err?.message || err);
    return res.status(503).json({
      status: false,
      code: 'ROULETTE_UNAVAILABLE',
      error: 'Serviço temporariamente indisponível. Tente novamente em instantes.',
    });
  }
}
