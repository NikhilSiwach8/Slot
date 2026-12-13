import { describe, expect, it } from 'vitest';
import { fetchReplay, replayParams, replayUrl } from '../src/rgs/replay';
import { DISCLAIMER, SOCIAL, STANDARD, isSocial, playerMessage } from '../src/ui/text';

describe('replay mode', () => {
  const search = '?replay=true&game=abc-123&version=7&mode=bonus&event=3065&rgs_url=rgs.example.com&currency=EUR&amount=2000000';

  it('reads the launch parameters', () => {
    expect(replayParams(search)).toEqual({
      rgsUrl: 'rgs.example.com', game: 'abc-123', version: '7', mode: 'bonus', event: '3065', amount: 2_000_000, currency: 'EUR',
    });
    expect(replayParams('?sessionID=x')).toBeNull();
    expect(replayParams('?replay=true&social=true')!.currency).toBe('XSC');
    expect(replayParams('?replay=true')!.amount).toBe(1_000_000);
  });

  it('builds the public replay endpoint', () => {
    const p = replayParams(search)!;
    expect(replayUrl(p, null)).toBe('https://rgs.example.com/bet/replay/abc-123/7/bonus/3065');
    expect(replayUrl({ ...p, rgsUrl: 'http://localhost:9000/' }, null)).toBe('http://localhost:9000/bet/replay/abc-123/7/bonus/3065');
  });

  it('turns the replay response into a book, with no session', async () => {
    let called = '';
    const fake = (async (url: string, init?: RequestInit) => {
      called = url;
      expect(init?.method).toBe('GET');
      expect(JSON.stringify(init ?? {})).not.toContain('sessionID');
      return new Response(JSON.stringify({ payoutMultiplier: 10000, costMultiplier: 100, state: [{ index: 0, type: 'reveal' }] }));
    }) as typeof fetch;
    const r = await fetchReplay(replayParams(search)!, fake);
    expect(called).toContain('/bet/replay/');
    expect(r.payoutMultiplier).toBe(10000);
    expect(r.costMultiplier).toBe(100);
    expect(r.book.payoutCents).toBe(1_000_000);
    expect(r.book.events).toHaveLength(1);
  });

  it('reports a missing round and an incomplete link', async () => {
    const notFound = (async () => new Response('{}', { status: 404 })) as typeof fetch;
    await expect(fetchReplay(replayParams(search)!, notFound)).rejects.toThrow('could not be found');
    await expect(fetchReplay(replayParams('?replay=true')!, notFound)).rejects.toThrow('incomplete');
  });
});

describe('social mode wording (Stake.US)', () => {
  // Restricted phrases from the Stake Engine social-mode list (whole words).
  const restricted = /\b(bet|bets|betting|buy|bought|purchase|cash|money|credit|currency|deposit|withdraw|gamble|wager|stake|cost|paid|pay|pays|payer|payout|profit|rebet)\b/i;

  it('is chosen by social=true', () => {
    expect(isSocial('?social=true')).toBe(true);
    expect(isSocial('?social=false')).toBe(false);
  });

  it('has no restricted phrase in any social string', () => {
    for (const [key, v] of Object.entries(SOCIAL)) {
      const text = typeof v === 'function' ? (v as (...a: string[]) => string)('96.20%', '10,000x') : v;
      expect(text, key).not.toMatch(restricted);
    }
  });

  it('keeps the standard wording elsewhere', () => {
    expect(STANDARD.bet).toBe('BET');
    expect(STANDARD.buySmall).toBe('BUY');
  });
});

describe('player messages', () => {
  it('never shows raw codes or server details', () => {
    expect(playerMessage('ERR_IPB: insufficient balance')).toBe(STANDARD.errFunds);
    expect(playerMessage('ERR_IS')).toMatch(/reload/);
    expect(playerMessage('TypeError: fetch failed at https://internal')).toBe('Something went wrong. Please try again.');
  });

  it('carries every required disclaimer point', () => {
    for (const part of ['Malfunction voids', 'internet connection', 'reload the game', 'expected return', 'illustrative', 'Remote Game Server', 'TM and ©']) {
      expect(DISCLAIMER).toContain(part);
    }
  });
});
