// On a steep face everything is worked out as if the creature walked on level ground, in a frame that is tipped with the face:
// u runs along it, v points into it. The frame follows the chord between the feet, so it turns gently at the foot and over the top.
// A snake has no chord: for it the frame itself is bent, so that u follows the ground round its corners. That line is kept as the turn
// of each piece of it: going from one shape to another it swings like a chain, and can neither tear nor fold.
import { clamp, damp, lerp } from '../core/math';
import type { Tern } from '../core/types';
import { isVoid } from '../sim/terrain';
import type { Ground } from './legs';

const N = 64, STEP = 0.25, SOME = 40;
/** Steeper than this and it climbs, dy/dx. */
const STEEP = 1.6;
/** What a snake's line is taken from: nothing, the ground under it raised to where it floats, the ground, or the face it clings to. */
export type Bed = 0 | 1 | 2 | 3;

export class Face {
  /** 0 upright in the world .. 1 lying along the face. */
  k = 0;
  /** Angle of the frame, radians on screen, and its cosine and sine. */
  angle = 0; c = 1; s = 0;
  /** How far the body is held off the ground right under it: in a corner the feet are higher than the middle. */
  lift = 0;
  /** What the frame has turned by since the last picture. */
  dc = 1; ds = 0;
  private heights = new Float32Array(N); private u0 = 0; private du = 1;
  /** Points along the ground on both sides of the body, world. */
  private px = new Float32Array(2 * SOME + 1); private py = new Float32Array(2 * SOME + 1); private from = SOME; private to = SOME;

  /** The ground with its corners rounded off, in the same steps, and where on it the middle of the body is. */
  private cx = new Float32Array(2 * SOME + 1); private cy = new Float32Array(2 * SOME + 1); private mid = SOME;
  /** The line a snake lies along, in even steps from its middle: how each piece is turned, where they start, seen from the body, and which way it runs there. */
  private ang = new Float32Array(2 * SOME); private lx = new Float32Array(2 * SOME + 1); private ly = new Float32Array(2 * SOME + 1); private tx = new Float32Array(2 * SOME + 1); private ty = new Float32Array(2 * SOME + 1); private rooms = new Float32Array(2 * SOME + 1);
  /** What is left of the shape it had when its bed changed. */
  private off = new Float32Array(2 * SOME); private offX = 0; private offY = 0; private bed: Bed = 0; private level = Infinity;

  get on(): boolean { return this.k > 0; }
  /** Where the climb began: the frame turns about it, and heights stay heights of the world. */
  x0 = 0; y0 = 0;
  u(x: Tern, y: Tern): Tern { return this.x0 + (x - this.x0) * this.c + (y - this.y0) * this.s; }
  v(x: Tern, y: Tern): Tern { return this.y0 + (y - this.y0) * this.c - (x - this.x0) * this.s; }
  worldX(u: Tern, v: Tern): Tern { return this.x0 + (u - this.x0) * this.c - (v - this.y0) * this.s; }
  worldY(u: Tern, v: Tern): Tern { return this.y0 + (u - this.x0) * this.s + (v - this.y0) * this.c; }

  /** half: from the middle of the body to its outer feet, back: to what comes last. climbs: it could, if there is something to climb. */
  read(ground: Ground, x: Tern, y: Tern, half: Tern, back: Tern, reach: Tern, climbs: boolean, dt: number): void {
    const was = this.angle;
    if (this.k === 0) { this.x0 = x; this.y0 = y; }
    let turn = 0, lift = 0, want = 0;
    if (climbs || this.k > 0) {
      const { px, py } = this, g = ground(x);
      px[SOME] = x; py[SOME] = isVoid(g) ? y : g; this.level = Infinity;
      const n = Math.min(SOME, Math.ceil(reach / STEP));
      this.from = this.walk(ground, -1, n); this.to = this.walk(ground, 1, n);
      const m = Math.max(1, Math.min(n, Math.round(half / STEP))), a = Math.max(this.from, SOME - Math.max(m, Math.min(n, Math.round(back / STEP)))), b = Math.min(this.to, SOME + m);
      let steep = 0;
      for (let i = a; i < b; i++) if (Math.abs(py[i + 1]! - py[i]!) > STEEP * (px[i + 1]! - px[i]!)) steep++;
      if (climbs && steep) want = 1;
      const dx = px[b]! - px[a]!, dy = py[b]! - py[a]!, l = Math.hypot(dx, dy) || 1;
      turn = Math.atan2(dy, dx);
      // The middle of the chord, seen from the ground under the body: above it in a corner, inside the rock on an edge.
      lift = Math.max(0, ((px[a]! - px[SOME]!) * dy - (py[a]! - py[SOME]!) * dx) / l);
    }
    this.k = damp(this.k, want, 13, dt);
    if (this.k < 0.004 && !want) this.k = 0;
    this.angle = this.k * turn; this.lift = this.k * lift;
    this.c = Math.cos(this.angle); this.s = Math.sin(this.angle); this.dc = Math.cos(this.angle - was); this.ds = Math.sin(this.angle - was);
    if (this.k > 0) this.flatten(this.u(x, y), reach);
  }

  /** The bent frame of a snake whose middle is at x, y. sx, sy: a point of the ground near it; back: how much further along the ground it still has to go to be there. cut: it was not here before. */
  follow(ground: Ground, x: Tern, y: Tern, sx: Tern, sy: Tern, back: Tern, facing: number, span: Tern, thick: Tern, bed: Bed, cut: boolean, dt: number): void {
    const { px, py, cx, cy, ang, off, lx, ly, tx, ty, rooms } = this, last = 2 * SOME, half = 0.5 * span + 1, start = this.k === 0;
    let want = 0, x0 = 0, y0 = 0;
    if (bed) {
      const w = Math.round(clamp(Math.max(0.15 * span, 1.5 * thick), 0.5, 2.25) / STEP), n = Math.min(SOME, Math.ceil((half + 1 + Math.abs(back)) / STEP) + w);
      this.level = bed === 1 ? y : Infinity; px[SOME] = sx; py[SOME] = Math.min(sy, this.level);
      this.from = this.walk(ground, -1, n); this.to = this.walk(ground, 1, n);
      this.mid = SOME - back / STEP;
      // Heaving itself over an edge it is still as high up the wall as its middle is.
      if (bed === 2 && Math.abs(sy - y) > STEP) for (let i = SOME, up = Math.sign(sy - y); i > this.from && i < this.to; i -= facing) if ((py[i - facing]! - y) * up <= 0) { this.mid = i; break; }
      const m = half / STEP;
      for (let i = Math.max(this.from, Math.floor(this.mid - m)); i < Math.min(this.to, this.mid + m); i++) if (Math.abs(py[i + 1]! - py[i]!) > STEEP * (px[i + 1]! - px[i]!)) want = 1;
      if (want || !start) this.round(w); else return;
      x0 = this.at(cx, this.mid) - x; y0 = this.at(cy, this.mid) - y;
    }
    // Another bed: what it differs by is let go of little by little.
    const fresh = start || bed !== this.bed, keep = start && cut ? 0 : Math.exp(-(bed < 2 ? 9 : 14) * dt);
    if (fresh) { this.offX = (start ? 0 : lx[SOME]!) - x0; this.offY = (start ? 0 : ly[SOME]!) - y0; this.bed = bed; }
    this.offX *= keep; this.offY *= keep; lx[SOME] = x0 + this.offX; ly[SOME] = y0 + this.offY;
    // Out from the middle both ways, one even step along the line at a time.
    for (let side = 1; side >= -1; side -= 2) for (let n = 0, q = this.mid, ax = x0 + x, ay = y0 + y, j = SOME; n < SOME; n++, j += side) {
      const i = side > 0 ? j : j - 1;
      let a = 0;
      if (bed) { q = this.along(q, side); const bx = this.at(cx, q), by = this.at(cy, q); a = Math.atan2(side * (by - ay), side * (bx - ax)); ax = bx; ay = by; }
      if (fresh) off[i] = (start ? 0 : ang[i]!) - a;
      ang[i] = a + (off[i]! *= keep);
      lx[j + side] = lx[j]! + side * STEP * Math.cos(ang[i]!); ly[j + side] = ly[j]! + side * STEP * Math.sin(ang[i]!);
    }
    // What stands on the line leans over gradually, also where the line itself turns sharply: or a high back would be drawn out over an edge like a fan.
    const A = (i: number) => ang[clamp(i, 0, last - 1)]!;
    const lean = Math.round(clamp(1.8 * thick, 1.25, 2.5) / STEP);
    let sum = 0;
    for (let i = -lean; i < lean; i++) sum += A(i);
    for (let j = 0; j <= last; j++) {
      const t = sum / (2 * lean); tx[j] = Math.cos(t); ty[j] = Math.sin(t);
      rooms[j] = (0.35 * STEP) / Math.max(0.01, (A(j - lean) - A(j + lean)) / (2 * lean)); sum += A(j + lean) - A(j - lean);
    }
    for (let i = 1; i <= last; i++) { rooms[i] = Math.min(rooms[i]!, rooms[i - 1]! + 0.2 * STEP); rooms[last - i] = Math.min(rooms[last - i]!, rooms[last - i + 1]! + 0.2 * STEP); }
    this.k = damp(this.k, want, 13, dt); this.lift = this.ds = 0; this.dc = 1;
    if (this.k < 0.004 && !want) this.k = 0;
    this.c = tx[SOME]!; this.s = ty[SOME]!; this.angle = Math.atan2(this.s, this.c);
  }
  /** Evens the corners out over w steps to each side. A hollow is cut short, but an edge is never cut off: there the body is held out from it. */
  private round(w: number): void {
    const { px, py, cx, cy, from, to } = this, last = 2 * SOME, X = (i: number) => (i < from ? px[from]! + (i - from) * STEP : i > to ? px[to]! + (i - to) * STEP : px[i]!), Y = (i: number) => py[clamp(i, from, to)]!;
    for (let i = 0; i <= last; i++) {
      let x = 0, y = 0;
      for (let q = i - w; q <= i + w; q++) { x += X(q); y += Y(q); }
      x /= 2 * w + 1; y /= 2 * w + 1;
      const dx = X(i + w) - X(i - w), dy = Y(i + w) - Y(i - w), l = Math.hypot(dx, dy) || 1, out = Math.min(0, ((Y(i) - y) * dx - (X(i) - x) * dy) / l);
      cx[i] = x - (out * dy) / l; cy[i] = y + (out * dx) / l;
    }
  }
  /** One step further along the rounded ground. */
  private along(q: number, side: number): number {
    const { cx, cy } = this;
    for (let left = STEP, n = 0; n < 40; n++) {
      const i = clamp(side > 0 ? Math.floor(q) : Math.ceil(q) - 1, 0, 2 * SOME - 1), l = Math.max(0.01, Math.hypot(cx[i + 1]! - cx[i]!, cy[i + 1]! - cy[i]!)), to = side > 0 ? Math.floor(q) + 1 : Math.ceil(q) - 1, d = Math.abs(to - q) * l;
      if (d >= left) return q + (side * left) / l;
      left -= d; q = to;
    }
    return q;
  }
  /** Between two steps, and straight on past the last ones. */
  private at(a: Float32Array, q: number): number { const i = clamp(Math.floor(q), 0, 2 * SOME - 1); return a[i]! + (a[i + 1]! - a[i]!) * (q - i); }
  /** How high the back may rise from the ground, u from the middle of the body: in a hollow any more would lie in folds. */
  room(u: Tern): Tern { return this.rooms[Math.round(clamp(SOME + u / STEP, 0, 2 * SOME))]!; }
  /** How far below the middle of the body its line runs at u. */
  drop(u: Tern): Tern { return this.at(this.ly, SOME + u / STEP); }
  /** From along and across the bent frame, seen from the middle of the body, to the world, seen from there too. Then which way the ground runs. */
  bend(u: Tern, v: Tern, out: Float32Array): void {
    const { lx, ly, tx, ty } = this, q = SOME + u / STEP, i = clamp(Math.floor(q), 0, 2 * SOME - 1), f = clamp(q - i, 0, 1), c = lerp(tx[i]!, tx[i + 1]!, f), s = lerp(ty[i]!, ty[i + 1]!, f);
    out[0] = this.at(lx, q) - v * s; out[1] = this.at(ly, q) + v * c; out[2] = c; out[3] = s;
  }

  /** Along the ground in even steps, also where it stands on end. */
  private walk(ground: Ground, side: 1 | -1, n: number): number {
    const { px, py } = this;
    let i = SOME;
    for (let k = 0; k < n; k++, i += side) {
      const x = px[i]!, y = py[i]!;
      let lo = 0, hi = STEP;
      for (let q = 0; q < 9; q++) { const m = (lo + hi) / 2, h = Math.min(ground(x + side * m), this.level) - y; if (m * m + h * h < STEP * STEP) lo = m; else hi = m; }
      const g = Math.min(ground(x + side * hi), this.level);
      if (isVoid(g)) break;
      px[i + side] = x + side * hi; py[i + side] = y + clamp(g - y, -STEP, STEP);
    }
    return i;
  }

  /** The same points as heights over the tipped line. */
  private flatten(mid: Tern, reach: Tern): void {
    const { heights, px, py } = this;
    this.u0 = mid - reach; this.du = (2 * reach) / (N - 1);
    heights.fill(1e3);
    let ua = this.u(px[this.from]!, py[this.from]!), va = this.v(px[this.from]!, py[this.from]!);
    const first = ua, low = va;
    for (let i = this.from + 1; i <= this.to; i++) {
      const ub = this.u(px[i]!, py[i]!), vb = this.v(px[i]!, py[i]!), lo = Math.min(ua, ub), hi = Math.max(ua, ub);
      for (let j = Math.max(0, Math.ceil((lo - this.u0) / this.du)); j < N && this.u0 + j * this.du <= hi; j++) heights[j] = Math.min(heights[j]!, va + ((vb - va) * (this.u0 + j * this.du - ua)) / (ub - ua || 1));
      ua = ub; va = vb;
    }
    // Past what was read it goes on as it was.
    for (let j = 0; j < N; j++) if (heights[j] === 1e3) heights[j] = this.u0 + j * this.du < (first + ua) / 2 ? low : va;
  }
  ground: Ground = (u) => { const q = clamp((u - this.u0) / this.du, 0, N - 1.001), i = Math.floor(q); return this.heights[i]! + (this.heights[i + 1]! - this.heights[i]!) * (q - i); };
}
