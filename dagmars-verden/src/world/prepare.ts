import type { PageId } from '../core/types';
import type { Composed } from './places';

const ready = new Map<PageId, Composed>(), waiting = new Map<PageId, { promise: Promise<void>; done: () => void }>();
let worker: Worker | null = null, broken = false;

/** Without a worker nothing is lost: the world cuts its own paper when it is made. */
function giveUp(): void {
  broken = true;
  worker?.terminate(); worker = null;
  for (const w of waiting.values()) w.done();
  waiting.clear();
}
function start(): Worker {
  const w = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
  w.onmessage = (e: MessageEvent<{ id: PageId; scene: Composed }>) => { const { id, scene } = e.data; ready.set(id, scene); waiting.get(id)?.done(); waiting.delete(id); };
  w.onerror = giveUp; w.onmessageerror = giveUp;
  return w;
}

/** Cut the paper of a page away from the main thread. Resolves when `new World` will be quick. Never rejects. */
export function prepareWorld(id: PageId): Promise<void> {
  const already = waiting.get(id)?.promise;
  if (already) return already;
  if (broken || ready.has(id)) return Promise.resolve();
  let done = () => {};
  const promise = new Promise<void>((r) => { done = r; });
  waiting.set(id, { promise, done });
  try { worker ??= start(); worker.postMessage(id); } catch { giveUp(); }
  return promise;
}
/** What was prepared, once. */
export function takeWorld(id: PageId): Composed | null {
  const s = ready.get(id) ?? null;
  ready.delete(id);
  return s;
}
