// The last page: Viskeren without a face, everybody who was ever drawn, the stair they make, and its hand.
import { clamp, lerp, smooth } from '../core/math';
import type { SimInput, Tern } from '../core/types';
import { canGlide, type Body } from './body';
import { ACT, profileAt, type Giant, type PageDef, type Things, type Tree } from './page';
import { lift } from './things';

/** Seconds: the silence while it looks, the longest anybody waits for the last of them, and from the first colour until it is an ordinary day, if nobody touches anything. */
const LOOKS = 5, PATIENCE = 34, SPREADS = 20;
/** One step of the stair, tern: treads lie STEP apart, the topmost at stair.x1. So many and it is as high as it gets. */
const STEP = 2, ALL = 20;
/** How steep it is: a low stair is flatter, so that more of them lie side by side. */
const FLAT = 0.35, STEEP = 0.5;
/** How uneven the steps are: 0 is a ramp, 1 has flat treads. The steepest spot must carry what rolls and what has short legs. */
const TREAD = 0.6;
/** How fast the stair grows and sinks, tern/s. */
const GROWS = 1.7;
/** Whoever is not to get further stops of itself: squares per second for each square that is left. Who is past it is led back at most this fast, tern/s. */
const SLOWS = 2.4, BACK = 2.5;
/** Seconds it stands in the middle of the palm before that goes up: in the end, and on an ordinary day, and how long it is held up there. What counts as the middle, tern. */
const STANDS = 0.5, LINGERS = 0.9, HOLDS = 6, MIDDLE = 2;
/** How the hand moves, in parts of the way: how quickly it gets going and comes to rest, its greatest speed, and how fast it gives way at first under what stepped on it. */
const HEAVES = 0.4, LIFTS = 0.4, GIVES = 0.16;
/** How fast one goes on the stair, in parts of its own pace. */
const CAREFUL = 0.75;
/** Where the palm is when it is no ledge one can stand on, y. */
const AWAY = 90;
/** From here whoever has amber feet sees to it that the trunk is a wall, tern before it. */
const REACH = 3;

/** How high the stair gets with so many, tern. Nobody: no stair, and the hand lies on the ground. */
export const stairOf = (g: Giant, guests: number): Tern => g.stair.top * Math.min(1, guests / ALL) ** 0.5;
/** Terns up for one along, when the stair gets that high. */
export const steep = (g: Giant, high: Tern): number => clamp(high / (g.stair.x1 - g.stair.x0), FLAT, STEEP);
/** How far under the top the stair is, d tern before the palm. */
const below = (d: Tern, k: number): Tern => k * (d - ((TREAD * STEP) / (2 * Math.PI)) * Math.sin((2 * Math.PI * d) / STEP));
/** Where the stair begins when it is that high. */
export const stairFoot = (g: Giant, high: Tern): Tern => Math.max(g.stair.x0, g.stair.x1 - high / steep(g, high));

/** Into another act, from outside: a face was drawn, or it has opened its eyes. */
export function goTo(t: Things, act: number): void { t.act = act; t.actT = 0; }
/** Before the first tick, where the book was closed before the face, or while that woke: the hand is up, and the first tick lifts whoever stands there. */
export function setBefore(t: Things, act: number): void { goTo(t, act); t.lift = 1; t.calm = act === ACT.WAKE; }

/** Before the first tick. The palm is the last of page.ledges. */
export function setStage(page: PageDef, g: Giant, t: Things): void {
  const x0 = g.stair.x1;
  page.ledges = [...page.ledges.map((l) => ({ ...l })), { x0, x1: x0 + g.hand.w, y: AWAY }];
  t.palm.x = x0 + g.hand.w / 2; t.palm.y = profileAt(page.ground, t.palm.x);
}

// ---------------------------------------------------------------- whoever is led

const held: SimInput = { move: 0, jump: false, hold: false };
/** What it does of what is asked of it: it stands still when it is looked at, waits for its turn, and keeps to the hand. */
export function heed(page: PageDef, b: Body, input: SimInput): SimInput {
  const t = page.things!, { act } = t, off = stand(t, b) - b.x;
  t.asked = Math.abs(input.move) > 0.05;
  held.move = input.move; held.jump = input.jump; held.hold = input.hold;
  if (act === ACT.SEEN) { held.move = 0; held.jump = false; }
  else if (act < ACT.LIFT) {
    // On their backs it minds its step.
    if (act === ACT.CLIMB && b.y < -0.3 && b.x < page.giant!.stair.x1) held.move = clamp(held.move, -CAREFUL, CAREFUL);
    if (held.move > 0 && limit(page.giant!, t, b) - b.x < 0.3) held.move = 0;
  }
  else if (act < ACT.FREE || b.ledge === palmOf(page)) {
    // From up there one can sail on an ordinary day.
    if (act === ACT.FREE && canGlide(b.a) && (b.buffer > 0 || input.jump)) return held;
    held.move = Math.abs(off) < (b.rig.locomotion === 'hop' ? 0.9 : 0.3) ? 0 : clamp(off, -0.5, 0.5); held.jump = false;
  }
  return held;
}
/** Where it stands on the palm: whoever is long stands back, or its nose ends in the face. */
const stand = (t: Things, b: Body): Tern => t.palm.x - clamp(b.shape.noseX - 4.2, 0, 1.8);
/** How far it may go. */
function limit(g: Giant, t: Things, b: Body): Tern {
  if (t.act >= ACT.CLIMB && t.act < ACT.FREE) return t.palm.x + 0.8;
  if (t.act === ACT.SEEN || t.act === ACT.COME) return stairFoot(g, stairOf(g, t.guests)) - 1 - b.shape.noseX;
  return Infinity;
}

// ---------------------------------------------------------------- one tick

const palmOf = (page: PageDef) => page.ledges.length - 1;

/** Goes from act to act by itself, except out of FACE and WAKE: those end when somebody has drawn. bodies: whoever is led first. */
export function stepFinale(page: PageDef, g: Giant, t: Things, bodies: readonly Body[], dt: number): void {
  const b = bodies[0], on = b !== undefined && b.mode === 'ground' && Math.abs(b.x - t.palm.x) < MIDDLE, { act } = t;
  t.actT += dt;
  if (act === ACT.WAIT && b && b.x >= g.notice) goTo(t, ACT.SEEN);
  else if (act === ACT.SEEN && t.actT > LOOKS) goTo(t, ACT.COME);
  else if (act === ACT.COME && (t.there >= t.guests || t.actT > PATIENCE)) goTo(t, ACT.CLIMB);
  // Nobody came along: it goes down once more.
  else if (act === ACT.LIFT && t.lift === 1) { if (b?.ledge === palmOf(page)) goTo(t, ACT.FACE); else if (b && b.mode === 'ground') { goTo(t, ACT.CLIMB); t.lifts = -1; } }
  else if (act === ACT.COLOUR && t.actT > SPREADS) { goTo(t, ACT.FREE); t.lifts = -1; }
  const top = stairOf(g, t.act === ACT.COME ? Math.min(t.there, t.guests) : t.act > ACT.COME && t.act < ACT.FREE ? t.guests : 0);
  if (t.act === ACT.CLIMB) {
    // Who cannot stand still is caught in its leap.
    t.waits = b && t.lift === 0 && Math.abs(b.x - t.palm.x) < MIDDLE && Math.abs(top - t.stair) < 0.1 ? t.waits + dt : 0;
    if (t.waits > STANDS) { goTo(t, ACT.LIFT); heave(t); }
  }
  if (t.act === ACT.FREE) { carry(page, g, t, b, on, dt); if (page.tree) bark(page, page.tree, bodies); }
  if (t.lifts !== 0) rise(t, dt);
  if (t.stair !== top || t.palm.y !== palmY(g, t)) build(page, g, t, bodies, top, dt);
  if (!b || b.mode === 'ink') return;
  const lifted = t.act >= ACT.LIFT && t.act < ACT.FREE, far = limit(g, t, b) - b.x, back = lifted ? stand(t, b) - 1 - b.x : -Infinity;
  if (b.vx > SLOWS * far) b.vx = Math.max(-BACK, SLOWS * far); else if (b.vx < SLOWS * back) b.vx = Math.min(BACK, SLOWS * back);
  if (lifted && Math.abs(b.vx) < 0.05) b.facing = 1;
}

/** On an ordinary day: who stands still on the palm is lifted, held there, and set down again when it wants to walk on. */
function carry(page: PageDef, g: Giant, t: Things, b: Body | undefined, on: boolean, dt: number): void {
  const aboard = b !== undefined && b.ledge === palmOf(page);
  t.waits += dt;
  if (t.lifts > 0 && t.lift <= 0) return;
  if (t.lift > 0) { if (t.lifts >= 0 && (t.asked && t.waits > STANDS || !aboard || t.lifts === 0 && t.waits > HOLDS)) t.lifts = -1; return; }
  if (!b || Math.abs(b.x - t.palm.x) > g.hand.w / 2) t.waits = 0;
  // Set down it must step off before it is lifted again.
  else if (!on || t.asked || Math.abs(b.vx) > 0.2) t.waits = Math.min(t.waits, 0);
  if (t.waits > LINGERS) { heave(t); t.waits = 0; }
}

/** Up. But first it feels the weight. */
function heave(t: Things): void { t.lifts = 1; t.rising = -GIVES; }
function rise(t: Things, dt: number): void {
  const to = t.lifts > 0 ? 1 : 0, off = to - t.lift;
  // So fast that it can still stop in time.
  t.rising += clamp(Math.sign(off) * Math.min(LIFTS, Math.sqrt(1.8 * HEAVES * Math.abs(off))) - t.rising, -HEAVES * dt, HEAVES * dt);
  t.lift = clamp(t.lift + t.rising * dt, to ? -0.1 : 0, 1);
  if (Math.abs(to - t.lift) > 0.0015) return;
  t.lift = to; t.rising = t.lifts = 0; t.waits = to ? 0 : -Infinity;
}

const palmY = (g: Giant, t: Things): Tern => -lerp(t.stair, g.hand.up, t.lift);
/** On its way up it goes to the side, so that nobody hides the face. */
const palmX = (g: Giant, t: Things): Tern => g.stair.x1 + g.hand.w / 2 - g.hand.aside * smooth(0.25, 1, t.lift);
/** The steps are ground, and so is the palm until it is lifted: then it is a ledge, and others walk under it. Level ground there is y 0. */
function build(page: PageDef, g: Giant, t: Things, bodies: readonly Body[], to: Tern, dt: number): void {
  const { ground, ledges } = page, { x0, x1 } = g.stair, palm = palmOf(page), first = ground.findIndex((v) => v[0] === x0), last = ground.findIndex((v) => v[0] === x1), over = (b: Body) => Math.abs(b.x - t.palm.x) < g.hand.w / 2, was = t.palm.y;
  if (t.lift > 0) for (const b of bodies) if (b.mode === 'ground' && b.ledge < 0 && over(b) && Math.abs(b.ground - was) < 0.3) b.ledge = palm;
  const walks = bodies.filter((b) => b.mode === 'ground' && b.ledge < 0 && b.x > x0 && b.x < x1 + g.hand.w);
  for (const b of walks) lift(b, -profileAt(ground, b.x));
  t.stair = Math.abs(to - t.stair) < 0.005 ? to : t.stair + clamp(2.5 * (to - t.stair), -GROWS, GROWS) * dt;
  const k = steep(g, stairOf(g, t.guests));
  for (let i = first; i <= last; i++) ground[i]![1] = Math.min(0, below(x1 - ground[i]![0], k) - t.stair);
  ground[last + 1]![1] = ground[last + 2]![1] = t.lift > 0 ? -t.stair * (1 - t.lift) : palmY(g, t);
  for (const b of walks) lift(b, profileAt(ground, b.x));
  const y = (t.palm.y = palmY(g, t)), x = palmX(g, t), dx = x - t.palm.x;
  t.palm.x = x;
  Object.assign(ledges[palm]!, { x0: x - g.hand.w / 2, x1: x + g.hand.w / 2, y: t.lift > 0 ? y : AWAY });
  for (const b of bodies) {
    // Who is just off it, in a hop, must not slip through when it comes up.
    if (b.mode === 'air' && t.lift > 0 && over(b) && b.py <= was + 0.05 && b.y > y) b.y = y;
    if (b.ledge !== palm || b.mode !== 'ground') continue;
    lift(b, y - was); b.x += dx;
    if (t.lift === 0) b.ledge = -1;
  }
}

// ---------------------------------------------------------------- the trunk

/** Ground to everybody, and a wall to amber feet: the two vertices of its bark stand up only while those are there. */
function bark(page: PageDef, tree: Tree, bodies: readonly Body[]): void {
  const { ground } = page, b = bodies[0], foot = ground.findIndex((v) => v[0] === tree.x), stands = ground[foot + 1]![1] === tree.top;
  if (b && stands && !b.climbing && b.mode === 'ground' && Math.abs(b.ground - tree.top) < 0.5) b.ledge = tree.branch;
  const wants = b !== undefined && b.a.climbs && b.ledge < 0 && b.mode !== 'ink' && (b.climbing || b.facing > 0 && b.x < tree.x + 0.1 && b.x > tree.x - REACH - b.shape.frontX && b.y > tree.top + 1);
  if (wants === stands || wants && bodies.some((o) => o !== b && Math.abs(o.x - tree.x) < 2)) return;
  const low = ground[foot]![1];
  ground[foot + 1]![1] = ground[foot + 2]![1] = wants ? tree.top : low;
}
