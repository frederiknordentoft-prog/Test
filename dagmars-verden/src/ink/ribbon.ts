// Points -> a smooth centreline with radius, ink flow and pooling. Pure.
import { clamp, lerp, smooth } from '../core/math';
import type { Point, Stroke } from '../core/types';
import { strokeWidth } from './strokes';

/** Floats per centreline sample: x, y, radius, arc length, flow, pool, t (ms). */
export const STRIDE = 7;
export type Bounds = { x0: number; y0: number; x1: number; y1: number };

/** Reusable output buffer, so the live stroke allocates only when it outgrows it. */
export class Ribbon {
  data = new Float32Array(256 * STRIDE);
  n = 0;
  length = 0;
  readonly bounds: Bounds = { x0: 0, y0: 0, x1: 0, y1: 0 };
  private speed = new Float32Array(256);

  build(tool: Stroke['tool'], pts: readonly Point[]): this {
    const first = pts[0];
    this.n = 0; this.length = 0;
    if (!first) return this;
    if (pts.length === 1) {
      const r = strokeWidth(tool, first.p) / 2;
      for (let i = 0; i < 2; i++) this.push(first.x, first.y, r, 0, 1, 0.75, first.t);
      this.measure();
      return this;
    }
    this.speeds(pts);
    for (let i = 0; i + 1 < pts.length; i++) this.segment(tool, pts, i);
    const l = pts[pts.length - 1]!, i = pts.length - 1;
    this.sample(tool, l.x, l.y, l.p, this.speed[i]!, l.t);
    this.finishEnds(tool, this.speed[0]!, this.speed[i]!);
    this.measure();
    return this;
  }

  private speeds(pts: readonly Point[]) {
    if (this.speed.length < pts.length) this.speed = new Float32Array(pts.length * 2);
    const v = this.speed;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 2)]!, b = pts[Math.min(pts.length - 1, i + 1)]!;
      const dt = b.t - a.t;
      v[i] = dt > 0 ? Math.min(90, Math.hypot(b.x - a.x, b.y - a.y) / dt * 1000) : 9;
    }
  }

  /** Non-uniform Catmull-Rom from point i to i+1 (end point excluded), finer where the line bends. */
  private segment(tool: Stroke['tool'], pts: readonly Point[], i: number) {
    const p1 = pts[i]!, p2 = pts[i + 1]!, p0 = pts[i - 1] ?? p1, p3 = pts[i + 2] ?? p2;
    const d = Math.hypot(p2.x - p1.x, p2.y - p1.y);
    if (d < 1e-5) return;
    const d0 = Math.hypot(p1.x - p0.x, p1.y - p0.y), d2 = Math.hypot(p3.x - p2.x, p3.y - p2.y);
    const cx = p2.x - p1.x, cy = p2.y - p1.y;
    let ax = cx, ay = cy, bx = cx, by = cy;
    if (d0 > 1e-5) { const w = d0 / (d0 + d); ax = cx * w + (p1.x - p0.x) * (d / d0) * (1 - w); ay = cy * w + (p1.y - p0.y) * (d / d0) * (1 - w); }
    if (d2 > 1e-5) { const w = d2 / (d2 + d); bx = cx * w + (p3.x - p2.x) * (d / d2) * (1 - w); by = cy * w + (p3.y - p2.y) * (d / d2) * (1 - w); }
    const turn = Math.abs(Math.atan2(ax * by - ay * bx, ax * bx + ay * by));
    const steps = Math.ceil(clamp(Math.max(turn / 0.16, d / 0.6), 1, 14));
    for (let k = 0; k < steps; k++) {
      const u = k / steps, u2 = u * u, u3 = u2 * u;
      const h0 = 2 * u3 - 3 * u2 + 1, h1 = u3 - 2 * u2 + u, h2 = 3 * u2 - 2 * u3, h3 = u3 - u2;
      this.sample(tool, h0 * p1.x + h1 * ax + h2 * p2.x + h3 * bx, h0 * p1.y + h1 * ay + h2 * p2.y + h3 * by,
        lerp(p1.p, p2.p, u), lerp(this.speed[i]!, this.speed[i + 1]!, u), lerp(p1.t, p2.t, u));
    }
  }

  private sample(tool: Stroke['tool'], x: number, y: number, p: number, v: number, t: number) {
    if (this.n) { const o = (this.n - 1) * STRIDE; this.length += Math.hypot(x - this.data[o]!, y - this.data[o + 1]!); }
    const s = this.length;
    // A hand is never perfectly even. Tied to the place, not to the length, so a cut stroke keeps its shape.
    const breath = Math.sin(x * 1.7 + Math.sin(y * 1.3) * 2) * 0.6 + Math.sin(y * 3.1 - x * 2.3) * 0.4;
    const r = strokeWidth(tool, p) / 2 * (1 + (tool === 'pen' ? 0.09 : 0.06) * breath);
    const flow = 1 - 0.85 * smooth(13, 48, v), pool = 1 - smooth(0.6, 5, v);
    this.push(x, y, r, s, flow, pool * 0.7, t);
  }

  /** A slow end is blunt and leaves a pool, a flick ends in a hair. */
  private finishEnds(tool: Stroke['tool'], v0: number, v1: number) {
    const L = this.length, d = this.data, wash = tool === 'wash';
    const fast0 = smooth(4, 24, v0), fast1 = smooth(4, 24, v1);
    const in0 = Math.min(L * 0.3, lerp(0.22, 0.8, fast0)), in1 = Math.min(L * 0.45, lerp(0.28, 1.7, fast1));
    const lo0 = wash ? 0.82 : lerp(0.62, 0.3, fast0), lo1 = wash ? 0.8 : lerp(0.5, 0.1, fast1);
    for (let i = 0; i < this.n; i++) {
      const o = i * STRIDE, s = d[o + 3]!, e = L - s;
      const a = clamp(s / (in0 + 1e-4), 0, 1), b = clamp(e / (in1 + 1e-4), 0, 1);
      d[o + 2]! *= lerp(lo0, 1, Math.sqrt(a * (2 - a))) * lerp(lo1, 1, Math.sqrt(b * (2 - b)));
      const ends = Math.exp(-s * 5) * (1 - fast0) * 0.75 + Math.exp(-e * 5) * (1 - fast1) * 0.95;
      d[o + 5] = Math.min(1, d[o + 5]! + ends);
    }
  }

  private push(x: number, y: number, r: number, s: number, flow: number, pool: number, t: number) {
    const o = this.n * STRIDE;
    if (o + STRIDE > this.data.length) { const g = new Float32Array(this.data.length * 2); g.set(this.data); this.data = g; }
    const d = this.data;
    d[o] = x; d[o + 1] = y; d[o + 2] = r; d[o + 3] = s; d[o + 4] = flow; d[o + 5] = pool; d[o + 6] = t;
    this.n++;
  }

  private measure() {
    const b = this.bounds, d = this.data;
    b.x0 = b.y0 = 1e9; b.x1 = b.y1 = -1e9;
    for (let i = 0; i < this.n; i++) {
      const o = i * STRIDE, x = d[o]!, y = d[o + 1]!, r = d[o + 2]!;
      b.x0 = Math.min(b.x0, x - r); b.y0 = Math.min(b.y0, y - r); b.x1 = Math.max(b.x1, x + r); b.y1 = Math.max(b.y1, y + r);
    }
  }
}
