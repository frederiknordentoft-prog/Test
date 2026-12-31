import { describe, expect, test } from 'vitest';
import type { SimInput } from '../src/core/types';
import { PAGES } from '../src/pages';
import type { Body, BodyMode } from '../src/sim/body';
import { waterAt } from '../src/sim/terrain';
import { PageRun } from '../src/sim/run';
import { body, forest, play } from './forest';
import { GOLDEN, type InkUse } from './golden';

const go = (move: number, jump = false): SimInput => ({ move, jump, hold: true });
const run = (name: string, ink: InkUse) => { const l = body(name, ink); return new PageRun(PAGES.pond, l.rig, l.a); };

describe('the pond', () => {
  forest({
    page: 'pond', unlocked: ['ink', 'feather', 'graphite'], also: ['amber'],
    comfort: [['cat', 'feather', 0], ['stick-dog', 'feather', 0], ['spider', 'feather', 0], ['bird', 'feather', 0], ['snake', 'ink', 0], ['cat', 'graphite', 0], ['stickman', 'graphite', 0], ['blob', 'graphite', 1], ['giant', 'ink', 0], ['butterfly', 'ink', 1]],
  });

  test('the counter-demands bite', () => {
    // Plain ink hardly weighs anything down there: the current takes a cat, but neither its giant cousin nor a snake.
    expect(play('pond', 'cat').solved).toBe(false);
    expect(play('pond', 'giant').tag).toBe('heavy');
    expect(play('pond', 'snake').tag).toBe('over');
    // What floats must have something to paddle with.
    expect(play('pond', 'cat', 'feather').tag).toBe('over');
    for (const n of ['ball', 'blob', 'dot', 'fish']) expect(play('pond', n, 'feather').solved, n).toBe(false);
    // Graphite stands fast, but not if there is next to nothing of it.
    expect(play('pond', 'cat', 'graphite').tag).toBe('heavy');
    expect(play('pond', 'tiny-bug', 'graphite').solved).toBe(false);
    // Wide wings need not get wet.
    expect(play('pond', 'butterfly').tag).toBe('over');
  });

  test('feather chalk lies on the water, plain ink sinks slowly, graphite like a stone', () => {
    const sink = (ink: InkUse) => {
      const r = run('tiny-bug', ink), b: Body = r.body, w = waterAt(PAGES.pond, 32)!.rect;
      b.x = 32; b.y = w.y0 + 0.4; b.mode = 'air'; b.vy = 0;
      let n = 0;
      while (n < 600 && (b.mode as BodyMode) !== 'ground') { r.step(go(0)); b.x = 32; n++; }
      return { n, wet: b.wet };
    };
    const [feather, ink, graphite] = [sink('feather'), sink('ink'), sink('graphite')];
    expect(feather.n).toBe(600);
    expect(feather.wet).toBeCloseTo(0.35 / 0.95, 1);
    expect(ink.n).toBeGreaterThan(2 * graphite.n);
  });

  test('the bank it came from is never far, and nobody drowns', () => {
    for (const ink of ['ink', 'feather', 'graphite'] as const) for (const n of GOLDEN) {
      const r = run(n, ink), b = r.body;
      for (let i = 0; i < 60 * 25 && !r.exited; i++) { r.step(go(1, i % 50 === 0)); expect(b.mode).not.toBe('ink'); }
      // Lets go of everything, then walks one way: one of the banks must come.
      for (let i = 0; i < 60 * 25 && b.x > 21; i++) r.step(go(-1, i % 90 === 0));
      expect(b.x, `${n} in ${ink}`).toBeLessThan(21.1);
    }
  });
});
