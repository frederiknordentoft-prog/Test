// On a steep face everything is worked out as if the creature walked on level ground, in a frame that is tipped with the face:
// u runs along it, v points into it. The frame follows the chord between the feet, so it turns gently at the foot and over the top.
import { clamp, damp } from '../core/math';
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
