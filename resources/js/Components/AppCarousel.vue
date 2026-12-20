<template>
  <div class="relative overflow-hidden rounded-2xl bg-[#1a1c22] border border-[#262832]">
    <div class="relative h-40 xs:h-48 sm:h-60 md:h-72 lg:h-80 flex items-center justify-between p-4 xs:p-6 sm:p-10 overflow-hidden bg-gradient-to-r from-[#20150b] via-[#2d1b09] to-[#3a2007]">
      <!-- Overlay decorative elements -->
      <div class="absolute inset-0 bg-gradient-to-r from-black/90 via-black/50 to-transparent z-10"></div>
      <div class="absolute right-0 top-0 bottom-0 w-2/3 opacity-40 sm:opacity-80 z-0 pointer-events-none flex items-center justify-end">
        <img
          src="/assets/images/slide/banner-fortune-tiger.png"
          alt="Fortune Tiger"
          fetchpriority="high"
          decoding="async"
          class="h-full w-auto max-w-none object-contain object-right sm:translate-x-6 select-none pointer-events-none"
          draggable="false"
          @error="handleImageError"
        />
      </div>

      <!-- Banner Content -->
      <div class="relative z-20 max-w-lg space-y-2 sm:space-y-3">
        <span class="inline-flex items-center px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full text-[10px] sm:text-[11px] font-black bg-[#FFC000] text-black uppercase tracking-widest">
          DOBRE SEU SALDO
        </span>
        <h2 class="text-xl xs:text-2xl sm:text-3xl md:text-4xl font-extrabold text-white leading-[1.12] tracking-tight">
          BÔNUS DE <span class="text-[#FFC000]">100%</span>
          <span class="block">NO 1º DEPÓSITO</span>
        </h2>
        <p class="text-xs sm:text-sm text-gray-300 font-medium line-clamp-2 max-w-md">
          Deposite via PIX e dobre seu saldo instantaneamente para jogar no Fortune Tiger!
        </p>
        <div class="pt-1.5 sm:pt-2 flex items-center gap-2 sm:gap-3">
          <button
            @click="handleDeposit"
            class="px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl font-extrabold text-xs sm:text-sm bg-gradient-to-r from-[#FFC000] to-[#FFA000] text-black shadow-lg shadow-yellow-500/20 hover:brightness-110 transition transform active:scale-95"
          >
            Depositar Agora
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
</template>

<script setup>
import { useAuthStore } from '../Stores/auth';

const auth = useAuthStore();

function handleDeposit() {
  if (auth.isAuthenticated) {
    auth.openDepositModal();
  } else {
    auth.openAuthModal('register');
  }
}

function handleImageError(event) {
  event.target.style.display = 'none';
}
</script>
