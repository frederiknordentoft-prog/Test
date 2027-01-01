// Rod's fingers: roots that creep. The face of the tree itself stands in 1b.
import { clamp, lerp, smooth } from '../core/math';
import { hex } from '../core/palette';
import { Mat, mix3 } from '../paper/builder';
import type { Pt } from '../paper/geom';
import { chain, curl, ink, type PartDef, type Puppet, type PuppetDef } from '../stage/puppet';

const LIT = hex('#C69A78'), MID = hex('#7B5C5C'), DARK = hex('#3B2F47');
export const FINGER_N = 14;
/** One finger: starts at 0,0 and runs to the right. knot: where along it the knob sits, 0 for none. */
export function finger(len: number, w: number, knot = 0.5, name = 'r'): PartDef[] {
  const wide = (t: number) => w * (1 - 0.8 * t ** 1.5) * (1 + 0.1 * Math.sin(t * 19)) + (knot ? w * 0.75 * Math.exp(-(((t - knot) / 0.055) ** 2)) : 0);
  return chain(name, { n: FINGER_N, len, w: wide, line: 0.045, paint: (t, v) => { const g = 0.5 + 0.5 * Math.sin(v * 7 + t * 9); return v < -0.1 ? mix3(MID, LIT, clamp(-v * 1.25, 0, 1) * (0.75 + 0.25 * g)) : mix3(MID, DARK, clamp(v * 1.2, 0, 1)); },
    more: (l, i, d, t0) => {
      const a = wide(t0 + 0.5 / FINGER_N);
      for (const k of [-0.35, 0.3]) ink(l, [[0, a * (k + 0.1 * Math.sin(i))], [d * 0.5, a * (k + 0.16 * Math.sin(i * 2.1))], [d, a * k]], 0.014, { open: true, paint: '#33283F' });
      if (knot && Math.abs(t0 + 0.5 / FINGER_N - knot) < 0.6 / FINGER_N) { const c: Pt[] = [[d * 0.5 - a * 0.5, 0], [d * 0.5, -a * 0.48], [d * 0.5 + a * 0.5, 0], [d * 0.5, a * 0.48]]; l.sheet(c, { paint: '#2A2138', shade: null, step: 0.05, depth: 0.2, line: 0 }); ink(l, c, 0.02, { paint: '#D2A584' }); ink(l, [[d * 0.5 - a * 0.2, 0], [d * 0.5 + a * 0.05, -a * 0.18], [d * 0.5 + a * 0.24, a * 0.02]], 0.018, { open: true, paint: '#D2A584' }); }
    } });
}
export const rootDef = (len: number, w: number, knot = 0.5): PuppetDef => ({ parts: finger(len, w, knot), free: 0.2 });
/** Turn every joint of a finger. */
export const bend = (p: Puppet, f: (t: number) => number, name = 'r') => curl(p, name, FINGER_N, f);
export const mixBend = (a: (t: number) => number, b: (t: number) => number, k: number) => (t: number) => lerp(a(t), b(t), k);

// ---- A root that creeps: it follows a path as a snake does, every piece where the one before it was.
const HOT = hex('#E3B083'), TIP = hex('#1E1626');
type Kryb = { n: number; len: number; /** Half its width, t 0 where it is thickest .. 1 at the tip. */ w: (t: number) => number; /** Where the knob sits, 0 for none. */ knot?: number; /** Paler: lies in the light. */ lys?: number; /** Without its grain: for what is hardly seen. */ glat?: boolean };
/** Half its width with the lumps a root has. */
export const krybW = (w: number, tip = 0.14) => (t: number) => w * (tip + (1 - tip) * (1 - t ** 1.6)) * (1 + 0.07 * Math.sin(t * 31) + 0.05 * Math.sin(t * 13 + 1));
export function krybDef(o: Kryb): PuppetDef {
  const k0 = o.knot ?? 0, span = 0.42 / o.len, wide = (t: number) => o.w(t) * (1 + (k0 ? 0.85 * Math.exp(-(((t - k0) / span) ** 2)) : 0)), lys = o.lys ?? 0;
  const parts = chain('k', { n: o.n, len: o.len, w: wide, line: 0.04, free: 0.24 + 0.2 * lys,
    paint: (t, v) => { const g = 0.5 + 0.5 * Math.sin(v * 9 + t * o.len * 2.1), top = mix3(LIT, HOT, 0.35 + 0.5 * lys), c = v < 0 ? mix3(MID, top, clamp(-v * 1.35, 0, 1) * (0.6 + 0.4 * g)) : mix3(MID, DARK, clamp(v * 1.5, 0, 1) * (0.8 + 0.2 * g)); return mix3(c, TIP, smooth(0.9, 1, t)); },
    more: (l, i, d, t0, t1) => { if (o.glat) return;
      const a = (t0 + t1) / 2, r = wide(a), s = t0 * o.len, e = t1 * o.len, m = (s + e) / 2;
      // The grain runs on from piece to piece.
      if (r > 0.06) [-0.5, 0.0, 0.5].forEach((k, q) => { const y = (u: number) => r * (k + 0.13 * Math.sin(u * 2.3 + q * 2)); ink(l, [[0, y(s)], [d / 2, y(m)], [d, y(e)]], Math.min(0.016, r * 0.09) * (1 + 0.6 * Math.sin(i * 1.7 + q * 2.6)), { open: true, taper: false, paint: q ? '#2E2439' : '#5A4450', step: 0.2 }); });
      if (r > 0.08 && i % 5 === 2) ink(l, [[d * 0.4, -r * 0.98], [d * 0.55, -r * 0.5], [d * 0.38, -r * 0.05]], 0.016, { open: true, paint: '#2E2439' });
    } });
  // Edge and wood alternate, a little apart, so that it has an outline also where it lies over itself.
  const by = new Map(parts.map((p) => [p.name, { ...p, on: undefined, at: [0, 0] as [number, number] }])), out: PartDef[] = [], lag = 3;
  for (let i = 1; i <= o.n + lag; i++) { if (i <= o.n) out.push(by.get(`k${i}_`)!); if (i > lag) out.push(by.get(`k${i - lag}`)!); }
  // The knob: an old wound that has grown over, ring in ring. One knows it again.
  if (k0) out.push({ name: 'knude', at: [0, 0], draw: (l) => {
    const R = wide(k0) * 0.72, ring = (q: number): Pt[] => Array.from({ length: 11 }, (_, j): Pt => { const u = (j / 11) * 6.2832; return [Math.cos(u) * R * q * (1.2 + 0.09 * Math.sin(j * 2.3)), -R * 0.1 + Math.sin(u) * R * q * (0.92 + 0.09 * Math.sin(j * 3.1 + q * 4))]; });
    l.sheet(ring(1), { paint: (_x, y) => mix3(HOT, MID, clamp(0.45 + y / R, 0, 1)), shade: null, step: 0.05, depth: 0.1, line: 0 }); ink(l, ring(1), R * 0.1, { paint: '#1E1626', step: 0.05 }); ink(l, ring(0.7), R * 0.055, { paint: '#3A2A3C', step: 0.05 });
    l.sheet(ring(0.4), { paint: '#140D1C', mat: Mat.ink, shade: null, step: 0.04, depth: 0.1, line: 0 }); ink(l, [[-R * 0.95, -R * 0.55], [-R * 0.5, -R * 0.95], [R * 0.1, -R * 1.02]], R * 0.06, { open: true, paint: '#F0CFA0' });
  } });
  return { parts: out, free: 0.24 };
}
export type Bane = { at: (s: number) => [number, number, number]; len: number };
/** A path through these points, measured along itself; at both ends it goes straight on. A third number is anything that changes along with it. */
export function bane(pts: readonly (readonly [number, number, number?])[]): Bane {
  const p: [number, number, number][] = [], sum = [0];
  for (let i = 0; i + 1 < pts.length; i++) { const a = pts[Math.max(0, i - 1)]!, b = pts[i]!, c = pts[i + 1]!, d = pts[Math.min(pts.length - 1, i + 2)]!; for (let k = i ? 1 : 0; k <= 8; k++) { const t = k / 8, f = (q: 0 | 1) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3); p.push([f(0), f(1), lerp(b[2] ?? 0, c[2] ?? 0, t)]); } }
  for (let i = 1; i < p.length; i++) sum.push(sum[i - 1]! + Math.hypot(p[i]![0] - p[i - 1]![0], p[i]![1] - p[i - 1]![1]));
  const len = sum[sum.length - 1]!;
  return { len, at: (s) => { let lo = 0, hi = p.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (sum[m]! <= s) lo = m; else hi = m; } const a = p[lo]!, b = p[hi]!, k = (s - sum[lo]!) / (sum[hi]! - sum[lo]! || 1); return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], clamp(k, 0, 1))]; } };
}
/** Lay a creeping root along a path. tail, head: how far along the path its two ends have come. show: which parts of the path are seen (the rest lies behind something). */
export function kryb(q: Puppet, path: (s: number) => readonly [number, number, ...number[]], tail: number, head: number, show?: (s: number) => boolean, knot = 0) {
  const n = q.def.parts.length >> 1, d = (head - tail) / n; q.x = q.y = 0; q.flip = 1;
  for (let i = 1; i <= n; i++) {
    const s = tail + (i - 1) * d, a = path(s), b = path(s + d), r = Math.atan2(b[1] - a[1], b[0] - a[0]), a_ = !show || show(s + d / 2) ? 1 : 0;
    for (const k of [`k${i}`, `k${i}_`]) { const j = q.joint(k); j.x = a[0]; j.y = a[1]; j.r = r; j.a = a_; }
  }
  if (knot) { const s = tail + knot * (head - tail), a = path(s - 0.15), b = path(s + 0.15), c = path(s), j = q.joint('knude'); j.x = c[0]; j.y = c[1]; j.r = Math.atan2(b[1] - a[1], b[0] - a[0]); j.a = !show || show(s) ? 1 : 0; }
}
/** The scratch it left on her boot: one pale line in the leather. Call after she has been posed. */
export const RIDSE: PuppetDef = { colour: true, free: 0.5, parts: [{ name: 'ridse', at: [0, 0], draw: (l) => { const p: Pt[] = [[0.17, -0.2], [0.06, 0.0], [-0.1, 0.14], [-0.17, 0.27]]; ink(l, p, 0.055, { open: true, paint: '#2A1A1C' }); ink(l, p, 0.03, { open: true, paint: '#F3D2A2' }); ink(l, [[0.0, -0.14], [-0.07, -0.05], [-0.14, 0.0]], 0.022, { open: true, paint: '#F3D2A2' }); } }] };
export function ridse(q: Puppet, sif: Puppet, a = 1) { const o = sif.point('stoevleF', 0.06, 0.66), u = sif.point('stoevleF', 0.06, 0.96); q.shown = a > 0.01; q.alpha = a; q.x = o.x; q.y = o.y; q.flip = sif.flip; q.r = Math.atan2(u.y - o.y, u.x - o.x) - Math.PI / 2; q.plane = 'plan'; q.order = 2; }
