import type { Voice } from './api';
import { catalog, chaptersOf, renderSound, type SoundId } from './catalog';
import type { Clip } from './dsp';
import { MOODS, renderVoice, VOICE_TAKES, type Mood } from './voice';

export type Rendered = { id: string; clip: Clip };
/** A voice, or only one call of it, or all a chapter needs that is not there yet. */
export type Order = { key: string; voice: Voice; only?: Mood } | { chapter: SoundId[] };
const send = (id: string, clip: Clip) => postMessage({ id, clip } satisfies Rendered, { transfer: clip.ch.map((c) => c.buffer) });
/** `at`: its place in the order things are needed in. */
type Job = { at: number; chapter?: boolean; run: () => void };
const ORDER = catalog();
const sound = (id: SoundId): Job => ({ at: ORDER.indexOf(id), chapter: !!chaptersOf(id), run: () => send(id, renderSound(id)) });
let queue = ORDER.filter((id) => !chaptersOf(id)).map(sound), busy = true;

/** One sound per task, so that a new creature's voice can jump the queue. */
function next() {
  const job = queue.shift();
  busy = !!job;
  if (job) { job.run(); setTimeout(next, 0); }
}
onmessage = ({ data: e }: MessageEvent<Order>) => {
  if ('chapter' in e) queue = [...queue.filter((j) => !j.chapter), ...e.chapter.map(sound)].sort((a, b) => a.at - b.at);
  else queue.unshift(...(e.only ? [e.only] : MOODS).flatMap((m) => Array.from({ length: e.only ? 1 : VOICE_TAKES }, (_, t): Job => ({ at: -1, run: () => send(`${e.key}/${m}/${t}`, renderVoice(e.voice, m, t)) }))));
  if (!busy) next();
};
next();
