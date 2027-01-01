import { clamp, lerp, smooth } from '../core/math';
import { hex, type RGB } from '../core/palette';
import { rng, type Rng } from '../core/rng';
import { Hatch, LayerBuilder, Mat, mix3, type Paint } from './builder';
import { slopeStrokes } from './land';
import type { Pt } from './geom';

/**
 * A plain in true perspective with one ravine running away through it. Depth is told by parallax: 1 is the plane of
 * play, 0 the horizon, and a point straight behind (X, Y) lies at VX (1 - par) + X par. Whoever draws here draws at the
 * camera the page was composed for; every point carries its own parallax, so all of it holds from anywhere.
 */
export type Ravine = {
  /** The lips in the plane of play, the height of the horizon, and where on it everything runs together. */
  x0: number; x1: number; horizon: number; vx: number;
  deep: number; seed: number;
  /** Rock in the sun and in the shade, the dark below, and the air between. */
  lit: [string, string]; dim: [string, string]; dark: string; air: string;
};
/** How far behind the plane of play the ravine closes, counted as 1 / par - 1. */
const END = 4.4;
const hash = (n: number) => { const v = Math.sin(n * 91.7) * 4373.1; return v - Math.floor(v); };
const beyond = (par: number) => 1 / par - 1;

export const plainY = (o: Ravine, par: number) => o.horizon * (1 - par);
/** x of one lip at a depth. side -1: the left one. */
export function lipX(o: Ravine, side: 1 | -1, par: number, ragged = 1): number {
  const z = beyond(clamp(par, 1 / (1 + END), 1)), off = smooth(0, 0.35, z);
  const mid = (o.x0 + o.x1) / 2 + 2.6 * Math.sin(1.55 * z) * smooth(0, 0.9, z), half = ((o.x1 - o.x0) / 2) * (1 - 0.16 * smooth(0, 1.4, z)) * (1 - smooth(1.5, END, z)) ** 0.9;
  const worn = ragged * off * (0.30 * Math.sin(z * 11 + side * 2) + 0.17 * Math.sin(z * 27 + side)) * Math.min(1, half / 1.5);
  return lerp(o.vx, mid + side * (half + worn), par);
}

/** Floor and walls: a box that narrows, one stretch behind the other. In it lies the cold air. */
export function gorge(o: Ravine): LayerBuilder {
  const l = new LayerBuilder(0), r = rng(o.seed), [dark, air] = [hex(o.dark), hex(o.air)];
  const zs = [END - 0.02];
  for (let z = END - 0.02; z > 0.02;) { z = Math.max(0, z - (0.045 + 0.08 * z) * (0.6 + 0.9 * r())); if (z < 0.05) z = 0; zs.push(z); }
  const deepAt = (z: number) => o.deep * (1 - smooth(0.6, END, z)) ** 0.8 + 0.2;
  const at = (z: number, X: number, Y: number, u: number, c: RGB, v = Y) => { const par = 1 / (1 + z); return { x: lerp(o.vx, X, par), y: plainY(o, par) + Y * par, par, u, v, c }; };
  const world = (z: number, side: 1 | -1) => { const par = 1 / (1 + z); return (lipX(o, side, par) - o.vx * (1 - par)) / par; };
  /** Down is dark, away is pale, and far down far away there is only air. */
  const veil = (c: RGB, z: number, Y: number, reach = 3.6): RGB => {
    const far = smooth(0, 3.2, z), low = smooth(-0.2, reach, Y), night = mix3(dark, air, 0.04 + 0.50 * far);
    return mix3(mix3(c, air, 0.45 * far), night, low * 0.97);
  };
  const floor = zs.map((z) => { const a = world(z, -1), b = world(z, 1), D = deepAt(z), run = 0.5 + 0.17 * Math.sin(z * 4.3);
    return [0, run - 0.10, run - 0.03, run + 0.03, run + 0.10, 1].map((u, i) => at(z, lerp(a + 0.4, b - 0.4, u), D, lerp(a, b, u), mix3(veil(dark, z, D), air, i === 2 || i === 3 ? 0.17 : 0), z * 16)); });
  // The camera dives a little after whoever falls: at the front everything goes on down.
  const BELOW = 12, sunk = floor.at(-1)!.map((q) => ({ ...q, y: q.y + BELOW }));
  l.face([...floor, sunk].flatMap((row, i, all) => (i && i + 1 < all.length ? [row, row] : [row])));
  // Beds of rock, each a little further out than the one above, light where it begins and dark under the next.
  const beds = [0, 0.55, 1.3, 2.5, 3.5, 5.2, 7.2, 10];
  for (const side of [-1, 1] as const) {
    const [hi, lo] = (side > 0 ? o.lit : o.dim).map(hex) as [RGB, RGB], tone = beds.map(() => r()), rows = [] as ReturnType<typeof at>[][];
    const wave = (z: number, k: number) => 0.13 * Math.sin(z * 9 + k * 2.1) + 0.08 * Math.sin(z * 23 + k) + 0.55 * (hash(Math.floor(z * 5.3 + 3) + k * 0.3) - 0.5);
    const lean = (z: number) => 0.34 + 0.34 * Math.sin(z * 8 + side) * Math.sin(z * 3.1 + 1) + 0.26 * Math.sin(z * 19 + 2 * Math.sin(z * 5));
    const row = (z: number, turned: number, cleft = 0, back = 0) => {
      const D = deepAt(z), k = D / o.deep, X = world(z, side), out: ReturnType<typeof at>[] = [];
      for (let b = 0; b < beds.length; b++) {
        const Y0 = b ? (beds[b]! + wave(z, b)) * k : -0.14, Y1 = b + 1 < beds.length ? (beds[b + 1]! + wave(z, b + 1)) * k : D, step = -side * (0.10 * b + 0.07 * Math.sin(z * 7 + b * 3)) * Math.min(1, k * 1.4);
        const base = b ? mix3(mix3(hi, lo, 0.25 + 0.5 * tone[b]!), lo, turned) : mix3(hi, lo, 0.3 * turned), y0 = b ? Y0 : -0.14;
        for (const [Y, s] of [[y0, 0], [Y0 + (Y1 - Y0) * 0.16, 0.12], [Y1 - 0.01, b ? 0.5 : 0.12]] as const) out.push(at(z, X + step + back * side * 3.5, Y, z * 16 + back * 2, veil(s === 0 && !b ? hi : mix3(mix3(mix3(base, hi, s === 0 ? 0.5 : 0), lo, s), dark, cleft), z, Math.max(Y, 0), side < 0 ? 2.3 : 3.4)));
      }
      const foot = out.at(-1)!;
      out.push({ ...foot, y: foot.y + BELOW * (1 - smooth(0, 0.12, z)) });
      return out;
    };
    // Now and then a cleft, dark in the middle.
    const cleft = zs.map((_, i) => (i && i + 2 < zs.length && r() < 0.2 ? 0.3 + 0.35 * r() : 0));
    for (let i = 0; i + 1 < zs.length; i++) { const crisp = 0.14 * r(); rows.push(row(zs[i]!, lean(zs[i]!) + crisp, cleft[i]), row(zs[i + 1]!, lean(zs[i + 1]!) + crisp, cleft[i + 1])); }
    // Behind the cut in front the wall goes on, so that nothing shines through where the edge has crumbled.
    rows.push(row(0, 0.6), row(0, 0.6, 0, 1));
    l.face(rows);
  }
  for (const [z, Y, w, h] of [[2.4, 2.4, 5, 1.0], [1.5, 4.4, 7, 1.5], [0.95, 5.2, 8, 1.8], [0.5, 7.6, 8, 2.0]] as const) {
    const par = 1 / (1 + z), mid = (world(z, -1) + world(z, 1)) / 2;
    l.par = par;
    for (let i = 0; i < 2; i++) {
      const x = lerp(o.vx, mid + (r() - 0.5) * 3, par), y = plainY(o, par) + (Y + i * 1.2) * par, a = (w * par) / 2, b = h * par;
      l.sheet([[x - a, y], [x - a * 0.4, y - b * 0.7], [x + a * 0.4, y - b * 0.5], [x + a, y], [x + a * 0.3, y + b * 0.6], [x - a * 0.5, y + b * 0.5]], { paint: o.air, mat: Mat.mist, shade: null, depth: 1.1, fill: 0.5 * par + 0.2, step: 0.3, drift: 0.5 * par });
    }
  }
  l.par = null;
  return l;
}

export type Land = {
  /** From this depth to that one, on the left, the right, or right across the end of the ravine. */
  side: 1 | -1 | 0; from: number; to: number; x0: number; x1: number;
  /** How high its crest stands above the plain. Near the lip it always comes down to it. */
  crest: (x: number) => number;
  top: string; low: string; rim: string; shade: string;
};
export type Laid = { crest: (x: number) => number; /** A point on it: u 0 at the crest, 1 at the front. */ on: (x: number, u: number) => { x: number; y: number; par: number } };
/** One sheet of land, from its crest forward to the next. Where the ravine cuts it the edge runs along the lip. */
export function land(l: LayerBuilder, r: Rng, o: Ravine, d: Land): Laid {
  const { from, to } = d, front = plainY(o, to), edge = (s: 1 | -1, par: number) => lipX(o, s, par);
  const span = Array.from({ length: 9 }, (_, i) => lerp(from, to, i / 8)), reach = d.side ? [Math.min(...span.map((p) => edge(d.side as 1 | -1, p))), Math.max(...span.map((p) => edge(d.side as 1 | -1, p)))] as const : null;
  const calm = (x: number) => (reach ? smooth(0, 6, Math.max(reach[0] - x, x - reach[1], 0)) : 1);
  const crest = (x: number) => plainY(o, from) - d.crest(x) * calm(x);
  const par = (x: number, y: number) => { const c = crest(x); return clamp(lerp(from, to, (y - c) / Math.max(front - c, 0.05)), from, 1); };
  const on = (x: number, u: number) => ({ x, y: lerp(crest(x), front, u), par: lerp(from, to, u) });
  const [top, low, rim, shade] = [d.top, d.low, d.rim, d.shade].map(hex) as [RGB, RGB, RGB, RGB];
  const paint: Paint = (x, y) => {
    const p = par(x, y), u = clamp((p - from) / (to - from), 0, 1), gap = Math.min(...(d.side ? [d.side] : [-1, 1] as const).map((s) => Math.abs(x - edge(s as 1 | -1, Math.max(p, 1 / (1 + END)))))) / p;
    // Patches of other growth, broad ones, lying flat.
    const patch = smooth(0.2, 0.9, Math.sin(x * 0.5 + d.from * 40) * Math.sin(u * 5 + x * 0.21));
    const c = mix3(mix3(top, low, smooth(0.04, 0.95, u) * 0.85 + 0.15 * patch), shade, 0.34 * smooth(0.62, 1, u) * smooth(0, 5, gap));
    return mix3(c, rim, 0.75 * (1 - smooth(0.05, 1.5, gap)));
  };
  const lip = (s: 1 | -1, a: number, b: number): Pt[] => { const n = Math.max(6, Math.round(Math.abs(beyond(a) - beyond(b)) * 12)), z0 = beyond(a), z1 = beyond(b); return Array.from({ length: n + 1 }, (_, i): Pt => { const p = 1 / (1 + lerp(z0, z1, i / n)); return [edge(s, p), plainY(o, p), i === 0 || i === n ? 1 : undefined]; }); };
  const ridge: Pt[] = [];
  const [a, b] = [d.side > 0 ? edge(1, from) : d.x0, d.side < 0 ? edge(-1, from) : d.x1];
  for (let x = a + 1; x < b - 0.6; x += 1.2) ridge.push([x, crest(x)]);
  const pts: Pt[] = [[a, crest(a), 1], ...ridge, [b, crest(b), 1]], under = to === 1 ? front + 2 : front;
  // The last one runs on under the ground in front, well back from the gap.
  const tuck = (s: 1 | -1): Pt[] => (to === 1 ? [[edge(s, 1) + s * 1.4, front + 0.3, 1], [edge(s, 1) + s * 1.4, under, 1]] : []);
  if (d.side < 0) pts.push(...lip(-1, from, to).slice(1), ...tuck(-1), [d.x0, under, 1]);
  else if (d.side > 0) pts.push([d.x1, under, 1], ...tuck(1).reverse(), ...lip(1, to, from).slice(0, -1));
  else { const end = 1 / (1 + END); pts.push([d.x1, front, 1], ...lip(1, to, end), ...lip(-1, end, to).slice(1), [d.x0, front, 1]); }
  // Its shadow falls on the land behind, as far off as the crest and fading towards the lip. One right around the sheet would lie at many depths, and fold into a hard end as soon as the camera walks on.
  l.par = from;
  l.beam([[a, crest(a)], ...ridge, [b, crest(b)]], () => 1.3 * from + 0.1, (x) => [0, 0, 0.23 * (reach ? smooth(0, 5 * from, d.side > 0 ? x - a : b - x) : 1)], Mat.shadow);
  l.par = par;
  l.sheet(pts, { paint, shade: null, step: 0.32, fill: 0.9, depth: 1.6, hatch: Hatch.slope, follow: crest });
  const strokes = (x0: number, x1: number) => { for (const [u, n] of [[0.12, 7], [0.42, 6], [0.72, 4]] as const) slopeStrokes(l, r, (x) => on(x, u).y, x0, x1, n, 0.25, [mixHex(top, rim, 0.5), mixHex(low, shade, 0.25), mixHex(top, low, 0.6)], 0.9); };
  if (d.side <= 0) strokes(d.x0 + 1, (reach ? reach[0] : edge(-1, to)) - 0.8);
  if (d.side >= 0) strokes((reach ? reach[1] : edge(1, to)) + 0.8, d.x1 - 1);
  l.par = null;
  return { crest, on };
}
const mixHex = (a: RGB, b: RGB, t: number) => `#${mix3(a, b, t).map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('')}`;

/** What grows along the lip leans out over it. Every tuft stands at its own depth. */
export function fringe(l: LayerBuilder, r: Rng, o: Ravine, side: 1 | -1, from: number, to: number, paints: readonly string[], h = 0.75) {
  for (let z = beyond(from); z > beyond(to);) {
    const p = 1 / (1 + z), y = plainY(o, p), x = lipX(o, side, p), n = 2 + Math.floor(r() * 5);
    l.par = p;
    if (r() < 0.7) for (let i = 0; i < n; i++) {
      const a = -side * (0.5 + 0.9 * r()) + (r() - 0.5) * 0.9, len = h * p * (0.45 + 0.7 * r()), bx = x + side * (0.08 + 0.3 * r()) * p, droop = 0.9 * len * r();
      l.strip([[bx, y + 0.05 * p], [bx + Math.sin(a) * len * 0.5, y - Math.cos(a) * len * 0.6], [bx + Math.sin(a) * len * 1.05, y - Math.cos(a) * len * 0.7 + droop * 0.5], [bx + Math.sin(a) * len * 1.35, y - Math.cos(a) * len * 0.5 + droop]], (t) => 0.05 * p * (1 - t) ** 0.8 + 0.004, { paint: paints[i % paints.length]!, shade: null, step: len / 5, bend: { x: bx, y, height: len * 1.4, flex: 0.09, wilt: 0.3 } });
    }
    z -= (0.05 + 0.09 * z) * (0.6 + r());
  }
  l.par = null;
}
