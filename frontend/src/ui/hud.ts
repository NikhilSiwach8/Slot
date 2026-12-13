import { SYMBOL_NAMES, SYMBOL_SVG } from '../render/art';
import { artUrl } from '../render/textures';
import type { LayoutInfo } from '../render/view';
import { DISCLAIMER, T } from './text';

export type FeConfig = {
  rtp: number;
  betModes: Record<string, { cost: number; rtp: number; max_win: number }>;
  symbols: Record<string, { paytable: Record<string, number>[] | null; special_properties?: string[] }>[];
};

export const AUTOPLAY_ROUNDS = [10, 25, 50, 100, 500, 1000, Infinity];

const $ = <T extends HTMLElement>(root: ParentNode, sel: string) => root.querySelector(sel) as T;

export type HudHandlers = {
  spin(): void;
  buy(): void;
  bet(index: number): void;
  turbo(on: boolean): void;
  sound(on: boolean): void;
  music(on: boolean): void;
  autoplay(rounds: number): void;
  stopAutoplay(): void;
  skip(): void;
  retrySettle(): void;
};

/**
 * The DOM layer over the canvas: bottom bar (menu, balance, bet slider, spin, turbo,
 * autoplay), the autoplay rounds popup, the Buy Feature button and the rules dialog.
 */
export class Hud {
  root: HTMLElement;
  private autoLeft = 0;
  private levels: string[] = [];
  private layout: LayoutInfo | null = null;

  constructor(host: HTMLElement, private h: HudHandlers, flags: Record<string, unknown>) {
    this.root = document.createElement('div');
    this.root.className = 'hud';
    this.root.innerHTML = `
      <div class="demo" hidden>DEMO · free play</div>
      <div class="toast" role="alert" hidden><span></span><button class="retry" hidden>Retry</button></div>
      <button class="buy" title="${T.buyTitle}"><small>${T.buySmall}</small><b>FREE SPINS</b><span class="buycost">—</span></button>
      <div class="fsinfo" hidden></div>
      <dialog class="buyconfirm"><h3>${T.buyConfirmTitle}</h3><p>${T.buyConfirmBody}</p>
        <p class="cost"></p><form method="dialog"><button value="no">Cancel</button><button value="yes" class="gold">${T.buyConfirmYes}</button></form></dialog>
      <div class="autopop" hidden role="dialog" aria-label="Autoplay">
        <h4>NUMBER OF ROUNDS</h4>
        <div class="rounds">${AUTOPLAY_ROUNDS.map((n) => `<button data-n="${n}">${n === Infinity ? '∞' : n}</button>`).join('')}</div>
        <button class="startauto gold" disabled>START AUTOPLAY</button>
      </div>
      <div class="bar">
        <button class="menu icon" title="Menu and rules" aria-label="Menu and rules">≡</button>
        <div class="stat bal"><label>BALANCE</label><b class="balance">—</b></div>
        <div class="stat bet"><label>${T.bet} <b class="betval">—</b></label>
          <input class="betslider" type="range" min="0" max="0" step="1" value="0" aria-label="${T.betAria}" />
        </div>
        <div class="stat win"><label>WIN</label><b class="winval">—</b></div>
        <button class="spin" aria-label="${T.spinAria}"><span>SPIN</span></button>
        <button class="turbo icon" aria-pressed="false" title="Turbo" aria-label="Turbo">»</button>
        <button class="auto icon" title="Autoplay" aria-label="Autoplay">↻</button>
        <button class="sound icon" aria-pressed="true" title="Sound" aria-label="Sound">♪</button>
      </div>
      <dialog class="rules"><div class="rules-body"></div>
        <div class="settings"><label><input type="checkbox" class="musicbox" checked /> Music</label>
        <button class="full">Fullscreen</button></div>
        <form method="dialog"><button>Close</button></form></dialog>`;
    host.appendChild(this.root);
    this.useButtonArt('.spin', 'spin_button', 'art-spin');
    this.useButtonArt('.buy', 'buy_button', 'art-buy');

    const spin = $(this.root, '.spin');
    spin.addEventListener('click', () => (this.autoLeft > 0 ? this.stopAuto() : h.spin()));
    const slider = $(this.root, '.betslider') as HTMLInputElement;
    slider.addEventListener('input', () => {
      h.bet(Number(slider.value));
    });
    const toggle = (sel: string, fn: (on: boolean) => void) => {
      const b = $(this.root, sel);
      b.addEventListener('click', () => {
        const on = b.getAttribute('aria-pressed') !== 'true';
        b.setAttribute('aria-pressed', String(on));
        fn(on);
      });
    };
    toggle('.sound', h.sound);
    toggle('.turbo', h.turbo);
    ($(this.root, '.musicbox') as HTMLInputElement).addEventListener('change', (e) => h.music((e.target as HTMLInputElement).checked));
    $(this.root, '.menu').addEventListener('click', () => ($(this.root, '.rules') as HTMLDialogElement).showModal());
    $(this.root, '.full').addEventListener('click', () => {
      if (document.fullscreenElement) void document.exitFullscreen();
      else void document.documentElement.requestFullscreen?.();
    });
    $(this.root, '.retry').addEventListener('click', () => h.retrySettle());

    // Buy Feature, with a confirmation step.
    const confirm = $(this.root, '.buyconfirm') as HTMLDialogElement;
    $(this.root, '.buy').addEventListener('click', () => confirm.showModal());
    confirm.addEventListener('close', () => {
      if (confirm.returnValue === 'yes') h.buy();
    });

    // Autoplay popup: choose the number of rounds, then start.
    const pop = $(this.root, '.autopop');
    let chosen = 0;
    $(this.root, '.auto').addEventListener('click', () => {
      if (this.autoLeft > 0) return this.stopAuto();
      pop.hidden = !pop.hidden;
    });
    pop.querySelectorAll<HTMLButtonElement>('.rounds button').forEach((b) =>
      b.addEventListener('click', () => {
        chosen = Number(b.dataset.n);
        pop.querySelectorAll('.rounds button').forEach((x) => x.classList.toggle('on', x === b));
        ($(pop, '.startauto') as HTMLButtonElement).disabled = false;
      }),
    );
    $(pop, '.startauto').addEventListener('click', () => {
      if (!chosen) return;
      pop.hidden = true;
      this.autoLeft = chosen;
      this.renderAuto();
      h.autoplay(chosen);
    });

    if (flags.disabledTurbo) $(this.root, '.turbo').hidden = true;
    if (flags.disabledAutoplay) $(this.root, '.auto').hidden = true;
    if (flags.disabledFullscreen) $(this.root, '.full').hidden = true;
    if (flags.disabledBuyFeature) $(this.root, '.buy').hidden = true;
    if (!flags.disabledSpacebar) {
      window.addEventListener('keydown', (e) => {
        if (e.code !== 'Space' || (e.target as HTMLElement)?.tagName === 'INPUT' || document.querySelector('dialog[open]')) return;
        e.preventDefault();
        h.spin();
      });
    }
    // Tap the board to speed up the current animation (unless slam-stop is disabled).
    if (!flags.disabledSlamstop)
      host.addEventListener('pointerdown', (e) => {
        if ((e.target as HTMLElement).closest('.bar, .buy, .autopop, dialog, .toast')) return;
        h.skip();
      });
  }

  /** Replay mode: no betting controls and no balance, only sound, rules and the replay panel. */
  setReplay(on: boolean) {
    this.root.classList.toggle('replay', on);
  }

  /**
   * Portrait phones: fit the Buy Free Spins button into the space left of the logo, centred on
   * the logo's height and scaled down if the gap is small, so it never covers the logo or the orb.
   */
  placeBuy(info: LayoutInfo | null = this.layout) {
    this.layout = info;
    const el = $(this.root, '.buy');
    if (!info?.portrait) {
      el.style.removeProperty('--buy-top');
      el.style.removeProperty('--buy-scale');
      return;
    }
    const margin = 8;
    const w = el.offsetWidth || 144;
    const h = el.offsetHeight || 71;
    const k = Math.max(0.55, Math.min(1, (info.logo.x - margin * 2) / w, (info.logo.h * 0.9) / h));
    const top = Math.max(4, info.logo.y + (info.logo.h - h * k) / 2);
    el.style.setProperty('--buy-top', `${Math.round(top)}px`);
    el.style.setProperty('--buy-scale', k.toFixed(3));
  }

  setDemo(on: boolean) {
    $(this.root, '.demo').hidden = !on;
  }

  setBalance(text: string) {
    $(this.root, '.balance').textContent = text;
  }

  setBetLevels(labels: string[], index: number) {
    this.levels = labels;
    const s = $(this.root, '.betslider') as HTMLInputElement;
    s.max = String(Math.max(0, labels.length - 1));
    s.value = String(index);
    this.setBetIndex(index);
  }

  setBetIndex(index: number) {
    ($(this.root, '.betslider') as HTMLInputElement).value = String(index);
    $(this.root, '.betval').textContent = this.levels[index] ?? '—';
  }

  setBuyCost(text: string) {
    $(this.root, '.buycost').textContent = text;
    $(this.root, '.buyconfirm .cost').textContent = T.buyConfirmCost(text);
  }

  setWin(text: string) {
    $(this.root, '.winval').textContent = text;
  }

  setFreeSpins(info: { spin: number; total: number } | null) {
    const el = $(this.root, '.fsinfo');
    el.hidden = !info;
    if (info) el.textContent = `FREE SPIN ${info.spin} / ${info.total}`;
  }

  setBusy(busy: boolean) {
    this.root.classList.toggle('busy', busy);
    ($(this.root, '.betslider') as HTMLInputElement).disabled = busy;
    ($(this.root, '.buy') as HTMLButtonElement).disabled = busy || this.autoLeft > 0;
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

  /** Paint a button with its artwork once the file has loaded; otherwise it keeps its CSS look. */
  private useButtonArt(sel: string, name: string, cls: string) {
    const probe = new Image();
    probe.onload = () => {
      const el = $(this.root, sel);
      el.style.backgroundImage = `url("${probe.src}")`;
      el.classList.add(cls);
      this.placeBuy(); // the painted button has a different size
    };
    probe.src = artUrl(name);
  }

  private renderAuto() {
    const s = $(this.root, '.spin span');
    s.textContent = this.autoLeft > 0 ? (this.autoLeft === Infinity ? 'STOP ∞' : `STOP ${this.autoLeft}`) : 'SPIN';
    $(this.root, '.auto').classList.toggle('on', this.autoLeft > 0);
  }

  renderRules(cfg: FeConfig | null, fmtMult: (x: number) => string) {
    const pays = new Map<string, Record<string, number>>();
    for (const entry of cfg?.symbols ?? []) {
      for (const [k, v] of Object.entries(entry)) if (v.paytable) pays.set(k, Object.assign({}, ...v.paytable));
    }
    // Painted symbol when its file exists, the drawn placeholder otherwise.
    const svg = (k: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(SYMBOL_SVG[k]())}`;
    const img = (k: string) => `<img alt="" src="${artUrl(k)}" data-fallback="${svg(k)}" />`;
    const rows = ['H1', 'H2', 'H3', 'H4', 'H5', 'L1', 'L2', 'L3', 'L4']
      .map((k) => {
        const p = pays.get(k) ?? {};
        return `<tr><td>${img(k)}</td><td>${SYMBOL_NAMES[k]}</td>${['5', '4', '3'].map((n) => `<td>${p[n] !== undefined ? fmtMult(p[n]) : '—'}</td>`).join('')}</tr>`;
      })
      .join('');
    const rtp = (m: string) => (cfg?.betModes[m] ? (cfg.betModes[m].rtp * 100).toFixed(2) + '%' : '—');
    const maxWin = (m: string) => (cfg?.betModes[m] ? `${cfg.betModes[m].max_win.toLocaleString('en-US')}x` : '10,000x');
    $(this.root, '.rules-body').innerHTML = `
      <h2>SNOWGLOBE: The Keeper's Wish</h2>
      <p>5 reels × 5 rows · 3,125 ways. ${T.waysLine} ${T.maxWinLine}</p>
      <h3>${T.paytable}</h3>
      <table class="pay"><thead><tr><th></th><th>Symbol</th><th>5</th><th>4</th><th>3</th></tr></thead><tbody>${rows}</tbody></table>
      <h3>Glass Wild</h3>
      <p>${img('W')} lands on reels 2–5 and ${T.wildLine}</p>
      <h3>Tumbles and the Snowfall multiplier</h3>
      <p>After every win the winning symbols melt away and new symbols snow down into the gaps, which can win again.
      Each tumble moves the <b>Snowfall</b> orb one step up, and every following win is multiplied by it:
      1x → 2x → 3x → 5x → 8x → 10x. In the base game the orb returns to 1x on every spin.</p>
      <h3>Free Spins</h3>
      <p>${img('S')} 3, 4 or 5 <b>Snow Globes</b> on the board after the tumbles award 10, 12 or 15 free spins.
      During free spins the Snowfall orb <b>never resets</b> and keeps climbing:
      1x, 2x, 3x, 5x, 8x, 10x, 15x, 20x, 25x, 30x, 40x, 50x, 75x, 100x.
      3 or more Snow Globes during free spins add 5 more spins (up to 50 in total).</p>
      <h3>${T.buyRulesTitle}</h3>
      <p>${T.buyRules(rtp('bonus'), maxWin('bonus'))}</p>
      <p>${T.baseRules(rtp('base'), maxWin('base'))}</p>
      <h3>Controls</h3>
      <ul class="guide">
        <li><b>SPIN</b> starts a round (space bar too). Tap the board or press SPIN again to speed up the animation.</li>
        <li><b>${T.bet}</b> slider sets the amount for each round.</li>
        <li><b>FREE SPINS</b> (left) starts the feature straight away, after a confirmation.</li>
        <li><b>»</b> Turbo plays rounds faster. <b>↻</b> Autoplay asks for the number of rounds, then starts.</li>
        <li><b>♪</b> turns all sound on or off; the Music switch below turns only the music off.</li>
        <li><b>≡</b> opens these rules and settings.</li>
      </ul>
      <p class="fine">${DISCLAIMER}</p>`;
    for (const im of this.root.querySelectorAll<HTMLImageElement>('.rules-body img[data-fallback]')) {
      im.onerror = () => {
        im.onerror = null;
        im.src = im.dataset.fallback!;
      };
    }
  }
}
