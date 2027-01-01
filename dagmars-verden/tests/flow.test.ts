import { describe, expect, test } from 'vitest';
import type { Book, Drawing, Stroke } from '../src/core/types';
import { adopt, beside, company, doorstep, flocks, hasGrown, isStill, lines, mend, newBook, solve, usable } from '../src/flow';

const line = (x: number, n = 4): Stroke => ({ tool: 'pen', ink: 'ink', pigment: null, pts: Array.from({ length: n }, (_, i) => ({ x: x + i, y: 5, p: 0.5, t: i * 8 })) });
const cat = (strokes: Stroke[]): Drawing => ({ id: 'cat', bookId: 'b', createdAt: '2026-01-01', pageId: 'shore', strokes, version: 1 });
const stored = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const book = () => newBook('b', 'Bog', [line(1)], '2026-01-01');

describe('the pages of a book', () => {
  test('lie in one order, with nothing before the first and after the last', () => {
    expect(beside('shore', -1)).toBeNull();
    expect(beside('shore', 1)).toBe('chasm');
    expect(beside('gale', -1)).toBe('crevice');
    expect(beside('gale', 1)).toBe('pond');
    expect(beside('sleeper', 1)).toBe('dark');
    expect(beside('hand', 1)).toBe('white');
    expect(beside('white', 1)).toBeNull();
  });

  test('once the book has ended they are a ring', () => {
    expect(beside('white', 1, true)).toBe('shore');
    expect(beside('shore', -1, true)).toBe('white');
    expect(beside('white', -1, true)).toBe('hand');
    expect(beside('gale', 1, true)).toBe('pond');
  });

  test('every page gives its colour, some give an ink for the next, the last ends the book', () => {
    const b = book(), inks: string[][] = [];
    for (const p of b.pages) { expect(b.finished).toBe(false); solve(b, p.pageId, 'over'); inks.push([...b.inks]); }
    expect(b.pigments).toEqual(['coral', 'sea', 'ochre', 'dusk', 'fir', 'russet', 'leaf', 'night', 'moon', 'abyss', 'dew', 'dawn']);
    expect(inks[1]).toEqual(['ink']);
    expect(inks[2]).toEqual(['ink', 'feather']);
    expect(inks[3]).toEqual(['ink', 'feather', 'graphite']);
    expect(inks[5]).toEqual(['ink', 'feather', 'graphite', 'amber']);
    expect(inks[7]).toEqual(['ink', 'feather', 'graphite', 'amber', 'glow']);
    expect(inks[12]).toEqual(inks[7]);
    expect(b.finished).toBe(true);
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

  test('one that ended after four pages goes on where the new ones begin, with what they ask for', () => {
    const b = book();
    for (const id of ['shore', 'chasm', 'crevice', 'gale'] as const) solve(b, id, 'over');
    const old = { ...stored(b), pages: stored(b.pages.slice(0, 4)), inks: ['ink', 'feather'], finished: true } as Book;
    expect(hasGrown(old)).toBe(true);
    mend(old);
    expect(old.finished).toBe(false);
    expect(old.inks).toEqual(['ink', 'feather', 'graphite']);
    expect(old.pages).toHaveLength(13);
    expect(old.pages[3]).toEqual(b.pages[3]);
    expect(doorstep(old)).toBe('gale');
    expect(hasGrown(old)).toBe(false);
  });

  test('one that ended after eight pages opens by the night, and brings the light for it', () => {
    const b = book();
    for (const p of b.pages.slice(0, 8)) solve(b, p.pageId, 'over');
    const old = { ...stored(b), pages: stored(b.pages.slice(0, 8)), inks: ['ink', 'feather', 'graphite', 'amber'], finished: true } as Book;
    expect(hasGrown(old)).toBe(true);
    mend(old);
    expect(old.finished).toBe(false);
    expect(old.inks).toEqual(['ink', 'feather', 'graphite', 'amber', 'glow']);
    expect(old.pigments).toHaveLength(8);
    expect(doorstep(old)).toBe('sleeper');
    expect(beside(doorstep(old), 1)).toBe('dark');
  });

  test('one that ended with the night goes on into the white', () => {
    const b = book();
    for (const p of b.pages.slice(0, 12)) solve(b, p.pageId, 'over');
    const old = { ...stored(b), pages: stored(b.pages.slice(0, 12)), finished: true } as Book;
    expect(hasGrown(old)).toBe(true);
    mend(old);
    expect([old.finished, doorstep(old), beside(doorstep(old), 1)]).toEqual([false, 'hand', 'white']);
    expect(old.pigments).toHaveLength(12);
  });

  test('the face and the day it was drawn come along, and no day without a face', () => {
    const b = { ...book(), face: [line(3)], ended: '2026-02-03' };
    expect(mend(stored(b))).toEqual(b);
    const torn = mend({ ...stored(b), face: 'x' } as unknown as Book);
    expect('face' in torn || 'ended' in torn).toBe(false);
  });

  test('a torn one can still be played', () => {
    const b = mend({ id: 'x', pages: [{ pageId: 'crevice', restored: true }, { pageId: 'nowhere', restored: true }, null] } as unknown as Book);
    expect(b.pages.map((p) => p.pageId)).toEqual(['shore', 'chasm', 'crevice', 'gale', 'pond', 'lever', 'trunk', 'sleeper', 'dark', 'deep', 'thread', 'hand', 'white']);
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

describe('who is where', () => {
  const at = (id: string, pageId: Drawing['pageId']): Drawing => ({ ...cat([line(1)]), id, pageId });
  const all = [at('a', 'pond'), at('b', 'lever'), at('c', 'lever'), at('d', 'shore')], ids = (d: Drawing[]) => d.map((q) => q.id);
  test('on a page live those who were drawn there, and those who were left standing', () => {
    expect(ids(company(all, 'lever', 'c', { page: 'lever', hero: 'c' }))).toEqual(['b']);
    expect(ids(company(all, 'lever', 'c', { page: 'lever', hero: 'c', others: ['a', 'b'] }))).toEqual(['a', 'b']);
    expect(ids(company(all, 'lever', 'd', { page: 'pond', hero: 'd', others: ['a'] }))).toEqual(['b', 'c']);
  });
  test('they work together from the sixth page on', () => { expect((['gale', 'pond', 'lever', 'sleeper', 'dark', 'hand'] as const).map(flocks)).toEqual([false, false, true, true, true, true]); });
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
