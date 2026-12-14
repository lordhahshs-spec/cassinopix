<template>
  <div>
    <!-- Backdrop for mobile -->
    <div
      v-if="isOpen"
      @click="$emit('close')"
      class="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
    ></div>

    <!-- Sidebar Aside -->
    <aside
      class="fixed top-0 bottom-0 left-0 z-50 w-64 bg-[#141414] border-r border-[#22242a] flex flex-col transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:z-30"
      :class="isOpen ? 'translate-x-0' : '-translate-x-full'"
    >
      <!-- Mobile Close header -->
      <div class="p-4 flex items-center justify-between border-b border-[#22242a] lg:hidden">
        <div class="flex items-center gap-2">
          <div class="w-8 h-8 rounded-lg bg-[#FFC000] flex items-center justify-center font-black text-black">G</div>
          <span class="font-bold text-white tracking-wider">GAMESPIX</span>
        </div>
        <button @click="$emit('close')" class="p-1.5 rounded-lg text-gray-400 hover:text-white bg-[#1c1e24]">
          ✕
        </button>
      </div>

      <!-- Navigation Menu -->
      <div class="flex-1 overflow-y-auto p-4 space-y-6">
        <!-- Main Links -->
        <div class="space-y-1">
          <p class="text-[11px] font-bold text-gray-400 uppercase tracking-wider px-3 mb-2">Navegação Principal</p>

          <router-link
            to="/"
            @click="$emit('close')"
            class="flex items-center gap-3 px-3 py-2.5 rounded-xl font-semibold text-sm transition"
            :class="$route.path === '/' ? 'bg-[#FFC000] text-black font-bold' : 'text-gray-300 hover:text-white hover:bg-[#1a1c22]'"
          >
            <span class="text-lg">🏠</span>
            <span>Início</span>
          </router-link>

          <router-link
            to="/casino"
            @click="$emit('close')"
            class="flex items-center gap-3 px-3 py-2.5 rounded-xl font-semibold text-sm transition"
            :class="$route.path === '/casino' ? 'bg-[#FFC000] text-black font-bold' : 'text-gray-300 hover:text-white hover:bg-[#1a1c22]'"
          >
            <span class="text-lg">🎰</span>
            <span>Todos os Jogos</span>
          </router-link>

          <router-link
            to="/promotions"
            @click="$emit('close')"
            class="flex items-center gap-3 px-3 py-2.5 rounded-xl font-semibold text-sm transition"
            :class="$route.path === '/promotions' ? 'bg-[#FFC000] text-black font-bold' : 'text-gray-300 hover:text-white hover:bg-[#1a1c22]'"
          >
            <span class="text-lg">🎁</span>
            <span>Roleta e Bônus</span>
          </router-link>

          <router-link
            to="/vip"
            @click="$emit('close')"
            class="flex items-center gap-3 px-3 py-2.5 rounded-xl font-semibold text-sm transition"
            :class="$route.path === '/vip' ? 'bg-[#FFC000] text-black font-bold' : 'text-gray-300 hover:text-white hover:bg-[#1a1c22]'"
          >
            <span class="text-lg">👑</span>
            <span>Clube VIP</span>
          </router-link>

          <router-link
            to="/affiliates"
            @click="$emit('close')"
            class="flex items-center gap-3 px-3 py-2.5 rounded-xl font-semibold text-sm transition"
            :class="$route.path === '/affiliates' ? 'bg-[#FFC000] text-black font-bold' : 'text-gray-300 hover:text-white hover:bg-[#1a1c22]'"
          >
            <span class="text-lg">🤝</span>
            <span>Indique e Ganhe</span>
          </router-link>

          <router-link
            to="/dash"
            @click="$emit('close')"
            class="flex items-center gap-3 px-3 py-2.5 rounded-xl font-semibold text-sm transition"
            :class="$route.path === '/dash' ? 'bg-[#FFC000] text-black font-bold' : 'text-gray-300 hover:text-white hover:bg-[#1a1c22]'"
          >
            <span class="text-lg">⚙️</span>
            <span>Painel Admin (/dash)</span>
          </router-link>

          <router-link
            to="/callbacks"
            @click="$emit('close')"
            class="flex items-center gap-3 px-3 py-2.5 rounded-xl font-semibold text-sm transition"
            :class="$route.path === '/callbacks' ? 'bg-[#FFC000] text-black font-bold' : 'text-gray-300 hover:text-white hover:bg-[#1a1c22]'"
          >
            <span class="text-lg">🔗</span>
            <span>Callbacks & Webhooks</span>
          </router-link>
        </div>

        <!-- Providers List -->
        <div class="space-y-1">
          <p class="text-[11px] font-bold text-gray-400 uppercase tracking-wider px-3 mb-2">Provedores</p>

          <router-link
            to="/casino?provider=PGSOFT"
            @click="$emit('close')"
            class="flex items-center justify-between px-3 py-2 rounded-xl text-sm font-medium text-gray-400 hover:text-white hover:bg-[#1a1c22] transition"
          >
            <span class="flex items-center gap-2"><span>🐯</span> PG Soft</span>
            <span class="text-xs bg-[#1f2229] px-2 py-0.5 rounded-md text-[#FFC000]">10</span>
          </router-link>

          <router-link
            to="/casino?provider=PRAGMATICGS"
            @click="$emit('close')"
            class="flex items-center justify-between px-3 py-2 rounded-xl text-sm font-medium text-gray-400 hover:text-white hover:bg-[#1a1c22] transition"
          >
            <span class="flex items-center gap-2"><span>⚡</span> Pragmatic Play</span>
            <span class="text-xs bg-[#1f2229] px-2 py-0.5 rounded-md text-[#FFC000]">6</span>
          </router-link>

          <router-link
            to="/casino?provider=ORIGINAIS"
            @click="$emit('close')"
            class="flex items-center justify-between px-3 py-2 rounded-xl text-sm font-medium text-gray-400 hover:text-white hover:bg-[#1a1c22] transition"
          >
            <span class="flex items-center gap-2"><span>💣</span> Originais GamesPix</span>
            <span class="text-xs bg-[#1f2229] px-2 py-0.5 rounded-md text-[#FFC000]">6</span>
          </router-link>
        </div>

        <!-- PIX Deposit Promo Card -->
        <div class="p-3.5 rounded-2xl bg-gradient-to-br from-[#1e231d] to-[#141b16] border border-emerald-500/20 text-center">
          <div class="w-10 h-10 mx-auto mb-2 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400 font-bold">
            ⚡
          </div>
          <h4 class="text-xs font-bold text-white mb-1">Depósitos via PIX</h4>
          <p class="text-[11px] text-gray-400 mb-3">Saques imediatos 24 horas por dia na sua conta.</p>
          <button
            @click="onDepositClick"
            class="w-full py-2 bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold text-xs rounded-xl shadow transition"
          >
            Depositar Agora
          </button>
        </div>
      </div>

      <!-- Footer Info -->
      <div class="p-4 border-t border-[#22242a] text-xs text-gray-400 flex items-center justify-between">
        <span>© 2025 GamesPix</span>
        <span class="text-emerald-500 flex items-center gap-1">
          <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span> Sistema Online
        </span>
      </div>
    </aside>
  </div>
</template>

<script setup>
import { useAuthStore } from '../Stores/auth';

const props = defineProps({
  isOpen: Boolean,
});

const emit = defineEmits(['close']);
const auth = useAuthStore();

function onDepositClick() {
  emit('close');
  if (auth.isAuthenticated) {
    auth.openDepositModal();
  } else {
    auth.openAuthModal('register');
  }
}
</script>
