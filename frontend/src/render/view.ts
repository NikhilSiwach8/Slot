import { Application, BlurFilter, Container, Graphics, Sprite, Text, type Texture } from 'pixi.js';
import type { Synth } from '../audio/synth';
import type { Presenter } from '../game/roundController';
import type { BetModeName, Book, BookEvent, BoardSymbol, FeatureName, Pos, WildMove } from '../game/types';
import { sceneFor, type SceneName } from './backgrounds';
import { loadTextures, type TextureBank } from './textures';
import { ease, Timeline } from './timeline';

export const DESIGN_W = 1920;
export const DESIGN_H = 1080;
const REELS = 6;
const ROWS = 4;
const CELL = 166;
const GAP = 8;
const PITCH = CELL + GAP;
const GRID_W = REELS * CELL + (REELS - 1) * GAP;
const GRID_H = ROWS * CELL + (ROWS - 1) * GAP;
const X0 = (DESIGN_W - GRID_W) / 2;
const Y0 = 250;
const SPIN_POOL = ['H1', 'H2', 'H3', 'H4', 'H5', 'L1', 'L1', 'L2', 'L2', 'L3', 'L3', 'S'];

export type ViewHooks = {
  /** Win so far this round, in cents of the base bet, always taken from book events. */
  onWin(cents: number): void;
  onFreeSpins(info: { spin: number; total: number; bonus: string } | null): void;
  onScene(title: string): void;
  fmt(cents: number): string;
};

const FEATURE_TITLES: Record<FeatureName, { title: string; color: number; sub: string }> = {
  mini: { title: 'MINI FEATURE SPIN', color: 0x9ff3ff, sub: 'Frost Wilds descend' },
  mega: { title: 'MEGA FEATURE SPIN', color: 0xff8cf0, sub: 'The Aurora Crown awakens' },
  vault: { title: 'SOLSTICE VAULT', color: 0xffd36b, sub: 'Three Solstice Stars open the vault' },
  eternal: { title: 'ETERNAL SOLSTICE', color: 0xffe39a, sub: 'Eternal Wilds stand through the night' },
  forbidden: { title: 'THE FORBIDDEN STAR', color: 0xff4d6d, sub: 'The hidden bonus · 1,000x guaranteed' },
  mystery: { title: 'MYSTERY BONUS', color: 0xc58cff, sub: 'Choose your fate' },
};

const DOOR_LABEL: Record<string, string> = {
  none: 'NO BONUS',
  super: 'SUPER BONUS',
  hidden: 'HIDDEN BONUS',
  reserved: 'RESERVED',
};

type Badge = Container & { txt: Text };

export class GameView implements Presenter {
  app = new Application();
  tl!: Timeline;
  tex!: TextureBank;
  world = new Container();
  private bgA = new Sprite();
  private bgB = new Sprite();
  private sceneName: SceneName | null = null;
  private auroraFx: Sprite[] = [];
  private flakes: { s: Sprite; vx: number; vy: number; w: number }[] = [];
  private reels: Container[] = [];
  private cells: Sprite[][] = [];
  private badges: Badge[][] = [];
  private gridLayer = new Container();
  private eternalLayer = new Container();
  private heldLayer = new Container();
  private fxLayer = new Container();
  private cinema = new Container();
  private dim = new Graphics();
  private eternals = new Map<number, Container>();
  private spinning = false;
  private winSoFar = 0;
  private features: FeatureName[] = [];
  private mode: BetModeName = 'base';
  private firstReveal = true;
  private inCurrent = false;

  constructor(private synth: Synth, private hooks: ViewHooks) {}

  async init(host: HTMLElement) {
    await this.app.init({ resizeTo: host, backgroundAlpha: 0, antialias: true, autoDensity: true, resolution: Math.min(2, window.devicePixelRatio || 1) });
    host.appendChild(this.app.canvas);
    this.tl = new Timeline(this.app.ticker);
    this.tex = await loadTextures(CELL);
    this.app.stage.addChild(this.bgA, this.bgB);
    this.bgB.alpha = 0;
    this.app.stage.addChild(this.world);
    this.buildAurora();
    this.buildFrame();
    this.buildGrid();
    this.world.addChild(this.eternalLayer, this.heldLayer, this.fxLayer);
    this.buildSnow();
    this.app.stage.addChild(this.cinema);
    await this.setScene('base', true);
    this.layout();
    this.app.renderer.on('resize', () => this.layout());
    this.app.ticker.add((t) => this.animateAmbient(t.deltaMS));
    this.applyBoard(this.randomBoard());
  }

  setMode(mode: BetModeName) {
    this.mode = mode;
    if (!this.features.length) void this.setScene(sceneFor(mode, null));
  }

  setTurbo(on: boolean) {
    this.tl.speed = on ? 0.4 : 1;
  }

  skip() {
    this.tl.skip();
  }

  /** Scale the 1920x1080 design to the viewport; portrait screens get a taller, narrower fit. */
  private layout() {
    const w = this.app.screen.width;
    const h = this.app.screen.height;
    const portrait = h > w * 1.1;
    const usableH = h - (portrait ? 230 : 110);
    const block = Y0 + GRID_H + 40 - 50;
    const s = portrait ? Math.min(w / (GRID_W + 80), (usableH - 70) / block) : Math.min(w / DESIGN_W, usableH / DESIGN_H);
    this.world.scale.set(s);
    this.world.x = (w - DESIGN_W * s) / 2;
    // Portrait: centre the logo + grid block (design y 50..Y0+GRID_H+40) below the top bar.
    this.world.y = portrait ? Math.max(70, 70 + (usableH - 70 - block * s) / 2) - 50 * s : Math.max(0, (usableH - DESIGN_H * s) / 2);
    for (const bg of [this.bgA, this.bgB]) {
      if (!bg.texture || bg.texture.width <= 1) continue;
      const k = Math.max(w / bg.texture.width, h / bg.texture.height);
      bg.scale.set(k);
      bg.x = (w - bg.texture.width * k) / 2;
      bg.y = (h - bg.texture.height * k) / 2;
    }
    this.cinema.children.forEach((c) => (c as Container & { relayout?: () => void }).relayout?.());
  }

  async setScene(name: SceneName, instant = false) {
    if (name === this.sceneName) return;
    this.sceneName = name;
    const t = await this.tex.scene(name);
    this.hooks.onScene(name);
    this.bgB.texture = t;
    this.layout();
    if (instant || this.tl.instant) {
      this.bgA.texture = t;
      this.bgB.alpha = 0;
      this.layout();
      return;
    }
    await this.tl.tween(900, (p) => (this.bgB.alpha = p), ease.inOutSine);
    this.bgA.texture = t;
    this.bgB.alpha = 0;
    this.layout();
    const mood = name === 'forbidden' ? 'tense' : name === 'eternal' || name === 'mega' || name === 'vault' ? 'grand' : name === 'mini' || name === 'mystery' ? 'bright' : 'calm';
    this.synth.setMood(mood);
  }

  // ---------------------------------------------------------------- construction
  private buildAurora() {
    const tints = [0x5cffc0, 0x7d6bff, 0x4fd0ff];
    for (let i = 0; i < 3; i++) {
      const s = new Sprite(this.tex.glow);
      s.anchor.set(0.5);
      s.tint = tints[i];
      s.blendMode = 'add';
      s.alpha = 0.18;
      s.scale.set(7, 1.6);
      s.position.set(400 + i * 560, 170 + i * 40);
      this.auroraFx.push(s);
      this.world.addChild(s);
    }
  }

  private buildFrame() {
    const g = new Graphics();
    g.roundRect(X0 - 34, Y0 - 34, GRID_W + 68, GRID_H + 68, 40).fill({ color: 0x050b22, alpha: 0.72 });
    g.roundRect(X0 - 34, Y0 - 34, GRID_W + 68, GRID_H + 68, 40).stroke({ width: 5, color: 0xe9c97a, alpha: 0.9 });
    g.roundRect(X0 - 22, Y0 - 22, GRID_W + 44, GRID_H + 44, 30).stroke({ width: 2, color: 0x9fe6ff, alpha: 0.5 });
    for (let r = 1; r < REELS; r++) {
      const x = X0 + r * PITCH - GAP / 2;
      g.moveTo(x, Y0 - 6).lineTo(x, Y0 + GRID_H + 6).stroke({ width: 1, color: 0x9fe6ff, alpha: 0.18 });
    }
    this.world.addChild(g);
    const title = new Text({
      text: 'WINTERLIGHTS',
      style: { fontFamily: 'Georgia, "Times New Roman", serif', fontSize: 96, fontWeight: '900', fill: 0xfff4d6, letterSpacing: 18, stroke: { color: 0x6a3d00, width: 6 }, dropShadow: { color: 0xffc95a, blur: 24, distance: 0, alpha: 0.8 } },
    });
    title.anchor.set(0.5);
    title.position.set(DESIGN_W / 2, 118);
    const sub = new Text({ text: 'THE MIDNIGHT CURRENT', style: { fontFamily: 'Georgia, serif', fontSize: 30, fill: 0x9fe6ff, letterSpacing: 14 } });
    sub.anchor.set(0.5);
    sub.position.set(DESIGN_W / 2, 186);
    this.world.addChild(title, sub);
  }

  private buildGrid() {
    const mask = new Graphics().roundRect(X0 - 4, Y0 - 4, GRID_W + 8, GRID_H + 8, 22).fill(0xffffff);
    this.gridLayer.mask = mask;
    this.world.addChild(mask, this.gridLayer);
    for (let r = 0; r < REELS; r++) {
      const reel = new Container();
      reel.x = X0 + r * PITCH;
      reel.y = Y0;
      this.gridLayer.addChild(reel);
      this.reels.push(reel);
      this.cells.push([]);
      this.badges.push([]);
      for (let row = -1; row < ROWS; row++) {
        const s = new Sprite(this.tex.symbols.L1);
        s.width = s.height = CELL;
        s.y = row * PITCH;
        reel.addChild(s);
        this.cells[r].push(s);
      }
      for (let row = 0; row < ROWS; row++) {
        const b = this.makeBadge();
        b.position.set(reel.x + CELL - 30, Y0 + row * PITCH + 30);
        this.badges[r].push(b);
        this.fxLayer.addChild(b);
      }
    }
    this.dim.rect(X0 - 4, Y0 - 4, GRID_W + 8, GRID_H + 8).fill({ color: 0x000010, alpha: 0.55 });
    this.dim.alpha = 0;
    this.world.addChild(this.dim);
  }

  private makeBadge(): Badge {
    const c = new Container() as Badge;
    const g = new Graphics().circle(0, 0, 26).fill({ color: 0x1a0f3a }).circle(0, 0, 26).stroke({ width: 4, color: 0xffd36b });
    const t = new Text({ text: '', style: { fontFamily: 'Georgia, serif', fontWeight: '900', fontSize: 24, fill: 0xffffff } });
    t.anchor.set(0.5);
    c.addChild(g, t);
    c.txt = t;
    c.visible = false;
    return c;
  }

  private setBadge(b: Badge, mult: number | undefined) {
    b.visible = !!mult && mult > 1;
    if (b.visible) b.txt.text = `x${mult}`;
  }

  private buildSnow() {
    const layer = new Container();
    this.app.stage.addChild(layer);
    for (let i = 0; i < 140; i++) {
      const s = new Sprite(this.tex.flake);
      s.anchor.set(0.5);
      const k = 0.2 + Math.random() * 0.6;
      s.scale.set(k);
      s.alpha = 0.35 + Math.random() * 0.5;
      s.x = Math.random() * window.innerWidth;
      s.y = Math.random() * window.innerHeight;
      layer.addChild(s);
      this.flakes.push({ s, vx: (Math.random() - 0.5) * 0.02, vy: 0.02 + k * 0.05, w: Math.random() * 6 });
    }
  }

  private animateAmbient(dt: number) {
    const t = performance.now() / 1000;
    this.auroraFx.forEach((s, i) => {
      s.alpha = 0.12 + 0.1 * Math.sin(t * 0.3 + i * 2);
      s.x = 400 + i * 560 + Math.sin(t * 0.1 + i) * 120;
    });
    const w = this.app.screen.width;
    const h = this.app.screen.height;
    for (const f of this.flakes) {
      f.w += dt * 0.001;
      f.s.x += (f.vx + Math.sin(f.w) * 0.015) * dt;
      f.s.y += f.vy * dt;
      if (f.s.y > h + 10) {
        f.s.y = -10;
        f.s.x = Math.random() * w;
      }
      if (f.s.x < -10) f.s.x = w + 10;
      if (f.s.x > w + 10) f.s.x = -10;
    }
  }

  // ---------------------------------------------------------------- board helpers
  private cellCenter(reel: number, visRow: number) {
    return { x: X0 + reel * PITCH + CELL / 2, y: Y0 + visRow * PITCH + CELL / 2 };
  }

  private posCenter(p: Pos) {
    return this.cellCenter(p.reel, p.row - 1);
  }

  private randomBoard(): BoardSymbol[][] {
    return Array.from({ length: REELS }, () => Array.from({ length: ROWS + 2 }, () => ({ name: SPIN_POOL[Math.floor(Math.random() * SPIN_POOL.length)] })));
  }

  private texFor(name: string): Texture {
    return this.tex.symbols[name] ?? this.tex.symbols.L1;
  }

  /** Draws a padded reveal board (rows 0..5; visible 1..4). */
  private applyBoard(board: BoardSymbol[][]) {
    const eternalReels = new Map<number, number>();
    for (let r = 0; r < REELS; r++) {
      const col = board[r];
      this.cells[r][0].texture = this.texFor(col[0]?.name ?? 'L1');
      for (let row = 0; row < ROWS; row++) {
        const sym = col[row + 1];
        const sp = this.cells[r][row + 1];
        sp.texture = this.texFor(sym.name === 'WE' ? 'L1' : sym.name);
        sp.width = sp.height = CELL;
        sp.alpha = sym.name === 'WE' ? 0 : 1;
        const mult = typeof sym.multiplier === 'number' ? sym.multiplier : undefined;
        this.setBadge(this.badges[r][row], sym.name === 'WE' ? undefined : mult);
        if (sym.name === 'WE') eternalReels.set(r, mult ?? 1);
      }
    }
    for (const [reel, c] of this.eternals) {
      if (!eternalReels.has(reel)) {
        c.destroy({ children: true });
        this.eternals.delete(reel);
      }
    }
    for (const [reel, mult] of eternalReels) this.ensureEternal(reel, mult);
  }

  private ensureEternal(reel: number, mult: number) {
    let c = this.eternals.get(reel);
    if (!c) {
      c = new Container();
      const s = new Sprite(this.tex.symbols.WE);
      s.width = CELL;
      s.height = GRID_H;
      c.addChild(s);
      const b = this.makeBadge();
      b.position.set(CELL / 2, 34);
      c.addChild(b);
      c.position.set(X0 + reel * PITCH, Y0);
      this.eternalLayer.addChild(c);
      this.eternals.set(reel, c);
    }
    const b = c.children[1] as Badge;
    b.visible = true;
    b.txt.text = `x${mult}`;
    return c;
  }

  private async spin(board: BoardSymbol[][], anticipation: number[], quick: boolean) {
    this.spinning = true;
    this.synth.play('spin');
    const blur = new BlurFilter({ strength: 0, quality: 2 });
    blur.strengthX = 0;
    const offsets = new Array(REELS).fill(0);
    const stopped = new Array(REELS).fill(false);
    const speed = 3.6; // px per ms
    const tick = (t: { deltaMS: number }) => {
      for (let r = 0; r < REELS; r++) {
        if (stopped[r]) continue;
        offsets[r] += speed * Math.min(t.deltaMS, 40);
        while (offsets[r] >= PITCH) {
          offsets[r] -= PITCH;
          const col = this.cells[r];
          for (let i = col.length - 1; i > 0; i--) col[i].texture = col[i - 1].texture;
          col[0].texture = this.texFor(SPIN_POOL[Math.floor(Math.random() * SPIN_POOL.length)]);
        }
        this.cells[r].forEach((s, i) => (s.y = (i - 1) * PITCH + offsets[r]));
      }
    };
    for (const row of this.badges) for (const b of row) b.visible = false;
    if (!this.tl.instant) {
      this.gridLayer.filters = [blur];
      blur.strengthY = 10;
      this.app.ticker.add(tick);
    }
    const base = quick ? 260 : 520;
    const stagger = quick ? 70 : 140;
    for (let r = 0; r < REELS; r++) {
      await this.tl.wait(r === 0 ? base : stagger + (anticipation[r] > 0 ? (quick ? 300 : 700) : 0));
      stopped[r] = true;
      this.cells[r].forEach((s, i) => (s.y = (i - 1) * PITCH));
      this.stopReel(r, board);
      this.synth.play('stop', r);
      void this.tl.tween(220, (p) => (this.reels[r].y = Y0 - 26 * (1 - p)), ease.outBack);
    }
    this.app.ticker.remove(tick);
    this.gridLayer.filters = [];
    this.applyBoard(board);
    this.spinning = false;
  }

  private stopReel(r: number, board: BoardSymbol[][]) {
    const col = board[r];
    this.cells[r][0].texture = this.texFor(col[0].name);
    for (let row = 0; row < ROWS; row++) {
      const name = col[row + 1].name;
      this.cells[r][row + 1].texture = this.texFor(name === 'WE' ? 'L1' : name);
    }
  }

  private pulse(p: Pos, color = 0xffffff, ms = 700) {
    const c = this.posCenter(p);
    const g = new Sprite(this.tex.glow);
    g.anchor.set(0.5);
    g.tint = color;
    g.blendMode = 'add';
    g.position.set(c.x, c.y);
    this.fxLayer.addChild(g);
    return this.tl
      .tween(ms, (k) => {
        g.scale.set(0.6 + k * 0.9);
        g.alpha = Math.sin(k * Math.PI);
      })
      .then(() => g.destroy());
  }

  private banner(text: string, color: number, y = Y0 + GRID_H / 2, size = 64) {
    const t = new Text({ text, style: { fontFamily: 'Georgia, serif', fontWeight: '900', fontSize: size, fill: color, stroke: { color: 0x120820, width: 8 }, letterSpacing: 6, align: 'center', dropShadow: { color, blur: 18, distance: 0, alpha: 0.7 } } });
    t.anchor.set(0.5);
    t.position.set(DESIGN_W / 2, y);
    this.fxLayer.addChild(t);
    return t;
  }

  // ---------------------------------------------------------------- cinematics
  private async cinematic(title: string, sub: string, color: number, holdMs: number, sfx: 'feature' | 'star' | 'bigWin' | 'swell' = 'feature') {
    const veil = new Graphics();
    const rays = new Container();
    const host = new Container() as Container & { relayout?: () => void };
    const t1 = new Text({ text: title, style: { fontFamily: 'Georgia, serif', fontWeight: '900', fontSize: 110, fill: color, letterSpacing: 10, align: 'center', stroke: { color: 0x0a0418, width: 10 }, dropShadow: { color, blur: 30, distance: 0, alpha: 0.9 } } });
    const t2 = new Text({ text: sub, style: { fontFamily: 'Georgia, serif', fontSize: 40, fill: 0xffffff, letterSpacing: 6, align: 'center' } });
    t1.anchor.set(0.5);
    t2.anchor.set(0.5);
    for (let i = 0; i < 12; i++) {
      const r = new Sprite(this.tex.glow);
      r.anchor.set(0.5, 1);
      r.scale.set(0.35, 6);
      r.tint = color;
      r.blendMode = 'add';
      r.alpha = 0.35;
      r.rotation = (i * Math.PI) / 6;
      rays.addChild(r);
    }
    host.addChild(veil, rays, t1, t2);
    host.relayout = () => {
      const w = this.app.screen.width;
      const h = this.app.screen.height;
      veil.clear().rect(0, 0, w, h).fill({ color: 0x03020c, alpha: 0.78 });
      const k = Math.min(w / DESIGN_W, h / DESIGN_H) * (h > w ? 1.6 : 1);
      rays.position.set(w / 2, h / 2);
      rays.scale.set(k);
      t1.position.set(w / 2, h / 2 - 30 * k);
      t2.position.set(w / 2, h / 2 + 80 * k);
      t1.scale.set(k * Math.min(1, (w * 0.92) / Math.max(1, t1.width / Math.max(t1.scale.x, 0.001))));
      t2.scale.set(k);
    };
    host.relayout();
    host.alpha = 0;
    this.cinema.addChild(host);
    this.synth.play(sfx);
    const spinRays = (tk: { deltaMS: number }) => (rays.rotation += tk.deltaMS * 0.0002);
    this.app.ticker.add(spinRays);
    const k0 = t1.scale.x;
    await this.tl.tween(500, (p) => {
      host.alpha = p;
      t1.scale.set(k0 * (0.6 + 0.4 * p));
    }, ease.outBack);
    t1.scale.set(k0);
    await this.tl.wait(holdMs);
    await this.tl.tween(400, (p) => (host.alpha = 1 - p));
    this.app.ticker.remove(spinRays);
    host.destroy({ children: true });
  }

  private async countUp(label: string, color: number, cents: number, ms: number) {
    const t = this.banner(label, color, Y0 + GRID_H / 2 - 70, 88);
    const a = this.banner(this.hooks.fmt(0), 0xffffff, Y0 + GRID_H / 2 + 50, 72);
    this.dim.alpha = 0.8;
    let lastTick = 0;
    await this.tl.tween(ms, (p) => {
      a.text = this.hooks.fmt(Math.round(cents * p));
      if (p - lastTick > 0.04) {
        lastTick = p;
        this.synth.play('tick', Math.round(p * 20));
      }
    }, ease.outCubic);
    a.text = this.hooks.fmt(cents);
    await this.tl.wait(900);
    t.destroy();
    a.destroy();
    this.dim.alpha = 0;
  }

  // ---------------------------------------------------------------- book presentation
  async present(book: Book, opts: { startAt: number; milestone: (i: number) => void; recovering: boolean }) {
    this.winSoFar = 0;
    this.features = [];
    this.firstReveal = true;
    this.inCurrent = false;
    this.hooks.onWin(0);
    this.hooks.onFreeSpins(null);
    for (let i = 0; i < book.events.length; i++) {
      this.tl.instant = i < opts.startAt;
      const e = book.events[i];
      await this.handle(e, book, opts.milestone);
    }
    this.tl.instant = false;
    this.heldLayer.removeChildren().forEach((c) => c.destroy());
    if (this.features.length) {
      this.features = [];
      await this.setScene(sceneFor(this.mode, null));
    }
    this.hooks.onFreeSpins(null);
  }

  private async handle(e: BookEvent, book: Book, milestone: (i: number) => void) {
    switch (e.type) {
      case 'reveal': {
        const quick = !this.firstReveal;
        this.firstReveal = false;
        await this.spin(e.board, e.anticipation ?? [], quick || this.inCurrent);
        this.heldLayer.removeChildren().forEach((c) => c.destroy());
        await this.tl.wait(120);
        return;
      }
      case 'wildsLanded':
        this.synth.play('wildLand');
        await Promise.all(e.wilds.map((w) => this.pulse(w, w.kind === 'WF' ? 0x9fe6ff : w.kind === 'WE' ? 0xffd36b : 0x7dffcf, 650)));
        return;
      case 'winInfo': {
        if (!e.wins.length) return;
        const positions = new Map<string, Pos>();
        for (const w of e.wins) for (const p of w.positions) positions.set(`${p.reel}:${p.row}`, p);
        this.winSoFar += e.totalWin;
        this.hooks.onWin(this.winSoFar);
        this.synth.play('win', Math.min(12, Math.floor(Math.log2(1 + e.totalWin / 50))));
        this.dim.alpha = 0.55;
        const lift = [...positions.values()].map((p) => {
          const s = new Sprite(this.cells[p.reel][p.row].texture);
          s.anchor.set(0.5);
          const c = this.posCenter(p);
          s.position.set(c.x, c.y);
          s.width = s.height = CELL;
          this.fxLayer.addChild(s);
          return s;
        });
        const label = this.banner(`${this.hooks.fmt(e.totalWin)}`, 0xffe9a8, Y0 + GRID_H + 70, 54);
        await Promise.all([...positions.values()].map((p) => this.pulse(p, 0xffe9a8, 900)));
        await this.tl.tween(300, (p) => lift.forEach((s) => (s.alpha = 1 - p)));
        lift.forEach((s) => s.destroy());
        label.destroy();
        this.dim.alpha = 0;
        return;
      }
      case 'scatterCheck': {
        for (let i = 0; i < e.positions.length; i++) {
          this.synth.play('scatter', i);
          void this.pulse(e.positions[i], 0xffd36b, 900);
          await this.tl.wait(220);
        }
        if (e.count >= 3) {
          const b = this.banner(`${e.count} SOLSTICE STARS`, 0xffd36b);
          await this.tl.wait(1100);
          b.destroy();
        }
        return;
      }
      case 'currentRespin': {
        this.inCurrent = true;
        if (e.respin === 1) {
          const b = this.banner('THE MIDNIGHT CURRENT', 0x9fe6ff, Y0 - 60, 46);
          await this.tl.wait(700);
          b.destroy();
        }
        return;
      }
      case 'wildMove':
        await this.animateMoves(e.moves);
        return;
      case 'frostMarks':
        if (e.added.length) {
          this.synth.play('frost');
          for (const f of e.added) this.hold(f, 'FM');
        }
        await Promise.all(e.expired.map((p) => this.pulse(p, 0x9fe6ff, 400)));
        return;
      case 'eternalWilds':
        for (const a of e.added) {
          this.synth.play('eternal');
          const c = this.ensureEternal(a.reel, a.mult);
          await this.tl.tween(700, (p) => {
            c.scale.y = p;
            c.y = Y0 + (GRID_H * (1 - p)) / 2;
          }, ease.outBack);
        }
        for (const reel of e.expired) {
          const c = this.eternals.get(reel);
          if (!c) continue;
          await this.tl.tween(500, (p) => (c.alpha = 1 - p));
          c.destroy({ children: true });
          this.eternals.delete(reel);
        }
        for (const a of e.active) this.ensureEternal(a.reel, a.mult);
        return;
      case 'currentEnd':
        this.inCurrent = false;
        return;
      case 'featureTrigger': {
        milestone(e.index);
        this.features.push(e.feature);
        const f = FEATURE_TITLES[e.feature];
        if (e.feature === 'mini' || e.feature === 'mega' || e.feature === 'mystery') {
          await Promise.all([this.cinematic(f.title, f.sub, f.color, e.feature === 'mini' ? 1200 : 1800, e.feature === 'mega' ? 'swell' : 'feature'), this.setScene(e.feature)]);
        } else {
          await this.setScene(e.feature);
        }
        return;
      }
      case 'bonusEnter': {
        milestone(e.index);
        const f = FEATURE_TITLES[e.bonus];
        await this.cinematic(f.title, `${e.totalFs} FREE SPINS\n${f.sub}`, f.color, e.bonus === 'forbidden' ? 2600 : 2000, e.bonus === 'forbidden' ? 'star' : 'feature');
        this.hooks.onFreeSpins({ spin: 0, total: e.totalFs, bonus: f.title });
        return;
      }
      case 'updateFreeSpin': {
        milestone(e.index);
        const bonus = this.features[this.features.length - 1];
        this.hooks.onFreeSpins({ spin: e.amount, total: e.total, bonus: bonus ? FEATURE_TITLES[bonus].title : '' });
        return;
      }
      case 'bonusRetrigger': {
        this.synth.play('feature');
        await Promise.all(e.positions.map((p) => this.pulse(p, 0xffd36b, 900)));
        const b = this.banner(`+${e.addedFs} FREE SPINS`, 0xffd36b);
        await this.tl.wait(1200);
        b.destroy();
        return;
      }
      case 'featureWilds': {
        this.synth.play('wildLand');
        for (const w of e.wilds) {
          const c = this.posCenter(w);
          const s = new Sprite(this.texFor('W'));
          s.anchor.set(0.5);
          s.width = s.height = CELL;
          s.position.set(c.x, -200);
          this.fxLayer.addChild(s);
          await this.tl.tween(380, (p) => (s.y = -200 + (c.y + 200) * p), ease.outBack);
          s.destroy();
          this.hold(w, 'W', w.mult);
          void this.pulse(w, 0xff8cf0, 600);
          this.synth.play('stop', w.reel);
        }
        await this.tl.wait(300);
        return;
      }
      case 'mysteryTrigger':
        this.synth.play('mystery');
        await this.pulse(e.position, 0xc58cff, 1000);
        return;
      case 'mysteryReveal':
        await this.mysteryDoors(e.doors, e.chosenDoor, e.awardedFeature);
        return;
      case 'starGuarantee': {
        if (e.topUp <= 0) return;
        this.winSoFar += e.topUp;
        this.hooks.onWin(this.winSoFar);
        await this.cinematic('STAR GUARANTEE', `The Forbidden Star pays at least ${this.hooks.fmt(e.guaranteed)}`, 0xff4d6d, 1800, 'star');
        return;
      }
      case 'freeSpinEnd':
        return;
      case 'featureEnd': {
        const f = FEATURE_TITLES[e.feature];
        this.features.pop();
        // The feature behind the Mystery door already showed its own win; don't count it up twice.
        if (e.feature === 'mystery') {
          await this.setScene(sceneFor(this.mode, this.features[this.features.length - 1] ?? null));
          return;
        }
        this.hooks.onFreeSpins(null);
        await this.countUp(`${f.title} WIN`, f.color, e.amount, e.feature === 'mini' ? 1200 : 2200);
        await this.setScene(sceneFor(this.mode, this.features[this.features.length - 1] ?? null));
        return;
      }
      case 'wincap':
        await this.cinematic('MAX WIN', '10,000x · The Midnight Current runs dry', 0xffd36b, 2600, 'bigWin');
        return;
      case 'setWin':
      case 'setTotalWin':
        return;
      case 'finalWin': {
        this.winSoFar = e.amount;
        this.hooks.onWin(e.amount);
        const x = e.amount / 100;
        const tier = x >= 1000 ? 'LEGENDARY WIN' : x >= 200 ? 'EPIC WIN' : x >= 50 ? 'MEGA WIN' : x >= 15 ? 'BIG WIN' : null;
        if (tier) {
          this.synth.play('bigWin');
          await this.countUp(tier, 0xffd36b, e.amount, Math.min(6000, 1500 + x * 6));
        }
        void book;
        return;
      }
    }
  }

  /** A sprite that stays on its cell through the next spin (moved Wilds, Frost Marks). */
  private hold(p: Pos, name: string, mult?: number) {
    const c = this.posCenter(p);
    const s = new Sprite(this.texFor(name));
    s.anchor.set(0.5);
    s.width = s.height = CELL;
    s.position.set(c.x, c.y);
    s.label = `${p.reel}:${p.row}`;
    this.heldLayer.addChild(s);
    if (mult && mult > 1) {
      const b = this.makeBadge();
      b.position.set(c.x + CELL / 2 - 30, c.y - CELL / 2 + 30);
      this.setBadge(b, mult);
      b.txt.text = `x${mult}`;
      (s as Sprite & { badge?: Badge }).badge = b;
      this.heldLayer.addChild(b);
    }
    return s;
  }

  private async animateMoves(moves: WildMove[]) {
    this.synth.play('move');
    const flights: Promise<void>[] = [];
    const arrivals = new Map<string, Sprite>();
    for (const m of moves) {
      const from = this.posCenter(m.from);
      const sp = this.cells[m.from.reel][m.from.row];
      const badge = this.badges[m.from.reel][m.from.row - 1];
      badge.visible = false;
      const s = new Sprite(this.texFor(m.kind));
      s.anchor.set(0.5);
      s.width = s.height = CELL;
      s.position.set(from.x, from.y);
      this.fxLayer.addChild(s);
      sp.texture = this.texFor(m.kind === 'WF' ? 'FM' : 'L3');
      sp.alpha = m.kind === 'WF' ? 1 : 0.15;
      const to = m.to ? this.posCenter(m.to) : { x: from.x - PITCH * 1.4, y: from.y };
      flights.push(
        this.tl
          .tween(520, (p) => {
            s.x = from.x + (to.x - from.x) * p;
            s.y = from.y + (to.y - from.y) * p - Math.sin(p * Math.PI) * 30;
            if (!m.to) s.alpha = 1 - p;
          }, ease.inOutSine)
          .then(() => {
            s.destroy();
            if (m.absorbedBy !== undefined && m.absorbedBy !== null) {
              this.ensureEternal(m.absorbedBy, m.resultMult ?? m.mult);
              void this.pulse({ reel: m.absorbedBy, row: 2 }, 0xffd36b, 700);
              return;
            }
            if (!m.to) return;
            const key = `${m.to.reel}:${m.to.row}`;
            const prev = arrivals.get(key);
            if (prev) {
              (prev as Sprite & { badge?: Badge }).badge?.destroy();
              prev.destroy();
            }
            const mult = m.mergedWith ? m.resultMult ?? m.mult : m.mult;
            arrivals.set(key, this.hold(m.to, m.kind, mult));
            if (m.mergedWith) {
              this.synth.play('wildLand');
              void this.pulse(m.to, 0xffffff, 600);
            }
          }),
      );
    }
    await Promise.all(flights);
    await this.tl.wait(150);
  }

  private async mysteryDoors(doors: string[], chosen: number, awarded: string) {
    const host = new Container();
    this.fxLayer.addChild(host);
    const w = 300;
    const gap = 60;
    const x0 = DESIGN_W / 2 - (doors.length * w + (doors.length - 1) * gap) / 2;
    const panels: Container[] = [];
    doors.forEach((d, i) => {
      const c = new Container();
      const g = new Graphics().roundRect(0, 0, w, 420, 24).fill({ color: 0x2a145a }).roundRect(0, 0, w, 420, 24).stroke({ width: 6, color: 0xc58cff });
      const q = new Text({ text: '?', style: { fontFamily: 'Georgia, serif', fontWeight: '900', fontSize: 160, fill: 0xe8d4ff } });
      q.anchor.set(0.5);
      q.position.set(w / 2, 210);
      const lab = new Text({ text: DOOR_LABEL[d] ?? d.toUpperCase(), style: { fontFamily: 'Georgia, serif', fontWeight: '900', fontSize: 34, fill: 0xffffff, align: 'center', wordWrap: true, wordWrapWidth: w - 30 } });
      lab.anchor.set(0.5);
      lab.position.set(w / 2, 210);
      lab.alpha = 0;
      c.addChild(g, q, lab);
      c.position.set(x0 + i * (w + gap), Y0 + 130);
      host.addChild(c);
      panels.push(c);
    });
    this.dim.alpha = 0.8;
    await this.tl.wait(900);
    const open = async (i: number, strong: boolean) => {
      const c = panels[i];
      this.synth.play('door');
      const q = c.children[1] as Text;
      const lab = c.children[2] as Text;
      await this.tl.tween(450, (p) => {
        q.alpha = 1 - p;
        lab.alpha = p;
        if (strong) c.scale.set(1 + 0.08 * Math.sin(p * Math.PI));
      });
      if (!strong) c.alpha = 0.45;
    };
    await open(chosen, true);
    await this.tl.wait(700);
    await Promise.all(panels.map((_, i) => (i === chosen ? Promise.resolve() : open(i, false))));
    const msg = awarded && awarded !== 'none' ? `${(FEATURE_TITLES[awarded as FeatureName]?.title ?? awarded.toUpperCase())} AWARDED` : 'THE GIFT WAS EMPTY';
    const b = this.banner(msg, 0xe8d4ff, Y0 + GRID_H + 40, 48);
    await this.tl.wait(1400);
    b.destroy();
    host.destroy({ children: true });
    this.dim.alpha = 0;
  }

  isBusy() {
    return this.spinning;
  }
}
