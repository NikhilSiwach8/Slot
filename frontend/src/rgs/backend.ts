import { RGSClient } from 'stake-engine';
import type { Book, BookEvent, BetModeName } from '../game/types';

/** Amounts are RGS integers: 1_000_000 = 1.00 of the currency. */
export const API_MULTIPLIER = 1_000_000;

export type Money = { amount: number; currency: string };

export type ServerRound = {
  book: Book;
  mode: string;
  /** Base bet in RGS units (the server applies the mode's cost multiplier). */
  amount: number;
  /** True while the RGS still needs /wallet/end-round for this round. */
  active: boolean;
  /** Last progress marker stored with /bet/event (for mid-round recovery). */
  lastEvent?: string;
};

export type AuthInfo = {
  balance: Money;
  betLevels: number[];
  defaultBetLevel: number;
  minBet: number;
  maxBet: number;
  stepBet: number;
  flags: Record<string, unknown>;
  /** A round left open by a previous session (disconnect / reload) that must be resumed. */
  activeRound: ServerRound | null;
  lang: string;
};

export interface GameBackend {
  readonly kind: 'rgs' | 'demo';
  authenticate(): Promise<AuthInfo>;
  play(amount: number, mode: BetModeName): Promise<{ balance: Money; round: ServerRound }>;
  endRound(): Promise<{ balance: Money }>;
  progress(marker: string): Promise<void>;
}

/** RGS `round.state` is the book's event list (some deployments wrap it as {events}). */
export function eventsFromState(state: unknown): BookEvent[] {
  if (Array.isArray(state)) return state as BookEvent[];
  if (state && typeof state === 'object' && Array.isArray((state as { events?: unknown }).events)) {
    return (state as { events: BookEvent[] }).events;
  }
  throw new Error('RGS round.state does not contain book events');
}

type RgsRound = {
  betID: number;
  amount?: number;
  payoutMultiplier?: number;
  active: boolean;
  mode: string;
  event?: string;
  state: unknown;
};

export function roundFromRgs(r: RgsRound): ServerRound {
  return {
    book: {
      id: r.betID,
      payoutCents: Math.round((r.payoutMultiplier ?? 0) * 100),
      events: eventsFromState(r.state),
    },
    mode: r.mode,
    amount: r.amount ?? 0,
    active: r.active,
    lastEvent: r.event,
  };
}

/** Live Stake Engine RGS through the official TypeScript client (vendor/ts-client). */
export class RgsBackend implements GameBackend {
  readonly kind = 'rgs' as const;
  private client: ReturnType<typeof RGSClient>;

  constructor(href: string) {
    const protocol = new URL(href).searchParams.get('rgs_protocol') === 'http' ? 'http' : 'https';
    this.client = RGSClient({ url: href, protocol });
  }

  async authenticate(): Promise<AuthInfo> {
    const res = await this.client.Authenticate();
    const r = res.round as RgsRound | null;
    return {
      balance: res.balance,
      betLevels: res.config.betLevels,
      defaultBetLevel: res.config.defaultBetLevel,
      minBet: res.config.minBet,
      maxBet: res.config.maxBet,
      stepBet: res.config.stepBet,
      flags: res.jurisdictionFlags as unknown as Record<string, unknown>,
      activeRound: r && r.active ? roundFromRgs(r) : null,
      lang: this.client.lang,
    };
  }

  async play(amount: number, mode: BetModeName) {
    const res = await this.client.Play({ amount, mode });
    return { balance: res.balance, round: { ...roundFromRgs(res.round as RgsRound), amount, mode } };
  }

  async endRound() {
    return this.client.EndRound();
  }

  async progress(marker: string) {
    await this.client.Event(marker);
  }
}
