/** Alt gemmes kun på denne iPad. localStorage til små ting, IndexedDB til sang og tegninger. */
export const GAMES = ['puslespil', 'gaard', 'tog', 'musik', 'farver', 'toj', 'bjorne', 'mal', 'kage', 'koekken'] as const;
export type GameId = (typeof GAMES)[number];

/** En pony eller enhjørning. Tegnes af pony() i art/pony.ts. */
export interface PonySpec {
  body: string; mane: string; mane2?: string;
  style?: 'boelge' | 'fletning' | 'kort' | 'lang';
  pattern?: 'ingen' | 'pletter' | 'stjerner' | 'hjerter' | 'striber';
  horn?: boolean; wings?: boolean; cape?: string; crown?: boolean; bow?: string; sparkle?: boolean;
}
/** Alle spil har otte trin. Nye begynder på START; 1 og 2 er til den, der har brug for hjælp. */
export const TOP = 8, START = 3;

const KEY = 'agnes-verden-v1';
const defaults = {
  music: true, voice: true,
  /** Minutter pr. gang; 0 = ingen grænse. */
  limit: 0,
  /** Hvornår Agnes faldt i søvn (ms), 0 = vågen. */
  asleepAt: 0,
  /** Brugt legetid, og hvornår den blev noteret. */
  spillet: { sek: 0, at: 0 },
  flowers: 0,
  hair: '#8a5a3b', skin: '#ffd9bd', dress: '#ff6b8e',
  level: {} as Partial<Record<GameId, number>>,
  streak: {} as Partial<Record<GameId, number>>,
  plays: {} as Partial<Record<GameId, number>>,
  /** Dataudgave. 2 = otte trin i stedet for fire. */
  ver: 0,
  /** Spil, hvor hun har lavet sin første fejl. Indtil da stiger hun ét trin for hver fejlfri opgave. */
  varm: {} as Partial<Record<GameId, boolean>>,
  /** To svære opgaver i træk giver et lettere trin. */
  tung: {} as Partial<Record<GameId, number>>,
  /** Hemmeligheder, hun har fundet, og gaver, hun har fået (gaver.ts). */
  hem: [] as string[], ting: [] as string[],
  /** Det senest brugte pr. slags, så intet kommer igen for tidligt (nyt()). */
  brugt: {} as Record<string, string[]>,
  /** Fri plads til de enkelte steder: brug eget navn som nøgle. */
  eget: {} as Record<string, unknown>,
};
export type Store = typeof defaults;
function load(): Store {
  const v = structuredClone(defaults); let g: Record<string, unknown> = {}; try { g = JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}; } catch { /* ødelagt lager: begynd forfra */ }
  // Kun felter af den rigtige slags kommer med, så et ødelagt lager aldrig kan stoppe spillet
  for (const [k, std] of Object.entries(defaults)) { const n = g[k]; if (n !== null && typeof n === typeof std && Array.isArray(n) === Array.isArray(std)) (v as Record<string, unknown>)[k] = n; }
  if (v.ver < 2) { for (const g of Object.keys(v.level) as GameId[]) v.level[g] = Math.min(6, Math.max(START, v.level[g]! + 2)); v.streak = {}; v.ver = 2; } // de gamle fire trin svarer til 1-4 nu
  for (const k of Object.keys(v.level) as GameId[]) v.level[k] = Math.min(TOP, Math.max(1, Math.round(Number(v.level[k])) || START));
  return v;
}
export const store: Store = load();
export function save() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* fuldt lager: spillet kører videre */ } }
export function resetProgress() { Object.assign(store, { flowers: 0, level: {}, streak: {}, plays: {}, varm: {}, tung: {}, hem: [], ting: [], brugt: {}, eget: {} }); save(); }

export const levelOf = (g: GameId) => store.level[g] ?? START;
/**
 * Efter hver opgave. Opvarmning: indtil den første fejl stiger hun hver gang op til trin 6. Derefter skal der need fejlfri i træk til, og tre til trin 7 og 8.
 * Tre fejl i én opgave eller to svære i træk gør det lettere. Returnerer ændringen (-1, 0 eller 1).
 */
export function learn(g: GameId, mistakes: number, max = TOP, need = 2, helped = false): number {
  const l = levelOf(g), flot = !mistakes && !helped, s = flot ? (store.streak[g] ?? 0) + 1 : 0; let n = l;
  store.tung[g] = mistakes >= 2 ? (store.tung[g] ?? 0) + 1 : 0; store.streak[g] = s;
  if (s >= (l >= 6 ? need + 1 : store.varm[g] ? need : 1) && l < max) { n++; store.streak[g] = 0; }
  if (l > 1 && (mistakes >= 3 || store.tung[g]! >= 2)) { n--; store.tung[g] = 0; }
  if (mistakes) store.varm[g] = true;
  store.level[g] = n; save(); return n - l;
}
/** Vælger noget, der ikke har været brugt for nylig, heller ikke sidst hun spillede. navn er fx 'puslespil.motiv'. */
export function nyt<T extends string>(navn: string, valg: readonly T[], husk = Math.floor(valg.length * 0.6)): T {
  const f = (store.brugt[navn] ?? []).filter((k) => valg.includes(k as T)), fri = valg.filter((k) => !f.slice(-Math.min(husk, valg.length - 1)).includes(k)), v = (fri.length ? fri : valg)[Math.floor(Math.random() * (fri.length || valg.length))];
  store.brugt[navn] = [...f.filter((k) => k !== v), v]; save(); return v;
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
  } catch { dbp = null; return undefined; } // Safari kan tabe forbindelsen i baggrunden: åbn en ny næste gang
}
// ArrayBuffer i stedet for Blob: Safari har haft fejl med Blobs i IndexedDB.
export const getSong = () => op<ArrayBuffer>('kv', 'readonly', (s) => s.get('song'));
export const setSong = (b: ArrayBuffer | null) => op('kv', 'readwrite', (s) => (b ? s.put(b, 'song') : s.delete('song')) as IDBRequest);
export async function addDrawing(b: ArrayBuffer) {
  await op('drawings', 'readwrite', (s) => s.add(b));
  const keys = (await op('drawings', 'readonly', (s) => s.getAllKeys())) ?? [];
  if (keys.length > 40) await op('drawings', 'readwrite', (s) => s.delete(keys[0]) as IDBRequest);
}
/** Kun den nyeste, til staffeliet i verdenen. */
export async function nyesteTegning() { const k = (await op('drawings', 'readonly', (s) => s.getAllKeys())) ?? []; return k.length ? op<ArrayBuffer>('drawings', 'readonly', (s) => s.get(k[k.length - 1])) : undefined; }
export async function drawings(): Promise<{ key: IDBValidKey; data: ArrayBuffer }[]> {
  const [k, v] = await Promise.all([op('drawings', 'readonly', (s) => s.getAllKeys()), op<ArrayBuffer[]>('drawings', 'readonly', (s) => s.getAll())]);
  return (k ?? []).map((key, i) => ({ key, data: v![i] })).reverse();
}
export const deleteDrawing = (k: IDBValidKey) => op('drawings', 'readwrite', (s) => s.delete(k) as IDBRequest);
