import type { PageId, SolutionTag, Tern } from '../core/types';

/** Polyline, x ascending. Two points with the same x make a vertical wall. y down. */
export type Profile = [Tern, Tern][];
export type Rect = { x0: Tern; y0: Tern; x1: Tern; y1: Tern };
export type Zone =
  /** Air stream. fx/fy in tern/s^2 for windFactor 1. */
  | { kind: 'wind'; rect: Rect; fx: number; fy: number }
  /** Wobbly footing: a creature too tall for its stance topples. */
  | { kind: 'topple'; rect: Rect };

export type PageDef = {
  id: PageId;
  /** Walkable range is 0..width. */
  width: Tern;
  /** Walkable surface. A y of VOID means nothing is there: fall = return as ink. */
  ground: Profile;
  /** Rock above, or null where open. Ranges where a ceiling exists. */
  ceilings: Profile[];
  /** One-way ledges: land from above only. */
  ledges: { x0: Tern; x1: Tern; y: Tern }[];
  zones: Zone[];
  spawn: { x: Tern; y: Tern };
  /** The dried-up colour well. Touching it restores the page. */
  goal: { x: Tern; y: Tern };
  /** Walking past this x after restoring turns the page. */
  exitX: Tern;
  /** What the player must measure. The sheet opens beside it and the camera keeps it visible. */
  obstacle: { rect: Rect; /** Drawn as a thin pencil measure after 5 attempts. */ measure: { x0: Tern; y0: Tern; x1: Tern; y1: Tern; terns: number } | null };
  /** Safe places to return to after a fall. */
  checkpoints: { x: Tern; y: Tern }[];
  /** Which kind of solution was this? Read from how the obstacle was passed. */
  tag: (t: { maxHeightOver: Tern; usedWings: boolean; mass: number; bridged: boolean; height: Tern }) => SolutionTag;
};
export const VOID = 40;

export function profileAt(p: Profile, x: Tern): Tern {
  if (x <= p[0]![0]) return p[0]![1];
  let lo = 0, hi = p.length - 1;
  if (x >= p[hi]![0]) return p[hi]![1];
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (p[m]![0] <= x) lo = m; else hi = m; }
  const a = p[lo]!, b = p[hi]!;
  return b[0] === a[0] ? b[1] : a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
}
