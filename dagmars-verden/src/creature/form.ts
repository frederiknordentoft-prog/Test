// What the drawing is made of, read once on the CPU: its volume, its colour, its eyes and which part lies in front.
import { clamp, lerp } from '../core/math';
import { INK_COLOR, PAPER, PIGMENT_COLOR, type RGB } from '../core/palette';
import type { Drawing, InkId, Rig, Stroke, Tern } from '../core/types';
import { pathLength, strokeWidth } from '../ink/strokes';
import { FORM_LOW, FORM_SPAN } from './glsl';

export const mixColor = (a: RGB, b: RGB, t: number): RGB => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/** Three-tap blur in both directions, `passes` times. */
function blur(a: Float32Array, w: number, h: number, passes: number): Float32Array {
  let cur = a.slice(), next = new Float32Array(a.length);
  for (let p = 0; p < 2 * passes; p++) {
    const step = p % 2 ? w : 1;
    for (let i = 0; i < cur.length; i++) {
      const x = i % w, y = (i - x) / w, lo = (step === 1 ? x > 0 : y > 0) ? i - step : i, hi = (step === 1 ? x < w - 1 : y < h - 1) ? i + step : i;
      next[i] = 0.25 * cur[lo]! + 0.5 * cur[i]! + 0.25 * cur[hi]!;
    }
    [cur, next] = [next, cur];
  }
  return cur;
}

/** Made in the worker together with the rig, where there is one: it takes as long as half a picture. */
export const forms = new WeakMap<Rig, Uint8Array>();
/** RGBA over the whole sheet: signed distance | outward slope x, y | depth inside. */
export function formTexels(rig: Rig): Uint8Array {
  const { w, h, data } = rig.sdf, px = w / 16, cap = clamp(0.85 * rig.torso.r, 0.3, 1.3), out = new Uint8Array(4 * w * h);
  const sd = blur(data.map((v) => clamp(v, -0.5, 1.5)), w, h, 2);
  const dome = blur(sd.map((v) => { const t = Math.min(v / cap, 1); return t > 0 ? t * (2 - t) : 2 * t; }), w, h, 4);
  for (let i = 0; i < w * h; i++) {
    const x = i % w, y = (i - x) / w, k = (0.25 * cap * px) * 0.5 * 127;
    const gx = dome[x > 0 ? i - 1 : i]! - dome[x < w - 1 ? i + 1 : i]!, gy = dome[y > 0 ? i - w : i]! - dome[y < h - 1 ? i + w : i]!;
    out[4 * i] = clamp(((sd[i]! + FORM_LOW) / FORM_SPAN) * 255, 0, 255);
    out[4 * i + 1] = clamp(127.5 + gx * 2 * k, 0, 255); out[4 * i + 2] = clamp(127.5 + gy * 2 * k, 0, 255);
    out[4 * i + 3] = clamp(dome[i]! * 255, 0, 255);
  }
  return out;
}

/** Paper tinted 12 % towards what the drawing mostly is. */
export function fillColor(d: Drawing): RGB {
  const sums = new Map<RGB, number>();
  for (const s of d.strokes) {
    const c = s.pigment ? PIGMENT_COLOR[s.pigment] : INK_COLOR[s.ink], w = s.tool === 'wash' ? 1.6 : 0.4;
    sums.set(c, (sums.get(c) ?? 0) + w * (0.2 + pathLength(s.pts)) * strokeWidth(s.tool, 0.5));
  }
  let best: RGB = INK_COLOR.ink, most = 0;
  for (const [c, v] of sums) if (v > most) { most = v; best = c; }
  // White chalk on white paper would be invisible: it is given the blue-grey sheet that chalk is made for.
  if (best === INK_COLOR.feather) return mixColor(PAPER, [0.42, 0.54, 0.66], 0.5);
  // Plain ink only greys the paper: a little is enough to set it off, and it stays warm.
  return mixColor(PAPER, best, best === INK_COLOR.ink ? 0.065 : 0.12);
}

export function inkShare(d: Drawing): Record<InkId, number> {
  const share: Record<InkId, number> = { ink: 0, feather: 0, graphite: 0, amber: 0, glow: 0 };
  let sum = 0;
  for (const s of d.strokes) if (s.tool === 'pen') { const l = 0.2 + pathLength(s.pts); share[s.ink] += l; sum += l; }
  if (sum) for (const k of Object.keys(share) as InkId[]) share[k] /= sum;
  return share;
}

/** The dark part of a drawn eye. ring: it sits inside an outline that stays where it is. */
export type Eye = { x: Tern; y: Tern; r: Tern; px: Tern; py: Tern; pr: Tern; ring: boolean; /** Half width and height of what the lid covers, and how square: 2 = an ellipse. */ w: Tern; h: Tern; square: number };

export function readEyes(rig: Rig, d: Drawing): Eye[] {
  const pens = d.strokes.filter((s) => s.tool === 'pen').map(measure);
  return rig.eyes.map((e) => {
    const mine = pens.filter((m) => Math.hypot(m.x - e.x, m.y - e.y) < 0.9 * e.r + 0.05 && m.r < 1.35 * e.r + 0.05), outer = Math.max(e.r, ...mine.map((m) => m.r));
    const rim = mine.filter((m) => m.r > 0.7 * outer).sort((a, b) => b.r - a.r)[0], form = rim ? { w: rim.w, h: rim.h, square: rim.square } : { w: outer, h: outer, square: 2 };
    const inner = mine.filter((m) => m.r < 0.66 * outer).sort((a, b) => b.r - a.r)[0];
    // An empty ring (a window, say) keeps its frame: only the lid moves, inside it.
    if (!inner && e.r > 0.33 && mine.some((m) => m.r > 0.7 * e.r)) return { x: e.x, y: e.y, r: outer, px: e.x, py: e.y, pr: 0.01, ring: true, ...form };
    return inner ? { x: e.x, y: e.y, r: outer, px: inner.x, py: inner.y, pr: inner.r, ring: true, ...form } : { x: e.x, y: e.y, r: e.r, px: e.x, py: e.y, pr: e.r, ring: false, w: e.r, h: e.r, square: 2 };
  });
}
function measure(s: Stroke): { x: Tern; y: Tern; r: Tern; w: Tern; h: Tern; square: number } {
  let x0 = 99, y0 = 99, x1 = -99, y1 = -99, p = 0;
  for (const q of s.pts) { x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); p = Math.max(p, q.p); }
  const pen = strokeWidth(s.tool, p) / 2, x = (x0 + x1) / 2, y = (y0 + y1) / 2, w = Math.max(1e-3, (x1 - x0) / 2), h = Math.max(1e-3, (y1 - y0) / 2), far = [0, 0, 0, 0];
  // How far it reaches into the four corners of its box: 1 for an ellipse, 1.41 for a square, also a crooked one.
  for (const q of s.pts) { const u = (q.x - x) / w, v = (q.y - y) / h, k = (u > 0 ? 1 : 0) + (v > 0 ? 2 : 0); far[k] = Math.max(far[k]!, Math.hypot(u, v)); }
  const corner = clamp((far[0]! + far[1]! + far[2]! + far[3]!) / 4, 1, 1.35);
  return { x, y, r: Math.max(w, h) + pen, w: Math.max(0.03, w - 0.5 * pen), h: Math.max(0.03, h - 0.5 * pen), square: corner < 1.1 ? 2 : Math.LN2 / Math.log(Math.SQRT2 / corner) };
}

/** The same triangles, from the far side of the body to the near one. */
export function paintOrder(rig: Rig): Uint16Array {
  const rank = new Float32Array(rig.bones.length).fill(5), { idx, boneIdx } = rig.mesh;
  const legs = rig.limbs.filter((l) => l.kind === 'leg').sort((a, b) => a.tip.x - b.tip.x), wings = rig.limbs.filter((l) => l.kind === 'wing');
  const both = new Set(wings.map((w) => Math.sign(w.tip.x - w.root.x))).size > 1;
  for (const l of rig.limbs) {
    const far = l.kind === 'leg' ? legs.indexOf(l) % 2 === 0 && legs.length > 1 : l.kind === 'wing' && l.confidence >= 0.5 && (both || wings.indexOf(l) < wings.length - 1);
    const at = { tail: 0, wing: far ? 1 : 10, leg: far ? 2 : 6, arm: 7, horn: 8, head: 9 }[l.kind];
    // Within a group every limb keeps its own place, or two that cross would cut each other to shreds.
    for (const b of l.bones) rank[b] = at + (0.6 * rig.limbs.indexOf(l)) / rig.limbs.length;
  }
  const n = idx.length / 3, key = new Float32Array(n), order = Array.from({ length: n }, (_, t) => t), out = new Uint16Array(3 * n);
  for (let t = 0; t < n; t++) for (let q = 0; q < 3; q++) key[t]! += rank[boneIdx[4 * idx[3 * t + q]!]!]!;
  order.sort((a, b) => key[a]! - key[b]! || a - b);
  order.forEach((t, i) => { for (let q = 0; q < 3; q++) out[3 * i + q] = idx[3 * t + q]!; });
  return out;
}

/** Triangles that may show something of an eye with this reach. */
export function around(rig: Rig, order: Uint16Array, x: Tern, y: Tern, r: Tern): Uint16Array {
  const { pos } = rig.mesh, out: number[] = [];
  for (let t = 0; t < order.length; t += 3) {
    const a = order[t]!, b = order[t + 1]!, c = order[t + 2]!, xs = [pos[2 * a]!, pos[2 * b]!, pos[2 * c]!], ys = [pos[2 * a + 1]!, pos[2 * b + 1]!, pos[2 * c + 1]!];
    if (Math.max(...xs) > x - r && Math.min(...xs) < x + r && Math.max(...ys) > y - r && Math.min(...ys) < y + r) out.push(a, b, c);
  }
  return Uint16Array.from(out);
}
