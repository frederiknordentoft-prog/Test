import type { PageId, SolutionTag, Tern } from '../core/types';

/** Polyline, x ascending. Two points with the same x make a vertical wall. y down. */
export type Profile = [Tern, Tern][];
export type Rect = { x0: Tern; y0: Tern; x1: Tern; y1: Tern };
export type Zone =
  /** Air stream. fx/fy in tern/s^2 for windFactor 1 at full strength. gust: seconds between two gusts, steady without. */
  | { kind: 'wind'; rect: Rect; fx: number; fy: number; gust?: number }
  /** Wobbly footing: a creature too tall for its stance topples. */
  | { kind: 'topple'; rect: Rect }
  /** Water of density 0.95. rect.y0 is the surface, the ground under it is the bottom. current: tern/s, negative flows back towards the start. */
  | { kind: 'water'; rect: Rect; current: number }
  /** Running resin on a steep face: whoever does not keep climbing sinks back at this speed, tern/s. */
  | { kind: 'resin'; rect: Rect; slide: number };

/**
 * A trunk across a stone, part of the ground profile: at rest its far end is down and its near end level with the path.
 * load: mass on the near end that presses it all the way. Stands `hold` seconds pressed: the roots hook into the ledge and it stays.
 */
export type Lever = { near: Tern; pivot: Tern; far: Tern; /** Ground y of the pivot and how far the near end goes down. */ y: Tern; drop: Tern; load: number; hold: number };
/** Somebody huge asleep across the path: the ground over `body` is its back. nose: where its breath goes in and out. Reach of the breath in tern. */
export type Sleeper = { body: Rect; nose: { x: Tern; y: Tern }; reach: Tern; /** Seconds for one breath in and out. */ breath: number };

/** What moves by itself on a page, and is the same for everybody who is there. Only sim/things.ts writes it. */
export type Things = {
  clock: number;
  /** Lever: 0 at rest, 1 pressed all the way; the load on the near end in parts of what is needed; seconds held down; hooked for good. */
  tilt: number; /** Tilt per second. */ turning: number; pressed: number; held: number; hooked: boolean;
  /** Sleeper: -1 breathing out .. 1 breathing in; how close it is to waking, 0..1; seconds since it opened its eye, or -1. */
  breath: number; stir: number; awake: number;
  /** The page has its colour back: noise no longer matters, and the breath is mild. */
  calm: boolean; /** Then: how close it would have been to waking, and 1 for good once it would have. */ heard: number;
};

/** How the obstacle was passed, from entering it to the goal. */
export type Passage = {
  maxHeightOver: Tern; usedWings: boolean; bridged: boolean;
  /** Left the ground at some point. */
  jumped: boolean;
  mass: number; height: Tern;
  /** Was in water; went along the bottom of it; somebody else helped to press the lever. */
  swam: boolean; waded: boolean; helped: boolean;
  /** Up a wall by its amber, or past a trunk that never moved, on legs alone. */
  climbed: boolean;
  /** On its belly. */
  crawled: boolean;
};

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
  lever?: Lever;
  sleeper?: Sleeper;
  /** Only on a page that is being played, see sim/things.ts. */
  things?: Things;
  /** Which kind of solution was this? Read from how the obstacle was passed. */
  tag: (t: Passage) => SolutionTag;
};
export const VOID = 40;

/** Strength 0..1 of a wind zone right now. Everything that shows wind breathes with this. */
export function gustAt(z: Zone, clock: number): number {
  return z.kind === 'wind' && z.gust ? 0.7 + 0.3 * Math.sin((clock * 6.2831853) / z.gust) : 1;
}

export function profileAt(p: Profile, x: Tern): Tern {
  if (x <= p[0]![0]) return p[0]![1];
  let lo = 0, hi = p.length - 1;
  if (x >= p[hi]![0]) return p[hi]![1];
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (p[m]![0] <= x) lo = m; else hi = m; }
  const a = p[lo]!, b = p[hi]!;
  return b[0] === a[0] ? b[1] : a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
}
