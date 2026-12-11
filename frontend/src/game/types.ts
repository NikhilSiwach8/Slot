// Book event types emitted by math/winterlights (custom events) and the Stake Math SDK
// (reveal, winInfo, setWin, setTotalWin, updateFreeSpin, freeSpinEnd, wincap, finalWin).
// Rows are padded: visible rows are 1..4, rows 0 and 5 are the padding symbols.
// Amounts are integer cents of the base bet (100 = 1x bet).

export type Pos = { reel: number; row: number };

export type BoardSymbol = {
  name: string;
  wild?: boolean;
  multiplier?: number | boolean;
  scatter?: boolean;
  mystery?: boolean;
};

export type WildKind = 'W' | 'WF' | 'WE';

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
export type AmountEvent = { type: 'setWin' | 'setTotalWin' | 'wincap' | 'finalWin' | 'freeSpinEnd'; amount: number; winLevel?: number };
export type UpdateFreeSpinEvent = { type: 'updateFreeSpin'; amount: number; total: number };

export type WildsLandedEvent = { type: 'wildsLanded'; wilds: (Pos & { kind: WildKind; mult: number })[] };
export type WildMove = {
  kind: WildKind;
  mult: number;
  from: Pos;
  to: Pos | null;
  mergedWith?: Pos;
  absorbedBy?: number;
  resultMult?: number;
};
export type WildMoveEvent = { type: 'wildMove'; moves: WildMove[] };
export type FrostMarksEvent = {
  type: 'frostMarks';
  added: (Pos & { ttl: number })[];
  expired: Pos[];
  active: (Pos & { ttl: number })[];
};
export type Eternal = { reel: number; mult: number; ttl: number | null };
export type EternalWildsEvent = { type: 'eternalWilds'; added: Eternal[]; expired: number[]; active: Eternal[] };
export type CurrentRespinEvent = { type: 'currentRespin'; respin: number };
export type CurrentEndEvent = { type: 'currentEnd'; respins: number; reason: string };

export type FeatureName = 'mini' | 'mega' | 'vault' | 'eternal' | 'forbidden' | 'mystery';
export type FeatureTriggerEvent = { type: 'featureTrigger'; feature: FeatureName; source: string };
export type FeatureWildsEvent = { type: 'featureWilds'; feature: 'mini' | 'mega'; wilds: (Pos & { mult: number })[] };
export type FeatureEndEvent = { type: 'featureEnd'; feature: FeatureName; amount: number };
export type ScatterCheckEvent = { type: 'scatterCheck'; count: number; positions: Pos[]; award: string };
export type MysteryTriggerEvent = { type: 'mysteryTrigger'; position: Pos };
export type MysteryRevealEvent = {
  type: 'mysteryReveal';
  outcome: 'none' | 'super' | 'hidden' | 'reserved';
  awardedFeature: string;
  doors: string[];
  chosenDoor: number;
};
export type BonusEnterEvent = { type: 'bonusEnter'; bonus: 'vault' | 'eternal' | 'forbidden'; totalFs: number; source: string };
export type BonusRetriggerEvent = { type: 'bonusRetrigger'; bonus: string; addedFs: number; totalFs: number; positions: Pos[] };
export type StarGuaranteeEvent = { type: 'starGuarantee'; bonusWin: number; topUp: number; guaranteed: number };

export type BookEvent = { index: number } & (
  | RevealEvent
  | WinInfoEvent
  | AmountEvent
  | UpdateFreeSpinEvent
  | WildsLandedEvent
  | WildMoveEvent
  | FrostMarksEvent
  | EternalWildsEvent
  | CurrentRespinEvent
  | CurrentEndEvent
  | FeatureTriggerEvent
  | FeatureWildsEvent
  | FeatureEndEvent
  | ScatterCheckEvent
  | MysteryTriggerEvent
  | MysteryRevealEvent
  | BonusEnterEvent
  | BonusRetriggerEvent
  | StarGuaranteeEvent
);

/** A round to present. `payoutCents` is the server payout in cents of the base bet (100 = 1x). */
export type Book = { id: number | string; payoutCents: number; events: BookEvent[]; criteria?: string };

export type BetModeName = 'base' | 'ante' | 'superante';
