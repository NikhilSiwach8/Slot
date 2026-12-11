import './style.css';
import { DisplayAmount } from 'stake-engine';
import { Synth } from './audio/synth';
import { RoundController } from './game/roundController';
import type { BetModeName } from './game/types';
import { RgsBackend, type GameBackend } from './rgs/backend';
import { DemoBackend, type SampleFile } from './rgs/demoBackend';
import { SCENES, type SceneName } from './render/backgrounds';
import { GameView } from './render/view';
import { Hud, type FeConfig } from './ui/hud';

const MODE_COST: Record<BetModeName, number> = { base: 1, ante: 1.25, superante: 2 };

function pickBackend(): GameBackend {
  const q = new URLSearchParams(location.search);
  if (q.get('sessionID') && q.get('rgs_url')) return new RgsBackend(location.href);
  return new DemoBackend(async (mode) => {
    const r = await fetch(`./books/sample_${mode}.json`);
    if (!r.ok) throw new Error(`demo books for ${mode} are missing`);
    return (await r.json()) as SampleFile;
  }, undefined, Math.random, q.get('force'));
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
  let mode: BetModeName = 'base';
  let roundBet = 0;
  let autoplay = false;
  let hud: Hud | null = null;

  const money = (amount: number) =>
    DisplayAmount({ amount: Math.round(amount), currency } as Parameters<typeof DisplayAmount>[0]);
  const fmtCents = (cents: number) => money((cents / 100) * roundBet);

  const view = new GameView(synth, {
    onWin: (c) => hud?.setWin(c > 0 ? fmtCents(c) : '—'),
    onFreeSpins: (i) => hud?.setFreeSpins(i),
    onScene: (n) => hud?.setScene(SCENES[n as SceneName].title),
    fmt: fmtCents,
  });
  const controller = new RoundController(backend, view);

  setLoading('Lighting the lanterns…');
  const feConfig = (await fetch('./books/game_config.json')
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null)) as FeConfig | null;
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

  const refreshBet = () => hud!.setBet(money((betLevels[betIdx] ?? 0) * MODE_COST[mode]));

  const doSpin = async () => {
    synth.unlock();
    if (!controller.canSpin()) {
      view.skip();
      return;
    }
    roundBet = betLevels[betIdx];
    hud!.toast(null);
    const round = await controller.spin(roundBet, mode);
    const feature = round?.book.events.some((e) => e.type === 'featureTrigger');
    if (autoplay && round && !feature && controller.canSpin() && hud!.autoNext()) {
      setTimeout(() => void doSpin(), 250);
    } else if (autoplay) {
      autoplay = false;
      hud!.stopAuto();
    }
  };

  hud = new Hud(
    document.getElementById('hud')!,
    {
      spin: () => void doSpin(),
      betStep: (d) => {
        betIdx = Math.max(0, Math.min(betLevels.length - 1, betIdx + d));
        synth.play('click');
        refreshBet();
      },
      mode: (m) => {
        mode = m;
        hud!.setMode(m);
        view.setMode(m);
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
        void doSpin();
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
  hud.setScene(SCENES.base.title);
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
    if (auth.activeRound.mode in MODE_COST) mode = auth.activeRound.mode as BetModeName;
    hud.setMode(mode);
    view.setMode(mode);
    hud.toast('Resuming your unfinished round…');
  }
  await controller.resumeIfNeeded();
  if (auth.activeRound) hud.toast(null);
}

void main();
