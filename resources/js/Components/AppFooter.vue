<template>
  <footer class="casino-footer relative z-10 border-t border-[#1d1f27] shadow-[0_-12px_40px_-20px_rgba(255,192,0,0.25)] mt-8 sm:mt-10 text-gray-400 text-xs">
    <!-- Golden ornamental top divider -->
    <OrnamentDivider class="opacity-90" />
    <div class="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-2 pb-6 sm:pb-8 space-y-5">
      <!-- Top: Brand & essential links -->
      <div class="flex flex-col sm:flex-row items-center justify-between gap-4">
        <router-link to="/" class="flex items-center gap-2.5 group">
          <img src="/assets/images/logo.png" alt="PlayCassino" class="h-8 w-auto object-contain" />
        </router-link>

        <nav class="flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-[11px] sm:text-xs font-semibold">
          <router-link to="/promotions" class="hover:text-[#FFC000] transition">Promoções</router-link>
          <router-link to="/vip" class="hover:text-[#FFC000] transition">VIP</router-link>
          <router-link to="/affiliates" class="hover:text-[#FFC000] transition">Afiliados</router-link>
          <a href="#" class="hover:text-[#FFC000] transition">Termos</a>
          <a href="#" class="hover:text-[#FFC000] transition">Jogo Responsável</a>
        </nav>
      </div>

      <!-- Legal disclaimer (discreto) -->
      <div class="pt-4 border-t border-[#1d1f27] text-center text-gray-500 text-[11px] space-y-1">
        <p>Proibido para menores de 18 anos. Jogue com responsabilidade.</p>
        <p>© 2025 PlayCassino Entertainment. Todos os direitos reservados.</p>
      </div>
    </div>
  </footer>
</template>

<script setup>
import OrnamentDivider from './OrnamentDivider.vue';
</script>
