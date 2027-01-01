/** Alt gemmes kun på denne iPad. localStorage til små ting, IndexedDB til sang, tegninger, raps og film. */
import type { FigId } from './art/figures';
import type { WordId } from './words';

export const GAMES = ['rim', 'lyd', 'skriv', 'tal', 'killing', 'perler', 'vej', 'helt', 'venner', 'pusle'] as const;
export type GameId = (typeof GAMES)[number];
/** Et spil inde på et af de ti steder: 'rim' er stedets første, 'rim.vers' et af de andre. Hvert har sit eget niveau. */
export type LegId = GameId | `${GameId}.${string}`;
/** Højeste niveau i alle spil. */
export const TOP = 8;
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
/** Noget, Elin selv har lavet i et opgavespil. Det flytter ind i Legelandet. Tegnes og måles i art/made.ts. */
export type Making =
  | { k: 'kaede'; beads: number[] }          // Smykkeskrinet: kæden, som hun lagde den
  | { k: 'skilt'; text: string }             // Tryllestaven: ordet på et træskilt
  | { k: 'is'; words: WordId[] }             // Rimslottet: isskulpturen
  | { k: 'ballon'; letter: string }          // Dragens lyde: en ballon med bogstavet
  | { k: 'sten'; n: number }                 // Kapløbet: en regnbuesten med tallet, man kan hoppe på
  | { k: 'kurv'; furs: number[] }            // Killingerne: kurven med dem, hun talte
  | { k: 'glas'; stars: number }             // Enhjørningens vej: stjerneglasset, der lyser om natten
  | { k: 'signal'; who: string; thing: string; c: string } // Heltene: lyskasteren, der tegner heltens tegn på himlen
  | { k: 'foto'; who: string }               // Vennerne: et billede af krammet
  | { k: 'puslespil'; motiv: string; n: number; m: number }; // Puslebordet: billedet, hun samlede, i n × m brikker (art/motiv.ts)
export type Made = Making & { id: number };
/** En ting i et miljø. ref: 'lavet:<id>', 'fig:<FigId>', 'ord:<WordId>', 'pony:<nr>' eller 'tegn:<nøgle>'. */
export interface Placed { ref: string; x: number; y: number; s: number; flip: boolean }
export interface Room {
  items: Placed[]; time: 'dag' | 'nat'; weather: 'sol' | 'sne' | 'regnbue';
  /** Dem, der er på vej ind: ting, hun har lavet, og nye venner. De kommer, næste gang hun er i rummet. */
  ind?: string[];
  /** Kulissens steder, som de blev efterladt: bit 0 er åben/tændt, resten er stedets eget tal. Mangler det, er rummet fra før stederne. */
  steder?: Record<string, number>;
  /** Dagen, hvor barnet sidst var her, og den lille nyhed, der ligger og venter fra den dag. */
  dag?: string; nyt?: string;
}

const KEY = 'elins-verden-v1';
const defaults = {
  music: true, voice: true, mic: true,
  /** Minutter pr. gang; 0 = ingen grænse. */
  limit: 0, asleepAt: 0, spillet: { sek: 0, at: 0 },
  hair: '#d9a35c', skin: '#ffd9bd', dress: '#9b6bdf',
  /** Hvilket dyr Guli-bas er. Vælges af de voksne. */
  guli: 'bamse' as 'bamse' | 'kanin' | 'kat' | 'and',
  /** Ord til tryllestaven, som familien selv har skrevet (store bogstaver). */
  ownWords: [] as string[],
  level: {} as Partial<Record<LegId, number>>,
  streak: {} as Partial<Record<LegId, number>>,
  plays: {} as Partial<Record<LegId | PlayId, number>>,
  tries: {} as Partial<Record<LegId, number>>, clean: {} as Partial<Record<LegId, number>>,
  /** Det senest brugte pr. slags, så intet kommer igen for tidligt (nyt()). */
  brugt: {} as Record<string, string[]>,
  figs: ['elin', 'guli', 'dryp', 'pony'] as FigId[],
  stickers: ['sol', 'blomst', 'hjerte', 'stjerne', 'ballon', 'is'] as WordId[],
  /** Figuren, barnet har peget på i samlebogen. */
  wish: null as FigId | null,
  fresh: [] as FigId[],
  ponies: [] as PonySpec[],
  rooms: {} as Partial<Record<Env, Room>>,
  games: 0, hideAt: 0,
  /** Ponyen på drejeskiven i salonen, som den så ud sidst. */
  draft: null as PonySpec | null,
  /** Det, hun har lavet i opgaverne (ældste først), og næste nummer. */
  made: [] as Made[], madeNo: 1,
  /** Puslespillet, hun ikke er færdig med (games/pusle.ts). Ligger fremme resten af dagen. */
  pusle: null as null | { dag: string; motiv: string; type: string; n: number; m: number; froe: number; spor: boolean; gaester: number; gm: string; vend: number; runde: number; fast: number[] },
};
export type Store = typeof defaults;
function load(): Store {
  try { return { ...structuredClone(defaults), ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { return structuredClone(defaults); }
}
export const store: Store = load();
export function save() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* fuldt lager: spillet kører videre */ } }
/** Beder noget nyt om at flytte ind i sit miljø. */
export function flytInd(env: Env, ref: string) { const r = (store.rooms[env] ??= { items: [], time: 'dag', weather: 'sol' }); if (!r.items.some((p) => p.ref === ref)) r.ind = [...new Set([...(r.ind ?? []), ref])]; save(); }
export function resetProgress() { const d = structuredClone(defaults); for (const k of ['level', 'streak', 'plays', 'tries', 'clean', 'figs', 'stickers', 'wish', 'fresh', 'rooms', 'ponies', 'games', 'hideAt', 'made', 'draft', 'brugt', 'pusle'] as const) (store as any)[k] = d[k]; save(); }

/** Besøg på et sted, alle stedets spil talt med. */
export const besoeg = (p: string) => Object.entries(store.plays).reduce((n, [k, v]) => n + (k === p || k.startsWith(p + '.') ? v! : 0), 0);
export const levelOf = (g: LegId) => store.level[g] ?? 1;
/** need fejlfri opgaver i træk → sværere. Mange fejl → lettere. Fik barnet hjælp af hånden, tæller opgaven hverken for eller imod: at tænke sig om er ikke en fejl. */
export function learn(g: LegId, mistakes: number, max: number, need = 2, helped = false) {
  const s = mistakes ? 0 : (store.streak[g] ?? 0) + (helped ? 0 : 1);
  let l = levelOf(g);
  store.streak[g] = s; store.tries[g] = (store.tries[g] ?? 0) + 1; if (!mistakes && !helped) store.clean[g] = (store.clean[g] ?? 0) + 1;
  if (s >= need && l < max) { l++; store.streak[g] = 0; }
  if (mistakes >= 3 && l > 1) l--;
  store.level[g] = l;
  save();
}
/** Vælger noget, der ikke har været brugt for nylig, heller ikke sidst hun spillede. navn er fx 'rim.vers'. */
export function nyt<T extends string>(navn: string, valg: readonly T[], husk = Math.floor(valg.length * 0.6)): T {
  const f = (store.brugt[navn] ?? []).filter((k) => valg.includes(k as T)), fri = valg.filter((k) => !f.slice(-Math.min(husk, valg.length - 1)).includes(k) || valg.length < 2), v = fri[Math.floor(Math.random() * fri.length)];
  store.brugt[navn] = [...(store.brugt[navn] ?? []).filter((k) => k !== v), v].slice(-80); save(); return v;
}
/** Opgavetyper med det niveau, de begynder og slutter på. */
export type Typer<T extends string> = Record<T, [fra: number, til: number]>;
/** Vælger en slags opgave, der passer til niveauet og ikke lige har været der. ?test&type=… tvinger én igennem. */
export function opgave<T extends string>(leg: LegId, typer: Typer<T>, niveau: number): T {
  const q = new URLSearchParams(location.search), t = q.has('test') ? q.get('type') : null; if (t && t in typer) return t as T;
  return nyt(leg + '.type', (Object.keys(typer) as T[]).filter((k) => niveau >= typer[k][0] && niveau <= typer[k][1]));
}
export function addSticker(w: WordId) { if (store.stickers.includes(w)) return false; store.stickers.push(w); save(); return true; }
export function addFig(f: FigId) { if (store.figs.includes(f)) return false; store.figs.push(f); store.fresh.push(f); if (store.wish === f) store.wish = null; save(); return true; }

/** Gemmer det, hun har lavet. Kun ting, der ikke står fremme i et rum, må forsvinde, og først når der er mange. */
export function addMade(m: Making): Made {
  const v = { ...m, id: store.madeNo++ } as Made; store.made.push(v);
  if (store.made.length > 60) { const used = new Set(Object.values(store.rooms).flatMap((r) => [...r!.items.map((p) => p.ref), ...(r!.ind ?? [])])), i = store.made.findIndex((o) => !used.has('lavet:' + o.id)); if (i >= 0 && i < store.made.length - 1) store.made.splice(i, 1); }
  save(); return v;
}

// ---- IndexedDB ----
type Shelf = 'kv' | 'tegn' | 'rap' | 'film';
let dbp: Promise<IDBDatabase> | null = null, lagerOk = true;
const db = () => (dbp ??= new Promise((res, rej) => {
  const r = indexedDB.open('elins-verden', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('kv'); for (const s of ['tegn', 'rap', 'film']) r.result.createObjectStore(s, { autoIncrement: true }); };
  r.onsuccess = () => { r.result.onclose = () => { dbp = null; }; res(r.result); }; r.onerror = () => rej(r.error);
}));
async function op<T>(name: Shelf, mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> {
  // Safari kan miste forbindelsen til lageret. Så åbnes en ny, og der prøves én gang til
  for (let i = 0; i < 2; i++) try {
    const s = (await db()).transaction(name, mode).objectStore(name), v = await new Promise<T>((res, rej) => { const r = f(s); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    lagerOk = true; return v;
  } catch { dbp = null; }
  lagerOk = false; return undefined;
}
// ArrayBuffer i stedet for Blob: Safari har haft fejl med Blobs i IndexedDB.
export const getSong = () => op<ArrayBuffer>('kv', 'readonly', (s) => s.get('song'));
/** Tegningen, der ikke er færdig endnu, så den overlever, at iPad'en lukker appen. */
export interface Sketch { png: ArrayBuffer | null; glit: unknown[]; eyes: unknown[]; pw: number; ph: number }
export const getSketch = () => op<Sketch>('kv', 'readonly', (s) => s.get('ark'));
export const setSketch = (v: Sketch) => op('kv', 'readwrite', (s) => s.put(v, 'ark') as IDBRequest);
export const setSong = (b: ArrayBuffer | null) => op('kv', 'readwrite', (s) => (b ? s.put(b, 'song') : s.delete('song')) as IDBRequest);

/** En hylde: gemmer højst `max` ting og rydder den ældste ud, men aldrig noget med hjerte på eller noget, der er i brug. T skal kunne klones (ArrayBuffer, tal, tekst). */
export function shelf<T extends { fav?: boolean }>(name: 'tegn' | 'rap' | 'film', max: number, used: (key: number) => boolean = () => false) {
  return {
    async add(v: T): Promise<number | undefined> {
      const key = await op('' + name as Shelf, 'readwrite', (s) => s.add(v)) as number | undefined;
      const keys = (await op(name, 'readonly', (s) => s.getAllKeys())) ?? [];
      for (let i = 0, n = keys.length; i < keys.length - 1 && n > max; i++) {
        const k = keys[i] as number; if (used(k) || (await op<T>(name, 'readonly', (s) => s.get(k)))?.fav) continue;
        await op(name, 'readwrite', (s) => s.delete(k) as IDBRequest); n--;
      }
      return key;
    },
    get: (k: number) => op<T>(name, 'readonly', (s) => s.get(k)),
    /** Svarede lageret sidst? Er den falsk, betyder en tom liste ikke, at hylden er tom. */
    ok: true,
    /** Nyeste først. */
    async all(): Promise<{ key: number; v: T }[]> {
      const [k, v] = await Promise.all([op(name, 'readonly', (s) => s.getAllKeys()), op<T[]>(name, 'readonly', (s) => s.getAll())]); this.ok = !!k && !!v && lagerOk;
      if (!k || !v) return [];
      return (k ?? []).map((key, i) => ({ key: key as number, v: v![i] })).reverse();
    },
    remove: (k: number) => op(name, 'readwrite', (s) => s.delete(k) as IDBRequest),
    /** Retter en ting på hylden, fx hjertet, uden at den skifter plads. */
    put: (k: number, v: T) => op(name, 'readwrite', (s) => s.put(v, k) as IDBRequest),
  };
}
/** En tegning: PNG med gennemsigtig baggrund, beskåret, og størrelsen i billedpunkter. */
export interface Drawing { png: ArrayBuffer; w: number; h: number; fav?: boolean }
/** Lyd som 16-bit mono PCM. */
export interface Sound { pcm: ArrayBuffer; rate: number }
export interface Rap { beat: number; lines: string[]; voice: Sound | null; fx: string; fav?: boolean }
/** En film: replik-lyd og bevægelserne (tid i sekunder). */
export interface Film { env: Env; time: Room['time']; weather: Room['weather']; start: Placed[]; moves: { t: number; i: number; x: number; y: number; s: number; flip: boolean; tap?: boolean; add?: string; gone?: boolean }[]; dur: number; voice: Sound | null; fav?: boolean }
export const drawings = shelf<Drawing>('tegn', 60, (k) => Object.values(store.rooms).some((r) => r!.items.some((i) => i.ref === 'tegn:' + k)) || store.made.some((m) => m.k === 'puslespil' && m.motiv === 'tegn:' + k) || store.pusle?.motiv === 'tegn:' + k);
export const raps = shelf<Rap>('rap', 16);
export const films = shelf<Film>('film', 10);
