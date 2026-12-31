import { describe, expect, test } from 'vitest';
import type { SimInput } from '../src/core/types';
import { PAGES } from '../src/pages';
import { PageRun } from '../src/sim/run';
import { body, forest, play } from './forest';
import { GOLDEN, living, type InkUse, type Living } from './golden';

const go = (move: number, jump = false): SimInput => ({ move, jump, hold: true });
const climb = (name: string, ink: InkUse, high: number) => { const l = body(name, ink), r = new PageRun(PAGES.trunk, l.rig, l.a); let n = 0; while (n < 60 * 90 && !(r.body.climbing && r.body.up > high)) { r.step(go(1)); n++; } return { r, n }; };

describe('the smooth trunk', () => {
  forest({
    page: 'trunk', unlocked: ['ink', 'feather', 'graphite', 'amber', 'amber feet', 'feather wings'], also: [],
    comfort: [['cat', 'amber feet', 1], ['stickman', 'amber feet', 1], ['spider', 'amber feet', 1], ['tiny-bug', 'amber feet', 1], ['snake', 'amber', 1], ['giant', 'amber', 1], ['bird', 'ink', 4], ['butterfly', 'ink', 4], ['dragon', 'feather', 5], ['loose-wings', 'ink', 5]],
  });

  test('the counter-demands bite', () => {
    // Plain feet get to a branch at most, however long the legs.
    for (const n of ['stickman', 'spider', 'giraffe', 'flower']) for (const ink of ['ink', 'feather'] as const) expect(play('trunk', n, ink).solved, `${n} in ${ink}`).toBe(false);
    // Nothing to hold on with, nothing gained.
    for (const n of ['ball', 'blob']) expect(play('trunk', n, 'amber').solved, n).toBe(false);
    expect(play('trunk', 'snake', 'ink').solved).toBe(false);
    expect(play('trunk', 'snake', 'amber').tag).toBe('under');
    expect(play('trunk', 'cat', 'amber feet').tag).toBe('over');
    expect(play('trunk', 'bird').tag).toBe('light');
  });

  test('standing still is sinking, all the way to the ground', () => {
    const { r } = climb('cat', 'amber feet', 6), up = r.body.up;
    for (let i = 0; i < 60; i++) r.step(go(0));
    expect(up - r.body.up).toBeCloseTo(1.6, 1);
    const before = r.attempts;
    for (let i = 0; i < 60 * 6; i++) r.step(go(0));
    expect(r.body.climbing).toBe(false);
    expect(r.body.y).toBeCloseTo(0, 1);
    expect(r.attempts).toBe(before + 1);
  });

  test('the heavy climb slower, and come over the edge without a jolt', () => {
    expect(climb('giant', 'amber', 10).n).toBeGreaterThan(1.3 * climb('cat', 'amber', 10).n);
    for (const n of ['cat', 'giraffe', 'snake', 'giant', 'tiny-bug']) {
      const { r } = climb(n, 'amber', 16), b = r.body;
      for (let i = 0; i < 60 * 15 && b.x < 35; i++) {
        const { x, y, pitch } = b;
        r.step(go(1));
        expect(Math.hypot(b.x - x, b.y - y), n).toBeLessThan(0.2);
        expect(Math.abs(b.pitch - pitch), n).toBeLessThan(0.16);
      }
      expect(b.x, n).toBeGreaterThan(34.9);
    }
  });

  test('nobody is ever suddenly somewhere else, however it flicks', () => {
    const inks = ['ink', 'feather', 'graphite', 'amber'] as const, all: [string, Living][] = inks.flatMap((ink) => [...GOLDEN.map((n): [string, Living] => [`${n} in ${ink}`, body(n, ink)]), ...[11, 12, 13, 14, 15].map((w): [string, Living] => [`snake of ${w} in ${ink}`, living('snake', ink, { w })])]);
    for (const [who, l] of all) for (const every of [20, 40, 90, 180]) {
      const r = new PageRun(PAGES.trunk, l.rig, l.a), b = r.body;
      for (let i = 0; i < 60 * 30 && !r.restored; i++) { r.step(go(1, i % every === every - 1)); if (b.mode !== 'ink' && !(Math.hypot(b.x - b.px, b.y - b.py) < 0.6)) throw new Error(`${who}, a flick every ${every}: ${b.px}, ${b.py} to ${b.x}, ${b.y}`); }
      if (!l.a.climbs && l.rig.locomotion === 'slither') expect(r.restored, who).toBe(false);
    }
  });

  test('a flick lets go of the wood', () => {
    const { r } = climb('cat', 'amber feet', 5);
    r.step(go(0, true));
    expect(r.body.climbing).toBe(false);
    for (let i = 0; i < 20; i++) r.step(go(0));
    expect(r.body.x).toBeLessThan(29.8);
  });
});
