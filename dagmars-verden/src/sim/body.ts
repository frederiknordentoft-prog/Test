import type { Abilities, Rig, SimInput, Tern } from '../core/types';
import { clamp, damp, easeInOut, lerp } from '../core/math';
import { gustAt, profileAt, VOID, type PageDef } from './page';
import { shines } from './light';
import { shapeOf, type Shape } from './shape';
import { breathAt, ceilingOver, climbTop, densityAt, faceAt, gapAt, isVoid, onLooseTrunk, onToppleGround, resinAt, SHEER, slopeAt, wallBetween, wallUnder, WATER, waterAt, windAt, type Gap, type Wind } from './terrain';

export const GRAVITY = 30;
export const COYOTE = 0.1;
export const JUMP_BUFFER = 0.13;
export const INK_TIME = 0.75;
export const TOPPLE_TIME = 0.6;
/** Pulling itself over an edge: how fast it climbs and how fast it gets inward, tern/s. */
const HEAVE_UP = 7, HEAVE_IN = 3.2;
const FALL_GRAVITY = 1.2, MAX_FALL = 24;
const HANG_SPEED = 2.6, HANG_GRAVITY = 0.55;
/** Depth below the last safe place at which a falling creature turns to ink. */
const INK_DEPTH = 4.5;
/** Speed inside a hop: it stands still between them. */
const HOP_PACE = 1.6;
/** Converts wind acceleration in a zone to the air speed a glider feels. */
const AIR_SPEED = 1 / 7;
const DRIFT = 0.1;
/** Open wings catch the side wind; above this air speed they cannot hold it. */
const SAIL = 1.25, GLIDER_AIR_SPEED = 4.6;
/** Weight per square of depth that stands fast in a current of 1 tern/s, and what a wheel has of it. */
const FOOTHOLD = 5.5, WHEEL_HOLD = 0.3;
/** Whoever fights the current this long without getting on is carried back. */
const TIRED = 1.1;
/** In still water everybody gets along somehow, tern/s. */
const WRIGGLE = 1.3;
/** One stroke upwards, tern/s, and seconds until the next; seconds between two strokes of paddling feet. */
const STROKE = 5, STROKE_REST = 0.4, PADDLE_BEAT = 0.55;
/** A branch, or a trunk that lies loose, swallows half the jump. */
const GIVE = 0.55;
/** Seconds against the bark before it scrambles up. */
const SCRAMBLE = 0.45;

export type BodyMode =
  | 'ground' | 'air'
  /** On ground too steep to stand on. */
  | 'slide'
  /** Tipping over on narrow ground. `t` runs 0..1, then ink. */
  | 'topple'
  /** In water without ground under it: floating, paddling or sinking. Whoever walks on the bottom is in 'ground' with wet > 0. */
  | 'swim'
  /** Running back to the last safe place as ink. `t` runs 0..1. */
  | 'ink';

export type BodyEventKind =
  | 'jump' | 'hop' | 'flap' | 'glide' | 'land' | 'grab' | 'slip' | 'bonk' | 'wall' | 'ceiling' | 'wobble' | 'topple' | 'blown' | 'fall' | 'return' | 'bridge' | 'wellTouched'
  /** Into the water and out of it; one paddling stroke; the sleeper opens its eye because of this one. */
  | 'splash' | 'surface' | 'stroke' | 'woke'
  /** The thread breaks under it; the hand has got one of its limbs, value: which of rig.limbs; or has got what was left. */
  | 'snap' | 'rubbed' | 'gone';
/** value: impact speed for 'land'/'wall'/'bonk', flaps left for 'flap', side (-1/1) for 'blown', otherwise 0. */
export type BodyEvent = { kind: BodyEventKind; value: number };

export type Body = {
  readonly rig: Rig; readonly a: Abilities; readonly shape: Shape;
  /** Ground point under the centre of mass. y is already smoothed over steps. px/py/ppitch: previous tick, for interpolation. */
  x: Tern; y: Tern; px: Tern; py: Tern; vx: number; vy: number;
  facing: -1 | 1;
  /** Radians, screen sense (positive = clockwise = nose down when facing right). */
  pitch: number; ppitch: number;
  mode: BodyMode;
  /** Progress of 'ink' and 'topple'. */
  t: number;
  inkFrom: { x: Tern; y: Tern }; inkTo: { x: Tern; y: Tern };
  gliding: boolean; bridging: boolean;
  /** Too light for the wind: tumbles with it, wings useless, until it lands. */
  blown: boolean;
  /** Front feet caught an edge: pulls itself up towards this side, 0 when not. Still 'air'. */
  grab: -1 | 0 | 1;
  /** Share of the body under water, 0..1. */
  wet: number;
  /** On a face so steep that only amber holds: the body lies along it. */
  climbing: boolean;
  /** 0..1, topples at 1. */
  wobble: number;
  /** Accumulated rolling angle, radians. */
  roll: number;
  /** Seconds since take-off (0 on the ground) and since landing (0 in the air). */
  airTime: number; groundTime: number;
  /** Of the way since take-off so many seconds were a leap: not on open wings, and since the last stroke of them. */
  leapt: number;
  flapsLeft: number;
  /** Side it is pushing against without getting anywhere, or 0. */
  blocked: -1 | 0 | 1;
  /** Seconds this page has been played; drives the gusts. */
  clock: number;
  /** Wind felt right now, tern/s^2 at windFactor 1. */
  wind: Wind;
  /** Per rig.contacts entry: where it is in the world, the ground y there, and whether it stands on it. */
  contactX: Float32Array; contactY: Float32Array; contactOn: Uint8Array;
  /** Last safe place. */
  safe: { x: Tern; y: Tern };
  /** Valid until the next step: read indices 0..eventCount-1. */
  events: BodyEvent[]; eventCount: number;
  // Controller internals.
  ground: Tern; settle: Tern; slope: number; grabX: Tern; grabY: Tern;
  ledge: number; coyote: number; buffer: number; hopping: boolean; hopWait: number;
  /** What it stands on swallows this much of a jump: 1 nothing. Seconds of getting nowhere. The current has it. Seconds since the last stroke. */
  firm: number; strain: number; swept: boolean; stroked: number; /** How far out in the water it has been since it last stood dry. */ out: Tern;
  /** Segment of the ground it climbs, or -1, and how high up that it is. */
  face: number; up: Tern; upMost: Tern;
  /** Hurled by the sleeper: 0..1 on the way from inkFrom to inkTo, or -1. */
  hurled: number;
};

const MAX_EVENTS = 12;

export function createBody(rig: Rig, a: Abilities, x: Tern, y: Tern): Body {
  const n = rig.contacts.length;
  return {
    rig, a, shape: shapeOf(rig, a),
    x, y, px: x, py: y, vx: 0, vy: 0, facing: 1, pitch: 0, ppitch: 0, mode: 'ground', t: 0,
    inkFrom: { x, y }, inkTo: { x, y }, gliding: false, bridging: false, wobble: 0, roll: 0, airTime: 0, groundTime: 0, leapt: 0,
    flapsLeft: a.flaps, blocked: 0, clock: 0, wind: { fx: 0, fy: 0 },
    contactX: Float32Array.from(rig.contacts, (c) => x + c * rig.facing), contactY: new Float32Array(n).fill(y), contactOn: new Uint8Array(n).fill(1), safe: { x, y },
    events: Array.from({ length: MAX_EVENTS }, () => ({ kind: 'land', value: 0 }) as BodyEvent), eventCount: 0,
    ground: y, settle: 0, slope: 0, ledge: -1, grabX: 0, grabY: 0, coyote: 0, buffer: 0, hopping: false, hopWait: 0, blown: false, grab: 0, wet: 0, climbing: false,
    firm: 1, strain: 0, swept: false, stroked: 9, out: 0, face: -1, up: 0, upMost: 0, hurled: -1,
  };
}

export function emit(b: Body, kind: BodyEventKind, value = 0): void {
  if (b.eventCount >= MAX_EVENTS) return;
  const e = b.events[b.eventCount++]!;
  e.kind = kind; e.value = value;
}

/** How easily a breath takes it: feather chalk, and little of it. */
export const lightness = (a: Abilities) => a.windFactor / Math.sqrt(a.mass / 6);
export const canGlide = (a: Abilities) => a.wingLoading !== null && a.wingLoading < 3;
/** Still-air sink speed with open wings. */
export const sinkSpeed = (a: Abilities) => 1 + 2 * (a.wingLoading ?? 9);

/** Advances one tick. The only way a body ever moves. */
export function stepBody(b: Body, input: SimInput, page: PageDef, dt = 1 / 60): void {
  b.px = b.x; b.py = b.y; b.ppitch = b.pitch; b.eventCount = 0; b.clock += dt;
  if (b.mode === 'ink') return stepInk(b, dt);
  if (b.mode === 'topple') return stepTopple(b, dt, page.web !== undefined);
  // Low on the body, so a tall one is not in the gale before its feet can reach the top.
  windAt(page, b.x, b.y - Math.min(1, b.shape.height / 2), b.clock, b.wind);
  if (page.sleeper) b.wind.fx += breathAt(page, b.x, b.y - b.shape.height / 2) * Math.min(4, (lightness(b.a) / 2.5) ** 2);
  if (page.moths) b.wind.fx += mothsAt(b, page);
  if (b.hurled >= 0) return stepHurled(b, page, dt);
  if (Math.abs(input.move) > 0.05) b.facing = input.move > 0 ? 1 : -1;
  b.buffer = input.jump ? JUMP_BUFFER : Math.max(0, b.buffer - dt);
  b.coyote = Math.max(0, b.coyote - dt);
  if (b.buffer > 0) tryJump(b, page);
  b.stroked += dt;
  if (b.climbing) return stepClimb(b, input, page, dt);
  if (b.mode === 'ground') stepGround(b, input, page, dt);
  else if (b.mode === 'swim') stepSwim(b, input, page, dt);
  else if (b.mode === 'slide') stepSlide(b, input, page, dt);
  else stepAir(b, input, page, dt);
  b.x = clamp(b.x, 0.5, page.width - 0.5);
  if (page.lever) scramble(b, input.move, page, dt);
  if (page.shy) nudge(b, page, dt);
  // A ball has no feet to stand against them with.
  if (page.moths && b.mode === 'ground' && b.rig.locomotion === 'roll') b.vx += 3 * drift(b) * dt;
  soak(b, page);
  rememberSafePlace(b, page);
  const wanted = b.mode === 'air' ? airPitch(b) : b.mode === 'swim' ? clamp(0.12 * b.vy, -0.35, 0.35) * b.facing : clamp(Math.atan(b.slope) * (b.rig.locomotion === 'legs' ? 0.75 : 1), -1.1, 1.1);
  // Over the top of a face it tips slowly forward.
  b.upMost = Math.max(0, b.upMost - dt);
  b.pitch = damp(b.pitch, wanted, b.mode === 'air' ? 6 : b.upMost > 0 ? 5 : 10, dt);
}

const airPitch = (b: Body) => clamp(b.vy * (b.gliding ? 0.05 : 0.018), -0.3, 0.3) * b.facing;

// ---------------------------------------------------------------- jumping

function tryJump(b: Body, page: PageDef): void {
  if (b.climbing) { kickOff(b); return; }
  if (b.mode === 'swim' || b.wet > 0.5) {
    const wings = canGlide(b.a) && b.flapsLeft > 0 && b.wet < 0.5;
    if (b.stroked < STROKE_REST && !wings) return;
    b.vy = -Math.max(wings ? Math.sqrt(2 * GRAVITY * b.a.flapHeight) : 0, STROKE);
    if (wings) b.flapsLeft--;
    if (b.mode !== 'swim') swim(b);
    b.stroked = 0; b.buffer = 0;
    emit(b, wings ? 'flap' : 'stroke', wings ? b.flapsLeft : 1);
    return;
  }
  if (b.mode === 'ground' || b.coyote > 0 || b.hopping || b.grab) {
    launch(b, Math.sqrt(2 * GRAVITY * b.a.jumpHeight * b.firm));
    b.hopping = false;
    emit(b, 'jump');
  } else if (b.flapsLeft > 0 && canGlide(b.a)) {
    // Energy adds up, so an early flap is never wasted.
    const lift = Math.sqrt(2 * GRAVITY * b.a.flapHeight);
    if (b.mode === 'slide') launch(b, 0);
    b.vy = -Math.sqrt(lift * lift + (b.vy < 0 ? b.vy * b.vy : 0));
    b.flapsLeft--; b.leapt = 0;
    emit(b, 'flap', b.flapsLeft);
  } else return;
  b.buffer = 0; b.coyote = 0;
  if (page.ceilings.length) keepUnderCeiling(b, page);
}

function launch(b: Body, speed: number): void {
  b.mode = 'air'; b.vy = -speed; b.airTime = b.leapt = 0; b.ledge = -1; b.bridging = false; b.groundTime = 0; b.grab = 0;
}

// ---------------------------------------------------------------- walking

function stepGround(b: Body, input: SimInput, page: PageDef, dt: number): void {
  const how = b.rig.locomotion;
  b.groundTime += dt; b.gliding = false;
  if (b.a.climbs && startClimb(b, input.move, page)) return;
  if (b.wet > 0.35 && b.a.density >= WATER) wade(b, input.move, page, dt);
  else if (how === 'roll') driveRoll(b, input.move, dt);
  else if (how === 'hop') { if (driveHop(b, input.move, dt)) return; }
  else driveWalk(b, input.move, dt, onThread(page, b.x));
  const before = b.x;
  moveX(b, page, b.x + b.vx * dt, b.shape.step);
  if (how === 'roll') b.roll += (b.x - before) / b.shape.radius;
  if (b.wet > 0.2 && afloat(b, input.move, page)) { b.y = Math.min(b.y, profileAt(page.ground, b.x)); return; }
  if (!stand(b, page, Math.abs(b.x - before))) return;
  if (slips(b, page)) { b.mode = 'slide'; b.vx = 0; emit(b, 'slip'); return; }
  balance(b, page, dt);
  b.settle = damp(b.settle, 0, how === 'slither' ? 9 : 16, dt);
  b.y = b.ground + b.settle;
}

const drift = (b: Body) => b.wind.fx * b.a.windFactor * DRIFT;

/** holds: it has the thread in its toes, and only whoever walks is pushed. */
function driveWalk(b: Body, move: number, dt: number, holds = false): void {
  const uphill = Math.max(0, -b.slope * Math.sign(move));
  // A long body heaving itself over an edge takes its time.
  const heave = 1 - 0.55 * clamp(Math.abs(b.settle), 0, 1);
  const pace = b.rig.locomotion === 'slither' ? 1 / Math.sqrt(1 + b.slope * b.slope) : 1 / (1 + 0.5 * uphill);
  const target = move * b.a.walkSpeed * pace * heave + (holds && move === 0 ? 0 : drift(b) * 0.5);
  const rate = move === 0 ? 15 : target * b.vx < 0 ? 18 : 10;
  b.vx = damp(b.vx, target, rate * clamp((20 / b.a.mass) ** 0.2, 0.65, 1.2), dt);
  if (move === 0 && Math.abs(b.vx) < 0.05) b.vx = 0;
}

function driveRoll(b: Body, move: number, dt: number): void {
  const top = b.a.walkSpeed, along = b.vx * Math.sign(move);
  let acc = (GRAVITY * 0.55 * b.slope) / (1 + b.slope * b.slope);
  if (move !== 0 && along < top * Math.abs(move)) acc += Math.sign(move) * (along < 0 ? 22 : 10);
  if (move === 0 && Math.abs(b.vx) < 0.5 && Math.abs(b.slope) < 0.4) { b.vx = 0; return; }
  b.vx = clamp(damp(b.vx, 0, move === 0 ? 1.1 : 0.05, dt) + acc * dt, -1.5 * top, 1.5 * top);
}

/** Crouch, spring, repeat. True when it left the ground. */
function driveHop(b: Body, move: number, dt: number): boolean {
  b.vx = damp(b.vx, drift(b) * 0.5, 16, dt);
  b.hopWait = Math.abs(move) > 0.05 ? b.hopWait + dt : 0;
  if (b.hopWait < 0.07) return false;
  b.hopWait = 0;
  launch(b, Math.sqrt(2 * GRAVITY * Math.min(0.55, 0.35 * b.a.jumpHeight)));
  b.vx = move * b.a.walkSpeed * HOP_PACE;
  b.hopping = true;
  emit(b, 'hop');
  return true;
}

/** Puts the feet down at the current x. False when there was nothing to stand on. */
function stand(b: Body, page: PageDef, moved: Tern): boolean {
  const old = b.ground;
  if (!findSupport(b, page, old, b.shape.step + 0.3, b.shape.step + 0.5)) {
    launch(b, 0);
    b.coyote = COYOTE; b.settle = 0;
    return false;
  }
  if (support.bridge && !b.bridging) emit(b, 'bridge');
  b.bridging = support.bridge;
  if (page.shades) b.ledge = stoneAt(page, b.x);
  b.ground = support.y; b.slope = support.slope; b.firm = firmness(b, page);
  const pop = old - b.ground;
  if (Math.abs(pop) > moved * (b.shape.maxSlope + 0.3) + 0.02) b.settle = clamp(b.settle + pop, -4, 4);
  return true;
}

const firmness = (b: Body, page: PageDef) => (b.ledge >= 0 || onLooseTrunk(page, b.x) || onThread(page, b.x) ? GIVE : 1);

function slips(b: Body, page: PageDef): boolean {
  return b.ledge < 0 && !b.bridging && Math.abs(profileAt(page.ground, b.x) - b.ground) < 0.3 && tooSteep(b, page, b.x);
}

/** No foothold here: steeper than this body can stand on, and the top is out of reach. */
function tooSteep(b: Body, page: PageDef, x: Tern): boolean {
  if (b.ledge >= 0) return false;
  const s = slopeAt(page.ground, x);
  return Math.abs(s) > b.shape.maxSlope && profileAt(page.ground, x) - climbTop(page.ground, x, s < 0 ? 1 : -1, b.shape.maxSlope) > b.shape.step;
}

/** Narrow ground: tall bodies on a small stance wobble, more so in a hurry. */
function balance(b: Body, page: PageDef, dt: number): void {
  if (onThread(page, b.x)) { sway(b, page, dt); return; }
  if (page.moths && dazzled(b, page, dt)) return;
  const excess = b.shape.tall - 1;
  if (excess <= 0 || !onToppleGround(page, b.x, b.ground)) { b.wobble = Math.max(0, b.wobble - 1.6 * dt); return; }
  if (b.wobble === 0) emit(b, 'wobble');
  // Grows with the square of the pace, so tiptoeing gets a body further than running.
  b.wobble += excess * (0.25 + 1.3 * (b.vx / b.a.walkSpeed) ** 2) * 1.4 * dt;
  if (b.wobble < 1) return;
  b.wobble = 1; b.mode = 'topple'; b.t = 0; b.vx = 0;
  emit(b, 'topple');
}

const onThread = (page: PageDef, x: Tern) => page.web !== undefined && x > page.web.x0 && x < page.web.x1;
/** Between two gusts it is still. */
export const gustOver = (page: PageDef, clock: number): number => { const z = page.zones.find((q) => q.kind === 'wind'); return z ? clamp((gustAt(z, clock) - 0.4) / 0.6, 0, 1) ** 2 : 0; };
/** What the wind can take hold of: the broad for their weight, the tall on narrow feet. Whoever stands still holds on. */
export const exposure = (b: Body): number => b.a.windFactor * (0.35 + b.shape.tall) * (Math.abs(b.vx) < 0.3 * b.a.walkSpeed ? STEADY : 1);
export const HOLDS = 2.3;
const STEADY = 0.6, TAKES = 0.9;
/** Out on the thread: everybody sways a little, and whoever offers the gust too much is taken. */
function sway(b: Body, page: PageDef, dt: number): void {
  const push = page.things?.calm ? 0 : gustOver(page, b.clock) * exposure(b), was = b.wobble;
  b.wobble = push > HOLDS ? b.wobble + (push - HOLDS) * TAKES * dt : damp(b.wobble, push < 0.3 ? 0 : (0.5 * push) / HOLDS, 2.5, dt);
  if (b.wobble >= 0.3 && was < 0.3) emit(b, 'wobble');
  if (b.wobble < 1) return;
  b.wobble = 1; b.mode = 'topple'; b.t = 0; b.vx = b.wind.fx < 0 ? -3 : 3; b.vy = -2;
  emit(b, 'blown', Math.sign(b.vx));
}

// ---------------------------------------------------------------- the night

/** What a whole swarm of moths does to somebody of windFactor 1, tern/s^2: mostly back where it came from, in flutters. */
const SHOVES = 50;
/** The brighter, the more; on the ground too they come at it from all sides. */
function mothsAt(b: Body, page: PageDef): number {
  const m = page.moths!, t = page.things, more = b.a.lightRadius - m.over;
  if (!t || t.moths === 0 || more <= 0 || !shines(b) || b.x < m.rect.x0 || b.x > m.rect.x1) return 0;
  return SHOVES * t.moths * (0.6 + 0.25 * more) * (b.mode === 'ground' ? 1.8 : 1) * (0.5 * Math.sin(t.clock * 2.3) + 0.35 * Math.sin(t.clock * 7.1) - 0.5);
}

/** Squares of light over what they bear that bring somebody down where it stands, and how fast. */
const DAZZLING = 1.8, BRINGS = 0.16;
/** So many of them in its face, out on the stones, that it loses its footing. True while they are at it. */
function dazzled(b: Body, page: PageDef, dt: number): boolean {
  const t = page.things, more = b.a.lightRadius - page.moths!.over, was = b.wobble;
  if (!t || t.moths < 0.6 || more < DAZZLING || !isVoid(profileAt(page.ground, b.x))) return false;
  b.wobble += t.moths * Math.min(5, more) * BRINGS * dt;
  if (was < 0.3 && b.wobble >= 0.3) emit(b, 'wobble');
  if (b.wobble < 1) return true;
  b.wobble = 1; b.mode = 'topple'; b.t = 0; b.vx = 0;
  emit(b, 'topple');
  return true;
}

/** How far the shy one gives, and how hard it pushes back. */
const YIELDS = 1.3, PUSHES = 9, LEANS = 3;
/** After so many seconds of that it breathes out, and there one goes, tern/s. */
const SIGHS = 1.6, AWAY = 9;
/** Shut, it is a soft wall on either side; open, nothing. */
function nudge(b: Body, page: PageDef, dt: number): void {
  const { rect } = page.shy!, t = page.things;
  if (!t || t.open >= 0.5 || b.y < rect.y0) return;
  const side = b.x < (rect.x0 + rect.x1) / 2 ? 1 : -1, s = b.shape, reach = Math.min(LEANS, Math.max(side === b.facing ? s.frontX : s.backX, 0.6 * (side === b.facing ? s.noseX : s.tailX))), edge = side > 0 ? rect.x0 : rect.x1;
  const deep = (b.x + side * reach - edge) * side;
  if (deep <= 0) return;
  if (deep > 0.5) b.blocked = side;
  b.vx -= side * Math.min(1.5, deep) * PUSHES * 4 * dt;
  if (b.strain > SIGHS) { b.strain = 0; b.vx = -side * AWAY; emit(b, 'wall', 3); return; }
  if (deep > YIELDS) { b.x -= side * Math.min(deep - YIELDS, 6 * dt); b.vx = side * Math.min(0, b.vx * side); }
}

// ---------------------------------------------------------------- water

/** On foot in the current: what stands fast walks on, what hardly weighs anything down there is carried along. */
function wade(b: Body, move: number, page: PageDef, dt: number): void {
  const w = waterAt(page, b.x);
  if (!w) return;
  const deep = clamp(b.y - w.rect.y0, 0.1, b.shape.height), wheel = b.rig.locomotion === 'roll' ? WHEEL_HOLD : 1;
  const hold = w.current === 0 ? 1 : clamp((wheel * b.a.mass * (1 - (WATER * b.wet) / b.a.density)) / (FOOTHOLD * Math.abs(w.current) * deep), 0, 1);
  const pace = (move * Math.min(6, b.a.walkSpeed) * (1 - 0.4 * b.wet)) / (1 + 0.5 * Math.max(0, -b.slope * Math.sign(move)));
  b.vx = damp(b.vx, pace * hold + w.current * (1 - hold) * Math.min(1, deep), 7, dt);
  b.strain = move !== 0 && b.vx * Math.sign(move) < 0.3 ? b.strain + dt : Math.max(0, b.strain - 2 * dt);
}

/** How dense the water is around its middle. */
const around = (w: NonNullable<ReturnType<typeof waterAt>>, b: Body) => densityAt(w, b.y - b.shape.height / 2);
/** Does the water lift it off the ground? What floats, a snake on its way, and whoever the current has worn out. */
function afloat(b: Body, move: number, page: PageDef): boolean {
  const { density } = b.a, w = waterAt(page, b.x);
  if (b.strain > TIRED && w?.current) { swim(b); b.swept = true; b.strain = 0; b.vy = -2; emit(b, 'slip'); return true; }
  if (b.wet < density / (w ? around(w, b) : WATER) && !(snakesAlong(b, move, page) && b.wet > SNAKE_SWIMS)) return false;
  swim(b);
  return true;
}
/** Share of it that must be wet. */
const SNAKE_SWIMS = 0.36;
/** In still water what sinks goes along the bottom, snake or not. */
const snakesAlong = (b: Body, move: number, page: PageDef) => b.rig.locomotion === 'slither' && b.a.density < 1.2 && Math.abs(move) > 0.05 && waterAt(page, b.x)?.current !== 0;

function swim(b: Body): void {
  b.mode = 'swim'; b.gliding = false; b.bridging = false; b.hopping = false; b.blown = false; b.ledge = -1; b.settle = 0; b.airTime = 0; b.groundTime = 0; b.hopWait = 0;
  if (b.a.density < WATER) b.flapsLeft = b.a.flaps;
}

function stepSwim(b: Body, input: SimInput, page: PageDef, dt: number): void {
  const w = waterAt(page, b.x), { move } = input, { density } = b.a;
  if (!w || b.wet === 0) { launch(b, -b.vy); b.swept = false; return stepAir(b, input, page, dt); }
  const snake = snakesAlong(b, move, page), rho = b.swept ? 0.9 : snake ? Math.min(density, 0.8) : density, water = around(w, b);
  // Under the surface it paddles in vain.
  const oars = b.shape.paddle * (rho < water ? 1 : 0.4), power = b.swept ? 0 : w.current === 0 ? Math.max(WRIGGLE, oars) : oars;
  b.vx = damp(b.vx, move * power + w.current * (b.swept ? 1.2 : 1), 2.6 * Math.min(1, water / rho), dt);
  b.vy = clamp(damp(b.vy + GRAVITY * (1 - (water * b.wet) / rho) * dt, 0, 1.2 + 2.8 * b.wet, dt), -12, 12);
  if (move !== 0 && power > 0 && (b.hopWait += dt) > PADDLE_BEAT) { b.hopWait = 0; emit(b, 'stroke'); }
  if (!b.swept) b.out = Math.max(b.out, b.x - w.rect.x0);
  // Paddling as hard as it can and not getting on.
  b.strain = !b.swept && move !== 0 && b.vx * Math.sign(move) < 0.4 ? b.strain + dt : Math.max(0, b.strain - dt);
  // Still water only gives it back what it pushed with.
  if (b.strain > TIRED) { b.strain = 0; b.swept = w.current !== 0; if (!b.swept) b.vx = -2.5 * Math.sign(move); emit(b, 'slip'); }
  moveX(b, page, b.x + b.vx * dt, b.shape.catchUp);
  b.y += b.vy * dt;
  if (page.ceilings.length) keepUnderCeiling(b, page);
  if (!findSupport(b, page, b.y, b.shape.step + 0.3, 0.02) || b.y < support.y - 1e-3) { b.y = Math.min(b.y, profileAt(page.ground, b.x)); return; }
  const deep = support.y - w.rect.y0, floats = rho < water && deep > (snake ? 0.8 * SNAKE_SWIMS : rho / water - 0.04) * b.shape.height;
  if (floats && !b.swept || b.swept && deep > Math.max(0.25, 0.08 * b.shape.height)) { b.y = support.y; b.vy = Math.min(0, b.vy); return; }
  b.mode = 'ground'; b.vy = 0; b.ground = support.y; b.slope = support.slope; b.settle = clamp(b.y - support.y, 0, 3); b.swept = false; b.flapsLeft = b.a.flaps;
  // Back where it started.
  if (b.x < (w.rect.x0 + w.rect.x1) / 2) { if (b.out > 3) emit(b, 'slip'); b.out = 0; }
}

function soak(b: Body, page: PageDef): void {
  const w = waterAt(page, b.x), was = b.wet, wet = w ? clamp((b.y - w.rect.y0) / b.shape.height, 0, 1) : 0;
  b.wet = wet < 0.02 ? 0 : wet;
  if (was > 0 && b.wet === 0) b.strain = 0;
  if (was === 0 && b.wet > 0) emit(b, 'splash', Math.max(Math.abs(b.vx) * 0.5, b.vy)); else if (was > 0 && b.wet === 0) emit(b, 'surface');
  if (b.mode === 'air' && !b.grab && b.wet > 0.12) { swim(b); b.y = Math.min(b.y, profileAt(page.ground, b.x)); }
  if (b.mode === 'swim') b.ground = b.y;
}

// ---------------------------------------------------------------- climbing

/** Squares per second up a face before the resin takes its part. The heavy are slower, but not so slow that it is only waiting. */
const climbSpeed = (a: Abilities) => clamp( 4.4 * (10 / a.mass) ** 0.33, 2.7, 5);

function cling(b: Body, face: number, up: Tern): boolean {
  b.climbing = true; b.face = face; b.up = b.upMost = up; b.mode = 'ground'; b.facing = 1; b.ledge = -1; b.settle = 0; b.strain = 0; b.airTime = 0;
  b.gliding = false; b.hopping = false; b.blown = false; b.bridging = false; b.blocked = 0; b.flapsLeft = b.a.flaps; b.firm = 1;
  return true;
}
/** At the foot of a face, or over its top edge on the way down. */
function startClimb(b: Body, move: number, page: PageDef): boolean {
  const g = page.ground;
  if (move > 0.05) { const f = faceAt(g, b.x - 0.05, b.x + 0.3, b.shape.step); return f >= 0 && Math.abs(g[f]![1] - b.ground) < (page.tree ? 2 : 1) && cling(b, f, 0); }
  if (move < -0.05) for (let i = 1; i < g.length; i++) { const x = g[i]![0]; if (b.x >= x && b.x < x + 0.3 && faceAt(g, g[i - 1]![0], g[i - 1]![0], 1.5) === i - 1) return cling(b, i - 1, g[i - 1]![1] - g[i]![1] - 0.05); }
  return false;
}
function catchFace(b: Body, page: PageDef, f = faceAt(page.ground, b.x - 0.2, b.x + b.shape.frontX + 0.2, 0)): boolean {
  if (f < 0) return false;
  const lo = page.ground[f]!, up = lo[1] - b.y;
  if (up < 0.1 || up > lo[1] - page.ground[f + 1]![1] - 0.2) return false;
  emit(b, 'grab');
  return cling(b, f, up);
}

/** Along the face, up or down. Where resin runs, standing still is sinking. */
function stepClimb(b: Body, input: SimInput, page: PageDef, dt: number): void {
  const lo = page.ground[b.face]!, hi = page.ground[b.face + 1]!, high = lo[1] - hi[1], { move } = input, slide = resinAt(page, b.x, b.y), v = climbSpeed(b.a);
  b.up += (move > 0 ? Math.max(0.3 * move, v * move - slide) : 0.8 * v * move - slide) * dt;
  b.upMost = Math.max(b.upMost, b.up); b.facing = 1; b.groundTime += dt;
  const over = b.up >= high, x = lo[0] + (hi[0] - lo[0]) * clamp(b.up / high, 0, 1), y = lo[1] - clamp(b.up, 0, high);
  b.x += clamp(x - b.x, -8 * dt, 8 * dt); b.y += clamp(y - b.y, -12 * dt, 12 * dt);
  b.vx = (b.x - b.px) / dt; b.vy = (b.y - b.py) / dt; b.ground = b.y;
  const n = b.contactX.length, half = Math.max(0.5, b.shape.frontX), steep = Math.min(1.4, Math.atan2(high, hi[0] - lo[0]));
  for (let i = 0; i < n; i++) {
    const u = b.up + b.rig.contacts[i]! * b.rig.facing, cx = u < 0 ? lo[0] + u : u > high ? hi[0] + u - high : lo[0] + ((hi[0] - lo[0]) * u) / high;
    b.contactX[i] = cx; b.contactY[i] = u < 0 || u > high ? profileAt(page.ground, cx) : lo[1] - u; b.contactOn[i] = 1;
  }
  b.pitch = damp(b.pitch, -steep * clamp(0.5 + (0.5 * Math.min(b.up, high - b.up)) / half, 0, 1), 9, dt);
  if (!over && b.up > 0) return;
  // Caught just under the edge: first all the way in to it.
  if (over && x - b.x > 0.1) { b.up = high; return; }
  b.climbing = false; b.face = -1; b.vy = 0; b.slope = 0;
  // Out over the edge, or back at the foot of it.
  b.x = over ? hi[0] + 0.02 : lo[0] - 0.02; b.y = b.ground = over ? hi[1] : profileAt(page.ground, b.x); b.vx = over ? 0.3 * b.a.walkSpeed : 0;
  if (!over && b.upMost > 1.5) emit(b, 'slip');
  b.upMost = over ? 0.6 : 0;
}
/** Lets go with a kick, out from the wood. */
function kickOff(b: Body): void {
  b.climbing = false; b.face = -1; b.buffer = 0;
  launch(b, Math.sqrt(2 * GRAVITY * Math.min(1.2, b.a.jumpHeight)));
  b.vx = -3; b.upMost = 0.3;
  emit(b, 'jump');
}

/** Down by the end of the pressed trunk the path is a wall. Whoever keeps pushing finds a hold in the bark. */
function scramble(b: Body, move: number, page: PageDef, dt: number): void {
  const l = page.lever!;
  if (b.x < l.near || b.x > l.pivot || move > -0.05) { b.strain = 0; return; }
  if (b.blocked < 0) b.strain += dt; else if (!b.hopping && b.groundTime > 0.2) b.strain = 0;
  if (b.strain < SCRAMBLE || b.grab) return;
  b.strain = 0; b.mode = 'air'; b.airTime = 0; b.vy = 0; b.hopping = false; b.grab = -1; b.grabX = l.near - 0.4; b.grabY = profileAt(page.ground, b.grabX);
  emit(b, 'grab');
}

// ---------------------------------------------------------------- hurled by the sleeper

/** Off in a high arc to the last safe place. */
export function hurl(b: Body): void {
  if (b.mode === 'ink' || b.hurled >= 0) return;
  b.mode = 'air'; b.hurled = 0; b.blown = true; b.gliding = false; b.climbing = false; b.grab = 0; b.hopping = false; b.bridging = false; b.blocked = 0; b.wobble = 0; b.ledge = -1; b.settle = 0; b.airTime = 0; b.groundTime = 0;
  b.inkFrom.x = b.x; b.inkFrom.y = b.y; b.inkTo.x = b.safe.x; b.inkTo.y = b.safe.y;
  emit(b, 'blown', Math.sign(b.safe.x - b.x));
}
function stepHurled(b: Body, page: PageDef, dt: number): void {
  const { inkFrom: a, inkTo: z } = b, far = Math.abs(z.x - a.x);
  b.hurled = Math.min(1, b.hurled + dt / Math.max(0.9, far / 27)); b.airTime += dt;
  const k = b.hurled;
  b.x = lerp(a.x, z.x, k); b.y = lerp(a.y, z.y, k) - (3 + 0.12 * far) * 4 * k * (1 - k);
  b.vx = (b.x - b.px) / dt; b.vy = (b.y - b.py) / dt;
  b.pitch = damp(b.pitch, 0.9 * Math.sin(5 * b.airTime) * (1 - k), 8, dt);
  if (k < 1) return;
  b.hurled = -1; b.mode = 'ground'; b.blown = false; b.vx = b.vy = 0; b.y = b.ground = profileAt(page.ground, b.x); b.slope = 0; b.airTime = 0; b.flapsLeft = b.a.flaps; b.facing = 1;
  emit(b, 'land', 9);
}

// ---------------------------------------------------------------- support

const support = { y: 0, slope: 0, bridge: false };
const gap: Gap = { x0: 0, x1: 0, y0: 0, y1: 0 };
const ptX = new Float64Array(96), ptY = new Float64Array(96);

/** The lit stone at x, or -1. */
function stoneAt(page: PageDef, x: Tern): number {
  for (let i = page.shades ? page.shades.length - 1 : -1; i >= 0; i--) { const l = page.ledges[i]!; if (x >= l.x0 && x <= l.x1 && l.y < VOID) return i; }
  return -1;
}
/** The ground, and the stones that are there: under those is nothing, so one can lie across two of them. */
export function floorAt(page: PageDef, x: Tern): Tern { const i = stoneAt(page, x); return i < 0 ? profileAt(page.ground, x) : page.ledges[i]!.y; }

function surface(b: Body, page: PageDef, x: Tern): Tern {
  const g = floorAt(page, x);
  if (b.ledge < 0 || page.shades) return g;
  const l = page.ledges[b.ledge]!;
  return x >= l.x0 && x <= l.x1 && l.y < g ? l.y : g;
}

/**
 * Rests the body on the ground like a plank with feet: the highest line between any contact behind the centre of
 * mass and any contact ahead of it. Ground further than up/down from yref, plus the slope it can stand on, is out of reach.
 */
function findSupport(b: Body, page: PageDef, yref: Tern, up: Tern, down: Tern): boolean {
  // A tilted body covers less ground.
  const c = b.rig.contacts, dir = b.facing * b.rig.facing * Math.cos(b.pitch);
  const g0 = surface(b, page, b.x);
  // Nobody steps down onto a sheer face.
  const under = g0 >= yref - up && g0 <= yref + down && !(g0 > yref + 0.5 && Math.abs(slopeAt(page.ground, b.x)) > SHEER);
  let n = 0, lo = 0, hi = 0;
  for (let i = 0; i < c.length; i++) {
    const cx = c[i]! * dir, g = surface(b, page, b.x + cx);
    // No leaning on top of a wall: what is up there is only reached by climbing it.
    const lean = wallBetween(page.ground, b.x, b.x + cx) ? 0 : Math.min(2.1, b.shape.maxSlope) * Math.abs(cx);
    const on = !isVoid(g) && !(page.lever && b.x > page.lever.near && b.x + cx < page.lever.near) && g >= yref - up - lean && g <= yref + down + lean && !tooSteep(b, page, b.x + cx) && !(b.ledge >= 0 && g < page.ledges[b.ledge]!.y - 0.1 && Math.abs(slopeAt(page.ground, b.x + cx)) > SHEER) && !(page.giant && b.ledge >= 0 && g > page.ledges[b.ledge]!.y + 0.5);
    b.contactX[i] = b.x + cx; b.contactY[i] = on ? g : yref; b.contactOn[i] = on ? 1 : 0;
    if (!on || n >= 48) continue;
    ptX[n] = cx; ptY[n++] = g;
    lo = Math.min(lo, cx); hi = Math.max(hi, cx);
  }
  for (const v of page.ground) {
    const vx = v[0] - b.x;
    if (n >= 96 || vx <= lo || vx >= hi || isVoid(v[1]) || v[1] < yref - up) continue;
    ptX[n] = vx; ptY[n++] = v[1] + b.shape.belly;
  }
  support.bridge = false;
  support.y = under ? g0 : Infinity;
  support.slope = under && b.ledge < 0 ? slopeAt(page.ground, b.x) : 0;
  for (let i = 0; i < n; i++) {
    if (ptX[i]! >= 0) continue;
    for (let j = 0; j < n; j++) {
      if (ptX[j]! <= 0) continue;
      const s = (ptY[j]! - ptY[i]!) / (ptX[j]! - ptX[i]!), y = ptY[i]! - s * ptX[i]!;
      if (y < support.y - 0.02 && y >= yref - up) { support.y = y; support.slope = s; }
    }
  }
  if (b.rig.locomotion === 'slither') hug(b, under ? g0 : Infinity);
  if (isVoid(g0) && bridges(b, page, yref, up, down)) return true;
  return support.y < Infinity;
}

/** A snake bends: its middle follows the average of what it lies on, never below the ground right under it. */
function hug(b: Body, under: Tern): void {
  const c = b.contactX;
  let n = 0, sx = 0, sy = 0, sxx = 0, sxy = 0;
  for (let i = 0; i < c.length; i++) {
    if (!b.contactOn[i]) continue;
    const x = c[i]! - b.x, y = b.contactY[i]!;
    n++; sx += x; sy += y; sxx += x * x; sxy += x * y;
  }
  const spread = n * sxx - sx * sx;
  if (support.y === Infinity || spread < 0.01) return;
  const slope = (n * sxy - sx * sy) / spread, middle = (sy - slope * sx) / n;
  support.slope = slope;
  support.y = Math.min(middle, under);
}

/** A body at least as long as the hole holds itself stiff and walks across. A big wheel dips into it. */
function bridges(b: Body, page: PageDef, yref: Tern, up: Tern, down: Tern): boolean {
  gapAt(page.ground, b.x, gap);
  if (gap.x1 - gap.x0 > b.shape.span || Math.abs(gap.y0 - gap.y1) > b.shape.step + 0.5) return false;
  const near = Math.min(b.x - gap.x0, gap.x1 - b.x), r = b.rig.bounds.w / 2;
  const dip = b.rig.locomotion === 'roll' ? r - Math.sqrt(Math.max(0, r * r - near * near)) : 0;
  const s = (gap.y1 - gap.y0) / (gap.x1 - gap.x0), y = gap.y0 + s * (b.x - gap.x0) + dip;
  if (y < yref - up || y > yref + down) return false;
  support.y = y; support.slope = s; support.bridge = true;
  return true;
}

// ---------------------------------------------------------------- walls

/** Moves sideways unless something is in the way. `reach`: height the feet can take on the way. */
function moveX(b: Body, page: PageDef, nx: Tern, reach: Tern): void {
  const dir = Math.sign(nx - b.x);
  if (dir === 0) { b.blocked = 0; return; }
  const ahead = (dir === b.facing ? b.shape.frontX : b.shape.backX) * (b.mode === 'air' ? 1 : Math.cos(b.pitch));
  // Hands that stick go right up to the wall.
  if (b.a.climbs && b.mode === 'ground' && dir > 0 && faceAt(page.ground, b.x, nx + ahead, b.shape.step) >= 0) { b.x = nx; b.blocked = 0; return; }
  const wall = hitsWall(b, page, nx, dir, ahead, reach) || hitsWall(b, page, nx, dir, 0, reach);
  if (!wall && !hitsCeiling(b, page, nx, dir)) { b.x = nx; b.blocked = 0; return; }
  if (b.blocked === 0) emit(b, wall ? 'wall' : 'ceiling', Math.abs(b.vx));
  b.blocked = dir > 0 ? 1 : -1;
  // A ball bounces a little, everything else just stops.
  b.vx = b.rig.locomotion === 'roll' && Math.abs(b.vx) > 2 ? -0.25 * b.vx : 0;
}

function hitsWall(b: Body, page: PageDef, nx: Tern, dir: number, ahead: Tern, reach: Tern): boolean {
  const old = surface(b, page, b.x + dir * ahead), g = surface(b, page, nx + dir * ahead);
  const air = b.mode === 'air' || b.mode === 'swim';
  // A wall is as high as it stands: neither tilting nor straightening up gets a body past it.
  if (!air && ahead > 0 && b.ledge < 0 && wallBetween(page.ground, b.x, nx + dir * ahead) > reach) return true;
  // In the air a slope only stops the middle of the body: wings brush along it.
  if (g >= old || air && ahead > 0 && old - g < 0.3) return false;
  const base = air ? b.y : Math.min(old, b.ground + b.slope * dir * ahead);
  const allowed = air ? 0.1 : b.shape.maxSlope * Math.abs(nx - b.x) + 1e-6;
  if (base - g <= allowed) return false;
  return base - climbTop(page.ground, nx + dir * ahead, dir, b.shape.maxSlope) > reach;
}

function hitsCeiling(b: Body, page: PageDef, nx: Tern, dir: number): boolean {
  if (!page.ceilings.length) return false;
  const reach = dir === b.facing ? b.shape.noseX : b.shape.tailX;
  const now = ceilingOver(page, Math.min(b.x, b.x + dir * reach), Math.max(b.x, b.x + dir * reach));
  const then = ceilingOver(page, Math.min(nx, nx + dir * reach), Math.max(nx, nx + dir * reach));
  return then > now && headY(b) < then;
}

// Three squares counted on the sheet are 3.3 with the thickness of the line, and must fit under three squares.
const headY = (b: Body) => (b.mode === 'air' ? b.y : b.ground) - b.shape.height + Math.min(0.35, 0.12 * b.shape.height);

function keepUnderCeiling(b: Body, page: PageDef): void {
  const front = b.facing > 0 ? b.shape.noseX : b.shape.tailX, back = b.facing > 0 ? b.shape.tailX : b.shape.noseX;
  const low = ceilingOver(page, b.x - back, b.x + front) - headY(b);
  if (low <= 0 || b.vy >= 0) return;
  emit(b, 'bonk', -b.vy);
  b.y = Math.min(b.y + low, Math.max(b.y, b.ground)); b.vy = 0;
}

// ---------------------------------------------------------------- air

function stepAir(b: Body, input: SimInput, page: PageDef, dt: number): void {
  b.airTime += dt;
  if (b.grab) return heave(b, input, page, dt);
  if (b.a.climbs && b.upMost === 0 && input.move > 0.05 && catchFace(b, page)) return;
  glide(b, input.hold);
  if (!b.gliding) b.leapt += dt;
  steerAir(b, input.move, dt);
  fallOrRise(b, dt);
  const y0 = b.y;
  moveX(b, page, b.x + b.vx * dt, b.shape.catchUp);
  b.y += b.vy * dt;
  const g = profileAt(page.ground, b.x);
  if (b.vy < 0 && !isVoid(g) && b.y > g) b.y = lerp(b.y, g, 0.3);
  if (page.ceilings.length) keepUnderCeiling(b, page);
  if (b.vy >= 0 && !grabEdge(b, input.move, page) && !skimSlope(b, page, dt)) land(b, page, y0);
  if (b.mode === 'air' && !b.grab && b.y > b.safe.y + INK_DEPTH && (isVoid(g) || page.web && b.y > g + 2)) { emit(b, 'fall'); toInk(b); }
}

/** Vertical speed a glider settles at here. Negative rises. */
const glideSpeed = (b: Body) => Math.max(-13, sinkSpeed(b.a) + b.wind.fy * AIR_SPEED * b.a.windFactor);

function glide(b: Body, hold: boolean): void {
  const open = hold && canGlide(b.a) && !b.hopping && !b.blown && b.vy > glideSpeed(b) - 0.5;
  if (open && !b.gliding) emit(b, 'glide');
  b.gliding = open;
}

function steerAir(b: Body, move: number, dt: number): void {
  const push = drift(b) * (b.gliding ? SAIL : 1);
  if (b.blown) { if (push !== 0) b.vx = damp(b.vx, push, 5, dt); return; }
  // No finger on the glass: keep flying the way it was thrown.
  if (move === 0 && push === 0) return;
  const top = b.gliding ? Math.max(1.1 * b.a.walkSpeed, GLIDER_AIR_SPEED) : b.a.walkSpeed * (b.hopping ? HOP_PACE : 1);
  const want = move === 0 ? b.vx : move * Math.max(top, b.vx * Math.sign(move)) + push;
  b.vx = damp(b.vx, move === 0 ? push : want, move === 0 ? 0.8 : b.rig.locomotion === 'roll' ? 2.5 : 5, dt);
  if (Math.abs(push) > (b.gliding ? GLIDER_AIR_SPEED : top)) { b.blown = true; emit(b, 'blown', Math.sign(push)); }
}

function fallOrRise(b: Body, dt: number): void {
  if (b.gliding) { b.vy = damp(b.vy, glideSpeed(b), 5, dt); return; }
  // Closed bodies feel a little of the updraft too.
  let g = Math.max(12, GRAVITY + 0.12 * b.wind.fy * b.a.windFactor);
  if (Math.abs(b.vy) < HANG_SPEED && !b.hopping) g *= HANG_GRAVITY;
  else if (b.vy > 0) g *= FALL_GRAVITY;
  b.vy = Math.min(MAX_FALL, b.vy + g * dt);
}

/** Open wings on a slope too steep to stand on: it sinks along it and waits for the next gust instead of tumbling down. */
function skimSlope(b: Body, page: PageDef, dt: number): boolean {
  if (!b.gliding || b.y < profileAt(page.ground, b.x) || !tooSteep(b, page, b.x)) return false;
  const s = slopeAt(page.ground, b.x);
  b.vx = 0;
  // Along a sheer face it slides down where it is; the smallest step in would be a leap up or down.
  if (Math.abs(s) > SHEER) { b.x += (b.y - profileAt(page.ground, b.x)) / s; return true; }
  b.x = b.px + (b.vy * dt) / s;
  b.y = profileAt(page.ground, b.x);
  return true;
}

function land(b: Body, page: PageDef, y0: Tern): void {
  b.ledge = -1;
  for (let i = 0; i < page.ledges.length; i++) {
    const l = page.ledges[i]!;
    if (b.x >= l.x0 && b.x <= l.x1 && y0 <= l.y + 0.01 && b.y >= l.y) { b.ledge = i; break; }
  }
  if (!findSupport(b, page, b.y, b.shape.catchUp + 0.1, Infinity) || b.y < support.y) { b.ledge = -1; return; }
  const speed = b.vy;
  b.mode = 'ground'; b.vy = 0; b.ground = support.y; b.slope = support.slope; b.firm = firmness(b, page);
  // Only a scramble over an edge starts below the surface; an ordinary landing stops dead on it.
  b.settle = clamp(Math.min(b.y, y0) - b.ground, 0, 3);
  b.bridging = support.bridge; b.gliding = false; b.groundTime = 0; b.blown = false; b.grab = 0;
  // What sticks does not slide off a wall it lands on.
  if (b.a.climbs && b.ledge < 0 && catchFace(b, page, wallUnder(page.ground, b.x))) return;
  if (slips(b, page)) { b.mode = 'slide'; b.y = b.ground; b.settle = 0; if (Math.abs(b.slope) > SHEER) b.vx = 0; emit(b, 'slip'); return; }
  b.airTime = 0; b.flapsLeft = b.a.flaps;
  emit(b, b.hopping ? 'hop' : 'land', speed);
  if (b.shape.tall > 1 && onToppleGround(page, b.x, b.ground)) b.wobble += Math.min(0.5, (b.shape.tall - 1) * 0.1 * speed * 0.6);
  b.hopping = false;
}

/** A near miss is a hit: when the front feet reach the edge, the body pulls itself over it. */
function grabEdge(b: Body, move: number, page: PageDef): boolean {
  if (b.blown) return false;
  const side = Math.abs(move) > 0.05 ? Math.sign(move) : Math.abs(b.vx) > 0.3 ? Math.sign(b.vx) : b.facing;
  const here = floorAt(page, b.x), front = side === b.facing ? b.shape.frontX : b.shape.backX;
  const reach = wallBetween(page.ground, b.x, b.x + side * front) ? Math.max(b.shape.grip, front) : b.shape.grip, x = b.x + side * reach, g = floorAt(page, x);
  if (isVoid(g) || here < g + b.shape.step || b.y < g || b.y > g + b.shape.catchUp || tooSteep(b, page, x)) return false;
  b.grabX = x; b.grabY = g; b.grab = side > 0 ? 1 : -1; b.vy = 0; b.gliding = false; b.hopping = false;
  emit(b, 'grab');
  return true;
}

/** Up first, then in. Steering away or jumping lets go. */
function heave(b: Body, input: SimInput, page: PageDef, dt: number): void {
  const side = b.grab;
  if (input.move * side < -0.05) { b.grab = 0; return; }
  b.vx = side * Math.max(HEAVE_IN, 1.6 * Math.abs(b.grabX - b.x));
  const nx = b.x + b.vx * dt, g = floorAt(page, nx), over = g < b.grabY + 0.5;
  b.y = Math.max(over ? Math.min(b.grabY, g) : b.grabY, b.y - HEAVE_UP * dt);
  if (isVoid(g) || b.y <= g + 0.02) b.x = nx;
  if (over && b.y <= g + 0.02) land(b, page, b.y);
}

function stepSlide(b: Body, input: SimInput, page: PageDef, dt: number): void {
  const s = slopeAt(page.ground, b.x), len = Math.sqrt(1 + s * s);
  const lift = input.hold && canGlide(b.a) && glideSpeed(b) < 0;
  if (lift || Math.abs(s) <= b.shape.maxSlope || isVoid(profileAt(page.ground, b.x))) {
    if (lift) { launch(b, 0.5); b.gliding = true; emit(b, 'glide'); return; }
    b.mode = 'ground'; b.settle = 0; b.airTime = 0; b.flapsLeft = b.a.flaps;
    emit(b, 'land', Math.abs(b.vx));
    return;
  }
  const top = 16 / Math.max(3.2, Math.abs(s));
  b.vx = clamp(b.vx + ((GRAVITY * 0.6 * s) / len / len) * dt, -top, top);
  b.x += b.vx * dt;
  b.ground = profileAt(page.ground, b.x); b.settle = 0; b.slope = s;
  b.y = b.ground;
}

// ---------------------------------------------------------------- ink

function rememberSafePlace(b: Body, page: PageDef): void {
  for (const c of page.checkpoints)
    if ((b.px < c.x) !== (b.x < c.x)) { b.safe.x = c.x; b.safe.y = c.y; }
}

export function toInk(b: Body): void {
  b.mode = 'ink'; b.t = 0; b.vx = 0; b.vy = 0; b.wobble = 0; b.gliding = false; b.bridging = false; b.blocked = 0; b.blown = false; b.hopping = false; b.grab = 0; b.swept = false; b.climbing = false; b.face = -1; b.wet = 0;
  b.inkFrom.x = b.x; b.inkFrom.y = b.y; b.inkTo.x = b.safe.x; b.inkTo.y = b.safe.y;
}

/** falls: there is nothing beside the thread. */
function stepTopple(b: Body, dt: number, falls = false): void {
  b.t = Math.min(1, b.t + dt / TOPPLE_TIME);
  b.pitch = b.facing * 1.45 * b.t * b.t;
  if (falls) { b.vy += GRAVITY * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.pitch = Math.sign(b.vx) * 2.2 * b.t; }
  if (b.t === 1) toInk(b);
}

function stepInk(b: Body, dt: number): void {
  b.t = Math.min(1, b.t + dt / INK_TIME);
  const k = easeInOut(b.t);
  b.x = lerp(b.inkFrom.x, b.inkTo.x, k); b.y = lerp(b.inkFrom.y, b.inkTo.y, k);
  b.pitch = damp(b.pitch, 0, 12, dt);
  if (b.t < 1) return;
  b.mode = 'ground'; b.ground = b.y; b.settle = 0; b.slope = 0; b.ledge = -1; b.airTime = 0; b.groundTime = 0;
  b.coyote = 0; b.buffer = 0; b.flapsLeft = b.a.flaps; b.facing = 1;
  emit(b, 'return');
}
