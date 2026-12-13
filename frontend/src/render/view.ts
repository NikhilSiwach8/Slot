import { Application, Container, Graphics, Sprite, Text, type Texture, type TextStyleOptions } from 'pixi.js';
import type { Synth } from '../audio/synth';
import type { Presenter } from '../game/roundController';
import type { BetModeName, Book, BookEvent, BoardSymbol, Pos } from '../game/types';
import { applyTumble } from '../game/board';
import { GAME_FONT } from './font';
import { loadTextures, type TextureBank } from './textures';
import { ease, Timeline } from './timeline';

const ROWS = 5;
const REELS = 5;

/** Design-space layouts. Everything is placed in these coordinates and the world is scaled to fit. */
const LAYOUTS = {
  landscape: {
    w: 1920, h: 1080, cell: 136,
    board: { x: 620, y: 206 },
    logo: { x: 36, y: 26, w: 480 },
    hero: { x: 1450, y: 236, w: 400, show: true },
    orb: { x: 960, y: 150 },
    fsPanel: { x: 290, y: 380 },
    /** Painted frame: horizontal centre, top edge and height of the whole image, in design px. */
    frameArt: { cx: 960, top: 6, h: 1000 },
  },
  portrait: {
    w: 1080, h: 1920, cell: 186,
    board: { x: 75, y: 470 },
    logo: { x: 470, y: 36, w: 480 },
    hero: { x: 0, y: 0, w: 0, show: false },
    orb: { x: 540, y: 410 },
    fsPanel: { x: 540, y: 1540 },
    frameArt: { cx: 540, top: 286, h: 1178 },
  },
};
type Layout = (typeof LAYOUTS)['landscape'];
/** Design height of the portrait content: logo at the top down to the free-spin counter under the board. */
const PORTRAIT_CONTENT_H = 1620;

type Cell = { name: string; sprite: Sprite; glow: Sprite };

/**
 * Measurements of frontend/public/art/frame.webp in image pixels: the board opening and the
 * round cradle the Snowfall orb sits in. The opening is wider than tall, so the frame is drawn
 * 10% narrower than its height scale and the cells are slightly wider than tall.
 */
const FRAME_ART = { w: 1254, h: 1254, open: { x0: 169, x1: 1084, y0: 322, y1: 1090 }, cradle: { x: 625, y: 154, r: 110 }, squeeze: 0.9 };
/** Gap between the painted opening and the symbols. */
const FRAME_INSET = 10;

/** Board geometry in design px: top-left of the grid, cell width and height, orb centre and size. */
type BoardGeo = { x: number; y: number; cw: number; ch: number; orbX: number; orbY: number; orbD: number };

/** Scale a sprite so its longer side is `size`, keeping the artwork's proportions. */
function fit(sp: Sprite, size: number) {
  sp.scale.set(size / Math.max(sp.texture.orig.width, sp.texture.orig.height));
}

/**
 * Where the empty plaque sits inside each painted banner, as fractions of the image
 * (centre x, centre y, width). The value text is fitted into it.
 */
const BANNER_PLAQUE = {
  freespins: { cx: 0.5, cy: 0.662, w: 0.3 },
  bigwin: { cx: 0.502, cy: 0.581, w: 0.44 },
} as const;

export type ViewCallbacks = {
  onWin(cents: number): void;
  onFreeSpins(info: { spin: number; total: number } | null): void;
  fmt(cents: number): string;
  /** Plays the free spins intro clip for this award; resolves false if there is none to play. */
  featureIntro?(spins: number): Promise<boolean>;
  /** After every layout: whether it is the portrait layout, and where the logo is on screen (CSS px). */
  onLayout?(info: LayoutInfo): void;
};

export type LayoutInfo = { portrait: boolean; logo: { x: number; y: number; w: number; h: number } };

const textStyle = (size: number, fill = '#ffffff', extra: Partial<TextStyleOptions> = {}): TextStyleOptions => ({
  fontFamily: GAME_FONT,
  fontSize: size,
  fontWeight: '700',
  fill,
  // Round joins keep the outline from growing sharp spikes at the letters' corners.
  stroke: { color: '#0b1838', width: Math.max(3, size / 9), join: 'round' },
  letterSpacing: size >= 40 ? 1 : 0.5,
  dropShadow: { color: '#000000', alpha: 0.5, blur: 6, distance: 3, angle: Math.PI / 2 },
  align: 'center',
  ...extra,
});

export class GameView implements Presenter {
  private app = new Application();
  private tl!: Timeline;
  private tex!: TextureBank;
  private layout: Layout = LAYOUTS.landscape;

  private world = new Container();
  private bg = new Sprite();
  private snow = new Container();
  private boardLayer = new Container();
  private cellsLayer = new Container();
  private fxLayer = new Container();
  private overlay = new Container();
  private frame = new Graphics();
  private frameArt = new Sprite();
  private boardMask = new Graphics();
  private logo = new Sprite();
  private hero = new Sprite();
  private orb = new Container();
  private orbText!: Text;
  private orbBody: Graphics | Sprite | null = null;
  private orbLabel!: Text;
  private tumbleText!: Text;
  private fsPanel = new Container();
  private fsText!: Text;

  private cells: Cell[][] = [];
  private geo: BoardGeo = { x: 0, y: 0, cw: 136, ch: 136, orbX: 0, orbY: 0, orbD: 176 };
  /** Padded columns: index 0 = top padding, 1..5 visible, 6 = bottom padding. */
  private columns: string[][] = [];
  private freeGame = false;
  private hurry = false;
  private turbo = false;

  constructor(private synth: Synth, private cb: ViewCallbacks) {}

  async init(host: HTMLElement) {
    await this.app.init({ resizeTo: window, background: '#061026', antialias: true, autoDensity: true, resolution: Math.min(2, window.devicePixelRatio || 1) });
    host.appendChild(this.app.canvas);
    this.tl = new Timeline(this.app.ticker);
    this.pickLayout();
    this.tex = await loadTextures(this.layout.cell);

    this.bg.texture = this.tex.scene.base;
    this.app.stage.addChild(this.bg, this.snow, this.world);
    this.world.addChild(this.logo, this.hero, this.boardLayer, this.orb, this.fsPanel, this.overlay);
    this.boardLayer.addChild(this.frame, this.cellsLayer, this.fxLayer, this.boardMask, this.frameArt);
    if (this.tex.frame) this.frameArt.texture = this.tex.frame;
    this.frameArt.visible = !!this.tex.frame;
    this.cellsLayer.mask = this.boardMask;
    this.logo.texture = this.tex.logo;
    this.hero.texture = this.tex.hero;

    this.buildOrb();
    this.tumbleText = new Text({ text: '', style: textStyle(40, '#ffe9a8') });
    this.tumbleText.anchor.set(0.5);
    this.boardLayer.addChild(this.tumbleText);
    this.fsText = new Text({ text: '', style: textStyle(34, '#ffe9a8') });
    this.fsText.anchor.set(0.5);
    const fsBg = new Graphics().roundRect(-180, -70, 360, 140, 28).fill({ color: 0x0a1a40, alpha: 0.78 }).stroke({ color: 0xd9f2ff, width: 3 });
    this.fsPanel.addChild(fsBg, this.fsText);
    this.fsPanel.visible = false;

    this.buildCells();
    this.initSnow();
    this.applyLayout();
    window.addEventListener('resize', () => this.applyLayout());
    // An idle board before the first round: random symbols from the paying set.
    const names = ['H1', 'H2', 'H3', 'H4', 'H5', 'L1', 'L2', 'L3', 'L4'];
    this.columns = Array.from({ length: REELS }, (_, r) => Array.from({ length: ROWS + 2 }, (_, i) => names[(r * 3 + i * 2) % names.length]));
    this.renderColumns();
  }

  // ------------------------------------------------------------------ layout
  private pickLayout() {
    this.layout = window.innerHeight > window.innerWidth * 1.05 ? LAYOUTS.portrait : LAYOUTS.landscape;
  }

  private applyLayout() {
    const prev = this.geo;
    this.pickLayout();
    const L = this.layout;
    this.geo = this.boardGeo();
    const W = window.innerWidth;
    const H = window.innerHeight;
    if (L === LAYOUTS.portrait) {
      // Portrait: fit the content (logo down to the free-spin counter) into the space above the
      // bottom bar, so short phones don't have the bar over the last row of the board.
      const bar = document.querySelector('.hud .bar')?.getBoundingClientRect().height ?? 200;
      const contentH = PORTRAIT_CONTENT_H;
      const s = Math.min(W / L.w, (H - bar) / contentH, H / L.h);
      this.world.scale.set(s);
      this.world.position.set((W - L.w * s) / 2, Math.max(0, (H - bar - contentH * s) / 2));
    } else if (H <= 500) {
      // Short landscape (Stake popout S/M): keep the whole board above the compact bottom bar.
      // The bottom 60 design px of the world are table-top decoration and may sit under the bar.
      const bar = document.querySelector('.hud .bar')?.getBoundingClientRect().height ?? 60;
      const s = Math.min(W / L.w, (H - bar) / (L.h - 60));
      this.world.scale.set(s);
      this.world.position.set((W - L.w * s) / 2, Math.max(0, (H - bar - (L.h - 60) * s) / 2));
    } else {
      const s = Math.min(W / L.w, H / L.h);
      this.world.scale.set(s);
      this.world.position.set((W - L.w * s) / 2, (H - L.h * s) / 2);
    }
    this.layoutBg();

    this.logo.scale.set(L.logo.w / this.logo.texture.orig.width);
    this.logo.position.set(L.logo.x, L.logo.y);
    this.hero.visible = L.hero.show;
    this.placeHero();
    this.boardLayer.position.set(this.geo.x, this.geo.y);
    this.orb.position.set(this.geo.orbX, this.geo.orbY);
    if (this.orbBody instanceof Sprite) fit(this.orbBody, this.geo.orbD);
    this.fsPanel.position.set(L.fsPanel.x, L.fsPanel.y);
    this.drawFrame();
    if (prev.cw !== this.geo.cw || prev.ch !== this.geo.ch || !this.cells.length) this.buildCells();
    this.renderColumns();
    const b = this.logo.getBounds();
    this.cb.onLayout?.({ portrait: L === LAYOUTS.portrait, logo: { x: b.x, y: b.y, w: b.width, h: b.height } });
  }

  /** Where the grid sits: inside the painted frame's opening when there is one, else the fixed layout. */
  private boardGeo(): BoardGeo {
    const L = this.layout;
    if (!this.tex.frame) return { x: L.board.x, y: L.board.y, cw: L.cell, ch: L.cell, orbX: L.orb.x, orbY: L.orb.y, orbD: 176 };
    const F = FRAME_ART;
    const k = L.frameArt.h / F.h;
    const kx = k * F.squeeze;
    const left = L.frameArt.cx - (F.w * kx) / 2;
    const top = L.frameArt.top;
    const m = FRAME_INSET;
    return {
      x: left + F.open.x0 * kx + m,
      y: top + F.open.y0 * k + m,
      cw: ((F.open.x1 - F.open.x0) * kx - 2 * m) / REELS,
      ch: ((F.open.y1 - F.open.y0) * k - 2 * m) / ROWS,
      orbX: left + F.cradle.x * kx,
      orbY: top + F.cradle.y * k,
      orbD: 2 * F.cradle.r * k,
    };
  }

  /** The background covers the whole window, cropping whichever edges overflow. */
  private layoutBg() {
    const W = window.innerWidth;
    const H = window.innerHeight;
    this.bg.texture = this.sceneTexture();
    const { width: tw, height: th } = this.bg.texture.orig;
    const bs = Math.max(W / tw, H / th);
    this.bg.scale.set(bs);
    this.bg.position.set((W - tw * bs) / 2, (H - th * bs) / 2);
  }

  private sceneTexture() {
    const t = this.tex.scene;
    if (this.freeGame) return t.free;
    return this.layout === LAYOUTS.portrait && t.portrait ? t.portrait : t.base;
  }

  /** Wren stands on the windowsill: her feet stay put whichever pose is showing. */
  private placeHero() {
    const L = this.layout;
    const h = (L.hero.w * 900) / 520;
    this.hero.scale.set(h / this.hero.texture.orig.height);
    this.hero.position.set(L.hero.x + (L.hero.w - this.hero.width) / 2, L.hero.y);
  }

  private setHeroPose(win: boolean) {
    const t = win && this.tex.heroWin ? this.tex.heroWin : this.tex.hero;
    if (this.hero.texture === t) return;
    this.hero.texture = t;
    this.placeHero();
  }

  private drawFrame() {
    const { cw, ch } = this.geo;
    const w = cw * REELS;
    const h = ch * ROWS;
    const f = this.frame.clear();
    const painted = !!this.tex.frame;
    const m = painted ? FRAME_INSET + 4 : 14;
    // Frosted glass panel with a silver rim and snow piled along the top edge.
    if (!painted) f.roundRect(-34, -34, w + 68, h + 68, 40).fill({ color: 0xcfe8ff, alpha: 0.22 }).stroke({ color: 0xe8f6ff, width: 6 });
    f.roundRect(-m, -m, w + 2 * m, h + 2 * m, painted ? 8 : 26).fill({ color: 0x0a1838, alpha: 0.72 }).stroke({ color: 0x9cc8ef, width: painted ? 0 : 3 });
    for (let r = 1; r < REELS; r++) f.moveTo(r * cw, 0).lineTo(r * cw, h).stroke({ color: 0x9cc8ef, alpha: 0.18, width: 2 });
    if (painted) {
      const L = this.layout;
      const k = L.frameArt.h / FRAME_ART.h;
      const kx = k * FRAME_ART.squeeze;
      this.frameArt.anchor.set(0);
      this.frameArt.scale.set(kx * (FRAME_ART.w / this.frameArt.texture.orig.width), k * (FRAME_ART.h / this.frameArt.texture.orig.height));
      this.frameArt.position.set(L.frameArt.cx - (FRAME_ART.w * kx) / 2 - this.geo.x, L.frameArt.top - this.geo.y);
    } else {
      for (let x = -30; x < w + 30; x += 46) f.circle(x + 23, -34, 22 + ((x / 46) % 3) * 5).fill({ color: 0xffffff, alpha: 0.95 });
      for (const [x, y] of [[-34, -34], [w + 34, -34], [-34, h + 34], [w + 34, h + 34]]) {
        f.circle(x, y, 18).fill({ color: 0xd9e9f7 }).stroke({ color: 0x7fa3c8, width: 3 });
      }
    }
    this.boardMask.clear().rect(0, 0, w, h).fill(0xffffff);
    this.tumbleText.position.set(w / 2, h + 70);
  }

  private buildOrb() {
    const g = new Graphics();
    g.circle(0, 0, 78).fill({ color: 0xd9f2ff, alpha: 0.25 }).stroke({ color: 0xffffff, width: 5 });
    g.circle(0, 0, 64).fill({ color: 0x163a7a, alpha: 0.92 }).stroke({ color: 0xffe9a8, width: 4 });
    g.ellipse(-22, -30, 24, 10).fill({ color: 0xffffff, alpha: 0.35 });
    const halo = new Sprite(this.tex.glow);
    halo.anchor.set(0.5);
    halo.width = halo.height = 260;
    halo.tint = 0x9fe6ff;
    halo.alpha = 0.55;
    this.orbLabel = new Text({ text: 'SNOWFALL', style: textStyle(20, '#d9f2ff') });
    this.orbLabel.anchor.set(0.5);
    this.orbLabel.position.set(0, -100);
    this.orbText = new Text({ text: '1x', style: textStyle(54, '#ffe9a8') });
    this.orbText.anchor.set(0.5);
    let body: Graphics | Sprite = g;
    if (this.tex.orb) {
      body = new Sprite(this.tex.orb);
      body.anchor.set(0.5);
      fit(body, this.geo.orbD);
    }
    this.orbBody = body;
    this.orb.addChild(halo, body, this.orbText, this.orbLabel);
  }

  private buildCells() {
    for (const col of this.cells) for (const c of col) {
      c.sprite.destroy();
      c.glow.destroy();
    }
    this.cellsLayer.removeChildren();
    this.cells = [];
    const s = Math.min(this.geo.cw, this.geo.ch);
    for (let r = 0; r < REELS; r++) {
      const col: Cell[] = [];
      for (let row = 0; row < ROWS; row++) {
        const glow = new Sprite(this.tex.glow);
        glow.anchor.set(0.5);
        glow.width = glow.height = s * 1.5;
        glow.alpha = 0;
        glow.tint = 0xffe9a8;
        const sprite = new Sprite();
        sprite.anchor.set(0.5);
        this.cellsLayer.addChild(glow, sprite);
        col.push({ name: '', sprite, glow });
      }
      this.cells.push(col);
    }
  }

  private cellPos(reel: number, visRow: number) {
    const { cw, ch } = this.geo;
    return { x: reel * cw + cw / 2, y: visRow * ch + ch / 2 };
  }

  private setCell(reel: number, visRow: number, name: string) {
    const c = this.cells[reel][visRow];
    c.name = name;
    c.sprite.texture = this.tex.symbols[name] ?? this.tex.symbols.L1;
    fit(c.sprite, this.symbolSize());
    c.sprite.alpha = 1;
    const p = this.cellPos(reel, visRow);
    c.sprite.position.set(p.x, p.y);
    c.glow.position.set(p.x, p.y);
    c.glow.alpha = 0;
  }

  private symbolSize() {
    return Math.min(this.geo.cw, this.geo.ch) * 0.9;
  }

  private renderColumns() {
    if (!this.columns.length) return;
    for (let r = 0; r < REELS; r++) for (let i = 0; i < ROWS; i++) this.setCell(r, i, this.columns[r][i + 1]);
  }

  // ------------------------------------------------------------------ ambient snow
  private initSnow() {
    const flakes: { s: Sprite; vy: number; vx: number; phase: number }[] = [];
    for (let i = 0; i < 70; i++) {
      const s = new Sprite(this.tex.flake);
      s.anchor.set(0.5);
      const size = 4 + Math.random() * 9;
      s.width = s.height = size;
      s.alpha = 0.35 + Math.random() * 0.5;
      s.position.set(Math.random() * window.innerWidth, Math.random() * window.innerHeight);
      this.snow.addChild(s);
      flakes.push({ s, vy: 0.3 + size / 14, vx: (Math.random() - 0.5) * 0.3, phase: Math.random() * 6 });
    }
    this.app.ticker.add((tk) => {
      const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduce) return;
      const storm = this.freeGame ? 2.2 : 1;
      for (const f of flakes) {
        f.phase += 0.01 * tk.deltaTime;
        f.s.y += f.vy * storm * tk.deltaTime;
        f.s.x += (f.vx + Math.sin(f.phase) * 0.35) * tk.deltaTime;
        if (f.s.y > window.innerHeight + 10) {
          f.s.y = -10;
          f.s.x = Math.random() * window.innerWidth;
        }
      }
    });
  }

  // ------------------------------------------------------------------ controls
  setTurbo(on: boolean) {
    this.turbo = on;
    this.tl.speed = this.speed();
  }

  setMode(_m: BetModeName) {
    // Both modes share one board; the bonus buy starts straight in the feature.
  }

  skip() {
    this.hurry = true;
    this.tl.speed = this.speed();
    this.tl.skip();
  }

  private speed() {
    return this.hurry ? 0.15 : this.turbo ? 0.45 : 1;
  }

  // ------------------------------------------------------------------ presenting
  async present(book: Book, opts: { startAt: number; milestone: (i: number) => void; recovering: boolean }) {
    this.hurry = false;
    this.tl.speed = this.speed();
    this.setFree(false);
    this.setOrb(1, false);
    this.tumbleText.text = '';
    this.cb.onWin(0);
    this.cb.onFreeSpins(null);
    let running = 0;
    for (let i = 0; i < book.events.length; i++) {
      const e = book.events[i];
      this.tl.instant = i < opts.startAt;
      running = await this.play(e, running, opts.milestone);
    }
    this.tl.instant = false;
    this.hurry = false;
    this.tl.speed = this.speed();
  }

  private async play(e: BookEvent, running: number, milestone: (i: number) => void): Promise<number> {
    switch (e.type) {
      case 'reveal':
        if (e.gameType === 'freegame') this.setFree(true);
        await this.reveal(e.board);
        return running;
      case 'winInfo':
        await this.showWins(e.wins.flatMap((w) => w.positions), e.totalWin, e.wins.length);
        return running + e.totalWin;
      case 'updateTumbleWin':
        this.tumbleText.text = e.amount > 0 ? `WIN ${this.cb.fmt(e.amount)}` : '';
        return running;
      case 'tumbleBoard':
        await this.tumble(e.explodingSymbols, e.newSymbols);
        return running;
      case 'updateGlobalMult':
        this.setOrb(e.globalMult, true);
        await this.tl.wait(e.globalMult > 1 ? 320 : 0);
        return running;
      case 'setWin':
        return running;
      case 'setTotalWin':
        this.cb.onWin(e.amount);
        await this.tl.wait(e.amount > 0 ? 260 : 120);
        this.tumbleText.text = '';
        return running;
      case 'freeSpinTrigger':
        await this.pulse(e.positions, 0x9fe6ff);
        this.synth.play('feature');
        this.synth.setMood('bright');
        // The full intro clip plays at normal speed; turbo, skips and recovery keep the short banner.
        if (this.tl.instant || this.hurry || this.turbo || !(await this.cb.featureIntro?.(e.totalFs))) {
          await this.banner('FREE SPINS', `${e.totalFs}`, 1800, 'The globe is shaken!', this.tex.banners.freespins, BANNER_PLAQUE.freespins);
        }
        return running;
      case 'freeSpinRetrigger':
        await this.pulse(e.positions, 0x9fe6ff);
        this.synth.play('scatter', 4);
        await this.banner('MORE SNOW', `+5 SPINS`, 1200);
        return running;
      case 'updateFreeSpin':
        milestone(e.index);
        this.fsPanel.visible = true;
        // The SDK numbers spins from 0 (the event is sent before the spin is counted).
        this.fsText.text = `FREE SPINS\n${e.amount + 1} / ${e.total}`;
        this.cb.onFreeSpins({ spin: e.amount + 1, total: e.total });
        return running;
      case 'freeSpinEnd':
        await this.banner('FEATURE WIN', this.cb.fmt(e.amount), 2000);
        this.fsPanel.visible = false;
        this.cb.onFreeSpins(null);
        this.synth.setMood('calm');
        this.setFree(false);
        return running;
      case 'wincap':
        this.synth.play('star');
        this.setHeroPose(true);
        // The painted banner already reads "MAX WIN 10,000x".
        await this.banner('MAX WIN', '10,000x', 2400, 'The wish came true', this.tex.banners.maxwin, null);
        this.setHeroPose(false);
        return running;
      case 'finalWin':
        this.cb.onWin(e.amount);
        await this.bigWin(e.amount);
        return e.amount;
    }
    return running;
  }

  private setFree(on: boolean) {
    if (this.freeGame === on) return;
    this.freeGame = on;
    this.layoutBg();
    this.orbLabel.text = on ? 'SNOWFALL · KEEPS' : 'SNOWFALL';
    if (!on) this.fsPanel.visible = false;
  }

  private setOrb(mult: number, animate: boolean) {
    this.orbText.text = `${mult}x`;
    this.orbText.style.fontSize = mult >= 100 ? 44 : 54;
    if (!animate) return;
    this.synth.play('orb', Math.min(12, mult / 2));
    void this.tl.tween(420, (p) => this.orb.scale.set(1 + 0.25 * Math.sin(Math.PI * p)), ease.linear);
  }

  private async reveal(board: BoardSymbol[][]) {
    this.synth.play('spin');
    const s = this.geo.ch;
    const h = s * ROWS;
    // Old symbols drop out of the globe.
    await this.tl.tween(220, (p) => {
      for (const col of this.cells) for (const c of col) {
        c.sprite.y += (p * h * 0.15);
        c.sprite.alpha = 1 - p;
        c.glow.alpha = 0;
      }
    }, ease.inCubic);
    this.columns = board.map((reel) => reel.map((x) => x.name));
    this.renderColumns();
    const jobs: Promise<void>[] = [];
    for (let r = 0; r < REELS; r++) {
      for (let i = 0; i < ROWS; i++) {
        const c = this.cells[r][i];
        const target = c.sprite.y;
        c.sprite.y = target - h - s;
        c.sprite.alpha = 1;
      }
      jobs.push(
        (async () => {
          await this.tl.wait(r * 90);
          const from = this.cells[r].map((c) => c.sprite.y);
          await this.tl.tween(380, (p) => this.cells[r].forEach((c, i) => (c.sprite.y = from[i] + (h + s) * p)), ease.outBack);
          this.synth.play('stop', r);
          for (let i = 0; i < ROWS; i++) if (this.columns[r][i + 1] === 'S') this.synth.play('scatter', r);
        })(),
      );
    }
    await Promise.all(jobs);
  }

  private uniq(positions: Pos[]) {
    const seen = new Set<string>();
    return positions.filter((p) => {
      const k = `${p.reel}:${p.row}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }

  private async showWins(positions: Pos[], cents: number, count: number) {
    const cells = this.uniq(positions).map((p) => this.cells[p.reel][p.row - 1]);
    this.synth.play('win', Math.min(10, count * 2));
    const pop = new Text({ text: this.cb.fmt(cents), style: textStyle(46, '#ffe9a8') });
    pop.anchor.set(0.5);
    pop.position.set((this.geo.cw * REELS) / 2, (this.geo.ch * ROWS) / 2);
    this.fxLayer.addChild(pop);
    await this.tl.tween(700, (p) => {
      const k = Math.sin(Math.PI * Math.min(1, p * 1.4));
      for (const c of cells) {
        c.glow.alpha = 0.85 * k;
        const base = this.symbolSize();
        fit(c.sprite, base * (1 + 0.12 * k));
      }
      pop.alpha = p < 0.8 ? 1 : (1 - p) * 5;
      pop.scale.set(0.7 + 0.3 * Math.min(1, p * 3));
    }, ease.linear);
    pop.destroy();
  }

  private async pulse(positions: Pos[], tint: number) {
    const cells = this.uniq(positions).filter((p) => p.row >= 1 && p.row <= ROWS).map((p) => this.cells[p.reel][p.row - 1]);
    for (const c of cells) c.glow.tint = tint;
    await this.tl.tween(900, (p) => {
      const k = Math.sin(Math.PI * p * 2) * 0.5 + 0.5;
      for (const c of cells) c.glow.alpha = k;
    }, ease.linear);
    for (const c of cells) {
      c.glow.alpha = 0;
      c.glow.tint = 0xffe9a8;
    }
  }

  /** Winning symbols melt; the survivors settle down and new ones snow in from the top. */
  private async tumble(exploding: Pos[], newSymbols: BoardSymbol[][]) {
    const s = this.geo.ch;
    const gone = this.uniq(exploding);
    const goneCells = gone.map((p) => this.cells[p.reel][p.row - 1]);
    this.synth.play('melt');
    await this.tl.tween(260, (p) => {
      for (const c of goneCells) {
        c.sprite.alpha = 1 - p;
        fit(c.sprite, this.symbolSize() * (1 - 0.6 * p));
        c.glow.alpha = 0.6 * (1 - p);
      }
    }, ease.inCubic);
    const moves: { reel: number; row: number; fromY: number }[] = [];
    const next = applyTumble(this.columns, gone, newSymbols);
    this.columns = next.columns;
    next.fromRows.forEach((from, r) => {
      if (!from) return;
      for (let i = 0; i < ROWS; i++) {
        this.setCell(r, i, this.columns[r][i + 1]);
        moves.push({ reel: r, row: i, fromY: from[i] * s + s / 2 });
      }
    });
    const targets = moves.map((m) => this.cellPos(m.reel, m.row).y);
    for (const m of moves) this.cells[m.reel][m.row].sprite.y = m.fromY;
    await this.tl.tween(360, (p) => moves.forEach((m, j) => (this.cells[m.reel][m.row].sprite.y = m.fromY + (targets[j] - m.fromY) * p)), ease.outBack);
  }

  /** A painted banner with the value fitted into its plaque (`plaque` null: the art carries the value). */
  private paintedBanner(art: Texture, value: string, plaque: { cx: number; cy: number; w: number } | null, width: number) {
    const L = this.layout;
    const box = new Container();
    const img = new Sprite(art);
    img.anchor.set(0.5);
    img.scale.set(width / art.orig.width);
    box.addChild(img);
    let v: Text | null = null;
    if (plaque) {
      v = new Text({ text: value, style: textStyle(96, '#ffe9a8') });
      v.anchor.set(0.5);
      v.position.set((plaque.cx - 0.5) * img.width, (plaque.cy - 0.5) * img.height);
      box.addChild(v);
    }
    const fitValue = () => {
      if (!v || !plaque) return;
      v.scale.set(1);
      v.scale.set(Math.min(1, (plaque.w * img.width) / v.width));
    };
    fitValue();
    box.position.set(L.w / 2, L.h / 2);
    return { box, value: v, fitValue };
  }

  private async banner(title: string, value: string, ms: number, sub = '', art: Texture | null = null, plaque: { cx: number; cy: number; w: number } | null = null) {
    const L = this.layout;
    const root = new Container();
    const dim = new Graphics().rect(0, 0, L.w, L.h).fill({ color: 0x020818, alpha: 0.55 });
    if (art) {
      const { box } = this.paintedBanner(art, value, plaque, Math.min(L.w * 0.86, 1000));
      root.addChild(dim, box);
      this.overlay.addChild(root);
      await this.tl.tween(300, (p) => {
        root.alpha = p;
        box.scale.set(0.7 + 0.3 * ease.outBack(p));
      }, ease.linear);
      await this.tl.wait(ms);
      await this.tl.tween(220, (p) => (root.alpha = 1 - p));
      root.destroy({ children: true });
      return;
    }
    const plate = new Graphics().roundRect(-380, -170, 760, 340, 48).fill({ color: 0x0c2252, alpha: 0.92 }).stroke({ color: 0xe8f6ff, width: 5 });
    plate.position.set(L.w / 2, L.h / 2);
    const t = new Text({ text: title, style: textStyle(66, '#d9f2ff') });
    t.anchor.set(0.5);
    t.position.set(L.w / 2, L.h / 2 - 70);
    const v = new Text({ text: value, style: textStyle(96, '#ffe9a8') });
    v.anchor.set(0.5);
    v.position.set(L.w / 2, L.h / 2 + 30);
    const st = new Text({ text: sub, style: textStyle(28, '#ffffff', { fontWeight: '500' }) });
    st.anchor.set(0.5);
    st.position.set(L.w / 2, L.h / 2 + 120);
    root.addChild(dim, plate, t, v, st);
    this.overlay.addChild(root);
    await this.tl.tween(260, (p) => {
      root.alpha = p;
      plate.scale.set(0.8 + 0.2 * p);
    });
    await this.tl.wait(ms);
    await this.tl.tween(220, (p) => (root.alpha = 1 - p));
    root.destroy({ children: true });
  }

  private async bigWin(cents: number) {
    const x = cents / 100;
    const tier = x >= 100 ? 'EPIC WIN' : x >= 50 ? 'MEGA WIN' : x >= 20 ? 'BIG WIN' : null;
    if (!tier) return;
    this.synth.play('bigWin');
    const L = this.layout;
    const root = new Container();
    const dim = new Graphics().rect(0, 0, L.w, L.h).fill({ color: 0x020818, alpha: 0.6 });
    // The painted banner reads "BIG WIN", so it is used for that tier only; MEGA and EPIC stay as text.
    const art = tier === 'BIG WIN' ? this.tex.banners.bigwin : null;
    let t: Container;
    let v: Text;
    let fitValue = () => {};
    if (art) {
      const b = this.paintedBanner(art, this.cb.fmt(0), BANNER_PLAQUE.bigwin, Math.min(L.w * 0.86, 1000));
      t = b.box;
      v = b.value!;
      fitValue = b.fitValue;
      root.addChild(dim, t);
    } else {
      const tt = new Text({ text: tier, style: textStyle(110, '#d9f2ff') });
      tt.anchor.set(0.5);
      tt.position.set(L.w / 2, L.h / 2 - 80);
      t = tt;
      v = new Text({ text: this.cb.fmt(0), style: textStyle(90, '#ffe9a8') });
      v.anchor.set(0.5);
      v.position.set(L.w / 2, L.h / 2 + 50);
      root.addChild(dim, t, v);
    }
    this.overlay.addChild(root);
    this.setHeroPose(true);
    let ticks = 0;
    await this.tl.tween(2200, (p) => {
      v.text = this.cb.fmt(Math.round(cents * p));
      fitValue();
      t.scale.set(1 + 0.06 * Math.sin(p * Math.PI * 6));
      if (Math.floor(p * 20) > ticks) {
        ticks = Math.floor(p * 20);
        this.synth.play('tick', ticks);
      }
    }, ease.outCubic);
    await this.tl.wait(900);
    await this.tl.tween(250, (p) => (root.alpha = 1 - p));
    root.destroy({ children: true });
    this.setHeroPose(false);
  }
}

