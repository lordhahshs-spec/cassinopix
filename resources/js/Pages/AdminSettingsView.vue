<template>
  <div class="max-w-4xl mx-auto space-y-6">
    <div class="bg-[#151720] border border-[#262a38] rounded-2xl p-6 space-y-2">
      <h2 class="text-xl font-black text-white flex items-center gap-2">
        <span>⚙️</span> Configurações Gerais e Segurança (/dash/settings)
      </h2>
      <p class="text-xs text-gray-400">
        Gerencie segurança, autenticação em duas etapas (2FA), limites financeiros e credenciais de API.
      </p>
    </div>

    <!-- MÓDULO 2FA: SEGURANÇA E DUAS ETAPAS -->
    <div class="bg-[#151720] border border-[#262a38] rounded-2xl p-6 space-y-5 shadow-xl">
      <div class="flex items-center justify-between border-b border-[#262a38] pb-3">
        <div>
          <h3 class="font-extrabold text-white text-sm flex items-center gap-2">
            <span>🔐</span> Configuração de Autenticação em Duas Etapas (2FA) do /dash
          </h3>
          <p class="text-xs text-gray-400 mt-0.5">
            Defina o PIN de segurança exigido sempre que alguém acessar as páginas administrativas.
          </p>
        </div>
        <span class="px-3 py-1 rounded-xl text-[11px] font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20">
          2FA Ativo
        </span>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label class="block text-xs font-bold text-gray-300 mb-1.5">Novo Código PIN 2FA (6 dígitos)</label>
          <input
            v-model="pin2FA"
            type="password"
            maxlength="6"
            placeholder="Ex: 123456"
            class="w-full bg-[#0d0e12] border border-[#2b3040] rounded-xl px-3.5 py-2 text-sm font-mono text-white tracking-widest focus:outline-none focus:border-[#FFC000]"
          />
        </div>

        <div>
          <label class="block text-xs font-bold text-gray-300 mb-1.5">Confirmar Novo PIN 2FA</label>
          <input
            v-model="confirmPin2FA"
            type="password"
            maxlength="6"
            placeholder="Ex: 123456"
            class="w-full bg-[#0d0e12] border border-[#2b3040] rounded-xl px-3.5 py-2 text-sm font-mono text-white tracking-widest focus:outline-none focus:border-[#FFC000]"
          />
        </div>
      </div>

      <div class="flex items-center justify-between pt-2">
        <p class="text-[11px] text-gray-400">
          Código atual em uso: <span class="text-amber-400 font-mono font-bold">{{ currentPinDisplay }}</span>
        </p>
        <button
          @click="save2FASettings"
          class="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-xs rounded-xl shadow transition active:scale-95"
        >
          {{ saved2FA ? '✓ PIN 2FA Atualizado' : 'Salvar Novo PIN 2FA' }}
        </button>
      </div>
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
          <label class="block text-xs font-bold text-gray-300 mb-1.5">Bônus Inicial (%)</label>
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
import { ref, computed } from 'vue';

const saved = ref(false);
const saved2FA = ref(false);

const pin2FA = ref('');
const confirmPin2FA = ref('');

const currentPinDisplay = computed(() => {
  return localStorage.getItem('dash_2fa_pin') || '123456';
});

const form = ref({
  clientId: localStorage.getItem('suitpay_client_id') || '',
  clientSecret: localStorage.getItem('suitpay_client_secret') || '',
  minDeposit: 10,
  minWithdraw: 20,
  bonusPercent: 0,
});

function save2FASettings() {
  if (!pin2FA.value || pin2FA.value.length < 4) {
    alert('O PIN de 2FA deve conter pelo menos 4 dígitos!');
    return;
  }
  if (pin2FA.value !== confirmPin2FA.value) {
    alert('Os códigos PIN não coincidem!');
    return;
  }

  localStorage.setItem('dash_2fa_pin', pin2FA.value);
  saved2FA.value = true;
  pin2FA.value = '';
  confirmPin2FA.value = '';
  setTimeout(() => (saved2FA.value = false), 2500);
}

function saveSettings() {
  localStorage.setItem('suitpay_client_id', form.value.clientId);
  localStorage.setItem('suitpay_client_secret', form.value.clientSecret);
  saved.value = true;
  setTimeout(() => (saved.value = false), 2500);
}
</script>
