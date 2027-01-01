// Every pre-rendered sound has an id, and an id is all it takes to render it. Same id, same samples.
import { hash, rng } from '../core/rng';
import type { OneShot, Surface } from './api';
import { halve, level, type Clip } from './dsp';
import { SHOTS, STEP_TAKES, STEPS, THUMP } from './foley';
import { nearestSample, playInstrument, RANGE, type Instrument } from './instruments';
import type { Place } from './score';
import { breathIn, breathOut, brushWet, crickets, deepwater, hall, high, leaves, moths, penHush, penTooth, rub, rubber, sea, swarm, water, wind } from './textures';

export const TEXTURES = { hall, penTooth, penHush, brushWet, rubber, wind, sea, leaves, water, breathIn, breathOut, crickets, deepwater, high, swarm, moths, rub } as const;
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
    'tex/brushWet', 'tex/rubber', ...shots((Object.keys(SHOTS) as OneShot[]).filter((s) => !first.includes(s))),
    ...pitches('glass').map((m): SoundId => `note/glass/${m}`), ...pitches('log').map((m): SoundId => `note/log/${m}`), 'tex/leaves', 'tex/water', 'tex/breathIn', 'tex/breathOut',
    'tex/crickets', 'tex/deepwater', 'tex/high', 'tex/swarm', 'tex/moths', 'tex/rub', ...pitches('bow').map((m): SoundId => `note/bow/${m}`),
  ];
}

/** Sounds only some chapters have are rendered when one gets there, and let go of when one leaves: a tablet has little memory. */
export type Chapter = 'sea' | 'forest' | 'night';
const F: Chapter[] = ['forest'], N: Chapter[] = ['night'], FN: Chapter[] = ['forest', 'night'];
const ONLY: Record<string, Chapter[]> = {
  'tex/sea': ['sea'], 'tex/leaves': F, 'tex/breathIn': F, 'tex/breathOut': F, 'tex/water': FN, 'note/log': FN, 'note/glass': N, 'tex/crickets': N, 'tex/deepwater': N, 'tex/high': N, 'tex/swarm': N, 'tex/moths': N, 'tex/rub': N,
  ...Object.fromEntries((['hook', 'resinDrop', 'snort', 'eyelid', 'groan', 'tick', 'pigeon', 'cone', 'knock'] satisfies OneShot[]).map((k) => [`shot/${k}`, F])),
  ...Object.fromEntries((['splash', 'surface', 'stroke', 'twig'] satisfies OneShot[]).map((k) => [`shot/${k}`, FN])),
  ...Object.fromEntries((['stoneLit', 'stoneGone', 'pluck', 'threadCreak', 'threadSnap', 'threadMend', 'shyOpen', 'shyClose', 'bubbles', 'mothBrush', 'handSet', 'rubOut', 'linesBack', 'owl', 'drip', 'settle'] satisfies OneShot[]).map((k) => [`shot/${k}`, N])),
  'step/resin': F, 'step/hide': F, 'step/mud': FN, 'step/deep': N, 'step/lit': N, 'step/thread': N,
};
/** Null for what is always there. */
export const chaptersOf = (id: string): readonly Chapter[] | null => ONLY[id.slice(0, id.lastIndexOf('/'))] ?? ONLY[id] ?? null;
const WHERE: Record<Place, Chapter | null> = { table: null, shore: 'sea', chasm: 'sea', crevice: 'sea', gale: 'sea', pond: 'forest', lever: 'forest', trunk: 'forest', sleeper: 'forest', dark: 'night', deep: 'night', thread: 'night', hand: 'night', white: 'night' };
export const chapterAt = (p: Place | null): Chapter | null => p && WHERE[p];

export function renderSound(id: SoundId): Clip {
  const [kind, name, take] = id.split('/') as [string, string, string | undefined], r = rng(hash(id));
  if (kind === 'tex') return TEXTURES[name as Texture](r);
  if (kind === 'note') return playInstrument(name as Instrument, r, Number(take));
  const recipe = kind === 'thump' ? THUMP : kind === 'step' ? STEPS[name as Surface] : SHOTS[name as OneShot];
  const c = recipe.make(r);
  return level(recipe.low ? halve(c) : c, recipe.db);
}
export const noteId = (i: Instrument, midi: number): SoundId => `note/${i}/${nearestSample(i, midi)}`;
