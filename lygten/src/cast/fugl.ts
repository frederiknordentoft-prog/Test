// The bird: grey as a stone, eyes and all, until the lantern has looked at it long enough. About 1.3 tern long, feet at 0,0, looking right.
import { clamp, smooth } from '../core/math';
import { hex } from '../core/palette';
import { Mat, mix3, type LayerBuilder } from '../paper/builder';
import type { Pt } from '../paper/geom';
import { cut, ink, type PartDef, type Puppet, type PuppetDef } from '../stage/puppet';

const W = 0.03;
type Coat = { top: string; low: string; belly: string; tip: string; bar: string; beak: string };
const BLUE: Coat = { top: '#4FA6F0', low: '#1B4FB8', belly: '#CFE6F6', tip: '#16306E', bar: '#9AD4FF', beak: '#F0B048' }, GREY: Coat = { top: '#B4B5BB', low: '#84858E', belly: '#C9C9CC', tip: '#5F606A', bar: '#CDCDD2', beak: '#8F9098' };
const two = (name: string, on: string | undefined, at: [number, number], draw: (l: LayerBuilder, c: Coat) => void): PartDef[] => [{ name, on, at, draw: (l) => draw(l, GREY) }, { name: `${name}_b`, on: name, at: [0, 0], draw: (l) => draw(l, BLUE) }];
const grad = (a: string, b: string, k: (x: number, y: number) => number) => (x: number, y: number) => mix3(hex(a), hex(b), clamp(k(x, y), 0, 1));

/** A wing that is folded out: the arm with its coverts, and the hand with the long feathers. Drawn to the left and up from the shoulder. */
const arm = (l: LayerBuilder, c: Coat) => {
  for (let i = 5; i >= 0; i--) { const x = -0.1 - i * 0.11; cut(l, [[x + 0.06, 0.02], [x - 0.07, 0.04], [x - 0.16 - 0.02 * i, 0.5 + 0.03 * i], [x - 0.07 - 0.02 * i, 0.6 + 0.03 * i], [x + 0.05, 0.42]], { paint: grad(c.low, c.tip, (_x, y) => y * 1.9 - 0.2), shade: null, step: 0.26, depth: 0.1 }, 0.016); }
  cut(l, [[0.14, 0.06], [0.06, -0.1], [-0.3, -0.13], [-0.72, -0.08], [-0.8, 0.05], [-0.62, 0.22], [-0.25, 0.25], [0.08, 0.2]], { paint: grad(c.top, c.low, (x, y) => 0.25 + y * 2 - x * 0.2), fill: 0.2, step: 0.1 }, W);
  ink(l, [[-0.7, 0.13], [-0.35, 0.17], [0.02, 0.12]], 0.03, { open: true, paint: c.bar });
};
const handed = (l: LayerBuilder, c: Coat) => {
  for (let i = 6; i >= 0; i--) { const a = 1.5 + i * 0.235, len = 0.62 + 0.09 * i, q = (u: number, v: number): Pt => [0.02 + Math.cos(a) * u - Math.sin(a) * v, 0.02 + Math.sin(a) * u + Math.cos(a) * v]; cut(l, [q(0, -0.05), q(len * 0.6, -0.085), q(len, -0.01), q(len * 0.9, 0.05), q(len * 0.5, 0.07), q(0, 0.05)], { paint: grad(c.low, c.tip, (x, y) => Math.hypot(x, y) * 1.5 - 0.35), shade: null, step: 0.28, depth: 0.1 }, 0.016); }
  cut(l, [[0.1, 0.02], [0.02, -0.1], [-0.28, -0.08], [-0.42, 0.02], [-0.25, 0.14], [0.02, 0.2]], { paint: grad(c.top, c.low, (_x, y) => 0.3 + y * 2), fill: 0.2, step: 0.1 }, W);
};
const EYE: Pt[] = [[-0.062, 0], [0, -0.066], [0.066, 0], [0, 0.062]];
export const FUGL: PuppetDef = { free: 0.38, shadow: 0.35, parts: [
  { name: 'krop', at: [0, -0.56] },
  ...two('armB', 'krop', [0.14, -0.2], arm), ...two('haandB', 'armB', [-0.72, -0.02], handed),
  ...[-0.06, 0.1].map((x, i): PartDef => ({ name: `ben${i}`, at: [x, -0.34], draw: (l) => { ink(l, [[0, 0], [0.02, 0.2], [0, 0.32]], 0.026, { open: true, paint: '#4A4A55', taper: false }); for (const t of [[-0.09, 0.335], [0.11, 0.335], [0.06, 0.345]] as const) ink(l, [[0, 0.3], [t[0] * 0.6, t[1] - 0.01], [t[0], t[1]]], 0.018, { open: true, paint: '#4A4A55' }); } })),
  ...two('hale', 'krop', [-0.42, 0.06], (l, c) => { for (const [d, k] of [[0.1, 0.9], [-0.06, 0.96], [0.02, 1]] as const) cut(l, [[0.08, -0.09], [-0.3 * k, -0.07 + d * 0.5], [-0.82 * k, -0.05 + d, 1], [-0.86 * k, 0.05 + d], [-0.78 * k, 0.1 + d, 1], [-0.3 * k, 0.1 + d * 0.5], [0.08, 0.09]], { paint: grad(c.low, c.tip, (x) => -x * 1.2), fill: 0.3, step: 0.14, depth: 0.1 }, 0.02); }),
  ...two('bug', 'krop', [0, 0], (l, c) => {
    cut(l, [[0.36, -0.36], [0.47, -0.14], [0.42, 0.1], [0.18, 0.27], [-0.12, 0.25], [-0.42, 0.12], [-0.52, 0.02], [-0.3, -0.18], [0.02, -0.38]], { paint: grad(c.top, c.belly, (x, y) => (y + 0.02 + x * 0.32) * 3.4), fill: 0.16, step: 0.1 }, W);
    for (let i = 0; i < 7; i++) { const x = 0.34 - i * 0.085, y = -0.02 + 0.05 * (i % 3) + 0.014 * i; ink(l, [[x - 0.03, y], [x, y + 0.03], [x + 0.03, y]], 0.008, { open: true, paint: c.low }); }
  }),
  ...two('vinge', 'krop', [0.16, -0.16], (l, c) => {
    for (const [k, d] of [[1, 0.06], [0.86, 0.1], [0.7, 0.13]] as const) cut(l, [[0, 0.02 + d], [-0.4 * k, 0.05 + d], [-0.86 * k, 0.16 + d * 0.6, 1], [-0.5 * k, 0.2 + d], [-0.1, 0.2 + d]], { paint: grad(c.low, c.tip, (x) => -x * 1.1), fill: 0.3, step: 0.14, depth: 0.1 }, 0.016);
    cut(l, [[0.14, 0.02], [0.04, -0.1], [-0.24, -0.05], [-0.46, 0.1], [-0.3, 0.22], [0.0, 0.26], [0.13, 0.16]], { paint: grad(c.top, c.low, (x, y) => 0.15 + y * 2.3 - x * 0.3), fill: 0.1 }, W * 0.85);
    ink(l, [[-0.36, 0.16], [-0.15, 0.2], [0.08, 0.17]], 0.024, { open: true, paint: c.bar });
  }),
  ...two('hoved', 'krop', [0.27, -0.34], (l, c) => {
    cut(l, [[0.2, -0.16, 1], [0.43, -0.07, 1], [0.2, 0.02, 1]], { paint: grad(c.beak, c.tip, (x) => (x - 0.25) * 2), fill: 0.1, step: 0.04 }, 0.02); ink(l, [[0.22, -0.07], [0.32, -0.075], [0.42, -0.07]], 0.01, { open: true });
    cut(l, [[-0.24, 0.06], [-0.26, -0.16], [-0.3, -0.4, 1], [-0.12, -0.32], [0.05, -0.32], [0.2, -0.22], [0.245, -0.07], [0.17, 0.08], [0.0, 0.16], [-0.16, 0.14]], { paint: grad(c.top, c.belly, (x, y) => (y - 0.02 + x * 0.24) * 5), fill: 0.16, step: 0.1 }, W);
    ink(l, [[0.23, -0.1], [0.1, -0.13], [-0.1, -0.1], [-0.2, -0.02]], 0.026, { open: true, paint: c.tip });
  }),
  { name: 'oeje', on: 'hoved', at: [0.075, -0.115], draw: (l) => { l.sheet(EYE, { paint: '#9A9BA2', mat: Mat.ink, shade: null, step: 0.02, depth: 0.1, line: 0 }); ink(l, EYE, 0.012, { step: 0.03, paint: '#55565F' }); } },
  { name: 'oeje_b', on: 'oeje', at: [0, 0], free: 0.8, draw: (l) => { l.sheet(EYE, { paint: '#11131F', mat: Mat.ink, shade: null, step: 0.02, depth: 0.1, line: 0 }); l.sheet([[0, -0.03], [0.02, -0.048], [0.04, -0.03], [0.02, -0.012]], { paint: '#FFFFFF', mat: Mat.ink, shade: null, step: 0.01, depth: 0, line: 0 }); } },
  ...two('armF', 'krop', [0.08, -0.16], arm), ...two('haandF', 'armF', [-0.72, -0.02], handed),
] };
const ALL = ['armB', 'haandB', 'hale', 'bug', 'vinge', 'hoved', 'armF', 'haandF'], FROM: Record<string, number> = { hoved: 0, bug: 0.25, vinge: 0.45, armB: 0.45, armF: 0.45, haandB: 0.55, haandF: 0.55, hale: 0.7 };
/** blaa 0..1: how far the blue has come, from its beak to its tail. flap: beats in radians (default: from now). liv: 0 as of stone. */
export function moveFugl(p: Puppet, s: { pose: 'sid' | 'flyv'; now: number; blaa?: number; flap?: number; liv?: number; ned?: number }) {
  const j = (n: string) => p.joint(n), b = s.blaa ?? 1, t = s.now, fly = s.pose === 'flyv', liv = s.liv ?? 1, up = Math.sin(s.flap ?? t * 15);
  for (const n of ALL) j(`${n}_b`).a = smooth(FROM[n]!, FROM[n]! + 0.3, b); j('oeje_b').a = smooth(0.0, 0.14, b);
  for (const n of ['armF', 'armB']) j(n).a = fly ? 1 : 0; j('vinge').a = fly ? 0 : 1; for (const n of ['ben0', 'ben1']) { j(n).r = fly ? 1.25 : 0; j(n).y = fly ? -0.12 : 0; j(n).sy = fly ? 0.7 : 1; }
  if (fly) {
    // Up with the wings half closed, down with them wide open.
    const fold = 0.55 * Math.max(0, Math.cos(s.flap ?? t * 15)); p.shadow = 0;
    j('krop').r = 0.05 + (s.ned ?? 0); j('krop').y = -0.1 * up; j('hoved').r = -0.1 - (s.ned ?? 0) * 0.6; j('hale').r = -0.08 * up;
    j('armF').r = 0.75 + 1.0 * up; j('haandF').r = 0.35 * up + fold; j('armF').sy = 1.06; j('armB').r = 1.05 + 0.95 * up; j('haandB').r = 0.35 * up + fold; j('armB').sx = j('armB').sy = 0.9;
  } else {
    const look = liv * (Math.floor(t * 1.3) % 3 - 1) * 0.16; j('krop').r = -0.3 + 0.01 * liv * Math.sin(t * 2.6); j('bug').sy = 1 + 0.02 * liv * Math.sin(t * 2.6); j('hoved').r = 0.28 + look; j('hale').r = 0.16 + 0.08 * liv * Math.sin(t * 5) * Math.max(0, Math.sin(t * 0.9)); j('vinge').r = 0.06;
  }
}
