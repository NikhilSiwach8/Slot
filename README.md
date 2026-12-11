# Slot

Stake Engine slot game workspace.

## Contents

- `.claude/skills/` — 36 Claude Code skills, loaded automatically in this project:
  - `stake-math-sdk`, `stake-web-sdk` from [ReSkin-Games/stake-engine-skills](https://github.com/ReSkin-Games/stake-engine-skills)
  - 34 slot/casino skills from [egorfedorov/Slot-Casino-Game-Developer-Skills-for-Stake-Engine](https://github.com/egorfedorov/Slot-Casino-Game-Developer-Skills-for-Stake-Engine)
- `vendor/ts-client` — submodule: [engineio/ts-client](https://github.com/engineio/ts-client) (Stake Engine RGS TypeScript client)
- `vendor/slot-engine` — submodule: [slot-engine/slot-engine](https://github.com/slot-engine/slot-engine)

## Setup

```bash
git submodule update --init
(cd vendor/ts-client && yarn install --frozen-lockfile && yarn build)
# slot-engine needs Node >= 23.8 and pnpm 11
(cd vendor/slot-engine && pnpm install --no-frozen-lockfile && pnpm build)
```

## WINTERLIGHTS: The Midnight Current

A complete Stake Engine slot built in this repo.

| Path | What |
|---|---|
| `math/winterlights/` | Math model on the official Stake Engine Math SDK. Includes the reels, config, tests and reports. |
| `frontend/` | Vite + TypeScript + PixiJS 8 client that uses the official `ts-client` RGS client |
| `docs/GDD.md` | Game design document. It lists every change from the brief and why. |
| `docs/PRODUCTION_CHECKLIST.md` | Round flowchart, status, and open decisions |

To regenerate the math (about 10 min for 1M books per mode):

```bash
cd vendor/math-sdk && env/bin/python games/winterlights/run.py 1000000
```

To run the math tests:

```bash
cd vendor/math-sdk && env/bin/python -m pytest -q games/winterlights/tests
```

To export new demo samples for the frontend:

```bash
cd vendor/math-sdk && env/bin/python games/winterlights/export_samples.py
```

To develop the frontend:

```bash
cd frontend && npm run dev
```

Without `sessionID`/`rgs_url` in the URL the page runs a fun-money demo on real published books. With them it plays through the RGS.

To test and build the frontend:

```bash
cd frontend && npm test && npm run build
```
