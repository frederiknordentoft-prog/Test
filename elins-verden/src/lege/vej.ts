import type { Leg } from '.';
import { landmark } from '../art/places';
import { Vej } from '../games/vej';
import { Stald } from '../games/vej-stald';
import { Vand } from '../games/vej-vand';

/** Stedets spil, i den rækkefølge de står i vælgeren. */
export const lege: Leg[] = [
  { id: 'vej', spil: Vej, navn: 'valg.vej', oever: 'Planlægge en rute', kort: (g, t) => { g.translate(0, 90); landmark(g, 'vej', t); } },
  { id: 'vej.stald', spil: Stald, navn: 'valg.vej.stald', oever: 'Tænke flere træk frem', kort: (g, t) => { g.translate(0, 90); landmark(g, 'vej', t); } },
  { id: 'vej.vand', spil: Vand, navn: 'valg.vej.vand', oever: 'Følge og lede en vej', kort: (g, t) => { g.translate(0, 90); landmark(g, 'vej', t); } },
];
