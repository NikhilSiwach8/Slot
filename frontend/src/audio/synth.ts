// Procedural score and sound effects with the Web Audio API: no audio files, nothing to
// license. Bells and glass use inharmonic sine partials; whooshes use filtered noise.
export type Sfx =
  | 'spin' | 'stop' | 'wildLand' | 'move' | 'frost' | 'eternal' | 'win' | 'bigWin' | 'scatter'
  | 'feature' | 'mystery' | 'door' | 'swell' | 'tick' | 'click' | 'star';

const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];

export class Synth {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private music!: GainNode;
  private sfxBus!: GainNode;
  private noise!: AudioBuffer;
  private padNodes: AudioNode[] = [];
  private melodyTimer: number | null = null;
  muted = false;
  musicOn = true;
  private mood: 'calm' | 'bright' | 'tense' | 'grand' = 'calm';

  /** Must be called from a user gesture (autoplay policies). */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const AC = (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext);
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.8;
    const comp = this.ctx.createDynamicsCompressor();
    this.master.connect(comp).connect(this.ctx.destination);
    this.music = this.ctx.createGain();
    this.music.gain.value = this.musicOn ? 0.32 : 0;
    this.music.connect(this.master);
    this.sfxBus = this.ctx.createGain();
    this.sfxBus.gain.value = 0.7;
    this.sfxBus.connect(this.master);
    const len = this.ctx.sampleRate * 2;
    this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.startPad();
  }

  setMuted(m: boolean) {
    this.muted = m;
    if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.8, this.ctx.currentTime, 0.05);
  }

  setMusic(on: boolean) {
    this.musicOn = on;
    if (this.ctx) this.music.gain.setTargetAtTime(on ? 0.32 : 0, this.ctx.currentTime, 0.3);
  }

  setMood(m: 'calm' | 'bright' | 'tense' | 'grand') {
    if (m === this.mood) return;
    this.mood = m;
    if (this.ctx) {
      this.stopPad();
      this.startPad();
    }
  }

  private root() {
    return { calm: 146.83, bright: 164.81, tense: 138.59, grand: 130.81 }[this.mood];
  }

  private startPad() {
    const ctx = this.ctx!;
    const root = this.root();
    const chord = this.mood === 'tense' ? [1, 1.1892, 1.4983, 2] : [1, 1.2599, 1.4983, 2];
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 900;
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.07;
    lfoGain.gain.value = 400;
    lfo.connect(lfoGain).connect(lp.frequency);
    lfo.start();
    const g = ctx.createGain();
    g.gain.value = 0;
    g.gain.linearRampToValueAtTime(0.16, ctx.currentTime + 3);
    lp.connect(g).connect(this.music);
    this.padNodes = [lfo, g];
    for (const r of chord) {
      for (const det of [-6, 6]) {
        const o = ctx.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = root * r;
        o.detune.value = det;
        o.connect(lp);
        o.start();
        this.padNodes.push(o);
      }
    }
    // Sparse celesta melody over the pad.
    const step = () => {
      if (!this.ctx) return;
      const n = PENTA[Math.floor(Math.random() * PENTA.length)];
      if (Math.random() < 0.7) this.bell(root * 4 * Math.pow(2, n / 12), 0.05, 2.4, this.music);
      this.melodyTimer = window.setTimeout(step, this.mood === 'grand' ? 380 : 620 + Math.random() * 500);
    };
    step();
  }

  private stopPad() {
    const ctx = this.ctx!;
    for (const n of this.padNodes) {
      if (n instanceof GainNode) n.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
      if (n instanceof OscillatorNode) n.stop(ctx.currentTime + 2);
    }
    this.padNodes = [];
    if (this.melodyTimer !== null) clearTimeout(this.melodyTimer);
  }

  private bell(freq: number, vol: number, dur: number, bus?: AudioNode, when = 0) {
    const ctx = this.ctx!;
    const t = ctx.currentTime + when;
    for (const [ratio, amp] of [[1, 1], [2.76, 0.4], [5.4, 0.2], [8.93, 0.1]] as const) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = freq * ratio;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol * amp, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur / ratio);
      o.connect(g).connect(bus ?? this.sfxBus);
      o.start(t);
      o.stop(t + dur);
    }
  }

  private whoosh(dur: number, from: number, to: number, vol: number, when = 0) {
    const ctx = this.ctx!;
    const t = ctx.currentTime + when;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 1.2;
    bp.frequency.setValueAtTime(from, t);
    bp.frequency.exponentialRampToValueAtTime(to, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + dur * 0.3);
    g.gain.linearRampToValueAtTime(0, t + dur);
    src.connect(bp).connect(g).connect(this.sfxBus);
    src.start(t);
    src.stop(t + dur);
  }

  private tone(freq: number, dur: number, vol: number, type: OscillatorType = 'sine', when = 0, glideTo?: number) {
    const ctx = this.ctx!;
    const t = ctx.currentTime + when;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.sfxBus);
    o.start(t);
    o.stop(t + dur);
  }

  play(s: Sfx, arg = 0) {
    if (!this.ctx || this.muted) return;
    const r = this.root() * 4;
    switch (s) {
      case 'spin': this.whoosh(0.5, 400, 2400, 0.25); break;
      case 'stop': this.tone(90, 0.12, 0.35, 'triangle'); this.bell(r * 2 * Math.pow(2, (arg % 6) / 12), 0.03, 0.4); break;
      case 'wildLand': [0, 4, 7, 12].forEach((n, i) => this.bell(r * Math.pow(2, n / 12), 0.12, 1.6, undefined, i * 0.06)); break;
      case 'move': this.whoosh(0.35, 1800, 500, 0.3); this.bell(r * 1.5, 0.05, 0.8); break;
      case 'frost': this.whoosh(0.25, 6000, 9000, 0.12); this.bell(r * 4, 0.04, 0.5); break;
      case 'eternal': this.whoosh(1.2, 200, 3000, 0.35); [0, 7, 12, 19, 24].forEach((n, i) => this.bell(r / 2 * Math.pow(2, n / 12), 0.12, 3, undefined, i * 0.12)); break;
      case 'win': [0, 4, 7].forEach((n, i) => this.bell(r * Math.pow(2, (n + arg) / 12), 0.09, 1.2, undefined, i * 0.07)); break;
      case 'bigWin': [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => this.bell(r / 2 * Math.pow(2, n / 12), 0.12, 2.6, undefined, i * 0.1)); this.whoosh(2, 200, 4000, 0.2); break;
      case 'scatter': this.bell(r * Math.pow(2, (arg * 3) / 12), 0.16, 2.2); break;
      case 'feature': this.whoosh(1.4, 150, 5000, 0.3); [0, 5, 7, 12].forEach((n, i) => this.bell(r / 2 * Math.pow(2, n / 12), 0.12, 2, undefined, 0.6 + i * 0.12)); break;
      case 'mystery': [0, 3, 6, 9, 12].forEach((n, i) => this.bell(r * Math.pow(2, n / 12), 0.08, 1.4, undefined, i * 0.09)); break;
      case 'door': this.tone(110, 0.6, 0.3, 'triangle', 0, 70); this.whoosh(0.6, 300, 1200, 0.25); break;
      case 'swell': this.whoosh(2.4, 80, 3000, 0.35); this.tone(55, 2.4, 0.2, 'sawtooth', 0, 110); break;
      case 'tick': this.tone(1800 + arg * 40, 0.04, 0.06, 'square'); break;
      case 'click': this.tone(900, 0.05, 0.08, 'triangle'); break;
      case 'star': [0, 7, 12, 19, 24, 31].forEach((n, i) => this.bell(r / 2 * Math.pow(2, n / 12), 0.14, 3.5, undefined, i * 0.15)); this.tone(41, 3, 0.25, 'sine'); break;
    }
  }
}
