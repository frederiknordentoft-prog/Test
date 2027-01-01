// Cuts the paper of a landscape away from the main thread. Keeps the two asked for last.
import { loadSet } from '../stories';
import { bakeSet, type BakedSet, type SetDef } from './set';
type Ready = { def: SetDef; baked: BakedSet };
const waiting = new Map<string, Promise<Ready>>(), answers = new Map<string, (b: BakedSet | null) => void>();
let worker: Worker | null = null, broken = false;
const giveUp = () => { broken = true; worker?.terminate(); worker = null; for (const f of answers.values()) f(null); answers.clear(); };
function ask(id: string): Promise<BakedSet | null> {
  if (broken) return Promise.resolve(null);
  return new Promise((r) => { answers.set(id, r); try { if (!worker) { worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }); worker.onmessage = (e: MessageEvent<{ id: string; baked?: BakedSet }>) => { answers.get(e.data.id)?.(e.data.baked ?? null); answers.delete(e.data.id); }; worker.onerror = giveUp; } worker.postMessage(id); setTimeout(() => { if (answers.has(id)) giveUp(); }, 9000); } catch { giveUp(); } });
}
export function prepare(id: string): Promise<Ready> {
  const old = waiting.get(id); if (old) { waiting.delete(id); waiting.set(id, old); return old; }
  const p = (async () => { const [def, baked] = await Promise.all([loadSet(id), ask(id)]); return { def, baked: baked ?? bakeSet(def) }; })();
  waiting.set(id, p); p.catch(() => waiting.delete(id)); for (const k of [...waiting.keys()].slice(0, -2)) waiting.delete(k);
  return p;
}
