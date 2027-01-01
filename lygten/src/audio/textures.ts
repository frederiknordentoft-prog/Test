// Endless material: the air of each place, and the rooms it stands in.
// All loops are seamless because every filter runs through the loop twice and every modulation is periodic in it.
import { clamp, lerp } from '../core/math';
import type { Rng } from '../core/rng';
import { between, ring, Svf, SR, SR_LOW, white, type Clip } from './dsp';

type Buf = Float32Array<ArrayBuffer>;
/** Periodic wander in 0..1 over the loop: `cycles` is how fast. Read from a table: it is asked for every sample. */
export function tide(r: Rng, cycles: number): (u: number) => number {
  const p = Array.from({ length: 5 }, (_, i) => [Math.max(1, Math.round(cycles * (0.4 + i * 0.45))), r() * 6.283, 1 / (1 + i * 0.6)] as const), sum = p.reduce((a, q) => a + q[2], 0);
  const n = Math.max(256, 2 ** Math.ceil(Math.log2(cycles * 48))), table = new Float32Array(n + 1);
  for (let i = 0; i <= n; i++) { let s = 0; for (const [k, ph, a] of p) s += a * Math.sin((6.2831853 * k * i) / n + ph); table[i] = clamp(0.5 + (0.75 * s) / sum, 0, 1); }
  return (u) => { const x = (u - Math.floor(u)) * n, i = x | 0; return table[i]! + (table[i + 1]! - table[i]!) * (x - i); };
}
/** Run `f` over the loop, having first run it over the last two seconds: it starts from the state it will end in. */
export function wrap(b: Buf, f: (x: number, i: number) => number): Buf {
  const from = Math.max(0, b.length - 2 * SR_LOW);
  for (let i = from; i < b.length; i++) f(b[i]!, i);
  for (let i = 0; i < b.length; i++) b[i] = f(b[i]!, i);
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

/** Wind through dune grass: gusts open the filter, a hollow whistle rides on the strongest. */
export function wind(r: Rng): Clip {
  const s = 15, n = s * SR_LOW, gust = tide(r, 5), ch: Buf[] = [];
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
  const s = 21, n = s * SR_LOW, ch: Buf[] = [];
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
  const s = 17, n = s * SR_LOW, ch: Buf[] = [];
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
// Layers built from the same noise would cancel where they meet, hence the shifted copies above.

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
/** Lay one loop over another of any length: what is left over is folded back in, and its seam hidden in a long crossfade. */
function over(a: Clip, b: Clip, g: number): Clip {
  const n = a.ch[0]!.length, m = b.ch[0]!.length;
  a.ch.forEach((d, c) => { const s = b.ch[c % b.ch.length]!, x = Math.min(SR_LOW * 2, m >> 2);
    for (let i = 0; i < n; i++) { const w = clamp((i - (n - x)) / x, 0, 1); d[i]! += g * (w ? s[i % m]! * Math.cos(w * 1.5708) + s[(((i - n) % m) + m) % m]! * Math.sin(w * 1.5708) : s[i % m]!); } });
  return a;
}
/** Deep under the ground: still air in long rooms, and now and then it is as if the air is drawn in, and let go. */
function cave(r: Rng): Clip {
  const s = 16, n = s * SR_LOW, ch: Buf[] = [], lean = tide(r, 2);
  for (let c = 0; c < 2; c++) {
    const low = new Svf(SR_LOW), body = new Svf(SR_LOW), hum = new Svf(SR_LOW, 147, 16), lung = new Svf(SR_LOW), own = tide(r, 5), b = noise(r, s, SR_LOW), dry = b.slice();
    ch.push(wrap(b, (x, i) => {
      const u = i / n, g = 0.6 * lean(u) + 0.4 * own(u), p = (2 * u) % 1, inn = p < 0.4 ? Math.sin((Math.PI * p) / 0.4) ** 2 : 0, out = p > 0.45 && p < 0.95 ? Math.sin((Math.PI * (p - 0.45)) / 0.5) ** 1.5 : 0;
      if ((i & 31) === 0) { low.tune(lerp(110, 210, g), 0.8); body.tune(lerp(260, 430, g), 1.4); lung.tune(inn ? 420 + 260 * inn : 250 + 130 * out, 1.3); }
      return low.run(x).lp * 0.7 + body.run(dry[(i + 9001) % n]!).bp * 0.3 * (0.3 + g) + hum.run(dry[(i + 777) % n]!).bp * 0.4 * own(u) + lung.run(dry[(i + 5003) % n]!).bp * (0.5 * inn + 0.8 * out);
    }));
  }
  return loop(ch, SR_LOW, 0.1);
}
/** Fog on black water: almost no sound, and under it two tones that cannot agree. */
function mire(r: Rng): Clip {
  const s = 16, n = s * SR_LOW, ch: Buf[] = [];
  for (let c = 0; c < 2; c++) {
    const a = new Svf(SR_LOW, 110, 24), b2 = new Svf(SR_LOW, 164 + 3 * c, 26), fog = new Svf(SR_LOW, 360, 0.6), reed = new Svf(SR_LOW, 2600, 1), come = tide(r, 4), rust = tide(r, 24), b = noise(r, s, SR_LOW), dry = b.slice();
    ch.push(wrap(b, (x, i) => {
      const u = i / n;
      return a.run(x).bp * 1.3 * come(u) + b2.run(dry[(i + 777) % n]!).bp * 1.1 * (1 - come(u)) + fog.run(dry[(i + 4001) % n]!).lp * 0.2 + reed.run(dry[(i + 9001) % n]!).bp * 0.07 * rust(u) ** 3;
    }));
  }
  return loop(ch, SR_LOW, 0.1);
}
/** An old house at night, from inside: weather on the other side of the wall, a draught that has found a crack. */
function house(r: Rng): Clip {
  const s = 17, n = s * SR_LOW, ch: Buf[] = [], gust = tide(r, 4);
  for (let c = 0; c < 2; c++) {
    const wall = new Svf(SR_LOW), wall2 = new Svf(SR_LOW, 330, 0.7), crack = new Svf(SR_LOW), dust = new Svf(SR_LOW, 1500, 0.5), own = tide(r, 6), tone = tide(r, 5), b = noise(r, s, SR_LOW), dry = b.slice();
    ch.push(wrap(b, (x, i) => {
      const u = i / n, g = 0.7 * gust(u) + 0.3 * own(u);
      if ((i & 31) === 0) { wall.tune(lerp(120, 260, g), 1); crack.tune(lerp(560, 800, tone(u)), 30); }
      return wall2.run(wall.run(x).lp).lp * (0.35 + g) + crack.run(dry[(i + 777) % n]!).bp * 1.1 * g ** 4 + dust.run(dry[(i + 9001) % n]!).bp * 0.035;
    }));
  }
  return loop(ch, SR_LOW, 0.1);
}
/** Rain that is thrown, not falling, on stone. */
function rain(r: Rng): Clip {
  const s = 11, n = s * SR_LOW, ch: Buf[] = [], gust = tide(r, 6);
  for (let c = 0; c < 2; c++) {
    const sheet = new Svf(SR_LOW, 2300, 0.5), low = new Svf(SR_LOW, 700, 0.6), own = tide(r, 14), b = noise(r, s, SR_LOW), dry = b.slice(), long = new Float32Array(n + SR_LOW / 2);
    wrap(b, (x, i) => { const g = 0.25 + 0.6 * gust(i / n) + 0.3 * own(i / n); return (sheet.run(x).bp + low.run(dry[(i + 4001) % n]!).bp * 0.5) * g; });
    rms([b], 0.1);
    for (let i = 0; i < 700; i++) ring(long, { t: r() * s, f: 700 * 4 ** r(), t60: between(r, 0.004, 0.014), gain: 0.3 * r() ** 2, sr: SR_LOW });
    const d = fold(long, n);
    for (let i = 0; i < n; i++) b[i]! += d[i]!;
    ch.push(b);
  }
  return loop(ch, SR_LOW, 0.1);
}
/** A hall too large for its walls: the air itself has a pitch, and glass that remembers a sound. */
function vast(r: Rng): Clip {
  const s = 16, n = s * SR_LOW, ch: Buf[] = [], swell = tide(r, 2);
  for (let c = 0; c < 2; c++) {
    const low = new Svf(SR_LOW), a = new Svf(SR_LOW, 146.8, 20), b2 = new Svf(SR_LOW, 220 + c, 24), high = new Svf(SR_LOW, 1400, 0.5), own = tide(r, 4), b = noise(r, s, SR_LOW), dry = b.slice();
    wrap(b, (x, i) => {
      const u = i / n, g = 0.6 * swell(u) + 0.4 * own(u);
      if ((i & 31) === 0) low.tune(lerp(130, 300, g), 0.7);
      return low.run(x).lp * (0.4 + 0.6 * g) + a.run(dry[(i + 777) % n]!).bp * 1.2 * g + b2.run(dry[(i + 4001) % n]!).bp * 0.9 * own(u) + high.run(dry[(i + 9001) % n]!).bp * 0.05;
    });
    rms([b], 0.1);
    for (const m of [86, 93, 88]) { const k = Math.round(440 * 2 ** ((m - 69) / 12) * s) + c, ph = r() * 6.283, come = tide(r, 3); for (let i = 0, g = 0; i < n; i++) { if ((i & 31) === 0) g = 0.006 * come(i / n) ** 3; b[i]! += Math.sin(6.2831853 * ((k * i) % n) / n + ph) * g; } }
    ch.push(b);
  }
  return loop(ch, SR_LOW, 0.1);
}

export type Bed = 'skov' | 'mark' | 'hule' | 'mose' | 'hus' | 'storm' | 'hav' | 'bjerg' | 'sal';
/** lufs: how loud the place is by itself. */
export const BEDS: Record<Bed, { lufs: number; room: Room; inside?: boolean; make: (r: Rng) => Clip }> = {
  skov: { lufs: -32, room: 'stammer', make: leaves },
  mark: { lufs: -32, room: 'ude', make: wind },
  hule: { lufs: -32, room: 'klippe', inside: true, make: cave },
  mose: { lufs: -33, room: 'ude', make: (r) => over(mire(r), water(r), 0.55) },
  hus: { lufs: -35, room: 'stue', inside: true, make: house },
  storm: { lufs: -28.5, room: 'ude', make: (r) => over(over(wind(r), rain(r), 0.35), sea(r), 0.7) },
  hav: { lufs: -31, room: 'ude', make: sea },
  bjerg: { lufs: -32, room: 'ude', make: high },
  sal: { lufs: -33, room: 'hal', inside: true, make: vast },
};

// ---- Rooms ----
type Band = readonly [hz: number, t60: number, level: number];
/** Bright echoes die first. pre: seconds to the nearest wall. swell: how long the room takes to fill. first: single reflections, [how many, over how long, how strong]. */
const ROOMS = {
  /** Where the music is played. */
  musik: { len: 3.1, pre: 0.021, swell: 0.045, first: [9, 0.07, 1], bands: [[170, 2.1, 0.5], [420, 2.9, 0.9], [1050, 2.6, 0.8], [2400, 1.7, 0.5], [5200, 0.8, 0.26]] },
  /** Trunk behind trunk: many small answers, no walls. */
  stammer: { len: 1.5, pre: 0.03, swell: 0.16, first: [26, 0.42, 1.1], bands: [[240, 0.9, 0.5], [600, 1.2, 0.8], [1400, 1, 0.6], [3000, 0.5, 0.25]] },
  /** Nothing to answer but something a long way off. */
  ude: { len: 1.9, pre: 0.09, swell: 0.3, first: [7, 0.5, 0.6], bands: [[260, 1.3, 0.8], [700, 1.5, 0.7], [1500, 0.9, 0.3]] },
  klippe: { len: 3.6, pre: 0.016, swell: 0.03, first: [16, 0.15, 1.5], bands: [[140, 3.3, 0.7], [360, 3.6, 1], [900, 2.8, 0.7], [2100, 1.5, 0.35], [4600, 0.6, 0.12]] },
  /** Boards, a slanting roof, dust on everything. */
  stue: { len: 0.8, pre: 0.006, swell: 0.008, first: [14, 0.035, 1.4], bands: [[190, 0.5, 0.9], [480, 0.6, 0.9], [1100, 0.45, 0.55], [2600, 0.28, 0.25]] },
  hal: { len: 4.2, pre: 0.034, swell: 0.09, first: [11, 0.16, 1.1], bands: [[150, 3.9, 0.6], [400, 4.2, 0.9], [1000, 3.5, 0.75], [2400, 2, 0.4], [5000, 0.9, 0.16]] },
} satisfies Record<string, { len: number; pre: number; swell: number; first: readonly [number, number, number]; bands: readonly Band[] }>;
export type Room = keyof typeof ROOMS;
export const ROOM_NAMES = Object.keys(ROOMS) as Room[];
/** An impulse response. */
export function room(r: Rng, name: Room): Clip {
  const { len, pre: p0, swell, first, bands } = ROOMS[name], n = Math.round(len * SR), ch: Buf[] = [];
  for (let c = 0; c < 2; c++) {
    const b = new Float32Array(n), pre = Math.round((p0 + c * 0.0017) * SR), fill = swell * SR;
    for (const [f, t60, g] of bands) {
      const bp = new Svf(SR, f, 0.75), dec = Math.exp(-6.91 / (t60 * SR));
      let e = g;
      for (let i = pre; i < n; i++) { b[i]! += bp.run(white(r)).bp * e * Math.min(1, (i - pre) / fill + 0.12); e *= dec; }
    }
    for (let k = 0; k < first[0]; k++) b[pre + Math.round(between(r, 0.001, first[1]) * SR)]! += first[2] * between(r, 0.5, 1.4) * (r() < 0.5 ? -1 : 1) * (1 - (0.65 * k) / first[0]);
    const soft = new Svf(SR, name === 'musik' ? 6500 : 4200, 0.6);
    for (let i = 0; i < n; i++) b[i] = soft.run(b[i]!).lp * Math.min(1, (n - i) / (0.2 * len * SR));
    ch.push(b);
  }
  return { sr: SR, ch, loop: false };
}
