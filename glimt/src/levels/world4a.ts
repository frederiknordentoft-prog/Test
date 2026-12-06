// World 4, Guldminen: levels 4-1, 4-2, 4-3. Kid-friendly chains of digging work.
import { SK_BASH, SK_DIG } from '../sim/constants';
import type { LevelDef } from '../sim/level';
import { P, R, ST, guard, shell, sk } from './helpers';

export const W4A: LevelDef[] = [
  {
    id: '4-1',
    name: 'Ned, ned, ned!',
    world: 3,
    unlockAfter: '1-2',
    hint: 'Grav dig ned gennem tre gulve! Giv en Graver, når glimtet går under en lampe.',
    w: 600,
    h: 320,
    seed: 41,
    total: 10,
    need: 6,
    good: 8,
    best: 10,
    rate: 30,
    // One spare Graver per floor, plus one: after every drop the glimt lands on bedrock, so an eager tap there clangs.
    skills: sk({ dig: 7 }),
    start: [{ x: 70, y: 70 }],
    exits: [{ x: 552, y: 241 }],
    lamps: [{ x: 180, y: 88 }, { x: 330, y: 132 }, { x: 475, y: 176 }],
    shapes: [
      ...shell(600, 320),
      // Earth ends make each storey a short room, one step further right than the one above:
      // a glimt that walks past its trapdoor is soon back for another try.
      R(300, 0, 300, 112, 3),
      R(0, 118, 100, 40, 3),
      R(420, 118, 180, 40, 3),
      R(0, 162, 250, 40, 3),
      R(0, 206, 400, 40, 3),
      // Three bedrock floors, each with one earth trapdoor. The trapdoors step to the right, so no shaft ever
      // lines up with the one above it: a walker can only ever fall one floor (44 units) at a time.
      ST(0, 110, 600, 12),
      R(120, 110, 120, 12, 0),
      ST(0, 154, 600, 12),
      R(270, 154, 120, 12, 0),
      ST(0, 198, 600, 12),
      R(420, 198, 110, 12, 0),
      // The bottom floor is bedrock too: a Graver there clangs instead of leaving a pit.
      ST(0, 242, 600, 78),
      ...guard(600, 320),
    ],
    solution: [
      { w: 0, s: SK_DIG, x: 175 },
      { w: 0, s: SK_DIG, x: 325, y: 150 },
      { w: 0, s: SK_DIG, x: 470, y: 194 },
    ],
  },
  {
    id: '4-2',
    name: 'Hul igennem!',
    world: 3,
    hint: 'Tre vægge i træk! Giv en Borer til glimtet, når det går forbi lampen hen mod væggen.',
    w: 560,
    h: 300,
    seed: 42,
    total: 10,
    need: 6,
    good: 8,
    best: 10,
    rate: 30,
    // One spare Borer per wall (a tap on a glimt that has just turned away from its wall is wasted).
    // The hatch is within a Borer's reach of the first wall, so tapping the very first glimt works.
    skills: sk({ bash: 6 }),
    start: [{ x: 80, y: 156 }],
    exits: [{ x: 502, y: 243 }],
    lamps: [{ x: 118, y: 170 }, { x: 236, y: 186 }, { x: 362, y: 202 }],
    shapes: [
      ...shell(560, 300),
      // The gallery roof slopes down with the floor.
      P(0, 0, 560, 0, 560, 104, 0, 64),
      // Three thick earth walls from floor to roof. Each ends right at a step down, so the glimt that bores through
      // drops straight into the next room, already within a Borer's reach of the next wall (no ledge to waste a tap on).
      P(140, 198, 142, 60, 198, 60, 198, 198),
      P(258, 214, 260, 70, 324, 70, 324, 214),
      P(384, 230, 386, 80, 446, 80, 446, 230),
      // Flat floors, one step lower behind each wall: a bump would set a Borer off before its wall. The stretch from
      // a step to the next wall is short (60 units), so a Borer given anywhere on it, heading for the wall, reaches it.
      R(0, 244, 560, 56, 0),
      R(0, 228, 446, 72, 0),
      R(0, 212, 324, 88, 0),
      R(0, 196, 198, 104, 0),
      // Bedrock step edges: a Borer sent back the wrong way clangs here instead of tunnelling under the floor above.
      ST(190, 196, 8, 16),
      ST(316, 212, 8, 16),
      ST(438, 228, 8, 16),
      ...guard(560, 300),
    ],
    solution: [
      { w: 0, s: SK_BASH, x: 120 },
      { w: 0, s: SK_BASH, x: 238, y: 208 },
      { w: 0, s: SK_BASH, x: 364, y: 224 },
    ],
  },
  {
    id: '4-3',
    name: 'Ind, ned, ind, ned!',
    world: 3,
    hint: 'Fire job i træk ved lamperne! En Borer til glimtet, der går mod væggen, og en Graver til gulvet.',
    w: 680,
    h: 300,
    seed: 43,
    total: 10,
    need: 6,
    good: 8,
    best: 10,
    rate: 30,
    // One spare per job. The hatch is within a Borer's reach of the first wall, so tapping the very first glimt works.
    skills: sk({ bash: 4, dig: 4 }),
    start: [{ x: 128, y: 112 }],
    exits: [{ x: 636, y: 239 }],
    lamps: [{ x: 160, y: 130 }, { x: 350, y: 130 }, { x: 420, y: 174 }, { x: 575, y: 174 }],
    shapes: [
      ...shell(680, 300),
      R(0, 0, 680, 70, 4),
      // Earth ends keep each gallery short: a glimt that walks past a job is soon back for another try.
      R(470, 50, 210, 106, 3),
      R(0, 162, 250, 38, 3),
      R(0, 206, 470, 38, 3),
      // Two walls to bore (drawn before the bedrock floors, so those stay clean).
      P(190, 154, 192, 60, 222, 60, 220, 154),
      P(450, 198, 452, 162, 482, 162, 480, 198),
      // Upper gallery: a bedrock floor with one earth trapdoor past the first wall.
      ST(0, 152, 680, 14),
      R(290, 152, 120, 14, 0),
      // Middle gallery: a bedrock floor with a second trapdoor past the second wall, well to the right of the first,
      // so the two shafts never line up: every drop is one storey (44 units).
      ST(0, 196, 680, 14),
      R(520, 196, 110, 14, 0),
      // Bottom gallery with the exit, on bedrock.
      ST(0, 240, 680, 60),
      ...guard(680, 300),
    ],
    solution: [
      { w: 0, s: SK_BASH, x: 160 },
      { w: 0, s: SK_DIG, x: 345 },
      { w: 0, s: SK_BASH, x: 415, y: 192 },
      { w: 0, s: SK_DIG, x: 570, y: 192 },
    ],
  },
];

/** For tools/fairness.ts: the skills each level here teaches (the stored plan must fail without them). */
export const W4A_LESSON: Record<string, number[]> = {
  '4-1': [SK_DIG],
  '4-2': [SK_BASH],
  '4-3': [SK_BASH, SK_DIG],
};
/** For tools/fairness.ts: flags looked at and kept on purpose, by level id and plan step, with the reason. */
export const W4A_ACCEPTED: Record<string, Record<number, string>> = {};
