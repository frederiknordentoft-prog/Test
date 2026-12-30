import type { Backup, Book, Drawing, Settings } from './types';

// Three object stores, no library. iPadOS drops the connection now and then, mostly in the background: with an error, or by never answering.
// So everything has a time limit and is tried again, and what could not be stored is kept and goes along with the next write.
type StoreName = 'books' | 'drawings' | 'kv';
const STORES: StoreName[] = ['books', 'drawings', 'kv'];
const ANSWER_MS = 4000, RETRY_AFTER = [60, 600], TRY_AGAIN_MS = 5000;

let dbp: Promise<IDBDatabase> | null = null;
function db(): Promise<IDBDatabase> {
  return (dbp ??= new Promise((res, rej) => {
    const r = indexedDB.open('dagmars-verden', 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore('books', { keyPath: 'id' });
      r.result.createObjectStore('drawings', { keyPath: 'id' }).createIndex('book', 'bookId');
      r.result.createObjectStore('kv');
    };
    r.onsuccess = () => {
      r.result.onclose = () => { dbp = null; };
      r.result.onversionchange = () => { r.result.close(); dbp = null; };
      res(r.result);
    };
    r.onerror = () => rej(r.error);
  }));
}
function reopen() {
  dbp?.then((d) => d.close(), () => {});
  dbp = null;
}
const limit = <T>(p: Promise<T>) => new Promise<T>((res, rej) => {
  const t = setTimeout(() => rej(new Error('IndexedDB svarer ikke')), ANSWER_MS);
  p.then(res, rej).finally(() => clearTimeout(t));
});

async function run<T>(mode: IDBTransactionMode, work: (t: IDBTransaction) => IDBRequest<T> | void): Promise<T> {
  const attempt = async () => {
    const t = (await db()).transaction(STORES, mode), req = work(t);
    return new Promise<T>((res, rej) => {
      t.oncomplete = () => res(req?.result as T);
      t.onerror = t.onabort = () => rej(t.error ?? req?.error);
    });
  };
  for (const wait of RETRY_AFTER) {
    try { return await limit(attempt()); } catch { reopen(); await new Promise((r) => setTimeout(r, wait)); }
  }
  try { return await limit(attempt()); } catch (e) { reopen(); throw e; }
}

type Entry = { store: StoreName; key: string; value: unknown };
/** Everything read or written since the start, and the part of it that storage has not confirmed. */
const known = new Map<string, Entry>(), unsaved = new Map<string, Entry>();
let retry = 0;
const idOf = (store: StoreName, key: string) => `${store}/${key}`;

async function flush(): Promise<void> {
  // All in one transaction: a drawing can never be missing while its draft is already gone.
  const batch = [...unsaved];
  if (!batch.length) return;
  try {
    await run('readwrite', (t) => { for (const [, e] of batch) if (e.store === 'kv') t.objectStore('kv').put(e.value, e.key); else t.objectStore(e.store).put(e.value); });
    for (const [id, e] of batch) if (unsaved.get(id) === e) unsaved.delete(id);
  } catch {
    clearTimeout(retry);
    retry = setTimeout(() => void flush(), TRY_AGAIN_MS) as unknown as number;
  }
}
/** Never rejects. Resolves when it is stored, or when storage has given up for now. */
function write(store: StoreName, key: string, value: unknown): Promise<void> {
  const id = idOf(store, key), e: Entry = { store, key, value };
  known.set(id, e);
  unsaved.delete(id); unsaved.set(id, e);
  return flush();
}
function learn(store: StoreName, key: string, value: unknown) { const id = idOf(store, key); if (!unsaved.has(id)) known.set(id, { store, key, value }); }

/** Never rejects. If storage does not answer, it is what this visit has seen. */
async function list<T extends { id: string; createdAt: string }>(store: 'books' | 'drawings', ask: (s: IDBObjectStore) => IDBRequest<T[]>, mine: (v: T) => boolean): Promise<T[]> {
  try { for (const v of await run('readonly', (t) => ask(t.objectStore(store)))) learn(store, v.id, v); } catch { /* what is known will do */ }
  return [...known.values()].filter((e) => e.store === store).map((e) => e.value as T).filter(mine)
    .sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
}
async function get<T>(key: string): Promise<T | undefined> {
  try { learn('kv', key, await run('readonly', (t) => t.objectStore('kv').get(key))); } catch { /* what is known will do */ }
  return known.get(idOf('kv', key))?.value as T | undefined;
}

export const save = {
  persist: () => navigator.storage?.persist?.().catch(() => false),
  books: () => list<Book>('books', (s) => s.getAll(), () => true),
  putBook: (b: Book) => write('books', b.id, b),
  drawings: (bookId: string) => list<Drawing>('drawings', (s) => s.index('book').getAll(bookId), (d) => d.bookId === bookId),
  putDrawing: (d: Drawing) => write('drawings', d.id, d),
  settings: async (): Promise<Settings> => ({
    volume: 0.9, music: 0.8, reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches, ...(await get<Partial<Settings>>('settings')),
  }),
  putSettings: (v: Settings) => write('kv', 'settings', v),
  get,
  set: (key: string, v: unknown) => write('kv', key, v),
};

export async function exportBook(book: Book): Promise<Blob> {
  const data: Backup = { format: 'dagmar-book', version: 1, book, drawings: await save.drawings(book.id) };
  return new Blob([JSON.stringify(data)], { type: 'application/json' });
}
/** Throws on anything that is not a backup. Importing the same book twice overwrites it. */
export async function importBook(text: string): Promise<Book> {
  const d = JSON.parse(text) as Backup;
  if (d?.format !== 'dagmar-book' || d.version !== 1 || typeof d.book?.id !== 'string' || !Array.isArray(d.drawings)) throw new Error('Ikke en bog');
  for (const dr of d.drawings) if (typeof dr?.id === 'string') void save.putDrawing({ ...dr, bookId: d.book.id });
  await save.putBook(d.book);
  return d.book;
}
