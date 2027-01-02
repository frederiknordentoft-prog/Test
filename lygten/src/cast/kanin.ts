// A rabbit in the same pen as Nat: an animal, not a toy. About 1.9 tern to the tips of its ears, feet at 0,0, looking right.
import { clamp, lerp, smooth } from '../core/math';
import { hex } from '../core/palette';
import { Mat, mix3, type LayerBuilder } from '../paper/builder';
import type { Pt } from '../paper/geom';
import { cut, ink, LIFT, type PartDef, type Puppet, type PuppetDef } from '../stage/puppet';

const W = 0.034;
type Fur = { lit: string; mid: string; dark: string; ear: string; hair: string; line: string };
const WHITE: Fur = { lit: '#FFFCF4', mid: '#E9E2DD', dark: '#A9A0B6', ear: '#E5A7A0', hair: '#C2B8C4', line: '#8E869C' }, GREY: Fur = { lit: '#A6A6B0', mid: '#85858F', dark: '#55555F', ear: '#77757F', hair: '#6A6A75', line: '#4C4C57' };
/** Round fur: light above, in shadow below. */
const fur = (f: Fur, y0: number, y1: number, tilt = -0.12) => (x: number, y: number) => { const k = clamp((y - y0) / (y1 - y0) + x * tilt, 0, 1); return k < 0.5 ? mix3(hex(f.lit), hex(f.mid), k * 2) : mix3(hex(f.mid), hex(f.dark), k * 2 - 1); };
const hairs = (l: LayerBuilder, f: Fur, list: readonly (readonly [number, number, number])[], s = 0.13) => { for (const [x, y, a] of list) ink(l, [[x, y], [x - Math.cos(a) * s * 0.5, y - Math.sin(a) * s * 0.5 + 0.01], [x - Math.cos(a) * s, y - Math.sin(a) * s]], 0.01, { open: true, paint: f.hair }); };

const BODY: Pt[] = [[-0.66, 0.1], [-0.6, -0.24], [-0.34, -0.46], [0.0, -0.45], [0.3, -0.36], [0.5, -0.24], [0.56, 0.02], [0.42, 0.26], [0.1, 0.36], [-0.3, 0.38], [-0.56, 0.32]];
const body = (f: Fur) => (l: LayerBuilder) => { cut(l, BODY, { paint: fur(f, -0.5, 0.42), fill: 0.14, shade: LIFT }, W); hairs(l, f, [[-0.2, -0.33, 0.2], [0.02, -0.31, 0.25], [-0.36, -0.22, 0], [0.18, -0.18, 0.3], [0.34, 0.06, 1.0], [0.24, 0.16, 0.9], [0.4, -0.06, 1.1]]); };
const thigh = (f: Fur) => (l: LayerBuilder) => { cut(l, [[-0.36, 0.1], [-0.32, -0.2], [-0.06, -0.34], [0.22, -0.22], [0.32, 0.04], [0.24, 0.26], [0.0, 0.34], [-0.26, 0.28]], { paint: fur(f, -0.34, 0.4), fill: 0.14, shade: null }, W * 0.85); hairs(l, f, [[0.12, -0.12, 0.5], [0.02, 0.04, 0.3], [-0.12, -0.16, 0.2]]); };
const foot = (f: Fur) => (l: LayerBuilder) => { cut(l, [[-0.14, -0.06], [0.1, -0.13], [0.42, -0.08], [0.55, 0.01], [0.48, 0.07], [0.1, 0.08], [-0.14, 0.06]], { paint: fur(f, -0.14, 0.12), shade: null, step: 0.05 }, W * 0.85); for (const x of [0.39, 0.46]) ink(l, [[x, -0.01], [x + 0.02, 0.05]], 0.011, { open: true }); };
const paw = (f: Fur) => (l: LayerBuilder) => { cut(l, [[-0.11, -0.05], [0.1, -0.06], [0.085, 0.24], [0.16, 0.36], [0.14, 0.44], [-0.05, 0.45], [-0.07, 0.24]], { paint: fur(f, -0.1, 0.5), shade: null, step: 0.05 }, W * 0.85); ink(l, [[0.075, 0.39], [0.08, 0.44]], 0.01, { open: true }); };
const tail = (f: Fur) => (l: LayerBuilder) => cut(l, [[0.08, 0.1], [0.05, -0.1], [-0.08, -0.2, 1], [-0.12, -0.11], [-0.25, -0.1, 1], [-0.2, 0.0], [-0.27, 0.08, 1], [-0.12, 0.12]], { paint: fur(f, -0.2, 0.3), shade: null, step: 0.05 }, W * 0.8);
const ear = (f: Fur, far: boolean) => (l: LayerBuilder) => {
  cut(l, [[-0.07, 0.06], [-0.14, -0.3], [-0.13, -0.66], [-0.02, -0.93, 1], [0.1, -0.66], [0.12, -0.3], [0.07, 0.06]], { paint: fur(f, -1.2, far ? -0.1 : 0.5, 0.5), shade: null, step: 0.06 }, W * 0.9);
  l.strip([[0.012, -0.08], [0.0, -0.4], [-0.01, -0.8]], (t) => 0.058 * Math.sin(Math.PI * clamp(0.14 + 0.82 * t, 0, 1)) ** 0.7, { paint: (_x, y) => mix3(hex(f.ear), hex(f.dark), clamp(1 + y * 1.1, 0, 1) * 0.5 + (far ? 0.25 : 0)), mat: Mat.sheet, line: 0, shade: null, step: 0.08 });
};
const head = (f: Fur) => (l: LayerBuilder) => {
  cut(l, [[-0.28, 0.02], [-0.24, -0.24], [-0.03, -0.37], [0.2, -0.3], [0.38, -0.12], [0.46, 0.02], [0.42, 0.13], [0.26, 0.19], [0.06, 0.24], [-0.17, 0.2]], { paint: fur(f, -0.36, 0.34, -0.35), fill: 0.1, shade: LIFT, step: 0.055 }, W);
  l.sheet([[0.4, -0.025], [0.465, 0.0], [0.45, 0.05], [0.405, 0.035]], { paint: f.ear, shade: null, step: 0.02, depth: 0, line: 0 }); ink(l, [[0.425, 0.05], [0.4, 0.1], [0.33, 0.115]], 0.011, { open: true, paint: f.line });
  ink(l, [[0.0, 0.06], [0.08, 0.12], [0.2, 0.12]], 0.009, { open: true, paint: f.hair }); for (const k of [0, 1, 2]) ink(l, [[0.35, 0.05 + 0.02 * k], [0.52, 0.03 + 0.055 * k], [0.7, 0.0 + 0.1 * k]], 0.0075, { open: true, paint: f.line });
};
const eye = (l: LayerBuilder) => { l.strip([[0.08, -0.1], [0.13, -0.11], [0.19, -0.095]], (t) => 0.066 * Math.sin(Math.PI * clamp(0.16 + 0.68 * t, 0, 1)), { paint: '#241B2A', mat: Mat.ink, shade: null, step: 0.02 }); ink(l, [[0.02, -0.08], [0.1, -0.185], [0.22, -0.13]], 0.013, { open: true }); l.strip([[0.14, -0.14], [0.165, -0.135]], () => 0.014, { paint: '#FFFFFF', mat: Mat.ink, shade: null, step: 0.02 }); };
/** White fur, and the same piece in grey on top of it: how grey it is, is how solid that is. */
const both = (name: string, on: string | undefined, at: [number, number], draw: (f: Fur) => (l: LayerBuilder) => void): PartDef[] => [{ name, on, at, draw: draw(WHITE) }, { name: name + '_g', on: name, at: [0, 0], draw: draw(GREY) }];
const TWICE = ['hale', 'oereB', 'fodB', 'poteB', 'bug', 'pote', 'laar', 'fod', 'hoved', 'oere'];
export const KANIN: PuppetDef = {
  free: 0.34, shadow: 0.55,
  parts: [
    { name: 'krop', at: [0, -0.42] },
    ...both('hale', 'krop', [-0.62, 0.0], tail), ...both('oereB', 'nakke', [-0.02, -0.26], (f) => ear(f, true)), ...both('fodB', undefined, [-0.24, -0.08], foot), ...both('poteB', 'krop', [0.42, 0.0], paw),
    { name: 'nakke', on: 'krop', at: [0.5, -0.34] },
    ...both('pote', 'krop', [0.3, 0.02], paw), ...both('bug', 'krop', [0, 0], body), ...both('laar', 'krop', [-0.3, 0.1], thigh), ...both('fod', undefined, [-0.34, -0.06], foot),
    ...both('oere', 'nakke', [-0.1, -0.24], (f) => ear(f, false)), ...both('hoved', 'nakke', [0, 0], head), { name: 'oeje', on: 'hoved', at: [0, 0], free: 0.7, draw: eye },
  ],
};
export type KaninPose = 'sid' | 'hop' | 'lyt' | 'ryst';
/** A pure function. fase: where it is in its leap, in radians (default: from p.x, so that it leaps 2.6 tern at a time). `hop` lifts it off the ground by itself. */
export function moveKanin(p: Puppet, s: { pose: KaninPose; now: number; graa?: number; fase?: number }) {
  const j = (n: string) => p.joint(n), t = s.now + (p.name.charCodeAt(p.name.length - 1) % 7) * 1.37, grey = clamp(s.graa ?? 0, 0, 1), nose = 0.012 * Math.sin(t * 11) * (Math.sin(t * 0.9) > 0 ? 1 : 0.2);
  for (const n of TWICE) j(n + '_g').a = grey;
  j('oeje').sy = t % 4.7 > 4.56 ? 0.15 : 1;
  const set = (n: string, r: number, x = 0, y = 0) => { const q = j(n); q.r = r; q.x = x; q.y = y; };
  if (s.pose === 'hop') {
    const f = s.fase ?? (p.x * p.flip * Math.PI * 2) / 2.6, u = Math.sin(f), up = Math.max(0, u) ** 0.8, c = Math.cos(f), fl = smooth(-0.6, 0.6, c), d = (a: number, b: number) => lerp(b, a, fl); // the legs change over while it hangs in the air
    set('krop', -0.3 * c * up + 0.06, 0, -0.62 * up + 0.05 * (1 - up)); j('bug').sx = 1 + 0.16 * up; j('bug').sy = 1 - 0.08 * up;
    set('laar', 0.5 * up * d(1, -0.4)); const back = d(1.15, -0.5) * up, bx = d(-0.36, 0.42) * up, by = -0.62 * up + d(-0.02, 0.05) * up;
    set('fod', back, bx, by); set('fodB', back * 0.9, bx - 0.05, by - 0.03); set('pote', d(-1.15, 0.35) * up, 0.08, 0); set('poteB', d(-1.35, 0.1) * up, 0.06, 0);
    set('nakke', 0.3 * c * up, 0.02, 0.06); set('oere', -1.05 * up - 0.45 - 0.25 * c, 0, 0); set('oereB', -0.9 * up - 0.35 - 0.25 * c, 0, 0); set('hale', -0.3 * up); return;
  }
  const sit = s.pose === 'sid' ? 1 : 0, hark = s.pose === 'lyt' ? 1 : 0, fear = s.pose === 'ryst' ? 1 : 0, br = Math.sin(t * 2.6), jit = fear * 0.014 * Math.sin(t * 17);
  set('krop', -0.24 * sit - 0.62 * hark + 0.03 * fear, 0.02 * hark + jit, -0.02 * sit - 0.1 * hark + 0.06 * fear + 0.006 * br); j('bug').sy = 1 + 0.012 * br - 0.02 * fear; j('bug').sx = 1;
  set('laar', 0.24 * sit + 0.5 * hark, 0, 0); set('fod', 0, 0.02, 0); set('fodB', 0, 0.06, 0);
  const pr = 0.24 * sit + 0.62 * hark - 0.1 * fear; set('pote', pr + 0.1 * hark, 0.02, 0.02 * sit - 0.06 * fear); set('poteB', pr - 0.1, 0, -0.01 - 0.06 * fear); if (hark) { j('pote').r = -0.3 + 0.04 * br; j('poteB').r = -0.5; }
  set('nakke', 0.2 * sit + 0.5 * hark + 0.1 * fear + nose, -0.04 * fear, 0.14 * fear + 0.02 * sit);
  const flick = Math.max(0, Math.sin(t * 1.3)) ** 30 * 0.5; set('oere', -0.42 * sit + 0.06 * hark - 1.5 * fear - flick, 0, 0.02 * fear); set('oereB', -0.2 * sit + 0.28 * hark - 1.3 * fear + jit * 2, 0, 0); set('hale', jit * 3);
  j('oeje').sx = j('oeje').sy = (1 + 0.16 * fear) * (fear ? 1 : j('oeje').sy);
}
