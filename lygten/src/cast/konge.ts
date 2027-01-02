// The king, twice. KONGE: the shadow, black as coal, that climbs the wall, breaks over the ceiling and flickers like a flame.
// LILLE: the one who throws it, smaller than Nat, moss green, under a crown of paper that is far too big and has two holes to look out of.
import { clamp, lerp, smooth } from '../core/math';
import { hex } from '../core/palette';
import { Mat, mix3, type LayerBuilder } from '../paper/builder';
import type { Line, Pt } from '../paper/geom';
import { chain, curl, cut, ink, type PartDef, type Puppet, type PuppetDef } from '../stage/puppet';

const COAL = '#0A0C17', RIM = '#454C63', FOLD = '#232A3E', HOLE = '#E6F0F4';
const N = 15, LEN = 9, D = LEN / N, A = 7, ARM = 5.6, F = 4;
const flat = (l: LayerBuilder, p: readonly Pt[], paint = COAL, step = 0.2) => l.sheet(p, { paint, mat: Mat.ink, shade: null, step, depth: 0.1, line: 0 });
const raw = (l: LayerBuilder, p: Line, paint = COAL) => l.sheet(p, { paint, mat: Mat.ink, shade: null, raw: true, depth: 0.1, line: 0 });
/** A shadow has no grain and no joints: every piece of a chain in the one black, laid twice because ink is a little thin. */
const sort = (p: PartDef[]): PartDef[] => p.map((q) => ({ ...q, draw: q.draw && ((l) => q.draw!({ sheet: (c: Pt[], k: Parameters<LayerBuilder['sheet']>[1]) => { for (let i = k.paint === COAL ? 2 : 1; i; i--) l.sheet(c, { ...k, mat: Mat.ink, step: (k.step ?? 0.1) * (i > 1 ? 6 : 2.4), depth: 0.1, fill: 0 }); } } as unknown as LayerBuilder)) }));
/** Half his width, from the hem of the cloak on the floor to where the neck meets the head: one long line, drawn by hand. */
const SNIT = [[-0.7, 3.3], [0, 2.75], [0.5, 2.3], [1.3, 1.84], [2.4, 1.5], [3.3, 1.4], [4.0, 1.55], [4.6, 1.8], [5.05, 1.78], [5.4, 1.5], [5.75, 1.06], [6.2, 0.68], [6.9, 0.46], [7.8, 0.39], [8.6, 0.42], [9.6, 0.5]] as const;
const body = (u: number) => { let i = 0; while (i < SNIT.length - 2 && SNIT[i + 1]![0] < u) i++; const a = SNIT[Math.max(0, i - 1)]!, b = SNIT[i]!, c = SNIT[i + 1]!, d = SNIT[Math.min(SNIT.length - 1, i + 2)]!, t = clamp((u - b[0]) / (c[0] - b[0]), 0, 1), h = c[0] - b[0], m0 = ((c[1] - a[1]) / Math.max(0.1, c[0] - a[0])) * h, m1 = ((d[1] - b[1]) / Math.max(0.1, d[0] - b[0])) * h; return (2 * t ** 3 - 3 * t * t + 1) * b[1] + (t ** 3 - 2 * t * t + t) * m0 + (3 * t * t - 2 * t ** 3) * c[1] + (t ** 3 - t * t) * m1; };
/** The edge of paper that was torn and not cut: fine teeth, and now and then a bite. Most of it towards the hem. */
const flos = (u: number, s: number) => (0.035 * Math.sin(u * 11.3 + s) + 0.028 * Math.sin(u * 23.7 + s * 2.3) - 0.14 * Math.max(0, Math.sin(u * 3.9 + s * 1.7) - 0.82) / 0.18) * (1 - smooth(4.2, 5.6, u));
/** His cloak, his shoulders and his neck on N joints. Every piece shows the whole line a little past its own ends, so that it is one line as long as he stands, and turns like cloth when he does not. */
function krop(): PartDef[] {
  const piece = (i: number, g: number): Line => {
    const neck = i * D > 5.9, out: [number, number][][] = [[], []], a = i === 0 ? -0.7 : i * D - (neck ? 0 : 0.42), b = (i + 1) * D + (neck ? 0 : 0.42), n = Math.ceil((b - a) / (neck ? 0.3 : 0.16));
    for (const [q, d] of [[0, -1], [1, 1]] as const) for (let k = 0; k <= n; k++) { const u = lerp(a, b, k / n); out[q]!.push([u - i * D, d * (body(u) + flos(u, d * 2.1) + g)]); }
    const cap = (u: number, s: 1 | -1): [number, number][] => neck ? [-0.72, -0.36, 0, 0.36, 0.72].map((v): [number, number] => [u - i * D + s * Math.sqrt(1 - v * v) * (body(u) + g), v * (body(u) + g)]) : [];
    return [...out[0]!, ...cap(b, 1), ...out[1]!.reverse(), ...cap(a, -1).reverse()];
  };
  return [true, false].flatMap((under) => Array.from({ length: N }, (_, i): PartDef => ({ name: `k${i + 1}${under ? '_' : ''}`, on: i ? `k${i}${under ? '_' : ''}` : undefined, at: i ? [D, 0] : [0, 0], draw: (l) => raw(l, piece(i, under ? 0.055 : 0), under ? RIM : COAL) })));
}
/** A torn strip of him that hangs from 0,0 towards the left (down, on somebody who stands up). */
type Las = { n: string; on: string; at: [number, number]; len: number; w: number; ud: number; rim?: string };
const las = ({ n, on, at, len, w, rim }: Las, s: number): PartDef => ({ name: n, on, at, draw: (l) => {
  const e = (g: number): Line => { const o: [number, number][] = [], m = Math.ceil(len / (rim ? 0.3 : 0.2)), wide = (t: number) => w * (0.82 + 0.3 * Math.sin(Math.PI * t * 0.8)) * (1 - t ** 2.2) + 0.03, bend = (t: number) => 0.16 * len * Math.sin(t * 2.4 + s) * t, tooth = (t: number, q: number) => t * (0.06 * Math.sin(t * len * 9 + q + s) + 0.05 * Math.sin(t * len * 21 + q * 3 + s * 2));
    for (let k = 0; k <= m; k++) { const t = k / m; o.push([-t * len - (k === m ? g * 1.6 : 0), bend(t) - wide(t) - tooth(t, 1) - g]); } for (let k = m - 1; k >= 0; k--) { const t = k / m; o.push([-t * len, bend(t) + wide(t) + tooth(t, 4) + g]); }
    o.push([0.2 + g, w * 0.5], [0.2 + g, -w * 0.5]); return o; };
  raw(l, e(rim ? 0.03 : 0.05), rim ?? RIM); raw(l, e(0));
} });
const led = (u: number): [string, number] => { const i = Math.min(N, Math.floor(u / D) + 1); return [`k${i}`, u - (i - 1) * D]; };
const hang = (n: string, u: number, v: number, len: number, w: number, ud: number, rim?: string): Las => { const [on, x] = led(u); return { n, on, at: [x, v], len, w, ud, rim }; };
/** Tails of the cloak down his sides, folds on the front of it, and the collar that falls over his shoulders. */
const SKOED: Las[] = ([-1, 1] as const).flatMap((d, q) => [hang(`sk${q}a`, 3.1, d * 1.12, 3.1, 0.34, d * 0.3), hang(`sk${q}b`, 2.0, d * 1.5, 2.3, 0.3, d * 0.46), hang(`sk${q}c`, 1.1, d * 1.95, 1.5, 0.26, d * 0.7)]);
const FOLDER: Las[] = [hang('fo0', 4.3, -0.72, 4.2, 0.42, 0.12, FOLD), hang('fo1', 4.1, 0.55, 3.9, 0.4, 0.06, FOLD), hang('fo2', 4.5, -0.05, 3.3, 0.36, -0.04, FOLD)];
const KRAVE: Las[] = ([-1, 1] as const).flatMap((d, q) => [hang(`kr${q}a`, 5.0, d * 1.5, 1.7, 0.36, d * 0.34), hang(`kr${q}b`, 5.25, d * 1.05, 2.0, 0.42, d * 0.1, FOLD)]);
/** What hangs from his arms, always straight down. */
const AERMER: Las[] = (['v', 'h'] as const).flatMap((n) => [[2, 0.3, 2.9, 0.5], [3, 0.3, 2.7, 0.46], [4, 0.2, 2.1, 0.42], [5, 0.1, 1.3, 0.34]].map(([i, x, len, w]): Las => ({ n: `${n}l${i}`, on: `${n}${i}`, at: [x!, 0], len: len!, w: w!, ud: 0 })));
/** Five fingers, much too long, on a palm; the wrist is at 0,0 and the hand runs to the right. */
function hand(n: string, on?: string, at: [number, number] = [0, 0], s = 1): PartDef[] {
  const roots = [[0.15, -0.5, 1.5], [0.78, -0.4, 2.5], [0.92, -0.12, 2.8], [0.86, 0.17, 2.6], [0.68, 0.42, 2.1]] as const, palm: Pt[] = [[-0.3, -0.24], [0.1, -0.56], [0.7, -0.56], [1.02, -0.2], [0.98, 0.22], [0.72, 0.56], [0.2, 0.44], [-0.3, 0.24]].map(([x, y]): Pt => [x! * s, y! * s]);
  return [{ name: n, on, at, draw: (l) => flat(l, palm.map(([x, y]): Pt => [x * 1.07, y * 1.1]), RIM) },
    ...roots.flatMap(([x, y, len], i) => sort(chain(`${n}f${i}`, { n: F, len: len * s, on: n, at: [x * s, y * s], w: (t) => s * (0.19 * (1 - t) ** 0.6 + 0.025 + 0.045 * Math.exp(-(((t - 0.36) / 0.08) ** 2))), paint: COAL, edge: RIM, line: 0.045 * s }))),
    { name: `${n}p`, on: n, at: [0, 0], draw: (l) => flat(l, palm) }];
}
const up = (p: readonly (readonly [number, number, 1?])[]): Pt[] => p.map(([u, v, k]): Pt => (k ? [v, u, 1] : [v, u]));
const HEAD = up([[0, -0.66], [-0.4, -0.5], [-0.84, -0.02], [-1.08, 0.55], [-1.13, 1.1], [-0.9, 1.6], [-0.45, 1.88], [0, 1.95], [0.45, 1.88], [0.9, 1.6], [1.13, 1.1], [1.08, 0.55], [0.84, -0.02], [0.4, -0.5]]);
/** Long and torn at the tip, like the ears of the one who throws him. */
const ear = (d: 1 | -1, k: number) => up([[d * 0.9, 1.2 + k], [d * 1.6, 1.5 + k], [d * 2.3, 1.55 + k], [d * (3.05 + k * 1.5), 1.28, 1], [d * 2.5, 1.02 - k], [d * 2.3, 0.72 - k, 1], [d * 1.75, 0.62 - k], [d * 0.95, 0.42 - k]]);
/** Each point of the crown: where it stands on the band, how high, which way it leans. */
const POINTS = [[-0.95, 1.5, -0.36], [-0.5, 1.9, -0.14], [0.02, 2.5, 0.02], [0.54, 1.85, 0.16], [0.97, 1.4, 0.38]] as const;
/** eyes: only what shines through him, to lie over the dark. */
export function kongeDef(eyes = false): PuppetDef {
  const parts: PartDef[] = [
    ...SKOED.map((q, i) => las(q, i * 1.9 + 1)), ...krop(), ...FOLDER.map((q, i) => las(q, i * 2.3 + 0.4)),
    { name: 'hoved', on: `k${N}`, at: [D, 0] },
    { name: 'oere0', on: 'hoved', at: [0, 0], draw: (l) => { flat(l, ear(-1, 0.06), RIM); flat(l, ear(-1, 0)); } }, { name: 'oere1', on: 'hoved', at: [0, 0], draw: (l) => { flat(l, ear(1, 0.06), RIM); flat(l, ear(1, 0)); } },
    ...POINTS.map(([u, h, a], i): PartDef => ({ name: `tak${i}`, on: 'hoved', at: [1.5 - 0.22 * u * u, u], draw: (l) => { const tip = (k: number): Pt[] => up([[-0.3 - k, -0.2, 1], [-0.27 - k + 0.3 * a * h, 0.38 * h], [a * h, h + k * 2, 1], [0.27 + k + 0.3 * a * h, 0.34 * h], [0.3 + k, -0.2, 1]]); flat(l, tip(0.05), RIM); flat(l, tip(0)); } })),
    { name: 'kranie', on: 'hoved', at: [0, 0], draw: (l) => { flat(l, HEAD.map(([x, y]): Pt => [(x - 0.7) * 1.045 + 0.7, y * 1.05]), RIM, 0.12); flat(l, HEAD, COAL, 0.12); flat(l, HEAD.map(([x, y]): Pt => [(x - 0.7) * 0.96 + 0.7, y * 0.96])); } },
    // The band that the points stand on: not there before the crown is.
    { name: 'ring', on: 'hoved', at: [1.25, 0], draw: (l) => { const r = (k: number) => up([[-1.24 - k, -0.3 - k, 1], [-1.3 - k, 0.22 + k, 1], [-0.6, 0.5 + k], [0, 0.58 + k], [0.6, 0.5 + k], [1.3 + k, 0.22 + k, 1], [1.24 + k, -0.3 - k, 1], [0.6, -0.02 - k], [0, 0.06 - k], [-0.6, -0.02 - k]]); flat(l, r(0.045), RIM, 0.12); flat(l, r(0), COAL, 0.12); flat(l, r(-0.02)); } },
    ...([-1, 1] as const).map((d): PartDef => ({ name: `oeje${d < 0 ? 0 : 1}`, on: 'hoved', at: [0.92, d * 0.52], free: 0.97, draw: (l) => {
      // Two ragged holes that somebody cut with a blunt pair of scissors.
      const c = up([[-0.35, -0.06, 1], [-0.18, 0.1], [0.06, 0.16], [0.27, 0.1], [0.37, 0.01, 1], [0.22, -0.11], [0.0, -0.17], [-0.2, -0.14]]).map(([x, y, k]): Pt => (k ? [x, y * d, 1] : [x, y * d])); flat(l, c.map(([x, y, k]): Pt => (k ? [x * 1.35, y * 1.2, 1] : [x * 1.35, y * 1.2])), '#6F8797', 0.05); flat(l, c, HOLE, 0.05); } })),
    { name: 'mund', on: 'hoved', at: [0.28, 0], free: 0.9, draw: (l) => flat(l, up([[-0.74, -0.3, 1], [-0.52, 0.12, 1], [-0.38, -0.05, 1], [-0.24, 0.26, 1], [-0.1, 0.04, 1], [0.04, 0.3, 1], [0.18, 0.05, 1], [0.33, 0.24, 1], [0.43, -0.03, 1], [0.55, 0.1, 1], [0.76, -0.28, 1], [0.52, -0.19, 1], [0.39, -0.05, 1], [0.25, -0.22, 1], [0.09, -0.08, 1], [-0.06, -0.25, 1], [-0.22, -0.07, 1], [-0.36, -0.24, 1], [-0.52, -0.1, 1]]), '#C8D9E1', 0.06) },
    ...AERMER.map((q, i) => las(q, i * 1.3)),
    ...(['v', 'h'] as const).flatMap((n) => { const d = n === 'v' ? -1 : 1, [on, x] = led(4.62); return [...sort(chain(n, { n: A, len: ARM, on, at: [x, d * 1.3], w: (t) => 0.58 - 0.32 * smooth(0, 0.75, t), paint: COAL, edge: RIM, line: 0.055 })).map((q) => (q.name === `${n}1_` ? { ...q, draw: undefined } : q)), ...hand(`${n}haand`, `${n}${A}`, [ARM / A, 0], 1)]; }),
    ...KRAVE.map((q, i) => las(q, i * 1.7 + 2)),
  ];
  return { free: 0.1, colour: true, parts: eyes ? parts.map((p) => (/^(oeje|mund)/.test(p.name) ? p : { ...p, draw: undefined })) : parts };
}
export const KONGE = kongeDef(), KONGE_LYS = kongeDef(true);
export type Kongeform = {
  /** 0: all below the floor, 1: as tall as he gets. */ op: number;
  /** Where along him he meets the ceiling, tern from his foot, and how far he leans out over it, radians (towards the left). */ loft: number; bukket: number; /** Turns his head back (positive) so that the crown stands up. */ nik: number;
  /** Arms: shoulder (0 straight out, positive: up), elbow, and how open the hand is. */ v: [number, number, number]; h: [number, number, number];
  krone: number; gab: number; /** 0 wide eyes .. 1 narrow. */ vred: number; /** How much of a flame he is. */ flak: number;
};
export const kongeform = (o: Partial<Kongeform> = {}): Kongeform => ({ op: 1, loft: 6.0, bukket: 1.0, nik: 0.35, v: [-0.9, 0.5, 0.3], h: [-0.9, 0.5, 0.3], krone: 1, gab: 0, vred: 0.5, flak: 0.1, ...o });
export const mellem = (a: Kongeform, b: Kongeform, t: number): Kongeform => { const f = (x: number, y: number) => lerp(x, y, t), three = (x: number[], y: number[]) => x.map((q, i) => f(q, y[i]!)) as [number, number, number]; return { op: f(a.op, b.op), loft: f(a.loft, b.loft), bukket: f(a.bukket, b.bukket), nik: f(a.nik, b.nik), v: three(a.v, b.v), h: three(a.h, b.h), krone: f(a.krone, b.krone), gab: f(a.gab, b.gab), vred: f(a.vred, b.vred), flak: f(a.flak, b.flak) }; };
/** Fingers: aaben 0 a claw .. 1 spread wide. */
export function fingre(p: Puppet, n: string, aaben: number, now: number, d = 1) {
  for (let i = 0; i < 5; i++) { const fan = (i - 2) * lerp(0.1, 0.27, aaben) - (i === 0 ? 0.55 : 0), claw = lerp(0.42, 0.07, aaben) * (i === 0 ? 0.7 : 1); curl(p, `${n}f${i}`, F, (t) => d * ((t === 0 ? fan : 0) + claw + 0.06 * Math.sin(now * 1.7 + i * 1.1 + t * 2))); }
}
/** x, y is his foot, on the floor by the wall. It sinks when he does. */
export function moveKonge(p: Puppet, s: Kongeform & { now: number }) {
  const { now: w, flak: f } = s; p.sy = 1 + 0.07 * f * Math.sin(w * 11) + 0.05 * f * Math.sin(w * 16 + 1); p.sx = 1 - 0.08 * f * Math.sin(w * 9 + 2);
  const j = (n: string) => p.joint(n), low = (1 - s.op) * (LEN + 4.5); p.y += low * p.size;
  // What has passed the edge of the ceiling lies on it: the fold stays where it is while he goes on growing.
  const at = (s.loft / p.size + low) / D, lean = (i: number) => smooth(0, 1, clamp((i - at + 1.1) / 2.2, 0, 1));
  curl(p, 'k', N, (_t, i) => (i === 1 ? -Math.PI / 2 : 0) - s.bukket * (lean(i) - lean(i - 1)) * (i === 1 ? 0 : 1) + (i === 1 ? 0.3 : 1) * (0.018 * Math.sin(w * 1.3 - i * 0.9) + 0.12 * f * Math.sin(w * 7.5 - i * 0.95) + 0.07 * f * Math.sin(w * 17 - i * 1.7) + 0.05 * f * smooth(2, 9, i) * (1 + 0.5 * Math.sin(w * 4.3))));
  const sway = (i: number, still: number) => still + f * 0.42 * Math.sin(w * 9.5 - i * 1.7) + 0.035 * Math.sin(w * 1.5 + i * 1.3);
  for (const [i, q] of [...SKOED, ...FOLDER, ...KRAVE].entries()) { const z = j(q.n); z.r = sway(i, -q.ud * (1 + 1.5 * f)) * (q.rim ? 0.5 : 1); z.sx = 1 + 0.22 * f * Math.sin(w * 13 + i * 2.1); }
  for (let i = 1; i <= N; i++) for (const u of ['', '_']) j(`k${i}${u}`).sy = i === 1 ? 1 + 0.05 * f * Math.sin(w * 13) : 1 + f * 0.035 * Math.sin(w * 11 - i * 1.3);
  j('hoved').r = s.nik + 0.05 * Math.sin(w * 0.8) - 0.12 * f * Math.sin(w * 9); j('hoved').sx = 1.18 * (1 + 0.16 * f * Math.sin(w * 12.5)); j('hoved').sy = 1.18; const rejst = 0.62 * (1 - clamp(s.krone, 0, 1)); j('oere0').r = rejst + 0.06 * Math.sin(w * 1.1) + 0.2 * f * Math.sin(w * 14); j('oere1').r = -rejst - 0.06 * Math.sin(w * 1.1) - 0.2 * f * Math.sin(w * 15 + 1);
  for (let i = 0; i < 5; i++) { const o = clamp(s.krone * 1.9 - Math.abs(i - 2) * 0.42, 0, 1), q = j(`tak${i}`); q.sx = Math.max(0.02, o * (1 + 0.1 * Math.sin(o * Math.PI)) * (1 + 0.25 * f + 0.02 * Math.sin(w * 3 + i) + 0.55 * f * Math.sin(w * 12 + i * 1.9))); q.r = (1 - o) * (i - 2) * 0.5 + 0.3 * f * Math.sin(w * 10 + i * 2.3); }
  { const o = clamp(s.krone * 2.2, 0, 1), q = j('ring'); q.sx = Math.max(0.02, o); q.a = smooth(0, 0.1, o); } const blink = (w % 6.1) > 5.95 ? 0.08 : 1; for (const [i, d] of [[0, -1], [1, 1]] as const) { const q = j(`oeje${i}`); q.sx = lerp(1.5, 0.62, s.vred) * blink * (1 + 0.1 * f * Math.sin(w * 15)); q.r = d * 0.34 * s.vred; }
  const m = j('mund'); m.a = smooth(0, 0.08, s.gab); m.sx = 0.15 + 1.0 * s.gab * (1 + 0.14 * Math.sin(w * 15)); m.sy = 0.7 + 0.3 * s.gab;
  for (const [n, a, d] of [['v', s.v, 1], ['h', s.h, -1]] as const) {
    curl(p, n, A, (_t, i) => d * ((i === 1 ? -Math.PI / 2 + a[0] + 0.05 * Math.sin(w * 0.9 + d) : 0) + a[1] * (i === 3 ? 0.35 : i === 4 ? 0.45 : i === 5 ? 0.2 : 0) + 0.13 * f * Math.sin(w * 10 - i)));
    { let sum = 0; const [on] = led(4.62), top = +on.slice(1); for (let i = 1; i <= top; i++) sum += j(`k${i}`).r; for (let i = 1; i <= 5; i++) { sum += j(`${n}${i}`).r; if (i > 1) j(`${n}l${i}`).r = -Math.PI / 2 - sum + sway(i + (d > 0 ? 0 : 3), 0); } }
    j(`${n}haand`).r = d * (a[1] * 0.25 + 0.08 * Math.sin(w * 1.2)); fingre(p, `${n}haand`, a[2], w, d);
  }
}
/** One hand by itself on a long arm that runs to the right from 0,0: what hangs in from above. */
export const HAAND: PuppetDef = { free: 0.1, colour: true, parts: [...sort(chain('a', { n: 7, len: 9, w: (t) => 0.85 - 0.47 * t, paint: COAL, edge: RIM, line: 0.07 })), ...hand('haand', 'a7', [9 / 7, 0], 1.25)] };
export function moveHaand(p: Puppet, s: { now: number; aaben: number; bue?: number }) { curl(p, 'a', 7, (t) => (t ? (s.bue ?? 0) / 4 : 0) + 0.03 * Math.sin(s.now * 1.1 - t * 2)); p.joint('haand').r = 0.1 * Math.sin(s.now * 0.9); fingre(p, 'haand', s.aaben, s.now); }
/** The same arm as it falls on things: no ink, no edge, only less light. His shoulder is at 0,0 and the hand ends eight tern to the right. Path, half width at both ends. */
const SLAG: readonly (readonly [Pt[], number, number])[] = [[[[0, 0], [1.6, 0.04], [3.3, 0]], 0.95, 0.72], [[[2.9, 0], [3.9, -0.05], [4.9, -0.02]], 1.15, 1.0], [[[3.4, -0.45], [4.1, -1.35], [4.8, -2.3]], 0.44, 0.16], [[[4.2, -0.5], [5.6, -1.0], [7.3, -1.3]], 0.42, 0.14], [[[4.4, -0.15], [6.1, -0.35], [8.1, -0.25]], 0.44, 0.14], [[[4.3, 0.25], [6.0, 0.4], [7.6, 0.8]], 0.42, 0.14], [[[4.0, 0.55], [5.3, 1.05], [6.6, 1.6]], 0.38, 0.12]];
export const SKYGGE: PuppetDef = { free: 1, colour: true, parts: [{ name: 's', at: [0, 0], draw: (l) => { for (const [p, a, b] of SLAG) l.beam(p, (t) => 1.55 * lerp(a, b, t) * (1 - 0.35 * smooth(0.75, 1, t) * (b < 0.5 ? 1 : 0)), (x, y) => [0, 0, 0.84 * smooth(a < 1 ? 0.1 : -0.3, 0.95, Math.hypot(x - p[0]![0], y - p[0]![1])) * (b > 0.5 ? smooth(0, 0.9, Math.hypot(x - p[2]![0], y - p[2]![1])) : 1)], Mat.shadow); } }] };
/** Where he meets the floor he runs on over it, in long torn tongues. 0,0 is his foot. op 0: nothing yet. */
const TUNGER = [[-2.2, 2.95, 4.6, 0.5], [-1.9, 2.55, 3.6, 0.62], [-1.0, 2.1, 2.6, 0.62], [0, 1.6, 2.1, 0.66], [0.9, 1.1, 2.4, 0.6], [1.6, 0.6, 2.5, 0.58], [2.0, 0.2, 2.4, 0.46]] as const;
export const PYT: PuppetDef = { free: 0.1, colour: true, parts: [true, false].flatMap((under) => [...TUNGER.map(([x, , len, w], i): PartDef => ({ name: `t${i}${under ? '_' : ''}`, at: [x, 0], draw: (l) => {
  const g = under ? 0.06 : 0, o: Line = [], m = Math.ceil(len / 0.24), wide = (t: number) => w * (1.5 - 0.75 * smooth(0, 0.3, t)) * (1 - t ** 2.4) + 0.05 * Math.sin(t * len * 8 + i) * t + 0.02, mid = (t: number) => 0.35 * Math.sin(t * 3 + i * 1.7) * t;
  for (let k = 0; k <= m; k++) { const t = k / m; o.push([t * len + (k === m ? g * 2 : 0), mid(t) - wide(t) - g]); } for (let k = m - 1; k >= 0; k--) { const t = k / m; o.push([t * len, mid(t) + wide(t) + 0.05 * t * Math.sin(t * len * 13 + i * 2) + g]); }
  raw(l, o, under ? '#3A4157' : COAL);
} })), { name: `m${under ? '_' : ''}`, at: [0, 0], draw: (l) => { const g = under ? 0.06 : 0; for (const q of under ? [0] : [0, 0.03]) flat(l, [[-3.1 - g, 0, 1], [-2.6, 0.55 + g], [-1.5, 0.8 + g], [-0.4, 1.05 + g - q], [0.8, 0.85 + g], [1.9, 0.9 + g], [2.7, 0.45 + g], [3.2 + g, 0, 1], [2.5, -0.24, 1], [-2.4, -0.24, 1]], under ? '#3A4157' : COAL); } }]) };
export function movePyt(p: Puppet, s: { now: number; op: number; flak: number }) { p.sy = 0.52; for (const n of ['m', 'm_']) { const j = p.joint(n); j.sx = Math.max(0.01, smooth(0, 0.6, s.op)); j.sy = smooth(0, 0.7, s.op) + 0.01; } TUNGER.forEach(([, a], i) => { for (const u of ['', '_']) { const j = p.joint(`t${i}${u}`), k = smooth(0.1 * (i % 3), 0.7 + 0.1 * (i % 3), s.op); j.r = a + 0.05 * Math.sin(s.now * 0.8 + i * 1.9) + 0.12 * s.flak * Math.sin(s.now * 8 + i * 2); j.sx = Math.max(0.01, k) * (1 + 0.05 * Math.sin(s.now * 1.1 + i * 2.6) + 0.18 * s.flak * Math.sin(s.now * 9 + i)); j.sy = 0.3 + 0.7 * k; j.a = k > 0.02 ? 1 : 0; } }); }

// --- The little one.
type Skin = { light: string; dark: string; belly: string; leaf: string };
const MOSS: Skin = { light: '#86A24F', dark: '#345A38', belly: '#B5BF7E', leaf: '#587F40' }, ASH: Skin = { light: '#BDBEC1', dark: '#72747D', belly: '#CFCFD1', leaf: '#8F9199' };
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
  ...two('bug', 'krop', [0, 0], (l, c) => { cut(l, [[-0.18, -0.52], [0.16, -0.52], [0.28, -0.3], [0.33, -0.06], [0.2, 0.1], [-0.2, 0.1], [-0.33, -0.06], [-0.28, -0.3]], { paint: wash2(c.light, c.dark, (x, y) => 0.35 + y * 0.9 - x * 0.9), fill: 0.16 }, W); l.sheet([[0.02, -0.4], [0.2, -0.28], [0.25, -0.06], [0.1, 0.03], [-0.02, -0.1]], { paint: c.belly, shade: null, step: 0.05, depth: 0.1, line: 0 }); tufts(l, c, [[-0.24, -0.2, -1], [-0.2, 0.0, -0.9], [-0.1, -0.28, -0.3]]); }),
  // A rag for a cloak. It is the only thing about him that is royal, apart from the crown.
  { name: 'kappe', on: 'krop', at: [-0.04, -0.46], draw: (l) => { cut(l, [[0.14, -0.08], [-0.16, -0.1], [-0.34, 0.14], [-0.5, 0.58, 1], [-0.37, 0.52], [-0.3, 0.63, 1], [-0.2, 0.54], [-0.1, 0.63, 1], [-0.02, 0.5], [0.04, 0.2]], { paint: wash2('#8C8698', '#3F3B52', (x, y) => y * 1.5 - x * 0.5), fill: 0.16, step: 0.05 }, W); for (const p of [[[-0.1, 0], [-0.2, 0.25], [-0.3, 0.5]], [[0, 0.02], [-0.05, 0.25], [-0.1, 0.5]]] as Pt[][]) ink(l, p, 0.012, { open: true }); } },
  ...two('oere0', 'hoved', [-0.34, -0.26], (l, c) => { const e: Pt[] = [[0.08, -0.14], [-0.2, -0.2], [-0.62, 0.06, 1], [-0.28, 0.16], [0.06, 0.14]]; cut(l, e, { paint: wash2(c.light, c.dark, (x) => -x * 1.3), fill: 0.16, step: 0.05 }, W); ink(l, [[0, 0.0], [-0.25, 0.0], [-0.5, 0.05]], 0.02, { open: true, paint: c.dark }); }),
  ...two('fodF', undefined, [-0.12, 0], foot),
  ...two('hoved', 'krop', [0.03, -0.46], (l, c) => {
    cut(l, [[-0.42, -0.2], [-0.4, -0.46], [-0.2, -0.64], [0.1, -0.66], [0.36, -0.52], [0.45, -0.24], [0.36, -0.02], [0.12, 0.1], [-0.16, 0.09], [-0.36, -0.03]], { paint: wash2(c.light, c.dark, (x, y) => 0.45 + y * 0.7 - x * 0.55), fill: 0.16 }, W);
    tufts(l, c, [[-0.3, -0.1, -1.2], [-0.33, -0.3, -1.1], [-0.16, 0.02, -2.2]]);
  }),
  // His face; it goes when he turns his back.
  { name: 'fjaes', on: 'hoved', at: [0.05, -0.24], draw: (l) => { for (const x of eyeAt) { const e: Pt[] = [[x - 0.125, 0], [x - 0.02, -0.135], [x + 0.115, -0.02], [x + 0.01, 0.13]]; l.sheet(e, { paint: '#FBF6DD', mat: Mat.ink, shade: null, step: 0.03, depth: 0.1 }); ink(l, e, 0.018, { step: 0.03 }); } ink(l, [[0.02, 0.1], [0.07, 0.125], [0.1, 0.09]], 0.014, { open: true }); } },
  { name: 'blik', on: 'fjaes', at: [0, 0], draw: (l) => { for (const x of eyeAt) { ink(l, [[x, -0.05], [x + 0.005, 0.01], [x, 0.06]], 0.062, { open: true, step: 0.02, taper: false }); l.sheet([[x + 0.0, -0.035], [x + 0.025, -0.06], [x + 0.05, -0.035], [x + 0.025, -0.01]], { paint: '#FFFFFF', mat: Mat.ink, shade: null, step: 0.02, depth: 0 }); } } },
  { name: 'bryn', on: 'fjaes', at: [0, -0.17], draw: (l) => { ink(l, [[-0.3, 0.05], [-0.2, -0.01], [-0.09, -0.05]], 0.02, { open: true }); ink(l, [[0.11, -0.05], [0.2, -0.02], [0.3, 0.04]], 0.02, { open: true }); } },
  { name: 'mund', on: 'fjaes', at: [0.04, 0.21], draw: (l) => ink(l, [[-0.11, 0.02], [-0.06, -0.01], [0, 0.015], [0.05, -0.012], [0.1, 0.015]], 0.016, { open: true }) },
  { name: 'krone', on: 'hoved', at: [0.02, -0.44], draw: (l) => {
    cut(l, [[-0.5, 0.18, 1], [-0.56, -0.3, 1], [-0.62, -0.66, 1], [-0.38, -0.4, 1], [-0.27, -0.84, 1], [-0.09, -0.46, 1], [0.05, -0.98, 1], [0.17, -0.45, 1], [0.38, -0.78, 1], [0.42, -0.36, 1], [0.66, -0.58, 1], [0.58, -0.2, 1], [0.52, 0.2, 1], [0.2, 0.27], [-0.2, 0.26]], { paint: wash2(PAPER, '#C9AE6C', (x, y) => 0.25 + y * 0.9 - x * 0.35), fill: 0.162, step: 0.05 }, W);
    for (const p of [[[-0.55, -0.24], [0, -0.17], [0.57, -0.16]], [[-0.3, -0.72], [-0.24, -0.3], [-0.26, 0.2]], [[0.05, -0.9], [0.1, -0.4], [0.06, 0.2]], [[0.4, -0.7], [0.34, -0.3], [0.38, 0.2]]] as Pt[][]) ink(l, p, 0.011, { open: true, paint: CREASE });
    // Mended with a strip of something.
    cut(l, [[0.15, 0.05, 1], [0.37, -0.03, 1], [0.4, 0.06, 1], [0.18, 0.14, 1]], { paint: '#D9DCE2', step: 0.05, shade: null }, 0.01);
  } },
  { name: 'huller', on: 'krone', at: [0.02, 0.02], draw: (l) => { for (const x of [-0.19, 0.17]) { const e: Pt[] = [[x - 0.1, 0.01, 1], [x - 0.03, -0.07], [x + 0.09, -0.05, 1], [x + 0.11, 0.03], [x - 0.02, 0.08, 1]]; l.sheet(e, { paint: '#141724', mat: Mat.ink, shade: null, step: 0.03, depth: 0.1 }); ink(l, e, 0.014, { step: 0.03, paint: '#7A6534' }); l.sheet([[x - 0.02, 0], [x + 0.02, -0.03], [x + 0.06, 0], [x + 0.02, 0.03]], { paint: '#FBF6DD', mat: Mat.ink, shade: null, step: 0.02, depth: 0 }); } } },
  ...two('oere1', 'hoved', [0.3, -0.24], (l, c) => { const e: Pt[] = [[-0.06, -0.13], [0.24, -0.2], [0.66, 0.02, 1], [0.34, 0.16], [-0.02, 0.14]]; cut(l, e, { paint: wash2(c.light, c.dark, (x) => 0.1 + x * 0.9), fill: 0.16, step: 0.05 }, W); ink(l, [[0.04, 0.0], [0.28, 0.0], [0.54, 0.02]], 0.02, { open: true, paint: c.dark }); }),
  ...two('armF', 'krop', [-0.18, -0.42], limbOf(0.25, 0.044)), ...two('underF', 'armF', [0, 0.24], limbOf(0.2, 0.038, true)),
] };
const LIV = ['fodB', 'fodF', 'bug', 'armB', 'armF', 'underB', 'underF', 'hoved', 'oere0', 'oere1'], HVOR: Record<string, number> = { fodB: 0, fodF: 0, bug: 0.2, armB: 0.35, armF: 0.35, underB: 0.3, underF: 0.3, hoved: 0.55, oere0: 0.7, oere1: 0.7 };
/**
 * pose: 'krum' huddled with his arms around his knees, 'haender' looks at his own hands, 'staa', 'riv' tears lids off (fase), 'bange' shields himself.
 * vendt 0: his back to us .. 1: his face. groen 0..1 from toes to ears. krone 0: pushed back on his head .. 1: down over his eyes.
 */
export function moveLille(p: Puppet, s: { pose: 'krum' | 'haender' | 'staa' | 'riv' | 'bange'; now: number; vendt?: number; groen?: number; krone?: number; ryst?: number; fase?: number }) {
  const j = (n: string) => p.joint(n), w = s.now, v = s.vendt ?? 1, g = s.groen ?? 0, k = s.krone ?? 0, shake = (s.ryst ?? 0) * 0.022 * Math.sin(w * 15), krum = s.pose === 'krum' ? 1 : 0;
  for (const n of LIV) j(`${n}_g`).a = smooth(HVOR[n]!, HVOR[n]! + 0.3, g);
  j('krop').x = shake; j('krop').y = 0.1 * krum + 0.01 * Math.sin(w * 2.4); j('krop').r = 0.16 * krum; j('hoved').r = (krum ? 0.1 : 0) + (s.pose === 'haender' ? 0.16 : 0) + 0.03 * Math.sin(w * 1.1) + shake * 1.5; j('hoved').y = 0.07 * krum;
  j('fjaes').a = v > 0.5 ? 1 : 0; j('huller').a = v > 0.5 ? 1 : 0; j('fjaes').x = -0.1 * (1 - v) * 2; j('hoved').sx = Math.max(0.25, Math.abs(Math.cos(Math.PI * v)) ** 0.6);
  j('krone').y = lerp(-0.1, 0.26, k); j('krone').r = lerp(-0.14, 0.03, k) + 0.02 * Math.sin(w * 1.7) + shake * 2; j('huller').a *= smooth(0.45, 0.7, k);
  for (const [n, d] of [['oere0', 1], ['oere1', -1]] as const) j(n).r = d * (-0.16 * krum + 0.06 * Math.sin(w * 1.9) + ((w % 3.7) > 3.5 ? 0.18 * Math.sin(((w % 3.7) - 3.5) / 0.2 * Math.PI) : 0)) - d * 0.12 * (1 - krum);
  j('oere1').x = 0.13;
  const blink = (w % 3.3) > 3.18 ? 0.1 : 1; j('blik').sy = blink; j('blik').y = s.pose === 'haender' ? 0.035 : 0; j('blik').x = s.pose === 'riv' ? -0.03 : 0.012;
  const q = s.fase ?? 0, P: Record<typeof s.pose, [number, number, number, number]> = { krum: [-0.7, -1.2, -0.5, -1.3], haender: [-0.5, -1.15, -0.75, -0.95], staa: [0.25, -0.2, -0.25, -0.3], riv: [-2.3 + 0.7 * Math.sin(q), -0.5 - 0.5 * Math.sin(q), -2.3 + 0.7 * Math.sin(q + 2), -0.5 - 0.5 * Math.sin(q + 2)], bange: [-1.9, -1.2, -2.1, -1.0] };
  const a = P[s.pose]; j('armF').r = a[0]; j('underF').r = a[1]; j('armB').r = a[2]; j('underB').r = a[3];
}
