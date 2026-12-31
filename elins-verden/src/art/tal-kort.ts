/** Kortene i vælgeren for talstedet: 260 × 260 med origo i midten. */
import type { G } from '../engine/scene';
import { landmark } from './places';
export const kortLoeb = (g: G, t: number) => { g.translate(0, 90); landmark(g, 'tal', t); };
export const kortButik = (g: G, t: number) => { g.translate(0, 90); landmark(g, 'tal', t); };
export const kortVippe = (g: G, t: number) => { g.translate(0, 90); landmark(g, 'tal', t); };
