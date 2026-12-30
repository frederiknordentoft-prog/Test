import { hex } from '../core/palette';
import { rng } from '../core/rng';
import { LayerBuilder, Mat, mix3, wash, type Bend, type Paint, type Shade } from './builder';
import type { Pt } from './geom';
import { STONES, type Greys } from './rock';
import type { LayerDef } from './scene';
import { POOL } from './shader';

/** The one thing on every page that is worth going to. The colour is used nowhere else, and is gone when it has run out. */
const ACCENT = '#E4572E';
const CONTACT: Shade = { dx: 0.05, dy: 0.05, soft: 0.16, alpha: 0.42 };
/** The paint reaches this far above the middle of the pool in front of whoever stands in it. */
const WADE = 0.11;

/**
 * The colour well, sunk into the ground: the path rises a little to its rim and dips into it. What is behind goes into `l`;
 * what comes back is the near half, drawn over feet and bellies. earth: light and dark of the ground here.
 */
export function well(l: LayerBuilder, gx: number, ground: (x: number) => number, earth: [string, string], greys: Greys = STONES): LayerDef {
  const r = rng(61), near = new LayerBuilder(0.5, false), { rx, ry } = POOL, gy = ground(gx) - 0.03;
  const bend: Bend = { x: gx, y: gy, height: 99, flex: 0, wilt: 0 };
  const oval = (a0: number, a1: number, k = 1, dy = 0): Pt[] => Array.from({ length: 29 }, (_, i): Pt => { const a = a0 + (i / 28) * (a1 - a0); return [gx + Math.cos(a) * rx * k, gy + dy + Math.sin(a) * ry * k]; });
  /** Height of the rim above the path: up from outside, steep down to the water. u: 1 at the edge of the pool. */
  const swell = (u: number) => { const v = Math.abs(u); return v < 1 ? 0 : 0.27 * Math.min(1, (v - 1) / 0.13) * Math.max(0, 1 - ((v - 1.13) / 0.62) ** 2 * (v > 1.13 ? 1 : 0)); };
  const [hi, lo] = [hex(earth[0]), hex(earth[1])], warm = hex('#F0A982');
  const soil = (y0: number, y1: number): Paint => (x, y) => mix3(mix3(hi, lo, Math.min(1, Math.max(0, (y - y0) / (y1 - y0)))), warm, 0.16 * Math.max(0, 1 - Math.abs(Math.hypot((x - gx) / rx, (y - gy) / (ry * 2)) - 1) * 2.4));
  /** Half in the earth: what is below `sunk` will be covered by the sand in front of it. */
  const stone = (p: LayerBuilder, cx: number, cy: number, w: number, h: number, tilt: number) => {
    const j = () => 0.86 + r() * 0.28, [a, b] = greys[Math.floor(r() * greys.length)]!, c = Math.cos(tilt), s = Math.sin(tilt), at = (u: number, v: number): Pt => [cx + (u * w * c - v * h * s), cy + (u * w * s + v * h * c)];
    p.sheet([at(-j(), 0.3), at(-0.8 * j(), -0.55 * j()), at(-0.2, -j()), at(0.55 * j(), -0.88 * j()), at(j(), -0.1), at(0.85 * j(), 0.7), at(-0.55, 0.85)], { paint: wash(a, b, cy - h, cy + h * 0.7), step: 0.06, depth: 0.24, shade: CONTACT, line: 0.45 });
  };
  l.glow(gx, gy - 0.3, 4.6, 1.7, ACCENT, Mat.pulse, true);
  // Behind: stones of every size, sunk into the far lip.
  for (const [u, w, h, t] of [[-1.02, 0.42, 0.34, -0.2], [-0.72, 0.2, 0.15, 0.1], [-0.3, 0.3, 0.19, 0], [0.34, 0.17, 0.12, 0.1], [0.62, 0.36, 0.27, 0.12], [1.08, 0.26, 0.2, 0.25]] as const) stone(l, gx + u * rx, gy - ry * Math.sqrt(Math.max(0, 1 - u * u)) - 0.12 - swell(u) * 0.6, w, h, t);
  const back: Pt[] = [];
  for (let u = -1.72; u <= 1.721; u += 0.086) back.push([gx + u * rx, ground(gx + u * rx) - swell(u) - (Math.abs(u) < 1.12 ? 0.05 + ry * Math.sqrt(Math.max(0, 1 - (u / 1.12) ** 2)) : 0) + 0.02]);
  l.sheet([[back[0]![0], back[0]![1] + 0.03, 1], ...back.slice(1, -1), [back[back.length - 1]![0], back[back.length - 1]![1] + 0.03, 1], [gx + 1.3 * rx, gy + 0.36], [gx, gy + 0.42], [gx - 1.3 * rx, gy + 0.36]], { paint: soil(gy - 0.5, gy + 0.3), step: 0.1, depth: 0.24, shade: { dx: 0, dy: -0.04, soft: 0.2, alpha: 0.2 }, line: 0.5 });
  const pool = (p: LayerBuilder, pts: Pt[], line: number) => p.sheet(pts, { paint: mix(lo, hi, 0.35), mat: Mat.pool, step: 0.07, line, bend, shade: null });
  pool(l, oval(0, Math.PI * 2).slice(0, -1), 0);
  for (const c of [[[-1.9, -0.02], [-1.1, 0.04], [-0.5, -0.03], [0.2, 0.06], [1, 0], [1.9, 0.03]], [[-0.5, -0.03], [-0.8, -0.2]], [[1, 0], [1.2, -0.18]], [[-0.65, -0.1], [0.1, -0.12], [0.3, -0.22]]] as Pt[][])
    l.strip(c.map(([x, y]): Pt => [gx + x, gy + y]), (t) => 0.02 * (1.15 - t), { paint: '#94381F', mat: Mat.crack, step: 0.08, shade: null });

  // In front: the near half of the paint, then the lip of the bowl, then sand drifted against its stones.
  const cut = Math.asin(WADE / ry);
  pool(near, oval(-cut, Math.PI + cut), 1);
  const front: Pt[] = [], drift: Pt[] = [];
  for (let u = -1.8; u <= 1.801; u += 0.075) {
    const v = Math.abs(u), g = ground(gx + u * rx);
    front.push([gx + u * rx, v < 1 ? gy + ry * Math.sqrt(1 - u * u) - 0.015 : g - swell(u) + (v > 1.7 ? 0.06 : 0.0)]);
  }
  near.sheet([[front[0]![0], front[0]![1] + 0.05, 1], ...front.slice(1, -1), [front[front.length - 1]![0], front[front.length - 1]![1] + 0.05, 1], [gx + 1.35 * rx, gy + 0.40], [gx + 0.6 * rx, gy + 0.66], [gx - 0.2 * rx, gy + 0.70], [gx - 1.2 * rx, gy + 0.46]], { paint: soil(gy, gy + 0.7), step: 0.08, depth: 0.24, shade: { dx: 0.05, dy: 0.07, soft: 0.22, alpha: 0.24 }, line: 0.6 });
  for (const [u, w, h, t] of [[-1.16, 0.5, 0.4, -0.12], [-0.86, 0.2, 0.15, 0.2], [-0.52, 0.27, 0.17, 0], [-0.1, 0.15, 0.1, 0.1], [0.42, 0.44, 0.25, 0.05], [0.72, 0.2, 0.16, -0.1], [1.2, 0.33, 0.29, 0.2]] as const) stone(near, gx + u * rx, (Math.abs(u) < 1 ? gy + ry * Math.sqrt(1 - u * u) : gy) + 0.16, w, h, t);
  for (let u = -1.55; u <= 1.551; u += 0.1) drift.push([gx + u * rx, gy + 0.26 + 0.22 * Math.sqrt(Math.max(0, 1 - (u / 1.6) ** 2)) + 0.045 * Math.sin(u * 7 + 1)]);
  near.sheet([[drift[0]![0], drift[0]![1], 1], ...drift.slice(1, -1), [drift[drift.length - 1]![0], drift[drift.length - 1]![1], 1], [gx + 0.9 * rx, gy + 0.70], [gx - 0.1 * rx, gy + 0.86], [gx - 1.0 * rx, gy + 0.68]], { paint: soil(gy + 0.2, gy + 0.9), step: 0.08, depth: 0.24, shade: { dx: 0.02, dy: -0.03, soft: 0.12, alpha: 0.26 }, line: 0.3 });
  near.glow(gx, gy - 0.5, 5.2, 2.4, ACCENT, Mat.glow, true);
  return { paper: near, par: 1, thick: 0.06 };
}
const mix = (a: ReturnType<typeof hex>, b: ReturnType<typeof hex>, t: number): Paint => () => mix3(a, b, t);
