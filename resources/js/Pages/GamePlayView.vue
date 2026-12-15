<template>
  <!-- Pure Fullscreen Game Container - 100% Viewport, Zero Platform Clutter -->
  <div class="fixed inset-0 w-screen h-screen z-[9999] bg-black overflow-hidden flex items-center justify-center select-none touch-manipulation">
    
    <!-- Floating Minimal Back Bubble (Discreto, no topo esquerdo, para permitir sair do jogo sem atrapalhar a interface) -->
    <button
      @click="exitGame"
      class="absolute top-2 left-2 z-50 w-8 h-8 rounded-full bg-black/60 hover:bg-black/90 text-white/80 hover:text-white flex items-center justify-center text-sm font-black backdrop-blur-sm border border-white/10 transition active:scale-90"
      title="Voltar ao Cassino"
    >
      ✕
    </button>

    <!-- Official Game Iframe - Smart Responsive Auto-Scaling (Perfeito para qualquer tela/celular sem cortes) -->
    <div class="relative w-full h-full flex items-center justify-center overflow-hidden">
      <iframe
        v-if="gameLaunchUrl"
        :src="gameLaunchUrl"
        class="w-full h-full border-0 absolute inset-0 z-20 bg-black"
        allowfullscreen="true"
        allow="autoplay; fullscreen; screen-wake-lock; clipboard-write; orientation-lock"
        style="width: 100vw; height: 100vh; max-width: 100%; max-height: 100%; object-fit: contain;"
      ></iframe>

      <!-- Minimal Loading Indicator -->
      <div v-else-if="loadingGame" class="flex flex-col items-center justify-center space-y-3 z-10 text-center">
        <div class="w-10 h-10 border-3 border-[#FFC000] border-t-transparent rounded-full animate-spin"></div>
        <p class="text-[11px] font-bold text-gray-300 tracking-wider uppercase">Carregando jogo...</p>
      </div>

      <!-- Compact Error Modal se falhar conexão -->
      <div v-else-if="errorMessage" class="flex flex-col items-center justify-center space-y-3 z-10 p-6 text-center max-w-xs bg-[#181a20]/95 border border-[#2b2f3a] rounded-2xl shadow-2xl">
        <div class="text-3xl">⚠️</div>
        <p class="text-xs text-gray-200">{{ errorMessage }}</p>
        <div class="flex items-center gap-2 pt-2">
          <button
            @click="loadRealGame"
            class="px-4 py-2 bg-[#FFC000] text-black font-extrabold text-xs rounded-xl shadow active:scale-95 transition"
          >
            Tentar Novamente
          </button>
          <button
            @click="exitGame"
            class="px-3 py-2 bg-[#252831] text-gray-300 text-xs rounded-xl transition"
          >
            Sair
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from '../Stores/auth';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();

const gameSlug = route.params.slug || 'fortune-tiger';

const gameLaunchUrl = ref('');
const loadingGame = ref(false);
const errorMessage = ref('');

function getProviderCode(slug) {
  const s = String(slug).toLowerCase();
  if (s.startsWith('vs') || s.includes('pragmatic')) {
    return 'PRAGMATICGS';
  }
  if (s.startsWith('mg-') || s.includes('originais')) {
    return 'ORIGINAIS';
  }
  return 'PG10GAMES';
}

async function loadRealGame() {
  if (!auth.isAuthenticated) {
    auth.openAuthModal('register');
    router.replace('/casino');
    return;
  }

  loadingGame.value = true;
  errorMessage.value = '';

  try {
    const provCode = getProviderCode(gameSlug);
    const userBalance = Number(auth.balance) > 0 ? Number(auth.balance) : 100;

    // Inicialização direta oficial de gateway da ProftGames suportando PG Soft, Pragmatic Play e Originais
    const launchUrl = `https://proftgames.com/gateway.php?provider=${encodeURIComponent(provCode)}&game=${encodeURIComponent(gameSlug)}&token=d5856ba7470eab6b85cb1b3fce4580d229e222da18e3fb74&lang=pt&currency=BRL&user_balance=${encodeURIComponent(userBalance)}`;

    gameLaunchUrl.value = launchUrl;
  } catch (err) {
    console.error('Erro ao conectar com a ProftGames:', err);
    errorMessage.value = 'Erro ao carregar sessão.';
  } finally {
    loadingGame.value = false;
  }
}

async function exitGame() {
  await auth.fetchProfile();
  if (document.fullscreenElement) {
    try {
      await document.exitFullscreen();
    } catch (e) {}
  }
  router.push('/casino');
}

onMounted(async () => {
  try {
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {});
    }
  } catch (e) {}

  await loadRealGame();
});

onUnmounted(() => {
  auth.fetchProfile();
});
</script>
