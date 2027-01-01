// Page 9. The forest ends at a drop into nothing. What is on the other side one only sees by the moon.
import { clamp, smooth } from '../../core/math';
import { hex } from '../../core/palette';
import { rng, type Rng } from '../../core/rng';
import type { PageDef, Shade as Stone } from '../../sim/page';
import { Hatch, INK, LayerBuilder, Mat, mix3, wash, type Paint, type Shade } from '../builder';
import { sward, tuft } from '../flora';
import { caps, fern, limb, moss, type Wood } from '../forest';
import { bank } from '../foreground';
import type { Pt } from '../geom';
import { rag, shaft } from '../heaven';
import { blocks, FLOOR, on, pocket, roots, slopeStrokes, type Block } from '../land';
import { rock, type Greys } from '../rock';
import type { LayerDef, Mover, Scene } from '../scene';
import { well } from '../well';
import type { Place } from '../places';

const ANCHOR = { x: 29, y: -5 }, MOON = { x: 31.5, y: -10.2, r: 2.5 }, LIGHT = { x: 0.42, y: -0.91 };
const STONE: Greys = [['#CFCED4', '#62657E'], ['#B2B4C4', '#4E526E'], ['#DEDBDA', '#777890']];
const BARK: Wood = { light: '#D6B79A', mid: '#85738A', shade: '#47385E', deep: '#221A38' };
const GRASS = ['#7FAE94', '#527F74', '#B4D2A0', '#3F6668'], MOSS = ['#A6DCA0', '#3A7A68'] as const;
const SOFT: Shade = { dx: 0.1, dy: 0.2, soft: 0.6, alpha: 0.2 };

function moon(): LayerBuilder {
  const l = new LayerBuilder(0.1), { x, y, r } = MOON, k = rng(12);
  l.glow(x, y, r * 5, r * 4, '#6A4420'); l.glow(x, y, r * 2.3, r * 2.1, '#A8783C');
  const [lit, lee] = [hex('#FFF0C8'), hex('#F0B872')];
  l.sheet(Array.from({ length: 26 }, (_, i): Pt => { const a = (i / 26) * 6.2832; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; }), { paint: (px, py) => mix3(lit, lee, smooth(0.15, 1.2, Math.hypot(px - x - 1.1, py - y + 1.4) / r)), shade: null, step: 0.2, depth: 1.1, fill: 0.9, line: 0 });
  // Its seas, one wash over the other.
  for (const [dx, dy, w, h] of ([[-2.0, -1.8, 2.0, 1.5], [-0.2, -2.6, 1.5, 1.0], [-2.9, 0.4, 1.5, 1.8], [-1.3, 1.2, 1.6, 1.1], [1.6, -2.2, 1.1, 0.9], [2.9, -0.8, 0.9, 1.4], [-0.4, 3.1, 1.5, 0.8], [1.9, 2.0, 0.9, 0.7]] as const).map((q) => q.map((v) => v * r / 5.1) as [number, number, number, number]))
    l.sheet(Array.from({ length: 9 }, (_, i): Pt => { const a = (i / 9) * 6.2832, q = 0.82 + 0.36 * k(); return [x + dx + Math.cos(a) * w * q, y + dy + Math.sin(a) * h * q]; }), { paint: '#C08E6A', mat: Mat.mist, shade: null, step: 0.15, depth: 0.55, fill: 0.5, line: 0 });
  return l;
}
/** A breath of cloud: soft all round, longer than one would think. */
const wisps = (l: LayerBuilder, r: Rng, x: number, y: number, w: number, h: number, paint: Paint, drift: number) => l.sheet([[x - w, y + 0.1 * h], [x - w * 0.55, y - 0.45 * h * (0.6 + r())], [x - w * 0.1, y - 0.4 * h], [x + w * 0.35, y - 0.6 * h * (0.6 + r())], [x + w * 0.7, y - 0.2 * h], [x + w, y + 0.2 * h], [x + w * 0.4, y + 0.5 * h], [x - w * 0.2, y + 0.35 * h * (0.6 + r())], [x - w * 0.6, y + 0.55 * h]], { paint, mat: Mat.mist, shade: null, step: 0.5, depth: 1.1, fill: 0.8, drift });
/** Thin cloud drawn across the moon, in rags, never one whole piece. */
function veils(): LayerBuilder {
  const l = new LayerBuilder(0.1), r = rng(8);
  for (const [x, y, w, h] of [[35, -4.3, 10, 3.0], [41, -5.9, 7, 2.3], [27, -6.4, 8, 2.1], [39, -10.9, 7, 1.9], [30.5, -9.3, 6, 1.5], [17, -8.8, 10, 3.0], [48, -12.8, 9, 3.0], [21, -14, 10, 2.4], [47, -4.6, 9, 2.8], [12, -4.9, 10, 2.8], [33.6, -8.8, 6.4, 2.2], [30.2, -9.3, 4.6, 1.5], [32.6, -8.4, 5, 1.9], [34, -11.4, 3.6, 0.7]] as const) wisps(l, r, x, y, w, h, Math.abs(x - MOON.x) < 9 ? '#7E5F78' : '#86709A', 0.4 + 0.4 * r());
  for (const [x, y, w, h, t] of [[2, -10.8, 13, 0.6, 0.01], [45, -7.9, 13, 0.6, 0.01], [10, -6.6, 11, 0.5, 0]] as const) rag(l, r, x, y, w, h, ['#C8A08C', '#6E5A84'], 0.5, t, r() < 0.5 ? 1 : -1, true);
  return l;
}
const ridge = (x0: number, x1: number, y: (x: number) => number, step: number): Pt[] => { const p: Pt[] = []; for (let x = x0; x <= x1; x += step) p.push([x, y(x)]); return p; };
const down = (p: Pt[], floor: number): Pt[] => [[p[0]![0], floor, 1], [p[0]![0], p[0]![1], 1], ...p.slice(1, -1), [p[p.length - 1]![0], p[p.length - 1]![1], 1], [p[p.length - 1]![0], floor, 1]];
/** Firs standing along a ridge, seen from so far off that each is a few snips of the scissors. */
function firs(l: LayerBuilder, r: Rng, x0: number, x1: number, y: (x: number) => number, h: number, paint: Paint) {
  for (let x = x0; x < x1;) {
    const s = h * (0.55 + 0.75 * r()), w = s * 0.2, g = y(x) + 0.15 * h, p: Pt[] = [[x - w * 0.9, g, 1]], tiers = h > 2 ? 5 : h > 1 ? 4 : 3;
    // Each tier hangs over the one below it.
    const tip = (i: number, d: 1 | -1, out: boolean): Pt => { const k = i / tiers; return [x + d * w * (out ? 1.15 * (1 - k) ** 0.9 : 0.42 * (1 - k)), g - s * (0.1 + 0.8 * (out ? k : k + 0.82 / tiers)), 1]; };
    for (let i = 0; i < tiers; i++) p.push(tip(i, -1, true), tip(i, -1, false));
    p.push([x + w * 0.05, g - s, 1]);
    for (let i = tiers - 1; i >= 0; i--) p.push(tip(i, 1, false), tip(i, 1, true));
    p.push([x + w * 0.9, g, 1]);
    l.sheet(p, { paint, shade: null, step: 4, depth: 0.1, line: 0.2 });
    x += s * (0.18 + 0.46 * r());
  }
}
/** The valley: one goes on looking down into it. Ridge behind ridge falls from both sides towards the river, and the moon lies on the mist between them. */
function valley(): LayerDef[] {
  const r = rng(31), a = new LayerBuilder(0.15), b = new LayerBuilder(0.2), c = new LayerBuilder(0.25), d = new LayerBuilder(0.3), M = 30;
  const ya = (x: number) => -3.2 - 1.3 * Math.exp(-(((x - 20.5) / 5) ** 2)) - 1.0 * Math.exp(-(((x - 46) / 6) ** 2)) + 0.16 * Math.sin(x * 1.1) + 0.1 * Math.sin(x * 2.9);
  a.sheet(down(ridge(6, 54, ya, 0.9), 2), { paint: wash('#8A72A8', '#D8B09C', -4.6, -1.2), shade: SOFT, step: 0.4, fill: 1.5 });
  const mist = (l: LayerBuilder, y: number, n: number, x0: number, x1: number, paint: string, h: number) => { for (let i = 0; i < n; i++) wisps(l, r, x0 + ((x1 - x0) * (i + r() * 0.8)) / n, y + (r() - 0.5) * h, h * (3.2 + 3 * r()), h, paint, 0.5); };
  /** A slope down to the middle from either side. */
  const fall = (x: number, at: number, side: number, deep: number, wide: number) => at + side * smooth(4, 26, Math.abs(x - M)) + deep * Math.exp(-(((x - M) / wide) ** 2));
  const yb = (x: number) => fall(x, -1.5, -1.0, 1.5, 7) - 0.3 * Math.sin(x * 0.53) - 0.12 * Math.sin(x * 1.3);
  // So far off, the wood is only the ragged edge of the hill.
  const wood: Pt[] = [];
  for (let x = 2; x < 58;) { const h = 0.3 + 0.42 * r(), w = 0.1 + 0.12 * r(), y = yb(x); wood.push([x - w, y, 1], [x - w * 0.45, y - h * 0.45, 1], [x - w * 0.5, y - h * 0.42, 1], [x, y - h, 1], [x + w * 0.5, y - h * 0.44, 1], [x + w, y, 1]); x += w * 2 + 0.1 * r() + (r() < 0.12 ? 0.7 : 0); }
  b.sheet(down(wood, 6), { paint: wash('#6A5890', '#B890A4', -2, 2.4), shade: null, step: 0.5, fill: 1.5 });
  mist(b, 1.6, 7, 6, 54, '#E0B896', 1.9);
  // The river, far down: a few strokes of moon.
  for (let i = 0; i < 9; i++) { const k = i / 8, x = M + 1.4 * Math.sin(k * 5.2) * (0.3 + k), y = 1.5 + 2.1 * k, w = (0.25 + 1.1 * k) * (0.7 + 0.6 * r()); b.strip([[x - w, y], [x, y + 0.03], [x + w, y - 0.02]], (t) => (0.03 + 0.05 * k) * Math.sin(Math.PI * clamp(t, 0.04, 0.96)), { paint: '#FFF2D0', mat: Mat.sheet, line: 0, shade: null, step: 0.5 }); }
  const yc = (x: number) => fall(x, 1.6, -2.4, 4.4, 6.5) + 0.4 * Math.sin(x * 0.6) + 0.15 * Math.sin(x * 1.7);
  firs(c, r, 5, 55, yc, 1.3, '#4C4878'); c.sheet(down(ridge(-6, 64, yc, 1.1), 11), { paint: wash('#4C4878', '#8A7AA0', 0, 6), shade: null, step: 0.6, fill: 1.8 });
  mist(c, 5.4, 6, 8, 52, '#C8A4A4', 2.6);
  const yd = (x: number) => fall(x, 4.4, -3.4, 7, 8) + 0.5 * Math.sin(x * 0.5 + 1) + 0.2 * Math.sin(x * 1.4);
  firs(d, r, 2, 58, yd, 2.3, '#2C3A5C'); d.sheet(down(ridge(-10, 70, yd, 1.3), 16), { paint: wash('#2C3A5C', '#4C6480', 2, 10), shade: null, step: 0.8, fill: 2 });
  mist(d, 9.6, 5, 6, 54, '#8E84A4', 3.2);
  return [{ paper: a, par: 0.07, thick: 0.03, haze: 0.24, soft: 2, tone: [0.58, 0.86], free: 0.07 }, { paper: b, par: 0.12, thick: 0.03, haze: 0.10, soft: 1.8, tone: [0.46, 0.92], free: 0.05 }, { paper: c, par: 0.2, thick: 0.04, haze: 0.04, soft: 1.5, tone: [0.34, 0.8] }, { paper: d, par: 0.32, thick: 0.04, soft: 1.3, tone: [0.22, 0.66] }];
}

/** A tree that died standing: everything about it still reaches, to one side. */
function bare(l: LayerBuilder, r: Rng, x: number, y: number, h: number, lean: number, paint: Paint, w = 0.055, o: { deepest?: number; shade?: Shade | null } = {}) {
  const grow = (px: number, py: number, a: number, len: number, thick: number, deep: number) => {
    const n = 4, p: Pt[] = [[px, py]]; let q = a, cx = px, cy = py;
    for (let i = 0; i < n; i++) { q += (r() - 0.5) * 0.55 + lean * 0.05; cx += Math.sin(q) * len / n; cy -= Math.cos(q) * len / n; p.push([cx, cy]); }
    l.strip(p, (t) => thick * (1 - 0.62 * t) + 0.006, { paint, mat: Mat.sheet, shade: deep < 1 ? o.shade ?? null : null, step: Math.max(deep < 2 ? 0.16 : 0.32, len / 9), line: 0.4 });
    if (deep >= (o.deepest ?? 4)) return;
    const kids = deep === 0 ? 5 : 2 + (r() < 0.45 ? 1 : 0);
    for (let i = 0; i < kids; i++) {
      const at = deep === 0 ? 0.42 + 0.58 * (i / (kids - 1)) : i === 0 ? 1 : 0.4 + 0.5 * r(), f = at * n, j = Math.min(n - 1, Math.floor(f)), e = p[j]!, g = p[j + 1]!, side = (i % 2 ? 1 : -1) * (r() < 0.85 ? 1 : -1);
      grow(e[0] + (g[0] - e[0]) * (f - j), e[1] + (g[1] - e[1]) * (f - j), q * 0.6 + side * (0.45 + 0.5 * r()) + lean * 0.35, len * (0.5 + 0.22 * r()) * (1 - 0.25 * at * (deep === 0 ? 1 : 0)), thick * (1 - 0.5 * at) * 0.72, deep + 1);
    }
  };
  grow(x, y, lean * 0.15, h * 0.62, h * w, 0);
}
const GATE = { l: 17, r: 41 };
/** The walls of the gorge further in, with the last trees of the forest on them. */
function rims(): LayerBuilder {
  const l = new LayerBuilder(0.4), r = rng(21), paint = wash('#5E6C80', '#241E46', -3, 7);
  const left = (x: number) => -1.9 - 0.5 * Math.sin(x * 0.4) - 0.07 * Math.max(0, 8 - x), right = (x: number) => -2.0 - 0.45 * Math.sin(x * 0.5 + 1) - 0.05 * Math.max(0, x - 48);
  for (const [x, h, d, w] of [[-7, 13, 0.5, 0.045], [-1.5, 15, -0.3, 0.05], [3.6, 11, 0.7, 0.045], [7.6, 13.5, 0.5, 0.045], [51.5, 12, -0.7, 0.045], [56, 15, 0.3, 0.05], [61.5, 12, -0.4, 0.045], [68, 15, 0.3, 0.05]] as const) bare(l, r, x, (x < 30 ? left(x) : right(x)) + 0.5, h, d, '#4E3E62', w, { deepest: 3 });
  l.sheet([[-20, 14, 1], [-20, left(-20), 1], ...ridge(-16, 10, left, 2), [11.4, left(11.4) + 0.25], [12.3, -1.2, 1], [12.7, -0.2], [12.4, 1.0, 1], [11.8, 1.9], [12.3, 3.6], [10.8, 5.4, 1], [11.2, 7.5], [9.6, 10.2, 1], [9.9, 14, 1]], { paint, shade: SOFT, step: 0.35, fill: 1.4, hatch: Hatch.fall });
  l.sheet([[46.4, 14, 1], [47, 10.5], [46, 7.8, 1], [46.8, 5], [45.4, 3.2, 1], [44.7, 1.6], [45.0, 0.3, 1], [46.1, -0.7], [47.0, -1.5, 1], [48.6, right(48.6) + 0.15], ...ridge(50, 76, right, 2), [80, right(80), 1], [80, 14, 1]], { paint, shade: SOFT, step: 0.35, fill: 1.4, hatch: Hatch.fall });
  sward(l, r, -9, 12, left, { step: 0.3, h: 1.1, w: 0.04, paints: ['#6C9A8A', '#4A6E72'], dir: 1 }); sward(l, r, 46, 70, right, { step: 0.3, h: 1.1, w: 0.04, paints: ['#6C9A8A', '#4A6E72'], dir: 1 });
  return l;
}

/** Solid ground up to the edge, and under the edge less and less of it. cut: 1 on its right side, -1 on its left. */
function ground(l: LayerBuilder, b: Block, cut: 1 | -1, r: Rng): void {
  const top = on(b.pts), e = cut > 0 ? b.x1 : b.x0, y = top(e), far = cut > 0 ? b.x0 : b.x1;
  const face: Pt[] = ([[0.06, 0.5], [-0.35, 1.0, 1], [-0.1, 1.8], [-1.0, 2.5, 1], [-0.8, 3.6], [-1.9, 4.6, 1], [-1.6, 6], [-3.0, 7.6, 1], [-2.9, 9.4], [-4.2, 11.4, 1], [-4.4, FLOOR, 1]] as Pt[]).map(([dx, dy, c]): Pt => [e + cut * dx, y + dy, c]);
  const line = cut > 0 ? b.pts.slice(0, -1) : b.pts.slice(1).reverse(), body: Pt[] = [[far, FLOOR, 1], ...line, [e, y, 1], ...face];
  const [hi, mid, lo] = [hex('#94AE94'), hex('#5E5878'), hex('#221C42')];
  const paint: Paint = (x, q) => { const k = q - top(clamp(x, b.x0, b.x1)); return k < 1.2 ? mix3(hi, mid, clamp(k / 1.2, 0, 1)) : mix3(mid, lo, smooth(1.2, 7.5, k)); };
  l.sheet(body, { paint, shade: { dx: 0.15 * cut, dy: 0.1, soft: 0.8, alpha: 0.4 }, step: 0.34, line: INK, hatch: Hatch.slope, follow: top, fill: 1.2 });
  // The face of the drop: columns that split from each other and broke off at different depths, the nearest to the edge first.
  let dx = -0.12;
  const inner: [number, number, number][] = [];
  for (let i = 0; i < 8; i++) { const w = 0.55 + 0.75 * r(); inner.unshift([dx, w, i]); dx += w * 0.94; }
  for (const [d, w, i] of inner) {
    const x = e - cut * d, y0 = y + 0.42 + 0.18 * i * r(), y1 = y + 10.5 - 1.25 * i + 1.2 * r(), at = (u: number, q: number, c?: 1): Pt => [x - cut * (u * w + 0.2 * Math.max(0, q - y - 1.5) ** 0.9 + 0.07 * Math.sin(q * 2.3 + i * 2)), q, c], rows = [0.2, 0.42, 0.63, 0.84].map((k) => y0 + (y1 - y0) * (k + 0.06 * (r() - 0.5)));
    const lit: Paint = (_x, q) => mix3(mix3(hex('#C8A68C'), hex('#6A5C80'), smooth(0, 1.4, q - y0)), lo, smooth(0.8, 8, q - y0) * 0.9 + 0.012 * i);
    l.sheet([at(0, y0, 1), ...rows.map((q, n) => at(n % 2 ? 0.05 : -0.03, q)), at(0.1, y1, 1), at(0.5, y1 - 0.3, 1), at(0.95, y1 + 0.35, 1), ...rows.slice().reverse().map((q, n) => at(n % 2 ? 1.02 : 0.95, q)), at(1, y0 + 0.06, 1), at(0.5, y0 - 0.1)], { paint: lit, shade: { dx: -0.06 * cut, dy: 0.05, soft: 0.25, alpha: 0.4 }, step: 0.38, line: 0.45, hatch: Hatch.fall });
    for (const q of rows) if (r() < 0.75) l.strip([at(0.04, q, 1), at(0.5, q + 0.1 * (r() - 0.5)), at(0.96, q + 0.16 * (r() - 0.5), 1)], (t) => 0.026 * (0.6 + 0.6 * Math.abs(Math.sin(t * 5 + i))), { paint: '#262E56', mat: Mat.sheet, line: 0, shade: null, step: 0.3 });
  }
  slopeStrokes(l, r, (x) => top(x) + 0.35, Math.min(far, e - cut * 1.5), Math.max(far, e - cut * 1.5), 34, 0.6, ['#B8CCA4', '#7C8894', '#443C64']);
  for (const d of [3.2, 8.4, 14.5, 20]) pocket(l, r, e - cut * d, top(e - cut * d) + 2 + r(), 0.7 + 0.7 * r(), ['#9AA7D4', '#6C79A8', '#7FA6B8']);
  for (const d of [0.9, 2.3, 7, 12.5, 18]) roots(l, r, e - cut * d, top(e - cut * d) + 0.25, 1.4 + 1.2 * r(), '#98A3CC');
  // Roots that lost their hold when the edge went, and hang in the open.
  for (const [d, h, s] of [[0.1, 2.9, 0.5], [0.25, 1.7, 0.9], [0.5, 3.8, 0.25]] as const) { const x = e - cut * d; l.strip([[x - cut * 0.5, y + 0.5], [x + cut * 0.25, y + 0.8], [x + cut * s, y + h * 0.5], [x + cut * s * 0.6, y + h * 0.8], [x + cut * s * 1.1, y + h]], (t) => 0.06 * (1.08 - t), { paint: '#8490BE', mat: Mat.sheet, shade: { dx: 0.05, dy: 0.05, soft: 0.1, alpha: 0.3 }, step: 0.14, line: 0.3 }); }
  moss(l, r, cut > 0 ? 9.5 : e, cut > 0 ? e : e + 6, (x) => top(x) + 0.02, 0.5, MOSS, { puff: 0.02 });
}

const STRAIGHT = 3.2;
/** One stone: the top of a pillar whose foot nobody has ever seen. Painted whole; light decides how much of it there is. */
function pillar(s: Stone, i: number): Mover {
  const l = new LayerBuilder(1, false), r = rng(140 + i * 7), w = (s.x1 - s.x0) / 2, x = (s.x0 + s.x1) / 2, y = s.y, lean = [-0.5, 0.35, -0.2, 0.6, -0.45][i % 5]!;
  // As far down as somebody who falls is seen beside it, it stands straight: that is where the stone hides them.
  const sway = (b: number): number => lean * Math.max(0, (b - STRAIGHT) / 2);
  // It breaks off in beds: every one a step out or in, and no two sides alike.
  const beds = [0.5, 1.15, 2.1, 3.0, 4.3, 5.7, 7.6], side = (d: 1 | -1): Pt[] => {
    const p: Pt[] = [[x + d * w, y, 1]]; let k = 1;
    beds.forEach((b) => { const cx = x + sway(b), was = k; k = clamp(k - 0.30 * (r() - 0.22), b < STRAIGHT ? 0.97 : 0.36, 1.02); p.push([cx + d * w * was * (0.99 + 0.04 * r()), y + b - 0.1 + 0.1 * r(), 1], [cx + d * w * k, y + b + 0.06 * r(), 1]); });
    return p;
  };
  const [hi, mid, lo] = [hex('#EAD4B4'), hex('#98869A'), hex('#383058')], left = side(-1), right = side(1);
  const paint: Paint = (px, py) => { const k = (py - y) / 5 - 0.18 * (px - x) / w + 0.05 * Math.sin(py * 2.3 + px); return k < 0.3 ? mix3(hi, mid, clamp(k / 0.3, 0, 1)) : mix3(mid, lo, clamp((k - 0.3) / 0.7, 0, 1)); };
  l.sheet([...left.slice().reverse(), ...right], { paint, shade: null, step: 0.14, line: INK, fill: 0.5, hatch: Hatch.fall });
  // The side turned from the moon begins at an edge that runs down through all the beds.
  const c = (b: number): number => x + sway(b) - w * (0.16 + 0.12 * Math.sin(b * 2.1 + i * 2));
  l.sheet([...beds.map((b): Pt => [c(b), y + b, 1]), ...left.slice(2).reverse(), [c(0.3) - 0.1, y + 0.34, 1]], { paint: wash('#6A5C80', '#2A2448', y + 0.4, y + 5), shade: null, step: 0.16, line: 0.4, fill: 0.5, hatch: Hatch.fall });
  beds.slice(0, 5).forEach((b, n) => { const a = left[1 + n * 2]![0], e = right[1 + n * 2]![0], t = (r() - 0.5) * 0.16; l.strip([[a + 0.03, y + b - 0.04], [a + (e - a) * 0.3, y + b + 0.05 + t], [a + (e - a) * 0.65, y + b - 0.05 - t], [e - 0.03, y + b - 0.03]], (u) => 0.03 * (0.5 + 0.8 * Math.abs(Math.sin(u * 7 + n))), { paint: '#2F3868', mat: Mat.sheet, line: 0, shade: null, step: 0.3 }); });
  // Cracks, and what has found a hold in them.
  for (let n = 0; n < 3; n++) { const cx = x + w * (-0.3 + 0.55 * n) + lean * 0.3, cy = y + 0.6 + 1.1 * n; l.strip([[cx, cy], [cx + 0.1, cy + 0.35], [cx - 0.05, cy + 0.6], [cx + 0.08, cy + 1.0]], (u) => 0.022 * (1.1 - u), { paint: '#2F3868', mat: Mat.sheet, line: 0, shade: null, step: 0.2 }); }
  moss(l, r, s.x0 + 0.02, s.x1 - 0.02, () => y + 0.015, 0.34 + 0.16 * r(), ['#A9C79C', '#4A7468'], { puff: 0, shade: null });
  const g = x + w * (i % 2 ? 0.7 : -0.72); tuft(l, r, g, y + 0.06, { n: 6, h: 0.5, w: 0.032, paints: ['#8CBC9C', '#5E8E84'], shade: null });
  return { paper: l, par: 1, thick: 0.07, how: 'shade', pivot: { x, y }, amount: i };
}

function props(page: PageDef, a: Block, b: Block): [LayerBuilder, LayerDef] {
  const l = new LayerBuilder(1), r = rng(9), left = on(a.pts), right = on(b.pts), gx = page.goal.x, near = { cast: true, paints: GRASS, w: 0.05 }, tones = BARK, sun = LIGHT;
  // The last tree leans out over the drop and holds on with everything it has.
  const tx = 12.4, ty = left(tx);
  bare(l, r, tx, ty + 0.3, 11.5, 1.1, wash('#8A7690', '#402F58', ty - 12, ty), 0.046, { shade: { dx: -0.06, dy: 0.06, soft: 0.2, alpha: 0.3 } });
  for (const [dx, k] of [[-1.5, 0.2], [1.7, 0.24], [2.9, 0.16], [-0.6, 0.18]] as const) limb(l, r, { pts: [[tx + dx * 0.08, ty - 0.55], [tx + dx * 0.4, ty - 0.15], [tx + dx, left(tx + dx) + 0.14]], w: [k, 0.03], tones, sun, line: 0.5 });
  for (const [x, n, h] of [[-4, 9, 1.7], [1.5, 9, 1.2], [8.8, 9, 1.0], [14.9, 7, 0.8], [16.5, 7, 0.7]] as const) tuft(l, r, x, left(x) + 0.1, { n, h, ...near });
  for (const [x, n, h] of [[41.5, 7, 0.75], [43.2, 8, 1.1], [gx + 5.5, 9, 1.3], [gx + 11, 11, 1.8], [gx + 16.5, 10, 1.5]] as const) tuft(l, r, x, right(x) + 0.1, { n, h, ...near });
  for (const [x, s] of [[-1.2, 1.3], [5.2, 0.9], [10.4, 0.7]] as const) fern(l, r, x, left(x) + 0.1, s, ['#5FA08C', '#8CC8A4', '#4B8084'], { cast: true });
  for (const [x, s] of [[gx - 4.4, 0.8], [gx + 8.2, 1.2], [gx + 14, 0.9]] as const) fern(l, r, x, right(x) + 0.1, s, ['#5FA08C', '#8CC8A4', '#4B8084'], { cast: true });
  for (const [x, w, h] of [[3.4, 0.55, 0.36], [7.3, 0.28, 0.2], [42.4, 0.4, 0.28], [gx + 4.3, 0.34, 0.24], [gx + 12.6, 0.7, 0.5]] as const) rock(l, r, x, (x < 30 ? left : right)(x) + 0.2, w, h, STONE, { cast: true });
  // What glimmers in the dark wood once it may: caps with a little light of their own.
  for (const [x, n, s] of [[10.9, 4, 0.5], [0.2, 3, 0.55], [44.6, 4, 0.45], [gx + 7, 5, 0.55], [gx + 13.4, 3, 0.5]] as const) { const g = (x < 30 ? left : right)(x); caps(l, r, x, g + 0.05, n, s, '#8FF0CC', '#D8EAD0', true); l.glow(x, g - s * 0.6, 2.0, 1.1, '#3AA080'); }
  return [l, well(l, gx, right, ['#A4B49C', '#62587C'], STONE)];
}
/** Small lights that come back with the colour, over the grass and down in the drop. */
function lights(): LayerBuilder {
  const l = new LayerBuilder(), r = rng(63);
  for (let i = 0; i < 40; i++) { const x = -6 + 74 * ((i * 0.618) % 1), over = x > GATE.l && x < GATE.r, y = over ? 1 + 8 * r() : -0.6 - 4 * r() * r(), s = 0.035 + 0.03 * r(), c = i % 3 ? '#C6DE7E' : '#6ADAB8'; l.glow(x, y, s * 7, s * 7, c); l.glow(x, y, s * 1.5, s * 1.5, '#FFFFF0'); l.glow(x, y, s * 1.5, s * 1.5, '#FFFFF0'); }
  shaft(l, 36, -16, 20, 8, 1.4, 4.2, [0.09, 0.06, 0.03]); shaft(l, 40, -16, 30, 9, 0.8, 3.0, [0.08, 0.05, 0.025]);
  return l;
}
/** A dead branch that comes in from the side and sags, twigs hanging from it. */
function bough(l: LayerBuilder, r: Rng, x: number, y: number, d: 1 | -1, len: number, paint: Paint) {
  const at = (t: number): [number, number] => [x + d * len * t, y + 1.5 * t * t + 0.18 * Math.sin(t * 9 + x)];
  l.strip(Array.from({ length: 7 }, (_, i): Pt => at(i / 6)), (t) => 0.13 * (1 - 0.85 * t) + 0.01, { paint, mat: Mat.sheet, shade: null, step: 0.3, line: 0.2 });
  for (let i = 0; i < 9; i++) { const [a, b] = at(0.15 + 0.1 * i), h = (0.6 + 1.3 * r()) * (i % 3 ? 1 : -0.5), q = d * (0.3 + 0.7 * r()); l.strip([[a, b], [a + q * 0.5, b + h * 0.35], [a + q * 0.8, b + h * 0.75], [a + q * 1.5, b + h]], (t) => 0.045 * (1.05 - t), { paint, mat: Mat.sheet, shade: null, step: 0.42, line: 0.2 }); l.strip([[a + q * 0.7, b + h * 0.6], [a + q * 0.7 + 0.1, b + h * 0.95], [a + q * 0.5, b + h * 1.3]], (t) => 0.024 * (1.05 - t), { paint, mat: Mat.sheet, shade: null, step: 0.42, line: 0.2 }); }
}
function frame(): LayerBuilder {
  const l = new LayerBuilder(0.3, false), r = rng(77), dark = '#26305F';
  // Branches that reach in from above the eye.
  for (const [x, d] of [[-9, 1], [9.5, 1], [47.5, -1], [74, -1]] as const) for (let i = 0; i < 3; i++) bough(l, r, x, -0.6 + i * 0.5, d as 1 | -1, 7 - 1.6 * i, dark);
  return l;
}

const SILL = -12;
function build(page: PageDef): Scene {
  const [a, b] = blocks(page.ground) as [Block, Block], r = rng(5), [things, rim] = props(page, a, b), land = new LayerBuilder(1);
  ground(land, a, 1, r); ground(land, b, -1, r);
  return {
    anchor: ANCHOR,
    night: { dark: [0.44, 0.41, 0.52], dusk: [0.165, 0.165, 0.225], sky: 0.42, hue: 0.06, deep: 0.97, calm: 0.62, from: 1, perTern: 0.05 },
    sky: { top: hex('#1E1840'), mid: hex('#4E3A64'), low: hex('#9C7E9C'), band: hex('#9888B0'), sun: hex('#E8B484'), bare: hex('#B498B0'), horizon: 0.62, sunAt: [0.07, -0.16, 0.25, 0.24], cloud: [0.10, 0.5, 0.35, 0.2] },
    far: [
      { paper: moon(), par: 0.03, thick: 0.02, soft: 2.2, tone: [0.30, 0.92], free: 0.6 }, { paper: veils(), par: 0.045, thick: 0.03, soft: 2, haze: 0.1, tone: [0.5, 0.9], free: 0.12 },
      ...valley(), { paper: rims(), par: 0.62, thick: 0.05, soft: 1.2, tone: [0.2, 0.62] },
    ],
    ground: { paper: land, par: 1, thick: 0.09, push: true },
    movers: (page.shades ?? []).map(pillar),
    near: [{ paper: things, par: 1, thick: 0.07, push: true }, { paper: lights(), par: 0.94, thick: 0.05 }],
    over: rim,
    front: [{ paper: frame(), par: 1.3, thick: 0.08, soft: 3.5, sill: 14, tone: [0.12, 0.3] }, bank({
      x0: -20, x1: 90, seed: rng(84), sill: SILL, earth: ['#3E5058', '#1E1A3A'], stone: ['#7A7090', '#2E2850'],
      plant: (l, x, y, s) => tuft(l, r, x, y, { n: 7, h: 1.4 * s, w: 0.08, paints: ['#3E6060', '#2C4450', '#547C70'], shade: null }),
    })],
    wisp: { x: 41, y: -3.1, size: 0.42, par: 0.06, after: 1, paper: hex('#E9EDFA'), graphite: hex('#1C1830'), lead: 0.8, fade: [0.5, 3], pose: { yaw: 140, hip: [0, 4.6], spine: [18, 46, 98], right: [14, 30], left: [24, 40], legRight: [8, -6], legLeft: [-10, -14] } },
    birds: [], air: hex('#B89CB0'), shade: hex('#120C26'), sun: [4, -3, 1], cast: [-0.7, 0.28, 0.5], sand: hex('#A8A4A0'), dust: [0.08, 0],
  };
}
export const dark: Place = {
  light: { x: LIGHT.x, y: LIGHT.y, color: [1.06, 0.95, 0.82] },
  grade: { warm: [1.06, 1.0, 0.95], cool: [0.96, 0.98, 1.05], sun: [0.55, 0.22] },
  build,
};
