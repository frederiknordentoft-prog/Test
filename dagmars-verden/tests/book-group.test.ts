import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { dateLine, extent, seat, seen, SHEET } from '../src/book/group';
import type { Book, Drawing } from '../src/core/types';
import { mend, newBook } from '../src/flow';

const golden = readdirSync('fixtures/golden').filter((n) => n.endsWith('.json') && n !== 'expected.json').map((n) => extent((JSON.parse(readFileSync(`fixtures/golden/${n}`, 'utf8')) as Drawing).strokes));
const crowd = (n: number, step = 17) => Array.from({ length: n }, (_, i) => golden[(i * step + 5) % golden.length]!);

describe('the picture on the back', () => {
  it.each([1, 2, 3, 5, 9, 25, 40, 80, 150])('has room for %i, everybody on the sheet and nobody hidden', (n) => {
    for (const step of [17, 5, 1]) {
      const boxes = crowd(n, step), seats = seat(boxes);
      expect(seats.filter(Boolean)).toHaveLength(n);
      const stood = seats.map((s, i) => { const b = boxes[i]!; return { x: s.x + b.x0 * s.k, y: s.y + b.y1 * s.k, w: (b.x1 - b.x0) * s.k, h: (b.y1 - b.y0) * s.k, row: s.row }; });
      for (const s of stood) {
        expect(s.x).toBeGreaterThan(0); expect(s.x + s.w).toBeLessThan(SHEET.w); expect(s.y - s.h).toBeGreaterThan(0); expect(s.y).toBeLessThanOrEqual(SHEET.floor + 1e-6);
        expect(Math.max(s.w, s.h)).toBeGreaterThan(0.06);
        expect(seen(s, stood)).toBe(true);
      }
    }
  });
  it('is the same picture every time', () => expect(seat(crowd(33))).toEqual(seat(crowd(33))));
  it('can be empty, and holds a whole crowd of the widest', () => { expect(seat([])).toEqual([]); expect(seat(Array.from({ length: 80 }, () => ({ x0: 0, y0: 5, x1: 16, y1: 6 }))).filter(Boolean)).toHaveLength(80); expect(seat(Array.from({ length: 80 }, () => ({ x0: 5, y0: 0, x1: 6, y1: 12 }))).filter(Boolean)).toHaveLength(80); });
  it('writes the date the Danish way', () => { expect(dateLine('2027-01-01T12:00:00')).toBe('1. januar 2027'); expect(dateLine('2026-08-30T12:00:00')).toBe('30. august 2026'); expect(dateLine('nonsense')).toMatch(/^\d+\. [a-z]+ \d{4}$/); });
  it('a book keeps its face and its date on the way through a file', () => {
    const b: Book = { ...newBook('b', 'Dagmar', [], '2026-01-01'), face: [{ tool: 'pen', ink: 'ink', pigment: null, pts: [{ x: 6, y: 5, p: 0.5, t: 0 }] }], ended: '2027-01-01T12:00:00Z' };
    const back = mend(JSON.parse(JSON.stringify(b)) as Book);
    expect(back.face).toEqual(b.face); expect(back.ended).toBe(b.ended);
  });
});
