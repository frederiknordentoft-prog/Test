import type { Abilities, Rig, SimInput, Tern } from '../core/types';
import { rng, type Rng } from '../core/rng';
import { canGlide, sinkSpeed } from './body';
import { profileAt, type PageDef } from './page';
import { PageRun } from './run';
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

  constructor(private readonly run: PageRun, seed = 1) {
    this.rand = rng(seed);
    this.now = style(this.rand, 0);
  }

  think(): SimInput {
    const b = this.run.body, page = this.run.page, i = this.input;
    i.jump = false; i.hold = true; i.move = this.now.pace;
    this.cooldown = Math.max(0, this.cooldown - 1 / 60);
    if (b.mode === 'ink' || b.mode === 'topple') return i;
    if (!this.run.restored && b.x > page.goal.x - 1.5) { i.move = b.x > page.goal.x + 0.5 ? -1 : 0.5; i.hold = false; return i; }
    if (b.eventCount && b.events[0]!.kind === 'return') this.retry();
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

  private fly(page: PageDef): void {
    const b = this.run.body;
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

/** Plays until the page is restored and left again, or time runs out. onTick is for tracing. */
export function playPage(page: PageDef, rig: Rig, a: Abilities, o: { seed?: number; seconds?: number; onTick?: (run: PageRun) => void } = {}): BotResult {
  const run = new PageRun(page, rig, a), bot = new Bot(run, o.seed ?? 1), limit = (o.seconds ?? 150) * 60;
  let n = 0;
  while (n < limit && !run.exited) { run.step(bot.think()); o.onTick?.(run); n++; }
  return { solved: run.restored, seconds: n / 60, attempts: run.attempts, run };
}
