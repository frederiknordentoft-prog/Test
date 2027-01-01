import { ALWAYS, renderSound, type SoundId } from './catalog';
import type { Clip } from './dsp';
import type { Order, Rendered } from './synth.worker';

/** Bytes of places and music kept beyond those in use: one landscape back, without running a tablet out of memory. */
const KEEP = 24e6;
const size = (b: AudioBuffer) => b.length * b.numberOfChannels * 4;
const toBuffer = (c: Clip): AudioBuffer => {
  const b = new AudioBuffer({ length: c.ch[0]!.length, numberOfChannels: c.ch.length, sampleRate: c.sr });
  c.ch.forEach((d, i) => b.copyToChannel(d, i));
  return b;
};

/** Rendered sounds by id. Fills up in the background; a sound that is not there yet is simply not heard. */
export class Bank {
  private buffers = new Map<string, AudioBuffer>(); private asked = new Set<string>(ALWAYS); private scene: readonly SoundId[] = [];
  private worker: Worker | null = null;

  /** Renders in a worker, starting now. No worker: silence, and nothing else is wrong. */
  static background(): Bank {
    const b = new Bank();
    try {
      b.worker = new Worker(new URL('./synth.worker.ts', import.meta.url), { type: 'module' });
      b.worker.onmessage = (e: MessageEvent<Rendered>) => { b.buffers.set(e.data.id, toBuffer(e.data.clip)); };
      b.worker.onerror = (e) => { e.preventDefault(); b.worker = null; };
    } catch { b.worker = null; }
    return b;
  }
  /** Renders on the spot. For the lab. */
  static now(ids: readonly SoundId[]): Bank { const b = new Bank(); for (const id of ids) if (!b.buffers.has(id)) b.buffers.set(id, toBuffer(renderSound(id))); return b; }

  get(id: string): AudioBuffer | undefined { return this.buffers.get(id); }
  get bytes() { let n = 0; for (const b of this.buffers.values()) n += size(b); return n; }
  /** What this scene cannot do without. It goes to the front of the queue; the oldest of what other scenes used is let go. */
  need(ids: readonly SoundId[]) {
    this.scene = ids;
    for (const id of ids) { const b = this.buffers.get(id); if (b) { this.buffers.delete(id); this.buffers.set(id, b); } }
    const loose = [...this.buffers].filter(([id]) => !id.startsWith('s') && !this.scene.includes(id as SoundId));
    let over = loose.reduce((n, [, b]) => n + size(b), 0) - KEEP;
    for (const [id, b] of loose) { if (over <= 0) break; over -= size(b); this.buffers.delete(id); this.asked.delete(id); }
    const fresh = ids.filter((id) => !this.asked.has(id));
    for (const id of fresh) this.asked.add(id);
    if (fresh.length) this.worker?.postMessage(fresh satisfies Order);
  }
}
