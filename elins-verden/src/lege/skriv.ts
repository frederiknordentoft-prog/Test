import type { Leg } from '.';
import { landmark } from '../art/places';
import { Skriv } from '../games/skriv';
import { Prik } from '../games/skriv-prik';
import { Labyrint } from '../games/skriv-labyrint';

/** Stedets spil, i den rækkefølge de står i vælgeren. */
export const lege: Leg[] = [
  { id: 'skriv', spil: Skriv, navn: 'valg.skriv', oever: 'Skrive bogstaver', kort: (g, t) => { g.translate(0, 90); landmark(g, 'skriv', t); } },
  { id: 'skriv.prik', spil: Prik, navn: 'valg.skriv.prik', oever: 'Rækkefølge i tal og alfabet', kort: (g, t) => { g.translate(0, 90); landmark(g, 'skriv', t); } },
  { id: 'skriv.labyrint', spil: Labyrint, navn: 'valg.skriv.labyrint', oever: 'Styre fingeren og finde vej', kort: (g, t) => { g.translate(0, 90); landmark(g, 'skriv', t); } },
];
