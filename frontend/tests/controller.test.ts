import { describe, expect, it, vi } from 'vitest';
import { RoundController, type Presenter } from '../src/game/roundController';
import type { AuthInfo, GameBackend, ServerRound } from '../src/rgs/backend';
import { eventsFromState, roundFromRgs } from '../src/rgs/backend';
import { DemoBackend } from '../src/rgs/demoBackend';
import type { BetModeName, Book } from '../src/game/types';
import { lcg, loadSample, memoryStorage } from './helpers';

const winBook: Book = {
  id: 7,
  payoutCents: 250,
  events: [
    { index: 0, type: 'reveal', board: [], paddingPositions: [], gameType: 'basegame', anticipation: [] },
    { index: 1, type: 'winInfo', totalWin: 250, wins: [] },
    { index: 2, type: 'setTotalWin', amount: 250 },
    { index: 3, type: 'finalWin', amount: 250 },
  ],
};
const loseBook: Book = { id: 8, payoutCents: 0, events: [{ index: 0, type: 'finalWin', amount: 0 }] };

function fakeBackend(over: Partial<GameBackend> = {}, activeRound: ServerRound | null = null) {
  const calls: string[] = [];
  const b: GameBackend = {
    kind: 'rgs',
    authenticate: vi.fn(async (): Promise<AuthInfo> => {
      calls.push('auth');
      return { balance: { amount: 100_000_000, currency: 'USD' }, betLevels: [1_000_000], defaultBetLevel: 1_000_000, minBet: 1_000_000, maxBet: 1_000_000, stepBet: 10_000, flags: {}, activeRound, lang: 'en' };
    }),
    play: vi.fn(async (amount: number, mode: BetModeName) => {
      calls.push('play');
      return { balance: { amount: 99_000_000, currency: 'USD' }, round: { book: winBook, mode, amount, active: true } };
    }),
    endRound: vi.fn(async () => {
      calls.push('end');
      return { balance: { amount: 101_500_000, currency: 'USD' } };
    }),
    progress: vi.fn(async () => undefined),
    ...over,
  };
  return { b, calls };
}

const presenter = (log: number[] = []): Presenter => ({
  async present(_book, opts) {
    log.push(opts.startAt);
    opts.milestone(1);
  },
});

describe('RoundController', () => {
  it('plays, presents, then ends the round exactly once and shows the server balance', async () => {
    const { b, calls } = fakeBackend();
    const c = new RoundController(b, presenter(), { retryDelaysMs: [] });
    const balances: number[] = [];
    c.on('balance', (m) => balances.push(m.amount));
    await c.boot();
    await c.spin(1_000_000, 'base');
    expect(calls).toEqual(['auth', 'play', 'end']);
    expect(balances).toEqual([100_000_000, 99_000_000, 101_500_000]);
    expect(c.state).toBe('idle');
  });

  it('does not call end-round for a zero-payout round (the RGS auto-closes it)', async () => {
    const { b, calls } = fakeBackend({
      play: vi.fn(async (amount: number, mode: BetModeName) => ({ balance: { amount: 1, currency: 'USD' }, round: { book: loseBook, mode, amount, active: false } })),
    });
    const c = new RoundController(b, presenter(), { retryDelaysMs: [] });
    await c.boot();
    await c.spin(1_000_000, 'base');
    expect(calls).toEqual(['auth']);
    expect(b.endRound).not.toHaveBeenCalled();
  });

  it('refuses a second spin while a round is in progress', async () => {
    const { b } = fakeBackend();
    let release!: () => void;
    const slow: Presenter = { present: () => new Promise<void>((r) => (release = r)) };
    const c = new RoundController(b, slow, { retryDelaysMs: [] });
    await c.boot();
    const first = c.spin(1_000_000, 'base');
    await Promise.resolve();
    await Promise.resolve();
    expect(await c.spin(1_000_000, 'base')).toBeNull();
    release();
    await first;
    expect(b.play).toHaveBeenCalledTimes(1);
    expect(b.endRound).toHaveBeenCalledTimes(1);
  });

  it('retries a failed end-round without replaying the bet, then blocks new bets until settled', async () => {
    let fail = 3;
    const { b } = fakeBackend({
      endRound: vi.fn(async () => {
        if (fail-- > 0) throw new Error('network');
        return { balance: { amount: 5, currency: 'USD' } };
      }),
    });
    const c = new RoundController(b, presenter(), { retryDelaysMs: [0] });
    await c.boot();
    await c.spin(1_000_000, 'base');
    expect(c.state).toBe('settle-failed');
    expect(await c.spin(1_000_000, 'base')).toBeNull();
    // Each settle() makes 1 attempt + 1 retry: attempts 1-2 failed, 3 fails, 4 succeeds.
    await c.settle();
    expect(c.state).toBe('idle');
    expect(b.play).toHaveBeenCalledTimes(1);
    expect(b.endRound).toHaveBeenCalledTimes(4);
    // Settling again is a no-op: the round is already closed.
    await c.settle();
    expect(b.endRound).toHaveBeenCalledTimes(4);
  });

  it('resumes an open round from its last progress marker and settles it on boot', async () => {
    const open: ServerRound = { book: winBook, mode: 'bonus', amount: 1_000_000, active: true, lastEvent: '2' };
    const { b, calls } = fakeBackend({}, open);
    const starts: number[] = [];
    const c = new RoundController(b, presenter(starts), { retryDelaysMs: [] });
    await c.boot();
    expect(starts).toEqual([2]);
    expect(calls).toEqual(['auth', 'end']);
    expect(b.play).not.toHaveBeenCalled();
  });

  it('settles even when the animation throws', async () => {
    const { b } = fakeBackend();
    const broken: Presenter = { present: async () => { throw new Error('gpu lost'); } };
    const c = new RoundController(b, broken, { retryDelaysMs: [] });
    const errors: string[] = [];
    c.on('error', (m) => errors.push(m));
    await c.boot();
    await c.spin(1_000_000, 'base');
    expect(b.endRound).toHaveBeenCalledTimes(1);
    expect(errors[0]).toContain('gpu lost');
  });
});

describe('RGS round parsing', () => {
  it('reads book events from round.state (array or {events}) and converts the payout to cents', () => {
    expect(eventsFromState([{ index: 0, type: 'finalWin', amount: 0 }])).toHaveLength(1);
    expect(eventsFromState({ events: [{ index: 0, type: 'finalWin', amount: 0 }] })).toHaveLength(1);
    expect(() => eventsFromState({})).toThrow();
    const r = roundFromRgs({ betID: 9, payoutMultiplier: 12.3, active: true, mode: 'base', state: winBook.events, event: '3' });
    expect(r.book.payoutCents).toBe(1230);
    expect(r.lastEvent).toBe('3');
  });
});

describe('DemoBackend', () => {
  const make = (storage = memoryStorage(), seed = 3) => new DemoBackend(async (m) => loadSample(m), storage, lcg(seed));

  it('debits the mode cost, pays bet x payout on end-round, and refuses overlapping rounds', async () => {
    const d = make();
    const start = (await d.authenticate()).balance.amount;
    let paid = 0;
    for (let i = 0; i < 60; i++) {
      const before = (await d.authenticate()).balance.amount;
      const res = await d.play(10_000, 'bonus');
      expect(before - res.balance.amount).toBe(1_000_000); // Buy Free Spins costs 100x the bet
      if (res.round.active) {
        await expect(d.play(10_000, 'base')).rejects.toThrow(/already active/);
        const end = await d.endRound();
        expect(end.balance.amount - res.balance.amount).toBe(res.round.book.payoutCents * 100);
        paid++;
      }
    }
    expect(paid).toBeGreaterThan(50);
    expect(start).toBeGreaterThan(0);
  });

  it('restores an open round after a reload (recovery)', async () => {
    const storage = memoryStorage();
    const d1 = make(storage, 11);
    await d1.authenticate();
    let open = null;
    for (let i = 0; i < 200 && !open; i++) {
      const r = await d1.play(1_000_000, 'base');
      if (r.round.active) open = r.round;
    }
    expect(open).not.toBeNull();
    await d1.progress('5');
    const d2 = make(storage, 12);
    const auth = await d2.authenticate();
    expect(auth.activeRound?.book.id).toBe(open!.book.id);
    expect(auth.activeRound?.lastEvent).toBe('5');
  });

  it('draws strata with their published probabilities (long run)', async () => {
    const d = make(memoryStorage(), 99);
    const s = loadSample('base');
    let fs = 0;
    const N = 100_000;
    for (let i = 0; i < N; i++) {
      const r = await d.play(100, 'base');
      if (r.round.book.criteria !== 'base') fs++;
      if (r.round.active) await d.endRound();
    }
    const pFs = s.strata.filter((x) => x.name !== 'base').reduce((a, x) => a + x.probability, 0);
    expect(fs / N).toBeGreaterThan(pFs * 0.8);
    expect(fs / N).toBeLessThan(pFs * 1.2);
  });
});
