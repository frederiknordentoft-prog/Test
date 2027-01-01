import { hex } from '../core/palette';
import type { Rng } from '../core/rng';
import { LayerBuilder, Mat, mix3, wash, type Paint, type Shade } from './builder';
import type { Pt } from './geom';
import type { LayerDef } from './scene';

const SOFT: Shade = { dx: 0.12, dy: -0.1, soft: 0.55, alpha: 0.3 };
type Bank = {
  x0: number; x1: number; seed: Rng;
  /** Light and dark of the ground, of the stones on it, and of the drifted wood, if any lies there. */
  earth: [string, string]; stone: [string, string]; wood?: [string, string];
  /** Camera height above which it sinks out of the picture. */
  sill: number;
  /** What grows there. s: about 1. */
  plant: (l: LayerBuilder, x: number, y: number, s: number) => void;
};
/**
 * The bank under the eye: big, dark, a little out of focus, and quicker than everything else. It frames the corners of the picture.
 * Heights are measured from the lower edge of the picture; the shader lowers its middle.
 */
export function bank(o: Bank): LayerDef {
  const l = new LayerBuilder(0.3, false), r = o.seed, top = (x: number) => -1.75 - 0.42 * Math.sin(x * 0.31 + 1) - 0.26 * Math.sin(x * 0.83) - 0.1 * Math.sin(x * 2.3);
  const boulder = (x: number, w: number, h: number) => {
    const y = top(x) + 0.35, j = () => 0.86 + 0.28 * r(), [hi, lo] = [hex(o.stone[0]), hex(o.stone[1])], face = (r() - 0.6) * 0.5;
    const paint: Paint = (px, py) => mix3(hi, lo, Math.min(1, Math.max(0, (py - y + h) / (h * 1.25) + (px - x) / w * 0.22)));
    const crest: Pt = [x + w * face, y - h * 0.95 * j(), 1], lee: Pt[] = [[x + w * 0.5, y - h * 0.84 * j(), 1], [x + w * 0.86 * j(), y - h * 0.38], [x + w, y + 0.8, 1]];
    l.sheet([[x - w, y + 0.8, 1], [x - w * j(), y - h * 0.30], [x - w * 0.6, y - h * 0.76 * j(), 1], crest, ...lee], { paint, shade: SOFT, step: 0.14, depth: 0.55, fill: 0.35 });
    // The side that is turned away, from the crest down.
    l.sheet([crest, ...lee, [x + w * (face + 0.3), y + 0.8, 1], [x + w * (face + 0.16), y - h * 0.35, 1]], { paint: o.stone[1], shade: null, step: 0.14, depth: 0.24, line: 0 });
  };
  // Stones and plants in a loose order that never repeats within one picture.
  for (let x = o.x0; x < o.x1;) {
    const k = r();
    if (k < 0.42) { boulder(x, 0.9 + r() * 1.1, 0.7 + r() * 0.9); if (r() < 0.6) boulder(x + 1.4 + r(), 0.45 + r() * 0.4, 0.4 + r() * 0.3); x += 3 + r() * 3; }
    else if (k < 0.85) { o.plant(l, x, top(x) + 0.3, 0.8 + 0.5 * r()); x += 1.6 + r() * 3; }
    else if (o.wood) {
      // A trunk the sea has had for years: split at one end, a broken branch at the other.
      const y = top(x) + 0.05, len = 5 + r() * 2.5, at = (u: number, v: number): Pt => [x + u * len, y - u * 0.9 - 0.25 * Math.sin(u * 3) + v, 1];
      l.sheet([at(0, 0.3), at(-0.02, -0.05), at(0.05, -0.02), at(0.03, -0.24), at(0.22, -0.34), at(0.46, -0.3), at(0.6, -0.32), at(0.71, -0.98), at(0.735, -0.9), at(0.7, -0.3), at(0.88, -0.2), at(1.0, -0.26), at(0.93, -0.08), at(1.02, 0.0), at(0.7, 0.14), at(0.35, 0.26)], { paint: wash(o.wood[0], o.wood[1], y - 1.3, y + 0.3), shade: SOFT, step: 0.12, fill: 0.3, depth: 0.55 });
      for (const v of [-0.14, 0.02]) l.strip([at(0.08, v), at(0.35, v - 0.03), at(0.62, v)], (t) => 0.03 * Math.sin(Math.PI * (0.05 + 0.9 * t)), { paint: o.wood[1], mat: Mat.sheet, line: 0, shade: null, step: 0.3 });
      x += len + 3;
    } else x += 3;
  }
  const line: Pt[] = [];
  for (let x = o.x0 - 4; x <= o.x1 + 4; x += 0.8) line.push([x, top(x) + (r() - 0.5) * 0.12]);
  const a = line[0]!, z = line[line.length - 1]!;
  l.sheet([[a[0], 7, 1], [a[0], a[1], 1], ...line.slice(1, -1), [z[0], z[1], 1], [z[0], 7, 1]], { paint: wash(o.earth[0], o.earth[1], -2.2, 0.6), shade: SOFT, step: 0.3, depth: 1.1 });
  return { paper: l, par: 1.35, thick: 0.08, soft: 4, sill: o.sill, tone: [0.27, 0.52] };
}
