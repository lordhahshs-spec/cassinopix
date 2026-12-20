<template>
  <div class="max-w-5xl mx-auto space-y-6">
    <!-- Header -->
    <div class="bg-[#181a20] p-6 rounded-2xl border border-[#262832] flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
      <div class="flex items-center gap-3">
        <div class="w-12 h-12 rounded-xl bg-gradient-to-tr from-amber-400 to-amber-600 flex items-center justify-center text-black shadow-lg">
          <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM22 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
          </svg>
        </div>
        <div>
          <h2 class="text-2xl font-black text-white">Painel do Afiliado (/affiliate)</h2>
          <p class="text-xs text-gray-400 mt-1">
            Painel exclusivo para monitoramento de comissões, rede de sub-afiliados e solicitações de saque.
          </p>
        </div>
      </div>

      <span class="px-3 py-1 bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded-xl text-xs font-bold flex items-center gap-1.5">
        <span class="w-2 h-2 rounded-full bg-amber-500"></span> Painel Ativo
      </span>
    </div>

    <!-- Stats -->
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-5 text-center space-y-1">
        <p class="text-xs text-gray-400 font-bold uppercase">Saldo de Comissões</p>
        <p class="text-2xl font-black text-emerald-400">R$ 1.250,00</p>
        <p class="text-[11px] text-gray-500">Disponível para saque imediato</p>
      </div>

      <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-5 text-center space-y-1">
        <p class="text-xs text-gray-400 font-bold uppercase">Sub-Afiliados Ativos</p>
        <p class="text-2xl font-black text-white">38</p>
        <p class="text-[11px] text-emerald-400">+5 novas adesões esta semana</p>
      </div>

      <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-5 text-center space-y-1">
        <p class="text-xs text-gray-400 font-bold uppercase">Total Sacado</p>
        <p class="text-2xl font-black text-[#FFC000]">R$ 8.430,00</p>
        <p class="text-[11px] text-gray-500">Histórico de transferências PIX</p>
      </div>
    </div>

    <!-- Actions Box -->
    <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-6 space-y-4">
      <h3 class="text-base font-bold text-white">Solicitar Saque de Comissões</h3>
      <p class="text-xs text-gray-400">
        Os saques são transferidos diretamente para a chave PIX do CPF cadastrado na conta.
      </p>

      <div class="flex flex-col sm:flex-row items-center gap-3">
        <input
          type="text"
          value="R$ 1.250,00"
          readonly
          class="w-full sm:w-64 bg-[#121317] border border-[#2b2f3a] rounded-xl px-4 py-2.5 text-sm text-emerald-400 font-mono font-bold focus:outline-none"
        />
        <button
          @click="solicitarSaque"
          class="w-full sm:w-auto px-6 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold text-sm rounded-xl shadow-lg transition"
        >
          {{ saqueSolicitado ? '✓ Saque Solicitado via PIX' : 'Solicitar Saque PIX' }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';

const saqueSolicitado = ref(false);

function solicitarSaque() {
  saqueSolicitado.value = true;
  setTimeout(() => (saqueSolicitado.value = false), 4000);
}
</script>
