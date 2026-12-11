import type { BetModeName, BookEvent } from '../game/types';
import { API_MULTIPLIER, type AuthInfo, type GameBackend, type Money, type ServerRound } from './backend';

/**
 * Offline DEMO backend (no sessionID / rgs_url in the URL). It plays FUN MONEY only and
 * draws whole books that the math SDK published (frontend/public/books, exported by
 * math/winterlights/export_samples.py). It picks a stratum with the stratum probability
 * from the published lookup table, then a stored book from that stratum, so feature
 * frequencies look right. It never invents an outcome; it is not used when an RGS session exists.
 */
export type SampleFile = {
  mode: BetModeName;
  cost: number;
  strata: { name: string; probability: number; books: { id: number; payoutMultiplier: number; events: BookEvent[] }[] }[];
};

const LEVELS = [0.1, 0.2, 0.4, 0.6, 0.8, 1, 2, 4, 6, 8, 10, 20, 50, 100].map((v) => v * API_MULTIPLIER);
const STORE_KEY = 'winterlights-demo';

type Stored = { balance: number; round: ServerRound | null };

export class DemoBackend implements GameBackend {
  readonly kind = 'demo' as const;
  private samples = new Map<string, SampleFile>();
  private state: Stored;

  constructor(
    private load: (mode: BetModeName) => Promise<SampleFile>,
    private storage: Pick<Storage, 'getItem' | 'setItem'> | null = typeof sessionStorage !== 'undefined' ? sessionStorage : null,
    private rng: () => number = Math.random,
    /** QA only (demo): always draw from this stratum, e.g. ?force=forbidden. Never used with the RGS. */
    private force: string | null = null,
  ) {
    const raw = this.storage?.getItem(STORE_KEY);
    this.state = raw ? (JSON.parse(raw) as Stored) : { balance: 1000 * API_MULTIPLIER, round: null };
  }

  private save() {
    this.storage?.setItem(STORE_KEY, JSON.stringify(this.state));
  }

  private money(): Money {
    return { amount: this.state.balance, currency: 'XGC' };
  }

  async authenticate(): Promise<AuthInfo> {
    return {
      balance: this.money(),
      betLevels: LEVELS,
      defaultBetLevel: 1 * API_MULTIPLIER,
      minBet: LEVELS[0],
      maxBet: LEVELS[LEVELS.length - 1],
      stepBet: 10_000,
      flags: { socialCasino: true },
      activeRound: this.state.round && this.state.round.active ? this.state.round : null,
      lang: 'en',
    };
  }

  private async sample(mode: BetModeName) {
    let s = this.samples.get(mode);
    if (!s) {
      s = await this.load(mode);
      this.samples.set(mode, s);
    }
    return s;
  }

  async play(amount: number, mode: BetModeName) {
    if (this.state.round?.active) throw new Error('A round is already active, please call EndRound() before starting a new round');
    const s = await this.sample(mode);
    const cost = Math.round(amount * s.cost);
    if (cost > this.state.balance) throw new Error('ERR_IPB: insufficient balance');
    let u = this.rng();
    let stratum = s.strata[s.strata.length - 1];
    for (const st of s.strata) {
      if (u < st.probability) {
        stratum = st;
        break;
      }
      u -= st.probability;
    }
    if (this.force) stratum = s.strata.find((x) => x.name === this.force) ?? stratum;
    if (!stratum.books.length) stratum = s.strata.find((x) => x.name === 'base') ?? s.strata[0];
    const b = stratum.books[Math.floor(this.rng() * stratum.books.length)];
    const round: ServerRound = {
      book: { id: b.id, payoutCents: b.payoutMultiplier, events: b.events, criteria: stratum.name },
      mode,
      amount,
      active: b.payoutMultiplier > 0,
    };
    this.state.balance -= cost;
    this.state.round = round.active ? round : null;
    this.save();
    return { balance: this.money(), round };
  }

  async endRound() {
    const r = this.state.round;
    if (!r || !r.active) throw new Error('No active round');
    this.state.balance += Math.round((r.amount * r.book.payoutCents) / 100);
    this.state.round = null;
    this.save();
    return { balance: this.money() };
  }

  async progress(marker: string) {
    if (this.state.round) {
      this.state.round.lastEvent = marker;
      this.save();
    }
  }
}
