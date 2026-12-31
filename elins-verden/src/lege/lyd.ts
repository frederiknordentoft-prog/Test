import type { Leg } from '.';
import { Lyd, kortLyd } from '../games/lyd';
import { LydKlap, kortKlap } from '../games/lyd-klap';
import { LydStav, kortStav } from '../games/lyd-stav';

/** Stedets spil, i den rækkefølge de står i vælgeren. */
export const lege: Leg[] = [
  { id: 'lyd', spil: Lyd, navn: 'valg.lyd', oever: 'Forlyd og bogstaver', kort: kortLyd },
  { id: 'lyd.klap', spil: LydKlap, navn: 'valg.lyd.klap', oever: 'Stavelser og rytme', kort: kortKlap },
  { id: 'lyd.stav', spil: LydStav, navn: 'valg.lyd.stav', oever: 'Stave korte ord, bogstavernes plads', kort: kortStav },
];
