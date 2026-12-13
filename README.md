# Slot

Stake Engine slot game workspace.

## Contents

- `.claude/skills/` — 36 Claude Code skills, loaded automatically in this project:
  - `stake-math-sdk`, `stake-web-sdk` from [ReSkin-Games/stake-engine-skills](https://github.com/ReSkin-Games/stake-engine-skills)
  - 34 slot/casino skills from [egorfedorov/Slot-Casino-Game-Developer-Skills-for-Stake-Engine](https://github.com/egorfedorov/Slot-Casino-Game-Developer-Skills-for-Stake-Engine)
- `vendor/ts-client` — submodule: [engineio/ts-client](https://github.com/engineio/ts-client) (Stake Engine RGS TypeScript client)
- `vendor/slot-engine` — submodule: [slot-engine/slot-engine](https://github.com/slot-engine/slot-engine)
- `vendor/math-sdk` — submodule: [StakeEngine/math-sdk](https://github.com/StakeEngine/math-sdk) (official Stake Engine Math SDK; the startup hook builds its venv at `vendor/math-sdk/env`)

## SNOWGLOBE: The Keeper's Wish

A Christmas slot set inside a snow globe:
- 5×5 grid, 3,125 ways, tumbles;
- the Snowfall multiplier orb;
- free spins, Buy Free Spins (100x);
- 96.20% RTP, 10,000x max win.

| Folder | Contents |
|---|---|
| `math/snowglobe` | Math model on the Stake Engine Math SDK, linked into `vendor/math-sdk/games/snowglobe`. Report: `math/snowglobe/library/reports/math_report.md`. |
| `frontend/` | Vite + TypeScript + PixiJS game client. Uses the RGS via `vendor/ts-client`, or a demo mode on published books. |
| `docs/GDD.md` | Game design document. |
| `docs/ART_PROMPTS.md` | Copy-paste prompts for the final artwork. |
| `docs/PUBLISH.md` | Stake Engine upload steps, approval checklist, replay event IDs and tile layers (`docs/publish/`). |
| `video/` | HyperFrames sources for the game intro and free spins intro clips, plus their sound (`video/sound`). |

From `vendor/math-sdk`, simulate 1M books per mode, calibrate, write the publish files and verify them:

```bash
env/bin/python games/snowglobe/run.py 1000000
```

Then export the demo books for the frontend:

```bash
env/bin/python games/snowglobe/export_samples.py
```

From `frontend/`, run the game locally:

```bash
npm run dev
```

## Setup

```bash
git submodule update --init
(cd vendor/ts-client && yarn install --frozen-lockfile && yarn build)
# slot-engine needs Node >= 23.8 and pnpm 11
(cd vendor/slot-engine && pnpm install --no-frozen-lockfile && pnpm build)
```
