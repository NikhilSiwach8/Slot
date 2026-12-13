import type { Book } from '../game/types';
import { eventsFromState } from './backend';

/** Launch parameters of a replay link (`replay=true`). Replays need no session. */
export type ReplayParams = {
  rgsUrl: string;
  game: string;
  version: string;
  mode: string;
  event: string;
  /** Base bet in RGS units (1_000_000 = 1.00); defaults to 1.00. */
  amount: number;
  currency: string;
};

export function replayParams(search = location.search): ReplayParams | null {
  const q = new URLSearchParams(search);
  if (q.get('replay') !== 'true') return null;
  const social = q.get('social') === 'true';
  const amount = Number(q.get('amount'));
  return {
    rgsUrl: q.get('rgs_url') ?? '',
    game: q.get('game') ?? '',
    version: q.get('version') ?? '',
    mode: q.get('mode') ?? 'base',
    event: q.get('event') ?? '',
    amount: Number.isFinite(amount) && amount > 0 ? amount : 1_000_000,
    currency: q.get('currency') ?? (social ? 'XSC' : 'USD'),
  };
}

export type ReplayRound = { book: Book; payoutMultiplier: number; costMultiplier: number };

/** `GET {rgs_url}/bet/replay/{game}/{version}/{mode}/{event}` (public, no session). */
export function replayUrl(
  p: ReplayParams,
  protocol = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('rgs_protocol'),
): string {
  const base = /^https?:\/\//.test(p.rgsUrl) ? p.rgsUrl : `${protocol === 'http' ? 'http' : 'https'}://${p.rgsUrl}`;
  const path = [p.game, p.version, p.mode, p.event].map(encodeURIComponent).join('/');
  return `${base.replace(/\/+$/, '')}/bet/replay/${path}`;
}

export async function fetchReplay(p: ReplayParams, fetcher: typeof fetch = fetch): Promise<ReplayRound> {
  if (!p.rgsUrl || !p.game || !p.version || !p.event) throw new Error('This replay link is incomplete.');
  const res = await fetcher(replayUrl(p), { method: 'GET' });
  if (res.status === 404) throw new Error('This round could not be found.');
  if (!res.ok) throw new Error('The replay could not be loaded. Please try again.');
  const data = (await res.json()) as { payoutMultiplier?: number; costMultiplier?: number; state: unknown };
  const payoutMultiplier = Number(data.payoutMultiplier ?? 0);
  return {
    book: { id: p.event, payoutCents: Math.round(payoutMultiplier * 100), events: eventsFromState(data.state) },
    payoutMultiplier,
    costMultiplier: Number(data.costMultiplier ?? 1),
  };
}
