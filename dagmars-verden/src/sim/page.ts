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
  | { kind: 'water'; rect: Rect; current: number; /** From y0 down it gets heavier, and from y1 on it is this dense: what weighs less hangs there and never sees the bottom. */ brine?: { y0: Tern; y1: Tern; density: number } }
  /** Running resin on a steep face: whoever does not keep climbing sinks back at this speed, tern/s. */
  | { kind: 'resin'; rect: Rect; slide: number };

/**
 * A trunk across a stone, part of the ground profile: at rest its far end is down and its near end level with the path.
 * load: mass on the near end that presses it all the way. Stands `hold` seconds pressed: the roots hook into the ledge and it stays.
 */
export type Lever = { near: Tern; pivot: Tern; far: Tern; /** Ground y of the pivot and how far the near end goes down. */ y: Tern; drop: Tern; load: number; hold: number };
/** Somebody huge asleep across the path: the ground over `body` is its back. nose: where its breath goes in and out. Reach of the breath in tern. */
export type Sleeper = { body: Rect; nose: { x: Tern; y: Tern }; reach: Tern; /** Seconds for one breath in and out. */ breath: number };

/**
 * Stepping stones over nothing that are only there while light falls on them. lit: 0..1 in things.lit, one for each; solid from a half.
 * They are also the first of page.ledges: an unlit one lies out of reach.
 */
export type Shade = { x0: Tern; x1: Tern; y: Tern };
/** Glow-worms on their way over the dark and back, `seconds` one way; they light as far as `reach`. */
export type Swarm = { from: { x: Tern; y: Tern }; to: { x: Tern; y: Tern }; seconds: number; reach: Tern };
/** Night moths gather around whoever shines further than `over` in there, and shove. */
export type Moths = { rect: Rect; over: Tern };
/** Something alive that fills a passage and only draws aside for light that falls on any of rect, a little for light that nearly does; x, y is its heart. Open after `hold` seconds, and shut again when it is dark. */
export type Shy = { x: Tern; y: Tern; rect: Rect; hold: number };
/**
 * One thread over nothing: the ground between x0 and x1 is hung up at both ends and sags under what walks on it. holds: mass per foot; more and it breaks there, and is mended after `mend` seconds.
 * While it is broken the vertices inside the hole have y VOID and stand over its two edges.
 */
export type Web = { x0: Tern; x1: Tern; holds: number; sag: Tern; mend: number };
/** Viskeren's hand comes after whoever is led, from `from` to `to`, and rubs out what it touches. pace: parts of that creature's own walking speed, never slower than `least` tern/s. Whoever gets past `grasps` untouched, it reaches out for, once. */
export type Chase = { from: Tern; to: Tern; grasps: Tern; pace: number; least: number; /** Seconds it is content after it got something. */ rest: number };

/**
 * The last page. Viskeren sits by the path with no face. Where whoever is led has come to `notice` it turns to it; everybody who was ever drawn comes in from the left and builds a stair over stair.x0..x1;
 * at the top its open hand waits, and lifts whoever steps on it up before the face. hand: width of the palm, the height it lifts to, and how far to the left it goes on its way up. face: middle and size of the blank face, head upright.
 */
export type Giant = { x: Tern; face: { x: Tern; y: Tern; w: Tern; h: Tern }; notice: Tern; stair: { x0: Tern; x1: Tern; /** As high as it gets, with everybody there. */ top: Tern }; hand: { w: Tern; up: Tern; aside: Tern }; /** Until FREE its knee, or its other hand, lies across the path from here on. */ knee: Tern };
/** A smooth trunk that everybody walks past and only amber walks up. top: where its branch goes out, over page.ledges[branch]. */
export type Tree = { x: Tern; top: Tern; branch: number };
/** What happens there, in this order. WAIT: nobody is near. SEEN: it turns its head. COME: they come, one after the other. CLIMB: the stair stands. LIFT: on the hand, on its way up. FACE: before the face, the sheet is or may be open. WAKE: the face comes alive. COLOUR: it runs out from there. FREE: for good. */
export const ACT = { WAIT: 0, SEEN: 1, COME: 2, CLIMB: 3, LIFT: 4, FACE: 5, WAKE: 6, COLOUR: 7, FREE: 8 } as const;

/** What moves by itself on a page, and is the same for everybody who is there. Only sim/things.ts writes it. */
export type Things = {
  clock: number;
  /** Lever: 0 at rest, 1 pressed all the way; the load on the near end in parts of what is needed; seconds held down; hooked for good. */
  tilt: number; /** Tilt per second. */ turning: number; pressed: number; held: number; hooked: boolean;
  /** Sleeper: -1 breathing out .. 1 breathing in; how close it is to waking, 0..1; seconds since it opened its eye, or -1. */
  breath: number; stir: number; awake: number;
  /** The page has its colour back: noise no longer matters, and the breath is mild. */
  calm: boolean; /** Then: how close it would have been to waking, and 1 for good once it would have. */ heard: number;
  /** One for each shade; where the glow-worms are; how many moths have come, 0..1, and where they are. */
  lit: Float32Array; swarm: { x: Tern; y: Tern }; /** Parts of its way a second, signed; seconds it rests yet. */ swarmWay: number; swarmRest: number; /** On the way to somebody who waits. */ fetching: boolean; moths: number; mothX: Tern; mothY: Tern;
  /** How far the shy one has drawn aside, 0..1: past a half there is room. A small light that drifts by it when somebody does not get on, r 0 when there is none, and for how long it has been on its way. */
  open: number; spark: { x: Tern; y: Tern; r: Tern; t: number };
  /** The thread: how near it is to breaking where somebody stands, 0..1; where it is broken, and for how many seconds yet, 0 when whole. */
  strain: number; tornAt: Tern; torn: number; /** What landings add to it, and it dies away slowly; the first vertex of the thread in page.ground, and for each of them where it was hung up, how far it hangs below that and how fast it swings. */ jolt: number; knot: number; hung: Float32Array; hang: Float32Array; swing: Float32Array;
  /** The hand: where its finger tips are; 0 waiting .. 1 after you; seconds it is still content; how many pieces it has taken; and whether it has had anything at all. */
  handX: Tern; handY: Tern; after: number; content: number; taken: number; had: boolean;
  /** The last page: see ACT, and seconds in it. guests: how many are on their way, set by the stage. there: how many of them have taken their place, set by whoever moves them. */
  act: number; actT: number; guests: number; there: number;
  /** How high the stair is, tern: its steps are part of page.ground. Where the palm is: whoever stands on it goes with it. 0..1 up to the face. */
  stair: Tern; palm: { x: Tern; y: Tern }; lift: number;
  /** FREE: up or down, 1 or -1, or 0 where it rests, for so many seconds now; how fast lift goes, parts a second; whoever is led wants to get on. */
  lifts: number; waits: number; rising: number; asked: boolean;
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
  /** It brought its own light; somebody else who is here gave light where it was needed; pieces the hand got on the way. */
  shone: boolean; lent: boolean; lost: number;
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
  shades?: Shade[]; swarm?: Swarm; moths?: Moths; shy?: Shy; web?: Web; chase?: Chase; giant?: Giant; tree?: Tree;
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
