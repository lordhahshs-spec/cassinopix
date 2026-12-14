<template>
  <div class="space-y-6 sm:space-y-8 lg:space-y-10">
    <!-- Hero Carrossel -->
    <AppCarousel />

    <!-- Category Pills / Filter -->
    <div class="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-2 scrollbar-none -mx-1 px-1">
      <button
        @click="selectedCategory = 'all'"
        class="px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition transform active:scale-95 flex items-center gap-1.5"
        :class="selectedCategory === 'all' ? 'bg-[#FFC000] text-black shadow-lg shadow-yellow-500/20' : 'bg-[#1c1e24] text-gray-300 hover:text-white hover:bg-[#252831]'"
      >
        <span>🔥</span> <span>Todos os Jogos</span>
      </button>
      <button
        @click="selectedCategory = 'featured'"
        class="px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition transform active:scale-95 flex items-center gap-1.5"
        :class="selectedCategory === 'featured' ? 'bg-[#FFC000] text-black shadow-lg shadow-yellow-500/20' : 'bg-[#1c1e24] text-gray-300 hover:text-white hover:bg-[#252831]'"
      >
        <span>⭐</span> <span>Destaques</span>
      </button>
      <button
        @click="selectedCategory = 'pgsoft'"
        class="px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition transform active:scale-95 flex items-center gap-1.5"
        :class="selectedCategory === 'pgsoft' ? 'bg-[#FFC000] text-black shadow-lg shadow-yellow-500/20' : 'bg-[#1c1e24] text-gray-300 hover:text-white hover:bg-[#252831]'"
      >
        <span>🐯</span> <span>PG Soft Slots</span>
      </button>
      <button
        @click="selectedCategory = 'pragmatic'"
        class="px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition transform active:scale-95 flex items-center gap-1.5"
        :class="selectedCategory === 'pragmatic' ? 'bg-[#FFC000] text-black shadow-lg shadow-yellow-500/20' : 'bg-[#1c1e24] text-gray-300 hover:text-white hover:bg-[#252831]'"
      >
        <span>⚡</span> <span>Pragmatic Play</span>
      </button>
      <button
        @click="selectedCategory = 'originais'"
        class="px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition transform active:scale-95 flex items-center gap-1.5"
        :class="selectedCategory === 'originais' ? 'bg-[#FFC000] text-black shadow-lg shadow-yellow-500/20' : 'bg-[#1c1e24] text-gray-300 hover:text-white hover:bg-[#252831]'"
      >
        <span>💣</span> <span>Originais GamesPix</span>
      </button>
    </div>

    <!-- Search and Provider Filter Row -->
    <div class="flex flex-col sm:flex-row items-center justify-between gap-3 bg-[#181a20] p-2.5 sm:p-3 rounded-2xl border border-[#262832]">
      <!-- Search Input -->
      <div class="relative w-full sm:w-80">
        <span class="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-sm">🔍</span>
        <input
          v-model="searchQuery"
          type="text"
          placeholder="Buscar jogo (ex: Tiger, Mines)..."
          class="w-full bg-[#121317] border border-[#2b2f3a] rounded-xl pl-9 pr-4 py-2 text-xs text-white focus:outline-none focus:border-[#FFC000] transition"
        />
      </div>

      <div class="flex items-center justify-between w-full sm:w-auto gap-2 text-xs text-gray-400 px-1">
        <span>Mostrando <strong class="text-white">{{ filteredGames.length }}</strong> jogos</span>
      </div>
    </div>

    <!-- Featured Section: Fortune & Populares -->
    <section v-if="selectedCategory === 'all' || selectedCategory === 'featured'">
      <div class="flex items-center justify-between mb-3 sm:mb-4">
        <div class="flex items-center gap-2">
          <span class="text-lg sm:text-xl">⭐</span>
          <h3 class="text-base sm:text-lg font-extrabold text-white">Jogos em Alta & Mais Jogados</h3>
        </div>
        <router-link to="/casino" class="text-xs font-bold text-[#FFC000] hover:underline flex items-center gap-1">
          <span>Ver Todos</span> <span>→</span>
        </router-link>
      </div>

      <div class="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2.5 sm:gap-3.5 md:gap-4">
        <GameCard
          v-for="game in featuredGames"
          :key="game.id"
          :game="game"
        />
      </div>
    </section>

    <!-- PG Soft Slots -->
    <section v-if="selectedCategory === 'all' || selectedCategory === 'pgsoft'">
      <div class="flex items-center justify-between mb-3 sm:mb-4">
        <div class="flex items-center gap-2">
          <span class="text-lg sm:text-xl">🐯</span>
          <h3 class="text-base sm:text-lg font-extrabold text-white">Slots PG Soft (Série Fortune)</h3>
        </div>
        <router-link to="/casino?provider=PGSOFT" class="text-xs font-bold text-[#FFC000] hover:underline flex items-center gap-1">
          <span>Ver Provedor</span> <span>→</span>
        </router-link>
      </div>

      <div class="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2.5 sm:gap-3.5 md:gap-4">
        <GameCard
          v-for="game in pgGames"
          :key="game.id"
          :game="game"
        />
      </div>
    </section>

    <!-- Pragmatic Play -->
    <section v-if="selectedCategory === 'all' || selectedCategory === 'pragmatic'">
      <div class="flex items-center justify-between mb-3 sm:mb-4">
        <div class="flex items-center gap-2">
          <span class="text-lg sm:text-xl">⚡</span>
          <h3 class="text-base sm:text-lg font-extrabold text-white">Pragmatic Play</h3>
        </div>
        <router-link to="/casino?provider=PRAGMATICGS" class="text-xs font-bold text-[#FFC000] hover:underline flex items-center gap-1">
          <span>Ver Provedor</span> <span>→</span>
        </router-link>
      </div>

      <div class="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2.5 sm:gap-3.5 md:gap-4">
        <GameCard
          v-for="game in pragmaticGames"
          :key="game.id"
          :game="game"
        />
      </div>
    </section>

    <!-- Originais GamesPix -->
    <section v-if="selectedCategory === 'all' || selectedCategory === 'originais'">
      <div class="flex items-center justify-between mb-4">
        <div class="flex items-center gap-2">
          <span class="text-xl">💣</span>
          <h3 class="text-lg font-extrabold text-white">Originais GamesPix (Mines, Crash & Roleta)</h3>
        </div>
        <router-link to="/casino?provider=ORIGINAIS" class="text-xs font-bold text-[#FFC000] hover:underline">
          Ver Provedor →
        </router-link>
      </div>

      <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4">
        <GameCard
          v-for="game in originaisGames"
          :key="game.id"
          :game="game"
        />
      </div>
    </section>

    <!-- Promo Banner Box -->
    <div class="rounded-2xl bg-gradient-to-r from-emerald-950 via-[#10291f] to-[#0c1e17] border border-emerald-500/20 p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl">
      <div class="space-y-2 text-center md:text-left">
        <span class="text-xs font-black uppercase tracking-wider text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full">
          PIX RÁPIDO & GARANTIDO
        </span>
        <h3 class="text-xl sm:text-2xl font-black text-white">
          Deposite e jogue sem enrolação!
        </h3>
        <p class="text-xs sm:text-sm text-gray-300 max-w-xl">
          Depósitos creditados na hora com QR Code PIX e saques enviados direto para a sua chave cadastrada.
        </p>
      </div>

      <button
        @click="auth.openDepositModal"
        class="px-6 py-3 bg-emerald-500 hover:bg-emerald-400 text-black font-black text-sm rounded-xl shadow-lg shadow-emerald-500/20 transition transform active:scale-95 whitespace-nowrap"
      >
        Depositar Agora
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue';
import AppCarousel from '../Components/AppCarousel.vue';
import GameCard from '../Components/GameCard.vue';
import { useAuthStore } from '../Stores/auth';

const auth = useAuthStore();
const selectedCategory = ref('all');
const searchQuery = ref('');

const pgSoftProvider = { id: 1, name: 'PG Soft', code: 'PGSOFT' };
const pragmaticProvider = { id: 2, name: 'Pragmatic Play', code: 'PRAGMATICGS' };
const originaisProvider = { id: 3, name: 'Originais GamesPix', code: 'ORIGINAIS' };

const allGames = [
  // PG Soft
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

  // Pragmatic Play
  { id: 11, provider_id: 2, game_name: 'Gates of Olympus', game_code: 'vs20olympgate', cover: '/storage/ProftGames/PRAGMATIC_PLAY_vs20olympgate.png', is_featured: 1, provider: pragmaticProvider },
  { id: 12, provider_id: 2, game_name: 'Sweet Bonanza', game_code: 'vs20fruitsw', cover: '/storage/ProftGames/PRAGMATIC_PLAY_vs20fruitsw.png', is_featured: 1, provider: pragmaticProvider },
  { id: 13, provider_id: 2, game_name: 'Sugar Rush', game_code: 'vs20sugarrush', cover: '/storage/ProftGames/PRAGMATIC_PLAY_vs20sugarrush.png', is_featured: 0, provider: pragmaticProvider },
  { id: 14, provider_id: 2, game_name: 'Big Bass Bonanza', game_code: 'vs10bbbonanza', cover: '/storage/ProftGames/PRAGMATIC_PLAY_vs10bbbonanza.png', is_featured: 0, provider: pragmaticProvider },
  { id: 15, provider_id: 2, game_name: 'The Dog House', game_code: 'vs20doghouse', cover: '/storage/ProftGames/PRAGMATIC_PLAY_vs20doghouse.png', is_featured: 0, provider: pragmaticProvider },
  { id: 16, provider_id: 2, game_name: 'Starlight Princess', game_code: 'vs20starlight', cover: '/storage/ProftGames/PRAGMATIC_PLAY_vs20starlight.png', is_featured: 0, provider: pragmaticProvider },

  // Originais
  { id: 17, provider_id: 3, game_name: 'Mines', game_code: 'mg-mines', cover: '/storage/ProftGames/ORIGINAIS_mg-mines.png', is_featured: 1, provider: originaisProvider },
  { id: 18, provider_id: 3, game_name: 'Crash', game_code: 'mg-crash', cover: '/storage/ProftGames/ORIGINAIS_mg-crash.png', is_featured: 1, provider: originaisProvider },
  { id: 19, provider_id: 3, game_name: 'Double', game_code: 'mg-double', cover: '/storage/ProftGames/ORIGINAIS_mg-double.png', is_featured: 0, provider: originaisProvider },
  { id: 20, provider_id: 3, game_name: 'Plinko', game_code: 'mg-plinko', cover: '/storage/ProftGames/ORIGINAIS_mg-plinko.png', is_featured: 0, provider: originaisProvider },
  { id: 21, provider_id: 3, game_name: 'Dice', game_code: 'mg-dice', cover: '/storage/ProftGames/ORIGINAIS_mg-dice.png', is_featured: 0, provider: originaisProvider },
  { id: 22, provider_id: 3, game_name: 'Roulette', game_code: 'mg-roulette', cover: '/storage/ProftGames/ORIGINAIS_mg-roulette.png', is_featured: 0, provider: originaisProvider },
];

const filteredGames = computed(() => {
  let list = allGames;
  if (searchQuery.value.trim()) {
    const q = searchQuery.value.toLowerCase().trim();
    list = list.filter((g) => g.game_name.toLowerCase().includes(q) || (g.game_code && g.game_code.toLowerCase().includes(q)));
  }
  return list;
});

const featuredGames = computed(() => filteredGames.value.filter((g) => g.is_featured === 1));
const pgGames = computed(() => filteredGames.value.filter((g) => g.provider_id === 1));
const pragmaticGames = computed(() => filteredGames.value.filter((g) => g.provider_id === 2));
const originaisGames = computed(() => filteredGames.value.filter((g) => g.provider_id === 3));
</script>
