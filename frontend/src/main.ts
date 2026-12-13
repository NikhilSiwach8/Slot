import '@fontsource-variable/fredoka';
import './style.css';
import { DisplayAmount, ParseAmount } from 'stake-engine';
import { Synth } from './audio/synth';
import { RoundController } from './game/roundController';
import type { BetModeName } from './game/types';
import { RgsBackend, type GameBackend } from './rgs/backend';
import { DemoBackend, type SampleFile } from './rgs/demoBackend';
import { loadGameFont } from './render/font';
import { GameView } from './render/view';
import { Hud, type FeConfig } from './ui/hud';

const MODE_COST: Record<BetModeName, number> = { base: 1, bonus: 100 };

function pickBackend(): GameBackend {
  const q = new URLSearchParams(location.search);
  if (q.get('sessionID') && q.get('rgs_url')) return new RgsBackend(location.href);
  return new DemoBackend(
    async (mode) => {
      const r = await fetch(`./books/sample_${mode}.json`);
      if (!r.ok) throw new Error(`demo books for ${mode} are missing`);
      return (await r.json()) as SampleFile;
    },
    undefined,
    Math.random,
    q.get('force'),
  );
}

function setLoading(text: string | null) {
  const el = document.getElementById('loading')!;
  el.hidden = text === null;
  if (text) el.querySelector('p')!.textContent = text;
}

async function main() {
  const synth = new Synth();
  const backend = pickBackend();
  let currency = 'USD';
  let betLevels: number[] = [];
  let betIdx = 0;
  let roundBet = 0;
  let autoplay = false;
  let hud: Hud | null = null;

  const money = (amount: number) => {
    const bal = { amount: Math.round(amount), currency } as Parameters<typeof DisplayAmount>[0];
    const plain = DisplayAmount(bal);
    // Whole-unit currencies (e.g. Gold Coins) would show a 0.10 win as "0"; give fractions two decimals.
    const fractional = ParseAmount(bal.amount) % 1 !== 0;
    return fractional && plain === DisplayAmount(bal, { decimals: 0 }) ? DisplayAmount(bal, { decimals: 2 }) : plain;
  };
  const fmtCents = (cents: number) => money((cents / 100) * roundBet);

  const view = new GameView(synth, {
    onWin: (c) => hud?.setWin(c > 0 ? fmtCents(c) : '—'),
    onFreeSpins: (i) => hud?.setFreeSpins(i),
    fmt: fmtCents,
  });
  const controller = new RoundController(backend, view);

  setLoading('Shaking the snow globe…');
  const feConfig = (await fetch('./books/game_config.json')
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null)) as FeConfig | null;
  await loadGameFont();
  await view.init(document.getElementById('game')!);

  setLoading('Connecting…');
  let auth;
  try {
    auth = await controller.authenticateOnly();
  } catch (e) {
    setLoading(`Could not connect: ${e instanceof Error ? e.message : String(e)}`);
    return;
  }
  setLoading(null);
  currency = auth.balance.currency;
  betLevels = auth.betLevels.filter((l) => l >= auth.minBet && l <= auth.maxBet);
  betIdx = Math.max(0, betLevels.indexOf(auth.defaultBetLevel));
  roundBet = betLevels[betIdx];

  const refreshBet = () => {
    hud!.setBetIndex(betIdx);
    hud!.setBuyCost(money((betLevels[betIdx] ?? 0) * MODE_COST.bonus));
  };

  const play = async (mode: BetModeName) => {
    synth.unlock();
    if (!controller.canSpin()) {
      view.skip();
      return;
    }
    roundBet = betLevels[betIdx];
    hud!.toast(null);
    const round = await controller.spin(roundBet, mode);
    // Autoplay stops on a feature, on an error, or when the chosen rounds are used up.
    const feature = round?.book.events.some((e) => e.type === 'freeSpinTrigger');
    if (autoplay && mode === 'base' && round && !feature && controller.canSpin() && hud!.autoNext()) {
      setTimeout(() => void play('base'), 250);
    } else if (autoplay) {
      autoplay = false;
      hud!.stopAuto();
    }
  };

  hud = new Hud(
    document.getElementById('hud')!,
    {
      spin: () => void play('base'),
      buy: () => void play('bonus'),
      bet: (i) => {
        betIdx = Math.max(0, Math.min(betLevels.length - 1, i));
        synth.play('click');
        refreshBet();
      },
      turbo: (on) => view.setTurbo(on),
      sound: (on) => {
        synth.unlock();
        synth.setMuted(!on);
      },
      music: (on) => {
        synth.unlock();
        synth.setMusic(on);
      },
      autoplay: () => {
        autoplay = true;
        void play('base');
      },
      stopAutoplay: () => (autoplay = false),
      skip: () => view.skip(),
      retrySettle: () => {
        hud!.toast(null);
        void controller.settle();
      },
    },
    auth.flags,
  );
  hud.renderRules(feConfig, (x) => `${x}x`);
  hud.setDemo(backend.kind === 'demo');
  hud.setBalance(money(auth.balance.amount));
  hud.setBetLevels(betLevels.map((l) => money(l)), betIdx);
  refreshBet();

  controller.on('balance', (b) => {
    currency = b.currency;
    hud!.setBalance(money(b.amount));
  });
  controller.on('error', (m) => hud!.toast(m, controller.state === 'settle-failed'));
  controller.on('state', (s) => {
    hud!.setBusy(s !== 'idle');
    if (s === 'settle-failed') hud!.toast('Could not complete the round. Your win is safe.', true);
  });
  controller.on('audit', (a) => {
    if (!a.ok) hud!.toast(`Display check failed: ${a.problems[0]}`);
  });

  if (auth.activeRound) {
    roundBet = auth.activeRound.amount || roundBet;
    hud.toast('Resuming your unfinished round…');
  }
  await controller.resumeIfNeeded();
  if (auth.activeRound) hud.toast(null);
}

void main();
