import { describe, expect, test } from 'vitest';
import type { InkId, SimInput } from '../src/core/types';
import { deriveAbilities } from '../src/creature/abilities';
import { Animator } from '../src/creature/animator';
import { derivePersonality } from '../src/creature/personality';
import { STRIDE } from '../src/creature/skeleton';
import { PAGES } from '../src/pages';
import { buildRig } from '../src/rig/build';
import { createBody, stepBody, type Body } from '../src/sim/body';
import { profileAt, type PageDef } from '../src/sim/page';
import { livePage, stepThings } from '../src/sim/things';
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
  test('it straightens up again on top', () => {
    const { body, anim, run } = actor('cat', 'amber', 'trunk', 25);
    for (let i = 0; i < 1500 && body.x < HI[0] + 5; i++) run(1);
    expect(body.x).toBeGreaterThan(HI[0] + 4.9);
    expect(anim.face.on).toBe(false);
  });
  test('resin draws threads after a foot that lets go', () => {
    const { body, anim, run } = actor('cat', 'amber', 'trunk', 25);
    let seen = 0;
    for (let i = 0; i < 500; i++) { run(1); if (body.climbing) seen += anim.threadCount; }
    expect(seen).toBeGreaterThan(10);
  });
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
    const best = Math.min(...[0, 1, 2, 3, 4].map(() => { const t = performance.now(); for (let i = 0; i < 100; i++) q.anim.update(DT, 1); return (performance.now() - t) / 100; }));
    expect(best).toBeLessThan(0.6);
  }
});
