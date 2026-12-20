<template>
  <header class="sticky top-0 z-40 bg-[#0a0a0c]/70 backdrop-blur-md border-b border-[#FFC000]/15 py-2.5 sm:py-3 transition-all">
    <div class="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-4">
      <!-- Left side: Logo -->
      <div class="flex items-center gap-2 sm:gap-3 flex-shrink-0">
        <router-link to="/" class="flex items-center gap-2 group">
          <img
            src="/assets/images/logo.png"
            alt="PlayCassino"
            class="h-8 sm:h-10 w-auto object-contain group-hover:scale-105 transition-transform"
          />
        </router-link>
      </div>

      <!-- Right side: Auth / Balance Actions -->
      <div class="flex items-center gap-1.5 sm:gap-2.5">
        <template v-if="auth.isAuthenticated">
          <!-- Bônus diário (acesso manual ao popup) -->
          <button
            v-if="auth.session?.access_token !== 'supreme-token'"
            type="button"
            @click="dailyBonus.openManual()"
            title="Bônus diário"
            aria-label="Bônus diário"
            class="relative p-1.5 sm:p-2 rounded-xl bg-[#1c1e24] hover:bg-[#252831] text-[#FFC000] border border-[#2b2f3a] hover:border-[#FFC000]/50 transition"
          >
            <svg class="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 12v9H4v-9M2 7h20v5H2zM12 22V7M12 7H7.5a2.5 2.5 0 010-5C11 2 12 7 12 7zm0 0h4.5a2.5 2.5 0 000-5C13 2 12 7 12 7z" />
            </svg>
            <span
              v-if="dailyBonus.canClaim"
              class="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#FFC000] shadow shadow-yellow-500/60 animate-pulse"
            ></span>
          </button>

          <!-- Balance Pill -->
          <div class="bg-[#1c1e24] border border-[#2b2f3a] rounded-xl px-2.5 sm:px-3 py-1 sm:py-1.5 flex items-center gap-1.5 sm:gap-2">
            <span class="text-[10px] sm:text-xs font-semibold text-gray-400 hidden xs:inline">Saldo:</span>
            <span class="text-xs sm:text-sm font-black text-[#FFC000] whitespace-nowrap">
              R$ {{ Number(auth.balance).toFixed(2).replace('.', ',') }}
            </span>
          </div>

          <!-- Deposit Button -->
          <button
            @click="auth.openDepositModal"
            class="bg-gradient-to-r from-[#FFC000] to-[#FFA000] hover:from-[#FFD033] hover:to-[#FFB020] text-black font-bold text-xs sm:text-sm px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-xl shadow-lg shadow-yellow-500/20 flex items-center gap-1 sm:gap-1.5 transition transform active:scale-95"
          >
            <svg class="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 4v16m8-8H4" />
            </svg>
            <span>Depositar</span>
          </button>

          <!-- User Menu / Logout -->
          <button
            @click="auth.logout"
            title="Sair"
            class="p-1.5 sm:p-2 rounded-xl bg-[#1c1e24] hover:bg-rose-500/20 text-gray-400 hover:text-rose-400 border border-[#2b2f3a] transition"
          >
            <svg class="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
          </button>
        </template>

        <template v-else>
          <button
            @click="auth.openAuthModal('login')"
            class="px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-bold text-gray-200 hover:text-white bg-[#1c1e24] hover:bg-[#252831] border border-[#2b2f3a] transition"
          >
            Entrar
          </button>

          <button
            @click="auth.openAuthModal('register')"
            class="px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-extrabold text-black bg-[#FFC000] hover:bg-[#ffd033] shadow-lg shadow-yellow-500/20 transition transform active:scale-95 flex items-center gap-1"
          >
            <span>Cadastre-se</span>
          </button>
        </template>
      </div>
    </div>
    <!-- Golden accent divider -->
    <div class="pointer-events-none absolute -bottom-px left-1/2 -translate-x-1/2 h-px w-[72%] max-w-3xl bg-gradient-to-r from-transparent via-[#FFC000]/60 to-transparent"></div>
  </header>
</template>

<script setup>
import { useAuthStore } from '../Stores/auth';
import { useDailyBonusStore } from '../Stores/dailyBonus';

defineEmits(['toggle-sidebar']);
const auth = useAuthStore();
const dailyBonus = useDailyBonusStore();
</script>
