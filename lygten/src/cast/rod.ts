// Rod's fingers: roots that creep. The face of the tree itself stands in 1b.
import { clamp, lerp } from '../core/math';
import { hex } from '../core/palette';
import { mix3 } from '../paper/builder';
import type { Pt } from '../paper/geom';
import { chain, curl, ink, type PartDef, type Puppet, type PuppetDef } from '../stage/puppet';

const LIT = hex('#C69A78'), MID = hex('#7B5C5C'), DARK = hex('#3B2F47');
export const FINGER_N = 14;
/** One finger: starts at 0,0 and runs to the right. knot: where along it the knob sits, 0 for none. */
export function finger(len: number, w: number, knot = 0.5, name = 'r'): PartDef[] {
  const wide = (t: number) => w * (1 - 0.8 * t ** 1.5) * (1 + 0.1 * Math.sin(t * 19)) + (knot ? w * 0.75 * Math.exp(-(((t - knot) / 0.055) ** 2)) : 0);
  return chain(name, { n: FINGER_N, len, w: wide, line: 0.045, paint: (t, v) => { const g = 0.5 + 0.5 * Math.sin(v * 7 + t * 9); return v < -0.1 ? mix3(MID, LIT, clamp(-v * 1.25, 0, 1) * (0.75 + 0.25 * g)) : mix3(MID, DARK, clamp(v * 1.2, 0, 1)); },
    more: (l, i, d, t0) => {
      const a = wide(t0 + 0.5 / FINGER_N);
      for (const k of [-0.35, 0.3]) ink(l, [[0, a * (k + 0.1 * Math.sin(i))], [d * 0.5, a * (k + 0.16 * Math.sin(i * 2.1))], [d, a * k]], 0.014, { open: true, paint: '#33283F' });
      if (knot && Math.abs(t0 + 0.5 / FINGER_N - knot) < 0.6 / FINGER_N) { const c: Pt[] = [[d * 0.5 - a * 0.5, 0], [d * 0.5, -a * 0.48], [d * 0.5 + a * 0.5, 0], [d * 0.5, a * 0.48]]; l.sheet(c, { paint: '#2A2138', shade: null, step: 0.05, depth: 0.2, line: 0 }); ink(l, c, 0.02, { paint: '#D2A584' }); ink(l, [[d * 0.5 - a * 0.2, 0], [d * 0.5 + a * 0.05, -a * 0.18], [d * 0.5 + a * 0.24, a * 0.02]], 0.018, { open: true, paint: '#D2A584' }); }
    } });
}
export const rootDef = (len: number, w: number, knot = 0.5): PuppetDef => ({ parts: finger(len, w, knot), free: 0.2 });
/** Turn every joint of a finger. */
export const bend = (p: Puppet, f: (t: number) => number, name = 'r') => curl(p, name, FINGER_N, f);
export const mixBend = (a: (t: number) => number, b: (t: number) => number, k: number) => (t: number) => lerp(a(t), b(t), k);
