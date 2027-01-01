// The band. Every monster has its own: a cello, a hollow log, voices without words, a music box, a horn under water, a breathing organ.
// The felt piano and the soft strings belong to Sif.
import { clamp } from '../core/math';
import type { Rng } from '../core/rng';
import { bell, between, clean, friction, halve, midiHz, mono, ring, seconds, strike, Svf, SR, SR_LOW, white, type Clip } from './dsp';
import { rms, tide, wrap } from './textures';

export type Instrument = 'kalimba' | 'felt' | 'bow' | 'air' | 'log' | 'cello' | 'kor' | 'horn' | 'orgel';
/** Endless ones are bowed or blown for as long as the note says. */
export const SUSTAINED: ReadonlySet<Instrument> = new Set(['bow', 'air', 'cello', 'kor', 'orgel']);

/** Same energy in every attack, whatever the pitch. */
function struck(b: Float32Array<ArrayBuffer>): Clip {
  const n = Math.round(0.3 * SR);
  let e = 0;
  for (let i = 0; i < n; i++) e += b[i]! ** 2;
  const g = 0.17 / Math.sqrt(e / n);
  for (let i = 0; i < b.length; i++) b[i]! *= g;
  return mono(b);
}

/** Steel tine on a hollow wooden box, played with the pad of the thumb. */
export function kalimba(r: Rng, midi: number): Clip {
  const f = midiHz(midi), out = seconds(clamp(4.6 - (midi - 50) * 0.055, 2, 4.6)), t60 = clamp(3.4 * (300 / f) ** 0.45, 1.2, 4.2);
  const beat = between(r, 0.35, 0.8);
  ring(out, { f: f - beat / 2, t60, gain: 0.5, hit: 0.0012, bend: 1.006, bendT: 0.02 });
  ring(out, { f: f + beat / 2, t60: t60 * 0.8, gain: 0.36, hit: 0.0012, phase: 0.6 });
  ring(out, { f: 2.003 * f, t60: t60 * 0.42, gain: 0.17, hit: 0.0012 });
  ring(out, { f: 3.02 * f, t60: t60 * 0.24, gain: 0.075, hit: 0.001 });
  // A clamped bar is not harmonic: this is what makes it metal and not a flute.
  ring(out, { f: 5.42 * f * between(r, 0.99, 1.01), t60: clamp(260 / f, 0.18, 0.8), gain: 0.13, hit: 0.0006 });
  if (f * 9.1 < 15000) ring(out, { f: 9.1 * f, t60: clamp(70 / f, 0.04, 0.16), gain: 0.05, hit: 0.0003 });
  strike(out, r, [[212, 0.11, 0.5], [398, 0.075, 0.4], [905, 0.03, 0.22], [1730, 0.015, 0.1]], { gain: 0.34, hit: 0.0012, loose: 0.03 });
  friction(out, r, { dur: 0.03, env: bell(0.2, 2), f: () => 2100, grit: 0.2, gain: 0.1 });
  return struck(clean(out, SR, 60, 0.0004, 0.5));
}

/** The forest's own voice: a slit log, struck with something wrapped in wool. */
export function log(r: Rng, midi: number): Clip {
  const f = midiHz(midi), t60 = clamp(1.7 * (150 / f) ** 0.5, 0.45, 1.9), out = seconds(t60 + 0.35), edge = clamp((300 / f) ** 1.4, 0.6, 4.5);
  ring(out, { f, t60, gain: 0.7, hit: 0.0035, bend: 1.012, bendT: 0.03 });
  // The hollow under the bar, slightly off, blooms after the stroke.
  ring(out, { f: f * between(r, 0.994, 0.998), t60: t60 * 0.7, gain: 0.35, hit: 0.018, phase: 0.5 });
  // A tablet cannot play the lowest ones: there the wood itself carries the note.
  ring(out, { f: 2.71 * f, t60: t60 * 0.26, gain: 0.13 * edge, hit: 0.0022 });
  ring(out, { f: 4.02 * f, t60: t60 * 0.16, gain: 0.05 * edge, hit: 0.002 });
  ring(out, { f: 5.15 * f * between(r, 0.99, 1.01), t60: clamp(40 / f, 0.03, 0.2), gain: 0.06 * edge, hit: 0.0012 });
  strike(out, r, [[158, 0.09, 0.7], [334, 0.06, 0.5], [720, 0.03, 0.25]], { gain: 0.2, hit: 0.0025, loose: 0.03 });
  friction(out, r, { dur: 0.05, env: bell(0.2, 2), f: () => 900, q: 0.6, grit: 0.3, gain: 0.12 });
  // Air moving in the hollow, tuned by it.
  friction(out, r, { dur: 0.3, env: bell(0.12, 2), f: () => f * 1.02, q: 7, grit: 0.3, gritHz: 30, gain: 0.12 });
  return struck(clean(out, SR, 45, 0.0006, 0.3));
}

/** An old upright with a strip of felt between hammer and string. */
export function felt(r: Rng, midi: number): Clip {
  const f = midiHz(midi), out = seconds(clamp(5.4 - (midi - 38) * 0.055, 2.6, 5.4)), long = clamp(7.5 * (110 / f) ** 0.55, 1.8, 9), stiff = 0.00022 * (f / 220) ** 1.2;
  const mellow = 620 + 1.15 * f;
  for (let n = 1; n <= 16; n++) {
    const fn = n * f * Math.sqrt(1 + stiff * n * n);
    if (fn > 7000) break;
    const a = 0.55 * Math.exp((-n * f) / mellow) * (0.25 + 0.75 * Math.abs(Math.sin(Math.PI * n * 0.121 + 0.2))) * Math.exp(f / mellow), t = long / (1 + 0.42 * (n - 1) + (fn / 2600) ** 2);
    // Two strings lose their energy together, then beat slowly against each other: the piano's two-stage decay.
    const det = 0.00028 * between(r, 0.7, 1.3);
    ring(out, { f: fn * (1 - det), t60: t * 0.38, gain: a * 0.8, hit: 0.0028 });
    ring(out, { f: fn * (1 + det), t60: t, gain: a * 0.42, hit: 0.0036, phase: 0.4 });
  }
  strike(out, r, [[74, 0.09, 1], [128, 0.08, 0.7], [246, 0.05, 0.4], [470, 0.03, 0.15]], { gain: 0.1, hit: 0.003, loose: 0.03 });
  friction(out, r, { dur: 0.05, env: bell(0.25, 1.5), f: () => 700, q: 0.6, grit: 0.2, gain: 0.07 });
  return struck(clean(out, SR, 40, 0.0006, 0.8));
}

/** Resonances of a cello-sized body: [Hz, q, level]. */
const BODY = [[104, 4, 0.35], [196, 5, 0.5], [290, 5, 0.42], [445, 4, 0.5], [720, 3, 0.36], [1180, 2.6, 0.26], [2150, 2.4, 0.16]] as const;
const BOW_S = 5;

/**
 * Bowed ensemble as a seamless loop. Every player has their own pitch, vibrato, bow pressure and chair,
 * all periodic in the loop. breath 0: full strings. breath 1: flautando, mostly fundamental and rosin. One player alone sits in the middle, and is mono.
 */
export function bowed(r: Rng, midi: number, breath: number, players = breath > 0.5 ? 3 : 4): Clip {
  const sr = SR_LOW, n = BOW_S * sr, f = midiHz(midi), L = new Float32Array(n), R = new Float32Array(n);
  for (let p = 0; p < players; p++) {
    const spread = breath > 0.5 ? 4 : 6.5, cents = ((p + 0.5) / players - 0.5) * 2 * spread + between(r, -1, 1);
    const f0 = Math.round(f * 2 ** (cents / 1200) * BOW_S) / BOW_S, seat = clamp((p + 0.5) / players + between(r, -0.08, 0.08), 0.08, 0.92);
    const gl = Math.cos((seat * Math.PI) / 2), gr = Math.sin((seat * Math.PI) / 2);
    // Whole vibrato cycles: their integral over the loop is zero, so the phase closes exactly.
    const vibN = Math.round(between(r, 4.7, 5.8) * BOW_S), vibPh = r() * 6.283, vibA = f0 * (2 ** (between(r, 3, 9) / 1200) - 1);
    const lean = tide(r, 3), press = tide(r, 7), rosin = new Svf(sr, clamp(f * 3, 700, 3600), 0.7), soft = new Svf(sr, breath > 0.5 ? f * 1.25 : 3300, 0.6);
    const saw = new Float32Array(n), hair = new Float32Array(n);
    let ph = r();
    for (let i = 0; i < n; i++) {
      const inc = (f0 + vibA * Math.sin((6.2831853 * vibN * i) / n + vibPh)) / sr;
      ph += inc; if (ph >= 1) ph -= 1;
      let s = 2 * ph - 1;
      if (ph < inc) { const x = ph / inc; s -= x + x - x * x - 1; } else if (ph > 1 - inc) { const x = (ph - 1) / inc; s -= x * x + x + x + 1; }
      saw[i] = s; hair[i] = white(r) * (0.35 + ph * 1.1);
    }
    wrap(saw, (x) => soft.run(x).lp);
    wrap(hair, (x) => rosin.run(x).bp);
    const grit = breath > 0.5 ? 0.55 : 0.2;
    let pv = 1, lv = 1;
    for (let i = 0; i < n; i++) {
      if ((i & 15) === 0) { pv = 0.55 + 0.6 * press(i / n); lv = 0.6 + 0.7 * lean(i / n); }
      const s = (saw[i]! + hair[i]! * grit * lv) * pv;
      L[i]! += s * gl; R[i]! += s * gr;
    }
  }
  const ch = players === 1 ? [L] : [L, R];
  for (const b of ch) {
    const fs = BODY.map(([bf, q]) => new Svf(sr, bf * between(r, 0.98, 1.02), q)), hp = new Svf(sr, Math.max(45, f * 0.7), 0.7), wood = 1 - breath * 0.6;
    wrap(b, (x) => { let y = x * 0.42; for (let k = 0; k < fs.length; k++) y += fs[k]!.run(x).bp * BODY[k]![2] * wood; return hp.run(y).hp; });
  }
  rms(ch, 0.14);
  return { sr, ch, loop: true };
}


/** Throats: [F1, F2, F3] in Hz. */
export const VOWELS = { u: [320, 700, 2350], o: [430, 800, 2450], a: [720, 1150, 2550], e: [430, 1950, 2650], i: [300, 2200, 2900] } as const;
export type Vowel = keyof typeof VOWELS;
/** People with closed eyes, singing something that is not quite a vowel. Seamless. */
function kor(r: Rng, midi: number): Clip {
  const s = 6, sr = SR_LOW, n = s * sr, f = midiHz(midi), L = new Float32Array(n), R = new Float32Array(n);
  for (let p = 0; p < 3; p++) {
    const f0 = Math.round(f * 2 ** (((p - 1) * 9 + between(r, -2, 2)) / 1200) * s) / s, vibN = Math.round(between(r, 3.6, 4.6) * s), vibPh = r() * 6.283, vibA = f0 * 0.006;
    const morph = tide(r, 3), press = tide(r, 6), raw = new Float32Array(n), seat = 0.25 + 0.25 * p;
    let ph = r();
    for (let i = 0; i < n; i++) {
      ph += (f0 + vibA * Math.sin((6.2831853 * vibN * i) / n + vibPh)) / sr; if (ph >= 1) ph -= 1;
      // A soft throat: open for a little more than half the time.
      raw[i] = (ph < 0.6 ? Math.sin((Math.PI * ph) / 0.6) ** 2 : 0) - 0.3 + white(r) * 0.07;
    }
    const f1 = new Svf(sr), f2 = new Svf(sr), f3 = new Svf(sr, 2450, 9), a = VOWELS.u, b = VOWELS.a;
    wrap(raw, (x, i) => {
      if ((i & 31) === 0) { const m = morph(i / n); f1.tune(a[0] + (b[0] - a[0]) * m, 5); f2.tune(a[1] + (b[1] - a[1]) * m, 7); }
      return f1.run(x).bp + f2.run(x).bp * 0.55 + f3.run(x).bp * 0.1 + x * 0.06;
    });
    for (let i = 0, v = 1; i < n; i++) { if ((i & 15) === 0) v = 0.6 + 0.6 * press(i / n); L[i]! += raw[i]! * v * Math.cos(seat * 1.5708); R[i]! += raw[i]! * v * Math.sin(seat * 1.5708); }
  }
  for (const b of [L, R]) { const hp = new Svf(sr, 90, 0.7); wrap(b, (x) => hp.run(x).hp); }
  rms([L, R], 0.14);
  return { sr, ch: [L, R], loop: true };
}
/** Something long and slow under the keel: the note sinks as it lets go. Most of what one hears is two and three times above it. */
function horn(r: Rng, midi: number): Clip {
  const f = midiHz(midi), dur = 5.2, sr = SR_LOW, out = seconds(dur, sr), lp = new Svf(sr, 420, 0.8), air = new Svf(sr, f * 3, 3), sway = between(r, 0.28, 0.4);
  for (let i = 0, ph = 0; i < out.length; i++) {
    const t = i / sr, u = t / dur, env = Math.min(1, t / 0.9) ** 1.5 * Math.cos(Math.PI * 0.5 * Math.max(0, (u - 0.35) / 0.65)) ** 1.6;
    ph += (6.2831853 * f * (1 - 0.055 * Math.exp(-t * 2.4) - 0.07 * Math.max(0, u - 0.55) ** 1.5 + 0.004 * Math.sin(6.283 * sway * t))) / sr;
    let y = 0.5 * Math.sin(ph) + 0.8 * Math.sin(2 * ph + 0.4) + 0.62 * Math.sin(3 * ph + 1) + 0.4 * Math.sin(4 * ph + 2) + 0.22 * Math.sin(5 * ph) + 0.16 * Math.sin(7 * ph + 1);
    y *= 0.85 + 0.15 * Math.sin(6.283 * 3.1 * t);
    if ((i & 63) === 0) lp.tune(300 + 900 * env, 0.8);
    out[i] = (lp.run(y).lp + air.run(white(r)).bp * 0.5) * env;
  }
  clean(out, sr, 45, 0.01, 0.4);
  rms([out], 0.12);
  return mono(out, sr);
}
/** Old pipes that leak: a chord of whistles with a bellows behind them. Seamless. */
function orgel(r: Rng, midi: number): Clip {
  const s = 5, sr = SR_LOW, n = s * sr, f = midiHz(midi), b = new Float32Array(n);
  for (const [h, a] of [[1, 1], [2, 0.62], [3, 0.34], [4, 0.24], [6, 0.1], [8, 0.07]] as const) for (const d of [-1, 1]) {
    // Whole turns, so that the pipe never hears its own seam.
    const k = Math.round(f * h * s) + d * (h > 2 ? 2 : 1), ph = r() * 6.283, leak = tide(r, 4);
    for (let i = 0, g = 0; i < n; i++) { if ((i & 31) === 0) g = a * 0.5 * (0.7 + 0.5 * leak(i / n)); b[i]! += Math.sin(6.2831853 * ((k * i) % n) / n + ph) * g; }
  }
  const wind = new Float32Array(n), p1 = new Svf(sr, f * 2, 6), p2 = new Svf(sr, Math.min(3000, f * 7), 1.2);
  for (let i = 0; i < n; i++) wind[i] = white(r);
  wrap(wind, (x) => p1.run(x).bp + p2.run(x).bp * 0.35);
  rms([b], 0.13); rms([wind], 0.03);
  for (let i = 0; i < n; i++) b[i]! += wind[i]!;
  return { sr, ch: [b], loop: true };
}

export function playInstrument(inst: Instrument, r: Rng, midi: number): Clip {
  switch (inst) {
    case 'kalimba': return halve(kalimba(r, midi));
    case 'log': return halve(log(r, midi));
    case 'felt': return halve(felt(r, midi));
    case 'horn': return horn(r, midi);
    case 'kor': return kor(r, midi);
    case 'orgel': return orgel(r, midi);
    case 'cello': return bowed(r, midi, 0.3, 1);
    default: return bowed(r, midi, inst === 'air' ? 1 : 0);
  }
}
