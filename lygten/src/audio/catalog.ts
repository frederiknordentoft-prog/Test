// Every sound has an id, and an id is all it takes to render it. Same id, same samples.
import { hash, rng } from '../core/rng';
import { halve, level, type Clip } from './dsp';
import { SHOTS, STEPS, type Ground, type Recipe, type Shot } from './foley';
import { playInstrument, type Instrument } from './instruments';
import { BEDS, room, ROOM_NAMES, type Bed, type Room } from './textures';

export type SoundId = `shot/${string}/${number}` | `step/${string}/${number}` | `bed/${Bed}` | `room/${Room}` | `note/${Instrument}/${number}`;
export const shotOf = (k: Shot): Recipe => SHOTS[k];
export const stepOf = (k: Ground): Recipe => STEPS[k];
export const noteId = (i: Instrument, midi: number): SoundId => `note/${i}/${midi}`;

const takes = (kind: 'shot' | 'step', name: string, r: Recipe) => Array.from({ length: r.takes }, (_, t): SoundId => `${kind}/${name}/${t}`);
const shots = (Object.keys(SHOTS) as Shot[]).flatMap((k) => takes('shot', k, shotOf(k)));
const hand = (id: string) => /^shot\/(ui|taend)/.test(id) ? 0 : id.endsWith('/0') ? 1 : 2;
/** What any page may need, the most likely first, and one take of everything before the second of anything. Places and music are asked for by the scene. */
export const ALWAYS: SoundId[] = [...shots, ...(Object.keys(STEPS) as Ground[]).flatMap((k) => takes('step', k, stepOf(k)))].sort((a, b) => hand(a) - hand(b));
export const ROOMS: SoundId[] = ROOM_NAMES.map((n): SoundId => `room/${n}`);

export function renderSound(id: SoundId): Clip {
  const r = rng(hash(id)), i = id.indexOf('/'), j = id.lastIndexOf('/'), kind = id.slice(0, i), name = id.slice(i + 1, kind === 'bed' || kind === 'room' ? undefined : j), take = Number(id.slice(j + 1));
  if (kind === 'room') return room(r, name as Room);
  if (kind === 'bed') return level(BEDS[name as Bed].make(r), BEDS[name as Bed].lufs);
  if (kind === 'note') return playInstrument(name as Instrument, r, take);
  const recipe = kind === 'step' ? stepOf(name as Ground) : shotOf(name as Shot), c = recipe.make(r, take);
  return level(recipe.bright ? c : halve(c), recipe.db);
}
