import type { Leg } from '.';
import { Tal } from '../games/tal';
import { Butik } from '../games/tal-butik';
import { kortButik, kortLoeb } from '../art/tal-kort';

/** Stedets spil, i den rækkefølge de står i vælgeren. */
export const lege: Leg[] = [
  { id: 'tal', spil: Tal, navn: 'valg.tal', oever: 'Tælle videre på talrækken', kort: kortLoeb },
  { id: 'tal.butik', spil: Butik, navn: 'valg.tal.butik', oever: 'Tælle op, lægge sammen og regne med penge', kort: kortButik },
];
