import { LayerBuilder, Mat, wash, type Paint, type Shade } from './builder';
import type { Pt } from './geom';
import type { Rng } from '../core/rng';

const FAR: Shade = { dx: 0.10, dy: 0.24, soft: 0.5, alpha: 0.10 };
export function sunDisc(l: LayerBuilder, x: number, y: number, r: number, paint: Paint, glow: string) {
  l.glow(x, y, r * 5.5, r * 4.6, glow);
  l.sheet(Array.from({ length: 14 }, (_, i): Pt => { const a = (i / 14) * 6.2832, q = r * (1 + 0.018 * Math.sin(i * 2.4)); return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }), { paint, shade: null, step: 0.12, line: 0.3 });
}
/** Stars, the faintest of them by far the most. */
export function stars(l: LayerBuilder, r: Rng, n: number, x0: number, x1: number, y0: number, y1: number) {
  for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * ((i * 0.618 + 0.05 * r()) % 1), y = y0 + (y1 - y0) * r(), s = 0.022 + 0.05 * r() ** 4, c = 0.5 + 0.5 * r(); l.sheet([[x - s, y], [x, y - s], [x + s, y], [x, y + s]], { paint: () => [0.95 * c, 0.96 * c, c], shade: null, step: s * 1.5, depth: 0, line: 0 }); }
}
type Shape = readonly (readonly [number, number])[];
/** Cloud shapes, each used once on a page: x 0..1 along the base, y in heights above it. */
export const CLOUDS = {
  anvil: [[0.02, -0.06], [0.07, -0.24], [0.17, -0.28], [0.21, -0.52], [0.3, -0.6], [0.34, -0.86], [0.44, -1], [0.54, -0.93], [0.58, -0.7], [0.68, -0.74], [0.75, -0.5], [0.86, -0.42], [0.91, -0.2], [1, -0.1], [0.88, 0.05], [0.7, -0.02], [0.52, 0.08], [0.33, 0.01], [0.16, 0.06]],
  train: [[0, -0.1], [0.05, -0.42], [0.12, -0.55], [0.19, -0.36], [0.27, -0.3], [0.33, -0.62], [0.41, -0.78], [0.48, -0.5], [0.57, -0.38], [0.64, -0.9], [0.73, -1], [0.8, -0.62], [0.9, -0.5], [1, -0.16], [0.9, 0.06], [0.74, 0.0], [0.6, 0.1], [0.44, -0.04], [0.26, 0.06], [0.1, 0.02]],
  scrap: [[0, -0.34], [0.12, -0.7], [0.28, -0.82], [0.4, -1], [0.56, -0.72], [0.66, -0.8], [0.8, -0.46], [1, -0.4], [0.86, -0.14], [0.7, -0.2], [0.52, 0.04], [0.36, -0.08], [0.2, 0.0], [0.1, -0.2]],
  slope: [[0, -0.02], [0.1, -0.16], [0.24, -0.2], [0.36, -0.36], [0.5, -0.42], [0.6, -0.66], [0.72, -0.76], [0.8, -1], [0.9, -0.94], [0.97, -0.6], [1, -0.28], [0.93, 0.04], [0.8, -0.06], [0.66, 0.06], [0.46, 0.0], [0.24, 0.05]],
  bank: [[0, -0.3], [0.04, -0.72], [0.12, -0.8], [0.2, -1], [0.34, -0.92], [0.42, -0.98], [0.52, -0.66], [0.64, -0.6], [0.7, -0.36], [0.84, -0.3], [1, -0.02], [0.8, 0.02], [0.62, -0.06], [0.5, 0.12], [0.32, 0.03], [0.18, 0.12], [0.06, -0.02]],
  thread: [[0, -0.1], [0.14, -0.5], [0.3, -0.46], [0.42, -0.9], [0.55, -1], [0.62, -0.7], [0.78, -0.66], [0.88, -0.36], [1, -0.3], [0.84, 0.0], [0.66, -0.14], [0.5, 0.06], [0.34, -0.02], [0.16, 0.12]],
} satisfies Record<string, Shape>;
/** A cloud torn out of white paper, and behind it the darker piece it was torn from. */
export function cloud(l: LayerBuilder, shape: keyof typeof CLOUDS, x: number, y: number, w: number, h: number, paint: [string, string], drift: number, behind: { dx: number; dy: number; k: number } | null = null) {
  const piece = (x0: number, y0: number, k: number, p: [string, string]) => l.sheet((CLOUDS[shape] as Shape).map(([a, b]): Pt => [x0 + a * w * k, y0 + b * h * k]),
    { paint: wash(p[0], p[1], y0 - h * k * 0.9, y0), mat: Mat.torn, shade: FAR, drift, depth: 1.1, fill: 0.5, step: 0.25 });
  if (behind) piece(x + behind.dx * w, y + behind.dy * h, behind.k, [paint[1], paint[1]]);
  piece(x, y, 1, paint);
}
/** Cloud ripped by the wind: a torn wedge, blunt to windward, drawn out into rags to lee. whole: it ends before it is thinner than the tear is ragged, where it would fall apart into squares. */
export function rag(l: LayerBuilder, r: Rng, x: number, y: number, w: number, h: number, paint: [string, string], drift: number, tilt = 0, dir: 1 | -1 = 1, whole = false) {
  const up: Pt[] = [], low: Pt[] = [], n = Math.max(8, Math.round(w / 0.9));
  for (let i = 0; i <= n; i++) {
    const t = i / n, body = whole ? 1.5 * Math.sin(Math.PI * t ** 0.6) ** 1.4 : Math.sin(Math.PI * Math.min(1, t * 1.6 + 0.10)) ** 0.7 * (1 - t * 0.2) * (t < 0.5 ? 1 : 1 - (t - 0.5) * 1.6), px = dir > 0 ? x + t * w : x + (1 - t) * w, base = y + tilt * w * t;
    const high: Pt = [px, base - h * (0.62 * Math.max(body, 0.12) + 0.16 * r() * body) - 0.05], deep: Pt = [px + r() * 0.3, base + h * (0.26 * Math.max(body, 0.10) + 0.20 * r() * body) + 0.05];
    if (!whole || h * body > 0.24) { up.push(high); low.unshift(deep); }
  }
  l.sheet([...up, ...low], { paint: wash(paint[0], paint[1], y - h * 0.7, y + h * 0.4 + tilt * w), mat: Mat.torn, shade: { ...FAR, soft: 0.5, alpha: 0.10 }, drift, depth: 1.1, fill: 0.5, step: 0.25 });
}
/** A broad beam falling through the picture, away from the sun. */
export function shaft(l: LayerBuilder, x0: number, y0: number, x1: number, y1: number, w0: number, w1: number, color: [number, number, number]) {
  const len = Math.hypot(x1 - x0, y1 - y0);
  l.beam([[x0, y0], [(x0 + x1) / 2, (y0 + y1) / 2], [x1, y1]], (t) => w0 + (w1 - w0) * t, (x, y) => { const t = Math.hypot(x - x0, y - y0) / len, k = Math.sin(Math.PI * Math.min(1, 0.08 + t * 0.92)) ** 0.8; return [color[0] * k, color[1] * k, color[2] * k]; });
}
