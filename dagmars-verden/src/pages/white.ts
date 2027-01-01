// The last page: everything has been rubbed out. Once Viskeren has a face it is all of the land at once, and nobody has to get anywhere any more.
import type { PageDef, Profile } from '../sim/page';
import { profileAt } from '../sim/page';

/** Shore, dunes and a hill to the left of Viskeren; a tarn, wood and crags to the right. Nobody can fall, and everybody gets everywhere. */
const ground: Profile = [[-20, -0.2], [0, -0.2], [20, -0.5], [34, -1.6], [44, -1.2], [56, -0.1], [100, 0], [106, 0.9], [118, 1.6], [122, 1.5], [132, -0.1], [146, -1.2], [160, -0.7], [172, -0.5], [192, -0.5]];
const on = (...xs: number[]) => xs.map((x) => ({ x, y: profileAt(ground, x) }));
export const white: PageDef = {
  id: 'white', width: 172,
  ground, ceilings: [], ledges: [], zones: [{ kind: 'water', rect: { x0: 105, y0: 0.5, x1: 129, y1: 1.7 }, current: 0 }],
  giant: { x: 84, face: { x: 82, y: -15, w: 9, h: 11 }, notice: 52, stair: { x0: 60, x1: 74, top: 7 }, hand: { w: 6, up: 13 } },
  spawn: on(6)[0]!, goal: on(84)[0]!, exitX: 169,
  obstacle: { rect: { x0: 58, y0: -18, x1: 92, y1: 0 }, measure: null },
  checkpoints: on(6, 30, 54, 98, 140),
  tag: () => 'together',
};
