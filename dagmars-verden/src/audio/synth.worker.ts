import type { Voice } from './api';
import { catalog, renderSound } from './catalog';
import type { Clip } from './dsp';
import { MOODS, renderVoice, VOICE_TAKES } from './voice';

export type Rendered = { id: string; clip: Clip };
const send = (id: string, clip: Clip) => postMessage({ id, clip } satisfies Rendered, { transfer: clip.ch.map((c) => c.buffer) });
const queue: (() => void)[] = catalog().map((id) => () => send(id, renderSound(id)));

/** One sound per task, so that a new creature's voice can jump the queue. */
function next() {
  const job = queue.shift();
  if (job) { job(); setTimeout(next, 0); }
}
onmessage = (e: MessageEvent<{ key: string; voice: Voice }>) => {
  const { key, voice } = e.data, idle = queue.length === 0;
  queue.unshift(...MOODS.flatMap((m) => Array.from({ length: VOICE_TAKES }, (_, t) => () => send(`${key}/${m}/${t}`, renderVoice(voice, m, t)))));
  if (idle) next();
};
next();
