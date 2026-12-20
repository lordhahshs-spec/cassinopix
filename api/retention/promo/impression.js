import { supabaseAdmin, parseBody } from '../../_lib.js';
import { setCors, resolveRetentionPlayer, RetentionError } from '../_shared.js';
import { PROMO_KEY, hasConfirmedDeposit, loadImpression, mapImpression } from './_shared.js';

// POST /api/retention/promo/impression
// Body: { event: 'shown' | 'dismissed' | 'cta' }
// Autenticação: EXCLUSIVAMENTE JWT do Supabase Auth.
// Registra/atualiza promo_impressions via service_role. converted_at e
// converted_deposit_id NÃO são tocados aqui (só o backend de depósito pode).
const ALLOWED_EVENTS = new Set(['shown', 'dismissed', 'cta']);
const IMPRESSION_COLUMNS =
  'user_id, promo, shown_count, first_shown_at, last_shown_at, dismissed_at, cta_clicked_at';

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
    const event = String(body?.event || '').trim().toLowerCase();

    if (!ALLOWED_EVENTS.has(event)) {
      return res.status(400).json({
        status: false,
        code: 'INVALID_EVENT',
        error: 'Evento inválido.',
      });
    }

    if (event === 'shown') {
      // Nunca registra impressão para quem já depositou (verificação no servidor).
      const deposited = await hasConfirmedDeposit(profileId);
      if (deposited) {
        return res.status(200).json({
          status: true,
          recorded: false,
          should_show: false,
          has_confirmed_deposit: true,
          impression: null,
        });
      }

      // Se já existe registro, não conta nova exibição (popup é único por usuário).
      const existing = await loadImpression(profileId);
      if (existing) {
        return res.status(200).json({
          status: true,
          recorded: false,
          should_show: false,
          impression: mapImpression(existing),
        });
      }

      const { data, error } = await supabaseAdmin
        .from('promo_impressions')
        .insert({ user_id: profileId, promo: PROMO_KEY })
        .select(IMPRESSION_COLUMNS)
        .maybeSingle();

      if (error) {
        if (error.code === '23505') {
          const concurrent = await loadImpression(profileId);
          return res.status(200).json({
            status: true,
            recorded: false,
            should_show: false,
            impression: mapImpression(concurrent),
          });
        }
        console.error('[promo/impression] falha ao inserir impressão:', error.message);
        return res.status(503).json({
          status: false,
          code: 'PROMO_UNAVAILABLE',
          error: 'Não foi possível registrar a promoção agora.',
        });
      }

      return res.status(200).json({
        status: true,
        recorded: true,
        should_show: false,
        impression: mapImpression(data),
      });
    }

    const nowIso = new Date().toISOString();
    const patch = event === 'dismissed' ? { dismissed_at: nowIso } : { cta_clicked_at: nowIso };

    const { data, error } = await supabaseAdmin
      .from('promo_impressions')
      .update(patch)
      .eq('user_id', profileId)
      .eq('promo', PROMO_KEY)
      .select(IMPRESSION_COLUMNS)
      .maybeSingle();

    if (error) {
      console.error('[promo/impression] falha ao atualizar impressão:', error.message);
      return res.status(503).json({
        status: false,
        code: 'PROMO_UNAVAILABLE',
        error: 'Não foi possível registrar a promoção agora.',
      });
    }

    return res.status(200).json({
      status: true,
      recorded: !!data,
      impression: mapImpression(data),
    });
  } catch (err) {
    if (err instanceof RetentionError) {
      return res.status(err.status || 503).json({
        status: false,
        code: err.code,
        error: err.message,
      });
    }
    console.error('[promo/impression] erro inesperado:', err?.message || err);
    return res.status(503).json({
      status: false,
      code: 'PROMO_UNAVAILABLE',
      error: 'Serviço temporariamente indisponível. Tente novamente em instantes.',
    });
  }
}
