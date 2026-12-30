import { nyt } from '../store';
import { har } from '../gaver';
import { pick, sample, shuffle } from '../engine/util';
import { FARVE, GARDEROBE, MOENSTRE, toej, type Farve, type Plads, type Slags as Snit, type StedId, type Toej } from './garderobe';
import type { Moenster } from './stof';

/** Hvilket tøj bliver lagt på hylderne? Her bor sværhedsgraden. */
export const STEDID = [...new Set(GARDEROBE.flatMap((t) => t.til))];
export const til = (s: StedId) => GARDEROBE.filter((t) => t.til.includes(s));
/** Tøj, der godt kunne bruges alligevel. Det må aldrig stå som "forkert". */
const TVIVL: Partial<Record<StedId, string[]>> = {
  regn: ['waders', 'vinterstoevler', 'fiskehat', 'brandstoevler', 'brandjakke', 'vinterjakke', 'halstoerklaede', 'brandbukser', 'brandhjelm'], sne: ['heltehandsker', 'rumhandsker', 'gummistoevler', 'regnbukser', 'nathue', 'rumdragt', 'rumstoevler', 'waders', 'brandstoevler', 'brandbukser', 'laegehue', 'solbriller'],
  strand: ['badedragt', 'badering', 'svoemmebriller', 'svoemmefoedder', 'badehaette', 'shorts', 'fiskehat', 'kikkert', 'fiskestang', 'boldtroeje', 'pandebaand'], svoem: ['solbriller', 'sandaler', 'shorts', 'is', 'solhat', 'pandebaand'], seng: ['balletstroemper', 'boldstroemper', 'hue'], fest: ['tutu', 'diadem', 'sommerkjole', 'balletsko', 'balletbaand', 'is', 'heltemaske', 'paryk', 'roednaese', 'klovnesko', 'klovnedragt', 'pibekrave', 'solhat', 'balletstroemper'],
  brand: ['gummistoevler', 'waders', 'rumstoevler', 'heltehandsker', 'rumhandsker', 'vanter'], rum: ['heltehandsker', 'vanter', 'vinterstoevler', 'jernsko'], ballet: ['festkjole', 'laksko', 'butterfly', 'boldstroemper'], ridder: ['heltekappe', 'diadem', 'heltestoevler', 'brandstoevler', 'piratstoevler'], laege: ['heltehandsker', 'balletstroemper', 'boldstroemper'],
  pirat: ['boldstroemper', 'brandstoevler', 'fiskestang', 'ridderkappe', 'heltestoevler', 'waders'], cirkus: ['festhat', 'butterfly', 'balletbaand', 'festkjole', 'tutu', 'heltemaske', 'balletstroemper', 'laksko'], fisk: ['regnjakke', 'regnhat', 'gummistoevler', 'regnbukser', 'paraply', 'solhat', 'solbriller', 'kikkert', 'halstoerklaede', 'hue', 'vinterjakke', 'vinterstoevler', 'vanter', 'shorts', 'brandstoevler', 'sandaler'], kok: ['laksko', 'laegehue', 'kittel'], helt: ['ridderkappe', 'pandebaand', 'piratstoevler', 'brandstoevler', 'gummistoevler'], bold: ['solbriller'],
};
/** Steder, der ligner: herfra kommer de svære forkerte. */
const NAER: Record<StedId, StedId[]> = { regn: ['strand', 'svoem', 'bold'], sne: ['strand', 'bold', 'svoem'], strand: ['sne', 'regn', 'bold'], svoem: ['sne', 'fisk', 'regn'], seng: ['fest', 'laege', 'ballet'], fest: ['bold', 'kok', 'seng'], brand: ['ridder', 'rum', 'helt'], rum: ['brand', 'ridder', 'helt'], ballet: ['cirkus', 'bold', 'seng'], ridder: ['brand', 'rum', 'helt'], laege: ['kok', 'brand', 'fisk'], pirat: ['ridder', 'cirkus', 'helt'], cirkus: ['pirat', 'kok', 'ridder'], fisk: ['pirat', 'bold', 'kok'], kok: ['brand', 'laege', 'bold'], helt: ['pirat', 'bold', 'cirkus'], bold: ['ballet', 'kok', 'svoem'] };
export const nytSted = () => nyt('toj.sted', STEDID);
/** Forkert tøj til et sted. svaer: fra steder, der ligner, og helst på samme pladser som det rigtige. */
export function forkerte(s: StedId, n: number, svaer: boolean, pladser?: Plads[]): Toej[] {
  const nej = TVIVL[s] ?? [], ok = shuffle(GARDEROBE.filter((t) => t.til.length && !t.til.includes(s) && !nej.includes(t.id) && (!pladser || pladser.includes(t.plads)))), naer = ok.filter((t) => t.til.some((q) => NAER[s].includes(q))), kilde = svaer && naer.length >= n ? naer : ok, ud: Toej[] = [];
  for (const spred of [true, false]) for (const t of kilde) if (ud.length < n && !ud.includes(t) && !(spred && ud.some((o) => o.plads === t.plads))) ud.push(t); return ud;
}
/** Rigtigt tøj: én ting pr. plads, det vigtigste først. */
export function rigtige(s: StedId, n: number): Toej[] { const l = til(s), foerst = l.filter((t) => t.plads === 'krop' || t.plads === 'over' || t.plads === 'hoved'), rest = shuffle(l.filter((t) => !foerst.includes(t))); return [...foerst, ...rest].slice(0, Math.max(n, 2)); }

// ---- Mønstertøj ----
export const FARVER = Object.keys(FARVE) as Farve[];
export const lav = (s: Snit, f: Farve, m?: Moenster) => `${s}:${f}${m ? ':' + m : ''}`;
/** Varianter af ét stykke tøj. kun = hvad der må være anderledes. */
export function varianter(id: string, n: number, kun: 'farve' | 'moenster' | 'begge'): string[] {
  const [s, f, m] = id.split(':') as [Snit, Farve, Moenster | undefined], ud = new Set<string>(); for (let i = 0; ud.size < n && i < 80; i++) { const hvad = kun === 'begge' ? pick(['farve', 'moenster']) : kun, v = hvad === 'farve' ? lav(s, pick(FARVER.filter((q) => q !== f)), m) : lav(s, f, pick(MOENSTRE.filter((q) => q !== m))); if (v !== id) ud.add(v); } return [...ud];
}
/** Et helt sæt mønstertøj på forskellige pladser. */
export function saet(n: number): string[] { const sn = shuffle(['hue', 'sokker', 'halstoerklaede', 'vante'] as Snit[]).slice(0, Math.max(0, n - 1)); return [pick(['troeje', 'kjole'] as Snit[]), ...sn].slice(0, n).map((s) => lav(s, pick(FARVER), pick(MOENSTRE))); }
/** Alt, hun må bruge til karneval. Gavetøj kommer med, når det er pakket ud. */
export const karnevalstoej = () => shuffle([...GARDEROBE.filter((t) => !t.gave || har(t.gave)).map((t) => t.id), ...sample(['troeje', 'kjole', 'hue', 'sokker', 'stoevler'] as Snit[], 4).map((s) => lav(s, pick(FARVER), pick(MOENSTRE)))]);
export { toej };
