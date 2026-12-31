// On a steep face everything is worked out as if the creature walked on level ground, in a frame that is tipped with the face:
// u runs along it, v points into it. The frame follows the chord between the feet, so it turns gently at the foot and over the top.
// A snake has no chord: for it the frame itself is bent, so that u follows the ground round its corners.
import { clamp, damp, lerp } from '../core/math';
import type { Tern } from '../core/types';
import { isVoid } from '../sim/terrain';
import type { Ground } from './legs';

const N = 64, STEP = 0.25, SOME = 40;
/** Steeper than this and it climbs, dy/dx. */
const STEEP = 1.6;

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

  /** The ground with its corners rounded off, in the same steps, and which way it runs there. Where the middle of the body is on it, and where that was in the world. */
  private cx = new Float32Array(2 * SOME + 1); private cy = new Float32Array(2 * SOME + 1); private tx = new Float32Array(2 * SOME + 1).fill(1); private ty = new Float32Array(2 * SOME + 1); private rooms = new Float32Array(2 * SOME + 1);
  private mid = SOME; private atX = 0; private atY = 0;

  get on(): boolean { return this.k > 0; }
  /** Where the climb began: the frame turns about it, and heights stay heights of the world. */
  x0 = 0; y0 = 0;
  u(x: Tern, y: Tern): Tern { return this.x0 + (x - this.x0) * this.c + (y - this.y0) * this.s; }
  v(x: Tern, y: Tern): Tern { return this.y0 + (y - this.y0) * this.c - (x - this.x0) * this.s; }
  worldX(u: Tern, v: Tern): Tern { return this.x0 + (u - this.x0) * this.c - (v - this.y0) * this.s; }
  worldY(u: Tern, v: Tern): Tern { return this.y0 + (u - this.x0) * this.s + (v - this.y0) * this.c; }

  /** half: from the middle of the body to its outer feet. climbs: it could, if there is something to climb. */
  read(ground: Ground, x: Tern, y: Tern, half: Tern, reach: Tern, climbs: boolean, dt: number): void {
    const was = this.angle;
    if (this.k === 0) { this.x0 = x; this.y0 = y; }
    let turn = 0, lift = 0, want = 0;
    if (climbs || this.k > 0) {
      const { px, py } = this, g = ground(x);
      px[SOME] = x; py[SOME] = isVoid(g) ? y : g;
      const n = Math.min(SOME, Math.ceil(reach / STEP));
      this.from = this.walk(ground, -1, n); this.to = this.walk(ground, 1, n);
      const m = Math.max(1, Math.min(n, Math.round(half / STEP))), a = Math.max(this.from, SOME - m), b = Math.min(this.to, SOME + m);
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

  /**
   * The bent frame of a snake whose middle is at x, y. sx, sy: a point of the ground near it; back: how much further along the ground it still has to go to be there.
   * In the air it keeps the shape it left the ground with.
   */
  follow(ground: Ground, x: Tern, y: Tern, sx: Tern, sy: Tern, back: Tern, facing: number, span: Tern, thick: Tern, climbs: boolean, dt: number): void {
    const { px, py } = this, half = 0.5 * span + 0.6;
    let want = 0;
    if (climbs) {
      px[SOME] = sx; py[SOME] = sy;
      const n = Math.min(SOME, Math.ceil((half + 1 + Math.abs(back)) / STEP));
      this.from = this.walk(ground, -1, n); this.to = this.walk(ground, 1, n);
      this.mid = SOME - back / STEP;
      // Heaving itself over an edge it is still as high up the wall as its middle is.
      if (!back && Math.abs(sy - y) > STEP) for (let i = SOME, up = Math.sign(sy - y); i > this.from && i < this.to; i -= facing) if ((py[i - facing]! - y) * up <= 0) { this.mid = i; break; }
      const m = half / STEP;
      for (let i = Math.max(this.from, Math.floor(this.mid - m)); i < Math.min(this.to, this.mid + m); i++) if (Math.abs(py[i + 1]! - py[i]!) > STEEP * (px[i + 1]! - px[i]!)) want = 1;
      if (want || this.k > 0) { this.round(Math.round(clamp(Math.max(0.15 * span, 1.5 * thick), 0.5, 2.25) / STEP)); this.atX = x; this.atY = y; }
    }
    this.k = damp(this.k, want, 13, dt); this.lift = this.ds = 0; this.dc = 1;
    if (this.k < 0.004 && !want) this.k = 0;
    const i = Math.round(this.mid);
    this.angle = this.k * Math.atan2(this.ty[i]!, this.tx[i]!); this.c = Math.cos(this.angle); this.s = Math.sin(this.angle);
  }
  /** Evens the corners out over w steps to each side. A hollow is cut short, but an edge is never cut off: there the body is held out from it. */
  private round(w: number): void {
    const { px, py, cx, cy, tx, ty, rooms, from, to } = this, last = 2 * SOME, X = (i: number) => (i < from ? px[from]! + (i - from) * STEP : i > to ? px[to]! + (i - to) * STEP : px[i]!), Y = (i: number) => py[clamp(i, from, to)]!;
    for (let i = 0; i <= last; i++) {
      let x = 0, y = 0;
      for (let q = i - w; q <= i + w; q++) { x += X(q); y += Y(q); }
      cx[i] = x / (2 * w + 1); cy[i] = y / (2 * w + 1);
      const dx = X(i + w) - X(i - w), dy = Y(i + w) - Y(i - w), l = Math.hypot(dx, dy) || 1;
      tx[i] = dx / l; ty[i] = dy / l;
    }
    for (let i = 0; i < last; i++) rooms[i] = (0.6 * Math.hypot(cx[i + 1]! - cx[i]!, cy[i + 1]! - cy[i]!)) / Math.max(0.01, ty[i]! * tx[i + 1]! - tx[i]! * ty[i + 1]!);
    rooms[last] = 99;
    for (let i = 1; i <= last; i++) { rooms[i] = Math.min(rooms[i]!, rooms[i - 1]! + 0.35 * STEP); rooms[last - i] = Math.min(rooms[last - i]!, rooms[last - i + 1]! + 0.35 * STEP); }
    for (let i = 0; i <= last; i++) { const out = Math.min(0, (Y(i) - cy[i]!) * tx[i]! - (X(i) - cx[i]!) * ty[i]!); cx[i]! -= out * ty[i]!; cy[i]! += out * tx[i]!; }
  }
  /** How high the back may rise from the ground, u from the middle of the body: in a hollow any more would lie in folds. */
  room(u: Tern): Tern { return this.rooms[Math.round(clamp(this.mid + u / STEP, 0, 2 * SOME))]!; }
  /** From along and across the bent frame, seen from the middle of the body, to the world, seen from there too. Then which way the ground runs. */
  bend(u: Tern, v: Tern, out: Float32Array): void {
    const { cx, cy, tx, ty, k } = this, q = clamp(this.mid + u / STEP, 0, 2 * SOME - 0.001), i = Math.floor(q), f = q - i, c = lerp(tx[i]!, tx[i + 1]!, f), s = lerp(ty[i]!, ty[i + 1]!, f), past = u - (q - this.mid) * STEP;
    out[0] = lerp(u, lerp(cx[i]!, cx[i + 1]!, f) - this.atX + past * c - v * s, k); out[1] = lerp(v, lerp(cy[i]!, cy[i + 1]!, f) - this.atY + past * s + v * c, k);
    out[2] = lerp(1, c, k); out[3] = k * s;
  }

  /** Along the ground in even steps, also where it stands on end. */
  private walk(ground: Ground, side: 1 | -1, n: number): number {
    const { px, py } = this;
    let i = SOME;
    for (let k = 0; k < n; k++, i += side) {
      const x = px[i]!, y = py[i]!;
      let lo = 0, hi = STEP;
      for (let q = 0; q < 9; q++) { const m = (lo + hi) / 2, h = ground(x + side * m) - y; if (m * m + h * h < STEP * STEP) lo = m; else hi = m; }
      const g = ground(x + side * hi);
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
