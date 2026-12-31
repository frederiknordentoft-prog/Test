import { clamp, smooth } from '../core/math';
import { hex } from '../core/palette';
import type { Rng } from '../core/rng';
import { Hatch, LayerBuilder, mix3, wash, type Bend, type Paint, type Shade } from './builder';
import type { Pt } from './geom';

import { round, seam, type Wood } from './bark';
export { column, limb, round, seam, shine, stem, type Column, type Knot, type Limb, type Stem, type Wood } from './bark';

const THIN: Shade = { dx: 0.06, dy: 0.1, soft: 0.13, alpha: 0.26 };
const pick = <T>(r: Rng, a: readonly T[]) => a[Math.floor(r() * a.length)]!;

/**
 * Something Y above the ground and X along the path, but `par` deep in the forest, as the camera at `anchor` sees it.
 * Sizes shrink by par as well. Trees placed this way really fall away below whoever climbs.
 */
export const deep = (anchor: { x: number; y: number }, par: number) => (X: number, Y: number): [number, number] => [anchor.x + (X - anchor.x) * par, anchor.y + (Y - anchor.y) * par];

/** A fern: fronds that rise and arch over, leaflets shortening towards the tip. hang: from a wall, tips down. */
export function fern(l: LayerBuilder, r: Rng, x: number, y: number, s: number, paints: readonly Paint[], o: { lean?: number; fronds?: number; hang?: boolean; cast?: boolean; shade?: Shade | null } = {}) {
  const n = o.fronds ?? 5, hang = o.hang ?? false, bend: Bend = { x, y, height: hang ? -s : s, flex: hang ? 0 : 0.1, wilt: hang ? 0 : 0.5 }, cast = o.cast ? y : undefined;
  for (let f = 0; f < n; f++) {
    // From the outside in, so that the young upright ones stand in front.
    const k = 1 - f / n, a = (o.lean ?? 0.1) + (f % 2 ? 1 : -1) * k * (hang ? 0.8 : 1.15) + (r() - 0.5) * 0.25, len = s * (0.8 + r() * 0.45), droop = (0.35 + 0.4 * r()) * len, paint = pick(r, paints);
    const at = (t: number): [number, number] => hang ? [x + Math.sin(a) * len * (t - 0.35 * t * t), y + len * (0.95 * t * t - 0.22 * t)] : [x + Math.sin(a) * len * t * (1 + 0.3 * t), y - Math.cos(a) * len * t + droop * t * t * t * (0.4 + Math.abs(a))];
    l.strip([at(0), at(0.33), at(0.66), at(1)], (t) => 0.02 * s * (1.25 - t) + 0.004, { paint, bend, shade: null, step: 0.16 * s, cast });
    const m = s > 1.1 ? 10 : s > 0.6 ? 8 : 6;
    for (let i = 1; i <= m; i++) for (const side of [-1, 1]) {
      const t = 0.12 + (0.86 * i) / m, p = at(t), q = at(t + 0.04), dx = q[0] - p[0], dy = q[1] - p[1], g = Math.hypot(dx, dy) || 1, w = len * 0.27 * Math.sin(Math.PI * (0.2 + (t - 0.12) * 0.9)) * (0.85 + 0.3 * r());
      const e: [number, number] = [p[0] + ((-dy * side + dx * 0.55) / g) * w, p[1] + ((dx * side + dy * 0.55) / g) * w + 0.12 * w];
      const cover = f === n - 1 && o.shade !== null && i % 3 === 0 ? o.shade ?? THIN : null;
      // One that is only a few pixels long needs no bend and no belly.
      if (w < 0.32) { l.strip([p, e], (u) => 0.041 * s * (1 - 0.85 * u) + 0.003, { paint, bend, shade: cover, raw: true, cast }); continue; }
      l.strip([p, [(p[0] + e[0]) / 2 + (dx / g) * w * 0.12, (p[1] + e[1]) / 2 + (dy / g) * w * 0.12], e], (u) => 0.042 * s * Math.sin(Math.PI * (0.18 + 0.8 * u)) + 0.003, { paint, bend, shade: cover, step: s > 1.1 ? w / 2 : w, cast });
    }
  }
}
/** A young frond that has not opened yet. */
export function crozier(l: LayerBuilder, x: number, y: number, h: number, dir: 1 | -1, paint: Paint) {
  const p: Pt[] = [[x, y + 0.08], [x + dir * h * 0.04, y - h * 0.45], [x + dir * h * 0.02, y - h * 0.8]], c = h * 0.17;
  for (let i = 0; i < 15; i++) { const a = i * 0.55, q = c * Math.exp(-a * 0.17); p.push([x + dir * (h * 0.02 + c - Math.cos(a) * q), y - h * 0.86 - Math.sin(a) * q]); }
  l.strip(p, (t) => 0.05 * h * (1.05 - 0.75 * t), { paint, bend: { x, y, height: h * 1.2, flex: 0.08, wilt: 0.5 }, shade: THIN, step: 0.05 * h });
}

/** Leaves by the thousand, cut out in one go: a cloud whose whole rim is leaf tips, heavier below. tip: length of one leaf. */
export function foliage(l: LayerBuilder, r: Rng, x: number, y: number, w: number, h: number, tip: number, paint: Paint, o: { shade?: Shade | null; line?: number; drift?: number; fill?: number; /** Far off a leaf is only its tip. */ crude?: boolean } = {}) {
  const p: Pt[] = [], a0 = r() * 6, a1 = r() * 6, round_ = Math.PI * (w + h), n = Math.max(9, Math.round(round_ / (tip * 1.15)));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.2832, k = 1 + 0.16 * Math.sin(a * 3 + a0) + 0.10 * Math.sin(a * 5 + a1) + 0.05 * Math.sin(a * 9 + a0), low = Math.sin(a) > 0 ? 0.72 : 1;
    const bx = x + Math.cos(a) * w * k, by = y + Math.sin(a) * h * k * low, out = tip * (0.45 + 0.9 * r()), da = a + (r() - 0.5) * 1.1;
    const c = Math.cos(da), s = Math.sin(da), leaf = (u: number, v: number, e?: 1): Pt => [bx + (c * u - s * v) * out, by + (s * u * 0.8 + c * v) * out + 0.22 * out * u * u, e];
    if (o.crude) p.push([bx - 0.2 * tip * s, by, 1], leaf(0.95, 0, 1)); else p.push([bx - 0.12 * tip * s, by, 1], leaf(0.45, -0.26), leaf(1, 0, 1), leaf(0.5, 0.3));
  }
  l.sheet(p, { paint, shade: o.shade === undefined ? { dx: 0.1, dy: 0.22, soft: 0.4, alpha: 0.28 } : o.shade, step: Math.max(0.12, tip * 0.8), depth: 0.24, fill: o.fill ?? Math.max(0.6, w / 2.5), line: o.line, drift: o.drift, hatch: Hatch.cross });
}
/** The crown of a tree: leaves in tiers, one over the other, dark below and light where the sun lies on them, with air between. x, y: its middle. */
export function crown(l: LayerBuilder, r: Rng, x: number, y: number, w: number, h: number, tip: number, paints: readonly [light: string, mid: string, dark: string], sun: { x: number; y: number }, o: { n?: number; line?: number; shade?: Shade | null } = {}) {
  const n = o.n ?? 9, tiers = Math.max(3, Math.round(n / 2.4));
  for (let i = 0; i < n; i++) {
    // From below and behind to the top; each tier shorter than the one under it.
    const k = i / (n - 1), tier = Math.floor(k * (tiers - 0.01)), up = tier / (tiers - 1), wide = Math.sqrt(1 - 0.72 * up * up), side = ((i * 0.618 + tier * 0.37) % 1) * 2 - 1, s = (0.34 + 0.2 * r()) * wide;
    const px = x + side * w * (wide - s * 0.7) + sun.x * w * 0.12 * k, py = y + h * (0.62 - 1.35 * up + 0.22 * (r() - 0.5) + 0.25 * side * side), lit = clamp(k * 0.8 + 0.25 * side * Math.sign(sun.x) + 0.15 * (r() - 0.5), 0, 1), c = mix(paints[1], paints[0], smooth(0.3, 0.95, lit)), d = mix(paints[2], paints[1], smooth(0.2, 1, lit));
    foliage(l, r, px, py, w * s, h * (0.17 + 0.08 * r()), tip, wash(c, d, py - h * 0.2, py + h * 0.2), { ...o, crude: n < 5 });
  }
}
const mix = (a: string, b: string, t: number) => { const c = mix3(hex(a), hex(b), t); return '#' + c.map((v) => Math.round(clamp(v, 0, 1) * 255).toString(16).padStart(2, '0')).join(''); };

/** A twig close by, with every leaf its own: pointed, folded along the middle, turned a little to the light. */
export function twig(l: LayerBuilder, r: Rng, pts: readonly Pt[], leaf: number, n: number, paints: readonly Paint[], wood: Paint, o: { shade?: Shade | null; bare?: number; flex?: number } = {}) {
  const [x, y] = pts[0]!, e = pts[pts.length - 1]!, len = Math.hypot(e[0] - x, e[1] - y), bend: Bend | undefined = undefined, at = (t: number): [number, number] => { const f = t * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)), k = f - i, a = pts[i]!, b = pts[i + 1]!; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; };
  l.strip(pts, (t) => 0.02 + 0.012 * len * (1 - t), { paint: wood, bend, shade: o.shade === undefined ? THIN : o.shade, step: 0.25 });
  for (let i = 0; i < n; i++) {
    const t = (o.bare ?? 0.15) + (1 - (o.bare ?? 0.15)) * (i / Math.max(1, n - 1)), p = at(t), q = at(Math.min(1, t + 0.03)), z = at(Math.max(0, t - 0.03)), dir = Math.atan2(q[1] - z[1], q[0] - z[0]), a = i === n - 1 ? dir : dir + (i % 2 ? 1 : -1) * (0.55 + 0.4 * r()), s = leaf * (0.7 + 0.5 * r()) * (1 - 0.25 * t), sag = s * (0.12 + 0.25 * r()), m: Pt = [p[0] + Math.cos(a) * s * 0.55, p[1] + Math.sin(a) * s * 0.55 + sag * 0.25];
    l.strip([p, m, [p[0] + Math.cos(a) * s, p[1] + Math.sin(a) * s + sag]], (u) => s * 0.23 * Math.sin(Math.PI * clamp(0.04 + 0.95 * u, 0, 1)) ** 0.8 * (1 - 0.35 * u) + 0.004, { paint: pick(r, paints), bend, shade: i % 2 ? (o.shade === undefined ? THIN : o.shade) : null, step: s / 7 });
  }
}

/** Moss along an edge: thick cushions above, tongues running down, and the fine fringe of it against the light. */
export function moss(l: LayerBuilder, r: Rng, x0: number, x1: number, top: (x: number) => number, thick: number, paints: readonly [light: string, dark: string], o: { line?: number; /** How much the cushions rise over the edge. */ puff?: number; fringe?: boolean; shade?: Shade | null } = {}) {
  const p: Pt[] = [], puff = o.puff ?? 0.05, a = r() * 9, lift = (x: number) => puff * (0.5 + 0.5 * Math.sin(x * 2.3 + a) * Math.sin(x * 0.9 + a * 2)), step = Math.min(0.5, (x1 - x0) / 6);
  p.push([x0, top(x0), 1]);
  for (let x = x0 + step; x < x1 - step * 0.5; x += step) p.push([x, top(x) - lift(x)]);
  p.push([x1, top(x1), 1]);
  // It runs down furthest where water does.
  const runs = Array.from({ length: Math.ceil((x1 - x0) * 0.7) }, () => [x0 + (x1 - x0) * r(), 0.12 + 0.3 * r(), 0.3 + 1.0 * r() * r()] as const);
  const down = (x: number) => { let d = 0.34 + 0.13 * Math.sin(x * 1.7 + a) + 0.1 * Math.sin(x * 4.1 + 2 * a); for (const [c, w, h] of runs) d += h * Math.exp(-(((x - c) / w) ** 2)); return thick * Math.min(1.7, d) * smooth(0, 0.7, Math.min(x - x0, x1 - x) + 0.25); };
  for (let x = x1 - 0.05; x > x0 + 0.05; x -= 0.17 + 0.06 * r()) p.push([x, top(x) + down(x)]);
  const [hi, lo] = [hex(paints[0]), hex(paints[1])];
  l.sheet(p, { paint: (x, y) => mix3(hi, lo, clamp((y - top(x)) / (thick * 1.1), 0, 1)), shade: o.shade === undefined ? { dx: 0.05, dy: 0.12, soft: 0.22, alpha: 0.34 } : o.shade, step: 0.12, depth: 0.55, fill: Math.max(0.2, thick * 0.5), line: o.line, hatch: Hatch.cross });
  if (o.fringe === false) return;
  // Single stalks stand up where it is thickest.
  for (let x = x0 + 0.1; x < x1 - 0.1; x += 0.1 + 0.2 * r()) { const h = (0.07 + 0.13 * r()) * (0.5 + thick), d = (r() - 0.5) * 0.1; l.strip([[x, top(x) - lift(x) + 0.03], [x + d * 0.4, top(x) - lift(x) - h * 0.6], [x + d, top(x) - lift(x) - h]], (t) => 0.018 * (1.1 - t), { paint: r() < 0.6 ? paints[0] : paints[1], shade: null, step: h / 2 }); }
}

/** Small mushrooms in company, no two alike. */
export function caps(l: LayerBuilder, r: Rng, x: number, y: number, n: number, s: number, cap: Paint, stalk: Paint, cast = false) {
  for (let i = 0; i < n; i++) {
    const h = s * (0.55 + 0.75 * r()), px = x + (i - (n - 1) / 2) * s * 0.55 + (r() - 0.5) * 0.3 * s, tx = px + (r() - 0.4) * 0.35 * s, w = s * (0.26 + 0.2 * r()), ty = y - h, c = cast ? y : undefined;
    l.strip([[px, y + 0.06], [px + (tx - px) * 0.3, y - h * 0.5], [tx, ty + 0.04]], (t) => 0.07 * s * (1.2 - 0.5 * t), { paint: stalk, shade: null, step: h / 5, cast: c });
    l.sheet([[tx - w, ty + w * 0.32, 1], [tx - w * 0.86, ty - w * 0.22], [tx - w * 0.1, ty - w * 0.78], [tx + w * 0.8, ty - w * 0.26], [tx + w, ty + w * 0.3, 1], [tx, ty + w * 0.12]], { paint: cap, shade: THIN, step: 0.05 * s + 0.01, depth: 0.1, line: 0.4, cast: c });
  }
}
/** Last year's leaves, where they fell. */
export function litter(l: LayerBuilder, r: Rng, x0: number, x1: number, top: (x: number) => number, n: number, s: number, paints: readonly Paint[], deepness = 0.35) {
  for (let i = 0; i < n; i++) {
    const x = x0 + (x1 - x0) * r(), y = top(x) + 0.03 + deepness * r() * r(), a = (r() - 0.5) * 1.3 + (r() < 0.5 ? 0 : Math.PI), k = s * (0.6 + 0.7 * r()), curl = (r() - 0.5) * 0.5 * k;
    l.strip([[x, y], [x + Math.cos(a) * k * 0.5, y + Math.sin(a) * k * 0.3 - curl], [x + Math.cos(a) * k, y + Math.sin(a) * k * 0.5]], (t) => k * 0.21 * Math.sin(Math.PI * clamp(0.05 + 0.93 * t, 0, 1)) ** 0.8 + 0.004, { paint: pick(r, paints), shade: i % 3 ? null : { dx: 0.02, dy: 0.05, soft: 0.06, alpha: 0.3 }, step: k / 5 });
  }
}
/** Lichen and moss hanging in threads from a branch. */
export function beard(l: LayerBuilder, r: Rng, x: number, y: number, h: number, w: number, paints: readonly Paint[]) {
  for (let i = 0; i < 9; i++) { const d = (i / 8 - 0.5) * w, q = h * (0.35 + 0.75 * r()) * (1 - 0.8 * Math.abs(i / 8 - 0.5)), s = (r() - 0.5) * 0.3 * w; l.strip([[x + d, y], [x + d * 0.9 + s * 0.4, y + q * 0.4], [x + d * 0.7 + s, y + q]], (t) => 0.035 * (1.1 - t), { paint: pick(r, paints), bend: { x, y, height: -h, flex: 0.05, wilt: 0 }, shade: null, step: q / 5 }); }
}

/** A boulder that ice left behind: rounded, split, lit from above, with moss where the rain stays. */
export function boulder(l: LayerBuilder, r: Rng, cx: number, cy: number, w: number, h: number, tones: Wood, o: { sun?: number; line?: number; moss?: readonly [string, string] | null; shade?: Shade | null; crack?: boolean } = {}) {
  const sun = o.sun ?? -0.4, col = round(tones), j = (k: number) => 1 + k * (r() - 0.5), n = 11, p: Pt[] = [];
  for (let i = 0; i < n; i++) { const a = Math.PI + (i / n) * 6.2832, c = Math.cos(a), s = Math.sin(a), q = 0.72; p.push([cx + Math.sign(c) * Math.abs(c) ** q * w * j(0.14), cy + Math.sign(s) * Math.abs(s) ** q * h * j(0.12), i % 3 === 1 ? 1 : undefined]); }
  const lit = (x: number, y: number) => 0.42 + 0.5 * sun * ((x - cx) / w) - 0.62 * ((y - cy) / h);
  l.sheet(p, { paint: (x, y) => col(lit(x, y)), shade: o.shade === undefined ? { dx: 0.08, dy: 0.12, soft: 0.4, alpha: 0.34 } : o.shade, step: 0.16, depth: 1.1, fill: Math.max(0.3, Math.min(w, h) / 3), line: o.line, hatch: Hatch.cross });
  // The side turned away begins at an edge that runs down through it, never twice the same.
  const d = sun < 0 ? 1 : -1, at = (u: number, v: number, c?: 1): Pt => [cx + d * u * w, cy + v * h, c], e = 0.5 * r(), k = 0.35 * (r() - 0.5);
  l.sheet([at(0.1 + e, -0.82, 1), at(0.62, -0.74), at(0.93, -0.3), at(0.93, 0.25), at(0.74, 0.74), at(0.05 + e * 0.8, 0.9, 1), at(0.24 + e * 0.8, 0.3 + k, 1), at(0.16 + e, -0.3 + k)], { paint: (x, y) => col(lit(x, y) - 0.26), shade: null, step: 0.18, depth: 0.55, fill: Math.max(0.3, w / 3), line: 0.2, hatch: Hatch.fall });
  if (o.crack) seam(l, [at(-0.5, -0.55), at(-0.34, -0.2), at(-0.42, 0.1), at(-0.2, 0.55)], 0.03 + 0.012 * h, tones.deep);
  if (o.moss) moss(l, r, cx - w * 0.72, cx + w * 0.66, (x) => cy - h * 0.99 * Math.sqrt(Math.max(0, 1 - Math.abs((x - cx) / w) ** 2.9)) - 0.02, Math.min(0.5, h * 0.4), o.moss, { line: 0.4, puff: 0.08 });
}
