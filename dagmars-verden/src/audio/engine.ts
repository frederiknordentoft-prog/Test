import { clamp, lerp } from '../core/math';
import { rng } from '../core/rng';
import type { Ambience, AudioApi, OneShot } from './api';
import { Bank, voiceKey } from './bank';
import type { Texture } from './catalog';
import { between } from './dsp';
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
  constructor(private ctx: BaseAudioContext, private bank: Bank, private tex: Texture, private dark: number, private bright: number, to: AudioNode, pan = 0) {
    this.tone = ctx.createBiquadFilter(); this.tone.type = 'lowpass'; this.tone.Q.value = 0.2;
    const g = ctx.createGain();
    this.tone.connect(g);
    if (pan) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p).connect(to); } else g.connect(to);
    this.gain = new Fader(g.gain, 0); this.hz = new Fader(this.tone.frequency, dark);
  }
  tick(level: number, now: number, tau = 0.6) {
    const b = this.bank.get(`tex/${this.tex}`);
    if (level > 0.003) {
      this.quietSince = now;
      if (!this.src && b) { this.src = this.ctx.createBufferSource(); this.src.buffer = b; this.src.loop = true; this.src.connect(this.tone); this.src.start(now); }
    } else if (this.src && now - this.quietSince > 6) { this.src.stop(); this.src.disconnect(); this.src = null; }
    this.gain.to(level ** 1.3, now, tau);
    this.hz.to(this.dark + (this.bright - this.dark) * level ** 1.2, now, tau);
  }
}

/** What is heard now and then from far off: between the trunks, over the night fields, in the deep. The last one in the forest, the pigeon, comes back with the colour. */
const FAR = { leaves: ['twig', 'cone', 'knock', 'pigeon'], crickets: ['owl', 'drip', 'twig'], deepwater: ['bubbles', 'settle', 'drip'] } as const satisfies Partial<Record<keyof Ambience, readonly OneShot[]>>;
type Region = keyof typeof FAR;
const NIGHT = ['crickets', 'deepwater', 'high', 'swarm', 'moths', 'rub', 'under', 'hush'] as const;
const LOOPS = ['wind', 'sea', 'leaves', 'water', 'crickets', 'deepwater', 'high', 'swarm', 'moths', 'rub'] as const;

/** Everything that makes sound, on any context: live, or offline in the lab. The owner calls tick() about ten times a second. */
export class Engine {
  readonly mixer: Mixer;
  private pen: PenSound; private score: Music; private weather: Record<(typeof LOOPS)[number] | 'breathIn' | 'breathOut', Weather>;
  private lastTake = new Map<string, number>(); private lastAt = new Map<string, number>();
  private r = rng(0x5eed); private air: Required<Ambience> = { wind: 0, sea: 0, leaves: 0, water: 0, breath: 0, crickets: 0, deepwater: 0, high: 0, swarm: 0, moths: 0, rub: 0, under: 0, hush: 0 }; private ducked = 0; private musicVolume = 1; private warm = 0;
  /** The wood: where it was, and how far it has moved since it last ticked and groaned. */
  private bent = { at: -9, tick: 0, groan: 0 }; private farAt = -1; private farLast = -1; private region: Region | null = null;
  /** The thread: strain last time, and how much creaking is saved up. */
  private silk = { at: 0, saved: 0, t: 0 };

  constructor(readonly ctx: BaseAudioContext, readonly bank: Bank, seed = 1) {
    this.mixer = new Mixer(ctx);
    this.pen = new PenSound(ctx, bank, this.mixer.near);
    this.score = new Music(ctx, bank, this.mixer.music, seed);
    const weather = (tex: Texture, dark: number, bright: number, pan = 0) => new Weather(ctx, bank, tex, dark, bright, this.mixer.weather, pan);
    this.weather = { wind: weather('wind', 260, 7000), sea: weather('sea', 420, 7500), leaves: weather('leaves', 700, 6000), water: weather('water', 900, 5000), breathIn: weather('breathIn', 240, 3400), breathOut: weather('breathOut', 160, 2300),
      crickets: weather('crickets', 3000, 9000), deepwater: weather('deepwater', 300, 2600), high: weather('high', 900, 8000), swarm: weather('swarm', 3000, 9000), moths: weather('moths', 900, 7000),
      // It comes from behind, and behind is to the left.
      rub: weather('rub', 240, 4200, -0.45) };
  }
  tick() {
    const now = this.ctx.currentTime;
    if (!this.mixer.roomReady) { const hall = this.bank.get('tex/hall'); if (hall) this.mixer.setRoom(hall); }
    this.pen.tick(now);
    const { air, weather: w } = this, open = (1 - 0.7 * this.ducked) * (1 - 0.75 * air.hush);
    this.mixer.under(air.under, now);
    this.score.hold(air.hush);
    for (const k of LOOPS) w[k].tick(air[k] * open, now, k === 'rub' ? 0.09 : air.hush ? 0.2 : 0.6);
    w.breathIn.tick(Math.max(0, air.breath) * open, now, 0.12); w.breathOut.tick(Math.max(0, -air.breath) * open, now, 0.12);
    this.far(now);
    if (this.musicVolume > 0) this.score.tick(now);
  }
  setVolume(master: number, music: number) { this.musicVolume = music; this.mixer.setMaster(taper(master), 0.05); this.mixer.setMusic(taper(music), 0.15); }
  penStart(tool: Tool) { this.pen.start(tool); this.tap(tool); }
  penMove(speed: number, pressure: number) { this.pen.move(speed, pressure); }
  penStop() { this.pen.stop(); }

  play(name: OneShot, o: { gain?: number; pan?: number; rate?: number; at?: number } = {}) {
    const recipe = SHOTS[name], now = this.ctx.currentTime;
    // The same sound twice within a blink is one event reported twice. Eight legs on a thread would drown everything else.
    if (now - (this.lastAt.get(name) ?? -1) < (name === 'pluck' ? 0.14 : 0.045)) return;
    this.lastAt.set(name, now);
    // What has a pitch must hit it; anything else may be a little off every time. Two feet side by side are not one note.
    const at = clamp((o.at ?? 0.5) + (name === 'pluck' ? between(this.r, -0.14, 0.14) : 0), 0, 1);
    const tune = recipe.midi ? 2 ** ((this.score.key(at, recipe.midi - 9, recipe.midi + 9, now) - recipe.midi) / 12) : lerp(0.965, 1.035, this.r());
    this.shoot(`shot/${name}`, recipe.takes, recipe.far ? 'far' : 'near', o.gain ?? 1, o.pan ?? 0, (o.rate ?? 1) * tune, recipe.takes === 1 ? 2 : 1);
    if (name === 'reveal') this.score.flourish();
  }
  footstep(surface: string, mass: number, pan = 0) {
    // 0 for a feather of a creature, 1 for something that makes the ground answer.
    const w = clamp(Math.log2(Math.max(0.5, mass) / 1.5) / 5, 0, 1), soft = lerp(0.8, 1.05, this.r());
    this.shoot(`step/${surface}`, STEP_TAKES, 'near', lerp(0.7, 1.1, w) * soft, pan, lerp(1.32, 0.82, w) * lerp(0.96, 1.04, this.r()), 0);
    // Resin takes the weight on slowly, water half of it.
    if (w > 0.12 && surface !== 'resin' && surface !== 'thread') this.shoot('thump', STEP_TAKES, 'near', w ** 1.4 * soft * (surface === 'mud' ? 0.5 : surface === 'deep' ? 0.35 : 1), pan, lerp(1.45, 0.78, w), 0);
  }
  speak(v: Parameters<AudioApi['speak']>[0], mood: Parameters<AudioApi['speak']>[1], pan = 0) {
    this.bank.addVoice(v);
    const take = this.take(voiceKey(v), VOICE_TAKES);
    this.mixer.shot(this.bank.voiceTake(v, mood, take), 'near', { gain: 1, pan, rate: 1, when: this.ctx.currentTime }, 2);
  }
  ambience(a: Ambience) {
    const { air } = this, breath = clamp(a.breath ?? 0, -1, 1);
    if (air.breath <= 0 && breath > 0) this.score.lean(this.ctx.currentTime);
    air.wind = clamp(a.wind, 0, 1); air.sea = clamp(a.sea, 0, 1); air.leaves = clamp(a.leaves ?? 0, 0, 1); air.water = clamp(a.water ?? 0, 0, 1); air.breath = breath;
    for (const k of NIGHT) air[k] = clamp(a[k] ?? 0, 0, 1);
  }
  groan(at: number, pan = 0) {
    const { bent } = this, moved = Math.abs(at - bent.at);
    bent.at = at;
    if (moved > 0.2 || !moved) return;
    bent.tick += moved; bent.groan += moved;
    // The tighter it is bent, the higher it speaks.
    const rate = lerp(0.82, 1.22, clamp(at, 0, 1));
    if (bent.groan > 0.24) { bent.groan = bent.tick = 0; this.play('groan', { pan, rate, gain: lerp(0.7, 1, at) }); }
    else if (bent.tick > 0.05) { bent.tick = 0; this.play('tick', { pan, rate, gain: lerp(0.5, 1, this.r()) }); }
  }
  /** It speaks while it is being stretched, and the more of its strength is used, the more often of itself. */
  thread(strain: number, pan = 0) {
    const { silk } = this, now = this.ctx.currentTime, s = clamp(strain, 0, 1), dt = clamp(now - silk.t, 0, 0.1);
    silk.saved += Math.max(0, s - silk.at) * 1.6 + dt * 0.6 * s ** 3;
    silk.at = s; silk.t = now;
    if (s < 0.05) silk.saved = 0;
    if (silk.saved < 0.5) return;
    silk.saved = 0.25 * this.r();
    this.play('threadCreak', { pan, rate: lerp(0.72, 1.4, s), gain: lerp(0.45, 1.15, s) });
  }
  music(m: MusicState) { this.warm = m.warmth; this.score.set(m); }
  duck(v: number) { this.ducked = clamp(v, 0, 1); this.score.duck(this.ducked); }

  /** Something far off, once or twice a minute, never the same twice running and never on the beat. */
  private far(now: number) {
    const { air, r } = this, where = (Object.keys(FAR) as Region[]).find((k) => air[k] >= 0.05) ?? null;
    if (where !== this.region || !where) { this.region = where; this.farAt = this.farLast = -1; if (!where) return; }
    if (this.farAt < 0) this.farAt = now + between(r, 6, 16);
    if (now < this.farAt) return;
    this.farAt = now + between(r, 17, 46);
    const kinds: readonly OneShot[] = FAR[where], k = nextTake(r, kinds.length - (where !== 'leaves' || this.warm > 0.5 ? 0 : 1), this.farLast), beat = this.score.beat(now), aim = (r() < 0.5 ? 0.25 : 0.75) + between(r, -0.07, 0.07);
    this.farLast = k;
    this.shoot(`shot/${kinds[k]!}`, SHOTS[kinds[k]!].takes, 'far', (1 - 0.6 * this.ducked) * (1 - 0.9 * air.hush) * between(r, 0.6, 1), between(r, -0.9, 0.9), between(r, 0.94, 1.05), 0, now + ((aim - beat.at + 1) % 1) * beat.len);
  }
  /** Nib, hair or rubber meeting the sheet. */
  private tap(tool: Tool) {
    if (tool === 'wash' || tool === 'eraser' || tool === 'feather') this.shoot('shot/touch', SHOTS.touch.takes, 'near', 0.45, 0, 1.15, 1);
    else this.shoot('shot/paperTap', SHOTS.paperTap.takes, 'near', 0.3, 0, 1.55, 1);
  }
  private take(key: string, n: number): number { const k = nextTake(this.r, n, this.lastTake.get(key) ?? -1); this.lastTake.set(key, k); return k; }
  private shoot(key: string, takes: number, bus: 'near' | 'far', gain: number, pan: number, rate: number, priority: 0 | 1 | 2, when = this.ctx.currentTime) {
    const b = this.bank.get(`${key}/${this.take(key, takes)}`);
    if (b) this.mixer.shot(b, bus, { gain, pan: clamp(pan, -1, 1), rate, when }, priority);
  }
}

const TICK_MS = 90, STUCK_MS = 1500;
type AudioSessionNavigator = Navigator & { audioSession?: { type: string } };

/** The live engine. Sounds render in a worker from the moment this is called; nothing is heard before unlock(). */
export function createAudio(seed = 1): AudioApi {
  const bank = Bank.background();
  let ctx: AudioContext | null = null, engine: Engine | null = null, asleep = false, askedAt = -1e9, seenTime = -1, seenAt = 0;
  // Kept, so that what was asked for before the first gesture is in place when the sound opens.
  const volume = { master: 1, music: 1 }, score: MusicState = { place: null, pulse: 0, melody: 0, warmth: 0 };
  let ducked = 0, air: Ambience = { wind: 0, sea: 0 };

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
    groan(at, pan) { live()?.groan(at, pan); },
    thread(strain, pan) { live()?.thread(strain, pan); },
    ambience(a) { air = a; engine?.ambience(a); },
    music(m) { bank.visit(m.place); Object.assign(score, { drive: undefined, whole: undefined }, m); engine?.music(m); },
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
