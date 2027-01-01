// Story 1, the path: a grey wood in the blue hour. Rust and copper wake where the lantern goes.
import { smooth } from '../core/math';
import { hex } from '../core/palette';
import { rng } from '../core/rng';
import { bend, mixBend, rootDef } from '../cast/rod';
import { INK, LayerBuilder, Mat, mix3, Hatch, type Shade } from '../paper/builder';
import { caps, column, fern, litter, moss } from '../paper/forest';
import { tuft } from '../paper/flora';
import { bank } from '../paper/foreground';
import type { Pt } from '../paper/geom';
import type { Profile } from '../paper/ground';
import { on, slab, slopeStrokes, strata } from '../paper/land';
import { rock, type Greys } from '../paper/rock';
import type { Scene } from '../paper/scene';
import type { PuppetDef } from '../stage/puppet';
import { ink } from '../stage/puppet';
import type { SetDef } from '../stage/set';
import { BARK, branches, LEAVES, root, row } from './skov';

const ST = [0, 24, 48, 72, 97];
const ground: Profile = []; for (let x = -24; x <= 124; x += 1.5) ground.push([x, 0.14 * Math.sin(x * 0.37) + 0.1 * Math.sin(x * 0.91 + 1)]);
const top = on(ground.map(([x, y]): Pt => [x, y]));
const STONE: Greys = [['#C9B7B0', '#6C6078'], ['#AE9DA2', '#564C69']];
const RUST = ['#C8642F', '#A84A2C', '#E09A4A'], S: Shade = { dx: 0.08, dy: -0.08, soft: 0.6, alpha: 0.34 };

function path(): LayerBuilder {
  const l = new LayerBuilder(1), r = rng(5), pts = ground.map(([x, y]): Pt => [x, y]);
  l.sheet(slab(pts), { paint: (x, y) => mix3(mix3(hex('#C98A5A'), hex('#7A5148'), Math.min(1, Math.max(0, (y - top(x)) / 1.6))), hex('#3E3350'), Math.min(1, Math.max(0, (y - top(x) - 1) / 2.4))), shade: S, step: 0.25, fill: 1.1, line: INK, hatch: Hatch.slope, follow: top });
  slopeStrokes(l, r, (x) => top(x) + 0.35, -20, 120, 90, 0.9, ['#E6AE73', '#8E5B49', '#D08F58']);
  strata(l, { x0: -24, x1: 124, pts }, top, [{ k: 1.7, amp: 0.26, f: 0.3, paint: (_x, y) => mix3(hex('#6C4A4C'), hex('#3A2E48'), Math.min(1, Math.max(0, (y - 1.6) / 1.6))) }]);
  for (const x of [-9, -3, 6, 13, 19, 31, 37, 42, 55, 61, 66, 79, 84, 90, 101, 106]) root(l, r, [[x - 1.2, top(x) + 0.9], [x - 0.3, top(x) + 0.55], [x + 0.9, top(x) + 1.15], [x + 1.9, top(x) + 1.0], [x + 2.6, top(x) + 1.7]], 0.15 + 0.08 * r());
  moss(l, r, -20, -6.5, top, 0.3, ['#B98A4C', '#5E4C4C'], { line: INK, puff: 0.04 }); moss(l, r, 8, 15, top, 0.26, ['#A9904E', '#5A5148'], { line: INK, puff: 0.04 }); moss(l, r, 57, 64, top, 0.28, ['#B98A4C', '#5E4C4C'], { line: INK, puff: 0.04 });
  return l;
}
function plants(): LayerBuilder {
  const l = new LayerBuilder(0.9), r = rng(9);
  const big = (x: number, w: number, lean: number) => column(l, r, { x, w, foot: top(x) + 0.5, top: -14, lean, flare: 1.2, tones: BARK, sun: -0.6, ridges: 6, cracks: 7, line: 0.7, knots: w > 0.9 ? [{ x: x + 0.15, y: -4.2 - r(), s: 0.42 }] : [], show: [-12, 1] });
  big(-7.6, 0.95, 1.1); big(8.6, 0.8, -0.8); big(16.4, 1.1, 1); big(31.6, 0.85, 0.7); big(40.2, 1.15, -1.1); big(56.6, 0.8, 0.9); big(64.2, 1.2, -0.6); big(80.2, 0.9, 1); big(88, 0.75, -0.9);
  // The one branch over her, where the leaf hangs.
  branches(l, r, -7.4, -7.9, 0.06, 5.2, 0.17, '#4E4056', 2, 0.2);
  for (const [x, h] of [[-5.2, 0.9], [4.6, 0.7], [10.8, 1.2], [18.6, 1.1], [33.4, 0.9], [42.2, 1.2], [58.5, 1.0], [66, 1.2], [82, 1], [90.2, 1.1]] as const) fern(l, r, x, top(x) + 0.1, h, RUST, { cast: true, lean: 0.15 });
  for (let x = -12; x < 112; x += 1.7 + 2.6 * r()) tuft(l, r, x, top(x) + 0.08, { n: 5 + Math.floor(3 * r()), h: 0.3 + 0.35 * r(), w: 0.035, lean: 0.4, paints: ['#C98B4B', '#8F6550', '#E2B060'], cast: true });
  caps(l, r, 11.8, top(11.8), 4, 0.5, '#D9552B', '#F0DEC4', true); caps(l, r, 59.6, top(59.6), 5, 0.45, '#C2482C', '#EBD9C4', true); caps(l, r, 85, top(85), 3, 0.5, '#D9552B', '#F0DEC4', true);
  for (const [x, w, h] of [[-3.8, 0.36, 0.24], [13.4, 0.42, 0.3], [35.4, 0.34, 0.22], [60.9, 0.4, 0.3], [83.4, 0.36, 0.24]] as const) rock(l, r, x, top(x) + 0.14, w, h, STONE, { cast: true });
  litter(l, r, -16, 116, top, 190, 0.26, LEAVES);
  return l;
}
function air(): LayerBuilder { const l = new LayerBuilder(0.1); for (const [x, y, w, k] of [[-6, -1.2, 10, 1], [12, -1.6, 9, 1], [28, -1, 9, 1], [45, -1.5, 11, 1], [62, -1.1, 10, 1], [80, -1.5, 11, 1]] as const) l.sheet([[x - w, y], [x - w * 0.4, y - 0.7 * k], [x + w * 0.3, y - 0.5], [x + w, y + 0.1], [x + w * 0.3, y + 0.7], [x - w * 0.5, y + 0.6]], { paint: '#B9A7C4', mat: Mat.mist, shade: null, step: 0.5, depth: 1.1, fill: 0.9, drift: 0.25, line: 0 }); return l; }

const scene = (): Scene => ({
  sky: { top: hex('#2C2A52'), mid: hex('#7A5C86'), low: hex('#F0B58A'), band: hex('#C98798'), sun: hex('#FFD9A0'), horizon: 0.70, sunAt: [0.16, 0.06, 0.32, 0.2], cloud: [0.42, 0.5, 0.2, 0.35] },
  far: [
    { paper: row({ par: 0.14, seed: 3, x0: 0, x1: 96, floor: -1.9, gap: [0.8, 1.9], w: [0.1, 0.24], tones: { light: '#F2C3A2', mid: '#C793A0', shade: '#A97C98', deep: '#8A6A90' }, mist: '#F1C2A0', ground: ['#DDA58E', '#B98392'], boughs: 1 }), par: 0.14, thick: 0.03, haze: 0.16, soft: 1.8 },
    { paper: row({ par: 0.3, seed: 8, x0: 0, x1: 96, floor: -1.2, gap: [1.5, 3.2], w: [0.18, 0.4], tones: { light: '#D9A596', mid: '#8F6A8A', shade: '#6A5480', deep: '#4A3F6A' }, mist: '#C08E96', ground: ['#B97F78', '#7F5C7C'] }), par: 0.3, thick: 0.04, haze: 0.08, soft: 1.3 },
    { paper: row({ par: 0.55, seed: 15, x0: 0, x1: 96, floor: -0.65, gap: [3.4, 6.4], w: [0.32, 0.6], tones: { light: '#CF9C80', mid: '#6E5470', shade: '#46395C', deep: '#2B2544' }, mist: '#94687A', ground: ['#AE6F58', '#5E4560'] }), par: 0.55, thick: 0.06, haze: 0.03, soft: 1 },
  ],
  ground: { paper: path(), par: 1, thick: 0.09, push: true },
  near: [{ paper: plants(), par: 1, thick: 0.07, push: true }, { paper: air(), par: 0.9, thick: 0.02 }],
  front: [bank({ x0: -14, x1: 146, seed: rng(82), sill: -9.5, earth: ['#4A3550', '#241D36'], stone: ['#7A6274', '#332A46'], wood: ['#7A5E62', '#3A2F48'], plant: (l, x, y, s) => fern(l, rng(Math.round(x * 10)), x, y, 1.5 * s, ['#8A4A3C', '#6A3A40', '#A65A38'], { shade: null }) })],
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
/** Four paw prints, one piece each. */
const paws: PuppetDef = { free: 0.5, colour: true, parts: [0, 1, 2, 3].map((i) => ({ name: `p${i}`, at: [i * 1.5, 0.16 + 0.09 * (i % 2)] as [number, number], draw: (l: LayerBuilder) => {
  const dot = (x: number, y: number, s: number) => l.sheet([[x - s, y], [x, y - s * 0.55], [x + s, y], [x, y + s * 0.55]], { paint: '#3A2233', shade: null, mat: Mat.ink, step: 0.04, depth: 0.1, line: 0 });
  dot(0, 0, 0.17); dot(0.2, -0.1, 0.07); dot(0.27, 0, 0.07); dot(0.2, 0.1, 0.07);
} })) };

const hump = (t: number) => (t === 0 ? -0.95 : 0.135 + 0.05 * Math.sin(t * 15)), flat = (t: number) => 0.05 * Math.sin(t * 14), ring = (t: number) => (t < 0.02 ? 0.06 : t < 0.44 ? -0.02 : -0.74);
const set: SetDef = {
  id: '1a', ground, scene,
  cast: { blad: { def: leaf, order: 2 }, spor: { def: paws, order: -3 }, rod: { def: rootDef(4.4, 0.36), order: 2 }, ben: { def: rootDef(5.6, 0.25, 0.32), order: 3 },
    ...Object.fromEntries([0, 1, 2, 3, 4, 5].map((i) => [`v${i}`, { def: rootDef([10, 8.6, 9.6, 7.6, 9, 8][i]!, [0.52, 0.42, 0.48, 0.36, 0.44, 0.34][i]!, [0, 0.62, 0, 0, 0.55, 0][i]!), order: 3 + i }])), ...Object.fromEntries([0, 1, 2, 3, 4, 5].map((i) => [`peg${i}`, { def: rootDef(3.6 + 0.6 * (i % 3), 0.2, 0), order: -2 }])) },
  weather: [{ kind: 'stoev', rate: 0.12, wind: 0.15, colors: ['#E9CDB8'] }, { kind: 'blad', rate: 0.02, wind: -0.3, colors: LEAVES }],
  sound: [{ bed: 'skov' }], step: 'loev', music: 'rod',
  stations: [
    { side: 1, x: ST[0]!, sif: { x: -4.2, pose: 'raek' }, dur: 5, farve: 1.1, fra: { x: -2.6, y: -3.2 }, play: (s) => {
      const k = s.t < 0 ? 0 : s.t < 1 ? 0 : s.t < 1.3 ? 0.9 * s.k(1, 1.15) - 0.6 * s.k(1.15, 1.3) : 0.3 + 0.7 * s.k(1.3, 1.9); s.lantern = { k, r: 1 }; s.lyd(0.9, 'taend'); if (s.t >= 1.2) s.pose('op');
      const b = s.p('blad'); b.x = -2.35; b.y = -7.35; b.r = 0.1 * Math.sin(s.now * 1.4); b.size = 1.25; b.joint('roed').a = s.k(2.0, 3.6); s.lyd(2.2, 'klang', 0.5);
      if (s.t > 2) s.lamp(-2.35, -6.9, 2.2, 0.55 * s.k(2, 3.4), [1, 0.5, 0.3]);
    } },
    { side: 2, x: ST[1]!, sif: { x: 19.6, pose: 'snig' }, sifEnd: { x: 21.2, pose: 'snig' }, dur: 5.4, play: (s) => {
      const q = s.p('spor'); q.x = 20.8; q.y = 0.05; for (let i = 0; i < 4; i++) { q.joint(`p${i}`).a = 0.92 * s.k(0.6 + i * 0.7, 1.0 + i * 0.7); s.lyd(0.6 + i * 0.7, 'pote', 0.8); }
      s.lamp(20 + 9.5 * s.k(0.2, 4.6), -0.4, 3.4, 0.9 * s.k(0, 0.5) * (1 - 0.35 * s.k(4.6, 5.4)), [1, 0.8, 0.5]);
    } },
    { side: 3, x: ST[2]!, sif: { x: 43.2 }, sifEnd: { x: 48.6, pose: 'op' }, dur: 6, play: (s) => {
      const q = s.p('rod'), go = s.k(2.6, 4.6), up = Math.sin(Math.PI * go); q.x = 44.6 + 5.6 * go; q.y = 0.55 + 1.5 * up; q.plane = go > 0 && go < 1 ? 'foran' : 'bag';
      bend(q, (t) => hump(t) * (1 - 0.55 * up) + 0.3 * up * Math.sin(t * 9 - s.t * 9)); s.lyd(2.6, 'kravl'); s.lyd(4.3, 'bump', 0.7);
    } },
    { side: 4, x: ST[3]!, zoom: 1.45, y: 1.0, sif: { x: 71.4, pose: 'raek' }, dur: 5, play: (s) => {
      const q = s.p('ben'), on = s.k(0.3, 1.8), off = s.k(3.0, 3.5, 'ud'); q.x = 68.9 - 6.5 * off; q.y = 0.05; bend(q, mixBend(mixBend(flat, ring, on), (t) => 0.3 * Math.sin(t * 9 + s.t * 20), off)); q.alpha = 1 - s.k(3.3, 3.9);
      if (s.t > 2.1) s.pose('snig'); s.lyd(0.3, 'kravl'); s.lyd(3.0, 'svip'); s.ryst(3.0, 0.1, 0.35); s.lantern = { k: 0.7 + 0.5 * s.k(2.1, 2.9), r: 0.8 + 0.3 * s.k(2.1, 2.9) };
      s.burst({ kind: 'blad', at: 3.05, x: 71, y: -0.3, n: 14, force: 4, colors: LEAVES });
    } },
    { side: 5, x: ST[4]!, sif: { x: 93.2 }, sifEnd: { x: 100.4, pose: 'gaa' }, dur: 6.2, play: (s) => {
      for (let i = 0; i < 6; i++) { const q = s.p(`peg${i}`); q.plane = 'bag'; q.x = 89.6 + i * 2.5; q.y = 0.75; bend(q, (t) => (t === 0 ? -0.95 - 0.1 * (i % 2) : t < 0.5 ? 0.13 : 0.05 * Math.sin(t * 12 + i))); }
      // They come from below the edge of the picture, nearer than she is, and close behind her.
      const wall = [[89.0, -1.15, 0.03], [94.4, -1.95, -0.05], [91.2, -1.5, 0.07], [87.6, -1.0, 0.05], [93.2, -1.75, -0.08], [90.2, -1.35, -0.03]] as const;
      wall.forEach(([x, a, c], i) => { const q = s.p(`v${i}`), k = s.k(2.2 + i * 0.3, 3.9 + i * 0.3); q.plane = 'foran'; q.x = x; q.y = 3.9 + 8.5 * (1 - k); q.r = a; q.shown = k > 0; bend(q, (t) => c * (0.4 + 2 * t) + (0.07 + 0.25 * (1 - k)) * Math.sin(t * 8 + i * 2 - s.now * 0.5)); s.lyd(2.2 + i * 0.3, 'kravl', 0.6); });
      s.ryst(3.9, 0.07, 0.4);
    } },
  ],
};
export default set;
void smooth;
