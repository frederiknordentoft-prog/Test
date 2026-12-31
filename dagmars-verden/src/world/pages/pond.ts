import { clamp, smooth } from '../../core/math';
import { hex } from '../../core/palette';
import { rng, type Rng } from '../../core/rng';
import type { PageDef } from '../../sim/page';
import { Hatch, INK, LayerBuilder, Mat, mix3, wash, type Shade } from '../builder';
import { reed, tuft } from '../flora';
import { bank } from '../foreground';
import { caps, column, crozier, fern, foliage, limb, litter, moss, twig, type Wood } from '../forest';
import type { Pt } from '../geom';
import { shaft } from '../heaven';
import { blocks, on, pocket, roots, slab, slopeStrokes, strata, type Block } from '../land';
import { rock, type Greys } from '../rock';
import type { LayerDef, Mover, Scene } from '../scene';
import { water } from '../sea';
import { well } from '../well';
import type { Place } from '../places';

const ANCHOR = { x: 30, y: -5 }, FAR = -2.7, SUN = -0.45;
const MIST = '#D8E0C4';
const DIM: Wood = { light: '#7F9A6C', mid: '#456B55', shade: '#24473B', deep: '#142E27' };
const ALDER: Wood = { light: '#878C6E', mid: '#49594B', shade: '#213730', deep: '#0D1A17' };
const FERN = ['#557F4A', '#739A50', '#3E6B45', '#93AE5E'], SHADY = ['#37614A', '#4C7853', '#2C5343'], WET: Greys = [['#93A08A', '#4A5F55'], ['#7E8F80', '#3C544B'], ['#A3A588', '#566558']];
const haze: Shade = { dx: 0.1, dy: 0.1, soft: 0.6, alpha: 0.12 };

/** A trunk too far away to have bark: light down one side, dark down the other. */
function pole(l: LayerBuilder, r: Rng, x: number, w: number, foot: number, lean: number, tones: [string, string], shade: Shade | null, sink = 0) {
  const a: Pt[] = [], b: Pt[] = [], [hi, lo, into] = [hex(tones[0]), hex(tones[1]), hex(MIST)], ph = r() * 6, mid = (y: number) => x + lean * ((foot - y) / 22) ** 2 + 0.2 * w * Math.sin(y * 0.5 + ph), half = (y: number) => w * (1 - 0.018 * (foot - y) + 0.9 * Math.exp((y - foot) / (1.4 * w)));
  for (let y = foot; y > -22; y -= y > foot - 2.5 * w ? w * 0.6 : 2.2) { a.push([mid(y) - half(y), y]); b.unshift([mid(y) + half(y), y]); }
  a[0]![2] = a[a.length - 1]![2] = b[0]![2] = b[b.length - 1]![2] = 1;
  l.sheet([...a, ...b], { paint: (px, y) => mix3(mix3(hi, lo, smooth(-0.7, 0.9, (px - mid(y)) / half(y))), into, sink * smooth(foot - 4.5, foot, y)), shade, step: 0.55, depth: 0.1, line: 0.2, hatch: Hatch.fall });
}
/** What stands on the far side of still water stands in it once more, upside down and in pieces. */
function reflect(l: LayerBuilder, r: Rng, x: number, y0: number, y1: number, w: number, paint: string, lean = 0) {
  for (let y = y0; y < y1; y += 0.09 + 0.10 * r()) {
    const k = (y - y0) / (y1 - y0), half = w * (0.8 + 0.7 * k) * (0.6 + 0.6 * r()), at = x + lean * (y - y0) + (r() - 0.5) * w * (0.3 + k);
    l.strip([[at - half, y], [at, y + 0.015], [at + half, y - 0.01]], (t) => (0.035 + 0.03 * k) * (1 - 0.6 * k) * Math.sin(Math.PI * clamp(t, 0.03, 0.97)), { paint, mat: Mat.brush, drift: 0.12 + 0.2 * k, shade: null, step: 0.4 });
  }
}
function fog(l: LayerBuilder, r: Rng, x0: number, x1: number, y: number, h: number, n: number) {
  for (let i = 0; i < n; i++) { const x = x0 + ((x1 - x0) * (i + r() * 0.8)) / n, w = (x1 - x0) / n * (0.8 + 0.7 * r()), b = h * (0.7 + 0.6 * r()), q = y + (r() - 0.5) * h; l.sheet([[x - w, q], [x - w * 0.4, q - b * 0.8], [x + w * 0.3, q - b * 0.55], [x + w, q + b * 0.1], [x + w * 0.3, q + b * 0.6], [x - w * 0.5, q + b * 0.5]], { paint: MIST, mat: Mat.mist, shade: null, depth: 1.1, fill: 0.7, step: 0.4, drift: 0.4 }); }
}
/**
 * The roof of the forest, from below: curtains of leaves one behind the other, each in heavy clumps, its whole lower rim cut into leaf tips.
 * y: how far down it hangs. s: width of a clump. paints: at the rim, where the light comes through, and in its dark, furthest curtain first.
 */
function canopy(l: LayerBuilder, r: Rng, x0: number, x1: number, y: (x: number) => number, s: number, tip: number, paints: readonly [string, string][]) {
  paints.forEach(([rim, dark], row) => {
    const p: Pt[] = [], edge: Pt[] = [], [hi, lo] = [hex(rim), hex(dark)], low = (x: number) => y(x) + (row - 0.5 * (paints.length - 1)) * s * 0.6;
    for (let x = x0; x < x1;) {
      const w = s * (0.55 + 0.9 * r() * r() + 0.2 * r()), h = w * (0.35 + 0.35 * r()), n = Math.max(4, Math.round(w / (tip * 0.62)));
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / n, a = Math.PI * u, bx = x + w * u, by = low(bx) + h * Math.sin(a) ** 0.6, out = tip * (0.5 + 0.9 * r()), d = Math.PI / 2 + (0.5 - u) * 1.9 + (r() - 0.5) * 0.9;
        p.push([bx - tip * 0.2, by - tip * 0.15, 1], [bx + Math.cos(d) * out * 0.5 + tip * 0.12, by + Math.sin(d) * out * 0.45], [bx + Math.cos(d) * out, by + Math.sin(d) * out, 1]);
      }
      edge.push([x + w * 0.5, low(x + w * 0.5) + h * 0.8], [x + w, low(x + w) + 0.3]);
      x += w;
    }
    l.beam(edge, () => 1.1, () => [0, 0, 0.3], Mat.shadow);
    l.sheet([[x0, -30, 1], [x1, -30, 1], ...p.reverse()], { paint: (px, py) => mix3(lo, hi, smooth(-3.4, 0.6, py - low(px))), shade: null, step: tip * 0.55, depth: 0.24, fill: 1.1, hatch: Hatch.cross });
    // Leaves that are lighter than those behind them, in drifts.
    for (let i = 0; i < (x1 - x0) * 1.5; i++) {
      const px = x0 + r() * (x1 - x0), py = low(px) + 0.5 - 2.6 * r() * r(), a = 0.5 + r() * 1.9, q = tip * (0.7 + 0.7 * r());
      for (let n = 0; n < 4; n++) { const bx = px + (r() - 0.5) * tip * 3, b = py + (r() - 0.5) * tip * 1.6; l.strip([[bx, b], [bx + Math.cos(a) * q * 0.5, b + Math.sin(a) * q * 0.5], [bx + Math.cos(a) * q, b + Math.sin(a) * q]], (t) => q * 0.24 * Math.sin(Math.PI * clamp(0.05 + 0.92 * t, 0, 1)), { paint: () => mix3(lo, hi, 0.75 + 0.55 * smooth(-2.4, 0.4, py - low(px))), shade: null, step: q / 2.5 }); }
    }
  });
}

const LEAF = ['#6F8F4F', '#527746', '#8DA65C', '#3D6444'];
const REED = { stem: '#A7AA74', leaf: '#7D9A66', leaf2: '#9FB273', plume: '#948C68', plume2: '#B5AC82' };
/** Bulrush: stiff blades, and the brown heads that stand all winter. */
function rushes(l: LayerBuilder, r: Rng, x: number, y: number, n: number, h: number, paints: readonly string[], shade: Shade | null = null) {
  tuft(l, r, x, y, { n: n * 2, h, spread: 0.42, w: 0.05 * Math.sqrt(h), lean: 0.08, paints, shade, wilt: 0.35 });
  for (let i = 0; i < n * 0.5; i++) {
    const px = x + (r() - 0.5) * n * 0.12, hh = h * (0.8 + 0.35 * r()), tx = px + (r() - 0.35) * 0.18 * hh, bend = { x, y, height: h, flex: 0.1, wilt: 0.3 };
    l.strip([[px, y + 0.1], [px + (tx - px) * 0.4, y - hh * 0.5], [tx, y - hh]], () => 0.018 * Math.sqrt(h), { paint: paints[0]!, bend, shade: null, step: hh / 6 });
    l.strip([[tx - 0.01, y - hh * 0.98], [tx, y - hh * 0.98 - 0.42], [tx + 0.01, y - hh * 0.98 - 0.62]], (t) => (t < 0.7 ? 0.075 * Math.min(1, t * 9 + 0.4) : 0.012) * Math.sqrt(h) * 0.62, { paint: '#5A4532', bend, shade, step: 0.07, line: 0.4 });
  }
}
/** Pads that lie on the water, seen from low down, some with a flower. */
function lilies(l: LayerBuilder, r: Rng, y: number, list: readonly (readonly [x: number, s: number, flower?: number])[], paints: readonly string[], squash = 0.17) {
  const rocks = { drift: 0.12, seed: 0.3 };
  for (const [x, s, flower] of list) {
    const a0 = r() * 6.28, p: Pt[] = [[x, y, 1]];
    for (let i = 0; i <= 12; i++) { const a = a0 + 0.28 + (i / 12) * 5.75, k = s * (0.94 + 0.09 * r()); p.push([x + Math.cos(a) * k, y + Math.sin(a) * k * squash, i === 0 || i === 12 ? 1 : undefined]); }
    l.sheet(p, { paint: paints[Math.floor(r() * paints.length)]!, shade: { dx: 0.02, dy: 0.05, soft: 0.1, alpha: 0.4 }, step: 0.08, depth: 0.1, line: 0.5, hatch: Hatch.level, ...rocks });
    for (const a of [-0.5, 0.5, 2.4, 3.6]) l.strip([[x, y], [x + Math.cos(a) * s * 0.8, y + Math.sin(a) * s * 0.8 * squash]], (t) => 0.012 * (1 - t), { paint: '#D3DE9C', mat: Mat.brush, shade: null, step: 0.2, ...rocks });
    if (!flower) continue;
    const fx = x + s * 0.35, f = flower;
    for (let i = 0; i < 11; i++) { const k = i / 10, a = -Math.PI * (i % 2 ? 0.08 + 0.84 * k : 0.2 + 0.6 * k), len = f * (i % 2 ? 1 : 0.8), tx = fx + Math.cos(a) * len, ty = y - 0.03 + Math.sin(a) * len * 0.72; l.strip([[fx, y - 0.01], [(fx + tx) / 2 + Math.cos(a) * 0.04, (y + ty) / 2], [tx, ty]], (t) => f * 0.17 * Math.sin(Math.PI * clamp(0.1 + 0.88 * t, 0, 1)), { paint: i % 2 ? '#F1EDDC' : '#FFFDF2', shade: null, step: 0.05, line: 0.4, ...rocks }); }
    l.strip([[fx - f * 0.16, y - f * 0.2], [fx + f * 0.16, y - f * 0.22]], () => f * 0.09, { paint: '#E7C765', shade: null, step: 0.05, ...rocks });
  }
}

/** The other side: trees behind trees until there is only light. */
function yonder(): [LayerBuilder, LayerBuilder] {
  const a = new LayerBuilder(0.2), b = new LayerBuilder(0.25), r = rng(12);
  for (let x = 6; x < 56; x += 0.9 + r() * 1.7) pole(a, r, x, 0.16 + 0.22 * r() * r(), FAR + 0.4, (r() - 0.5) * 1.6, ['#C6D3AE', '#A5BC9A'], null);
  canopy(a, r, 4, 58, (x) => -13.2 - 1.6 * Math.sin(x * 0.4), 3, 0.24, [['#C0D0A4', '#A2BA93'], ['#ABC094', '#86A684']]);
  fog(b, r, 4, 58, FAR - 0.9, 1.0, 7);
  for (const [x, w] of [[8.5, 0.42], [11.6, 0.26], [14.2, 0.55], [17.9, 0.3], [21.3, 0.44], [23.4, 0.22], [26.2, 0.34], [40.2, 0.3], [42.1, 0.5], [45.7, 0.28], [47.6, 0.6], [51.4, 0.36], [54, 0.5]] as const) pole(b, r, x, w, FAR + 0.15, (r() - 0.5) * 2, ['#A8BE93', '#6F9680'], haze, 0.6);
  const shore: Pt[] = [[-8, FAR - 0.7], [4, FAR - 0.55], [13, FAR - 0.35], [22, FAR - 0.22], [31, FAR - 0.12], [38, FAR - 0.2], [46, FAR - 0.45], [56, FAR - 0.6], [70, FAR - 0.8]];
  b.sheet(slab(shore, 1), { paint: wash('#A5BE88', '#7F9F7A', FAR - 0.8, FAR), shade: haze, step: 0.3, depth: 0.55, line: 0.2 });
  for (let i = 0; i < 26; i++) { const x = 2 + i * 2.1 + r(); if (x > 27 && x < 39) continue; foliage(b, r, x, on(shore)(x) - 0.1, 0.5 + 0.6 * r(), 0.3 + 0.35 * r(), 0.16, wash('#A9C286', '#7F9F78', FAR - 0.9, FAR), { shade: null }); }
  fog(b, r, 6, 56, FAR - 0.25, 0.42, 8);
  return [a, b];
}
function lake(): LayerDef[] {
  const [a, b, c, d] = [0.2, 0.25, 0.35, 0.4].map((k) => new LayerBuilder(k)) as [LayerBuilder, LayerBuilder, LayerBuilder, LayerBuilder], r = rng(41), gleam = { x: 33, spread: 3.4, color: '#F7F6DC' };
  const near: Shade = { dx: 0.06, dy: -0.1, soft: 0.4, alpha: 0.18 };
  water(a, r, -10, 74, { y: FAR, amp: 0.008, len: 6, top: '#BFD0A4', low: '#8FB094', glint: '#DDE6C2', drift: 0.12, deep: 5 }, gleam, null);
  for (const [x, w] of [[14.2, 0.5], [21.3, 0.4], [26.2, 0.3], [42.1, 0.45], [47.6, 0.55], [17.9, 0.28], [45.7, 0.25], [51.4, 0.32], [11.6, 0.25]] as const) reflect(a, r, x, FAR + 0.06, FAR + 1.1, w, '#7E9F80');
  water(b, r, -10, 74, { y: FAR + 0.72, amp: 0.02, len: 5, top: '#86A98C', low: '#5F8C76', glint: '#BCD0A8', drift: 0.18, deep: 6 }, { ...gleam, spread: 4 }, near);
  for (const [x, w] of [[12.6, 0.9], [18.8, 0.6], [44.4, 0.95], [50.6, 0.7]] as const) reflect(b, r, x, FAR + 0.8, FAR + 2, w, '#3F6B56');
  water(c, r, -12, 78, { y: FAR + 1.55, amp: 0.03, len: 4.4, top: '#527E69', low: '#2F5A4B', glint: '#9DBB94', drift: 0.26, deep: 7 }, { ...gleam, x: 33.5, spread: 4.6 }, near);
  for (const [x, w] of [[9, 1.6], [48.5, 1.9], [20.5, 0.5]] as const) reflect(c, r, x, FAR + 1.6, FAR + 3, w, '#25493D');
  lilies(c, r, FAR + 1.9, [[37.6, 0.42], [38.7, 0.5, 0.2], [40.1, 0.36], [21.6, 0.4], [22.9, 0.5]], ['#7FA468', '#94B474'], 0.12);
  water(d, r, -14, 84, { y: FAR + 2.5, amp: 0.03, len: 4, top: '#335F50', low: '#1B3F34', glint: '#7FA586', drift: 0.34, deep: 8 }, { ...gleam, x: 34, spread: 5 }, near);
  lilies(d, r, FAR + 2.85, [[36.4, 0.55], [38, 0.7, 0.3], [39.4, 0.5], [26.2, 0.6, 0.27], [27.5, 0.45], [24.8, 0.5]], ['#6F9A5C', '#8DB06A', '#5C8A58'], 0.13);
  return [{ paper: a, par: 0.16, thick: 0.03, haze: 0.14, soft: 1.5, tone: [0.56, 0.90] }, { paper: b, par: 0.28, thick: 0.03, haze: 0.08, soft: 1.3, tone: [0.50, 0.84] }, { paper: c, par: 0.46, thick: 0.03, haze: 0.03, soft: 1.1, tone: [0.44, 0.80] }, { paper: d, par: 0.7, thick: 0.03, tone: [0.38, 0.76] }];
}
/** Trees that stand in the water's edge half way out, seen through the damp. */
function middle(): LayerBuilder {
  const l = new LayerBuilder(0.3), r = rng(23), y = FAR + 0.95;
  for (const [x, w, foot] of [[12.6, 0.85, y + 0.1], [18.8, 0.5, y - 0.2], [44.4, 0.95, y + 0.1], [50.6, 0.62, y - 0.1], [56.5, 0.9, y]] as const) {
    pole(l, r, x, w, foot, (r() - 0.5) * 3, ['#93AE82', '#486F5E'], { ...haze, alpha: 0.2 }, 0.4);
    for (let k = 0; k < 7; k++) { const u = -0.6 + 0.2 * k, y0 = -11 + 7 * r(); l.strip([[x + u * w, y0], [x + u * w * 1.04, y0 + 1.6], [x + u * w * 1.15, y0 + 2.6 + 2 * r()]], (t) => 0.05 * w * Math.sin(Math.PI * clamp(t, 0.03, 0.97)), { paint: '#416654', mat: Mat.sheet, line: 0, shade: null, step: 0.6 }); }
    l.sheet([[x - w * 3.4, foot + 0.12], [x - w * 1.8, foot - 0.22], [x, foot - 0.34], [x + w * 2, foot - 0.2], [x + w * 3.6, foot + 0.12], [x, foot + 0.24]], { paint: wash('#8FAE72', '#5F8462', foot - 0.4, foot + 0.2), shade: haze, step: 0.16, depth: 0.55, line: 0.3 });
    for (const d of [-2.2, -1.2, 1.5, 2.6]) fern(l, r, x + d * w, foot - 0.05, 0.6 + 0.35 * r(), ['#86A870', '#6E9668'], { fronds: 5, shade: null });
  }
  canopy(l, r, -4, 64, (x) => -11.8 - 2.6 * Math.exp(-(((x - 32) / 9) ** 2)) - 0.8 * Math.sin(x * 0.7), 3.2, 0.3, [['#A0B684', '#6C9070'], ['#7F9E70', '#4C7560']]);
  return l;
}
const GIANTS = [[8.4, 1.9], [49.4, 2.2], [61.5, 1.9]] as const;
/** The big ones. Nobody has ever seen the top of them. */
function great(): LayerBuilder {
  const l = new LayerBuilder(0.4), r = rng(37), y = 0.3;
  for (const [x, w] of GIANTS) {
    column(l, r, { x, w, foot: y + 1, top: -26, lean: (x < 30 ? 1 : -1) * 1.6, flare: 1.0, ridges: 11, cracks: 9, tones: DIM, sun: SUN, line: 0.4, show: [-15, y], knots: [{ x: x + 0.4, y: -7.4, s: 0.34 }], sink: { from: -3.2, to: 0.4, into: '#8FAE80', most: 0.35 } });
    for (const d of [-1, 1]) limb(l, r, { pts: [[x + d * w * 0.8, -12.6 - r() * 2], [x + d * (w + 1.6), -13.6 - r()], [x + d * (w + 4), -13.9 - r() * 1.4], [x + d * (w + 6.5), -14.8 - r()]], w: [0.4, 0.08], tones: DIM, sun: { x: -0.4, y: -0.9 } });
  }
  const rim = (x: number) => -13.4 - 4.6 * Math.exp(-(((x - 31) / 10) ** 2)) - 0.9 * Math.sin(x * 0.55 + 1);
  // Boughs let down into the light. They come out of the leaves, so the leaves are laid over them.
  for (const [x, d, n] of [[13.4, 1, 11], [18.6, 1, 13], [46.4, -1, 12], [40.6, -1, 13]] as const) {
    const y = rim(x) - 1.2, q: Pt[] = [[x, y], [x + d * 1.3, y + 1.1], [x + d * 2.5, y + 2.7], [x + d * 3.2, y + 4.8]];
    twig(l, r, q, 0.42, n * 2, LEAF, '#24433A', { shade: null });
    for (const k of [1, 2]) twig(l, r, [q[k]!, [q[k]![0] + d * 0.3, q[k]![1] + 1.1], [q[k]![0] + d * 0.4, q[k]![1] + 2.3]], 0.38, n, LEAF, '#24433A', { shade: null });
  }
  canopy(l, r, 0, 68, rim, 3.4, 0.36, [['#6F9058', '#325A48'], ['#4C7349', '#214639'], ['#335A42', '#15332B']]);
  return l;
}
const EDGE: Pt[] = [[-16, -2.0], [-8, -1.7], [0, -1.2], [7, -0.9], [13, -0.55], [18, -0.1], [21.5, 0.6], [24, 1.8], [30, 3], [38, 3], [42, 1.8], [44.5, 0.4], [48, -0.6], [55, -1.2], [64, -1.8], [82, -2.8]];
/** The bank behind the path, and where it lets the lake in. */
function shoreline(): LayerBuilder {
  const l = new LayerBuilder(0.5), r = rng(51), top = on(EDGE);
  for (const [x, n, h] of [[20.4, 7, 2.7], [19.2, 6, 2.2], [44.8, 7, 2.9], [46.2, 6, 2.3]] as const) rushes(l, r, x, top(x) + 0.35, n, h, ['#7F9C62', '#9CB472', '#64865A']);
  for (let i = 0; i < 4; i++) reed(l, r, 17 + i * 0.6 + r() * 0.3, top(17.6) + 0.3, { h: 3.8 + r(), lean: 0.5 + r() * 0.6, ...REED });
  l.sheet(slab(EDGE), { paint: wash('#6C8A53', '#2A4A3A', -1.6, 1.8), shade: { dx: 0.1, dy: -0.06, soft: 0.6, alpha: 0.28 }, step: 0.3, hatch: Hatch.slope, follow: top });
  slopeStrokes(l, r, top, -14, 20, 30, 1.0, ['#87A05E', '#416847', '#A3B56F']); slopeStrokes(l, r, top, 46, 80, 28, 1.0, ['#87A05E', '#416847', '#A3B56F']);
  for (const [a, b] of [[-13, 18], [47, 78]] as const) for (let x = a; x < b; x += 1.7 + r() * 2) fern(l, r, x, top(x) + 0.12, 1.0 + 0.9 * r(), r() < 0.45 ? FERN : SHADY, { fronds: 5, shade: null });
  return l;
}
/** Alders with their feet in the lake: the roots go through the surface and on down. */
function alders(page: PageDef): LayerBuilder {
  const l = new LayerBuilder(0.6), r = rng(71), z = page.zones.find((q) => q.kind === 'water')!.rect, bed = on(blocks(page.ground)[0]!.pts), sun = { x: -0.4, y: -0.9 };
  /** Several stems from one stool, as alders grow; d: which way it leans out over the water. */
  const tree = (x: number, d: 1 | -1) => {
    const foot = z.y0 - 0.1;
    for (const [dx, w, lean, top] of [[-0.75, 0.3, -6, -34], [0.7, 0.34, 7.4, -34], [0, 0.56, 1.4, -34]] as const)
      column(l, r, { x: x + dx * d, w, foot: foot - (dx ? 0.9 : 0), top, lean: lean * d, flare: dx ? 0.35 : 0.7, ridges: dx ? 4 : 8, cracks: dx ? 3 : 9, tones: ALDER, sun: SUN, line: 0.7, show: [-17, foot], knots: dx ? [] : [{ x: x - 0.12, y: -5.3, s: 0.2 }] });
    // The stool parts into roots high up, each of them a piece of the trunk that goes on down.
    for (const [dx, reach, k] of [[0.1, 0.25, 0.2], [-1.3, -2.7, 0.2], [1.6, 3.6, 0.23], [-0.55, -0.8, 0.26], [0.65, 1.1, 0.28], [-1.05, -1.7, 0.3], [1.2, 2.2, 0.31]] as const) {
      const ex = x + reach * d, ey = Math.max(bed(ex) + 0.35, z.y0 + 0.6);
      limb(l, r, { pts: [[x + dx * d * 0.22, foot - 2.6], [x + dx * d * 0.4, foot - 1.3], [x + dx * d * 0.9, foot - 0.35], [x + reach * d * 0.74, foot + (ey - foot) * 0.42], [x + reach * d * 0.9, foot + (ey - foot) * 0.75], [ex, ey]], w: [k, 0.045], tones: ALDER, sun, rings: 2, grown: 0.22 });
    }
    // Nothing grows low on the side towards the lake: there one looks out.
    for (const [y, len, up, s] of [[-9.6, 2.6, 1.1, -1], [-10.9, 5.4, 0.5, 1], [-13.2, 4.4, 0.9, -1], [-14.6, 6.2, 0.4, 1]] as const) {
      const e = d * s, k0 = (foot - y) / 34, mid = x + 1.4 * d * k0 * k0, q: Pt[] = [[mid, y + 0.25], [mid + e * len * 0.35, y - up], [mid + e * len * 0.72, y - up * 0.6], [mid + e * len, y + 0.9]];
      limb(l, r, { pts: q, w: [0.16, 0.03], tones: ALDER, sun, grown: 0.22 });
      for (let k = 0; k < 6; k++) { const t = 0.3 + 0.14 * k, i = Math.min(2, Math.floor(t * 3)), u = t * 3 - i, px = q[i]![0] + (q[i + 1]![0] - q[i]![0]) * u, py = q[i]![1] + (q[i + 1]![1] - q[i]![1]) * u, g = k % 3 === 1 ? -1 : 1; twig(l, r, [[px, py], [px + e * 0.55, py + g * 0.35], [px + e * (0.9 + 0.5 * r()), py + g * (0.7 + 0.6 * r()) + 0.15]], 0.34, 7, LEAF, '#33463A', { shade: null, bare: 0.25 }); }
    }
  };
  tree(z.x0 + 1.7, 1); tree(z.x1 - 1.5, -1);
  // Weed that has never been dry: it stands behind whoever comes along the bottom, and lies over the way the water runs.
  const way = Math.sign(page.zones.find((q) => q.kind === 'water')!.current);
  for (let x = z.x0 + 3.6; x < z.x1 - 2; x += 0.9 + r() * 1.9) for (let i = 0, n = 3 + Math.floor(3 * r()); i < n; i++) {
    const px = x + 0.5 * (r() - 0.5), y = bed(px) + 0.3, up = (y - z.y0) * (0.14 + 0.42 * r()), len = way * (0.8 + up) * (0.8 + 1.1 * r()), wave = 0.16 * (r() - 0.3) + 0.1;
    l.strip([[px, y], [px + len * 0.1, y - up * 0.55], [px + len * 0.34, y - up * 0.88], [px + len * 0.6, y - up * 0.92 + wave], [px + len * 0.82, y - up - wave * 0.4], [px + len * 1.05, y - up * 1.05 + wave]], (t) => (0.04 + 0.025 * (i % 3)) * Math.min(1, 0.4 + 3 * t) * (1 - t) ** 0.6 + 0.006, { paint: ['#4E7A55', '#6B9660', '#3A6350'][i % 3]!, bend: { x: px, y, height: up, flex: 0.1, wilt: 0 }, shade: null, step: 0.2 });
  }
  return l;
}

/** The antlers of a giant deer, wide as a room, with the skull between them. */
function antlers(l: LayerBuilder, x: number, y: number, s: number) {
  const bone = wash('#A29E7E', '#686A54', y - 2 * s, y + 0.8 * s), shade: Shade = { dx: 0.05, dy: 0.1, soft: 0.14, alpha: 0.4 }, at = (u: number, v: number, c?: 1): Pt => [x + (u - v * 0.22) * s, y + (v + u * 0.22) * s, c];
  for (const d of [-1, 1] as const) {
    l.sheet([at(d * 0.14, -0.28, 1), at(d * 0.7, -0.5), at(d * 1.25, -0.62), at(d * 1.5, -1.15, 1), at(d * 1.62, -0.78), at(d * 1.95, -1.5, 1), at(d * 2.02, -0.92), at(d * 2.5, -1.62, 1), at(d * 2.42, -0.92), at(d * 2.98, -1.38, 1), at(d * 2.74, -0.72), at(d * 3.12, -0.72, 1), at(d * 2.5, -0.36), at(d * 1.9, -0.2), at(d * 1.3, -0.32), at(d * 0.7, -0.26), at(d * 0.18, -0.08, 1)], { paint: bone, shade, step: 0.09, depth: 0.24, line: 0.6 });
    l.sheet([at(d * 0.42, -0.36, 1), at(d * 0.62, -0.72), at(d * 0.98, -1.0, 1), at(d * 0.78, -0.62), at(d * 0.66, -0.4, 1)], { paint: bone, shade: null, step: 0.09, depth: 0.1, line: 0.5 });
    for (const k of [0, 1, 2]) l.strip([at(d * 1.3, -0.45 + 0.04 * k), at(d * 1.9, -0.5 + 0.1 * k), at(d * (2.3 + 0.1 * k), -0.75 + 0.16 * k)], (t) => 0.02 * s * (1 - t), { paint: '#6F6E54', mat: Mat.brush, shade: null, step: 0.2 });
  }
  l.sheet([at(-0.24, -0.34), at(0, -0.42), at(0.24, -0.34), at(0.3, 0), at(0.17, 0.5), at(0.14, 1.0), at(0, 1.12), at(-0.14, 1.0), at(-0.17, 0.5), at(-0.3, 0)], { paint: bone, shade, step: 0.08, depth: 0.24, line: 0.6 });
  for (const d of [-1, 1]) l.sheet([at(d * 0.13, 0.02), at(d * 0.25, 0.04), at(d * 0.22, 0.24), at(d * 0.14, 0.2)], { paint: '#2B322A', shade: null, step: 0.05, depth: 0.1, line: 0.3 });
}

function ground(b: Block, page: PageDef): LayerBuilder {
  const l = new LayerBuilder(1), r = rng(5), top = on(b.pts), z = page.zones.find((q) => q.kind === 'water')!.rect, wet = (x: number, y: number) => smooth(z.y0 - 0.1, z.y0 + 1.6, top(x)) * smooth(-0.5, 1, y - z.y0 + 1);
  const [soil, dark, mud] = [hex('#7A7A56'), hex('#2E3B32'), hex('#56604A')];
  l.sheet(slab(b.pts), { paint: (x, y) => mix3(mix3(soil, dark, smooth(0.1, 2.8, y - top(x))), mix3(mud, dark, smooth(0, 2.4, y - top(x))), wet(x, y)), shade: { dx: 0.1, dy: -0.06, soft: 0.6, alpha: 0.30 }, step: 0.25, fill: 0.9, line: INK, hatch: Hatch.slope, follow: top });
  strata(l, b, top, [
    { k: 1.9, amp: 0.4, f: 0.21, paint: wash('#4C5140', '#38423A', 1.2, 8) }, { k: 3.4, amp: 0.45, f: 0.19, paint: wash('#3A443A', '#29342E', 3, 10) }, { k: 5.2, amp: 0.55, f: 0.15, paint: wash('#2C3831', '#1B2622', 5, 14) },
  ]);
  // The bog keeps things. A tree that fell before anybody was there to hear it, and what a deer once carried on its head.
  const OAK: Wood = { light: '#6D6A4E', mid: '#474B3B', shade: '#2A332C', deep: '#121B18' }, low = (z.x0 + z.x1) / 2, sun = { x: -0.4, y: -0.9 };
  limb(l, r, { pts: [[low - 15, 6.4], [low - 10.5, 7.7], [low - 6, 8.9], [low - 2.4, 9.5]], w: [0.8, 0.45], tones: OAK, sun, rings: 9, line: 0.5 });
  for (const [x, y, dx, dy, k] of [[low - 14.6, 6.4, -1.6, -1.3, 0.3], [low - 14.8, 6.7, -2.4, 0.3, 0.26], [low - 14.4, 7, -1.4, 1.5, 0.24], [low - 8, 8.2, 1.3, -1.1, 0.2]] as const) limb(l, r, { pts: [[x, y], [x + dx * 0.5, y + dy * 0.35], [x + dx, y + dy]], w: [k, 0.04], tones: OAK, sun, line: 0.4 });
  antlers(l, low + 6.2, 9.7, 1.5);
  for (const [x, y, a, h] of [[low + 13.5, 6.2, 1.1, 0.8], [low + 15.2, 6.9, 0.6, 0.42], [low - 19, 5.4, 0.9, 0.6], [low + 1.2, 11.2, 1.5, 1], [low + 3, 11.9, 0.7, 0.5], [low - 9.4, 11.4, 1.0, 0.7]] as const) rock(l, r, x, y, a, h, [['#6E7A68', '#33433A'], ['#7C8268', '#3A463A']], { line: 0.4 });
  const cool = ['#8B9A82', '#66786B', '#A3A784', '#51655B'];
  for (const [x, d, w] of [[2.5, 2.4, 1.1], [11.8, 2.9, 0.8], [18, 2.2, 1.0], [28.2, 1.6, 1.2], [37.6, 1.8, 1.0], [48.6, 2.5, 1.2], [56.5, 2.8, 0.8], [63, 2.3, 1.2]] as const) pocket(l, r, x, top(x) + d, w, cool);
  for (const [x, h] of [[-3, 1.9], [4.6, 1.6], [9.4, 1.9], [15.2, 1.5], [20.8, 1.7], [45.2, 1.8], [54.4, 1.7], [59.5, 1.9]] as const) roots(l, r, x, top(x) + 0.3, h, '#8C8762');
  // Silt, laid down in thin tongues on the bottom.
  for (let i = 0; i < 16; i++) { const x = z.x0 + 1.5 + r() * (z.x1 - z.x0 - 5), w = 1.2 + 2 * r(), k = 0.14 + 0.5 * r() * r(); l.strip([[x, top(x) + k], [x + w / 2, top(x + w / 2) + k], [x + w, top(x + w) + k]], (t) => 0.05 * Math.sin(Math.PI * clamp(t, 0.02, 0.98)), { paint: i % 2 ? '#7E8464' : '#3C4B40', mat: Mat.brush, shade: null, step: 0.4 }); }
  for (const [a, c] of [[b.x0, z.x0 - 0.5], [z.x1 + 0.6, b.x1]] as const) moss(l, r, a, c, top, 0.42, ['#9DB75C', '#4A6E45'], { line: INK, puff: 0 });
  return l;
}

function props(page: PageDef, b: Block): [LayerBuilder, LayerDef] {
  const l = new LayerBuilder(1), r = rng(9), top = on(b.pts), gx = page.goal.x, z = page.zones.find((q) => q.kind === 'water')!.rect, sun = { x: -0.4, y: -0.9 };
  for (const [x, s, n] of [[-3.4, 1.5, 7], [-1.2, 1.1, 6], [1.8, 1.25, 7], [9.8, 0.85, 6], [16.4, 0.75, 5], [gx - 5.2, 0.8, 5], [gx + 5.4, 1.2, 7], [gx + 7, 0.9, 6], [gx + 11.5, 1.5, 7], [gx + 14.6, 1.3, 7]] as const) fern(l, r, x, top(x) + 0.1, s, FERN, { fronds: n, cast: true });
  for (const [x, h, d] of [[3.2, 0.8, 1], [3.7, 0.55, -1], [10.9, 0.6, 1], [gx + 8.4, 0.75, -1], [gx + 8.9, 0.5, 1]] as const) crozier(l, x, top(x) + 0.05, h, d, '#8FB058');
  caps(l, r, 13.6, top(13.6), 4, 0.42, '#C98F5A', '#E6DCC0', true); caps(l, r, gx + 9.8, top(gx + 9.8), 5, 0.4, '#C98F5A', '#E6DCC0', true);
  litter(l, r, -4, z.x0 - 1.5, top, 26, 0.24, ['#B58A4E', '#8E7A48', '#A9A25A', '#7C5C3C']); litter(l, r, z.x1 + 1.5, b.x1 - 14, top, 30, 0.24, ['#B58A4E', '#8E7A48', '#A9A25A', '#7C5C3C']);
  for (const [x, a, h] of [[7.6, 0.36, 0.24], [8.2, 0.2, 0.13], [gx - 3.9, 0.3, 0.2], [gx + 4.2, 0.4, 0.28]] as const) rock(l, r, x, top(x) + 0.18, a, h, WET, { cast: true });
  // Rushes at both edges, thin enough to see through.
  rushes(l, r, z.x0 - 0.9, top(z.x0 - 0.9) + 0.1, 5, 1.7, ['#7F9C5A', '#A3B86C', '#5F8050'], { dx: 0.06, dy: 0.08, soft: 0.1, alpha: 0.25 }); rushes(l, r, z.x1 + 0.9, top(z.x1 + 0.9) + 0.1, 5, 1.8, ['#7F9C5A', '#A3B86C', '#5F8050'], { dx: 0.06, dy: 0.08, soft: 0.1, alpha: 0.25 });
  // On the bottom: what the lake has taken.
  const deep = (z.x0 + z.x1) / 2 + 0.6, y = (x: number, k: number) => top(x) + k, silt: Wood = { light: '#8E8F6C', mid: '#5E6A54', shade: '#37493F', deep: '#16231F' };
  limb(l, r, { pts: [[deep - 3.6, y(deep - 3.6, -0.5)], [deep - 1.4, y(deep - 1.4, -0.42)], [deep + 1.2, y(deep + 1.2, -0.3)], [deep + 3.2, y(deep + 3.2, 0.1)]], w: [0.5, 0.3], tones: silt, sun, rings: 7, line: 0.8 });
  limb(l, r, { pts: [[deep - 2.2, y(deep - 2.2, -0.7)], [deep - 2.7, y(deep - 2.7, -1.6)], [deep - 2.3, y(deep - 2.3, -2.3)], [deep - 2.8, y(deep - 2.8, -3.0)]], w: [0.17, 0.03], tones: silt, sun }); limb(l, r, { pts: [[deep - 2.62, y(deep - 2.6, -1.5)], [deep - 3.4, y(deep - 3.4, -2.0)], [deep - 3.7, y(deep - 3.7, -2.7)]], w: [0.08, 0.02], tones: silt, sun });
  limb(l, r, { pts: [[deep + 0.4, y(deep + 0.4, -0.5)], [deep + 0.9, y(deep + 0.9, -1.2)], [deep + 1.7, y(deep + 1.7, -1.5)]], w: [0.13, 0.03], tones: silt, sun });
  for (const [u, a, h] of [[0.18, 0.5, 0.34], [0.215, 0.26, 0.18], [0.29, 0.42, 0.3], [0.33, 0.7, 0.5], [0.365, 0.3, 0.2], [0.74, 0.62, 0.42], [0.78, 0.34, 0.22], [0.85, 0.5, 0.36], [0.9, 0.24, 0.16]] as const) { const x = z.x0 + u * (z.x1 - z.x0); rock(l, r, x, y(x, 0.12), a, h, WET); }
  lilies(l, r, z.y0 - 0.03, [[z.x0 + 2.9, 0.5], [z.x0 + 3.9, 0.62, 0.3], [z.x0 + 5.1, 0.42], [z.x1 - 3.1, 0.58, 0.26], [z.x1 - 4.4, 0.5], [z.x1 - 5.4, 0.36]], ['#7FA85C', '#9CBF69', '#66924F'], 0.1);
  return [l, well(l, gx, top, ['#A9B871', '#5F6F46'], WET)];
}
/** What the lake carries: leaves, a twig, and foam in long rags. It all goes one way. */
function carried(page: PageDef): Mover {
  const l = new LayerBuilder(0.5), r = rng(61), { x0, x1, y0 } = page.zones.find((q) => q.kind === 'water')!.rect, way = (x1 - x0) * 1.4, thin: Shade = { dx: 0.02, dy: 0.05, soft: 0.08, alpha: 0.4 };
  for (let i = 0; i < 13; i++) {
    const x = x0 + (way * (i + 0.6 * r())) / 13, s = 0.3 + 0.16 * r(), y = y0 - 0.05, follow = () => x;
    if (i === 6) {
      l.strip([[x - 1.1, y - 0.02], [x - 0.3, y - 0.06], [x + 0.5, y - 0.03], [x + 1.2, y - 0.1]], (t) => 0.06 * (1.1 - 0.7 * t), { paint: '#5A5A44', follow, shade: thin, step: 0.15 });
      l.strip([[x + 0.1, y - 0.04], [x + 0.45, y - 0.36], [x + 0.62, y - 0.62]], (t) => 0.035 * (1.1 - t), { paint: '#5A5A44', follow, shade: null, step: 0.12 });
      continue;
    }
    // A leaf that floats has its edges in the air.
    const tip = r() < 0.5 ? 1 : -1;
    l.sheet([[x - s * tip, y - 0.2 * s, 1], [x - s * 0.4 * tip, y - 0.02 * s], [x + s * 0.3 * tip, y + 0.05 * s], [x + s * tip, y - 0.36 * s, 1], [x + s * 0.35 * tip, y - 0.42 * s], [x - s * 0.4 * tip, y - 0.4 * s]], { paint: ['#A9B65E', '#C8A25A', '#8FA04E', '#D9BC6E'][i % 4]!, follow, shade: thin, step: 0.06, depth: 0.1, line: 0.6 });
    l.strip([[x - s * tip, y - 0.2 * s], [x, y - 0.16 * s], [x + s * tip, y - 0.36 * s]], () => 0.012, { paint: '#6E6A3C', follow, mat: Mat.brush, shade: null, step: 0.1 });
  }
  for (let i = 0; i < 26; i++) {
    const x = x0 + way * ((i * 0.618) % 1), w = 0.3 + 0.8 * r(), y = y0 + 0.01 + 0.05 * r(), follow = () => x;
    l.strip([[x - w, y], [x - w * 0.3, y - 0.03], [x + w * 0.4, y + 0.02], [x + w, y - 0.01]], (t) => (0.02 + 0.035 * r()) * Math.sin(Math.PI * clamp(t, 0.03, 0.97)), { paint: '#F2F5E0', mat: Mat.sheet, line: 0, follow, shade: null, step: 0.12 });
  }
  return { paper: l, how: 'afloat', pivot: { x: x0, y: y0 }, par: 1, thick: 0.04, tone: [0.26, 0.97] };
}
function light(): LayerBuilder {
  const l = new LayerBuilder();
  for (const [x, w, k] of [[17, 1.3, 0.9], [22.5, 0.8, 1], [26.5, 2.0, 1.1], [33.5, 0.7, 0.8], [47, 1.2, 0.8]] as const) shaft(l, x - 4, -22, x + 6.5, 1.2, w * 0.5, w * 1.5, [0.42 * k, 0.45 * k, 0.24 * k]);
  return l;
}
function frame(): LayerBuilder {
  const l = new LayerBuilder(0.35, false), r = rng(77), s: Shade = { dx: 0.2, dy: 0.15, soft: 0.5, alpha: 0.18 }, dark = ['#1F4236', '#2C5443', '#173529'];
  for (const [x, h] of [[-5, 3.4], [4.6, 3.2], [6.4, 2.4], [38.6, 2.9], [40.6, 2.4], [69, 3.4], [71, 2.6], [82, 3.2]] as const) fern(l, r, x, -0.4, h, dark, { fronds: 6, shade: s });
  return l;
}

const SILL = -12;
function build(page: PageDef): Scene {
  const land = blocks(page.ground)[0]!, [things, rim] = props(page, land), [a, b] = yonder(), g = rng(83), rows = lake();
  return {
    anchor: ANCHOR,
    sky: { top: hex('#5F8768'), mid: hex('#B4C89C'), low: hex('#E2E5D0'), band: hex('#9DB78E'), sun: hex('#F6F2DC'), horizon: 0.62, sunAt: [0.06, -0.04, 0.26, 0.26], cloud: [0.55, 0.9, 0.3, 0.25] },
    far: [
      { paper: a, par: 0.05, thick: 0.03, haze: 0.30, soft: 2.4 }, { paper: b, par: 0.1, thick: 0.03, haze: 0.16, soft: 1.8 },
      rows[0]!, rows[1]!, { paper: middle(), par: 0.3, thick: 0.04, haze: 0.12, soft: 1.4, tone: [0.78, 0.96] }, rows[2]!, { paper: great(), par: 0.55, thick: 0.06, haze: 0.04, soft: 1.2, tone: [0.68, 0.95] }, rows[3]!,
      { paper: shoreline(), par: 0.84, thick: 0.06, push: true }, { paper: alders(page), par: 0.96, thick: 0.07, tone: [0.42, 0.84] },
    ],
    ground: { paper: ground(land, page), par: 1, thick: 0.09, push: true },
    movers: [carried(page)],
    near: [{ paper: things, par: 1, thick: 0.07, push: true }, { paper: light(), par: 0.8, thick: 0.05 }],
    over: rim,
    front: [{ paper: frame(), par: 1.3, thick: 0.08, soft: 4, duck: true, sill: SILL, tone: [0.2, 0.46] }, bank({
      x0: -22, x1: 104, seed: rng(82), sill: SILL, earth: ['#33493A', '#182620'], stone: ['#5F7566', '#26382F'], wood: ['#6B6A50', '#2F3A30'],
      plant: (l, x, y, s) => fern(l, g, x, y, 1.5 * s, ['#2C5240', '#3E6B4C', '#1F4033'], { fronds: 5, shade: null }),
    })],
    water: { surface: hex('#3C6A56'), deep: hex('#0B1C18'), glint: hex('#F2F5D2'), veil: 0.58, inside: 1 },
    wisp: { x: 33.4, y: -2.2, size: 0.86, par: 0.06, after: 0, paper: hex('#FCFAE6'), graphite: hex('#5E7566'), lead: 0.8, fade: [-2, 1], pose: { yaw: 140, hip: [0, 4.6], spine: [18, 46, 98], right: [14, 30], left: [24, 40], legRight: [8, -6], legLeft: [-10, -14] } },
    birds: [{ x: 27, y: -9.8, size: 0.26, fly: 3.4, par: 0.1 }, { x: 39, y: -11.4, size: 0.3, fly: 2.6, par: 0.1 }],
    air: hex('#D2DBC4'), shade: hex('#12302A'), sun: [2, -7, 0.8], cast: [0.7, 0.28, 0.42], sand: hex('#C3CE98'), dust: [0.12, 0.05],
  };
}
export const pond: Place = {
  light: { x: -0.42, y: -0.91, color: [1.02, 1.02, 0.88] },
  grade: { warm: [1.05, 1.03, 0.95], cool: [0.93, 1.0, 0.99], sun: [0.5, 0.2] },
  build,
};
