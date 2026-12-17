<template>
  <div v-if="auth.isDepositModalOpen" class="fixed inset-0 z-50 flex items-center justify-center p-4">
    <!-- Backdrop -->
    <div @click="auth.closeDepositModal" class="absolute inset-0 bg-black/75 backdrop-blur-sm"></div>

    <!-- Modal Box -->
    <div class="relative w-full max-w-md bg-[#181a20] border border-[#2b2f3a] rounded-2xl shadow-2xl overflow-hidden z-10">
      <!-- Header -->
      <div class="p-4 border-b border-[#2b2f3a] bg-[#14151a] flex items-center justify-between">
        <div class="flex items-center gap-2">
          <span class="text-xl">⚡</span>
          <h3 class="font-bold text-white text-base">Depósito Rápido via PIX</h3>
        </div>
        <button @click="auth.closeDepositModal" class="text-gray-400 hover:text-white px-2 py-1 text-lg">
          ✕
        </button>
      </div>

      <!-- Body -->
      <div class="p-6 space-y-5">
        <div v-if="!pixGenerated">
          <!-- Preset Amount Buttons -->
          <label class="block text-xs font-bold text-gray-300 mb-2">Selecione o Valor do Depósito</label>
          <div class="grid grid-cols-3 gap-2.5 mb-4">
            <button
              v-for="amt in presets"
              :key="amt"
              type="button"
              @click="amount = amt"
              class="py-2.5 rounded-xl text-sm font-extrabold border transition"
              :class="amount === amt ? 'bg-[#FFC000] text-black border-[#FFC000]' : 'bg-[#121317] text-gray-300 border-[#2b2f3a] hover:border-gray-500'"
            >
              R$ {{ amt }}
            </button>
          </div>

          <!-- Custom Amount input -->
          <div class="mb-5">
            <label class="block text-xs font-bold text-gray-400 mb-1">Ou digite outro valor (Mínimo R$ 10)</label>
            <div class="relative">
              <span class="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-sm">R$</span>
              <input
                v-model.number="amount"
                type="number"
                min="10"
                class="w-full bg-[#121317] border border-[#2b2f3a] rounded-xl pl-10 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#FFC000]"
              />
            </div>
          </div>

          <!-- Bonus Alert -->
          <div class="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-3">
            <span class="text-2xl">🎁</span>
            <div class="text-xs">
              <p class="font-bold text-emerald-400">Bônus de 100% ativo!</p>
              <p class="text-gray-300">Você receberá R$ {{ (amount * 2).toFixed(2) }} de saldo na banca.</p>
            </div>
          </div>

          <!-- Action Button -->
          <button
            @click="generatePix"
            class="w-full mt-5 py-3 bg-emerald-500 hover:bg-emerald-400 text-black font-black text-sm rounded-xl shadow-lg shadow-emerald-500/20 transition transform active:scale-95 flex items-center justify-center gap-2"
          >
            <span>Gerar QR Code PIX</span>
            <span>→</span>
          </button>
        </div>

        <!-- PIX QR Code Generated Screen -->
        <div v-else class="text-center space-y-4">
          <div class="w-16 h-16 mx-auto rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400 text-3xl">
            ✓
          </div>
          <div>
            <h4 class="font-extrabold text-white text-lg">PIX Copia e Cola Gerado</h4>
            <p class="text-xs text-gray-400">Valor a pagar: <strong class="text-emerald-400 text-sm">R$ {{ amount.toFixed(2) }}</strong></p>
          </div>

          <!-- Fake QR display -->
          <div class="w-48 h-48 mx-auto bg-white p-3 rounded-2xl flex items-center justify-center shadow-lg">
            <div class="text-black text-center p-2 border-2 border-black border-dashed rounded-lg">
              <span class="text-4xl block mb-1">📱</span>
              <span class="text-[10px] font-mono font-bold block">PAGAMENTO PIX</span>
              <span class="text-[9px] text-gray-500 block">PlayCassino Intermediadora</span>
            </div>
          </div>

          <!-- Copy Button -->
          <div class="flex items-center gap-2 bg-[#121317] border border-[#2b2f3a] rounded-xl p-2">
            <input
              type="text"
              readonly
              :value="fakePixCode"
              class="bg-transparent text-xs text-gray-400 truncate flex-1 focus:outline-none px-2"
            />
            <button
              @click="copyPixCode"
              class="px-3 py-1.5 bg-[#FFC000] text-black font-bold text-xs rounded-lg hover:bg-yellow-400 transition"
            >
              {{ copied ? 'Copiado!' : 'Copiar' }}
            </button>
          </div>

          <!-- Simulate Payment -->
          <button
            @click="simulatePayment"
            class="w-full py-2.5 bg-[#252831] hover:bg-emerald-500 hover:text-black text-emerald-400 font-bold text-xs rounded-xl border border-emerald-500/30 transition"
          >
            Simular Pagamento Concluído
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useAuthStore } from '../Stores/auth';

const auth = useAuthStore();
const presets = [20, 50, 100, 200, 500, 1000];
const amount = ref(50);
const pixGenerated = ref(false);
const copied = ref(false);
const fakePixCode = ref('00020126580014br.gov.bcb.pix0136ecompag-pix-gamespix-instant5204000053039865802BR5913GAMESPIX');

function generatePix() {
  pixGenerated.value = true;
}

function copyPixCode() {
  navigator.clipboard.writeText(fakePixCode.value);
  copied.value = true;
  setTimeout(() => (copied.value = false), 2000);
}

function simulatePayment() {
  pixGenerated.value = false;
  auth.closeDepositModal();
  alert(`Solicitação PIX de R$ ${amount.value.toFixed(2)} gerada! O saldo será creditado automaticamente assim que o pagamento for confirmado pela instituição bancária.`);
}
</script>
