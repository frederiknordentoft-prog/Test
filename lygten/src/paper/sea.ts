import { clamp } from '../core/math';
import type { Rng } from '../core/rng';
import { Hatch, LayerBuilder, Mat, wash, type Shade } from './builder';
import type { Pt } from './geom';

export type Row = { y: number; amp: number; len: number; top: string; low: string; glint: string; drift: number; deep: number };
/** A strip of water: a long flat swell, brushed with dry streaks and the light that lies on it. */
export function water(l: LayerBuilder, r: Rng, x0: number, x1: number, o: Row, sun: { x: number; spread: number; color: string } | null, shade: Shade | null) {
  const edge: Pt[] = [];
  for (let x = x0; x <= x1; x += o.len * 0.5) edge.push([x, o.y + o.amp * (Math.sin(x * 3.1 / o.len) + 0.5 * Math.sin(x * 7.3 / o.len + 1))]);
  const seed = r();
  l.sheet([[x0, o.y + o.deep, 1], [edge[0]![0], edge[0]![1], 1], ...edge.slice(1, -1), [edge[edge.length - 1]![0], edge[edge.length - 1]![1], 1], [edge[edge.length - 1]![0], o.y + o.deep, 1]], { paint: wash(o.top, o.low, o.y, o.y + 1.5), shade, drift: o.drift, step: 0.4, depth: 0.55, seed, hatch: Hatch.level });
  const streak = (x: number, y: number, w: number, h: number, paint: string) => l.strip([[x, y], [x + w * 0.5, y + 0.04], [x + w, y - 0.01]], (t) => h * Math.sin(Math.PI * clamp(t, 0.02, 0.98)), { paint, mat: Mat.brush, drift: o.drift, seed, shade: null, step: 0.4 });
  for (let k = 0; k < (x1 - x0) * 0.8; k++) streak(x0 + r() * (x1 - x0), o.y + 0.18 + r() * r() * 1.1, 0.8 + r() * 2.6, 0.03 + r() * 0.03, k % 2 ? o.glint : o.low);
  if (sun) for (let k = 0; k < 26; k++) { const t = r(), w = 0.3 + r() * 0.9 + t * 0.6; streak(sun.x + (r() + r() - 1) * sun.spread * (0.6 + t) - w / 2, o.y + 0.06 + t * 0.9, w, 0.03 + 0.02 * t, sun.color); }
}

/** A breaker: a torn white edge of paper with a glassy strip of water below it. */
export function surf(l: LayerBuilder, r: Rng, x0: number, x1: number, o: Row, foam: string) {
  const line = (y: number, a: number, s: number): Pt[] => { const p: Pt[] = []; for (let x = x0; x <= x1; x += 0.55) p.push([x, y + a * (Math.sin(x * 0.6 + s) + 0.5 * Math.sin(x * 1.7 + s * 2.3)) + (r() - 0.5) * a * 0.9]); return p; };
  const top = line(o.y, o.amp, o.y * 3), s: Shade = { dx: 0.05, dy: -0.06, soft: 0.22, alpha: 0.22 }, seed = r();
  l.sheet([[x0, o.y + 1.2, 1], ...top.map((p, i): Pt => (i === 0 || i === top.length - 1 ? [p[0], p[1], 1] : p)), [top[top.length - 1]![0], o.y + 1.2, 1]], { paint: foam, mat: Mat.torn, shade: s, drift: o.drift, step: 0.45, depth: 1.1, seed, line: 0.7 });
  water(l, r, x0, x1, { ...o, y: o.y + 0.40, amp: o.amp * 0.8 }, null, null);
}
