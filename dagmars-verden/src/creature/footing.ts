// What the shaders know about the ground a creature stands on: a line of heights, the hole in it if there is one, and how it stands.
import { damp, smooth } from '../core/math';
import type { Tern } from '../core/types';
import { isVoid } from '../sim/terrain';
import type { Ground } from './legs';

/** Samples of the ground handed to the shaders. */
export const FLOOR = 32;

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
  stand(x: Tern, y: Tern, slope: number): void { this.base[0] = x; this.base[1] = y; this.base[2] = Math.abs(slope) > STEEP ? 0 : slope; }
  /** After read. Everything the ground does to the body fades out towards a wall, and in the air: neither is a floor. */
  weigh(grounded: boolean, dt: number): void {
    const { heights: h, floor, span: [, dx] } = this, last = FLOOR - 1;
    this.touch = damp(this.touch, grounded ? 1 : 0, 12, dt);
    for (let i = 0; i < FLOOR; i++) { floor[2 * i] = h[i]!; floor[2 * i + 1] = 1 - smooth(0.9, STEEP, Math.max(Math.abs(h[i]! - h[Math.max(0, i - 1)]!), Math.abs(h[Math.min(last, i + 1)]! - h[i]!)) / dx); }
    for (let i = 1; i <= last; i++) { const o = 2 * i + 1, p = 2 * (last - i) + 1; floor[o] = Math.min(floor[o]!, floor[o - 2]! + dx / FADE); floor[p] = Math.min(floor[p]!, floor[p + 2]! + dx / FADE); }
  }
}

/** The last bit of ground between solid x and empty x. */
function edge(ground: Ground, solid: Tern, empty: Tern): Tern {
  for (let k = 0; k < 9; k++) { const m = (solid + empty) / 2; if (isVoid(ground(m))) empty = m; else solid = m; }
  return solid;
}
