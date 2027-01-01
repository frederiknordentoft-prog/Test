// The desk: near and far foley, music, weather, one room, and a hard ceiling at -1 dB.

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

export type BusName = 'near' | 'far';
export type ShotOpts = { gain: number; pan: number; rate: number; when: number };
/** Lower goes first when it gets crowded. */
export type Priority = 0 | 1 | 2;
const MAX_SHOTS = 26;
const CEILING = 0.89;
/** The Web Audio compressor adds 4.33 dB of make-up gain at these settings (measured); 2.4 of them are wanted, for about -18 LUFS in full colour. */
const TRIM = 0.8;
/** Hz of the low-pass in the air and at the bottom. */
const OPEN = 20000, SUNK = 720;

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
  readonly near: GainNode; readonly far: GainNode; readonly weather: GainNode;
  /** Music arrives here after its own faders; the reverb hears the same. */
  readonly music: GainNode;
  private room: ConvolverNode; private master: GainNode; private masterFader: Fader; private musicFader: Fader;
  private shots = 0; private veils: Fader[] = []; private depth: Fader; private around: Fader;

  constructor(readonly ctx: BaseAudioContext) {
    const gain = (v: number, to?: AudioNode) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
    const clip = ctx.createWaveShaper(); clip.curve = ceilingCurve(); clip.connect(ctx.destination);
    const trim = gain(TRIM, clip), comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -10; comp.knee.value = 6; comp.ratio.value = 12; comp.attack.value = 0.002; comp.release.value = 0.18;
    comp.connect(trim);
    this.master = gain(1, comp);
    this.room = ctx.createConvolver();
    this.room.connect(gain(1, this.master));
    // Water closes over all but what is at hand. Wide open it is above hearing.
    const veil = (v: number) => { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 0.2; f.connect(this.master); this.veils.push(new Fader(f.frequency, OPEN)); return [gain(v, f), f] as const; };
    const [far, farOut] = veil(1.3), [weather] = veil(0.3), [music, musicOut] = veil(1), sent = gain(0.42, this.room);
    this.near = gain(1.5, this.master); this.far = far; this.weather = weather; this.music = music;
    const close = gain(0.06, this.room); this.near.connect(close); this.around = new Fader(close.gain, 0.06); farOut.connect(gain(0.45, this.room)); musicOut.connect(sent);
    this.depth = new Fader(sent.gain, 0.42);
    this.masterFader = new Fader(this.master.gain, 1); this.musicFader = new Fader(this.music.gain, 1);
  }
  /** 0 in the air .. 1 deep down, where there is also more room around the music. */
  under(v: number, now: number) { for (const f of this.veils) f.to(OPEN * (SUNK / OPEN) ** v, now, 0.25); this.depth.to(0.42 + 0.34 * v, now, 0.5); }
  /** 0 at the hand .. 1 alone in a very large one. */
  space(v: number, now: number) { this.around.to(0.06 + 0.5 * v, now, 0.8); }
  get roomReady() { return this.room.buffer !== null; }
  setRoom(impulse: AudioBuffer) { this.room.buffer = atRate(impulse, this.ctx.sampleRate); }
  setMaster(v: number, tau: number) { this.masterFader.to(v, this.ctx.currentTime, tau); }
  setMusic(v: number, tau: number) { this.musicFader.to(v, this.ctx.currentTime, tau); }

  shot(b: AudioBuffer, bus: BusName, o: ShotOpts, priority: Priority) {
    if (this.shots >= MAX_SHOTS - (2 - priority) * 6) return;
    const { ctx } = this, s = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner();
    s.buffer = b; s.playbackRate.value = o.rate; g.gain.value = o.gain; p.pan.value = o.pan;
    s.connect(g).connect(p).connect(this[bus]);
    this.shots++;
    s.onended = () => { this.shots--; s.disconnect(); g.disconnect(); p.disconnect(); };
    s.start(o.when);
  }
}
