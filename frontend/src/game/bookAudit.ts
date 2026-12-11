import type { Book, BookEvent } from './types';

/**
 * Display-side consistency check of a book. The frontend NEVER settles or computes a payout:
 * the RGS pays `payoutMultiplier`. This only confirms the animation we are about to show
 * adds up to what the server will pay, so a mismatch is surfaced (logged + shown as an
 * error) instead of silently showing a different number to the player.
 */
export type AuditResult = { ok: boolean; shownCents: number; payoutCents: number; problems: string[] };

export function auditBook(book: Book): AuditResult {
  const problems: string[] = [];
  let wins = 0;
  let topUp = 0;
  let finalWin: number | null = null;
  let capped = false;
  for (const e of book.events) {
    if (e.type === 'winInfo') wins += e.totalWin;
    else if (e.type === 'starGuarantee') topUp += e.topUp;
    else if (e.type === 'finalWin') finalWin = e.amount;
    else if (e.type === 'wincap') capped = true;
    checkRows(e, problems);
  }
  const payoutCents = Math.round(book.payoutCents);
  let shown = wins + topUp;
  if (capped) shown = Math.min(shown, 1_000_000);
  if (finalWin === null) problems.push('book has no finalWin event');
  else if (finalWin !== payoutCents) problems.push(`finalWin ${finalWin} != payout ${payoutCents}`);
  if (shown !== payoutCents) problems.push(`events sum to ${shown} but payout is ${payoutCents}`);
  if (payoutCents > 1_000_000) problems.push('payout exceeds the 10,000x cap');
  return { ok: problems.length === 0, shownCents: shown, payoutCents, problems };
}

function checkRows(e: BookEvent, problems: string[]) {
  const visible = (row: number) => row >= 1 && row <= 4;
  if (e.type === 'winInfo') {
    for (const w of e.wins) for (const p of w.positions) if (!visible(p.row)) problems.push(`winInfo row ${p.row} outside 1..4`);
  }
  if (e.type === 'wildsLanded') for (const w of e.wilds) if (!visible(w.row)) problems.push(`wild row ${w.row} outside 1..4`);
}

/** Running totals the HUD shows while a book plays, derived only from emitted amounts. */
export function runningTotals(events: BookEvent[]): number[] {
  const out: number[] = [];
  let total = 0;
  for (const e of events) {
    if (e.type === 'winInfo') total += e.totalWin;
    else if (e.type === 'starGuarantee') total += e.topUp;
    else if (e.type === 'finalWin') total = e.amount;
    out.push(total);
  }
  return out;
}
