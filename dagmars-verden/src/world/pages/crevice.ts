import { clamp, smooth } from '../../core/math';
import { hex } from '../../core/palette';
import { rng } from '../../core/rng';
import type { PageDef } from '../../sim/page';
import { Hatch, INK, LayerBuilder, Mat, mix3, wash, type Paint, type Shade } from '../builder';
import { reed, sward, tuft } from '../flora';
import { bank } from '../foreground';
import type { Pt } from '../geom';
import { shaft } from '../heaven';
import { ammonite, bed, blocks, on, pocket, roots, slab, slopeStrokes, type Block } from '../land';
import { chalk, rock, turf, type Greys, type Tones } from '../rock';
import type { LayerDef, Scene } from '../scene';
import { well } from '../well';
import type { Place } from '../places';

const ANCHOR = { x: 30, y: -5.5 };
const FAR: Tones = { light: '#D9E4DC', mid: '#C2D5D2', shade: '#A3C0C6', deep: '#CBDDD5', flint: '#9DB8BE' };
const MID: Tones = { light: '#B9CCC4', mid: '#9DB9B9', shade: '#7299A5', deep: '#8FB3B3', flint: '#7194A0' };
const FACE: Tones = { light: '#B4C6C4', mid: '#8CA9B0', shade: '#527A8D', deep: '#2F566C', flint: '#456B7E' };
const MOSS = ['#6F947F', '#8CAB88', '#567F76', '#A2B78E'], FERN = ['#5B8A78', '#7BA287', '#497A72'];
const PEBBLE: Greys = [['#BFCFCB', '#6F909B'], ['#A9BFC0', '#5C8090'], ['#CBD5CB', '#7F9C9F']];
const WARM = hex('#F2CF9A');

/** A fern: one arched rib and leaflets that shorten towards the tip. */
function fern(l: LayerBuilder, r: () => number, x: number, y: number, s: number, lean: number, paints: readonly string[], hang = false) {
  for (let f = 0; f < 5; f++) {
    const a = lean + (f - 2) * 0.42 + (r() - 0.5) * 0.2, len = s * (0.75 + r() * 0.4), up = hang ? -1 : 1;
    const at = (t: number): [number, number] => [x + Math.sin(a) * len * t * (1 + 0.25 * t), y - up * (Math.cos(a) * len * t * (hang ? 0.8 : 1) - 0.42 * len * t * t * (hang ? -0.4 : 1))];
    const bend = { x, y, height: hang ? -s : s, flex: hang ? 0 : 0.10, wilt: hang ? 0 : 0.5 }, paint = paints[f % paints.length]!;
    l.strip([at(0), at(0.35), at(0.7), at(1)], (t) => 0.022 * s * (1.2 - t) + 0.004, { paint, bend, shade: null, step: 0.15 });
    for (let k = 1; k < 11; k++) for (const side of [-1, 1]) {
      const t = k / 11, p = at(t), q = at(Math.min(1, t + 0.06)), dx = q[0] - p[0], dy = q[1] - p[1], n = Math.hypot(dx, dy) || 1, w = len * 0.24 * Math.sin(Math.PI * (0.16 + t * 0.8));
      const ex = p[0] + (-dy / n) * side * w + (dx / n) * w * 0.6, ey = p[1] + (dx / n) * side * w + (dy / n) * w * 0.6;
      l.strip([p, [(p[0] + ex) / 2 + (dx / n) * w * 0.1, (p[1] + ey) / 2 + (dy / n) * w * 0.1], [ex, ey]], (u) => 0.036 * s * Math.sin(Math.PI * (0.16 + 0.8 * u)), { paint, bend, shade: null, step: w / 3 });
    }
  }
}

function gorge(par: number): LayerBuilder {
  const near = par > 0.2, l = new LayerBuilder(near ? 0.3 : 0.15), r = rng(near ? 21 : 20), t = near ? MID : FAR;
  const walls: [number, number, number, number][] = near ? [[2, 15.5, -13.2, 0.9], [36.2, 46.5, -15, 1.4], [53, 64, -11, 1.1]] : [[12, 21, -14.6, 0.7], [32, 40, -13.8, 0.8], [43.5, 52, -11.5, 0.5]];
  for (const [i, [x0, x1, y, amp]] of walls.entries()) {
    const top = (x: number) => y + amp * (0.6 * Math.sin(x * 0.55 + y) + 0.16 * Math.sin(x * 1.7) + 1.1 * ((2 * x - x0 - x1) / (x1 - x0)) ** 2);
    const side = (x: number, d: 1 | -1): Pt[] => { const p: Pt[] = [[x, top(x), 1]]; for (let v = top(x) + 1.4, k = 0; v < -1.5; v += 1.2 + r() * 1.6, k++) p.push([x + d * ((v - y) * 0.09 + (k % 2 ? 0.35 : 0) * r()), v, 1]); p.push([x + d * (-1.5 - y) * 0.1, 0, 1]); return p; };
    chalk(l, r, { x0, x1, top, foot: 0, fold: near ? 2.3 : 1.9, wander: 0.3, tones: t, beds: near ? [-9, -6.4, -3.8] : [], sink: [-7, -2.6], crack: near && i === 1 ? 0.35 : 0, left: side(x0, -1), right: side(x1, 1), shade: { dx: 0.06, dy: 0.03, soft: 0.3, alpha: near ? 0.24 : 0.14 } });
    turf(l, r, x0, x1, (x) => top(x) - 0.2, near ? 0.5 : 0.3, near ? '#8FAE98' : '#BCD0C0', 0.2);
    if (near) for (let i = 0; i < 4; i++) fern(l, r, x0 + 0.8 + r() * (x1 - x0 - 1.6), top((x0 + x1) / 2) + 2 + r() * 5, 0.8, 0, ['#86A793', '#9AB69C'], true);
  }
  // The valley they stand in: scree against the feet of each, falling away further than anyone can look down, and mist along it.
  const base = near ? -2.5 : -3.7, foot = (x: number) => { let h = 0; for (const [x0, x1] of walls) h = Math.max(h, smooth(near ? 5 : 4, 0, Math.max(x0 - x, x - x1, 0))); return base - (near ? 1.5 : 1.0) * h + 0.22 * Math.sin(x * 0.8 + base) + 0.1 * Math.sin(x * 2.1); };
  const line: Pt[] = [];
  for (let x = -18; x <= 82; x += 1.4) line.push([x, foot(x)]);
  l.sheet(slab(line, 12), { paint: near ? wash('#A5C0B8', '#6F9BA2', base - 1.5, 3) : wash('#C6D9D0', '#A3C3C5', base - 1, 1), shade: { dx: 0.05, dy: -0.1, soft: near ? 0.9 : 0.6, alpha: near ? 0.28 : 0.16 }, step: 0.4, fill: 1.6, depth: 1.1, hatch: Hatch.slope, follow: foot });
  slopeStrokes(l, r, foot, -14, 78, near ? 26 : 12, 0.7, near ? ['#8FB0AC', '#BCD0C2'] : ['#B4CCC8', '#D3E1D8'], 0.7);
  if (near) { for (const [x0, x1] of walls) for (let i = 0; i < 6; i++) { const x = x0 - 1.4 + r() * (x1 - x0 + 2.8), s = 0.16 + 0.3 * r(); rock(l, r, x, foot(x) + 0.1, s, s * 0.7, [['#B7CAC6', '#7FA0A8'], ['#A4BDBD', '#6F95A0']]); } sward(l, r, -12, 78, foot, { step: 0.2, h: 0.4, w: 0.025, paints: ['#9AB9A2', '#AFC7A8'] }); }
  for (let i = 0; i < 9; i++) { const x = -6 + i * 9 + r() * 5, w = 6 + r() * 5, h = near ? 0.9 : 0.7, y = base - 0.5 - r() * 0.8; l.sheet([[x - w, y], [x - w * 0.4, y - h * 0.8], [x + w * 0.3, y - h * 0.5], [x + w, y + 0.1], [x + w * 0.3, y + h * 0.7], [x - w * 0.5, y + h * 0.6]], { paint: '#E2EDE4', mat: Mat.mist, shade: null, depth: 1.1, fill: 0.7, step: 0.4, drift: 0.5 }); }
  return l;
}
function shoulder(): LayerBuilder {
  const l = new LayerBuilder(0.45), r = rng(23);
  const top = (x: number) => -1.5 - 1.4 * Math.exp(-(((x - 12) / 5) ** 2)) - 2.1 * smooth(44, 56, x) + 0.3 * Math.sin(x * 0.9) - 0.7 * smooth(16, 4, x);
  const p: Pt[] = [];
  for (let x = -14; x <= 78; x += 2) p.push([x, top(x)]);
  l.sheet(slab(p), { paint: wash('#A9C2B4', '#6F98A0', -4, 0.5), shade: { dx: 0.12, dy: -0.06, soft: 0.7, alpha: 0.3 }, step: 0.3, hatch: Hatch.slope, follow: top });
  slopeStrokes(l, r, top, -12, 76, 40, 1, ['#8AAFA4', '#C3D3BE', '#7CA39B']);
  sward(l, r, -12, 76, top, { step: 0.2, h: 0.75, w: 0.035, paints: ['#8CAD96', '#A7BF9F', '#76A092'] });
  for (const [x, s] of [[5, 1.3], [10.5, 1.0], [17, 1.2], [44, 1.1], [50, 1.4], [57, 1.2], [64, 1.4]] as const) fern(l, r, x, top(x) + 0.15, s, 0.15, ['#7FA592', '#98B79E', '#6B9787']);
  return l;
}
/** The back of the passage. Dark where you enter, and at the far end the one warm light on the page. */
function hollow(roof: Pt[]): LayerBuilder {
  const l = new LayerBuilder(0.2), r = rng(29), x0 = roof[0]![0] + 0.4, x1 = roof[roof.length - 1]![0] - 0.5, dark = hex('#16304A'), blue = hex('#2C5570');
  const amber = hex('#9A7456');
  const paint: Paint = (x, y) => {
    const t = clamp((x - x0) / (x1 - x0), 0, 1), floor = 0.6 + 0.4 * smooth(-3.6, 0.2, y);
    return mix3(mix3(mix3(dark, blue, 0.45 * t + 0.75 * (1 - smooth(0, 0.15, t))), amber, smooth(0.45, 0.82, t) * floor * 0.9), WARM, smooth(0.70, 1, t) * floor);
  };
  l.sheet([[x0 + 0.6, -17, 1], [x1 - 0.5, -17, 1], [x1 - 0.8, -3.6, 1], [x1 - 1.15, -2.3, 1], [x1 - 0.85, -1.2, 1], [x1 - 0.45, -0.4, 1], [x1 - 0.3, 3, 1], [x0 - 0.7, 3, 1], [x0 - 0.5, 0.4, 1], [x0 - 0.1, -0.7, 1], [x0 + 0.1, -1.5, 1], [x0 + 0.75, -2.3, 1], [x0 + 0.7, -3.4, 1]], { paint, shade: { dx: -0.05, dy: 0.1, soft: 0.5, alpha: 0.3 }, step: 0.5, fill: 0.7, line: 0.5, hatch: Hatch.fall });
  // Ribs of rock standing into the passage, each a little nearer the light.
  for (let i = 0; i < 6; i++) {
    const x = x0 + 1.6 + i * 2.75 + r(), w = 0.7 + r() * 0.8, lean = (r() - 0.5) * 0.7;
    l.sheet([[x, -6, 1], [x + w, -6, 1], [x + w * 0.8 + lean, -2.2], [x + w * 0.55 + lean, -1.1, 1], [x + w * 1.0 + lean, 0.2], [x + w * 1.3, 3, 1], [x - 0.3, 3, 1], [x + 0.1 + lean, 0], [x - 0.05 + lean, -1.4, 1], [x + 0.2 + lean * 0.6, -3]], { paint: (px, py) => mix3(paint(px, py), dark, 0.30), shade: { dx: -0.14, dy: 0.02, soft: 0.5, alpha: 0.4 }, step: 0.2, line: 0.12, hatch: Hatch.fall });
  }
  return l;
}

function ground(b: Block): LayerBuilder {
  const l = new LayerBuilder(1), r = rng(5), top = on(b.pts);
  l.sheet(slab(b.pts), { paint: wash('#D5DBCB', '#A4BAB4', -0.6, 1.6), shade: { dx: 0.1, dy: -0.06, soft: 0.6, alpha: 0.32 }, step: 0.25, line: INK, hatch: Hatch.slope, follow: top });
  slopeStrokes(l, r, (x) => top(x) + 0.35, b.x0, b.x1, 60, 0.5, ['#A9BEB2', '#EBEDDD', '#93AFA9']);
  const beds: [number, number, number, Paint][] = [[1.8, 0.40, 0.24, wash('#B4BFA9', '#8FA196', 1.2, 3.2)], [3.9, 0.55, 0.19, wash('#7E8C7E', '#55676A', 3.2, 6.5)]];
  for (const [k, amp, f, paint] of beds) l.sheet(slab(bed(b, top, k, amp, f)), { paint, shade: { dx: 0.04, dy: -0.12, soft: 0.42, alpha: 0.28 }, step: 0.35, line: 0.2, depth: 1.1 });
  for (const [x, d, w] of [[2, 2.6, 1.0], [9.4, 2.3, 1.5], [17, 2.9, 0.8], [26.4, 2.4, 1.2], [34.8, 2.7, 0.8], [43, 2.3, 1.4], [54.4, 2.6, 1.1], [62.6, 2.3, 0.8], [68.4, 2.7, 1.4]] as const) pocket(l, r, x, top(x) + d, w, ['#D5DDD2', '#7F9CA3', '#B9C6BB', '#A8A890']);
  for (const [x, h] of [[-2, 1.6], [3.2, 1.3], [11.8, 1.7], [17.8, 1.2], [41, 1.4], [51.8, 1.6], [62.4, 1.8], [67.4, 1.4]] as const) roots(l, r, x, top(x) + 0.3, h, '#9FA58C');
  ammonite(l, 13.4, top(13.4) + 2.8, 0.55, -1, '#DCE2D4');
  return l;
}
/** Every sheer face on the walking line: shown as the broken edge it is, so its height can be read. */
function ledges(l: LayerBuilder, page: PageDef, r: () => number) {
  page.ground.forEach(([x, y], i) => {
    const n = page.ground[i + 1];
    if (!n || n[0] !== x || n[1] >= y) return;
    const h = y - n[1], p: Pt[] = [[x, y + 0.9, 1], [x, n[1], 1], [x + 1.5, n[1] + 0.02, 1], [x + 1.2, n[1] + h * 0.35, 1], [x + 1.7, n[1] + h * 0.7, 1], [x + 1.4, y + 0.9, 1]];
    l.sheet(p, { paint: wash('#E6E6D6', '#A5BCBA', n[1], y), step: 0.12, line: INK, shade: { dx: 0.12, dy: 0.05, soft: 0.35, alpha: 0.34 }, hatch: Hatch.fall });
    for (const k of [0.3, 0.62]) l.strip([[x + 0.03, n[1] + h * k], [x + 0.6, n[1] + h * k + 0.08], [x + 1.25, n[1] + h * k - 0.05 + r() * 0.1]], (t) => 0.03 * (1 - t) + 0.008, { paint: '#7D9AA0', mat: Mat.brush, shade: null, step: 0.15 });
  });
}
/** The rock above. Its lower edge is the ceiling exactly; the face over it leans out in folds. */
function overhang(roof: Pt[]): LayerBuilder {
  // High up its end stands straighter than the roof one can bump into: nobody gets there, and it keeps out of the open picture beyond.
  const l = new LayerBuilder(1), r = rng(27), low = on(roof), x0 = roof[0]![0], x1 = roof[roof.length - 1]![0] - 0.65, up = -46;
  l.sheet([[x0, up, 1], ...roof.slice(0, -1), [x1, -14, 1], [x1, up, 1]], { paint: (x, y) => mix3(mix3(hex('#24485F'), hex('#4A7185'), smooth(0.2, 3.5, low(x) - y) * 0.8), hex(FACE.light), 0.85 * smooth(x1 - 2.6, x1 - 1.4, x) * smooth(-2.6, -4, y)), shade: { dx: 0.05, dy: 0.22, soft: 0.8, alpha: 0.5 }, step: 0.2, fill: 2.2, line: INK, hatch: Hatch.fall });
  const edge = (x: number) => low(x) - 0.10;
  chalk(l, r, { x0: x0 + 1.0, x1: x1 - 0.15, top: () => up, foot: edge, fold: 3.0, wander: 0.26, tones: FACE, show: [-22, -3], crack: 1, beds: [-15.4, -13, -10.7, -8.4, -6.3], line: 0.6, shade: { dx: 0.1, dy: 0.08, soft: 0.4, alpha: 0.4 }, left: [[x0 + 0.1, up, 1], [x0 + 0.15, -17, 1], [x0 + 0.4, -10, 1], [x0 + 0.75, -5, 1], [x0 + 1.45, edge(x0 + 1.5), 1]], right: [[x1 - 0.06, up, 1], [x1 - 0.06, -14, 1], [x1 - 0.12, -9, 1], [x1 - 0.24, -5, 1], [x1 - 1.0, edge(x1 - 1.0), 1]] });
  // What grows in the cracks hangs straight down.
  for (let i = 0; i < 13; i++) { const x = x0 + 0.7 + r() * (x1 - x0 - 1.4), y = i < 9 ? low(x) - 0.1 : -5 - r() * 9, h = 0.3 + r() * (i < 9 ? 0.45 : 1.4); for (let k = 0; k < 6; k++) { const s = (k - 2.5) * 0.13 + (r() - 0.5) * 0.1, q = h * (0.45 + r() * 0.65); l.strip([[x + s * 0.2, y], [x + s * 0.9, y + q * 0.25], [x + s * 1.3, y + q * 0.7], [x + s * 1.2 + 0.04, y + q]], (t) => 0.034 * (1 - t) + 0.005, { paint: MOSS[(i + k) % 4]!, shade: null, step: 0.12 }); } }
  for (const [x, y] of [[x0 + 2.2, -9.2], [x0 + 7.4, -6.6], [x0 + 12.6, -10.4], [x0 + 16, -7]] as const) fern(l, r, x, y, 1.0, 0.1, FERN, true);
  return l;
}
function props(page: PageDef, b: Block): [LayerBuilder, LayerDef] {
  const l = new LayerBuilder(0.9), r = rng(9), top = on(b.pts), gx = page.goal.x, end = page.ceilings[0]!.at(-1)![0];
  ledges(l, page, r);
  for (const [x, s] of [[-2, 1.4], [3.2, 1.0], [11.8, 0.9], [17.8, 1.1], [end + 2.2, 1.1], [end + 6.6, 0.8], [gx - 5.2, 1.0], [gx + 5.4, 1.3], [gx + 10.4, 1.1], [gx + 16, 1.5]] as const) fern(l, r, x, top(x) + 0.14, s, 0.12, FERN);
  for (const [x, n, h] of [[0.6, 11, 1.2], [9, 9, 0.8], [end + 4.4, 10, 1.0], [gx + 7.4, 12, 1.5], [gx + 13, 12, 1.7]] as const) tuft(l, r, x, top(x) + 0.12, { n, h, w: 0.06, cast: true, paints: ['#55827A', '#7FA48B', '#41706F'] });
  for (const [x, w, h] of [[14.6, 0.5, 0.36], [15.5, 0.3, 0.2], [19.4, 0.34, 0.24], [27, 0.26, 0.17], [33.8, 0.3, 0.2], [end + 1.1, 0.44, 0.3], [end + 5.2, 0.3, 0.2], [gx - 3.8, 0.3, 0.2]] as const) rock(l, r, x, top(x) + 0.2, w, h, PEBBLE, { cast: true });
  return [l, well(l, gx, top, ['#DDE2D2', '#A9BDB2'], PEBBLE)];
}
function light(page: PageDef): LayerBuilder {
  const l = new LayerBuilder(), roof = page.ceilings[0]!, end = roof.at(-1)![0];
  shaft(l, 6, -17, 15.5, 0.6, 0.6, 1.9, [0.26, 0.31, 0.27]); shaft(l, 9.5, -17, 20.5, 0.4, 0.4, 1.0, [0.2, 0.24, 0.21]);
  shaft(l, end - 0.6, -17, end + 5, 0.4, 0.9, 2.6, [0.46, 0.41, 0.29]); shaft(l, end + 2.6, -17, end + 8.6, -1.6, 0.5, 1.2, [0.3, 0.28, 0.2]);
  shaft(l, page.goal.x - 7, -18, page.goal.x + 3, -2.4, 0.8, 2.6, [0.26, 0.28, 0.22]);
  // The light at the far end reaches in along the floor.
  l.glow(end - 1.4, -1.4, 5.4, 2.5, '#A07440'); l.glow(end - 0.4, -1.2, 2.4, 2.0, '#A88454');
  return l;
}
function frame(): LayerBuilder {
  const l = new LayerBuilder(0.35, false), r = rng(79), s: Shade = { dx: 0.2, dy: 0.15, soft: 0.5, alpha: 0.18 };
  const dark = { stem: '#2F5B70', leaf: '#285066', leaf2: '#3D6A7C', plume: '#5C8590', plume2: '#7A9EA4', shade: s, w: 1.3, wilt: 0.16 };
  for (const [x, h] of [[-6, 3.8], [2.8, 3.4], [66, 3.6], [83, 3.8]] as const) reed(l, r, x, -0.6, { h: h + 1.4, lean: 0.8, leaves: 5, ...dark });
  for (const [x, k] of [[-4.4, 3.0], [4.4, 2.6], [45.4, 2.8], [47.4, 2.2], [64.6, 2.8], [81, 2.8]] as const) fern(l, r, x, -0.8, k, 0.1, ['#285066', '#3D6A7C', '#1F465C']);
  return l;
}

const SILL = -12.5;
function build(page: PageDef): Scene {
  const b = blocks(page.ground)[0]!, roof = page.ceilings[0]!.map(([x, y]): Pt => [x, y, 1]), [things, rim] = props(page, b), g = rng(87);
  return {
    anchor: ANCHOR,
    sky: { top: hex('#8FB9BE'), mid: hex('#B9D3CE'), low: hex('#D3E2D6'), band: hex('#C9DCD6'), sun: hex('#E6EBD8'), horizon: 0.62, sunAt: [-0.2, -0.25, 0.4, 0.3], cloud: [0.44, 0.7, 0.85, 0.3] },
    far: [
      { paper: new LayerBuilder(), par: 0.04, thick: 0.03 }, { paper: gorge(0.12), par: 0.12, thick: 0.03, haze: 0.34, soft: 2 }, { paper: gorge(0.32), par: 0.32, thick: 0.05, haze: 0.16, soft: 1.3 },
      { paper: shoulder(), par: 0.65, thick: 0.06, haze: 0.05 }, { paper: hollow(roof), par: 1, thick: 0.05 },
    ],
    ground: { paper: ground(b), par: 1, thick: 0.09, push: true },
    near: [{ paper: overhang(roof), par: 1, thick: 0.1 }, { paper: things, par: 1, thick: 0.07, push: true }, { paper: light(page), par: 1, thick: 0.05 }],
    over: rim,
    front: [{ paper: frame(), par: 1.3, thick: 0.08, soft: 3.5, duck: true, sill: SILL, tone: [0.22, 0.5] }, bank({
      x0: -22, x1: 116, seed: rng(86), sill: SILL, earth: ['#56675F', '#2A3F48'], stone: ['#7C968F', '#345462'],
      plant: (l, x, y, s) => fern(l, g, x, y, 1.6 * s, 0.1, ['#345F68', '#4B7770', '#28505C']),
    })],
    wisp: { x: 28.6, y: -1.5, size: 1.0, par: 0.06, after: 0, paper: hex('#F8F8EC'), graphite: hex('#4F6E76'), lead: 0.9, fade: [-3, 0], pose: { yaw: 126, hip: [0, 4.6], spine: [8, 44, 100], right: [56, 205], left: [4, 14], legRight: [4, -4], legLeft: [-6, -10] } },
    birds: [{ x: 20, y: -15, size: 0.34, fly: 4, par: 0.1 }, { x: 46, y: -4.6, size: 0.5, fly: 2.2, par: 0.9 }, { x: page.goal.x + 8.6, y: on(b.pts)(page.goal.x + 8.6) - 0.28, size: 0.58, fly: 0, par: 1 }],
    air: hex('#E2ECDF'), shade: hex('#163B52'), sun: [-5, -10, 0.6], cast: [0.7, 0.28, 0.42], sand: hex('#DCE3D4'), dust: [0.08, 0.10],
  };
}
export const crevice: Place = {
  light: { x: -0.55, y: -0.83, color: [1.01, 1.02, 0.94] },
  grade: { warm: [1.05, 1.05, 0.99], cool: [0.95, 0.99, 1.02], sun: [0.3, 0.0] },
  build,
};
