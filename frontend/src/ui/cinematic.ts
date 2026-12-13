/**
 * Full-screen video clips (the game intro and the free spins intro) played over the game.
 * Clips are silent, so they autoplay muted and inline on every browser. A clip that fails to
 * load or play resolves at once and the game carries on without it.
 */

const pool = new Map<string, HTMLVideoElement>();
let active: { finish: () => void } | null = null;

function element(src: string): HTMLVideoElement {
  let v = pool.get(src);
  if (!v) {
    v = document.createElement('video');
    v.src = src;
    v.muted = true;
    v.defaultMuted = true;
    v.playsInline = true;
    v.preload = 'auto';
    v.setAttribute('muted', '');
    v.setAttribute('playsinline', '');
    v.setAttribute('aria-hidden', 'true');
    pool.set(src, v);
  }
  return v;
}

/** Starts downloading a clip so it is ready when it is needed. */
export function preloadCinematic(src: string) {
  element(src).load();
}

export const cinematicUrl = (name: string) => `${import.meta.env.BASE_URL}video/${name}.mp4`;

export type CinematicOptions = {
  /** Label for the skip button. */
  skipLabel?: string;
  /** After the clip ends, hold its last frame with this button until it is pressed. */
  holdLabel?: string;
  /** Called on the user's press (skip or hold button), e.g. to unlock audio. */
  onPress?: () => void;
  /** Art shown (dimmed) around the clip where the screen is not 16:9, e.g. a portrait phone. */
  backdrop?: string;
};

/** Plays a clip over the game. Resolves when it ends, is skipped, or cannot play. */
export function playCinematic(src: string, opts: CinematicOptions = {}): Promise<void> {
  active?.finish();
  const video = element(src);
  const layer = document.createElement('div');
  layer.className = 'cinematic';
  layer.setAttribute('role', 'dialog');
  layer.setAttribute('aria-label', 'Intro video');
  if (opts.backdrop) {
    const url = new URL(opts.backdrop, document.baseURI).href;
    layer.style.backgroundImage = `linear-gradient(rgba(6, 16, 38, 0.62), rgba(6, 16, 38, 0.62)), url("${url}")`;
  }
  const skip = document.createElement('button');
  skip.type = 'button';
  skip.className = 'cinematic-skip';
  skip.textContent = opts.skipLabel ?? 'Skip';
  layer.append(video, skip);
  document.body.appendChild(layer);
  video.currentTime = 0;

  return new Promise((resolve) => {
    let done = false;
    const listeners = new AbortController();
    const on = { signal: listeners.signal };
    // Never let a stalled clip hold the game: give up a few seconds past its length.
    let guard = window.setTimeout(() => finish(), 20000);
    const finish = () => {
      if (done) return;
      done = true;
      window.clearTimeout(guard);
      listeners.abort();
      active = null;
      video.pause();
      layer.classList.add('out');
      window.setTimeout(() => {
        layer.remove();
        if (video.parentElement === layer) video.remove();
      }, 280);
      resolve();
    };
    const press = () => {
      opts.onPress?.();
      finish();
    };
    active = { finish };
    skip.addEventListener('click', press, on);
    video.addEventListener('error', finish, on);
    const armGuard = () => {
      window.clearTimeout(guard);
      guard = window.setTimeout(() => finish(), (video.duration + 6) * 1000);
    };
    if (Number.isFinite(video.duration)) armGuard();
    else video.addEventListener('loadedmetadata', armGuard, on);
    video.addEventListener(
      'ended',
      () => {
        if (!opts.holdLabel) return finish();
        skip.remove();
        const go = document.createElement('button');
        go.type = 'button';
        go.className = 'cinematic-go gold';
        go.textContent = opts.holdLabel;
        go.addEventListener('click', press, on);
        layer.appendChild(go);
        layer.addEventListener('click', (e) => (e.target === layer || e.target === video ? press() : undefined), on);
        window.clearTimeout(guard);
        go.focus();
      },
      on,
    );
    video.play().catch(() => finish());
  });
}

/** Ends the clip on screen, if any (e.g. the spin button was pressed to hurry the round). */
export function skipCinematic() {
  active?.finish();
}
