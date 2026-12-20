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
      class="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="daily-bonus-title"
    >
      <!-- Backdrop -->
      <div class="absolute inset-0 bg-black/80 backdrop-blur-md" @click="store.close"></div>

      <!-- Card -->
      <div
        class="relative w-full max-w-lg max-h-[94vh] flex flex-col overflow-hidden rounded-3xl bg-gradient-to-b from-[#1e2129] via-[#181a20] to-[#121317] border border-[#FFC000]/30 shadow-2xl shadow-black/70 db-card-in"
      >
        <!-- Glow decorativo -->
        <div class="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-72 h-48 rounded-full bg-[#FFC000]/20 blur-3xl"></div>

        <!-- Header -->
        <div class="relative shrink-0 px-5 pt-5 pb-3 flex items-start justify-between gap-3 border-b border-[#2b2f3a]">
          <div class="min-w-0">
            <p class="text-[10px] font-black uppercase tracking-[0.18em] text-[#FFC000]">PlayCassino</p>
            <h2 id="daily-bonus-title" class="text-base sm:text-lg font-black text-white leading-tight">
              {{ heading }}
            </h2>
          </div>
          <button
            type="button"
            @click="store.close"
            class="shrink-0 w-8 h-8 rounded-full bg-[#121317] border border-[#2b2f3a] text-gray-400 hover:text-white hover:border-[#FFC000]/50 flex items-center justify-center transition"
            aria-label="Fechar"
          >
            ✕
          </button>
        </div>

        <!-- Body -->
        <div class="relative overflow-y-auto px-4 sm:px-5 py-4 space-y-4">
          <!-- Carregando (sem dados ainda) -->
          <div v-if="store.loading && !store.data" class="py-10 flex flex-col items-center gap-3 text-center">
            <span class="w-7 h-7 border-2 border-[#FFC000] border-t-transparent rounded-full animate-spin"></span>
            <p class="text-xs text-gray-400">Carregando seu bônus diário...</p>
          </div>

          <!-- Erro sem dados -->
          <div
            v-else-if="!store.data"
            class="rounded-2xl bg-[#121317] border border-[#2b2f3a] px-4 py-6 text-center space-y-3"
          >
            <p class="text-2xl">⚠️</p>
            <p class="text-sm font-bold text-white">{{ store.error || 'Bônus diário indisponível.' }}</p>
            <button
              type="button"
              @click="store.refresh()"
              class="px-4 py-2 rounded-xl bg-[#FFC000] hover:bg-[#ffd033] text-black font-extrabold text-xs transition active:scale-95"
            >
              Tentar novamente
            </button>
          </div>

          <template v-else>
            <!-- Saldo promocional (separado do saldo real) -->
            <div class="flex items-center justify-between gap-3 rounded-2xl bg-[#121317] border border-[#FFC000]/20 px-3.5 py-2.5">
              <div class="flex items-center gap-2 min-w-0">
                <span class="text-[#FFC000]">
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <circle cx="12" cy="12" r="9" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
                    <path d="M12 7v10M9 9.5h4.5a1.75 1.75 0 010 3.5H10a1.75 1.75 0 000 3.5h5" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
                  </svg>
                </span>
                <div class="min-w-0">
                  <p class="text-[10px] font-bold uppercase tracking-wider text-gray-400 leading-none">Saldo promocional</p>
                  <p class="text-[9px] text-gray-500 leading-tight mt-0.5">Bônus não sacável — uso conforme regras</p>
                </div>
              </div>
              <span class="text-sm font-black text-[#FFC000] whitespace-nowrap">
                {{ store.bonusBalance == null ? '—' : formatBRL(store.bonusBalance) }}
              </span>
            </div>

            <!-- Sistema desativado / indisponível -->
            <div
              v-if="!store.enabled || !store.data.current_day_active"
              class="rounded-2xl bg-[#121317] border border-[#2b2f3a] px-4 py-5 text-center"
            >
              <p class="text-sm font-bold text-white">
                {{ !store.enabled ? 'O bônus diário está desativado no momento.' : 'A recompensa de hoje está indisponível. Volte em instantes.' }}
              </p>
              <p class="text-[11px] text-gray-400 mt-1">Você pode consultar novamente quando quiser.</p>
            </div>

            <template v-else>
              <!-- Prêmio em destaque -->
              <div class="relative overflow-hidden rounded-2xl border border-[#FFC000]/40 bg-gradient-to-b from-[#FFC000]/15 to-transparent px-4 py-4 text-center">
                <p class="text-[10px] font-black uppercase tracking-[0.16em] text-[#FFC000]">
                  Dia {{ store.currentDay }} de 7
                </p>
                <p class="text-3xl sm:text-4xl font-black text-white mt-1 leading-none">
                  {{ formatBRL(store.currentAmount) }}
                </p>
                <p class="text-[11px] text-gray-300 mt-2">
                  {{ prizeSubtitle }}
                </p>
              </div>

              <!-- Sequência dos 7 dias -->
              <div class="grid grid-cols-4 sm:grid-cols-7 gap-1.5 sm:gap-2">
                <div
                  v-for="day in store.days"
                  :key="day.day"
                  class="relative rounded-xl border px-1 py-2 text-center transition"
                  :class="dayCardClass(day)"
                >
                  <div class="flex items-center justify-center">
                    <svg v-if="day.day === 7" class="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M3 8l4.5-4L12 8M21 8l-4.5-4L12 8M4 8h16v3H4zM5 11v9h14v-9" />
                    </svg>
                    <svg v-else class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M20 12v9H4v-9M2 7h20v5H2zM12 22V7M12 7H7.5a2.5 2.5 0 010-5C11 2 12 7 12 7zm0 0h4.5a2.5 2.5 0 000-5C13 2 12 7 12 7z" />
                    </svg>
                  </div>
                  <p class="text-[9px] font-bold uppercase tracking-wide mt-0.5 opacity-80">Dia {{ day.day }}</p>
                  <p class="text-[10px] sm:text-[11px] font-black leading-tight">{{ compactBRL(day.amount) }}</p>
                  <p v-if="dayState(day) === 'collected'" class="text-[8px] font-black text-emerald-400 leading-none mt-0.5">✓</p>
                  <p v-else-if="dayState(day) === 'available'" class="text-[8px] font-black text-black/80 leading-none mt-0.5">AGORA</p>
                </div>
              </div>

              <!-- Sucesso -->
              <div
                v-if="store.success"
                class="rounded-2xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-3 text-center"
              >
                <p class="text-sm font-black text-emerald-400">
                  ✓ {{ formatBRL(store.success.amount) }} adicionados ao seu saldo promocional!
                </p>
                <p class="text-[11px] text-gray-300 mt-0.5">Dia {{ store.success.day }} coletado com sucesso.</p>
              </div>

              <!-- Erro de coleta -->
              <div
                v-if="store.claimError"
                class="rounded-2xl bg-rose-500/10 border border-rose-500/30 px-4 py-2.5"
              >
                <p class="text-xs font-bold text-rose-300">{{ store.claimError }}</p>
              </div>

              <!-- Ação / contagem regressiva -->
              <div class="space-y-2">
                <button
                  v-if="store.canClaim"
                  type="button"
                  @click="store.claim()"
                  :disabled="store.isClaiming"
                  class="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#FFC000] to-[#FFA000] text-black font-black text-sm sm:text-base shadow-lg shadow-yellow-500/20 transition transform active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  <span v-if="store.isClaiming" class="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin"></span>
                  <span>{{ store.isClaiming ? 'COLETANDO...' : 'COLETAR RECOMPENSA' }}</span>
                </button>

                <template v-else>
                  <div class="rounded-2xl bg-[#121317] border border-[#2b2f3a] px-4 py-3 text-center">
                    <p class="text-[10px] font-bold uppercase tracking-wider text-gray-400">Próxima recompensa em</p>
                    <p class="font-mono text-2xl font-black text-[#FFC000] leading-none mt-1">{{ countdown }}</p>
                    <p v-if="store.targetAt" class="text-[11px] text-gray-400 mt-1.5">
                      Libera em {{ formatDateTime(store.targetAt) }}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled
                    class="w-full py-3.5 rounded-2xl bg-[#252831] text-gray-400 font-black text-sm cursor-not-allowed border border-[#2b2f3a]"
                  >
                    AGUARDE {{ countdown }}
                  </button>
                </template>

                <p v-if="store.error" class="text-[11px] text-center text-amber-300/90">
                  {{ store.error }}
                </p>
              </div>
            </template>
          </template>
        </div>

        <!-- Footer -->
        <div class="relative shrink-0 px-5 py-3 border-t border-[#2b2f3a] bg-black/20 text-center">
          <p class="text-[10px] text-gray-500 leading-snug">
            Recompensas promocionais, não sacáveis. Sequência de 7 dias válida conforme as regras do PlayCassino.
          </p>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup>
import { computed, onMounted, onUnmounted, watch } from 'vue';
import { useDailyBonusStore } from '../Stores/dailyBonus';

const store = useDailyBonusStore();

const heading = computed(() => {
  if (store.success) return 'BÔNUS COLETADO COM SUCESSO';
  if (store.data && !store.enabled) return 'BÔNUS DIÁRIO';
  return store.canClaim ? 'SEU BÔNUS DIÁRIO ESTÁ DISPONÍVEL' : 'BÔNUS DIÁRIO';
});

const prizeSubtitle = computed(() => {
  if (store.canClaim) return 'Sua recompensa está liberada. Coleta única por conta.';
  return 'Sua próxima recompensa será liberada no horário abaixo.';
});

const countdown = computed(() => {
  const total = store.secondsLeft;
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
});

function formatBRL(value) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(value) || 0);
}

function compactBRL(value) {
  const n = Number(value) || 0;
  return `R$ ${n.toFixed(0)}`;
}

function formatDateTime(date) {
  if (!date) return '';
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch (e) {
    return '';
  }
}

function dayState(day) {
  const collected = store.collectedDays;
  if (collected.has(day.day)) return 'collected';
  if (day.day === store.currentDay) return store.canClaim ? 'available' : 'current';
  return 'locked';
}

function dayCardClass(day) {
  const state = dayState(day);
  const isDay7 = day.day === 7;
  const base = 'relative';
  if (state === 'collected') {
    return `${base} bg-[#FFC000]/10 border-[#FFC000]/35 text-[#FFC000]`;
  }
  if (state === 'available') {
    return `${base} bg-gradient-to-b from-[#FFC000]/30 to-[#FFA000]/10 border-[#FFC000] text-white shadow-lg shadow-yellow-500/25 scale-[1.04]`;
  }
  if (state === 'current') {
    return `${base} bg-[#121317] border-[#FFC000]/45 text-white`;
  }
  return `${base} bg-[#121317] border-[#2b2f3a] text-gray-500 ${isDay7 ? 'opacity-90' : 'opacity-80'}`;
}

// Bloqueia rolagem do fundo enquanto o popup está aberto
watch(
  () => store.isOpen,
  (open) => {
    if (typeof document === 'undefined') return;
    document.body.style.overflow = open ? 'hidden' : '';
  }
);

function onKeydown(e) {
  if (e.key === 'Escape' && store.isOpen) store.close();
}

onMounted(() => {
  window.addEventListener('keydown', onKeydown);
});

onUnmounted(() => {
  window.removeEventListener('keydown', onKeydown);
  if (typeof document !== 'undefined') document.body.style.overflow = '';
});
</script>

<style>
@keyframes dbIn {
  from {
    opacity: 0;
    transform: translateY(12px) scale(0.97);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}
.db-card-in {
  animation: dbIn 0.25s ease-out;
}
</style>
