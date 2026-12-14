<template>
  <div class="max-w-6xl mx-auto space-y-4 sm:space-y-6">
    <!-- Top Bar with Back and Game info -->
    <div class="bg-[#181a20] p-3 sm:p-4 rounded-2xl border border-[#2b2f3a] flex items-center justify-between gap-3">
      <router-link
        to="/casino"
        class="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-gray-300 hover:text-white bg-[#121317] border border-[#2b2f3a] hover:bg-[#252831] transition"
      >
        <span>‹</span> Voltar ao Cassino
      </router-link>

      <div class="text-center">
        <h3 class="font-extrabold text-white text-sm sm:text-base">{{ gameTitle }}</h3>
        <p class="text-[11px] text-[#FFC000] font-semibold">Provedor Oficial Integrado (ProftGames)</p>
      </div>

      <div class="flex items-center gap-2">
        <button
          @click="toggleFullscreen"
          class="p-2 rounded-xl text-gray-400 hover:text-white bg-[#121317] border border-[#2b2f3a] hover:bg-[#252831] transition"
          title="Tela Cheia"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 8V4m0 0h4M4 4l5 5m11-5h-4m4 0v4m0-4l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
          </svg>
        </button>

        <button
          @click="auth.openDepositModal"
          class="px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-500 text-black hover:bg-emerald-400 transition"
        >
          + Saldo PIX
        </button>
      </div>
    </div>

    <!-- Game Viewport Frame -->
    <div
      ref="gameContainerRef"
      class="relative w-full aspect-[16/9] min-h-[500px] sm:min-h-[660px] bg-black rounded-3xl overflow-hidden border-2 border-[#2b2f3a] shadow-2xl flex flex-col items-center justify-center"
    >
      <!-- Real Provider Iframe -->
      <iframe
        v-if="gameLaunchUrl"
        :src="gameLaunchUrl"
        class="w-full h-full border-0 absolute inset-0 z-20"
        allowfullscreen
        allow="autoplay; fullscreen; screen-wake-lock"
      ></iframe>

      <!-- Loading State -->
      <div v-else-if="loadingGame" class="flex flex-col items-center justify-center space-y-4 z-10 p-6 text-center">
        <div class="w-12 h-12 border-4 border-[#FFC000] border-t-transparent rounded-full animate-spin"></div>
        <p class="text-sm font-bold text-white">Carregando jogo seguro da ProftGames...</p>
        <p class="text-xs text-gray-400">Verificando saldo e autenticação da sessão...</p>
      </div>

      <!-- Auth Required / Error Screen -->
      <div v-else-if="errorMessage" class="flex flex-col items-center justify-center space-y-4 z-10 p-6 text-center max-w-md">
        <div class="text-4xl">⚠️</div>
        <h4 class="text-base font-bold text-white">{{ errorMessage }}</h4>
        <div class="flex items-center gap-3">
          <button
            v-if="!auth.isAuthenticated"
            @click="auth.openAuthModal('login')"
            class="px-5 py-2.5 bg-[#FFC000] text-black font-extrabold text-sm rounded-xl shadow-lg shadow-yellow-500/20 hover:brightness-110 transition active:scale-95"
          >
            Fazer Login
          </button>
          <button
            @click="loadRealGame"
            class="px-4 py-2.5 bg-[#252831] hover:bg-[#2b2f3a] text-white font-bold text-sm rounded-xl transition"
          >
            Tentar Novamente
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import axios from 'axios';
import { useAuthStore } from '../Stores/auth';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();

const gameId = route.params.id;
const gameSlug = route.params.slug || 'slot-game';

const gameTitle = computed(() => {
  return String(gameSlug)
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
});

const gameContainerRef = ref(null);
const gameLaunchUrl = ref('');
const loadingGame = ref(false);
const errorMessage = ref('');

async function loadRealGame() {
  if (!auth.isAuthenticated) {
    auth.openAuthModal('register');
    router.replace('/');
    return;
  }

  loadingGame.value = true;
  errorMessage.value = '';

  try {
    // 1. Tentar endpoint serverless dedicado sem Laravel
    const res = await axios.post('/api/games/launch', {
      game_code: gameSlug,
      user_code: auth.user?.id || '1',
    });

    if (res.data?.gameUrl && !res.data.gameUrl.includes('gateway.php')) {
      gameLaunchUrl.value = res.data.gameUrl;
    } else if (res.data?.launch_url) {
      gameLaunchUrl.value = res.data.launch_url;
    } else {
      // 2. Fallback de API única
      const resAlt = await axios.get(`/api/games/single/${gameId || gameSlug}`);
      if (resAlt.data?.gameUrl && !resAlt.data.gameUrl.includes('gateway.php')) {
        gameLaunchUrl.value = resAlt.data.gameUrl;
      } else {
        errorMessage.value = res.data?.msg || res.data?.error || 'Não foi possível carregar a sessão oficial do jogo na ProftGames.';
        gameLaunchUrl.value = '';
      }
    }
  } catch (err) {
    console.error('Erro ao conectar com a ProftGames:', err);
    errorMessage.value = err.response?.data?.error || err.response?.data?.msg || 'Não foi possível gerar a sessão do jogo. Verifique suas credenciais da ProftGames ou tente novamente.';
    gameLaunchUrl.value = '';
  } finally {
    loadingGame.value = false;
  }
}

function toggleFullscreen() {
  if (!gameContainerRef.value) return;
  if (!document.fullscreenElement) {
    gameContainerRef.value.requestFullscreen?.().catch(() => {});
  } else {
    document.exitFullscreen?.().catch(() => {});
  }
}

onMounted(() => {
  loadRealGame();
});
</script>
