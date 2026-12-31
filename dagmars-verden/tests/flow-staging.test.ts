import { expect, test } from 'vitest';
import type { PageId } from '../src/core/types';
import { flocks } from '../src/flow';
import { PAGES } from '../src/pages';
import { shotAt, STAGING } from '../src/pages/staging';
import { profileAt, VOID } from '../src/sim/page';

const IDS = Object.keys(PAGES) as PageId[];

test('whoever lives on a page has room, even ground, and stands clear of the door and the well', () => {
  for (const id of IDS) {
    const { spawn, goal, ground, obstacle, exitX } = PAGES[id], xs = STAGING[id].haunts.map((h) => h.x);
    expect(xs.some((x) => x < obstacle.rect.x0), `${id}: somewhere to live before the obstacle`).toBe(true);
    for (const x of xs) {
      // Before the obstacle there is often no more room than this.
      expect(Math.abs(x - spawn.x), `${id} ${x}`).toBeGreaterThanOrEqual(x >= obstacle.rect.x0 ? 8 : flocks(id) ? 3.4 : 5.5);
      expect(Math.abs(x - goal.x), `${id} ${x}`).toBeGreaterThanOrEqual(4);
      expect(x).toBeLessThan(exitX);
      for (let q = x - 1.6; q <= x + 1.6; q += 0.4) { expect(profileAt(ground, q)).toBeLessThan(VOID); expect(Math.abs(profileAt(ground, q) - profileAt(ground, q + 0.4))).toBeLessThan(0.3); }
      // Where several work together two of them must have room in front of it.
      for (const y of xs) if (y !== x) expect(Math.abs(x - y), `${id} ${x} ${y}`).toBeGreaterThanOrEqual(flocks(id) ? 5 : 13);
    }
  }
});

test('the picture glides from one place to the next and never shows more than was painted', () => {
  const out = { x: 0, view: 0, foot: 0, ahead: 0 };
  for (const id of IDS) {
    const { shots } = STAGING[id];
    for (const s of shots) expect(shotAt(shots, s.x, out)).toEqual(s);
    let last = shotAt(shots, -20, out).view;
    for (let x = -20; x < 100; x += 0.25) {
      const { view, foot } = shotAt(shots, x, out);
      expect(Math.abs(view - last)).toBeLessThan(0.5);
      expect(view).toBeLessThanOrEqual(41); expect(foot).toBeGreaterThan(0.08); expect(foot).toBeLessThan(0.41);
      last = view;
    }
  }
});
