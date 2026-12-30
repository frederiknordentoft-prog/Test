import { LayerBuilder, Mat, wash, type Paint, type Shade } from './builder';
import type { Pt } from './geom';
import type { Rng } from '../core/rng';

const FAR: Shade = { dx: 0.10, dy: 0.24, soft: 0.5, alpha: 0.10 };
export function sunDisc(l: LayerBuilder, x: number, y: number, r: number, paint: Paint, glow: string) {
  l.glow(x, y, r * 5.5, r * 4.6, glow);
  l.sheet(Array.from({ length: 14 }, (_, i): Pt => { const a = (i / 14) * 6.2832, q = r * (1 + 0.018 * Math.sin(i * 2.4)); return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }), { paint, shade: null, step: 0.12, line: 0.3 });
}
/** Long flat-bottomed cloud cut in one go: big slow humps, never a cartoon cloud. */
export function cloud(l: LayerBuilder, x: number, y: number, w: number, h: number, paint: [string, string], drift: number) {
  l.sheet([[x, y, 1], [x + w * 0.1, y - h * 0.22], [x + w * 0.2, y - h * 0.62], [x + w * 0.33, y - h * 0.7], [x + w * 0.4, y - h * 0.98], [x + w * 0.52, y - h], [x + w * 0.62, y - h * 0.66], [x + w * 0.74, y - h * 0.5], [x + w * 0.83, y - h * 0.22], [x + w, y - 0.04, 1], [x + w * 0.7, y + h * 0.09], [x + w * 0.32, y + h * 0.04]],
    { paint: wash(paint[0], paint[1], y - h, y), shade: FAR, drift, depth: 0.55, fill: 0.3 });
}
/** Cloud ripped by the wind: a torn wedge, blunt to windward, drawn out into rags to lee. */
export function rag(l: LayerBuilder, r: Rng, x: number, y: number, w: number, h: number, paint: [string, string], drift: number, tilt = 0, dir: 1 | -1 = 1) {
  const up: Pt[] = [], low: Pt[] = [], n = Math.max(8, Math.round(w / 0.9));
  for (let i = 0; i <= n; i++) {
    const t = i / n, body = Math.sin(Math.PI * Math.min(1, t * 1.6 + 0.10)) ** 0.7 * (1 - t * 0.2) * (t < 0.5 ? 1 : 1 - (t - 0.5) * 1.6), px = dir > 0 ? x + t * w : x + (1 - t) * w, base = y + tilt * w * t;
    up.push([px, base - h * (0.62 * Math.max(body, 0.12) + 0.16 * r() * body) - 0.05]);
    low.unshift([px + r() * 0.3, base + h * (0.26 * Math.max(body, 0.10) + 0.20 * r() * body) + 0.05]);
  }
  l.sheet([...up, ...low], { paint: wash(paint[0], paint[1], y - h * 0.7, y + h * 0.4 + tilt * w), mat: Mat.torn, shade: { ...FAR, soft: 0.5, alpha: 0.10 }, drift, depth: 1.1, fill: 0.5, step: 0.25 });
}
/** A broad beam falling through the picture, away from the sun. */
export function shaft(l: LayerBuilder, x0: number, y0: number, x1: number, y1: number, w0: number, w1: number, color: [number, number, number]) {
  const len = Math.hypot(x1 - x0, y1 - y0);
  l.beam([[x0, y0], [(x0 + x1) / 2, (y0 + y1) / 2], [x1, y1]], (t) => w0 + (w1 - w0) * t, (x, y) => { const t = Math.hypot(x - x0, y - y0) / len, k = Math.sin(Math.PI * Math.min(1, 0.08 + t * 0.92)) ** 0.8; return [color[0] * k, color[1] * k, color[2] * k]; });
}
