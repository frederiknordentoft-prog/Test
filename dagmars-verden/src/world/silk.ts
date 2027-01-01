// High up in the night: needles of rock, a sea of clouds to look down on, and what is left of a very large web. Cut paper for pages/thread.ts.
import { clamp, lerp, smooth } from '../core/math';
import { hex } from '../core/palette';
import type { Rng } from '../core/rng';
import { Hatch, Mat, mix3, type Bend, type LayerBuilder, type Paint, type Shade } from './builder';
import type { Pt } from './geom';
import type { Stone } from './reef';

const DROP: Shade = { dx: 0.1, dy: 0.06, soft: 0.5, alpha: 0.2 };

/** A needle that stands up through the clouds: one jagged sheet, and the side of it that the moon reaches. moon: that side. */
export function needle(l: LayerBuilder, r: Rng, x: number, top: number, foot: number, w: number, c: Stone, moon: 1 | -1, lean = 0) {
  const [lit, mid, dark, air] = [c.lit, c.mid, c.dark, c.air].map(hex) as [ReturnType<typeof hex>, ReturnType<typeof hex>, ReturnType<typeof hex>, ReturnType<typeof hex>], h = foot - top, n = Math.max(6, Math.round(h / (0.55 * w + 0.4)));
  const mid_ = (t: number) => x + lean * (1 - t) ** 1.5, half = (t: number) => w * (0.24 + 0.76 * t ** 0.8), sink = (q: ReturnType<typeof hex>, y: number) => mix3(q, air, 0.9 * smooth(top + 0.5 * h, foot, y));
  const edge = (d: 1 | -1) => { const p: Pt[] = []; let j = 0; for (let i = 0; i <= n; i++) { const t = i / n; j = i % 2 ? 0.34 * r() : -0.1 * r(); p.push([mid_(t) + d * half(t) * (1 + (i && i < n ? j : 0)), top + h * (t + (i && i < n ? (r() - 0.5) * 0.5 / n : 0)), 1]); } return p; };
  const a = edge(moon), b = edge(moon > 0 ? -1 : 1), tip: Pt = [mid_(0) + moon * 0.02 * w, top - 0.3 * w * (0.4 + r()), 1];
  l.sheet([tip, ...a, [mid_(1) + moon * half(1), foot + 6, 1], [mid_(1) - moon * half(1), foot + 6, 1], ...b.reverse()], { paint: (px, y) => sink(mix3(dark, mid, clamp(0.5 + (0.5 * moon * (px - mid_(clamp((y - top) / h, 0, 1)))) / w, 0, 1)), y), shade: DROP, step: 0.35, depth: 0.24, fill: Math.max(0.8, w * 0.6), line: 0.35, hatch: Hatch.fall });
  // The moonlit side begins at a ridge that runs down crookedly from the top.
  const ridge: Pt[] = []; let u = 0.05;
  for (let i = 1; i <= n; i++) { const t = i / n; u = clamp(u + (r() - 0.45) * 0.34, -0.25, 0.62); ridge.push([mid_(t) + moon * half(t) * u, top + h * t, 1]); }
  l.sheet([tip, ...a, ...ridge.reverse()], { paint: (_x, y) => sink(mix3(lit, mid, 0.55 * smooth(top, foot, y)), y), shade: null, step: 0.35, depth: 0.24, line: 0.3, hatch: Hatch.fall });
}

/** Clouds seen from above, one sheet: round shoulders against each other, silver along the top, and under them it is as dark as it is deep. gaps: where one sees further down. */
export function billows(l: LayerBuilder, r: Rng, x0: number, x1: number, y: number, s: number, paints: readonly [top: string, low: string], drift: number, gaps: readonly (readonly [x: number, w: number])[] = []) {
  const [hi, lo, deep] = [hex(paints[0]), hex(paints[1]), hex('#141A3A')], lobes: [number, number, number][] = [], p: Pt[] = [], a = r() * 9;
  const base = (x: number) => gaps.reduce((d, [g, w]) => d + 3 * s * Math.exp(-(((x - g) / w) ** 2)), y + 0.5 * s * Math.sin((x * 0.37) / s + a));
  // Heaps: a large one, smaller ones leaning on it, and then a low stretch.
  for (let x = x0; x < x1; ) { const k = 0.75 + 0.9 * r(); for (const [u, q] of [[0, 0.5], [0.62, 0.85], [1.35, 1], [2.15, 0.72], [2.75, 0.42]] as const) { const q2 = q * k * s * (0.85 + 0.3 * r()), cx = x + u * k * s; lobes.push([cx, base(cx) - q2 * 0.25 * q, q2]); } x += s * k * (2.7 + 1.3 * r()); }
  const top = (x: number) => { let t = base(x) + 0.35 * s; for (const [cx, cy, q] of lobes) { const d = Math.abs(x - cx); if (d < q) t = Math.min(t, cy - Math.sqrt(q * q - d * d)); } return t; }, step = Math.max(0.12, 0.13 * s), low = y + 3.4 * s + 5;
  for (let x = x0; x <= x1; x += step) p.push([x, top(x)]);
  l.sheet([[x0, low, 1], ...p, [x1, low, 1]], { paint: (x, py) => mix3(mix3(hi, lo, smooth(0, 1.7 * s, py - top(x)) ** 0.7), deep, 0.66 * smooth(1.2 * s, 4.5 * s, py - top(x))), shade: { dx: 0, dy: -0.2 * s, soft: 0.4 * s + 0.1, alpha: 0.22 }, drift, step: step * 1.4, depth: 1.1, fill: Math.max(0.5, 0.5 * s), line: 0.5, hatch: Hatch.level });
  // The smaller heaps in front of the larger: only the light along their shoulders.
  for (const [cx, cy, q] of lobes) if (r() < 0.55) { const x = cx + (r() - 0.5) * q, yy = cy + q * (0.35 + 0.4 * r()), k = q * (0.45 + 0.3 * r()), from = Math.PI * (1.05 + 0.2 * r()); l.strip(Array.from({ length: 6 }, (_, i): Pt => { const b = from + i * 0.36; return [x + Math.cos(b) * k * 1.2, yy + Math.sin(b) * k * 0.8]; }), (t) => 0.10 * q * Math.sin(Math.PI * clamp(t, 0.04, 0.96)), { paint: paints[0], mat: Mat.brush, drift, shade: null, step: k * 0.4 }); }
}

/** One strand, hung up at both ends. */
export function strand(l: LayerBuilder, a: readonly [number, number], b: readonly [number, number], sag: number, w: number, paint: Paint) {
  l.strip([0, 0.25, 0.5, 0.75, 1].map((t): Pt => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) + sag * 4 * t * (1 - t)]), () => w, { paint, mat: Mat.sheet, line: 0, shade: null, step: Math.hypot(b[0] - a[0], b[1] - a[1]) / 8 });
}
/** A strand that has let go at one end: it hangs, and the wind has hold of it. dir: which way that blows. */
export function loose(l: LayerBuilder, r: Rng, x: number, y: number, h: number, dir: 1 | -1, w: number, paint: Paint, lean = 0.7) {
  const k = r() * 6, bend: Bend = { x, y, height: -h, flex: -0.34, wilt: 0 }, at = (t: number): Pt => [x + dir * h * lean * t ** 1.3 + 0.05 * h * Math.sin(t * 6 + k) * t, y + h * (t - 0.28 * lean * t * t)];
  l.strip([0, 0.2, 0.4, 0.6, 0.8, 1].map(at), (t) => w * (1 - 0.6 * t), { paint, mat: Mat.sheet, line: 0, bend, shade: null, step: h / 9 });
}
/** A drop on a thread. */
export function dew(l: LayerBuilder, x: number, y: number, s: number, paint: Paint) {
  l.strip([[x - s, y + 0.3 * s], [x, y + 0.5 * s], [x + s, y + 0.3 * s]], (t) => s * Math.sin(Math.PI * clamp(t, 0.1, 0.9)), { paint, mat: Mat.sheet, line: 0, shade: null, step: s * 0.6 });
}
/**
 * What is left of a web: spokes from its middle out to whatever it was tied to, and between them rows of thread that hang a little.
 * ends: where the spokes end, in order round the middle. whole: how much of it still holds, 0..1. Returns where it was torn.
 */
export function orb(l: LayerBuilder, r: Rng, mid: readonly [number, number], ends: readonly (readonly [number, number])[], rows: number, whole: number, silk: string, drop: string): [number, number][] {
  const at = (i: number, t: number): [number, number] => [lerp(mid[0], ends[i]![0], t), lerp(mid[1], ends[i]![1], t)], torn: [number, number][] = [];
  ends.forEach((e) => strand(l, mid, e, 0.05, 0.017, silk));
  for (let i = 0; i + 1 < ends.length; i++) for (let k = 1; k <= rows; k++) {
    const t = 0.1 + (0.82 * k) / rows + 0.012 * Math.sin(i * 2.3 + k), a = at(i, t), b = at(i + 1, t + 0.01), wide = Math.hypot(b[0] - a[0], b[1] - a[1]), hold = whole - 0.35 * smooth(0.5, 1, k / rows) + 0.28 * Math.sin(i * 1.7 + 0.4);
    if (r() > hold) { if (r() < 0.4) torn.push(a); continue; }
    // In towards the middle it gives: it is hung from the spokes, not stretched between them.
    const m: [number, number] = [(a[0] + b[0]) / 2 + (mid[0] - (a[0] + b[0]) / 2) * 0.1, (a[1] + b[1]) / 2 + (mid[1] - (a[1] + b[1]) / 2) * 0.1 + 0.05 * wide];
    l.strip([a, m, b], () => 0.011, { paint: silk, mat: Mat.sheet, line: 0, shade: null, step: Math.max(0.3, wide / 5) });
    for (let d = 0, n = Math.floor(wide * 1.5); d < n; d++) { const u = (d + 0.3 + 0.5 * r()) / n, v = 1 - u; if (r() < 0.75) dew(l, v * v * a[0] + 2 * u * v * m[0] + u * u * b[0], v * v * a[1] + 2 * u * v * m[1] + u * u * b[1], 0.028 + 0.03 * r() * r(), drop); }
  }
  return torn;
}
/** So small in front of the moon that one is not sure: somebody hangs there by a thread of its own, and is in no hurry. */
export function maker(l: LayerBuilder, x: number, y: number, up: number, s: number, ink: string) {
  const bend: Bend = { x, y: y - up, height: -up, flex: 0.02, wilt: 0 }, o = { paint: ink, bend, shade: null, mat: Mat.sheet, line: 0 } as const;
  l.strip([[x, y - up], [x, y - up / 2], [x, y]], () => 0.016, { ...o, step: up / 4 });
  l.strip([[x, y - 0.3 * s], [x, y], [x, y + 0.75 * s], [x, y + 1.3 * s]], (t) => s * (t < 0.3 ? 0.2 : 0.36 * Math.sin(Math.PI * clamp((t - 0.22) / 0.78, 0.03, 0.97))), { ...o, step: s * 0.16 });
  for (const d of [-1, 1]) for (const [u, v, p, q] of [[0.5, -0.7, 0.25, -1.5], [0.75, -0.3, 1.0, -0.95], [0.7, 0.25, 1.05, 0.75], [0.45, 0.55, 0.5, 1.5]] as const) l.strip([[x, y + 0.05 * s], [x + d * u * s, y + v * s], [x + d * p * s, y + q * s]], () => 0.035 * s + 0.006, { ...o, step: s * 0.3 });
}
