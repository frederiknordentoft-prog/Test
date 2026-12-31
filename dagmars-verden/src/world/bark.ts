import { clamp, smooth } from '../core/math';
import { hex, type RGB } from '../core/palette';
import type { Rng } from '../core/rng';
import { Hatch, LayerBuilder, Mat, mix3, type Paint, type Shade } from './builder';
import { curve, type Pt } from './geom';

/** Wood in the light, half turned, turned away, and in its cracks. */
export type Wood = { light: string; mid: string; shade: string; deep: string };
/** Where a branch once sat. s: half its height. */
export type Knot = { x: number; y: number; s: number };
export type Stem = {
  /** Its two outlines, from a height to an x. */
  left: (y: number) => number; right: (y: number) => number; top: number; foot: number;
  tones: Wood;
  /** Where across it the light lies: -1 its left edge, 1 its right. */
  sun: number;
  /** Long ridges in the wood, and splits between them. */
  ridges?: number; cracks?: number; knots?: readonly Knot[];
  /** Smooth wood that swells and sinks like a muscle: how many folds lie across it. */
  flutes?: number;
  line?: number; shade?: Shade | null;
  /** Heights over which it sinks into another colour: mist below, crowns above. */
  sink?: { from: number; to: number; into: string; most?: number };
  /** Heights between which anybody will ever see it. */
  show?: [number, number];
};
const EDGE: Shade = { dx: 0.1, dy: 0.04, soft: 0.45, alpha: 0.3 };

/** Colour of something round. lit: -1 turned away .. 1 straight at the light. */
export function round(w: Wood): (lit: number) => RGB {
  const [light, mid, shade] = [hex(w.light), hex(w.mid), hex(w.shade)];
  return (k) => (k > 0.55 ? mix3(mid, light, smooth(0.55, 1, k)) : mix3(shade, mid, smooth(-0.35, 0.55, k)));
}
/** Splits, seams and grain: a thin dark line with a life of its own. */
export function seam(l: LayerBuilder, p: readonly Pt[], w: number, paint: Paint | RGB) {
  l.strip(p, (t) => w * Math.sin(Math.PI * clamp(t, 0.03, 0.97)) ** 0.6 * (0.7 + 0.5 * Math.abs(Math.sin(t * 13 + w * 90))) + 0.005, { paint: Array.isArray(paint) ? () => paint : paint, mat: Mat.sheet, line: 0, shade: null, step: 0.35 });
}

/** How much light lies on something round, from one side of it (0) to the other (1). sun: see Stem. */
export const shine = (sun: number) => { const cos = Math.sqrt(1 - (sun * 0.8) ** 2); return (t: number) => { const u = clamp(2 * t - 1, -1, 1); return u * sun * 0.8 + Math.sqrt(1 - u * u) * cos; }; };
/**
 * Something that grew: one round sheet, long ridges laid on it that follow the fibres, and splits between them.
 * The fibres part around every knot. Returns where a fibre runs: t 0..1 across, and a height.
 */
export function stem(l: LayerBuilder, r: Rng, o: Stem): (t: number, y: number) => number {
  const { left, right, top, foot, sun } = o, col = round(o.tones), deep = hex(o.tones.deep), knots = o.knots ?? [], [s0, s1] = [Math.max(top, o.show?.[0] ?? top), Math.min(foot, o.show?.[1] ?? foot)];
  const wide = right((s0 + s1) / 2) - left((s0 + s1) / 2), step = Math.max(0.5, Math.min(1.6, wide * 0.3));
  const part = (x: number, y: number, sign: number) => { for (const k of knots) { const d = x - k.x; x += sign * Math.sign(d || 1) * 0.72 * k.s * Math.exp(-((d / (2.2 * k.s)) ** 2) - ((y - k.y) / (1.9 * k.s)) ** 2); } return x; };
  const at = (t: number, y: number) => part(left(y) + t * (right(y) - left(y)), y, 1);
  const sink = o.sink && { ...o.sink, c: hex(o.sink.into) }, settle = (c: RGB, y: number) => (sink ? mix3(c, sink.c, (sink.most ?? 1) * smooth(sink.from, sink.to, y)) : c);
  const lit = shine(sun);
  const across = (x: number, y: number) => (x - left(y)) / Math.max(0.05, right(y) - left(y));
  // Folds, broad and narrow, that wander a little on their way up. Between them the wood swells like a muscle.
  const f = o.flutes ?? 0, fold = (i: number, y: number) => clamp((i + (i % f ? 0.3 * Math.sin(i * 4.1) + 0.26 * Math.sin(y * 0.19 + i * 1.7) + 0.09 * Math.sin(y * 0.5 + i) : 0)) / Math.max(1, f), 0, 1);
  const a: Pt[] = [], b: Pt[] = [];
  for (let y = foot; y > top; y -= step) { a.push([left(y), y]); b.unshift([right(y), y]); }
  l.sheet([[left(foot), foot, 1], ...a.slice(1), [left(top), top, 1], [right(top), top, 1], ...b.slice(0, -1), [right(foot), foot, 1]], { paint: (x, y) => settle(col(lit(across(x, y))), y), shade: o.shade === undefined ? EDGE : o.shade, step: clamp(wide * 0.2, 0.2, 0.45), depth: Math.min(1.1, Math.max(0.24, wide * 0.4)), fill: wide < 0.9 ? 0 : Math.max(0.5, wide / 5), line: o.line, hatch: Hatch.fall });
  const run = (t: number, y0: number, y1: number, bow: number, f: (k: number, y: number) => number): Pt[] => { const p: Pt[] = [], n = Math.max(3, Math.round((y1 - y0) / Math.max(step, 0.9))); for (let i = 0; i <= n; i++) { const k = i / n, y = y0 + (y1 - y0) * k; p.push([at(clamp(t + bow * Math.sin(k * 5 + t * 20) + f(k, y), 0.02, 0.98), y), y]); } return p; };
  const n = o.ridges ?? 0;
  for (let i = 0; i < n; i++) {
    // Each lies in its own lane; long ones first, so that short ones grow out of them.
    const t = clamp(((i * 0.618 + 0.21) % 1) * 0.94 + 0.03, 0.05, 0.95), len = (s1 - s0) * (0.75 * (1 - i / n) + 0.12 + 0.16 * r()), y0 = s0 + (s1 - s0 - len) * r(), y1 = y0 + len, w = (0.028 + 0.05 * r()) * (1 + 1.3 / Math.max(1, n / 6)), bow = 0.02 + 0.02 * r();
    const half = (k: number) => w * Math.sin(Math.PI * clamp(k, 0, 1)) ** 0.7, p = run(t, y0, y1, bow, (k) => -half(k)), q = run(t, y0, y1, bow, half).slice(1, -1).reverse();
    p[0]![2] = 1; p[p.length - 1]![2] = 1;
    l.sheet([...p, ...q], { paint: (x, y) => { const u = across(x, y) - t, side = clamp(u / Math.max(w, 0.02), -1, 1); return settle(col(lit(across(x, y)) + 0.34 * side * Math.sign(sun || -1) + 0.05), y); }, shade: wide < 1.6 ? null : { dx: -0.05 * Math.sign(sun), dy: 0.02, soft: Math.min(0.3, 0.06 * wide), alpha: 0.26 }, step: 0.9, depth: wide < 1.6 ? 0.1 : 0.24, fill: wide * w < 0.35 ? 0 : Math.max(0.5, wide * w * 1.4), line: (o.line ?? 0.5) * 0.45, hatch: Hatch.fall });
  }
  for (let i = f - 1; i >= 0; i--) {
    const p: Pt[] = [], q: Pt[] = [], y0 = top + 0.06, over = i < f - 1 ? 0.012 : 0;
    for (let y = foot - 0.02; y > y0; y -= 0.8) { p.push([at(fold(i, y), y), y]); q.unshift([at(fold(i + 1, y) + over, y), y]); }
    p[0]![2] = q[q.length - 1]![2] = 1;
    l.sheet([...p, [at(fold(i, y0), y0), y0, 1], [at(fold(i + 1, y0) + over, y0), y0, 1], ...q], {
      paint: (x, y) => { const t = across(x, y), t0 = across(at(fold(i, y), y), y), t1 = across(at(fold(i + 1, y), y), y), u = clamp((t - t0) / Math.max(0.01, t1 - t0), 0, 1), k = sun < 0 ? u : 1 - u; return settle(col(lit(t) + 0.10 - 0.34 * smooth(0.45, 1, k) - 0.2 * smooth(0.16, 0, k)), y); },
      shade: { dx: -0.05 * Math.sign(sun), dy: 0, soft: 0.3, alpha: 0.2 }, step: 0.4, depth: 0.55, fill: wide / f / 4, line: 0.15, hatch: Hatch.fall });
  }
  // Where two folds meet there is a seam; it opens and closes again.
  for (let i = 0; i < f * 2; i++) {
    const lane = 1 + (i % (f - 1)), len = (s1 - s0) * (0.12 + 0.34 * r()), y0 = s0 + (s1 - s0 - len) * r(), p: Pt[] = [];
    for (let y = y0; y <= y0 + len; y += 0.7) p.push([at(fold(lane, y), y), y]);
    if (p.length > 3) seam(l, p, 0.016 + 0.02 * r(), (x, y) => settle(mix3(col(lit(across(x, y)) - 0.3), deep, 0.35), y));
  }
  for (let i = 0; i < (o.cracks ?? 0); i++) {
    const t = 0.04 + 0.92 * r(), len = Math.min((s1 - s0) * 0.5, 0.8 + 5 * r() * r()), y0 = s0 + (s1 - s0 - len) * r();
    seam(l, run(t, y0, y0 + len, 0.003 * len, () => 0), Math.min(0.06, 0.008 * wide) * (0.6 + r()), (x, y) => settle(mix3(col(lit(across(x, y))), deep, 0.75), y));
  }
  for (const k of knots) knot(l, r, k, col, lit(across(k.x, k.y)), deep);
  return at;
}
/** Where a branch sat, long since grown over: the fibres close around it, ring by ring, none of them whole. */
function knot(l: LayerBuilder, r: Rng, k: Knot, col: (lit: number) => RGB, lit: number, deep: RGB) {
  const turn = r() * 6;
  for (const q of [0.22, 0.5, 0.78, 1.08]) {
    const from = turn + q * 5, p: Pt[] = Array.from({ length: 12 }, (_, i): Pt => { const a = from + i * 0.42; return [k.x + (Math.cos(a) * 0.62 + 0.08 * Math.sin(a * 2)) * k.s * q, k.y + (Math.sin(a) + 0.1 * q) * k.s * q]; });
    seam(l, p, 0.022 + 0.018 * k.s, mix3(col(lit - 0.35), deep, 0.3));
  }
}

export type Column = Omit<Stem, 'left' | 'right'> & { x: number; /** Half its width at the height of a man. */ w: number; /** How far the top hangs over. */ lean?: number; /** How much wider it stands on the ground, in its own widths. */ flare?: number };
/** A free standing tree, seen from its roots to where the picture ends. */
export function column(l: LayerBuilder, r: Rng, o: Column): (t: number, y: number) => number {
  const { x, w, foot, top } = o, lean = o.lean ?? 0, flare = o.flare ?? 0.8, f = 0.17 / w, a = r() * 6, h = foot - top;
  const side = (d: 1 | -1) => (y: number) => { const k = (foot - y) / h; return x + lean * k * k + 0.16 * w * Math.sin(y * f + a) + d * w * (1 - 0.42 * k + 0.05 * Math.sin(y * f * 2.7 + d + a) + flare * (Math.exp(-(foot - y) / (0.75 * w)) + 0.28 * Math.exp(-(foot - y) / (2.6 * w)))); };
  return stem(l, r, { ...o, left: side(-1), right: side(1) });
}

export type Limb = {
  /** Its spine, thick end first, and half its thickness there and at the tip. */
  pts: readonly Pt[]; w: [number, number]; tones: Wood; /** Direction towards the light. */ sun: { x: number; y: number };
  line?: number; shade?: Shade | null; rings?: number; /** Its upper side is as flat as the spine laid along it. */ flat?: boolean; /** Its thick end grows out of something larger, without an edge: over this share of its length. */ grown?: number; /** The colour of what it grows out of. */ from?: Paint;
};
/** A branch or a root: round, tapering, a little uneven. With `flat` the points are its upper edge, not its middle. */
export function limb(l: LayerBuilder, r: Rng, o: Limb) {
  const c = curve(o.pts, Math.max(0.12, o.w[0] * 0.5)), n = c.length, col = round(o.tones), deep = hex(o.tones.deep), ph = r() * 9;
  const nor = c.map((_, i) => { const a = c[Math.max(0, i - 1)]!, b = c[Math.min(n - 1, i + 1)]!, m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let x = -(b[1] - a[1]) / m, y = (b[0] - a[0]) / m; if (o.flat && y > 0) { x = -x; y = -y; } return [x, y] as const; });
  const wide = (i: number) => { const t = i / (n - 1); return (o.w[0] + (o.w[1] - o.w[0]) * t ** 0.8) * (1 + 0.09 * Math.sin(i * 0.9 + ph) + 0.06 * Math.sin(i * 2.3)) * (o.grown ? 0.03 + 0.97 * smooth(0, o.grown, t) : 1); };
  const mid = (i: number): [number, number] => { const q = c[i]!, m = nor[i]!, w = o.flat ? wide(i) : 0; return [q[0] - m[0] * w, q[1] - m[1] * w]; };
  const up: Pt[] = [], low: Pt[] = [];
  for (let i = 0; i < n; i++) { const q = mid(i), m = nor[i]!, w = wide(i); up.push(o.flat ? [c[i]![0], c[i]![1]] : [q[0] + m[0] * w, q[1] + m[1] * w]); low.unshift([q[0] - m[0] * w, q[1] - m[1] * w]); }
  up[0]![2] = up[n - 1]![2] = low[0]![2] = low[n - 1]![2] = 1;
  const paint: Paint = (x, y) => {
    let best = 1e9, at = 0;
    for (let i = 0; i < n; i++) { const q = mid(i), d = (q[0] - x) ** 2 + (q[1] - y) ** 2; if (d < best) { best = d; at = i; } }
    const q = mid(at), m = nor[at]!, u = clamp(((x - q[0]) * m[0] + (y - q[1]) * m[1]) / Math.max(wide(at), 0.02), -1, 1);
    const own = col(u * (m[0] * o.sun.x + m[1] * o.sun.y) + 0.45 * Math.sqrt(1 - u * u));
    return typeof o.from === 'function' ? mix3(o.from(x, y), own, smooth(0.3, 1, at / (n - 1) / (o.grown ?? 1))) : own;
  };
  l.sheet([...up, ...low], { paint, shade: o.shade === undefined ? { dx: 0.06, dy: 0.14, soft: 0.25, alpha: 0.3 } : o.shade, step: Math.max(0.08, o.w[0] * 0.25), depth: 1.1, fill: Math.max(0.12, o.w[0] * 0.5), line: o.line, hatch: Hatch.slope, follow: (x) => { let y = 0, d = 1e9; for (const q of c) if (Math.abs(q[0] - x) < d) { d = Math.abs(q[0] - x); y = q[1]; } return y; } });
  // The bark runs along it, and wrinkles where it bends.
  for (let k = 0; k < (o.rings ?? 0); k++) {
    const i0 = Math.floor(r() * n * 0.7), m = Math.min(n - 1, i0 + Math.round(n * (0.15 + 0.3 * r()))), v = -0.6 + 1.2 * r(), p: Pt[] = [];
    for (let i = i0; i <= m; i += 2) { const q = mid(i), w = wide(i) * v; p.push([q[0] + nor[i]![0] * w, q[1] + nor[i]![1] * w]); }
    if (p.length > 2) seam(l, p, Math.min(0.04, o.w[0] * 0.07), (x, y) => mix3(paint(x, y) as RGB, deep, 0.7));
  }
}
