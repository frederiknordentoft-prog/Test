import { clamp, smooth } from '../core/math';
import { hex } from '../core/palette';
import type { Rng } from '../core/rng';
import { LayerBuilder, Mat, mix3, wash, type Paint, type Shade } from './builder';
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
};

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
    for (let i = 1; i < n; i++) { const t = i / n; drift = drift * 0.35 + (r() - 0.5) * wander * o.fold * 1.7; p.push([x + (first ? 0 : drift) - 0.05 * o.fold * t * 3, y0 + (y1 - y0) * (t + (r() - 0.5) * 0.5 / n), 1]); }
    p.push([x - (typeof o.foot === 'number' ? 0.15 * o.fold : 0), y1, 1]);
    return p;
  };
  const xs = [o.x0];
  while (xs[xs.length - 1]! < o.x1) xs.push(xs[xs.length - 1]! + o.fold * (0.45 + 1.1 * r()));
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
    const paint: Paint = (x, y) => {
      const xa = at(a, y), t = clamp((x - xa) / Math.max(at(b, y) - xa, 0.2), 0, 1);
      const c = t < turn ? mix3(shade, mid, smooth(0, turn, t)) : mix3(mid, light, smooth(turn, 0.96, t));
      return sink ? mix3(c, deep, smooth(sink[0], sink[1], y)) : mix3(c, deep, 0.35 * smooth(foot(x) - 4, foot(x), y));
    };
    l.sheet(pts, { paint, shade: o.shade === undefined ? { dx: 0.07, dy: 0.02, soft: 0.28, alpha: 0.26 } : o.shade, step: 0.35, depth: 0.55, fill: Math.max(0.42, wide / 5), line: o.line });
    // Flint lies level in the chalk, so its lines dip and climb with the folds.
    for (const y0 of o.beds ?? []) {
      if (r() < 0.42 || o.top(xs[i]!) > y0 - 0.5 || o.top(xs[i + 1]!) > y0 - 0.5 || foot(xs[i]!) < y0 + 0.3) continue;
      const xa = at(a, y0) + wide * (0.06 + 0.2 * r()), len = wide * (0.25 + 0.4 * r()), y = y0 + (r() - 0.5) * 0.3;
      l.strip([[xa, y + 0.10], [xa + len * 0.5, y], [xa + len, y + 0.06 * r()]], (t) => 0.05 * Math.sin(Math.PI * clamp(t, 0.02, 0.98)) ** 0.6, { paint: o.tones.flint, mat: Mat.brush, shade: null, step: 0.12 });
    }
  }
}

/** Turf hanging over an edge: smooth above, torn and drooping below. */
export function turf(l: LayerBuilder, r: Rng, x0: number, x1: number, top: (x: number) => number, thick: number, paint: Paint, line?: number, corners: readonly number[] = []) {
  const p: Pt[] = [[x0, top(x0), 1]], cut = corners.filter((c) => c > x0 && c < x1);
  for (let x = x0 + 1; x < x1 - 0.5; x += 1) if (!cut.some((c) => Math.abs(c - x) < 0.5)) cut.push(x);
  for (const x of cut.sort((a, b) => a - b)) p.push(corners.length ? [x, top(x), 1] : [x, top(x)]);
  p.push([x1, top(x1), 1], [x1, top(x1) + thick * 0.7, 1]);
  for (let x = x1 - 0.2; x > x0 + 0.5; x -= 0.18 + r() * 0.5) p.push([x, top(x) + thick * (0.72 + r() * r() * 0.75), 1], [x - 0.10, top(x) + thick * (0.45 + 0.2 * r())]);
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
    l.sheet(o, { paint: p, step: 0.1, depth: 0.55, shade: { dx: 0.05, dy: 0.1, soft: 0.16, alpha: 0.3 } });
  };
  crown(1, 0, 0, dark); crown(0.78, 0.18, -0.36, paint);
}
