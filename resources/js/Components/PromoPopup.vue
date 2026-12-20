<template>
  <Transition
    enter-active-class="transition duration-200 ease-out"
    enter-from-class="opacity-0"
    enter-to-class="opacity-100"
    leave-active-class="transition duration-150 ease-in"
    leave-from-class="opacity-100"
    leave-to-class="opacity-0"
  >
    <div
      v-if="store.isOpen"
      class="fixed inset-0 z-[80] flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="promo-popup-title"
    >
      <!-- Backdrop (clique fecha) -->
      <div class="absolute inset-0 bg-black/80 backdrop-blur-md" @click="store.close()"></div>

      <!-- Card -->
      <div
        class="relative w-full max-w-md max-h-[94vh] flex flex-col overflow-hidden rounded-3xl bg-gradient-to-b from-[#2a143b] via-[#1a1230] to-[#121317] border border-[#FFC000]/40 shadow-2xl shadow-black/80 promo-card-in"
      >
        <!-- Glow decorativo -->
        <div class="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-72 h-48 rounded-full bg-[#FFC000]/25 blur-3xl"></div>

        <!-- Fechar -->
        <button
          type="button"
          @click="store.close()"
          class="absolute top-3 right-3 z-20 w-9 h-9 rounded-full bg-black/50 border border-white/10 text-gray-200 hover:text-white hover:border-[#FFC000]/60 flex items-center justify-center transition"
          aria-label="Fechar promoção"
        >
          ✕
        </button>

        <!-- Conteúdo -->
        <div class="relative overflow-y-auto px-5 sm:px-6 pb-5 pt-6 space-y-5">
          <!-- Badge -->
          <div class="text-center space-y-1.5">
            <span class="inline-block px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-[0.18em] bg-[#FFC000]/15 text-[#FFC000] border border-[#FFC000]/35">
              Oferta para o seu primeiro depósito
            </span>
            <h2 id="promo-popup-title" class="text-2xl sm:text-3xl font-black text-white leading-tight">
              Roleta Premiada do PIX
            </h2>
            <p class="text-xs sm:text-sm text-gray-300 max-w-xs mx-auto">
              Faça seu primeiro depósito e participe da roleta de prêmios do PlayCassino.
            </p>
          </div>

          <!-- Roleta decorativa -->
          <div class="relative w-40 h-40 sm:w-48 sm:h-48 mx-auto flex items-center justify-center select-none">
            <div class="absolute -top-1 z-20 w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-t-[16px] border-t-amber-400 drop-shadow"></div>
            <div class="promo-wheel w-full h-full rounded-full border-[6px] border-[#FFC000] shadow-2xl shadow-yellow-500/20" :style="{ background: wheelGradient }"></div>
            <div class="absolute w-12 h-12 rounded-full bg-gradient-to-tr from-[#121317] to-[#252831] border-4 border-[#FFC000] z-10 flex items-center justify-center text-[10px] font-black text-[#FFC000] shadow-inner">
              PIX
            </div>
          </div>

          <!-- Benefícios -->
          <ul class="space-y-2">
            <li class="flex items-start gap-2.5 rounded-2xl bg-black/25 border border-[#FFC000]/15 px-3.5 py-2.5">
              <span class="text-[#FFC000] mt-0.5">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3v18M3 12h18" />
                </svg>
              </span>
              <p class="text-[11px] sm:text-xs text-gray-200 leading-snug">
                Deposite a partir de <strong class="text-[#FFC000]">{{ formatBRL(store.minDeposit) }}</strong> para desbloquear a roleta.
              </p>
            </li>
            <li class="flex items-start gap-2.5 rounded-2xl bg-black/25 border border-[#FFC000]/15 px-3.5 py-2.5">
              <span class="text-[#FFC000] mt-0.5">⚡</span>
              <p class="text-[11px] sm:text-xs text-gray-200 leading-snug">
                Depósitos acima de <strong class="text-[#FFC000]">{{ formatBRL(store.boostThreshold) }}</strong> garantem
                <strong class="text-[#FFC000]"> chance dobrada (x{{ store.boostFactor }})</strong> no próximo giro.
              </p>
            </li>
            <li class="flex items-start gap-2.5 rounded-2xl bg-black/25 border border-[#FFC000]/15 px-3.5 py-2.5">
              <span class="text-[#FFC000] mt-0.5">🏆</span>
              <p class="text-[11px] sm:text-xs text-gray-200 leading-snug">
                Entre as possibilidades de prêmio está um <strong class="text-[#FFC000]">iPhone</strong> e prêmios em dinheiro na roleta.
              </p>
            </li>
          </ul>

          <!-- Botões -->
          <div class="space-y-2.5">
            <button
              type="button"
              @click="onDeposit"
              class="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#FFC000] to-[#FFA000] hover:brightness-110 text-black font-black text-sm sm:text-base shadow-lg shadow-yellow-500/25 transition transform active:scale-95 flex items-center justify-center gap-2"
            >
              Quero depositar agora
              <span aria-hidden="true">→</span>
            </button>
            <button
              type="button"
              @click="store.close()"
              class="w-full py-2.5 rounded-2xl bg-[#1a1c22] border border-[#2b2f3a] text-gray-300 hover:text-white hover:border-[#FFC000]/40 font-bold text-xs transition active:scale-95"
            >
              Agora não
            </button>
          </div>

          <!-- Disclaimer -->
          <p class="text-[10px] text-gray-500 text-center leading-snug">
            Promoção válida para o primeiro depósito confirmado. O iPhone é apenas uma das possibilidades de prêmio —
            não há prêmio garantido. Recompensas promocionais não são sacáveis e seguem as regras do PlayCassino.
          </p>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup>
import { computed, onMounted, onUnmounted } from 'vue';
import { usePromoStore } from '../Stores/promo';
import { useAuthStore } from '../Stores/auth';

const store = usePromoStore();
const auth = useAuthStore();

const WHEEL_COLORS = ['#5b21b6', '#1e1b4b', '#7c3aed', '#231a4d', '#4c1d95', '#1b1740', '#6d28d9', '#2a1746'];

const wheelGradient = computed(() => {
  const n = WHEEL_COLORS.length;
  const seg = 360 / n;
  const stops = WHEEL_COLORS.map((color, i) => {
    const from = (i * seg).toFixed(2);
    const to = ((i + 1) * seg).toFixed(2);
    return `${color} ${from}deg ${to}deg`;
  });
  return `conic-gradient(${stops.join(', ')})`;
});

function formatBRL(value) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(value) || 0);
}

function onDeposit() {
  store.clickCta();
  auth.openDepositModal();
}

function onKeydown(e) {
  if (e.key === 'Escape' && store.isOpen) store.close();
}

onMounted(() => window.addEventListener('keydown', onKeydown));
onUnmounted(() => window.removeEventListener('keydown', onKeydown));
</script>

<style>
@keyframes promoCardIn {
  from {
    opacity: 0;
    transform: translateY(12px) scale(0.97);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}
.promo-card-in {
  animation: promoCardIn 0.25s ease-out;
}
@keyframes promoWheelSpin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}
.promo-wheel {
  animation: promoWheelSpin 14s linear infinite;
}
</style>
