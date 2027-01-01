import { describe, expect, it } from 'vitest';
import { albatross } from '../src/book/animals/albatross';
import { anglerfish } from '../src/book/animals/anglerfish';
import { elephant } from '../src/book/animals/elephant';
import { gecko } from '../src/book/animals/gecko';
import { giraffe } from '../src/book/animals/giraffe';
import { kangaroo } from '../src/book/animals/kangaroo';
import { lizard } from '../src/book/animals/lizard';
import { octopus } from '../src/book/animals/octopus';
import { otter } from '../src/book/animals/otter';
import { owl } from '../src/book/animals/owl';
import { strider } from '../src/book/animals/strider';
import { viskeren } from '../src/book/animals/viskeren';
import { whale } from '../src/book/animals/whale';
import { distFor, Lens, PAGE_H, PAGE_W, spreadView } from '../src/book/space';
import { bookTitle, cleanName, genitive, isWriting, layoutTitle } from '../src/book/title';
import type { Stroke } from '../src/core/types';
import { penStyle } from '../src/ink/strokes';

const scrawl = (x0: number, y0: number, x1: number, y1: number): Stroke => ({ ...penStyle('ink'), pts: Array.from({ length: 20 }, (_, i) => ({ x: x0 + (x1 - x0) * i / 19, y: i % 2 ? y0 : y1, p: 0.5, t: i * 10 })) });

describe('title', () => {
  it('takes an s, or only an apostrophe after s, x and z', () => {
    expect(bookTitle('Dagmar')).toBe('Dagmars verden');
    for (const n of ['Mads', 'Max', 'Fritz', 'LARS']) expect(genitive(n)).toBe('’');
    expect(bookTitle('Zoë')).toBe('Zoës verden');
  });
  it('falls back to Dagmar', () => { expect(cleanName('  ')).toBe('Dagmar'); expect(cleanName(' Ida  Marie ')).toBe('Ida Marie'); expect(cleanName('x'.repeat(99)).length).toBe(24); });
  it('keeps name and ending on the cover wherever and however large it was written', () => {
    for (const [a, b, c, d] of [[4, 8, 11, 10], [0.4, 0.5, 15.6, 21], [13, 20, 15.5, 21.5], [6, 10, 6.2, 10.1], [1, 1, 3, 2]] as const) {
      const l = layoutTitle([scrawl(a, b, c, d)]);
      expect(a * l.k + l.dx).toBeGreaterThan(1.5); expect(c * l.k + l.dx).toBeLessThan(PAGE_W);
      expect(l.end.x + l.end.size * 0.4).toBeLessThan(PAGE_W);
      expect(b * l.k + l.dy).toBeGreaterThan(0); expect(l.world.y).toBeLessThan(PAGE_H - 1.5);
      expect(l.world.y - l.world.size * 0.7).toBeGreaterThan(d * l.k + l.dy - 0.5);
    }
  });
  it('brings tiny and huge writing to a readable size and weight', () => {
    const tiny = layoutTitle([scrawl(6, 10, 7.2, 10.6)]), huge = layoutTitle([scrawl(0.4, 0.5, 15.6, 21)]);
    expect(tiny.k).toBeGreaterThan(2); expect(tiny.swell).toBeLessThan(1); expect(huge.k).toBeLessThan(0.7); expect(huge.swell).toBeGreaterThan(1);
  });
  it('does not take a stray touch for a name', () => { expect(isWriting([scrawl(5, 5, 5.01, 5.01)])).toBe(false); expect(isWriting([scrawl(4, 8, 11, 10)])).toBe(true); });
  it('lays out a cover nobody wrote on', () => expect(Object.values(layoutTitle([]).world).every(Number.isFinite)).toBe(true));
});

describe('lens', () => {
  it('finds the table under the finger', () => {
    const lens = new Lens().aim({ x: 0.5, y: -2, z: 0, dist: distFor(34), pitch: 0.7, roll: 0, shiftY: 0 }, 1.439);
    for (const [x, y, z] of [[0, 0, 0], [6, -9, 3.3], [-11, 7, 1]] as const) {
      const p = lens.project(x, y, z), q = lens.pick(p.x, p.y, z);
      expect(q.x).toBeCloseTo(x, 3); expect(q.y).toBeCloseTo(y, 3);
    }
  });
  it('ends its dive with the spread filling any landscape screen', () => {
    for (const aspect of [1.25, 1.439, 1.8]) { const v = spreadView(aspect); expect(v.w / v.h).toBeCloseTo(aspect, 3); expect(v.w).toBeLessThanOrEqual(PAGE_W * 2); expect(v.h).toBeLessThanOrEqual(PAGE_H); }
  });
});

describe('animals', () => {
  it.each([['giraffe', giraffe], ['kangaroo', kangaroo], ['octopus', octopus], ['albatross', albatross], ['otter', otter], ['elephant', elephant], ['gecko', gecko], ['owl', owl], ['anglerfish', anglerfish], ['whale', whale], ['strider', strider], ['lizard', lizard], ['viskeren', viskeren]] as const)('%s is drawn the same way every time, with no broken points', (_, draw) => {
    const a = draw();
    expect(draw()).toEqual(a);
    expect(a.lines.length).toBeGreaterThan(40); expect(a.washes.length).toBeGreaterThan(0);
    for (const s of a.lines) { expect(s.pts.length).toBeGreaterThan(1); expect(s.pts.every((p) => Number.isFinite(p.x + p.y + p.p + p.t))).toBe(true); }
    for (const z of a.washes) for (const q of z.shapes) { expect(q.length).toBeGreaterThan(2); expect(q.every(([x, y]) => Number.isFinite(x + y))).toBe(true); }
  });
});
