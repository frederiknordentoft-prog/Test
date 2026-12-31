/** Kortene i vælgeren: hvert viser det, man laver. */
import type { G } from '../engine/scene';
import { landmark } from './places';
export const kortBus = (g: G, t: number) => { g.translate(0, 90); landmark(g, 'killing', t); };
export const kortDel = (g: G, t: number) => { g.translate(0, 90); landmark(g, 'killing', t); };
