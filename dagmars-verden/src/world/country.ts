// All of the land at once: the places of the book as they stand in the distance, for pages/white.ts. Every one is built where its foot is, in squares of its own layer.
import { clamp, lerp, smooth } from '../core/math';
import { hex, type RGB } from '../core/palette';
import type { Rng } from '../core/rng';
import { Hatch, Mat, mix3, wash, type LayerBuilder, type Paint, type Shade } from './builder';
import { tuft } from './flora';
import { caps, column, crown, fern, foliage, limb, moss, stem, type Wood } from './forest';
import type { Pt } from './geom';
import { on, slopeStrokes } from './land';
import { chalk, rock, thorn, turf, type Greys, type Tones } from './rock';
import { dew, orb, strand } from './silk';

export const BLUE: Tones = { light: '#FBF5E6', mid: '#E6E6DE', shade: '#A9BECB', deep: '#C6D2CC', flint: '#8A99A3' };
const SLATE: Tones = { light: '#CDD3C8', mid: '#A6B5B2', shade: '#6F8993', deep: '#8A9EA2', flint: '#55707C' };
const WARM: Tones = { light: '#FCEACB', mid: '#F0D8B4', shade: '#B3ABB9', deep: '#DCC8A6', flint: '#A0949E' };
/** Against a morning sky: a shade darker than that is where it is palest. */
const SAND: Tones = { ...WARM, light: '#F3DAB0', mid: '#E6CA9F' };
const HORN: Tones = { light: '#D9CDD2', mid: '#A59EB2', shade: '#6C6A88', deep: '#918BA6', flint: '#555272' };
const GRASS = ['#8FAA78', '#AFC088', '#78966E'];
const SOFT: Shade = { dx: 0.1, dy: 0.06, soft: 0.7, alpha: 0.3 };
type Stops = readonly (readonly [x: number, top: string, low: string])[];

/** Colour along the land, one wash running into the next. */
export function ramp(stops: Stops): (x: number, k: number) => RGB {
  const s = stops.map(([x, a, b]) => [x, hex(a), hex(b)] as const);
  return (x, k) => { const n = s.findIndex(([q]) => q > x), i = n < 0 ? s.length - 1 : Math.max(1, n), a = s[i - 1]!, b = s[i]!, t = smooth(a[0], b[0], x); return mix3(mix3(a[1], b[1], t), mix3(a[2], b[2], t), k); };
}
export type Belt = { /** x, and how high it stands there. */ line: readonly (readonly [number, number])[]; y: number; hue: ReturnType<typeof ramp>; /** Over how much depth the wash sinks. */ deep: number; strokes?: readonly [n: number, down: number, paints: readonly string[]]; shade?: Shade; line_?: number };
/** One belt of country from side to side, down to where the next one covers it. Returns its surface. */
export function belt(l: LayerBuilder, r: Rng, o: Belt): (x: number) => number {
  const a = r() * 9, raw = on(o.line.map(([x, h]): Pt => [x, o.y - h])), x0 = o.line[0]![0], x1 = o.line.at(-1)![0], p: Pt[] = [], top = (x: number) => raw(x) + 0.12 * Math.sin(x * 0.55 + a) + 0.05 * Math.sin(x * 1.7 + a);
  for (let x = x0; x <= x1 + 0.1; x += 1.8) p.push([x, top(x)]);
  const end = p.at(-1)![0];
  l.sheet([[x0, 9, 1], [x0, top(x0), 1], ...p.slice(1, -1), [end, top(end), 1], [end, 9, 1]], { paint: (x, y) => o.hue(x, clamp((y - top(x)) / o.deep, 0, 1)), shade: o.shade ?? { dx: 0.08, dy: -0.1, soft: 0.9, alpha: 0.3 }, step: 1.4, depth: 0.55, fill: 4, line: o.line_ ?? 0.5, hatch: Hatch.slope, follow: top });
  if (o.strokes) slopeStrokes(l, r, top, x0 + 1, x1 - 1, o.strokes[0], o.strokes[1], o.strokes[2], 1.1);
  return top;
}

/** Grass along a ridge as it is seen from some way off: single blades in loose tufts, three cuts each. */
export function blades(l: LayerBuilder, r: Rng, x0: number, x1: number, top: (x: number) => number, o: { gap: number; h: number; w: number; paints: readonly Paint[]; lean?: number }) {
  for (let x = x0; x < x1; x += o.gap * (r() < 0.16 ? 4 : 0.4 + r())) {
    const h = o.h * (0.45 + 0.75 * r()), a = (o.lean ?? 0.2) * (0.6 + 0.7 * r()) + (r() - 0.5) * 0.7, y = top(x) + 0.08, w = o.w * (0.7 + 0.6 * r());
    l.strip([[x, y], [x + a * h * 0.34, y - h * 0.5], [x + a * h * 0.8, y - h * 0.86], [x + a * h * 1.15, y - h]], (t) => w * (1 - t) ** 0.7 + 0.004, { paint: o.paints[Math.floor(r() * o.paints.length)]!, bend: { x, y, height: h, flex: 0.12, wilt: 0.4 * r() }, shade: null, raw: true });
  }
}
/** A strip of sea, level, with the light in long dry streaks. foam: it breaks, in a torn white edge. */
export function sea(l: LayerBuilder, r: Rng, x0: number, x1: number, y: number, o: { amp: number; top: string; low: string; glint: string; drift: number; foam?: string; n?: number }) {
  const edge = (at: number, a: number, step: number, k: number): Pt[] => { const p: Pt[] = []; for (let x = x0; x <= x1; x += step) p.push([x, at + a * (Math.sin(x * 0.6 + k) + 0.5 * Math.sin(x * 1.7 + k * 2.3)) + (o.foam ? (r() - 0.5) * a * 0.9 : 0), step > 1.5 ? undefined : 1]); return p; }, seed = r(), s: Shade = { dx: 0.05, dy: -0.08, soft: 0.3, alpha: 0.2 };
  const sheet = (p: Pt[], low: number, paint: Paint, foam: boolean) => l.sheet([[x0, low, 1], ...p, [p.at(-1)![0], low, 1]], { paint, mat: foam ? Mat.torn : Mat.sheet, shade: s, drift: o.drift, step: 1, depth: foam ? 0.55 : 0.24, fill: 0, seed, line: 0.5, hatch: Hatch.level });
  if (o.foam) sheet(edge(y, o.amp, 0.8, y), y + 1.3, o.foam, true);
  const w = o.foam ? y + 0.42 : y;
  sheet(edge(w, o.amp * 0.7, 1.8, y + 1), y + 6, wash(o.top, o.low, w, w + 1.5), false);
  for (let i = 0; i < (o.n ?? 44); i++) { const x = x0 + (x1 - x0) * ((i * 0.618 + 0.1 * r()) % 1), v = w + 0.16 + 1.1 * r() * r(), k = 0.8 + 2.6 * r(); l.strip([[x, v], [x + k * 0.5, v + 0.03], [x + k, v - 0.01]], (t) => (0.03 + 0.03 * r()) * Math.sin(Math.PI * clamp(t, 0.04, 0.96)), { paint: i % 3 ? o.glint : o.low, mat: Mat.brush, drift: o.drift, seed, shade: null, step: k / 3 }); }
}
/** Reeds: stems, long leaves downwind, and a brown head on every second one. */
export function reeds(l: LayerBuilder, r: Rng, x: number, y: number, n: number, h: number, paints: readonly [stem: string, leaf: string, leaf2: string, head: string]) {
  for (let i = 0; i < n; i++) {
    const k = h * (0.7 + 0.45 * r()), bx = x + ((i - (n - 1) / 2) * 0.16 + 0.1 * (r() - 0.5)) * h, a = 0.14 * (r() - 0.3) * k, bend = { x: bx, y, height: k, flex: 0.09, wilt: 0.2 };
    for (let j = 0; j < 3; j++) { const t = 0.08 + 0.2 * j + 0.1 * r(), d = r() < 0.7 ? 1 : -1, q = k * (0.4 + 0.2 * r()), sx = bx + a * t, sy = y - k * t; l.strip([[sx, sy], [sx + d * q * 0.16, sy - q * 0.55], [sx + d * q * 0.5, sy - q * 0.9], [sx + d * q * 0.9, sy - q * (0.7 + 0.25 * r())]], (u) => 0.016 * h * Math.min(1, 0.3 + 3 * u) * (1 - u ** 1.7) + 0.005, { paint: paints[1 + (j % 2)]!, bend, shade: null, step: q / 4 }); }
    l.strip([[bx, y + 0.1], [bx + a * 0.4, y - k * 0.5], [bx + a, y - k]], (t) => 0.008 * h * (1.2 - 0.6 * t), { paint: paints[0], bend, shade: null, step: k / 4 });
    if (i % 2 === 0) l.strip([[bx + a * 0.8, y - k * 0.84], [bx + a * 0.95, y - k * 0.95], [bx + a * 1.05, y - k * 1.03]], (t) => 0.026 * h * Math.sin(Math.PI * clamp(0.1 + 0.85 * t, 0, 1)) ** 0.5, { paint: paints[3], bend, shade: null, step: k * 0.05 });
  }
}

/** Ragged sides of something broken, top to foot. */
const broken = (r: Rng, x: number, y0: number, y1: number, d: 1 | -1, out = 0.07): Pt[] => { const p: Pt[] = [[x, y0, 1]]; let k = 0; for (let v = y0 + 1.1; v < y1 - 0.8; v += 1 + r() * 1.6) p.push([x + d * ((v - y0) * out + (r() - 0.3) * 0.5 * (k++ % 2)), v, 1]); p.push([x + d * (y1 - y0) * out, y1, 1]); return p; };

/** The chalk cliff that is split from top to bottom, seven squares wide for whoever stands before it. k: squares here to one there. */
export function cleft(l: LayerBuilder, r: Rng, x: number, y: number, k: number) {
  const a = [x, x + 11 * k] as const, b = [x + 18 * k, x + 31 * k] as const, foot = y + 1, h = 15 * k;
  const ta = (u: number) => y - h * 0.84 - 0.25 * Math.sin(u) - 0.10 * (u - x), tb = (u: number) => y - h - 0.3 * Math.sin(u * 0.8 + 1) + 0.16 * (u - b[0]);
  // It is as dark in there as it is deep.
  l.sheet([[a[1] - 1, y - h * 0.62, 1], [(a[1] + b[0]) / 2 - 0.4, y - h * 0.5], [b[0] + 1, y - h * 0.7, 1], [b[0] + 1, foot, 1], [a[1] - 1, foot, 1]], { paint: wash('#7FA0B4', '#28465E', y - h * 0.66, y - h * 0.1), shade: null, step: 0.3, fill: 0.8, line: 0.3, hatch: Hatch.fall });
  chalk(l, r, { x0: a[0], x1: a[1], top: ta, foot, fold: 2.3, wander: 0.24, tones: BLUE, beds: [y - 4, y - 2.4], left: broken(r, a[0], ta(a[0]), foot, -1, 0.14), right: broken(r, a[1], ta(a[1]), foot, 1, 0.04), shade: SOFT });
  chalk(l, r, { x0: b[0], x1: b[1], top: tb, foot, fold: 2.6, wander: 0.24, tones: BLUE, beds: [y - 5, y - 3], crack: 0.4, left: broken(r, b[0], tb(b[0]), foot, -1, 0.05), right: broken(r, b[1], tb(b[1]), foot, 1, 0.16), shade: SOFT });
  for (const [[p, q], t] of [[a, ta], [b, tb]] as const) { turf(l, r, p, q, (u) => t(u) - 0.16, 0.4, wash('#B4C58C', '#86A278', y - h - 1, y - h + 2), 0.5); blades(l, r, p + 0.2, q - 0.2, (u) => t(u) - 0.14, { gap: 0.16, h: 0.6, w: 0.04, paints: GRASS }); }
  thorn(l, r, b[0] + 2.6, tb(b[0] + 2.6) - 0.1, 1.3, '#9DB57C', '#7A9A74', '#7F7670');
}
/** The low rock one crept under: night at one end of the slit, and the light on the other side at the far one. */
export function crevice(l: LayerBuilder, r: Rng, x: number, y: number, w: number, h: number, slit: number) {
  const open = (u: number) => smooth(0, 1.1, Math.min(u - x - w * 0.13, (x + w * 0.9 - u) * 0.8)), roof = (u: number) => lerp(y + 1, y - slit - 0.18 * Math.sin(u * 1.3) + 0.35 * smooth(0.5, 1, (u - x) / w), open(u)), top = (u: number) => y - h - 0.35 * Math.sin(u * 0.7) - 0.4 * Math.sin(Math.PI * (u - x) / w), dark = hex('#1E384C'), warm = hex('#FBE2AE');
  // Night in there, and the day again at the far end.
  l.sheet([[x + w * 0.1, y - slit - 0.5, 1], [x + w * 0.93, y - slit - 0.5, 1], [x + w * 0.93, y + 1, 1], [x + w * 0.1, y + 1, 1]], { paint: (u) => mix3(dark, warm, smooth(x + w * 0.62, x + w * 0.88, u) ** 1.4), shade: null, step: 0.5, fill: 0.5, line: 0.3, hatch: Hatch.fall });
  chalk(l, r, { x0: x, x1: x + w, top, foot: roof, fold: 2.2, wander: 0.24, tones: SLATE, beds: [y - h * 0.7, y - h * 0.5], crack: 0.9, left: [[x, top(x), 1], [x - 0.3, y - h * 0.7, 1], [x - 0.05, y - h * 0.55, 1], [x - 0.5, y - slit - 0.5, 1], [x - 0.1, roof(x), 1]], right: [[x + w, top(x + w), 1], [x + w + 0.4, y - h * 0.66, 1], [x + w + 0.2, y - h * 0.5, 1], [x + w + 0.6, y - slit - 0.5, 1], [x + w, roof(x + w), 1]], shade: { dx: 0.1, dy: 0.16, soft: 0.6, alpha: 0.4 } });
  turf(l, r, x, x + w, (u) => top(u) - 0.18, 0.5, wash('#A9C088', '#6E9478', y - h - 0.6, y - h + 1), 0.6);
  blades(l, r, x + 0.2, x + w - 0.2, (u) => top(u) - 0.16, { gap: 0.14, h: 0.75, w: 0.05, paints: GRASS, lean: 0.4 });
  for (const [u, s] of [[0.22, 0.9], [0.47, 0.7], [0.7, 1]] as const) fern(l, r, x + w * u, roof(x + w * u) - 0.5, s, ['#7BA287', '#5B8A78', '#93B58C'], { hang: true, fronds: 4, shade: null });
  for (const [u, s] of [[-0.06, 0.4], [-0.02, 0.24], [1.04, 0.5], [1.09, 0.26]] as const) rock(l, r, x + w * u, y + 0.1, s, s * 0.7, [['#C6D2CC', '#7C97A2']]);
}
/** The hill the wind has been at: up in two walls, and down again on soft grass. */
export function windy(l: LayerBuilder, r: Rng, x: number, y: number, w: number, h: number) {
  const at = on([[0, 0.6], [0.045, 0.02], [0.19, -0.56], [0.33, -0.57], [0.332, -0.9], [0.46, -0.96], [0.64, -1], [0.86, -0.9], [1.3, -0.1]].map(([u, v]): Pt => [x + u! * w, y + v! * h])), cut = x + w * 0.86;
  const down: Pt[] = []; for (let u = x + w * 0.5; u < x + w * 1.75; u += 0.9) { const t = Math.max(0, (u - cut + 1.5) / (w * 0.99)); down.push([u, u < cut - 1.5 ? at(u) + 0.3 : lerp(at(cut) + 0.2, y + 0.7, 1 - (1 - Math.min(1, t)) ** 2.5) + 0.3 * Math.sin(u * 0.8) * t]); }
  const slope = on(down);
  l.sheet([[down[0]![0], y + 2, 1], ...down, [down.at(-1)![0], y + 2, 1]], { paint: (_u, v) => mix3(hex('#DAD19C'), hex('#9DB580'), clamp((v - y + h) / h, 0, 1) ** 1.3), shade: SOFT, step: 0.4, fill: 1.3, line: 0.5, hatch: Hatch.slope, follow: slope });
  slopeStrokes(l, r, slope, cut - 2, x + w * 1.6, 26, h * 0.5, ['#DDD9A0', '#86A274', '#B5C088'], 0.8);
  chalk(l, r, { x0: x, x1: cut, top: at, foot: y + 1, fold: 2.3, wander: 0.26, tones: SAND, beds: [y - h * 0.7, y - h * 0.4, y - h * 0.2], crack: 0.6, left: [[x, at(x), 1], [x - 0.4, y + 1, 1]], right: broken(r, cut, at(cut), y + 1, 1, 0.1), shade: SOFT });
  for (const [p, q] of [[0.185, 0.328], [0.334, 0.9]] as const) { turf(l, r, x + p * w, x + q * w, (u) => at(Math.min(u, cut + 0.4)) - 0.12, 0.34, wash('#CFC98A', '#A0A878', y - h, y - h * 0.4), 0.6); blades(l, r, x + p * w, x + q * w, (u) => at(u) - 0.1, { gap: 0.17, h: 0.7, w: 0.05, paints: ['#B9B27C', '#D3C48A', '#93A07C'], lean: -0.9 }); }
  thorn(l, r, x + w * 0.66, at(x + w * 0.66) - 0.1, 1.5, '#AFB078', '#8A9470', '#7F6F68', -1);
}
/** Sheets of rock out at sea. */
export function stack(l: LayerBuilder, r: Rng, x: number, y: number, w: number, h: number) {
  const top = (u: number) => y - h - 0.25 * Math.sin(u * 1.4) + 0.14 * (u - x);
  chalk(l, r, { x0: x, x1: x + w, top, foot: y + 0.5, fold: 1.3, wander: 0.24, tones: WARM, left: broken(r, x, top(x), y + 0.5, -1), right: broken(r, x + w, top(x + w), y + 0.5, 1), shade: { dx: 0.05, dy: 0.03, soft: 0.3, alpha: 0.16 } });
  turf(l, r, x, x + w, (u) => top(u) - 0.1, 0.2, '#B9C090', 0.3);
}

/** A wood from afar: one sheet whose upper edge is crown beside crown, and lights along the shoulders of them. s: width of a crown. */
export function canopy(l: LayerBuilder, r: Rng, x0: number, x1: number, top: (x: number) => number, s: number, h: number, tones: readonly [light: string, mid: string, dark: string], floor: number) {
  const p: Pt[] = [], [hi, mid, lo] = tones.map(hex) as [RGB, RGB, RGB], heads: [number, number, number][] = [];
  for (let x = x0; x < x1;) { const w = s * (0.6 + 0.8 * r()), k = h * (0.55 + 0.6 * r()), c = x + w / 2, y = top(c); heads.push([c, y - k, w]); for (const [u, v] of [[0, 0.3], [0.1, -0.52], [0.24, -0.5], [0.34, -0.9], [0.56, -1], [0.72, -0.72], [0.84, -0.74], [0.95, -0.3]] as const) p.push([x + u * w, y + v * k, u === 0 || u === 0.24 || u === 0.72 ? 1 : undefined]); x += w * 0.94; }
  l.sheet([[x0, floor, 1], ...p, [x1, floor, 1]], { paint: (x, y) => { const d = (y - top(x) + h) / (h * 1.5); return d < 0.5 ? mix3(hi, mid, clamp(d * 2, 0, 1)) : mix3(mid, lo, clamp(d * 2 - 1, 0, 1)); }, shade: { dx: 0.04, dy: -0.06, soft: 0.45, alpha: 0.28 }, step: Math.max(0.12, s * 0.09), depth: 0.24, fill: 1.6, line: 0.4, hatch: Hatch.cross });
  for (const [c, y, w] of heads) if (r() < 0.6) foliage(l, r, c - w * 0.06, y + h * 0.38, w * 0.34, h * 0.24, s * 0.2, () => mix3(hi, [1, 1, 0.86], 0.16 * r()), { shade: null, line: 0.1, crude: true, fill: 0 });
}
/** A spruce, one sheet, tier over tier. */
export function fir(l: LayerBuilder, r: Rng, x: number, y: number, h: number, paints: readonly [string, string], shade: Shade | null = null) {
  const n = h > 3 ? 7 : 5, w = h * (0.17 + 0.05 * r()), side = (d: 1 | -1): Pt[] => Array.from({ length: n }, (_, i): Pt[] => { const t = (i + 1) / n, v = y - h * (1 - t * 0.94); return [[x + d * w * t ** 0.9 * (0.85 + 0.3 * r()), v + 0.03 * h * r(), 1], [x + d * w * t * 0.48, v - 0.035 * h, 1]]; }).flat();
  l.sheet([[x, y - h, 1], ...side(1), [x + 0.05 * h, y, 1], [x - 0.05 * h, y, 1], ...side(-1).reverse()], { paint: (px, py) => mix3(hex(paints[0]), hex(paints[1]), clamp(0.5 + 0.4 * (px - x) / w + 0.35 * (py - y + h * 0.5) / h, 0, 1)), shade, step: h, depth: 0.1, fill: h > 3 ? 0.6 : 0, line: 0.3 });
}
/** One broad tree. */
export function tree(l: LayerBuilder, r: Rng, x: number, y: number, h: number, w: number, tones: Wood, leaves: readonly [string, string, string], n = 6) {
  column(l, r, { x, w: h * 0.03, lean: (r() - 0.5) * 0.06 * h, foot: y + 0.15, top: y - h * 0.72, tones, sun: -0.5, flare: 0.8, shade: null, line: 0.3 });
  crown(l, r, x, y - h * 0.68, w, h * 0.3, h * 0.06, leaves, { x: -0.5, y: -0.8 }, { n, line: 0.3, shade: { dx: 0.04, dy: 0.1, soft: 0.3, alpha: 0.28 } });
}
/** The tree one climbed: taller than everything else, its bough still reaching out over the wood. */
export function elder(l: LayerBuilder, r: Rng, x: number, y: number, h: number) {
  const GIANT: Wood = { light: '#F3DFB6', mid: '#CBA67C', shade: '#80695C', deep: '#44343A' }, sun = { x: -0.62, y: -0.78 }, w = h * 0.055, LEAF = ['#C9CE78', '#86A656', '#4A7448'] as const;
  const bough = (pts: Pt[], a: number, b: number) => limb(l, r, { pts, w: [a, b], tones: GIANT, sun, line: 0.5, shade: { dx: 0.06, dy: 0.14, soft: 0.3, alpha: 0.28 } });
  crown(l, r, x - 0.06 * h, y - h * 0.9, h * 0.2, h * 0.1, h * 0.022, LEAF, sun, { n: 6, line: 0.3, shade: null });
  bough([[x + w * 0.3, y - h * 0.5], [x + h * 0.12, y - h * 0.62], [x + h * 0.25, y - h * 0.66], [x + h * 0.34, y - h * 0.72]], w * 0.42, 0.08);
  bough([[x - w * 0.2, y - h * 0.58], [x - h * 0.12, y - h * 0.68], [x - h * 0.24, y - h * 0.7]], w * 0.36, 0.07);
  column(l, r, { x, w, foot: y + 0.5, top: y - h * 0.9, tones: GIANT, sun: -0.62, flare: 1.3, lean: 0.03 * h, flutes: 3, knots: [{ x: x + 0.1 * w, y: y - h * 0.3, s: 0.3 }], line: 0.7, shade: SOFT });
  for (const [u, v, a, b, n] of [[0.33, 0.76, 0.14, 0.075, 6], [-0.25, 0.75, 0.15, 0.08, 6], [0.12, 0.87, 0.18, 0.085, 7], [0, 0.98, 0.14, 0.075, 7]] as const) crown(l, r, x + u * h, y - v * h, a * h, b * h, h * 0.018, LEAF, sun, { n, line: 0.35, shade: null });
  for (const [u, v] of [[0.05, 0.22], [-0.3, 0.4]] as const) l.sheet([[x + u * w, y - v * h], [x + u * w + 0.16, y - v * h + 0.55], [x + u * w, y - v * h + 0.9], [x + u * w - 0.14, y - v * h + 0.5]], { paint: wash('#A8702F', '#E0A64E', y - v * h, y - v * h + 0.9), shade: null, step: 0.12, depth: 0.1, line: 0.4 });
}

/** Two horns of rock over nothing, an old web in the one, and a thread from edge to edge that still holds. */
export function horns(l: LayerBuilder, r: Rng, xa: number, xb: number, y: number, h: number) {
  const ya = y - h * 0.5, yb = y - h * 0.47;
  const lit = hex(HORN.light), mid = hex(HORN.mid), dim = hex(HORN.shade), mist = hex('#E9E6E8');
  // Slabs split off one behind the other, each with a broken head. d: the side its light falls off to.
  for (const [x, d, slabs] of [[xa, 1, [[-3.3, -1.3, 1, 0.3], [-4.6, -2.7, 0.8, 0.1], [-1.7, -0.5, 0.74, 0.62], [-1.1, 0, 0.5, 0.5], [-5.4, -3.9, 0.42, 0.24], [-3.2, -1, 0.3, 0.34]]], [xb, 1, [[1.1, 2.7, 0.86, 0.3], [2.4, 3.6, 0.62, 0.62], [0.5, 1.4, 0.6, 0.16], [0, 1, 0.47, 0.34], [3.3, 4.8, 0.34, 0.5]]]] as const) for (const [u0, u1, top, tone] of slabs) {
    const a = x + u0, b = x + u1, w = b - a, y0 = y - top * h, flat = u1 === 0 || u0 === 0, pts: Pt[] = flat ? [[a, y0, 1], [b, y0, 1]] : [[a, y0 + 0.16 * h * (0.5 + r()), 1], [a + w * 0.3, y0 + 0.05 * h, 1], [a + w * 0.44, y0, 1], [a + w * 0.72, y0 + 0.02 * h, 1], [b, y0 + 0.13 * h * (0.6 + r()), 1]];
    l.sheet([...broken(r, a, pts[0]![1], y + 1, -1, 0.045).reverse(), ...pts.slice(1, -1), ...broken(r, b, pts.at(-1)![1], y + 1, 1, 0.045)], { paint: (px, py) => { const k = clamp(tone + 0.55 * d * ((px - a) / w - 0.4) + 0.3 * (py - y0) / h, 0, 1), c = k < 0.45 ? mix3(lit, mid, k / 0.45) : mix3(mid, dim, (k - 0.45) / 0.55); return mix3(c, mist, 0.8 * smooth(y - h * 0.26, y, py)); }, shade: { dx: 0.1, dy: 0.05, soft: 0.28, alpha: 0.42 }, step: 0.7, fill: 1.2, line: 0.8, hatch: Hatch.fall });
    if (w > 1.3) { const c = a + w * (0.35 + 0.3 * r()); l.strip([[c, y0 + h * 0.1], [c + 0.2, y0 + h * 0.18], [c - 0.1, y0 + h * 0.25], [c + 0.14, y0 + h * 0.36]], (t) => 0.05 * (1 - t) + 0.01, { paint: HORN.flint, mat: Mat.sheet, line: 0, shade: null, step: 0.6 }); }
  }
  turf(l, r, xa - 0.78, xa - 0.02, () => ya - 0.06, 0.24, '#A9B79C', 0.6); turf(l, r, xb + 0.02, xb + 0.68, () => yb - 0.06, 0.24, '#A9B79C', 0.6);
  orb(l, r, [xa - 0.2, ya - h * 0.13], [[xa - 1.0, ya - h * 0.36], [xa - 0.9, ya - h * 0.2], [xa - 0.8, ya - h * 0.06], [xa - 0.6, ya - 0.1], [xa - 0.05, ya - 0.1]], 5, 1, '#F4F6FA', '#FFFFFF');
  strand(l, [xa - 0.1, ya - 0.1], [xb + 0.1, yb - 0.1], 1.25, 0.085, '#FFFFFF');
  for (let i = 1; i < 12; i++) { const t = i / 12; dew(l, lerp(xa, xb, t), lerp(ya, yb, t) - 0.1 + 1.25 * 4 * t * (1 - t) * 0.5 + 0.02, 0.07, '#FFFFFF'); }
}
/** The stones one had to light to walk on, now that it is day. */
export function pillars(l: LayerBuilder, r: Rng, list: readonly (readonly [x: number, top: number, w: number, foot: number])[], line = 0.7) {
  const [hi, mid, lo] = ['#DCD2D4', '#A49AB4', '#67618E'].map(hex) as [RGB, RGB, RGB];
  for (const [x, y, w, foot] of list) {
    const side = (d: 1 | -1): Pt[] => { const p: Pt[] = [[x + d * w, y, 1]]; let k = 1; for (let v = y + 0.35; v < foot; v += 0.5 + 0.7 * r()) { const was = k; k = clamp(k - 0.24 * (r() - 0.25), 0.55, 1.02); p.push([x + d * w * was, v, 1], [x + d * w * k, v + 0.05, 1]); } p.push([x + d * w * k, foot, 1]); return p; };
    l.sheet([...side(-1).reverse(), ...side(1)], { paint: (px, py) => { const k = (py - y) / (foot - y) + 0.16 * (px - x) / w; return k < 0.35 ? mix3(hi, mid, clamp(k / 0.35, 0, 1)) : mix3(mid, lo, clamp((k - 0.35) / 0.65, 0, 1)); }, shade: SOFT, step: 0.3, fill: 0.6, line, hatch: Hatch.fall });
    for (let v = y + 0.6; v < foot - 0.5; v += 0.6 + 0.6 * r()) l.strip([[x - w * 0.8, v], [x, v + 0.06 * (r() - 0.5)], [x + w * 0.75, v - 0.03]], (t) => 0.025 * (0.4 + Math.sin(Math.PI * t)), { paint: '#6E6890', mat: Mat.sheet, line: 0, shade: null, step: 0.4 });
    moss(l, r, x - w - 0.03, x + w + 0.03, () => y, 0.34, ['#B5CC92', '#67907A'], { line, puff: 0, fringe: false });
    tuft(l, r, x + w * 0.4, y, { n: 5, h: 0.6, w: 0.04, paints: GRASS, shade: null });
  }
}

/** Somebody so large, and asleep for so long, that the map has it down as a hill. x: its nose; to the right as far as it is long. */
export function dreamer(l: LayerBuilder, r: Rng, x: number, y: number, len: number, h: number) {
  const X = (u: number) => x + u * len, Y = (v: number) => y - v * h, LIT = hex('#F4E3B8'), MID = hex('#BEA57E'), DIM = hex('#74676C'), GREEN = hex('#9CB468'), q = (u: number, v: number, c?: 1): Pt => [X(u), Y(v), c];
  const back: readonly (readonly [number, number])[] = [[-0.01, 0.14], [0.02, 0.2], [0.08, 0.3], [0.15, 0.44], [0.22, 0.64], [0.3, 0.72], [0.4, 0.9], [0.52, 1], [0.64, 0.97], [0.76, 0.88], [0.88, 0.68], [0.96, 0.36], [1, 0]], top = on(back.map(([u, v]): Pt => [X(u), Y(v)]));
  const fur = (off: number): Paint => (px, py) => { const k = clamp((py - top(px)) / Math.max(0.4, y - top(px)), 0, 1), u = (px - x) / len, v = clamp(0.95 - 0.95 * k - 0.16 * u + off, 0, 1), c = v > 0.5 ? mix3(MID, LIT, v * 2 - 1) : mix3(DIM, MID, v * 2); return mix3(c, GREEN, 0.62 * smooth(0.34, 0, k) * smooth(0.2, 0.34, u) * (0.6 + 0.4 * Math.sin(px * 1.3))); };
  const lie = (u: number, k: number, len_: number, w: number, off: number, shade: Shade | null) => { const a: [number, number] = [X(u), lerp(top(X(u)), y, k)], b = X(u) + len_, d = len_ * (0.16 + 0.95 * k); const yb = lerp(top(Math.min(b, X(1))), y, k) * 0.5 + (a[1] + d) * 0.5; l.strip([a, [a[0] + len_ * 0.5, lerp(a[1], yb, 0.42)], [b, yb]], (t) => w * Math.min(1, 0.35 + t * 2.6) * (1 - t ** 2.2) + 0.006, { paint: fur(off), step: len_ / 3, line: 0.25, shade }); };
  l.sheet([...back.slice(4).map(([u, v], i): Pt => q(u, v, i ? undefined : 1)), q(0.96, -0.1, 1), q(0.2, -0.1, 1)], { paint: fur(0), shade: SOFT, step: 0.5, fill: 1.2, depth: 1.1, line: 0.9, hatch: Hatch.slope, follow: top });
  const coat = (u0: number, u1: number, row: number, col: number, size: number, skip = (_u: number, _k: number) => false) => { for (let k = 0.92; k > 0.02; k -= row) for (let u = u0 + col * r(); u < u1; u += col * (0.7 + 0.6 * r())) { if (skip(u, k)) continue; const big = r(); lie(u, k + 0.03 * r(), size * (0.6 + 0.7 * r()), big < 0.5 ? 0.1 + 0.11 * r() : 0.045, big < 0.5 ? (r() - 0.6) * 0.2 : r() < 0.4 ? 0.08 : -0.3, big < 0.1 ? { dx: 0.04, dy: 0.06, soft: 0.1, alpha: 0.26 } : null); } };
  coat(0.24, 0.93, 0.14, 0.045, 2.1);
  // A hind foot, and the paw its chin lies on.
  for (const [u, w] of [[0.66, 0.16], [0.0, 0.2]] as const) l.sheet([q(u + w, 0.16), q(u + 0.04, 0.17), q(u - 0.015, 0.09), q(u - 0.02, 0), q(u + 0.02, -0.06), q(u + w, -0.06)], { paint: fur(0.5), shade: SOFT, step: 0.16, fill: 0.5, line: 0.6 });
  l.sheet([...back.slice(0, 6).map(([u, v], i): Pt => q(u, v + 0.01, i && i < 5 ? undefined : 1)), q(0.33, 0.5), q(0.3, 0.28), q(0.2, 0.16), q(0.1, 0.1), q(0.02, 0.06), q(-0.02, 0.09)], { paint: fur(0.1), shade: { dx: 0.14, dy: 0.1, soft: 0.5, alpha: 0.4 }, step: 0.16, fill: 0.5, depth: 1.1, line: 0.9 });
  coat(0.17, 0.3, 0.13, 0.02, 0.9, (u, k) => k > 0.76 || (u < 0.2 && k > 0.3));
  const ink = (p: Pt[], w: number, paint = '#3A3A4C') => l.strip(p, (t) => w * Math.sin(Math.PI * clamp(t, 0.05, 0.95)) ** 0.7, { paint, mat: Mat.sheet, line: 0, shade: null, step: 0.12 });
  ink([q(0.118, 0.3), q(0.135, 0.235), q(0.165, 0.225), q(0.192, 0.27)], 0.13); for (const u of [0.13, 0.146, 0.163, 0.178]) ink([q(u, 0.235), q(u - 0.009, 0.175)], 0.045);
  ink([q(0.112, 0.365), q(0.145, 0.4), q(0.18, 0.37)], 0.05, '#8A7866'); ink([q(-0.012, 0.155), q(0.006, 0.19), q(0.03, 0.165)], 0.14); ink([q(-0.012, 0.09), q(0.05, 0.115), q(0.1, 0.095), q(0.13, 0.135)], 0.07);
  // The ear, over the neck.
  l.sheet([q(0.215, 0.6), q(0.26, 0.63), q(0.33, 0.5), q(0.385, 0.34), q(0.37, 0.27), q(0.31, 0.32), q(0.25, 0.42)], { paint: fur(0.3), shade: { dx: 0.1, dy: 0.14, soft: 0.4, alpha: 0.42 }, step: 0.14, fill: 0.5, line: 0.7 });
  // The wood has moved in on its back.
  moss(l, r, X(0.32), X(0.86), top, 0.45, ['#B9C873', '#6C8E54'], { line: 0.9, puff: 0.1, fringe: false });
  for (const [u, s] of [[0.36, 1], [0.69, 1.1]] as const) fern(l, r, X(u), top(X(u)) + 0.1, s, ['#7FA35C', '#93B56A', '#5F8A54'], { fronds: 5, shade: null });
  const K: Wood = { light: '#D8C9A0', mid: '#8F8468', shade: '#5C5C54', deep: '#3A3A3C' };
  for (const [u, k] of [[0.46, 3.1], [0.6, 4.2], [0.78, 3.2]] as const) tree(l, r, X(u), top(X(u)) + 0.1, k, k * 0.36, K, ['#C6CE78', '#8BAA5C', '#55804E'], 4);
  caps(l, r, X(0.75), top(X(0.75)), 3, 0.45, '#D08A5A', '#EFE3C6');
}

/** Water in a hollow, seen from where one stands: far side small, near side wide. Everything on it has a depth of its own. at: world x and depth to a place here. */
export function mere(l: LayerBuilder, r: Rng, o: { x0: number; x1: number; z: number; at: (X: number, Y: number, par: number) => [number, number]; level: number; horizon: number }) {
  const { x0, x1, z: Z, at, level } = o, mid = (x0 + x1) / 2, half = (x1 - x0) / 2, par = (_x: number, y: number) => clamp((y - o.horizon) / (level - o.horizon), 0.3, 1), P = (z: number) => 1 / (1 + z);
  const shore = (k: number, lift = 0): Pt[] => { const p: Pt[] = []; for (let i = 0; i <= 44; i++) { const a = Math.PI + (i / 44) * Math.PI, c = Math.cos(a), s = -Math.sin(a), b = 1 + 0.05 * Math.sin(a * 5 + 1) + 0.035 * Math.sin(a * 11); p.push([...at(mid + c * half * k * b, level - lift, P(clamp(s * Z * k * b, 0, 2))), i % 44 ? undefined : 1]); } return p; };
  l.par = par;
  const bank = shore(1.14, 0), water = shore(1), dark = hex('#16343C'), pale = hex('#5F8E92'), far = at(mid, level, P(Z))[1];
  l.sheet([...bank, [bank.at(-1)![0], level + 0.5, 1], [bank[0]![0], level + 0.5, 1]], { paint: wash('#7E9A62', '#5C7A54', far, level), shade: { dx: 0, dy: -0.1, soft: 0.6, alpha: 0.24 }, step: 0.4, fill: 1.4, line: 0.5 });
  l.sheet([...water, [water.at(-1)![0], level + 0.5, 1], [water[0]![0], level + 0.5, 1]], { paint: (_x, y) => mix3(pale, dark, smooth(far, far + 0.6 * (level - far), y)), shade: { dx: 0, dy: -0.08, soft: 0.3, alpha: 0.44 }, step: 0.4, fill: 1, line: 0.6, hatch: Hatch.level });
  // What stands on the far side stands in it once more, and a few streaks of sky lie on it.
  for (let i = 0; i < 30; i++) { const z = Z * (0.12 + 0.8 * r()), w = half * Math.sqrt(1 - (z / Z) ** 2) * 0.86, X = mid + (r() * 2 - 1) * w, s = (0.8 + 2.4 * r()) * P(z), [a, b] = at(X, level, P(z)); l.strip([[a - s, b], [a, b + 0.02], [a + s, b - 0.01]], (t) => (0.03 + 0.05 * r()) * P(z) * Math.sin(Math.PI * clamp(t, 0.04, 0.96)), { paint: i % 3 ? '#8FB8B4' : '#CFE2D6', mat: Mat.brush, shade: null, step: s / 3 }); }
  l.par = null;
}
/** Scattered over the ground between two depths, the far ones first: each in its own place, so that the land turns when one walks by. */
export function scatter(l: LayerBuilder, r: Rng, p0: number, p1: number, n: number, x0: number, x1: number, at: (X: number, Y: number, par: number) => [number, number], put: (x: number, y: number, p: number, i: number) => void) {
  for (let i = 0; i < n; i++) { const p = p0 + (p1 - p0) * ((i + r()) / n), X = x0 + (x1 - x0) * ((i * 0.618 + 0.3 * r()) % 1); l.par = p; const [x, y] = at(X, 0, p); put(x, y, p, i); }
  l.par = null;
}
export const PEBBLE: Greys = [['#E3E2D6', '#9DAAA8'], ['#D2D6CC', '#8397A0'], ['#EFE6D0', '#B4AEA2']];
/** An arch of slate over the path: one goes under it, or over. x0..x1 is its flat top at y. */
export function arch(l: LayerBuilder, r: Rng, x0: number, x1: number, y: number, ground: (x: number) => number, line: number) {
  const a = x0 - 2, b = x1 + 2.2, top = on([[a, y + 3.6], [a + 0.7, y + 2.2], [a + 0.9, y + 0.7], [x0, y], [x1, y], [b - 0.9, y + 0.5], [b - 0.7, y + 1.9], [b, y + 3.3]].map(([p, q]): Pt => [p!, q!])), m = (x0 + x1) / 2, half = (x1 - x0) / 2 - 0.1;
  const foot = (x: number) => { const u = Math.abs(x - m) / half; return u < 1 ? y + 1.25 + 1.1 * u ** 4 + 0.12 * Math.sin(x * 3) : ground(x) + 0.5; };
  chalk(l, r, { x0: a, x1: b, top, foot, fold: 1.5, wander: 0.16, tones: HORN, beds: [y + 2.6], line: 0.6, shelf: 0, shade: { dx: 0.1, dy: 0.14, soft: 0.5, alpha: 0.38 } });
  turf(l, r, x0, x1, () => y, 0.36, wash('#B9C6A6', '#7E8E8C', y, y + 0.5), line); blades(l, r, x0 + 0.1, x1 - 0.1, () => y + 0.02, { gap: 0.22, h: 0.5, w: 0.035, paints: ['#8FA39C', '#B4C4B8', '#6C8088'], lean: -0.5 });
}
/** The smooth tree by the path, its bark worn by amber feet, and the branch that is wide enough to rest on. face: x of its side at a height. */
export function smoothTree(l: LayerBuilder, r: Rng, face: (y: number) => number, foot: number, branch: { x1: number; y: number }, line: number) {
  const GIANT: Wood = { light: '#F3DFB6', mid: '#CBA67C', shade: '#80695C', deep: '#44343A' }, sun = { x: -0.62, y: -0.78 }, w = (y: number) => 2.5 - 0.035 * (foot - y) + 1.5 * Math.exp((y - foot) / 1.1), x = face(branch.y), high = foot - 27;
  for (const [pts, a, b] of [[[[x + 1.2, foot - 17], [x + 3.6, foot - 20], [x + 7, foot - 21], [x + 10, foot - 23]], 0.5, 0.08], [[[x + 1, foot - 18.5], [x - 2, foot - 21], [x - 5.4, foot - 21.6], [x - 8, foot - 23.4]], 0.44, 0.07]] as const) limb(l, r, { pts: pts.map(([p, q]): Pt => [p, q]), w: [a, b], tones: GIANT, sun, line: 0.5 });
  stem(l, r, { left: (y) => face(Math.max(y, branch.y - 2)) - 0.9 * Math.exp((y - foot) / 0.5) * 0.4, right: (y) => face(Math.max(y, branch.y - 2)) + w(y), top: high, foot: foot + 0.3, tones: GIANT, sun: -0.66, flutes: 4, knots: [{ x: x + 1.3, y: foot - 4.6, s: 0.34 }, { x: x + 1.1, y: foot - 12.6, s: 0.28 }], show: [foot - 24, foot], line: 0.9 });
  limb(l, r, { pts: [[x + 1.2, branch.y], [(x + branch.x1) / 2 + 0.6, branch.y], [branch.x1, branch.y], [branch.x1 + 1.6, branch.y - 0.3], [branch.x1 + 2.6, branch.y - 1]], w: [0.5, 0.1], tones: GIANT, sun, flat: true, line, rings: 6, grown: 0.2, shade: { dx: 0.08, dy: 0.3, soft: 0.5, alpha: 0.32 } });
  moss(l, r, x + 2.5, branch.x1 - 0.1, () => branch.y, 0.3, ['#C0C866', '#7A9650'], { line, puff: 0 });
  for (const [u, v, a, n] of [[branch.x1 + 2.4, branch.y - 1.1, 1.7, 5], [x + 8.6, foot - 23, 4.2, 6], [x - 6.4, foot - 23.4, 4.4, 6], [x + 1.4, foot - 26, 6, 8]] as const) crown(l, r, u, v, a, a * 0.46, 0.5, ['#CDD274', '#86A850', '#426C46'], sun, { n, line: 0.35 });
  for (const [v, s] of [[3.2, 0.5], [6.4, 0.34], [8.1, 0.44]] as const) { const y = foot - v, e = face(y) + 0.5; l.sheet([[e - 0.2 * s, y - 2.2 * s], [e + 0.2 * s, y - 1.2 * s], [e + 0.5 * s, y], [e, y + 0.5 * s], [e - 0.45 * s, y], [e - 0.3 * s, y - 1.1 * s]], { paint: wash('#A8702F', '#E6B060', y - 2 * s, y + 0.5 * s), mat: Mat.ink, shade: null, step: 0.1, depth: 0.1, line: 0.5 }); }
}
/** Stones in the water that are flat enough to stand on, where the rules have them: x0..x1 at y. They widen down to the bed. */
export function steps(l: LayerBuilder, r: Rng, list: readonly { x0: number; x1: number; y: number }[], bed: (x: number) => number, line: number) {
  const [hi, mid, lo] = ['#E6E4D2', '#A3AEA0', '#4E6866'].map(hex) as [RGB, RGB, RGB];
  for (const { x0, x1, y } of list) {
    const w = x1 - x0, side = (x: number, d: 1 | -1): Pt[] => { const e = x + d * (0.3 + 0.14 * (bed(x) - y)), f = bed(e) + 0.12; return [[x, y, 1], [x + d * 0.16, y + 0.3], [x + d * 0.1, lerp(y, f, 0.3)], [x + d * (0.24 + 0.2 * r()), lerp(y, f, 0.46), 1], [x + d * (0.3 + 0.1 * (f - y)), lerp(y, f, 0.8)], [e, f, 1]]; }, foot = bed((x0 + x1) / 2);
    l.sheet([...side(x0, -1).reverse(), ...side(x1, 1)], { paint: (px, py) => { const k = clamp((py - y) / Math.max(1.6, foot - y) + 0.28 * (px - x0) / w, 0, 1); return k < 0.4 ? mix3(hi, mid, k / 0.4) : mix3(mid, lo, (k - 0.4) / 0.6); }, shade: { dx: 0.1, dy: 0.12, soft: 0.4, alpha: 0.4 }, step: 0.24, fill: 0.5, depth: 1.1, line, hatch: Hatch.cross });
    const c = x0 + w * (0.4 + 0.3 * r()); l.strip([[c, y + 0.35], [c + 0.16, lerp(y, foot, 0.35)], [c - 0.06, lerp(y, foot, 0.5)], [c + 0.1, lerp(y, foot, 0.7)]], (t) => 0.035 * (1 - t) + 0.01, { paint: '#56706C', mat: Mat.sheet, line: 0, shade: null, step: 0.3 });
    moss(l, r, x0 - 0.03, x1 + 0.03, () => y, 0.34, ['#BCD08A', '#6C9468'], { line, puff: 0, fringe: false }); tuft(l, r, x0 + w * 0.72, y, { n: 5, h: 0.6, w: 0.04, paints: GRASS, shade: null });
  }
}
/** Flowers far off: a drift of small dots, thinner towards its ends. */
export function drift(l: LayerBuilder, r: Rng, x: number, y: number, w: number, s: number, paints: readonly string[]) {
  for (let i = 0; i < 9; i++) { const u = (r() + r() - 1) * w, v = y + (r() - 0.5) * w * 0.16, k = s * (0.6 + 0.7 * r()); l.strip([[x + u - k, v], [x + u + k, v]], (t) => k * 0.9 * Math.sin(Math.PI * clamp(t, 0.1, 0.9)), { paint: paints[i % paints.length]!, mat: Mat.sheet, line: 0.2, shade: null, step: k }); }
}
