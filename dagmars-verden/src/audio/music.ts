// Plays the score: looks a little ahead, decides at the last moment what is allowed to sound.
import { clamp, lerp } from '../core/math';
import { ACT } from '../sim/page';
import type { AudioApi } from './api';
import type { Bank } from './bank';
import { noteId } from './catalog';
import { nearestSample } from './instruments';
import { barSeconds, beatSeconds, compose, composeBar, cycleBars, degree, flourish, pace, partBeat, partTones, SCORES, tonesAt, TUTTI, VOICE_AT, type Layer, type Note, type Part, type Place, type Sky } from './score';
import { Fader } from './mixer';

export type MusicState = Parameters<AudioApi['music']>[0];
const AHEAD = 0.28;
const LAYERS: readonly Layer[] = ['room', 'pulse', 'melody', 'warmth', 'crowd'];
const LEVEL = { kalimba: 0.62, felt: 0.72, bow: 0.5, air: 0.36, log: 0.62, glass: 0.42 } as const;
/** And so many on the last page, where the tune must never be what there is no room for. */
const MAX_VOICES = 44, MAX_HERE = 64;
/** Seconds from the start of the reveal to its downbeat. */
const LANDING = 2.75;

const CLEAR: Sky = { hour: 12, cloud: 0, rain: 0, snow: 0, wind: 0 };
/** The acts of the last page as the score sees them. */
const PART: readonly Part[] = ['wait', 'hush', 'come', 'come', 'rise', 'rise', 'wake', 'home', 'free'];
/** Each who takes its place in the stair is a step up, without thirds; and the next instrument. */
const RUNGS = [0, 1, 4, 5, 7, 8, 11, 12, 14] as const, RUNG = ['kalimba', 'log', 'felt', 'glass'] as const;

type Due = { note: Note; at: number; end: number };
type Stage = {
  place: Place; out: GainNode; tone: BiquadFilterNode; fade: Fader; colour: Fader;
  layers: Record<Layer, { node: GainNode; fader: Fader }>;
  /** beat: how long one is, in the bar that was written last. */
  bar: number; barAt: number; beat: number; due: Due[]; part: Part | null;
  /** How many there were when this line of the tune began: nobody starts in the middle of one. */
  many: number;
};

export class Music {
  private stage: Stage | null = null;
  private leaving: { stage: Stage; goneAt: number }[] = [];
  private want: MusicState = { place: null, pulse: 0, melody: 0, warmth: 0 };
  private ducked = 0; private held = 0; private resting = false; private voices = 0; private visits = 0; private notes = 0;

  constructor(private ctx: BaseAudioContext, private bank: Bank, private to: AudioNode, private seed: number) {}

  set(m: MusicState) { this.want.place = m.place; this.want.pulse = m.pulse; this.want.melody = m.melody; this.want.warmth = m.warmth; this.want.drive = m.drive; this.want.whole = m.whole; this.want.act = m.act; this.want.crowd = m.crowd; this.want.sky = m.sky; }
  /** When Viskeren is to sing, in the clock of the sound. */
  onVoice: (at: number) => void = () => undefined;
  private rungAt = 0;
  duck(v: number) { this.ducked = clamp(v, 0, 1); }

  /** 0..1: the music holds its breath, without losing its place. */
  hold(v: number) { this.held = v; }
  /** A note of the chord that is sounding, `at` of the way from lo to hi. */
  key(at: number, lo: number, hi: number, now: number): number {
    const s = this.stage, bar = s && Math.max(0, s.bar - Math.ceil((s.barAt - now) / (s.beat * SCORES[s.place].beats))), all: number[] = [], tones = !s ? [50, 57, 64] : s.part ? partTones(s.part, bar!) : tonesAt(s.place, bar!);
    for (let m = lo; m <= hi; m++) if (tones.some((t) => (m - t) % 12 === 0)) all.push(m);
    return all[Math.round(at * (all.length - 1))]!;
  }
  /** Where in the beat t falls, 0..1, and how long a beat is. */
  beat(t: number): { at: number; len: number } {
    const s = this.stage, len = s ? s.beat : 0.5, k = s ? (t - s.barAt) / len : 0;
    return { at: k - Math.floor(k), len };
  }
  /** The sleeper starts to breathe in: the lullaby leans a little towards it, one bar at a time. */
  lean(now: number) {
    const s = this.stage;
    if (s?.place !== 'sleeper') return;
    const bar = barSeconds('sleeper'), off = (now - s.barAt) / bar;
    s.barAt += clamp((off - Math.round(off)) * bar, -0.4, 0.4);
  }

  /** Number i has taken its place in the stair. */
  rung(i: number, now: number) {
    const s = this.stage;
    if (s?.part !== 'come') return;
    const half = s.beat / 2, grid = s.barAt - Math.floor((s.barAt - now - 0.03) / half) * half, at = Math.max(grid, this.rungAt + half / 2), inst = RUNG[i % 4]!;
    if (at > now + 3) return;
    this.rungAt = at;
    this.play({ beat: 0, dur: 1, midi: degree(SCORES.shore, RUNGS[i % RUNGS.length]!) + (inst === 'log' ? 0 : 12), vel: 0.5, inst, layer: 'crowd', from: 0, to: 2, pan: 0.2 }, at, at + s.beat, s.tone);
  }

  tick(now: number) {
    this.leaving = this.leaving.filter((l) => { if (now < l.goneAt) return true; l.stage.out.disconnect(); return false; });
    const part = this.part();
    // The book may close over the end of the tune. It is played to its last note all the same: nobody has heard that one before.
    if (this.stage?.place !== (this.want.place ?? undefined)) { if (!(this.want.place === 'table' && this.closing(now))) this.move(now); }
    // The colour has run out and the piece is played to its end: it goes on into the day by itself.
    else if (this.stage && this.stage.part !== part && !(this.stage.part === 'home' && part === 'free')) this.move(now);
    const s = this.stage;
    if (!s) return;
    // What is drawn on that face is answered even if the sheet is still on its way out.
    const ducked = s.part === 'wake' || s.part === 'home' && s.bar < 6 ? 0 : this.ducked;
    s.fade.to((1 - ducked) ** 2 * (1 - 0.88 * this.held), now, this.held > 0.5 ? 0.12 : ducked > 0.5 ? 0.35 : 0.8);
    this.mix(s, now);
    // Fully ducked: stop writing. Afterwards the music does not fade back in; it answers, from the top.
    if (ducked > 0.97) { this.resting = true; s.due.length = 0; return; }
    if (this.resting) {
      if (ducked > 0.6) return;
      this.resting = false;
      if (s.part !== 'wake' && s.bar) this.restart(s, now + 0.25);
    }
    // A long stall (a background tab): pick up from here instead of rushing through what was missed.
    if (s.barAt < now - 1) s.barAt = now + 0.1;
    const sky = this.want.sky ?? CLEAR;
    while (s.barAt < now + AHEAD) {
      if (s.bar % 2 === 0) s.many = this.want.crowd ?? 0;
      const beat = s.beat = s.part ? partBeat(s.part) / (s.part === 'free' || s.part === 'home' ? pace(sky) : 1) : beatSeconds(s.place), seed = this.seed + this.visits;
      for (const note of s.part ? compose(s.part, s.bar, seed, sky) : composeBar(s.place, s.bar, seed)) s.due.push({ note, at: s.barAt + note.beat * beat, end: s.barAt + (note.beat + note.dur) * beat });
      s.bar++; s.barAt += s.part ? 4 * beat : barSeconds(s.place);
    }
    s.due = s.due.filter((d) => !this.settle(s, d, now));
  }

  /**
   * The colour comes back: a run up through the place's own scale, and it lands on a downbeat where the tune
   * starts over, now with ground under it and a last note that gets home.
   */
  flourish() {
    const s = this.stage, now = this.ctx.currentTime;
    // On the last page the act says it.
    if (!s || this.resting || s.part) return;
    this.run(s, now);
    s.due.length = 0;
    this.restart(s, now + LANDING);
  }
  private run(s: Stage, now: number, soft = 1) {
    const beat = beatSeconds(s.place);
    for (const n of flourish(s.place, this.seed)) this.play({ ...n, vel: n.vel * soft }, now + n.beat * beat, now + (n.beat + n.dur) * beat, s.tone);
  }
  /** From the first bar of the next full-voiced time round. */
  private restart(s: Stage, at: number) { if (s.part === 'home') s.part = 'free'; const n = 2 * cycleBars(s.place); s.bar = Math.ceil(s.bar / n) * n; s.barAt = at; }

  private closing(now: number) { const s = this.stage; return s?.part === 'home' && (s.bar < TUTTI || s.barAt > now + AHEAD); }

  /** True when the note is dealt with. */
  private settle(s: Stage, d: Due, now: number): boolean {
    if (d.at > now + AHEAD) return false;
    const { note } = d, w = this.want, level = note.layer === 'pulse' ? w.drive ?? w.pulse : note.layer === 'crowd' ? (note.dur < 8 && (note.inst === 'felt' || note.inst === 'glass' || note.inst === 'bow') ? s.many : w.crowd ?? 0) : w.warmth;
    if (level >= note.from && level < note.to && (w.whole ?? 1) >= (note.need ?? 0) && this.level(note.layer) > 0.01) {
      this.play(note, Math.max(now, d.at), d.end, s.layers[note.layer].node);
      return true;
    }
    // Strings waiting for colour do not wait for the next chord: they come in under the one that is sounding.
    // So do those who take their place in the middle of a tune.
    return !((note.layer === 'warmth' || note.layer === 'crowd' && note.dur >= 8) && note.inst !== 'kalimba' && d.end - now > 1.5);
  }

  private level(l: Layer) {
    const w = this.want;
    return l === 'room' ? (this.stage?.part === 'home' && this.stage.bar <= TUTTI ? 0.8 : 1) : l === 'crowd' ? 0.56 + 0.77 * (w.crowd ?? 0) ** 0.8 : l === 'melody' ? w.melody : l === 'pulse' ? (w.drive !== undefined ? 0.4 + 0.6 * clamp(w.drive, 0, 1) : w.pulse > 0.01 ? 0.45 + 0.55 * w.pulse : 0) : clamp(w.warmth, 0, 1) ** 0.6;
  }
  private mix(s: Stage, now: number) {
    for (const l of LAYERS) s.layers[l].fader.to(this.level(l), now, 0.7);
    // The faded world is heard through paper. Danger tears a hole in it.
    s.colour.to(Math.min(18000, (s.place === 'table' ? 3600 : 2300) * (1 + (this.want.drive ?? 0)) * 7 ** clamp(s.part === 'come' ? 0.25 + 0.75 * (this.want.crowd ?? 0) : s.part === 'rise' ? 0.6 : this.want.warmth, 0, 1)), now, 0.8);
  }

  private part(): Part | null { return this.want.place === 'white' ? PART[this.want.act ?? ACT.FREE] ?? 'free' : null; }
  private move(now: number) {
    const old = this.stage, place = this.want.place, part = this.part(), act = !!old?.part && !!part;
    // Somebody is seen, or stands on the hand: everything stops at once. Otherwise it rings out.
    if (old) { old.fade.to(0, now, act && (part === 'hush' || part === 'rise') ? 0.45 : 0.8); this.leaving.push({ stage: old, goneAt: now + 7 }); this.stage = null; }
    if (!place || !this.bank.get(noteId('air', 60)) || !this.bank.get(noteId('kalimba', 80))) return;
    const { ctx } = this, out = ctx.createGain(), tone = ctx.createBiquadFilter();
    tone.type = 'lowpass'; tone.Q.value = 0.2; tone.connect(out); out.connect(this.to);
    const layers = {} as Stage['layers'];
    for (const l of LAYERS) { const node = ctx.createGain(); node.connect(tone); layers[l] = { node, fader: new Fader(node.gain, this.level(l)) }; }
    this.visits++;
    this.stage = { place, out, tone, fade: new Fader(out.gain, part === 'wake' || part === 'home' ? 1 : (1 - this.ducked) ** 2), colour: new Fader(tone.frequency, 2300), layers, bar: 0, barAt: now + (part === 'wake' ? 0 : part === 'home' ? LANDING : act && part !== 'free' ? 0.5 : old ? 1.6 : 0.4), beat: part ? partBeat(part) : beatSeconds(place), due: [], part, many: 0 };
    if (part === 'wake') { this.resting = false; this.onVoice(now + VOICE_AT); }
    if (part === 'home') { this.resting = false; this.run(this.stage, now, 0.75); }
  }

  private play(n: Note, at: number, end: number, to: AudioNode) {
    const b = this.bank.get(noteId(n.inst, n.midi));
    if (!b || this.voices >= (this.stage?.part && n.inst !== 'kalimba' ? MAX_HERE : MAX_VOICES)) return;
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
      src.start(at, (this.notes * 1.618) % b.duration); src.stop(at + dur * 0.93 + (n.layer === 'crowd' ? 2.6 : 4.5));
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
