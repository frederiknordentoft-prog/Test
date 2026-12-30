// Pointer samples -> Stroke. Pure: no DOM, no GL. All positions in sheet tern, y down.
import { clamp, lerp, smooth } from '../core/math';
import type { InkId, PigmentId, Point, Stroke } from '../core/types';

export type StrokeStyle = Pick<Stroke, 'tool' | 'ink' | 'pigment'>;

/** Full line width in tern. The rig uses the same formula for the silhouette. */
export const penWidth = (p: number) => 0.12 + 0.38 * p;
export const washWidth = (p: number) => 1.1 + 0.4 * p;
export const strokeWidth = (tool: Stroke['tool'], p: number) => (tool === 'pen' ? penWidth(p) : washWidth(p));

export const penStyle = (ink: InkId): StrokeStyle => ({ tool: 'pen', ink, pigment: null });
export const washStyle = (pigment: PigmentId): StrokeStyle => ({ tool: 'wash', ink: 'ink', pigment });

// 1-euro filter: the cutoff rises with speed, so slow lines are calm and fast lines do not lag.
const MIN_CUTOFF = 3.2, BETA = 1.1, SPEED_CUTOFF = 9;
const alpha = (hz: number, dt: number) => 1 - Math.exp(-6.2831853 * hz * dt);
/** Below this total travel (tern) the stroke is a dot. */
const DOT = 0.09;

export class StrokeBuilder {
  private kept: Point[] = [];
  private out: Point[] = [];
  /** What points() shows of a finger line, reused from call to call. */
  private shaped: Point[] = [];
  private tip: Point = { x: 0, y: 0, p: 0, t: 0 };
  private ahead: Point = { x: 0, y: 0, p: 0, t: 0 };
  private rawX = 0; private rawY = 0; private vx = 0; private vy = 0;
  private t0 = 0; private travel = 0; private pMax = 0; private pen = false;
  private readonly spacing: number;

  constructor(readonly style: StrokeStyle) { this.spacing = style.tool === 'pen' ? 0.13 : 0.24; }

  get started() { return this.kept.length > 0; }
  /** Filtered speed in tern/s and current pressure: what the pen sound needs. */
  get speed() { return Math.hypot(this.vx, this.vy); }
  get pressure() { return this.tip.p; }
  /** Timestamp of the newest sample, on the clock given to add(). */
  get lastAt() { return this.t0 + this.tip.t; }
  /** ms since the first sample, on the same clock. */
  elapsed(now: number) { return now - this.t0; }

  add(x: number, y: number, pressure: number, tMs: number, isPen: boolean, tilt = 0) {
    const tip = this.tip;
    if (!this.kept.length) {
      this.t0 = tMs; this.pen = isPen;
      this.rawX = tip.x = x; this.rawY = tip.y = y;
      tip.p = isPen ? penPressure(pressure, tilt) : this.style.tool === 'pen' ? 0.32 : 0.5;
      this.pMax = tip.p;
      this.kept.push({ ...tip });
      return;
    }
    const t = Math.max(tip.t, tMs - this.t0);
    // Coalesced samples can share a timestamp; a floor keeps the speed estimate sane.
    const dt = Math.max(1.5, t - tip.t) / 1000;
    const dx = x - this.rawX, dy = y - this.rawY;
    const av = alpha(SPEED_CUTOFF, dt);
    this.vx = lerp(this.vx, dx / dt, av); this.vy = lerp(this.vy, dy / dt, av);
    this.travel += Math.hypot(dx, dy);
    this.rawX = x; this.rawY = y;
    const v = this.speed;
    const a = alpha(MIN_CUTOFF + BETA * v, dt);
    tip.x = lerp(tip.x, x, a); tip.y = lerp(tip.y, y, a); tip.t = t;
    tip.p = isPen ? lerp(tip.p, penPressure(pressure, tilt), alpha(7, dt)) : lerp(tip.p, this.style.tool === 'pen' ? fingerPressure(v) : brushPressure(v), alpha(3.5, dt));
    this.pMax = Math.max(this.pMax, tip.p);
    if (this.shouldKeep()) this.kept.push({ ...tip });
  }

  private shouldKeep() {
    const n = this.kept.length, a = this.kept[n - 1]!, tip = this.tip;
    const ex = tip.x - a.x, ey = tip.y - a.y, d = Math.hypot(ex, ey);
    if (d >= this.spacing) return true;
    if (n < 2 || d < this.spacing * 0.4) return false;
    const b = this.kept[n - 2]!, fx = a.x - b.x, fy = a.y - b.y;
    return ex * fx + ey * fy < 0.92 * d * Math.hypot(fx, fy);
  }

  /** What to show right now. predictMs only moves the displayed tip; it never reaches finish(). Reuses one array. */
  points(predictMs = 0): readonly Point[] {
    const { kept, out, tip, ahead } = this;
    out.length = 0;
    for (const p of kept) out.push(p);
    if (!kept.length) return out;
    if (Math.hypot(tip.x - out[out.length - 1]!.x, tip.y - out[out.length - 1]!.y) > 0.015) out.push(tip);
    const reach = smooth(1, 6, this.speed) * predictMs / 1000;
    ahead.x = this.rawX + this.vx * reach; ahead.y = this.rawY + this.vy * reach; ahead.p = tip.p; ahead.t = tip.t + 1;
    if (this.travel > DOT && Math.hypot(ahead.x - tip.x, ahead.y - tip.y) > 0.03) out.push(ahead);
    if (out.length === 1) out[0] = { ...kept[0]!, p: this.dotPressure() };
    else if (!this.pen && this.style.tool === 'pen') this.shape(out);
    return out;
  }

  /** A finger cannot press lightly. So the line does it: short strokes are thin and both ends run out in a point. */
  private shape(out: Point[]) {
    const { shaped } = this, L = pathLength(out), k = lerp(1, 0.22, 1 - smooth(0.7, 2.1, L)), end = Math.min(0.55, 0.4 * L);
    // A tap that slips a little is still an eye.
    const slip = 1 - smooth(0.2, 0.5, L), dot = this.dotPressure();
    let s = 0;
    for (let i = 0; i < out.length; i++) {
      const p = out[i]!, q = (shaped[i] ??= { x: 0, y: 0, p: 0, t: 0 });
      if (i) s += Math.hypot(p.x - shaped[i - 1]!.x, p.y - shaped[i - 1]!.y);
      q.x = p.x; q.y = p.y; q.t = p.t; q.p = lerp(p.p * k * lerp(0.2, 1, smooth(0, end, Math.min(s, L - s))), dot, slip);
      out[i] = q;
    }
  }

  finish(): Stroke {
    const pts = this.travel < DOT ? [{ ...this.kept[0]!, p: this.dotPressure(), t: 0 }] : this.points().slice();
    return { ...this.style, pts: pts.map(tidy) };
  }

  /** A resting tip leaves a bigger dot. */
  private dotPressure() { return this.pen ? Math.max(0.2, this.pMax) : 0.35 + 0.6 * smooth(40, 700, this.tip.t); }
}

const penPressure = (raw: number, tilt: number) => clamp(raw ** 0.75 + 0.3 * smooth(0.45, 0.85, tilt), 0.02, 1);
/** Slow = thick, fast = thin. The line stays under 0.3 tern, or a face drawn with a finger closes up. */
const fingerPressure = (v: number) => 0.05 + 0.4 / (1 + (v / 8) ** 1.5);
const brushPressure = (v: number) => 0.06 + 0.8 / (1 + (v / 7) ** 1.5);
const round3 = (v: number) => Math.round(v * 1000) / 1000;
const tidy = (p: Point): Point => ({ x: round3(p.x), y: round3(p.y), p: round3(p.p), t: Math.round(p.t) });

/** Pieces shorter than this are eraser crumbs. */
const CRUMB = 0.28;

/** Rub out a disc. Returns null when nothing was hit; untouched strokes keep their identity. */
export function eraseAt(strokes: readonly Stroke[], x: number, y: number, r: number): Stroke[] | null {
  let hit = false;
  const out: Stroke[] = [];
  for (const s of strokes) {
    const parts = cut(s, x, y, s.tool === 'pen' ? r + 0.06 : r);
    if (!parts) { out.push(s); continue; }
    hit = true;
    out.push(...parts);
  }
  return hit ? out : null;
}

function cut(s: Stroke, x: number, y: number, r: number): Stroke[] | null {
  const { pts } = s;
  if (pts.length === 1) return Math.hypot(pts[0]!.x - x, pts[0]!.y - y) < r ? [] : null;
  const runs: Point[][] = [];
  let run: Point[] = [], hit = false;
  const flush = () => { if (run.length > 1 && pathLength(run) >= CRUMB) runs.push(run); run = []; };
  if (Math.hypot(pts[0]!.x - x, pts[0]!.y - y) >= r) run.push(pts[0]!);
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!, b = pts[i]!;
    const dx = b.x - a.x, dy = b.y - a.y, fx = a.x - x, fy = a.y - y;
    const A = dx * dx + dy * dy || 1e-9, B = fx * dx + fy * dy, D = B * B - A * (fx * fx + fy * fy - r * r);
    if (D > 0) {
      const q = Math.sqrt(D), t0 = (-B - q) / A, t1 = (-B + q) / A;
      if (t0 < 1 && t1 > 0) {
        hit = true;
        if (t0 > 0) run.push(mix(a, b, t0));
        flush();
        if (t1 < 1) run.push(mix(a, b, t1));
      }
    }
    if (Math.hypot(b.x - x, b.y - y) >= r) run.push(b);
  }
  if (!hit) return null;
  flush();
  return runs.map((p) => ({ ...s, pts: p.map((q) => tidy({ ...q, t: q.t - p[0]!.t })) }));
}

const mix = (a: Point, b: Point, t: number): Point => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), p: lerp(a.p, b.p, t), t: lerp(a.t, b.t, t) });
export function pathLength(pts: readonly Point[]) {
  let l = 0;
  for (let i = 1; i < pts.length; i++) l += Math.hypot(pts[i]!.x - pts[i - 1]!.x, pts[i]!.y - pts[i - 1]!.y);
  return l;
}
