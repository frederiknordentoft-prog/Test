// Nat: a black cat drawn the simple way, an oval, a round head and four straight legs. About 1.9 tern high, looking right.
import { lerp } from '../core/math';
import { hex } from '../core/palette';
import { Mat, mix3, type LayerBuilder } from '../paper/builder';
import type { Pt } from '../paper/geom';
import { chain, curl, cut, ink, LIFT, type Puppet, type PuppetDef } from '../stage/puppet';
import type { CatPose } from '../stage/set';

const W = 0.036;
/** Nat in fur of one's own choosing. stone: the grey, lifeless one; same joints, so moveNat moves it too. */
export function natDef(stone = false): PuppetDef {
const FUR2 = stone ? '#6C6C76' : '#1E1F2E', FUR1 = stone ? '#A9A9B2' : '#5C5F82', EYE = stone ? '#8D8D96' : '#FFD65A', LEG = stone ? '#77777F' : '#23243A', LEG2 = stone ? '#5E5E68' : '#191A27', TAIL = stone ? '#85858E' : '#2B2D46';
const leg = (dark: boolean) => (l: LayerBuilder) => { ink(l, [[0, -0.05], [0.015, 0.4], [0, 0.72]], 0.085, { open: true, paint: dark ? LEG2 : LEG, taper: false }); ink(l, [[-0.04, 0.745], [0.06, 0.75], [0.13, 0.755]], 0.06, { open: true, paint: dark ? LEG2 : LEG }); };
return {
  colour: true, free: 0.35, shadow: 0.72,
  parts: [
    { name: 'krop', at: [0, -0.98] },
    ...chain('hale', { n: 8, len: 1.5, on: 'krop', at: [-0.7, -0.12], w: (t) => 0.1 - 0.035 * t, paint: TAIL, edge: '#14141E', line: 0.03 }),
    { name: 'ben1', at: [-0.42, -0.76], draw: leg(true) }, { name: 'ben3', at: [0.56, -0.76], draw: leg(true) },
    { name: 'ben2', at: [-0.56, -0.76], draw: leg(false) }, { name: 'ben4', at: [0.42, -0.76], draw: leg(false) },
    { name: 'bug', on: 'krop', at: [0, 0], draw: (l) => {
      cut(l, [[-0.86, 0.02], [-0.72, -0.26], [-0.3, -0.37], [0.25, -0.36], [0.68, -0.28], [0.84, 0.02], [0.7, 0.28], [0.25, 0.37], [-0.3, 0.38], [-0.72, 0.29]], { paint: (x, y) => mix3(hex(FUR1), hex(FUR2), Math.min(1, Math.max(0, 0.55 + y * 1.3 - x * 0.2))), fill: 0.16, shade: LIFT }, W);
      for (let i = 0; i < 7; i++) { const x = -0.6 + i * 0.19; ink(l, [[x, -0.24 + 0.05 * Math.sin(i)], [x + 0.11, -0.2], [x + 0.2, -0.13]], 0.011, { open: true, paint: '#8288B0' }); }
    } },
    { name: 'hoved', on: 'krop', at: [0.74, -0.34], draw: (l) => {
      const c: Pt[] = [[-0.42, 0.0], [-0.44, -0.24], [-0.42, -0.68, 1], [-0.16, -0.44], [0.12, -0.45], [0.36, -0.7, 1], [0.42, -0.24], [0.43, 0.02], [0.26, 0.26], [0.0, 0.32], [-0.26, 0.25]];
      cut(l, c, { paint: (_x, y) => mix3(hex(FUR1), hex(FUR2), Math.min(1, Math.max(0, 0.45 + y * 1.1))), fill: 0.14, shade: LIFT }, W);
      for (const x of [-0.33, 0.29]) l.sheet([[x - 0.055, -0.43, 1], [x + (x < 0 ? -0.05 : 0.045), -0.6, 1], [x + 0.06, -0.43, 1]], { paint: '#A56A78', shade: null, step: 0.04, depth: 0.1, line: 0 });
      l.sheet([[0.02, 0.06, 1], [0.1, 0.06, 1], [0.06, 0.11, 1]], { paint: '#C98892', shade: null, step: 0.02, depth: 0, line: 0 });
      ink(l, [[-0.04, 0.17], [0.02, 0.19], [0.06, 0.13], [0.11, 0.19], [0.17, 0.165]], 0.011, { open: true, paint: '#8288B0' });
      for (const s of [-1, 1]) for (const k of [0, 1, 2]) ink(l, [[0.06 + s * 0.2, 0.1 + k * 0.035], [0.06 + s * 0.42, 0.06 + k * 0.06], [0.06 + s * 0.64, 0.02 + k * 0.1]], 0.0085, { open: true, paint: '#C9CCDF' });
    } },
    { name: 'oejne', on: 'hoved', at: [0.05, -0.1], free: 0.95, draw: (l) => { for (const x of [-0.19, 0.19]) { l.sheet([[x - 0.1, 0.01], [x - 0.01, -0.085], [x + 0.1, -0.015], [x + 0.01, 0.075]], { paint: EYE, mat: Mat.ink, shade: null, step: 0.03, depth: 0.1 }); ink(l, [[x, -0.07], [x + 0.002, 0], [x, 0.06]], 0.03, { open: true, paint: '#14141E', step: 0.02 }); } } },
  ],
};
}
export const NAT = natDef();
export function moveNat(p: Puppet, s: { pose: CatPose; now: number; dt: number; speed: number; snap?: boolean }) {
  const v = Math.abs(s.speed), walk = Math.min(1, v / 1.2), run = Math.min(1, Math.max(0, (v - 3) / 4)), m = p.mem, phase = (m.fase = (m.fase ?? 0) + s.speed * s.dt * lerp(3.1, 1.7, run)), j = (n: string) => p.joint(n);
  const sit = s.pose === 'sid' ? 1 : 0, lie = s.pose === 'lig' ? 1 : 0, arch = s.pose === 'hvaes' ? 1 : 0, low = s.pose === 'snig' ? 1 : 0, rate = s.snap ? 1 : 1 - Math.exp(-9 * s.dt);
  const g = (k: string, to: number) => (m[k] = s.snap || m[k] === undefined ? to : lerp(m[k]!, to, rate));
  const S = g('S', sit * (1 - walk)), L = g('L', lie * (1 - walk)), H = g('H', arch), D = g('D', low), U = g('U', s.pose === 'hop' ? 1 : 0), C = g('C', s.pose === 'baaret' ? 1 : 0), t = s.now;
  j('krop').r = -0.72 * S - 0.25 * U; j('krop').y = 0.06 * S + 0.52 * L + 0.24 * D - 0.1 * H - walk * 0.04 * Math.abs(Math.sin(phase)) + 0.012 * Math.sin(t * 1.7); j('krop').x = 0.08 * S;
  j('bug').sy = 1 + 0.22 * H; j('bug').sx = 1 - 0.1 * H;
  const swing = (o: number) => lerp(0.55, 0.75, run) * walk * Math.sin(phase + o);
  j('ben2').r = swing(0) + 1.35 * L - 0.95 * S - 0.18 * H + 0.9 * U; j('ben1').r = swing(Math.PI) + 1.4 * L - 0.95 * S + 0.1 * H + 0.9 * U; j('ben4').r = swing(Math.PI * 0.8) - 1.35 * L + 0.04 * S + 0.16 * H - 0.9 * U; j('ben3').r = swing(Math.PI * 1.8) - 1.3 * L - 0.1 * S - 0.1 * H - 0.9 * U;
  for (const b of ['ben1', 'ben2']) { j(b).y = 0.5 * L + 0.34 * S; j(b).sy = 1 - 0.2 * D - 0.3 * S; } for (const b of ['ben3', 'ben4']) { j(b).y = 0.5 * L - 0.3 * S; j(b).sy = 1 - 0.3 * D + 0.34 * S; j(b).x = -0.16 * S; }
  if (C > 0.01) for (const b of ['ben1', 'ben2', 'ben3', 'ben4']) { j(b).r = lerp(j(b).r, 0.15 * Math.sin(t * 2 + b.charCodeAt(3)), C); j(b).sy = lerp(j(b).sy, 0.72, C); }
  j('hoved').r = 0.72 * S * 0.96 + 0.1 * Math.sin(t * 0.8) * (1 - walk) + 0.12 * L + 0.2 * D - 0.1 * H; j('hoved').y = 0.16 * D + 0.1 * L; j('hoved').x = -0.1 * S;
  // Its tail starts backwards, and turns up at the end: a question mark when it walks, flat on the ground when it lies or sneaks.
  const up = Math.PI + 1.0 + 0.45 * H - 0.95 * L - 0.85 * D - 1.15 * S + 0.72 * S, bow = 0.1 - 0.07 * H + 0.02 * L + 0.14 * S;
  curl(p, 'hale', 8, (q) => (q === 0 ? up + 0.1 * Math.sin(t * 1.3) : bow * (1 - 1.6 * q * walk) + (0.07 + 0.05 * H) * Math.sin(t * 1.3 - q * 3)));
  j('oejne').sy = ((t % 5.3) > 5.15 ? 0.1 : 1) * (1 - 0.35 * L) * (1 + 0.2 * H);
}
