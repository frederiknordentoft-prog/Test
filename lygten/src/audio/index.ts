// The live sound. Sounds render in a worker from the moment this is called; nothing is heard before unlock().
import { clamp } from '../core/math';
import { Bank } from './bank';
import { Engine, type Scene } from './engine';

export type Sound = {
  /** Call on pointerdown. Idempotent; also wakes the sound after a call, Siri or a while in the background. */
  unlock(): void;
  /** A soft change of place, 1-2 s. */
  scene(o: { beds: { bed: string; level?: number }[]; music: string | null }): void;
  /** True while she reads: music gone, the place behind a door. */
  reading(on: boolean): void;
  /** An unknown name becomes the nearest known. */
  cue(name: string, gain?: number, pan?: number): void;
  step(who: 'sif' | 'nat', kind: string): void;
  ui(name: 'tryk' | 'blad' | 'bog' | 'ord' | 'taend'): void;
  /** 0..1 while somebody reads aloud. */
  duck(v: number): void;
  /** 0..1, felt as a slider. */
  volume(v: number): void;
  suspend(): void; resume(): void;
};

const TICK_MS = 90, STUCK_MS = 1500;
type AudioSessionNavigator = Navigator & { audioSession?: { type: string } };

export function createSound(): Sound {
  const bank = Bank.background();
  let ctx: AudioContext | null = null, engine: Engine | null = null, broken = false, asleep = false, askedAt = -1e9, seenTime = -1, seenAt = 0;
  // Kept, so that what was asked for before the first gesture is in place when the sound opens.
  let loud = 1, ducked = 0, reads = false, place: Scene | null = null;

  const wake = () => {
    if (!ctx || asleep) return;
    askedAt = performance.now();
    // Safari can also be 'interrupted' (a call, Siri). It may refuse until the next gesture, which calls unlock() again.
    if (ctx.state !== 'running') ctx.resume().catch(() => undefined);
  };
  const rise = () => {
    if (!ctx) return;
    asleep = false;
    wake();
    engine?.mixer.setMaster(loud ** 2, 0.05);
  };
  const open = (): Engine => {
    const session = (navigator as AudioSessionNavigator).audioSession;
    if (session) session.type = 'playback';
    const c = ctx = new AudioContext({ latencyHint: 'interactive' }), e = new Engine(c, bank), hush = c.createBufferSource();
    e.mixer.setMaster(loud ** 2, 0.05); e.duck(ducked); if (place) e.scene(place); e.read(reads);
    hush.buffer = c.createBuffer(1, 1, c.sampleRate); hush.connect(c.destination); hush.start();
    c.onstatechange = () => { if (c.state !== 'running') wake(); };
    window.setInterval(() => { if (watch(c)) e.tick(); }, TICK_MS);
    return e;
  };
  /** True while the clock moves. After a call, Siri or a while in the background iPadOS may leave the sound asleep, or say 'running' with a clock that stands still. */
  const watch = (c: AudioContext): boolean => {
    const now = performance.now();
    if (asleep) { seenAt = now; return false; }
    if (c.state === 'running' && c.currentTime !== seenTime) { seenTime = c.currentTime; seenAt = now; return true; }
    if (now - seenAt > STUCK_MS && now - askedAt > STUCK_MS) {
      // Only a round trip through suspend() moves a clock that has stopped.
      if (c.state === 'running') { askedAt = now; c.suspend().then(wake, wake); } else wake();
    }
    return false;
  };
  /** Only while time is actually moving: sounds queued on a stopped clock would all go off at once later. */
  const live = () => {
    if (!engine || asleep) return null;
    const now = performance.now(), moving = ctx!.state === 'running' && (ctx!.currentTime !== seenTime || now - seenAt < 400);
    return moving || now - askedAt < 250 ? engine : null;
  };

  // Safari opens the sound when a finger is lifted, not when it comes down. unlock() on the way down makes everything ready; this lets it be heard.
  for (const t of ['pointerup', 'touchend', 'click', 'keydown'] as const) window.addEventListener(t, () => { if (ctx && !asleep && ctx.state !== 'running') rise(); }, { capture: true, passive: true });

  return {
    unlock() {
      if (broken) return;
      try { engine ??= open(); rise(); } catch (e) { broken = true; console.warn('lyd: ingen lyd her', e); }
    },
    scene(o) { place = o; if (engine) engine.scene(o); else bank.need(Engine.parts(o).ids); },
    reading(on) { reads = on; engine?.read(on); },
    cue(name, gain, pan) { live()?.cue(name, gain, pan); },
    step(who, kind) { live()?.step(who, kind); },
    ui(name) { live()?.ui(name); },
    duck(v) { ducked = v; engine?.duck(v); },
    volume(v) { loud = clamp(v, 0, 1); if (!asleep) engine?.mixer.setMaster(loud ** 2, 0.05); },
    suspend() {
      if (!ctx || asleep) return;
      asleep = true;
      engine?.mixer.setMaster(0, 0.012);
      window.setTimeout(() => { if (asleep) void ctx!.suspend(); }, 70);
    },
    resume: rise,
  };
}
