<template>
  <div class="max-w-6xl mx-auto space-y-5 pb-12">
    <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div class="flex items-start gap-3">
        <div class="w-11 h-11 rounded-xl bg-[#FFC000]/15 border border-[#FFC000]/30 text-[#FFC000] text-xl flex items-center justify-center shrink-0">
          📦
        </div>
        <div>
          <h2 class="text-xl font-black text-white">Prêmios Físicos</h2>
          <p class="text-xs text-gray-400 mt-1">
            Acompanhe os prêmios físicos conquistados na roleta, visualize os detalhes e registre a entrega.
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

    <!-- Filtros -->
    <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-4 space-y-3">
      <div class="flex flex-wrap items-center gap-2">
        <button
          v-for="tab in statusTabs"
          :key="tab.value"
          type="button"
          @click="setStatus(tab.value)"
          class="px-3.5 py-1.5 rounded-xl text-xs font-bold transition"
          :class="filters.status === tab.value
            ? 'bg-[#FFC000] text-black shadow'
            : 'bg-[#121317] text-gray-300 border border-[#2b2f3a] hover:text-white'"
        >
          {{ tab.label }}
        </button>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div class="lg:col-span-2">
          <label class="block text-[10px] font-bold text-gray-400 uppercase mb-1">Pesquisar ganhador</label>
          <div class="flex gap-2">
            <input
              v-model="filters.search"
              type="text"
              placeholder="Nome ou e-mail do ganhador..."
              @keyup.enter="applyFilters"
              class="flex-1 bg-[#121317] border border-[#2b2f3a] rounded-xl px-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-[#FFC000]"
            />
            <button
              type="button"
              @click="applyFilters"
              class="px-3 py-2 bg-[#FFC000] hover:bg-yellow-400 text-black font-extrabold text-xs rounded-xl transition"
            >
              Buscar
            </button>
          </div>
        </div>

        <div>
          <label class="block text-[10px] font-bold text-gray-400 uppercase mb-1">Conquistado de</label>
          <input
            v-model="filters.from"
            type="date"
            @change="applyFilters"
            class="w-full bg-[#121317] border border-[#2b2f3a] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#FFC000]"
          />
        </div>

        <div>
          <label class="block text-[10px] font-bold text-gray-400 uppercase mb-1">Até</label>
          <input
            v-model="filters.to"
            type="date"
            @change="applyFilters"
            class="w-full bg-[#121317] border border-[#2b2f3a] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#FFC000]"
          />
        </div>
      </div>

      <div class="flex justify-end">
        <button
          type="button"
          @click="clearFilters"
          class="px-3 py-1.5 bg-[#121317] hover:bg-[#1f222b] border border-[#2b2f3a] text-gray-300 text-[11px] font-bold rounded-lg transition"
        >
          Limpar filtros
        </button>
      </div>

      <p v-if="searchTruncated" class="text-[10px] text-amber-400">
        ⚠️ Mais de 200 jogadores correspondem à busca; refine o termo para resultados completos.
      </p>
    </div>

    <div v-if="errorMessage" class="bg-rose-500/10 border border-rose-500/30 rounded-2xl p-5 text-rose-300 text-xs font-bold">
      ⚠️ {{ errorMessage }}
    </div>

    <!-- Tabela -->
    <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl overflow-hidden shadow-xl">
      <div v-if="loading" class="p-10 text-center text-xs text-gray-400">Carregando prêmios físicos...</div>

      <div v-else class="overflow-x-auto">
        <table class="w-full text-left text-xs text-gray-300">
          <thead class="bg-[#14151b] text-gray-400 uppercase text-[10px] font-bold border-b border-[#2b2f3a]">
            <tr>
              <th class="p-4">Ganhador</th>
              <th class="p-4">E-mail</th>
              <th class="p-4">Prêmio</th>
              <th class="p-4">Conquista</th>
              <th class="p-4">Status de entrega</th>
              <th class="p-4">Data da entrega</th>
              <th class="p-4 text-right">Ações</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-[#262832]">
            <tr v-if="items.length === 0">
              <td colspan="7" class="p-10 text-center text-gray-500">
                Nenhum prêmio físico encontrado com os filtros aplicados.
              </td>
            </tr>
            <tr v-for="item in items" :key="item.id" class="hover:bg-[#1f222b] transition">
              <td class="p-4 font-bold text-white">{{ item.user_name || 'Sem nome' }}</td>
              <td class="p-4 font-mono text-[11px] text-gray-300">{{ item.user_email || '—' }}</td>
              <td class="p-4 font-bold text-white">{{ item.prize_label }}</td>
              <td class="p-4 text-[11px] text-gray-300 whitespace-nowrap">{{ formatDate(item.created_at) }}</td>
              <td class="p-4">
                <span
                  :class="statusClass(item.status)"
                  class="px-2 py-0.5 rounded-lg text-[10px] font-extrabold border"
                >
                  {{ statusLabel(item.status) }}
                </span>
              </td>
              <td class="p-4 text-[11px] text-gray-300 whitespace-nowrap">
                {{ item.delivered_at ? formatDate(item.delivered_at) : '—' }}
              </td>
              <td class="p-4 text-right whitespace-nowrap space-x-1.5">
                <button
                  type="button"
                  @click="openDetails(item)"
                  class="px-2.5 py-1.5 bg-[#252831] hover:bg-blue-600 hover:text-white text-blue-400 border border-blue-500/30 font-bold rounded-lg transition"
                >
                  🔍 Detalhes
                </button>
                <button
                  v-if="canDeliver(item)"
                  type="button"
                  @click="openConfirm(item)"
                  class="px-2.5 py-1.5 bg-emerald-500/20 hover:bg-emerald-500 hover:text-black text-emerald-400 border border-emerald-500/40 font-bold rounded-lg transition"
                >
                  ✓ Marcar como entregue
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <RetentionPagination
        :page="page"
        :page-size="pageSize"
        :total="total"
        :total-pages="totalPages"
        @update:page="changePage"
      />
    </div>

    <!-- MODAL: Detalhes -->
    <div v-if="details" class="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div class="bg-[#181a20] border border-[#2b2f3a] rounded-3xl w-full max-w-lg p-6 space-y-4 shadow-2xl">
        <div class="flex items-center justify-between border-b border-[#2b2f3a] pb-3">
          <h3 class="font-extrabold text-white text-base">🔍 Detalhes do prêmio físico</h3>
          <button type="button" @click="details = null" class="text-gray-400 hover:text-white text-lg">✕</button>
        </div>

        <div class="space-y-2 text-xs">
          <div class="bg-[#121317] border border-[#2b2f3a] rounded-xl p-4 space-y-1.5">
            <p class="text-gray-400">Ganhador: <strong class="text-white">{{ details.user_name || 'Sem nome' }}</strong></p>
            <p class="text-gray-400 font-mono">E-mail: <span class="text-gray-200">{{ details.user_email || '—' }}</span></p>
            <p class="text-gray-400">Prêmio: <strong class="text-[#FFC000]">{{ details.prize_label }}</strong></p>
            <p class="text-gray-400">Status: <strong class="text-white">{{ statusLabel(details.status) }}</strong></p>
            <p class="text-gray-400">Conquistado em: <span class="text-gray-200">{{ formatDate(details.created_at) }}</span></p>
            <p class="text-gray-400">Entregue em: <span class="text-gray-200">{{ details.delivered_at ? formatDate(details.delivered_at) : '—' }}</span></p>
          </div>

          <div class="bg-[#121317] border border-[#2b2f3a] rounded-xl p-4 space-y-1.5">
            <p class="text-gray-400">Modelo: <span class="text-gray-200">{{ details.model || '—' }}</span></p>
            <p class="text-gray-400">Capacidade: <span class="text-gray-200">{{ details.capacity || '—' }}</span></p>
            <p class="text-gray-400">Condição: <span class="text-gray-200">{{ details.condition || '—' }}</span></p>
            <p class="text-gray-400">Número de série: <span class="font-mono text-gray-200">{{ details.serial_number || '—' }}</span></p>
            <p class="text-gray-400">Código de rastreio: <span class="font-mono text-gray-200">{{ details.tracking_code || '—' }}</span></p>
            <p class="text-gray-400">Observações: <span class="text-gray-200">{{ details.notes || '—' }}</span></p>
            <p class="text-gray-400">Aprovado em: <span class="text-gray-200">{{ details.approved_at ? formatDate(details.approved_at) : '—' }}</span></p>
            <p class="text-gray-400">Enviado em: <span class="text-gray-200">{{ details.shipped_at ? formatDate(details.shipped_at) : '—' }}</span></p>
          </div>

          <div class="bg-[#121317] border border-[#2b2f3a] rounded-xl p-4 space-y-1 text-[10px] font-mono text-gray-500">
            <p>Registro: {{ details.id }}</p>
            <p>Giro: {{ details.spin_id }}</p>
          </div>
        </div>

        <div class="flex items-center justify-end gap-2 pt-3 border-t border-[#2b2f3a]">
          <button type="button" @click="details = null" class="px-4 py-2 text-xs font-bold text-gray-400 hover:text-white transition">
            Fechar
          </button>
        </div>
      </div>
    </div>

    <!-- MODAL: Confirmação de entrega -->
    <div v-if="confirmTarget" class="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div class="bg-[#181a20] border border-[#2b2f3a] rounded-3xl w-full max-w-md p-6 space-y-4 shadow-2xl">
        <div class="flex items-center justify-between border-b border-[#2b2f3a] pb-3">
          <h3 class="font-extrabold text-emerald-400 text-base">✓ Confirmar entrega</h3>
          <button type="button" @click="confirmTarget = null" class="text-gray-400 hover:text-white text-lg">✕</button>
        </div>

        <div class="bg-[#121317] border border-[#2b2f3a] rounded-xl p-4 text-xs space-y-1">
          <p class="text-gray-400">Ganhador: <strong class="text-white">{{ confirmTarget.user_name || 'Sem nome' }}</strong></p>
          <p class="text-gray-400 font-mono">E-mail: <span class="text-gray-200">{{ confirmTarget.user_email || '—' }}</span></p>
          <p class="text-gray-400">Prêmio: <strong class="text-[#FFC000]">{{ confirmTarget.prize_label }}</strong></p>
        </div>

        <p class="text-xs text-gray-300 leading-relaxed">
          Esta ação marca o prêmio como <strong class="text-white">entregue</strong> e registra a data de entrega.
          O histórico é preservado e não é possível desfazer pelo painel.
        </p>

        <div v-if="confirmError" class="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs font-semibold">
          ⚠️ {{ confirmError }}
        </div>

        <div class="flex items-center justify-end gap-2 pt-3 border-t border-[#2b2f3a]">
          <button
            type="button"
            @click="confirmTarget = null"
            :disabled="confirming"
            class="px-4 py-2 text-xs font-bold text-gray-400 hover:text-white transition disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            @click="confirmDeliver"
            :disabled="confirming"
            class="px-5 py-2 text-xs font-black bg-emerald-500 hover:bg-emerald-400 text-black rounded-xl transition shadow-lg active:scale-95 disabled:opacity-50"
          >
            {{ confirming ? 'Registrando...' : 'Confirmar entrega' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import { fetchPhysicalPrizes, markPhysicalPrizeDelivered } from '../Services/adminRetention';
import RetentionPagination from '../Components/RetentionPagination.vue';

const statusTabs = [
  { value: 'all', label: 'Todos' },
  { value: 'pending', label: 'Pendentes' },
  { value: 'delivered', label: 'Entregues' },
];

const loading = ref(true);
const errorMessage = ref('');
const items = ref([]);
const total = ref(0);
const totalPages = ref(0);
const page = ref(1);
const pageSize = ref(20);
const searchTruncated = ref(false);

const feedback = reactive({ type: 'success', message: '' });
const details = ref(null);
const confirmTarget = ref(null);
const confirmError = ref('');
const confirming = ref(false);

const filters = reactive({
  status: 'all',
  search: '',
  from: '',
  to: '',
});

function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('pt-BR');
}

function statusLabel(status) {
  const map = {
    pending_review: 'Em análise',
    approved: 'Aprovado',
    shipped: 'Enviado',
    delivered: 'Entregue',
    cancelled: 'Cancelado',
  };
  return map[status] || status;
}

function statusClass(status) {
  if (status === 'delivered') return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
  if (status === 'cancelled') return 'bg-rose-500/20 text-rose-400 border-rose-500/30';
  if (status === 'shipped') return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
  return 'bg-amber-500/20 text-amber-400 border-amber-500/30';
}

function canDeliver(item) {
  return item.status !== 'delivered' && item.status !== 'cancelled';
}

async function load() {
  loading.value = true;
  errorMessage.value = '';

  const params = { page: page.value, pageSize: pageSize.value, status: filters.status };
  if (filters.search.trim()) params.search = filters.search.trim();
  if (filters.from) params.from = filters.from;
  if (filters.to) params.to = filters.to;

  const res = await fetchPhysicalPrizes(params);
  loading.value = false;

  if (!res || res.status !== true) {
    errorMessage.value = res?.error || 'Não foi possível carregar os prêmios físicos.';
    items.value = [];
    total.value = 0;
    totalPages.value = 0;
    return;
  }

  items.value = res.items || [];
  total.value = Number(res.total) || 0;
  totalPages.value = Number(res.total_pages) || 0;
  pageSize.value = Number(res.page_size) || pageSize.value;
  searchTruncated.value = res.search_truncated === true;
}

function applyFilters() {
  page.value = 1;
  load();
}

function setStatus(value) {
  filters.status = value;
  applyFilters();
}

function clearFilters() {
  filters.status = 'all';
  filters.search = '';
  filters.from = '';
  filters.to = '';
  applyFilters();
}

function changePage(next) {
  const target = Number(next) || 1;
  if (target === page.value) return;
  page.value = target;
  load();
}

function openDetails(item) {
  details.value = item;
}

function openConfirm(item) {
  confirmError.value = '';
  confirmTarget.value = item;
}

async function confirmDeliver() {
  if (!confirmTarget.value) return;
  confirming.value = true;
  confirmError.value = '';

  const res = await markPhysicalPrizeDelivered(confirmTarget.value.id);
  confirming.value = false;

  if (!res || res.status !== true) {
    confirmError.value = res?.error || 'Não foi possível marcar o prêmio como entregue.';
    return;
  }

  const label = confirmTarget.value.prize_label;
  confirmTarget.value = null;
  feedback.type = 'success';
  feedback.message = `Prêmio "${label}" marcado como entregue.`;
  await load();
}

onMounted(load);
</script>
