import { createRouter, createWebHistory } from 'vue-router';
import HomeView from './Pages/HomeView.vue';
import CasinoView from './Pages/CasinoView.vue';
import PromotionsView from './Pages/PromotionsView.vue';
import VipView from './Pages/VipView.vue';
import AffiliatesView from './Pages/AffiliatesView.vue';
import GamePlayView from './Pages/GamePlayView.vue';
import AdminDashboardView from './Pages/AdminDashboardView.vue';
import AdminSettingsView from './Pages/AdminSettingsView.vue';
import CallbacksView from './Pages/CallbacksView.vue';
import AffiliateDashboardView from './Pages/AffiliateDashboardView.vue';

const routes = [
  // Casino & Public Routes
  { path: '/', name: 'home', component: HomeView },
  { path: '/casino', name: 'casino', component: CasinoView },
  { path: '/promotions', name: 'promotions', component: PromotionsView },
  { path: '/vip', name: 'vip', component: VipView },
  { path: '/affiliates', name: 'affiliates', component: AffiliatesView },
  { path: '/games/play/:id/:slug?', name: 'game-play', component: GamePlayView },
  { path: '/affiliate', name: 'affiliate-dashboard', component: AffiliateDashboardView },

  // Admin Routes (Independent /dash pages)
  { path: '/dash', name: 'admin-dashboard', component: AdminDashboardView },
  { path: '/dash/callbacks', name: 'admin-callbacks', component: CallbacksView },
  { path: '/dash/settings', name: 'admin-settings', component: AdminSettingsView },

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
