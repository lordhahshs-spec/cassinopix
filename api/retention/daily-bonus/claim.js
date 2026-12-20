import crypto from 'node:crypto';
import { supabaseAdmin, parseBody } from '../../_lib.js';
import {
  setCors,
  resolveRetentionPlayer,
  getClientIp,
  buildDailyBonusState,
  assertDailyBonusStateConsistent,
  RetentionError,
} from '../_shared.js';

// POST /api/retention/daily-bonus/claim
// Body opcional: { request_id } (ou header Idempotency-Key)
// Autenticação: EXCLUSIVAMENTE JWT do Supabase Auth (sem 'supreme-token').
// O valor e o dia são definidos pelo banco (RPC claim_daily_bonus).
// Idempotência: mesmo request_id devolve a MESMA coleta (nunca credita duas vezes).
const REQUEST_ID_RE = /^[A-Za-z0-9_-]{8,100}$/;

function resolveRequestId(req, body) {
  const raw = String(
    body?.request_id ||
      req.headers['idempotency-key'] ||
      req.headers['x-idempotency-key'] ||
      ''
  ).trim();

  if (raw) return REQUEST_ID_RE.test(raw) ? raw : null;
  // Sem identificador informado: gera um para esta requisição (o cliente deve
  // reutilizar o mesmo id ao repetir uma tentativa cujo resultado é desconhecido).
  return crypto.randomUUID();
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
        error: 'Identificador de requisição inválido.',
      });
    }

    // Qualquer user_id enviado pelo cliente é ignorado propositalmente.
    const ip = getClientIp(req);

    // Estado inconsistente (next_available_at inválido com registro existente)
    // bloqueia a coleta antes de chamar a RPC.
    try {
      await assertDailyBonusStateConsistent(profileId);
    } catch (stateErr) {
      if (stateErr instanceof RetentionError) {
        return res.status(stateErr.status || 503).json({
          status: false,
          code: stateErr.code,
          error: stateErr.message,
        });
      }
      throw stateErr;
    }

    let rpc = null;
    try {
      const { data, error } = await supabaseAdmin.rpc('claim_daily_bonus', {
        p_user_id: profileId,
        p_request_id: requestId,
        p_ip: ip,
      });
      if (error) throw error;
      rpc = data;
    } catch (rpcErr) {
      console.error('[daily-bonus/claim] erro na RPC:', rpcErr?.message || rpcErr);
      return res.status(503).json({
        status: false,
        code: 'DAILY_BONUS_UNAVAILABLE',
        error: 'Não foi possível concluir a coleta do bônus agora. Tente novamente.',
      });
    }

    // Resposta da RPC precisa ser um objeto com status conhecido; qualquer
    // coisa diferente disso é tratada como falha (nunca como coleta concluída).
    const result = rpc && typeof rpc === 'object' ? rpc : null;
    const code = result ? String(result.status || '').toUpperCase() : '';

    if (!result || !code) {
      console.error('[daily-bonus/claim] resposta inesperada da RPC:', rpc);
      return res.status(502).json({
        status: false,
        code: 'DAILY_BONUS_INVALID_RESPONSE',
        error: 'Não foi possível confirmar a coleta do bônus. Tente novamente.',
      });
    }

    if (code === 'NOT_AVAILABLE') {
      let state = null;
      try {
        state = await buildDailyBonusState(profileId);
      } catch (e) {
        console.error('[daily-bonus/claim] falha ao recalcular estado:', e?.message || e);
      }
      return res.status(409).json({
        status: false,
        code: 'DAILY_BONUS_NOT_AVAILABLE',
        error: 'A próxima recompensa ainda não está disponível.',
        day: Number(result.day) || state?.current_day || null,
        next_available_at: result.next_available_at || state?.next_available_at || null,
        ...(state || {}),
      });
    }

    if (code === 'DISABLED') {
      return res.status(403).json({
        status: false,
        code: 'DAILY_BONUS_DISABLED',
        error: 'O bônus diário está desativado no momento.',
      });
    }

    if (code === 'BANNED') {
      return res.status(403).json({ status: false, code: 'BANNED', error: 'Conta suspensa.' });
    }

    if (code === 'NO_CONFIG') {
      return res.status(503).json({
        status: false,
        code: 'DAILY_BONUS_NOT_CONFIGURED',
        error: 'Recompensa indisponível no momento. Tente novamente mais tarde.',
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
      console.error('[daily-bonus/claim] status inesperado da RPC:', result);
      return res.status(502).json({
        status: false,
        code: 'DAILY_BONUS_FAILED',
        error: 'Não foi possível concluir a coleta do bônus.',
      });
    }

    // A coleta foi efetivada no banco. A atualização de estado é complementar:
    // se falhar, o crédito continua válido e o cliente pode consultar /state.
    let state = null;
    let stateError = null;
    try {
      state = await buildDailyBonusState(profileId);
    } catch (e) {
      stateError = 'STATE_REFRESH_FAILED';
      console.error('[daily-bonus/claim] falha ao recalcular estado:', e?.message || e);
    }

    return res.status(200).json({
      status: true,
      duplicate: result.duplicate === true,
      claim: {
        claim_id: result.claim_id,
        day: Number(result.day),
        amount: Number(result.amount),
        next_day: result.next_day != null ? Number(result.next_day) : null,
        next_available_at: result.next_available_at || null,
        claimed_at: result.claimed_at || null,
      },
      ...(state || { bonus_balance: null }),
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
    console.error('[daily-bonus/claim] erro inesperado:', err?.message || err);
    return res.status(503).json({
      status: false,
      code: 'DAILY_BONUS_UNAVAILABLE',
      error: 'Serviço temporariamente indisponível. Tente novamente em instantes.',
    });
  }
}
