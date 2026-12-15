<template>
  <div class="min-h-screen bg-[#0d0e12] text-gray-200 font-sans flex flex-col selection:bg-[#FFC000] selection:text-black">
    <!-- Admin Top Bar -->
    <header class="bg-[#14161d] border-b border-[#222530] px-4 py-3 sticky top-0 z-30">
      <div class="max-w-7xl mx-auto flex items-center justify-between gap-4">
        <!-- Logo / Title -->
        <div class="flex items-center gap-3">
          <router-link to="/dash" class="flex items-center gap-2">
            <div class="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-500 to-[#FFC000] flex items-center justify-center font-black text-black text-xl shadow">
              ⚙️
            </div>
            <div>
              <h1 class="text-base font-black text-white leading-tight">Painel Admin</h1>
              <p class="text-[10px] text-gray-400">Gerenciamento da Plataforma</p>
            </div>
          </router-link>
        </div>

        <!-- Navigation Tabs inside /dash -->
        <nav class="flex items-center gap-1 bg-[#1a1d26] p-1 rounded-xl border border-[#2b3040]">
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
            ⚙️ Configurações
          </router-link>
        </nav>

        <!-- Exit back to Casino -->
        <router-link
          to="/"
          class="px-3 py-1.5 rounded-xl text-xs font-bold text-gray-300 hover:text-white bg-[#1a1d26] hover:bg-[#252a38] border border-[#2b3040] transition flex items-center gap-1.5"
        >
          <span>←</span> Ir para o Site
        </router-link>
      </div>
    </header>

    <!-- Admin Content View -->
    <main class="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
      <router-view />
    </main>

    <!-- Footer -->
    <footer class="bg-[#101217] border-t border-[#1d202b] py-4 text-center text-xs text-gray-500">
      Painel Administrativo Independente • Rotas isoladas em <code class="text-amber-400">/dash/*</code>
    </footer>
  </div>
</template>

<script setup>
</script>
