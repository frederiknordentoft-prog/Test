/** Alt gemmes kun på denne iPad. localStorage til små ting, IndexedDB til sang og tegninger. */
export const GAMES = ['puslespil', 'gaard', 'tog', 'musik', 'farver', 'toj', 'bjorne', 'mal', 'kage'] as const;
export type GameId = (typeof GAMES)[number];

const KEY = 'agnes-verden-v1';
const defaults = {
  music: true, voice: true,
  /** Minutter pr. gang; 0 = ingen grænse. */
  limit: 0,
  /** Hvornår Agnes faldt i søvn (ms), 0 = vågen. */
  asleepAt: 0,
  flowers: 0,
  hair: '#8a5a3b', skin: '#ffd9bd', dress: '#ff6b8e',
  level: {} as Partial<Record<GameId, number>>,
  streak: {} as Partial<Record<GameId, number>>,
  plays: {} as Partial<Record<GameId, number>>,
};
export type Store = typeof defaults;
function load(): Store {
  try { return { ...structuredClone(defaults), ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { return structuredClone(defaults); }
}
export const store: Store = load();
export function save() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* fuldt lager: spillet kører videre */ } }
export function resetProgress() { Object.assign(store, { flowers: 0, level: {}, streak: {}, plays: {} }); save(); }

export const levelOf = (g: GameId) => store.level[g] ?? 1;
/** need fejlfri opgaver i træk → sværere. Mange fejl → lettere. */
export function learn(g: GameId, mistakes: number, max: number, need = 2) {
  const s = mistakes === 0 ? (store.streak[g] ?? 0) + 1 : 0;
  let l = levelOf(g);
  store.streak[g] = s;
  if (s >= need && l < max) { l++; store.streak[g] = 0; }
  if (mistakes >= 3 && l > 1) l--;
  store.level[g] = l;
  save();
}

let dbp: Promise<IDBDatabase> | null = null;
const db = () => (dbp ??= new Promise((res, rej) => {
  const r = indexedDB.open('agnes-verden', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('drawings', { autoIncrement: true }); };
  r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
}));
async function op<T>(name: string, mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> {
  try {
    const s = (await db()).transaction(name, mode).objectStore(name);
    return await new Promise((res, rej) => { const r = f(s); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  } catch { return undefined; }
}
// ArrayBuffer i stedet for Blob: Safari har haft fejl med Blobs i IndexedDB.
export const getSong = () => op<ArrayBuffer>('kv', 'readonly', (s) => s.get('song'));
export const setSong = (b: ArrayBuffer | null) => op('kv', 'readwrite', (s) => (b ? s.put(b, 'song') : s.delete('song')) as IDBRequest);
export async function addDrawing(b: ArrayBuffer) {
  await op('drawings', 'readwrite', (s) => s.add(b));
  const keys = (await op('drawings', 'readonly', (s) => s.getAllKeys())) ?? [];
  if (keys.length > 40) await op('drawings', 'readwrite', (s) => s.delete(keys[0]) as IDBRequest);
}
export async function drawings(): Promise<{ key: IDBValidKey; data: ArrayBuffer }[]> {
  const [k, v] = await Promise.all([op('drawings', 'readonly', (s) => s.getAllKeys()), op<ArrayBuffer[]>('drawings', 'readonly', (s) => s.getAll())]);
  return (k ?? []).map((key, i) => ({ key, data: v![i] })).reverse();
}
export const deleteDrawing = (k: IDBValidKey) => op('drawings', 'readwrite', (s) => s.delete(k) as IDBRequest);
