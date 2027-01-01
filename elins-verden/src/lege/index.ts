import type { G } from '../engine/scene';
import type { Line } from '../lines';
import type { Game } from '../scenes/game';
import type { GameId, LegId } from '../store';
import { lege as rim } from './rim';
import { lege as lyd } from './lyd';
import { lege as skriv } from './skriv';
import { lege as tal } from './tal';
import { lege as killing } from './killing';
import { lege as perler } from './perler';
import { lege as vej } from './vej';
import { lege as helt } from './helt';
import { lege as venner } from './venner';
import { lege as pusle } from './pusle';

/** Et spil på et af de ti steder. */
export interface Leg {
  id: LegId;
  spil: new (w: number, h: number) => Game;
  /** Navnet, som Dryp siger det i vælgeren. */
  navn: Line;
  /** Det, spillet øver, til de voksnes oversigt. */
  oever: string;
  /** Billedet på kortet: ca. 260 × 260 med origo i midten, klippet til af kortet. Må gerne røre på sig. */
  kort: (g: G, t: number) => void;
}
export const LEGE: Record<GameId, Leg[]> = { rim, lyd, skriv, tal, killing, perler, vej, helt, venner, pusle };
export const ALLE = Object.fromEntries(Object.values(LEGE).flat().map((l) => [l.id, l])) as Record<LegId, Leg>;
