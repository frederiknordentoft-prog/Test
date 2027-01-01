import type { Abilities, Rig, SimInput, SolutionTag, Tern } from '../core/types';
import { clamp } from '../core/math';
import { createBody, emit, stepBody, type Body } from './body';
import { heed } from './finale';
import { shines } from './light';
import { ACT, profileAt, type PageDef } from './page';
import { shapeOf } from './shape';
import { ceilingOver, climbTop, isVoid, wallBetween, waterAt } from './terrain';
import { drift, inShy, leverShare, livePage, opensShy, stepThings } from './things';

/** 'look': the creature looks at what matters. 'measure': a pencil line shows the measure too. */
export type Hint = 'none' | 'look' | 'measure';
export type RunOptions = {
  /** The page already has its colour back. */
  restored?: boolean;
  attempts?: number;
  /** The one who is led pressed the trunk down alone, before the book was closed. */
  strong?: boolean;
  /** Which checkpoint it starts at: where it had got to when the book was closed. */
  at?: number;
};

const LOOK_ATTEMPTS = 3, LOOK_SECONDS = 90, MEASURE_ATTEMPTS = 5;
/** Bumping into the same wall again within this many seconds is still the same attempt. */
const SAME_BUMP = 4;
/** How fast the hand goes on while the sheet is open. */
const SHEET_PACE = 0.15;

/** One page being played. Survives redrawing: `replace` puts a new creature at the last safe place, and one that was only changed where it stood once the page is solved. */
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
  /** The thread broke under it, and it has not come down yet: that is one attempt, whatever follows. */
  private broke = false;
  private maxHeightOver: Tern = 0;
  private usedWings = false;
  private bridged = false;
  private jumped = false; private swam = false; private waded = false; private climbed = false; private lent = false; private lost = 0;
  /** Pressed the trunk down without help. */
  strong: Body | null = null; /** The trunk was already up when it set out for the well again. */ private ramp = false;
  readonly page: PageDef;
  private readonly all: Body[] = [];

  constructor(page: PageDef, rig: Rig, a: Abilities, o: RunOptions = {}) {
    this.restored = o.restored ?? false;
    this.page = page.things ? page : livePage(page, this.restored);
    this.attempts = o.attempts ?? 0;
    this.body = this.place(rig, a, Math.min(o.at ?? 0, page.checkpoints.length - 1));
    if (o.strong) this.strong = this.body;
  }

  /** Where the next creature arrives: the last safe place reached, but never further back than the one before the obstacle. */
  get landing(): number {
    const { checkpoints, obstacle, giant } = this.page, { x } = this.body;
    if (giant) return checkpoints.reduce((best, c, i) => (Math.abs(c.x - x) < Math.abs(checkpoints[best]!.x - x) ? i : best), 0);
    return this.restored ? this.checkpoint() : Math.max(this.checkpoint(), landingBefore(checkpoints, obstacle.rect.x0));
  }

  /** same: it is still the one who was led, only drawn differently. */
  replace(rig: Rig, a: Abilities, same = false): void {
    const was = this.body, there = same && this.restored && this.standing ? createBody(rig, a, was.x, profileAt(this.page.ground, was.x)) : null;
    this.body = there && hasRoom(there, this.page, there.x) ? there : this.place(rig, a, this.landing, same ? null : was, this.page.giant ? this.beside(was) : null);
    this.body.clock = was.clock;
    if (same && this.strong === was) this.strong = this.body;
    this.trying = false;
    this.clearTrace();
  }

  /** On the last page one draws where one is: on dry ground there, and past the palm for whoever is up on it. */
  private beside(b: Body): { x: Tern; y: Tern } | null {
    const t = this.page.things!, x = t.lift > 0 && b.ledge >= 0 && Math.abs(b.x - t.palm.x) < 4 ? this.page.giant!.stair.x1 + 10 : this.standing ? b.x : NaN;
    return Number.isNaN(x) ? null : { x, y: profileAt(this.page.ground, x) };
  }

  /** On dry ground, and not on its way up or over anything. */
  get standing(): boolean { const b = this.body; return b.mode === 'ground' && b.wet === 0 && b.ledge < 0 && !b.climbing && !b.bridging; }

  /** The others who are here, wherever they stand: they press the trunk and breathe the same air. Set by the stage. */
  others: readonly Body[] = [];
  /** Lead somebody else, from where they stand. */
  take(b: Body): void { this.body = b; this.trying = false; this.crossing = false; this.clearTrace(); }

  /** The hand has got a piece of the one who is led: another body goes on in its place, in full run. */
  shed(rig: Rig, a: Abilities): void {
    const was = this.body, { ground } = this.page, old = was.rig.origin;
    // What is left stays where it was seen, though its middle is elsewhere now and its feet are shorter: from there it sinks down.
    let x = was.x + (rig.origin.x - old.x) * was.facing * was.rig.facing, up = rig.origin.y - old.y;
    if (was.mode === 'ink') { x = was.x; up = 0; } else if (x < 0.5 || isVoid(profileAt(ground, x)) || wallBetween(ground, was.x, x)) x = was.x;
    const g = was.mode === 'ground' && !was.bridging ? profileAt(ground, x) : was.ground, y = was.y + up, at = Float32Array.from(rig.contacts, (c) => x + c * rig.facing * was.facing);
    this.body = { ...was, rig, a, x, y, px: was.px + x - was.x, py: was.py + up, ground: g, settle: was.mode === 'ground' ? y - g : 0, shape: shapeOf(rig, a), contactX: at, contactY: new Float32Array(at.length).fill(g), contactOn: new Uint8Array(at.length).fill(1), flapsLeft: Math.min(was.flapsLeft, a.flaps), events: was.events.map((e) => ({ ...e })) };
    if (this.strong === was) this.strong = this.body;
  }

  step(input: SimInput, dt = 1 / 60): void {
    const b = this.body;
    const { giant } = this.page;
    stepBody(b, giant ? heed(this.page, b, input) : input, this.page, dt);
    this.moveThings(dt);
    // Nothing there can be tried or failed: see end().
    if (giant) { this.exited = this.restored && this.page.things!.act === ACT.FREE && b.x >= this.page.exitX; return; }
    this.trace();
    if (!this.restored) {
      this.stuckFor += dt;
      this.countProgress();
      this.countAttempts();
      if (this.touchesGoal()) this.restore();
    } else this.playAgain();
    this.exited = this.restored && b.x >= this.page.exitX;
  }
  /** It is on the paper: it stands still in the air or in the water, but weighs what it weighs, and the page goes on. */
  wait(dt = 1 / 60): void {
    const b = this.body;
    b.px = b.x; b.py = b.y; b.ppitch = b.pitch; b.eventCount = 0;
    const t = this.page.things!, { moths, strain } = t;
    // The sleeper hears and draws in only those who are there, and the hand is patient.
    this.moveThings(this.page.chase ? SHEET_PACE * dt : dt, this.page.sleeper !== undefined);
    t.moths = Math.min(t.moths, moths); t.strain = Math.min(t.strain, strain);
  }

  private moveThings(dt: number, away = false): void {
    const { page, all, others, body: b } = this, t = page.things!, was = t.hooked;
    all.length = 0; if (!away) all.push(b);
    for (const o of others) if (o !== b) all.push(o);
    if (page.shy) { if (this.hint !== 'none' && t.open < 0.5) drift(page.shy, t, dt); else t.spark.r = t.spark.t = 0; }
    stepThings(page, all, dt);
    if (t.hooked && !was) this.strong = leverShare(page.lever!, b) >= 1 ? b : null;
  }

  get hint(): Hint {
    if (this.restored || this.page.giant) return 'none';
    if (this.attempts >= MEASURE_ATTEMPTS) return 'measure';
    return this.attempts >= LOOK_ATTEMPTS || this.stuckFor >= LOOK_SECONDS ? 'look' : 'none';
  }

  /** The last page has no well: it is whole when Viskeren has opened its eyes, and whoever shows that says so. */
  end(): void {
    if (this.restored) return;
    this.restored = this.page.things!.calm = true;
    this.solution = 'together';
  }

  private restore(): void {
    this.restored = this.page.things!.calm = true;
    this.solution = this.solved();
    emit(this.body, 'wellTouched');
  }

  /** The page has its colour, but a new way past the obstacle still counts. */
  private playAgain(): void {
    const t = this.page.things!;
    if (this.body.x < this.page.obstacle.rect.x0 && !this.crossing) { this.crossing = true; this.clearTrace(); this.ramp = t.hooked; t.heard = 0; }
    if (!this.crossing || !this.touchesGoal()) return;
    this.crossing = false;
    // Up a ramp that was there already is nothing new, nor is stamping past somebody who no longer wakes.
    if ((this.ramp && !this.climbed || t.heard === 1) && !this.usedWings) return;
    this.solution = this.solved();
  }

  private solved(): SolutionTag {
    return this.page.tag({
      maxHeightOver: this.maxHeightOver, usedWings: this.usedWings, bridged: this.bridged, jumped: this.jumped, crawled: this.body.rig.locomotion === 'slither',
      mass: this.body.a.mass, height: this.body.shape.height, swam: this.swam, waded: this.waded, helped: this.page.things!.hooked && !this.ramp && this.strong !== this.body, shone: shines(this.body), lent: this.lent, lost: this.lost, climbed: this.climbed || this.page.lever !== undefined && !this.page.things!.hooked,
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
    const { shy } = this.page;
    this.lent ||= shy !== undefined && inShy(shy, b) && !opensShy(shy, b) && this.others.some((q) => opensShy(shy, q));
    const w = b.wet > 0 ? waterAt(this.page, b.x) : null;
    // What counts is how it got through the middle, not wet feet by the bank.
    if (w && b.x > w.rect.x0 + 8 && b.x < w.rect.x1 - 8) { this.swam = true; this.waded ||= b.mode === 'ground'; }
    for (let i = 0; i < b.eventCount; i++) {
      const k = b.events[i]!.kind;
      if (k === 'flap' || k === 'glide') this.usedWings = true;
      if (k === 'rubbed') this.lost++;
    }
  }

  private between(): boolean {
    return this.body.x > this.page.obstacle.rect.x0 && this.body.x < this.page.goal.x;
  }

  /** An attempt is a fall, a bump into something, a jump that came down in front of it, a slide back down, being blown off, or going in and coming back out on the same side. */
  private countAttempts(): void {
    const b = this.body;
    if (b.mode === 'ink') { if (b.t === 0) { if (this.broke) this.attempts--; this.fail(); this.broke = false; } return; }
    if (b.mode === 'ground') this.broke = false;
    if (b.hurled >= 0) this.trying = false;
    else if (this.between()) this.trying = true;
    else if (this.trying && b.x < this.page.obstacle.rect.x0 - 1 && !this.onBranches(b)) this.fail();
    for (let i = 0; i < b.eventCount; i++) {
      const k = b.events[i]!.kind;
      if (k === 'snap') { this.attempts++; this.broke = true; }
      // Blown off the thread or off a stone it falls, and that is counted.
      if (k !== 'wall' && k !== 'ceiling' && k !== 'slip' && !(k === 'blown' && !this.page.web && !this.page.moths) && k !== 'woke' && !(k === 'land' && (b.blocked || this.missed(b)))) continue;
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

  private clearTrace(): void { this.maxHeightOver = 0; this.usedWings = false; this.bridged = false; this.jumped = false; this.swam = this.waded = this.climbed = this.lent = false; this.lost = 0; }

  /** The last safe place it passed, as an index. */
  checkpoint(): number {
    const all = this.page.checkpoints;
    let i = all.length - 1;
    while (i > 0 && all[i]!.x > this.body.safe.x) i--;
    return i;
  }

  /** The last safe place with room for this body, else an earlier one. Beside whoever stands there, left included: that one was led until now and stays behind. */
  private place(rig: Rig, a: Abilities, from: number, left: Body | null = null, near: PageDef['checkpoints'][number] | null = null): Body {
    const { page } = this, o = page.obstacle.rect, here = left ? [...this.others, left] : this.others;
    for (let i = near ? from + 1 : from; i >= 0; i--) {
      const c = near && i > from ? near : page.checkpoints[i]!, b = createBody(rig, a, c.x, c.y);
      let best = NaN, least = Infinity;
      for (let k = 0; k < (here.length ? 17 : 9); k++) {
        const off = (k & 1 ? 1 : -1) * ((k + 1) >> 1) * 0.6, x = c.x + off, cost = 0.1 * Math.abs(off) + here.reduce((s, q) => s + Math.max(0, (q.rig.bounds.w + rig.bounds.w) / 2 - Math.abs(q.x - x)), 0);
        if (cost >= least || !hasRoom(b, page, x) || k > 8 && Math.abs(profileAt(page.ground, x) - c.y) > 0.6 || here.length && c !== near && (c.x < o.x0 ? x > o.x0 - 0.5 : x < o.x1 + 0.5)) continue;
        best = x; least = cost;
      }
      if (least < Infinity) return best === c.x ? b : createBody(rig, a, best, profileAt(page.ground, best));
    }
    const c = page.checkpoints[0]!;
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
