import { describe, expect, test } from 'vitest';
import type { SimInput } from '../src/core/types';
import { PAGES } from '../src/pages';
import { stepBody } from '../src/sim/body';
import { lampOf } from '../src/sim/light';
import { PageRun } from '../src/sim/run';
import { stepThings } from '../src/sim/things';
import { body, forest, play } from './forest';
import { GOLDEN, type InkUse, type Living } from './golden';

const STILL: SimInput = { move: 0, jump: false, hold: false }, go = (move: number, jump = false): SimInput => ({ move, jump, hold: true });
const start = (l: Living) => new PageRun(PAGES.deep, l.rig, l.a), shy = PAGES.deep.shy!;
const step = (r: PageRun, i: SimInput) => { for (const o of r.others) stepBody(o, STILL, r.page); r.step(i); };
/** Leads the one who shines until somebody feels it, or as far as it gets, leaves it there, and goes on with somebody else. */
function pair(lamp: Living, diver: Living, seconds = 60): { r: PageRun; left: number } {
  const r = start(lamp), first = r.body;
  for (let i = 0; i < 60 * 16 && r.page.things!.open < 0.5; i++) step(r, go(1));
  for (let i = 0; i < 60 * 3; i++) step(r, STILL);
  const left = first.x;
  r.others = [first];
  r.replace(diver.rig, diver.a);
  for (let i = 0; i < 60 * seconds && !r.exited; i++) step(r, go(1));
  return { r, left };
}

describe('the deep', () => {
  forest({
    page: 'deep', dir: 'night', unlocked: ['ink', 'feather', 'graphite', 'amber', 'glow'], also: [], answers: ['glow part', 'glow part, graphite', 'much glow, graphite'],
    comfort: [['cat', 'glow part, graphite', 1], ['cat', 'much glow, graphite', 1], ['snake', 'glow part, graphite', 1], ['bird', 'glow part, graphite', 1], ['stick-dog', 'glow part, graphite', 1]],
  });

  test('neither weight nor light alone is enough', () => {
    for (const n of GOLDEN) for (const ink of ['ink', 'feather', 'graphite', 'amber', 'glow', 'glow part'] as const) expect(play('deep', n, ink).solved, `${n} in ${ink}`).toBe(false);
    expect(play('deep', 'cat', 'glow part, graphite').tag).toBe('heavy');
    expect(play('deep', 'snake', 'glow part, graphite').tag).toBe('under');
    // The tall do not get in under the rock.
    for (const n of ['giraffe', 'giant', 'stickman']) expect(play('deep', n, 'glow part, graphite').solved, n).toBe(false);
  });

  test('glow alone lies on the water, ink hangs halfway down, mixed with graphite it goes to the bottom', () => {
    const depth = (ink: InkUse) => { const r = start(body('cat', ink)); let low = 0; for (let i = 0; i < 60 * 10; i++) { r.step(go(1)); low = Math.max(low, r.body.y); } return low; };
    expect(depth('glow')).toBeLessThan(7);
    for (const ink of ['ink', 'glow part', 'amber'] as const) { expect(depth(ink), ink).toBeGreaterThan(depth('glow') + 1); expect(depth(ink), ink).toBeLessThan(10); }
    expect(depth('much glow, graphite')).toBeGreaterThan(12);
  });

  test('two together: one shines from the surface, the other goes under', () => {
    const PAIRS: [string, InkUse, string, InkUse][] = [['cat', 'glow part', 'cat', 'graphite'], ['cat', 'glow', 'cat', 'graphite'], ['spider', 'glow', 'snake', 'graphite'], ['stickman', 'glow', 'stick-dog', 'graphite'], ['bird', 'glow', 'tiny-bug', 'graphite'], ['horse', 'glow', 'bird', 'graphite']];
    for (const [n1, i1, n2, i2] of PAIRS) {
      const at = `${n1} in ${i1} and ${n2} in ${i2}`, { r, left } = pair(body(n1, i1), body(n2, i2));
      expect(left, at).toBeGreaterThan(24);
      expect(left, at).toBeLessThan(shy.rect.x0);
      expect(r.solution, at).toBe('together');
      expect(r.exited, at).toBe(true);
    }
  });
  test('two together: one stands beside it with its light, the other goes past', () => {
    const { r } = pair(body('cat', 'glow part, graphite'), body('stick-dog', 'graphite'));
    expect(r.solution).toBe('together');
  });
  test('whoever gives no light to speak of cannot help', () => {
    const { r } = pair(body('cat', 'graphite'), body('cat', 'ink'), 25);
    expect(r.restored).toBe(false);
  });

  test('shut it gives a little and pushes back, and it never closes on anybody', () => {
    const r = start(body('cat', 'graphite')), b = r.body, t = r.page.things!;
    let most = 0;
    for (let i = 0; i < 60 * 20; i++) { r.step(go(1)); most = Math.max(most, b.x + Math.max(b.shape.frontX, 0.6 * b.shape.noseX)); }
    expect(most).toBeGreaterThan(shy.rect.x0 + 0.4);
    expect(most).toBeLessThan(shy.rect.x0 + 2);
    expect(r.attempts).toBeGreaterThanOrEqual(2);
    expect(t.open).toBe(0);
    for (const n of ['cat', 'snake', 'spider', 'blob', 'tiny-bug']) {
      const c = body(n, 'graphite'), q = start(c), w = q.page.things!;
      for (let i = 0; i < 60 * 40 && q.body.x < (shy.rect.x0 + shy.rect.x1) / 2; i++) { w.open = 1; q.step(go(1)); }
      for (let i = 0; i < 60 * 5; i++) { q.step(STILL); expect(w.open, n).toBeGreaterThan(0.5); expect(q.body.mode, n).not.toBe('ink'); }
      for (let i = 0; i < 60 * 30 && !q.exited; i++) q.step(go(1));
      expect(q.exited, n).toBe(true);
    }
  });
  test('light that nearly reaches it makes it tremble and draw half aside, more the nearer it is', () => {
    const l = body('cat', 'glow part, graphite'), open = (off: number) => {
      const r = start(l), b = r.body, t = r.page.things!, lamp = { x: 0, y: 0, r: 0 };
      b.y = b.py = 12; lampOf(b, lamp); b.x = b.px = b.x + shy.rect.x0 - lamp.r - off - lamp.x;
      let most = 0;
      for (let i = 0; i < 120; i++) { stepThings(r.page, [b], 1 / 60); most = Math.max(most, t.open); }
      return most;
    };
    expect(open(0.2)).toBe(1);
    // Somebody whose nose is in it already needs a little less.
    expect(open(0.6)).toBe(1);
    expect(open(0.9)).toBeGreaterThan(0.2); expect(open(0.9)).toBeLessThan(0.5);
    expect(open(1.4)).toBeGreaterThan(0.03); expect(open(1.4)).toBeLessThan(open(0.9));
    expect(open(2)).toBe(0);
  });
  test('whoever does not get on without light sees a small one drift by, and what it does', () => {
    const r = start(body('cat', 'graphite')), t = r.page.things!;
    let most = 0, soon = 0;
    for (let i = 0; i < 60 * 40; i++) { r.step(go(1)); if (r.hint === 'none') soon = Math.max(soon, t.open, t.spark.r); else most = Math.max(most, t.open); }
    expect(soon).toBe(0);
    expect(most).toBeGreaterThan(0.25); expect(most).toBeLessThan(0.5);
    expect(r.restored).toBe(false);
  });
  test('it opens in about the time it takes to trust somebody, and shuts when it is dark again', () => {
    const l = body('cat', 'glow part, graphite'), r = start(l), t = r.page.things!;
    while (t.open < 0.5 && t.clock < 30) r.step(go(1));
    const from = t.clock;
    while (t.open < 1 && t.clock < 40) r.step(STILL);
    expect(t.clock - from).toBeCloseTo(shy.hold / 2, 1);
    for (let i = 0; i < 60 * 8; i++) r.step(go(-1));
    expect(t.open).toBe(0);
  });

  test('nobody is ever stuck down there: both ways lead out', () => {
    for (const ink of ['ink', 'feather', 'graphite', 'glow', 'glow part, graphite'] as const) for (const n of GOLDEN) {
      const r = start(body(n, ink)), b = r.body;
      for (let i = 0; i < 60 * 22 && !r.exited; i++) { r.step(go(1, i % 50 === 0)); expect(b.mode).not.toBe('ink'); }
      if (r.restored) continue;
      for (let i = 0; i < 60 * 40 && b.x > 12.5; i++) r.step(go(-1, i % 90 === 0));
      expect(b.x, `${n} in ${ink}`).toBeLessThan(12.6);
    }
  });
});
