// Simulation constants. All logic runs on integers at a fixed tick rate so that
// the same inputs always produce the same run (rewind and solution tests rely on it).

export const TICK_HZ = 30;

// Terrain materials (values in the mask).
export const AIR = 0;
export const EARTH = 1;
export const STEEL = 2; // "grundfjeld": cannot be dug
export const BRICK = 3; // laid by builders, diggable

// Skills, in skill-bar order.
export const SK_CLIMB = 0;
export const SK_FLOAT = 1;
export const SK_JUMP = 2;
export const SK_BLOCK = 3;
export const SK_BUILD = 4;
export const SK_BASH = 5;
export const SK_MINE = 6;
export const SK_DIG = 7;
export const SKILL_COUNT = 8;
export type SkillId = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;

export const SKILL_NAMES = ['Klatrer', 'Svæver', 'Springer', 'Stopper', 'Bygger', 'Borer', 'Skråborer', 'Graver'] as const;
export const SKILL_KEYS = ['climb', 'float', 'jump', 'block', 'build', 'bash', 'mine', 'dig'] as const;
export type SkillKey = (typeof SKILL_KEYS)[number];

// Walker states.
export const S_WALK = 0;
export const S_FALL = 1;
export const S_FLOAT = 2;
export const S_CLIMB = 3;
export const S_HOIST = 4;
export const S_BLOCK = 5;
export const S_BUILD = 6;
export const S_SHRUG = 7;
export const S_BASH = 8;
export const S_MINE = 9;
export const S_DIG = 10;
export const S_JUMP = 11;
export const S_SPLAT = 12;
export const S_BURN = 13;
export const S_EXIT = 14;
export const S_DEAD = 15;
export const S_SAVED = 16;

// Body and movement, in level units (1 unit = 1 terrain pixel).
export const BODY_H = 12; // foot row to top of head
export const STEP_UP = 6; // tallest bump a walker steps over
export const STEP_DOWN = 3; // deepest dip a walker follows without falling
export const FALL_SPEED = 3; // units per tick
export const FLOAT_SPEED = 1;
export const FLOAT_OPEN = 12; // fall distance before the glider opens
export const MAX_FALL = 64; // falling further than this puts the light out

export const BUILD_PERIOD = 16;
export const BRICKS = 12;
export const BASH_PERIOD = 4;
export const BASH_SEARCH = 48; // ticks a borer walks on looking for something to bore
export const MINE_PERIOD = 6;
export const DIG_PERIOD = 4;
export const BLOCK_REACH = 5;

export const SPLAT_TICKS = 24;
export const BURN_TICKS = 24;
export const EXIT_TICKS = 20;
export const SHRUG_TICKS = 14;
export const HOIST_TICKS = 6;
export const KEYFRAME_EVERY = 30; // one per second of game time

// Jump arc: vertical step per tick (negative is up). Horizontal is 2 units per tick.
export const JUMP_VY = [-4, -4, -3, -3, -2, -2, -2, -1, -1, -1, 0, 0, 0, 1, 1, 1, 2, 2, 2, 3];
export const JUMP_VX = 3;
