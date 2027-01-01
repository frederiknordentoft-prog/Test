// The fox and its cub: rust, a white bib, black stockings. The grown one is about 2.5 tern high, the cub 1.5. Feet on 0,0, looking right.
import { clamp } from '../core/math';
import { hex } from '../core/palette';
import { Mat, mix3, type LayerBuilder, type Paint } from '../paper/builder';
import type { Pt } from '../paper/geom';
import { chain, curl, cut, ink, LIFT, type PartDef, type Puppet, type PuppetDef } from '../stage/puppet';

const RUST = hex('#EE8C48'), RED = hex('#C4512C'), DEEP = hex('#7E2F2A'), CREAM = hex('#FBEFDC'), GREY = hex('#CDB6AA'), SOCK = '#2B2231', SOCK2 = '#1E1925', HAIR = '#8A3326';
const W = 0.034;
type Build = { b: number; h: number; leg: number; tail: number; snout: number; ear: number; w: number };
const OLD: Build = { b: 1, h: 1, leg: 1, tail: 1, snout: 1, ear: 1, w: 1 }, YOUNG: Build = { b: 0.54, h: 0.88, leg: 0.52, tail: 0.46, snout: 0.5, ear: 0.84, w: 0.84 };
/** A line of the pen in a colour that waits for the lantern like everything else. */
const pen = (l: LayerBuilder, p: Pt[], w: number, paint: string) => l.strip(p, (t) => w * Math.sin(Math.PI * Math.min(0.95, 0.1 + t * 0.85)) ** 0.6, { paint, mat: Mat.sheet, line: 0, shade: null, step: 0.05 });
const fur = (b: number): Paint => (x, y) => { const k = clamp(0.45 + (y / b) * 1.15 - (x / b) * 0.12, 0, 1); return k < 0.6 ? mix3(RUST, RED, k / 0.6) : mix3(RED, DEEP, (k - 0.6) / 0.55); };
const cream = (b: number): Paint => (_x, y) => mix3(CREAM, GREY, clamp(0.35 + (y / b) * 0.9, 0, 1));
/** Short strokes of the pen, the way the fur lies. */
const ticks = (l: LayerBuilder, b: number, at: readonly (readonly [number, number, number, number])[], paint = HAIR) => { for (const [x, y, dx, dy] of at) pen(l, [[x * b, y * b], [(x + dx * 0.55) * b, (y + dy * 0.35) * b], [(x + dx) * b, (y + dy) * b]], 0.014, paint); };

function parts(o: Build): PartDef[] {
  const { b, h, leg: g } = o, S = (p: Pt[], k = b): Pt[] => p.map((q) => (q[2] ? [q[0] * k, q[1] * k, 1] : [q[0] * k, q[1] * k])), w = W * o.w, lw = b === 1 ? 1 : 0.7;
  const fore = (far: boolean): PartDef[] => { const n = far ? 3 : 4; return [
    { name: `fod${n}`, on: `ben${n}`, at: [0.02 * lw, 0.52 * g], draw: (l) => { ink(l, [[0, -0.04], [0.0, 0.24 * g], [0.015, 0.46 * g]], 0.083 * lw, { open: true, paint: far ? SOCK2 : SOCK, taper: false }); ink(l, [[-0.04, 0.475 * g], [0.07 * lw, 0.48 * g], [0.17 * lw, 0.487 * g]], 0.06 * lw, { open: true, paint: far ? SOCK2 : SOCK }); } },
    { name: `ben${n}`, at: [(far ? 0.86 : 0.66) * b, -1.0 * g], draw: (l) => { cut(l, S([[-0.2, -0.12], [0.1, -0.2], [0.19, 0.05], [0.12 * lw / b, 0.38 * g / b], [0.085 * lw / b, 0.56 * g / b, 1], [-0.085 * lw / b, 0.56 * g / b, 1], [-0.12 * lw / b, 0.3 * g / b]]), { paint: (_x, y) => mix3(far ? RED : mix3(RUST, RED, 0.35), y > 0.3 * g ? hex(SOCK) : far ? DEEP : RED, clamp(y / (0.55 * g), 0, 1)), fill: 0.14, shade: null, step: 0.06, line: far ? 0.4 : 0 }, 0); for (const c of far ? [] : [[[-0.17, 0.0], [-0.13 * lw / b, 0.3 * g / b], [-0.085 * lw / b, 0.56 * g / b]], [[0.19, 0.02], [0.12 * lw / b, 0.38 * g / b], [0.085 * lw / b, 0.56 * g / b]]] as Pt[][]) ink(l, S(c), w * 0.7, { open: true }); } }] ; };
  const hind = (far: boolean): PartDef[] => { const n = far ? 1 : 2; return [
    { name: `fod${n}`, on: `ben${n}`, at: [-0.16 * lw, 0.55 * g], draw: (l) => { ink(l, [[0.02, -0.06], [0.0, 0.2 * g], [0.06 * lw, 0.46 * g]], 0.083 * lw, { open: true, paint: far ? SOCK2 : SOCK, taper: false }); ink(l, [[0.0, 0.475 * g], [0.12 * lw, 0.48 * g], [0.23 * lw, 0.487 * g]], 0.06 * lw, { open: true, paint: far ? SOCK2 : SOCK }); } },
    { name: `ben${n}`, at: [(far ? -0.52 : -0.7) * b, -1.03 * g], draw: (l) => { cut(l, [[-0.24 * b, -0.18 * b], [0.06 * b, -0.3 * b], [0.3 * b, -0.06 * b], [0.2 * b, 0.26 * g], [-0.04 * lw, 0.44 * g], [-0.09 * lw, 0.62 * g, 1], [-0.25 * lw, 0.6 * g, 1], [-0.24 * lw, 0.4 * g], [-0.3 * b, 0.12 * g]], { paint: (_x, y) => mix3(far ? RED : mix3(RUST, RED, 0.25), y > 0.36 * g ? hex(SOCK) : far ? DEEP : RED, clamp(y / (0.58 * g), 0, 1)), fill: 0.14, shade: null, step: 0.06, line: far ? 0.4 : 0 }, 0); for (const c of far ? [] : [[[-0.27 * b, -0.1 * b], [-0.3 * b, 0.12 * g], [-0.24 * lw, 0.4 * g], [-0.25 * lw, 0.6 * g]], [[0.24 * b, -0.16 * b], [0.3 * b, 0.0 * b], [0.2 * b, 0.26 * g], [-0.04 * lw, 0.44 * g], [-0.09 * lw, 0.62 * g]]] as Pt[][]) ink(l, c, w * 0.7, { open: true }); } }]; };
  const ear = (far: boolean): PartDef => ({ name: far ? 'oere1' : 'oere2', on: 'hoved', at: [(far ? 0.17 : -0.1) * h, (far ? -0.4 : -0.36) * h], draw: (l) => {
    const k = h * o.ear, c = S([[-0.17, 0.1, 1], [-0.17, -0.22], [-0.05, -0.62, 1], [0.13, -0.3], [0.2, 0.08, 1]], k);
    cut(l, c, { paint: (_x, y) => mix3(hex(SOCK), far ? RED : RUST, clamp(1.35 + (y / k) * 1.9, 0, 1)), shade: null, step: 0.05, fill: 0.1 }, w);
    if (!far) { l.sheet(S([[-0.07, 0.04, 1], [-0.08, -0.2], [-0.035, -0.42, 1], [0.07, -0.2], [0.11, 0.04, 1]], k), { paint: (_x, y) => mix3(hex('#5A2E38'), hex('#D9A58E'), clamp(1 + (y / k) * 2, 0, 1)), shade: null, step: 0.05, depth: 0.1, line: 0 }); ink(l, S([[-0.06, 0.02], [-0.02, -0.12], [-0.025, -0.24]], k), 0.014, { open: true, paint: '#F4E4CE' }); }
  } });
  const tail = (t: number) => o.tail * (0.075 + 0.25 * Math.sin(Math.PI * Math.min(1, t * 0.98 + 0.02) ** 1.25) ** 0.85 * (1 - 0.25 * t)) * (1 + 0.06 * Math.sin(t * 31));
  return [
    { name: 'krop', at: [0, -1.18 * (b === 1 ? 1 : 0.58)] },
    ...chain('hale', { n: 10, len: 1.9 * o.tail, on: 'krop', at: [-0.82 * b, -0.14 * b], w: tail, line: w, paint: (t, v) => { const c = v < -0.1 ? mix3(RED, RUST, clamp(-v, 0, 1)) : mix3(RED, DEEP, clamp(v * 0.9, 0, 1)); return t > 0.8 ? mix3(CREAM, GREY, clamp(0.4 + v * 0.6, 0, 1)) : t > 0.68 ? mix3(c, hex('#3A2230'), clamp((t - 0.68) * 7, 0, 0.75)) : c; },
      more: (l, i, d, t) => { const a = tail(t); if (i > 1 && i < 9) for (const k of [-0.5, 0.05, 0.5]) pen(l, [[0, a * k], [d * 0.5, a * (k + 0.1)], [d * 0.95, a * (k + 0.04)]], 0.013, i > 7 ? '#B79C90' : HAIR); } }),
    ...hind(true), ...fore(true),
    { name: 'hals', on: 'krop', at: [0.7 * b, -0.24 * b], draw: (l) => cut(l, [[-0.42 * b, -0.14 * b], [-0.02 * b, -0.5 * b], [0.22 * b, -0.82 * b], [0.66 * b, -0.72 * b], [0.6 * b, -0.3 * b], [0.44 * b, 0.12 * b], [0.1 * b, 0.34 * b], [-0.3 * b, 0.2 * b]], { paint: fur(b), fill: 0.16, shade: null, step: 0.07 }, w) },
    { name: 'bug', on: 'krop', at: [0, 0], draw: (l) => {
      cut(l, S([[-0.98, -0.08], [-0.84, -0.36], [-0.4, -0.45], [0.1, -0.4], [0.55, -0.5], [0.86, -0.4], [1.0, -0.08], [0.86, 0.26], [0.45, 0.38], [0.05, 0.26], [-0.35, 0.16], [-0.72, 0.28], [-0.94, 0.16]]), { paint: fur(b), fill: 0.14, shade: LIFT }, w);
      // Where the neck meets the back no line: the same fur runs over it.
      l.sheet(S([[0.3, -0.36], [0.55, -0.62], [0.98, -0.62], [1.02, -0.2], [0.9, 0.12], [0.5, 0.16], [0.3, -0.05]]), { paint: fur(b), shade: null, line: 0, step: 0.07, depth: 0.24, fill: 0.12 });
      ticks(l, b, [[-0.62, -0.26, 0.2, 0.02], [-0.34, -0.32, 0.2, 0.02], [-0.06, -0.28, 0.2, 0.01], [-0.48, -0.12, 0.19, 0.04], [-0.18, -0.14, 0.2, 0.03], [0.14, -0.2, 0.2, 0.04], [0.06, 0.02, 0.2, 0.07], [-0.24, 0.02, 0.18, 0.05]]);
    } },
    { name: 'bryst', on: 'hals', at: [0, 0], draw: (l) => {
      const c = S([[0.62, -0.62, 1], [0.66, -0.38], [0.56, -0.1], [0.47, 0.12, 1], [0.4, 0.06], [0.33, 0.3, 1], [0.25, 0.18], [0.14, 0.4, 1], [0.1, 0.12], [0.16, -0.14], [0.3, -0.4]]);
      l.sheet(c, { paint: cream(b), shade: null, step: 0.05, fill: 0.14, depth: 0.24, line: 0.3 }); ink(l, S([[0.66, -0.5], [0.66, -0.34], [0.56, -0.08], [0.47, 0.13]]), w * 0.85, { open: true }); ink(l, S([[0.47, 0.13], [0.4, 0.06], [0.33, 0.31], [0.25, 0.18], [0.14, 0.41]]), 0.018, { open: true });
      ticks(l, b, [[0.42, -0.34, 0.05, 0.16], [0.34, -0.12, 0.03, 0.16], [0.48, -0.1, 0.0, 0.14], [0.24, 0.02, 0.0, 0.16]], '#B59A8C');
    } },
    ...hind(false), ...fore(false),
    ear(true),
    { name: 'hoved', on: 'hals', at: [0.46 * b, -0.72 * b] },
    { name: 'kaebe', on: 'hoved', at: [0.2 * h, 0.06 * h], draw: (l) => cut(l, S([[-0.1, -0.02], [0.3 * o.snout, 0.0], [0.62 * o.snout, -0.01], [0.6 * o.snout, 0.055], [0.3 * o.snout, 0.13], [0, 0.14]], h), { paint: cream(h), shade: null, step: 0.05 }, w * 0.8) },
    { name: 'gab', on: 'kaebe', at: [0, 0], draw: (l) => l.sheet(S([[0, -0.06], [0.3 * o.snout, -0.06], [0.52 * o.snout, -0.01], [0.3 * o.snout, 0.05], [0.02, 0.05]], h), { paint: '#8E3A3E', shade: null, step: 0.05, depth: 0.1, line: 0 }) },
    { name: 'kranie', on: 'hoved', at: [0, 0], draw: (l) => {
      const n = o.snout, c = S([[-0.32, 0.02], [-0.34, -0.24], [-0.16, -0.45], [0.12, -0.49], [0.32, -0.37], [0.2 + 0.28 * n, -0.2], [0.2 + 0.55 * n, -0.13], [0.2 + 0.73 * n, -0.07], [0.2 + 0.74 * n, 0.03], [0.2 + 0.5 * n, 0.08], [0.26, 0.13], [0.06, 0.3, 1], [-0.02, 0.2], [-0.18, 0.34, 1], [-0.22, 0.18], [-0.4, 0.2, 1]], h);
      cut(l, c, { paint: fur(h), fill: 0.1, step: 0.05 }, w);
      // The white of the cheek runs out along the muzzle.
      l.sheet(S([[-0.33, 0.13, 1], [-0.16, 0.02], [0.05, -0.02], [0.26, -0.07], [0.2 + 0.4 * n, -0.06], [0.2 + 0.68 * n, -0.0], [0.2 + 0.5 * n, 0.06], [0.25, 0.11], [0.06, 0.265, 1], [-0.02, 0.17], [-0.16, 0.3, 1], [-0.2, 0.14]], h), { paint: cream(h), shade: null, step: 0.05, depth: 0.1, line: 0 });
      ink(l, S([[0.24, 0.085], [0.2 + 0.4 * n, 0.045], [0.2 + 0.7 * n, 0.0]], h), 0.014, { open: true });
      l.sheet(S([[0.2 + 0.64 * n, -0.07], [0.2 + 0.74 * n, -0.11], [0.2 + 0.82 * n, -0.05], [0.2 + 0.76 * n, 0.025], [0.2 + 0.68 * n, -0.0]], h), { paint: '#1E1925', mat: Mat.ink, shade: null, step: 0.03, depth: 0.1, line: 0 });
      ticks(l, h, [[-0.14, -0.32, -0.1, 0.1], [0.02, -0.38, -0.1, 0.08], [-0.2, -0.16, -0.1, 0.1], [-0.02, 0.1, -0.1, 0.06], [-0.1, 0.18, -0.1, 0.03]]);
      for (const k of [0, 1, 2]) ink(l, S([[0.2 + 0.46 * n, 0.01 + 0.018 * k], [0.2 + 0.3 * n, 0.05 + 0.05 * k], [0.2 + 0.1 * n, 0.07 + 0.09 * k]], h), 0.007, { open: true, paint: '#5A4048' });
    } },
    ear(false),
    { name: 'oeje', on: 'hoved', at: [0.24 * h, -0.19 * h], free: 0.9, draw: (l) => {
      const k = h * (b === 1 ? 1 : 1.32), c = S([[-0.12, -0.015, 1], [-0.02, -0.09], [0.08, -0.05], [0.13, 0.045, 1], [0.03, 0.05]], k);
      ink(l, S([[0.1, 0.03], [0.19, 0.09], [0.3, 0.1]], k), 0.022, { open: true }); l.sheet(c, { paint: '#F7C04A', mat: Mat.ink, shade: null, step: 0.03, depth: 0.1 }); ink(l, c, 0.022, { step: 0.03 }); ink(l, S([[0.03, -0.065], [0.035, -0.01], [0.03, 0.045]], k), 0.03 * (b === 1 ? 1 : 1.3), { open: true, paint: '#1B1622', step: 0.02 });
      l.sheet(S([[0.0, -0.045], [0.02, -0.065], [0.04, -0.045], [0.02, -0.025]], k), { paint: '#FFFFFF', mat: Mat.ink, shade: null, step: 0.02, depth: 0, line: 0 });
    } },
    { name: 'lukket', on: 'hoved', at: [0.24 * h, -0.17 * h], draw: (l) => ink(l, S([[-0.12, -0.03], [0, 0.03], [0.13, 0.03]], h), 0.024, { open: true }) },
    { name: 'tunge', on: 'hoved', at: [(0.2 + 0.42 * o.snout) * h, 0.06 * h], draw: (l) => cut(l, S([[-0.06, -0.02], [0.08, -0.04], [0.2, 0.06], [0.22, 0.2], [0.13, 0.24], [0.04, 0.12]], h), { paint: '#E58A86', shade: null, step: 0.04 }, 0.016) },
    // Bog on the cub; fades when it is washed.
    ...(b === 1 ? [] : [{ name: 'mudder1', on: 'krop', at: [0, 0] as [number, number], draw: (l: LayerBuilder) => { mud(l, S([[-0.9, -0.2], [-0.5, -0.05], [-0.1, -0.16], [0.3, -0.02], [0.7, -0.12], [0.84, 0.16], [0.62, 0.3], [0.5, 0.52, 1], [0.38, 0.3], [0.1, 0.24], [0.0, 0.44, 1], [-0.14, 0.18], [-0.5, 0.2], [-0.62, 0.48, 1], [-0.76, 0.24], [-0.94, 0.08]])); mud(l, S([[-0.5, -0.38], [-0.3, -0.42], [-0.16, -0.34], [-0.3, -0.26], [-0.34, -0.12, 1], [-0.42, -0.26]])); } },
      { name: 'mudder2', on: 'hoved', at: [0, 0] as [number, number], draw: (l: LayerBuilder) => { mud(l, S([[-0.3, -0.26], [-0.12, -0.4], [0.06, -0.36], [0.02, -0.2], [-0.06, -0.06, 1], [-0.12, -0.18], [-0.24, 0.0, 1]], h)); mud(l, S([[0.38, -0.12], [0.52, -0.08], [0.5, 0.0], [0.42, 0.1, 1], [0.36, -0.01]], h)); } }]),
  ];
}
const mud = (l: LayerBuilder, p: Pt[]) => { l.sheet(p, { paint: (_x, y) => mix3(hex('#6B5A3C'), hex('#2F3326'), clamp(0.5 + y * 2, 0, 1)), shade: null, step: 0.04, depth: 0.24, line: 0.5 }); ink(l, p, 0.014, { step: 0.05, paint: '#23271E' }); };
export const RAEV: PuppetDef = { free: 0.34, shadow: 1.05, parts: parts(OLD) };
export const RAEVUNGE: PuppetDef = { free: 0.34, shadow: 0.55, parts: parts(YOUNG) };
/**
 * fase: where in its stride it is, radians (2 pi is one stride, about 2.6 tern for the grown one). kald 0..1: nose up, mouth open. slik 0..1: head down, tongue out; the licking follows `now`.
 * ned 0..1: ears back, head low. mudder 0..1: only the cub. ryst 0..1: it shivers.
 */
export function moveRaev(p: Puppet, s: { pose: 'staa' | 'gaa' | 'sid'; now: number; fase?: number; kald?: number; slik?: number; ned?: number; mudder?: number; ryst?: number; luk?: number }) {
  const cub = p.def === RAEVUNGE, b = cub ? YOUNG.b : 1, t = s.now, f = s.fase ?? 0, go = s.pose === 'gaa' ? 1 : 0, sit = s.pose === 'sid' ? 1 : 0, call = s.kald ?? 0, lick = s.slik ?? 0, low = s.ned ?? 0, j = (n: string) => p.joint(n), breath = Math.sin(t * 1.8);
  const beat = lick * Math.sin(t * 7), tremble = (s.ryst ?? 0) * Math.sin(t * 43) * 0.018 * b;
  j('krop').r = -0.62 * sit - 0.05 * call + 0.1 * lick * (1 - sit); j('krop').y = b * (0.16 * sit + 0.05 * low - 0.04 * go * Math.abs(Math.sin(f)) + 0.1 * low) + 0.01 * breath; j('krop').x = -0.06 * sit * b + tremble;
  j('bug').sy = 1 + 0.012 * breath; j('hals').r = 0.42 * sit - 0.34 * call + 0.62 * lick * (1 - 0.3 * sit) + 0.5 * low + 0.05 * go * Math.sin(f * 2) + 0.06 * beat;
  j('hoved').r = 0.2 * sit - 0.62 * call + 0.2 * lick - 0.28 * low + 0.03 * Math.sin(t * 0.9) - 0.04 * go * Math.sin(f * 2 + 0.6) + 0.16 * beat + (s.ryst ?? 0) * 0.03 * Math.sin(t * 37);
  j('kaebe').r = 0.5 * call + 0.16 * lick; j('gab').a = call > 0.05 || lick > 0.05 ? 1 : 0; j('tunge').a = lick > 0.05 ? 1 : 0; j('tunge').r = -0.35 * beat; j('tunge').sy = 0.75 + 0.25 * beat;
  const shut = Math.max((t % 4.7) > 4.55 ? 1 : 0, lick, call * 0.9, s.luk ?? 0) > 0.5; j('oeje').a = shut ? 0 : 1; j('lukket').a = shut ? 1 : 0;
  const twitch = Math.max(0, Math.sin(t * 0.7)) ** 30; j('oere2').r = -0.75 * low - 0.3 * call - 0.25 * lick + 0.25 * twitch; j('oere1').r = -0.6 * low - 0.25 * call - 0.15 * lick;
  // Legs: diagonal pairs, and the foot lifts on its way forward.
  const step = (n: string, o: number, hind: boolean) => { const a = f + o; j('ben' + n).r = go * 0.46 * Math.sin(a) * -1; j('fod' + n).r = go * (hind ? 0.55 : 0.7) * Math.max(0, Math.cos(a)) ** 1.4 * (hind ? 1 : 1); };
  step('2', 0, true); step('1', Math.PI, true); step('4', Math.PI + 0.5, false); step('3', 0.5, false);
  if (sit) { for (const n of ['1', '2']) { const g = cub ? YOUNG.leg : 1; j('ben' + n).r = -0.55; j('ben' + n).x = (n === '1' ? 0.12 : 0.2) * b; j('ben' + n).y = 0.5 * g; j('ben' + n).sx = 1.18; j('ben' + n).sy = 0.74; j('fod' + n).r = 0.55; j('fod' + n).sy = 0.24; j('fod' + n).sx = 1.5; } for (const n of ['3', '4']) { j('ben' + n).x = -0.2 * b; j('ben' + n).y = -0.06 * b; j('ben' + n).sy = 1.06; } }
  // The tail: hangs and turns up at the tip; around its feet when it sits.
  const at = Math.PI - (sit ? 0.5 : 0.55) + 0.25 * go - 0.35 * low - j('krop').r * (sit ? 1 : 0.7);
  curl(p, 'hale', 10, (q, i) => (i === 1 ? at + 0.05 * Math.sin(t * 1.1) : (sit ? (i < 7 ? 0.085 : 0.16) : 0.1 - 0.02 * i * (1 - low)) + (sit ? 0.012 : 0.035) * Math.sin(t * 1.5 - q * 3)));
  if (cub) { const m = s.mudder ?? 0; j('mudder1').a = m; j('mudder2').a = m; }
}
