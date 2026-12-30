import type { Tern } from '../core/types';
import { VOID, gustAt, profileAt, type PageDef, type Profile } from './page';

/** Below this the profile is a hole, not a floor. */
export const isVoid = (y: Tern) => y > VOID / 2;

/** Index of the segment that contains x. On a vertical wall: the segment to its right. */
function segment(p: Profile, x: Tern): number {
  let lo = 0, hi = p.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (p[m]![0] <= x) lo = m; else hi = m; }
  return lo;
}

/** dy/dx of the ground at x. Positive falls away to the right. */
export function slopeAt(p: Profile, x: Tern): number {
  const i = segment(p, x), a = p[i]!, b = p[i + 1]!;
  return b[0] === a[0] ? 0 : (b[1] - a[1]) / (b[0] - a[0]);
}

/** y at the top of the unbroken steep climb that starts at x and goes towards dir. Just the ground y when it is not steep. */
export function climbTop(p: Profile, x: Tern, dir: number, maxSlope: number): Tern {
  let y = profileAt(p, x);
  for (let k = segment(p, x); k >= 0 && k < p.length - 1; k += dir) {
    const a = p[k]!, b = p[k + 1]!;
    if ((a[1] - b[1]) * dir <= maxSlope * (b[0] - a[0]) + 1e-6) break;
    y = dir > 0 ? b[1] : a[1];
  }
  return y;
}

/** The tallest vertical step of solid ground on the way from x0 to x1. Positive goes up, 0 is none. */
export function wallBetween(p: Profile, x0: Tern, x1: Tern): Tern {
  const lo = Math.min(x0, x1), hi = Math.max(x0, x1);
  let tallest = 0;
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1]!, b = p[i]!;
    if (a[0] !== b[0] || a[0] < lo || a[0] > hi || isVoid(a[1]) || isVoid(b[1])) continue;
    const up = x1 > x0 ? a[1] - b[1] : b[1] - a[1];
    if (Math.abs(up) > Math.abs(tallest)) tallest = up;
  }
  return tallest;
}

/** Lowest rock over the span, or -Infinity under open sky. */
export function ceilingOver(page: PageDef, x0: Tern, x1: Tern): Tern {
  let low = -Infinity;
  for (const c of page.ceilings) {
    const a = c[0]![0], b = c[c.length - 1]![0];
    if (x1 < a || x0 > b) continue;
    low = Math.max(low, profileAt(c, Math.max(x0, a)), profileAt(c, Math.min(x1, b)));
    for (const v of c) if (v[0] > x0 && v[0] < x1) low = Math.max(low, v[1]);
  }
  return low;
}

export type Gap = { x0: Tern; x1: Tern; y0: Tern; y1: Tern };
/** The hole around x, written into out. Only call where the ground is void. */
export function gapAt(p: Profile, x: Tern, out: Gap): Gap {
  let i = segment(p, x), j = i + 1;
  while (i > 0 && isVoid(p[i]![1])) i--;
  while (j < p.length - 1 && isVoid(p[j]![1])) j++;
  out.x0 = p[i]![0]; out.y0 = p[i]![1]; out.x1 = p[j]![0]; out.y1 = p[j]![1];
  return out;
}

export type Wind = { fx: number; fy: number };
export function windAt(page: PageDef, x: Tern, y: Tern, clock: number, out: Wind): void {
  out.fx = 0; out.fy = 0;
  for (const z of page.zones) {
    if (z.kind !== 'wind' || !inside(z.rect, x, y)) continue;
    const k = gustAt(z, clock);
    out.fx += z.fx * k; out.fy += z.fy * k;
  }
}
export function onToppleGround(page: PageDef, x: Tern, y: Tern): boolean {
  for (const z of page.zones) if (z.kind === 'topple' && inside(z.rect, x, y)) return true;
  return false;
}
const inside = (r: { x0: Tern; y0: Tern; x1: Tern; y1: Tern }, x: Tern, y: Tern) => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1;
