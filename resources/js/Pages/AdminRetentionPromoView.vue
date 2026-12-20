<template>
  <div class="max-w-5xl mx-auto space-y-5 pb-12">
    <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-5 sm:p-6 flex items-start gap-3">
      <div class="w-11 h-11 rounded-xl bg-[#FFC000]/15 border border-[#FFC000]/30 text-[#FFC000] text-xl flex items-center justify-center shrink-0">
        🎁
      </div>
      <div>
        <h2 class="text-xl font-black text-white">Configurações Promocionais — Primeiro Depósito</h2>
        <p class="text-xs text-gray-400 mt-1">
          Promoção que libera a roleta no primeiro depósito confirmado: depósito mínimo, limite para chance dobrada e multiplicador de chances.
        </p>
      </div>
    </div>

    <div class="bg-blue-500/10 border border-blue-500/30 rounded-2xl p-4 text-[11px] text-blue-200 leading-relaxed">
      ℹ️ Esta promoção compartilha a mesma configuração da roleta (<code class="text-blue-100">retention_settings</code>), pois não existe tabela separada para a
      promoção de primeiro depósito. Alterações feitas aqui refletem imediatamente na roleta e vice-versa.
    </div>

    <RetentionRouletteSettingsForm variant="promo" />
  </div>
</template>

<script setup>
import RetentionRouletteSettingsForm from '../Components/RetentionRouletteSettingsForm.vue';
</script>
