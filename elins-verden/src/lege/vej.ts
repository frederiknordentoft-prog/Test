import type { Leg } from '.';
import { landmark } from '../art/places';
import { Vej } from '../games/vej';

/** Stedets spil, i den rækkefølge de står i vælgeren. */
export const lege: Leg[] = [
  { id: 'vej', spil: Vej, navn: 'valg.vej', oever: 'Planlægge en rute', kort: (g, t) => { g.translate(0, 90); landmark(g, 'vej', t); } },
];
