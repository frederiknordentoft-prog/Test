import type { Leg } from '.';
import { landmark } from '../art/places';
import { Perler } from '../games/perler';
import { Sort } from '../games/perler-sort';
import { Spejl } from '../games/perler-spejl';

/** Stedets spil, i den rækkefølge de står i vælgeren. */
export const lege: Leg[] = [
  { id: 'perler', spil: Perler, navn: 'valg.perler', oever: 'Mønstre', kort: (g, t) => { g.translate(0, 90); landmark(g, 'perler', t); } },
  { id: 'perler.sort', spil: Sort, navn: 'valg.perler.sort', oever: 'Sortere og finde regler', kort: (g, t) => { g.translate(0, 90); landmark(g, 'perler', t); } },
  { id: 'perler.spejl', spil: Spejl, navn: 'valg.perler.spejl', oever: 'Spejling og symmetri', kort: (g, t) => { g.translate(0, 90); landmark(g, 'perler', t); } },
];
