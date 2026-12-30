import { smooth } from '../../core/math';
import { hex } from '../../core/palette';
import { rng } from '../../core/rng';
import type { PageDef } from '../../sim/page';
import { Hatch, INK, LayerBuilder, Mat, mix3, wash, type Paint, type Shade } from '../builder';
import { reed, seedheads, sward, thrift, tuft } from '../flora';
import { bank } from '../foreground';
import type { Pt } from '../geom';
import { cloud, shaft } from '../heaven';
import { ammonite, bed, blocks, FLOOR, on, pocket, roots, slab, slopeStrokes, type Block } from '../land';
import { chalk, rock, thorn, turf } from '../rock';
import type { LayerDef, Scene } from '../scene';
import { water } from '../sea';
import { well } from '../well';
import type { Place } from '../places';

const ANCHOR = { x: 29.5, y: -5.5 }, HORIZON = -4.7;
const VOID_TOP = '#2A4E74', VOID_LOW = '#0E1B38';
const GRASS = ['#8FAA86', '#AFC094', '#7A9C86', '#C3C795'], HEATH = ['#A98FB0', '#C0A6BE', '#8F7CA0'];

function air(): LayerBuilder {
  const l = new LayerBuilder(0.2);
  cloud(l, 'train', 11.5, -12.0, 15, 3.0, ['#FEFBF3', '#D3E0E4'], 0.35, { dx: 0.06, dy: 0.12, k: 0.55 });
  cloud(l, 'bank', 38, -15.2, 12, 2.6, ['#FDFAF2', '#D0DEE4'], 0.45);
  cloud(l, 'scrap', 28, -9.6, 5.5, 0.9, ['#FBF9F2', '#DDE8EA'], 0.5);
  return l;
}
/** The plain goes on behind the break, and the break goes on with it: each sheet has its own narrower slot. */
type Plain = { par: number; y: number; gap: number; bend: number; haze: number; top: string; face: string; rise: number };
const PLAINS: Plain[] = [
  { par: 0.22, y: -3.9, gap: 0.8, bend: 1.7, haze: 0.32, top: '#D6DCCB', face: '#8FAFC2', rise: 0.8 },
  { par: 0.4, y: -3.1, gap: 1.5, bend: 1.1, haze: 0.2, top: '#D3DAC0', face: '#6F97B2', rise: 1.0 },
  { par: 0.62, y: -2.1, gap: 2.6, bend: 0.1, haze: 0.1, top: '#D2D8B8', face: '#4E7A9C', rise: 1.5 },
  { par: 0.84, y: -1.0, gap: 4.4, bend: 0.45, haze: 0.04, top: '#CDD3AE', face: '#37608A', rise: 2.3 },
];
const surface = (p: Plain, x: number) => p.y - p.rise * (1 - smooth(4, 25, x)) - 0.4 * p.rise * smooth(44, 74, x) + 0.16 * Math.sin(x * 0.7 + p.par * 9) + 0.07 * Math.sin(x * 1.9);
function plain(p: Plain, i: number): LayerBuilder {
  const l = new LayerBuilder(0.25 + i * 0.09), r = rng(50 + i), mid = ANCHOR.x + p.bend, a = mid - p.gap / 2, b = mid + p.gap / 2, top = (x: number) => surface(p, x);
  const [face, low] = [hex(p.face), hex(VOID_LOW)], light = hex(p.top);
  const paint = (edge: number, side: number): Paint => (x, y) => {
    const deep = y - top(x), near = 1 - smooth(0, 5, Math.abs(x - edge));
    return mix3(mix3(light, face, smooth(0.0, 0.7 + 2.2 * (1 - near), deep) * (0.5 + 0.5 * near) * side), low, smooth(0.3, 3.8, deep) * 0.97);
  };
  const side = (x0: number, x1: number, dir: 1 | -1) => {
    const edge = dir > 0 ? x1 : x0, pts: Pt[] = [];
    for (let x = x0; x < x1 - 0.8; x += 1.4) pts.push([x, top(x)]);
    pts.push([x1, top(x1), 1]); pts[0]![2] = 1;
    // The lip of the break, worn uneven.
    const wall: Pt[] = [];
    for (let y = top(edge) + 0.8, k = 0; y < FLOOR; y += 0.9 + r() * 1.5, k++) wall.push([edge + (r() - 0.35) * 0.34 * dir * (k % 2 ? 1 : -1), y, 1]);
    const out: Pt[] = dir > 0 ? [[x0, FLOOR, 1], ...pts, ...wall, [x1, FLOOR, 1]] : [...wall.reverse(), ...pts, [x1, FLOOR, 1], [x0, FLOOR, 1]];
    l.sheet(out, { paint: paint(edge, dir > 0 ? 0.92 : 0.7), shade: { dx: 0.14, dy: -0.05, soft: 0.6, alpha: 0.30 }, step: 0.4, fill: 1.1, depth: 1.6, hatch: Hatch.fall });
    slopeStrokes(l, r, (x) => top(x) + 0.05, x0 + 1, x1 - 0.6, 12 + i * 5, 0.35 + i * 0.12, ['#EDEBD6', '#A9BC98', '#C5C69E'], 0.9);
    sward(l, r, x0 + 1, x1 - 0.3, top, { step: 0.24 - i * 0.02, h: 0.34 + i * 0.27, w: 0.022 + i * 0.007, paints: ['#A9BC98', '#BECAA4', '#98B095'] });
  };
  side(-14, a, 1); side(b, 84, -1);
  if (i === 1) { thorn(l, r, 17.6, top(17.6) + 0.1, 1.0, '#A3B78F', '#7F9F8C', '#87807F'); thorn(l, r, 40.5, top(40.5) + 0.1, 1.25, '#A3B78F', '#7F9F8C', '#87807F'); }
  if (i === 2) thorn(l, r, 9, top(9) + 0.1, 1.7, '#9DB38A', '#76988A', '#7F7878');
  if (i === 3) for (const x of [4, 12.5, 19.6, 39.6, 47.5, 55, 63]) tuft(l, r, x, top(x) + 0.12, { n: 12, h: 1.2 + r(), paints: x % 2 ? GRASS : HEATH });
  return l;
}
/** Cold air lying in the break. */
function mist(y: number, seed: number): LayerBuilder {
  const l = new LayerBuilder(0), r = rng(seed);
  for (let i = 0; i < 4; i++) { const x = 23.5 + i * 2.1 + r() * 1.4, w = 5 + r() * 4, h = 0.9 + r() * 0.8, v = y + r() * 2.2; l.sheet([[x - w / 2, v], [x - w * 0.2, v - h * 0.7], [x + w * 0.2, v - h * 0.5], [x + w / 2, v], [x + w * 0.15, v + h * 0.6], [x - w * 0.25, v + h * 0.5]], { paint: i % 2 ? '#8FB3CC' : '#6E97B8', mat: Mat.mist, shade: null, depth: 1.1, fill: 0.5, drift: 0.7 }); }
  return l;
}

function ground(bs: readonly Block[]): LayerBuilder {
  const l = new LayerBuilder(1), r = rng(5), dark = hex(VOID_LOW), rim = hex('#EFE8D6');
  bs.forEach((b, side) => {
    const top = on(b.pts), cut = side === 0 ? b.x1 : b.x0, wide = b.x1 - b.x0;
    const deepen = (base: Paint): Paint => { const f = typeof base === 'function' ? base : () => hex(base); return (x, y) => { const k = smooth(0.4, 8, y - top(x)) * (1 - 0.75 * smooth(0, 9, Math.abs(x - cut))); return mix3(mix3(f(x, y), rim, 0.35 * (1 - smooth(0, 1.4, Math.abs(x - cut))) * (1 - k)), dark, k); }; };
    l.sheet(slab(b.pts), { paint: deepen(wash('#F8F0DC', '#E6DABE', -0.5, 1.8)), shade: { dx: 0.1, dy: -0.06, soft: 0.6, alpha: 0.32 }, step: 0.25, fill: 0.9, line: INK, hatch: Hatch.slope, follow: top });
    slopeStrokes(l, r, (x) => top(x) + 0.3, b.x0, b.x1, Math.round(wide * 0.8), 0.5, ['#DACBA4', '#FFFBEE', '#CFC7A6']);
    const beds: [number, number, number, Paint][] = [
      [1.8, 0.40, 0.27, wash('#DDD6C2', '#C0BAAB', 1.2, 3.4)], [4.1, 0.55, 0.19, wash('#A9A498', '#7C7F84', 3.4, 7)],
    ];
    for (const [k, amp, f, paint] of beds) l.sheet(slab(bed(b, top, k, amp, f)), { paint: deepen(paint), shade: { dx: 0.04, dy: -0.12, soft: 0.42, alpha: 0.26 }, step: 0.35, line: 0.3, fill: 1.2, depth: 1.1 });
    for (const [x, d, w] of [[2.6, 2.5, 1.2], [10.6, 2.9, 0.8], [18.6, 2.4, 1.4], [23.4, 3.1, 0.7], [36.6, 2.5, 1.0], [44.6, 2.9, 1.4], [52.6, 2.4, 0.9], [59.8, 2.7, 1.3]] as const) if (x > b.x0 && x < b.x1) pocket(l, r, x, top(x) + d, w, ['#F4EEDC', '#93A3AC', '#CDBE9C', '#7F8F9C']);
    for (const [x, h] of [[1, 1.5], [11.6, 1.3], [17.2, 1.1], [24.6, 1.7], [34.2, 1.5], [52.8, 1.4], [57.5, 1.8]] as const) if (x > b.x0 && x < b.x1) roots(l, r, x, top(x) + 0.3, h, '#BBA98C');
  });
  ammonite(l, 15.5, on(bs[0]!.pts)(15.5) + 2.8, 0.5, 1, '#E6E0CE');
  return l;
}
/** Where the ground is not to be trusted: loose slabs balanced on each other, close to the edge. */
function loose(l: LayerBuilder, page: PageDef, top: (x: number) => number) {
  const z = page.zones.find((q) => q.kind === 'topple')?.rect, r = rng(13);
  if (!z) return;
  for (let x = z.x0 + 0.6; x < z.x1 - 0.3; x += 0.5 + r() * 1.1) rock(l, r, x, top(x) + 0.22 + r() * 0.35, 0.22 + r() * 0.42, 0.12 + r() * 0.10, undefined, { cast: true });
  for (const x of [z.x0 + 1.4, z.x0 + 3.3, z.x0 + 5.2]) l.strip([[x, top(x) + 0.04], [x + 0.12, top(x) + 0.5], [x - 0.08, top(x) + 0.95], [x + 0.1, top(x) + 1.5]], (t) => 0.03 * (1 - t) + 0.006, { paint: '#6F8794', mat: Mat.brush, shade: null, step: 0.1 });
}
function props(page: PageDef, bs: readonly Block[]): [LayerBuilder, LayerDef] {
  const l = new LayerBuilder(1), r = rng(9), a = on(bs[0]!.pts), b = on(bs[1]!.pts), gx = page.goal.x, top = (x: number) => (x < bs[1]!.x0 ? a(x) : b(x));
  loose(l, page, b);
  for (const [x, n, h, k] of [[-4, 13, 1.8, 0], [1, 11, 1.3, 1], [11.6, 10, 1.1, 0], [17.2, 9, 0.8, 1], [gx - 5.4, 10, 1.0, 0], [gx + 4.8, 12, 1.4, 1], [gx + 9.5, 13, 1.8, 0], [gx + 15, 12, 1.5, 1]] as const) tuft(l, r, x, top(x) + 0.12, { n, h, w: 0.06, cast: true, paints: k ? ['#A08AAA', '#BBA2BA', '#7F9F88'] : ['#64897A', '#8DA98A', '#527A72'] });
  thrift(l, r, 12.8, top(12.8) + 0.12, 5, 0.9, ['#B59ABF', '#D0BBD0']); thrift(l, r, gx + 6.3, top(gx + 6.3) + 0.12, 6, 1.0, ['#B59ABF', '#D0BBD0']);
  seedheads(l, r, 3.2, top(3.2) + 0.1, 5, 1.9, '#C2AE85'); seedheads(l, r, gx + 11.2, top(gx + 11.2) + 0.1, 5, 2.0, '#C2AE85');
  for (const [x, w, h] of [[9.2, 0.34, 0.24], [9.8, 0.2, 0.14], [15.4, 0.26, 0.18], [21.4, 0.22, 0.16], [gx - 4.2, 0.3, 0.2]] as const) rock(l, r, x, top(x) + 0.2, w, h, undefined, { cast: true });
  // Roots and grass hanging over both lips point straight into the dark.
  for (const [x, d] of [[bs[0]!.x1, 1], [bs[1]!.x0, -1]] as const) for (let i = 0; i < 9; i++) { const h = 0.5 + r() * 1.1, y = 0.02 + r() * 0.12; l.strip([[x - d * 0.25, y], [x + d * (0.05 + 0.12 * r()), y + 0.1], [x + d * (0.12 + 0.22 * r()), y + h * 0.6], [x + d * (0.05 + 0.3 * r()), y + h]], (t) => 0.035 * (1 - t) + 0.005, { paint: GRASS[i % 4]!, shade: null, step: 0.12, bend: { x, y: y + h, height: 3, flex: 0.03, wilt: 0 } }); }
  return [l, well(l, gx, b, ['#F6EEDA', '#D9CDB0'])];
}
function frame(): LayerBuilder {
  const l = new LayerBuilder(0.35, false), r = rng(78), s: Shade = { dx: 0.2, dy: 0.15, soft: 0.5, alpha: 0.18 };
  const dark = { stem: '#5E7674', leaf: '#40605F', leaf2: '#597A70', plume: '#8C8F84', plume2: '#A8A694', shade: s, w: 1.3, wilt: 0.16 };
  for (const [x, h] of [[-6, 4], [3.6, 3.6], [50.6, 3.4], [51.5, 2.8], [72, 3.8], [73, 3.0]] as const) reed(l, r, x, -0.6, { h: h + 1.4, lean: 0.9, leaves: 5, ...dark });
  for (const [x, h] of [[-5, 2.4], [2.4, 2.6], [4.9, 1.8], [49.6, 2.3], [52.6, 1.7], [71, 2.6], [74, 1.9]] as const) tuft(l, r, x, -0.8, { n: 11, h: h + 1, w: 0.11, paints: ['#40605F', '#5E7E72', '#374F5C'], shade: s, wilt: 0.3 });
  return l;
}

const SILL = -11.5;
function build(page: PageDef): Scene {
  const bs = blocks(page.ground), [things, rim] = props(page, bs), g = rng(85), far = new LayerBuilder(0.2), r = rng(8);
  water(far, r, -16, 74, { y: HORIZON, amp: 0.01, len: 6, top: '#7FB2C9', low: '#A9CDD6', glint: '#F2F6EF', drift: 0.2, deep: 3 }, null, null);
  far.sheet([[8, -4.5, 1], [9, -5.6, 1], [12, -6.3, 1], [17, -6.4], [20, -6.2, 1], [20.8, -5.3, 1], [22.4, -5.1], [23, -4.5, 1]], { paint: wash('#B9CED6', '#D6DFDC', -6.4, -4.6), shade: null, step: 0.3 });
  chalk(far, r, { x0: 40.5, x1: 56, top: (x) => -6.7 - 0.5 * Math.sin(x * 0.4), foot: -4.2, fold: 2.0, wander: 0.3, tones: { light: '#E6EAE4', mid: '#CDDADC', shade: '#A7C0CC', deep: '#BCD0D6', flint: '#A7BCC8' }, line: 0.15, left: [[40.7, -6.5, 1], [40.2, -5.6, 1], [39.9, -4.2, 1]] });
  turf(far, r, 40.6, 56, (x) => -6.86 - 0.5 * Math.sin(x * 0.4), 0.22, '#B7C8B0', 0.15);
  const deep = new LayerBuilder(0), beam = new LayerBuilder();
  deep.sheet([[-14, -2.75, 1], [84, -2.75, 1], [84, FLOOR, 1], [-14, FLOOR, 1]], { paint: (_x, y) => mix3(mix3(hex('#6FA3C0'), hex(VOID_TOP), smooth(-2.8, -1.4, y)), hex(VOID_LOW), smooth(-1.8, 4, y)), shade: null, step: 1, fill: 1.2, depth: 2.6 });
  shaft(beam, 12, -17, 30.5, 7, 0.9, 2.6, [0.16, 0.19, 0.20]); shaft(beam, 20, -17, 38, 1, 0.5, 1.5, [0.12, 0.14, 0.14]);
  const plains = PLAINS.map((p, i): LayerDef => ({ paper: plain(p, i), par: p.par, thick: 0.035 + i * 0.012, haze: p.haze, soft: i ? 1 : 1.5, tone: [0.42 - i * 0.07, 0.90 - i * 0.035] }));
  return {
    anchor: ANCHOR,
    sky: { top: hex('#3F86B4'), mid: hex('#93C3DA'), low: hex('#DDEAE6'), band: hex('#D7E3E6'), sun: hex('#D8E9EA'), horizon: 0.525, sunAt: [-0.12, -0.62, 0.5, 0.35], cloud: [0.36, 0.55, 0.55, 0.16] },
    far: [
      { paper: air(), par: 0.04, thick: 0.03, haze: 0.04, soft: 1.8 }, { paper: far, par: 0.08, thick: 0.03, haze: 0.22, soft: 1.5 },
      { paper: deep, par: 0.1, thick: 0.03, tone: [0.20, 0.6] }, ...plains.slice(0, 3), { paper: mist(4.2, 31), par: 0.7, thick: 0.03 }, plains[3]!, { paper: mist(7.4, 32), par: 0.92, thick: 0.03 },
    ],
    ground: { paper: ground(bs), par: 1, thick: 0.1, push: true },
    near: [{ paper: things, par: 1, thick: 0.07, push: true }, { paper: beam, par: 0.95, thick: 0.05 }],
    over: rim,
    front: [{ paper: frame(), par: 1.3, thick: 0.08, soft: 3.5, duck: true, sill: SILL, tone: [0.22, 0.5] }, bank({
      x0: -22, x1: 102, seed: rng(84), sill: SILL, earth: ['#6C7274', '#39465A'], stone: ['#8C9CA8', '#42566C'],
      plant: (l, x, y, s) => tuft(l, g, x, y, { n: 10, h: 1.3 * s, w: 0.08, paints: x % 2 < 1 ? ['#6E6486', '#8A7C9C', '#4E6A78'] : ['#456878', '#5F8488', '#385A70'], shade: null }),
    })],
    wisp: { x: 41.5, y: -2.85, size: 0.84, par: 0.08, after: 1, paper: hex('#FBF9F0'), graphite: hex('#5F7485'), lead: 0.85, fade: [-1, 1.4], pose: { yaw: 153, hip: [0, 4.6], spine: [12, 50, 112], right: [32, 62], left: [26, 58], legRight: [82, 2], legLeft: [75, -8] } },
    birds: [{ x: 24, y: -10.6, size: 0.4, fly: 5, par: 0.1 }, { x: 26, y: -11.4, size: 0.32, fly: 5.6, par: 0.1 }, { x: 29, y: 1.8, size: 0.55, fly: 1.9, par: 0.8 }, { x: 18.6, y: on(bs[0]!.pts)(18.6) - 0.28, size: 0.6, fly: 0, par: 1 }],
    air: hex('#E3ECEA'), shade: hex('#24476B'), sun: [-6, -13, 0.4], cast: [0.55, 0.26, 0.40], sand: hex('#F4ECD8'), dust: [0.2, -0.05],
  };
}
export const chasm: Place = {
  light: { x: -0.5, y: -0.87, color: [1.02, 1.0, 0.96] },
  grade: { warm: [1.05, 1.035, 1.0], cool: [0.97, 1.0, 1.04], sun: [0.3, -0.1] },
  build,
};
