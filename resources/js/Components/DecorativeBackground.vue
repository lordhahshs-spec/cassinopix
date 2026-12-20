<template>
  <div class="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
    <svg
      class="w-full h-full"
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="dbGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#FFE9B0" />
          <stop offset="45%" stop-color="#FFC000" />
          <stop offset="100%" stop-color="#7A5300" />
        </linearGradient>
        <linearGradient id="dbLine" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#FFC000" stop-opacity="0" />
          <stop offset="25%" stop-color="#FFD75E" />
          <stop offset="75%" stop-color="#FFC000" />
          <stop offset="100%" stop-color="#FFC000" stop-opacity="0" />
        </linearGradient>
        <radialGradient id="dbGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#FFC000" stop-opacity="0.32" />
          <stop offset="100%" stop-color="#FFC000" stop-opacity="0" />
        </radialGradient>
        <symbol id="dbSpark" viewBox="-12 -12 24 24">
          <path
            d="M0 -11 C1.4 -3.5 3.5 -1.4 11 0 C3.5 1.4 1.4 3.5 0 11 C-1.4 3.5 -3.5 1.4 -11 0 C-3.5 -1.4 -1.4 -3.5 0 -11 Z"
            fill="#FFEFB8"
          />
        </symbol>
      </defs>

      <!-- Corner / side glows -->
      <ellipse cx="110" cy="70" rx="380" ry="280" fill="url(#dbGlow)" opacity="0.55" />
      <ellipse cx="1340" cy="120" rx="420" ry="300" fill="url(#dbGlow)" opacity="0.45" />
      <ellipse cx="720" cy="940" rx="620" ry="300" fill="url(#dbGlow)" opacity="0.35" />

      <!-- Filled curved golden ribbons -->
      <path d="M-120 -60 C 220 40 340 210 660 190 C 940 172 1080 40 1560 -60 L 1560 -170 L -120 -170 Z" fill="url(#dbGold)" opacity="0.11" />
      <path d="M-120 300 C 60 420 40 640 -120 800 Z" fill="url(#dbGold)" opacity="0.10" />
      <path d="M1560 40 C 1260 140 1130 320 1200 540 C 1250 700 1420 760 1560 800 Z" fill="url(#dbGold)" opacity="0.12" />
      <path d="M-120 820 C 200 880 340 990 700 1000 C 980 1008 1160 940 1560 1000 L 1560 1090 L -120 1090 Z" fill="url(#dbGold)" opacity="0.13" />

      <!-- Diagonal cut shards in the corners -->
      <polygon points="0,0 270,0 0,220" fill="url(#dbGold)" opacity="0.14" />
      <polyline points="270,0 0,220" fill="none" stroke="#FFD75E" stroke-width="2" opacity="0.5" />
      <polygon points="1440,0 1200,0 1440,200" fill="url(#dbGold)" opacity="0.10" />
      <polygon points="1440,900 1440,660 1190,900" fill="url(#dbGold)" opacity="0.14" />
      <polyline points="1440,660 1190,900" fill="none" stroke="#FFD75E" stroke-width="2" opacity="0.5" />
      <polygon points="0,900 0,720 200,900" fill="url(#dbGold)" opacity="0.10" />

      <!-- Luminous golden lines (glow + core) -->
      <g fill="none" stroke-linecap="round">
        <path d="M-40 250 C 320 300 520 100 900 150 C 1180 185 1310 330 1520 300" stroke="#FFC000" stroke-width="16" opacity="0.08" />
        <path d="M-40 250 C 320 300 520 100 900 150 C 1180 185 1310 330 1520 300" stroke="url(#dbLine)" stroke-width="3" opacity="0.9" />

        <path d="M-40 690 C 280 650 440 820 840 800 C 1120 785 1250 690 1520 740" stroke="#FFC000" stroke-width="16" opacity="0.08" />
        <path d="M-40 690 C 280 650 440 820 840 800 C 1120 785 1250 690 1520 740" stroke="url(#dbLine)" stroke-width="3" opacity="0.9" />

        <path d="M1340 -30 C 1200 200 1330 400 1540 470" stroke="#FFC000" stroke-width="14" opacity="0.08" />
        <path d="M1340 -30 C 1200 200 1330 400 1540 470" stroke="url(#dbLine)" stroke-width="2.5" opacity="0.85" />

        <path d="M-40 520 C 150 560 220 690 70 770" stroke="#FFC000" stroke-width="12" opacity="0.07" />
        <path d="M-40 520 C 150 560 220 690 70 770" stroke="url(#dbLine)" stroke-width="2.5" opacity="0.8" />

        <path d="M-40 120 C 220 150 320 250 420 360" stroke="#FFC000" stroke-width="10" opacity="0.06" />
        <path d="M-40 120 C 220 150 320 250 420 360" stroke="url(#dbLine)" stroke-width="2" opacity="0.75" />
      </g>

      <!-- Sparkles -->
      <g>
        <use href="#dbSpark" x="196" y="96" width="22" height="22" opacity="0.85" />
        <use href="#dbSpark" x="380" y="214" width="14" height="14" opacity="0.7" />
        <use href="#dbSpark" x="1180" y="150" width="18" height="18" opacity="0.8" />
        <use href="#dbSpark" x="1320" y="420" width="12" height="12" opacity="0.65" />
        <use href="#dbSpark" x="240" y="620" width="16" height="16" opacity="0.7" />
        <use href="#dbSpark" x="1060" y="700" width="20" height="20" opacity="0.75" />
        <use href="#dbSpark" x="640" y="120" width="10" height="10" opacity="0.6" />
        <use href="#dbSpark" x="90" y="300" width="12" height="12" opacity="0.6" />
      </g>

      <!-- Small glowing dots -->
      <g fill="#FFE9A8">
        <circle cx="520" cy="260" r="2" opacity="0.7" />
        <circle cx="860" cy="360" r="2.5" opacity="0.6" />
        <circle cx="1240" cy="560" r="2" opacity="0.7" />
        <circle cx="330" cy="460" r="1.8" opacity="0.6" />
        <circle cx="980" cy="180" r="1.8" opacity="0.6" />
        <circle cx="140" cy="640" r="2" opacity="0.55" />
      </g>
    </svg>
  </div>
</template>
