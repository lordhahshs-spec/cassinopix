import { resolvePlayerProfile } from '../../_lib.js';
import { setCors, resolveProfileId, buildDailyBonusState } from '../_shared.js';

// GET /api/retention/daily-bonus/state
// Retorna a configuração da sequência (dias 1..7), o estado do usuário
// autenticado, o valor disponível, o próximo horário de coleta e o histórico.
// O usuário é SEMPRE o do JWT — nenhum id é aceito pela query/body.
export default async function handler(req, res) {
  setCors(res, 'GET, OPTIONS');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') {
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

    const state = await buildDailyBonusState(profileId);
    return res.status(200).json({ status: true, ...state });
  } catch (err) {
    console.error('[daily-bonus/state] erro:', err);
    return res.status(503).json({
      status: false,
      error: 'Não foi possível carregar o bônus diário agora. Tente novamente em instantes.',
    });
  }
}
