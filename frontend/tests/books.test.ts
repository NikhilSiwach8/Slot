import { describe, expect, it } from 'vitest';
import { auditBook, runningTotals } from '../src/game/bookAudit';
import { applyTumble } from '../src/game/board';
import type { Book, BookEvent } from '../src/game/types';
import { loadSample } from './helpers';

const samples = (['base', 'bonus'] as const).map((m) => loadSample(m));
const books: Book[] = samples.flatMap((s) =>
  s.strata.flatMap((st) => st.books.map((b) => ({ id: b.id, payoutCents: b.payoutMultiplier, events: b.events, criteria: st.name }))),
);

describe('published sample books', () => {
  it('exist for every stratum', () => {
    for (const s of samples) for (const st of s.strata) expect(st.books.length, `${s.mode}/${st.name}`).toBeGreaterThan(0);
  });

  it('pass the display audit (events add up to the server payout)', () => {
    for (const b of books) expect(auditBook(b).problems, String(b.id)).toEqual([]);
  });

  it('running totals end at the payout', () => {
    for (const b of books) expect(runningTotals(b.events).at(-1)).toBe(b.payoutCents);
  });

  it('tumble bookkeeping matches every later win on the board', () => {
    let checked = 0;
    for (const b of books) {
      let cols: string[][] = [];
      for (const e of b.events as BookEvent[]) {
        if (e.type === 'reveal') cols = e.board.map((reel) => reel.map((x) => x.name));
        if (e.type === 'tumbleBoard') cols = applyTumble(cols, e.explodingSymbols, e.newSymbols).columns;
        if (e.type === 'winInfo') {
          for (const w of e.wins) {
            for (const p of w.positions) {
              expect([w.symbol, 'W'], `book ${b.id}`).toContain(cols[p.reel][p.row]);
              checked++;
            }
          }
        }
      }
    }
    expect(checked).toBeGreaterThan(1000);
  });

  it('pays every win at the Snowfall multiplier shown at that moment', () => {
    for (const b of books) {
      let mult = 1;
      for (const e of b.events) {
        if (e.type === 'reveal' && e.gameType === 'basegame') mult = 1;
        if (e.type === 'updateGlobalMult') mult = e.globalMult;
        if (e.type === 'winInfo') for (const w of e.wins) expect(w.meta?.globalMult).toBe(mult);
      }
    }
  });
});
