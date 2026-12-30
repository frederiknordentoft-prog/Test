import { nyt, save, store } from '../store';
import { pick } from '../engine/util';

/** Opgavetyper med det trin, de begynder og slutter på. */
export type Typer<T extends string> = Record<T, [fra: number, til: number]>;
/** Til afprøvning: ?test&type=opskrift tvinger én slags opgave igennem. */
export const proev = (navn: string) => (/[?&]test/.test(location.search) ? new URLSearchParams(location.search).get(navn) : null);
const tvang = proev('type');
export function opgave<T extends string>(spil: string, typer: Typer<T>, trin: number): T {
  if (tvang && tvang in typer) return tvang as T;
  return nyt(spil + '.type', (Object.keys(typer) as T[]).filter((k) => trin >= typer[k][0] && trin <= typer[k][1]));
}
/** Som nyt(), men det, hun aldrig har mødt (fx noget fra en ny gave), kommer først. */
export function frisk<T extends string>(navn: string, valg: readonly T[]): T {
  const set = store.brugt[navn] ?? [], ny = valg.filter((k) => !set.includes(k));
  if (!set.length || !ny.length) return nyt(navn, valg);
  const v = pick(ny); store.brugt[navn] = [...set, v]; save(); return v;
}
