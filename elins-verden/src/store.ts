/** Alt gemmes kun på denne iPad. localStorage til små ting, IndexedDB til sang, tegninger, raps og film. */
import type { FigId } from './art/figures';
import type { WordId } from './words';

export const GAMES = ['rim', 'lyd', 'skriv', 'tal', 'killing', 'perler', 'vej', 'helt', 'venner'] as const;
export type GameId = (typeof GAMES)[number];
export const PLAYS = ['leg', 'papir', 'pony', 'rap', 'bog'] as const;
export type PlayId = (typeof PLAYS)[number];
export type PlaceId = GameId | PlayId;
export const ENVS = ['gaard', 'slot', 'is', 'skov', 'by'] as const;
export type Env = (typeof ENVS)[number];

/** En pony fra ponysalonen. Tegnes af pony() i art/pony.ts. */
export interface PonySpec {
  body: string; mane: string; mane2?: string;
  style?: 'boelge' | 'fletning' | 'kort' | 'lang';
  pattern?: 'ingen' | 'pletter' | 'stjerner' | 'hjerter' | 'striber';
  horn?: boolean; wings?: boolean; cape?: string; crown?: boolean; bow?: string; sparkle?: boolean;
}
/** En ting i et miljø. ref: 'fig:<FigId>', 'ord:<WordId>', 'pony:<nr>' eller 'tegn:<nøgle>'. */
export interface Placed { ref: string; x: number; y: number; s: number; flip: boolean }
export interface Room { items: Placed[]; time: 'dag' | 'nat'; weather: 'sol' | 'sne' | 'regnbue' }

const KEY = 'elins-verden-v1';
const defaults = {
  music: true, voice: true, mic: true,
  /** Minutter pr. gang; 0 = ingen grænse. */
  limit: 0, asleepAt: 0,
  hair: '#d9a35c', skin: '#ffd9bd', dress: '#9b6bdf',
  /** Hvilket dyr Guli-bas er. Vælges af de voksne. */
  guli: 'bamse' as 'bamse' | 'kanin' | 'kat' | 'and',
  /** Ord til tryllestaven, som familien selv har skrevet (store bogstaver). */
  ownWords: [] as string[],
  level: {} as Partial<Record<GameId, number>>,
  streak: {} as Partial<Record<GameId, number>>,
  plays: {} as Partial<Record<PlaceId, number>>,
  tries: {} as Partial<Record<GameId, number>>, clean: {} as Partial<Record<GameId, number>>,
  figs: ['elin', 'guli', 'dryp', 'pony'] as FigId[],
  stickers: ['sol', 'blomst', 'hjerte', 'stjerne', 'ballon', 'is'] as WordId[],
  /** Figuren, barnet har peget på i samlebogen. */
  wish: null as FigId | null,
  fresh: [] as FigId[],
  ponies: [] as PonySpec[],
  rooms: {} as Partial<Record<Env, Room>>,
  games: 0, hideAt: 0,
};
export type Store = typeof defaults;
function load(): Store {
  try { return { ...structuredClone(defaults), ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { return structuredClone(defaults); }
}
export const store: Store = load();
export function save() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* fuldt lager: spillet kører videre */ } }
export function resetProgress() { const d = structuredClone(defaults); for (const k of ['level', 'streak', 'plays', 'tries', 'clean', 'figs', 'stickers', 'wish', 'fresh', 'rooms', 'ponies', 'games', 'hideAt'] as const) (store as any)[k] = d[k]; save(); }

export const levelOf = (g: GameId) => store.level[g] ?? 1;
/** need fejlfri opgaver i træk → sværere. Mange fejl → lettere. */
export function learn(g: GameId, mistakes: number, max: number, need = 2) {
  const s = mistakes === 0 ? (store.streak[g] ?? 0) + 1 : 0;
  let l = levelOf(g);
  store.streak[g] = s; store.tries[g] = (store.tries[g] ?? 0) + 1; if (!mistakes) store.clean[g] = (store.clean[g] ?? 0) + 1;
  if (s >= need && l < max) { l++; store.streak[g] = 0; }
  if (mistakes >= 3 && l > 1) l--;
  store.level[g] = l;
  save();
}
export function addSticker(w: WordId) { if (store.stickers.includes(w)) return false; store.stickers.push(w); save(); return true; }
export function addFig(f: FigId) { if (store.figs.includes(f)) return false; store.figs.push(f); store.fresh.push(f); if (store.wish === f) store.wish = null; save(); return true; }

// ---- IndexedDB ----
type Shelf = 'kv' | 'tegn' | 'rap' | 'film';
let dbp: Promise<IDBDatabase> | null = null;
const db = () => (dbp ??= new Promise((res, rej) => {
  const r = indexedDB.open('elins-verden', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('kv'); for (const s of ['tegn', 'rap', 'film']) r.result.createObjectStore(s, { autoIncrement: true }); };
  r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
}));
async function op<T>(name: Shelf, mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> {
  try {
    const s = (await db()).transaction(name, mode).objectStore(name);
    return await new Promise((res, rej) => { const r = f(s); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  } catch { return undefined; }
}
// ArrayBuffer i stedet for Blob: Safari har haft fejl med Blobs i IndexedDB.
export const getSong = () => op<ArrayBuffer>('kv', 'readonly', (s) => s.get('song'));
export const setSong = (b: ArrayBuffer | null) => op('kv', 'readwrite', (s) => (b ? s.put(b, 'song') : s.delete('song')) as IDBRequest);

/** En hylde: gemmer højst `max` ting og smider den ældste ud. T skal kunne klones (ArrayBuffer, tal, tekst). */
export function shelf<T>(name: 'tegn' | 'rap' | 'film', max: number) {
  return {
    async add(v: T): Promise<number | undefined> {
      const key = await op('' + name as Shelf, 'readwrite', (s) => s.add(v)) as number | undefined;
      const keys = (await op(name, 'readonly', (s) => s.getAllKeys())) ?? [];
      if (keys.length > max) await op(name, 'readwrite', (s) => s.delete(keys[0]) as IDBRequest);
      return key;
    },
    get: (k: number) => op<T>(name, 'readonly', (s) => s.get(k)),
    /** Nyeste først. */
    async all(): Promise<{ key: number; v: T }[]> {
      const [k, v] = await Promise.all([op(name, 'readonly', (s) => s.getAllKeys()), op<T[]>(name, 'readonly', (s) => s.getAll())]);
      return (k ?? []).map((key, i) => ({ key: key as number, v: v![i] })).reverse();
    },
    remove: (k: number) => op(name, 'readwrite', (s) => s.delete(k) as IDBRequest),
  };
}
/** En tegning: PNG med gennemsigtig baggrund, beskåret, og størrelsen i billedpunkter. */
export interface Drawing { png: ArrayBuffer; w: number; h: number }
/** Lyd som 16-bit mono PCM. */
export interface Sound { pcm: ArrayBuffer; rate: number }
export interface Rap { beat: number; lines: string[]; voice: Sound | null; fx: string }
/** En film: replik-lyd og bevægelserne (tid i sekunder). */
export interface Film { env: Env; time: Room['time']; weather: Room['weather']; start: Placed[]; moves: { t: number; i: number; x: number; y: number; s: number; flip: boolean; tap?: boolean; add?: string; gone?: boolean }[]; dur: number; voice: Sound | null }
export const drawings = shelf<Drawing>('tegn', 30);
export const raps = shelf<Rap>('rap', 12);
export const films = shelf<Film>('film', 8);
