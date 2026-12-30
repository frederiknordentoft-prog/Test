import type { G } from '../engine/scene';
import type { Life } from './critters';
import { stub } from './stub';
export type FolkId = 'rim' | 'sol' | 'prinsesse' | 'prins' | 'dronning' | 'konge' | 'ridder' | 'blomsterfe' | 'stjernefe' | 'superpige' | 'superdreng';
/** Mennesker, feer og helte forfra. Origo ved fødderne, ca. 240 høje (feer 200). */
export function folk(g: G, id: FolkId, l: Life) { void l; stub(g, id, 110, 230); }
