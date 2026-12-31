import type { Leg } from '.';
import { Venner, kortVenner } from '../games/venner';
import { Historie, kortHistorie } from '../games/venner-historie';
import { Ansigter, kortAnsigt } from '../games/venner-ansigt';

/** Stedets spil, i den rækkefølge de står i vælgeren. */
export const lege: Leg[] = [
  { id: 'venner', spil: Venner, navn: 'valg.venner', oever: 'Følelser, at hjælpe og at se det fra en andens side', kort: kortVenner },
  { id: 'venner.historie', spil: Historie, navn: 'valg.venner.historie', oever: 'Rækkefølge, årsag og virkning, at fortælle', kort: kortHistorie },
  { id: 'venner.ansigt', spil: Ansigter, navn: 'valg.venner.ansigt', oever: 'At aflæse og vise følelser', kort: kortAnsigt },
];
