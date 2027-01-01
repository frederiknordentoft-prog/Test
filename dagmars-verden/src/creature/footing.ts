// What the shaders know about the ground a creature stands on: a line of heights, the holes in it, and how it stands.
import { damp, smooth } from '../core/math';
import type { Tern } from '../core/types';
import { isVoid } from '../sim/terrain';
import type { Ground } from './legs';

/** Samples of the ground handed to the shaders. */
export const FLOOR = 32;
/** The most holes it can have there, and how many times between two samples somebody looks for one. */
export const HOLES = 8;
const LOOKS = 3;

/** Steeper than this it is a wall, dy/dx. */
const STEEP = 1.6;
/** So far from a wall the ground is a floor again, tern. */
const FADE = 1.8;

export class Footing {
  readonly heights = new Float32Array(FLOOR);
  /** The same for the shaders, in pairs with how far from any wall each spot is, 0..1. */
  readonly floor = new Float32Array(2 * FLOOR);
  /** 1 on its feet, 0 in the air. */
  touch = 1;
  /** x of the first sample, and the step. */
  readonly span: [number, number] = [0, 1];
  /** The holes in the ground from left to right: from x to x, and how high the ground is at either edge. */
  readonly holes = new Float32Array(4 * HOLES); count = 0;
  /** A point of the line it stands on, and the slope of that line. */
  readonly base: [number, number, number] = [0, 0, 0];

  /** x0..x1: the stretch that matters. Stones, cracks and torn threads come and go: this is how it is right now. */
  read(ground: Ground, x0: Tern, x1: Tern): void {
    const { heights, span, holes } = this, n = LOOKS * (FLOOR - 1), dx = (x1 - x0) / n;
    span[0] = x0; span[1] = LOOKS * dx; this.count = 0;
    let open = false, o = 0;
    for (let i = 0; i <= n; i++) {
      const x = x0 + i * dx, g = ground(x), empty = isVoid(g);
      if (i % LOOKS === 0) heights[i / LOOKS] = g;
      if (empty === open) continue;
      if (empty) {
        if (this.count === HOLES) continue;
        o = 4 * this.count++;
        const e = i ? edge(ground, x - dx, x) : x0 - 1e3, y = i ? ground(e) : 1e3;
        holes[o] = e; holes[o + 1] = x1 + 1e3; holes[o + 2] = holes[o + 3] = y;
      } else {
        const e = edge(ground, x, x - dx), y = (holes[o + 3] = ground(e));
        holes[o + 1] = e; if (isVoid(holes[o + 2]!)) holes[o + 2] = y;
      }
      open = empty;
    }
    // Over a hole the ground is as high as at the nearer edge.
    for (let i = 0; i < FLOOR; i++) if (isVoid(heights[i]!)) heights[i] = this.beside(x0 + i * span[1]);
  }
  private beside(x: Tern): Tern {
    const { holes } = this;
    for (let o = 0; o < 4 * this.count; o += 4) if (x <= holes[o + 1]!) return holes[x < (holes[o]! + holes[o + 1]!) / 2 ? o + 2 : o + 3]!;
    return 1e3;
  }
  /** Is there a hole anywhere between two neighbouring samples? */
  private torn(i: number): boolean {
    const { holes, span: [x0, dx] } = this;
    for (let o = 0; o < 4 * this.count; o += 4) if (holes[o]! < x0 + (i + 1) * dx && holes[o + 1]! > x0 + i * dx) return true;
    return false;
  }
  stand(x: Tern, y: Tern, slope: number): void { this.base[0] = x; this.base[1] = y; this.base[2] = Math.abs(slope) > STEEP ? 0 : slope; }
  /** After read. Everything the ground does to the body fades out towards a wall, and in the air: neither is a floor. Across a hole there is no wall, however high the other side is. */
  weigh(grounded: boolean, dt: number): void {
    const { heights: h, floor, span: [, dx] } = this, last = FLOOR - 1;
    this.touch = damp(this.touch, grounded ? 1 : 0, 12, dt);
    for (let i = 0, was = 0; i < FLOOR; i++) { const up = i < last && !this.torn(i) ? Math.abs(h[i + 1]! - h[i]!) : 0; floor[2 * i] = h[i]!; floor[2 * i + 1] = 1 - smooth(0.9, STEEP, Math.max(was, up) / dx); was = up; }
    for (let i = 1; i <= last; i++) { const o = 2 * i + 1, p = 2 * (last - i) + 1; floor[o] = Math.min(floor[o]!, floor[o - 2]! + dx / FADE); floor[p] = Math.min(floor[p]!, floor[p + 2]! + dx / FADE); }
  }
}

/** The last bit of ground between solid x and empty x. */
function edge(ground: Ground, solid: Tern, empty: Tern): Tern {
  for (let k = 0; k < 9; k++) { const m = (solid + empty) / 2; if (isVoid(ground(m))) empty = m; else solid = m; }
  return solid;
}
