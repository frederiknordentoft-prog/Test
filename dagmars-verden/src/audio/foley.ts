// The foley table: paper, wood, felt, water, breath. Each take is rendered once, from a seed.
import { clamp, lerp, smooth } from '../core/math';
import type { Rng } from '../core/rng';
import type { OneShot, Surface } from './api';
import { bell, between, bubble, clean, crackle, creak, friction, mono, ring, seconds, strike, Svf, SR, wander, white, type Clip } from './dsp';

/** db: loudness of the loudest moment. far: heard in the room rather than at the hand. low: nothing up high in it, kept at half rate. midi: its pitch, when it has one and takes it from the key of the page. */
export type Recipe = { takes: number; db: number; far?: boolean; low?: boolean; midi?: number; make: (r: Rng) => Clip };

const WOOD = [[196, 0.09, 1], [331, 0.07, 0.8], [588, 0.05, 0.45], [1010, 0.03, 0.22], [1720, 0.018, 0.1]] as const;
const STICK = [[930, 0.045, 0.7], [1690, 0.032, 1], [2870, 0.02, 0.5], [4300, 0.012, 0.25]] as const;
const TABLE = [[92, 0.13, 1], [147, 0.1, 0.7], [263, 0.07, 0.4]] as const;

/** Air pushed by a moving sheet. */
const air = (out: Float32Array, r: Rng, t: number, dur: number, lo: number, hi: number, gain: number, peak = 0.45) =>
  friction(out, r, { t, dur, env: bell(peak, 1.3), f: (u) => lerp(lo, hi, bell(peak)(u)), q: 0.6, grit: 0.25, gritHz: 14, gain });
/** Something soft and heavy meeting something soft. */
function thud(out: Float32Array, r: Rng, t: number, f: number, gain: number) {
  ring(out, { t, f, t60: 0.16, bend: 1.7, bendT: 0.012, hit: 0.0025, gain });
  ring(out, { t, f: f * 2.13, t60: 0.08, bend: 1.3, bendT: 0.01, hit: 0.0018, gain: gain * 0.4 });
  friction(out, r, { t, dur: 0.07, env: bell(0.08, 2), f: (u) => lerp(900, 250, u), q: 0.5, grit: 0.4, gain: gain * 0.7 });
}
/** Loose paper vibrating: rustle torn up at the flutter rate. */
function flutter(out: Float32Array, r: Rng, t: number, dur: number, hz: number, gain: number) {
  const n = Math.max(1, Math.round(dur * hz));
  for (let i = 0; i < n; i++) {
    const at = t + ((i + between(r, -0.18, 0.18)) * dur) / n, e = gain * Math.sin((Math.PI * (i + 0.7)) / (n + 0.6)) * between(r, 0.6, 1);
    const d = (dur / n) * 1.25;
    friction(out, r, { t: Math.max(0, at), dur: d, env: bell(0.3, 1.5), f: () => between(r, 1500, 2300), q: 0.6, grit: 0.55, gritHz: 130, gain: e });
    friction(out, r, { t: Math.max(0, at), dur: d, env: bell(0.25, 2), f: () => 320, q: 0.9, grit: 0.2, gain: e * 0.7 });
    crackle(out, r, { t: Math.max(0, at), dur: d * 0.6, rate: () => 160, lo: 1800, hi: 7000, gain: e * 0.5 });
  }
}
/** Water running and gathering. dir -1 falls apart, 1 comes together. */
function drops(out: Float32Array, r: Rng, t: number, dur: number, n: number, dir: number, gain: number) {
  for (let i = 0; i < n; i++) {
    const u = (i + r()) / n, h = dir > 0 ? u : 1 - u;
    bubble(out, { t: t + u ** (dir > 0 ? 0.8 : 1.25) * dur, f: lerp(330, 1250, h) * between(r, 0.75, 1.35), rise: between(r, 1.25, 1.9), t60: between(r, 0.035, 0.11), gain: gain * between(r, 0.25, 1) * (0.5 + 0.5 * h) });
  }
}

/** Real water falling back: no two drops alike, most of them hardly there, fewer and fewer. */
function spill(out: Float32Array, r: Rng, t: number, dur: number, n: number, gain: number) {
  for (let i = 0; i < n; i++) {
    const f = 420 * 6 ** r();
    bubble(out, { t: t + dur * r() ** 1.7, f, rise: between(r, 1.05, 1.35), t60: between(r, 9, 26) / f + 0.006, gain: gain * Math.min(1, 0.12 / (r() + 0.06)) });
  }
}
/** The fallen trunk: long, hollow, full of earth at one end. */
const TRUNK = [[118, 9, 1], [241, 11, 0.8], [427, 13, 0.5], [905, 11, 0.2]] as const;
/** Blown over the edge of an opening, almost a voice: a bird a long way off. from/to in Hz. */
function coo(out: Float32Array, r: Rng, t: number, dur: number, from: number, to: number, gain: number) {
  const n0 = Math.round(t * SR), n = Math.round(dur * SR), throat = new Svf(SR, from, 9), shy = wander(r, 6);
  for (let i = 0, ph = 0; i < n && n0 + i < out.length; i++) {
    const u = i / n, hz = lerp(from, to, smooth(0.1, 0.9, u)) * (1 + 0.006 * shy()) * (1 - 0.05 * Math.exp(-u * 14));
    ph += (6.2831853 * hz) / SR;
    if ((i & 31) === 0) throat.tune(hz, 9);
    out[n0 + i]! += (Math.sin(ph) + 0.12 * Math.sin(2 * ph + 0.5) + throat.run(white(r)).bp * 0.5) * bell(0.3, 0.8)(u) * gain;
  }
}

/** Thin glass touched with a wet finger tip: it swells before it rings. */
function glassy(out: Float32Array, r: Rng, t: number, f: number, t60: number, gain: number, hit = 0.02) {
  const beat = between(r, 0.4, 1.1);
  ring(out, { t, f: f - beat / 2, t60, gain: gain * 0.5, hit });
  ring(out, { t, f: f + beat / 2, t60: t60 * 0.8, gain: gain * 0.4, hit, phase: 0.7 });
  ring(out, { t, f: f * 2.006, t60: t60 * 0.5, gain: gain * 0.14, hit });
  ring(out, { t, f: f * 2.74 * between(r, 0.99, 1.01), t60: t60 * 0.35, gain: gain * 0.1, hit: hit * 0.5 });
  ring(out, { t, f: f * 5.3 * between(r, 0.99, 1.01), t60: t60 * 0.14, gain: gain * 0.05, hit: hit * 0.3 });
}
/** Silk under tension: almost only its own note. */
function silk(out: Float32Array, r: Rng, t: number, f: number, t60: number, gain: number) {
  const place = between(r, 0.7, 1.15);
  for (let n = 1; n <= 7; n++) ring(out, { t, f: n * f * (1 + 0.0006 * n * n), t60: (t60 * between(r, 0.85, 1.1)) / (1 + 0.5 * (n - 1)), gain: (gain * 0.5 * Math.abs(Math.sin(n * place))) / n ** 0.9, hit: 0.0014, bend: 1.012, bendT: 0.05, phase: n });
  friction(out, r, { t, dur: 0.03, env: bell(0.2, 2), f: () => 3200, grit: 0.3, gain: gain * 0.16 });
}
/** A pencil line, drawn or taken away, there and back. */
const scribble = (out: Float32Array, r: Rng, t: number, dur: number, f: number, gain: number) =>
  friction(out, r, { t, dur, env: bell(0.45, 0.9), f: (u) => f * (0.75 + 0.5 * Math.sin(Math.PI * u)), q: 1.1, grit: 0.85, gritHz: 150, gain });

/** Hz at each second, and vowel (0 a hum, 1 u, 2 o, 3 an open a) at each second. */
type Sung = { dur: number; hz: readonly (readonly [t: number, hz: number])[]; mouth: readonly (readonly [t: number, v: number])[]; loud: readonly (readonly [t: number, g: number])[] };
const along = (k: readonly (readonly [number, number])[], t: number) => { let i = 0; while (i < k.length - 2 && t > k[i + 1]![0]) i++; const [t0, a] = k[i]!, [t1, b] = k[i + 1]!; return lerp(a, b, smooth(t0, t1, t)); };
/** First three resonances of a throat one could walk into. They lie on the octaves and fifths of its own note: round, and nothing in it that quarrels with a chord. */
const THROAT = [[185, 560, 1700], [277, 650, 1900], [372, 740, 2100], [552, 742, 2220]] as const, throat = (v: number, k: 0 | 1 | 2) => { const i = clamp(Math.floor(v), 0, 2); return lerp(THROAT[i]![k], THROAT[i + 1]![k], clamp(v - i, 0, 1)); };
/** Viskeren. Three pairs of vocal folds that are not quite agreed, much air, and a chest. */
function sing(out: Float32Array, r: Rng, t0: number, o: Sung) {
  const n0 = Math.round(t0 * SR), n = Math.min(out.length - n0, Math.round(o.dur * SR)), f = [0, 1, 2].map(() => new Svf(SR)), chest = new Svf(SR, 130, 1.4), lip = new Svf(SR, 900, 0.6), drift = wander(r, 0.8), gust = wander(r, 5);
  const folds = [[1, 1], [1.0035, 0.7], [0.9962, 0.7]].map(([d, g]) => ({ d: d!, g: g!, ph: r() }));
  for (let i = 0; i < n; i++) {
    const t = i / SR, g = along(o.loud, t), hz = along(o.hz, t) * (1 + 0.004 * drift() + 0.0055 * smooth(0.9, 2.2, t) * Math.sin(6.2831853 * 4.3 * t));
    let x = 0, open = 0;
    // The folds open slowly and close at once: it is the closing that rings in the throat, and what a tablet can play of a note this low.
    for (const d of folds) { d.ph += (hz * d.d) / SR; if (d.ph >= 1) d.ph -= 1; const p = d.ph; x += (p < 0.44 ? Math.sin((Math.PI * p) / 0.44) : p < 0.62 ? -1.56 * Math.sin((Math.PI * (p - 0.44)) / 0.36) : 0) * d.g; open += p < 0.62 ? d.g : 0; }
    x += white(r) * (0.06 + 0.14 * open) * (1.1 - 0.5 * g) * (1 + 0.3 * gust());
    if ((i & 31) === 0) { const v = along(o.mouth, t); for (let k = 0; k < 3; k++) f[k]!.tune(throat(v, k as 0), [4, 5, 5][k]!); lip.tune(lerp(600, 3200, clamp(v / 2.2, 0, 1)), 0.6); }
    const y = f[0]!.run(x).bp * 1.3 + f[1]!.run(x).bp * 1.5 + f[2]!.run(x).bp * 0.9 + chest.run(x).bp * 0.16;
    out[n0 + i]! += lip.run(y).lp * g;
  }
}
/** Breath of something the size of a hill, warm, far down. way 1 in, -1 out. */
function lung(out: Float32Array, r: Rng, t: number, dur: number, way: 1 | -1, gain: number) {
  const k = way > 0 ? 1 : 0.8;
  friction(out, r, { t, dur, env: bell(way > 0 ? 0.62 : 0.3, 1.1), f: (u) => k * lerp(170, 300, way > 0 ? u : 1 - u), q: 0.9, grit: 0.25, gritHz: 5, gain });
  friction(out, r, { t, dur, env: bell(way > 0 ? 0.68 : 0.25, 1.4), f: (u) => k * lerp(420, 760, way > 0 ? u : 1 - u), q: 1.1, grit: 0.3, gritHz: 9, gain: gain * 0.34 });
  for (const [f, g] of [[58, 0.1], [116, 0.13], [174, 0.08]] as const) { const n0 = Math.round(t * SR), n = Math.round(dur * SR); for (let i = 0, ph = 0; i < n && n0 + i < out.length; i++) { const u = i / n; ph += (6.2831853 * f * (1 + 0.05 * way * (u - 0.5))) / SR; out[n0 + i]! += Math.sin(ph) * bell(0.45)(u) * g * gain; } }
}

const shot = (dur: number, fn: (out: Float32Array, r: Rng) => void, fadeOut = 0.04) => (r: Rng): Clip => {
  const out = seconds(dur); fn(out, r); return mono(clean(out, SR, 45, 0.001, fadeOut));
};

export const SHOTS: Record<OneShot, Recipe> = {
  sheetOpen: { takes: 3, db: -25, make: shot(1.15, (o, r) => {
    friction(o, r, { dur: 0.75, env: bell(0.35), f: (u) => lerp(1100, 3000, u), grit: 0.8, gritHz: 34, gain: 0.5 });
    friction(o, r, { t: 0.05, dur: 0.6, env: bell(0.4), f: (u) => lerp(4200, 6500, u), grit: 0.7, gritHz: 80, gain: 0.16 });
    crackle(o, r, { dur: 0.8, rate: (u) => 260 * bell(0.3)(u), lo: 900, hi: 6500, gain: 0.9 });
    air(o, r, 0.24, 0.5, 130, 420, 0.75);
    flutter(o, r, 0.5, 0.26, 17, 0.3);
    strike(o, r, TABLE, { t: 0.8, gain: 0.12, hit: 0.002 });
    friction(o, r, { t: 0.79, dur: 0.22, env: bell(0.12, 2), f: () => 1500, grit: 0.6, gain: 0.25 });
  }) },
  sheetClose: { takes: 3, db: -26, make: shot(0.8, (o, r) => {
    friction(o, r, { dur: 0.5, env: bell(0.6), f: (u) => lerp(2700, 1200, u), grit: 0.75, gritHz: 38, gain: 0.45 });
    crackle(o, r, { dur: 0.5, rate: (u) => 170 * bell(0.65)(u), lo: 900, hi: 5200, gain: 0.7 });
    air(o, r, 0.12, 0.42, 380, 140, 0.6, 0.7);
    thud(o, r, 0.47, 118, 0.3);
    friction(o, r, { t: 0.47, dur: 0.16, env: bell(0.08, 2.4), f: () => 1300, grit: 0.5, gain: 0.35 });
  }) },
  cornerCurl: { takes: 4, db: -34, make: shot(0.45, (o, r) => {
    friction(o, r, { dur: 0.36, env: bell(0.6), f: (u) => lerp(1700, 3600, u), grit: 0.9, gritHz: 45, gain: 0.3 });
    crackle(o, r, { dur: 0.36, rate: (u) => 40 + 150 * u, lo: 1400, hi: 7000, gain: 0.7 });
  }) },
  paperTap: { takes: 5, db: -31, make: shot(0.22, (o, r) => {
    strike(o, r, TABLE, { t: 0.004, gain: 0.5, hit: 0.0022, loose: 0.08 });
    strike(o, r, WOOD, { t: 0.004, gain: 0.22, hit: 0.0014, loose: 0.08 });
    friction(o, r, { t: 0.002, dur: 0.045, env: bell(0.12, 2), f: () => between(r, 1700, 2300), grit: 0.4, gain: 0.45 });
  }) },
  undo: { takes: 4, db: -30, make: shot(0.42, (o, r) => {
    friction(o, r, { dur: 0.33, env: (u) => u ** 1.6 * (u > 0.93 ? (1 - u) / 0.07 : 1), f: (u) => lerp(900, 3400, u * u), q: 1.1, grit: 0.7, gritHz: 90, gain: 0.5 });
    bubble(o, { t: 0.31, f: between(r, 640, 760), rise: 1.8, t60: 0.06, gain: 0.35 });
    crackle(o, r, { t: 0.1, dur: 0.22, rate: () => 80, lo: 2000, hi: 6000, gain: 0.35 });
  }) },
  pickTool: { takes: 4, db: -29, make: shot(0.42, (o, r) => {
    strike(o, r, STICK, { t: 0.003, gain: 0.5, loose: 0.07 });
    strike(o, r, WOOD, { t: 0.003, gain: 0.3, loose: 0.07 });
    const t = between(r, 0.075, 0.1);
    strike(o, r, STICK, { t, gain: 0.28, loose: 0.09 });
    strike(o, r, WOOD, { t, gain: 0.14, loose: 0.09 });
    friction(o, r, { t: 0.02, dur: 0.2, env: bell(0.3), f: (u) => lerp(1300, 2100, u), grit: 0.7, gritHz: 50, gain: 0.12 });
  }) },
  pageTurn: { takes: 3, db: -24, make: shot(1.5, (o, r) => {
    friction(o, r, { dur: 0.5, env: bell(0.55), f: (u) => lerp(1500, 2600, u), grit: 0.8, gritHz: 40, gain: 0.35 });
    crackle(o, r, { dur: 0.45, rate: (u) => 160 * bell(0.6)(u), lo: 1100, hi: 6000, gain: 0.55 });
    air(o, r, 0.3, 0.75, 150, 620, 0.85, 0.6);
    friction(o, r, { t: 0.35, dur: 0.65, env: bell(0.65), f: (u) => lerp(1900, 1100, u), grit: 0.4, gritHz: 18, gain: 0.3 });
    flutter(o, r, 0.72, 0.24, 21, 0.25);
    thud(o, r, 0.98, 132, 0.28);
    friction(o, r, { t: 0.97, dur: 0.34, env: bell(0.1, 2.2), f: (u) => lerp(2100, 900, u), grit: 0.6, gritHz: 50, gain: 0.45 });
    crackle(o, r, { t: 0.99, dur: 0.35, rate: (u) => 90 * (1 - u), lo: 1000, hi: 4500, gain: 0.4 });
  }) },
  bookOpen: { takes: 1, db: -24, make: shot(2.3, (o, r) => {
    creak(o, r, { t: 0.05, dur: 1.0, env: bell(0.5), rate: (u) => 34 + 46 * bell(0.55)(u), body: [[310, 7, 0.9], [740, 9, 0.5], [1480, 8, 0.22]], gain: 1.4 });
    friction(o, r, { t: 0.05, dur: 1.1, env: bell(0.5), f: (u) => lerp(500, 900, u), grit: 0.7, gritHz: 24, gain: 0.25 });
    air(o, r, 0.65, 0.8, 100, 330, 0.8, 0.65);
    thud(o, r, 1.42, 88, 0.8);
    strike(o, r, TABLE, { t: 1.424, gain: 0.4, hit: 0.003 });
    flutter(o, r, 1.44, 0.4, 15, 0.22);
    crackle(o, r, { t: 1.4, dur: 0.7, rate: (u) => 90 * (1 - u) ** 2, lo: 900, hi: 5000, gain: 0.5 });
  }) },
  bookClose: { takes: 1, db: -23, make: shot(1.5, (o, r) => {
    air(o, r, 0.02, 0.62, 420, 130, 0.8, 0.8);
    creak(o, r, { t: 0.05, dur: 0.4, env: bell(0.4), rate: () => 60, body: [[340, 7, 0.8], [810, 8, 0.4]], gain: 0.7 });
    thud(o, r, 0.6, 76, 1);
    strike(o, r, TABLE, { t: 0.603, gain: 0.7, hit: 0.003 });
    strike(o, r, WOOD, { t: 0.604, gain: 0.18, hit: 0.002 });
    friction(o, r, { t: 0.6, dur: 0.45, env: bell(0.06, 3), f: (u) => lerp(1100, 300, u), q: 0.5, grit: 0.3, gain: 0.6 });
  }) },
  coverInk: { takes: 1, db: -29, far: true, make: shot(2.4, (o, r) => {
    friction(o, r, { dur: 1.9, env: bell(0.25, 1.4), f: (u) => lerp(1500, 260, u ** 0.6), q: 0.9, grit: 0.7, gritHz: 22, gain: 0.5 });
    drops(o, r, 0.1, 1.5, 16, -1, 0.22);
    creak(o, r, { t: 0.3, dur: 1.2, env: bell(0.4), rate: (u) => lerp(26, 12, u), body: [[280, 8, 1], [620, 8, 0.4]], gain: 0.35 });
    for (const [f, g] of [[146.8, 0.12], [220, 0.1], [329.6, 0.05]] as const) ring(o, { t: 0.35, f, t60: 1.9, hit: 0.12, gain: g });
  }, 0.4) },
  breath: { takes: 3, db: -29, make: shot(1.05, (o, r) => {
    friction(o, r, { dur: 0.42, env: bell(0.7), f: (u) => lerp(420, 980, u), q: 1.2, grit: 0.25, gritHz: 12, gain: 0.55 });
    friction(o, r, { t: 0.44, dur: 0.56, env: bell(0.2, 1.3), f: (u) => lerp(780, 330, u), q: 1.1, grit: 0.25, gritHz: 12, gain: 0.7 });
    creak(o, r, { t: 0.02, dur: 0.85, env: bell(0.42), rate: (u) => 16 + 38 * bell(0.45)(u), body: [[240, 6, 0.8], [560, 8, 0.6], [1300, 7, 0.3]], gain: 0.9 });
    crackle(o, r, { dur: 0.8, rate: (u) => 60 * bell(0.45)(u), lo: 700, hi: 3500, gain: 0.45 });
  }) },
  blink: { takes: 3, db: -31, make: shot(0.3, (o, r) => {
    for (const [t, g] of [[0.004, 1], [between(r, 0.125, 0.15), 0.7]] as const) {
      strike(o, r, [[1240, 0.022, 0.8], [2380, 0.014, 0.6], [560, 0.03, 0.5]], { t, gain: 0.5 * g, hit: 0.0004, loose: 0.09 });
      friction(o, r, { t, dur: 0.016, env: bell(0.2, 2), f: () => 3600, grit: 0, gain: 0.35 * g });
      bubble(o, { t: t + 0.004, f: 900 * between(r, 0.9, 1.15), rise: 1.7, t60: 0.025, gain: 0.3 * g });
    }
  }) },
  peel: { takes: 3, db: -26, make: shot(0.75, (o, r) => {
    crackle(o, r, { dur: 0.52, rate: (u) => 60 + 520 * u ** 1.5, lo: 900, hi: 5200, ring: 0.008, gain: 1 });
    friction(o, r, { dur: 0.55, env: bell(0.75), f: (u) => lerp(900, 2700, u), grit: 0.9, gritHz: 70, gain: 0.45 });
    flutter(o, r, 0.5, 0.16, 25, 0.35);
    air(o, r, 0.36, 0.34, 160, 480, 0.6, 0.5);
  }) },
  shake: { takes: 3, db: -26, make: shot(0.8, (o, r) => {
    flutter(o, r, 0.01, 0.62, 15, 0.7);
    crackle(o, r, { dur: 0.6, rate: (u) => 120 * bell(0.4)(u), lo: 1200, hi: 6000, gain: 0.5 });
  }) },
  jump: { takes: 5, db: -29, make: shot(0.4, (o, r) => {
    friction(o, r, { dur: 0.07, env: bell(0.2, 2), f: () => between(r, 1700, 2300), grit: 0.6, gritHz: 150, gain: 0.6 });
    creak(o, r, { dur: 0.09, env: bell(0.4), rate: () => 130, body: [[420, 4, 1], [980, 5, 0.5]], gain: 0.7 });
    air(o, r, 0.03, 0.3, 260, between(r, 750, 950), 0.75, 0.35);
    crackle(o, r, { dur: 0.12, rate: () => 160, lo: 1500, hi: 6000, gain: 0.4 });
  }) },
  land: { takes: 5, db: -26, make: shot(0.42, (o, r) => {
    thud(o, r, 0.002, between(r, 112, 134), 0.65);
    friction(o, r, { t: 0.004, dur: 0.2, env: bell(0.08, 2.2), f: (u) => lerp(2200, 1100, u), grit: 0.8, gritHz: 75, gain: 0.5 });
    crackle(o, r, { t: 0.01, dur: 0.28, rate: (u) => 260 * (1 - u) ** 2, lo: 1000, hi: 5500, gain: 0.7 });
  }) },
  flap: { takes: 5, db: -26, make: shot(0.42, (o, r) => {
    air(o, r, 0, 0.3, 170, between(r, 480, 640), 1, 0.3);
    friction(o, r, { t: 0.02, dur: 0.16, env: bell(0.3, 1.6), f: (u) => lerp(1300, 2500, u), grit: 0.6, gritHz: 60, gain: 0.35 });
    strike(o, r, [[340, 0.05, 0.6], [710, 0.035, 0.5], [1530, 0.02, 0.3]], { t: 0.085, gain: 0.35, hit: 0.0015, loose: 0.1 });
    crackle(o, r, { t: 0.07, dur: 0.12, rate: () => 220, lo: 1400, hi: 6500, gain: 0.5 });
  }) },
  inkFall: { takes: 2, db: -26, far: true, make: shot(1.5, (o, r) => {
    crackle(o, r, { dur: 0.2, rate: () => 180, lo: 900, hi: 4500, gain: 0.5 });
    friction(o, r, { dur: 0.95, env: bell(0.12, 1.4), f: (u) => lerp(2300, 420, u ** 0.6), q: 1, grit: 0.8, gritHz: 28, gain: 0.55 });
    drops(o, r, 0.05, 1.1, 38, -1, 0.3);
    bubble(o, { t: 1.08, f: 210, rise: 1.6, t60: 0.16, gain: 0.3 });
  }) },
  inkReturn: { takes: 2, db: -27, far: true, make: shot(1.4, (o, r) => {
    drops(o, r, 0, 0.95, 40, 1, 0.28);
    friction(o, r, { dur: 0.98, env: (u) => bell(0.88)(u) * u, f: (u) => lerp(380, 2100, u ** 1.6), q: 1.1, grit: 0.7, gritHz: 34, gain: 0.55 });
    thud(o, r, 0.97, 172, 0.22);
    flutter(o, r, 0.96, 0.22, 24, 0.3);
  }) },
  touch: { takes: 5, db: -32, make: shot(0.32, (o, r) => {
    friction(o, r, { dur: 0.26, env: bell(0.35), f: (u) => lerp(1300, 2000, u), grit: 0.5, gritHz: 40, gain: 0.5 });
    ring(o, { t: 0.004, f: between(r, 190, 235), t60: 0.08, hit: 0.004, gain: 0.25 });
    crackle(o, r, { dur: 0.2, rate: () => 60, lo: 1800, hi: 5500, gain: 0.3 });
  }) },
  wellTouch: { takes: 1, db: -24, far: true, make: shot(1.9, (o, r) => {
    // The dried crust gives way, then water answers from below.
    crackle(o, r, { dur: 0.34, rate: (u) => 40 + 420 * u, lo: 700, hi: 3800, ring: 0.012, gain: 1 });
    creak(o, r, { dur: 0.36, env: bell(0.8), rate: (u) => 40 + 90 * u, body: [[380, 6, 1], [1050, 7, 0.5]], gain: 0.7 });
    thud(o, r, 0.36, 98, 0.55);
    for (const [t, f, g] of [[0.37, 294, 0.5], [0.52, 440, 0.26], [0.73, 587, 0.15]] as const) bubble(o, { t, f, rise: 1.5, t60: 0.34, gain: g });
    friction(o, r, { t: 0.38, dur: 1.2, env: bell(0.12, 1.5), f: (u) => lerp(500, 1500, u), q: 0.9, grit: 0.6, gritHz: 16, gain: 0.35 });
  }, 0.3) },
  reveal: { takes: 1, db: -23, far: true, make: (r) => {
    const l = seconds(5.2), rr = seconds(5.2);
    for (const o of [l, rr]) {
      friction(o, r, { dur: 5, env: bell(0.24, 0.9), f: (u) => 480 + 2300 * bell(0.35)(u), q: 0.6, grit: 0.55, gritHz: 7, gain: 0.42 });
      friction(o, r, { dur: 4.6, env: bell(0.3, 1), f: (u) => 3300 + 2600 * bell(0.4)(u), q: 0.7, grit: 0.7, gritHz: 16, gain: 0.1 });
      friction(o, r, { dur: 4, env: bell(0.16, 1.2), f: (u) => lerp(150, 330, u), q: 0.8, grit: 0.3, gritHz: 5, gain: 0.7 });
      crackle(o, r, { t: 0.2, dur: 4, rate: (u) => 46 * bell(0.3)(u), lo: 1200, hi: 6000, gain: 0.3 });
      for (let i = 0; i < 44; i++) { const u = r(); bubble(o, { t: 0.1 + u * 3.9, f: between(r, 420, 1500), rise: between(r, 1.2, 1.7), t60: between(r, 0.03, 0.12), gain: 0.13 * bell(0.35)(0.04 + u * 0.92) * r() }); }
      clean(o, SR, 60, 0.02, 0.6);
    }
    return { sr: SR, ch: [l, rr], loop: false };
  } },
  grassRustle: { takes: 5, db: -33, make: shot(0.55, (o, r) => {
    for (let i = 0; i < 4; i++) friction(o, r, { t: i * 0.07 * between(r, 0.6, 1.3), dur: between(r, 0.12, 0.25), env: bell(0.35, 1.4), f: () => 3100 * between(r, 0.97, 1.03), q: 0.8, grit: 0.8, gritHz: 55, gain: between(r, 0.2, 0.45) });
    crackle(o, r, { dur: 0.4, rate: (u) => 90 * bell(0.35)(u), lo: 1700, hi: 6000, ring: 0.01, gain: 0.55 });
    strike(o, r, [[780, 0.03, 0.4], [1630, 0.024, 0.5]], { t: between(r, 0.04, 0.16), gain: 0.16, loose: 0.15 });
  }) },
  wispDistant: { takes: 2, db: -34, far: true, make: shot(3.6, (o, r) => {
    // Hollow breath across an opening: two notes that never quite settle.
    const f1 = new Svf(SR), f2 = new Svf(SR), sway = wander(r, 1.1), puff = wander(r, 3), to = r() < 0.5 ? 0.75 : 1.125;
    for (let i = 0; i < o.length; i++) {
      const u = i / o.length;
      if ((i & 15) === 0) { const f = 440 * lerp(1, to, smooth(0.42, 0.58, u)) * (1 + 0.012 * sway()); f1.tune(f, 38); f2.tune(f * 2.98, 24); } else sway();
      const x = white(r) * bell(0.45)(u) * (0.75 + 0.35 * puff());
      o[i] = f1.run(x).bp * 1.6 + f2.run(x).bp * 0.25 + x * 0.004;
    }
  }, 0.5) },

  // Black water: a slap, the hole it leaves closing with a gulp, and what flew up coming down again.
  splash: { takes: 4, db: -26, make: shot(1.5, (o, r) => {
    friction(o, r, { dur: 0.16, env: bell(0.08, 2), f: (u) => lerp(1500, 420, u ** 0.5), q: 0.5, grit: 0.4, gritHz: 60, gain: 0.8 });
    friction(o, r, { t: 0.02, dur: 0.7, env: bell(0.12, 1.8), f: (u) => lerp(2600, 900, u), q: 0.6, grit: 0.85, gritHz: 45, gain: 0.22 });
    const t = between(r, 0.075, 0.12);
    bubble(o, { t, f: between(r, 165, 215), rise: 2.1, t60: 0.2, gain: 0.75 });
    bubble(o, { t: t + between(r, 0.05, 0.09), f: between(r, 290, 380), rise: 1.8, t60: 0.13, gain: 0.35 });
    spill(o, r, 0.12, 1.2, 70, 0.3);
  }, 0.3) },
  // Out again: water lets go of paper and runs off it.
  surface: { takes: 3, db: -29, make: shot(1.4, (o, r) => {
    friction(o, r, { dur: 0.5, env: bell(0.35, 1.2), f: (u) => lerp(380, 1500, u), q: 0.7, grit: 0.7, gritHz: 30, gain: 0.5 });
    bubble(o, { t: 0.05, f: between(r, 240, 300), rise: 1.7, t60: 0.14, gain: 0.35 });
    friction(o, r, { t: 0.2, dur: 0.8, env: bell(0.15, 1.6), f: (u) => lerp(2100, 1200, u), q: 0.8, grit: 0.95, gritHz: 38, gain: 0.2 });
    spill(o, r, 0.1, 1.2, 90, 0.36);
  }, 0.3) },
  stroke: { takes: 6, db: -33, make: shot(0.7, (o, r) => {
    const k = between(r, 0.85, 1.2);
    friction(o, r, { dur: 0.55, env: bell(0.4, 1.3), f: (u) => k * (300 + 560 * bell(0.45)(u)), q: 0.8, grit: 0.55, gritHz: 20, gain: 0.6 });
    for (let i = 0, t = 0.14; i < 3; i++, t += between(r, 0.05, 0.13)) bubble(o, { t, f: between(r, 260, 620), rise: between(r, 1.3, 1.8), t60: between(r, 0.04, 0.09), gain: between(r, 0.08, 0.26) });
  }, 0.15) },
  // Fibres sliding on fibres deep inside a trunk. The engine plays it higher the further it is bent.
  groan: { takes: 5, db: -29, low: true, make: shot(1.35, (o, r) => {
    const slow = between(r, 15, 21), lift = between(r, 1.3, 1.9), peak = between(r, 0.3, 0.65);
    creak(o, r, { dur: 1.2, env: bell(peak, 1.2), rate: (u) => slow * (1 + lift * bell(peak)(u)), body: TRUNK, gain: 1.3 });
    creak(o, r, { t: between(r, 0.1, 0.35), dur: 0.6, env: bell(0.4), rate: (u) => slow * lerp(3, 4.4, u), body: [[330, 12, 0.6], [690, 14, 0.5]], gain: 0.5 });
    crackle(o, r, { t: 0.1, dur: 0.9, rate: (u) => 26 * bell(peak)(u), lo: 500, hi: 2200, ring: 0.01, gain: 0.35 });
  }, 0.2) },
  tick: { takes: 7, db: -35, make: shot(0.3, (o, r) => {
    creak(o, r, { dur: between(r, 0.07, 0.16), env: bell(0.3, 1.5), rate: () => between(r, 38, 70), body: TRUNK, gain: 1 });
    strike(o, r, [[388, 0.06, 0.7], [760, 0.04, 0.5], [1490, 0.02, 0.25]], { t: 0.003, gain: 0.16, loose: 0.12 });
  }) },
  // A root goes in under the edge: one dry crack, the weight settles, earth runs down.
  hook: { takes: 1, db: -23, make: shot(2.1, (o, r) => {
    strike(o, r, [[176, 0.2, 1], [312, 0.15, 0.8], [545, 0.09, 0.6], [1130, 0.045, 0.45], [2240, 0.02, 0.25]], { t: 0.004, gain: 0.75, hit: 0.0008 });
    friction(o, r, { t: 0.002, dur: 0.05, env: bell(0.08, 2.4), f: () => 2100, q: 0.6, grit: 0.2, gain: 0.7 });
    crackle(o, r, { dur: 0.22, rate: (u) => 420 * (1 - u) ** 2, lo: 600, hi: 3200, ring: 0.012, gain: 0.9 });
    thud(o, r, 0.13, 84, 0.8); strike(o, r, WOOD, { t: 0.13, gain: 0.25, hit: 0.0016 });
    creak(o, r, { t: 0.2, dur: 0.75, env: bell(0.15, 1.6), rate: (u) => lerp(34, 11, u), body: TRUNK, gain: 0.9 });
    crackle(o, r, { t: 0.22, dur: 1.5, rate: (u) => 130 * bell(0.15, 1.6)(u), lo: 420, hi: 2600, ring: 0.004, gain: 0.5, pow: 1.7 });
    friction(o, r, { t: 0.2, dur: 1.4, env: bell(0.18, 1.8), f: () => 900, q: 0.5, grit: 0.95, gritHz: 90, gain: 0.16 });
  }, 0.4) },
  // Too thick to splash: it arrives, and lets itself down.
  resinDrop: { takes: 4, db: -36, make: shot(0.34, (o, r) => {
    bubble(o, { t: 0.004, f: between(r, 330, 450), rise: 1.2, t60: 0.055, gain: 0.5 });
    ring(o, { t: 0.004, f: between(r, 150, 185), t60: 0.06, hit: 0.004, gain: 0.35 });
    friction(o, r, { t: 0.006, dur: 0.2, env: bell(0.12, 2), f: (u) => lerp(1300, 520, u), q: 1, grit: 0.6, gritHz: 90, gain: 0.18 });
    bubble(o, { t: between(r, 0.09, 0.15), f: between(r, 620, 860), rise: 1.35, t60: 0.03, gain: 0.12 });
  }, 0.1) },
  // A nose the size of a door: a hitch, then everything at once, and the lips after it.
  snort: { takes: 2, db: -22, make: shot(2.4, (o, r) => {
    friction(o, r, { dur: 0.3, env: bell(0.8), f: (u) => lerp(380, 760, u), q: 1.3, grit: 0.4, gritHz: 24, gain: 0.35 });
    friction(o, r, { t: 0.31, dur: 1.5, env: bell(0.05, 1.9), f: (u) => lerp(950, 230, u ** 0.5), q: 0.55, grit: 0.5, gritHz: 30, gain: 1 });
    friction(o, r, { t: 0.31, dur: 0.9, env: bell(0.06, 2), f: () => 2700, q: 0.6, grit: 0.7, gritHz: 34, gain: 0.16 });
    creak(o, r, { t: 0.33, dur: 1.15, env: bell(0.1, 1.5), rate: (u) => lerp(31, 13, u), body: [[132, 3, 1], [286, 4, 0.7], [610, 4, 0.3]], gain: 1.5 });
    ring(o, { t: 0.31, f: 74, t60: 0.5, bend: 1.5, bendT: 0.05, hit: 0.012, gain: 0.5 });
    spill(o, r, 0.36, 0.9, 30, 0.08);
  }, 0.5) },
  eyelid: { takes: 3, db: -37, make: shot(0.42, (o, r) => {
    crackle(o, r, { dur: 0.16, rate: (u) => 150 * bell(0.5)(u), lo: 900, hi: 2600, ring: 0.004, gain: 0.35, pow: 2 });
    friction(o, r, { dur: 0.3, env: bell(0.35, 1.4), f: (u) => lerp(520, 980, u), q: 1.4, grit: 0.7, gritHz: 45, gain: 0.35 });
    for (const t of [0.05, between(r, 0.1, 0.15), between(r, 0.18, 0.24)]) bubble(o, { t, f: between(r, 700, 1150), rise: 1.6, t60: 0.028, gain: between(r, 0.12, 0.3) });
  }, 0.1) },

  // Far off between the trunks. Low and round, five soft notes that lean on the second, two or three times over.
  pigeon: { takes: 3, db: -39, far: true, low: true, make: shot(8.2, (o, r) => {
    const f = between(r, 372, 418), times = r() < 0.5 ? 2 : 3;
    for (let k = 0, t = 0.05; k < times; k++) {
      for (const [d, a, b, g, gap] of [[0.2, 0.95, 1, 0.5, 0.07], [0.56, 1.07, 1, 1, 0.12], [0.46, 1, 0.95, 0.8, 0.2], [0.24, 0.97, 0.99, 0.6, 0.06], [0.32, 1, 0.93, 0.62, 0.42]] as const) {
        coo(o, r, t, d * between(r, 0.92, 1.08), f * a, f * b, g * (1 - 0.12 * k)); t += d + gap * between(r, 0.85, 1.25);
      }
    }
  }, 0.4) },
  twig: { takes: 4, db: -40, far: true, make: shot(0.9, (o, r) => {
    const k = between(r, 0.8, 1.25);
    strike(o, r, [[640 * k, 0.05, 0.7], [1380 * k, 0.03, 1], [2650 * k, 0.014, 0.5]], { t: 0.004, gain: 0.6, hit: 0.0004, loose: 0.1 });
    crackle(o, r, { dur: 0.09, rate: () => 240, lo: 900, hi: 3600, ring: 0.008, gain: 0.7 });
    friction(o, r, { t: between(r, 0.12, 0.3), dur: 0.4, env: bell(0.3, 1.5), f: () => 1500, q: 0.7, grit: 0.9, gritHz: 50, gain: 0.12 });
  }, 0.1) },
  // A cone on its way down from branch to branch.
  cone: { takes: 3, db: -40, far: true, make: shot(1.9, (o, r) => {
    let t = 0.01;
    for (let i = 0, n = 3 + Math.floor(r() * 3); i < n; i++) { strike(o, r, [[470, 0.05, 1], [930, 0.035, 0.7], [1840, 0.016, 0.3]], { t, gain: between(r, 0.2, 0.55), loose: 0.2 }); crackle(o, r, { t, dur: 0.08, rate: () => 90, lo: 1200, hi: 3800, gain: 0.3 }); t += between(r, 0.16, 0.38) * (1 - 0.09 * i); }
    thud(o, r, t, 128, 0.4);
  }, 0.1) },
  // A beak on a dead tree, far away.
  knock: { takes: 3, db: -42, far: true, make: shot(1.2, (o, r) => {
    const f = between(r, 0.85, 1.2), n = 9 + Math.floor(r() * 6);
    for (let i = 0, t = 0.005; i < n; i++, t += lerp(0.062, 0.045, i / n)) strike(o, r, [[520 * f, 0.05, 1], [1090 * f, 0.03, 0.7], [2100 * f, 0.012, 0.25]], { t, gain: 0.5 * Math.sin((Math.PI * (i + 1.2)) / (n + 1.4)), loose: 0.02 });
  }, 0.1) },
  // ---- The night. ----
  // A stone of light: ink running out into a surface, and the surface found.
  stoneLit: { takes: 3, db: -34, midi: 81, make: shot(1.6, (o, r) => {
    glassy(o, r, 0.03, 880, 1.5, 0.5, 0.03);
    friction(o, r, { dur: 0.4, env: bell(0.5), f: (u) => lerp(900, 3000, u), q: 1, grit: 0.7, gritHz: 40, gain: 0.07 });
    for (let i = 0; i < 3; i++) bubble(o, { t: between(r, 0.01, 0.2), f: between(r, 900, 1900), rise: 1.5, t60: 0.035, gain: between(r, 0.03, 0.07) });
  }, 0.3) },
  // And lost: the note sinks as it goes, and the ink runs back.
  stoneGone: { takes: 3, db: -38, midi: 81, make: shot(1, (o, r) => {
    ring(o, { f: 872, t60: 0.75, gain: 0.4, hit: 0.03, bend: 1.03, bendT: 0.16 }); ring(o, { f: 1750, t60: 0.3, gain: 0.06, hit: 0.02, bend: 1.03, bendT: 0.16 });
    friction(o, r, { t: 0.02, dur: 0.7, env: bell(0.2, 1.5), f: (u) => lerp(2300, 600, u ** 0.6), q: 1, grit: 0.8, gritHz: 30, gain: 0.11 });
    drops(o, r, 0.1, 0.6, 6, -1, 0.05);
  }, 0.2) },
  pluck: { takes: 4, db: -34, midi: 81, make: shot(1.5, (o, r) => { silk(o, r, 0.002, 880, 1.35, 0.6); }, 0.3) },
  // Fibres of silk sliding on each other. The engine plays it higher the nearer it is to giving way.
  threadCreak: { takes: 6, db: -38, make: shot(0.75, (o, r) => {
    const slow = between(r, 26, 38), peak = between(r, 0.35, 0.7);
    creak(o, r, { dur: between(r, 0.4, 0.68), env: bell(peak, 1.2), rate: (u) => slow * (1 + 1.3 * bell(peak)(u)), body: [[720, 10, 0.5], [1420, 13, 0.9], [2650, 12, 0.5]], gain: 1 });
    crackle(o, r, { dur: 0.55, rate: (u) => 30 * bell(peak)(u), lo: 1500, hi: 4200, ring: 0.005, gain: 0.3 });
  }, 0.1) },
  // One dry tick, the tension runs out both ways, and the ends float down.
  threadSnap: { takes: 2, db: -27, make: shot(1.7, (o, r) => {
    strike(o, r, [[1310, 0.05, 0.8], [2480, 0.03, 1], [4100, 0.014, 0.5]], { t: 0.003, gain: 0.5, hit: 0.0003 });
    ring(o, { t: 0.004, f: 392, t60: 0.32, gain: 0.26, hit: 0.001, bend: 1.3, bendT: 0.02 }); ring(o, { t: 0.02, f: 294, t60: 0.28, gain: 0.16, hit: 0.002, bend: 1.25, bendT: 0.03 });
    friction(o, r, { t: 0.01, dur: 0.5, env: bell(0.08, 1.8), f: (u) => lerp(4200, 700, u ** 0.5), q: 1.3, grit: 0.5, gritHz: 40, gain: 0.28 });
    friction(o, r, { t: 0.3, dur: 1.2, env: bell(0.3, 1.2), f: (u) => lerp(1700, 1100, u), q: 0.8, grit: 0.9, gritHz: 22, gain: 0.07 });
  }, 0.4) },
  threadMend: { takes: 2, db: -34, midi: 81, make: shot(2.1, (o, r) => {
    friction(o, r, { dur: 1, env: bell(0.75), f: (u) => lerp(1200, 3600, u), q: 1.4, grit: 0.8, gritHz: 26, gain: 0.1 });
    [[0.35, 440, 0.24], [0.62, 659.3, 0.28], [0.95, 880, 0.5]].forEach(([t, f, g]) => silk(o, r, t!, f!, 1, g!));
  }, 0.4) },
  // A curtain of soft wet arms gathering itself up: many small mouths letting go, and water let past.
  shyOpen: { takes: 2, db: -30, low: true, make: shot(2.6, (o, r) => {
    friction(o, r, { dur: 2.3, env: bell(0.4, 1.2), f: (u) => lerp(260, 620, u), q: 1.1, grit: 0.7, gritHz: 11, gain: 0.55 });
    for (let t = 0.05; t < 1.9; t += between(r, 0.05, 0.16)) bubble(o, { t, f: between(r, 230, 420) * (1 + 0.5 * t), rise: between(r, 1.15, 1.5), t60: between(r, 0.05, 0.11), gain: between(r, 0.05, 0.2) * bell(0.35)(0.04 + t / 2) });
    creak(o, r, { t: 0.1, dur: 1.7, env: bell(0.4), rate: (u) => 12 + 14 * bell(0.5)(u), body: [[210, 5, 1], [470, 6, 0.5]], gain: 0.35 });
  }, 0.5) },
  shyClose: { takes: 2, db: -31, low: true, make: shot(1.9, (o, r) => {
    friction(o, r, { dur: 1.6, env: bell(0.3, 1.3), f: (u) => lerp(640, 230, u), q: 1, grit: 0.6, gritHz: 12, gain: 0.6 });
    for (let t = 0.05; t < 1.2; t += between(r, 0.06, 0.17)) bubble(o, { t, f: between(r, 300, 520) * (1 - 0.35 * t), rise: between(r, 0.72, 0.9), t60: between(r, 0.05, 0.1), gain: between(r, 0.05, 0.16) });
    ring(o, { t: 0.95, f: 128, t60: 0.3, hit: 0.03, bend: 1.3, bendT: 0.06, gain: 0.35 });
  }, 0.4) },
  // Small ones first, and the big one that held them back.
  bubbles: { takes: 5, db: -35, low: true, make: shot(1.5, (o, r) => {
    for (let i = 0, t = 0.01, n = 4 + Math.floor(r() * 6); i < n && t < 1.15; i++, t += between(r, 0.05, 0.19)) bubble(o, { t, f: between(r, 260, 760) * (1 + 0.3 * t), rise: between(r, 1.25, 1.7), t60: between(r, 0.05, 0.13), gain: between(r, 0.1, 0.5) * (1 - 0.5 * t) });
    friction(o, r, { dur: 1.1, env: bell(0.3, 1.4), f: () => 380, q: 1, grit: 0.7, gritHz: 16, gain: 0.07 });
  }, 0.3) },
  mothBrush: { takes: 5, db: -36, make: shot(0.5, (o, r) => {
    flutter(o, r, 0.01, between(r, 0.26, 0.4), between(r, 24, 31), 0.45);
    friction(o, r, { dur: 0.36, env: bell(0.4), f: () => between(r, 1500, 1700), q: 0.6, grit: 0.9, gritHz: 27, gain: 0.25 });
  }, 0.1) },
  // Finger tips as wide as a table, put down one after another on a sheet that gives.
  handSet: { takes: 4, db: -25, low: true, make: shot(1.3, (o, r) => {
    for (let i = 0, t = 0.004; i < 4; i++, t += between(r, 0.035, 0.085)) thud(o, r, t, between(r, 92, 128), between(r, 0.4, 0.75) * (i ? 0.75 : 1));
    friction(o, r, { t: 0.01, dur: 0.75, env: bell(0.12, 1.8), f: (u) => lerp(900, 380, u), q: 0.5, grit: 0.75, gritHz: 24, gain: 0.55 });
    crackle(o, r, { t: 0.02, dur: 0.9, rate: (u) => 110 * (1 - u) ** 2, lo: 500, hi: 2600, ring: 0.008, gain: 0.45 });
    air(o, r, 0, 0.3, 110, 300, 0.5, 0.2);
  }, 0.3) },
  // A line is taken off the paper: five rubs, each with less left to take, and the crumbs are brushed aside.
  rubOut: { takes: 3, db: -27, make: shot(1.9, (o, r) => {
    let t = 0.01;
    for (let i = 0; i < 5; i++) {
      const d = between(r, 0.13, 0.17) + 0.012 * i, g = 1 - 0.13 * i;
      friction(o, r, { t, dur: d, env: bell(0.5, 0.8), f: (u) => (i % 2 ? 1 : 1.18) * (430 + 260 * Math.sin(Math.PI * u)), q: 1.4, grit: 0.45, gritHz: 90, gain: 0.8 * g });
      scribble(o, r, t, d, 2100 - 230 * i, 0.26 * g * g);
      t += d * 0.95;
    }
    crackle(o, r, { t: 0.1, dur: 1, rate: (u) => 90 * bell(0.45)(u), lo: 500, hi: 1900, ring: 0.007, gain: 0.5, pow: 1.8 });
    friction(o, r, { t: t + 0.18, dur: 0.5, env: bell(0.35, 1.4), f: (u) => lerp(1500, 2300, u), q: 0.7, grit: 0.8, gritHz: 60, gain: 0.14 });
  }, 0.25) },
  // Every line finds its way home: pencil strokes from all sides, longer and calmer, and a last one that closes.
  linesBack: { takes: 1, db: -28, far: true, make: shot(3.4, (o, r) => {
    for (let i = 0; i < 17; i++) { const u = i / 17; scribble(o, r, 2.3 * u ** 1.15 + between(r, 0, 0.05), between(r, 0.1, 0.2) + 0.22 * u, between(r, 1300, 2700), between(r, 0.1, 0.28) * (0.5 + 0.6 * Math.sin(Math.PI * (0.15 + 0.7 * u)))); }
    friction(o, r, { dur: 2.9, env: (u) => bell(0.8)(u) * u, f: (u) => lerp(300, 1100, u), q: 0.9, grit: 0.6, gritHz: 14, gain: 0.16 });
    drops(o, r, 0.1, 2.5, 30, 1, 0.14);
    scribble(o, r, 2.62, 0.46, 1500, 0.34);
    thud(o, r, 2.98, 150, 0.14);
  }, 0.4) },
  // Nobody has seen it yet.
  owl: { takes: 3, db: -41, far: true, low: true, make: shot(5.6, (o, r) => {
    const f = between(r, 318, 356);
    coo(o, r, 0.05, 0.85, f * 1.05, f, 0.9);
    if (r() < 0.7) { let t = between(r, 2.1, 2.7); for (const d of [0.16, 0.2, 0.9]) { coo(o, r, t, d, f * 1.04, f * (d > 0.5 ? 0.97 : 1), d > 0.5 ? 0.85 : 0.5); t += d + between(r, 0.07, 0.14); } }
  }, 0.4) },
  drip: { takes: 5, db: -41, far: true, make: shot(0.8, (o, r) => {
    const f = between(r, 780, 1500);
    bubble(o, { t: 0.004, f, rise: 1.25, t60: 0.1, gain: 0.5 }); ring(o, { t: 0.004, f: f * 2.4, t60: 0.02, gain: 0.1, hit: 0.0004 });
    if (r() < 0.5) bubble(o, { t: between(r, 0.14, 0.34), f: f * between(r, 1.15, 1.5), rise: 1.3, t60: 0.06, gain: 0.16 });
  }, 0.2) },
  // Something the size of a hill makes itself comfortable, far below.
  settle: { takes: 3, db: -39, far: true, low: true, make: shot(3, (o, r) => {
    const k = between(r, 0.88, 1.15);
    creak(o, r, { dur: 2.5, env: bell(0.35, 1.3), rate: (u) => 9 + 8 * bell(0.4)(u), body: [[132 * k, 8, 1], [214 * k, 10, 0.8], [361 * k, 11, 0.4]], gain: 1 });
    friction(o, r, { t: 0.1, dur: 2.6, env: bell(0.4, 1.3), f: (u) => lerp(210, 150, u), q: 1.4, grit: 0.5, gritHz: 7, gain: 0.5 });
  }, 0.6) },
  // ---- The last page. Everything here is as big as a house, and careful. ----
  // A sheet the size of a wall bends at the neck.
  giantTurn: { takes: 2, db: -29, low: true, make: shot(3.6, (o, r) => {
    const k = between(r, 0.92, 1.1);
    creak(o, r, { t: 0.1, dur: 2.9, env: bell(0.45, 1.2), rate: (u) => 7 + 15 * bell(0.5)(u), body: [[148 * k, 5, 0.8], [318 * k, 7, 1], [690 * k, 8, 0.45]], gain: 1.1 });
    friction(o, r, { dur: 3.1, env: bell(0.45, 1.1), f: (u) => lerp(420, 900, bell(0.5)(u)), q: 0.7, grit: 0.7, gritHz: 9, gain: 0.3 });
    crackle(o, r, { t: 0.2, dur: 2.7, rate: (u) => 90 * bell(0.45)(u), lo: 380, hi: 2400, ring: 0.014, gain: 0.5 });
    air(o, r, 0.3, 2.4, 90, 210, 0.5);
  }, 0.5) },
  giantBreath: { takes: 2, db: -33, low: true, make: shot(4.6, (o, r) => {
    const t = between(r, 1.55, 1.75);
    lung(o, r, 0, t, 1, 0.9); lung(o, r, t + 0.22, 2.5, -1, 1);
    crackle(o, r, { t: 0.3, dur: 1.4, rate: () => 9, lo: 300, hi: 1100, ring: 0.012, gain: 0.16 });
  }, 0.6) },
  // Wet lines as wide as paths: light runs along them.
  gleam: { takes: 1, db: -33, far: true, make: shot(2.6, (o, r) => {
    // D, A, E, A: the hollow chord of the whole book, far up.
    for (const [t, f, g] of [[0.1, 587.3, 0.3], [0.32, 880, 0.3], [0.56, 1318.5, 0.26], [0.84, 1760, 0.2]] as const) glassy(o, r, t, f, 1.7, g, 0.09);
    friction(o, r, { dur: 1.7, env: bell(0.5), f: (u) => lerp(1100, 3800, u), q: 1.2, grit: 0.7, gritHz: 22, gain: 0.09 });
    drops(o, r, 0.05, 1.1, 9, 1, 0.05);
  }, 0.5) },
  // Two lids, each as heavy as a blanket: they meet, and let go.
  giantBlink: { takes: 2, db: -28, make: shot(0.95, (o, r) => {
    for (const [t, k, g] of [[0.01, 1, 0.9], [between(r, 0.3, 0.35), 1.2, 1]] as const) {
      ring(o, { t, f: 104 * k, t60: 0.2, hit: 0.005, bend: 1.5, bendT: 0.018, gain: 0.5 * g });
      strike(o, r, [[228 * k, 0.085, 0.8], [455 * k, 0.05, 0.55], [930 * k, 0.024, 0.28]], { t, gain: 0.55 * g, hit: 0.0025, loose: 0.03 });
      friction(o, r, { t, dur: 0.13, env: bell(0.18, 1.8), f: (u) => lerp(1100, 520, u), q: 0.8, grit: 0.4, gritHz: 50, gain: 0.35 * g });
      bubble(o, { t: t + 0.02, f: 330 * k, rise: 1.6, t60: 0.07, gain: 0.22 * g });
    }
  }, 0.2) },
  // It takes the note the piano left hanging, far down, and carries it home: G sharp, F sharp. Nobody has sung that note in twelve pages.
  giantVoice: { takes: 1, db: -20, low: true, make: shot(7, (o, r) => {
    sing(o, r, 0, { dur: 6.9, hz: [[0, 100], [0.3, 103.8], [0.52, 103.8], [0.78, 92.5], [5, 92.5], [6.9, 90.5]], mouth: [[0, 0], [0.45, 0.6], [1.3, 2.5], [2.6, 2.9], [4.4, 1.2], [6, 0]], loud: [[0, 0], [0.35, 0.4], [0.8, 0.75], [1.8, 1], [3.2, 0.85], [6.9, 0]] });
    lung(o, r, 4.8, 2, -1, 0.05);
  }, 0.4) },
  // Three things it can say: yes, oh, and the one that is only content.
  giantHum: { takes: 3, db: -27, low: true, midi: 42, make: shot(2.5, (o, r) => {
    const say = Math.floor(r() * 6) % 3, f = 92.5;
    sing(o, r, 0, say === 0 ? { dur: 1.5, hz: [[0, f * 0.84], [0.45, f], [1.5, f]], mouth: [[0, 0], [0.6, 1.6], [1.5, 0.2]], loud: [[0, 0], [0.4, 1], [1.5, 0]] }
      : say === 1 ? { dur: 1.9, hz: [[0, f * 0.97], [0.3, f], [0.95, f * 1.122], [1.2, f * 1.122], [1.9, f]], mouth: [[0, 0.4], [0.8, 2.5], [1.9, 0]], loud: [[0, 0], [0.35, 0.8], [0.9, 1], [1.9, 0]] }
      : { dur: 2.4, hz: [[0, f * 1.02], [0.5, f], [2, f], [2.4, f * 0.95]], mouth: [[0, 0], [1, 0.5], [2.4, 0]], loud: [[0, 0], [0.6, 1], [2.4, 0]] });
  }, 0.3) },
  // The hand sets off, a wall of paper through still air; and comes to rest again.
  palmUp: { takes: 2, db: -31, low: true, make: shot(3.2, (o, r) => {
    air(o, r, 0, 2.9, 110, 430, 0.9, 0.6);
    friction(o, r, { t: 0.05, dur: 2.5, env: bell(0.4, 1.1), f: (u) => lerp(380, 1050, u), q: 0.8, grit: 0.8, gritHz: 7, gain: 0.2 });
    creak(o, r, { t: 0.02, dur: 1.1, env: bell(0.3, 1.3), rate: (u) => lerp(11, 24, u), body: [[176, 5, 0.8], [372, 7, 0.9], [760, 7, 0.35]], gain: 0.55 });
    crackle(o, r, { dur: 2.2, rate: (u) => 50 * bell(0.3)(u), lo: 400, hi: 2200, ring: 0.01, gain: 0.35 });
  }, 0.5) },
  palmDown: { takes: 2, db: -32, low: true, make: shot(3, (o, r) => {
    air(o, r, 0, 2.3, 390, 120, 0.9, 0.5);
    friction(o, r, { dur: 2.2, env: bell(0.45, 1.1), f: (u) => lerp(900, 360, u), q: 0.8, grit: 0.8, gritHz: 7, gain: 0.18 });
    thud(o, r, 2.15, between(r, 86, 98), 0.5);
    friction(o, r, { t: 2.15, dur: 0.6, env: bell(0.1, 2), f: (u) => lerp(1000, 420, u), q: 0.6, grit: 0.7, gritHz: 30, gain: 0.3 });
  }, 0.4) },
  // Cotton wool and torn tissue: one pushes, and something shifts inside.
  cloudTouch: { takes: 4, db: -32, make: shot(1.1, (o, r) => {
    air(o, r, 0, 0.8, 180, between(r, 420, 560), 0.9, 0.3);
    friction(o, r, { t: 0.02, dur: 0.6, env: bell(0.25, 1.5), f: (u) => lerp(1700, 1000, u), q: 0.6, grit: 0.75, gritHz: 26, gain: 0.22 });
    ring(o, { t: 0.02, f: between(r, 150, 176), t60: 0.3, hit: 0.02, bend: 1.12, bendT: 0.06, gain: 0.25 });
    drops(o, r, 0.15, 0.55, 4, 1, 0.07);
  }, 0.25) },
  // Somebody in the crowd looks up: an edge of paper flips, and a small note that means you.
  chosen: { takes: 4, db: -31, midi: 74, make: shot(1.5, (o, r) => {
    friction(o, r, { dur: 0.14, env: bell(0.35, 1.5), f: (u) => lerp(1300, 2800, u), q: 0.9, grit: 0.7, gritHz: 90, gain: 0.3 });
    crackle(o, r, { dur: 0.12, rate: () => 120, lo: 1500, hi: 5000, gain: 0.3 });
    ring(o, { t: 0.09, f: 587.3, t60: 1.2, hit: 0.004, gain: 0.34 }); ring(o, { t: 0.09, f: 589, t60: 0.9, hit: 0.006, gain: 0.2, phase: 1 });
    ring(o, { t: 0.09, f: 587.3 * 3.02, t60: 0.25, hit: 0.002, gain: 0.05 });
  }, 0.3) },
  // All of it at once, both covers and everything between them, over on its face.
  bookTurn: { takes: 1, db: -23, make: shot(2.6, (o, r) => {
    friction(o, r, { dur: 0.7, env: bell(0.6), f: (u) => lerp(420, 800, u), q: 0.7, grit: 0.7, gritHz: 26, gain: 0.35 });
    creak(o, r, { t: 0.1, dur: 0.9, env: bell(0.5), rate: (u) => 30 + 34 * bell(0.5)(u), body: [[260, 7, 0.9], [610, 9, 0.5], [1300, 8, 0.2]], gain: 1 });
    air(o, r, 0.45, 1, 95, 340, 0.95, 0.65);
    flutter(o, r, 0.95, 0.4, 13, 0.22);
    thud(o, r, 1.52, 70, 1); strike(o, r, TABLE, { t: 1.523, gain: 0.75, hit: 0.0035 });
    friction(o, r, { t: 1.52, dur: 0.7, env: bell(0.07, 2.6), f: (u) => lerp(1000, 280, u), q: 0.5, grit: 0.4, gain: 0.55 });
    thud(o, r, 1.72, 104, 0.25);
  }, 0.3) },
  // A strip of paper slides out from between two others.
  slip: { takes: 3, db: -32, make: shot(0.6, (o, r) => {
    friction(o, r, { dur: 0.42, env: bell(0.6, 1.2), f: (u) => lerp(1400, 3100, u), q: 0.9, grit: 0.65, gritHz: 70, gain: 0.45 });
    crackle(o, r, { t: 0.3, dur: 0.16, rate: () => 130, lo: 1500, hi: 5500, gain: 0.35 });
    strike(o, r, [[380, 0.03, 0.6], [860, 0.02, 0.4]], { t: 0.41, gain: 0.16, hit: 0.0015, loose: 0.1 });
  }, 0.1) },
};

/** Footsteps: the ground answers (one clip), and the weight answers (thump, mixed in by mass). */
export const STEP_TAKES = 7;
const step = (dur: number, fn: (o: Float32Array, r: Rng) => void): Recipe['make'] => shot(dur, (o, r) => {
  fn(o, r);
  // Every creature is paper: the foot itself always whispers.
  friction(o, r, { t: 0.002, dur: 0.05, env: bell(0.2, 1.6), f: () => between(r, 2300, 2600), grit: 0.5, gritHz: 120, gain: 0.12 });
});
export const STEPS: Record<Surface, Recipe> = {
  sand: { takes: STEP_TAKES, db: -32, make: step(0.34, (o, r) => {
    friction(o, r, { dur: between(r, 0.15, 0.2), env: bell(0.22, 1.5), f: (u) => lerp(1500, 850, u), q: 0.6, grit: 0.75, gritHz: 130, gain: 0.7 });
    friction(o, r, { t: 0.05, dur: 0.22, env: bell(0.2, 2), f: () => 4300, q: 0.7, grit: 0.95, gritHz: 220, gain: 0.16 });
    crackle(o, r, { t: 0.01, dur: 0.2, rate: (u) => 900 * bell(0.2)(u), lo: 2200, hi: 7500, ring: 0.0015, gain: 0.5, pow: 1.8 });
  }) },
  rock: { takes: STEP_TAKES, db: -32, make: step(0.22, (o, r) => {
    strike(o, r, [[430, 0.028, 0.7], [1180, 0.02, 0.8], [2350, 0.012, 0.6], [3900, 0.007, 0.3]], { t: 0.003, gain: 0.5, hit: 0.0005, loose: 0.13 });
    friction(o, r, { t: 0.003, dur: 0.05, env: bell(0.1, 2), f: () => 2600, grit: 0.5, gritHz: 200, gain: 0.35 });
    if (r() < 0.6) strike(o, r, [[2900, 0.012, 0.6], [4700, 0.008, 0.4]], { t: between(r, 0.04, 0.1), gain: 0.14, loose: 0.2 });
  }) },
  grass: { takes: STEP_TAKES, db: -33, make: step(0.36, (o, r) => {
    friction(o, r, { dur: 0.24, env: bell(0.3, 1.4), f: (u) => lerp(2100, 3300, u), q: 0.7, grit: 0.85, gritHz: 70, gain: 0.5 });
    friction(o, r, { dur: 0.1, env: bell(0.2, 2), f: () => 480, q: 0.7, grit: 0.4, gain: 0.45 });
    crackle(o, r, { t: 0.02, dur: 0.24, rate: () => 110, lo: 1500, hi: 5500, ring: 0.009, gain: 0.45 });
  }) },
  paper: { takes: STEP_TAKES, db: -32, make: step(0.26, (o, r) => {
    strike(o, r, [[185, 0.05, 0.9], [410, 0.035, 0.6], [870, 0.02, 0.35]], { t: 0.002, gain: 0.4, hit: 0.0016, loose: 0.1 });
    friction(o, r, { dur: 0.11, env: bell(0.15, 1.8), f: (u) => lerp(2400, 1500, u), grit: 0.7, gritHz: 100, gain: 0.45 });
    crackle(o, r, { dur: 0.16, rate: (u) => 220 * (1 - u), lo: 1300, hi: 6000, gain: 0.55 });
  }) },
  // Bare paper, and nothing under it: the one sound there is.
  blank: { takes: STEP_TAKES, db: -33, make: step(0.3, (o, r) => {
    strike(o, r, [[152, 0.07, 1], [318, 0.045, 0.6], [690, 0.022, 0.25]], { t: 0.002, gain: 0.42, hit: 0.0028, loose: 0.08 });
    friction(o, r, { dur: between(r, 0.1, 0.15), env: bell(0.2, 1.7), f: (u) => lerp(1900, 1200, u), q: 0.7, grit: 0.55, gritHz: 90, gain: 0.34 });
    crackle(o, r, { t: 0.01, dur: 0.16, rate: (u) => 90 * (1 - u), lo: 900, hi: 3600, ring: 0.008, gain: 0.4 });
  }) },
  // Hollow: the trunk answers from inside, a moment after the foot.
  wood: { takes: STEP_TAKES, db: -31, make: step(0.36, (o, r) => {
    strike(o, r, WOOD, { t: 0.002, gain: 0.42, hit: 0.0014, loose: 0.07 });
    strike(o, r, [[134, 0.19, 1], [219, 0.14, 0.6]], { t: 0.007, gain: 0.42, hit: 0.004, loose: 0.05 });
    friction(o, r, { dur: 0.07, env: bell(0.15, 2), f: () => 1250, grit: 0.6, gritHz: 90, gain: 0.25 });
    if (r() < 0.3) crackle(o, r, { t: 0.05, dur: 0.12, rate: () => 60, lo: 800, hi: 2600, gain: 0.4 });
  }) },
  moss: { takes: STEP_TAKES, db: -34, make: step(0.34, (o, r) => {
    friction(o, r, { dur: between(r, 0.16, 0.22), env: bell(0.25, 1.6), f: (u) => lerp(520, 270, u), q: 0.5, grit: 0.35, gritHz: 40, gain: 0.8 });
    friction(o, r, { t: 0.02, dur: 0.2, env: bell(0.3, 1.5), f: () => 1700, q: 0.6, grit: 0.9, gritHz: 60, gain: 0.16 });
    crackle(o, r, { t: 0.02, dur: 0.2, rate: () => 45, lo: 700, hi: 2800, ring: 0.007, gain: 0.35 });
    // Now and then there is something under the moss.
    if (r() < 0.3) strike(o, r, STICK, { t: between(r, 0.03, 0.09), gain: 0.07, loose: 0.2 });
  }) },
  // Thick skin over something that is breathing: a slack drum with fur on it.
  hide: { takes: STEP_TAKES, db: -34, make: step(0.4, (o, r) => {
    for (const [f, t60, g] of [[104, 0.17, 0.7], [167, 0.12, 0.5], [262, 0.07, 0.25]] as const) ring(o, { t: 0.003, f: f * between(r, 0.94, 1.07), t60, bend: 1.12, bendT: 0.03, hit: 0.006, gain: g });
    friction(o, r, { dur: 0.24, env: bell(0.25, 1.5), f: (u) => lerp(1100, 700, u), q: 0.6, grit: 0.7, gritHz: 80, gain: 0.32 });
  }) },
  // The bottom of the lake, heard through the water.
  mud: { takes: STEP_TAKES, db: -36, make: shot(0.5, (o, r) => {
    thud(o, r, 0.004, between(r, 92, 110), 0.4);
    friction(o, r, { dur: 0.32, env: bell(0.2, 1.7), f: (u) => lerp(420, 210, u), q: 0.8, grit: 0.4, gritHz: 24, gain: 0.7 });
    for (let i = 0, t = between(r, 0.08, 0.16); i < 2; i++, t += between(r, 0.05, 0.12)) bubble(o, { t, f: between(r, 300, 560), rise: 1.4, t60: 0.06, gain: between(r, 0.06, 0.2) });
  }, 0.12) },
  // Lets go reluctantly, thread by thread, and is pressed on again.
  resin: { takes: STEP_TAKES, db: -34, make: shot(0.42, (o, r) => {
    const t = between(r, 0.13, 0.19);
    creak(o, r, { dur: t, env: bell(0.7), rate: (u) => lerp(60, 190, u * u), body: [[380, 4, 0.8], [860, 5, 0.5], [1700, 5, 0.2]], gain: 0.8 });
    crackle(o, r, { dur: t, rate: (u) => 50 + 260 * u * u, lo: 700, hi: 2900, ring: 0.005, gain: 0.45, pow: 1.7 });
    bubble(o, { t, f: between(r, 420, 560), rise: 1.5, t60: 0.04, gain: 0.3 });
    ring(o, { t: t + 0.05, f: between(r, 140, 170), t60: 0.08, hit: 0.004, gain: 0.35 });
    friction(o, r, { t: t + 0.045, dur: 0.14, env: bell(0.15, 2), f: () => 620, q: 0.7, grit: 0.4, gain: 0.35 });
  }, 0.08) },
  // Deeper down there is only the weight, and the cloud it raises.
  deep: { takes: STEP_TAKES, db: -36, low: true, make: shot(0.6, (o, r) => {
    thud(o, r, 0.01, between(r, 84, 98), 0.5);
    friction(o, r, { dur: 0.5, env: bell(0.25, 1.5), f: (u) => lerp(330, 170, u), q: 0.9, grit: 0.35, gritHz: 14, gain: 0.8 });
    if (r() < 0.4) bubble(o, { t: between(r, 0.12, 0.25), f: between(r, 240, 400), rise: 1.4, t60: 0.08, gain: 0.12 });
  }, 0.2) },
  // Light carries one the way thin ice does.
  lit: { takes: STEP_TAKES, db: -34, make: step(0.34, (o, r) => {
    strike(o, r, [[1180, 0.13, 0.5], [2390, 0.07, 0.4], [3960, 0.03, 0.2], [310, 0.05, 0.6]], { t: 0.002, gain: 0.32, hit: 0.0025, loose: 0.05 });
    bubble(o, { t: between(r, 0.02, 0.05), f: between(r, 700, 1100), rise: 1.3, t60: 0.03, gain: 0.1 });
  }) },
  thread: { takes: STEP_TAKES, db: -38, make: step(0.16, (o, r) => {
    strike(o, r, [[640, 0.03, 0.6], [1510, 0.02, 0.6], [2900, 0.01, 0.3]], { t: 0.002, gain: 0.3, hit: 0.001, loose: 0.12 });
  }) },
};
export const THUMP: Recipe = { takes: STEP_TAKES, db: -27, make: shot(0.3, (o, r) => {
  thud(o, r, 0.002, between(r, 86, 104), 0.8);
  ring(o, { t: 0.002, f: between(r, 178, 205), t60: 0.07, hit: 0.0022, gain: 0.35 });
}) };
