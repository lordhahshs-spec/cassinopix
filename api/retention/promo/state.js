import { setCors, resolveRetentionPlayer, RetentionError } from '../_shared.js';
import { buildPromoState } from './_shared.js';

// GET /api/retention/promo/state
// Autenticação: EXCLUSIVAMENTE JWT do Supabase Auth.
// O backend verifica em public.deposits se o usuário já depositou (nunca confia
// em elegibilidade enviada pelo frontend).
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

    const state = await buildPromoState(player.profileId);
    return res.status(200).json({ status: true, ...state });
  } catch (err) {
    if (err instanceof RetentionError) {
      return res.status(err.status || 503).json({
        status: false,
        code: err.code,
        error: err.message,
      });
    }
    console.error('[promo/state] erro:', err?.message || err);
    return res.status(503).json({
      status: false,
      code: 'PROMO_UNAVAILABLE',
      error: 'Não foi possível carregar a promoção agora. Tente novamente em instantes.',
    });
  }
}
