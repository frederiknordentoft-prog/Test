import { clamp } from '../../core/math';
import { hex } from '../../core/palette';
import { rng } from '../../core/rng';
import type { PageDef } from '../../sim/page';
import { Hatch, INK, LayerBuilder, Mat, wash, type Shade } from '../builder';
import { holly, reed, seedheads, sward, thrift, tuft } from '../flora';
import { bank } from '../foreground';
import type { Pt } from '../geom';
import { cloud, shaft, sunDisc } from '../heaven';
import { ammonite, blocks, fishbone, on, pocket, roots, shell, slab, slopeStrokes, strata, type Block } from '../land';
import { chalk, rock, thorn, turf, type Tones } from '../rock';
import type { LayerDef, Scene } from '../scene';
import { surf, water } from '../sea';
import { well } from '../well';
import type { Place } from '../places';

const ANCHOR = { x: 22, y: -6 }, HORIZON = -4.9, SUN = { x: 11.6, y: -9.6 };
const DEEP: Shade = { dx: 0.12, dy: -0.04, soft: 0.7, alpha: 0.26 };
const GRASS = ['#8FA98C', '#A9BD98', '#7C9C88', '#B7C39C'], REED = { stem: '#A9A87C', leaf: '#8FA487', leaf2: '#A8B48C', plume: '#C9A98C', plume2: '#DFC6A6' };
const CHALK: Tones = { light: '#FBF3E2', mid: '#E9E6DC', shade: '#AFC0C8', deep: '#B9CFCB', flint: '#8A99A3' };

function air(): LayerBuilder {
  const l = new LayerBuilder(0.2);
  sunDisc(l, SUN.x, SUN.y, 1.15, '#FFFDF6', '#7A5A34');
  cloud(l, 'anvil', 27.6, -13.6, 13, 3.1, ['#FBF4E8', '#D9DFDD'], 0.4, { dx: 0.3, dy: 0.10, k: 0.62 });
  cloud(l, 'thread', 2.5, -15.6, 11, 1.7, ['#F7F2E6', '#D8E2E0'], 0.5);
  cloud(l, 'slope', 14.2, -7.4, 10, 1.3, ['#FCF3E2', '#F6DCC4'], 0.4);
  return l;
}
function headland(): LayerBuilder {
  const l = new LayerBuilder(0.2), far: Shade = { dx: 0.1, dy: 0.1, soft: 0.5, alpha: 0.12 };
  l.sheet([[-14, -4, 1], [-14, -7.1, 1], [-4, -7.2], [2, -7.0], [6, -6.6], [8.4, -5.9], [11, -5.7], [13.6, -5.2], [15, -4.85, 1], [15, -4, 1]], { paint: wash('#B4CACB', '#D3DCD2', -7.4, -5), shade: far, step: 0.3 });
  l.sheet([[33, -4, 1], [33, -4.85, 1], [36, -5.4], [40, -5.6], [46, -6.4], [52, -6.6], [60, -7, 1], [60, -4, 1]], { paint: wash('#B2C8CB', '#D3DCD2', -6.9, -5), shade: far, step: 0.3 });
  return l;
}
function sea(): LayerDef[] {
  const a = new LayerBuilder(0.2), b = new LayerBuilder(0.2), c = new LayerBuilder(0.4), r = rng(40), sun = { x: SUN.x + 0.6, spread: 2.2, color: '#FFF3DA' };
  water(a, r, -20, 62, { y: HORIZON, amp: 0.015, len: 5, top: '#8DBBC6', low: '#A6CBCD', glint: '#E4EEE6', drift: 0.25, deep: 1.7 }, sun, null);
  water(b, r, -20, 66, { y: HORIZON + 0.95, amp: 0.05, len: 4, top: '#8FC0C6', low: '#AFD1CE', glint: '#EAF1E8', drift: 0.45, deep: 2.0 }, { ...sun, spread: 3 }, { dx: 0.1, dy: -0.12, soft: 0.4, alpha: 0.16 });
  // The old breakwater goes out where nobody walks in front of it.
  for (let i = 0; i < 8; i++) { const t = i / 7, x = 35.5 - 5.6 * (1 - (1 - t) ** 1.6), h = 1.25 * (1 - 0.7 * t); c.strip([[x + 0.05, -2.7 - 1.35 * t - h], [x, -2.3 - 1.3 * t]], () => 0.10 * (1 - 0.6 * t), { paint: '#8FA3AC', shade: null }); }
  surf(c, r, -20, 72, { y: HORIZON + 2.0, amp: 0.10, len: 4, top: '#A9D0CD', low: '#CADFD4', glint: '#F2F4E8', drift: 0.6, deep: 3 }, '#FBF8EE');
  surf(c, r, -20, 72, { y: HORIZON + 2.85, amp: 0.08, len: 4, top: '#C6DDD2', low: '#E3E3CD', glint: '#F6F4E6', drift: 0.8, deep: 3.4 }, '#FDFAF0');
  return [{ paper: a, par: 0.09, thick: 0.03, haze: 0.18, soft: 1.4, tone: [0.58, 0.86] }, { paper: b, par: 0.13, thick: 0.035, haze: 0.10, soft: 1.2, tone: [0.54, 0.86] }, { paper: c, par: 0.2, thick: 0.05, haze: 0.05, tone: [0.55, 0.93] }];
}
function cliff(): LayerBuilder {
  const l = new LayerBuilder(0.35), r = rng(3), top = (x: number) => -9.4 - 2.3 * clamp((x - 38) / 9, 0, 1) - 0.35 * Math.sin(x * 0.5) + 0.05 * Math.max(0, x - 52);
  chalk(l, r, { x0: 38.4, x1: 62, top, foot: -2, fold: 2.6, wander: 0.3, tones: CHALK, beds: [-8.4, -7.0, -5.6, -4.3], crack: 0.45, left: [[38.6, top(38.6), 1], [38.3, -8.0, 1], [38.5, -6.6, 1], [37.9, -5.2, 1], [37.6, -3.6, 1], [36.9, -2, 1]] });
  const low = (x: number) => -4.4 - 1.5 * Math.abs(Math.sin(x * 0.9)) - 0.4 * Math.sin(x * 2.3);
  chalk(l, r, { x0: 36.3, x1: 62, top: low, foot: -1.4, fold: 1.7, tones: { ...CHALK, shade: '#B9C6CA' }, beds: [-3.4], left: [[37.0, low(37), 1], [36.6, -3.4, 1], [35.8, -1.4, 1]] });
  turf(l, r, 38.4, 62, (x) => top(x) - 0.28, 0.42, wash('#B4C49C', '#8FAC90', -12.4, -9), 0.35);
  sward(l, r, 38.7, 61, (x) => top(x) - 0.26, { step: 0.2, h: 0.55, w: 0.03, paints: ['#A5B98F', '#8BA68A'], dense: 0.2 });
  thorn(l, r, 43.2, top(43.2) - 0.2, 1.25, '#A3B78F', '#7F9F8C', '#87807F');
  thorn(l, r, 50.5, top(50.5) - 0.2, 1.6, '#A3B78F', '#7F9F8C', '#87807F');
  return l;
}

const BACK: Pt[] = [[-12, -5.4], [-4, -5.9], [2, -5.6], [6.5, -4.7], [10.5, -3.0], [14.5, -2.0], [19, -1.6], [25, -1.5], [31, -1.9], [36, -2.7], [42, -3.0], [48, -2.5], [56, -3.4], [68, -4.2]];
function backDune(): LayerBuilder {
  const l = new LayerBuilder(0.5), r = rng(21), top = on(BACK);
  l.sheet(slab(BACK), { paint: wash('#EFE7D3', '#D6D3BE', -5.6, -0.6), shade: DEEP, step: 0.3, depth: 2.6, hatch: Hatch.slope, follow: top });
  // Large calm planes: one side of each fold lies in its own shade.
  for (const [x, w, d] of [[-3, 9, 1.4]] as const) l.sheet([[x, top(x) + 0.35], [x + w * 0.35, top(x + w * 0.35) + 0.5], [x + w * 0.7, top(x + w * 0.7) + 0.9], [x + w, top(x + w) + 1.7, 1], [x + w * 0.6, top(x + w * 0.6) + 1.5 + d], [x + w * 0.25, top(x + w * 0.25) + 1.2 + d]], { paint: '#DCD3BC', shade: null, line: 0.15, step: 0.3 });
  slopeStrokes(l, r, top, -10, 66, 44, 1.8, ['#DCCFA6', '#FBF3DC', '#C9C9A8']);
  // The sand fence walks down the slope.
  for (let i = 0; i < 9; i++) { const x = -1.5 + i * 1.05 + r() * 0.3, y = top(x) + 0.35, a = (r() - 0.4) * 0.3; l.strip([[x + a, y - 1.5 + r() * 0.3], [x, y]], () => 0.055, { paint: i % 3 ? '#A79C8C' : '#8E8E8A', shade: { dx: 0.06, dy: 0.05, soft: 0.1, alpha: 0.2 }, line: 0.4 }); }
  l.strip(Array.from({ length: 9 }, (_, i): Pt => [-1.4 + i * 1.05, top(-1.5 + i * 1.05) - 0.65 + 0.06 * Math.sin(i * 3)]), () => 0.018, { paint: '#A79C8C', shade: null });
  sward(l, r, -9, 3, top, { step: 0.12, h: 1.4, w: 0.045, paints: GRASS });
  sward(l, r, 34, 66, top, { step: 0.13, h: 1.2, w: 0.045, paints: GRASS });
  return l;
}
const NEARD: Pt[] = [[-10, -2.6], [-2, -2.8], [4, -2.2], [9, -1.25], [14, -0.75], [18, -0.62], [23, -0.85], [28, -1.35], [31, -1.45], [35, -1.15], [39, -1.0], [45, -1.35], [51, -2.0], [58, -2.4], [80, -3.4]];
function nearDune(): LayerBuilder {
  const l = new LayerBuilder(0.5), r = rng(33), top = on(NEARD);
  for (let i = 0; i < 8; i++) reed(l, r, -1.4 + i * 0.72 + r() * 0.4, top(-1.4 + i * 0.72) + 0.5, { h: 5.2 + r() * 1.6 - i * 0.22, lean: 0.6 + r() * 0.8, ...REED });
  for (let i = 0; i < 6; i++) reed(l, r, 51.6 + i * 0.8 + r() * 0.4, top(51.6 + i * 0.8) + 0.5, { h: 4.4 + r() * 1.6, lean: 0.6 + r() * 0.8, ...REED });
  l.sheet(slab(NEARD), { paint: wash('#D9D6BC', '#B3BCA2', -2.4, 0.4), shade: DEEP, step: 0.3, hatch: Hatch.slope, follow: top });
  slopeStrokes(l, r, top, -8, 78, 50, 1.1, ['#CDBE92', '#F7EED2', '#B9BD98']);
  sward(l, r, -6, 7.5, top, { step: 0.1, h: 1.5, w: 0.05, paints: GRASS });
  sward(l, r, 27.5, 34, top, { step: 0.12, h: 1.1, w: 0.05, paints: GRASS });
  sward(l, r, 48, 74, top, { step: 0.11, h: 1.6, w: 0.05, paints: GRASS });
  for (const [x, n, h] of [[1.6, 13, 2.1], [8.8, 11, 1.3], [29.2, 12, 1.7], [31, 10, 1.2], [49.6, 13, 1.9], [56, 14, 2.1]] as const) tuft(l, r, x, top(x) + 0.25, { n, h, paints: GRASS });
  return l;
}

function ground(b: Block, page: PageDef): LayerBuilder {
  const l = new LayerBuilder(1), r = rng(5), top = on(b.pts);
  l.sheet(slab(b.pts), { paint: wash('#F7ECD6', '#E0CBA6', -0.6, 1.6), shade: { dx: 0.1, dy: -0.06, soft: 0.6, alpha: 0.30 }, step: 0.25, line: INK, hatch: Hatch.slope, follow: top });
  slopeStrokes(l, r, (x) => top(x) + 0.35, b.x0, b.x1, 64, 0.6, ['#E0C693', '#FFF9E6', '#D9BD8C']);
  step(l, page, top);
  strata(l, b, top, [
    { k: 1.9, amp: 0.42, f: 0.21, paint: wash('#DCC49E', '#BFA181', 1.2, 3.4) },
    { k: 4.0, amp: 0.55, f: 0.17, paint: wash('#A98E76', '#7A675E', 3.4, 6.5) },
  ]);
  const shingle = ['#F0E4C8', '#B7AC98', '#D7B98C', '#9DA7A6'];
  for (const [x, d, w] of [[1.5, 2.5, 1.1], [11.4, 2.9, 0.7], [16.8, 2.2, 1.5], [29, 3.2, 0.9], [35.6, 2.4, 1.3], [46.4, 2.7, 0.8], [53.5, 2.3, 1.4], [61, 2.8, 1.1]] as const) pocket(l, r, x, top(x) + d, w, shingle);
  for (const [x, h] of [[-3, 1.7], [0.8, 1.3], [32.2, 1.1], [46.8, 1.5], [52.6, 1.9], [58, 1.5]] as const) roots(l, r, x, top(x) + 0.3, h, '#C4A67E');
  shell(l, 17.6, top(17.6) + 2.55, 0.24, 2.6, '#EBD3C0'); shell(l, 53, top(53) + 2.6, 0.2, -2.2, '#F2E6D2');
  ammonite(l, 24.6, top(24.6) + 2.7, 0.42, 1, '#D9CDB4'); fishbone(l, 41.6, top(41.6) + 2.9, 0.8, '#D9CDB4');
  return l;
}
/** The stone edge: a split slab, half buried, that rises exactly where the ground does. */
function step(l: LayerBuilder, page: PageDef, top: (x: number) => number) {
  const x0 = page.obstacle.rect.x0 + 2, g = page.ground.filter(([x]) => x >= x0 - 0.01 && x <= x0 + 8.01), rise = g[1]![0], y0 = g[0]![1], y1 = g[1]![1];
  const end = g[g.length - 1]![0], ey = top(end), seam: Shade = { dx: -0.04, dy: -0.02, soft: 0.14, alpha: 0.26 };
  l.sheet([[x0 - 0.35, y0 + 1.5, 1], [x0 - 0.2, y0 + 0.6], [x0, y0, 1], [rise, y1, 1], [end, ey, 1], [end + 0.35, ey + 0.4], [end + 0.2, ey + 0.95, 1], [end - 1.6, ey + 1.25], [x0 + 3.4, y1 + 1.9, 1], [x0 + 1.2, y1 + 1.85]], { paint: wash('#E3E2D3', '#A3B5B6', y1, y1 + 1.8), step: 0.1, line: INK, shade: { dx: 0.12, dy: 0.05, soft: 0.35, alpha: 0.36 } });
  // Two broken faces turned away from the light; the line between them runs on as a crack.
  l.sheet([[x0 + 2.2, top(x0 + 2.2) + 0.22, 1], [x0 + 1.95, y1 + 0.8], [x0 + 2.2, y1 + 1.2, 1], [x0 + 2.0, y1 + 1.86, 1], [x0 + 3.4, y1 + 1.88, 1], [end - 1.6, ey + 1.23], [end + 0.15, ey + 0.93, 1], [end + 0.3, ey + 0.42, 1], [end - 1.2, ey + 0.34], [end - 3.4, ey + 0.24, 1]], { paint: wash('#BAC8C5', '#7F9DA6', y1 + 0.2, y1 + 1.9), shade: seam, step: 0.1, line: 0.5, hatch: Hatch.cross });
  l.sheet([[x0 + 4.6, top(x0 + 4.6) + 0.28, 1], [x0 + 4.4, y1 + 0.9], [x0 + 4.7, y1 + 1.3, 1], [x0 + 4.5, y1 + 1.8, 1], [end - 1.6, ey + 1.22], [end + 0.12, ey + 0.92, 1], [end + 0.26, ey + 0.46, 1], [end - 1.2, ey + 0.38]], { paint: wash('#9DB3B7', '#64899A', y1 + 0.3, y1 + 1.8), shade: seam, step: 0.1, line: 0.5, hatch: Hatch.cross });
  l.strip([[x0 + 1.0, y1 + 0.1], [x0 + 1.15, y1 + 0.6], [x0 + 1.02, y1 + 1.0], [x0 + 1.2, y1 + 1.6]], (t) => 0.025 * (1 - t * 0.7), { paint: '#7F98A0', mat: Mat.brush, shade: null });
}

function props(page: PageDef, top: (x: number) => number): [LayerBuilder, LayerDef] {
  const l = new LayerBuilder(1), r = rng(9), gx = page.goal.x, near = ['#5F8579', '#86A488', '#4C7470'];
  const cast = { cast: true, paints: near, w: 0.06 };
  for (const [x, n, h] of [[-3, 13, 1.9], [0.8, 11, 1.4], [13.6, 8, 0.75], [32.2, 10, 1.15], [gx + 5.8, 12, 1.4], [gx + 11.5, 14, 1.9], [gx + 17, 12, 1.6]] as const) tuft(l, r, x, top(x) + 0.12, { n, h, ...cast });
  thrift(l, r, 14.8, top(14.8) + 0.12, 4, 0.95, ['#DDA3AE', '#EBC3C2']); thrift(l, r, 31.4, top(31.4) + 0.12, 5, 1.05, ['#DDA3AE', '#EBC3C2']); thrift(l, r, gx + 7, top(gx + 7) + 0.12, 5, 1.0, ['#DDA3AE', '#EBC3C2']);
  holly(l, r, gx - 5.6, top(gx - 5.6) + 0.16, 0.85, true); holly(l, r, gx + 9.4, top(gx + 9.4) + 0.16, 1, true); holly(l, r, -1.2, top(-1.2) + 0.16, 0.95, true);
  seedheads(l, r, gx + 12.8, top(gx + 12.8) + 0.1, 5, 2.0, '#BFA57E'); seedheads(l, r, 1.9, top(1.9) + 0.1, 4, 1.7, '#BFA57E');
  // What the tide left: shells and a silvered branch.
  for (const [x, dy, s, a, p] of [[15.8, 0.42, 0.27, -0.35, '#EBD3C0'], [16.5, 0.62, 0.18, 0.5, '#F2E6D2'], [10.6, 0.5, 0.2, 0.2, '#F2E6D2'], [gx - 7.4, 0.5, 0.25, 0.3, '#EBD3C0'], [gx + 5, 0.55, 0.26, -0.2, '#F2E6D2']] as const) shell(l, x, top(x) + dy, s, a, p);
  const lx = 33.6, y = (d: number, k: number) => top(lx + d) + k, log: Pt[] = [[lx, y(0, 0.05), 1], [lx + 0.3, y(0.3, -0.3)], [lx + 1.4, y(1.4, -0.42)], [lx + 2.4, y(2.4, -0.62)], [lx + 3.1, y(3.1, -1.12), 1], [lx + 3.28, y(3.28, -1.02), 1], [lx + 2.9, y(2.9, -0.5)], [lx + 3.9, y(3.9, -0.42), 1], [lx + 3.95, y(3.95, -0.26), 1], [lx + 2.6, y(2.6, -0.1)], [lx + 1.3, y(1.3, 0.12)], [lx + 0.5, y(0.5, 0.2)]];
  l.sheet(log, { paint: wash('#E2D8C4', '#A3ADA8', top(lx) - 0.9, top(lx) + 0.1), step: 0.08, fill: 0.12, cast: top(lx) + 0.15 });
  for (const k of [0, 1, 2]) l.strip([[lx + 0.5, y(0.5, -0.18 + k * 0.1)], [lx + 1.5, y(1.5, -0.28 + k * 0.12)], [lx + 2.4 - k * 0.1, y(2.4, -0.38 + k * 0.13)]], () => 0.012, { paint: '#8C9896', mat: Mat.brush, shade: null });
  for (const [x, w, h] of [[29.9, 0.3, 0.2], [30.4, 0.18, 0.12], [12.2, 0.2, 0.14], [gx + 4.1, 0.26, 0.18]] as const) rock(l, r, x, top(x) + 0.18, w, h, undefined, { cast: true });
  return [l, well(l, gx, top, ['#F8EEDA', '#DEC59C'])];
}
function light(): LayerBuilder {
  const l = new LayerBuilder();
  shaft(l, 3, -15, 21, 1.5, 0.7, 2.3, [0.26, 0.22, 0.15]); shaft(l, 7, -16, 30, 0.8, 0.5, 1.5, [0.20, 0.17, 0.12]); shaft(l, 34, -16, 53, 0.4, 0.8, 2.4, [0.22, 0.19, 0.13]);
  return l;
}
function frame(): LayerBuilder {
  const l = new LayerBuilder(0.35, false), r = rng(77), s: Shade = { dx: 0.2, dy: 0.15, soft: 0.5, alpha: 0.18 };
  const dark = { stem: '#4C7484', leaf: '#3F6A7C', leaf2: '#557F8C', plume: '#6D8E96', plume2: '#8AA6A8', shade: s, w: 1.35, wilt: 0.16 };
  for (const [x, h] of [[-5, 4], [6.2, 3.8], [7.1, 3.0], [37.8, 3.6], [38.7, 2.9], [67.5, 3.9], [68.6, 3.2], [80, 3.8]] as const) reed(l, r, x, -0.6, { h: h + 1.5, lean: 0.9, leaves: 5, ...dark });
  for (const [x, h] of [[-4, 2.4], [5.2, 2.6], [8.3, 1.8], [37, 2.3], [39.8, 1.7], [66.6, 2.6], [69.8, 1.9]] as const) tuft(l, r, x, -0.8, { n: 11, h: h + 1, w: 0.11, paints: ['#3F6A7C', '#557F8C', '#33596E'], shade: s, wilt: 0.3 });
  return l;
}

const SILL = -12;
function build(page: PageDef): Scene {
  const land = blocks(page.ground), top = on(land[0]!.pts), [things, rim] = props(page, top), r = rng(83);
  return {
    anchor: ANCHOR,
    sky: { top: hex('#6E9FB8'), mid: hex('#CBDCDD'), low: hex('#F4DFC8'), band: hex('#D9CCC8'), sun: hex('#FBE6BE'), horizon: 0.535, sunAt: [-0.31, -0.115, 0.26, 0.17], cloud: [0.47, 0.45, 0.2, 0.35] },
    far: [
      { paper: air(), par: 0.04, thick: 0.03, haze: 0.06, soft: 1.8 }, { paper: headland(), par: 0.07, thick: 0.03, haze: 0.30, soft: 2 },
      ...sea(), { paper: cliff(), par: 0.25, thick: 0.05, haze: 0.10 }, { paper: backDune(), par: 0.6, thick: 0.06, haze: 0.04 }, { paper: nearDune(), par: 0.82, thick: 0.07 },
    ],
    ground: { paper: ground(land[0]!, page), par: 1, thick: 0.09, push: true },
    near: [{ paper: things, par: 1, thick: 0.07, push: true }, { paper: light(), par: 0.9, thick: 0.05 }],
    over: rim,
    front: [{ paper: frame(), par: 1.3, thick: 0.08, soft: 3.5, duck: true, sill: SILL, tone: [0.22, 0.5] }, bank({
      x0: -22, x1: 100, seed: rng(82), sill: SILL, earth: ['#7C6E66', '#4A474E'], stone: ['#8D959A', '#4B5A68'], wood: ['#A3968A', '#5E5A5E'],
      plant: (l, x, y, s) => tuft(l, r, x, y, { n: 10, h: 1.5 * s, w: 0.085, paints: ['#4B6C6E', '#6A8478', '#3B5964'], shade: null }),
    })],
    wisp: { x: 30.6, y: -1.9, size: 1.04, par: 0.06, after: 0, paper: hex('#FCF7EA'), graphite: hex('#66737C'), lead: 0.8, fade: [-2, 1], pose: { yaw: 140, hip: [0, 4.6], spine: [18, 46, 98], right: [14, 30], left: [24, 40], legRight: [8, -6], legLeft: [-10, -14] } },
    birds: [{ x: 19, y: -12.4, size: 0.42, fly: 5, par: 0.1 }, { x: 21, y: -13.3, size: 0.34, fly: 5.4, par: 0.1 }, { x: 36.5, y: -11.2, size: 0.3, fly: 2.5, par: 0.1 }, { x: 28.2, y: top(28.2) - 0.28, size: 0.62, fly: 0, par: 1 }, { x: 30.1, y: top(30.1) - 0.28, size: 0.55, fly: 0, par: 1 }, { x: page.goal.x + 7.4, y: top(page.goal.x + 7.4) - 0.28, size: 0.6, fly: 0, par: 1 }],
    air: hex('#EDEBDF'), shade: hex('#2B4A63'), sun: [-10.4, -3.6, 1], cast: [1.15, 0.30, 0.42], sand: hex('#F6E7C4'), dust: [0.25, 0],
  };
}
export const shore: Place = {
  light: { x: -0.72, y: -0.69, color: [1.03, 0.985, 0.92] },
  grade: { warm: [1.05, 1.02, 0.97], cool: [0.96, 0.99, 1.02], sun: [0.18, 0.30] },
  build,
};
