<template>
  <div class="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
    <svg
      class="w-full h-full"
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <!-- Metallic gold fills for the solid ribbons -->
        <linearGradient id="dbGoldFill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#FFE485" />
          <stop offset="35%" stop-color="#FFC000" />
          <stop offset="70%" stop-color="#F2A600" />
          <stop offset="100%" stop-color="#A97400" />
        </linearGradient>
        <linearGradient id="dbGoldFill2" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#FFD75E" />
          <stop offset="45%" stop-color="#FFC000" />
          <stop offset="100%" stop-color="#8E6200" />
        </linearGradient>
        <linearGradient id="dbGoldFill3" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stop-color="#FFCF4A" />
          <stop offset="50%" stop-color="#FFC000" />
          <stop offset="100%" stop-color="#9C6B00" />
        </linearGradient>
        <linearGradient id="dbGloss" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#FFF3C4" stop-opacity="0" />
          <stop offset="45%" stop-color="#FFF6D8" stop-opacity="0.9" />
          <stop offset="100%" stop-color="#FFF3C4" stop-opacity="0" />
        </linearGradient>

        <symbol id="dbSpark" viewBox="-12 -12 24 24">
          <path
            d="M0 -11 C1.4 -3.5 3.5 -1.4 11 0 C3.5 1.4 1.4 3.5 0 11 C-1.4 3.5 -3.5 1.4 -11 0 C-3.5 -1.4 -1.4 -3.5 0 -11 Z"
            fill="#FFEFB8"
          />
        </symbol>
      </defs>

      <!-- Solid golden ribbons (thick start, tapered tip) -->

      <!-- Ribbon 1: top sweep, thick at left -->
      <path
        d="M -80 60 C 200 0 420 30 640 18 C 860 6 1010 -30 1200 30 C 900 26 760 70 560 80 C 380 89 200 90 -80 170 Z"
        fill="url(#dbGoldFill)"
        opacity="0.95"
      />
      <path
        d="M -70 74 C 190 18 400 40 620 30 C 780 22 900 0 1040 14"
        fill="none"
        stroke="url(#dbGloss)"
        stroke-width="3"
        stroke-linecap="round"
        opacity="0.75"
      />

      <!-- Ribbon 2: bottom-left sweep, thick at left -->
      <path
        d="M -80 820 C 180 760 340 800 540 812 C 740 824 880 770 1040 820 C 860 838 700 862 500 858 C 320 854 160 890 -80 970 Z"
        fill="url(#dbGoldFill2)"
        opacity="0.95"
      />
      <path
        d="M -70 838 C 170 780 320 812 520 826 C 700 838 840 792 980 812"
        fill="none"
        stroke="url(#dbGloss)"
        stroke-width="3"
        stroke-linecap="round"
        opacity="0.7"
      />

      <!-- Ribbon 3: right side, thick at top, tapering down -->
      <path
        d="M 1520 20 C 1420 110 1360 230 1362 360 C 1364 460 1390 540 1440 600 C 1420 520 1404 440 1420 350 C 1436 250 1480 160 1560 90 Z"
        fill="url(#dbGoldFill3)"
        opacity="0.95"
      />
      <path
        d="M 1528 46 C 1446 130 1396 240 1394 356 C 1392 430 1404 494 1428 548"
        fill="none"
        stroke="url(#dbGloss)"
        stroke-width="2.5"
        stroke-linecap="round"
        opacity="0.7"
      />

      <!-- Ribbon 4: bottom-right, thick at corner, tapering up-left -->
      <path
        d="M 1520 900 C 1380 830 1280 780 1220 690 C 1170 615 1180 540 1260 480 C 1230 560 1250 620 1300 680 C 1350 740 1440 800 1560 840 Z"
        fill="url(#dbGoldFill2)"
        opacity="0.95"
      />
      <path
        d="M 1508 872 C 1392 812 1300 762 1250 686 C 1218 638 1216 588 1240 542"
        fill="none"
        stroke="url(#dbGloss)"
        stroke-width="2.5"
        stroke-linecap="round"
        opacity="0.7"
      />

      <!-- Ribbon 5: small top-left arc, thick at corner, tapering inward -->
      <path
        d="M -80 -40 C 120 10 230 70 320 160 C 250 118 150 84 40 74 C -10 70 -50 76 -80 90 Z"
        fill="url(#dbGoldFill)"
        opacity="0.9"
      />

      <!-- Small light details only -->
      <g>
        <use href="#dbSpark" x="1180" y="60" width="16" height="16" opacity="0.75" />
        <use href="#dbSpark" x="1050" y="790" width="14" height="14" opacity="0.65" />
        <use href="#dbSpark" x="1390" y="580" width="12" height="12" opacity="0.6" />
        <use href="#dbSpark" x="1280" y="500" width="12" height="12" opacity="0.6" />
        <use href="#dbSpark" x="330" y="180" width="10" height="10" opacity="0.5" />
      </g>
    </svg>
  </div>
</template>
