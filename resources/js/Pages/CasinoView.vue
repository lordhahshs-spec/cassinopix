<template>
  <div class="space-y-4 sm:space-y-5">
    <!-- Header Title -->
    <div class="bg-[#181a20] p-5 sm:p-6 rounded-2xl border border-[#262832] flex flex-col md:flex-row items-start md:items-center justify-between gap-3 sm:gap-4">
      <div>
        <h2 class="text-2xl font-black text-white flex items-center gap-2">
          Lobby de Jogos
        </h2>
        <p class="text-xs text-gray-400 mt-1">Explore todos os slots e provedores oficiais da PlayCassino.</p>
      </div>

      <!-- Search & Filters -->
      <div class="flex items-center gap-3 w-full md:w-auto">
        <div class="relative flex-1 md:w-64">
          <svg class="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z" />
          </svg>
          <input
            v-model="search"
            type="text"
            placeholder="Buscar jogo..."
            class="w-full bg-[#121317] border border-[#2b2f3a] rounded-xl pl-9 pr-4 py-2 text-xs text-white focus:outline-none focus:border-[#FFC000]"
          />
        </div>
      </div>
    </div>

    <!-- Provider Tabs -->
    <div class="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
      <button
        @click="selectedProvider = 'ALL'"
        class="px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition"
        :class="selectedProvider === 'ALL' ? 'bg-[#FFC000] text-black shadow' : 'bg-[#1c1e24] text-gray-300 hover:text-white'"
      >
        Todos os Provedores ({{ games.length }})
      </button>
      <button
        @click="selectedProvider = 'PGSOFT'"
        class="px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition"
        :class="selectedProvider === 'PGSOFT' ? 'bg-[#FFC000] text-black shadow' : 'bg-[#1c1e24] text-gray-300 hover:text-white'"
      >
        PG Soft (10)
      </button>
      <button
        @click="selectedProvider = 'PRAGMATICGS'"
        class="px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition"
        :class="selectedProvider === 'PRAGMATICGS' ? 'bg-[#FFC000] text-black shadow' : 'bg-[#1c1e24] text-gray-300 hover:text-white'"
      >
        Pragmatic Play (6)
      </button>
    </div>

    <!-- Games Grid -->
    <div v-if="filteredGames.length > 0" class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4">
      <GameCard
        v-for="game in filteredGames"
        :key="game.id"
        :game="game"
      />
    </div>

    <!-- Empty State -->
    <div v-else class="text-center py-16 bg-[#181a20] rounded-2xl border border-[#262832]">
      <h3 class="text-lg font-bold text-white">Nenhum jogo encontrado</h3>
      <p class="text-xs text-gray-400 mt-1">Tente pesquisar por outro nome ou selecionar outro provedor.</p>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue';
import { useRoute } from 'vue-router';
import GameCard from '../Components/GameCard.vue';
import { supabase } from '../supabaseClient';

const route = useRoute();
const search = ref('');
const selectedProvider = ref('ALL');
const games = ref([]);
const loading = ref(true);

async function loadGamesFromSupabase() {
  loading.value = true;
  try {
    const { data, error } = await supabase
      .from('games')
      .select('*, provider:providers(*)')
      .order('views', { ascending: false });

    if (error) throw error;
    if (data && data.length > 0) {
      games.value = data;
    }
  } catch (err) {
    console.error('Erro ao carregar jogos do Supabase:', err);
  } finally {
    loading.value = false;
  }
}

const filteredGames = computed(() => {
  return games.value.filter((g) => {
    const providerCode = g.provider?.code || g.provider_code;
    // Ignorar jogos originais
    if (providerCode === 'ORIGINAIS' || g.provider_id === 3 || (g.game_code && g.game_code.startsWith('mg-'))) {
      return false;
    }

    const matchProvider =
      selectedProvider.value === 'ALL' ||
      providerCode === selectedProvider.value;

    const matchSearch =
      !search.value.trim() ||
      g.game_name.toLowerCase().includes(search.value.toLowerCase().trim());

    return matchProvider && matchSearch;
  });
});

function syncProviderFromRoute() {
  if (route.query.provider) {
    selectedProvider.value = String(route.query.provider).toUpperCase();
  }
}

onMounted(async () => {
  syncProviderFromRoute();
  await loadGamesFromSupabase();
});
watch(() => route.query.provider, syncProviderFromRoute);
</script>
