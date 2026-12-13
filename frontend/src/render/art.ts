// Placeholder vector art for SNOWGLOBE. Every piece is an SVG string rasterised at load,
// sized for a 200 x 200 symbol cell. Final painted art replaces these files one for one
// (see docs/ART_PROMPTS.md); the game code only refers to the keys.

const wrap = (inner: string, w = 200, h = 200) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${inner}</svg>`;

const glassDefs = (id: string, a: string, b: string, c: string) => `
  <defs>
    <radialGradient id="${id}" cx="38%" cy="32%" r="70%">
      <stop offset="0" stop-color="${a}"/><stop offset="0.45" stop-color="${b}"/><stop offset="1" stop-color="${c}"/>
    </radialGradient>
    <linearGradient id="${id}brass" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffe9a8"/><stop offset="0.5" stop-color="#d0a046"/><stop offset="1" stop-color="#7a4f12"/>
    </linearGradient>
  </defs>`;

/** A frosted glass marble (low symbols). */
const marble = (id: string, a: string, b: string, c: string, swirl: string) =>
  wrap(`${glassDefs(id, a, b, c)}
    <circle cx="100" cy="104" r="70" fill="rgba(0,0,0,0.25)"/>
    <circle cx="100" cy="98" r="70" fill="url(#${id})" stroke="rgba(255,255,255,0.65)" stroke-width="3"/>
    <path d="M52 112 C 72 60, 128 150, 150 84" fill="none" stroke="${swirl}" stroke-width="10" stroke-linecap="round" opacity="0.75"/>
    <path d="M60 80 C 90 118, 118 52, 142 120" fill="none" stroke="rgba(255,255,255,0.35)" stroke-width="5" stroke-linecap="round"/>
    <ellipse cx="76" cy="66" rx="22" ry="12" fill="rgba(255,255,255,0.7)" transform="rotate(-30 76 66)"/>
    <circle cx="128" cy="132" r="5" fill="rgba(255,255,255,0.6)"/>`);

const badge = (id: string, inner: string, rim = '#d9f2ff') =>
  wrap(`${glassDefs(id, '#ffffff', '#cfe8ff', '#6b8fc4')}
    <circle cx="100" cy="100" r="84" fill="rgba(10,20,50,0.55)" stroke="${rim}" stroke-width="5"/>
    <circle cx="100" cy="100" r="76" fill="none" stroke="rgba(255,255,255,0.25)" stroke-width="2"/>
    ${inner}
    <ellipse cx="70" cy="48" rx="34" ry="12" fill="rgba(255,255,255,0.28)" transform="rotate(-24 70 48)"/>`);

export const SYMBOL_SVG: Record<string, () => string> = {
  // High: clockwork robin
  H1: () =>
    badge(
      'h1',
      `<ellipse cx="96" cy="112" rx="46" ry="38" fill="#8a5a3a"/>
       <ellipse cx="88" cy="122" rx="30" ry="24" fill="#e2502f"/>
       <circle cx="128" cy="84" r="24" fill="#8a5a3a"/>
       <circle cx="134" cy="80" r="5" fill="#111"/><circle cx="135" cy="79" r="1.6" fill="#fff"/>
       <path d="M150 86 L170 90 L150 95 Z" fill="#f2b33d"/>
       <path d="M54 104 L22 92 L40 120 Z" fill="#6b4329"/>
       <circle cx="98" cy="108" r="14" fill="url(#h1brass)" stroke="#5b3a0c" stroke-width="2"/>
       <path d="M98 98 v20 M88 108 h20" stroke="#5b3a0c" stroke-width="3"/>
       <path d="M86 150 v16 M104 150 v16" stroke="url(#h1brass)" stroke-width="5"/>`,
      '#ffd27a',
    ),
  // High: brass winding key
  H2: () =>
    badge(
      'h2',
      `<g transform="rotate(-35 100 100)">
         <circle cx="100" cy="58" r="30" fill="none" stroke="url(#h2brass)" stroke-width="14"/>
         <circle cx="74" cy="76" r="22" fill="none" stroke="url(#h2brass)" stroke-width="12"/>
         <circle cx="126" cy="76" r="22" fill="none" stroke="url(#h2brass)" stroke-width="12"/>
         <rect x="92" y="88" width="16" height="80" rx="5" fill="url(#h2brass)"/>
         <rect x="108" y="140" width="22" height="10" fill="url(#h2brass)"/><rect x="108" y="156" width="16" height="10" fill="url(#h2brass)"/>
       </g>`,
      '#ffd27a',
    ),
  // High: music box
  H3: () =>
    badge(
      'h3',
      `<rect x="44" y="92" width="112" height="62" rx="8" fill="#5a2a5f" stroke="url(#h3brass)" stroke-width="5"/>
       <path d="M40 92 L58 54 L142 54 L160 92 Z" fill="#7b3d82" stroke="url(#h3brass)" stroke-width="5"/>
       <circle cx="100" cy="122" r="11" fill="url(#h3brass)"/>
       <path d="M100 38 v-14" stroke="#fff" stroke-width="3"/>
       <circle cx="100" cy="44" r="7" fill="#ffe6f2"/>
       <path d="M128 36 q8 -12 16 -2 M138 26 v20" stroke="#ffe6f2" stroke-width="4" fill="none"/>`,
      '#ffd27a',
    ),
  // High: tiny lighthouse
  H4: () =>
    badge(
      'h4',
      `<path d="M78 160 L88 66 L112 66 L122 160 Z" fill="#f4f1ea"/>
       <path d="M82 128 L118 128 L120 144 L80 144 Z M85 96 L115 96 L117 110 L83 110 Z" fill="#d23b3b"/>
       <rect x="84" y="48" width="32" height="20" rx="4" fill="#ffe27a" stroke="#333" stroke-width="3"/>
       <path d="M80 48 L100 30 L120 48 Z" fill="#d23b3b"/>
       <path d="M116 56 L176 40 L176 74 Z" fill="rgba(255,236,150,0.55)"/>
       <rect x="62" y="158" width="76" height="10" rx="4" fill="#5d6f88"/>`,
    ),
  // High: glass sleigh-bell
  H5: () =>
    badge(
      'h5',
      `<circle cx="100" cy="108" r="46" fill="url(#h5)" stroke="#e8f6ff" stroke-width="3"/>
       <rect x="60" y="102" width="80" height="8" rx="4" fill="rgba(255,255,255,0.5)"/>
       <path d="M86 130 q14 14 28 0" stroke="#30508a" stroke-width="6" fill="none"/>
       <circle cx="100" cy="60" r="9" fill="none" stroke="url(#h5brass)" stroke-width="5"/>
       <path d="M70 64 q-24 -12 -18 -34 q20 4 26 26 Z M130 64 q24 -12 18 -34 q-20 4 -26 26 Z" fill="#2f8a52"/>
       <circle cx="100" cy="66" r="7" fill="#d23b3b"/>`,
    ),
  // Low: frosted glass marbles
  L1: () => marble('l1', '#ffd0d0', '#e0374a', '#5e0d1c', '#ffeef0'),
  L2: () => marble('l2', '#d6ffe2', '#2fae62', '#0b4a24', '#f0fff4'),
  L3: () => marble('l3', '#d7e8ff', '#3a74e0', '#0d2560', '#eef4ff'),
  L4: () => marble('l4', '#fff0cc', '#e5a02a', '#6a3d05', '#fff7e6'),
  // Glass Wild: a clear glass shard star with "WILD"
  W: () =>
    wrap(`${glassDefs('w', '#ffffff', '#bfe9ff', '#3c7dc8')}
      <circle cx="100" cy="100" r="90" fill="rgba(140,210,255,0.25)"/>
      <path d="M100 8 L122 74 L192 76 L136 116 L156 186 L100 144 L44 186 L64 116 L8 76 L78 74 Z"
        fill="url(#w)" stroke="#ffffff" stroke-width="4" stroke-linejoin="round"/>
      <path d="M100 8 L100 144 M8 76 L136 116 M192 76 L64 116" stroke="rgba(255,255,255,0.45)" stroke-width="2"/>
      <rect x="40" y="86" width="120" height="36" rx="10" fill="rgba(8,24,60,0.78)" stroke="#bfe9ff" stroke-width="2"/>
      <text x="100" y="113" text-anchor="middle" font-family="Fredoka Variable, Arial Rounded MT Bold, sans-serif" font-size="28" font-weight="700" fill="#ffffff" letter-spacing="3">WILD</text>`),
  // Snow Globe scatter
  S: () =>
    wrap(`${glassDefs('s', '#ffffff', '#d8f0ff', '#6fa6d6')}
      <defs><linearGradient id="sbase" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b0332f"/><stop offset="1" stop-color="#5a1010"/></linearGradient></defs>
      <path d="M44 150 L156 150 L170 188 L30 188 Z" fill="url(#sbase)" stroke="url(#sbrass)" stroke-width="4"/>
      <circle cx="100" cy="88" r="72" fill="url(#s)" stroke="#ffffff" stroke-width="4" opacity="0.95"/>
      <path d="M58 132 q42 -24 84 0 v12 h-84 Z" fill="#ffffff"/>
      <path d="M100 76 L84 112 L116 112 Z" fill="#2f7a4c"/><path d="M100 60 L88 90 L112 90 Z" fill="#3a9a5f"/>
      <circle cx="100" cy="58" r="4" fill="#ffe27a"/>
      ${[[70, 60], [130, 70], [80, 96], [124, 104], [110, 44], [64, 110], [140, 92]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.2" fill="#fff"/>`).join('')}
      <ellipse cx="70" cy="46" rx="22" ry="10" fill="rgba(255,255,255,0.75)" transform="rotate(-30 70 46)"/>
      <text x="100" y="180" text-anchor="middle" font-family="Fredoka Variable, Arial Rounded MT Bold, sans-serif" font-size="20" font-weight="700" fill="#ffe9a8" letter-spacing="2">BONUS</text>`),
};

export const SYMBOL_NAMES: Record<string, string> = {
  H1: 'Clockwork Robin',
  H2: 'Brass Winding Key',
  H3: 'Music Box',
  H4: 'Tiny Lighthouse',
  H5: 'Glass Sleigh-Bell',
  L1: 'Ruby Marble',
  L2: 'Emerald Marble',
  L3: 'Sapphire Marble',
  L4: 'Amber Marble',
  W: 'Glass Wild',
  S: 'Snow Globe',
};

/** Wren, the Globe Keeper, full body (placeholder silhouette painting), 520 x 900. */
export const HERO_SVG = () =>
  wrap(
    `<defs>
      <linearGradient id="coat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f5d7c"/><stop offset="1" stop-color="#173246"/></linearGradient>
      <linearGradient id="brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe9a8"/><stop offset="0.5" stop-color="#d0a046"/><stop offset="1" stop-color="#7a4f12"/></linearGradient>
      <radialGradient id="lamp" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff6c8"/><stop offset="0.4" stop-color="#ffcf5a" stop-opacity="0.8"/><stop offset="1" stop-color="#ffb030" stop-opacity="0"/></radialGradient>
    </defs>
    <ellipse cx="250" cy="880" rx="170" ry="18" fill="rgba(0,0,0,0.35)"/>
    <!-- lantern pole -->
    <rect x="410" y="120" width="12" height="760" rx="6" fill="url(#brass)"/>
    <circle cx="416" cy="96" r="90" fill="url(#lamp)"/>
    <path d="M392 78 h48 l-6 52 h-36 Z" fill="rgba(255,240,180,0.9)" stroke="url(#brass)" stroke-width="6"/>
    <path d="M388 78 l28 -24 l28 24 Z" fill="url(#brass)"/>
    <!-- boots and legs -->
    <path d="M190 700 l-8 160 h52 l6 -160 Z M268 700 l4 160 h54 l-10 -160 Z" fill="#3a2a22"/>
    <!-- coat -->
    <path d="M160 360 C 150 520, 120 640, 110 740 L 380 740 C 370 640, 350 520, 340 360 Z" fill="url(#coat)"/>
    <path d="M250 370 L250 740" stroke="#0f2433" stroke-width="4"/>
    ${[420, 480, 540, 600, 660].map((y) => `<circle cx="266" cy="${y}" r="7" fill="url(#brass)"/>`).join('')}
    <path d="M150 380 C 110 460, 120 560, 150 600 L 180 590 C 170 540, 170 470, 190 410 Z" fill="#26506c"/>
    <path d="M350 380 C 390 440, 410 520, 406 560 L 380 566 C 372 520, 356 460, 330 420 Z" fill="#26506c"/>
    <circle cx="398" cy="566" r="18" fill="#f1c9a5"/>
    <!-- scarf -->
    <path d="M180 350 q70 40 140 0 l6 40 q-76 36 -152 0 Z" fill="#c0392b"/>
    <path d="M286 380 l16 120 l-30 -6 l-6 -110 Z" fill="#a93226"/>
    <!-- winding key on the back -->
    <g transform="translate(150 430) rotate(-20)"><rect x="-6" y="-8" width="40" height="12" fill="url(#brass)"/><circle cx="-22" cy="-2" r="18" fill="none" stroke="url(#brass)" stroke-width="8"/></g>
    <!-- head -->
    <circle cx="250" cy="280" r="74" fill="#f1c9a5"/>
    <path d="M176 270 C 170 190, 330 180, 326 270 C 300 230, 210 230, 176 270 Z" fill="#6b3b22"/>
    <path d="M170 262 C 170 330, 150 380, 140 400 C 190 380, 196 320, 186 270 Z M330 262 C 330 330, 350 380, 360 400 C 310 380, 304 320, 314 270 Z" fill="#6b3b22"/>
    <circle cx="224" cy="290" r="7" fill="#2a1c14"/><circle cx="276" cy="290" r="7" fill="#2a1c14"/>
    <path d="M232 326 q18 12 36 0" stroke="#9a4a3a" stroke-width="4" fill="none"/>
    <circle cx="206" cy="314" r="10" fill="rgba(230,110,110,0.35)"/><circle cx="294" cy="314" r="10" fill="rgba(230,110,110,0.35)"/>
    <!-- knitted hat -->
    <path d="M170 240 C 170 150, 330 150, 330 240 Z" fill="#e8e2d4"/>
    <rect x="166" y="230" width="168" height="26" rx="12" fill="#c0392b"/>
    <circle cx="250" cy="150" r="22" fill="#f4efe4"/>`,
    520,
    900,
  );

/** Logo plate with Wren's bust (top-left), 560 x 300. */
export const LOGO_SVG = () =>
  wrap(
    `<defs>
      <linearGradient id="lg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="0.55" stop-color="#cfeaff"/><stop offset="1" stop-color="#7fb4e6"/></linearGradient>
      <linearGradient id="lb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a8"/><stop offset="1" stop-color="#b07a26"/></linearGradient>
      <radialGradient id="lglass" cx="40%" cy="35%" r="65%"><stop offset="0" stop-color="#ffffff" stop-opacity="0.9"/><stop offset="1" stop-color="#7fb4e6" stop-opacity="0.35"/></radialGradient>
    </defs>
    <circle cx="120" cy="140" r="108" fill="url(#lglass)" stroke="#ffffff" stroke-width="5"/>
    <circle cx="120" cy="150" r="46" fill="#f1c9a5"/>
    <path d="M74 146 C 70 86, 170 86, 166 146 C 150 120, 92 120, 74 146 Z" fill="#6b3b22"/>
    <path d="M76 126 C 76 70, 164 70, 164 126 Z" fill="#e8e2d4"/><rect x="72" y="118" width="96" height="16" rx="8" fill="#c0392b"/>
    <circle cx="120" cy="66" r="13" fill="#f4efe4"/>
    <circle cx="104" cy="156" r="5" fill="#2a1c14"/><circle cx="136" cy="156" r="5" fill="#2a1c14"/>
    <path d="M108 178 q12 8 24 0" stroke="#9a4a3a" stroke-width="3" fill="none"/>
    <path d="M70 200 q50 30 100 0 l4 28 q-54 26 -108 0 Z" fill="#c0392b"/>
    <path d="M40 238 L200 238 L214 270 L26 270 Z" fill="#7b1f1f" stroke="url(#lb)" stroke-width="4"/>
    <text x="370" y="126" text-anchor="middle" font-family="Fredoka Variable, Arial Rounded MT Bold, sans-serif" font-size="70" font-weight="700" fill="url(#lg)" stroke="#16325a" stroke-width="3" letter-spacing="2">SNOW</text>
    <text x="370" y="196" text-anchor="middle" font-family="Fredoka Variable, Arial Rounded MT Bold, sans-serif" font-size="70" font-weight="700" fill="url(#lg)" stroke="#16325a" stroke-width="3" letter-spacing="2">GLOBE</text>
    <text x="370" y="236" text-anchor="middle" font-family="Fredoka Variable, Arial Rounded MT Bold, sans-serif" font-size="24" fill="#ffe9a8" letter-spacing="3">The Keeper's Wish</text>`,
    560,
    300,
  );

/** Scene behind the board: a frosted windowsill at night, 1920 x 1080. */
export const SCENE_SVG = (free: boolean) => {
  const sky = free ? ['#2b1450', '#5a2a7a', '#d7a6ff'] : ['#06122e', '#14305e', '#6fa0d8'];
  const flakes = Array.from({ length: 120 }, (_, i) => {
    const x = (i * 337) % 1920;
    const y = (i * 151) % 820;
    const r = 1.5 + ((i * 7) % 5) * 0.8;
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity="${0.35 + ((i * 13) % 6) / 10}"/>`;
  }).join('');
  return wrap(
    `<defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="0.7" stop-color="${sky[1]}"/><stop offset="1" stop-color="${sky[2]}"/></linearGradient>
      <linearGradient id="wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6b4226"/><stop offset="1" stop-color="#2e1a0e"/></linearGradient>
      <radialGradient id="warm" cx="85%" cy="70%" r="60%"><stop offset="0" stop-color="#ffb347" stop-opacity="0.45"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient>
      <radialGradient id="vig" cx="50%" cy="50%" r="75%"><stop offset="0.6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.65"/></radialGradient>
    </defs>
    <rect width="1920" height="1080" fill="url(#sky)"/>
    <path d="M0 760 C 300 700, 520 790, 820 740 C 1120 690, 1400 780, 1920 720 L1920 1080 L0 1080 Z" fill="#dfeefe" opacity="0.85"/>
    ${[[160, 700], [380, 680], [1240, 690], [1560, 660], [1760, 700]].map(([x, y]) => `<path d="M${x} ${y} l-40 70 h80 Z M${x} ${y - 40} l-30 60 h60 Z" fill="#1f4a3a" opacity="0.8"/>`).join('')}
    ${[[260, 600], [1660, 560]].map(([x, y]) => `<rect x="${x}" y="${y}" width="70" height="60" fill="#2a1e3a"/><rect x="${x + 22}" y="${y + 20}" width="24" height="22" fill="#ffd27a"/><path d="M${x - 10} ${y} l45 -40 l45 40 Z" fill="#3a2a4a"/>`).join('')}
    ${flakes}
    <!-- window frame -->
    <rect x="0" y="0" width="1920" height="40" fill="url(#wood)"/>
    <rect x="0" y="0" width="40" height="1080" fill="url(#wood)"/><rect x="1880" y="0" width="40" height="1080" fill="url(#wood)"/>
    <path d="M0 40 C 200 90, 500 60, 760 80 C 1100 100, 1500 60, 1920 90 L1920 40 L0 40 Z" fill="#ffffff" opacity="0.85"/>
    <!-- windowsill -->
    <rect x="0" y="930" width="1920" height="150" fill="url(#wood)"/>
    <rect x="0" y="916" width="1920" height="24" rx="6" fill="#8a5a36"/>
    <rect width="1920" height="1080" fill="url(#warm)"/>
    <rect width="1920" height="1080" fill="url(#vig)"/>`,
    1920,
    1080,
  );
};
