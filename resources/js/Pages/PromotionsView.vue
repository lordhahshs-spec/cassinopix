<template>
  <div class="max-w-4xl mx-auto space-y-8">
    <!-- Header Hero -->
    <div class="relative overflow-hidden rounded-3xl bg-gradient-to-r from-purple-950 via-[#27103a] to-[#1a0c29] border border-purple-500/20 p-8 text-center space-y-3">
      <span class="inline-block px-3 py-1 rounded-full text-xs font-black bg-purple-500/20 text-purple-300 border border-purple-500/30 uppercase tracking-wider">
        🎁 ROLETA DIÁRIA & GIROS GRÁTIS
      </span>
      <h2 class="text-3xl sm:text-4xl font-black text-white">Roleta Premiada do PIX</h2>
      <p class="text-xs sm:text-sm text-gray-300 max-w-xl mx-auto">
        Gire todos os dias para acumular bônus, giros gratuitos no Fortune Tiger e prêmios em dinheiro direto na sua banca!
      </p>
    </div>

    <!-- Interactive Roulette Box -->
    <div class="bg-[#181a20] border border-[#2b2f3a] rounded-3xl p-6 sm:p-10 flex flex-col items-center justify-center space-y-6 shadow-2xl">
      <!-- Roulette Wheel Visual -->
      <div class="relative w-64 h-64 sm:w-80 sm:h-80 flex items-center justify-center">
        <!-- Pointer Arrow -->
        <div class="absolute -top-3 z-20 w-0 h-0 border-l-[14px] border-l-transparent border-r-[14px] border-r-transparent border-t-[24px] border-t-amber-400 drop-shadow-md"></div>

        <!-- Wheel Disc -->
        <div
          class="w-full h-full rounded-full border-8 border-[#FFC000] shadow-2xl overflow-hidden relative transition-transform duration-[4000ms] ease-out flex items-center justify-center bg-gradient-to-tr from-amber-600 via-purple-700 to-indigo-800"
          :style="{ transform: `rotate(${rotation}deg)` }"
        >
          <!-- Slice Labels -->
          <div
            v-for="(prize, i) in prizes"
            :key="i"
            class="absolute text-[11px] font-black text-white uppercase tracking-wider text-center"
            :style="{
              transform: `rotate(${i * (360 / prizes.length)}deg) translateY(-85px)`,
              textShadow: '0 1px 3px black',
            }"
          >
            {{ prize.label }}
          </div>

          <!-- Center Pin -->
          <div class="w-16 h-16 rounded-full bg-gradient-to-tr from-[#121317] to-[#252831] border-4 border-[#FFC000] z-10 flex items-center justify-center text-xs font-black text-[#FFC000] shadow-inner">
            PIX
          </div>
        </div>
      </div>

      <!-- Result Banner -->
      <div v-if="wonPrize" class="text-center p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 animate-bounce">
        <span class="text-xs font-bold text-gray-300">Parabéns! Você ganhou:</span>
        <h4 class="text-xl font-black text-emerald-400 mt-1">{{ wonPrize.label }}</h4>
      </div>

      <!-- Controls -->
      <div class="text-center space-y-3">
        <button
          @click="spinWheel"
          :disabled="isSpinning"
          class="px-8 py-3.5 bg-gradient-to-r from-[#FFC000] to-[#FF9800] hover:brightness-110 text-black font-black text-base rounded-2xl shadow-xl shadow-yellow-500/20 transition transform active:scale-95 disabled:opacity-50"
        >
          {{ isSpinning ? 'Girando a Roleta...' : 'GIRAR AGORA' }}
        </button>
        <p class="text-xs text-gray-400">
          Você tem <strong class="text-[#FFC000]">{{ spinsLeft }}</strong> giros restantes hoje
        </p>
      </div>
    </div>

    <!-- Promotions Cards Grid -->
    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-6 space-y-3">
        <span class="text-2xl">🔥</span>
        <h3 class="text-lg font-bold text-white">Bônus de Boas-Vindas 100%</h3>
        <p class="text-xs text-gray-400 leading-relaxed">
          Dobre seu primeiro depósito via PIX a partir de R$ 10,00 e desbloqueie saldo promocional imediatamente para apostar.
        </p>
        <button
          @click="auth.openDepositModal"
          class="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs rounded-xl transition"
        >
          Aproveitar Bônus
        </button>
      </div>

      <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-6 space-y-3">
        <span class="text-2xl">🤝</span>
        <h3 class="text-lg font-bold text-white">Comissão de Afiliados RevShare</h3>
        <p class="text-xs text-gray-400 leading-relaxed">
          Compartilhe seu link exclusivo com amigos e ganhe uma porcentagem de todas as movimentações dos seus indicados.
        </p>
        <router-link
          to="/affiliates"
          class="inline-block px-4 py-2 bg-[#FFC000] hover:bg-yellow-400 text-black font-bold text-xs rounded-xl transition"
        >
          Ver Programa
        </router-link>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useAuthStore } from '../Stores/auth';

const auth = useAuthStore();
const rotation = ref(0);
const isSpinning = ref(false);
const spinsLeft = ref(3);
const wonPrize = ref(null);

const prizes = [
  { label: 'R$ 5 PIX', value: 5 },
  { label: '10 Free Spins', value: 'fs10' },
  { label: 'R$ 20 PIX', value: 20 },
  { label: 'Tente Novamente', value: 0 },
  { label: 'R$ 50 PIX', value: 50 },
  { label: '25 Free Spins', value: 'fs25' },
  { label: 'R$ 10 PIX', value: 10 },
  { label: 'Bônus 50%', value: 'bonus50' },
];

function spinWheel() {
  if (isSpinning.value || spinsLeft.value <= 0) {
    if (spinsLeft.value <= 0) alert('Você já utilizou todos os seus giros diários!');
    return;
  }

  isSpinning.value = true;
  wonPrize.value = null;
  spinsLeft.value--;

  // Pick random prize
  const prizeIndex = Math.floor(Math.random() * prizes.length);
  const degreesPerSlice = 360 / prizes.length;
  const extraRotations = 5 * 360; // 5 full turns
  const targetDegree = extraRotations + (360 - (prizeIndex * degreesPerSlice));

  rotation.value += targetDegree;

  setTimeout(() => {
    isSpinning.value = false;
    wonPrize.value = prizes[prizeIndex];

    if (typeof wonPrize.value.value === 'number' && wonPrize.value.value > 0) {
      alert(`Parabéns! Você ganhou: ${wonPrize.value.text}! O bônus promocional será creditado após validação da promoção.`);
    }
  }, 4100);
}
</script>
