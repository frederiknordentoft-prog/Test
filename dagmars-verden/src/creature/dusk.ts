// What the night does to a body: where it looks, what it shies from, how it keeps its balance on a thread and how it runs when something comes after it.
import { clamp, damp, smooth } from '../core/math';
import type { Tern } from '../core/types';
import { floorAt, gustOver, type Body } from '../sim/body';
import { shines } from '../sim/light';
import type { PageDef, Things } from '../sim/page';
import { isVoid, waterAt } from '../sim/terrain';

/** Strain of the thread that makes one stop dead, and seconds until it may again. */
const CREAKS = 0.82, AGAIN = 1.7;

export class Dusk {
  /** 0..1 each: out on the thread, in full flight, how near the hand is, moths about its head, deep under water, right by an edge in the dark. */
  rope = 0; flee = 0; near = 0; fuss = 0; under = 0; edge = 0;
  /** What pulls at its balance on the thread: lean, radians, nose down positive. */
  sway = 0;
  /** 0..1: it looks over its shoulder. */
  back = 0;
  /** What it cannot help looking at, world. */
  watches = false; x: Tern = 0; y: Tern = 0;
  /** True for one picture: a moth in its face; the thread says stop. */
  flinch = false; stop = false;
  /** Air it lets go of; whoever draws it takes it. */
  bubbles = 0;
  private turn = 0; private wait = 0; private held = 0; private air = 1.5; private r = 0;

  /** All by clockwork: the same drawing does the same on the same page. */
  private chance(): number { this.r = (this.r + 0.61803399) % 1; return this.r; }

  /** dir: which way it faces, pace: 0..1 of its own top speed, eyeX, eyeY: where its eyes are. */
  step(page: PageDef | null, b: Body, dir: number, pace: number, grounded: boolean, eyeX: Tern, eyeY: Tern, dt: number): void {
    const t = page?.things;
    this.flinch = this.stop = this.watches = false;
    // Where one may go along the bottom: page 10 and the last.
    const water = b.wet > 0.95 && page && (page.shy || page.giant) ? waterAt(page, b.x) : null;
    this.under = damp(this.under, water && water.current === 0 && grounded ? smooth(0, 1.2, b.y - b.shape.height - water.rect.y0) : 0, 2.5, dt);
    if (water && (this.air -= dt) < 0) { this.air = 2.4 + 3.2 * this.chance(); this.bubbles = 2 + Math.floor(3 * this.chance()); }
    if (!page || !t || !(page.shades || page.shy || page.web || page.chase)) return;
    const { web, chase, shades, shy, moths } = page, glows = shines(b);
    let back = 0;
    this.rope = damp(this.rope, web && grounded && b.x > web.x0 && b.x < web.x1 ? 1 : 0, 6, dt);
    if (web) this.balance(page, t, b, dir, dt);
    const gap = Math.abs(b.x - t.handX) - b.shape.tailX, wild = chase && !t.calm && t.after > 0.2 && b.mode !== 'ink';
    this.flee = damp(this.flee, wild && pace > 0.5 ? smooth(0.5, 0.85, pace) : 0, 3, dt);
    this.near = damp(this.near, wild ? t.after * (1 - smooth(1.5, 11, gap)) : 0, 4, dt);
    this.fuss = damp(this.fuss, moths && glows && b.a.lightRadius > moths.over && !t.calm ? t.moths : 0, 4, dt);
    this.edge = damp(this.edge, shades && !t.calm && grounded && isVoid(floorAt(page, b.x + dir * (Math.max(b.shape.grip, 0.5 * b.shape.frontX) + 0.7))) ? 1 : 0, 6, dt);

    // One thing at a time, and the nearest danger first. Between two looks it minds its own way.
    if (this.rope > 0.5) { if (t.strain > 0.6 || this.look(2.9, 0.4, dt)) this.see(b.x + dir * (1 + 0.5 * b.shape.frontX), b.y + 0.4); }
    else if (this.near > 0.12) { if (this.look(2.9 - 1.5 * this.near, 0.42, dt)) { this.see(t.handX + 1, t.handY - 1.5); back = dir > 0 ? 1 : 0; } }
    else if (this.fuss > 0.2) { if (this.look(1.5, 0.62, dt)) this.see(t.mothX + 1.4 * Math.sin(t.clock * 2.1), t.mothY - 0.9 + 0.8 * Math.sin(t.clock * 3.3)); }
    else if (shy && Math.abs(b.x - shy.x) < 9 && b.y > shy.rect.y0) { if (this.look(4.2, 0.6, dt)) this.see(shy.x, shy.y + 1.2 * Math.sin(t.clock * 0.7)); }
    else if (page.swarm && !glows && Math.hypot(t.swarm.x - eyeX, t.swarm.y - eyeY) < 15) { if (this.look(4.6, 0.72, dt)) this.see(t.swarm.x, t.swarm.y); }
    else if (this.edge > 0.5 && pace < 0.9) { if (this.look(2.4, 0.5, dt)) this.see(b.x + dir * (b.shape.frontX + 1.2), b.y + 1.6); }
    this.back = damp(this.back, back, back ? 11 : 7, dt);

    this.wait -= dt;
    if (this.fuss > 0.3 && this.wait < 0) { this.flinch = true; this.wait = (1.5 - 0.9 * this.fuss) * (0.6 + 0.8 * this.chance()); }
  }

  private balance(page: PageDef, t: Things, b: Body, dir: number, dt: number): void {
    const wind = t.calm ? 0.3 : gustOver(page, b.clock), k = this.rope * (0.5 + 0.7 * t.strain + 1.6 * b.wobble), { clock } = t;
    // The gust comes from in front: one leans into it, and gives a little when it is strong.
    this.sway = damp(this.sway, this.rope * 0.12 * wind * clamp(0.5 * b.a.windFactor, 0.15, 1) * (b.wind.fx * dir < 0 ? 1 : -1) + k * (0.075 * Math.sin(clock * 2.1) + 0.045 * Math.sin(clock * 3.7 + 1)), 7, dt);
    this.held -= dt;
    if (this.rope > 0.5 && t.strain > CREAKS && this.held < 0 && !t.calm) { this.stop = true; this.held = AGAIN; }
  }
  /** True for the first part of every period. */
  private look(period: number, part: number, dt: number): boolean { this.turn = (this.turn + dt / period) % 1; return this.turn < part; }
  private see(x: Tern, y: Tern): void { this.watches = true; this.x = x; this.y = y; }
}
