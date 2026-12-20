import {
  setCors,
  resolveRetentionPlayer,
  buildDailyBonusState,
  RetentionError,
} from '../_shared.js';

// GET /api/retention/daily-bonus/state
// Retorna dias 1..7, estado do usuário autenticado, valor disponível,
// próximo horário de coleta e histórico.
// Autenticação: EXCLUSIVAMENTE JWT do Supabase Auth (sem 'supreme-token').
// Nenhum id de usuário é aceito pela query/body.
export default async function handler(req, res) {
  setCors(res, 'GET, OPTIONS');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') {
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

    const state = await buildDailyBonusState(player.profileId);
    return res.status(200).json({ status: true, ...state });
  } catch (err) {
    if (err instanceof RetentionError) {
      return res.status(err.status || 503).json({
        status: false,
        code: err.code,
        error: err.message,
      });
    }
    console.error('[daily-bonus/state] erro:', err?.message || err);
    return res.status(503).json({
      status: false,
      code: 'DAILY_BONUS_UNAVAILABLE',
      error: 'Não foi possível carregar o bônus diário agora. Tente novamente em instantes.',
    });
  }
}
