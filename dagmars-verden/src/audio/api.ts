import type { InkId, PageId, Personality, Rig, Abilities } from '../core/types';

/** Deterministic voice parameters of one creature. */
export type Voice = { pitch: number; length: number; formant: number; roughness: number; clicks: number; seed: number };
export type Surface = 'sand' | 'rock' | 'grass' | 'paper' | 'wood' | 'moss' | 'hide' | 'mud' | 'resin';
export type OneShot =
  // paper and book
  | 'sheetOpen' | 'sheetClose' | 'cornerCurl' | 'paperTap' | 'undo' | 'pickTool' | 'pageTurn' | 'bookOpen' | 'bookClose' | 'coverInk'
  // awakening, see plan 3A
  | 'breath' | 'blink' | 'peel' | 'shake'
  // body
  | 'jump' | 'land' | 'flap' | 'inkFall' | 'inkReturn' | 'touch'
  // world
  | 'wellTouch' | 'reveal' | 'grassRustle' | 'wispDistant'
  // the forest
  | 'splash' | 'surface' | 'stroke' | 'hook' | 'resinDrop' | 'snort' | 'eyelid'
  // played by the engine itself: groan() and the far side of ambience()
  | 'groan' | 'tick' | 'pigeon' | 'twig' | 'cone' | 'knock';
/** 0..1 each. breath is signed, -1 out .. 1 in: what the sleeper is doing, times how near it is. */
export type Ambience = { wind: number; sea: number; leaves?: number; water?: number; breath?: number };

export type AudioApi = {
  /** Call from a user gesture. Idempotent. Also resumes after interruption. */
  unlock(): void;
  setVolume(master: number, music: number): void;
  /** Continuous pen sound. speed in tern/s, pressure 0..1. Call move every frame while drawing. */
  penStart(ink: InkId, wash: boolean): void; penMove(speed: number, pressure: number): void; penStop(): void; eraserStart(): void;
  play(name: OneShot, opts?: { gain?: number; pan?: number; rate?: number }): void;
  footstep(surface: Surface, mass: number, pan?: number): void;
  makeVoice(rig: Rig, a: Abilities, p: Personality): Voice;
  speak(v: Voice, mood: 'wake' | 'touch' | 'curious' | 'effort' | 'happy' | 'worry', pan?: number): void;
  /** Wood under load, 0..1. Call every frame with where it is: it only sounds while it moves. */
  groan(at: number, pan?: number): void;
  /** Continuous ambience. */
  ambience(a: Ambience): void;
  /** place null = silence. warmth: 0 faded, 1 colour is back. intensity 0..1 follows movement. */
  music(m: { place: PageId | 'table' | null; pulse: number; melody: number; warmth: number }): void;
  /** 0..1, smooth. Music goes all the way down while the sheet is open. */
  duck(amount: number): void;
  suspend(): void; resume(): void;
};
