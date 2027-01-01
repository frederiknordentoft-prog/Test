// Viskeren's hand. It wants to feel what it is that runs there, and what it touches is rubbed out.
import { clamp, damp } from '../core/math';
import type { Tern } from '../core/types';
import { nextLoss } from '../rig/lose';
import { emit, type Body } from './body';
import { profileAt, type Chase, type PageDef, type Things } from './page';
import { isVoid } from './terrain';

/** It comes once somebody is this far ahead of where it lies, and begins this far behind whoever has come back to a safe place, tern. */
const WAITS = 12, BACK = 11;
/** The distance it likes to keep behind a runner, how much faster it gets for each square more, and how hard it hurries at most; and how much of that is added until the end of the page. */
const GAP = 5, BAND = 0.1, HURRY = 2, CLOSER = 0.12;
/** How far the finger tips reach in over what they touch, tern, and how fast they come when it reaches out for somebody, tern/s. */
const TOUCH = 0.35, REACHES = 9;
/** After a catch it draws back, tern/s, and lifts what it got up to look at it, tern. */
const DRAWS_BACK = 2.2, LIFTS = 2.4;
/** And so it goes when there is nobody to come after, tern/s. */
const LEAVES = 5;
/** So many pieces and it has all of it, however many there were. */
const ALL = 9;
/** On the paper time goes slowly: it comes this near and no nearer, and is in no hurry for so long afterwards, s. */
const SLOW = 1 / 90, LOOKS_ON = 1.5, PAUSE = 1;

/** How fast this body gets along when it does not stop. What hops stands still in between. */
export const stride = (b: Body) => b.a.walkSpeed * (b.rig.locomotion === 'hop' ? 1.45 : 1);

/** One tick of the hand. Calls `ink` when it has got the last of somebody. dt is small while the one who is led is on the paper. */
export function stepChase(page: PageDef, c: Chase, t: Things, b: Body | undefined, dt: number, ink: (b: Body) => void): void {
  // A book that was closed on the way opens there, and the hand is not far.
  if (t.handX < c.from) { t.handX = Math.max(c.from, b && !t.calm ? b.safe.x - BACK : 0); t.handY = rests(page, t.handX); t.had = b !== undefined && b.safe.x > c.grasps; }
  if (!b || t.calm) { t.after = damp(t.after, 0, 2, dt); t.content = 0; t.handX = Math.max(c.from, t.handX - LEAVES * dt); t.handY = damp(t.handY, rests(page, t.handX), 2, dt); return; }
  const slow = dt < SLOW, behind = b.facing > 0 ? b.shape.tailX : b.shape.noseX, rear = b.x - behind;
  // Whoever turns to ink gets a start: the hand is drawn back further than the place it comes back to.
  if (b.mode === 'ink') {
    t.handX = Math.min(t.handX, damp(t.handX, Math.max(c.from, b.safe.x - BACK), 7, dt));
    t.handY = damp(t.handY, rests(page, t.handX), 5, dt); t.after = b.safe.x < c.from + WAITS ? 0 : damp(t.after, 0.2, 4, dt); t.content = 0;
    return;
  }
  // Nor is anybody touched who has not yet taken a step from there.
  const until = b.x === b.safe.x ? Math.max(c.from, rear - GAP) : c.to;
  t.handX = Math.min(t.handX, until);
  const mid = b.y - Math.min(3, b.shape.height / 2);
  if (t.after === 0 && b.x < c.from + WAITS) { t.handY = damp(t.handY, rests(page, t.handX), 2, dt); return; }
  if (t.content > 0 && !slow) {
    t.content = Math.max(0, t.content - dt); t.after = damp(t.after, 0.3, 3, dt);
    t.handX = Math.max(c.from, t.handX - DRAWS_BACK * clamp(t.content / c.rest, 0, 1) * dt); t.handY = damp(t.handY, rests(page, t.handX) - LIFTS, 1.6, dt);
    return;
  }
  t.after = Math.min(1, t.after + 0.9 * dt);
  const gap = rear - t.handX, way = clamp((t.handX - c.from) / (c.to - c.from), 0, 1);
  const pace = Math.max(c.least, c.pace * stride(b)) * clamp(1 + CLOSER * way + BAND * (gap - GAP), 0.3, HURRY) * t.after;
  // Somebody it has never touched, and there they go: everybody is to be felt once. After that, whoever runs is safe.
  const grasps = !t.had && b.x > c.grasps && b.facing > 0;
  t.handX = Math.min(until, t.handX + (slow ? Math.min(pace * dt, Math.max(0, gap - LOOKS_ON)) : grasps ? (Math.max(0, b.vx) + REACHES * t.after) * dt : pace * dt));
  t.handY = damp(t.handY, mid, 2.5, dt);
  if (slow) { t.content = Math.max(t.content, PAUSE); return; }
  if (t.handX < rear + TOUCH || b.mode === 'topple' || b.hurled >= 0 || Math.abs(t.handY - mid) > b.shape.height / 2 + 2.5) return;
  // The hand comes from the left; the drawing may be turned round.
  const limb = t.taken < ALL ? nextLoss(b.rig, b.facing * b.rig.facing > 0 ? -1 : 1) : -1, first = !t.had;
  t.had = true;
  // Nothing sticks out of this one: the first time it only gets a few crumbs.
  if (limb < 0 && first) { emit(b, 'rubbed', -1); t.content = c.rest; return; }
  if (limb < 0) { emit(b, 'gone'); t.taken = 0; t.after = 0.3; ink(b); return; }
  emit(b, 'rubbed', limb); t.taken++; t.content = c.rest;
}

/** Where its finger tips are when it is after nobody: lying a little over the ground. */
const rests = (page: PageDef, x: Tern) => { const y = profileAt(page.ground, x); return (isVoid(y) ? 0 : y) - 1.2; };
