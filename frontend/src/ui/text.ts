/**
 * Player-facing wording. Stake.US loads games with `social=true`, where gambling terms are
 * restricted (bet, buy, cost, pay, cash, wager...): every UI string lives here in a standard
 * and a social form. English is the only language; other `lang` values fall back to it.
 */

export const isSocial = (search = typeof location === 'undefined' ? '' : location.search) =>
  new URLSearchParams(search).get('social') === 'true';

export const STANDARD = {
  bet: 'BET',
  betAria: 'Bet amount',
  spinAria: 'Spin',
  buySmall: 'BUY',
  buyTitle: 'Buy the free spins feature',
  buyConfirmTitle: 'Buy Free Spins?',
  buyConfirmBody: 'Starts the feature straight away with 3, 4 or 5 Snow Globes.',
  buyConfirmCost: (v: string) => `Cost: ${v}`,
  buyConfirmYes: 'Buy',
  paytable: 'Paytable',
  waysLine: 'Wins pay left to right from reel 1 on adjacent reels; pays shown are for one way and are multiplied by the number of ways.',
  buyRulesTitle: 'Buy Free Spins',
  buyRules: (rtp: string, max: string) =>
    `Costs 100x the bet and starts the feature straight away with 3, 4 or 5 Snow Globes. RTP ${rtp}. Maximum win ${max} the bet.`,
  baseRules: (rtp: string, max: string) => `Base game RTP ${rtp}. Maximum win ${max} the bet.`,
  maxWinLine: 'Maximum win <b>10,000x</b> the bet; the round ends as soon as it is reached.',
  wildLine: 'substitutes for every paying symbol.',
  replayTitle: 'BET REPLAY',
  replayBet: 'Bet',
  replayCostMult: 'Cost multiplier',
  replayRealCost: 'Real cost',
  replayResult: 'Result',
  errFunds: 'Insufficient balance for this bet.',
  errLimit: 'Your betting limit has been reached.',
};

type Wording = typeof STANDARD;

export const SOCIAL: Wording = {
  ...STANDARD,
  bet: 'PLAY',
  betAria: 'Play amount',
  spinAria: 'Play',
  buySmall: 'INSTANT',
  buyTitle: 'Start the free spins feature instantly',
  buyConfirmTitle: 'Start Free Spins?',
  buyConfirmBody: 'The feature is instantly triggered with 3, 4 or 5 Snow Globes.',
  buyConfirmCost: (v: string) => `Can be played for ${v}`,
  buyConfirmYes: 'Play',
  paytable: 'Win table',
  waysLine: 'Wins count left to right from reel 1 on adjacent reels; wins shown are for one way and are multiplied by the number of ways.',
  buyRulesTitle: 'Instant Free Spins',
  buyRules: (rtp: string, max: string) =>
    `Can be played for 100x the play amount; the feature is instantly triggered with 3, 4 or 5 Snow Globes. RTP ${rtp}. Maximum win ${max} the play amount.`,
  baseRules: (rtp: string, max: string) => `Base game RTP ${rtp}. Maximum win ${max} the play amount.`,
  maxWinLine: 'Maximum win <b>10,000x</b> the play amount; the round ends as soon as it is reached.',
  wildLine: 'substitutes for every winning symbol.',
  replayTitle: 'REPLAY',
  replayBet: 'Play amount',
  replayCostMult: 'Play multiplier',
  replayRealCost: 'Total play',
  replayResult: 'Result',
  errFunds: 'Not enough balance for this play.',
  errLimit: 'Your play limit has been reached.',
};

export const T: Wording = isSocial() ? SOCIAL : STANDARD;

/** Official disclaimer (covers every required point; neutral wording for both modes). */
export const DISCLAIMER =
  'Malfunction voids all wins and plays. A consistent internet connection is required. In the event of a disconnection, ' +
  'reload the game to finish any uncompleted rounds. The expected return is calculated over many plays. The game display ' +
  'is not representative of any physical device and is for illustrative purposes only. Winnings are settled according to ' +
  'the amount received from the Remote Game Server and not from events within the web browser. TM and © 2026 Stake Engine.';

/** Turns an RGS or transport error into a short player message without internal details. */
export function playerMessage(raw: string): string {
  if (/ERR_IPB|insufficient/i.test(raw)) return T.errFunds;
  if (/ERR_GLE/.test(raw)) return T.errLimit;
  if (/ERR_IS|ERR_ATE|session/i.test(raw)) return 'Your session has expired. Please reload the game.';
  if (/ERR_LOC/.test(raw)) return 'This game is not available in your location.';
  if (/ERR_MAINTENANCE/.test(raw)) return 'The game is under maintenance. Please try again later.';
  return 'Something went wrong. Please try again.';
}
