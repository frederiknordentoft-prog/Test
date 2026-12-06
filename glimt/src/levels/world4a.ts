// World 4, Guldminen: levels 4-1, 4-2, 4-3. Kid-friendly chains of digging work.
import type { LevelDef } from '../sim/level';

export const W4A: LevelDef[] = [];

/** For tools/fairness.ts: the skills each level here teaches (the stored plan must fail without them). */
export const W4A_LESSON: Record<string, number[]> = {};
/** For tools/fairness.ts: flags looked at and kept on purpose, by level id and plan step, with the reason. */
export const W4A_ACCEPTED: Record<string, Record<number, string>> = {};
