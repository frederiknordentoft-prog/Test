import { clamp, lerp } from '../core/math';
import { rng } from '../core/rng';
import type { AudioApi, OneShot } from './api';
import { Bank, voiceKey } from './bank';
import type { Texture } from './catalog';
import { SHOTS, STEP_TAKES } from './foley';
import { Fader, Mixer } from './mixer';
import { Music, type MusicState } from './music';
import { PenSound, type Tool } from './pen';
import { VOICE_TAKES, voiceOf } from './voice';

/** Loudness is felt roughly as the square of a slider. */
const taper = (v: number) => clamp(v, 0, 1) ** 2;
/** A new number in 0..n-1, never the previous one. */
export function nextTake(r: () => number, n: number, prev: number): number {
  if (n < 2) return 0;
  const k = Math.floor(r() * (prev < 0 ? n : n - 1));
  return prev >= 0 && k >= prev ? k + 1 : k;
}

/** One endless weather loop that is only running while it can be heard. */
class Weather {
  private src: AudioBufferSourceNode | null = null;
  private tone: BiquadFilterNode; private gain: Fader; private hz: Fader; private quietSince = 0;
  constructor(private ctx: BaseAudioContext, private bank: Bank, private tex: Texture, private dark: number, private bright: number, to: AudioNode) {
    this.tone = ctx.createBiquadFilter(); this.tone.type = 'lowpass'; this.tone.Q.value = 0.2;
    const g = ctx.createGain();
    this.tone.connect(g).connect(to);
    this.gain = new Fader(g.gain, 0); this.hz = new Fader(this.tone.frequency, dark);
  }
  tick(level: number, now: number) {
    const b = this.bank.get(`tex/${this.tex}`);
    if (level > 0.003) {
      this.quietSince = now;
      if (!this.src && b) { this.src = this.ctx.createBufferSource(); this.src.buffer = b; this.src.loop = true; this.src.connect(this.tone); this.src.start(now); }
    } else if (this.src && now - this.quietSince > 6) { this.src.stop(); this.src.disconnect(); this.src = null; }
    this.gain.to(level ** 1.3, now, 0.6);
    this.hz.to(this.dark + (this.bright - this.dark) * level ** 1.2, now, 0.6);
  }
}

/** Everything that makes sound, on any context: live, or offline in the lab. The owner calls tick() about ten times a second. */
export class Engine {
  readonly mixer: Mixer;
  private pen: PenSound; private score: Music; private wind: Weather; private sea: Weather;
  private lastTake = new Map<string, number>(); private lastAt = new Map<string, number>();
  private r = rng(0x5eed); private air = { wind: 0, sea: 0 }; private ducked = 0; private musicVolume = 1;

  constructor(readonly ctx: BaseAudioContext, readonly bank: Bank, seed = 1) {
    this.mixer = new Mixer(ctx);
    this.pen = new PenSound(ctx, bank, this.mixer.near);
    this.score = new Music(ctx, bank, this.mixer.music, seed);
    this.wind = new Weather(ctx, bank, 'wind', 260, 7000, this.mixer.weather);
    this.sea = new Weather(ctx, bank, 'sea', 420, 7500, this.mixer.weather);
  }
  tick() {
    const now = this.ctx.currentTime;
    if (!this.mixer.roomReady) { const hall = this.bank.get('tex/hall'); if (hall) this.mixer.setRoom(hall); }
    this.pen.tick(now);
    const open = 1 - 0.7 * this.ducked;
    this.wind.tick(this.air.wind * open, now); this.sea.tick(this.air.sea * open, now);
    if (this.musicVolume > 0) this.score.tick(now);
  }
  setVolume(master: number, music: number) { this.musicVolume = music; this.mixer.setMaster(taper(master), 0.05); this.mixer.setMusic(taper(music), 0.15); }
  penStart(tool: Tool) { this.pen.start(tool); this.tap(tool); }
  penMove(speed: number, pressure: number) { this.pen.move(speed, pressure); }
  penStop() { this.pen.stop(); }

  play(name: OneShot, o: { gain?: number; pan?: number; rate?: number } = {}) {
    const recipe = SHOTS[name], now = this.ctx.currentTime;
    // The same sound twice within a blink is one event reported twice.
    if (now - (this.lastAt.get(name) ?? -1) < 0.045) return;
    this.lastAt.set(name, now);
    this.shoot(`shot/${name}`, recipe.takes, recipe.far ? 'far' : 'near', o.gain ?? 1, o.pan ?? 0, (o.rate ?? 1) * lerp(0.965, 1.035, this.r()), recipe.takes === 1 ? 2 : 1);
    if (name === 'reveal') this.score.flourish();
  }
  footstep(surface: string, mass: number, pan = 0) {
    // 0 for a feather of a creature, 1 for something that makes the ground answer.
    const w = clamp(Math.log2(Math.max(0.5, mass) / 1.5) / 5, 0, 1), soft = lerp(0.8, 1.05, this.r());
    this.shoot(`step/${surface}`, STEP_TAKES, 'near', lerp(0.7, 1.1, w) * soft, pan, lerp(1.32, 0.82, w) * lerp(0.96, 1.04, this.r()), 0);
    if (w > 0.12) this.shoot('thump', STEP_TAKES, 'near', w ** 1.4 * soft, pan, lerp(1.45, 0.78, w), 0);
  }
  speak(v: Parameters<AudioApi['speak']>[0], mood: Parameters<AudioApi['speak']>[1], pan = 0) {
    this.bank.addVoice(v);
    const take = this.take(voiceKey(v), VOICE_TAKES);
    this.mixer.shot(this.bank.voiceTake(v, mood, take), 'near', { gain: 1, pan, rate: 1, when: this.ctx.currentTime }, 2);
  }
  ambience(a: { wind: number; sea: number }) { this.air.wind = clamp(a.wind, 0, 1); this.air.sea = clamp(a.sea, 0, 1); }
  music(m: MusicState) { this.score.set(m); }
  duck(v: number) { this.ducked = clamp(v, 0, 1); this.score.duck(this.ducked); }

  /** Nib, hair or rubber meeting the sheet. */
  private tap(tool: Tool) {
    if (tool === 'wash' || tool === 'eraser' || tool === 'feather') this.shoot('shot/touch', SHOTS.touch.takes, 'near', 0.45, 0, 1.15, 1);
    else this.shoot('shot/paperTap', SHOTS.paperTap.takes, 'near', 0.3, 0, 1.55, 1);
  }
  private take(key: string, n: number): number { const k = nextTake(this.r, n, this.lastTake.get(key) ?? -1); this.lastTake.set(key, k); return k; }
  private shoot(key: string, takes: number, bus: 'near' | 'far', gain: number, pan: number, rate: number, priority: 0 | 1 | 2) {
    const b = this.bank.get(`${key}/${this.take(key, takes)}`);
    if (b) this.mixer.shot(b, bus, { gain, pan: clamp(pan, -1, 1), rate, when: this.ctx.currentTime }, priority);
  }
}

const TICK_MS = 90, STUCK_MS = 1500;
type AudioSessionNavigator = Navigator & { audioSession?: { type: string } };

/** The live engine. Sounds render in a worker from the moment this is called; nothing is heard before unlock(). */
export function createAudio(seed = 1): AudioApi {
  const bank = Bank.background();
  let ctx: AudioContext | null = null, engine: Engine | null = null, asleep = false, askedAt = -1e9, seenTime = -1, seenAt = 0;
  // Kept, so that what was asked for before the first gesture is in place when the sound opens.
  const volume = { master: 1, music: 1 }, air = { wind: 0, sea: 0 }, score: MusicState = { place: null, pulse: 0, melody: 0, warmth: 0 };
  let ducked = 0;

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
    engine?.setVolume(volume.master, volume.music);
  };
  const open = (): Engine => {
    const session = (navigator as AudioSessionNavigator).audioSession;
    if (session) session.type = 'playback';
    ctx = new AudioContext({ latencyHint: 'interactive' });
    const e = new Engine(ctx, bank, seed), hush = ctx.createBufferSource();
    e.setVolume(volume.master, volume.music); e.ambience(air); e.music(score); e.duck(ducked);
    hush.buffer = ctx.createBuffer(1, 1, ctx.sampleRate); hush.connect(ctx.destination); hush.start();
    ctx.onstatechange = () => { if (ctx!.state !== 'running') wake(); };
    window.setInterval(() => { if (watch(ctx!)) e.tick(); }, TICK_MS);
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
  for (const t of ['pointerup', 'touchend', 'click', 'keydown'] as const) window.addEventListener(t, () => { if (ctx && ctx.state !== 'running') rise(); }, { capture: true, passive: true });

  return {
    unlock() {
      engine ??= open();
      rise();
    },
    setVolume(master, music) { volume.master = master; volume.music = music; engine?.setVolume(master, music); },
    penStart(ink, wash) { live()?.penStart(wash ? 'wash' : ink); },
    eraserStart() { live()?.penStart('eraser'); },
    penMove(speed, pressure) { live()?.penMove(speed, pressure); },
    penStop() { engine?.penStop(); },
    play(name, opts) { live()?.play(name, opts); },
    footstep(surface, mass, pan) { live()?.footstep(surface, mass, pan); },
    makeVoice(rig, a, p) { const v = voiceOf(rig, a, p); bank.addVoice(v); return v; },
    speak(v, mood, pan) { live()?.speak(v, mood, pan); },
    ambience(a) { air.wind = a.wind; air.sea = a.sea; engine?.ambience(a); },
    music(m) { score.place = m.place; score.pulse = m.pulse; score.melody = m.melody; score.warmth = m.warmth; engine?.music(m); },
    duck(v) { ducked = v; engine?.duck(v); },
    suspend() {
      if (!ctx || asleep) return;
      asleep = true;
      engine!.mixer.setMaster(0, 0.012);
      window.setTimeout(() => { if (asleep) void ctx!.suspend(); }, 70);
    },
    resume: rise,
  };
}
