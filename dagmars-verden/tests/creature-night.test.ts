import { describe, expect, test } from 'vitest';
import type { InkId, SimInput } from '../src/core/types';
import { deriveAbilities } from '../src/creature/abilities';
import { Animator } from '../src/creature/animator';
import { derivePersonality } from '../src/creature/personality';
import { STRIDE } from '../src/creature/skeleton';
import { PAGES } from '../src/pages';
import { buildRig } from '../src/rig/build';
import { lookingAs, nextLoss, withoutLimb } from '../src/rig/lose';
import { emit, floorAt, toInk } from '../src/sim/body';
import { profileAt, type PageDef } from '../src/sim/page';
import { PageRun } from '../src/sim/run';
import { cost, CHEAP } from './creature-cost';
import { living } from './golden';

const DT = 1 / 60;
/** What a page is made to think, whatever is there. */
type Say = (page: PageDef, run: PageRun) => void;
function actor(name: string, ink: InkId, place: PageDef['id'], x: number, say: Say = () => {}) {
  const from = living(name).drawing, d = { ...from, strokes: from.strokes.map((s) => ({ ...s, ink })) }, rig = buildRig(d), a = deriveAbilities(rig, d), p = derivePersonality(rig, a, d);
  const run = new PageRun(PAGES[place], rig, a), { page } = run, made = { d, rig, anim: new Animator(rig, a, p), run, page, p, go };
  run.body.x = run.body.px = x; run.body.y = run.body.py = run.body.ground = profileAt(page.ground, x); run.body.safe.x = x;
  made.anim.bind(run.body, (q) => profileAt(page.ground, q), page);
  const input: SimInput = { move: 0, jump: false, hold: false };
  function go(move: number, ticks: number, each: (i: number) => void = () => {}) {
    for (let i = 0; i < ticks; i++) { input.move = move; say(page, run); run.step(input); say(page, run); made.anim.tick(); made.anim.update(DT, 1); each(i); }
  }
  return made;
}
/** The hand close behind, and never quite there. */
const chased: Say = (page, { body }) => { Object.assign(page.things!, { handX: body.x - 9, handY: body.y - 2, after: 1, content: 2 }); };

describe('the hand takes a limb', () => {
  test.each(['cat', 'stickman', 'spider', 'giraffe', 'bird', 'dragon', 'caterpillar', 'person-hair'])('%s goes on without it, without a jump in the picture, and gets everything back', (name) => {
    const it = actor(name, 'ink', 'hand', 20, chased), whole = it.rig, { p } = it, { run } = it;
    it.go(1, 50);
    const swap = (to: Animator, how: 'takeOver' | 'flowBack') => {
      const old = it.anim, { body } = run, was = old.verts.slice(), at = body.x;
      it.anim = to; to.bind(run.body, (q) => profileAt(it.page.ground, q), it.page); to[how](old);
      it.go(1, 1);
      let far = 0;
      const moved = run.body.x - at;
      for (let v = 0; v < to.count; v += 3) {
        const o = v * STRIDE; let near = Infinity, best = 0;
        for (let q = 0; q < was.length; q += STRIDE) { const l = Math.hypot(was[q + 2]! - to.verts[o + 2]!, was[q + 3]! - to.verts[o + 3]!); if (l < near) { near = l; best = q; } }
        if (near < 0.1) far = Math.max(far, Math.hypot(to.verts[o]! - was[best]! - moved, to.verts[o + 1]! - was[best + 1]!));
      }
      expect(far, `${name}, ${to.rig.limbs.length} limbs: furthest any spot moves at the change`).toBeLessThan(0.45);
      expect(to.mind.gazeX).toBeCloseTo(old.mind.gazeX, 0);
    };
    let lost = 0;
    for (; lost < 9; lost++) {
      const { rig } = it.anim, limb = nextLoss(rig, run.body.facing * rig.facing > 0 ? -1 : 1);
      if (limb < 0) break;
      const d = withoutLimb(it.d, rig, limb), left = lookingAs(buildRig(d), rig);
      it.anim.crumble(limb);
      it.go(1, 18);
      expect(it.anim.crumbled).toBe(true);
      const a = deriveAbilities(left, d); it.d = d; run.shed(left, a);
      swap(new Animator(left, a, p), 'takeOver');
      expect(it.anim.shed).toBe(null);
      it.go(1, 20, () => { for (const v of it.anim.verts) if (!Number.isFinite(v)) throw new Error('not a number'); });
    }
    expect(lost).toBeGreaterThan(0);
    run.shed(whole, deriveAbilities(whole, living(name).drawing));
    swap(new Animator(whole, run.body.a, p), 'flowBack');
    expect(it.anim.flowing).toBe(true);
    it.go(1, 110);
    expect(it.anim.flowing).toBe(false);
    for (let v = 0; v < it.anim.count; v++) expect(it.anim.verts[v * STRIDE + 6]).toBe(0);
  });
  test('what is rubbed goes from the tip inwards, and only that', () => {
    const it = actor('cat', 'ink', 'hand', 20, chased), limb = it.rig.limbs.findIndex((l) => l.kind === 'tail');
    it.go(1, 20); emit(it.run.body, 'rubbed', limb); it.anim.tick();
    it.anim.update(0.07, 1);
    const l = it.rig.limbs[limb]!, gone = (x: number, y: number) => { let best = 0, near = Infinity; for (let v = 0; v < it.anim.count; v++) { const o = v * STRIDE, q = Math.hypot(it.anim.verts[o + 2]! - x, it.anim.verts[o + 3]! - y); if (q < near) { near = q; best = o; } } return -it.anim.verts[best + 6]!; };
    it.anim.update(0.05, 1);
    expect(gone(l.tip.x, l.tip.y)).toBeGreaterThan(gone(l.root.x, l.root.y) + 0.1);
    for (let i = 0; i < 20; i++) it.anim.update(DT, 1);
    expect(gone(l.tip.x, l.tip.y)).toBeGreaterThan(0.8);
    expect(gone(it.rig.torso.x, it.rig.torso.y)).toBeLessThan(0.2);
  });
  /** Loses its tail, and the one who was drawn stays behind while the rest of it goes on for a while. */
  const maimed = () => {
    const it = actor('cat', 'ink', 'hand', 20, chased), { run, p, rig } = it, whole = it.anim, limb = rig.limbs.findIndex((l) => l.kind === 'leg'), d = withoutLimb(it.d, rig, limb), left = lookingAs(buildRig(d), rig);
    const swap = (to: Animator, how: 'takeOver' | 'flowBack') => { const old = it.anim; run.shed(to.rig, to.a); to.bind(run.body, (q) => profileAt(it.page.ground, q), it.page); to[how](old); it.anim = to; };
    it.go(1, 40); whole.crumble(limb); it.go(1, 18);
    swap(new Animator(left, deriveAbilities(left, d), p), 'takeOver'); it.go(1, 180);
    return { ...it, it, whole, swap };
  };
  const hidden = (a: Animator) => { let n = 0; for (let v = 0; v < a.count; v++) if (a.verts[v * STRIDE + 6]! < 0) n++; return n; };
  /** How far the foot that is furthest off hangs from where it was drawn. */
  const astray = (a: Animator, x: number, dir: number) => Math.max(...a.feet.map((f) => (f.state === 2 ? Math.abs(f.bx - f.home.x) : Math.abs((f.x - x) * dir - f.home.x))));
  test('it turns to ink and is all there again, in the picture too', () => {
    const { it, whole, swap, run } = maimed();
    Object.assign(run.body.safe, { x: 20, y: profileAt(it.page.ground, 20) }); toInk(run.body); it.go(0, 30);
    expect(run.body.mode).toBe('ink');
    swap(whole, 'flowBack');
    expect(whole.shed).toBe(null);
    for (let i = 0; i < 60; i++) { it.go(0, 1); expect(astray(whole, run.body.x, run.body.facing), `feet, ${i} ticks later`).toBeLessThan(1.2); }
    expect(run.body.mode).toBe('ground'); expect(hidden(whole)).toBe(0);
    whole.crumble(0); it.go(0, 18);
    expect(whole.crumbled).toBe(true);
  });
  test('a leg that flows back does not come from where it once stood', () => {
    const { it, whole, swap, run } = maimed();
    swap(whole, 'flowBack');
    for (let i = 0; i < 40; i++) { it.go(1, 1); expect(astray(whole, run.body.x, run.body.facing), `feet, ${i} ticks later`).toBeLessThan(2); }
  });
  test('what was rubbed at the last moment comes back when it is over', () => {
    const it = actor('cat', 'ink', 'hand', 20, chased);
    it.go(1, 20); it.anim.crumble(0); it.go(0, 30);
    expect(hidden(it.anim)).toBeGreaterThan(0);
    it.page.things!.calm = true; it.go(0, 1);
    expect(it.anim.flowing).toBe(true);
    it.go(0, 110);
    expect(hidden(it.anim)).toBe(0);
  });
  test('somebody with nothing to lose gets a fright and keeps everything', () => {
    const it = actor('ball', 'ink', 'hand', 20, chased);
    it.go(1, 20); emit(it.run.body, 'rubbed', -1); it.anim.tick();
    expect(it.anim.grazed).toBe(true); expect(it.anim.shed).toBe(null); expect(it.anim.crumbled).toBe(false);
    it.go(1, 30); expect(hidden(it.anim)).toBe(0);
  });
  test('it looks over its shoulder', () => {
    const it = actor('cat', 'ink', 'hand', 20, (page, { body }) => { Object.assign(page.things!, { handX: body.x - 6, handY: body.y - 2, after: 1, content: 2 }); });
    let back = 0;
    it.go(1, 240, () => { if (it.anim.mind.gazeX < -0.4) back++; });
    expect(back).toBeGreaterThan(30); expect(back).toBeLessThan(190);
  });
});

describe('the night', () => {
  test.each(['cat', 'spider', 'stickman'])('%s keeps its feet on the thread, wherever that hangs', (name) => {
    const it = actor(name, 'feather', 'thread', 23), off: number[] = [];
    it.go(0, 40);
    it.go(0.8, 200, () => { const { ground } = it.page; if (it.run.body.mode === 'ground') for (const f of it.anim.feet) if (f.state === 0 && f.x > 17 && f.x < 41) off.push(Math.abs(f.y + f.sole - profileAt(ground, f.x))); });
    expect(off.length).toBeGreaterThan(50);
    expect(Math.max(...off)).toBeLessThan(0.45);
    expect(off.reduce((s, v) => s + v, 0) / off.length).toBeLessThan(0.12);
  });
  test('on a small stone the feet come together on it', () => {
    const it = actor('stick-dog', 'ink', 'dark', 24.4, (page) => { page.things!.lit.fill(1); page.shades!.forEach((s, i) => { page.ledges[i]!.y = s.y; }); });
    it.run.body.y = it.run.body.py = -0.9; it.run.body.ledge = 1;
    it.go(0, 90);
    expect(it.run.body.mode).toBe('ground');
    const feet = it.anim.feet.filter((f) => f.state === 0);
    expect(feet.length).toBe(it.anim.feet.length);
    for (const f of feet) expect(floorAt(it.page, f.x), `a foot at ${f.x}`).toBeLessThan(1);
  });
  test('on the pages before it nothing of this is felt', () => {
    for (const [page, x] of [['pond', 20], ['gale', 20], ['sleeper', 18]] as const) {
      const it = actor('cat', 'ink', page, x);
      it.go(1, 120);
      const { rope, flee, near, fuss, under, edge, sway, back } = it.anim.dusk;
      expect([rope, flee, near, fuss, under, edge, sway, back]).toEqual([0, 0, 0, 0, 0, 0, 0, 0]);
    }
  });
  test('the night is cheap', () => {
    for (const it of [actor('spider', 'feather', 'thread', 24), actor('cat', 'graphite', 'deep', 22), actor('giraffe', 'ink', 'hand', 24, chased), actor('cat', 'ink', 'dark', 14.5)]) {
      it.go(1, 60);
      expect(cost(() => it.anim.update(DT, 1))).toBeLessThan(CHEAP);
    }
  });
  test('the same drawing does the same thing', () => {
    const play = () => { const it = actor('cat', 'glow', 'dark', 14); it.go(0, 200); it.go(1, 60); return it.anim.verts.slice(); };
    expect(play()).toEqual(play());
  });
});
