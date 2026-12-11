// Hand-authored vector art for WINTERLIGHTS. Every symbol is a layered SVG (gradients,
// glows, highlights) rasterised at runtime at device resolution, so it stays crisp on any
// screen and ships as a few KB of code instead of image files.

const defs = (id: string, a: string, b: string, c = '#0b1430') => `
<defs>
  <radialGradient id="bg${id}" cx="50%" cy="38%" r="70%">
    <stop offset="0" stop-color="${c}" stop-opacity="0.15"/>
    <stop offset="1" stop-color="${c}" stop-opacity="0.92"/>
  </radialGradient>
  <linearGradient id="fr${id}" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="${a}"/><stop offset="0.5" stop-color="#fff8e0"/><stop offset="1" stop-color="${b}"/>
  </linearGradient>
  <linearGradient id="ic${id}" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#fffbe9"/><stop offset="0.45" stop-color="${a}"/><stop offset="1" stop-color="${b}"/>
  </linearGradient>
  <filter id="gl${id}" x="-30%" y="-30%" width="160%" height="160%">
    <feGaussianBlur stdDeviation="5" result="b"/>
    <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
  </filter>
</defs>`;

const frame = (id: string) => `
<rect x="8" y="8" width="184" height="184" rx="30" fill="url(#bg${id})"/>
<rect x="8" y="8" width="184" height="184" rx="30" fill="none" stroke="url(#fr${id})" stroke-width="5"/>
<path d="M26 22 Q100 6 174 22" fill="none" stroke="#ffffff" stroke-opacity="0.35" stroke-width="3" stroke-linecap="round"/>`;

const svg = (body: string, w = 200, h = 200) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg>`;

const sparkle = (x: number, y: number, s: number, c = '#fff') =>
  `<path d="M${x} ${y - s} L${x + s * 0.22} ${y - s * 0.22} L${x + s} ${y} L${x + s * 0.22} ${y + s * 0.22} L${x} ${y + s} L${x - s * 0.22} ${y + s * 0.22} L${x - s} ${y} L${x - s * 0.22} ${y - s * 0.22}Z" fill="${c}"/>`;

function stag() {
  const id = 'H1';
  const antler = (m: 1 | -1) =>
    `<path transform="translate(100 0) scale(${m} 1) translate(-100 0)" d="M112 84 C122 64 126 50 140 38 M126 58 C138 56 146 50 152 40 M120 70 C132 72 142 70 156 62 M131 47 C133 36 130 30 126 24"
      fill="none" stroke="url(#ic${id})" stroke-width="7" stroke-linecap="round"/>`;
  return svg(`${defs(id, '#f5c451', '#9b5d12', '#13224f')}${frame(id)}
  <g filter="url(#gl${id})">
    ${antler(1)}${antler(-1)}
    <path d="M100 76 C120 76 128 92 126 108 C124 126 114 150 100 166 C86 150 76 126 74 108 C72 92 80 76 100 76Z" fill="url(#ic${id})"/>
    <path d="M82 92 L66 84 L74 100Z M118 92 L134 84 L126 100Z" fill="#e8a93a"/>
    <circle cx="90" cy="106" r="4.5" fill="#1a1030"/><circle cx="110" cy="106" r="4.5" fill="#1a1030"/>
    <ellipse cx="100" cy="156" rx="9" ry="7" fill="#d9433a"/>
    <path d="M100 76 L100 150" stroke="#fff6d0" stroke-opacity="0.5" stroke-width="2"/>
  </g>${sparkle(152, 150, 9)}${sparkle(46, 60, 6)}`);
}

function owl() {
  const id = 'H2';
  return svg(`${defs(id, '#e9f3ff', '#7c93b8', '#10284a')}${frame(id)}
  <g filter="url(#gl${id})">
    <path d="M100 40 C140 40 158 74 156 112 C154 150 130 172 100 172 C70 172 46 150 44 112 C42 74 60 40 100 40Z" fill="url(#ic${id})"/>
    <path d="M62 52 L74 74 L84 54Z M138 52 L126 74 L116 54Z" fill="#c9d8ee"/>
    <circle cx="78" cy="96" r="20" fill="#fff"/><circle cx="122" cy="96" r="20" fill="#fff"/>
    <circle cx="78" cy="96" r="12" fill="#f2b632"/><circle cx="122" cy="96" r="12" fill="#f2b632"/>
    <circle cx="78" cy="96" r="6" fill="#121a2e"/><circle cx="122" cy="96" r="6" fill="#121a2e"/>
    <circle cx="75" cy="92" r="2.5" fill="#fff"/><circle cx="119" cy="92" r="2.5" fill="#fff"/>
    <path d="M92 116 L108 116 L100 130Z" fill="#e39b2c"/>
    <path d="M70 140 q10 8 20 0 q10 8 20 0 q10 8 20 0" fill="none" stroke="#8ea4c8" stroke-width="3"/>
  </g>${sparkle(160, 46, 7)}`);
}

function lantern() {
  const id = 'H3';
  return svg(`${defs(id, '#ffd36b', '#b5651d', '#1b1440')}${frame(id)}
  <circle cx="100" cy="110" r="46" fill="#ffcf5a" opacity="0.35" filter="url(#gl${id})"/>
  <g filter="url(#gl${id})">
    <path d="M86 32 Q100 20 114 32" fill="none" stroke="url(#ic${id})" stroke-width="6"/>
    <rect x="70" y="40" width="60" height="14" rx="5" fill="url(#ic${id})"/>
    <path d="M74 54 L126 54 L134 150 L66 150Z" fill="#2a1f55" stroke="url(#ic${id})" stroke-width="6"/>
    <path d="M100 74 L106 96 L128 98 L110 110 L116 132 L100 119 L84 132 L90 110 L72 98 L94 96Z" fill="#fff2b0"/>
    <rect x="62" y="150" width="76" height="16" rx="6" fill="url(#ic${id})"/>
  </g>${sparkle(150, 64, 7)}${sparkle(52, 140, 5)}`);
}

function gift() {
  const id = 'H4';
  return svg(`${defs(id, '#ff6b6b', '#8e1b2a', '#2a0f25')}${frame(id)}
  <g filter="url(#gl${id})">
    <rect x="46" y="84" width="108" height="82" rx="8" fill="url(#ic${id})"/>
    <rect x="40" y="68" width="120" height="24" rx="6" fill="#ff8a7a"/>
    <rect x="92" y="68" width="16" height="98" fill="#f6d36a"/>
    <path d="M100 68 C80 40 56 48 66 62 C72 70 88 70 100 68Z M100 68 C120 40 144 48 134 62 C128 70 112 70 100 68Z" fill="#f6d36a"/>
    <circle cx="100" cy="68" r="8" fill="#ffe9a0"/>
  </g>${sparkle(154, 52, 7)}`);
}

function bell() {
  const id = 'H5';
  return svg(`${defs(id, '#e6ecf5', '#6f7d96', '#111d36')}${frame(id)}
  <g filter="url(#gl${id})">
    <path d="M100 40 C128 40 140 64 140 96 C140 124 150 138 162 148 L38 148 C50 138 60 124 60 96 C60 64 72 40 100 40Z" fill="url(#ic${id})"/>
    <circle cx="100" cy="36" r="8" fill="#d7c48a"/>
    <circle cx="100" cy="160" r="12" fill="#d7c48a"/>
    <path d="M58 130 L142 130" stroke="#9fb0cc" stroke-width="5"/>
    <path d="M80 62 C74 80 72 100 74 118" stroke="#fff" stroke-opacity="0.6" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M58 150 C70 140 82 152 92 140" stroke="#2f7d4a" stroke-width="7" fill="none" stroke-linecap="round"/>
    <circle cx="64" cy="140" r="5" fill="#d9433a"/><circle cx="74" cy="146" r="5" fill="#d9433a"/>
  </g>`);
}

function bauble(id: string, a: string, b: string, pattern: string) {
  return svg(`${defs(id, a, b, '#0d1632')}
  <rect x="8" y="8" width="184" height="184" rx="30" fill="url(#bg${id})"/>
  <rect x="8" y="8" width="184" height="184" rx="30" fill="none" stroke="#b8c7e0" stroke-opacity="0.55" stroke-width="3"/>
  <g filter="url(#gl${id})">
    <rect x="88" y="34" width="24" height="16" rx="3" fill="#d6c27a"/>
    <path d="M94 34 Q100 22 106 34" fill="none" stroke="#d6c27a" stroke-width="4"/>
    <circle cx="100" cy="108" r="58" fill="url(#ic${id})"/>
    ${pattern}
    <ellipse cx="80" cy="84" rx="16" ry="10" fill="#fff" opacity="0.55" transform="rotate(-30 80 84)"/>
  </g>`);
}

function scatter() {
  const id = 'S';
  const rays = Array.from({ length: 16 }, (_, i) => {
    const a = (i * Math.PI) / 8;
    const r1 = 30;
    const r2 = i % 2 ? 70 : 92;
    return `<line x1="${100 + r1 * Math.cos(a)}" y1="${100 + r1 * Math.sin(a)}" x2="${100 + r2 * Math.cos(a)}" y2="${100 + r2 * Math.sin(a)}" stroke="#ffe9a8" stroke-opacity="${i % 2 ? 0.45 : 0.8}" stroke-width="${i % 2 ? 2 : 3}"/>`;
  }).join('');
  const star = (r: number, ri: number, n = 8) =>
    Array.from({ length: n * 2 }, (_, i) => {
      const a = (i * Math.PI) / n - Math.PI / 2;
      const rr = i % 2 ? ri : r;
      return `${(100 + rr * Math.cos(a)).toFixed(1)},${(100 + rr * Math.sin(a)).toFixed(1)}`;
    }).join(' ');
  return svg(`${defs(id, '#ffe27a', '#e07b16', '#2a1640')}
  <circle cx="100" cy="100" r="92" fill="url(#bg${id})"/>
  <circle cx="100" cy="100" r="88" fill="none" stroke="url(#fr${id})" stroke-width="4"/>
  ${rays}
  <g filter="url(#gl${id})">
    <polygon points="${star(66, 24)}" fill="url(#ic${id})"/>
    <polygon points="${star(36, 14)}" fill="#fff7d6" transform="rotate(22.5 100 100)"/>
    <circle cx="100" cy="100" r="10" fill="#fff"/>
  </g>
  <text x="100" y="182" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="22" fill="#ffe9a8" letter-spacing="3">SOLSTICE</text>`);
}

function mystery() {
  const id = 'M';
  return svg(`${defs(id, '#c58cff', '#4b1c8f', '#1a0d33')}${frame(id)}
  <g filter="url(#gl${id})">
    <rect x="44" y="76" width="112" height="90" rx="10" fill="url(#ic${id})"/>
    <rect x="38" y="62" width="124" height="22" rx="6" fill="#d9b3ff"/>
    <rect x="92" y="62" width="16" height="104" fill="#7ef0ff"/>
    <path d="M100 62 C86 36 62 42 70 56 C76 64 90 64 100 62Z M100 62 C114 36 138 42 130 56 C124 64 110 64 100 62Z" fill="#7ef0ff"/>
  </g>
  <text x="100" y="144" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="58" fill="#fff" stroke="#3b1470" stroke-width="3">?</text>
  ${sparkle(156, 48, 8, '#7ef0ff')}${sparkle(46, 150, 6, '#e0c2ff')}`);
}

function wildTile(id: string, a: string, b: string, glyph: string, label: string, c: string) {
  return svg(`${defs(id, a, b, c)}
  <rect x="6" y="6" width="188" height="188" rx="30" fill="url(#bg${id})"/>
  <rect x="6" y="6" width="188" height="188" rx="30" fill="none" stroke="url(#fr${id})" stroke-width="6"/>
  <g filter="url(#gl${id})">${glyph}</g>
  <text x="100" y="178" text-anchor="middle" font-family="Georgia, serif" font-weight="900" font-size="34" fill="#fff" stroke="${b}" stroke-width="2" letter-spacing="4">${label}</text>`);
}

function aurora() {
  return wildTile(
    'W',
    '#7dffcf',
    '#2a6bd1',
    `<path d="M30 110 C60 40 90 140 120 60 C140 20 160 60 172 40" fill="none" stroke="#7dffcf" stroke-width="12" stroke-linecap="round" opacity="0.9"/>
     <path d="M30 130 C64 70 92 160 124 86 C144 48 160 84 172 66" fill="none" stroke="#9e7dff" stroke-width="9" stroke-linecap="round" opacity="0.85"/>
     <path d="M36 146 C66 100 94 170 126 112" fill="none" stroke="#5fd2ff" stroke-width="6" stroke-linecap="round" opacity="0.8"/>
     ${sparkle(150, 40, 10)}${sparkle(60, 54, 7)}`,
    'WILD',
    '#06243a',
  );
}

function frostWild() {
  const arm = (deg: number) =>
    `<g transform="rotate(${deg} 100 92)"><line x1="100" y1="92" x2="100" y2="30" stroke="#e8fbff" stroke-width="7" stroke-linecap="round"/>
     <path d="M100 52 L86 40 M100 52 L114 40 M100 70 L88 60 M100 70 L112 60" stroke="#bdefff" stroke-width="5" stroke-linecap="round"/></g>`;
  return wildTile(
    'WF',
    '#bdf3ff',
    '#2a7fbf',
    `${[0, 60, 120, 180, 240, 300].map(arm).join('')}<circle cx="100" cy="92" r="12" fill="#fff"/>`,
    'WILD',
    '#062238',
  );
}

function eternal() {
  // Full-reel pillar of light, 200 x 800 (4 rows).
  const id = 'WE';
  return svg(
    `<defs>
      <linearGradient id="p${id}" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#3a1d7a" stop-opacity="0.2"/><stop offset="0.5" stop-color="#ffe6a8"/><stop offset="1" stop-color="#3a1d7a" stop-opacity="0.2"/>
      </linearGradient>
      <linearGradient id="f${id}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#ffd56b"/><stop offset="0.5" stop-color="#fff6d8"/><stop offset="1" stop-color="#ffd56b"/>
      </linearGradient>
      <filter id="g${id}" x="-40%" y="-10%" width="180%" height="120%"><feGaussianBlur stdDeviation="9"/></filter>
    </defs>
    <rect x="8" y="8" width="184" height="784" rx="34" fill="#160c33" opacity="0.88"/>
    <rect x="60" y="20" width="80" height="760" rx="40" fill="url(#p${id})" filter="url(#g${id})"/>
    <rect x="86" y="20" width="28" height="760" rx="14" fill="#fff8e6" opacity="0.85"/>
    <rect x="8" y="8" width="184" height="784" rx="34" fill="none" stroke="url(#f${id})" stroke-width="7"/>
    ${sparkle(100, 150, 34, '#fff7d6')}${sparkle(100, 650, 26, '#fff7d6')}${sparkle(70, 400, 10)}${sparkle(132, 300, 8)}
    <text x="100" y="420" text-anchor="middle" font-family="Georgia, serif" font-weight="900" font-size="34" fill="#fff" stroke="#6b3a00" stroke-width="2" transform="rotate(-90 100 410)" letter-spacing="10">ETERNAL</text>`,
    200,
    800,
  );
}

function frostMark() {
  const arm = (deg: number) =>
    `<g transform="rotate(${deg} 100 100)"><line x1="100" y1="100" x2="100" y2="34" stroke="#dff8ff" stroke-width="4"/>
     <path d="M100 56 L90 46 M100 56 L110 46" stroke="#dff8ff" stroke-width="3"/></g>`;
  return svg(`<rect x="10" y="10" width="180" height="180" rx="28" fill="#9fe6ff" opacity="0.22"/>
    <rect x="10" y="10" width="180" height="180" rx="28" fill="none" stroke="#dff8ff" stroke-opacity="0.8" stroke-width="3" stroke-dasharray="10 8"/>
    <g opacity="0.75">${[0, 60, 120, 180, 240, 300].map(arm).join('')}</g>`);
}

export const SYMBOL_SVG: Record<string, () => string> = {
  H1: stag,
  H2: owl,
  H3: lantern,
  H4: gift,
  H5: bell,
  L1: () => bauble('L1', '#ff7a8a', '#9e1530', '<path d="M50 108 Q100 80 150 108 M50 124 Q100 96 150 124" stroke="#ffe0a0" stroke-width="5" fill="none"/>'),
  L2: () => bauble('L2', '#7be39a', '#14633a', '<path d="M72 74 L128 142 M128 74 L72 142" stroke="#fff3c4" stroke-width="5"/><circle cx="100" cy="108" r="12" fill="#fff3c4"/>'),
  L3: () => bauble('L3', '#9fd8ff', '#1d4f9e', '<circle cx="100" cy="108" r="28" fill="none" stroke="#ffffff" stroke-width="5" stroke-dasharray="6 6"/>'),
  S: scatter,
  M: mystery,
  W: aurora,
  WF: frostWild,
  WE: eternal,
  FM: frostMark,
};

export const SYMBOL_NAMES: Record<string, string> = {
  H1: 'Midnight Stag',
  H2: 'Snow Owl',
  H3: 'Star Lantern',
  H4: 'Gilded Gift',
  H5: 'Silver Bell',
  L1: 'Ruby Bauble',
  L2: 'Pine Bauble',
  L3: 'Ice Bauble',
  S: 'Solstice Star (Scatter)',
  M: 'Mystery Gift',
  W: 'Aurora Wild',
  WF: 'Frost Trail Wild',
  WE: 'Eternal Wild',
  FM: 'Frost Mark',
};
