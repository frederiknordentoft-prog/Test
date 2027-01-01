// The last page: everything has been rubbed out. Once Viskeren has a face it is all of the land at once, and nobody has to get anywhere any more.
import type { PageDef, Profile } from '../sim/page';
import { profileAt } from '../sim/page';

/** The stair they build, a vertex for every half square, and the palm at its end: sim/finale.ts moves them, so it is level there. */
const STAIR = { x0: 60, x1: 74, top: 7 }, PALM = 6;
const stair: Profile = [...Array.from({ length: 29 }, (_, i): [number, number] => [STAIR.x0 + i / 2, 0]), [STAIR.x1, 0], [STAIR.x1 + PALM, 0], [STAIR.x1 + PALM, 0]];
/** The bark of the trunk: a wall when amber feet come, see sim/finale.ts. */
const TRUNK = 140;
/**
 * From the shore over a long dune, from whose top one sees Viskeren and sails out on the updraught; level ground where it sits; a tarn to swim, to wade or to hop over;
 * a trunk with a branch, and crags with an arch to go under. Nobody can fall, and everybody gets everywhere.
 */
const ground: Profile = [[-20, -0.3], [0, -0.2], [11, 0], [18, -0.6], [26, -3.2], [32, -5.2], [35, -5.6], [38, -5.2], [43, -2.9], [48, -0.8], [54, 0], ...stair, [100, 0], [104, 0.1], [108, 1.7], [113, 3.8], [118, 4.2], [122, 3.6], [128, -0.1], [134, -0.9],
  [TRUNK, -1.2], [TRUNK + 0.5, -1.2], [TRUNK + 1.3, -1.2], [147, -1.5], [152, -2.4], [158, -3.5], [163, -3.3], [172, -2.6], [192, -2.4]];
const on = (...xs: number[]) => xs.map((x) => ({ x, y: profileAt(ground, x) }));
export const white: PageDef = {
  id: 'white', width: 172,
  ground, ceilings: [],
  // Four stones in the tarn, the branch, and the arch.
  ledges: [{ x0: 107.4, x1: 109.6, y: 0.2 }, { x0: 111.4, x1: 113.6, y: 0.1 }, { x0: 115.6, x1: 118, y: 0.25 }, { x0: 120, x1: 122.4, y: 0.1 }, { x0: TRUNK - 0.2, x1: 147, y: -10 }, { x0: 153.5, x1: 159.5, y: -7 }],
  zones: [{ kind: 'water', rect: { x0: 104.6, y0: 0.5, x1: 127.4, y1: 4.3 }, current: 0 }, { kind: 'wind', rect: { x0: 35, y0: -17, x1: 52, y1: 0 }, fx: 0, fy: -34, gust: 5 }],
  giant: { x: 84, face: { x: 82, y: -15, w: 9, h: 11 }, notice: 52, stair: STAIR, hand: { w: PALM, up: 10.5, aside: 5.5 }, knee: 82 },
  tree: { x: TRUNK, top: -10, branch: 4 },
  spawn: on(6)[0]!, goal: on(84)[0]!, exitX: 169,
  obstacle: { rect: { x0: 58, y0: -18, x1: 92, y1: 0 }, measure: null },
  checkpoints: on(6, 22, 35, 92, 101, 131, 150, 164),
  tag: () => 'together',
};
