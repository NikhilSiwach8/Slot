// Book events emitted by math/snowglobe through the Stake Math SDK. All of them are SDK
// events: reveal, winInfo, updateTumbleWin, tumbleBoard, updateGlobalMult, setWin, setTotalWin,
// freeSpinTrigger, updateFreeSpin, freeSpinEnd, wincap, finalWin.
// Rows are padded: visible rows are 1..5, rows 0 and 6 are the padding symbols.
// Amounts are integer cents of the base bet (100 = 1x bet).

export type Pos = { reel: number; row: number };

export type BoardSymbol = { name: string; wild?: boolean; scatter?: boolean };

export type RevealEvent = {
  type: 'reveal';
  board: BoardSymbol[][];
  paddingPositions: number[];
  gameType: 'basegame' | 'freegame' | string;
  anticipation: number[];
};

export type WinEntry = {
  symbol: string;
  kind: number;
  win: number;
  positions: Pos[];
  meta?: { ways?: number; globalMult?: number; winWithoutMult?: number; symbolMult?: number };
};

export type WinInfoEvent = { type: 'winInfo'; totalWin: number; wins: WinEntry[] };
export type AmountEvent = {
  type: 'setWin' | 'setTotalWin' | 'wincap' | 'finalWin' | 'freeSpinEnd' | 'updateTumbleWin';
  amount: number;
  winLevel?: number;
};
export type TumbleBoardEvent = { type: 'tumbleBoard'; explodingSymbols: Pos[]; newSymbols: BoardSymbol[][] };
export type GlobalMultEvent = { type: 'updateGlobalMult'; globalMult: number };
export type FreeSpinTriggerEvent = { type: 'freeSpinTrigger' | 'freeSpinRetrigger'; totalFs: number; positions: Pos[] };
export type UpdateFreeSpinEvent = { type: 'updateFreeSpin'; amount: number; total: number };

export type BookEvent = { index: number } & (
  | RevealEvent
  | WinInfoEvent
  | AmountEvent
  | TumbleBoardEvent
  | GlobalMultEvent
  | FreeSpinTriggerEvent
  | UpdateFreeSpinEvent
);

/** A round to present. `payoutCents` is the server payout in cents of the base bet (100 = 1x). */
export type Book = { id: number | string; payoutCents: number; events: BookEvent[]; criteria?: string };

export type BetModeName = 'base' | 'bonus';

export const MAX_WIN_CENTS = 1_000_000; // 10,000x
export const VISIBLE_ROWS = 5;
