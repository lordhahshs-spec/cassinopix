<template>
  <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-5 sm:p-6 space-y-5 shadow-xl">
    <!-- Feedback -->
    <div
      v-if="feedback.message"
      :class="feedback.type === 'success'
        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
        : 'bg-rose-500/15 border-rose-500/40 text-rose-300'"
      class="p-3 rounded-xl border text-xs font-bold flex items-center justify-between gap-3"
    >
      <span>{{ feedback.type === 'success' ? '✅' : '⚠️' }} {{ feedback.message }}</span>
      <button type="button" @click="feedback.message = ''" class="text-gray-400 hover:text-white">✕</button>
    </div>

    <div v-if="loading" class="py-10 text-center text-xs text-gray-400">Carregando configurações...</div>

    <div v-else-if="loadError" class="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-bold">
      ⚠️ {{ loadError }}
    </div>

    <form v-else @submit.prevent="save" class="space-y-5">
      <!-- Chaves liga/desliga -->
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label class="flex items-center justify-between gap-3 bg-[#121317] border border-[#2b2f3a] rounded-xl px-4 py-3 cursor-pointer">
          <div>
            <p class="text-xs font-extrabold text-white">{{ variant === 'promo' ? 'Promoção de primeiro depósito ativa' : 'Roleta ativa' }}</p>
            <p class="text-[10px] text-gray-400">
              {{ variant === 'promo'
                ? 'Controla o desbloqueio do primeiro giro após o depósito mínimo.'
                : 'Liga ou desliga a roleta para todos os jogadores.' }}
            </p>
          </div>
          <input type="checkbox" v-model="form.roulette_enabled" class="w-5 h-5 accent-[#FFC000]" />
        </label>

        <label class="flex items-center justify-between gap-3 bg-[#121317] border border-[#2b2f3a] rounded-xl px-4 py-3 cursor-pointer">
          <div>
            <p class="text-xs font-extrabold text-white">Chance dobrada ativa</p>
            <p class="text-[10px] text-gray-400">Multiplica o peso dos prêmios quando o depósito atinge o limite.</p>
          </div>
          <input type="checkbox" v-model="form.roulette_boost_enabled" class="w-5 h-5 accent-[#FFC000]" />
        </label>

        <label
          v-if="variant === 'roulette'"
          class="flex items-center justify-between gap-3 bg-[#121317] border border-[#2b2f3a] rounded-xl px-4 py-3 cursor-pointer"
        >
          <div>
            <p class="text-xs font-extrabold text-white">Exibir probabilidades</p>
            <p class="text-[10px] text-gray-400">Mostra as chances de cada prêmio na interface do jogador.</p>
          </div>
          <input type="checkbox" v-model="form.roulette_show_probabilities" class="w-5 h-5 accent-[#FFC000]" />
        </label>
      </div>

      <!-- Valores -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div>
          <label class="block text-xs font-bold text-gray-300 mb-1.5">Depósito mínimo para desbloqueio (R$)</label>
          <input
            v-model.number="form.roulette_min_deposit"
            type="number"
            min="0.01"
            step="0.01"
            required
            class="w-full bg-[#121317] border border-[#2b2f3a] rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-[#FFC000]"
          />
          <p class="text-[10px] text-gray-500 mt-1">Primeiro depósito confirmado a partir deste valor libera o giro.</p>
        </div>

        <div>
          <label class="block text-xs font-bold text-gray-300 mb-1.5">Limite para chance dobrada (R$)</label>
          <input
            v-model.number="form.roulette_boost_threshold"
            type="number"
            min="0"
            step="0.01"
            required
            class="w-full bg-[#121317] border border-[#2b2f3a] rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-[#FFC000]"
          />
          <p class="text-[10px] text-gray-500 mt-1">Depósitos acima deste valor concedem chance dobrada em um giro.</p>
        </div>

        <div>
          <label class="block text-xs font-bold text-gray-300 mb-1.5">Multiplicador de chances (x)</label>
          <input
            v-model.number="form.roulette_boost_factor"
            type="number"
            min="0.01"
            step="0.01"
            required
            class="w-full bg-[#121317] border border-[#2b2f3a] rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-[#FFC000]"
          />
          <p class="text-[10px] text-gray-500 mt-1">Peso dos prêmios é multiplicado por este fator na chance dobrada.</p>
        </div>

        <template v-if="variant === 'roulette'">
          <div>
            <label class="block text-xs font-bold text-gray-300 mb-1.5">Intervalo entre giros (horas)</label>
            <input
              v-model.number="form.roulette_interval_hours"
              type="number"
              min="1"
              max="720"
              step="1"
              required
              class="w-full bg-[#121317] border border-[#2b2f3a] rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-[#FFC000]"
            />
            <p class="text-[10px] text-gray-500 mt-1">Tempo mínimo entre um giro e o próximo (padrão: 24h).</p>
          </div>

          <div>
            <label class="block text-xs font-bold text-gray-300 mb-1.5">Validade da chance dobrada (horas)</label>
            <input
              v-model.number="form.roulette_boost_validity_hours"
              type="number"
              min="0"
              max="8760"
              step="1"
              required
              class="w-full bg-[#121317] border border-[#2b2f3a] rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-[#FFC000]"
            />
            <p class="text-[10px] text-gray-500 mt-1">0 = sem expiração.</p>
          </div>
        </template>
      </div>

      <!-- Configuração atual -->
      <div class="bg-[#121317] border border-[#2b2f3a] rounded-xl p-4 text-[11px] text-gray-400 space-y-1">
        <p class="text-xs font-extrabold text-gray-200 mb-1.5">Configuração atual salva no banco</p>
        <p>Roleta ativa: <strong class="text-white">{{ saved.roulette_enabled ? 'Sim' : 'Não' }}</strong></p>
        <p>Depósito mínimo: <strong class="text-[#FFC000]">R$ {{ money(saved.roulette_min_deposit) }}</strong></p>
        <p>Chance dobrada: <strong class="text-white">{{ saved.roulette_boost_enabled ? 'Ativa' : 'Desativada' }}</strong> — acima de <strong class="text-[#FFC000]">R$ {{ money(saved.roulette_boost_threshold) }}</strong> com multiplicador <strong class="text-white">{{ saved.roulette_boost_factor }}x</strong></p>
        <p v-if="variant === 'roulette'">Intervalo entre giros: <strong class="text-white">{{ saved.roulette_interval_hours }}h</strong></p>
        <p v-if="saved.updated_at">Última atualização: <span class="font-mono">{{ formatDate(saved.updated_at) }}</span></p>
      </div>

      <div class="flex justify-end">
        <button
          type="submit"
          :disabled="saving"
          class="px-5 py-2.5 bg-[#FFC000] hover:bg-yellow-400 text-black font-extrabold text-xs rounded-xl shadow transition active:scale-95 disabled:opacity-50"
        >
          {{ saving ? 'Salvando...' : savedFlash ? '✓ Salvo' : 'Salvar alterações' }}
        </button>
      </div>
    </form>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import { fetchRetentionSettings, updateRetentionSettings } from '../Services/adminRetention';

const props = defineProps({
  variant: { type: String, default: 'roulette' },
});
const emit = defineEmits(['saved']);

const loading = ref(true);
const saving = ref(false);
const loadError = ref('');
const savedFlash = ref(false);
const feedback = reactive({ type: 'success', message: '' });

const form = reactive({
  roulette_enabled: false,
  roulette_boost_enabled: false,
  roulette_show_probabilities: false,
  roulette_min_deposit: 25,
  roulette_boost_threshold: 50,
  roulette_boost_factor: 2,
  roulette_interval_hours: 24,
  roulette_boost_validity_hours: 0,
});

const saved = reactive({ ...form, updated_at: null });

function money(v) {
  return (Number(v) || 0).toFixed(2).replace('.', ',');
}

function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('pt-BR');
}

function applySettings(settings) {
  form.roulette_enabled = settings.roulette_enabled === true;
  form.roulette_boost_enabled = settings.roulette_boost_enabled === true;
  form.roulette_show_probabilities = settings.roulette_show_probabilities === true;
  form.roulette_min_deposit = Number(settings.roulette_min_deposit) || 0;
  form.roulette_boost_threshold = Number(settings.roulette_boost_threshold) || 0;
  form.roulette_boost_factor = Number(settings.roulette_boost_factor) || 0;
  form.roulette_interval_hours = Number(settings.roulette_interval_hours) || 24;
  form.roulette_boost_validity_hours = Number(settings.roulette_boost_validity_hours) || 0;
  Object.assign(saved, { ...settings });
}

async function load() {
  loading.value = true;
  loadError.value = '';
  const res = await fetchRetentionSettings();
  loading.value = false;
  if (!res || res.status !== true || !res.settings) {
    loadError.value = res?.error || 'Não foi possível carregar as configurações.';
    return;
  }
  applySettings(res.settings);
}

async function save() {
  saving.value = true;
  feedback.message = '';
  savedFlash.value = false;

  const payload = props.variant === 'promo'
    ? {
        roulette_enabled: form.roulette_enabled,
        roulette_boost_enabled: form.roulette_boost_enabled,
        roulette_min_deposit: Number(form.roulette_min_deposit),
        roulette_boost_threshold: Number(form.roulette_boost_threshold),
        roulette_boost_factor: Number(form.roulette_boost_factor),
      }
    : {
        roulette_enabled: form.roulette_enabled,
        roulette_boost_enabled: form.roulette_boost_enabled,
        roulette_show_probabilities: form.roulette_show_probabilities,
        roulette_min_deposit: Number(form.roulette_min_deposit),
        roulette_boost_threshold: Number(form.roulette_boost_threshold),
        roulette_boost_factor: Number(form.roulette_boost_factor),
        roulette_interval_hours: Number(form.roulette_interval_hours),
        roulette_boost_validity_hours: Number(form.roulette_boost_validity_hours),
      };

  const res = await updateRetentionSettings(payload);
  saving.value = false;

  if (!res || res.status !== true) {
    feedback.type = 'error';
    feedback.message = res?.error || 'Não foi possível salvar as configurações.';
    return;
  }

  if (res.settings) applySettings(res.settings);
  feedback.type = 'success';
  feedback.message = res.message || 'Configurações salvas com sucesso.';
  savedFlash.value = true;
  setTimeout(() => (savedFlash.value = false), 2500);
  emit('saved', res.settings);
}

onMounted(load);
</script>
