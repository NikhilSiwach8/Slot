import { describe, expect, it } from 'vitest';
import { auditBook, runningTotals } from '../src/game/bookAudit';
import type { BetModeName, Book } from '../src/game/types';
import { loadSample } from './helpers';

const MODES: BetModeName[] = ['base', 'ante', 'superante'];

describe('published sample books', () => {
  for (const mode of MODES) {
    const s = loadSample(mode);
    it(`${mode}: strata probabilities sum to 1 and keep the 40/40/10/10 Mystery split`, () => {
      const total = s.strata.reduce((a, x) => a + x.probability, 0);
      expect(total).toBeCloseTo(1, 12);
      const p = Object.fromEntries(s.strata.map((x) => [x.name, x.probability]));
      const myst = p.mystery_none + p.mystery_super + p.mystery_hidden + p.mystery_reserved;
      expect(p.mystery_none / myst).toBeCloseTo(0.4, 9);
      expect(p.mystery_super / myst).toBeCloseTo(0.4, 9);
      expect(p.mystery_hidden / myst).toBeCloseTo(0.1, 9);
      expect(p.mystery_reserved / myst).toBeCloseTo(0.1, 9);
    });

    it(`${mode}: every book's events add up to its payout, rows are visible, cap holds`, () => {
      let n = 0;
      for (const st of s.strata) {
        for (const b of st.books) {
          const book: Book = { id: b.id, payoutCents: b.payoutMultiplier, events: b.events };
          const a = auditBook(book);
          expect(a.problems, `${mode} book ${b.id} (${st.name})`).toEqual([]);
          const totals = runningTotals(book.events);
          expect(totals[totals.length - 1]).toBe(b.payoutMultiplier);
          n++;
        }
      }
      expect(n).toBeGreaterThan(500);
    });

    it(`${mode}: feature books contain the right entry events`, () => {
      const byName = Object.fromEntries(s.strata.map((x) => [x.name, x.books]));
      const has = (books: typeof byName.base, pred: (t: string, e: Record<string, unknown>) => boolean) =>
        books.every((b) => b.events.some((e) => pred(e.type, e as unknown as Record<string, unknown>)));
      expect(has(byName.mini, (t, e) => t === 'featureTrigger' && e.feature === 'mini')).toBe(true);
      expect(has(byName.mega, (t, e) => t === 'featureTrigger' && e.feature === 'mega')).toBe(true);
      expect(has(byName.vault, (t, e) => t === 'bonusEnter' && e.bonus === 'vault')).toBe(true);
      expect(has(byName.eternal, (t, e) => t === 'bonusEnter' && e.bonus === 'eternal')).toBe(true);
      expect(has(byName.forbidden, (t, e) => t === 'bonusEnter' && e.bonus === 'forbidden')).toBe(true);
      expect(has(byName.mystery_hidden, (t, e) => t === 'mysteryReveal' && e.outcome === 'hidden')).toBe(true);
      // Mini and Mega are exactly one spin: one featureWilds event per feature.
      for (const b of [...byName.mini, ...byName.mega]) {
        expect(b.events.filter((e) => e.type === 'featureWilds')).toHaveLength(1);
      }
    });

    it(`${mode}: the Forbidden Star always pays at least 1,000x and never more than 10,000x`, () => {
      const forb = s.strata.filter((x) => x.name === 'forbidden' || x.name === 'mystery_hidden').flatMap((x) => x.books);
      expect(forb.length).toBeGreaterThan(0);
      for (const b of forb) {
        expect(b.payoutMultiplier).toBeGreaterThanOrEqual(100_000);
        expect(b.payoutMultiplier).toBeLessThanOrEqual(1_000_000);
      }
    });
  }

  it('flags a book whose events do not match its payout', () => {
    const s = loadSample('base');
    const b = s.strata.find((x) => x.name === 'vault')!.books[0];
    const a = auditBook({ id: b.id, payoutCents: b.payoutMultiplier + 10, events: b.events });
    expect(a.ok).toBe(false);
  });
});

describe('Mystery Reserved outcome', () => {
  it('awards exactly one Mega Feature Spin in every mode', () => {
    for (const mode of ['base', 'ante', 'superante'] as const) {
      const books = loadSample(mode).strata.find((x) => x.name === 'mystery_reserved')!.books;
      expect(books.length).toBeGreaterThan(0);
      for (const b of books) {
        const reveal = b.events.find((e) => e.type === 'mysteryReveal') as unknown as { outcome: string; awardedFeature: string };
        expect(reveal).toMatchObject({ outcome: 'reserved', awardedFeature: 'mega' });
        expect(b.events.filter((e) => e.type === 'featureTrigger' && (e as unknown as { feature: string }).feature === 'mega')).toHaveLength(1);
        expect(b.events.some((e) => e.type === 'bonusEnter')).toBe(false);
      }
    }
  });
});
