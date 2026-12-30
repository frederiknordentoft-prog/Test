// Brings a rig to life on top of the simulated body. The simulation decides where the creature is; this decides how that looks.
import { clamp, damp, easeInOut, lerp, smooth, spring } from '../core/math';
import type { Abilities, Personality, Rig, Tern } from '../core/types';
import type { Body } from '../sim/body';
import { isVoid } from '../sim/terrain';
import { Legs, type Footfall, type Ground, type Stance } from './legs';
import { Mind } from './mind';
import { Pose, STRIDE, wrap } from './skeleton';
import { Soft, type Motion } from './soft';
import { Spine } from './spine';

const TAU = 6.2831853;
const PATCHES = 12;
const LEAP = 0.62;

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

export class Animator {
  /** Interleaved world-space vertices, STRIDE floats each: see skeleton.ts. */
  readonly verts: Float32Array;
  readonly count: number;
  /** Shadows where the body meets the ground: x, y, half width, strength per entry. */
  readonly patches = new Float32Array(4 * PATCHES); patchCount = 0;
  readonly mind: Mind;
  readonly stage: Stage = { on: false, x: 0, y: 0, scale: 1, dir: 1, turn: 0, alive: 1, peel: 1, height: 0, breath: 0, feet: 99, hover: 0, tilt: 0, abroad: 0 };
  /** Feet that came down during the last update. Bodies without legs report their landings here too. */
  steps: readonly Footfall[] = []; stepCount = 0;
  /** 0 whole .. 1 gone: it runs back onto the paper as ink, towards `sheet` (world position). Set both before every update(); any order of values works. */
  dissolve = 0; readonly sheet = { x: 0, y: 0 };
  /** How much of the paper has soaked away, and how much of the drawn ink is still in its lines: the rest of it runs. */
  bare = 0; ink = 1;
  /** Strength of a landing that nobody has seen yet, 0..1.5: dust flies. And how many drops it shakes off. */
  thud = 0; spray = 0;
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
  /** A snake fills again lying down. */
  private filled = false;
  /** How much of the slope the body takes up. */ private tips = 1; private slipped = -9; /** 0..1 how far the feet hang below the edge it holds on to. */ private below = 0; private leap = 1; private readonly bounce: Footfall = { x: 0, y: 0, strength: 0 };
  private look = { x: 0, y: 0, on: false };
  private restX: Float32Array; private restY: Float32Array;
  private sole: Float32Array | null = null; private hub = { x: 0, y: 0 };
  private eye: number; private readonly out = new Float32Array(4);
  /** Middle and half width of what touches the ground, for bodies without feet. */
  private seat = 0; private width = 0.3;
  private readonly top: Tern; private readonly reach: number;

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
    const target = rig.eyes[0] ?? { x: rig.facing > 0 ? rig.min.x + rig.bounds.w : rig.min.x, y: rig.min.y + 0.3 * rig.bounds.h };
    let best = Infinity; this.eye = 0;
    for (let v = 0; v < n; v++) {
      const x = pos[2 * v]!, y = pos[2 * v + 1]!, d = Math.hypot(x - target.x, y - target.y);
      this.restX[v] = (x - rig.origin.x) * rig.facing; this.restY[v] = y - rig.origin.y;
      if (d < best) { best = d; this.eye = v; }
      this.verts[v * STRIDE + 2] = x; this.verts[v * STRIDE + 3] = y;
    }
    this.footOf = new Uint8Array(n); this.flatness = new Float32Array(n);
    if (this.spine) this.shareSpine(this.spine);
    this.findSoles();
    this.sitDown();
    this.time = (p.seed % 1000) / 37;
    this.s = { x: 0, y: 0, dir: 1, speed: 0, top: a.walkSpeed, grounded: true, vy: 0, airTime: 0, gliding: false, time: 0, ground: () => 0, hook: false, hookX: 0, hookY: 0, skid: false };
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

  /** The simulated body to follow, and the ground it walks on. */
  bind(body: Body, ground: Ground): void {
    this.body = body; this.ground = ground; this.s.ground = ground; this.dir = this.rig.locomotion === 'roll' ? this.rig.facing : body.facing; this.flip = 1;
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
      else if (e.kind === 'return') { sq.x = -0.22; sq.v = 2; this.mind.lookAtYou(1.1); this.mind.blink(2); this.mind.shake(); this.soft.jolt(6); this.spray = 1; if (this.rig.locomotion !== 'roll') this.dir = b.facing; this.flip = 1; this.m.cut = true; }
    }
  }
  private fall(b: Body, strength: number): void { this.bounce.x = b.x; this.bounce.y = b.y; this.bounce.strength = strength; }

  lookAt(x: Tern, y: Tern): void { this.look.x = x; this.look.y = y; this.look.on = true; }
  lookAway(): void { this.look.on = false; this.mind.lookAway(); }
  /** Somebody touched it. */
  touched(): void { this.mind.lookAtYou(1.6); this.mind.blink(); this.squash.v -= 1.6; this.soft.jolt(2.5); this.lean.v -= 0.6; }
  /** A shudder through everything loose, and a push on the body as if it had landed (negative) or taken off. */
  shake(v: number): void { this.soft.jolt(v); }
  knock(v: number): void { this.squash.v += v; }
  get footCount(): number { return this.legs.feet.length; }
  get legLength(): Tern { return this.legs.length; }
  /** Is it running ink right now (a fall or on its way to the sheet), and how far has it come. */
  get running(): boolean { return this.progress > 0; }
  progress = 0;
  get heading(): 1 | -1 { return this.dir; }
  get feet(): Legs['feet'] { return this.legs.feet; }
  /** What it follows, and the ground it feels under it. */
  get follows(): Body | null { return this.body; }
  groundAt: Ground = (x) => this.ground(x);

  /** One rendered frame. alpha: how far we are between the previous tick and this one. */
  update(dt: number, alpha: number): void {
    const b = this.body, { s, m, stage } = this;
    if (!b || dt <= 0) return;
    dt = Math.min(dt, 0.05); this.time += dt;
    const x = lerp(b.px, b.x, alpha), y = this.pushOff(b, lerp(b.py, b.y, alpha), dt), pitch = lerp(b.ppitch, b.pitch, alpha);
    this.turnOver(b, dt);
    const { dir } = this, vx = b.vx, grounded = b.mode === 'ground' || b.mode === 'topple' && b.t < 0.45 || b.mode === 'slide';
    this.ax = damp(this.ax, clamp((vx - this.vx) / dt, -120, 120), 14, dt); this.vx = vx;
    s.x = x; s.y = y; s.dir = dir; s.speed = b.mode === 'slide' ? 0 : vx * dir; s.vy = b.vy; s.airTime = b.airTime; s.gliding = b.gliding; s.grounded = grounded && this.leap >= 1; s.time = this.time;
    // Hanging from an edge; once the feet are level with it, the rest is a step.
    this.below = b.grab ? clamp((y - b.grabY) / 0.8, 0, 1) : 0; s.hook = this.below > 0.12; s.grounded ||= b.grab !== 0 && !s.hook;
    s.hookX = b.grabX; s.hookY = b.grabY; s.skid = b.mode === 'slide';
    const busy = stage.on || !grounded || Math.abs(vx) > 0.2 || b.blocked !== 0, alarm = Math.max(b.wobble, b.mode === 'topple' ? 1 : 0, b.blown ? 1 : 0, b.mode === 'slide' ? 0.6 : 0, b.mode === 'air' && !b.grab ? smooth(8, 16, b.vy) : 0);
    this.exert = clamp(damp(this.exert, Math.abs(vx) / this.a.walkSpeed > 0.8 ? 0.8 : 0, 0.5, dt), 0, 1);
    if (this.look.on) this.mind.lookAt((this.look.x - this.eyeX) * dir, this.look.y - this.eyeY);
    this.mind.step(dt, busy, alarm, b.mode === 'air' && !b.hopping ? b.gliding && b.vy < 0 ? -0.3 : clamp(0.12 * b.vy, -0.5, 0.6) : NaN);
    this.springs(b, dt, dir, grounded);
    this.habits(dt);
    this.legs.allowed = stage.on ? stage.feet : 99;
    this.legs.step(dt, s);
    if (this.spine) { if (b.mode === 'ink' && b.t > 0.5) { if (!this.filled) m.cut = true; this.filled = s.grounded = true; s.x = b.inkTo.x; s.y = b.inkTo.y; } else this.filled = false; if (m.cut) this.spine.lift(); this.spine.step(dt, s, this.time, this.mind, this.p.curious); }
    m.x = x * dir; m.y = y; m.vx = vx * dir; m.vy = b.vy;
    this.limbs(b, dt, alarm);
    this.soft.face = this.mind.you;
    this.soft.step(dt, m, b.wind.fx * dir * 0.12, this.time);
    m.cut = false;
    // On two legs one stays upright on a slope, until one slides down it.
    this.tips = damp(this.tips, this.legs.feet.length > 0 && this.legs.feet.length <= 2 && b.mode !== 'slide' ? clamp(1.25 - this.top / Math.max(0.6, this.rig.bounds.w), 0.1, 1) : 1, 8, dt);
    this.root(b, dir, pitch * this.tips, alpha);
    const k = stage.on ? stage.alive : 1;
    for (let i = 1; i < this.owner.length; i++) {
      const o = this.owner[i]!;
      if (o >= 0) this.legs.solve(this.legs.feet[o]!, s, k); else if (o === -1 && !this.spine?.bones.has(i)) this.soft.hang(i, k);
    }
    this.write(b, x, y, alpha, dt);
    this.contacts(x, y);
    this.stepCount = this.legs.fallCount; this.steps = this.legs.falls;
    if (this.bounce.strength > 0) { const f = this.legs.falls[this.stepCount]; if (f) { f.x = this.bounce.x; f.y = this.bounce.y; f.strength = this.bounce.strength; this.stepCount++; } this.bounce.strength = 0; }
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
    const { rig, p, stage, s } = this, legs = rig.locomotion === 'legs', run = clamp((b.vx * dir) / this.a.walkSpeed, -1, 1.2), n = dt > 0.009 ? 2 : 1, h = dt / n;
    const slow = lerp(1.1, 0.8, p.heavy), tall = clamp(this.top / Math.max(0.6, rig.bounds.w), 0.1, 1.5);
    this.effort = damp(this.effort, b.blocked !== 0 && grounded ? 1 : 0, 9, dt);
    const crouch = b.hopWait > 0 ? -0.24 * Math.min(1, b.hopWait / 0.07) : 0, air = b.mode === 'air' ? (this.push > 0.5 ? -0.24 : clamp(0.016 * Math.abs(b.vy), 0, 0.2)) * (b.gliding ? 0.2 : 1) : 0;
    const flat = b.gliding ? -0.05 : 0, act = this.mind.habit, idle = 0.07 * (act === 'yawn' ? this.mind.amount : 0) + (legs ? 0 : 0.17 * this.stretch - 0.2 * this.slump);
    const rest = stage.on ? 0 : crouch + air + flat + idle + (b.mode === 'slide' ? -0.12 : 0) + 0.14 * this.below - this.effort * (0.12 + 0.05 * Math.sin(this.time * 7));
    // Long bodies go up front end first, tall ones throw themselves over the edge. On a slide everybody leans away from the drop.
    const special = s.hook ? (tall < 0.95 ? -0.45 : 0.24) * smooth(0, 0.6, this.below) : b.mode === 'slide' ? -0.12 * Math.sign(b.slope) * dir * Math.min(1, tall + 0.2) : 0;
    // Long bodies cannot put their nose down as far, and whoever glides rounds out over the ground.
    const nose = (0.3 * this.reach) / Math.max(0.6, rig.bounds.w), high = b.gliding ? smooth(0, 3.5, this.ground(b.x) - b.y) : 1;
    const arc = b.mode !== 'air' || b.blown || b.grab ? 0 : b.gliding ? clamp(0.055 * b.vy - 0.06, -0.36, Math.min(0.26, 2 * nose) * high) - Math.max(0, b.pitch * dir) * (1 - 0.5 * high) + 0.07 * Math.sin(this.time * 2.7) : clamp(0.032 * b.vy, -0.36, Math.min(0.3, nose)) * (1.2 - 0.6 * tall);
    const leanTo = special ? special : legs && arc ? arc : legs ? tall * (0.11 * run + clamp(0.0035 * this.ax * dir, -0.13, 0.13)) + 0.2 * this.effort + this.gesture() : 0;
    const bendTo = legs ? 0 : (rig.locomotion === 'roll' ? 0.3 : 1) * clamp(-0.011 * this.ax * dir - 0.02 * b.vx * dir, -0.34, 0.34) + (act === 'glance' || act === 'sniff' ? 0.5 * this.mind.head : 0) + 0.2 * this.effort;
    for (let i = 0; i < n; i++) {
      spring(this.squash, rest, (legs ? 3.4 : 2.9) * slow, legs ? 0.36 : 0.26, h);
      spring(this.lean, stage.on ? 0 : leanTo, 2.6 * slow, 0.5, h);
      spring(this.bend, stage.on ? 0 : bendTo, 2.2 * slow, 0.24, h);
      spring(this.sway, this.mind.habit === 'shift' ? 0.13 * this.mind.amount * Math.sin(this.mind.t * TAU) : 0, 1.4, 0.7, h);
    }
    this.squash.x = clamp(this.squash.x, -0.34, 0.3); this.bend.x = clamp(this.bend.x, -0.4, 0.4);
    this.glide = damp(this.glide, b.gliding ? 1 : 0, 10, dt);
    if (b.blown) this.spin += Math.sign(b.vx || 1) * 5.5 * dt; else this.spin = damp(wrap(this.spin), 0, 11, dt);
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
    if (act === 'shake' && mind.fresh) { this.soft.jolt(7); this.spray = 1; }
    if (act === 'scratch' && mind.amount > 0.25 && n) {
      legs.idleFoot = 0;
      legs.idleX = L * (0.2 + 0.07 * Math.sin(mind.t * 95)); legs.idleY = -L * (0.36 + 0.09 * Math.cos(mind.t * 95));
    }
    if (act === 'tap' && mind.amount > 0.2 && n) {
      const beat = (mind.t * lerp(4.5, 7, p.nervous)) % 1, hit = Math.floor(mind.t * lerp(4.5, 7, p.nervous));
      legs.idleFoot = n - 1; legs.idleX = 0.06 * L; legs.idleY = -0.26 * L * Math.sin(Math.PI * Math.min(1, beat / 0.7));
      if (hit !== this.taps && this.body) { this.taps = hit; this.fall(this.body, 0.4); this.bounce.x += this.dir * legs.feet[n - 1]!.home.x; }
    }
    if (mind.leap && !this.stage.on) { this.leap = 0; this.uprightFrom = this.upright; this.uprightTo = this.upright - wrap((this.body?.roll ?? 0) * this.dir + this.upright); }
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
    const { soft, mind, legs, time, p, stage } = this, air = b.mode === 'air', run = clamp(Math.abs(b.vx) / this.a.walkSpeed, 0, 1.2) * (air ? 0 : 1), beat = TAU * legs.cycle;
    const falling = air && !b.gliding ? smooth(3, 12, b.vy) : 0, rising = air && !b.gliding ? smooth(1, 9, -b.vy) : 0, raise = Math.max(0.55 * falling, 1.1 * smooth(0, 0.4, this.below), 0.75 * alarm, 0.4 * this.glide, air ? 0.25 + 0.6 * rising : 0, 0.9 * this.stretch), act = mind.habit;
    for (let k = 0; k < soft.arms.length; k++) {
      const arm = soft.arms[k]!, up = Math.cos(this.pose.joints[arm.parts[0]!.bone]!.angle) > 0 ? -1 : 1;
      // A trunk feels its way ahead. It carries nothing.
      if (arm.trunk) {
        for (let i = 0; i < arm.parts.length; i++) {
          const q = arm.parts[i]!;
          q.want = lerp(1, 0.86, Math.min(1, run));
          q.aim = -(i ? 0.5 : 0.16) * (0.35 + 0.65 * run) + (0.07 + 0.05 * run) * Math.sin(time * (1.4 + 2.2 * run) - i) - 0.3 * raise - 0.45 * falling - Math.max(0, this.lean.x) - (act === 'sniff' ? mind.amount * (0.25 + 0.12 * Math.sin(time * 11)) : 0) - 0.35 * this.stretch;
        }
        continue;
      }
      for (let i = 0; i < arm.parts.length; i++) arm.parts[i]!.aim = (i ? 0.4 : 1) * (run * ((i ? 0.75 : 0.36) * Math.sin(beat - 0.9 * i) - 0.3 * up) + up * raise + 0.35 * alarm * Math.sin(time * 15 + k * 2 + i) + 0.035 * Math.sin(time * 1.3 + k + i));
    }
    const wag = act === 'you' || act === 'glance' ? 0.2 * mind.amount * Math.sin(time * 9) : 0;
    for (const t of soft.tails) for (let i = 0; i < t.length; i++) t[i]!.aim = (0.05 + 0.07 * p.curious) * Math.sin(time * lerp(1.1, 2.1, p.nervous) - i * 0.8) + run * 0.13 * Math.sin(2 * beat - i * 0.9) + wag * (i ? 0.7 : 1) + 0.1 * this.mind.calm * (i ? 0 : 1) + (0.42 * this.stretch - 0.12 * this.slump - 0.3 * rising + 0.3 * falling) * (i ? 0.6 : 1);
    for (let i = 0; i < soft.horns.length; i++) { const tw = (time * 0.31 + i * 0.37) % 1; soft.horns[i]!.aim = 0.12 * mind.wide * (i % 2 ? 1 : -1) * 0.5 + (tw < 0.05 ? 0.16 * Math.sin(tw * 126) : 0) * (0.4 + p.nervous) + (act === 'sniff' ? 0.1 * mind.amount * Math.sin(time * 14 + i) : 0); }
    for (const h of soft.heads) for (let i = 0; i < h.length; i++) h[i]!.aim = (mind.head + 0.05 * run * Math.sin(2 * beat + 1) - (i ? 0 : 0.7 * this.lean.x)) / h.length + (0.24 * rising - 0.1 * falling + 0.2 * this.slump - 0.16 * this.effort) / h.length;
    const spread = b.gliding ? 1 : air && !b.hopping ? (b.blown ? 0.7 : 0.75) : act === 'preen' ? 0.55 * mind.amount : 0.8 * alarm;
    const work = b.gliding ? 1 : air && !b.hopping ? 0.35 : act === 'preen' ? 0.35 * mind.amount : 0.8 * alarm;
    soft.fly(dt, stage.on ? 0 : spread, b.gliding, work, time);
  }

  private root(b: Body, dir: number, pitch: number, alpha: number): void {
    const { pose, legs, stage, mind, p, time, rig } = this, j = pose.joints[0]!, how = rig.locomotion, L = this.reach, k = stage.on ? stage.alive : 1;
    const pace = clamp(Math.abs(b.vx) / this.a.walkSpeed, 0, 1.2) * (b.mode === 'ground' ? 1 : 0), beat = TAU * legs.cycle;
    const breathe = Math.sin(time * TAU * lerp(0.22, 0.42, p.nervous) * (1 + 0.8 * this.exert)), puff = 1 + k * (0.022 + 0.014 * this.exert) * breathe + stage.breath;
    if (this.spine) { this.spine.apply(k, this.s.y); return; }
    const shiver = mind.habit === 'shiver' ? 0.035 * mind.amount * Math.sin(time * 75) : 0, wag = mind.habit === 'shake' ? 0.11 * mind.amount * Math.min(1, 5 / rig.bounds.w) * Math.sin(time * 46) : 0;
    if (how === 'roll') {
      const c = Math.cos, q = lerp(this.rollWas, b.roll, alpha) * dir + this.upright, { hub } = this, dx = j.x - hub.x, dy = j.y - hub.y, up = this.support(q) + hub.y;
      pose.set(0, hub.x + dx * c(q) - dy * Math.sin(q), hub.y + dx * Math.sin(q) + dy * c(q) - up - (1 / Math.max(0.5, c(pitch)) - 1) * -hub.y, q, puff, puff);
      return;
    }
    const sq = how === 'legs' ? this.squash.x : 0, wob = b.wobble > 0 && b.mode === 'ground' ? 0.13 * b.wobble * Math.sin(time * 10.5) : 0;
    const bob = pace * L * lerp(0.035, 0.06, p.heavy) * (Math.cos(2 * beat + 0.4) + 0.4) + this.effort * 0.03 * Math.sin(time * 13);
    const turn = k * (pitch * dir + this.lean.x + 0.03 * pace * Math.sin(beat) + wob + 0.06 * legs.tip - 0.09 * (mind.habit === 'yawn' ? mind.amount : 0) + wag) + stage.tilt;
    const drop = k * (legs.feet.length ? -sq * (sq < 0 ? 1.35 : 0.5) * L + bob + legs.dip + 0.09 * mind.calm * p.lazy * L + L * (legs.feet.length >= 3 ? 0.12 * this.stretch + 0.17 * this.slump : 0.34 * this.slump - 0.06 * this.stretch) : 0) - (stage.on ? stage.hover : 0);
    const ox = k * (this.sway.x * L * 0.8 + shiver) + 0.35 * L * k * this.lean.x * 0.3 + k * this.effort * (0.10 + 0.05 * Math.sin(time * 7)), cp = Math.cos(k * pitch * dir), sp = Math.sin(k * pitch * dir);
    const flatter = 1 + 0.55 * k * sq;
    pose.set(0, j.x * cp - j.y * sp + ox, j.x * sp + j.y * cp + drop, turn, puff / flatter, puff * flatter);
  }

  // ---- out to the world ----

  private write(b: Body, x: Tern, y: Tern, alpha: number, dt: number): void {
    const ink = b.mode === 'ink', t = this.run(b, alpha, dt);
    const { rig, stage, verts, restX, restY, out, pose, top, spine, spineShare } = this, k = stage.on ? stage.alive : 1, f = rig.facing, how = rig.locomotion;
    const e = stage.on || this.flip >= 1 ? 1 : -Math.cos(Math.PI * easeInOut(this.flip)), turned = Math.sqrt(Math.max(0, 1 - e * e)), seen = stage.on ? stage.dir : this.dir * e;
    this.edge = stage.on ? Math.sqrt(Math.max(0, 1 - stage.dir * stage.dir)) : turned;
    this.hand = f * (Math.sign(seen) || 1);
    const jelly = how === 'hop' || how === 'roll', sy = jelly && !(stage.on && stage.alive === 0) ? 1 + this.squash.x : 1, sx = 1 / sy, bend = jelly ? this.bend.x / Math.max(0.3, top) : 0;
    const size = stage.on ? stage.scale : 1, X = stage.on ? stage.x : ink ? (this.home ? b.inkTo.x : b.inkFrom.x) : x, Y = (stage.on ? stage.y : ink ? (this.home ? b.inkTo.y : b.inkFrom.y + 0.6 * (1 - (1 - Math.min(1, t / 0.2)) ** 2)) : y) - (turned > 0 ? 0.1 + 0.05 * top : 0) * turned - this.leapHeight;
    const spin = stage.on ? stage.turn : this.spin, cs = Math.cos(spin), sn = Math.sin(spin), mid = -0.45 * top
    const near = 1 / Math.max(0.3, rig.bounds.w), sheer = 0.09 * turned * (this.dir > 0 ? 1 : -1);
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
      verts[o] = X + wx; verts[o + 1] = Y + mid * size + wy;
      verts[o + 4] = ax * cs - ay * sn; verts[o + 5] = ax * sn + ay * cs; verts[o + 6] = z;
    }
    this.eyeX = verts[this.eye * STRIDE]!; this.eyeY = verts[this.eye * STRIDE + 1]!;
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
    this.patchCount = 0;
    if (this.progress > 0 || this.stage.on && this.stage.feet === 0) return;
    for (let i = 0; i < n; i++) { const f = legs.feet[i]!; this.patch(x, legs.worldX(i, s), legs.worldY(i, s) + f.sole, f.pad, 1); }
    if (this.spine) for (const i of Spine.SPOTS) this.patch(x, x + this.spine.x[i]! * s.dir, this.spine.under(i) + (this.stage.on ? this.stage.y - y : 0), 0.065 * bounds.w, 0.8);
    else if (!n) this.patch(x + this.seat * this.hand * this.rig.facing, x + this.seat * this.hand * this.rig.facing, y - this.leapHeight, locomotion === 'roll' ? 0.17 * bounds.w : 0.9 * this.width, 1);
  }
  /** One dark spot under something that touches, or nearly touches, the ground at wx. */
  private patch(x: Tern, wx: Tern, foot: Tern, half: Tern, full: number): void {
    const near = this.flip < 1 ? Math.abs(Math.cos(Math.PI * easeInOut(this.flip))) : 1, px = x + (wx - x) * near, g = this.ground(px), up = Math.max(0, g - foot);
    const strength = full * (1 - smooth(0.04, 0.45, up) * (1 - 0.18 * clamp(1.6 - up, 0, 1))), { patches } = this, o = 4 * this.patchCount;
    if (isVoid(g) || strength < 0.01 || this.patchCount >= PATCHES) return;
    patches[o] = px; patches[o + 1] = g; patches[o + 2] = half * (1 + 0.5 * up); patches[o + 3] = strength; this.patchCount++;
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
