import type { Leg } from '.';
import { landmark } from '../art/places';
import { Helt } from '../games/helt';
import { Hvem } from '../games/helt-hvem';
import { Signal } from '../games/helt-signal';

/** Stedets spil, i den rækkefølge de står i vælgeren. */
export const lege: Leg[] = [
  { id: 'helt', spil: Helt, navn: 'valg.helt', oever: 'Lytte til en besked og huske den', kort: (g, t) => { g.translate(0, 90); landmark(g, 'helt', t); } },
  { id: 'helt.hvem', spil: Hvem, navn: 'valg.helt.hvem', oever: 'Udelukke og slutte sig frem', kort: (g, t) => { g.translate(0, 90); landmark(g, 'helt', t); } },
  { id: 'helt.signal', spil: Signal, navn: 'valg.helt.signal', oever: 'Huske rækker, ting og beskeder', kort: (g, t) => { g.translate(0, 90); landmark(g, 'helt', t); } },
];
