import type { Voice } from './api';
import { catalog, chapterAt, chaptersOf, renderSound, type Chapter } from './catalog';
import type { Clip } from './dsp';
import type { Place } from './score';
import type { Order, Rendered } from './synth.worker';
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
  private chapter: Chapter | null = null;

  /** Render what is always needed in a worker, before the first gesture. The rest: see visit(). */
  static background(): Bank {
    const b = new Bank();
    b.worker = new Worker(new URL('./synth.worker.ts', import.meta.url), { type: 'module' });
    b.worker.onmessage = (e: MessageEvent<Rendered>) => { if (b.here(e.data.id)) b.buffers.set(e.data.id, toBuffer(e.data.clip)); };
    return b;
  }
  /** Render everything now. For offline rendering in the lab. */
  static complete(): Bank {
    const b = new Bank();
    for (const id of catalog()) b.buffers.set(id, toBuffer(renderSound(id)));
    return b;
  }
  private here(id: string) { const c = chaptersOf(id); return !c || this.chapter !== null && c.includes(this.chapter); }
  /** Fetch the sounds of the chapter this page is in, and let go of those of the others. What is playing plays on. */
  visit(place: Place | null) {
    const c = chapterAt(place);
    if (!c || c === this.chapter || !this.worker) return;
    this.chapter = c;
    for (const id of this.buffers.keys()) if (!this.here(id)) this.buffers.delete(id);
    this.worker.postMessage({ chapter: catalog().filter((id) => chaptersOf(id)?.includes(c) && !this.buffers.has(id)) } satisfies Order);
  }
  /** So many live on the last page that a voice is only made once it is heard. */
  get crowded() { return this.chapter === 'white'; }
  private calls: string[] = [];
  /** One call of everybody who is on the way, in that order. They are not all known at once, so each is asked for when it turns up. An empty list: they have come. */
  herd(all: readonly Voice[], mood: Mood) {
    const was = this.calls;
    this.calls = all.map((v) => `${voiceKey(v)}/${mood}/0`);
    for (const id of was) if (!this.calls.includes(id) && !this.voices.some((k) => id.startsWith(`${k}/`))) this.buffers.delete(id);
    for (const v of [...all].reverse()) {
      const id = `${voiceKey(v)}/${mood}/0`;
      if (!this.worker) this.voiceTake(v, mood, 0);
      else if (!was.includes(id) && !this.buffers.has(id)) this.worker.postMessage({ key: voiceKey(v), voice: v, only: mood } satisfies Order);
    }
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
    if (this.worker) this.worker.postMessage({ key, voice: v } satisfies Order);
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
