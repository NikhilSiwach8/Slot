"""Procedural soundtrack for the SNOWGLOBE intro clips.

Writes a music stem and an effects stem for each clip, timed to the HyperFrames timelines:
  ../intro/assets/audio/{music,sfx}.wav   (10.0 s)
  ../bonus/assets/audio/{music,sfx}.wav   (5.5 s)

Same palette as the game's Web Audio synth (frontend/src/audio/synth.ts): inharmonic sine
bells, detuned saw pads and filtered-noise whooshes, plus sleigh bells, a music box and
impacts. Seeded, so every run writes identical files. Nothing is sampled or licensed.

Run: python3 video/sound/make_sound.py   (needs numpy)
"""

from pathlib import Path
import wave

import numpy as np

SR = 44100
HERE = Path(__file__).resolve().parent
rng = np.random.default_rng(1213)


def silence(seconds):
    return np.zeros((int(SR * seconds), 2))


def place(buf, sig, t, gain=1.0, pan=0.0):
    """Adds a mono or stereo signal into buf at time t (seconds), with equal-power pan."""
    if sig.ndim == 1:
        a = (pan + 1) * np.pi / 4
        sig = np.stack([sig * np.cos(a), sig * np.sin(a)], axis=1)
    i = int(t * SR)
    if i >= len(buf):
        return
    n = min(len(sig), len(buf) - i)
    buf[i : i + n] += sig[:n] * gain


def env_exp(n, decay_s, attack_s=0.004):
    t = np.arange(n) / SR
    e = np.exp(-t / max(decay_s, 1e-4))
    a = int(attack_s * SR)
    if a > 0:
        e[:a] *= np.linspace(0, 1, a)
    return e


# ------------------------------------------------------------------ voices
def bell(freq, dur=1.6, bright=1.0):
    """Glassy inharmonic bell (the game's partials: 1, 2.76, 5.4, 8.93)."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    out = np.zeros(n)
    for ratio, amp in ((1, 1), (2.76, 0.4 * bright), (5.4, 0.2 * bright), (8.93, 0.1 * bright)):
        if freq * ratio > SR / 2.2:
            continue
        out += amp * np.sin(2 * np.pi * freq * ratio * t) * env_exp(n, dur / ratio / 3.0, 0.003)
    return out


def musicbox(freq, dur=1.4):
    """Plucked music-box tine: bright attack, nearly pure decay."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    out = np.sin(2 * np.pi * freq * t) * env_exp(n, dur / 3.2, 0.002)
    out += 0.35 * np.sin(2 * np.pi * freq * 3.0 * t) * env_exp(n, 0.08, 0.001)
    out += 0.12 * np.sin(2 * np.pi * freq * 6.2 * t) * env_exp(n, 0.03, 0.001)
    return out


def mix(*sigs):
    """Sums mono signals of different lengths."""
    out = np.zeros(max(len(x) for x in sigs))
    for x in sigs:
        out[: len(x)] += x
    return out


def lowpass(x, cutoff):
    """One-pole low-pass; cutoff may be a scalar or a per-sample array."""
    c = np.broadcast_to(np.asarray(cutoff, dtype=float), x.shape)
    a = 1 - np.exp(-2 * np.pi * c / SR)
    y = np.empty_like(x)
    s = 0.0
    for i in range(len(x)):
        s += a[i] * (x[i] - s)
        y[i] = s
    return y


def bandpass(x, center, q=1.2):
    """State-variable band-pass with a per-sample centre frequency."""
    c = np.broadcast_to(np.asarray(center, dtype=float), x.shape)
    f = 2 * np.sin(np.pi * np.minimum(c, SR / 6) / SR)
    damp = 1 / q
    low = band = 0.0
    y = np.empty_like(x)
    for i in range(len(x)):
        high = x[i] - low - damp * band
        band += f[i] * high
        low += f[i] * band
        y[i] = band
    return y


def noise(seconds):
    return rng.uniform(-1, 1, int(seconds * SR))


def whoosh(dur, f0, f1, shape="swell"):
    n = int(dur * SR)
    centre = np.geomspace(f0, f1, n)
    x = bandpass(noise(dur), centre, 1.4)
    t = np.linspace(0, 1, n)
    if shape == "riser":
        e = t**2.2
    elif shape == "pass":
        e = np.sin(np.pi * t) ** 1.5
    else:
        e = np.minimum(t / 0.3, 1) * (1 - t) ** 0.8
    return x * e * 2.2


def thump(freq=70, dur=0.5, glide=0.5):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = freq * (1 + (1 / glide - 1) * np.exp(-t / 0.04)) if glide < 1 else np.full(n, freq)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * env_exp(n, dur / 4, 0.002)


def tap(dur=0.08, cutoff=900):
    """Soft knock on wood."""
    x = lowpass(noise(dur), cutoff) * env_exp(int(dur * SR), 0.015, 0.001) * 3
    return x + 0.6 * thump(180, dur, 0.7)


def tick(freq=3200, dur=0.03):
    n = int(dur * SR)
    t = np.arange(n) / SR
    return np.sign(np.sin(2 * np.pi * freq * t)) * env_exp(n, 0.006, 0.0005) * 0.5


def chirp(f0, f1, dur=0.07):
    n = int(dur * SR)
    f = np.linspace(f0, f1, n)
    ph = 2 * np.pi * np.cumsum(f) / SR
    trem = 0.75 + 0.25 * np.sin(2 * np.pi * 70 * np.arange(n) / SR)
    return np.sin(ph) * np.sin(np.pi * np.linspace(0, 1, n)) * trem


def sparkle(dur, density, lo=2500, hi=9000, decay=0.25, gain=0.12):
    """A cloud of tiny high bells (glitter, snow, glass)."""
    buf = silence(dur + 1.2)
    count = int(dur * density)
    for _ in range(count):
        t = rng.uniform(0, dur)
        f = float(np.exp(rng.uniform(np.log(lo), np.log(hi))))
        place(buf, bell(f, decay * rng.uniform(0.6, 1.4), 0.6), t, gain * rng.uniform(0.4, 1), rng.uniform(-0.8, 0.8))
    return buf


def sleigh(dur=0.18):
    """One shake of sleigh bells: a burst of tiny jingles over high noise."""
    buf = silence(dur + 0.3)
    for _ in range(9):
        f = rng.uniform(4800, 8800)
        place(buf, bell(f, rng.uniform(0.12, 0.25), 0.5), rng.uniform(0, dur * 0.5), 0.07, rng.uniform(-0.5, 0.5))
    hiss = bandpass(noise(dur), 7000, 0.8) * env_exp(int(dur * SR), dur / 3, 0.004) * 0.12
    place(buf, hiss, 0)
    return buf


def pad(freqs, dur, cutoff=900, attack=1.5, release=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = np.zeros(n)
    for f in freqs:
        for det in (-6, 6):
            ff = f * 2 ** (det / 1200)
            x += 2 * ((t * ff) % 1) - 1
    x /= len(freqs) * 2
    x = lowpass(x, cutoff)
    e = np.minimum(t / attack, 1) * np.minimum((dur - t) / release, 1)
    return x * np.clip(e, 0, 1)


def reverb(buf, seconds=1.8, wet=0.25):
    """Stereo convolution with decaying noise (a soft room / hall)."""
    n = int(seconds * SR)
    t = np.arange(n) / SR
    out = buf.copy()
    size = 1 << int(np.ceil(np.log2(len(buf) + n)))
    for ch in range(2):
        ir = rng.uniform(-1, 1, n) * np.exp(-t / (seconds / 5))
        ir = lowpass(ir, 6000)
        ir /= np.sqrt(np.sum(ir**2))
        wetsig = np.fft.irfft(np.fft.rfft(buf[:, ch], size) * np.fft.rfft(ir, size), size)[: len(buf)]
        out[:, ch] += wet * wetsig
    return out


def note(root, semis):
    return root * 2 ** (semis / 12)


def finish(buf, peak_db=-1.0, fade_out=0.35):
    n = int(fade_out * SR)
    buf[-n:] *= np.linspace(1, 0, n)[:, None] ** 2
    peak = np.max(np.abs(buf)) or 1
    return buf * (10 ** (peak_db / 20) / peak)


def write(path, buf):
    path.parent.mkdir(parents=True, exist_ok=True)
    pcm = (np.clip(buf, -1, 1) * 32767).astype("<i2")
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    print("wrote", path.relative_to(HERE.parent), f"{len(buf) / SR:.2f}s")


# ------------------------------------------------------------------ game intro (10 s)
def intro():
    L = 10.0
    D = 146.83  # D3, the game's "calm" root
    music = silence(L)
    sfx = silence(L)

    # Night pad under the window scene, opening up toward the wish.
    place(music, pad([D, note(D, 4), note(D, 7), note(D, 11)], 4.6, cutoff=700, attack=1.8, release=0.6), 0.0, 0.5)
    place(music, pad([note(D, -3), note(D, 4), note(D, 7), note(D, 12)], 1.4, cutoff=1400, attack=0.6, release=0.3), 4.1, 0.5)
    # Music-box melody (D major pentatonic), one note per beat at 96 bpm, quickening at the take.
    beat = 60 / 96
    melody = [(0.35, 9), (0.35 + beat, 14), (0.35 + 2 * beat, 12), (0.35 + 3 * beat, 16),
              (0.35 + 4 * beat, 14), (0.35 + 5 * beat, 9), (0.35 + 6 * beat, 7)]
    for t, s in melody:
        place(music, musicbox(note(D * 4, s - 12), 1.6), t, 0.32, 0.25)
    for i, s in enumerate([7, 9, 12, 14, 16, 19, 21, 24, 26, 28]):
        place(music, musicbox(note(D * 2, s), 1.2), 3.15 + i * 0.12, 0.2 + i * 0.015, -0.4 + i * 0.08)
    # Bright resolution for the reveal: hall chord, sleigh-bell rhythm, a falling melody.
    place(music, pad([note(D, 0), note(D, 4), note(D, 7), note(D, 12), note(D, 16)], 4.4, cutoff=1800, attack=0.4, release=1.6), 5.6, 0.55)
    for s in (-12, 0, 4, 7, 12, 16, 19):
        place(music, bell(note(D * 2, s), 3.2), 5.95, 0.16, rng.uniform(-0.4, 0.4))
    eighth = 60 / 120 / 2
    for k in range(int((9.2 - 5.95) / eighth)):
        place(music, sleigh(0.12 if k % 2 else 0.2), 5.95 + k * eighth, 0.55 if k % 2 == 0 else 0.35, 0.3)
    for i, s in enumerate([19, 16, 14, 12, 9, 7, 4]):
        place(music, musicbox(note(D * 2, s), 1.6), 7.75 + i * 0.25, 0.25, -0.2)
    for s in (0, 4, 7, 12):
        place(music, bell(note(D * 2, s), 3.0), 9.1, 0.12)
    music = reverb(music, 2.4, 0.35)

    # Robin: three hops (a clockwork tick on take-off, a tap on landing), then a chirp.
    for t in (0.6, 1.4, 2.2):
        place(sfx, tick(2600, 0.025), t, 0.5, -0.5)
        place(sfx, chirp(2600, 3400, 0.05), t + 0.02, 0.12, -0.5)
        place(sfx, tap(0.07, 1400), t + 0.42, 0.45, -0.45)
        place(sfx, tick(4200, 0.015), t + 0.42, 0.25, -0.45)
    place(sfx, chirp(2800, 4200, 0.06), 2.98, 0.35, -0.4)
    place(sfx, chirp(3200, 4600, 0.07), 3.08, 0.35, -0.4)
    # Wren walks in on the boards and lands with weight.
    for t, g in ((1.0, 0.35), (1.28, 0.42), (1.55, 0.5)):
        place(sfx, tap(0.12, 600) * 0.8 + thump(110, 0.12, 0.8) * 0.5, t, g, 0.45)
    place(sfx, mix(thump(85, 0.35, 0.6), tap(0.1, 500) * 0.5), 1.75, 0.6, 0.4)
    place(sfx, whoosh(0.5, 300, 1600, "pass"), 0.95, 0.18, 0.6)
    # The take: a quick lift, then the globe glows and bursts into golden snow.
    place(sfx, whoosh(0.3, 500, 2500, "pass"), 3.0, 0.25, 0.4)
    place(sfx, sparkle(1.3, 34, 2500, 9000, 0.35, 0.1), 3.2, 1.0)
    place(sfx, sparkle(0.6, 60, 3000, 10000, 0.3, 0.12), 3.35, 1.0)
    place(sfx, whoosh(0.85, 250, 9000, "riser"), 4.5, 0.45)
    place(sfx, sparkle(0.8, 40, 4000, 11000, 0.4, 0.07), 4.7, 1.0)
    # Reveal: the logo lands, the symbols pop, the max win shines.
    place(sfx, whoosh(0.45, 4000, 600, "pass"), 5.45, 0.3)
    place(sfx, thump(55, 1.0, 0.5), 5.95, 0.8)
    place(sfx, sparkle(0.5, 50, 3000, 9000, 0.5, 0.1), 5.95, 1.0)
    for k, i in enumerate([3, 2, 4, 1, 5, 0, 6]):
        t = 5.4 + 0.85 + k * 0.07 + 0.08
        place(sfx, chirp(380, 900, 0.06), t, 0.3, (i - 3) / 4)
        place(sfx, bell(note(D * 4, [0, 2, 4, 7, 9, 12, 14][k]), 0.5), t, 0.12, (i - 3) / 4)
    place(sfx, whoosh(0.3, 1000, 5000, "pass"), 6.85, 0.15)
    place(sfx, thump(70, 0.5, 0.6), 7.18, 0.45)
    place(sfx, sparkle(1.1, 46, 2500, 8000, 0.5, 0.11), 7.15, 1.0)
    place(sfx, bell(note(D * 4, 7), 2.2), 7.65, 0.12, 0.1)
    sfx = reverb(sfx, 1.4, 0.18)

    write(HERE.parent / "intro/assets/audio/music.wav", finish(music, -2.0))
    write(HERE.parent / "intro/assets/audio/sfx.wav", finish(sfx, -1.0))


# ------------------------------------------------------------------ free spins intro (5.5 s)
def bonus():
    L = 5.5
    E = 164.81  # E3, the game's "bright" root
    music = silence(L)
    sfx = silence(L)

    # Build: a tense pad and sleigh bells that speed up with the shaking globe.
    place(music, pad([E, note(E, 5), note(E, 7), note(E, 10)], 1.55, cutoff=900, attack=0.8, release=0.1), 0.0, 0.55)
    for t in (0.1, 0.45, 0.75, 0.98, 1.15, 1.27, 1.36, 1.42):
        place(music, sleigh(0.14), t, 0.45, -0.2)
    # Burst into an E major fanfare.
    place(music, pad([note(E, 0), note(E, 4), note(E, 7), note(E, 12), note(E, 16)], 4.0, cutoff=2200, attack=0.15, release=1.4), 1.48, 0.55)
    for s in (-12, 0, 4, 7, 12, 16):
        place(music, bell(note(E * 2, s), 3.0), 1.48, 0.15, rng.uniform(-0.5, 0.5))
    eighth = 60 / 132 / 2
    for k in range(int((5.0 - 1.6) / eighth)):
        place(music, sleigh(0.1 if k % 2 else 0.18), 1.6 + k * eighth, 0.5 if k % 2 == 0 else 0.3, 0.25)
    for i, s in enumerate([0, 4, 7, 12, 7, 12, 16, 19]):
        place(music, musicbox(note(E * 2, s), 1.2), 2.0 + i * eighth * 2, 0.26, -0.25)
    for s in (0, 4, 7, 12, 16, 19, 24):
        place(music, bell(note(E * 2, s), 2.6), 3.42, 0.13, rng.uniform(-0.5, 0.5))
    music = reverb(music, 2.0, 0.3)

    # The globe flies in, lands on the sill, then rattles harder and harder.
    place(sfx, whoosh(0.5, 300, 3000, "pass"), 0.08, 0.35)
    place(sfx, mix(tap(0.1, 900), bell(2600, 0.4) * 0.2), 0.56, 0.5)
    for i in range(8):
        t = 0.86 + i * 0.07
        place(sfx, sparkle(0.06, 120, 3000, 7000, 0.12, 0.1 + i * 0.02), t, 1.0, (-1) ** i * 0.3)
        place(sfx, tap(0.04, 1800), t, 0.15 + i * 0.03, (-1) ** i * 0.3)
    place(sfx, whoosh(0.6, 200, 6000, "riser"), 0.85, 0.4)
    # Burst and flash.
    place(sfx, thump(48, 1.2, 0.45), 1.45, 0.9)
    place(sfx, whoosh(0.7, 6000, 500, "swell"), 1.45, 0.5)
    place(sfx, sparkle(0.9, 80, 2500, 11000, 0.6, 0.12), 1.45, 1.0)
    # Banner lands; the spin count stamps in.
    place(sfx, whoosh(0.35, 800, 4000, "pass"), 1.55, 0.25)
    place(sfx, mix(thump(75, 0.4, 0.6), tap(0.08, 1200) * 0.6), 2.06, 0.7)
    place(sfx, bell(note(E * 4, 7), 1.0), 2.06, 0.18)
    # Wren pops up; the orb rolls in and climbs to 100x.
    place(sfx, whoosh(0.4, 400, 2500, "pass"), 2.2, 0.3, 0.6)
    place(sfx, thump(110, 0.2, 0.8), 2.68, 0.3, 0.6)
    place(sfx, whoosh(0.45, 600, 5000, "pass"), 2.45, 0.25)
    for i, t in enumerate([2.7, 2.86, 2.98, 3.08, 3.17, 3.25, 3.32]):
        place(sfx, tick(1800 + i * 260, 0.03), t, 0.35)
        place(sfx, bell(note(E * 4, [0, 2, 4, 7, 9, 12, 14][i]), 0.35), t, 0.12)
    place(sfx, thump(65, 0.6, 0.6), 3.4, 0.6)
    place(sfx, sparkle(0.9, 50, 3000, 10000, 0.5, 0.11), 3.4, 1.0)
    place(sfx, bell(note(E * 4, 12), 2.0), 3.4, 0.2)
    sfx = reverb(sfx, 1.4, 0.18)

    write(HERE.parent / "bonus/assets/audio/music.wav", finish(music, -2.0, 0.4))
    write(HERE.parent / "bonus/assets/audio/sfx.wav", finish(sfx, -1.0, 0.4))


if __name__ == "__main__":
    intro()
    bonus()
