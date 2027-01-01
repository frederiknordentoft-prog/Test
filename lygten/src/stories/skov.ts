// Rod's forest: bare trunks row behind row, rust on the ground. Shared by 1a and 1b.
import { clamp, lerp, smooth } from '../core/math';
import { blend, hex, type RGB } from '../core/palette';
import { rng, type Rng } from '../core/rng';
import { Hatch, LayerBuilder, Mat, mix3, type Shade } from '../paper/builder';
import { column, limb, type Wood } from '../paper/forest';
import type { Pt } from '../paper/geom';
import { slab, slopeStrokes } from '../paper/land';

export const LEAVES = ['#D9552B', '#E28A35', '#B23A2A', '#F0B04A', '#8C3B2E'];
export const BARK: Wood = { light: '#E0B48C', mid: '#8A6A66', shade: '#4A3E56', deep: '#221C34' };
/** Bare branches: each forks, and its forks fork. */
export function branches(l: LayerBuilder, r: Rng, x: number, y: number, a: number, len: number, w: number, paint: string, depth = 3, gnarl = 0.5) {
  const p: Pt[] = [[x, y]]; let t = a; const n = 4;
  for (let i = 1; i <= n; i++) { t += (r() - 0.5) * gnarl; const q = p[i - 1]!; p.push([q[0] + Math.cos(t) * len / n, q[1] + Math.sin(t) * len / n]); }
  l.strip(p, (k) => w * (1 - 0.72 * k) + 0.008, { paint, mat: Mat.sheet, line: 0, shade: null, step: Math.max(0.12, len / 12) });
  if (depth > 0) for (let i = 1; i <= n; i++) if (i === n || r() < 0.75) { const q = p[i]!, d = (i % 2 ? 1 : -1) * (0.45 + 0.5 * r()); branches(l, r, q[0], q[1], t + d, len * (0.45 + 0.25 * r()), w * (0.5 - 0.04 * i), paint, depth - 1, gnarl * 1.1); }
}
/**
 * One row of trees. x0..x1 in camera positions; everything is laid at its parallax. y as seen in the picture when the camera stands at its usual height.
 */
export function row(o: { par: number; seed: number; x0: number; x1: number; floor: number; gap: [number, number]; w: [number, number]; tones: Wood; mist: string; ground: [string, string]; skip?: readonly (readonly [number, number])[]; boughs?: number }): LayerBuilder {
  const p = o.par, l = new LayerBuilder(0.15 + 0.4 * p), r = rng(o.seed), line = (x: number) => o.floor + 0.28 * Math.sin(x * 0.5 / p + o.seed) * p + 0.12 * Math.sin(x * 1.3 / p);
  const a = o.x0 * p - 11, b = o.x1 * p + 11, top = -13;
  for (let x = a; x < b; x += lerp(o.gap[0], o.gap[1], r())) {
    const X = x / p; if (o.skip?.some(([m, n]) => X > m && X < n)) continue;
    const w = lerp(o.w[0], o.w[1], r()), lean = (r() - 0.5) * 2.2, foot = line(x) + 0.35 * p, mist = hex(o.mist);
    for (let k = 0; k < (o.boughs ?? 2); k++) { const y = foot - 3.6 - 6 * r(), d = r() < 0.5 ? -1 : 1, q = (foot - y) / (foot - top); branches(l, r, x + lean * q * q + d * w * 0.1, y, d > 0 ? -0.5 - 0.5 * r() : Math.PI + 0.5 + 0.5 * r(), (1.1 + 1.6 * r()) * (0.5 + p * 0.7), w * 0.3, blend(o.tones.mid, o.tones.shade, 0.35), p > 0.3 ? 2 : 1); }
    if (p > 0.45) column(l, r, { x, w, foot, top, lean, flare: 0.8, tones: o.tones, sun: -0.6, ridges: 3, cracks: 3, line: 0.35, sink: { from: foot - 4.5 * p, to: foot, into: o.mist, most: 0.75 }, show: [-11.5, foot] });
    else {
      const c = hex(o.tones.mid), pale = hex(o.tones.light), side = (d: number, v: number): Pt => { const q = (foot - v) / (foot - top); return [x + lean * q * q + 0.1 * w * Math.sin(v + X) + d * w * (1 - 0.4 * q + 0.9 * Math.exp(-(foot - v) / (0.9 * w))), v]; };
      const ys = [0, 0.15, 0.4, 1, 2.2, 4.5, 8].map((v) => foot - v), tone = (q: RGB, v: number) => mix3(q, mist, 0.85 * smooth(foot - 3.2, foot, v));
      l.sheet([...ys.map((v) => side(-1, v)), side(-1, top), side(1, top), ...ys.slice().reverse().map((v) => side(1, v))].map((q, i, all): Pt => (i === 0 || i === all.length - 1 ? [q[0], q[1], 1] : q)), { paint: (_x, v) => tone(c, v), shade: null, step: 0.5, depth: 0.24, hatch: Hatch.fall });
      l.strip([top, ...ys.slice().reverse()].map((v): Pt => { const m = side(-0.5, v); return [m[0], m[1]]; }), () => w * 0.3, { paint: (_x, v) => tone(pale, v), mat: Mat.sheet, line: 0, shade: null, step: 0.6 });
    }
  }
  const pts: Pt[] = []; for (let x = a - 3; x <= b + 3; x += 0.9) pts.push([x, line(x)]);
  l.sheet(slab(pts, 9), { paint: (x, y) => mix3(hex(o.ground[0]), hex(o.ground[1]), clamp((y - line(x)) / (1 + 2.5 * p), 0, 1)), shade: { dx: 0.06, dy: -0.08, soft: 0.4, alpha: 0.2 }, step: 0.35, fill: 1.1, depth: 1.1, hatch: Hatch.slope, follow: line });
  slopeStrokes(l, r, line, a, b, Math.round((b - a) * 0.5), 1.4 * p, [blend(o.ground[0], '#FFE2A8', 0.35), o.ground[1]], 0.7 * p + 0.15);
  return l;
}
/** A root over the ground, here to stay. */
export const root = (l: LayerBuilder, r: Rng, pts: Pt[], w: number, o: { tip?: number; line?: number; shade?: Shade | null } = {}) => limb(l, r, { pts, w: [w, o.tip ?? w * 0.2], tones: BARK, sun: { x: -0.5, y: -0.86 }, rings: 4, line: o.line ?? 0.6, shade: o.shade });
