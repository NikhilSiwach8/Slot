import { Texture } from 'pixi.js';
import { SYMBOL_SVG } from './art';
import { sceneSvg, type SceneName, SCENES } from './backgrounds';

async function rasterize(svg: string, w: number, h: number, scale: number): Promise<Texture> {
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  await img.decode();
  const c = document.createElement('canvas');
  c.width = Math.round(w * scale);
  c.height = Math.round(h * scale);
  const g = c.getContext('2d')!;
  g.drawImage(img, 0, 0, c.width, c.height);
  return Texture.from(c);
}

export type TextureBank = {
  symbols: Record<string, Texture>;
  scenes: Partial<Record<SceneName, Texture>>;
  scene(name: SceneName): Promise<Texture>;
  glow: Texture;
  flake: Texture;
};

function radial(size: number, stops: [number, string][]): Texture {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [o, col] of stops) grad.addColorStop(o, col);
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return Texture.from(c);
}

export async function loadTextures(cell: number): Promise<TextureBank> {
  const scale = Math.min(2, window.devicePixelRatio || 1) * (cell / 200);
  const symbols: Record<string, Texture> = {};
  await Promise.all(
    Object.entries(SYMBOL_SVG).map(async ([k, f]) => {
      const tall = k === 'WE';
      symbols[k] = await rasterize(f(), 200, tall ? 800 : 200, scale);
    }),
  );
  const scenes: Partial<Record<SceneName, Texture>> = {};
  const bankScale = Math.min(1.25, (window.devicePixelRatio || 1) * Math.max(window.innerWidth / 1920, window.innerHeight / 1080));
  const bank: TextureBank = {
    symbols,
    scenes,
    async scene(name) {
      if (!scenes[name]) scenes[name] = await rasterize(sceneSvg(name), 1920, 1080, Math.max(0.6, bankScale));
      return scenes[name]!;
    },
    glow: radial(256, [[0, 'rgba(255,255,255,1)'], [0.25, 'rgba(255,255,255,0.55)'], [1, 'rgba(255,255,255,0)']]),
    flake: radial(32, [[0, 'rgba(255,255,255,1)'], [0.4, 'rgba(255,255,255,0.6)'], [1, 'rgba(255,255,255,0)']]),
  };
  await bank.scene('base');
  // Warm the other scenes in the background so feature entries never stall.
  setTimeout(() => {
    for (const n of Object.keys(SCENES) as SceneName[]) void bank.scene(n);
  }, 500);
  return bank;
}
