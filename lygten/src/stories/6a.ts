// Story 6, the mountain: basalt and ice under a sulphur sky, up to a gate that was made for somebody far too big.
import { clamp, lerp, smooth } from '../core/math';
import { blend, hex, type RGB } from '../core/palette';
import { rng, type Rng } from '../core/rng';
import { FUGL, moveFugl } from '../cast/fugl';
import { Hatch, INK, LayerBuilder, Mat, mix3, type Shade } from '../paper/builder';
import { tuft } from '../paper/flora';
import { bank } from '../paper/foreground';
import type { Pt } from '../paper/geom';
import { profileAt, type Profile } from '../paper/ground';
import { rag } from '../paper/heaven';
import { slopeStrokes } from '../paper/land';
import { peaks } from '../paper/reef';
import { rock, type Greys } from '../paper/rock';
import type { Scene } from '../paper/scene';
import { cut, ink, type PuppetDef } from '../stage/puppet';
import type { SetDef, Show } from '../stage/set';

const ST = [0, 24, 48] as const, GATE = 52.3;
const climb = (x: number) => -3 * smooth(6, 21, x) - 3 * smooth(37, 45.5, x), bump = (x: number) => (0.13 * Math.sin(x * 0.7) + 0.07 * Math.sin(x * 1.9 + 1)) * (1 - smooth(43, 46, x));
const ground: Profile = []; for (let x = -26; x <= 76; x += 1) ground.push([x, climb(x) + bump(x)]);
const top = (x: number) => profileAt(ground, x);
const STONE: Greys = [['#8FA6AC', '#3C5260'], ['#7C949C', '#32464F'], ['#A9BBBC', '#4B626D']], SNOW = '#E9F1EC';
const S: Shade = { dx: 0.1, dy: -0.04, soft: 0.5, alpha: 0.3 };
const two = (a: string, b: string, k: number): RGB => mix3(hex(a), hex(b), clamp(k, 0, 1));

/** The castle from afar: towers like the points of a crown. */
function castle(l: LayerBuilder, x: number, y: number, s: number, c: { light: string; dark: string; window: string }) {
  const tower = (dx: number, w: number, h: number, lean: number) => {
    const p: Pt[] = [[x + (dx - w) * s, y + 0.3 * s, 1], [x + (dx - w * 0.8 + lean * 0.7) * s, y - h * 0.72 * s, 1], [x + (dx - w * 1.25 + lean * 0.7) * s, y - h * 0.74 * s, 1], [x + (dx + lean) * s, y - h * s, 1], [x + (dx + w * 1.25 + lean * 0.7) * s, y - h * 0.74 * s, 1], [x + (dx + w * 0.8 + lean * 0.7) * s, y - h * 0.72 * s, 1], [x + (dx + w) * s, y + 0.3 * s, 1]];
    l.sheet(p, { paint: (px, py) => two(c.light, c.dark, 0.25 + (px - x - dx * s) / (w * s) * 0.5 + (py - y) / (h * s) * 0.25), shade: null, step: 0.08, depth: 0.24, line: 0.3, hatch: Hatch.fall });
  };
  for (const t of [[-0.55, 0.1, 1.3, -0.1], [0.62, 0.1, 1.2, 0.12], [-0.3, 0.12, 1.75, -0.05], [0.36, 0.12, 1.6, 0.06], [0.02, 0.17, 2.35, 0]] as const) tower(t[0], t[1], t[2], t[3]);
  l.sheet([[x - 0.75 * s, y + 0.5 * s, 1], [x - 0.68 * s, y - 0.55 * s, 1], [x - 0.5 * s, y - 0.5 * s, 1], [x - 0.46 * s, y - 0.72 * s, 1], [x - 0.2 * s, y - 0.66 * s, 1], [x + 0.1 * s, y - 0.8 * s, 1], [x + 0.4 * s, y - 0.62 * s, 1], [x + 0.66 * s, y - 0.66 * s, 1], [x + 0.78 * s, y + 0.5 * s, 1]], { paint: (px, py) => two(c.light, c.dark, 0.35 + (px - x) / s * 0.4 + (py - y) / s * 0.3), shade: null, step: 0.08, depth: 0.24, line: 0.3, hatch: Hatch.fall });
  for (const [dx, dy] of [[0.02, -1.5], [-0.3, -1.05], [0.36, -0.95], [-0.04, -0.4]] as const) l.strip([[x + dx * s, y + dy * s], [x + dx * s, y + (dy - 0.14) * s]], () => 0.028 * s, { paint: c.window, mat: Mat.sheet, line: 0, shade: null, step: 0.05 });
}
const mist = (l: LayerBuilder, list: readonly (readonly [number, number, number, number])[], paint: string) => { for (const [x, y, w, h] of list) l.sheet([[x - w, y], [x - w * 0.45, y - 0.7 * h], [x + w * 0.1, y - 0.45 * h], [x + w * 0.5, y - 0.8 * h], [x + w, y + 0.1], [x + w * 0.3, y + 0.7 * h], [x - w * 0.5, y + 0.6 * h]], { paint, mat: Mat.mist, shade: null, step: 0.5, depth: 1.1, fill: 0.9, drift: 0.3, line: 0 }); };

function massif(): LayerBuilder {
  const l = new LayerBuilder(0.2), r = rng(31), c = { lit: '#DCEBDD', mid: '#8FB3B4', dark: '#5C8794', air: '#D9E3C4' };
  peaks(l, r, -14, 18, 1, [[-8.5, -4.2, 7], [-2.5, -2.6, 5], [12.6, -4.6, 7]], { ...c, mid: '#A9C4BE', dark: '#86AAAE' }, { sun: -1, snow: '#F4F8EE' });
  mist(l, [[-5, -1.6, 7, 1.3], [9, -2.2, 6, 1.2]], '#E4EAD0');
  castle(l, 5.7, -6.1, 1.15, { light: '#6F93A0', dark: '#3F6474', window: '#22404F' });
  peaks(l, r, -14, 18, 1, [[5.7, -6.5, 5.6], [4.5, -5.3, 3.2], [7.3, -5.1, 3.4], [2.9, -3.7, 3.6], [9.1, -4.0, 4], [1.0, -2.2, 3.2], [11, -2.6, 4]], { ...c, mid: '#7FA6AC', dark: '#4A7686' }, { sun: -1, snow: '#F6FAF2' });
  // The way up, as thin as a hair.
  l.strip([[1.2, -0.2], [3.4, -1.0], [1.9, -1.9], [5.2, -2.7], [3.9, -3.6], [6.7, -4.4], [5.2, -5.2], [6.2, -6.0], [5.8, -6.5]], (t) => 0.05 - 0.032 * t, { paint: '#F7F3D8', mat: Mat.sheet, line: 0, shade: null, step: 0.12 });
  rag(l, r, 6.2, -5.3, 6.5, 0.55, ['#F7F6E4', '#C9DACB'], 0.25, 0.02, 1, true); rag(l, r, -0.4, -3.3, 5.2, 0.5, ['#F3F4E0', '#C3D6CA'], 0.2, -0.02, -1, true); rag(l, r, 8, -2.0, 8, 0.6, ['#EEF1DC', '#BFD3C6'], 0.3, 0, 1, true);
  mist(l, [[6.5, -0.9, 8, 1.3], [-6, -0.4, 9, 1.4]], '#EEF1DC');
  return l;
}
function ridges(): LayerBuilder {
  const l = new LayerBuilder(0.3), r = rng(8);
  peaks(l, r, -16, 30, 1.6, [[-9.5, -3.4, 6], [-3, -1.3, 4.5], [1.5, -0.6, 4], [13.6, -2.4, 5], [19.5, -3.8, 6], [8, -0.7, 4]], { lit: '#B7D0CB', mid: '#5E8C97', dark: '#38626F', air: '#C6D6BE' }, { sun: -1, snow: '#EDF4EC' });
  mist(l, [[-4, 1.0, 9, 1.4], [8, 1.2, 9, 1.5], [20, 0.8, 8, 1.4]], '#DDE6CD');
  return l;
}
/** Basalt: bundles of six-sided pillars, broken off at every height, with snow on their heads. */
function basalt(l: LayerBuilder, r: Rng, x0: number, x1: number, crest: (x: number) => number, foot: number, w: number, c: { light: string; mid: string; dark: string; mist: string; snow: string }, sink = 5) {
  for (let x = x0; x < x1;) {
    const q = w * (0.4 + 1.35 * r() * r() + 0.25 * r()), y = crest(x + q / 2) + (r() - 0.5) * w * 1.9, tone = r(), tilt = (r() - 0.6) * 0.3 * q, lean = 0.12 * (r() - 0.5);
    const face = (px: number, py: number): RGB => { const u = (px - x) / q, lit = u < 0.34 ? 0.1 : u < 0.72 ? 0.5 + 0.2 * tone : 1; return mix3(lit < 0.5 ? two(c.light, c.mid, lit * 2 + 0.35 * tone) : two(c.mid, c.dark, lit * 2 - 1), hex(c.mist), 0.85 * smooth(foot - sink, foot, py)); };
    l.sheet([[x + lean, y + 0.1, 1], [x + q * 0.34 + lean, y - 0.08 * q + tilt * 0.3, 1], [x + q * 0.72 + lean, y + tilt * 0.6, 1], [x + q + 0.04 + lean, y + 0.18 * q + tilt, 1], [x + q + 0.04, foot + 6, 1], [x, foot + 6, 1]], { paint: face, shade: { dx: 0.08, dy: 0, soft: 0.16, alpha: 0.24 }, step: 0.5, depth: 0.24, fill: q * 0.45, line: 0.35, hatch: Hatch.fall });
    if (r() < 0.7) l.sheet([[x - 0.02 + lean, y + 0.16, 1], [x + lean + 0.02, y - 0.05], [x + q * 0.34 + lean, y - 0.08 * q - 0.13 + tilt * 0.3], [x + q * 0.75 + lean, y - 0.1 + tilt * 0.6], [x + q + 0.05 + lean, y + 0.14 * q + tilt], [x + q * 0.8, y + 0.1 + 0.12 * q + tilt, 1], [x + q * 0.5, y + 0.14 + 0.04 * q, 1], [x + q * 0.3, y + 0.24, 1]], { paint: c.snow, shade: null, step: 0.12, depth: 0.1, line: 0.3 });
    if (r() < 0.5) { const v = y + 0.8 + 3 * r(); l.strip([[x + 0.05, v], [x + q * 0.34, v + 0.06], [x + q * 0.9, v - 0.02]], () => 0.02, { paint: c.dark, mat: Mat.sheet, line: 0, shade: null, step: 0.2 }); }
    x += q * 0.94;
  }
}
function crags(): LayerBuilder {
  const l = new LayerBuilder(0.35), r = rng(77), c = { light: '#9DBDBC', mid: '#4B7480', dark: '#274955', mist: '#AFC8BA', snow: '#E6F0EA' };
  // par 0.5: camera 0 sees -11..11, camera 24 sees 1..23, camera 48 sees 13..35.
  basalt(l, r, -16, -5.4, (x) => -5.6 + 0.55 * (x + 10.5) + 0.5 * Math.sin(x * 1.3), 2.5, 0.8, c); basalt(l, r, 6.4, 9.2, (x) => -1.1 - 1.1 * Math.sin((x - 6.4) * 1.1), 2.5, 0.7, c);
  // Needles that stand in the abyss, each in its own mist.
  for (const [x, y, w] of [[15.6, 0.2, 1.1], [17.3, -3.4, 1.5], [19.9, -1.2, 1.0], [21.4, -4.6, 1.7]] as const) { basalt(l, r, x, x + w, (q) => y + 1.9 * Math.abs(q - x - w * 0.45) ** 1.5, 5.4, 0.42, c, 5); mist(l, [[x + 0.6, 3.6 + 0.3 * (x % 2), 2.6, 1.3]], '#CFE0CC'); }
  basalt(l, r, 23.6, 38, (x) => -6.5 + 0.4 * Math.sin(x), 3.5, 0.9, c);
  mist(l, [[-9, 1.0, 7, 1.5], [3, 1.4, 8, 1.4], [18, 4.2, 9, 1.6]], '#CFDDC8');
  return l;
}

/** One side of the path: rock to walk on, running down out of the picture. x0/x1 may hang over the abyss. */
const BRIDGE = [26.7, 37.6] as const;
function path(): LayerBuilder {
  const l = new LayerBuilder(1), r = rng(5), face = (x: number, y: number): RGB => { const d = y - top(x); return mix3(two('#8FA39A', '#4C6670', d / 1.3), hex('#1E3442'), clamp((d - 0.8) / 3, 0, 1)); };
  const line = (a: number, b: number): Pt[] => ground.filter(([x]) => x > a && x < b).map(([x, y]): Pt => [x, y]), y0 = top(BRIDGE[0]), y1 = top(BRIDGE[1]);
  // The bridge: one thin arch that the water left.
  l.sheet([[BRIDGE[0] - 1, y0 - 0.02, 1], ...line(BRIDGE[0] - 0.5, BRIDGE[1] + 0.5), [BRIDGE[1] + 1, y1 - 0.02, 1], [BRIDGE[1] + 0.6, y1 + 2.9, 1], [36.2, -1.0], [35.0, -1.9, 1], [33.2, -2.3], [31.4, -2.34, 1], [29.6, -1.95], [27.9, -0.9, 1], [BRIDGE[0] - 0.4, 0.9, 1]], { paint: face, shade: null, step: 0.2, fill: 0.6, line: INK, hatch: Hatch.fall });
  const cliff = (pts: Pt[]) => l.sheet(pts, { paint: face, shade: S, step: 0.25, fill: 1, line: INK, hatch: Hatch.slope, follow: top });
  cliff([[-26, 15, 1], [-26, top(-26), 1], ...line(-25.5, 26.2), [26.8, y0, 1], [27.0, y0 + 0.9, 1], [26.4, y0 + 1.7, 1], [26.8, y0 + 2.8, 1], [26.0, y0 + 4.2, 1], [26.4, y0 + 6, 1], [25.7, 15, 1]]);
  cliff([[38.4, 15, 1], [37.9, y1 + 5.5, 1], [38.3, y1 + 3.9, 1], [37.6, y1 + 2.4, 1], [38.0, y1 + 1.2, 1], [37.4, y1, 1], ...line(37.9, 75.5), [76, top(76), 1], [76, 15, 1]]);
  const solid = (x: number) => x < 25.2 || x > 39;
  slopeStrokes(l, r, (x) => top(x) + 0.3, -22, 25.5, 46, 0.9, ['#B6C4AE', '#3E5A66', '#9DB0A6']); slopeStrokes(l, r, (x) => top(x) + 0.3, 39, 74, 30, 0.9, ['#B6C4AE', '#3E5A66', '#9DB0A6']);
  // Cracks and ledges in the rock below.
  for (let x = -20; x < 74; x += 1.1 + 1.6 * r()) if (solid(x)) { const y = top(x) + 0.5 + 0.9 * r(), h = 0.7 + 1.6 * r(); l.sheet([[x, y, 1], [x + 0.5 + 0.7 * r(), y + 0.1, 1], [x + 0.4, y + h * 0.5, 1], [x + 0.1, y + h, 1], [x - 0.25, y + h * 0.6, 1]], { paint: blend('#2C4854', '#587680', r() * 0.8), shade: null, step: 0.3, depth: 0.1, line: 0.25, hatch: Hatch.fall }); }
  // Snow where the wind left it.
  for (const [a, b] of [[-9, -6.2], [1.2, 4.6], [12.5, 15.2], [25.2, 27.6], [30.6, 34.5], [39.6, 41.6]] as const) { const p: Pt[] = [], q: Pt[] = []; for (let x = a; x <= b + 0.01; x += (b - a) / 6) { const u = (x - a) / (b - a), k = Math.sin(Math.PI * u); p.push([x, top(x) - 0.13 * k]); q.unshift([x, top(x) + 0.1 + (0.12 + 0.2 * r()) * k]); } l.sheet([...p, ...q], { paint: (x, y) => two(SNOW, '#A9C3C8', (y - top(x) + 0.05) * 3), shade: null, step: 0.1, depth: 0.24, line: INK }); }
  return l;
}
/** Stones set on top of each other, to show the way when the snow has hidden it. */
function cairn(l: LayerBuilder, r: Rng, x: number, n: number, s: number) { let y = top(x) + 0.06; for (let i = 0; i < n; i++) { const w = s * (1 - 0.7 * (i / n)) * (0.9 + 0.2 * r()), h = s * (0.34 - 0.03 * i); rock(l, r, x + (r() - 0.5) * 0.12 * s, y - h * 0.5, w, h * 0.72, STONE, { line: 0.5 }); y -= h * 1.08; } }
const PERCH = 24.3;
function near(): LayerBuilder {
  const l = new LayerBuilder(0.9), r = rng(12), c = { light: '#8FA9A6', mid: '#43606B', dark: '#1D3340', mist: '#2F4A57', snow: SNOW };
  basalt(l, r, -15, -6.9, (x) => -9 + 0.2 * (x + 15) + 3.6 * smooth(-9, -6.9, x), 1.5, 0.95, c, 3);
  basalt(l, r, 9.2, 11.6, (x) => -3.9 - 1.5 * Math.sin((x - 9) * 1.2), 0, 0.7, c, 2); basalt(l, r, 14.4, 17.4, (x) => -7.5 + 0.9 * Math.abs(x - 15.6), -1, 0.85, c, 3);
  basalt(l, r, 37.8, 39.9, (x) => -5.6 - 0.3 * (x - 38), -2, 0.62, c, 2);
  cairn(l, r, 6.1, 5, 0.66); cairn(l, r, 21.2, 4, 0.42);
  rock(l, r, PERCH, top(PERCH) - 0.24, 0.78, 0.5, STONE, { line: 0.6 }); rock(l, r, PERCH + 1.0, top(PERCH + 1) + 0.02, 0.34, 0.24, STONE); rock(l, r, PERCH - 0.95, top(PERCH - 1) + 0.04, 0.24, 0.17, STONE);
  for (const [x, w] of [[-5.4, 0.4], [3.4, 0.3], [8.2, 0.42], [12.6, 0.34], [18.4, 0.46], [23, 0.22], [38.6, 0.34], [44, 0.3]] as const) rock(l, r, x, top(x) + 0.08, w, w * 0.66, STONE);
  for (let x = -14; x < 45; x += 1.5 + 2.8 * r()) if (x < 26 || x > 38) tuft(l, r, x, top(x) + 0.08, { n: 5 + Math.floor(4 * r()), h: 0.28 + 0.34 * r(), w: 0.03, lean: -0.5, paints: ['#D8C46A', '#8E8B58', '#EADF9A'], cast: true });
  return l;
}

const STEP = top(50), LEAF = 3.55, TALL = 15;
/** The wall around the gate: blocks as big as houses. */
function keep(): LayerBuilder {
  const l = new LayerBuilder(0.8), r = rng(40), y0 = STEP + 0.3, x0 = 46.6, x1 = 74, topY = -30;
  const paint = (x: number, y: number): RGB => mix3(two('#7C929A', '#2C434F', 0.24 + 0.5 * smooth(-7, -20, y) + 0.22 * smooth(46, 50, x)), hex('#1C2E3A'), 0.7 * smooth(3.2, 0, Math.abs(x - GATE) - LEAF) * smooth(-24, -8, y));
  l.sheet([[x0, y0, 1], [x0 + 0.15, -11, 1], [x0 - 0.35, -11.2, 1], [x0 - 0.2, -18, 1], [x0 + 0.3, -18.2, 1], [x0 + 0.3, topY, 1], [x1, topY, 1], [x1, y0, 1]], { paint, shade: { dx: -0.2, dy: 0, soft: 0.5, alpha: 0.3 }, step: 0.4, fill: 1.1, depth: 0.55, line: 0.8, hatch: Hatch.fall });
  // The joints, and here and there a block that caught the light.
  for (let y = y0 - 1.5, i = 0; y > topY; y -= 1.55, i++) {
    l.strip([[x0 - 0.1, y], [x0 + 6, y + 0.06], [x1, y]], () => 0.035, { paint: '#22363F', mat: Mat.sheet, line: 0, shade: null, step: 1.2 }); l.strip([[x0 + 0.1, y + 0.07], [x0 + 6, y + 0.12], [x1, y + 0.07]], () => 0.022, { paint: '#9DB1B4', mat: Mat.sheet, line: 0, shade: null, step: 1.2 });
    for (let x = x0 + 0.9 + (i % 2) * 1.1; x < x1; x += 2.2 + 0.5 * r()) { l.strip([[x, y], [x + 0.03, y + 0.8], [x, y + 1.5]], () => 0.032, { paint: '#22363F', mat: Mat.sheet, line: 0, shade: null, step: 0.8 }); if (r() < 0.22) l.sheet([[x + 0.1, y + 0.12, 1], [x + 2, y + 0.12, 1], [x + 2, y + 1.42, 1], [x + 0.1, y + 1.42, 1]], { paint: (px, py) => mix3(paint(px, py), hex(r() < 0.5 ? '#A9BCBC' : '#1C2F3A'), 0.22), shade: null, step: 0.5, depth: 0.1, line: 0.2, hatch: Hatch.fall }); }
  }
  // The frame, and the dark that stands behind the doors.
  const W = LEAF + 0.1, arch = (w: number, h: number): Pt[] => [[GATE - w, STEP + 0.25, 1], [GATE - w, STEP - h, 1], [GATE - w * 0.72, STEP - h - w * 0.62], [GATE, STEP - h - w * 1.25, 1], [GATE + w * 0.72, STEP - h - w * 0.62], [GATE + w, STEP - h, 1], [GATE + w, STEP + 0.25, 1]];
  l.sheet(arch(W + 1.0, TALL - 1.2), { paint: (x, y) => two('#93A7A8', '#33505C', 0.3 + (x - GATE) * 0.07 + smooth(-8, -20, y) * 0.4), shade: { dx: 0.1, dy: 0.1, soft: 0.5, alpha: 0.5 }, step: 0.3, fill: 0.9, depth: 0.55, line: 0.8, hatch: Hatch.fall });
  for (let y = STEP - 1.4; y > STEP - TALL + 1; y -= 1.7) for (const d of [-1, 1]) l.strip([[GATE + d * (W + 0.05), y], [GATE + d * (W + 1), y + 0.08]], () => 0.04, { paint: '#2A434F', mat: Mat.sheet, line: 0, shade: null, step: 0.4 });
  l.sheet(arch(W + 0.1, TALL - 1.2), { paint: '#070B14', shade: null, step: 0.3, depth: 0.55, line: 0.4 });
  return l;
}
/** The steps are as high as Sif's knee, and worn hollow by somebody heavy. */
function steps(): LayerBuilder {
  const l = new LayerBuilder(0.9), r = rng(3);
  for (const [a, h] of [[GATE - 5.1, 0.3], [GATE - 4.5, 0.56]] as const) { const y = STEP; l.sheet([[a, y + 0.3, 1], [a + 0.06, y - h, 1], [a + 3.4, y - h + 0.05], [a + 5, y - h + 0.09], [a + 7, y - h + 0.04], [2 * GATE - a, y - h, 1], [2 * GATE - a, y + 0.3, 1]], { paint: (_x, py) => two('#A7B9B6', '#3A545F', (py - y + h) / 0.5), shade: { dx: -0.06, dy: 0.05, soft: 0.2, alpha: 0.4 }, step: 0.15, depth: 0.24, fill: 0.5, line: INK });
    for (const q of [1.9, 4.6, 6.1, 8.7]) l.strip([[a + q, y - h + 0.1], [a + q + 0.05, y - 0.05], [a + q - 0.04, y + 0.3]], () => 0.025, { paint: '#2A434F', mat: Mat.sheet, line: 0, shade: null, step: 0.2 }); }
  rock(l, r, GATE - 5.3, STEP + 0.05, 0.3, 0.22, STONE); rock(l, r, GATE - 5.75, STEP + 0.1, 0.16, 0.12, STONE);
  return l;
}

/** One leaf of the gate, hung on 0,0 at its foot, running to the right: planks and iron, and half of a face. */
function leaf(l: LayerBuilder, d: 1 | -1) {
  const r = rng(d > 0 ? 5 : 6), W = LEAF, H = TALL - 1.2, X = (x: number) => (d > 0 ? x : -x), crest = (x: number) => -H - W * 1.25 * Math.sin((x / W) * 1.45) / Math.sin(1.45), flip = (p: Pt[]) => p.map(([x, y, k]): Pt => (k ? [X(x), y, 1] : [X(x), y]));
  cut(l, flip([[0.02, 0, 1], [0.02, -H, 1], [W * 0.28, crest(W * 0.28)], [W * 0.62, crest(W * 0.62)], [W, crest(W), 1], [W, 0, 1]]), { paint: (x, y) => mix3(two('#6E7F87', '#2A3A48', 0.25 + 0.5 * smooth(-4, -13, y) + 0.18 * Math.sin(Math.abs(x) * 9)), hex('#141E2A'), 0.5 * smooth(-1.2, 0, y)), step: 0.3, fill: 0.7, hatch: Hatch.fall }, 0.05);
  for (let i = 1; i < 6; i++) { const x = (i * W) / 6; ink(l, [[X(x), -0.05], [X(x + 0.03), -H * 0.5], [X(x), crest(x) + 0.1]], 0.026, { open: true, paint: '#17212D', taper: false, step: 0.6 }); l.strip([[X(x + 0.05), -0.05], [X(x + 0.07), -H * 0.5], [X(x + 0.05), crest(x) + 0.15]], () => 0.016, { paint: '#93A3A6', mat: Mat.sheet, line: 0, shade: null, step: 0.8 }); }
  for (let i = 0; i < 14; i++) { const x = 0.2 + r() * (W - 0.5), y = -1 - r() * (H - 1), k = 0.5 + r(); ink(l, [[X(x), y], [X(x + 0.04), y - k * 0.5], [X(x - 0.01), y - k]], 0.012, { open: true, paint: '#1B2733' }); }
  // Iron bands with nails as big as her fist.
  for (const y of [-1.1, -4.9, -12.4]) {
    cut(l, flip([[0, y + 0.24, 1], [0, y - 0.24, 1], [W * 0.82, y - 0.17, 1], [W * 0.95, y, 1], [W * 0.82, y + 0.17, 1]]), { paint: (_x, py) => two('#4C5E68', '#17222E', (py - y + 0.2) * 2.2), step: 0.14, hatch: Hatch.level }, 0.032);
    for (let i = 0; i < 5; i++) { const x = 0.3 + i * 0.66, s = 0.095; l.sheet([[X(x) - s, y], [X(x), y - s], [X(x) + s, y], [X(x), y + s]], { paint: '#A9B8BB', shade: null, step: 0.04, depth: 0.1, line: 0 }); ink(l, [[X(x) - s, y], [X(x), y - s], [X(x) + s, y], [X(x), y + s]], 0.018, { step: 0.05 }); }
  }
  // Half a face: it is whole when the gate is shut. W is the middle of it.
  const u = (x: number, y: number): Pt => [X(W - x), y], carve = (p: Pt[], w = 0.05) => { ink(l, p.map(([x, y]) => { const q = u(x, y); return [q[0], q[1] + 0.045] as Pt; }), w * 0.5, { open: true, paint: '#8FA2A6', step: 0.15 }); ink(l, p.map(([x, y]) => u(x, y)), w, { open: true, paint: '#121B27', step: 0.15 }); };
  const eye: Pt[] = [u(0.62, -7.55), u(1.1, -7.9), u(1.75, -8.02), u(2.1, -7.72), u(1.7, -7.38), u(1.05, -7.3)];
  l.sheet(eye, { paint: (_x, y) => two('#05080F', '#1A2632', (y + 7.9) * 1.2), shade: null, step: 0.08, depth: 0.24, line: 0 }); ink(l, eye, 0.05, { paint: '#121B27' });
  carve([[0.45, -8.05], [1.1, -8.5], [2.0, -8.75], [2.6, -8.35]], 0.07); carve([[0.95, -6.95], [1.6, -6.9], [2.2, -7.15]]);
  carve([[0.42, -7.7], [0.3, -6.9], [0.62, -6.25], [0.2, -6.0]], 0.055); carve([[0, -5.52], [0.7, -5.62], [1.4, -5.4], [1.85, -5.55]], 0.06);
  carve([[2.75, -5.6], [2.95, -7.2], [2.85, -9.0]], 0.055);
  // And its crown.
  carve([[0, -9.55], [1.5, -9.5], [3.0, -9.15]], 0.07); carve([[0, -9.95], [1.5, -9.9], [3.05, -9.5], [3.3, -11.3], [2.4, -10.35], [1.75, -12.0], [0.95, -10.5], [0, -12.6]], 0.07);
  // The ring hangs where nobody of her size can reach it.
  ink(l, [u(0.95, -4.3), u(0.62, -3.95), u(0.62, -3.4), u(0.95, -3.1), u(1.28, -3.4), u(1.28, -3.95), u(0.95, -4.3)], 0.085, { open: true, taper: false, paint: '#121B27' }); ink(l, [u(0.92, -4.24), u(0.66, -3.9), u(0.66, -3.5)], 0.03, { open: true, paint: '#9FB0B3' });
}
const gate: PuppetDef = { free: 0.12, parts: [{ name: 'v', at: [-LEAF, 0], draw: (l) => leaf(l, 1) }, { name: 'h', at: [LEAF, 0], draw: (l) => leaf(l, -1) }] };
/** The light from her lantern, one long strip; drawn 1 tern long from 0,0. */
const ray: PuppetDef = { colour: true, free: 1, parts: [{ name: 'a', at: [0, 0], draw: (l) => l.beam([[0, 0], [0.5, 0], [1, 0]], (t) => 0.16 + 0.34 * t, (x) => [1 * (1 - 0.55 * x), 0.74 * (1 - 0.6 * x), 0.34 * (1 - 0.7 * x)]) }, { name: 'b', at: [0, 0], draw: (l) => l.beam([[0, 0], [0.5, 0], [1, 0]], (t) => 0.06 + 0.1 * t, (x) => [0.9 * (1 - 0.3 * x), 0.7 * (1 - 0.35 * x), 0.36 * (1 - 0.4 * x)]) }] };

const scene = (): Scene => ({
  sky: { top: hex('#1E5468'), mid: hex('#7DB4B2'), low: hex('#F4E9A8'), band: hex('#BFCBA2'), sun: hex('#FFF6CC'), horizon: 0.74, sunAt: [-0.2, 0.05, 0.36, 0.22], cloud: [0.42, 0.5, 0.35, 0.3] },
  far: [{ paper: massif(), par: 0.06, thick: 0.03, haze: 0.06, soft: 1.5 }, { paper: ridges(), par: 0.2, thick: 0.03, haze: 0.08, soft: 1.5 }, { paper: crags(), par: 0.5, thick: 0.05, haze: 0.05, soft: 1.1 }],
  ground: { paper: path(), par: 1, thick: 0.09, push: true },
  near: [{ paper: keep(), par: 1, thick: 0.08 }, { paper: near(), par: 1, thick: 0.07, push: true }, { paper: steps(), par: 1, thick: 0.08 }],
  front: [bank({ x0: -14, x1: 84, seed: rng(21), sill: -1e3, earth: ['#2C4450', '#101C28'], stone: ['#56707A', '#1B2C38'], plant: (l, x, y, s) => tuft(l, rng(Math.round(x * 10)), x, y, { n: 7, h: 1.3 * s, w: 0.07, lean: -0.5, paints: ['#8E8B58', '#5C6A55', '#B7AC68'] }) })],
  air: hex('#DDE5C6'), shade: hex('#0F2233'), sun: [-3, -1.6, 0.7], cast: [1.1, 0.24, 0.3],
  light: { x: -0.55, y: -0.83, color: [1.05, 1.02, 0.9] }, grade: { warm: [1.04, 1.02, 0.93], cool: [0.94, 0.99, 1.05], sun: [0.35, 0.5] },
  night: { dark: [0.52, 0.56, 0.62], dusk: [0.80, 0.81, 0.83], deep: 0.85, calm: 0.75, sky: 1.4, hue: 0.12 }, wind: 1.1,
});

/** The wind in her scarf. It is still there when she sets off, and lets go as her own pace takes over. */
function flagr(s: Show, w: number) { s.after.push(() => { const q = s.now * 7; s.sif.joint('toerk1').r += w * (0.95 + 0.13 * Math.sin(q)); s.sif.joint('toerk2').r += w * (0.3 + 0.2 * Math.sin(q - 1.1)); s.sif.joint('toerk3').r += w * (-0.2 + 0.28 * Math.sin(q - 2.2)); }); }
const set: SetDef = {
  id: '6a', ground, scene,
  cast: { fugl: { def: FUGL, order: 2 }, port: { def: gate, order: -8 }, straale: { def: ray, order: 0, plane: 'foran' } },
  weather: [{ kind: 'sne', rate: 0.16, wind: -1.6 }],
  sound: [{ bed: 'bjerg' }], step: 'grus', music: 'konge',
  stations: [
    { side: 1, x: ST[0], sif: { x: -4.0 }, sifEnd: { x: -3.2, pose: 'op' }, nat: { x: -6.1 }, natEnd: { x: -5.4, pose: 'staa' }, dur: 6, play: (s) => {
      // The scarf first, in the wind, and the grey that comes creeping from its end.
      s.graa = 0.55 * s.k(2.4, 5.2, 'lige'); s.lyd(0.4, 'vind'); s.lyd(2.5, 'kravl', 0.5);
      flagr(s, s.puls(0.3, 1.2, 5.2, 6) * 0.4 + 0.6 * s.k(0.3, 1.2));
      s.cam = { x: -0.9 * s.puls(1.2, 2.6, 5, 6), y: -0.6 * s.puls(1.2, 2.6, 5, 6), zoom: 1 + 0.2 * s.puls(1.2, 2.6, 5, 6) };
    } },
    { side: 2, x: ST[1], y: -1.5, sif: { x: 20.6 }, nat: { x: 18.7, pose: 'sid' }, dur: 6, play: (s) => {
      const f = s.p('fugl'), go = s.k(3.5, 5.9, 'lige') ** 1.3, y = top(PERCH) - 0.72; s.graa = 0.55; if (s.t < 0) flagr(s, 0.6 * (1 - smooth(-3.2, 2, s.sif.x))); if (s.t > 0.3 && s.t < 4.6) s.pose('raek'); else if (s.t >= 4.6) s.pose('op');
      s.lantern = { k: 1 + 0.15 * s.k(0.3, 1), r: 1 + 0.25 * s.k(0.3, 1) }; s.lyd(2.3, 'klang', 0.6); s.lyd(3.5, 'vinge');
      // Up from the stone, over her head, and down towards the valley behind her.
      f.x = PERCH - 15 * go ** 1.2; f.y = y - 5.6 * Math.sin(Math.PI * 0.92 * go ** 0.85) + 1.2 * go * go; f.flip = -1; f.size = 1.05 * (1 - 0.25 * go); f.shadow = 0; f.shown = go < 1;
      const sid = { pose: 'sid', now: s.now, blaa: s.k(2.0, 3.2, 'lige'), liv: s.k(2.9, 3.1) } as const, ud = s.k(3.5, 3.75); moveFugl(f, sid);
      // It spreads its wings as it lifts; they are not simply there.
      if (ud > 0) { const was = Object.entries(f.j).map(([n, j]) => [n, { ...j }] as const); moveFugl(f, { ...sid, pose: 'flyv', flap: (s.t - 3.5) * 16 - 1.5, ned: lerp(-0.5, 0.35, go) }); for (const [n, a] of was) { const j = f.joint(n); for (const q of ['r', 'x', 'y', 'sx', 'sy', 'a'] as const) j[q] = lerp(a[q], j[q], ud); } }
      s.lamp(PERCH, y - 0.5, 2.4, 0.5 * s.k(0.4, 1) * (1 - go), [1, 0.85, 0.5]); s.burst({ kind: 'sne', at: 3.5, x: PERCH, y: y, n: 12, force: 2 });
    } },
    { side: 3, x: ST[2], y: -6, sif: { x: 41.6 }, sifEnd: { x: 42.3, pose: 'raek' }, nat: { x: 45.3 }, dur: 6.2, play: (s) => {
      const p = s.p('port'), q = s.p('straale'), on = s.k(0.9, 2.3), gone = s.k(2.9, 3.8); q.shown = false; p.x = GATE; p.y = STEP - 0.5; s.graa = 0.55; const fra = 1 - smooth(20.6, 27, s.sif.x); s.lantern = { k: 1 + 0.2 * on + 0.15 * fra, r: 1 + 0.25 * fra };
      const gab = 0.05 + (0.055 + 0.007 * Math.sin(s.now * 1.1)) * s.k(3.4, 5.4); p.joint('v').sx = 1 - gab; p.joint('h').sx = 1 - gab;
      if (s.t > 0.5) s.pose('raek'); if (s.t > 2.9) s.kat('hvaes'); s.nat.x -= 0.5 * s.k(4.1, 4.5, 'ud');  s.lyd(0.9, 'sus', 0.5); s.lyd(3.4, 'knirk'); s.lyd(4.2, 'pust'); s.ryst(3.5, 0.05, 1.4);
      s.after.push(() => { const a = s.sif.point('lygte', 0, 0.56), dx = GATE - a.x, dy = STEP - 3.9 - a.y, len = Math.hypot(dx, dy); q.x = a.x; q.y = a.y; q.r = Math.atan2(dy, dx); q.sx = Math.max(0.01, len * on); q.sy = 1.15; q.shown = on > 0; q.alpha = on * (1 - gone); });
      s.lamp(GATE, STEP - 3.9, 2.6, 0.8 * s.k(1.8, 2.4) * (1 - gone), [1, 0.8, 0.45]);
      for (const [at, y, n] of [[4.2, -1.2, 26], [4.3, -3.4, 22], [4.45, -6, 16]] as const) s.burst({ kind: 'aske', at, x: GATE, y: STEP + y, n, force: 7, up: 0.1, life: 1.75, size: 0.2, seed: n, colors: ['#AEB6BC', '#7E8A93', '#D5DADB'] }); s.burst({ kind: 'stoev', at: 4.2, x: GATE, y: STEP - 2, n: 46, force: 10, up: 0.05, life: 2, size: 0.75, colors: ['#8C979E', '#B3BBBF'] });
    } },
  ],
};
export default set;
