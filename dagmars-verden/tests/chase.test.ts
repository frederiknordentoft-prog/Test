import { describe, expect, test } from 'vitest';
import { rng } from '../src/core/rng';
import type { Drawing, Rig, SimInput, Stroke } from '../src/core/types';
import { deriveAbilities } from '../src/creature/abilities';
import { PAGES } from '../src/pages';
import { buildRig } from '../src/rig/build';
import { giveBack, lookingAs, nextLoss, withoutLimb } from '../src/rig/lose';
import type { Body } from '../src/sim/body';
import { PageRun } from '../src/sim/run';
import { profileAt } from '../src/sim/page';
import { stepThings } from '../src/sim/things';
import { CAST } from './cast';
import { chased, masher, without } from './chase-run';
import { cost } from './cpu';
import { GOLDEN, living } from './golden';

const { chase, checkpoints } = PAGES.hand, C = chase!;
const go = (move: number): SimInput => ({ move, jump: false, hold: true });
const back = (r: Rig) => (r.facing > 0 ? -1 : 1);
const size = (d: Drawing) => d.strokes.reduce((n, s) => n + s.pts.length, 0);

describe('a drawing without a limb', () => {
  const left = (d: Drawing, e: { x: number; y: number; r: number }) => d.strokes.reduce((n, s) => n + s.pts.filter((p) => Math.hypot(p.x - e.x, p.y - e.y) < 0.8 * e.r).length, 0);
  const well = (r: Rig) => r.bounds.w > 0 && r.area > 0 && r.mesh.pos.every(Number.isFinite) && r.contacts.every(Number.isFinite) && r.contacts.length > 0;
  test('every limb of everybody, one at a time', () => {
    for (const name of GOLDEN) {
      const { drawing, rig } = living(name);
      rig.limbs.forEach((l, i) => {
        const less = withoutLimb(drawing, rig, i), r = buildRig(less), who = `${name} without ${l.kind} ${i}`;
        expect(well(r), who).toBe(true);
        // A wing folded on the flank lies on the body: without it the body is as big as before.
        if (l.confidence > 0.4 || l.kind !== 'wing') { expect(size(less), who).toBeLessThan(size(drawing)); expect(r.area, who).toBeLessThan(rig.area); }
        else expect(r.area, who).toBeLessThanOrEqual(rig.area + 1e-6);
        // Only that one is gone: no line is new, and every line that lies clear of it is the same object.
        for (const s of less.strokes) expect(drawing.strokes.some((o) => o === s || s.pts.every((p) => o.pts.includes(p))), who).toBe(true);
      });
    }
  }, 300000);
  test('one after the other until only the face is left, and it always gets along', () => {
    for (const name of GOLDEN) {
      let { drawing: d, rig: r } = living(name), n = 0;
      const first = r.area, { eyes } = r;
      for (let limb = nextLoss(r, back(r)); limb >= 0; limb = nextLoss(r, back(r))) {
        const was = r.area;
        expect(r.limbs[limb]!.kind, name).not.toBe('head');
        d = withoutLimb(d, r, limb); r = lookingAs(buildRig(d), r); n++;
        expect(well(r), name).toBe(true);
        // It never looks at you with nothing: not a dot of an eye is missing.
        for (const e of eyes) expect(left(d, e), `${name}, ${n} gone`).toBe(left(living(name).drawing, e));
        expect(r.area, `${name}, ${n} gone`).toBeLessThanOrEqual(was + 1e-6);
        expect(n, name).toBeLessThan(13);
        const a = deriveAbilities(r, d);
        for (const v of Object.values(a)) if (typeof v === 'number') expect(Number.isFinite(v), name).toBe(true);
        expect(a.walkSpeed, name).toBeGreaterThan(1);
      }
      if (n) expect(r.area, name).toBeLessThan(first);
      // Nor is a head left on its own.
      if (['cat', 'bird', 'dragon', 'giraffe', 'horse', 'giant', 'stickman'].includes(name)) expect(r.area, name).toBeGreaterThan(0.5 * first);
      expect(d.strokes.some((s) => s.pts.length > 0), name).toBe(true);
    }
  }, 300000);
  test('a cat loses what one sees it lose', () => {
    const count = (r: Rig, kind: string) => r.limbs.filter((l) => l.kind === kind).length, kinds: string[] = [];
    let { drawing: d, rig: r } = living('cat');
    for (let limb = nextLoss(r, back(r)); limb >= 0; limb = nextLoss(r, back(r))) {
      const { kind } = r.limbs[limb]!, had = count(r, kind);
      kinds.push(kind);
      d = withoutLimb(d, r, limb); r = buildRig(d);
      expect(count(r, kind)).toBe(had - 1);
      if (kinds.length === 2) expect([count(r, 'leg'), r.locomotion, r.contacts.length]).toEqual([3, 'legs', 3]);
    }
    expect(kinds).toEqual(['tail', 'leg', 'leg', 'leg', 'leg']);
    expect(r.locomotion).not.toBe('legs');
    expect([count(r, 'head'), r.eyes.length]).toEqual([1, 2]);
  });
  test('the hand from the other side begins at the other end, and never takes the head', () => {
    const { rig } = living('cat'), a = rig.limbs[nextLoss(rig, -1)]!, b = rig.limbs[nextLoss(rig, 1)]!;
    expect([a.kind, b.kind]).toEqual(['tail', 'leg']);
    expect(b.root.x).toBeGreaterThan(rig.torso.x);
  });
  test('somebody drawn on gets back what the hand took, but for what was drawn anew or rubbed out', () => {
    const { drawing, rig } = living('cat'), { strokes: whole } = drawing, left = withoutLimb(drawing, rig, nextLoss(rig, back(rig))).strokes;
    const line = (pts: [number, number][]): Stroke => ({ ...whole[0]!, pts: pts.map(([x, y]) => ({ x, y, p: 0.5, t: 0 })) }), gone = whole.filter((s) => !left.includes(s));
    expect(gone.length).toBeGreaterThan(0);
    const hat = line([[8, 0.2], [9, 0.2]]), more = giveBack([...left, hat], left, whole);
    expect(more).toContain(hat);
    for (const s of whole) expect(more).toContain(s);
    expect(more.length).toBe(whole.length + 1);
    // Another tail where the tail was; the paper begun anew.
    const tail = gone.map((s) => ({ ...s, pts: s.pts.map((p) => ({ ...p, x: p.x + 0.3 })) })), anew = [...left, ...tail];
    expect(giveBack(anew, left, whole)).toBe(anew);
    const other = [hat];
    expect(giveBack(other, left, whole)).toBe(other);
  });
  test('is ready before the next step', () => {
    const ms: number[] = [];
    for (const name of GOLDEN) {
      const { drawing, rig } = living(name), limb = nextLoss(rig, back(rig));
      if (limb < 0) continue;
      ms.push(cost(() => buildRig(withoutLimb(drawing, rig, limb)), 2));
    }
    ms.sort((a, b) => a - b);
    console.log(`cut and rigged again: median ${ms[ms.length >> 1]!.toFixed(0)} ms, worst ${ms[ms.length - 1]!.toFixed(0)} ms`);
    expect(ms[ms.length >> 1]).toBeLessThan(250);
  });
});

describe('the hand', () => {
  const start = (name = 'cat', restored = false) => { const l = living(name); return new PageRun(PAGES.hand, l.rig, l.a, { restored }); };
  const run = (r: PageRun, move: number, until: () => boolean, most = 60 * 60) => { let n = 0; while (n++ < most && !until()) r.step(go(move)); return n; };
  const had = (b: Body, kind: string) => Array.from({ length: b.eventCount }, (_, i) => b.events[i]!).find((e) => e.kind === kind);

  test('waits at the edge until somebody is well on the way', () => {
    const r = start(), t = r.page.things!;
    run(r, 0, () => false, 600);
    expect([t.handX, t.after]).toEqual([C.from, 0]);
    run(r, 1, () => t.after === 1);
    expect(r.body.x).toBeGreaterThan(C.from + 15);
  });
  test('is near when the book is opened in the middle of the page', () => {
    const l = living('cat'), r = new PageRun(PAGES.hand, l.rig, l.a, { at: 4 });
    r.step(go(0));
    expect(r.body.x - r.page.things!.handX).toBeCloseTo(11, 0);
  });
  test('does not come on a page that has its colour', () => {
    const r = start('cat', true), t = r.page.things!;
    run(r, 1, () => r.exited);
    expect([t.handX, t.after, t.taken]).toEqual([C.from, 0, 0]);
  });
  test('reaches out for everybody once, and of whoever has no limbs it gets only crumbs', () => {
    for (const name of ['cat', 'ball']) {
      const r = start(name), t = r.page.things!;
      let at = 0;
      run(r, 1, () => { const e = had(r.body, 'rubbed'); if (e) { expect(at).toBe(0); at = r.body.x; expect(e.value < 0, name).toBe(name === 'ball'); } return r.restored; });
      expect(at, name).toBeGreaterThan(C.grasps); expect(at, name).toBeLessThan(C.grasps + 10);
      expect(t.taken).toBe(name === 'ball' ? 0 : 1);
    }
    // Opened further on, the hand has met that one before.
    const l = living('cat'), r = new PageRun(PAGES.hand, l.rig, l.a, { at: 4 });
    run(r, 1, () => r.restored);
    expect(r.page.things!.taken).toBe(0);
  });
  test('takes what is nearest, is content, draws back, and comes again', () => {
    const r = start(), t = r.page.things!;
    run(r, 1, () => r.body.x > 45);
    run(r, 0, () => t.taken === 1);
    const e = had(r.body, 'rubbed')!, at = t.handX;
    expect(r.body.rig.limbs[e.value]!.kind).toBe('tail');
    expect(t.content).toBeCloseTo(C.rest, 1);
    run(r, 0, () => t.content === 0);
    expect(t.handX).toBeLessThan(at - 2);
    run(r, 0, () => t.taken === 2);
    expect(t.taken).toBe(2);
  });
  test('whoever stands still loses all but its face, turns to ink and comes back whole, and has the same chance again', () => {
    const l = living('cat');
    let stood = 0, far = 99, after = 0;
    const c = chased(l, (page, rig, a) => {
      const run = new PageRun(page, rig, a);
      let n = 0;
      for (; n < 60 * 120 && !run.exited; n++) { run.step(go(run.body.x < 70 || after ? 1 : 0)); if (run.body.mode === 'ink') after++; else if (after === 0 && run.body.x >= 70) stood++; }
      return { solved: run.restored, seconds: n / 60, attempts: run.attempts, run };
    }, (run) => { if (had(run.body, 'return')) { far = run.body.x - run.page.things!.handX; expect(run.body.rig).toBe(l.rig); expect(run.body.x).toBe(checkpoints[2]!.x); } });
    expect([c.gone, c.rubbed, c.solved]).toEqual([1, 5, true]);
    expect(far).toBeGreaterThan(9);
    expect(stood / 60).toBeLessThan(45);
  });
  test('while the sheet is open it creeps near, and touches nobody', () => {
    const r = start(), t = r.page.things!;
    run(r, 1, () => r.body.x > 50);
    const at = t.handX;
    for (let i = 0; i < 60; i++) r.wait();
    const second = t.handX - at;
    expect(second).toBeGreaterThan(0.1); expect(second).toBeLessThan(1);
    for (let i = 0; i < 60 * 120; i++) { r.wait(); expect(r.body.eventCount).toBe(0); }
    expect(r.body.x - r.body.shape.tailX - t.handX).toBeCloseTo(1.5, 1);
    for (let i = 0; i < 50; i++) { r.step(go(1)); expect(t.taken).toBe(0); }
  });
  test('never jumps, never passes the tear, never catches up with somebody who is on the way back', () => {
    for (const name of CAST) for (const seed of [1, 2]) {
      let last = C.from;
      chased(living(name), masher(seed), ({ page: { things: t }, body: b }) => {
        expect(Number.isFinite(t!.handX + t!.handY)).toBe(true);
        expect(t!.handX).toBeLessThanOrEqual(C.to);
        expect(Math.abs(t!.handX - last), name).toBeLessThan(b.mode === 'ink' || b.eventCount ? 12 : 0.35);
        last = t!.handX;
      });
    }
  }, 300000);
  test('a minute of nonsense with bits coming off: never inside the ground, never somewhere else', () => {
    for (const name of CAST) {
      const r = rng(name.length * 31), i: SimInput = { move: 1, jump: false, hold: false };
      chased(living(name), (page, rig, a) => {
        const run = new PageRun(page, rig, a);
        for (let n = 0; n < 60 * 60; n++) { if (n % 24 === 0) { i.move = r() < 0.65 ? 1 : r() * 2 - 1; i.hold = r() < 0.6; } i.jump = r() < 0.04; run.step(i); }
        return { solved: run.restored, seconds: 60, attempts: run.attempts, run };
      }, ({ body: b, page }) => {
        if (b.mode === 'ink') return;
        const deep = (b.mode === 'air' ? b.y : b.ground) - profileAt(page.ground, b.x), at = `${name} ${b.x} ${b.y} ${b.mode}`;
        expect(Number.isFinite(b.x + b.y + b.vx + b.vy), at).toBe(true);
        expect(deep, at).toBeLessThan(b.mode === 'air' ? 5 : 0.05);
        expect(Math.abs(b.x - b.px), at).toBeLessThan(0.5);
      });
    }
  }, 300000);
  test('nobody there: it goes home', () => {
    const r = start(), { page } = r, t = page.things!;
    run(r, 1, () => r.body.x > 40);
    for (let i = 0; i < 600; i++) stepThings(page, [], 1 / 60);
    expect(t.handX).toBeCloseTo(C.from, 1);
  });
  test('a body made again in full run goes on as it was', () => {
    const l = living('cat'), less = without(l, 2), r = start();
    run(r, 1, () => r.body.x > 30);
    const { x, vx, mode, clock, safe, facing } = r.body;
    r.shed(less.rig, less.a);
    expect(r.body.rig).toBe(less.rig);
    expect([r.body.vx, r.body.mode, r.body.clock, r.body.safe, r.body.facing]).toEqual([vx, mode, clock, safe, facing]);
    expect(Math.abs(r.body.x - x)).toBeLessThan(2);
    for (let i = 0; i < 60; i++) { r.step(go(1)); expect(Math.abs(r.body.x - r.body.px)).toBeLessThan(0.3); expect(Math.abs(r.body.y - r.body.py)).toBeLessThan(0.3); }
  });
});
