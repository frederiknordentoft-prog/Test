import { expect, test } from 'vitest';
import { PAGE_ORDER } from '../src/core/palette';
import { rng } from '../src/core/rng';
import type { PageId, SimInput } from '../src/core/types';
import { PAGES } from '../src/pages';
import { profileAt } from '../src/sim/page';
import { PageRun } from '../src/sim/run';
import { GOLDEN, living, type InkUse, type Redraw } from './golden';
import { host, settle } from './host';
import { playHuman } from './human';

const PLAYERS = 20;
/** The right drawing should carry a slow, imprecise finger through: [drawing, page, ink, size, attempts nine of ten players need at most]. */
const COMFORT: [string, PageId, InkUse, Redraw | undefined, number][] = [
  ['cat', 'shore', 'ink', undefined, 0], ['dot', 'shore', 'ink', undefined, 0], ['giant', 'shore', 'ink', undefined, 0], ['tiny-bug', 'shore', 'ink', undefined, 0], ['bird', 'shore', 'ink', undefined, 0],
  ['stick-dog', 'chasm', 'ink', undefined, 1], ['stickman', 'chasm', 'ink', undefined, 5], ['bird', 'chasm', 'ink', undefined, 1], ['dragon', 'chasm', 'ink', undefined, 1], ['ball', 'chasm', 'ink', undefined, 1], ['spider', 'chasm', 'ink', undefined, 0], ['blob', 'chasm', 'ink', undefined, 0],
  ['tiny-bug', 'crevice', 'ink', undefined, 2], ['snake', 'crevice', 'ink', undefined, 1], ['cat', 'crevice', 'ink', { h: 2.8 }, 2], ['bird', 'crevice', 'ink', { h: 2.8 }, 2], ['stickman', 'crevice', 'ink', { h: 2.8 }, 2],
  ['bird', 'gale', 'ink', undefined, 3], ['loose-wings', 'gale', 'ink', undefined, 3], ['butterfly', 'gale', 'ink', undefined, 3], ['snake', 'gale', 'ink', { w: 14 }, 1], ['dragon', 'gale', 'feather wings', undefined, 3], ['fly', 'gale', 'feather wings', undefined, 3],
];

test.each(COMFORT)('%s on %s in %s is comfortable for a human finger', (name, page, ink, size, most) => {
  const c = living(name, ink, size), tries: number[] = [];
  for (let seed = 1; seed <= PLAYERS; seed++) { const r = playHuman(PAGES[page], c.rig, c.a, seed, 60); tries.push(r.solved ? r.attempts : 99); }
  tries.sort((a, b) => a - b);
  expect(tries[Math.ceil(PLAYERS * 0.9) - 1], tries.join(' ')).toBeLessThanOrEqual(most);
});

test('drawings of every shape survive a minute of nonsense: never inside the ground, never stuck', () => {
  for (const name of GOLDEN) {
    const c = living(name);
    PAGE_ORDER.forEach((id, k) => {
      const run = new PageRun(PAGES[id], c.rig, c.a), { page } = run, r = rng(name.length * 97 + k), i: SimInput = { move: 1, jump: false, hold: false };
      for (let n = 0; n < 60 * 60; n++) {
        if (n % 24 === 0) { i.move = r() < 0.7 ? 1 : r() * 2 - 1; i.hold = r() < 0.6; }
        i.jump = r() < 0.04;
        run.step(i); host(run, name.length);
        const b = run.body;
        if (b.mode === 'ink' || b.mode === 'topple') continue;
        const deep = (b.mode === 'air' ? b.y : b.ground) - profileAt(page.ground, b.x);
        if (!(deep < (b.mode === 'air' ? b.shape.catchUp + 0.5 : 0.02)) || !(Math.abs(b.x - b.px) < 0.5)) expect.fail(`${name} on ${id}, tick ${n}: x ${b.x}, y ${b.y}, ${deep} deep, ${b.mode}, grab ${b.grab}`);
      }
      settle(run, name.length);
      const from = run.body.x;
      let far = 0;
      for (const move of [1, -1]) for (let n = 0; n < 300; n++) { run.step({ move, jump: n % 40 === 0, hold: true }); host(run, name.length); far = Math.max(far, Math.abs(run.body.x - from)); }
      expect(far, `${name} on ${id} stuck at ${from}`).toBeGreaterThan(2);
    });
  }
}, 300000);
