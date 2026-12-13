import { Application, Container, Graphics, Sprite, Text, type TextStyleOptions } from 'pixi.js';
import type { Synth } from '../audio/synth';
import type { Presenter } from '../game/roundController';
import type { BetModeName, Book, BookEvent, BoardSymbol, Pos } from '../game/types';
import { applyTumble } from '../game/board';
import { loadTextures, type TextureBank } from './textures';
import { ease, Timeline } from './timeline';

const ROWS = 5;
const REELS = 5;

/** Design-space layouts. Everything is placed in these coordinates and the world is scaled to fit. */
const LAYOUTS = {
  landscape: {
    w: 1920, h: 1080, cell: 136,
    board: { x: 620, y: 206 },
    logo: { x: 36, y: 26, w: 500 },
    hero: { x: 1450, y: 236, w: 400, show: true },
    orb: { x: 960, y: 150 },
    fsPanel: { x: 290, y: 380 },
  },
  portrait: {
    w: 1080, h: 1920, cell: 186,
    board: { x: 75, y: 470 },
    logo: { x: 290, y: 30, w: 500 },
    hero: { x: 0, y: 0, w: 0, show: false },
    orb: { x: 540, y: 410 },
    fsPanel: { x: 540, y: 1450 },
  },
};
type Layout = (typeof LAYOUTS)['landscape'];

type Cell = { name: string; sprite: Sprite; glow: Sprite };

export type ViewCallbacks = {
  onWin(cents: number): void;
  onFreeSpins(info: { spin: number; total: number } | null): void;
  fmt(cents: number): string;
};

const textStyle = (size: number, fill = '#ffffff', extra: Partial<TextStyleOptions> = {}): TextStyleOptions => ({
  fontFamily: 'Georgia, "Times New Roman", serif',
  fontSize: size,
  fontWeight: '900',
  fill,
  stroke: { color: '#0b1838', width: Math.max(3, size / 9) },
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
  private boardMask = new Graphics();
  private logo = new Sprite();
  private hero = new Sprite();
  private orb = new Container();
  private orbText!: Text;
  private orbLabel!: Text;
  private tumbleText!: Text;
  private fsPanel = new Container();
  private fsText!: Text;

  private cells: Cell[][] = [];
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
    this.boardLayer.addChild(this.frame, this.cellsLayer, this.fxLayer, this.boardMask);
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
    const prevCell = this.layout.cell;
    this.pickLayout();
    const L = this.layout;
    const W = window.innerWidth;
    const H = window.innerHeight;
    const s = Math.min(W / L.w, H / L.h);
    this.world.scale.set(s);
    this.world.position.set((W - L.w * s) / 2, (H - L.h * s) / 2);
    const bs = Math.max(W / 1920, H / 1080);
    this.bg.scale.set((1920 * bs) / this.bg.texture.width);
    this.bg.position.set((W - 1920 * bs) / 2, (H - 1080 * bs) / 2);

    this.logo.width = L.logo.w;
    this.logo.height = (L.logo.w * 300) / 560;
    this.logo.position.set(L.logo.x, L.logo.y);
    this.hero.visible = L.hero.show;
    this.hero.width = L.hero.w;
    this.hero.height = (L.hero.w * 900) / 520;
    this.hero.position.set(L.hero.x, L.hero.y);
    this.boardLayer.position.set(L.board.x, L.board.y);
    this.orb.position.set(L.orb.x, L.orb.y);
    this.fsPanel.position.set(L.fsPanel.x, L.fsPanel.y);
    this.drawFrame();
    if (prevCell !== L.cell) this.buildCells();
    this.renderColumns();
  }

  private drawFrame() {
    const c = this.layout.cell;
    const w = c * REELS;
    const h = c * ROWS;
    const f = this.frame.clear();
    // Frosted glass panel with a silver rim and snow piled along the top edge.
    f.roundRect(-34, -34, w + 68, h + 68, 40).fill({ color: 0xcfe8ff, alpha: 0.22 }).stroke({ color: 0xe8f6ff, width: 6 });
    f.roundRect(-14, -14, w + 28, h + 28, 26).fill({ color: 0x0a1838, alpha: 0.72 }).stroke({ color: 0x9cc8ef, width: 3 });
    for (let r = 1; r < REELS; r++) f.moveTo(r * c, 0).lineTo(r * c, h).stroke({ color: 0x9cc8ef, alpha: 0.18, width: 2 });
    for (let x = -30; x < w + 30; x += 46) f.circle(x + 23, -34, 22 + ((x / 46) % 3) * 5).fill({ color: 0xffffff, alpha: 0.95 });
    for (const [x, y] of [[-34, -34], [w + 34, -34], [-34, h + 34], [w + 34, h + 34]]) {
      f.circle(x, y, 18).fill({ color: 0xd9e9f7 }).stroke({ color: 0x7fa3c8, width: 3 });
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
    this.orb.addChild(halo, g, this.orbText, this.orbLabel);
  }

  private buildCells() {
    for (const col of this.cells) for (const c of col) {
      c.sprite.destroy();
      c.glow.destroy();
    }
    this.cellsLayer.removeChildren();
    this.cells = [];
    const s = this.layout.cell;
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
    const s = this.layout.cell;
    return { x: reel * s + s / 2, y: visRow * s + s / 2 };
  }

  private setCell(reel: number, visRow: number, name: string) {
    const c = this.cells[reel][visRow];
    c.name = name;
    c.sprite.texture = this.tex.symbols[name] ?? this.tex.symbols.L1;
    const size = this.layout.cell * 0.9;
    c.sprite.width = c.sprite.height = size;
    c.sprite.alpha = 1;
    const p = this.cellPos(reel, visRow);
    c.sprite.position.set(p.x, p.y);
    c.glow.position.set(p.x, p.y);
    c.glow.alpha = 0;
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
        await this.banner('FREE SPINS', `${e.totalFs}`, 1800, 'The globe is shaken!');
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
        await this.banner('MAX WIN', '10,000x', 2400, 'The wish came true');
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
    this.bg.texture = on ? this.tex.scene.free : this.tex.scene.base;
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
    const s = this.layout.cell;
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
    const s = this.layout.cell;
    pop.position.set((s * REELS) / 2, (s * ROWS) / 2);
    this.fxLayer.addChild(pop);
    await this.tl.tween(700, (p) => {
      const k = Math.sin(Math.PI * Math.min(1, p * 1.4));
      for (const c of cells) {
        c.glow.alpha = 0.85 * k;
        const base = this.layout.cell * 0.9;
        c.sprite.width = c.sprite.height = base * (1 + 0.12 * k);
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
    const s = this.layout.cell;
    const gone = this.uniq(exploding);
    const goneCells = gone.map((p) => this.cells[p.reel][p.row - 1]);
    this.synth.play('melt');
    await this.tl.tween(260, (p) => {
      for (const c of goneCells) {
        c.sprite.alpha = 1 - p;
        c.sprite.width = c.sprite.height = s * 0.9 * (1 - 0.6 * p);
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

  private async banner(title: string, value: string, ms: number, sub = '') {
    const L = this.layout;
    const root = new Container();
    const dim = new Graphics().rect(0, 0, L.w, L.h).fill({ color: 0x020818, alpha: 0.55 });
    const plate = new Graphics().roundRect(-380, -170, 760, 340, 48).fill({ color: 0x0c2252, alpha: 0.92 }).stroke({ color: 0xe8f6ff, width: 5 });
    plate.position.set(L.w / 2, L.h / 2);
    const t = new Text({ text: title, style: textStyle(66, '#d9f2ff') });
    t.anchor.set(0.5);
    t.position.set(L.w / 2, L.h / 2 - 70);
    const v = new Text({ text: value, style: textStyle(96, '#ffe9a8') });
    v.anchor.set(0.5);
    v.position.set(L.w / 2, L.h / 2 + 30);
    const st = new Text({ text: sub, style: textStyle(28, '#ffffff', { fontWeight: '400', fontStyle: 'italic' }) });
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
    const t = new Text({ text: tier, style: textStyle(110, '#d9f2ff') });
    t.anchor.set(0.5);
    t.position.set(L.w / 2, L.h / 2 - 80);
    const v = new Text({ text: this.cb.fmt(0), style: textStyle(90, '#ffe9a8') });
    v.anchor.set(0.5);
    v.position.set(L.w / 2, L.h / 2 + 50);
    root.addChild(dim, t, v);
    this.overlay.addChild(root);
    let ticks = 0;
    await this.tl.tween(2200, (p) => {
      v.text = this.cb.fmt(Math.round(cents * p));
      t.scale.set(1 + 0.06 * Math.sin(p * Math.PI * 6));
      if (Math.floor(p * 20) > ticks) {
        ticks = Math.floor(p * 20);
        this.synth.play('tick', ticks);
      }
    }, ease.outCubic);
    await this.tl.wait(900);
    await this.tl.tween(250, (p) => (root.alpha = 1 - p));
    root.destroy({ children: true });
  }
}

