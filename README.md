# Slot

Stake Engine slot game workspace.

## Contents

- `.claude/skills/` — 36 Claude Code skills, loaded automatically in this project:
  - `stake-math-sdk`, `stake-web-sdk` from [ReSkin-Games/stake-engine-skills](https://github.com/ReSkin-Games/stake-engine-skills)
  - 34 slot/casino skills from [egorfedorov/Slot-Casino-Game-Developer-Skills-for-Stake-Engine](https://github.com/egorfedorov/Slot-Casino-Game-Developer-Skills-for-Stake-Engine)
- `vendor/ts-client` — submodule: [engineio/ts-client](https://github.com/engineio/ts-client) (Stake Engine RGS TypeScript client)
- `vendor/slot-engine` — submodule: [slot-engine/slot-engine](https://github.com/slot-engine/slot-engine)
- `vendor/math-sdk` — submodule: [StakeEngine/math-sdk](https://github.com/StakeEngine/math-sdk) (official Stake Engine Math SDK; the startup hook builds its venv at `vendor/math-sdk/env`)

## Setup

```bash
git submodule update --init
(cd vendor/ts-client && yarn install --frozen-lockfile && yarn build)
# slot-engine needs Node >= 23.8 and pnpm 11
(cd vendor/slot-engine && pnpm install --no-frozen-lockfile && pnpm build)
```
