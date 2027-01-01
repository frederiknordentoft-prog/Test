// Story 5, the shore: a storm at night. Storm blue, bottle green, foam, and one yellow beam that goes out.
import { clamp, easeInOut, lerp, smooth } from '../core/math';
import { hex } from '../core/palette';
import { rng, type Rng } from '../core/rng';
import { arm, armDef, DYB, EYE, moveDyb } from '../cast/dyb';
import { moveSael, SAELUNGE } from '../cast/sael';
import { Hatch, INK, LayerBuilder, Mat, mix3, wash, type Shade } from '../paper/builder';
import { tuft } from '../paper/flora';
import { bank } from '../paper/foreground';
import type { Pt } from '../paper/geom';
import type { Profile } from '../paper/ground';
import { rag } from '../paper/heaven';
import { on, pocket, slab, slopeStrokes, strata } from '../paper/land';
import { ribbons } from '../paper/reef';
import { rock, type Greys } from '../paper/rock';
import type { Scene } from '../paper/scene';
import { cut, ink, type PuppetDef } from '../stage/puppet';
import type { SetDef, Show } from '../stage/set';

const ST = [0, 24, 48, 72, 96];
const rise = (x: number) => -2.6 * smooth(99.5, 112, x);
const ground: Profile = []; for (let x = -24; x <= 124; x += 1.5) ground.push([x, 0.1 * Math.sin(x * 0.33 + 1) + 0.07 * Math.sin(x * 0.87) + rise(x)]);
const top = on(ground.map(([x, y]): Pt => [x, y]));
const STONE: Greys = [['#8FA6A8', '#34506A'], ['#6F8C92', '#28415A'], ['#A9B8B0', '#4A6272']];
const SAND: Shade = { dx: 0.06, dy: -0.08, soft: 0.5, alpha: 0.3 };
const FOAM = '#EEF3E6';

/** Storm swell: sharp crests, long round troughs, foam torn off the tops and running down their backs. */
export function swell(l: LayerBuilder, r: Rng, x0: number, x1: number, o: { y: number; amp: number; len: number; top: string; low: string; vein: string; foam: number; deep: number; drift: number; lip?: string; line?: number }) {
  const ph = r() * 9, seed = r(), high = (x: number) => o.amp * (0.55 + 0.45 * Math.sin(x * 1.7 / o.len + ph)), up = (x: number) => { const q = Math.abs(Math.sin(Math.PI * (x / o.len + 0.13 * Math.sin(x * 2.1 / o.len)))); return o.y - high(x) * (1 - q) ** 1.35 - 0.1 * o.amp * Math.sin(x * 7 / o.len); };
  const p: Pt[] = []; for (let x = x0; x <= x1; x += o.len / 9) p.push([x, up(x)]);
  const a = p[0]!, z = p[p.length - 1]!; l.sheet([[a[0], o.y + o.deep, 1], [a[0], a[1], 1], ...p.slice(1, -1), [z[0], z[1], 1], [z[0], o.y + o.deep, 1]], { paint: wash(o.top, o.low, o.y - o.amp * 0.7, o.y + Math.min(o.deep, 1.4 + o.amp)), shade: { dx: 0.05, dy: -0.12, soft: 0.4, alpha: 0.28 }, drift: o.drift, step: o.len / 12, depth: 0.55, fill: 1.3, seed, hatch: Hatch.level, line: o.line ?? 0.35 });
  const vein = (x: number, y: number, w: number, h: number, paint: string) => l.strip([[x, y], [x + w * 0.3, y - 0.07 * h * 6], [x + w * 0.7, y + 0.05 * h * 6], [x + w, y + 0.02]], (t) => h * Math.sin(Math.PI * clamp(t, 0.03, 0.97)) * (0.7 + 0.5 * Math.sin(t * 15 + x)), { paint, mat: Mat.sheet, line: 0, drift: o.drift, seed, shade: null, step: w / 7 });
  for (let k = 0, n = (x1 - x0) / o.len * 7; k < n; k++) { const x = x0 + (x1 - x0) * r(), d = r() ** 1.5; vein(x, up(x) + 0.12 + d * (0.7 + o.amp), o.len * (0.14 + 0.3 * r()), 0.014 + 0.02 * o.amp * r(), k % 3 ? o.vein : o.low); }
  for (let c = Math.ceil(x0 / o.len); c <= x1 / o.len; c++) { // crests
    let x = c * o.len, best = 9; for (let q = -0.25; q <= 0.25; q += 0.02) { const v = up(c * o.len + q * o.len); if (v < best) { best = v; x = (c + q) * o.len; } }
    if (high(x) < 0.4 * o.amp || r() > o.foam) continue;
    const w = o.len * (0.1 + 0.1 * r()), t: Pt[] = [], b: Pt[] = []; for (let i = 0; i <= 8; i++) { const q = -0.7 + (i / 8) * 1.9, X = x + q * w; t.push([X, up(X) - 0.05 * o.amp - 0.02]); b.unshift([X, up(X) + o.amp * (0.04 + 0.24 * r() * (1 - Math.abs(q - 0.2) / 1.3)) + 0.02]); }
    l.sheet([...t, ...b], { paint: o.lip ?? FOAM, mat: Mat.torn, shade: null, drift: o.drift, seed, step: w / 8, depth: 1.1, line: 0.4 });
    for (let i = 0; i < 3; i++) vein(x + w * (0.2 + 0.5 * i), up(x + w * (0.2 + 0.5 * i)) + 0.25 * o.amp + 0.08, w * (1.2 + r()), 0.02 + 0.025 * o.amp, o.lip ?? FOAM);
  }
}
const sea = (par: number, seed: number, o: Parameters<typeof swell>[4]) => { const l = new LayerBuilder(0.2 + 0.3 * par); swell(l, rng(seed), -14, 96 * par + 14, o); return l; };

function clouds(): LayerBuilder {
  const l = new LayerBuilder(0.2), r = rng(31);
  // The storm: torn banks, darkest on top, with one pale tear above the sea.
  for (const [x, y, w, h, a, b, t] of [[-13, -4.3, 17, 1.1, '#7FA5A8', '#5D8792', 0], [3, -4.6, 18, 1.3, '#6E98A0', '#4E7A88', -0.01], [-12, -5.7, 20, 2, '#4F7B8A', '#36607A', 0.02], [4, -6.2, 19, 2.3, '#456F82', '#2C5068', -0.02], [-15, -8, 22, 3, '#31566F', '#1E3C58', 0.02], [1, -8.8, 21, 3.4, '#2A4C68', '#182F4A', -0.02], [-14, -11.5, 34, 4.4, '#1D3853', '#10223A', 0], [-14, -15, 36, 5, '#14283F', '#0B1830', 0]] as const) rag(l, r, x, y, w, h, [a, b], 0.35, t, r() < 0.5 ? 1 : -1, true);
  return l;
}
function beach(): LayerBuilder {
  const l = new LayerBuilder(1), r = rng(5), pts = ground.map(([x, y]): Pt => [x, y]), wetS = hex('#A7AE9C'), mid = hex('#566E76'), deep = hex('#1C3148');
  l.sheet(slab(pts), { paint: (x, y) => { const d = y - top(x); return mix3(mix3(mix3(wetS, hex('#7C949A'), smooth(84, 96, x)), mid, clamp(d / 1.3, 0, 1)), deep, clamp((d - 0.9) / 2.2, 0, 1)); }, shade: SAND, step: 0.25, fill: 1.1, line: INK, hatch: Hatch.slope, follow: top });
  slopeStrokes(l, r, (x) => top(x) + 0.3, -20, 98, 80, 0.8, ['#C9CDB6', '#4E6872', '#8FA29A']);
  strata(l, { x0: -24, x1: 124, pts }, top, [{ k: 1.5, amp: 0.3, f: 0.27, paint: (_x, y) => mix3(hex('#3C5A68'), hex('#16283F'), clamp((y - 1.3) / 1.8, 0, 1)) }]);
  for (const [x, w] of [[-9, 0.6], [5, 0.8], [15, 0.5], [29, 0.7], [39, 0.6], [55, 0.8], [66, 0.6], [79, 0.7]] as const) pocket(l, r, x, top(x) + 0.75, w, ['#9DB0AC', '#5E7C86', '#C9CDBB', '#3E5B6C']);
  // Weed the sea has thrown up, in a long uneven line.
  for (let x = -18; x < 92; x += 1.4 + 3 * r()) { const w = 0.6 + 1.1 * r(); l.strip([[x, top(x) + 0.14], [x + w * 0.4, top(x + w * 0.4) + 0.05 + 0.1 * r()], [x + w, top(x + w) + 0.16]], (t) => (0.04 + 0.05 * r()) * Math.sin(Math.PI * clamp(t, 0.05, 0.95)) * (0.7 + 0.5 * Math.sin(t * 17)), { paint: r() < 0.5 ? '#2F5A4A' : '#41483E', shade: { dx: 0.02, dy: 0.05, soft: 0.06, alpha: 0.35 }, mat: Mat.sheet, line: 0.2, step: 0.12 }); }
  return l;
}
function shore(): LayerBuilder {
  const l = new LayerBuilder(0.9), r = rng(19);
  for (let x = -14; x < 90; x += 2.2 + 4.5 * r()) tuft(l, r, x, top(x) + 0.08, { n: 7 + Math.floor(6 * r()), h: 0.55 + 0.7 * r(), w: 0.035, lean: -0.75, dir: 1, paints: ['#7FA08C', '#4E7A6E', '#B7BE98'], cast: true });
  for (const [x, w, h] of [[-8.6, 0.8, 0.5], [-7.4, 0.4, 0.28], [6.6, 0.5, 0.3], [9.5, 1.0, 0.6], [10.9, 0.5, 0.35], [34.5, 0.9, 0.55], [36, 0.45, 0.3], [39, 0.7, 0.4], [57.2, 0.8, 0.45], [60, 1.1, 0.7], [61.6, 0.5, 0.35], [78.5, 0.9, 0.5], [81, 0.5, 0.3], [85.5, 1.2, 0.75], [87.2, 0.6, 0.4], [91, 0.5, 0.3], [103.8, 0.5, 0.3], [107.6, 0.9, 0.6]] as const) rock(l, r, x, top(x) + 0.16, w, h, STONE, { cast: true });
  // Flat stones for steps, up to the lighthouse.
  for (let i = 0; i < 9; i++) { const x = 99.6 + i * 1.1, y = top(x + 0.5) - 0.02; cut(l, [[x - 0.05, y + 0.12, 1], [x + 0.06, y - 0.1], [x + 0.98, y - 0.16], [x + 1.08, y + 0.06, 1], [x + 0.9, y + 0.24], [x + 0.1, y + 0.3]], { paint: wash('#B9C4BA', '#54707C', y - 0.15, y + 0.3), cast: y + 0.2 }, 0.025); }
  // A boat that will not sail again.
  const b = 13.2, y = top(b); cut(l, [[b - 2.6, y + 0.16, 1], [b - 2.1, y - 0.75], [b - 0.9, y - 1.35], [b + 0.9, y - 1.42], [b + 2.3, y - 0.95], [b + 3.1, y + 0.1, 1], [b + 0.3, y + 0.24]], { paint: (_x, v) => mix3(hex('#5E8B88'), hex('#22404E'), clamp((v - y + 1.3) / 1.3, 0, 1)), step: 0.12, cast: y + 0.1 }, 0.045);
  for (const k of [0.28, 0.56, 0.82]) ink(l, [[b - 2.45 + 0.1 * k, y + 0.1 - k * 0.9], [b - 1, y + 0.1 - k * 1.28], [b + 1, y + 0.1 - k * 1.34], [b + 2.9 - 0.5 * k, y + 0.05 - k * 0.95]], 0.022, { open: true }); ink(l, [[b - 2.2, y - 0.72], [b - 0.9, y - 1.4], [b + 0.9, y - 1.47], [b + 2.35, y - 0.97]], 0.06, { open: true, paint: '#8FB3A8' });
  return l;
}
/** The lighthouse, 9.6 tern high on its cliff; joint `lys` is its lamp. */
export const LAMPE_Y = -8.45;
export const FYR: PuppetDef = { free: 0.18, parts: [
  { name: 'klippe', at: [0, 0], draw: (l) => {
    const r = rng(8), c: Pt[] = [[-5.6, 3.4, 1], [-5.1, 2.2, 1], [-4.2, 1.7], [-3.7, 0.9, 1], [-2.7, 0.55], [-2.1, 0.05, 1], [0, -0.1], [2.1, 0.02, 1], [2.9, 0.6], [3.6, 0.8, 1], [4.4, 1.9], [5.5, 2.2, 1], [6.6, 3.4, 1]];
    cut(l, c, { paint: (x, y) => mix3(hex('#48677A'), hex('#14283C'), clamp(0.15 + y * 0.28 + x * 0.05, 0, 1)), step: 0.2, fill: 0.7, shade: null }, 0.05);
    for (let i = 0; i < 13; i++) { const x = -4 + 8.4 * r(), y = 0.3 + 0.28 * Math.abs(x) + 0.5 * r(), h = 0.8 + 1.3 * r(), w = 0.3 + 0.7 * r(); l.sheet([[x, y, 1], [x + w, y + 0.12 * h, 1], [x + w * 0.8, y + h, 1], [x - w * 0.2, y + h * 0.8, 1]], { paint: i % 2 ? '#5C7E8C' : '#203A50', shade: null, step: 0.2, depth: 0.24, line: 0.2, hatch: Hatch.fall }); }
  } },
  { name: 'taarn', at: [0, 0], draw: (l) => {
    const w = (y: number) => 1.3 + 0.056 * y + 0.02 * Math.max(0, 2 + y) ** 2, side = (d: number, y: number): Pt => [d * w(y), y], L = hex('#EDF0E4'), M = hex('#A3BAB8'), D = hex('#3F6070'), G = hex('#2E5F5B'), G2 = hex('#15343F');
    const ys = [0.1, -1, -2.5, -4.5, -7.35], round = (x: number, y: number) => { const u = x / w(y), k = smooth(-1.1, 1, u + 0.25), band = y < -2.7 && y > -4.9; return band ? mix3(G, G2, k) : mix3(mix3(L, M, smooth(0, 0.6, k)), D, smooth(0.5, 1, k)); };
    cut(l, [...ys.map((y, i): Pt => { const q = side(-1, y); return i === 0 || i === ys.length - 1 ? [q[0], q[1], 1] : q; }), ...ys.slice().reverse().map((y, i): Pt => { const q = side(1, y); return i === 0 || i === ys.length - 1 ? [q[0], q[1], 1] : q; })], { paint: round, step: 0.16, fill: 0.22, shade: null }, 0.05);
    const r = rng(77); for (let y = -0.4; y > -7.2; y -= 0.37) { const h = w(y); ink(l, [[-h, y], [0, y + 0.1], [h, y]], 0.009, { open: true, paint: '#5D7C86' }); for (let k = 0; k < 4; k++) { const x = (-0.9 + 1.8 * ((k + r()) / 4)) * h; ink(l, [[x, y + 0.08], [x, y - 0.25]], 0.009, { open: true, paint: '#5D7C86' }); } }
    for (const [x, y, h] of [[-0.55, -6.9, 1.9], [0.3, -7.1, 1.3], [0.7, -6.8, 2.4], [-0.2, -2.4, 1.2]] as const) l.strip([[x, y], [x + 0.03, y + h * 0.5], [x - 0.02, y + h]], (t) => 0.06 * (1 - t) + 0.01, { paint: '#8A7A64', mat: Mat.sheet, line: 0, shade: null, step: 0.2 });
    for (const [x, y] of [[-0.25, -2.0], [0.2, -3.9], [-0.15, -5.9]] as const) { const c: Pt[] = [[x - 0.17, y + 0.3, 1], [x - 0.17, y - 0.12], [x, y - 0.3], [x + 0.17, y - 0.12], [x + 0.17, y + 0.3, 1]]; cut(l, c, { paint: wash('#0E2034', '#1F3B4E', y - 0.3, y + 0.3), shade: null, step: 0.06 }, 0.035); ink(l, [[x - 0.17, y + 0.02], [x + 0.17, y + 0.02]], 0.014, { open: true }); ink(l, [[x, y - 0.28], [x, y + 0.3]], 0.014, { open: true }); }
    cut(l, [[-0.42, 0.1, 1], [-0.42, -0.75], [0, -1.12], [0.42, -0.75], [0.42, 0.1, 1]], { paint: wash('#1B3444', '#0C1B2A', -1, 0.1), shade: null, step: 0.08 }, 0.045); for (const x of [-0.2, 0, 0.2]) ink(l, [[x, -0.9 + Math.abs(x)], [x, 0.08]], 0.012, { open: true, paint: '#3F6070' });
  } },
  { name: 'glas', at: [0, 0], draw: (l) => { cut(l, [[-0.62, -7.7, 1], [-0.62, -9.1, 1], [0.62, -9.1, 1], [0.62, -7.7, 1]], { paint: (x, y) => mix3(hex('#4E7480'), hex('#12283A'), clamp(Math.hypot(x, y + 8.4) * 1.1, 0, 1)), shade: null, step: 0.12 }, 0.035); } },
  { name: 'lys', at: [0, LAMPE_Y], free: 1, draw: (l) => { l.sheet([[-0.6, 0.72, 1], [-0.6, -0.62, 1], [0.6, -0.62, 1], [0.6, 0.72, 1]], { paint: (x, y) => mix3(hex('#FFFBE2'), hex('#F8BE58'), smooth(0.1, 0.85, Math.hypot(x, y))), mat: Mat.ink, shade: null, step: 0.1, fill: 0.14, line: 0 }); l.glow(0, 0, 2.6, 2.3, '#FFD070'); } },
  { name: 'tag', at: [0, 0], draw: (l) => {
    for (const x of [-0.6, -0.2, 0.2, 0.6]) ink(l, [[x, -7.7], [x, -9.1]], 0.022, { open: true }); ink(l, [[-0.62, -8.4], [0.62, -8.4]], 0.018, { open: true });
    cut(l, [[-0.85, -9.05, 1], [-0.66, -9.45], [-0.3, -9.78], [0, -9.9], [0.3, -9.78], [0.66, -9.45], [0.85, -9.05, 1]], { paint: (x, y) => mix3(hex('#3F7F74'), hex('#12303C'), clamp(0.45 + x * 0.5 + (y + 9.5) * 0.4, 0, 1)), shade: null, step: 0.08 }, 0.045); ink(l, [[0, -9.85], [0, -10.5]], 0.03, { open: true }); ink(l, [[-0.32, -10.3], [0.3, -10.38]], 0.025, { open: true });
    cut(l, [[-1.25, -7.7, 1], [1.25, -7.7, 1], [1.12, -7.46], [0.9, -7.25, 1], [-0.9, -7.25, 1], [-1.12, -7.46]], { paint: wash('#8FA9A8', '#2C4A58', -7.7, -7.2), shade: null, step: 0.1 }, 0.04);
    for (let x = -1.2; x < 1.25; x += 0.3) ink(l, [[x, -7.7], [x, -8.2]], 0.014, { open: true }); ink(l, [[-1.22, -8.2], [1.22, -8.2]], 0.024, { open: true, taper: false });
  } },
] };
/** A beam from 0,0 to the right, and the flash when it looks straight at us. */
export const STRAALE: PuppetDef = { colour: true, free: 1, parts: [
  { name: 'b', at: [0, 0], draw: (l) => { const c = (k: number, w: number, a: string) => l.beam([[0.1, 0], [9, 0], [19, 0]], (t) => w * (0.14 + 1.9 * t), (x) => mix3([0, 0, 0], hex(a), k * (1 - smooth(5, 18.6, x)) ** 0.8)); c(0.75, 1.1, '#FFD98A'); c(0.9, 0.55, '#FFF0BC'); } },
  { name: 'blink', at: [0, 0], draw: (l) => { l.glow(0, 0, 3.6, 3.3, '#FFE2A0'); l.glow(0, 0, 1.3, 1.2, '#FFF8DC'); } },
] };
const bro: PuppetDef = { parts: [{ name: 'bro', at: [0, 0], draw: (l) => {
  const r = rng(3), dy = (x: number) => -1.05 - 0.085 * (x - 21);
  for (let x = 21.4; x < 37; x += 1.75) for (const d of [0, 0.5]) { const y = dy(x), w = 0.15 - 0.004 * (x - 21); cut(l, [[x + d - w, y + d * 0.1, 1], [x + d + w, y + d * 0.1, 1], [x + d + w * 1.05, 2.4, 1], [x + d - w * 1.05, 2.4, 1]], { paint: d ? wash('#5E7672', '#1F3A48', y, 1) : wash('#33505A', '#122638', y, 1), shade: null, step: 0.2 }, 0.03); if (!d) ink(l, [[x - 0.7, y + 1.5], [x + 1.1, y + 0.25]], 0.05, { open: true, paint: '#1F3644', taper: false }); }
  cut(l, [[20.6, dy(20.6) - 0.02, 1], [37.4, dy(37.4) - 0.02, 1], [37.4, dy(37.4) + 0.22, 1], [20.6, dy(20.6) + 0.34, 1]], { paint: (x, y) => mix3(hex('#A7B3A0'), hex('#3A5660'), clamp((y - dy(x)) / 0.3, 0, 1)), shade: null, step: 0.2 }, 0.04);
  for (let x = 21; x < 37.2; x += 0.42 + 0.1 * r()) ink(l, [[x, dy(x)], [x + 0.03, dy(x) + 0.3]], 0.016, { open: true });
  l.strip([[20.7, dy(20.7) - 0.03], [29, dy(29) - 0.03], [37.3, dy(37.3) - 0.03]], () => 0.022, { paint: '#DDE5D2', mat: Mat.sheet, line: 0, shade: null, step: 0.5 });
  for (const x of [22.5, 25.9, 31, 34.6]) ink(l, [[x, dy(x)], [x, dy(x) - 0.55], [x + 0.02, dy(x) - 0.6]], 0.075, { open: true, paint: '#22404E', taper: false });
} }] };
/** One lamp on its post, its foot in 0,0; joint `lys` is the flame. */
const pael = (h: number): PuppetDef => ({ colour: false, free: 0.25, parts: [
  { name: 'stolpe', at: [0, 0], draw: (l) => { cut(l, [[-0.1, 0.1, 1], [-0.075, -h, 1], [0.075, -h, 1], [0.1, 0.1, 1]], { paint: wash('#56727A', '#1C3444', -h, 0), shade: null, step: 0.2 }, 0.03); ink(l, [[0, -h + 0.5], [-0.3, -h + 0.18], [0, -h + 0.05]], 0.02, { open: true }); cut(l, [[-0.34, -h, 1], [0.34, -h, 1], [0.26, -h - 0.9, 1], [-0.26, -h - 0.9, 1]], { paint: '#2C4A5A', shade: null, step: 0.08 }, 0.03); } },
  { name: 'lys', at: [0, -h - 0.45], free: 1, draw: (l) => { l.sheet([[-0.27, 0.4, 1], [0.27, 0.4, 1], [0.2, -0.4, 1], [-0.2, -0.4, 1]], { paint: (x, y) => mix3(hex('#FFF8DA'), hex('#FFB84E'), smooth(0, 0.42, Math.hypot(x, y - 0.05))), mat: Mat.ink, shade: null, step: 0.06, fill: 0.08, line: 0 }); } },
  { name: 'haette', at: [0, -h - 0.9], draw: (l) => { cut(l, [[-0.42, 0.04, 1], [-0.16, -0.22], [0, -0.34, 1], [0.16, -0.22], [0.42, 0.04, 1]], { paint: '#35606A', shade: null, step: 0.06 }, 0.03); ink(l, [[0, 0], [0, 0.9]], 0.014, { open: true }); ink(l, [[-0.3, 0.9], [0.3, 0.9]], 0.03, { open: true, taper: false }); } },
] });
const glow: PuppetDef = { colour: true, free: 1, parts: [{ name: 'g', at: [0, 0], draw: (l) => l.glow(0, 0, 2.2, 2, '#FFC566') }] };
const skaer: PuppetDef = { free: 0.2, parts: [{ name: 'sten', at: [0, 0], draw: (l) => {
  const c: Pt[] = [[-3.6, 2.4, 1], [-3.0, 1.0], [-2.3, 0.62, 1], [-1.75, 0.12], [-0.9, -0.03], [0.8, 0.05], [1.7, 0.0], [2.15, 0.5, 1], [3.1, 0.9], [3.7, 2.4, 1]];
  cut(l, c, { paint: (x, y) => mix3(mix3(hex('#7FA0A4'), hex('#2C4A5E'), clamp(y * 1.1 + 0.1 * Math.sin(x * 4), 0, 1)), hex('#0F2034'), clamp((y - 0.7) / 1.2, 0, 1)), step: 0.16, fill: 0.4 }, 0.045);
  for (const p of [[[-1.6, 0.35], [-1.3, 0.9], [-1.5, 1.6]], [[0.2, 0.2], [0.35, 0.7], [0.05, 1.3]], [[1.5, 0.3], [1.45, 0.9], [1.8, 1.4]]] as Pt[][]) ink(l, p, 0.035, { open: true }); l.strip([[-1.7, 0.17], [-0.6, 0.06], [0.7, 0.13], [1.6, 0.09]], (t) => 0.05 * Math.sin(Math.PI * clamp(t, 0.05, 0.95)), { paint: '#C7D8CC', mat: Mat.sheet, line: 0, shade: null, step: 0.2 });
  const r = rng(4); for (const x of [-2.4, -0.7, 1.0, 2.4]) ribbons(l, r, x, 0.5 + 0.25 * Math.abs(x) * 0.5, 7, 0.8, 0.2, ['#3E6E56', '#23483F'], true);
} }] };
/** Water that stands about a rock: torn white, and a splash that comes and goes. */
const skum: PuppetDef = { free: 0.3, parts: [{ name: 'skum', at: [0, 0], draw: (l) => { const r = rng(9), p: Pt[] = []; for (let i = 0; i <= 16; i++) { const x = -4.2 + i * 0.53; p.push([x, -0.28 * Math.sin(Math.PI * i / 16) - 0.22 * r()]); } const q = p.slice().reverse().map(([x]): Pt => [x, 0.28 + 0.2 * r()]); l.sheet([...p, ...q], { paint: FOAM, mat: Mat.torn, shade: null, step: 0.16, depth: 1.1, line: 0.3 }); } }] };
const water = (o: Parameters<typeof swell>[4], seed: number): PuppetDef => ({ free: 0.12, parts: [{ name: 'hav', at: [0, 0], draw: (l) => swell(l, rng(seed), -26, 126, o) }] });

const scene = (): Scene => ({
  sky: { top: hex('#0F2038'), mid: hex('#2F566C'), low: hex('#CFE0CC'), band: hex('#5C8690'), sun: hex('#E6EED4'), horizon: 0.53, sunAt: [0.1, 0.02, 0.5, 0.09], cloud: [0.5, 0.6, 0.3, 0.5] },
  far: [
    { paper: clouds(), par: 0.05, thick: 0.04, haze: 0.04, soft: 2 },
    { paper: sea(0.1, 2, { y: -3.25, amp: 0.16, len: 2.1, top: '#86ACAA', low: '#4E7F8C', vein: '#B9D2C6', foam: 0.5, deep: 9, drift: 0.1, line: 0.2 }), par: 0.1, thick: 0.02, haze: 0.14, soft: 1.5 },
    { paper: sea(0.2, 3, { y: -2.85, amp: 0.42, len: 3.4, top: '#5B8D94', low: '#2F6074', vein: '#9CC0B9', foam: 0.8, deep: 9, drift: 0.2, line: 0.25 }), par: 0.2, thick: 0.03, haze: 0.08, soft: 1.2 },
    { paper: sea(0.36, 5, { y: -2.25, amp: 0.75, len: 5.2, top: '#3F7780', low: '#1F4A62', vein: '#82AEA9', foam: 0.95, deep: 9, drift: 0.3 }), par: 0.36, thick: 0.05, haze: 0.03, soft: 1 },
  ],
  ground: { paper: beach(), par: 1, thick: 0.09, push: true },
  near: [{ paper: shore(), par: 1, thick: 0.07, push: true }],
  front: [bank({ x0: -14, x1: 146, seed: rng(52), sill: -9.5, earth: ['#1F3A50', '#0D1C30'], stone: ['#4E7080', '#1A3044'], wood: ['#5A6E6E', '#22384A'], plant: (l, x, y, s) => tuft(l, rng(Math.round(x * 10)), x, y, { n: 15, h: 1.5 * s, w: 0.05, lean: -0.5, paints: ['#2F5F5A', '#1C4048', '#4A7A6A'], shade: null }) })],
  air: hex('#A9C6C0'), shade: hex('#0A1830'), sun: [3, -1.6, 0.25], cast: [-1.1, 0.24, 0.34],
  light: { x: -0.4, y: -0.9, color: [0.9, 1, 1] }, grade: { warm: [1.02, 1.0, 0.97], cool: [0.94, 1.0, 1.05], sun: [0.5, 0.5] },
  night: { dark: [0.44, 0.56, 0.72], dusk: [0.80, 0.82, 0.85], deep: 0.85, calm: 0.85, sky: 1.35, hue: 0.12 }, wind: 1.5,
});

/**
 * Where the camera is, read from where she walks: what belongs to the sea and the sky follows it more slowly than the shore, so that one lighthouse,
 * one skerry and one Dyb keep her company all the way. w: 0..1, how far she has come from the station before.
 */
export function kamera(s: Show, st: SetDef['stations'], i: number): { c: number; w: number } {
  const b = st[i]!, a = st[i - 1]; if (!a || s.t >= 0 || !b.sif) return { c: b.x, w: 1 };
  const x0 = (a.sifEnd ?? a.sif)!.x, t = clamp((s.sif.x - x0) / (b.sif.x - x0), 0, 1), p = (t < 0.5 ? Math.cbrt(t / 4) : 1 - Math.cbrt(2 * (1 - t)) / 2) / 1.06, w = t > 0.9995 ? 1 : easeInOut(p); return { c: lerp(a.x, b.x, w), w };
}
/** [dx, y, size, first turn, turn of every joint, more towards the tip, swing] */
type Arm = [number, number, number, number, number, number, number];
type Hav = { fyr: [number, number, number]; dyb: [number, number, number, number, number, number, number]; sten: [number, number, number]; flod: number; arm: Arm[] };
const gone: Arm = [0, 9, 1, -1.5, 0, 0, 0], ARMS = 8, FLIP = [1, 1, 1, 1, -1, -1, -1, -1] as const;
/** The sea at a station: everything in tern from the middle of the picture. k(a, b): 0..1 between seconds a and b. */
function hav(n: number, k: (a: number, b: number) => number): Hav {
  const none = Array.from({ length: ARMS }, () => gone), away: Hav['dyb'] = [3, 9.5, 0.95, 0, 0, 0, 0];
  if (n === 1) return { fyr: [5.4, -1.75, 0.55], dyb: away, sten: [15, -0.9, 0], flod: 0, arm: none };
  if (n === 2) { const u = k(2.9, 4.3), g = k(4.2, 5.1), a = none.slice(); a[4] = [lerp(4.4, 3.5, u), lerp(7, 0.9, u), 1, lerp(-1.2, -1.66, u), lerp(-0.02, 0.045, u), lerp(0.02, 0.62, g), 0.05 * (1 - g)]; return { fyr: [8.6, -1.75, 0.6], dyb: away, sten: [14, -0.9, 0], flod: 0, arm: a }; }
  const stille: Arm[] = [[-4.6, 5, 1.0, -1.5, 0.02, 0, 0.1], [-6.0, 5, 0.9, -1.5, 0.02, 0, 0.1], [-2.6, 5, 0.9, -1.5, 0.02, 0, 0.1], [-7.4, 5, 0.9, -1.5, 0.02, 0, 0.1], [6.6, 5, 1, -1.5, 0.02, 0, 0.1], [8.2, 5, 0.9, -1.5, 0.02, 0, 0.1], [4.6, 5, 0.9, -1.5, 0.02, 0, 0.1], [9.6, 5, 0.9, -1.5, 0.02, 0, 0.1]];
  if (n === 3) { const u = k(2.4, 5.0); return { fyr: [14.5, -1.75, 0.7], dyb: [3.4, lerp(9.5, -0.5, u), 0.9, 0, 0, 0, u * (1 - 0.75 * k(5, 6.4))], sten: [2.4, -1.75, k(0.5, 2.4)], flod: 0.5 * k(0.3, 2.6), arm: stille }; }
  if (n === 4) {
    const open = k(2.1, 3.2), look = k(4.2, 4.5), roll = (q: number) => Math.sin(Math.PI * q), q = k(3.0, 4.2), up = (i: number) => k(0.3 + i * 0.16, 1.9 + i * 0.16), L: Arm[] = [[-4.2, 0.6, 1.05, -1.75, 0.03, -0.17, 0.1], [-5.6, 0.7, 0.85, -1.35, -0.05, -0.1, 0.12], [-2.9, 0.9, 0.85, -2.0, 0.06, -0.3, 0.1], [-7.2, 0.9, 0.8, -1.9, 0.07, 0.1, 0.12], [6.6, 0.6, 1.05, -1.7, 0.02, -0.16, 0.1], [7.6, 0.8, 0.9, -1.3, -0.06, -0.14, 0.12], [5.0, 0.9, 0.85, -1.9, 0.08, -0.34, 0.1], [8.8, 0.9, 0.85, -2.1, 0.07, 0.12, 0.1]];
    return { fyr: [15, -1.7, 0.95], dyb: [1.9, -0.4, 1.06, open, lerp(0.75 * roll(2 * q) + 0.1, -0.95, look), lerp(-0.8 * Math.sin(3 * Math.PI * q) * (1 - q), 0.62, look), 0.2], sten: [5.4, -1.55, 1], flod: 0.5, arm: stille.map((a, i) => a.map((v, j) => lerp(v, L[i]![j]!, up(i))) as Arm) };
  }
  const grab = k(3.0, 3.9) * (1 - k(4.3, 5.2)), A: Arm[] = [[-1.4, 0.7, 1, -1.9 + 0.35 * grab, 0.035 + 0.05 * grab, -0.14 + 0.08 * grab, 0.1], [-8.4, 0.7, 0.9, -1.35, -0.05, -0.1, 0.12], [-10, 0.9, 0.85, -1.6, 0.0, -0.2, 0.1], [-11.5, 0.9, 0.85, -1.4, 0.04, 0.1, 0.1], [0.4, 0.6, 0.95, -1.55, 0.03, -0.1, 0.12], [-0.6, 0.8, 0.8, -1.15, -0.07, -0.16, 0.12], [-3.0, 0.9, 0.7, -2.0, 0.09, -0.36, 0.1], [-9, 0.9, 0.8, -1.9, 0.07, 0.12, 0.1]];
  return { fyr: [5.9, -1.95, 1.0], dyb: [-5.7, -0.4, 1.02, 0.95, 0, 0, 0.1], sten: [-2.6, -1.5, 1], flod: 0.5, arm: A };
}
const mixN = <T extends number[]>(a: T, b: T, t: number) => a.map((v, i) => lerp(v, b[i]!, t)) as T;
/** Set up everything that lies behind the shore. Every station says all of it; the one she is at, last. */
function sea_(s: Show, n: number, se?: [number, number]): Hav & { c: number; w: number } {
  const { c, w } = kamera(s, set.stations, n - 1), k = (a: number, b: number) => s.k(a, b); let h = hav(n, k);
  if (w < 1) { const a = hav(n - 1, () => 1); h = { fyr: mixN(a.fyr, h.fyr, w), dyb: mixN(a.dyb, h.dyb, w), sten: mixN(a.sten, h.sten, w), flod: lerp(a.flod, h.flod, w), arm: h.arm.map((q, i) => mixN(a.arm[i]!, q, w)) }; }
  const now = s.now, put = (name: string, x: number, y: number, size: number) => { const p = s.p(name); p.plane = 'bag'; p.x = c + x; p.y = y; p.size = size; return p; }, heave = 0.1 * Math.sin(now * 0.9);
  const f = put('fyr', ...h.fyr); f.order = -12; f.joint('lys').a = 0;
  const d = put('dyb', h.dyb[0], h.dyb[1] + 0.06 * Math.sin(now * 0.7), h.dyb[2]); d.order = -9; d.shown = h.dyb[1] < 9; moveDyb(d, { aaben: h.dyb[3], se: se ?? [h.dyb[4], h.dyb[5]], now, foss: h.dyb[6], pupil: n === 5 ? 1.15 : 1 });
  const h1 = s.p('hav1'); h1.plane = 'bag'; h1.order = -7; h1.y = -0.35 * h.flod + heave; h1.x = 0.5 * Math.sin(now * 0.35); const h2 = s.p('hav2'); h2.plane = 'bag'; h2.order = -2; h2.y = -0.6 * h.flod + 0.12 * Math.sin(now * 1.1 + 1); h2.x = 0.6 * Math.sin(now * 0.5 + 2);
  const t = put('skaer', h.sten[0], h.sten[1], 1); t.order = -6; const u = put('sael', h.sten[0] - 0.1, h.sten[1] + 0.12, 1.25); u.order = -5; moveSael(u, { pose: 'lig', now, hale: h.sten[2], kig: 0.35 * h.sten[2] + (n > 3 ? 0.35 : 0), hoved: -0.1 }); u.flip = -1;
  const m = put('skum', h.sten[0], h.sten[1] + lerp(1.0, 0.42, h.sten[2]) + 0.08 * Math.sin(now * 1.7), 0.95); m.order = -4; m.sy = 1 + 0.35 * Math.sin(now * 1.7); m.sx = 1 + 0.03 * Math.sin(now * 1.1);
  h.arm.forEach((a, i) => { const q = put(`arm${i}`, a[0], a[1], a[2]); q.order = n === 2 ? -3 : i === 2 || i === 6 || (n === 5 && i === 0) ? -4.5 : i % 2 ? -10 : -8; q.flip = FLIP[i]!; q.shown = a[1] < 8; arm(q, (v) => (v === 0 ? a[3] + 0.05 * Math.sin(now * 0.8 + i) : a[4] + a[5] * v ** 2 + a[6] * Math.sin(v * 5.5 - now * 1.1 + i * 1.9) * (0.35 + v))); });
  return { ...h, c, w };
}
/** The three lamps on the pier. */
const P = [[24.3, 4.0], [28.0, 3.5], [31.3, 3.1]] as const, py = (x: number) => -1.05 - 0.085 * (x - 21);

const set: SetDef = {
  id: '5a', ground, scene,
  cast: { fyr: { def: FYR }, straale: { def: STRAALE, plane: 'foran' }, dyb: { def: DYB }, hav1: { def: water({ y: -1.35, amp: 0.6, len: 7.2, top: '#33707A', low: '#14384F', vein: '#8FBDB2', foam: 1, deep: 9, drift: 0 }, 21) }, hav2: { def: water({ y: -0.42, amp: 0.5, len: 5.4, top: '#3A7C7E', low: '#163F54', vein: '#C5DBCD', foam: 1, deep: 9, drift: 0 }, 22) },
    skaer: { def: skaer }, sael: { def: SAELUNGE }, skum: { def: skum }, bro: { def: bro, plane: 'bag', order: -6.5 }, ...Object.fromEntries(P.map(([, h], i) => [`pael${i}`, { def: pael(h), plane: 'bag' as const, order: -6.4 }])), ...Object.fromEntries(P.map((_, i) => [`skin${i}`, { def: glow, plane: 'foran' as const }])),
    ...Object.fromEntries(FLIP.map((_, i) => [`arm${i}`, { def: armDef([12.5, 11, 9.5, 10, 12.5, 11, 9.5, 10][i]!, [0.72, 0.56, 0.5, 0.5, 0.72, 0.56, 0.5, 0.5][i]!, 22) }])) },
  weather: [{ kind: 'regn', rate: 0.42, wind: -6, colors: ['#BFD6DC', '#8FB0BC'] }],
  sound: [{ bed: 'storm' }, { bed: 'hav', level: 0.8 }], step: 'grus', music: 'dyb', lygte: { r: 7, k: 1 },
  stations: [
    // The beam goes round: cos is how far out to the side it points, sin how far towards us.
    { side: 1, x: ST[0]!, sif: { x: -5.4, pose: 'op' }, nat: { x: -7.3 }, sifEnd: { x: -2.6, pose: 'op' }, natEnd: { x: -5.2 }, dur: 7, fra: { x: 5.4, y: -6.4 }, farve: 0.5, play: (s) => {
      const h = sea_(s, 1), b = s.p('straale'), f = s.p('fyr'), x = h.c + h.fyr[0], y = h.fyr[1] + LAMPE_Y * h.fyr[2]; b.x = x; b.y = y; b.order = -5;
      const t = s.t, a = t < 0 ? 0.86 * Math.PI : 0.86 * Math.PI + (t < 4.6 ? (t / 4.6) * 4.0 * Math.PI - 0.0 : 4.0 * Math.PI + 0.9 * s.k(4.6, 5.4, 'ud')) - 0, flick = t < 4.5 ? 1 : (1 - s.k(4.9, 5.5)) * (0.55 + 0.45 * Math.sin(t * 41) * Math.sin(t * 17)), on = h.w < 1 || t >= 7 ? 0 : flick, c = Math.cos(a), z = Math.sin(a), k = t < 0 ? 0.4 : 1;
      b.shown = s.sif.x < 9 && on > 0.01; b.joint('b').sx = c; b.joint('b').r = 0.1 * c; b.joint('b').sy = 1 + 0.5 * Math.max(0, z); b.joint('b').a = on * k * (z > 0 ? 1 : 0.35); b.joint('blink').a = on * (0.35 + 0.65 * Math.max(0, z) ** 3) * k; b.joint('blink').sx = b.joint('blink').sy = 0.5 + 0.9 * Math.max(0, z) ** 4; f.joint('lys').a = on;
      if (b.shown && t >= 0) { s.lamp(x + 15 * c, -1.6, 8, 1.1 * on * Math.max(0, 0.25 + 0.75 * z), [1, 0.86, 0.5]); s.lamp(x + 7 * c, -3, 6, 0.8 * on * Math.max(0, 0.3 + 0.7 * z), [1, 0.86, 0.5]); }
      s.lyd(0.7, 'svup', 0.5); s.lyd(3.0, 'svup', 0.5); s.lyd(5.0, 'suk', 0.7); s.lyd(5.5, 'sluk', 0.8);
    } },
    { side: 2, x: ST[1]!, sif: { x: 18.2, pose: 'staa' }, nat: { x: 16.4, pose: 'sid' }, dur: 6, play: (s) => {
      sea_(s, 2); const off = [5.15, 2.2, 1.0];
      P.forEach(([x], i) => { const q = s.p(`pael${i}`), g = s.p(`skin${i}`), a = off[i]!, k = s.t < a ? 1 : s.t < a + 0.35 ? 0.5 + 0.5 * Math.sin(s.t * 60) : 0, flame = k * (0.94 + 0.06 * Math.sin(s.now * 9 + i * 2)); q.x = x; q.y = py(x); q.joint('lys').a = k; const y = py(x) - P[i]![1] - 0.45; g.x = x; g.y = y; g.order = -4; g.alpha = flame * 0.85; if (Math.abs(s.sif.x - 21) < 15) s.lamp(x, y, 4.6, 0.9 * flame, [1, 0.8, 0.45]); s.lyd(a, 'sluk', 0.8); });
      if (s.t > 2.4) s.pose('op'); if (s.t > 3.4) { s.pose('bange'); s.kat('hvaes'); } s.lyd(2.9, 'plask'); s.lyd(4.2, 'kravl'); s.burst({ kind: 'regn', at: 2.95, x: 27.6, y: -0.9, n: 34, force: 7, up: 1, life: 1.2, size: 0.3, colors: [FOAM, '#A9CFC8'] }); s.ryst(5.1, 0.06, 0.3);
    } },
    { side: 3, x: ST[2]!, sif: { x: 42.4, pose: 'staa' }, nat: { x: 40.8 }, dur: 6.6, play: (s) => {
      const h = sea_(s, 3); if (s.t > 3.2) { s.pose('op'); } if (s.t > 4.6) s.pose('bange'); s.lyd(0.4, 'plask', 0.6); s.lyd(2.5, 'brum'); s.lyd(3.4, 'plask'); s.ryst(2.8, 0.05, 2.4);
      if (s.live && s.t > 0) for (let i = 0; i < 3; i++) s.burst({ kind: 'regn', at: 2.7 + i * 0.5, x: h.c - 1.5 + i * 4.6, y: -1.7, n: 30, force: 6, up: 1, life: 1.3, size: 0.3, seed: i + 2, colors: [FOAM, '#A9CFC8'] });
    } },
    { side: 4, x: ST[3]!, sif: { x: 65.6, pose: 'staa' }, nat: { x: 64.0, pose: 'snig' }, dur: 6.4, play: (s) => {
      sea_(s, 4); if (s.t > 0.6) { s.pose('op'); s.kat('hvaes'); } if (s.t > 4.3) s.pose('bange'); s.lyd(0.3, 'plask'); s.lyd(0.8, 'kravl'); s.lyd(2.1, 'brum'); s.lyd(4.25, 'dunk'); s.ryst(0.6, 0.06, 1.6); s.lantern = { k: 1, r: 1.05 };
      for (let i = 0; i < 4; i++) s.burst({ kind: 'regn', at: 0.5 + i * 0.25, x: 68 + i * 3.6, y: -1.2, n: 20, force: 6, up: 1, life: 1.1, size: 0.3, seed: i + 7, colors: [FOAM, '#A9CFC8'] });
    } },
    { side: 5, x: ST[4]!, sif: { x: 97.2, flip: -1 }, nat: { x: 98.9, flip: -1 }, dur: 6.6, play: (s) => {
      const t = s.t, a = 0.55 * Math.sin((t - 0.6) * 2.7) * s.puls(0.5, 0.9, 3.2, 3.5), up = s.puls(0.2, 0.8, 3.7, 3.9), go = s.k(4.0, 6.6), lx = 97.2 - 1.5 - 1.5 * a, ly = lerp(-2.4, -5.6 + 0.8 * Math.abs(a), up), h = sea_(s, 5, [0, 0]), ex = h.c + h.dyb[0] + EYE.x * h.dyb[2], ey = h.dyb[1] + EYE.y * h.dyb[2];
      const w = h.w, tx = lerp(lx, 103, go); moveDyb(s.p('dyb'), { aaben: 0.95, now: s.now, se: w < 1 ? [lerp(-0.95, 0.9, w), lerp(0.62, 0.3, w)] : [clamp(1.05 * (tx - ex) / 7 + 0.55 * a * -1, -1, 1), clamp((ly - ey) / 4, -1, 1)], foss: 0.1, pupil: 1.15 + 0.25 * up });
      if (!s.live) return;
      if (t >= 0.2 && t < 3.85) { s.pose('loeft'); s.after.push(() => { s.sif.joint('arm').r += a; s.sif.joint('lygte').r -= a; }); }
      if (t >= 3.85) { s.sif.flip = 1; s.sif.x = lerp(97.2, 102.4, go); s.nat.flip = 1; s.nat.x = lerp(98.9, 104.4, s.k(3.8, 6.2)); s.sif.y = top(s.sif.x); s.nat.y = top(s.nat.x); }
      if (t > 1) s.kat(t < 3.8 ? 'hvaes' : 'staa'); s.lyd(0.9, 'brum', 0.7); s.lyd(3.2, 'svip'); s.lyd(4.0, 'skridt'); s.ryst(3.9, 0.08, 0.3);
    } },
  ],
};
export default set;
