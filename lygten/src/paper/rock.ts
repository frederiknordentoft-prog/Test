import { clamp, smooth } from '../core/math';
import { hex } from '../core/palette';
import type { Rng } from '../core/rng';
import { Hatch, LayerBuilder, Mat, mix3, wash, type Paint, type Shade } from './builder';
import type { Pt } from './geom';

export type Tones = { light: string; mid: string; shade: string; deep: string; flint: string };
type Chalk = {
  x0: number; x1: number; top: (x: number) => number; foot: number | ((x: number) => number);
  /** Average width of a fold, and how far the ridges wander. */
  fold: number; wander?: number; tones: Tones; /** Heights of the flint beds. */ beds?: readonly number[];
  /** Height over which everything sinks into the deep tone, or none. */
  sink?: [number, number];
  shade?: Shade | null; line?: number;
  /** Outline of the left end; straight down when missing. */
  left?: readonly Pt[]; right?: readonly Pt[];
  /** Heights between which anybody will ever see it: facets, shelves and the lead crack go there. */
  show?: [number, number];
  /** How deep the one crack goes that leads through the whole wall, 0..1. None when missing. */
  crack?: number;
  /** Line weight of the shelves. They are so thin that their two cut edges meet and break up into blocks wherever the rock is dark: there 0, and the paint alone says which side is lit. */
  shelf?: number;
};
/** Widths of the folds: a few broad walls, many slivers. */
const FOLDS = [1.9, 0.5, 1.2, 0.4, 2.5, 0.85, 0.45, 1.5, 0.6];

/**
 * Chalk folded like a fan: every pleat is its own sheet, from one ridge to the next. Right of a ridge the face turns
 * away from the low sun and is cool; towards the next ridge it turns back and catches the light.
 */
export function chalk(l: LayerBuilder, r: Rng, o: Chalk) {
  const { light, mid, shade, deep } = Object.fromEntries(Object.entries(o.tones).map(([k, v]) => [k, hex(v)])) as Record<keyof Tones, [number, number, number]>;
  const wander = o.wander ?? 0.22, sink = o.sink, foot = typeof o.foot === 'number' ? () => o.foot as number : o.foot;
  const ridge = (x: number, first: boolean): Pt[] => {
    const y0 = o.top(x), y1 = foot(x), n = Math.max(3, Math.round((y1 - y0) / 1.7)), p: Pt[] = [[x, y0, 1]];
    let drift = 0;
    for (let i = 1; i < n; i++) {
      const t = i / n, px = x - 0.15 * o.fold * t, y = y0 + (y1 - y0) * (t + (r() - 0.5) * 0.6 / n);
      drift = drift * 0.45 + (r() - 0.5) * wander * o.fold * 1.8;
      // Now and then a piece has fallen out below: the edge jumps back under a small roof.
      const roof = r() < 0.16 ? Math.min(0.5, wander * o.fold * (0.5 + r())) : 0;
      if (roof && !first) p.push([px + drift - roof, y - 0.12, 1]);
      p.push([px + (first ? 0 : drift), y, 1]);
    }
    p.push([x - (typeof o.foot === 'number' ? 0.15 * o.fold : 0), y1, 1]);
    return p;
  };
  const xs = [o.x0], from = Math.floor(r() * FOLDS.length);
  for (let k = from; xs[xs.length - 1]! < o.x1; k++) xs.push(xs[xs.length - 1]! + o.fold * FOLDS[k % FOLDS.length]! * (0.85 + 0.3 * r()));
  xs[xs.length - 1] = o.x1;
  // No sliver at the end: the last pleat keeps a decent width.
  if (xs.length > 2 && o.x1 - xs[xs.length - 2]! < o.fold * 0.5) xs.splice(xs.length - 2, 1);
  const ridges = xs.map((x, i) => (i === 0 && o.left ? [...o.left] : i === xs.length - 1 && o.right ? [...o.right] : ridge(x, i === xs.length - 1)));
  const at = (p: readonly Pt[], y: number) => { for (let i = 1; i < p.length; i++) if (p[i]![1] >= y) { const a = p[i - 1]!, b = p[i]!; return a[0] + ((b[0] - a[0]) * clamp((y - a[1]) / Math.max(b[1] - a[1], 0.01), 0, 1)); } return p[p.length - 1]![0]; };
  for (let i = 0; i + 1 < ridges.length; i++) {
    const a = ridges[i]!, b = ridges[i + 1]!, wide = xs[i + 1]! - xs[i]!, turn = i === 0 && !o.left ? 0 : 0.40 + 0.25 * r();
    const topPts: Pt[] = [];
    for (let x = xs[i]! + 0.5; x < xs[i + 1]! - 0.3; x += 0.5) topPts.push([x, o.top(x)]);
    // The sheet runs on under its right-hand neighbour.
    const under = i + 2 < ridges.length ? 0.5 : 0;
    const low: Pt[] = [];
    if (typeof o.foot !== 'number') for (let x = xs[i + 1]! - 0.45; x > xs[i]! + 0.3; x -= 0.6) low.push([x, foot(x) + (r() - 0.6) * 0.3, 1]);
    const pts: Pt[] = [...[...a].reverse(), ...topPts, ...b.map((p): Pt => [p[0] + under, p[1], p[2]]), ...low];
    const base = (x: number, y: number) => {
      const xa = at(a, y), t = clamp((x - xa) / Math.max(at(b, y) - xa, 0.2), 0, 1);
      return t < turn ? mix3(shade, mid, smooth(0, turn, t)) : mix3(mid, light, smooth(turn, 0.96, t));
    };
    const settle = (c: ReturnType<typeof base>, x: number, y: number) => sink ? mix3(c, deep, smooth(sink[0], sink[1], y)) : mix3(c, deep, 0.35 * smooth(foot(x) - 4, foot(x), y));
    const paint: Paint = (x, y) => settle(base(x, y), x, y);
    l.sheet(pts, { paint, shade: o.shade === undefined ? { dx: 0.07, dy: 0.02, soft: 0.28, alpha: 0.26 } : o.shade, step: 0.35, depth: 0.55, fill: Math.max(0.42, wide / 5), line: o.line, hatch: Hatch.fall });
    const [show0, show1] = o.show ?? [-Infinity, Infinity], y0 = Math.max(show0, o.top(xs[i]!), o.top(xs[i + 1]!)) + 0.7, y1 = Math.min(show1, foot(xs[i]!), foot(xs[i + 1]!)) - 0.6, inset = Math.min(0.3, wide * 0.12);
    // A broad wall leans on a buttress that comes out of the next ridge somewhere up the face and goes all the way down.
    const covered = i + 2 < ridges.length;
    if (covered && wide > o.fold * 0.8 && y1 - y0 > 2.5) {
      const y = y0 + (y1 - y0) * (0.05 + 0.5 * r()), lit = r() < 0.4, end = typeof o.foot === 'number' ? o.foot + 0.4 : Math.min(foot(xs[i]!), foot(xs[i + 1]!)) - 0.3, p: Pt[] = [[at(b, y) + 0.35, y, 1]];
      let u = 0.42 + 0.3 * r();
      const inner = (v: number): Pt => { const q = at(a, v) + inset, w = at(b, v); return [q + (w - q) * u, v, 1]; };
      for (let v = y + 0.5 + r() * 0.8; v < end; v += 1.1 + r() * 2.2) { p.push(inner(v)); u = clamp(u - 0.16 + 0.26 * r(), 0.12, 0.85); }
      p.push(inner(end), [at(b, end) + 0.35, end, 1]);
      l.sheet(p, { paint: (px, py) => settle(mix3(base(px, py), lit ? light : shade, 0.6 * (1 - 0.65 * clamp((py - y) / (end - y), 0, 1))), px, py), shade: { dx: -0.03, dy: 0.02, soft: 0.16, alpha: 0.16 }, step: 0.3, depth: 0.24, line: 0.3, hatch: Hatch.fall });
    }
    // Shelves grow out of the ridge and run out to nothing. Under them it is dark.
    if (covered && wide > o.fold * 0.45 && y1 - y0 > 2) for (let y = y0 + 0.6 + r() * 5; y < y1 - 0.8; y += 3.5 + r() * 7) {
      const xb = at(b, y), len = (xb - at(a, y)) * (0.45 + 0.4 * r()), h = 0.2 + 0.2 * r(), tilt = (r() - 0.35) * 0.35;
      l.sheet([[xb + 0.35, y, 1], [xb - len * 0.4, y + tilt * 0.4 - 0.03, 1], [xb - len, y + tilt, 1], [xb - len * 0.72, y + tilt * 0.8 + h * 0.45, 1], [xb - len * 0.5, y + tilt * 0.5 + h * 0.4, 1], [xb - len * 0.22, y + h, 1], [xb + 0.35, y + h * 0.9, 1]], { paint: (px, py) => settle(mix3(light, base(px, py), 0.25 + 0.6 * clamp((py - y) / h, 0, 1)), px, py), shade: { dx: 0.06, dy: 0.24, soft: 0.24, alpha: (o.shade?.alpha ?? 0.26) * 1.35 }, step: 0.2, depth: 0.24, line: o.shelf ?? 0.3 });
    }
    // Flint lies level in the chalk. Most of it has weathered away.
    for (const bed of o.beds ?? []) {
      if (r() < 0.8 || y0 > bed || y1 < bed) continue;
      const xa = at(a, bed) + wide * (0.04 + 0.3 * r()), len = wide * (0.2 + 0.7 * r() * r() + 0.1), y = bed + (r() - 0.5) * 0.5;
      l.strip([[xa, y + 0.10], [xa + len * 0.5, y], [xa + len, y + 0.06 * r()]], (t) => 0.045 * Math.sin(Math.PI * clamp(t, 0.02, 0.98)) ** 0.6, { paint: o.tones.flint, mat: Mat.brush, shade: null, step: 0.12 });
    }
  }
  if (!o.crack) return;
  const cx = o.x0 + (o.x1 - o.x0) * (0.3 + 0.4 * r()), c0 = Math.max(o.show?.[0] ?? -Infinity, o.top(cx)) + 0.1, c1 = Math.min(o.show?.[1] ?? Infinity, foot(cx)), drop = (c1 - c0) * (0.62 + 0.25 * r()), s = Math.min(1, o.fold / 2), run: Pt[] = [[cx, c0, 1]];
  for (let y = c0, x = cx; y < c0 + drop;) { y += 0.5 + r() * 1.1; x += (r() - 0.56) * 0.95 * s; run.push([x, y, 1]); }
  const dark = mix3(shade, [0.09, 0.13, 0.2], 0.6 * o.crack), cut: Paint = (_x, y) => (sink ? mix3(dark, deep, 0.8 * smooth(sink[0], sink[1], y)) : dark), thin = (w: number) => (t: number) => w * s * (1 - t) ** 0.7 * (0.75 + 0.5 * Math.abs(Math.sin(t * 17))) + 0.006;
  const crack = (p: Pt[], w: number) => l.strip(p, thin(w), { paint: cut, mat: Mat.sheet, line: 0, shade: null, step: 0.12 });
  crack(run, 0.075);
  for (const k of [0.35, 0.6]) { const [bx, by] = run[Math.floor(run.length * k)]!, d = k < 0.5 ? 1 : -1; crack([[bx, by, 1], [bx + d * 0.5 * s, by + 0.35, 1], [bx + d * 0.75 * s, by + 1.0, 1], [bx + d * 1.25 * s, by + 1.5, 1]], 0.035); }
}

/** Turf hanging over an edge: smooth above, torn and drooping below. */
export function turf(l: LayerBuilder, r: Rng, x0: number, x1: number, top: (x: number) => number, thick: number, paint: Paint, line?: number, corners: readonly number[] = []) {
  const p: Pt[] = [[x0, top(x0), 1]], cut = corners.filter((c) => c > x0 && c < x1);
  for (let x = x0 + 1; x < x1 - 0.5; x += 1) if (!cut.some((c) => Math.abs(c - x) < 0.5)) cut.push(x);
  for (const x of cut.sort((a, b) => a - b)) p.push(corners.length ? [x, top(x), 1] : [x, top(x)]);
  p.push([x1, top(x1), 1], [x1, top(x1) + thick * 0.7, 1]);
  for (let x = x1 - 0.2; x > x0 + 0.5; x -= 0.18 + r() * 0.5) p.push([x, top(x) + thick * (0.6 + r() * r() * 1.1), 1], [x - 0.10, top(x) + thick * (0.35 + 0.3 * r())]);
  p.push([x0, top(x0) + thick * 0.6, 1]);
  l.sheet(p, { paint, shade: { dx: 0.08, dy: 0.16, soft: 0.3, alpha: 0.34 }, step: 0.12, depth: 0.24, line });
}

export type Greys = readonly (readonly [string, string])[];
export const STONES: Greys = [['#D9DCD0', '#8FA5A8'], ['#C5CFC9', '#7893A0'], ['#E3DFCF', '#A3AFA9'], ['#B9C6C6', '#6C8A98']];
/** One loose stone, flat below. */
export function rock(l: LayerBuilder, r: Rng, cx: number, cy: number, w: number, h: number, greys: Greys = STONES, o: { cast?: boolean; line?: number; shade?: Shade | null } = {}) {
  const j = () => 0.86 + r() * 0.28, [a, b] = greys[Math.floor(r() * greys.length)]!;
  l.sheet([[cx - w * j(), cy + h * 0.25], [cx - w * 0.78 * j(), cy - h * 0.6 * j()], [cx - w * 0.1, cy - h * j()], [cx + w * 0.72 * j(), cy - h * 0.72 * j()], [cx + w * j(), cy + h * 0.1], [cx + w * 0.7 * j(), cy + h * 0.8], [cx - w * 0.5 * j(), cy + h * 0.86]],
    { paint: wash(a, b, cy - h, cy + h), step: Math.max(0.05, w * 0.14), depth: 0.55, line: 0.4, ...o, cast: o.cast ? cy + h * 0.72 : undefined });
}

/** A thorn bent by a hundred years of west wind: a wedge of leaves streaming off a leaning trunk. */
export function thorn(l: LayerBuilder, r: Rng, x: number, y: number, k: number, paint: Paint, dark: Paint, bark: Paint, dir: 1 | -1 = 1) {
  for (const [a, b, w] of [[0.62, -0.95, 0.07], [1.15, -0.85, 0.045], [1.6, -0.95, 0.03]] as const)
    l.strip([[x - 0.02 * dir, y + 0.1], [x + 0.06 * k * dir, y - 0.25 * k], [x + 0.3 * k * dir, y - 0.55 * k], [x + a * k * dir, y + b * k]], (t) => w * k * (1.5 - t), { paint: bark, shade: null, step: 0.1 });
  const crown = (s: number, dx: number, dy: number, p: Paint) => {
    const o: Pt[] = [];
    const top: [number, number][] = [[0.24, -0.76], [0.36, -1.14], [0.7, -1.44], [1.2, -1.52], [1.75, -1.42], [2.3, -1.18], [2.75, -0.9]];
    const low: [number, number][] = [[2.3, -0.86], [1.95, -0.76], [1.5, -0.82], [1.15, -0.68], [0.7, -0.74]];
    for (const [a, b] of [...top, ...low]) { const q: Pt = [x + (a * s + dx) * k * dir + (r() - 0.5) * 0.1 * k, y + (b * s + dy) * k + (r() - 0.5) * 0.08 * k, 1]; o.push(q); }
    l.sheet(o, { paint: p, step: 0.1, depth: 0.55, shade: { dx: 0.05, dy: 0.1, soft: 0.16, alpha: 0.3 }, hatch: Hatch.cross });
  };
  crown(1, 0, 0, dark); crown(0.78, 0.18, -0.36, paint);
}
