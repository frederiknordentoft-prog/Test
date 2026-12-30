/** Det, Elin selv har lavet i opgaverne, som ting i Legelandet. */
import type { G } from '../engine/scene';
import type { Env, Made } from '../store';
import { circle, clay } from './kit';

/** w/h = størrelse med origo ved bunden. worn = bæres om halsen. sky = bliver i luften. seat = her kan man stå. */
export interface MadeKind { w: number; h: number; env: Env; worn?: boolean; sky?: boolean; seat?: [number, number] }
export const MADE: Record<Made['k'], MadeKind> = {
  kaede: { w: 150, h: 110, env: 'slot', worn: true }, skilt: { w: 210, h: 170, env: 'gaard' }, is: { w: 170, h: 230, env: 'is' },
  ballon: { w: 130, h: 210, env: 'slot', sky: true }, sten: { w: 130, h: 70, env: 'gaard', seat: [0, -52] }, kurv: { w: 230, h: 170, env: 'gaard' },
  glas: { w: 110, h: 150, env: 'skov' }, signal: { w: 150, h: 140, env: 'by' }, foto: { w: 150, h: 170, env: 'slot' },
};
/** t = tid, nat = mørkt i rummet, on = tændt/aktiv (tryk). Origo ved bunden, midt på. */
export function drawMade(g: G, m: Made, o: { t: number; nat: boolean; on: boolean }) { void m; void o; clay(g, circle(0, -50, 46), '#ffcb3a', -96, -4, 6); }
/** Kæden, som den hænger om halsen. Origo midt i halsudskæringen; w = halsens bredde. */
export function wearMade(g: G, m: Made, w: number) { void m; clay(g, circle(0, w * 0.4, w * 0.2), '#ffcb3a', 0, w * 0.6, 4); }
