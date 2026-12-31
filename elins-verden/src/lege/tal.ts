import type { Leg } from '.';
import { Tal } from '../games/tal';
import { Butik } from '../games/tal-butik';
import { Vaegt } from '../games/tal-vaegt';
import { kortButik, kortLoeb, kortVippe } from '../art/tal-kort';

/** Stedets spil, i den rækkefølge de står i vælgeren. */
export const lege: Leg[] = [
  { id: 'tal', spil: Tal, navn: 'valg.tal', oever: 'Tælle videre på talrækken', kort: kortLoeb },
  { id: 'tal.butik', spil: Butik, navn: 'valg.tal.butik', oever: 'Tælle op, lægge sammen og regne med penge', kort: kortButik },
  { id: 'tal.vaegt', spil: Vaegt, navn: 'valg.tal.vaegt', oever: 'Lige meget, større og mindre, tal der mangler', kort: kortVippe },
];
