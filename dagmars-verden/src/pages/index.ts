import type { PageDef } from '../sim/page';
import { VOID } from '../sim/page';
import type { PageId } from '../core/types';

// First-pass geometry. The simulation tests own these numbers; the art follows them.
const shore: PageDef = {
  id: 'shore', width: 60,
  ground: [[-20, -1.2], [-6, -0.5], [0, 0], [9, 0.2], [17, 0], [22, 0], [22.7, -0.5], [30, -0.6], [38, -0.3], [48, -0.8], [60, -1.4], [80, -2]],
  ceilings: [], ledges: [], zones: [],
  spawn: { x: 6, y: 0 }, goal: { x: 41, y: -0.4 }, exitX: 57,
  obstacle: { rect: { x0: 20, y0: -2, x1: 26, y1: 0 }, measure: null },
  checkpoints: [{ x: 6, y: 0 }], tag: () => 'over',
};
const chasm: PageDef = {
  id: 'chasm', width: 64,
  ground: [[-20, -1], [0, 0], [16, 0.1], [26, 0], [26, VOID], [33, VOID], [33, 0], [39, 0.1], [46, -0.4], [64, -1], [84, -1.5]],
  ceilings: [], ledges: [], zones: [{ kind: 'topple', rect: { x0: 33, y0: -14, x1: 39, y1: 1 } }],
  spawn: { x: 6, y: 0 }, goal: { x: 47, y: -0.4 }, exitX: 61,
  obstacle: { rect: { x0: 25, y0: -3, x1: 34, y1: 3 }, measure: { x0: 26, y0: 0, x1: 33, y1: 0, terns: 7 } },
  checkpoints: [{ x: 6, y: 0 }, { x: 22, y: 0 }, { x: 42, y: 0 }],
  tag: (t) => (t.bridged ? 'through' : t.usedWings ? 'light' : 'over'),
};
const crevice: PageDef = {
  id: 'crevice', width: 70,
  ground: [[-20, -0.5], [0, 0], [20, 0], [44, 0.1], [44, -2.6], [56, -2.8], [70, -3.2], [90, -4]],
  ceilings: [[[21, -9], [22, -3], [30, -3.1], [38, -3], [39, -9]]], ledges: [], zones: [],
  spawn: { x: 6, y: 0 }, goal: { x: 53, y: -2.7 }, exitX: 67,
  obstacle: { rect: { x0: 20, y0: -4, x1: 28, y1: 0.5 }, measure: { x0: 22, y0: 0, x1: 22, y1: -3, terns: 3 } },
  checkpoints: [{ x: 6, y: 0 }, { x: 18, y: 0 }, { x: 41, y: 0 }],
  tag: (t) => (t.usedWings ? 'light' : t.maxHeightOver > 1 ? 'over' : 'through'),
};
const gale: PageDef = {
  id: 'gale', width: 64,
  ground: [[-20, 0], [0, 0], [20, 0], [26, -0.5], [38, -14], [48, -14.2], [64, -14.8], [84, -15]],
  ceilings: [], ledges: [], zones: [{ kind: 'wind', rect: { x0: 16, y0: -26, x1: 38, y1: 2 }, fx: -4, fy: -34 }],
  spawn: { x: 6, y: 0 }, goal: { x: 46, y: -14.1 }, exitX: 61,
  obstacle: { rect: { x0: 24, y0: -15, x1: 38, y1: 0 }, measure: { x0: 39, y0: 0, x1: 39, y1: -14, terns: 14 } },
  checkpoints: [{ x: 6, y: 0 }, { x: 18, y: 0 }],
  tag: (t) => (t.usedWings ? 'over' : t.mass < 8 ? 'light' : 'under'),
};
export const PAGES: Record<PageId, PageDef> = { shore, chasm, crevice, gale };
