<template>
  <div>
    <!-- Render Admin Layout for all /dash routes -->
    <AdminLayout v-if="isAdminRoute" />

    <!-- Default Game Casino Layout -->
    <div v-else class="min-h-screen bg-[#141414] text-[#d1d5db] flex flex-col font-sans selection:bg-[#FFC000] selection:text-black">
      <!-- Top Navigation -->
      <AppHeader @toggle-sidebar="sidebarOpen = !sidebarOpen" />

      <!-- Main Content Area with Sidebar -->
      <div class="flex-1 flex max-w-7xl w-full mx-auto">
        <AppSidebar :is-open="sidebarOpen" @close="sidebarOpen = false" />

        <!-- Page View Router -->
        <main class="flex-1 p-4 sm:p-6 lg:p-8 min-w-0 overflow-hidden">
          <router-view />
        </main>
      </div>

      <!-- Modals -->
      <AuthModal />
      <DepositModal />

      <!-- Footer -->
      <AppFooter />
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import AppHeader from './Components/AppHeader.vue';
import AppSidebar from './Components/AppSidebar.vue';
import AppFooter from './Components/AppFooter.vue';
import AuthModal from './Components/AuthModal.vue';
import DepositModal from './Components/DepositModal.vue';
import AdminLayout from './Layouts/AdminLayout.vue';
import { useAuthStore } from './Stores/auth';

const route = useRoute();
const sidebarOpen = ref(false);
const auth = useAuthStore();

const isAdminRoute = computed(() => {
  return route.path.startsWith('/dash');
});

onMounted(() => {
  auth.init();
});
</script>
