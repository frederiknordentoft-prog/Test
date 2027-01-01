import { profileAt, VOID, type PageDef, type Profile } from '../sim/page';

const on = (g: Profile, ...xs: number[]) => xs.map((x) => ({ x, y: profileAt(g, x) }));

/** Where the sheet is torn off: a last leap, and the hand stays behind. */
const TEAR = 131;
/**
 * A long way home, and behind you everything turns white. Down a hill and up small stairs; over a crest and the first crack; a breather; a higher hill,
 * a wider crack and a log across the path; a breather; the steepest climb, and downhill all the way to the tear. Nothing on it is too much for what is left of anybody.
 */
const handGround: Profile = [[-20, -0.5], [0, -0.2], [12, 0], [18, 0.2], [26, 1.4], [33, 0.7], [33, 1.1], [39, 0.9], [39, 0.65], [41, 0.6], [41, 0.35], [43, 0.3], [43, 0.05], [51, -1.7], [54, -1.8], [54, VOID], [55.1, VOID], [55.1, -1.5],
  [60, -1], [66, -1.1], [75, -3.7], [78, -3.8], [84, -2.4], [84, -1.9], [91, -2.7], [91, VOID], [92.1, VOID], [92.1, -2.4], [97, -2], [97, -2.28], [98.5, -2.3], [98.5, -2], [104, -2.1], [109, -2.2], [116, -5], [119, -5.3], [TEAR, -2.5], [TEAR, VOID], [TEAR + 1.1, VOID], [TEAR + 1.1, -2.1], [140, -2.3], [150, -2.8], [170, -3.8]];
export const hand: PageDef = {
  id: 'hand', width: 152,
  ground: handGround, ceilings: [], ledges: [], zones: [],
  chase: { from: 2, to: TEAR - 0.6, grasps: 58, pace: 0.94, least: 2, rest: 3 },
  spawn: on(handGround, 8)[0]!, goal: on(handGround, 139)[0]!, exitX: 149,
  obstacle: { rect: { x0: 16, y0: -9, x1: TEAR + 2, y1: 3 }, measure: null },
  checkpoints: on(handGround, 8, 30, 60, 80, 106, 135),
  tag: (t) => (t.lost < 2 ? 'over' : t.lost < 4 ? 'light' : 'through'),
};
