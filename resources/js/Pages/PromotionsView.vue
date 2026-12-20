<template>
  <div class="max-w-4xl mx-auto space-y-8">
    <!-- Header Hero -->
    <div class="relative overflow-hidden rounded-3xl bg-gradient-to-r from-purple-950 via-[#27103a] to-[#1a0c29] border border-purple-500/20 p-8 text-center space-y-3">
      <span class="inline-block px-3 py-1 rounded-full text-xs font-black bg-purple-500/20 text-purple-300 border border-purple-500/30 uppercase tracking-wider">
        ROLETA DIÁRIA &amp; GIROS GRÁTIS
      </span>
      <h2 class="text-3xl sm:text-4xl font-black text-white">Roleta Premiada do PIX</h2>
      <p class="text-xs sm:text-sm text-gray-300 max-w-xl mx-auto">
        Gire todos os dias para acumular bônus, giros gratuitos no Fortune Tiger e prêmios em dinheiro direto na sua banca!
      </p>
    </div>

    <!-- Interactive Roulette Box -->
    <div class="bg-[#181a20] border border-[#2b2f3a] rounded-3xl p-5 sm:p-10 flex flex-col items-center space-y-6 shadow-2xl">
      <!-- Sem sessão -->
      <div v-if="!isAuthenticated" class="w-full max-w-md text-center space-y-3 py-6">
        <p class="text-sm font-bold text-white">Entre na sua conta para girar a roleta</p>
        <p class="text-xs text-gray-400">Seus prêmios e saldo promocional ficam vinculados à sua conta.</p>
        <button
          type="button"
          @click="auth.openAuthModal('login')"
          class="px-6 py-3 bg-gradient-to-r from-[#FFC000] to-[#FF9800] text-black font-black text-sm rounded-2xl shadow-lg shadow-yellow-500/20 transition active:scale-95"
        >
          ENTRAR
        </button>
      </div>

      <!-- Carregando (sem dados ainda) -->
      <div v-else-if="store.loading && !store.data" class="py-12 flex flex-col items-center gap-3 text-center">
        <span class="w-8 h-8 border-2 border-[#FFC000] border-t-transparent rounded-full animate-spin"></span>
        <p class="text-xs text-gray-400">Carregando a roleta...</p>
      </div>

      <!-- Erro sem dados -->
      <div
        v-else-if="!store.data"
        class="w-full max-w-md rounded-2xl bg-[#121317] border border-[#2b2f3a] px-4 py-6 text-center space-y-3"
      >
        <p class="text-2xl">⚠️</p>
        <p class="text-sm font-bold text-white">{{ store.error || 'Roleta indisponível.' }}</p>
        <button
          type="button"
          @click="store.refresh()"
          class="px-4 py-2 rounded-xl bg-[#FFC000] hover:bg-[#ffd033] text-black font-extrabold text-xs transition active:scale-95"
        >
          Tentar novamente
        </button>
      </div>

      <template v-else>
        <!-- Saldo promocional (separado do saldo real) + Boost -->
        <div class="w-full max-w-md flex flex-wrap items-center justify-center gap-2">
          <div class="flex items-center gap-2 rounded-2xl bg-[#121317] border border-[#FFC000]/20 px-3.5 py-2">
            <span class="text-[10px] font-bold uppercase tracking-wider text-gray-400 leading-none">Saldo promocional</span>
            <span class="text-sm font-black text-[#FFC000] whitespace-nowrap">
              {{ store.bonusBalance == null ? '—' : formatBRL(store.bonusBalance) }}
            </span>
          </div>

          <div
            v-if="store.boost.available"
            class="flex items-center gap-1.5 rounded-2xl bg-gradient-to-r from-amber-500/20 to-purple-600/20 border border-amber-400/50 px-3 py-2"
          >
            <span class="text-[10px] font-black uppercase tracking-wider text-amber-300">⚡ Chance dobrada</span>
            <span class="text-[10px] font-bold text-gray-300">x{{ boostMultiplier }}</span>
          </div>
        </div>

        <!-- Roleta visual -->
        <div class="relative w-64 h-64 sm:w-80 sm:h-80 flex items-center justify-center select-none">
          <!-- Pointer Arrow -->
          <div class="absolute -top-3 z-30 w-0 h-0 border-l-[14px] border-l-transparent border-r-[14px] border-r-transparent border-t-[24px] border-t-amber-400 drop-shadow-md"></div>

          <!-- Wheel Disc (gira) -->
          <div
            class="w-full h-full rounded-full border-8 border-[#FFC000] shadow-2xl relative overflow-hidden"
            :style="{
              background: wheelGradient,
              transform: `rotate(${rotation}deg)`,
              transition: `transform ${SPIN_MS}ms cubic-bezier(0.16, 0.87, 0.18, 1)`,
            }"
          >
            <!-- Rótulos dos prêmios (posicionados no centro de cada fatia) -->
            <div
              v-for="(prize, i) in store.prizes"
              :key="prize.code"
              class="absolute inset-0 flex justify-center pointer-events-none"
              :style="{ transform: `rotate(${sliceCenter(i)}deg)` }"
            >
              <span
                class="mt-2 sm:mt-3 px-0.5 text-[9px] sm:text-[10px] font-black uppercase leading-tight tracking-tight text-white text-center max-w-[56px] sm:max-w-[64px]"
                style="text-shadow: 0 1px 3px rgba(0,0,0,0.95)"
              >
                {{ prize.label }}
              </span>
            </div>
          </div>

          <!-- Center Pin (fixo, não gira) -->
          <div class="absolute w-16 h-16 rounded-full bg-gradient-to-tr from-[#121317] to-[#252831] border-4 border-[#FFC000] z-20 flex items-center justify-center text-xs font-black text-[#FFC000] shadow-inner">
            PIX
          </div>
        </div>

        <!-- Estado da roleta -->
        <div v-if="!store.enabled" class="w-full max-w-md text-center rounded-2xl bg-[#121317] border border-[#2b2f3a] px-4 py-4">
          <p class="text-sm font-bold text-white">A roleta está desativada no momento.</p>
          <p class="text-[11px] text-gray-400 mt-1">Volte em instantes para tentar novamente.</p>
        </div>

        <div v-else-if="!store.eligible" class="w-full max-w-md text-center rounded-2xl bg-[#121317] border border-[#FFC000]/25 px-4 py-4 space-y-3">
          <p class="text-sm font-bold text-white">Roleta bloqueada</p>
          <p class="text-[11px] text-gray-400">
            Desbloqueie com um depósito confirmado a partir de
            <strong class="text-[#FFC000]">{{ formatBRL(store.minDeposit) }}</strong>.
          </p>
          <button
            type="button"
            @click="auth.openDepositModal()"
            class="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs transition active:scale-95"
          >
            Fazer depósito
          </button>
        </div>

        <!-- Resultado do giro -->
        <div
          v-if="resultPrize"
          class="w-full max-w-md text-center p-4 rounded-2xl animate-bounce"
          :class="isPhysicalResult
            ? 'bg-amber-500/10 border border-amber-500/40'
            : 'bg-emerald-500/10 border border-emerald-500/30'"
        >
          <span class="text-xs font-bold text-gray-300">Você ganhou:</span>
          <h4
            class="text-xl font-black mt-1"
            :class="isPhysicalResult ? 'text-amber-300' : 'text-emerald-400'"
          >
            {{ resultPrize.label }}
          </h4>
          <p v-if="resultMeta?.boost_applied" class="text-[11px] font-bold text-amber-300 mt-1">
            ⚡ Chance dobrada aplicada (x{{ resultMeta.boost_multiplier || boostMultiplier }})
          </p>
          <p v-if="isPhysicalResult" class="text-[11px] text-amber-200/90 mt-1.5">
            Prêmio físico — aguardando validação administrativa.
          </p>
          <p v-else-if="Number(resultPrize.amount) > 0" class="text-[11px] text-gray-300 mt-1.5">
            {{ formatBRL(resultPrize.amount) }} adicionados ao seu saldo promocional.
          </p>
        </div>

        <!-- Aviso de animação não apresentada -->
        <div v-if="animationNotice" class="w-full max-w-md rounded-2xl bg-indigo-500/10 border border-indigo-500/30 px-4 py-2.5 text-center">
          <p class="text-xs font-bold text-indigo-300">{{ animationNotice }}</p>
        </div>

        <!-- Erro do giro -->
        <div v-if="store.spinError" class="w-full max-w-md rounded-2xl bg-rose-500/10 border border-rose-500/30 px-4 py-2.5 text-center">
          <p class="text-xs font-bold text-rose-300">{{ store.spinError }}</p>
        </div>

        <!-- Controles -->
        <div class="text-center space-y-3 w-full">
          <button
            v-if="store.canSpin || spinning"
            type="button"
            @click="handleSpin"
            :disabled="isBusy"
            class="px-8 py-3.5 bg-gradient-to-r from-[#FFC000] to-[#FF9800] hover:brightness-110 text-black font-black text-base rounded-2xl shadow-xl shadow-yellow-500/20 transition transform active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed inline-flex items-center gap-2"
          >
            <span v-if="isBusy" class="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin"></span>
            <span>{{ isBusy ? 'GIRANDO A ROLETA...' : 'GIRAR AGORA' }}</span>
          </button>

          <template v-else-if="store.enabled && store.eligible">
            <div class="inline-flex flex-col items-center gap-1 rounded-2xl bg-[#121317] border border-[#2b2f3a] px-6 py-3">
              <span class="text-[10px] font-bold uppercase tracking-wider text-gray-400">Próximo giro em</span>
              <span class="font-mono text-2xl font-black text-[#FFC000] leading-none">{{ countdown }}</span>
              <span v-if="store.targetAt" class="text-[10px] text-gray-500">Libera em {{ formatDateTime(store.targetAt) }}</span>
            </div>
            <div>
              <button
                type="button"
                disabled
                class="px-8 py-3.5 bg-[#252831] text-gray-400 font-black text-base rounded-2xl border border-[#2b2f3a] cursor-not-allowed"
              >
                AGUARDE {{ countdown }}
              </button>
            </div>
          </template>
        </div>

        <!-- Probabilidades (conforme active_probabilities) -->
        <div v-if="store.showProbabilities && store.activeProbabilities.length" class="w-full max-w-md">
          <p class="text-[10px] font-black uppercase tracking-wider text-gray-400 text-center mb-2">
            Probabilidades {{ store.boost.available ? '(chance dobrada ativa)' : 'atuais' }}
          </p>
          <div class="grid grid-cols-2 gap-1.5">
            <div
              v-for="p in store.activeProbabilities"
              :key="p.code"
              class="flex items-center justify-between gap-2 rounded-lg bg-[#121317] border border-[#2b2f3a] px-2.5 py-1.5"
            >
              <span class="text-[10px] font-bold text-gray-300 truncate">{{ p.label }}</span>
              <span class="text-[10px] font-black text-[#FFC000] whitespace-nowrap">{{ formatProbability(p.probability) }}</span>
            </div>
          </div>
        </div>

        <!-- Prêmios físicos pendentes de validação administrativa -->
        <div v-if="store.physicalPrizes.length" class="w-full max-w-md">
          <p class="text-[10px] font-black uppercase tracking-wider text-gray-400 mb-2">Prêmios físicos (validação administrativa)</p>
          <div class="space-y-1.5">
            <div
              v-for="pp in store.physicalPrizes"
              :key="pp.id"
              class="flex items-center justify-between gap-2 rounded-xl bg-amber-500/5 border border-amber-500/25 px-3 py-2"
            >
              <div class="min-w-0">
                <p class="text-[11px] font-bold text-white truncate">{{ pp.label }}</p>
                <p class="text-[9px] text-gray-500">{{ formatDateTime(pp.created_at) }}</p>
              </div>
              <span class="text-[9px] font-black uppercase tracking-wide px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 whitespace-nowrap">
                {{ physicalStatusLabel(pp.status) }}
              </span>
            </div>
          </div>
        </div>

        <!-- Histórico -->
        <div v-if="store.history.length" class="w-full max-w-md">
          <p class="text-[10px] font-black uppercase tracking-wider text-gray-400 mb-2">Últimos giros</p>
          <div class="space-y-1.5">
            <div
              v-for="h in store.history"
              :key="h.id"
              class="flex items-center justify-between gap-2 rounded-xl bg-[#121317] border border-[#2b2f3a] px-3 py-2"
            >
              <div class="min-w-0">
                <p class="text-[11px] font-bold text-white truncate">
                  {{ h.label }}
                  <span v-if="h.boost_applied" class="text-amber-300">⚡</span>
                </p>
                <p class="text-[9px] text-gray-500">{{ formatDateTime(h.created_at) }}</p>
              </div>
              <span
                class="text-[10px] font-black whitespace-nowrap"
                :class="h.type === 'physical' ? 'text-amber-300' : 'text-emerald-400'"
              >
                {{ h.type === 'physical' ? 'Pendente' : (Number(h.amount) > 0 ? formatBRL(h.amount) : '—') }}
              </span>
            </div>
          </div>
        </div>
      </template>
    </div>

    <!-- Promotions Cards Grid -->
    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-6 space-y-3">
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
import { computed, onUnmounted, ref, watch } from 'vue';
import { useAuthStore } from '../Stores/auth';
import { useRouletteStore } from '../Stores/roulette';

const auth = useAuthStore();
const store = useRouletteStore();

const SPIN_MS = 4200;
const WHEEL_COLORS = ['#3b1d6e', '#1e1b4b', '#5b21b6', '#231a4d', '#4c1d95', '#1b1740'];

const rotation = ref(0);
const spinning = ref(false);
const resultPrize = ref(null);
const resultMeta = ref(null);
const animationNotice = ref(null);
let spinTimer = null;

const isAuthenticated = computed(() => auth.isAuthenticated);
const isBusy = computed(() => spinning.value || store.isSubmitting);
const boostMultiplier = computed(() => Number(store.boost?.factor || 2));
const isPhysicalResult = computed(
  () => resultPrize.value?.type === 'physical' || resultMeta.value?.requires_admin_review === true
);

const wheelGradient = computed(() => {
  const n = store.prizes.length;
  if (!n) return 'conic-gradient(#1e1b4b 0deg 360deg)';
  const seg = 360 / n;
  const stops = [];
  for (let i = 0; i < n; i++) {
    const from = (i * seg).toFixed(2);
    const to = ((i + 1) * seg).toFixed(2);
    const color = WHEEL_COLORS[i % WHEEL_COLORS.length];
    stops.push(`${color} ${from}deg ${to}deg`);
  }
  return `conic-gradient(${stops.join(', ')})`;
});

const countdown = computed(() => {
  const total = store.secondsLeft;
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
});

function sliceCenter(index) {
  const n = store.prizes.length || 1;
  const seg = 360 / n;
  return index * seg + seg / 2;
}

function formatBRL(value) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(value) || 0);
}

function formatProbability(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '—';
  return `${n.toFixed(2).replace(/\.00$/, '')}%`;
}

function formatDateTime(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(d);
  } catch (e) {
    return '';
  }
}

function physicalStatusLabel(status) {
  const s = String(status || '').toLowerCase();
  if (s === 'pending' || s === '') return 'Aguardando validação';
  if (s === 'approved' || s === 'delivered') return 'Aprovado';
  if (s === 'rejected' || s === 'cancelled') return 'Não aprovado';
  return status;
}

// Anima a roleta até o prêmio EXATO devolvido pelo backend (nunca sorteia).
function animateToPrize(index) {
  const n = store.prizes.length || 1;
  const seg = 360 / n;
  const center = index * seg + seg / 2;
  // Rotação final desejada para que o centro da fatia fique sob o ponteiro (topo).
  const targetMod = (360 - (center % 360)) % 360;
  const currentMod = ((rotation.value % 360) + 360) % 360;
  const delta = ((targetMod - currentMod + 360) % 360) + 6 * 360;
  spinning.value = true;
  rotation.value += delta;
}

async function handleSpin() {
  if (isBusy.value || !store.canSpin) return;
  resultPrize.value = null;
  resultMeta.value = null;
  animationNotice.value = null;

  const res = await store.spin();

  if (res && res.status === true && res.spin) {
    const prize = res.spin.prize || {};
    // Após o backend responder, o estado já foi aplicado; procuramos a fatia
    // correspondente pelo código do prêmio.
    const list = store.prizes;
    const index = list.findIndex((p) => p.code === prize.code);

    if (index >= 0) {
      animateToPrize(index);

      if (spinTimer) clearTimeout(spinTimer);
      spinTimer = setTimeout(() => {
        spinning.value = false;
        resultPrize.value = prize;
        resultMeta.value = res.spin;
        spinTimer = null;
      }, SPIN_MS + 60);
    } else {
      // Prêmio não encontrado na lista atual: NÃO anima (nunca usa índice 0),
      // preserva o resultado verdadeiro do backend e atualiza o estado.
      spinning.value = false;
      resultPrize.value = prize;
      resultMeta.value = res.spin;
      animationNotice.value =
        'Seu giro foi processado com sucesso, mas não foi possível apresentar a animação do prêmio. O resultado acima e o histórico foram atualizados.';
      await store.refresh();
    }
  }
  // Em caso de erro, store.spinError já exibe a mensagem (sem travar a UI).
}

// Consulta o estado quando há sessão válida (JWT do Supabase).
watch(
  () => auth.session?.access_token || '',
  async (token) => {
    if (!token || token === 'supreme-token') {
      store.reset();
      return;
    }
    await store.init();
  },
  { immediate: true }
);

onUnmounted(() => {
  if (spinTimer) {
    clearTimeout(spinTimer);
    spinTimer = null;
  }
});
</script>
