import { canGlide } from '../src/sim/body';
import type { Living } from './golden';

/** Twelve drawings as unlike each other as possible. The limits hold for them and for all goldens. */
export const CAST = ['stickman', 'stick-dog', 'cat', 'giraffe', 'spider', 'bird', 'dragon', 'snake', 'ball', 'blob', 'giant', 'tiny-bug'];

export type Kind = 'wings' | 'snake' | 'ball' | 'blob' | 'small' | 'giant' | 'many legs' | 'long legs' | 'short legs';
/** What a player would call this body, from the rig alone. */
export function kindOf({ rig, a }: Living): Kind {
  const legs = rig.limbs.filter((l) => l.kind === 'leg'), size = Math.max(rig.bounds.w, rig.bounds.h);
  if (canGlide(a)) return 'wings';
  if (rig.locomotion === 'slither') return 'snake';
  if (rig.locomotion === 'roll') return 'ball';
  if (rig.locomotion === 'hop') return 'blob';
  if (size < 3.5) return 'small';
  if (a.mass > 45) return 'giant';
  if (legs.length >= 6) return 'many legs';
  return legs.reduce((s, l) => s + l.length, 0) / legs.length > 3.2 ? 'long legs' : 'short legs';
}
