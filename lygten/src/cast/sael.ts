// The seals: a spotted mother, 4.6 tern long, and her pale pup, half of that. Belly on 0,0, looking right. One bending body with a head, and flippers on it.
import { clamp, smooth } from '../core/math';
import { hex } from '../core/palette';
import { rng } from '../core/rng';
import { LayerBuilder, Mat, mix3 } from '../paper/builder';
import type { Pt } from '../paper/geom';
import { chain, curl, cut, ink, LIFT, type PartDef, type Puppet, type PuppetDef } from '../stage/puppet';

const N = 11;
type Kind = { len: number; fat: number; /** Size of the head. */ hd: number; eye: number; line: number; back: string; side: string; belly: string; spot: string; spots: number };
const MOR: Kind = { len: 3.7, fat: 0.64, hd: 1, eye: 1, line: 0.036, back: '#4E6470', side: '#8FA3A6', belly: '#D3D6C8', spot: '#2F434F', spots: 46 }, UNGE: Kind = { len: 1.86, fat: 0.36, hd: 0.7, eye: 1.28, line: 0.032, back: '#B9C0BC', side: '#E6E2D4', belly: '#FBF5E6', spot: '#8E9A9C', spots: 15 };
/** Half its thickness: narrow where the hind flippers sit, fullest behind the fore flippers, a neck. */
const wide = (k: Kind) => (t: number) => k.fat * (0.2 + 0.8 * Math.sin(Math.PI * clamp(0.02 + 0.74 * t ** 1.05, 0, 1)) ** 0.9) * (1 - 0.16 * smooth(0.8, 1, t));
const KINDS = new Map<PuppetDef, Kind>();

function saelDef(k: Kind): PuppetDef {
  const d = k.len / N, w = wide(k), [B, S, M] = [hex(k.back), hex(k.side), hex(k.belly)], r = rng(k.spots * 7), W = k.line, h = k.hd;
  const tone = (v: number) => (v < 0 ? mix3(S, B, clamp(-v * 1.15, 0, 1)) : mix3(S, M, clamp(v * 1.3, 0, 1)));
  const dots = Array.from({ length: k.spots }, () => ({ t: 0.06 + 0.9 * r(), v: -0.86 + 1.15 * r() ** 1.3, s: k.fat * (0.05 + 0.08 * r()), a: r() * 3 }));
  const spots: PartDef[] = Array.from({ length: N }, (_, i) => ({ name: `plet${i + 1}`, on: `k${i + 1}`, at: [0, 0], draw: (l) => { for (const q of dots) { const j = Math.floor(q.t * N); if (j !== i) continue; const x = (q.t * N - i) * d, y = q.v * w(q.t), s = q.s, c = Math.cos(q.a) * 0.35, e = Math.sin(q.a) * 0.35; l.sheet([[x - s, y + c * s], [x - s * 0.2, y - s * (0.6 + e)], [x + s, y - c * s * 0.6], [x + s * 0.3, y + s * 0.65]], { paint: k.spot, shade: null, step: 0.05, depth: 0.1, line: 0 }); if (q.s > k.fat * 0.1) l.sheet([[x - s * 0.4, y], [x, y - s * 0.25], [x + s * 0.4, y], [x, y + s * 0.25]], { paint: k.side, shade: null, step: 0.05, depth: 0.1, line: 0 }); } } }));
  const hide: PartDef[] = Array.from({ length: N }, (_, i) => ({ name: `hud${i + 1}`, on: `k${i + 1}`, at: [0, 0], draw: (l) => l.strip([[-0.1 * d, 0], [d * 0.5, 0], [d * 1.1, 0]], (t) => Math.max(0.01, w((i - 0.1 + 1.2 * t) / N) - 0.03), { paint: (_x, y) => tone(y / w((i + 0.5) / N)), mat: Mat.sheet, line: 0, shade: null, step: d * 0.3 }) }));
  const fin = (far: boolean) => (l: LayerBuilder) => { const a = k.fat; cut(l, [[-0.3 * a, -0.16 * a], [0.3 * a, -0.2 * a], [0.36 * a, 0.3 * a], [0.3 * a, 0.86 * a], [0.12 * a, 1.16 * a, 1], [0.0, 1.06 * a], [-0.14 * a, 1.14 * a, 1], [-0.2 * a, 1.0 * a], [-0.38 * a, 0.98 * a, 1], [-0.36 * a, 0.5 * a]], { paint: (_x, y) => mix3(far ? B : mix3(S, B, 0.4), hex(k.spot), clamp(y / a * 0.6, 0, 0.75)), step: 0.05, fill: 0.16, shade: far ? null : LIFT }, W); if (!far) for (const x of [-0.16, 0.04]) ink(l, [[x * a, 0.6 * a], [(x + 0.01) * a, 0.8 * a], [x * a, 1.0 * a]], 0.011, { open: true }); };
  const tail = (far: boolean) => (l: LayerBuilder) => { const a = k.fat; cut(l, [[0.26 * a, -0.2 * a], [-0.3 * a, -0.24 * a], [-0.9 * a, -0.46 * a], [-1.24 * a, -0.56 * a, 1], [-1.12 * a, -0.26 * a], [-1.3 * a, -0.12 * a, 1], [-1.08 * a, 0.0], [-1.14 * a, 0.2 * a, 1], [-0.7 * a, 0.18 * a], [0.24 * a, 0.2 * a]], { paint: (x) => mix3(far ? B : S, hex(k.spot), clamp(-x / a * 0.55, 0, 0.8)), step: 0.05, fill: 0.16, shade: null }, W); for (const y of [-0.34, -0.12]) ink(l, [[-0.45 * a, y * 0.45 * a], [-0.8 * a, y * 0.8 * a], [-1.05 * a, y * 1.15 * a]], 0.011, { open: true }); };
  const head = (l: LayerBuilder) => {
    const q = (x: number, y: number, c?: 1): Pt => (c ? [x * h, y * h, 1] : [x * h, y * h]);
    cut(l, [q(-0.28, -0.44), q(0.02, -0.66), q(0.36, -0.68), q(0.64, -0.5), q(0.8, -0.33), q(1.0, -0.26), q(1.08, -0.12), q(1.0, 0.04), q(0.78, 0.12), q(0.5, 0.2), q(0.18, 0.4), q(-0.22, 0.44), q(-0.42, 0.1)], { paint: (x, y) => mix3(tone(clamp((y / h + 0.16) * 2, -1, 1)), S, 0.3 * smooth(0.5, 0.9, x / h)), step: 0.05, fill: 0.14, shade: null }, 0);
    // The neck is open: no line there.
    ink(l, [q(-0.3, -0.44), q(0.02, -0.66), q(0.36, -0.68), q(0.64, -0.5), q(0.8, -0.33), q(1.0, -0.26), q(1.08, -0.12), q(1.0, 0.04), q(0.78, 0.12), q(0.5, 0.2), q(0.2, 0.38)], W * 1.1, { open: true, taper: false });
    l.sheet([q(0.98, -0.25), q(1.08, -0.18), q(1.07, -0.08), q(0.97, -0.13)], { paint: '#1E2A33', mat: Mat.ink, shade: null, step: 0.03, depth: 0.1 });
    ink(l, [q(1.0, -0.05), q(0.9, 0.02), q(0.72, 0.01), q(0.6, -0.05)], 0.014, { open: true });
    for (const y of [-0.06, 0.0, 0.05]) { l.sheet([q(0.8, y - 0.014), q(0.814, y), q(0.8, y + 0.014), q(0.786, y)], { paint: k.spot, mat: Mat.ink, shade: null, step: 0.02, depth: 0 }); ink(l, [q(0.82, y), q(0.74, y * 2 + 0.12), q(0.58, y * 3.4 + 0.22)], 0.0055, { open: true, paint: k.spot }); }
    for (const [x, y] of [[0.02, -0.28], [0.06, -0.5], [-0.14, -0.36], [0.22, -0.56]] as const) if (k === MOR) l.sheet([q(x - 0.05, y), q(x, y - 0.035), q(x + 0.05, y), q(x, y + 0.035)], { paint: k.spot, shade: null, step: 0.04, depth: 0.1, line: 0 });
    ink(l, [q(0.06, -0.16), q(0.1, -0.12), q(0.08, -0.07)], 0.02, { open: true });
  };
  const eye = (l: LayerBuilder) => {
    const s = 0.1 * h * k.eye, c: Pt[] = [[-s, 0.1 * s], [-0.6 * s, -0.8 * s], [0.3 * s, -0.95 * s], [s, -0.1 * s], [0.6 * s, 0.8 * s], [-0.4 * s, 0.85 * s]];
    ink(l, [[-1.25 * s, 0.5 * s], [-0.9 * s, -0.95 * s], [0.4 * s, -1.25 * s], [1.25 * s, -0.3 * s]], 0.02, { open: true, paint: k.belly });
    l.sheet(c, { paint: '#131A24', mat: Mat.ink, shade: null, step: 0.03, depth: 0.1 }); l.sheet([[0.05 * s, -0.4 * s], [0.3 * s, -0.68 * s], [0.55 * s, -0.4 * s], [0.3 * s, -0.14 * s]], { paint: '#F6FAF2', mat: Mat.ink, shade: null, step: 0.02, depth: 0 });
    l.sheet([[-0.5 * s, 0.35 * s], [-0.1 * s, 0.6 * s], [0.35 * s, 0.45 * s], [-0.05 * s, 0.4 * s]], { paint: '#4D6A7C', mat: Mat.ink, shade: null, step: 0.02, depth: 0 });
  };
  const def: PuppetDef = { free: 0.3, shadow: k.len * 0.42, parts: [
    { name: 'krop', at: [-k.len * 0.52, 0] }, { name: 'bagF', on: 'k1', at: [0.05 * k.fat, -0.05], draw: tail(true) },
    { name: 'luffeF', on: 'k8', at: [d * 0.9, w(0.72) * 0.45], draw: fin(true) },
    ...chain('k', { n: N, len: k.len, on: 'krop', w, line: W, paint: (_t, v) => tone(v) }), ...hide, ...spots,
    { name: 'hale', on: 'k1', at: [0.05 * k.fat, 0], draw: tail(false) },
    { name: 'hoved', on: `k${N}`, at: [d * 0.72, 0], draw: head }, { name: 'oeje', on: 'hoved', at: [0.5 * h, -0.34 * h], free: 0.5, draw: eye },
    { name: 'luffe', on: 'k7', at: [d * 0.7, w(0.62) * 0.5], draw: fin(false) },
  ] };
  KINDS.set(def, k); return def;
}
export const SAEL = saelDef(MOR), SAELUNGE = saelDef(UNGE);
/** lig: flat on its belly. op: chest up, looking up. hop: the way a seal gets along on land; fase from x, one hop for every 2 pi. hoved: turns the head (negative: up). hale: 0..1, tail drawn in. */
export function moveSael(p: Puppet, s: { pose: 'lig' | 'op' | 'hop'; now: number; fase?: number; hoved?: number; hale?: number; kig?: number }) {
  const k = KINDS.get(p.def) ?? MOR, d = k.len / N, w = wide(k), f = s.fase ?? 0, hop = s.pose === 'hop' ? 1 : 0, up = s.kig ?? (s.pose === 'op' ? 1 : 0), now = s.now, h = s.hale ?? 0, breath = Math.sin(now * 1.5);
  // The way every piece points, seen from outside; the joints are the steps between them. Negative is up.
  const way = (i: number) => { const t = (i - 0.5) / N, belly = -Math.atan((w(i / N) - w((i - 1) / N)) / d); return belly - 0.95 * up * smooth(0.5, 0.82, t) - 0.3 * smooth(0.78, 1, t) * (1 - up) - hop * (0.3 * Math.sin(f - 1) * Math.cos(Math.PI * t) + 0.5 * smooth(0.55, 0.9, t) * (0.8 + 0.4 * Math.sin(f))) + (0.34 + 0.55 * h) * (1 - smooth(0, 0.3, t)) * (1 - hop * 0.5); };
  const a = [0]; for (let i = 1; i <= N; i++) a.push(way(i));
  curl(p, 'k', N, (_t, i) => a[i]! - a[i - 1]!);
  let y = 0; for (let i = 1; i <= Math.round(N * 0.45); i++) y += Math.sin(a[i]!) * d;
  const j = (n: string) => p.joint(n); j('krop').y = -w(0.45) - y - hop * 0.22 * k.fat * (1 + Math.sin(f)); j('krop').r = 0; 
  j('hoved').r = -a[N]! + (s.hoved ?? 0) - 0.16 * up + 0.05 * Math.sin(now * 0.7) + 0.03 * breath - hop * 0.12 * Math.sin(f);
  j('luffe').r = -a[7]! + 0.55 * (1 - up) * (1 - hop) + 0.1 * up - hop * 0.7 * Math.sin(f) + 0.5 * (1 - hop) * (1 - up); j('luffeF').r = -a[8]! + 0.35 * (1 - up) - hop * 0.7 * Math.sin(f) - 0.1 * up; for (const n of ['luffe', 'luffeF']) j(n).sy = 1 + 0.25 * up;
  j('hale').r = -0.25 - 0.3 * h + 0.06 * Math.sin(now * 1.1) + hop * 0.3 * Math.sin(f + 1); j('bagF').r = 0.05 - 0.2 * h + 0.05 * Math.sin(now * 1.1 + 1);
  j('oeje').sy = (now % 4.7) > 4.55 ? 0.1 : 1;
}
