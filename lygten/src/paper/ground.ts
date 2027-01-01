import { clamp } from '../core/math';
/** Polyline, x ascending. y down, 0 is where one walks, negative is up. Two points with the same x make a wall. */
export type Profile = [number, number][];
export const VOID = 1e3;
export function profileAt(p: Profile, x: number): number {
  if (x <= p[0]![0]) return p[0]![1];
  for (let i = 1; i < p.length; i++) { const a = p[i - 1]!, b = p[i]!; if (x <= b[0]) return a[1] + (b[1] - a[1]) * clamp((x - a[0]) / Math.max(1e-6, b[0] - a[0]), 0, 1); }
  return p[p.length - 1]![1];
}
