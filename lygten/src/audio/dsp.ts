// Offline synthesis primitives. Everything adds into plain Float32Arrays, so it runs in a worker, in node and in tests.
import { clamp } from '../core/math';
import type { Rng } from '../core/rng';

export const SR = 48000;
/** Slow, dark material (strings, sea) is rendered at half rate to save memory. */
export const SR_LOW = 24000;
/** loop: seamless from end to start. */
export type Clip = { sr: number; ch: Float32Array<ArrayBuffer>[]; loop: boolean };
/** Shape over normalised time 0..1. */
export type Curve = (u: number) => number;

export const seconds = (s: number, sr = SR) => new Float32Array(Math.round(s * sr));
export const mono = (b: Float32Array<ArrayBuffer>, sr = SR): Clip => ({ sr, ch: [b], loop: false });
export const midiHz = (m: number) => 440 * 2 ** ((m - 69) / 12);
export const dbGain = (db: number) => 10 ** (db / 20);
export const white = (r: Rng) => r() * 2 - 1;
export const between = (r: Rng, a: number, b: number) => a + (b - a) * r();
/** 0 at both ends, 1 at `peak`; `tail` > 1 falls faster at first. */
export const bell = (peak: number, tail = 1): Curve => (u) =>
  u <= 0 || u >= 1 ? 0 : u < peak ? Math.sin((Math.PI / 2) * (u / peak)) ** 2 : Math.cos((Math.PI / 2) * ((u - peak) / (1 - peak))) ** (2 * tail);

/** State variable filter (trapezoidal), stable while its cutoff moves. */
export class Svf {
  lp = 0; bp = 0; hp = 0;
  private s1 = 0; private s2 = 0; private g = 0; private k = 1; private a = 0;
  constructor(readonly sr: number, f = 1000, q = 0.707) { this.tune(f, q); }
  tune(f: number, q: number): this {
    this.g = Math.tan((Math.PI * clamp(f, 5, this.sr * 0.46)) / this.sr);
    this.k = 1 / q;
    this.a = 1 / (1 + this.g * (this.g + this.k));
    return this;
  }
  run(x: number): this {
    const v1 = this.a * (this.s1 + this.g * (x - this.s2));
    const v2 = this.s2 + this.g * v1;
    this.s1 = 2 * v1 - this.s1;
    this.s2 = 2 * v2 - this.s2;
    this.lp = v2; this.bp = v1 * this.k; this.hp = x - v1 * this.k - v2;
    return this;
  }
}

/** Slow random wander in about -1..1, smooth at `hz`. */
export function wander(r: Rng, hz: number, sr = SR): () => number {
  const a = 1 - Math.exp((-2 * Math.PI * hz) / sr), norm = 1.6 / Math.sqrt(a);
  let x = 0, y = 0;
  return () => { x += a * (white(r) - x); y += a * (x - y); return clamp(y * norm, -1.4, 1.4); };
}

type At = { t?: number; gain?: number };

/** Something dragged over a fibrous surface: band noise whose level is torn up by the grain. */
export function friction(out: Float32Array, r: Rng, o: At & { dur: number; env: Curve; f: Curve; q?: number; grit?: number; gritHz?: number; sr?: number }) {
  const sr = o.sr ?? SR, n0 = Math.round((o.t ?? 0) * sr), n = Math.round(o.dur * sr);
  const f1 = new Svf(sr), f2 = new Svf(sr), grain = wander(r, o.gritHz ?? 60, sr);
  const g = (o.gain ?? 1) * 2, grit = o.grit ?? 0.6, q = o.q ?? 0.8;
  for (let i = 0; i < n && n0 + i < out.length; i++) {
    const u = i / n;
    if ((i & 15) === 0) { const f = o.f(u); f1.tune(f, q); f2.tune(f * 1.12, q); }
    const tear = 1 - grit + grit * 2.2 * grain() ** 2;
    out[n0 + i]! += f2.run(f1.run(white(r)).bp).bp * o.env(u) * tear * g;
  }
}

/** Fibres and creases letting go: Poisson clicks with power-law strength, each a tiny damped ring. */
export function crackle(out: Float32Array, r: Rng, o: At & { dur: number; rate: Curve; lo: number; hi: number; ring?: number; pow?: number }) {
  const g = o.gain ?? 1, t0 = o.t ?? 0;
  let most = 1;
  for (let i = 0; i <= 24; i++) most = Math.max(most, o.rate(i / 24));
  for (let t = 0; ;) {
    t += -Math.log(1 - r() * 0.9999) / most;
    if (t >= o.dur) break;
    // Where fewer fibres give way, they also give way with less force.
    const busy = o.rate(t / o.dur) / most;
    if (r() > busy) continue;
    const amp = Math.min(1, 0.06 * (1 - r() * 0.98) ** (-1 / (o.pow ?? 1.2))) * Math.sqrt(busy);
    ring(out, { t: t0 + t, f: o.lo * (o.hi / o.lo) ** r(), t60: (o.ring ?? 0.006) * between(r, 0.4, 1.8), gain: g * amp * (r() < 0.5 ? -1 : 1), hit: 0.00008 });
  }
}

/** One decaying partial with a soft contact. bend: start this many times higher and settle. */
export function ring(out: Float32Array, o: At & { f: number; t60: number; hit?: number; bend?: number; bendT?: number; phase?: number; sr?: number }) {
  const sr = o.sr ?? SR, n0 = Math.round((o.t ?? 0) * sr), n = Math.min(out.length - n0, Math.ceil(o.t60 * 1.15 * sr));
  const dec = Math.exp(-6.91 / (o.t60 * sr)), hitK = 1 - Math.exp(-1 / ((o.hit ?? 0.0005) * sr)), bendK = Math.exp(-1 / ((o.bendT ?? 0.02) * sr));
  const w = (2 * Math.PI * o.f) / sr, end = Math.min(200, n);
  let e = o.gain ?? 1, a = 0, ph = o.phase ?? 0, b = (o.bend ?? 1) - 1;
  for (let i = 0; i < n; i++) {
    a += hitK * (1 - a); e *= dec;
    out[n0 + i]! += Math.sin(ph) * e * a * Math.min(1, (n - i) / end);
    ph += w * (1 + b); b *= bendK;
  }
}

/** A struck solid: [Hz, t60, level] modes, each a little different every time. */
export function strike(out: Float32Array, r: Rng, modes: readonly (readonly [number, number, number])[], o: At & { hit?: number; loose?: number } = {}) {
  const l = o.loose ?? 0.04;
  for (const [f, t60, a] of modes)
    ring(out, { t: o.t ?? 0, f: f * between(r, 1 - l, 1 + l), t60: t60 * between(r, 0.8, 1.2), gain: (o.gain ?? 1) * a * between(r, 0.75, 1.1), hit: o.hit ?? 0.0006 });
}

/** Water: a bubble rings and rises as it closes. */
export const bubble = (out: Float32Array, o: { t: number; f: number; gain: number; rise?: number; t60?: number }) =>
  ring(out, { t: o.t, f: o.f * (o.rise ?? 1.5), t60: o.t60 ?? 0.09, gain: o.gain, hit: 0.002, bend: 1 / (o.rise ?? 1.5), bendT: 0.03 });

/** Stick-slip: leather, a binding, bent card. Irregular pulses through a body. */
export function creak(out: Float32Array, r: Rng, o: At & { dur: number; env: Curve; rate: Curve; body: readonly (readonly [number, number, number])[] }) {
  const n0 = Math.round((o.t ?? 0) * SR), n = Math.round(o.dur * SR), g = o.gain ?? 1;
  const fs = o.body.map(([f, q]) => new Svf(SR, f, q));
  let next = 0, pulse = 0;
  for (let i = 0; i < n && n0 + i < out.length; i++) {
    const u = i / n;
    if (--next <= 0) { next = (SR / o.rate(u)) * between(r, 0.6, 1.5); pulse = between(r, 0.4, 1); }
    pulse *= 0.93;
    const x = pulse * (0.7 + 0.5 * white(r));
    let y = 0;
    for (let k = 0; k < fs.length; k++) y += fs[k]!.run(x).bp * o.body[k]![2];
    out[n0 + i]! += y * o.env(u) * g;
  }
}

/** Remove DC and rumble, and guarantee silence at both ends. */
export function clean(b: Float32Array<ArrayBuffer>, sr = SR, hpHz = 35, fadeIn = 0.001, fadeOut = 0.03) {
  const hp = new Svf(sr, hpHz, 0.707), n = b.length, a = Math.max(1, fadeIn * sr), z = Math.max(1, Math.min(fadeOut * sr, n / 2));
  for (let i = 0; i < n; i++) b[i] = hp.run(b[i]!).hp * Math.min(1, i / a) * Math.min(1, (n - 1 - i) / z);
  return b;
}

/** What the ear makes of it (ITU-R BS.1770 weighting), as summed energy per sample. */
function weighted(c: Clip): Float32Array {
  const e = new Float32Array(c.ch[0]!.length), { sr } = c;
  for (const ch of c.ch) {
    const k = Math.tan((Math.PI * 1681.97) / sr), vh = 10 ** (3.99984 / 20), vb = vh ** 0.4996667, q = 0.7071752, a0 = 1 + k / q + k * k;
    const b0 = (vh + (vb * k) / q + k * k) / a0, b1 = (2 * (k * k - vh)) / a0, b2 = (vh - (vb * k) / q + k * k) / a0, a1 = (2 * (k * k - 1)) / a0, a2 = (1 - k / q + k * k) / a0;
    const hp = new Svf(sr, 38.135, 0.5003);
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < ch.length; i++) {
      const x = ch[i]!, y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
      x2 = x1; x1 = x; y2 = y1; y1 = y;
      const z = hp.run(y).hp;
      e[i]! += z * z;
    }
  }
  return e;
}
/** LUFS: the loudest window of `win` seconds, or the whole of it. A mono clip counts as played on both sides. */
export function lufs(c: Clip, win?: number): number {
  const e = weighted(c), n = Math.min(e.length, win ? Math.round(win * c.sr) : e.length), both = c.ch.length === 1 ? 2 : 1;
  let sum = 0, max = 0;
  for (let i = 0; i < e.length; i++) { sum += e[i]!; if (i >= n) sum -= e[i - n]!; if (sum > max) max = sum; }
  return 10 * Math.log10((both * max) / (win ? win * c.sr : n) + 1e-12) - 0.691;
}

/** Scale to a loudness (loudest tenth of a second; a loop: all of it). Soft-limits what would exceed the peak ceiling. */
export function level(c: Clip, db: number): Clip {
  const g = dbGain(db - lufs(c, c.loop ? undefined : 0.1));
  for (const ch of c.ch) for (let i = 0; i < ch.length; i++) {
    const x = ch[i]! * g, a = Math.abs(x);
    ch[i] = a < 0.6 ? x : Math.sign(x) * (0.6 + 0.35 * Math.tanh((a - 0.6) / 0.35));
  }
  return c;
}

/** Every other sample, after taking away what would fold back. */
export function halve(c: Clip): Clip {
  return { ...c, sr: c.sr / 2, ch: c.ch.map((b) => {
    const a = new Svf(c.sr, 9500, 0.54), z = new Svf(c.sr, 9500, 1.3), out = new Float32Array(b.length >> 1);
    for (let i = 0; i < out.length * 2; i++) { const y = z.run(a.run(b[i]!).lp).lp; if (i % 2 === 0) out[i >> 1] = y; }
    return out;
  }) };
}
