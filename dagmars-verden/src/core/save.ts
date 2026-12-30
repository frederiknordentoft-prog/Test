import type { Backup, Book, Drawing, Settings } from './types';

// Three object stores, no library. Every write is its own transaction, so an interrupted session loses nothing that was saved.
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
      // iOS can drop the connection in the background; reopen on the next call.
      r.result.onclose = () => { dbp = null; };
      r.result.onversionchange = () => { r.result.close(); dbp = null; };
      res(r.result);
    };
    r.onerror = () => { dbp = null; rej(r.error); };
  }));
}
async function run<T>(store: string, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const attempt = async () => {
    const t = (await db()).transaction(store, mode);
    const req = fn(t.objectStore(store));
    return new Promise<T>((res, rej) => {
      t.oncomplete = () => res(req.result);
      t.onerror = t.onabort = () => rej(t.error);
    });
  };
  try { return await attempt(); } catch { dbp = null; return attempt(); }
}

export const save = {
  persist: () => navigator.storage?.persist?.().catch(() => false),
  books: () => run<Book[]>('books', 'readonly', (s) => s.getAll()).then((b) => b.sort((x, y) => x.createdAt.localeCompare(y.createdAt))),
  putBook: (b: Book) => run('books', 'readwrite', (s) => s.put(b)),
  drawings: (bookId: string) => run<Drawing[]>('drawings', 'readonly', (s) => s.index('book').getAll(bookId))
    .then((d) => d.sort((x, y) => x.createdAt.localeCompare(y.createdAt))),
  putDrawing: (d: Drawing) => run('drawings', 'readwrite', (s) => s.put(d)),
  settings: async (): Promise<Settings> => ({
    volume: 0.9, music: 0.8, reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
    ...(await run<Partial<Settings> | undefined>('kv', 'readonly', (s) => s.get('settings'))),
  }),
  putSettings: (v: Settings) => run('kv', 'readwrite', (s) => s.put(v, 'settings')),
  get: <T>(key: string) => run<T | undefined>('kv', 'readonly', (s) => s.get(key)),
  set: (key: string, v: unknown) => run('kv', 'readwrite', (s) => s.put(v, key)),
};

export async function exportBook(book: Book): Promise<Blob> {
  const data: Backup = { format: 'dagmar-book', version: 1, book, drawings: await save.drawings(book.id) };
  return new Blob([JSON.stringify(data)], { type: 'application/json' });
}
/** Throws on anything that is not a backup. Importing the same book twice overwrites it. */
export async function importBook(text: string): Promise<Book> {
  const d = JSON.parse(text) as Backup;
  if (d.format !== 'dagmar-book' || d.version !== 1 || !d.book?.id || !Array.isArray(d.drawings)) throw new Error('Ikke en bog');
  for (const dr of d.drawings) await save.putDrawing(dr);
  await save.putBook(d.book);
  return d.book;
}
