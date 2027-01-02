import { describe, expect, it, vi } from 'vitest';
import type { Kit } from '../src/cast';
import { makeFrame } from '../src/core/frame';
import { rng } from '../src/core/rng';
import type { Abilities, Drawing, Rig } from '../src/core/types';
import { Animator } from '../src/creature/animator';
import { heap } from '../src/creature/heap';
import { derivePersonality } from '../src/creature/personality';
import { Crowd } from '../src/crowd';
import { white } from '../src/pages/white';
import { createBody, stepBody } from '../src/sim/body';
import { heed, setBefore, stairOf, steep } from '../src/sim/finale';
import { ACT, profileAt } from '../src/sim/page';
import { livePage, stepThings } from '../src/sim/things';
import { GOLDEN, living } from './golden';

const world = vi.hoisted(() => ({ alive: 0, mute: '' }));
// No graphics card here: somebody is a body that moves, and is counted.
vi.mock('../src/cast', async () => {
  const { deriveAbilities } = await import('../src/creature/abilities');
  return { embody: (_k: unknown, drawing: Drawing, rig: Rig, ppt: number) => {
    const abilities: Abilities = deriveAbilities(rig, drawing), view = { ppt, bytes: 1e5, size: 1, piled: false, plain: false, sharpen(p: number) { view.ppt = p; } };
    world.alive++;
    return { drawing, rig, abilities, voice: {}, view, animator: new Animator(rig, abilities, derivePersonality(rig, abilities, drawing)), dispose: () => { world.alive--; } };
  } };
});
vi.mock('../src/rig/client', () => ({ rigAsync: (d: Drawing) => (d.id === world.mute ? new Promise(() => {}) : Promise.resolve({ rig: living(d.bookId).rig, ms: 0 })) }));

const kit = { ink: { forget: () => {} }, audio: { speak: () => {}, crowd: () => {} } } as unknown as Kit;
const some = (n: number): Drawing[] => Array.from({ length: n }, (_, i) => { const name = GOLDEN[(i * 7) % GOLDEN.length]!; return { ...living(name).drawing, id: `d${i}`, bookId: name, pageId: (['shore', 'pond', 'deep'] as const)[i % 3]! }; });

/** The page, somebody who is led, and everybody else, by the real rules. */
function play(n: number, settled = false, x = 53) {
  const page = livePage(white, settled), t = page.things!, { rig, a } = living('cat'), hero = createBody(rig, a, x, profileAt(page.ground, x)), crowd = new Crowd(kit, page, some(n), settled), f = Object.assign(makeFrame(), { resX: 2360, resY: 1640, dpr: 2, ppt: 36, camX: 62, camY: -8 }), input = { move: 0, jump: false, hold: false };
  const run = async (seconds: number, until = () => false) => {
    let s = 0;
    for (; s < seconds && !until(); s += 1 / 60) {
      t.guests = crowd.size; crowd.step(hero); stepThings(page, [hero, ...crowd.bodies], 1 / 60); stepBody(hero, heed(page, hero, input), page); f.time += 1 / 60; crowd.update(f, 1);
      await Promise.resolve(); await Promise.resolve();
    }
    return s;
  };
  return { page, t, hero, crowd, f, input, run };
}
const lay = (n: number) => some(n).map((d) => living(d.bookId).rig.bounds).map(({ w, h }) => ({ w, h: 0.68 * h }));

describe('the heap', () => {
  it.each([1, 3, 8, 20, 40])('of %i bodies fills the stair', (n) => {
    const high = stairOf(white.giant!, n), z = lay(n), k = steep(white.giant!, high), s = heap(z, high, rng(1), k);
    let all = 0, covered = 0;
    for (let x = -high / k + 0.5; x < 0; x += 0.2) for (let y = 0.1; y < k * x + high; y += 0.2) { all++; if (s.some((q, i) => Math.abs(q.x - x) < 0.42 * q.size * z[i]!.w && y > q.up && y < q.up + 0.85 * q.size * z[i]!.h)) covered++; }
    expect(s).toHaveLength(n);
    expect(covered / all).toBeGreaterThan(n < 8 ? 0.6 : 0.9);
    for (const q of s) { expect(q.size).toBeGreaterThan(0.2); expect(q.up).toBeGreaterThanOrEqual(0); expect(q.up).toBeLessThan(high + 0.1); }
  });
});

describe('everybody', () => {
  it.each([[0, 3], [1, 9], [3, 12], [12, 19], [25, 26], [80, 31]])('%i come in %d seconds', async (n, limit) => {
    const { t, run, crowd } = play(n);
    await run(0.2 + n * 0.06);
    expect(t.there).toBe(0);
    t.act = ACT.COME; t.actT = 0; crowd.come();
    if (n) { await run(1.4); expect(crowd['all'].filter((g) => g.way !== 0)).toHaveLength(0); await run(1); expect(crowd['all'].filter((g) => g.way !== 0)).toHaveLength(1); }
    // In the order they were drawn, and nobody overtakes before the stair.
    const first = crowd['all'].slice(0, 9), order = () => first.filter((g) => g.way === 1).every((g, i, all) => !i || g.i > all[i - 1]!.i && g.wx < all[i - 1]!.wx + 1);
    let ordered = true;
    const s = await run(40, () => { ordered &&= order(); return t.there === n; });
    expect(ordered).toBe(true); expect(t.there).toBe(n); expect(s + 2.4).toBeLessThan(limit);
    await run(2);
    expect(t.act).toBe(ACT.CLIMB); expect(t.stair).toBeCloseTo(stairOf(white.giant!, n), 1);
    crowd.dispose(); expect(world.alive).toBe(0);
  }, 60000);
  it('does not wait for one that never gets a body', async () => {
    world.mute = 'd1';
    const { t, run, crowd } = play(4);
    await run(1); t.act = ACT.COME; t.actT = 0; crowd.come();
    expect(await run(25, () => t.there === 4)).toBeLessThan(14); world.mute = ''; crowd.dispose(); expect(world.alive).toBe(0);
  });
  it('carries whoever walks over them, goes home and lives there', async () => {
    const { page, t, run, crowd, hero, input } = play(25);
    await run(2); t.act = ACT.COME; t.actT = 0; crowd.come();
    await run(35, () => t.act === ACT.CLIMB); await run(1.5);
    input.move = 1; await run(12, () => t.act === ACT.LIFT);
    expect(hero.x).toBeGreaterThan(74); expect(crowd['all'].some((g) => g.trod || g.duck.x > 0)).toBe(true);
    t.act = ACT.COLOUR; t.actT = 0; crowd.spread();
    // All in the picture, on dry ground, turned to the face.
    await run(12);
    for (const g of crowd['all']) { expect(g.wx).toBeGreaterThan(40); expect(g.wx).toBeLessThan(104); expect(g.body.facing).toBe(g.wx < 82 ? 1 : -1); expect(Math.abs(g.body.vx)).toBeLessThan(0.1); }
    t.act = ACT.FREE; crowd.goHome(); await run(5);
    expect(crowd['all'].filter((g) => g.way === 6)).toHaveLength(25);
    for (const g of crowd['all']) { expect(g.wx).toBeGreaterThan(0); expect(g.wx).toBeLessThan(page.width); expect(g.k).toBeGreaterThan(0.6); expect(g.k).toBeLessThan(0.95); }
    expect(crowd['all'].filter((g) => g.dy < -0.7).length).toBeGreaterThan(5);
    crowd.dispose();
  }, 60000);
  it('takes along whoever was led until now', async () => {
    for (const near of [true, false]) {
      const { t, run, crowd, hero } = play(3), c = living('horse'), d = { ...c.drawing, id: 'own', bookId: 'horse' };
      await run(1);
      const who = (await import('../src/cast')).embody(kit, d, c.rig, 40);
      crowd.give(who, createBody(c.rig, c.a, near ? hero.x - 5 : 8, 0)); await run(0.1); expect(t.there).toBe(0);
      t.act = ACT.COME; t.actT = 0; crowd.come(); await run(0.1);
      const g = crowd['all'].find((q) => q.who === who)!;
      if (near) expect(Math.abs(g.wx - hero.x + 5)).toBeLessThan(1.5); else expect(g.way).toBe(0);
      await run(30, () => t.there === 4);
      expect(crowd['all'].every((q) => q.way === 3)).toBe(true);
      crowd.dispose();
    }
  }, 60000);
  it('lies there already when the book was closed on the hand', async () => {
    const { t, run, crowd } = play(25);
    setBefore(t, ACT.FACE); crowd.heaped(); await run(6);
    expect(crowd['all'].every((g) => g.way === 3)).toBe(true); expect(t.there).toBe(25); expect(t.stair).toBeCloseTo(7, 1);
    crowd.dispose();
  }, 60000);
  it('sleeps by night, and is awake again in the morning', async () => {
    const { crowd, run } = play(12, true, 40), asleep = () => crowd['all'].filter((g) => g.who && g.who.animator.mind.sleep > 0.5).length;
    await run(4); expect(asleep()).toBe(0);
    crowd.night = 1; await run(6); expect(asleep()).toBeGreaterThan(0);
    crowd.night = 0; await run(1); expect(asleep()).toBeGreaterThan(0); await run(8); expect(asleep()).toBe(0);
    crowd.dispose();
  }, 60000);
  it('gives one away to be led, and takes one back where it stands', async () => {
    const { crowd, run, f } = play(12, true, 40);
    f.camX = 40; await run(6);
    const g = crowd['all'].find((q) => q.seen)!, x = g.wx, who = crowd.at(x, g.wy - 0.3)!;
    expect(who).toBeTruthy();
    const body = crowd.take(who)!;
    expect(crowd.size).toBe(11); expect(Math.abs(body.x - x)).toBeLessThan(0.01); expect(body.y).toBeCloseTo(profileAt(white.ground, body.x), 0);
    body.x = body.px = 45; body.y = body.py = profileAt(white.ground, 45);
    crowd.give(who, body); expect(crowd.size).toBe(12);
    await run(0.1);
    const back = crowd['all'].find((q) => q.who === who)!;
    expect(back.wx).toBeCloseTo(45, 0); expect(back.wy).toBeCloseTo(profileAt(white.ground, back.wx), 0);
    await run(20);
    for (const q of crowd['all']) for (const v of q.who!.animator.verts) if (!Number.isFinite(v)) throw new Error('lost');
    crowd.dispose(); expect(world.alive).toBe(0);
  }, 60000);
});
