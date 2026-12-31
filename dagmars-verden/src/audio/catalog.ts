// Every pre-rendered sound has an id, and an id is all it takes to render it. Same id, same samples.
import { hash, rng } from '../core/rng';
import type { OneShot, Surface } from './api';
import { level, type Clip } from './dsp';
import { SHOTS, STEP_TAKES, STEPS, THUMP } from './foley';
import { nearestSample, playInstrument, RANGE, type Instrument } from './instruments';
import { breathIn, breathOut, brushWet, hall, leaves, penHush, penTooth, rubber, sea, water, wind } from './textures';

export const TEXTURES = { hall, penTooth, penHush, brushWet, rubber, wind, sea, leaves, water, breathIn, breathOut } as const;
export type Texture = keyof typeof TEXTURES;
export type SoundId = `shot/${OneShot}/${number}` | `step/${Surface}/${number}` | `thump/${number}` | `tex/${Texture}` | `note/${Instrument}/${number}`;

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const pitches = (i: Instrument) => { const { lo, hi, step } = RANGE[i]; return range(Math.floor((hi - lo) / step) + 1).map((k) => lo + k * step); };

/** In the order the player is likely to need them. */
export function catalog(): SoundId[] {
  const shots = (n: OneShot[]) => n.flatMap((k) => range(SHOTS[k].takes).map((t): SoundId => `shot/${k}/${t}`));
  const first: OneShot[] = ['bookOpen', 'coverInk', 'paperTap', 'sheetOpen', 'cornerCurl', 'breath', 'blink', 'peel', 'shake', 'jump', 'land'];
  return [
    'tex/hall', 'tex/penTooth', 'tex/penHush', ...shots(first),
    ...(Object.keys(STEPS) as Surface[]).flatMap((s) => range(STEP_TAKES).map((t): SoundId => `step/${s}/${t}`)), ...range(STEP_TAKES).map((t): SoundId => `thump/${t}`),
    ...pitches('felt').map((m): SoundId => `note/felt/${m}`), 'tex/sea', 'tex/wind',
    ...pitches('kalimba').map((m): SoundId => `note/kalimba/${m}`), ...pitches('air').map((m): SoundId => `note/air/${m}`),
    'tex/brushWet', 'tex/rubber', ...shots((Object.keys(SHOTS) as OneShot[]).filter((s) => !first.includes(s))), ...pitches('bow').map((m): SoundId => `note/bow/${m}`),
    ...pitches('log').map((m): SoundId => `note/log/${m}`), 'tex/leaves', 'tex/water', 'tex/breathIn', 'tex/breathOut',
  ];
}

export function renderSound(id: SoundId): Clip {
  const [kind, name, take] = id.split('/') as [string, string, string | undefined], r = rng(hash(id));
  if (kind === 'tex') return TEXTURES[name as Texture](r);
  if (kind === 'note') return playInstrument(name as Instrument, r, Number(take));
  const recipe = kind === 'thump' ? THUMP : kind === 'step' ? STEPS[name as Surface] : SHOTS[name as OneShot];
  return level(recipe.make(r), recipe.db);
}
export const noteId = (i: Instrument, midi: number): SoundId => `note/${i}/${nearestSample(i, midi)}`;
