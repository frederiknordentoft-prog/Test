import { smooth } from '../../core/math';
import { hex } from '../../core/palette';
import { rng } from '../../core/rng';
import type { PageDef } from '../../sim/page';
import { Hatch, INK, LayerBuilder, Mat, mix3, wash, type Shade } from '../builder';
import { reed, tuft } from '../flora';
import { bank } from '../foreground';
import type { Pt } from '../geom';
import { shaft, stars } from '../heaven';
import { ammonite, bed, blocks, fishbone, on, pocket, roots, shell, slab, slopeStrokes, type Block } from '../land';
import type { Place } from '../places';
import { bones, fan, kelp, lamp, lanterns, peaks, plates, ribbons, sponge, whale, type Stone } from '../reef';
import { chalk, rock, type Greys, type Tones } from '../rock';
import type { LayerDef, Scene } from '../scene';
import { water } from '../sea';
import { well } from '../well';

const ANCHOR = { x: 33, y: 4 }, HORIZON = 5.2;
/** Where the far water lies for a parallax, so that it runs out from the front edge however high the eye is. */
const level = (par: number, y0: number) => ANCHOR.y + HORIZON * (1 - par) + (y0 - ANCHOR.y) * par;
const ABYSS = '#0E3038';
const CLIFF: Tones = { light: '#B4B8DC', mid: '#66689A', shade: '#33345E', deep: '#1A5258', flint: '#221F48' };
const GRASS = ['#D8A85C', '#F0CC84', '#9C7A4C', '#6FAE94'], STONE: Greys = [['#C4BCCC', '#54587C'], ['#A8A8C4', '#403F68'], ['#E0CDBC', '#70648C']];
const WET: Greys = [['#8FC4B4', '#235A62'], ['#D8A488', '#5A3A54'], ['#9CC0BC', '#336068']];
const WEED = ['#3FA48C', '#2D8480', '#6FCCA4', '#D89A58'], DUSK = ['#5A6AA8', '#3C5C90', '#3A8C8A'];
type Basin = { b: Block; top: (x: number) => number; roof: Pt[]; low: (x: number) => number; x0: number; x1: number; y0: number; floor: number; gate: { x0: number; x1: number; y0: number; y1: number } };

function read(page: PageDef): Basin {
  const b = blocks(page.ground)[0]!, z = page.zones.find((q) => q.kind === 'water')!.rect, roof = page.ceilings[0]!.map(([x, y]): Pt => [x, y, 1]);
  return { b, top: on(b.pts), roof, low: on(roof), x0: z.x0, x1: z.x1, y0: z.y0, floor: Math.max(...b.pts.map((p) => p[1])), gate: page.shy!.rect };
}

function cirque({ y0 }: Basin): LayerDef[] {
  const a = new LayerBuilder(0.2), b = new LayerBuilder(0.3), r = rng(19), ya = level(0.04, y0) + 0.3, yb = level(0.1, y0) + 0.3;
  a.glow(34, ya - 4, 20, 8, '#2E6A62');
  const far: Stone = { lit: '#ECBCA8', mid: '#8490B0', dark: '#4F7490', air: '#8CC4BC' }, near: Stone = { lit: '#B89CA4', mid: '#4E6488', dark: '#2D4464', air: '#5C9C9C' };
  peaks(a, r, 6, 62, ya, [[12.6, ya - 7.4, 8], [18.4, ya - 9.0, 8], [24, ya - 11, 8], [28.4, ya - 6.6, 5.4], [36, ya - 2.6, 9], [47.4, ya - 11.8, 8.4], [52, ya - 8.6, 7], [57, ya - 8.6, 8]], far, { snow: '#F8E8D8' });
  peaks(b, r, 2, 34, yb, [[5, yb - 13, 11], [11.6, yb - 10.6, 9], [18.2, yb - 7.4, 8], [25, yb - 3.4, 6.5]], near, { snow: '#E8D0C0' }); peaks(b, r, 36, 68, yb, [[42.6, yb - 4, 6], [48.6, yb - 8.2, 8], [55, yb - 11, 9], [62, yb - 13.4, 10]], near, { sun: -1, snow: '#E8D0C0' });
  for (let i = 0; i < 7; i++) { const x = 4 + i * 9 + 4 * r(), w = 6 + 4 * r(), q = yb - 0.5 - 0.6 * r(); b.sheet([[x - w, q], [x - w * 0.4, q - 0.9], [x + w * 0.3, q - 0.6], [x + w, q + 0.1], [x + w * 0.3, q + 0.7], [x - w * 0.5, q + 0.6]], { paint: '#A8E0CC', mat: Mat.mist, shade: null, depth: 1.1, fill: 0.8, step: 0.5, drift: 0.6 }); }
  return [{ paper: a, par: 0.04, thick: 0.03, haze: 0.14, soft: 1.8, tone: [0.62, 0.9] }, { paper: b, par: 0.1, thick: 0.03, haze: 0.06, soft: 1.5, tone: [0.42, 0.78] }];
}
/** The tarn beyond: black, with the moon broken up on it. */
function tarn({ y0 }: Basin): LayerDef[] {
  const r = rng(43), near: Shade = { dx: 0.06, dy: -0.1, soft: 0.4, alpha: 0.2 }, moon = { x: 35, color: '#F0FFE8' };
  return ([[0.17, '#7CD0BC', '#4CA8A4', '#D0F4DC', 2.6], [0.3, '#4CB0A8', '#2A7E8A', '#A8ECD0', 3], [0.5, '#2F8E90', '#1B5A70', '#84DCC4', 3.4], [0.74, '#246C7C', '#123A56', '#6CCCB8', 4]] as const).map(([par, top, low, glint, spread], i): LayerDef => {
    const l = new LayerBuilder(0.3);
    water(l, r, -12, 80, { y: level(par, y0), amp: 0.01 + 0.01 * i, len: 5 - 0.3 * i, top, low, glint, drift: 0.1 + 0.07 * i, deep: 9 }, { ...moon, spread }, i ? near : null);
    return { paper: l, par, thick: 0.03, haze: 0.08 - 0.02 * i, soft: 1.5 - 0.15 * i, tone: [0.3 - 0.03 * i, 0.86 - 0.04 * i] };
  });
}
/** The shore behind the path: stones the ice left, and grass that the moon finds. */
function shoreline({ x0, x1, y0 }: Basin): LayerBuilder {
  const l = new LayerBuilder(0.45), r = rng(51), P: Pt[] = [[-16, -2.6], [-8, -2.1], [0, -1.5], [7, -1.2], [x0 - 2, -0.5], [x0 + 1, y0 + 0.5], [x0 + 5, y0 + 3], [x1 - 6, y0 + 3], [x1 - 1, y0 + 0.4], [x1 + 2, -0.9], [x1 + 9, -1.6], [84, -3]], top = on(P);
  for (let i = 0; i < 4; i++) reed(l, r, x0 - 3.4 + i * 0.7, top(x0 - 2.4) + 0.4, { h: 3.2 + 1.4 * r(), lean: 0.5 + 0.5 * r(), stem: '#C0A878', leaf: '#5C8C88', leaf2: '#8CAC88', plume: '#C88468', plume2: '#E8B888', shade: null });
  l.sheet(slab(P), { paint: wash('#A48C7C', '#33305C', -2, 1.4), shade: { dx: 0.1, dy: -0.06, soft: 0.6, alpha: 0.3 }, step: 0.5, depth: 0.55, fill: 2, hatch: Hatch.slope, follow: top });
  slopeStrokes(l, r, top, -14, x0 - 2, 11, 0.8, ['#E0B884', '#5A4C78']); slopeStrokes(l, r, top, x1 + 2, 80, 10, 0.8, ['#E0B884', '#5A4C78']);
  for (const [x, w, h] of [[-5, 1.5, 1.1], [3.2, 0.9, 0.7], [x0 - 4.6, 0.7, 0.5], [x1 + 4.4, 1.1, 0.8], [x1 + 11, 1.7, 1.3], [x1 + 21, 1.3, 1]] as const) rock(l, r, x, top(x) - h * 0.2, w, h, STONE);
  for (const [x, n, h] of [[-9, 7, 1.7], [-1.6, 7, 1.3], [5.6, 6, 1.1], [x1 + 2.6, 6, 1], [x1 + 7.6, 7, 1.4], [x1 + 15, 7, 1.6]] as const) tuft(l, r, x, top(x) + 0.15, { n, h, lean: 0.15, paints: GRASS, shade: null });
  return l;
}

/** What the cliff is the foot of: it fills the sky, and nobody thinks of going over. */
function massif({ roof, y0 }: Basin): LayerBuilder {
  const l = new LayerBuilder(0.4), r = rng(57), x0 = roof[0]![0], x1 = roof.at(-1)![0], tones: Tones = { light: '#94A0BC', mid: '#4E5E84', shade: '#2C3658', deep: '#4C8C90', flint: '#1B2450' }, top = () => -38;
  chalk(l, r, { x0: x0 - 4.6, x1: x1 + 7.2, top, foot: y0 + 1.4, fold: 2.9, wander: 0.24, tones, show: [-20, 0], crack: 0.7, beds: [-11, -6.4], line: 0.35, shelf: 0, sink: [-6, 2],
    left: [[x0 - 13, top(), 1], [x0 - 11, -19, 1], [x0 - 7.8, -14.6, 1], [x0 - 8.2, -12.4, 1], [x0 - 5.2, -8.2, 1], [x0 - 5.6, -6, 1], [x0 - 3.2, -3, 1], [x0 - 3.4, -1.2, 1], [x0 - 2, y0 + 1.4, 1]], right: [[x1 + 13, top(), 1], [x1 + 11.8, -20, 1], [x1 + 10.6, -15, 1], [x1 + 10.8, -12.4, 1], [x1 + 9.4, -8.6, 1], [x1 + 7.6, -5, 1], [x1 + 7.3, -2.6, 1], [x1 + 6.2, y0 + 1.4, 1]] });
  for (const [x, w, h] of [[x0 - 2.6, 1.1, 0.7], [x1 + 5.4, 1.3, 0.9], [x1 + 7.3, 0.7, 0.4]] as const) rock(l, r, x, y0 - 0.1, w, h, STONE);
  return l;
}

/** Far down in it. What stands here must stay under the surface also for the highest eye, which is why it begins so low. */
function gulf(): LayerBuilder {
  const l = new LayerBuilder(0.2), r = rng(61);
  whale(l, r, 30.6, 10.2, 1.2, '#4C9CA0', '#6FB8B0');
  for (const [x, w, y] of [[20, 3.4, 11.4], [27, 2.4, 13], [34.6, 3, 11.8], [43, 4, 10.6]] as const) {
    const p: Pt[] = [[x - w * 1.7, 24, 1]];
    for (let t = -1; t <= 1; t += 0.25) p.push([x + t * w * (1 + 0.2 * r()), y + 3.4 * Math.abs(t) ** 1.6 + 0.9 * (r() - 0.5), r() < 0.5 ? 1 : undefined]);
    l.sheet([...p, [x + w * 1.7, 24, 1]], { paint: wash('#22686E', ABYSS, y, y + 5), shade: null, step: 0.4, depth: 0.24, hatch: Hatch.fall });
  }
  for (let i = 0; i < 12; i++) lamp(l, 17 + 30 * ((i * 0.618) % 1), 11.6 + 4.5 * r(), 0.035, i % 3 ? '#B0744C' : '#3F9C96', '#F0E0C4');
  return l;
}
/** Buttresses nearer by, and a forest of weed that has never heard of wind. */
function buttresses(): LayerBuilder {
  const l = new LayerBuilder(0.3), r = rng(67), dim = ['#2C7C78', '#22626A', '#379888'];
  const wall = (pts: Pt[]) => l.sheet(pts, { paint: wash('#2F7C82', '#123A48', 4, 14), shade: { dx: 0.1, dy: 0.1, soft: 0.6, alpha: 0.24 }, step: 0.3, depth: 0.55, fill: 1.4, hatch: Hatch.fall });
  wall([[6, 24, 1], [6, 5, 1], [16.4, 4.9], [18.6, 5.9, 1], [20.4, 5.7], [22.4, 6.4, 1], [23.4, 7, 1], [22.2, 7.6, 1], [22.9, 8.6], [24.9, 9.2, 1], [24.2, 10.4, 1], [25.4, 11.6], [26.2, 24, 1]]);
  wall([[58, 24, 1], [58, 4.9, 1], [49.2, 5.1], [48.2, 6, 1], [46.6, 6.1], [45.4, 7.2, 1], [44.2, 7.3], [44.6, 8, 1], [43, 9], [43.4, 10.4, 1], [41.6, 12], [41, 24, 1]]);
  for (const [x, y, h] of [[24.4, 13.6, 6.4], [26.2, 14, 8.4], [27.6, 14.2, 5.2], [41.8, 13.6, 6.6], [43.2, 13.2, 7.6]] as const) kelp(l, r, x, y, h, { lean: 0.08 * (r() - 0.3), paints: dim, stem: '#2C6478', leaf: 0.8 });
  fan(l, r, 23, 6.9, 2.2, '#B8687C', 0.9); plates(l, r, 24.6, 10.4, 1.5, 1, 2, ['#D8A078', '#5C3A58']);
  return l;
}
/** Right behind whoever swims there: noses of rock that hang out over the drop, and the way through under the cliff. */
function hollow({ roof, gate, floor }: Basin): LayerBuilder {
  const l = new LayerBuilder(0.45), r = rng(71), xb = roof.at(-1)![0];
  // Nothing closes the way through: one sees into the light water on the other side, and that is what one goes for.
  for (let i = 0; i < 3; i++) { const x = gate.x1 + 0.5 + i * 1.1, w = 0.5 + 0.4 * r(); l.sheet([[Math.min(x, xb - 1.9), gate.y0 - 2, 1], [Math.min(x + w * 1.6, xb - 1.1), gate.y0 - 2, 1], [x + w, gate.y0 + 1.2], [x + w * 0.5, gate.y0 + 2.2, 1], [x + w * 0.9, floor - 0.6], [x + w * 1.5, floor + 1, 1], [x - 0.2, floor + 1, 1], [x + 0.1, gate.y0 + 2]], { paint: wash('#2F7C82', '#174A50', gate.y0, floor), shade: { dx: -0.12, dy: 0.02, soft: 0.4, alpha: 0.34 }, step: 0.25, depth: 0.24, line: 0.2, hatch: Hatch.fall }); }
  const nose = (x: number, y: number, s: number, d: 1 | -1) => {
    const p = ([u, v, k]: readonly [number, number, 1?]): Pt => [x + d * u * s, y + v * s * 0.62, k];
    l.sheet(([[-5, -0.7, 1], [-0.6, -0.62], [0.5, -0.5, 1], [1.5, -0.16], [2.2, 0.12, 1], [2.02, 0.5], [1.3, 0.62, 1], [1.0, 1.1], [0.2, 1.3, 1], [-0.4, 2.2], [-2, 3.6, 1], [-5, 4.4, 1]] as const).map(p), { paint: wash('#5EA89C', '#174A50', y - 0.5 * s, y + 1.4 * s), shade: { dx: 0.04, dy: 0.3, soft: 0.5, alpha: 0.5 }, step: 0.2, depth: 0.55, fill: 0.8, line: 0.5, hatch: Hatch.fall });
    ribbons(l, r, x + d * 1.1 * s, y + 0.55 * s * 0.62, 6, 1.3 * s, 0.05, WEED, true); ribbons(l, r, x + d * 1.7 * s, y - 0.05 * s, 4, 0.8 * s, 0.1, WEED);
  };
  bones(l, r, [[25.4, floor + 0.9, 4.6], [26.5, floor + 1, 5.4], [27.7, floor + 1, 5.5], [28.9, floor + 1, 4.9], [30, floor + 1, 4]], 1, ['#A9C6D2', '#2F5F78']);
  nose(19.7, 4.6, 1.15, 1); nose(22.8, 8.9, 1, 1); nose(48.8, 6.6, 1.1, -1); nose(44.6, 10.6, 0.8, -1);
  return l;
}

function ground(c: Basin): LayerBuilder {
  const l = new LayerBuilder(1), r = rng(5), { b, top, x0, x1, y0, floor } = c, wet = (x: number, y: number) => smooth(y0 - 0.1, y0 + 1.6, top(x)) * smooth(-0.6, 1, y - y0 + 0.8);
  const [soil, dark, silt, deep] = ['#B49A7C', '#3A3460', '#64B49C', '#12404A'].map(hex) as [ReturnType<typeof hex>, ReturnType<typeof hex>, ReturnType<typeof hex>, ReturnType<typeof hex>];
  l.sheet(slab(b.pts, floor + 13), { paint: (x, y) => mix3(mix3(soil, dark, smooth(0.05, 2.4, y - top(x))), mix3(silt, deep, smooth(0, 1.8, y - top(x)) * 0.7 + 0.3 * smooth(y0, floor, top(x))), wet(x, y)), shade: { dx: 0.1, dy: -0.06, soft: 0.6, alpha: 0.34 }, step: 0.3, fill: 2.2, line: INK, hatch: Hatch.slope, follow: top });
  for (const [k, amp, f, hi, lo] of [[1.9, 0.4, 0.21, '#6A5A84', '#2C2A56'], [3.9, 0.5, 0.17, '#403C6C', '#1A1D40']] as const) l.sheet(slab(bed(b, top, k, amp, f), floor + 13), { paint: wash(hi, lo, 1, 14), shade: { dx: 0.04, dy: -0.14, soft: 0.45, alpha: 0.3 }, step: 0.55, line: 0.4, depth: 0.55, fill: 2 });
  // It has been lying here since before there was a hill.
  ammonite(l, 28.4, floor + 3.7, 1.55, 1, '#7F93C8'); ammonite(l, 20.4, 9.4, 0.8, -1, '#6F84BE'); ammonite(l, 36.4, floor + 2.9, 0.5, -1, '#7F93C8'); fishbone(l, 44.8, floor + 2.6, 1.15, '#8C9CD2');
  const pale = ['#C4B0B8', '#70689C', '#E4CCB4', '#4C4C80'];
  for (const [x, d, w] of [[2.5, 2.5, 1.1], [9.6, 2.9, 0.9], [x0 + 3, 2.6, 0.9], [x0 + 17.4, 2.2, 1.2], [x1 - 4, 2.7, 1], [x1 + 5, 2.5, 1.1], [x1 + 12, 2.8, 0.9]] as const) pocket(l, r, x, top(x) + d, w, pale);
  for (const [x, h] of [[-3, 1.8], [5.2, 1.6], [11.4, 1.5], [x1 + 2.6, 1.6], [x1 + 9, 1.8]] as const) roots(l, r, x, top(x) + 0.3, h, '#C0A48C');
  slopeStrokes(l, r, (x) => top(x) + 0.25, b.x0, x0, 16, 0.5, ['#F0CC94', '#70587C']); slopeStrokes(l, r, (x) => top(x) + 0.25, x1 + 1, b.x1, 15, 0.5, ['#F0CC94', '#70587C']);
  slopeStrokes(l, r, (x) => top(x) + 0.2, 25, 41, 14, 0.5, ['#9CE0BC', '#1E5A62', '#E0A070']);
  return l;
}
/** The cliff: it comes out of the sky and goes nearly all the way down. Its lower edge is the ceiling exactly. */
function cliff(c: Basin): LayerBuilder {
  const l = new LayerBuilder(1), r = rng(27), { roof, low, y0 } = c, x0 = roof[0]![0], x1 = roof.at(-1)![0], up = -40;
  const lean = (y: number) => 3.4 * smooth(-7, -24, y), rim = (x: number) => low(x) - 0.08;
  l.sheet([[x0 - lean(up), up, 1], [x0 - lean(-24), -24, 1], [x0 - lean(-15), -15, 1], [x0, -7, 1], ...roof, [x1, -7, 1], [x1 + lean(-15), -15, 1], [x1 + lean(-24), -24, 1], [x1 + lean(up), up, 1]], { paint: wash('#464C7C', '#17545A', -2, 6), shade: { dx: 0.05, dy: 0.24, soft: 0.8, alpha: 0.5 }, step: 0.35, fill: 3, depth: 0.55, line: INK, hatch: Hatch.fall });
  chalk(l, r, { x0: x0 + 0.1, x1: x1 - 0.1, top: () => up, foot: rim, fold: 2.3, wander: 0.2, tones: CLIFF, show: [-20, 7], crack: 1, beds: [-12, -8.6, -5.4, -2.6, 3], line: 0.6, shelf: 0, sink: [y0 - 0.4, 8.5], shade: { dx: 0.09, dy: 0.05, soft: 0.35, alpha: 0.4 },
    left: [[x0 - lean(up), up, 1], [x0 - lean(-24) + 0.05, -24, 1], [x0 - lean(-17), -17, 1], [x0 - lean(-12) + 0.3, -12, 1], [x0 + 0.05, -7, 1], [x0 + 0.22, -3.4, 1], [x0 + 0.06, y0, 1], [x0 + 0.3, 4, 1], [x0 + 0.15, rim(x0 + 0.15), 1]], right: [[x1 + lean(up), up, 1], [x1 + lean(-24) - 0.05, -24, 1], [x1 + lean(-16) - 0.2, -16, 1], [x1 - 0.05, -7, 1], [x1 - 0.3, -2, 1], [x1 - 0.08, 1.4, 1], [x1 - 0.3, 5, 1], [x1 - 0.15, rim(x1 - 0.15), 1]] });
  // How high the water has stood: a pale line, and under it everything is overgrown.
  for (const [k, w] of [[0.28, 0.05], [0.62, 0.03]] as const) l.strip(Array.from({ length: 12 }, (_, i): Pt => [x0 + 0.05 + ((x1 - x0 - 0.1) * i) / 11, y0 - k + 0.05 * Math.sin(i * 1.9)]), (t) => w * (0.7 + 0.5 * Math.sin(t * 21)), { paint: '#C6D2F4', mat: Mat.brush, shade: null, step: 0.4 });
  for (let i = 0; i < 12; i++) { const x = x0 + 0.5 + (x1 - x0 - 1) * ((i * 0.618) % 1), y = y0 + 0.5 + 6.4 * ((i * 0.37 + 0.1) % 1); if (i % 3) ribbons(l, r, x, y, 5, 0.8 + 0.7 * r(), 0.1, WEED, true); else plates(l, r, x, y, 0.7 + 0.3 * r(), i % 2 ? 1 : -1, 2, ['#8FC0CC', '#27586E']); }
  for (let i = 0; i < 8; i++) tuft(l, r, x0 + 0.6 + (x1 - x0 - 1.2) * r(), -1.2 - 13 * r(), { n: 6, h: 0.5 + 0.4 * r(), w: 0.035, lean: 0.1, paints: GRASS, shade: null });
  return l;
}

/** Everything that grows, more of it and stranger the further down; and two small signs at the mouth of the passage. */
function growth(c: Basin, page: PageDef): [LayerBuilder, LayerDef] {
  const l = new LayerBuilder(0.9), r = rng(9), { top, roof, low, x0, x1, y0, floor, gate } = c, gx = page.goal.x, xa = roof[0]![0], xb = roof.at(-1)![0];
  // On land, in the moon.
  const reeds = { stem: '#D0B478', leaf: '#5E9484', leaf2: '#98B47C', plume: '#D88A64', plume2: '#F8C890' };
  for (const [x, h, n] of [[-4.6, 4.2, 0.7], [x0 - 1.6, 3.6, 0.5], [x0 - 1.0, 2.7, 0.6], [x1 + 1, 2.8, -0.3], [gx + 9.6, 3.8, 0.7]] as const) reed(l, r, x, top(x) + 0.15, { h, lean: n, leaves: 4, cast: true, ...reeds });
  for (const [x, n, h] of [[-1, 11, 1.3], [2.6, 10, 1.0], [9.8, 9, 0.8], [gx - 4.4, 9, 0.8], [gx + 4.8, 11, 1.1], [gx + 7.6, 11, 1.4], [gx + 14, 12, 1.6]] as const) tuft(l, r, x, top(x) + 0.12, { n, h, w: 0.05, lean: 0.15, cast: true, paints: GRASS });
  for (const [x, a, h] of [[3.9, 0.44, 0.3], [4.6, 0.22, 0.15], [11.2, 0.34, 0.24], [x0 - 0.1, 0.4, 0.26], [x1 + 0.2, 0.46, 0.3], [gx - 3.8, 0.3, 0.2], [gx + 5.8, 0.4, 0.28]] as const) rock(l, r, x, top(x) + 0.18, a, h, STONE, { cast: true });
  // The slope down. Here it is still weed.
  for (let x = x0 + 1.4; x < 21; x += 0.85 + 0.5 * r()) ribbons(l, r, x, top(x) + 0.05, 5, Math.min(1.5, 0.5 + 0.35 * (top(x) - y0)) * (0.8 + 0.5 * r()), 0.12, WEED);
  const coral: readonly [string, string] = ['#F49A7C', '#A03C5C'], teal: readonly [string, string] = ['#F4CC7C', '#A8683C'], bone: readonly [string, string] = ['#F4DCCC', '#8C6484'];
  plates(l, r, 21.4, top(21.4) + 0.25, 1.1, 1, 3, ['#F8C47C', '#8C5048'], 0.58); plates(l, r, 23.4, top(23.4) + 0.3, 1.3, 1, 4, ['#F08C84', '#7C3460'], 0.58);
  sponge(l, r, 22.3, top(22.3) + 0.3, 1.1, 3, teal, '#40243A', 0.25); sponge(l, r, 24.6, top(24.6) + 0.35, 1.5, 4, coral, '#3C1838', 0.12);
  fan(l, r, 20.3, top(20.3) + 0.2, 1.7, '#E0788C', 0.5); fan(l, r, 25.9, top(25.9) + 0.1, 2.5, '#F0A06C', 0.08);
  // The bottom: shells, and what never comes up.
  for (const [x, s, t, p] of [[26.8, 0.4, -0.4, '#D2DAEE'], [27.3, 0.26, 0.3, '#B9A8DC'], [30.2, 0.3, 0.2, '#C6D2F4'], [40.4, 0.34, -0.2, '#D2DAEE'], [41.4, 0.22, 0.5, '#9AD2CC']] as const) shell(l, x, top(x) + 0.04, s, t, wash(p, '#5E74A8', top(x) - s, top(x)));
  ammonite(l, 28.2, top(28.2) - 0.36, 0.52, 1, '#C6D2F4');
  for (const [x, a, h] of [[25.2, 0.5, 0.4], [28.9, 0.34, 0.22], [29.3, 0.18, 0.12], [xa - 0.5, 0.5, 0.34], [xb + 0.4, 0.4, 0.26], [43.4, 0.6, 0.44], [45.2, 0.4, 0.3], [47.4, 0.5, 0.36], [19.1, 0.4, 0.3]] as const) rock(l, r, x, top(x) + 0.16, a, h, WET);
  sponge(l, r, 42.4, top(42.4) + 0.25, 1.4, 4, bone, '#16304A', -0.15); sponge(l, r, 46, top(46) + 0.3, 1, 3, teal, '#40243A', -0.2);
  // By the other bank it is light enough for a forest.
  for (const [x, h] of [[44.2, 6.6], [45.4, 6.2], [47.8, 4.4], [49.6, 3]] as const) kelp(l, r, x, top(x) + 0.2, Math.min(h, top(x) - y0 - 0.4), { lean: -0.06, paints: WEED, stem: '#3F8C8A', leaf: 0.85 });
  for (let x = 48.6; x < x1 - 1; x += 0.85 + 0.5 * r()) ribbons(l, r, x, top(x) + 0.05, 5, Math.min(1.5, 0.45 + 0.35 * (top(x) - y0)) * (0.8 + 0.5 * r()), -0.1, WEED);
  // Stalks with lights lean in towards the mouth, and under its upper lip hangs a fringe.
  lanterns(l, r, 29.6, top(29.6), 5, 1.5, DUSK[2]!, '#3E8C9C', 0.3); lanterns(l, r, 26.3, top(26.3), 3, 0.9, DUSK[2]!, '#4C6EA8', 0.35); lanterns(l, r, 40.9, top(40.9), 4, 1.1, DUSK[2]!, '#3E8C9C', -0.25);
  for (let x = xa + 0.15; x < gate.x0 - 0.3; x += 0.42) ribbons(l, r, x, low(x) - 0.05, 3, 0.55 + 0.4 * r(), 0.15, WEED, true);
  for (let x = gate.x1 + 0.5; x < xb; x += 0.7) ribbons(l, r, x, low(x) - 0.05, 3, 0.4 + 0.5 * r(), 0.1, WEED, true);
  for (const [x, y] of [[xa + 0.1, 7.1], [xa + 0.5, 6.1], [24.1, 10.4], [22.9, 8.4], [27.6, floor + 0.2], [31.4, floor + 0.1], [xb - 0.2, 6.9], [42.9, 10.6]] as const) lamp(l, x, y, 0.06, '#3E8C9C');
  return [l, well(l, gx, top, ['#D0B08C', '#6A587C'], STONE)];
}
/** Moonlight that reaches some of the way, and what comes out of the passage to meet one. */
function light(c: Basin): LayerBuilder {
  const l = new LayerBuilder(), { y0, gate, roof } = c, xa = roof[0]![0], xb = roof.at(-1)![0], mid = (gate.y0 + gate.y1) / 2;
  for (const [x, w, d, k] of [[17, 0.5, 5, 0.8], [20.6, 0.9, 8.4, 1], [24.8, 0.6, 7, 0.8], [43.6, 0.7, 8, 0.9], [48, 1, 5, 1]] as const) shaft(l, x, y0, x + d * 0.34, y0 + d, w * 0.6, w * 1.7, [0.16 * k, 0.26 * k, 0.36 * k]);
  for (const m of [Mat.glow, Mat.pulse]) { l.glow(xb + 0.2, mid, 5.6, 2.9, m === Mat.pulse ? '#8CFFD8' : '#2F927C', m); l.glow(xa + 1.6, gate.y1 - 2.6, 4.4, 3.4, m === Mat.pulse ? '#8CFFD8' : '#2F927C', m); l.glow(xa + 0.6, mid + 0.4, 3.4, 2.2, m === Mat.pulse ? '#4CB89C' : '#1F6A64', m); }
  for (const [x, y, w, h] of [[36, mid + 0.6, 3.2, 4.2], [38.4, mid + 0.4, 3, 4.4]] as const) l.glow(x, y, w, h, '#8CFFD8', Mat.pulse);
  return l;
}

const SILL = -12;
function build(page: PageDef): Scene {
  const c = read(page), [things, rim] = growth(c, page), g = rng(83), rows = tarn(c), hills = cirque(c), night = new LayerBuilder(0);
  stars(night, rng(23), 90, 9, 57, -14, 2);
  return {
    anchor: ANCHOR,
    sky: { top: hex('#101C3C'), mid: hex('#3A4C80'), low: hex('#84C8B0'), band: hex('#2C5070'), sun: hex('#C4ECC4'), bare: [0.40, 0.62, 0.66], horizon: 0.665, sunAt: [0.06, 0.0, 0.3, 0.2], cloud: [0.5, 0.5, 0.15, 0.6] },
    far: [
      { paper: night, par: 0.02, thick: 0.02, tone: [0, 1], free: 0.9 }, hills[0]!, hills[1]!, rows[0]!, rows[1]!, rows[2]!, rows[3]!, { paper: shoreline(c), par: 0.84, thick: 0.06, push: true, tone: [0.3, 0.8] }, { paper: massif(c), par: 0.97, thick: 0.07, tone: [0.26, 0.74] },
      { paper: gulf(), par: 0.42, thick: 0.03, haze: 0, soft: 2.2, tone: [0.26, 0.9] }, { paper: buttresses(), par: 0.7, thick: 0.05, soft: 1.5, tone: [0.18, 0.66] }, { paper: hollow(c), par: 0.94, thick: 0.06, tone: [0.18, 0.95] },
    ],
    ground: { paper: ground(c), par: 1, thick: 0.09, push: true },
    near: [{ paper: cliff(c), par: 1, thick: 0.1, tone: [0.2, 0.78] }, { paper: things, par: 1, thick: 0.07, push: true, tone: [0.34, 0.95] }, { paper: light(c), par: 1, thick: 0.05 }],
    over: rim,
    front: [bank({
      x0: -22, x1: 104, seed: rng(82), sill: SILL, earth: ['#3C3C60', '#1A1A38'], stone: ['#7C7494', '#2C2C50'],
      plant: (l, x, y, s) => tuft(l, g, x, y, { n: 6, h: 1.7 * s, w: 0.1, lean: 0.12, paints: ['#5C5C70', '#8C7460', '#343858'], shade: null }),
    })],
    water: { surface: hex('#2C8C8C'), deep: hex('#0B3440'), glint: hex('#E8FFF0'), veil: 0.40, own: [0.10, 0.31, 0.25], inside: 3 },
    wisp: { x: 33.2, y: level(0.04, c.y0) - 1.2, size: 0.68, par: 0.035, after: 0, paper: hex('#DDE4FA'), graphite: hex('#14242E'), lead: 0.9, lift: 0.3, fade: [0, 3], pose: { yaw: 168, hip: [0, 4.6], spine: [10, 38, 84], right: [10, 20], left: [14, 24], legRight: [4, -4], legLeft: [-6, -8] } },
    birds: [], air: hex('#84C0BC'), shade: hex('#0A1428'), sun: [3, -6, 0.3], cast: [0.5, 0.26, 0.4], sand: hex('#A8B8E8'), dust: [0.06, -0.05],
    night: { dark: hex('#54707C'), dusk: [0.235, 0.285, 0.305], sky: 0.55, hue: 0.06, deep: 1, calm: 0.34, from: 1, perTern: -0.035 },
  };
}
export const deep: Place = {
  light: { x: 0.22, y: -0.975, color: [0.94, 1.0, 0.94] },
  grade: { warm: [1.0, 1.02, 1.0], cool: [0.96, 0.99, 1.02], sun: [0.1, 0.4] },
  build,
};
