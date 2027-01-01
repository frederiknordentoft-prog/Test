// The body as running ink. Every stroke breaks into beads on a thread; they find their way and lie down as strokes again.
import { clamp, easeInOut, lerp, smooth } from '../core/math';
import { rng } from '../core/rng';
import type { Drawing, Rig, Stroke, Tern } from '../core/types';
import { pathLength, strokeWidth } from '../ink/strokes';
import { isVoid } from '../sim/terrain';
import type { Ground } from './legs';
import { STRIDE } from './skeleton';

/** The most drops a body falls into, those that splash included. */
export const DROPS = 72;
const SPLASH = 8, BEADS = DROPS - SPLASH, WAY = 28, STAIN = 16;

/** One bead: the triangle of the skin it sits in, where on the sheet it was drawn, and its own ways. */
export type Bead = { a: number; b: number; c: number; u: number; v: number; sx: Tern; sy: Tern; pen: Tern; big: Tern; next: boolean; /** How far the stroke bends away from the straight line to the next bead, to its left on the sheet. */ arc: Tern; late: number; side: number };

export class Liquid {
  /** x, y, radius, thickness of the thread to the next one. */
  readonly drops = new Float32Array(4 * DROPS);
  /** How far each thread hangs away from the straight line, in the middle. */
  readonly bows = new Float32Array(2 * DROPS);
  /** The wet trail it left on the ground, same layout. */
  readonly stain = new Float32Array(4 * DROPS);
  /** 1 fresh .. 0 dry. */
  wet = 0;
  /** What there is to see of the drops: x0, y0, x1, y1. */
  readonly box = new Float32Array(4); readonly stainBox = new Float32Array(4);

  private beads: Bead[]; private from = new Float32Array(2 * BEADS); private fly = new Float32Array(5 * SPLASH);
  private way = new Float32Array(4 * WAY); private long = 1; private falling = false; private at = { x: 0, y: 0, /** Which way the free side of a wall is beside it, -1..1, 0 on the ground. */ face: 0 };
  private span: number;

  constructor(d: Drawing, rig: Rig) {
    this.beads = beads(d, rig); this.span = Math.max(1, rig.bounds.w, rig.bounds.h);
    const r = rng(d.strokes.length * 31 + 5);
    for (let i = 0; i < SPLASH; i++) this.fly.set([Math.floor(r() * this.beads.length), (r() - 0.5) * 9, -3 - 6 * r(), 0.05 + 0.1 * r() * r(), r()], 5 * i);
  }

  /** A fall: t 0..1 from the moment the paper is soaked until it stands at `to`. verts: the skin, where it falls at first and at home once it is gone. */
  fall(t: number, verts: Float32Array, hand: number, a: { x: Tern; y: Tern }, b: { x: Tern; y: Tern }, ground: Ground): void {
    const { beads, from, drops, at } = this;
    const early = t < 0.14, fresh = !this.falling;
    if (fresh) { this.falling = true; this.plan(a, b, ground, verts); }
    const sag = 26 * 0.75 * 0.75 * Math.max(0, t - 0.10) ** 2;
    this.there = smooth(0.03, 0.12, t) * (1 - smooth(0.965, 1, t));
    for (let i = 0; i < beads.length; i++) {
      const q = beads[i]!;
      // Somebody else fell: what comes home comes from the same place.
      if (fresh && !early) { from[2 * i] = a.x; from[2 * i + 1] = a.y; }
      if (early) { from[2 * i] = place(verts, q, 0); from[2 * i + 1] = place(verts, q, 1); }
      const u = clamp((t - 0.17 - 0.21 * q.late) / 0.50, 0, 1), home = smooth(0.62, 1, u), run = smooth(0, 0.42, u) * (1 - home), loose = smooth(0.10, 0.26, t) * (1 - smooth(0.74, 0.94, t));
      this.along(easeInOut(u));
      const x0 = from[2 * i]!, y0 = from[2 * i + 1]! + sag * (0.6 + 0.8 * q.side) * (1 - home), free = Math.abs(at.face), tx = at.x + 0.35 * (q.side - 0.5) * Math.sin(Math.PI * u) * (1 - free) + at.face * (q.big + 0.3 * q.side), ty = at.y - 0.55 * q.big * (1 - free);
      let x = lerp(x0, tx, smooth(0, 0.42, u)), y = lerp(y0, ty, smooth(0, 0.42, u));
      if (home > 0) { x = lerp(tx, place(verts, q, 0), home); y = lerp(ty, place(verts, q, 1), home) - 0.5 * Math.sin(Math.PI * home); }
      this.put(i, x, y, loose, run);
    }
    this.join(smooth(0.09, 0.34, t) * (1 - smooth(0.70, 0.90, t)), hand);
    this.splash(t);
    this.measure(drops, this.box);
    this.trail(smooth(0.30, 0.75, t));
  }

  /** On its way to the sheet, d 0..1, any order of values: every bead flies to where it was drawn. sheet: the middle of the paper in the world. */
  flee(d: number, verts: Float32Array, hand: number, sheet: { x: Tern; y: Tern }): void {
    const { beads, drops } = this, loose = smooth(0.08, 0.26, d) * (1 - smooth(0.80, 0.97, d));
    this.falling = false; this.there = smooth(0.02, 0.11, d) * (1 - smooth(0.95, 1, d));
    for (let i = 0; i < beads.length; i++) {
      const q = beads[i]!;
      const u = easeInOut(clamp((d - 0.10 - 0.24 * q.late) / 0.62, 0, 1)), bow = Math.sin(Math.PI * u);
      const x0 = place(verts, q, 0), y0 = place(verts, q, 1), x1 = sheet.x + q.sx - 8, y1 = sheet.y + q.sy - 6, far = Math.hypot(x1 - x0, y1 - y0);
      this.put(i, lerp(x0, x1, u) + 0.5 * (q.side - 0.5) * bow, lerp(y0, y1, u) - (0.06 + 0.10 * q.side) * far * bow, loose, bow);
    }
    this.join(smooth(0.06, 0.28, d) * (1 - smooth(0.80, 0.97, d)), hand);
    drops.fill(0, 4 * BEADS);
    this.measure(drops, this.box);
  }

  /** Nothing runs; what is on the ground dries. */
  rest(dt: number): void { this.falling = false; this.wet = Math.max(0, this.wet - dt / 2.2); }

  /** How much of the drops there is: they come out of the drawn lines and go back into them. */
  private there = 1;
  private put(i: number, x: Tern, y: Tern, loose: number, run: number): void {
    const { drops } = this, q = this.beads[i]!, o = 4 * i;
    drops[o] = x; drops[o + 1] = y; drops[o + 2] = this.there * lerp(q.pen, q.big, loose) * (1 - 0.18 * run * q.side); drops[o + 3] = 0;
  }
  /** thin 0: the threads are as thick as the pen. 1: hardly there, and torn where they get long. */
  private join(thin: number, hand: number): void {
    const { beads, drops, bows } = this;
    for (let i = 0; i < beads.length - 1; i++) {
      if (!beads[i]!.next) continue;
      const o = 4 * i, dx = drops[o + 4]! - drops[o]!, dy = drops[o + 5]! - drops[o + 1]!, far = Math.hypot(dx, dy), arc = far > 1e-3 ? ((1 - thin) * hand * beads[i]!.arc) / far : 0, w = this.there * lerp(beads[i]!.pen, 0.07, thin) * lerp(1, clamp(1.8 - 0.5 * far, 0, 1), thin);
      drops[o + 3] = w > 0.012 ? w : 0;
      // A slack thread hangs.
      bows[2 * i] = -dy * arc; bows[2 * i + 1] = dx * arc + thin * Math.min(0.5, 0.16 * Math.abs(dx));
    }
    for (let i = beads.length; i < BEADS; i++) drops[4 * i + 2] = 0;
  }
  private splash(t: number): void {
    const { fly, from, drops } = this, s = 0.75 * (t - 0.12);
    for (let i = 0; i < SPLASH; i++) {
      const o = 4 * (BEADS + i), p = 5 * i, k = 2 * fly[p]!, life = s > 0 ? 1 - smooth(0.25, 0.45, s) : 0;
      drops[o] = from[k]! + fly[p + 1]! * s; drops[o + 1] = from[k + 1]! + fly[p + 2]! * s + 20 * s * s; drops[o + 2] = fly[p + 3]! * life; drops[o + 3] = 0;
    }
  }

  /** From the hole to the nearest edge on the way home, up over it, and along the ground. Over the next hole it leaps: from stone to stone it is in the air. */
  private plan(a: { x: Tern; y: Tern }, b: { x: Tern; y: Tern }, ground: Ground, verts: Float32Array): void {
    const { way } = this, dir = Math.sign(b.x - a.x) || 1;
    let n = 0, len = 0, lip = a.x;
    // face: 1 beside a wall, which it keeps clear of, 0 on top of the ground.
    const add = (x: Tern, y: Tern, face: number) => { if (n) len += Math.hypot(x - way[4 * n - 4]!, y - way[4 * n - 3]!); way.set([x, y, len, -dir * face], 4 * n++); };
    if (isVoid(ground(a.x))) {
      let out = b.x;
      for (let x = a.x; (b.x - x) * dir > 0; x += 0.3 * dir) if (!isVoid(ground(x))) { out = x; break; } else lip = x;
      for (let k = 0; k < 10; k++) { const m = (lip + out) / 2; if (isVoid(ground(m))) lip = m; else out = m; }
      add(lip - 0.3 * dir, a.y + 0.6, 1); add(lip, a.y - 0.5, 1); add(lip, ground(out) + 0.12, 1);
      lip = out;
    } else add(a.x, a.y, 0);
    const left = WAY - n, step = (b.x - lip) / Math.max(1, left - 1), at = (k: number) => ground(lip + k * step);
    for (let k = 0; k < left; k++) {
      let y = at(k), q = k;
      if (isVoid(y)) { while (q < left - 1 && isVoid(at(q))) q++; y = Math.min(way[4 * n - 3]!, at(q)) - 0.12; }
      add(lip + k * step, y, 0);
    }
    this.long = Math.max(len, 1e-3);
    // Those nearest the way out go first.
    for (const q of this.beads) q.late = clamp(0.5 - (dir * (place(verts, q, 0) - a.x)) / this.span + 0.3 * (q.side - 0.5), 0, 1);
    this.soak(lip, dir, ground);
  }
  private along(k: number): void {
    const { way, at } = this, d = k * this.long;
    let i = 1;
    while (i < WAY - 1 && way[4 * i + 2]! < d) i++;
    const o = 4 * i, s = way[o - 2]!, u = clamp((d - s) / Math.max(1e-4, way[o + 2]! - s), 0, 1);
    at.x = lerp(way[o - 4]!, way[o]!, u); at.y = lerp(way[o - 3]!, way[o + 1]!, u); at.face = lerp(way[o - 1]!, way[o + 3]!, u);
  }

  /** Where the ink will have been: a ragged ribbon on the ground, and three runs down the face of the edge. */
  private soak(lip: Tern, dir: number, ground: Ground): void {
    const { stain } = this, r = rng(9 + Math.round(Math.abs(lip) * 7)), end = this.way[4 * WAY - 4]!, far = Math.min(Math.abs(end - lip), 6);
    stain.fill(0);
    // A thread runs from drop to drop, but not out over a hole: nothing lies there to hold the other end.
    const held = (x: number, step: number): boolean => { for (let k = 1; k <= 6; k++) if (isVoid(ground(x + (step * k) / 6))) return false; return true; };
    for (let i = 0; i < STAIN; i++) {
      const x = lip + dir * (0.05 + (far * i) / (STAIN - 1)), g = ground(x), w = 0.05 + 0.10 * r() * (1 - (0.6 * i) / STAIN);
      if (!isVoid(g)) stain.set([x, g + 0.04 + 0.05 * r(), w, i < STAIN - 1 && r() < 0.8 && held(x, (dir * far) / (STAIN - 1)) ? 0.035 : 0], 4 * i);
    }
    for (let i = 0; i < 3; i++) {
      const x = lip + dir * (0.18 + 0.42 * i + 0.2 * r()), g = ground(x), o = 4 * (STAIN + 2 * i), h = 0.35 + 1.0 * r();
      if (!isVoid(g)) { stain.set([x, g + 0.06, 0.05, 0.035], o); stain.set([x + 0.03, g + h, 0.055 + 0.03 * r(), 0], o + 4); }
    }
  }
  private trail(k: number): void { this.wet = Math.max(this.wet, k); this.measure(this.stain, this.stainBox); }

  private measure(d: Float32Array, box: Float32Array): void {
    box[0] = box[1] = Infinity; box[2] = box[3] = -Infinity;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i + 2]! + 0.1;
      if (d[i + 2]! <= 0) continue;
      box[0] = Math.min(box[0]!, d[i]! - r); box[1] = Math.min(box[1]!, d[i + 1]! - r); box[2] = Math.max(box[2]!, d[i]! + r); box[3] = Math.max(box[3]!, d[i + 1]! + r);
    }
  }
}

export const place = (v: Float32Array, q: Bead, k: 0 | 1): number => v[q.a * STRIDE + k]! * (1 - q.u - q.v) + v[q.b * STRIDE + k]! * q.u + v[q.c * STRIDE + k]! * q.v;

/** Beads evenly along everything that was drawn, each with the share of the ink around it: some small, some fat. */
export function beads(d: Drawing, rig: Rig, most = BEADS): Bead[] {
  const pens = d.strokes.filter((s) => s.tool === 'pen'), drawn = pens.length ? pens : d.strokes, longest = Math.max(...drawn.map((s) => pathLength(s.pts))), strokes = drawn.filter((s) => pathLength(s.pts) > 0.04 * longest), out: Bead[] = [], r = rng(d.strokes.length * 131 + 17);
  const all = strokes.reduce((s, q) => s + pathLength(q.pts), 0), step = Math.max(0.22, all / (most - Math.min(strokes.length, most / 2)));
  const pick = Math.max(1, strokes.length / (most * 0.75));
  for (let k = 0; k < strokes.length && out.length < most; k += pick) {
    const s = strokes[Math.floor(k)]!, len = pathLength(s.pts), n = Math.min(most - out.length, Math.max(1, Math.round(len / step)));
    let i = 1, gone = 0;
    for (let b = 0; b < n; b++) {
      const want = n === 1 ? len / 2 : (len * b) / (n - 1);
      for (; i < s.pts.length - 1; i++) { const l = Math.hypot(s.pts[i]!.x - s.pts[i - 1]!.x, s.pts[i]!.y - s.pts[i - 1]!.y); if (gone + l >= want) break; gone += l; }
      const p = s.pts[Math.max(0, i - 1)]!, q = s.pts[Math.min(i, s.pts.length - 1)]!, l = Math.hypot(q.x - p.x, q.y - p.y), u = l > 1e-6 ? clamp((want - gone) / l, 0, 1) : 0, x = lerp(p.x, q.x, u), y = lerp(p.y, q.y, u);
      const pen = s.tool === 'pen' ? strokeWidth('pen', lerp(p.p, q.p, u)) / 2 : 0.2, size = r();
      out.push({ ...seat(rig, x, y), sx: x, sy: y, pen, big: clamp(Math.sqrt((2 * pen * Math.min(step, 1.2)) / Math.PI), 0.09, 0.5) * lerp(0.4, 1.75, size ** 3), next: b < n - 1, arc: 0, late: r(), side: r() });
    }
  }
  for (let i = 0; i < out.length - 1; i++) if (out[i]!.next) out[i]!.arc = bend(strokes, out[i]!, out[i + 1]!);
  return out;
}
/** The point of a stroke that is furthest from the straight line between two of its beads. */
function bend(strokes: readonly Stroke[], a: Bead, b: Bead): Tern {
  const dx = b.sx - a.sx, dy = b.sy - a.sy, l = Math.hypot(dx, dy) || 1;
  let best = 0, near = Infinity;
  for (const s of strokes) for (const p of s.pts) {
    const u = ((p.x - a.sx) * dx + (p.y - a.sy) * dy) / (l * l), off = ((p.y - a.sy) * dx - (p.x - a.sx) * dy) / l;
    // Of all strokes that pass here it is the nearest one.
    if (Math.abs(u - 0.5) < 0.2 && Math.abs(off) < 0.35 * l && Math.abs(off) + Math.abs(u - 0.5) * 0.2 < near) { near = Math.abs(off) + Math.abs(u - 0.5) * 0.2; best = off; }
  }
  return best;
}
/** The triangle under a point of the sheet, or the nearest corner. */
function seat(rig: Rig, x: Tern, y: Tern): Pick<Bead, 'a' | 'b' | 'c' | 'u' | 'v'> {
  const { pos, idx } = rig.mesh;
  let best = 0, near = Infinity;
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t]!, b = idx[t + 1]!, c = idx[t + 2]!, ax = pos[2 * a]!, ay = pos[2 * a + 1]!, bx = pos[2 * b]! - ax, by = pos[2 * b + 1]! - ay, cx = pos[2 * c]! - ax, cy = pos[2 * c + 1]! - ay, area = bx * cy - by * cx;
    if (area === 0) continue;
    const u = ((x - ax) * cy - (y - ay) * cx) / area, v = (bx * (y - ay) - by * (x - ax)) / area;
    if (u >= 0 && v >= 0 && u + v <= 1) return { a, b, c, u, v };
    const l = Math.hypot(x - ax, y - ay);
    if (l < near) { near = l; best = a; }
  }
  return { a: best, b: best, c: best, u: 0, v: 0 };
}
