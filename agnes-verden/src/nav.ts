import type { Scene } from './engine/scene';
import type { GameId } from './store';
type Make = () => Scene;
/** Alle veje mellem scenerne. Udfyldes i main.ts, så scenerne ikke importerer hinanden. Brug: go(nav.hub, x, y). */
export const nav = {} as { hub: Make; game: (id: GameId) => Make; /** Bogen med hemmeligheder. */ bog: Make };
/** Hvilken skærm hubben sidst stod på, og om en blomst er på vej op. */
export const memory = { skaerm: -1, last: null as GameId | null, bloom: false };
