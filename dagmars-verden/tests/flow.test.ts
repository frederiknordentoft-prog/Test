import { describe, expect, test } from 'vitest';
import type { Book, Drawing, Stroke } from '../src/core/types';
import { adopt, beside, isStill, lines, mend, newBook, solve, usable } from '../src/flow';

const line = (x: number, n = 4): Stroke => ({ tool: 'pen', ink: 'ink', pigment: null, pts: Array.from({ length: n }, (_, i) => ({ x: x + i, y: 5, p: 0.5, t: i * 8 })) });
const cat = (strokes: Stroke[]): Drawing => ({ id: 'cat', bookId: 'b', createdAt: '2026-01-01', pageId: 'shore', strokes, version: 1 });
const stored = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const book = () => newBook('b', 'Bog', [line(1)], '2026-01-01');

describe('the pages of a book', () => {
  test('lie in one order, with nothing before the first and after the last', () => {
    expect(beside('shore', -1)).toBeNull();
    expect(beside('shore', 1)).toBe('chasm');
    expect(beside('gale', -1)).toBe('crevice');
    expect(beside('gale', 1)).toBeNull();
  });

  test('every page gives its colour, the third gives feather chalk, the last ends the book', () => {
    const b = book();
    solve(b, 'shore', 'over');
    expect(b.pigments).toEqual(['coral']);
    solve(b, 'chasm', 'light');
    expect(b.inks).toEqual(['ink']);
    solve(b, 'crevice', 'through');
    expect(b.inks).toEqual(['ink', 'feather']);
    expect(b.finished).toBe(false);
    solve(b, 'gale', 'under');
    expect(b.finished).toBe(true);
    expect(b.pigments).toHaveLength(4);
  });

  test('a second kind of solution is written down, the same one is not', () => {
    const b = book();
    for (const tag of ['over', 'over', 'through'] as const) solve(b, 'chasm', tag);
    expect(b.pages[1]!.found).toEqual(['over', 'through']);
    expect(b.pigments).toEqual(['sea']);
  });
});

describe('a book from outside', () => {
  test('a whole one is left as it is', () => {
    const b = book();
    solve(b, 'shore', 'over'); b.pages[1]!.attempts = 4;
    expect(mend(stored(b))).toEqual(b);
  });

  test('a torn one can still be played', () => {
    const b = mend({ id: 'x', pages: [{ pageId: 'crevice', restored: true }, { pageId: 'nowhere', restored: true }, null] } as unknown as Book);
    expect(b.pages.map((p) => p.pageId)).toEqual(['shore', 'chasm', 'crevice', 'gale']);
    expect(b.inks).toEqual(['ink', 'feather']);
    expect(b.pigments).toEqual(['ochre']);
    expect(b.pages[0]).toEqual({ pageId: 'shore', restored: false, found: [], attempts: 0 });
    expect(b.coverStrokes).toEqual([]);
  });

  test('drawings without lines are left out, broken lines too', () => {
    const torn = [cat([line(1), { pts: [] } as unknown as Stroke]), { ...cat([]), id: 'empty' }, { ...cat([]), id: 'none', strokes: undefined as unknown as Stroke[] }];
    expect(usable(torn).map((d) => [d.id, d.strokes.length])).toEqual([['cat', 1]]);
    expect(lines('nonsense')).toEqual([]);
  });
});

describe('who is who', () => {
  test('the same creature as long as one line is left', () => {
    const [a, b, c] = [line(1), line(2), line(3)], who = cat([a, b]);
    expect(isStill(who, [b, c])).toBe(true);
    expect(isStill(who, [c])).toBe(false);
    expect(isStill(who, [])).toBe(false);
    expect(isStill(undefined, [a])).toBe(false);
  });

  test('a redrawing that was interrupted is still the same creature after a restart', () => {
    const who = cat([line(1), line(2)]), draft = stored([...who.strokes.slice(1), line(7)]);
    expect(isStill(who, draft)).toBe(false);
    const back = adopt(draft, who.strokes);
    expect(isStill(who, back)).toBe(true);
    expect(back).toEqual(draft);
  });

  test('lines that only resemble each other are not mixed up', () => {
    expect(isStill(cat([line(1)]), adopt([line(1, 5)], [line(1)]))).toBe(false);
    expect(isStill(cat([line(1)]), adopt([{ ...line(1), ink: 'feather' }], [line(1)]))).toBe(false);
  });
});
