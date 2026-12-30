// The pen. Paper is a profile that the nib reads: the faster it moves, the faster the fibres go by, while nib,
// paper and table keep their own resonances. Two loops, five filters, no allocation per frame.
import { clamp } from '../core/math';
import type { InkId } from '../core/types';
import type { Bank } from './bank';
import type { Texture } from './catalog';
import { Fader } from './mixer';

export type Tool = InkId | 'wash' | 'eraser';
type Timbre = {
  /** What the tip reads (follows speed) and what lies under it (steady). */
  grain: Texture; bed: Texture;
  /** Levels, and the resonance of the tip: Hz, q. */
  grainGain: number; bedGain: number; tipHz: number; tipQ: number;
  /** Bed colour at rest; opens with speed. */
  bedHz: number; open: number;
  /** Body of the table under the hand. */
  table: number;
  /** Rate of the grain at slow and at fast. */
  slow: number; fast: number;
};
const TIMBRE: Record<Tool, Timbre> = {
  // A steel nib: dry, precise, a little singing.
  ink: { grain: 'penTooth', bed: 'penHush', grainGain: 1.25, bedGain: 0.42, tipHz: 2100, tipQ: 0.8, bedHz: 1500, open: 2600, table: 0.5, slow: 0.35, fast: 1.5 },
  // Chalk made of down: almost only air.
  feather: { grain: 'penTooth', bed: 'penHush', grainGain: 0.4, bedGain: 0.95, tipHz: 3400, tipQ: 0.5, bedHz: 2500, open: 3800, table: 0.16, slow: 0.7, fast: 2.1 },
  graphite: { grain: 'penTooth', bed: 'penHush', grainGain: 1.5, bedGain: 0.75, tipHz: 1250, tipQ: 0.9, bedHz: 800, open: 1500, table: 0.9, slow: 0.3, fast: 1.05 },
  amber: { grain: 'rubber', bed: 'penHush', grainGain: 0.8, bedGain: 0.3, tipHz: 950, tipQ: 0.8, bedHz: 900, open: 1100, table: 0.6, slow: 0.55, fast: 1 },
  glow: { grain: 'penTooth', bed: 'brushWet', grainGain: 0.5, bedGain: 0.6, tipHz: 4200, tipQ: 1.2, bedHz: 1900, open: 3000, table: 0.2, slow: 0.6, fast: 1.7 },
  wash: { grain: 'brushWet', bed: 'penHush', grainGain: 0.9, bedGain: 0.26, tipHz: 1250, tipQ: 0.4, bedHz: 700, open: 1500, table: 0.25, slow: 0.72, fast: 1.18 },
  eraser: { grain: 'rubber', bed: 'penHush', grainGain: 1.35, bedGain: 0.3, tipHz: 700, tipQ: 0.5, bedHz: 600, open: 900, table: 0.8, slow: 0.7, fast: 1.25 },
};
/** Tern/s of brisk handwriting. */
const BRISK = 18;

export class PenSound {
  private tip: BiquadFilterNode; private bedTone: BiquadFilterNode; private table: BiquadFilterNode;
  private grainGain: Fader; private bedGain: Fader; private tableGain: Fader; private bedHz: Fader;
  private out: GainNode;
  private live: { grain: AudioBufferSourceNode; bed: AudioBufferSourceNode; rate: Fader; t: Timbre } | null = null;
  private movedAt = 0; private strokes = 0;

  constructor(private ctx: BaseAudioContext, private bank: Bank, to: AudioNode) {
    const filter = (type: BiquadFilterType, f: number, q: number) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
    this.out = ctx.createGain(); this.out.gain.value = 0.15; this.out.connect(to);
    this.tip = filter('peaking', 2000, 0.8); this.tip.gain.value = 9;
    this.bedTone = filter('lowpass', 1500, 0.3);
    this.table = filter('bandpass', 210, 1.4);
    const g = () => { const n = ctx.createGain(); n.connect(this.out); return n; };
    const a = g(), b = g(), c = g();
    this.tip.connect(a); this.bedTone.connect(b); this.table.connect(c);
    this.tip.connect(this.table); this.bedTone.connect(this.table);
    this.grainGain = new Fader(a.gain, 0); this.bedGain = new Fader(b.gain, 0); this.tableGain = new Fader(c.gain, 0); this.bedHz = new Fader(this.bedTone.frequency, 1500);
  }

  start(tool: Tool) {
    this.stop();
    const t = TIMBRE[tool], grainB = this.bank.get(`tex/${t.grain}`), bedB = this.bank.get(`tex/${t.bed}`), now = this.ctx.currentTime;
    if (!grainB || !bedB) return;
    this.tip.frequency.value = t.tipHz; this.tip.Q.value = t.tipQ;
    const loop = (b: AudioBuffer, to: AudioNode) => {
      const s = this.ctx.createBufferSource();
      s.buffer = b; s.loop = true; s.connect(to);
      // Never the same piece of paper twice in a row.
      s.start(now, (this.strokes * 1.618 * 0.37 * b.duration) % b.duration);
      return s;
    };
    const grain = loop(grainB, this.tip), bed = loop(bedB, this.bedTone);
    this.live = { grain, bed, rate: new Fader(grain.playbackRate, t.slow), t };
    this.strokes++; this.movedAt = now;
  }

  move(speed: number, pressure: number) {
    const l = this.live;
    if (!l) return;
    const now = this.ctx.currentTime, s = clamp(speed / BRISK, 0, 1.7), p = clamp(pressure, 0, 1), t = l.t;
    const flow = s <= 0.004 ? 0 : (s / (s + 0.38)) * 1.38 * (0.35 + 0.65 * p ** 0.8);
    const tau = flow > 0 ? 0.018 : 0.03;
    this.movedAt = now;
    l.rate.to(t.slow + (t.fast - t.slow) * Math.min(1.35, s), now, 0.03);
    this.grainGain.to(flow * t.grainGain * (0.7 + 0.5 * p), now, tau);
    this.bedGain.to(flow * t.bedGain * (0.35 + 0.65 * Math.min(1.3, s)), now, tau);
    this.bedHz.to(t.bedHz + t.open * Math.min(1.3, s) ** 0.8, now, 0.03);
    this.tableGain.to(flow * p * t.table, now, 0.03);
  }

  /** A resting hand sends no moves: let the sound die. */
  tick(now: number) { if (this.live && now - this.movedAt > 0.12) this.hush(now, 0.04); }

  stop() {
    const l = this.live;
    if (!l) return;
    const now = this.ctx.currentTime;
    this.live = null;
    this.hush(now, 0.022);
    l.grain.onended = () => { l.grain.disconnect(); l.bed.disconnect(); };
    l.grain.stop(now + 0.2); l.bed.stop(now + 0.2);
  }
  private hush(now: number, tau: number) { this.grainGain.to(0, now, tau); this.bedGain.to(0, now, tau); this.tableGain.to(0, now, tau); }
}
