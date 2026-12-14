<template>
  <div class="max-w-5xl mx-auto space-y-6">
    <!-- Top Bar with Back and Game info -->
    <div class="bg-[#181a20] p-4 rounded-2xl border border-[#2b2f3a] flex items-center justify-between gap-4">
      <router-link
        to="/casino"
        class="flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold text-gray-300 hover:text-white bg-[#121317] border border-[#2b2f3a] hover:bg-[#252831] transition"
      >
        <span>‹</span> Voltar ao Cassino
      </router-link>

      <div class="text-center">
        <h3 class="font-extrabold text-white text-base">{{ gameTitle }}</h3>
        <p class="text-[11px] text-[#FFC000] font-semibold">Provedor Oficial Integrado</p>
      </div>

      <div class="flex items-center gap-2">
        <button
          @click="auth.openDepositModal"
          class="px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-500 text-black hover:bg-emerald-400 transition"
        >
          + Saldo PIX
        </button>
      </div>
    </div>

    <!-- Game Viewport Frame -->
    <div class="relative w-full aspect-[16/9] sm:aspect-[16/10] bg-black rounded-3xl overflow-hidden border-2 border-[#2b2f3a] shadow-2xl flex flex-col items-center justify-center">
      <!-- Simulated Interactive Game Screen -->
      <div class="relative w-full h-full flex flex-col items-center justify-between p-6 bg-gradient-to-b from-[#181a20] via-[#101217] to-black">
        <!-- Top Game Header -->
        <div class="w-full flex items-center justify-between text-xs text-gray-400 border-b border-[#252831] pb-3">
          <span class="font-bold text-white tracking-wider uppercase">{{ gameSlug }}</span>
          <span class="text-emerald-400 font-mono font-bold">RTP 97.5%</span>
        </div>

        <!-- Center Interactive Reel / Board -->
        <div class="flex flex-col items-center justify-center space-y-4 my-auto">
          <div class="flex items-center gap-3">
            <div
              v-for="(sym, idx) in reelSymbols"
              :key="idx"
              class="w-20 h-24 sm:w-28 sm:h-32 rounded-2xl bg-[#1c1e26] border-2 border-[#FFC000]/40 flex flex-col items-center justify-center text-4xl sm:text-5xl shadow-lg transition-transform duration-300"
              :class="isSpinning ? 'animate-pulse scale-95' : 'scale-100'"
            >
              <span>{{ sym }}</span>
            </div>
          </div>

          <!-- Win message -->
          <div v-if="lastWin > 0" class="text-center animate-bounce">
            <span class="text-xs font-bold text-yellow-400 uppercase tracking-widest">VOCÊ GANHOU!</span>
            <h2 class="text-2xl sm:text-3xl font-black text-emerald-400">
              + R$ {{ lastWin.toFixed(2) }}
            </h2>
          </div>
          <div v-else-if="message" class="text-xs text-gray-400">
            {{ message }}
          </div>
        </div>

        <!-- Bottom Controls Bar -->
        <div class="w-full bg-[#15171d] border border-[#2b2f3a] rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3">
          <!-- Balance info -->
          <div class="flex items-center gap-2">
            <span class="text-xs text-gray-400">Banca:</span>
            <span class="text-sm font-black text-emerald-400 font-mono">
              R$ {{ Number(auth.balance).toFixed(2).replace('.', ',') }}
            </span>
          </div>

          <!-- Bet selector -->
          <div class="flex items-center gap-2">
            <span class="text-xs text-gray-400">Aposta:</span>
            <button
              @click="changeBet(-1)"
              :disabled="betAmount <= 1"
              class="w-7 h-7 rounded-lg bg-[#252831] text-white font-bold text-xs disabled:opacity-40"
            >
              -
            </button>
            <span class="text-xs font-black text-white font-mono w-14 text-center">
              R$ {{ betAmount.toFixed(2) }}
            </span>
            <button
              @click="changeBet(1)"
              class="w-7 h-7 rounded-lg bg-[#252831] text-white font-bold text-xs"
            >
              +
            </button>
          </div>

          <!-- Spin Action Button -->
          <button
            @click="playRound"
            :disabled="isSpinning"
            class="px-6 py-2.5 bg-gradient-to-r from-[#FFC000] to-[#FF9800] hover:brightness-110 text-black font-black text-sm rounded-xl shadow-lg shadow-yellow-500/20 transition transform active:scale-95 disabled:opacity-50"
          >
            {{ isSpinning ? 'GIRANDO...' : 'JOGAR' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from '../Stores/auth';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();

onMounted(() => {
  if (!auth.isAuthenticated) {
    auth.openAuthModal('register');
    router.replace('/');
  }
});

const gameId = route.params.id;
const gameSlug = route.params.slug || 'slot-game';

const gameTitle = computed(() => {
  return String(gameSlug)
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
});

const betAmount = ref(2.00);
const isSpinning = ref(false);
const lastWin = ref(0);
const message = ref('Clique em JOGAR para girar os cilindros.');

const symbolsList = ['🐯', '🧧', '💰', '🍊', '🪙', '💎', '🔔'];
const reelSymbols = ref(['🐯', '🧧', '💰']);

function changeBet(step) {
  const newBet = betAmount.value + step;
  if (newBet >= 1) betAmount.value = newBet;
}

function playRound() {
  if (isSpinning.value) return;

  if (!auth.isAuthenticated) {
    auth.openAuthModal('register');
    return;
  }

  if (auth.balance < betAmount.value) {
    alert('Saldo insuficiente! Faça um depósito via PIX para continuar jogando.');
    auth.openDepositModal();
    return;
  }

  // Deduct bet
  auth.deductBalance(betAmount.value);
  isSpinning.value = true;
  lastWin.value = 0;
  message.value = 'Boa sorte!';

  setTimeout(() => {
    // Randomize reels
    const s1 = symbolsList[Math.floor(Math.random() * symbolsList.length)];
    const s2 = symbolsList[Math.floor(Math.random() * symbolsList.length)];
    const s3 = Math.random() < 0.4 ? s1 : symbolsList[Math.floor(Math.random() * symbolsList.length)];
    reelSymbols.value = [s1, s2, s3];

    // Win condition (3 matching or 2 matching)
    if (s1 === s2 && s2 === s3) {
      const win = betAmount.value * 5;
      lastWin.value = win;
      auth.addBalance(win);
      message.value = 'BIG WIN! 3 símbolos idênticos!';
    } else if (s1 === s2 || s2 === s3 || s1 === s3) {
      const win = betAmount.value * 1.5;
      lastWin.value = win;
      auth.addBalance(win);
      message.value = 'Parabéns! Combinação premiada!';
    } else {
      message.value = 'Quase lá! Tente novamente.';
    }

    isSpinning.value = false;
  }, 900);
}
</script>
