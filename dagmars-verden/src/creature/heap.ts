// A stair of bodies: who lies where in the heap under it, and how small they have to make themselves. Pure numbers, in the order they come.
import { clamp, lerp, smooth } from '../core/math';
import type { Rng } from '../core/rng';
import type { Tern } from '../core/types';

/** x and height of what it lies on, both from the foot of the heap: the end of the stair is x 0, and its foot has a negative x. size: times as big as drawn. row 0 behind everybody, 1 in the heap, 2 in front of whoever walks over it. */
export type Spot = { x: Tern; up: Tern; size: number; row: 0 | 1 | 2 };
const CELL = 0.25;
/** So much of a body lies over the line: a head, two ears. Where they are few, more: they are not to make themselves small. */
const OVER = 0.3, FEW_OVER = 0.62;

/** sizes: width and height of each, lying down, as drawn. high: how high the stair gets, steep: terns up for one along. */
export function heap(sizes: readonly { w: Tern; h: Tern }[], high: Tern, r: Rng, steep = 0.5): Spot[] {
  const foot = -high / steep, line = (x: Tern) => clamp(x > 0.6 ? high - 2 * (x - 0.6) : (x - foot) * steep, 0, high), n = Math.ceil((4 - foot) / CELL), from = foot - 2, pile = new Float32Array(n);
  const few = 1 - smooth(3, 14, sizes.length), over = lerp(OVER, FEW_OVER, few);
  // The same chances for every try, so that only the size decides.
  const chance = sizes.map(() => r()), at = (x: Tern) => clamp(Math.round((x - from) / CELL), 0, n - 1);
  /** Big and small come closer to each other than they were drawn, but the biggest stays the biggest. */
  const small = (q: { w: Tern; h: Tern }, all: number) => clamp(all * (4.2 / Math.sqrt(q.w * q.h)) ** 0.6, 0.12, 0.95);
  const build = (all: number): { spots: (Spot | null)[]; out: number } => {
    pile.fill(0);
    let out = 0;
    const spots = sizes.map((q, i): Spot | null => {
      const size = small(q, all), w = size * q.w, h = size * q.h;
      let best = Infinity, x = 0, up = 0;
      for (let c = foot + 0.3 * w; c <= 1.2 - 0.3 * w; c += CELL) {
        // It sinks a little into those under it.
        const a = at(c - 0.3 * w), b = at(c + 0.3 * w);
        let y = 0;
        for (let k = a; k <= b; k++) y += pile[k]!;
        y = Math.max(0, (y / (b - a + 1)) * 0.94 - 0.04);
        if (y + (1 - over) * h > line(c - 0.12 * w) + 0.1) continue;
        const cost = y + 0.16 * Math.abs(c) + 0.5 * chance[(i + Math.abs(Math.round(c * 2))) % chance.length]!;
        if (cost < best) { best = cost; x = c; up = y; }
      }
      if (best === Infinity) { out++; return null; }
      for (let k = at(x - 0.36 * w); k <= at(x + 0.36 * w); k++) pile[k] = Math.max(pile[k]!, up + lerp(0.52, 0.24, few) * h);
      return { x, up, size, row: 1 };
    });
    return { spots, out };
  };
  // As big as they can be, with a few left over for the holes.
  let all = 1.1, { spots, out } = build(all);
  while (out > (0.13 + 0.005 * sizes.length) * sizes.length && all > 0.15) ({ spots, out } = build((all *= 0.95)));
  // Those look out from behind, where the heap does not reach the line yet.
  return spots.map((s, i): Spot => {
    const q = sizes[i]!, size = s?.size ?? small(q, all), w = size * q.w, h = size * q.h;
    // The hand lies in front of the heap. Three friends would be gone behind it.
    if (s) return { ...s, row: few > 0.5 || (s.up + h < line(s.x - 0.5 * w) + 0.05 && chance[i]! < 0.6) ? 2 : 1 };
    let x = foot / 2, gap = -Infinity;
    for (let c = foot + 1; c < 0; c += CELL) { const g = line(c) - pile[at(c)]! + 0.4 * chance[(i + Math.round(-c * 3)) % chance.length]!; if (g > gap) { gap = g; x = c; } }
    for (let k = at(x - 0.4 * w); k <= at(x + 0.4 * w); k++) pile[k] = Math.max(pile[k]!, line(x) + 0.3);
    return { x, up: Math.max(0, line(x) - lerp(0.72, 0.5, chance[i]!) * h), size, row: 0 };
  });
}
