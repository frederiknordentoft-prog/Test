import type { Leg } from '.';
import { Puslespil } from '../games/pusle';
import { kort as pusle } from './pusle-pusle';
import { Form } from '../games/pusle-form';
import { kort as kortForm } from './pusle-form';
import { Byt } from '../games/pusle-byt';
import { kort as bytKort } from './pusle-byt';
export const lege: Leg[] = [
  { id: 'pusle', spil: Puslespil, navn: 'valg.pusle', oever: 'Se former, farver og helheden', kort: pusle },
  { id: 'pusle.form', spil: Form, navn: 'valg.pusle.form', oever: 'Former', kort: kortForm },
  { id: 'pusle.byt', spil: Byt, navn: 'valg.pusle.byt', oever: 'Del og helhed', kort: bytKort },
];
