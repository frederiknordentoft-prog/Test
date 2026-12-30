// Thin lines from a hand that is not in a hurry. All through InkRenderer, seen from further away so the lines get fine.
import type { InkId, Point, Stroke } from '../core/types';
import { rng } from '../core/rng';

export type XY = readonly [number, number];
export type Line = { ink?: InkId; /** Pressure along the line, or one value for all of it. */ p?: number | readonly number[]; shake?: number; seed?: number; step?: number };

/** Catmull-Rom through the given points, evenly stepped, with the small drift of a real hand. */
export function line(path: readonly XY[], o: Line = {}): Stroke {
  const { ink = 'graphite', p = 0.3, shake = 0.03, seed = 1, step = 0.22 } = o, r = rng(seed * 7919 + path.length);
  const pts: Point[] = [], n = path.length - 1, at = (i: number) => path[Math.min(n, Math.max(0, i))]!;
  let wx = 0, wy = 0, t = 0;
  const push = (x: number, y: number, u: number) => {
    wx = wx * 0.86 + (r() - 0.5) * shake; wy = wy * 0.86 + (r() - 0.5) * shake;
    pts.push({ x: x + wx, y: y + wy, p: Math.min(1, Math.max(0, pressure(p, u) * (0.94 + 0.12 * r()))), t: (t += 9) });
  };
  for (let i = 0; i < n; i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), k = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
    for (let j = 0; j < k; j++) push(spline(a[0], b[0], c[0], d[0], j / k), spline(a[1], b[1], c[1], d[1], j / k), (i + j / k) / n);
  }
  const e = at(n);
  push(e[0], e[1], 1);
  return { tool: 'pen', ink, pigment: null, pts };
}

function pressure(p: number | readonly number[], u: number) {
  if (typeof p === 'number') return p;
  const f = u * (p.length - 1), i = Math.min(p.length - 2, Math.floor(f));
  return p[i]! + (p[i + 1]! - p[i]!) * (f - i);
}

const spline = (a: number, b: number, c: number, d: number, t: number) =>
  0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);

/** The same strokes, moved and scaled: positions only, so lines stay as thick as the pen that drew them. */
export const placed = (s: readonly Stroke[], k: number, dx: number, dy: number, flip = false): Stroke[] =>
  s.map((q) => ({ ...q, pts: q.pts.map((p) => ({ ...p, x: (flip ? -p.x : p.x) * k + dx, y: p.y * k + dy })) }));
