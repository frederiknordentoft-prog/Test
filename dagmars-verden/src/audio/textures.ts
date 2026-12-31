// Endless material: what the pen reads from the paper, weather, and the air of the room.
// All loops are seamless because every filter runs through the loop twice and every modulation is periodic in it.
import { clamp, lerp } from '../core/math';
import type { Rng } from '../core/rng';
import { between, crackle, ring, Svf, SR, SR_LOW, white, type Clip } from './dsp';

type Buf = Float32Array<ArrayBuffer>;
/** Periodic wander in 0..1 over the loop: `cycles` is how fast. */
export function tide(r: Rng, cycles: number): (u: number) => number {
  const p = Array.from({ length: 5 }, (_, i) => [Math.max(1, Math.round(cycles * (0.4 + i * 0.45))), r() * 6.283, 1 / (1 + i * 0.6)] as const);
  const sum = p.reduce((a, q) => a + q[2], 0);
  return (u) => { let s = 0; for (const [k, ph, a] of p) s += a * Math.sin(6.2831853 * k * u + ph); return clamp(0.5 + (0.75 * s) / sum, 0, 1); };
}
/** Run `f` twice over the loop; the second pass starts from the state the first one ended in. */
export function wrap(b: Buf, f: (x: number, i: number) => number): Buf {
  const src = b.slice();
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < b.length; i++) b[i] = f(src[i]!, i);
  return b;
}
const noise = (r: Rng, s: number, sr: number): Buf => { const b = new Float32Array(Math.round(s * sr)); for (let i = 0; i < b.length; i++) b[i] = white(r); return b; };
/** Fold what rings past the end back onto the start. */
function fold(long: Buf, n: number): Buf { const b = long.slice(0, n); for (let i = n; i < long.length; i++) b[i - n]! += long[i]!; return b; }
export function rms(ch: readonly Float32Array[], to: number): void {
  let s = 0, n = 0;
  for (const c of ch) { for (const x of c) s += x * x; n += c.length; }
  const g = to / Math.sqrt(s / n + 1e-12);
  for (const c of ch) for (let i = 0; i < c.length; i++) c[i]! *= g;
}
const loop = (ch: Buf[], sr: number, to: number): Clip => { rms(ch, to); return { sr, ch, loop: true }; };

/** The tooth of the paper as the nib reads it: dense soft fibres and now and then a proud one. Played faster when the pen is faster. */
export function penTooth(r: Rng): Clip {
  const n = 5 * SR, long = new Float32Array(n + SR / 4);
  crackle(long, r, { dur: 5, rate: () => 800, lo: 1100, hi: 4800, ring: 0.0024, gain: 0.55, pow: 2 });
  crackle(long, r, { dur: 5, rate: () => 80, lo: 700, hi: 2600, ring: 0.006, gain: 0.6, pow: 1.6 });
  const patch = tide(r, 34), b = fold(long, n);
  return loop([wrap(b, (x, i) => x * (0.45 + 0.9 * patch(i / n)))], SR, 0.12);
}
/** The hush under it: graphite and air between hand and sheet. */
export function penHush(r: Rng): Clip {
  const b = noise(r, 4, SR), lp = new Svf(SR, 5200, 0.6), hp = new Svf(SR, 420, 0.7), slow = tide(r, 11), fine = noise(r, 4, SR), fl = new Svf(SR, 170, 0.7);
  wrap(fine, (x) => fl.run(x).lp);
  rms([fine], 1);
  return loop([wrap(b, (x, i) => hp.run(lp.run(x).lp).hp * (0.75 + 0.3 * slow(i / b.length)) * (1 + 0.28 * clamp(fine[i]!, -2, 2)))], SR, 0.12);
}
/** A loaded brush on wet paper: hair, film, and small bubbles closing. */
export function brushWet(r: Rng): Clip {
  const n = 6 * SR, b = noise(r, 6, SR), f = new Svf(SR), film = tide(r, 26), hair = tide(r, 90);
  wrap(b, (x, i) => { const u = i / n; if ((i & 31) === 0) f.tune(lerp(420, 1500, film(u)), 0.9); const y = f.run(x); return (y.bp + y.lp * 0.35) * (0.35 + 0.8 * hair(u)); });
  rms([b], 0.12);
  const long = new Float32Array(n + SR / 2);
  for (let i = 0; i < 190; i++) {
    const f0 = 380 * 5 ** r(), t60 = between(r, 0.012, 0.05), g = 0.16 * r() ** 2, n0 = Math.floor(r() * n), m = Math.round(t60 * SR), w = (6.2831853 * f0) / SR, a = between(r, 0.3, 0.9);
    let ph = 0;
    for (let j = 0; j < m; j++) { const u = j / m; long[n0 + j]! += Math.sin(ph) * g * Math.sin(Math.PI * Math.sqrt(u)) ** 2; ph += w * (1 + a * u); }
  }
  const d = fold(long, n);
  for (let i = 0; i < n; i++) b[i]! += d[i]!;
  return loop([b], SR, 0.12);
}
/** Rubber: soft stick and slip, more felt than squeak, with crumbs. */
export function rubber(r: Rng): Clip {
  const n = 5 * SR, b = noise(r, 5, SR), f1 = new Svf(SR), f2 = new Svf(SR), lp = new Svf(SR, 2600, 0.6), grip = tide(r, 21), wob = tide(r, 60);
  let ph = 0;
  wrap(b, (x, i) => {
    const u = i / n, g = grip(u);
    if ((i & 31) === 0) { f1.tune(lerp(300, 460, wob(u)), 3.2); f2.tune(lerp(880, 1250, wob(u)), 2.4); }
    ph += lerp(58, 92, g) / SR; if (ph > 1) ph -= 1;
    const slip = Math.exp(-ph * 5) * (0.4 + g);
    const y = x * (0.3 + slip);
    return f1.run(y).bp + f2.run(y).bp * 0.5 + lp.run(y).lp * 0.25;
  });
  const crumbs = new Float32Array(n + SR / 4);
  crackle(crumbs, r, { dur: 5, rate: () => 45, lo: 500, hi: 1900, ring: 0.007, gain: 0.35, pow: 1.8 });
  const c = fold(crumbs, n);
  for (let i = 0; i < n; i++) b[i]! += c[i]!;
  return loop([b], SR, 0.12);
}
/** Wind through dune grass: gusts open the filter, a hollow whistle rides on the strongest. */
export function wind(r: Rng): Clip {
  const s = 19, n = s * SR_LOW, gust = tide(r, 5), ch: Buf[] = [];
  for (let c = 0; c < 2; c++) {
    const own = tide(r, 9), tone = tide(r, 7), fine = tide(r, 40), lo = new Svf(SR_LOW), mid = new Svf(SR_LOW), hi = new Svf(SR_LOW, 4200, 0.6), hoot = new Svf(SR_LOW), hoot2 = new Svf(SR_LOW), b = noise(r, s, SR_LOW), dry = b.slice();
    ch.push(wrap(b, (x, i) => {
      const u = i / n, g = gust(u) * 0.75 + own(u) * 0.25;
      if ((i & 31) === 0) { lo.tune(lerp(140, 420, g), 0.7); mid.tune(lerp(380, 1150, g), 0.9); hoot.tune(lerp(430, 640, tone(u)), 22); hoot2.tune(lerp(430, 640, tone(u)) * 1.02, 16); }
      return lo.run(x).lp * 1.1 * (0.4 + 0.6 * g) + mid.run(x).bp * 0.75 * g ** 1.3 + hi.run(dry[(i + 9001) % n]!).bp * 0.1 * g * g * (0.5 + fine(u)) + hoot2.run(hoot.run(dry[(i + 777) % n]!).bp).bp * 0.65 * g ** 3;
    }));
  }
  return loop(ch, SR_LOW, 0.1);
}
/** A sea far away: three waves of different patience, each a swell and then its long retreat over sand. */
export function sea(r: Rng): Clip {
  const s = 27, n = s * SR_LOW, ch: Buf[] = [];
  const waves = [0.02, 0.36, 0.7].map((p) => ({ at: p + 0.03 * r(), size: between(r, 0.7, 1), rise: between(r, 0.085, 0.11), len: between(r, 0.3, 0.38), side: between(r, 0.3, 0.7) }));
  for (let c = 0; c < 2; c++) {
    const lo = new Svf(SR_LOW, 170, 0.6), body = new Svf(SR_LOW), hiss = new Svf(SR_LOW, 4600, 0.5), fizz = new Svf(SR_LOW, 14, 0.7), b = noise(r, s, SR_LOW), dry = b.slice();
    ch.push(wrap(b, (x, i) => {
      const u = i / n;
      let swell = 0, foam = 0;
      for (const w of waves) {
        const p = (u - w.at + 1) % 1, side = c ? w.side : 1 - w.side;
        if (p < w.rise) swell += w.size * (p / w.rise) ** 2.2 * (0.6 + side * 0.8);
        else if (p < w.rise + w.len) {
          const q = (p - w.rise) / w.len;
          swell += w.size * (1 - q) ** 3 * (0.6 + side * 0.8);
          foam += w.size * Math.min(1, q * 14) * (1 - q) ** 1.7 * (0.6 + side * 0.8);
        }
      }
      if ((i & 31) === 0) body.tune(300 + 620 * swell + 500 * foam, 0.55);
      return lo.run(x).lp * (0.5 + 0.7 * swell) + body.run(x).lp * 0.6 * (0.05 + swell * 0.9 + foam * 0.3) + hiss.run(dry[(i + 9001) % n]!).bp * 0.3 * foam * (0.6 + 14 * Math.abs(fizz.run(dry[(i + 777) % n]!).lp));
    }));
  }
  return loop(ch, SR_LOW, 0.1);
}
/** A canopy: every leaf for itself, and now and then all of them. Darker than the wind over the dunes. */
export function leaves(r: Rng): Clip {
  const s = 17, n = s * SR_LOW, gust = tide(r, 4), ch: Buf[] = [];
  for (let c = 0; c < 2; c++) {
    const own = tide(r, 7), shiver = tide(r, 110), low = new Svf(SR_LOW), leaf = new Svf(SR_LOW), edge = new Svf(SR_LOW, 3300, 0.6), tear = new Svf(SR_LOW, 38, 0.7), b = noise(r, s, SR_LOW), dry = b.slice();
    ch.push(wrap(b, (x, i) => {
      const u = i / n, g = gust(u) * 0.6 + own(u) * 0.4;
      if ((i & 31) === 0) { low.tune(lerp(180, 380, g), 0.6); leaf.tune(lerp(800, 1700, g), 0.6); }
      const torn = 0.5 + 6 * Math.abs(tear.run(dry[(i + 777) % n]!).lp);
      return low.run(x).lp * 0.45 * (0.4 + g) + leaf.run(dry[(i + 4001) % n]!).bp * 0.6 * (0.15 + g ** 1.3) * torn * (0.5 + shiver(u)) + edge.run(dry[(i + 9001) % n]!).bp * 0.22 * g ** 2 * torn;
    }));
  }
  return loop(ch, SR_LOW, 0.1);
}
/** A lake with almost nothing to say: water folding in under a bank, and small hollows closing. */
export function water(r: Rng): Clip {
  const s = 23, n = s * SR_LOW, ch: Buf[] = [];
  const laps = Array.from({ length: 11 }, (_, i) => ({ at: (i + between(r, -0.35, 0.35)) / 11, size: between(r, 0.4, 0.8), len: between(r, 0.035, 0.07), side: between(r, 0.15, 0.85) }));
  for (let c = 0; c < 2; c++) {
    const long = new Float32Array(n + SR_LOW), bed = new Svf(SR_LOW, 240, 0.6), fold1 = new Svf(SR_LOW), ripple = tide(r, 60), calm = tide(r, 6), b = noise(r, s, SR_LOW), dry = b.slice();
    wrap(b, (x, i) => {
      const u = i / n;
      let lap = 0;
      for (const l of laps) { const p = ((u - l.at + 1) % 1) / l.len; if (p < 1) lap += l.size * Math.sin(Math.PI * p ** 0.6) ** 2 * (c ? l.side : 1 - l.side); }
      if ((i & 31) === 0) fold1.tune(340 + 520 * lap + 160 * ripple(u), 1.1);
      return bed.run(x).lp * 0.42 * (0.5 + 0.5 * calm(u)) + fold1.run(dry[(i + 9001) % n]!).bp * (0.05 + lap) * (0.35 + 0.65 * ripple(u));
    });
    rms([b], 0.1);
    for (const l of laps) for (let k = 0, m = 2 + Math.floor(r() * 5); k < m; k++)
      bubble24(long, (l.at + 1 + l.len * between(r, 0.2, 0.9)) % 1 * s, between(r, 260, 780), 0.2 * l.size * r() * (c ? l.side : 1 - l.side), between(r, 0.04, 0.12));
    const d = fold(long, n);
    for (let i = 0; i < n; i++) b[i]! += d[i]!;
    ch.push(b);
  }
  return loop(ch, SR_LOW, 0.1);
}
const bubble24 = (out: Buf, t: number, f: number, gain: number, t60: number) => ring(out, { t, f: f * 1.5, t60, gain, hit: 0.003, bend: 1 / 1.5, bendT: 0.035, sr: SR_LOW });
/** Air through a nose as wide as a cave. The engine opens and closes it. in: hollow, narrowing. out: low, with loose skin in it. */
const nose = (r: Rng, out: boolean): Clip => {
  const s = 7, n = s * SR_LOW, ch: Buf[] = [], pace = tide(r, 5);
  // Whole flutters in the loop, their speed wandering but closing.
  const flap = new Float32Array(n);
  for (let i = 0, ph = 0; i < n; i++) { ph += (19 * s) / n; flap[i] = Math.max(0, Math.sin(6.2831853 * (ph + 0.9 * pace(i / n)))) ** 3; }
  for (let c = 0; c < 2; c++) {
    const a = new Svf(SR_LOW), h = new Svf(SR_LOW), chest = new Svf(SR_LOW, 115, 1.2), tone = tide(r, 4), rough = tide(r, 30), b = noise(r, s, SR_LOW), dry = b.slice();
    ch.push(wrap(b, (x, i) => {
      const u = i / n;
      if ((i & 31) === 0) { a.tune(out ? lerp(260, 380, tone(u)) : lerp(520, 700, tone(u)), out ? 0.7 : 1.5); h.tune(out ? 900 : lerp(1250, 1500, tone(u)), out ? 0.6 : 3); }
      const y = a.run(x).bp + h.run(dry[(i + 9001) % n]!).bp * (out ? 0.3 : 0.35);
      return out ? y * (0.6 + 0.3 * rough(u) + 0.7 * flap[i]!) + chest.run(dry[(i + 777) % n]!).bp * (0.7 + 1.1 * flap[i]!) : y * (0.75 + 0.35 * rough(u));
    }));
  }
  return loop(ch, SR_LOW, 0.1);
};
export const breathIn = (r: Rng) => nose(r, false);
export const breathOut = (r: Rng) => nose(r, true);
// Layers built from the same noise would cancel where they meet, hence the shifted copies above.
/** The room: a small wooden hall with paper on every wall. Bright echoes die first. */
export function hall(r: Rng): Clip {
  const len = 3.1, n = Math.round(len * SR), ch: Buf[] = [];
  // [centre Hz, t60, level]
  const bands = [[170, 2.1, 0.5], [420, 2.9, 0.9], [1050, 2.6, 0.8], [2400, 1.7, 0.5], [5200, 0.8, 0.26]] as const;
  for (let c = 0; c < 2; c++) {
    const b = new Float32Array(n), pre = Math.round((0.021 + c * 0.0017) * SR);
    for (const [f, t60, g] of bands) {
      const bp = new Svf(SR, f, 0.75), dec = Math.exp(-6.91 / (t60 * SR));
      let e = g;
      for (let i = pre; i < n; i++) { b[i]! += bp.run(white(r)).bp * e * Math.min(1, (i - pre) / (0.045 * SR) + 0.12); e *= dec; }
    }
    for (let k = 0; k < 9; k++) { const at = pre + Math.round(between(r, 0.001, 0.07) * SR); b[at]! += between(r, 0.5, 1.4) * (r() < 0.5 ? -1 : 1) * (1 - k * 0.07); }
    const soft = new Svf(SR, 6500, 0.6);
    for (let i = 0; i < n; i++) b[i] = soft.run(b[i]!).lp * Math.min(1, (n - i) / (0.3 * SR));
    ch.push(b);
  }
  return { sr: SR, ch, loop: false };
}
