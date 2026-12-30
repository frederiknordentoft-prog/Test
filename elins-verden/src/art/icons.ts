import type { G } from '../engine/scene';
import type { WordId } from '../words';
import { stub } from './stub';
/** Billedet af et ord. Origo i midten, holder sig inden for 120 × 120. */
export function icon(g: G, w: WordId) { g.save(); g.translate(0, 45); g.scale(0.8, 0.8); stub(g, w, 110, 110, '#bfe6fb'); g.restore(); }
