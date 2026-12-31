// The foley table: paper, wood, felt, water, breath. Each take is rendered once, from a seed.
import { lerp, smooth } from '../core/math';
import type { Rng } from '../core/rng';
import type { OneShot, Surface } from './api';
import { bell, between, bubble, clean, crackle, creak, friction, mono, ring, seconds, strike, Svf, SR, wander, white, type Clip } from './dsp';

/** db: loudness of the loudest moment. far: heard in the room rather than at the hand. */
export type Recipe = { takes: number; db: number; far?: boolean; make: (r: Rng) => Clip };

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
  groan: { takes: 5, db: -29, make: shot(1.35, (o, r) => {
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
  pigeon: { takes: 3, db: -39, far: true, make: shot(8.2, (o, r) => {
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
};
export const THUMP: Recipe = { takes: STEP_TAKES, db: -27, make: shot(0.3, (o, r) => {
  thud(o, r, 0.002, between(r, 86, 104), 0.8);
  ring(o, { t: 0.002, f: between(r, 178, 205), t60: 0.07, hit: 0.0022, gain: 0.35 });
}) };
