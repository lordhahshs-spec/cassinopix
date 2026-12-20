<template>
  <div class="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
    <svg
      class="w-full h-full"
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="dbFlowH" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#FFC000" stop-opacity="0" />
          <stop offset="0.18" stop-color="#FFC000" stop-opacity="0.55" />
          <stop offset="0.5" stop-color="#FFE49B" stop-opacity="1" />
          <stop offset="0.82" stop-color="#FFC000" stop-opacity="0.55" />
          <stop offset="1" stop-color="#FFC000" stop-opacity="0" />
        </linearGradient>
        <linearGradient id="dbFlowV" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#FFC000" stop-opacity="0" />
          <stop offset="0.2" stop-color="#FFC000" stop-opacity="0.55" />
          <stop offset="0.55" stop-color="#FFE49B" stop-opacity="1" />
          <stop offset="0.85" stop-color="#FFC000" stop-opacity="0.5" />
          <stop offset="1" stop-color="#FFC000" stop-opacity="0" />
        </linearGradient>
        <radialGradient id="dbBloom" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#FFD75E" stop-opacity="0.30" />
          <stop offset="45%" stop-color="#FFC000" stop-opacity="0.10" />
          <stop offset="100%" stop-color="#FFC000" stop-opacity="0" />
        </radialGradient>
        <filter id="dbBlurBig" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="18" />
        </filter>
        <filter id="dbBlurMed" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="7" />
        </filter>

        <!-- Flowing ribbon paths -->
        <path id="dbR1" d="M -80 110 C 240 30 420 300 760 258 C 1060 220 1180 30 1540 80" />
        <path id="dbR2" d="M -80 770 C 250 700 360 860 760 820 C 1110 785 1190 610 1540 690" />
        <path id="dbR3" d="M 1520 20 C 1230 170 1200 350 1330 520 C 1395 605 1465 660 1545 700" />
        <path id="dbR4" d="M -60 330 C 130 330 230 440 150 560 C 120 605 70 625 20 640" />
        <path id="dbR5" d="M -60 -20 C 190 60 280 170 430 250" />
        <path id="dbR6" d="M 1540 300 C 1320 300 1230 380 1260 470" />

        <symbol id="dbSpark" viewBox="-12 -12 24 24">
          <path
            d="M0 -11 C1.4 -3.5 3.5 -1.4 11 0 C3.5 1.4 1.4 3.5 0 11 C-1.4 3.5 -3.5 1.4 -11 0 C-3.5 -1.4 -1.4 -3.5 0 -11 Z"
            fill="#FFEFB8"
          />
        </symbol>
      </defs>

      <!-- Soft corner blooms -->
      <ellipse cx="130" cy="60" rx="420" ry="300" fill="url(#dbBloom)" opacity="0.65" />
      <ellipse cx="1330" cy="90" rx="460" ry="320" fill="url(#dbBloom)" opacity="0.55" />
      <ellipse cx="720" cy="930" rx="680" ry="320" fill="url(#dbBloom)" opacity="0.4" />

      <!-- Flowing light ribbons: soft glow + gradient ribbon + bright core -->
      <g fill="none" stroke-linecap="round">
        <!-- R1 top sweep -->
        <use href="#dbR1" stroke="#FFB300" stroke-width="48" opacity="0.10" filter="url(#dbBlurBig)" />
        <use href="#dbR1" stroke="url(#dbFlowH)" stroke-width="14" opacity="0.5" />
        <use href="#dbR1" stroke="#FFE9A8" stroke-width="3" opacity="0.85" />

        <!-- R2 bottom sweep -->
        <use href="#dbR2" stroke="#FFB300" stroke-width="48" opacity="0.10" filter="url(#dbBlurBig)" />
        <use href="#dbR2" stroke="url(#dbFlowH)" stroke-width="14" opacity="0.5" />
        <use href="#dbR2" stroke="#FFE9A8" stroke-width="3" opacity="0.85" />

        <!-- R3 right side S curve -->
        <use href="#dbR3" stroke="#FFB300" stroke-width="42" opacity="0.10" filter="url(#dbBlurBig)" />
        <use href="#dbR3" stroke="url(#dbFlowV)" stroke-width="12" opacity="0.5" />
        <use href="#dbR3" stroke="#FFE9A8" stroke-width="2.5" opacity="0.8" />

        <!-- R4 left lower arc -->
        <use href="#dbR4" stroke="#FFB300" stroke-width="34" opacity="0.10" filter="url(#dbBlurMed)" />
        <use href="#dbR4" stroke="url(#dbFlowV)" stroke-width="10" opacity="0.5" />
        <use href="#dbR4" stroke="#FFE9A8" stroke-width="2.2" opacity="0.8" />

        <!-- R5 top-left arc -->
        <use href="#dbR5" stroke="#FFB300" stroke-width="30" opacity="0.10" filter="url(#dbBlurMed)" />
        <use href="#dbR5" stroke="url(#dbFlowH)" stroke-width="10" opacity="0.45" />
        <use href="#dbR5" stroke="#FFE9A8" stroke-width="2.2" opacity="0.78" />

        <!-- R6 right upper arc -->
        <use href="#dbR6" stroke="#FFB300" stroke-width="28" opacity="0.09" filter="url(#dbBlurMed)" />
        <use href="#dbR6" stroke="url(#dbFlowH)" stroke-width="9" opacity="0.45" />
        <use href="#dbR6" stroke="#FFE9A8" stroke-width="2" opacity="0.75" />
      </g>

      <!-- Elegant sparkles -->
      <g>
        <use href="#dbSpark" x="300" y="120" width="18" height="18" opacity="0.8" />
        <use href="#dbSpark" x="1080" y="150" width="16" height="16" opacity="0.75" />
        <use href="#dbSpark" x="1320" y="470" width="12" height="12" opacity="0.65" />
        <use href="#dbSpark" x="560" y="250" width="11" height="11" opacity="0.6" />
        <use href="#dbSpark" x="230" y="600" width="13" height="13" opacity="0.65" />
        <use href="#dbSpark" x="1010" y="700" width="16" height="16" opacity="0.7" />
      </g>
    </svg>
  </div>
</template>
