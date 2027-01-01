import type { Leg } from '.';
import type { G } from '../engine/scene';
import { MH, MW, tegnMotiv } from '../art/motiv';
import { Puslespil } from '../games/pusle';
import { kort as pusle } from './pusle-pusle';
import { Form } from '../games/pusle-form';
import { Byt } from '../games/pusle-byt';

const midt = (id: string) => (g: G, t: number) => { g.scale(0.5, 0.5); g.translate(-MW / 2, -MH / 2); tegnMotiv(g, id, t); };
/** Stedets spil, i den rækkefølge de står i vælgeren. */
export const lege: Leg[] = [
  { id: 'pusle', spil: Puslespil, navn: 'valg.pusle', oever: 'Se former, farver og helheden', kort: pusle },
  { id: 'pusle.form', spil: Form, navn: 'valg.pusle.form', oever: 'Former', kort: midt('drage') },
  { id: 'pusle.byt', spil: Byt, navn: 'valg.pusle.byt', oever: 'Del og helhed', kort: midt('pingvin') },
];
