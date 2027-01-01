import type { Drawing, Rig } from '../core/types';
import { forms } from '../creature/form';
import { buildRig } from './build';

export type Rigged = { rig: Rig; ms: number };
type Job = { drawing: Drawing; done: (r: Rigged) => void };

let worker: Worker | null = null, broken = false, next = 0;
const jobs = new Map<number, Job>();

const here = (d: Drawing): Rigged => { const t = performance.now(), rig = buildRig(d); return { rig, ms: performance.now() - t }; };

/** The worker is gone for good: finish everything that waits on this thread. */
function giveUp(): void {
  broken = true;
  worker?.terminate();
  worker = null;
  for (const j of jobs.values()) j.done(here(j.drawing));
  jobs.clear();
}

function start(): Worker {
  const w = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
  w.onmessage = (e: MessageEvent<Rigged & { id: number; form: Uint8Array }>) => { const j = jobs.get(e.data.id); jobs.delete(e.data.id); forms.set(e.data.rig, e.data.form); j?.done({ rig: e.data.rig, ms: e.data.ms }); };
  w.onerror = giveUp;
  w.onmessageerror = giveUp;
  return w;
}

/** Builds the rig in a worker, or right here if workers do not work. Never rejects. */
export function rigAsync(drawing: Drawing): Promise<Rigged> {
  return new Promise((done) => {
    const id = next++;
    jobs.set(id, { drawing, done });
    if (broken) return giveUp();
    try { worker ??= start(); worker.postMessage({ id, drawing }); } catch { giveUp(); }
  });
}
