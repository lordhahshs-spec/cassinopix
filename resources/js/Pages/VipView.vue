<template>
  <div class="max-w-4xl mx-auto space-y-8">
    <!-- VIP Banner Hero -->
    <div class="relative overflow-hidden rounded-3xl bg-gradient-to-r from-amber-950 via-[#2f1b0a] to-[#1e1005] border border-amber-500/20 p-8 text-center space-y-3">
      <span class="inline-block px-3 py-1 rounded-full text-xs font-black bg-amber-500/20 text-amber-300 border border-amber-500/30 uppercase tracking-wider">
        👑 CLUBE VIP PLAYCASSINO
      </span>
      <h2 class="text-3xl sm:text-4xl font-black text-white">Suba de Nível e Ganhe Recompensas</h2>
      <p class="text-xs sm:text-sm text-gray-300 max-w-xl mx-auto">
        A cada aposta realizada você acumula pontos XP para desbloquear saques prioritários, cashback semanal e gerente dedicado.
      </p>
    </div>

    <!-- Levels Grid -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <!-- Bronze -->
      <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-5 space-y-3 text-center">
        <div class="w-12 h-12 mx-auto rounded-full bg-amber-800/30 text-amber-600 flex items-center justify-center text-2xl font-black">
          🥉
        </div>
        <h4 class="font-extrabold text-white text-base">VIP Bronze</h4>
        <p class="text-xs text-gray-400">Nível inicial para todos os apostadores registrados.</p>
        <ul class="text-xs text-gray-300 space-y-1.5 text-left pt-2 border-t border-[#262832]">
          <li>✓ Suporte 24 horas</li>
          <li>✓ Saques via PIX</li>
          <li>✓ 1 giro diário na roleta</li>
        </ul>
      </div>

      <!-- Prata -->
      <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-5 space-y-3 text-center">
        <div class="w-12 h-12 mx-auto rounded-full bg-gray-400/20 text-gray-300 flex items-center justify-center text-2xl font-black">
          🥈
        </div>
        <h4 class="font-extrabold text-white text-base">VIP Prata</h4>
        <p class="text-xs text-gray-400">A partir de R$ 1.000 em apostas acumuladas.</p>
        <ul class="text-xs text-gray-300 space-y-1.5 text-left pt-2 border-t border-[#262832]">
          <li>✓ Cashback 3% semanal</li>
          <li>✓ 3 giros diários na roleta</li>
          <li>✓ Bônus de aniversário</li>
        </ul>
      </div>

      <!-- Ouro -->
      <div class="bg-[#181a20] border border-amber-500/40 rounded-2xl p-5 space-y-3 text-center relative shadow-lg shadow-amber-500/10">
        <span class="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-[#FFC000] text-black text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full">
          POPULAR
        </span>
        <div class="w-12 h-12 mx-auto rounded-full bg-yellow-500/20 text-yellow-400 flex items-center justify-center text-2xl font-black">
          🥇
        </div>
        <h4 class="font-extrabold text-white text-base">VIP Ouro</h4>
        <p class="text-xs text-gray-400">A partir de R$ 5.000 em apostas acumuladas.</p>
        <ul class="text-xs text-gray-300 space-y-1.5 text-left pt-2 border-t border-[#262832]">
          <li>✓ Cashback 7% semanal</li>
          <li>✓ Saques prioritários</li>
          <li>✓ 5 giros diários na roleta</li>
        </ul>
      </div>

      <!-- Diamante -->
      <div class="bg-[#181a20] border border-cyan-500/30 rounded-2xl p-5 space-y-3 text-center shadow-lg shadow-cyan-500/10">
        <div class="w-12 h-12 mx-auto rounded-full bg-cyan-500/20 text-cyan-400 flex items-center justify-center text-2xl font-black">
          💎
        </div>
        <h4 class="font-extrabold text-white text-base">VIP Diamante</h4>
        <p class="text-xs text-gray-400">Para membros de alto volume e convidados.</p>
        <ul class="text-xs text-gray-300 space-y-1.5 text-left pt-2 border-t border-[#262832]">
          <li>✓ Gerente VIP exclusivo</li>
          <li>✓ Cashback 12% semanal</li>
          <li>✓ Limite de saque ilimitado</li>
        </ul>
      </div>
    </div>
  </div>
</template>
