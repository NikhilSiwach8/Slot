import { Assets, Texture } from 'pixi.js';
import { HERO_SVG, LOGO_SVG, SCENE_SVG, SYMBOL_SVG } from './art';

async function rasterize(svg: string, w: number, h: number, scale: number): Promise<Texture> {
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  await img.decode();
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * scale));
  c.height = Math.max(1, Math.round(h * scale));
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
  return Texture.from(c);
}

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

/** Painted artwork in public/art/. Any file that is missing falls back to the drawn placeholder. */
const ART_BASE = `${import.meta.env.BASE_URL}art/`;
export const artUrl = (name: string) => `${ART_BASE}${name}.webp`;

async function art(name: string): Promise<Texture | null> {
  try {
    const head = await fetch(artUrl(name), { method: 'HEAD' });
    if (!head.ok || !(head.headers.get('content-type') ?? '').startsWith('image/')) return null;
    const tex = await Assets.load<Texture>(artUrl(name));
    // Full-resolution art is drawn much smaller than its pixels: mipmaps keep it smooth and sharp.
    tex.source.autoGenerateMipmaps = true;
    tex.source.scaleMode = 'linear';
    tex.source.maxAnisotropy = 8;
    tex.source.updateMipmaps();
    return tex;
  } catch {
    return null;
  }
}

export type TextureBank = {
  symbols: Record<string, Texture>;
  hero: Texture;
  /** Celebrating pose for big wins; null when only the placeholder exists. */
  heroWin: Texture | null;
  logo: Texture;
  scene: { base: Texture; free: Texture; portrait: Texture | null };
  frame: Texture | null;
  orb: Texture | null;
  banners: { freespins: Texture | null; bigwin: Texture | null; maxwin: Texture | null };
  glow: Texture;
  flake: Texture;
};

export async function loadTextures(cell: number): Promise<TextureBank> {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const scale = dpr * (cell / 200);
  const symbols: Record<string, Texture> = {};
  await Promise.all(
    Object.entries(SYMBOL_SVG).map(async ([k, f]) => (symbols[k] = (await art(k)) ?? (await rasterize(f(), 200, 200, scale)))),
  );
  const sceneScale = Math.max(0.6, Math.min(1.25, dpr * Math.max(window.innerWidth / 1920, window.innerHeight / 1080)));
  const [hero, heroWin, logo, base, free, portrait, frame, orb, bFree, bBig, bMax] = await Promise.all([
    art('hero').then((t) => t ?? rasterize(HERO_SVG(), 520, 900, dpr * 0.8)),
    art('hero_win'),
    art('logo').then((t) => t ?? rasterize(LOGO_SVG(), 560, 300, dpr * 0.8)),
    art('bg_base').then((t) => t ?? rasterize(SCENE_SVG(false), 1920, 1080, sceneScale)),
    art('bg_free').then((t) => t ?? rasterize(SCENE_SVG(true), 1920, 1080, sceneScale)),
    art('bg_base_portrait'),
    art('frame'),
    art('orb'),
    art('banner_freespins'),
    art('banner_bigwin'),
    art('banner_maxwin'),
  ]);
  return {
    symbols,
    hero,
    heroWin,
    logo,
    scene: { base, free, portrait },
    frame,
    orb,
    banners: { freespins: bFree, bigwin: bBig, maxwin: bMax },
    glow: radial(256, [[0, 'rgba(255,255,255,1)'], [0.25, 'rgba(255,255,255,0.55)'], [1, 'rgba(255,255,255,0)']]),
    flake: radial(32, [[0, 'rgba(255,255,255,1)'], [0.4, 'rgba(255,255,255,0.6)'], [1, 'rgba(255,255,255,0)']]),
  };
}
