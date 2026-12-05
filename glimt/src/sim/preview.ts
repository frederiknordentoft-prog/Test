import { S_BASH, S_BUILD, S_BURN, S_DEAD, S_DIG, S_EXIT, S_FALL, S_FLOAT, S_JUMP, S_MINE, S_SPLAT, SK_BASH, SK_BUILD, SK_DIG, SK_JUMP, SK_MINE } from './constants';
import { Sim, type Walker } from './sim';

export type PathEnd = 'done' | 'clang' | 'die' | 'open';

export interface PathPreview {
  /** Foot positions, one per tick, flat [x0, y0, x1, y1, ...]; the first is the walker now. */
  points: number[];
  /** Where it stops: job done, bedrock hit, death, or still going when the look-ahead ran out. */
  end: { x: number; y: number; kind: PathEnd };
}

// The state a skill puts its walker in; only these skills have a path worth showing.
const WORK: Partial<Record<number, number>> = { [SK_JUMP]: S_JUMP, [SK_BUILD]: S_BUILD, [SK_BASH]: S_BASH, [SK_MINE]: S_MINE, [SK_DIG]: S_DIG };
const TAIL = 6; // ticks in a row on foot after the job before the path ends

let scratch: Sim | null = null;

/**
 * Where `w` would go if given `skill` now, played out on a throwaway copy of the sim. Null if there is nothing to show.
 * Only a walker still at work or in the air runs long, so the look-ahead can be generous: a long tunnel shows how it ends.
 */
export function previewPath(sim: Sim, w: Walker, skill: number, maxTicks = 900): PathPreview | null {
  const work = WORK[skill];
  if (work === undefined || !sim.canAssign(w, skill)) return null;
  if (scratch?.def !== sim.def) scratch = new Sim(sim.def, sim.terrain.mask);
  const s = scratch.copyFrom(sim);
  const c = s.walkers[w.id];
  if (!s.assign(c, skill)) return null;
  const points = [c.x, c.y];
  const end = (x: number, y: number, kind: PathEnd): PathPreview => ({ points, end: { x, y, kind } });
  let tail = 0;
  for (let i = 0; i < maxTicks; i++) {
    s.step();
    points.push(c.x, c.y);
    for (const e of s.events) if (e.k === 'clang' && e.id === c.id) return end(e.x, e.y, 'clang');
    s.events.length = 0;
    const st = c.st;
    if (st === S_SPLAT || st === S_BURN || st === S_DEAD) return end(c.x, c.y, 'die');
    if (st === S_EXIT) return end(c.x, c.y, 'done');
    // Airborne or still at work resets the count, so the ring never lands mid-fall.
    if (st === work || st === S_FALL || st === S_FLOAT || st === S_JUMP) tail = 0;
    else if (++tail >= TAIL) return end(c.x, c.y, 'done');
  }
  return end(c.x, c.y, 'open');
}
