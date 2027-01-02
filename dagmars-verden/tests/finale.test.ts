import { describe, expect, test } from 'vitest';
import { rng } from '../src/core/rng';
import type { SimInput } from '../src/core/types';
import { PAGES } from '../src/pages';
import { createBody, stepBody } from '../src/sim/body';
import { stairFoot, stairOf } from '../src/sim/finale';
import { ACT, profileAt } from '../src/sim/page';
import { PageRun } from '../src/sim/run';
import { ARCHETYPES, archetype } from './archetypes';
import { GOLDEN, living, type InkUse } from './golden';
import { host } from './host';
import { playHuman } from './human';

const INKS: InkUse[] = ['ink', 'feather', 'graphite', 'amber', 'glow'], { white } = PAGES, giant = white.giant!;
const go = (move = 1, jump = false, hold = false): SimInput => ({ move, jump, hold });
const enter = (c: { rig: ConstructorParameters<typeof PageRun>[1]; a: ConstructorParameters<typeof PageRun>[2] }, restored = false) => { const run = new PageRun(white, c.rig, c.a, { restored }); return { run, t: run.page.things!, g: run.page.ground }; };
/** Somewhere on the free page. */
const put = (run: PageRun, x: number) => { const b = createBody(run.body.rig, run.body.a, x, profileAt(run.page.ground, x)); run.take(b); return b; };

describe('the finale', () => {
  // Nobody goes up a stair of nothing: with no guests the hand comes all the way down.
  test.each([0, 3, 25])('whoever just walks on stands before the face, with %i guests', (guests) => {
    for (const ink of INKS) for (const n of GOLDEN) {
      const { run, t, g } = enter(living(n, ink)), at: number[] = [];
      for (let i = 0; i < 60 * 70 && t.act < ACT.FACE; i++) {
        const was = t.act;
        run.step(go()); host(run, guests);
        const { body: b } = run, who = `${n} in ${ink}, ${guests} guests, act ${t.act}, x ${b.x}`;
        if (t.act !== was) at[t.act] = i / 60;
        expect(Math.abs(b.y - b.py), who).toBeLessThan(0.55);
        expect(b.x, who).toBeLessThan(giant.knee - 2);
        if (t.act === ACT.CLIMB && b.mode === 'ground') expect(b.ground - profileAt(g, b.x), who).toBeLessThan(0.02);
      }
      const { body: b } = run, who = `${n} in ${ink}, ${guests} guests`;
      expect(t.act, who).toBe(ACT.FACE);
      expect(t.palm.y, who).toBe(-giant.hand.up); expect(b.y, who).toBeCloseTo(t.palm.y, 1);
      // Whoever is long stands back from the face.
      expect(Math.abs(b.x - t.palm.x), who).toBeLessThan(2);
      expect(b.x + b.shape.noseX, who).toBeLessThan(giant.face.x - giant.face.w / 2);
      expect(at[ACT.FACE], who).toBeLessThan(50);
      // The beat of silence, and the way up: neither hurried nor something to wait for.
      expect(at[ACT.COME]! - at[ACT.SEEN]!, who).toBeCloseTo(5, 1);
      expect(at[ACT.FACE]! - at[ACT.LIFT]!, who).toBeGreaterThan(3.5); expect(at[ACT.FACE]! - at[ACT.LIFT]!, who).toBeLessThan(5.5);
    }
  }, 200000);

  test('few make a low stair, and twenty the whole of it', () => {
    const high = [0, 1, 3, 10, 20, 80].map((n) => stairOf(giant, n));
    expect(high[0]).toBe(0); expect(high[1]).toBeGreaterThan(0.8); expect(high[3]).toBeGreaterThan(3.5); expect(high[4]).toBe(giant.stair.top); expect(high[5]).toBe(giant.stair.top);
    for (let i = 1; i < high.length; i++) { expect(high[i]).toBeGreaterThanOrEqual(high[i - 1]!); expect(stairFoot(giant, high[i]!)).toBeLessThanOrEqual(stairFoot(giant, high[i - 1]!)); }
    expect(stairFoot(giant, giant.stair.top)).toBe(giant.stair.x0);
  });

  test('somebody who never takes a place does not hold it up', () => {
    const { run, t } = enter(archetype('small'));
    for (let i = 0; i < 60 * 75 && t.act < ACT.FACE; i++) { run.step(go()); t.guests = 30; t.there = Math.min(4, t.there + (i % 30 === 0 ? 1 : 0)); }
    expect(t.act).toBe(ACT.FACE);
  });

  test('a child with a finger gets there', () => {
    for (const n of GOLDEN) { const c = living(n), r = playHuman(white, c.rig, c.a, 3, 75, 9); expect(r.run.page.things!.act, n).toBe(ACT.FREE); expect(r.attempts, n).toBe(0); }
  }, 60000);

  test('nobody gets past Viskeren before it has a face, and nobody falls off its hand', () => {
    for (const ink of ['ink', 'feather'] as const) for (const n of ARCHETYPES) for (const guests of [0, 2, 30]) {
      const { run, t } = enter(archetype(n, ink)), r = rng(n.length + guests), i = go();
      let up = false;
      for (let k = 0; k < 60 * 80 && t.act < ACT.COLOUR; k++) {
        // As high and as far as it can, again and again.
        if (k % 40 === 0) { i.move = r() < 0.85 ? 1 : -1; i.hold = r() < 0.8; }
        i.jump = r() < 0.12;
        run.step(i); host(run, guests);
        expect(run.body.x, `${n} in ${ink}`).toBeLessThan(giant.knee - 2);
        up ||= t.act > ACT.LIFT;
        if (up) expect(Math.abs(run.body.y - t.palm.y), `${n} in ${ink}`).toBeLessThan(0.7);
      }
      expect(up, `${n} in ${ink}, ${guests} guests`).toBe(true);
    }
  }, 60000);

  test('the steps never rise through whoever stands there', () => {
    for (const n of ARCHETYPES) {
      const { run, t, g } = enter(archetype(n));
      for (let k = 0; k < 60 * 12 && t.act < ACT.COME; k++) run.step(go());
      const b = put(run, 68);
      for (let k = 0; k < 60 * 12; k++) {
        run.step(go(0)); host(run, 20);
        if (b.mode === 'ground') expect(b.ground - profileAt(g, b.x), n).toBeLessThan(0.02);
        expect(Math.abs(b.y - b.py), n).toBeLessThan(0.3);
      }
      expect(b.y, n).toBeLessThan(0.1);
    }
  });

  test('the page is whole once the stage says so, and then it is never solved again', () => {
    const { run, t } = enter(archetype('small')), tags: string[] = [];
    let first = Infinity;
    for (let k = 0; k < 60 * 120 && !run.exited; k++) { run.step(go()); host(run, 5); if (run.solution) { tags.push(run.solution); run.solution = null; first = t.act; } }
    expect(tags).toEqual(['together']); expect(first).toBe(ACT.COLOUR);
    expect([run.exited, run.attempts, run.hint, t.stair, t.lift]).toEqual([true, 0, 'none', 0, 0]);
  });

  test('the same hand on the glass, the same story, to the last bit', () => {
    const path = () => { const { run, t } = enter(living('bird')), r = rng(5), out: number[] = [], i = go(); for (let k = 0; k < 60 * 60; k++) { if (k % 30 === 0) { i.move = r() < 0.8 ? 1 : -1; i.hold = r() < 0.5; } i.jump = r() < 0.05; run.step(i); host(run, 7); out.push(run.body.x, run.body.y, t.stair, t.lift, t.act); } return out; };
    expect(path()).toEqual(path());
  });
});

describe('the free page', () => {
  test('everybody in every ink gets from end to end, both ways', () => {
    const all = [...INKS.flatMap((ink) => GOLDEN.map((n) => [`${n} in ${ink}`, living(n, ink)] as const)), ...ARCHETYPES.flatMap((n) => (['ink', 'feather'] as const).map((ink) => [`${n} in ${ink}`, archetype(n, ink)] as const))];
    for (const [who, c] of all) for (const move of [1, -1]) {
      const { run } = enter(c, true);
      if (move < 0) put(run, 168);
      for (let k = 0; k < 60 * 75 && !(move > 0 ? run.exited : run.body.x < 1.2); k++) { run.step(go(move)); expect(run.body.mode, who).not.toBe('ink'); }
      expect(move > 0 ? run.exited : run.body.x < 1.2, `${who}, towards ${move}, at ${run.body.x}`).toBe(true);
    }
  }, 120000);

  test('whoever stands on the palm is lifted, held there and set down, and only walking on brings it back', () => {
    for (const n of ARCHETYPES) {
      const { run, t } = enter(archetype(n), true), b = put(run, 77);
      let top = 0, still = 0;
      for (let k = 0; k < 60 * 40; k++) { run.step(go(0)); top = Math.min(top, b.y); still = t.lift === 0 ? still + 1 : 0; expect(Math.abs(b.y - b.py), n).toBeLessThan(0.15); }
      expect(top, n).toBeCloseTo(-giant.hand.up, 1); expect(b.y, n).toBeCloseTo(0, 1); expect(still, n).toBeGreaterThan(60 * 15);
      for (let k = 0; k < 60 * 6 && b.x < 86; k++) run.step(go());
      expect(b.x, n).toBeGreaterThan(85);
    }
  });
  test('whoever wants to get on is set down at once, and wings may leave from up there', () => {
    const walker = enter(archetype('small'), true), b = put(walker.run, 77);
    for (let k = 0; k < 60 * 7; k++) walker.run.step(go(0));
    expect(b.y).toBeLessThan(0.9 * -giant.hand.up);
    for (let k = 0; k < 60 * 9; k++) { walker.run.step(go()); if (walker.t.lift > 0.1) expect(Math.abs(b.x - walker.t.palm.x)).toBeLessThan(3); }
    expect(b.x).toBeGreaterThan(82);
    const flyer = enter(living('bird'), true), w = put(flyer.run, 77);
    for (let k = 0; k < 60 * 7; k++) flyer.run.step(go(0));
    for (let k = 0; k < 60 * 20 && !(k > 20 && w.mode === 'ground'); k++) flyer.run.step(go(1, k === 5, true));
    // Well past Viskeren's knees.
    expect(w.x).toBeGreaterThan(giant.x + 3);
  });
  test('the crest sends wings up on the wind, but not while everything is white', () => {
    const high = (restored: boolean) => { const { run } = enter(living('bird', 'feather wings'), restored), b = put(run, 35); let top = 0; for (let k = 0; k < 60 * 6; k++) { run.step(go(b.x < 42 ? 1 : 0, k === 2, true)); top = Math.min(top, b.y); } return -top; };
    expect(high(true)).toBeGreaterThan(high(false) + 3);
  });
  test('amber feet go up the trunk and out on the branch; to everybody else it is not there', () => {
    const tree = white.tree!;
    for (const n of GOLDEN) {
      const c = living(n, 'amber'), { run, g } = enter(c, true), b = put(run, 132);
      let top = 0;
      for (let k = 0; k < 60 * 25 && b.x < 152; k++) { run.step(go()); if (b.mode === 'ground') top = Math.min(top, b.y); }
      expect(b.x, n).toBeGreaterThan(151);
      if (c.a.climbs) expect(top, n).toBeCloseTo(tree.top, 0); else expect(top, n).toBeGreaterThan(-4);
      expect(g, n).toEqual(white.ground);
    }
  });
  test('low stones and the arch carry whoever comes down on them', () => {
    for (const n of ['small', 'long legs', 'bird', 'blob']) for (const l of white.ledges) { const { run } = enter(archetype(n), true), b = put(run, (l.x0 + l.x1) / 2); b.mode = 'air'; b.y = l.y - 2; for (let k = 0; k < 90; k++) run.step(go(0)); expect(b.y, n).toBeCloseTo(l.y, 1); }
  });
  test('somebody new wakes beside whoever is led, wherever that is', () => {
    for (const x of [8, 30, 50, 77, 90, 131, 165]) { const { run } = enter(archetype('small'), true), c = archetype('giant'); put(run, x); run.replace(c.rig, c.a); expect(Math.abs(run.body.x - x), `${x}`).toBeLessThan(6); expect(run.body.x).toBeGreaterThan(0); }
    // Not into the tarn.
    const { run } = enter(archetype('small'), true), b = put(run, 110); for (let k = 0; k < 60; k++) run.step(go(0)); expect(b.wet).toBeGreaterThan(0);
    run.replace(b.rig, b.a); expect([101, 131].some((x) => Math.abs(run.body.x - x) < 5)).toBe(true);
  });
  test('others who live here walk about while the hand goes up, and are never under the ground', () => {
    const { run, t, g } = enter(archetype('small'), true), r = rng(4), b = put(run, 77), others = ARCHETYPES.map((n, i) => { const c = archetype(n); return { b: createBody(c.rig, c.a, 66 + 2 * i, 0), i: go() }; });
    run.others = others.map((o) => o.b);
    for (let k = 0; k < 60 * 60; k++) {
      for (const o of others) { if (k % 50 === 0) o.i.move = r() < 0.4 ? 0 : o.b.x > 92 ? -1 : o.b.x < 62 ? 1 : r() * 2 - 1; o.i.jump = r() < 0.01; stepBody(o.b, o.i, run.page); }
      run.step(go(k % 900 > 600 ? Math.sign(77 - b.x) * Math.min(1, Math.abs(77 - b.x)) : 0));
      for (const o of others) if (o.b.mode === 'ground') expect(o.b.ground - profileAt(g, o.b.x)).toBeLessThan(0.05); else expect(o.b.y, `lift ${t.lift}`).toBeLessThan(2);
    }
  });
});
