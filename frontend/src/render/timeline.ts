import type { Ticker } from 'pixi.js';

export const ease = {
  linear: (t: number) => t,
  outCubic: (t: number) => 1 - Math.pow(1 - t, 3),
  inCubic: (t: number) => t * t * t,
  inOutSine: (t: number) => -(Math.cos(Math.PI * t) - 1) / 2,
  outBack: (t: number) => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },
};

/**
 * Presentation clock. `speed` < 1 shortens everything (turbo); `instant` resolves every
 * wait immediately (recovery fast-forward, skip). Only cosmetic timing lives here.
 */
export class Timeline {
  speed = 1;
  instant = false;
  private skipToken = 0;

  constructor(private ticker: Ticker) {}

  skip() {
    this.skipToken++;
  }

  wait(ms: number): Promise<void> {
    if (this.instant || ms <= 0) return Promise.resolve();
    const token = this.skipToken;
    const total = ms * this.speed;
    return new Promise((resolve) => {
      let t = 0;
      const fn = (tk: Ticker) => {
        t += tk.deltaMS;
        if (t >= total || token !== this.skipToken) {
          this.ticker.remove(fn);
          resolve();
        }
      };
      this.ticker.add(fn);
    });
  }

  /** Runs `step(p)` for p in 0..1 over `ms`, eased. Always ends with step(1). */
  tween(ms: number, step: (p: number) => void, e: (t: number) => number = ease.outCubic): Promise<void> {
    if (this.instant || ms <= 0) {
      step(1);
      return Promise.resolve();
    }
    const token = this.skipToken;
    const total = ms * this.speed;
    return new Promise((resolve) => {
      let t = 0;
      const fn = (tk: Ticker) => {
        t += tk.deltaMS;
        const done = t >= total || token !== this.skipToken;
        step(done ? 1 : e(t / total));
        if (done) {
          this.ticker.remove(fn);
          resolve();
        }
      };
      this.ticker.add(fn);
    });
  }
}
