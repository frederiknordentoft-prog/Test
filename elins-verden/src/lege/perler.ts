import type { Leg } from '.';
import { landmark } from '../art/places';
import { Perler } from '../games/perler';

/** Stedets spil, i den rækkefølge de står i vælgeren. */
export const lege: Leg[] = [
  { id: 'perler', spil: Perler, navn: 'valg.perler', oever: 'Mønstre', kort: (g, t) => { g.translate(0, 90); landmark(g, 'perler', t); } },
];
