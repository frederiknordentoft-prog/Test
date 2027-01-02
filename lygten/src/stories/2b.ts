// Story 2, under the ground: tunnels of clay and umber, rosy far in, and something that walks when Sif walks.
import { clamp, lerp, smooth, stroll } from '../core/math';
import { hex, type RGB } from '../core/palette';
import { rng, type Rng } from '../core/rng';
import { haand, mixMuld, moveMuld, MULD, muld, type Haand, type Muld } from '../cast/muld';
import { STOEVLE } from '../cast/sif';
import { Hatch, INK, LayerBuilder, Mat, mix3, wash, type Shade } from '../paper/builder';
import { caps } from '../paper/forest';
import { bank } from '../paper/foreground';
import type { Pt } from '../paper/geom';
import type { Profile } from '../paper/ground';
import { shaft } from '../paper/heaven';
import { ammonite, fishbone, on, pocket, slab, slopeStrokes, strata } from '../paper/land';
import { rock, type Greys } from '../paper/rock';
import type { Scene } from '../paper/scene';
import { cut, type PuppetDef } from '../stage/puppet';
import type { SetDef, Show } from '../stage/set';

const X3 = 0, X4 = 24, X5 = 48, X6 = 72, X7 = 96, END = 122;
const S: Shade = { dx: 0.08, dy: -0.08, soft: 0.6, alpha: 0.34 }, UNDER: Shade = { dx: 0.05, dy: 0.3, soft: 0.7, alpha: 0.5 };
const tint = (a: string | RGB, b: string | RGB, k: number): RGB => mix3(typeof a === 'string' ? hex(a) : a, typeof b === 'string' ? hex(b) : b, clamp(k, 0, 1));
const level = (x: number) => 0.13 * Math.sin(x * 0.42 + 1) + 0.07 * Math.sin(x * 1.07);
const ground: Profile = []; for (let x = -24; x <= END; x += 1.2) ground.push([x, level(x)]);
/** The shaft she comes down through, and the height of the roof. */
const SHAFT: [number, number] = [-9.3, -4.9];
const roof = (x: number) => -7.5 + 1.0 * Math.exp(-(((x - X4) / 9) ** 2)) - 0.9 * smooth(38, 52, x) - 0.5 * smooth(84, 92, x) + 0.34 * Math.sin(x * 0.47 + 2) + 0.17 * Math.sin(x * 1.3) + 0.08 * Math.sin(x * 3.1 + 1);
const STONE: Greys = [['#D2AE9C', '#7E5A58'], ['#B99484', '#6A4A4C']];

/** Root hair from the roof: each thins out and forks. */
function hang(l: LayerBuilder, r: Rng, x: number, y: number, len: number, w: number, paint: string, fork = 2) {
  const d = (r() - 0.5) * 0.5 * len, a: Pt = [x + d * 0.5 + (r() - 0.5) * 0.2, y + len * 0.5], e: Pt = [x + d, y + len];
  l.strip([[x, y - 0.25], [x + d * 0.1, y + len * 0.22], a, e], (t) => w * (1 - 0.9 * t) * (1 + 0.15 * Math.sin(t * 23 + x)) + 0.006, { paint, mat: Mat.sheet, line: w > 0.07 ? 0.5 : 0, shade: w > 0.07 ? { dx: 0.05, dy: 0.05, soft: 0.1, alpha: 0.3 } : null, step: Math.max(0.1, len / 9) });
  for (let i = 0; i < fork; i++) { const k = 0.25 + 0.5 * r(), s = r() < 0.5 ? -1 : 1, bx = x + d * k, by = y + len * k; l.strip([[bx, by], [bx + s * len * 0.13, by + len * 0.12], [bx + s * len * (0.16 + 0.1 * r()), by + len * 0.36]], (t) => w * 0.42 * (1 - t) + 0.005, { paint, mat: Mat.sheet, line: 0, shade: null, step: len / 10 }); }
}
function earth(): LayerBuilder {
  const l = new LayerBuilder(1), r = rng(17), pts = ground.map(([x, y]): Pt => [x, y]), top = on(pts);
  l.sheet(slab(pts), { paint: (x, y) => tint(tint('#C98268', '#86503F', (y - top(x)) / 1.5), '#3B2428', (y - top(x) - 1) / 2.2), shade: S, step: 0.25, fill: 1.1, line: INK, hatch: Hatch.slope, follow: top });
  slopeStrokes(l, r, (x) => top(x) + 0.3, -20, END - 4, 74, 0.9, ['#E3A78A', '#8C5345', '#D08E74']);
  strata(l, { x0: -24, x1: END, pts }, top, [{ k: 1.65, amp: 0.25, f: 0.33, paint: (_x, y) => tint('#7A4640', '#38222A', (y - 1.6) / 1.7) }]);
  for (const x of [-4, 13, 30, 41, 57, 66, 81, 103]) pocket(l, r, x, top(x) + 1.1, 1.0 + 0.5 * r(), ['#DCB49C', '#B68A78', '#8F6A62', '#C79C88']);
  // The roof, in two pieces: left and right of the shaft.
  for (const [a, b] of [[-26, SHAFT[0]], [SHAFT[1], END + 2]] as const) {
    const edge: Pt[] = []; for (let x = a; x < b - 0.3; x += 0.7) edge.push([x, roof(x) + 0.1 * (r() - 0.5)]); edge.push([b, roof(b), 1]);
    // Walls of the shaft lean inwards as they go up.
    const up: Pt[] = a > -20 ? [[b, -27, 1], [a + 1.3, -27, 1], [a + 1.5, -14], [a + 0.7, -11.6], [a + 0.75, -10], [a + 0.1, -8.6]] : [[b + 1.0, -27, 1], [a, -27, 1]], left: Pt[] = a > -20 ? [] : [[b + 0.1, -8.8], [b + 0.5, -10.4], [b + 0.35, -11.8], [b + 1, -14]];
    l.sheet([...edge, ...left, ...up], { paint: (x, y) => { const k = (roof(x) - y) / 1, c = tint(tint('#B4705A', '#7C4840', k / 1.1), '#3A2329', (k - 0.9) / 2.6); return tint(c, '#E9B493', 0.7 * Math.exp(-((Math.min(Math.abs(x - SHAFT[0]), Math.abs(x - SHAFT[1])) / 0.7) ** 2)) * smooth(-7.5, -10, y)); }, shade: UNDER, step: 0.28, fill: 1, depth: 1.1, line: 0.9, hatch: Hatch.slope, follow: roof });
    for (const [k, c, d] of [[1.35, '#6A3D3A', '#33202A'], [3.1, '#523038', '#2A1A24']] as const) { const p: Pt[] = []; for (let x = a + (a > -20 ? 1.6 : 0); x < b - (a > -20 ? 0 : 0.2); x += 1.1) p.push([x, roof(x) - k + 0.3 * Math.sin(x * 0.6 + k * 2) + 0.12 * Math.sin(x * 1.9)]); const e = p[p.length - 1]!, f = p[0]!; l.sheet([...p, [e[0], -27, 1], [f[0], -27, 1]], { paint: (x, y) => tint(c, d, (roof(x) - k - y) / 2.4), shade: { dx: 0.03, dy: 0.14, soft: 0.35, alpha: 0.35 }, step: 0.35, fill: 1.2, depth: 0.55, line: 0.5, hatch: Hatch.slope, follow: roof }); }
    for (let x = a + 1.5; x < b - 1; x += 4 + 5 * r()) pocket(l, r, x, roof(x) - 0.75 - 0.3 * r(), 0.5 + 0.7 * r(), ['#D6AD96', '#A67C6E', '#8A625A']);
    for (let x = a + 0.6; x < b - 0.4; x += 0.7 + 1.9 * r()) { const big = r() < 0.3; hang(l, r, x, roof(x), big ? 1.3 + 1.5 * r() : 0.3 + 0.7 * r(), big ? 0.085 : 0.035, big ? '#9A6A54' : r() < 0.5 ? '#C79478' : '#6E4640', big ? 3 : 1); }
  }
  ammonite(l, 15.5, roof(15.5) - 1.9, 0.9, 1, '#C79A84'); fishbone(l, 62, roof(62) - 2.0, 0.9, '#D0A78E'); ammonite(l, 86.5, 2.05, 0.5, -1, '#B88A78'); ammonite(l, 104, roof(104) - 1.7, 0.8, -1, '#C79A84');
  return l;
}
/** Tunnel behind tunnel: a wall of earth with mouths in it, each with a worn, lit lip. */
function gallery(o: { par: number; seed: number; floor: number; mass: [number, number]; open: [number, number]; high: [number, number]; hi: string; mid: string; lo: string; roots: number }): LayerBuilder {
  const p = o.par, l = new LayerBuilder(0.15 + 0.5 * p), r = rng(o.seed), a = X3 * p - 13, b = X7 * p + 13, low = (x: number) => o.floor + 0.2 * Math.sin(x * 0.6 + o.seed) + 0.08 * Math.sin(x * 1.9), M: { x: number; w: number; h: number; k: number }[] = [], P: Pt[] = [[a - 3, -26, 1], [a - 3, 2, 1]];
  for (let x = a - 2 + 3 * r(); x < b + 3;) { const w = lerp(o.open[0], o.open[1], r()), h = lerp(o.high[0], o.high[1], r()); M.push({ x: x + w / 2, w: w / 2, h, k: (r() - 0.5) * 0.5 }); x += w + lerp(o.mass[0], o.mass[1], r()); }
  for (const m of M) { const f = low(m.x), j = () => 0.1 * (r() - 0.5) * m.w; P.push([m.x - m.w * 1.12, 2, 1], [m.x - m.w * 1.05, f + 0.1], [m.x - m.w * 0.94 + j(), f - m.h * 0.3], [m.x - m.w * 0.84 + j(), f - m.h * 0.66], [m.x - m.w * (0.5 - m.k * 0.3), f - m.h * 0.93], [m.x + m.w * m.k * 0.5, f - m.h * 1.02], [m.x + m.w * (0.5 + m.k * 0.3), f - m.h * 0.91], [m.x + m.w * 0.85 + j(), f - m.h * 0.62], [m.x + m.w * 0.95 + j(), f - m.h * 0.27], [m.x + m.w * 1.06, f + 0.1], [m.x + m.w * 1.14, 2, 1]); }
  P.push([b + 9, 2, 1], [b + 9, -26, 1]);
  const lip = (x: number, y: number) => { let q = 9; for (const m of M) { const u = Math.abs((x - m.x) / m.w), v = Math.max(0, (low(m.x) - y) / m.h); q = Math.min(q, ((u ** 2.6 + v ** 2.6) ** (1 / 2.6) - 1) * Math.min(m.w, m.h)); } return q; };
  l.sheet(P, { paint: (x, y) => { const q = lip(x, y), bed = 0.5 + 0.5 * Math.sin(y * 2.1 + 0.5 * Math.sin(x * 0.5 + o.seed) + 0.25 * Math.sin(x * 1.3)); return tint(tint(o.hi, tint(o.mid, o.lo, 0.35 * bed), smooth(0, 0.55, q)), o.lo, clamp((q - 0.7) / 2.2, 0, 1) * 0.9 + 0.12 * bed * smooth(0.3, 1, q)); }, shade: { dx: 0.04, dy: 0.16, soft: 0.55, alpha: 0.34 }, step: 0.28, depth: 0.55, fill: 0.55 + 0.3 * p, hatch: Hatch.slope, follow: () => 0 });
  for (const m of M) { for (let i = 0; i < Math.round(3 * m.w * o.roots); i++) { const u = (r() * 1.5 - 0.75), x = m.x + u * m.w; hang(l, r, x, low(m.x) - m.h * (1 - Math.abs(u) ** 2.6) ** (1 / 2.6) + 0.04, (0.3 + 1.3 * r() * r()) * (0.5 + p), 0.015 + 0.04 * p, r() < 0.5 ? o.mid : o.lo, p > 0.5 ? 2 : 0); } }
  const flo: Pt[] = []; for (let x = a - 1; x <= b + 1; x += 0.7) flo.push([x, low(x)]);
  l.sheet(slab(flo, 9), { paint: (x, y) => tint(o.hi, o.lo, (y - low(x)) / (0.9 + 2 * p)), shade: S, step: 0.35, fill: 1.1, depth: 0.55, hatch: Hatch.slope, follow: low });
  slopeStrokes(l, r, low, a, b, Math.round((b - a) * 0.5), 1.1 * p, [o.hi, o.lo], 0.3 + 0.6 * p);
  return l;
}
/** The last wall: beds of clay, lit a little where dust lies along the floor, and black from a man's height and up. */
function wall(p: number): LayerBuilder {
  const l = new LayerBuilder(0.2), a = X3 * p - 13, b = X7 * p + 13, up = (x: number, y: number) => smooth(-1.0, -5.2, y + 0.5 * Math.sin(x * 0.7));
  l.sheet([[a - 2, -28, 1], [b + 2, -28, 1], [b + 2, 4, 1], [a - 2, 4, 1]], { paint: '#150C12', shade: null, step: 1, line: 0 });
  ['#2A1820', '#3A2228', '#5A3634', '#7A4A42', '#8A5548'].forEach((c, i) => { const y0 = -6.4 + i * 1.25, edge: Pt[] = [], top = (x: number) => y0 + 0.4 * Math.sin(x * 0.34 + i * 1.7) + 0.16 * Math.sin(x * 1.1 + i * 4); for (let x = a - 1; x <= b + 1; x += 0.7) edge.push([x, top(x)]); l.sheet(slab(edge, 4), { paint: (x, y) => tint(c, '#150C12', 0.15 + 0.85 * up(x, y)), shade: { dx: 0.02, dy: -0.08, soft: 0.3, alpha: 0.16 }, step: 0.4, fill: 0.9, depth: 0.55, line: 0.2, hatch: Hatch.slope, follow: top }); });
  return l;
}
/** Grey day at the top of the shaft, and the straw that stands around its mouth. */
function day(): LayerBuilder {
  const l = new LayerBuilder(0.3), r = rng(6), [a, b] = SHAFT;
  l.sheet([[a - 2, -30, 1], [b + 3, -30, 1], [b + 3, -7.3, 1], [a - 2, -7.3, 1]], { paint: (x, y) => y < -9.1 + 0.25 * Math.sin(x * 2) ? hex('#F8F1DE') : tint('#F0D6B6', '#80503F', (y + 9.1) / 1.3), shade: null, step: 0.3, fill: 0.45, line: 0 });
  for (const [x0, x1, y] of [[a - 0.4, b + 0.6, -5.4], [a + 0.2, b, -6.6]] as const) l.sheet([[x0, -9.4], [x0 + 0.6, -10.2], [x1 - 0.6, -10.2], [x1, -9.4], [x1 - 0.2, -8.2], [x1 - 1.1, y - 0.9], [(x0 + x1) / 2 + 0.3, y], [x0 + 1.4, y - 0.8], [x0 + 0.3, -8.1]], { paint: wash('#F2D2AC', '#9A6450', -9.3, -6.6), mat: Mat.mist, shade: null, step: 0.3, depth: 1.6, fill: 0.8, line: 0 });
  for (let i = 0; i < 22; i++) { const u = (i % 2 ? 0.78 : 0) + 0.2 * r(), x = a + 1 + (b - a) * u, y = -9.0 - 1.9 * r(), d = (r() - 0.5) * 0.7, h = 0.5 + 1.0 * r() * (Math.abs(u - 0.5) * 2); l.strip([[x, y], [x + d * 0.5, y + h * 0.55], [x + d, y + h]], (t) => 0.035 * (1.05 - t), { paint: i % 3 ? '#7A5C44' : '#B08C52', mat: Mat.sheet, line: 0, shade: null, step: 0.2 }); }
  return l;
}
function things(): LayerBuilder {
  const l = new LayerBuilder(0.9), r = rng(29);
  // A heap of what fell in with the light.
  const H: Pt[] = [[-9.6, 0.5, 1], [-8.8, -0.35], [-7.6, -0.8], [-6.6, -0.72], [-5.4, -0.3], [-4.2, 0.1], [-3.6, 0.5, 1]]; l.sheet(H, { paint: (x, y) => tint(tint('#D9967A', '#8A5244', (y + 0.8) / 1.2), '#5A3638', (x + 6) * 0.2), shade: S, step: 0.15, fill: 0.5, line: 0.8 });
  for (let i = 0; i < 24; i++) { const x = -9.3 + 6.4 * r(), y = 0.1 - 0.75 * Math.exp(-(((x + 7) / 1.7) ** 2)) + 0.15 * r(), s = 0.08 + 0.16 * r(); l.sheet([[x - s, y + s * 0.3], [x - s * 0.6, y - s * 0.6], [x + s * 0.4, y - s * 0.7], [x + s, y + s * 0.1], [x + s * 0.3, y + s * 0.5]], { paint: r() < 0.5 ? '#C98A70' : '#7E4C42', step: 0.08, depth: 0.1, line: 0.5, shade: { dx: 0.04, dy: 0.06, soft: 0.08, alpha: 0.3 } }); }
  for (let i = 0; i < 12; i++) { const x = -9 + 4.5 * r(), y = -0.3 + 0.4 * r(), a = (r() - 0.5) * 0.8; l.strip([[x, y], [x + 0.5, y + a * 0.5], [x + 1.0, y + a]], (t) => 0.03 * (1.05 - t), { paint: '#D9B465', shade: null, step: 0.2 }); }
  // Stones, and pale things that grow without light.
  for (const [x, w, h] of [[3.9, 0.4, 0.28], [12, 0.6, 0.45], [19.3, 0.34, 0.24], [33.5, 0.55, 0.4], [38, 0.35, 0.25], [55.8, 0.5, 0.36], [60, 0.7, 0.5], [64.7, 0.5, 0.4], [79, 0.5, 0.36], [84.5, 0.6, 0.45], [93.2, 0.5, 0.34], [102, 0.5, 0.36], [108, 0.6, 0.45]] as const) rock(l, r, x, level(x) + 0.14, w, h, STONE, { cast: true });
  for (const [x, n, s] of [[5.6, 4, 0.42], [14.5, 5, 0.5], [35, 4, 0.45], [41.2, 3, 0.4], [61.2, 5, 0.5], [85.7, 4, 0.5], [106, 5, 0.5]] as const) caps(l, r, x, level(x), n, s, '#EBCDB8', '#F3E2D0', true);
  for (let i = 0; i < 90; i++) { const x = -3 + (END + 2) * r(), s = 0.035 + 0.07 * r() * r(), y = level(x) + 0.05 + 0.2 * r(); l.sheet([[x - s, y], [x, y - s * 0.8], [x + s, y], [x, y + s * 0.6]], { paint: r() < 0.5 ? '#D9A78C' : '#7C4B44', step: 0.05, depth: 0.05, line: 0.3, shade: null }); }
  // The wall she has her back against.
  const W = X6 - 8.2; l.sheet([[W - 3.4, roof(W) - 1, 1], [W + 2.4, roof(W) - 1, 1], [W + 1.5, -7.6], [W + 0.75, -6.1], [W + 0.95, -4.4], [W + 0.6, -2.6], [W + 1.1, -1.0], [W + 1.9, 0.3, 1], [W - 3.6, 0.3, 1], [W - 2.4, -2.4], [W - 2.7, -5.4]], { paint: (x, y) => tint(tint('#B87560', '#7A463E', (x - W + 2.5) / 3 + 0.12 * Math.sin(y * 3)), '#3C252B', 0.7 * smooth(-5.5, -8.6, y)), shade: { dx: 0.14, dy: 0.05, soft: 0.5, alpha: 0.4 }, step: 0.22, fill: 0.6, line: 0.9, hatch: Hatch.fall });
  for (const y of [-6.2, -4.6, -3.1, -1.6]) l.strip([[W - 2.4, y + 0.3], [W - 0.9, y], [W + 0.7, y + 0.18]], (t) => 0.05 * Math.sin(Math.PI * clamp(t, 0.04, 0.96)), { paint: '#E0A488', mat: Mat.brush, shade: null, step: 0.3 });
  return l;
}
/** What hangs into the picture from above, nearer than she is. */
function fringe(): LayerBuilder {
  const l = new LayerBuilder(0.3, false), r = rng(71), p = 1.3, low = (x: number) => 0.75 + 0.35 * Math.sin(x * 0.37) + 0.2 * Math.sin(x * 0.9 + 1), rim: Pt[] = [];
  const open = (x: number) => 1.5 * Math.exp(-(((x + 7.4) / 2.7) ** 2));
  for (let x = X3 * p - 15; x < X7 * p + 15; x += 1.5 + 3 * r()) hang(l, r, x, low(x) - open(x), 0.5 + 1.5 * r() * r(), 0.1, '#4A2C30', 1);
  for (let x = X3 * p - 16; x <= X7 * p + 16; x += 0.9) rim.push([x, low(x) - open(x) + 0.12 * (r() - 0.5)]); const a = rim[0]!, b = rim[rim.length - 1]!; l.sheet([...rim, [b[0], -4, 1], [a[0], -4, 1]], { paint: (_x, y) => tint('#5A3638', '#281820', 1 - y), shade: null, step: 0.3, depth: 0.55 });
  return l;
}
const scene = (): Scene => ({
  sky: { top: hex('#7C4A44'), mid: hex('#D99A80'), low: hex('#F6D2B4'), band: hex('#C8806C'), sun: hex('#FFE6C8'), horizon: 0.74, sunAt: [0.06, 0.1, 0.4, 0.2], cloud: [0.4, 0.5, 0.3, 0.2] },
  far: [
    { paper: wall(0.14), par: 0.14, thick: 0.03, haze: 0.02, soft: 1.8, tone: [0.2, 0.5] },
    { paper: gallery({ par: 0.32, seed: 7, floor: -1.15, mass: [1.3, 2.6], open: [3.4, 6.4], high: [4.0, 5.2], hi: '#9C6250', mid: '#5F3A38', lo: '#2C1A21', roots: 1 }), par: 0.32, thick: 0.05, haze: 0.03, soft: 1.3, tone: [0.3, 0.78] },
    { paper: gallery({ par: 0.6, seed: 13, floor: -0.55, mass: [1.6, 3.4], open: [7.5, 11.5], high: [5.4, 6.3], hi: '#BE785E', mid: '#7C4A42', lo: '#35212A', roots: 0.8 }), par: 0.6, thick: 0.07, soft: 1, tone: [0.4, 0.9] },
    { paper: day(), par: 0.995, thick: 0.03, free: 0.75, tone: [0.34, 0.97] },
  ],
  ground: { paper: earth(), par: 1, thick: 0.09, push: true },
  near: [{ paper: things(), par: 1, thick: 0.07, push: true }, { paper: (() => { const l = new LayerBuilder(0); shaft(l, -7.6, -12.5, -3.6, 1, 1.0, 2.4, [0.95, 0.9, 0.78]); shaft(l, -6.9, -12.5, -5.4, 1, 0.4, 1.0, [0.8, 0.76, 0.66]); return l; })(), par: 1, thick: 0, free: 0.6 }],
  front: [bank({ x0: -16, x1: X7 * 1.35 + 16, seed: rng(37), sill: -9.5, earth: ['#55343A', '#28181F'], stone: ['#8A5F58', '#3A242B'], plant: (l, x, y, s) => { const q = rng(Math.round(x * 10)); if (q() < 0.4) caps(l, q, x, y, 3, 1.1 * s, '#8E625A', '#A57C6C'); } }), { paper: fringe(), par: 1.3, thick: 0.05, soft: 4, sill: 1, tone: [0.27, 0.5] }],
  air: hex('#E8B69A'), shade: hex('#24141C'), sun: [2, -0.6, 0.5], cast: [-1, 0.22, 0.34],
  light: { x: -0.5, y: -0.86, color: [1.05, 0.98, 0.92] }, grade: { warm: [1.05, 1.0, 0.95], cool: [0.98, 0.96, 1.0], sun: [0.4, 0.5] },
  night: { dark: [0.54, 0.47, 0.48], dusk: [0.80, 0.79, 0.80], deep: 0.9, calm: 0.86, sky: 1.35, hue: 0.12 }, wind: 0.12,
});

/** The dark that stands at the end of the tunnel: its soft left edge at 0. */
const dark: PuppetDef = { free: 0, parts: [0, 1, 2, 3, 4, 5].map((i) => ({ name: `d${i}`, at: [0, 0] as [number, number], draw: (l: LayerBuilder) => { const x = i * 0.8; l.sheet([[x + 0.6, -30, 1], [34, -30, 1], [34, 12, 1], [x + 0.2, 12, 1], [x + 1.1, 3], [x - 0.3, 0.2], [x + 0.9, -2.4], [x - 0.2, -5], [x + 0.8, -8], [x - 0.1, -12]], { paint: '#150B12', mat: Mat.mist, shade: null, step: 0.7, depth: 1.6, fill: 2.5, line: 0 }); } })) };
/** A rag of dark, where two ears come out of nothing. */
const veil: PuppetDef = { free: 0, parts: [0, 1, 2].map((i) => ({ name: `v${i}`, at: [0, 0] as [number, number], draw: (l: LayerBuilder) => l.sheet([[-2.9, 0.3], [-1.9, -1.2], [0, -1.6], [2, -1.1], [3.2, 0.4], [2.2, 2.6], [-0.2, 3.2], [-2.2, 2.3]], { paint: '#150B12', mat: Mat.mist, shade: null, step: 0.4, depth: 1.6, fill: 0.9, line: 0 }) })) };
/** Something far in, where the tunnel bends: a heap of earth that was not there before, and that breathes. */
const anelse: PuppetDef = { free: 0, parts: [{ name: 'dis', at: [0, 0], draw: (l) => l.sheet([[-4.4, 0.4], [-4.1, -2.6], [-2.6, -4.9], [0, -6.0], [2.6, -5.2], [4.2, -2.8], [4.5, 0.4]], { paint: wash('#4A2C2C', '#C08464', -5.5, 0), mat: Mat.mist, shade: null, step: 0.4, depth: 1.6, fill: 0.9, line: 0 }) }, { name: 'ryg', at: [0, 0], draw: (l) => { const r = rng(3), P: Pt[] = [[3.9, 0.4, 1], [-3.7, 0.4, 1]]; for (let i = 0; i <= 26; i++) { const u = i / 26, a = Math.PI * (1 - u), h = 3.9 * Math.sin(a) ** 0.62 * (1 + 0.1 * Math.sin(u * 9 + 1)), x = 3.9 * Math.cos(a); P.push([x, -h]); if (i && i < 26 && r() < 0.55) P.push([x + 0.16 + 0.1 * r(), -h - 0.05 - 0.36 * r() ** 2, 1]); } l.sheet(P, { paint: wash('#140A0E', '#2C181B', -3.6, 0.2), shade: null, step: 0.2, depth: 1.1, fill: 0.7, line: 0 }); } }] };
/** A tuft of fur, torn off. */
const tot: PuppetDef = { free: 0.5, parts: [{ name: 'tot', at: [0, 0], draw: (l) => {
  const r = rng(5), P: Pt[] = [], n = 30; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, k = 1 + 0.12 * Math.sin(a * 3 + 1), x = Math.cos(a) * 0.52 * k, y = -0.2 + Math.sin(a) * (Math.sin(a) > 0 ? 0.2 : 0.3) * k, o = 0.08 + 0.2 * r(), d = a + 0.7; P.push([x, y, 1], [x + Math.cos(d) * o * 0.5, y + Math.sin(d) * o * 0.35], [x + Math.cos(d) * o + 0.04, y + Math.sin(d) * o * 0.7, 1]); }
  cut(l, P, { paint: (x, y) => tint('#FFFCF4', '#B5A9B8', 0.5 + y * 1.5 + x * 0.3 + 0.5), line: 0.5, step: 0.05, fill: 0.12, shade: { dx: 0.03, dy: 0.06, soft: 0.1, alpha: 0.4 } }, 0.011);
  for (let i = 0; i < 26; i++) { const x = -0.42 + 0.8 * r(), y = -0.38 + 0.38 * r(), a = -0.5 + 1.1 * x + 0.5 * (r() - 0.5); l.strip([[x, y], [x + 0.1 * Math.cos(a), y + 0.1 * Math.sin(a) - 0.02], [x + 0.21 * Math.cos(a + 0.5), y + 0.21 * Math.sin(a + 0.5)]], (t) => 0.014 * (1.1 - t), { paint: i % 3 ? '#C9BCC8' : '#FFFFFF', shade: null, step: 0.05, mat: Mat.sheet, line: 0 }); }
} }] };
const damp: PuppetDef = { free: 0.5, parts: [0, 1, 2].map((i) => ({ name: `p${i}`, at: [0, 0] as [number, number], draw: (l: LayerBuilder) => l.strip([[0, 0], [0.11, -0.6], [-0.08, -1.25], [0.07, -1.9], [-0.03, -2.5]], (t) => 0.1 * Math.sin(Math.PI * clamp(0.05 + 0.9 * t, 0, 1)), { paint: '#FFF3E0', mat: Mat.sheet, line: 0, shade: null, step: 0.12 }) })) };

/** One hand, or two ears, by themselves: what the light has reached. */
const only = (w: RegExp): PuppetDef => ({ ...MULD, parts: MULD.parts.map((p) => (w.test(p.name) ? p : { ...p, draw: undefined })) });

/** How far she has come from the last station to this one: what is ahead of her moves back as she walks. */
const came = (s: Show, from: number, to: number) => (s.t >= 0 ? 1 : clamp((s.sif.x - from) / (to - from), 0, 1));
/** What she looks like when nothing is funny: the mouth turns down. */
const alvor = (s: Show) => s.after.push(() => { const m = s.sif.joint('mund'), a = s.sif.joint('hals1'), b = s.sif.joint('hals2'); m.sy = -0.7; m.y = -0.01; a.x = 0.1; a.y = -0.22; b.x = 0.16; b.y = -0.16; });
/** Stiff as a board, by a: her arms straight down, and the lantern hanging from them. */
const stiv = (s: Show, a: number) => s.after.push(() => { for (const [n, r] of [['arm', -0.12], ['under', -0.3], ['armB', 0.08], ['underB', -0.1]] as const) { const j = s.sif.joint(n), was = j.r; j.r = lerp(was, r, a); if (!n.endsWith('B')) s.sif.joint('lygte').r += was - j.r; } s.sif.joint('oejne').sx *= 1 + 0.22 * a; s.sif.joint('oejne').sy *= 1 + 0.22 * a; });
const S4 = X4 - 2.2, S5 = X5 - 4.5, S6 = X6 - 5.3, S7 = X7 - 6.2, N7 = X7 + 1.7;
/** Muld at one of its places. Looking left it is mirrored: what is at x in its own measure is at X - x. */
function put(s: Show, X: number, m: Muld, o: { flip?: number; dark?: number; a?: number; order?: number }) {
  const p = s.p('muld'), d = s.p('moerke'), f = o.flip ?? -1; p.shown = true; p.alpha = 1; p.plane = 'bag'; p.x = X; p.y = 0.12; p.flip = f < 0 ? -1 : 1; p.sx = Math.max(0.05, Math.abs(f)); moveMuld(p, s.now, m);
  d.shown = (o.a ?? 1) > 0.01; d.x = o.dark ?? X; d.y = 0; d.alpha = o.a ?? 1; d.plane = 'plan'; d.order = o.order ?? 5;
}
/** How much nearer the hand on page 5 is than the rest: from thumb to tip it is longer than she is. */
const BIG = 1.25, D3 = 8.6;
const BACK = (k: number): Muld => muld({ laen: 0.05 * Math.sin(Math.PI * k), ned: 0.3 * Math.sin(Math.PI * k), oereF: -2.1, oereB: -1.7, F: haand(lerp(3.2, 1.3, k), { bue: -1 }), B: haand(5) });
const THUMB = [4.8, 3.8, 2.75, 1.7, 0.2];
/** In the mouth of the dark: its head drawn back, one hand on its way. */
const HIDE = muld({ ned: 1.0, hals: 0.15, hoved: 0.3, oereF: -2.9, oereB: -2.75, aaben: 0.32, F: haand(1.6), B: haand(3, { y: -3 }) });
const REACH = (k: number): Muld => mixMuld(HIDE, muld({ ned: 1.0, hals: 0.15, hoved: 0.25, oereF: -2.75, oereB: -2.3, aaben: 0.5, F: haand(7.9, { y: -2.2, tip: THUMB }), B: haand(3, { y: -3 }) }), k);
const HEAR = muld({ ned: 1.0, hals: 0.15, hoved: 0.2, oereF: -2.05, oereB: -1.2, aaben: 1, F: haand(7.9, { y: -2.2, tip: THUMB }), B: haand(3, { y: -3 }) });
const HANG = muld({ ned: 0.4, hals: 0.35, hoved: 0.5, oereF: -2.5, oereB: -2.1, aaben: 0.75, F: haand(1.8), B: haand(4.6) });
const LEAN = muld({ x: 1.0, ned: 0.35, laen: 0.06, hals: 0.3, hoved: 0.12, oereF: -2.15, oereB: -1.5, aaben: 1, F: haand(2.0), B: haand(4.6) });
/** Where the tips are on their way from the floor: clear of their knuckles, or a finger would fold over to the other side from one picture to the next. */
const FAR = [4.6, 3.8, 3.1, 2.6, -0.9];
/** One finger finds its way to her nose. */
const FEEL: Muld = { ...LEAN, B: haand(4.95, { y: -2.15, r: -0.1, tip: FAR, greb: 1, krum: [0.02, 0.05, 0.06], spred: 0.1, peg: 1 }) };

const set: SetDef = {
  id: '2b', ground, scene,
  cast: { anelse: { def: anelse, plane: 'bag', order: -5 }, tykning: { def: veil, plane: 'bag', order: 1 }, muld: { def: MULD, plane: 'bag' }, moerke: { def: dark, order: 5 }, arm: { def: only(/^(over|under|haand|[abc]\d)F_?$/), order: 6 }, moerke2: { def: dark, order: 7 }, oerer: { def: only(/oere/), order: 8 }, sloer: { def: veil, order: 9 }, tot: { def: tot, order: 0 }, damp: { def: damp, order: 2 }, stoevle: { def: STOEVLE, order: 4 } },
  weather: [{ kind: 'stoev', rate: 0.1, wind: 0.05, colors: ['#F0CDB2'] }],
  sound: [{ bed: 'hule' }], step: 'jord', music: 'muld', lygte: { r: 7.5, k: 1 }, // step 'jord': boots on packed earth
  stations: [
    { side: 3, x: X3, y: -0.9, sif: { x: -6.6 }, sifEnd: { x: -2.0 }, nat: { x: -7.4 }, natEnd: { x: -4.0, pose: 'sid' }, dur: 7.2, fra: { x: -6.6, y: -9 }, play: (s) => {
      const fall = (a: number, b: number) => { const q = s.k(a, b, 'lige'); return q * (0.4 + 0.6 * q); }, t = s.t;
      // The tunnel goes on into nothing. When she has found the fur, something stands there, and breathes.
      s.p('muld').shown = false; const d = s.p('moerke'), far = s.p('anelse'); d.shown = true; d.x = D3; d.y = 0; d.alpha = 0.9; far.shown = t > 5; far.x = lerp(1.9, 1.25, s.k(5.1, 7)); far.y = -1.1; far.size = 0.66; far.alpha = 0.64 * s.k(5.1, 6.6); far.sy = 1 + 0.022 * Math.sin(s.now * 1.1);
      const h = s.p('tot'), w = s.p('damp'); h.x = 2.6; h.y = level(2.6) + 0.08; h.size = 1.25; w.x = 2.6; w.y = level(2.6) - 0.35; for (let i = 0; i < 3; i++) { const j = w.joint(`p${i}`), u = ((s.now * 0.28 + i / 3) % 1); j.x = (i - 1) * 0.24; j.y = -0.5 * u; j.sy = 0.5 + 0.5 * u; j.sx = (i % 2 ? -1 : 1) * (0.8 + 0.6 * u); j.a = 0.62 * Math.sin(Math.PI * u) * s.k(4.6, 5.5); }
      if (s.live) {
        alvor(s); s.sif.shown = t > 0.15; s.nat.shown = t > 2.3; const land = -0.72;
        if (t < 1.4) { s.sif.x = -6.8; s.sif.y = lerp(-13.5, land, fall(0.15, 1.4)); s.pose('bange'); } else if (t < 1.9) { s.sif.x = -6.8; s.sif.y = land; s.pose('knael'); } else { const q = s.k(1.9, 3.7); s.sif.x = lerp(-6.8, -2.0, q); s.sif.y = lerp(land, level(-2), smooth(0.1, 0.75, q)); if (t > 4.2) s.pose('snig'); }
        if (t < 3.7) { const q = fall(2.4, 3.6); s.nat.x = -7.0; s.nat.y = lerp(-13, land, q); s.kat('hop'); } else { const q = s.k(3.8, 5.1); s.nat.x = lerp(-7.0, -4.0, q); s.nat.y = lerp(land, level(-4), smooth(0, 0.7, q)); s.nat.flip = 1; if (t > 5.2) s.kat('sid'); }
      }
      s.lyd(1.4, 'bump', 1); s.ryst(1.4, 0.09, 0.3); s.lyd(3.6, 'pote', 1); s.lyd(4.6, 'pust', 0.3); s.burst({ kind: 'stoev', at: 1.4, x: -6.7, y: -0.6, n: 22, force: 3, up: 0.3, size: 0.2, colors: ['#E0A88C', '#C9866C'] }); s.burst({ kind: 'stoev', at: 3.6, x: -7, y: -0.6, n: 9, force: 1.8, up: 0.3, size: 0.14, colors: ['#E0A88C'] });
      s.lamp(2.6, -0.3, 2.6, 0.8 * s.k(3.9, 4.9), [1, 0.94, 0.84]); s.lantern = { k: 1, r: 1 };
    } },
    { side: 4, x: X4, sif: { x: X4 - 5.6 }, sifEnd: { x: S4 }, nat: { x: X4 - 7.3 }, natEnd: { x: X4 - 4.5 }, dur: 5.6, play: (s) => {
      // Two at the same time: her three steps, and under them a slower one.
      const q = came(s, -2.0, X4 - 5.6), k = stroll(s.k(0.3, 1.9, 'lige')), lift = s.k(1.75, 2.0) * (1 - s.k(4.5, 5.2)), heave = s.k(3.0, 4.0); if (s.live && s.t >= 0) { s.sif.x = lerp(X4 - 5.6, S4, k); s.sif.flip = 1; s.nat.x = lerp(X4 - 7.3, X4 - 4.5, stroll(s.k(0.3, 2.1, 'lige'))); s.nat.flip = 1; if (s.t > 2) s.pose(s.t > 2.75 ? 'bange' : 'op'); if (s.t > 2.85) s.kat('snig'); }
      if (lift > 0) s.after.push(() => { const j = s.sif.joint('laarF'), b = s.sif.joint('benF'); j.r = lerp(j.r, -0.95, lift); b.r = lerp(b.r, 1.15, lift); });
      // Only its back: it has turned, and goes one step further in.
      put(s, X4 + 12.4 - 2.6 * s.k(2.3, 3.1) + 1.6 * heave + 3.2 * s.k(4.3, 5.6), BACK(heave), { flip: 1, dark: lerp(D3, X4 - 0.6, smooth(0.15, 1, q)) + 2.2 * s.puls(2.8, 3.4, 4.5, 5.5), a: lerp(0.9, 1, q) - 0.5 * s.puls(2.8, 3.3, 4.6, 5.6) - 0.24 * s.k(4.6, 5.6) }); alvor(s); s.p('muld').shown = q >= 1; s.p('anelse').alpha *= 1 - smooth(0, 0.25, q);
      s.lyd(0.9, 'dunk', 0.25); s.lyd(1.6, 'dunk', 0.35); s.lyd(2.75, 'dunk', 1); s.ryst(2.75, 0.24, 0.7);
      for (const [x, n] of [[-4.5, 12], [-1.2, 18], [1.4, 14]] as const) s.burst({ kind: 'stoev', at: 2.8, x: X4 + x, y: roof(X4 + x) + 0.2, n, force: 3.4, up: -0.9, life: 2.2, size: 0.13, seed: n, colors: ['#F2C79E', '#D9976F'] });
    } },
    { side: 5, x: X5, sif: { x: S5 }, nat: { x: X5 - 6.6, pose: 'sid' }, dur: 6.4, play: (s) => {
      const q = came(s, S4, S5), hand = stroll(s.k(0.5, 2.1, 'lige')), ears = s.k(4.1, 5.2), X = X5 + 10.2, out = s.k(0.4, 2.1);
      put(s, X4 + 14.6, BACK(1), { flip: 1, dark: lerp(X4 - 0.6, X5 - 0.4, q) + 1.6 * out, a: lerp(0.76, 1, smooth(0, 0.4, q)) }); alvor(s); s.p('muld').alpha = 1 - smooth(0, 0.3, q);
      const arm = s.p('arm'), d2 = s.p('moerke2'), o = s.p('oerer'); arm.shown = s.t > 0.35 && s.t < 90; arm.alpha = s.k(0.35, 1.2); arm.x = X + 3.1 + 1.6 * (1 - hand); // the dark lets go of it little by little
      arm.y = 0.06; arm.size = BIG; arm.flip = -1; moveMuld(arm, s.now, REACH(hand)); d2.shown = s.t > 0 && s.t < 90; d2.alpha = s.k(0, 0.4); d2.x = X5 + 5.6; d2.y = 0; // closed before there is an arm behind it
      o.shown = s.t > 3.9; o.x = X - 1.0; o.flip = -1; o.y = 2.7; o.alpha = s.k(3.95, 4.7); moveMuld(o, s.now, mixMuld(HIDE, HEAR, ears)); const v = s.p('sloer'); v.x = X5 + 5.0; v.y = -4.4; v.shown = o.shown; v.alpha = o.alpha; if (!s.live && s.t >= 0) { arm.shown = d2.shown = o.shown = v.shown = false; }
      if (s.t > 0.7) s.pose('raek'); if (s.t > 2.3 && s.t < 4.1) s.pose('raek'); if (s.t > 4.7) s.pose('bange'); if (s.t > 0.9) s.kat('hvaes');
      s.lantern = { k: 1 - 0.25 * q + 0.3 * s.k(0.6, 1.4), r: 1 - 0.15 * q + 0.3 * s.k(0.6, 1.6) }; s.lamp(X5 + 1.6, -1.6, 4.6, 0.4 * s.k(1.2, 2.4), [1, 0.82, 0.55]); s.lamp(X5 + 4.6, -6.6, 5.2, 0.7 * ears, [1, 0.72, 0.55]);
      s.lyd(0.5, 'kravl', 0.8); s.lyd(2.05, 'dunk', 1); s.ryst(2.05, 0.2, 0.5); s.lyd(4.1, 'knirk', 0.7); s.burst({ kind: 'stoev', at: 2.05, x: X5 + 0.4, y: -0.1, n: 24, force: 3, up: 0.25, size: 0.18, colors: ['#E8B394', '#B97E68'] });
    } },
    { side: 6, x: X6, zoom: 1.08, y: -0.1, sif: { x: S6, pose: 'bange' }, nat: { x: X6 - 6.7, pose: 'lig' }, dur: 6.2, play: (s) => {
      const q = came(s, S5, S6), lean = s.k(0.5, 2.2), feel = s.k(2.4, 4.3), back = mixMuld(HEAR, HANG, q), m = feel > 0 ? mixMuld(LEAN, FEEL, feel) : mixMuld(back, LEAN, lean);
      put(s, lerp(X5 + 10.2, X6 + 8.3, q) - 0.7 * lean, m, { dark: lerp(X5 + 1.2, X6 - 0.9, q) + 6.9 * lean, a: lerp(1, 0.94, q) * (1 - 0.25 * lean) });
      s.p('muld').alpha = smooth(0, 0.5, q); alvor(s); if (s.t > 0.4) s.pose('bange'); if (s.t > 1.9) s.pose('staa'); if (s.t > 1.9) stiv(s, s.k(1.9, 2.4));
      // What it had put into the light on the page before is drawn back as she comes on.
      if (q < 0.3) { const a = s.p('arm'), e = s.p('oerer'), v = s.p('sloer'), d = s.p('moerke2'), k = smooth(0, 0.3, q); a.shown = e.shown = v.shown = d.shown = true; a.flip = e.flip = -1; a.x = X5 + 13.3 + 9 * k; a.size = BIG; a.y = 0.06; e.x = X5 + 9.2 + 7 * k; e.y = 2.7; v.x = X5 + 5 + 7 * k; v.y = -4.4; d.x = X5 + 5.6 + 2 * k; a.alpha = e.alpha = v.alpha = 1 - k; d.alpha = 1 - smooth(0.15, 0.3, q); moveMuld(a, s.now, REACH(1)); moveMuld(e, s.now, HEAR); }
      s.lantern = { k: lerp(1.05, 1, q), r: lerp(1.15, 1.05, q) }; s.lamp(X6 + 0.4, -4.6, 5.6, 0.85 * lean, [1, 0.84, 0.6]);
      s.lyd(0.5, 'knirk', 0.5); s.lyd(1.4, 'pust', 0.8); s.lyd(2.5, 'kravl', 0.4); s.lyd(4.5, 'suk', 0.4);
    } },
    { side: 7, x: X7, sif: { x: S7 }, nat: { x: N7, pose: 'sid' }, dur: 8.9, play: (s) => {
      // Its walk, hand after hand: the near one is lifted right over the cat. Hands stay where they have been put.
      const q = came(s, S6, S7), go = s.k(0.7, 5.4, 'lige'), turn = lerp(-1, 1, smooth(0.25, 0.75, q)), X = lerp(lerp(X6 + 7.6, X7 + 3.5, q), X7 + 23, stroll(go, 0.12));
      const hand = (at: readonly (readonly [number, number, number])[]): Haand => { let x = at[0]![2], up = 0; for (const [a, b, to] of at) { const k = stroll(s.k(a, b, 'lige')); if (k > 0) { up = Math.sin(Math.PI * k); x = lerp(x, to, k); } } return haand(X7 + x - (s.t < 0 ? X7 + 3.5 : X), { y: -2.5 - 2.8 * up, r: 0.62 - 0.45 * up, tip: FAR, greb: 0.8 * up, krum: [0.1, 0.35, 0.4] }); };
      const W = muld({ hals: 0.42, hoved: 0.3, oereF: -2.6 + 0.25 * s.puls(0.7, 1.2, 2.1, 2.6), oereB: -2.3, aaben: 0.8, ned: 0.2 * Math.sin(go * 14) - 0.4 * smooth(0, 0.2, go), laen: 0.03 * Math.sin(go * 14 + 1), F: hand([[-1, -0.9, -3.5], [0.7, 2.1, 7.8], [3.2, 4.3, 17], [5.2, 6.2, 27]]), B: hand([[-1, -0.9, 5.0], [2.1, 3.2, 12.4], [4.3, 5.3, 22]]) });
      // The finger is gone from in front of her before she takes her first step.
      put(s, X + 2.2 * smooth(0, 0.1, q) * (1 - q), q < 1 ? mixMuld(mixMuld(FEEL, LEAN, smooth(0, 0.45, Math.sqrt(q))), W, smooth(0.2, 1, q)) : W, { flip: turn, dark: lerp(X6 + 6, X7 + 9.5, q) + 5 * s.k(4.6, 5.6), a: lerp(0.705, 0.9, q) * (1 - 0.5 * s.k(4.6, 5.8)) }); alvor(s); if (q < 0.05) stiv(s, 1 - smooth(0, 0.05, q));
      // While one reads it is only a big dark back; the light comes with the colour.
      { const [n, x, y, k] = ['tykning', 4.6, -3.6, 2.9] as const, v = s.p(n); v.x = X7 + x; v.y = y; v.sx = k * 1.25; v.sy = k; v.plane = 'bag'; v.order = 1; v.alpha = 0.68 * smooth(0.6, 1, q) * (1 - s.k(0.5, 1.5)); v.shown = v.alpha > 0.01; }
      s.p('muld').shown = s.t < 5.6; for (const a of [2.1, 3.2, 4.3]) { s.lyd(a, 'dunk', 1.1 - a * 0.2); s.ryst(a, 0.11, 0.4); }
      // One boot, then the other: each from the foot it sits on to the place where it will hang.
      const A = 5.0, B = 6.5, LEN = 0.8, two = s.t >= B, fly = two ? s.k(B, B + LEN) : s.k(A, A + LEN); s.sko = [s.t > B ? 1 : 0, s.t > A ? 1 : 0]; s.hals = s.t > B + LEN ? 2 : s.t > A + LEN ? 1 : 0; if (s.t > 4.3 && s.t <= 4.7) s.pose('op'); if (s.t > 4.7 && s.t < 7.7) s.pose('knael');
      const st = s.p('stoevle'); st.shown = fly > 0 && fly < 1; st.order = 3;
      if (st.shown) s.after.push(() => { const p = s.sif; p.solve(); const at = (n: string) => { const o = p.point(n, 0, 1), e = p.point(n, 1, 1); return [o.x, o.y, Math.atan2(e.y - o.y, e.x - o.x)] as const; }, a = at(two ? 'stoevleF' : 'stoevleB'), b = at(two ? 'hals2' : 'hals1'), up = Math.sin(Math.PI * fly); st.x = lerp(a[0], b[0], fly) + 0.7 * up; st.y = lerp(a[1], b[1], fly); st.r = lerp(a[2], b[2], fly) - 0.4 * up; });
      const z = stroll(s.k(4.5, 5.8, 'lige')); s.cam.zoom = 1 + 0.46 * z; s.cam.x = -2.6 * z; s.cam.y = 0.95 * z; s.lantern = { k: 1, r: lerp(1.05, 1, q) }; s.lamp(N7, -0.9, 3.4, 0.55 * (1 - 0.5 * z), [1, 0.84, 0.6]);
      s.lyd(A, 'svup', 0.5); s.lyd(B, 'svup', 0.5);
    } },
  ],
};
export default set;
