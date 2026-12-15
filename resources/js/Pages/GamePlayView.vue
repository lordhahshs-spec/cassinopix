<template>
  <!-- Fullscreen Immersive Game Viewport -->
  <div class="fixed inset-0 z-50 bg-black flex flex-col w-screen h-screen overflow-hidden select-none">
    <!-- Top HUD Floating Bar -->
    <header class="h-14 sm:h-16 bg-[#121317]/95 backdrop-blur-md border-b border-[#2b2f3a] px-3 sm:px-6 flex items-center justify-between gap-2 shrink-0 z-30">
      <!-- Left: Exit Button -->
      <button
        @click="exitGame"
        class="flex items-center gap-2 px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-gray-200 hover:text-white bg-[#1a1d24] border border-[#2e3340] hover:bg-[#252a36] hover:border-[#FFC000]/40 transition active:scale-95 shadow-md"
      >
        <span class="text-base leading-none">‹</span>
        <span class="hidden sm:inline">Sair do Jogo</span>
        <span class="sm:hidden">Sair</span>
      </button>

      <!-- Center: Title and Live Status -->
      <div class="text-center truncate px-2">
        <h1 class="text-white font-extrabold text-sm sm:text-base tracking-wide truncate">
          {{ gameTitle }}
        </h1>
        <div class="flex items-center justify-center gap-1.5 text-[11px] text-gray-400">
          <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
          <span class="text-emerald-400 font-semibold">Sessão Oficial ProftGames</span>
        </div>
      </div>

      <!-- Right: Real-Time Live Balance & Actions -->
      <div class="flex items-center gap-2 sm:gap-3">
        <!-- Live Balance Badge -->
        <div
          class="flex items-center gap-2 px-3 py-1.5 sm:py-2 rounded-xl bg-[#181a20] border border-[#2b2f3a] text-xs sm:text-sm shadow-inner"
          title="Saldo da Conta (Atualizado em tempo real)"
        >
          <span class="text-xs text-gray-400 font-bold hidden sm:inline">Saldo:</span>
          <span class="font-extrabold text-[#FFC000] tracking-wide">
            R$ {{ Number(auth.balance || 0).toFixed(2) }}
          </span>
          <button
            @click="auth.fetchProfile"
            :class="{ 'animate-spin': isRefreshingBalance }"
            class="text-gray-400 hover:text-white p-0.5 rounded transition"
            title="Atualizar Saldo Agora"
          >
            🔄
          </button>
        </div>

        <!-- Deposit Shortcut -->
        <button
          @click="auth.openDepositModal"
          class="px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold bg-[#FFC000] text-black hover:bg-yellow-400 shadow-md shadow-yellow-500/10 hover:shadow-yellow-500/20 transition active:scale-95"
        >
          + PIX
        </button>

        <!-- Fullscreen Toggle Button -->
        <button
          @click="toggleFullscreen"
          class="p-2 sm:p-2.5 rounded-xl text-gray-300 hover:text-white bg-[#1a1d24] border border-[#2e3340] hover:bg-[#252a36] transition active:scale-95"
          :title="isFullscreen ? 'Sair do Modo Tela Cheia' : 'Tela Cheia Nativa'"
        >
          <svg v-if="!isFullscreen" class="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 8V4m0 0h4M4 4l5 5m11-5h-4m4 0v4m0-4l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
          </svg>
          <svg v-else class="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4l5 5m0-5H4v5m16 0l-5-5m5 0v5h-5M4 20l5-5m-5 0v5h5m16-5l-5 5m5 0h-5v-5" />
          </svg>
        </button>
      </div>
    </header>

    <!-- Main Game Canvas (Total Screen Fill) -->
    <main class="relative flex-1 w-full h-full bg-[#0d0e12] overflow-hidden flex items-center justify-center">
      <!-- Official Game Iframe (Fills 100% of Screen) -->
      <iframe
        v-if="gameLaunchUrl"
        :src="gameLaunchUrl"
        class="w-full h-full border-0 absolute inset-0 z-20 bg-black"
        allowfullscreen
        allow="autoplay; fullscreen; screen-wake-lock; clipboard-write"
      ></iframe>

      <!-- Loading State -->
      <div v-else-if="loadingGame" class="flex flex-col items-center justify-center space-y-4 z-10 p-6 text-center">
        <div class="relative w-16 h-16">
          <div class="w-16 h-16 border-4 border-[#2b2f3a] rounded-full"></div>
          <div class="w-16 h-16 border-4 border-[#FFC000] border-t-transparent rounded-full animate-spin absolute inset-0"></div>
        </div>
        <div class="space-y-1">
          <h2 class="text-base sm:text-lg font-black text-white">Iniciando {{ gameTitle }}...</h2>
          <p class="text-xs text-gray-400">Estabelecendo conexão segura com a ProftGames e sincronizando carteira...</p>
        </div>
      </div>

      <!-- Error / Auth Required Screen -->
      <div v-else-if="errorMessage" class="flex flex-col items-center justify-center space-y-5 z-10 p-6 text-center max-w-md bg-[#181a20]/90 border border-[#2b2f3a] rounded-3xl p-8 backdrop-blur-md">
        <div class="text-5xl">⚠️</div>
        <div class="space-y-2">
          <h2 class="text-lg font-extrabold text-white">Falha ao iniciar o jogo</h2>
          <p class="text-xs sm:text-sm text-gray-300 leading-relaxed">{{ errorMessage }}</p>
        </div>

        <div class="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            v-if="!auth.isAuthenticated"
            @click="auth.openAuthModal('login')"
            class="px-6 py-2.5 bg-[#FFC000] text-black font-extrabold text-sm rounded-xl shadow-lg shadow-yellow-500/20 hover:brightness-110 transition active:scale-95"
          >
            Fazer Login
          </button>
          <button
            @click="loadRealGame"
            class="px-5 py-2.5 bg-[#252831] hover:bg-[#2b2f3a] text-white font-bold text-sm rounded-xl transition active:scale-95"
          >
            Tentar Novamente
          </button>
          <button
            @click="exitGame"
            class="px-4 py-2.5 text-xs text-gray-400 hover:text-white transition"
          >
            Voltar ao Cassino
          </button>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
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

const gameLaunchUrl = ref('');
const loadingGame = ref(false);
const errorMessage = ref('');
const isFullscreen = ref(false);
const isRefreshingBalance = ref(false);
let balanceInterval = null;

async function loadRealGame() {
  if (!auth.isAuthenticated) {
    auth.openAuthModal('register');
    router.replace('/casino');
    return;
  }

  loadingGame.value = true;
  errorMessage.value = '';

  try {
    // 1. Chamar endpoint oficial de inicialização de jogo com o user_code e saldo sincronizado
    const userIdentifier = auth.user?.id || auth.user?.email || '1';
    const currentBal = Number(auth.balance || 0);

    const res = await axios.post('/api/games/launch', {
      game_code: gameSlug,
      user_code: userIdentifier,
      user_balance: currentBal,
    });

    if (res.data?.gameUrl) {
      gameLaunchUrl.value = res.data.gameUrl;
    } else if (res.data?.launch_url) {
      gameLaunchUrl.value = res.data.launch_url;
    } else {
      // 2. Fallback de rota alternativa caso aplicável
      const resAlt = await axios.get(`/api/games/single/${gameId || gameSlug}`);
      if (resAlt.data?.gameUrl) {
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

async function refreshBalanceQuietly() {
  if (!auth.isAuthenticated) return;
  try {
    isRefreshingBalance.value = true;
    await auth.fetchProfile();
  } catch (e) {
    // Silencioso
  } finally {
    setTimeout(() => {
      isRefreshingBalance.value = false;
    }, 400);
  }
}

async function exitGame() {
  // Sincroniza saldo final antes de sair da tela do jogo
  await auth.fetchProfile();
  if (document.fullscreenElement) {
    try {
      await document.exitFullscreen();
    } catch (e) {}
  }
  router.push('/casino');
}

function toggleFullscreen() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen?.().catch(() => {});
    isFullscreen.value = true;
  } else {
    document.exitFullscreen?.().catch(() => {});
    isFullscreen.value = false;
  }
}

function handleFullscreenChange() {
  isFullscreen.value = !!document.fullscreenElement;
}

onMounted(async () => {
  document.addEventListener('fullscreenchange', handleFullscreenChange);
  
  // Tentar solicitar fullscreen automaticamente para imersão total
  try {
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {
        // Bloqueio do navegador é esperado caso não haja gesto de toque direto
      });
    }
  } catch (e) {}

  await loadRealGame();

  // Polling em tempo real para sincronização contínua de saldo enquanto o jogo está aberto
  balanceInterval = setInterval(() => {
    refreshBalanceQuietly();
  }, 4000);
});

onUnmounted(() => {
  document.removeEventListener('fullscreenchange', handleFullscreenChange);
  if (balanceInterval) {
    clearInterval(balanceInterval);
  }
  // Sincronizar saldo final
  auth.fetchProfile();
});
</script>
