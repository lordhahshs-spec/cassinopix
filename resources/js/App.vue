<template>
  <div>
    <!-- Render Admin Layout for all /dash routes -->
    <AdminLayout v-if="isAdminRoute" />

    <!-- Game Play: renderizado isolado (sem header, navegação, rodapé e modais por cima do jogo) -->
    <router-view v-else-if="isGameRoute" :key="$route.fullPath" />

    <!-- Default Game Casino Layout -->
    <div v-else class="relative min-h-screen casino-bg text-[#d1d5db] flex flex-col font-sans selection:bg-[#FFC000] selection:text-black overflow-x-clip">
      <!-- Camada gráfica decorativa (fundo) -->
      <DecorativeBackground />

      <!-- Top Navigation -->
      <AppHeader />

      <!-- Main Content Area -->
      <div class="relative z-10 flex-1 max-w-7xl w-full mx-auto pb-20 md:pb-24">
        <!-- Page View Router -->
        <main class="flex-1 px-3 sm:px-6 lg:px-8 py-3 sm:py-4 lg:py-5 min-w-0">
          <router-view />
        </main>
      </div>

      <!-- Mobile Bottom Navigation Bar (Floating Pill & Responsive) -->
      <nav
        aria-label="Navegação principal"
        class="md:hidden fixed bottom-3 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] max-w-md flex items-center justify-between gap-1 px-2 py-1.5 rounded-full bg-black/85 backdrop-blur-md border border-[#FFC000]/40 shadow-xl shadow-black/50"
      >
        <router-link
          to="/"
          class="flex-1 min-w-0 flex flex-col items-center justify-center gap-1 px-1 py-1.5 rounded-full transition duration-200 active:scale-95 text-[10px] leading-none font-bold whitespace-nowrap"
          :class="$route.path === '/' ? 'bg-[#FFC000]/10 text-[#FFC000]' : 'text-gray-200 hover:text-white hover:bg-white/5'"
        >
          <svg class="w-[18px] h-[18px] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 10.5L12 3l9 7.5M5 9.5V21h14V9.5" />
          </svg>
          <span>Início</span>
        </router-link>

        <button
          type="button"
          class="flex-1 min-w-0 flex flex-col items-center justify-center gap-1 px-1 py-1.5 rounded-full transition duration-200 active:scale-95 text-[10px] leading-none font-bold whitespace-nowrap text-gray-200 hover:text-white hover:bg-white/5"
          aria-label="Roleta"
        >
          <svg class="w-[18px] h-[18px] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="9" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" />
            <circle cx="12" cy="12" r="2.5" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" />
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3v6.5M12 14.5V21M3 12h6.5M14.5 12H21M5.6 5.6l4.6 4.6M13.8 13.8l4.6 4.6M18.4 5.6l-4.6 4.6M10.2 13.8l-4.6 4.6" />
          </svg>
          <span>Roleta</span>
        </button>

        <button
          @click="auth.isAuthenticated ? auth.openDepositModal() : auth.openAuthModal('login')"
          class="flex-shrink-0 flex items-center justify-center w-11 h-11 rounded-full bg-gradient-to-r from-[#FFC000] to-[#FFA000] text-black shadow-md shadow-yellow-500/20 transition duration-200 hover:brightness-110 active:scale-95"
          aria-label="Depositar"
        >
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 4v16m8-8H4" />
          </svg>
        </button>

        <router-link
          to="/promotions"
          class="flex-1 min-w-0 flex flex-col items-center justify-center gap-1 px-1 py-1.5 rounded-full transition duration-200 active:scale-95 text-[10px] leading-none font-bold whitespace-nowrap"
          :class="$route.path === '/promotions' ? 'bg-[#FFC000]/10 text-[#FFC000]' : 'text-gray-200 hover:text-white hover:bg-white/5'"
        >
          <svg class="w-[18px] h-[18px] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 21V10l4 3 4-7 4 7 4-3v11z" />
          </svg>
          <span>Promoções</span>
        </router-link>

        <button
          @click="onProfileClick"
          class="flex-1 min-w-0 flex flex-col items-center justify-center gap-1 px-1 py-1.5 rounded-full transition duration-200 active:scale-95 text-[10px] leading-none font-bold whitespace-nowrap text-gray-200 hover:text-white hover:bg-white/5"
        >
          <svg class="w-[18px] h-[18px] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
          </svg>
          <span>Perfil</span>
        </button>
      </nav>

      <!-- Desktop Floating Bottom Navigation Bar -->
      <nav
        aria-label="Navegação principal"
        class="hidden md:flex fixed bottom-5 left-1/2 -translate-x-1/2 z-40 items-center gap-1 p-1.5 rounded-full bg-black/85 backdrop-blur-md border border-[#FFC000]/40 shadow-xl shadow-black/50"
      >
        <router-link
          to="/"
          class="flex items-center gap-2 px-4 py-2.5 rounded-full text-[12px] leading-none font-bold whitespace-nowrap transition duration-200 active:scale-95"
          :class="$route.path === '/' ? 'bg-[#FFC000]/10 text-[#FFC000]' : 'text-gray-200 hover:text-white hover:bg-white/5'"
        >
          <svg class="w-[18px] h-[18px] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 10.5L12 3l9 7.5M5 9.5V21h14V9.5" />
          </svg>
          <span>Início</span>
        </router-link>

        <router-link
          to="/promotions"
          class="flex items-center gap-2 px-4 py-2.5 rounded-full text-[12px] leading-none font-bold whitespace-nowrap transition duration-200 active:scale-95"
          :class="$route.path === '/promotions' ? 'bg-[#FFC000]/10 text-[#FFC000]' : 'text-gray-200 hover:text-white hover:bg-white/5'"
        >
          <svg class="w-[18px] h-[18px] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 12v10H4V12M2 7h20v5H2zM12 22V7M12 7H7.5a2.5 2.5 0 010-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 000-5C13 2 12 7 12 7z" />
          </svg>
          <span>Promoções</span>
        </router-link>

        <button
          @click="auth.isAuthenticated ? auth.openDepositModal() : auth.openAuthModal('login')"
          class="flex items-center gap-1.5 px-5 py-2.5 rounded-full text-[12px] leading-none font-extrabold whitespace-nowrap bg-gradient-to-r from-[#FFC000] to-[#FFA000] text-black shadow-md shadow-yellow-500/20 transition duration-200 hover:brightness-110 active:scale-95"
          aria-label="Depositar"
        >
          <svg class="w-[18px] h-[18px] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 4v16m8-8H4" />
          </svg>
          <span>Depositar</span>
        </button>

        <button
          type="button"
          aria-label="Roleta"
          class="flex items-center gap-2 px-4 py-2.5 rounded-full text-[12px] leading-none font-bold whitespace-nowrap transition duration-200 active:scale-95 text-gray-200 hover:text-white hover:bg-white/5"
        >
          <svg class="w-[18px] h-[18px] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 9H4.5a2.5 2.5 0 010-5H6M18 9h1.5a2.5 2.5 0 000-5H18M4 22h16M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22M18 2H6v7a6 6 0 0012 0V2z" />
          </svg>
          <span>Roleta</span>
        </button>

        <button
          @click="onProfileClick"
          class="flex items-center gap-2 px-4 py-2.5 rounded-full text-[12px] leading-none font-bold whitespace-nowrap transition duration-200 active:scale-95 text-gray-200 hover:text-white hover:bg-white/5"
        >
          <svg class="w-[18px] h-[18px] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
          </svg>
          <span>Perfil</span>
        </button>
      </nav>

      <!-- Modals -->
      <AuthModal />
      <DepositModal />
      <DailyBonusModal />
      <PromoPopup />

      <!-- Footer -->
      <AppFooter />
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, watch } from 'vue';
import { useRoute } from 'vue-router';
import AppHeader from './Components/AppHeader.vue';
import AppFooter from './Components/AppFooter.vue';
import DecorativeBackground from './Components/DecorativeBackground.vue';
import AuthModal from './Components/AuthModal.vue';
import DepositModal from './Components/DepositModal.vue';
import DailyBonusModal from './Components/DailyBonusModal.vue';
import PromoPopup from './Components/PromoPopup.vue';
import AdminLayout from './Layouts/AdminLayout.vue';
import { useAuthStore } from './Stores/auth';
import { useDailyBonusStore } from './Stores/dailyBonus';
import { usePromoStore } from './Stores/promo';

const route = useRoute();
const auth = useAuthStore();
const dailyBonus = useDailyBonusStore();
const promo = usePromoStore();

const isAdminRoute = computed(() => {
  return route.path.startsWith('/dash');
});

const isGameRoute = computed(() => {
  return route.path.startsWith('/games/play');
});

function onProfileClick() {
  if (!auth.isAuthenticated) {
    auth.openAuthModal('login');
  }
}

onMounted(() => {
  auth.init();
});

// Bônus diário: consulta o estado quando há sessão válida e só abre o popup
// automaticamente na área padrão do cassino (nunca em /dash ou durante o jogo).
watch(
  () => [auth.session?.access_token || '', isAdminRoute.value, isGameRoute.value],
  async ([token, adminRoute, gameRoute]) => {
    if (!token) {
      dailyBonus.reset();
      return;
    }
    if (!adminRoute && !gameRoute) {
      await dailyBonus.init();
    }
  },
  { immediate: true }
);

// Popup promocional (primeiro depósito): só na área padrão do cassino, com
// sessão JWT do Supabase (nunca 'supreme-token'). A elegibilidade é decidida
// no backend (usuário sem depósito confirmado).
watch(
  () => [auth.session?.access_token || '', auth.user?.id || '', isAdminRoute.value, isGameRoute.value],
  async ([token, uid, adminRoute, gameRoute]) => {
    if (!token || token === 'supreme-token' || adminRoute || gameRoute) {
      promo.reset();
      return;
    }
    await promo.init(uid);
  },
  { immediate: true }
);
</script>
