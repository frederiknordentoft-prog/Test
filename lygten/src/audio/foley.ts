// The foley table: wood, earth, water, glass, breath. Each take is rendered once, from a seed. Nothing here beeps.
import { lerp, smooth } from '../core/math';
import type { Rng } from '../core/rng';
import { bell, between, bubble, clean, crackle, creak, friction, mono, ring, seconds, strike, Svf, SR, wander, white, type Clip, type Curve } from './dsp';
import { VOWELS, type Vowel } from './instruments';

/**
 * db: LUFS of its loudest tenth of a second. far: how much more of it is heard through the room than at the hand, 0..1.
 * bright: has something to say above 9 kHz and is kept at full rate. tune: semitones it may be moved, when it has a pitch.
 */
export type Recipe = { takes: number; db: number; far?: number; bright?: boolean; tune?: readonly number[]; make: (r: Rng, take: number) => Clip };

const WOOD = [[196, 0.09, 1], [331, 0.07, 0.8], [588, 0.05, 0.45], [1010, 0.03, 0.22], [1720, 0.018, 0.1]] as const;
const STICK = [[930, 0.045, 0.7], [1690, 0.032, 1], [2870, 0.02, 0.5], [4300, 0.012, 0.25]] as const;
const TABLE = [[92, 0.13, 1], [147, 0.1, 0.7], [263, 0.07, 0.4]] as const;
/** Long, hollow, full of earth at one end. */
const TRUNK = [[118, 9, 1], [241, 11, 0.8], [427, 13, 0.5], [905, 11, 0.2]] as const;
/** Everything that rings in the book rings in the key of the music: D, and what leans on it. */
const KEY = [0, 2, 5, 7, -5, -3] as const;

/** Air pushed by something that moves. */
const air = (out: Float32Array, r: Rng, t: number, dur: number, lo: number, hi: number, gain: number, peak = 0.45) =>
  friction(out, r, { t, dur, env: bell(peak, 1.3), f: (u) => lerp(lo, hi, bell(peak)(u)), q: 0.6, grit: 0.25, gritHz: 14, gain });
/** Something soft and heavy meeting something soft. */
function thud(out: Float32Array, r: Rng, t: number, f: number, gain: number) {
  ring(out, { t, f, t60: 0.16, bend: 1.7, bendT: 0.012, hit: 0.0025, gain });
  ring(out, { t, f: f * 2.13, t60: 0.08, bend: 1.3, bendT: 0.01, hit: 0.0018, gain: gain * 0.4 });
  friction(out, r, { t, dur: 0.07, env: bell(0.08, 2), f: (u) => lerp(900, 250, u), q: 0.5, grit: 0.4, gain: gain * 0.7 });
}
/** Loose paper or feathers: rustle torn up at the flutter rate. */
function flutter(out: Float32Array, r: Rng, t: number, dur: number, hz: number, gain: number) {
  const n = Math.max(1, Math.round(dur * hz));
  for (let i = 0; i < n; i++) {
    const at = t + ((i + between(r, -0.18, 0.18)) * dur) / n, e = gain * Math.sin((Math.PI * (i + 0.7)) / (n + 0.6)) * between(r, 0.6, 1), d = (dur / n) * 1.25;
    friction(out, r, { t: Math.max(0, at), dur: d, env: bell(0.3, 1.5), f: () => between(r, 1500, 2300), q: 0.6, grit: 0.55, gritHz: 130, gain: e });
    friction(out, r, { t: Math.max(0, at), dur: d, env: bell(0.25, 2), f: () => 320, q: 0.9, grit: 0.2, gain: e * 0.7 });
    crackle(out, r, { t: Math.max(0, at), dur: d * 0.6, rate: () => 160, lo: 1800, hi: 7000, gain: e * 0.5 });
  }
}
/** Water falling back: no two drops alike, most of them hardly there, fewer and fewer. */
function spill(out: Float32Array, r: Rng, t: number, dur: number, n: number, gain: number) {
  for (let i = 0; i < n; i++) {
    const f = 420 * 6 ** r();
    bubble(out, { t: t + dur * r() ** 1.7, f, rise: between(r, 1.05, 1.35), t60: between(r, 9, 26) / f + 0.006, gain: gain * Math.min(1, 0.12 / (r() + 0.06)) });
  }
}
/** Earth and small stones running down. */
function debris(out: Float32Array, r: Rng, t: number, dur: number, gain: number) {
  crackle(out, r, { t, dur, rate: (u) => 130 * bell(0.12, 1.6)(u), lo: 420, hi: 2600, ring: 0.005, gain, pow: 1.7 });
  friction(out, r, { t, dur, env: bell(0.18, 1.8), f: () => 900, q: 0.5, grit: 0.95, gritHz: 90, gain: gain * 0.3 });
}
/** Thin glass or crystal, touched so that it swells before it rings. */
function glassy(out: Float32Array, r: Rng, t: number, f: number, t60: number, gain: number, hit = 0.02) {
  const beat = between(r, 0.4, 1.1);
  ring(out, { t, f: f - beat / 2, t60, gain: gain * 0.5, hit });
  ring(out, { t, f: f + beat / 2, t60: t60 * 0.8, gain: gain * 0.4, hit, phase: 0.7 });
  ring(out, { t, f: f * 2.006, t60: t60 * 0.5, gain: gain * 0.14, hit });
  ring(out, { t, f: f * 2.74 * between(r, 0.99, 1.01), t60: t60 * 0.35, gain: gain * 0.1, hit: hit * 0.5 });
  ring(out, { t, f: f * 5.3 * between(r, 0.99, 1.01), t60: t60 * 0.14, gain: gain * 0.05, hit: hit * 0.3 });
}
/** A small warm body of air: what light would sound like in a lantern. */
function glow(out: Float32Array, t: number, t60: number, gain: number, hit = 0.14) {
  for (const [f, g] of [[146.8, 1], [220, 0.8], [293.7, 0.5], [441.5, 0.28], [587, 0.1]] as const) ring(out, { t, f, t60: t60 * (1 - f / 1500), hit, gain: gain * g });
}
/**
 * A throat with nobody behind it. The vowels glide, the words never come. f0 in Hz. rough: every other pulse is weaker, as in a voice that is being used wrongly.
 */
function throat(out: Float32Array, r: Rng, o: { t: number; dur: number; f0: Curve; vowels: readonly Vowel[]; env: Curve; gain: number; breath?: number; rough?: number; size?: number; dark?: number }) {
  const n0 = Math.round(o.t * SR), n = Math.round(o.dur * SR), size = o.size ?? 1, rough = o.rough ?? 0, breath = o.breath ?? 0.1;
  const f = [new Svf(SR), new Svf(SR), new Svf(SR)], lp = new Svf(SR, o.dark ?? 5200, 0.6), shake = wander(r, 7), air1 = new Svf(SR, 1900, 0.7), steps = o.vowels.length - 1;
  let ph = 0, odd = 1, prev = 0;
  for (let i = 0; i < n && n0 + i < out.length; i++) {
    const u = i / n;
    ph += (o.f0(u) * (1 + 0.018 * shake())) / SR;
    if (ph >= 1) { ph -= 1; odd = odd === 1 ? 1 - rough * between(r, 0.6, 1) : 1; }
    if ((i & 31) === 0) {
      const k = Math.min(steps - 1e-6, u * steps), j = Math.max(0, Math.floor(k)), a = VOWELS[o.vowels[j]!], b = VOWELS[o.vowels[Math.min(steps, j + 1)]!], m = smooth(0.15, 0.85, k - j);
      f.forEach((s, q) => s.tune(size * lerp(a[q]!, b[q]!, m), [6, 9, 10][q]!));
    }
    // The flow through the vocal folds, and the edge where they close.
    const flow = ph < 0.62 ? Math.sin((Math.PI * ph) / 0.62) ** 2 * (1 + 0.6 * ph) * odd : 0, x = flow * 0.55 + (flow - prev) * 9 + white(r) * breath * (0.35 + flow);
    prev = flow;
    const y = f[0]!.run(x).bp + f[1]!.run(x).bp * 0.6 + f[2]!.run(x).bp * 0.28 + air1.run(white(r)).bp * breath * 0.25;
    out[n0 + i]! += lp.run(y).lp * o.env(u) * o.gain;
  }
}
/** Up, and down again past where it began: how one calls someone in. */
const call = (f: number, up: number, down: number, peak = 0.35): Curve => (u) => f * (u < peak ? lerp(1, up, smooth(0, peak, u)) : lerp(up, down, smooth(peak, 1, u)));

const shot = (dur: number, fn: (out: Float32Array, r: Rng, take: number) => void, fadeOut = 0.04, hp = 40) => (r: Rng, take: number): Clip => {
  const out = seconds(dur); fn(out, r, take); return mono(clean(out, SR, hp, 0.001, fadeOut));
};

export const SHOTS = {
  // ---- The lantern ----
  // The latch, the wick finds its flame, and the glass around it takes up the warmth.
  taend: { takes: 2, db: -25.5, far: 0.2, make: shot(1.9, (o, r) => {
    strike(o, r, [[720, 0.04, 0.8], [1540, 0.026, 0.7], [2650, 0.014, 0.3]], { t: 0.004, gain: 0.28, hit: 0.0008, loose: 0.08 });
    friction(o, r, { t: 0.05, dur: 0.07, env: bell(0.3, 1.5), f: () => 2300, q: 0.9, grit: 0.8, gritHz: 160, gain: 0.2 });
    friction(o, r, { t: 0.1, dur: 0.75, env: bell(0.16, 1.7), f: (u) => lerp(300, 820, bell(0.3)(u)), q: 0.7, grit: 0.55, gritHz: 17, gain: 0.85 });
    crackle(o, r, { t: 0.12, dur: 0.9, rate: (u) => 34 * (1 - u), lo: 900, hi: 3200, ring: 0.005, gain: 0.3 });
    glow(o, 0.16, 1.9, 0.11);
  }, 0.4) },
  sluk: { takes: 2, db: -26.5, far: 0.2, make: shot(1.4, (o, r) => {
    friction(o, r, { dur: 0.42, env: bell(0.2, 1.7), f: (u) => lerp(1250, 260, u ** 0.6), q: 0.7, grit: 0.45, gritHz: 24, gain: 0.8 });
    for (const [f, g] of [[146.8, 0.12], [220, 0.09], [293.7, 0.05]] as const) ring(o, { t: 0.02, f: f * 0.9, t60: 0.55, hit: 0.02, bend: 1.11, bendT: 0.16, gain: g });
    strike(o, r, [[640, 0.05, 0.8], [1380, 0.03, 0.6]], { t: 0.3, gain: 0.07, loose: 0.08 });
    crackle(o, r, { t: 0.3, dur: 0.9, rate: (u) => 22 * (1 - u), lo: 1100, hi: 2900, ring: 0.004, gain: 0.25 });
  }, 0.3) },

  // ---- Bodies ----
  pote: { takes: 5, db: -33, make: shot(0.22, (o, r) => {
    ring(o, { t: 0.003, f: between(r, 150, 185), t60: 0.07, hit: 0.005, bend: 1.2, bendT: 0.012, gain: 0.5 });
    friction(o, r, { dur: 0.12, env: bell(0.25, 1.6), f: (u) => lerp(620, 300, u), q: 0.8, grit: 0.4, gritHz: 70, gain: 0.2 });
    crackle(o, r, { t: 0.01, dur: 0.1, rate: () => 40, lo: 800, hi: 2200, gain: 0.1 });
  }) },
  skridt: { takes: 4, db: -26.5, make: shot(0.42, (o, r) => {
    thud(o, r, 0.002, between(r, 98, 116), 0.7); strike(o, r, WOOD, { t: 0.004, gain: 0.16, hit: 0.002, loose: 0.08 });
    friction(o, r, { t: 0.03, dur: 0.22, env: bell(0.2, 1.8), f: (u) => lerp(1700, 900, u), grit: 0.8, gritHz: 90, gain: 0.35 });
    ring(o, { t: between(r, 0.1, 0.13), f: 140, t60: 0.08, hit: 0.004, gain: 0.25 });
  }) },
  hop: { takes: 3, db: -28.5, make: shot(0.55, (o, r) => {
    friction(o, r, { dur: 0.08, env: bell(0.2, 2), f: () => 1200, grit: 0.6, gritHz: 130, gain: 0.35 });
    creak(o, r, { dur: 0.1, env: bell(0.4), rate: () => 110, body: [[380, 4, 1], [860, 5, 0.4]], gain: 0.5 });
    air(o, r, 0.03, 0.42, 200, between(r, 560, 740), 0.9, 0.35);
    flutter(o, r, 0.14, 0.2, 15, 0.12);
  }, 0.1) },
  bump: { takes: 4, db: -24.5, far: 0.15, make: shot(0.75, (o, r) => {
    const f = between(r, 84, 104);
    thud(o, r, 0.002, f, 0.9); strike(o, r, TABLE, { t: 0.004, gain: 0.35, hit: 0.003, loose: 0.08 });
    ring(o, { t: 0.003, f: f * 1.72, t60: 0.14, hit: 0.003, gain: 0.5 }); ring(o, { t: 0.003, f: f * 2.6, t60: 0.1, hit: 0.003, gain: 0.4 });
    thud(o, r, between(r, 0.13, 0.17), f * 1.2, 0.22);
    debris(o, r, 0.03, 0.6, 0.22);
  }, 0.15) },
  // One step of something that fills the tunnel. The ground takes it below 60 Hz; the notes up to 320 are what a tablet can say of it.
  dunk: { takes: 4, db: -18, far: 0.35, make: shot(2.1, (o, r) => {
    const k = between(r, 0.96, 1.05);
    for (const [f, t60, g, bend] of [[49, 0.6, 0.6, 1.5], [93, 0.55, 0.75, 1.35], [131, 0.5, 0.85, 1.25], [178, 0.46, 0.95, 1.18], [241, 0.38, 0.85, 1.12], [322, 0.22, 0.4, 1.1]] as const)
      ring(o, { t: 0.004, f: f * k, t60, hit: 0.0075, bend, bendT: 0.03, gain: g });
    friction(o, r, { t: 0.002, dur: 0.34, env: bell(0.07, 2.2), f: (u) => lerp(420, 130, u ** 0.5), q: 0.6, grit: 0.35, gritHz: 30, gain: 1 });
    // The weight arrives after the foot.
    for (const [f, g] of [[74, 0.3], [141, 0.34], [212, 0.3]] as const) ring(o, { t: 0.155, f: f * k, t60: 0.5, hit: 0.03, bend: 1.1, bendT: 0.06, gain: g });
    debris(o, r, 0.16, 1.7, 0.34);
    creak(o, r, { t: 0.3, dur: 0.9, env: bell(0.3, 1.5), rate: (u) => lerp(17, 9, u), body: TRUNK, gain: 0.2 });
  }, 0.5, 32) },
  // Everything loose in the picture trembles, and comes to rest.
  ryst: { takes: 3, db: -25, far: 0.25, make: shot(1.7, (o, r) => {
    friction(o, r, { dur: 1.5, env: bell(0.14, 1.7), f: () => 138, q: 1.1, grit: 0.8, gritHz: 11, gain: 1.5 });
    for (let t = 0.005, i = 0; t < 1.1; i++, t += between(r, 0.055, 0.1)) ring(o, { t, f: between(r, 105, 250), t60: 0.12, hit: 0.006, gain: 0.5 * (1 - t / 1.2) * between(r, 0.5, 1) });
    for (let t = 0.05; t < 1; t += between(r, 0.05, 0.13)) strike(o, r, [[460, 0.03, 0.8], [1120, 0.018, 0.5]], { t, gain: 0.11 * (1 - t), loose: 0.25 });
    debris(o, r, 0.08, 1.5, 0.32);
  }, 0.3) },

  // ---- Wood ----
  // A root as thick as a leg, drawn over leaves: fibres on fibres, and what it pushes ahead of it.
  kravl: { takes: 5, db: -26.5, far: 0.25, make: shot(1.9, (o, r) => {
    const slow = between(r, 14, 21), peak = between(r, 0.35, 0.6), drag = bell(peak, 1.2);
    creak(o, r, { dur: 1.7, env: drag, rate: (u) => slow * (1 + 1.5 * drag(u)), body: TRUNK, gain: 3.6 });
    creak(o, r, { t: between(r, 0.15, 0.5), dur: 0.8, env: bell(0.4), rate: (u) => slow * lerp(3, 4.2, u), body: [[330, 12, 0.6], [690, 14, 0.5]], gain: 1 });
    friction(o, r, { dur: 1.75, env: bell(peak, 1.1), f: (u) => lerp(520, 980, drag(u)), q: 0.7, grit: 0.95, gritHz: 16, gain: 0.34 });
    crackle(o, r, { t: 0.05, dur: 1.6, rate: (u) => 75 * drag(u), lo: 600, hi: 2800, ring: 0.008, gain: 0.3, pow: 1.5 });
  }, 0.25) },
  // It is not the whip one hears but the air it was in.
  svip: { takes: 4, db: -25, make: shot(0.7, (o, r) => {
    const t = between(r, 0.15, 0.2);
    friction(o, r, { dur: t + 0.05, env: bell(0.82, 1.4), f: (u) => lerp(260, 1900, u * u), q: 1, grit: 0.2, gritHz: 20, gain: 1 });
    strike(o, r, [[610, 0.05, 0.9], [1290, 0.03, 0.8], [2350, 0.014, 0.35]], { t, gain: 0.5, hit: 0.0007, loose: 0.1 });
    thud(o, r, t, 128, 0.4);
    crackle(o, r, { t, dur: 0.3, rate: (u) => 260 * (1 - u) ** 2, lo: 800, hi: 3400, ring: 0.008, gain: 0.5 });
  }, 0.15) },
  knirk: { takes: 5, db: -27, far: 0.3, make: shot(1.35, (o, r) => {
    const k = between(r, 0.86, 1.16), peak = between(r, 0.3, 0.6), d = between(r, 0.75, 1.15);
    creak(o, r, { dur: d, env: bell(peak, 1.1), rate: (u) => lerp(24, 72, bell(peak)(u)) * k, body: [[290 * k, 11, 0.9], [640 * k, 14, 0.8], [1180 * k, 13, 0.35], [2050 * k, 10, 0.12]], gain: 1.2 });
    creak(o, r, { t: d * 0.9, dur: 0.16, env: bell(0.3, 1.5), rate: () => 46 * k, body: TRUNK, gain: 0.5 });
  }, 0.15) },
  // A door as tall as a tree, or a mouth of wood: weight first, edge last. It starts soft enough not to frighten the ear.
  brag: { takes: 2, db: -17.5, far: 0.45, make: shot(2.3, (o, r) => {
    for (const [f, t60, g] of [[58, 0.5, 0.9], [97, 0.5, 1], [143, 0.4, 0.95], [203, 0.34, 0.85], [318, 0.2, 0.5], [520, 0.1, 0.2]] as const) ring(o, { t: 0.01, f: f * between(r, 0.97, 1.03), t60, hit: 0.009, bend: 1.25, bendT: 0.03, gain: g });
    friction(o, r, { t: 0, dur: 0.5, env: bell(0.07, 2.2), f: (u) => lerp(880, 170, u ** 0.5), q: 0.5, grit: 0.4, gritHz: 34, gain: 1 });
    strike(o, r, WOOD, { t: 0.09, gain: 0.3, hit: 0.003 }); strike(o, r, WOOD, { t: 0.19, gain: 0.14, hit: 0.003 });
    creak(o, r, { t: 0.15, dur: 1.2, env: bell(0.15, 1.5), rate: (u) => lerp(30, 9, u), body: TRUNK, gain: 0.55 });
    debris(o, r, 0.1, 1.9, 0.3);
  }, 0.5, 34) },
  tik: { takes: 2, db: -30, far: 0.3, make: shot(0.34, (o, r, take) => {
    const k = take ? 0.84 : 1;
    strike(o, r, [[410 * k, 0.06, 0.8], [980 * k, 0.035, 0.8], [2150 * k, 0.018, 0.35], [3600 * k, 0.008, 0.12]], { t: 0.003, gain: 0.4, hit: 0.0008, loose: 0.01 });
    strike(o, r, [[176 * k, 0.1, 1]], { t: 0.005, gain: 0.3, hit: 0.003 });
    strike(o, r, [[1450, 0.01, 0.5]], { t: 0.026, gain: 0.1, loose: 0.1 });
  }, 0.1) },

  // ---- Air ----
  // A mouth of earth breathes out.
  pust: { takes: 3, db: -26, far: 0.25, make: shot(2, (o, r) => {
    friction(o, r, { dur: 1.9, env: bell(0.22, 1.4), f: (u) => lerp(190, 540, bell(0.25)(u)), q: 0.9, grit: 0.45, gritHz: 9, gain: 1 });
    friction(o, r, { t: 0.05, dur: 1.5, env: bell(0.2, 1.7), f: (u) => lerp(1600, 900, u), q: 0.7, grit: 0.7, gritHz: 26, gain: 0.09 });
    friction(o, r, { dur: 1.9, env: bell(0.25, 1.3), f: () => 150, q: 1.2, grit: 0.4, gritHz: 8, gain: 0.8 });
  }, 0.3) },
  sus: { takes: 3, db: -26.5, far: 0.2, make: shot(1.7, (o, r) => {
    const peak = between(r, 0.4, 0.55);
    friction(o, r, { dur: 1.6, env: bell(peak, 1.2), f: (u) => lerp(280, between(r, 1290, 1310), bell(peak)(u)), q: 1, grit: 0.35, gritHz: 12, gain: 0.9 });
    friction(o, r, { dur: 1.6, env: bell(peak + 0.06, 1.6), f: (u) => lerp(1400, 3300, bell(peak)(u)), q: 0.7, grit: 0.6, gritHz: 30, gain: 0.14 });
    air(o, r, 0.1, 1.3, 110, 240, 0.8, peak);
  }, 0.25) },
  // A gust finds her, pulls, and goes on without her.
  vind: { takes: 2, db: -26.5, far: 0.25, make: shot(3.2, (o, r) => {
    const gust = bell(between(r, 0.32, 0.45), 1);
    friction(o, r, { dur: 3.1, env: gust, f: (u) => lerp(260, 720, gust(u)), q: 0.8, grit: 0.5, gritHz: 6, gain: 1 });
    friction(o, r, { dur: 3.1, env: (u) => gust(u) ** 2, f: (u) => lerp(1000, 2200, gust(u)), q: 0.6, grit: 0.7, gritHz: 11, gain: 0.16 });
    friction(o, r, { dur: 3.1, env: (u) => gust(u) ** 3, f: (u) => 460 + 90 * Math.sin(u * 7), q: 14, grit: 0.3, gritHz: 5, gain: 0.5 });
  }, 0.4) },
  // Someone who has stood here for a hundred years, and is tired.
  suk: { takes: 3, db: -28, far: 0.3, make: shot(2.3, (o, r) => {
    friction(o, r, { dur: 0.7, env: bell(0.7), f: (u) => lerp(380, 820, u), q: 1.6, grit: 0.25, gritHz: 10, gain: 0.35 });
    friction(o, r, { t: 0.72, dur: 1.4, env: bell(0.14, 1.5), f: (u) => lerp(600, 230, u), q: 1.5, grit: 0.25, gritHz: 10, gain: 0.9 });
    throat(o, r, { t: 0.74, dur: 1.2, f0: (u) => lerp(104, 72, u), vowels: ['a', 'o', 'u'], env: bell(0.16, 1.6), gain: 0.28, breath: 0.5, rough: 0.4, size: 0.8, dark: 1500 });
  }, 0.3) },
  vinge: { takes: 3, db: -26.5, make: shot(1.15, (o, r) => {
    for (let i = 0, t = 0.005, n = 4 + Math.floor(r() * 2); i < n; i++, t += between(r, 0.155, 0.19)) {
      const g = 1 - 0.13 * i;
      air(o, r, t, 0.2, 190, between(r, 520, 700), g, 0.3);
      friction(o, r, { t: t + 0.015, dur: 0.11, env: bell(0.3, 1.6), f: (u) => lerp(1200, 2200, u), grit: 0.6, gritHz: 60, gain: 0.34 * g });
      strike(o, r, [[310, 0.04, 0.6], [690, 0.028, 0.4]], { t: t + 0.06, gain: 0.2 * g, hit: 0.002, loose: 0.12 });
    }
  }, 0.15) },

  // ---- Throats ----
  // Somebody says something over there, in a voice one knows. It is only almost words.
  stemme: { takes: 4, db: -25.5, far: 0.45, make: shot(1.9, (o, r, take) => {
    const f = between(r, 205, 226), says = ([['o', 'a', 'e'], ['a', 'o', 'u'], ['i', 'a', 'o'], ['u', 'e', 'a']] as const)[take % 4]!, f0 = call(f, 1.24, 0.86, 0.38), two: Curve = (u) => Math.max(bell(0.3, 1.1)(u / 0.42), bell(0.25, 1.5)((u - 0.36) / 0.64));
    throat(o, r, { t: 0.01, dur: 1.15, f0, vowels: says, env: two, gain: 0.8, breath: 0.16, rough: 0.25, size: 1.08 });
    // And under it the one who is really speaking, a little late.
    throat(o, r, { t: 0.06, dur: 1.3, f0: (u) => f0(u) * 0.497, vowels: says, env: two, gain: 0.5, breath: 0.3, rough: 0.7, size: 0.82, dark: 2200 });
    friction(o, r, { t: 0.02, dur: 1.5, env: bell(0.35, 1.3), f: (u) => lerp(900, 480, u), q: 1.2, grit: 0.7, gritHz: 19, gain: 0.16 });
  }, 0.3, 70) },
  // What the fog gives back. For every time it has lost something more.
  ekko: { takes: 3, db: -27, far: 0.75, make: shot(3.2, (o, r, take) => {
    const says = ([['a', 'o'], ['o', 'a', 'o'], ['a', 'u']] as const)[take % 3]!, f = between(r, 208, 232);
    for (let i = 0; i < 4; i++) throat(o, r, { t: 0.01 + i * 0.58, dur: 0.72 + 0.1 * i, f0: call(f * 0.93 ** i, 1.16, 0.84 - 0.03 * i, 0.3), vowels: says, env: bell(0.25 + 0.06 * i, 1.3), gain: 0.62 ** i, breath: 0.15 + 0.16 * i, rough: 0.2 + 0.2 * i, size: 1.05 - 0.07 * i, dark: 3600 * 0.66 ** i });
  }, 0.4, 70) },
  // A small cat behind glass, or something that has heard one once and is nearly right.
  mjav: { takes: 3, db: -27, far: 0.35, make: shot(1.5, (o, r) => {
    const f = between(r, 470, 540), f0 = call(f, 1.34, 0.8, 0.4);
    throat(o, r, { t: 0.01, dur: 0.95, f0, vowels: ['i', 'a', 'o', 'u'], env: bell(0.38, 1), gain: 0.8, breath: 0.12, rough: 0.12, size: 1.35, dark: 4200 });
    throat(o, r, { t: 0.07, dur: 1, f0: (u) => f0(u) * 0.74, vowels: ['u', 'a', 'u'], env: bell(0.45, 1.2), gain: 0.22, breath: 0.4, rough: 0.5, size: 0.95, dark: 1900 });
  }, 0.3, 90) },
  knurre: { takes: 3, db: -25.5, far: 0.2, make: shot(2.1, (o, r) => {
    const swell = bell(between(r, 0.3, 0.5), 1.1), base = between(r, 31, 37);
    creak(o, r, { dur: 1.9, env: swell, rate: (u) => base * (1 + 0.35 * swell(u)), body: [[128, 3, 1], [262, 4, 0.9], [540, 4, 0.5], [1080, 4, 0.14]], gain: 3.2 });
    throat(o, r, { t: 0, dur: 1.9, f0: (u) => base * 2 * (1 + 0.3 * swell(u)), vowels: ['u', 'o', 'u'], env: swell, gain: 0.5, breath: 0.45, rough: 0.9, size: 0.62, dark: 1300 });
    friction(o, r, { dur: 1.9, env: swell, f: (u) => lerp(240, 480, swell(u)), q: 1.1, grit: 0.95, gritHz: 34, gain: 0.26 });
  }, 0.3) },
  // Nat, all its hair on end: air between teeth, and it means it.
  hvaes: { takes: 2, db: -27.5, far: 0.1, make: shot(1.1, (o, r) => {
    const e = bell(0.14, 1.3);
    friction(o, r, { t: 0.01, dur: 0.95, env: e, f: (u) => lerp(2300, 1500, u), q: 0.8, grit: 0.45, gritHz: 38, gain: 0.7 });
    friction(o, r, { t: 0.01, dur: 0.95, env: e, f: (u) => lerp(980, 640, u), q: 1.6, grit: 0.4, gritHz: 30, gain: 0.55 });
    throat(o, r, { t: 0, dur: 0.5, f0: (u) => lerp(190, 120, u), vowels: ['a', 'e'], env: bell(0.25, 1.5), gain: 0.16, breath: 0.8, rough: 0.8, size: 1.3 });
  }, 0.2) },
  // The belly of something large. It is almost funny.
  brum: { takes: 3, db: -25, far: 0.25, make: shot(2.5, (o, r) => {
    const swell = bell(0.4, 1.1);
    creak(o, r, { dur: 2.2, env: swell, rate: (u) => 15 + 12 * swell(u) + 5 * Math.sin(u * 17), body: [[92, 4, 1], [148, 5, 1], [231, 6, 1.1], [365, 6, 0.6]], gain: 1.3 });
    for (let t = 0.15; t < 1.9; t += between(r, 0.08, 0.24)) bubble(o, { t, f: between(r, 105, 215), rise: between(r, 1.15, 1.7), t60: between(r, 0.1, 0.2), gain: between(r, 0.15, 0.6) * swell(t / 2.2) });
    friction(o, r, { dur: 2.3, env: swell, f: () => 130, q: 1.2, grit: 0.7, gritHz: 7, gain: 0.8 });
  }, 0.4) },
  // Small teeth, once.
  bid: { takes: 2, db: -28.5, make: shot(0.4, (o, r) => {
    friction(o, r, { dur: 0.09, env: bell(0.6), f: () => 1300, q: 0.8, grit: 0.8, gritHz: 90, gain: 0.3 });
    for (const [t, g] of [[0.08, 1], [0.1, 0.6]] as const) strike(o, r, [[1320, 0.016, 0.8], [2600, 0.01, 0.6], [520, 0.03, 0.5]], { t, gain: 0.5 * g, hit: 0.0005, loose: 0.1 });
    friction(o, r, { t: 0.1, dur: 0.2, env: bell(0.2, 1.6), f: () => 1700, q: 0.7, grit: 0.9, gritHz: 60, gain: 0.2 });
  }, 0.1) },

  // ---- Water ----
  plask: { takes: 3, db: -25.5, far: 0.25, make: shot(1.7, (o, r) => {
    friction(o, r, { dur: 0.2, env: bell(0.1, 2), f: (u) => lerp(1300, 380, u ** 0.5), q: 0.5, grit: 0.4, gritHz: 60, gain: 0.8 });
    friction(o, r, { t: 0.02, dur: 0.85, env: bell(0.14, 1.8), f: (u) => lerp(2300, 800, u), q: 0.6, grit: 0.85, gritHz: 45, gain: 0.2 });
    const t = between(r, 0.08, 0.13);
    bubble(o, { t, f: between(r, 120, 165), rise: 2.1, t60: 0.26, gain: 0.85 }); bubble(o, { t: t + between(r, 0.05, 0.09), f: between(r, 240, 330), rise: 1.8, t60: 0.15, gain: 0.35 });
    spill(o, r, 0.14, 1.35, 75, 0.28);
  }, 0.3) },
  dryp: { takes: 5, db: -31, far: 0.7, make: shot(0.8, (o, r) => {
    const f = between(r, 620, 1150);
    bubble(o, { t: 0.004, f, rise: 1.3, t60: 0.1, gain: 0.5 }); ring(o, { t: 0.004, f: f * 0.47, t60: 0.05, gain: 0.2, hit: 0.002 });
    friction(o, r, { dur: 0.03, env: bell(0.2, 2), f: () => 1800, grit: 0.3, gain: 0.12 });
    if (r() < 0.5) bubble(o, { t: between(r, 0.14, 0.34), f: f * between(r, 1.15, 1.5), rise: 1.3, t60: 0.06, gain: 0.16 });
  }, 0.2) },
  // A foot lets go of something wet: first it will not, then it does.
  svup: { takes: 3, db: -25.5, make: shot(0.95, (o, r) => {
    const t = between(r, 0.16, 0.22);
    friction(o, r, { dur: t + 0.04, env: bell(0.8), f: (u) => lerp(260, 700, u), q: 1.6, grit: 0.85, gritHz: 60, gain: 0.5 });
    creak(o, r, { dur: t, env: bell(0.75), rate: (u) => lerp(50, 120, u), body: [[280, 5, 1], [610, 6, 0.5]], gain: 0.6 });
    bubble(o, { t, f: between(r, 140, 175), rise: 2.5, t60: 0.17, gain: 0.95 }); bubble(o, { t: t + 0.05, f: between(r, 330, 420), rise: 1.7, t60: 0.07, gain: 0.25 });
    friction(o, r, { t: t + 0.03, dur: 0.6, env: bell(0.12, 1.8), f: (u) => lerp(1500, 700, u), q: 0.6, grit: 0.7, gritHz: 30, gain: 0.14 });
  }, 0.2) },

  // ---- What rings ----
  // A stone that has been silent for a long time, found by light. Slow to start, slow to end.
  klang: { takes: 3, db: -26, far: 0.5, tune: KEY, make: shot(3.6, (o, r) => {
    for (const [h, t60, g, hit] of [[0.5, 2.6, 0.3, 0.05], [1, 3.4, 0.5, 0.03], [1.003, 3, 0.35, 0.05], [2.006, 1.9, 0.2, 0.02], [2.76, 1.5, 0.14, 0.014], [4.1, 0.8, 0.07, 0.008], [5.43, 0.5, 0.04, 0.005]] as const) ring(o, { t: 0.01, f: 293.7 * h * (h > 2.5 ? between(r, 0.985, 1.015) : 1), t60, gain: g, hit, phase: h });
    friction(o, r, { dur: 0.9, env: bell(0.2, 1.6), f: (u) => lerp(700, 1900, u), q: 1, grit: 0.7, gritHz: 24, gain: 0.07 });
    strike(o, r, [[240, 0.08, 0.7], [530, 0.05, 0.4]], { t: 0.008, gain: 0.1, hit: 0.004 });
  }, 0.8) },
  // A drop on a crystal: the drop, and then the crystal.
  pling: { takes: 3, db: -27.5, far: 0.6, tune: KEY, make: shot(2.2, (o, r) => {
    bubble(o, { t: 0.003, f: between(r, 700, 820), rise: 1.35, t60: 0.07, gain: 0.35 });
    friction(o, r, { dur: 0.025, env: bell(0.2, 2), f: () => 2200, grit: 0.2, gain: 0.16 });
    glassy(o, r, 0.008, 587.3, 2.1, 0.5, 0.006); ring(o, { t: 0.008, f: 293.7, t60: 0.9, hit: 0.01, gain: 0.12 });
  }, 0.5) },
  // A jar with something in it, touched by a nail.
  glas: { takes: 3, db: -27.5, far: 0.3, tune: KEY, make: shot(1.7, (o, r) => {
    strike(o, r, [[830, 0.03, 0.6], [2050, 0.018, 0.5], [3900, 0.008, 0.2]], { t: 0.004, gain: 0.2, hit: 0.0008, loose: 0.08 });
    glassy(o, r, 0.005, 440, 1.5, 0.45, 0.004); ring(o, { t: 0.006, f: 176, t60: 0.14, hit: 0.004, gain: 0.3 });
    bubble(o, { t: 0.1, f: 320, rise: 1.3, t60: 0.1, gain: 0.06 });
  }, 0.4) },
  // A window gives way. The sharp top is left out on purpose.
  glasbrud: { takes: 2, db: -20.5, far: 0.3, bright: true, make: shot(1.9, (o, r) => {
    thud(o, r, 0.002, 120, 0.6); strike(o, r, WOOD, { t: 0.004, gain: 0.3, hit: 0.002 });
    friction(o, r, { t: 0.004, dur: 0.22, env: bell(0.06, 2.2), f: (u) => lerp(2600, 1300, u), q: 0.6, grit: 0.7, gritHz: 90, gain: 0.45 });
    for (let i = 0; i < 46; i++) { const t = 0.015 + 1.2 * r() ** 2.4, f = 900 * 4.2 ** r(); ring(o, { t, f, t60: between(r, 0.04, 0.16), gain: 0.15 * between(r, 0.3, 1) * (1 - t / 1.7), hit: 0.0008 }); ring(o, { t, f: f * 1.62, t60: 0.04, gain: 0.05 * r(), hit: 0.0006 }); }
    crackle(o, r, { t: 0.02, dur: 1.2, rate: (u) => 170 * (1 - u) ** 3, lo: 1200, hi: 4800, ring: 0.012, gain: 0.35 });
  }, 0.4) },

  // ---- Far away. Played by the place itself, now and then. ----
  'fjern/kvist': { takes: 3, db: -40, far: 1, make: shot(0.9, (o, r) => {
    const k = between(r, 0.7, 1.1);
    strike(o, r, [[640 * k, 0.05, 0.7], [1380 * k, 0.03, 0.8], [2650 * k, 0.014, 0.3]], { t: 0.004, gain: 0.6, hit: 0.0006, loose: 0.1 });
    crackle(o, r, { dur: 0.09, rate: () => 200, lo: 900, hi: 2800, ring: 0.008, gain: 0.5 });
  }, 0.1) },
  /** Wood, or something the size of a hill, gives a little. */
  'fjern/giver sig': { takes: 3, db: -38, far: 1, make: shot(3, (o, r) => {
    const k = between(r, 0.88, 1.15);
    creak(o, r, { dur: 2.5, env: bell(0.35, 1.3), rate: (u) => 9 + 8 * bell(0.4)(u), body: [[132 * k, 8, 1], [214 * k, 10, 0.8], [361 * k, 11, 0.5], [690 * k, 12, 0.15]], gain: 1 });
    friction(o, r, { t: 0.1, dur: 2.6, env: bell(0.4, 1.3), f: (u) => lerp(210, 150, u), q: 1.4, grit: 0.5, gritHz: 7, gain: 0.4 });
  }, 0.6) },
  'fjern/sten': { takes: 3, db: -40, far: 1, make: shot(1.8, (o, r) => {
    for (let i = 0, t = 0.01, n = 3 + Math.floor(r() * 3); i < n; i++, t += between(r, 0.12, 0.34) * (1 - 0.1 * i)) strike(o, r, [[430, 0.04, 0.8], [1080, 0.025, 0.6], [2100, 0.012, 0.25]], { t, gain: between(r, 0.2, 0.5) * (1 - 0.12 * i), loose: 0.2 });
    debris(o, r, 0.05, 1.3, 0.1);
  }, 0.2) },
  'fjern/bobler': { takes: 3, db: -39, far: 0.9, make: shot(1.5, (o, r) => {
    for (let i = 0, t = 0.01, n = 3 + Math.floor(r() * 5); i < n && t < 1.15; i++, t += between(r, 0.06, 0.2)) bubble(o, { t, f: between(r, 190, 520) * (1 + 0.3 * t), rise: between(r, 1.25, 1.7), t60: between(r, 0.06, 0.14), gain: between(r, 0.1, 0.5) * (1 - 0.5 * t) });
  }, 0.3) },
  /** Across the opening of something hollow: two notes that never quite settle. */
  'fjern/hul': { takes: 2, db: -40, far: 1, make: shot(3.4, (o, r) => {
    const f1 = new Svf(SR), f2 = new Svf(SR), sway = wander(r, 1.1), puff = wander(r, 3), to = r() < 0.5 ? 0.75 : 1.06;
    for (let i = 0; i < o.length; i++) {
      const u = i / o.length, s = sway();
      if ((i & 15) === 0) { const f = 293.7 * lerp(1, to, smooth(0.42, 0.58, u)) * (1 + 0.014 * s); f1.tune(f, 30); f2.tune(f * 2.98, 20); }
      const x = white(r) * bell(0.45)(u) * (0.75 + 0.35 * puff());
      o[i] = f1.run(x).bp * 1.6 + f2.run(x).bp * 0.25 + x * 0.006;
    }
  }, 0.5) },

  // ---- The book in the hand ----
  'ui/tryk': { takes: 4, db: -34, make: shot(0.22, (o, r) => {
    strike(o, r, TABLE, { t: 0.004, gain: 0.5, hit: 0.0022, loose: 0.08 }); strike(o, r, WOOD, { t: 0.004, gain: 0.22, hit: 0.0014, loose: 0.08 });
    friction(o, r, { t: 0.002, dur: 0.045, env: bell(0.12, 2), f: () => between(r, 1700, 2100), grit: 0.4, gain: 0.4 });
  }) },
  'ui/blad': { takes: 3, db: -28, bright: true, make: shot(1.5, (o, r) => {
    friction(o, r, { dur: 0.5, env: bell(0.55), f: (u) => lerp(1500, 2600, u), grit: 0.8, gritHz: 40, gain: 0.35 });
    crackle(o, r, { dur: 0.45, rate: (u) => 160 * bell(0.6)(u), lo: 1100, hi: 6000, gain: 0.5 });
    air(o, r, 0.3, 0.75, 150, 620, 0.85, 0.6);
    friction(o, r, { t: 0.35, dur: 0.65, env: bell(0.65), f: (u) => lerp(1900, 1100, u), grit: 0.4, gritHz: 18, gain: 0.3 });
    flutter(o, r, 0.72, 0.24, 21, 0.22);
    thud(o, r, 0.98, 132, 0.28);
    friction(o, r, { t: 0.97, dur: 0.34, env: bell(0.1, 2.2), f: (u) => lerp(2100, 900, u), grit: 0.6, gritHz: 50, gain: 0.42 });
  }) },
  'ui/bog': { takes: 1, db: -26, far: 0.15, bright: true, make: shot(2.3, (o, r) => {
    creak(o, r, { t: 0.05, dur: 1.0, env: bell(0.5), rate: (u) => 34 + 46 * bell(0.55)(u), body: [[310, 7, 0.9], [740, 9, 0.5], [1480, 8, 0.22]], gain: 1.2 });
    friction(o, r, { t: 0.05, dur: 1.1, env: bell(0.5), f: (u) => lerp(500, 900, u), grit: 0.7, gritHz: 24, gain: 0.25 });
    air(o, r, 0.65, 0.8, 100, 330, 0.8, 0.65);
    thud(o, r, 1.42, 88, 0.8); strike(o, r, TABLE, { t: 1.424, gain: 0.4, hit: 0.003 });
    flutter(o, r, 1.44, 0.4, 15, 0.2);
  }, 0.2) },
  // The word opens where it can be opened: a crease in thick paper.
  'ui/ord': { takes: 5, db: -38, make: shot(0.24, (o, r) => {
    crackle(o, r, { dur: 0.12, rate: (u) => 60 + 240 * u, lo: 900, hi: 3600, ring: 0.005, gain: 0.5 });
    friction(o, r, { dur: 0.16, env: bell(0.6), f: (u) => lerp(1100, 1900, u), grit: 0.8, gritHz: 70, gain: 0.3 });
    strike(o, r, [[240, 0.05, 0.9], [520, 0.03, 0.4]], { t: 0.11, gain: 0.16, hit: 0.002, loose: 0.1 });
  }) },
  // The page is read. The lantern catches, and for a moment the whole book is warm.
  'ui/taend': { takes: 2, db: -26, far: 0.5, make: shot(3, (o, r) => {
    friction(o, r, { dur: 0.06, env: bell(0.3, 1.5), f: () => 2400, q: 0.8, grit: 0.8, gritHz: 160, gain: 0.22 });
    friction(o, r, { t: 0.05, dur: 1, env: bell(0.18, 1.7), f: (u) => lerp(280, 760, bell(0.3)(u)), q: 0.7, grit: 0.5, gritHz: 15, gain: 0.7 });
    crackle(o, r, { t: 0.1, dur: 1.2, rate: (u) => 26 * (1 - u), lo: 900, hi: 2900, ring: 0.005, gain: 0.25 });
    glow(o, 0.08, 3, 0.2, 0.1); ring(o, { t: 0.3, f: 369.99, t60: 2, hit: 0.2, gain: 0.07 });
  }, 0.8) },
} satisfies Record<string, Recipe>;
export type Shot = keyof typeof SHOTS;
export const SHOT_NAMES = Object.keys(SHOTS) as Shot[];

/** Footsteps: the ground answers. She is light, but her boots are not. */
export const STEP_TAKES = 5;
const step = (dur: number, db: number, boot: number, fn: (o: Float32Array, r: Rng) => void): Recipe => ({ takes: STEP_TAKES, db, make: shot(dur, (o, r) => {
  fn(o, r);
  if (boot) { thud(o, r, 0.002, between(r, 104, 124), 0.5 * boot); ring(o, { t: 0.002, f: between(r, 185, 210), t60: 0.06, hit: 0.0022, gain: 0.2 * boot }); ring(o, { t: between(r, 0.07, 0.1), f: 150, t60: 0.05, hit: 0.004, gain: 0.16 * boot }); }
}, 0.06) });
export const STEPS = {
  loev: step(0.46, -30, 0.5, (o, r) => {
    friction(o, r, { dur: 0.32, env: bell(0.25, 1.4), f: (u) => lerp(1400, 2300, u), q: 0.6, grit: 0.9, gritHz: 60, gain: 0.45 });
    crackle(o, r, { t: 0.01, dur: 0.34, rate: (u) => 230 * bell(0.25)(u), lo: 900, hi: 4200, ring: 0.007, gain: 0.7, pow: 1.5 });
    if (r() < 0.35) strike(o, r, STICK, { t: between(r, 0.04, 0.12), gain: 0.1, loose: 0.2 });
  }),
  grus: step(0.4, -30, 0.6, (o, r) => {
    for (let i = 0; i < 16; i++) { const t = 0.28 * r() ** 1.5; strike(o, r, [[760, 0.014, 0.8], [1750, 0.009, 0.7], [3100, 0.006, 0.3]], { t: 0.002 + t, gain: between(r, 0.05, 0.22) * (1 - 2.6 * t), hit: 0.0004, loose: 0.35 }); }
    friction(o, r, { dur: 0.26, env: bell(0.2, 1.6), f: (u) => lerp(1800, 1100, u), q: 0.6, grit: 0.95, gritHz: 130, gain: 0.5 });
  }),
  // Hollow: what is under the boards answers a moment later.
  trae: step(0.42, -29, 0.35, (o, r) => {
    strike(o, r, WOOD, { t: 0.002, gain: 0.42, hit: 0.0016, loose: 0.07 }); strike(o, r, [[134, 0.19, 1], [219, 0.14, 0.6]], { t: 0.007, gain: 0.42, hit: 0.004, loose: 0.05 });
    friction(o, r, { dur: 0.07, env: bell(0.15, 2), f: () => 1250, grit: 0.6, gritHz: 90, gain: 0.25 });
    if (r() < 0.35) creak(o, r, { t: 0.08, dur: 0.26, env: bell(0.4), rate: () => between(r, 36, 60), body: [[320, 11, 0.8], [690, 13, 0.5]], gain: 0.2 });
  }),
  sten: step(0.34, -30, 0.4, (o, r) => {
    strike(o, r, [[310, 0.05, 0.8], [720, 0.028, 0.8], [1450, 0.016, 0.5], [2700, 0.008, 0.2]], { t: 0.003, gain: 0.5, hit: 0.0008, loose: 0.12 });
    friction(o, r, { t: 0.003, dur: 0.08, env: bell(0.1, 2), f: () => 1900, grit: 0.6, gritHz: 200, gain: 0.35 });
    if (r() < 0.5) strike(o, r, [[1900, 0.012, 0.5]], { t: between(r, 0.05, 0.1), gain: 0.1, loose: 0.2 });
  }),
  mudder: step(0.55, -30, 0.5, (o, r) => {
    friction(o, r, { dur: 0.34, env: bell(0.2, 1.7), f: (u) => lerp(560, 260, u), q: 0.8, grit: 0.5, gritHz: 24, gain: 0.7 });
    for (let i = 0, t = between(r, 0.1, 0.16); i < 3; i++, t += between(r, 0.05, 0.1)) bubble(o, { t, f: between(r, 260, 620), rise: 1.5, t60: 0.06, gain: between(r, 0.08, 0.26) });
    creak(o, r, { t: 0.14, dur: 0.2, env: bell(0.7), rate: () => 80, body: [[420, 5, 1], [900, 6, 0.4]], gain: 0.2 });
  }),
  // Packed earth, with a little loose on top.
  jord: step(0.38, -30, 0.9, (o, r) => {
    friction(o, r, { dur: 0.22, env: bell(0.2, 1.7), f: (u) => lerp(980, 460, u), q: 0.7, grit: 0.7, gritHz: 70, gain: 0.36 });
    crackle(o, r, { t: 0.02, dur: 0.26, rate: (u) => 90 * (1 - u), lo: 600, hi: 2400, ring: 0.005, gain: 0.35 });
  }),
  // Dust like snow: the step is there, but somebody has laid a hand over it.
  stoev: step(0.44, -32, 0.6, (o, r) => {
    friction(o, r, { dur: between(r, 0.24, 0.3), env: bell(0.25, 1.5), f: (u) => lerp(560, 280, u), q: 0.7, grit: 0.4, gritHz: 40, gain: 0.5 });
    strike(o, r, [[134, 0.16, 1], [219, 0.1, 0.5]], { t: 0.006, gain: 0.3, hit: 0.006, loose: 0.06 });
  }),
  sand: step(0.38, -31, 0.3, (o, r) => {
    friction(o, r, { dur: between(r, 0.18, 0.24), env: bell(0.22, 1.5), f: (u) => lerp(1500, 850, u), q: 0.6, grit: 0.75, gritHz: 130, gain: 0.7 });
    crackle(o, r, { t: 0.01, dur: 0.24, rate: (u) => 700 * bell(0.2)(u), lo: 1700, hi: 5500, ring: 0.0015, gain: 0.45, pow: 1.8 });
  }),
  straa: step(0.42, -31, 0.4, (o, r) => {
    friction(o, r, { dur: 0.28, env: bell(0.3, 1.4), f: (u) => lerp(1700, 2700, u), q: 0.7, grit: 0.85, gritHz: 70, gain: 0.5 }); friction(o, r, { dur: 0.1, env: bell(0.2, 2), f: () => 480, q: 0.7, grit: 0.4, gain: 0.45 });
    crackle(o, r, { t: 0.02, dur: 0.26, rate: () => 90, lo: 1300, hi: 4200, ring: 0.009, gain: 0.4 });
  }),
  sok: step(0.3, -35, 0.25, (o, r) => { friction(o, r, { dur: 0.2, env: bell(0.3, 1.5), f: (u) => lerp(520, 270, u), q: 0.8, grit: 0.4, gritHz: 50, gain: 0.4 }); }),
  pote: step(0.2, -37, 0, (o, r) => {
    ring(o, { t: 0.003, f: between(r, 165, 205), t60: 0.06, hit: 0.005, gain: 0.4 });
    friction(o, r, { dur: 0.1, env: bell(0.25, 1.6), f: (u) => lerp(700, 340, u), q: 0.8, grit: 0.5, gritHz: 70, gain: 0.22 });
  }),
} satisfies Record<string, Recipe>;
export type Ground = keyof typeof STEPS;
