// The three kittens, in the same pen as Nat: a big head, short legs, a tail like a wet brush. About 1.3 tern high, looking right, feet at 0,0.
import { clamp } from '../core/math';
import { hex, type RGB } from '../core/palette';
import { Mat, mix3, type LayerBuilder, type Paint } from '../paper/builder';
import type { Pt } from '../paper/geom';
import { chain, curl, cut, ink, LIFT, type PartDef, type Puppet, type PuppetDef } from '../stage/puppet';

/** The same drawing without its colours: whatever is painted comes out as a tone of grey. Lays the strokes on l itself. lo, hi: the darkest and the lightest. */
export function greyed(l: LayerBuilder, lo = 0.12, hi = 0.94, tint: RGB = [0.97, 0.99, 1.06]): LayerBuilder {
  const g = (p: Paint): Paint => { const f = typeof p === 'function' ? p : ((c) => () => c)(hex(p)); return (x, y) => { const c = f(x, y), v = lo + (hi - lo) * (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11); return [clamp(v * tint[0], 0, 1), clamp(v * tint[1], 0, 1), clamp(v * tint[2], 0, 1)]; }; };
  return { sheet: (p: Parameters<LayerBuilder['sheet']>[0], s: Parameters<LayerBuilder['sheet']>[1]) => l.sheet(p, { ...s, paint: g(s.paint) }), strip: (p: Parameters<LayerBuilder['strip']>[0], w: (t: number) => number, s: Parameters<LayerBuilder['strip']>[2]) => l.strip(p, w, { ...s, paint: g(s.paint) }), glow: () => {}, beam: () => {} } as unknown as LayerBuilder;
}
/** Every piece twice: in colour, and grey on top of it. The grey ones are called `name`g and lie still on their own. */
export const withGrey = (parts: PartDef[]): PartDef[] => parts.flatMap((p) => (p.draw ? [p, { name: `${p.name}g`, on: p.name, at: [0, 0] as [number, number], free: p.free, draw: (l: LayerBuilder) => p.draw!(greyed(l)) }] : [p]));
export const setGrey = (p: Puppet, k: number) => { for (const q of p.def.parts) if (q.on === q.name.slice(0, -1) && q.name.endsWith('g')) p.joint(q.name).a = k; };

const W = 0.03, KINDS = {
  roed: { hi: '#F0A55E', lo: '#B4562B', leg: '#C96C36', leg2: '#96451F', mark: '#8C3D1E', belly: '#F7D9AE', eye: '#8FBF6A', nose: '#B4545A' },
  hvid: { hi: '#FBF6EA', lo: '#BDB3B8', leg: '#DDD5D2', leg2: '#A59BA6', mark: '#CFC6C6', belly: '#FFFFFF', eye: '#7FB4D8', nose: '#D98F92' },
  stribet: { hi: '#B9A583', lo: '#6B5A4E', leg: '#857260', leg2: '#574840', mark: '#33292C', belly: '#DBCBAE', eye: '#E0B04A', nose: '#A85F5C' },
};
export function killingDef(kind: 'roed' | 'hvid' | 'stribet'): PuppetDef {
  const C = KINDS[kind], striped = kind !== 'hvid', s0 = kind === 'hvid' ? 0 : kind === 'roed' ? 1 : 2;
  const fur = (k: number): Paint => (x, y) => mix3(hex(C.hi), hex(C.lo), clamp(k + y * 1.7 - x * 0.15, 0, 1));
  const leg = (dark: boolean, front: boolean) => (l: LayerBuilder) => {
    ink(l, [[0, -0.04], [0.012, 0.18], [0, 0.37]], 0.093, { open: true, taper: false }); ink(l, [[-0.03, 0.385], [0.05, 0.39], [0.1, 0.395]], 0.073, { open: true, taper: false });
    ink(l, [[0, -0.05], [0.012, 0.18], [0, 0.37]], 0.066, { open: true, paint: dark ? C.leg2 : C.leg, taper: false }); ink(l, [[-0.03, 0.385], [0.05, 0.39], [0.1, 0.395]], 0.047, { open: true, paint: kind === 'stribet' ? '#D8C7A8' : dark ? C.leg2 : C.leg, taper: false });
    if (striped) for (const y of front ? [0.1, 0.21] : [0.07, 0.17, 0.27]) ink(l, [[-0.06, y], [0.0, y + 0.02], [0.05, y - 0.005]], 0.014, { open: true, paint: C.mark });
  };
  const parts: PartDef[] = [
    { name: 'krop', at: [0, -0.56] },
    ...chain('hale', { n: 7, len: 0.86, on: 'krop', at: [-0.42, -0.08], w: (t) => 0.072 - 0.03 * t, paint: (t) => (striped && Math.sin(t * 26) > 0.35 ? hex(C.mark) : mix3(hex(C.leg), hex(C.hi), t * (kind === 'stribet' ? 0.2 : 0.7))), line: 0.026 }),
    { name: 'ben1', at: [-0.24, -0.4], draw: leg(true, false) }, { name: 'ben3', at: [0.36, -0.4], draw: leg(true, true) },
    { name: 'ben2', at: [-0.35, -0.4], draw: leg(false, false) }, { name: 'ben4', at: [0.25, -0.4], draw: leg(false, true) },
    { name: 'bug', on: 'krop', at: [0, 0], draw: (l) => {
      // Back with a little fluff standing up: it has been in the dark for long.
      const c: Pt[] = [[-0.52, 0.03], [-0.47, -0.14], [-0.36, -0.235], [-0.3, -0.27, 1], [-0.23, -0.25], [-0.16, -0.29, 1], [-0.08, -0.262], [0.02, -0.285, 1], [0.1, -0.25], [0.36, -0.2], [0.5, 0.0], [0.44, 0.17], [0.2, 0.245], [-0.16, 0.25], [-0.43, 0.2]];
      cut(l, c, { paint: fur(0.42), fill: 0.1, step: 0.05, shade: LIFT }, W);
      l.strip([[-0.3, 0.19], [0.0, 0.2], [0.34, 0.12]], (t) => 0.045 * Math.sin(Math.PI * (0.05 + 0.9 * t)), { paint: C.belly, mat: Mat.sheet, line: 0, shade: null, step: 0.07 });
      if (striped) for (let i = 0; i < 5; i++) { const x = -0.36 + i * 0.145; ink(l, [[x, -0.215], [x + 0.035, -0.1], [x + 0.015, 0.03 + 0.03 * (i % 2)]], s0 === 2 ? 0.026 : 0.018, { open: true, paint: C.mark }); }
      else for (let i = 0; i < 4; i++) ink(l, [[-0.34 + i * 0.16, -0.14], [-0.28 + i * 0.16, -0.11], [-0.22 + i * 0.16, -0.05]], 0.009, { open: true, paint: '#A59BA6' });
    } },
    { name: 'hoved', on: 'krop', at: [0.42, -0.24], draw: (l) => {
      const c: Pt[] = [[-0.33, 0.0], [-0.35, -0.17], [-0.37, -0.52, 1], [-0.15, -0.345], [0.1, -0.35], [0.33, -0.54, 1], [0.35, -0.16], [0.36, 0.02], [0.25, 0.18], [0.03, 0.245], [-0.22, 0.17]];
      cut(l, c, { paint: fur(0.36), fill: 0.1, step: 0.045, shade: LIFT }, W);
      for (const x of [-0.28, 0.26]) l.sheet([[x - 0.045, -0.33, 1], [x + (x < 0 ? -0.045 : 0.04), -0.45, 1], [x + 0.055, -0.33, 1]], { paint: '#C98A8C', shade: null, step: 0.04, depth: 0.1, line: 0 });
      l.sheet([[-0.1, 0.1], [0.02, 0.04], [0.13, 0.02], [0.23, 0.1], [0.19, 0.18], [0.05, 0.21], [-0.06, 0.18]], { paint: C.belly, shade: null, step: 0.05, depth: 0.1, line: 0 });
      if (striped) { for (const [x, d] of [[-0.08, -0.02], [0.01, 0], [0.1, 0.02]] as const) ink(l, [[x, -0.325], [x + d * 0.5, -0.2]], 0.017, { open: true, paint: C.mark }); for (const d of [-1, 1]) for (const k of [0, 1]) ink(l, [[0.02 + d * 0.33, -0.02 + k * 0.08], [0.02 + d * 0.22, 0.01 + k * 0.06]], 0.013, { open: true, paint: C.mark }); }
      l.sheet([[0.02, 0.055, 1], [0.1, 0.055, 1], [0.06, 0.1, 1]], { paint: C.nose, shade: null, step: 0.02, depth: 0, line: 0 });
      ink(l, [[-0.01, 0.145], [0.035, 0.155], [0.06, 0.115], [0.09, 0.155], [0.135, 0.14]], 0.009, { open: true, paint: '#3A2A30' });
      for (const s of [-1, 1]) for (const k of [0, 1]) ink(l, [[0.06 + s * 0.16, 0.1 + k * 0.03], [0.06 + s * 0.31, 0.075 + k * 0.06], [0.06 + s * 0.45, 0.06 + k * 0.09]], 0.007, { open: true, paint: kind === 'hvid' ? '#8E8792' : '#EFE2CF' });
    } },
    { name: 'oejne', on: 'hoved', at: [0.05, -0.06], free: 0.95, draw: (l) => { for (const x of [-0.15, 0.155]) { const c: Pt[] = [[x - 0.088, 0.01], [x - 0.01, -0.08], [x + 0.085, -0.01], [x + 0.005, 0.072]]; l.sheet(c, { paint: C.eye, mat: Mat.ink, shade: null, step: 0.03, depth: 0.1 }); ink(l, c, 0.013, { step: 0.03 }); ink(l, [[x, -0.055], [x + 0.002, 0], [x, 0.05]], 0.034, { open: true, paint: '#14141E', step: 0.02 }); l.sheet([[x + 0.012, -0.03], [x + 0.027, -0.045], [x + 0.042, -0.03], [x + 0.027, -0.015]], { paint: '#FFFFFF', mat: Mat.ink, shade: null, step: 0.02, depth: 0 }); } } },
  ];
  return { colour: true, free: 0.38, shadow: 0.42, parts: withGrey(parts) };
}
/** fase: how far into its step it is, radians. graa: 1 as it is in the mirror, 0 in its own fur. bid: teeth in something, 0..1. */
export function moveKilling(p: Puppet, s: { pose: 'staa' | 'gaa' | 'sid' | 'hop'; now: number; fase?: number; graa?: number; bid?: number }) {
  const t = s.now, own = p.def.parts.length * 0 + (p.name.charCodeAt(0) % 7) + (p.name.length % 5) * 1.3, j = (n: string) => p.joint(n), S = s.pose === 'sid' ? 1 : 0, H = s.pose === 'hop' ? 1 : 0, G = s.pose === 'gaa' ? 1 : 0, f = s.fase ?? 0, B = s.bid ?? 0;
  j('krop').r = -0.62 * S - 0.16 * H + 0.2 * B; j('krop').y = 0.07 * S - 0.03 * G * Math.abs(Math.sin(f)) + 0.008 * Math.sin(t * 2.3 + own) + 0.05 * B; j('krop').x = 0.05 * S;
  const swing = (o: number) => 0.62 * G * Math.sin(f + o);
  j('ben2').r = swing(0) - 0.9 * S + 1.05 * H; j('ben1').r = swing(Math.PI) - 0.9 * S + 0.85 * H; j('ben4').r = swing(Math.PI * 0.8) + 0.04 * S - 1.05 * H - 0.25 * B; j('ben3').r = swing(Math.PI * 1.8) - 0.1 * S - 0.85 * H - 0.25 * B;
  for (const b of ['ben1', 'ben2']) { j(b).y = 0.19 * S; j(b).sy = 1 - 0.22 * S + 0.12 * H; } for (const b of ['ben3', 'ben4']) { j(b).y = -0.11 * S; j(b).x = -0.1 * S; j(b).sy = 1 + 0.25 * S + 0.12 * H; }
  j('hoved').r = 0.56 * S + 0.07 * Math.sin(t * 0.9 + own) * (1 - G) - 0.12 * H + 0.3 * B + 0.1 * B * Math.sin(t * 15); j('hoved').y = 0.02 * G * Math.sin(f * 2); j('hoved').x = -0.05 * S + 0.08 * B;
  // Straight up when it goes, along the floor when it sits, out behind when it leaps.
  const up = Math.PI + 1.15 * (1 - S) * (1 - H) + 0.62 * S - 0.1 * H, bow = (0.1 + 0.05 * Math.sin(t * 1.9 + own)) * (1 - S) + 0.05 * S + 0.02 * H;
  curl(p, 'hale', 7, (q) => (q === 0 ? up + 0.1 * Math.sin(t * 1.6 + own) : bow + 0.07 * Math.sin(t * 1.9 - q * 3 + own)));
  j('oejne').sy = ((t + own) % 4.7) > 4.58 ? 0.1 : 1 - 0.5 * B; setGrey(p, s.graa ?? 0);
}
