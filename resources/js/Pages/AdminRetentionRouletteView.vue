<template>
  <div class="max-w-5xl mx-auto space-y-5 pb-12">
    <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-5 sm:p-6 flex items-start gap-3">
      <div class="w-11 h-11 rounded-xl bg-[#FFC000]/15 border border-[#FFC000]/30 text-[#FFC000] text-xl flex items-center justify-center shrink-0">
        🎡
      </div>
      <div>
        <h2 class="text-xl font-black text-white">Configurações da Roleta</h2>
        <p class="text-xs text-gray-400 mt-1">
          Ative/desative a roleta e defina o depósito mínimo de desbloqueio, o limite para chance dobrada, o multiplicador e o intervalo entre giros.
          O sorteio e as probabilidades são processados exclusivamente no backend (RPC <code class="text-amber-400">spin_roulette</code>).
        </p>
      </div>
    </div>

    <RetentionRouletteSettingsForm variant="roulette" />
  </div>
</template>

<script setup>
import RetentionRouletteSettingsForm from '../Components/RetentionRouletteSettingsForm.vue';
</script>
