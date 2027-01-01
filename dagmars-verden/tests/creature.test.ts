import { describe, expect, test } from 'vitest';
import { rng } from '../src/core/rng';
import type { SimInput } from '../src/core/types';
import { Animator } from '../src/creature/animator';
import { derivePersonality } from '../src/creature/personality';
import { DROPS, Liquid } from '../src/creature/liquid';
import { STRIDE } from '../src/creature/skeleton';
import { PAGES } from '../src/pages';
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
    // A drawn wave lies flat on the ground and only shows its whole height in the air.
    if (low < 0.75 || high > (l.rig.locomotion === 'slither' ? 1.5 : 1.25)) bad.push(`${l.name} ${low.toFixed(2)}..${high.toFixed(2)}`);
  }
  expect(bad).toEqual([]);
});

test('a snake lies on the ground it is on', () => {
  for (const name of ['snake', 'snake-outline', 'line']) {
    const { anim, body, run } = actor(living(name), FLAT);
    for (let i = 0; i < 120; i++) run(go(0));
    const low = new Map<number, number>();
    for (let v = 0; v < anim.verts.length; v += STRIDE) { const k = Math.floor(2 * anim.verts[v]!); low.set(k, Math.max(low.get(k) ?? -99, anim.verts[v + 1]! - body.y)); }
    // One end is raised as a head and a drawn wave may still be seen, but most of it touches down.
    const gaps = [...low.values()].map((y) => -y);
    expect(gaps.filter((g) => g < 0.2).length / gaps.length, name).toBeGreaterThan(0.55);
    expect(Math.max(...gaps), name).toBeLessThan(2.1);
    expect(Math.min(...gaps), name).toBeGreaterThan(-0.2);
  }
});

test('two legs pass each other, however far apart they were drawn', () => {
  for (const name of ['stickman', 'person-hair', 'bird']) {
    const { anim, body, run } = actor(living(name), FLAT), [a, b] = anim['legs'].feet;
    let ahead = 0;
    const from = 60, to = 300;
    for (let i = 0; i < to; i++) { run(go(1)); if (i >= from && (a!.x - b!.x) * body.facing > 0) ahead++; }
    expect(ahead / (to - from), name).toBeGreaterThan(0.15);
    expect(ahead / (to - from), name).toBeLessThan(0.85);
  }
});

const far = (p: ArrayLike<number>, q: ArrayLike<number>): number => { let m = 0; for (let i = 0; i < p.length; i++) m = Math.max(m, Math.abs(p[i]! - q[i]!)); return m; };

test('dissolving is a function of its value: the drops end where they were drawn', () => {
  for (const name of ['cat', 'snake-outline', 'ball']) {
    const l = living(name), { anim, body } = actor(l, FLAT), ink = new Liquid(l.drawing, l.rig), sheet = { x: body.x - 9, y: -7 };
    anim.update(DT, 1);
    const still = (d: number): Float32Array => { anim.dissolve = d; anim.update(1e-6, 1); ink.flee(d, anim.verts, 1, sheet); return ink.drops.slice(); };
    const half = still(0.5);
    expect(anim.running, name).toBe(true);
    const end = still(0.94);
    expect(far(half, still(0.5)), name).toBeLessThan(0.01);
    const [x0, x1, y0, y1] = [0, 1].flatMap((k) => { const v = l.drawing.strokes.flatMap((q) => q.pts.map((p) => (k ? p.y : p.x))); return [Math.min(...v) - 0.5, Math.max(...v) + 0.5]; }) as [number, number, number, number], spots = Array.from({ length: DROPS }, (_, i) => [end[4 * i]! - sheet.x + 8, end[4 * i + 1]! - sheet.y + 6, end[4 * i + 2]!] as const).filter((q) => q[2] > 0);
    expect(spots.length, name).toBeGreaterThan(12);
    expect(spots.every(([x, y]) => x > x0 && x < x1 && y > y0 && y < y1), name).toBe(true);
    still(0);
    expect(anim.running, name).toBe(false);
  }
});

test('a fall runs out of the hole, over its edge, and stands up where the body is', () => {
  const ground = (x: number): number => (x > 10 && x < 13 ? VOID : 0);
  for (const name of ['cat', 'snake-outline', 'ball', 'elephant']) {
    const l = living(name), { anim, run } = actor(l, FLAT), ink = new Liquid(l.drawing, l.rig);
    run(go(0));
    const home = anim.verts.slice(), hole = home.slice();
    for (let v = 0; v < home.length; v += STRIDE) { home[v] = home[v]! - 86; hole[v] = home[v]! + 7.5; hole[v + 1] = home[v + 1]! + 4; }
    let before = new Float32Array(0), jump = 0;
    for (let i = 0; i <= 90; i++) {
      const t = i / 90;
      ink.fall(t, t < 0.2 ? hole : home, 1, { x: 11.5, y: 4 }, { x: 4, y: 0 }, ground);
      if (i) jump = Math.max(jump, far(before, ink.drops.subarray(0, 4 * (DROPS - 8))));
      before = ink.drops.slice(0, 4 * (DROPS - 8));
      expect(ink.drops.every(Number.isFinite), name).toBe(true);
    }
    expect(jump, name).toBeLessThan(2.5);
    expect(ink.wet, name).toBe(1);
    for (let i = 0; i < DROPS; i++) if (ink.stain[4 * i + 2]! > 0) expect(ink.stain[4 * i]!, name).toBeLessThanOrEqual(10.01);
    for (let i = 0; i < 140; i++) ink.rest(DT);
    expect(ink.wet, name).toBe(0);
  }
});

test('over stones its trail has no thread out into the air', () => {
  const stones = PAGES.dark.shades!, ground = (x: number): number => (x < 16.5 ? 0 : stones.find((s) => x > s.x0 && x < s.x1)?.y ?? VOID);
  const l = living('bird'), { anim, run } = actor(l, FLAT), ink = new Liquid(l.drawing, l.rig);
  run(go(0));
  let threads = 0;
  for (const s of stones) {
    const x = s.x0 - 0.2;
    ink.fall(0, anim.verts, 1, { x, y: 4 }, { x: 6, y: 0 }, ground);
    for (let i = 0; i < DROPS - 1; i++) {
      const o = 4 * i; if (!(ink.stain[o + 2]! > 0 && ink.stain[o + 3]! > 0)) continue;
      threads++;
      expect(ink.stain[o + 6]!, `from ${x}, drop ${i}`).toBeGreaterThan(0);
      if (i < 16) for (let k = 0; k <= 8; k++) expect(ground(ink.stain[o]! + (ink.stain[o + 4]! - ink.stain[o]!) * k / 8), `from ${x}, drop ${i}`).toBeLessThan(VOID / 2);
    }
    ink.rest(9);
  }
  expect(threads).toBeGreaterThan(10);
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
