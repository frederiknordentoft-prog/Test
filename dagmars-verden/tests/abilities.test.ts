import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Drawing, InkId, Rig, Stroke } from '../src/core/types';
import { deriveAbilities } from '../src/creature/abilities';
import { derivePersonality } from '../src/creature/personality';
import { buildRig } from '../src/rig/build';

const line = (pts: [number, number][], ink: InkId = 'ink'): Stroke => {
  const out: Stroke['pts'] = [];
  for (let i = 1; i < pts.length; i++) for (let k = 0; k < 16; k++) { const [a, b] = [pts[i - 1]!, pts[i]!]; out.push({ x: a[0] + ((b[0] - a[0]) * k) / 16, y: a[1] + ((b[1] - a[1]) * k) / 16, p: 0.4, t: out.length * 8 }); }
  const e = pts[pts.length - 1]!;
  return { tool: 'pen', ink, pigment: null, pts: [...out, { x: e[0], y: e[1], p: 0.4, t: out.length * 8 }] };
};
const oval = (x: number, y: number, rx: number, ry: number, ink: InkId = 'ink') => line(Array.from({ length: 17 }, (_, k): [number, number] => [x + Math.cos((k * Math.PI) / 8) * rx, y + Math.sin((k * Math.PI) / 8) * ry]), ink);
const draw = (strokes: Stroke[]): Drawing => ({ id: 'd', bookId: 'b', createdAt: '', pageId: 'shore', strokes, version: 1 });
const read = (d: Drawing) => { const rig = buildRig(d); return { rig, a: deriveAbilities(rig, d) }; };
const golden = (n: string) => JSON.parse(readFileSync(new URL(`../fixtures/golden/${n}.json`, import.meta.url), 'utf8')) as Drawing;

const walker = (leg: number, ink: InkId = 'ink') => draw([oval(8, 4, 2, 1.1, ink), ...[6.8, 7.6, 8.5, 9.3].map((x) => line([[x, 4.9], [x, 5 + leg]], ink))]);
/** Same rig, one thing changed: isolates the formulas from the reading. */
const bent = (rig: Rig, change: Partial<Rig>): Rig => ({ ...rig, ...change });

describe('monotone in the drawing', () => {
  it('longer legs never jump lower, climb lower or walk slower', () => {
    const all = [0.8, 1.2, 1.8, 2.4, 3, 3.8, 4.6, 5.6].map((l) => read(walker(l)));
    for (const { rig } of all) expect(rig.limbs.filter((l) => l.kind === 'leg').length).toBe(4);
    for (let i = 1; i < all.length; i++) {
      expect(all[i]!.a.jumpHeight).toBeGreaterThan(all[i - 1]!.a.jumpHeight);
      expect(all[i]!.a.stepHeight).toBeGreaterThan(all[i - 1]!.a.stepHeight);
      expect(all[i]!.a.walkSpeed).toBeGreaterThanOrEqual(all[i - 1]!.a.walkSpeed);
    }
  });
  it('a bigger wing never falls faster and never flaps lower', () => {
    const all = [0.7, 1, 1.4, 1.8, 2.2].map((s) => read(draw([oval(8, 7, 1.6, 1.1), line([[7.5, 7.9], [7.5, 9.6]]), line([[8.5, 7.9], [8.5, 9.6]]), oval(8 - 1.4 - s, 6.4, s, s * 0.6), oval(8 + 1.4 + s, 6.4, s, s * 0.6)])));
    for (let i = 0; i < all.length; i++) {
      expect(all[i]!.rig.limbs.filter((l) => l.kind === 'wing').length, `wings ${i}`).toBe(2);
      if (i) { expect(all[i]!.a.wingLoading!).toBeLessThan(all[i - 1]!.a.wingLoading!); expect(all[i]!.a.flapHeight).toBeGreaterThan(all[i - 1]!.a.flapHeight); expect(all[i]!.a.flaps).toBeGreaterThanOrEqual(all[i - 1]!.a.flaps); }
    }
  });
});

describe('monotone in the formulas', () => {
  const { rig } = read(golden('dragon')), d = golden('dragon');
  it('more mass never jumps higher or walks faster', () => {
    let last = deriveAbilities(rig, d);
    for (const k of [1.2, 1.6, 2.4, 4, 9]) { const a = deriveAbilities(bent(rig, { area: rig.area * k }), d); expect(a.mass).toBeGreaterThan(last.mass); expect(a.jumpHeight).toBeLessThanOrEqual(last.jumpHeight); expect(a.walkSpeed).toBeLessThanOrEqual(last.walkSpeed); expect(a.wingLoading!).toBeGreaterThan(last.wingLoading!); last = a; }
  });
  it('more wing area at the same body never raises the load', () => {
    let last = Infinity;
    for (const k of [0.4, 0.8, 1, 1.5, 2.5]) {
      const extra = rig.limbs.filter((l) => l.kind === 'wing').reduce((s, l) => s + l.area * (k - 1), 0);
      const a = deriveAbilities(bent(rig, { area: rig.area + extra, limbs: rig.limbs.map((l) => (l.kind === 'wing' ? { ...l, area: l.area * k } : l)) }), d);
      expect(a.wingLoading!).toBeLessThan(last); last = a.wingLoading!;
    }
  });
});

describe('ink is material', () => {
  it('feather is lighter, jumps higher and feels the wind more', () => {
    const ink = read(walker(2)).a, feather = read(walker(2, 'feather')).a;
    expect(feather.mass).toBeLessThan(0.4 * ink.mass); expect(feather.density).toBeCloseTo(0.35);
    expect(feather.jumpHeight).toBeGreaterThan(ink.jumpHeight); expect(feather.windFactor).toBeGreaterThan(2 * ink.windFactor);
  });
  it('feather wings lighten the wings but not the body', () => {
    const d = golden('loose-wings'), plain = read(d).a;
    const wings = { ...d, strokes: d.strokes.map((s, i) => (i === 1 || i === 2 ? { ...s, ink: 'feather' as const } : s)) }, light = read(wings).a;
    expect(light.density).toBeCloseTo(1); expect(light.mass).toBeLessThan(plain.mass); expect(light.wingLoading!).toBeLessThan(plain.wingLoading!);
  });
  it('amber feet climb, amber elsewhere does not', () => {
    const d = walker(2), feet = { ...d, strokes: d.strokes.map((s, i) => (i ? { ...s, ink: 'amber' as const } : s)) }, back = { ...d, strokes: d.strokes.map((s, i) => (i ? s : { ...s, ink: 'amber' as const })) };
    expect(read(feet).a.climbs).toBe(true); expect(read(back).a.climbs).toBe(false);
  });
  it('a little glow shines a little, more shines further, and glow in the wings counts', () => {
    const d = golden('loose-wings'), glow = (pick: (i: number) => boolean) => read({ ...d, strokes: d.strokes.map((s, i) => (pick(i) ? { ...s, ink: 'glow' as const } : s)) }).a.lightRadius;
    expect(glow(() => false)).toBe(2);
    const wing = glow((i) => i === 1), wings = glow((i) => i === 1 || i === 2), all = glow(() => true);
    expect(wing).toBeGreaterThan(2.5); expect(wings).toBeGreaterThan(wing); expect(all).toBeGreaterThan(wings);
  });
});

describe('the drawings of a child', () => {
  it('a bird flies, a cat does not, an elephant is heavy', () => {
    for (const n of ['bird', 'bird-side', 'loose-wings', 'butterfly']) expect(read(golden(n)).a.flaps, n).toBe(3);
    expect(read(golden('dragon')).a.wingLoading!).toBeLessThan(3);
    expect(read(golden('cat')).a.wingLoading).toBeNull();
    expect(read(golden('elephant')).a.mass).toBeGreaterThan(2 * read(golden('cat')).a.mass);
  });
  it('character stays in 0..1, is stable, and follows the drawing, not its id', () => {
    for (const n of ['giant', 'tiny-bug', 'stickman', 'snake', 'dot']) {
      const d = golden(n), { rig, a } = read(d), p = derivePersonality(rig, a, d);
      for (const k of ['heavy', 'nervous', 'proud', 'curious', 'lazy'] as const) { expect(p[k]).toBeGreaterThanOrEqual(0); expect(p[k]).toBeLessThanOrEqual(1); }
      expect(derivePersonality(rig, a, { ...d, id: 'other' })).toEqual(p);
    }
    const trait = (n: string) => { const d = golden(n), { rig, a } = read(d); return derivePersonality(rig, a, d); };
    expect(trait('giant').heavy).toBeGreaterThan(trait('stickman').heavy);
    expect(trait('tiny-bug').nervous).toBeGreaterThan(trait('elephant').nervous);
  });
});
