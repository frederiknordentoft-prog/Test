// The desk: foley, places, music, the room one is in, and a hard ceiling at -1 dB.
import type { Room } from './textures';

/** A parameter that glides. Keeps the automation list at two events however often it is moved (Safari never prunes it). */
export class Fader {
  private from: number; private goal: number; private t0 = 0; private tau = 0.01;
  constructor(readonly param: AudioParam, v: number) { this.from = this.goal = v; param.value = v; }
  at(now: number) { return this.goal + (this.from - this.goal) * Math.exp(-Math.max(0, now - this.t0) / this.tau); }
  to(v: number, now: number, tau: number) {
    if (Math.abs(v - this.goal) <= Math.abs(this.goal) * 0.004 + 1e-5) return;
    this.from = this.at(now); this.goal = v; this.t0 = now; this.tau = tau;
    this.param.cancelScheduledValues(0);
    this.param.setValueAtTime(this.from, now);
    this.param.setTargetAtTime(v, now, tau);
  }
}

/** Lower goes first when it gets crowded. */
export type Priority = 0 | 1 | 2;
const MAX_SHOTS = 26;
const CEILING = 0.89;
/** The Web Audio compressor adds 4.33 dB of make-up gain at these settings (measured). Most of it is wanted. */
const TRIM = 0.9;
/** How much each room answers. */
const ANSWER: Record<Room, number> = { musik: 0, stammer: 0.8, ude: 0.45, klippe: 1.15, stue: 0.8, hal: 1.15 };

function ceilingCurve(): Float32Array<ArrayBuffer> {
  const n = 2049, c = new Float32Array(n), knee = 0.7;
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1, a = Math.abs(x);
    c[i] = Math.sign(x) * (a < knee ? a : knee + (CEILING - knee) * Math.tanh((a - knee) / (CEILING - knee)));
  }
  return c;
}
/** A convolver only accepts impulses at the context's own rate. */
function atRate(b: AudioBuffer, rate: number): AudioBuffer {
  if (b.sampleRate === rate) return b;
  const k = b.sampleRate / rate, out = new AudioBuffer({ length: Math.floor(b.length / k), numberOfChannels: b.numberOfChannels, sampleRate: rate });
  for (let c = 0; c < b.numberOfChannels; c++) {
    const s = b.getChannelData(c), d = out.getChannelData(c);
    for (let i = 0; i < d.length; i++) { const p = i * k, j = Math.floor(p); d[i] = s[j]! + ((s[j + 1] ?? 0) - s[j]!) * (p - j); }
  }
  return out;
}

export class Mixer {
  /** Foley arrives at `near`; `send` is how the room hears it. */
  readonly near: GainNode; readonly send: GainNode; readonly bed: GainNode; readonly music: GainNode;
  /** Place and music step back a little while something happens. */
  readonly back: Fader;
  private master: GainNode; private masterFader: Fader; private hall: ConvolverNode; private shots = 0;
  /** Two rooms, so that one can die away while the next opens. */
  private rooms: { conv: ConvolverNode; gain: GainNode; fader: Fader; name: Room | null; until: number }[]; private at = 0;

  constructor(readonly ctx: BaseAudioContext) {
    const gain = (v: number, to?: AudioNode) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
    const clip = ctx.createWaveShaper(); clip.curve = ceilingCurve(); clip.connect(ctx.destination);
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -10; comp.knee.value = 6; comp.ratio.value = 12; comp.attack.value = 0.002; comp.release.value = 0.18;
    comp.connect(gain(TRIM, clip));
    this.master = gain(1, comp); this.masterFader = new Fader(this.master.gain, 1);
    this.near = gain(1, this.master); this.send = gain(1); const back = gain(1, this.master); this.back = new Fader(back.gain, 1); this.bed = gain(1, back); this.music = gain(1, back);
    this.hall = ctx.createConvolver(); this.hall.connect(gain(1, back)); this.music.connect(gain(0.55, this.hall));
    this.rooms = [0, 1].map(() => { const conv = ctx.createConvolver(), g = gain(0, this.master); conv.connect(g); return { conv, gain: g, fader: new Fader(g.gain, 0), name: null, until: 0 }; });
  }
  get hallReady() { return this.hall.buffer !== null; }
  setHall(impulse: AudioBuffer) { this.hall.buffer = atRate(impulse, this.ctx.sampleRate); }
  get room() { return this.rooms[this.at]!.name; }
  setRoom(name: Room, impulse: AudioBuffer, now: number) {
    const old = this.rooms[this.at]!;
    if (old.name) { old.fader.to(0, now, 0.5); old.until = now + 5; this.send.disconnect(old.conv); old.name = null; }
    this.at = 1 - this.at;
    // A convolver is only given an impulse once: Safari is unhappy when it is swapped while sounding.
    const it = this.rooms[this.at]!; it.conv.disconnect(); it.conv = this.ctx.createConvolver(); it.conv.connect(it.gain);
    it.conv.buffer = atRate(impulse, this.ctx.sampleRate); it.name = name; it.until = 0; this.send.connect(it.conv); it.fader.to(ANSWER[name], now, 0.2);
  }
  tick(now: number) { for (const r of this.rooms) if (r.until && now > r.until) { r.conv.disconnect(); r.until = 0; } }
  setMaster(v: number, tau: number) { this.masterFader.to(v, this.ctx.currentTime, tau); }

  /** far: 0 at the hand, 1 heard only from across the room. */
  shot(b: AudioBuffer, o: { gain: number; pan: number; rate: number; when: number; far: number }, priority: Priority) {
    if (this.shots >= MAX_SHOTS - (2 - priority) * 6) return;
    const { ctx } = this, s = ctx.createBufferSource(), p = ctx.createStereoPanner(), dry = ctx.createGain(), wet = ctx.createGain();
    s.buffer = b; s.playbackRate.value = o.rate; p.pan.value = o.pan; dry.gain.value = o.gain * (1 - 0.6 * o.far); wet.gain.value = o.gain * (0.12 + 0.75 * o.far);
    s.connect(p); p.connect(dry).connect(this.near); p.connect(wet).connect(this.send);
    this.shots++;
    s.onended = () => { this.shots--; s.disconnect(); p.disconnect(); dry.disconnect(); wet.disconnect(); };
    s.start(o.when);
  }
}
