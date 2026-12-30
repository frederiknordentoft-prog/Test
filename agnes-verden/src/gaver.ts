import type { G } from './engine/scene';
import type { Line } from './lines';
import { store, type GameId } from './store';

/**
 * Gaver er ting, der åbner sig efterhånden: en ny ingrediens, en ny gæst, nyt tøj, en ny sang.
 * Hvert sted lægger sine i src/gaver/<sted>.ts med `export default [...]`. Efter hvert spil pakker Agnes én ud.
 */
export interface Gave {
  id: string; sted: GameId | 'hub';
  /** Tegner tingen omkring (0, 0), ca. 170 × 170. */
  tegn: (g: G, t: number) => void;
  /** Siges, når den er pakket ud: "En regnbuegulerod! Den ligger i køkkenet." */
  line: Line;
}
const filer = import.meta.glob('./gaver/*.ts', { eager: true, import: 'default' }) as Record<string, Gave[]>;
export const GAVER: Gave[] = Object.values(filer).flat();
/** Har hun fået den? Ting, der ikke er gaver, er altid til at bruge. */
export const har = (id: string) => store.ting.includes(id) || !GAVER.some((g) => g.id === id);
/** Næste gave: halvdelen af gangene til det sted, hun lige har leget, ellers et sted, hun ikke lige har fået noget fra. */
export function naeste(her?: Gave['sted']): Gave | null {
  const l = GAVER.filter((g) => !store.ting.includes(g.id)), sidst = GAVER.find((g) => g.id === store.ting.at(-1))?.sted, h = Math.random() < 0.5 ? l.filter((g) => g.sted === her) : [], b = l.filter((g) => g.sted !== sidst), v = h.length ? h : b.length ? b : l;
  return v[Math.floor(Math.random() * v.length)] ?? null;
}
