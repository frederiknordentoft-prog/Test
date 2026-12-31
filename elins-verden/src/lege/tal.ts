import type { Leg } from '.';
import { landmark } from '../art/places';
import { Tal } from '../games/tal';

/** Stedets spil, i den rækkefølge de står i vælgeren. */
export const lege: Leg[] = [
  { id: 'tal', spil: Tal, navn: 'valg.tal', oever: 'Tælle videre på talrækken', kort: (g, t) => { g.translate(0, 90); landmark(g, 'tal', t); } },
];
