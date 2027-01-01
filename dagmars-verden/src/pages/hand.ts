import { profileAt, VOID, type PageDef, type Profile } from '../sim/page';

const on = (g: Profile, ...xs: number[]) => xs.map((x) => ({ x, y: profileAt(g, x) }));

/** A long way home, and behind you everything turns white. Nothing on it is too much for what is left of anybody. */
const handGround: Profile = [[-20, -0.5], [0, -0.2], [14, 0], [22, -0.8], [28, -0.5], [28, 0], [36, 0.3], [44, -1.4], [50, -1.6], [51.6, VOID], [53, VOID], [53, -1.4], [62, -0.8], [70, -2.4], [78, -2.2], [78, -1.7], [88, -1.2], [96, -2.6], [104, -2.8], [120, -3.2], [140, -3.6]];
export const hand: PageDef = {
  id: 'hand', width: 122,
  ground: handGround, ceilings: [], ledges: [], zones: [],
  chase: { from: 2, to: 100, pace: 0.94, least: 2, rest: 3 },
  spawn: on(handGround, 8)[0]!, goal: on(handGround, 108)[0]!, exitX: 119,
  obstacle: { rect: { x0: 16, y0: -8, x1: 102, y1: 3 }, measure: null },
  checkpoints: on(handGround, 8, 34, 60, 84, 105),
  tag: (t) => (t.lost === 0 ? 'over' : t.lost < 3 ? 'light' : 'through'),
};
