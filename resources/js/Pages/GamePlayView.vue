<template>
  <!-- Pure Fullscreen Game Container - 100% Viewport, Zero Platform Clutter -->
  <div class="fixed inset-0 w-screen h-screen h-[100dvh] z-[9999] bg-black overflow-hidden flex items-center justify-center">
    
    <!-- Floating Minimal Back Bubble (Discreto, no topo esquerdo, para permitir sair do jogo sem atrapalhar a interface) -->
    <button
      type="button"
      @click.stop="exitGame"
      class="absolute top-2 left-2 z-[60] w-8 h-8 rounded-full bg-black/60 hover:bg-black/90 text-white/80 hover:text-white flex items-center justify-center text-sm font-black backdrop-blur-sm border border-white/10 transition active:scale-90"
      title="Voltar ao Cassino"
    >
      ✕
    </button>

    <!-- Official Game Iframe - Smart Responsive Auto-Scaling (Perfeito para qualquer tela/celular sem cortes) -->
    <div class="relative w-full h-full flex items-center justify-center overflow-hidden">
      <iframe
        v-if="gameLaunchUrl"
        ref="gameIframeRef"
        :src="gameLaunchUrl"
        class="w-full h-full border-0 absolute inset-0 z-20 bg-black"
        allowfullscreen="true"
        allow="autoplay; fullscreen; screen-wake-lock; clipboard-write; orientation-lock"
        style="width: 100%; height: 100%; max-width: 100%; max-height: 100%; object-fit: contain; pointer-events: auto; touch-action: auto;"
        tabindex="0"
        @load="onIframeLoaded"
      ></iframe>

      <!-- Minimal Loading Indicator -->
      <div v-else-if="loadingGame" class="flex flex-col items-center justify-center space-y-3 z-10 text-center">
        <div class="w-10 h-10 border-3 border-[#FFC000] border-t-transparent rounded-full animate-spin"></div>
        <p class="text-[11px] font-bold text-gray-300 tracking-wider uppercase">Carregando jogo...</p>
      </div>

      <!-- Compact Error Modal se falhar conexão -->
      <div v-else-if="errorMessage" class="flex flex-col items-center justify-center space-y-3 z-10 p-6 text-center max-w-xs bg-[#181a20]/95 border border-[#2b2f3a] rounded-2xl shadow-2xl">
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
import axios from 'axios';
import { useAuthStore } from '../Stores/auth';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();

const gameSlug = route.params.slug || 'fortune-tiger';

const gameLaunchUrl = ref('');
const loadingGame = ref(false);
const errorMessage = ref('');
const gameIframeRef = ref(null);
let enteredFullscreen = false;

function onIframeLoaded() {
  if (gameIframeRef.value) {
    try {
      gameIframeRef.value.focus();
    } catch (e) {}
  }
}

function getProviderCode(slug) {
  const s = String(slug).toLowerCase();
  if (s.startsWith('vs') || s.includes('pragmatic')) {
    return 'PRAGMATICGS';
  }
  return 'PGSOFT';
}

async function loadRealGame() {
  if (!auth.isAuthenticated) {
    auth.openAuthModal('register');
    router.replace('/');
    return;
  }

  loadingGame.value = true;
  errorMessage.value = '';

  try {
    const provCode = getProviderCode(gameSlug);
    // Identificador estável padronizado: email em minúsculas ou UUID do id
    const userIdentifier = (auth.profile?.email || auth.user?.email || auth.user?.id || '').toLowerCase().trim();
    const currentBalance = Number(auth.balance || auth.profile?.balance || 0);

    // 1. Tenta obter a launch_url gerada pela API oficial da ProftGames (POST com credenciais)
    const token = auth.session?.access_token;
    const headers = token ? { Authorization: `Bearer ${token}` } : {};

    const res = await axios.post('/api/games/launch', {
      game_code: gameSlug,
      provider_code: provCode,
      user_code: userIdentifier,
      user_balance: currentBalance,
    }, { headers });

    if (res.data?.gameUrl) {
      gameLaunchUrl.value = res.data.gameUrl;
    } else if (res.data?.launch_url) {
      gameLaunchUrl.value = res.data.launch_url;
    } else {
      throw new Error(res.data?.error || 'URL da sessão não retornada');
    }
  } catch (err) {
    console.error('Erro ao inicializar sessão de jogo:', err);
    errorMessage.value = err.response?.data?.error || err.message || 'Falha ao conectar com o provedor.';
  } finally {
    loadingGame.value = false;
  }
}

function exitGame() {
  // Atualiza o saldo em segundo plano, sem bloquear a saída
  auth.fetchProfile().catch(() => {});
  // Sai do fullscreen sem aguardar a promise (ela pode não resolver em alguns navegadores)
  try {
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  } catch (e) {}
  // Navega imediatamente de volta ao início
  router.push('/').catch(() => {
    window.location.href = '/';
  });
}

onMounted(async () => {
  try {
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen()
        .then(() => { enteredFullscreen = true; })
        .catch(() => {});
    }
  } catch (e) {}

  // Atualiza perfil antes de abrir para garantir o saldo mais recente
  await auth.fetchProfile();

  await loadRealGame();
});

onUnmounted(() => {
  auth.fetchProfile().catch(() => {});
  // Restaura o estado normal caso o jogo seja fechado ainda em fullscreen (ex: botão voltar do navegador)
  if (enteredFullscreen && document.fullscreenElement) {
    document.exitFullscreen().catch(() => {});
  }
  enteredFullscreen = false;
});
</script>
