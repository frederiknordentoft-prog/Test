import type { AudioApi } from './audio/api';
import type { GL } from './core/gl';
import type { Abilities, Drawing, Rig } from './core/types';
import { createCreature, type Creature } from './creature';
import { deriveAbilities } from './creature/abilities';
import { derivePersonality } from './creature/personality';
import type { InkRenderer } from './ink/renderer';
import { rigAsync } from './rig/client';

/** Somebody who has been drawn. */
export type Being = Creature & { drawing: Drawing; rig: Rig; abilities: Abilities };
export type Kit = { gl: GL; ink: InkRenderer; audio: AudioApi };

export function embody(k: Kit, drawing: Drawing, rig: Rig, ppt: number): Being {
  const abilities = deriveAbilities(rig, drawing);
  return { ...createCreature(k.gl, k.ink, k.audio, drawing, rig, abilities, derivePersonality(rig, abilities, drawing), { ppt }), drawing, rig, abilities };
}
export const raise = async (k: Kit, d: Drawing, ppt: number): Promise<Being> => embody(k, d, (await rigAsync(d)).rig, ppt);
