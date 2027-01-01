// The music as data. Pure and seeded: bar n of a place is always the same bar.
//
// One five-note motif runs through the book: up a fourth, a step, a leap, and then down to rest (A D E G# F#).
// In the faded world it never gets home: its last note stops on the hollow ninth, the harmony has no thirds
// and there is no bass. When the colour returns, the last note finds the third, and the ground comes in under it.
import { hash, rng, type Rng } from '../core/rng';
import type { PageId } from '../core/types';
import type { Instrument } from './instruments';

export type Place = PageId | 'table';
export type Layer = 'room' | 'pulse' | 'melody' | 'warmth';
/** beat/dur in beats from the bar line. The note sounds while warmth is in [from, to) and, for the pulse, when movement (or danger) >= from. need: and only while at least this much of the creature is left. */
export type Note = { beat: number; dur: number; midi: number; vel: number; inst: Instrument; layer: Layer; from: number; to: number; pan: number; need?: number };

type Chord = {
  /** Fifths, fourths, ninths: true of the place both faded and warm. */
  hollow: readonly number[];
  bass: number;
  /** The thirds and sevenths that only exist in colour. */
  inner: readonly number[];
  /** The long line above everything. It climbs. */
  top: number;
};
type Phrase = {
  /** Bar within the cycle. */
  bar: number;
  /** Scale degree (0 = root), beat, length in beats. */
  notes: readonly (readonly [deg: number, beat: number, dur: number])[];
  /** Replaces the last note while the world is faded. */
  hollowEnd: number | null;
  oct: number; inst: Instrument; vel: number;
  /** Chance that it is played at all: what is left out matters as much. */
  chance: number;
  /** Only before, or only after the colour is back; and in a scale of its own. */
  only?: 'faded' | 'warm'; scale?: readonly number[];
};
export type PlaceScore = {
  bpm: number; beats: number; barsPerChord: number; root: number; scale: readonly number[];
  chords: readonly Chord[]; phrases: readonly Phrase[];
  /** Pulse: [beat, index into the hollow chord (+3 = octave up), velocity, movement needed]. */
  pulse: readonly (readonly [number, number, number, number])[]; pulseInst: Instrument;
  /** The pulse runs on and does not breathe; notes are lost with the limbs; and this hums under it from that much danger on. */
  chased?: readonly (readonly [midi: number, from: number])[][];
  /** Bars of rest in the pulse and room, so that the place can be heard. */
  hush: number;
};

const LYDIAN = [0, 2, 4, 6, 7, 9, 11], DORIAN = [0, 2, 3, 5, 7, 9, 10], PHRYGIAN = [0, 1, 3, 5, 7, 8, 10], MIXOLYDIAN = [0, 2, 4, 5, 7, 9, 10], MAJOR = [0, 2, 4, 5, 7, 9, 11];
// The forest: natural minor, the raised-fourth minor of Nordic fiddles, the overtone scale, and a major with a minor sixth.
const AEOLIAN = [0, 2, 3, 5, 7, 8, 10], FIDDLE = [0, 2, 3, 6, 7, 9, 10], OVERTONE = [0, 2, 4, 6, 7, 9, 10], TENDER = [0, 2, 4, 5, 7, 8, 11];
// The night: a minor that brightens upwards, the lowered second of deep water, a major that darkens upwards, and the plain minor one runs in.
const DUSK = [0, 2, 3, 5, 7, 9, 11], ABYSS = [0, 1, 3, 5, 7, 9, 10], SWAY = [0, 2, 4, 5, 7, 8, 10], FLIGHT = [0, 2, 3, 5, 7, 8, 11];
export const MOTIF = [-3, 0, 1, 3, 2] as const;

export const SCORES: Record<Place, PlaceScore> = {
  // A lamp, a closed room. Someone remembers the beginning of the tune, and stops.
  table: {
    bpm: 50, beats: 4, barsPerChord: 2, root: 62, scale: MAJOR, hush: 0.3, pulseInst: 'felt',
    chords: [
      { hollow: [50, 57, 64], bass: 38, inner: [54, 61], top: 69 }, { hollow: [50, 55, 62], bass: 43, inner: [59, 66], top: 71 },
      { hollow: [47, 54, 64], bass: 47, inner: [57, 62], top: 74 }, { hollow: [52, 57, 62], bass: 45, inner: [59, 61], top: 73 },
    ],
    phrases: [
      { bar: 0, notes: [[-3, 0, 1.5], [0, 1.5, 0.5], [1, 2, 3]], hollowEnd: null, oct: 0, inst: 'felt', vel: 0.62, chance: 1 },
      { bar: 2, notes: [[4, 0.5, 1], [2, 1.5, 3]], hollowEnd: 1, oct: 0, inst: 'felt', vel: 0.42, chance: 0.6 },
      { bar: 4, notes: [[-3, 0, 1.5], [0, 1.5, 0.5], [1, 2, 1], [4, 3, 4]], hollowEnd: null, oct: 0, inst: 'felt', vel: 0.55, chance: 0.75 },
    ],
    pulse: [[0, 0, 0.45, 0], [2, 1, 0.3, 0], [3, 2, 0.26, 0.5]],
  },
  // D lydian, slow as a tide. The motif, stated plainly. The fourth chord lowers the raised fourth: the sun comes out.
  shore: {
    bpm: 60, beats: 4, barsPerChord: 2, root: 62, scale: LYDIAN, hush: 0.2, pulseInst: 'kalimba',
    chords: [
      { hollow: [50, 57, 64], bass: 38, inner: [54, 61, 66], top: 66 }, { hollow: [52, 59, 64], bass: 40, inner: [56, 59, 66], top: 68 },
      { hollow: [47, 54, 64], bass: 47, inner: [54, 57, 62], top: 69 }, { hollow: [50, 55, 62], bass: 43, inner: [54, 59, 62], top: 71 },
    ],
    phrases: [
      { bar: 0, notes: [[-3, 0, 1], [0, 1, 0.5], [1, 1.5, 1.5], [3, 3, 1], [2, 4, 4]], hollowEnd: 1, oct: 0, inst: 'felt', vel: 0.8, chance: 1 },
      { bar: 2, notes: [[3, 2, 1], [2, 3, 3]], hollowEnd: 1, oct: 1, inst: 'kalimba', vel: 0.34, chance: 0.6 },
      { bar: 4, notes: [[-3, 0, 1], [0, 1, 0.5], [1, 1.5, 1.5], [4, 3, 1], [5, 4, 3]], hollowEnd: 4, oct: 0, inst: 'kalimba', vel: 0.62, chance: 0.8 },
      { bar: 6, notes: [[4, 0.5, 1], [2, 1.5, 1], [1, 2.5, 1.5], [0, 4, 4]], hollowEnd: null, oct: 0, inst: 'felt', vel: 0.5, chance: 0.65 },
    ],
    pulse: [[0, 0, 0.6, 0], [1.5, 1, 0.42, 0.15], [2, 2, 0.36, 0.55], [2.5, 3, 0.46, 0], [3.5, 1, 0.34, 0.4], [0.5, 4, 0.26, 0.75]],
  },
  // B dorian. The motif has a gap in the middle, and lands an octave away on the other side.
  chasm: {
    bpm: 66, beats: 4, barsPerChord: 2, root: 59, scale: DORIAN, hush: 0.25, pulseInst: 'kalimba',
    chords: [
      { hollow: [47, 54, 64], bass: 47, inner: [50, 57, 62], top: 66 }, { hollow: [52, 59, 66], bass: 40, inner: [56, 59, 64], top: 68 },
      { hollow: [45, 52, 59], bass: 45, inner: [49, 57, 64], top: 69 }, { hollow: [50, 57, 64], bass: 38, inner: [54, 61, 66], top: 73 },
    ],
    phrases: [
      { bar: 0, notes: [[-3, 0, 0.75], [0, 0.75, 2], [8, 4, 0.75], [10, 4.75, 1.25], [9, 6, 4]], hollowEnd: 8, oct: 0, inst: 'felt', vel: 0.78, chance: 1 },
      { bar: 3, notes: [[9, 0, 1], [8, 1, 3]], hollowEnd: null, oct: 0, inst: 'kalimba', vel: 0.36, chance: 0.55 },
      { bar: 4, notes: [[-3, 0, 0.75], [0, 0.75, 2], [7, 4, 0.75], [9, 4.75, 1.25], [8, 6, 3]], hollowEnd: null, oct: 0, inst: 'kalimba', vel: 0.62, chance: 0.75 },
      { bar: 7, notes: [[4, 0, 1], [1, 1.5, 0.5], [0, 2, 3]], hollowEnd: null, oct: 0, inst: 'felt', vel: 0.44, chance: 0.6 },
    ],
    pulse: [[0, 0, 0.62, 0], [0.75, 3, 0.36, 0.3], [2.5, 1, 0.48, 0], [3.25, 2, 0.34, 0.5], [3, 0, 0.3, 0.75]],
  },
  // E phrygian, low and close: the motif has to duck. With colour the ceiling lifts to C major.
  crevice: {
    bpm: 54, beats: 4, barsPerChord: 2, root: 52, scale: PHRYGIAN, hush: 0.35, pulseInst: 'felt',
    chords: [
      { hollow: [52, 59, 64], bass: 40, inner: [55, 59, 62], top: 67 }, { hollow: [53, 60, 64], bass: 41, inner: [57, 60, 64], top: 69 },
      { hollow: [45, 52, 59], bass: 45, inner: [55, 60, 64], top: 71 }, { hollow: [48, 55, 62], bass: 48, inner: [52, 59, 64], top: 72 },
    ],
    phrases: [
      { bar: 0, notes: [[-1, 0, 1], [0, 1, 0.5], [1, 1.5, 1.5], [3, 3, 1], [2, 4, 4]], hollowEnd: 0, oct: 0, inst: 'felt', vel: 0.74, chance: 1 },
      { bar: 3, notes: [[1, 1, 0.5], [0, 1.5, 3]], hollowEnd: null, oct: 1, inst: 'kalimba', vel: 0.36, chance: 0.6 },
      { bar: 4, notes: [[-1, 0, 1], [0, 1, 0.5], [2, 1.5, 1.5], [3, 3, 1], [4, 4, 4]], hollowEnd: 0, oct: 0, inst: 'felt', vel: 0.6, chance: 0.75 },
      { bar: 6, notes: [[5, 1, 0.5], [4, 1.5, 1.5], [2, 3, 3]], hollowEnd: null, oct: 1, inst: 'kalimba', vel: 0.42, chance: 0.5 },
    ],
    // Drops in the dark, never quite on the beat.
    pulse: [[0, 0, 0.5, 0], [1.66, 4, 0.24, 0.1], [2.33, 1, 0.36, 0.35], [3.5, 5, 0.2, 0.25], [2, 0, 0.32, 0.7]],
  },
  // A mixolydian in a rolling six. The bass climbs under a motif that climbs: everything is lifted.
  gale: {
    bpm: 132, beats: 6, barsPerChord: 2, root: 69, scale: MIXOLYDIAN, hush: 0.1, pulseInst: 'kalimba',
    chords: [
      { hollow: [57, 64, 71], bass: 45, inner: [57, 61, 64], top: 69 }, { hollow: [54, 59, 66], bass: 47, inner: [57, 62, 66], top: 71 },
      { hollow: [52, 57, 64], bass: 49, inner: [57, 64, 69], top: 73 }, { hollow: [50, 57, 64], bass: 50, inner: [54, 61, 66], top: 76 },
    ],
    phrases: [
      { bar: 0, notes: [[-3, 0, 2], [0, 2, 1], [1, 3, 3], [3, 6, 1.5], [2, 7.5, 5]], hollowEnd: 1, oct: 0, inst: 'felt', vel: 0.76, chance: 1 },
      { bar: 2, notes: [[-2, 0, 2], [1, 2, 1], [2, 3, 3], [4, 6, 1.5], [5, 7.5, 5]], hollowEnd: 4, oct: 0, inst: 'felt', vel: 0.72, chance: 0.8 },
      { bar: 5, notes: [[4, 0, 1], [5, 1, 1], [7, 2, 4]], hollowEnd: null, oct: 0, inst: 'kalimba', vel: 0.4, chance: 0.6 },
      { bar: 6, notes: [[4, 0, 2], [3, 2, 1], [1, 3, 3], [0, 6, 6]], hollowEnd: null, oct: 0, inst: 'felt', vel: 0.56, chance: 0.7 },
    ],
    pulse: [[0, 0, 0.58, 0], [1, 1, 0.32, 0.2], [2, 2, 0.38, 0], [3, 3, 0.48, 0], [4, 1, 0.3, 0.45], [5, 2, 0.34, 0.3]],
  },
  // ---- The deep forest. A hollow log instead of the sea's thumb piano, which is only heard once the colour is back. ----
  // C aeolian in a long five. The motif upside down (C G F D E flat), and under it, later and lower, the motif itself:
  // two pictures of one tune that meet on the same note at the water line. With colour, an F major after A flat: light falling in.
  pond: {
    bpm: 58, beats: 5, barsPerChord: 2, root: 60, scale: AEOLIAN, hush: 0.3, pulseInst: 'log',
    chords: [
      { hollow: [48, 55, 65], bass: 36, inner: [51, 58, 60], top: 67 }, { hollow: [51, 58, 65], bass: 39, inner: [55, 58, 60], top: 70 },
      { hollow: [56, 63, 70], bass: 44, inner: [60, 63, 67], top: 72 }, { hollow: [53, 60, 67], bass: 41, inner: [57, 60, 69], top: 74 },
    ],
    phrases: [
      { bar: 0, notes: [[7, 0, 1.5], [4, 1.5, 1], [3, 2.5, 2.5], [1, 5, 1.5], [2, 6.5, 4]], hollowEnd: 1, oct: 0, inst: 'felt', vel: 0.72, chance: 1 },
      { bar: 2, notes: [[-3, 0.5, 1.5], [0, 2, 1], [1, 3, 2.5], [3, 5.5, 1.5], [2, 7, 4]], hollowEnd: -1, oct: 0, inst: 'log', vel: 0.44, chance: 0.75 },
      { bar: 4, notes: [[7, 1, 1.5], [6, 2.5, 1], [3, 3.5, 4]], hollowEnd: null, oct: 0, inst: 'felt', vel: 0.44, chance: 0.5 },
      { bar: 6, notes: [[4, 0, 1.5], [3, 1.5, 1], [0, 2.5, 2.5], [1, 5, 4]], hollowEnd: null, oct: 0, inst: 'felt', vel: 0.52, chance: 0.6 },
    ],
    // A drop, and its rings going out.
    pulse: [[0, 0, 0.55, 0], [2, 4, 0.42, 0], [2.75, 4, 0.27, 0], [3.5, 4, 0.17, 0], [4, 1, 0.34, 0.5]],
  },
  // G minor with the fiddlers' raised fourth, a slow heavy six. A seesaw: the motif far down, the answer from the other end, and back.
  lever: {
    bpm: 100, beats: 6, barsPerChord: 2, root: 55, scale: FIDDLE, hush: 0.2, pulseInst: 'log',
    chords: [
      { hollow: [43, 50, 55], bass: 43, inner: [50, 55, 58], top: 67 }, { hollow: [45, 52, 64], bass: 45, inner: [49, 57, 61], top: 69 },
      { hollow: [46, 53, 65], bass: 46, inner: [50, 62, 65], top: 70 }, { hollow: [50, 57, 64], bass: 38, inner: [54, 57, 62], top: 74 },
    ],
    phrases: [
      { bar: 0, notes: [[-3, 0, 3], [0, 3, 2], [1, 5, 1], [3, 6, 3], [2, 9, 6]], hollowEnd: 1, oct: 0, inst: 'felt', vel: 0.82, chance: 1 },
      { bar: 2, notes: [[5, 0, 3], [4, 3, 2], [3, 5, 1], [1, 6, 5]], hollowEnd: null, oct: 1, inst: 'log', vel: 0.44, chance: 0.75 },
      { bar: 4, notes: [[-3, 0, 3], [0, 3, 2], [2, 5, 1], [6, 6, 3], [4, 9, 5]], hollowEnd: 6, oct: 0, inst: 'felt', vel: 0.7, chance: 0.8 },
      { bar: 6, notes: [[5, 0, 3], [4, 3, 2], [1, 5, 7]], hollowEnd: null, oct: 1, inst: 'log', vel: 0.38, chance: 0.6 },
    ],
    // Down, up. Down, up.
    pulse: [[0, 0, 0.72, 0], [3, 3, 0.5, 0], [2, 1, 0.34, 0.25], [5, 4, 0.32, 0.4], [4, 2, 0.24, 0.75]],
  },
  // The overtone scale on F, in seven: two, two, and a three that hangs on. Every phrase starts a step higher, no foot lands on the beat,
  // and at the top the flat seventh gives way to an open C.
  trunk: {
    bpm: 150, beats: 7, barsPerChord: 2, root: 65, scale: OVERTONE, hush: 0.15, pulseInst: 'log',
    chords: [
      { hollow: [53, 60, 67], bass: 41, inner: [57, 60, 63], top: 67 }, { hollow: [55, 62, 69], bass: 43, inner: [59, 62, 65], top: 69 },
      { hollow: [57, 62, 67], bass: 45, inner: [60, 65, 69], top: 71 }, { hollow: [48, 55, 62], bass: 48, inner: [52, 64, 67], top: 74 },
    ],
    phrases: [
      { bar: 0, notes: [[-3, 0.5, 1.5], [0, 2.5, 1.5], [1, 4.5, 2.5], [3, 7.5, 2], [2, 9.5, 4.5]], hollowEnd: 1, oct: 0, inst: 'felt', vel: 0.76, chance: 1 },
      { bar: 2, notes: [[-2, 0.5, 1.5], [1, 2.5, 1.5], [2, 4.5, 2.5], [4, 7.5, 2], [3, 9.5, 4.5]], hollowEnd: 2, oct: 0, inst: 'felt', vel: 0.7, chance: 0.75 },
      { bar: 4, notes: [[0, 0.5, 1.5], [2, 2.5, 1.5], [5, 4.5, 6]], hollowEnd: null, oct: 0, inst: 'log', vel: 0.46, chance: 0.6 },
      { bar: 6, notes: [[4, 0.5, 1.5], [5, 2.5, 1.5], [8, 4.5, 8]], hollowEnd: null, oct: 0, inst: 'felt', vel: 0.6, chance: 0.75 },
    ],
    pulse: [[0, 0, 0.56, 0], [1.5, 1, 0.42, 0], [3.5, 2, 0.44, 0], [5.5, 3, 0.36, 0.25], [4.5, 1, 0.26, 0.55], [6.5, 4, 0.26, 0.45]],
  },
  // One bar is one breath of the sleeper: 6.4 seconds, three in, three out. A major cradle with a minor sixth in it. Hardly there.
  sleeper: {
    bpm: 56.25, beats: 6, barsPerChord: 2, root: 56, scale: TENDER, hush: 0.4, pulseInst: 'log',
    chords: [
      { hollow: [44, 51, 58], bass: 44, inner: [48, 58, 63], top: 63 }, { hollow: [49, 56, 61], bass: 37, inner: [52, 56, 61], top: 64 },
      { hollow: [48, 55, 60], bass: 48, inner: [51, 58, 63], top: 67 }, { hollow: [51, 58, 65], bass: 39, inner: [55, 61, 65], top: 70 },
    ],
    phrases: [
      { bar: 0, notes: [[-3, 0, 2], [0, 2, 1], [1, 3, 3], [3, 6, 2], [2, 8, 4]], hollowEnd: 1, oct: 0, inst: 'felt', vel: 0.6, chance: 1 },
      { bar: 4, notes: [[4, 0, 2], [2, 2, 1], [1, 3, 4]], hollowEnd: null, oct: 0, inst: 'log', vel: 0.38, chance: 0.5 },
      { bar: 6, notes: [[1, 0, 2], [0, 2, 1], [-3, 3, 5]], hollowEnd: null, oct: 0, inst: 'felt', vel: 0.44, chance: 0.55 },
    ],
    pulse: [[0, 0, 0.44, 0], [3, 1, 0.3, 0]],
  },
  // ---- The night. A glass rim instead of wood. ----
  // C sharp, a minor that brightens as it climbs, in a slow three. Almost nothing: the motif is one note to a bar, each of them a light far off,
  // and the stones answer in the same chord.
  dark: {
    bpm: 42, beats: 3, barsPerChord: 2, root: 61, scale: DUSK, hush: 0.45, pulseInst: 'glass',
    chords: [
      { hollow: [49, 56, 63], bass: 37, inner: [52, 58, 68], top: 68 }, { hollow: [54, 61, 68], bass: 42, inner: [58, 64, 70], top: 70 },
      { hollow: [56, 63, 70], bass: 44, inner: [60, 66, 75], top: 72 }, { hollow: [51, 58, 63], bass: 39, inner: [54, 61, 66], top: 73 },
    ],
    phrases: [
      { bar: 0, notes: [[-3, 0.5, 2], [0, 2.5, 2.5], [1, 5, 2.5], [3, 7.5, 2], [2, 9.5, 5]], hollowEnd: 1, oct: 1, inst: 'glass', vel: 0.66, chance: 1 },
      { bar: 5, notes: [[8, 1, 4]], hollowEnd: null, oct: 0, inst: 'glass', vel: 0.34, chance: 0.6 },
      { bar: 6, notes: [[4, 1.5, 1.5], [5, 3, 4]], hollowEnd: null, oct: 0, inst: 'felt', vel: 0.36, chance: 0.55 },
    ],
    pulse: [[0, 3, 0.3, 0.1], [1.5, 5, 0.2, 0.55]],
  },
  // E flat with the lowered second leaning on it: water overhead. Six seconds to a bar, the lowest hammers of the piano, and a hollow log for what drips.
  deep: {
    bpm: 40, beats: 4, barsPerChord: 2, root: 51, scale: ABYSS, hush: 0.1, pulseInst: 'log',
    chords: [
      { hollow: [51, 58, 63], bass: 39, inner: [54, 61, 70], top: 70 }, { hollow: [52, 59, 66], bass: 40, inner: [56, 61, 68], top: 71 },
      { hollow: [44, 51, 58], bass: 44, inner: [48, 54, 63], top: 72 }, { hollow: [49, 56, 63], bass: 37, inner: [53, 58, 65], top: 75 },
    ],
    phrases: [
      { bar: 0, notes: [[-3, 0, 1.5], [0, 1.5, 1], [1, 2.5, 2], [3, 4.5, 1], [2, 5.5, 5]], hollowEnd: 0, oct: 0, inst: 'felt', vel: 0.84, chance: 1 },
      { bar: 3, notes: [[4, 1, 1], [1, 2, 4]], hollowEnd: null, oct: 1, inst: 'log', vel: 0.34, chance: 0.6 },
      { bar: 5, notes: [[7, 0.5, 1.5], [4, 2, 4]], hollowEnd: null, oct: 0, inst: 'felt', vel: 0.5, chance: 0.6 },
      { bar: 6, notes: [[4, 0.5, 1.5], [3, 2, 1], [-1, 3, 5]], hollowEnd: null, oct: 0, inst: 'felt', vel: 0.6, chance: 0.65 },
    ],
    // The weight, and far behind it two drops.
    pulse: [[0, 0, 0.62, 0], [1.5, 1, 0.34, 0.5], [2.66, 4, 0.2, 0.1], [3, 5, 0.14, 0.1]],
  },
  // F sharp, a major that darkens upwards, in nine: five and four, out and back, like something hung up at both ends. All of it high and thin.
  thread: {
    bpm: 152, beats: 9, barsPerChord: 2, root: 66, scale: SWAY, hush: 0.5, pulseInst: 'glass',
    chords: [
      { hollow: [54, 61, 68], bass: 42, inner: [58, 64, 70], top: 70 }, { hollow: [47, 54, 59], bass: 47, inner: [50, 62, 66], top: 71 },
      { hollow: [52, 59, 66], bass: 40, inner: [56, 62, 68], top: 73 }, { hollow: [49, 56, 61], bass: 37, inner: [52, 59, 64], top: 76 },
    ],
    phrases: [
      { bar: 0, notes: [[-3, 0, 2], [0, 2, 3], [1, 5, 4], [3, 9, 3], [2, 12, 6]], hollowEnd: 1, oct: 1, inst: 'glass', vel: 0.6, chance: 1 },
      { bar: 2, notes: [[4, 9, 2], [3, 11, 7]], hollowEnd: null, oct: 1, inst: 'glass', vel: 0.34, chance: 0.5 },
      { bar: 4, notes: [[-3, 0, 2], [0, 2, 3], [1, 5, 4], [6, 9, 3], [4, 12, 6]], hollowEnd: null, oct: 0, inst: 'felt', vel: 0.5, chance: 0.75 },
      { bar: 7, notes: [[1, 0, 2], [0, 2, 1], [-3, 3, 6]], hollowEnd: null, oct: 1, inst: 'glass', vel: 0.36, chance: 0.55 },
    ],
    pulse: [[0, 3, 0.42, 0], [2.5, 4, 0.28, 0.1], [5, 5, 0.36, 0], [7.25, 4, 0.22, 0.35], [6, 3, 0.18, 0.7]],
  },
  // PLACEHOLDER until the last page has its own music.
  get white() { return this.shore; },
  // D, where the book began, but in minor and running: a five, a six that has already lost a beat. Before the colour there are only pieces of the motif.
  // Then the run lets go, the shore's own scale comes back with the light, and the whole tune is played once more, slowly.
  hand: {
    bpm: 148, beats: 5, barsPerChord: 2, root: 62, scale: LYDIAN, hush: 0.6, pulseInst: 'felt',
    chords: [
      { hollow: [50, 57, 62], bass: 38, inner: [54, 59, 66], top: 69 }, { hollow: [43, 50, 57], bass: 43, inner: [47, 59, 64], top: 71 },
      { hollow: [52, 59, 64], bass: 40, inner: [55, 62, 71], top: 73 }, { hollow: [45, 52, 57], bass: 45, inner: [49, 59, 61], top: 76 },
    ],
    phrases: [
      { bar: 0, notes: [[-3, 0, 0.5], [0, 0.5, 0.5], [1, 1, 2.5]], hollowEnd: null, oct: 0, inst: 'felt', vel: 0.78, chance: 1, only: 'faded', scale: FLIGHT },
      { bar: 2, notes: [[-3, 0, 0.5], [0, 0.5, 0.5], [1, 1, 1], [3, 2, 3]], hollowEnd: null, oct: 0, inst: 'felt', vel: 0.8, chance: 0.9, only: 'faded', scale: FLIGHT },
      { bar: 4, notes: [[1, 0.5, 0.5], [3, 1, 0.5], [4, 1.5, 0.5], [5, 2, 0.5], [4, 2.5, 0.5], [1, 3, 2]], hollowEnd: null, oct: 0, inst: 'felt', vel: 0.7, chance: 0.85, only: 'faded', scale: FLIGHT },
      { bar: 6, notes: [[3, 0, 0.5], [2, 0.5, 2], [1, 3, 0.5], [-3, 3.5, 2]], hollowEnd: null, oct: 1, inst: 'felt', vel: 0.62, chance: 0.9, only: 'faded', scale: FLIGHT },
      { bar: 0, notes: [[-3, 0, 2], [0, 2, 1], [1, 3, 2.5], [3, 5.5, 2], [2, 7.5, 8]], hollowEnd: null, oct: 0, inst: 'felt', vel: 0.8, chance: 1, only: 'warm' },
      { bar: 4, notes: [[4, 0, 2], [3, 2, 1], [1, 3, 7]], hollowEnd: null, oct: 1, inst: 'glass', vel: 0.44, chance: 0.9, only: 'warm' },
      { bar: 6, notes: [[1, 0, 2], [2, 2, 1], [4, 3, 7]], hollowEnd: null, oct: 0, inst: 'felt', vel: 0.56, chance: 0.9, only: 'warm' },
    ],
    // Two steps when it is calm; with the hand close behind, every half beat is a foot.
    pulse: [[0, 0, 0.62, 0], [3, 1, 0.42, 0], [1.5, 1, 0.44, 0.12], [2, 0, 0.5, 0.2], [4, 2, 0.46, 0.3], [1, 2, 0.36, 0.42], [3.5, 0, 0.42, 0.5], [0.5, 1, 0.34, 0.6], [4.5, 3, 0.46, 0.7], [2.5, 2, 0.38, 0.8]],
    chased: [[[38, 0.1], [45, 0.3], [62, 0.55], [69, 0.85]], [[43, 0.1], [50, 0.3], [62, 0.55], [69, 0.85]], [[40, 0.1], [47, 0.3], [64, 0.55], [71, 0.85]], [[45, 0.1], [52, 0.3], [64, 0.55], [73, 0.85]]],
  },
};

export const beatSeconds = (p: Place) => 60 / SCORES[p].bpm;
export const barSeconds = (p: Place) => beatSeconds(p) * SCORES[p].beats;
/** What the place holds without thirds while this bar sounds. */
export const tonesAt = (p: Place, bar: number) => { const s = SCORES[p]; return s.chords[Math.floor((bar % cycleBars(p)) / s.barsPerChord)]!.hollow; };
export const cycleBars = (p: Place) => SCORES[p].chords.length * SCORES[p].barsPerChord;
export function degree(s: { root: number; scale: readonly number[] }, d: number): number {
  const n = s.scale.length, o = Math.floor(d / n);
  return s.root + 12 * o + s.scale[d - o * n]!;
}
const tone = (c: Chord, i: number) => c.hollow[i % 3]! + 12 * Math.floor(i / 3);

export function composeBar(place: Place, bar: number, seed: number): Note[] {
  const s = SCORES[place], bars = cycleBars(place), inCycle = bar % bars, cycle = Math.floor(bar / bars);
  const r = rng(hash(`${place}/${bar}/${seed}`)), chord = s.chords[Math.floor(inCycle / s.barsPerChord)]!;
  const out: Note[] = [];
  if (inCycle % s.barsPerChord === 0) {
    room(out, s, chord, cycle === 0 && inCycle === 0 ? 1 : r(), r);
    warmth(out, s, chord, cycle, inCycle === 0, r);
    s.chased?.[inCycle / s.barsPerChord]!.forEach(([midi, from], i) => out.push({ beat: 0, dur: s.beats * s.barsPerChord, midi, vel: i < 2 ? 0.72 : 0.4, inst: i < 3 ? 'bow' : 'air', layer: 'pulse', from, to: 2, pan: i % 2 ? 0.3 : -0.3, need: 0.2 * i }));
  }
  pulse(out, s, chord, bar, r);
  for (const p of s.phrases) if (p.bar === inCycle && (cycle === 0 && p.bar === 0 || r() < p.chance)) phrase(out, s, p, cycle, r);
  return out;
}

function room(out: Note[], s: PlaceScore, c: Chord, luck: number, r: Rng) {
  if (luck < s.hush) return;
  const dur = s.beats * s.barsPerChord;
  c.hollow.forEach((m, i) => out.push({ beat: i * 0.5, dur: dur - i * 0.5, midi: m + (m < 54 ? 12 : 0), vel: 0.5 - i * 0.08, inst: 'air', layer: 'room', from: 0, to: 2, pan: (i - 1) * 0.3 }));
  if (r() < 0.4) out.push({ beat: s.beats, dur: dur - s.beats, midi: c.hollow[2]! + 12, vel: 0.2, inst: 'air', layer: 'room', from: 0, to: 2, pan: r() - 0.5 });
}

function pulse(out: Note[], s: PlaceScore, c: Chord, bar: number, r: Rng) {
  for (const [beat, i, vel, from] of s.pulse) {
    const drop = r(), touch = r(), late = r();
    // The first beat holds the floor; the rest come and go.
    if (!s.chased && beat > 0 && drop < 0.22) continue;
    if (!s.chased && bar % 8 === 7 && beat > s.beats / 2) continue;
    out.push({ beat: beat + late * 0.03, dur: 1, midi: tone(c, i), vel: vel * (0.82 + 0.36 * touch), inst: s.pulseInst, layer: 'pulse', from, to: 2, pan: (i % 3) * 0.22 - 0.25, ...(s.chased && beat > 0 && { need: 0.9 * drop }) });
  }
}

function phrase(out: Note[], s: PlaceScore, p: Phrase, cycle: number, r: Rng) {
  // Every other time round, the answer may come from another place in the room.
  const inst = cycle % 2 && r() < 0.5 && !s.chased ? (p.inst !== 'felt' ? 'felt' : s.pulseInst === 'felt' ? 'kalimba' : s.pulseInst) : p.inst, lift = cycle > 0 && p.bar > 0 && r() < 0.2 ? 1 : 0;
  p.notes.forEach(([deg, beat, dur], i) => {
    const last = i === p.notes.length - 1, vel = p.vel * (last ? 0.86 : 0.88 + 0.14 * r()), at = beat + (i ? r() * 0.05 : 0), base = { beat: at, dur, vel, inst, layer: 'melody' as const, pan: 0.08, ...(p.only === 'faded' && i > 0 && { need: 0.95 * r() }) };
    const midi = degree({ root: s.root, scale: p.scale ?? s.scale }, deg) + 12 * (p.oct + lift), from = p.only === 'warm' ? HOME : 0, to = p.only === 'faded' ? HOME : 2;
    if (last && p.hollowEnd !== null) {
      out.push({ ...base, midi: degree(s, p.hollowEnd) + 12 * (p.oct + lift), from: 0, to: HOME }, { ...base, midi, from: HOME, to: 2 });
      // Home at last: the octave below rings with it.
      if (p.bar === 0) out.push({ ...base, midi: midi - 12, vel: vel * 0.55, from: HOME, to: 2, pan: -0.1 });
    } else out.push({ ...base, midi, from, to });
  });
}

/** Above this warmth the motif finds its last note. */
export const HOME = 0.35;

/** Order of entry as the colour spreads: ground, thirds, and last the line that climbs. */
function warmth(out: Note[], s: PlaceScore, c: Chord, cycle: number, first: boolean, r: Rng) {
  const dur = s.beats * s.barsPerChord, w = { layer: 'warmth' as const, inst: 'bow' as const, to: 2 };
  out.push({ ...w, beat: 0, dur, midi: c.bass, vel: 0.8, from: 0.02, pan: 0.2 });
  if (c.bass < 45) out.push({ ...w, beat: 0, dur, midi: c.bass + 12, vel: 0.36, from: 0.1, pan: 0.1 });
  c.inner.forEach((m, i) => out.push({ ...w, beat: 0.25 * i, dur: dur - 0.25 * i, midi: m, vel: 0.5 - 0.05 * i, from: 0.25 + 0.1 * i, pan: -0.35 + 0.3 * i }));
  // Every other time the line is played as harmonics, an octave up.
  out.push({ ...w, inst: cycle % 2 ? 'air' : 'bow', beat: s.beats / 2, dur: dur - s.beats / 2, midi: c.top + (cycle % 2 ? 12 : 0), vel: cycle % 2 ? 0.46 : 0.52, from: 0.6, pan: -0.25 });
  if (first || r() < 0.35) [0, 2, 4, 3].forEach((i, k) => out.push({ ...w, inst: 'kalimba', beat: s.beats + k * 0.5, dur: 1, midi: tone(c, i) + 12, vel: 0.24, from: 0.8, pan: 0.4 - k * 0.2 }));
}

/** The colour returns: the place's own scale runs up out of the well and ends on the motif's last note. */
export function flourish(place: Place, seed: number): Note[] {
  const s = SCORES[place], r = rng(hash(`${place}/flourish/${seed}`)), beat = beatSeconds(place), low = s.root > 64 ? s.root - 12 : s.root;
  const line = [0, 4, 7, 8, 9, 11, 14, 16];
  return line.map((d, i) => ({
    beat: (0.25 + 2.3 * (i / line.length) ** 0.8 + r() * 0.03) / beat, dur: 2, midi: degree(s, d) - s.root + low, vel: 0.3 + 0.32 * Math.sin((Math.PI * (i + 1)) / line.length),
    inst: 'kalimba' as const, layer: 'warmth' as const, from: 0, to: 2, pan: (i % 2 ? 0.4 : -0.4) * (i / line.length),
  }));
}
