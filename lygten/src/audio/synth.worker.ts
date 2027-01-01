import { ALWAYS, renderSound, type SoundId } from './catalog';
import type { Clip } from './dsp';

export type Rendered = { id: string; clip: Clip };
/** What a scene needs, to be rendered before anything else. */
export type Order = SoundId[];
let first: SoundId[] = [], busy = true;
const rest = [...ALWAYS];

/** One sound per task, so that a new scene can jump the queue. */
function next() {
  const id = first.shift() ?? rest.shift();
  busy = !!id;
  if (!id) return;
  try { const clip = renderSound(id); postMessage({ id, clip } satisfies Rendered, { transfer: clip.ch.map((c) => c.buffer) }); } catch (e) { console.warn('lyd', id, e); }
  setTimeout(next, 0);
}
onmessage = ({ data }: MessageEvent<Order>) => { first = [...data, ...first]; if (!busy) next(); };
setTimeout(next, 0);
