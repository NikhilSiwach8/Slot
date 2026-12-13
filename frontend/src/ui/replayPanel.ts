import { T } from './text';

export type ReplayFacts = { bet: string; costMultiplier: number; realCost: string; result: string };

/**
 * The replay card: what was played and what it cost, then a PLAY button. After the
 * playback it shows the result and PLAY AGAIN. There is never a way into real play.
 */
export class ReplayPanel {
  private el: HTMLElement;

  constructor(host: HTMLElement, private facts: ReplayFacts, private onPlay: () => void) {
    this.el = document.createElement('div');
    this.el.className = 'replaycard';
    this.el.setAttribute('role', 'dialog');
    this.el.setAttribute('aria-label', T.replayTitle);
    host.appendChild(this.el);
    this.render(false);
  }

  render(done: boolean) {
    const f = this.facts;
    const rows = [
      [T.replayBet, f.bet],
      ...(f.costMultiplier !== 1 ? [[T.replayCostMult, `${f.costMultiplier}x`], [T.replayRealCost, f.realCost]] : []),
      ...(done ? [[T.replayResult, f.result]] : []),
    ];
    this.el.innerHTML = `<h3>${T.replayTitle}</h3><dl>${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
      <button type="button" class="gold">${done ? 'PLAY AGAIN' : 'PLAY'}</button>`;
    const btn = this.el.querySelector('button')!;
    btn.addEventListener('click', () => {
      this.el.hidden = true;
      this.onPlay();
    });
    this.el.hidden = false;
    btn.focus();
  }
}
