<template>
  <div class="space-y-4 sm:space-y-5 lg:space-y-6">
    <!-- Hero Carrossel -->
    <AppCarousel />

    <!-- Search Row -->
    <div class="flex flex-col sm:flex-row items-center justify-between gap-2.5 bg-[#181a20] p-2.5 sm:p-3 rounded-2xl border border-[#262832]">
      <!-- Search Input -->
      <div class="relative w-full sm:w-80">
        <svg class="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z" />
        </svg>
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

    <!-- Categorias Circulares -->
    <div class="flex items-start gap-3 sm:gap-4 overflow-x-auto pb-1 scrollbar-none -mx-1 px-1">
      <button
        @click="selectedCategory = 'all'"
        class="flex flex-col items-center gap-1.5 flex-shrink-0 group"
      >
        <span
          class="w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center border transition transform active:scale-95"
          :class="selectedCategory === 'all' ? 'bg-[#FFC000] text-black border-[#FFC000] shadow-lg shadow-yellow-500/25' : 'bg-[#1c1e24] text-gray-300 border-[#2b2f3a] hover:border-[#FFC000]/50 hover:text-white'"
        >
          <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" />
          </svg>
        </span>
        <span class="text-[11px] sm:text-xs font-bold whitespace-nowrap transition" :class="selectedCategory === 'all' ? 'text-[#FFC000]' : 'text-gray-400 group-hover:text-white'">
          Todos
        </span>
      </button>

      <button
        @click="selectedCategory = 'featured'"
        class="flex flex-col items-center gap-1.5 flex-shrink-0 group"
      >
        <span
          class="w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center border transition transform active:scale-95"
          :class="selectedCategory === 'featured' ? 'bg-[#FFC000] text-black border-[#FFC000] shadow-lg shadow-yellow-500/25' : 'bg-[#1c1e24] text-gray-300 border-[#2b2f3a] hover:border-[#FFC000]/50 hover:text-white'"
        >
          <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3l2.5 5.5L20 9.5l-4 4 1 6-5-3-5 3 1-6-4-4 5.5-1z" />
          </svg>
        </span>
        <span class="text-[11px] sm:text-xs font-bold whitespace-nowrap transition" :class="selectedCategory === 'featured' ? 'text-[#FFC000]' : 'text-gray-400 group-hover:text-white'">
          Destaques
        </span>
      </button>

      <button
        @click="selectedCategory = 'pgsoft'"
        class="flex flex-col items-center gap-1.5 flex-shrink-0 group"
      >
        <span
          class="w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center border transition transform active:scale-95"
          :class="selectedCategory === 'pgsoft' ? 'bg-[#FFC000] text-black border-[#FFC000] shadow-lg shadow-yellow-500/25' : 'bg-[#1c1e24] text-gray-300 border-[#2b2f3a] hover:border-[#FFC000]/50 hover:text-white'"
        >
          <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 6h10a5 5 0 015 5v2a4 4 0 01-7 3l-1-1H10l-1 1a4 4 0 01-7-3v-2a5 5 0 015-5zM8 12h4M10 10v4M15.5 11h.01M17.5 13h.01" />
          </svg>
        </span>
        <span class="text-[11px] sm:text-xs font-bold whitespace-nowrap transition" :class="selectedCategory === 'pgsoft' ? 'text-[#FFC000]' : 'text-gray-400 group-hover:text-white'">
          PG Soft
        </span>
      </button>

      <button
        @click="selectedCategory = 'pragmatic'"
        class="flex flex-col items-center gap-1.5 flex-shrink-0 group"
      >
        <span
          class="w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center border transition transform active:scale-95"
          :class="selectedCategory === 'pragmatic' ? 'bg-[#FFC000] text-black border-[#FFC000] shadow-lg shadow-yellow-500/25' : 'bg-[#1c1e24] text-gray-300 border-[#2b2f3a] hover:border-[#FFC000]/50 hover:text-white'"
        >
          <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 2L4 14h7l-1 8 9-12h-7z" />
          </svg>
        </span>
        <span class="text-[11px] sm:text-xs font-bold whitespace-nowrap transition" :class="selectedCategory === 'pragmatic' ? 'text-[#FFC000]' : 'text-gray-400 group-hover:text-white'">
          Pragmatic
        </span>
      </button>
    </div>

    <!-- Featured Section: Fortune & Populares -->
    <section v-if="selectedCategory === 'all' || selectedCategory === 'featured'">
      <div class="flex items-center justify-between mb-2 sm:mb-3">
        <div class="flex items-center gap-2">
          <h3 class="text-base sm:text-lg font-extrabold uppercase tracking-wide text-[#FFE49B]">Jogos em Alta & Mais Jogados</h3>
        </div>
        <router-link to="/casino" class="text-xs font-bold text-[#FFC000] hover:underline flex items-center gap-1">
          <span>Ver Todos</span> <span>→</span>
        </router-link>
      </div>

      <div class="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2.5 sm:gap-3 md:gap-3.5">
        <GameCard
          v-for="game in featuredGames"
          :key="game.id"
          :game="game"
        />
      </div>
    </section>

    <!-- PG Soft Slots -->
    <section v-if="selectedCategory === 'all' || selectedCategory === 'pgsoft'">
      <div class="flex items-center justify-between mb-2 sm:mb-3">
        <div class="flex items-center gap-2">
          <h3 class="text-base sm:text-lg font-extrabold uppercase tracking-wide text-[#FFE49B]">Slots PG Soft (Série Fortune)</h3>
        </div>
        <router-link to="/casino?provider=PGSOFT" class="text-xs font-bold text-[#FFC000] hover:underline flex items-center gap-1">
          <span>Ver Provedor</span> <span>→</span>
        </router-link>
      </div>

      <div class="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2.5 sm:gap-3 md:gap-3.5">
        <GameCard
          v-for="game in pgGames"
          :key="game.id"
          :game="game"
        />
      </div>
    </section>

    <!-- Pragmatic Play -->
    <section v-if="selectedCategory === 'all' || selectedCategory === 'pragmatic'">
      <div class="flex items-center justify-between mb-2 sm:mb-3">
        <div class="flex items-center gap-2">
          <h3 class="text-base sm:text-lg font-extrabold uppercase tracking-wide text-[#FFE49B]">Pragmatic Play</h3>
        </div>
        <router-link to="/casino?provider=PRAGMATICGS" class="text-xs font-bold text-[#FFC000] hover:underline flex items-center gap-1">
          <span>Ver Provedor</span> <span>→</span>
        </router-link>
      </div>

      <div class="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2.5 sm:gap-3 md:gap-3.5">
        <GameCard
          v-for="game in pragmaticGames"
          :key="game.id"
          :game="game"
        />
      </div>
    </section>

    <!-- Promo Banner Box -->
    <div class="rounded-2xl bg-gradient-to-r from-emerald-950 via-[#10291f] to-[#0c1e17] border border-emerald-500/20 p-5 sm:p-7 flex flex-col md:flex-row items-center justify-between gap-4 sm:gap-6 shadow-xl">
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
</script>
