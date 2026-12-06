// World 4, Guldminen: levels 4-4, 4-5, 4-6. Kid-friendly chains of digging work.
// Each level is a row of small digging jobs, one after another, and every job is its own room: grey bedrock
// floors and pillars keep any one dig from skipping the next job. Misses are cheap: a wrong or early tap wastes
// the skill (it clangs on bedrock, or makes a shallow dip) but never opens a deadly drop, and every skill has two or
// more spares. Known gap: a Graver or Borer given to a Skråborer still at work near the end of its tunnel (or to a
// glimt at its dig face) can leave a dip that later Skråborers fall into; a retry then works from some spots only,
// and rewind always does.
import { SK_BASH, SK_DIG, SK_MINE } from '../sim/constants';
import type { LevelDef, Shape } from '../sim/level';
import { P, PW, R, ST, STP, guard, shell, sk } from './helpers';

/**
 * A Skråborer job, heading `dir`. Walkers come down a ramp `ramp` units long (a multiple of 3) from (x, y), with
 * the Skråborer's own slope (3 across per 2 down), to a brown earth chute that carries the slope on for `len` units
 * under a bedrock pillar (from `top` down) and opens into the cave beyond, 20-odd units over its floor.
 * A Skråborer given anywhere on the ramp, heading down it, follows the chute out: every start makes the same tunnel.
 * The ramp is a 3-unit earth skin over bedrock, so a Graver there only makes a dip and a Skråborer heading up the
 * ramp clangs at once; the pillar's underside hugs the Skråborer's head, so a Borer clangs on it.
 */
function chute(x: number, y: number, ramp: number, len: number, top: number, dir: 1 | -1): Shape[] {
  const X = (d: number) => x + dir * d;
  const Y = (d: number) => y + (d * 2) / 3;
  const end = ramp + len;
  const lid = 16 + 1 / 3;
  return [
    STP(X(0), y + 3, X(end), Y(end) + 3, X(end), Y(end) + 15, X(0), y + 15),
    PW(X(0), y, X(ramp), Y(ramp), X(ramp), Y(ramp) - lid, X(end), Y(end) - lid, X(end), Y(end) + 3, X(0), y + 3),
    STP(X(ramp), top, X(end), top, X(end), Y(end) - lid, X(ramp), Y(ramp) - lid),
  ];
}

export const W4B: LevelDef[] = [
  {
    id: '4-4',
    name: 'Skrå trappe',
    world: 3,
    // The hint names the way to go, not a colour: only a glimt heading down its ramp can start the tunnel.
    hint: 'Skråboreren graver skråt ned. Giv den til et glimt, der går ned ad skrænten. Tre gange i træk!',
    w: 680,
    h: 390,
    seed: 44,
    total: 10,
    need: 6,
    good: 8,
    best: 10,
    rate: 30,
    // One Skråborer per ramp and three spares: a tap on the flat floor, on a glimt walking back up a ramp, or on a
    // follower that has turned at the dig face clangs, and a new player is likely to try each of those once.
    skills: sk({ mine: 6 }),
    start: [{ x: 60, y: 70 }],
    exits: [{ x: 600, y: 357 }],
    lamps: [{ x: 146, y: 96 }, { x: 282, y: 182 }, { x: 418, y: 268 }],
    shapes: [
      ...shell(680, 390),
      // Rock over the lower caves; each cave is a step further down and to the right.
      PW(176, 0, 680, 0, 680, 292, 478, 292, 478, 206, 342, 206, 342, 120, 176, 120),
      // Earth under the floors, and bedrock floors on it: a Skråborer given on a flat floor clangs. Floors that meet a
      // side wall run on into it up to the guard, so nothing dug into a side wall can go on down inside it.
      PW(24, 100, 110, 100, 206, 164, 206, 186, 246, 186, 342, 250, 342, 272, 382, 272, 478, 336, 478, 358, 656, 358, 656, 390, 24, 390),
      ST(10, 100, 100, 10),
      ST(206, 186, 40, 10),
      ST(342, 272, 40, 10),
      ST(478, 358, 192, 32),
      // Three ramps, each into a chute under a pillar. Every chute drops the flock 22 units onto the next floor.
      ...chute(110, 100, 66, 30, 26, 1),
      ...chute(246, 186, 66, 30, 120, 1),
      ...chute(382, 272, 66, 30, 206, 1),
      ...guard(680, 390),
    ],
    solution: [
      { w: 0, s: SK_MINE, x: 140 },
      { w: 0, s: SK_MINE, x: 276, y: 190 },
      { w: 0, s: SK_MINE, x: 412, y: 276 },
    ],
  },
  {
    id: '4-5',
    name: 'Muldvarpen',
    world: 3,
    // Which skill fits which shape, but not the order: that part is for the child to work out.
    hint: 'Fire job i træk! Borer til en væg, Graver til et gulv, Skråborer til en skrænt. Find selv rækkefølgen!',
    w: 600,
    h: 320,
    seed: 45,
    total: 10,
    need: 6,
    good: 8,
    best: 10,
    rate: 30,
    // Two spares of every skill, as in 4-3. A Skråborer on the trapdoor also gets through it; that is still one skill
    // for one job, so the chain stays four jobs long. Accepted: shutting a Skråborer out of a 60-unit-wide trapdoor
    // takes an earth plug some 40 units thick, which does not fit between these galleries. The spares cover a child
    // who spends a Skråborer there.
    skills: sk({ bash: 4, mine: 3, dig: 3 }),
    start: [{ x: 60, y: 76 }],
    exits: [{ x: 60, y: 237 }],
    lamps: [{ x: 126, y: 80 }, { x: 480, y: 88 }, { x: 292, y: 150 }, { x: 168, y: 206 }],
    shapes: [
      ...shell(600, 320),
      // Top gallery: an earth wall to bore, then a bedrock floor with an earth trapdoor (a 42-unit drop). Floors that
      // meet a side wall run on into it up to the guard: a Borer sent into a side wall leaves a pocket a Graver can't deepen.
      P(150, 0, 180, 0, 178, 110, 152, 110),
      ST(10, 110, 580, 12),
      R(440, 110, 80, 12, 0),
      // Earth under the lower galleries; the bottom gallery ends under the chute.
      PW(24, 238, 224, 238, 224, 231, 320, 167, 320, 152, 576, 152, 576, 320, 24, 320),
      // Middle gallery: the flock lands heading right, turns at the end wall and finds a slope down to the left.
      ST(320, 152, 270, 12),
      ...chute(320, 152, 66, 30, 122, -1),
      // Bottom gallery: a low roof, an earth wall to bore, and the exit behind it, in sight from the start.
      PW(24, 120, 224, 120, 224, 180, 24, 180),
      P(110, 170, 138, 170, 138, 238, 110, 238),
      ST(10, 238, 214, 12),
      ...guard(600, 320),
    ],
    solution: [
      { w: 0, s: SK_BASH, x: 130 },
      { w: 0, s: SK_DIG, x: 470 },
      { w: 0, s: SK_MINE, x: 300, y: 160 },
      { w: 0, s: SK_BASH, x: 170, y: 230 },
    ],
  },
  {
    id: '4-6',
    name: 'Guldåren',
    world: 3,
    hint: 'Fem job ned til guldet! Brug Borer, Skråborer og Graver dér, hvor lamperne lyser. Kun det brune kan graves.',
    w: 680,
    h: 360,
    seed: 46,
    total: 12,
    need: 7,
    good: 10,
    best: 12,
    rate: 30,
    // Two spares of every skill. As in 4-5, a Skråborer on the trapdoor also opens it (one skill, one job); accepted.
    skills: sk({ bash: 4, mine: 4, dig: 3 }),
    start: [{ x: 60, y: 66 }],
    exits: [{ x: 90, y: 311 }],
    lamps: [
      { x: 126, y: 70 },
      { x: 352, y: 96 },
      { x: 520, y: 160 },
      { x: 388, y: 224 },
      { x: 270, y: 284 },
      // The golden cave.
      { x: 50, y: 272, c: 1 },
      { x: 132, y: 266, c: 1 },
      { x: 192, y: 280, c: 1 },
    ],
    shapes: [
      ...shell(680, 360),
      // Rock over the middle gallery, and between the top gallery and the bottom ones.
      PW(416, 0, 680, 0, 680, 130, 416, 130),
      PW(24, 112, 320, 112, 320, 115, 416, 179, 416, 198, 354, 198, 354, 250, 24, 250),
      // Earth under the lower galleries.
      PW(324, 305, 420, 241, 420, 238, 620, 238, 620, 198, 680, 198, 680, 360, 324, 360),
      PW(24, 324, 324, 324, 324, 360, 24, 360),
      // 1-2. Top gallery: an earth wall to bore, then a slope down to the right. Floors run on into the side walls
      // (and the bottom gallery's under the earth to its right) up to the guard, so a pocket bored there can't be dug deeper.
      P(150, 0, 180, 0, 178, 100, 152, 100),
      ST(10, 100, 310, 12),
      ...chute(320, 100, 66, 30, 26, 1),
      // 3. Middle gallery: the flock lands heading right; a bedrock floor with an earth trapdoor (a 40-unit drop).
      ST(416, 186, 254, 12),
      R(480, 186, 80, 12, 0),
      // 4. Bottom gallery: the flock turns at the end wall and finds a slope down to the left.
      ST(420, 226, 250, 12),
      ...chute(420, 226, 66, 30, 198, -1),
      // 5. The golden cave, behind one last earth wall.
      P(220, 246, 248, 246, 248, 312, 220, 312),
      ST(10, 312, 314, 12),
      ...guard(680, 360),
    ],
    solution: [
      { w: 0, s: SK_BASH, x: 126 },
      { w: 0, s: SK_MINE, x: 350, y: 104 },
      { w: 0, s: SK_DIG, x: 520, y: 180 },
      { w: 0, s: SK_MINE, x: 400, y: 232 },
      { w: 0, s: SK_BASH, x: 290, y: 300 },
    ],
  },
];

/** For tools/fairness.ts: the skills each level here teaches (the stored plan must fail without them). */
export const W4B_LESSON: Record<string, number[]> = {
  '4-4': [SK_MINE],
  '4-5': [SK_BASH, SK_DIG, SK_MINE],
  '4-6': [SK_BASH, SK_DIG, SK_MINE],
};
/** For tools/fairness.ts: flags looked at and kept on purpose, by level id and plan step, with the reason. */
export const W4B_ACCEPTED: Record<string, Record<number, string>> = {};
