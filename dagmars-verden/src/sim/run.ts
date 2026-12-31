import type { Abilities, Rig, SimInput, SolutionTag, Tern } from '../core/types';
import { clamp } from '../core/math';
import { createBody, emit, stepBody, type Body } from './body';
import { profileAt, type PageDef } from './page';
import { ceilingOver, climbTop, waterAt } from './terrain';
import { leverShare, livePage, stepThings } from './things';

/** 'look': the creature looks at what matters. 'measure': a pencil line shows the measure too. */
export type Hint = 'none' | 'look' | 'measure';
export type RunOptions = {
  /** The page already has its colour back. */
  restored?: boolean;
  attempts?: number;
};

const LOOK_ATTEMPTS = 3, LOOK_SECONDS = 90, MEASURE_ATTEMPTS = 5;
/** Bumping into the same wall again within this many seconds is still the same attempt. */
const SAME_BUMP = 4;

/** One page being played. Survives redrawing: `replace` puts a new creature at the last safe place. */
export class PageRun {
  body: Body;
  restored: boolean;
  /** Which solution restored the page, once it is restored. */
  solution: SolutionTag | null = null;
  exited = false;
  attempts: number;
  /** Seconds without getting further. */
  stuckFor = 0;
  private reached = 0;
  private lastBump = -SAME_BUMP;
  private trying = false;
  private crossing = false;
  private maxHeightOver: Tern = 0;
  private usedWings = false;
  private bridged = false;
  private jumped = false; private swam = false; private waded = false; private climbed = false;
  /** Pressed the trunk down without help. */
  private strong: Body | null = null;
  readonly page: PageDef; /** Grey when the player came. */ private readonly fresh: boolean;
  private readonly all: Body[] = [];

  constructor(page: PageDef, rig: Rig, a: Abilities, o: RunOptions = {}) {
    this.restored = o.restored ?? false;
    this.page = page.things ? page : livePage(page, this.restored);
    this.attempts = o.attempts ?? 0; this.fresh = !this.restored;
    this.body = this.place(rig, a, 0);
  }

  /** Where the next creature arrives: the last safe place reached, but never further back than the one before the obstacle. */
  get landing(): number {
    const { checkpoints, obstacle } = this.page;
    return this.restored ? this.checkpoint() : Math.max(this.checkpoint(), landingBefore(checkpoints, obstacle.rect.x0));
  }

  replace(rig: Rig, a: Abilities): void {
    const clock = this.body.clock;
    this.body = this.place(rig, a, this.landing);
    this.body.clock = clock;
    this.trying = false;
    this.clearTrace();
  }

  /** The others who are here, wherever they stand: they press the trunk and breathe the same air. Set by the stage. */
  others: readonly Body[] = [];
  /** Lead somebody else, from where they stand. */
  take(b: Body): void { this.body = b; this.trying = false; this.crossing = false; this.clearTrace(); }

  step(input: SimInput, dt = 1 / 60): void {
    const b = this.body;
    stepBody(b, input, this.page, dt);
    this.moveThings(b, dt);
    this.trace();
    if (!this.restored) {
      this.stuckFor += dt;
      this.countProgress();
      this.countAttempts();
      if (this.touchesGoal()) this.restore();
    } else this.playAgain();
    this.exited = this.restored && b.x >= this.page.exitX;
  }

  private moveThings(b: Body, dt: number): void {
    const { page, all, others } = this, t = page.things!, was = t.hooked;
    all.length = 0; all.push(b);
    for (const o of others) if (o !== b) all.push(o);
    stepThings(page, all, dt);
    if (t.hooked && !was) this.strong = leverShare(page.lever!, b) >= 1 ? b : null;
  }

  get hint(): Hint {
    if (this.restored) return 'none';
    if (this.attempts >= MEASURE_ATTEMPTS) return 'measure';
    return this.attempts >= LOOK_ATTEMPTS || this.stuckFor >= LOOK_SECONDS ? 'look' : 'none';
  }

  private restore(): void {
    this.restored = this.page.things!.calm = true;
    this.solution = this.solved();
    emit(this.body, 'wellTouched');
  }

  /** The page has its colour, but a new way past the obstacle still counts. */
  private playAgain(): void {
    if (this.body.x < this.page.obstacle.rect.x0 && !this.crossing) { this.crossing = true; this.clearTrace(); }
    if (!this.crossing || !this.touchesGoal()) return;
    this.crossing = false;
    // Up a ramp that was there already is nothing new.
    if (!this.fresh && this.page.lever && !this.usedWings && !this.climbed) return;
    this.solution = this.solved();
  }

  private solved(): SolutionTag {
    return this.page.tag({
      maxHeightOver: this.maxHeightOver, usedWings: this.usedWings, bridged: this.bridged, jumped: this.jumped,
      mass: this.body.a.mass, height: this.body.shape.height, swam: this.swam, waded: this.waded, helped: this.page.things!.hooked && this.strong !== this.body, climbed: this.climbed || this.page.lever !== undefined && !this.page.things!.hooked,
    });
  }

  private touchesGoal(): boolean {
    const b = this.body, g = this.page.goal;
    if (b.mode !== 'ground' && b.mode !== 'air') return false;
    // The drawing itself touches it, not only the feet.
    const reach = clamp((g.x > b.x) === (b.facing > 0) ? b.shape.noseX : b.shape.tailX, 0.8, 3);
    return Math.abs(b.x - g.x) < reach && b.y > g.y - 1 && b.y - b.shape.height < g.y + 0.5;
  }

  /** Remembers how the obstacle was passed, from the last time it was entered. */
  private trace(): void {
    const b = this.body;
    if (!this.between() || b.mode === 'ink' || b.mode === 'topple') return;
    this.maxHeightOver = Math.max(this.maxHeightOver, this.page.obstacle.rect.y1 - b.y);
    this.bridged ||= b.bridging;
    this.jumped ||= b.airTime > 0.15;
    this.climbed ||= b.climbing && b.up > 1;
    const w = b.wet > 0 ? waterAt(this.page, b.x) : null;
    // What counts is how it got through the middle, not wet feet by the bank.
    if (w && b.x > w.rect.x0 + 8 && b.x < w.rect.x1 - 8) { this.swam = true; this.waded ||= b.mode === 'ground'; }
    for (let i = 0; i < b.eventCount; i++) {
      const k = b.events[i]!.kind;
      if (k === 'flap' || k === 'glide') this.usedWings = true;
    }
  }

  private between(): boolean {
    return this.body.x > this.page.obstacle.rect.x0 && this.body.x < this.page.goal.x;
  }

  /** An attempt is a fall, a bump into something, a jump that came down in front of it, a slide back down, being blown off, or going in and coming back out on the same side. */
  private countAttempts(): void {
    const b = this.body;
    if (b.mode === 'ink') { if (b.t === 0) this.fail(); return; }
    if (b.hurled >= 0) this.trying = false;
    else if (this.between()) this.trying = true;
    else if (this.trying && b.x < this.page.obstacle.rect.x0 - 1 && !this.onBranches(b)) this.fail();
    for (let i = 0; i < b.eventCount; i++) {
      const k = b.events[i]!.kind;
      if (k !== 'wall' && k !== 'ceiling' && k !== 'slip' && k !== 'blown' && k !== 'woke' && !(k === 'land' && (b.blocked || this.missed(b)))) continue;
      if (b.clock - this.lastBump < SAME_BUMP) continue;
      this.lastBump = b.clock;
      this.attempts++;
    }
  }

  /** The way up leads back over the path. */
  private onBranches(b: Body): boolean { return this.page.ledges.length > 0 && (b.mode !== 'ground' || b.ledge >= 0); }
  /** Jumped for a branch and came down on the ground again. */
  private missed(b: Body): boolean { return this.page.ledges.length > 0 && b.ledge < 0 && this.trying && b.y > this.page.obstacle.rect.y1 - 0.5; }

  private countProgress(): void {
    const c = this.checkpoint();
    if (c > this.reached) { this.reached = c; this.stuckFor = 0; }
  }

  private fail(): void {
    this.attempts++;
    this.trying = false;
    this.clearTrace();
  }

  private clearTrace(): void { this.maxHeightOver = 0; this.usedWings = false; this.bridged = false; this.jumped = false; this.swam = this.waded = this.climbed = false; }

  private checkpoint(): number {
    const all = this.page.checkpoints;
    let i = all.length - 1;
    while (i > 0 && all[i]!.x > this.body.safe.x) i--;
    return i;
  }

  /** The last safe place with room for this body, else an earlier one. */
  private place(rig: Rig, a: Abilities, from: number): Body {
    for (let i = from; i >= 0; i--) {
      const c = this.page.checkpoints[i]!;
      const b = createBody(rig, a, c.x, c.y);
      for (let k = 0; k < 9; k++) {
        const x = c.x + (k & 1 ? 1 : -1) * ((k + 1) >> 1) * 0.6;
        if (!hasRoom(b, this.page, x)) continue;
        return x === c.x ? b : createBody(rig, a, x, profileAt(this.page.ground, x));
      }
    }
    const c = this.page.checkpoints[0]!;
    return createBody(rig, a, c.x, c.y);
  }
}

export const landingBefore = (cs: PageDef['checkpoints'], x: Tern) => Math.max(0, cs.findLastIndex((c) => c.x < x));

function hasRoom(b: Body, page: PageDef, x: Tern): boolean {
  const s = b.shape, y = profileAt(page.ground, x), wide = Math.max(s.noseX, s.tailX);
  if (ceilingOver(page, x - wide, x + wide) > y - s.height) return false;
  for (const dir of [-1, 1]) if (y - climbTop(page.ground, x + dir * s.frontX, dir, s.maxSlope) > s.step + 0.3) return false;
  return true;
}
