# WINTERLIGHTS: THE MIDNIGHT CURRENT — Game Design Document

Status: math final candidate (1M books per mode, verified), frontend playable (demo + RGS). Items needing a decision are marked **DECISION**.

## 1. Pitch

A Christmas fantasy slot set on the longest night. Winter Wilds ride the **Midnight Current**: every Wild drifts one reel to the left on each respin, leaving frost behind, until it slides off the grid. The rare 5-Star **Forbidden Star** bonus pays at least 1,000x.

| | |
|---|---|
| Grid | 6 reels × 4 rows, 4,096 ways, left to right |
| Volatility | High (std dev ≈ 34x per unit cost) |
| RTP | 96.20% in every bet mode (exact in the published lookup tables) |
| Max win | 10,000x base bet; the round ends when it is reached |
| Hit frequency | Base 1 in 3.8 · Ante 1 in 4.8 · Super Ante 1 in 3.4 |
| Engine | Stake Engine Math SDK (Python) + Stake Engine RGS; Vite + TypeScript + PixiJS 8 frontend using the official `ts-client` |

## 2. Changes from the brief (SDK conflicts and how they are resolved)

| Brief | Built | Why |
|---|---|---|
| 6×5 grid with "4,096 ways" | **6×4 = 4,096 ways** | 6×5 is 15,625 ways, so the brief contradicts itself. Pays must be multiples of 0.1x (SDK book rule). With 15,625 ways the lowest legal pays made low-symbol hits far too generous to reach 96% at high volatility. 6×4 matches the stated ways count. |
| Frost Marks / Wilds persisting between spins | Persistence **within one round**: base Current respins, and across free spins inside a bonus | Stake rounds must be stateless (no carry-over between bets). |
| 8 "modes" | 3 Stake bet modes (Base 1x, Ante 1.25x, Super Ante 2x); Mini/Mega Feature Spins, Vault, Eternal, Forbidden Star and Mystery are in-round features | A Stake bet mode is a priced bet type. The features trigger inside rounds of every mode. A buy-feature mode can be added later (see §9). |
| Mystery trigger unspecified | A **Mystery Gift** symbol (M) lands on reels 2–5 | Gives the outcome a visible cause; the outcome is fixed by the book before any animation. |
| Mystery "Reserved 10%" | Kept at exactly 10%, configurable (`game_config.mystery.reserved_award`: none/mini/mega/vault/eternal/forbidden). **Currently awards the Solstice Vault.** | Never silently redistributed. **DECISION**: confirm what Reserved awards. |
| Optimizer-tuned weights | **Exact stratified weighting** (no optimizer) | The SDK optimizer reweights books and would have distorted the fixed 40/40/10/10 Mystery split and scatter odds. Each stratum gets its analytic probability; the Mini trigger rate is solved in closed form for 96.20%. |
| Mega multiplier weights 40/30/20/8/2 "to be calibrated" | 5x 55 · 10x 28 · 15x 11 · 25x 4 · 50x 2 | Calibrated so Mega pays far more than Mini (≈18× per trigger) without breaking the 10,000x cap frequency. |
| Hand-painted art and recorded audio | Layered vector art authored in code; Web Audio synthesis | The image service had no credits and the voice/audio service refused the account, so no AI assets could be made. The art is original but it is not painterly. Final art and audio should replace it (§8). |

## 3. Symbols and paytable (x base bet; ways pay is multiplied by the number of ways)

| Symbol | | 3 | 4 | 5 | 6 |
|---|---|---:|---:|---:|---:|
| H1 | Midnight Stag | 0.3 | 0.6 | 1.5 | 5.0 |
| H2 | Snow Owl | 0.2 | 0.5 | 1.0 | 3.0 |
| H3 | Star Lantern | 0.2 | 0.4 | 0.8 | 2.0 |
| H4 | Gilded Gift | 0.1 | 0.3 | 0.6 | 1.5 |
| H5 | Silver Bell | 0.1 | 0.2 | 0.5 | 1.0 |
| L1 | Ruby Bauble | 0.1 | 0.1 | 0.2 | 0.5 |
| L2 | Pine Bauble | 0.1 | 0.1 | 0.2 | 0.4 |
| L3 | Ice Bauble | 0.1 | 0.1 | 0.2 | 0.3 |

Special symbols:
- **S** Solstice Star (scatter).
- **M** Mystery Gift.
- **W** Aurora Wild.
- **WF** Frost Trail Wild.
- **WE** Eternal Wild (a full reel).
- **FM** Frost Mark (acts as a Wild).

Wilds never land on reel 1, because ways must start from a reel-1 symbol in the SDK evaluator.

## 4. The Midnight Current (signature mechanic)

1. Wilds land on reels 2–6.
   - Base mix: W 85 / WF 15.
   - Ante: 70/30.
   - Super Ante: 65/35.
2. While any moving Wild is on the grid, the round **respins** (up to 8 times). On each respin:
   - every Wild steps one reel left, with a row drift of −1/0/+1 weighted 20/60/20, clamped to the grid;
   - a Frost Trail Wild leaves a Frost Mark (a Wild) for 2 respins;
   - Wilds that land on the same cell **merge** and their multipliers add;
   - a Wild that reaches an Eternal reel is **absorbed** and adds its multiplier to it;
   - a Wild stepping off reel 1 is gone.
3. The other cells redraw from a harsher respin strip (RS0: no new Wilds, no Scatters). Every respin pays.
4. Multipliers on the same reel **add**; multipliers on different reels **multiply** (SDK "symbol" multiplier strategy).

## 5. Features

| Feature | Trigger | What happens |
|---|---|---|
| Mini Feature Spin | random | Exactly **one** spin with 1–3 Wilds (35/45/20) carrying 2x/3x/5x/10x (50/30/15/5) |
| Mega Feature Spin | random | Exactly **one** spin with 2–4 Wilds (75/22/3) carrying 5x–50x |
| Solstice Vault | 3 Stars | 10 free spins. Moving Wilds carry over between spins; Wild multipliers 1/2/3x. Retrigger +5 on 3+ Stars, max 30 spins |
| Eternal Solstice | 4 Stars | 12 free spins. 35% of landed Wilds become Eternal reels (2x–10x) that last 3 spins. Retrigger +5, max 30 |
| The Forbidden Star (Hidden Bonus) | 5+ Stars, or Mystery "Hidden" | 8 spins. An Eternal Wild is on the grid every spin, with stronger Wilds. **Guaranteed ≥ 1,000x**: a shortfall is topped up at the end, shown as the `starGuarantee` event. Never above 10,000x |
| Mystery Bonus | Mystery Gift lands | Three doors; the chosen door is the book's predetermined outcome. No Bonus 40% · Super Bonus (Eternal Solstice) 40% · Hidden Bonus (Forbidden Star) 10% · Reserved 10% |

**Scatter rules.** Stars are evaluated **once**, on the initial base reveal, before any Wild moves. Priority is 5+ > 4 > 3, and only the highest award is given. Random features are only considered on rounds with fewer than 3 Stars, so one round never gets two features.

## 6. Bet modes and frequencies (from the published lookup tables)

| | Base | Ante | Super Ante |
|---|---:|---:|---:|
| Cost | 1x | 1.25x | 2x |
| RTP | 96.20% | 96.20% | 96.20% |
| Mini Feature Spin | 1 in 144 | 1 in 220 | 1 in 27 |
| Mega Feature Spin | 1 in 2,515 | 1 in 2,018 | 1 in 402 |
| Solstice Vault | 1 in 174 | 1 in 117 | 1 in 174 |
| Eternal Solstice (any route) | 1 in 3,100 | 1 in 1,792 | 1 in 3,008 |
| Forbidden Star (any route) | 1 in 87,922 | 1 in 45,995 | 1 in 72,157 |
| Mystery Bonus | 1 in 40,244 | 1 in 25,230 | 1 in 20,122 |
| 10,000x max win | 1 in 157,080 | 1 in 98,423 | 1 in 49,484 |

The full per-feature RTP contributions, confidence intervals and payout distributions are in `math/winterlights/library/reports/math_report.md`.

## 7. Presentation

- **Nine scenes:**
  - Midnight Village (base)
  - Lantern Market (Ante)
  - Aurora Ridge (Super Ante)
  - Glacier Hall (Mini)
  - Crown of the Aurora (Mega)
  - The Solstice Vault
  - Eternal Solstice
  - The Forbidden Star
  - Mystery Workshop

  Scenes crossfade over 0.9 s.
- **Cinematics:**
  - Mini entry: 0.5 s in, 1.2 s hold, 0.4 s out.
  - Mega and Mystery entries: 1.8 s hold with a swell.
  - Bonus entry: 2.0 s hold (2.6 s for the Forbidden Star, with its own sting).
  - Exits: a count-up of 1.2–2.2 s, then a 0.9 s hold.
  - Star Guarantee: 1.8 s.
  - Max Win: 2.6 s.
  - Win tiers (by final win): Big ≥ 15x, Mega ≥ 50x, Epic ≥ 200x, Legendary ≥ 1,000x.
  - Turbo multiplies all timings by 0.4. Tapping the board skips the current beat unless the jurisdiction disables slam-stop.
- **Audio:** a synthesized pad and celesta in four moods (calm/bright/tense/grand, chosen by scene), and 16 sound effects. Sound and music toggle separately.
- **UI:**
  - Balance, bet (shown as the mode's total cost), mode selector, spin, turbo, autoplay (10/25/50/100; stops on any feature), sound, music, rules/paytable and fullscreen.
  - Desktop and portrait mobile layouts. The rules show the RTP for each mode.

## 8. Known gaps (honest list)

- The art is vector placeholder quality, not hand-painted. There are no character animations or recorded audio. Commission final art and audio and swap `src/render/art.ts`, `src/render/backgrounds.ts` and `src/audio/synth.ts`.
- Text is English only. `lang` is read by the RGS client but not localized.
- There is no buy-feature mode. If one is wanted, add a Stake bet mode whose distribution forces the Vault stratum (keep within the 0.5% RTP spread).
- The 95% CI on the *model* (base: ±1.3%) comes from simulation error in the heavy-tailed strata. The deployed RTP is exactly what the lookup table says (96.20%). More books per stratum narrow the CI.
