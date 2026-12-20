<template>
  <div>
    <!-- Render Admin Layout for all /dash routes -->
    <AdminLayout v-if="isAdminRoute" />

    <!-- Default Game Casino Layout -->
    <div v-else class="min-h-screen bg-[#141414] text-[#d1d5db] flex flex-col font-sans selection:bg-[#FFC000] selection:text-black overflow-x-clip">
      <!-- Top Navigation -->
      <AppHeader />

      <!-- Main Content Area -->
      <div class="flex-1 max-w-7xl w-full mx-auto pb-20 md:pb-6">
        <!-- Page View Router -->
        <main class="flex-1 px-3 sm:px-6 lg:px-8 py-3 sm:py-4 lg:py-5 min-w-0">
          <router-view />
        </main>
      </div>

      <!-- Mobile Bottom Navigation Bar (Dynamic & Responsive) -->
      <nav class="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#121316]/95 backdrop-blur-md border-t border-[#22242a] px-3 py-2 flex items-center justify-around shadow-2xl">
        <router-link
          to="/"
          class="flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition text-[11px] font-bold"
          :class="$route.path === '/' ? 'text-[#FFC000]' : 'text-gray-400 hover:text-gray-200'"
        >
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 10.5L12 3l9 7.5M5 9.5V21h14V9.5" />
          </svg>
          <span>Início</span>
        </router-link>

        <router-link
          to="/casino"
          class="flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition text-[11px] font-bold"
          :class="$route.path === '/casino' ? 'text-[#FFC000]' : 'text-gray-400 hover:text-gray-200'"
        >
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16v12H4zM9 6v12M15 6v12M7 9h.01M17 9h.01" />
          </svg>
          <span>Cassino</span>
        </router-link>

        <button
          @click="auth.isAuthenticated ? auth.openDepositModal() : auth.openAuthModal('login')"
          class="flex flex-col items-center justify-center -mt-5 w-12 h-12 rounded-full bg-gradient-to-tr from-[#10b981] to-[#34d399] text-white shadow-lg shadow-emerald-500/30 border-2 border-[#141414] active:scale-95 transition"
          aria-label="Depositar"
        >
          <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 4v16m8-8H4" />
          </svg>
        </button>

        <router-link
          to="/promotions"
          class="flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition text-[11px] font-bold"
          :class="$route.path === '/promotions' ? 'text-[#FFC000]' : 'text-gray-400 hover:text-gray-200'"
        >
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 21V10l4 3 4-7 4 7 4-3v11z" />
          </svg>
          <span>Promoções</span>
        </router-link>

        <router-link
          to="/vip"
          class="flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition text-[11px] font-bold"
          :class="$route.path === '/vip' ? 'text-[#FFC000]' : 'text-gray-400 hover:text-gray-200'"
        >
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3l2.5 5.5L20 9.5l-4 4 1 6-5-3-5 3 1-6-4-4 5.5-1z" />
          </svg>
          <span>VIP</span>
        </router-link>
      </nav>

      <!-- Modals -->
      <AuthModal />
      <DepositModal />

      <!-- Footer -->
      <AppFooter />
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import AppHeader from './Components/AppHeader.vue';
import AppFooter from './Components/AppFooter.vue';
import AuthModal from './Components/AuthModal.vue';
import DepositModal from './Components/DepositModal.vue';
import AdminLayout from './Layouts/AdminLayout.vue';
import { useAuthStore } from './Stores/auth';

const route = useRoute();
const auth = useAuthStore();

const isAdminRoute = computed(() => {
  return route.path.startsWith('/dash');
});

onMounted(() => {
  auth.init();
});
</script>
