// The band: thumb piano, hollow log, felt piano, a small string section, strings played with almost no bow, and for the night a glass rim.
import { clamp } from '../core/math';
import type { Rng } from '../core/rng';
import { bell, between, clean, friction, halve, midiHz, mono, ring, seconds, strike, Svf, SR, SR_LOW, white, type Clip } from './dsp';
import { rms, tide, wrap } from './textures';

export type Instrument = 'kalimba' | 'felt' | 'bow' | 'air' | 'log' | 'glass';
/** Which pitches are sampled. Neighbours are reached by playing them slightly faster or slower. */
export const RANGE: Record<Instrument, { lo: number; hi: number; step: number }> = {
  kalimba: { lo: 47, hi: 92, step: 3 }, felt: { lo: 38, hi: 86, step: 3 }, bow: { lo: 38, hi: 78, step: 4 }, air: { lo: 54, hi: 90, step: 4 }, log: { lo: 43, hi: 82, step: 3 }, glass: { lo: 62, hi: 94, step: 4 },
};
export function nearestSample(inst: Instrument, midi: number): number {
  const { lo, hi, step } = RANGE[inst];
  return clamp(lo + Math.round((midi - lo) / step) * step, lo, hi);
}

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

/** The night's own voice: a glass rim just touched. It swells, and is gone before one is sure. */
export function glass(r: Rng, midi: number): Clip {
  const f = midiHz(midi), t60 = clamp(3.6 * (500 / f) ** 0.5, 1.6, 3.8), out = seconds(t60 * 0.8 + 0.2), beat = between(r, 0.5, 1.1);
  ring(out, { f: f - beat / 2, t60, gain: 0.5, hit: 0.012 }); ring(out, { f: f + beat / 2, t60: t60 * 0.85, gain: 0.4, hit: 0.016, phase: 0.7 });
  ring(out, { f: 2.005 * f, t60: t60 * 0.45, gain: 0.13, hit: 0.01 }); ring(out, { f: 2.74 * f, t60: t60 * 0.3, gain: 0.09, hit: 0.006 });
  if (f * 5.3 < 9000) ring(out, { f: 5.3 * f, t60: t60 * 0.1, gain: 0.05, hit: 0.004 });
  friction(out, r, { dur: 0.16, env: bell(0.3, 1.5), f: () => f * 2, q: 3, grit: 0.4, gritHz: 40, gain: 0.06 });
  return struck(clean(out, SR, 60, 0.001, 0.6));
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
const BOW_S = 6;

/**
 * Bowed ensemble as a seamless loop. Every player has their own pitch, vibrato, bow pressure and chair,
 * all periodic in the loop. breath 0: full strings. breath 1: flautando, mostly fundamental and rosin.
 */
export function bowed(r: Rng, midi: number, breath: number): Clip {
  const sr = SR_LOW, n = BOW_S * sr, f = midiHz(midi), L = new Float32Array(n), R = new Float32Array(n), players = breath > 0.5 ? 4 : 6;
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
  for (const b of [L, R]) {
    const fs = BODY.map(([bf, q]) => new Svf(sr, bf * between(r, 0.98, 1.02), q)), hp = new Svf(sr, Math.max(45, f * 0.7), 0.7), wood = 1 - breath * 0.6;
    wrap(b, (x) => { let y = x * 0.42; for (let k = 0; k < fs.length; k++) y += fs[k]!.run(x).bp * BODY[k]![2] * wood; return hp.run(y).hp; });
  }
  rms([L, R], 0.14);
  return { sr, ch: [L, R], loop: true };
}

export function playInstrument(inst: Instrument, r: Rng, midi: number): Clip {
  // Only the thumb piano has anything to say above 9 kHz.
  return inst === 'kalimba' ? kalimba(r, midi) : inst === 'log' ? halve(log(r, midi)) : inst === 'felt' ? halve(felt(r, midi)) : inst === 'glass' ? halve(glass(r, midi)) : bowed(r, midi, inst === 'air' ? 1 : 0);
}
