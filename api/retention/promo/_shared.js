import { supabaseAdmin } from '../../_lib.js';
import { RetentionError } from '../_shared.js';
import { CONFIRMED_DEPOSIT_STATUSES, loadRouletteSettings } from '../roulette/shared.js';

// Helpers do POPUP PROMOCIONAL (Tarefa 7).
// A elegibilidade é decidida SEMPRE no servidor, consultando public.deposits
// (fonte de verdade). O frontend nunca informa se depositou ou não.

export const PROMO_KEY = 'roulette_promo';

const IMPRESSION_COLUMNS =
  'user_id, promo, shown_count, first_shown_at, last_shown_at, dismissed_at, cta_clicked_at';

export function mapImpression(row) {
  if (!row) return null;
  return {
    shown_count: Number(row.shown_count) || 0,
    first_shown_at: row.first_shown_at || null,
    last_shown_at: row.last_shown_at || null,
    dismissed_at: row.dismissed_at || null,
    cta_clicked_at: row.cta_clicked_at || null,
  };
}

/**
 * Verifica diretamente em public.deposits se o usuário já realizou algum
 * depósito confirmado. Qualquer valor/status confirmado desqualifica a promoção.
 */
export async function hasConfirmedDeposit(profileId) {
  const { data, error } = await supabaseAdmin
    .from('deposits')
    .select('id')
    .eq('user_id', profileId)
    .in('status', CONFIRMED_DEPOSIT_STATUSES)
    .limit(1);

  if (error) {
    console.error('[promo] falha ao consultar deposits:', error.message);
    throw new RetentionError(
      'PROMO_UNAVAILABLE',
      'Não foi possível verificar sua elegibilidade agora. Tente novamente em instantes.',
      503
    );
  }

  return (data || []).length > 0;
}

export async function loadImpression(profileId) {
  const { data, error } = await supabaseAdmin
    .from('promo_impressions')
    .select(IMPRESSION_COLUMNS)
    .eq('user_id', profileId)
    .eq('promo', PROMO_KEY)
    .maybeSingle();

  if (error) {
    console.error('[promo] falha ao carregar promo_impressions:', error.message);
    throw new RetentionError(
      'PROMO_UNAVAILABLE',
      'Não foi possível carregar a promoção agora. Tente novamente em instantes.',
      503
    );
  }

  return data || null;
}

/**
 * Estado do popup promocional para o usuário autenticado.
 * should_show só é true quando:
 *  - a roleta está habilitada (retention_settings.roulette_enabled),
 *  - o usuário NÃO possui depósito confirmado,
 *  - o usuário ainda não possui registro de impressão (mostrar uma única vez).
 */
export async function buildPromoState(profileId) {
  const settings = await loadRouletteSettings();

  const [deposited, impression] = await Promise.all([
    hasConfirmedDeposit(profileId),
    loadImpression(profileId),
  ]);

  const shouldShow = settings.enabled && !deposited && !impression;

  return {
    promo: PROMO_KEY,
    enabled: settings.enabled,
    has_confirmed_deposit: deposited,
    min_deposit: settings.minDeposit,
    boost_threshold: settings.boostThreshold,
    boost_factor: settings.boostFactor,
    should_show: shouldShow,
    impression: mapImpression(impression),
    server_time: new Date().toISOString(),
  };
}
