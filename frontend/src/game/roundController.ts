import { auditBook, type AuditResult } from './bookAudit';
import type { BetModeName, Book } from './types';
import type { AuthInfo, GameBackend, Money, ServerRound } from '../rgs/backend';

/** What renders a book. It only animates the events; it never decides an amount. */
export interface Presenter {
  /**
   * Plays `book` from event `startAt` (events before it are applied instantly, used for
   * recovery). `milestone(i)` is called at resumable points (feature entries, each free spin).
   */
  present(book: Book, opts: { startAt: number; milestone: (eventIndex: number) => void; recovering: boolean }): Promise<void>;
}

export type RoundState = 'booting' | 'idle' | 'requesting' | 'presenting' | 'settling' | 'settle-failed' | 'error';

export type ControllerEvents = {
  state: (s: RoundState) => void;
  balance: (b: Money) => void;
  audit: (a: AuditResult) => void;
  error: (message: string) => void;
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Owns the RGS round lifecycle:
 *   Authenticate -> (resume an open round) -> idle -> Play -> present -> EndRound -> idle
 * Rules that keep money right:
 *  - one round at a time; Play is refused unless idle;
 *  - the server balance is the only balance shown (no client-side settlement);
 *  - EndRound is sent once per round, only when the RGS says the round is active, and is
 *    retried (never re-played) if the network fails; a failed settlement blocks new bets;
 *  - an open round found at Authenticate is replayed from its last progress marker and settled.
 */
export class RoundController {
  state: RoundState = 'booting';
  auth: AuthInfo | null = null;
  private listeners: { [K in keyof ControllerEvents]: ControllerEvents[K][] } = { state: [], balance: [], audit: [], error: [] };
  private current: ServerRound | null = null;
  private settledIds = new Set<string>();
  private lastMilestone = -1;

  constructor(
    private backend: GameBackend,
    private presenter: Presenter,
    private opts: { retryDelaysMs: number[] } = { retryDelaysMs: [500, 1500, 4000] },
  ) {}

  on<K extends keyof ControllerEvents>(k: K, fn: ControllerEvents[K]) {
    this.listeners[k].push(fn);
  }

  private emit<K extends keyof ControllerEvents>(k: K, ...args: Parameters<ControllerEvents[K]>) {
    for (const fn of this.listeners[k]) (fn as (...a: unknown[]) => void)(...args);
  }

  private setState(s: RoundState) {
    this.state = s;
    this.emit('state', s);
  }

  /** Authenticate, then resume and settle any round the RGS still has open. */
  async boot(): Promise<AuthInfo> {
    const auth = await this.authenticateOnly();
    await this.resumeIfNeeded();
    return auth;
  }

  async authenticateOnly(): Promise<AuthInfo> {
    const auth = await this.backend.authenticate();
    this.auth = auth;
    this.emit('balance', auth.balance);
    return auth;
  }

  async resumeIfNeeded(): Promise<void> {
    const open = this.auth?.activeRound;
    if (open) await this.runRound(open, true);
    else this.setState('idle');
  }

  canSpin() {
    return this.state === 'idle';
  }

  async spin(amount: number, mode: BetModeName): Promise<ServerRound | null> {
    if (!this.canSpin()) return null;
    this.setState('requesting');
    let res;
    try {
      res = await this.backend.play(amount, mode);
    } catch (e) {
      this.emit('error', messageOf(e));
      this.setState('idle');
      return null;
    }
    this.emit('balance', res.balance);
    await this.runRound(res.round, false);
    return res.round;
  }

  private async runRound(round: ServerRound, recovering: boolean) {
    this.current = round;
    this.lastMilestone = -1;
    const audit = auditBook(round.book);
    this.emit('audit', audit);
    if (!audit.ok) {
      // Shown to the player and logged; the RGS still settles the server payout.
      console.error('[winterlights] book audit failed', audit.problems);
    }
    this.setState('presenting');
    const startAt = recovering ? resumeIndex(round) : 0;
    try {
      await this.presenter.present(round.book, {
        startAt,
        recovering,
        milestone: (i) => this.milestone(i),
      });
    } catch (e) {
      // Rendering problems must not strand the player's money: settle anyway.
      this.emit('error', `animation error: ${messageOf(e)}`);
    }
    await this.settle();
  }

  private milestone(i: number) {
    if (!this.current?.active || i <= this.lastMilestone) return;
    this.lastMilestone = i;
    this.backend.progress(String(i)).catch(() => undefined); // best effort, recovery aid only
  }

  /** Sends EndRound for the current round at most once (retrying transport failures). */
  async settle(): Promise<void> {
    const round = this.current;
    if (!round) return this.setState('idle');
    const key = String(round.book.id) + ':' + round.mode;
    if (!round.active || this.settledIds.has(key)) {
      this.current = null;
      return this.setState('idle');
    }
    this.setState('settling');
    let lastErr: unknown = null;
    for (let attempt = 0; attempt <= this.opts.retryDelaysMs.length; attempt++) {
      try {
        const res = await this.backend.endRound();
        this.settledIds.add(key);
        round.active = false;
        this.current = null;
        this.emit('balance', res.balance);
        return this.setState('idle');
      } catch (e) {
        lastErr = e;
        if (attempt < this.opts.retryDelaysMs.length) await sleep(this.opts.retryDelaysMs[attempt]);
      }
    }
    this.emit('error', `Could not complete the round: ${messageOf(lastErr)}. Your win is safe; tap to retry.`);
    this.setState('settle-failed');
  }
}

function resumeIndex(round: ServerRound): number {
  const n = Number(round.lastEvent);
  return Number.isFinite(n) && n > 0 && n < round.book.events.length ? n : 0;
}

function messageOf(e: unknown) {
  if (e instanceof Error) return e.message;
  try {
    return JSON.stringify(e);
  } catch {
    return String(e);
  }
}
