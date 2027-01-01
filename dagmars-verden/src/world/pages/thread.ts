import { clamp, smooth } from '../../core/math';
import { hex } from '../../core/palette';
import { rng, type Rng } from '../../core/rng';
import type { PageDef } from '../../sim/page';
import { Air, Hatch, INK, LayerBuilder, Mat, mix3, wash, type Shade } from '../builder';
import { sward, tuft } from '../flora';
import type { Pt } from '../geom';
import { rag } from '../heaven';
import { on, type Block } from '../land';
import type { Place } from '../places';
import type { Stone } from '../reef';
import { chalk, rock, turf, type Greys, type Tones } from '../rock';
import type { LayerDef, Scene } from '../scene';
import { billows, dew, loose, maker, needle, orb, strand } from '../silk';
import { well } from '../well';

const ANCHOR = { x: 29, y: -3 }, HORIZON = 4.8, MOON = { x: 41, y: -12.6, r: 1.7 };
/** The clouds lie this far below the thread; where that is for a parallax. */
const BELOW = 21, level = (par: number) => ANCHOR.y + HORIZON * (1 - par) + (BELOW - ANCHOR.y) * par;
const SILK = '#DCE2EE', DROP = '#FAFCFF';
const SLATE: Tones = { light: '#C4B4C4', mid: '#68648C', shade: '#332F58', deep: '#242046', flint: '#1E1A44' };
const HORN: Tones = { light: '#A898B4', mid: '#54507C', shade: '#2C2A54', deep: '#3A3260', flint: '#1E1A44' };
const GRASS = ['#7C9494', '#B8CCC4', '#50607C', '#98B4A4'], STONE: Greys = [['#C8BCCC', '#54507C'], ['#A49CB8', '#403A68'], ['#E0CCC8', '#68608C']];
type Crag = { b: Block; top: (x: number) => number; /** Its edge towards the void, downwards, and which way that is. */ face: Pt[]; d: 1 | -1 };

/** What is solid ends where the thread begins. */
function crags(page: PageDef): [Crag, Crag] {
  const { x0, x1 } = page.web!, g = page.ground, a = g.findIndex(([x]) => x === x0), z = g.findLastIndex(([x]) => x === x1);
  const block = (q: typeof g): Block => { const pts = q.map(([x, y]): Pt => [x, y, 1]); return { x0: pts[0]![0], x1: pts.at(-1)![0], pts }; };
  const face = (x: number, y: number, d: 1 | -1) => ([[0, 0], [-0.35, 0.9], [-1.1, 1.7], [-0.7, 3.4], [-1.9, 5.8], [-1.5, 8.6], [-3.2, 12], [-2.9, 16], [-5, 24]] as const).map(([u, v]): Pt => [x + d * u * (d > 0 ? 1 : 0.85), y + v * (d > 0 ? 1 : 1.1), 1]);
  const [l, r] = [block(g.slice(0, a + 1)), block(g.slice(z))];
  return [{ b: l, top: on(l.pts), face: face(x0, g[a]![1], 1), d: 1 }, { b: r, top: on(r.pts), face: face(x1, g[z]![1], -1), d: -1 }];
}

/** An old moon, thin and far up. */
function heaven(): [LayerBuilder, LayerBuilder] {
  const l = new LayerBuilder(0.15), b = new LayerBuilder(0.2), r = rng(15), { x, y, r: s } = MOON, turn = 0.95, c = Math.cos(turn), q = Math.sin(turn), at = (u: number, v: number, k?: 1): Pt => [x + (u * c - v * q) * s, y + (u * q + v * c) * s, k];
  l.glow(...(at(0.7, 0).slice(0, 2) as [number, number]), s * 4, s * 3.6, '#4C4450');
  // Round outside, and inside where the day ends there.
  const t = (i: number) => -Math.PI / 2 + (Math.PI * i) / 30, rim = Array.from({ length: 31 }, (_, i): Pt => at(Math.cos(t(i)), Math.sin(t(i)), i % 30 ? undefined : 1)), dusk = Array.from({ length: 29 }, (_, i): Pt => at(0.6 * Math.cos(t(29 - i)), Math.sin(t(29 - i))));
  l.sheet([...rim, ...dusk], { paint: (px, py) => mix3([0.66, 0.70, 0.84], [0.95, 0.96, 0.97], smooth(0.72, 0.94, Math.hypot(px - x, py - y) / s)), shade: null, step: 0.1, depth: 0.55, fill: 0.2, line: 0 });
  for (const [u, v, k] of [[0.84, 0.2, 0.05], [0.82, -0.26, 0.035], [0.74, 0.46, 0.03]] as const) l.strip(Array.from({ length: 4 }, (_, i): Pt => at(u + Math.cos(i * 0.9) * k, v + Math.sin(i * 0.9) * k * 1.5)), (t) => 0.014 * Math.sin(Math.PI * clamp(t, 0.05, 0.95)), { paint: '#C4BCC0', mat: Mat.sheet, line: 0, shade: null, step: 0.12 });
  maker(b, x - 0.9, y + 2.2, 18, 0.2, '#D6D2DC');
  // Cloud drawn out by the wind up here: long, thin, and only a few.
  for (const [cx, cy, w, h, t] of [[10, -11.4, 15, 0.6, 0.02], [31.5, -3.4, 15, 0.5, 0.02], [5, -6.2, 13, 0.5, 0.02], [37.4, -10.6, 15, 0.55, 0.02], [20, -14.4, 11, 0.4, 0.02], [17.5, -1.9, 13, 0.4, 0.02]] as const) rag(b, r, cx, cy, w, h, ['#E8B4A8', '#8C7098'], 0.9, t, -1, true);
  return [l, b];
}
/** Everything one looks down on. */
function below(): LayerDef[] {
  const r = rng(21), far: Stone = { lit: '#E0A4A0', mid: '#9478A0', dark: '#6C5C8C', air: '#D8A0A4' }, mid: Stone = { lit: '#C890A0', mid: '#645888', dark: '#443E70', air: '#A880A0' }, near: Stone = { lit: '#9C80A4', mid: '#463F70', dark: '#2C2852', air: '#6C5C8C' };
  const out: LayerDef[] = [], lay = (par: number, o: Partial<LayerDef>, paint: (l: LayerBuilder, y: number) => void) => { const l = new LayerBuilder(0.25); paint(l, level(par)); out.push({ paper: l, par, thick: 0.05, ...o }); };
  lay(0.07, { soft: 1.8, tone: [0.5, 1] }, (l, y) => {
    for (const [x, h, w] of [[10.6, 2.4, 1.0], [14.2, 3.6, 0.8], [44.4, 3.2, 1.0], [47.4, 2.0, 1.2]] as const) needle(l, r, x, y - h, y + 0.5, w, far, x < MOON.x ? 1 : -1);
    billows(l, r, 6, 54, y, 0.7, ['#FFE0C4', '#E09C9C'], 0.3); billows(l, r, 6, 54, y + 0.7, 0.9, ['#FFCDB0', '#C4849C'], 0.4);
  });
  lay(0.17, { soft: 1.5, tone: [0.34, 1] }, (l, y) => {
    for (const [x, h, w, k] of [[8, 7.6, 1.4, 0.3], [18.2, 3.8, 0.9, -0.2], [46.2, 9.8, 1.7, -0.6], [50.6, 5.4, 1.4, 0]] as const) needle(l, r, x, y - h, y + 0.6, w, mid, x < MOON.x ? 1 : -1, k);
    billows(l, r, 1, 60, y - 0.3, 1.3, ['#F8BCAC', '#94709C'], 0.5); billows(l, r, 1, 60, y + 0.9, 1.5, ['#E4A4A8', '#6C5A8C'], 0.6, [[27, 2.4]]);
  });
  lay(0.33, { soft: 1.3, tone: [0.24, 1] }, (l, y) => {
    for (const [x, h, w, k] of [[6, 12.6, 2.2, 0.8], [20.6, 3.6, 1.1, 0.3], [55, 15.4, 2.8, -0.6]] as const) needle(l, r, x, y - h, y + 1, w, near, x < MOON.x ? 1 : -1, k);
    billows(l, r, -4, 66, y - 0.2, 2.1, ['#B88CA8', '#48406E'], 0.7, [[31, 3.6]]);
  });
  // The last of them already lies in the dark, and there is a hole in it.
  lay(0.56, { soft: 1.4, tone: [0.26, 0.92] }, (l, y) => billows(l, r, -10, 74, y - 2.4, 2.8, ['#7C6C98', '#28244A'], 0.9, [[30, 4.4]]));
  return out;
}

/** The horns of rock that once held it up, and the web: older than the path, and nobody has mended it. */
function remains([a, z]: [Crag, Crag]): LayerBuilder {
  const l = new LayerBuilder(0.4), r = rng(33);
  const [xl, xr] = [a.b.x1, z.b.x0];
  // Standing walls, broken off at the top: what is seen of each is one height after another.
  for (const [x, d, hs] of [[xl, -1, [[-18, 3], [-15.4, -2.6], [-14.4, -6.8], [-13, -8.2], [-12, -7], [-10.9, -11.4], [-9.8, -14.6], [-8.6, -15.4], [-7.6, -13.8], [-7.1, -9.6], [-6.4, -6.2], [-5.9, -2.6], [-5.2, 2]]], [xr, 1, [[5.6, 2], [6.3, -3], [6.9, -9], [7.4, -13], [8.3, -16.8], [9.7, -17.4], [10.8, -15], [11.6, -12.2], [13, -11.4], [14, -7], [15.8, -5.4], [17.4, -1], [19, 2.6]]]] as const) {
    const at = on(hs.map(([u, y]): Pt => [x + u, y, 1]));
    chalk(l, r, { x0: x + hs[0]![0], x1: x + hs.at(-1)![0], top: at, foot: 4, fold: 2, wander: 0.2, tones: HORN, beds: [-11, -7.5, -3.6], line: 0.5, shelf: 0, shade: { dx: -0.07 * d, dy: 0.04, soft: 0.34, alpha: 0.34 }, sink: [-4, 3] });
  }
  const left = orb(l, r, [xl - 2.6, -6.2], [[xl - 7.9, -13.5], [xl - 7.5, -10.4], [xl - 7, -7.6], [xl - 6.5, -4.2], [xl - 5.8, -0.4], [xl - 3.4, -0.2], [xl - 0.9, -0.1]], 9, 0.92, SILK, DROP);
  const right = orb(l, r, [xr + 3, -8.2], [[xr + 0.8, 0.0], [xr + 3.6, -0.1], [xr + 6.3, -0.3], [xr + 6.9, -4.6], [xr + 7.3, -8.6], [xr + 7.8, -12.2], [xr + 8.4, -16]], 11, 0.86, SILK, DROP);
  for (const [x, y] of [...left, ...right]) if (r() < 0.8) loose(l, r, x, y, 1.2 + 2.2 * r(), -1, 0.014, SILK);
  return l;
}

function ground(all: readonly Crag[]): LayerBuilder {
  const l = new LayerBuilder(1), r = rng(5);
  for (const { b, top, face, d } of all) {
    const edge = face[0]![0], end = d > 0 ? b.x0 : b.x1, low = face.at(-1)![1], chain = d > 0 ? [...b.pts.slice(0, -1), ...face] : [...[...face].reverse(), ...b.pts.slice(1)];
    l.sheet(d > 0 ? [[end, low, 1], ...chain] : [...chain, [end, low, 1]], { paint: wash('#8C80A8', '#2A2654', -1.4, 3.6), shade: { dx: 0.1 * d, dy: 0.05, soft: 0.8, alpha: 0.34 }, step: 0.28, fill: 1.5, line: INK, hatch: Hatch.fall });
    // Folds of slate under the turf, deepest where it breaks off.
    const wide = d > 0 ? 24 : 32, from = d > 0 ? edge - wide : edge, to = d > 0 ? edge : edge + wide, over = (x: number) => top(x) + 0.55, own = face.map(([x, y], i): Pt => [x - d * 0.12, i ? y : over(edge), 1]), other: Pt[] = [[edge - d * wide, over(edge - d * wide), 1], [edge - d * wide, low, 1]];
    chalk(l, r, { x0: from, x1: to, top: over, foot: low, fold: 2.7, wander: 0.3, tones: SLATE, show: [-1, 14], beds: [2.6, 4.9, 7.6, 10.4], crack: 1, line: 0.5, shelf: 0, sink: [1.5, 13], left: d > 0 ? other : own, right: d > 0 ? own : other, shade: { dx: 0.08 * d, dy: 0.05, soft: 0.36, alpha: 0.34 } });
    const [p, q] = d > 0 ? [b.x0, edge - 0.05] : [edge + 0.05, b.x1];
    turf(l, r, p, q, top, 0.42, wash('#A4B4AC', '#5C5C84', -1.4, 0.8), INK, b.pts.map(([x]) => x));
    for (let i = 0; i < 7; i++) { const t = face[1 + (i % 4)]!; loose(l, r, t[0] - d * 0.1, t[1] + 0.4 * i * r(), 1.6 + 2.6 * r(), -1, 0.016, SILK, d > 0 ? 0.35 : 0.75); }
  }
  return l;
}
/** The stub of rock it is tied to: wound round many times, by somebody who meant it to last. */
function bollard(l: LayerBuilder, r: Rng, { top, face, d }: Crag) {
  const edge = face[0]![0], x = edge - d * 1.15, y = top(x), tie = top(edge);
  l.sheet([[x - 0.62, y + 0.2, 1], [x - 0.5, y - 0.45], [x - 0.3 + d * 0.06, y - 0.72], [x - 0.36, y - 1.1, 1], [x + 0.05, y - 1.32, 1], [x + 0.4, y - 1.02, 1], [x + 0.3, y - 0.7], [x + 0.5, y - 0.4], [x + 0.66, y + 0.2, 1]], { paint: wash('#D0C0C4', '#5C5484', y - 1.3, y), step: 0.1, depth: 0.55, line: 0.6, cast: y, hatch: Hatch.fall });
  for (let i = 0; i < 7; i++) { const v = y - 0.5 - 0.055 * i, s = 0.02 * Math.sin(i * 2); l.strip([[x - 0.36, v + s], [x, v + 0.07], [x + 0.36, v - s]], () => 0.02, { paint: i % 3 ? SILK : DROP, mat: Mat.sheet, line: 0, shade: null, step: 0.2 }); }
  for (const [u, v] of [[0.34, -0.55], [0.3, -0.75], [0.32, -0.66]] as const) strand(l, [x + d * u, y + v], [edge, tie + 0.01], 0.03, 0.02, SILK);
  // Stays back to the ground behind it.
  for (const [u, v] of [[2.5, -0.62], [3.6, -0.8], [1.5, -0.56]] as const) { strand(l, [x - d * 0.34, y + v], [x - d * u, top(x - d * u) + 0.02], 0.05, 0.014, SILK); dew(l, x - d * u * 0.55, (y + v + top(x - d * u)) / 2 + 0.05, 0.045, DROP); }
  loose(l, r, x - 0.3, y - 0.9, 1.3, -1, 0.014, SILK, 1.5);
}
function props(page: PageDef, all: [Crag, Crag]): [LayerBuilder, LayerDef] {
  const l = new LayerBuilder(0.9), r = rng(9), [a, z] = all, gx = page.goal.x, xl = a.b.x1, xr = z.b.x0;
  for (const c of all) bollard(l, r, c);
  const low = { w: 0.03, paints: GRASS, lean: 0.9, dense: 0.15, dir: -1 } as const;
  sward(l, r, -8, xl - 2.4, a.top, { step: 0.17, h: 0.5, ...low }); sward(l, r, xr + 2.4, gx - 3.4, z.top, { step: 0.17, h: 0.45, ...low }); sward(l, r, gx + 3.6, z.b.x1 - 6, z.top, { step: 0.17, h: 0.55, ...low });
  for (const [x, n, h, t] of [[-3.4, 11, 1.4, a], [1.6, 10, 1.1, a], [9.4, 9, 0.9, a], [gx + 5.6, 10, 1.2, z], [gx + 10.4, 12, 1.5, z], [gx + 15, 11, 1.4, z]] as const) tuft(l, r, x, t.top(x) + 0.12, { n, h, w: 0.045, lean: 0.85, dir: -1, cast: true, paints: GRASS });
  for (const [x, w, h, t] of [[2.9, 0.5, 0.36, a], [3.7, 0.28, 0.18, a], [11.3, 0.42, 0.28, a], [xr + 3.4, 0.36, 0.24, z], [gx + 4.3, 0.4, 0.26, z], [gx + 8.4, 0.6, 0.46, z]] as const) rock(l, r, x, t.top(x) + 0.18, w, h, STONE, { cast: true });
  return [l, well(l, gx, z.top, ['#C4B8C0', '#68608C'], STONE)];
}
/** The wind, as the night shows it: thin cloud that runs, so soft that nobody takes it for a thread. */
function wind(page: PageDef): LayerBuilder {
  const l = new LayerBuilder(), r = rng(66), z = page.zones.find((q) => q.kind === 'wind')!, { x0, x1, y0, y1 } = z.rect, dir = Math.sign(z.fx), rise = z.fy / Math.abs(z.fx);
  for (let i = 0; i < 11; i++) {
    const u = (i + r()) / 11, y = y1 + 2 - u * Math.min(17, y1 - y0), from = dir > 0 ? x0 - 9 : x1 + 9, len = x1 - x0 + 18, p: Pt[] = [], a = r() * 6;
    for (let k = 0; k <= 9; k++) { const t = k / 9; p.push([from + dir * len * t, y + rise * len * t * 0.5 + 0.28 * Math.sin(t * 7 + a) + 0.9 * Math.sin(t * 2.6 + y * 0.3)]); }
    l.stream(p, 0.14 + 0.16 * r(), 5.5 + 4 * r(), r(), ['#E8D8E0', '#CFC4DC', '#F4E8E4'][i % 3]!, Air.strip);
  }
  return l;
}
function frame(all: [Crag, Crag]): LayerBuilder {
  const l = new LayerBuilder(0.35, false), r = rng(80), s: Shade = { dx: 0.2, dy: 0.15, soft: 0.5, alpha: 0.18 }, xr = all[1].b.x0;
  for (const [x, h] of [[-6, 2.8], [1.4, 2.8], [3, 2.1], [xr + 23, 2.8], [xr + 25, 2.2]] as const) tuft(l, r, x, -0.6, { n: 11, h: h + 1, w: 0.1, lean: 0.85, dir: -1, paints: ['#4A4470', '#746C90', '#322C58'], shade: s, wilt: 0.3 });
  return l;
}

const SILL = -11;
function build(page: PageDef): Scene {
  const all = crags(page), [things, rim] = props(page, all), [moon, air] = heaven(), [b0, b1, b2, b3] = below() as [LayerDef, LayerDef, LayerDef, LayerDef];
  return {
    anchor: ANCHOR,
    sky: { top: hex('#2C2C60'), mid: hex('#6C5E98'), low: hex('#D0909C'), band: hex('#A47CA4'), sun: hex('#FCC4A4'), bare: [0.60, 0.54, 0.70], horizon: 0.60, sunAt: [0.05, 0.15, 0.6, 0.075], cloud: [0.56, 0.3, 0.28, 0.5] },
    far: [{ paper: moon, par: 0.03, thick: 0.02, soft: 2, tone: [0.27, 0.98], free: 0.85 }, { paper: air, par: 0.045, thick: 0.03, soft: 1.6, tone: [0.44, 0.86], free: 0.1 }, b0, b1, b2, b3, { paper: remains(all), par: 0.93, thick: 0.05, tone: [0.24, 0.86] }],
    ground: { paper: ground(all), par: 1, thick: 0.1, push: true },
    near: [{ paper: wind(page), par: 1, thick: 0.04, free: 0.3 }, { paper: things, par: 1, thick: 0.06, push: true }],
    over: rim,
    front: [{ paper: frame(all), par: 1.3, thick: 0.08, soft: 3.5, duck: true, sill: SILL, tone: [0.18, 0.44] }],
    wisp: { x: 42, y: level(0.06) + 0.4, size: 0.46, par: 0.06, after: 1, paper: hex('#E4EAFC'), graphite: hex('#2A2640'), lead: 0.8, lift: 0.24, fade: [0, 3], pose: { yaw: 150, hip: [0, 4.6], spine: [14, 42, 96], right: [16, 30], left: [24, 46], legRight: [6, -4], legLeft: [-8, -10] } },
    birds: [], air: hex('#D8A8B0'), shade: hex('#161230'), sun: [5, -6, 0.5], cast: [-0.6, 0.26, 0.4], wind: -1, sand: hex('#C8C0CC'), dust: [2.2, -0.3],
    night: { dark: hex('#70688C'), dusk: [0.39, 0.38, 0.425], sky: 0.78, hue: 0.07, deep: 1, calm: 0.34 },
  };
}
export const thread: Place = {
  light: { x: 0.34, y: -0.94, color: [1.0, 0.94, 0.96] },
  grade: { warm: [1.05, 1.0, 0.98], cool: [0.98, 0.98, 1.04], sun: [0.5, 0.6] },
  build,
};
