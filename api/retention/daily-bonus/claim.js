import crypto from 'node:crypto';
import { supabaseAdmin, resolvePlayerProfile, parseBody } from '../../_lib.js';
import { setCors, resolveProfileId, getClientIp, buildDailyBonusState } from '../_shared.js';

// POST /api/retention/daily-bonus/claim
// Body opcional: { request_id } (ou header Idempotency-Key)
// A identidade vem exclusivamente do JWT; o valor e o dia são definidos
// pelo banco (RPC claim_daily_bonus). Idempotência garantida pelo request_id.
const REQUEST_ID_RE = /^[A-Za-z0-9_-]{8,100}$/;

function resolveRequestId(req, body) {
  const raw = String(
    body?.request_id ||
      req.headers['idempotency-key'] ||
      req.headers['x-idempotency-key'] ||
      ''
  ).trim();

  if (raw) return REQUEST_ID_RE.test(raw) ? raw : null;
  return crypto.randomUUID();
}

export default async function handler(req, res) {
  setCors(res, 'POST, OPTIONS');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') {
    return res.status(405).json({ status: false, error: 'Method not allowed' });
  }

  try {
    const resolved = await resolvePlayerProfile(req);
    if (resolved.error) {
      return res.status(resolved.status || 401).json({ status: false, error: resolved.error });
    }

    const profileId = resolveProfileId(resolved);
    if (!profileId) {
      return res.status(404).json({ status: false, error: 'Perfil do jogador não encontrado.' });
    }
    if (resolved.profile?.is_banned) {
      return res.status(403).json({ status: false, error: 'Conta suspensa.' });
    }

    const body = parseBody(req);
    const requestId = resolveRequestId(req, body);
    if (!requestId) {
      return res.status(400).json({
        status: false,
        error: 'Identificador de requisição inválido.',
      });
    }

    // Qualquer user_id enviado pelo cliente é ignorado propositalmente.
    const ip = getClientIp(req);

    const { data: rpc, error: rpcErr } = await supabaseAdmin.rpc('claim_daily_bonus', {
      p_user_id: profileId,
      p_request_id: requestId,
      p_ip: ip,
    });

    if (rpcErr) {
      console.error('[daily-bonus/claim] erro na RPC:', rpcErr);
      return res.status(503).json({
        status: false,
        error: 'Não foi possível coletar o bônus agora. Tente novamente em instantes.',
      });
    }

    const result = rpc || {};
    const code = String(result.status || '').toUpperCase();

    if (code === 'NOT_AVAILABLE') {
      const state = await buildDailyBonusState(profileId);
      return res.status(409).json({
        status: false,
        code: 'DAILY_BONUS_NOT_AVAILABLE',
        error: 'A próxima recompensa ainda não está disponível.',
        day: Number(result.day) || state.current_day,
        next_available_at: result.next_available_at || state.next_available_at,
        ...state,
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
      return res.status(403).json({ status: false, error: 'Conta suspensa.' });
    }

    if (code === 'NO_CONFIG') {
      return res.status(503).json({
        status: false,
        code: 'DAILY_BONUS_NOT_CONFIGURED',
        error: 'Recompensa indisponível no momento. Tente novamente mais tarde.',
      });
    }

    if (code === 'USER_NOT_FOUND') {
      return res.status(404).json({ status: false, error: 'Perfil do jogador não encontrado.' });
    }

    if (code === 'INVALID_USER' || code === 'INVALID_REQUEST') {
      return res.status(400).json({ status: false, error: 'Requisição inválida.' });
    }

    if (code !== 'OK') {
      console.error('[daily-bonus/claim] status inesperado:', result);
      return res.status(502).json({
        status: false,
        error: 'Não foi possível concluir a coleta do bônus.',
      });
    }

    const state = await buildDailyBonusState(profileId);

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
      ...state,
    });
  } catch (err) {
    console.error('[daily-bonus/claim] erro inesperado:', err);
    return res.status(503).json({
      status: false,
      error: 'Serviço temporariamente indisponível. Tente novamente em instantes.',
    });
  }
}
