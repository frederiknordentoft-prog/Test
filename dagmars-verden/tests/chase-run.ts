import { rng } from '../src/core/rng';
import type { Abilities, Drawing, Rig, SimInput } from '../src/core/types';
import { deriveAbilities } from '../src/creature/abilities';
import { PAGES } from '../src/pages';
import { buildRig } from '../src/rig/build';
import { lookingAs, nextLoss, withoutLimb } from '../src/rig/lose';
import type { PageDef } from '../src/sim/page';
import { PageRun } from '../src/sim/run';
import type { Living } from './golden';

/** Seconds from the touch until the body without the limb is there: a worker's round trip. */
const RIGGING = 0.15;
const less = new Map<string, { drawing: Drawing; rig: Rig; a: Abilities }>();
/** What the stage does when a limb is rubbed out. path: which limbs went before, so that the same loss is rigged once. */
export function lose(l: { drawing: Drawing; rig: Rig }, limb: number, path: string) {
  let n = less.get(path);
  if (!n) { const drawing = withoutLimb(l.drawing, l.rig, limb), rig = lookingAs(buildRig(drawing), l.rig); less.set(path, (n = { drawing, rig, a: deriveAbilities(rig, drawing) })); }
  return n;
}
/** Somebody who has lost `n` limbs to a hand from behind. */
export function without(l: Living, n: number): Living & { path: string } {
  let now: Living = l, path = l.name;
  for (let i = 0; i < n; i++) { const limb = nextLoss(now.rig, now.rig.facing > 0 ? -1 : 1); if (limb < 0) break; path += `/${limb}`; now = { name: l.name, ...lose(now, limb, path) }; }
  return { ...now, path };
}

/** A child who runs, and then stops to look at the hand, turns round, or tiptoes; and flicks now and then for the fun of it. */
export const masher = (seed: number, seconds = 150): Play => (page, rig, a) => {
  const run = new PageRun(page, rig, a), r = rng(seed * 991 + 7), i: SimInput = { move: 1, jump: false, hold: true };
  let n = 0, until = 0, runs = false;
  for (; n < seconds * 60 && !run.exited; n++) {
    if (n >= until) { runs = !runs; i.move = runs ? 1 : [0, 0, -1, 0.4][Math.floor(r() * 4)]!; until = n + 60 * (runs ? 2.5 + 5 * r() : i.move < 0 ? 0.4 + 0.7 * r() : 0.6 + 2 * r()); }
    i.jump = r() < 0.01;
    // It is not blind: back to the well when a leap took it past.
    if (!run.restored && run.body.x > page.goal.x + 2) { i.move = -1; until = 0; }
    run.step(i);
  }
  return { solved: run.restored, seconds: n / 60, attempts: run.attempts, run };
};

export type Chased = { run: PageRun; solved: boolean; seconds: number; attempts: number; rubbed: number; gone: number; falls: number; /** How near the hand came behind it, tern. */ near: number };
type Play = (page: PageDef, rig: Rig, a: Abilities) => { solved: boolean; seconds: number; attempts: number; run: PageRun };

/** Plays page 12 as the stage does: what the hand gets is gone from the drawing, and the body is made again from the rest. */
export function chased(l: Living & { path?: string }, play: Play, each?: (run: PageRun) => void): Chased {
  const out = { rubbed: 0, gone: 0, falls: 0, near: 99 }, { step } = PageRun.prototype, start = l.path ?? l.name;
  let now: { drawing: Drawing; rig: Rig; a: Abilities } = l, path = start, next: { limb: number; at: number } | null = null, n = 0;
  PageRun.prototype.step = function (input: SimInput, dt?: number) {
    step.call(this, input, dt);
    const b = this.body, t = this.page.things!;
    if (!this.page.chase) return;
    n++;
    let whole = false;
    for (let i = 0; i < b.eventCount; i++) {
      const e = b.events[i]!;
      if (e.kind === 'rubbed') { out.rubbed++; if (e.value >= 0) next = { limb: e.value, at: n + RIGGING * 60 }; }
      else if (e.kind === 'gone') { out.gone++; whole = true; }
      else if (e.kind === 'fall') out.falls++;
    }
    if (whole) { next = null; path = start; now = l; this.shed(l.rig, l.a); }
    if (next && n >= next.at) { path += `/${next.limb}`; now = lose(now, next.limb, path); this.shed(now.rig, now.a); next = null; }
    if (!this.restored && t.after > 0.9 && b.mode !== 'ink') out.near = Math.min(out.near, b.x - b.shape.tailX - t.handX);
    each?.(this);
  };
  try { const r = play(PAGES.hand, l.rig, l.a); return { ...r, ...out }; } finally { PageRun.prototype.step = step; }
}
