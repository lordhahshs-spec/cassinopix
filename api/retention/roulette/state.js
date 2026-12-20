import { setCors, resolveRetentionPlayer, RetentionError } from '../_shared.js';
import { buildRouletteState } from './shared.js';

// GET /api/retention/roulette/state
// Retorna prêmios, probabilidades (normal e com chance dobrada), elegibilidade,
// disponibilidade do giro, próximo horário, saldo promocional e histórico.
// Autenticação: EXCLUSIVAMENTE JWT do Supabase Auth (sem 'supreme-token').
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

    const state = await buildRouletteState(player.profileId);
    return res.status(200).json({ status: true, ...state });
  } catch (err) {
    if (err instanceof RetentionError) {
      return res.status(err.status || 503).json({
        status: false,
        code: err.code,
        error: err.message,
      });
    }
    console.error('[roulette/state] erro:', err?.message || err);
    return res.status(503).json({
      status: false,
      code: 'ROULETTE_UNAVAILABLE',
      error: 'Não foi possível carregar a roleta agora. Tente novamente em instantes.',
    });
  }
}
