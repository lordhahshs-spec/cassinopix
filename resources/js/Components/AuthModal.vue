<template>
  <div v-if="auth.isAuthModalOpen" class="fixed inset-0 z-50 flex items-center justify-center p-4">
    <!-- Backdrop -->
    <div @click="auth.closeAuthModal" class="absolute inset-0 bg-black/75 backdrop-blur-sm"></div>

    <!-- Modal Box -->
    <div class="relative w-full max-w-md bg-[#181a20] border border-[#2b2f3a] rounded-2xl shadow-2xl overflow-hidden z-10">
      <!-- Header Tabs -->
      <div class="flex border-b border-[#2b2f3a] bg-[#14151a]">
        <button
          @click="tab = 'login'"
          class="flex-1 py-3.5 text-center text-sm font-bold transition"
          :class="tab === 'login' ? 'text-[#FFC000] border-b-2 border-[#FFC000] bg-[#181a20]' : 'text-gray-400 hover:text-white'"
        >
          Entrar na Conta
        </button>
        <button
          @click="tab = 'register'"
          class="flex-1 py-3.5 text-center text-sm font-bold transition"
          :class="tab === 'register' ? 'text-[#FFC000] border-b-2 border-[#FFC000] bg-[#181a20]' : 'text-gray-400 hover:text-white'"
        >
          Criar Nova Conta
        </button>
        <button
          @click="auth.closeAuthModal"
          class="px-4 text-gray-400 hover:text-white text-lg"
          aria-label="Fechar"
        >
          ✕
        </button>
      </div>

      <!-- Form Body -->
      <div class="p-6">
        <!-- Logo & Title -->
        <div class="text-center mb-6">
          <div class="w-12 h-12 mx-auto rounded-xl bg-gradient-to-tr from-[#FF9800] to-[#FFC000] flex items-center justify-center font-black text-black text-2xl shadow-lg mb-2">
            G
          </div>
          <h3 class="text-xl font-extrabold text-white">
            {{ tab === 'login' ? 'Bem-vindo de volta!' : 'Cadastre-se no GamesPix' }}
          </h3>
          <p class="text-xs text-gray-400 mt-1">
            {{ tab === 'login' ? 'Acesse seus jogos favoritos e saldo PIX' : 'Ganhe 100% de bônus no seu primeiro depósito' }}
          </p>
        </div>

        <!-- Login Form -->
        <form v-if="tab === 'login'" @submit.prevent="handleLogin" class="space-y-4">
          <div>
            <label class="block text-xs font-bold text-gray-300 mb-1.5">E-mail ou Usuário</label>
            <input
              v-model="loginForm.email"
              type="text"
              required
              placeholder="exemplo@email.com"
              class="w-full bg-[#121317] border border-[#2b2f3a] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#FFC000] transition"
            />
          </div>

          <div>
            <label class="block text-xs font-bold text-gray-300 mb-1.5">Senha</label>
            <input
              v-model="loginForm.password"
              type="password"
              required
              placeholder="••••••••"
              class="w-full bg-[#121317] border border-[#2b2f3a] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#FFC000] transition"
            />
          </div>

          <button
            type="submit"
            :disabled="loading"
            class="w-full py-3 bg-[#FFC000] hover:bg-[#ffd033] text-black font-extrabold text-sm rounded-xl shadow-lg shadow-yellow-500/20 transition transform active:scale-95 disabled:opacity-50"
          >
            {{ loading ? 'Entrando...' : 'Entrar' }}
          </button>
        </form>

        <!-- Register Form -->
        <form v-else @submit.prevent="handleRegister" class="space-y-4">
          <div>
            <label class="block text-xs font-bold text-gray-300 mb-1.5">Nome Completo</label>
            <input
              v-model="registerForm.name"
              type="text"
              required
              placeholder="Seu Nome"
              class="w-full bg-[#121317] border border-[#2b2f3a] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#FFC000] transition"
            />
          </div>

          <div>
            <label class="block text-xs font-bold text-gray-300 mb-1.5">E-mail</label>
            <input
              v-model="registerForm.email"
              type="email"
              required
              placeholder="seu@email.com"
              class="w-full bg-[#121317] border border-[#2b2f3a] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#FFC000] transition"
            />
          </div>

          <div>
            <label class="block text-xs font-bold text-gray-300 mb-1.5">CPF (para recebimento via PIX)</label>
            <input
              v-model="registerForm.cpf"
              @input="formatCpfInput"
              type="text"
              maxlength="14"
              required
              placeholder="000.000.000-00"
              class="w-full bg-[#121317] border border-[#2b2f3a] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#FFC000] transition"
            />
          </div>

          <div>
            <label class="block text-xs font-bold text-gray-300 mb-1.5">WhatsApp / Celular</label>
            <input
              v-model="registerForm.phone"
              @input="formatPhoneInput"
              type="text"
              maxlength="15"
              required
              placeholder="(11) 99999-9999"
              class="w-full bg-[#121317] border border-[#2b2f3a] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#FFC000] transition"
            />
          </div>

          <div>
            <label class="block text-xs font-bold text-gray-300 mb-1.5">Senha</label>
            <input
              v-model="registerForm.password"
              type="password"
              required
              placeholder="Mínimo 6 dígitos"
              class="w-full bg-[#121317] border border-[#2b2f3a] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#FFC000] transition"
            />
          </div>

          <div class="flex items-center gap-2 pt-1">
            <input type="checkbox" id="terms" required class="rounded bg-[#121317] border-[#2b2f3a] text-[#FFC000]" checked />
            <label for="terms" class="text-xs text-gray-400">
              Sou maior de 18 anos e aceito os termos
            </label>
          </div>

          <button
            type="submit"
            :disabled="loading"
            class="w-full py-3 bg-[#FFC000] hover:bg-[#ffd033] text-black font-extrabold text-sm rounded-xl shadow-lg shadow-yellow-500/20 transition transform active:scale-95 disabled:opacity-50"
          >
            {{ loading ? 'Criando Conta...' : 'Criar Conta' }}
          </button>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue';
import { useAuthStore } from '../Stores/auth';

const auth = useAuthStore();
const tab = ref(auth.authModalTab || 'login');
const loading = ref(false);

watch(() => auth.authModalTab, (newTab) => {
  tab.value = newTab;
});

const loginForm = ref({
  email: '',
  password: '',
});

const registerForm = ref({
  name: '',
  email: '',
  cpf: '',
  phone: '',
  password: '',
});

function formatCpfInput(e) {
  let v = e.target.value.replace(/\D/g, '').slice(0, 11);
  if (v.length > 9) {
    v = v.replace(/(\d{3})(\d{3})(\d{3})(\d{1,2})/, '$1.$2.$3-$4');
  } else if (v.length > 6) {
    v = v.replace(/(\d{3})(\d{3})(\d{1,3})/, '$1.$2.$3');
  } else if (v.length > 3) {
    v = v.replace(/(\d{3})(\d{1,3})/, '$1.$2');
  }
  registerForm.value.cpf = v;
}

function formatPhoneInput(e) {
  let v = e.target.value.replace(/\D/g, '').slice(0, 11);
  if (v.length > 10) {
    v = v.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
  } else if (v.length > 6) {
    v = v.replace(/(\d{2})(\d{4,5})/, '($1) $2');
  } else if (v.length > 2) {
    v = v.replace(/(\d{2})(\d{1,})/, '($1) $2');
  }
  registerForm.value.phone = v;
}

async function handleLogin() {
  loading.value = true;
  await auth.login(loginForm.value);
  loading.value = false;
}

async function handleRegister() {
  loading.value = true;
  await auth.register(registerForm.value);
  loading.value = false;
}
</script>
