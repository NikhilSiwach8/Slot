# Publishing SNOWGLOBE: The Keeper's Wish on Stake Engine

What to upload, how to check it first, and where each approval requirement is met.
The checklist follows the Stake Engine approval guidelines (math, RGS, frontend, Stake.US social mode, replay).

## 1. Build the upload files

### Math (ACP → Math upload)

The books are 2.4 GB, so they are not in git. They are fully reproducible: every simulation is seeded, and the run
rewrites the files byte for byte. From `vendor/math-sdk`:

```bash
env/bin/python games/snowglobe/run.py 1000000
```

Upload these five files from `math/snowglobe/library/publish_files/`:

| File | Size | Check |
|---|---|---|
| `index.json` | 364 B | 2 modes: `base` (cost 1), `bonus` (cost 100) |
| `books_base.jsonl.zst` | 597 MB | sha256 `8265660e…d307c8c235` |
| `books_bonus.jsonl.zst` | 1.80 GB | sha256 `11c70dde…172a755f9e271` |
| `lookUpTable_base_0.csv` | 20 MB | 1,000,000 rows |
| `lookUpTable_bonus_0.csv` | 23 MB | 1,000,000 rows |

Before uploading, confirm the hashes match the tracked records in `math/snowglobe/library/configs/books_*.verification.json`:

```bash
sha256sum math/snowglobe/library/publish_files/books_*.jsonl.zst
```

### Frontend (ACP → Front upload)

From `frontend/`, build, then upload the **contents** of `dist/`:

```bash
npm ci
npm run build
```

`dist/` is static files only (about 78 MB: art is lossless WebP at full resolution, symbols capped at 1024 px; clips are H.264 CRF 16). It has relative paths (`base: './'`), bundles the Fredoka font, makes no
external requests and has no CDN scripts.

`dist/books/` is the demo sample. It is only read when the page opens without `sessionID` and `rgs_url`, never on Stake.

## 2. Math numbers

From `math/snowglobe/library/reports/math_report.md`:

| | Base | Bonus (buy, 100x) | Rule |
|---|---|---|---|
| RTP | 96.20% | 96.20% | 90–98%, modes within 0.5% ✅ |
| Max win | 10,000x | 10,000x | reachable ✅ |
| Max win frequency | 1 in 4,213,524 | 1 in 55,081 | ≤ 1 in 20,000,000 ✅ |
| Win frequency | 1 in 3.47 | every round is the feature | base ≤ 1 in 20 ✅ |
| Free spins frequency | 1 in 210 | — | |

The SDK's RGS verification and risk checks both pass (6/6). Math tests, from `vendor/math-sdk`: `env/bin/python -m pytest games/snowglobe/tests`.

## 3. Replay event IDs for the approval request

Reviewers ask for one event ID per scenario and mode. These IDs exist in the published books with non-zero weight:

| Scenario | `base` | `bonus` |
|---|---|---|
| Loss | 0 (0x) | 2477 (0x) |
| Normal win | 12 (2.4x) | 1 (101.9x) |
| Big win | 493 (34.4x) | 36 (873x) |
| Win cap | 3065 (10,000x) | 3065 (10,000x) |
| Bonus trigger | 1 (3 scatters, 18.9x) | every bonus round |

Replay URL shape (the game handles it with no session):

```
…/index.html?replay=true&game=<game id>&version=<math version>&mode=base&event=3065&rgs_url=<rgs host>&currency=USD&amount=1000000
```

## 4. Approval checklist

### Pre-checks
- ✅ Stateless: every round is one book; nothing carries over between rounds.
- ✅ No jackpots, gamble or early cashout.
- ✅ Original IP and art; no Stake branding in the art. The title has no "Megaways" or "Xways".
- ✅ Authenticates on launch; SPIN and Buy send `/wallet/play`; `/wallet/end-round` settles; `/bet/event` stores progress for resumes.
- ✅ Uses the `rgs_url` query parameter (and `rgs_protocol` for local http).

### RGS
- ✅ Bet levels come from `authenticate` (`betLevels`, filtered to `minBet`..`maxBet`; the default is `defaultBetLevel`).
- ✅ Reload mid-round: the unfinished round resumes from its last `/bet/event` marker, keeps the player's bet, and settles once.
- ✅ Errors (`ERR_IPB`, `ERR_IS`, `ERR_GLE`, `ERR_LOC`, maintenance) show short player messages. Raw codes are never shown.

### Frontend
- ✅ Rules (≡ menu): pays for every symbol, ways, wild, tumbles, multiplier ladders, free spins trigger (3/4/5 → 10/12/15) and retrigger (+5), the Buy cost (100x), RTP and max win **per mode**, a control guide for every button, and the official disclaimer.
- ✅ Buy Free Spins asks for confirmation (100x the bet, more than 2x).
- ✅ Autoplay needs a rounds choice, then START (never one click).
- ✅ Sound on/off button (♪) and a separate Music switch.
- ✅ Space bar spins (unless `disabledSpacebar`). Jurisdiction flags hide Turbo, Autoplay, Buy and Fullscreen, and turn off slam-stop.
- ✅ Wins count up across tumbles to the final win; the final win stays on screen.
- ✅ Turbo keeps wins and banners readable. Turbo and slam-stop skip the long feature clip and show the short banner.
- ✅ Tested at every Stake viewport: desktop 1200×675, laptop 1024×576, popout L 800×450, popout S 400×225, mobile L/M/S. The board stays whole in the popouts. No console errors; requests go only to the game's own host.
- ✅ Other `lang` values (e.g. `ar`) fall back to English without breaking.
- ✅ Currencies use the official client's `DisplayAmount` (GC/SC have no `$`).

### Stake.US social mode (`social=true`)
- ✅ Every UI string has a social form (`frontend/src/ui/text.ts`). Examples: BET → PLAY, BUY → INSTANT, "Cost" → "Can be played for", Paytable → Win table.
- ✅ A rendered-page scan in social mode finds no restricted word in the HUD, rules, confirmation dialog, tooltips or aria labels.
- ✅ No text is baked into the button art. The painted banners say FREE SPINS, BIG WIN and MAX WIN, which are allowed.
- ✅ The default currency is SC when none is given.

### Replay (mandatory)
- ✅ `replay=true` reads `game`, `version`, `mode`, `event` and `rgs_url`, plus optional `amount`, `currency` and `social`.
- ✅ Only `GET {rgs_url}/bet/replay/{game}/{version}/{mode}/{event}`: no authenticate, balance, play or event calls.
- ✅ Spin, bet, balance, Buy, Autoplay and Turbo are hidden. A card shows the bet, cost multiplier and real cost, then **PLAY**.
- ✅ Full playback with sound, including the free spins clip. Then the card adds the result (multiplier and amount) and offers **PLAY AGAIN**.
- ✅ A missing round (404) or an incomplete link shows a message instead of breaking.

### Tests
- `frontend`: `npm test` covers the RGS flow, resume, settlement, book audits, replay fetching, social wording and the disclaimer (24 tests).
- Math: 19 pytest tests, the SDK verification and risk checks.

## 5. Left for you in the Stake Engine dashboard

These steps need your team account and can't be done from the repository:

1. **Create the game** and upload the math files, then the frontend `dist/`. Each new upload gets a new version number.
2. **Bet-level templates**: apply them in the ACP. Stake.US needs the `us_` template.
3. **Game tile**: compose it in the Tile Editor from the files in `docs/publish/`:
   - `tile_background.jpg`: a bright 1024×1024 scene with no text;
   - `tile_foreground.png`: Wren with a transparent background.
   Add the title in the editor. Upload the provider logo under Team Settings → Branding.
4. **Test in the dashboard's play modal** in normal and **social** mode, and with a few currencies (USD, JPY, XGC, XSC).
5. **Open the approval request** with the replay IDs from section 3.

The free spins clip sound and the game's synth are original, made in this repository. There are no third-party samples or music.
