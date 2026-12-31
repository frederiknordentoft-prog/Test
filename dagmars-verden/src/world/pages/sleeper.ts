import { clamp, lerp, smooth } from '../../core/math';
import { hex, type RGB } from '../../core/palette';
import { rng, type Rng } from '../../core/rng';
import type { PageDef } from '../../sim/page';
import { beast } from '../beast';
import { Air, Hatch, INK, LayerBuilder, Mat, mix3, wash, type Paint, type Shade } from '../builder';
import { tuft } from '../flora';
import { bank } from '../foreground';
import { caps, column, crozier, deep, fern, foliage, limb, litter, moss, type Wood } from '../forest';
import type { Pt } from '../geom';
import { shaft, sunDisc } from '../heaven';
import { blocks, on, pocket, roots, slab, slopeStrokes, strata, FLOOR } from '../land';
import { rock, type Greys } from '../rock';
import type { LayerDef, Scene } from '../scene';
import { well } from '../well';
import type { Place } from '../places';

const ANCHOR = { x: 28, y: -9 }, SUN = { x: 13.2, y: -9.6 };
const FERN = ['#7FA35C', '#5F8A54', '#43704F'], GRASS = ['#8FA765', '#6B8A58', '#B3BA74'], DUSKFERN = ['#4E7466', '#5F8A6E', '#3D5F62'];
const STONE: Greys = [['#B9C0A4', '#66758A'], ['#A3AF98', '#56647C'], ['#CDCBA8', '#7A8490']];
const LEAVES = ['#C79A54', '#A9B064', '#8E6F56', '#DCC58A', '#7F8A5A'];
const mixed = (a: string, b: string, t: number) => '#' + mix3(hex(a), hex(b), clamp(t, 0, 1)).map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
/** The farther right, the more it is night. */
const dusk = (w: Wood, night: Wood, k: number): Wood => ({ light: mixed(w.light, night.light, k), mid: mixed(w.mid, night.mid, k), shade: mixed(w.shade, night.shade, k), deep: mixed(w.deep, night.deep, k) });

/** Ferns by the dozen, for where nobody looks closely: a frond is one strip with teeth. */
function bracken(l: LayerBuilder, r: Rng, x: number, y: number, s: number, paints: readonly string[], n = 6, teeth = 23) {
  for (let i = 0; i < n; i++) {
    const k = 1 - i / n, a = (i % 2 ? 1 : -1) * k * 1.15 + (r() - 0.5) * 0.3, len = s * (0.75 + 0.5 * r()), dx = Math.sin(a) * len, dy = Math.cos(a) * len, sag = len * (0.15 + 0.55 * Math.abs(a) * r()), side = Math.sign(a) * 0.12 * len;
    const line = Array.from({ length: teeth + 1 }, (_, j): [number, number] => { const t = j / teeth; return [x + dx * t * (1 + 0.2 * t) + side * t * t, y + 0.05 - dy * t + sag * t ** 2.6]; });
    l.strip(line, (t) => len * 0.18 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.87)) ** 0.8 * (Math.round(t * teeth) % 2 ? 1 : 0.14) * Math.min(1, 0.1 + t * 4) + 0.008, { paint: paints[Math.floor(r() * paints.length)]!, bend: { x, y, height: s, flex: 0.08, wilt: 0.45 }, shade: null, line: 0.2, raw: true });
  }
}
type Row = { par: number; seed: number; floor: number; day: Wood; night: Wood; mist: string; trees: readonly (readonly [x: number, w: number, lean: number])[]; ground: [string, string] };
/** One row of the forest: old trunks out of the mist, and the ground they stand on. */
function row(o: Row): LayerBuilder {
  const l = new LayerBuilder(0.2 + 0.4 * o.par), r = rng(o.seed), to = deep(ANCHOR, o.par), p = o.par, near = p > 0.4, high = ANCHOR.y - 21;
  for (const [X, w, lean] of o.trees) {
    const [x, y] = to(X, o.floor + 0.5 * Math.sin(X)), k = smooth(16, 60, X), tones = dusk(o.day, o.night, k), mist = hex(mixed(o.mist, o.night.mid, k * 0.5)), foot = y + 0.6 * p;
    if (near) { column(l, r, { x, w: w * p, foot, top: high, lean: lean * p, flare: 0.9, tones, sun: -0.75, ridges: 4, cracks: 5, line: 0.45, sink: { from: y - 7 * p, to: y + 0.4 * p, into: mixed(o.mist, o.night.mid, k * 0.5), most: 0.8 }, show: [-24, foot], knots: [{ x: x + 0.2 * w * p, y: y - (6 + 5 * r()) * p, s: 0.34 * p }] }); continue; }
    const side = (d: 1 | -1, v: number): Pt => { const q = (foot - v) / (foot - high); return [x + lean * p * q * q + 0.12 * w * p * Math.sin(v * 0.5 + X) + d * w * p * (1 - 0.35 * q + 0.8 * Math.exp(-(foot - v) / (0.8 * w * p))), v]; }, ys = [0, 0.3, 0.8, 2, 4.5, 8, 12, 17].map((v) => foot - v).filter((v) => v > high);
    const c = hex(tones.mid), settle = (q: RGB, v: number) => mix3(q, mist, 0.75 * smooth(y - 7 * p, y, v));
    l.sheet([...ys.map((v) => side(-1, v)), side(-1, high), side(1, high), ...ys.reverse().map((v) => side(1, v))].map((q, i, all): Pt => (i === 0 || i === all.length - 1 ? [q[0], q[1], 1] : q)), { paint: (_x, v) => settle(c, v), shade: null, step: 0.7, depth: 0.24, hatch: Hatch.fall });
    // Its two sides: one in the sun, one turned away.
    for (const [d, tone, q] of [[-0.62, tones.light, 0.3], [0.5, tones.shade, 0.46]] as const) l.strip([high, ...ys].map((v): Pt => { const a = side(-1, v), b = side(1, v); return [lerp(a[0], b[0], 0.5 + d / 2), v]; }), () => w * p * q, { paint: (_x, v) => settle(hex(tone), v), mat: Mat.sheet, line: 0, shade: null, step: 0.8 });
  }
  const line = (x: number) => { const X = ANCHOR.x + (x - ANCHOR.x) / p; return to(X, o.floor + 0.7 * Math.sin(X * 0.23 + o.seed) + 0.35 * Math.sin(X * 0.61))[1]; }, pts: Pt[] = [], x0 = ANCHOR.x - 23 - 22 * p, x1 = ANCHOR.x + 23 + 45 * p;
  for (let x = x0; x <= x1; x += 1.6) pts.push([x, line(x)]);
  l.sheet(slab(pts, 6), { paint: (x, y) => mix3(mix3(hex(o.ground[0]), hex(o.ground[1]), clamp((y - line(x)) / (6 * p), 0, 1)), hex(o.night.shade), 0.5 * smooth(20, 66, ANCHOR.x + (x - ANCHOR.x) / p)), shade: { dx: 0.1, dy: -0.1, soft: 0.6, alpha: 0.2 }, step: 0.4, fill: 1.4, depth: 1.6, hatch: Hatch.slope, follow: line });
  slopeStrokes(l, r, line, to(-40, 0)[0], to(30, 0)[0], near ? 16 : 12, 3 * p, [mixed(o.ground[0], '#F4EFB4', 0.6), mixed(o.ground[0], '#F4EFB4', 0.35)], near ? 0.9 : 0.6);
  if (near) for (let X = -40; X < 116; X += 2 + 3.2 * r()) { const [x] = to(X, 0); bracken(l, r, x, line(x) + 0.1, p * (1.2 + 1.3 * r()), X > 44 ? ['#5E7F7C', '#4B6A72'] : ['#93B06C', '#7A9E66', '#A9BF78'], 5); }
  return l;
}
/** What stands right behind the path: big old trunks, and ferns up to the knee of them. */
function thicket(page: PageDef, top: (x: number) => number, x0: number, x1: number): LayerBuilder {
  const par = 0.86, l = new LayerBuilder(0.6), r = rng(47), to = deep(ANCHOR, par), line = (X: number) => (X < x0 ? Math.min(top(X), lerp(-1.4, 0, smooth(8, 16, X))) : X > x1 ? top(X) : 0) - 0.5 - 0.3 * Math.sin(X * 0.9);
  const OAK: Wood = { light: '#D3C489', mid: '#75714F', shade: '#39494A', deep: '#1B2A30' }, NIGHT: Wood = { light: '#8492A0', mid: '#465572', shade: '#2C3858', deep: '#182240' }, gx = page.goal.x;
  for (const [X, w, lean, tones] of [[-5.2, 1.6, 1.2, OAK], [gx - 1.8, 1.0, -1.2, NIGHT], [gx + 8.6, 1.75, -1.8, NIGHT], [gx + 21, 1.3, 1, NIGHT]] as const) { const [x, y] = to(X, line(X)); column(l, r, { x, w: w * par, foot: y + 1.2, top: -31, lean, flare: 1.1, tones, sun: -0.72, ridges: 5, cracks: 6, line: 0.6, knots: w > 1.5 ? [{ x: x + 0.3, y: y - 6.4, s: 0.5 }] : [], sink: { from: y - 3, to: y + 0.4, into: X < 20 ? '#7F8A5E' : '#3A4E66', most: 0.55 }, show: [-27, y + 1] }); }
  const hill: Pt[] = [];
  for (let X = -24; X <= 100; X += 1.5) hill.push(to(X, line(X)));
  const low = on(hill);
  l.sheet(slab(hill, 8), { paint: (x, y) => mix3(mix3(hex('#7F9A5C'), hex('#36584C'), clamp((y - low(x)) / 2.4, 0, 1)), hex('#2E4260'), 0.7 * smooth(34, 60, x)), shade: { dx: 0.1, dy: -0.08, soft: 0.6, alpha: 0.3 }, step: 0.35, fill: 1.2, hatch: Hatch.slope, follow: low });
  for (let X = -14; X < 88; X += (X > x0 + 3 && X < x1 - 3 ? 40 : 1.2 + 1.6 * r())) { const [x] = to(X, 0); bracken(l, r, x, low(x) + 0.2, 1.2 + 1.1 * r(), X > 40 ? ['#4B6E6C', '#3C5A66', '#5D7F72'] : ['#8AA75A', '#6B8F54', '#4F7850'], 6, 27); }
  return l;
}
/** Where the light comes in, and the first leaves that hang into it. */
function far(): LayerDef[] {
  const glow = new LayerBuilder(0.2), r = rng(12);
  sunDisc(glow, SUN.x, SUN.y, 1.2, '#FFFBE0', '#6E5E24');
  const PALE: Wood = { light: '#EDEBB8', mid: '#C6D3A0', shade: '#A9C09A', deep: '#86A488' }, PALEN: Wood = { light: '#B9CAB0', mid: '#98B0A8', shade: '#829CA4', deep: '#6C8494' };
  const MIDW: Wood = { light: '#E2DB98', mid: '#98AE7C', shade: '#6C8E78', deep: '#4F7268' }, MIDN: Wood = { light: '#8FA79C', mid: '#64828A', shade: '#4F6A80', deep: '#3D546E' };
  const NEARW: Wood = { light: '#DCCF8C', mid: '#7C8460', shade: '#46605A', deep: '#243E40' }, NEARN: Wood = { light: '#7C8E94', mid: '#4C6076', shade: '#3A4A6C', deep: '#242F4C' };
  const a = row({ par: 0.12, seed: 21, floor: -3.5, day: PALE, night: PALEN, mist: '#EDECBC', ground: ['#E3E5AE', '#CBD69E'], trees: [[-120, 1.7, 2], [-92, 1.3, -3], [-76, 1.9, 1], [-52, 1.2, 0], [-14, 1.5, 2], [2, 1.1, -2], [12, 0.8, 1], [62, 1.2, 3], [80, 1.7, -2], [104, 1.4, 0], [128, 1.9, 2], [160, 1.3, 0], [184, 1.7, 1], [212, 1.4, -2]] });
  const b = row({ par: 0.26, seed: 34, floor: -2.2, day: MIDW, night: MIDN, mist: '#DCE2AA', ground: ['#CBD494', '#A3BB80'], trees: [[-46, 1.6, 2], [-30, 1.1, -2], [-6, 1.5, 1.4], [1, 0.8, -1], [22, 1.15, -1], [50, 1.7, 2], [64, 1.0, -2], [73, 1.6, 0], [94, 1.2, 1.5], [108, 1.7, 0], [124, 1.1, 1], [140, 1.6, -1]] });
  const c = row({ par: 0.52, seed: 55, floor: -1.2, day: NEARW, night: NEARN, mist: '#A9BC82', ground: ['#A3B970', '#4F7458'], trees: [[-31, 1.7, 2], [36.5, 1.9, 1.2], [47, 1.0, -1], [68, 1.5, 1], [84, 1.4, -2], [103, 1.7, 1]] });
  // The roof of leaves: dark, and thin enough at its rim for the light to come through.
  const roof = new LayerBuilder(0.3), at = deep(ANCHOR, 0.4), rim = (X: number) => -24.5 - 6 * smooth(-2, 26, X) * smooth(66, 34, X) + 1.6 * Math.sin(X * 0.31) + Math.sin(X * 0.83), S: Shade = { dx: 0.06, dy: 0.3, soft: 0.6, alpha: 0.2 };
  const leaf = (X: number, d: number): Paint => { const k = smooth(8, 58, X), hi = hex(mixed('#D5DB84', '#7E9E96', k)), md = hex(mixed('#6F9258', '#46687A', k)), lo = hex(mixed('#2C5046', '#22365A', k)); return (_x, y) => { const e = (at(0, rim(X) + 0.5)[1] - y) / 3.4 + d; return e < 0.5 ? mix3(hi, md, clamp(e * 2, 0, 1)) : mix3(md, lo, clamp(e * 2 - 1, 0, 1)); }; };
  const under: Pt[] = [];
  for (let X = -50; X <= 112; X += 5) under.push(at(X, rim(X) - 6));
  roof.sheet([[under[0]![0], -34, 1], [under[0]![0], under[0]![1], 1], ...under.slice(1, -1), [under.at(-1)![0], under.at(-1)![1], 1], [under.at(-1)![0], -34, 1]], { paint: (x) => { const k = smooth(8, 58, ANCHOR.x + (x - ANCHOR.x) / 0.4); return hex(mixed('#2C5046', '#22365A', k)); }, shade: null, step: 0.6, line: 0 });
  for (const [up, w, tip, d] of [[5.6, 7.5, 0.9, 0.55], [4.0, 5.6, 0.6, 0.28], [0.3, 4, 0.3, 0]] as const) for (let X = -46; X < 108; X += w * (d ? 1 + 0.5 * r() : 0.4 + 0.35 * r())) { const s = w * (0.45 + (d ? 0.75 : 0.5) * r()) * 0.4, [x, y] = at(X, rim(X) - up - (d ? 1 : 2.6) * r()); foliage(roof, r, x, y, s * 1.35, s * (d ? 0.62 : 0.5), tip, leaf(X, d), { shade: S, line: 0.15, fill: 1.1 }); }
  return [
    { paper: glow, par: 0.04, thick: 0.03, haze: 0.04, soft: 1.8 }, { paper: a, par: 0.12, thick: 0.03, haze: 0.22, soft: 2 }, { paper: b, par: 0.26, thick: 0.04, haze: 0.12, soft: 1.5 },
    { paper: roof, par: 0.4, thick: 0.03, haze: 0.05, soft: 1.8, tone: [0.46, 0.88] }, { paper: c, par: 0.52, thick: 0.06, haze: 0.05, soft: 1.1 },
  ];
}

/** The path up to the nose, the path behind the tail, and between them the hollow it has pressed into the ground. */
function ground(page: PageDef, top: (x: number) => number, x0: number, x1: number, bed: number): LayerBuilder {
  const l = new LayerBuilder(1), r = rng(5), all = blocks(page.ground)[0]!.pts;
  const left: Pt[] = [...all.filter((p) => p[0] < x0), [x0, top(x0), 1]], right: Pt[] = [[x1 - 3, top(x1) + 1.6, 1], [x1, top(x1), 1], ...all.filter((p) => p[0] > x1)];
  const S: Shade = { dx: 0.1, dy: -0.06, soft: 0.7, alpha: 0.34 };
  l.sheet([[x0 - 1, FLOOR, 1], [x0 - 1, bed - 1.6, 1], [x0 + 6, bed - 0.7], [(x0 + x1) / 2, bed - 0.5], [x1 - 5, bed - 0.9], [x1 + 1, bed - 1.8, 1], [x1 + 1, FLOOR, 1]], { paint: wash('#3A4858', '#4A4A4C', bed - 1, bed + 3), shade: null, step: 0.4, line: 0.3 });
  const earth = (cool: number): Paint => (x, y) => mix3(mix3(hex('#C2B27C'), hex('#6F6C58'), clamp((y - top(x)) / 3.2, 0, 1)), hex('#454C68'), cool);
  for (const [pts, cool] of [[left, 0.05], [right, 0.34]] as const) l.sheet(slab(pts), { paint: earth(cool), shade: S, step: 0.25, fill: 1.2, line: INK, hatch: Hatch.slope, follow: top });
  slopeStrokes(l, r, (x) => top(x) + 0.5, -20, x0 - 1, 40, 0.9, ['#D9C98E', '#8E8A64', '#B8A874']); slopeStrokes(l, r, (x) => top(x) + 0.5, x1, 90, 24, 0.9, ['#8A9080', '#5E6478', '#A3A284']);
  const [bx, by] = brink(page), face = (y: number) => { let x = bx; while (x < x0 - 1 && top(x) < y) x += 0.05; return x; };
  // The bluff, cut through: earth in layers, the roots of the big tree, and the rock it stands on.
  for (const [k, hi, lo] of [[1.5, '#A89A6C', '#7E7458'], [3.3, '#7F765C', '#5C5A56']] as const) {
    const q: Pt[] = [];
    for (let x = -20; x < x0 + 4; x += 1.2) q.push([x, Math.max(top(Math.min(x, x0)) + 0.5, by + k + 0.3 * Math.sin(x * 0.5 + k) + 0.12 * Math.sin(x * 1.4))]);
    l.sheet(slab(q), { paint: wash(hi, lo, by + k, by + k + 2.4), shade: { dx: 0.04, dy: -0.12, soft: 0.45, alpha: 0.26 }, step: 0.35, depth: 1.1, line: 0.35, hatch: Hatch.level });
  }
  const ROOT: Wood = { light: '#D6C594', mid: '#94845E', shade: '#5C5650', deep: '#33343C' };
  for (const [a, b, c, w] of [[2.2, 1.1, 5.4, 0.3], [0.4, 2.1, 3.6, 0.24], [-1.4, 3.1, 1.2, 0.2]] as const) limb(l, r, { pts: [[-4.6, by - 0.1], [-4.2 + a * 0.4 + 0.6, by + b * 0.55 + 0.3], [-3 + (c - 1) * 0.5, by + b + 0.35], [-3 + c, by + b * 1.2 + 0.2], [-1 + c * 1.15, by + b * 1.45 + 0.7]], w: [w, 0.03], tones: ROOT, sun: { x: -0.5, y: -0.85 }, rings: 3, line: 0.4 });
  let y = by + 0.62;
  for (const [h, back, len, t] of [[0.95, 0.12, 3.0, 0.1], [1.3, 0.55, 4.3, 0.45], [0.7, 0.2, 3.6, 0.0], [1.25, 0.6, 5.6, 0.55], [1.1, 0.25, 4.8, 0.3]] as const) {
    // One bed: two blocks, dipping away from the edge, the outer one broken off where the slope cuts it.
    const a = face(y) - back, b = face(y + h) - back * 0.7, m = a - len * (0.3 + 0.3 * r()), z = a - len, j = () => (r() - 0.5) * 0.2, lit = mixed('#DCD6AC', '#93A198', t), dip = (x: number, v: number, c: 1 = 1): Pt => [x, v + (a - x) * 0.13, c], bottom = Math.min(y + h + 0.05, 2);
    const block = (p: Pt[], dim: number) => l.sheet(p, { paint: (x, v) => mix3(hex(mixed(lit, '#5C6A74', dim)), hex('#56646E'), clamp((v - y - (a - x) * 0.13) / h, 0, 1) * 0.7), shade: { dx: 0.09, dy: 0.12, soft: 0.35, alpha: 0.45 }, step: 0.24, depth: 0.55, line: 0.6, hatch: Hatch.level });
    block([dip(z, y + 0.1), dip(z + len * 0.22, y + j()), dip(m + 0.1, y + 0.05), dip(m - 0.1 + j(), y + h * 0.5), dip(m - 0.02, bottom), dip(z + len * 0.3, bottom + j()), dip(z + 0.12, bottom - 0.05), dip(z - 0.08 + j(), y + h * 0.5)], 0.3);
    block([dip(m, y + 0.02), dip(m + (a - m) * 0.55, y + j() * 0.6), [a, y, 1], [a + 0.1, y + h * 0.32, 1], [b - 0.08, bottom, 1], dip(m + 0.12 + j(), bottom), dip(m + 0.02 + j(), y + h * 0.5)], 0);
    y += h;
  }
  const low = (x: number) => (x < x0 ? Math.max(top(x), -2.4) : x > x1 ? top(x) : bed - 1.6);
  strata(l, { x0: all[0]![0], x1: all[all.length - 1]![0], pts: all }, low, [
    { k: 2.6, amp: 0.36, f: 0.21, paint: (x, y) => mix3(hex('#8A7A5C'), hex('#4A4C5E'), 0.3 * smooth(3, 6, y) + 0.5 * smooth(20, 56, x)) }, { k: 4.6, amp: 0.5, f: 0.17, paint: wash('#4F4C54', '#33364A', 3.4, 6.5) },
  ]);
  for (const [x, d, w] of [[-2, 3.4, 1.2], [5.6, 4.6, 1], [17.4, 2.0, 0.9], [56, 2.2, 1.2], [64, 2.5, 1]] as const) pocket(l, r, x, top(x) + d, w, ['#CFC79E', '#8E94A0', '#B0A886']);
  for (const [x, h] of [[-3, 2.6], [1.5, 2.0], [bx - 1, 2.4], [bx + 3.4, 1.8], [53.4, 1.8], [62, 2.1]] as const) roots(l, r, x, top(x) + 0.3, h, '#A8946C');
  moss(l, r, -20, bx + 0.7, top, 0.36, ['#C6CC74', '#5C7A4C'], { line: INK, puff: 0.05 });
  moss(l, r, bx + 2.2, x0 - 3.2, top, 0.24, ['#AEB968', '#64804E'], { line: INK, puff: 0.02 });
  moss(l, r, x1 + 0.6, 92, top, 0.32, ['#8FA56C', '#46655C'], { line: INK, puff: 0.03 });
  return l;
}
/** The edge one can sail from: the last level ground before the slope down to the sleeper. */
function brink(page: PageDef): [number, number] {
  const g = page.ground, x0 = page.sleeper!.body.x0;
  for (let i = 1; i + 1 < g.length && g[i]![0] < x0; i++) if (g[i + 1]![1] - g[i]![1] > 0.4 * (g[i + 1]![0] - g[i]![0])) return [g[i]![0], g[i]![1]];
  return [x0 - 11, profileTop(g)];
}
const profileTop = (g: PageDef['ground']) => Math.min(...g.map((p) => p[1]));

function things(page: PageDef, top: (x: number) => number, x0: number, x1: number, bed: number): [LayerBuilder, LayerDef] {
  const l = new LayerBuilder(0.9), r = rng(9), gx = page.goal.x, [bx, by] = brink(page), OAK: Wood = { light: '#CFC088', mid: '#7F7A5C', shade: '#434C54', deep: '#1E2836' };
  // Loose earth and leaves have drifted up against it: here it goes into the ground.
  const drift = (x: number) => bed + 0.05 + 0.25 * smooth(x0 + 9, x0 + 4, x) + 0.2 * Math.sin(x * 0.8) + 0.12 * Math.sin(x * 2.1 + 1) + 5 * smooth(x0 - 0.6, x0 - 4, x) + 0.5 * smooth(x1 - 1, x1 + 2, x) + 6 * smooth(x1 + 0.4, x1 + 5, x), p: Pt[] = [];
  for (let x = x0 - 4; x <= x1 + 5; x += 0.9) p.push([x, drift(x)]);
  l.sheet(slab(p), { paint: (x, y) => mix3(mix3(hex('#75725A'), hex('#3C4152'), clamp((y - bed) / 2.2, 0, 1)), hex('#333B58'), 0.5 * smooth(x0, x1, x)), shade: { dx: 0.02, dy: -0.16, soft: 0.5, alpha: 0.5 }, step: 0.25, fill: 0.9, line: 0.5, hatch: Hatch.slope, follow: drift });
  litter(l, r, x0 - 2, x1 + 1, drift, 90, 0.4, LEAVES, 0.8);
  for (let x = x0 + 5.4; x < x1; x += 2.6 + 3.4 * r()) bracken(l, r, x, drift(x) + 0.15, 0.8 + 0.7 * r(), x < 34 ? FERN : DUSKFERN, 6, 33);
  // Everything that grows on the bluff leans out over the edge.
  for (const [d, n, h, a] of [[0.35, 9, 1.1, 1.0], [-0.7, 8, 0.8, 0.8], [1.1, 7, 0.7, 0.9]] as const) tuft(l, r, bx + d, top(bx + d) + 0.12, { n, h, w: 0.05, lean: a, paints: GRASS, cast: true });
  fern(l, r, bx - 4.6, top(bx - 4.6) + 0.1, 1.5, FERN, { cast: true }); fern(l, r, -1.4, top(-1.4) + 0.1, 1.2, FERN, { cast: true, lean: 0.4 });
  crozier(l, bx - 3.2, top(bx - 3.2), 1.0, 1, '#7FA35C');
  limb(l, r, { pts: [[bx + 0.1, by + 0.9], [bx + 1.4, by + 0.75], [bx + 2.6, by + 0.95], [bx + 3.3, by + 0.6]], w: [0.24, 0.05], tones: OAK, sun: { x: -0.6, y: -0.8 }, rings: 3, line: 0.5 });
  for (const [x, h] of [[bx + 4.3, 0.9], [x0 - 2.6, 0.7], [x1 + 1.2, 1.0], [gx + 4.2, 1.2], [gx + 11.6, 1.5]] as const) fern(l, r, x, top(x) + 0.12, h, x > x1 ? DUSKFERN : FERN, { cast: true, lean: 0.2 });
  caps(l, r, x0 - 4.6, top(x0 - 4.6), 4, 0.5, '#C98E54', '#E3D8B8', true); caps(l, r, gx - 4.2, top(gx - 4.2), 5, 0.55, '#A8A0B8', '#D3D3DC', true);
  for (const [x, w, h] of [[bx + 5.8, 0.4, 0.28], [bx + 6.5, 0.22, 0.15], [gx + 5.4, 0.42, 0.3], [x1 + 2.4, 0.3, 0.2]] as const) rock(l, r, x, top(x) + 0.16, w, h, STONE, { cast: true });
  litter(l, r, bx - 8, x0 - 1, top, 46, 0.32, LEAVES); litter(l, r, x1 + 0.5, gx + 14, top, 40, 0.32, ['#8E8AA0', '#A3A284', '#6E7A78', '#B59A6E']);
  return [l, well(l, gx, top, ['#A9AE84', '#5E6A66'], STONE)];
}
/** Seeds let go at the edge of the bluff, sail over the sleeper and come down behind it. */
function air(page: PageDef, x0: number, x1: number): LayerBuilder {
  const l = new LayerBuilder(), r = rng(66), [bx, by] = brink(page);
  // Each rides one stretch of the way; the next one takes over from it.
  for (let i = 0; i < 14; i++) {
    const a = r(), h = by - 1.2 - 2.6 * a, way: Pt[] = [[bx - 6, by - 0.6 - a], [bx, h + 0.3], [lerp(bx, x0, 0.8), h - 0.6 - a], [lerp(x0, x1, 0.35), h - 1.4], [lerp(x0, x1, 0.75), h - 0.2 + a], [x1 + 4, by + 3 + 2 * a]], from = (i % 4) * 0.21;
    l.stream(Array.from({ length: 7 }, (_, j): Pt => { const q = (from + 0.37 * (j / 6)) * 5, k = Math.min(4, Math.floor(q)), f = q - k, A = way[k]!, B = way[k + 1]!; return [lerp(A[0], B[0], f), lerp(A[1], B[1], f * f * (3 - 2 * f))]; }), 0.07 + 0.05 * r(), 1.5 + 0.9 * r(), i / 14 + 0.06 * r(), ['#FFFBE6', '#DCC58A', '#FFFBE6'][i % 3]!, Air.leaf);
  }
  return l;
}
function light(page: PageDef, top: (x: number) => number): LayerBuilder {
  const l = new LayerBuilder(), r = rng(3), gx = page.goal.x;
  shaft(l, 2, -24, 25, -0.5, 0.7, 2.6, [0.26, 0.24, 0.11]); shaft(l, 8, -26, 34, -4, 0.6, 1.9, [0.20, 0.19, 0.09]); shaft(l, -8, -22, 9, -5, 0.8, 1.8, [0.22, 0.20, 0.09]);
  for (let i = 0; i < 11; i++) { const x = i < 4 ? 40 + 9 * r() : gx - 4 + 16 * r(), y = Math.min(top(x), 0) - 0.9 - 3.4 * r(), s = 0.10 + 0.08 * r(); l.glow(x, y, s * 5, s * 5, '#7A7A2C'); l.glow(x, y, s, s, '#FFFFB0'); l.glow(x, y, s, s, '#FFFFB0'); }
  return l;
}
function frame(): LayerBuilder {
  const l = new LayerBuilder(0.3, false), r = rng(80), dark = ['#2E4C48', '#3D5F54', '#24403F'];
  for (const [x, s] of [[-6, 3.4], [7.4, 3], [37, 2.6], [64, 3.2], [78, 3.4]] as const) bracken(l, r, x, -0.8, s * 1.4, dark, 7);
  return l;
}

const SILL = -11.5;
function build(page: PageDef): Scene {
  const { x0, x1 } = page.sleeper!.body, top = on(blocks(page.ground)[0]!.pts), bed = Math.max(top(x0), top(x1)) + 2.4, [near, rim] = things(page, top, x0, x1, bed), r = rng(83);
  return {
    anchor: ANCHOR,
    sky: { top: hex('#48667A'), mid: hex('#9DB88C'), low: hex('#EFE6AA'), band: hex('#8FA98A'), sun: hex('#FBEDB0'), horizon: 0.66, sunAt: [-0.34, 0.0, 0.34, 0.26], cloud: [0.5, 0.6, 0.3, 0.3] },
    far: [...far(), { paper: thicket(page, top, x0, x1), par: 0.86, thick: 0.07, haze: 0.02 }],
    ground: { paper: ground(page, top, x0, x1, bed), par: 1, thick: 0.09, push: true },
    movers: beast(page),
    near: [{ paper: near, par: 1, thick: 0.07, push: true }, { paper: air(page, x0, x1), par: 1, thick: 0.04 }, { paper: light(page, top), par: 0.9, thick: 0.05 }],
    over: rim,
    front: [{ paper: frame(), par: 1.3, thick: 0.08, soft: 3.5, duck: true, sill: SILL, tone: [0.2, 0.46] }, bank({
      x0: -22, x1: 92, seed: rng(82), sill: SILL, earth: ['#3F5048', '#222B38'], stone: ['#66786C', '#2E3A4C'], wood: ['#6E6A58', '#343A48'],
      plant: (l, x, y, s) => bracken(l, r, x, y, 1.6 * s, ['#3D5F54', '#2E4C48', '#4F7060']),
    })],
    wisp: { x: 33, y: -7.2, size: 0.8, par: 0.12, after: 1, paper: hex('#FBF9E4'), graphite: hex('#5E6C6A'), lead: 0.85, fade: [-2.4, 0.8], pose: { yaw: 120, hip: [0, 4.6], spine: [16, 44, 92], right: [10, 20], left: [12, 18], legRight: [6, -4], legLeft: [-8, -12] }, leave: { to: 53, y0: -9.8, y1: -7.7 } },
    birds: [], air: hex('#DDE2AE'), shade: hex('#1C2A40'), sun: [-11, -2.4, 1], cast: [1.5, 0.28, 0.42], sand: hex('#C9C58E'), dust: [0.3, 0.05],
  };
}
export const sleeper: Place = {
  light: { x: -0.84, y: -0.54, color: [1.06, 1.0, 0.82] },
  grade: { warm: [1.04, 1.02, 0.93], cool: [0.95, 0.98, 1.05], sun: [0.14, 0.4] },
  build,
};
