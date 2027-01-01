// Rod: a dead tree that stands on its roots as a hand stands on its fingers. Its eyes are cut wood, ring within ring; its mouth is a split that opens.
// About 16 tern high, feet at 0,0, face straight ahead. Everything it does is in `State`; moveTrae turns every joint from it.
import { clamp, easeBack, lerp, smooth } from '../core/math';
import { hex } from '../core/palette';
import { rng, type Rng } from '../core/rng';
import { LayerBuilder, Mat, mix3, type Paint } from '../paper/builder';
import { foliage, limb, seam, stem, type Wood } from '../paper/forest';
import type { Pt } from '../paper/geom';
import { ink, type PartDef, type Puppet, type PuppetDef } from '../stage/puppet';
import { branches } from '../stories/skov';
import { finger } from './rod';
import { LYGTE } from './sif';

const WOOD: Wood = { light: '#B7A3A6', mid: '#6B5A70', shade: '#39314E', deep: '#151021' }, EDGE = '#15111F';
const SUN = { x: -0.5, y: -0.86 }, GOLD = ['#FFF3C4', '#FFC65A', '#F08A2C'] as const;
/** Half its width at a height, from the ground to the broken spire. */
const WIDE: readonly (readonly [number, number])[] = [[0.6, 2.0], [-0.6, 2.05], [-1.6, 2.35], [-2.8, 2.55], [-4.2, 2.4], [-5.6, 2.45], [-6.8, 2.5], [-7.8, 1.95], [-9, 1.15], [-10.6, 0.7], [-13, 0.36], [-15.6, 0.06]];
const half = (y: number) => { for (let i = 1; i < WIDE.length; i++) { const [a, p] = WIDE[i - 1]!, [b, q] = WIDE[i]!; if (y >= b) return lerp(p, q, smooth(0, 1, clamp((a - y) / (a - b), 0, 1)) * 0.5 + 0.5 * clamp((a - y) / (a - b), 0, 1)); } return 0.05; };
const sway = (y: number) => 0.22 * Math.sin(y * 0.42 + 0.6) - 0.05 * Math.max(0, -y - 7);
const L = (y: number) => sway(y) - half(y) * (1 + 0.05 * Math.sin(y * 2.1 + 1) + 0.03 * Math.sin(y * 4.7)), R = (y: number) => sway(y) + half(y) * (1 + 0.05 * Math.sin(y * 1.8 + 4) + 0.03 * Math.sin(y * 5.3 + 2));

/** A thick arm of it, with its inked edge, twigs along it. */
function arm(l: LayerBuilder, r: Rng, pts: Pt[], w: [number, number], twigs = 0, grown = 0) {
  l.strip(pts, (t) => (w[0] + (w[1] - w[0]) * t ** 0.8) * (grown ? smooth(0, grown * 1.3, t + 0.02) : 1) * 1.04 + 0.05, { paint: EDGE, mat: Mat.ink, shade: null, step: 0.2 });
  limb(l, r, { pts, w, tones: WOOD, sun: SUN, rings: Math.round(5 + w[0] * 8), line: 0.3, shade: null, grown: grown || undefined, from: '#6B5A70' });
  for (let i = 0; i < twigs; i++) { const k = 0.3 + 0.7 * (i + 0.5) / twigs, f = k * (pts.length - 1), n = Math.min(pts.length - 2, Math.floor(f)), a = pts[n]!, b = pts[n + 1]!, x = lerp(a[0], b[0], f - n), y = lerp(a[1], b[1], f - n), dir = Math.atan2(b[1] - a[1], b[0] - a[0]); branches(l, r, x, y, dir + (i % 2 ? 1 : -1) * (0.5 + 0.5 * r()), 1.3 + 1.2 * r(), 0.11 * (1.3 - k), '#3B3149', 2, 0.6); }
}
/** Its limbs: joint, spine, thickness, twigs; where the leaves sit on it. */
type Limb = { at: [number, number]; pts: Pt[]; w: [number, number]; n: number; back?: boolean; leaves: [number, number, number][] };
const LIMBS: Limb[] = [
  { at: [-0.5, -8.6], pts: [[0, 0], [-0.9, -1.6], [-0.7, -3.2], [-1.7, -5.0]], w: [0.5, 0.06], n: 5, back: true, leaves: [[-0.9, -2.2, 1.5], [-1.5, -4.4, 1.6]] },
  { at: [0.9, -8.0], pts: [[0, 0], [1.5, -1.5], [2.0, -3.0], [3.6, -4.6]], w: [0.55, 0.06], n: 6, back: true, leaves: [[1.6, -1.6, 1.5], [2.6, -3.5, 1.7], [4.0, -4.7, 1.3]] },
  { at: [-1.2, -7.7], pts: [[0, 0], [-1.5, -1.5], [-3.1, -2.0], [-4.5, -3.7]], w: [0.6, 0.06], n: 6, back: true, leaves: [[-1.4, -1.6, 1.4], [-3.2, -2.4, 1.7], [-4.6, -3.9, 1.4]] },
  { at: [-1.5, -6.9], pts: [[0.3, 0.3], [-1.3, -1.0], [-3.1, -1.25], [-4.9, -0.75], [-6.2, 0.35], [-6.5, 1.3]], w: [0.72, 0.07], n: 7, leaves: [[-2.2, -1.5, 1.4], [-4.1, -1.3, 1.6], [-5.7, -0.5, 1.5], [-6.6, 0.9, 1.0]] },
  { at: [1.5, -7.0], pts: [[-0.3, 0.3], [1.2, -0.9], [2.9, -0.8], [4.4, -1.6], [6.0, -0.9], [6.5, 0.1]], w: [0.68, 0.07], n: 7, leaves: [[1.7, -1.3, 1.4], [3.6, -1.4, 1.6], [5.3, -1.5, 1.6], [6.5, -0.3, 1.1]] },
];
const ROOTS: [Pt[], [number, number], boolean][] = [
  [[[2.6, -3.0], [3.9, -2.2], [4.9, -1.0], [5.5, 0.8]], [0.5, 0.26], true], [[[-0.9, -1.3], [-1.3, -0.4], [-1.9, 0.9]], [0.5, 0.3], true], [[[0.9, -1.4], [0.8, -0.4], [0.3, 0.9]], [0.5, 0.34], true],
  [[[-1.5, -3.3], [-2.9, -3.1], [-4.3, -2.75], [-5.35, -1.4], [-5.9, 0.9]], [0.62, 0.3], false], [[[-1.5, -2.0], [-2.25, -1.3], [-2.5, 0.9]], [0.5, 0.34], false], [[[1.5, -2.3], [2.5, -1.6], [3.1, -0.4], [3.2, 0.9]], [0.56, 0.3], false],
];
const MOUTH: [number, number] = [-0.05, -3.1], MW = 2.0;
const upper = (x: number) => 1.25 * Math.max(0, 1 - Math.abs(x / MW) ** 2.3) ** 0.62, lower = (x: number) => 1.4 * Math.max(0, 1 - Math.abs(x / MW) ** 2.6) ** 0.6;
/** The split as it lies when it is shut. */
const shut = (x: number) => 0.16 * Math.sin(x * 3.1) + 0.09 * Math.sin(x * 7.3 + 1) + 0.1 * x * x - 0.18;
const TEETH = [-1.72, -1.4, -1.0, -0.62, -0.2, 0.2, 0.58, 0.98, 1.36, 1.7], LOWER = [-1.55, -1.2, -0.78, -0.4, 0.0, 0.42, 0.8, 1.18, 1.54];
const EYES = { V: { at: [-1.13, -5.62] as [number, number], s: 1.08 }, H: { at: [1.1, -5.78] as [number, number], s: 0.94 } } as const;
type Side = keyof typeof EYES;

const round = (rx: number, up: number, dn: number, f = 0.1): Pt[] => Array.from({ length: 14 }, (_, i): Pt => { const a = Math.PI + (i / 14) * 6.2832, c = Math.cos(a), s = Math.sin(a), q = 1 + f * Math.sin(a * 3 + rx * 9) * 0.5 + f * 0.4 * Math.sin(a * 7); return [c * rx * q, s * (s < 0 ? up : dn) * q]; });
const bark = (k: number, y0: number, y1: number): Paint => (_x, y) => mix3(hex(WOOD.light), hex(WOOD.shade), clamp(k + 0.8 * (y - y0) / (y1 - y0), 0, 1));
function eye(s: Side): PartDef[] {
  const { at } = EYES[s], m = s === 'V' ? 1 : -1, n = (x: string) => x + s;
  // The seam between the lids: lower towards the nose, as in someone who has been angry for a very long time.
  const lid = (x: number) => 0.07 + 0.16 * m * x + 0.05 * Math.sin(x * 6);
  const arc = (up: boolean): Pt[] => { const p: Pt[] = []; for (let i = 0; i <= 8; i++) { const a = Math.PI * (i / 8), x = -Math.cos(a) * 1.0; p.push([x, (up ? -0.78 : 0.66) * Math.sin(a) ** 0.8 + (i === 0 || i === 8 ? lid(x) : 0), i === 0 || i === 8 ? 1 : undefined]); } return p; };
  const line = [0.75, 0.45, 0.15, -0.15, -0.45, -0.75];
  return [
    { name: n('oeje'), on: 'krop', at, },
    { name: n('hul'), on: n('oeje'), at: [0, 0], draw: (l) => { l.sheet(round(0.98, 0.72, 0.6), { paint: (x, y) => mix3(hex('#08060F'), hex('#2A2140'), clamp(Math.hypot(x, y * 1.4) - 0.35, 0, 1)), mat: Mat.ink, shade: null, step: 0.08, depth: 0.24, fill: 0.2, line: 0 }); } },
    { name: n('kulde'), on: n('oeje'), at: [0, 0], free: 0.95, draw: (l) => l.glow(0, 0, 1.25, 1.0, '#3E8F8A') },
    { name: n('iris'), on: n('oeje'), at: [0, 0], free: 0.96, draw: (l) => {
      l.sheet(round(0.5, 0.5, 0.5, 0.07), { paint: (x, y) => { const d = Math.hypot(x, y) / 0.5; return mix3(mix3(hex('#F2FBE6'), hex('#A9DCC8'), clamp(d * 1.3, 0, 1)), hex('#3F7C80'), smooth(0.72, 1.02, d)); }, mat: Mat.ink, shade: null, step: 0.05, fill: 0.07, depth: 0.1, line: 0 });
      // Year rings, and the split that dry wood gets from its middle: that is its pupil.
      for (const [q, w] of [[0.17, 0.016], [0.26, 0.012], [0.33, 0.018], [0.4, 0.011], [0.455, 0.02]] as const) ink(l, round(q, q, q * 0.98, 0.1), w, { paint: '#2D5E62', step: 0.05 });
      l.sheet([[0.01, -0.34, 1], [0.07, -0.1], [0.12, 0.0], [0.06, 0.13], [-0.02, 0.36, 1], [-0.07, 0.1], [-0.11, -0.02], [-0.06, -0.12]], { paint: '#05040A', mat: Mat.ink, shade: null, step: 0.03, depth: 0.1, line: 0 });
      for (const [x, y] of [[0.3, 0.13], [-0.32, 0.1], [0.24, -0.24], [-0.2, -0.28]] as const) ink(l, [[x * 0.2, y * 0.2], [x * 0.6, y * 0.66], [x, y]], 0.014, { open: true, paint: '#0A0A14' });
    } },
    { name: n('guld'), on: n('oeje'), at: [0, 0], free: 1, draw: (l) => { l.sheet(round(0.96, 0.7, 0.58), { paint: (x, y) => { const d = Math.hypot(x, y * 1.4); return mix3(mix3(hex(GOLD[0]), hex(GOLD[1]), clamp(d * 1.5, 0, 1)), hex(GOLD[2]), smooth(0.55, 1, d)); }, mat: Mat.ink, shade: null, step: 0.08, fill: 0.14, depth: 0.1, line: 0 }); l.glow(0, 0, 2.3, 2.1, '#C06A22'); } },
    { name: n('laagU'), on: n('oeje'), at: [0, 0.66], draw: (l) => { const c: Pt[] = [...arc(false).map(([x, y, k]): Pt => [x, y - 0.66, k]), ...line.map((x): Pt => [x, lid(x) - 0.66])]; lidSheet(l, c, 0.34); ink(l, [[-1, lid(-1) - 0.66], ...line.map((x): Pt => [-x, lid(-x) - 0.66]), [1, lid(1) - 0.66]], 0.05, { open: true, paint: EDGE }); for (const k of [0.25, 0.42]) ink(l, [[-0.7, -0.5 + k * 0.9], [0, -0.42 + k], [0.7, -0.5 + k * 0.9]], 0.018, { open: true, paint: '#2A2138' }); } },
    { name: n('laagO'), on: n('oeje'), at: [0, -0.78], draw: (l) => { const c: Pt[] = [...arc(true).map(([x, y, k]): Pt => [x, y + 0.78, k]), ...line.map((x): Pt => [x, lid(x) + 0.78])]; lidSheet(l, c, -0.05); ink(l, [[-1, lid(-1) + 0.78], ...line.map((x): Pt => [-x, lid(-x) + 0.78]), [1, lid(1) + 0.78]], 0.065, { open: true, paint: EDGE }); for (const k of [0.3, 0.5, 0.66]) ink(l, [[-0.8 + k * 0.2, 0.08 + k * 0.55 - 0.1 * m], [0, k * 0.78 - 0.02], [0.8 - k * 0.2, 0.08 + k * 0.55 + 0.1 * m]], 0.02, { open: true, paint: '#2A2138' }); } },
    // The ridge over it: a shelf of bark.
    { name: n('bryn'), on: n('oeje'), at: [0, -0.8], draw: (l) => {
      const q: Pt[] = ([[-1.32, 0.1, 1], [-1.0, -0.26], [-0.4, -0.38], [0.3, -0.3], [0.95, 0.02], [1.28, 0.5, 1], [0.8, 0.33], [0.3, 0.12], [-0.3, 0.06], [-0.9, 0.12]] as Pt[]).map(([x, y, k]) => [x * m, y, k]);
      l.sheet(q, { paint: bark(0.02, -0.4, 0.5), shade: { dx: 0.02, dy: 0.16, soft: 0.22, alpha: 0.5 }, step: 0.1, depth: 0.55, fill: 0.2, line: 0.3 }); ink(l, q, 0.042, { paint: EDGE });
      for (const y of [-0.2, -0.06]) ink(l, ([[-0.95, y * 0.6], [-0.2, y - 0.04], [0.5, y + 0.1], [1.0, y + 0.36]] as Pt[]).map(([a, b]): Pt => [a * m, b]), 0.016, { open: true, paint: '#2A2138' });
    } },
  ];
}
const lidSheet = (l: LayerBuilder, c: Pt[], k: number) => l.sheet(c, { paint: bark(0.25 + k, -0.2, 1.0), shade: null, step: 0.1, depth: 0.55, fill: 0.2, line: 0.2 });
/** A splinter of raw wood, root at 0,0, pointing down. */
const splinter = (len: number, w: number, lean: number) => (l: LayerBuilder) => {
  const c: Pt[] = [[-w, -0.16, 1], [w, -0.16, 1], [w * 0.8, len * 0.35], [w * 0.25 + lean * 0.7, len * 0.72, 1], [lean, len, 1], [-w * 0.3 + lean * 0.4, len * 0.6], [-w * 0.85, len * 0.25]];
  l.sheet(c, { paint: (x, y) => mix3(mix3(hex('#8A6F72'), hex('#EADCC0'), smooth(-0.1, len * 0.7, y)), hex('#5C4A5E'), clamp(x / w, 0, 1) * 0.6), shade: { dx: 0.03, dy: 0.05, soft: 0.1, alpha: 0.4 }, step: 0.06, depth: 0.24, fill: 0.14, line: 0.3 }); ink(l, c, 0.026, { paint: EDGE, step: 0.06 });
  ink(l, [[0, 0], [lean * 0.4, len * 0.45], [lean * 0.8, len * 0.8]], 0.012, { open: true, paint: '#5C4A5E' });
};
const SPL = [0.5, 0.95, 0.6, 1.15, 0.7, 0.9, 0.62, 1.1, 0.7, 0.45], SPLU = [0.5, 0.8, 0.55, 0.95, 0.6, 1.0, 0.55, 0.85, 0.45];
const mouth = (o: number): Pt[] => { const p: Pt[] = []; for (let i = 0; i <= 16; i++) { const x = -MW + (2 * MW * i) / 16; p.push([x, -upper(x) * o + 0.05 * (i % 2 ? 1 : -1), i % 16 ? undefined : 1]); } for (let i = 15; i > 0; i--) { const x = -MW + (2 * MW * i) / 16; p.push([x, lower(x) * o + 0.06 * (i % 2 ? 1 : -1)]); } return p; };
/** Where the light breaks through: near the mouth first, at last out in the limbs. */
const CRACKS: Pt[][][] = [
  [[[-1.9, -3.1], [-2.15, -3.9], [-1.95, -4.6]], [[1.85, -3.2], [2.1, -4.0], [1.9, -4.9], [2.15, -5.6]], [[-0.6, -1.7], [-0.9, -1.1], [-1.0, -0.2]], [[0.8, -1.7], [1.1, -0.9], [0.9, 0.1]], [[0.0, -4.4], [-0.15, -5.0], [0.1, -5.7], [-0.05, -6.5]]],
  [[[-1.5, -6.5], [-1.1, -7.3], [-0.8, -8.3]], [[0.9, -6.7], [0.7, -7.8], [0.3, -9.2], [0.1, -10.5]], [[-2.0, -1.9], [-2.4, -1.1], [-2.5, 0.2]], [[2.1, -1.8], [2.8, -0.9], [3.1, 0.2]], [[-2.2, -3.0], [-3.6, -2.9], [-4.7, -2.2], [-5.4, -1.0]], [[-0.1, -6.9], [-0.35, -7.8], [-0.3, -9]]],
];
const gold = (l: LayerBuilder, p: Pt[], w: number) => { l.beam(p, () => w * 7, () => [0.75, 0.36, 0.1]); l.strip(p, (t) => w * 1.9 * Math.sin(Math.PI * clamp(t, 0.06, 0.94)) ** 0.6, { paint: GOLD[2], mat: Mat.ink, shade: null, step: 0.16 }); l.strip(p, (t) => w * Math.sin(Math.PI * clamp(t, 0.05, 0.95)) ** 0.6 * (0.8 + 0.4 * Math.sin(t * 17)), { paint: GOLD[0], mat: Mat.ink, shade: null, step: 0.16 }); };
/** A cloud of leaves around 0,0: the mass behind, single leaves on it. */
function leaves(l: LayerBuilder, r: Rng, s: number) {
  const k = r(), c = hex(k < 0.4 ? '#8E2A26' : k < 0.75 ? '#A33C28' : '#B4552A'), d = hex('#5A1F2E');
  foliage(l, r, 0, 0, s * 0.82, s * 0.6, 0.34, (_x, y) => mix3(c, d, clamp(0.5 + y / s, 0, 1)), { shade: { dx: 0.08, dy: 0.18, soft: 0.3, alpha: 0.3 }, line: 0.3, fill: 0.5 });
  for (let i = 0; i < 34; i++) {
    const a = i * 2.4 + r() * 0.5, q = s * Math.sqrt((i + 0.5) / 34), x = Math.cos(a) * q, y = Math.sin(a) * q * 0.74, t = a + (r() - 0.5) * 1.4, n = 0.3 + 0.2 * r(), lit = clamp(0.55 - 0.45 * (y / s) - 0.2 * (x / s) + 0.3 * (r() - 0.5), 0, 1), p = mix3(hex(['#B32D22', '#C04A24', '#A8352A'][i % 3]!), hex(['#FF7A32', '#FFAA3E', '#F04E2A'][i % 3]!), lit);
    l.strip([[x, y], [x + Math.cos(t) * n * 0.5, y + Math.sin(t) * n * 0.5 - 0.04], [x + Math.cos(t) * n, y + Math.sin(t) * n + 0.05]], (u) => n * 0.27 * Math.sin(Math.PI * clamp(0.05 + 0.93 * u, 0, 1)) ** 0.8 + 0.004, { paint: () => p, shade: i % 4 ? null : { dx: 0.03, dy: 0.06, soft: 0.08, alpha: 0.35 }, step: n / 5 });
  }
}
const SPIRE: [number, number, number][] = [[-0.3, -9.4, 1.4], [0.5, -11.2, 1.5], [-0.5, -13.0, 1.4], [0.1, -14.8, 1.1]];
const tuftParts = (name: string, on: string, at: readonly (readonly [number, number, number])[], seed: number): PartDef[] => at.map(([x, y, s], i) => ({ name: `${name}${i}`, on, at: [x, y] as [number, number], free: 0.45, draw: (l: LayerBuilder) => leaves(l, rng(seed + i * 7), s) }));
const limbParts = (back: boolean): PartDef[] => LIMBS.flatMap((g, i): PartDef[] => (!!g.back === back ? [{ name: `gren${i}`, on: 'krop', at: g.at, draw: (l) => arm(l, rng(40 + i), g.pts, g.w, g.n, back ? 0 : 0.16) }, ...tuftParts(`loev${i}_`, `gren${i}`, g.leaves, 200 + i * 31)] : []));

export const RODTRAE: PuppetDef = { free: 0.16, parts: [
  { name: 'krop', at: [0, 0] },
  ...limbParts(true), ...tuftParts('top', 'krop', SPIRE, 900),
  { name: 'hule', on: 'krop', at: [0, 0], draw: (l) => l.sheet([[-5.7, 0.9, 1], [-5.3, -1.1], [-4.3, -2.5], [-2.4, -2.9], [0, -2.0], [2.4, -2.4], [4.2, -1.8], [5.2, 0.9, 1]], { paint: (_x, y) => mix3(hex('#0C0916'), hex('#2B2340'), clamp(0.25 + y * 0.3, 0, 1)), mat: Mat.ink, shade: null, step: 0.2, depth: 0.55, fill: 0.5, line: 0 }) },
  { name: 'roedder', on: 'krop', at: [0, 0], draw: (l) => { const r = rng(71); for (const [p, w, b] of ROOTS) if (b) arm(l, r, p, w); } },
  { name: 'stamme', on: 'krop', at: [0, 0], draw: (l) => {
    const r = rng(77), side = (f: (y: number) => number): Pt[] => { const p: Pt[] = []; for (let y = 0.6; y > -15.6; y -= 0.45) p.push([f(y), y]); return p; };
    stem(l, r, { left: L, right: R, top: -15.5, foot: 0.6, tones: WOOD, sun: -0.55, ridges: 20, cracks: 30, line: 0.4, shade: null, show: [-12, 0.4], knots: [{ x: EYES.V.at[0], y: EYES.V.at[1], s: 0.95 }, { x: EYES.H.at[0], y: EYES.H.at[1], s: 0.85 }, { x: 0.2, y: -8.1, s: 0.3 }] });
    ink(l, side(L), 0.06, { open: true, paint: EDGE }); ink(l, side(R), 0.06, { open: true, paint: EDGE });
    // Furrows from the eyes down to the corners of the mouth, and the mouth itself when it is shut.
    for (const d of [-1, 1]) for (const k of [0, 1, 2]) seam(l, [[d * (1.6 + 0.2 * k), -4.95 + 0.1 * k], [d * (2.0 + 0.1 * k), -4.2], [d * (2.02 - 0.06 * k), -3.5 + 0.25 * k]], 0.035 - 0.006 * k, WOOD.deep);
    const m: Pt[] = []; for (let x = -MW; x <= MW + 0.01; x += 0.2) m.push([MOUTH[0] + x, MOUTH[1] + shut(x)]); l.strip(m, (t) => 0.07 * Math.sin(Math.PI * clamp(t, 0.02, 0.98)) ** 0.5 * (1 + 0.4 * Math.sin(t * 23)) + 0.01, { paint: '#0B0813', mat: Mat.ink, shade: null, step: 0.08 });
    for (let i = 0; i < 15; i++) { const x = -1.75 + i * 0.25, d = i % 2 ? 1 : -1; seam(l, [[MOUTH[0] + x, MOUTH[1] + shut(x)], [MOUTH[0] + x + 0.03, MOUTH[1] + shut(x) + d * 0.16], [MOUTH[0] + x - 0.02, MOUTH[1] + shut(x) + d * (0.3 + 0.12 * Math.sin(i * 2))]], 0.026, WOOD.deep); }
  } },
  { name: 'roedder2', on: 'krop', at: [0, 0], draw: (l) => { const r = rng(73); for (const [p, w, b] of ROOTS) if (!b) arm(l, r, p, w, 0, 0.3); } },
  ...[0, 1].map((i): PartDef => ({ name: `revne${i}`, on: 'krop', at: [0, 0], free: 1, draw: (l) => { for (const p of CRACKS[i]!) gold(l, p, 0.045); } })),
  ...limbParts(false),
  // The mouth: what is round it grows with it.
  { name: 'gab', on: 'krop', at: MOUTH, draw: (l) => {
    const o = mouth(1), lip: Pt[] = o.map(([x, y, k]) => [x * 1.09, y * 1.13, k]); l.sheet(lip, { paint: bark(0.2, -1.4, 1.8), shade: null, step: 0.14, depth: 0.24, fill: 0.5, line: 0.3 }); ink(l, lip, 0.04, { paint: EDGE, step: 0.14 });
    l.sheet(o, { paint: (x, y) => mix3(hex('#05030A'), hex('#3A2438'), clamp(Math.hypot(x / MW, y / 1.3) * 1.5 - 0.75, 0, 1)), mat: Mat.ink, shade: null, step: 0.1, depth: 0.24, fill: 0.35, line: 0 });
    for (const k of [0.78, 0.56, 0.36]) ink(l, o.map(([x, y]): Pt => [x * k, y * k + 0.05]), 0.02, { paint: '#4A3046', step: 0.14 }); } },
  { name: 'glo', on: 'gab', at: [0, 0], free: 1, draw: (l) => { const o = mouth(0.97); l.sheet(o, { paint: (x, y) => { const d = Math.hypot(x / MW, (y - 0.35) / 1.35); return mix3(mix3(hex(GOLD[0]), hex(GOLD[1]), clamp(d * 1.7, 0, 1)), hex('#A03C1E'), smooth(0.5, 1, d)); }, mat: Mat.ink, shade: null, step: 0.1, fill: 0.25, depth: 0.1, line: 0 }); } },
  { name: 'skaer', on: 'krop', at: MOUTH, free: 1, draw: (l) => l.glow(0, 0.1, 4.2, 3.4, '#9C5620') },
  { name: 'lygte', on: 'krop', at: [MOUTH[0] + 0.25, MOUTH[1] + 0.02], free: 0.8, draw: LYGTE.parts[0]!.draw }, { name: 'lys', on: 'lygte', at: [0, 0], free: 1, draw: LYGTE.parts[1]!.draw },
  // Fibres that have not let go yet.
  ...[-1.5, -1.05, 1.15, 1.6].map((x, i): PartDef => ({ name: `traad${i}`, on: 'krop', at: [MOUTH[0] + x, MOUTH[1]], draw: (l) => l.strip([[0, -upper(x) - 0.05], [0.05 * (i - 1.5), 0], [0.02, lower(x) + 0.05]], (t) => 0.022 + 0.1 * Math.abs(t - 0.5) ** 1.6, { paint: '#7E6470', mat: Mat.ink, shade: null, step: 0.15 }) })),
  ...TEETH.map((x, i): PartDef => ({ name: `tand${i}`, on: 'krop', at: [MOUTH[0] + x, MOUTH[1]], draw: splinter(SPL[i]!, 0.16 + 0.05 * (i % 3), -x * 0.06) })), ...LOWER.map((x, i): PartDef => ({ name: `tandn${i}`, on: 'krop', at: [MOUTH[0] + x, MOUTH[1]], draw: splinter(SPLU[i]!, 0.17 + 0.05 * (i % 2), x * 0.06) })),
  ...eye('V'), ...eye('H'),
  { name: 'straaler', on: 'krop', at: [0, 0], free: 1, draw: (l) => { const ray = (x: number, y: number, a: number, len: number, w: number, c: number) => l.beam([[x, y], [x + Math.cos(a) * len * 0.5, y + Math.sin(a) * len * 0.5], [x + Math.cos(a) * len, y + Math.sin(a) * len]], (t) => w * (0.25 + t), (px, py) => { const k = (1 - Math.hypot(px - x, py - y) / len) ** 1.3 * c; return [0.9 * k, 0.55 * k, 0.2 * k]; });
    for (const [a, w] of [[2.75, 1.5], [3.35, 0.9], [0.3, 1.5], [-0.25, 0.8], [1.57, 1.8]] as const) ray(MOUTH[0], MOUTH[1], a, 9, w, 0.75); for (const s of ['V', 'H'] as const) for (const d of [-0.5, 0.15]) ray(EYES[s].at[0], EYES[s].at[1], s === 'V' ? Math.PI - d : d, 8, 0.7, 0.7); } },
] };

export type State = {
  now: number; x: number; y?: number; size: number;
  /** How far the eyes are open, the left and the right one in the picture; where they look (-1..1, down positive); how low the brows are. */
  oeje: [number, number]; blik: [number, number]; vrede?: number;
  mund: number;
  /** Light inside it: 0..1, and how far out through the bark it has come. */
  ild?: number; revner?: number;
  /** 0..1: from bare to red. */
  blade?: number;
  /** Her lantern lies in its mouth. */
  lygte?: boolean;
};
export function moveTrae(p: Puppet, s: State) {
  const j = (n: string) => p.joint(n), t = s.now, o = clamp(s.mund, 0, 1.2), ild = s.ild ?? 0, rev = s.revner ?? ild, bl = s.blade ?? 0, breath = Math.sin(t * 0.9);
  p.x = s.x; p.y = s.y ?? 0; p.size = s.size; p.plane = 'bag';
  j('krop').sx = 1 + 0.004 * breath; j('krop').sy = 1 + 0.005 * Math.sin(t * 0.9 + 1);
  LIMBS.forEach((g, i) => { j(`gren${i}`).r = (0.014 + 0.006 * i % 3) * Math.sin(t * (0.5 + 0.07 * i) + i * 2) - 0.02 * o; g.leaves.forEach((_, k) => grow(`loev${i}_${k}`, 0.2 + 0.18 * k + 0.05 * i)); });
  SPIRE.forEach((_, k) => grow(`top${k}`, 0.25 + 0.16 * k));
  function grow(n: string, at: number) { const k = easeBack(clamp((bl * 1.5 - at * 0.95) / 0.45, 0, 1)), q = j(n); q.sx = q.sy = Math.max(0.001, k); q.a = bl * 1.5 > at * 0.95 ? 1 : 0; q.r = 0.35 * (1 - k) + 0.03 * Math.sin(t * 1.1 + at * 20); }
  for (const e of ['V', 'H'] as const) {
    const k = clamp(s.oeje[e === 'V' ? 0 : 1], 0, 1.15), m = e === 'V' ? 1 : -1, z = EYES[e].s; j('oeje' + e).sx = j('oeje' + e).sy = z; const [bx, by] = s.blik;
    j('laagO' + e).sy = 1 - 0.86 * k; j('laagU' + e).sy = 1 - 0.8 * k; for (const n of ['hul', 'iris', 'kulde', 'guld']) j(n + e).a = k > 0.015 ? 1 : 0;
    j('kulde' + e).a = clamp(k, 0, 1) * (1 - ild) * (0.85 + 0.15 * breath); j('iris' + e).a *= 1 - smooth(0.2, 0.6, ild); j('guld' + e).a *= smooth(0.15, 0.7, ild);
    j('iris' + e).x = 0.36 * bx + 0.012 * Math.sin(t * 2.3); j('iris' + e).y = 0.17 * by + 0.03; j('iris' + e).r = 0.1 * bx;
    j('bryn' + e).y = -0.14 * k + 0.16 * (s.vrede ?? 0); j('bryn' + e).r = m * (0.1 * (s.vrede ?? 0) - 0.04 * k);
  }
  const wide = 1 - 0.1 * (1 - Math.min(1, o)); j('gab').a = o > 0.02 ? 1 : 0; j('gab').sy = Math.max(0.01, o); j('gab').sx = wide;
  TEETH.forEach((x, i) => { const q = j(`tand${i}`); q.a = o > 0.06 ? 1 : 0; q.y = -upper(x) * o; q.x = x * (wide - 1); q.sy = clamp(o * 1.5, 0.05, 1); });
  LOWER.forEach((x, i) => { const q = j(`tandn${i}`); q.a = o > 0.06 ? 1 : 0; q.y = lower(x) * o; q.x = x * (wide - 1); q.sy = -clamp(o * 1.5, 0.05, 1); });
  for (let i = 0; i < 4; i++) { const q = j(`traad${i}`); q.sy = Math.max(0.01, o); q.a = o > 0.05 ? 1 - smooth(0.5 + 0.1 * i, 0.62 + 0.1 * i, o) : 0; }
  j('glo').a = smooth(0, 0.6, ild); j('skaer').a = ild * (0.85 + 0.15 * Math.sin(t * 5)); j('straaler').a = smooth(0.5, 1, ild) * (0.8 + 0.2 * Math.sin(t * 3.1));
  j('revne0').a = smooth(0.05, 0.45, rev); j('revne1').a = smooth(0.4, 0.9, rev);
  j('lygte').a = s.lygte ? 1 : 0; j('lygte').y = lower(0) * o - 0.95 * Math.min(1, o) - 0.15; j('lygte').r = 0.24;
}
/** A point on the tree, in the landscape. */
export const paa = (s: State, x: number, y: number) => ({ x: s.x + s.size * x, y: (s.y ?? 0) + s.size * y });
export const MUND = MOUTH, OEJE = { V: EYES.V.at, H: EYES.H.at };

/** A finger that comes up out of the ground, with the earth it has pushed aside. */
export const kloDef = (len: number, w: number, knot = 0.5): PuppetDef => ({ free: 0.22, parts: [...finger(len, w, knot), { name: 'muld', at: [0, 0], draw: (l) => {
  const c: Pt[] = [[-w * 2.6, 0.16, 1], [-w * 1.9, -0.06], [-w * 1.0, -0.13], [-w * 0.2, -0.05], [w * 0.7, -0.16], [w * 1.7, -0.05], [w * 2.7, 0.15, 1], [w, 0.24], [-w, 0.25]];
  l.sheet(c, { paint: (_x, y) => mix3(hex('#7C6A74'), hex('#40364C'), clamp(0.5 + y * 2.6, 0, 1)), shade: null, step: 0.06, depth: 0.24, fill: 0.14, line: 0.5 }); ink(l, c.slice(0, 7), 0.026, { open: true, paint: EDGE });
  for (let i = 0; i < 5; i++) { const x = (-2.2 + i * 1.1) * w; l.sheet([[x - 0.07, 0.14], [x, 0.05], [x + 0.08, 0.13], [x, 0.2]], { paint: i % 2 ? '#5A4A5C' : '#8D7880', shade: null, step: 0.04, depth: 0.1, line: 0.4 }); } } }] });
/** The red leaf that falls at the end. */
export const BLAD: PuppetDef = { free: 0.6, parts: [{ name: 'blad', at: [0, 0], draw: (l) => { const c: Pt[] = [[0, -0.5, 1], [0.2, -0.2], [0.24, 0.1], [0, 0.5, 1], [-0.22, 0.12], [-0.2, -0.2]]; l.sheet(c, { paint: (x, y) => mix3(hex('#FF6A35'), hex('#B3261F'), clamp(0.5 + x * 1.5 + y * 0.4, 0, 1)), step: 0.05, depth: 0.24, line: 0.4, shade: null }); ink(l, c, 0.025, { step: 0.05 }); ink(l, [[0, -0.65], [0.01, 0], [0, 0.45]], 0.014, { open: true }); } }] };
