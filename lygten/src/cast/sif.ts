// Sif: messy black hair, a long red scarf, a short dark coat, a satchel, long legs in big boots, and the lantern. About 4.7 tern high, feet at 0,0, looking right.
import { lerp } from '../core/math';
import { INK } from '../core/palette';
import { Mat, wash, type LayerBuilder, type Paint } from '../paper/builder';
import type { Pt } from '../paper/geom';
import { cut, ink, LIFT, type Joint, type Puppet, type PuppetDef } from '../stage/puppet';
import type { Pose } from '../stage/set';

const SKIN = '#F2CBA8', SKIN2 = '#DE9F7E', HAIR = '#2A2836', HAIR2 = '#4A4B66', RED = '#E4472E', RED2 = '#A82A28', COAT = '#3F7488', COAT2 = '#27495F', BOOT = '#9A6238', BOOT2 = '#5E3A2A', SOCK = '#2C3047';
const W = 0.042;
/** A dry brush stroke laid on a piece: light or shade that shows the paper. */
const brush = (l: LayerBuilder, p: Pt[], w: number, paint: Paint) => l.strip(p, (t) => w * Math.sin(Math.PI * Math.min(0.97, 0.06 + t * 0.9)) ** 0.7, { paint, mat: Mat.sheet, line: 0, shade: null, step: 0.1 });

const sleeve = (l: LayerBuilder, len: number, a: number, b: number, dark: boolean) => {
  cut(l, [[-a, -0.06], [-a * 0.2, -a * 1.05], [a, -0.04], [b * 1.02, len * 0.6], [b, len, 1], [-b, len + 0.02, 1], [-b * 1.1, len * 0.5]], { paint: wash(dark ? COAT2 : COAT, COAT2, -0.1, len * 1.1), shade: dark ? null : LIFT, fill: 0.2 }, W);
};
const hand = (l: LayerBuilder) => cut(l, [[-0.1, -0.04], [0.1, -0.05], [0.145, 0.07], [0.1, 0.2], [-0.02, 0.235], [-0.13, 0.14]], { paint: wash(SKIN, SKIN2, -0.1, 0.35), shade: null, step: 0.04 }, W * 0.8);
const boot = (l: LayerBuilder, dark: boolean) => {
  ink(l, [[0, -0.02], [0.015, 0.3], [0.0, 0.5]], 0.105, { open: true, paint: SOCK, taper: false });
  cut(l, [[-0.24, 0.3, 1], [0.0, 0.335], [0.23, 0.29, 1], [0.21, 0.55], [0.3, 0.68], [0.52, 0.74], [0.6, 0.9], [0.57, 1.0, 1], [-0.25, 1.0, 1], [-0.28, 0.8], [-0.2, 0.55]], { paint: wash(dark ? BOOT2 : BOOT, BOOT2, 0.25, 1.15), fill: 0.16, shade: dark ? null : LIFT }, W);
  ink(l, [[-0.27, 0.985], [0.15, 1.0], [0.58, 0.985]], 0.05, { open: true });
  ink(l, [[-0.19, 0.42], [0.02, 0.455], [0.2, 0.41]], 0.018, { open: true });
  if (!dark) { brush(l, [[-0.12, 0.5], [-0.14, 0.68], [-0.1, 0.84]], 0.045, '#C48C58'); for (const y of [0.56, 0.67]) ink(l, [[0.08, y], [0.24, y + 0.03]], 0.016, { open: true }); }
};

export const SIF: PuppetDef = {
  colour: true, free: 0.42, shadow: 0.85,
  parts: [
    // The scarf streams out behind her in three pieces.
    { name: 'krop', at: [0, -1.94] },
    { name: 'toerk1', on: 'krop', at: [-0.2, -1.36], draw: (l) => scarf(l, 0.92, 0.19, 0.2, 1) }, { name: 'graa1', on: 'toerk1', at: [0, 0], draw: (l) => scarf(l, 0.92, 0.19, 0.2, 1, true) },
    { name: 'toerk2', on: 'toerk1', at: [-0.84, 0.05], draw: (l) => scarf(l, 0.82, 0.2, 0.22, 2) }, { name: 'graa2', on: 'toerk2', at: [0, 0], draw: (l) => scarf(l, 0.82, 0.2, 0.22, 2, true) },
    { name: 'toerk3', on: 'toerk2', at: [-0.74, 0.03], draw: (l) => scarf(l, 0.72, 0.22, 0.27, 3) }, { name: 'graa3', on: 'toerk3', at: [0, 0], draw: (l) => scarf(l, 0.72, 0.22, 0.27, 3, true) },
    { name: 'armB', on: 'krop', at: [0.17, -1.12], draw: (l) => sleeve(l, 0.66, 0.17, 0.15, true) },
    { name: 'haandB', on: 'underB', at: [0, 0.6], draw: hand },
    { name: 'underB', on: 'armB', at: [0, 0.6], draw: (l) => sleeve(l, 0.6, 0.15, 0.17, true) },
    { name: 'laarB', at: [0.13, -1.86], draw: (l) => leg(l, true) },
    { name: 'benB', on: 'laarB', at: [0, 0.86], },
    ...feet('B', true),
    { name: 'laarF', at: [-0.13, -1.86], draw: (l) => leg(l, false) },
    { name: 'benF', on: 'laarF', at: [0, 0.86], },
    ...feet('F', false),
    { name: 'frakke', on: 'krop', at: [0, 0], draw: coat },
    { name: 'taske', on: 'krop', at: [-0.34, -0.12], draw: bag },
    { name: 'omhals', on: 'krop', at: [0.12, -1.0], draw: (l) => { ink(l, [[-0.1, -0.35], [-0.12, 0.1], [-0.1, 0.42]], 0.014, { open: true }); ink(l, [[0.12, -0.35], [0.2, 0.0], [0.24, 0.2]], 0.014, { open: true }); } },
    { name: 'hals1', on: 'omhals', at: [-0.1, 0.16], draw: (l) => boot(l, false) }, { name: 'hals2', on: 'omhals', at: [0.24, -0.06], draw: (l) => boot(l, true) },
    { name: 'haarB', on: 'hoved', at: [0, 0], draw: hairBack },
    { name: 'hals', on: 'krop', at: [0.01, -1.32], draw: (l) => {
      cut(l, [[-0.4, -0.04], [-0.3, -0.2], [0.02, -0.24], [0.34, -0.19], [0.44, 0.0], [0.34, 0.17], [0.02, 0.24], [-0.32, 0.17]], { paint: wash(RED, RED2, -0.25, 0.4), fill: 0.16 }, W);
      for (const p of [[[-0.3, -0.06], [0.04, 0.02], [0.37, -0.07]], [[-0.26, 0.08], [0.06, 0.13], [0.3, 0.06]]] as Pt[][]) ink(l, p, 0.016, { open: true, paint: '#7E1F22' });
    } },
    { name: 'hoved', on: 'krop', at: [0.03, -1.42], draw: head },
    { name: 'oejne', on: 'hoved', at: [0.2, -0.6], draw: (l) => { for (const [x, k] of [[-0.2, 1], [0.225, 0.9]] as const) {
      const c: Pt[] = [[x - 0.085 * k, 0.005], [x - 0.02 * k, -0.095 * k], [x + 0.07 * k, -0.05 * k], [x + 0.075 * k, 0.05 * k], [x, 0.1 * k], [x - 0.065 * k, 0.07 * k]];
      l.sheet(c, { paint: '#FFF7EA', mat: Mat.ink, shade: null, step: 0.03, depth: 0.1 });
      ink(l, [[x + 0.012, -0.07 * k], [x + 0.014, 0], [x + 0.012, 0.075 * k]], 0.056 * k, { open: true, step: 0.02 });
      l.sheet([[x + 0.0, -0.045], [x + 0.022, -0.068], [x + 0.044, -0.045], [x + 0.022, -0.02]], { paint: '#FFFFFF', mat: Mat.ink, shade: null, step: 0.02, depth: 0 });
      ink(l, [[x - 0.115 * k, 0.01], [x - 0.03 * k, -0.1 * k], [x + 0.095 * k, -0.06 * k]], 0.026 * k, { open: true }); } } },
    { name: 'bryn', on: 'hoved', at: [0.2, -0.83], draw: (l) => { ink(l, [[-0.33, -0.035], [-0.2, -0.045], [-0.085, 0.02]], 0.032, { open: true }); ink(l, [[0.125, 0.018], [0.23, -0.035], [0.32, -0.015]], 0.03, { open: true }); } },
    { name: 'mund', on: 'hoved', at: [0.235, -0.29], draw: (l) => ink(l, [[-0.1, 0.012], [0.01, 0.02], [0.115, -0.035]], 0.021, { open: true }) },
    { name: 'mundO', on: 'hoved', at: [0.235, -0.28], draw: (l) => { l.sheet([[-0.07, 0], [0, -0.075], [0.07, 0], [0, 0.09]], { paint: '#7E2A2A', shade: null, step: 0.03, depth: 0.1 }); ink(l, [[-0.07, 0], [0, -0.075], [0.07, 0], [0, 0.09]], 0.022, { step: 0.03 }); } },
    { name: 'haar', on: 'hoved', at: [0, 0], draw: hairFront },
    { name: 'arm', on: 'krop', at: [-0.17, -1.1], draw: (l) => sleeve(l, 0.66, 0.19, 0.16, false) },
    { name: 'lygte', on: 'haand', at: [0.02, 0.14], draw: lantern }, { name: 'lys', on: 'lygte', at: [0, 0], draw: flame },
    { name: 'haand', on: 'under', at: [0, 0.6], draw: hand },
    { name: 'under', on: 'arm', at: [0, 0.6], draw: (l) => { sleeve(l, 0.6, 0.16, 0.185, false); ink(l, [[-0.17, 0.5], [0, 0.53], [0.17, 0.5]], 0.016, { open: true }); } },
  ],
};

function scarf(l: LayerBuilder, len: number, a: number, b: number, n: number, grey = false) {
  const RED = grey ? '#9A9AA4' : '#E4472E', RED2 = grey ? '#64646F' : '#A82A28';
  const s = n * 0.7, p: Pt[] = n < 3 ? [[0.1, -a * 0.9], [-len * 0.5, -a * 1.05 + 0.03 * Math.sin(s)], [-len, -b, 1], [-len, b, 1], [-len * 0.5, a * 1.08], [0.1, a * 0.85]]
    : [[0.1, -a * 0.95], [-len * 0.55, -b * 1.02], [-len, -b * 1.1, 1], [-len * 0.96, b * 1.05, 1], [-len * 0.5, b * 1.05], [0.1, a * 0.9]];
  if (n === 3) for (let i = 0; i < 6; i++) { const y = -b + (i + 0.5) * (2 * b / 6); ink(l, [[-len + 0.05, y], [-len - 0.1, y + 0.01], [-len - 0.2 - 0.03 * (i % 2), y + 0.03]], 0.024, { open: true, paint: i % 2 ? RED2 : RED }); }
  cut(l, p, { paint: wash(RED, RED2, -a * 1.2, a * 2.2), fill: 0.16 }, W);
  brush(l, [[-0.05, a * 0.35], [-len * 0.5, a * 0.45], [-len * 0.9, b * 0.35]], 0.03, RED2);
  if (n === 3) for (const x of [-len * 0.62, -len * 0.78]) ink(l, [[x, -b * 0.95], [x - 0.02, 0], [x, b * 0.95]], 0.03, { open: true, paint: grey ? '#C9C9CE' : '#F3D9B4' });
}
function coat(l: LayerBuilder) {
  cut(l, [[-0.33, -1.27], [-0.05, -1.36], [0.3, -1.28], [0.42, -1.05], [0.44, -0.62], [0.52, -0.15], [0.65, 0.3, 1], [0.36, 0.37], [0.08, 0.34], [-0.22, 0.385], [-0.46, 0.34], [-0.7, 0.27, 1], [-0.54, -0.16], [-0.44, -0.62], [-0.44, -1.03]], { paint: (x, y) => { const k = Math.min(1, Math.max(0, (y + 1.2) / 2 + x * -0.28)); return mix(COAT, COAT2, k); }, fill: 0.2 }, W * 1.1);
  // Turned from the light; the fold where it opens; a pocket; two big buttons.
  brush(l, [[-0.38, -0.8], [-0.44, -0.3], [-0.54, 0.2]], 0.1, '#213E54'); brush(l, [[0.33, -0.95], [0.38, -0.4], [0.5, 0.15]], 0.045, '#6FA3AE');
  ink(l, [[0.16, -1.15], [0.19, -0.5], [0.24, 0.05], [0.27, 0.35]], 0.02, { open: true });
  for (const [x, y] of [[0.065, -0.78], [0.09, -0.36]] as const) { l.sheet([[x - 0.07, y], [x, y - 0.07], [x + 0.07, y], [x, y + 0.07]], { paint: '#E3B766', shade: LIFT, step: 0.03, depth: 0.1 }); ink(l, [[x - 0.07, y], [x, y - 0.07], [x + 0.07, y], [x, y + 0.07]], 0.016, { step: 0.03 }); }
  // The strap over her shoulder.
  ink(l, [[0.3, -1.2], [0.0, -0.72], [-0.36, -0.2]], 0.05, { open: true, paint: '#5A3A2C', taper: false }); ink(l, [[0.28, -1.2], [-0.02, -0.74], [-0.38, -0.22]], 0.018, { open: true, paint: '#B98552', taper: false });
}
function bag(l: LayerBuilder) {
  cut(l, [[-0.34, -0.2, 1], [0.24, -0.24, 1], [0.29, 0.24], [0.1, 0.33], [-0.25, 0.32], [-0.38, 0.2]], { paint: wash('#A8703E', '#6E4430', -0.3, 0.4), fill: 0.16 }, W);
  cut(l, [[-0.37, -0.22, 1], [0.27, -0.26, 1], [0.27, 0.0], [-0.05, 0.12], [-0.36, 0.03]], { paint: wash('#C08A50', '#8A5A38', -0.3, 0.15), fill: 0.16 }, W * 0.8);
  l.sheet([[-0.1, 0.02, 1], [0.0, 0.01, 1], [0.01, 0.17, 1], [-0.09, 0.18, 1]], { paint: '#E3B766', shade: null, step: 0.04, depth: 0.1 }); ink(l, [[-0.1, 0.02, 1], [0.0, 0.01, 1], [0.01, 0.17, 1], [-0.09, 0.18, 1]], 0.014, { step: 0.04 });
}
/** From the hip to the boot; a knee, and a darn on it. */
function leg(l: LayerBuilder, dark: boolean) {
  l.strip([[0, -0.1], [0.03, 0.34], [0.0, 0.66], [0, 0.94]], (t) => 0.165 - 0.05 * t, { paint: INK, mat: Mat.ink, shade: null, step: 0.08 });
  l.strip([[0, -0.1], [0.03, 0.34], [0.0, 0.66], [0, 0.94]], (t) => 0.13 - 0.05 * t, { paint: dark ? '#33304E' : '#454268', mat: Mat.sheet, line: 0, shade: null, step: 0.08 });
  if (!dark) { l.sheet([[-0.07, 0.34, 1], [0.1, 0.33, 1], [0.09, 0.5, 1], [-0.07, 0.5, 1]], { paint: '#7B6C9A', shade: null, step: 0.04, depth: 0.1, line: 0 }); for (const [x, y] of [[-0.07, 0.38], [-0.07, 0.46], [0.095, 0.38], [0.095, 0.46]] as const) ink(l, [[x - 0.025, y], [x + 0.025, y]], 0.01, { open: true, paint: '#F3D9B4' }); }
}
function head(l: LayerBuilder) {
  cut(l, [[-0.5, -0.68], [-0.42, -1.02], [-0.1, -1.2], [0.28, -1.16], [0.55, -0.92], [0.6, -0.6], [0.5, -0.27], [0.28, -0.07], [0.03, 0.0], [-0.24, -0.1], [-0.44, -0.36]], { paint: (x, y) => mix(SKIN, SKIN2, Math.min(1, Math.max(0, 0.75 - x * 0.9 + (y + 0.6) * 0.5))), fill: 0.16, shade: LIFT }, W);
  for (const [x, y, s] of [[-0.07, -0.42, 0.1], [0.45, -0.43, 0.075]] as const) { l.sheet([[x - s, y], [x, y - s * 0.55], [x + s, y], [x, y + s * 0.55]], { paint: '#EFA98A', shade: null, line: 0, step: 0.04, depth: 0.1 }); for (const [dx, dy] of [[-0.4, -0.2], [0.15, 0.15], [0.55, -0.3]] as const) l.sheet([[x + dx * s - 0.014, y + dy * s], [x + dx * s, y + dy * s - 0.014], [x + dx * s + 0.014, y + dy * s], [x + dx * s, y + dy * s + 0.014]], { paint: '#9C5B41', mat: Mat.ink, shade: null, step: 0.01, depth: 0, line: 0 }); }
  ink(l, [[0.235, -0.53], [0.285, -0.44], [0.225, -0.41]], 0.016, { open: true });
}
/** A mop that nobody has combed: tips in every direction. */
function hairBack(l: LayerBuilder) {
  cut(l, [[-0.5, -1.18], [-0.1, -1.42], [0.35, -1.36], [0.62, -1.1], [0.66, -0.8, 1], [0.55, -0.62], [0.2, -0.5], [-0.25, -0.22], [-0.33, -0.1, 1], [-0.42, -0.22], [-0.62, -0.1, 1], [-0.6, -0.3], [-0.84, -0.27, 1], [-0.7, -0.5], [-0.95, -0.56, 1], [-0.74, -0.76], [-0.92, -0.95, 1], [-0.7, -0.98], [-0.72, -1.2, 1]], { paint: wash(HAIR2, HAIR, -1.5, -0.5), fill: 0.2 }, W);
}
function hairFront(l: LayerBuilder) {
  cut(l, [[-0.58, -0.55, 1], [-0.66, -0.85], [-0.55, -1.15], [-0.5, -1.45, 1], [-0.3, -1.32], [-0.18, -1.6, 1], [0.0, -1.38], [0.28, -1.56, 1], [0.34, -1.32], [0.62, -1.34, 1], [0.58, -1.12], [0.76, -0.98, 1], [0.62, -0.9], [0.66, -0.7, 1], [0.5, -0.86], [0.4, -0.78, 1], [0.34, -0.96], [0.17, -0.76, 1], [0.1, -0.98], [-0.1, -0.74, 1], [-0.14, -0.96], [-0.3, -0.7], [-0.34, -0.42, 1], [-0.46, -0.62], [-0.5, -0.38, 1]], { paint: wash(HAIR2, HAIR, -1.6, -0.95), fill: 0.16 }, W);
  for (const p of [[[-0.42, -1.2], [-0.2, -1.33], [0.05, -1.3]], [[0.18, -1.36], [0.4, -1.24], [0.54, -1.06]], [[-0.5, -1.0], [-0.46, -0.82], [-0.48, -0.66]]] as Pt[][]) brush(l, p, 0.035, '#767A9C');
}
const GLASS: Pt[] = [[-0.17, 0.3, 1], [0.17, 0.3, 1], [0.21, 0.55], [0.17, 0.8, 1], [-0.17, 0.8, 1], [-0.21, 0.55]];
function lantern(l: LayerBuilder) {
  ink(l, [[-0.15, 0.24], [-0.13, 0.07], [0, 0.0], [0.13, 0.07], [0.15, 0.24]], 0.02, { open: true, taper: false });
  cut(l, [[-0.2, 0.3, 1], [-0.1, 0.17], [0.1, 0.17], [0.2, 0.3, 1]], { paint: '#8A6A3A', step: 0.04 }, 0.026);
  l.sheet(GLASS, { paint: (x, y) => mix('#8E9AA6', '#4C5566', Math.min(1, Math.hypot(x + 0.06, y - 0.48) * 3.2)), shade: null, step: 0.05, fill: 0.08, line: 0 }); wire(l);
  cut(l, [[-0.22, 0.78, 1], [0.22, 0.78, 1], [0.19, 0.91, 1], [-0.19, 0.91, 1]], { paint: '#8A6A3A', step: 0.05 }, 0.026);
}
const wire = (l: LayerBuilder) => { ink(l, [[-0.17, 0.3], [-0.21, 0.55], [-0.17, 0.8]], 0.024, { open: true, taper: false }); ink(l, [[0.17, 0.3], [0.21, 0.55], [0.17, 0.8]], 0.024, { open: true, taper: false }); };
function flame(l: LayerBuilder) {
  l.glow(0.02, 0.55, 1.25, 1.2, '#8A5E28');
  l.sheet(GLASS, { paint: (x, y) => mix('#FFF6D2', '#FFB648', Math.min(1, Math.hypot(x, y - 0.58) * 3.2)), mat: Mat.ink, shade: null, step: 0.05, fill: 0.08, line: 0 });
  l.sheet([[0, 0.42, 1], [0.065, 0.58], [0.0, 0.69], [-0.065, 0.58]], { paint: '#FF8A2A', mat: Mat.ink, shade: null, step: 0.03, line: 0 }); wire(l); ink(l, [[0, 0.3], [0.0, 0.42]], 0.014, { open: true });
}
/** A foot in a sock; socks: 1 red with a hole for the big toe, 2 striped. */
function sock(l: LayerBuilder, dark: boolean, kind: 1 | 2) {
  const A = kind === 1 ? '#D6452F' : '#F0E2C6', B = kind === 1 ? '#9C2A28' : '#B9A58C', c: Pt[] = [[-0.13, 0.28, 1], [0.13, 0.28, 1], [0.13, 0.66], [0.3, 0.78], [0.46, 0.86], [0.45, 0.98], [0.1, 1.0], [-0.14, 0.99], [-0.2, 0.86], [-0.13, 0.62]];
  l.strip([[0, -0.1], [0, 0.4]], () => 0.12, { paint: INK, mat: Mat.ink, shade: null, step: 0.1 }); l.strip([[0, -0.1], [0, 0.4]], () => 0.085, { paint: dark ? '#33304E' : '#454268', mat: Mat.sheet, line: 0, shade: null, step: 0.1 });
  cut(l, c, { paint: wash(dark ? B : A, B, 0.3, 1.15), fill: 0.14, shade: dark ? null : LIFT, step: 0.05 }, W * 0.9);
  if (kind === 2) for (const y of [0.36, 0.48, 0.6]) ink(l, [[-0.11, y], [0, y + 0.02], [0.11, y]], 0.034, { open: true, paint: '#3B6E86', taper: false }); if (kind === 2) for (const x of [0.06, 0.22, 0.34]) ink(l, [[x - 0.03, 0.97], [x, 0.86], [x + 0.015, 0.76 + x * 0.16]], 0.032, { open: true, paint: '#3B6E86', taper: false });
  if (kind === 1) { l.sheet([[0.33, 0.9], [0.38, 0.83], [0.46, 0.87], [0.45, 0.95], [0.37, 0.97]], { paint: SKIN, shade: null, step: 0.03, depth: 0.1, line: 0 }); ink(l, [[0.33, 0.9], [0.38, 0.83], [0.46, 0.87], [0.45, 0.95], [0.37, 0.97]], 0.018, { step: 0.03 }); ink(l, [[-0.12, 0.34], [0, 0.36], [0.12, 0.34]], 0.014, { open: true, paint: '#6E1C20' }); }
}
function feet(s: 'F' | 'B', dark: boolean): PuppetDef['parts'] { return [{ name: `stoevle${s}`, on: `ben${s}`, at: [0, 0], draw: (l) => boot(l, dark) }, { name: `sok${s}`, on: `ben${s}`, at: [0, 0], draw: (l) => sock(l, dark, 1) }, { name: `strib${s}`, on: `ben${s}`, at: [0, 0], draw: (l) => sock(l, dark, 2) }]; }
/** Her boot by itself, about 1 tern, standing on 0,0. And her lantern, hanging from 0,0; joint `lys` is its light (a 0..1). */
export const STOEVLE: PuppetDef = { colour: true, free: 0.42, parts: [{ name: 'stoevle', at: [0, -1], draw: (l) => boot(l, false) }] };
export const LYGTE: PuppetDef = { colour: true, free: 0.6, parts: [{ name: 'lygte', at: [0, 0], draw: lantern }, { name: 'lys', on: 'lygte', at: [0, 0], draw: flame }] };
import { mix3 } from '../paper/builder';
import { hex } from '../core/palette';
function mix(a: string, b: string, t: number) { return mix3(hex(a), hex(b), t); }

type Angles = { krop: number; hoved: number; arm: number; under: number; armB: number; underB: number; laarF: number; benF: number; laarB: number; benB: number; /** Hips down. */ ned: number; frem: number; oejne: number; bryn: number; mund: number };
const A = (o: Partial<Angles>): Angles => ({ krop: 0, hoved: 0, arm: -0.35, under: -0.55, armB: 0.18, underB: -0.25, laarF: 0.06, benF: 0, laarB: -0.06, benB: 0, ned: 0, frem: 0, oejne: 1, bryn: 0, mund: 0, ...o });
/** Negative turns forward and up, for arms and legs alike. */
const POSES: Record<Pose, Angles> = {
  staa: A({}), gaa: A({ krop: 0.05 }), loeb: A({ krop: 0.2, hoved: -0.1, arm: -0.95, under: -0.9, armB: 0.7, underB: -0.9, bryn: -0.05 }),
  /** The lantern high over her head. */
  loeft: A({ krop: -0.05, hoved: -0.2, arm: -2.25, under: 0.1, armB: 0.35, underB: -0.5, laarF: 0.22, laarB: -0.2, bryn: -0.04 }),
  /** The lantern held straight out in front of her. */
  raek: A({ krop: 0.08, hoved: -0.02, arm: -1.42, under: -0.16, armB: 0.3, underB: -0.5, laarF: 0.3, laarB: -0.28, benB: 0.1, bryn: 0.06 }),
  snig: A({ krop: 0.34, hoved: -0.28, arm: -0.75, under: -0.75, armB: -0.55, underB: -0.9, laarF: -0.5, benF: 0.85, laarB: -0.62, benB: 0.95, ned: 0.34 }),
  op: A({ krop: -0.06, hoved: -0.3, arm: -0.45, under: -0.75, oejne: 1.1 }),
  bange: A({ krop: -0.2, hoved: 0.08, arm: -0.95, under: -1.5, armB: -0.75, underB: -1.55, laarF: 0.28, laarB: -0.12, oejne: 1.35, bryn: -0.11, mund: 1 }),
  sid: A({ krop: 0.06, hoved: 0.04, arm: -0.75, under: -0.7, armB: -0.4, underB: -0.9, laarF: -1.5, benF: 1.35, laarB: -1.62, benB: 1.3, ned: 1.18 }),
  knael: A({ krop: 0.24, hoved: 0.02, arm: -0.95, under: -0.55, armB: -0.9, underB: -0.5, laarF: 0.12, benF: 1.5, laarB: -1.45, benB: 1.42, ned: 0.95 }),
  skub: A({ krop: 0.42, hoved: -0.3, arm: -1.75, under: -0.1, armB: -1.7, underB: -0.1, laarF: 0.55, benF: 0.1, laarB: -0.5, benB: 0.7, ned: 0.16, bryn: 0.1 }),
  traek: A({ krop: -0.42, hoved: 0.2, arm: -1.25, under: -0.15, armB: -1.2, underB: -0.2, laarF: -0.35, benF: 0.1, laarB: -0.75, benB: 0.4, ned: 0.18, bryn: 0.1 }),
  /** Quite still, with a hand behind her ear. */
  lyt: A({ krop: 0.04, hoved: 0.12, arm: -0.2, under: -0.4, armB: -2.2, underB: -1.1, oejne: 0.25 }),
  /** Something held against her chest. */
  baer: A({ krop: -0.05, hoved: 0.1, arm: -0.6, under: -1.25, armB: -0.7, underB: -1.3 }),
  kast: A({ krop: 0.3, hoved: -0.1, arm: -2.0, under: -0.1, armB: 0.9, underB: -0.5, laarF: 0.5, laarB: -0.5, benB: 0.4, bryn: 0.1 }),
};
/** One step of walking: phase from how far she has come, so that the feet stay where they are put. k 0..1: how much of a walk it is; run: how much of a run. */
function gait(a: Angles, phase: number, k: number, run: number): Angles {
  const s = Math.sin(phase), c = Math.cos(phase), A1 = lerp(0.5, 0.82, run), knee = lerp(0.62, 1.35, run), o = { ...a };
  o.laarF = lerp(a.laarF, -A1 * s - 0.08 * run, k); o.laarB = lerp(a.laarB, A1 * s - 0.08 * run, k);
  o.benF = lerp(a.benF, knee * Math.max(0, c * 0.9 + 0.1) ** 1.3 + 0.06, k); o.benB = lerp(a.benB, knee * Math.max(0, -c * 0.9 + 0.1) ** 1.3 + 0.06, k);
  o.armB = a.armB + k * lerp(0.45, 0.8, run) * s * -1; o.arm = a.arm + k * lerp(0.14, 0.4, run) * s; o.krop = a.krop + k * (0.05 + 0.16 * run); o.hoved = a.hoved - k * (0.03 + 0.1 * run);
  o.ned = a.ned + k * (0.05 + 0.07 * Math.abs(s)) - k * run * 0.16 * Math.abs(c);
  return o;
}
const keys = Object.keys(A({})) as (keyof Angles)[];
export type SifState = { pose: Pose; now: number; dt: number; /** Tern per second, signed by where she looks. */ speed: number; snap?: boolean; /** Her lantern is lit. */ lit: number; /** On her feet, front and back one: 0 boot, 1 red sock with a hole, 2 striped sock. */ sko?: [number, number]; /** Boots around her neck, 0..2. */ hals?: number; /** How much of her scarf has lost its colour, from the end, 0..1. */ graa?: number };
/** Turn all joints; what is asked for is approached, so that one pose flows into the next. */
export function moveSif(p: Puppet, s: SifState) {
  const v = Math.abs(s.speed), walk = Math.min(1, v / 1.2), run = Math.min(1, Math.max(0, (v - 4.5) / 4)), m = p.mem;
  // Half a turn is one step: 1.8 tern when she walks, 3.3 when she runs, which is how far her legs reach. Added up, so that a change of pace never throws it about.
  m.fase = (m.fase ?? 0) + s.speed * s.dt * lerp(1.75, 0.95, run); const phase = m.fase;
  const to = gait(POSES[s.pose === 'gaa' || s.pose === 'loeb' ? 'staa' : s.pose], phase, walk, run), near = (r: number) => (s.snap ? 1 : 1 - Math.exp(-r * s.dt)), arms = near(10), legs = near(lerp(9, 24, Math.min(1, Math.max(0, (v - 1) / 4)))), g: Record<string, number> = {};
  for (const k of keys) g[k] = m[k] = s.snap || m[k] === undefined ? to[k] : lerp(m[k]!, to[k], /^(laar|ben|ned)/.test(k) ? legs : arms);
  const q = g as unknown as Angles, j = (n: string): Joint => p.joint(n), breath = Math.sin(s.now * 1.9) * (1 - walk);
  p.mem.v = s.snap || p.mem.v === undefined ? s.speed : lerp(p.mem.v, s.speed, 1 - Math.exp(-5 * s.dt));
  j('krop').r = q.krop + 0.012 * breath; j('krop').y = q.ned + 0.018 * breath; j('krop').x = q.frem;
  j('laarF').y = j('laarB').y = q.ned; j('laarF').x = j('laarB').x = q.frem;
  j('hoved').sx = j('hoved').sy = 0.86; j('hoved').r = q.hoved - q.krop * 0.6 + 0.02 * Math.sin(s.now * 0.9);
  j('arm').r = q.arm - 0.02 * breath; j('under').r = q.under; j('armB').r = q.armB; j('underB').r = q.underB;
  j('laarF').r = q.laarF; j('benF').r = q.benF; j('laarB').r = q.laarB; j('benB').r = q.benB;
  // The lantern hangs straight down whatever the arm does, and swings a little after it.
  const swing = 0.09 * Math.sin(s.now * 2.3) + walk * 0.15 * Math.sin(phase + 0.6) + 0.02 * p.mem.v!;
  j('lygte').r = -(j('krop').r + q.arm + q.under) - p.r * p.flip + swing; p.mem.swing = swing;
  const blink = (s.now % 4.1) > 3.96 || (s.now % 7.3) > 7.19 ? 0.1 : 1; j('oejne').sy = q.oejne * blink; j('oejne').sx = 0.9 + 0.1 * q.oejne;
  j('bryn').y = q.bryn; j('mund').a = 1 - Math.min(1, q.mund); j('mundO').a = Math.min(1, q.mund);
  const sko = s.sko ?? [0, 0]; for (const [k, f] of [[sko[0], 'F'], [sko[1], 'B']] as const) ['stoevle', 'sok', 'strib'].forEach((n, i) => { j(n + f).a = i === k ? 1 : 0; });
  j('omhals').a = s.hals ? 1 : 0; j('hals2').a = s.hals === 2 ? 1 : 0; j('omhals').r = -j('krop').r + 0.05 * Math.sin(s.now * 2.1);
  const grey = (s.graa ?? 0) * 3; j('graa3').a = Math.min(1, grey); j('graa2').a = Math.min(1, Math.max(0, grey - 1)); j('graa1').a = Math.min(1, Math.max(0, grey - 2));
  j('lys').a = Math.min(1, s.lit);
  // The scarf: hangs when she stands, streams out behind when she runs.
  const flow = Math.min(1, Math.abs(p.mem.v!) / 6), hang = lerp(-1.02, -0.08, flow), amp = lerp(0.05, 0.16, flow);
  m.svaj = ((m.svaj ?? 0) + s.dt * lerp(1.5, 7.5, flow)) % (Math.PI * 2); const w = m.svaj;
  j('toerk1').r = hang - q.krop + amp * Math.sin(w); j('toerk2').r = lerp(-0.34, 0.02, flow) + amp * 1.5 * Math.sin(w - 1.1); j('toerk3').r = lerp(0.24, -0.02, flow) + amp * 1.9 * Math.sin(w - 2.2);
}
