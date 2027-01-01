// Plays the score: looks a little ahead, decides at the last moment what is allowed to sound.
import { clamp, lerp } from '../core/math';
import type { AudioApi } from './api';
import type { Bank } from './bank';
import { noteId } from './catalog';
import { nearestSample } from './instruments';
import { barSeconds, beatSeconds, composeBar, cycleBars, flourish, tonesAt, type Layer, type Note, type Place } from './score';
import { Fader } from './mixer';

export type MusicState = Parameters<AudioApi['music']>[0];
const AHEAD = 0.28;
const LAYERS: readonly Layer[] = ['room', 'pulse', 'melody', 'warmth'];
const LEVEL = { kalimba: 0.62, felt: 0.72, bow: 0.5, air: 0.36, log: 0.62, glass: 0.42 } as const;
const MAX_VOICES = 44;
/** Seconds from the start of the reveal to its downbeat. */
const LANDING = 2.75;

type Due = { note: Note; at: number; end: number };
type Stage = {
  place: Place; out: GainNode; tone: BiquadFilterNode; fade: Fader; colour: Fader;
  layers: Record<Layer, { node: GainNode; fader: Fader }>;
  bar: number; barAt: number; due: Due[];
};

export class Music {
  private stage: Stage | null = null;
  private leaving: { stage: Stage; goneAt: number }[] = [];
  private want: MusicState = { place: null, pulse: 0, melody: 0, warmth: 0 };
  private ducked = 0; private held = 0; private resting = false; private voices = 0; private visits = 0; private notes = 0;

  constructor(private ctx: BaseAudioContext, private bank: Bank, private to: AudioNode, private seed: number) {}

  set(m: MusicState) { this.want.place = m.place; this.want.pulse = m.pulse; this.want.melody = m.melody; this.want.warmth = m.warmth; this.want.drive = m.drive; this.want.whole = m.whole; }
  duck(v: number) { this.ducked = clamp(v, 0, 1); }

  /** 0..1: the music holds its breath, without losing its place. */
  hold(v: number) { this.held = v; }
  /** A note of the chord that is sounding, `at` of the way from lo to hi. */
  key(at: number, lo: number, hi: number, now: number): number {
    const s = this.stage, tones = s ? tonesAt(s.place, Math.max(0, s.bar - Math.ceil((s.barAt - now) / barSeconds(s.place)))) : [50, 57, 64], all: number[] = [];
    for (let m = lo; m <= hi; m++) if (tones.some((t) => (m - t) % 12 === 0)) all.push(m);
    return all[Math.round(at * (all.length - 1))]!;
  }
  /** Where in the beat t falls, 0..1, and how long a beat is. */
  beat(t: number): { at: number; len: number } {
    const s = this.stage, len = s ? beatSeconds(s.place) : 0.5, k = s ? (t - s.barAt) / len : 0;
    return { at: k - Math.floor(k), len };
  }
  /** The sleeper starts to breathe in: the lullaby leans a little towards it, one bar at a time. */
  lean(now: number) {
    const s = this.stage;
    if (s?.place !== 'sleeper') return;
    const bar = barSeconds('sleeper'), off = (now - s.barAt) / bar;
    s.barAt += clamp((off - Math.round(off)) * bar, -0.4, 0.4);
  }

  tick(now: number) {
    this.leaving = this.leaving.filter((l) => { if (now < l.goneAt) return true; l.stage.out.disconnect(); return false; });
    if (this.stage?.place !== (this.want.place ?? undefined)) this.move(now);
    const s = this.stage;
    if (!s) return;
    s.fade.to((1 - this.ducked) ** 2 * (1 - 0.88 * this.held), now, this.held > 0.5 ? 0.12 : this.ducked > 0.5 ? 0.35 : 0.8);
    this.mix(s, now);
    // Fully ducked: stop writing. Afterwards the music does not fade back in; it answers, from the top.
    if (this.ducked > 0.97) { this.resting = true; s.due.length = 0; return; }
    if (this.resting) {
      if (this.ducked > 0.6) return;
      this.resting = false;
      this.restart(s, now + 0.25);
    }
    // A long stall (a background tab): pick up from here instead of rushing through what was missed.
    if (s.barAt < now - 1) s.barAt = now + 0.1;
    while (s.barAt < now + AHEAD) {
      const beat = beatSeconds(s.place);
      for (const note of composeBar(s.place, s.bar, this.seed + this.visits)) s.due.push({ note, at: s.barAt + note.beat * beat, end: s.barAt + (note.beat + note.dur) * beat });
      s.bar++; s.barAt += barSeconds(s.place);
    }
    s.due = s.due.filter((d) => !this.settle(s, d, now));
  }

  /**
   * The colour comes back: a run up through the place's own scale, and it lands on a downbeat where the tune
   * starts over, now with ground under it and a last note that gets home.
   */
  flourish() {
    const s = this.stage, now = this.ctx.currentTime;
    if (!s || this.resting) return;
    const beat = beatSeconds(s.place);
    for (const n of flourish(s.place, this.seed)) this.play(n, now + n.beat * beat, now + (n.beat + n.dur) * beat, s.tone);
    s.due.length = 0;
    this.restart(s, now + LANDING);
  }
  /** From the first bar of the next full-voiced time round. */
  private restart(s: Stage, at: number) { const n = 2 * cycleBars(s.place); s.bar = Math.ceil(s.bar / n) * n; s.barAt = at; }

  /** True when the note is dealt with. */
  private settle(s: Stage, d: Due, now: number): boolean {
    if (d.at > now + AHEAD) return false;
    const { note } = d, w = this.want, level = note.layer === 'pulse' ? w.drive ?? w.pulse : w.warmth;
    if (level >= note.from && level < note.to && (w.whole ?? 1) >= (note.need ?? 0) && this.level(note.layer) > 0.01) {
      this.play(note, Math.max(now, d.at), d.end, s.layers[note.layer].node);
      return true;
    }
    // Strings waiting for colour do not wait for the next chord: they come in under the one that is sounding.
    return !(note.layer === 'warmth' && note.inst !== 'kalimba' && d.end - now > 1.5);
  }

  private level(l: Layer) {
    const w = this.want;
    return l === 'room' ? 1 : l === 'melody' ? w.melody : l === 'pulse' ? (w.drive !== undefined ? 0.4 + 0.6 * clamp(w.drive, 0, 1) : w.pulse > 0.01 ? 0.45 + 0.55 * w.pulse : 0) : clamp(w.warmth, 0, 1) ** 0.6;
  }
  private mix(s: Stage, now: number) {
    for (const l of LAYERS) s.layers[l].fader.to(this.level(l), now, 0.7);
    // The faded world is heard through paper. Danger tears a hole in it.
    s.colour.to(Math.min(18000, (s.place === 'table' ? 3600 : 2300) * (1 + (this.want.drive ?? 0)) * 7 ** clamp(this.want.warmth, 0, 1)), now, 0.8);
  }

  private move(now: number) {
    const old = this.stage, place = this.want.place;
    if (old) { old.fade.to(0, now, 0.8); this.leaving.push({ stage: old, goneAt: now + 7 }); this.stage = null; }
    if (!place || !this.bank.get(noteId('air', 60)) || !this.bank.get(noteId('kalimba', 80))) return;
    const { ctx } = this, out = ctx.createGain(), tone = ctx.createBiquadFilter();
    tone.type = 'lowpass'; tone.Q.value = 0.2; tone.connect(out); out.connect(this.to);
    const layers = {} as Stage['layers'];
    for (const l of LAYERS) { const node = ctx.createGain(); node.connect(tone); layers[l] = { node, fader: new Fader(node.gain, this.level(l)) }; }
    this.visits++;
    this.stage = { place, out, tone, fade: new Fader(out.gain, (1 - this.ducked) ** 2), colour: new Fader(tone.frequency, 2300), layers, bar: 0, barAt: now + (old ? 1.6 : 0.4), due: [] };
  }

  private play(n: Note, at: number, end: number, to: AudioNode) {
    const b = this.bank.get(noteId(n.inst, n.midi));
    if (!b || this.voices >= MAX_VOICES) return;
    const { ctx } = this, src = ctx.createBufferSource(), g = ctx.createGain(), level = LEVEL[n.inst] * n.vel ** 1.4;
    src.buffer = b;
    src.playbackRate.value = 2 ** ((n.midi - nearestSample(n.inst, n.midi)) / 12);
    this.notes++;
    let shape: AudioNode;
    if (n.inst === 'bow' || n.inst === 'air') {
      const dur = Math.max(1.5, end - at), rise = Math.min(n.inst === 'bow' ? 1.5 : 2.6, dur * 0.4), bow = ctx.createBiquadFilter(), bright = n.inst === 'bow' ? lerp(1300, 5600, n.vel) : 3000;
      src.loop = true; bow.type = 'lowpass'; bow.Q.value = 0.3;
      bow.frequency.setValueAtTime(bright * 0.28, at); bow.frequency.linearRampToValueAtTime(bright, at + rise * 1.3); bow.frequency.setTargetAtTime(bright * 0.4, at + dur * 0.8, 1.1);
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(level * 0.55, at + rise * 0.5); g.gain.linearRampToValueAtTime(level, at + rise); g.gain.setTargetAtTime(0, at + dur * 0.93, 0.75);
      src.connect(bow).connect(g); shape = bow;
      src.start(at, (this.notes * 1.618) % b.duration); src.stop(at + dur * 0.93 + 4.5);
    } else {
      const pan = ctx.createStereoPanner(), hold = n.inst === 'felt' ? end + 2.4 : at + b.duration;
      pan.pan.value = clamp(n.pan, -1, 1); g.gain.setValueAtTime(level, at);
      if (hold < at + b.duration) g.gain.setTargetAtTime(0, hold, 0.35);
      src.connect(pan).connect(g); shape = pan;
      src.start(at); src.stop(hold + 2);
    }
    g.connect(to);
    this.voices++;
    src.onended = () => { this.voices--; src.disconnect(); shape.disconnect(); g.disconnect(); };
  }
}
