<template>
  <div class="max-w-4xl mx-auto space-y-5 pb-12">
    <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-5 sm:p-6 flex items-start gap-3">
      <div class="w-11 h-11 rounded-xl bg-[#FFC000]/15 border border-[#FFC000]/30 text-[#FFC000] text-xl flex items-center justify-center shrink-0">
        📅
      </div>
      <div>
        <h2 class="text-xl font-black text-white">Bônus Diário</h2>
        <p class="text-xs text-gray-400 mt-1">
          Ative/desative o bônus diário e edite os valores dos sete dias da sequência. O crédito é feito exclusivamente pelas RPCs do servidor.
        </p>
      </div>
    </div>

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

    <div v-if="loading" class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-10 text-center text-xs text-gray-400">
      Carregando bônus diário...
    </div>
    <div v-else-if="loadError" class="bg-rose-500/10 border border-rose-500/30 rounded-2xl p-5 text-rose-300 text-xs font-bold">
      ⚠️ {{ loadError }}
    </div>

    <form v-else @submit.prevent="save" class="space-y-5">
      <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-5 sm:p-6 space-y-4 shadow-xl">
        <label class="flex items-center justify-between gap-3 bg-[#121317] border border-[#2b2f3a] rounded-xl px-4 py-3 cursor-pointer">
          <div>
            <p class="text-xs font-extrabold text-white">Bônus diário ativo</p>
            <p class="text-[10px] text-gray-400">Quando desativado, nenhum jogador consegue coletar o bônus.</p>
          </div>
          <input type="checkbox" v-model="enabled" class="w-5 h-5 accent-[#FFC000]" />
        </label>

        <div class="space-y-2">
          <p class="text-xs font-extrabold text-gray-200">Valores dos sete dias (R$)</p>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div
              v-for="d in days"
              :key="d.day"
              class="bg-[#121317] border border-[#2b2f3a] rounded-xl p-3 flex items-center gap-3"
            >
              <div class="w-12 h-12 rounded-xl bg-[#FFC000]/10 border border-[#FFC000]/25 text-[#FFC000] flex flex-col items-center justify-center shrink-0">
                <span class="text-[9px] font-bold uppercase leading-none">Dia</span>
                <span class="text-base font-black leading-none mt-0.5">{{ d.day }}</span>
              </div>
              <div class="flex-1 min-w-0">
                <label class="block text-[10px] font-bold text-gray-400 mb-1">Valor (R$)</label>
                <input
                  v-model.number="d.amount"
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  class="w-full bg-[#0d0e12] border border-[#2b2f3a] rounded-lg px-3 py-1.5 text-xs font-bold text-white focus:outline-none focus:border-[#FFC000]"
                />
              </div>
              <label class="flex flex-col items-center gap-1 cursor-pointer shrink-0">
                <span class="text-[10px] font-bold text-gray-400">Ativo</span>
                <input type="checkbox" v-model="d.is_active" class="w-4 h-4 accent-[#FFC000]" />
              </label>
            </div>
          </div>
        </div>

        <div class="bg-[#121317] border border-[#2b2f3a] rounded-xl p-4 text-[11px] text-gray-400 space-y-1">
          <p class="text-xs font-extrabold text-gray-200 mb-1.5">Valores atualmente salvos no banco</p>
          <p v-for="d in savedDays" :key="d.day">
            Dia {{ d.day }}: <strong class="text-[#FFC000]">R$ {{ money(d.amount) }}</strong>
            <span :class="d.is_active ? 'text-emerald-400' : 'text-rose-400'">— {{ d.is_active ? 'ativo' : 'inativo' }}</span>
          </p>
          <p class="pt-1">Bônus diário: <strong class="text-white">{{ savedEnabled ? 'Ativado' : 'Desativado' }}</strong></p>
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
      </div>
    </form>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import { fetchDailyBonusConfig, updateDailyBonusConfig } from '../Services/adminRetention';

const loading = ref(true);
const loadError = ref('');
const saving = ref(false);
const savedFlash = ref(false);
const feedback = reactive({ type: 'success', message: '' });

const enabled = ref(false);
const days = ref([]);
const savedEnabled = ref(false);
const savedDays = ref([]);

function money(v) {
  return (Number(v) || 0).toFixed(2).replace('.', ',');
}

function applyConfig(res) {
  savedEnabled.value = res.enabled === true;
  savedDays.value = (res.days || []).map((d) => ({ ...d }));
  enabled.value = res.enabled === true;
  days.value = (res.days || []).map((d) => ({
    day: Number(d.day),
    amount: Number(d.amount) || 0,
    is_active: d.is_active === true,
  }));
}

async function load() {
  loading.value = true;
  loadError.value = '';
  const res = await fetchDailyBonusConfig();
  loading.value = false;
  if (!res || res.status !== true) {
    loadError.value = res?.error || 'Não foi possível carregar o bônus diário.';
    return;
  }
  applyConfig(res);
}

async function save() {
  saving.value = true;
  feedback.message = '';
  savedFlash.value = false;

  const payload = {
    enabled: enabled.value === true,
    days: days.value.map((d) => ({
      day: Number(d.day),
      amount: Number(d.amount),
      is_active: d.is_active === true,
    })),
  };

  const res = await updateDailyBonusConfig(payload);
  saving.value = false;

  if (!res || res.status !== true) {
    feedback.type = 'error';
    feedback.message = res?.error || 'Não foi possível salvar o bônus diário.';
    return;
  }

  if (Array.isArray(res.days)) applyConfig(res);
  feedback.type = 'success';
  feedback.message = res.message || 'Bônus diário salvo com sucesso.';
  savedFlash.value = true;
  setTimeout(() => (savedFlash.value = false), 2500);
}

onMounted(load);
</script>
