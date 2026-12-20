<template>
  <div
    @click="playGame"
    class="group relative bg-[#1c1e24] hover:bg-[#252831] rounded-2xl overflow-hidden border border-[#2b2f3a] hover:border-[#FFC000]/60 transition duration-300 will-change-transform transform-gpu hover:-translate-y-1.5 shadow-md hover:shadow-xl hover:shadow-yellow-500/10 cursor-pointer flex flex-col"
  >
    <!-- Thumbnail Container -->
    <div class="relative aspect-square w-full overflow-hidden rounded-t-2xl bg-[#121317] transform-gpu isolate">
      <!-- Golden top accent -->
      <div class="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#FFC000]/70 to-transparent z-20"></div>
      <img
        :src="coverUrl"
        :alt="game.game_name"
        loading="lazy"
        decoding="async"
        class="w-full h-full object-cover transition-transform duration-500 will-change-transform group-hover:scale-105"
        @error="onImgError"
      />

      <!-- Provider Tag -->
      <div class="absolute top-2 left-2 z-10">
        <span class="px-2 py-0.5 text-[10px] font-black uppercase tracking-wider rounded-md bg-black/70 text-[#FFC000] backdrop-blur-sm border border-black/40">
          {{ providerName }}
        </span>
      </div>

      <!-- Featured Flame Tag -->
      <div v-if="game.is_featured" class="absolute top-2 right-2 z-10">
        <span class="px-2 py-0.5 text-[10px] font-black uppercase tracking-wider rounded-md bg-rose-600/90 text-white backdrop-blur-sm shadow flex items-center gap-1">
          TOP
        </span>
      </div>

      <!-- Hover Play Overlay -->
      <div class="absolute inset-0 bg-black/60 backdrop-blur-[2px] opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center p-3">
        <button
          class="w-12 h-12 rounded-full bg-[#FFC000] text-black flex items-center justify-center font-black text-xl shadow-lg shadow-yellow-500/30 transform scale-75 group-hover:scale-100 transition-all duration-300"
        >
          ▶
        </button>
      </div>
    </div>

    <!-- Details -->
    <div class="p-2 sm:p-3">
      <div class="truncate">
        <h4 class="text-xs sm:text-sm font-bold text-white group-hover:text-[#FFC000] truncate transition">
          {{ game.game_name }}
        </h4>
        <p class="text-[10px] sm:text-[11px] text-gray-400 truncate">
          {{ providerName }}
        </p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../Stores/auth';

const props = defineProps({
  game: {
    type: Object,
    required: true,
  },
});

const router = useRouter();
const auth = useAuthStore();

const providerName = computed(() => {
  if (props.game.provider && props.game.provider.name) {
    return props.game.provider.name;
  }
  return 'GAMESPIX';
});

const coverUrl = computed(() => {
  if (!props.game.cover) return '/assets/images/cassino.png';
  if (props.game.cover.startsWith('http') || props.game.cover.startsWith('/')) {
    return props.game.cover;
  }
  return `/storage/${props.game.cover}`;
});

function onImgError(e) {
  e.target.src = '/assets/images/cassino.png';
}

function playGame() {
  if (!auth.isAuthenticated) {
    auth.openAuthModal('register');
    return;
  }
  router.push(`/games/play/${props.game.id}/${props.game.game_code || 'game'}`);
}
</script>
