// What the shaders know about the ground a creature stands on: a line of heights, the hole in it if there is one, and how it stands.
import { clamp } from '../core/math';
import type { Tern } from '../core/types';
import { isVoid } from '../sim/terrain';
import type { Ground } from './legs';

/** Samples of the ground handed to the shaders. */
export const FLOOR = 32;

export class Footing {
  readonly heights = new Float32Array(FLOOR);
  /** x of the first sample, and the step. */
  readonly span: [number, number] = [0, 1];
  /** The hole in the ground, from x to x. */
  readonly gap: [number, number] = [0, 0];
  /** A point of the line it stands on, and the slope of that line. */
  readonly base: [number, number, number] = [0, 0, 0];

  /** x0..x1: the stretch that matters. */
  read(ground: Ground, x0: Tern, x1: Tern): void {
    const { heights, span, gap } = this, dx = (x1 - x0) / (FLOOR - 1);
    span[0] = x0; span[1] = dx; gap[0] = gap[1] = 0;
    let first = -1, last = -1;
    for (let i = 0; i < FLOOR; i++) {
      heights[i] = ground(x0 + i * dx);
      if (!isVoid(heights[i]!) || (first >= 0 && last < i - 1)) continue;
      if (first < 0) first = i;
      last = i;
    }
    if (first < 0) return;
    gap[0] = first ? edge(ground, x0 + (first - 1) * dx, x0 + first * dx) : x0 - 1e3; gap[1] = last < FLOOR - 1 ? edge(ground, x0 + (last + 1) * dx, x0 + last * dx) : x1 + 1e3;
    // Up to the edge the ground is as high as at the edge.
    const l = first ? ground(gap[0]) : NaN, r = last < FLOOR - 1 ? ground(gap[1]) : NaN;
    for (let i = first; i <= last; i++) heights[i] = Number.isNaN(r) || (!Number.isNaN(l) && x0 + i * dx < (gap[0] + gap[1]) / 2) ? l : r;
    for (let i = 0; i < FLOOR; i++) if (isVoid(heights[i]!)) heights[i] = Number.isNaN(l) ? Number.isNaN(r) ? 1e3 : r : l;
  }
  stand(x: Tern, y: Tern, slope: number): void { this.base[0] = x; this.base[1] = y; this.base[2] = clamp(slope, -1.5, 1.5); }
}

/** The last bit of ground between solid x and empty x. */
function edge(ground: Ground, solid: Tern, empty: Tern): Tern {
  for (let k = 0; k < 9; k++) { const m = (solid + empty) / 2; if (isVoid(ground(m))) empty = m; else solid = m; }
  return solid;
}
