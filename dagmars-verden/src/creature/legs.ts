// Feet. A planted foot does not move until it is lifted: everything above it adapts.
import { clamp, damp, lerp, smooth } from '../core/math';
import type { Limb, Tern } from '../core/types';
import { isVoid } from '../sim/terrain';
import type { Face } from './face';
import type { Pose } from './skeleton';

/** World y of the ground at world x; a huge y where there is none. */
export type Ground = (x: Tern) => Tern;
/** Where the body is and what it does, as the feet need to know it. */
export type Stance = {
  x: Tern; y: Tern; dir: 1 | -1;
  /** Speed along the nose, tern/s. */
  speed: number;
  /** Top speed of this body. */
  top: number;
  grounded: boolean;
  /** Vertical speed and seconds in the air. */
  vy: number; airTime: number; gliding: boolean;
  /** A clock for small nervous movements. */
  time: number;
  ground: Ground;
  /** Hangs by its front feet from the edge at hookX, hookY. */
  hook: boolean; hookX: Tern; hookY: Tern;
  /** Slides down a slope it cannot stand on. */
  skid: boolean;
  /** 0..1 in water without ground, how much it works there, and how far it has given up: sinking, everything trails upwards. */
  swim: number; stroke: number; sink: number;
  /** 0..1 on tiptoe. */
  soft: number;
  /** Climbs on something sticky. A tall body holds itself upright there, its feet this far below its hips, in parts of the leg. */
  sticky: boolean; hang: number;
  /** There is only a little ground here: the feet come together on it. 0..1 runs for its life: hind legs together, then the front ones. */
  huddle: boolean; gallop: number;
};
export type Footfall = { x: Tern; y: Tern; /** 0..1 */ strength: number };

const PLANTED = 0, SWING = 1, FREE = 2;
const STRETCH = 1.22;
/** On more than two legs a walking foot belongs this much under its hip, the rest where it was drawn. */
const GATHER = 0.6;
/** A sole closer to the ground than this counts as standing on it. */
const SOLE = 0.16;
/** A standing foot presses into the ground this far below the drawn end of the leg. */
const PRESS = 0.05;

export type Foot = {
  upper: number; lower: number; hip: { x: Tern; y: Tern }; home: { x: Tern; y: Tern };
  l1: Tern; l2: Tern; len: Tern; /** Straight distance from hip to foot at rest. */ chord: Tern; bend: 1 | -1;
  /** Height of the ankle over the sole, and how far the foot hangs above the ground at rest: a leg drawn a little short stretches down to it. */
  sole: Tern; peg: Tern; /** Half width of its shadow, and how far it may swing to each side before it tangles with the next leg. */ pad: Tern; room: Tern;
  /** Where the foot belongs right now, along the nose: as drawn when standing, under the hip when walking, or a straddled leg would never pass the other. */
  mid: Tern;
  /** Width of the leg against its length, 0..1: a fat leg shortens where a thin one bends. */
  fat: number;
  phase: number; /** And in a gallop. */ rush: number; was: number; state: number;
  /** World position while planted or swinging. */
  x: Tern; y: Tern; fromX: Tern; fromY: Tern; u: number; time: number; hold: number;
  /** Body-space position while free. */
  bx: Tern; by: Tern;
  /** The sole in body space after solve, and its turn: it lies on the ground while the leg above it swings. */
  sx: Tern; sy: Tern; tilt: number; slope: number;
  /** Height of the ground when it was put down: a floor that moves takes the foot along. */
  floor: Tern;
  /** Where it let go of the resin, and what is left of the thread, 1..0. */
  tx: Tern; ty: Tern; thread: number;
};

export class Legs {
  readonly feet: Foot[];
  readonly falls: Footfall[]; fallCount = 0;
  /** 0..1 through one full round of steps. */
  cycle = 0;
  /** How much the body sinks to let a short leg reach the ground, and to which side it falls. */
  dip = 0; tip = 0;
  /** Foot lifted by an idle habit: index or -1, and its offset from home. */
  idleFoot = -1; idleX = 0; idleY = 0;
  /** Longest leg, 0 without legs. */
  readonly length: Tern;
  /** Only feet below this index may touch the ground: the awakening puts them down one at a time. */
  allowed = 99;
  /** Ground covered under the body by one foot at full speed. */
  private reach: Tern;
  private stride = 1; private duty = 0.6;

  constructor(private pose: Pose, limbs: readonly Limb[]) {
    const { rig, joints } = pose;
    this.feet = limbs.filter((l) => l.kind === 'leg' && l.bones.length > 0).map((l) => {
      const upper = l.bones[0]!, lower = l.bones[l.bones.length - 1]!, a = joints[upper]!, k = joints[lower]!;
      const home = { x: (l.tip.x - rig.origin.x) * rig.facing, y: Math.min(0, l.tip.y - rig.origin.y) };
      const chord = Math.max(0.05, Math.hypot(home.x - a.x, home.y - a.y)), off = ((k.x - a.x) * (home.y - a.y) - (k.y - a.y) * (home.x - a.x)) / chord;
      const l1 = upper === lower ? chord / 2 : Math.max(0.02, a.len), l2 = upper === lower ? chord / 2 : Math.max(0.02, k.len);
      return {
        upper, lower, hip: { x: a.x, y: a.y }, home, l1, l2, len: Math.max(chord, 0.1), chord, bend: (Math.abs(off) > 0.09 * chord ? Math.sign(off) : 0) as 1 | -1,
        sole: Math.min(PRESS, -home.y), pad: clamp(0.55 * (l.area / Math.max(0.3, l.length)) + 0.12, 0.24, 0.65), room: 9, peg: Math.max(0, -home.y - SOLE - 0.2 * chord), mid: home.x, fat: clamp((2.2 * l.area) / (chord * chord) - 0.25, 0, 1), phase: 0, rush: 0, was: 0, state: FREE, x: 0, y: 0, fromX: 0, fromY: 0, u: 0, time: 0.2, hold: 0, bx: home.x, by: home.y, sx: home.x, sy: home.y, tilt: 0, slope: 0, floor: 0, tx: 0, ty: 0, thread: 0,
      };
    }).sort((a, b) => a.home.x - b.home.x);
    const n = this.feet.length;
    this.feet.forEach((f, i) => {
      f.phase = n <= 1 ? 0 : n === 2 ? i * 0.5 : n === 4 ? (i === 0 || i === 3 ? 0 : 0.5) + (i > 1 ? 0.07 : 0) : n === 3 ? i / 3 : (i * 0.38) % 1;
      f.rush = n === 4 ? [0, 0.14, 0.48, 0.34][i]! : f.phase; f.was = f.phase;
      // Straight legs: knees go forward, but the hind legs of a four-legged body fold the other way.
      f.bend ||= n >= 4 && i < n / 2 ? -1 : 1;
    });
    if (n >= 3 && n <= 4) this.feet.forEach((f, i) => {
      const mid = (g: Foot) => lerp(g.home.x, g.hip.x, GATHER), next = Math.min(...this.feet.filter((_, k) => Math.abs(k - i) === 1).map((g) => Math.abs(mid(g) - mid(f))));
      f.room = Math.max(0.2 * f.len, 0.5 * next + 0.07 * f.len + 0.1);
    });
    this.length = this.feet.reduce((m, f) => Math.max(m, f.len), 0);
    this.reach = Math.min(this.length * (n >= 5 ? 0.42 : 0.95) * (1 - 0.4 * (this.feet[0]?.fat ?? 0)), 2 * this.feet.reduce((m, f) => Math.min(m, f.room), 9));
    this.falls = Array.from({ length: 16 }, () => ({ x: 0, y: 0, strength: 0 }));
  }

  /** Goes on in the stride of the body this one came out of: what stood there still does, and keeps its turn, also where one is missing now. dx, dy: how far the middle of the body has moved. */
  takeOver(from: Legs, dx: Tern, dy: Tern, dir: number): void {
    const { rig } = this.pose, { rig: was } = from.pose;
    this.cycle = from.cycle; this.dip = from.dip; this.tip = from.tip; this.stride = from.stride; this.duty = from.duty;
    for (const f of this.feet) for (const o of from.feet) {
      if (Math.hypot((f.home.x * rig.facing + rig.origin.x) - (o.home.x * was.facing + was.origin.x), f.home.y + rig.origin.y - o.home.y - was.origin.y) > 0.35) continue;
      f.phase = o.phase; f.rush = o.rush; f.was = o.was; f.state = o.state; f.x = o.x; f.y = o.y; f.fromX = o.fromX; f.fromY = o.fromY; f.u = o.u; f.time = o.time; f.hold = o.hold;
      f.bx = o.bx - dx * dir; f.by = o.by - dy; f.slope = o.slope; f.tilt = o.tilt; f.floor = o.floor;
    }
  }

  /** The body has been turned over like a sheet of paper: the feet went with it. */
  release(s: Stance): void {
    for (const f of this.feet) if (f.state !== FREE) this.free(f, (f.x - s.x) * -s.dir, f.y - s.y);
  }
  /** They hang where they were drawn, and have stood nowhere. */
  home(): void { for (const f of this.feet) this.free(f, f.home.x, f.home.y); }
  private free(f: Foot, bx: Tern, by: Tern): void { f.state = FREE; f.bx = bx; f.by = by; f.hold = 0; }

  /** The frame the feet are counted in has turned: those that stand stay where they are in the world. */
  turn({ dc: c, ds: s, x0, y0 }: Face): void {
    for (const f of this.feet) {
      let x = f.x - x0, y = f.y - y0; f.x = x0 + x * c + y * s; f.y = y0 + y * c - x * s;
      x = f.fromX - x0; y = f.fromY - y0; f.fromX = x0 + x * c + y * s; f.fromY = y0 + y * c - x * s;
      x = f.tx - x0; y = f.ty - y0; f.tx = x0 + x * c + y * s; f.ty = y0 + y * c - x * s;
      f.floor = NaN;
    }
  }

  step(dt: number, s: Stance): void {
    this.fallCount = 0;
    const n = this.feet.length;
    if (!n) return;
    const pace = Math.abs(s.speed), run = clamp(pace / Math.max(s.top, 0.1), 0, 1.3), walking = smooth(0.05, 0.5, pace);
    this.duty = lerp(n >= 5 ? 0.66 : 0.64, n >= 5 ? 0.55 : 0.47 + 0.13 * this.feet[0]!.fat, clamp(run, 0, 1));
    const travel = this.reach * lerp(0.44, 1, run) + 0.12;
    // Very short legs must take longer steps than they can reach rather than blur.
    this.stride = Math.max(travel / this.duty, pace / 5.2);
    if (s.grounded) this.cycle = (this.cycle + (pace * dt) / this.stride) % 1; else if (s.swim > 0.1) this.cycle = (this.cycle + s.stroke * dt) % 1;
    const swing = (pace > 0.3 ? clamp(((1 - this.duty) * this.stride) / pace, 0.08, 0.3) : 0.17) * (1 + 0.5 * s.soft);
    const gather = n >= 5 ? 0 : (n === 2 ? 0.92 : GATHER) * Math.max(walking, s.hang);
    let up = 0, weight = 0, dip = 0, tip = 0;
    for (const f of this.feet) if (f.state === SWING) up++;
    for (let i = 0; i < n; i++) {
      const f = this.feet[i]!;
      f.mid = lerp(f.home.x, this.pose.mapX(this.parent(f), f.hip.x, f.hip.y), gather) - 0.8 * s.hang * f.len;
      f.thread = Math.max(0, f.thread - dt / 0.42);
      if (s.hook) { this.haul(f, i, dt, s); continue; }
      if (s.skid) { this.skid(f, i, dt, s); continue; }
      if (!s.grounded || i >= this.allowed || i === this.idleFoot) { this.fly(f, i, dt, s); continue; }
      const p = (this.cycle + lerp(f.phase, f.rush, s.gallop)) % 1, lead = s.speed * this.duty * (this.stride / Math.max(pace, 0.3)) * 0.5 * walking;
      const due = pace > 0.3 && p >= this.duty && f.was < this.duty;
      f.was = p;
      if (f.state === FREE) this.land(f, s, lead);
      else if (f.state === PLANTED) {
        const g = s.ground(f.x);
        if (Math.abs(g - f.floor) < 0.4) { if (g !== f.floor) f.slope = slopeAt(s, f.x); f.y += g - f.floor; }
        f.floor = g;
        const lost = pace < 0.3 && Math.abs(this.footing(f, s, s.x + s.dir * f.mid) - f.x) > 0.12 * f.len + 0.05 && up < Math.max(1, n >> 1) && !this.neighbourUp(i);
        if (due || lost || this.tooFar(f, s)) { f.state = SWING; f.fromX = f.x; f.fromY = f.y; f.u = 0; f.time = swing; up++; if (s.sticky) { f.tx = f.x; f.ty = f.y + f.sole; f.thread = 1; } }
      }
      if (f.state === SWING) this.swing(f, dt, s, lead, walking);
      if (f.state === PLANTED) { const w = 0.7 + 0.3 * walking; weight++; dip += f.peg * w; tip += f.peg * w * Math.sign(f.home.x || 1); }
    }
    this.dip = damp(this.dip, weight ? (0.75 * dip) / weight : 0, 14, dt);
    this.tip = damp(this.tip, weight ? tip / weight : 0, 12, dt);
  }

  /** Front feet hold on to the edge, the others pedal for a foothold below it. */
  private haul(f: Foot, i: number, dt: number, s: Stance): void {
    if (f.state !== FREE) this.free(f, (f.x - s.x) * s.dir, f.y - s.y);
    const n = this.feet.length, first = n >> 1, beat = 17 * s.airTime + 2.6 * i;
    f.hold += dt;
    if (i >= first) { f.bx = damp(f.bx, (s.hookX - s.x) * s.dir + (0.06 + 0.13 * (i - first)) * f.len, 24, dt); f.by = damp(f.by, s.hookY - s.y - f.sole, 24, dt); return; }
    f.bx = damp(f.bx, f.home.x + f.len * (0.06 + 0.2 * Math.sin(beat)), 20, dt); f.by = damp(f.by, f.home.y - f.len * (0.06 + 0.24 * Math.max(0, Math.cos(beat))), 20, dt);
  }
  /** Heels in, and still going down. */
  private skid(f: Foot, i: number, dt: number, s: Stance): void {
    if (f.state !== FREE) this.free(f, (f.x - s.x) * s.dir, f.y - s.y);
    const x = f.home.x + 0.14 * f.len * Math.sin(31 * s.time + 2.1 * i), g = s.ground(s.x + s.dir * x) - s.y;
    f.bx = damp(f.bx, x, 22, dt); f.by = damp(f.by, (isVoid(g + s.y) ? f.home.y : clamp(g, -1.1 * f.len, 0.6 * f.len)) - f.sole, 22, dt);
    f.slope = slopeAt(s, s.x + s.dir * f.bx);
  }

  /** World x near `to` where the leg has room to stand: before a wall it puts the foot down in front of it. */
  private footing(f: Foot, s: Stance, to: Tern): Tern {
    const hip = s.y + this.pose.mapY(this.parent(f), f.hip.x, f.hip.y) + f.sole + lerp(0.5, 0.78, f.fat) * f.chord;
    for (let k = 0; k < 6 && (s.ground(to) < hip || s.huddle && isVoid(s.ground(to))); k++) to = lerp(to, s.x, 0.22);
    return to;
  }
  private neighbourUp(i: number): boolean { return this.feet[i - 1]?.state === SWING || this.feet[i + 1]?.state === SWING; }
  private tooFar(f: Foot, s: Stance): boolean {
    const hx = this.pose.mapX(this.parent(f), f.hip.x, f.hip.y), hy = this.pose.mapY(this.parent(f), f.hip.x, f.hip.y);
    if (Math.abs((f.x - s.x) * s.dir - (s.huddle ? (this.footing(f, s, s.x + s.dir * f.mid) - s.x) * s.dir : f.mid)) > 0.62 * this.reach + 0.3) return true;
    return Math.hypot((f.x - s.x) * s.dir - hx, f.y - s.y - hy) > STRETCH * Math.max(f.chord, 0.94 * (f.l1 + f.l2));
  }
  private parent(f: Foot): number { return this.pose.joints[f.upper]!.parent; }

  private land(f: Foot, s: Stance, lead: number): void {
    const x = s.x + s.dir * f.bx, g = s.ground(this.footing(f, s, s.x + s.dir * (f.mid + lead)));
    if (isVoid(g) || Math.abs(g - s.y) > 1.6 * f.len + 0.4) return this.dangle(f);
    f.state = SWING; f.fromX = x; f.fromY = s.y + f.by; f.u = 0.45;
    f.time = clamp(0.05 + 0.1 * Math.abs(g - f.sole - f.fromY), 0.05, 0.16);
  }
  /** Over a hole: the leg just hangs there. */
  private dangle(f: Foot): void { f.bx = lerp(f.bx, f.home.x, 0.2); f.by = lerp(f.by, f.home.y, 0.2); }

  private swing(f: Foot, dt: number, s: Stance, lead: number, walking: number): void {
    f.u = Math.min(1, f.u + dt / f.time);
    const left = (1 - f.u) * f.time, to = this.footing(f, s, s.x + s.dir * (f.mid + lead + s.speed * left)), g = s.ground(to);
    if (isVoid(g) || Math.abs(g - s.y) > 1.6 * f.len + 0.4) return this.free(f, (f.x - s.x) * s.dir, f.y - s.y);
    f.slope = slopeAt(s, to);
    // On tiptoe it reaches out first and comes down last.
    const e = smooth(0, 1 - 0.3 * s.soft, f.u), low = g - f.sole - Math.max(0, f.peg - 0.3 * f.chord) * (1 - 0.75 * walking);
    f.x = lerp(f.fromX, to, e);
    const here = s.ground(f.x), up = (0.05 + (0.1 + 0.13 * walking) * f.len) * Math.sin(Math.PI * f.u ** 0.8) + 0.26 * s.soft * f.len * Math.sin(Math.PI * f.u ** 1.25);
    f.y = lerp(f.fromY, low, e) - up;
    if (!isVoid(here)) f.y = Math.min(f.y, here - f.sole - 0.5 * up);
    if (f.u < 1) return;
    f.state = PLANTED; f.y = low; f.floor = NaN;
    const e2 = this.falls[this.fallCount];
    if (!e2 || f.peg > 0.6 * f.len) return;
    e2.x = f.x; e2.y = g; e2.strength = clamp(0.35 + 0.5 * walking + 0.02 * Math.max(0, s.vy), 0, 1); this.fallCount++;
  }

  /** Dog paddle: pull back with a long leg, come forward with it folded. Whoever sinks lets them trail. */
  private paddle(f: Foot, i: number, dt: number, s: Stance): void {
    const { pose } = this, q = this.parent(f), n = this.feet.length, hx = pose.mapX(q, f.hip.x, f.hip.y), hy = pose.mapY(q, f.hip.x, f.hip.y), p = (this.cycle + f.phase) % 1, work = 0.35 + 0.65 * smooth(0.5, 1.2, s.stroke);
    const pull = p < 0.45, u = pull ? p / 0.45 : (p - 0.45) / 0.55, e = smooth(0, 1, u), swing = (n >= 5 ? 0.45 : 0.85) * work;
    // Where it was drawn, from the hip; a crawling body keeps its legs in line behind it.
    const at = Math.atan2(f.home.x - f.hip.x, f.home.y - f.hip.y) * 0.6 - pose.turn[0]! + (n === 2 ? -0.25 : 0.1);
    const a = at + (pull ? lerp(1, -1, e) : lerp(-1, 1, e)) * swing, r = f.chord * (pull ? 0.98 : 0.98 - 0.36 * work * Math.sin(Math.PI * u));
    const drift = 0.22 * f.len * Math.sin(1.7 * s.time + 1.9 * i), x = lerp(hx + Math.sin(a) * r, hx + (f.hip.x > 0 ? 0.3 : -0.3) * f.len + drift, s.sink), y = lerp(hy + Math.cos(a) * r, hy - f.chord * (0.42 + 0.08 * Math.cos(1.3 * s.time + i)), s.sink);
    f.bx = damp(f.bx, x, 14 - 9 * s.sink, dt); f.by = damp(f.by, y, 14 - 9 * s.sink, dt);
    const g = s.ground(s.x + s.dir * f.bx) - s.y - f.sole;
    if (f.by > g && g > -1.2 * f.len) f.by = g;
  }

  private fly(f: Foot, i: number, dt: number, s: Stance): void {
    if (s.swim > 0.3 && i !== this.idleFoot) { if (f.state !== FREE) this.free(f, (f.x - s.x) * s.dir, f.y - s.y); this.paddle(f, i, dt, s); return; }
    if (f.state !== FREE) {
      const bx = (f.x - s.x) * s.dir, by = f.y - s.y;
      // Pushing off: the foot stays on the ground until the leg is as long as it gets.
      if (!s.grounded && f.state === PLANTED && s.vy < 0 && s.airTime < 0.12 && !this.tooFar(f, s) && i < this.allowed) return;
      this.free(f, bx, by);
    }
    const rise = smooth(0.5, 7, -s.vy), fall = smooth(1.5, 8, s.vy), L = f.len * (this.feet.length === 1 ? 0.35 : 1), odd = i % 2 ? 1 : -1, hind = i < this.feet.length / 2, tuck = (1 - rise) * (1 - fall) * smooth(0.08, 0.25, s.airTime);
    let x = f.home.x, y = f.home.y;
    if (i === this.idleFoot) { x += this.idleX; y += this.idleY; }
    else if (!s.grounded) {
      const paddle = fall * 0.12 * Math.sin(s.airTime * 19 + i * 2.4);
      // On the way up the front ones reach ahead and the hind ones trail; drawn in at the top; on the way down all of them feel for the ground.
      const pair = this.feet.length === 2, ahead = pair ? (hind ? -0.4 : 0.22) : hind ? -0.56 : 0.5;
      x += L * (ahead * rise + (hind ? 0.2 : -0.14) * tuck + ((hind ? -0.06 : 0.3) + paddle) * fall + 0.07 * odd * (rise + fall)); y -= L * ((hind ? 0.02 : pair ? 0.2 : 0.34) * rise + (0.44 + 0.06 * odd) * tuck + (0.04 * odd - 0.07) * fall);
      if (s.gliding) { x = f.home.x - 0.34 * L; y = f.home.y - 0.22 * L - 0.05 * L * odd; }
    }
    f.hold += dt;
    const rate = i === this.idleFoot ? 26 : 13;
    f.bx = damp(f.bx, x, rate, dt); f.by = damp(f.by, y, rate, dt);
    const g = s.ground(s.x + s.dir * f.bx) - s.y - f.sole;
    if (s.vy >= 0 && f.by > g && g > -1.2 * L) f.by = g;
  }

  /** Two-bone IK from the hips the body gives us to the feet. Straight legs mostly shorten, so a line stays a line. k: 0 keeps the knee where it was drawn. */
  solve(f: Foot, s: Stance, k: number): void {
    const { pose } = this;
    const p = this.parent(f), hx = pose.mapX(p, f.hip.x, f.hip.y), hy = pose.mapY(p, f.hip.x, f.hip.y);
    let dx = (f.state === FREE ? f.bx : (f.x - s.x) * s.dir) - hx, dy = (f.state === FREE ? f.by : f.y - s.y) - hy;
    const want = Math.max(1e-3, Math.hypot(dx, dy)), far = STRETCH * 1.2 * Math.max(f.chord, f.l1 + f.l2), d = Math.min(want, far);
    dx /= want; dy /= want;
    const r = d / f.chord, scale = r < 1 ? Math.max(0.62, lerp(1, r, lerp(0.55, 0.9, f.fat))) : Math.max(1, d / (0.998 * (f.l1 + f.l2)));
    const a = f.l1 * scale, b = f.l2 * scale, c = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), out = a * Math.sqrt(1 - c * c) * f.bend, { x, y } = pose.joints[f.lower]!;
    const kx = lerp(pose.mapX(p, x, y), hx + dx * a * c + dy * out, k), ky = lerp(pose.mapY(p, x, y), hy + dy * a * c - dx * out, k);
    f.sx = hx + dx * d; f.sy = hy + dy * d;
    if (f.upper === f.lower) pose.span(f.upper, hx, hy, f.sx, f.sy);
    else { pose.span(f.upper, hx, hy, kx, ky); pose.span(f.lower, kx, ky, f.sx, f.sy); }
    // A fat foot is too stiff to fold itself around a corner.
    const shin = 0.75 * pose.turn[f.lower]!, flat = f.slope * (1 - 0.65 * f.fat);
    f.tilt = s.skid ? flat : f.state === PLANTED ? lerp(flat, shin, 0.35 * (1 - f.fat)) : f.state === SWING ? lerp(flat, shin, lerp(0.35 * (1 - f.fat), 1, Math.sin(Math.PI * f.u))) : lerp(f.tilt, shin, 0.3);
  }

  /** Where foot i is in the world. */
  worldX(i: number, s: Stance): Tern { const f = this.feet[i]!; return f.state === FREE ? s.x + s.dir * f.bx : f.x; }
  worldY(i: number, s: Stance): Tern { const f = this.feet[i]!; return f.state === FREE ? s.y + f.by : f.y; }
}

/** The angle of the ground at x as the body sees it. */
function slopeAt(s: Stance, x: Tern): number {
  const a = s.ground(x - 0.15), b = s.ground(x + 0.15);
  return isVoid(a) || isVoid(b) ? 0 : clamp(Math.atan2(b - a, 0.3), -0.7, 0.7) * s.dir;
}
