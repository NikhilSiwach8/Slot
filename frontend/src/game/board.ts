import type { BoardSymbol, Pos } from './types';

/**
 * Board bookkeeping for tumbles, mirroring the Math SDK's `Tumble.tumble_board`.
 * A column is padded: index 0 = top padding symbol, 1..5 visible rows, 6 = bottom padding.
 *
 * For a reel that loses k symbols, the SDK reports `newSymbols[reel]` as
 * [new top padding, k-1 new visible symbols (top to bottom)]. The old top padding symbol
 * drops into view just above the survivors.
 */
export type TumbleResult = {
  columns: string[][];
  /** Per reel: for each visible row (0..4) the visible row it falls from (negative = above the board). */
  fromRows: (number[] | null)[];
};

export function applyTumble(columns: string[][], exploding: Pos[], newSymbols: BoardSymbol[][]): TumbleResult {
  const out = columns.map((c) => [...c]);
  const fromRows: (number[] | null)[] = columns.map(() => null);
  for (let r = 0; r < columns.length; r++) {
    const rows = new Set(exploding.filter((p) => p.reel === r).map((p) => p.row));
    if (!rows.size) continue;
    const col = columns[r];
    const visibleRows = col.length - 2;
    const survivors = Array.from({ length: visibleRows }, (_, i) => i + 1).filter((row) => !rows.has(row));
    const incoming = (newSymbols[r] ?? []).map((x) => x.name);
    if (incoming.length !== rows.size) throw new Error(`reel ${r}: ${rows.size} melted but ${incoming.length} new symbols`);
    const visible = [...incoming.slice(1), col[0], ...survivors.map((row) => col[row])];
    out[r] = [incoming[0], ...visible, col[col.length - 1]];
    const k = rows.size;
    fromRows[r] = [...Array.from({ length: k }, (_, i) => i - k), ...survivors.map((row) => row - 1)];
  }
  return { columns: out, fromRows };
}
