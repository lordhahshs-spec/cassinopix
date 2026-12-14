<template>
  <div class="relative overflow-hidden rounded-2xl bg-[#1a1c22] border border-[#262832]">
    <!-- Slider Wrapper -->
    <div
      class="flex transition-transform duration-500 ease-out"
      :style="{ transform: `translateX(-${currentIndex * 100}%)` }"
    >
      <div
        v-for="(banner, idx) in banners"
        :key="banner.id || idx"
        class="min-w-full relative h-44 xs:h-52 sm:h-64 md:h-72 lg:h-80 flex items-center justify-between p-4 xs:p-6 sm:p-10 overflow-hidden"
        :class="banner.bgClass"
      >
        <!-- Overlay decorative elements -->
        <div class="absolute inset-0 bg-gradient-to-r from-black/90 via-black/50 to-transparent z-10"></div>
        <div class="absolute right-0 top-0 bottom-0 w-2/3 opacity-30 sm:opacity-75 z-0 pointer-events-none flex items-center justify-end">
          <img
            v-if="banner.image"
            :src="banner.image"
            :alt="banner.title"
            class="h-full object-cover max-w-none transform translate-x-10"
            @error="handleImageError($event, banner)"
          />
        </div>

        <!-- Banner Content -->
        <div class="relative z-20 max-w-lg space-y-2 sm:space-y-3">
          <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full text-[10px] sm:text-xs font-black bg-[#FFC000] text-black uppercase tracking-wider">
            {{ banner.badge }}
          </span>
          <h2 class="text-xl xs:text-2xl sm:text-3xl md:text-4xl font-extrabold text-white leading-tight">
            {{ banner.title }}
          </h2>
          <p class="text-xs sm:text-sm text-gray-300 font-medium line-clamp-2 max-w-md">
            {{ banner.subtitle }}
          </p>
          <div class="pt-1.5 sm:pt-2 flex items-center gap-2 sm:gap-3">
            <button
              @click="handleBannerAction(banner)"
              class="px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl font-extrabold text-xs sm:text-sm bg-gradient-to-r from-[#FFC000] to-[#FFA000] text-black shadow-lg shadow-yellow-500/20 hover:brightness-110 transition transform active:scale-95"
            >
              {{ banner.buttonText }}
            </button>
            <router-link
              to="/promotions"
              class="px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-xl font-bold text-xs sm:text-sm text-gray-300 hover:text-white bg-white/10 hover:bg-white/15 transition backdrop-blur-sm"
            >
              Ver Detalhes
            </router-link>
          </div>
        </div>
      </div>
    </div>

    <!-- Navigation Dots -->
    <div class="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 bg-black/40 px-3 py-1.5 rounded-full backdrop-blur-sm">
      <button
        v-for="(_, index) in banners"
        :key="index"
        @click="currentIndex = index"
        class="w-2.5 h-2.5 rounded-full transition-all"
        :class="currentIndex === index ? 'w-6 bg-[#FFC000]' : 'bg-gray-500 hover:bg-gray-300'"
        :aria-label="'Slide ' + (index + 1)"
      ></button>
    </div>

    <!-- Arrow Controls -->
    <button
      @click="prev"
      class="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-black/60 hover:bg-black/90 text-white flex items-center justify-center transition backdrop-blur-sm"
      aria-label="Anterior"
    >
      ‹
    </button>
    <button
      @click="next"
      class="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-black/60 hover:bg-black/90 text-white flex items-center justify-center transition backdrop-blur-sm"
      aria-label="Próximo"
    >
      ›
    </button>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import { useAuthStore } from '../Stores/auth';

const auth = useAuthStore();
const currentIndex = ref(0);
let timer = null;

const banners = [
  {
    id: 1,
    title: 'BÔNUS DE 100% NO 1º DEPÓSITO',
    subtitle: 'Deposite via PIX e dobre seu saldo instantaneamente para jogar no Fortune Tiger!',
    badge: '⚡ DOBRE SEU SALDO',
    buttonText: 'Depositar Agora',
    action: 'deposit',
    image: '/assets/images/slide/banner-fortune-tiger.png',
    bgClass: 'bg-gradient-to-r from-[#20150b] via-[#2d1b09] to-[#3a2007]',
  },
  {
    id: 2,
    title: 'ROLETA DO PIX PREMIADA',
    subtitle: 'Gire diariamente e ganhe giros grátis, créditos na banca e prêmios em dinheiro.',
    badge: '🎁 GIROS DIÁRIOS',
    buttonText: 'Girar Roleta',
    action: 'promotions',
    image: '/assets/images/roda.png',
    bgClass: 'bg-gradient-to-r from-[#170e2b] via-[#221340] to-[#301659]',
  },
  {
    id: 3,
    title: 'PROGRAMA DE AFILIADOS VIP',
    subtitle: 'Convide seus amigos e receba até 50% de comissão diária diretamente no seu PIX.',
    badge: '💰 RENDA EXTRA',
    buttonText: 'Quero Ser Afiliado',
    action: 'affiliates',
    image: '/assets/images/indique.png',
    bgClass: 'bg-gradient-to-r from-[#0d2217] via-[#122e20] to-[#163f2c]',
  },
];

function next() {
  currentIndex.value = (currentIndex.value + 1) % banners.length;
}

function prev() {
  currentIndex.value = (currentIndex.value - 1 + banners.length) % banners.length;
}

function handleBannerAction(banner) {
  if (banner.action === 'deposit') {
    if (auth.isAuthenticated) {
      auth.openDepositModal();
    } else {
      auth.openAuthModal('register');
    }
  } else if (banner.action === 'promotions') {
    window.location.hash = '';
    window.location.pathname = '/promotions';
  } else if (banner.action === 'affiliates') {
    window.location.hash = '';
    window.location.pathname = '/affiliates';
  }
}

function handleImageError(event, banner) {
  event.target.style.display = 'none';
}

onMounted(() => {
  timer = setInterval(next, 5000);
});

onUnmounted(() => {
  if (timer) clearInterval(timer);
});
</script>
