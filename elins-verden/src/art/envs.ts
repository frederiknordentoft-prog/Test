import type { G } from '../engine/scene';
import type { Env, Room } from '../store';
import { grad, hill, sky } from './places';

/** Et miljø i Legelandet. Statisk del. Jorden begynder ved ENV_GROUND × h. */
export const ENV_GROUND: Record<Env, number> = { gaard: 0.52, slot: 0.55, is: 0.52, skov: 0.5, by: 0.55 };
export function envBack(g: G, e: Env, w: number, h: number, time: Room['time']) { void e; grad(g, w, h, ...sky[time === 'nat' ? 'nat' : 'dag']); hill(g, w, h, h * 0.52, 10, 2, 0, '#8ed481'); }
/** Levende del af miljøet (vand, lys, blade), tegnes hver gang bag figurerne. */
export function envLife(g: G, e: Env, w: number, h: number, t: number, time: Room['time']) { void [g, e, w, h, t, time]; }
/** Er punktet vand? Så svømmer figurerne. */
export function isWater(e: Env, x: number, y: number, w: number, h: number) { void [e, x, y, w, h]; return false; }
