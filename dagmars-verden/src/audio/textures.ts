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

/** A night field with few in it: one answers another across the dark, and then nobody does. */
export function crickets(r: Rng): Clip {
  const s = 17, n = s * SR_LOW, long = new Float32Array(n + 2 * SR_LOW), b = noise(r, s, SR_LOW), bed = new Svf(SR_LOW, 620, 0.5), slow = tide(r, 4);
  wrap(b, (x, i) => bed.run(x).bp * (0.5 + 0.5 * slow(i / n)));
  rms([b], 0.016);
  const who = [[3920, 0.5, 31], [4310, 0.22, 27], [3650, 0.12, 36]] as const;
  for (let t = 0.6, k = 0; t < s - 0.5; k++) {
    const [f, g, hz] = who[k % 2 ? 1 + Math.floor(r() * 2) : 0]!, calls = 1 + Math.floor(r() * 3);
    for (let c = 0; c < calls; c++, t += between(r, 0.42, 0.6)) for (let i = 0, m = 3 + Math.floor(r() * 2); i < m; i++)
      for (const [h, a] of [[1, 1], [1.004, 0.6]] as const) ring(long, { t: t + i / hz, f: f * h * between(r, 0.998, 1.002), t60: 0.045, hit: 0.006, gain: g * a * (0.5 + 0.5 * (i / m)), sr: SR_LOW });
    t += between(r, 1.1, 3.4);
  }
  const d = fold(long, n);
  for (let i = 0; i < n; i++) b[i]! += d[i]! * 0.34;
  return { sr: SR_LOW, ch: [b], loop: true };
}
/** Thirteen squares of water overhead: pressure that leans on the ears, and far off something let go of its air. */
export function deepwater(r: Rng): Clip {
  const s = 13, n = s * SR_LOW, ch: Buf[] = [], lean = tide(r, 2);
  const far = Array.from({ length: 5 }, (_, i) => ({ t: ((i + r() * 0.7) / 5) * s, f: between(r, 210, 340), side: between(r, 0.2, 0.8) }));
  for (let c = 0; c < 2; c++) {
    const low = new Svf(SR_LOW), body = new Svf(SR_LOW), hum = new Svf(SR_LOW, 196, 14), own = tide(r, 5), b = noise(r, s, SR_LOW), dry = b.slice(), long = new Float32Array(n + SR_LOW);
    wrap(b, (x, i) => {
      const u = i / n, g = 0.6 * lean(u) + 0.4 * own(u);
      if ((i & 31) === 0) { low.tune(lerp(95, 190, g), 0.8); body.tune(lerp(240, 420, g), 1.6); }
      return low.run(x).lp * 0.8 + body.run(dry[(i + 9001) % n]!).bp * 0.34 * (0.25 + g) + hum.run(dry[(i + 777) % n]!).bp * 0.45 * own(u);
    });
    rms([b], 0.1);
    for (const l of far) for (let k = 0, t = l.t; k < 4; k++, t += between(r, 0.07, 0.16)) bubble24(long, t, l.f * (1 + 0.12 * k), 0.09 * (c ? l.side : 1 - l.side), 0.12);
    const d = fold(long, n);
    for (let i = 0; i < n; i++) b[i]! += d[i]!;
    ch.push(b);
  }
  return loop(ch, SR_LOW, 0.1);
}
/** Wind with nothing to blow in but one thread: thin, and its whistle never quite a note. */
export function high(r: Rng): Clip {
  const s = 14, n = s * SR_LOW, gust = tide(r, 4), ch: Buf[] = [];
  for (let c = 0; c < 2; c++) {
    const own = tide(r, 7), tone = tide(r, 5), thin = new Svf(SR_LOW), edge = new Svf(SR_LOW, 5200, 0.5), sing = new Svf(SR_LOW), sing2 = new Svf(SR_LOW), low = new Svf(SR_LOW, 300, 0.6), b = noise(r, s, SR_LOW), dry = b.slice();
    ch.push(wrap(b, (x, i) => {
      const u = i / n, g = gust(u) * 0.7 + own(u) * 0.3;
      if ((i & 31) === 0) { thin.tune(lerp(700, 1900, g), 0.8); const f = lerp(1080, 1420, tone(u)); sing.tune(f, 26); sing2.tune(f * 1.5, 30); }
      const y = dry[(i + 777) % n]!;
      return low.run(x).lp * 0.35 + thin.run(x).bp * (0.12 + 0.7 * g ** 1.4) + edge.run(dry[(i + 9001) % n]!).bp * 0.09 * g * g + (sing.run(y).bp + sing2.run(y).bp * 0.4) * 0.9 * g ** 2.5;
    }));
  }
  return loop(ch, SR_LOW, 0.1);
}
/** Glow-worms, if light could be heard: a cloud of hardly anything, in the key of the dark page. */
export function swarm(r: Rng): Clip {
  const s = 9, n = s * SR_LOW, b = new Float32Array(n);
  for (const m of [85, 92, 87, 97, 92, 99, 94, 104, 97, 99]) {
    // Whole turns in the loop, for the note as for its flicker.
    const k = Math.round(440 * 2 ** ((m - 69 + between(r, -0.08, 0.08)) / 12) * s), ph = r() * 6.283, come = tide(r, 5), flick = tide(r, 60), g = 2 ** (-(m - 85) / 9);
    for (let i = 0, a = 0; i < n; i++) { const u = i / n; if ((i & 31) === 0) a = g * come(u) ** 2 * (0.25 + flick(u)); b[i]! += Math.sin(6.2831853 * ((k * i) % n) / n + ph) * a; }
  }
  const air = noise(r, s, SR_LOW), f = new Svf(SR_LOW, 5200, 1.2), breath = tide(r, 90);
  wrap(air, (x, i) => f.run(x).bp * breath(i / n) ** 2);
  rms([b], 0.1); rms([air], 0.03);
  for (let i = 0; i < n; i++) b[i]! += air[i]!;
  return loop([b], SR_LOW, 0.07);
}
/** Wings of dusty paper: each moth beats in bouts, at its own rate, and then sits. */
export function moths(r: Rng): Clip {
  const s = 8, n = s * SR_LOW, b = noise(r, s, SR_LOW), dry = b.slice(), paper = new Svf(SR_LOW, 1250, 0.7), dust = new Svf(SR_LOW, 3600, 0.7), body = new Svf(SR_LOW, 260, 0.9);
  const wings = Array.from({ length: 5 }, () => ({ k: Math.round(between(r, 17, 29) * s), ph: r(), bout: tide(r, 9), tilt: tide(r, 3), g: between(r, 0.4, 1), lean: 0, on: 0 }));
  wrap(b, (x, i) => {
    const u = i / n;
    let w = 0;
    for (const m of wings) { if ((i & 31) === 0) { m.lean = m.ph + 0.4 * m.tilt(u); m.on = m.g * clamp((m.bout(u) - 0.5) * 4, 0, 1); } const p = (m.k * u + m.lean) % 1; w += m.on * (Math.min(1, p * 14) * Math.exp(-p * 7) * 1.3 + 0.5 * Math.min(1, ((p + 0.55) % 1) * 14) * Math.exp(-((p + 0.55) % 1) * 9)); }
    return paper.run(x).bp * w + dust.run(dry[(i + 9001) % n]!).bp * 0.4 * w * w + body.run(dry[(i + 777) % n]!).bp * 0.5 * w;
  });
  return loop([b], SR_LOW, 0.06);
}
/** An eraser as big as a door, there and back over the sheet: a soft body, the grain under it, crumbs rolling along. */
export function rub(r: Rng): Clip {
  const s = 6, n = s * SR_LOW, b = noise(r, s, SR_LOW), dry = b.slice(), body = new Svf(SR_LOW), felt = new Svf(SR_LOW), grain = new Svf(SR_LOW, 1900, 0.6), low = new Svf(SR_LOW, 130, 0.8), sway = tide(r, 7), rough = tide(r, 150);
  wrap(b, (x, i) => {
    const u = i / n, p = (8 * u + 0.16 * sway(u)) % 1, back = p < 0.54, q = back ? p / 0.54 : (p - 0.54) / 0.46, v = Math.sin(Math.PI * q) ** 0.8;
    if ((i & 31) === 0) { body.tune((back ? 290 : 350) * (0.8 + 0.4 * v), 1.3); felt.tune((back ? 700 : 860) * (0.8 + 0.35 * v), 1.1); }
    const g = (0.1 + v) * (0.6 + 0.6 * rough(u));
    return body.run(x).bp * 0.9 * g + felt.run(dry[(i + 4001) % n]!).bp * 0.45 * g + grain.run(dry[(i + 9001) % n]!).bp * 0.16 * g * v + low.run(dry[(i + 777) % n]!).lp * 0.7 * (0.3 + v);
  });
  rms([b], 0.1);
  const long = new Float32Array(n + SR_LOW / 4);
  for (let i = 0; i < 260; i++) ring(long, { t: r() * s, f: 420 * 4.5 ** r(), t60: between(r, 0.003, 0.012), gain: 0.16 * r() ** 2, sr: SR_LOW });
  const c = fold(long, n);
  for (let i = 0; i < n; i++) b[i]! += c[i]!;
  // Louder than any weather: it is what one runs from.
  return loop([b], SR_LOW, 0.26);
}
/** Rain on a sheet of paper as big as a country: drops one can count close by, and a hush of those one cannot. */
export function rain(r: Rng): Clip {
  const s = 9, n = s * SR_LOW, ch: Buf[] = [], thick = tide(r, 4), tap = Array.from({ length: 510 }, () => ({ t: r() * s, f: 480 * 5 ** r(), t60: between(r, 0.006, 0.03), g: 0.5 * Math.min(1, 0.07 / (r() + 0.05)), side: r() }));
  for (let c = 0; c < 2; c++) {
    const own = tide(r, 30), sheet = new Svf(SR_LOW, 1500, 0.6), fine = new Svf(SR_LOW, 4200, 0.5), b = noise(r, s, SR_LOW), dry = b.slice(), long = new Float32Array(n + SR_LOW / 4);
    wrap(b, (x, i) => { const u = i / n, g = 0.5 + 0.5 * thick(u); return (sheet.run(x).bp * 0.7 + fine.run(dry[(i + 9001) % n]!).bp * 0.45) * g * (0.75 + 0.35 * own(u)); });
    rms([b], 0.07);
    for (const d of tap) ring(long, { t: d.t, f: d.f, t60: d.t60, gain: d.g * (c ? d.side : 1 - d.side), hit: 0.0004, bend: 1.15, bendT: 0.006, sr: SR_LOW });
    const d = fold(long, n);
    for (let i = 0; i < n; i++) b[i]! += d[i]!;
    ch.push(b);
  }
  return loop(ch, SR_LOW, 0.09);
}
/** Snow makes no sound. This is what is left of the others: a breath behind wool, and a flake now and then that one believes one heard. */
export function snow(r: Rng): Clip {
  const s = 8, n = s * SR_LOW, b = noise(r, s, SR_LOW), wool = new Svf(SR_LOW), long = new Float32Array(n + SR_LOW), slow = tide(r, 3);
  wrap(b, (x, i) => { const u = i / n; if ((i & 31) === 0) wool.tune(lerp(260, 420, slow(u)), 0.6); return wool.run(x).bp * (0.6 + 0.5 * slow(u)); });
  rms([b], 0.05);
  for (let i = 0; i < 17; i++) ring(long, { t: r() * s, f: 2900 * 1.9 ** r(), t60: between(r, 0.05, 0.16), gain: 0.05 * r(), hit: 0.004, sr: SR_LOW });
  const d = fold(long, n);
  for (let i = 0; i < n; i++) b[i]! += d[i]!;
  return loop([b], SR_LOW, 0.05);
}
/** A wet finger round the rim of a glass, on A. The engine leads it along the sky. */
export function rim(r: Rng): Clip {
  const s = 4, n = s * SR_LOW, b = noise(r, s, SR_LOW), skin = new Svf(SR_LOW, 1760, 4), stick = tide(r, 46), sway = tide(r, 9);
  wrap(b, (x, i) => skin.run(x).bp * stick(i / n) ** 2);
  rms([b], 0.012);
  for (const [f, g] of [[880, 0.1], [880.5, 0.07], [1765, 0.022], [2411, 0.012]] as const) { const k = Math.round(f * s), ph = r() * 6.283; for (let i = 0; i < n; i++) b[i]! += Math.sin(6.2831853 * ((k * i) % n) / n + ph) * g * (0.7 + 0.5 * sway(i / n)); }
  return loop([b], SR_LOW, 0.1);
}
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
