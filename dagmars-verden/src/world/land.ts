import { clamp } from '../core/math';
import type { Rng } from '../core/rng';
import { profileAt, VOID, type Profile } from '../sim/page';
import { LayerBuilder, Mat, type Paint, type Shade } from './builder';
import type { Pt } from './geom';

export const FLOOR = 15;
export type Block = { x0: number; x1: number; pts: Pt[] };

/** The walkable line cut into pieces of solid ground. Every corner is kept, so what is seen is what is walked on. */
export function blocks(ground: Profile): Block[] {
  const out: Block[] = [];
  let run: Pt[] = [];
  const end = () => { if (run.length > 1) out.push({ x0: run[0]![0], x1: run[run.length - 1]![0], pts: run }); run = []; };
  for (const [x, y] of ground) if (y >= VOID) end(); else run.push([x, y, 1]);
  end();
  return out;
}
/** A slab of paper below an edge, running down out of sight. */
export const slab = (top: readonly Pt[], floor = FLOOR): Pt[] => [[top[0]![0], floor, 1], [top[0]![0], top[0]![1], 1], ...top.slice(1, -1), [top[top.length - 1]![0], top[top.length - 1]![1], 1], [top[top.length - 1]![0], floor, 1]];
export const on = (top: readonly Pt[]) => { const p = top.map(([a, b]): [number, number] => [a, b]); return (x: number) => profileAt(p, x); };

const LEDGE: Shade = { dx: 0.04, dy: -0.14, soft: 0.45, alpha: 0.30 };
/** Lower beds swell and pinch on their own slow rhythm, ending where the ground is cut. */
export function bed(b: Block, surface: (x: number) => number, k: number, amp: number, f: number): Pt[] {
  const p: Pt[] = [], y = (x: number) => surface(x) + k + amp * Math.sin(x * f + k * 3) + amp * 0.4 * Math.sin(x * f * 2.6);
  p.push([b.x0, y(b.x0), 1]);
  for (let x = Math.ceil(b.x0) + 1.5; x < b.x1 - 1; x += 3) p.push([x, y(x)]);
  p.push([b.x1, y(b.x1), 1]);
  return p;
}
export type Bed = { k: number; amp: number; f: number; paint: Paint };
export function strata(l: LayerBuilder, b: Block, surface: (x: number) => number, beds: readonly Bed[]) {
  for (const s of beds) l.sheet(slab(bed(b, surface, s.k, s.amp, s.f)), { paint: s.paint, shade: LEDGE, step: 0.35, line: 0.2, depth: 1.1 });
}

/** Broad dry strokes that follow the slope and model it. */
export function slopeStrokes(l: LayerBuilder, r: Rng, top: (x: number) => number, x0: number, x1: number, n: number, down: number, paints: readonly string[], s = 1) {
  for (let i = 0; i < n; i++) {
    const w = (1.5 + r() * 4) * s, x = x0 + r() * Math.max(0, x1 - x0 - w), k = 0.35 + r() * down;
    const y = (u: number) => top(x + w * u) + k * (1 - u * 0.25);
    if (Math.abs(top(x + w) - top(x)) > w * 0.7) continue; // would run through a ledge
    l.strip([[x, y(0)], [x + w * 0.35, y(0.35)], [x + w * 0.7, y(0.7)], [x + w, y(1)]], (t) => (0.02 + 0.07 * k) * Math.sin(Math.PI * clamp(t, 0.02, 0.99)) ** 0.7, { paint: paints[i % paints.length]!, mat: Mat.brush, step: 0.5, shade: null });
  }
}
/** Pebbles sunk in a bed. */
export function pebbles(l: LayerBuilder, r: Rng, y: (x: number) => number, x0: number, x1: number, n: number, paints: readonly string[], size = 1) {
  for (let i = 0; i < n; i++) {
    const x = x0 + r() * (x1 - x0), s = (0.04 + r() * r() * 0.16) * size, v = y(x) + r() * 0.6;
    l.sheet([[x - s, v], [x - s * 0.3, v - s * 0.7], [x + s * 0.8, v - s * 0.5], [x + s * 0.95, v + s * 0.35], [x, v + s * 0.6]], { paint: paints[i % paints.length]!, step: 0.1, depth: 0.1, shade: null, line: 0.3 });
  }
}

const THIN: Shade = { dx: 0.03, dy: 0.05, soft: 0.07, alpha: 0.3 };
/** Things lost in the ground: a coiled shell, a fish. */
export function ammonite(l: LayerBuilder, x: number, y: number, s: number, dir: 1 | -1, paint: string) {
  const p: Pt[] = Array.from({ length: 40 }, (_, i): Pt => { const a = i * 0.42, q = s * 0.13 * Math.exp(a * 0.125); return [x + Math.cos(a) * q * dir, y + Math.sin(a) * q]; });
  l.strip(p, (t) => s * (0.03 + 0.17 * t * t), { paint, shade: THIN, step: 0.1, line: 0.3 });
}
export function fishbone(l: LayerBuilder, x: number, y: number, s: number, paint: string) {
  const q = (u: number, v: number): Pt => [x + u * s, y + (v + 0.1 * u * u) * s];
  l.strip([q(-1.1, 0), q(0, -0.04), q(1.05, 0)], () => 0.035 * s, { paint, shade: THIN, step: 0.15 });
  for (let i = 0; i < 9; i++) { const u = -0.72 + i * 0.19, h = 0.36 * Math.sin(Math.PI * (0.2 + i * 0.085)); l.strip([q(u + 0.12, -h), q(u, 0), q(u + 0.12, h)], (t) => 0.024 * s * Math.sin(Math.PI * (0.1 + t * 0.8)), { paint, shade: null, step: 0.08 }); }
  l.sheet([q(-1.1, -0.22), q(-0.86, 0), q(-1.1, 0.24), q(-1.5, 0.08), q(-1.48, -0.08)], { paint, shade: THIN, step: 0.05, depth: 0.24, line: 0.3 });
  l.sheet([q(1, 0), q(1.42, -0.32), q(1.3, 0.02), q(1.42, 0.38)].map(([a, b]): Pt => [a, b, 1]), { paint, shade: THIN, step: 0.06, depth: 0.24, line: 0.3 });
}
export function shell(l: LayerBuilder, x: number, y: number, s: number, tilt: number, paint: Paint) {
  const p: Pt[] = [[-0.16, 0.02, 1]];
  for (let i = 0; i <= 6; i++) { const a = Math.PI * (1.08 - (i / 6) * 1.16); p.push([Math.cos(a), -0.12 - Math.sin(a) * 0.86, 1]); if (i < 6) { const b = a - (Math.PI * 1.16) / 12; p.push([Math.cos(b) * 1.1, -0.12 - Math.sin(b) * 0.98]); } }
  p.push([0.16, 0.02, 1]);
  const c = Math.cos(tilt), q = Math.sin(tilt), to = (u: number, v: number): [number, number] => [x + (u * c - v * q) * s, y + (u * q + v * c) * s];
  l.sheet(p.map((k): Pt => { const m = to(k[0], k[1]); return k[2] ? [m[0], m[1], 1] : m; }), { paint, step: 0.04, depth: 0.24, line: 0.6 });
  for (let i = 1; i < 6; i++) { const a = Math.PI * (1.08 - (i / 6) * 1.16); l.strip([to(0, -0.05), to(Math.cos(a) * 0.86, -0.12 - Math.sin(a) * 0.74)], () => 0.012, { paint: '#A98A74', mat: Mat.brush, step: 0.1, shade: null }); }
}
