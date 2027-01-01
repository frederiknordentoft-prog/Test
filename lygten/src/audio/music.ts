// Few notes in a large room. Each monster has its motif and its instrument; the piece is written out in seconds, and nothing is improvised.
// An action on a page lasts five seconds, so every phrase says what it has to say at once, and each page gets the next phrase.
import { clamp } from '../core/math';
import type { Bank } from './bank';
import { noteId } from './catalog';
import { SUSTAINED, type Instrument } from './instruments';
import { Fader } from './mixer';

/** at, dur in seconds. vel 0..1. cents: how far off it is on purpose. */
type Note = { at: number; dur: number; midi: number; vel: number; inst: Instrument; pan: number; cents: number };
type Line = readonly (readonly [at: number, midi: number, dur: number, vel: number, cents?: number])[];
type Part = readonly [Instrument, pan: number, Line];
/** rest: silence after the phrase, in seconds. */
type Phrase = { rest: number; notes: Note[] };
const say = (rest: number, ...parts: Part[]): Phrase => ({ rest, notes: parts.flatMap(([inst, pan, line]) => line.map(([at, midi, dur, vel, cents = 0]) => ({ at, midi, dur, vel, inst, pan, cents }))).sort((a, b) => a.at - b.at) });
/** Something that only ticks. */
const clock = (from: number, n: number): Line => Array.from({ length: n }, (_, i) => [from + i, i % 2 ? 74 : 77, 0.5, i % 2 ? 0.2 : 0.27] as const);

export const PIECES = {
  // The black tree. A cello that leans on the second above its own root, and a hollow log far down in the trunk.
  rod: [
    say(4, ['bow', 0, [[0, 38, 10, 0.5], [0.6, 45, 9, 0.34]]], ['cello', -0.15, [[0.5, 50, 2.1, 0.62], [2.5, 51, 1.1, 0.5], [3.6, 50, 3, 0.55], [7, 45, 3, 0.45]]], ['log', 0.3, [[2.1, 45, 1, 0.5], [6.4, 38, 1, 0.5]]]),
    say(5, ['bow', 0, [[0, 38, 9, 0.5], [0.4, 44, 8, 0.3]]], ['cello', -0.15, [[0.6, 57, 1.7, 0.55], [2.3, 56, 1.2, 0.5], [3.5, 53, 1.4, 0.5], [4.9, 51, 3.4, 0.5]]], ['log', 0.3, [[1.9, 38, 1, 0.5], [2.3, 38, 1, 0.3], [7.2, 45, 1, 0.45]]]),
    say(4, ['bow', 0, [[0, 39, 5, 0.45], [4.6, 38, 6, 0.5]]], ['cello', -0.15, [[0.5, 51, 3.8, 0.55], [4.6, 50, 4.4, 0.6]]], ['log', 0.3, [[3, 45, 1, 0.45], [3.4, 44, 1, 0.35], [3.8, 38, 1, 0.5]]]),
  ],
  // Under the ground. Steps, and between the steps something that listens: one thin tone that does not move.
  muld: [
    say(4, ['log', -0.1, [[0.5, 38, 1, 0.75], [1.5, 41, 1, 0.6], [3.4, 38, 1, 0.7], [4.4, 44, 1, 0.55], [7.2, 38, 1, 0.6]]], ['air', 0.25, [[1.8, 74, 6.5, 0.4], [4.8, 75, 4.5, 0.3]]], ['bow', 0, [[3.2, 38, 6, 0.4]]]),
    say(5, ['log', -0.1, [[0.5, 38, 1, 0.75], [1.5, 41, 1, 0.6], [2.5, 43, 1, 0.55], [3.5, 44, 1, 0.65]]], ['air', 0.25, [[3.6, 75, 6, 0.42]]], ['bow', 0, [[3.5, 44, 3, 0.35], [6.2, 38, 4, 0.4]]], ['log', 0.5, [[8.4, 50, 1, 0.35], [8.9, 50, 1, 0.22]]]),
    say(4, ['air', 0.25, [[0.2, 74, 8, 0.42]]], ['log', -0.1, [[1.4, 44, 1, 0.55], [2.4, 41, 1, 0.55], [4.6, 38, 1, 0.75], [5.0, 38, 1, 0.4]]], ['bow', 0, [[4.5, 38, 5, 0.42]]]),
  ],
  // The bog. Someone calls, and the same call comes back a little too low.
  slam: [
    say(4, ['kor', -0.35, [[0.4, 57, 1.7, 0.55], [2, 60, 1.9, 0.5]]], ['kor', 0.5, [[4.2, 57, 1.8, 0.4, -42], [5.9, 60, 2.6, 0.36, -58]]], ['air', 0, [[0, 50, 9, 0.4]]]),
    say(5, ['kor', -0.35, [[0.4, 60, 1.2, 0.5], [1.5, 59, 1.2, 0.5], [2.6, 57, 2, 0.55]]], ['kor', 0.5, [[4.9, 60, 1.5, 0.36, -45], [6.2, 59, 3, 0.36, -70]]], ['air', 0, [[0, 50, 6, 0.4], [5.5, 51, 5, 0.34]]]),
    say(4, ['kor', 0.5, [[0.4, 57, 2, 0.45, -42], [2.3, 56, 3.4, 0.45, -42]]], ['air', 0, [[0, 50, 8, 0.4]]], ['kor', -0.35, [[5.6, 57, 2.4, 0.36]]]),
  ],
  // The attic. A music box with a mirror in it: what goes up in front of the glass goes down behind it.
  skab: [
    say(4, ['kalimba', -0.3, [[0.5, 74, 1, 0.5], [1.5, 76, 1, 0.44], [2.5, 77, 1, 0.5]]], ['kalimba', 0.4, [[4.5, 74, 1, 0.36, -24], [5.5, 72, 1, 0.32, -24], [6.5, 71, 2, 0.36, -24]]], ['log', 0.15, clock(0, 9)], ['air', 0, [[3.4, 62, 6, 0.3]]]),
    say(5, ['kalimba', -0.3, [[0.5, 81, 1, 0.45], [1.5, 77, 1, 0.45], [2, 76, 1, 0.38], [2.5, 74, 1.5, 0.5]]], ['kalimba', 0.4, [[4.5, 67, 1, 0.34, -24], [5.5, 71, 1, 0.34, -24], [6, 72, 1, 0.3, -24], [6.5, 74, 2, 0.34, -24]]], ['log', 0.15, clock(0, 8)], ['air', 0, [[2.4, 62, 4, 0.3], [5.6, 63, 4, 0.3]]]),
    // One goes wrong, and the clock has stopped.
    say(4, ['kalimba', -0.3, [[0.5, 74, 1, 0.5], [1.5, 76, 1, 0.44], [2.5, 75, 3, 0.5]]], ['kalimba', 0.4, [[2.5, 74, 3, 0.3, -24]]], ['log', 0.15, clock(0, 3)], ['air', 0, [[2.7, 63, 6, 0.36]]]),
  ],
  // The sea. A horn that is not a ship.
  dyb: [
    say(4, ['horn', 0, [[0.3, 38, 5, 0.8], [5, 44, 5, 0.6]]], ['bow', 0.2, [[1.2, 50, 5, 0.34], [5.6, 51, 4.5, 0.34]]]),
    say(5, ['horn', 0, [[0.3, 45, 5, 0.65], [3.3, 38, 5, 0.8]]], ['bow', 0.2, [[0.6, 57, 3.4, 0.3], [3.8, 50, 5, 0.34]]], ['air', -0.4, [[4, 74, 5, 0.26]]]),
    say(4, ['horn', 0, [[0.3, 44, 5, 0.7], [4.2, 41, 5, 0.65]]], ['bow', 0.2, [[1.2, 51, 4, 0.34], [5, 53, 4.4, 0.34]]]),
  ],
  // The king. All the pipes there are, and above them, if one listens, somebody very small is playing four notes.
  konge: [
    say(4, ['orgel', 0, [[0, 38, 5, 0.6], [0.5, 45, 4.6, 0.45], [1, 53, 4.2, 0.36], [5.2, 34, 5, 0.55], [5.4, 50, 5, 0.4]]], ['felt', 0.35, [[3.4, 81, 1, 0.34], [4.2, 79, 1, 0.3], [5, 77, 1, 0.32], [6.6, 74, 2, 0.34]]]),
    say(5, ['orgel', 0, [[0, 34, 4.5, 0.58], [0.5, 46, 4.2, 0.42], [1, 53, 3.8, 0.36], [4.6, 33, 5.6, 0.58], [4.8, 45, 5.4, 0.42], [5.2, 52, 5, 0.34]]], ['felt', 0.35, [[2.8, 77, 1, 0.32], [3.6, 79, 1, 0.3], [5.4, 76, 2.4, 0.34]]]),
    say(4, ['orgel', 0, [[0, 38, 9, 0.6], [0.5, 45, 8.5, 0.4], [3, 51, 3, 0.34], [6, 50, 3.4, 0.38]]], ['felt', 0.35, [[2.2, 81, 1, 0.34], [3, 79, 1, 0.3], [3.8, 77, 3, 0.34]]]),
  ],
  // Sif's own: up a fourth, a step, a leap, and then down to rest. It is over, and it is warm.
  ro: [
    say(4, ['felt', -0.1, [[0.4, 57, 1.1, 0.55], [1.5, 62, 0.6, 0.6], [2.1, 64, 1.5, 0.62], [3.9, 67, 1, 0.55], [4.9, 66, 4, 0.62]]], ['felt', 0.1, [[0.4, 38, 4, 0.5], [3.9, 43, 1.2, 0.4], [4.9, 38, 5, 0.46]]], ['air', 0.1, [[0.2, 62, 9, 0.46], [1.5, 54, 8, 0.42], [4.6, 69, 5, 0.34]]], ['bow', 0, [[2, 45, 7, 0.3]]]),
    say(5, ['felt', -0.1, [[0.4, 69, 1.2, 0.52], [1.6, 67, 0.6, 0.5], [2.2, 66, 1.5, 0.55], [4, 64, 1, 0.5], [5, 62, 4, 0.58]]], ['felt', 0.1, [[0.4, 43, 3, 0.46], [3, 45, 2, 0.4], [5, 38, 5, 0.5]]], ['air', 0.1, [[0.2, 59, 4.4, 0.42], [0.4, 62, 9, 0.42], [4.6, 54, 5, 0.42]]]),
    say(4, ['felt', -0.1, [[0.4, 57, 1.1, 0.5], [1.5, 62, 0.6, 0.55], [2.1, 64, 1, 0.58], [3.1, 69, 2.4, 0.6], [5.6, 66, 4, 0.52]]], ['felt', 0.1, [[0.4, 47, 3, 0.44], [3.1, 43, 2.4, 0.44], [5.6, 38, 5, 0.48]]], ['air', 0.1, [[0.2, 62, 9, 0.44], [3, 59, 3, 0.4], [5.4, 54, 5, 0.42]]]),
  ],
} satisfies Record<string, readonly Phrase[]>;
export type Piece = keyof typeof PIECES;

/** What the piece needs in the bank. */
export const notesOf = (p: Piece) => [...new Set(PIECES[p].flatMap((f) => f.notes.map((n) => noteId(n.inst, n.midi))))];

const LEVEL: Record<Instrument, number> = { kalimba: 0.5, felt: 0.72, bow: 0.4, air: 0.3, log: 0.66, cello: 0.5, kor: 0.5, horn: 0.62, orgel: 0.34 };
/** The pieces against each other, and all of them under what happens. */
const TRIM: Record<Piece, number> = { rod: 0.34, muld: 0.6, slam: 0.42, skab: 0.85, dyb: 0.38, konge: 0.7, ro: 0.37 };
const AHEAD = 0.35;

export class Music {
  private piece: Piece | null = null; private want: Piece | null = null; private out: { node: GainNode; fade: Fader } | null = null;
  private due: { n: Note; at: number }[] = []; private next = 0; private phrase = 0; private reading = false; private ducked = 0;
  private gone: { node: GainNode; at: number }[] = [];
  constructor(private ctx: BaseAudioContext, private bank: Bank, private to: AudioNode) {}

  set(p: Piece | null) { this.want = p; }
  duck(v: number) { this.ducked = v; }
  read(on: boolean) { this.reading = on; }

  tick(now: number) {
    this.sweep(now);
    if (this.piece !== this.want || (this.reading && this.out)) this.leave(now, this.reading ? 0.45 : 0.7);
    this.piece = this.want;
    if (!this.piece || this.reading) return;
    if (!this.out) {
      // The first phrase waits until all its notes are there: half a motif is worse than none.
      if (!notesOf(this.piece).every((id) => this.bank.get(id))) return;
      const node = this.ctx.createGain(); node.connect(this.to);
      this.out = { node, fade: new Fader(node.gain, this.level) }; this.next = now + 0.1;
    }
    this.out.fade.to(this.level, now, 0.35);
    if (now > this.next + 1) this.next = now + 0.2;
    if (now + AHEAD > this.next) {
      const all = PIECES[this.piece], f: Phrase = all[this.phrase++ % all.length]!;
      for (const n of f.notes) this.due.push({ n, at: this.next + n.at });
      this.next += Math.max(...f.notes.map((n) => n.at + n.dur)) + f.rest;
    }
    this.due = this.due.filter((d) => { if (d.at > now + AHEAD) return true; this.play(d.n, Math.max(now, d.at), this.out!.node); return false; });
  }
  private get level() { return this.piece ? TRIM[this.piece] * (1 - 0.8 * this.ducked) : 0; }
  private leave(now: number, tau: number) {
    const { out } = this;
    if (this.piece !== this.want) this.phrase = 0;
    this.due.length = 0; this.out = null;
    if (!out) return;
    out.fade.to(0, now, tau);
    // What is ringing is let ring into nothing, then the strand is cut.
    this.gone.push({ node: out.node, at: now + tau * 8 });
  }
  private sweep(now: number) { this.gone = this.gone.filter((g) => { if (now < g.at) return true; g.node.disconnect(); return false; }); }

  private play(n: Note, at: number, to: AudioNode) {
    const b = this.bank.get(noteId(n.inst, n.midi));
    if (!b) return;
    const { ctx } = this, src = ctx.createBufferSource(), g = ctx.createGain(), pan = ctx.createStereoPanner(), level = LEVEL[n.inst] * n.vel ** 1.3;
    src.buffer = b; pan.pan.value = clamp(n.pan, -1, 1);
    const rate = 2 ** (n.cents / 1200); src.playbackRate.value = rate;
    let stop: number;
    if (SUSTAINED.has(n.inst)) {
      const rise = Math.min(n.inst === 'cello' || n.inst === 'kor' ? 0.55 : 1.3, n.dur * 0.4), end = at + n.dur;
      src.loop = true; stop = end + 2.6;
      // A bow finds its pitch from just below.
      if (n.inst === 'cello' || n.inst === 'kor') { src.playbackRate.setValueAtTime(rate * 0.975, at); src.playbackRate.setTargetAtTime(rate, at, 0.11); }
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(level * 0.6, at + rise * 0.5); g.gain.linearRampToValueAtTime(level, at + rise); g.gain.setTargetAtTime(0, Math.max(end - 0.25, at + rise), 0.42);
      src.start(at, (at * 1.618) % b.duration);
    } else {
      stop = at + b.duration; g.gain.value = level;
      if (n.inst === 'felt' && n.dur + 1.8 < b.duration) { g.gain.setValueAtTime(level, at + n.dur + 0.9); g.gain.setTargetAtTime(0, at + n.dur + 0.9, 0.35); stop = Math.min(stop, at + n.dur + 3.4); }
      src.start(at);
    }
    src.stop(stop); src.connect(g).connect(pan).connect(to);
    src.onended = () => { src.disconnect(); g.disconnect(); pan.disconnect(); };
  }
}
