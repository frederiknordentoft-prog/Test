import type { Voice } from './api';
import { catalog, renderSound } from './catalog';
import type { Clip } from './dsp';
import type { Rendered } from './synth.worker';
import { MOODS, renderVoice, VOICE_TAKES, type Mood } from './voice';

const VOICES_KEPT = 14;
export const toBuffer = (c: Clip): AudioBuffer => {
  const b = new AudioBuffer({ length: c.ch[0]!.length, numberOfChannels: c.ch.length, sampleRate: c.sr });
  c.ch.forEach((d, i) => b.copyToChannel(d, i));
  return b;
};
export const voiceKey = (v: Voice) => `voice/${v.seed}`;

/** Rendered sounds by id. Fills up in the background; a sound that is not there yet is simply not heard. */
export class Bank {
  private buffers = new Map<string, AudioBuffer>();
  private voices: string[] = [];
  private worker: Worker | null = null;

  /** Render everything in a worker, before the first gesture. */
  static background(): Bank {
    const b = new Bank();
    b.worker = new Worker(new URL('./synth.worker.ts', import.meta.url), { type: 'module' });
    b.worker.onmessage = (e: MessageEvent<Rendered>) => { b.buffers.set(e.data.id, toBuffer(e.data.clip)); };
    return b;
  }
  /** Render everything now. For offline rendering in the lab. */
  static complete(): Bank {
    const b = new Bank();
    for (const id of catalog()) b.buffers.set(id, toBuffer(renderSound(id)));
    return b;
  }
  get(id: string): AudioBuffer | undefined { return this.buffers.get(id); }

  addVoice(v: Voice) {
    const key = voiceKey(v), i = this.voices.indexOf(key);
    if (i >= 0) this.voices.splice(i, 1);
    this.voices.push(key);
    if (i >= 0) return;
    if (this.voices.length > VOICES_KEPT) {
      const old = this.voices.shift()!;
      for (const m of MOODS) for (let t = 0; t < VOICE_TAKES; t++) this.buffers.delete(`${old}/${m}/${t}`);
    }
    if (this.worker) this.worker.postMessage({ key, voice: v });
    else for (const m of MOODS) for (let t = 0; t < VOICE_TAKES; t++) this.voiceTake(v, m, t);
  }
  /** Rendered on the spot (a few ms) if the worker has not got to it. */
  voiceTake(v: Voice, mood: Mood, take: number): AudioBuffer {
    const id = `${voiceKey(v)}/${mood}/${take}`;
    let b = this.buffers.get(id);
    if (!b) { b = toBuffer(renderVoice(v, mood, take)); this.buffers.set(id, b); }
    return b;
  }
}
