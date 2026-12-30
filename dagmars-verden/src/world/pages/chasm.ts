import { smooth } from '../../core/math';
import { hex } from '../../core/palette';
import { rng } from '../../core/rng';
import type { PageDef } from '../../sim/page';
import { Hatch, INK, LayerBuilder, Mat, mix3, wash, type Paint, type Shade } from '../builder';
import { reed, seedheads, sward, thrift, tuft } from '../flora';
import { bank } from '../foreground';
import type { Pt } from '../geom';
import { cloud, shaft } from '../heaven';
import { ammonite, bed, blocks, FLOOR, on, pocket, roots, slopeStrokes, type Block } from '../land';
import { fringe, gorge, land, type Laid, type Ravine } from '../ravine';
import { chalk, rock, thorn, turf } from '../rock';
import type { LayerDef, Scene } from '../scene';
import { water } from '../sea';
import { well } from '../well';
import type { Place } from '../places';

const ANCHOR = { x: 29.5, y: -5.5 }, HORIZON = -4.7;
const VOID_LOW = '#0E1B38';
const GRASS = ['#8FAA86', '#AFC094', '#7A9C86', '#C3C795'], HEATH = ['#A98FB0', '#C0A6BE', '#8F7CA0'];

function air(): LayerBuilder {
  const l = new LayerBuilder(0.2);
  cloud(l, 'train', 11.5, -12.0, 15, 3.0, ['#FEFBF3', '#D3E0E4'], 0.35, { dx: 0.06, dy: 0.12, k: 0.55 });
  cloud(l, 'bank', 38, -15.2, 12, 2.6, ['#FDFAF2', '#D0DEE4'], 0.45);
  cloud(l, 'scrap', 28, -9.6, 5.5, 0.9, ['#FBF9F2', '#DDE8EA'], 0.5);
  return l;
}
/** The break as it runs away through the plain. */
const BREAK: Ravine = {
  x0: 26, x1: 33, horizon: HORIZON, vx: 30.6, deep: 12.5, seed: 57,
  lit: ['#F6ECD6', '#B7AFA6'], dim: ['#E3DBCB', '#84889C'], dark: '#101A33', air: '#A9C6D6',
};
const LEAVES = ['#A9BC98', '#BECAA4', '#98B095'];
const hump = (x: number, at: number, wide: number) => Math.exp(-(((x - at) / wide) ** 2));
/** Three sheets of land, no two alike: a coast far out, a broad down on one side against low heath on the other, and the meadow the path runs along. */
function lands(): LayerDef[] {
  const far = new LayerBuilder(0.3), mid = new LayerBuilder(0.4), near = new LayerBuilder(0.5), r = rng(50);
  const coast = land(far, r, BREAK, { side: 0, from: 0.14, to: 0.38, x0: -16, x1: 78, top: '#CBD9CD', low: '#A9C3BC', rim: '#DDE4DA', shade: '#86A8B4', crest: (x) => 0.05 + 0.62 * hump(x, 13, 7) + 0.9 * hump(x, 66, 9) + 0.05 * Math.sin(x * 0.9) });
  far.par = 0.14; sward(far, r, 9, 16, coast.crest, { step: 0.2, h: 0.24, w: 0.02, paints: LEAVES }); sward(far, r, 60, 70, coast.crest, { step: 0.2, h: 0.24, w: 0.02, paints: LEAVES }); far.par = null;

  const down = land(mid, r, BREAK, { side: -1, from: 0.33, to: 0.68, x0: -16, x1: 0, top: '#C9D4AE', low: '#94B09C', rim: '#EDE7D2', shade: '#5F8896', crest: (x) => 1.9 * smooth(27, 8, x) + 0.3 * Math.sin(x * 0.33) * smooth(28, 18, x) });
  const heath = land(mid, r, BREAK, { side: 1, from: 0.26, to: 0.60, x0: 0, x1: 80, top: '#D3D9BC', low: '#A5BBA2', rim: '#EDE7D2', shade: '#6C929C', crest: (x) => 0.55 * hump(x, 45, 6) + 0.95 * smooth(52, 72, x) + 0.05 * Math.sin(x) });
  grow(mid, down, 0.33, r, [[-9, -1], [4, 12.5], [19, 23]]); grow(mid, heath, 0.26, r, [[36.5, 41], [47, 57], [66, 74]], 0.7);
  mid.par = 0.33; thorn(mid, r, 9.4, down.crest(9.4) + 0.1, 1.35, '#9DB38A', '#76988A', '#7F7878');
  mid.par = 0.26; thorn(mid, r, 52.4, heath.crest(52.4) + 0.08, 0.85, '#A3B78F', '#7F9F8C', '#87807F');
  clumps(mid, r, down, [[15.5, 0.3, 0], [2, 0.45, 1], [20.4, 0.62, 0], [8.4, 0.7, 1]]); clumps(mid, r, heath, [[42, 0.35, 1], [51, 0.45, 0], [40.5, 0.66, 0], [62, 0.6, 1]]);

  const knoll = land(near, r, BREAK, { side: 1, from: 0.57, to: 1, x0: 0, x1: 84, top: '#CFD6AC', low: '#A9BE95', rim: '#F1E9D3', shade: '#7F9F94', crest: (x) => 1.25 * hump(x, 57, 10) + 0.35 * hump(x, 44, 3.5) + 0.07 * Math.sin(x * 1.1) });
  const slope = land(near, r, BREAK, { side: -1, from: 0.64, to: 1, x0: -18, x1: 0, top: '#C6D0A2', low: '#A2B890', rim: '#F1E9D3', shade: '#7F9F94', crest: (x) => 2.6 * smooth(23, 3, x) + 0.07 * Math.sin(x * 1.2) });
  grow(near, knoll, 0.57, r, [[36.5, 39], [42, 47.5], [53, 55], [60, 68]], 1.3); grow(near, slope, 0.64, r, [[-12, -3], [2, 5], [10, 17]], 1.4);
  clumps(near, r, knoll, [[41, 0.16, 1], [49.5, 0.3, 0], [38.4, 0.42, 0], [55, 0.55, 1], [62, 0.4, 0], [44.6, 0.62, 1]]); clumps(near, r, slope, [[8, 0.22, 1], [19.5, 0.18, 0], [14, 0.45, 0], [21.6, 0.5, 1], [2, 0.5, 0]]);
  for (const [w, x, u, s] of [[knoll, 40, 0.3, 0.5], [knoll, 40.7, 0.34, 0.26], [knoll, 52, 0.42, 0.36], [slope, 18, 0.34, 0.44], [slope, 17.3, 0.37, 0.22]] as const) { const q = w.on(x, u); near.par = q.par; rock(near, r, q.x, q.y, s, s * 0.62); }
  for (const s of [-1, 1] as const) { fringe(far, r, BREAK, s, 0.21, 0.33, LEAVES); fringe(mid, r, BREAK, s, s < 0 ? 0.35 : 0.28, s < 0 ? 0.63 : 0.56, LEAVES); fringe(near, r, BREAK, s, s < 0 ? 0.66 : 0.59, 0.97, GRASS, 0.85); }
  far.par = mid.par = near.par = null;
  return [
    { paper: far, par: 0.2, thick: 0.03, haze: 0.26, soft: 1.5, tone: [0.46, 0.9] }, { paper: mid, par: 0.4, thick: 0.04, haze: 0.11, soft: 1.1, tone: [0.38, 0.87] }, { paper: near, par: 0.7, thick: 0.06, haze: 0.03, tone: [0.28, 0.83] },
  ];
}
/** Grass on a crest, in stretches with bare ground between them. */
function grow(l: LayerBuilder, on: Laid, par: number, r: () => number, at: readonly (readonly [number, number])[], h = 0.8) {
  l.par = par;
  for (const [a, b] of at) sward(l, r, a, b, on.crest, { step: 0.12 + par * 0.14, h: h * (0.3 + par * 0.55), w: 0.018 + par * 0.03, paints: LEAVES });
}
function clumps(l: LayerBuilder, r: () => number, on: Laid, at: readonly (readonly [number, number, number])[]) {
  for (const [x, u, k] of at) { const q = on.on(x, u); l.par = q.par; tuft(l, r, q.x, q.y, { n: 10, h: (1.0 + r() * 0.6) * q.par, w: 0.075 * q.par, paints: k ? HEATH : GRASS }); }
}

/** Where the ground broke off: the lip is true, below it the face has crumbled away, never past the lip. d: the way the gap lies. */
function broken(x: number, d: 1 | -1, r: () => number): Pt[] {
  const p: Pt[] = [[x - d * 0.05, 0.34, 1]];
  let in_ = 0.05;
  // A piece falls out, and below it the face comes slowly forward again: seen from above there is no ledge.
  for (let y = 0.7; y < 14; ) { in_ += 0.14 + 0.26 * r(); p.push([x - d * in_, y + 0.12, 1]); const h = 0.9 + 1.7 * r(); in_ -= 0.10 * h; y += h; p.push([x - d * in_, y, 1]); }
  return [...p, [x - d * in_, FLOOR, 1]];
}
/** A slab under `top` that ends at the broken face on the side of the gap. */
function cutSlab(top: readonly Pt[], face: readonly Pt[], d: 1 | -1): Pt[] {
  const [a, z] = [top[0]!, top[top.length - 1]!], end = d > 0 ? z : a, low = face.filter((p) => p[1] > end[1] + 0.2);
  // A bed further down begins where the face has got to by then.
  const x = end[1] < 0.3 ? end[0] : low[0]![0], corner: Pt = [x, end[1], 1];
  return d > 0 ? [[a[0], FLOOR, 1], [a[0], a[1], 1], ...top.slice(1, -1), corner, ...low] : [...[...low].reverse(), corner, ...top.slice(1, -1), [z[0], z[1], 1], [z[0], FLOOR, 1]];
}

function ground(bs: readonly Block[]): LayerBuilder {
  const l = new LayerBuilder(1), r = rng(5), dark = hex(VOID_LOW), rim = hex('#EFE8D6');
  bs.forEach((b, side) => {
    const top = on(b.pts), d = side === 0 ? 1 : -1, cut = side === 0 ? b.x1 : b.x0, wide = b.x1 - b.x0, face = broken(cut, d, r);
    const deepen = (base: Paint): Paint => { const f = typeof base === 'function' ? base : () => hex(base); return (x, y) => { const k = smooth(0.4, 8, y - top(x)) * (1 - 0.75 * smooth(0, 9, Math.abs(x - cut))); return mix3(mix3(f(x, y), rim, 0.35 * (1 - smooth(0, 1.4, Math.abs(x - cut))) * (1 - k)), dark, k); }; };
    l.sheet(cutSlab(b.pts, face, d), { paint: deepen(wash('#F8F0DC', '#E6DABE', -0.5, 1.8)), shade: { dx: 0.1, dy: -0.06, soft: 0.6, alpha: 0.32 }, step: 0.25, fill: 0.9, line: INK, hatch: Hatch.slope, follow: top });
    slopeStrokes(l, r, (x) => top(x) + 0.3, b.x0, b.x1, Math.round(wide * 0.8), 0.5, ['#DACBA4', '#FFFBEE', '#CFC7A6']);
    const beds: [number, number, number, Paint][] = [
      [1.8, 0.40, 0.27, wash('#DDD6C2', '#C0BAAB', 1.2, 3.4)], [4.1, 0.55, 0.19, wash('#A9A498', '#7C7F84', 3.4, 7)],
    ];
    for (const [k, amp, f, paint] of beds) l.sheet(cutSlab(bed(b, top, k, amp, f), face, d), { paint: deepen(paint), shade: { dx: 0.04, dy: -0.12, soft: 0.42, alpha: 0.26 }, step: 0.35, line: 0.3, fill: 1.2, depth: 1.1 });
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
  for (const x of [z.x0 + 1.4, z.x0 + 3.3, z.x0 + 5.2]) l.strip([[x, top(x) + 0.1], [x + 0.12, top(x) + 0.5], [x - 0.08, top(x) + 0.95], [x + 0.1, top(x) + 1.5]], (t) => 0.026 * (1 - t) + 0.004, { paint: '#A89C88', mat: Mat.sheet, line: 0, shade: null, step: 0.1 });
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
  const beam = new LayerBuilder();
  shaft(beam, 12, -17, 30.5, 7, 0.9, 2.6, [0.16, 0.19, 0.20]); shaft(beam, 20, -17, 38, 1, 0.5, 1.5, [0.12, 0.14, 0.14]);
  return {
    anchor: ANCHOR,
    sky: { top: hex('#3F86B4'), mid: hex('#93C3DA'), low: hex('#DDEAE6'), band: hex('#D7E3E6'), sun: hex('#D8E9EA'), horizon: 0.525, sunAt: [-0.12, -0.62, 0.5, 0.35], cloud: [0.36, 0.55, 0.55, 0.16] },
    far: [
      { paper: air(), par: 0.04, thick: 0.03, haze: 0.04, soft: 1.8 }, { paper: far, par: 0.08, thick: 0.03, haze: 0.22, soft: 1.5 },
      { paper: gorge(BREAK), par: 0.5, thick: 0.03, soft: 1.5, tone: [0.24, 0.84] }, ...lands(),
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
