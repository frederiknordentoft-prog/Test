import type { AudioApi, Voice } from '../audio/api';
import type { GL } from '../core/gl';
import type { Abilities, Drawing, Personality, Rig } from '../core/types';
import type { InkRenderer } from '../ink/renderer';
import { Animator } from './animator';
import { CreatureView } from './view';

export { Animator } from './animator';
export { Awakening } from './awaken';
export { CreatureView, warmCreatures } from './view';
export { Wander } from './wander';
export type { Ground } from './legs';

export type Creature = { animator: Animator; view: CreatureView; voice: Voice; dispose(): void };

/** ppt: texture pixels per tern. Give it the sheet's device pixels per tern when the drawing wakes up on it. */
export function createCreature(gl: GL, ink: InkRenderer, audio: Pick<AudioApi, 'makeVoice'>, drawing: Drawing, rig: Rig, a: Abilities, p: Personality, o: { ppt?: number } = {}): Creature {
  const view = new CreatureView(gl, ink, drawing, rig, o);
  return { animator: new Animator(rig, a, p), view, voice: audio.makeVoice(rig, a, p), dispose: () => view.dispose() };
}
