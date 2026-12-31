import type { Leg } from '.';
import { Rim, kortRim } from '../games/rim';
import { RimVers, kortVers } from '../games/rim-vers';
import { RimPar, kortPar } from '../games/rim-par';

/** Stedets spil, i den rækkefølge de står i vælgeren. */
export const lege: Leg[] = [
  { id: 'rim', spil: Rim, navn: 'valg.rim', oever: 'Rim, find ord der rimer', kort: kortRim },
  { id: 'rim.vers', spil: RimVers, navn: 'valg.rim.vers', oever: 'Rim i vers, og hvad der passer til historien', kort: kortVers },
  { id: 'rim.par', spil: RimPar, navn: 'valg.rim.par', oever: 'Rim og hukommelse', kort: kortPar },
];
