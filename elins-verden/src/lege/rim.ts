import type { Leg } from '.';
import { landmark } from '../art/places';
import { Rim } from '../games/rim';

/** Stedets spil, i den rækkefølge de står i vælgeren. */
export const lege: Leg[] = [
  { id: 'rim', spil: Rim, navn: 'valg.rim', oever: 'Rim, find ord der rimer', kort: (g, t) => { g.translate(0, 90); landmark(g, 'rim', t); } },
];
