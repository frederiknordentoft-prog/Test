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
  checkpoints: on(creviceGround, 6, 17),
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
  checkpoints: on(galeGround, 6, 18),
  tag: (t) => (t.usedWings ? 'over' : t.jumped ? 'light' : 'under'),
};
export const PAGES: Record<PageId, PageDef> = { shore, chasm, crevice, gale };
