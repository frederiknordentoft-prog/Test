import type { Leg } from '.';
import { landmark } from '../art/places';
import { Killing } from '../games/killing';

/** Stedets spil, i den rækkefølge de står i vælgeren. */
export const lege: Leg[] = [
  { id: 'killing', spil: Killing, navn: 'valg.killing', oever: 'Plus og minus', kort: (g, t) => { g.translate(0, 90); landmark(g, 'killing', t); } },
];
