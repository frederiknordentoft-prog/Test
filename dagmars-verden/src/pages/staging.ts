// How each page is seen, and where on it one can live. Nothing here touches the rules.
import type { PageId, Tern } from '../core/types';

/** The picture from a place on the page: terns across, the share of it that lies under the feet, and how far ahead of the feet its middle is. Blends into the next one. */
export type Shot = { x: Tern; view: Tern; foot: number; ahead: Tern };
/** A place to live, and what there is to look at from it. */
export type Haunt = { x: Tern; sees: { x: Tern; y: Tern } };
/** shots: x ascending. haunts: the best first, far from each other, from the well and from where the player comes in. */
export type Staging = {
  /** The picture while the colour runs out, where something else than the way on must be seen whole. */
  vista?: Pick<Shot, 'x' | 'foot'>;
  shots: readonly Shot[]; haunts: readonly Haunt[];
  /** Where rock stands in the sky: from x0 to x1 Viskeren has a clear place here, tern from the middle of the picture, and out of sight there. */
  skies?: readonly { x0: Tern; x1: Tern; clear: Tern; hidden: Tern }[];
};

const shots = (...s: [x: number, view: number, foot: number, ahead?: number][]): Shot[] => s.map(([x, view, foot, ahead = 4.5]) => ({ x, view, foot, ahead }));
const haunts = (...h: [x: number, seesX: number, seesY: number][]): Haunt[] => h.map(([x, a, b]) => ({ x, sees: { x: a, y: b } }));

export const STAGING: Record<PageId, Staging> = {
  // Low sun, much sky; it opens towards the well.
  shore: {
    shots: shots([6, 30, 0.17], [22, 32, 0.15], [32, 30, 0.17], [44, 34, 0.14]),
    haunts: haunts([16.5, 11, -9], [30, 34.5, -0.5], [50.5, 62, -5], [16.5, 11, -9]),
  },
  // Out and down at the edge, so that one sees how deep it is.
  chasm: {
    shots: shots([8, 32, 0.15], [20, 38, 0.3], [35, 38, 0.3], [46, 34, 0.14]),
    haunts: haunts([43.5, 34, 3], [57, 66, -6], [13.5, 24, -10]),
  },
  // In close under the rock, and out again into the light.
  crevice: {
    shots: shots([7, 32, 0.15], [17, 30, 0.16], [24, 24, 0.2], [36, 24, 0.2], [44, 30, 0.16], [56, 35, 0.14]),
    haunts: haunts([43.5, 34, -1], [66, 74, -9], [11.5, 22, -8]),
    skies: [{ x0: 11, x1: 22, clear: -2.8, hidden: 6 }, { x0: 48, x1: 99, clear: -5.4, hidden: 2 }],
  },
  // From the first step one sees the top; from the top, everything.
  gale: {
    shots: shots([6, 36, 0.12], [22, 34, 0.14], [34, 36, 0.24], [46, 40, 0.18]),
    haunts: haunts([41, 30, -8], [55, 66, -18], [12, 26, -14]),
    skies: [{ x0: 34, x1: 99, clear: 0.7, hidden: 9 }],
  },
  // Low over the water, so that one sees how far it is and what stands on the bottom.
  pond: { shots: shots([6, 32, 0.15], [18, 36, 0.26], [32, 38, 0.34], [46, 34, 0.2]), haunts: haunts([13.5, 26, 1], [59, 66, -5]) },
  lever: { shots: shots([6, 32, 0.15], [16, 38, 0.2], [30, 38, 0.24], [46, 34, 0.15]), haunts: haunts([12.5, 27, -1], [59, 66, -10], [18, 27, -1], [45.5, 40, -9]), skies: [{ x0: -9, x1: 14, clear: 6, hidden: -1.5 }, { x0: 42, x1: 99, clear: 5, hidden: -5 }] },
  // Back and up: the first branch, then the next.
  trunk: { shots: shots([6, 34, 0.12], [18, 36, 0.13], [30, 36, 0.24], [42, 36, 0.16]), haunts: haunts([12, 28, -9], [53, 60, -26], [18.5, 28, -14]), skies: [{ x0: 32, x1: 99, clear: 10, hidden: -11 }] },
  // As far back as it goes, and low: one must see that it is all one animal.
  sleeper: { shots: shots([4, 41, 0.36, 13], [10, 41, 0.36, 10], [17, 41, 0.28, 8], [34, 41, 0.4], [50, 38, 0.3], [58, 34, 0.15]), vista: { x: 38, foot: 0.2 }, haunts: haunts([7.4, 24, -2], [66, 72, -8]) },
  // Low and wide: as much nothing as the picture can hold, and always the next stones ahead.
  dark: { shots: shots([6, 33, 0.16], [15, 38, 0.32, 6.5], [32, 38, 0.34, 6], [46, 35, 0.16]), haunts: haunts([11.6, 24, -3], [56.5, 64, -6]) },
  // From the bank one sees how far down it goes and that there is a light at the bottom; down there the way under the rock, and then up.
  deep: { shots: shots([6, 34, 0.24], [13, 41, 0.4, 9], [20, 40, 0.34, 7.5], [29, 36, 0.24, 5.5], [43, 36, 0.22, 5], [54, 36, 0.24], [65, 35, 0.16]), haunts: haunts([9.4, 20, 4], [71, 77, -6]) },
  // Everything hangs in the upper half: below it there is only night.
  thread: { shots: shots([6, 33, 0.16], [15, 40, 0.36, 7.5], [29, 40, 0.38, 6], [44, 38, 0.28], [52, 35, 0.16]), haunts: haunts([10.6, 24, -2], [58.5, 66, -8]) },
  // Whoever runs is in the middle: as much room for what comes as for the way home.
  hand: { shots: shots([8, 36, 0.17, 5], [16, 40, 0.19, 0], [124, 40, 0.19, 0], [135, 38, 0.18, 5], [142, 35, 0.15]), haunts: haunts([4.4, 0, -4], [146.5, 152, -6]) },
  white: { shots: shots([6, 34, 0.16], [40, 38, 0.18], [56, 41, 0.16, 9], [74, 41, 0.3, 6], [96, 38, 0.18], [130, 36, 0.18], [166, 34, 0.16]), haunts: haunts([30, 40, -4], [140, 150, -6]) },
};

/** The picture from x, written into `out`. */
export function shotAt(all: readonly Shot[], x: Tern, out: Shot): Shot {
  let i = 1;
  while (i < all.length - 1 && all[i]!.x < x) i++;
  const a = all[i - 1]!, b = all[i]!, u = Math.min(1, Math.max(0, (x - a.x) / (b.x - a.x))), k = u * u * (3 - 2 * u);
  out.x = x; out.view = a.view + (b.view - a.view) * k; out.foot = a.foot + (b.foot - a.foot) * k; out.ahead = a.ahead + (b.ahead - a.ahead) * k;
  return out;
}
