import { createRouter, createWebHistory } from 'vue-router';
import HomeView from './Pages/HomeView.vue';
import CasinoView from './Pages/CasinoView.vue';
import PromotionsView from './Pages/PromotionsView.vue';
import VipView from './Pages/VipView.vue';
import AffiliatesView from './Pages/AffiliatesView.vue';
import GamePlayView from './Pages/GamePlayView.vue';
import AdminDashboardView from './Pages/AdminDashboardView.vue';
import AffiliateDashboardView from './Pages/AffiliateDashboardView.vue';
import CallbacksView from './Pages/CallbacksView.vue';

const routes = [
  { path: '/', name: 'home', component: HomeView },
  { path: '/casino', name: 'casino', component: CasinoView },
  { path: '/promotions', name: 'promotions', component: PromotionsView },
  { path: '/vip', name: 'vip', component: VipView },
  { path: '/affiliates', name: 'affiliates', component: AffiliatesView },
  { path: '/games/play/:id/:slug?', name: 'game-play', component: GamePlayView },
  
  // Painéis administrativos e Callbacks
  { path: '/dash', name: 'admin-dashboard', component: AdminDashboardView },
  { path: '/affiliate', name: 'affiliate-dashboard', component: AffiliateDashboardView },
  { path: '/callbacks', name: 'callbacks', component: CallbacksView },
  
  { path: '/:catchAll(.*)', redirect: '/' },
];

export const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior() {
    return { top: 0 };
  },
});
