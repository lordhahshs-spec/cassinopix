<template>
  <div class="max-w-4xl mx-auto space-y-6">
    <div class="bg-[#151720] border border-[#262a38] rounded-2xl p-6 space-y-2">
      <h2 class="text-xl font-black text-white flex items-center gap-2">
        <span>⚙️</span> Configurações Gerais da Plataforma (/dash/settings)
      </h2>
      <p class="text-xs text-gray-400">
        Gerencie valores mínimos, regras de depósito, saque e credenciais dos gateways.
      </p>
    </div>

    <!-- Gateway Credentials Form -->
    <div class="bg-[#151720] border border-[#262a38] rounded-2xl p-6 space-y-5">
      <h3 class="font-bold text-white text-sm border-b border-[#262a38] pb-3">
        Credenciais do Gateway PIX (SuitPay / Ecompag)
      </h3>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label class="block text-xs font-bold text-gray-300 mb-1.5">Client ID</label>
          <input
            v-model="form.clientId"
            type="text"
            placeholder="Ex: 123456"
            class="w-full bg-[#0d0e12] border border-[#2b3040] rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-[#FFC000]"
          />
        </div>

        <div>
          <label class="block text-xs font-bold text-gray-300 mb-1.5">Client Secret</label>
          <input
            v-model="form.clientSecret"
            type="password"
            placeholder="••••••••••••••••"
            class="w-full bg-[#0d0e12] border border-[#2b3040] rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-[#FFC000]"
          />
        </div>
      </div>

      <h3 class="font-bold text-white text-sm border-b border-[#262a38] pb-3 pt-4">
        Limites e Bônus
      </h3>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label class="block text-xs font-bold text-gray-300 mb-1.5">Depósito Mínimo (R$)</label>
          <input
            v-model.number="form.minDeposit"
            type="number"
            class="w-full bg-[#0d0e12] border border-[#2b3040] rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-[#FFC000]"
          />
        </div>

        <div>
          <label class="block text-xs font-bold text-gray-300 mb-1.5">Saque Mínimo (R$)</label>
          <input
            v-model.number="form.minWithdraw"
            type="number"
            class="w-full bg-[#0d0e12] border border-[#2b3040] rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-[#FFC000]"
          />
        </div>

        <div>
          <label class="block text-xs font-bold text-gray-300 mb-1.5">Bônus de Cadastro (%)</label>
          <input
            v-model.number="form.bonusPercent"
            type="number"
            class="w-full bg-[#0d0e12] border border-[#2b3040] rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-[#FFC000]"
          />
        </div>
      </div>

      <div class="pt-4 flex justify-end">
        <button
          @click="saveSettings"
          class="px-5 py-2.5 bg-[#FFC000] hover:bg-yellow-400 text-black font-extrabold text-xs rounded-xl shadow transition"
        >
          {{ saved ? '✓ Configurações Salvas' : 'Salvar Configurações' }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';

const saved = ref(false);
const form = ref({
  clientId: localStorage.getItem('suitpay_client_id') || '',
  clientSecret: localStorage.getItem('suitpay_client_secret') || '',
  minDeposit: 10,
  minWithdraw: 20,
  bonusPercent: 100,
});

function saveSettings() {
  localStorage.setItem('suitpay_client_id', form.value.clientId);
  localStorage.setItem('suitpay_client_secret', form.value.clientSecret);
  saved.value = true;
  setTimeout(() => (saved.value = false), 2500);
}
</script>
