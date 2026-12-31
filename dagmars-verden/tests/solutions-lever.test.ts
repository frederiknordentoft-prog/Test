import { describe, expect, test } from 'vitest';
import { rng } from '../src/core/rng';
import type { SimInput } from '../src/core/types';
import { PAGES } from '../src/pages';
import { createBody, stepBody } from '../src/sim/body';
import { profileAt } from '../src/sim/page';
import { PageRun } from '../src/sim/run';
import { livePage } from '../src/sim/things';
import { body, forest, play } from './forest';
import { GOLDEN, living, type InkUse, type Living } from './golden';

const STILL: SimInput = { move: 0, jump: false, hold: false }, l = PAGES.lever.lever!;
const go = (move: number, jump = false): SimInput => ({ move, jump, hold: true });
const start = (c: Living) => new PageRun(PAGES.lever, c.rig, c.a);
/** Walks the one who is led to x and lets it stand there. */
function lead(r: PageRun, x: number, seconds = 12): void {
  for (let i = 0; i < seconds * 60 && Math.abs(r.body.x - x) > 0.25; i++) step(r, go(0.7 * Math.sign(x - r.body.x)));
}
function step(r: PageRun, i: SimInput): void { for (const o of r.others) stepBody(o, STILL, r.page); r.step(i); }

describe('the trunk on the stone', () => {
  forest({
    page: 'lever', unlocked: ['ink', 'feather', 'graphite'], also: ['amber', 'feather wings'],
    comfort: [['giant', 'ink', 0], ['cat', 'graphite', 0], ['horse', 'graphite', 0], ['blob', 'graphite', 0], ['bird', 'ink', 2], ['bird', 'feather', 2]],
  });

  test('alone it takes weight or wings', () => {
    expect(play('lever', 'giant').tag).toBe('heavy');
    expect(play('lever', 'cat').solved).toBe(false);
    expect(play('lever', 'cat', 'graphite').tag).toBe('heavy');
    // What waded through the pond is not always enough here.
    for (const n of ['spider', 'giraffe']) { expect(play('pond', n, 'graphite').solved, n).toBe(true); expect(play('lever', n, 'graphite').solved, n).toBe(false); }
    expect(play('lever', 'giant', 'feather').solved).toBe(false);
    expect(play('lever', 'bird').tag).toBe('light');
  });

  test('a load that is too small dips it, more the more there is', () => {
    const dip = (name: string, ink: InkUse) => { const r = start(body(name, ink)); lead(r, l.near + 0.6); for (let i = 0; i < 90; i++) step(r, STILL); return r.page.things!; };
    const [little, some, more] = [dip('stickman', 'ink'), dip('cat', 'ink'), dip('horse', 'ink')];
    expect(little.tilt).toBeGreaterThan(0.01);
    expect(some.tilt).toBeGreaterThan(little.tilt);
    expect(more.tilt).toBeGreaterThan(some.tilt);
    expect(more.tilt).toBeLessThan(0.25);
    expect(more.hooked).toBe(false);
  });

  test('who presses cannot go over until the roots have caught', () => {
    const r = start(body('giant')), t = r.page.things!;
    lead(r, l.near + 0.6);
    for (let i = 0; i < 40 && t.tilt < 0.9; i++) step(r, STILL);
    expect(t.tilt).toBeGreaterThan(0.9);
    expect(profileAt(r.page.ground, l.far - 0.01)).toBeLessThan(-5);
    // Straight on, before it has caught: the far end goes down again under its feet.
    for (let i = 0; i < 60 * 4 && r.body.x < 33; i++) step(r, go(1));
    expect(t.hooked).toBe(false);
    expect(t.tilt).toBeLessThan(0.3);
  });

  test('two who are too light alone are heavy enough together', () => {
    const PAIRS: [string, InkUse, string, InkUse][] = [['horse', 'ink', 'blob', 'ink'], ['giraffe', 'graphite', 'cat', 'ink'], ['stickman', 'graphite', 'horse', 'ink'], ['giant', 'feather', 'text', 'graphite'], ['spider', 'graphite', 'snake', 'ink']];
    for (const [n1, i1, n2, i2] of PAIRS) {
      const one = body(n1, i1), two = body(n2, i2), at = `${n1} in ${i1} and ${n2} in ${i2}`;
      expect(one.a.mass, at).toBeLessThan(l.load);
      expect(two.a.mass, at).toBeLessThan(l.load);
      expect(one.a.mass + two.a.mass, at).toBeGreaterThanOrEqual(l.load);
      const r = start(one), t = r.page.things!, first = r.body;
      lead(r, l.near + 0.7);
      for (let i = 0; i < 120; i++) step(r, STILL);
      expect(t.hooked, at).toBe(false);
      // Somebody new is drawn. The first one stays where it is.
      r.others = [first];
      r.replace(two.rig, two.a);
      expect(r.body.x, at).toBeLessThan(l.near);
      lead(r, l.near + 0.7);
      for (let i = 0; i < 150; i++) step(r, STILL);
      expect(t.hooked, at).toBe(true);
      for (let i = 0; i < 60 * 25 && !r.exited; i++) step(r, go(1));
      expect(r.solution, at).toBe('together');
      expect(r.exited, at).toBe(true);
      // The one who helped can come along, or go home.
      r.others = [r.body];
      r.take(first);
      for (let i = 0; i < 60 * 12 && first.x > 18; i++) step(r, go(-1, i % 60 === 0));
      expect(first.x, at).toBeLessThan(18.1);
      for (let i = 0; i < 60 * 30 && !r.exited; i++) step(r, go(1));
      expect(r.exited, at).toBe(true);
    }
  });

  test('three small ones will do as well', () => {
    const c = body('cat'), r = start(c), friends = [23, 25].map((x) => createBody(c.rig, c.a, x, 0));
    r.others = friends.slice(0, 1); lead(r, l.near + 0.7);
    for (let i = 0; i < 150; i++) step(r, STILL);
    expect(r.page.things!.hooked).toBe(false);
    friends[1]!.x = 24; r.others = friends;
    for (let i = 0; i < 200; i++) step(r, STILL);
    expect(r.page.things!.hooked).toBe(true);
  });

  /** Presses the trunk alone and goes on over it until the page is solved. */
  const alone = () => { const e = body('elephant', 'graphite'), r = start(e); lead(r, l.near + 0.7); for (let i = 0; i < 200 && !r.page.things!.hooked; i++) step(r, STILL); return { r, e }; };
  const over = (r: PageRun) => { r.solution = null; for (let i = 0; i < 60 * 25 && !r.solution; i++) step(r, go(1)); return r.solution; };
  test('together means that somebody else pressed', () => {
    const { r, e } = alone();
    // Changed on the sheet, it is still the one who did it.
    r.replace(e.rig, e.a, true);
    expect(over(r)).toBe('heavy');
    // A small one that takes the way that is there already has done nothing new.
    const c = body('cat');
    r.body = createBody(c.rig, c.a, 12, 0); r.solution = null;
    for (let i = 0; i < 60 * 25 && !r.exited; i++) step(r, go(1));
    expect(r.exited).toBe(true);
    expect(r.solution).toBeNull();
    // But if the big one stays behind when a new one is drawn, it is.
    const two = alone(), big = two.r.body;
    two.r.others = [big]; two.r.replace(c.rig, c.a);
    expect(over(two.r)).toBe('together');
  });
  test('solved on wings, the trunk still waits to be pressed', () => {
    const e = body('elephant', 'graphite'), r = new PageRun(PAGES.lever, e.rig, e.a, { restored: true });
    expect(r.page.things!.tilt).toBe(0);
    lead(r, l.near + 0.7);
    for (let i = 0; i < 200 && !r.page.things!.hooked; i++) step(r, STILL);
    expect(over(r)).toBe('heavy');
  });

  test('nobody light gets up there by jumping about', () => {
    const heavy = (c: Living) => c.a.mass >= l.load, wings = (c: Living) => c.rig.limbs.some((q) => q.kind === 'wing');
    for (const ink of ['ink', 'feather', 'graphite'] as const) for (const n of GOLDEN) {
      const c = body(n, ink);
      if (heavy(c) || wings(c)) continue;
      const run = start(c), r = rng(n.length * 13 + ink.length), i = go(1);
      for (let k = 0; k < 60 * 45; k++) {
        if (k % 20 === 0) i.move = r() < 0.6 ? 1 : r() < 0.5 ? -1 : 0;
        i.jump = r() < 0.07;
        run.step(i);
      }
      expect(run.page.things!.hooked, `${n} in ${ink}`).toBe(false);
      expect(run.restored, `${n} in ${ink}`).toBe(false);
    }
  });

  test('a friend on the near end lifts whoever stands on the far one', () => {
    const r = start(body('tiny-bug')), big = body('giant', 'graphite'), friend = createBody(big.rig, big.a, 18, 0);
    lead(r, l.far - 1, 20);
    r.others = [friend];
    for (let i = 0; i < 60 * 8 && !r.page.things!.hooked; i++) { stepBody(friend, friend.x < l.near + 0.5 ? go(0.6) : STILL, r.page); r.step(STILL); }
    expect(r.body.y).toBeLessThan(-5);
    for (let i = 0; i < 60 * 25 && !r.exited; i++) step(r, go(1));
    expect(r.solution).toBe('together');
  });

  test('those who are down by the pressed end climb out by themselves', () => {
    for (const n of GOLDEN) {
      const c = living(n), r = new PageRun(livePage(PAGES.lever, true, true), c.rig, c.a, { restored: true });
      r.body = createBody(c.rig, c.a, l.near + 1, profileAt(r.page.ground, l.near + 1));
      for (let i = 0; i < 60 * 10 && r.body.x > l.near - 1; i++) r.step({ move: -1, jump: false, hold: true });
      expect(r.body.x, n).toBeLessThan(l.near);
    }
  });
});
