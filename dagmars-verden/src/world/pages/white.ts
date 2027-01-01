import { clamp, lerp, smooth } from '../../core/math';
import { hex, type RGB } from '../../core/palette';
import { rng, type Rng } from '../../core/rng';
import type { PageDef } from '../../sim/page';
import { Air, Hatch, INK, LayerBuilder, Mat, mix3, wash, type Paint, type Shade } from '../builder';
import { arch, belt, blades, canopy, cleft, crevice, dreamer, drift, elder, fir, horns, mere, PEBBLE, pillars, ramp, reeds, scatter, sea, smoothTree, stack, steps, tree, windy } from '../country';
import { holly, seedheads, thrift, tuft } from '../flora';
import { beard, boulder, caps, column, crown, crozier, fern, foliage, limb, litter, moss, type Wood } from '../forest';
import type { Pt } from '../geom';
import { shaft } from '../heaven';
import { ammonite, bed, blocks, fishbone, on, pocket, roots, shell, slab, slopeStrokes } from '../land';
import type { Place } from '../places';
import { peaks } from '../reef';
import { rock } from '../rock';
import type { LayerDef, Scene } from '../scene';

/**
 * Every place in the book, in one landscape, on the morning after. The eye stands at ANCHOR; what lies `par` deep on the ground stands at level(par), and the sea
 * meets the sky at H. Close up one walks past the places one by one; from far back they lie behind each other like a map: sea and chalk to the left, the clearing, then water, wood and crags.
 */
const A = { x: 84, y: -9 }, H = -6.6, level = (par: number) => H * (1 - par);
const at = (X: number, Y: number, par: number): [number, number] => [A.x + (X - A.x) * par, level(par) + Y * par];
/** As far to each side as anybody sees of a layer. */
const reach = (par: number): [number, number] => [84 - 50 - 43 * par, 84 + 50 + 47 * par];
/** From far back one sees deep into the ground, and high up. */
const DEEPEST = 26, HIGHEST = -66;
const GRASS = ['#86A272', '#A9BC82', '#6E9068', '#C0C98E'], MARRAM = ['#9AA97A', '#B9BE8A', '#7F9A74', '#CFC994'], FERN = ['#6F9A58', '#8FB364', '#557F4E'];
const SAND = ['#DCCB9E', '#FBF1D8', '#CDBB90'];

// ---------------------------------------------------------------- what stands behind, from far to near

/** The line where the sea ends, and on the other side the mountains. */
function skyline(): LayerBuilder {
  const l = new LayerBuilder(0.2), r = rng(11), p = 0.05, y = level(p), far: Shade = { dx: 0.1, dy: 0.1, soft: 0.5, alpha: 0.14 };
  sea(l, r, 30, 138, y, { amp: 0.012, top: '#7FB0C0', low: '#9CC4CA', glint: '#E4EEE6', drift: 0.2 });
  l.sheet([[30, y + 0.1, 1], [30, y - 1.5, 1], [35, y - 1.7], [41, y - 1.3], [45, y - 0.7], [49, y - 0.5], [53, y + 0.02, 1]], { paint: wash('#A9C2C4', '#C4D4CC', y - 1.6, y), shade: far, step: 0.4 });
  peaks(l, r, 88, 140, y + 1.4, [[96, y - 1.6, 7], [104.6, y - 3.6, 9], [112, y - 2.4, 8], [121, y - 4.6, 11], [130, y - 3, 9], [138, y - 4, 9]], { lit: '#DCD8E4', mid: '#AEB4D2', dark: '#8C93BE', air: '#CCD4DE' }, { sun: -1, snow: '#FBFBFC' });
  return l;
}
function bay(): LayerBuilder {
  const l = new LayerBuilder(0.25), r = rng(12), p = 0.11, y = level(p), [x0, x1] = reach(p);
  for (const [x, w, h] of [[43, 3.6, 3.9], [48.4, 1.5, 2.9], [68.6, 2.4, 3.4], [72.2, 1.0, 1.9]] as const) stack(l, r, x, y + 0.12, w, h);
  sea(l, r, x0, x1, y, { amp: 0.04, top: '#6FA9B8', low: '#96C4C8', glint: '#EAF3EC', drift: 0.4 });
  const h = ramp([[92, '#B4C6C0', '#A3BBB4'], [134, '#A9B3CC', '#9AA9C0']]);
  belt(l, r, { line: [[86, -0.3], [94, 0.7], [103, 1.5], [112, 1.1], [124, 2.2], [134, 1.6], [142, 2]], y, hue: h, deep: 2, strokes: [14, 0.8, ['#C9D6CC', '#9DB4B4']] });
  return l;
}
function coast(): LayerBuilder {
  const l = new LayerBuilder(0.3), r = rng(13), p = 0.19, y = level(p), [x0, x1] = reach(p);
  sea(l, r, x0, 96, y - 0.1, { amp: 0.1, top: '#7DB9C0', low: '#A3D0CE', glint: '#F2F6EC', drift: 0.55, foam: '#FCFBF4' });
  const ridge = (x: number) => y - 0.9 - 1.5 * smooth(86, 104, x) - 0.5 * Math.sin(x * 0.3);
  canopy(l, r, 84, x1, ridge, 2.1, 0.9, ['#B4CBAA', '#93B49C', '#7AA192'], y + 4);
  return l;
}
/** The beach, and the first of the wood. */
function strand_(): LayerBuilder {
  const l = new LayerBuilder(0.35), r = rng(14), p = 0.27, y = level(p), [x0, x1] = reach(p);
  sea(l, r, x0, 88, y - 0.25, { amp: 0.08, top: '#A3D2CE', low: '#D5E6D6', glint: '#F8F8EC', drift: 0.7, foam: '#FFFDF6', n: 24 });
  const top = belt(l, r, { line: [[x0, -0.25], [52, -0.1], [66, 0.05], [78, 0.5], [90, 0.9], [102, 1.4], [116, 1], [x1, 1.4]], y, hue: ramp([[50, '#F3E8CE', '#DCD2AE'], [70, '#DFDDB2', '#B9C592'], [84, '#BDCE96', '#93B07C'], [104, '#94B484', '#6E9878'], [130, '#8FA99A', '#7690A0']]), deep: 3, strokes: [34, 1.8, ['#CAD3A0', '#F4EFD2', '#A3BC8C']] });
  canopy(l, r, 110, x1, (x) => top(x) + 0.3, 2.6, 1.5, ['#A3C084', '#7AA278', '#5E8A74'], y + 4);
  for (let x = 90; x < 112; x += 0.9 + 1.5 * r()) if (x < 96 || x > 108) fir(l, r, x, top(x) + 0.15, 1.3 + 1.1 * r(), ['#8FB08C', '#5F8A7C']);
  return l;
}
/** The hill of the wind, the thread between its crags, and the tree that is taller than all others. */
function marks(): LayerBuilder {
  const l = new LayerBuilder(0.5), r = rng(15), p = 0.37, y = level(p), [x0, x1] = reach(p);
  windy(l, r, 59, y + 0.4, 15, 9.6);
  // It is a long way down between the crags: the valley is full of morning mist.
  horns(l, r, 99, 107.6, y + 0.6, 15.5);
  const mist = (x: number, v: number, w: number, h: number) => l.sheet([[x - w, v], [x - w * 0.4, v - h * 0.8], [x + w * 0.3, v - h * 0.5], [x + w, v + 0.1], [x + w * 0.3, v + h * 0.7], [x - w * 0.5, v + h * 0.6]], { paint: '#F4F5F2', mat: Mat.mist, shade: null, depth: 1.1, fill: 0.7, step: 0.4, drift: 0.5 });
  mist(103.6, y - 2.6, 5, 1); mist(101, y - 1.4, 6, 1.2); mist(108, y - 1.2, 5.6, 1);
  const top = belt(l, r, { line: [[x0, 0.3], [46, 0.1], [58, 0.3], [70, 0.2], [84, 0.9], [96, 1.0], [103, 0.3], [112, 1.1], [124, 1.6], [x1, 1.3]], y, hue: ramp([[40, '#F2E4C2', '#DCC99C'], [60, '#E6DDAA', '#C4C388'], [76, '#BFD08E', '#8FB070'], [100, '#9CBB7C', '#648F60'], [118, '#7EA46C', '#4F7C5C'], [140, '#7C9A84', '#5C7C88']]), deep: 3.4, strokes: [42, 2.7, ['#DDE0A6', '#8FAE74', '#B4C686', '#74986A']] });
  elder(l, r, 118.6, y - 0.6, 23);
  canopy(l, r, 112, x1, (x) => top(x) + 0.5, 3, 1.9, ['#A9C470', '#739C5E', '#4B7A5C'], y + 5);
  for (let i = 0; i < 15; i++) { const x = [87, 94.6, 110][i % 3]! + 3.4 * (r() + r() - 1); fir(l, r, x, top(x) + 0.3 + 0.8 * r(), 1.9 + 1.7 * r(), ['#86A878', '#4A7864'], { dx: 0.05, dy: 0.05, soft: 0.2, alpha: 0.2 }); }
  return l;
}
/** The split cliff above the dunes; the meadow behind the clearing; somebody asleep among the trees. */
function middle(): LayerBuilder {
  const l = new LayerBuilder(0.6), r = rng(16), p = 0.58, y = level(p), [x0, x1] = reach(p), K: Wood = { light: '#D9CDA4', mid: '#8E8A68', shade: '#55665A', deep: '#2E443E' };
  cleft(l, r, 37.8, y + 0.3, 0.46);
  const top = belt(l, r, { line: [[x0, 1.4], [20, 1.0], [34, 0.5], [44, 0.2], [52, 0.6], [60, 1.1], [70, 0.7], [84, 0.5], [96, 0.9], [104, 0.9], [128, 0.5], [136, 1.2], [x1, 1.6]], y, hue: ramp([[28, '#F4E6C6', '#E0CC9C'], [54, '#EADDAE', '#CBC48C'], [72, '#C6D492', '#97B472'], [98, '#A3BF78', '#648E58'], [130, '#7C9E6C', '#4A7056'], [142, '#98A0A0', '#666C8C']]), deep: 4, strokes: [54, 3.7, ['#DDE3A2', '#88AA6A', '#B4C97E', '#F0E6B8']] });
  blades(l, r, x0 + 1, 62, top, { gap: 0.3, h: 1, w: 0.055, paints: MARRAM, lean: 0.5 });
  blades(l, r, 62, 104, top, { gap: 0.4, h: 0.7, w: 0.05, paints: GRASS });
  for (const [x, h] of [[100, 8.4], [103.4, 6.6], [131.6, 9.6]] as const) tree(l, r, x, top(x) + 0.2, h, h * 0.34, K, ['#C6CE74', '#82A656', '#47734C'], 6);
  dreamer(l, r, 105.6, top(112) + 1.5, 24, 6.4);
  for (let i = 0; i < 9; i++) { const x = 104 + 27 * ((i * 0.618) % 1), w = 0.9 + 0.9 * r(); foliage(l, r, x, top(x) + 1.7, w, w * 0.45, 0.34, wash('#93B566', '#4F7C52', top(x) + 1, top(x) + 2.2), { line: 0.3, fill: 1 }); }
  pillars(l, r, [[134.8, y - 0.9, 0.8, y + 3], [137.6, y - 1.9, 0.75, y + 3], [140.4, y - 2.9, 0.7, y + 3], [143.4, y - 2.2, 0.8, y + 3], [146.6, y - 3.4, 0.9, y + 3]]);
  scatter(l, r, 0.6, 0.78, 44, 30, 132, at, (x, v, q, i) => drift(l, r, x, v, 2.6 * q, 0.12 * q, x < 60 ? ['#F6EFD2', '#E8C9C0'] : i % 3 ? ['#FBF7E8', '#F3E3A4'] : ['#E9BFC6', '#FBF0EC']));
  // Bushes here and there, each as far off as it is.
  scatter(l, r, 0.6, 0.76, 34, -20, 150, at, (x, v, q, i) => { const w = (0.5 + 0.8 * r()) * q; if (i % 3 === 0 && x > 62) foliage(l, r, x, v - 0.1, w * 1.3, w * 0.62, 0.36 * q, wash(x > 104 ? '#8CAD60' : '#AFC878', x > 104 ? '#4A7550' : '#6E9A5C', v - w, v + 0.3), { line: 0.3, fill: 1 }); else blades(l, r, x - 0.5 * q, x + 0.5 * q, () => v + 0.05, { gap: 0.1, h: 1.3 * q, w: 0.06, paints: x < 62 ? MARRAM : GRASS }); });
  return l;
}
/** Right behind the path: a dune and the low rock with its slit, the far side of the clearing, and old trunks past the water. */
function close(tarn: { x0: number; x1: number }): LayerBuilder {
  const l = new LayerBuilder(0.7), r = rng(17), p = 0.82, y = level(p), [x0, x1] = reach(p), OAK: Wood = { light: '#D9CB98', mid: '#85805A', shade: '#47574C', deep: '#22332F' };
  const [t0, t1] = [at(tarn.x0, 0, p)[0], at(tarn.x1, 0, p)[0]], ck = at(49, 0, p)[0];
  for (const [X, w, lean] of [[tarn.x1 + 11, 1.15, -0.8], [tarn.x1 + 24, 1.35, 0.9]] as const) { const [x] = at(X, 0, p); column(l, r, { x, w, foot: y + 1, top: y - 24, lean, flare: 1.1, tones: OAK, sun: -0.6, ridges: 4, cracks: 5, line: 0.7, knots: w > 1.2 ? [{ x: x + 0.3, y: y - 7.2, s: 0.5 }] : [], show: [y - 20, y] }); limb(l, r, { pts: [[x, y - 14.5], [x - 2.4, y - 16.6], [x - 5, y - 17.2], [x - 7, y - 18.6]], w: [0.36, 0.06], tones: OAK, sun: { x: -0.6, y: -0.8 }, line: 0.5, grown: 0.25 }); }
  const green = ['#CDD274', '#86A850', '#426C46'] as const;
  for (const [X, v, w, h, n] of [[10.4, 23.6, 5, 2.4, 6], [2.4, 18.4, 3.4, 1.7, 5], [25, 23, 6, 2.8, 7], [16.4, 18.6, 3.8, 1.7, 5]] as const) crown(l, r, at(tarn.x1 + X, 0, p)[0], y - v, w, h, 0.58, green, { x: -0.6, y: -0.8 }, { n, line: 0.35 });
  const top = belt(l, r, { line: [[x0, 1.8], [8, 1.5], [18, 0.7], [30, 0.5], [44, 0.9], [52, 1.5], [60, 1.0], [68, 0.4], [84, 0.25], [t0 - 3, 0.3], [t0 + 1, 0.05], [t1 - 1, 0.05], [t1 + 3, 0.5], [142, 1.1], [154, 0.8], [x1, 1]], y, hue: ramp([[30, '#F2E3BE', '#DFC994'], [56, '#DCD398', '#B7B676'], [70, '#BDD086', '#8CAE66'], [t0 - 2, '#A3C076', '#5F8A54'], [t1 + 4, '#7FA060', '#3F6448'], [152, '#7D9478', '#4A5E64'], [164, '#9C9AAC', '#5E5E88']]), deep: 3, strokes: [58, 1.9, [...SAND, '#A9C070', '#7C9E5E']] });
  crevice(l, r, ck - 5, y - 0.3, 10.5, 6.2, 2.2); blades(l, r, ck - 5.6, ck + 6, () => y + 0.75, { gap: 0.13, h: 0.8, w: 0.055, paints: MARRAM, lean: -0.4 });
  blades(l, r, x0 + 1, ck - 6, top, { gap: 0.16, h: 1.5, w: 0.06, paints: MARRAM, lean: 0.4 });
  blades(l, r, ck + 6.5, 66, top, { gap: 0.15, h: 1.2, w: 0.055, paints: MARRAM, lean: -0.6 });
  blades(l, r, 66, t0 - 2, top, { gap: 0.3, h: 0.6, w: 0.045, paints: GRASS });
  for (const [x, h] of [[16, 2.2], [25, 1.8], [33.5, 1.5], [60, 1.6]] as const) blades(l, r, x - 0.5, x + 0.5, (u) => top(u) + 0.1, { gap: 0.07, h, w: 0.07, paints: MARRAM });
  for (const [X, s] of [[1.5, 1.2], [8, 1.5], [10, 1], [18, 1.5], [27, 1.4]] as const) { const [x] = at(tarn.x1 + X, 0, p); fern(l, r, x, top(x) + 0.15, s, FERN, { shade: null }); }
  return l;
}
/** The black water, the stone in it, and the trunk that lies across. */
function tarn({ x0, x1, y0 }: { x0: number; x1: number; y0: number }): LayerBuilder {
  const l = new LayerBuilder(0.8), r = rng(18), LOG: Wood = { light: '#F0E0B8', mid: '#C8B08A', shade: '#877760', deep: '#352F27' }, STONE: Wood = { light: '#DADCCB', mid: '#9DAA9E', shade: '#5B736D', deep: '#2C443F' }, sun = { x: -0.5, y: -0.85 };
  mere(l, r, { x0: x0 - 0.5, x1: x1 + 0.5, z: 0.66, at, level: y0 + 0.02, horizon: H });
  const near = (X: number, Y: number, p: number): Pt => { const [x, y] = at(X, Y, p); return [x, y]; }, m = lerp(x0, x1, 0.44);
  const rush = (X: number, p: number, n: number, h: number) => { l.par = p; const [x, y] = at(X, y0, p); reeds(l, r, x, y, n, h * p, ['#A3A878', '#7F9F68', '#A3B87C', '#A9785A']); };
  rush(x0 + 3, 0.68, 6, 4.4);
  l.par = 0.8; const [sx, sy] = near(m, y0, 0.8) as unknown as [number, number];
  boulder(l, r, sx, sy - 0.15, 1.5, 1.15, STONE, { crack: true, moss: ['#B4C46C', '#64864E'] });
  // At rest: the root end down in the water, the near end in the air.
  const a = near(m - 7.4, y0 - 2.9, 0.8), b = near(m + 9, y0 + 0.5, 0.8), up = (t: number): Pt => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) + 0.12 * Math.sin(t * 9)];
  for (const [u, v, w] of [[1.1, -1.5, 0.14], [1.7, -0.7, 0.16], [0.5, -2, 0.1], [1.9, 0.1, 0.14]] as const) limb(l, r, { pts: [[b[0] - 0.8, b[1] + 0.2], [b[0] + u * 0.5, b[1] + v * 0.5], [b[0] + u, b[1] + v]], w: [w, 0.03], tones: LOG, sun, line: 0.5, shade: null });
  limb(l, r, { pts: [up(0), up(0.25), up(0.5), up(0.75), up(1)], w: [0.5, 0.86], tones: LOG, sun, flat: true, rings: 12, line: 0.9, shade: { dx: 0.1, dy: 0.3, soft: 0.4, alpha: 0.36 } });
  l.sheet(Array.from({ length: 10 }, (_, i): Pt => { const c = (i / 10) * 6.2832; return [a[0] + 0.05 + Math.cos(c) * 0.24, a[1] + 0.48 + Math.sin(c) * 0.5]; }), { paint: '#EFCF9A', shade: null, step: 0.1, depth: 0.1, line: 0.7 });
  const walk = (x: number) => on([up(0), up(0.25), up(0.5), up(0.75), up(1)])(x); moss(l, r, a[0] + 1.4, b[0] - 0.6, walk, 0.36, ['#B9C86A', '#6C8E4C'], { line: 0.7, puff: 0.06 });
  fern(l, r, a[0] + 5, walk(a[0] + 5) + 0.05, 0.9, FERN, { shade: null }); beard(l, r, a[0] + 3, walk(a[0] + 3) + 1.1, 0.8, 0.9, ['#A9B65E', '#7F9A50']);
  // Water lilies, and reeds close by.
  for (let i = 0; i < 12; i++) { const q = 0.72 + 0.2 * r(), X = lerp(x0, x1, i % 2 ? 0.72 + 0.2 * r() : 0.1 + 0.16 * r()), s = (0.35 + 0.3 * r()) * q; l.par = q; const [x, y] = at(X, y0, q); l.sheet([[x - s, y], [x - s * 0.3, y - s * 0.2], [x + s * 0.5, y - s * 0.18], [x + s, y + 0.02], [x + s * 0.3, y + s * 0.2], [x - s * 0.6, y + s * 0.17]], { paint: i % 2 ? '#7FA55E' : '#9DBB6C', shade: null, step: 0.12, depth: 0.1, line: 0.6 }); if (i % 4 === 1) for (const d of [-0.5, 0, 0.5]) l.strip([[x, y], [x + d * 0.3, y - 0.3]], (t) => 0.08 * Math.sin(Math.PI * clamp(t, 0.1, 0.95)), { paint: '#FBF0F0', shade: null, step: 0.08 }); }
  rush(x0 - 0.4, 0.93, 7, 4.2); rush(x1 + 0.8, 0.92, 6, 4.6);
  l.par = null;
  return l;
}

// ---------------------------------------------------------------- the path

/** Sand, dune, the grass of the clearing, peat, the floor of the wood, and slate. */
const COVER = ramp([[10, '#F7EBD2', '#DEC79C'], [26, '#EFE3C2', '#CDBD96'], [42, '#DDD29C', '#B4A878'], [62, '#BCCB84', '#8F9A64'], [98, '#A9BF76', '#7C8658'], [112, '#87A062', '#5E6650'], [136, '#829A5E', '#5A5F4C'], [150, '#93A07E', '#62667A'], [164, '#B4AEBE', '#77739A']]);
const DEEP = ramp([[10, '#E3C99C', '#CFB188'], [42, '#D8C293', '#BEA480'], [70, '#C6AC84', '#AE9478'], [120, '#AC9A80', '#8F8276'], [150, '#A09CA2', '#827E94'], [166, '#ACA3BC', '#8880AA']]), ROCK = ramp([[10, '#C4AD92', '#AA988C'], [70, '#B39C88', '#9A877E'], [120, '#97887F', '#7E7680'], [150, '#8884A0', '#6C6A8C'], [166, '#8B83AC', '#6F6A94']]);
const str = (c: RGB) => '#' + c.map((v) => Math.round(clamp(v, 0, 1) * 255).toString(16).padStart(2, '0')).join('');
function torn(r: Rng, x: number, y0: number, y1: number, w: number): Pt[] {
  const a: Pt[] = [], b: Pt[] = [], far = (y: number) => 0.22 * Math.sin(y * 0.55) + 0.12 * Math.sin(y * 1.7 + 1);
  for (let y = y0; y <= y1; y += 0.55) { const k = Math.min(1, (y - y0) * 0.5); a.push([x + far(y) * k + 0.1 * r(), y]); b.unshift([x + w * (0.8 + 0.4 * r()) + far(y) * k, y]); }
  return [...a, ...b];
}
/** tear: where the page ends, and the first one begins again. */
function ground(pts: Pt[], tear: number): LayerBuilder {
  const l = new LayerBuilder(1), r = rng(5), b = { x0: pts[0]![0], x1: tear, pts: [...pts.filter(([x]) => x < tear), [tear, on(pts)(tear), 1] as Pt] }, top = on(b.pts), rags: Pt[] = [];
  l.sheet(slab(b.pts, DEEPEST), { paint: (x, y) => COVER(x, smooth(0, 4.4, y - top(x))), shade: { dx: 0.1, dy: -0.06, soft: 0.8, alpha: 0.34 }, step: 0.7, fill: 4, depth: 0.55, line: INK, hatch: Hatch.slope, follow: top });
  slopeStrokes(l, r, (x) => top(x) + 0.35, b.x0, 48, 46, 0.6, SAND); slopeStrokes(l, r, (x) => top(x) + 0.7, 48, tear, 52, 0.6, ['#C9CF92', '#7C8A58', '#9CA870']);
  for (const [k, amp, f, c, h] of [[2.1, 0.4, 0.19, DEEP, 2.6], [4.9, 0.6, 0.15, ROCK, 3.6], [8.8, 0.7, 0.12, (x: number, q: number) => mix3(ROCK(x, 1), [0.44, 0.38, 0.46], 0.2 + 0.4 * q), 4]] as const) l.sheet(slab(bed(b, top, k, amp, f), DEEPEST), { paint: (x, y) => c(x, smooth(k - 0.5, k + h, y - top(x))), shade: { dx: 0.02, dy: 0.1, soft: 0.5, alpha: 0.24 }, step: 1.1, fill: 5, line: 0.4, depth: 0.55 });
  for (let x = b.x0 + 3; x < tear - 2; x += 4.6 + 5 * r()) { const y = top(x), c = str(DEEP(x, 0)), d = str(COVER(x, 0.2)), k = r(); if (k < 0.4) roots(l, r, x, y + 0.5, 1.4 + 1.2 * r(), str(mix3(COVER(x, 0.7), [0.75, 0.6, 0.42], 0.5))); else if (k < 0.8) pocket(l, r, x, y + 2.8 + 1.4 * r(), 0.8 + 0.8 * r(), [d, c, '#B4B4AE']); else if (x < 60 || x > 140) ammonite(l, x, y + 3, 0.4 + 0.3 * r(), r() < 0.5 ? 1 : -1, str(mix3(COVER(x, 0), [1, 1, 1], 0.3))); }
  shell(l, 9.4, top(9.4) + 2.6, 0.24, 2.6, '#EBD3C0'); fishbone(l, 20.6, top(20.6) + 3, 0.8, '#E4D9C0');
  // Turf from the dune to the crags.
  for (let x = tear - 0.3; x > 34; x -= 0.6) rags.push([x, top(x) + (0.5 + 0.13 * Math.sin(x * 1.9) + 0.1 * Math.sin(x * 4.3) + 0.24 * r() ** 3) * smooth(33, 40, x)]);
  const turf = b.pts.filter(([x]) => x > 34);
  l.sheet([[34, top(34), 1], ...turf, ...rags], { paint: (x, y) => mix3(mix3(COVER(x, 0), [0.98, 1, 0.8], 0.26), COVER(x, 0.15), smooth(0, 0.5, y - top(x))), shade: { dx: 0.06, dy: 0.14, soft: 0.3, alpha: 0.24 }, step: 0.5, depth: 0.24, fill: 0, line: INK, hatch: Hatch.cross });
  stone(l, r, top, 13.2);
  for (const d of [0, 1]) l.sheet(torn(r, tear - 0.42 + d * 0.16, top(tear) + 0.02, DEEPEST, 0.5 - d * 0.14), { paint: d ? '#FFFDF6' : '#DCD9DC', mat: Mat.torn, shade: { dx: 0.1, dy: 0.05, soft: 0.3, alpha: 0.3 }, step: 0.25, depth: 0.55 });
  return l;
}
/** The first edge anybody ever came up over, worn down to a slab beside the path. */
function stone(l: LayerBuilder, r: Rng, top: (x: number) => number, x: number) {
  const y = top(x), q = (u: number, v: number, c: 1 | undefined = 1): Pt => [x + u, top(x + u) + v, c], cut: Shade = { dx: -0.04, dy: -0.02, soft: 0.14, alpha: 0.26 };
  l.sheet([q(-0.35, 1.5), q(-0.2, 0.6), q(0, 0), q(3, 0), q(7.6, 0), q(8, 0.4), q(7.8, 1), q(6, 1.3), q(3.4, 1.8), q(1.2, 1.8)], { paint: wash('#E8E6D8', '#A9BABB', y, y + 1.8), step: 0.14, line: INK, shade: { dx: 0.12, dy: 0.05, soft: 0.35, alpha: 0.36 } });
  l.sheet([q(2.2, 0.22), q(1.95, 0.8), q(2.2, 1.2), q(2, 1.76), q(3.4, 1.78), q(6, 1.27), q(7.7, 0.95), q(7.9, 0.42), q(4, 0.24)], { paint: wash('#BECBC8', '#839FA8', y + 0.2, y + 1.9), shade: cut, step: 0.14, line: 0.5, hatch: Hatch.cross });
  l.sheet([q(4.6, 0.28), q(4.4, 0.9), q(4.7, 1.3), q(4.5, 1.52), q(6, 1.26), q(7.7, 0.93), q(7.84, 0.46), q(6, 0.38)], { paint: wash('#A3B8BC', '#6B8E9E', y + 0.3, y + 1.8), shade: cut, step: 0.14, line: 0.5, hatch: Hatch.cross });
  rock(l, r, x + 9, top(x + 9) + 0.25, 0.3, 0.2, PEBBLE);
}
/** Behind the tear lies a clean sheet: the sea, and the sand of the first page, hardly begun. */
function again(pts: Pt[], tear: number): LayerBuilder {
  const l = new LayerBuilder(0.5), r = rng(31), y = on(pts)(tear), x1 = pts.at(-1)![0];
  l.sheet([[tear - 1, HIGHEST, 1], [x1, HIGHEST, 1], [x1, DEEPEST, 1], [tear - 1, DEEPEST, 1]].map(([a, b]): Pt => [a!, b!, 1]), { paint: '#FBF8F0', shade: null, step: 4, line: 0 });
  sea(l, r, tear - 1, x1, y - 5, { amp: 0.03, top: '#A9CDD2', low: '#DCE9E2', glint: '#FFFFFF', drift: 0, n: 8 });
  l.sheet([[tear - 1, DEEPEST, 1], [tear - 1, y + 0.02, 1], [x1, y + 0.02, 1], [x1, DEEPEST, 1]], { paint: wash('#FAF1DC', '#F0E0C0', y, y + 4), step: 0.5, fill: 2, line: INK });
  l.sheet(torn(r, tear - 0.9, HIGHEST, y + 0.3, 0.8), { paint: '#FFFEFA', mat: Mat.torn, shade: { dx: 0.14, dy: 0.06, soft: 0.4, alpha: 0.3 }, step: 0.3, depth: 0.55 });
  return l;
}
/** What grows and lies by the path. Nothing where the stair will stand and Viskeren sits that could get in the way. */
function props(top: (x: number) => number, t: { x0: number; x1: number }, open: [number, number], tear: number): LayerBuilder {
  const l = new LayerBuilder(0.95), r = rng(9), c = { cast: true }, salt = ['#5F8579', '#86A488', '#4C7470'];
  for (const [x, n, h] of [[-3, 12, 1.7], [1, 10, 1.2], [11.4, 8, 0.8], [25.6, 11, 1.4], [29.6, 9, 1]] as const) tuft(l, r, x, top(x) + 0.12, { n, h, w: 0.055, paints: salt, ...c });
  thrift(l, r, 4.2, top(4.2) + 0.12, 5, 1, ['#DDA3AE', '#EBC3C2']); thrift(l, r, 27.4, top(27.4) + 0.12, 4, 0.9, ['#DDA3AE', '#EBC3C2']); holly(l, r, 23.6, top(23.6) + 0.16, 0.9, true); holly(l, r, -0.8, top(-0.8) + 0.16, 0.9, true);
  for (const [x, dy, s, a, p] of [[8.6, 0.42, 0.27, -0.35, '#EBD3C0'], [9.4, 0.62, 0.18, 0.5, '#F2E6D2'], [24.9, 0.5, 0.22, 0.2, '#F2E6D2']] as const) shell(l, x, top(x) + dy, s, a, p);
  const dune = { w: 0.05, lean: 0.8, dir: -1, paints: ['#8E9868', '#C3BC7C', '#75885F'], ...c } as const;
  for (const [x, n, h] of [[19, 10, 1.2], [31.4, 11, 1.3], [37.6, 11, 1.2], [44.6, 11, 1.2], [49.4, 10, 1]] as const) tuft(l, r, x, top(x) + 0.12, { n, h, ...dune });
  seedheads(l, r, 35.2, top(35.2) + 0.1, 5, 1.6, '#B0955E', -0.6); seedheads(l, r, 47, top(47) + 0.1, 5, 1.5, '#B0955E', -0.6);
  blades(l, r, 16, 54, top, { gap: 0.17, h: 0.75, w: 0.042, paints: MARRAM, lean: -0.5 });
  blades(l, r, 54, open[0], top, { gap: 0.26, h: 0.5, w: 0.035, paints: GRASS }); blades(l, r, open[1], t.x0 - 1, top, { gap: 0.2, h: 0.6, w: 0.035, paints: GRASS });
  for (let x = open[0]; x < open[1]; x += 1.5 + 1.6 * r()) { const k = r(); if (k < 0.55) tuft(l, r, x, top(x) + 0.1, { n: 5, h: 0.4, w: 0.035, paints: GRASS, shade: null }); else if (k < 0.8) for (const d of [0, 0.22]) { const y = top(x + d), h = 0.3 + 0.2 * r(); l.strip([[x + d, y + 0.05], [x + d + 0.02, y - h]], () => 0.015, { paint: '#7F9A5C', shade: null, step: 0.2, bend: { x, y, height: 0.6, flex: 0.1, wilt: 0.6 } }); l.sheet([[x + d - 0.09, y - h], [x + d, y - h - 0.09], [x + d + 0.1, y - h], [x + d, y - h + 0.07]], { paint: k < 0.68 ? '#FBF6E6' : '#E9B9C4', shade: null, step: 0.06, depth: 0.1, bend: { x, y, height: 0.6, flex: 0.1, wilt: 0.6 } }); } }
  for (const [x, w, h] of [[31.4, 0.34, 0.24], [56.6, 0.3, 0.2], [t.x0 - 2.4, 0.5, 0.36], [t.x0 - 1.6, 0.26, 0.18], [t.x1 + 1.8, 0.42, 0.3]] as const) rock(l, r, x, top(x) + 0.18, w, h, PEBBLE, c);
  // The floor of the wood.
  const wood = [t.x1 + 1, 152] as const;
  for (const [d, s] of [[2.6, 1], [6.4, 1.3], [9.6, 0.9], [14.4, 1.2], [19, 1]] as const) fern(l, r, t.x1 + d, top(t.x1 + d) + 0.12, s, FERN, c);
  caps(l, r, t.x1 + 4.4, top(t.x1 + 4.4) + 0.05, 4, 0.55, '#C98A58', '#F0E3C2', true); caps(l, r, t.x1 + 16.6, top(t.x1 + 16.6) + 0.05, 5, 0.5, '#B8A0A8', '#E6E0DC', true); crozier(l, t.x1 + 8, top(t.x1 + 8) + 0.1, 0.9, 1, '#A9BE5C');
  // At night they shine, as they did in the hollow.
  for (const d of [4.4, 16.6]) { const x = t.x1 + d, y = top(x); l.glow(x + 0.3, y - 0.3, 1.9, 1.1, '#6FD0BE', Mat.glow, true); l.glow(x + 0.3, y - 0.35, 0.6, 0.4, '#C8F4E0', Mat.pulse, true); }
  litter(l, r, wood[0], wood[1], top, 40, 0.32, ['#C8A25A', '#A67E48', '#D9BC6E', '#9CA85E']);
  // Slate, and the stub the thread was tied to.
  const slate = ['#8FA39C', '#B4C4B8', '#6C8088'];
  for (const [x, n, h] of [[153.6, 9, 1], [159.4, 10, 1.1], [167.4, 10, 1.2]] as const) tuft(l, r, x, top(x) + 0.12, { n, h, w: 0.045, lean: 0.6, dir: -1, paints: slate, ...c });
  for (const [x, w, h] of [[155.2, 0.6, 0.44], [156.2, 0.32, 0.22], [163.6, 0.5, 0.34], [169.6, 0.4, 0.26]] as const) rock(l, r, x, top(x) + 0.18, w, h, [['#D0C8D6', '#77719A'], ['#BDB6CC', '#67628E']], c);
  blades(l, r, 150, tear - 1, top, { gap: 0.28, h: 0.5, w: 0.035, paints: slate, lean: -0.5 });
  return l;
}
/** What one can climb on here: the stones in the water, the smooth tree with its branch, and the arch. Where the rules have them, exactly. */
function perches(page: PageDef, top: (x: number) => number, t: { x0: number; x1: number }): LayerBuilder {
  const l = new LayerBuilder(0.9), r = rng(19), tr = page.tree, lies = page.ledges.map((q, i) => ({ ...q, tree: i === tr?.branch }));
  steps(l, r, lies.filter((q) => q.x0 > t.x0 && q.x1 < t.x1), top, INK);
  for (const q of lies) { if (q.tree) smoothTree(l, r, (y) => tr!.x + 0.05 + 0.5 * clamp((top(tr!.x) - y) / (top(tr!.x) - tr!.top), 0, 1.3), top(tr!.x + 1), { x1: q.x1, y: q.y }, INK); else if (q.x0 > t.x1) arch(l, r, q.x0, q.x1, q.y, top, INK); }
  return l;
}
/** Leaves and scraps over the dunes and the hill, for when it blows. */
function wind(top: (x: number) => number): LayerBuilder {
  const l = new LayerBuilder(), r = rng(66);
  for (let i = 0; i < 20; i++) { const x = -4 + 62 * ((i * 0.618) % 1), y = top(x) - 1.5 - 9 * r(), a = r() * 6, p: Pt[] = Array.from({ length: 8 }, (_, k): Pt => [x + 2.4 * k, y + 0.5 * Math.sin(k * 0.9 + a)]), leaf = i % 2 === 0; l.stream(p, leaf ? 0.1 + 0.06 * r() : 0.08 + 0.1 * r(), 6 + 3 * r(), r(), ['#FFFDF6', '#B9B27C', '#E4ECEC', '#D9A05E'][i % 4]!, leaf ? Air.leaf : Air.strip); }
  return l;
}
function light(t: { x0: number; x1: number }): LayerBuilder {
  const l = new LayerBuilder();
  shaft(l, t.x1 - 3, -24, t.x1 + 14, 0, 0.9, 3, [0.22, 0.22, 0.12]); shaft(l, t.x1 + 7, -25, t.x1 + 25, -0.5, 0.7, 2.4, [0.2, 0.19, 0.11]); shaft(l, 86, -30, 108, 0, 1, 3.6, [0.12, 0.12, 0.08]);
  return l;
}
/** What one runs past: dark, close to the eye, low. */
function verge(t: { x1: number }): LayerBuilder {
  const l = new LayerBuilder(0.3, false), r = rng(83), x = (X: number) => A.x + (X - A.x) * 1.35, tone = ramp([[10, '#5E8084', '#3F6070'], [44, '#7C8660', '#56684E'], [90, '#5F7F50', '#3C5C48'], [140, '#3F6248', '#25443E'], [164, '#5C5A80', '#3C3A62']]);
  for (let X = -8; X < 180; X += 4.6 + 4.2 * r()) {
    const c = [0.1, 0.5, 0.95].map((k): Paint => () => tone(X, k)), h = (X > 54 && X < 100 ? 2 : 2.9) + 1.1 * r();
    if (X > t.x1 - 2 && X < 154 && r() < 0.8) fern(l, r, x(X), 0.2, h, c, { fronds: 5, shade: null }); else tuft(l, r, x(X), 0.2, { n: 8, h, w: 0.1, lean: 0.4, shade: null, paints: c, wilt: 0.3 });
  }
  return l;
}

function build(page: PageDef): Scene {
  // Vertices that only wait for the stair lie on a straight line: they are not seen.
  const all = blocks(page.ground)[0]!.pts, pts = all.filter((p, i) => { const a = all[i - 1], b = all[i + 1]; return !a || !b || Math.abs(p[1] - a[1]) + Math.abs(b[1] - p[1]) > 0.001; }), top = on(pts), tear = page.width + 1.4;
  const pool = page.zones.find((z) => z.kind === 'water')?.rect ?? { x0: 105, x1: 129, y0: 0.5, y1: 1.7 }, g = page.giant!, open: [number, number] = [g.stair.x0 - 3, g.x + 12];
  const far = (paper: LayerBuilder, par: number, o: Partial<LayerDef> = {}): LayerDef => ({ paper, par, thick: 0.05, ...o });
  return {
    anchor: A,
    sky: { top: hex('#6FA3BE'), mid: hex('#CBDDE0'), low: hex('#F3E9D6'), band: hex('#DCD8D2'), sun: hex('#FBEFD0'), horizon: 0.55, sunAt: [-0.31, -0.115, 0.26, 0.17], cloud: [0.47, 0.45, 0.2, 0.35] },
    far: [
      far(skyline(), 0.05, { thick: 0.03, haze: 0.34, soft: 1.8 }), far(bay(), 0.11, { thick: 0.03, haze: 0.24, soft: 1.5 }), far(coast(), 0.19, { thick: 0.04, haze: 0.17, soft: 1.3 }), far(strand_(), 0.27, { haze: 0.12, soft: 1.2 }),
      far(marks(), 0.37, { haze: 0.07 }), far(middle(), 0.58, { thick: 0.06, haze: 0.03 }), far(close(pool), 0.82, { thick: 0.07 }), far(again(all, tear), 0.995, { thick: 0.06 }), far(tarn(pool), 0.9, { thick: 0.07 }),
    ],
    ground: { paper: ground(pts, tear), par: 1, thick: 0.09, push: true },
    near: [{ paper: perches(page, top, pool), par: 1, thick: 0.08, push: true }, { paper: props(top, pool, open, tear), par: 1, thick: 0.07, push: true }, { paper: wind(top), par: 1, thick: 0.05 }, { paper: light(pool), par: 0.9, thick: 0.05 }],
    over: { paper: new LayerBuilder(), par: 1, thick: 0.06 },
    front: [{ paper: verge(pool), par: 1.35, thick: 0.09, soft: 3.4, sill: -12 }],
    water: { surface: hex('#3F6E70'), deep: hex('#10262E'), glint: hex('#DCEBE0'), veil: 0.55 },
    wisp: { x: 84, y: -5, size: 0.001, par: 0.05, after: 0, paper: hex('#FFF9EC'), graphite: hex('#5E6480'), lead: 0, fade: [-2, 1], pose: { yaw: 90, hip: [0, 4.6], spine: [4, 10, 20], right: [6, 10], left: [6, 10], legRight: [2, -2], legLeft: [-2, -4] } },
    birds: [{ x: 64, y: -15, size: 0.42, fly: 5, par: 0.1 }, { x: 67, y: -16.2, size: 0.34, fly: 5.6, par: 0.1 }, { x: 101, y: -21, size: 0.4, fly: 4.4, par: 0.34 }, { x: 103, y: -22, size: 0.34, fly: 5, par: 0.34 }, { x: 21.4, y: top(21.4) - 0.28, size: 0.6, fly: 0, par: 1 }, { x: 28.6, y: top(28.6) - 0.28, size: 0.56, fly: 0, par: 1 }],
    hours: { skyline: { y: level(0.05), par: 0.05 }, worms: [[pool.x0 - 2, 2.4], [pool.x1 + 5, 2.2], [page.tree ? page.tree.x + 8 : pool.x1 + 20, 2.6]].map(([x, h]) => ({ x: x!, y: top(x!) - h! })) },
    air: hex('#DFE9EA'), shade: hex('#2F4A5E'), sun: [-10, -6, 0.5], cast: [0.9, 0.28, 0.4], sand: hex('#EFE3C2'), dust: [0.12, 0],
  };
}
export const white: Place = {
  light: { x: -0.62, y: -0.78, color: [1.02, 1, 0.95] },
  grade: { warm: [1.03, 1.01, 0.98], cool: [0.97, 0.99, 1.02], sun: [0.3, 0.3] },
  build,
};
