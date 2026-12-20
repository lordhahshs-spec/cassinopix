<template>
  <div class="max-w-6xl mx-auto space-y-5 pb-12">
    <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div class="flex items-start gap-3">
        <div class="w-11 h-11 rounded-xl bg-[#FFC000]/15 border border-[#FFC000]/30 text-[#FFC000] text-xl flex items-center justify-center shrink-0">
          📊
        </div>
        <div>
          <h2 class="text-xl font-black text-white">Retenção — Visão Geral</h2>
          <p class="text-xs text-gray-400 mt-1">
            Indicadores em tempo real da roleta, prêmios, bônus e premiações do PlayCassino.
          </p>
        </div>
      </div>
      <button
        type="button"
        @click="load"
        class="px-3 py-1.5 bg-[#252831] hover:bg-[#2e3340] text-gray-200 border border-[#2b2f3a] rounded-xl text-xs font-bold transition shrink-0"
      >
        🔄 Atualizar
      </button>
    </div>

    <div v-if="errorMessage" class="bg-rose-500/10 border border-rose-500/30 rounded-2xl p-5 text-rose-300 text-xs font-bold">
      ⚠️ {{ errorMessage }}
    </div>

    <div v-if="loading" class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-10 text-center text-xs text-gray-400">
      Carregando visão geral...
    </div>

    <template v-else-if="data">
      <!-- Indicadores principais -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-5">
          <p class="text-[10px] uppercase tracking-wider text-gray-400 font-bold">Total de giros realizados</p>
          <p class="text-2xl font-black text-white mt-1">{{ data.stats.total_spins }}</p>
          <p class="text-[11px] text-gray-400">Histórico completo da roleta</p>
        </div>

        <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-5">
          <p class="text-[10px] uppercase tracking-wider text-gray-400 font-bold">Giros nas últimas 24 horas</p>
          <p class="text-2xl font-black text-[#FFC000] mt-1">{{ data.stats.spins_24h }}</p>
          <p class="text-[11px] text-gray-400">Últimos 7 dias: <strong class="text-white">{{ data.stats.spins_7d }}</strong></p>
        </div>

        <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-5">
          <p class="text-[10px] uppercase tracking-wider text-gray-400 font-bold">Total de bônus concedidos</p>
          <p class="text-2xl font-black text-[#FFC000] mt-1">R$ {{ money(data.stats.total_bonus_granted) }}</p>
          <p class="text-[11px] text-gray-400">
            {{ data.stats.total_bonus_credits }} crédito(s) em <code>bonus_ledger</code>
            <span v-if="data.stats.total_bonus_granted_truncated" class="text-amber-400"> • parcial</span>
          </p>
        </div>

        <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-5">
          <p class="text-[10px] uppercase tracking-wider text-gray-400 font-bold">Prêmios físicos pendentes</p>
          <p class="text-2xl font-black text-amber-400 mt-1">{{ data.stats.physical_pending }}</p>
          <p class="text-[11px] text-gray-400">Aguardando entrega/validação</p>
        </div>

        <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-5">
          <p class="text-[10px] uppercase tracking-wider text-gray-400 font-bold">Prêmios físicos entregues</p>
          <p class="text-2xl font-black text-emerald-400 mt-1">{{ data.stats.physical_delivered }}</p>
          <p class="text-[11px] text-gray-400">Entregas registradas</p>
        </div>

        <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-5">
          <p class="text-[10px] uppercase tracking-wider text-gray-400 font-bold">Coletas de bônus diário</p>
          <p class="text-2xl font-black text-white mt-1">{{ data.stats.daily_bonus_claims_total }}</p>
          <p class="text-[11px] text-gray-400">Últimas 24h: <strong class="text-white">{{ data.stats.daily_bonus_claims_24h }}</strong></p>
        </div>
      </div>

      <!-- Configuração atual -->
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-5 space-y-1.5">
          <p class="text-[10px] uppercase tracking-wider text-gray-400 font-bold">Roleta</p>
          <p class="text-xl font-black" :class="data.settings.roulette_enabled ? 'text-emerald-400' : 'text-rose-400'">
            {{ data.settings.roulette_enabled ? 'Ativa' : 'Desativada' }}
          </p>
          <p class="text-[11px] text-gray-400">Depósito mínimo: <strong class="text-[#FFC000]">R$ {{ money(data.settings.roulette_min_deposit) }}</strong></p>
          <p class="text-[11px] text-gray-400">Intervalo: <strong class="text-white">{{ data.settings.roulette_interval_hours }}h</strong></p>
        </div>

        <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-5 space-y-1.5">
          <p class="text-[10px] uppercase tracking-wider text-gray-400 font-bold">Chance dobrada</p>
          <p class="text-xl font-black" :class="data.settings.roulette_boost_enabled ? 'text-[#FFC000]' : 'text-gray-400'">
            {{ data.settings.roulette_boost_enabled ? `${data.settings.roulette_boost_factor}x` : 'Desativada' }}
          </p>
          <p class="text-[11px] text-gray-400">Acima de <strong class="text-white">R$ {{ money(data.settings.roulette_boost_threshold) }}</strong></p>
        </div>

        <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-5 space-y-1.5">
          <p class="text-[10px] uppercase tracking-wider text-gray-400 font-bold">Bônus diário</p>
          <p class="text-xl font-black" :class="data.settings.daily_bonus_enabled ? 'text-emerald-400' : 'text-rose-400'">
            {{ data.settings.daily_bonus_enabled ? 'Ativo' : 'Desativado' }}
          </p>
          <p class="text-[11px] text-gray-400">Prêmios ativos: <strong class="text-white">{{ data.stats.prizes_active }} / {{ data.stats.prizes_total }}</strong></p>
          <p class="text-[11px] text-gray-400">Soma dos pesos: <strong class="text-[#FFC000]">{{ data.stats.total_weight }}</strong></p>
        </div>
      </div>

      <!-- Histórico -->
      <div class="space-y-3">
        <h3 class="text-xs font-extrabold uppercase tracking-wider text-gray-400">Histórico e premiações</h3>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <router-link to="/dash/retention/spins" class="bg-[#181a20] hover:bg-[#1f222b] border border-[#2b2f3a] rounded-2xl p-4 transition">
            <p class="text-lg">🧾</p>
            <p class="text-xs font-extrabold text-white mt-1">Histórico de giros</p>
            <p class="text-[10px] text-gray-400 mt-0.5">Jogador, prêmio, valor e chance dobrada</p>
          </router-link>
          <router-link to="/dash/retention/physical-prizes" class="bg-[#181a20] hover:bg-[#1f222b] border border-[#2b2f3a] rounded-2xl p-4 transition">
            <p class="text-lg">📦</p>
            <p class="text-xs font-extrabold text-white mt-1">Prêmios físicos</p>
            <p class="text-[10px] text-gray-400 mt-0.5">Pendentes, entregues e registro de entrega</p>
          </router-link>
          <router-link to="/dash/retention/bonus-ledger" class="bg-[#181a20] hover:bg-[#1f222b] border border-[#2b2f3a] rounded-2xl p-4 transition">
            <p class="text-lg">📒</p>
            <p class="text-xs font-extrabold text-white mt-1">Histórico de bônus</p>
            <p class="text-[10px] text-gray-400 mt-0.5">Créditos promocionais (somente leitura)</p>
          </router-link>
          <router-link to="/dash/retention/daily-bonus-claims" class="bg-[#181a20] hover:bg-[#1f222b] border border-[#2b2f3a] rounded-2xl p-4 transition">
            <p class="text-lg">📅</p>
            <p class="text-xs font-extrabold text-white mt-1">Bônus diários</p>
            <p class="text-[10px] text-gray-400 mt-0.5">Coletas por dia e valor recebido</p>
          </router-link>
        </div>
      </div>

      <!-- Configurações -->
      <div class="space-y-3">
        <h3 class="text-xs font-extrabold uppercase tracking-wider text-gray-400">Configurações</h3>
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <router-link to="/dash/retention/roulette" class="bg-[#181a20] hover:bg-[#1f222b] border border-[#2b2f3a] rounded-2xl p-4 transition">
            <p class="text-lg">🎡</p>
            <p class="text-xs font-extrabold text-white mt-1">Config. da roleta</p>
          </router-link>
          <router-link to="/dash/retention/prizes" class="bg-[#181a20] hover:bg-[#1f222b] border border-[#2b2f3a] rounded-2xl p-4 transition">
            <p class="text-lg">🎰</p>
            <p class="text-xs font-extrabold text-white mt-1">Gerenciar prêmios</p>
          </router-link>
          <router-link to="/dash/retention/daily-bonus" class="bg-[#181a20] hover:bg-[#1f222b] border border-[#2b2f3a] rounded-2xl p-4 transition">
            <p class="text-lg">⚙️</p>
            <p class="text-xs font-extrabold text-white mt-1">Config. bônus diário</p>
          </router-link>
          <router-link to="/dash/retention/promotion" class="bg-[#181a20] hover:bg-[#1f222b] border border-[#2b2f3a] rounded-2xl p-4 transition">
            <p class="text-lg">🎁</p>
            <p class="text-xs font-extrabold text-white mt-1">Config. promocional</p>
          </router-link>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <!-- Sequência do bônus diário -->
        <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-5">
          <h3 class="text-xs font-extrabold text-white mb-3">Sequência do bônus diário</h3>
          <div class="flex flex-wrap gap-2">
            <div
              v-for="d in data.daily_bonus_days"
              :key="d.day"
              class="flex-1 min-w-[70px] rounded-xl border px-2 py-2 text-center"
              :class="d.is_active ? 'bg-[#121317] border-[#2b2f3a]' : 'bg-[#121317] border-[#2b2f3a] opacity-50'"
            >
              <p class="text-[9px] uppercase font-bold text-gray-500">Dia {{ d.day }}</p>
              <p class="text-xs font-black text-[#FFC000]">R$ {{ money(d.amount) }}</p>
            </div>
          </div>
          <p v-if="data.daily_bonus_days.length === 0" class="text-xs text-gray-500">Nenhum dia configurado.</p>
        </div>

        <!-- Últimos giros -->
        <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-5">
          <h3 class="text-xs font-extrabold text-white mb-3">Últimos giros da roleta</h3>
          <div v-if="data.recent_spins.length === 0" class="text-xs text-gray-500">Nenhum giro registrado ainda.</div>
          <ul v-else class="space-y-2">
            <li
              v-for="spin in data.recent_spins"
              :key="spin.id"
              class="bg-[#121317] border border-[#2b2f3a] rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-xs"
            >
              <div class="min-w-0">
                <p class="font-bold text-white truncate">{{ spin.prize_label }}</p>
                <p class="text-[10px] text-gray-500">{{ formatDate(spin.created_at) }}</p>
              </div>
              <div class="text-right shrink-0">
                <p class="font-black" :class="spin.prize_type === 'physical' ? 'text-emerald-400' : 'text-[#FFC000]'">
                  {{ spin.prize_type === 'physical' ? 'Físico' : `R$ ${money(spin.amount)}` }}
                </p>
                <p v-if="spin.boost_applied" class="text-[10px] text-emerald-400 font-bold">chance dobrada</p>
              </div>
            </li>
          </ul>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { fetchRetentionOverview } from '../Services/adminRetention';

const loading = ref(true);
const errorMessage = ref('');
const data = ref(null);

function money(v) {
  return (Number(v) || 0).toFixed(2).replace('.', ',');
}

function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('pt-BR');
}

async function load() {
  loading.value = true;
  errorMessage.value = '';
  const res = await fetchRetentionOverview();
  loading.value = false;
  if (!res || res.status !== true) {
    errorMessage.value = res?.error || 'Não foi possível carregar a visão geral.';
    data.value = null;
    return;
  }
  data.value = res;
}

onMounted(load);
</script>
