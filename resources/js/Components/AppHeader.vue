<template>
  <header class="sticky top-0 z-40 bg-[#141414] border-b border-[#22242a] px-4 py-3">
    <div class="max-w-7xl mx-auto flex items-center justify-between gap-4">
      <!-- Left side: Hamburger + Logo -->
      <div class="flex items-center gap-3">
        <button
          @click="$emit('toggle-sidebar')"
          class="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-[#1f2229] lg:hidden transition"
          aria-label="Abrir menu"
        >
          <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        <router-link to="/" class="flex items-center gap-2">
          <div class="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#FF9800] to-[#FFC000] flex items-center justify-center font-black text-black text-xl shadow-lg shadow-yellow-500/20">
            G
          </div>
          <span class="text-xl font-extrabold tracking-wider text-white hidden sm:inline-block">
            GAMES<span class="text-[#FFC000]">PIX</span>
          </span>
        </router-link>
      </div>

      <!-- Quick Nav Links (Desktop) -->
      <nav class="hidden md:flex items-center gap-1 bg-[#1a1c22] p-1 rounded-xl border border-[#262830]">
        <router-link
          to="/"
          class="px-4 py-1.5 rounded-lg text-sm font-semibold transition"
          :class="$route.path === '/' ? 'bg-[#FFC000] text-black shadow' : 'text-gray-300 hover:text-white'"
        >
          Início
        </router-link>
        <router-link
          to="/casino"
          class="px-4 py-1.5 rounded-lg text-sm font-semibold transition"
          :class="$route.path === '/casino' ? 'bg-[#FFC000] text-black shadow' : 'text-gray-300 hover:text-white'"
        >
          Cassino
        </router-link>
        <router-link
          to="/promotions"
          class="px-4 py-1.5 rounded-lg text-sm font-semibold transition flex items-center gap-1.5"
          :class="$route.path === '/promotions' ? 'bg-[#FFC000] text-black shadow' : 'text-gray-300 hover:text-white'"
        >
          <span>🔥</span> Promoções
        </router-link>
        <router-link
          to="/vip"
          class="px-4 py-1.5 rounded-lg text-sm font-semibold transition flex items-center gap-1.5"
          :class="$route.path === '/vip' ? 'bg-[#FFC000] text-black shadow' : 'text-gray-300 hover:text-white'"
        >
          <span>👑</span> VIP
        </router-link>
        <router-link
          to="/dash"
          class="px-3.5 py-1.5 rounded-lg text-sm font-semibold transition flex items-center gap-1.5"
          :class="$route.path === '/dash' ? 'bg-[#FFC000] text-black shadow' : 'text-gray-300 hover:text-white'"
          title="Painel Administrativo"
        >
          <span>⚙️</span> Admin
        </router-link>
        <router-link
          to="/callbacks"
          class="px-3.5 py-1.5 rounded-lg text-sm font-semibold transition flex items-center gap-1.5"
          :class="$route.path === '/callbacks' ? 'bg-[#FFC000] text-black shadow' : 'text-gray-300 hover:text-white'"
          title="Central de Callbacks & Webhooks"
        >
          <span>🔗</span> Callbacks
        </router-link>
      </nav>

      <!-- Right side: Auth / Balance Actions -->
      <div class="flex items-center gap-2.5">
        <template v-if="auth.isAuthenticated">
          <!-- Balance Pill -->
          <div class="bg-[#1c1e24] border border-[#2b2f3a] rounded-xl px-3 py-1.5 flex items-center gap-2">
            <span class="text-xs font-semibold text-gray-400">Saldo:</span>
            <span class="text-sm font-black text-emerald-400">
              R$ {{ Number(auth.balance).toFixed(2).replace('.', ',') }}
            </span>
          </div>

          <!-- Deposit Button -->
          <button
            @click="auth.openDepositModal"
            class="bg-gradient-to-r from-[#10b981] to-[#059669] hover:from-[#059669] hover:to-[#047857] text-white font-bold text-sm px-4 py-2 rounded-xl shadow-lg shadow-emerald-500/20 flex items-center gap-1.5 transition transform active:scale-95"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 4v16m8-8H4" />
            </svg>
            <span>Depositar</span>
          </button>

          <!-- User Menu / Logout -->
          <button
            @click="auth.logout"
            title="Sair"
            class="p-2 rounded-xl bg-[#1c1e24] hover:bg-rose-500/20 text-gray-400 hover:text-rose-400 border border-[#2b2f3a] transition"
          >
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
          </button>
        </template>

        <template v-else>
          <button
            @click="auth.openAuthModal('login')"
            class="px-4 py-2 rounded-xl text-sm font-bold text-gray-200 hover:text-white bg-[#1c1e24] hover:bg-[#252831] border border-[#2b2f3a] transition"
          >
            Entrar
          </button>

          <button
            @click="auth.openAuthModal('register')"
            class="px-4 py-2 rounded-xl text-sm font-extrabold text-black bg-[#FFC000] hover:bg-[#ffd033] shadow-lg shadow-yellow-500/20 transition transform active:scale-95 flex items-center gap-1"
          >
            <span>Cadastre-se</span>
          </button>
        </template>
      </div>
    </div>
  </header>
</template>

<script setup>
import { useAuthStore } from '../Stores/auth';

defineEmits(['toggle-sidebar']);
const auth = useAuthStore();
</script>
