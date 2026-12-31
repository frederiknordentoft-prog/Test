import { profileAt, VOID, type PageDef, type Profile } from '../sim/page';
import type { PageId } from '../core/types';

// Every number here is checked by tests/solutions.test.ts: change one, run it, look at the matrix.

const on = (g: Profile, ...xs: number[]) => xs.map((x) => ({ x, y: profileAt(g, x) }));

/** A low edge with a slanted face. Everything passes, from a dot to a giant. */
const shoreGround: Profile = [[-20, -1.2], [-6, -0.5], [0, 0], [9, 0.2], [17, 0], [22, 0], [22.7, -0.5], [30, -0.6], [38, -0.3], [48, -0.8], [60, -1.4], [80, -2]];
const shore: PageDef = {
  id: 'shore', width: 60,
  ground: shoreGround, ceilings: [], ledges: [], zones: [],
  spawn: on(shoreGround, 6)[0]!, goal: on(shoreGround, 41)[0]!, exitX: 57,
  obstacle: { rect: { x0: 20, y0: -2, x1: 26, y1: 0 }, measure: null },
  checkpoints: on(shoreGround, 6), tag: () => 'over',
};

/** Seven squares of nothing. The dune before it is the run-up; the narrow shelf after it punishes the tall. */
const chasmGround: Profile = [[-20, -4], [0, -3.3], [7, -3], [14, -1.7], [20, -0.3], [23, 0], [26, 0], [26, VOID], [33, VOID], [33, 0], [40, 0.1], [47, -0.4], [64, -1], [84, -1.5]];
const chasm: PageDef = {
  id: 'chasm', width: 64,
  ground: chasmGround, ceilings: [], ledges: [], zones: [{ kind: 'topple', rect: { x0: 33, y0: -14, x1: 40, y1: 1 } }],
  spawn: on(chasmGround, 6)[0]!, goal: on(chasmGround, 48)[0]!, exitX: 61,
  obstacle: { rect: { x0: 25, y0: -3, x1: 34, y1: 3 }, measure: { x0: 26, y0: 0, x1: 33, y1: 0, terns: 7 } },
  checkpoints: on(chasmGround, 6, 21, 43),
  tag: (t) => (t.bridged ? 'through' : t.usedWings ? 'light' : 'over'),
};

/** Three squares high, and at the far end an edge of 2.6: low enough to get in, able enough to get out. */
const creviceGround: Profile = [[-20, -0.5], [0, 0], [20, 0], [30, 0.3], [40, 0.1], [48, 0], [48, -2.6], [60, -2.9], [74, -3.4], [94, -4]];
const crevice: PageDef = {
  id: 'crevice', width: 74,
  ground: creviceGround, ledges: [], zones: [],
  ceilings: [[[21, -18], [21.6, -5], [22.4, -3.05], [30, -2.8], [38, -3.05], [38.8, -5], [39.6, -18]]],
  spawn: on(creviceGround, 6)[0]!, goal: on(creviceGround, 57)[0]!, exitX: 71,
  obstacle: { rect: { x0: 20, y0: -4, x1: 28, y1: 0.5 }, measure: { x0: 22.4, y0: 0.05, x1: 22.4, y1: -3, terns: 3 } },
  checkpoints: on(creviceGround, 6, 17, 52),
  tag: (t) => (t.usedWings ? 'light' : t.maxHeightOver > 3.2 ? 'over' : 'through'),
};

/** Fourteen squares up. The updraft carries wide wings, the shelf gives them rest, the gale over the top takes what is too light. The upper wall lets a snake over only when it is nearly as long as the paper. */
const galeGround: Profile = [[-20, 0.3], [0, 0], [20, 0], [24, -0.6], [28.8, -9], [32.4, -9.1], [32.4, -13.6], [36, -14.1], [44, -14.4], [64, -15], [84, -15.4]];
const gale: PageDef = {
  id: 'gale', width: 64,
  ground: galeGround, ceilings: [], ledges: [],
  zones: [
    { kind: 'wind', rect: { x0: 18, y0: -17, x1: 35.5, y1: 1 }, fx: -3, fy: -38, gust: 4.2 },
    { kind: 'wind', rect: { x0: 16, y0: -40, x1: 42, y1: -17 }, fx: -14, fy: 0 },
  ],
  spawn: on(galeGround, 6)[0]!, goal: on(galeGround, 46)[0]!, exitX: 61,
  obstacle: { rect: { x0: 22, y0: -15, x1: 36, y1: 0 }, measure: { x0: 22.5, y0: 0, x1: 22.5, y1: -14, terns: 14 } },
  checkpoints: on(galeGround, 6, 18, 40),
  tag: (t) => (t.usedWings ? 'over' : t.jumped ? 'light' : 'under'),
};

// ---- The deep forest: here it is what you are made of that counts. ----

/** Twenty squares of black water. What floats must paddle against the current, what sinks must weigh enough to stand in it. */
const pondGround: Profile = [[-20, -0.8], [0, -0.3], [12, 0.1], [22, 0.2], [30, 5.4], [35, 5.6], [43, 0.2], [52, -0.3], [66, -0.8], [86, -1.6]];
const pond: PageDef = {
  id: 'pond', width: 66,
  ground: pondGround, ceilings: [], ledges: [], zones: [{ kind: 'water', rect: { x0: 22.6, y0: 0.6, x1: 42.6, y1: 6 }, current: -2.2 }],
  spawn: on(pondGround, 6)[0]!, goal: on(pondGround, 51)[0]!, exitX: 63,
  obstacle: { rect: { x0: 22, y0: -2, x1: 43, y1: 6 }, measure: { x0: 22.6, y0: 0.6, x1: 42.6, y1: 0.6, terns: 20 } },
  checkpoints: on(pondGround, 6, 18, 46),
  tag: (t) => (!t.swam ? 'light' : t.waded ? (t.mass > 50 ? 'heavy' : 'under') : 'over'),
};

/** A fallen trunk on a stone, its root end full of earth. Forty-two on the near end, two ordinary creatures, lifts it to the ledge. */
const LEVER = { near: 22, pivot: 27, far: 41, y: 0, drop: 2.2, load: 42, hold: 1.2 };
const leverGround: Profile = [[-20, -0.6], [0, -0.2], [14, 0], [22, 0], [22, 0], [27, 0], [41, 0.4], [41, -6], [52, -6.3], [66, -6.8], [86, -7.4]];
const lever: PageDef = {
  id: 'lever', width: 66,
  ground: leverGround, ceilings: [], ledges: [], zones: [], lever: LEVER,
  spawn: on(leverGround, 6)[0]!, goal: on(leverGround, 51)[0]!, exitX: 63,
  obstacle: { rect: { x0: 21, y0: -7, x1: 42, y1: 2.5 }, measure: null },
  checkpoints: on(leverGround, 6, 17, 46),
  tag: (t) => (t.usedWings ? 'light' : t.helped ? 'together' : t.climbed ? 'over' : 'heavy'),
};

/** Eighteen squares of smooth wood. Resin runs down it; three branches are the only rest. */
const trunkGround: Profile = [[-20, 0.4], [0, 0.1], [14, 0], [30, 0], [30.9, -18], [38, -18.2], [50, -18.6], [64, -19], [84, -19.6]];
const trunk: PageDef = {
  id: 'trunk', width: 64,
  ground: trunkGround, ceilings: [], ledges: [{ x0: 25.4, x1: 30, y: -4.6 }, { x0: 19.6, x1: 24.2, y: -9 }, { x0: 25.4, x1: 30.3, y: -13.4 }],
  zones: [{ kind: 'resin', rect: { x0: 29.9, y0: -18, x1: 31, y1: 0 }, slide: 1.6 }],
  spawn: on(trunkGround, 6)[0]!, goal: on(trunkGround, 44)[0]!, exitX: 61,
  obstacle: { rect: { x0: 24, y0: -18.5, x1: 32, y1: 0 }, measure: { x0: 29.2, y0: 0, x1: 29.2, y1: -18, terns: 18 } },
  checkpoints: on(trunkGround, 6, 20, 38),
  tag: (t) => (t.usedWings ? 'light' : t.crawled ? 'under' : 'over'),
};

/** Something enormous sleeps across the path, its head towards you. From the bluff one can sail over it; else on soft feet, and not too light for its breath. */
const sleeperGround: Profile = [[-20, -7], [0, -6.2], [9, -5.6], [16.5, 0], [20, 0.1], [23, -1.4], [28, -4], [35, -5.4], [42, -4.8], [48, -2.4], [51.5, 0], [60, -0.2], [74, -0.8], [94, -1.4]];
const sleeper: PageDef = {
  id: 'sleeper', width: 74,
  ground: sleeperGround, ceilings: [], ledges: [], zones: [],
  sleeper: { body: { x0: 20, y0: -5.6, x1: 51.5, y1: 0.4 }, nose: { x: 20.6, y: -0.7 }, reach: 9, breath: 6.4 },
  spawn: on(sleeperGround, 4)[0]!, goal: on(sleeperGround, 58)[0]!, exitX: 71,
  obstacle: { rect: { x0: 19, y0: -8, x1: 52, y1: 0.5 }, measure: null },
  checkpoints: on(sleeperGround, 4, 9, 55),
  tag: (t) => (t.usedWings ? 'over' : t.mass < 8 ? 'light' : 'under'),
};
export const PAGES: Record<PageId, PageDef> = { shore, chasm, crevice, gale, pond, lever, trunk, sleeper };
