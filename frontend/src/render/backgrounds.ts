// Nine painted scenes, one per game state. Authored as layered SVG and rasterised once.
export type SceneName = 'base' | 'ante' | 'superante' | 'mini' | 'mega' | 'vault' | 'eternal' | 'forbidden' | 'mystery';

type Scene = {
  title: string;
  sky: [string, string, string];
  aurora: [string, string] | null;
  auroraStrength: number;
  celestial: 'moon' | 'sun' | 'star' | 'vault' | 'none';
  celestialColor: string;
  land: 'village' | 'market' | 'ridge' | 'glacier' | 'peaks' | 'vault' | 'horizon' | 'void' | 'workshop';
  landColor: [string, string];
  windows: string;
};

export const SCENES: Record<SceneName, Scene> = {
  base: { title: 'Midnight Village', sky: ['#050b24', '#13245a', '#2b3f7d'], aurora: ['#58ffc2', '#6b7dff'], auroraStrength: 0.45, celestial: 'moon', celestialColor: '#f4f1d8', land: 'village', landColor: ['#dfe9ff', '#8ea6d6'], windows: '#ffcf6b' },
  ante: { title: 'Lantern Market', sky: ['#120a26', '#3a1f4f', '#7a3b4f'], aurora: ['#ffb36b', '#ff6b9a'], auroraStrength: 0.3, celestial: 'moon', celestialColor: '#ffe7c2', land: 'market', landColor: ['#f3e6ff', '#a68ac0'], windows: '#ffb347' },
  superante: { title: 'Aurora Ridge', sky: ['#02101c', '#073046', '#0f5866'], aurora: ['#5cffb0', '#3fd0ff'], auroraStrength: 0.9, celestial: 'none', celestialColor: '#fff', land: 'ridge', landColor: ['#e6fbff', '#6aa4bf'], windows: '#9ff' },
  mini: { title: 'Glacier Hall', sky: ['#02192b', '#0b4a6b', '#46b6d8'], aurora: ['#bff6ff', '#7fe0ff'], auroraStrength: 0.5, celestial: 'none', celestialColor: '#fff', land: 'glacier', landColor: ['#e8fcff', '#5fb2d6'], windows: '#bff' },
  mega: { title: 'Crown of the Aurora', sky: ['#14021f', '#3d0b5c', '#8a1f8f'], aurora: ['#ff5cf0', '#5cffd8'], auroraStrength: 1, celestial: 'star', celestialColor: '#ffd6ff', land: 'peaks', landColor: ['#ffe8ff', '#9a5fb5'], windows: '#f9f' },
  vault: { title: 'The Solstice Vault', sky: ['#120a02', '#3b2408', '#7a4b12'], aurora: ['#ffd36b', '#ff9a3c'], auroraStrength: 0.35, celestial: 'vault', celestialColor: '#ffd36b', land: 'vault', landColor: ['#ffe7b0', '#a8742c'], windows: '#ffd36b' },
  eternal: { title: 'Eternal Solstice', sky: ['#0b0420', '#3a1550', '#c0603a'], aurora: ['#ffcf6b', '#b07dff'], auroraStrength: 0.7, celestial: 'sun', celestialColor: '#ffe39a', land: 'horizon', landColor: ['#ffe6c8', '#8f5a7a'], windows: '#ffd' },
  forbidden: { title: 'The Forbidden Star', sky: ['#000000', '#1a0208', '#4a0614'], aurora: ['#ff3355', '#ffd36b'], auroraStrength: 0.8, celestial: 'star', celestialColor: '#fff1c2', land: 'void', landColor: ['#3a0a14', '#12030a'], windows: '#f35' },
  mystery: { title: "Mystery Workshop", sky: ['#0b0626', '#26145a', '#4b2a8a'], aurora: ['#c58cff', '#7ef0ff'], auroraStrength: 0.55, celestial: 'moon', celestialColor: '#efe2ff', land: 'workshop', landColor: ['#efe6ff', '#8a74c0'], windows: '#7ef0ff' },
};

function rand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const W = 1920;
const H = 1080;

function stars(r: () => number, n: number) {
  let out = '';
  for (let i = 0; i < n; i++) {
    const x = r() * W;
    const y = r() * H * 0.62;
    const s = r() * 1.8 + 0.4;
    out += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${s.toFixed(1)}" fill="#fff" opacity="${(0.3 + r() * 0.7).toFixed(2)}"/>`;
  }
  return out;
}

function aurora(sc: Scene) {
  if (!sc.aurora) return '';
  const [a, b] = sc.aurora;
  const k = sc.auroraStrength;
  const band = (y: number, amp: number, op: number, c: string, w: number) =>
    `<path d="M-100 ${y} C300 ${y - amp} 600 ${y + amp} 960 ${y - amp * 0.4} S1600 ${y + amp} 2020 ${y - amp * 0.6}" fill="none" stroke="${c}" stroke-width="${w}" opacity="${(op * k).toFixed(2)}" filter="url(#blur40)"/>`;
  return band(260, 120, 0.55, a, 120) + band(330, 90, 0.45, b, 90) + band(200, 70, 0.35, a, 50);
}

function celestial(sc: Scene) {
  const c = sc.celestialColor;
  switch (sc.celestial) {
    case 'moon':
      return `<circle cx="1540" cy="190" r="150" fill="${c}" opacity="0.12" filter="url(#blur40)"/><circle cx="1540" cy="190" r="70" fill="${c}"/><circle cx="1568" cy="172" r="62" fill="url(#sky)" opacity="0.25"/>`;
    case 'sun':
      return `<circle cx="960" cy="760" r="420" fill="${c}" opacity="0.25" filter="url(#blur40)"/><circle cx="960" cy="760" r="170" fill="${c}" opacity="0.95"/>`;
    case 'star': {
      const pts = Array.from({ length: 16 }, (_, i) => {
        const a = (i * Math.PI) / 8 - Math.PI / 2;
        const rr = i % 2 ? 40 : 160;
        return `${(960 + rr * Math.cos(a)).toFixed(0)},${(220 + rr * Math.sin(a)).toFixed(0)}`;
      }).join(' ');
      return `<circle cx="960" cy="220" r="300" fill="${c}" opacity="0.18" filter="url(#blur40)"/><polygon points="${pts}" fill="${c}" opacity="0.95"/>`;
    }
    case 'vault':
      return `<g opacity="0.9"><circle cx="960" cy="470" r="470" fill="none" stroke="${c}" stroke-width="14" opacity="0.35"/>
        <circle cx="960" cy="470" r="400" fill="none" stroke="${c}" stroke-width="5" stroke-dasharray="30 18" opacity="0.5"/>
        ${Array.from({ length: 12 }, (_, i) => `<rect x="950" y="30" width="20" height="70" fill="${c}" opacity="0.45" transform="rotate(${i * 30} 960 470)"/>`).join('')}</g>`;
    default:
      return '';
  }
}

function land(sc: Scene, r: () => number) {
  const [a, b] = sc.landColor;
  const hills = `<path d="M0 820 C300 740 520 800 760 770 S1300 720 1920 800 L1920 1080 L0 1080Z" fill="url(#land)"/>
    <path d="M0 900 C400 850 700 920 1100 880 S1700 860 1920 900 L1920 1080 L0 1080Z" fill="${a}" opacity="0.9"/>`;
  const pine = (x: number, y: number, s: number) =>
    `<path d="M${x} ${y - 120 * s} L${x + 40 * s} ${y - 40 * s} L${x + 20 * s} ${y - 40 * s} L${x + 55 * s} ${y + 20 * s} L${x - 55 * s} ${y + 20 * s} L${x - 20 * s} ${y - 40 * s} L${x - 40 * s} ${y - 40 * s}Z" fill="#0b2a2e"/><path d="M${x} ${y - 120 * s} L${x + 14 * s} ${y - 90 * s} L${x - 14 * s} ${y - 90 * s}Z" fill="${a}" opacity="0.8"/>`;
  const house = (x: number, y: number, s: number) =>
    `<g><rect x="${x}" y="${y}" width="${90 * s}" height="${70 * s}" fill="#1d1a3a"/><path d="M${x - 10 * s} ${y} L${x + 45 * s} ${y - 45 * s} L${x + 100 * s} ${y}Z" fill="${a}"/>
      <rect x="${x + 18 * s}" y="${y + 20 * s}" width="${18 * s}" height="${18 * s}" fill="${sc.windows}"/><rect x="${x + 54 * s}" y="${y + 20 * s}" width="${18 * s}" height="${18 * s}" fill="${sc.windows}"/>
      <rect x="${x + 18 * s}" y="${y + 20 * s}" width="${54 * s}" height="${18 * s}" fill="${sc.windows}" opacity="0.25" filter="url(#blur10)"/></g>`;
  switch (sc.land) {
    case 'village':
    case 'market':
    case 'workshop': {
      let g = hills;
      for (let i = 0; i < 9; i++) g += house(80 + i * 210 + r() * 40, 800 + r() * 30, 0.8 + r() * 0.5);
      for (let i = 0; i < 14; i++) g += pine(r() * W, 900 + r() * 80, 0.7 + r() * 0.6);
      if (sc.land === 'market')
        g += `<path d="M0 640 Q480 720 960 640 T1920 640" fill="none" stroke="#3a2a1a" stroke-width="3"/>` +
          Array.from({ length: 24 }, (_, i) => `<circle cx="${40 + i * 80}" cy="${660 + Math.sin(i / 3.8) * 28}" r="9" fill="${sc.windows}"/><circle cx="${40 + i * 80}" cy="${660 + Math.sin(i / 3.8) * 28}" r="26" fill="${sc.windows}" opacity="0.25" filter="url(#blur10)"/>`).join('');
      if (sc.land === 'workshop')
        g += Array.from({ length: 7 }, (_, i) => `<rect x="${120 + i * 260}" y="${930 - r() * 30}" width="70" height="60" rx="6" fill="${['#c58cff', '#7ef0ff', '#ff7aa8'][i % 3]}" opacity="0.85"/>`).join('');
      return g;
    }
    case 'ridge':
    case 'peaks': {
      let g = `<path d="M0 780 L220 520 L380 690 L620 420 L860 700 L1080 470 L1320 720 L1560 450 L1800 640 L1920 560 L1920 1080 L0 1080Z" fill="${b}" opacity="0.85"/>
        <path d="M620 420 L680 500 L640 490 L600 520 L560 480Z M1560 450 L1620 520 L1580 510 L1540 540 L1500 500Z M1080 470 L1130 530 L1060 525Z" fill="${a}"/>`;
      g += hills;
      for (let i = 0; i < 18; i++) g += pine(r() * W, 920 + r() * 90, 0.6 + r() * 0.7);
      return g;
    }
    case 'glacier':
      return `<path d="M0 1080 L0 300 L160 420 L240 260 L360 520 L420 380 L520 620 L0 1080Z M1920 1080 L1920 280 L1760 440 L1690 300 L1580 520 L1500 400 L1400 640Z" fill="${b}" opacity="0.85"/>
        <path d="M0 300 L160 420 L240 260 L360 520 M1920 280 L1760 440 L1690 300 L1580 520" stroke="${a}" stroke-width="6" fill="none" opacity="0.8"/>
        <path d="M0 920 C480 870 1440 870 1920 920 L1920 1080 L0 1080Z" fill="${a}" opacity="0.85"/>
        ${Array.from({ length: 10 }, (_, i) => `<path d="M${100 + i * 190} 0 L${120 + i * 190} ${120 + r() * 120} L${140 + i * 190} 0Z" fill="${a}" opacity="0.6"/>`).join('')}`;
    case 'vault':
      return `<rect x="0" y="860" width="1920" height="220" fill="${b}"/><rect x="0" y="860" width="1920" height="10" fill="${a}" opacity="0.6"/>
        ${Array.from({ length: 6 }, (_, i) => `<rect x="${60 + i * 330}" y="180" width="60" height="680" fill="${b}" opacity="0.8"/><rect x="${52 + i * 330}" y="170" width="76" height="24" fill="${a}" opacity="0.6"/>`).join('')}
        ${Array.from({ length: 30 }, () => `<ellipse cx="${r() * W}" cy="${900 + r() * 150}" rx="${20 + r() * 20}" ry="8" fill="#ffd36b" opacity="0.8"/>`).join('')}`;
    case 'horizon':
      return `<path d="M0 760 L1920 760 L1920 1080 L0 1080Z" fill="url(#land)"/><path d="M0 760 L1920 760" stroke="${a}" stroke-width="4" opacity="0.7"/>
        <path d="M0 860 C500 820 1400 830 1920 860 L1920 1080 L0 1080Z" fill="${b}" opacity="0.8"/>
        ${Array.from({ length: 12 }, () => pine(r() * W, 900 + r() * 120, 0.6 + r() * 0.5)).join('')}`;
    case 'void':
      return `<ellipse cx="960" cy="1080" rx="1200" ry="260" fill="${a}" opacity="0.9"/>
        ${Array.from({ length: 40 }, () => `<line x1="960" y1="220" x2="${r() * W}" y2="1080" stroke="#ff3355" stroke-opacity="${(0.04 + r() * 0.08).toFixed(2)}" stroke-width="${(1 + r() * 3).toFixed(1)}"/>`).join('')}`;
  }
}

export function sceneSvg(name: SceneName): string {
  const sc = SCENES[name];
  const r = rand(name.length * 977 + name.charCodeAt(0) * 131);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sc.sky[0]}"/><stop offset="0.6" stop-color="${sc.sky[1]}"/><stop offset="1" stop-color="${sc.sky[2]}"/></linearGradient>
    <linearGradient id="land" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sc.landColor[1]}"/><stop offset="1" stop-color="${sc.sky[0]}"/></linearGradient>
    <filter id="blur40" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="40"/></filter>
    <filter id="blur10"><feGaussianBlur stdDeviation="10"/></filter>
    <radialGradient id="vig" cx="50%" cy="50%" r="75%"><stop offset="0.6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.65"/></radialGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#sky)"/>
  ${stars(r, 260)}
  ${aurora(sc)}
  ${celestial(sc)}
  ${land(sc, r)}
  <rect width="${W}" height="${H}" fill="url(#vig)"/>
</svg>`;
}

/** Which scene belongs to which presentation state. */
export function sceneFor(mode: string, feature: string | null): SceneName {
  if (feature === 'mini' || feature === 'mega' || feature === 'vault' || feature === 'eternal' || feature === 'forbidden' || feature === 'mystery') return feature;
  if (mode === 'ante') return 'ante';
  if (mode === 'superante') return 'superante';
  return 'base';
}
