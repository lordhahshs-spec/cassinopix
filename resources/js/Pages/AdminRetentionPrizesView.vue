<template>
  <div class="max-w-6xl mx-auto space-y-5 pb-12">
    <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div class="flex items-start gap-3">
        <div class="w-11 h-11 rounded-xl bg-[#FFC000]/15 border border-[#FFC000]/30 text-[#FFC000] text-xl flex items-center justify-center shrink-0">
          🎰
        </div>
        <div>
          <h2 class="text-xl font-black text-white">Gerenciamento de Prêmios</h2>
          <p class="text-xs text-gray-400 mt-1">
            Ative/desative, edite nome, valor, peso, estoque e identifique prêmios físicos. As probabilidades são calculadas pelo backend.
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

    <!-- Resumo -->
    <div v-if="meta" class="grid grid-cols-2 lg:grid-cols-4 gap-3">
      <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-4">
        <p class="text-[10px] uppercase tracking-wider text-gray-400 font-bold">Prêmios ativos</p>
        <p class="text-xl font-black text-white mt-1">{{ meta.active_count }} / {{ meta.total_count }}</p>
      </div>
      <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-4">
        <p class="text-[10px] uppercase tracking-wider text-gray-400 font-bold">Soma dos pesos</p>
        <p class="text-xl font-black text-[#FFC000] mt-1">{{ meta.total_weight }}</p>
      </div>
      <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-4">
        <p class="text-[10px] uppercase tracking-wider text-gray-400 font-bold">Chance dobrada</p>
        <p class="text-xl font-black text-white mt-1">{{ meta.boost_enabled ? `${meta.boost_factor}x` : 'Desativada' }}</p>
      </div>
      <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-4">
        <p class="text-[10px] uppercase tracking-wider text-gray-400 font-bold">Físicos pendentes</p>
        <p class="text-xl font-black text-emerald-400 mt-1">{{ physicalPendingTotal }}</p>
      </div>
    </div>

    <div v-if="loading" class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-10 text-center text-xs text-gray-400">
      Carregando prêmios...
    </div>
    <div v-else-if="loadError" class="bg-rose-500/10 border border-rose-500/30 rounded-2xl p-5 text-rose-300 text-xs font-bold">
      ⚠️ {{ loadError }}
    </div>

    <!-- Tabela -->
    <div v-else class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl overflow-hidden shadow-xl">
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs text-gray-300">
          <thead class="bg-[#14151b] text-gray-400 uppercase text-[10px] font-bold border-b border-[#2b2f3a]">
            <tr>
              <th class="p-4">Prêmio</th>
              <th class="p-4">Tipo</th>
              <th class="p-4">Valor</th>
              <th class="p-4">Peso</th>
              <th class="p-4">Probabilidade</th>
              <th class="p-4">Chance dobrada</th>
              <th class="p-4">Estoque</th>
              <th class="p-4">Status</th>
              <th class="p-4 text-right">Ações</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-[#262832]">
            <tr v-if="prizes.length === 0">
              <td colspan="9" class="p-8 text-center text-gray-500">Nenhum prêmio cadastrado.</td>
            </tr>
            <tr v-for="p in prizes" :key="p.id" class="hover:bg-[#1f222b] transition">
              <td class="p-4">
                <p class="font-bold text-white">{{ p.label }}</p>
                <p class="text-[10px] text-gray-500 font-mono">{{ p.code }}</p>
              </td>
              <td class="p-4">
                <span
                  :class="p.prize_type === 'physical'
                    ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                    : 'bg-[#FFC000]/10 text-[#FFC000] border-[#FFC000]/30'"
                  class="px-2 py-0.5 rounded-lg text-[10px] font-extrabold border"
                >
                  {{ p.prize_type === 'physical' ? 'Físico' : 'Bônus' }}
                </span>
              </td>
              <td class="p-4 font-black text-white">
                {{ p.prize_type === 'physical' ? '—' : `R$ ${money(p.amount)}` }}
              </td>
              <td class="p-4 font-mono text-gray-200">{{ p.weight }}</td>
              <td class="p-4 font-mono text-[#FFC000]">{{ p.is_active ? `${p.probability.toFixed(4)}%` : '—' }}</td>
              <td class="p-4 font-mono text-emerald-400">
                {{ p.boosted_probability === null ? '—' : `${p.boosted_probability.toFixed(4)}%` }}
              </td>
              <td class="p-4">
                <template v-if="p.stock === null">
                  <span class="text-gray-400">Ilimitado</span>
                </template>
                <template v-else>
                  <span :class="p.stock > 0 ? 'text-white' : 'text-rose-400'" class="font-bold">{{ p.stock }} disp.</span>
                  <p v-if="p.prize_type === 'physical' && p.physical_pending > 0" class="text-[10px] text-amber-400">
                    {{ p.physical_pending }} pendente(s) de entrega
                  </p>
                </template>
              </td>
              <td class="p-4">
                <span
                  :class="p.is_active
                    ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                    : 'bg-rose-500/20 text-rose-400 border-rose-500/30'"
                  class="px-2 py-0.5 rounded-lg text-[10px] font-bold border"
                >
                  {{ p.is_active ? 'Ativo' : 'Inativo' }}
                </span>
              </td>
              <td class="p-4 text-right whitespace-nowrap space-x-1.5">
                <button
                  type="button"
                  @click="toggleActive(p)"
                  :disabled="busyId === p.id"
                  class="px-2.5 py-1.5 bg-[#252831] hover:bg-[#FFC000] hover:text-black text-gray-200 border border-[#2b2f3a] font-bold rounded-lg transition disabled:opacity-50"
                >
                  {{ p.is_active ? 'Desativar' : 'Ativar' }}
                </button>
                <button
                  type="button"
                  @click="openEdit(p)"
                  class="px-2.5 py-1.5 bg-[#252831] hover:bg-blue-600 hover:text-white text-blue-400 border border-blue-500/30 font-bold rounded-lg transition"
                >
                  ✏️ Editar
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="p-4 border-t border-[#2b2f3a] text-[11px] text-gray-400">
        Probabilidade normal = peso do prêmio ÷ soma dos pesos dos prêmios ativos com estoque disponível.
        Na chance dobrada o peso é multiplicado por {{ meta?.boost_factor }}x (exceto prêmios isentos).
      </div>
    </div>

    <!-- Modal de edição -->
    <div v-if="editing" class="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div class="bg-[#181a20] border border-[#2b2f3a] rounded-3xl w-full max-w-md p-6 space-y-4 shadow-2xl">
        <div class="flex items-center justify-between border-b border-[#2b2f3a] pb-3">
          <h3 class="font-extrabold text-white text-base">✏️ Editar prêmio</h3>
          <button type="button" @click="editing = null" class="text-gray-400 hover:text-white text-lg">✕</button>
        </div>

        <div v-if="editError" class="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs font-semibold">
          ⚠️ {{ editError }}
        </div>

        <div class="space-y-3">
          <div>
            <label class="block text-xs font-bold text-gray-300 mb-1">Nome do prêmio</label>
            <input
              v-model="editForm.label"
              type="text"
              maxlength="80"
              class="w-full bg-[#121317] border border-[#2b2f3a] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#FFC000]"
            />
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold text-gray-300 mb-1">Tipo</label>
              <select
                v-model="editForm.prize_type"
                class="w-full bg-[#121317] border border-[#2b2f3a] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#FFC000]"
              >
                <option value="bonus">Bônus (dinheiro)</option>
                <option value="physical">Físico</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-bold text-gray-300 mb-1">Valor (R$)</label>
              <input
                v-model.number="editForm.amount"
                type="number"
                min="0"
                step="0.01"
                :disabled="editForm.prize_type === 'physical'"
                class="w-full bg-[#121317] border border-[#2b2f3a] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#FFC000] disabled:opacity-50"
              />
              <p v-if="editForm.prize_type === 'physical'" class="text-[10px] text-gray-500 mt-1">Prêmios físicos têm valor R$ 0.</p>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold text-gray-300 mb-1">Peso (probabilidade)</label>
              <input
                v-model.number="editForm.weight"
                type="number"
                min="0"
                step="0.000001"
                class="w-full bg-[#121317] border border-[#2b2f3a] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#FFC000]"
              />
            </div>
            <div>
              <label class="block text-xs font-bold text-gray-300 mb-1">Estoque disponível</label>
              <input
                v-model="editForm.stock"
                type="number"
                min="0"
                step="1"
                placeholder="Vazio = ilimitado"
                class="w-full bg-[#121317] border border-[#2b2f3a] rounded-xl px-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-[#FFC000]"
              />
              <p class="text-[10px] text-gray-500 mt-1">Deixe vazio para estoque ilimitado.</p>
            </div>
          </div>

          <label class="flex items-center justify-between gap-3 bg-[#121317] border border-[#2b2f3a] rounded-xl px-4 py-3 cursor-pointer">
            <span class="text-xs font-bold text-white">Prêmio ativo na roleta</span>
            <input type="checkbox" v-model="editForm.is_active" class="w-5 h-5 accent-[#FFC000]" />
          </label>
        </div>

        <div class="flex items-center justify-end gap-2 pt-3 border-t border-[#2b2f3a]">
          <button type="button" @click="editing = null" class="px-4 py-2 text-xs font-bold text-gray-400 hover:text-white transition">
            Cancelar
          </button>
          <button
            type="button"
            @click="saveEdit"
            :disabled="savingEdit"
            class="px-5 py-2 text-xs font-black bg-[#FFC000] text-black hover:bg-yellow-400 rounded-xl transition shadow-lg active:scale-95 disabled:opacity-50"
          >
            {{ savingEdit ? 'Salvando...' : 'Salvar prêmio' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue';
import { fetchRoulettePrizes, updateRoulettePrize } from '../Services/adminRetention';

const loading = ref(true);
const loadError = ref('');
const prizes = ref([]);
const meta = ref(null);
const feedback = reactive({ type: 'success', message: '' });

const editing = ref(null);
const editError = ref('');
const savingEdit = ref(false);
const busyId = ref(null);
const editForm = reactive({
  id: null,
  label: '',
  prize_type: 'bonus',
  amount: 0,
  weight: 0,
  stock: '',
  is_active: true,
});

const physicalPendingTotal = computed(() =>
  prizes.value.reduce((acc, p) => acc + (Number(p.physical_pending) || 0), 0)
);

function money(v) {
  return (Number(v) || 0).toFixed(2).replace('.', ',');
}

function applyResponse(res) {
  if (res && Array.isArray(res.prizes)) prizes.value = res.prizes;
  if (res && res.meta) meta.value = res.meta;
}

async function load() {
  loading.value = true;
  loadError.value = '';
  const res = await fetchRoulettePrizes();
  loading.value = false;
  if (!res || res.status !== true) {
    loadError.value = res?.error || 'Não foi possível carregar os prêmios.';
    return;
  }
  applyResponse(res);
}

function openEdit(p) {
  editError.value = '';
  editing.value = p;
  editForm.id = p.id;
  editForm.label = p.label;
  editForm.prize_type = p.prize_type;
  editForm.amount = Number(p.amount) || 0;
  editForm.weight = Number(p.weight) || 0;
  editForm.stock = p.stock === null ? '' : String(p.stock);
  editForm.is_active = p.is_active === true;
}

async function saveEdit() {
  if (!editing.value) return;
  editError.value = '';
  savingEdit.value = true;

  const payload = {
    id: editForm.id,
    label: String(editForm.label || '').trim(),
    prize_type: editForm.prize_type,
    weight: Number(editForm.weight),
    is_active: editForm.is_active === true,
    stock: editForm.stock === '' || editForm.stock === null ? null : Number(editForm.stock),
  };
  if (editForm.prize_type === 'bonus') {
    payload.amount = Number(editForm.amount);
  }

  const res = await updateRoulettePrize(payload);
  savingEdit.value = false;

  if (!res || res.status !== true) {
    editError.value = res?.error || 'Não foi possível salvar o prêmio.';
    return;
  }

  applyResponse(res);
  feedback.type = 'success';
  feedback.message = res.message || 'Prêmio atualizado com sucesso.';
  editing.value = null;
}

async function toggleActive(p) {
  busyId.value = p.id;
  const res = await updateRoulettePrize({ id: p.id, is_active: !p.is_active });
  busyId.value = null;
  if (!res || res.status !== true) {
    feedback.type = 'error';
    feedback.message = res?.error || 'Não foi possível alterar o status do prêmio.';
    return;
  }
  applyResponse(res);
  feedback.type = 'success';
  feedback.message = `Prêmio "${p.label}" ${p.is_active ? 'desativado' : 'ativado'} com sucesso.`;
}

onMounted(load);
</script>
