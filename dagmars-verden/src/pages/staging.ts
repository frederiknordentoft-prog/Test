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
  // First guesses for the night.
  dark: { shots: shots([6, 32, 0.15], [16, 36, 0.3], [30, 36, 0.32], [46, 34, 0.15]), haunts: haunts([12.5, 24, -3], [56, 64, -6]) },
  deep: { shots: shots([6, 32, 0.15], [18, 36, 0.4], [30, 34, 0.3], [44, 34, 0.25], [58, 34, 0.15]), haunts: haunts([9.5, 20, 2], [65, 72, -6]) },
  thread: { shots: shots([6, 32, 0.15], [16, 38, 0.3], [30, 38, 0.32], [46, 34, 0.15]), haunts: haunts([11.5, 24, -2], [58, 66, -8]) },
  hand: { shots: shots([8, 36, 0.2], [60, 38, 0.24], [108, 34, 0.15]), haunts: haunts([114, 122, -6]) },
};

/** The picture from x, written into `out`. */
export function shotAt(all: readonly Shot[], x: Tern, out: Shot): Shot {
  let i = 1;
  while (i < all.length - 1 && all[i]!.x < x) i++;
  const a = all[i - 1]!, b = all[i]!, u = Math.min(1, Math.max(0, (x - a.x) / (b.x - a.x))), k = u * u * (3 - 2 * u);
  out.x = x; out.view = a.view + (b.view - a.view) * k; out.foot = a.foot + (b.foot - a.foot) * k; out.ahead = a.ahead + (b.ahead - a.ahead) * k;
  return out;
}
