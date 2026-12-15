<template>
  <footer class="bg-[#0e0f12] border-t border-[#1d1f27] mt-16 text-gray-400 text-xs">
    <div class="max-w-7xl mx-auto px-4 py-12 space-y-8">
      <!-- Top: Brand & summary -->
      <div class="flex flex-col md:flex-row items-center justify-between gap-6 pb-8 border-b border-[#1d1f27]">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-[#FFC000] flex items-center justify-center font-black text-black text-xl">
            G
          </div>
          <div>
            <h3 class="text-white font-extrabold text-base tracking-wider">GAMES<span class="text-[#FFC000]">PIX</span></h3>
            <p class="text-xs text-gray-500">O melhor cassino e casa de apostas online com saques via PIX.</p>
          </div>
        </div>

        <!-- Badges -->
        <div class="flex items-center gap-4">
          <div class="flex items-center gap-1.5 bg-[#171920] px-3 py-1.5 rounded-lg border border-[#232733]">
            <span class="text-base">🔒</span>
            <span class="text-[11px] font-bold text-gray-300">SSL 256-Bit</span>
          </div>
          <div class="flex items-center gap-1.5 bg-[#171920] px-3 py-1.5 rounded-lg border border-[#232733]">
            <span class="text-base">⚡</span>
            <span class="text-[11px] font-bold text-gray-300">PIX Instantâneo</span>
          </div>
          <div class="flex items-center gap-1.5 bg-[#171920] px-3 py-1.5 rounded-lg border border-[#232733]">
            <span class="text-base">🔞</span>
            <span class="text-[11px] font-bold text-gray-300">+18 Anos</span>
          </div>
        </div>
      </div>

      <!-- Links Grid -->
      <div class="grid grid-cols-2 md:grid-cols-4 gap-8">
        <div>
          <h4 class="font-bold text-white text-sm mb-3">Jogos Populares</h4>
          <ul class="space-y-2">
            <li><router-link to="/casino?provider=PGSOFT" class="hover:text-[#FFC000]">Fortune Tiger</router-link></li>
            <li><router-link to="/casino?provider=PGSOFT" class="hover:text-[#FFC000]">Fortune Ox</router-link></li>
            <li><router-link to="/casino?provider=PRAGMATICGS" class="hover:text-[#FFC000]">Gates of Olympus</router-link></li>
            <li><router-link to="/casino?provider=PRAGMATICGS" class="hover:text-[#FFC000]">Sweet Bonanza</router-link></li>
          </ul>
        </div>

        <div>
          <h4 class="font-bold text-white text-sm mb-3">Plataforma</h4>
          <ul class="space-y-2">
            <li><router-link to="/promotions" class="hover:text-[#FFC000]">Bônus & Promoções</router-link></li>
            <li><router-link to="/vip" class="hover:text-[#FFC000]">Clube VIP</router-link></li>
            <li><router-link to="/affiliates" class="hover:text-[#FFC000]">Programa de Afiliados</router-link></li>
            <li><a href="#" class="hover:text-[#FFC000]">Termos e Condições</a></li>
          </ul>
        </div>

        <div>
          <h4 class="font-bold text-white text-sm mb-3">Segurança & Suporte</h4>
          <ul class="space-y-2">
            <li><span class="text-gray-300">suporte@gamespix.com</span></li>
            <li><a href="#" class="hover:text-[#FFC000]">Jogo Responsável</a></li>
            <li><a href="#" class="hover:text-[#FFC000]">Política de Privacidade</a></li>
            <li><a href="#" class="hover:text-[#FFC000]">Autoexclusão</a></li>
          </ul>
        </div>

        <div>
          <h4 class="font-bold text-white text-sm mb-3">Métodos de Pagamento</h4>
          <div class="bg-[#15171e] p-3 rounded-xl border border-[#232733] space-y-2">
            <div class="flex items-center gap-2">
              <span class="text-emerald-400 font-black">PIX</span>
              <span class="text-[11px] text-gray-300">Depósito & Saque Imediato</span>
            </div>
            <p class="text-[11px] text-gray-500">Transações 100% seguras com compensação bancária em segundos.</p>
          </div>
        </div>
      </div>

      <!-- Legal disclaimer -->
      <div class="pt-6 border-t border-[#1d1f27] text-center text-gray-500 text-[11px] space-y-2">
        <p>Apostas esportivas e jogos de cassino online são estritamente proibidos para menores de 18 anos. Jogue com responsabilidade.</p>
        <p>© 2025 GamesPix Entertainment. Todos os direitos reservados.</p>
      </div>
    </div>
  </footer>
</template>
