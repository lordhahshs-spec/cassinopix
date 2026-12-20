<template>
  <div
    class="relative overflow-hidden rounded-2xl bg-[#1a1c22] border border-[#262832] cursor-pointer select-none"
    @click="handleDeposit"
  >
    <img
      src="/assets/images/slide/banner-fortune-tiger.png"
      alt="Bônus exclusivo de 100% no primeiro depósito"
      fetchpriority="high"
      decoding="async"
      class="block w-full h-auto"
      draggable="false"
      @error="handleImageError"
    />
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
