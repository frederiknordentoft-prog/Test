/** Alle steder i kulisserne, der er legetøj. Navnet er det, der gemmes i rummet og i filmene. */
import type { Env } from '../store';
import type { Sted } from './steder/faelles';
import { gaard } from './steder/gaard';
import { slot } from './steder/slot';
import { is } from './steder/is';
import { skov } from './steder/skov';
import { by } from './steder/by';
import { nyt } from './steder/nyt';

export const STEDER: Record<string, Sted> = { ...gaard, ...slot, ...is, ...skov, ...by, ...nyt };
export const stederI = (e: Env) => Object.keys(STEDER).filter((k) => STEDER[k].env === e && !STEDER[k].dag);
