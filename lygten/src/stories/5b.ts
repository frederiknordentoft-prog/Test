// Story 5, inside the lighthouse: wet steps, a wall with a window on one side and the deep shaft on the other. Bottle green stone, and only her lantern.
import { clamp, lerp, smooth } from '../core/math';
import { hex } from '../core/palette';
import { rng, type Rng } from '../core/rng';
import { along, armDef, between, lay } from '../cast/dyb';
import { STOEVLE } from '../cast/sif';
import { Hatch, INK, LayerBuilder, Mat, mix3, wash, type Shade } from '../paper/builder';
import type { Pt } from '../paper/geom';
import type { Profile } from '../paper/ground';
import type { Scene } from '../paper/scene';
import { cut, ink, type Puppet, type PuppetDef } from '../stage/puppet';
import type { SetDef, Show } from '../stage/set';

const RUN = 1.6, RISE = 0.75, K = RISE / RUN, ST = [0, 24], UP = -24 * K, FAR = 0.8;
const ground: Profile = []; for (let i = -16; i < 34; i++) ground.push([i * RUN - 0.5, -i * RISE], [i * RUN + 0.78, -i * RISE]);
const slope = (x: number) => -K * x;
const PALE = hex('#C9D6C4'), STEN = hex('#86A59C'), SKYGGE = hex('#35585E'), DYBT = hex('#12293A');
const SOFT: Shade = { dx: 0.1, dy: 0.18, soft: 0.5, alpha: 0.4 };

/** Courses of stone: joints drawn in, and here and there a stone that is lighter or darker than the rest. inside: where there is wall. */
function masonry(l: LayerBuilder, r: Rng, x0: number, x1: number, y0: number, y1: number, h: number, inside: (x: number, y: number) => boolean, line: string, tones: readonly string[], share = 0.3) {
  for (let y = y0, k = 0; y < y1; y += h, k++) for (let x = x0 + (k % 2) * h * 0.9 - h * r(); x < x1;) {
    const w = h * (1.5 + 0.9 * r()), a = Math.max(x, x0), b = Math.min(x + w, x1), ok = inside((a + b) / 2, y + h / 2) && inside(a, y + h / 2) && inside(b, y + h / 2); x += w; if (!ok || b - a < 0.3) continue;
    if (r() < share) { const g = 0.05, j = () => 0.05 * r(); l.sheet([[a + g, y + g + j(), 1], [b - g, y + g + j(), 1], [b - g - j(), y + h - g, 1], [a + g + j(), y + h - g, 1]], { paint: tones[Math.floor(r() * tones.length)]!, shade: null, step: 0.4, depth: 0.1, line: 0.3, hatch: Hatch.level }); }
    l.strip([[a, y + 0.03 * r()], [(a + b) / 2, y + 0.04 * (r() - 0.5)], [b, y + 0.03 * r()]], (t) => 0.018 + 0.012 * Math.sin(t * 9 + x), { paint: line, mat: Mat.sheet, line: 0, shade: null, step: 0.5 }); l.strip([[a, y], [a + 0.03, y + h / 2], [a, y + h]], () => 0.018, { paint: line, mat: Mat.sheet, line: 0, shade: null, step: 0.5 });
  }
}
/** The far side of the tower, over the shaft: pale with damp, and the stairs going on, round and round. */
function shaft(): LayerBuilder {
  const l = new LayerBuilder(0.35), r = rng(3), mid = (x: number) => slope(x);
  const c = (x: number, y: number) => { const q = y - mid(x); return mix3(mix3(hex('#6E9E97'), hex('#3B6B73'), smooth(-4, 2, q)), mix3(hex('#1B3B4C'), hex('#4C7F86'), smooth(2, -12, q)), smooth(3, -12, q) * 0.35 + smooth(-1, 7, q) * 0.9); };
  l.sheet([[-14, 24, 1], [-14, -12, 1], [36, -36, 1], [36, 4, 1]], { paint: c, shade: null, step: 0.8, fill: 1.5, depth: 0.55, line: 0, hatch: Hatch.fall });
  masonry(l, r, -13, 33, -32, 12, 1.05, (x, y) => Math.abs(y - mid(x) + 3.5) < 10.5, '#3F6D73', ['#7BAAA0', '#56868A', '#4A7A80'], 0.16);
  for (const [cx, cy] of [[0, 0], [24 * FAR, UP * FAR]] as const) {
    // A tall window over there, with the storm in it.
    for (const [x, y] of [[cx + 7.2, cy - 8.4]] as const) { const w: Pt[] = [[x - 0.5, y + 1, 1], [x - 0.5, y - 0.6], [x, y - 1.15], [x + 0.5, y - 0.6], [x + 0.5, y + 1, 1]]; l.sheet(w.map(([a, b, q]): Pt => [x + (a - x) * 1.35, y + (b - y) * 1.2, q]), { paint: '#86B0A4', shade: null, step: 0.2, depth: 0.24, line: 0.4 }); l.sheet(w, { paint: wash('#9EC0B8', '#DCE8CF', y - 1, y + 1), shade: null, step: 0.16, depth: 0.24, line: 0.3 }); for (const d of [0]) l.strip([[x + d, y - 1.1], [x + d, y], [x + d, y + 1]], () => 0.03, { paint: '#31565F', mat: Mat.sheet, line: 0, shade: null, step: 0.5 }); l.strip([[x - 0.5, y], [x, y], [x + 0.5, y]], () => 0.03, { paint: '#31565F', mat: Mat.sheet, line: 0, shade: null, step: 0.5 }); }
    // The stairs on that side climb the other way.
    for (const dy of [0, 13.2]) { const n = 17, top: Pt[] = [], a: Pt = [cx + 10.6, cy - 3.6 + dy], R = 1.15, H = 0.5; for (let i = 0; i < n; i++) top.push([a[0] - i * R, a[1] - i * H, 1], [a[0] - (i + 1) * R, a[1] - i * H, 1]); const e = top[top.length - 1]!; const low: Pt[] = [[e[0], e[1] + 1.1, 1]]; for (let i = n - 1; i > 0; i -= 4) { const x = a[0] - (i - 1) * R, y = a[1] - (i - 2) * H + 0.75; low.push([x - 1.8, y - 0.55], [x, y + 0.5, 1]); } low.push([a[0], a[1] + 1.5, 1]);
      l.sheet([...top, ...low], { paint: (x, y) => { const q = y - (a[1] - ((a[0] - x) / R) * H); return mix3(hex('#9CC0B0'), hex('#3E6E76'), clamp(0.1 + q * 0.75, 0, 1)); }, shade: { dx: 0.1, dy: 0.3, soft: 0.6, alpha: 0.35 }, step: 0.4, fill: 0.9, depth: 0.55, line: 0.5 });
      for (let i = 1; i < n; i += 1) l.strip([[a[0] - i * R, a[1] - i * H], [a[0] - i * R, a[1] - i * H + H]], () => 0.035, { paint: '#34606A', mat: Mat.sheet, line: 0, shade: null, step: 0.5 });
      l.strip([[a[0], a[1] - 2], [a[0] - n * R / 2, a[1] - 2 - n * H / 2], [a[0] - n * R, a[1] - 2 - n * H]], () => 0.045, { paint: '#2C5561', mat: Mat.sheet, line: 0, shade: null, step: 1 }); for (let i = 0; i < n; i += 2) l.strip([[a[0] - (i + 0.5) * R, a[1] - i * H], [a[0] - (i + 0.5) * R, a[1] - i * H - 2.2]], () => 0.03, { paint: '#2C5561', mat: Mat.sheet, line: 0, shade: null, step: 1 }); }
  }
  return l;
}
/** The weight that drives the lamp, on its long chain down through the tower. */
function lod(): LayerBuilder {
  const l = new LayerBuilder(0.6), p = 0.9;
  for (const [x, y] of [[24 * p + 5.4, UP * p - 5.2]] as const) { for (let v = y - 22; v < y; v += 0.34) l.sheet([[x - 0.09, v + 0.18], [x, v], [x + 0.09, v + 0.18], [x, v + 0.36]], { paint: '#24424E', shade: null, step: 0.14, depth: 0, line: 0.2 }); l.sheet([[x - 0.45, y, 1], [x + 0.45, y, 1], [x + 0.55, y + 1.9], [x, y + 2.25], [x - 0.55, y + 1.9]], { paint: (a) => mix3(hex('#8AA79C'), hex('#1F3A48'), smooth(-0.4, 0.45, a - x)), shade: SOFT, step: 0.16, fill: 0.3, line: 0.6 }); for (const q of [0.35, 1.5]) l.strip([[x - 0.5, y + q], [x, y + q + 0.1], [x + 0.5, y + q]], () => 0.035, { paint: '#16303D', mat: Mat.sheet, line: 0, shade: null, step: 0.2 }); }
  return l;
}
const WIN: Pt = [-5.5, -1.15];
/** The wall one can touch: left in the picture at both stations, and where it ends, the shaft. */
function wall(): LayerBuilder {
  const l = new LayerBuilder(0.8), r = rng(12);
  for (const [k, s] of ST.entries()) {
    const sy = k * UP, x0 = s - (k ? 9.7 : 20), x1 = s - 2.5, y0 = sy - 17, y1 = sy + 13, H = 0.98, edge: Pt[] = []; for (let y = y0, i = 0; y < y1; y += H, i++) { const q = x1 + (i % 2 ? 0.34 : -0.12) + 0.06 * r(); edge.push([q, y, 1], [q, y + H, 1]); }
    const left: Pt[] = []; if (k) for (let y = y1, i = 0; y > y0; y -= H, i++) { const q = x0 + (i % 2 ? 0.3 : -0.2); left.push([q, y, 1], [q, y - H, 1]); } else left.push([x0, y1, 1], [x0, y0, 1]);
    l.sheet([...edge, ...left], { paint: (x, y) => mix3(mix3(hex('#8FAE9F'), hex('#4F7877'), smooth(0, 7, x1 - x)), hex('#1D3C48'), clamp(0.1 + 0.075 * (y - sy + 2) + 0.1 * Math.sin(x * 0.9 + y * 0.5), 0, 0.85)), shade: { dx: 0.3, dy: 0.1, soft: 0.8, alpha: 0.5 }, step: 0.4, fill: 1.1, depth: 1.1, line: 0.9 });
    masonry(l, r, x0, x1 + 0.2, y0, y1, H, (x, y) => Math.abs(y - sy + 3.5) < 11 && Math.hypot((x - s - WIN[0]) / 1.5, (y - sy - WIN[1]) / 2) > 1, '#27474F', ['#9DB9A8', '#6E938C', '#567F7D', '#7FA296'], 0.34);
    // Damp has run down it for a hundred years. A rope to hold on to.
    for (let i = 0; i < 9; i++) { const x = x0 + (x1 - x0) * r(), y = sy - 9 + 8 * r(), h = 1.5 + 3 * r(); l.strip([[x, y], [x + 0.1, y + h * 0.5], [x - 0.05, y + h]], (t) => 0.11 * (1 - t) ** 0.6 * (0.7 + 0.4 * Math.sin(t * 11 + i)), { paint: i % 2 ? '#5C857D' : '#6E968A', mat: Mat.sheet, line: 0, shade: null, step: 0.3 }); }
    for (let x = x0 + 0.8 + (k ? 0 : 1); x < x1 - 2.6; x += 2.9) { const a: Pt = [x, slope(x) - 2.5], b: Pt = [x + 2.9, slope(x + 2.9) - 2.5]; l.strip([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.55], b], () => 0.055, { paint: '#B9A57C', shade: { dx: 0.05, dy: 0.16, soft: 0.12, alpha: 0.4 }, mat: Mat.sheet, line: 0.3, step: 0.25 }); for (const q of [a, b]) l.sheet([[q[0] - 0.13, q[1]], [q[0], q[1] - 0.15], [q[0] + 0.13, q[1]], [q[0], q[1] + 0.15]], { paint: '#1C3541', shade: null, step: 0.08, depth: 0.1 }); }
  }
  return l;
}
function stairs(): LayerBuilder {
  const l = new LayerBuilder(1), r = rng(5), n0 = -14, n1 = 32, top: Pt[] = []; for (let i = n0; i < n1; i++) top.push([i * RUN - 0.56, -i * RISE, 1], [i * RUN + RUN - 0.56, -i * RISE, 1]);
  const X0 = n0 * RUN - 0.56, X1 = n1 * RUN - 0.56, low: Pt[] = []; for (let x = X1; x > X0; x -= 1.7) low.push([x, slope(x) + 2.5 + 0.12 * Math.sin(x * 2.1)]);
  l.sheet([...top, [X1, slope(X1) + 2.5, 1], ...low.slice(1), [X0, slope(X0) + 2.5, 1]], { paint: (x, y) => { const q = y - slope(x); return mix3(mix3(PALE, STEN, smooth(0, 0.9, q + 0.3)), mix3(SKYGGE, DYBT, smooth(1.4, 2.7, q)), smooth(0.5, 1.9, q)); }, shade: { dx: 0.1, dy: 0.3, soft: 0.7, alpha: 0.45 }, step: 0.3, fill: 0.7, depth: 1.1, line: INK, hatch: Hatch.cross });
  for (let i = n0; i < n1; i++) { const x = i * RUN - 0.56, y = -i * RISE;
    // The worn lip of every step, its dark riser, and the joints between the stones.
    l.sheet([[x - 0.1, y - 0.02, 1], [x + RUN, y - 0.02, 1], [x + RUN, y + 0.15, 1], [x + 0.9, y + 0.19 + 0.04 * r()], [x - 0.1, y + 0.2, 1]], { paint: wash('#E3EAD5', '#93B0A4', y, y + 0.2), shade: { dx: 0.02, dy: 0.1, soft: 0.14, alpha: 0.4 }, step: 0.25, depth: 0.24, line: 0.6 });
    l.strip([[x + RUN - 0.05, y - RISE + 0.2], [x + RUN - 0.05, y - 0.02]], () => 0.05, { paint: '#2E5058', mat: Mat.sheet, line: 0, shade: null, step: 0.3 });
    l.strip([[x + 0.1 + 0.3 * r(), y + 0.2], [x + 0.2, y + 0.7], [x + 0.15 + 0.2 * r(), y + 1.3 + 0.4 * r()]], () => 0.02, { paint: '#2A4C55', mat: Mat.sheet, line: 0, shade: null, step: 0.3 }); l.strip([[x, y + 1.0], [x + 0.8, y + 0.98 + 0.06 * r()], [x + RUN, y + 0.75]], () => 0.018, { paint: '#2A4C55', mat: Mat.sheet, line: 0, shade: null, step: 0.4 }); }
  return l;
}
/** What the sea has left: weed hanging from the steps, a few shells. */
function wet(): LayerBuilder {
  const l = new LayerBuilder(0.8), r = rng(33);
  for (let i = -8; i < 25; i++) if (r() < 0.5) { const x = i * RUN - 0.56 + RUN * (0.3 + 0.5 * r()), y = -i * RISE + 0.03, n = 3 + Math.floor(3 * r()); for (let k = 0; k < n; k++) { const h = 0.5 + 0.9 * r(), d = (k - n / 2) * 0.14; l.strip([[x + d * 0.6, y], [x + d, y + h * 0.5], [x + d * 1.2 + 0.1 * (r() - 0.5), y + h]], (t) => 0.055 * (1 - t * 0.6) * (0.8 + 0.3 * Math.sin(t * 14 + k)), { paint: k % 2 ? '#2F6A4F' : '#4B8560', mat: Mat.sheet, shade: k ? null : { dx: 0.04, dy: 0.06, soft: 0.08, alpha: 0.4 }, line: 0.2, step: 0.14 }); } }
  return l;
}
/** The window: storm outside, four panes. Joints: `hel` the glass, `hul` what is left of it. */
const arch = (k: number, dy = 0): Pt[] => [[-0.95 * k, 1.45 * k + dy, 1], [-0.95 * k, -0.5 * k + dy], [-0.62 * k, -1.2 * k + dy], [0, -1.5 * k + dy], [0.62 * k, -1.2 * k + dy], [0.95 * k, -0.5 * k + dy], [0.95 * k, 1.45 * k + dy, 1]];
const SHARDS: Pt[][] = [[[-0.95, 1.45, 1], [-0.95, 0.5, 1], [-0.66, 1.0, 1], [-0.42, 0.72, 1], [-0.2, 1.45, 1]], [[0.15, 1.45, 1], [0.42, 0.95, 1], [0.6, 1.12, 1], [0.95, 0.15, 1], [0.95, 1.45, 1]], [[-0.95, -0.5, 1], [-0.62, -1.2, 1], [0, -1.5, 1], [-0.28, -1.02, 1], [-0.5, -1.0, 1], [-0.62, -0.3, 1], [-0.95, 0.0, 1]], [[0.1, -1.49, 1], [0.62, -1.2, 1], [0.95, -0.5, 1], [0.72, -0.62, 1], [0.44, -0.98, 1]]];
const vindue: PuppetDef = { free: 0.15, parts: [
  { name: 'ramme', at: [0, 0], draw: (l) => { cut(l, arch(1.3, 0.06), { paint: (x, y) => mix3(hex('#B4C8B4'), hex('#4F7674'), clamp(0.35 + x * 0.25 + y * 0.18, 0, 1)), step: 0.16, fill: 0.5 }, 0.04); for (const a of [-2.6, -2.05, -1.57, -1.1, -0.55]) ink(l, [[Math.cos(a) * 1.0, Math.sin(a) * 1.25 - 0.3], [Math.cos(a) * 1.25, Math.sin(a) * 1.6 - 0.3]], 0.02, { open: true }); } },
  { name: 'ude', at: [0, 0], free: 0.45, draw: (l) => { cut(l, arch(1), { paint: (x, y) => mix3(mix3(hex('#173048'), hex('#5D8C98'), smooth(-1.3, 0.5, y + 0.16 * Math.sin(x * 4))), hex('#DDE9CE'), 0.9 * Math.exp(-(((y - 0.62) / 0.3) ** 2))), shade: null, step: 0.14, fill: 0.18 }, 0.05); l.sheet([[-0.95, 1.45, 1], [-0.95, 0.95, 1], [-0.4, 0.86], [0.2, 0.98], [0.95, 0.88, 1], [0.95, 1.45, 1]], { paint: wash('#2F6670', '#143A4C', 0.9, 1.4), shade: null, step: 0.12, depth: 0.24, line: 0.3 }); } },
  { name: 'hel', at: [0, 0], free: 0.4, draw: (l) => { for (const [x, y] of [[-0.6, -0.5], [0.35, 0.2], [-0.4, 0.75]] as const) l.strip([[x - 0.2, y + 0.4], [x + 0.2, y - 0.4]], () => 0.035, { paint: '#EAF3E4', mat: Mat.sheet, line: 0, shade: null, step: 0.3 }); ink(l, [[0, -1.48], [0, 1.45]], 0.05, { open: true, taper: false }); for (const y of [-0.45, 0.5]) ink(l, [[-0.95, y], [0.95, y]], 0.045, { open: true, taper: false }); } },
  { name: 'hul', at: [0, 0], free: 0.4, draw: (l) => { for (const s of SHARDS) cut(l, s, { paint: wash('#DCEBE0', '#7FA9A8', -1.4, 1.4), shade: null, step: 0.1, line: 0.8 }, 0.022); ink(l, [[0, -1.48], [0.04, -1.1], [-0.1, -0.85]], 0.05, { open: true }); ink(l, [[-0.95, -0.45], [-0.62, -0.5]], 0.045, { open: true }); ink(l, [[0.95, 0.5], [0.6, 0.42]], 0.045, { open: true }); } },
] };
/** The sill and the teeth of glass on it: an arm comes in over them. */
const karm: PuppetDef = { free: 0.15, parts: [{ name: 'karm', at: [0, 0], draw: (l) => { for (const s of SHARDS.slice(0, 2)) cut(l, s, { paint: wash('#DCEBE0', '#7FA9A8', -1.4, 1.4), shade: null, step: 0.1, line: 0.8 }, 0.022); cut(l, [[-1.5, 1.42, 1], [1.5, 1.42, 1], [1.42, 1.85, 1], [-1.42, 1.85, 1]], { paint: wash('#CBDAC2', '#5F8682', 1.4, 1.85), step: 0.12 }, 0.04); } }] };
/** A wet broad trail on every step, with the prints of suckers in it. One piece for each step. */
const STEPS = 13, slim: PuppetDef = { free: 0.5, parts: Array.from({ length: STEPS }, (_, i) => ({ name: `t${i}`, at: [(i - 5) * RUN, -(i - 5) * RISE] as [number, number], draw: (l: LayerBuilder) => {
  const r = rng(i + 50), j = () => 0.12 * (r() - 0.5), c: Pt[] = [[-0.5, -0.045], [0.1, -0.07], [0.98, -0.06], [1.0, 0.1], [0.72 + j(), 0.2], [0.62 + j(), 0.5 + 0.35 * r()], [0.5 + j(), 0.22], [0.2 + j(), 0.2], [0.05 + j(), 0.62 + 0.5 * r()], [-0.1 + j(), 0.24], [-0.38, 0.3 + 0.2 * r()], [-0.6, 0.1]];
  l.sheet(c, { paint: (_x, y) => mix3(hex('#B6F0B0'), hex('#3FA27A'), smooth(-0.05, 0.5, y)), shade: null, step: 0.08, depth: 0.24, line: 0.7 }); l.strip([[-0.42, -0.02], [0.2, -0.035], [0.9, -0.02]], (t) => 0.03 * Math.sin(Math.PI * clamp(t, 0.05, 0.95)) * (0.6 + 0.6 * Math.sin(t * 15 + i)), { paint: '#F4FFE8', mat: Mat.sheet, line: 0, shade: null, step: 0.1 });
  for (let k = 0; k < 3; k++) { const x = -0.3 + k * 0.42, y = 0.09; l.sheet([[x - 0.11, y], [x, y - 0.045], [x + 0.11, y], [x, y + 0.05]], { paint: '#2A7B62', shade: null, step: 0.05, depth: 0, line: 0 }); l.sheet([[x - 0.06, y], [x, y - 0.022], [x + 0.06, y], [x, y + 0.026]], { paint: '#A8E8A8', shade: null, step: 0.05, depth: 0, line: 0 }); }
} })) };

/** The pane as it comes in: pieces of glass, each on its own way down to the steps, where they stay. */
const SKAAR = 22, skaar: PuppetDef = { free: 0.55, parts: Array.from({ length: SKAAR }, (_, i) => ({ name: `g${i}`, at: [0, 0] as [number, number], draw: (l: LayerBuilder) => { const r = rng(i + 200), q = i % 3 ? 0.11 + 0.1 * r() : 0.26 + 0.14 * r(), n = 3 + (i % 2), c = Array.from({ length: n }, (_x, k): Pt => { const a = (k + 0.5 * r()) / n * 6.283, d = q * (0.7 + 0.7 * r()); return [Math.cos(a) * d * 1.5, Math.sin(a) * d * 0.8, 1]; }); cut(l, c, { paint: (x, y) => mix3(hex('#F4FFF8'), hex('#6FA3A8'), clamp(0.5 + (x + y) / q * 0.4, 0, 1)), shade: null, step: 0.06 }, 0.018); } })) };
function moveSkaar(p: Puppet, t: number) {
  const r = rng(91); for (let i = 0; i < SKAAR; i++) { const j = p.joint(`g${i}`), vx = -1.5 + 8.5 * r() ** 1.2, vy = -5.5 * r() + 0.5, x0 = -0.7 + 1.4 * r(), y0 = -1.1 + 2.1 * r(), spin = 14 * (r() - 0.5), at = (q: number): [number, number] => [x0 + (vx / 1.1) * (1 - Math.exp(-1.1 * q)), y0 + vy * q + 7 * q * q], floor = (x: number) => groundAt(WIN[0] + x) - WIN[1] + 0.02; let q = Math.max(0, t); for (let k = 0.05; k < q; k += 0.02) { const [x, y] = at(k); if (y > floor(x)) { q = k; break; } }
    const [x, y] = at(q), down = y > floor(x) - 0.05; j.x = x; j.y = Math.min(y, floor(x)); j.r = spin * q; j.sy = down ? 0.45 : Math.cos(spin * 1.3 * q); j.a = t > 0 ? 1 : 0; }
}
const scene = (): Scene => ({
  sky: { top: hex('#1B3B4C'), mid: hex('#3B6B73'), low: hex('#6E9E97'), band: hex('#3B6B73'), sun: hex('#8FB9AB'), horizon: 0.6, sunAt: [0, 0, 0.4, 0.4], cloud: [0.5, 0.5, 0.2, 0.2] },
  far: [{ paper: shaft(), par: FAR, thick: 0.04, haze: 0.1, soft: 1.5 }, { paper: lod(), par: 0.9, thick: 0.05, haze: 0.02, soft: 1 }, { paper: wall(), par: 1, thick: 0.08, tone: [0.34, 0.84] }],
  ground: { paper: stairs(), par: 1, thick: 0.09 }, near: [{ paper: wet(), par: 1, thick: 0.05 }], front: [],
  air: hex('#86B0A8'), shade: hex('#071723'), sun: [2, -6, 0.3], cast: [-1.1, 0.24, 0.34], light: { x: -0.35, y: -0.92, color: [0.94, 1.02, 0.98] },
  grade: { warm: [1.03, 1.0, 0.95], cool: [0.94, 1.02, 1.02], sun: [0.5, 0.45] }, night: { dark: [0.28, 0.40, 0.48], dusk: [0.78, 0.81, 0.82], deep: 0.95, calm: 0.9, sky: 1.2, hue: 0.12 }, wind: 0.4,
});
const tilt = -Math.atan(K) * 0.94;
/** Where they stand still, each on a step. */
const STAA = [-1.5, 1.7, 24.4, 29.5];
/** On the move they follow the slant of the stairs; five steps a second, one by one, shake the whole picture. Nat stands along it always. */
const gang = (s: Show) => {
  s.nat.r = tilt; s.nat.y = slope(s.nat.x) + 0.15; s.nat.mem.ground = s.nat.y;
  const x = s.sif.x, at = STAA.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a)); s.sif.y = lerp(groundAt(at), slope(x) - 0.05, smooth(0, 1.4, Math.abs(x - at))); s.sif.mem.ground = s.sif.y;
};

const set: SetDef = {
  id: '5b', ground, scene,
  cast: { v0: { def: vindue, plane: 'bag', order: 0 }, v1: { def: vindue, plane: 'bag', order: 0 }, k0: { def: karm, order: 0.8 }, k1: { def: karm, order: 0.8 }, slim: { def: slim, order: -4 }, slim1: { def: slim, order: -4 }, arm: { def: armDef(14.5, 0.64, 32, 0.34, true), order: 0.6 }, tabt: { def: STOEVLE, order: 1.5 }, skaar: { def: skaar, order: 2 } },
  weather: [{ kind: 'stoev', rate: 0.06, wind: 0.1, colors: ['#BFE0D2'] }],
  sound: [{ bed: 'storm', level: 0.5 }, { bed: 'sal', level: 0.6 }], step: 'sten', music: 'dyb', lygte: { r: 7.5, k: 1.05 },
  stations: [
    { side: 6, x: ST[0]!, sif: { x: -1.5, pose: 'staa' }, nat: { x: 2.2 }, sifEnd: { x: 1.7, pose: 'bange' }, natEnd: { x: 5.2 }, dur: 6, play: (s) => {
      const v = s.p('v0'), k = s.p('k0'), b = s.t >= 3.9 ? 1 : 0; v.x = k.x = WIN[0]; v.y = k.y = WIN[1]; v.joint('hel').a = 1 - b; v.joint('hul').a = b; k.shown = false; gang(s); const sk = s.p('skaar'); sk.x = WIN[0]; sk.y = WIN[1]; sk.shown = b > 0; if (b) moveSkaar(sk, s.t - 3.9);
      const q = s.p('slim'); q.x = 0; q.y = 0; for (let i = 0; i < STEPS; i++) q.joint(`t${i}`).a = s.k(0.5 + i * 0.2, 1.0 + i * 0.2) * 0.95;
      // The light runs ahead of her, up the steps.
      const g = s.k(0.3, 3.2); if (s.live && s.t >= 0) s.lamp(lerp(-3, 8, g), lerp(0.4, -4.6, g), 4.2, 0.85 * s.puls(0.2, 0.7, 3.2, 3.9), [1, 0.9, 0.6]);
      if (Math.abs(s.sif.x) < 14) s.lamp(WIN[0], WIN[1], 4.2, 0.25 + 0.3 * s.k(0, 0.5) - 0.15 * s.k(3.9, 4.9) + 0.6 * s.puls(3.88, 4.0, 4.0, 4.9), [0.55, 0.8, 0.95]);
      if (s.live && s.t > 3.9) { s.sif.flip = -1; s.lantern.k = 1 - 0.45 * s.puls(3.9, 4.0, 4.5, 5.4); s.pose('bange'); const g = s.puls(3.9, 4.2, 5.1, 6), w = s.now * 7; s.after.push(() => { const q = (n: string, r: number) => { const j = s.sif.joint(n); j.r = lerp(j.r, r, g); }; q('toerk1', 0.1 + 0.16 * Math.sin(w)); q('toerk2', 0.06 + 0.22 * Math.sin(w - 1.1)); q('toerk3', 0.05 + 0.28 * Math.sin(w - 2.2)); }); } else if (s.t > 1.2) s.pose('snig');
      s.lyd(0.6, 'dryp', 0.7); s.lyd(1.8, 'dryp', 0.7); s.lyd(3.88, 'glasbrud'); s.lyd(4.2, 'pust', 0.8); s.ryst(3.9, 0.12, 0.5);
      for (let i = 0; i < 7; i++) s.burst({ kind: 'regn', at: 3.92 + i * 0.28, x: WIN[0] + 0.9, y: WIN[1] - 0.3, n: 26, force: 9 - i, up: 0.05, life: 0.9, size: 0.42, seed: i + 3, colors: ['#DDEFEF', '#9CC4CC'] });
    } },
    { side: 7, x: ST[1]!, y: UP, sif: { x: 24.4, pose: 'loeft' }, nat: { x: 30.2 }, sifEnd: { x: 29.5 }, natEnd: { x: 34.5 }, dur: 8.2, play: (s) => {
      const v = s.p('v1'), k = s.p('k1'), a = s.p('arm'), wx = ST[1]! + WIN[0], wy = UP + WIN[1]; v.x = k.x = wx; v.y = k.y = wy; v.joint('hel').a = 0; gang(s); const near = smooth(14, 9, Math.abs(s.sif.x - 24)); if (near > 0) s.lamp(wx, wy, 4.2, near * (0.25 + 0.15 * s.k(0, 0.5)), [0.55, 0.8, 0.95]);
      // It lies rolled up outside, comes in over the sill and down, along the steps; snaps at the light; takes what it can get.
      const sl = s.p('slim1'); sl.x = ST[1]!; sl.y = UP; for (let i = 0; i < STEPS; i++) sl.joint(`t${i}`).a = 0.95;
      const X = (dx: number, dy: number): Pt => [ST[1]! + dx, UP + dy], root = X(-6.15, -0.2);
      // Over the sill it hangs in one long bow down to the steps, and follows them up. From the snap on the tip is rolled one way, or it would whirl round on its way down.
      const foot = 24.4, sill = [root, X(-5.55, -0.5), X(-4.8, -0.5), X(-4.1, -0.1), X(-3.35, 0.45)], W1 = along(a, [root, X(-5.7, -0.1)], -0.6), W2 = along(a, [...sill, X(-2.5, 0.68), X(-1.7, 0.4), X(-1.0, -0.15), X(-0.75, -0.9), X(-1.2, -1.4)], -0.5), W2b = along(a, [...sill, X(-2.5, 0.5), X(-1.7, -0.2), X(-1.5, -1.5), X(-2.1, -2.8), X(-2.2, -4.0), X(-1.4, -4.7)], 0.3), W3 = along(a, [...sill, X(-2.5, 0.2), X(-1.55, -1.1), X(-0.95, -3.2), X(-0.35, -5.2), X(0.55, -6.5), X(1.35, -6.5), X(1.6, -5.8)], 0.62), grip = [...sill, X(-2.5, 0.5), X(-1.75, -0.05), X(-1.2, -0.75), X(-0.6, -1.25), X(0.05, -1.25), X(0.45, -0.8), X(0.3, -0.3), X(-0.15, -0.22), X(-0.4, -0.55), X(-0.1, -0.85)] as Pt[], W4 = (a.size = 0.86, along(a, grip, 0.55)), W5 = along(a, [...sill, X(-2.45, 0.4), X(-1.95, -0.6), X(-2.05, -2.0), X(-1.6, -3.1), X(-0.8, -3.4), X(-0.25, -2.8)], 0.6); a.size = 1;
      const in_ = s.k(0.5, 1.9), coil = s.k(1.95, 2.85, 'lige'), snap = s.k(2.95, 3.2, 'lige'), down = s.k(3.5, 4.0, 'lige'), back = s.k(5.5, 7.1, 'lige'); let w = between(W1, W2, in_, 0.5); if (coil > 0) w = between(w, W2b, coil, 0.3); if (snap > 0) w = between(w, W3, snap, 0.3); if (down > 0) w = between(w, W4, down, 0.3); if (back > 0) w = between(w, W5, back, 0.4);
      a.shown = s.t > 0.2; a.size = lerp(0.22, 1, s.k(0.3, 1.5)) * (1 - 0.14 * down * (1 - back)); k.order = s.t > 3.55 ? 1.3 : 0.8; a.order = s.t > 3.55 ? 1.2 : 0.6; a.alpha = s.k(0.2, 0.4); lay(a, root[0], root[1], w, s.now, 0.045); a.solve(); const tip = a.point('a29', 0.2, 0);
      const t = s.t, b = s.p('tabt'); b.shown = t >= 5.0; b.x = tip.x + 0.1; b.y = tip.y + 0.75; b.r = -0.25 + 0.35 * back * Math.sin(s.now * 1.6);
      if (s.live && t >= 0) {
        // She is held by the boot, tugs at it three times (leaning, for the other foot stays where it is), and is off in her sock.
        const run = s.k(5.05, 7.1); s.sif.x = foot + 0.35 * s.k(3.5, 3.9) + 0.1 * s.k(4.6, 5.0) + (29.5 - foot - 0.45) * run; gang(s); s.sif.flip = (t > 0.9 && t < 2.4) || t > 7.3 ? -1 : 1; if (t >= 5.0) s.sko = [2, 0];
        s.sif.r = 0.07 * Math.sin((t - 4.0) * 9) * s.puls(4.0, 4.2, 4.7, 5.0);
        s.pose(t < 0.9 ? 'loeft' : t < 2.3 ? 'bange' : t < 3.05 ? 'loeft' : t < 3.5 ? 'snig' : t < 5.0 ? 'skub' : t < 7.1 ? 'staa' : 'op');
      }
      s.lyd(0.4, 'kravl'); s.lyd(1.3, 'plask', 0.5); s.lyd(2.98, 'svip'); s.lyd(3.18, 'bid', 0.6); s.lyd(3.9, 'svup', 0.6); s.lyd(5.0, 'svup'); s.lyd(5.3, 'skridt'); s.ryst(3.18, 0.12, 0.3); s.ryst(3.95, 0.06, 0.3);
      s.burst({ kind: 'regn', at: 0.5, x: wx, y: wy, n: 24, force: 5, up: 0.5, life: 1, size: 0.28, colors: ['#CFE6E6', '#8FC8B8'] });
    } },
  ],
};
const groundAt = (x: number) => { for (let i = 1; i < ground.length; i++) { const a = ground[i - 1]!, b = ground[i]!; if (x <= b[0]) return a[1] + (b[1] - a[1]) * clamp((x - a[0]) / (b[0] - a[0]), 0, 1); } return 0; };
export default set;
