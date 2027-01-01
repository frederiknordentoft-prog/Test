import type { Abilities, Rig, SimInput, Tern } from '../core/types';
import { rng, type Rng } from '../core/rng';
import { canGlide, exposure, gustOver, HOLDS, sinkSpeed } from './body';
import { profileAt, VOID, type PageDef, type Web } from './page';
import { landingBefore, PageRun } from './run';
import { climbTop, isVoid } from './terrain';

/** How one try is played. Each failed try draws a new one. */
type Style = { early: Tern; runUp: Tern; pace: number; flapAt: number; patience: number };
export type BotResult = { solved: boolean; seconds: number; attempts: number; run: PageRun };

const style = (r: Rng, n: number): Style => n === 0
  ? { early: 0.15, runUp: 0, pace: 1, flapAt: 0, patience: 0.4 }
  : { early: r() * 1.4, runUp: r() * 14, pace: r() < 0.25 ? 0.45 : 1, flapAt: -4 + r() * 8, patience: 0.2 + r() * 0.8 };

/** Plays a page through the same three inputs a finger has. No knowledge of the solution, only what lies ahead. */
export class Bot {
  readonly input: SimInput = { move: 0, jump: false, hold: false };
  private readonly rand: Rng;
  private tries = 0;
  private now: Style;
  private stuck = 0;
  /** Walk back to here before the next charge. */
  private backTo: Tern | null = null;
  private cooldown = 0;
  private furthest: Tern = -Infinity;
  /** The last safe place before the obstacle. */
  private readonly edge: Tern;

  constructor(private readonly run: PageRun, seed = 1) {
    this.rand = rng(seed);
    this.now = style(this.rand, 0);
    const { checkpoints, obstacle } = run.page;
    this.edge = checkpoints[landingBefore(checkpoints, obstacle.rect.x0)]!.x;
  }

  think(): SimInput {
    const b = this.run.body, page = this.run.page, i = this.input;
    i.jump = false; i.hold = true; i.move = this.now.pace;
    this.cooldown = Math.max(0, this.cooldown - 1 / 60);
    if (b.mode === 'ink' || b.mode === 'topple') return i;
    if (!this.run.restored && b.x > page.goal.x - 1.5) { i.move = b.x > page.goal.x + 0.5 ? -1 : 0.5; i.hold = false; return i; }
    if (b.eventCount && b.events[0]!.kind === 'return' || b.hurled >= 0 && b.hurled < 0.02) this.retry();
    if (b.climbing) { i.move = 1; this.stuck = 0; return i; }
    if (b.mode === 'swim') { this.swim(); return i; }
    if (page.lever && b.x < page.lever.pivot && !page.things!.hooked && page.things!.pressed === 1) { i.move = 0; this.stuck = 0; this.backTo = null; return i; }
    if (page.shades && b.x > page.shades[0]!.x0 - 8 && b.x < this.far(page)) { this.cross(page); return i; }
    if (page.web && b.mode === 'ground' && b.x < page.web.x1) { this.balance(page, page.web); return i; }
    if (page.sleeper && this.tries % 2 && b.x > page.sleeper.body.x0 - 4) i.move = 0.4;
    if (page.sleeper && canGlide(b.a) && b.mode === 'ground' && b.x > this.edge - 0.3 && b.x < page.sleeper.body.x1 - 2) this.press(0.3);
    if (page.ledges.length && !page.giant && canGlide(b.a) && !b.a.climbs && b.x > page.ledges[1]!.x0 - 3 && b.y > page.obstacle.rect.y0 + 1) { this.flyUp(page); return i; }
    if (b.mode === 'ground' && b.x > this.furthest + 0.01) { this.furthest = b.x; this.backTo = null; }
    if (b.mode !== 'ground' && this.backTo === null) { this.fly(page); return i; }
    if (this.backTo !== null) {
      if (b.x <= this.backTo || b.blocked < 0) this.backTo = null;
      else { i.move = -1; return i; }
    }
    this.stuck = Math.abs(b.vx) < 0.3 && !b.hopping ? this.stuck + 1 / 60 : 0;
    if (this.stuck > this.now.patience + 0.5) this.retry();
    else if (this.wantsJump(page)) this.press(0.3);
    return i;
  }

  private retry(): void {
    this.tries++;
    this.now = style(this.rand, this.tries);
    this.stuck = 0;
    this.backTo = Math.max(1, this.run.body.safe.x - this.now.runUp, this.run.body.x - this.now.runUp - 6);
    if (this.run.body.mode === 'ground' && this.now.runUp > 0) this.backTo = Math.max(1, Math.min(this.run.body.x, this.backTo));
  }

  private press(wait: number): void {
    if (this.cooldown > 0) return;
    this.input.jump = true;
    this.cooldown = wait;
  }

  private wantsJump(page: PageDef): boolean {
    const b = this.run.body, g = page.ground, wings = canGlide(b.a);
    const holeAhead = isVoid(profileAt(g, b.x + this.now.early + b.vx * 0.05));
    if (holeAhead && gapWidth(page, b.x + this.now.early + b.vx * 0.05) > b.shape.span) return true;
    const x = b.x + b.shape.frontX + this.now.early;
    const foot = Math.min(b.ground, profileAt(g, b.x + b.shape.frontX));
    if (foot - climbTop(g, x, 1, b.shape.maxSlope) > b.shape.step) return true;
    return wings && b.wind.fy !== 0 && sinkSpeed(b.a) + (b.wind.fy / 7) * b.a.windFactor < 0;
  }

  /** Where the ground begins again after the stones. */
  private far(page: PageDef): Tern { return page.ground.find((v) => v[0] > page.shades![0]!.x0 && !isVoid(v[1]))![0]; }

  /** From one thing that is there to the next. What is not lit it waits for. */
  private cross(page: PageDef): void {
    const b = this.run.body, i = this.input, far = this.far(page), here = page.ledges[b.ledge], s = b.shape;
    const spots = [...page.shades!.map((q, n) => ({ x0: q.x0, x1: q.x1, lit: page.ledges[n]!.y < VOID })), { x0: far, x1: Infinity, lit: true }], next = spots.find((q) => q.x0 > (here ? here.x1 : b.mode === 'ground' ? page.shades![0]!.x0 - 1 : b.x))!;
    this.stuck = 0;
    if (b.mode !== 'ground' && !b.hopping) {
      // Down on the middle of whatever is nearest ahead.
      const on = spots.find((q) => q.lit && q.x1 > b.x + 0.4) ?? next, aim = on.x1 === Infinity ? on.x0 + 1 : (on.x0 + on.x1) / 2;
      i.move = Math.max(-1, Math.min(1, (aim - b.x) * 1.2)); i.hold = true;
      if (b.flapsLeft > 0 && b.vy > 0 && b.airTime > 0.15 && on.x0 > b.x + 0.5) this.press(0.12);
      return;
    }
    const edge = here ? here.x1 : next.x0 === far ? b.x : page.ground.findLast((v) => v[0] <= b.x + 9 && v[0] < next.x0 && !isVoid(v[1]))![0], steps = s.span > next.x0 - edge + 0.6 && b.rig.locomotion !== 'roll';
    // Lying over the gap between two of them.
    if (!here && b.x > page.shades![0]!.x0) { i.move = spots.find((q) => q.x0 > b.x)!.lit ? 1 : -1; return; }
    if (!next.lit || !here && page.swarm && !page.things!.calm && page.things!.swarm.x > b.x + s.frontX + 4 && b.a.lightRadius <= 2.05) { const wait = steps ? edge - s.frontX - 0.2 : edge - 0.6; i.move = Math.max(-0.6, Math.min(0.6, 2 * (Math.max(here?.x0 ?? 0, wait) - b.x))); if (Math.abs(i.move) < 0.15) i.move = 0; return; }
    if (!steps && b.x > edge - 0.3 - 0.35 * this.now.early) this.press(0.3);
  }

  /** Over the thread between two gusts, and not before the wind has dropped. */
  private balance(page: PageDef, w: Web): void {
    const b = this.run.body, i = this.input, out = b.x > w.x0, taken = gustOver(page, b.clock) * b.a.windFactor * (0.35 + b.shape.tall) > 0.8 * HOLDS, rises = gustOver(page, b.clock + 0.3) > gustOver(page, b.clock);
    this.stuck = 0;
    if (!out && b.x > w.x0 - 1.5 && exposure(b) > HOLDS && (rises || taken)) i.move = 0;
    // Standing still it would only break.
    if (out && taken && 1.3 * b.a.footPressure < w.holds) i.move = 0;
  }

  /** Straight on, with a stroke now and then in every second try. */
  private swim(): void { this.stuck = 0; this.furthest = -Infinity; if (this.tries % 2) this.press(0.6); }

  /** From branch to branch, the lowest above it first, and from the last one over the top. */
  private flyUp(page: PageDef): void {
    const b = this.run.body, i = this.input, near = 0.8, up = page.ledges.filter((l) => l.y < b.ground - 0.5).sort((p, q) => q.y - p.y)[0];
    const x0 = up ? up.x0 + near : page.obstacle.rect.x1, x1 = up ? up.x1 - near : Infinity, y = up ? up.y : page.obstacle.rect.y0;
    const off = b.x < x0 ? 1 : b.x > x1 ? -1 : 0, on = b.ledge >= 0 ? page.ledges[b.ledge]! : null;
    i.move = off; i.hold = off !== 0 || b.vy < 0;
    if (b.mode === 'ground') {
      // As far out on the branch as it dares.
      if (off === 0 || on && (off > 0 ? b.x > on.x1 - near : b.x < on.x0 + near) || b.blocked) { this.press(0.5); }
    } else if (b.flapsLeft > 0 && b.airTime > 0.15 && b.vy > -1.5 + this.now.flapAt * 0.2 && b.y > y - 0.6) this.press(0.12);
  }

  private fly(page: PageDef): void {
    const b = this.run.body;
    if (page.sleeper) this.input.move = 1;
    if (b.flapsLeft > 0 && b.vy > this.now.flapAt && b.airTime > 0.15 && !this.landsSoon(page)) this.press(0.12);
    // Too high in the gale: fold the wings and drop.
    if (b.wind.fy === 0 && b.wind.fx !== 0 && this.tries % 2 === 1) this.input.hold = false;
  }

  private landsSoon(page: PageDef): boolean {
    const b = this.run.body, g = profileAt(page.ground, b.x + b.vx * 0.35);
    return !isVoid(g) && b.y - climbTop(page.ground, b.x + b.shape.frontX + 0.3, 1, b.shape.maxSlope) < 0.2;
  }
}

function gapWidth(page: PageDef, x: Tern): Tern {
  let a = x, b = x;
  while (isVoid(profileAt(page.ground, a))) a -= 0.25;
  while (isVoid(profileAt(page.ground, b))) b += 0.25;
  return b - a - 0.25;
}

/** Plays until the page is restored and left again, time runs out, or it has failed `tries` times. onTick is for tracing. */
export function playPage(page: PageDef, rig: Rig, a: Abilities, o: { seed?: number; seconds?: number; tries?: number; onTick?: (run: PageRun) => void } = {}): BotResult {
  const run = new PageRun(page, rig, a), bot = new Bot(run, o.seed ?? 1), limit = (o.seconds ?? 150) * 60;
  let n = 0;
  while (n < limit && !run.exited && !(run.attempts >= (o.tries ?? Infinity) && !run.restored)) { run.step(bot.think()); o.onTick?.(run); n++; }
  return { solved: run.restored, seconds: n / 60, attempts: run.attempts, run };
}
