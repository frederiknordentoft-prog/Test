import { describe, expect, test } from 'vitest';
import type { InkId, SimInput } from '../src/core/types';
import { deriveAbilities } from '../src/creature/abilities';
import { Animator } from '../src/creature/animator';
import { FLOOR, Footing } from '../src/creature/footing';
import { derivePersonality } from '../src/creature/personality';
import { STRIDE } from '../src/creature/skeleton';
import { PAGES } from '../src/pages';
import { buildRig } from '../src/rig/build';
import { createBody, stepBody, type Body } from '../src/sim/body';
import { profileAt, VOID, type PageDef } from '../src/sim/page';
import { isVoid } from '../src/sim/terrain';
import { livePage, stepThings } from '../src/sim/things';
import { cost, CHEAP } from './creature-cost';
import { living } from './golden';

const DT = 1 / 60;
type Actor = { body: Body; anim: Animator; page: PageDef; run: (move: number, ticks?: number, jump?: boolean) => void };
function actor(name: string, ink: InkId, place: PageDef['id'], x: number, up = 0): Actor {
  const from = living(name).drawing, d = { ...from, strokes: from.strokes.map((s) => ({ ...s, ink })) }, rig = buildRig(d), a = deriveAbilities(rig, d);
  const page = livePage(PAGES[place]), body = createBody(rig, a, x, profileAt(page.ground, x) - up), anim = new Animator(rig, a, derivePersonality(rig, a, d));
  if (up) body.mode = 'air';
  anim.bind(body, (q) => profileAt(page.ground, q), page);
  const input: SimInput = { move: 0, jump: false, hold: false };
  return { body, anim, page, run: (move, ticks = 1, jump = false) => { for (let i = 0; i < ticks; i++) { input.move = move; input.jump = jump && i === 0; stepThings(page, [body], DT); stepBody(body, input, page); anim.tick(); anim.update(DT, 1); check(anim, body, name); } } };
}
function check(a: Animator, b: Body, who: string): void {
  const { w, h } = a.rig.bounds;
  for (let v = 0; v < a.verts.length; v += 7 * STRIDE) if (!(Math.hypot(a.verts[v]! - b.x, a.verts[v + 1]! - b.y) < 2 * (w + h) + 3)) throw new Error(`${who}: torn apart at ${b.x}, ${b.y} (${b.mode})`);
}
/** How far a point is inside the wood of the trunk, square to its face. */
const FACE = PAGES.trunk.ground.findIndex((v, i, g) => i > 0 && g[i - 1]![1] - v[1] > 10), [LO, HI] = [PAGES.trunk.ground[FACE - 1]!, PAGES.trunk.ground[FACE]!];
const depth = (x: number, y: number): number => { const dx = HI[0] - LO[0], dy = HI[1] - LO[1]; return ((x - LO[0]) * -dy + (y - LO[1]) * dx) / Math.hypot(dx, dy); };

/** Vertices along the middle of a long body, from end to end. */
function middle(a: Animator): number[] {
  const { min, bounds, mesh: { pos } } = a.rig, out: number[] = [], n = pos.length / 2;
  for (let i = 0; i <= 24; i++) {
    const x = min.x + (bounds.w * i) / 24, ys = Array.from({ length: n }, (_, v) => v).filter((v) => Math.abs(pos[2 * v]! - x) < 0.25).map((v) => pos[2 * v + 1]!), y = (Math.min(...ys) + Math.max(...ys)) / 2;
    let best = 0;
    for (let v = 1; v < n; v++) if (Math.hypot(pos[2 * v]! - x, pos[2 * v + 1]! - y) < Math.hypot(pos[2 * best]! - x, pos[2 * best + 1]! - y)) best = v;
    if (ys.length && !out.includes(best)) out.push(best);
  }
  return out;
}
/** Which way round triangle t is, in the world (at 0) or on the sheet (at 2). */
const cross = (v: Float32Array, idx: ArrayLike<number>, t: number, at: number): number => {
  const [a, b, c] = [idx[t]! * STRIDE + at, idx[t + 1]! * STRIDE + at, idx[t + 2]! * STRIDE + at] as const;
  return (v[b]! - v[a]!) * (v[c + 1]! - v[a + 1]!) - (v[c]! - v[a]!) * (v[b + 1]! - v[a + 1]!);
};

describe('on the trunk', () => {
  test.each(['cat', 'stickman', 'spider', 'horse', 'snake-outline'])('%s holds on with its feet and stays out of the wood', (name) => {
    const { body, anim, run } = actor(name, 'amber', 'trunk', 25), { feet } = anim['legs'], off: number[] = [];
    let where = '', deep = 0, lying = 0, most = 0, frames = 0;
    for (let i = 0; i < 900 && !(body.climbing && body.y < HI[1] + 7); i++) {
      run(1);
      if (!body.climbing || body.y > -6) continue;
      frames++; let inside = 0;
      for (let v = 0; v < anim.verts.length; v += STRIDE) { if (anim.verts[v + 1]! < HI[1] + 0.4 || anim.verts[v + 1]! > LO[1]) continue; const d = depth(anim.verts[v]!, anim.verts[v + 1]!); if (d > deep) { deep = d; where = `y ${body.y.toFixed(1)}: ${(anim.verts[v]! - body.x).toFixed(1)}, ${(anim.verts[v + 1]! - body.y).toFixed(1)}`; } if (d > 0.2) inside++; }
      most = Math.max(most, inside / anim.count);
      if (Math.abs(anim.face.angle) > 1.3) lying++;
      // Those that stand on the floor below or on the edge above are somewhere else.
      for (const f of feet) { const x = anim.face.worldX(f.x, f.y + f.sole), y = anim.face.worldY(f.x, f.y + f.sole); if (f.state === 0 && y < LO[1] - 0.5 && y > HI[1] + 0.5) off.push(depth(x, y)); }
    }
    expect(frames, 'climbed').toBeGreaterThan(20);
    expect(lying / frames).toBeGreaterThan(0.9);
    expect(deep, `deepest point in the wood, at ${where}`).toBeLessThan(0.55);
    expect(most, 'share of it in the wood').toBeLessThan(0.05);
    if (feet.length) { expect(off.length).toBeGreaterThan(20); expect(Math.max(...off.map(Math.abs)), 'a standing foot off the face').toBeLessThan(0.2); }
  });
  test.each([['snake', NaN], ['snake', 40], ['snake-outline', NaN], ['caterpillar', NaN]])('%s goes round the corner and up, never through the ground (jumps at tick %s)', (name, jump) => {
    const { body, anim, run } = actor(name, 'amber', 'trunk', 22);
    let deep = 0, where = '', before = anim.verts.slice(), leapt = 0;
    for (let i = 0; i < 900 && body.x < HI[0] + 1; i++) {
      const x = body.x, y = body.y;
      run(1, 1, i === jump);
      for (let v = 0; v < anim.verts.length; v += STRIDE) {
        const vx = anim.verts[v]!, vy = anim.verts[v + 1]!, d = vx < LO[0] ? vy - profileAt(PAGES.trunk.ground, vx) : vy > HI[1] + 0.4 && vx < HI[0] + 8 ? depth(vx, vy) : 0;
        if (body.mode === 'ground' && d > deep) { deep = d; where = `${vx.toFixed(1)}, ${vy.toFixed(1)}, body ${x.toFixed(1)}, ${y.toFixed(1)}`; }
        if (i > 60) leapt = Math.max(leapt, Math.hypot(vx - before[v]!, vy - before[v + 1]!));
      }
      before = anim.verts.slice();
    }
    expect(body.x).toBeGreaterThan(HI[0]);
    expect(deep, `deepest point, at ${where}`).toBeLessThan(0.45);
    expect(leapt, 'furthest any part of it moves in one picture').toBeLessThan(1);
  });
  test.each(['snake', 'snake-outline', 'caterpillar'])('%s stays in one piece at the foot: idle, hopping, jumping, catching and walking away', (name) => {
    const bad: string[] = [];
    for (const x0 of [29.5, 29.7, 29.85, 29.98]) for (const flick of [0, 1, 4, 12, 25]) {
      const { body, anim, run } = actor(name, 'amber', 'trunk', x0), { idx } = anim.rig.mesh, line = middle(anim), V = anim.verts, before = (run(0), V.slice()), { mind } = anim, thinks = mind.step.bind(mind);
      let what = '', wantsToHop = false;
      mind.step = (...a) => { thinks(...a); if (wantsToHop) { mind.leap = true; wantsToHop = false; } };
      const go = (label: string, move: number, ticks: number, jump = false) => {
        what = label;
        for (let i = 0; i < ticks; i++) {
          run(move, 1, jump && i === 0);
          let deep = 0, moved = 0;
          for (let v = 0; v < V.length; v += STRIDE) { if (V[v + 1]! < LO[1]) deep = Math.max(deep, depth(V[v]!, V[v + 1]!)); moved = Math.max(moved, Math.hypot(V[v]! - before[v]!, V[v + 1]! - before[v + 1]!)); }
          before.set(V);
          // While the sheet is turned over it is seen from its edge.
          if (anim.edge > 0) continue;
          let long = 0, turned = 0;
          for (let k = 1; k < line.length; k++) { const a = line[k - 1]! * STRIDE, b = line[k]! * STRIDE; long = Math.max(long, Math.hypot(V[a]! - V[b]!, V[a + 1]! - V[b + 1]!) / Math.hypot(V[a + 2]! - V[b + 2]!, V[a + 3]! - V[b + 3]!)); }
          for (let t = 0; t < idx.length; t += 3) if (cross(V, idx, t, 0) * cross(V, idx, t, 2) * anim.hand < 0) turned++;
          if (long > 1.6 || turned > 0.025 * (idx.length / 3) || deep > 0.6 || moved > 1) bad.push(`${x0} ${flick} ${what} ${i}: stretched ${long.toFixed(2)}, folded ${turned}, ${deep.toFixed(2)} in the wood, moved ${moved.toFixed(2)}`);
        }
      };
      go('idle', 0, 180); wantsToHop = true; go('hop', 0, 60);
      go('jump', 0, 70, true);
      if (flick) go('leap', 0, flick, true);
      go('catch', 1, 45, !flick); go('sink', 0, 20); go('kick', 0, 100, true); go('away', -1, 200);
      expect(body.x).toBeLessThan(22);
      expect(anim.face.on).toBe(false);
    }
    expect(bad.slice(0, 5), `${bad.length} bad pictures`).toEqual([]);
  });
  test.each(['snake', 'snake-outline', 'caterpillar', 'cat'])('%s that jumps on its way up lands on the wall again, and is seen where it is', (name) => {
    for (const from of [4, 8, 12]) for (const held of [0, 1]) for (const slides of [false, true]) {
      const { body, anim, run } = actor(name, 'amber', 'trunk', 25), at = `from ${from}, held ${held}, slides ${slides}`;
      for (let i = 0; i < 1500 && body.up < from; i++) run(1);
      expect(body.climbing, at).toBe(true);
      run(held, 1, true);
      expect(body.climbing, at).toBe(false);
      // Even if it found no hold, the picture has to stay with it.
      if (slides) Object.assign(body, { a: { ...body.a, climbs: false } });
      let far = 0, low = -99, back = false;
      for (let i = 0; i < 240; i++) {
        run(held);
        let y = 0; for (let v = 0; v < anim.count; v++) y += anim.verts[v * STRIDE + 1]! / anim.count;
        far = Math.max(far, Math.abs(y + 0.5 * body.shape.height - body.y)); low = Math.max(low, body.y); back ||= body.climbing;
      }
      expect(far, at).toBeLessThan(0.5 * body.rig.bounds.w + 1);
      if (!slides && held) { expect(back, at).toBe(true); expect(low, at).toBeLessThan(-from + 2); }
    }
  });
  test('it straightens up again on top', () => {
    const { body, anim, run } = actor('cat', 'amber', 'trunk', 25);
    for (let i = 0; i < 1500 && body.x < HI[0] + 5; i++) run(1);
    expect(body.x).toBeGreaterThan(HI[0] + 4.9);
    expect(anim.face.on).toBe(false);
  });
  test.each(['cat', 'horse', 'dragon'])('%s sits on the ground on its way up, not in it', (name) => {
    const { body, anim, run } = actor(name, 'amber', 'trunk', 25);
    let deep = 0, climbed = 0;
    for (let i = 0; i < 500; i++) {
      run(1);
      if (!body.climbing || anim.face.k < 0.98) continue;
      climbed++;
      for (let v = 0; v < anim.count; v++) if (anim.verts[v * STRIDE]! < LO[0]) deep = Math.max(deep, anim.verts[v * STRIDE + 1]! - LO[1]);
    }
    expect(climbed).toBeGreaterThan(200);
    expect(deep).toBeLessThan(0.4);
  });
  test('resin draws threads after a foot that lets go', () => {
    const { body, anim, run } = actor('cat', 'amber', 'trunk', 25);
    let seen = 0;
    for (let i = 0; i < 500; i++) { run(1); if (body.climbing) seen += anim.threadCount; }
    expect(seen).toBeGreaterThan(10);
  });
});

test('what is beside the foot of a wall is no floor to shade or hide a body with', () => {
  const f = new Footing(), { ground } = PAGES.trunk;
  f.read((x) => profileAt(ground, x), 20, 34); f.weigh(true, 1);
  const open = (x: number) => f.floor[2 * Math.round((x - f.span[0]) / f.span[1]) + 1]!;
  expect(open(24)).toBe(1); expect(open(LO[0])).toBe(0); expect(open(HI[0])).toBe(0);
  for (let i = 1; i < FLOOR; i++) expect(Math.abs(f.floor[2 * i + 1]! - f.floor[2 * i - 1]!)).toBeLessThan(0.3);
  expect(f.touch).toBeCloseTo(1); f.weigh(false, 1); expect(f.touch).toBeLessThan(0.01);
});
test('only what is there hides a body: every stone, every crack and every torn thread for itself', () => {
  const f = new Footing(), { holes } = f, stones = [[18.9, 21.3, -0.2], [23.4, 25.5, -0.9], [27.6, 29.6, -0.3], [31.7, 33.9, -1.1], [36.1, 38.8, -0.6]] as const, lit = [1, 1, 1, 1, 1];
  const ground = (x: number) => { const i = stones.findIndex(([a, b]) => x >= a && x <= b); return i >= 0 && lit[i] ? stones[i]![2] : profileAt(PAGES.dark.ground, x); };
  /** As floorAt in glsl.ts has it. */
  const seen = (x: number) => {
    const { floor, span: [x0, dx] } = f, u = Math.min(Math.max((x - x0) / dx, 0), FLOOR - 1.001), i = Math.floor(u);
    let l = x0 + i * dx, r = l + dx, a = floor[2 * i]!, b = floor[2 * i + 2]!;
    for (let k = 0; k < f.count; k++) { const [h0, h1, y0, y1] = holes.slice(4 * k, 4 * k + 4) as unknown as [number, number, number, number]; if (x > h0 && x < h1) return 1e3; if (h1 <= x && h1 > l) { l = h1; a = y1; } if (h0 >= x && h0 < r) { r = h0; b = y0; } }
    return a + (b - a) * Math.min(Math.max((x - l) / Math.max(r - l, 1e-4), 0), 1);
  };
  const check = (g: (x: number) => number, from: number, to: number) => {
    f.read(g, from, to); f.weigh(true, 1);
    // Right at an edge half a pixel does not matter, and at a step between two samples the picture may be a slope.
    for (let x = from; x < to; x += 0.037) { const y = g(x); if (isVoid(y) === isVoid(g(x - 0.01)) && isVoid(y) === isVoid(g(x + 0.01))) expect(isVoid(y) ? 1e3 : y, `at ${x}, from ${from} to ${to}`).toSatisfy((v: number) => isVoid(v) === isVoid(seen(x)) && (isVoid(v) || Math.abs(v - seen(x)) < 0.25)); }
  };
  for (const [from, to] of [[8, 46], [10, 45], [14, 27], [22, 36], [19.5, 20.5], [21.5, 23]] as const) for (const out of [-1, 0, 2, 3]) { lit.fill(1); if (out >= 0) lit[out] = 0; check(ground, from, to); }
  lit.fill(1); f.read(ground, 10, 45); f.weigh(true, 1);
  expect(f.count).toBe(6);
  // Stones of different heights are no walls to each other.
  for (let i = 1; i < FLOOR; i++) expect(f.floor[2 * i + 1]).toBe(1);
  check((x) => profileAt(PAGES.hand.ground, x), 86, 100); check((x) => (x > 20 && x < 21.2 || x > 30 && x < 30.8 ? VOID : profileAt(PAGES.thread.ground, x)), 10, 40);
});
test('a branch carries the feet, not the ground far below it', () => {
  const l = PAGES.trunk.ledges[0]!, { body, anim, run } = actor('bird', 'ink', 'trunk', (l.x0 + l.x1) / 2, -l.y + 1);
  run(0, 90);
  expect(body.ledge).toBe(0);
  for (const f of anim['legs'].feet) { expect(f.state).toBe(0); expect(Math.abs(f.y + f.sole - l.y)).toBeLessThan(0.3); }
});
test('in the pond everybody stays whole, whatever they are made of', () => {
  for (const name of ['cat', 'stickman', 'snake', 'ball', 'blob', 'bird', 'spider', 'dot']) for (const ink of ['feather', 'ink', 'graphite'] as const) {
    const { run } = actor(name, ink, 'pond', 31, 3);
    run(1, 120); run(0, 60); run(-1, 60, true); run(1, 400);
  }
});
test('an elephant holds its trunk clear of the bank', () => {
  const { body, anim, run } = actor('elephant', 'graphite', 'pond', 19), bones = new Set(anim['soft'].arms.filter((q) => q.trunk).flatMap((q) => q.parts.map((p) => p.bone))), { boneIdx, boneW } = anim.rig.mesh;
  let deep = 0;
  expect(bones.size).toBeGreaterThan(0);
  while (body.x < 45) { run(1); if (body.x > 30) for (let v = 0; v < anim.count; v++) if (bones.has(boneIdx[4 * v]!) && boneW[4 * v]! > 0.7) deep = Math.max(deep, anim.verts[v * STRIDE + 1]! - profileAt(PAGES.pond.ground, anim.verts[v * STRIDE]!)); }
  expect(deep).toBeLessThan(0.9);
});
test('paddling feet take turns', () => {
  const { body, anim, run } = actor('cat', 'feather', 'pond', 27, 3), { feet } = anim['legs'];
  run(1, 40);
  let swims = 0, apart = 0;
  for (let i = 0; i < 90; i++) { run(1); if (body.mode !== 'swim') continue; swims++; if (Math.abs((feet[0]!.bx - feet[0]!.hip.x) - (feet[1]!.bx - feet[1]!.hip.x)) > 0.25 * feet[0]!.len) apart++; }
  expect(swims).toBeGreaterThan(40);
  expect(apart / swims).toBeGreaterThan(0.3);
});
test('feet go down with the trunk that gives way under them', () => {
  const { body, anim, page, run } = actor('giant', 'graphite', 'lever', 18), { feet } = anim['legs'];
  for (let i = 0; i < 400 && body.x < 24; i++) run(1);
  run(0, 150);
  expect(page.things!.tilt).toBeGreaterThan(0.95);
  for (const f of feet) if (f.state === 0) expect(Math.abs(f.y + f.sole - profileAt(page.ground, f.x))).toBeLessThan(0.3);
});
test('nothing moves in the moment the eye opens', () => {
  const { anim, page, run } = actor('horse', 'ink', 'sleeper', 25);
  run(0, 60); page.things!.awake = 0; run(0, 3);
  expect(page.things!.awake).toBeGreaterThanOrEqual(0);
  expect(anim.mind.lid).toBe(0);
  const before = anim.verts.slice(); run(0, 12);
  let moved = 0;
  for (let v = 0; v < before.length; v += STRIDE) moved = Math.max(moved, Math.hypot(before[v]! - anim.verts[v]!, before[v + 1]! - anim.verts[v + 1]!));
  expect(moved).toBeLessThan(0.12);
});
test('the same drawing does the same thing', () => {
  const once = () => { const q = actor('cat', 'amber', 'trunk', 25); q.run(1, 420); return q.anim.verts.slice(); };
  expect(once()).toEqual(once());
});
test('climbing and swimming are cheap', () => {
  for (const q of [actor('spider', 'amber', 'trunk', 25), actor('snake-outline', 'amber', 'trunk', 25), actor('cat', 'feather', 'pond', 27, 3)]) {
    q.run(1, 240);
    expect(cost(() => q.anim.update(DT, 1))).toBeLessThan(CHEAP);
  }
});
