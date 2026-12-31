import type { Leg } from '.';
import { landmark } from '../art/places';
import { Lyd } from '../games/lyd';

/** Stedets spil, i den rækkefølge de står i vælgeren. */
export const lege: Leg[] = [
  { id: 'lyd', spil: Lyd, navn: 'valg.lyd', oever: 'Forlyd og bogstaver', kort: (g, t) => { g.translate(0, 90); landmark(g, 'lyd', t); } },
];
