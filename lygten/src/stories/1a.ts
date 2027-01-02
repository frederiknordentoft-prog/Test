// Story 1, the path: a grey wood in the blue hour. Rust and copper wake where the lantern goes.
import { clamp, lerp, smooth } from '../core/math';
import { hex } from '../core/palette';
import { rng } from '../core/rng';
import { bane, kryb, krybDef, krybW, RIDSE, ridse } from '../cast/rod';
import { INK, LayerBuilder, Mat, mix3, Hatch, type Shade } from '../paper/builder';
import { caps, column, fern, litter, moss } from '../paper/forest';
import { tuft } from '../paper/flora';
import { bank } from '../paper/foreground';
import type { Pt } from '../paper/geom';
import type { Profile } from '../paper/ground';
import { on, slab, slopeStrokes, strata } from '../paper/land';
import { rock, type Greys } from '../paper/rock';
import type { Scene } from '../paper/scene';
import type { Puppet, PuppetDef } from '../stage/puppet';
import { ink } from '../stage/puppet';
import type { SetDef, Show } from '../stage/set';
import { BARK, branches, LEAVES, root, row } from './skov';

const ST = [0, 24, 48, 72, 97];
const ground: Profile = []; for (let x = -24; x <= 124; x += 1.5) ground.push([x, 0.14 * Math.sin(x * 0.37) + 0.1 * Math.sin(x * 0.91 + 1)]);
const top = on(ground.map(([x, y]): Pt => [x, y]));
const STONE: Greys = [['#C9B7B0', '#6C6078'], ['#AE9DA2', '#564C69']];
const RUST = ['#C8642F', '#A84A2C', '#E09A4A'], S: Shade = { dx: 0.08, dy: -0.08, soft: 0.6, alpha: 0.34 };

function path(): LayerBuilder {
  const l = new LayerBuilder(1), r = rng(5), pts = ground.map(([x, y]): Pt => [x, y]);
  l.sheet(slab(pts), { paint: (x, y) => mix3(mix3(hex('#C98A5A'), hex('#7A5148'), Math.min(1, Math.max(0, (y - top(x)) / 1.6))), hex('#3E3350'), Math.min(1, Math.max(0, (y - top(x) - 1) / 2.4))), shade: S, step: 0.34, fill: 1.3, line: INK, hatch: Hatch.slope, follow: top });
  slopeStrokes(l, r, (x) => top(x) + 0.35, -20, 120, 90, 0.9, ['#E6AE73', '#8E5B49', '#D08F58']);
  strata(l, { x0: -24, x1: 124, pts }, top, [{ k: 1.7, amp: 0.26, f: 0.3, paint: (_x, y) => mix3(hex('#6C4A4C'), hex('#3A2E48'), Math.min(1, Math.max(0, (y - 1.6) / 1.6))) }]);
  for (const x of [-9, -3, 6, 13, 19, 31, 37, 42, 55, 61, 66, 79, 84, 90, 101, 106]) root(l, r, [[x - 1.2, top(x) + 0.9], [x - 0.3, top(x) + 0.55], [x + 0.9, top(x) + 1.15], [x + 1.9, top(x) + 1.0], [x + 2.6, top(x) + 1.7]], 0.15 + 0.08 * r());
  moss(l, r, -20, -6.5, top, 0.3, ['#B98A4C', '#5E4C4C'], { line: INK, puff: 0.04 }); moss(l, r, 8, 15, top, 0.26, ['#A9904E', '#5A5148'], { line: INK, puff: 0.04 }); moss(l, r, 57, 64, top, 0.28, ['#B98A4C', '#5E4C4C'], { line: INK, puff: 0.04 });
  return l;
}
function plants(): LayerBuilder {
  const l = new LayerBuilder(0.9), r = rng(9);
  const big = (x: number, w: number, lean: number) => column(l, r, { x, w, foot: top(x) + 0.5, top: -14, lean, flare: 1.2, tones: BARK, sun: -0.6, ridges: 6, cracks: 7, line: 0.7, knots: w > 0.9 ? [{ x: x + 0.15, y: -4.2 - r(), s: 0.42 }] : [], show: [-12, 1] });
  big(-7.6, 0.95, 1.1); big(8.6, 0.8, -0.8); big(16.4, 1.1, 1); big(31.6, 0.85, 0.7); big(40.2, 1.15, -1.1); big(56.6, 0.8, 0.9); big(64.2, 1.2, -0.6); big(80.2, 0.9, 1); big(87.2, 0.95, -0.9); big(103.6, 0.95, 0.5); big(106.3, 1.25, -0.7); big(109.8, 1.05, 0.9);
  // The one branch over her, where the leaf hangs.
  branches(l, r, -7.4, -7.5, 0.06, 5.2, 0.17, '#4E4056', 2, 0.2);
  for (const [x, h] of [[-5.2, 0.9], [4.6, 0.7], [10.8, 1.2], [18.6, 1.1], [33.4, 0.9], [42.2, 1.2], [58.5, 1.0], [66, 1.2], [82, 1], [90.2, 1.1]] as const) fern(l, r, x, top(x) + 0.1, h, RUST, { cast: true, lean: 0.15 });
  for (let x = -12; x < 112; x += 1.7 + 2.6 * r()) tuft(l, r, x, top(x) + 0.08, { n: 5 + Math.floor(3 * r()), h: 0.3 + 0.35 * r(), w: 0.035, lean: 0.4, paints: ['#C98B4B', '#8F6550', '#E2B060'], cast: true });
  caps(l, r, 11.8, top(11.8), 4, 0.5, '#D9552B', '#F0DEC4', true); caps(l, r, 59.6, top(59.6), 5, 0.45, '#C2482C', '#EBD9C4', true); caps(l, r, 85, top(85), 3, 0.5, '#D9552B', '#F0DEC4', true);
  for (const [x, w, h] of [[-3.8, 0.36, 0.24], [13.4, 0.42, 0.3], [35.4, 0.34, 0.22], [60.9, 0.4, 0.3], [83.4, 0.36, 0.24]] as const) rock(l, r, x, top(x) + 0.14, w, h, STONE, { cast: true });
  litter(l, r, -16, 116, top, 110, 0.26, LEAVES);
  return l;
}
function air(): LayerBuilder { const l = new LayerBuilder(0.1); for (const [x, y, w, k] of [[-6, -1.2, 10, 1], [12, -1.6, 9, 1], [28, -1, 9, 1], [45, -1.5, 11, 1], [62, -1.1, 10, 1], [80, -1.5, 11, 1]] as const) l.sheet([[x - w, y], [x - w * 0.4, y - 0.7 * k], [x + w * 0.3, y - 0.5], [x + w, y + 0.1], [x + w * 0.3, y + 0.7], [x - w * 0.5, y + 0.6]], { paint: '#B9A7C4', mat: Mat.mist, shade: null, step: 0.5, depth: 1.1, fill: 0.9, drift: 0.25, line: 0 }); return l; }

const scene = (): Scene => ({
  sky: { top: hex('#2C2A52'), mid: hex('#7A5C86'), low: hex('#F0B58A'), band: hex('#C98798'), sun: hex('#FFD9A0'), horizon: 0.70, sunAt: [0.16, 0.06, 0.32, 0.2], cloud: [0.42, 0.5, 0.2, 0.35] },
  far: [
    { paper: row({ par: 0.14, seed: 3, x0: 0, x1: 104, floor: -1.9, gap: [0.8, 1.9], w: [0.1, 0.24], tones: { light: '#F2C3A2', mid: '#C793A0', shade: '#A97C98', deep: '#8A6A90' }, mist: '#F1C2A0', ground: ['#DDA58E', '#B98392'], boughs: 1 }), par: 0.14, thick: 0.03, haze: 0.16, soft: 1.8 },
    { paper: row({ par: 0.3, seed: 8, x0: 0, x1: 108, floor: -1.2, gap: [1.5, 3.2], w: [0.18, 0.4], tones: { light: '#D9A596', mid: '#8F6A8A', shade: '#6A5480', deep: '#4A3F6A' }, mist: '#C08E96', ground: ['#B97F78', '#7F5C7C'] }), par: 0.3, thick: 0.04, haze: 0.08, soft: 1.3 },
    { paper: row({ par: 0.55, seed: 15, x0: 0, x1: 104, floor: -0.65, gap: [3.4, 6.4], w: [0.32, 0.6], tones: { light: '#CF9C80', mid: '#6E5470', shade: '#46395C', deep: '#2B2544' }, mist: '#94687A', ground: ['#AE6F58', '#5E4560'] }), par: 0.55, thick: 0.06, haze: 0.03, soft: 1 },
  ],
  ground: { paper: path(), par: 1, thick: 0.09, push: true },
  near: [{ paper: plants(), par: 1, thick: 0.07, push: true }, { paper: air(), par: 0.9, thick: 0.02 }],
  front: [bank({ x0: -14, x1: 146, seed: rng(82), sill: -9.5, earth: ['#4A3550', '#241D36'], stone: ['#7A6274', '#332A46'], wood: ['#7A5E62', '#3A2F48'], plant: (l, x, y, s) => fern(l, rng(Math.round(x * 10)), x, y + 0.35, 1.7 * s, ['#8A4A3C', '#6A3A40', '#A65A38'], { shade: null }) })],
  air: hex('#EBB79C'), shade: hex('#231C3C'), sun: [3, -1.6, 0.8], cast: [-1.1, 0.24, 0.34],
  light: { x: -0.5, y: -0.86, color: [1.05, 0.96, 0.9] }, grade: { warm: [1.05, 1.0, 0.94], cool: [0.95, 0.96, 1.06], sun: [0.5, 0.5] },
  night: { dark: [0.50, 0.46, 0.66], dusk: [0.80, 0.80, 0.83], deep: 0.85, calm: 0.75, sky: 1.4, hue: 0.12 }, wind: 0.6,
});

const leaf: PuppetDef = { free: 0.5, parts: [
  { name: 'graa', at: [0, 0], draw: (l) => shape(l, '#8D8892', '#5E5A6C') }, { name: 'roed', at: [0, 0], free: 0.9, draw: (l) => shape(l, '#F2532B', '#B3261F') }] };
function shape(l: LayerBuilder, a: string, b: string) {
  const c: Pt[] = [[0, 0, 1], [0.24, 0.16], [0.34, 0.42], [0.2, 0.78], [0, 1.05, 1], [-0.22, 0.76], [-0.34, 0.4], [-0.22, 0.14]];
  l.sheet(c, { paint: (x, y) => mix3(hex(a), hex(b), Math.min(1, Math.max(0, 0.3 + x * 1.2 + y * 0.3))), step: 0.06, depth: 0.3, line: 0.4 }); ink(l, c, 0.03, { step: 0.06 });
  ink(l, [[0, -0.22], [0.01, 0.4], [0, 0.95]], 0.018, { open: true }); for (const y of [0.25, 0.45, 0.65]) for (const d of [-1, 1]) ink(l, [[0, y], [d * 0.18, y + 0.14]], 0.012, { open: true });
}
/** Four paw prints, pressed into the earth: one piece each, as seen from where the eye is. */
const SKRIDT: [number, number][] = [[0, 0.42], [1.5, 0.82], [3.05, 0.44], [4.6, 0.84]];
const paws: PuppetDef = { free: 0.35, parts: SKRIDT.map(([X, Y], i) => ({ name: `p${i}`, at: [X, Y] as [number, number], draw: (l: LayerBuilder) => {
  const pad = (c: Pt[], x: number, y: number, s: number) => { const q = (k: number, dx: number, dy: number) => c.map(([a, b, n]): Pt => [x + dx + a * s * k, y + dy + b * s * 0.62 * k, n]); l.sheet(q(1.16, 0.012, 0.03), { paint: '#F0BC82', shade: null, step: 0.04, depth: 0.1, line: 0 }); l.sheet(q(1, 0, 0), { paint: (_x, v) => mix3(hex('#1F1020'), hex('#4A2A2C'), Math.min(1, Math.max(0, (v - y) / (s * 0.9) + 0.35))), shade: null, step: 0.04, depth: 0.1, line: 0 }); };
  const o: Pt[] = [[-1, 0], [-0.5, -0.86], [0.3, -0.95], [0.95, -0.3], [0.95, 0.3], [0.3, 0.95], [-0.5, 0.86]], ball: Pt[] = [[-1, -0.75], [-0.35, -1], [0.45, -0.72], [0.95, 0], [0.45, 0.72], [-0.35, 1], [-1, 0.75], [-0.72, 0]];
  pad(ball, 0, 0, 0.25); for (const [x, y, s] of [[0.2, -0.235, 0.1], [0.4, -0.1, 0.115], [0.42, 0.085, 0.115], [0.24, 0.215, 0.1]] as const) pad(o, x, y, s);
} })) };

// The root she steps over: how it lies, and how it comes after her through the earth.
const ROD_L = 8.4, hvil = (s: number) => Math.cos(Math.PI * Math.max(-0.5, Math.min(0.5, s / 4.9))) ** 2;
// The one that takes her by the boot: along the ground, and then round and round. The third number is on which side of the leg it is.
const FOD: [number, number] = [71.72, 0], KROP = 7.2;
const SNOR = ((): { b: ReturnType<typeof bane>; ved: number } => {
  const g: [number, number, number][] = [[57, 1.0, 1], [61, 0.55, 1], [64, 0.4, 1], [66.2, 0.1, 1], [67.4, 0.3, 1], [68.3, 0.02, 1], [69.1, -0.28, 1], [69.8, 0.0, 1], [70.4, 0.3, 1], [70.95, 0.2, 1], [71.2, -0.06, 1]], ved = bane(g).len;
  for (let i = 1; i <= 21; i++) { const u = (i / 8) * Math.PI, r = 0.43 - 0.0065 * i; g.push([FOD[0] - 0.02 - r * Math.cos(u), FOD[1] - 0.34 - 0.027 * i + 0.085 * Math.sin(u), Math.sin(u) + 0.02]); }
  g.push([FOD[0] + 0.5, FOD[1] - 1.08, 1], [FOD[0] + 0.66, FOD[1] - 1.3, 1]); return { b: bane(g), ved };
})();
/** Whoever turns round does it as cut paper: edge on for a moment. k 0: still the old way .. 1: the new way. */
const vend = (p: Puppet, k: number, to: 1 | -1) => { p.flip = k < 0.5 ? (-to as 1 | -1) : to; p.sx = Math.max(0.12, Math.abs(Math.cos(Math.PI * k))); };
/** The scratch on her boot, which turns with her. */
const skraab = (s: Show, a = 1) => { const q = s.p('ridse'); ridse(q, s.sif, a); q.sx = s.sif.sx; };
/** Her legs a little apart, both boots flat; k 0..1. */
const bredt = (s: Show, k: number) => { for (const [f, r] of [['F', 0.37], ['B', -0.33]] as const) { const a = s.sif.joint('laar' + f), b = s.sif.joint('ben' + f); a.r = lerp(a.r, r, k); b.r = lerp(b.r, -r, k); a.y = lerp(a.y, 0.06, k); } };
// The roots that point, behind the edge of the path and on it. And those that close it: each grows along its own way through the others.
const PEG: [number, [number, number][], number, number][] = [
  [0, [[86.4, 1.2], [88.0, 0.25], [89.6, -0.3], [91.2, -0.28], [92.6, -0.75]], 0.24, -2], [0, [[92.2, 1.1], [93.8, 0.1], [95.4, -0.35], [97.0, -0.3], [98.5, -0.95]], 0.26, -2], [0, [[97.6, 1.1], [99.0, 0.2], [100.4, -0.45], [101.6, -0.45], [102.9, -1.25]], 0.24, -2],
  [1, [[88.6, 0.66], [89.9, 0.5], [91.3, 0.74], [92.6, 0.62], [93.9, 0.72]], 0.17, -3], [1, [[93.4, 1.06], [94.9, 0.86], [96.3, 1.08], [97.7, 0.84], [99.2, 0.94]], 0.19, -3], [1, [[98.2, 0.55], [99.5, 0.42], [100.8, 0.66], [102.0, 0.5], [103.2, 0.58]], 0.16, -3],
];
const MUR: [number, number, [number, number][]][] = [
  [0, 0.3, [[86.6, 2.0], [87.1, 0], [88.9, -1.2], [91.2, -1.3], [93.4, -2.0], [94.9, -3.6]]], [0, 0.3, [[94.9, 2.0], [94.3, 0], [92.2, -1.0], [89.9, -2.9], [87.4, -3.4], [86.2, -4.9]]],
  [0, 0.44, [[87.2, 2.2], [87.5, 0], [88.4, -2.4], [90.2, -4.2], [92.1, -4.9], [93.3, -4.1]]], [0, 0.42, [[93.6, 2.2], [93.4, 0], [92.6, -2.2], [90.9, -3.8], [89.2, -5.1], [88.5, -6.4]]],
  [0, 0.38, [[90.0, 2.0], [90.2, 0], [90.9, -2.0], [90.6, -4.0], [91.3, -5.8], [92.6, -6.8]]], [0, 0.34, [[88.7, 2.0], [89.1, 0], [89.9, -1.5], [91.8, -2.3], [93.6, -3.3], [94.1, -4.6]]],
  [1, 0.5, [[86.0, 4.4], [87.2, 1.6], [88.8, -0.7], [90.9, -2.0], [92.6, -3.6], [92.9, -5.3]]], [1, 0.48, [[95.0, 4.4], [94.3, 1.6], [92.8, -0.6], [91.0, -1.5], [89.0, -2.5], [87.9, -4.2]]],
  [1, 0.4, [[90.8, 4.4], [90.4, 1.8], [89.4, 0.2], [88.7, -1.8], [89.4, -3.5], [91.0, -4.4]]], [1, 0.36, [[92.8, 4.4], [92.3, 1.9], [91.9, 0.3], [92.5, -1.6], [91.9, -3.1], [90.4, -3.0]]],
];
const MURB = MUR.map(([, , p]) => bane(p)), PEGB = PEG.map(([, p]) => bane(p));
const set: SetDef = {
  id: '1a', ground, scene,
  cast: { blad: { def: leaf, order: 2 }, spor: { def: paws, order: -3 }, rod: { def: krybDef({ n: 28, len: ROD_L, w: (t) => 0.31 * Math.sin(Math.PI * (0.12 + 0.8 * t)) ** 0.5 * (1 + 0.06 * Math.sin(t * 37)), knot: 0.5 }), plane: 'bag' }, ridse: { def: RIDSE, order: 2 },
    ...Object.fromEntries([['foran', 2], ['bagved', 0]].map(([n, order]) => [`snor_${n}`, { def: krybDef({ n: 40, len: KROP, w: (t) => 0.2 * (1 - 0.62 * t ** 0.8) * (1 + 0.06 * Math.sin(t * 40)), knot: 0.56, lys: 0.5, glat: !order }), order: order as number }])),
    ...Object.fromEntries(PEG.map(([, , w, order], i) => [`peg${i}`, { def: krybDef({ n: 9, len: PEGB[i]!.len, w: krybW(w, 0.1), lys: 0.3 }), order }])), ...Object.fromEntries(MUR.map(([near, w], i) => [`v${i}`, { def: krybDef({ n: 15, len: MURB[i]!.len, w: krybW(w, 0.1) }), plane: near ? 'foran' : 'bag', order: i }])) },
  weather: [{ kind: 'stoev', rate: 0.12, wind: 0.15, colors: ['#E9CDB8'] }, { kind: 'blad', rate: 0.02, wind: -0.3, colors: LEAVES }],
  sound: [{ bed: 'skov' }], step: 'loev', music: 'rod',
  stations: [
    // First the one leaf, in a wood that is still grey. Only then the rest.
    { side: 1, x: -1.4, zoom: 1.22, y: -0.2, sif: { x: ST[0]! - 4.2, pose: 'raek' }, dur: 6.4, farve: 3.9, play: (s) => {
      const k = s.t < 0.9 ? 0 : s.t < 1.2 ? 0.9 * s.k(0.9, 1.05) - 0.6 * s.k(1.05, 1.2) : 0.3 + 0.7 * s.k(1.2, 1.7); s.lantern = { k, r: 1 }; s.lyd(0.85, 'taend'); if (s.t >= 1.7) s.pose('loeft');
      const b = s.p('blad'); b.x = -2.35; b.y = -7.05; b.r = 0.1 * Math.sin(s.now * 1.4); b.size = 1.5; b.colour = true; b.joint('roed').a = s.k(2.2, 3.5); s.lyd(2.3, 'klang', 0.5);
      if (s.t > 2) s.lamp(-2.35, -6.4, 2.6, 0.7 * s.k(2.1, 3.3), [1, 0.5, 0.3]);
    } },
    { side: 2, x: ST[1]!, zoom: 1.3, y: 0.75, sif: { x: 19.6, pose: 'snig' }, sifEnd: { x: 21.0, pose: 'snig' }, dur: 6, play: (s) => {
      const q = s.p('spor'); q.x = 22.3; q.y = 0; q.plane = 'plan'; for (let i = 0; i < 4; i++) { q.joint(`p${i}`).a = s.k(0.7 + i * 0.75, 1.0 + i * 0.75); s.lyd(0.7 + i * 0.75, 'pote', 0.8); }
      const go = s.k(0.3, 4.6); s.lamp(21.6 + 8.4 * go, 0.2, 2.6, 1.0 * s.k(0, 0.5), [1, 0.8, 0.5]);
    } },
    { side: 3, x: ST[2]!, zoom: 1.15, y: 0.3, sif: { x: 42.9 }, sifEnd: { x: 49.3 }, dur: 6.8, play: (s) => {
      const q = s.p('rod'), go = s.k(2.9, 5.0), m = s.k(2.6, 3.1) * (1 - s.k(4.7, 5.2)), c = 46 + 6.7 * go; q.plane = 'bag';
      // At rest one hump over the path; on its way three of them, and the knob rides on the middle one.
      const way = bane(Array.from({ length: 27 }, (_, i): [number, number] => { const u = (i - 13) * 0.36, x = c + u, e = Math.cos(Math.PI * Math.min(0.5, Math.abs(u) / 9.4)); return [x, top(x) + 0.72 - (1 - m) * 1.35 * hvil(u) - m * (0.95 * e * (0.5 + 0.5 * Math.cos(u * 2 + 2.4 * Math.sin(s.t * 4))) + 0.35 * e)]; })), mid = way.len / 2; kryb(q, way.at, mid - ROD_L / 2, mid + ROD_L / 2, undefined, 0.5);
      if (s.t >= 0) {
        const over = s.k(1.5, 2.5, 'lige'), x = 42.9 + 1.5 * s.k(0.3, 1.4) + 3.2 * s.k(1.35, 2.7) + 1.7 * s.k(2.6, 3.9); s.sif.x = x; s.sif.y = top(x) - 0.85 * Math.sin(Math.PI * over) ** 0.8; s.sif.flip = 1;
        const a = s.puls(1.45, 1.75, 1.95, 2.25), b = s.puls(1.8, 2.1, 2.3, 2.6); s.after.push(() => { const j = (n: string) => s.sif.joint(n); j('laarB').r = lerp(j('laarB').r, -1.25, a); j('benB').r = lerp(j('benB').r, 1.0, a); j('laarF').r = lerp(j('laarF').r, -0.5, b); j('benF').r = lerp(j('benF').r, 1.5, b); j('hoved').r += 0.3 * Math.max(a, b) + 0.22 * s.k(5.1, 5.6); j('krop').r += 0.1 * s.k(5.1, 5.6); });
      }
      s.lyd(2.9, 'kravl'); s.lyd(3.9, 'kravl', 0.6); s.lyd(5.0, 'bump', 0.7); s.ryst(5.0, 0.05, 0.3);
      for (const [t, x] of [[3.1, 47.5], [3.7, 49.5], [4.3, 51.5], [5.0, 52.7]] as const) s.burst({ kind: 'blad', at: t, x, y: -0.2, n: 8, force: 2.6, up: 0.7, life: 1.6, size: 0.15, seed: x, colors: LEAVES });
    } },
    // Down by her boots; then the camera lets go as well.
    { side: 4, x: ST[3]!, zoom: 2.5, y: 2.75, sif: { x: 72.2, pose: 'raek' }, dur: 6.6, play: (s) => {
      const { b, ved } = SNOR, on = s.k(0.3, 2.1), off = s.t < 3.1 ? 0 : Math.min(1, (s.t - 3.1) / 1.3) ** 1.6, shiver = s.puls(2.4, 2.7, 2.95, 3.1) * 0.04 * Math.sin(s.t * 15), head = lerp(ved, b.len, on) + shiver - 17 * off, [f, g] = [s.p('snor_foran'), s.p('snor_bagved')];
      const wave = (u: number) => { const q = b.at(u); return [q[0], q[1] + 0.25 * Math.min(1, off * 4) * Math.sin(u * 2 + s.t * 12), q[2]] as [number, number, number]; };
      kryb(f, wave, head - KROP, head, (u) => b.at(u)[2] >= 0, 0.56); kryb(g, wave, head - KROP, head, (u) => b.at(u)[2] < 0, 0.56); f.shown = g.shown = s.t < 4.4; s.p('ridse').shown = false; // until the root has made it
      const home = smooth(70.8, 72.1, s.sif.x), ned = s.k(2.0, 2.7) * (1 - s.k(3.9, 4.5)), turn = s.puls(4.3, 4.6, 4.65, 5.0); if (s.t > 4.4) vend(s.sif, s.k(4.48, 4.78), -1);
      s.after.push(() => { const j = (n: string) => s.sif.joint(n), to = (n: string, r: number) => { j(n).r = lerp(j(n).r, r, ned); }; bredt(s, home * (1 - turn)); to('krop', 0.3); to('arm', -0.62); to('under', -0.5); to('hoved', 0.3); j('lygte').r = lerp(j('lygte').r, -(j('krop').r + j('arm').r + j('under').r) + (s.sif.mem.swing ?? 0), ned); s.sif.solve(); if (s.t >= 3.1) skraab(s, s.k(3.1, 3.4)); });
      const ud = s.k(3.7, 5.2); s.cam.zoom = lerp(1, 1.5 / 2.5, ud); s.cam.y = -2.3 * ud; s.cam.x = -1.3 * ud;
      s.lyd(0.3, 'kravl'); s.lyd(1.3, 'knirk', 0.5); s.lyd(3.1, 'svip'); s.ryst(3.1, 0.06, 0.35);
      const dim = smooth(50, 71, s.sif.x); s.lantern = { k: 1 - 0.25 * dim + 0.45 * s.k(2.0, 2.7), r: 1 - 0.2 * dim + 0.3 * s.k(2.0, 2.9) }; // lower little by little on the way here
      s.burst({ kind: 'blad', at: 3.15, x: 71, y: -0.2, n: 14, force: 3, size: 0.13, colors: LEAVES });
    } },
    { side: 5, x: ST[4]! - 1.2, sif: { x: 92.8 }, sifEnd: { x: 100.2, pose: 'gaa' }, dur: 7, play: (s) => {
      // She comes from looking after the root: round again first, and the lantern back to how it was.
      if (s.t < 0) { const x = s.sif.x - 72.2, n = 1 - smooth(0, 10, x); vend(s.sif, clamp(x / 0.35, 0, 1), 1); s.lantern = { k: 1 + 0.2 * n, r: 1 + 0.1 * n }; }
      PEGB.forEach((b, i) => { const q = s.p(`peg${i}`); q.plane = PEG[i]![0] ? 'plan' : 'bag'; kryb(q, b.at, 0, b.len); });
      // Before her foot is well away they come up on both sides of the path, and find each other.
      MURB.forEach((b, i) => { const q = s.p(`v${i}`), t0 = 2.1 + 0.2 * ((i * 3) % 10), k = s.k(t0, t0 + 2.9), head = b.len * k; q.shown = k > 0.02; kryb(q, (u) => { const [x, y] = b.at(u), h = Math.max(0, -y) / 7; return [x + h * (0.14 * Math.sin(s.now * 0.6 + i * 1.7 + y * 0.5) + 0.7 * (1 - k) * Math.sin(u * 0.8 + s.t * 3)), y]; }, head - b.len, head); s.lyd(t0, 'kravl', 0.6); });
      s.after.push(() => skraab(s)); s.lyd(4.9, 'dunk', 0.5); s.ryst(4.9, 0.06, 0.4);
      for (const [x, t] of [[87.6, 2.5], [93.4, 2.9], [90.2, 3.4]] as const) s.burst({ kind: 'blad', at: t, x, y: 0, n: 10, force: 3, up: 0.8, life: 1.8, size: 0.16, seed: x, colors: LEAVES });
    } },
  ],
};
export default set;
