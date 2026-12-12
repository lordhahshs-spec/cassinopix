<template>
  <div class="max-w-4xl mx-auto space-y-8">
    <!-- Affiliates Hero -->
    <div class="relative overflow-hidden rounded-3xl bg-gradient-to-r from-emerald-950 via-[#10291f] to-[#0c1e17] border border-emerald-500/20 p-8 text-center space-y-3">
      <span class="inline-block px-3 py-1 rounded-full text-xs font-black bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 uppercase tracking-wider">
        🤝 INDIQUE E GANHE
      </span>
      <h2 class="text-3xl sm:text-4xl font-black text-white">Programa de Afiliados RevShare</h2>
      <p class="text-xs sm:text-sm text-gray-300 max-w-xl mx-auto">
        Ganhe comissões vitalícias compartilhando seu link. Receba até 50% de Revenue Share das apostas dos seus indicados.
      </p>
    </div>

    <!-- Referral Link Box -->
    <div class="bg-[#181a20] border border-[#2b2f3a] rounded-3xl p-6 sm:p-8 space-y-4">
      <h3 class="text-base font-bold text-white">Seu Link de Indicação Exclusivo</h3>
      <div class="flex items-center gap-2 bg-[#121317] border border-[#2b2f3a] rounded-xl p-2.5">
        <input
          type="text"
          readonly
          :value="referralLink"
          class="bg-transparent text-sm text-emerald-400 font-semibold truncate flex-1 focus:outline-none px-2"
        />
        <button
          @click="copyLink"
          class="px-4 py-2 bg-[#FFC000] text-black font-extrabold text-xs rounded-lg hover:bg-yellow-400 transition"
        >
          {{ copied ? 'Link Copiado!' : 'Copiar Link' }}
        </button>
      </div>
      <p class="text-xs text-gray-400">
        Envie pelo WhatsApp, Telegram ou redes sociais para começar a faturar hoje mesmo.
      </p>
    </div>

    <!-- Stats Overview -->
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-5 text-center space-y-1">
        <p class="text-xs text-gray-400 font-bold uppercase">Total de Indicados</p>
        <p class="text-2xl font-black text-white">14</p>
      </div>

      <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-5 text-center space-y-1">
        <p class="text-xs text-gray-400 font-bold uppercase">Comissão Acumulada</p>
        <p class="text-2xl font-black text-emerald-400">R$ 480,50</p>
      </div>

      <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-5 text-center space-y-1">
        <p class="text-xs text-gray-400 font-bold uppercase">Percentual RevShare</p>
        <p class="text-2xl font-black text-[#FFC000]">35%</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';

const copied = ref(false);
const referralLink = ref(`${window.location.origin}/register?ref=GAMESPIX_VIP`);

function copyLink() {
  navigator.clipboard.writeText(referralLink.value);
  copied.value = true;
  setTimeout(() => (copied.value = false), 2000);
}
</script>
