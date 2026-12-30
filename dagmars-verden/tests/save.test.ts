import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Book, Drawing } from '../src/core/types';

/** What storage does with the next requests: answer, refuse, or say nothing at all, as iPadOS does after a while in the background. */
let mood: 'well' | 'broken' | 'silent' = 'well';
let disk: Record<string, Map<string, unknown>>;

function fakeStorage() {
  const later = (f: () => void) => setTimeout(f, 1);
  const transaction = (_names: string[], _mode: string) => {
    if (mood === 'broken') throw new Error('Connection to Indexed Database server lost');
    const t = { oncomplete: () => {}, onerror: () => {}, onabort: () => {}, error: null, objectStore };
    const work: (() => void)[] = [];
    function objectStore(name: string) {
      const store = disk[name]!, ask = (f: () => unknown) => { const r = { result: undefined as unknown }; work.push(() => { r.result = structuredClone(f()); }); return r; };
      return {
        put: (v: { id: string }, key?: string) => { const copy = structuredClone(v); return ask(() => void store.set(key ?? v.id, copy)); },
        get: (key: string) => ask(() => store.get(key)),
        getAll: () => ask(() => [...store.values()]),
        index: () => ({ getAll: (id: string) => ask(() => [...store.values()].filter((d) => (d as Drawing).bookId === id)) }),
      };
    }
    if (mood === 'well') later(() => { work.forEach((f) => f()); t.oncomplete(); });
    return t;
  };
  return { open: () => { const r = { result: { transaction, close: () => {} }, onsuccess: () => {} }; later(() => r.onsuccess()); return r; } };
}

const book = (id: string, name = id): Book => ({ id, name, coverStrokes: [], pages: [], inks: ['ink'], pigments: [], finished: false, version: 1, createdAt: `2024-01-0${id.length}` });
const drawing = (id: string, bookId: string, createdAt = '2024-01-01'): Drawing => ({ id, bookId, createdAt, pageId: 'shore', strokes: [], version: 1 });
const fresh = async () => { vi.resetModules(); return import('../src/core/save'); };

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true, advanceTimeDelta: 40 });
  mood = 'well'; disk = { books: new Map(), drawings: new Map(), kv: new Map() };
  vi.stubGlobal('indexedDB', fakeStorage());
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
});

describe('save', () => {
  it('keeps books, drawings and settings from one visit to the next', async () => {
    const a = await fresh();
    await Promise.all([a.save.putBook(book('bb')), a.save.putBook(book('a')), a.save.putDrawing(drawing('2', 'a', '2024-02')), a.save.putDrawing(drawing('1', 'a')), a.save.putDrawing(drawing('3', 'bb')), a.save.set('last', 'a')]);
    const b = await fresh();
    expect((await b.save.books()).map((x) => x.id)).toEqual(['a', 'bb']);
    expect((await b.save.drawings('a')).map((x) => x.id)).toEqual(['1', '2']);
    expect(await b.save.get('last')).toBe('a');
    expect(await b.save.settings()).toMatchObject({ volume: 0.9, reducedMotion: true });
  });

  for (const trouble of ['broken', 'silent'] as const) it(`loses nothing when the connection is ${trouble}`, async () => {
    const { save } = await fresh();
    await save.putBook(book('a', 'before'));
    mood = trouble;
    const stored = Promise.all([save.putDrawing(drawing('d', 'a')), save.set('draft:a', undefined), save.putBook(book('a', 'after'))]);
    await vi.advanceTimersByTimeAsync(20_000);
    await stored;
    expect(disk['drawings']!.size).toBe(0);
    // The game goes on with what it knows.
    const seen = Promise.all([save.books(), save.drawings('a')]);
    await vi.advanceTimersByTimeAsync(20_000);
    const [books, drawings] = await seen;
    expect(books[0]!.name).toBe('after'); expect(drawings).toHaveLength(1);
    mood = 'well';
    await vi.advanceTimersByTimeAsync(20_000);
    expect(disk['drawings']!.has('d')).toBe(true);
    expect((disk['books']!.get('a') as Book).name).toBe('after');
  });

  it('starts with an empty shelf when storage never answers', async () => {
    mood = 'silent';
    const { save } = await fresh(), all = Promise.all([save.books(), save.settings(), save.get('last')]);
    await vi.advanceTimersByTimeAsync(20_000);
    expect(await all).toMatchObject([[], { volume: 0.9 }, undefined]);
  });

  it('takes a book out and in again', async () => {
    const a = await fresh();
    await a.save.putDrawing(drawing('d', 'a'));
    const text = await (await a.exportBook(book('a', 'Test'))).text();
    disk['books']!.clear(); disk['drawings']!.clear();
    const b = await fresh();
    expect((await b.importBook(text)).name).toBe('Test');
    await b.importBook(text);
    expect(await b.save.books()).toHaveLength(1);
    expect(disk['drawings']!.size).toBe(1);
  });

  it('refuses what is not a book', async () => {
    const { importBook } = await fresh();
    for (const bad of ['', '{}', 'null', '{"format":"dagmar-book","version":2,"book":{"id":"a"},"drawings":[]}', '{"format":"dagmar-book","version":1,"book":{},"drawings":[]}']) await expect(importBook(bad)).rejects.toThrow();
    expect(disk['books']!.size).toBe(0);
  });
});
