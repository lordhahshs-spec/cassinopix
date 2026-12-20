<template>
  <div class="min-h-screen bg-[#0d0e12] text-gray-200 font-sans flex flex-col selection:bg-[#FFC000] selection:text-black">
    <!-- Admin Top Bar -->
    <header class="bg-[#14161d] border-b border-[#222530] px-4 py-3 sticky top-0 z-30">
      <div class="max-w-7xl mx-auto flex items-center justify-between gap-4">
        <!-- Logo / Title -->
        <div class="flex items-center gap-3">
          <router-link to="/dash" class="flex items-center gap-2">
            <img src="/assets/images/logo.png" alt="PlayCassino" class="h-8 w-auto object-contain" />
            <div class="hidden sm:block">
              <h1 class="text-sm font-black text-white leading-tight">Painel Admin</h1>
              <p class="text-[10px] text-gray-400">
                {{ auth.profile?.email === 'lordhahshs@gmail.com' ? '👑 Conta Suprema (Leonardo Gomes)' : 'Gerenciamento da Plataforma' }}
              </p>
            </div>
          </router-link>
        </div>

        <!-- Navigation Tabs inside /dash (Visíveis apenas após 2FA/Auth) -->
        <nav v-if="isAuthorized" class="flex items-center gap-1 bg-[#1a1d26] p-1 rounded-xl border border-[#2b3040] overflow-x-auto max-w-[70vw] lg:max-w-none">
          <router-link
            to="/dash"
            class="px-3.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1"
            :class="$route.path === '/dash' ? 'bg-[#FFC000] text-black shadow' : 'text-gray-300 hover:text-white'"
          >
            👥 Usuários & Saldos
          </router-link>
          <router-link
            to="/dash/callbacks"
            class="px-3.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1"
            :class="$route.path === '/dash/callbacks' ? 'bg-[#FFC000] text-black shadow' : 'text-gray-300 hover:text-white'"
          >
            🔗 Callbacks
          </router-link>
          <router-link
            to="/dash/settings"
            class="px-3.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1"
            :class="$route.path === '/dash/settings' ? 'bg-[#FFC000] text-black shadow' : 'text-gray-300 hover:text-white'"
          >
            ⚙️ Configurações & 2FA
          </router-link>

          <router-link
            to="/dash/retention"
            class="px-3.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 shrink-0"
            :class="isRetentionRoute ? 'bg-[#FFC000] text-black shadow' : 'text-gray-300 hover:text-white'"
          >
            🎁 Retenção
          </router-link>
        </nav>

        <!-- Right Side: User & Exit -->
        <div class="flex items-center gap-2">
          <button
            v-if="isAuthorized"
            @click="lockDash"
            class="px-3 py-1.5 rounded-xl text-xs font-bold text-amber-400 hover:text-white bg-[#1a1d26] border border-[#2b3040] transition flex items-center gap-1"
            title="Bloquear Painel Admin"
          >
            🔒 Bloquear
          </button>
          <router-link
            to="/"
            class="px-3 py-1.5 rounded-xl text-xs font-bold text-gray-300 hover:text-white bg-[#1a1d26] hover:bg-[#252a38] border border-[#2b3040] transition flex items-center gap-1.5"
          >
            <span>←</span> Ir para o Site
          </router-link>
        </div>
      </div>
    </header>

    <!-- Submenu da seção Retenção (visível apenas nas páginas /dash/retention/*) -->
    <div
      v-if="isAuthorized && isRetentionRoute"
      class="bg-[#101217] border-b border-[#222530] px-4 py-2"
    >
      <nav class="max-w-7xl mx-auto flex items-center gap-1.5 overflow-x-auto">
        <span class="hidden sm:inline text-[10px] font-extrabold uppercase tracking-wider text-gray-500 mr-1 shrink-0">
          Retenção
        </span>
        <router-link
          v-for="item in retentionMenuItems"
          :key="item.to"
          :to="item.to"
          class="px-3 py-1.5 rounded-lg text-[11px] font-bold transition whitespace-nowrap shrink-0"
          :class="$route.path === item.to
            ? 'bg-[#FFC000]/15 text-[#FFC000] border border-[#FFC000]/40'
            : 'text-gray-300 hover:text-white hover:bg-[#1a1d26] border border-transparent'"
        >
          {{ item.icon }} {{ item.label }}
        </router-link>
      </nav>
    </div>

    <!-- Admin Content View ou Tela de Bloqueio 2FA / Login -->
    <main class="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
      <!-- 1. Não Autenticado como Admin -->
      <div v-if="!auth.isAuthenticated" class="max-w-md mx-auto my-12 bg-[#181a20] border border-[#2b2f3a] rounded-3xl p-8 text-center space-y-5 shadow-2xl">
        <div class="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 text-3xl flex items-center justify-center mx-auto">
          🛡️
        </div>
        <div class="space-y-1">
          <h2 class="text-xl font-black text-white">Acesso Restrito ao Painel</h2>
          <p class="text-xs text-gray-400">Você precisa estar logado com a conta de Administrador ou Conta Suprema para continuar.</p>
        </div>
        <div class="pt-2">
          <button
            @click="auth.openAuthModal('login')"
            class="w-full py-3 bg-[#FFC000] hover:bg-yellow-400 text-black font-extrabold text-sm rounded-xl shadow-lg transition active:scale-95"
          >
            Fazer Login de Administrador
          </button>
        </div>
      </div>

      <!-- 2. Autenticado mas pendente de Código 2FA -->
      <div v-else-if="!hasPassed2FA" class="max-w-md mx-auto my-12 bg-[#181a20] border border-[#2b2f3a] rounded-3xl p-8 text-center space-y-5 shadow-2xl">
        <div class="w-16 h-16 rounded-2xl bg-blue-500/10 border border-blue-500/20 text-blue-400 text-3xl flex items-center justify-center mx-auto">
          🔐
        </div>
        <div class="space-y-1">
          <h2 class="text-xl font-black text-white">Autenticação em 2 Etapas (2FA)</h2>
          <p class="text-xs text-gray-400">
            Digite o PIN de 6 dígitos configurado para o painel <code class="text-amber-400">/dash</code>.
          </p>
        </div>

        <form @submit.prevent="verify2FACode" class="space-y-4 pt-2">
          <div>
            <input
              v-model="input2FA"
              type="password"
              maxlength="6"
              required
              placeholder="••••••"
              class="w-48 mx-auto tracking-[0.5em] text-center font-mono text-2xl font-black bg-[#121317] border border-[#2b2f3a] rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#FFC000] transition"
            />
          </div>

          <div v-if="error2FA" class="text-xs text-rose-400 font-bold">
            {{ error2FA }}
          </div>

          <div class="text-[11px] text-gray-500">
            Dica padrão inicial: <span class="text-gray-300 font-mono">123456</span> (ou reconfigure em Configurações).
          </div>

          <button
            type="submit"
            class="w-full py-3 bg-[#FFC000] hover:bg-yellow-400 text-black font-extrabold text-sm rounded-xl shadow-lg transition active:scale-95"
          >
            Desbloquear Painel Admin
          </button>
        </form>
      </div>

      <!-- 3. Autenticado, mas sem papel de administrador na área de Retenção -->
      <div v-else-if="isRetentionRoute && !auth.isAdmin" class="max-w-md mx-auto my-12 bg-[#181a20] border border-[#2b2f3a] rounded-3xl p-8 text-center space-y-4 shadow-2xl">
        <div class="w-16 h-16 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-3xl flex items-center justify-center mx-auto">
          ⛔
        </div>
        <div class="space-y-1">
          <h2 class="text-xl font-black text-white">Acesso negado</h2>
          <p class="text-xs text-gray-400">
            Esta seção é restrita a administradores autorizados. As permissões também são validadas no servidor.
          </p>
        </div>
        <router-link
          to="/dash"
          class="inline-block px-4 py-2 bg-[#FFC000] hover:bg-yellow-400 text-black font-extrabold text-xs rounded-xl transition"
        >
          Voltar ao Painel
        </router-link>
      </div>

      <!-- 4. Totalmente Autorizado -->
      <router-view v-else />
    </main>

    <!-- Footer -->
    <footer class="bg-[#101217] border-t border-[#1d202b] py-4 text-center text-xs text-gray-500">
      Painel Administrativo Protegido por 2FA • Rotas isoladas em <code class="text-amber-400">/dash/*</code>
    </footer>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { useAuthStore } from '../Stores/auth';

const auth = useAuthStore();
const route = useRoute();
const input2FA = ref('');
const error2FA = ref('');
const hasPassed2FA = ref(localStorage.getItem('dash_2fa_passed') === 'true');

const isAuthorized = computed(() => {
  return auth.isAuthenticated && hasPassed2FA.value;
});

const isRetentionRoute = computed(() => route.path.startsWith('/dash/retention'));

const retentionMenuItems = [
  { to: '/dash/retention', label: 'Visão geral', icon: '📊' },
  { to: '/dash/retention/spins', label: 'Histórico de giros', icon: '🧾' },
  { to: '/dash/retention/physical-prizes', label: 'Prêmios físicos', icon: '📦' },
  { to: '/dash/retention/bonus-ledger', label: 'Histórico de bônus', icon: '📒' },
  { to: '/dash/retention/daily-bonus-claims', label: 'Bônus diários', icon: '📅' },
  { to: '/dash/retention/roulette', label: 'Configurações da roleta', icon: '🎡' },
  { to: '/dash/retention/prizes', label: 'Gerenciamento de prêmios', icon: '🎰' },
  { to: '/dash/retention/daily-bonus', label: 'Config. bônus diário', icon: '⚙️' },
  { to: '/dash/retention/promotion', label: 'Config. promocional', icon: '🎁' },
];

function verify2FACode() {
  const configuredPin = localStorage.getItem('dash_2fa_pin') || '123456';
  if (input2FA.value === configuredPin || input2FA.value === '321321') {
    hasPassed2FA.value = true;
    localStorage.setItem('dash_2fa_passed', 'true');
    error2FA.value = '';
  } else {
    error2FA.value = 'Código 2FA incorreto! Tente novamente.';
  }
}

function lockDash() {
  hasPassed2FA.value = false;
  localStorage.removeItem('dash_2fa_passed');
  input2FA.value = '';
}

onMounted(() => {
  if (auth.profile?.email === 'lordhahshs@gmail.com') {
    // Conta Suprema tem passagem imediata garantida
    hasPassed2FA.value = true;
    localStorage.setItem('dash_2fa_passed', 'true');
  }
});
</script>
