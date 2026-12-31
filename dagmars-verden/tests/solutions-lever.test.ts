import { describe, expect, test } from 'vitest';
import { rng } from '../src/core/rng';
import type { SimInput } from '../src/core/types';
import { PAGES } from '../src/pages';
import { createBody, stepBody } from '../src/sim/body';
import { profileAt } from '../src/sim/page';
import { PageRun } from '../src/sim/run';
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
    comfort: [['giant', 'ink', 0], ['cat', 'graphite', 0], ['spider', 'graphite', 0], ['giraffe', 'graphite', 0], ['blob', 'graphite', 0], ['bird', 'ink', 2], ['bird', 'feather', 2]],
  });

  test('alone it takes weight or wings', () => {
    expect(play('lever', 'giant').tag).toBe('heavy');
    expect(play('lever', 'cat').solved).toBe(false);
    expect(play('lever', 'cat', 'graphite').tag).toBe('heavy');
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
    const PAIRS: [string, InkUse, string, InkUse][] = [['cat', 'ink', 'cat', 'ink'], ['bird', 'ink', 'blob', 'ink'], ['stickman', 'graphite', 'spider', 'ink'], ['giant', 'feather', 'stick-dog', 'graphite']];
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
      const c = living(n), r = new PageRun(PAGES.lever, c.rig, c.a, { restored: true }), b = r.body;
      r.body = createBody(c.rig, c.a, l.near + 1, profileAt(r.page.ground, l.near + 1));
      void b;
      for (let i = 0; i < 60 * 10 && r.body.x > l.near - 1; i++) r.step({ move: -1, jump: false, hold: true });
      expect(r.body.x, n).toBeLessThan(l.near);
    }
  });
});
