// Story 4, the way in: the tall yellow house in the evening, the hall where nobody has walked for years, and the stairs.
// Three scenes side by side: the garden (to x 19.6), the hall (to 46) and the staircase; a wall stands between them.
import { clamp, lerp, smooth } from '../core/math';
import { blend, hex } from '../core/palette';
import { rng } from '../core/rng';
import { Hatch, INK, LayerBuilder, Mat, mix3, type Paint, type Shade } from '../paper/builder';
import { tuft } from '../paper/flora';
import { bank } from '../paper/foreground';
import type { Pt } from '../paper/geom';
import type { Profile } from '../paper/ground';
import type { Scene } from '../paper/scene';
import { cut, ink, LIFT, type PartDef, type PuppetDef } from '../stage/puppet';
import type { SetDef } from '../stage/set';
import { branches } from './skov';

const IN = 19.6, HALL = 30, UP = 56, X0 = 48.1, SW = 1.15, SH = 0.82, N = 19, FLOOR = -0.72, GATE = 25.3;
/** The tread x stands on. */
const step = (x: number) => Math.floor((x - X0) / SW), high = (i: number) => (i < 0 ? 0 : -(Math.min(i, N - 1) + 1) * SH), mid = (i: number) => X0 + (i + 0.5) * SW;
/** A slope through the middle of every tread: she jogs up it evenly, where real steps would toss her up seven times a second. `climb` takes them one by one. */
const ground: Profile = [[-30, 0], [mid(-1), 0], [mid(N - 1), high(N - 1)], [X0 + N * SW + 30, high(N)]];
const S: Shade = { dx: 0.1, dy: 0.1, soft: 0.3, alpha: 0.4 }, NEAR: Shade = { dx: 0.05, dy: 0.08, soft: 0.14, alpha: 0.4 };
const box = (x0: number, y0: number, x1: number, y1: number): Pt[] => [[x0, y0, 1], [x1, y0, 1], [x1, y1, 1], [x0, y1, 1]];
const L = (l: LayerBuilder, pts: Pt[], w = 0.02, paint = '#33263C') => l.strip(pts, (t) => w * (0.7 + 0.3 * Math.sin(t * 9 + pts[0]![0] * 3)), { paint, mat: Mat.sheet, line: 0, shade: null, step: 0.2 });
const wood = (a: string, b: string, c: string, up = true, s = 0): Paint => { const A = hex(a), B = hex(b), C = hex(c); return (x, y) => { const u = up ? x : y, v = up ? y : x, g = 0.5 + 0.5 * Math.sin(u * 13 + s + 1.8 * Math.sin(v * 0.6 + u * 2 + s)), k = clamp(0.25 + 0.5 * g + 0.25 * Math.sin(v * 0.35 + s), 0, 1); return k < 0.5 ? mix3(A, B, k * 2) : mix3(B, C, k * 2 - 1); }; };
const MAH = ['#4E2A30', '#87483A', '#BD7350'] as const;
const oval = (x: number, y: number, a: number, b: number, n = 14): Pt[] => Array.from({ length: n }, (_, i): Pt => { const t = (i / n) * 6.2832; return [x + Math.cos(t) * a, y + Math.sin(t) * b]; });

// ---- outside ----
const HX = 2.9;
/** Nothing in this house is straight any more: it leans, and it bulges. */
const H = (x: number, y: number, c?: 1): Pt => { const t = -y / 12; const q: Pt = [HX + x * (1 + 0.1 * Math.sin(t * 3)) + 0.75 * t * t - 0.5 * t + 0.14 * Math.sin(y * 0.9), y + 0.05 * x * t]; return c ? [q[0], q[1], 1] : q; };
const EAVE = -8.2, PEAK = -12.9, HW = 3.55;
const YEL = ['#F3D27C', '#D9AE56', '#A8803F'] as const;
function pane(l: LayerBuilder, x: number, y: number, w: number, h: number, hang: number) {
  cut(l, [H(x - w - 0.16, y - h - 0.16, 1), H(x + w + 0.16, y - h - 0.16, 1), H(x + w + 0.18, y + 0.14, 1), H(x - w - 0.18, y + 0.14, 1)], { paint: wood('#8E5E58', '#C49086', '#E9C4B2', true, x), shade: NEAR, step: 0.3, fill: 0.3 }, 0.03);
  cut(l, [H(x - w, y - h, 1), H(x + w, y - h, 1), H(x + w, y, 1), H(x - w, y, 1)], { paint: (_x, v) => mix3(hex('#1B1F3C'), hex('#3C4470'), clamp((v - y + h) / h, 0, 1)), shade: null, step: 0.3, fill: 0.3 }, 0.025);
  for (const [a, b] of [[[-w, -h * 0.55], [w, -h * 0.55]], [[0, -h], [0, 0]]] as const) l.strip([H(x + a[0]!, y + a[1]!), H(x + b[0]!, y + b[1]!)], () => 0.05, { paint: '#D9B0A2', mat: Mat.sheet, line: 0.3, shade: null, step: 0.3 });
  // One pane has a hole in it.
  ink(l, [H(x + w * 0.2, y - h * 0.35), H(x + w * 0.45, y - h * 0.2), H(x + w * 0.9, y - h * 0.1)], 0.012, { open: true, paint: '#AAB6D8' }); ink(l, [H(x + w * 0.45, y - h * 0.2), H(x + w * 0.35, y - 0.05)], 0.01, { open: true, paint: '#AAB6D8' });
  for (const d of [-1, 1]) { const r = d > 0 ? hang : 0, a = (u: number, v: number): Pt => { const q = H(x + d * (w + 0.2) + d * u, y + v), c = Math.cos(r), s = Math.sin(r), o = H(x + d * (w + 0.2), y); return [o[0] + (q[0] - o[0]) * c - (q[1] - o[1]) * s, o[1] + (q[0] - o[0]) * s + (q[1] - o[1]) * c, 1]; }; cut(l, [a(0, -h - 0.05), a(0.5, -h - 0.05), a(0.5, 0.05), a(0, 0.05)], { paint: wood('#5A6690', '#7E8BB4', '#A9B4D2', false, x), shade: S, step: 0.3, fill: 0.3 }, 0.028); for (let k = 1; k < 7; k++) { const p = a(0.08, -h * k / 7), q = a(0.42, -h * k / 7); L(l, [[p[0], p[1]], [q[0], q[1]]], 0.018, '#3C4468'); } }
}
function house(l: LayerBuilder) {
  const r = rng(4);
  // Chimney first, behind the roof.
  cut(l, [[HX + 1.5, -13.9, 1], [HX + 2.5, -13.75, 1], [HX + 2.35, -10.4, 1], [HX + 1.5, -10.4, 1]], { paint: wood('#7A4A4C', '#A86A60', '#CB9482', false), shade: S, step: 0.3, fill: 0.3 }, 0.035);
  const side: Pt[] = []; for (let y = 0.15; y > EAVE; y -= 1.4) side.push(H(-HW, y)); const other: Pt[] = []; for (let y = EAVE; y < 0.2; y += 1.4) other.push(H(HW, y));
  const shell: Pt[] = [H(-HW, 0.2, 1), ...side.slice(1), H(-HW, EAVE, 1), H(0.1, PEAK, 1), H(HW, EAVE, 1), ...other.slice(1), H(HW, 0.2, 1)];
  l.sheet(shell, { paint: (x, y) => { const k = 0.5 + 0.3 * Math.sin(x * 0.9 + y * 0.35) + 0.2 * Math.sin(y * 2.2 + x * 2.9), down = smooth(-3.5, 0.3, y); return mix3(mix3(hex(YEL[0]), hex(YEL[1]), k), hex(YEL[2]), clamp(0.45 * down + 0.5 * smooth(1.6, 3.6, x - HX) + 0.35 * smooth(EAVE + 0.3, EAVE - 0.6, y) * 0.5, 0, 0.85)); }, shade: { dx: 0.25, dy: 0.1, soft: 0.7, alpha: 0.35 }, step: 0.3, fill: 0.35, hatch: Hatch.level });
  ink(l, shell, 0.05, { step: 0.3 });
  // Clapboards, a few of them loose, and where one is gone one sees what is under it.
  for (let y = -0.3; y > PEAK + 0.7; y -= 0.44) { const w = y > EAVE ? HW - 0.05 : (HW * (y - PEAK)) / (EAVE - PEAK) - 0.05; L(l, [H(-w, y), H(-w * 0.3, y + 0.03), H(w * 0.4, y - 0.02), H(w, y)], 0.022, '#9A7440'); if (r() < 0.55) { const a = -w + r() * w * 1.5; L(l, [H(a, y + 0.1), H(a + 0.7, y + 0.1)], 0.03, '#FBE6A8'); } }
  for (const [x, y, w, d] of [[-2.9, -4.3, 0.9, 0.16], [2.2, -7.45, 1.0, -0.12], [-1.1, -7.9, 0.7, 0.1], [2.6, -3.0, 0.8, 0.14]] as const) { l.sheet([H(x, y, 1), H(x + w, y, 1), H(x + w, y + 0.42, 1), H(x, y + 0.42, 1)], { paint: '#6E5248', shade: null, step: 0.2, line: 0.3 }); cut(l, [H(x + 0.05, y + 0.1, 1), H(x + w, y + 0.1 + d * 2.4, 1), H(x + w - 0.04, y + 0.5 + d * 2.4, 1), H(x + 0.02, y + 0.5, 1)], { paint: wood('#C29A4C', '#E3BE6A', '#F7DD97', false), shade: NEAR, step: 0.2 }, 0.025); }
  for (const d of [-1, 1]) cut(l, [H(d * (HW + 0.02), 0.2, 1), H(d * (HW + 0.02), EAVE, 1), H(d * (HW - 0.3), EAVE, 1), H(d * (HW - 0.3), 0.2, 1)], { paint: wood('#A8743C', '#CFA052', '#EBC77E', true, d), shade: null, step: 0.5, fill: 0.3 }, 0.025);
  // The roof, heavy, with the eaves hanging down.
  for (const d of [-1, 1]) { const a = H(0.1, PEAK - 0.75, 1), b = H(d * (HW + 1.15), EAVE + 0.75, 1), c = H(d * (HW + 0.55), EAVE + 0.82, 1), e = H(0.1, PEAK + 0.25, 1); cut(l, [a, [(a[0] + b[0]) / 2 + d * 0.1, (a[1] + b[1]) / 2 + 0.28], b, c, [(c[0] + e[0]) / 2, (c[1] + e[1]) / 2 + 0.2], e], { paint: wood('#3E3A62', '#5D5A8A', '#8A88B4', true, d), shade: S, step: 0.25, fill: 0.3 }, 0.05); for (let k = 1; k < 9; k++) { const t = k / 9, p: Pt = [lerp(a[0], b[0], t) + d * 0.06, lerp(a[1], b[1], t) + 0.3 * Math.sin(t * 3.1)], q: Pt = [lerp(e[0], c[0], t), lerp(e[1], c[1], t) + 0.2 * Math.sin(t * 3.1)]; L(l, [p, q], 0.025, '#2E2A4C'); } }
  pane(l, -1.95, -5.1, 0.62, 1.85, 0.22); pane(l, 1.75, -5.0, 0.62, 1.85, 0); pane(l, -2.05, -1.35, 0.62, 1.9, 0); pane(l, 2.35, -1.3, 0.56, 1.9, -0.18);
  // The round window under the roof. It stays grey, whatever comes.
  const c = H(0.05, -9.55); cut(l, oval(c[0], c[1], 0.98, 1.0), { paint: '#8C8E98', shade: S, step: 0.12 }, 0.04); cut(l, oval(c[0], c[1], 0.74, 0.76), { paint: (x, y) => mix3(hex('#B9BCC6'), hex('#4B4E5A'), clamp(Math.hypot(x - c[0] - 0.2, y - c[1] + 0.25) * 1.1, 0, 1)), shade: null, step: 0.1, fill: 0.15 }, 0.03); for (const q of [[[-0.74, 0], [0.74, 0]], [[0, -0.76], [0, 0.76]]] as const) l.strip(q.map(([a, b]): Pt => [c[0] + a, c[1] + b]), () => 0.055, { paint: '#9A9CA6', mat: Mat.sheet, line: 0.3, shade: null, step: 0.3 });
  // The door: two steps up, and it is open a hand's breadth.
  const D = (x: number, y: number) => H(x + 0.15, y, 1); cut(l, [D(-0.95, 0), D(-0.95, -3.45), D(0.95, -3.45), D(0.95, 0)], { paint: wood('#8E5E58', '#C49086', '#E9C4B2'), shade: S, step: 0.3, fill: 0.3 }, 0.035); cut(l, [D(-0.72, 0), D(-0.72, -3.2), D(0.72, -3.2), D(0.72, 0)], { paint: '#171427', shade: null, step: 0.3 }, 0.03);
  cut(l, [D(-0.72, 0), D(-0.72, -3.2), D(0.42, -3.08), D(0.42, 0.1)], { paint: wood(...MAH), shade: NEAR, step: 0.2, fill: 0.25 }, 0.035); for (const [a, b] of [[-2.85, -1.75], [-1.45, -0.25]] as const) cut(l, [D(-0.52, a), D(0.22, a + 0.05), D(0.22, b), D(-0.52, b)], { paint: wood('#3E2028', '#6E3A32', '#9A5A42'), shade: null, step: 0.2 }, 0.02); cut(l, oval(D(0.27, -1.6)[0], D(0.27, -1.6)[1], 0.07, 0.07, 8), { paint: '#E3B766', shade: null, step: 0.04 }, 0.018);
  cut(l, [H(-1.55, -3.55, 1), H(0.15, -4.25, 1), H(1.85, -3.5, 1), H(1.7, -3.3, 1), H(-1.4, -3.35, 1)], { paint: wood('#3E3A62', '#5D5A8A', '#8A88B4', false), shade: S, step: 0.2 }, 0.04);
  cut(l, [[HX - 1.25, 0.32, 1], [HX - 1.15, -0.12, 1], [HX + 1.45, -0.12, 1], [HX + 1.55, 0.32, 1]], { paint: wood('#6C6684', '#948DA4', '#C0B6C0', false), shade: S, step: 0.2 }, 0.035);
  // Dead ivy has climbed half way up, and given in.
  branches(l, r, HX + 3.5, 0.1, -1.75, 5.2, 0.09, '#4A3A54', 3, 0.5); branches(l, r, HX - 3.4, 0.1, -1.45, 3.6, 0.07, '#4A3A54', 2, 0.5);
}
function fence(l: LayerBuilder, x0: number, x1: number, seed: number) {
  const r = rng(seed); for (const y of [-1.35, -0.6]) l.sheet([[x0, y, 1], [x1, y + 0.1, 1], [x1, y + 0.24, 1], [x0, y + 0.14, 1]], { paint: wood('#7A7694', '#A8A2B8', '#D5CCD2', false), shade: NEAR, step: 0.4, fill: 0.3 });
  for (let x = x0 + 0.2; x < x1; x += 0.52) { if (r() < 0.14) continue; const a = (r() - 0.5) * 0.2, h = 1.85 + 0.25 * r(); cut(l, [[x - 0.13, 0.2, 1], [x - 0.13 + a, -h + 0.2, 1], [x + a, -h, 1], [x + 0.13 + a, -h + 0.2, 1], [x + 0.13, 0.2, 1]], { paint: wood('#8E89A4', '#BDB6C6', '#E6DDDC', true, x), shade: NEAR, step: 0.25 }, 0.025); }
}
function hills(par: number, floor: number, seed: number, tones: [string, string], mist: string, trees: number, roofs: number): LayerBuilder {
  const l = new LayerBuilder(0.15 + 0.4 * par), r = rng(seed), a = -6 * par - 13, b = 24 * par + 13, y = (x: number) => floor - 0.9 * par - 0.7 * Math.sin(x * 0.28 + seed) * (0.4 + par) - 0.25 * Math.sin(x * 0.9 + seed * 2);
  for (let i = 0; i < roofs; i++) { const x = a + ((i + 0.4 * r() + 0.3) / roofs) * (b - a), w = (0.5 + 0.5 * r()) * (0.6 + par), h = (1 + 1.2 * r()) * (0.6 + par), g = y(x) + 0.4; l.sheet([[x - w, g, 1], [x - w, g - h, 1], [x - w * 1.15, g - h + 0.05, 1], [x - w * 0.1, g - h - w * 1.3, 1], [x + w * 1.15, g - h, 1], [x + w, g - h, 1], [x + w, g, 1]], { paint: (_x, v) => mix3(hex(tones[1]), hex(mist), smooth(g - h, g, v) * 0.7), shade: null, step: 0.3, fill: 0.5, line: 0.4 }); }
  for (let i = 0; i < trees; i++) { const x = a + r() * (b - a), h = (2.6 + 2.4 * r()) * (0.5 + par * 0.8); branches(l, r, x, y(x) + 0.3, -1.57 + (r() - 0.5) * 0.3, h, 0.11 * (0.5 + par), blend(tones[1], '#2E2A4C', 0.35 * par), 3, 0.35); }
  const p: Pt[] = []; for (let x = a; x <= b; x += 0.9) p.push([x, y(x)]); l.sheet([[a, 9, 1], [a, y(a), 1], ...p.slice(1, -1), [b, y(b), 1], [b, 9, 1]], { paint: (x, v) => mix3(mix3(hex(tones[0]), hex(tones[1]), clamp((v - y(x)) / 2.4, 0, 1)), hex(mist), 0.25), shade: { dx: 0.06, dy: -0.08, soft: 0.4, alpha: 0.2 }, step: 0.4, fill: 1, depth: 1.1, hatch: Hatch.slope, follow: y }); return l;
}

// ---- inside ----
/** Yellow paper that the sun has eaten, over panels of mahogany. base(x): where the floor is there. */
function wall(l: LayerBuilder, x0: number, x1: number, base: (x: number) => number, slope: number) {
  const A = hex('#E6C878'), B = hex('#C9A258'), C = hex('#6E5260'), W = 1.5;
  for (let x = x0; x < x1 - 0.01; x += W) { const e = Math.min(x1, x + W + 0.1); l.sheet([[x, -30, 1], [e, -30, 1], [e, base(e) - 2.3, 1], [x, base(x) - 2.3, 1]], { paint: (a, y) => mix3(mix3(A, B, 0.5 + 0.3 * Math.sin(a * 0.8 + y * 0.4) + 0.2 * Math.sin(y * 1.3 - a)), C, clamp(smooth(base(a) - 8.5, base(a) - 15, y) * 0.75 + 0.25 * smooth(base(a) - 4, base(a) - 2, y), 0, 1)), shade: null, step: 0.9, fill: 0.6, line: 0, depth: 0.55, hatch: Hatch.fall }); }
  for (let x = x0 + 0.75, i = 0; x < x1; x += W, i++) { l.sheet([[x - 0.2, -30, 1], [x + 0.2, -30, 1], [x + 0.2, base(x) - 2.3, 1], [x - 0.2, base(x) - 2.3, 1]], { paint: (_a, y) => mix3(hex('#D6A79A'), hex('#8E6670'), clamp(smooth(base(x) - 8.5, base(x) - 15, y) + 0.25, 0, 1)), shade: null, step: 1, fill: 0.7, line: 0.2, depth: 0.1 });
    for (let y = base(x) - 3.2 - 0.55 * (i % 2); y > base(x) - 12; y -= 1.1) { l.sheet([[x, y - 0.3], [x + 0.13, y - 0.06], [x, y + 0.2], [x - 0.13, y - 0.06]], { paint: '#B4787A', shade: null, step: 0.1, line: 0, depth: 0.1 }); L(l, [[x - 0.6, y + 0.3], [x - 0.75, y + 0.12], [x - 0.9, y + 0.3]], 0.014, '#B58C46'); } }
  // Panels.
  const q = (x: number, v: number): Pt => [x, base(x) + v, 1];
  l.sheet([q(x0, -2.4), q(x1, -2.4), q(x1, slope ? 1 : 0), q(x0, slope ? 1 : 0)], { paint: (x, y) => mix3(hex('#8E4E3E'), hex('#4E2A34'), clamp(0.3 + 0.25 * Math.sin(x * 9 + Math.sin(y) * 2) + (y - base(x) + 2.4) * 0.16, 0, 1)), shade: NEAR, step: 0.4, fill: 0.4, line: 0.5 });
  for (let x = x0 + 0.2; x + 1.3 < x1 + 0.2; x += 1.5) cut(l, [q(x + 0.14, -1.95), q(x + 1.18, -1.95), q(x + 1.18, slope ? -0.45 : -0.98), q(x + 0.14, slope ? -0.45 : -0.98)], { paint: (a, y) => mix3(hex('#A45E46'), hex('#5E3238'), clamp(0.35 + 0.3 * Math.sin(a * 11 + x + Math.sin(y * 2)) + (y - base(a) + 2) * 0.2, 0, 1)), shade: null, step: 0.3, fill: 0.3 }, 0.022);
  l.sheet([q(x0, -2.52), q(x1, -2.52), q(x1, -2.3), q(x0, -2.3)], { paint: '#C27C58', shade: NEAR, step: 0.5, line: 0.6 });
}
const flat = () => FLOOR, slope = (x: number) => Math.min(FLOOR, -((x - X0) / SW + 0.5) * SH + 0.1);
/** Somebody who lived here. The Grey has had their faces. */
function picture(l: LayerBuilder, x: number, y: number, w: number, h: number, kind: 'mand' | 'kone' | 'skab' | 'hund', r = 0) {
  const T = (a: number, b: number): Pt => [x + Math.cos(r) * a - Math.sin(r) * b, y + Math.sin(r) * a + Math.cos(r) * b], rect = (a: number, b: number): Pt[] => [[-a, -b], [a, -b], [a, b], [-a, b]].map(([p, q]): Pt => { const t = T(p!, q!); return [t[0], t[1], 1]; }), P = (p: [number, number][]) => p.map(([a, b]) => T(a * w, b * h));
  cut(l, rect(w + 0.16, h + 0.16), { paint: wood('#8A5A30', '#C6943E', '#F0CC7E', false, x), shade: S, step: 0.15 }, 0.035); cut(l, rect(w, h), { paint: (_x, b) => mix3(hex('#7C6A74'), hex('#4A4058'), clamp((b - y + h) / (2 * h), 0, 1)), shade: null, step: 0.2, fill: 0.25 }, 0.022);
  const dark = '#2C2438', face = '#B9B6BC'; { const [a, b] = [T(-w - 0.12, -h - 0.17), T(w + 0.14, -h - 0.17)]; l.strip([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.05], b], (t) => 0.06 * Math.sin(Math.PI * clamp(t, 0.06, 0.94)) + 0.01, { paint: '#DDD2CC', mat: Mat.sheet, line: 0.2, shade: null, step: 0.12 }); }
  if (kind === 'skab') { l.sheet(P([[-0.42, 0.85], [-0.46, -0.45], [-0.62, -0.55], [-0.6, -0.88], [-0.36, -0.66], [0.36, -0.66], [0.6, -0.88], [0.62, -0.55], [0.46, -0.45], [0.42, 0.85]]).map(([a, b]): Pt => [a, b, 1]), { paint: '#6E3A32', shade: null, step: 0.1, line: 0.5 }); L(l, P([[0, -0.4], [0, 0.8]]), 0.014); L(l, P([[-0.44, -0.42], [0.44, -0.42]]), 0.016); }
  else if (kind === 'hund') { l.sheet(P([[-0.7, 0.9], [-0.6, 0.1], [-0.2, -0.1], [-0.3, -0.6], [0.0, -0.45], [0.3, -0.5], [0.65, -0.1], [0.3, 0.05], [0.4, 0.9]]), { paint: dark, shade: null, step: 0.1, line: 0.4 }); }
  else { l.sheet(P([[-0.85, 1], [-0.7, 0.35], [-0.2, 0.15], [0.2, 0.15], [0.7, 0.35], [0.85, 1]]), { paint: dark, shade: null, step: 0.1, line: 0.4 }); l.sheet(P(kind === 'kone' ? [[-0.46, 0.05], [-0.5, -0.5], [0, -0.86], [0.5, -0.5], [0.46, 0.05]] : [[-0.5, -0.38], [-0.34, -0.5], [-0.3, -0.92], [0.3, -0.92], [0.34, -0.5], [0.5, -0.38]]), { paint: '#1E1828', shade: null, step: 0.1, line: 0 }); l.sheet(P([[-0.3, -0.1], [-0.28, -0.42], [0, -0.55], [0.28, -0.42], [0.3, -0.1], [0, 0.22]]), { paint: face, shade: null, step: 0.08, line: 0.4 }); for (const k of [-0.3, -0.1, 0.05]) L(l, P([[-0.34, k + 0.06], [0, k - 0.05], [0.36, k + 0.03]]), 0.02, '#8F8C96'); }
}
function hall(l: LayerBuilder) {
  // The end of the house, sawn through.
  wall(l, IN + 0.9, 46, flat, 0); cut(l, box(IN, -30, IN + 0.95, 0.2), { paint: wood('#A8803F', '#D9AE56', '#F3D27C'), shade: S, step: 0.8, fill: 0.4 }, 0.05);
  l.sheet(box(IN + 0.9, -11.3, 46, -10.6), { paint: wood(...MAH, false), shade: S, step: 0.6, fill: 0.3 });
  const x = GATE, w = 1.5, top = -6.9; cut(l, box(x - w - 0.34, top - 0.4, x + w + 0.34, FLOOR + 0.02), { paint: wood(...MAH, true, 2), shade: S, step: 0.3, fill: 0.3 }, 0.035);
  // Out there: the evening one has come from.
  l.sheet(box(x - w, top, x + w, FLOOR + 0.02), { paint: (_a, y) => mix3(mix3(hex('#4A68B4'), hex('#A9C4EE'), smooth(top, -2.8, y)), hex('#5A6E9C'), smooth(-2.0, -1.0, y)), shade: null, step: 0.3, fill: 0.4, line: 0 });
  l.sheet([[x - w, FLOOR, 1], [x - w, -2.1], [x - 0.6, -2.5], [x + 0.4, -2.2], [x + w, -2.7], [x + w, FLOOR, 1]], { paint: '#5D6FA2', shade: null, step: 0.2, line: 0.3 }); l.sheet([[x - 0.9, FLOOR, 1], [x - 0.1, -1.5], [x + 0.15, -2.2, 1], [x + 0.3, -1.5], [x + 0.9, FLOOR, 1]], { paint: '#B9C8E6', shade: null, step: 0.15, line: 0 });
  branches(l, rng(21), x + 0.35, -2.2, -1.62, 1.9, 0.07, '#3E4C80', 2, 0.3); l.sheet(oval(x - 0.55, -5.7, 0.4, 0.4, 12), { paint: '#F2F6FF', shade: null, step: 0.08, line: 0.2 });
  picture(l, 29.0, -5.9, 0.62, 0.85, 'mand', 0.05); picture(l, 31.0, -5.3, 0.55, 0.72, 'kone', -0.04); picture(l, 33.1, -5.8, 0.6, 0.9, 'skab', 0.09); picture(l, 30.1, -8.0, 0.5, 0.42, 'hund', -0.03);
  // The stairs begin in the dark behind an arch.
  const e = 36.6, dark: Pt[] = [[e - 1.55, FLOOR + 0.02, 1], [e - 1.55, -5.2, 1], [e - 1.2, -6.5], [e, -7.1], [e + 1.2, -6.5], [e + 1.55, -5.2, 1], [e + 1.55, FLOOR + 0.02, 1]];
  cut(l, dark.map(([a, b, c], i): Pt => { const k = 1.2; return [e + (a - e) * k, i === 0 || i === 6 ? b : b - 0.35, c] as Pt; }), { paint: wood(...MAH, true, 5), shade: S, step: 0.25, fill: 0.3 }, 0.035); l.sheet(dark, { paint: (_a, y) => mix3(hex('#0F0C1C'), hex('#3E2A3C'), smooth(-4, -0.7, y)), shade: null, step: 0.25, fill: 0.4 });
  for (let i = 0; i < 5; i++) { const k = 1 - i * 0.07, y = FLOOR - i * 0.5; cut(l, [[e - 1.35 * k, y, 1], [e - 1.3 * k, y - 0.42, 1], [e + 1.3 * k, y - 0.42, 1], [e + 1.35 * k, y, 1]], { paint: (_x, v) => mix3(mix3(hex('#9A5A46'), hex('#4A2A34'), clamp((v - y + 0.42) * 2.4, 0, 1)), hex('#171222'), i * 0.19), shade: null, step: 0.3, fill: 0.2 }, 0.022); l.strip([[e - 1.28 * k, y - 0.43], [e, y - 0.47], [e + 1.28 * k, y - 0.43]], () => 0.045, { paint: blend('#CDBFBC', '#171222', 0.15 + i * 0.18), mat: Mat.sheet, line: 0, shade: null, step: 0.3 }); }
  cut(l, [[e - 1.95, -3.1, 1], [e - 1.95, FLOOR + 0.3, 1], [e - 1.5, FLOOR + 0.3, 1], [e - 1.5, -3.1, 1], [e - 1.42, -3.25, 1], [e - 1.6, -3.4], [e - 1.5, -3.75], [e - 1.72, -3.95], [e - 1.95, -3.75], [e - 1.86, -3.4], [e - 2.03, -3.25, 1]], { paint: wood(...MAH), shade: S, step: 0.12 }, 0.035);
  // A small table nobody has laid for years.
  l.strip([[39.65, -3.02], [40.3, -3.1], [41.2, -3.05], [42.15, -3.02]], (t) => 0.09 * Math.sin(Math.PI * clamp(t, 0.06, 0.94)) + 0.01, { paint: '#DDD2CC', mat: Mat.sheet, line: 0.3, shade: null, step: 0.12 });
  cut(l, [[39.6, -3.0, 1], [42.2, -3.0, 1], [42.1, -2.75, 1], [39.7, -2.75, 1]], { paint: wood(...MAH, false), shade: S, step: 0.2 }, 0.03); for (const a of [39.9, 41.9]) cut(l, [[a - 0.1, -2.75, 1], [a + 0.1, -2.75, 1], [a + 0.05, FLOOR + 0.25, 1], [a - 0.05, FLOOR + 0.25, 1]], { paint: MAH[1], shade: null, step: 0.2 }, 0.022);
}
const ROWS = [FLOOR, -0.42, 0.02, 0.62, 1.42, 2.5, 4, 6.4, 10];
function floors(l: LayerBuilder) {
  // The garden, a path, and then boards.
  const r = rng(12), g = (x: number) => 0.1 * Math.sin(x * 0.6) + 0.05 * Math.sin(x * 1.7);
  const top: Pt[] = []; for (let x = -28; x <= IN + 0.3; x += 1.4) top.push([x, g(x)]); l.sheet([[-28, 13, 1], ...top, [IN + 0.3, 13, 1]], { paint: (x, y) => mix3(mix3(hex('#B7A877'), hex('#6A6C86'), smooth(0, 1.5, y - g(x))), hex('#37355C'), smooth(1.2, 4.2, y)), shade: S, step: 0.3, fill: 0.8, line: INK, hatch: Hatch.slope, follow: g });
  l.sheet([[HX - 1.0, 0.2, 1], [HX + 1.3, 0.2, 1], [HX + 1.0, 1.0], [HX - 0.4, 2.0], [HX - 1.6, 3.2], [HX - 2, 8, 1], [HX - 7.5, 8, 1], [HX - 5.2, 3.0], [HX - 2.8, 1.5]], { paint: (_x, y) => mix3(hex('#D9CDB4'), hex('#7E7694'), smooth(0.2, 4, y)), shade: null, step: 0.25, fill: 0.5, line: 0.5 });
  for (let i = 0; i < 70; i++) { const x = -18 + 36 * r(), y = 0.4 + 2.6 * r(), w = 0.3 + 0.5 * r(); L(l, [[x, y], [x + w * 0.5, y - 0.05], [x + w, y + 0.02]], 0.03, r() < 0.5 ? '#D3C48C' : '#5A5C80'); }
  const A = hex('#B98468'), B = hex('#8A5A54'), C = hex('#46304A'), a0 = IN + 0.9, a1 = X0 + 0.3;
  l.sheet(box(44, FLOOR, a1, 13), { paint: (x, y) => { let n = 0; while (n < ROWS.length - 1 && y > ROWS[n + 1]!) n++; return mix3(mix3(A, B, 0.45 + 0.25 * Math.sin(y * 7 / (1 + n * 0.4) + Math.sin(x * 0.5 + n * 2) * 1.5) + 0.25 * Math.sin(n * 2.4 + Math.floor((x + n * 3.7) / 5.5) * 1.9)), C, clamp((y - 0.6) / 4.2, 0, 1)); }, shade: S, step: 0.9, fill: 0.55, depth: 0.55, line: 0.8, hatch: Hatch.level });
  for (let n = 1; n < ROWS.length; n++) { const y = ROWS[n]!; L(l, [[46, y], [a1, y]], 0.018 + 0.006 * n, '#3E2C46'); for (let x = Math.ceil((46 + n * 3.7) / 5.5) * 5.5 - n * 3.7; x < a1; x += 5.5) L(l, [[x, ROWS[n - 1]!], [x + 0.02, y]], 0.02 + 0.004 * n, '#3E2C46'); }
  // Dust as thick as snow: pale where it has blown up against the wall, and thinner and darker out towards us, where the boards show through it.
  const d: Pt[] = []; for (let x = a0; x <= 45.7; x += 0.8) d.push([x, FLOOR + 0.06 - 0.2 * Math.abs(Math.sin(x * 0.8)) - 0.12 * Math.sin(x * 2.1)]);
  l.sheet([[a0, 13, 1], [a0, FLOOR, 1], ...d, [46, FLOOR, 1], [46, 13, 1]], { paint: (x, y) => { let n = 0; while (n < ROWS.length - 1 && y > ROWS[n + 1]!) n++; const k = clamp(0.5 + 0.3 * Math.sin(x * 0.7 + y * 2.1) + 0.2 * Math.sin(x * 1.9 - y * 3) + 0.1 * Math.sin(n * 2.4 + Math.floor((x + n * 3.7) / 5.5) * 1.9), 0, 1); return mix3(mix3(mix3(hex('#F4EADF'), hex('#CDBDBB'), smooth(-0.8, -0.35, y)), mix3(hex('#A8928E'), hex('#7E6872'), k), smooth(-0.5, 0.5, y)), hex('#35263F'), smooth(0.5, 3.6, y)); }, shade: { dx: 0, dy: 0.1, soft: 0.25, alpha: 0.35 }, step: 0.3, fill: 0.34, line: 0.5, hatch: Hatch.level });
  for (let n = 2; n < ROWS.length; n++) { const y = ROWS[n]!; for (let x = a0 + 0.3; x < 45.4;) { const w = 1.6 + 3.6 * r(), e = Math.min(45.6, x + w); L(l, [[x, y], [(x + e) / 2, y + 0.015], [e, y]], 0.016 + 0.007 * n, '#4A3648'); x = e + 0.25 + 0.9 * r(); } for (let x = Math.ceil((a0 + n * 3.7) / 5.5) * 5.5 - n * 3.7; x < 45.4; x += 5.5) if (r() < 0.75) L(l, [[x, ROWS[n - 1]! + 0.06], [x + 0.02, y]], 0.016 + 0.004 * n, '#4A3648'); }
  // Drifts: little ridges with light on them.
  for (let i = 0; i < 46; i++) { const x = a0 + 1 + 23 * r(), y = -0.4 + 2.4 * r() * r(), w = 0.7 + 1.5 * r(); if (x + w < 45.5) l.strip([[x, y], [x + w * 0.45, y - 0.07], [x + w, y + 0.01]], (t) => 0.045 * Math.sin(Math.PI * clamp(t, 0.03, 0.97)), { paint: r() < 0.65 ? '#E6D8CE' : '#7A6570', mat: Mat.sheet, line: 0, shade: null, step: 0.2 }); }
}
function stairs(l: LayerBuilder) {
  // All of it one piece, then board by board.
  const p: Pt[] = [[X0, 14, 1]]; for (let i = 0; i < N; i++) p.push([X0 + i * SW, high(i), 1], [X0 + (i + 1) * SW, high(i), 1]); p.push([X0 + N * SW + 14, high(N), 1], [X0 + N * SW + 14, 14, 1]);
  l.sheet(p, { paint: (x, y) => { const d = y - high(step(x)); return mix3(mix3(hex('#7C4238'), hex('#4A2834'), 0.4 + 0.3 * Math.sin(y * 9 + Math.sin(x)) + 0.3 * smooth(0, 2, d)), hex('#1F1728'), smooth(0.6, 5, d)); }, shade: S, step: 0.5, fill: 0.5, depth: 1.1, line: 0.6, hatch: Hatch.fall });
  for (let i = 0; i < N; i++) { const x = X0 + i * SW, y = high(i); l.sheet(box(x + 0.02, y + 0.1, x + SW, y + SH + 0.06), { paint: (a, b) => mix3(hex('#8E5042'), hex('#3E2430'), clamp((b - y) * 0.9 + 0.2 * Math.sin(a * 14 + i), 0, 1)), shade: null, step: 0.3, fill: 0.3, line: 0.4 }); cut(l, [[x - 0.13, y - 0.02, 1], [x + SW + 0.02, y - 0.02, 1], [x + SW + 0.02, y + 0.14, 1], [x - 0.13, y + 0.14, 1]], { paint: (a) => mix3(hex('#E0A074'), hex('#A8664A'), clamp((a - x) * 0.7 + 0.15 * Math.sin(a * 9 + i * 3), 0, 1)), shade: NEAR, step: 0.3 }, 0.026); if (i % 3 === 1) L(l, [[x + 0.3, y + 0.3], [x + 0.5, y + 0.5], [x + 0.46, y + 0.75]], 0.014); }
  // Under them: panels that follow the slope, a low door that will not quite shut, and what the spiders have made of it.
  const under = (x: number) => -((x - X0) / SW) * SH + SH + 0.62;
  for (let i = 0; i < 8; i++) { const a = X0 + 3.1 + i * 2.15, b = a + 1.85; if (i === 4) continue; cut(l, [[a, under(a), 1], [b, under(b), 1], [b, Math.min(1.2, under(a) + 9), 1], [a, Math.min(1.2, under(a) + 9), 1]], { paint: (x, y) => mix3(mix3(hex('#9A5A48'), hex('#5A3038'), clamp(0.4 + 0.3 * Math.sin(x * 10 + Math.sin(y * 1.3) * 2) + 0.05 * (y - under(a)), 0, 1)), hex('#2A1A2C'), smooth(3, 8, y - under(x))), shade: null, step: 0.3, fill: 0.4 }, 0.03); for (const q of [[[a + 0.16, 1], [a + 0.16, under(a) + 0.2]], [[a + 0.16, under(a) + 0.2], [b - 0.16, under(b) + 0.36]], [[b - 0.16, under(b) + 0.36], [b - 0.16, 1]]] as Pt[][]) L(l, q, 0.022, '#C07C5C'); }
  { const a = X0 + 11.7, b = a + 1.85, t = under(a) + 0.3; cut(l, [[a - 0.12, 1, 1], [a - 0.12, t - 0.14, 1], [b + 0.12, t - 0.14, 1], [b + 0.12, 1, 1]], { paint: wood('#54323A', '#8E5344', '#C27C58', true, 4), shade: S, step: 0.3, fill: 0.3 }, 0.035); cut(l, [[a + 0.06, 1, 1], [a + 0.06, t + 0.04, 1], [b - 0.05, t + 0.04, 1], [b - 0.05, 1, 1]], { paint: '#0E0914', shade: null, step: 0.3 }, 0.03); cut(l, [[a + 0.3, 1, 1], [a + 0.3, t + 0.16, 1], [b - 0.05, t + 0.05, 1], [b - 0.05, 1, 1]], { paint: wood('#4A2A34', '#7E4638', '#AE6A4E', true, 9), shade: null, step: 0.3, fill: 0.3 }, 0.035);
    for (const x of [a + 0.72, a + 1.2]) L(l, [[x, t + 0.2], [x - 0.02, t + 3], [x + 0.01, 1]], 0.018); for (const y of [t + 0.6, t + 4.4]) cut(l, [[b - 0.02, y - 0.07, 1], [b - 0.7, y - 0.03], [b - 0.82, y + 0.02], [b - 0.7, y + 0.07], [b - 0.02, y + 0.09, 1]], { paint: '#4E4658', shade: null, step: 0.1 }, 0.02); cut(l, oval(a + 0.48, t + 2.5, 0.09, 0.11, 9), { paint: '#D9AE5C', shade: LIFT, step: 0.05 }, 0.02);
    // A web in the corner between the steps and the door.
    const c: Pt = [b + 0.16, under(b) - 0.1], ray = [0.12, 0.5, 0.92, 1.32, 1.72].map((w, i) => { const q = [2.1, 2.5, 2.3, 2.6, 2.0][i]!; return (k: number): Pt => [c[0] + Math.cos(w) * q * k, c[1] + Math.sin(w) * q * k]; }); for (const g of ray) ink(l, [c, g(1)], 0.012, { open: true, paint: '#C9BCC8' }); for (const k of [0.28, 0.48, 0.7, 0.92]) for (let i = 0; i + 1 < ray.length; i++) { const p = ray[i]!(k), q = ray[i + 1]!(k * 0.98), m: Pt = [(p[0] + q[0]) / 2 - (((p[0] + q[0]) / 2) - c[0]) * 0.1, (p[1] + q[1]) / 2 - (((p[1] + q[1]) / 2) - c[1]) * 0.1]; ink(l, [p, m, q], 0.01, { open: true, paint: '#C9BCC8' }); } ink(l, [ray[2]!(0.7), [ray[2]!(0.7)[0], ray[2]!(0.7)[1] + 1.1]], 0.008, { open: true, paint: '#C9BCC8' }); { const [x, y] = ray[2]!(0.7); cut(l, oval(x, y + 1.2, 0.09, 0.12, 8), { paint: '#1A1220', shade: null, step: 0.05 }, 0.02); for (const d of [-1, 1]) for (const k of [0, 1, 2]) ink(l, [[x, y + 1.18], [x + d * 0.2, y + 1.02 + k * 0.1], [x + d * 0.27, y + 1.2 + k * 0.11]], 0.012, { open: true, paint: '#1A1220' }); } }
  // The runner that once was pink.
  for (let i = 0; i < N; i++) { const x = X0 + i * SW, y = high(i); l.sheet([[x + 0.2, y - 0.05, 1], [x + SW - 0.1, y - 0.05, 1], [x + SW - 0.14, y + 0.03, 1], [x + 0.14, y + 0.03, 1]], { paint: '#C98C90', shade: null, step: 0.2, line: 0.2, depth: 0.1 }); }
}
function upstairs(l: LayerBuilder) {
  cut(l, box(45.6, -30, 46.6, 0.2), { paint: wood(...MAH), shade: S, step: 0.8, fill: 0.4 }, 0.05);
  wall(l, 46.6, 84, slope, 1);
  picture(l, 51.2, slope(51.2) - 5.3, 0.55, 0.72, 'kone', -0.1); picture(l, 54.6, slope(54.6) - 6.2, 0.66, 0.9, 'mand', 0.07); picture(l, 58.6, slope(58.6) - 5.2, 0.5, 0.5, 'hund', -0.05); picture(l, 61.0, slope(61) - 6.0, 0.6, 0.9, 'skab', 0.12);
}
function rail(l: LayerBuilder) {
  // The rail: turned posts and a handrail worn by hands.
  for (let i = 0; i < N; i++) for (const k of [0.3, 0.85]) { const x = X0 + (i + k) * SW, a = high(i), b = slope(x) - 2.15; l.strip([[x, a], [x, (a + b) / 2], [x, b]], (t) => 0.05 + 0.03 * Math.sin(t * 9) ** 2, { paint: wood('#5E3034', '#8E4E3E', '#C07C58', true, i), mat: Mat.sheet, line: 0.5, shade: NEAR, step: 0.16 }); }
  l.strip([[X0 - 0.3, slope(X0) - 2.1], [X0 + 9, slope(X0 + 9) - 2.2], [X0 + 22, slope(X0 + 22) - 2.2]], () => 0.13, { paint: '#C9855E', mat: Mat.sheet, shade: NEAR, step: 0.6 }); l.strip([[X0 - 0.3, slope(X0) - 2.17], [X0 + 9, slope(X0 + 9) - 2.28], [X0 + 22, slope(X0 + 22) - 2.28]], () => 0.03, { paint: '#F2C094', mat: Mat.sheet, line: 0, shade: null, step: 0.6 });
}
const scene = (): Scene => {
  const ground = new LayerBuilder(1), near = new LayerBuilder(0.9), r = rng(9); floors(ground);
  fence(near, -17, -4.9, 3); fence(near, 8.6, 18.6, 5); house(near); for (let x = -16; x < 19; x += 0.9 + 1.5 * r()) if (x < 1.2 || x > 5) tuft(near, r, x, 0.12, { n: 5 + Math.floor(3 * r()), h: 0.45 + 0.5 * r(), w: 0.035, lean: 0.4, paints: ['#C9B87C', '#8A8668', '#E0CE92'], cast: true });
  branches(near, r, -9.5, 0.3, -1.45, 8.5, 0.34, '#3E3758', 4, 0.5); hall(near); upstairs(near);
  return {
    sky: { top: hex('#232A5E'), mid: hex('#5A6EAE'), low: hex('#E6BFB4'), band: hex('#8C86B4'), sun: hex('#F6DCC4'), horizon: 0.72, sunAt: [-0.28, 0.1, 0.34, 0.2], cloud: [0.42, 0.5, 0.35, 0.35] },
    far: [{ paper: hills(0.14, -2.0, 3, ['#C6B2C4', '#9A96BE'], '#E3C2BE', 0, 5), par: 0.14, thick: 0.03, haze: 0.14, soft: 1.8 }, { paper: hills(0.3, -1.3, 8, ['#A79CB6', '#7A7BAA'], '#C8AEBA', 5, 4), par: 0.3, thick: 0.04, haze: 0.08, soft: 1.3 }, { paper: hills(0.55, -0.7, 15, ['#8F8CA0', '#55578A'], '#9C92AC', 5, 2), par: 0.55, thick: 0.06, haze: 0.03, soft: 1 }],
    ground: { paper: ground, par: 1, thick: 0.08, push: true }, near: [{ paper: near, par: 1, thick: 0.07, push: true }],
    front: [bank({ x0: -18, x1: 17, seed: rng(44), sill: -9.5, earth: ['#3E4066', '#1E1F3C'], stone: ['#6A6A90', '#2C2D50'], plant: (l, x, y, s) => tuft(l, rng(Math.round(x * 10)), x, y, { n: 9, h: 1.6 * s, w: 0.07, lean: 0.5, paints: ['#4A4C74', '#5E5E82', '#34365C'] }) })],
    air: hex('#C4B4C6'), shade: hex('#1E1A3C'), sun: [-4, -1, 0.5], cast: [0.9, 0.22, 0.3], light: { x: -0.55, y: -0.83, color: [0.98, 0.98, 1.02] }, grade: { warm: [1.04, 1, 0.95], cool: [0.95, 0.97, 1.06], sun: [0.4, 0.5] },
    night: { dark: [0.50, 0.53, 0.74], dusk: [0.80, 0.80, 0.84], deep: 0.9, calm: 0.85, sky: 1.4, hue: 0.12 }, wind: 0.5,
  };
};
// ---- figures ----
/** The front door from inside, hinged at 0,0. Its two faces: open it stands a little towards us. */
const DW = 2.96, DH = 6.16, leaf = (k: number) => (l: LayerBuilder) => { cut(l, [[0, -DH, 1], [DW, -DH + k, 1], [DW, -k, 1], [0, 0, 1]], { paint: wood(...MAH, true, 3), shade: null, step: 0.25, fill: 0.3 }, 0.045); for (const [a, b] of [[-DH + 0.4, -3.3], [-2.9, -0.4]] as const) for (const x of [0.3, 1.62]) cut(l, [[x, a + k * 0.5, 1], [x + 1.05, a + k * 0.7, 1], [x + 1.05, b - k * 0.5, 1], [x, b - k * 0.3, 1]], { paint: wood('#3E2028', '#73392F', '#A5614A', true, x), shade: null, step: 0.25, fill: 0.3 }, 0.025); cut(l, oval(DW - 0.2, -3.05, 0.12, 0.12, 9), { paint: '#E3B766', shade: LIFT, step: 0.05 }, 0.022); };
const doorDef: PuppetDef = { free: 0.05, parts: [{ name: 'blad', at: [0, 0], draw: leaf(0) }, { name: 'aaben', at: [0, 0], draw: leaf(-0.35) }] };
/** The evening lies on the floor as long as the door is open. */
const evening: PuppetDef = { free: 0.85, parts: [{ name: 'lys', at: [0, 0], draw: (l) => l.sheet([[-1.5, 0, 1], [1.5, 0, 1], [3.1, 2.2, 1], [-1.3, 2.2, 1]], { paint: (_x, y) => mix3(hex('#BFD4FF'), hex('#7C96D8'), clamp(y / 2.2, 0, 1)), shade: null, step: 0.3, fill: 0.4, line: 0, depth: 0.55 }) }] };
const PRINTS = Array.from({ length: 7 }, (_, i) => GATE + 0.5 + i * 0.94), PAWS = Array.from({ length: 11 }, (_, i) => GATE - 0.3 + i * 0.44);
/** When she sets her foot in each of them. */
const TREAD = PRINTS.map((x) => { let a = 0, b = 1; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (lerp(GATE + 0.2, 32, smooth(0, 1, m)) < x) a = m; else b = m; } return 0.3 + 3.4 * a; });
/** The sole of a boot, pressed down to the boards: the dust has been pushed up around it. Seen from low down, so it is flat. */
const sole = (l: LayerBuilder, far: boolean) => { const q = (k: number, p: [number, number][]): Pt[] => p.map(([x, y]) => [x * k + (k > 1 ? -0.01 : 0), y * k * (far ? 0.9 : 1) - (k > 1 ? 0.015 : 0)]), toe: [number, number][] = [[-0.14, -0.1], [0.12, -0.155], [0.36, -0.15], [0.53, -0.06], [0.54, 0.05], [0.38, 0.14], [0.1, 0.13], [-0.12, 0.085]], heel: [number, number][] = [[-0.52, -0.06], [-0.4, -0.115], [-0.24, -0.1], [-0.23, 0.09], [-0.4, 0.11], [-0.52, 0.05]];
  for (const c of [toe, heel]) { l.sheet(c.map(([x, y]): Pt => { const mx = c === toe ? 0.2 : -0.38; return [mx + (x - mx) * 1.2, y * 1.42 - 0.012]; }), { paint: '#EADCD2', shade: null, step: 0.06, depth: 0.1, line: 0.2 }); l.sheet(q(1, c), { paint: (_x, y) => mix3(hex('#2C1C2C'), hex('#55394A'), clamp(0.5 + y * 3, 0, 1)), shade: null, step: 0.05, depth: 0.1, line: 0 }); }
  for (const x of [0.02, 0.15, 0.28, 0.41]) l.strip([[x - 0.03, -0.12 + 0.05 * (x > 0.35 ? 1 : 0)], [x + 0.02, 0], [x - 0.02, 0.11 - 0.03 * (x > 0.35 ? 1 : 0)]], () => 0.016, { paint: '#9C8488', mat: Mat.sheet, line: 0, shade: null, step: 0.05 }); L(l, [[-0.38, -0.08], [-0.36, 0.08]], 0.014, '#9C8488'); };
const paw = (l: LayerBuilder) => { const dot = (a: number, b: number, s: number, c: string) => l.sheet(oval(a, b, s, s * 0.55, 8), { paint: c, shade: null, step: 0.04, depth: 0.1, line: 0 }); for (const [g, c] of [[1.45, '#E2D3CB'], [1, '#33212F']] as const) { dot(-0.02, 0, 0.1 * g, c); for (const [x, y] of [[0.085, -0.07], [0.155, -0.027], [0.155, 0.03], [0.08, 0.07]] as const) dot(x, y, 0.042 * g, c); } };
const printDef: PuppetDef = { free: 0.06, parts: [
  ...PRINTS.map((x, i): PartDef => ({ name: `s${i}`, at: [x, i % 2 ? -0.08 : 0.24], draw: (l) => sole(l, i % 2 === 1) })), ...PAWS.map((x, i): PartDef => ({ name: `p${i}`, at: [x, 0.74 + 0.2 * (i % 2)], draw: paw })),
] };
/** Nat's shadow, and it is not a small one: a head with pointed ears that comes up over the rail, and a tail behind it. It stands at 0,0, 11 tern to the tips of its ears. */
const CATSHADE: Pt[] = [[-3.3, 7, 1], [-3.1, 0], [-2.7, -2.2], [-1.75, -4.0], [-1.45, -5.0], [-2.25, -5.9], [-2.6, -7.1], [-2.4, -8.5], [-2.35, -11.1, 1], [-1.0, -9.25], [0, -9.1], [1.05, -9.3], [2.5, -11.4, 1], [2.45, -8.5], [2.65, -7.1], [2.25, -5.9], [1.5, -5.0], [1.9, -4.0], [3.0, -2.2], [3.5, 0], [3.7, 7, 1]];
const TAILSHADE: Pt[] = [[-4.9, 7, 1], [-4.95, 0], [-5.7, -3.2], [-5.55, -6.0], [-4.75, -7.7], [-5.1, -9.0], [-5.7, -9.5], [-5.5, -9.95], [-4.4, -9.4], [-3.95, -7.8], [-4.7, -5.9], [-4.85, -3.4], [-4.0, 0], [-3.9, 7, 1]];
/** The same outline a little wider, or narrower. */
const swell = (p: Pt[], k: number): Pt[] => p.map(([x, y, c], i) => { const a = p[(i + p.length - 1) % p.length]!, b = p[(i + 1) % p.length]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [x + ((a[1] - b[1]) / l) * k, y + ((b[0] - a[0]) / l) * k, c] as Pt; });
/** Thin skins on top of each other, each a little smaller: that makes the edge soft, and the middle dark. */
const SKINS = 11, shadowDef: PuppetDef = { free: 0, parts: Array.from({ length: SKINS }, (_, i): PartDef => ({ name: `s${i}`, at: [0, 0], draw: (l) => { for (const c of [CATSHADE, TAILSHADE]) l.sheet(swell(c, -0.36 + (0.58 * i) / (SKINS - 1)), { paint: '#160B22', shade: null, step: 0.22, line: 0, depth: 0.24 }); } })) };
/** The stairs and the rail stand in front of that wall, and so in front of what falls on it. */
const stairsDef: PuppetDef = { free: 0, parts: [{ name: 'trappe', at: [0, 0], draw: (l) => { stairs(l); rail(l); } }] };
/** At the foot of the stairs there is nothing but dark. */
const gloom: PuppetDef = { free: 0, parts: [0, 1, 2, 3].map((i): PartDef => ({ name: `m${i}`, at: [0, 0], draw: (l) => l.sheet([[-14, -14, 1], [-3.4 - i * 1.5, -14, 1], [-1.6 - i * 1.5, -4], [-0.2 - i * 1.3, 1.5], [1.4 - i, 9, 1], [-14, 9, 1]], { paint: '#000000', shade: null, step: 0.6, line: 0, depth: 0.1 }) })) };
/** A cold breath of light in the round window. */
const windowDef: PuppetDef = { free: 0.9, parts: [{ name: 'g', at: [0, 0], draw: (l) => { l.sheet(oval(0, 0, 0.7, 0.72), { paint: (x, y) => mix3(hex('#F2F5FF'), hex('#9AA2B4'), clamp(Math.hypot(x, y) * 1.3, 0, 1)), shade: null, step: 0.1, fill: 0.15, line: 0 }); for (const q of [[[-0.72, 0], [0.72, 0]], [[0, -0.74], [0, 0.74]]] as Pt[][]) l.strip(q, () => 0.055, { paint: '#70737E', mat: Mat.sheet, line: 0.3, shade: null, step: 0.3 }); } }] };

const set: SetDef = {
  id: '4a', ground, scene,
  cast: { doer: { def: doorDef, order: -8 }, aften: { def: evening, order: -12 }, spor: { def: printDef, order: -11 }, skygge: { def: shadowDef, order: -20 }, trappe: { def: stairsDef, order: -18 }, mulm: { def: gloom, order: 6 }, rude: { def: windowDef, order: -5 } },
  lygte: { r: 7.5, k: 1 }, weather: [{ kind: 'stoev', rate: 0.14, wind: 0.1, colors: ['#E6E2EE', '#F0DCC0'] }], sound: [{ bed: 'hus' }], step: 'trae', music: 'skab',
  stations: [
    // 1: the yellow runs up the house from its door. Only the round window stays as it was.
    { side: 1, x: 0, zoom: 0.82, y: -2.25, sif: { x: -5.6 }, sifEnd: { x: -5.3, pose: 'op' }, nat: { x: -3.5, pose: 'sid' }, dur: 6, farve: 0.9, fra: { x: HX, y: -1.2 }, play: (s) => {
      s.lamps = []; s.p('mulm').shown = false; if (s.t > 0.3 && s.t < 3.6) s.pose('loeft'); s.lantern = { k: 0.5 + 0.6 * s.k(0.4, 1), r: 1 }; s.lyd(0.5, 'taend', 0.5); const c = H(0.05, -9.55), q = s.p('rude'), mew = s.puls(3.5, 3.7, 3.9, 4.3) + 0.8 * s.puls(4.5, 4.7, 4.9, 5.5); q.x = c[0]; q.y = c[1]; q.alpha = 0.85 * mew; q.shown = mew > 0;
      if (s.t >= 0) { s.lamp(HX, -1.8 - 7 * s.k(1, 3), 5.5, 0.6 * s.puls(0.9, 1.5, 4.6, 6) + 0.25 * s.k(1, 2), [1, 0.84, 0.5]); s.lamp(c[0], c[1], 2.4, 0.5 * mew, [0.8, 0.9, 1.1]); } s.lyd(3.5, 'mjav', 0.5); s.lyd(4.5, 'mjav', 0.35); // a cat's miaow, far up in a house
      if (s.t > 3.5) s.after.push(() => { s.nat.joint('hoved').r -= 0.34 * s.k(3.5, 3.9); });
    } },
    // 2: nobody has touched the door.
    { side: 2, x: HALL - 0.1, zoom: 1.2, y: 0.05, sif: { x: GATE + 0.2 }, sifEnd: { x: 32.0 }, nat: { x: GATE - 1.2, y: 0.55 }, natEnd: { x: 29.4, y: 0.55 }, dur: 7, play: (s) => {
      s.lamps = []; s.p('mulm').shown = false; const q = s.p('doer'), shut = s.t < 0 ? 0 : s.k(3.7, 5.9, 'lige') ** 1.5, a = lerp(1.95, 0, shut), c = Math.cos(a), wide = clamp(1 - Math.max(c, 0), 0, 1) ; q.x = GATE - DW / 2; q.y = FLOOR; for (const [n, on] of [['blad', a < 0.5 ? 1 : 0], ['aaben', smooth(0, 0.5, a)]] as const) { q.joint(n).a = on; /* the one fades over the other, and it is flat when it shuts */ q.joint(n).sx = Math.abs(c) < 0.03 ? 0.03 : c; }
      const e = s.p('aften'), open = c > 0 ? wide : 1; e.x = GATE; e.y = FLOOR + 0.05; e.alpha = 0.34 * open * s.k(0, 0.6); e.sx = Math.max(0.02, open); e.x = GATE + 1.5 * (1 - open); e.shown = open > 0.01 && s.t > -0.5; s.lamp(GATE, -3, 4.2, 0.5 * open, [0.62, 0.78, 1.2]);
      const sif = lerp(GATE + 0.2, 32, smooth(0, 1, s.k(0.3, 3.7, 'lige'))), nat = lerp(GATE - 1.2, 29.4, smooth(0, 1, s.k(0.7, 4.3, 'lige'))); if (s.t >= 0) { s.sif.x = sif; s.nat.x = nat; s.sif.flip = s.nat.flip = 1; } s.nat.order = 2; TREAD.forEach((at, i) => s.burst({ kind: 'stoev', at, x: PRINTS[i]! + 0.1, y: 0, n: 5, force: 1.5, life: 0.9, size: 0.1, seed: i + 2, colors: ['#DCCFC8', '#BBAAB0'] }));
      const p = s.p('spor'); PRINTS.forEach((x, i) => { p.joint(`s${i}`).a = s.t < 0 ? 0 : smooth(x - 0.1, x + 0.2, sif); }); PAWS.forEach((x, i) => { p.joint(`p${i}`).a = s.t < 0 ? 0 : smooth(x - 0.1, x + 0.2, nat); });
      s.lyd(3.8, 'knirk', 0.7); s.lyd(5.9, 'brag', 0.6); s.ryst(5.9, 0.07, 0.35); s.burst({ kind: 'stoev', at: 5.92, x: GATE + 0.6, y: -0.4, n: 24, force: 2.6, life: 2, size: 0.28, colors: ['#DAD4E0'] }); if (s.t > 5.95) { s.sif.flip = s.nat.flip = -1; s.pose('bange'); s.kat('hvaes'); }
    } },
    // 3: something very big with pointed ears comes up behind her.
    { side: 3, x: UP - 0.4, zoom: 1.22, y: -4.45, sif: { x: mid(6) }, sifEnd: { x: mid(8) }, nat: { x: 45.2, y: 1.8 }, dur: 7.4, play: (s) => {
      s.lamps = []; const climb = (t: number, a: number, n: number, each: number) => { const q = clamp(t / each, 0, n), i = Math.floor(q), f = smooth(0.15, 0.85, q - i); return { x: mid(a) + (i + f) * SW, y: lerp(high(a + i), high(Math.min(a + n, a + i + 1)), smooth(0.1, 0.6, q - i)) }; };
      if (s.t >= 0) { const p = climb(s.t - 0.2, 6, 2, 0.75); s.sif.x = p.x; s.sif.y = p.y; s.sif.flip = 1; s.sif.mem.ground = p.y; } s.lyd(1.5, 'knirk', 0.9); if (s.t > 1.6 && s.t < 5.9) s.pose('bange'); s.lyd(3.0, 'knirk', 0.7);
      // Nat comes up out of the dark below while one looks at the shadow.
      const n = climb(s.t - 3.3, -1, 6, 0.45), gone = smooth(4.8, 6.2, s.t), grow = smooth(1.9, 4.1, s.t), q = s.p('skygge'); q.shown = s.t > 1.9 && s.t < 6.2; q.x = lerp(50.6, 53.0, grow) - 1.6 * gone; q.y = lerp(1.2, -0.6, grow) + 0.2 * gone; q.size = lerp(0.42, 0.95, grow) * (1 - 0.7 * gone); q.sy = lerp(0.75, 1.07, grow); q.r = 0.05 * grow * (1 - gone); q.sx = 1 + 0.015 * Math.sin(s.now * 1.6); for (let i = 0; i < SKINS; i++) q.joint(`s${i}`).a = 0.13 * s.k(1.9, 2.7) * (1 - s.k(5.4, 6.2));
      if (s.t >= 3.3) { s.nat.alpha = s.k(3.3, 4.3); s.nat.x = n.x; s.nat.y = n.y; s.nat.mem.ground = n.y; s.nat.flip = s.t > 6.1 ? -1 : 1; } for (let i = 0; i < 4; i++) s.lyd(4.4 + i * 0.45, 'pote', 0.6);
      const m = s.p('mulm'); m.x = 53.6 - 1.6 * s.k(3.9, 5.5); m.y = -3.5; for (let i = 0; i < 4; i++) m.joint(`m${i}`).a = 0.34 - 0.1 * s.k(4, 5.6); s.lamp(52.6, -5.2, 5, 0.5 * s.k(2, 3.4) + 0.2 * s.k(4.5, 5.5), [1, 0.78, 0.46]); if (s.t >= 5.0) s.sif.flip = -1;
    } },
  ],
};
export default set;
