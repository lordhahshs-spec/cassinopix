<template>
  <div v-if="auth.isDepositModalOpen" class="fixed inset-0 z-50 flex items-center justify-center p-4">
    <!-- Backdrop -->
    <div @click="auth.closeDepositModal" class="absolute inset-0 bg-black/80 backdrop-blur-sm"></div>

    <!-- Modal Box -->
    <div class="relative w-full max-w-md bg-[#181a20] border border-[#2b2f3a] rounded-3xl shadow-2xl overflow-hidden z-10 max-h-[92vh] flex flex-col">
      <!-- 1. Banner promocional -->
      <div class="relative shrink-0">
        <img
          src="/assets/images/deposit-banner.png"
          alt="Realize seu depósito via PIX no PlayCassino"
          class="w-full h-auto block select-none"
          draggable="false"
        />
        <button
          @click="auth.closeDepositModal"
          class="absolute top-2 right-2 w-8 h-8 rounded-full bg-black/60 hover:bg-black/85 text-white flex items-center justify-center backdrop-blur-sm border border-white/10 transition"
          aria-label="Fechar"
        >
          ✕
        </button>
      </div>

      <!-- Body -->
      <div class="p-5 space-y-5 overflow-y-auto">
        <div v-if="!pixGenerated" class="space-y-5">
          <!-- 2. Preset Amount Buttons -->
          <div>
            <label class="block text-xs font-bold text-gray-300 mb-2">Selecione o valor do depósito</label>
            <div class="grid grid-cols-3 gap-2.5">
              <button
                v-for="amt in presets"
                :key="amt"
                type="button"
                @click="amount = amt"
                class="py-2.5 rounded-xl text-sm font-extrabold border transition"
                :class="amount === amt ? 'bg-[#FFC000] text-black border-[#FFC000] shadow-lg shadow-yellow-500/20' : 'bg-[#121317] text-gray-300 border-[#2b2f3a] hover:border-[#FFC000]/50 hover:text-white'"
              >
                R$ {{ amt }}
              </button>
            </div>
          </div>

          <!-- 3. Custom Amount input -->
          <div>
            <label class="block text-xs font-bold text-gray-400 mb-1.5">Ou digite outro valor (mínimo R$ 10)</label>
            <div class="relative">
              <span class="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-sm">R$</span>
              <input
                v-model.number="amount"
                type="number"
                min="10"
                inputmode="numeric"
                class="w-full bg-[#121317] border border-[#2b2f3a] rounded-xl pl-10 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#FFC000] transition"
              />
            </div>
          </div>

          <!-- 4. First deposit bonus -->
          <div class="rounded-xl bg-[#FFC000]/10 border border-[#FFC000]/25 p-3.5 flex items-center justify-between gap-3">
            <div class="flex items-start gap-2.5">
              <span class="mt-0.5 text-[#FFC000]">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 12v9H4v-9M2 7h20v5H2zM12 22V7M12 7H7.5a2.5 2.5 0 010-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 000-5C13 2 12 7 12 7z" />
                </svg>
              </span>
              <div>
                <p class="text-xs font-extrabold text-[#FFC000]">Bônus de primeiro depósito 100%</p>
                <p class="text-[11px] text-gray-300">Ganhe o mesmo valor do seu depósito em saldo bônus.</p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              :aria-checked="acceptBonus"
              @click="acceptBonus = !acceptBonus"
              class="relative shrink-0 w-11 h-6 rounded-full transition"
              :class="acceptBonus ? 'bg-[#FFC000]' : 'bg-[#2b2f3a]'"
            >
              <span
                class="absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all"
                :class="acceptBonus ? 'left-[22px]' : 'left-0.5'"
              ></span>
            </button>
          </div>

          <!-- 6. Deposit summary -->
          <div class="rounded-xl bg-[#121317] border border-[#2b2f3a] p-4 space-y-2.5">
            <h4 class="text-[11px] font-black uppercase tracking-wider text-gray-300">Resumo do depósito</h4>

            <div class="flex items-center justify-between text-xs">
              <span class="text-gray-400">Valor do depósito</span>
              <span class="font-bold text-white">{{ formatBRL(safeAmount) }}</span>
            </div>

            <div class="flex items-center justify-between text-xs">
              <span class="text-gray-400">Bônus de primeiro depósito</span>
              <span class="font-bold text-[#FFC000]">{{ formatBRL(bonusAmount) }}</span>
            </div>

            <div class="flex items-center justify-between pt-2.5 border-t border-[#2b2f3a]">
              <span class="text-sm font-bold text-white">Total a receber</span>
              <span class="text-base font-black text-[#FFC000]">{{ formatBRL(totalAmount) }}</span>
            </div>
          </div>

          <!-- 7. Action Button -->
          <p v-if="errorMsg" class="text-xs font-bold text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-xl px-3 py-2.5">
            {{ errorMsg }}
          </p>

          <button
            @click="generatePix"
            :disabled="creating"
            class="w-full py-3.5 bg-gradient-to-r from-[#FFC000] to-[#FFA000] hover:brightness-110 disabled:opacity-60 disabled:cursor-not-allowed text-black font-black text-sm rounded-xl shadow-lg shadow-yellow-500/20 transition transform active:scale-95 flex items-center justify-center gap-2"
          >
            <span v-if="creating" class="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin"></span>
            <span>{{ creating ? 'Gerando PIX...' : 'Gerar PIX' }}</span>
            <span v-if="!creating">→</span>
          </button>
        </div>

        <!-- PIX QR Code Generated Screen -->
        <div v-else class="text-center space-y-4">
          <div class="w-16 h-16 mx-auto rounded-full bg-[#FFC000]/20 flex items-center justify-center text-[#FFC000] text-3xl">
            ✓
          </div>
          <div>
            <h4 class="font-extrabold text-white text-lg">PIX Copia e Cola Gerado</h4>
            <p class="text-xs text-gray-400">Valor a pagar: <strong class="text-[#FFC000] text-sm">{{ formatBRL(pixData?.amount ?? safeAmount) }}</strong></p>
          </div>

          <!-- QR Code da GladePay -->
          <div class="w-48 h-48 mx-auto bg-white p-3 rounded-2xl flex items-center justify-center shadow-lg overflow-hidden">
            <img
              v-if="qrImageSrc"
              :src="qrImageSrc"
              alt="QR Code PIX"
              class="w-full h-full object-contain"
              draggable="false"
            />
            <div v-else class="text-black text-center p-2 border-2 border-black border-dashed rounded-lg">
              <span class="text-[10px] font-mono font-bold block">PAGAMENTO PIX</span>
              <span class="text-[9px] text-gray-500 block">Use o código copia e cola abaixo</span>
            </div>
          </div>

          <!-- Copy Button -->
          <div class="flex items-center gap-2 bg-[#121317] border border-[#2b2f3a] rounded-xl p-2">
            <input
              type="text"
              readonly
              :value="pixData?.qrCodeText || ''"
              class="bg-transparent text-xs text-gray-400 truncate flex-1 focus:outline-none px-2"
            />
            <button
              @click="copyPixCode"
              class="px-3 py-1.5 bg-[#FFC000] text-black font-bold text-xs rounded-lg hover:bg-yellow-400 transition"
            >
              {{ copied ? 'Copiado!' : 'Copiar' }}
            </button>
          </div>

          <!-- Aguardando confirmação do pagamento -->
          <div class="w-full py-2.5 bg-[#252831] text-[#FFC000] font-bold text-xs rounded-xl border border-[#FFC000]/30 flex items-center justify-center gap-2">
            <span class="w-3.5 h-3.5 border-2 border-[#FFC000] border-t-transparent rounded-full animate-spin"></span>
            <span>Aguardando confirmação do pagamento...</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onUnmounted } from 'vue';
import axios from 'axios';
import { useAuthStore } from '../Stores/auth';

const auth = useAuthStore();
const presets = [20, 50, 100, 200, 500, 1000];
const amount = ref(50);
const acceptBonus = ref(true);
const copied = ref(false);
const creating = ref(false);
const errorMsg = ref('');
const pixData = ref(null);
let pollTimer = null;

const pixGenerated = computed(() => !!pixData.value);

const safeAmount = computed(() => {
  const v = Number(amount.value);
  return Number.isFinite(v) && v > 0 ? v : 0;
});

// Bônus de primeiro depósito de 100% (mesma regra já exibida no modal: sempre ativo/elegível).
// Respeita a escolha de aceitar/recusar o bônus.
const bonusAmount = computed(() => (acceptBonus.value ? safeAmount.value : 0));
const totalAmount = computed(() => safeAmount.value + bonusAmount.value);

const qrImageSrc = computed(() => {
  const data = pixData.value;
  if (!data) return '';
  if (data.qrCodeBase64) {
    const raw = String(data.qrCodeBase64);
    return raw.startsWith('data:') ? raw : `data:image/png;base64,${raw}`;
  }
  return data.qrCodeUrl || '';
});

function formatBRL(value) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(value) || 0);
}

function authHeaders() {
  const token = auth.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function stopPolling() {
  if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
}

function resetPix() {
  stopPolling();
  pixData.value = null;
  errorMsg.value = '';
  copied.value = false;
}

async function generatePix() {
  if (creating.value) return;
  errorMsg.value = '';
  if (safeAmount.value < 10) {
    errorMsg.value = 'O valor mínimo para depósito é R$ 10,00.';
    return;
  }
  if (!auth.session?.access_token) {
    errorMsg.value = 'Faça login para gerar um PIX.';
    return;
  }

  creating.value = true;
  try {
    const res = await axios.post('/api/deposits/create', { amount: safeAmount.value }, { headers: authHeaders() });
    if (!res.data?.status || !res.data?.deposit) {
      throw new Error(res.data?.error || 'Não foi possível gerar a cobrança PIX.');
    }
    pixData.value = res.data.deposit;
    startPolling();
  } catch (err) {
    const data = err.response?.data;
    const baseMsg = data?.error || err.message || 'Erro ao gerar o PIX. Tente novamente.';
    errorMsg.value = data?.detail ? `${baseMsg} (${data.detail})` : baseMsg;
  } finally {
    creating.value = false;
  }
}

function startPolling() {
  stopPolling();
  pollTimer = setInterval(checkPayment, 4000);
}

async function checkPayment() {
  const reference = pixData.value?.reference;
  if (!reference) return;
  try {
    const res = await axios.get('/api/deposits/status', {
      params: { reference },
      headers: authHeaders(),
    });
    if (res.data?.paid) {
      stopPolling();
      await auth.fetchProfile();
      const paidAmount = res.data.amount ?? pixData.value?.amount ?? safeAmount.value;
      resetPix();
      auth.closeDepositModal();
      alert(`Depósito de ${formatBRL(paidAmount)} confirmado! O saldo foi creditado na sua conta.`);
    }
  } catch (err) {
    // Falha pontual de rede na consulta: mantém o polling
  }
}

function copyPixCode() {
  const code = pixData.value?.qrCodeText;
  if (!code) return;
  navigator.clipboard.writeText(code);
  copied.value = true;
  setTimeout(() => (copied.value = false), 2000);
}

watch(
  () => auth.isDepositModalOpen,
  (open) => {
    if (!open) resetPix();
  }
);

onUnmounted(() => {
  stopPolling();
});
</script>
