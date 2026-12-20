import { createRouter, createWebHistory } from 'vue-router';
import HomeView from './Pages/HomeView.vue';
import PromotionsView from './Pages/PromotionsView.vue';
import VipView from './Pages/VipView.vue';
import AffiliatesView from './Pages/AffiliatesView.vue';
import GamePlayView from './Pages/GamePlayView.vue';
import AdminDashboardView from './Pages/AdminDashboardView.vue';
import AdminSettingsView from './Pages/AdminSettingsView.vue';
import AdminRetentionOverviewView from './Pages/AdminRetentionOverviewView.vue';
import AdminRetentionRouletteView from './Pages/AdminRetentionRouletteView.vue';
import AdminRetentionPrizesView from './Pages/AdminRetentionPrizesView.vue';
import AdminRetentionDailyBonusView from './Pages/AdminRetentionDailyBonusView.vue';
import AdminRetentionPromoView from './Pages/AdminRetentionPromoView.vue';
import AdminRetentionSpinsView from './Pages/AdminRetentionSpinsView.vue';
import AdminRetentionPhysicalPrizesView from './Pages/AdminRetentionPhysicalPrizesView.vue';
import AdminRetentionBonusLedgerView from './Pages/AdminRetentionBonusLedgerView.vue';
import AdminRetentionDailyBonusClaimsView from './Pages/AdminRetentionDailyBonusClaimsView.vue';
import CallbacksView from './Pages/CallbacksView.vue';
import AffiliateDashboardView from './Pages/AffiliateDashboardView.vue';

const routes = [
  // Casino & Public Routes
  { path: '/', name: 'home', component: HomeView },
  { path: '/promotions', name: 'promotions', component: PromotionsView },
  { path: '/vip', name: 'vip', component: VipView },
  { path: '/affiliates', name: 'affiliates', component: AffiliatesView },
  { path: '/games/play/:id/:slug?', name: 'game-play', component: GamePlayView },
  { path: '/affiliate', name: 'affiliate-dashboard', component: AffiliateDashboardView },

  // Admin Routes (Independent /dash pages)
  { path: '/dash', name: 'admin-dashboard', component: AdminDashboardView },
  { path: '/dash/callbacks', name: 'admin-callbacks', component: CallbacksView },
  { path: '/dash/settings', name: 'admin-settings', component: AdminSettingsView },

  // Admin / Retenção (Roleta, Prêmios, Bônus Diário, Promoções)
  { path: '/dash/retention', name: 'admin-retention-overview', component: AdminRetentionOverviewView, meta: { requiresAdmin: true } },
  { path: '/dash/retention/roulette', name: 'admin-retention-roulette', component: AdminRetentionRouletteView, meta: { requiresAdmin: true } },
  { path: '/dash/retention/prizes', name: 'admin-retention-prizes', component: AdminRetentionPrizesView, meta: { requiresAdmin: true } },
  { path: '/dash/retention/daily-bonus', name: 'admin-retention-daily-bonus', component: AdminRetentionDailyBonusView, meta: { requiresAdmin: true } },
  { path: '/dash/retention/promotion', name: 'admin-retention-promotion', component: AdminRetentionPromoView, meta: { requiresAdmin: true } },

  // Admin / Retenção — Histórico e premiações
  { path: '/dash/retention/spins', name: 'admin-retention-spins', component: AdminRetentionSpinsView, meta: { requiresAdmin: true } },
  { path: '/dash/retention/physical-prizes', name: 'admin-retention-physical-prizes', component: AdminRetentionPhysicalPrizesView, meta: { requiresAdmin: true } },
  { path: '/dash/retention/bonus-ledger', name: 'admin-retention-bonus-ledger', component: AdminRetentionBonusLedgerView, meta: { requiresAdmin: true } },
  { path: '/dash/retention/daily-bonus-claims', name: 'admin-retention-daily-bonus-claims', component: AdminRetentionDailyBonusClaimsView, meta: { requiresAdmin: true } },

  // Compatibility redirect for /callbacks -> /dash/callbacks
  { path: '/callbacks', redirect: '/dash/callbacks' },

  { path: '/:catchAll(.*)', redirect: '/' },
];

export const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior() {
    return { top: 0 };
  },
});
