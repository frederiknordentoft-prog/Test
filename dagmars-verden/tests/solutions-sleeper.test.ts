import { describe, expect, test } from 'vitest';
import type { SimInput } from '../src/core/types';
import { PAGES } from '../src/pages';
import { PageRun } from '../src/sim/run';
import { livePage, stepThings } from '../src/sim/things';
import { body, forest, play } from './forest';
import { GOLDEN, type InkUse } from './golden';
import { canGlide } from '../src/sim/body';

const go = (move: number): SimInput => ({ move, jump: false, hold: false });
/** Straight over at one pace: how near it came to waking, and whether it did. */
function cross(name: string, ink: InkUse, move: number) {
  const l = body(name, ink), r = new PageRun(PAGES.sleeper, l.rig, l.a), t = r.page.things!;
  let stir = 0, woke = 0, back = 0;
  for (let i = 0; i < 60 * 60 && !r.restored && !woke; i++) {
    r.step(go(move)); stir = Math.max(stir, t.stir);
    if (r.body.events.slice(0, r.body.eventCount).some((e) => e.kind === 'woke')) woke = r.body.x;
  }
  if (woke) { for (let i = 0; i < 60 * 3; i++) r.step(go(0)); back = r.body.x; }
  return { stir, woke, back, attempts: r.attempts, restored: r.restored, run: r };
}

describe('the sleeper', () => {
  forest({
    page: 'sleeper', unlocked: ['ink', 'feather', 'graphite', 'amber'], also: ['feather wings', 'amber feet'],
    comfort: [['snake', 'ink', 0], ['bird', 'ink', 0], ['bird', 'feather', 0], ['spider', 'feather', 0], ['stick-dog', 'ink', 1], ['cat', 'ink', 1], ['giraffe', 'ink', 1], ['stickman', 'ink', 1], ['tiny-bug', 'ink', 1]],
  });

  test('noise wakes it, softness helps, but not the heavy', () => {
    const loud = cross('cat', 'ink', 1), soft = cross('cat', 'ink', 0.4);
    expect(loud.woke).toBeGreaterThan(PAGES.sleeper.sleeper!.body.x0);
    expect(loud.attempts).toBe(1);
    // Blown back to the last safe place, and free to try again.
    expect(loud.back).toBeCloseTo(9, 0);
    expect(loud.run.body.mode).toBe('ground');
    expect(soft.restored).toBe(true);
    expect(soft.stir).toBeLessThan(0.5);
    expect(cross('giant', 'ink', 0.4).woke).toBeGreaterThan(0);
    expect(cross('elephant', 'graphite', 0.4).woke).toBeGreaterThan(0);
  });
  test('a snake is not heard, and many light legs hardly', () => {
    expect(cross('snake', 'ink', 1).stir).toBeLessThan(0.1);
    expect(cross('spider', 'feather', 1).restored).toBe(true);
    expect(cross('spider', 'graphite', 1).woke).toBeGreaterThan(0);
  });
  test('leaping over it is no quieter than walking at the same pace', () => {
    // The first of the two to wake it, or how near it came.
    const loud = (n: string, move: number, every: number) => { const l = body(n), r = new PageRun(PAGES.sleeper, l.rig, l.a), t = r.page.things!; let stir = 0; for (let i = 0; i < 60 * 60 && !r.restored && stir < 1; i++) { r.step({ move, jump: every > 0 && i % every === 0, hold: true }); stir = Math.max(stir, t.stir); } return stir; };
    for (const n of GOLDEN) {
      const { a, rig } = body(n);
      if (canGlide(a) || rig.locomotion === 'hop' || rig.locomotion === 'roll') continue;
      for (const move of [0.6, 1]) { const walk = loud(n, move, 0); for (const every of [20, 35, 50, 70]) expect(loud(n, move, every), `${n} at ${move}, a leap every ${every}`).toBeGreaterThanOrEqual(walk - 0.05); }
    }
  });
  test('its breath takes the lightest', () => {
    for (const n of ['stickman', 'stick-dog', 'tiny-bug', 'dot']) expect(play('sleeper', n, 'feather').solved, n).toBe(false);
    expect(play('sleeper', 'cat', 'feather').solved).toBe(true);
    // Those who fly high over the nose are not reached.
    expect(play('sleeper', 'bird', 'feather').tag).toBe('over');
  });
  test('with its colour back it sleeps through anything', () => {
    const l = body('giant'), r = new PageRun(PAGES.sleeper, l.rig, l.a, { restored: true });
    for (let i = 0; i < 60 * 40 && !r.exited; i++) { r.step(go(1)); expect(r.page.things!.stir).toBe(0); }
    expect(r.exited).toBe(true);
    // But stamping past it is not called sneaking.
    expect(r.solution).toBeNull();
    const quiet = body('snake'), q = new PageRun(PAGES.sleeper, quiet.rig, quiet.a, { restored: true });
    for (let i = 0; i < 60 * 40 && !q.solution; i++) q.step(go(1));
    expect(q.solution).toBe('light');
  });
  test('it breathes evenly also when nobody is there', () => {
    const page = livePage(PAGES.sleeper), t = page.things!, breath = PAGES.sleeper.sleeper!.breath;
    let last = 0, turns = 0, up = true;
    for (let i = 0; i < 60 * breath * 3; i++) { stepThings(page, [], 1 / 60); expect(Math.abs(t.breath - last)).toBeLessThan(0.03); if ((t.breath > last) !== up) { up = !up; turns++; } last = t.breath; }
    expect(turns).toBe(6);
    expect(PAGES.sleeper.things).toBeUndefined();
  });
});
