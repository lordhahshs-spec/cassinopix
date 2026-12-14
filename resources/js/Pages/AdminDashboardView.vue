<template>
  <div class="max-w-6xl mx-auto space-y-6">
    <!-- Header -->
    <div class="bg-[#181a20] p-6 rounded-2xl border border-[#262832] flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
      <div class="flex items-center gap-3">
        <div class="w-12 h-12 rounded-xl bg-gradient-to-tr from-[#3b82f6] to-[#6366f1] flex items-center justify-center text-white text-2xl font-bold shadow-lg">
          ⚙️
        </div>
        <div>
          <h2 class="text-2xl font-black text-white">Painel Administrativo (/dash)</h2>
          <p class="text-xs text-gray-400 mt-1">Gerencie usuários, transações financeiras, jogos e configurações da plataforma.</p>
        </div>
      </div>

      <div class="flex items-center gap-2">
        <span class="px-3 py-1 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-xl text-xs font-bold flex items-center gap-1.5">
          <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span> Servidor Filament v3 Ativo
        </span>
      </div>
    </div>

    <!-- Quick Stats Cards (Supabase Real-Time Data) -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-5 space-y-2">
        <span class="text-xs font-bold text-gray-400 uppercase tracking-wider">Total de Jogadores</span>
        <div class="flex items-center justify-between">
          <span class="text-2xl font-black text-white">{{ stats.totalUsers }}</span>
          <span class="text-xs text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded">Banco Supabase</span>
        </div>
      </div>

      <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-5 space-y-2">
        <span class="text-xs font-bold text-gray-400 uppercase tracking-wider">Depósitos via PIX</span>
        <div class="flex items-center justify-between">
          <span class="text-2xl font-black text-emerald-400">R$ {{ stats.totalDeposits.toFixed(2) }}</span>
          <span class="text-xs text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded">Transações Reais</span>
        </div>
      </div>

      <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-5 space-y-2">
        <span class="text-xs font-bold text-gray-400 uppercase tracking-wider">Saques Solicitados</span>
        <div class="flex items-center justify-between">
          <span class="text-2xl font-black text-yellow-400">R$ {{ stats.totalWithdrawals.toFixed(2) }}</span>
          <span class="text-xs text-yellow-400 font-bold bg-yellow-500/10 px-2 py-0.5 rounded">PIX</span>
        </div>
      </div>

      <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-5 space-y-2">
        <span class="text-xs font-bold text-gray-400 uppercase tracking-wider">Catálogo de Jogos</span>
        <div class="flex items-center justify-between">
          <span class="text-2xl font-black text-indigo-400">{{ stats.totalGames }} Jogos</span>
          <span class="text-xs text-indigo-400 font-bold bg-indigo-500/10 px-2 py-0.5 rounded">3 Provedores</span>
        </div>
      </div>
    </div>

    <!-- Management Modules Grid -->
    <div class="space-y-4">
      <h3 class="text-base font-bold text-white flex items-center gap-2">
        <span>📂</span> Módulos de Gerenciamento do Painel
      </h3>

      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <!-- Jogos e Provedores -->
        <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-5 space-y-3">
          <div class="flex items-center gap-2 text-white font-bold">
            <span class="text-xl">🎰</span> Jogos & Provedores
          </div>
          <p class="text-xs text-gray-400">
            Cadastre jogos, configure o catálogo da ProftGames, ative ou desative provedores e controle capas.
          </p>
          <div class="pt-2 flex flex-wrap gap-2 text-[11px]">
            <span class="bg-[#121317] border border-[#2b2f3a] px-2.5 py-1 rounded-lg text-gray-300">PG Soft (10)</span>
            <span class="bg-[#121317] border border-[#2b2f3a] px-2.5 py-1 rounded-lg text-gray-300">Pragmatic (6)</span>
            <span class="bg-[#121317] border border-[#2b2f3a] px-2.5 py-1 rounded-lg text-gray-300">Originais (6)</span>
          </div>
        </div>

        <!-- Transações & PIX -->
        <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-5 space-y-3">
          <div class="flex items-center gap-2 text-white font-bold">
            <span class="text-xl">💳</span> Financeiro (SuitPay)
          </div>
          <p class="text-xs text-gray-400">
            Controle depósitos pendentes, aprove ou cancele solicitações de saque e monitore os webhooks de transação.
          </p>
          <div class="pt-2 flex flex-wrap gap-2 text-[11px]">
            <span class="bg-[#121317] border border-[#2b2f3a] px-2.5 py-1 rounded-lg text-emerald-400">PIX Imediato</span>
            <span class="bg-[#121317] border border-[#2b2f3a] px-2.5 py-1 rounded-lg text-gray-300">Min. R$ 10</span>
          </div>
        </div>

        <!-- Usuários & Permissões -->
        <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-5 space-y-3">
          <div class="flex items-center gap-2 text-white font-bold">
            <span class="text-xl">👥</span> Usuários & Afiliados
          </div>
          <p class="text-xs text-gray-400">
            Edite saldos, redefina senhas, defina administradores e acompanhe a rede de indicações e comissões.
          </p>
          <div class="pt-2 flex flex-wrap gap-2 text-[11px]">
            <span class="bg-[#121317] border border-[#2b2f3a] px-2.5 py-1 rounded-lg text-gray-300">Roles: Admin / Afiliado</span>
          </div>
        </div>

        <!-- Configurações & Gateways -->
        <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-5 space-y-3">
          <div class="flex items-center gap-2 text-white font-bold">
            <span class="text-xl">🔑</span> Chaves de API & Webhooks
          </div>
          <p class="text-xs text-gray-400">
            Insira suas credenciais da SuitPay (Client ID e Secret) e da ProftGames (Agent Code e Secret Key).
          </p>
          <div class="pt-2">
            <router-link to="/callbacks" class="text-xs font-bold text-[#FFC000] hover:underline flex items-center gap-1">
              Ver Central de Callbacks →
            </router-link>
          </div>
        </div>

        <!-- Banners & Layout -->
        <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-5 space-y-3">
          <div class="flex items-center gap-2 text-white font-bold">
            <span class="text-xl">🎨</span> Banners & Identidade
          </div>
          <p class="text-xs text-gray-400">
            Gerencie o carrossel da home, imagens promocionais, cores do tema e logotipo da plataforma.
          </p>
          <div class="pt-2">
            <span class="text-[11px] text-gray-400">Tema GamesPix Black/Gold</span>
          </div>
        </div>

        <!-- Roleta & Bônus -->
        <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-5 space-y-3">
          <div class="flex items-center gap-2 text-white font-bold">
            <span class="text-xl">🎁</span> Roleta & Giros Grátis
          </div>
          <p class="text-xs text-gray-400">
            Ajuste as probabilidades de ganho da Roleta Diária, valor mínimo para giro e regras de rollover.
          </p>
          <div class="pt-2">
            <span class="text-[11px] text-emerald-400 font-semibold">1 Giro Grátis / Dia</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { supabase } from '../supabaseClient';

const stats = ref({
  totalUsers: 0,
  totalDeposits: 0,
  totalWithdrawals: 0,
  totalGames: 22,
});

async function loadStats() {
  try {
    // 1. Contar usuários no Supabase
    const { count: userCount } = await supabase
      .from('profiles')
      .select('*', { count: 'exact', head: true });
    if (userCount !== null) stats.value.totalUsers = userCount;

    // 2. Somar depósitos aprovados
    const { data: depositsData } = await supabase
      .from('deposits')
      .select('amount');
    if (depositsData) {
      stats.value.totalDeposits = depositsData.reduce((acc, d) => acc + (Number(d.amount) || 0), 0);
    }

    // 3. Somar saques
    const { data: withdrawalsData } = await supabase
      .from('withdrawals')
      .select('amount');
    if (withdrawalsData) {
      stats.value.totalWithdrawals = withdrawalsData.reduce((acc, w) => acc + (Number(w.amount) || 0), 0);
    }

    // 4. Contar jogos cadastrados
    const { count: gamesCount } = await supabase
      .from('games')
      .select('*', { count: 'exact', head: true });
    if (gamesCount !== null) stats.value.totalGames = gamesCount;
  } catch (err) {
    console.error('Erro ao buscar estatísticas do Supabase:', err);
  }
}

onMounted(loadStats);
</script>
