// Story 2, the hall of blue stones: deep blue, poisonous green, and Muld like a hill at the end of it.
import { clamp, lerp, smooth, stroll } from '../core/math';
import { hex, LAMP as GLOW, type RGB } from '../core/palette';
import { rng } from '../core/rng';
import { KANIN, moveKanin } from '../cast/kanin';
import { haand, mixMuld, moveMuld, MULD, muld, type Muld } from '../cast/muld';
import { LYGTE, STOEVLE } from '../cast/sif';
import { Hatch, INK, LayerBuilder, Mat, mix3, type Shade } from '../paper/builder';
import { bank } from '../paper/foreground';
import type { Pt } from '../paper/geom';
import type { Profile } from '../paper/ground';
import { on, slab, slopeStrokes, strata } from '../paper/land';
import { rock, type Greys } from '../paper/rock';
import type { Scene } from '../paper/scene';
import { cut, ink, type Puppet, type PuppetDef } from '../stage/puppet';
import type { SetDef, Show } from '../stage/set';

const X8 = 0, X9 = 24, X10 = 48, END = 74;
const S: Shade = { dx: 0.08, dy: -0.08, soft: 0.6, alpha: 0.34 };
const tint = (a: string | RGB, b: string | RGB, k: number): RGB => mix3(typeof a === 'string' ? hex(a) : a, typeof b === 'string' ? hex(b) : b, clamp(k, 0, 1));
const level = (x: number) => 0.12 * Math.sin(x * 0.37 + 2) + 0.08 * Math.sin(x * 0.97);
const ground: Profile = []; for (let x = -24; x <= END; x += 1.2) ground.push([x, level(x)]);
const roof = (x: number) => -9.5 + 0.5 * Math.sin(x * 0.33 + 1) + 0.25 * Math.sin(x * 0.9);

type Ice = { lit: string; mid: string; dark: string; rim: string };
const DIM: Ice = { lit: '#8FB4D8', mid: '#4A73B0', dark: '#263F7C', rim: '#C6DEF0' }, LIT: Ice = { lit: '#E9FBFF', mid: '#63C6FF', dark: '#2479E0', rim: '#FFFFFF' };
/** One stone: a six-sided rod cut to a point. Three faces can be seen. a: how it leans from upright. foot: the colour it sinks into. */
function prism(l: LayerBuilder, x: number, y: number, h: number, w: number, a: number, c: Ice, o: { line?: number; foot?: string; split?: number } = {}) {
  const s = Math.sin(a), q = Math.cos(a), at = (u: number, v: number): Pt => [x + u * w * q + v * h * s, y + u * w * s * 0.6 - v * h * q, 1], k = o.split ?? -0.25, tip = at(k * 0.5, 1), sh = 0.86 - 0.05 * Math.abs(a), sink = (col: RGB, py: number) => (o.foot ? tint(col, o.foot, 0.75 * smooth(y - h * 0.45, y + 0.2, py)) : col);
  const face = (p: Pt[], f: (px: number, py: number) => RGB, shade: Shade | null = null) => l.sheet(p, { paint: (px, py) => sink(f(px, py), py), shade, step: Math.max(0.16, h / 6), depth: 0.1, fill: Math.max(0.4, h / 7), line: o.line ?? 0.6, hatch: Hatch.fall });
  const v = (py: number) => clamp((y - py) / h, 0, 1);
  face([at(-1, -0.04), at(-1, sh - 0.1), tip, at(1, sh), at(1, -0.04)], (px, py) => tint(c.mid, c.lit, 0.55 * v(py) ** 1.5 + 0.1 * Math.sin(px * 5 + py * 3)), { dx: 0.1, dy: 0.06, soft: 0.25, alpha: 0.35 });
  face([at(-1, -0.04), at(-1, sh - 0.1), tip, at(k, sh - 0.14), at(k, -0.04)], (_x, py) => tint(c.mid, c.lit, 0.25 + 0.75 * v(py)));
  face([at(0.52, -0.04), at(0.52, sh - 0.1), tip, at(1, sh), at(1, -0.04)], (_x, py) => tint(c.dark, c.mid, 0.5 * v(py)));
  const m = at(k, sh - 0.14), n = at(0.52, sh - 0.1); for (const [p, e] of [[at(k, 0.05), m], [m, tip], [at(0.52, 0.1), n], [n, tip], [m, n]] as const) l.strip([[p[0], p[1]], [(p[0] + e[0]) / 2, (p[1] + e[1]) / 2], [e[0], e[1]]], () => 0.012 + 0.012 * w, { paint: c.rim, mat: Mat.sheet, line: 0, shade: null, step: h / 4 });
  if (h > 1.2) for (let i = 0; i < 3; i++) { const u = -0.8 + 0.5 * i, b = 0.2 + 0.2 * i, p = at(u, b), e = at(u + 0.12, b + 0.18); l.strip([[p[0], p[1]], [e[0], e[1]]], (t) => 0.03 * w * Math.sin(Math.PI * clamp(t, 0.05, 0.95)) + 0.004, { paint: c.rim, mat: Mat.sheet, line: 0, shade: null, step: 0.2 }); }
}
/** Stones out of one root, leaning away from each other, the tallest in the middle. */
function druse(l: LayerBuilder, seed: number, x: number, y: number, h: number, n: number, c: Ice, o: { lean?: number; line?: number; foot?: string; fat?: number } = {}) {
  const r = rng(seed), all = Array.from({ length: n }, (_, i) => { const u = n > 1 ? (i / (n - 1)) * 2 - 1 : 0, k = 1 - Math.abs(u) ** 1.3; return { u, h: h * (0.34 + 0.66 * k) * (0.85 + 0.25 * r()), a: u * 0.62 + (o.lean ?? 0) + 0.14 * (r() - 0.5), w: h * (o.fat ?? 0.085) * (0.7 + 0.5 * k) * (0.85 + 0.3 * r()), s: -0.4 + 0.5 * r() }; });
  for (const q of all.sort((a, b) => b.h * 0.8 + Math.abs(b.u) - a.h * 0.8 - Math.abs(a.u))) prism(l, x + q.u * h * 0.24, y + 0.12 * h * Math.abs(q.u) * 0.3, q.h, q.w, q.a, c, { line: o.line, foot: o.foot, split: q.s });
}
/** Where the stones stand that will light up: x, y of the foot, height, how many, lean, seed. */
const STONES: [number, number, number, number, number, number][] = [
  [-8.3, 0.1, 5.6, 6, 0.12, 3], [-3.4, 0.0, 3.0, 5, -0.05, 5], [0.9, -0.2, 6.6, 6, -0.06, 11], [5.6, -0.3, 9.0, 7, 0.06, 23], [9.6, 0, 6.2, 5, 0.1, 9],
  [X9 - 9.0, 0.1, 6.0, 6, 0.1, 31], [X9 - 1.3, 0.1, 3.3, 6, -0.04, 8], [X9 + 4.0, -0.3, 8.2, 6, 0.1, 27], [X9 + 9.4, 0, 6.4, 5, 0.04, 14],
  [X10 - 8.9, 0.1, 5.4, 6, 0.12, 19], [X10 - 1.9, 0.0, 4.2, 5, -0.1, 42], [X10 + 5.4, -0.3, 9.3, 7, 0.02, 77], [X10 + 10.2, 0, 5.4, 5, 0.1, 51],
];
const stones = (i: number, c: Ice) => (l: LayerBuilder, x: number, y: number) => { const [, , h, n, lean, seed] = STONES[i]!; druse(l, seed, x, y, h, n, c, { lean, foot: c === DIM ? '#22305E' : '#2A62C0', fat: h > 8 ? 0.095 : 0.085 }); };
const BIG = 11;
function back(): LayerBuilder { const l = new LayerBuilder(0.8); STONES.forEach(([x, y], i) => stones(i, DIM)(l, x, level(x) + y)); return l; }
const glowing = (i: number): PuppetDef => ({ free: 0.72, parts: [{ name: 'lys', at: [0, 0], draw: (l) => { const h = STONES[i]![2]; l.glow(0, -h * 0.5, h * 0.62, h * 0.75, '#2C6FE0'); stones(i, LIT)(l, 0, 0); } }] });

type Cap = { lit: string; mid: string; dark: string; gill: string; stalk: string };
const GREEN: Cap = { lit: '#DDF58C', mid: '#7CC850', dark: '#2C7350', gill: '#C9F2A0', stalk: '#BFE0B0' }, TEAL: Cap = { lit: '#9AD9B4', mid: '#3F937C', dark: '#1E4C5A', gill: '#7FC2A4', stalk: '#7BA9A4' };
/** A mushroom as thick as an arm: domed cap with warts, a skirt of gills, a swollen stalk. */
function shroom(l: LayerBuilder, x: number, y: number, s: number, c: Cap, lean = 0, edge = false) {
  const tx = x + lean * s, ty = y - s * 0.95, w = s * 0.62, lay = (p: Pt[], paint: (a: number, b: number) => RGB) => (edge ? cut(l, p, { paint, step: 0.06 * s + 0.02, shade: null, fill: 0.15 }, 0.036) : l.sheet(p, { paint, step: 0.08 * s + 0.02, depth: 0.24, fill: 0.25 * s, line: 0.6, shade: { dx: 0.05, dy: 0.08, soft: 0.14, alpha: 0.35 } }));
  lay([[x - 0.17 * s, y + 0.06, 1], [x - 0.11 * s, y - s * 0.3], [tx - 0.1 * s, ty + 0.1 * s], [tx + 0.1 * s, ty + 0.1 * s], [x + 0.13 * s, y - s * 0.3], [x + 0.2 * s, y + 0.06, 1]], (px, py) => tint(c.stalk, c.dark, (px - x) / (0.3 * s) + 0.3 + 0.5 * (py - ty) / s));
  lay([[tx - w, ty + 0.04 * s, 1], [tx - w * 0.4, ty - 0.04 * s], [tx + w * 0.4, ty - 0.04 * s], [tx + w, ty + 0.04 * s, 1], [tx + w * 0.45, ty + 0.17 * s], [tx - w * 0.45, ty + 0.17 * s]], (px) => tint(c.gill, c.dark, 0.25 + 0.6 * Math.abs((px - tx) / w)));
  for (let i = -3; i <= 3; i++) l.strip([[tx + i * w * 0.07, ty + 0.13 * s], [tx + i * w * 0.27, ty + 0.03 * s]], () => 0.008 * s + 0.004, { paint: c.dark, mat: Mat.sheet, line: 0, shade: null, step: 0.1 });
  lay([[tx - w * 1.04, ty + 0.07 * s, 1], [tx - w * 0.93, ty - 0.24 * s], [tx - w * 0.4, ty - 0.5 * s], [tx + w * 0.25, ty - 0.52 * s], [tx + w * 0.86, ty - 0.27 * s], [tx + w * 1.04, ty + 0.07 * s, 1], [tx, ty - 0.01 * s]], (px, py) => { const k = (py - ty + 0.5 * s) / (0.55 * s) + 0.35 * (px - tx) / w; return k < 0.5 ? tint(c.lit, c.mid, k * 2) : tint(c.mid, c.dark, k * 2 - 1); });
  for (const [u, v, q] of [[-0.5, -0.27, 0.09], [-0.1, -0.4, 0.07], [0.22, -0.26, 0.1], [0.62, -0.17, 0.07], [-0.78, -0.08, 0.06]] as const) l.sheet([[tx + (u - q) * w, ty + v * s], [tx + u * w, ty + (v - q * 0.5) * s], [tx + (u + q) * w, ty + (v + 0.02) * s], [tx + u * w, ty + (v + q * 0.45) * s]], { paint: c.gill, step: 0.04, depth: 0.05, line: 0.3, shade: null });
}
const SHROOMS: [number, number, number][] = [[-6.0, 1.25, 0.1], [-5.3, 0.7, -0.15], [-1.3, 0.9, 0.12], [10.9, 1.3, -0.1], [X9 - 7.9, 1.2, 0.1], [X9 - 7.1, 0.7, 0.1], [X9 - 2.5, 0.7, -0.1], [X9 + 9.9, 1.2, -0.1], [X10 - 7.9, 0.9, 0.1], [X10 + 10, 1.2, 0.1], [12.5, 1.6, 0.1], [13.8, 0.9, -0.1], [36, 1.5, 0.1], [37.2, 0.8, -0.1]];

function floor(): LayerBuilder {
  const l = new LayerBuilder(1), r = rng(14), pts = ground.map(([x, y]): Pt => [x, y]), top = on(pts);
  l.sheet(slab(pts), { paint: (x, y) => tint(tint('#6F8AB8', '#3A4F86', (y - top(x)) / 1.4), '#1B2450', (y - top(x) - 0.9) / 2.2), shade: S, step: 0.25, fill: 1.1, line: INK, hatch: Hatch.slope, follow: top });
  slopeStrokes(l, r, (x) => top(x) + 0.3, -20, END - 4, 50, 0.9, ['#9DBBDC', '#2F4378', '#6FA8B8']);
  strata(l, { x0: -24, x1: END, pts }, top, [{ k: 1.6, amp: 0.28, f: 0.35, paint: (_x, y) => tint('#33467E', '#161C42', (y - 1.5) / 1.7) }]);
  // Stones of the blue kind lie in the ground too.
  for (let x = -15; x < END - 4; x += 4.5 + 5 * r()) for (let i = 0; i < 3; i++) prism(l, x + i * 0.34, top(x) + 1.35 - 0.1 * i, 0.5 + 0.35 * r(), 0.11, (i - 1) * 0.6 + 0.1, DIM, { line: 0.4 });
  const edge: Pt[] = []; for (let x = -26; x < END + 2; x += 0.55) { const spike = r() < 0.2 ? 0.7 + 1.9 * r() * r() : 0; edge.push([x, roof(x) + 0.15 * (r() - 0.5), spike ? 1 : undefined]); if (spike) edge.push([x + 0.17, roof(x) + spike * 0.45], [x + 0.24, roof(x) + spike, 1], [x + 0.33, roof(x) + spike * 0.4], [x + 0.5, roof(x) + 0.05, 1]); }
  l.sheet([...edge, [END + 2, -27, 1], [-26, -27, 1]], { paint: (x, y) => tint(tint('#4D66A0', '#2A3A72', (roof(x) + 0.9 - y) / 1.6), '#141A3E', (roof(x) - y) / 2), shade: { dx: 0.05, dy: 0.3, soft: 0.7, alpha: 0.5 }, step: 0.24, fill: 0.9, depth: 0.55, line: 0.9, hatch: Hatch.fall });
  const in2: Pt[] = []; for (let x = -26; x < END + 2; x += 1) in2.push([x, roof(x) - 1.1 + 0.3 * Math.sin(x * 0.7)]); l.sheet([...in2, [END + 2, -27, 1], [-26, -27, 1]], { paint: (_x, y) => tint('#222E62', '#10142F', (-10.2 - y) / 2), shade: { dx: 0.03, dy: 0.14, soft: 0.4, alpha: 0.4 }, step: 0.4, fill: 1.3, depth: 0.55, line: 0.5 });
  return l;
}
/** Hall behind hall: rock that has run like wax, and the points of stones against the next one's shine. */
function depth(o: { par: number; seed: number; floor: number; roof: number; hi: string; mid: string; lo: string; ice: Ice; gap: [number, number]; h: [number, number]; col: [number, number] }): LayerBuilder {
  const p = o.par, l = new LayerBuilder(0.15 + 0.45 * p), r = rng(o.seed), a = X8 * p - 13, b = X10 * p + 13, low = (x: number) => o.floor + 0.3 * Math.sin(x * 0.55 + o.seed) + 0.1 * Math.sin(x * 1.7), up = (x: number) => o.roof + 0.5 * Math.sin(x * 0.45 + o.seed);
  for (let x = a + 2 * r(); x < b; x += lerp(o.col[0], o.col[1], r())) {
    const t = up(x) - 0.5, f = low(x) + 0.4, w = (0.35 + 0.4 * r()) * (0.5 + p), L: Pt[] = [], R: Pt[] = [], n = 8, wide = (v: number, q: number) => w * (0.5 + 1.7 * Math.exp(-v * 5) + 1.6 * Math.exp(-(1 - v) * 5) + 0.16 * Math.sin(v * 21 + q)); for (let i = 0; i <= n; i++) { const v = i / n; L.push([x - wide(v, 0), t + (f - t) * v, i % n ? undefined : 1]); R.push([x + wide(v, 2), t + (f - t) * v, i % n ? undefined : 1]); }
    l.sheet([...L, ...R.reverse()], { paint: (px, py) => tint(tint(o.hi, o.mid, 0.5 + (px - x) / w * 0.6), o.lo, 0.6 * smooth(-4, t, py)), shade: p > 0.5 ? { dx: 0.12, dy: 0.02, soft: 0.5, alpha: 0.3 } : null, step: 0.3, depth: 0.55, fill: 0.6, hatch: Hatch.fall });
  }
  for (let x = a; x < b; x += lerp(o.gap[0], o.gap[1], r())) druse(l, Math.floor(r() * 999), x, low(x) + 0.2, lerp(o.h[0], o.h[1], r()), 4 + Math.floor(3 * r()), o.ice, { lean: 0.3 * (r() - 0.5), line: 0.3, foot: o.mid, fat: 0.1 });
  const rim: Pt[] = [], flo: Pt[] = []; for (let x = a - 1; x <= b + 1; x += 0.6) { const q = r() < 0.18 ? 0.4 + 1.3 * r() * r() : 0; rim.push([x, up(x) + 0.1 * (r() - 0.5), q ? 1 : undefined]); if (q) rim.push([x + 0.14, up(x) + q, 1], [x + 0.3, up(x) + 0.05, 1]); flo.push([x, low(x)]); }
  l.sheet([...rim, [b + 2, -27, 1], [a - 2, -27, 1]], { paint: (x, y) => tint(o.mid, o.lo, (up(x) + 0.4 - y) / 2), shade: { dx: 0.03, dy: 0.16, soft: 0.4, alpha: 0.3 }, step: 0.3, fill: 1.2, depth: 0.55, hatch: Hatch.fall });
  l.sheet(slab(flo, 9), { paint: (x, y) => tint(o.hi, o.lo, (y - low(x)) / (0.9 + 2 * p)), shade: S, step: 0.35, fill: 1.1, depth: 0.55, hatch: Hatch.slope, follow: low });
  return l;
}
const GREYS: Greys = [['#8FA9CF', '#3E5288'], ['#7690BE', '#33457A']];
function things(): LayerBuilder {
  const l = new LayerBuilder(0.9), r = rng(3);
  for (const [x, s, k] of SHROOMS) { l.glow(x + k * s, level(x) - s, 1.5 * s, 1.1 * s, '#3F8A2E'); shroom(l, x, level(x) + 0.06, s, GREEN, k); }
  for (const [x, w, h] of [[-9.6, 0.7, 0.5], [-2.2, 0.34, 0.24], [10.4, 0.6, 0.44], [15.6, 0.6, 0.45], [X9 - 9.8, 0.5, 0.36], [X9 + 8.6, 0.6, 0.45], [X10 - 9.4, 0.6, 0.44], [X10 + 9.6, 0.6, 0.45], [60, 0.7, 0.5]] as const) rock(l, r, x, level(x) + 0.14, w, h, GREYS, { cast: true });
  for (const x of [-7.3, 11.4, 17, X9 - 5.9, 35.5, X10 - 6.4, 60]) for (let i = 0; i < 3; i++) prism(l, x + (i - 1) * 0.16, level(x) + 0.08, 0.4 + 0.5 * r(), 0.09, (i - 1) * 0.5, DIM, { line: 0.5 });
  for (let i = 0; i < 90; i++) { const x = -14 + 82 * r(), s = 0.035 + 0.08 * r() * r(), y = level(x) + 0.05 + 0.22 * r(); l.sheet([[x - s, y], [x, y - s * 0.8], [x + s, y], [x, y + s * 0.6]], { paint: r() < 0.5 ? '#9DBBDC' : '#2E4178', step: 0.05, depth: 0.05, line: 0.3, shade: null }); }
  return l;
}
const scene = (): Scene => ({
  sky: { top: hex('#1B2358'), mid: hex('#3D6AA8'), low: hex('#A6E3D0'), band: hex('#3A5E9A'), sun: hex('#D6FFE0'), horizon: 0.74, sunAt: [0.08, 0.14, 0.34, 0.16], cloud: [0.4, 0.5, 0.3, 0.2] },
  far: [
    { paper: depth({ par: 0.15, seed: 4, floor: -1.9, roof: -7.8, hi: '#9FD6D4', mid: '#7DB3CC', lo: '#5A86B6', ice: { lit: '#D2F4EE', mid: '#9CD0E0', dark: '#78AACC', rim: '#E6FFF6' }, gap: [1.6, 3.2], h: [1.4, 3.0], col: [3, 6] }), par: 0.15, thick: 0.03, haze: 0.14, soft: 1.8 },
    { paper: depth({ par: 0.34, seed: 9, floor: -1.2, roof: -8.3, hi: '#6FA6C4', mid: '#4C78AE', lo: '#35528E', ice: { lit: '#A9DCEC', mid: '#6AA2D2', dark: '#456FB0', rim: '#C8EFF4' }, gap: [3, 5.6], h: [1.8, 4.2], col: [5, 9] }), par: 0.34, thick: 0.04, haze: 0.07, soft: 1.3 },
    { paper: depth({ par: 0.62, seed: 21, floor: -0.6, roof: -8.9, hi: '#5578B0', mid: '#34508E', lo: '#1F2E66', ice: { lit: '#86B6DC', mid: '#4A7ABC', dark: '#2D4C8E', rim: '#A8D2EC' }, gap: [6, 10], h: [1.6, 3.4], col: [9, 15] }), par: 0.62, thick: 0.06, haze: 0.02, soft: 1 },
    { paper: back(), par: 1, thick: 0.05, tone: [0.3, 0.84] },
  ],
  ground: { paper: floor(), par: 1, thick: 0.09, push: true },
  near: [{ paper: things(), par: 1, thick: 0.07, push: true }],
  front: [bank({ x0: -16, x1: X10 * 1.35 + 16, seed: rng(5), sill: -9.5, earth: ['#26346C', '#0F1434'], stone: ['#4D69A6', '#1A2452'], plant: (l, x, y, s) => { const q = rng(Math.round(x * 10)); if (q() < 0.45) shroom(l, x, y, 1.1 * s, TEAL, 0.1); else for (let i = 0; i < 3; i++) prism(l, x + (i - 1) * 0.3, y, (0.8 + 0.6 * q()) * s, 0.17, (i - 1) * 0.45, { lit: '#5E86BE', mid: '#34528E', dark: '#1C2C60', rim: '#7FA6D2' }); } })],
  air: hex('#8FD0CC'), shade: hex('#0C1030'), sun: [1, -0.8, 0.45], cast: [-1, 0.22, 0.34],
  light: { x: -0.5, y: -0.86, color: [0.92, 1.0, 1.06] }, grade: { warm: [1.02, 1.0, 0.98], cool: [0.93, 0.98, 1.08], sun: [0.4, 0.5] },
  night: { dark: [0.42, 0.47, 0.64], dusk: [0.80, 0.81, 0.84], deep: 0.9, calm: 0.9, sky: 1.35, hue: 0.12 }, wind: 0.1,
});

const CLAW = /^[abc][0-3]B_?$/;
/** The hand that is the cage lies in front of the rabbits, the rest of the beast behind them. It is as light as the near one. */
const claw: PuppetDef = { ...MULD, parts: MULD.parts.map((p) => ({ ...p, draw: CLAW.test(p.name) ? MULD.parts.find((q) => q.name === p.name.replace('B', 'F'))!.draw : undefined })) };
/** One ring of sound. Radius 1; grown by size. */
const ring: PuppetDef = { free: 0.9, parts: [{ name: 'r', at: [0, 0], draw: (l) => { for (const [q, w] of [[1, 0.02], [0.86, 0.01], [0.94, 0.006]] as const) l.strip(Array.from({ length: 41 }, (_, i): Pt => [Math.cos(i / 40 * 6.2832) * q, Math.sin(i / 40 * 6.2832) * q]), () => w, { paint: '#BDF2FF', mat: Mat.sheet, line: 0, shade: null, step: 0.12 }); } }] };
const drop: PuppetDef = { free: 0.9, parts: [{ name: 'd', at: [0, 0], draw: (l) => cut(l, [[0, -0.3, 1], [0.1, -0.02], [0.07, 0.12], [-0.07, 0.12], [-0.1, -0.02]], { paint: (_x, y) => tint('#FFFFFF', '#7FD0FF', 0.5 + y * 2), step: 0.04, shade: null }, 0.014) }] };
const fat: PuppetDef = { free: 0.4, parts: [{ name: 's', at: [0, 0], draw: (l) => shroom(l, 0, 0.06, 1.0, GREEN, 0.05, true) }] };
/** The dark between its fingers, and the shadow that falls from it. */
const gloom: PuppetDef = { free: 0, parts: [0, 1, 2].map((i) => ({ name: `g${i}`, at: [0, 0] as [number, number], draw: (l: LayerBuilder) => l.sheet([[-3, 0.4], [-2.5, -1.4], [-1.2, -2.5], [0.4, -2.7], [2, -2.1], [3, -0.8], [3.1, 0.5], [0, 0.9]], { paint: '#0B0F2C', mat: Mat.mist, shade: null, step: 0.4, depth: 1.6, fill: 0.8, line: 0 }) })) };
const grit: PuppetDef = { free: 0.4, parts: Array.from({ length: 12 }, (_, i) => ({ name: `s${i}`, at: [0, 0] as [number, number], draw: (l: LayerBuilder) => { const s = 0.06 + 0.035 * ((i * 5) % 4), c: Pt[] = [[-s, 0], [-s * 0.5, -s], [s * 0.6, -s * 0.9], [s, 0], [0, s * 0.5]]; l.sheet(c, { paint: tintY('#B6D2EC', '#3E5288', -s, s), step: 0.05, depth: 0.1, line: 0.3, shade: null }); ink(l, c, 0.018, { step: 0.05 }); } })) };
const tintY = (a: string, b: string, y0: number, y1: number) => (_x: number, y: number) => tint(a, b, (y - y0) / (y1 - y0));

/** How Muld sits: both hands down around what it has taken. In its own measure the cage is at x 5.. */
/** Where they stop, all five, behind Sif. And the seconds it takes each. */
const REST = [-13.0, -11.8, -10.5, -9.3, -8.1] as const, RUN = 2.9;
const CAGE = 5.7, B0 = haand(CAGE - 0.1, { y: -6.25, r: 1.57, tip: [3.3, 1.75, 0.2, -1.35, -2.95], bue: -1 }), F0 = haand(-0.6, { y: -2.5, r: 0.66, bue: -1 });
const SIT = muld({ ned: -0.5, hals: -0.2, hoved: 0.45, oereF: -2.75, oereB: -2.45, aaben: 0.6, F: F0, B: B0 }), HARK = muld({ ...SIT, hoved: 0.35, oereF: -2.1, oereB: -1.6, aaben: 1 });
const SLACK = muld({ ...SIT, hoved: 0.55, oereF: -3.05, oereB: -2.9, aaben: 0.5 }), WINCE = muld({ ...SIT, x: -0.4, ned: 0.3, hals: 0.2, hoved: 0.8, oereF: -3.35, oereB: -3.3, aaben: 0.24 });
const LOOM = muld({ ...SIT, x: 1.4, ned: -0.7, laen: 0.14, hals: -0.12, hoved: 0.4, oereF: -2.0, oereB: -1.25, aaben: 1 });
const COVER = muld({ ...SIT, x: -0.8, ned: 0.8, laen: 0.1, hals: 0.35, hoved: 0.8, oereF: -3.45, oereB: -3.3, aaben: 0.62, F: haand(2.5, { y: -2.9, r: -1.15, greb: 1, krum: [0.45, 0.75, 0.8], spred: 0.16, bue: -1 }), B: haand(3.7, { y: -3.5, r: -1.0, greb: 1, krum: [0.4, 0.7, 0.8], spred: 0.18, bue: -1 }) });
const AT8 = X8 + 8.6, AT9 = X9 + 8.2, AT10 = X10 + 8.8, PLACE = [-2.05, -0.5, 1.05, 2.6, 4.1] as const;
/** The fingers let go of the floor before the hands are turned and torn up: turned while they stand, they fold over from one picture to the next. */
const LET = muld({ ...LOOM, x: 1.5, laen: 0.2, F: haand(-0.4, { y: -3.8, r: 0.66, greb: 1, krum: [-1.5, 2.1, 0.2], spred: 0.1 }), B: haand(CAGE - 0.3, { y: -6.6, r: 1.57, greb: 1, krum: [-0.7, 0.9, 0] }) });
type Kanin = Omit<Parameters<typeof moveKanin>[1], 'now'>;
/** From one way a rabbit can be to another, k 0..1: moveKanin only knows the whole ones, and nothing alive changes from one picture to the next. */
function mellem(p: Puppet, now: number, a: Kanin, b: Kanin, k: number) {
  moveKanin(p, { ...a, now }); if (k <= 0) return; const was = Object.values(p.j).map((q) => ({ ...q })); moveKanin(p, { ...b, now });
  Object.values(p.j).forEach((q, i) => { for (const f of ['r', 'x', 'y', 'sx', 'sy'] as const) q[f] = lerp(was[i]![f], q[f], k); });
}
/** Where a leap of LEAP tern is when there are d tern left to run: most of it in the air, and down with all four at 0. */
const LEAP = 4, leap = (d: number) => { const u = 1 - (((d / LEAP) % 1) + 1) % 1; return u < 0.75 ? (Math.PI * u) / 0.75 : Math.PI * (1 + (u - 0.75) / 0.25); };
/** Muld at X with its cage, and the five in it. Everything about them that pages share. lyt, frygt: how much each of them listens or shakes, 0..1. u: seconds since it ran. */
function hold(s: Show, X: number, m: Muld, o: { lyt?: (i: number) => number; frygt?: number; seen?: boolean; veil?: number; u?: (i: number) => number }) {
  const a = s.p('muld'), b = s.p('arm'), v = s.p('moerke'), c = X - CAGE;
  for (const q of [a, b]) { q.x = X; q.y = 0.1; q.flip = -1; q.plane = 'bag'; q.shown = true; moveMuld(q, s.now, m); }
  for (let i = 0; i < 5; i++) {
    const k = s.p(`kanin${i + 1}`), x0 = c + PLACE[i]!, y0 = level(x0) + 0.04 - 0.16 * (i % 2), away = i === 4, u = o.u?.(i) ?? -1; k.shown = o.seen ?? true; k.alpha = 1 - (o.veil ?? 0) ** 2; k.size = 0.82;
    if (u <= 0) { k.plane = 'bag'; k.order = 2 - (i % 2) * 0.1; k.shadow = 0; k.flip = away ? 1 : -1; k.x = x0; k.y = y0; const now = s.now, lyt = o.lyt?.(i) ?? 0, f = o.frygt ?? 0; if (f > 0) mellem(k, now, { pose: lyt > 0.5 ? 'lyt' : 'sid', graa: 0.88 }, { pose: 'ryst', graa: 0.88 }, f); else mellem(k, now, { pose: 'sid', graa: 0.88 }, { pose: 'lyt', graa: 0.88 }, lyt); continue; }
    // It gathers speed, runs, and slows down where it will sit; whoever looked the wrong way turns round as it sets off.
    const to = X10 + REST[i]!, far = x0 - to, way = far * stroll(clamp(u / RUN, 0, 1), 0.15), d = far - way, on = smooth(0, 0.25, u), sat = smooth(RUN - 0.1, RUN + 0.15, u), round = i % 2 === 0 ? smooth(RUN + 0.25, RUN + 0.5, u) : 0;
    k.plane = 'plan'; k.order = 2 + i * 0.1; k.shadow = 0.5 * on; k.x = x0 - way; k.y = lerp(y0, level(k.x), on); const face = away && u < 0.25 ? 2 * smooth(0, 0.25, u) - 1 : 1 - 2 * round; k.flip = face < 0 ? 1 : -1; k.sx = Math.max(0.12, Math.abs(face));
    const graa = 0.88 - 0.88 * smooth(LAMP + 2.4, LAMP + 0.2, k.x), run: Kanin = { pose: 'hop', fase: leap(d), graa }; if (sat > 0) mellem(k, s.now, run, { pose: i === 4 ? 'lyt' : 'sid', graa }, sat); else mellem(k, s.now, { pose: 'ryst', graa }, run, on);
  }
  v.x = c + 0.9; v.y = 0; v.sx = 1.5; v.plane = 'bag'; v.alpha = o.veil ?? 0; v.shown = v.alpha > 0.01;
}
const came = (s: Show, from: number, to: number) => (s.t >= 0 ? 1 : clamp((s.sif.x - from) / (to - from), 0, 1));
/** Light stone i by k, and let it ring at time `at`. */
function shine(s: Show, i: number, k: number) { const q = s.p(`sten${i}`), [x, y] = STONES[i]!; q.x = x; q.y = level(x) + y; q.plane = 'bag'; q.alpha = clamp(k, 0, 1); q.shown = k > 0.01; }
function sound(s: Show, n: number, x: number, y: number, at: number, far: number, len = 1.3) { const q = s.p(`ring${n}`), u = (s.t - at) / len; q.shown = u > 0 && u < 1; q.x = x; q.y = y; q.size = 0.2 + far * (1 - (1 - clamp(u, 0, 1)) ** 2); q.alpha = 0.95 * (1 - clamp(u, 0, 1)) ** 1.2; }
/** On socks, the boots on her chest and clear of the bag. And her mouth turned down, until the moment it works. */
const socks = (s: Show, hals: number, glad = false) => { s.sko = [1, 1]; s.hals = hals; s.after.push(() => { const m = s.sif.joint('mund'), a = s.sif.joint('hals1'), b = s.sif.joint('hals2'); if (!glad) { m.sy = -0.7; m.y = -0.01; } a.x = 0.1; a.y = -0.22; b.x = 0.16; b.y = -0.16; }); };
/** One foot in the air, u 1, or down, u 0; a: how far it is hers to say. */
const foden = (s: Show, u: number, a: number) => s.after.push(() => { const l = s.sif.joint('laarF'), b = s.sif.joint('benF'); l.r = lerp(l.r, -0.5 - 0.45 * u, 0.9 * a); b.r = lerp(b.r, 0.3 + 0.65 * u, 0.9 * a); });
const E8 = X8 - 4.4, S9 = X9 - 5.0, S10 = X10 - 4.7, FAT = X9 - 3.95, LAMP = X10 - 3.5;

const set: SetDef = {
  id: '2c', ground, scene,
  cast: { muld: { def: { ...MULD, parts: MULD.parts.map((p) => (CLAW.test(p.name) ? { ...p, draw: undefined } : p)) }, plane: 'bag', order: 0 }, arm: { def: claw, plane: 'bag', order: 5 }, moerke: { def: gloom, plane: 'bag', order: 4 }, skygge: { def: gloom, order: 3 },
    ...Object.fromEntries([1, 2, 3, 4, 5].map((i) => [`kanin${i}`, { def: KANIN, plane: 'bag' as const, order: 2 }])), ...Object.fromEntries(STONES.map((_, i) => [`sten${i}`, { def: glowing(i), plane: 'bag' as const, order: -9 }])),
    ...Object.fromEntries([0, 1, 2, 3, 4].map((i) => [`ring${i}`, { def: ring, order: 8 }])), draabe: { def: drop, order: 4 }, svamp: { def: fat, order: 0 }, grus: { def: grit, order: 4 }, stoevle: { def: STOEVLE, order: 4 }, lygte: { def: LYGTE, order: 0 } },
  weather: [{ kind: 'stoev', rate: 0.14, wind: 0.04, colors: ['#B7F0C8', '#A9DCF4'] }],
  sound: [{ bed: 'hule' }], step: 'sok', music: 'muld', // step 'sok': socks on stone, hardly anything
  stations: [
    { side: 8, x: X8, sif: { x: X8 - 6.0 }, sifEnd: { x: E8, pose: 'snig' }, nat: { x: X8 - 8.0 }, natEnd: { x: X8 - 6.6, pose: 'snig' }, dur: 7.4, play: (s) => {
      socks(s, 2); const on = (i: number) => 0.35 + i * 0.55, see = s.k(3.0, 3.8), ear = s.k(4.3, 4.6), rum = s.puls(5.5, 5.8, 6.8, 7.3);
      for (let i = 0; i < 5; i++) { const k = s.k(on(i), on(i) + 0.35, 'ud'); shine(s, i, k * (0.86 + 0.06 * Math.sin(s.now * 1.3 + i * 2)) + 0.14 * s.puls(on(i), on(i) + 0.1, on(i) + 0.15, on(i) + 0.6)); s.lyd(on(i), 'pling', 0.5 + 0.08 * i); }
      for (const [x, i, r] of [[-8.3, 0, 5], [-3.4, 1, 4], [0.9, 2, 6], [5.6, 3, 8]] as const) s.lamp(x, -2.6, r, 0.62 * s.k(on(i), on(i) + 0.4), [0.3, 0.66, 1]);
      s.lamp(AT8 - CAGE, -1.0, 4.0, 0.95 * s.k(2.8, 3.8), [0.8, 1, 0.8]);
      hold(s, AT8, mixMuld(SIT, { ...SIT, rumle: rum, ned: 0.1 + 0.05 * rum * Math.sin(s.now * 14) }, rum), { seen: s.t > 2.9, veil: 1 - see, lyt: (i) => (i ? 0 : ear) });
      const g = s.p('grus'); g.x = g.y = 0; for (let i = 0; i < 12; i++) { const j = g.joint(`s${i}`), x = X8 - 6.3 + i * 1.07 + 0.55 * Math.sin(i * 2.7); j.x = x; j.y = level(x) + 0.14 + 0.1 * Math.sin(i * 5) - 0.55 * rum * Math.abs(Math.sin(s.now * (5.5 + 0.8 * (i % 4)) + i * 1.9)); j.r = rum * Math.sin(s.now * 9 + i); }
      if (s.t > 5.6) s.pose('bange'); s.lyd(5.5, 'knurre', 1); s.ryst(5.5, 0.09, 1.6); s.lantern = { k: 1, r: 1.15 };
    } },
    { side: 9, x: X9, zoom: 1.04, y: 0.0, sif: { x: S9 }, nat: { x: X9 - 6.8, pose: 'snig' }, dur: 6.8, play: (s) => {
      socks(s, 2); const q = came(s, E8, S9), hit = 1.25, step = s.k(3.0, 3.4, 'slag'), sq = s.k(3.24, 3.46), pop = 3.37, wake = s.k(3.85, 4.15), loom = s.k(4.25, 5.5), hurt = s.puls(hit, hit + 0.3, 2.2, 2.9), ping = s.t > hit ? Math.exp(-(s.t - hit) * 0.9) * Math.min(1, (s.t - hit) * 8) : 0;
      for (let i = 5; i < 9; i++) shine(s, i, i === 6 ? 0.45 * s.k(0, 0.5) + 0.55 * ping : 0.5 * s.k(0.2, 0.8) + 0.4 * ping);
      const d = s.p('draabe'), top: [number, number] = [X9 - 1.35, level(X9) - 3.0], f = s.k(0.3, hit, 'lige'); d.x = top[0]; d.y = lerp(roof(X9) + 0.8, top[1], f * (0.4 + 0.6 * f)); d.shown = s.t > 0.05 && s.t < hit; s.lyd(hit, 'pling', 1); s.burst({ kind: 'regn', at: hit, x: top[0], y: top[1], n: 8, force: 3.4, life: 0.5, size: 0.12, colors: ['#D8F6FF'] });
      sound(s, 0, top[0], top[1], hit, 9, 1.9); sound(s, 1, top[0], top[1], hit + 0.22, 6.5, 1.7);
      const sh = s.p('svamp'); sh.x = FAT; sh.y = level(FAT) + 0.02; sh.sy = 1 - 0.68 * sq + 0.1 * s.puls(3.47, 3.62, 3.65, 3.9); sh.sx = 1 + 0.4 * sq;
      // Her foot hangs over it, once she has come there, and then it does not.
      foden(s, 1 - step, smooth(0.93, 1, q));
      s.lyd(pop, 'svup', 1); s.ryst(3.95, 0.1, 0.3); for (let i = 0; i < 3; i++) s.burst({ kind: i ? 'sne' : 'stoev', at: pop + 0.04 * i, x: FAT + 0.1, y: -0.55, n: i ? 70 : 44, force: 6.5 - i, up: 0.8, life: 3.4, size: i ? 0.07 : 0.36, seed: 3 + i, colors: i ? ['#D6FF8A', '#8CF06A'] : ['#9FE07A', '#5FB85A'] });
      s.lamp(FAT, -1.8, 4.5, 0.75 * s.puls(pop, pop + 0.15, 4.7, 6.5) + 0.25 * s.k(0, 1), [0.55, 1, 0.4]); s.lamp(X9 - 1.3, -2, 5 + 2.5 * ping, 0.35 * s.k(0, 0.6) + 0.5 * ping, [0.35, 0.72, 1]); s.lamp(X9 + 4, -4.4, 7, 0.5 * s.k(0.2, 1) * (1 - 0.3 * loom), [0.35, 0.66, 1]); s.lamp(AT9 - CAGE, -1.0, 3.8, 0.75 * s.k(0.2, 1), [0.8, 1, 0.8]);
      let m = s.t < 0 ? mixMuld(SIT, SLACK, q) : mixMuld(SLACK, WINCE, hurt); if (hurt > 0) m = { ...m, rumle: 0, oereF: m.oereF + 0.09 * hurt * Math.sin(s.now * 15), oereB: m.oereB + 0.09 * hurt * Math.sin(s.now * 13.6) }; if (wake > 0) m = mixMuld(mixMuld(m, HARK, wake), LOOM, loom);
      hold(s, lerp(AT8, AT9, q), m, { lyt: (i) => (i ? 0 : 1), frygt: Math.max(s.puls(hit + 0.1, hit + 0.35, 2.3, 2.7), s.k(pop + 0.05, pop + 0.3)) });
      const w = s.p('skygge'); w.x = S9 + 1.2; w.y = -0.2; w.sx = 1.5; w.sy = 2.3; w.alpha = 0.11 * loom; w.shown = w.alpha > 0.01;
      if (s.t > pop) s.pose('bange'); if (s.t > pop + 0.1) s.kat('hvaes'); s.lantern = { k: 1, r: lerp(1.15, 1.1, q) };
    } },
    { side: 10, x: X10, sif: { x: S10 }, nat: { x: X10 - 7.0, pose: 'hvaes' }, dur: 8.2, fra: { x: LAMP, y: -0.5 }, play: (s) => {
      const q = came(s, S9, S10), go = 0.95, hit = 2.25, held = s.t < go, fl = s.k(go, hit, 'lige'), cov = s.k(hit + 0.35, hit + 1.4), b = s.p('stoevle'), big = STONES[BIG]!, goal: [number, number] = [big[0] - 0.2, -8.1], bell = s.t > hit ? Math.exp(-(s.t - hit) * 0.35) : 0;
      // The last steps of the walk she puts the lantern down in front of her (ned), and takes a boot from her neck (tag).
      const ned = smooth(0.91, 0.99, q), tag = smooth(0.982, 1, q), l = s.p('lygte');
      socks(s, tag > 0 ? 1 : 2, s.t > 3); if (q < 0.05) foden(s, 0, 1 - smooth(0, 0.05, q));
      l.shown = ned > 0 || s.t >= 0; l.x = LAMP; l.y = level(LAMP) - 0.9;
      if (ned > 0) { s.lantern = { k: 0, r: 0 }; const at = l; s.after.push(() => { if (ned < 1) { const b = Math.sin(Math.PI * ned ** 0.75), j = (n: string) => s.sif.joint(n), set = smooth(0.62, 1, ned); j('krop').r += 0.95 * b; j('hoved').r -= 0.3 * b; j('arm').r = lerp(j('arm').r, -0.25 - j('krop').r, b); j('under').r = lerp(j('under').r, -0.12, b); s.sif.solve(); const h = s.sif.point('haand', 0.02, 0.14); at.x = lerp(h.x, LAMP, set); at.y = lerp(h.y, at.y, set); } /* her hand carries it nearly all the way down */ }); s.lamp(lerp(s.sif.x + 0.6, LAMP, ned), lerp(-1.3, -0.45, ned), lerp(8.25, 6.5, ned), lerp(1, 1.5, ned), [1, lerp(GLOW[1], 0.66, ned), lerp(GLOW[2], 0.3, ned)]); } else s.lantern = { k: 1, r: 1.1 };
      const order = [BIG, 12, 10, 9]; order.forEach((i, n) => shine(s, i, 0.3 * s.k(0.1, 0.8) + s.k(hit + n * 0.22, hit + n * 0.22 + 0.2, 'ud') * (0.5 + 0.2 * Math.sin(s.now * 7 + n * 2) * bell)));
      // The boot: back, over her shoulder, and up over the beast.
      if (ned > 0) s.after.push(() => {
        const p = s.sif, j = (n: string) => p.joint(n), base = [j('arm').r, j('under').r, j('krop').r] as const;
        const arm = (at: number) => { const k = (a: number, b: number) => smooth(a, b, at), w = k(0.35, 0.75), t = clamp((at - 0.78) / 0.24, 0, 1), r = k(1.5, 2.4), A = lerp(lerp(lerp(0.85, 1.45, w), -2.3, t), -0.9, r), U = lerp(lerp(lerp(-0.5, -1.2, w), -0.05, t), -0.9, r); j('arm').r = lerp(base[0], A, tag); j('under').r = lerp(base[1], U, tag); j('krop').r = base[2] + lerp(lerp(-0.05, -0.16, w), 0.2, t) * (1 - r) * tag; p.solve(); return p.point('haand', 0, 0.16); };
        // It leaves her hand where the hand is.
        if (!held) { const h = arm(go), past = Math.max(0, s.t - hit); b.x = lerp(h.x, goal[0], fl) + 0.6 * past; b.y = lerp(h.y + 0.62, goal[1], fl) - 7.9 * fl * (1 - fl) + (past > 0 ? -2 * past + 7 * past * past : 0); b.r = -0.35 + 11.35 * fl + 6 * past; }
        const h = arm(Math.max(0, s.t)); if (held) { const n = p.point('hals2', 0, 1); b.x = lerp(n.x, h.x, tag); b.y = lerp(n.y, h.y + 0.62, tag); b.r = 0.15 * tag - 0.5 * s.k(0.35, 0.75); }
      });
      b.plane = s.t > hit ? 'bag' : 'plan'; b.order = s.t > hit ? -5 : 4; b.shown = tag > 0 && s.t < hit + 1.6;
      s.lyd(go - 0.1, 'svip', 0.8); s.lyd(hit, 'klang', 1); s.lyd(hit + 0.25, 'glas', 0.8); s.lyd(hit + 0.5, 'pling', 0.8); s.lyd(hit + 0.5, 'brum', 0.9); s.ryst(hit, 0.16, 1.3); s.burst({ kind: 'gnist', at: hit, x: goal[0], y: goal[1], n: 40, force: 6, up: 0.2, life: 1.1, size: 0.16, colors: ['#E4FBFF', '#7FD4FF'] });
      sound(s, 0, goal[0], goal[1], hit, 15, 2.0); sound(s, 1, goal[0], goal[1], hit + 0.2, 12, 2.0); sound(s, 2, X10 - 1.9, -3, hit + 0.55, 8, 1.7); sound(s, 3, X10 + 10.2, -3.6, hit + 0.4, 8, 1.7); sound(s, 4, X10 - 8.9, -3.6, hit + 0.8, 8, 1.7);
      s.lamp(goal[0] - 0.6, -7, 12, 0.3 * s.k(0.1, 0.8) + 0.75 * bell * s.k(hit, hit + 0.15), [0.38, 0.74, 1]); s.lamp(X10 - 1.9, -2, 6, 0.55 * s.k(hit + 0.5, hit + 0.8), [0.38, 0.74, 1]); s.lamp(AT10 - CAGE, -1.2, 4, 0.6 * s.k(0.1, 0.8), [0.8, 1, 0.8]);
      const START = 3.3, run = (i: number) => START + [0, 0.22, 0.45, 0.7, 0.95][i]!;
      const m0 = mixMuld(LOOM, { ...LOOM, x: 1.5, laen: 0.2 }, q), slip = s.k(hit + 0.1, hit + 0.8), m = slip > 0 ? mixMuld(mixMuld(m0, LET, slip), { ...COVER, x: COVER.x + 0.05 * bell * Math.sin(s.now * 14) }, cov) : m0;
      hold(s, lerp(AT9, AT10, q), m, { frygt: 1, u: (i) => s.t - run(i) });
      for (let i = 0; i < 5; i++) { s.lyd(run(i), 'hop', 0.5); }
      if (cov > 0.4) s.p('arm').order = -1; // its far hand is behind its head now
      const w = s.p('skygge'); w.x = lerp(S9 + 1.2, S10 + 1.4, q); w.y = -0.2; w.sx = 1.5; w.sy = 2.3; w.alpha = lerp(0.11, 0.18, q) * (1 - cov); w.shown = w.alpha > 0.01;
      if (s.t > 2.8) s.pose('op'); else s.pose('staa'); if (s.t > 3) s.kat('staa');
    } },
  ],
};
export default set;
