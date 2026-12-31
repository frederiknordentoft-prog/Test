import type { Scene } from './engine/scene';
import type { FigId } from './art/figures';
import type { Env, GameId, LegId } from './store';
type Make = () => Scene;
/** Alle veje mellem scenerne. Udfyldes i main.ts, så scenerne ikke importerer hinanden. Brug: go(nav.hub, x, y). */
export const nav = {} as {
  hub: Make;
  /** Vælgeren med stedets spil. */
  valg: (id: GameId) => Make;
  game: (leg: LegId) => Make;
  /** Et miljø i Legelandet, evt. med en ny figur i hånden (ref: 'fig:…', 'pony:…' eller 'tegn:…'). */
  room: (env: Env, ref?: string) => Make;
  play: (id: 'papir' | 'pony' | 'rap' | 'bog') => Make;
};
/** Hvor hubben sidst stod, så barnet kommer tilbage til samme sted. */
export const memory = { camX: -1, last: null as string | null, bloom: false };
export type { FigId };
