// The music as data. Pure and seeded: bar n of a place is always the same bar.
//
// One five-note motif runs through the book: up a fourth, a step, a leap, and then down to rest (A D E G# F#).
// In the faded world it never gets home: its last note stops on the hollow ninth, the harmony has no thirds
// and there is no bass. When the colour returns, the last note finds the third, and the ground comes in under it.
import { hash, rng, type Rng } from '../core/rng';
import type { PageId } from '../core/types';
import type { Instrument } from './instruments';

export type Place = PageId | 'table';
/** crowd: only on the last page, and as loud as there are many. */
export type Layer = 'room' | 'pulse' | 'melody' | 'warmth' | 'crowd';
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
  // D for the last time, and plain major: what leaned upwards through twelve pages has been allowed to sit down. This is a clear day; see weathered().
  // How one gets here is in compose() below.
  white: {
    bpm: 62, beats: 4, barsPerChord: 2, root: 62, scale: MAJOR, hush: 0.3, pulseInst: 'kalimba',
    chords: [
      { hollow: [50, 57, 64], bass: 38, inner: [54, 57, 66], top: 69 }, { hollow: [47, 54, 62], bass: 47, inner: [57, 62, 66], top: 71 },
      { hollow: [55, 62, 69], bass: 43, inner: [59, 62, 66], top: 74 }, { hollow: [45, 52, 62], bass: 45, inner: [57, 59, 64], top: 73 },
    ],
    phrases: [
      { bar: 0, notes: [[-3, 0, 1], [0, 1, 0.5], [1, 1.5, 1.5], [3, 3, 1], [2, 4, 4]], hollowEnd: 1, oct: 0, inst: 'felt', vel: 0.72, chance: 1 },
      { bar: 2, notes: [[4, 1, 1], [2, 2, 4]], hollowEnd: null, oct: 1, inst: 'kalimba', vel: 0.34, chance: 0.6 },
      { bar: 4, notes: [[-3, 0, 1], [0, 1, 0.5], [1, 1.5, 1.5], [4, 3, 1], [5, 4, 3]], hollowEnd: null, oct: 0, inst: 'felt', vel: 0.58, chance: 0.75 },
      { bar: 6, notes: [[4, 0.5, 1], [2, 1.5, 1], [0, 2.5, 1.5], [1, 4, 4]], hollowEnd: null, oct: 0, inst: 'kalimba', vel: 0.46, chance: 0.6 },
    ],
    pulse: [[0, 0, 0.5, 0], [1.5, 1, 0.34, 0.1], [2.5, 2, 0.36, 0], [3.5, 3, 0.26, 0.4], [1, 4, 0.2, 0.7]],
  },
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

// ---- The last page, act by act. ----

/** wait: nothing. come: they come. rise: everything is held up. wake: four notes. home: the whole tune, closed, and then what the day is like. */
export type Part = 'wait' | 'hush' | 'come' | 'rise' | 'wake' | 'home' | 'free';
/** Seconds in a beat. They walk in at their own pace, and what follows is measured in seconds. */
export const partBeat = (p: Part) => p === 'come' ? 0.6 : p === 'home' || p === 'free' ? 60 / SCORES.white.bpm : 1;
/** How much of full strength one is, of forty. */
const COUNT = 40, nth = (n: number) => (n - 0.5) / COUNT;
/** Bars in which everybody plays. Its last note, the one that gets home, is heard on the first beat of the last of them. */
export const TUTTI = 3;
/** The bar of a free day that bar n at home is. */
const dayOf = (bar: number) => bar - TUTTI + 2;
const TUNE = [[-3, 0, 1], [0, 1, 0.5], [1, 1.5, 1.5], [3, 3, 1], [2, 4, 4]] as const;
export function partTones(part: Part, bar: number): readonly number[] {
  return part === 'come' ? walkTo(bar).hollow : part === 'free' ? tonesAt('white', bar) : part === 'home' && bar >= TUTTI ? tonesAt('white', dayOf(bar)) : SCORES.white.chords[0]!.hollow;
}
/** The chords of the shore, where the first of them was drawn. */
const walkTo = (bar: number) => SCORES.shore.chords[Math.floor(bar / 2) % 4]!;

export function compose(part: Part, bar: number, seed: number, sky: Sky): Note[] {
  const r = rng(hash(`${part}/${bar}/${seed}`));
  return part === 'wait' ? wait(bar, r) : part === 'come' ? come(bar, r) : part === 'rise' ? rise(bar) : part === 'wake' ? wake(bar) : part === 'home' && bar < TUTTI ? tutti(bar, r) : part === 'hush' ? [] : weathered(composeBar('white', part === 'home' ? dayOf(bar) : bar, seed), sky, r, partTones(part, bar));
}
/** One note, far off, and it gets no answer. Whoever waits long enough has heard the tune, but for the end. */
function wait(bar: number, r: Rng): Note[] {
  const k = Math.floor(bar / 5);
  return bar % 5 !== 3 ? [] : [{ beat: 3 * r(), dur: 4, midi: 74 + [-5, 0, 2, 6][k % 4]!, vel: 0.56, inst: k % 2 ? 'glass' : 'felt', layer: 'room', from: 0, to: 2, pan: between(r, 0.1, 0.5) }];
}
const between = (r: Rng, a: number, b: number) => a + (b - a) * r();

/** Out of their steps. Who plays depends on how many have come: three are a trio, forty an orchestra. Still no thirds, and still the tune does not get home. */
function come(bar: number, r: Rng): Note[] {
  const out: Note[] = [], c = walkTo(bar), s = SCORES.shore, grow = 0.72 + 0.28 * Math.min(1, bar / 12);
  const add = (n: number, inst: Instrument, beat: number, midi: number, vel: number, dur = 1, pan = 0) => out.push({ beat: beat + (beat ? 0.03 * r() : 0), dur, midi, vel: vel * grow, inst, layer: 'crowd', from: nth(n), to: 2, pan });
  // Two feet, heavy and light.
  add(2, 'log', 0, 50, 0.62, 1, -0.2); add(2, 'log', 2.5, 50, 0.4, 1, -0.2); add(5, 'log', 1.5, 57, 0.34, 1, -0.3); add(9, 'log', 3.5, 57, 0.3, 1, -0.3); add(18, 'log', 2, 45, 0.5, 1, -0.15); add(28, 'log', 0, 43 + (c.bass % 12 === 2 ? 7 : 0), 0.5, 1, -0.1);
  // Many small feet.
  [0, 1, 2, 3, 4, 3, 2, 1].forEach((i, k) => { if (k % 2 === 0 || r() < 0.7) add(3 + 2 * (k % 2), 'kalimba', k / 2, tone(c, i) + 12, k % 4 ? 0.3 : 0.4, 1, 0.35); if (r() < 0.55) add(26, 'kalimba', k / 2 + 0.25, tone(c, (i + 2) % 6) + 12, 0.22, 1, 0.5); });
  if (bar % 2 === 0) {
    const high = bar % 4 === 2, notes = TUNE.map(([d, b, l], i) => [high && i > 2 ? [4, 3][i - 3]! : i === 4 ? 1 : d, b, l] as const);
    for (const [d, b, l] of notes) {
      const m = degree(s, d);
      add(1, 'felt', b, m, 0.78, l, 0.08); add(34, 'felt', b, m - 12, 0.6, l, -0.1); add(20, 'bow', b, m, 0.5, l, -0.3); add(30, 'bow', b, m + 12 > 78 ? m : m + 12, 0.5, l, -0.2);
    }
    // One of them is always a little behind.
    if (bar % 4 === 0) for (const [d, b, l] of notes) add(14, 'glass', b + 2, degree(s, d) + 12, 0.42, l, 0.45);
    const held = (n: number, inst: 'bow' | 'air', midi: number, vel: number, pan: number) => add(n, inst, 0, midi, vel, 8, pan);
    // The ground does not move until there are feet enough on it.
    held(6, 'bow', bar < 8 ? 38 : c.bass, 0.78, 0.2); held(12, 'bow', bar < 8 ? 45 : c.bass + 7, 0.44, 0.1);
    c.hollow.forEach((m, i) => held(8 + 3 * i, 'air', m + 12, 0.52, 0.3 * (i - 1))); held(36, 'air', c.hollow[2]! + 24, 0.42, 0.2);
  }
  return out;
}
/** On the hand: one after the other they breathe in, and nobody breathes out. On top hangs the fourth note of the tune. */
const rise = (bar: number): Note[] => bar ? [] : ([[38, 'bow'], [45, 'bow'], [50, 'bow'], [57, 'bow'], [64, 'bow'], [69, 'air'], [76, 'air'], [80, 'air']] as const).map(([midi, inst], i) => ({ beat: 0.42 * i, dur: 13 - 0.42 * i, midi, vel: 0.62 - 0.02 * i, inst, layer: 'room', from: 0, to: 2, pan: (i % 2 ? 0.3 : -0.3) * (i / 8) }));
/** Seconds into WAKE when Viskeren begins to sing. It takes the last of these notes with it. */
export const VOICE_AT = 2.55;
const wake = (bar: number): Note[] => bar ? [] : ([[57, 0.35], [62, 0.95], [64, 1.25], [68, 1.85]] as const).map(([midi, beat], i) => ({ beat, dur: 2.5, midi, vel: 0.5 + 0.06 * i, inst: 'felt', layer: 'room', from: 0, to: 2, pan: 0.08 }));

/** The whole tune from beginning to end, for the first time and by everybody; and then down to where it came from. */
function tutti(bar: number, r: Rng): Note[] {
  const out: Note[] = [], s = SCORES.shore, [home, , away] = SCORES.white.chords, last = bar === TUTTI - 1;
  // One step away from home, and back. When that is, for how long, and what shines over it.
  const [c, at, len, top] = bar === 0 ? [home!, 0, 6, 78] : last ? [home!, 0, 4, 86] : [away!, 2, 2, 83];
  const add = (inst: Instrument, beat: number, dur: number, midi: number, vel: number, pan = 0) => out.push({ beat: beat + 0.025 * r(), dur, midi, vel, inst, layer: 'room', from: 0, to: 2, pan });
  const line = bar === 0 ? TUNE : bar === 1 ? [[4, 1, 1], [2, 2, 1], [1, 3, 1], [0, 4, 4]] as const : [];
  for (const [d, b, l] of line) {
    const m = degree(s, d);
    add('felt', b, l, m, 0.84, 0.05); add('felt', b, l, m - 12, 0.5, -0.1); add('kalimba', b, l, m + 12, 0.5, 0.4); add('glass', b, l, m + 12, 0.56, -0.4); add('log', b, l, m, 0.5, -0.25); add('bow', b, l, m, 0.66, -0.3);
  }
  add('bow', at, len, c.bass, 0.84, 0.2); add('bow', at, len, c.bass + 12, 0.44, 0.1);
  c.inner.forEach((m, i) => add('bow', at + 0.3 * i, len, m, 0.5, 0.3 * i - 0.3)); c.hollow.forEach((m, i) => add('air', at, len, m + 12, 0.5, 0.3 - 0.3 * i));
  add('air', at + len / 2, len / 2, top, 0.5, 0.2);
  for (let k = 0; k < 8; k++) add('kalimba', k / 2, 1, tone(k / 2 < at ? home! : c, [0, 2, 4, 5, 4, 3, 2, 1][k]!) + 12, k % 4 ? 0.22 : 0.32, 0.45 - 0.1 * k);
  add('log', 0, 1, 50, 0.6, -0.2); add('log', 2.5, 1, 57, 0.34, -0.2);
  return out;
}

/** hour 0..24, the rest 0..1. See world/weather.ts. */
export type Sky = { hour: number; cloud: number; rain: number; snow: number; wind: number };
const ramp = (x: number, a: number, b: number) => Math.min(1, Math.max(0, (x - a) / (b - a)));
export const nightOf = (h: number) => h > 12 ? ramp(h, 20, 22) : 1 - ramp(h, 4.5, 6.5);
export const duskOf = (h: number) => Math.min(ramp(h, 16.5, 18.5), 1 - ramp(h, 19.5, 21.5));
/** The same music goes slower in the dark and under snow, and a little faster before the wind. */
export const pace = (k: Sky) => (1 - 0.27 * nightOf(k.hour)) * (1 - 0.12 * duskOf(k.hour)) * (1 - 0.1 * k.snow) * (1 - 0.05 * k.rain) * (1 + 0.12 * k.wind);
/** The same piece by another light: who plays it, how high, and what is left out. */
export function weathered(bar: readonly Note[], k: Sky, r: Rng, tones: readonly number[]): Note[] {
  const night = r() < nightOf(k.hour), dusk = !night && r() < duskOf(k.hour), out: Note[] = [];
  for (const n of bar) {
    const luck = r(), glass = { ...n, inst: 'glass' as const, midi: n.midi < 76 ? n.midi + 12 : n.midi };
    if (n.layer === 'melody') out.push(night || k.snow > 0.5 ? { ...glass, vel: n.vel * 0.9 } : dusk ? { ...n, midi: n.midi - 12, inst: n.inst === 'kalimba' ? 'log' : n.inst } : n);
    else if (n.layer === 'pulse') { if (luck > Math.max(night ? 0.75 : 0, 0.6 * k.rain, 0.5 * k.snow)) out.push(k.snow > 0.5 || night ? { ...glass, vel: n.vel * 0.7 } : dusk ? { ...n, inst: 'log' } : n); }
    else if (n.inst === 'kalimba') out.push(night || k.snow > 0.5 ? glass : n);
    // At night the ground stays, and what fills the middle goes to sleep.
    else if (!(n.layer === 'warmth' && n.midi >= 50 && luck < Math.max(night ? 0.7 : 0, 0.45 * k.snow))) out.push({ ...n, vel: n.vel * (1 - 0.2 * k.cloud * (n.midi > 62 ? 1 : 0)) });
  }
  const more = (inst: Instrument, beat: number, midi: number, vel: number, pan: number) => out.push({ beat, dur: 1, midi, vel, inst, layer: 'pulse', from: 0, to: 2, pan });
  // Rain falls on the thumb piano, where it likes. Wind runs up and down it.
  if (k.rain > 0.1) for (let i = Math.round(2 + 6 * k.rain); i > 0; i--) more('kalimba', 4 * r(), tones[Math.floor(3 * r())]! + (r() < 0.5 ? 24 : 12), between(r, 0.14, 0.3), between(r, -0.8, 0.8));
  if (k.wind > 0.45) [0, 1, 2, 4, 5, 4, 2, 1].forEach((i, b) => { if (r() < 0.85) more('kalimba', b / 2, tones[i % 3]! + 12 * Math.floor(i / 3) + 12, (0.18 + 0.1 * Math.sin((Math.PI * b) / 7)) * ramp(k.wind, 0.3, 1), b / 5 - 0.7); });
  return out;
}
