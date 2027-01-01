import { describe, expect, test } from 'vitest';
import type { SimInput } from '../src/core/types';
import { PAGES } from '../src/pages';
import { createBody } from '../src/sim/body';
import { profileAt } from '../src/sim/page';
import { PageRun } from '../src/sim/run';
import { isVoid } from '../src/sim/terrain';
import { body, forest, play } from './forest';
import { GOLDEN, type InkUse } from './golden';

const STILL: SimInput = { move: 0, jump: false, hold: false }, go = (move: number, jump = false): SimInput => ({ move, jump, hold: false });
const start = (name: string, ink: InkUse = 'ink', restored = false) => { const l = body(name, ink); return new PageRun(PAGES.thread, l.rig, l.a, { restored }); };
const web = PAGES.thread.web!, middle = (web.x0 + web.x1) / 2;
/** Puts the one who is led down on the thread at x. */
function put(r: PageRun, x: number): PageRun { const b = r.body; b.x = b.px = x; b.y = b.py = b.ground = profileAt(r.page.ground, x); b.safe.x = 14; return r; }

describe('the thread', () => {
  forest({
    page: 'thread', dir: 'night', unlocked: ['ink', 'feather', 'graphite', 'amber', 'glow'], also: [],
    comfort: [['spider', 'ink', 0], ['stick-dog', 'ink', 1], ['snake', 'ink', 0], ['tiny-bug', 'ink', 1], ['spider', 'feather', 1], ['two-figures', 'ink', 1], ['bird', 'ink', 5]],
  });

  test('what counts is the weight on each foot', () => {
    for (const n of ['spider', 'two-figures', 'tiny-bug', 'stick-dog']) expect(play('thread', n).tag, n).toBe('light');
    for (const n of ['snake', 'snake-outline', 'text']) expect(play('thread', n).tag, n).toBe('under');
    for (const n of ['cat', 'horse', 'giant', 'ball', 'blob', 'stickman']) expect(play('thread', n).solved, n).toBe(false);
    expect(play('thread', 'spider', 'graphite').solved).toBe(false);
  });
  test('the wind takes what is broad for its weight', () => {
    // Light enough on its feet in feather, but not in the gust.
    for (const n of ['stickman', 'giraffe', 'loose-wings']) { expect(body(n, 'feather').a.footPressure, n).toBeLessThan(web.holds); expect(play('thread', n, 'feather').solved, n).toBe(false); }
    expect(play('thread', 'spider', 'feather').solved).toBe(true);
    const blown = (name: string, ink: InkUse) => { const r = put(start(name, ink), middle); for (let i = 0; i < 60 * 6; i++) { r.step(go(i % 60 < 30 ? 1 : -1)); if (r.body.mode === 'topple') return true; } return false; };
    expect(blown('giraffe', 'feather')).toBe(true);
    expect(blown('spider', 'feather')).toBe(false);
    expect(blown('tiny-bug', 'ink')).toBe(false);
  });
  test('against the wind wings are work', () => {
    expect(play('thread', 'bird').attempts).toBeGreaterThan(0);
    expect(play('thread', 'bird', 'feather').solved).toBe(false);
  });

  test('it creaks for half a second before it breaks, and is mended after three', () => {
    for (const n of ['cat', 'giant', 'ball', 'stickman']) {
      const r = put(start(n), middle), t = r.page.things!;
      let warned = 0;
      while (t.torn === 0 && t.clock < 10) { r.step(STILL); if (t.strain > 0.7) warned++; }
      expect(t.torn, n).toBeGreaterThan(0);
      expect(warned / 60, n).toBeGreaterThan(0.45);
      expect(warned / 60, n).toBeLessThan(1);
      expect(Math.abs(t.tornAt - middle), n).toBeLessThan(1);
      expect(isVoid(profileAt(r.page.ground, t.tornAt)), n).toBe(true);
      const from = t.clock;
      let fell = false;
      while (t.torn > 0) { r.step(STILL); fell ||= r.body.mode === 'ink'; }
      expect(fell, n).toBe(true);
      expect(t.clock - from, n).toBeCloseTo(web.mend, 1);
      expect(r.attempts, n).toBe(1);
      for (let x = web.x0; x <= web.x1; x += 0.5) expect(isVoid(profileAt(r.page.ground, x))).toBe(false);
    }
  });
  test('whoever goes on in time has only heard it', () => {
    const r = put(start('spider'), middle), t = r.page.things!;
    while (t.strain < 0.9 && t.clock < 5) r.step(STILL);
    expect(t.strain).toBeGreaterThan(0.89);
    for (let i = 0; i < 60 * 3; i++) r.step(go(1));
    expect(t.torn).toBe(0);
    expect(r.body.x).toBeGreaterThan(web.x1);
  });
  test('jumping on it is bad', () => {
    const most = (jump: boolean) => { const r = put(start('two-figures'), middle), t = r.page.things!; let s = 0; for (let i = 0; i < 60 * 4; i++) { r.step(go(i % 120 < 60 ? 0.6 : -0.6, jump && i % 70 === 0)); s = Math.max(s, t.torn > 0 ? 1 : t.strain); } return s; };
    expect(most(true)).toBeGreaterThan(most(false));
    expect(most(true)).toBe(1);
  });
  test('it hangs down where somebody stands, more under the heavy, and nobody slides', () => {
    const sag = (n: string) => { const r = put(start(n, 'ink', true), middle); for (let i = 0; i < 120; i++) r.step(STILL); expect(Math.abs(r.body.x - middle), n).toBeLessThan(0.3); return profileAt(r.page.ground, middle) - profileAt(PAGES.thread.ground, middle); };
    expect(sag('tiny-bug')).toBeGreaterThan(0.1);
    expect(sag('cat')).toBeGreaterThan(sag('stick-dog'));
    expect(sag('stick-dog')).toBeGreaterThan(sag('tiny-bug'));
    for (const n of GOLDEN) for (const x of [web.x0 + 2, web.x0 + 6, web.x1 - 4]) { const r = put(start(n, 'ink', true), x); for (let i = 0; i < 90; i++) { r.step(STILL); expect(r.body.mode, `${n} at ${x}`).toBe('ground'); } }
  });
  test('two close together weigh on it together', () => {
    const r = put(start('spider'), middle), t = r.page.things!, l = body('spider');
    r.others = [1, 2].map((d) => createBody(l.rig, l.a, middle + d, r.body.y));
    for (let i = 0; i < 90 && t.torn === 0; i++) r.step(go(i % 20 < 10 ? 1 : -1));
    expect(t.torn).toBeGreaterThan(0);
  });
  test('when the colour is back it holds everybody', () => {
    for (const n of GOLDEN) { const r = start(n, 'ink', true); for (let i = 0; i < 60 * 45 && !r.exited; i++) r.step(go(1)); expect(r.exited, n).toBe(true); expect(r.page.things!.torn).toBe(0); }
  });
});
