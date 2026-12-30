// A naturalist's hand: contours that swell on the shaded side, hatching that follows a form, and near things that hide far things.
import { rng, type Rng } from '../core/rng';
import type { InkId, PigmentId, Point, Stroke } from '../core/types';
import type { XY } from './pencil';

const SUN: XY = [-0.55, -0.83];
/** Lines are fine and washes broad, so each is written at its own scale: sketch unit = LINE_K line units = 1 / WASH_K wash units. */
export type Drawn = { lines: Stroke[]; washes: Stroke[] };
export const LINE_K = 1.55, WASH_K = 2.6;
type Layer = 'search' | 'contour' | 'detail' | 'tone';
const ORDER: Layer[] = ['search', 'contour', 'detail', 'tone'];
/** x, y, half width: the middle line of a limb. */
export type Joint = readonly [number, number, number];
export type Limb = { left: XY[]; right: XY[]; shape: XY[]; at: (u: number, side: number) => XY };
export type Hatch = { angle: number; gap: number; p?: number; /** Bend of each line, in units. */ bow?: number; /** 0..1 darkness at a place: thins out, then leaves lines away. */ tone?: (x: number, y: number) => number; wobble?: number; layer?: Layer };

const cr = (a: number, b: number, c: number, d: number, t: number) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
/** Even samples along a Catmull-Rom curve. */
export function curve(path: readonly XY[], closed = false, step = 0.3): XY[] {
  const n = path.length, out: XY[] = [], at = (i: number) => (closed ? path[(i + n) % n]! : path[Math.min(n - 1, Math.max(0, i))]!);
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), k = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
    for (let j = 0; j < k; j++) out.push([cr(a[0], b[0], c[0], d[0], j / k), cr(a[1], b[1], c[1], d[1], j / k)]);
  }
  out.push(closed ? out[0]! : at(n - 1));
  return out;
}
export function inside(poly: readonly XY[], x: number, y: number): boolean {
  let r = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]!, b = poly[j]!;
    if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) r = !r;
  }
  return r;
}

export class Sketch {
  private r: Rng;
  private kept: { layer: Layer; s: Stroke; id: number }[] = [];
  private id = 0;
  private washes: Stroke[] = [];
  constructor(seed: number) { this.r = rng(seed); }

  /** Everything drawn so far disappears behind this shape. */
  over(shape: readonly XY[]): this {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const [x, y] of shape) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    this.kept = this.kept.flatMap((k) => {
      const runs: Point[][] = [[]];
      for (const p of k.s.pts) {
        if (p.x > x0 && p.x < x1 && p.y > y0 && p.y < y1 && inside(shape, p.x, p.y)) { if (runs.at(-1)!.length) runs.push([]); } else runs.at(-1)!.push(p);
      }
      return runs.length === 1 ? [k] : runs.filter((q) => q.length > 2).map((pts) => ({ ...k, s: { ...k.s, pts } }));
    });
    return this;
  }

  private put(layer: Layer, pts: readonly XY[], p: (i: number, u: number) => number, ink: InkId, shake: number) {
    if (pts.length < 2) return;
    let wx = 0, wy = 0, t = 0;
    const r = this.r, out = pts.map(([x, y], i): Point => {
      wx = wx * 0.9 + (r() - 0.5) * shake; wy = wy * 0.9 + (r() - 0.5) * shake;
      return { x: x + wx, y: y + wy, p: Math.min(1, Math.max(0, p(i, i / (pts.length - 1)))), t: (t += 7) };
    });
    this.kept.push({ layer, s: { tool: 'pen', ink, pigment: null, pts: out }, id: this.id++ });
  }

  /** An edge of a form. out: which side is outside, seen along the line (1 = right hand, with y down). Heavier away from the sun. */
  edge(path: readonly XY[], out: 1 | -1, o: { weight?: number; base?: number; taper?: number; search?: boolean; raw?: boolean } = {}): this {
    const { weight = 0.4, base = 0.08, taper = 0.09 } = o, pts = o.raw ? path.slice() : curve(path), n = pts.length, phase = this.r() * 6;
    if (o.search !== false) this.search(pts);
    this.put('contour', pts, (i, u) => {
      const a = pts[Math.max(0, i - 2)]!, b = pts[Math.min(n - 1, i + 2)]!, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
      const shade = Math.max(0, (dy * SUN[0] - dx * SUN[1]) / l * out);
      return (base + weight * shade ** 1.3 + 0.05 * Math.sin(u * 9 + phase)) * Math.min(1, u / taper + 0.15, (1 - u) / taper + 0.1);
    }, 'ink', 0.035);
    return this;
  }
  /** A closed form, given clockwise as seen on the page. */
  form(path: readonly XY[], o: { weight?: number; base?: number; hide?: boolean; search?: boolean } = {}): XY[] {
    const shape = curve(path, true);
    if (o.hide !== false) this.over(shape);
    this.edge(shape, -1, { ...o, raw: true, taper: 0.03 });
    return shape;
  }
  /** Faint, straighter, a little beside the mark: the lines that were there first. */
  private search(pts: readonly XY[]) {
    if (pts.length < 12) return;
    const k = 5, thin = pts.filter((_, i) => i % k === 0), r = this.r, ox = (r() - 0.5) * 0.5, oy = (r() - 0.5) * 0.5;
    const s = curve(thin.map(([x, y]): XY => [x + ox + (r() - 0.5) * 0.28, y + oy + (r() - 0.5) * 0.28]));
    this.put('search', s, () => 0.0, 'graphite', 0.05);
  }
  line(path: readonly XY[], p: number | readonly number[] = 0.12, o: { ink?: InkId; layer?: Layer; raw?: boolean } = {}): this {
    this.put(o.layer ?? 'detail', o.raw ? path : curve(path, false, 0.22), (_i, u) => {
      const v = typeof p === 'number' ? p : p[Math.min(p.length - 1, Math.floor(u * (p.length - 1)))]! + (p[Math.min(p.length - 1, Math.floor(u * (p.length - 1)) + 1)]! - p[Math.min(p.length - 1, Math.floor(u * (p.length - 1)))]!) * (u * (p.length - 1) % 1);
      return v * Math.min(1, u * 8 + 0.3, (1 - u) * 6 + 0.1);
    }, o.ink ?? 'ink', 0.03);
    return this;
  }
  /** Filled solid: an eye, a nostril, a hoof. */
  blot(path: readonly XY[], p = 0.35): this {
    const shape = curve(path, true, 0.2);
    this.put('contour', shape, () => 0.1, 'ink', 0.01);
    return this.hatch(shape, { angle: 0.5, gap: 0.11, p, layer: 'contour', wobble: 0 });
  }

  hatch(shape: readonly XY[], h: Hatch): this {
    const c = Math.cos(h.angle), s = Math.sin(h.angle), r = this.r;
    let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
    for (const [x, y] of shape) { const u = x * c + y * s, v = -x * s + y * c; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    let flip = false;
    for (let v = v0 + h.gap * 0.5; v < v1; v += h.gap * (0.82 + 0.36 * r())) {
      let run: XY[] = [];
      const bend = (h.bow ?? 0) * (0.8 + 0.4 * r()), slip = (r() - 0.5) * (h.wobble ?? 0.5), skip = r();
      const flush = () => {
        if (run.length > 3) { const q = flip ? run.slice().reverse() : run, dark = h.p ?? 0.05; this.put(h.layer ?? 'tone', q, (_i, u) => dark * Math.min(1, u * 5 + 0.35, (1 - u) * 3), 'ink', 0.02); flip = !flip; }
        run = [];
      };
      for (let u = u0; u <= u1; u += 0.22) {
        const m = (u - u0) / (u1 - u0 || 1) * 2 - 1, w = v + bend * (1 - m * m) + slip * m * 0.25, x = u * c - w * s, y = u * s + w * c;
        if (inside(shape, x, y) && (!h.tone || h.tone(x, y) > 0.12 + 0.75 * skip)) run.push([x, y]); else flush();
      }
      flush();
    }
    return this;
  }

  limb(joints: readonly Joint[], o: { weight?: number; base?: number; hide?: boolean; cap?: boolean; /** Where each edge begins, 0..1: the start melts into the body. */ from?: readonly [number, number] } = {}): Limb {
    const mid = curve(joints.map(([x, y]) => [x, y] as const), false, 0.3), wid = curve(joints.map((j, i) => [i, j[2]] as const), false, 0.02), n = mid.length;
    // Width runs with the joints, not with the length, so a knee stays at the knee.
    const marks = joints.map(([x, y]) => { let b = 0, d = 1e9; mid.forEach((q, i) => { const e = Math.hypot(q[0] - x, q[1] - y); if (e < d) { d = e; b = i; } }); return b; });
    marks[0] = 0; marks[marks.length - 1] = n - 1;
    const width = (i: number) => { let k = 0; while (k < marks.length - 2 && i > marks[k + 1]!) k++; const f = k + (i - marks[k]!) / Math.max(1, marks[k + 1]! - marks[k]!); return wid[Math.min(wid.length - 1, Math.round(f / (joints.length - 1) * (wid.length - 1)))]![1]; };
    const off = (i: number, side: number): XY => { const a = mid[Math.max(0, i - 2)]!, b = mid[Math.min(n - 1, i + 2)]!, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, w = width(i) * side; return [mid[i]![0] - dy / l * w, mid[i]![1] + dx / l * w]; };
    const right = mid.map((_, i) => off(i, 1)), left = mid.map((_, i) => off(i, -1)), shape = [...left, ...right.slice().reverse()];
    if (o.hide !== false) this.over(shape);
    const [fl, fr] = o.from ?? [0, 0];
    this.edge(left.slice(Math.round(fl * n)), -1, { ...o, raw: true }); this.edge(right.slice(Math.round(fr * n)), 1, { ...o, raw: true });
    if (o.cap) this.edge([left.at(-1)!, [(mid.at(-1)![0] * 2 + (left.at(-1)![0] + right.at(-1)![0]) / 2) / 3, mid.at(-1)![1]], right.at(-1)!], -1, { search: false });
    return { left, right, shape, at: (u, side) => off(Math.round(Math.min(1, Math.max(0, u)) * (n - 1)), side) };
  }

  /** A broad, watery touch of colour along a path, on top of anything laid before. */
  wash(pigment: PigmentId, path: readonly XY[], p = 0.3): this { this.wet(pigment, curve(path, false, 0.8), p); return this; }
  /** One wash that loosely fills a shape in a single wandering stroke. inset: distance kept to the outline. */
  fill(pigment: PigmentId, shape: readonly XY[], angle: number, inset = 1.4, p = 0.2): this {
    const c = Math.cos(angle), s = Math.sin(angle), rows = new Map<number, [number, number]>(), row = 1.9;
    for (const [x, y] of shape) { const v = Math.round((-x * s + y * c) / row), u = x * c + y * s, w = rows.get(v); rows.set(v, w ? [Math.min(w[0], u), Math.max(w[1], u)] : [u, u]); }
    const path: XY[] = [];
    [...rows.keys()].sort((a, b) => a - b).forEach((v, i) => {
      const [a, b] = rows.get(v)!, lo = a + inset, hi = b - inset;
      if (hi < lo) return;
      for (const u of i % 2 ? [hi, (lo + hi) / 2, lo] : [lo, (lo + hi) / 2, hi]) path.push([u * c - v * row * s + (this.r() - 0.5) * 0.5, u * s + v * row * c + (this.r() - 0.5) * 0.5]);
    });
    if (path.length > 1) this.wet(pigment, curve(path, false, 0.8), p);
    return this;
  }
  private wet(pigment: PigmentId, path: readonly XY[], p: number) {
    this.washes.push({ tool: 'wash', ink: 'ink', pigment, pts: path.map(([x, y], i): Point => ({ x: x / WASH_K, y: y / WASH_K, p, t: i * 18 })) });
  }

  done(): Drawn {
    return { lines: this.kept.slice().sort((a, b) => ORDER.indexOf(a.layer) - ORDER.indexOf(b.layer) || a.id - b.id).map(({ s }) => ({ ...s, pts: s.pts.map((p) => ({ ...p, x: p.x * LINE_K, y: p.y * LINE_K })) })), washes: this.washes };
  }
}

/** Cells around seeds, each cut free of its neighbours by a gap and kept inside a shape: the coat of a giraffe. */
export function cells(seeds: readonly XY[], gap: number, reach: number, keep: (x: number, y: number) => boolean): XY[][] {
  return seeds.map(([sx, sy], i) => {
    const ring: XY[] = [];
    for (let k = 0; k < 40; k++) {
      const a = k / 40 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      let d = reach;
      seeds.forEach(([tx, ty], j) => {
        if (i === j) return;
        const mx = (tx - sx) / 2, my = (ty - sy) / 2, l = Math.hypot(mx, my), along = (c * mx + s * my) / l;
        if (along > 1e-3) d = Math.min(d, (l - gap / 2) / along);
      });
      while (d > 0.05 && !keep(sx + c * (d + gap * 0.4), sy + s * (d + gap * 0.4))) d -= 0.1;
      ring.push([sx + c * d, sy + s * d]);
    }
    return ring;
  }).filter((c) => { let x0 = 1e9, x1 = -1e9; for (const [x] of c) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); } return x1 - x0 > 0.55; });
}
