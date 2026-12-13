import { MAX_WIN_CENTS, VISIBLE_ROWS, type Book, type BookEvent } from './types';

/**
 * Display-side consistency check of a book. The frontend NEVER settles or computes a payout:
 * the RGS pays `payoutMultiplier`. This only confirms that the animation about to be shown
 * adds up to what the server will pay, so a mismatch is surfaced (logged and shown) instead
 * of silently showing the player a different number.
 */
export type AuditResult = { ok: boolean; shownCents: number; payoutCents: number; problems: string[] };

export function auditBook(book: Book): AuditResult {
  const problems: string[] = [];
  let wins = 0;
  let finalWin: number | null = null;
  let capped = false;
  for (const e of book.events) {
    if (e.type === 'winInfo') wins += e.totalWin;
    else if (e.type === 'finalWin') finalWin = e.amount;
    else if (e.type === 'wincap') capped = true;
    checkRows(e, problems);
  }
  const payoutCents = Math.round(book.payoutCents);
  const shown = capped ? Math.min(wins, MAX_WIN_CENTS) : wins;
  if (finalWin === null) problems.push('book has no finalWin event');
  else if (finalWin !== payoutCents) problems.push(`finalWin ${finalWin} != payout ${payoutCents}`);
  if (shown !== payoutCents) problems.push(`events sum to ${shown} but payout is ${payoutCents}`);
  if (payoutCents > MAX_WIN_CENTS) problems.push('payout exceeds the 10,000x cap');
  return { ok: problems.length === 0, shownCents: shown, payoutCents, problems };
}

function checkRows(e: BookEvent, problems: string[]) {
  const visible = (p: { row: number; reel: number }) => p.row >= 1 && p.row <= VISIBLE_ROWS && p.reel >= 0 && p.reel <= 4;
  if (e.type === 'winInfo') {
    for (const w of e.wins) for (const p of w.positions) if (!visible(p)) problems.push(`winInfo cell ${p.reel},${p.row} not visible`);
  }
  if (e.type === 'tumbleBoard') for (const p of e.explodingSymbols) if (!visible(p)) problems.push(`tumble cell ${p.reel},${p.row} not visible`);
}

/** Running totals the HUD shows while a book plays, derived only from emitted amounts. */
export function runningTotals(events: BookEvent[]): number[] {
  const out: number[] = [];
  let total = 0;
  for (const e of events) {
    if (e.type === 'winInfo') total += e.totalWin;
    else if (e.type === 'finalWin') total = e.amount;
    out.push(total);
  }
  return out;
}
