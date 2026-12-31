import type { Leg } from '.';
import { landmark } from '../art/places';
import { Venner } from '../games/venner';
import { Historie, kortHistorie } from '../games/venner-historie';
import { Ansigter, kortAnsigt } from '../games/venner-ansigt';

/** Stedets spil, i den rækkefølge de står i vælgeren. */
export const lege: Leg[] = [
  { id: 'venner', spil: Venner, navn: 'valg.venner', oever: 'Følelser og at hjælpe', kort: (g, t) => { g.translate(0, 90); landmark(g, 'venner', t); } },
  { id: 'venner.historie', spil: Historie, navn: 'valg.venner.historie', oever: 'Rækkefølge, årsag og virkning, at fortælle', kort: kortHistorie },
  { id: 'venner.ansigt', spil: Ansigter, navn: 'valg.venner.ansigt', oever: 'At aflæse og vise følelser', kort: kortAnsigt },
];
