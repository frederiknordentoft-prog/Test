// The king, twice. KONGE: the shadow, black as coal, that climbs the wall, breaks over the ceiling and flickers like a flame.
// LILLE: the one who throws it, smaller than Nat, moss green, under a crown of paper that is far too big and has two holes to look out of.
import { clamp, lerp, smooth } from '../core/math';
import { hex } from '../core/palette';
import { Mat, mix3, type LayerBuilder } from '../paper/builder';
import type { Pt } from '../paper/geom';
import { chain, curl, cut, ink, type PartDef, type Puppet, type PuppetDef } from '../stage/puppet';

const COAL = '#0A0C17', RIM = '#454C63', HOLE = '#E6F0F4';
const N = 12, LEN = 9, D = LEN / N, A = 7, ARM = 5.6, F = 4;
const flat = (l: LayerBuilder, p: readonly Pt[], paint = COAL, step = 0.14) => l.sheet(p, { paint, mat: Mat.ink, shade: null, step, depth: 0.24, line: 0 });
/** His cloak, his shoulders, his neck. */
const body = (t: number) => lerp(2.7, 1.55, smooth(0, 0.42, t)) + 0.85 * Math.exp(-(((t - 0.62) / 0.13) ** 2)) - 1.0 * smooth(0.66, 0.86, t);
/** Five fingers, much too long, on a palm; the wrist is at 0,0 and the hand runs to the right. */
function hand(n: string, on?: string, at: [number, number] = [0, 0], s = 1): PartDef[] {
  const roots = [[0.15, -0.5, 1.5], [0.78, -0.4, 2.5], [0.92, -0.12, 2.8], [0.86, 0.17, 2.6], [0.68, 0.42, 2.1]] as const, palm: Pt[] = [[-0.3, -0.24], [0.1, -0.56], [0.7, -0.56], [1.02, -0.2], [0.98, 0.22], [0.72, 0.56], [0.2, 0.44], [-0.3, 0.24]].map(([x, y]): Pt => [x! * s, y! * s]);
  return [{ name: n, on, at, draw: (l) => flat(l, palm.map(([x, y]): Pt => [x * 1.07, y * 1.1]), RIM) },
    ...roots.flatMap(([x, y, len], i) => chain(`${n}f${i}`, { n: F, len: len * s, on: n, at: [x * s, y * s], w: (t) => s * (0.19 * (1 - t) ** 0.6 + 0.025 + 0.045 * Math.exp(-(((t - 0.36) / 0.08) ** 2))), paint: COAL, edge: RIM, line: 0.05 * s })),
    { name: `${n}p`, on: n, at: [0, 0], draw: (l) => flat(l, palm) }];
}
const up = (p: readonly (readonly [number, number, 1?])[]): Pt[] => p.map(([u, v, k]): Pt => (k ? [v, u, 1] : [v, u]));
const HEAD = up([[-0.5, -0.25], [-1.05, 0.15], [-1.28, 0.75], [-1.12, 1.35], [-0.6, 1.72], [0, 1.8], [0.6, 1.72], [1.12, 1.35], [1.28, 0.75], [1.05, 0.15], [0.5, -0.25]]);
const ear = (d: 1 | -1, k: number) => up([[d * 1.0, 1.15], [d * (1.7 + k), 1.42 + k], [d * (2.75 + k), 1.05, 1], [d * 1.95, 0.55 - k], [d * 1.0, 0.42 - k]]);
/** Each point of the crown: where it stands on the band, how high, which way it leans. */
const POINTS = [[-1.05, 1.35, -0.34], [-0.55, 1.75, -0.13], [0.02, 2.3, 0.02], [0.6, 1.7, 0.15], [1.08, 1.25, 0.36]] as const;
/** eyes: only what shines through him, to lie over the dark. */
export function kongeDef(eyes = false): PuppetDef {
  const parts: PartDef[] = [
    ...chain('k', { n: N, len: LEN, w: body, paint: COAL, edge: RIM, line: 0.07 }),
    { name: 'hoved', on: `k${N}`, at: [D, 0] },
    { name: 'oere0', on: 'hoved', at: [0, 0], draw: (l) => { flat(l, ear(-1, 0.06), RIM); flat(l, ear(-1, 0)); } }, { name: 'oere1', on: 'hoved', at: [0, 0], draw: (l) => { flat(l, ear(1, 0.06), RIM); flat(l, ear(1, 0)); } },
    ...POINTS.map(([u, h, a], i): PartDef => ({ name: `tak${i}`, on: 'hoved', at: [1.45, u], draw: (l) => { const tip = (k: number): Pt[] => up([[-0.33 - k, -0.2], [-0.2 - k, 0.35 * h], [a * h, h + k * 2, 1], [0.24 + k, 0.35 * h], [0.34 + k, -0.2]]); flat(l, tip(0.05), RIM); flat(l, tip(0)); } })),
    { name: 'kranie', on: 'hoved', at: [0, 0], draw: (l) => { flat(l, HEAD.map(([x, y]): Pt => [(x - 0.8) * 1.05 + 0.8, y * 1.05]), RIM); flat(l, HEAD); flat(l, up([[-1.42, 1.1], [-1.46, 1.75], [0, 1.95], [1.46, 1.75], [1.42, 1.1], [0, 1.25]])); } },
    ...([-1, 1] as const).map((d): PartDef => ({ name: `oeje${d < 0 ? 0 : 1}`, on: 'hoved', at: [0.92, d * 0.52], free: 0.97, draw: (l) => {
      // Two ragged holes that somebody cut with a blunt pair of scissors.
      const c = up([[-0.33, -0.05, 1], [-0.16, 0.13], [0.1, 0.17, 1], [0.34, 0.03, 1], [0.2, -0.11], [-0.06, -0.17, 1]]).map(([x, y, k]): Pt => (k ? [x, y * d, 1] : [x, y * d])); flat(l, c.map(([x, y, k]): Pt => (k ? [x * 1.35, y * 1.2, 1] : [x * 1.35, y * 1.2])), '#6F8797', 0.05); flat(l, c, HOLE, 0.05); } })),
    { name: 'mund', on: 'hoved', at: [0.28, 0], free: 0.9, draw: (l) => flat(l, up([[-0.78, 0.1, 1], [-0.5, 0.06, 1], [-0.3, 0.22, 1], [-0.08, 0.1, 1], [0.16, 0.24, 1], [0.4, 0.08, 1], [0.8, 0.14, 1], [0.5, -0.2, 1], [0.24, -0.12, 1], [0.02, -0.28, 1], [-0.22, -0.14, 1], [-0.46, -0.24, 1]]), '#B9CCD6', 0.06) },
    ...(['v', 'h'] as const).flatMap((n) => { const d = n === 'v' ? -1 : 1; return [...chain(n, { n: A, len: ARM, on: 'k8', at: [0.1, d * 1.25], w: (t) => 0.62 - 0.34 * smooth(0, 0.8, t), paint: COAL, edge: RIM, line: 0.06 }), ...hand(`${n}haand`, `${n}${A}`, [ARM / A, 0], 1)]; }),
  ];
  return { free: 0.1, colour: true, parts: eyes ? parts.map((p) => (/^(oeje|mund)/.test(p.name) ? p : { ...p, draw: undefined })) : parts };
}
export const KONGE = kongeDef(), KONGE_LYS = kongeDef(true);
export type Kongeform = {
  /** 0: all below the floor, 1: as tall as he gets. */ op: number;
  /** Where along him he meets the ceiling, tern from his foot, and how far he leans out over it, radians (towards the left). */ loft: number; bukket: number;
  /** Arms: shoulder (0 straight out, positive: up), elbow, and how open the hand is. */ v: [number, number, number]; h: [number, number, number];
  krone: number; gab: number; /** 0 wide eyes .. 1 narrow. */ vred: number; /** How much of a flame he is. */ flak: number;
};
export const kongeform = (o: Partial<Kongeform> = {}): Kongeform => ({ op: 1, loft: 6.2, bukket: 1.5, v: [-0.9, 0.5, 0.3], h: [-0.9, 0.5, 0.3], krone: 1, gab: 0, vred: 0.5, flak: 0.1, ...o });
export const mellem = (a: Kongeform, b: Kongeform, t: number): Kongeform => { const f = (x: number, y: number) => lerp(x, y, t), three = (x: number[], y: number[]) => x.map((q, i) => f(q, y[i]!)) as [number, number, number]; return { op: f(a.op, b.op), loft: f(a.loft, b.loft), bukket: f(a.bukket, b.bukket), v: three(a.v, b.v), h: three(a.h, b.h), krone: f(a.krone, b.krone), gab: f(a.gab, b.gab), vred: f(a.vred, b.vred), flak: f(a.flak, b.flak) }; };
/** Fingers: aaben 0 a claw .. 1 spread wide. */
export function fingre(p: Puppet, n: string, aaben: number, now: number, d = 1) {
  for (let i = 0; i < 5; i++) { const fan = (i - 2) * lerp(0.1, 0.27, aaben) - (i === 0 ? 0.55 : 0), claw = lerp(0.42, 0.07, aaben) * (i === 0 ? 0.7 : 1); curl(p, `${n}f${i}`, F, (t) => d * ((t === 0 ? fan : 0) + claw + 0.06 * Math.sin(now * 1.7 + i * 1.1 + t * 2))); }
}
/** x, y is his foot, on the floor by the wall. It sinks when he does. */
export function moveKonge(p: Puppet, s: Kongeform & { now: number }) {
  const { now: w, flak: f } = s, j = (n: string) => p.joint(n), low = (1 - s.op) * (LEN + 4.5) / p.size * p.size; p.y += low * p.size;
  // What has passed the edge of the ceiling lies on it: the fold stays where it is while he goes on growing.
  const at = (s.loft / p.size + low) / D, lean = (i: number) => smooth(0, 1, clamp((i - at + 1.1) / 2.2, 0, 1));
  curl(p, 'k', N, (_t, i) => (i === 1 ? -Math.PI / 2 : 0) - s.bukket * (lean(i) - lean(i - 1)) * (i === 1 ? 0 : 1) + (i === 1 ? 0.3 : 1) * ((0.018 + 0.07 * f) * Math.sin(w * (1.3 + 7 * f) - i * 0.9) + 0.06 * f * Math.sin(w * 17 - i * 1.7)));
  for (let i = 1; i <= N; i++) for (const u of ['', '_']) j(`k${i}${u}`).sy = i === 1 ? 1 + 0.05 * f * Math.sin(w * 13) : 1 + f * 0.035 * Math.sin(w * 11 - i * 1.3);
  j('hoved').r = 0.07 * Math.sin(w * 0.8) - 0.12 * f * Math.sin(w * 9); j('hoved').sx = 1 + 0.16 * f * Math.sin(w * 12.5); j('oere0').r = 0.06 * Math.sin(w * 1.1) + 0.2 * f * Math.sin(w * 14); j('oere1').r = -0.06 * Math.sin(w * 1.1) - 0.2 * f * Math.sin(w * 15 + 1);
  for (let i = 0; i < 5; i++) { const o = clamp(s.krone * 1.9 - Math.abs(i - 2) * 0.42, 0, 1), q = j(`tak${i}`); q.sx = Math.max(0.02, o * (1 + 0.1 * Math.sin(o * Math.PI)) * (1 + (0.02 + 0.42 * f) * Math.sin(w * (3 + 9 * f) + i * 1.9))); q.r = (1 - o) * (i - 2) * 0.5 + 0.16 * f * Math.sin(w * 10 + i * 2.3); }
  const blink = (w % 6.1) > 5.95 ? 0.08 : 1; for (const [i, d] of [[0, -1], [1, 1]] as const) { const q = j(`oeje${i}`); q.sx = lerp(1.5, 0.62, s.vred) * blink * (1 + 0.1 * f * Math.sin(w * 15)); q.r = d * 0.34 * s.vred; }
  const m = j('mund'); m.a = smooth(0, 0.08, s.gab); m.sx = 0.15 + 2.1 * s.gab * (1 + 0.14 * Math.sin(w * 19)); m.sy = 0.7 + 0.3 * s.gab;
  for (const [n, a, d] of [['v', s.v, 1], ['h', s.h, -1]] as const) {
    curl(p, n, A, (_t, i) => d * ((i === 1 ? -Math.PI / 2 + a[0] + 0.05 * Math.sin(w * 0.9 + d) : 0) + a[1] * (i === 3 ? 0.35 : i === 4 ? 0.45 : i === 5 ? 0.2 : 0) + 0.13 * f * Math.sin(w * 10 - i)));
    j(`${n}haand`).r = d * (a[1] * 0.25 + 0.08 * Math.sin(w * 1.2)); fingre(p, `${n}haand`, a[2], w, d);
  }
}
/** One hand by itself on a long arm that runs to the right from 0,0: what hangs in from above. */
export const HAAND: PuppetDef = { free: 0.1, colour: true, parts: [...chain('a', { n: 5, len: 5, w: (t) => 0.72 - 0.34 * t, paint: COAL, edge: RIM, line: 0.07 }), ...hand('haand', 'a5', [1, 0], 1.25)] };
export function moveHaand(p: Puppet, s: { now: number; aaben: number; bue?: number }) { curl(p, 'a', 5, (t) => (t ? (s.bue ?? 0) / 4 : 0) + 0.03 * Math.sin(s.now * 1.1 - t * 2)); p.joint('haand').r = 0.1 * Math.sin(s.now * 0.9); fingre(p, 'haand', s.aaben, s.now); }
/** The same hand as a thin shadow in one piece, to fall on things: the palm at 0,0, the fingers run to the right. */
export const SKYGGE: PuppetDef = { free: 1, colour: true, parts: [{ name: 's', at: [0, 0], draw: (l) => l.sheet([[-7, -0.9, 1], [-3, -0.75], [-0.9, -0.62], [-0.3, -1.1], [0.5, -1.75], [1.5, -2.35, 1], [1.05, -1.5], [0.72, -0.95], [1.6, -1.15], [2.9, -1.5], [4.1, -1.55, 1], [2.9, -1.05], [1.75, -0.6], [3.0, -0.5], [4.9, -0.45, 1], [3.1, -0.05], [1.8, 0.0], [3.0, 0.3], [4.5, 0.62, 1], [2.8, 0.72], [1.6, 0.52], [2.5, 1.05], [3.4, 1.65, 1], [2.1, 1.35], [0.9, 1.0], [-0.3, 0.85], [-3, 0.75], [-7, 0.9, 1]], { paint: '#05060E', mat: Mat.ink, shade: null, step: 0.14, depth: 0.24, line: 0 }) }] };

// --- The little one.
type Skin = { light: string; dark: string; belly: string; leaf: string };
const MOSS: Skin = { light: '#9DBB55', dark: '#3F6E3B', belly: '#CAD68A', leaf: '#6C9A45' }, ASH: Skin = { light: '#BDBEC1', dark: '#72747D', belly: '#CFCFD1', leaf: '#8F9199' };
const W = 0.032, two = (name: string, on: string | undefined, at: [number, number], draw: (l: LayerBuilder, c: Skin) => void): PartDef[] => [{ name, on, at, draw: (l) => draw(l, ASH) }, { name: `${name}_g`, on: name, at: [0, 0], draw: (l) => draw(l, MOSS) }];
const wash2 = (a: string, b: string, k: (x: number, y: number) => number) => (x: number, y: number) => mix3(hex(a), hex(b), clamp(k(x, y), 0, 1));
/** Moss: short tufts that stand up. */
const tufts = (l: LayerBuilder, c: Skin, list: readonly (readonly [number, number, number])[]) => { for (const [x, y, a] of list) for (const d of [-0.35, 0, 0.35]) ink(l, [[x, y], [x + Math.sin(a + d) * 0.05, y - Math.cos(a + d) * 0.05], [x + Math.sin(a + d * 1.3) * 0.1, y - Math.cos(a + d * 1.3) * 0.1]], 0.014, { open: true, paint: d ? c.leaf : c.dark }); };
const limbOf = (len: number, w: number, hand = false) => (l: LayerBuilder, c: Skin) => {
  ink(l, [[0, 0], [0.01, len * 0.5], [0, len]], w + 0.022, { open: true, taper: false }); ink(l, [[0, 0], [0.01, len * 0.5], [0, len]], w, { open: true, taper: false, paint: c.leaf });
  if (hand) for (const a of [-0.75, -0.25, 0.25, 0.8]) { const q: Pt[] = [[0, len], [Math.sin(a) * 0.08, len + Math.cos(a) * 0.08], [Math.sin(a * 1.2) * 0.17, len + Math.cos(a * 1.2) * 0.16]]; ink(l, q, 0.036, { open: true }); ink(l, q, 0.02, { open: true, paint: c.light }); }
};
const foot = (l: LayerBuilder, c: Skin) => cut(l, [[-0.1, -0.16], [0.08, -0.16], [0.13, -0.05], [0.26, -0.03], [0.27, 0.05], [-0.11, 0.05]], { paint: c.leaf, step: 0.04, fill: 0.1 }, W * 0.8);
const PAPER = '#F4E7BE', CREASE = '#B79E66';
const eyeAt = [-0.17, 0.2] as const;
export const LILLE: PuppetDef = { free: 0.4, shadow: 0.42, parts: [
  { name: 'krop', at: [0, -0.16] },
  ...two('fodB', undefined, [0.13, -0.05], foot), ...two('armB', 'krop', [0.2, -0.42], limbOf(0.24, 0.04)), ...two('underB', 'armB', [0, 0.23], limbOf(0.2, 0.034, true)),
  ...two('bug', 'krop', [0, 0], (l, c) => { cut(l, [[-0.18, -0.52], [0.16, -0.52], [0.28, -0.3], [0.33, -0.06], [0.2, 0.1], [-0.2, 0.1], [-0.33, -0.06], [-0.28, -0.3]], { paint: wash2(c.light, c.dark, (x, y) => 0.35 + y * 0.9 - x * 0.9), fill: 0.1 }, W); l.sheet([[0.02, -0.4], [0.2, -0.28], [0.25, -0.06], [0.1, 0.03], [-0.02, -0.1]], { paint: c.belly, shade: null, step: 0.05, depth: 0.1, line: 0 }); tufts(l, c, [[-0.24, -0.2, -1], [-0.2, 0.0, -0.9], [-0.1, -0.28, -0.3]]); }),
  // A rag for a cloak. It is the only thing about him that is royal, apart from the crown.
  { name: 'kappe', on: 'krop', at: [-0.04, -0.46], draw: (l) => { cut(l, [[0.14, -0.08], [-0.16, -0.1], [-0.34, 0.14], [-0.5, 0.58, 1], [-0.37, 0.52], [-0.3, 0.63, 1], [-0.2, 0.54], [-0.1, 0.63, 1], [-0.02, 0.5], [0.04, 0.2]], { paint: wash2('#8C8698', '#3F3B52', (x, y) => y * 1.5 - x * 0.5), fill: 0.1, step: 0.05 }, W); for (const p of [[[-0.1, 0], [-0.2, 0.25], [-0.3, 0.5]], [[0, 0.02], [-0.05, 0.25], [-0.1, 0.5]]] as Pt[][]) ink(l, p, 0.012, { open: true }); } },
  ...two('oere0', 'hoved', [-0.34, -0.26], (l, c) => { const e: Pt[] = [[0.08, -0.14], [-0.2, -0.2], [-0.62, 0.06, 1], [-0.28, 0.16], [0.06, 0.14]]; cut(l, e, { paint: wash2(c.light, c.dark, (x) => -x * 1.3), fill: 0.1, step: 0.05 }, W); ink(l, [[0, 0.0], [-0.25, 0.0], [-0.5, 0.05]], 0.02, { open: true, paint: c.dark }); }),
  ...two('fodF', undefined, [-0.12, 0], foot),
  ...two('hoved', 'krop', [0.03, -0.46], (l, c) => {
    cut(l, [[-0.42, -0.2], [-0.4, -0.46], [-0.2, -0.64], [0.1, -0.66], [0.36, -0.52], [0.45, -0.24], [0.36, -0.02], [0.12, 0.1], [-0.16, 0.09], [-0.36, -0.03]], { paint: wash2(c.light, c.dark, (x, y) => 0.45 + y * 0.7 - x * 0.55), fill: 0.1 }, W);
    tufts(l, c, [[-0.3, -0.1, -1.2], [-0.33, -0.3, -1.1], [-0.16, 0.02, -2.2]]);
  }),
  // His face; it goes when he turns his back.
  { name: 'fjaes', on: 'hoved', at: [0.05, -0.24], draw: (l) => { for (const x of eyeAt) { const e: Pt[] = [[x - 0.125, 0], [x - 0.02, -0.135], [x + 0.115, -0.02], [x + 0.01, 0.13]]; l.sheet(e, { paint: '#FBF6DD', mat: Mat.ink, shade: null, step: 0.03, depth: 0.1 }); ink(l, e, 0.018, { step: 0.03 }); } ink(l, [[0.02, 0.1], [0.07, 0.125], [0.1, 0.09]], 0.014, { open: true }); } },
  { name: 'blik', on: 'fjaes', at: [0, 0], draw: (l) => { for (const x of eyeAt) { ink(l, [[x, -0.05], [x + 0.005, 0.01], [x, 0.06]], 0.062, { open: true, step: 0.02, taper: false }); l.sheet([[x + 0.0, -0.035], [x + 0.025, -0.06], [x + 0.05, -0.035], [x + 0.025, -0.01]], { paint: '#FFFFFF', mat: Mat.ink, shade: null, step: 0.02, depth: 0 }); } } },
  { name: 'bryn', on: 'fjaes', at: [0, -0.17], draw: (l) => { ink(l, [[-0.3, 0.05], [-0.2, -0.01], [-0.09, -0.05]], 0.02, { open: true }); ink(l, [[0.11, -0.05], [0.2, -0.02], [0.3, 0.04]], 0.02, { open: true }); } },
  { name: 'mund', on: 'fjaes', at: [0.04, 0.21], draw: (l) => ink(l, [[-0.11, 0.02], [-0.06, -0.01], [0, 0.015], [0.05, -0.012], [0.1, 0.015]], 0.016, { open: true }) },
  { name: 'krone', on: 'hoved', at: [0.02, -0.44], draw: (l) => {
    cut(l, [[-0.5, 0.18, 1], [-0.56, -0.3, 1], [-0.62, -0.66, 1], [-0.38, -0.4, 1], [-0.27, -0.84, 1], [-0.09, -0.46, 1], [0.05, -0.98, 1], [0.17, -0.45, 1], [0.38, -0.78, 1], [0.42, -0.36, 1], [0.66, -0.58, 1], [0.58, -0.2, 1], [0.52, 0.2, 1], [0.2, 0.27], [-0.2, 0.26]], { paint: wash2(PAPER, '#C9AE6C', (x, y) => 0.25 + y * 0.9 - x * 0.35), fill: 0.12, step: 0.05 }, W);
    for (const p of [[[-0.55, -0.24], [0, -0.17], [0.57, -0.16]], [[-0.3, -0.72], [-0.24, -0.3], [-0.26, 0.2]], [[0.05, -0.9], [0.1, -0.4], [0.06, 0.2]], [[0.4, -0.7], [0.34, -0.3], [0.38, 0.2]]] as Pt[][]) ink(l, p, 0.011, { open: true, paint: CREASE });
    // Mended with a strip of something.
    cut(l, [[0.15, 0.05, 1], [0.37, -0.03, 1], [0.4, 0.06, 1], [0.18, 0.14, 1]], { paint: '#D9DCE2', step: 0.05, shade: null }, 0.01);
  } },
  { name: 'huller', on: 'krone', at: [0.02, 0.02], draw: (l) => { for (const x of [-0.19, 0.17]) { const e: Pt[] = [[x - 0.1, 0.01, 1], [x - 0.03, -0.07], [x + 0.09, -0.05, 1], [x + 0.11, 0.03], [x - 0.02, 0.08, 1]]; l.sheet(e, { paint: '#141724', mat: Mat.ink, shade: null, step: 0.03, depth: 0.1 }); ink(l, e, 0.014, { step: 0.03, paint: '#7A6534' }); l.sheet([[x - 0.02, 0], [x + 0.02, -0.03], [x + 0.06, 0], [x + 0.02, 0.03]], { paint: '#FBF6DD', mat: Mat.ink, shade: null, step: 0.02, depth: 0 }); } } },
  ...two('oere1', 'hoved', [0.3, -0.24], (l, c) => { const e: Pt[] = [[-0.06, -0.13], [0.24, -0.2], [0.66, 0.02, 1], [0.34, 0.16], [-0.02, 0.14]]; cut(l, e, { paint: wash2(c.light, c.dark, (x) => 0.1 + x * 0.9), fill: 0.1, step: 0.05 }, W); ink(l, [[0.04, 0.0], [0.28, 0.0], [0.54, 0.02]], 0.02, { open: true, paint: c.dark }); }),
  ...two('armF', 'krop', [-0.18, -0.42], limbOf(0.25, 0.044)), ...two('underF', 'armF', [0, 0.24], limbOf(0.2, 0.038, true)),
] };
const LIV = ['fodB', 'fodF', 'bug', 'armB', 'armF', 'underB', 'underF', 'hoved', 'oere0', 'oere1'], HVOR: Record<string, number> = { fodB: 0, fodF: 0, bug: 0.2, armB: 0.35, armF: 0.35, underB: 0.3, underF: 0.3, hoved: 0.55, oere0: 0.7, oere1: 0.7 };
/**
 * pose: 'krum' huddled with his arms around his knees, 'haender' looks at his own hands, 'staa', 'riv' tears lids off (fase), 'bange' shields himself.
 * vendt 0: his back to us .. 1: his face. groen 0..1 from toes to ears. krone 0: pushed back on his head .. 1: down over his eyes.
 */
export function moveLille(p: Puppet, s: { pose: 'krum' | 'haender' | 'staa' | 'riv' | 'bange'; now: number; vendt?: number; groen?: number; krone?: number; ryst?: number; fase?: number }) {
  const j = (n: string) => p.joint(n), w = s.now, v = s.vendt ?? 1, g = s.groen ?? 0, k = s.krone ?? 0, shake = (s.ryst ?? 0) * 0.022 * Math.sin(w * 31), krum = s.pose === 'krum' ? 1 : 0;
  for (const n of LIV) j(`${n}_g`).a = smooth(HVOR[n]!, HVOR[n]! + 0.3, g);
  j('krop').x = shake; j('krop').y = 0.1 * krum + 0.01 * Math.sin(w * 2.4); j('krop').r = 0.16 * krum; j('hoved').r = (krum ? 0.1 : 0) + (s.pose === 'haender' ? 0.16 : 0) + 0.03 * Math.sin(w * 1.1) + shake * 1.5; j('hoved').y = 0.07 * krum;
  j('fjaes').a = v > 0.5 ? 1 : 0; j('huller').a = v > 0.5 ? 1 : 0; j('fjaes').x = -0.1 * (1 - v) * 2; j('hoved').sx = Math.max(0.25, Math.abs(Math.cos(Math.PI * v)) ** 0.6);
  j('krone').y = lerp(-0.1, 0.26, k); j('krone').r = lerp(-0.14, 0.03, k) + 0.02 * Math.sin(w * 1.7) + shake * 2; j('huller').a *= smooth(0.45, 0.7, k);
  for (const [n, d] of [['oere0', 1], ['oere1', -1]] as const) j(n).r = d * (-0.16 * krum + 0.06 * Math.sin(w * 1.9) + ((w % 3.7) > 3.5 ? 0.18 * Math.sin(w * 40) : 0)) - d * 0.12 * (1 - krum);
  const blink = (w % 3.3) > 3.18 ? 0.1 : 1; j('blik').sy = blink; j('blik').y = s.pose === 'haender' ? 0.035 : 0; j('blik').x = s.pose === 'riv' ? -0.03 : 0.012;
  const q = s.fase ?? 0, P: Record<typeof s.pose, [number, number, number, number]> = { krum: [-0.7, -1.2, -0.5, -1.3], haender: [-0.75, -1.35, -0.95, -1.1], staa: [0.25, -0.2, -0.25, -0.3], riv: [-2.3 + 0.7 * Math.sin(q), -0.5 - 0.5 * Math.sin(q), -2.3 + 0.7 * Math.sin(q + 2), -0.5 - 0.5 * Math.sin(q + 2)], bange: [-1.9, -1.2, -2.1, -1.0] };
  const a = P[s.pose]; j('armF').r = a[0]; j('underF').r = a[1]; j('armB').r = a[2]; j('underB').r = a[3];
}
