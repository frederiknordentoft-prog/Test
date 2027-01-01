// Rod: a dead tree that stands on its roots as a hand stands on its fingers. Its eyes are cut wood, ring within ring; its mouth is a split that opens.
// About 16 tern high, feet at 0,0, face straight ahead. Everything it does is in `State`; moveTrae turns every joint from it.
import { clamp, easeBack, lerp, smooth } from '../core/math';
import { hex } from '../core/palette';
import { rng, type Rng } from '../core/rng';
import { LayerBuilder, Mat, mix3 } from '../paper/builder';
import { foliage, limb, round as shaded, seam, shine, stem, type Wood } from '../paper/forest';
import type { Pt } from '../paper/geom';
import { chain, curl, ink, type PartDef, type Puppet, type PuppetDef } from '../stage/puppet';
import { branches } from '../stories/skov';
import { LYGTE } from './sif';

const WOOD: Wood = { light: '#B7A3A6', mid: '#6B5A70', shade: '#39314E', deep: '#151021' }, EDGE = '#15111F';
const SUN = { x: -0.5, y: -0.86 }, GOLD = ['#FFF3C4', '#FFC65A', '#F08A2C'] as const;
/** Half its width at a height, from the ground to the broken spire. */
const WIDE: readonly (readonly [number, number])[] = [[0.6, 1.5], [-0.6, 1.6], [-1.6, 1.85], [-2.8, 2.2], [-4.2, 2.12], [-5.6, 2.22], [-6.8, 2.25], [-7.8, 2.0], [-9, 1.5], [-11.4, 1.3], [-15.6, 1.1]];
const half = (y: number) => { for (let i = 1; i < WIDE.length; i++) { const [a, p] = WIDE[i - 1]!, [b, q] = WIDE[i]!; if (y >= b) return lerp(p, q, smooth(0, 1, clamp((a - y) / (a - b), 0, 1)) * 0.5 + 0.5 * clamp((a - y) / (a - b), 0, 1)); } return 0.05; };
const sway = (y: number) => 0.22 * Math.sin(y * 0.42 + 0.6) - 0.05 * Math.max(0, -y - 7);
const L = (y: number) => sway(y) - half(y) * (1 + 0.05 * Math.sin(y * 2.1 + 1) + 0.03 * Math.sin(y * 4.7)), R = (y: number) => sway(y) + half(y) * (1 + 0.05 * Math.sin(y * 1.8 + 4) + 0.03 * Math.sin(y * 5.3 + 2));

/** The colour of the trunk at a place: what grows out of it begins in the same. */
const skin = shaded(WOOD), lie = shine(-0.55), trunk = (x: number, y: number) => skin(lie(clamp((x - L(y)) / (R(y) - L(y)), 0, 1)));
/** A thick arm of it, with its inked edge, twigs along it. grown: it rises out of the trunk over this share of its length. */
function arm(l: LayerBuilder, r: Rng, pts: Pt[], w: [number, number], twigs = 0, grown = 0, at: readonly [number, number] = [0, 0]) {
  const wide = (t: number) => (w[0] + (w[1] - w[0]) * t ** 0.8) * 1.04 + 0.05, go = grown * 0.72;
  l.strip(pts, (t) => (grown ? (t < go ? 0.004 : wide(t) * smooth(go * 0.9, grown * 1.25, t)) : wide(t)), { paint: EDGE, mat: Mat.ink, shade: null, step: 0.16 });
  limb(l, r, { pts, w, tones: WOOD, sun: SUN, rings: Math.round(5 + w[0] * 8), line: grown ? 0 : 0.3, shade: null, grown: grown || undefined, from: (x, y) => trunk(at[0] + x, at[1] + y) });
  for (let i = 0; i < twigs; i++) { const k = 0.3 + 0.7 * (i + 0.5) / twigs, f = k * (pts.length - 1), n = Math.min(pts.length - 2, Math.floor(f)), a = pts[n]!, b = pts[n + 1]!, x = lerp(a[0], b[0], f - n), y = lerp(a[1], b[1], f - n), dir = Math.atan2(b[1] - a[1], b[0] - a[0]); branches(l, r, x, y, dir + (i % 2 ? 1 : -1) * (0.5 + 0.5 * r()), 1.3 + 1.2 * r(), 0.11 * (1.3 - k), '#3B3149', i % 3 ? 1 : 2, 0.6); }
}
/** Its limbs: joint, spine, thickness, twigs; where the leaves sit on it. */
type Limb = { at: [number, number]; pts: Pt[]; w: [number, number]; n: number; back?: boolean; leaves: [number, number, number][] };
const LIMBS: Limb[] = [
  { at: [-0.5, -8.6], pts: [[0, 0], [-0.9, -1.6], [-0.7, -3.2], [-1.7, -5.0]], w: [0.5, 0.06], n: 5, back: true, leaves: [[-0.9, -2.2, 1.5], [-1.5, -4.4, 1.6]] },
  { at: [0.9, -8.0], pts: [[0, 0], [1.5, -1.5], [2.0, -3.0], [3.6, -4.6]], w: [0.55, 0.06], n: 6, back: true, leaves: [[1.6, -1.6, 1.5], [2.6, -3.5, 1.7], [4.0, -4.7, 1.3]] },
  { at: [-1.2, -7.7], pts: [[0, 0], [-1.5, -1.5], [-3.1, -2.0], [-4.5, -3.7]], w: [0.6, 0.06], n: 6, back: true, leaves: [[-1.4, -1.6, 1.4], [-3.2, -2.4, 1.7], [-4.6, -3.9, 1.4]] },
  { at: [-1.5, -6.9], pts: [[0.3, 0.3], [-1.3, -1.0], [-3.1, -1.25], [-4.9, -0.95], [-6.2, -0.2], [-6.7, 0.6]], w: [0.72, 0.07], n: 7, leaves: [[-2.2, -1.5, 1.4], [-4.1, -1.3, 1.6], [-5.7, -0.8, 1.4]] },
  { at: [1.5, -7.0], pts: [[-0.3, 0.3], [1.2, -0.9], [2.9, -0.8], [4.4, -1.6], [6.0, -0.9], [6.5, 0.1]], w: [0.68, 0.07], n: 7, leaves: [[1.7, -1.3, 1.4], [3.6, -1.4, 1.6], [5.3, -1.5, 1.6], [6.5, -0.3, 1.1]] },
  // The trunk has been broken off; two leaders went on from it.
  { at: [-0.6, -10.2], pts: [[0.1, 1.0], [-0.35, -1.0], [-1.3, -2.8], [-1.5, -5.0]], w: [0.66, 0.06], n: 6, leaves: [[-0.1, -0.8, 1.35], [-1.4, -2.7, 1.5], [-1.5, -4.8, 1.4]] },
  { at: [0.6, -10.4], pts: [[-0.1, 1.0], [0.45, -1.2], [0.9, -2.4], [2.0, -4.4]], w: [0.62, 0.06], n: 6, leaves: [[0.6, -1.2, 1.3], [1.2, -2.9, 1.5], [2.1, -4.4, 1.3]] },
];
const ROOTS: [Pt[], [number, number], boolean][] = [
  [[[1.2, -2.6], [2.7, -2.9], [3.5, -1.5], [4.2, -0.9], [4.5, 0.9]], [0.42, 0.18], true], [[[-1.0, -1.9], [-2.9, -2.65], [-4.15, -1.5], [-4.9, 0.9]], [0.38, 0.17], true], [[[-0.9, -0.9], [-1.4, -0.3], [-2.0, 0.9]], [0.5, 0.3], true], [[[0.9, -1.2], [0.9, -0.4], [0.5, 0.9]], [0.5, 0.34], true],
  [[[-1.05, -4.5], [-1.5, -3.6], [-2.6, -3.2], [-3.95, -3.45], [-4.75, -2.3], [-5.3, -1.75], [-5.75, -0.5], [-6.5, 0.9]], [0.56, 0.13], false], [[[-0.7, -2.6], [-1.2, -1.6], [-2.05, -1.1], [-2.5, 0.0], [-3.1, 0.9]], [0.48, 0.2], false],
  [[[1.1, -4.3], [1.6, -3.3], [2.8, -2.9], [3.9, -3.0], [4.7, -1.7], [5.4, -1.1], [6.0, 0.9]], [0.52, 0.13], false], [[[0.9, -2.6], [1.5, -1.7], [2.3, -1.2], [2.8, 0.0], [3.2, 0.9]], [0.46, 0.2], false], [[[0.1, -1.9], [0.0, -1.0], [-0.45, -0.1], [-0.6, 0.9]], [0.44, 0.3], false],
];
const MOUTH: [number, number] = [-0.05, -3.1], MW = 1.9;
const upper = (x: number) => (1.32 - 0.14 * x / MW + 0.07 * Math.sin(x * 4)) * Math.max(0, 1 - Math.abs(x / MW) ** 2.3) ** 0.62, lower = (x: number) => (1.62 - 0.2 * x / MW + 0.08 * Math.sin(x * 3 + 1)) * Math.max(0, 1 - Math.abs(x / MW) ** 2.4) ** 0.6;
/** The split as it lies when it is shut. */
const SHUT: [number, number][] = [[-1.95, 0.56], [-1.62, 0.2], [-1.2, 0.14], [-0.66, -0.1], [-0.52, 0.06], [0.1, -0.14], [0.24, -0.27], [0.4, -0.04], [1.02, -0.02], [1.16, -0.16], [1.34, 0.12], [1.95, 0.44]];
const TEETH = [-1.62, -1.3, -0.92, -0.55, -0.2, 0.16, 0.55, 0.9, 1.28, 1.6], LOWER = [-1.5, -1.16, -0.74, -0.34, 0.72, 1.1, 1.46];
const EYES = { V: { at: [-1.08, -5.72] as [number, number], s: 1.06 }, H: { at: [1.0, -5.9] as [number, number], s: 0.9 } } as const;
type Side = keyof typeof EYES;

const round = (rx: number, up: number, dn: number, f = 0.1): Pt[] => Array.from({ length: 14 }, (_, i): Pt => { const a = Math.PI + (i / 14) * 6.2832, c = Math.cos(a), s = Math.sin(a), q = 1 + f * Math.sin(a * 3 + rx * 9) * 0.5 + f * 0.4 * Math.sin(a * 7); return [c * rx * q, s * (s < 0 ? up : dn) * q]; });
const EW = 0.86;
/** The hollow an eye lies in: an old knot, torn open. m: 1 for the left one, the inner corner to the right. */
const hollow = (m: number, k = 1): { up: Pt[]; low: Pt[]; all: Pt[] } => {
  const X = Array.from({ length: 11 }, (_, i) => -EW + (2 * EW * i) / 10), f = (x: number) => Math.max(0, 1 - Math.abs(x / EW) ** 2.4) ** 0.62, c = (x: number) => 0.1 * m * x;
  const up = X.map((x, i): Pt => [x * k, (c(x) - (0.8 - 0.14 * m * x) * f(x) * (1 + 0.07 * Math.sin(i * 2.7))) * k, i % 10 ? undefined : 1]), low = X.map((x, i): Pt => [x * k, (c(x) + (0.62 + 0.1 * m * x) * f(x) * (1 + 0.08 * Math.sin(i * 3.1 + 1))) * k, i % 10 ? undefined : 1]);
  return { up, low, all: [...up, ...low.slice(1, -1).reverse()] };
};
function eye(s: Side): PartDef[] {
  const { at } = EYES[s], m = s === 'V' ? 1 : -1, n = (x: string) => x + s, h = hollow(m);
  // The seam between the lids: a split in the bark, lower towards the nose.
  const seamY = (x: number) => 0.06 + 0.15 * m * x + 0.07 * Math.sin(x * 7 + m) + 0.03 * Math.sin(x * 17), cols = Array.from({ length: 13 }, (_, i) => -EW + (2 * EW * i) / 12), line = cols.map((x): Pt => [x, seamY(x)]);
  // A lid is bark like all the rest: its grain runs on down over it.
  const lid = (l: LayerBuilder, rim: Pt[], y0: number, upper_: boolean) => {
    const c: Pt[] = [...rim.map(([x, y, k]): Pt => [x * 1.05, (y - 0.02) * 1.06 - y0, k]), ...line.slice(1, -1).reverse().map(([x, y]): Pt => [x, y - y0])];
    l.sheet(c, { paint: (x, y) => { const d = clamp(Math.abs(y + y0 - seamY(x)) / 0.7, 0, 1); return mix3(trunk(at[0] + x, at[1]), hex(WOOD.deep), upper_ ? 0.1 + 0.42 * (1 - d) ** 2 : 0.42 - 0.3 * d); }, shade: null, step: 0.1, depth: 0.24, fill: 0.16, line: 0.1 });
    for (const i of [0, 1, 3, 4, 7, 8]) { const x = -0.68 + i * 0.17 + 0.05 * Math.sin(i * 3), e = (upper_ ? -0.72 : 0.56) * (1 - (x / 0.95) ** 2) ** 0.6, a = seamY(x); seam(l, [[x * 0.92, e - y0], [x + 0.03 * Math.sin(i * 2), (e + a) / 2 - y0], [x + 0.02 * Math.sin(i * 5), lerp(e, a, 0.55 + 0.4 * Math.abs(Math.sin(i * 2.3))) - y0]], 0.018 + 0.012 * (i % 3), WOOD.deep); }
    if (upper_) l.strip(line.map(([x, y]): Pt => [x, y - y0]), (t) => 0.055 * Math.sin(Math.PI * clamp(t, 0.03, 0.97)) ** 0.6 * (1 + 0.4 * Math.sin(t * 19)) + 0.01, { paint: '#0B0813', mat: Mat.ink, shade: null, step: 0.07 });
  };
  return [
    { name: n('oeje'), on: 'krop', at },
    { name: n('hul'), on: n('oeje'), at: [0, 0], draw: (l) => { l.sheet(h.all, { paint: (x, y) => mix3(hex('#07050D'), hex('#2C2342'), smooth(0.1, 0.62, y - 0.1 * m * x)), mat: Mat.ink, shade: null, step: 0.08, depth: 0.24, fill: 0.18, line: 0 }); ink(l, h.all, 0.035, { paint: '#0B0813' }); } },
    { name: n('kulde'), on: n('oeje'), at: [0, 0], free: 0.95, draw: (l) => l.glow(0, 0, 0.95, 0.85, '#2F7F80') },
    { name: n('iris'), on: n('oeje'), at: [0, 0], free: 0.96, draw: (l) => {
      l.sheet(round(0.37, 0.37, 0.37, 0.07), { paint: (x, y) => { const d = Math.hypot(x, y) / 0.37; return mix3(mix3(hex('#FBFFE9'), hex('#B9E8D0'), clamp(d * 1.2, 0, 1)), hex('#4A8F90'), smooth(0.7, 1.02, d)); }, mat: Mat.ink, shade: null, step: 0.05, fill: 0.06, depth: 0.1, line: 0 });
      // Year rings, and the split that dry wood gets from its middle: that is its pupil.
      for (const [q, w] of [[0.15, 0.012], [0.22, 0.009], [0.28, 0.013], [0.335, 0.014]] as const) ink(l, round(q, q, q * 0.98, 0.1), w, { paint: '#2D5E62', step: 0.05 });
      l.sheet([[0.01, -0.27, 1], [0.05, -0.08], [0.085, 0.0], [0.045, 0.1], [-0.015, 0.28, 1], [-0.05, 0.08], [-0.08, -0.02], [-0.045, -0.1]], { paint: '#05040A', mat: Mat.ink, shade: null, step: 0.03, depth: 0.1, line: 0 });
      for (const [x, y] of [[0.24, 0.1], [-0.2, 0.12], [-0.15, -0.2]] as const) ink(l, [[x * 0.2, y * 0.2], [x * 0.6, y * 0.66], [x, y]], 0.01, { open: true, paint: '#0A0A14' });
    } },
    { name: n('guld'), on: n('oeje'), at: [0, 0], free: 1, draw: (l) => { l.sheet(h.all.map(([x, y, k]): Pt => [x * 0.98, y * 0.98, k]), { paint: (x, y) => { const d = Math.hypot(x, y * 1.3); return mix3(mix3(hex(GOLD[0]), hex(GOLD[1]), clamp(d * 1.5, 0, 1)), hex(GOLD[2]), smooth(0.5, 0.95, d)); }, mat: Mat.ink, shade: null, step: 0.08, fill: 0.14, depth: 0.1, line: 0 }); l.glow(0, 0, 2.3, 2.1, '#C06A22'); } },
    { name: n('laagU'), on: n('oeje'), at: [0, 0.6], draw: (l) => lid(l, h.low, 0.6, false) }, { name: n('laagO'), on: n('oeje'), at: [0, -0.78], draw: (l) => lid(l, h.up, -0.78, true) },
    // Over it scales of bark, one upon the other.
    { name: n('bryn'), on: n('oeje'), at: [0, -0.74], draw: (l) => {
      for (let i = 0; i < 4; i++) { const u = [0.08, 0.9, 0.3, 0.62][i]!, x = m * lerp(-0.66, 0.74, u), y = lerp(-0.14, 0.3, u ** 1.5) - 0.2 * Math.sin(Math.PI * u) + [0, 0, -0.06, 0.05][i]!, a = lerp(-0.3, 0.72, u) + [0.1, 0.1, -0.1, 0.06][i]!, L_ = [0.5, 0.44, 0.66, 0.7][i]!, W_ = [0.15, 0.17, 0.16, 0.19][i]!, c = Math.cos(a), q = Math.sin(a);
        const p = ([[-L_, -0.02, 1], [-L_ * 0.3, -W_], [L_ * 0.5, -W_ * 0.8], [L_ * 1.05, W_ * 0.3, 1], [L_ * 0.55, W_ * 0.55], [L_ * 0.4, W_ * 1.1, 1], [-L_ * 0.3, W_ * 0.85]] as Pt[]).map(([b, d, k]): Pt => [x + m * (b * c - d * q), y + b * q + d * c, k]);
        l.sheet(p, { paint: (v, w) => mix3(trunk(at[0] + v * 0.9, at[1]), hex(w < y ? WOOD.mid : WOOD.deep), clamp(0.3 + Math.abs(w - y) * 1.6, 0, 0.8)), shade: { dx: 0.02, dy: 0.12, soft: 0.16, alpha: 0.5 }, step: 0.08, depth: 0.24, fill: 0.14, line: 0.3 }); ink(l, p, 0.022, { paint: EDGE }); ink(l, ([[-L_ * 0.6, 0], [0, -W_ * 0.2], [L_ * 0.7, W_ * 0.1]] as Pt[]).map(([b, d]): Pt => [x + m * (b * c - d * q), y + b * q + d * c]), 0.013, { open: true, paint: '#2A2138' }); }
    } },
  ];
}
/** A splinter of raw wood, root at 0,0, pointing down. */
const splinter = (len: number, w: number, lean: number) => (l: LayerBuilder) => {
  const c: Pt[] = [[-w, -0.05, 1], [w, -0.05, 1], [w * 0.8, len * 0.35], [w * 0.25 + lean * 0.7, len * 0.72, 1], [lean, len, 1], [-w * 0.3 + lean * 0.4, len * 0.6], [-w * 0.85, len * 0.25]];
  l.sheet(c, { paint: (x, y) => mix3(mix3(hex('#8A6F72'), hex('#EADCC0'), smooth(-0.1, len * 0.7, y)), hex('#5C4A5E'), clamp(x / w, 0, 1) * 0.6), shade: { dx: 0.03, dy: 0.05, soft: 0.1, alpha: 0.4 }, step: 0.06, depth: 0.24, fill: 0.14, line: 0.3 }); ink(l, c, 0.026, { paint: EDGE, step: 0.06 });
  ink(l, [[0, 0], [lean * 0.4, len * 0.45], [lean * 0.8, len * 0.8]], 0.012, { open: true, paint: '#5C4A5E' });
};
const SPL = [0.45, 1.05, 0.6, 1.3, 0.65, 0.95, 0.55, 1.2, 0.8, 0.45], SPLU = [0.5, 1.0, 0.55, 0.85, 0.7, 1.15, 0.5];
/** The lips: torn bark along the upper edge (1) or the lower (-1). */
/** til: how far to the right it is drawn. */
const lip = (d: 1 | -1, til = MW) => (l: LayerBuilder) => { const f = d > 0 ? upper : lower, n = 14, hel = til >= MW, X = (i: number) => -MW + (2 * MW * i) / n, a: Pt[] = [], b: Pt[] = []; for (let i = 0; i <= n; i++) { const x = X(i); if (x > til) break; a.push([x * 1.05, -d * (f(x) * 1.03 + 0.03 + 0.13 * ((i * 3) % 4) / 3), 1]); if (i % n) b.unshift([x * 0.96, -d * (f(x) * 0.96 - 0.03 - 0.1 * ((i * 5) % 3) / 2), i % 2 ? 1 : undefined]); }
  l.sheet([...a, ...b], { paint: (x, y) => mix3(trunk(MOUTH[0] + x, MOUTH[1] + y), hex(d > 0 ? WOOD.deep : WOOD.shade), 0.45), shade: { dx: 0.02, dy: 0.12, soft: 0.2, alpha: 0.5 }, step: 0.1, depth: 0.24, fill: 0.25, line: 0.3 }); if (hel) ink(l, [...a, ...b], 0.03, { paint: EDGE, step: 0.1 }); else for (const c of [a, [...b, a[0]!]]) ink(l, c, 0.03, { open: true, paint: EDGE, taper: false }); };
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
  foliage(l, r, 0, 0, s * 0.82, s * 0.6, 0.42, (_x, y) => mix3(c, d, clamp(0.5 + y / s, 0, 1)), { shade: { dx: 0.08, dy: 0.18, soft: 0.3, alpha: 0.3 }, line: 0.3, fill: 0.5 });
  for (let i = 0; i < 32; i++) {
    const a = i * 2.4 + r() * 0.5, q = s * Math.sqrt((i + 0.5) / 32), x = Math.cos(a) * q, y = Math.sin(a) * q * 0.74, t = a + (r() - 0.5) * 1.4, n = 0.34 + 0.22 * r(), lit = clamp(0.55 - 0.45 * (y / s) - 0.2 * (x / s) + 0.3 * (r() - 0.5), 0, 1), p = mix3(hex(['#B32D22', '#C04A24', '#A8352A'][i % 3]!), hex(['#FF7A32', '#FFAA3E', '#F04E2A'][i % 3]!), lit);
    l.strip([[x, y], [x + Math.cos(t) * n * 0.5, y + Math.sin(t) * n * 0.5 - 0.04], [x + Math.cos(t) * n, y + Math.sin(t) * n + 0.05]], (u) => n * 0.27 * Math.sin(Math.PI * clamp(0.05 + 0.93 * u, 0, 1)) ** 0.8 + 0.004, { paint: () => p, shade: i % 4 ? null : { dx: 0.03, dy: 0.06, soft: 0.08, alpha: 0.35 }, step: n / 4 });
  }
}
const SPIRE: [number, number, number][] = [[-1.7, -9.0, 1.3], [1.8, -8.9, 1.2], [-0.2, -12.2, 1.5], [0.1, -14.0, 1.4]];
const tuftParts = (name: string, on: string, at: readonly (readonly [number, number, number])[], seed: number): PartDef[] => at.map(([x, y, s], i) => ({ name: `${name}${i}`, on, at: [x, y] as [number, number], free: 0.45, draw: (l: LayerBuilder) => leaves(l, rng(seed + i * 7), s) }));
const limbParts = (back: boolean): PartDef[] => LIMBS.flatMap((g, i): PartDef[] => (!!g.back === back ? [{ name: `gren${i}`, on: 'krop', at: g.at, draw: (l) => arm(l, rng(40 + i), g.pts, g.w, g.n, back ? 0 : 0.2, g.at) }, ...tuftParts(`loev${i}_`, `gren${i}`, g.leaves, 200 + i * 31)] : []));

export const RODTRAE: PuppetDef = { free: 0.16, parts: [
  { name: 'krop', at: [0, 0] },
  ...limbParts(true), ...tuftParts('top', 'krop', SPIRE, 900),
  { name: 'hule', on: 'krop', at: [0, 0], draw: (l) => l.sheet([[-4.9, 0.9, 1], [-4.15, -1.5], [-2.9, -2.6], [-1.0, -2.0], [1.2, -2.6], [2.7, -2.85], [3.5, -1.5], [4.2, -0.9], [4.5, 0.9, 1]], { paint: (_x, y) => mix3(hex('#0B0815'), hex('#2B2744'), clamp(0.1 + y * 0.35, 0, 1)), mat: Mat.ink, shade: null, step: 0.2, depth: 0.24, fill: 0.5, line: 0 }) },
  { name: 'roedder', on: 'krop', at: [0, 0], draw: (l) => { const r = rng(71); for (const [p, w, b] of ROOTS) if (b) arm(l, r, p, w); } },
  { name: 'stamme', on: 'krop', at: [0, 0], draw: (l) => {
    const r = rng(77), side = (f: (y: number) => number): Pt[] => { const p: Pt[] = []; for (let y = 0.6; y > -11.3; y -= 0.45) p.push([f(y), y]); return p; };
    stem(l, r, { left: L, right: R, top: -11.2, foot: 0.6, tones: WOOD, sun: -0.55, ridges: 16, cracks: 26, line: 0.4, shade: null, show: [-11.2, 0.4], knots: [{ x: EYES.V.at[0], y: EYES.V.at[1], s: 0.95 }, { x: EYES.H.at[0], y: EYES.H.at[1], s: 0.85 }, { x: 0.2, y: -8.1, s: 0.3 }] });
    ink(l, side(L), 0.06, { open: true, paint: EDGE }); ink(l, side(R), 0.06, { open: true, paint: EDGE });
    // The old knots its eyes lie in, and the mouth when it is shut: a split across the grain.
    for (const s of ['V', 'H'] as const) for (const q of [1.16, 1.34, 1.55]) { const c = hollow(s === 'V' ? 1 : -1, q * EYES[s].s).all.map(([x, y]): Pt => [EYES[s].at[0] + x, EYES[s].at[1] + y]); for (const [a, b] of [[1, 7], [9, 13], [14, 19]] as const) seam(l, c.slice(a, b + 1), 0.035 - 0.012 * (q - 1), WOOD.deep); }
    for (const d of [-1, 1]) for (const k of [0, 1]) seam(l, [[d * (1.35 + 0.25 * k), -4.95 + 0.1 * k], [d * (1.75 + 0.08 * k), -4.3], [d * (1.85 - 0.06 * k), -3.6 + 0.25 * k]], 0.034 - 0.006 * k, WOOD.deep);
    l.strip(SHUT.map(([x, y]): Pt => [MOUTH[0] + x, MOUTH[1] + y, 1]), (t) => 0.1 * Math.sin(Math.PI * clamp(t, 0.02, 0.98)) ** 0.8 * (1 + 0.45 * Math.sin(t * 23)) + 0.008, { paint: '#0B0813', mat: Mat.ink, shade: null, step: 0.08 });
    SHUT.slice(1, -1).forEach(([x, y], i) => seam(l, [[MOUTH[0] + x, MOUTH[1] + y], [MOUTH[0] + x + 0.03, MOUTH[1] + y + (y < 0 ? -0.22 : 0.22)], [MOUTH[0] + x - 0.02, MOUTH[1] + y + (y < 0 ? -1 : 1) * (0.5 + 0.2 * Math.sin(i * 2))]], 0.034, WOOD.deep));
  } },
  // What still burns in it when it sleeps: a little light in the split.
  { name: 'gloed', on: 'krop', at: [0, 0], free: 1, draw: (l) => { const p = SHUT.slice(1, -1).map(([x, y]): Pt => [MOUTH[0] + x, MOUTH[1] + y + 0.01]); l.beam(p, () => 0.5, () => [0.42, 0.18, 0.04]); l.strip(p.map(([x, y]): Pt => [x, y, 1]), (t) => 0.036 * Math.sin(Math.PI * clamp(t, 0.02, 0.98)) ** 0.7 * (1 + 0.5 * Math.sin(t * 23)), { paint: '#F0902E', mat: Mat.ink, shade: null, step: 0.08 }); } },
  { name: 'brud', on: 'krop', at: [0, 0], draw: (l) => { const c: Pt[] = [[L(-10.6) + 0.02, -10.6, 1], [L(-11.2) + 0.03, -11.3], [-1.35, -12.0, 1], [-1.1, -11.7, 1], [-0.95, -11.9, 1], [-0.62, -11.55, 1], [-0.42, -12.9, 1], [-0.2, -12.2, 1], [-0.05, -12.45, 1], [0.12, -11.7, 1], [0.38, -11.95, 1], [0.62, -11.6, 1], [0.74, -12.3, 1], [R(-11.2) - 0.03, -11.2], [R(-10.6) - 0.02, -10.6, 1]];
    l.sheet(c, { paint: (x, y) => mix3(trunk(x, Math.max(y, -11)), hex(WOOD.light), smooth(-11.4, -12.8, y) * 0.5), shade: null, step: 0.2, depth: 0.24, fill: 0.3, line: 0 }); ink(l, c.slice(1, -1), 0.045, { open: true, paint: EDGE, taper: false }); for (const [x, y] of [[-0.9, -11.5], [-0.4, -12.2], [0.1, -11.5], [0.66, -11.7]] as const) seam(l, [[x, y], [x + 0.06, y + 0.7], [x - 0.02, y + 1.5]], 0.03, WOOD.deep); } },
  { name: 'roedder2', on: 'krop', at: [0, 0], draw: (l) => { const r = rng(73); for (const [p, w, b] of ROOTS) if (!b) arm(l, r, p, w, 0, 0.36); } },
  ...[0, 1].map((i): PartDef => ({ name: `revne${i}`, on: 'krop', at: [0, 0], free: 1, draw: (l) => { for (const p of CRACKS[i]!) gold(l, p, 0.045); } })),
  ...limbParts(false),
  // The mouth: what is round it grows with it.
  { name: 'gab', on: 'krop', at: MOUTH, draw: (l) => {
    const o = mouth(1); l.sheet(o, { paint: '#4A3048', mat: Mat.ink, shade: null, step: 0.1, depth: 0.1, fill: 0.6, line: 0 });
    // Ring within ring, and no bottom to it.
    for (const [k, c] of [[0.84, '#35213A'], [0.66, '#22142A'], [0.48, '#120A1A'], [0.3, '#050308']] as const) l.sheet(o.map(([x, y], i): Pt => [x * k * (1 + 0.05 * Math.sin(i * 2.3 + k * 9)), y * k * (1 + 0.05 * Math.sin(i * 1.7 + k * 5)) + 0.12 * (1 - k)]), { paint: c, mat: Mat.ink, shade: null, step: 0.12, depth: 0.1, fill: 0.6, line: 0 }); } },
  { name: 'glo', on: 'gab', at: [0, 0], free: 1, draw: (l) => { const o = mouth(0.97); l.sheet(o, { paint: (x, y) => { const d = Math.hypot(x / MW, (y - 0.35) / 1.35); return mix3(mix3(hex(GOLD[0]), hex(GOLD[1]), clamp(d * 1.7, 0, 1)), hex('#A03C1E'), smooth(0.5, 1, d)); }, mat: Mat.ink, shade: null, step: 0.1, fill: 0.25, depth: 0.1, line: 0 }); } },
  { name: 'lunt', on: 'gab', at: [0.25, 0.45], free: 1, draw: (l) => { l.glow(0, 0, 1.5, 1.15, '#B8641E'); l.glow(0, 0.1, 0.9, 0.8, '#A8702C'); } },
  { name: 'skaer', on: 'krop', at: MOUTH, free: 1, draw: (l) => { l.glow(0, 0.1, 4.2, 3.4, '#9C5620'); l.glow(0, -1.5, 9, 8, '#6A3A1C'); } },
  { name: 'lygte', on: 'krop', at: [MOUTH[0] + 0.25, MOUTH[1] + 0.02], free: 0.8, draw: LYGTE.parts[0]!.draw }, { name: 'lys', on: 'lygte', at: [0, 0], free: 1, draw: LYGTE.parts[1]!.draw },
  // Fibres that have not let go yet.
  ...[-1.5, -1.05, 1.15, 1.6].map((x, i): PartDef => ({ name: `traad${i}`, on: 'krop', at: [MOUTH[0] + x, MOUTH[1]], draw: (l) => l.strip([[0, -upper(x) - 0.05], [0.05 * (i - 1.5), 0], [0.02, lower(x) + 0.05]], (t) => 0.022 + 0.1 * Math.abs(t - 0.5) ** 1.6, { paint: '#7E6470', mat: Mat.ink, shade: null, step: 0.15 }) })),
  ...TEETH.map((x, i): PartDef => ({ name: `tand${i}`, on: 'krop', at: [MOUTH[0] + x, MOUTH[1]], draw: splinter(SPL[i]!, 0.16 + 0.05 * (i % 3), -x * 0.06) })), ...LOWER.map((x, i): PartDef => ({ name: `tandn${i}`, on: 'krop', at: [MOUTH[0] + x, MOUTH[1]], draw: splinter(SPLU[i]!, 0.17 + 0.05 * (i % 2), x * 0.06) })),
  { name: 'laebeO', on: 'krop', at: MOUTH, draw: lip(1) }, { name: 'laebeU', on: 'krop', at: MOUTH, draw: lip(-1) },
  ...eye('V'), ...eye('H'),
  { name: 'straaler', on: 'krop', at: [0, 0], free: 1, draw: (l) => { const ray = (x: number, y: number, a: number, len: number, w: number, c: number) => l.beam([[x, y], [x + Math.cos(a) * len * 0.5, y + Math.sin(a) * len * 0.5], [x + Math.cos(a) * len, y + Math.sin(a) * len]], (t) => w * (0.25 + t), (px, py) => { const k = (1 - Math.hypot(px - x, py - y) / len) ** 1.3 * c; return [0.9 * k, 0.55 * k, 0.2 * k]; });
    for (const [a, w] of [[2.75, 1.5], [3.35, 0.9], [0.3, 1.5], [-0.25, 0.8], [1.57, 1.8]] as const) ray(MOUTH[0], MOUTH[1], a, 9, w, 0.75); for (const s of ['V', 'H'] as const) for (const d of [-0.5, 0.15]) ray(EYES[s].at[0], EYES[s].at[1], s === 'V' ? Math.PI - d : d, 8, 0.7, 0.7); } },
] };

/** Only what shines in it: laid over the dark, so that the light comes through before anything else can be seen. */
const SHINES = /^(glo|skaer|straaler|revne|guld|tand|laebe)/;
export const RODLYS: PuppetDef = { colour: true, free: 0, parts: RODTRAE.parts.map((p) => (SHINES.test(p.name) ? p : { ...p, draw: undefined })) };

/** Its teeth and lower lip alone: laid over an arm that is put between them. Those furthest to the right are left out, where her face is. */
const FORAN = /^(tand[1-7]$|tandn|laebeU)/;
export const RODTAND: PuppetDef = { free: 0.16, parts: RODTRAE.parts.map((p) => (FORAN.test(p.name) ? p : { ...p, draw: p.name === 'laebeO' ? lip(1, 1.1) : undefined })) };

export type State = {
  now: number; x: number; y?: number; size: number;
  /** How far the eyes are open, the left and the right one in the picture; where they look (-1..1, down positive); how low the brows are. */
  oeje: [number, number]; blik: [number, number]; vrede?: number;
  /** How far the mouth is open, and how broad it is then (1). */
  mund: number; bred?: number;
  /** Light inside it: 0..1, and how far out through the bark it has come. */
  ild?: number; revner?: number;
  /** 0..1: from bare to red. */
  blade?: number;
  /** Asleep: the brows sink, and there is a little light left in the split of the mouth, 0..1. */
  sov?: number; gloed?: number;
  /** Her lantern lies in its mouth. */
  lygte?: boolean;
};
export function moveTrae(p: Puppet, s: State) {
  const j = (n: string) => p.joint(n), t = s.now, o = clamp(s.mund, 0, 1.2), ild = s.ild ?? 0, rev = s.revner ?? ild, bl = s.blade ?? 0, breath = Math.sin(t * 0.9);
  p.x = s.x; p.y = s.y ?? 0; p.size = s.size; p.plane = 'bag';
  j('krop').sx = 1 + 0.004 * breath; j('krop').sy = 1 + 0.005 * Math.sin(t * 0.9 + 1);
  LIMBS.forEach((g, i) => { j(`gren${i}`).r = (0.008 + 0.003 * (i % 3)) * Math.sin(t * (0.5 + 0.07 * i) + i * 2) - 0.02 * o; g.leaves.forEach((_, k) => grow(`loev${i}_${k}`, 0.2 + 0.18 * k + 0.05 * i)); });
  SPIRE.forEach((_, k) => grow(`top${k}`, 0.25 + 0.16 * k));
  function grow(n: string, at: number) { const k = easeBack(clamp((bl * 1.5 - at * 0.95) / 0.45, 0, 1)), q = j(n); q.sx = q.sy = Math.max(0.001, k); q.a = bl * 1.5 > at * 0.95 ? 1 : 0; q.r = 0.35 * (1 - k) + 0.03 * Math.sin(t * 1.1 + at * 20); }
  for (const e of ['V', 'H'] as const) {
    const k = clamp(s.oeje[e === 'V' ? 0 : 1], 0, 1.15), m = e === 'V' ? 1 : -1, z = EYES[e].s; j('oeje' + e).sx = j('oeje' + e).sy = z; const [bx, by] = s.blik;
    j('laagO' + e).sy = 1 - 0.84 * k; j('laagU' + e).sy = 1 - 0.84 * k; j('laagO' + e).a = j('laagU' + e).a = 1 - smooth(0.7, 0.98, k); for (const n of ['hul', 'iris', 'kulde', 'guld']) j(n + e).a = k > 0.015 ? 1 : 0;
    j('kulde' + e).a = clamp(k, 0, 1) * (1 - ild) * (0.85 + 0.15 * breath); j('iris' + e).a *= 1 - smooth(0.2, 0.6, ild); j('guld' + e).a *= smooth(0.15, 0.7, ild);
    j('iris' + e).x = 0.34 * bx + 0.012 * Math.sin(t * 2.3); j('iris' + e).y = 0.2 * by - 0.04; j('iris' + e).r = 0.1 * bx;
    j('bryn' + e).y = -0.14 * k + 0.16 * (s.vrede ?? 0) + 0.07 * (s.sov ?? 0); j('bryn' + e).r = m * (0.1 * (s.vrede ?? 0) - 0.04 * k);
  }
  const wide = (1 - 0.1 * (1 - Math.min(1, o))) * (s.bred ?? 1); for (const n of ['gab', 'laebeO', 'laebeU']) { j(n).a = o > 0.02 ? 1 : 0; j(n).sy = Math.max(0.01, o); j(n).sx = wide; }
  TEETH.forEach((x, i) => { const q = j(`tand${i}`); q.a = o > 0.06 ? 1 : 0; q.y = -upper(x) * o; q.x = x * (wide - 1); q.sx = 0.4 + 0.6 * (s.bred ?? 1); q.sy = clamp(o * 1.5, 0.05, 1); });
  LOWER.forEach((x, i) => { const q = j(`tandn${i}`); q.a = o > 0.06 ? 1 : 0; q.y = lower(x) * o; q.x = x * (wide - 1); q.sx = 0.4 + 0.6 * (s.bred ?? 1); q.sy = -clamp(o * 1.5, 0.05, 1); });
  for (let i = 0; i < 4; i++) { const q = j(`traad${i}`); q.sy = Math.max(0.01, o); q.a = o > 0.05 && (s.bred ?? 1) > 0.97 ? 1 - smooth(0.5 + 0.1 * i, 0.62 + 0.1 * i, o) : 0; }
  j('glo').a = smooth(0, 0.6, ild); j('skaer').a = ild * (0.85 + 0.15 * Math.sin(t * 5)); j('straaler').a = smooth(0.5, 1, ild) * (0.8 + 0.2 * Math.sin(t * 3.1));
  j('revne0').a = smooth(0.05, 0.45, rev); j('revne1').a = smooth(0.4, 0.9, rev);
  j('gloed').a = (s.gloed ?? 0) * (0.8 + 0.2 * Math.sin(t * 1.3)) * (1 - smooth(0.02, 0.12, o)); j('lunt').a = s.lygte ? 1 : 0; j('lunt').sy = 1 / Math.max(0.3, o);
  j('lygte').a = s.lygte ? 1 : 0; j('lygte').y = lower(0) * o - 1.3; j('lygte').r = 0.24; j('lygte').sx = j('lygte').sy = 1.2;
}
/** A point on the tree, in the landscape. */
export const paa = (s: State, x: number, y: number) => ({ x: s.x + s.size * x, y: (s.y ?? 0) + s.size * y });
export const MUND = MOUTH, OEJE = { V: EYES.V.at, H: EYES.H.at };

/** A finger that comes up out of the ground, with the earth it has pushed aside: lean, with two knuckles, and dark as a claw at the end. Same joints as in rod.ts. */
const FN = 9;
/** Turn its joints: f as for a finger of fourteen, t 0..1 along it. */
export const klo = (p: Puppet, f: (t: number) => number) => curl(p, 'r', FN, (t) => f(t) * (t ? 13 / (FN - 1) : 1));
const F_HOT = hex('#F0C79A'), F_LIT = hex('#C9A08A'), F_MID = hex('#77596A'), F_DARK = hex('#33273F'), F_TIP = hex('#1B1426');
/** lys: how much paler it is, 0..1: what stands nearest the lantern. */
export const kloDef = (len: number, w: number, lys = 0): PuppetDef => ({ free: 0.22 + 0.25 * lys, parts: [...chain('r', { n: FN, len, line: 0.04, w: (t) => w * (1 - 0.9 * t ** 1.35) * (1 + 0.05 * Math.sin(t * 23)) + w * 0.3 * (Math.exp(-(((t - 0.36) / 0.05) ** 2)) + 0.75 * Math.exp(-(((t - 0.66) / 0.045) ** 2))),
  paint: (t, v) => mix3(v < -0.1 ? mix3(mix3(F_MID, F_LIT, 0.55 * lys), mix3(F_LIT, F_HOT, lys), clamp(-v * 1.3, 0, 1)) : mix3(mix3(F_MID, F_LIT, 0.55 * lys), F_DARK, clamp(v * 1.2, 0, 1)), F_TIP, smooth(0.72, 0.95, t)),
  more: (l, i, d, t0) => { if (t0 > 0.75) return; const a = w * (1 - 0.9 * t0 ** 1.35); ink(l, [[0, a * (0.1 + 0.2 * Math.sin(i * 1.3))], [d * 0.5, a * (0.05 + 0.25 * Math.sin(i * 2.1))], [d, a * (0.1 + 0.2 * Math.sin((i + 1) * 1.3))]], 0.014, { open: true, paint: '#2C2138', step: 0.25 }); if (i === 3 || i === 5) for (const k of [0.25, 0.6]) ink(l, [[d * k - 0.02, -a * 0.95], [d * k + 0.03, -a * 0.3], [d * k, a * 0.35]], 0.014, { open: true, paint: '#2C2138' }); } }),
  { name: 'muld', at: [0, 0], draw: (l) => {
    const c: Pt[] = [[-w * 3.4, 0.14, 1], [-w * 2.2, 0.0], [-w * 1.5, -0.09, 1], [-w * 1.0, -0.04], [-w * 0.3, -0.02], [w * 0.5, -0.03], [w * 1.2, -0.12, 1], [w * 2.3, 0.0], [w * 3.6, 0.14, 1], [w, 0.22], [-w, 0.23]];
    l.sheet(c, { paint: (_x, y) => mix3(hex('#8A8DA2'), hex('#4E5070'), clamp(0.3 + y * 3, 0, 1)), shade: null, step: 0.06, depth: 0.24, fill: 0.14, line: 0.5 }); ink(l, c.slice(0, 9), 0.02, { open: true, paint: EDGE }); for (const d of [-1, 1]) ink(l, [[d * w * 1.6, -0.02], [d * w * 1.9, 0.07], [d * w * 2.9, 0.1]], 0.014, { open: true, paint: EDGE });
  } }] });
/** The red leaf that falls at the end. */
export const BLAD: PuppetDef = { free: 0.6, parts: [{ name: 'blad', at: [0, 0], draw: (l) => { const c: Pt[] = [[0, -0.5, 1], [0.2, -0.2], [0.24, 0.1], [0, 0.5, 1], [-0.22, 0.12], [-0.2, -0.2]]; l.sheet(c, { paint: (x, y) => mix3(hex('#FF6A35'), hex('#B3261F'), clamp(0.5 + x * 1.5 + y * 0.4, 0, 1)), step: 0.05, depth: 0.24, line: 0.4, shade: null }); ink(l, c, 0.025, { step: 0.05 }); ink(l, [[0, -0.65], [0.01, 0], [0, 0.45]], 0.014, { open: true }); } }] };
