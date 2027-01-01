import { clamp, lerp, smooth } from '../core/math';
import type { Tern } from '../core/types';
import { VOID, gustAt, profileAt, type PageDef, type Profile, type Zone } from './page';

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

/** Steeper than this only amber holds, dy/dx. */
export const SHEER = 2.2;
/** The tallest wall, a step or a sheer face, of solid ground on the way from x0 to x1, or what is left of it from halfway up. Positive goes up, 0 is none. */
export function wallBetween(p: Profile, x0: Tern, x1: Tern): Tern {
  const lo = Math.min(x0, x1), hi = Math.max(x0, x1);
  let tallest = 0;
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1]!, b = p[i]!;
    if (Math.abs(a[1] - b[1]) <= SHEER * (b[0] - a[0]) || b[0] < lo || a[0] > hi || isVoid(a[1]) || isVoid(b[1])) continue;
    const left = a[0] < lo ? profileAt(p, lo) : a[1], right = b[0] > hi ? profileAt(p, hi) : b[1], up = x1 > x0 ? left - right : right - left;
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
  // While everything is white no air moves.
  if (page.giant && page.things?.calm === false) return;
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
export function waterAt(page: PageDef, x: Tern): Extract<Zone, { kind: 'water' }> | null {
  for (const z of page.zones) if (z.kind === 'water' && x >= z.rect.x0 && x <= z.rect.x1) return z;
  return null;
}
export const WATER = 0.95;
/** How dense that water is at y. */
export function densityAt(w: Extract<Zone, { kind: 'water' }>, y: Tern): number { return w.brine ? lerp(WATER, w.brine.density, smooth(w.brine.y0, w.brine.y1, y)) : WATER; }
/** How fast resin runs here, tern/s. */
export function resinAt(page: PageDef, x: Tern, y: Tern): number {
  for (const z of page.zones) if (z.kind === 'resin' && inside(z.rect, x, y)) return z.slide;
  return 0;
}
/** The face rising to the right whose foot lies between x0 and x1, as an index into the ground, or -1. */
export function faceAt(p: Profile, x0: Tern, x1: Tern, higher: Tern): number {
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1]!, b = p[i]!, up = a[1] - b[1];
    if (a[0] >= x0 && a[0] <= x1 && up > higher && up > SHEER * (b[0] - a[0]) && !isVoid(a[1])) return i - 1;
  }
  return -1;
}
/** The face that x itself is on, or -1. */
export function wallUnder(p: Profile, x: Tern): number {
  for (let i = 1; i < p.length; i++) { const a = p[i - 1]!, b = p[i]!; if (x >= a[0] && x <= b[0] && a[1] - b[1] > SHEER * (b[0] - a[0]) && !isVoid(a[1])) return i - 1; }
  return -1;
}
/** The trunk on the stone rocks until its roots have caught. */
export const onLooseTrunk = (page: PageDef, x: Tern) => page.lever !== undefined && !page.things?.hooked && x > page.lever.near && x < page.lever.far;

/** What the sleeper's breath does here, tern/s^2 for something light: towards the nose when it breathes in. */
export function breathAt(page: PageDef, x: Tern, y: Tern): number {
  const s = page.sleeper, t = page.things;
  if (!s || !t) return 0;
  const dx = s.nose.x - x, near = 1 - Math.hypot(dx, s.nose.y - y) / s.reach;
  return near <= 0 ? 0 : clamp(dx, -1, 1) * t.breath * near * BREATH * (t.calm ? 0.4 : 1);
}
const BREATH = 16;
const inside = (r: { x0: Tern; y0: Tern; x1: Tern; y1: Tern }, x: Tern, y: Tern) => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1;
