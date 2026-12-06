/**
 * Glimt audio engine: every sound is synthesized live with the Web Audio API.
 * No audio files and no dependencies.
 *
 * Graph:
 *   sfx voices  ─► sfxIn ───────────────────────────────┐
 *               ├► sfxRev ─► revIn ─► HP ─► Convolver ──┤
 *               └► sfxDly ─► delay loop ─► out ─────────┤
 *   music       ─► musIn ─► musFilter ─► musDuck ─► musVol ─► master ─► compressor ─► destination
 *     bells     ─► musDlyIn ─► delay loop ─► musIn       └► musRev ─► revIn
 *
 * Music is a generative ambient score. A lookahead scheduler (setInterval 25 ms,
 * 120 ms ahead on ctx.currentTime) drives a 4-voice gliding pad, sparse FM bells
 * picked by a seeded random walk on a pentatonic scale, an intensity-driven arp,
 * a soft bass on chord roots, plus a high shimmer (crystal halls) or noise rumble
 * and lava bubbles (the deep). The gold mine adds a bouncy, lightly swung groove for
 * children: an oom-pah bass with chord stabs, little pickaxe clinks and a soft shaker.
 *
 * iOS: call unlock() from every pointerdown. It is idempotent and cheap once running.
 */

export type SfxName =
  | 'ui'
  | 'select'
  | 'assign'
  | 'deny'
  | 'spawn'
  | 'dig'
  | 'build'
  | 'buildEnd'
  | 'jump'
  | 'land'
  | 'float'
  | 'climb'
  | 'block'
  | 'splat'
  | 'burn'
  | 'saved'
  | 'portal'
  | 'win'
  | 'lose'
  | 'rewind'
  | 'star';

export interface SfxOpts {
  pitch?: number;
  pan?: number /* -1..1 */;
  vol?: number /* 0..1 multiplier */;
}

export interface AudioEngine {
  unlock(): void;
  readonly ready: boolean;
  sfx(name: SfxName, opts?: SfxOpts): void;
  startMusic(theme: number): void;
  stopMusic(fadeSeconds?: number): void;
  setIntensity(x: number): void;
  setRewinding(on: boolean): void;
  setPaused(on: boolean): void;
  setSpeed(mult: number): void;
  setMuted(on: boolean): void;
  setMusicVolume(v: number): void;
  setSfxVolume(v: number): void;
}

// ───────────────────────────── constants & helpers ─────────────────────────────

type ThemeId = 0 | 1 | 2 | 3;
type ACtor = new (options?: AudioContextOptions) => AudioContext;

const EPS = 0.0001; // "silence" target for exponential ramps (-80 dB)
const MASTER = 0.72; // offsets the compressor's automatic makeup gain
const MUSIC_LEVEL = 0.9;
const SFX_LEVEL = 1;
const LOOKAHEAD = 0.12; // seconds scheduled ahead
const TICK_MS = 25;
const SOFT_CAP = 16; // low-priority sfx are dropped above this many live voices
const MAX_VOICES = 24; // normal sfx cap
const HARD_CAP = 32; // even stingers stop here

const clamp = (x: number, lo: number, hi: number): number => (x < lo ? lo : x > hi ? hi : x);
const num = (x: unknown, dflt: number): number =>
  typeof x === 'number' && Number.isFinite(x) ? x : dflt;
const mtof = (m: number): number => 440 * Math.pow(2, (m - 69) / 12);
const PENT = [0, 2, 4, 7, 9];
/** Semitones of major-pentatonic step i (i >= 0), climbing across octaves. */
const pent = (i: number): number => PENT[i % 5] + 12 * Math.floor(i / 5);
const rnd = (a: number, b: number): number => a + Math.random() * (b - a);
const noop = (): void => {};
const smooth01 = (x: number): number => {
  const c = clamp(x, 0, 1);
  return c * c * (3 - 2 * c);
};

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Smoothly move a parameter that may be mid-automation (no clicks, no jumps). */
function glideTo(p: AudioParam, v: number, now: number, tau: number): void {
  p.cancelScheduledValues(now);
  p.setTargetAtTime(v, now, tau);
}

/** Attack (linear from 0) → optional hold → exponential decay to ~silence. Returns end time. */
function env(p: AudioParam, t: number, peak: number, a: number, h: number, d: number): number {
  const pk = Math.max(peak, EPS * 2);
  const at = Math.max(a, 0.0015);
  p.setValueAtTime(0, t);
  p.linearRampToValueAtTime(pk, t + at);
  if (h > 0) p.setValueAtTime(pk, t + at + h);
  const end = t + at + h + Math.max(d, 0.01);
  p.exponentialRampToValueAtTime(EPS, end);
  return end;
}

// ───────────────────────────── shared resources ─────────────────────────────

interface Kit {
  ctx: AudioContext;
  white: AudioBuffer;
  pink: AudioBuffer;
  panner: boolean;
  /** Rewind detune/wobble bus (cents) for music oscillators; null on legacy contexts. */
  detune: AudioNode | null;
}

function makeWhite(ctx: BaseAudioContext, seconds: number): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}

/** Pink-ish noise (Paul Kellet filter), crossfaded so it loops without a seam. */
function makePink(ctx: BaseAudioContext, seconds: number): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * seconds);
  const xf = Math.min(4096, len >> 2);
  const tmp = new Float32Array(len + xf);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < len + xf; i++) {
    const w = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + w * 0.0555179;
    b1 = 0.99332 * b1 + w * 0.0750759;
    b2 = 0.969 * b2 + w * 0.153852;
    b3 = 0.8665 * b3 + w * 0.3104856;
    b4 = 0.55 * b4 + w * 0.5329522;
    b5 = -0.7616 * b5 - w * 0.016898;
    tmp[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362;
    b6 = w * 0.115926;
  }
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let peak = 1e-6;
  for (let i = 0; i < len; i++) {
    let s = tmp[i];
    if (i < xf) {
      const a = i / xf;
      s = tmp[i] * Math.sqrt(a) + tmp[len + i] * Math.sqrt(1 - a);
    }
    d[i] = s;
    const m = s < 0 ? -s : s;
    if (m > peak) peak = m;
  }
  const k = 0.95 / peak;
  for (let i = 0; i < len; i++) d[i] *= k;
  return buf;
}

/** Stereo cave reverb: early reflections + diffuse tail that darkens as it decays. */
function makeImpulse(ctx: BaseAudioContext, seconds: number): AudioBuffer {
  const sr = ctx.sampleRate;
  const len = Math.max(2, Math.floor(sr * seconds));
  const buf = ctx.createBuffer(2, len, sr);
  const pre = Math.floor(sr * 0.012);
  const fade = sr * 0.008;
  const taps = [
    [0.019, 0.5, 0.027, 0.42],
    [0.037, 0.36, 0.044, 0.4],
    [0.061, 0.3, 0.071, 0.26],
    [0.089, 0.2, 0.097, 0.22],
  ];
  for (let c = 0; c < 2; c++) {
    const data = buf.getChannelData(c);
    const span = len - pre;
    let lp = 0;
    // Envelope and damping change slowly: evaluate them per 32-sample block (keeps init cheap).
    for (let b = pre; b < len; b += 32) {
      const x = (b - pre) / span;
      const e = Math.pow(1 - x, 2.7);
      const k = 0.7 - 0.55 * x; // one-pole damping: bright early, dark late
      const stop = Math.min(len, b + 32);
      for (let i = b; i < stop; i++) {
        lp += (Math.random() * 2 - 1 - lp) * k;
        const ramp = i - pre < fade ? (i - pre) / fade : 1;
        data[i] = lp * e * ramp;
      }
    }
    for (const tap of taps) {
      const at = pre + Math.floor(sr * tap[c * 2]);
      if (at < len) data[at] += (c ? -1 : 1) * tap[c * 2 + 1];
    }
  }
  return buf;
}

// ───────────────────────────── voices ─────────────────────────────

type Sends = ReadonlyArray<readonly [AudioNode, number]>;
const NO_SENDS: Sends = [];

/** A group of nodes for one sound event; tears itself down when its last source ends. */
class Voice {
  readonly kit: Kit;
  readonly out: GainNode;
  endBy = 0;
  private readonly nodes: AudioNode[] = [];
  private readonly links: Array<[AudioNode, AudioParam]> = [];
  private live = 0;
  private closed = false;
  private readonly onDone: () => void;

  constructor(kit: Kit, dest: AudioNode, gain: number, pan: number, sends: Sends, onDone: () => void) {
    this.kit = kit;
    this.onDone = onDone;
    const ctx = kit.ctx;
    this.out = this.node(ctx.createGain());
    this.out.gain.value = gain;
    let tail: AudioNode = this.out;
    if (pan !== 0 && kit.panner) {
      const p = this.node(ctx.createStereoPanner());
      p.pan.value = clamp(pan, -1, 1);
      tail.connect(p);
      tail = p;
    }
    tail.connect(dest);
    for (const [to, amt] of sends) {
      if (amt <= 0) continue;
      const s = this.node(ctx.createGain());
      s.gain.value = amt;
      tail.connect(s);
      s.connect(to);
    }
  }

  node<T extends AudioNode>(n: T): T {
    this.nodes.push(n);
    return n;
  }

  src<T extends AudioScheduledSourceNode>(s: T): T {
    this.nodes.push(s);
    this.live++;
    s.onended = () => {
      s.onended = null;
      this.live--;
      if (this.live <= 0) this.close();
    };
    return s;
  }

  run(s: AudioScheduledSourceNode, start: number, stop: number): void {
    s.start(start);
    s.stop(stop);
    if (stop > this.endBy) this.endBy = stop;
  }

  runBuf(s: AudioBufferSourceNode, start: number, stop: number, offset: number): void {
    s.start(start, offset);
    s.stop(stop);
    if (stop > this.endBy) this.endBy = stop;
  }

  link(from: AudioNode, param: AudioParam): void {
    from.connect(param);
    this.links.push([from, param]);
  }

  filter(type: BiquadFilterType, f: number, q = 0.7): BiquadFilterNode {
    const flt = this.node(this.kit.ctx.createBiquadFilter());
    flt.type = type;
    flt.frequency.value = f;
    flt.Q.value = q;
    flt.connect(this.out);
    return flt;
  }

  close(): void {
    if (this.closed) return;
    this.closed = true;
    for (const [from, p] of this.links) {
      try {
        from.disconnect(p);
      } catch {
        /* already gone */
      }
    }
    for (const n of this.nodes) {
      try {
        n.disconnect();
      } catch {
        /* already gone */
      }
    }
    this.links.length = 0;
    this.nodes.length = 0;
    this.onDone();
  }
}

interface ToneOpts {
  f: number;
  type?: OscillatorType;
  to?: number; // exponential glide target (Hz)
  glide?: number; // glide time (defaults to decay)
  detune?: number;
  a?: number;
  h?: number;
  d: number;
  p: number;
  dest?: AudioNode;
  link?: boolean; // connect to the rewind detune bus (music only)
}

function tone(v: Voice, t: number, o: ToneOpts): OscillatorNode {
  const ctx = v.kit.ctx;
  const osc = v.src(ctx.createOscillator());
  osc.type = o.type ?? 'sine';
  osc.frequency.setValueAtTime(o.f, t);
  if (o.to !== undefined) osc.frequency.exponentialRampToValueAtTime(o.to, t + (o.glide ?? o.d));
  if (o.detune) osc.detune.value = o.detune;
  if (o.link && v.kit.detune) v.link(v.kit.detune, osc.detune);
  const g = v.node(ctx.createGain());
  const end = env(g.gain, t, o.p, o.a ?? 0.003, o.h ?? 0, o.d);
  osc.connect(g);
  g.connect(o.dest ?? v.out);
  v.run(osc, t, end + 0.03);
  return osc;
}

interface NoiseOpts {
  pink?: boolean;
  filter: BiquadFilterType;
  f: number;
  to?: number;
  glide?: number;
  q?: number;
  a?: number;
  h?: number;
  d: number;
  p: number;
  dest?: AudioNode;
}

function noise(v: Voice, t: number, o: NoiseOpts): void {
  const ctx = v.kit.ctx;
  const buf = o.pink ? v.kit.pink : v.kit.white;
  const src = v.src(ctx.createBufferSource());
  src.buffer = buf;
  src.loop = true;
  const flt = v.node(ctx.createBiquadFilter());
  flt.type = o.filter;
  flt.Q.value = o.q ?? 0.7;
  flt.frequency.setValueAtTime(o.f, t);
  if (o.to !== undefined) flt.frequency.exponentialRampToValueAtTime(o.to, t + (o.glide ?? o.d));
  const g = v.node(ctx.createGain());
  const end = env(g.gain, t, o.p, o.a ?? 0.002, o.h ?? 0, o.d);
  src.connect(flt);
  flt.connect(g);
  g.connect(o.dest ?? v.out);
  v.runBuf(src, t, end + 0.03, Math.random() * Math.max(0, buf.duration - 0.6));
}

interface FmOpts {
  f: number;
  ratio: number;
  index: number;
  md: number; // modulation-index decay time (brightness → mellow)
  a?: number;
  d: number;
  p: number;
  detune?: number;
  dest?: AudioNode;
  link?: boolean;
}

/** Two-operator FM bell/pluck. */
function fm(v: Voice, t: number, o: FmOpts): void {
  const ctx = v.kit.ctx;
  const car = v.src(ctx.createOscillator());
  const mod = v.src(ctx.createOscillator());
  car.frequency.value = o.f;
  mod.frequency.value = o.f * o.ratio;
  if (o.detune) {
    car.detune.value = o.detune;
    mod.detune.value = o.detune;
  }
  if (o.link && v.kit.detune) {
    v.link(v.kit.detune, car.detune);
    v.link(v.kit.detune, mod.detune);
  }
  const mg = v.node(ctx.createGain());
  const dev = o.f * o.ratio * o.index;
  mg.gain.setValueAtTime(dev, t);
  mg.gain.exponentialRampToValueAtTime(dev * 0.06 + 0.01, t + o.md);
  const g = v.node(ctx.createGain());
  const end = env(g.gain, t, o.p, o.a ?? 0.002, 0, o.d);
  mod.connect(mg);
  mg.connect(car.frequency);
  car.connect(g);
  g.connect(o.dest ?? v.out);
  v.run(car, t, end + 0.03);
  v.run(mod, t, end + 0.03);
}

// ───────────────────────────── sfx table ─────────────────────────────

interface SfxRule {
  lvl: number; // voice gain (≈ peak)
  rev: number; // reverb send
  dly: number; // delay send
  gap: number; // min seconds between triggers
  queue: number; // >0: defer (instead of drop) up to this far ahead → bursts become arpeggios
  prio: 0 | 1 | 2; // 0 low (dropped first), 2 stinger
}

const SFX: Record<SfxName, SfxRule> = {
  ui: { lvl: 0.13, rev: 0.05, dly: 0, gap: 0.035, queue: 0, prio: 1 },
  select: { lvl: 0.15, rev: 0.15, dly: 0, gap: 0.035, queue: 0, prio: 1 },
  assign: { lvl: 0.2, rev: 0.28, dly: 0.16, gap: 0.05, queue: 0.15, prio: 1 },
  deny: { lvl: 0.2, rev: 0.05, dly: 0, gap: 0.09, queue: 0, prio: 1 },
  spawn: { lvl: 0.12, rev: 0.16, dly: 0, gap: 0.05, queue: 0, prio: 0 },
  dig: { lvl: 0.11, rev: 0.04, dly: 0, gap: 0.045, queue: 0, prio: 0 },
  build: { lvl: 0.18, rev: 0.12, dly: 0.05, gap: 0.04, queue: 0.2, prio: 1 },
  buildEnd: { lvl: 0.16, rev: 0.14, dly: 0, gap: 0.2, queue: 0, prio: 1 },
  jump: { lvl: 0.13, rev: 0.08, dly: 0, gap: 0.05, queue: 0, prio: 0 },
  land: { lvl: 0.07, rev: 0.02, dly: 0, gap: 0.06, queue: 0, prio: 0 },
  float: { lvl: 0.11, rev: 0.3, dly: 0.1, gap: 0.08, queue: 0, prio: 0 },
  climb: { lvl: 0.035, rev: 0, dly: 0, gap: 0.07, queue: 0, prio: 0 },
  block: { lvl: 0.22, rev: 0.1, dly: 0, gap: 0.08, queue: 0, prio: 1 },
  splat: { lvl: 0.15, rev: 0.22, dly: 0.08, gap: 0.06, queue: 0.25, prio: 1 },
  burn: { lvl: 0.13, rev: 0.15, dly: 0, gap: 0.08, queue: 0, prio: 1 },
  saved: { lvl: 0.17, rev: 0.3, dly: 0.14, gap: 0.065, queue: 0.4, prio: 1 },
  portal: { lvl: 0.12, rev: 0.5, dly: 0.2, gap: 0.5, queue: 0, prio: 2 },
  win: { lvl: 0.3, rev: 0.42, dly: 0.18, gap: 1.5, queue: 0, prio: 2 },
  lose: { lvl: 0.2, rev: 0.4, dly: 0.1, gap: 1.5, queue: 0, prio: 2 },
  rewind: { lvl: 0.17, rev: 0.18, dly: 0, gap: 0.25, queue: 0, prio: 1 },
  star: { lvl: 0.2, rev: 0.38, dly: 0.22, gap: 0.12, queue: 0.6, prio: 2 },
};

// ───────────────────────────── music themes ─────────────────────────────

interface ChordDef {
  pad: [number, number, number, number]; // MIDI notes for the 4 pad voices
  bass: number;
  beats: number;
}

interface ThemeDef {
  key: number; // major-pentatonic root for tonal sfx (MIDI)
  bpm: number;
  chords: ChordDef[];
  scale: number[]; // bell pool (MIDI)
  padTypes: [OscillatorType, OscillatorType];
  padRatioB: number;
  padDetune: number;
  padLevel: number;
  cut: [number, number]; // pad lowpass at intensity 0 / 1
  padQ: number;
  lfoRate: number;
  bell: { ratio: number; index: number; md: number; d: number; p: number };
  bellP: [number, number]; // note probability per eighth at intensity 0 / 1
  arpEvery: [number, number]; // eighths between arp notes (mid / high intensity)
  arpLevel: number;
  bassLevel: number;
  delayBeats: number;
  shimmer: boolean;
  rumble: boolean;
  /** Bouncy groove (the gold mine): oom-pah bass + chord stabs, pickaxe clinks, shaker, swing. */
  bounce?: { bass: number; stab: number; clink: number; shaker: number; swing: number };
}

const THEMES: Record<ThemeId, ThemeDef> = {
  // Cave: D major, calm, warm saw pad.
  0: {
    key: 62,
    bpm: 72,
    chords: [
      { pad: [57, 62, 64, 66], bass: 38, beats: 8 }, // D add9
      { pad: [57, 59, 62, 66], bass: 47, beats: 8 }, // Bm7
      { pad: [55, 59, 62, 66], bass: 43, beats: 8 }, // Gmaj7
      { pad: [55, 59, 62, 64], bass: 40, beats: 6 }, // Em7
      { pad: [57, 59, 62, 64], bass: 45, beats: 6 }, // A9sus4
    ],
    scale: [69, 71, 74, 76, 78, 81, 83, 86, 88],
    padTypes: ['sawtooth', 'sawtooth'],
    padRatioB: 1,
    padDetune: 7,
    padLevel: 0.05,
    cut: [620, 1500],
    padQ: 0.8,
    lfoRate: 0.07,
    bell: { ratio: 2, index: 1.1, md: 0.18, d: 1.7, p: 0.09 },
    bellP: [0.11, 0.36],
    arpEvery: [2, 1],
    arpLevel: 0.04,
    bassLevel: 0.13,
    delayBeats: 0.75,
    shimmer: false,
    rumble: false,
  },
  // Crystal halls: E major, glassy triangle+octave-sine pad, brighter, shimmer.
  1: {
    key: 64,
    bpm: 80,
    chords: [
      { pad: [59, 64, 66, 68], bass: 40, beats: 8 }, // E add9
      { pad: [59, 61, 64, 68], bass: 49, beats: 8 }, // C#m7
      { pad: [59, 61, 64, 68], bass: 45, beats: 8 }, // Amaj9
      { pad: [59, 64, 66, 71], bass: 47, beats: 6 }, // Bsus4
      { pad: [59, 63, 66, 68], bass: 47, beats: 6 }, // B6
    ],
    scale: [71, 73, 76, 78, 80, 83, 85, 88, 90, 92],
    padTypes: ['triangle', 'sine'],
    padRatioB: 2,
    padDetune: 5,
    padLevel: 0.075,
    cut: [1800, 4200],
    padQ: 1.2,
    lfoRate: 0.09,
    bell: { ratio: 3.5, index: 0.7, md: 0.25, d: 2.2, p: 0.075 },
    bellP: [0.15, 0.4],
    arpEvery: [2, 1],
    arpLevel: 0.035,
    bassLevel: 0.11,
    delayBeats: 0.75,
    shimmer: true,
    rumble: false,
  },
  // The deep: D minor (sfx in relative F major), dark warm pad, slow, rumble.
  2: {
    key: 65,
    bpm: 56,
    chords: [
      { pad: [53, 57, 60, 64], bass: 38, beats: 6 }, // Dm9
      { pad: [53, 57, 58, 62], bass: 46, beats: 6 }, // Bbmaj7
      { pad: [53, 57, 60, 64], bass: 41, beats: 6 }, // Fmaj7
      { pad: [55, 57, 60, 64], bass: 45, beats: 6 }, // Am7
    ],
    scale: [62, 65, 67, 69, 72, 74, 77, 79, 81],
    padTypes: ['sawtooth', 'sawtooth'],
    padRatioB: 1,
    padDetune: 10,
    padLevel: 0.055,
    cut: [360, 900],
    padQ: 1.5,
    lfoRate: 0.045,
    bell: { ratio: 1, index: 1.3, md: 0.14, d: 2.0, p: 0.09 },
    bellP: [0.08, 0.26],
    arpEvery: [4, 2],
    arpLevel: 0.04,
    bassLevel: 0.15,
    delayBeats: 0.75,
    shimmer: false,
    rumble: true,
  },
  // The gold mine: C major, bright and bouncy for children. Short marimba-like bells over a light pad,
  // an oom-pah bass (root and fifth on 1 and 3, chord stabs on 2 and 4) and pickaxe clinks on the off-beats.
  3: {
    key: 60,
    bpm: 100,
    chords: [
      { pad: [55, 60, 64, 67], bass: 48, beats: 4 }, // C
      { pad: [57, 60, 64, 69], bass: 45, beats: 4 }, // Am
      { pad: [57, 60, 65, 69], bass: 41, beats: 4 }, // F
      { pad: [55, 59, 62, 67], bass: 43, beats: 4 }, // G
      { pad: [55, 60, 64, 67], bass: 48, beats: 4 }, // C
      { pad: [55, 59, 64, 67], bass: 40, beats: 4 }, // Em
      { pad: [57, 60, 65, 69], bass: 41, beats: 4 }, // F
      { pad: [55, 60, 62, 67], bass: 43, beats: 4 }, // Gsus4
    ],
    scale: [67, 69, 72, 74, 76, 79, 81, 84, 86],
    padTypes: ['triangle', 'sine'],
    padRatioB: 2,
    padDetune: 4,
    padLevel: 0.055,
    cut: [1300, 2800],
    padQ: 0.7,
    lfoRate: 0.11,
    bell: { ratio: 4, index: 0.55, md: 0.06, d: 0.55, p: 0.14 },
    bellP: [0.3, 0.55],
    arpEvery: [2, 1],
    arpLevel: 0.028,
    bassLevel: 0.07,
    delayBeats: 0.75,
    shimmer: false,
    rumble: false,
    bounce: { bass: 0.15, stab: 0.035, clink: 0.04, shaker: 0.03, swing: 0.16 },
  },
};

const PAD_PANS = [-0.55, 0.2, -0.2, 0.55];
const ARP = [0, 1, 2, 3, 2, 1];

const PERMS4: number[][] = (() => {
  const out: number[][] = [];
  const rec = (acc: number[], rest: number[]): void => {
    if (rest.length === 0) {
      out.push(acc);
      return;
    }
    for (let i = 0; i < rest.length; i++) rec([...acc, rest[i]], rest.filter((_, j) => j !== i));
  };
  rec([], [0, 1, 2, 3]);
  return out;
})();

/** Assign target notes to voices with minimal total movement. */
function voiceLead(cur: number[], target: readonly number[]): number[] {
  let best = PERMS4[0];
  let bestCost = Infinity;
  for (const p of PERMS4) {
    let c = 0;
    for (let i = 0; i < 4; i++) c += Math.abs(cur[i] - target[p[i]]);
    if (c < bestCost) {
      bestCost = c;
      best = p;
    }
  }
  return best.map((j) => target[j]);
}

interface Host {
  kit: Kit;
  musIn: AudioNode;
  dlyIn: AudioNode;
  x(): number; // smoothed intensity
  bright(): number; // fast-forward brightness factor
}

interface PadVoice {
  a: OscillatorNode;
  b: OscillatorNode;
  g: GainNode;
  note: number;
}

/** One running instance of a theme (two exist briefly during a crossfade). */
class Theme {
  readonly id: ThemeId;
  private readonly host: Host;
  private readonly def: ThemeDef;
  private readonly nodes: AudioNode[] = [];
  private readonly srcs: AudioScheduledSourceNode[] = [];
  private readonly links: Array<[AudioNode, AudioParam]> = [];
  private readonly pad: PadVoice[] = [];
  private readonly out: GainNode; // pad, bass, rumble
  private readonly bellOut: GainNode; // bells, arp, shimmer (+ delay send)
  private readonly padFilter: BiquadFilterNode;
  private readonly rng: () => number;
  private readonly stepDur: number;
  private nextTime: number;
  private chordIdx = 0;
  private inChord = 0;
  private count = 0;
  private bellIdx: number;
  private h1 = -1;
  private h2 = -1;
  private rest = 2;
  private phrase = 0;
  private phraseLen = 4;
  private arpI = 0;
  private lastCut: number;
  private stopped = false;
  private disposed = false;

  constructor(host: Host, id: ThemeId, t0: number, fadeIn: number, seed: number) {
    this.host = host;
    this.id = id;
    const d = (this.def = THEMES[id]);
    const kit = host.kit;
    const ctx = kit.ctx;
    this.rng = mulberry32(seed);
    this.stepDur = 30 / d.bpm; // eighth note
    this.nextTime = t0 + 0.05;
    this.bellIdx = Math.floor(d.scale.length / 2);

    this.out = this.keep(ctx.createGain());
    this.bellOut = this.keep(ctx.createGain());
    for (const gn of [this.out, this.bellOut]) {
      gn.gain.value = 0;
      gn.gain.setValueAtTime(0, t0);
      gn.gain.setTargetAtTime(1, t0, Math.max(0.05, fadeIn / 3));
      gn.connect(host.musIn);
    }
    this.bellOut.connect(host.dlyIn);

    // Pad: 4 voices × 2 detuned oscillators → shared lowpass with a slow LFO.
    this.padFilter = this.keep(ctx.createBiquadFilter());
    this.padFilter.type = 'lowpass';
    this.padFilter.Q.value = d.padQ;
    this.padFilter.frequency.value = d.cut[0];
    this.lastCut = d.cut[0];
    this.padFilter.connect(this.out);
    const lfo = ctx.createOscillator();
    lfo.frequency.value = d.lfoRate;
    const lfoG = this.keep(ctx.createGain());
    lfoG.gain.value = d.cut[0] * 0.3;
    lfo.connect(lfoG);
    lfoG.connect(this.padFilter.frequency);

    const notes = d.chords[0].pad;
    const padSrcs: OscillatorNode[] = [];
    for (let i = 0; i < 4; i++) {
      const g = this.keep(ctx.createGain());
      g.gain.value = d.padLevel;
      let tail: AudioNode = g;
      if (kit.panner) {
        const p = this.keep(ctx.createStereoPanner());
        p.pan.value = PAD_PANS[i];
        g.connect(p);
        tail = p;
      }
      tail.connect(this.padFilter);
      const f = mtof(notes[i]);
      const a = ctx.createOscillator();
      a.type = d.padTypes[0];
      a.frequency.value = f;
      a.detune.value = -d.padDetune;
      const b = ctx.createOscillator();
      b.type = d.padTypes[1];
      b.frequency.value = f * d.padRatioB;
      b.detune.value = d.padDetune;
      a.connect(g);
      b.connect(g);
      if (kit.detune) {
        this.link(kit.detune, a.detune);
        this.link(kit.detune, b.detune);
      }
      this.pad.push({ a, b, g, note: notes[i] });
      padSrcs.push(a, b);
    }
    // Start pad oscillators with small offsets so detuned pairs don't start phase-locked.
    padSrcs.forEach((o, i) => this.start(o, t0 + i * 0.006 + this.rng() * 0.012));
    this.start(lfo, t0);

    if (d.rumble) {
      const src = ctx.createBufferSource();
      src.buffer = kit.pink;
      src.loop = true;
      const lp = this.keep(ctx.createBiquadFilter());
      lp.type = 'lowpass';
      lp.frequency.value = 190;
      lp.Q.value = 2.2;
      const rg = this.keep(ctx.createGain());
      rg.gain.value = 0.42;
      const l2 = ctx.createOscillator();
      l2.frequency.value = 0.043;
      const l2g = this.keep(ctx.createGain());
      l2g.gain.value = 70;
      const l3 = ctx.createOscillator();
      l3.frequency.value = 0.027;
      const l3g = this.keep(ctx.createGain());
      l3g.gain.value = 0.16;
      l2.connect(l2g);
      l2g.connect(lp.frequency);
      l3.connect(l3g);
      l3g.connect(rg.gain);
      src.connect(lp);
      lp.connect(rg);
      rg.connect(this.out);
      this.srcs.push(src);
      src.start(t0, this.rng() * Math.max(0, kit.pink.duration - 0.5));
      this.start(l2, t0);
      this.start(l3, t0);
    }
  }

  private keep<T extends AudioNode>(n: T): T {
    this.nodes.push(n);
    return n;
  }

  private start(s: AudioScheduledSourceNode, t: number): void {
    this.srcs.push(s);
    s.start(t);
  }

  private link(from: AudioNode, p: AudioParam): void {
    from.connect(p);
    this.links.push([from, p]);
  }

  /** Follow intensity / fast-forward with the pad brightness. */
  update(now: number): void {
    if (this.stopped) return;
    const d = this.def;
    const target = (d.cut[0] + (d.cut[1] - d.cut[0]) * this.host.x()) * this.host.bright();
    if (Math.abs(target - this.lastCut) > target * 0.02) {
      glideTo(this.padFilter.frequency, target, now, 0.8);
      this.lastCut = target;
    }
  }

  schedule(now: number, until: number): void {
    if (this.stopped) return;
    if (this.nextTime < now - 0.2) this.nextTime = now + 0.02; // fell behind (tab throttled): skip, don't burst
    while (this.nextTime < until) {
      this.step(this.nextTime);
      this.nextTime += this.stepDur;
    }
  }

  private step(t: number): void {
    const d = this.def;
    const ch = d.chords[this.chordIdx];
    const x = this.host.x();
    const rng = this.rng;
    if (this.inChord === 0) this.onChord(t, ch, this.count === 0);
    const pos = this.inChord % 8;
    const bo = d.bounce;
    const tt = bo && pos & 1 ? t + this.stepDur * bo.swing : t; // swung off-beats (bouncy themes only)

    // Sparse bells: random walk on the pentatonic pool, phrased with rests.
    let p = d.bellP[0] + (d.bellP[1] - d.bellP[0]) * x;
    if (pos === 0) p *= 1.7;
    else if (pos === 4) p *= 1.2;
    else if (pos & 1) p *= 0.55;
    if (this.rest > 0) {
      this.rest--;
    } else if (rng() < p) {
      const strong = pos === 0 || pos === 4;
      const m = this.pickBell(ch, strong);
      const vel = (strong ? 0.85 : 0.6) + rng() * 0.3;
      this.bell(tt + rng() * 0.012, m, vel, (rng() - 0.5) * 0.9);
      if (++this.phrase >= this.phraseLen) {
        this.phrase = 0;
        this.phraseLen = 3 + Math.floor(rng() * 4);
        this.rest = 2 + Math.floor(rng() * (7 - 4 * x));
      }
    }

    // Arp pulse fades in with intensity.
    const arp = smooth01((x - 0.35) / 0.5);
    if (arp > 0.02) {
      const every = x > 0.72 ? d.arpEvery[1] : d.arpEvery[0];
      if (this.count % every === 0) {
        const tones = [...ch.pad].sort((a, b) => a - b);
        const m = tones[ARP[this.arpI++ % ARP.length]] + 12;
        this.pluck(tt, m, arp * (pos === 0 ? 1 : 0.75));
      }
    }

    // Crystal halls: high glassy glints.
    if (d.shimmer && this.count % 4 === 2 && rng() < 0.3 + 0.4 * x) {
      const m = ch.pad[Math.floor(rng() * 4)] + 24;
      const v = new Voice(this.host.kit, this.bellOut, 1, (rng() - 0.5) * 1.2, NO_SENDS, noop);
      const f = mtof(m);
      tone(v, t, { f, detune: -6, a: 0.7, d: 2.2, p: 0.02, link: true });
      tone(v, t + 0.05, { f, detune: 6, a: 0.7, d: 2.2, p: 0.02, link: true });
    }

    // The gold mine: oom-pah on the beats, pickaxe clinks and a shaker on the eighths.
    if (bo) {
      const beat = pos >> 1;
      if (!(pos & 1)) {
        if (beat === 0) this.thump(t, ch.bass, bo.bass);
        else if (beat === 2) this.thump(t, ch.bass + 7, bo.bass * 0.8);
        else this.stab(t, ch, bo.stab * (0.75 + 0.25 * rng()));
      }
      if (pos & 1 && rng() < 0.22 + 0.3 * x) {
        // tink (sometimes tink-tink) on a chord tone, from a miner somewhere left or right
        const m = ch.pad[1 + Math.floor(rng() * 3)] + 24;
        const pan = (rng() - 0.5) * 1.4;
        this.clink(tt, m, bo.clink, pan);
        if (rng() < 0.3) this.clink(tt + this.stepDur * 0.5, m, bo.clink * 0.7, pan);
      }
      const v = new Voice(this.host.kit, this.out, 1, 0, NO_SENDS, noop);
      noise(v, tt, { filter: 'highpass', f: 7000, q: 0.8, a: 0.004, d: 0.045, p: bo.shaker * (pos & 1 ? 1 : 0.55) * (0.45 + 0.55 * x) });
    }

    // The deep: occasional lava bubble.
    if (d.rumble && this.count % 2 === 0 && rng() < 0.05 + 0.08 * x) {
      const v = new Voice(this.host.kit, this.out, 1, (rng() - 0.5) * 0.8, NO_SENDS, noop);
      const f0 = 95 + rng() * 45;
      tone(v, t, { f: f0, to: f0 * 2.3, glide: 0.09, a: 0.006, d: 0.12, p: 0.07 });
    }

    this.count++;
    if (++this.inChord >= ch.beats * 2) {
      this.inChord = 0;
      this.chordIdx = (this.chordIdx + 1) % d.chords.length;
    }
  }

  private onChord(t: number, ch: ChordDef, first: boolean): void {
    const d = this.def;
    if (!first) {
      const target = voiceLead(
        this.pad.map((v) => v.note),
        ch.pad,
      );
      this.pad.forEach((v, i) => {
        const n = target[i];
        const lvl = d.padLevel * (0.78 + 0.22 * this.rng());
        const tc = t + i * 0.09 + this.rng() * 0.12;
        if (n !== v.note) {
          // Soft "breath" around the glide masks the portamento.
          v.g.gain.setTargetAtTime(lvl * 0.5, tc, 0.1);
          const f = mtof(n);
          v.a.frequency.setTargetAtTime(f, tc + 0.12, 0.07);
          v.b.frequency.setTargetAtTime(f * d.padRatioB, tc + 0.12, 0.07);
          v.note = n;
        }
        v.g.gain.setTargetAtTime(lvl, tc + 0.35, 0.45);
      });
    }
    // Bass on the chord root.
    const kit = this.host.kit;
    const dur = (ch.beats * 60) / d.bpm;
    const v = new Voice(kit, this.out, 1, 0, NO_SENDS, noop);
    const f = mtof(ch.bass);
    const parts: Array<[number, number]> = [
      [1, 1],
      [2, 0.4],
    ];
    for (const [mult, amp] of parts) {
      const o = v.src(kit.ctx.createOscillator());
      o.frequency.value = f * mult;
      if (kit.detune) v.link(kit.detune, o.detune);
      const g = v.node(kit.ctx.createGain());
      const pk = d.bassLevel * amp;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(pk, t + 0.35);
      g.gain.setTargetAtTime(pk * 0.55, t + 0.35, dur * 0.4);
      g.gain.setTargetAtTime(0, t + dur - 0.1, 0.4);
      o.connect(g);
      g.connect(v.out);
      v.run(o, t, t + dur + 2.2);
    }
  }

  private pickBell(ch: ChordDef, strong: boolean): number {
    const sc = this.def.scale;
    const n = sc.length;
    const rng = this.rng;
    let i = this.bellIdx;
    if (strong) {
      // Land on the nearest chord tone on strong beats.
      let best = -1;
      let bestD = Infinity;
      for (let j = 0; j < n; j++) {
        if (!ch.pad.some((m) => (m - sc[j]) % 12 === 0)) continue;
        const dd = Math.abs(j - i) + rng() * 0.8;
        if (dd < bestD) {
          bestD = dd;
          best = j;
        }
      }
      if (best >= 0) i = best;
    } else {
      // Mostly stepwise, occasional small leaps, gentle pull toward the middle.
      const r = rng();
      let s = r < 0.36 ? 1 : r < 0.72 ? -1 : r < 0.82 ? 2 : r < 0.92 ? -2 : r < 0.96 ? 3 : -3;
      const c = (n - 1) / 2;
      if ((i - c) * s > 0 && Math.abs(i - c) > n * 0.3 && rng() < 0.65) s = -s;
      i = clamp(i + s, 0, n - 1);
    }
    if (i === this.h1 && i === this.h2) i = i > 0 ? i - 1 : i + 1; // never 3 in a row
    this.h2 = this.h1;
    this.h1 = i;
    this.bellIdx = i;
    return sc[i];
  }

  private bell(t: number, m: number, vel: number, pan: number): void {
    const b = this.def.bell;
    const v = new Voice(this.host.kit, this.bellOut, 1, pan, NO_SENDS, noop);
    fm(v, t, { f: mtof(m), ratio: b.ratio, index: b.index, md: b.md, d: b.d, p: b.p * vel, link: true });
  }

  /** Bouncy bass note: a triangle with a short knock an octave up (audible on small speakers). */
  private thump(t: number, m: number, p: number): void {
    const v = new Voice(this.host.kit, this.out, 1, 0, NO_SENDS, noop);
    const f = mtof(m);
    tone(v, t, { f, type: 'triangle', a: 0.006, h: 0.05, d: 0.3, p, link: true });
    tone(v, t, { f: f * 2, a: 0.003, d: 0.1, p: p * 0.35, link: true });
  }

  /** The "pah": a short, soft chord stab an octave above the pad. */
  private stab(t: number, ch: ChordDef, p: number): void {
    const v = new Voice(this.host.kit, this.out, 1, (this.rng() - 0.5) * 0.5, NO_SENDS, noop);
    for (let i = 1; i < 4; i++) fm(v, t + i * 0.004, { f: mtof(ch.pad[i] + 12), ratio: 1, index: 0.8, md: 0.05, d: 0.16, p, link: true });
  }

  /** Pickaxe on rock: a bright, slightly inharmonic tink. */
  private clink(t: number, m: number, p: number, pan: number): void {
    const v = new Voice(this.host.kit, this.bellOut, 1, pan, NO_SENDS, noop);
    fm(v, t, { f: mtof(m), ratio: 3.17, index: 1.6, md: 0.03, d: 0.13, p, link: true });
  }

  private pluck(t: number, m: number, amt: number): void {
    const d = this.def;
    const v = new Voice(this.host.kit, this.bellOut, 1, (this.rng() - 0.5) * 0.6, NO_SENDS, noop);
    fm(v, t, { f: mtof(m), ratio: d.bell.ratio, index: 0.5, md: 0.06, d: 0.45, p: d.arpLevel * amt, link: true });
  }

  stop(now: number, fade: number): void {
    if (this.stopped) return;
    this.stopped = true;
    const tau = Math.max(0.02, fade / 5);
    for (const gn of [this.out, this.bellOut]) glideTo(gn.gain, 0, now, tau);
    const end = now + fade * 1.25 + 0.05;
    for (const s of this.srcs) {
      try {
        s.stop(end);
      } catch {
        /* ignore */
      }
    }
    const first = this.srcs[0];
    if (first) first.onended = () => this.dispose();
    else this.dispose();
  }

  private dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    for (const [from, p] of this.links) {
      try {
        from.disconnect(p);
      } catch {
        /* ignore */
      }
    }
    for (const s of this.srcs) {
      s.onended = null;
      try {
        s.disconnect();
      } catch {
        /* ignore */
      }
    }
    for (const n of this.nodes) {
      try {
        n.disconnect();
      } catch {
        /* ignore */
      }
    }
    this.links.length = 0;
    this.srcs.length = 0;
    this.nodes.length = 0;
    this.pad.length = 0;
  }
}

// ───────────────────────────── engine ─────────────────────────────

interface Graph {
  ctx: AudioContext;
  kit: Kit;
  host: Host;
  master: GainNode;
  sfxIn: GainNode;
  sfxRev: GainNode;
  sfxDly: GainNode;
  musFilter: BiquadFilterNode;
  musDuck: GainNode;
  musVol: GainNode;
  musDelay: DelayNode;
  detuneOffset: GainNode;
  wobbleDepth: GainNode;
  silent: AudioBuffer;
}

class GlimtAudio implements AudioEngine {
  private g: Graph | null = null;
  private dead = false;
  private primed = false;
  private autoSuspended = false;

  private muted = false;
  private musicVol = 0.7;
  private sfxVol = 0.9;
  private paused = false;
  private rewinding = false;
  private speed = 1;
  private intenTarget = 0.3;
  private inten = 0.3;

  private cur: Theme | null = null;
  private wantTheme: ThemeId | null = null;
  private themeStarts = 0;
  private sfxKey = 62;
  private timer: ReturnType<typeof setInterval> | null = null;
  private lastTick = 0;

  private readonly active = new Set<Voice>();
  private readonly lastPlay: Partial<Record<SfxName, number>> = {};

  get ready(): boolean {
    const g = this.g;
    return !!g && g.ctx.state === 'running';
  }

  unlock(): void {
    if (this.dead) return;
    try {
      let g = this.g;
      if (!g) {
        g = this.init();
        if (!g) {
          this.dead = true;
          return;
        }
      }
      const ctx = g.ctx;
      if (this.primed && ctx.state === 'running') return;
      this.primed = true;
      // iOS: a 1-sample silent buffer started inside the gesture fully unlocks output.
      const s = ctx.createBufferSource();
      s.buffer = g.silent;
      s.connect(ctx.destination);
      s.onended = () => {
        try {
          s.disconnect();
        } catch {
          /* ignore */
        }
      };
      s.start(0);
      if (ctx.state !== 'running') {
        const p = ctx.resume() as Promise<void> | undefined;
        if (p && typeof p.catch === 'function') p.catch(noop);
      }
    } catch {
      /* never throw */
    }
  }

  sfx(name: SfxName, opts?: SfxOpts): void {
    const g = this.g;
    if (!g || this.muted || this.sfxVol <= 0.001) return;
    try {
      const ctx = g.ctx;
      if (ctx.state !== 'running') return;
      const rule = SFX[name];
      if (!rule) return;
      const vol = clamp(num(opts?.vol, 1), 0, 1);
      if (vol <= 0.001) return;
      const now = ctx.currentTime;
      let t = now + 0.003;
      const last = this.lastPlay[name];
      if (last !== undefined && t - last < rule.gap) {
        if (rule.queue <= 0) return;
        t = last + rule.gap;
        if (t - now > rule.queue) return;
      }
      const cap = rule.prio === 0 ? SOFT_CAP : rule.prio === 1 ? MAX_VOICES : HARD_CAP;
      if (this.active.size >= cap) {
        for (const v of this.active) if (now > v.endBy + 0.5) v.close(); // safety sweep
        if (this.active.size >= cap) return;
      }
      this.lastPlay[name] = t;
      const pan = clamp(num(opts?.pan, 0), -1, 1);
      const pitch = Math.max(0, Math.floor(num(opts?.pitch, 0)));
      this.playSfx(g, name, rule, t, vol, pan, pitch);
    } catch {
      /* never throw */
    }
  }

  startMusic(theme: number): void {
    const id: ThemeId = theme === 1 || theme === 2 || theme === 3 ? theme : 0;
    this.wantTheme = id;
    const g = this.g;
    if (!g) return; // starts once unlock() creates the context
    try {
      this.beginTheme(g, id);
    } catch {
      /* never throw */
    }
  }

  stopMusic(fadeSeconds?: number): void {
    this.wantTheme = null;
    const g = this.g;
    const cur = this.cur;
    this.cur = null;
    this.stopScheduler();
    if (!g || !cur) return;
    try {
      cur.stop(g.ctx.currentTime, Math.max(0.05, num(fadeSeconds, 1.5)));
    } catch {
      /* never throw */
    }
  }

  setIntensity(x: number): void {
    this.intenTarget = clamp(num(x, 0), 0, 1);
  }

  setRewinding(on: boolean): void {
    on = !!on;
    if (on === this.rewinding) return;
    this.rewinding = on;
    this.applyBuses();
  }

  setPaused(on: boolean): void {
    on = !!on;
    if (on === this.paused) return;
    this.paused = on;
    this.applyBuses();
  }

  setSpeed(mult: number): void {
    this.speed = Math.max(0.1, num(mult, 1));
    const g = this.g;
    if (g && this.cur) {
      try {
        this.cur.update(g.ctx.currentTime);
      } catch {
        /* ignore */
      }
    }
  }

  setMuted(on: boolean): void {
    on = !!on;
    if (on === this.muted) return;
    this.muted = on;
    this.applyBuses();
  }

  setMusicVolume(v: number): void {
    this.musicVol = clamp(num(v, 0.7), 0, 1);
    this.applyBuses();
  }

  setSfxVolume(v: number): void {
    this.sfxVol = clamp(num(v, 0.9), 0, 1);
    this.applyBuses();
  }

  // ─── setup ───

  private init(): Graph | null {
    const w = globalThis as unknown as { AudioContext?: ACtor; webkitAudioContext?: ACtor };
    const Ctor = w.AudioContext ?? w.webkitAudioContext;
    if (!Ctor) return null;
    const legacy = !w.AudioContext;
    let ctx: AudioContext;
    try {
      ctx = new Ctor({ latencyHint: 'interactive' });
    } catch {
      try {
        ctx = new Ctor();
      } catch {
        return null;
      }
    }
    try {
      const g = this.build(ctx, legacy);
      this.g = g;
      this.applyBuses(true);
      this.watchVisibility();
      if (this.wantTheme !== null) {
        try {
          this.beginTheme(g, this.wantTheme);
        } catch {
          /* music failure must not take sfx down */
        }
      }
      return g;
    } catch {
      this.g = null;
      try {
        const p = ctx.close() as Promise<void> | undefined;
        if (p && typeof p.catch === 'function') p.catch(noop);
      } catch {
        /* ignore */
      }
      return null;
    }
  }

  private build(ctx: AudioContext, legacy: boolean): Graph {
    const sr = ctx.sampleRate;
    const gain = (v: number): GainNode => {
      const n = ctx.createGain();
      n.gain.value = v;
      return n;
    };
    const biquad = (type: BiquadFilterType, f: number, q: number): BiquadFilterNode => {
      const n = ctx.createBiquadFilter();
      n.type = type;
      n.frequency.value = f;
      n.Q.value = q;
      return n;
    };

    // Master: gentle peak limiter.
    const master = gain(0);
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -6;
    comp.knee.value = 6;
    comp.ratio.value = 12;
    comp.attack.value = 0.003;
    comp.release.value = 0.25;
    master.connect(comp);
    comp.connect(ctx.destination);

    // Shared reverb (generated impulse).
    const revIn = gain(1);
    const revHP = biquad('highpass', 200, 0.7);
    const conv = ctx.createConvolver();
    conv.buffer = makeImpulse(ctx, 2.6);
    const revOut = gain(0.6);
    revIn.connect(revHP);
    revHP.connect(conv);
    conv.connect(revOut);
    revOut.connect(master);

    // SFX bus + sends (all three follow sfx volume / rewind duck).
    const sfxIn = gain(0);
    const sfxRev = gain(0);
    const sfxDly = gain(0);
    sfxIn.connect(master);
    sfxRev.connect(revIn);
    const sDelay = ctx.createDelay(1);
    sDelay.delayTime.value = 0.26;
    const sTone = biquad('lowpass', 3200, 0.5);
    const sFb = gain(0.3);
    const sOut = gain(0.5);
    sfxDly.connect(sDelay);
    sDelay.connect(sTone);
    sTone.connect(sFb);
    sFb.connect(sDelay);
    sTone.connect(sOut);
    sOut.connect(master);
    sOut.connect(revIn);

    // Music bus.
    const musIn = gain(1);
    const musFilter = biquad('lowpass', 20000, 0.7);
    const musDuck = gain(1);
    const musVol = gain(0);
    const musRev = gain(0.7);
    musIn.connect(musFilter);
    musFilter.connect(musDuck);
    musDuck.connect(musVol);
    musVol.connect(master);
    musVol.connect(musRev);
    musRev.connect(revIn);
    // Music feedback delay (bells), returns into the music bus.
    const musDlyIn = gain(1);
    const musDelay = ctx.createDelay(2);
    musDelay.delayTime.value = 0.6;
    const mTone = biquad('lowpass', 2400, 0.5);
    const mFb = gain(0.42);
    const mOut = gain(0.5);
    musDlyIn.connect(musDelay);
    musDelay.connect(mTone);
    mTone.connect(mFb);
    mFb.connect(musDelay);
    mTone.connect(mOut);
    mOut.connect(musIn);

    // Rewind detune: constant offset + slow wobble, summed into a cents bus.
    const detuneBus = gain(1);
    const ones = ctx.createBuffer(1, 128, sr);
    ones.getChannelData(0).fill(1);
    const onesSrc = ctx.createBufferSource();
    onesSrc.buffer = ones;
    onesSrc.loop = true;
    const detuneOffset = gain(0);
    onesSrc.connect(detuneOffset);
    detuneOffset.connect(detuneBus);
    const wob = ctx.createOscillator();
    wob.frequency.value = 1.6;
    const wobbleDepth = gain(0);
    wob.connect(wobbleDepth);
    wobbleDepth.connect(detuneBus);
    onesSrc.start(0);
    wob.start(0);

    const kit: Kit = {
      ctx,
      white: makeWhite(ctx, 2),
      pink: makePink(ctx, 3),
      panner: typeof ctx.createStereoPanner === 'function',
      detune: legacy ? null : detuneBus,
    };
    const host: Host = {
      kit,
      musIn,
      dlyIn: musDlyIn,
      x: () => this.inten,
      bright: () => (this.speed > 1.5 ? 1.22 : 1),
    };
    return {
      ctx,
      kit,
      host,
      master,
      sfxIn,
      sfxRev,
      sfxDly,
      musFilter,
      musDuck,
      musVol,
      musDelay,
      detuneOffset,
      wobbleDepth,
      silent: ctx.createBuffer(1, 1, sr),
    };
  }

  private watchVisibility(): void {
    if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') return;
    document.addEventListener('visibilitychange', () => {
      const g = this.g;
      if (!g) return;
      try {
        const ctx = g.ctx;
        if (document.hidden) {
          if (ctx.state === 'running') {
            this.autoSuspended = true;
            const p = ctx.suspend() as Promise<void> | undefined;
            if (p && typeof p.catch === 'function') p.catch(noop);
          }
        } else if (this.autoSuspended) {
          this.autoSuspended = false;
          const p = ctx.resume() as Promise<void> | undefined;
          if (p && typeof p.catch === 'function') p.catch(noop);
        }
      } catch {
        /* ignore */
      }
    });
  }

  /** Push volume / mute / pause / rewind state into the graph (instantly on init). */
  private applyBuses(instant = false): void {
    const g = this.g;
    if (!g) return;
    try {
      const now = g.ctx.currentTime;
      const set = (p: AudioParam, v: number, tau: number): void => {
        if (instant) p.value = v;
        else glideTo(p, v, now, tau);
      };
      set(g.master.gain, this.muted ? 0 : MASTER, 0.04);
      const sv = SFX_LEVEL * this.sfxVol * (this.rewinding ? 0.55 : 1);
      set(g.sfxIn.gain, sv, 0.08);
      set(g.sfxRev.gain, sv, 0.08);
      set(g.sfxDly.gain, sv, 0.08);
      const mv = MUSIC_LEVEL * this.musicVol * (this.paused ? 0.35 : 1) * (this.rewinding ? 0.85 : 1);
      set(g.musVol.gain, mv, this.paused ? 0.25 : 0.15);
      set(g.musFilter.frequency, this.paused ? 650 : this.rewinding ? 1100 : 20000, 0.12);
      set(g.detuneOffset.gain, this.rewinding ? -30 : 0, 0.2);
      set(g.wobbleDepth.gain, this.rewinding ? 14 : 0, 0.15);
    } catch {
      /* ignore */
    }
  }

  // ─── music ───

  private beginTheme(g: Graph, id: ThemeId): void {
    if (this.cur && this.cur.id === id) return;
    const now = g.ctx.currentTime;
    let fadeIn = 2.5;
    if (this.cur) {
      this.cur.stop(now, 2);
      fadeIn = 2;
    }
    const def = THEMES[id];
    this.sfxKey = def.key;
    this.themeStarts++;
    const seed = (id + 1) * 0x9e3779b1 + this.themeStarts * 0x85ebca6b + Math.floor(Math.random() * 0x7fffffff);
    this.cur = new Theme(g.host, id, now + 0.03, fadeIn, seed);
    glideTo(g.musDelay.delayTime, (def.delayBeats * 60) / def.bpm, now, 0.4);
    this.startScheduler(g);
  }

  private startScheduler(g: Graph): void {
    if (this.timer !== null) return;
    this.lastTick = g.ctx.currentTime;
    this.timer = setInterval(this.tick, TICK_MS);
    this.tick();
  }

  private stopScheduler(): void {
    if (this.timer === null) return;
    clearInterval(this.timer);
    this.timer = null;
  }

  private readonly tick = (): void => {
    const g = this.g;
    const cur = this.cur;
    if (!g || !cur) {
      this.stopScheduler();
      return;
    }
    try {
      const now = g.ctx.currentTime;
      const dt = clamp(now - this.lastTick, 0, 0.5);
      this.lastTick = now;
      this.inten += (this.intenTarget - this.inten) * (1 - Math.exp(-dt / 1.6));
      cur.update(now);
      cur.schedule(now, now + LOOKAHEAD);
    } catch {
      /* keep the timer alive */
    }
  };

  private duck(g: Graph, t: number, depth: number, hold: number): void {
    const p = g.musDuck.gain;
    p.cancelScheduledValues(g.ctx.currentTime);
    p.setTargetAtTime(depth, t, 0.12);
    p.setTargetAtTime(1, t + hold, 0.9);
  }

  // ─── sfx ───

  private playSfx(g: Graph, name: SfxName, rule: SfxRule, t: number, vol: number, pan: number, pitch: number): void {
    const sends: Sends = [
      [g.sfxRev, rule.rev],
      [g.sfxDly, rule.dly],
    ];
    const v: Voice = new Voice(g.kit, g.sfxIn, rule.lvl * vol, pan, sends, () => {
      this.active.delete(v);
    });
    this.active.add(v);
    try {
      this.render(g, v, name, t, pitch);
      if (v.endBy === 0) v.close();
    } catch {
      v.close();
    }
  }

  private render(g: Graph, v: Voice, name: SfxName, t: number, pitch: number): void {
    const K = this.sfxKey;
    const ctx = g.ctx;
    switch (name) {
      case 'ui': {
        tone(v, t, { f: 1100, to: 700, glide: 0.04, a: 0.002, d: 0.06, p: 1 });
        tone(v, t, { f: 2200, type: 'triangle', a: 0.001, d: 0.02, p: 0.15 });
        noise(v, t, { filter: 'highpass', f: 5000, a: 0.001, d: 0.012, p: 0.25 });
        return;
      }
      case 'select': {
        const f = mtof(K + 12 + pent(Math.min(pitch, 7)));
        tone(v, t, { f, type: 'triangle', a: 0.003, d: 0.17, p: 0.8 });
        tone(v, t, { f: f * 2, detune: 4, a: 0.002, d: 0.09, p: 0.45 });
        tone(v, t, { f: f * 4, a: 0.001, d: 0.03, p: 0.15 });
        return;
      }
      case 'assign': {
        const m = K + 12 + pent(Math.min(pitch, 7));
        const f = mtof(m);
        fm(v, t, { f, ratio: 2, index: 1.8, md: 0.2, d: 1.0, p: 0.7 });
        tone(v, t, { f: f * 2, detune: 6, a: 0.002, d: 0.6, p: 0.25 });
        tone(v, t + 0.05, { f: mtof(m + 19), a: 0.002, d: 0.3, p: 0.18 });
        tone(v, t + 0.1, { f: mtof(m + 24), a: 0.002, d: 0.35, p: 0.14 });
        noise(v, t, { filter: 'highpass', f: 7000, a: 0.002, d: 0.05, p: 0.12 });
        return;
      }
      case 'deny': {
        const lp = v.filter('lowpass', 900, 0.5);
        tone(v, t, { f: 230, to: 160, glide: 0.1, type: 'triangle', a: 0.004, d: 0.16, p: 0.8, dest: lp });
        tone(v, t, { f: 115, to: 85, glide: 0.12, a: 0.004, d: 0.18, p: 0.6, dest: lp });
        tone(v, t + 0.1, { f: 190, to: 135, glide: 0.1, type: 'triangle', a: 0.004, d: 0.2, p: 0.5, dest: lp });
        return;
      }
      case 'spawn': {
        const r = rnd(0.94, 1.06);
        tone(v, t, { f: 330 * r, to: 900 * r, glide: 0.07, a: 0.003, d: 0.11, p: 0.9 });
        tone(v, t + 0.05, { f: 560 * r, to: 1400 * r, glide: 0.05, a: 0.002, d: 0.07, p: 0.45 });
        noise(v, t, { filter: 'bandpass', f: 2600 * r, q: 4, a: 0.001, d: 0.025, p: 1.5 });
        return;
      }
      case 'dig': {
        const f = rnd(650, 1250);
        noise(v, t, { pink: true, filter: 'bandpass', f, to: f * 0.55, glide: 0.06, q: 1.3, a: 0.002, d: 0.05, p: 3 });
        noise(v, t + rnd(0.012, 0.022), { filter: 'bandpass', f: rnd(1800, 3200), q: 2.5, a: 0.001, d: 0.03, p: 1.8 });
        tone(v, t, { f: rnd(120, 150), to: 65, glide: 0.05, a: 0.002, d: 0.06, p: 0.55 });
        return;
      }
      case 'build': {
        const f = mtof(K + pent(Math.min(pitch, 14)));
        tone(v, t, { f, a: 0.002, d: 0.38, p: 0.85 });
        tone(v, t, { f: f * 3.98, a: 0.001, d: 0.07, p: 0.3 });
        tone(v, t, { f: f * 2, type: 'triangle', a: 0.002, d: 0.1, p: 0.12 });
        noise(v, t, { filter: 'bandpass', f: 2400, q: 1.6, a: 0.001, d: 0.014, p: 1.2 });
        return;
      }
      case 'buildEnd': {
        const lp = v.filter('lowpass', 1700, 0.5);
        tone(v, t, { f: mtof(K + 7), type: 'triangle', a: 0.012, h: 0.06, d: 0.14, p: 0.8, dest: lp });
        tone(v, t, { f: mtof(K - 5), a: 0.012, h: 0.06, d: 0.14, p: 0.3, dest: lp });
        const t2 = t + 0.17;
        const f2 = mtof(K + 4);
        const o = tone(v, t2, { f: f2, type: 'triangle', a: 0.015, h: 0.1, d: 0.22, p: 0.8, dest: lp });
        o.frequency.setValueAtTime(f2, t2 + 0.12);
        o.frequency.exponentialRampToValueAtTime(f2 * 1.035, t2 + 0.33); // questioning lift
        tone(v, t2, { f: f2 / 2, a: 0.015, h: 0.1, d: 0.22, p: 0.3, dest: lp });
        return;
      }
      case 'jump': {
        noise(v, t, { filter: 'bandpass', f: 450, to: 2800, glide: 0.13, q: 1.6, a: 0.03, d: 0.11, p: 1.6 });
        const o = tone(v, t, { f: 260, to: 720, glide: 0.06, a: 0.003, d: 0.17, p: 0.6 });
        o.frequency.exponentialRampToValueAtTime(560, t + 0.15);
        return;
      }
      case 'land': {
        tone(v, t, { f: 160, to: 85, glide: 0.07, a: 0.003, d: 0.09, p: 0.8 });
        noise(v, t, { pink: true, filter: 'lowpass', f: 700, a: 0.002, d: 0.05, p: 1.6 });
        return;
      }
      case 'float': {
        noise(v, t, { filter: 'bandpass', f: 600, to: 3400, glide: 0.42, q: 2.2, a: 0.14, d: 0.36, p: 2.2 });
        tone(v, t, { f: 520, to: 1040, glide: 0.4, a: 0.12, d: 0.3, p: 0.18 });
        return;
      }
      case 'climb': {
        noise(v, t, { filter: 'highpass', f: rnd(2800, 4800), a: 0.001, d: rnd(0.012, 0.02), p: 1 });
        return;
      }
      case 'block': {
        tone(v, t, { f: 175, to: 72, glide: 0.08, a: 0.002, d: 0.14, p: 0.85 });
        noise(v, t, { pink: true, filter: 'lowpass', f: 900, a: 0.001, d: 0.04, p: 1.4 });
        const lp = v.filter('lowpass', 800, 0.6);
        tone(v, t + 0.02, { f: mtof(K - 12), type: 'triangle', a: 0.035, h: 0.12, d: 0.3, p: 0.35, dest: lp });
        tone(v, t + 0.02, { f: mtof(K), a: 0.035, h: 0.1, d: 0.25, p: 0.15, dest: lp });
        return;
      }
      case 'splat': {
        tone(v, t, { f: mtof(K + 19), to: mtof(K + 5), glide: 0.3, a: 0.004, d: 0.34, p: 0.75 });
        tone(v, t, { f: mtof(K + 31), to: mtof(K + 17), glide: 0.3, type: 'triangle', a: 0.004, d: 0.22, p: 0.12 });
        noise(v, t, { filter: 'bandpass', f: 6500, to: 2600, glide: 0.3, q: 1, a: 0.015, d: 0.3, p: 0.7 });
        tone(v, t + 0.3, { f: 760, to: 300, glide: 0.05, a: 0.002, d: 0.07, p: 0.5 });
        return;
      }
      case 'burn': {
        noise(v, t, { filter: 'highpass', f: 5200, to: 1900, glide: 0.5, q: 0.7, a: 0.02, h: 0.05, d: 0.5, p: 0.7 });
        noise(v, t, { pink: true, filter: 'bandpass', f: 900, q: 0.9, a: 0.004, d: 0.13, p: 2.4 });
        tone(v, t, { f: mtof(K + 12), to: mtof(K + 5), glide: 0.28, a: 0.005, d: 0.3, p: 0.25 });
        return;
      }
      case 'saved': {
        const f = mtof(K + 12 + pent(pitch % 10));
        fm(v, t, { f, ratio: 3.5, index: 0.85, md: 0.25, a: 0.0015, d: 1.1, p: 0.75 });
        tone(v, t, { f, detune: 7, a: 0.002, d: 0.8, p: 0.3 });
        tone(v, t, { f: f * 4, a: 0.001, d: 0.08, p: 0.16 });
        return;
      }
      case 'portal': {
        const notes = [K + 7, K + 12, K + 16, K + 19, K + 24];
        notes.forEach((m, j) => {
          const tj = t + j * 0.07;
          const f = mtof(m);
          tone(v, tj, { f, detune: -7, a: 0.5, h: 0.2, d: 0.55, p: 0.18 });
          tone(v, tj, { f, detune: 7, a: 0.5, h: 0.2, d: 0.55, p: 0.18 });
        });
        noise(v, t, { filter: 'bandpass', f: 1200, to: 5200, glide: 1.0, q: 2.5, a: 0.75, h: 0.05, d: 0.45, p: 1.6 });
        const lfo = v.src(ctx.createOscillator());
        lfo.frequency.value = 7;
        const lg = v.node(ctx.createGain());
        lg.gain.value = v.out.gain.value * 0.22;
        lfo.connect(lg);
        lg.connect(v.out.gain);
        v.run(lfo, t, t + 1.65);
        this.duck(g, t, 0.6, 1.1);
        return;
      }
      case 'win': {
        const lp = v.filter('lowpass', 350, 0.8);
        lp.frequency.setValueAtTime(350, t);
        lp.frequency.exponentialRampToValueAtTime(3200, t + 1.3);
        lp.frequency.exponentialRampToValueAtTime(1400, t + 3.6);
        for (const m of [K - 12, K - 5, K, K + 4, K + 7, K + 14]) {
          const f = mtof(m);
          tone(v, t, { f, type: 'sawtooth', detune: -8, a: 0.3, h: 1.3, d: 2.0, p: 0.13, dest: lp });
          tone(v, t, { f, type: 'sawtooth', detune: 8, a: 0.3, h: 1.3, d: 2.0, p: 0.13, dest: lp });
        }
        tone(v, t, { f: mtof(K - 24), a: 0.25, h: 1.3, d: 1.8, p: 0.4 });
        for (let j = 0; j < 10; j++) {
          fm(v, t + 0.12 + j * 0.085, { f: mtof(K + 12 + pent(j)), ratio: 2, index: 1.2, md: 0.12, d: 0.6 + j * 0.04, p: 0.32 });
        }
        const tf = t + 1.05;
        fm(v, tf, { f: mtof(K + 36), ratio: 3.5, index: 0.8, md: 0.3, d: 2.0, p: 0.3 });
        tone(v, tf, { f: mtof(K + 36), detune: 8, a: 0.003, d: 1.6, p: 0.12 });
        noise(v, t, { filter: 'highpass', f: 6500, a: 0.5, h: 0.6, d: 1.6, p: 0.12 });
        this.duck(g, t, 0.3, 3.4);
        return;
      }
      case 'lose': {
        const lp = v.filter('lowpass', 1800, 0.6);
        lp.frequency.setValueAtTime(1800, t);
        lp.frequency.exponentialRampToValueAtTime(650, t + 2.0);
        const chord = (tc: number, notes: number[], bass: number, a: number, h: number, d: number): void => {
          for (const m of notes) {
            const f = mtof(m);
            tone(v, tc, { f, type: 'triangle', a, h, d, p: 0.32, dest: lp });
            tone(v, tc, { f, detune: 6, a, h, d, p: 0.15, dest: lp });
          }
          tone(v, tc, { f: mtof(bass), a, h, d: d + 0.1, p: 0.5 });
        };
        chord(t, [K - 3, K, K + 4], K - 19, 0.06, 0.5, 0.55);
        chord(t + 0.75, [K - 7, K - 3, K], K - 22, 0.08, 0.55, 1.0);
        fm(v, t, { f: mtof(K + 16), ratio: 1, index: 0.7, md: 0.2, d: 0.9, p: 0.25 });
        fm(v, t + 0.75, { f: mtof(K + 12), ratio: 1, index: 0.7, md: 0.2, d: 1.3, p: 0.25 });
        this.duck(g, t, 0.45, 2.0);
        return;
      }
      case 'rewind': {
        const lp = v.filter('lowpass', 3200, 3);
        lp.frequency.setValueAtTime(3200, t);
        lp.frequency.exponentialRampToValueAtTime(450, t + 0.55);
        const lfo = v.src(ctx.createOscillator());
        lfo.frequency.value = 8;
        const lg = v.node(ctx.createGain());
        lg.gain.value = 35; // cents of tape flutter
        lfo.connect(lg);
        for (const dt of [-14, 14]) {
          const o = tone(v, t, { f: 760, to: 170, glide: 0.55, type: 'sawtooth', detune: dt, a: 0.32, h: 0.04, d: 0.22, p: 0.4, dest: lp });
          lg.connect(o.detune);
        }
        v.run(lfo, t, t + 0.62);
        noise(v, t, { filter: 'bandpass', f: 3200, to: 380, glide: 0.55, q: 1.3, a: 0.32, h: 0.04, d: 0.22, p: 1.6 });
        return;
      }
      case 'star': {
        const i = Math.min(pitch, 5);
        const f = mtof(K + 24 + [0, 4, 7][i % 3] + 12 * Math.floor(i / 3));
        fm(v, t, { f, ratio: 3, index: 1.4, md: 0.15, a: 0.0015, d: 1.5, p: 0.7 });
        tone(v, t, { f, detune: 6, a: 0.002, d: 1.2, p: 0.22 });
        tone(v, t, { f: f * 2, a: 0.001, d: 0.2, p: 0.18 });
        noise(v, t, { filter: 'highpass', f: 7500, a: 0.001, d: 0.06, p: 0.4 });
        return;
      }
    }
  }
}

export function createAudio(): AudioEngine {
  return new GlimtAudio();
}
