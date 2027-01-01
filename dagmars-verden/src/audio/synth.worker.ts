import type { Voice } from './api';
import { catalog, chaptersOf, renderSound, type SoundId } from './catalog';
import type { Clip } from './dsp';
import { MOODS, renderVoice, VOICE_TAKES } from './voice';

export type Rendered = { id: string; clip: Clip };
/** A voice, or all a chapter needs that is not there yet. */
export type Order = { key: string; voice: Voice } | { chapter: SoundId[] };
const send = (id: string, clip: Clip) => postMessage({ id, clip } satisfies Rendered, { transfer: clip.ch.map((c) => c.buffer) });
type Job = { chapter?: true; run: () => void };
const sound = (id: SoundId) => () => send(id, renderSound(id));
let queue: Job[] = catalog().filter((id) => !chaptersOf(id)).map((id) => ({ run: sound(id) })), busy = true;

/** One sound per task, so that a new creature's voice can jump the queue. */
function next() {
  const job = queue.shift();
  busy = !!job;
  if (job) { job.run(); setTimeout(next, 0); }
}
onmessage = ({ data: e }: MessageEvent<Order>) => {
  if ('chapter' in e) queue = [...e.chapter.map((id): Job => ({ chapter: true, run: sound(id) })), ...queue.filter((j) => !j.chapter)];
  else queue.unshift(...MOODS.flatMap((m) => Array.from({ length: VOICE_TAKES }, (_, t): Job => ({ run: () => send(`${e.key}/${m}/${t}`, renderVoice(e.voice, m, t)) }))));
  if (!busy) next();
};
next();
