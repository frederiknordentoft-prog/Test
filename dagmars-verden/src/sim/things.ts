// What moves by itself on a page: the trunk on the stone, the breath of the sleeper, and in the night light, moths, somebody shy and the thread. One per page being played, shared by everybody there.
import { clamp, damp, lerp } from '../core/math';
import type { Tern } from '../core/types';
import { emit, hurl, lightness, toInk, type Body } from './body';
import { stepChase } from './chase';
import { setStage, stepFinale } from './finale';
import { distanceTo, lampOf, lightsOf, shines, type Light } from './light';
import { ACT, profileAt, VOID, type Lever, type PageDef, type Shy, type Sleeper, type Swarm, type Things, type Web } from './page';
import { isVoid } from './terrain';

export const newThings = (): Things => ({ clock: 0, tilt: 0, turning: 0, pressed: 0, held: 0, hooked: false, breath: 0, stir: 0, awake: -1, calm: false, heard: 0,
  lit: new Float32Array(0), swarm: { x: 0, y: 0 }, swarmWay: 1, swarmRest: 0, fetching: false, moths: 0, mothX: 0, mothY: 0, open: 0, spark: { x: 0, y: 0, r: 0, t: 0 }, strain: 0, tornAt: 0, torn: 0, jolt: 0, knot: 0, hung: new Float32Array(0), hang: new Float32Array(0), swing: new Float32Array(0), handX: -99, handY: 0, after: 0, content: 0, taken: 0, had: false, act: ACT.WAIT, actT: 0, guests: 0, there: 0, stair: 0, palm: { x: 0, y: 0 }, lift: 0, lifts: 0, waits: 0, rising: 0, asked: false });

/** A page of its own to play on: its ground can move, and what happens there touches no other game. hooked: the trunk lies as it was left, up. */
export function livePage(def: PageDef, restored = false, hooked = false): PageDef {
  const page: PageDef = { ...def, ground: def.ground.map(([x, y]) => [x, y]), things: newThings() }, t = page.things!;
  t.calm = restored;
  if (def.shades) { t.lit = new Float32Array(def.shades.length); page.ledges = [...def.shades.map((s) => ({ ...s, y: restored ? s.y : NOWHERE })), ...def.ledges.map((l) => ({ ...l }))]; }
  if (def.swarm) { t.swarm.x = def.swarm.from.x; t.swarm.y = def.swarm.from.y; }
  if (def.web) {
    const { x0, x1 } = def.web, n = page.ground.findIndex((v) => v[0] >= x1) - (t.knot = page.ground.findLastIndex((v) => v[0] <= x0)) + 1;
    t.hung = Float32Array.from({ length: n }, (_, i) => page.ground[t.knot + i]![1]); t.hang = new Float32Array(n); t.swing = new Float32Array(n);
  }
  if (restored) { t.lit.fill(1); t.open = 1; t.act = ACT.FREE; }
  if (page.giant) setStage(page, page.giant, t);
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
  if (page.swarm) fly(page.swarm, t, bodies[0], dt);
  if (page.shades || page.shy) lightsOf(page, bodies, lights);
  if (page.shades) light(page, t, bodies, dt);
  if (page.moths) gather(page, t, bodies, dt);
  if (page.shy) draw(page.shy, t, bodies, dt);
  if (page.web) hang(page, page.web, t, bodies, dt);
  if (page.chase) stepChase(page, page.chase, t, bodies[0], dt, toInk);
  if (page.giant) stepFinale(page, page.giant, t, bodies, dt);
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
  const on = (b: Body) => b.mode === 'ground' && b.x > l.near && b.x < l.far;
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

// ---------------------------------------------------------------- what is lit is there

const lights: Light[] = [];
/** Where a stone is that nobody can stand on. */
const NOWHERE = 90;
/** Seconds for a stone to come, and until one can no longer stand on it once it is dark. What is lit stays lit a little further out, and much further under somebody's feet. */
const COMES = 0.25, LINGERS = 1, KEEPS = 0.6, UNDERFOOT = 2.5;

function light(page: PageDef, t: Things, bodies: readonly Body[], dt: number): void {
  page.shades!.forEach((s, i) => {
    const was = t.lit[i]!, more = was < 0.5 ? 0 : bodies.some((b) => b.mode === 'ground' && b.x - b.shape.span / 2 < s.x1 && b.x + b.shape.span / 2 > s.x0) ? UNDERFOOT : KEEPS;
    const lit = t.calm || lights.some((l) => distanceTo(l, s.x0, s.y, s.x1, s.y) < l.r + more);
    t.lit[i] = clamp(was + (lit ? dt / COMES : (-0.5 * dt) / LINGERS), 0, 1);
    page.ledges[i]!.y = t.lit[i]! >= 0.5 ? s.y : NOWHERE;
  });
}

/** Seconds they rest at either end, how much faster they are on the way to somebody, how near is together, and how far from their way somebody can be and still be fetched. */
const RESTS = 1.6, FETCHES = 2.4, WITH = 4.5, NEAR = 7;

/** To and fro over the dark. Whoever stands and waits is fetched, and they go on from there. */
function fly(s: Swarm, t: Things, led: Body | undefined, dt: number): void {
  const at = t.swarm, long = s.to.x - s.from.x, goes = !t.calm && led && led.mode !== 'ink' && led.x > s.from.x - NEAR && led.x < s.to.x + 2, off = goes ? clamp(led.x, s.from.x, s.to.x) - at.x : 0;
  let k = (at.x - s.from.x) / long;
  t.fetching = goes === true && Math.abs(off) > (t.fetching ? 1 : WITH);
  if (goes && t.fetching) { k += (Math.sign(off) * FETCHES * dt) / s.seconds; t.swarmRest = RESTS / 2; t.swarmWay = led.x < s.from.x + 2 ? 1 : led.x > s.to.x - 2 ? -1 : t.swarmWay; }
  else if (t.swarmRest > 0) t.swarmRest -= dt;
  else k += (t.swarmWay * dt) / s.seconds;
  if (k <= 0 && t.swarmWay < 0 || k >= 1 && t.swarmWay > 0) { t.swarmWay *= -1; t.swarmRest = RESTS; }
  k = clamp(k, 0, 1);
  at.x = s.from.x + long * k;
  at.y = s.from.y + (s.to.y - s.from.y) * k + 0.35 * Math.sin(t.clock * 1.3);
}

/** Squares over what they bear that bring all of them; what comes and goes in a second; how many more come to somebody who stands still. */
const DAZZLES = 4.5, GATHER = 0.75, SCATTER = 0.35, STILL = 1.5;
const lamp: Light = { x: 0, y: 0, r: 0 };

function gather(page: PageDef, t: Things, bodies: readonly Body[], dt: number): void {
  const { rect, over } = page.moths!;
  let most = 0;
  for (const b of bodies) {
    if (t.calm || !shines(b) || b.x < rect.x0 || b.x > rect.x1 || b.y < rect.y0) continue;
    const pull = clamp(0.25 + (b.a.lightRadius - over) / DAZZLES, 0, 1) * (Math.abs(b.vx) < 1 ? STILL : 1);
    if (b.a.lightRadius <= over || pull <= most) continue;
    most = pull; lampOf(b, lamp);
  }
  if (t.moths < 0.01) { t.mothX = lamp.x; t.mothY = lamp.y; }
  if (most > 0) { t.mothX = damp(t.mothX, lamp.x, 3, dt); t.mothY = damp(t.mothY, lamp.y, 3, dt); }
  const to = Math.min(1, most);
  t.moths = to > t.moths ? Math.min(to, t.moths + GATHER * most * dt) : Math.max(to, t.moths - SCATTER * dt);
}

// ---------------------------------------------------------------- somebody shy

/** How far short of it a light may fall: in the open water, from somebody who leans against it, and once it has drawn aside. Within NEARLY more than that it trembles, and draws so far aside at most. */
const FEELS = 0.3, TOUCHED = 0.8, TRUSTS = 0.6, NEARLY = 1.5, HESITATES = 0.45;
export const inShy = (s: Shy, b: Body): boolean => b.y > s.rect.y0 && b.x + Math.max(b.shape.noseX, b.shape.tailX) > s.rect.x0 && b.x - Math.max(b.shape.noseX, b.shape.tailX) < s.rect.x1;
/** How far a light falls short of it. */
const short = (s: Shy, l: Light): Tern => distanceTo(l, s.rect.x0, s.rect.y0, s.rect.x1, s.rect.y1) - l.r;
/** Does this one give it enough light? */
export const opensShy = (s: Shy, b: Body): boolean => shines(b) && short(s, lampOf(b, lamp)) < (inShy(s, b) ? TOUCHED : FEELS);

function draw(s: Shy, t: Things, bodies: readonly Body[], dt: number): void {
  let off = Infinity;
  for (const l of lights) off = Math.min(off, short(s, l));
  const open = t.calm || off < (t.open > 0.5 ? TRUSTS : FEELS) || bodies.some((b) => opensShy(s, b) || t.open >= 0.5 && inShy(s, b));
  const to = open ? 1 : HESITATES * clamp(1 - (off - FEELS) / NEARLY, 0, 1) * (0.85 + 0.15 * Math.sin(t.clock * 5));
  t.open = t.open < to ? Math.min(to, t.open + dt / s.hold) : Math.max(to, t.open - (0.7 * dt) / s.hold);
}

/** Seconds between two of them, and the way of one: it comes in from the side, out of the dark, nearly touches it and is off again. */
const SPARKS = 7, FLIES = 4.5, SPARK = 1;
/** Somebody does not get on here: a small light drifts past, and what is shy stirs where it does. */
export function drift(s: Shy, t: Things, dt: number): void {
  const k = t.spark, u = (k.t = (k.t + dt) % SPARKS) / FLIES, near = Math.sin(Math.PI * Math.min(1, u));
  k.r = SPARK * Math.min(1, 3 * near); k.x = s.rect.x0 - SPARK - FEELS - 0.1 - 6 * (1 - near) ** 2; k.y = lerp(s.rect.y0 - 0.5, s.y, Math.min(1, u)) + 0.3 * Math.sin(k.t * 2.3);
}

// ---------------------------------------------------------------- the thread

/** What a standing load is to a walking one; how fast strain grows, slowly where it is heard; how fast it goes; what a landing adds per tern/s. One is a warning, two are too many. */
const STANDS = 1.3, WALKS = 0.8, GROWS = 2.5, CREAKS = 0.55, EASES = 0.9, LANDS = 0.07;
/** So heavy a body hangs all of sag down; what swings and what brakes; squares between two who pull at the same place. */
const HEAVY = 20, PULL = 70, BRAKES = 7, TOGETHER = 2.5;

/** How far down the thread hangs at x because of one body. */
function pulled(w: Web, x: Tern, b: Body): Tern {
  const u = (x - w.x0) / (w.x1 - w.x0), c = (b.x - w.x0) / (w.x1 - w.x0), k = Math.sqrt(Math.min(1, b.a.mass / HEAVY));
  return k * (w.sag * 4 * c * (1 - c) * (u < c ? u / c : (1 - u) / (1 - c)) + 0.3 * Math.exp(-(((x - b.x) / 1.6) ** 2)) * Math.min(1, 12 * u * (1 - u)));
}

function hang(page: PageDef, w: Web, t: Things, bodies: readonly Body[], dt: number): void {
  const g = page.ground, n = t.hang.length, last = n - 1, tears = t.torn > 0, step = (w.x1 - w.x0) / last, held: Body[] = [];
  let pull = 0, by: Body | null = null, hit = 0;
  for (const b of bodies) if ((b.mode === 'ground' || b.hopping) && b.x > w.x0 && b.x < w.x1 && !isVoid(profileAt(g, b.x))) held.push(b);
  for (const b of held) {
    let p = 0;
    for (const o of held) if (Math.abs(o.x - b.x) < TOGETHER) p += (o.a.footPressure / w.holds) * (Math.abs(o.vx) > 0.4 * o.a.walkSpeed ? WALKS : STANDS);
    for (let i = 0; i < b.eventCount; i++) { const e = b.events[i]!; if (e.kind === 'land') { hit = e.value; const more = LANDS * e.value * Math.min(2, b.a.footPressure / w.holds); t.jolt += more; if (!t.calm) t.strain = Math.min(0.96, t.strain + more); } }
    if (p > pull) { pull = p; by = b; }
  }
  t.jolt = damp(t.jolt, 0, 0.8, dt);
  const to = pull > 0 ? Math.min(t.calm ? 0.6 : 1, pull + t.jolt) : 0;
  t.strain = to > t.strain ? Math.min(to, t.strain + (t.strain < 0.7 ? GROWS : CREAKS) * dt) : Math.max(to, t.strain - EASES * dt);

  for (const b of held) if (b.mode === 'ground') lift(b, -profileAt(g, b.x));
  // Not through somebody who is still falling past.
  if (t.torn > 0) t.torn = Math.max(bodies.some((b) => b.mode === 'air' && b.x > w.x0 && b.x < w.x1 && b.y > t.hung[Math.round((b.x - w.x0) / step)]! + 0.3) ? 0.05 : 0, t.torn - dt);
  if (t.torn === 0 && tears) for (let i = 1; i < last; i++) g[t.knot + i]![0] = w.x0 + step * i;
  for (let i = 1; i < last; i++) {
    const x = w.x0 + step * i;
    let down = 0;
    for (const b of held) down += pulled(w, x, b);
    t.swing[i]! += (PULL * (Math.min(1.3 * w.sag, down) - t.hang[i]!) - BRAKES * t.swing[i]!) * dt;
    if (hit && by) t.swing[i]! += 0.25 * hit * pulled(w, x, by);
    t.hang[i]! += t.swing[i]! * dt;
    const v = g[t.knot + i]!;
    if (t.torn === 0 || v[1] < VOID) v[1] = t.hung[i]! + t.hang[i]!;
  }
  for (const b of held) if (b.mode === 'ground') lift(b, profileAt(g, b.x));
  if (t.strain < 1 || !by) return;
  // It gives way wider than whoever stood there can hold on to.
  const half = Math.max(by.shape.frontX, by.shape.backX, by.shape.grip) + 1, lo = Math.max(0, Math.floor((by.x - half - w.x0) / step)), hi = Math.min(last, Math.ceil((by.x + half - w.x0) / step)), mid = (lo + hi) / 2;
  for (let i = lo + 1; i < hi; i++) { const v = g[t.knot + i]!; v[0] = w.x0 + step * (i < mid ? lo : hi); v[1] = VOID; }
  t.torn = w.mend; t.tornAt = by.x; t.strain = t.jolt = 0;
  emit(by, 'snap');
}
/** Whoever stands on ground that moves goes with it. */
export const lift = (b: Body, y: Tern) => { b.y += y; b.ground += y; };
