import type { Leg } from '.';
import { landmark } from '../art/places';
import { Venner } from '../games/venner';

/** Stedets spil, i den rækkefølge de står i vælgeren. */
export const lege: Leg[] = [
  { id: 'venner', spil: Venner, navn: 'valg.venner', oever: 'Følelser og at hjælpe', kort: (g, t) => { g.translate(0, 90); landmark(g, 'venner', t); } },
];
