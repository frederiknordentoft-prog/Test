import { describe, expect, test } from 'vitest';
import type { SimInput } from '../src/core/types';
import { PAGES } from '../src/pages';
import { createBody } from '../src/sim/body';
import { Bot } from '../src/sim/bot';
import { PageRun } from '../src/sim/run';
import { body, forest, play } from './forest';
import { living, type InkUse } from './golden';

const STILL: SimInput = { move: 0, jump: false, hold: false }, go = (move: number): SimInput => ({ move, jump: false, hold: true });
const start = (name: string, ink: InkUse) => { const l = body(name, ink); return new PageRun(PAGES.dark, l.rig, l.a); };
const stones = PAGES.dark.shades!, far = 41;
/** Puts the one who is led on that stone, lit. */
function on(r: PageRun, i: number): void {
  const s = stones[i]!, b = r.body;
  r.page.things!.lit[i] = 1; r.page.ledges[i]!.y = s.y; r.page.things!.swarm.x = s.x0; r.page.things!.swarmWay = 1;
  b.x = b.px = (s.x0 + s.x1) / 2; b.y = b.py = b.ground = s.y; b.ledge = i;
}

describe('the dark', () => {
  forest({
    page: 'dark', dir: 'night', unlocked: ['ink', 'feather', 'graphite', 'amber', 'glow'], also: [], answers: ['glow part', 'glow part, graphite'],
    comfort: [['cat', 'glow part', 0], ['stickman', 'glow part', 1], ['stick-dog', 'glow part', 1], ['snake', 'glow', 1], ['bird', 'glow part', 1], ['cat', 'ink', 1], ['spider', 'ink', 1]],
  });

  test('a little light shows the way, a lamp brings the moths down on it', () => {
    for (const n of ['cat', 'giant', 'dragon', 'spider', 'bird']) {
      expect(play('dark', n, 'glow').solved, n).toBe(false);
      expect(play('dark', n, 'glow').attempts, n).toBeGreaterThanOrEqual(3);
      expect(play('dark', n, 'glow part').solved, n).toBe(true);
    }
    expect(play('dark', 'cat', 'glow part').tag).toBe('through');
    expect(play('dark', 'bird', 'glow part').tag).toBe('over');
  });

  test('without glow one goes with the glow-worms, or falls', () => {
    expect(play('dark', 'cat').tag).toBe('together');
    // Straight on, as fast as it can: it runs out of their light.
    for (const n of ['cat', 'stick-dog', 'spider', 'stickman']) {
      const r = start(n, 'ink');
      for (let i = 0; i < 60 * 20 && !r.restored; i++) r.step(go(1));
      expect(r.attempts, n).toBeGreaterThan(0);
      const lit = start(n, 'glow part');
      if (n !== 'stickman') { for (let i = 0; i < 60 * 20 && !lit.restored; i++) lit.step(go(1)); expect(lit.restored, `${n} with a little glow`).toBe(true); }
    }
  });

  test('the glow-worms wait, come back and fetch whoever stands at the edge', () => {
    const r = start('cat', 'ink'), t = r.page.things!;
    for (let i = 0; i < 60 * 12; i++) r.step(STILL);
    expect(t.swarm.x).toBeGreaterThan(25);
    for (let i = 0; i < 60 * 8 && r.body.x < 14.5; i++) r.step(go(1));
    let wait = 0;
    while (t.swarm.x > 18.5 && wait < 60 * 10) { r.step(STILL); wait++; }
    expect(wait / 60).toBeLessThan(7);
    // And with somebody beside them they go over, at their own pace.
    const from = t.clock;
    while (t.swarm.x < far && t.clock < from + 40) { r.body.x = Math.max(r.body.x, t.swarm.x); r.step(STILL); }
    expect(t.clock - from).toBeGreaterThan(10);
    expect(t.clock - from).toBeLessThan(20);
  });

  test('nobody loses the stone under it because of a flicker', () => {
    const r = start('cat', 'ink'), t = r.page.things!;
    on(r, 2);
    for (let i = 0; i < 60; i++) { t.swarm.x = i % 2 ? stones[2]!.x0 : 60; r.step(STILL); expect(r.body.mode).toBe('ground'); }
    // In the dark it holds for a second more, and then it is gone.
    let n = 0;
    while (r.body.mode === 'ground' && n < 300) { t.swarm.x = 99; t.swarmRest = 1; r.step(STILL); t.swarm.x = 99; n++; }
    expect(n).toBeGreaterThan(50);
    expect(n).toBeLessThan(110);
  });

  test('somebody else who shines lights the way too', () => {
    const r = start('stick-dog', 'ink'), t = r.page.things!, l = body('cat', 'glow');
    r.others = [createBody(l.rig, l.a, 16.5, 0)];
    for (let i = 0; i < 60; i++) { t.swarm.x = 99; r.step(STILL); }
    expect(t.lit[0]).toBe(1);
    expect(t.lit[4]).toBe(0);
  });

  test('moths come to the bright, more to the brighter and to whoever stands still, and leave when the light is small', () => {
    const swarm = (name: string, ink: InkUse, seconds: number) => { const r = start(name, ink); on(r, 1); let most = 0; for (let i = 0; i < seconds * 60; i++) { on(r, 1); r.step(STILL); most = Math.max(most, r.page.things!.moths); } return most; };
    expect(swarm('cat', 'glow part', 4)).toBe(0);
    expect(swarm('cat', 'ink', 4)).toBe(0);
    expect(swarm('cat', 'glow', 1)).toBeGreaterThan(0.2);
    expect(swarm('cat', 'glow', 3)).toBeGreaterThan(swarm('cat', 'glow', 1));
    expect(swarm('giant', 'glow', 1)).toBeGreaterThan(swarm('cat', 'glow', 1));
  });

  test('when the colour is back the stones stay, and nobody needs any light', () => {
    for (const n of ['cat', 'snake', 'spider', 'bird', 'giant']) for (const ink of ['ink', 'glow'] as const) {
      const l = living(n, ink), r = new PageRun(PAGES.dark, l.rig, l.a, { restored: true }), bot = new Bot(r);
      for (let i = 0; i < 60 * 40 && !r.exited; i++) r.step(bot.think());
      expect(r.exited, `${n} in ${ink}`).toBe(true);
      expect(r.page.things!.moths).toBe(0);
    }
  });
});
