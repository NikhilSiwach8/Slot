# WINTERLIGHTS — Production checklist

## Round flow

```mermaid
flowchart TD
  A[Play: RGS picks a book by lookup-table weight] --> B[Initial reveal + new Wilds]
  B --> C{Scatter check<br/>initial reveal only}
  B --> D{Wilds on grid?}
  D -- yes --> E[Midnight Current respin:<br/>Wilds step left, Frost Marks, merges] --> F[Pay ways] --> D
  D -- no --> G{Award}
  C -- 5+ --> H[Forbidden Star: 8 spins, Eternal every spin,<br/>top-up to 1,000x]
  C -- 4 --> I[Eternal Solstice: 12 spins]
  C -- 3 --> J[Solstice Vault: 10 spins]
  C -- <3 --> K{Random feature}
  G --> C
  K -- Mini --> L[One Mini Feature Spin]
  K -- Mega --> M[One Mega Feature Spin]
  K -- Mystery --> N{Doors 40/40/10/10}
  N -- Super --> I
  N -- Hidden --> H
  N -- Reserved --> M
  N -- None --> Z
  H & I & J & L & M --> Z[finalWin ≤ 10,000x]
  Z --> Y{payout > 0?}
  Y -- yes --> X[Client: animate, then EndRound once]
  Y -- no --> W[RGS auto-closes]
```

## Math

- [x] Built on the official Stake Engine Math SDK (`vendor/math-sdk`). Uses SDK Ways, wins, events, books, configs and RGS verification. There is no separate payout engine.
- [x] 1,000,000 books per mode. The SDK verification hashes are OK and Studio submission/risk checks pass (6 of 6).
- [x] RTP 96.20% in each mode (inside the 96.0–96.7% window, 0.0% spread).
- [x] Max win 10,000x, reachable, and the round ends on it.
- [x] Mystery split is exact: 40/40/10/10.
- [x] Forbidden Star pays ≥ 1,000x in every book.
- [x] Payouts are multiples of 0.1x.
- [x] 53 pytest checks (`math/winterlights/tests`).
- [x] Mystery "Reserved" awards one Mega Feature Spin (approved; still configurable via `reserved_award`)
- [ ] **DECISION**: accept 6×4 (4,096 ways) instead of 6×5.
- [ ] Optional: 5–10M books in the heavy strata to narrow the model CI.

## Frontend / RGS

- [x] Uses the official `ts-client` RGSClient: Authenticate / Play / EndRound / Event.
- [x] The frontend only animates book events. Amounts shown come from events; the balance shown is the server's.
- [x] Display audit: if a book's events do not sum to the RGS payout, it is flagged.
- [x] Recovery: an open round found at Authenticate is replayed from its last `/bet/event` marker and settled.
- [x] EndRound is sent at most once per round and only when the round is active. Failures are retried; a failed settle blocks new bets and shows Retry.
- [x] Jurisdiction flags honoured: turbo, autoplay, spacebar, slam-stop, fullscreen.
- [x] 24 vitest checks, including an audit of every exported sample book.
- [x] Desktop + portrait mobile layouts, checked in headless Chromium.
- [ ] Final art, animation and audio (current assets are code-authored placeholders).
- [ ] Localization.
- [ ] Test against a real Stake Engine staging RGS session. This has not been possible here: no session was available.

## Publishing files

Regenerate them; they are too large for git:

```
cd vendor/math-sdk && env/bin/python games/winterlights/run.py 1000000
```

This writes `games/winterlights/library/publish_files/`:
- `books_<mode>.jsonl.zst`
- `lookUpTable_<mode>_0.csv`
- `index.json`

It also writes `library/configs/config.json`, which holds the hashes. Upload the `publish_files` folder for the math and `frontend/dist` (built with `npm run build`) for the frontend.
