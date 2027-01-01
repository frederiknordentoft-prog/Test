// Shared contracts. Every module builds against this file.
// UNITS: 1 tern = 1 world unit = 1 square on the paper. Time in seconds unless named ms.
// AXES: y points DOWN everywhere (sheet, world, rig, screen). "Up" is negative y.

export type Tern = number;
export type InkId = 'ink' | 'feather' | 'graphite' | 'amber' | 'glow';
export type PigmentId = 'coral' | 'sea' | 'ochre' | 'dusk' | 'fir' | 'russet' | 'leaf' | 'night' | 'moon' | 'abyss' | 'dew' | 'dawn';
export type PageId = 'shore' | 'chasm' | 'crevice' | 'gale' | 'pond' | 'lever' | 'trunk' | 'sleeper' | 'dark' | 'deep' | 'thread' | 'hand' | 'white';

/** p: pressure 0..1 (already derived from speed for fingers). t: ms since stroke start. */
export type Point = { x: Tern; y: Tern; p: number; t: number };

/**
 * tool 'pen': a line in a material (ink). It defines the body.
 * tool 'wash': a broad, translucent watercolour stroke. It is only colour (pigment != null).
 */
export type Stroke = { tool: 'pen' | 'wash'; ink: InkId; pigment: PigmentId | null; pts: Point[] };

/** The only source of truth for a creature. Rig, abilities, voice and looks are always derived from it. */
export type Drawing = {
  id: string; bookId: string; createdAt: string; pageId: PageId;
  strokes: Stroke[]; version: 1;
};

export const SHEET_W = 16;
export const SHEET_H = 12;

export type LimbKind = 'leg' | 'wing' | 'arm' | 'tail' | 'head' | 'horn';
/** Joint position at rest, in SHEET coordinates. parent = -1 for the root (torso centre). */
export type Bone = { id: number; parent: number; x: Tern; y: Tern; len: Tern; angle: number };
/** bones: from attachment to tip. tip: rest position of the tip in sheet coordinates. */
export type Limb = {
  kind: LimbKind; bones: number[]; length: Tern; area: number; tipInk: InkId; confidence: number;
  root: { x: Tern; y: Tern }; tip: { x: Tern; y: Tern };
};
export type Locomotion = 'legs' | 'roll' | 'slither' | 'hop';

export type Rig = {
  bones: Bone[]; limbs: Limb[]; eyes: { x: Tern; y: Tern; r: Tern }[];
  facing: -1 | 1; locomotion: Locomotion; fallback: boolean;
  mesh: { pos: Float32Array; uv: Float32Array; idx: Uint16Array; boneIdx: Uint8Array; boneW: Float32Array };
  bounds: { w: Tern; h: Tern };
  /** Top-left of the silhouette's bounding box on the sheet. */
  min: { x: Tern; y: Tern };
  /** Sheet position that maps to the creature's world position: under the centre of mass, at the lowest contact. */
  origin: { x: Tern; y: Tern };
  torso: { x: Tern; y: Tern; r: Tern };
  /** Resting ground contacts, x offset from origin (sheet orientation, not flipped), sorted. Leg tips; belly samples for slither; one for roll. */
  contacts: Tern[];
  /** Silhouette area in tern^2, wings included. */
  area: number;
  /** Signed distance to the silhouette (tern, positive inside), row major over the whole sheet. For lighting and paper edge. */
  sdf: { w: number; h: number; data: Float32Array };
};

export type Abilities = {
  mass: number; walkSpeed: number; jumpHeight: Tern; stepHeight: Tern;
  wingLoading: number | null; flaps: 0 | 3; flapHeight: Tern; density: number; footPressure: number;
  windFactor: number; climbs: boolean; lightRadius: Tern; noise: number;
};

/** Each 0..1, derived from the shape. Same drawing, same character. */
export type Personality = { heavy: number; nervous: number; proud: number; curious: number; lazy: number; seed: number };

export type SolutionTag = 'over' | 'under' | 'through' | 'heavy' | 'light' | 'together';
export type PageState = { pageId: PageId; restored: boolean; found: SolutionTag[]; attempts: number };
export type Book = {
  id: string; name: string; coverStrokes: Stroke[]; pages: PageState[];
  inks: InkId[]; pigments: PigmentId[]; finished: boolean; version: 1; createdAt: string;
  /** The face Viskeren got, in sheet coordinates, and when it got its first one. */
  face?: Stroke[]; ended?: string;
};
export type Settings = { volume: number; music: number; reducedMotion: boolean };
export type Backup = { format: 'dagmar-book'; version: 1; book: Book; drawings: Drawing[] };

/** What the simulation reads each tick. Produced by gestures, keyboard or a bot. */
export type SimInput = {
  /** -1..1, magnitude is how fast. */
  move: number;
  /** True on the single tick a jump/flap was asked for. */
  jump: boolean;
  /** Finger is down (glide while airborne). */
  hold: boolean;
};

export type Quality = 0 | 1 | 2; // 2 = full
