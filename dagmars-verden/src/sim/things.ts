// What moves by itself on a page: the trunk on the stone, the breath of the sleeper. One per page being played, shared by everybody there.
import { clamp } from '../core/math';
import type { Tern } from '../core/types';
import { emit, hurl, lightness, type Body } from './body';
import { profileAt, type Lever, type PageDef, type Sleeper, type Things } from './page';

export const newThings = (): Things => ({ clock: 0, tilt: 0, turning: 0, pressed: 0, held: 0, hooked: false, breath: 0, stir: 0, awake: -1, calm: false, heard: 0,
  lit: new Float32Array(0), swarm: { x: 0, y: 0 }, moths: 0, mothX: 0, mothY: 0, open: 0, strain: 0, tornAt: 0, torn: 0, handX: -99, handY: 0, after: 0, content: 0, taken: 0 });

/** A page of its own to play on: its ground can move, and what happens there touches no other game. hooked: the trunk lies as it was left, up. */
export function livePage(def: PageDef, restored = false, hooked = false): PageDef {
  const page: PageDef = { ...def, ground: def.ground.map(([x, y]) => [x, y]), things: newThings() }, t = page.things!;
  t.calm = restored;
  if (def.shades) { t.lit = new Float32Array(def.shades.length); page.ledges = [...def.shades.map((s) => ({ ...s })), ...def.ledges.map((l) => ({ ...l }))]; }
  if (restored) { t.lit.fill(1); t.open = 1; }
  if (hooked && page.lever) { t.tilt = 1; t.hooked = true; tiltGround(page, page.lever, 1); }
  return page;
}

/** One tick of what moves by itself. bodies: everybody who is there, whoever is led first. */
export function stepThings(page: PageDef, bodies: readonly Body[], dt: number): void {
  const t = page.things;
  if (!t) return;
  t.clock += dt;
  if (page.lever) rock(page, page.lever, t, bodies, dt);
  if (page.sleeper) sleep(page.sleeper, t, bodies, dt);
}

// ---------------------------------------------------------------- the trunk on the stone

/** Stiffness of the swing and what brakes it; how far a load that is too small dips it; what a landing adds. */
const SWING = 26, BRAKE = 7, DIP = 0.28, STAMP = 0.1;

/** Height of the trunk at its two ends when tilted by k. */
export function leverEnds(l: Lever, k: number): { near: Tern; far: Tern } {
  const down = l.drop * k;
  return { near: l.y + down, far: l.y + 0.4 * (1 - k) - (down * (l.far - l.pivot)) / (l.pivot - l.near) };
}
/** The trunk is part of the ground: the vertices at its ends move, everything that stands on ground follows. */
export function tiltGround(page: PageDef, l: Lever, k: number): void {
  const e = leverEnds(l, k), g = page.ground, far = g.findIndex((v) => v[0] === l.far), near = g.findLastIndex((v) => v[0] === l.near);
  g[near]![1] = e.near; g[far]![1] = e.far;
}
/** What a body does to the near end, in parts of the load it takes: all of its weight near the end, nothing at the stone, against it beyond. */
export function leverShare(l: Lever, b: Body): number {
  if (b.mode !== 'ground' || b.climbing || b.x < l.near || b.x > l.far) return 0;
  const arm = (l.pivot - b.x) / (l.pivot - l.near);
  return ((arm > 0 ? Math.min(1, 2 * arm) : arm) * b.a.mass) / l.load;
}

function rock(page: PageDef, l: Lever, t: Things, bodies: readonly Body[], dt: number): void {
  if (t.hooked) return;
  let sum = 0;
  for (const b of bodies) {
    const s = leverShare(l, b);
    sum += s;
    for (let i = 0; i < b.eventCount; i++) { const e = b.events[i]!; if (e.kind === 'land' || e.kind === 'hop') t.turning += STAMP * Math.min(1, s) * e.value; }
  }
  t.pressed = clamp(sum, 0, 1);
  const to = sum >= 1 ? 1 : DIP * t.pressed;
  t.turning += (SWING * Math.min(1.5, Math.max(1, sum)) * (to - t.tilt) - BRAKE * t.turning) * dt;
  let tilt = t.tilt + t.turning * dt;
  // It knocks against the ground at either end.
  if (tilt > 1 || tilt < 0) { tilt = clamp(tilt, 0, 1); t.turning *= -0.18; }
  t.held = sum >= 1 && tilt > 0.96 ? t.held + dt : 0;
  if (t.held >= l.hold) { t.hooked = true; tilt = 1; t.turning = 0; }
  if (tilt === t.tilt) return;
  const on = (b: Body) => b.mode === 'ground' && b.x > l.near && b.x < l.far, lift = (b: Body, y: Tern) => { b.y += y; b.ground += y; };
  for (const b of bodies) if (on(b)) lift(b, -profileAt(page.ground, b.x));
  t.tilt = tilt;
  tiltGround(page, l, tilt);
  // Whoever stands on it goes with it.
  for (const b of bodies) if (on(b)) lift(b, profileAt(page.ground, b.x));
}

// ---------------------------------------------------------------- the sleeper

/** Noise below this is a rustle in the leaves. Above it stir grows by GAIN per second; it settles by CALM. A landing counts as so many seconds per tern/s. */
const RUSTLE = 0.07, GAIN = 1, CALM = 0.09, THUMP = 0.035;
/** Seconds from the opened eye to the snort, and until it sleeps again. */
const SNORT = 0.6, SLEEPS = 3.8;
/** Lighter than this and it goes up the nose, or off with the next breath out, from this near. */
const TINDER = 3, DRAWN = 3.8;

function sleep(s: Sleeper, t: Things, bodies: readonly Body[], dt: number): void {
  t.breath = Math.sin((t.clock * 6.2831853) / s.breath);
  let loud = 0, by: Body | null = null, most = 0;
  for (const b of bodies) {
    const n = noiseOf(s, b, dt);
    loud += n;
    if (n > most) { most = n; by = b; }
    if (!t.calm && Math.abs(t.breath) > 0.3 && lightness(b.a) > TINDER && b.hurled < 0 && Math.hypot(b.x - s.nose.x, b.y - s.nose.y) < DRAWN) hurl(b);
  }
  if (t.awake >= 0) {
    const was = t.awake;
    t.awake += dt;
    if (was < SNORT && t.awake >= SNORT) for (const b of bodies) if (nearSleeper(s, b)) hurl(b);
    if (t.awake > SLEEPS) { t.awake = -1; t.stir = 0.3; }
    return;
  }
  const next = clamp((t.calm ? t.heard : t.stir) + (loud > 0 ? GAIN * loud : -CALM * dt), 0, 1);
  if (t.calm) { t.stir = 0; if (t.heard < 1) t.heard = next; return; }
  t.stir = next;
  if (t.stir < 1) return;
  t.awake = 0;
  if (by) emit(by, 'woke');
}
const nearSleeper = (s: Sleeper, b: Body) => b.x > s.body.x0 - 2.5 && b.x < s.body.x1;

/** What this body adds to the stir in one tick: feet with the square of their pace, and every landing. A leap is never quieter than the steps it saved. */
function noiseOf(s: Sleeper, b: Body, dt: number): number {
  if (!nearSleeper(s, b) || b.hurled >= 0) return 0;
  const steps = Math.max(0, b.a.noise * Math.min(1, Math.abs(b.vx) / b.a.walkSpeed) ** 2 - RUSTLE);
  let n = b.mode === 'ground' ? steps * dt : 0;
  for (let i = 0; i < b.eventCount; i++) { const e = b.events[i]!; if (e.kind === 'land') n += (steps + CALM) * b.leapt; if (e.kind === 'land' || e.kind === 'hop' || e.kind === 'wall') n += THUMP * b.a.noise * Math.max(0, e.value - 1.5); }
  return n;
}
