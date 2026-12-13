# SNOWGLOBE: The Keeper's Wish — Game Design Document

## Concept

A Christmas slot that doesn't use Santa, reindeer or Krampus. The whole game happens inside a
snow globe on a frosted workshop windowsill on Christmas Eve. **Wren, the Globe Keeper**, a young
lamplighter with a brass winding key on her back, winds the town's snow globes so the snow keeps
falling. When the globe is shaken, the wishes inside come loose.

Kept deliberately simple: one board, one multiplier, one feature.

| | |
|---|---|
| Grid | 5 reels × 5 rows, **3,125 ways**, pays left to right from reel 1 |
| Mechanic | Tumbles: winners melt away, new symbols snow down |
| Multiplier | **Snowfall orb**, one step up per tumble |
| Feature | Free spins from 3/4/5 Snow Globes; the orb never resets during them |
| Bet modes | Base (1x), Buy Free Spins (100x) |
| RTP | 96.20% in both modes |
| Max win | **10,000x** the bet |

## Screen layout (matches the reference)

- **Top-left:** the logo, with Wren's bust inside a snow globe.
- **Centre:** the 5×5 board in a frosted silver-and-glass frame. The **Snowfall orb** sits at the
  frame's top centre and shows the current multiplier.
- **Right:** Wren, full body, standing on the windowsill with her lantern pole.
- **Left:** the **Buy Free Spins** tag.
- **Bottom bar:**
  - menu (rules and settings);
  - balance;
  - bet slider;
  - win;
  - spin;
  - turbo;
  - autoplay, with a **Number of rounds** popup (10, 25, 50, 100, 500, 1000, ∞);
  - sound.
- **Portrait (mobile):** the logo on top, the orb and board in the middle, the controls below. Wren
  is shown in the logo only.

## Symbols

| Symbol | Name | 3 | 4 | 5 |
|---|---|---:|---:|---:|
| H1 | Clockwork Robin | 0.3 | 0.8 | 3.0 |
| H2 | Brass Winding Key | 0.3 | 0.6 | 2.0 |
| H3 | Music Box | 0.2 | 0.5 | 1.5 |
| H4 | Tiny Lighthouse | 0.2 | 0.4 | 1.0 |
| H5 | Glass Sleigh-Bell | 0.1 | 0.3 | 0.8 |
| L1 | Ruby Marble | 0.1 | 0.2 | 0.4 |
| L2 | Emerald Marble | 0.1 | 0.2 | 0.4 |
| L3 | Sapphire Marble | 0.1 | 0.1 | 0.3 |
| L4 | Amber Marble | 0.1 | 0.1 | 0.3 |
| W | Glass Wild | substitutes for all paying symbols; reels 2–5 only | | |
| S | Snow Globe | scatter; triggers free spins; never pays or melts | | |

Pays are × the bet for **one way** and are multiplied by the number of ways. Every value is a
multiple of 0.1, so every payout is a whole number of 10-cent steps.

## Tumbles and the Snowfall multiplier

1. A spin lands; all ways wins are paid at the orb's current value.
2. Winning symbols, and the Wilds that completed them, melt away. Snow Globes stay.
3. The symbols above settle down and new ones snow in from the top.
4. The orb moves one step up.
5. Repeat from step 1 until a board has no win.

| | Ladder |
|---|---|
| Base game | 1x → 2x → 3x → 5x → 8x → **10x** (top). Resets to 1x on every paid spin. |
| Free spins | 1x, 2x, 3x, 5x, 8x, 10x, 15x, 20x, 25x, 30x, 40x, 50x, 75x, **100x**. Never resets during the feature. |

**Change from the original pitch:** the pitch said the orb tops out at 10x. With a 10x ceiling,
10,000x isn't reachable. The free-spin ladder was therefore extended to 100x. The base game
still stops at 10x.

## Free spins

- Snow Globes are counted **after the tumbles**. 3 / 4 / 5 award **10 / 12 / 15** free spins.
- During free spins, 3 or more Snow Globes add **5 spins**, up to 50 in total.
- The Snowfall orb starts the feature at 1x and keeps every step it gains until the feature ends.
- The free-spin reels are marble-heavy, with Glass Wilds spaced evenly along reels 2–5. Marble
  wins come often, so the orb climbs steadily; the premium symbols are rarer than in the base game.

## Buy Free Spins

- Costs **100x** the bet and starts the feature immediately with 3, 4 or 5 Snow Globes.
- The jurisdiction flag `disabledBuyFeature` hides the button.

## Math model (Stake Engine Math SDK)

- Code: `math/snowglobe`, built on the SDK's own classes:
  - `GameState`, `Ways.get_ways_data` with a global multiplier;
  - `Tumble.tumble_board`;
  - SDK events and executables;
  - `create_books`, `generate_configs` and `rgs_verification`.
- **Strata.** Books are simulated per stratum:
  - Base mode: plain base round, and free spins from 3 / 4 / 5 Snow Globes.
  - Bonus mode: bought feature with 3 / 4 / 5 Snow Globes.
  - Both modes: a **max-win** stratum. These are free-spin features played on a dedicated
    strip with dense Glass Wilds (`FRWCAP`), kept only when they end on the 10,000x cap. This is
    the same `force_wincap` pattern the SDK sample games use. Its probability is fixed: 1 in
    8,000,000 paid spins in the base game, 1 in 100,000 bought features. The normal strips also
    reach 10,000x, so the overall max-win rate is higher: about 1 in 4.1 million base spins and
    1 in 49,000 bought features.
- **Weights.** Each stratum gets its exact probability. A book's weight is
  P(stratum) ÷ (books in that stratum), written with exact integer stratum sums.
- **Calibration.** One lever per mode, solved in closed form to hit 96.20%:
  - Base mode: the free-spin trigger probability.
  - Bonus mode: the share of 4-Snow-Globe features (5 Snow Globes fixed at 5%, 3 Snow Globes take the rest).
- The calibration results are in `math/snowglobe/library/reports/math_report.md`.

Run (from `vendor/math-sdk`):

```bash
env/bin/python games/snowglobe/run.py 1000000
```

```bash
env/bin/python -m pytest games/snowglobe/tests
```

```bash
env/bin/python games/snowglobe/export_samples.py
```

`run.py` simulates, calibrates, writes the configs and verifies. `pytest` runs the math tests.
`export_samples.py` exports the demo books for the frontend.

## Frontend

- Stack: Vite + TypeScript + PixiJS 8 in `frontend/`.
- **RGS mode.** With `sessionID` and `rgs_url` in the URL, the game uses the official Stake Engine
  ts-client (`vendor/ts-client`): Authenticate → Play → present the book → EndRound.
  - Interrupted rounds resume from the last progress marker and are settled once.
- **Demo mode.** Without those URL parameters, the game plays fun money from real published books.
- **No client-side outcomes.** The board only animates the book. A display audit checks that the
  wins shown add up to the server's payout.
- **Art and audio.** The art is placeholder vector art in `src/render/art.ts`. The final art is
  generated from `docs/ART_PROMPTS.md`. Audio is synthesised with Web Audio.
