import type { Leg } from '.';
import { landmark } from '../art/places';
import { Killing } from '../games/killing';
import { Bus } from '../games/killing-bus';
import { Del } from '../games/killing-del';
import { kortBus, kortDel } from '../art/killing-kort';

/** Stedets spil, i den rækkefølge de står i vælgeren. */
export const lege: Leg[] = [
  { id: 'killing', spil: Killing, navn: 'valg.killing', oever: 'Plus og minus', kort: (g, t) => { g.translate(0, 90); landmark(g, 'killing', t); } },
  { id: 'killing.bus', spil: Bus, navn: 'valg.killing.bus', oever: 'Hovedregning i flere led', kort: kortBus },
  { id: 'killing.del', spil: Del, navn: 'valg.killing.del', oever: 'Dele lige, det dobbelte og det halve', kort: kortDel },
];
