import { rng, type Rng } from '../src/core/rng';
import type { Abilities, Rig, Tern } from '../src/core/types';
import { canGlide, sinkSpeed } from '../src/sim/body';
import { Gestures, type OnScreen } from '../src/sim/gesture';
import { profileAt, type PageDef } from '../src/sim/page';
import { PageRun } from '../src/sim/run';
import { climbTop, isVoid } from '../src/sim/terrain';

/** Seconds from seeing to doing, and the spread of every timed movement. */
const REACTION = 0.2, JITTER = 0.055;
const SCREEN_W = 1180, FLOOR_Y = 600, K = SCREEN_W / 32;
const TICK = 1 / 60;
type Seen = { x: Tern; y: Tern; vx: number; vy: number; air: boolean; blocked: number };
export type HumanResult = { solved: boolean; seconds: number; attempts: number; run: PageRun };

/**
 * A child's finger on the glass: sees everything 200 ms late, points roughly, flicks unevenly, and goes through the real
 * gesture code. Knows only what is on screen: where the ground ends, that wings are for flapping, and that the red thing matters.
 */
class Human {
  private readonly r: Rng;
  private readonly hands = new Gestures();
  private readonly memory: Seen[] = [];
  private readonly at: OnScreen;
  private down = false;
  private fx = 0; private fy = 0;
  private wobbleX = 0; private wobbleY = 0;
  /** Seconds into the current flick, or -1. */
  private flick = -1;
  private flickRise = 0; private flickTime = 0;
  private planned = -1;
  private rest = 0.6;
  private stuck = 0;
  private care: Tern;
  private time = 0;

  constructor(readonly run: PageRun, seed: number) {
    this.r = rng(seed * 7717 + 5);
    this.care = 0.5;
    this.at = { x: 0, y: FLOOR_Y, halfW: (run.body.rig.bounds.w / 2) * K, height: run.body.shape.height * K, airborne: false };
  }

  step(): void {
    const b = this.run.body, now = this.time * 1000;
    this.memory.push({ x: b.x, y: b.y, vx: b.vx, vy: b.vy, air: b.mode === 'air', blocked: b.blocked });
    const seen = this.memory[Math.max(0, this.memory.length - 1 - Math.round(REACTION / TICK))]!;
    this.at.x = SCREEN_W * 0.38; this.at.y = FLOOR_Y; this.at.airborne = b.mode === 'air';
    if (b.mode === 'ink' || b.mode === 'topple') this.startOver(now); else this.think(seen, now);
    this.run.step(this.hands.read(now, this.at));
    this.time += TICK;
  }

  private gauss(): number { return (this.r() + this.r() + this.r() - 1.5) * 1.15; }

  private startOver(now: number): void {
    if (this.down) { this.hands.up(1, now); this.down = false; }
    this.planned = -1; this.flick = -1; this.memory.length = 0; this.stuck = 0;
    this.rest = 0.35 + 0.4 * this.r();
    // Next time a little earlier or later than last time.
    this.care = 0.15 + 0.9 * this.r();
  }

  private think(seen: Seen, now: number): void {
    if (this.rest > 0) { this.rest -= TICK; return; }
    this.wobbleX += (this.gauss() * 30 - this.wobbleX) * 0.05; this.wobbleY += (this.gauss() * 16 - this.wobbleY) * 0.05;
    this.point(seen, now);
    if (this.flick < 0) this.decide(seen);
  }

  /** Points about eight squares ahead, or at the well once it is near. */
  private point(seen: Seen, now: number): void {
    const goal = this.run.page.goal.x - seen.x, ahead = !this.run.restored && Math.abs(goal) < 8 ? goal : 8;
    this.fx = SCREEN_W * 0.38 + ahead * K * 0.95 + this.wobbleX;
    this.fy = FLOOR_Y - 60 + this.wobbleY;
    if (this.flick >= 0) {
      this.flick += TICK;
      const u = this.flick / this.flickTime;
      this.fy -= this.flickRise * (u < 1 ? u : Math.max(0, 1.6 - u * 0.6));
      if (u > 2.7) this.flick = -1;
    }
    if (this.down) this.hands.move(1, this.fx, this.fy, now);
    else { this.hands.down(1, this.fx, this.fy, now); this.down = true; }
    // Lets go to drop onto the well instead of sailing past it.
    if (seen.air && !this.run.restored && goal < 1 && this.flick < 0) { this.hands.up(1, now); this.down = false; this.rest = 0.25; }
  }

  private startFlick(): void { this.flick = 0; this.flickRise = 55 + 50 * this.r(); this.flickTime = 0.07 + 0.05 * this.r(); this.planned = -1; }

  private decide(seen: Seen): void {
    const b = this.run.body;
    if (this.planned >= 0) { this.planned -= TICK; if (this.planned < 0) this.startFlick(); return; }
    if (seen.air) {
      if (b.a.flaps && seen.vy > 0.5 && b.flapsLeft > 0 && !this.landingSoon(seen)) this.plan(0.02);
      return;
    }
    this.stuck = Math.abs(seen.vx) < 0.4 && b.mode === 'ground' ? this.stuck + TICK : 0;
    const lift = canGlide(b.a) && b.wind.fy !== 0 && sinkSpeed(b.a) + (b.wind.fy / 7) * b.a.windFactor < 0;
    if (lift) { this.plan(0.1); return; }
    const d = this.nextObstacle(seen);
    // Sees it 200 ms late and moves the finger for about 50 ms: judges the speed and leads by that much, roughly.
    const lead = (d - this.care) / Math.max(0.5, seen.vx) - REACTION - 0.05;
    if (d < 8 && seen.vx > 0.3 && lead < 0.12) this.plan(Math.max(0, lead));
    else if (this.stuck > 0.5 && d < 8) { this.stuck = 0; this.plan(0.1); }
  }

  private plan(after: number): void { this.planned = Math.max(0, after + this.gauss() * JITTER); }

  /** Distance to where it has to jump: the edge of a hole too wide to stretch over, or a wall too high for the feet. */
  private nextObstacle(seen: Seen): Tern {
    const b = this.run.body, g = this.run.page.ground;
    for (let d = 0; d < 8; d += 0.1) {
      const x = seen.x + d;
      if (isVoid(profileAt(g, x))) return b.shape.span >= 7 ? 99 : d;
      if (b.ground - climbTop(g, x + b.shape.frontX, 1, b.shape.maxSlope) > b.shape.step && profileAt(g, x + b.shape.frontX) < b.ground - 0.5) return d;
    }
    return 99;
  }

  private landingSoon(seen: Seen): boolean {
    const g = profileAt(this.run.page.ground, seen.x + seen.vx * 0.4);
    return !isVoid(g) && g - seen.y < 1.2;
  }
}

export function playHuman(page: PageDef, rig: Rig, a: Abilities, seed: number, seconds = 120): HumanResult {
  const run = new PageRun(page, rig, a), human = new Human(run, seed);
  let n = 0;
  while (n < seconds * 60 && !run.exited) { human.step(); n++; }
  return { solved: run.restored, seconds: n / 60, attempts: run.attempts, run };
}
