<template>
  <div class="max-w-5xl mx-auto space-y-6">
    <!-- Header -->
    <div class="bg-[#181a20] p-6 rounded-2xl border border-[#262832] flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
      <div class="flex items-center gap-3">
        <div class="w-12 h-12 rounded-xl bg-gradient-to-tr from-amber-500 to-[#FFC000] flex items-center justify-center text-black text-2xl font-black shadow-lg">
          🔗
        </div>
        <div>
          <h2 class="text-2xl font-black text-white">Central de Callbacks & Webhooks (/callbacks)</h2>
          <p class="text-xs text-gray-400 mt-1">
            URLs prontas e configuradas no domínio para integração de Jogos (ProftGames) e Pagamentos PIX (SuitPay).
          </p>
        </div>
      </div>

      <span class="px-3 py-1 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-xl text-xs font-bold flex items-center gap-1.5">
        <span class="w-2 h-2 rounded-full bg-emerald-500"></span> Todas as Rotas Ativas
      </span>
    </div>

    <!-- Callback 1: ProftGames (Games / Gold API) -->
    <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-6 space-y-5">
      <div class="flex items-center justify-between border-b border-[#2b2f3a] pb-4">
        <div class="flex items-center gap-3">
          <span class="text-2xl">🎰</span>
          <div>
            <h3 class="font-extrabold text-white text-base">ProftGames (Jogos & Slots Gold API)</h3>
            <p class="text-xs text-gray-400">Utilizado pelo agente da ProftGames para consultar saldo e processar apostas/vitórias.</p>
          </div>
        </div>
        <span class="bg-[#252831] px-2.5 py-1 rounded-lg text-xs font-bold text-[#FFC000]">GET / POST</span>
      </div>

      <!-- Main Agent URL -->
      <div class="space-y-2">
        <label class="block text-xs font-bold text-gray-300">
          URL para o campo "callback_url" no painel da ProftGames (termina obrigatoriamente com barra /):
        </label>
        <div class="flex items-center gap-2 bg-[#121317] border border-[#2b2f3a] rounded-xl p-2.5">
          <code class="text-xs text-emerald-400 font-mono font-bold flex-1 truncate">{{ proftGamesBaseUrl }}</code>
          <button
            @click="copyText(proftGamesBaseUrl, 'proftBase')"
            class="px-3 py-1.5 bg-[#FFC000] text-black font-extrabold text-xs rounded-lg hover:bg-yellow-400 transition"
          >
            {{ copied === 'proftBase' ? 'Copiado!' : 'Copiar URL' }}
          </button>
        </div>
      </div>

      <!-- Endpoints Details -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
        <div class="bg-[#121317] border border-[#232733] p-3.5 rounded-xl space-y-1">
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold text-white">Consulta de Saldo (user_balance)</span>
            <span class="text-[10px] bg-blue-500/20 text-blue-400 px-1.5 py-0.5 rounded font-mono">POST / GET</span>
          </div>
          <p class="text-[11px] font-mono text-emerald-400 select-all">{{ currentOrigin }}/api/gold_api/user_balance</p>
          <p class="text-[10px] text-gray-500">Compatível também com: <span class="text-gray-300 font-mono">{{ currentOrigin }}/proftgames/gold_api/user_balance</span></p>
        </div>

        <div class="bg-[#121317] border border-[#232733] p-3.5 rounded-xl space-y-1">
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold text-white">Callback de Rodada (game_callback)</span>
            <span class="text-[10px] bg-emerald-500/20 text-emerald-400 px-1.5 py-0.5 rounded font-mono">POST / GET</span>
          </div>
          <p class="text-[11px] font-mono text-emerald-400 select-all">{{ currentOrigin }}/api/gold_api/game_callback</p>
          <p class="text-[10px] text-gray-500">Compatível também com: <span class="text-gray-300 font-mono">{{ currentOrigin }}/proftgames/gold_api/game_callback</span></p>
        </div>
      </div>
    </div>

    <!-- Callback 2: SuitPay (Payments / PIX) -->
    <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-6 space-y-5">
      <div class="flex items-center justify-between border-b border-[#2b2f3a] pb-4">
        <div class="flex items-center gap-3">
          <span class="text-2xl">⚡</span>
          <div>
            <h3 class="font-extrabold text-white text-base">SuitPay / Ecompag (Depósitos e Saques PIX)</h3>
            <p class="text-xs text-gray-400">Recebe a confirmação de pagamento instantâneo do banco para liberação do saldo.</p>
          </div>
        </div>
        <span class="bg-[#252831] px-2.5 py-1 rounded-lg text-xs font-bold text-emerald-400">POST (JSON)</span>
      </div>

      <!-- Webhook URLs -->
      <div class="space-y-4">
        <div>
          <label class="block text-xs font-bold text-gray-300 mb-1.5">
            URL do Webhook de Depósito PIX (Configure no painel da SuitPay / Gateway):
          </label>
          <div class="flex items-center gap-2 bg-[#121317] border border-[#2b2f3a] rounded-xl p-2.5">
            <code class="text-xs text-emerald-400 font-mono font-bold flex-1 truncate">{{ suitpayWebhookUrl }}</code>
            <button
              @click="copyText(suitpayWebhookUrl, 'suitpayWebhook')"
              class="px-3 py-1.5 bg-[#FFC000] text-black font-extrabold text-xs rounded-lg hover:bg-yellow-400 transition"
            >
              {{ copied === 'suitpayWebhook' ? 'Copiado!' : 'Copiar URL' }}
            </button>
          </div>
        </div>

        <div>
          <label class="block text-xs font-bold text-gray-300 mb-1.5">
            URL de Retorno de Pagamento:
          </label>
          <div class="flex items-center gap-2 bg-[#121317] border border-[#2b2f3a] rounded-xl p-2.5">
            <code class="text-xs text-emerald-400 font-mono font-bold flex-1 truncate">{{ suitpayPaymentUrl }}</code>
            <button
              @click="copyText(suitpayPaymentUrl, 'suitpayPayment')"
              class="px-3 py-1.5 bg-[#FFC000] text-black font-extrabold text-xs rounded-lg hover:bg-yellow-400 transition"
            >
              {{ copied === 'suitpayPayment' ? 'Copiado!' : 'Copiar URL' }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Quick Navigation Shortcuts -->
    <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
      <div class="text-xs text-gray-400">
        Deseja testar ou gerenciar o painel administrativo completo?
      </div>
      <div class="flex items-center gap-3">
        <router-link to="/dash" class="px-4 py-2 bg-[#252831] hover:bg-[#2e323e] text-white font-bold text-xs rounded-xl transition">
          Acessar /dash
        </router-link>
        <router-link to="/affiliate" class="px-4 py-2 bg-[#252831] hover:bg-[#2e323e] text-white font-bold text-xs rounded-xl transition">
          Acessar /affiliate
        </router-link>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue';

const copied = ref('');
const origin = computed(() => window.location.origin);

const proftGamesBaseUrl = computed(() => `${origin.value}/proftgames/`);
const suitpayWebhookUrl = computed(() => `${origin.value}/api/suitpay/webhook`);
const suitpayPaymentUrl = computed(() => `${origin.value}/suitpay/payment`);

function copyText(text, key) {
  navigator.clipboard.writeText(text);
  copied.value = key;
  setTimeout(() => (copied.value = ''), 2000);
}
</script>
