<template>
  <div class="max-w-6xl mx-auto space-y-5 pb-12">
    <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div class="flex items-start gap-3">
        <div class="w-11 h-11 rounded-xl bg-[#FFC000]/15 border border-[#FFC000]/30 text-[#FFC000] text-xl flex items-center justify-center shrink-0">
          🧾
        </div>
        <div>
          <h2 class="text-xl font-black text-white">Histórico de Giros</h2>
          <p class="text-xs text-gray-400 mt-1">
            Registro completo dos giros da roleta, com jogador, prêmio, valor, tipo, chance dobrada e identificador da transação.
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

    <!-- Filtros -->
    <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-4 space-y-3">
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div class="lg:col-span-2">
          <label class="block text-[10px] font-bold text-gray-400 uppercase mb-1">Buscar jogador</label>
          <div class="flex gap-2">
            <input
              v-model="filters.search"
              type="text"
              placeholder="Nome ou e-mail..."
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
          <label class="block text-[10px] font-bold text-gray-400 uppercase mb-1">Tipo de prêmio</label>
          <select
            v-model="filters.prize_type"
            @change="applyFilters"
            class="w-full bg-[#121317] border border-[#2b2f3a] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#FFC000]"
          >
            <option value="">Todos</option>
            <option value="bonus">Bônus</option>
            <option value="physical">Físico</option>
          </select>
        </div>

        <div>
          <label class="block text-[10px] font-bold text-gray-400 uppercase mb-1">De</label>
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

      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2 text-[11px] text-gray-400">
          <span>Ordenar por data:</span>
          <select
            v-model="filters.sort"
            @change="applyFilters"
            class="bg-[#121317] border border-[#2b2f3a] rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#FFC000]"
          >
            <option value="desc">Mais recentes primeiro</option>
            <option value="asc">Mais antigos primeiro</option>
          </select>
        </div>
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

    <!-- Erro -->
    <div v-if="errorMessage" class="bg-rose-500/10 border border-rose-500/30 rounded-2xl p-5 text-rose-300 text-xs font-bold">
      ⚠️ {{ errorMessage }}
    </div>

    <!-- Tabela -->
    <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl overflow-hidden shadow-xl">
      <div v-if="loading" class="p-10 text-center text-xs text-gray-400">Carregando histórico de giros...</div>

      <div v-else class="overflow-x-auto">
        <table class="w-full text-left text-xs text-gray-300">
          <thead class="bg-[#14151b] text-gray-400 uppercase text-[10px] font-bold border-b border-[#2b2f3a]">
            <tr>
              <th class="p-4">Jogador</th>
              <th class="p-4">E-mail</th>
              <th class="p-4">Prêmio</th>
              <th class="p-4">Tipo</th>
              <th class="p-4">Valor</th>
              <th class="p-4">Chance dobrada</th>
              <th class="p-4">Transação</th>
              <th class="p-4">Data / hora</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-[#262832]">
            <tr v-if="items.length === 0">
              <td colspan="8" class="p-10 text-center text-gray-500">
                Nenhum giro encontrado com os filtros aplicados.
              </td>
            </tr>
            <tr v-for="item in items" :key="item.id" class="hover:bg-[#1f222b] transition">
              <td class="p-4 font-bold text-white">{{ item.user_name || 'Sem nome' }}</td>
              <td class="p-4 font-mono text-[11px] text-gray-300">{{ item.user_email || '—' }}</td>
              <td class="p-4">
                <p class="font-bold text-white">{{ item.prize_label }}</p>
                <p class="text-[10px] text-gray-500 font-mono">{{ item.prize_code }}</p>
              </td>
              <td class="p-4">
                <span
                  :class="item.prize_type === 'physical'
                    ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                    : 'bg-[#FFC000]/10 text-[#FFC000] border-[#FFC000]/30'"
                  class="px-2 py-0.5 rounded-lg text-[10px] font-extrabold border"
                >
                  {{ item.prize_type === 'physical' ? 'Físico' : 'Bônus' }}
                </span>
                <p v-if="item.physical_status" class="text-[10px] text-gray-400 mt-1">
                  Entrega: {{ physicalStatusLabel(item.physical_status) }}
                </p>
              </td>
              <td class="p-4 font-black text-white">
                {{ item.prize_type === 'physical' ? '—' : `R$ ${money(item.amount)}` }}
              </td>
              <td class="p-4">
                <span
                  v-if="item.boost_applied"
                  class="px-2 py-0.5 rounded-lg text-[10px] font-extrabold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                >
                  Sim{{ item.weight_multiplier && item.weight_multiplier !== 1 ? ` (${item.weight_multiplier}x)` : '' }}
                </span>
                <span v-else class="text-gray-500">Não</span>
              </td>
              <td class="p-4 font-mono text-[10px] text-gray-400" :title="item.transaction_id">
                {{ shortId(item.transaction_id) }}
              </td>
              <td class="p-4 text-[11px] text-gray-300 whitespace-nowrap">{{ formatDate(item.created_at) }}</td>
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
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import { fetchRetentionSpins } from '../Services/adminRetention';
import RetentionPagination from '../Components/RetentionPagination.vue';

const loading = ref(true);
const errorMessage = ref('');
const items = ref([]);
const total = ref(0);
const totalPages = ref(0);
const page = ref(1);
const pageSize = ref(20);
const searchTruncated = ref(false);

const filters = reactive({
  search: '',
  prize_type: '',
  from: '',
  to: '',
  sort: 'desc',
});

function money(v) {
  return (Number(v) || 0).toFixed(2).replace('.', ',');
}

function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('pt-BR');
}

function shortId(id) {
  if (!id) return '—';
  const s = String(id);
  return s.length > 14 ? `${s.slice(0, 8)}…${s.slice(-4)}` : s;
}

function physicalStatusLabel(status) {
  const map = {
    pending_review: 'Em análise',
    approved: 'Aprovado',
    shipped: 'Enviado',
    delivered: 'Entregue',
    cancelled: 'Cancelado',
  };
  return map[status] || status;
}

async function load() {
  loading.value = true;
  errorMessage.value = '';

  const params = { page: page.value, pageSize: pageSize.value, sort: filters.sort };
  if (filters.search.trim()) params.search = filters.search.trim();
  if (filters.prize_type) params.prize_type = filters.prize_type;
  if (filters.from) params.from = filters.from;
  if (filters.to) params.to = filters.to;

  const res = await fetchRetentionSpins(params);
  loading.value = false;

  if (!res || res.status !== true) {
    errorMessage.value = res?.error || 'Não foi possível carregar o histórico de giros.';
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

function clearFilters() {
  filters.search = '';
  filters.prize_type = '';
  filters.from = '';
  filters.to = '';
  filters.sort = 'desc';
  applyFilters();
}

function changePage(next) {
  const target = Number(next) || 1;
  if (target === page.value) return;
  page.value = target;
  load();
}

onMounted(load);
</script>
