import { SYMBOL_NAMES, SYMBOL_SVG } from '../render/art';
import type { BetModeName } from '../game/types';

export type FeConfig = {
  rtp: number;
  betModes: Record<string, { cost: number; rtp: number; max_win: number }>;
  symbols: Record<string, { paytable: Record<string, number>[] | null; special_properties?: string[] }>[];
};

export const MODE_INFO: Record<BetModeName, { label: string; blurb: string }> = {
  base: { label: 'BASE', blurb: '1x bet' },
  ante: { label: 'ANTE', blurb: '1.25x · more Solstice Stars and Frost Wilds' },
  superante: { label: 'SUPER ANTE', blurb: '2x · Feature Spins far more often' },
};

const $ = <T extends HTMLElement>(root: ParentNode, sel: string) => root.querySelector(sel) as T;

export type HudHandlers = {
  spin(): void;
  betStep(dir: -1 | 1): void;
  mode(m: BetModeName): void;
  turbo(on: boolean): void;
  sound(on: boolean): void;
  music(on: boolean): void;
  autoplay(count: number): void;
  stopAutoplay(): void;
  skip(): void;
  retrySettle(): void;
};

export class Hud {
  root: HTMLElement;
  private autoLeft = 0;

  constructor(host: HTMLElement, private h: HudHandlers, flags: Record<string, unknown>) {
    this.root = document.createElement('div');
    this.root.className = 'hud';
    this.root.innerHTML = `
      <div class="top">
        <div class="scene" aria-live="polite"></div>
        <div class="fs" hidden></div>
        <div class="tools">
          <button class="icon sound" aria-pressed="true" title="Sound">♪</button>
          <button class="icon music" aria-pressed="true" title="Music">𝄞</button>
          <button class="icon info" title="Paytable and rules">i</button>
          <button class="icon full" title="Fullscreen">⤢</button>
        </div>
      </div>
      <div class="demo" hidden>DEMO · fun money · outcomes are published Stake Engine books</div>
      <div class="toast" role="alert" hidden><span></span><button class="retry" hidden>Retry</button></div>
      <div class="bar">
        <div class="stat"><label>BALANCE</label><b class="balance">—</b></div>
        <div class="stat bet"><label>BET</label>
          <div class="betrow"><button class="minus" aria-label="Lower bet">−</button><b class="betval">—</b><button class="plus" aria-label="Raise bet">+</button></div>
        </div>
        <div class="modes" role="radiogroup" aria-label="Bet mode">
          ${(Object.keys(MODE_INFO) as BetModeName[])
            .map((m) => `<button role="radio" data-mode="${m}" aria-checked="${m === 'base'}"><b>${MODE_INFO[m].label}</b><small>${MODE_INFO[m].blurb}</small></button>`)
            .join('')}
        </div>
        <button class="spin" aria-label="Spin"><span>SPIN</span></button>
        <div class="side">
          <button class="turbo" aria-pressed="false">TURBO</button>
          <div class="auto">
            <select aria-label="Autoplay spins"><option value="0">AUTO</option><option>10</option><option>25</option><option>50</option><option>100</option></select>
          </div>
        </div>
        <div class="stat win"><label>WIN</label><b class="winval">—</b></div>
      </div>
      <dialog class="rules"><div class="rules-body"></div><form method="dialog"><button>Close</button></form></dialog>`;
    host.appendChild(this.root);

    $(this.root, '.spin').addEventListener('click', () => (this.autoLeft > 0 ? this.stopAuto() : h.spin()));
    $(this.root, '.minus').addEventListener('click', () => h.betStep(-1));
    $(this.root, '.plus').addEventListener('click', () => h.betStep(1));
    this.root.querySelectorAll<HTMLButtonElement>('.modes button').forEach((b) =>
      b.addEventListener('click', () => h.mode(b.dataset.mode as BetModeName)),
    );
    const toggle = (sel: string, fn: (on: boolean) => void) => {
      const b = $(this.root, sel);
      b.addEventListener('click', () => {
        const on = b.getAttribute('aria-pressed') !== 'true';
        b.setAttribute('aria-pressed', String(on));
        fn(on);
      });
    };
    toggle('.sound', h.sound);
    toggle('.music', h.music);
    toggle('.turbo', h.turbo);
    $(this.root, '.info').addEventListener('click', () => ($(this.root, '.rules') as HTMLDialogElement).showModal());
    $(this.root, '.full').addEventListener('click', () => {
      if (document.fullscreenElement) void document.exitFullscreen();
      else void document.documentElement.requestFullscreen?.();
    });
    $(this.root, '.retry').addEventListener('click', () => h.retrySettle());
    const sel = $(this.root, '.auto select') as HTMLSelectElement;
    sel.addEventListener('change', () => {
      const n = Number(sel.value);
      sel.value = '0';
      if (n > 0) {
        this.autoLeft = n;
        this.renderAuto();
        h.autoplay(n);
      }
    });
    if (flags.disabledTurbo) $(this.root, '.turbo').hidden = true;
    if (flags.disabledAutoplay) $(this.root, '.auto').hidden = true;
    if (flags.disabledFullscreen) $(this.root, '.full').hidden = true;
    if (!flags.disabledSpacebar) {
      window.addEventListener('keydown', (e) => {
        if (e.code !== 'Space' || (e.target as HTMLElement)?.tagName === 'SELECT' || document.querySelector('dialog[open]')) return;
        e.preventDefault();
        h.spin();
      });
    }
    // Tap the board to speed up / skip the current animation (unless slam-stop is disabled).
    if (!flags.disabledSlamstop) host.addEventListener('pointerdown', (e) => {
      if ((e.target as HTMLElement).closest('.bar, .top, dialog, .toast')) return;
      h.skip();
    });
  }

  setDemo(on: boolean) {
    $(this.root, '.demo').hidden = !on;
  }

  setBalance(text: string) {
    $(this.root, '.balance').textContent = text;
  }

  setBet(text: string) {
    $(this.root, '.betval').textContent = text;
  }

  setWin(text: string) {
    $(this.root, '.winval').textContent = text;
  }

  setScene(title: string) {
    $(this.root, '.scene').textContent = title;
  }

  setFreeSpins(info: { spin: number; total: number; bonus: string } | null) {
    const el = $(this.root, '.fs');
    el.hidden = !info;
    if (info) el.textContent = `${info.bonus} · SPIN ${Math.max(1, info.spin)} / ${info.total}`;
  }

  setMode(m: BetModeName) {
    this.root.querySelectorAll<HTMLButtonElement>('.modes button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.mode === m)));
  }

  setBusy(busy: boolean) {
    this.root.classList.toggle('busy', busy);
    this.root.querySelectorAll<HTMLButtonElement>('.minus, .plus, .modes button').forEach((b) => (b.disabled = busy));
    $(this.root, '.spin').classList.toggle('spinning', busy);
  }

  toast(msg: string | null, retry = false) {
    const t = $(this.root, '.toast');
    t.hidden = !msg;
    $(t, 'span').textContent = msg ?? '';
    $(t, '.retry').hidden = !retry;
  }

  /** Called after each autoplay round; returns whether another spin should start. */
  autoNext(): boolean {
    if (this.autoLeft <= 0) return false;
    this.autoLeft--;
    this.renderAuto();
    return this.autoLeft > 0;
  }

  stopAuto() {
    this.autoLeft = 0;
    this.renderAuto();
    this.h.stopAutoplay();
  }

  private renderAuto() {
    const s = $(this.root, '.spin span');
    s.textContent = this.autoLeft > 0 ? `STOP ${this.autoLeft}` : 'SPIN';
  }

  renderRules(cfg: FeConfig | null, fmtMult: (x: number) => string) {
    const pays = new Map<string, Record<string, number>>();
    for (const entry of cfg?.symbols ?? []) {
      for (const [k, v] of Object.entries(entry)) {
        if (v.paytable) pays.set(k, Object.assign({}, ...v.paytable));
      }
    }
    const img = (k: string) => `<img alt="" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(SYMBOL_SVG[k]())}" />`;
    const rows = ['H1', 'H2', 'H3', 'H4', 'H5', 'L1', 'L2', 'L3']
      .map((k) => {
        const p = pays.get(k) ?? {};
        return `<tr><td>${img(k)}</td><td>${SYMBOL_NAMES[k]}</td>${['6', '5', '4', '3'].map((n) => `<td>${p[n] !== undefined ? fmtMult(p[n]) : '—'}</td>`).join('')}</tr>`;
      })
      .join('');
    const rtp = (m: string) => (cfg?.betModes[m] ? (cfg.betModes[m].rtp * 100).toFixed(2) + '%' : '—');
    $(this.root, '.rules-body').innerHTML = `
      <h2>WINTERLIGHTS: THE MIDNIGHT CURRENT</h2>
      <p>6 reels × 4 rows · 4,096 ways · wins pay left to right from reel 1 on adjacent reels. Pays are multiples of the base bet.
      Maximum win <b>10,000x</b> the base bet; a round ends as soon as it is reached.</p>
      <table class="pay"><thead><tr><th></th><th>Symbol</th><th>6</th><th>5</th><th>4</th><th>3</th></tr></thead><tbody>${rows}</tbody></table>
      <h3>Winter Wilds and the Midnight Current</h3>
      <p>${img('W')} <b>Aurora Wild</b> and ${img('WF')} <b>Frost Trail Wild</b> land on reels 2–6 and substitute for every paying symbol.
      Whenever a Wild is on the grid, the <b>Midnight Current</b> respins: every Wild steps one reel to the left (it may drift one row up or
      down) and the other cells respin, paying again each time. Frost Trail Wilds leave a ${img('FM')} <b>Frost Mark</b> behind that acts as a
      Wild for 2 respins. Wilds that meet merge and add their multipliers; multipliers on the same reel add, and multiply across reels.
      A Wild that steps off reel 1 is gone; the Current ends when no Wild remains (at most 8 respins). In the bonuses Wilds keep moving
      from one free spin to the next.</p>
      <p>${img('WE')} <b>Eternal Wild</b> (bonuses): expands to the full reel, carries a multiplier and stays for a set number of spins; Wilds that
      reach it add their multiplier to it.</p>
      <h3>Features</h3>
      <ul>
        <li><b>Mini Feature Spin</b> — one spin with 1–3 Wilds carrying 2x/3x/5x/10x.</li>
        <li><b>Mega Feature Spin</b> — one spin with 2–4 Wilds carrying 5x–50x.</li>
        <li>${img('S')} <b>3 Solstice Stars</b> — Solstice Vault, 10 free spins. 3 or more Stars during the bonus add 5 spins (up to 30).</li>
        <li><b>4 Solstice Stars</b> — Eternal Solstice, 12 free spins with Eternal Wilds (retriggers like the Vault).</li>
        <li><b>5 or more Solstice Stars</b> — The Forbidden Star (Hidden Bonus), 8 free spins with an Eternal Wild on every spin and a guaranteed
        win of at least 1,000x the base bet.</li>
        <li>${img('M')} <b>Mystery Bonus</b> — a Mystery Gift opens one of three doors. No Bonus 40%, Super Bonus (Eternal Solstice) 40%,
        Hidden Bonus (The Forbidden Star) 10%, Reserved 10% (currently awards the Solstice Vault). The result is fixed before the doors appear.</li>
      </ul>
      <p>Solstice Stars are counted once, on the first reveal of a base spin, before any Wild moves. The highest award wins: 5+ before 4 before 3.</p>
      <h3>Bet modes</h3>
      <ul>
        <li><b>Base</b> — costs 1x the bet. RTP ${rtp('base')}.</li>
        <li><b>Ante</b> — costs 1.25x the bet; more Stars and Frost Wilds. RTP ${rtp('ante')}.</li>
        <li><b>Super Ante</b> — costs 2x the bet; Feature Spins far more often. RTP ${rtp('superante')}.</li>
      </ul>
      <p class="fine">Every outcome is decided by the Stake Engine server before any animation starts; the reels only display it.
      Malfunction voids all pays and plays. If the connection drops, the round resumes where it stopped and is settled once.</p>`;
  }
}
