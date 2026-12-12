<template>
  <div class="space-y-6">
    <!-- Header Title -->
    <div class="bg-[#181a20] p-6 rounded-2xl border border-[#262832] flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
      <div>
        <h2 class="text-2xl font-black text-white flex items-center gap-2">
          <span>🎰</span> Lobby de Jogos
        </h2>
        <p class="text-xs text-gray-400 mt-1">Explore todos os slots, roletas, crash games e originais do GamesPix.</p>
      </div>

      <!-- Search & Filters -->
      <div class="flex items-center gap-3 w-full md:w-auto">
        <div class="relative flex-1 md:w-64">
          <span class="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">🔍</span>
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
      <button
        @click="selectedProvider = 'ORIGINAIS'"
        class="px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition"
        :class="selectedProvider === 'ORIGINAIS' ? 'bg-[#FFC000] text-black shadow' : 'bg-[#1c1e24] text-gray-300 hover:text-white'"
      >
        Originais (6)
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
      <span class="text-4xl block mb-2">🔎</span>
      <h3 class="text-lg font-bold text-white">Nenhum jogo encontrado</h3>
      <p class="text-xs text-gray-400 mt-1">Tente pesquisar por outro nome ou selecionar outro provedor.</p>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue';
import { useRoute } from 'vue-router';
import GameCard from '../Components/GameCard.vue';

const route = useRoute();
const search = ref('');
const selectedProvider = ref('ALL');

const pgSoftProvider = { id: 1, name: 'PG Soft', code: 'PGSOFT' };
const pragmaticProvider = { id: 2, name: 'Pragmatic Play', code: 'PRAGMATICGS' };
const originaisProvider = { id: 3, name: 'Originais GamesPix', code: 'ORIGINAIS' };

const games = [
  { id: 1, provider_id: 1, game_name: 'Fortune Tiger', game_code: 'fortune-tiger', cover: '/storage/ProftGames/PGSOFT_fortune-tiger.avif', is_featured: 1, provider: pgSoftProvider },
  { id: 2, provider_id: 1, game_name: 'Fortune Ox', game_code: 'fortune-ox', cover: '/storage/ProftGames/PGSOFT_fortune-ox.avif', is_featured: 1, provider: pgSoftProvider },
  { id: 3, provider_id: 1, game_name: 'Fortune Rabbit', game_code: 'fortune-rabbit', cover: '/storage/ProftGames/PGSOFT_fortune-rabbit.avif', is_featured: 1, provider: pgSoftProvider },
  { id: 4, provider_id: 1, game_name: 'Fortune Dragon', game_code: 'fortune-dragon', cover: '/storage/ProftGames/PGSOFT_fortune-dragon.avif', is_featured: 1, provider: pgSoftProvider },
  { id: 5, provider_id: 1, game_name: 'Fortune Mouse', game_code: 'fortune-mouse', cover: '/storage/ProftGames/PGSOFT_fortune-mouse.avif', is_featured: 1, provider: pgSoftProvider },
  { id: 6, provider_id: 1, game_name: 'Ganesha Gold', game_code: 'ganesha-gold', cover: '/storage/ProftGames/PGSOFT_ganesha-gold.avif', is_featured: 1, provider: pgSoftProvider },
  { id: 7, provider_id: 1, game_name: 'Double Fortune', game_code: 'double-fortune', cover: '/storage/ProftGames/PGSOFT_double-fortune.avif', is_featured: 0, provider: pgSoftProvider },
  { id: 8, provider_id: 1, game_name: 'Bikini Paradise', game_code: 'bikini-paradise', cover: '/storage/ProftGames/PGSOFT_bikini-paradise.avif', is_featured: 0, provider: pgSoftProvider },
  { id: 9, provider_id: 1, game_name: 'Jungle Delight', game_code: 'jungle-delight', cover: '/storage/ProftGames/PGSOFT_jungle-delight.avif', is_featured: 0, provider: pgSoftProvider },
  { id: 10, provider_id: 1, game_name: 'Dragon Tiger Luck', game_code: 'dragon-tiger-luck', cover: '/storage/ProftGames/PGSOFT_dragon-tiger-luck.avif', is_featured: 0, provider: pgSoftProvider },

  { id: 11, provider_id: 2, game_name: 'Gates of Olympus', game_code: 'vs20olympgate', cover: '/storage/ProftGames/PRAGMATIC_PLAY_vs20olympgate.png', is_featured: 1, provider: pragmaticProvider },
  { id: 12, provider_id: 2, game_name: 'Sweet Bonanza', game_code: 'vs20fruitsw', cover: '/storage/ProftGames/PRAGMATIC_PLAY_vs20fruitsw.png', is_featured: 1, provider: pragmaticProvider },
  { id: 13, provider_id: 2, game_name: 'Sugar Rush', game_code: 'vs20sugarrush', cover: '/storage/ProftGames/PRAGMATIC_PLAY_vs20sugarrush.png', is_featured: 0, provider: pragmaticProvider },
  { id: 14, provider_id: 2, game_name: 'Big Bass Bonanza', game_code: 'vs10bbbonanza', cover: '/storage/ProftGames/PRAGMATIC_PLAY_vs10bbbonanza.png', is_featured: 0, provider: pragmaticProvider },
  { id: 15, provider_id: 2, game_name: 'The Dog House', game_code: 'vs20doghouse', cover: '/storage/ProftGames/PRAGMATIC_PLAY_vs20doghouse.png', is_featured: 0, provider: pragmaticProvider },
  { id: 16, provider_id: 2, game_name: 'Starlight Princess', game_code: 'vs20starlight', cover: '/storage/ProftGames/PRAGMATIC_PLAY_vs20starlight.png', is_featured: 0, provider: pragmaticProvider },

  { id: 17, provider_id: 3, game_name: 'Mines', game_code: 'mg-mines', cover: '/storage/ProftGames/ORIGINAIS_mg-mines.png', is_featured: 1, provider: originaisProvider },
  { id: 18, provider_id: 3, game_name: 'Crash', game_code: 'mg-crash', cover: '/storage/ProftGames/ORIGINAIS_mg-crash.png', is_featured: 1, provider: originaisProvider },
  { id: 19, provider_id: 3, game_name: 'Double', game_code: 'mg-double', cover: '/storage/ProftGames/ORIGINAIS_mg-double.png', is_featured: 0, provider: originaisProvider },
  { id: 20, provider_id: 3, game_name: 'Plinko', game_code: 'mg-plinko', cover: '/storage/ProftGames/ORIGINAIS_mg-plinko.png', is_featured: 0, provider: originaisProvider },
  { id: 21, provider_id: 3, game_name: 'Dice', game_code: 'mg-dice', cover: '/storage/ProftGames/ORIGINAIS_mg-dice.png', is_featured: 0, provider: originaisProvider },
  { id: 22, provider_id: 3, game_name: 'Roulette', game_code: 'mg-roulette', cover: '/storage/ProftGames/ORIGINAIS_mg-roulette.png', is_featured: 0, provider: originaisProvider },
];

const filteredGames = computed(() => {
  return games.filter((g) => {
    const matchProvider =
      selectedProvider.value === 'ALL' ||
      (g.provider && g.provider.code === selectedProvider.value);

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

onMounted(syncProviderFromRoute);
watch(() => route.query.provider, syncProviderFromRoute);
</script>
