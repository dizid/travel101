<!-- Home hero drawing (T-1270): a beach morning with a longtail boat and an elephant ready to go.
     Same style as src/assets/stickers (gold + ink, thick outlines). Decorative, so hidden from screen readers. -->
<template>
  <svg viewBox="0 0 640 440" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
    <defs>
      <clipPath id="hero-scene-frame"><rect width="640" height="440" rx="44" /></clipPath>
      <linearGradient id="hero-scene-sky" x1="0" y1="0" x2="0" y2="1">
        <stop stop-color="#ffd9a8" />
        <stop offset="1" stop-color="#fff1dc" />
      </linearGradient>
    </defs>
    <g clip-path="url(#hero-scene-frame)" stroke-linecap="round" stroke-linejoin="round">
      <rect width="640" height="270" fill="url(#hero-scene-sky)" />

      <!-- Sun and clouds -->
      <circle cx="330" cy="118" r="82" fill="#ffe9b8" />
      <circle cx="330" cy="118" r="54" fill="#fbbf24" />
      <path d="M452 74q4-20 24-18 8-18 28-12 16 4 16 20 20-2 20 14H446q-4 0 6-4Z" fill="#fffaf1" />
      <path d="M196 62q3-14 17-12 7-12 20-8 11 4 11 14 14-1 14 10h-66q-2-1 4-4Z" fill="#fffaf1" />
      <path d="M420 146q8-9 15 0 8-9 15 0M462 124q6-7 12 0 6-7 12 0" stroke="#1c1917" stroke-width="3.5" />

      <!-- Limestone islands -->
      <path d="M470 262q-4-70 22-96 12-14 26 2 12-34 34-28 24 4 28 46 20-4 28 24 6 24 6 52Z" fill="#7cc7b6" />
      <path d="M500 262q0-40 14-58M556 262q4-50-4-82M590 262q2-20-4-36" stroke="#5aae9c" stroke-width="5" />
      <path d="M196 262q-2-40 16-58 12-12 24 4 16-10 24 12 8 18 8 42Z" fill="#a5dccf" />

      <!-- Sea -->
      <path d="M0 256H640V380H0Z" fill="#9fe0d6" />
      <path d="M282 274h96M262 290h44M352 292h50M470 282h40M540 298h62M180 282h46" stroke="#e9fbf7" stroke-width="5" />

      <!-- Longtail boat with its flower garland -->
      <g stroke="#1c1917" stroke-width="5">
        <path d="M598 292l34 22" />
        <path d="M402 262q14 46 46 54h122q22-6 32-32-60 10-112 2-52-8-88-24Z" fill="#f59e0b" />
        <path d="M424 290q60 20 166 14" stroke="#fef3c7" stroke-width="5" />
        <path d="M478 282v-38M560 288v-44" />
        <path d="M466 246q54-26 106 0Z" fill="#fef3c7" />
      </g>
      <path d="M402 262q12 8 15 21" stroke="#f472b6" stroke-width="9" />
      <path d="M406 270l-6 24M411 274l0 26" stroke="#f97316" stroke-width="5" />
      <path d="M430 330q18-8 36 0t36 0 36 0 36 0" stroke="#e9fbf7" stroke-width="5" />

      <!-- Beach -->
      <path d="M0 352q120-50 270-18 150 32 370 14V440H0Z" fill="#fde3b0" />
      <path d="M0 352q120-50 270-18 150 32 370 14" stroke="#fffaf1" stroke-width="9" />
      <path d="M420 398h14M462 414h10M590 388h12M60 420h14M368 420h10" stroke="#e8bf7c" stroke-width="5" />

      <!-- Palm tree -->
      <ellipse cx="68" cy="384" rx="46" ry="11" fill="#efc98c" />
      <g stroke="#1c1917" stroke-width="5">
        <path d="M58 384q22-96 8-190l20-4q22 100 4 194Z" fill="#e0a96d" />
        <path d="M72 340l24-2M78 300l20-3M78 262l17-4M74 226l16-5" stroke-width="4" />
        <path d="M76 194Q30 150-16 190q44-6 58 12 18-10 34-8Z" fill="#5fbf8f" />
        <path d="M76 194Q60 120 0 122q34 14 40 38 20 10 36 34Z" fill="#7fd0a4" />
        <path d="M78 194Q84 116 150 112q-32 18-34 42-24 12-38 40Z" fill="#5fbf8f" />
        <path d="M78 194Q124 146 176 186q-46-4-60 14-20-10-38-6Z" fill="#7fd0a4" />
        <circle cx="70" cy="204" r="10" fill="#b45309" />
        <circle cx="90" cy="205" r="10" fill="#b45309" />
      </g>

      <!-- Elephant with a backpack, trunk up -->
      <g transform="translate(232 410)" stroke="#1c1917" stroke-width="5">
        <ellipse cx="4" cy="-1" rx="98" ry="9" fill="#efc98c" stroke="none" />
        <path d="M-70-88q-20 8-16 34" />
        <rect x="-36" y="-48" width="26" height="46" rx="9" fill="#b3c3d1" />
        <rect x="30" y="-48" width="26" height="46" rx="9" fill="#b3c3d1" />
        <rect x="-60" y="-50" width="28" height="50" rx="10" fill="#cddae4" />
        <rect x="6" y="-50" width="28" height="50" rx="10" fill="#cddae4" />
        <path d="M100-108q40 8 40-30 0-20-14-26" stroke-width="27" />
        <ellipse cx="-4" cy="-80" rx="72" ry="48" fill="#cddae4" />
        <rect x="-52" y="-176" width="66" height="20" rx="10" fill="#fef3c7" />
        <rect x="-50" y="-160" width="62" height="56" rx="16" fill="#f97316" />
        <rect x="-38" y="-138" width="38" height="24" rx="8" fill="#fbbf24" stroke-width="4" />
        <circle cx="70" cy="-112" r="40" fill="#cddae4" />
        <path d="M96-108q44 8 44-30 0-20-14-26" stroke="#cddae4" stroke-width="17" />
        <path d="M44-142q-34-4-36 32 0 34 28 36 20-8 20-36 0-22-12-32Z" fill="#f9c9b6" />
        <path d="M76-122q6-8 13 0" stroke-width="4.5" />
        <path d="M76-86q12 8 22-2" stroke-width="4.5" />
        <circle cx="74" cy="-102" r="7" fill="#f9a8a0" stroke="none" />
      </g>
      <path d="M392 236q-9-9-3-16 6-5 10 3 4-8 10-3 6 7-3 16l-7 6Z" fill="#f472b6" transform="translate(-20 -12)" />

      <!-- Crab -->
      <g transform="translate(524 404)" stroke="#1c1917" stroke-width="4">
        <path d="M-22 8l-10 8M22 8l10 8M-16 13l-6 9M16 13l6 9M-22-4l-12-10M22-4l12-10" />
        <ellipse rx="25" ry="16" fill="#fb7185" />
        <path d="M-8 5q8 6 16 0" stroke-width="3" />
        <circle cx="-8" cy="-4" r="2.5" fill="#1c1917" stroke="none" /><circle cx="8" cy="-4" r="2.5" fill="#1c1917" stroke="none" />
      </g>
    </g>
  </svg>
</template>
