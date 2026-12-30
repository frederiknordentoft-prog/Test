import { describe, expect, test } from 'vitest';
import { rng } from '../src/core/rng';
import type { SimInput } from '../src/core/types';
import { Animator } from '../src/creature/animator';
import { derivePersonality } from '../src/creature/personality';
import { STRIDE } from '../src/creature/skeleton';
import { createBody, stepBody, type Body } from '../src/sim/body';
import { profileAt, VOID, type PageDef } from '../src/sim/page';
import { GOLDEN, living, type Living } from './golden';

const DT = 1 / 60, PLANTED = 0;
type Ground = PageDef['ground'];
const FLAT: Ground = [[0, 0], [400, 0]], SLOPED: Ground = [[0, 0], [98, 0], [140, -21], [400, -21]];
const ROUGH: Ground = [[0, 0], [100, 0], [100, VOID], [103, VOID], [103, -0.8], [130, -6], [160, 2], [400, 2]];
const page = (ground: Ground): PageDef => ({
  id: 'shore', width: 400, ground, ceilings: [], ledges: [], zones: [], spawn: { x: 90, y: 0 }, goal: { x: 390, y: 0 }, exitX: 399,
  obstacle: { rect: { x0: 0, y0: 0, x1: 1, y1: 1 }, measure: null }, checkpoints: [{ x: 96, y: 0 }], tag: () => 'over',
});
const go = (move: number, jump = false, hold = false): SimInput => ({ move, jump, hold });

function actor(l: Living, ground: Ground): { body: Body; anim: Animator; run: (input: SimInput) => void } {
  const p = page(ground), body = createBody(l.rig, l.a, 90, 0), anim = new Animator(l.rig, l.a, derivePersonality(l.rig, l.a, l.drawing));
  anim.bind(body, (x) => profileAt(p.ground, x));
  return { body, anim, run: (input) => { stepBody(body, input, p); anim.tick(); anim.update(DT, 1); } };
}

const all = GOLDEN.map((name) => living(name)), walkers = all.filter((l) => l.rig.limbs.some((q) => q.kind === 'leg'));

/** Furthest that the paper at the end of a leg moves over the ground while that foot stands. */
function slide(l: Living, ground: Ground, move: number): number {
  const { anim, run } = actor(l, ground), { feet } = anim['legs'], { rig } = l;
  const tip = feet.map((f) => nearest(anim, rig.origin.x + rig.facing * f.home.x, rig.origin.y + f.home.y, f.lower)), at = feet.map(() => NaN);
  let worst = 0;
  for (let i = 0; i < 480; i++) {
    run(go(i < 60 ? move * 0.4 : move));
    if (i < 90) continue;
    feet.forEach((f, k) => {
      if (f.state !== PLANTED) { at[k] = NaN; return; }
      const x = anim.verts[tip[k]! * STRIDE]!;
      if (Number.isNaN(at[k]!)) at[k] = x;
      worst = Math.max(worst, Math.abs(x - at[k]!));
    });
  }
  return worst;
}
function nearest(a: Animator, x: number, y: number, bone: number): number {
  const { boneIdx, boneW } = a.rig.mesh;
  let best = 0, d = Infinity;
  for (let v = 0; v < a.count; v++) {
    if (boneIdx[4 * v] !== bone || boneW[4 * v]! < 0.7) continue;
    const q = Math.hypot(a.verts[v * STRIDE + 2]! - x, a.verts[v * STRIDE + 3]! - y);
    if (q < d) { d = q; best = v; }
  }
  return best;
}
function area(a: Animator): number {
  const { idx } = a.rig.mesh, v = a.verts;
  let sum = 0;
  for (let i = 0; i < idx.length; i += 3) {
    const [p, q, r] = [idx[i]! * STRIDE, idx[i + 1]! * STRIDE, idx[i + 2]! * STRIDE] as const;
    sum += Math.abs((v[q]! - v[p]!) * (v[r + 1]! - v[p + 1]!) - (v[r]! - v[p]!) * (v[q + 1]! - v[p + 1]!)) / 2;
  }
  return sum;
}

describe('feet', () => {
  test.each([['flat', FLAT], ['sloped', SLOPED]] as const)('stand still on %s ground', (_, ground) => {
    const bad = walkers.flatMap((l) => [0.5, 1].map((move) => ({ who: `${l.name} ${move}`, slide: slide(l, ground, move) }))).filter((q) => q.slide > 0.1);
    expect(bad).toEqual([]);
  });
  test('are heard, once per step', () => {
    const { anim, run } = actor(living('cat'), FLAT);
    let steps = 0;
    for (let i = 0; i < 180; i++) { run(go(1)); steps += anim.stepCount; }
    expect(steps).toBeGreaterThan(8);
    expect(steps).toBeLessThan(80);
  });
});

test('a minute of wild playing never breaks anybody', () => {
  for (const l of all) {
    const { anim, body, run } = actor(l, ROUGH), r = rng(l.drawing.strokes.length + 7);
    let input = go(0);
    for (let i = 0; i < 3600; i++) {
      if (i % 20 === 0) input = go(r() < 0.25 ? 0 : 2 * r() - 1, r() < 0.3, r() < 0.4);
      run(input); input.jump = false;
      if (i % 7) continue;
      const far = 3 * (l.rig.bounds.w + l.rig.bounds.h) + (body.mode === 'ink' ? 60 : 4);
      for (let v = 0; v < anim.verts.length; v += STRIDE) {
        const d = Math.hypot(anim.verts[v]! - body.x, anim.verts[v + 1]! - body.y);
        if (!(d < far)) throw new Error(`${l.name}: vertex ${v / STRIDE} is ${d} away at tick ${i} (${body.mode})`);
      }
    }
  }
}, 60000);

test('bodies keep their area while they walk, jump and land', () => {
  const bad: string[] = [];
  for (const l of all) {
    const { anim, run } = actor(l, FLAT);
    for (let i = 0; i < 40; i++) run(go(0));
    const rest = area(anim);
    let low = 1, high = 1;
    for (let i = 0; i < 300; i++) { run(go(0.8, i === 120, i > 130 && i < 170)); const k = area(anim) / rest; low = Math.min(low, k); high = Math.max(high, k); }
    if (low < 0.75 || high > 1.25) bad.push(`${l.name} ${low.toFixed(2)}..${high.toFixed(2)}`);
  }
  expect(bad).toEqual([]);
});

test('is cheap', () => {
  const cost = all.map((l) => {
    const { body, anim, run } = actor(l, FLAT);
    for (let i = 0; i < 200; i++) run(go(1));
    const best = Math.min(...[0, 1, 2, 3, 4].map(() => { const t = performance.now(); for (let i = 0; i < 100; i++) anim.update(DT, 1); return (performance.now() - t) / 100; }));
    return { name: l.name, best, mode: body.mode };
  });
  expect(cost.filter((c) => c.best > 0.6)).toEqual([]);
});
