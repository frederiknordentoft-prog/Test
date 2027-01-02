// Brings a rig to life on top of the simulated body. The simulation decides where the creature is; this decides how that looks.
import { clamp, damp, easeInOut, lerp, smooth, spring } from '../core/math';
import type { Abilities, Limb, Personality, Rig, Tern } from '../core/types';
import { floorAt, type Body } from '../sim/body';
import { profileAt, type PageDef } from '../sim/page';
import { isVoid, SHEER, slopeAt, wallBetween, wallUnder } from '../sim/terrain';
import { Dusk } from './dusk';
import { Face } from './face';
import { Legs, type Footfall, type Ground, type Stance } from './legs';
import { Mind } from './mind';
import { Pose, STRIDE, wrap } from './skeleton';
import { Soft, type Motion } from './soft';
import { Spine } from './spine';

const TAU = 6.2831853;
const PATCHES = 12;
const LEAP = 0.62;
/** What a snake on a face has under it: there the ground itself is the measure. */
const LEVEL: Ground = () => 0;
/** So high over the ground a hind end begins to draw together that has no room below. */
const ROUND = 1.5;
/** Seconds a limb takes to go white and crumble, the picture of one body to slide into that of the next, and a limb to run back. */
const CRUMBLES = 0.26, MELTS = 0.24, FLOWS = 1.6;
/** What another body takes over as it is. */
const CARRIED = ['mx', 'my', 'vel', 'swim', 'sink', 'work', 'soft_', 'still', 'awake', 'pull', 'felt', 'heed', 'soaked', 'drenched', 'dripped', 'time', 'dir', 'flip', 'flipFrom', 'vx', 'ax', 'exert', 'glide', 'push', 'pushY', 'taps', 'spin', 'effort', 'rollWas', 'stretch', 'slump', 'slipped', 'bare', 'ink'] as const;

/** Threads of resin one body can draw at a time. */
export const THREADS = 6;

/** Takes the creature out of the simulation's hands: used while it is still a drawing. */
export type Stage = {
  on: boolean;
  /** World position of the ground point, size, and which way it is seen: -1..1 along the nose, crossing 0 as the paper turns. */
  x: Tern; y: Tern; scale: number; dir: number;
  /** Turn about the middle of the body, radians on screen. */
  turn: number;
  /** 0 = exactly as drawn, 1 = fully alive. */
  alive: number;
  /** How far the paper has let go (0..1, nose first), and how high it then is over the sheet, tern. */
  peel: number; height: Tern;
  /** Extra swelling of the body, 0.04 = 4 %. */
  breath: number;
  /** Feet that may take the ground, and how far the body still hangs over it. */
  feet: number; hover: Tern; tilt: number;
  /** 0: still in the light of the reader's room. 1: out in the world, in its light. */
  abroad: number;
};

/** One limb that is going, or coming back. */
export type Shed = { /** Per vertex: how much of it is that limb, and how far out on it, 0..1. */ share: Float32Array; out: Float32Array; t: number; seconds: number; /** 1 going, -1 coming back. */ way: 1 | -1 };

export class Animator {
  /** Interleaved world-space vertices, STRIDE floats each: see skeleton.ts. */
  readonly verts: Float32Array;
  readonly count: number;
  /** Shadows where the body meets the ground: x, y, half width, strength per entry. */
  readonly patches = new Float32Array(4 * PATCHES); patchCount = 0;
  /** Resin that still holds a foot that has let go: from x, y to x, y, and how thick, per entry. */
  readonly threads = new Float32Array(5 * THREADS); threadCount = 0;
  /** The page it is on, if the animation is to know about water, breath and floors that move. */
  private page: PageDef | null = null; readonly face = new Face(); private mx = 0; private my = 0; private wasX = 0; private wasY = 0;
  /** Speed along the ground, screen sense. In water 0..1, sinking, how hard it paddles, on tiptoe, afraid to move, seconds. */
  private vel = 0; private swim = 0; private sink = 0; private work = 0; private soft_ = 0; private still = 0; private awake = -1;
  /** Current and breath that pull at it, along the nose, -1..1. The floor under it: its speed down, and where that was felt. */
  private pull = 0; private felt = 0; private feltX = 0; private feltY = 0; private heed = 0; private soaked = false; private drenched = false; private dripped = 0;
  readonly mind: Mind;
  readonly stage: Stage = { on: false, x: 0, y: 0, scale: 1, dir: 1, turn: 0, alive: 1, peel: 1, height: 0, breath: 0, feet: 99, hover: 0, tilt: 0, abroad: 0 };
  /** Feet that came down during the last update. Bodies without legs report their landings here too. */
  steps: readonly Footfall[] = []; stepCount = 0;
  /** 0 whole .. 1 gone: it runs back onto the paper as ink, towards `sheet` (world position). Set both before every update(); any order of values works. */
  dissolve = 0; readonly sheet = { x: 0, y: 0 };
  /** How much of the paper has soaked away, and how much of the drawn ink is still in its lines: the rest of it runs. */
  bare = 0; ink = 1;
  /** What is rubbed out of it right now, or flows back; `fresh` until the view has seen it begin. */
  shed: Shed | null = null; fresh = false; /** The hand touched it and got no more than crumbs; whoever draws them takes it. */ grazed = false; /** What the night does to it. */ readonly dusk = new Dusk();
  /** How much of its tail end lost its legs: it drags on the ground, the head end or the hind end, radians and how far it sinks. */
  private drag = { turn: 0, drop: 0, k: 0 }; private maimed = false;
  /** What the picture still differs by from the body this one came out of, per vertex. */
  private melt: Float32Array | null = null; private melts = -1;
  /** Strength of a landing that nobody has seen yet, 0..1.5: dust flies. And how many drops it shakes off: 1 dust or ink, 2 water. */
  thud = 0; spray = 0;
  /** Lies like this, radians on screen about the middle of its body: whoever is part of a heap. */
  tumble = 0;
  /** Counts the poses, so that one that has been handed to the graphics card is not handed over again. */
  stamp = 0;
  /** +1 or -1: does the world show the drawing as drawn, or mirrored. */
  hand = 1;
  /** 0..1 in the middle of a turn, when the paper is seen from its edge. */
  edge = 0;
  /** World position of the eyes (or the head end). */
  eyeX = 0; eyeY = 0;

  private pose: Pose; private legs: Legs; private soft: Soft; private spine: Spine | null = null;
  private owner: Int16Array;
  /** Per vertex of a snake: how much of it lies along the spine. */
  private spineShare = new Float32Array(0); private readonly bent = new Float32Array(4);
  /** Per vertex: which foot's sole it belongs to, and how much. */
  private footOf: Uint8Array; private flatness: Float32Array;
  private body: Body | null = null; private ground: Ground = () => 0;
  private s: Stance;
  private m: Motion = { x: 0, y: 0, vx: 0, vy: 0, cut: true };
  private time: number; private dir: 1 | -1 = 1; private flip = 1; private flipFrom = 1;
  private squash = { x: 0, v: 0 }; private bend = { x: 0, v: 0 }; private lean = { x: 0, v: 0 }; private sway = { x: 0, v: 0 };
  private vx = 0; private ax = 0; private exert = 0; private glide = 0; /** 1 while it still pushes off, and from what height. */ private push = 0; private pushY = 0; private taps = 0; private spin = 0; private effort = 0; private rollWas = 0; private upright = 0; private stretch = 0; private slump = 0; private uprightFrom = 0; private uprightTo = 0;
  private gazed = false;
  /** 0..1 how far a tail is carried up, clear of the ground. */
  private tuck = 0; /** Height of the ground at the foot of the face it is on. */ private foot = Infinity; /** And how far down past that its hind end would reach. */ private sunk = 0;
  /** A snake fills again lying down. */
  private filled = false;
  /** How much of the slope the body takes up. */ private tips = 1; private slipped = -9; /** 0..1 how far the feet hang below the edge it holds on to. */ private below = 0; private leap = 1; private readonly bounce: Footfall = { x: 0, y: 0, strength: 0 };
  private look = { x: 0, y: 0, on: false };
  private restX: Float32Array; private restY: Float32Array;
  private sole: Float32Array | null = null; private hub = { x: 0, y: 0 };
  private eye: number; private readonly out = new Float32Array(4);
  /** Middle and half width of what touches the ground, for bodies without feet. */
  private seat = 0; private width = 0.3;
  private readonly top: Tern; private readonly reach: number; /** From the middle of the body to its outer feet, and how far a tall one keeps off a face it climbs upright. */ private readonly half: Tern; /** And to its hind end, without the tail. */ private rump = 0; private readonly off: Tern;

  constructor(readonly rig: Rig, readonly a: Abilities, readonly p: Personality) {
    this.pose = new Pose(rig);
    if (rig.locomotion === 'slither') this.spine = new Spine(this.pose, rig.limbs);
    // A body that hops as one lump keeps what looks like legs stiff: a car does not lift its wheels.
    this.legs = new Legs(this.pose, rig.locomotion === 'hop' || rig.locomotion === 'roll' ? [] : rig.limbs);
    this.soft = new Soft(this.pose, rig.limbs, a, p, this.spine?.bones ?? new Set());
    this.mind = new Mind(p, rig.eyes.length === 0, { legs: this.legs.feet.length, wings: this.soft.wings.length > 0, round: rig.locomotion === 'roll' });
    this.owner = new Int16Array(rig.bones.length).fill(-1);
    this.legs.feet.forEach((f, i) => { this.owner[f.upper] = i; if (f.lower !== f.upper) this.owner[f.lower] = -2; });
    const { pos } = rig.mesh, n = pos.length / 2;
    this.count = n; this.verts = new Float32Array(n * STRIDE);
    this.restX = new Float32Array(n); this.restY = new Float32Array(n);
    this.top = rig.origin.y - rig.min.y; this.reach = this.legs.length;
    this.half = clamp(this.legs.feet.reduce((m, f) => Math.max(m, Math.abs(f.home.x)), this.spine ? 0.42 * rig.bounds.w : 0), 0.35, 7); this.off = 0.12 + clamp(0.3 * rig.bounds.w, 0.2, 0.55 * Math.max(0.4, this.reach));
    const target = rig.eyes[0] ?? { x: rig.facing > 0 ? rig.min.x + rig.bounds.w : rig.min.x, y: rig.min.y + 0.3 * rig.bounds.h };
    let best = Infinity; this.eye = 0;
    for (let v = 0; v < n; v++) {
      const x = pos[2 * v]!, y = pos[2 * v + 1]!, d = Math.hypot(x - target.x, y - target.y);
      this.restX[v] = (x - rig.origin.x) * rig.facing; this.restY[v] = y - rig.origin.y;
      if (d < best) { best = d; this.eye = v; }
      this.verts[v * STRIDE + 2] = x; this.verts[v * STRIDE + 3] = y;
    }
    const { boneIdx } = rig.mesh, tails = new Set(this.soft.tails.flatMap((t) => t.map((q) => q.bone)));
    if (this.legs.feet.length) for (let v = 0; v < n; v++) if (!tails.has(boneIdx[4 * v]!)) this.rump = Math.max(this.rump, Math.min(7, -this.restX[v]!));
    this.footOf = new Uint8Array(n); this.flatness = new Float32Array(n);
    if (this.spine) this.shareSpine(this.spine);
    this.findSoles();
    this.sitDown();
    this.time = (p.seed % 1000) / 37;
    this.s = { x: 0, y: 0, dir: 1, speed: 0, top: a.walkSpeed, grounded: true, vy: 0, airTime: 0, gliding: false, time: 0, ground: () => 0, hook: false, hookX: 0, hookY: 0, skid: false, swim: 0, stroke: 0, sink: 0, soft: 0, sticky: false, hang: 0, huddle: false, gallop: 0 };
    if (rig.locomotion === 'roll') this.measureRound();
  }

  private shareSpine(spine: Spine): void {
    const { boneIdx } = this.rig.mesh, { weight } = this.pose;
    this.spineShare = new Float32Array(this.count);
    for (let k = 0; k < 4 * this.count; k++) if (boneIdx[k] === 0 || spine.bones.has(boneIdx[k]!)) this.spineShare[k >> 2]! += weight[k]!;
  }

  private sitDown(): void {
    let from = Infinity, to = -Infinity;
    for (let v = 0; v < this.count; v++) if (this.restY[v]! > -0.22) { from = Math.min(from, this.restX[v]!); to = Math.max(to, this.restX[v]!); }
    if (to < from) return;
    this.width = Math.max(0.25, 0.5 * (to - from)); this.seat = this.rig.locomotion === 'roll' ? 0 : (from + to) / 2;
  }

  /** The lowest part of each leg lies on the ground as a foot does, however the leg turns. */
  private findSoles(): void {
    const { boneIdx } = this.rig.mesh, { weight } = this.pose;
    this.legs.feet.forEach((f, i) => {
      const fade = clamp(0.4 * f.chord, 0.25, 0.6);
      for (let v = 0; v < this.count; v++) for (let k = 4 * v; k < 4 * v + 4; k++) {
        const w = boneIdx[k] === f.lower ? weight[k]! * (1 - smooth(0.35 * fade, fade, f.home.y - this.restY[v]!)) : 0;
        if (w > this.flatness[v]!) { this.flatness[v] = w; this.footOf[v] = i; }
      }
    });
  }

  /** The simulated body to follow, the ground it walks on, and the page if there is more to feel than ground. Somewhere else its feet forget where they stood, and it is all there again. */
  bind(body: Body, ground: Ground, page: PageDef | null = null): void {
    if (Math.hypot(body.x - this.wasX, body.y - this.wasY) > 0.5) this.legs.home();
    this.shed = this.melt = null; this.fresh = false;
    this.body = body; this.ground = ground; this.page = page; this.feltX = body.x; this.feltY = NaN; this.awake = page?.things?.awake ?? -1; this.face.k = 0; this.dir = this.rig.locomotion === 'roll' ? this.rig.facing : body.facing; this.flip = 1;
    this.m.cut = true; this.vx = body.vx; this.rollWas = body.roll;
  }

  /** Call once after every stepBody: what happened in that tick becomes push and pull on the paper. */
  tick(): void {
    const b = this.body;
    if (!b) return;
    this.rollWas = b.roll;
    const loose = this.rig.locomotion === 'legs' ? 1 : 1.9, sq = this.squash;
    for (let i = 0; i < b.eventCount; i++) {
      const e = b.events[i]!;
      if (e.kind === 'jump') { sq.x = Math.min(sq.x, lerp(-0.2, -0.28, this.p.heavy)); sq.v = 0; this.push = 1; this.pushY = Math.max(b.py, b.y); this.exert = 1; }
      else if (e.kind === 'hop') { if (b.mode === 'air') sq.v += 3.4; else { sq.v -= 1.2 + 0.32 * e.value; this.fall(b, 0.35); } }
      else if (e.kind === 'land') { sq.v -= clamp((1.5 + 0.5 * e.value) * loose * lerp(0.85, 1.35, this.p.heavy), 0, 10); this.lean.v += Math.min(0.09, (0.12 * this.reach) / Math.max(0.6, this.rig.bounds.w)) * e.value; this.soft.drop(0.55 * e.value); this.thud = clamp((e.value / 13) * lerp(0.6, 1.3, this.p.heavy), 0, 1.5); this.push = 0; if (!this.legs.feet.length) this.fall(b, clamp(e.value / 14, 0.25, 1)); }
      else if (e.kind === 'flap') { this.soft.flap(); sq.v += 1.4; this.exert = Math.min(1, this.exert + 0.3); }
      else if (e.kind === 'wall') { this.lean.v += 0.4 * e.value; this.bend.v += 0.25 * e.value; this.mind.blink(); }
      else if (e.kind === 'grab') { sq.v += 2.6; this.exert = 1; this.soft.jolt(1.5); }
      else if (e.kind === 'slip' && this.time - this.slipped > 0.7) { sq.v -= 1.8; this.lean.v -= 1.2; this.mind.blink(); this.soft.jolt(2); this.slipped = this.time; }
      else if (e.kind === 'bonk' || e.kind === 'ceiling') { sq.v -= 2.2; this.mind.blink(2); }
      else if (e.kind === 'splash') { sq.v -= 2.4; this.soft.jolt(3); this.mind.blink(); this.soaked = false; }
      else if (e.kind === 'surface') { this.soaked = true; this.dripped = 0; }
      // A stroke of the simulation is the moment the front leg pulls.
      else if (e.kind === 'stroke') { this.work = 1; const c = 2 * this.legs.cycle; this.legs.cycle += 0.25 * (Math.round(c) - c); if (!this.legs.feet.length) sq.v += 1.2; }
      else if (e.kind === 'woke') this.freeze();
      else if (e.kind === 'rubbed') this.crumble(Math.round(e.value));
      else if (e.kind === 'snap') { this.mind.startle(); this.soft.jolt(4); }
      else if (e.kind === 'return') { sq.x = -0.22; sq.v = 2; this.mind.lookAtYou(1.1); this.mind.blink(2); this.mind.shake(); this.soft.jolt(6); this.spray = 1; if (this.rig.locomotion !== 'roll') this.dir = b.facing; this.flip = 1; this.m.cut = true; }
    }
  }
  /** Nobody move. */
  private freeze(seconds = 0.65): void { this.still = seconds; this.mind.startle(); }
  private fall(b: Body, strength: number): void { this.bounce.x = b.x; this.bounce.y = b.y; this.bounce.strength = strength; }

  // ---- a limb less, a limb more ----

  /** The hand has got this limb of rig.limbs: it goes white and crumbles at once. What is left of it in the air is gone after `seconds`. Below 0: nothing of it sticks out, and it only gets a fright. */
  crumble(limb: number, seconds = 0.9): void {
    const l = this.rig.limbs[limb];
    if (!l && limb >= 0 || this.shed?.way === 1) return;
    if (l) { this.shed = this.part([l], 1, seconds); this.fresh = true; } else this.grazed = true;
    this.mind.startle(); this.mind.blink(); this.soft.jolt(3); this.squash.v -= 1.6; this.lean.v -= 1.4;
  }
  /** Nothing of the limb is left to see. */
  get crumbled(): boolean { return this.shed?.way === 1 && this.shed.t >= CRUMBLES; }
  get flowing(): boolean { return this.shed?.way === -1; }

  private part(limbs: readonly Limb[], way: 1 | -1, seconds: number): Shed {
    const { boneIdx, boneW, pos } = this.rig.mesh, on = new Uint8Array(this.rig.bones.length), share = new Float32Array(this.count), out = new Float32Array(this.count);
    for (const l of limbs) for (const b of l.bones) on[b] = 1;
    for (const b of this.rig.bones) if (b.parent >= 0 && on[b.parent]) on[b.id] = 1;
    for (let v = 0; v < this.count; v++) {
      for (let k = 4 * v; k < 4 * v + 4; k++) if (on[boneIdx[k]!]) share[v]! += boneW[k]!;
      if (share[v]) for (const l of limbs) out[v] = Math.max(out[v]!, 1 - Math.hypot(pos[2 * v]! - l.tip.x, pos[2 * v + 1]! - l.tip.y) / Math.max(0.3, l.length));
    }
    return { share, out, t: 0, seconds, way };
  }

  /** Call after bind(): this is what has become of `from`, and it goes on in the same stride, mood and picture. */
  takeOver(from: Animator): void {
    const b = this.body, o = from.body, one = <T extends object>(a: T, c: T) => Object.assign(a, c);
    if (!b || !o) return;
    const dx = b.x - o.x, dy = b.y - o.y;
    one(this as Record<(typeof CARRIED)[number], unknown>, Object.fromEntries(CARRIED.map((k) => [k, from[k]])) as Record<(typeof CARRIED)[number], unknown>);
    for (const k of ['squash', 'bend', 'lean', 'sway', 'look'] as const) one(this[k], from[k]);
    one(this.dusk, from.dusk); this.mind.takeOver(from.mind);
    this.wasX = from.wasX + dx; this.wasY = from.wasY + dy; this.feltX = b.x; this.feltY = NaN;
    this.progress = from.progress; this.homeward = from.homeward; this.dissolve = from.dissolve;
    this.m.cut = false; this.seenY = b.y; this.seenV = 0;
    this.legs.takeOver(from.legs, dx, dy, this.dir); this.soft.takeOver(from.soft); this.spine?.takeOver(from.spine);
    this.maimed = this.rig.limbs.length < from.rig.limbs.length || from.maimed && this.rig.limbs.length === from.rig.limbs.length;
    if (this.maimed) { this.drag.k = from.drag.k; this.sag(); this.eye = this.nearest(from.verts[from.eye * STRIDE + 2]!, from.verts[from.eye * STRIDE + 3]!); }
    if (b.mode === 'ink' || this.flip < 1) return;
    // Every point begins where that spot of the drawing was seen last, and slides into its own place.
    const { verts, count } = this, old = from.verts, melt = (this.melt = new Float32Array(2 * count)), s = this.hand = from.hand;
    for (let v = 0; v < count; v++) {
      const x = verts[v * STRIDE + 2]!, y = verts[v * STRIDE + 3]!;
      let best = 0, near = Infinity;
      for (let q = 0; q < old.length; q += STRIDE) { const d = (old[q + 2]! - x) ** 2 + (old[q + 3]! - y) ** 2; if (d < near) { near = d; best = q; } }
      const ex = x - old[best + 2]!, ey = y - old[best + 3]!, ax = old[best + 4]!, ay = old[best + 5]!;
      melt[2 * v] = old[best]! + ex * ax - ey * ay * s - b.x; melt[2 * v + 1] = old[best + 1]! + ex * ay + ey * ax * s - b.y;
    }
    this.melts = -1;
  }
  private nearest(x: Tern, y: Tern): number { const { verts } = this; let best = 0, near = Infinity; for (let v = 0; v < this.count; v++) { const d = (verts[v * STRIDE + 2]! - x) ** 2 + (verts[v * STRIDE + 3]! - y) ** 2; if (d < near) { near = d; best = v; } } return best; }
  /** As takeOver, when this body has limbs that `from` had lost: they come running back as ink. */
  flowBack(from: Animator, seconds = FLOWS): void {
    this.takeOver(from);
    this.maimed = false;
    if (this.body?.mode === 'ink') return;
    const lost = this.rig.limbs.filter((l) => !from.rig.limbs.some((q) => Math.hypot(q.tip.x - l.tip.x, q.tip.y - l.tip.y) < 0.6));
    if (lost.length) { this.shed = this.part(lost, -1, seconds); this.fresh = true; }
  }

  /** With all its legs at one end the other end drags: how far it has to turn and sink for that. */
  private sag(): void {
    const { legs: { feet }, restX, restY, drag, count } = this, root = this.pose.joints[0]!;
    drag.turn = drag.drop = 0;
    if (!feet.length) return;
    const lo = feet[0]!, hi = feet[feet.length - 1]!, out = 0.12 * this.rig.bounds.w, side = lo.home.x > out ? 1 : hi.home.x < -out ? -1 : 0;
    if (!side) return;
    const hip = Math.max(0, side * ((side > 0 ? lo : hi).hip.x - root.x));
    let turn = 0.5;
    for (let v = 0; v < count; v++) { const far = side * (root.x - restX[v]!); if (far > 0.4 && this.flatness[v] === 0) turn = Math.min(turn, Math.max(0, -restY[v]! - 0.06) / (far + hip)); }
    drag.turn = -side * turn; drag.drop = turn * hip;
  }

  /** Something new to look at: the ears hear it first. */
  lookAt(x: Tern, y: Tern): void { if (!this.look.on || Math.abs(x - this.look.x) + Math.abs(y - this.look.y) > 4) this.heed = 1; this.look.x = x; this.look.y = y; this.look.on = true; }
  lookAway(): void { this.look.on = false; this.mind.lookAway(); }
  /** Somebody touched it. */
  touched(): void { this.mind.lookAtYou(1.6); this.mind.blink(); this.squash.v -= 1.6; this.soft.jolt(2.5); this.lean.v -= 0.6; }
  /** The rain is over: it shakes itself dry. */
  dry(): void { this.drenched = true; this.mind.shake(); }
  /** A shudder through everything loose, and a push on the body as if it had landed (negative) or taken off. */
  shake(v: number): void { this.soft.jolt(v); }
  knock(v: number): void { this.squash.v += v; }
  get footCount(): number { return this.legs.feet.length; }
  get legLength(): Tern { return this.legs.length; }
  /** Is it running ink right now (a fall or on its way to the sheet), and how far has it come. */
  get running(): boolean { return this.progress > 0; }
  progress = 0;
  get heading(): 1 | -1 { return this.dir; }
  get place(): PageDef | null { return this.page; }
  /** 0..1: it is a snake, and winds round the thread it is on. */
  get winds(): number { return this.spine?.winds ?? 0; }
  get feet(): Legs['feet'] { return this.legs.feet; }
  /** What it follows, and the ground it feels under it. */
  get follows(): Body | null { return this.body; }
  groundAt: Ground = (x) => this.page?.shades ? floorAt(this.page, x) : this.onLedge(x, this.page && this.body ? this.feel(this.body, this.page.ground, x) : this.ground(x));
  /** And the ground as it is, which light falls on. */
  floorAt: Ground = (x) => this.page?.shades ? floorAt(this.page, x) : this.onLedge(x, this.page ? profileAt(this.page.ground, x) : this.ground(x));
  private onLedge(x: Tern, g: Tern): Tern {
    const b = this.body, l = b && b.ledge >= 0 ? this.page?.ledges[b.ledge] : undefined;
    // Around the palm there are fingers and a wrist: no leg hangs down past them.
    const past = l && this.page!.giant && l === this.page!.ledges.at(-1) ? 3 : 0.1;
    return l && x > l.x0 - past && x < l.x1 + past && l.y < g ? l.y : g;
  }
  /** The floor as a body feels it. Whoever climbs feels a wall all the way up; on one it cannot get over, the head slides off well below the rim. */
  private feel(b: Body, p: PageDef['ground'], x: Tern): Tern {
    const g = profileAt(p, x), up = !this.a.climbs && (b.mode === 'ground' || b.mode === 'air' && this.spine) ? wallBetween(p, b.x, x) : 0, reach = 0.6 * b.shape.step;
    if (up <= b.shape.step) return g;
    return Math.abs(slopeAt(p, x)) > SHEER ? Math.max(g, profileAt(p, b.x) - reach) : g + up - reach;
  }

  /** One rendered frame. alpha: how far we are between the previous tick and this one. */
  update(dt: number, alpha: number): void {
    const b = this.body, { s, m, stage } = this;
    if (!b || dt <= 0) return;
    dt = Math.min(dt, 0.05); this.time += dt;
    const x = lerp(b.px, b.x, alpha), y = this.sinks(b, this.pushOff(b, lerp(b.py, b.y, alpha), dt), dt), pitch = lerp(b.ppitch, b.pitch, alpha);
    this.turnOver(b, dt);
    const { dir, face } = this, grounded = b.mode === 'ground' || b.mode === 'topple' && b.t < 0.45 || b.mode === 'slide';
    const climbs = this.a.climbs && !stage.on && grounded && b.ledge < 0;
    if (b.climbing && this.page) this.foot = this.page.ground[b.face]![1]; else if (!face.on) this.foot = Infinity;
    if (this.spine) this.coil(this.spine, b, x, y, dt);
    else { face.read(this.groundAt, x, y, this.half, this.rump, 0.6 * this.rig.bounds.w + 2, climbs, dt); if (face.ds !== 0) this.legs.turn(face); }
    const vx = this.vel = face.on ? 60 * ((b.x - b.px) * face.c + (b.y - b.py) * face.s) : b.vx;
    this.ax = damp(this.ax, clamp((vx - this.vx) / dt, -120, 120), 14, dt); this.vx = vx;
    this.situation(b, dt, dir, grounded);
    const bent = this.spine && face.on;
    s.x = bent ? 0 : face.on ? face.u(x, y) : x; s.y = bent ? 0 : face.on ? face.v(x, y) - face.lift : y; s.ground = bent ? LEVEL : face.on ? face.ground : this.groundAt; s.dir = dir; s.speed = b.mode === 'slide' ? 0 : vx * dir; s.vy = b.vy; s.airTime = b.airTime; s.gliding = b.gliding; s.grounded = grounded && this.leap >= 1; s.time = this.time;
    // Hanging from an edge; once the feet are level with it, the rest is a step.
    this.below = b.grab ? clamp((y - b.grabY) / 0.8, 0, 1) : 0; s.hook = this.below > 0.12; s.grounded ||= b.grab !== 0 && !s.hook;
    s.hookX = b.grabX; s.hookY = b.grabY; s.skid = b.mode === 'slide' || face.k > 0.7 && vx * dir < -0.35;
    const busy = stage.on || !grounded || Math.abs(vx) > 0.2 || b.blocked !== 0, alarm = Math.max(b.wobble, b.mode === 'topple' ? 1 : 0, b.blown ? 1 : 0, b.mode === 'slide' ? 0.6 : 0, b.mode === 'air' && !b.grab ? smooth(8, 16, b.vy) : 0);
    this.exert = clamp(damp(this.exert, Math.abs(vx) / this.a.walkSpeed > 0.8 ? 0.8 : 0, 0.5, dt), 0, 1);
    const { dusk } = this;
    if (dusk.watches && !stage.on) this.mind.lookAt((dusk.x - this.eyeX) * dir, dusk.y - this.eyeY); else if (this.felt > 0.4) this.mind.lookAt(0.5, 2); else if (this.look.on) this.mind.lookAt((this.look.x - this.eyeX) * dir, this.look.y - this.eyeY); else if (this.felt > 0.05 || this.gazed) this.mind.lookAway();
    this.gazed = dusk.watches;
    // What wakes something that big makes everything stop but the feet.
    const real = dt;
    if (this.still > 0) { this.still -= dt; dt *= 0.05; }
    this.mind.step(dt, busy, alarm, this.sink > 0.5 ? 0.7 : b.mode === 'air' && !b.hopping ? b.gliding && b.vy < 0 ? -0.3 : clamp(0.12 * b.vy, -0.5, 0.6) : NaN);
    this.heed = Math.max(0, this.heed - dt / 1.1); this.mind.wide = Math.max(this.mind.wide, 0.55 * smooth(0, 0.4, this.heed));
    this.springs(b, dt, dir, grounded);
    this.habits(dt);
    this.legs.allowed = stage.on ? stage.feet : 99;
    this.legs.step(real, s);
    if (this.spine) { if (b.mode === 'ink' && b.t > 0.5) { if (!this.filled) m.cut = true; this.filled = s.grounded = true; s.x = b.inkTo.x; s.y = b.inkTo.y; } else this.filled = false; if (m.cut) this.spine.lift(); this.spine.step(real, s, this.time, this.mind, this.p.curious, bent ? face : null, dusk.rope); }
    // Counted in steps along the frame, so that its turning is not felt as speed.
    const ex = x - this.wasX, ey = y - this.wasY; this.wasX = x; this.wasY = y;
    this.mx += (ex * face.c + ey * face.s) * dir; this.my += ey * face.c - ex * face.s;
    m.x = this.mx; m.y = this.my; m.vx = vx * dir; m.vy = face.on ? 0 : b.vy;
    this.limbs(b, dt, alarm);
    this.soft.face = this.mind.you;
    this.soft.step(dt, m, b.wind.fx * dir * 0.12, this.time);
    m.cut = false;
    // On two legs one stays upright on a slope, until one slides down it.
    const flat = this.tips = damp(this.tips, this.legs.feet.length > 0 && this.legs.feet.length <= 2 && b.mode !== 'slide' ? clamp(1.25 - this.top / Math.max(0.6, this.rig.bounds.w), 0.1, 1) : 1, 8, dt);
    this.root(b, dir, lerp(pitch * flat, 0, face.k) + face.angle * (flat - 1), alpha);
    const k = stage.on ? stage.alive : 1;
    for (let i = 1; i < this.owner.length; i++) {
      const o = this.owner[i]!;
      if (o >= 0) this.legs.solve(this.legs.feet[o]!, s, k); else if (o === -1 && !this.spine?.bones.has(i)) this.soft.hang(i, k);
    }
    this.write(b, x + face.s * face.lift, y - face.c * face.lift, alpha, dt);
    this.contacts(s.x, s.y);
    this.stepCount = this.legs.fallCount; this.steps = this.legs.falls;
    if (face.on) for (let i = 0; i < this.stepCount; i++) { const f = this.legs.falls[i]!, u = f.x; f.x = face.worldX(u, f.y); f.y = face.worldY(u, f.y); }
    if (this.bounce.strength > 0) { const f = this.legs.falls[this.stepCount]; if (f) { f.x = this.bounce.x; f.y = this.bounce.y; f.strength = this.bounce.strength; this.stepCount++; } this.bounce.strength = 0; }
  }

  /** A snake at a face lies along the ground, round the corner and up. In the air beside it, it keeps to the same line as if the ground had come up with it. */
  private coil(spine: Spine, b: Body, x: Tern, y: Tern, dt: number): void {
    const { face, page } = this, was = face.on, f = !page ? -1 : b.climbing ? b.face : b.mode === 'slide' ? wallUnder(page.ground, b.x) : -1, [lo, hi] = f >= 0 ? [page!.ground[f]!, page!.ground[f + 1]!] : [], g = this.groundAt(x), floats = b.mode === 'air' && !b.blown && !b.grab || b.mode === 'ground' && b.ledge >= 0;
    const bed = !this.a.climbs || this.stage.on ? 0 : lo ? 3 : floats ? 1 : b.mode === 'ground' || b.mode === 'slide' ? 2 : 0;
    if (b.mode === 'ink') face.k = 0;
    // Caught in a jump it is up the wall before it has come all the way in: that much of it is still on the ground.
    const wall = lo && hi ? lo[0] + (hi[0] - lo[0]) * clamp((lo[1] - y) / (lo[1] - hi[1]), 0, 1) : x;
    if (was || bed) face.follow(this.groundAt, x, y, wall, lo ? y : isVoid(g) ? y : g, wall - x, b.facing, this.rig.bounds.w, this.rig.area / this.rig.bounds.w, bed, this.m.cut, dt);
    if (was && !face.on) spine.leave(face, this.dir, y); else if (face.on && !was) spine.shift(-y);
  }

  /** Water, breath, a floor that gives way, somebody asleep: what the place does to it. */
  private situation(b: Body, dt: number, dir: number, grounded: boolean): void {
    const { page, s, a } = this, swims = b.mode === 'swim', pace = Math.abs(this.vel) / a.walkSpeed, th = page?.things;
    this.swim = damp(this.swim, swims ? 1 : 0, swims ? 7 : 11, dt);
    this.sink = damp(this.sink, swims && b.wet > 0.95 ? smooth(0.15, 1.1, b.vy) : 0, 4, dt);
    this.work = damp(this.work, swims ? clamp(0.25 + pace, 0, 1) : 0, 3, dt);
    let flow = 0;
    if (b.wet > 0.05 && page) for (const z of page.zones) if (z.kind === 'water' && b.x > z.rect.x0 - 1 && b.x < z.rect.x1 + 1) flow = z.current * 0.4 * b.wet;
    const bed = page?.sleeper, beside = bed && b.x > bed.body.x0 - 4 && b.x < bed.body.x1;
    // Its breath takes hold of the light ones: they lean the other way.
    if (bed && th && beside) flow += Math.sign(bed.nose.x - b.x) * th.breath * smooth(bed.reach, 0.3 * bed.reach, Math.abs(bed.nose.x - b.x)) * clamp(0.35 * a.windFactor, 0.1, 1);
    this.pull = damp(this.pull, clamp(flow * dir, -1, 1), 5, dt);
    const { dusk } = this;
    dusk.step(this.stage.on ? null : page, b, dir, pace, grounded, this.eyeX, this.eyeY, dt);
    if (dusk.stop) this.freeze(0.38);
    if (dusk.flinch) { this.squash.v -= 1.5; this.lean.v += Math.sin(this.time * 51) > 0 ? 1 : -1.3; this.soft.jolt(2.2); this.mind.blink(); }
    this.drag.k = damp(this.drag.k, this.maimed && grounded ? 1 : 0, 7, dt);
    s.huddle = page?.shades !== undefined; s.gallop = dusk.flee;
    this.soft_ = damp(this.soft_, dusk.edge + dusk.under + dusk.rope > 0.02 ? Math.max(0.55 * dusk.edge, 0.45 * dusk.under, 0.3 * dusk.rope) : beside && grounded && pace < 0.7 ? smooth(0.7, 0.45, pace) * (0.4 + 0.6 * smooth(0.02, 0.15, pace)) : 0, 6, dt);
    if (th) { if (th.awake >= 0 && this.awake < 0 && this.still <= 0) this.freeze(); this.awake = th.awake; }
    // How fast the floor itself goes down, whoever walks on it.
    const g = grounded ? this.groundAt(this.feltX) : NaN, v = !Number.isNaN(this.feltY + g) && Math.abs(g - this.feltY) < 0.5 ? (g - this.feltY) / dt : 0, was = this.felt;
    this.felt = damp(this.felt, clamp(v, -6, 6), 12, dt); this.squash.v += clamp(this.felt - was, -1, 1) * 1.6;
    this.feltX = b.x; this.feltY = grounded ? this.groundAt(b.x) : NaN;
    if (this.soaked && grounded && b.wet < 0.05) { this.dripped = Math.abs(b.vx) < 0.2 ? this.dripped + dt : 0; if (this.dripped > 0.35) { this.soaked = false; this.drenched = true; this.mind.shake(); } }
    s.swim = this.swim; s.sink = this.sink; s.stroke = lerp(0.55, 1.15, this.work) * (1 - 0.7 * this.sink) * clamp(1.5 / Math.sqrt(0.5 + this.reach), 0.7, 1.7); s.soft = this.soft_; s.sticky = this.face.k > 0.6; s.hang = this.legs.feet.length > 0 ? this.face.k * (1 - this.tips) * Math.abs(this.face.s) : 0;
  }

  /** Whoever has just lost its legs falls on its belly, and whoever gets them back is lifted: the simulation is there at once. Height it is seen at, NaN when that is where it is. */
  private seenY = NaN; private seenV = 0;
  private sinks(b: Body, y: Tern, dt: number): Tern {
    if (Number.isNaN(this.seenY)) return y;
    if (b.mode === 'ground' && this.seenY < y - 0.02) {
      this.seenV += 42 * dt; this.seenY += this.seenV * dt;
      if (this.seenY < y) return this.seenY;
      this.squash.v -= 0.5 * this.seenV; this.thud = Math.min(1, 0.06 * this.seenV); this.soft.drop(0.5 * this.seenV);
    } else if (Math.abs(this.seenY - y) > 0.02 && b.mode !== 'ink') return (this.seenY = damp(this.seenY, y, 9, dt));
    this.seenY = NaN;
    return y;
  }

  /** For the eye a jump needs weight: the feet are gone from the simulation at once, but the body gathers for two pictures and then catches up. */
  private pushOff(b: Body, y: Tern, dt: number): Tern {
    if (this.push <= 0) return y;
    const was = this.push;
    this.push = b.mode === 'air' ? 1 - smooth(0.03, lerp(0.11, 0.17, this.p.heavy), b.airTime) : 0;
    if (was > 0.9 && this.push <= 0.9) this.squash.v = 5.5 + 60 * dt * (this.rig.locomotion === 'legs' ? 0 : 1);
    return Math.max(y, lerp(y, this.pushY, this.push));
  }

  /** Walking the other way: the sheet is turned over, with a little hop so that no foot slides. */
  private turnOver(b: Body, dt: number): void {
    if (this.rig.locomotion === 'roll') return;
    if (b.facing !== this.dir && b.mode !== 'ink') {
      this.dir = b.facing; this.flipFrom = this.flip < 1 ? this.flip : 0; this.flip = this.flipFrom > 0 ? 1 - this.flipFrom : 0;
      this.s.dir = this.dir; this.legs.release(this.s); this.m.cut = true;
      this.lean.x *= -1; this.lean.v *= -1; this.bend.x *= -1;
    }
    if (this.flip < 1) this.flip = Math.min(1, this.flip + dt / lerp(0.19, 0.27, this.p.heavy));
  }

  private springs(b: Body, dt: number, dir: number, grounded: boolean): void {
    const { rig, p, stage, s, dusk } = this, legs = rig.locomotion === 'legs', run = clamp((this.vel * dir) / this.a.walkSpeed, -1, 1.2), n = dt > 0.009 ? 2 : 1, h = dt / n;
    const slow = lerp(1.1, 0.8, p.heavy), tall = clamp(this.top / Math.max(0.6, rig.bounds.w), 0.1, 1.5);
    this.effort = damp(this.effort, b.blocked !== 0 && grounded ? 1 : 0, 9, dt);
    const crouch = b.hopWait > 0 ? -0.24 * Math.min(1, b.hopWait / 0.07) : 0, air = b.mode === 'air' ? (this.push > 0.5 ? -0.24 : clamp(0.016 * Math.abs(b.vy), 0, 0.2)) * (b.gliding ? 0.2 : 1) : 0;
    const flat = b.gliding ? -0.05 : 0, act = this.mind.habit, idle = 0.07 * (act === 'yawn' ? this.mind.amount : 0) + (legs ? 0 : 0.17 * this.stretch - 0.2 * this.slump);
    const rest = stage.on ? 0 : crouch + air + flat + idle + (b.mode === 'slide' ? -0.12 : 0) - 0.1 * this.soft_ - 0.22 * this.face.k * (1 - s.hang) - 0.13 * smooth(0.2, 1.2, Math.abs(this.felt)) + 0.14 * this.below - this.effort * (0.12 + 0.05 * Math.sin(this.time * 7)) - 0.09 * dusk.fuss - 0.07 * dusk.rope;
    // Long bodies go up front end first, tall ones throw themselves over the edge. On a slide everybody leans away from the drop.
    const special = s.hook ? (tall < 0.95 ? -0.45 : 0.24) * smooth(0, 0.6, this.below) : b.mode === 'slide' ? -0.12 * Math.sign(b.slope) * dir * Math.min(1, tall + 0.2) : 0;
    // Long bodies cannot put their nose down as far, and whoever glides rounds out over the ground.
    const nose = (0.3 * this.reach) / Math.max(0.6, rig.bounds.w), high = b.gliding ? smooth(0, 3.5, this.ground(b.x) - b.y) : 1;
    const arc = b.mode !== 'air' || b.blown || b.grab ? 0 : b.gliding ? clamp(0.055 * b.vy - 0.06, -0.36, Math.min(0.26, 2 * nose) * high) - Math.max(0, b.pitch * dir) * (1 - 0.5 * high) + 0.07 * Math.sin(this.time * 2.7) : clamp(0.032 * b.vy, -0.36, Math.min(0.3, nose)) * (1.2 - 0.6 * tall);
    // In water a tall body lies down to swim, a long one carries its nose; against current and breath one leans.
    const swims = this.swim * (1 - this.sink), afloat = legs ? swims * (lerp(-0.13, 0.95, smooth(0.95, 1.5, tall)) * (0.3 + 0.7 * this.work) + 0.05 * Math.sin(2 * TAU * this.legs.cycle)) + this.sink * 0.2 * Math.sin(this.time * 0.9) : 0;
    const leanTo = dusk.rope > 0.01 ? dusk.sway * (legs ? 1 : 0.6) + 0.05 * run : afloat || this.pull ? afloat - 0.34 * this.pull * clamp(tall, 0.35, 1) * (1 - this.swim) + (legs ? tall * 0.11 * run * (1 - this.swim) : 0) : special ? special : legs && arc ? arc : legs ? tall * ((0.11 + 0.14 * dusk.flee) * run + clamp(0.0035 * this.ax * dir, -0.13, 0.13)) + 0.2 * this.effort + this.gesture() : 0;
    const bendTo = legs ? 0 : (rig.locomotion === 'roll' ? 0.3 : 1) * clamp(-0.011 * this.ax * dir - 0.02 * this.vel * dir, -0.34, 0.34) + (act === 'glance' || act === 'sniff' ? 0.5 * this.mind.head : 0) + 0.2 * this.effort;
    for (let i = 0; i < n; i++) {
      spring(this.squash, rest, (legs ? 3.4 : 2.9) * slow, legs ? 0.36 : 0.26, h);
      spring(this.lean, stage.on ? 0 : leanTo - 0.24 * this.soft.held, 2.6 * slow, 0.5, h);
      spring(this.bend, stage.on ? 0 : bendTo, 2.2 * slow, 0.24, h);
      spring(this.sway, this.mind.habit === 'shift' ? 0.13 * this.mind.amount * Math.sin(this.mind.t * TAU) : 0, 1.4, 0.7, h);
    }
    this.squash.x = clamp(this.squash.x, -0.34, 0.3); this.bend.x = clamp(this.bend.x, -0.4, 0.4);
    this.glide = damp(this.glide, b.gliding ? 1 : 0, 10, dt);
    if (b.blown) this.spin += Math.sign(b.vx || 1) * 5.5 * dt; else this.spin = damp(wrap(this.spin), rig.locomotion === 'hop' ? this.swim * (0.2 * Math.sin(this.time * 0.83) + 0.12 * Math.sin(this.time * 1.9)) + this.sink * 0.5 * Math.sin(this.time * 0.6) : 0, lerp(11, 4, this.swim), dt);
    // A ball turns slowly on the water, as the current likes.
    if (rig.locomotion === 'roll') this.upright += this.swim * dt * (0.35 * Math.sin(this.time * 0.37) + 0.55 * this.pull - 0.9 * this.vel * dir * 0.2);
    if (b.mode === 'ink') { this.squash.x = this.squash.v = 0; this.spin = 0; this.push = 0; }
  }

  /** What a body without a head to turn says with all of itself, and how it bows and sits. */
  private gesture(): number {
    const { mind, stretch, slump } = this, four = this.legs.feet.length >= 3, bow = mind.t < 0.55 ? 1 : -0.5;
    return (this.soft.heads.length ? 0 : 0.42 * mind.head) + stretch * (four ? 0.27 * bow : -0.1) + slump * (four ? -0.33 : 0.1);
  }

  private habits(dt: number): void {
    const { mind, legs, p } = this, L = this.reach, n = legs.feet.length, act = mind.habit;
    legs.idleFoot = -1;
    this.stretch = damp(this.stretch, act === 'stretch' ? mind.amount : 0, 9, dt); this.slump = damp(this.slump, act === 'sit' ? mind.amount : 0, 7, dt);
    if (act === 'shake' && mind.fresh) { this.soft.jolt(7); this.spray = this.drenched ? 2 : 1; this.drenched = false; }
    if (act === 'scratch' && mind.amount > 0.25 && n) {
      legs.idleFoot = 0;
      legs.idleX = L * (0.2 + 0.07 * Math.sin(mind.t * 95)); legs.idleY = -L * (0.36 + 0.09 * Math.cos(mind.t * 95));
    }
    if (act === 'tap' && mind.amount > 0.2 && n) {
      const beat = (mind.t * lerp(4.5, 7, p.nervous)) % 1, hit = Math.floor(mind.t * lerp(4.5, 7, p.nervous));
      legs.idleFoot = n - 1; legs.idleX = 0.06 * L; legs.idleY = -0.26 * L * Math.sin(Math.PI * Math.min(1, beat / 0.7));
      if (hit !== this.taps && this.body) { this.taps = hit; this.fall(this.body, 0.4); this.bounce.x += this.dir * legs.feet[n - 1]!.home.x; }
    }
    // Whoever lies up a wall stays there.
    if (mind.leap && !this.stage.on && !(this.spine && this.face.on)) { this.leap = 0; this.uprightFrom = this.upright; this.uprightTo = this.upright - wrap((this.body?.roll ?? 0) * this.dir + this.upright); }
    if (this.leap >= 1) return;
    const was = this.leap;
    this.leap = Math.min(1, this.leap + dt / LEAP);
    if (this.leap < 0.3) this.squash.x = Math.min(this.squash.x, -0.2 * smooth(0, 0.28, this.leap));
    if (was < 0.3 && this.leap >= 0.3) this.squash.v = 4.5;
    this.upright = lerp(this.uprightFrom, this.uprightTo, smooth(0.32, 0.85, this.leap));
    if (this.leap < 1) return;
    this.squash.v = -2.6;
    if (this.body) this.fall(this.body, 0.35);
  }
  private get leapHeight(): number { const t = clamp((this.leap - 0.3) / 0.7, 0, 1); return 4 * t * (1 - t) * clamp(0.16 * this.top + 0.2, 0.2, 0.7); }

  /** Aims for arms, tail, ears, neck and wings. */
  private limbs(b: Body, dt: number, alarm: number): void {
    const { soft, mind, legs, time, p, stage, s, dusk } = this, { rope, fuss } = dusk, air = b.mode === 'air', water = this.swim, run = clamp(Math.abs(this.vel) / this.a.walkSpeed, 0, 1.2) * (air ? 0 : 1 - water), beat = TAU * legs.cycle;
    const falling = air && !b.gliding ? smooth(3, 12, b.vy) : 0, rising = air && !b.gliding ? smooth(1, 9, -b.vy) : 0, raise = Math.max(0.55 * falling, 1.1 * smooth(0, 0.4, this.below), 0.75 * alarm, 0.4 * this.glide, air ? 0.25 + 0.6 * rising : 0, 0.9 * this.stretch, 0.5 * smooth(0.2, 1.5, Math.abs(this.felt)) * (1 - rope), 0.55 * rope, 0.7 * fuss), act = mind.habit;
    for (let k = 0; k < soft.arms.length; k++) {
      const arm = soft.arms[k]!, up = Math.cos(this.pose.joints[arm.parts[0]!.bone]!.angle) > 0 ? -1 : 1;
      // A trunk feels its way ahead. It carries nothing.
      if (arm.trunk) {
        let deep = -9;
        for (const { bone } of arm.parts) { const j = this.pose.joints[bone]!, x = j.x + Math.cos(j.angle) * j.len, y = j.y + Math.sin(j.angle) * j.len; deep = Math.max(deep, s.y + this.pose.mapY(bone, x, y) - s.ground(s.x + s.dir * (this.pose.mapX(bone, x, y) + 0.8))); }
        // Where the bank rises in front of it, it is held up.
        arm.held = clamp(arm.held + clamp(8 * (deep + 0.45), -0.6, 6) * dt, 0, 1);
        for (let i = 0; i < arm.parts.length; i++) {
          const q = arm.parts[i]!;
          q.want = lerp(1, 0.86, Math.min(1, run));
          q.aim = -(i ? 0.5 : 0.16) * (0.35 + 0.65 * run) + (0.07 + 0.05 * run) * Math.sin(time * (1.4 + 2.2 * run) - i) - 0.3 * raise - 0.45 * falling - Math.max(0, this.lean.x) - (act === 'sniff' ? mind.amount * (0.25 + 0.12 * Math.sin(time * 11)) : 0) - 0.35 * this.stretch;
        }
        continue;
      }
      for (let i = 0; i < arm.parts.length; i++) arm.parts[i]!.aim = (i ? 0.4 : 1) * (run * ((i ? 0.75 : 0.36) * Math.sin(beat - 0.9 * i) - 0.3 * up) + up * raise + 0.35 * Math.max(alarm, fuss) * Math.sin(time * 15 + k * 2 + i) + (i ? 0.5 : 1) * 3.2 * dusk.sway * arm.side * up + 0.035 * Math.sin(time * 1.3 + k + i));
    }
    const wag = act === 'you' || act === 'glance' ? 0.2 * mind.amount * Math.sin(time * 9) : 0;
    for (const t of soft.tails) for (let i = 0; i < t.length; i++) t[i]!.aim = (0.05 + 0.07 * p.curious) * Math.sin(time * lerp(1.1, 2.1, p.nervous) - i * 0.8) + run * 0.13 * Math.sin(2 * beat - i * 0.9) + wag * (i ? 0.7 : 1) + 0.1 * this.mind.calm * (i ? 0 : 1) + (0.42 * this.stretch - 0.12 * this.slump - 0.3 * rising + 0.3 * falling) * (i ? 0.6 : 1) + (rope ? -4.5 * dusk.sway : 0) * (i ? 0.7 : 1) + (fuss ? 0.45 * fuss * Math.sin(time * 8 - i) : 0);
    for (let i = 0; i < soft.horns.length; i++) { const tw = (time * 0.31 + i * 0.37) % 1; soft.horns[i]!.aim = 0.12 * mind.wide * (i % 2 ? 1 : -1) * 0.5 + (tw < 0.05 ? 0.16 * Math.sin(tw * 126) : 0) * (0.4 + p.nervous) + (act === 'sniff' ? 0.1 * mind.amount * Math.sin(time * 14 + i) : 0); }
    for (const h of soft.heads) for (let i = 0; i < h.length; i++) h[i]!.aim = (mind.head + 0.05 * run * Math.sin(2 * beat + 1) - (i ? 0 : 0.7 * this.lean.x)) / h.length + (0.24 * rising - 0.1 * falling + 0.2 * this.slump - 0.16 * this.effort - 0.5 * dusk.back + 0.16 * rope) / h.length;
    if (this.heed > 0) for (const h of soft.horns) h.aim += 0.24 * smooth(0, 0.5, this.heed) * clamp(wrap(-1.5708 - this.pose.joints[h.bone]!.angle), -1, 1);
    this.wetLimbs(dt);
    const spread = b.gliding ? 1 : air && !b.hopping ? (b.blown ? 0.7 : 0.75) : act === 'preen' ? 0.55 * mind.amount : Math.max(0.8 * alarm, 0.6 * rope, 0.5 * fuss);
    const work = b.gliding ? 1 : air && !b.hopping ? 0.35 : act === 'preen' ? 0.35 * mind.amount : Math.max(0.8 * alarm, 0.16 * rope, 0.7 * fuss);
    soft.fly(dt, stage.on ? 0 : spread, b.gliding, work, time);
  }

  /** What hangs on it when it is wet, on a face or in a draught. */
  private wetLimbs(dt: number): void {
    const { soft, legs, time, swim, sink, s, dusk } = this, paddle = swim * (1 - sink), turned = this.lean.x;
    soft.free = 1 + 1.4 * soft.held + 1.2 * paddle + 3.2 * s.hang;
    if (paddle > 0.01 || s.hang > 0.01) for (let k = 0; k < soft.arms.length; k++) {
      const { parts } = soft.arms[k]!, beat = TAU * (legs.feet.length ? legs.cycle : 0.6 * time) + k * Math.PI, up = s.hang > 0.01;
      for (let i = 0; i < parts.length; i++) {
        // Arm over arm: through the water, or up the trunk with one hand after the other.
        const q = parts[i]!, a = this.pose.joints[q.bone]!.angle + this.pose.turn[0]! + (i ? parts[0]!.aim : 0);
        const to = up ? (i ? 0.45 : 0.35) + (i ? 0.2 : 0.65) * Math.sin(beat) : 0.9 + 1.2 * Math.sin(beat - 0.5 * i), far = up ? 2.5 : 1.3;
        q.aim = lerp(q.aim, clamp(wrap(to - a), -far, far), Math.max(paddle * (0.4 + 0.6 * this.work), s.hang));
      }
    }
    if (paddle > 0.01) {
      for (const h of soft.heads) for (const q of h) q.aim -= (paddle * (0.2 + 0.75 * Math.max(0, turned))) / h.length;
      for (const t of soft.tails) for (let i = 0; i < t.length; i++) t[i]!.aim += paddle * 0.2 * Math.sin(TAU * legs.cycle - 0.9 * i);
    }
    this.tuckTails(dt);
    for (const h of soft.heads) for (const q of h) q.aim += (0.6 * this.soft_ - 0.2 * this.face.k) / h.length;
    if (sink > 0.01) soft.stream(-1.5708, 0.9 * sink, time);
    if (swim < 0.5) soft.stream(this.pull < 0 ? Math.PI : 0, 0.75 * smooth(0.05, 0.6, Math.abs(this.pull)), time);
    // Deep down everything that is loose floats up; in a mad run it lies flat back.
    if (dusk.under > 0.01) { soft.free += 0.8 * dusk.under; soft.stream(-1.5708, 0.72 * dusk.under, 0.55 * time); }
    if (dusk.flee > 0.01) { soft.free += 0.5 * dusk.flee; soft.stream(Math.PI, 0.6 * dusk.flee, 3.2 * time, false); }
    if (this.still > 0) soft.stream(-1.5708, 0.5, 0);
    for (const { parts, held } of soft.arms) if (held) for (const q of parts) q.aim -= 1.3 * held;
  }

  /** Going up a wall, a tail that would hang down into the ground is carried over the back instead. */
  private tuckTails(dt: number): void {
    const { soft, face, pose } = this;
    if (!soft.tails.length || !face.on && this.tuck === 0) return;
    let deep = face.on ? -9 : -1;
    if (face.on) for (const t of soft.tails) for (const { bone } of t) {
      const j = pose.joints[bone]!, x = j.x + Math.cos(j.angle) * j.len, y = j.y + Math.sin(j.angle) * j.len, u = this.dir * pose.mapX(bone, x, y), v = pose.mapY(bone, x, y);
      // The wall itself is not what it hangs down to.
      deep = Math.max(deep, this.wasY + u * face.s + v * face.c - this.groundAt(this.wasX + Math.min(0, u * face.c - v * face.s)));
    }
    this.tuck = clamp(this.tuck + clamp(9 * (deep + 0.45), -1.5, 8) * dt, 0, 1);
    soft.free += 1.4 * this.tuck;
    for (const t of soft.tails) for (const q of t) q.aim += (Math.cos(pose.joints[q.bone]!.angle) < 0 ? 1 : -1) * Math.min(1.1, 1.8 / t.length) * this.tuck;
  }

  private root(b: Body, dir: number, pitch: number, alpha: number): void {
    const { pose, legs, stage, mind, p, time, rig } = this, j = pose.joints[0]!, how = rig.locomotion, L = this.reach, k = stage.on ? stage.alive : 1;
    const pace = clamp(Math.abs(this.vel) / this.a.walkSpeed, 0, 1.2) * (b.mode === 'ground' ? 1 : 0) * (1 - 0.5 * this.soft_) * (1 + 0.7 * b.wet), beat = TAU * legs.cycle;
    const breathe = Math.sin(time * TAU * lerp(0.22, 0.42, p.nervous) * (1 + 0.8 * this.exert)), puff = 1 + k * (0.022 + 0.014 * this.exert) * breathe + stage.breath;
    if (this.spine) { this.spine.apply(k, this.s.y); return; }
    const shiver = mind.habit === 'shiver' ? 0.035 * mind.amount * Math.sin(time * 75) : 0, wag = mind.habit === 'shake' ? 0.11 * mind.amount * Math.min(1, 5 / rig.bounds.w) * Math.sin(time * 46) : 0;
    if (how === 'roll') {
      const c = Math.cos, q = lerp(this.rollWas, b.roll, alpha) * dir + this.upright, { hub } = this, dx = j.x - hub.x, dy = j.y - hub.y, up = this.support(q) + hub.y;
      pose.set(0, hub.x + dx * c(q) - dy * Math.sin(q), hub.y + dx * Math.sin(q) + dy * c(q) - up - (1 / Math.max(0.5, c(pitch)) - 1) * -hub.y + this.heave(), q, puff, puff);
      return;
    }
    const sq = how === 'legs' ? this.squash.x : 0, wob = b.wobble > 0 && b.mode === 'ground' ? 0.13 * b.wobble * Math.sin(time * 10.5) : 0;
    const bob = pace * L * lerp(0.035, 0.06, p.heavy) * (Math.cos(2 * beat + 0.4) + 0.4) + this.effort * 0.03 * Math.sin(time * 13);
    const { dusk: { flee, under }, drag } = this, lope = flee * (legs.feet.length >= 3 ? 1 : 0.35), limp = this.maimed ? this.limp() : 0;
    const turn = k * (pitch * dir + this.lean.x + 0.03 * pace * Math.sin(beat) + lope * clamp(1.6 / Math.sqrt(rig.bounds.w), 0.3, 1) * 0.15 * Math.sin(beat - 0.9) + drag.k * drag.turn * (1 - 0.12 * pace * Math.cos(2 * beat)) + 0.10 * limp + wob + 0.06 * legs.tip - 0.09 * (mind.habit === 'yawn' ? mind.amount : 0) + wag) + stage.tilt;
    const drop = k * (drag.k * drag.drop + 0.07 * L * Math.abs(limp) - 0.09 * L * lope * Math.max(0, Math.sin(beat + 0.7)) - 0.05 * L * under * (1 + Math.sin(time * 1.3)) + (legs.feet.length ? -sq * (sq < 0 ? 1.35 : 0.5) * L + bob + legs.dip + 0.09 * mind.calm * p.lazy * L + L * (legs.feet.length >= 3 ? 0.12 * this.stretch + 0.17 * this.slump : 0.34 * this.slump - 0.06 * this.stretch) : 0)) - (stage.on ? stage.hover : 0) + this.heave() - this.s.hang * this.off;
    const ox = k * (this.sway.x * L * 0.8 + shiver) + 0.35 * L * k * this.lean.x * 0.3 + k * this.effort * (0.10 + 0.05 * Math.sin(time * 7)), cp = Math.cos(k * pitch * dir), sp = Math.sin(k * pitch * dir);
    const flatter = 1 + 0.55 * k * sq;
    pose.set(0, j.x * cp - j.y * sp + ox, j.x * sp + j.y * cp + drop, turn, puff / flatter, puff * flatter);
  }

  /** It falls towards the corner where a leg is missing whenever the one that is left there is off the ground: nose down positive. */
  private limp(): number {
    const { feet } = this.legs, n = feet.length;
    if (n !== 3) return n === 1 ? 0.5 * Math.sin(this.legs.cycle * TAU) : 0;
    const lone = Math.abs(feet[1]!.home.x - feet[0]!.home.x) > Math.abs(feet[2]!.home.x - feet[1]!.home.x) ? 0 : 2, f = feet[lone]!;
    return f.state === 1 ? (lone ? 1 : -1) * Math.sin(Math.PI * f.u) : 0;
  }

  /** Up and down with the water and with its own strokes. */
  private heave(): number { return this.swim * ((1 - this.sink) * (0.055 * Math.sin(this.time * 1.9) + 0.03 * Math.sin(this.time * 3.1 + 1)) + (this.legs.feet.length ? 0.05 * this.reach * this.work * (1 - this.sink) * Math.sin(2 * TAU * this.legs.cycle + 0.6) : 0)); }

  // ---- out to the world ----

  private write(b: Body, x: Tern, y: Tern, alpha: number, dt: number): void {
    const ink = b.mode === 'ink', t = this.run(b, alpha, dt);
    this.stamp++;
    const { rig, stage, verts, restX, restY, out, pose, top, spine, spineShare } = this, k = stage.on ? stage.alive : 1, f = rig.facing, how = rig.locomotion;
    const e = stage.on || this.flip >= 1 ? 1 : -Math.cos(Math.PI * easeInOut(this.flip)), turned = Math.sqrt(Math.max(0, 1 - e * e)), seen = stage.on ? stage.dir : this.dir * e;
    this.edge = stage.on ? Math.sqrt(Math.max(0, 1 - stage.dir * stage.dir)) : turned;
    this.hand = f * (Math.sign(seen) || 1);
    const jelly = how === 'hop' || how === 'roll', sy = jelly && !(stage.on && stage.alive === 0) ? 1 + this.squash.x : 1, sx = 1 / sy, bend = jelly ? this.bend.x / Math.max(0.3, top) : 0;
    const size = stage.on ? stage.scale : 1, X = stage.on ? stage.x : ink ? (this.home ? b.inkTo.x : b.inkFrom.x) : x, Y = (stage.on ? stage.y : ink ? (this.home ? b.inkTo.y : b.inkFrom.y + 0.6 * (1 - (1 - Math.min(1, t / 0.2)) ** 2)) : y) - (turned > 0 ? 0.1 + 0.05 * top : 0) * turned - this.leapHeight;
    const spin = stage.on ? stage.turn : this.spin + this.tumble, cs = Math.cos(spin), sn = Math.sin(spin), mid = -0.45 * top, { on: tipped, c: tc, s: ts, k: lies } = this.face, { bent, foot } = this;
    const near = 1 / Math.max(0.3, rig.bounds.w), sheer = 0.09 * turned * (this.dir > 0 ? 1 : -1);
    const { sunk } = this;
    let deep = 0;
    for (let v = 0, o = 0; v < this.count; v++, o += STRIDE) {
      pose.skin(v, restX[v]!, restY[v]!, out);
      if (spine && spineShare[v]! > 0) this.along(v, spineShare[v]!, k, out);
      if (this.flatness[v]! > 0) this.lay(v, out);
      let px = out[0]! * sx, py = out[1]! * sy;
      px += bend * py * py;
      let z = 0;
      if (stage.on) {
        const loose = smooth(0, 1, stage.peel * 1.7 - 0.7 * (0.5 - restX[v]! * near)); z = loose * stage.height;
        py -= 0.55 * z; px *= 1 + 0.045 * z;
      }
      py += (py - mid) * sheer * px * near * 2;
      let wx = px * seen * size, wy = (py - mid) * size;
      const ax = out[2]! * f * seen, ay = out[3]! * f;
      if (spin !== 0) { const q = wx * cs - wy * sn; wy = wx * sn + wy * cs; wx = q; }
      wy += mid * size;
      let ux = ax * cs - ay * sn, uy = ax * sn + ay * cs;
      if (tipped && spine) { this.face.bend(wx, wy, bent); wx = bent[0]!; wy = bent[1]!; const q = ux * bent[2]! - uy * bent[3]!; uy = ux * bent[3]! + uy * bent[2]!; ux = q; }
      else if (tipped) { let q = wx * tc - wy * ts; wy = wx * ts + wy * tc; wx = q; q = ux * tc - uy * ts; uy = ux * ts + uy * tc; ux = q; }
      // What still hangs lower than the ground it came from is drawn together over it, all of it as much: pressed flat a tail would be as thin as a hair.
      if (tipped && wx < 0 && !spine && this.flatness[v] === 0) { const h = foot - Y - wy; deep = Math.max(deep, -h); if (h < ROUND) wy += (lies * sunk * (h - ROUND)) / (ROUND + sunk); }
      verts[o] = X + wx; verts[o + 1] = Y + wy; verts[o + 4] = ux; verts[o + 5] = uy; verts[o + 6] = z;
    }
    this.sunk = deep;
    this.between(X, Y, dt);
    this.eyeX = verts[this.eye * STRIDE]!; this.eyeY = verts[this.eye * STRIDE + 1]!;
  }

  /** What is left of the picture before this one, and the limb that goes or comes: in place of the height over the paper, negative. */
  private between(X: Tern, Y: Tern, dt: number): void {
    const { verts, melt, shed } = this;
    if (melt) {
      const first = this.melts < 0, k = 1 - smooth(0, MELTS, this.melts = first ? 0 : this.melts + dt);
      if (first) for (let v = 0; v < this.count; v++) { melt[2 * v]! += X - verts[v * STRIDE]!; melt[2 * v + 1]! += Y - verts[v * STRIDE + 1]!; }
      for (let v = 0; v < this.count; v++) { verts[v * STRIDE]! += k * melt[2 * v]!; verts[v * STRIDE + 1]! += k * melt[2 * v + 1]!; }
      if (k === 0) this.melt = null;
    }
    if (!shed) return;
    // Nobody comes after it any more: what was just rubbed out of it runs back.
    if (shed.way > 0 && this.page?.things?.calm) { shed.way = -1; shed.t = 0; shed.seconds = FLOWS; this.fresh = true; }
    shed.t += dt;
    const k = shed.t / (shed.way > 0 ? CRUMBLES : shed.seconds);
    if (shed.way < 0 && k >= 1) { this.shed = null; return; }
    for (let v = 0; v < this.count; v++) {
      const o = shed.out[v]!, gone = shed.way > 0 ? clamp(1.5 * k - 0.5 * (1 - o), 0, 1) : 1 - clamp((k - 0.25 - 0.4 * o) / 0.3, 0, 1);
      if (shed.share[v]! > 0) verts[v * STRIDE + 6] = -shed.share[v]! * gone;
    }
  }

  private along(v: number, share: number, k: number, out: Float32Array): void {
    const { bent } = this;
    this.spine!.place(this.restX[v]!, this.restY[v]!, k, this.s.y, bent);
    for (let q = 0; q < 4; q++) out[q] = lerp(out[q]!, bent[q]!, share);
  }

  private lay(v: number, out: Float32Array): void {
    const k = this.flatness[v]!, q = this.legs.feet[this.footOf[v]!]!, dx = this.restX[v]! - q.home.x, dy = this.restY[v]! - q.home.y, c = Math.cos(q.tilt), sn = Math.sin(q.tilt);
    out[0] = lerp(out[0]!, q.sx + dx * c - dy * sn, k); out[1] = lerp(out[1]!, q.sy + dx * sn + dy * c, k);
    out[2] = lerp(out[2]!, c, k); out[3] = lerp(out[3]!, sn, k);
  }

  /** True while it runs to the sheet. */
  homeward = false;
  /** It fell, and is now where it will stand again. */
  get home(): boolean { return this.progress > 0.5; }

  /** A fall, or the way to the sheet: first the paper soaks away, then the ink leaves its lines. Coming back it is the other way round. */
  private run(b: Body, alpha: number, dt: number): number {
    const t = b.mode === 'ink' ? clamp(b.t - (1 - alpha) * 0.022, 0.001, 1) : 0;
    this.homeward = !t && this.dissolve > 0; this.progress = this.homeward ? this.dissolve : t;
    if (this.homeward) { this.bare = smooth(0, 0.13, this.dissolve); this.ink = 1 - smooth(0.08, 0.17, this.dissolve); }
    else if (t) { this.bare = this.home ? 1 : smooth(0, 0.12, t); this.ink = this.home ? smooth(0.93, 0.99, t) : 1 - smooth(0.08, 0.17, t); }
    else { this.bare = Math.max(0, this.bare - dt / 0.38); this.ink = 1; }
    return t;
  }

  private contacts(x: Tern, y: Tern): void {
    const { legs, s, rig: { bounds, locomotion } } = this, n = legs.feet.length;
    this.patchCount = this.threadCount = 0;
    if (this.progress > 0 || this.stage.on && this.stage.feet === 0 || this.dusk.rope > 0.5) return;
    for (let i = 0; i < n; i++) { const f = legs.feet[i]!; this.patch(x, legs.worldX(i, s), legs.worldY(i, s) + f.sole, f.pad, 1); }
    if (s.sticky) for (let i = 0; i < n; i++) this.thread(legs.feet[i]!, legs.worldX(i, s), legs.worldY(i, s) + legs.feet[i]!.sole);
    if (this.spine) for (const i of Spine.SPOTS) this.patch(x, x + this.spine.x[i]! * s.dir, this.spine.under(i) + (this.stage.on ? this.stage.y - y : 0), 0.065 * bounds.w, 0.8);
    else if (!n) this.patch(x + this.seat * this.hand * this.rig.facing, x + this.seat * this.hand * this.rig.facing, y - this.leapHeight, locomotion === 'roll' ? 0.17 * bounds.w : 0.9 * this.width, 1);
  }
  /** Resin lets go slowly: a thread from where the foot was to where it is. */
  private thread(f: Legs['feet'][number], x: Tern, y: Tern): void {
    const l = Math.hypot(x - f.tx, y - f.ty), { threads, face } = this, o = 5 * this.threadCount;
    if (f.thread <= 0 || l < 0.04 || l > 1.3 || this.threadCount >= THREADS) return;
    threads[o] = face.worldX(f.tx, f.ty); threads[o + 1] = face.worldY(f.tx, f.ty); threads[o + 2] = face.worldX(x, y); threads[o + 3] = face.worldY(x, y);
    threads[o + 4] = (0.18 * f.thread) / (1 + 2 * l); this.threadCount++;
  }
  /** One dark spot under something that touches, or nearly touches, the ground at wx. */
  private patch(x: Tern, wx: Tern, foot: Tern, half: Tern, full: number): void {
    const near = this.flip < 1 ? Math.abs(Math.cos(Math.PI * easeInOut(this.flip))) : 1, px = x + (wx - x) * near, g = this.s.ground(px), { face } = this, up = Math.max(0, g - foot);
    // A foot in front of a wall has no ground there.
    const flat = this.spine || face.on ? 1 : 1 - smooth(0.4, 0.8, Math.abs(this.s.ground(px + 0.2) - this.s.ground(px - 0.2)));
    const strength = flat * full * (1 - smooth(0.04, 0.45, up) * (1 - 0.18 * clamp(1.6 - up, 0, 1))), { patches } = this, o = 4 * this.patchCount;
    if (isVoid(g) || strength < 0.01 || this.patchCount >= PATCHES) return;
    patches[o + 2] = half * (1 + 0.5 * up); patches[o + 3] = strength; this.patchCount++;
    if (this.spine && face.on) {
      // They are all drawn lying the way the middle of the body lies: round the corner there are none.
      const { bent } = this;
      face.bend(px, g, bent); const at = this.wasX + bent[0]!, y = this.wasY + bent[1]!; patches[o] = at; patches[o + 1] = y; patches[o + 3] *= smooth(0.7, 1, bent[2]! * face.c + bent[3]! * face.s);
      // In the air the line it keeps to is not the ground.
      if (this.body!.mode === 'air') patches[o + 3] *= 1 - smooth(0.04, 0.45, this.groundAt(at) - y);
    } else { patches[o] = face.on ? face.worldX(px, g) : px; patches[o + 1] = face.on ? face.worldY(px, g) : g; }
  }

  // ---- round bodies ----

  /** How far the paper reaches below the hub for every angle, so that a lumpy ball rolls on its lumps. */
  private measureRound(): void {
    const { rig, restX, restY } = this, N = 64;
    this.hub.x = (rig.min.x + rig.bounds.w / 2 - rig.origin.x) * rig.facing; this.hub.y = -rig.bounds.h / 2;
    this.sole = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const c = Math.cos((TAU * i) / N), sn = Math.sin((TAU * i) / N);
      let low = 0;
      for (let v = 0; v < this.count; v++) low = Math.max(low, (restX[v]! - this.hub.x) * sn + (restY[v]! - this.hub.y) * c);
      this.sole[i] = low;
    }
    const off = this.sole[0]! + this.hub.y;
    for (let i = 0; i < N; i++) this.sole[i]! -= off;
  }
  private support(q: number): number {
    const t = this.sole!, u = ((((q / TAU) % 1) + 1) % 1) * t.length, i = Math.floor(u);
    return lerp(t[i % t.length]!, t[(i + 1) % t.length]!, u - i);
  }
}
