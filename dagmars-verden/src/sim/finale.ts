// The last page: Viskeren without a face, everybody who was ever drawn, the stair they make, and its hand.
import type { Body } from './body';
import { type Giant, type PageDef, type Things } from './page';

/** One tick. Goes from act to act by itself, except out of FACE and WAKE: those end when somebody has drawn. */
export function stepFinale(_page: PageDef, _giant: Giant, t: Things, _b: Body | undefined, dt: number): void { t.actT += dt; }
/** Into another act, from outside: a face was drawn, or it has opened its eyes. */
export function goTo(t: Things, act: number): void { t.act = act; t.actT = 0; }
