// Skab: a wardrobe of old mahogany that stands on feet of its own, with long turned arms and eyes in the grain. It is only ever in the mirror.
// About 8.4 tern high, feet at 0,0, seen from the front. The arms are figures of their own, so that something can stand between them.
import { clamp, lerp } from '../core/math';
import { hex, type RGB } from '../core/palette';
import { Mat, mix3, type LayerBuilder, type Paint } from '../paper/builder';
import type { Pt } from '../paper/geom';
import { chain, curl, cut, ink, LIFT, type PartDef, type Puppet, type PuppetDef } from '../stage/puppet';

const LIT = hex('#AE5F42'), MID = hex('#6E342E'), DARK = hex('#2C1524'), LINE = '#2A1420', DEEP = '#0B0913';
/** Grain that runs upwards, and bends around whatever sits in it. */
const grain = (x: number, y: number) => 0.5 + 0.5 * Math.sin(x * 11 + 1.6 * Math.sin(y * 0.9 + x) + 2.2 * Math.sin(y * 0.31 + x * 1.7));
const wood = (k: number, f = 1): Paint => (x, y) => { const g = grain(x * f, y * f), q = clamp(k + 0.34 * g - 0.06, 0, 1); return q < 0.5 ? mix3(DARK, MID, q * 2) : mix3(MID, LIT, q * 2 - 1); };
const L = (l: LayerBuilder, pts: Pt[], w = 0.02, paint = LINE) => ink(l, pts, w, { open: true, paint });
/** A limb with its dark edge: pts is its spine. */
const limb = (l: LayerBuilder, pts: Pt[], w: (t: number) => number, paint: Paint) => { l.strip(pts, (t) => w(t) + 0.045, { paint: LINE, mat: Mat.ink, shade: null, step: 0.07 }); l.strip(pts, w, { paint, mat: Mat.sheet, line: 0, shade: null, step: 0.07 }); };

const DOOR = { x: 1.46, top: -5.25, bottom: -1.5 };
/** One door from its hinge at 0,0 (top), towards d. inside: the face one sees when it stands open. */
const door = (d: 1 | -1, inside: boolean) => (l: LayerBuilder) => {
  const w = DOOR.x - 0.02, h = DOOR.bottom - DOOR.top, X = (x: number) => x * d, k = inside ? 0.16 : 0.44, flare = inside ? 0.28 : 0;
  // The edge that meets the other door is splintered.
  const edge: Pt[] = []; for (let i = 0; i <= 9; i++) edge.push([X(w + (i % 2 ? 0.07 : -0.03) * (1 + 0.5 * Math.sin(i * 2.3))), lerp(-flare, h + flare * 0.7, i / 9), 1]);
  cut(l, [[0, 0, 1], ...edge, [0, h, 1]], { paint: wood(k), shade: LIFT, fill: 0.2 }, 0.05);
  for (const [a, b] of inside ? [[0.3, h - 0.3]] as const : [[0.28, 1.72], [2.0, h - 0.28]] as const) {
    const c: Pt[] = [[X(0.24), a, 1], [X(w * 0.5), a - (inside ? 0.05 : 0.14)], [X(w - 0.24), a, 1], [X(w - 0.24), b, 1], [X(0.24), b, 1]];
    cut(l, c, { paint: wood(k - 0.16), shade: null, fill: 0.2 }, 0.03);
    if (!inside) { const i: Pt[] = [[X(0.38), a + 0.15, 1], [X(w * 0.5), a + 0.04], [X(w - 0.38), a + 0.15, 1], [X(w - 0.38), b - 0.14, 1], [X(0.38), b - 0.14, 1]]; cut(l, i, { paint: wood(k + 0.1), shade: LIFT, fill: 0.2 }, 0.018); for (let n = 0; n < 4; n++) { const x = 0.5 + n * 0.16; L(l, [[X(x), a + 0.25], [X(x + 0.06 * Math.sin(n * 2 + a)), (a + b) / 2], [X(x - 0.03), b - 0.25]], 0.01); } }
  }
  if (!inside) { const x = w - 0.13; l.sheet([[X(x - 0.07), 1.72], [X(x), 1.63], [X(x + 0.07), 1.72], [X(x + 0.03), 1.86], [X(x + 0.06), 1.98, 1], [X(x - 0.06), 1.98, 1], [X(x - 0.03), 1.86]], { paint: '#C79A4C', shade: LIFT, step: 0.04, depth: 0.1 }); L(l, [[X(x), 1.72], [X(x), 1.9]], 0.022); }
};
/** An eye as a knot in the wood: rings around it, pale in the middle. Tilted down towards the nose. */
const EYE: Pt[] = [[-0.56, 0.1], [-0.34, -0.2], [0.02, -0.33], [0.36, -0.2], [0.56, 0.04], [0.34, 0.25], [0.0, 0.33], [-0.34, 0.26]];
const eye = (d: 1 | -1): { ball: (l: LayerBuilder) => void; lid: (l: LayerBuilder) => void; socket: (l: LayerBuilder) => void } => {
  const E = EYE.map(([x, y]): Pt => [x * d, y + x * 0.2]), big = (k: number) => EYE.map(([x, y]): Pt => [x * d * k, (y + x * 0.2) * k * 1.06]);
  return {
    socket: (l) => { for (const k of [1.75, 1.52, 1.3]) ink(l, big(k), 0.018, { paint: LINE }); cut(l, big(1.12), { paint: '#1E0E18', shade: null }, 0.05); },
    ball: (l) => {
      l.sheet(E, { paint: (x, y) => { const r = Math.hypot(x, y * 1.35); return r < 0.3 ? mix3(hex('#FFF9CF'), hex('#F2D262'), clamp(r / 0.3, 0, 1)) : mix3(hex('#F2D262'), hex('#A8722C'), clamp((r - 0.3) / 0.26, 0, 1)); }, mat: Mat.ink, shade: null, step: 0.06, fill: 0.07, depth: 0.1 });
      for (let i = 0; i < 9; i++) { const a = i * 0.698 + 0.2; ink(l, [[Math.cos(a) * 0.2, Math.sin(a) * 0.16], [Math.cos(a) * 0.33 * d, Math.sin(a) * 0.235]], 0.009, { open: true, paint: '#B07E30' }); }
    },
    lid: (l) => { cut(l, big(1.1), { paint: (x, y) => mix3(MID, DARK, clamp(0.25 + y * 0.9 + 0.3 * grain(x, y * 2), 0, 1)), shade: LIFT, step: 0.06 }, 0.035); L(l, [[-0.6 * d, 0.06], [-0.28 * d, 0.2], [0.06 * d, 0.27], [0.4 * d, 0.22], [0.62 * d, 0.12]].map(([x, y]): Pt => [x!, y!]), 0.05); for (const y of [-0.18, -0.03]) L(l, [[-0.42 * d, y], [0.02 * d, y + 0.08], [0.42 * d, y + 0.08]], 0.012); },
  };
};
const eV = eye(-1), eH = eye(1);
/** Crooked legs, and feet with long toes: each of them goes up over a knuckle and down again, and ends in a claw. */
const foot = (d: 1 | -1) => (l: LayerBuilder) => {
  for (const [x, y, up, w] of [[-0.62, 0.02, 0.26, 0.105], [1.32, 0.0, 0.3, 0.115], [0.02, 0.17, 0.3, 0.12], [0.72, 0.14, 0.36, 0.13]] as const) {
    const T = (k: number, h: number): Pt => [d * x * k, lerp(-0.12, y, k) - h];
    const c: Pt[] = [T(1.0, 0.075), T(1.14, 0.1), [d * (x * 1.14 + 0.2), y + 0.0], [d * (x * 1.14 + 0.25), y + 0.15, 1], [d * (x * 1.1 + 0.1), y + 0.07], T(0.98, -0.045)];
    limb(l, [T(0, 0.02), T(0.22, up * 0.8), T(0.44, up), T(0.66, up * 0.62), T(0.84, 0.05), T(1.04, 0.01)], (t) => w * (1.15 - 0.55 * t) + 0.045 * Math.exp(-(((t - 0.42) / 0.07) ** 2)) + 0.03 * Math.exp(-(((t - 0.74) / 0.06) ** 2)), (a, b) => mix3(LIT, DARK, clamp(0.1 + (b - y + 0.34) * 1.35 + 0.14 * grain(b * 3, a), 0, 1)));
    cut(l, c, { paint: (_a, b) => mix3(hex('#4A3034'), hex('#120A12'), clamp((b - y + 0.1) * 5, 0, 1)), shade: null, step: 0.04 }, 0.022);
    for (const k of [0.4, 0.47]) L(l, [T(k, up + w * 0.5), T(k + 0.02, up - 0.06)], 0.013);
  }
};
const leg = (d: 1 | -1) => (l: LayerBuilder) => {
  limb(l, [[0, -0.2], [d * 0.42, 0.34], [d * 0.34, 0.95], [d * 0.0, 1.66]], (t) => 0.34 * (1 - t) ** 1.6 + 0.15 + 0.07 * Math.exp(-(((t - 0.36) / 0.1) ** 2)), (x, y) => mix3(LIT, DARK, clamp(0.5 - x * d * 0.5 + y * 0.35 + 0.2 * grain(x, y), 0, 1)));
  L(l, [[d * 0.14, 0.1], [d * 0.34, 0.45], [d * 0.24, 1.0], [d * 0.05, 1.45]], 0.014); for (const y of [0.5, 0.6]) L(l, [[d * 0.22, y], [d * 0.42, y + 0.05], [d * 0.58, y - 0.02]], 0.014);
};
function carcass(l: LayerBuilder) {
  cut(l, [[-1.66, -1.15, 1], [-1.72, -3.6], [-1.86, -6.9, 1], [1.84, -6.98, 1], [1.68, -3.6], [1.6, -1.15, 1]], { paint: wood(0.3), shade: LIFT, fill: 0.25, step: 0.12 }, 0.06);
  // Turned columns on both sides, and the plinth.
  for (const d of [-1, 1]) { limb(l, [[d * 1.62, -1.5], [d * 1.66, -3.4], [d * 1.72, -5.2]], (t) => 0.1 + 0.03 * Math.sin(t * 38), (x) => mix3(LIT, DARK, clamp(0.4 + (x - d * 1.66) * 4, 0, 1))); }
}
function cavity(l: LayerBuilder) {
  const { x, top, bottom } = DOOR;
  cut(l, [[-x, top, 1], [x - 0.03, top, 1], [x - 0.05, bottom, 1], [-x, bottom, 1]], { paint: (a, b) => mix3(hex(DEEP), hex('#2A1A34'), clamp(1 - Math.hypot(a * 0.9, (b + 3.2) * 0.5) * 0.9, 0, 1) * 0.6), shade: null, fill: 0.3 }, 0.05);
  L(l, [[-x, top + 0.75], [0, top + 0.82], [x, top + 0.75]], 0.04, '#3A2636');
  // Somebody's coats, still on their hooks.
  for (const [a, w, h] of [[-0.95, 0.3, 1.9], [-0.25, 0.26, 1.5], [0.55, 0.34, 2.2], [1.05, 0.22, 1.7]] as const) { L(l, [[a, top + 0.8], [a + 0.05, top + 0.92], [a, top + 1.02]], 0.022, '#4A3644'); l.sheet([[a, top + 1.0, 1], [a + w, top + 1.2], [a + w * 0.8, top + 1.0 + h], [a, top + 0.93 + h], [a - w * 0.9, top + 1.02 + h], [a - w, top + 1.2]], { paint: '#1B1322', shade: null, step: 0.12, depth: 0.24, line: 0 }); }
}
/** Splinters all around the opening: when the doors stand open it is a mouth. */
function teeth(l: LayerBuilder) {
  const { x, top, bottom } = DOOR, row = (y: number, d: number, n: number, s: number) => { const p: Pt[] = [[-x, y - d * 0.14, 1]]; for (let i = 0; i < n; i++) { const q = Math.abs(Math.sin(i * 2.3 + s)), a = -x + (2 * x * (i + 0.1)) / n, b = -x + (2 * x * (i + 0.5 + 0.4 * Math.sin(i * 2.7 + s))) / n; p.push([a, y + d * 0.06, 1], [b, y + d * (0.14 + 0.62 * q * q * q + 0.1 * q), 1]); } p.push([x - 0.02, y + d * 0.05, 1], [x - 0.02, y - d * 0.14, 1]); cut(l, p, { paint: (_x, b) => mix3(hex('#E0A070'), MID, clamp(1 - Math.abs(b - y) * 2.4, 0, 1)), shade: LIFT, step: 0.1 }, 0.03); };
  row(top, 1, 17, 0.4); row(bottom, -1, 15, 1.9);
}
/** The brow: a broken pediment that curls up into two horns. */
function crown(l: LayerBuilder) {
  for (const d of [-1, 1]) {
    cut(l, [[d * 0.16, -7.35, 1], [d * 0.9, -7.62], [d * 1.62, -7.72], [d * 2.1, -8.1], [d * 2.12, -8.62, 1], [d * 2.42, -8.1], [d * 2.3, -7.45], [d * 2.16, -7.25, 1], [d * 0.16, -7.2, 1]], { paint: wood(0.5), shade: LIFT, fill: 0.2 }, 0.05);
    L(l, [[d * 0.4, -7.42], [d * 1.2, -7.52], [d * 1.85, -7.62], [d * 2.2, -8.05]], 0.022);
    // The scroll at the break.
    const s: Pt[] = []; for (let i = 0; i < 16; i++) { const a = i * 0.5, q = 0.28 * Math.exp(-i * 0.1); s.push([d * (0.34 + Math.cos(a) * q * -1), -7.62 - Math.sin(a) * q * 0.95 + 0.06]); } L(l, s, 0.05); L(l, s, 0.022, '#C4704A');
  }
  cut(l, [[-2.2, -7.28, 1], [2.18, -7.32, 1], [2.06, -7.06], [1.9, -6.9, 1], [-1.94, -6.84, 1], [-2.08, -7.02]], { paint: wood(0.52), shade: { dx: 0, dy: 0.14, soft: 0.2, alpha: 0.5 }, fill: 0.2 }, 0.05);
  L(l, [[-2.1, -7.14], [0, -7.16], [2.08, -7.18]], 0.018);
}
function plinth(l: LayerBuilder) {
  cut(l, [[-1.78, -1.5, 1], [1.72, -1.5, 1], [1.76, -1.14], [1.3, -0.88], [0.9, -1.0], [0.4, -0.78], [0, -0.66], [-0.4, -0.78], [-0.9, -1.0], [-1.34, -0.88], [-1.82, -1.14]], { paint: wood(0.38), shade: LIFT, fill: 0.2 }, 0.05);
  L(l, [[-1.7, -1.36], [0, -1.33], [1.66, -1.36]], 0.018);
}
function brow(l: LayerBuilder) {
  cut(l, [[-1.8, -6.9, 1], [1.78, -6.95, 1], [1.7, -5.27, 1], [0.6, -5.2], [0, -5.1], [-0.6, -5.2], [-1.72, -5.27, 1]], { paint: wood(0.36), shade: LIFT, fill: 0.2 }, 0.04);
  for (const p of [[[-1.6, -6.72], [-0.8, -6.66], [0, -6.35], [0.8, -6.66], [1.6, -6.74]], [[-1.2, -6.82], [0, -6.6], [1.2, -6.84]], [[-0.12, -6.3], [-0.06, -5.9], [-0.14, -5.45]], [[0.12, -6.3], [0.07, -5.9], [0.15, -5.45]]] as Pt[][]) L(l, p, 0.018);
}
const KAT: [number, number, number][] = [[-0.78, -2.45, 1.5], [0.12, -3.15, 1.35], [0.82, -2.35, 1.45]];
const glint = (s: number) => (l: LayerBuilder) => { for (const d of [-1, 1]) { const x = d * 0.17 * s; l.sheet([[x - 0.11 * s, 0.01], [x, -0.1 * s], [x + 0.11 * s, 0], [x, 0.09 * s]], { paint: '#FFF2B0', mat: Mat.ink, shade: null, step: 0.03, depth: 0.1 }); ink(l, [[x, -0.06 * s], [x, 0.05 * s]], 0.026 * s, { open: true, paint: '#15101C' }); } };
export const SKAB: PuppetDef = { free: 0.26, parts: [
  { name: 'krop', at: [0, -0.75] },
  { name: 'benV', on: 'krop', at: [-1.2, -1.05], draw: leg(-1) }, { name: 'benH', on: 'krop', at: [1.15, -1.05], draw: leg(1) },
  { name: 'fodV', on: 'benV', at: [-0.02, 1.75], draw: foot(-1) }, { name: 'fodH', on: 'benH', at: [0.02, 1.75], draw: foot(1) },
  { name: 'kasse', on: 'krop', at: [0, 0], draw: (l) => { carcass(l); cavity(l); } },
  ...KAT.map(([x, y, s], i): PartDef => ({ name: `kat${i + 1}`, on: 'krop', at: [x, y], free: 0.95, draw: glint(s) })),
  { name: 'taender', on: 'krop', at: [0, 0], draw: teeth },
  { name: 'indV', on: 'krop', at: [-DOOR.x, DOOR.top], draw: door(-1, true) }, { name: 'indH', on: 'krop', at: [DOOR.x - 0.03, DOOR.top], draw: door(1, true) },
  { name: 'laagV', on: 'krop', at: [-DOOR.x, DOOR.top], draw: door(1, false) }, { name: 'laagH', on: 'krop', at: [DOOR.x - 0.03, DOOR.top], draw: door(-1, false) },
  { name: 'pande', on: 'krop', at: [0, 0], draw: (l) => { plinth(l); brow(l); } },
  { name: 'hulV', on: 'krop', at: [-0.88, -5.95], draw: eV.socket }, { name: 'hulH', on: 'krop', at: [0.86, -5.97], draw: eH.socket },
  { name: 'oejeV', on: 'hulV', at: [0, 0], free: 0.95, draw: eV.ball }, { name: 'oejeH', on: 'hulH', at: [0, 0], free: 0.95, draw: eH.ball },
  ...(['V', 'H'] as const).map((d): PartDef => ({ name: `pupil${d}`, on: `oeje${d}`, at: [0, 0.02], free: 0.9, draw: (l) => { ink(l, [[0, -0.25], [0.005, 0], [0, 0.24]], 0.055, { open: true, paint: '#120B14', step: 0.03 }); l.sheet([[0.03, -0.11], [0.06, -0.15], [0.1, -0.11], [0.06, -0.07]], { paint: '#FFFDF0', mat: Mat.ink, shade: null, step: 0.03, depth: 0 }); } })),
  { name: 'lidV', on: 'hulV', at: [0, 0], draw: eV.lid }, { name: 'lidH', on: 'hulH', at: [0, 0], draw: eH.lid },
  { name: 'krone', on: 'krop', at: [0, 0], draw: crown },
] };
/** aaben: the doors, 0 shut .. 1 wide. vaagen: its eyes, 0..1. blik: where it looks, -1..1 each way. katte: how many pairs of eyes shine inside, 0..3. skraek: eyes wide, pupils small. fod 0: it squats like any other wardrobe, and its feet are not seen. It does not breathe: nothing moves that is not asked to. */
export function moveSkab(p: Puppet, s: { aaben?: number; vaagen?: number; blik?: [number, number]; katte?: number; skraek?: number; fod?: number; now?: number }) {
  const F = s.fod ?? 1, j = (n: string) => p.joint(n), a = (s.aaben ?? 0) * 2.15, c = Math.cos(a), v = s.vaagen ?? 0, [bx, by] = s.blik ?? [0, 0], q = s.skraek ?? 0;
  j('krop').y = 1.5 * (1 - F); for (const d of ['V', 'H']) { j(`ben${d}`).sy = lerp(0.1, 1, F); j(`ben${d}`).a = F > 0.1 ? 1 : 0; }
  for (const d of ['V', 'H']) {
    j(`laag${d}`).sx = Math.max(c, 0.001); j(`laag${d}`).a = c > 0.01 ? 1 : 0; j(`ind${d}`).sx = Math.max(-c * 1.05, 0.001); j(`ind${d}`).a = c < -0.01 ? 1 : 0;
    j(`lid${d}`).sy = lerp(1, 0.42 - 0.3 * q, v); j(`lid${d}`).y = (-0.27 - 0.1 * q) * v;
    j(`oeje${d}`).sy = lerp(0.3, 1, v) * (1 + 0.12 * q); j(`oeje${d}`).a = v > 0.02 ? 1 : 0; j(`pupil${d}`).x = 0.17 * bx; j(`pupil${d}`).y = 0.1 * by; j(`pupil${d}`).sx = 1 - 0.45 * q; j(`pupil${d}`).sy = 1 - 0.3 * q;
  }
  for (let i = 0; i < 3; i++) { const k = j(`kat${i + 1}`); k.a = clamp((s.katte ?? 0) - i, 0, 1); k.sy = ((s.now ?? 0) + i * 1.7) % 4.3 > 4.15 ? 0.1 : clamp((s.katte ?? 0) - i, 0.1, 1); }
}

// An arm like the leg of an old table: two turned pieces, a hand, four fingers and a thumb with too many joints. Runs to the right from its shoulder.
const UP = 2.6, LOW = 2.5;
function turned(l: LayerBuilder, len: number, w: number, s: number) {
  const r = (t: number) => w * (0.62 + 0.26 * Math.sin(t * 9 + s) * Math.sin(Math.PI * t) + 0.5 * Math.exp(-(((t - 0.03) / 0.05) ** 2)) + 0.42 * Math.exp(-(((t - 0.97) / 0.05) ** 2)) + 0.34 * Math.exp(-(((t - 0.5) / 0.04) ** 2))), up: Pt[] = [], low: Pt[] = [];
  for (let i = 0; i <= 24; i++) { const t = i / 24; up.push([t * len, -r(t)]); low.unshift([t * len, r(t)]); }
  cut(l, [...up, ...low], { paint: (x, y) => mix3(LIT, DARK, clamp(0.34 + (y / w) * 0.55 + 0.22 * grain(y * 1.4, x * 0.8), 0, 1)) as RGB, shade: LIFT, step: 0.08, fill: 0.1 }, 0.045);
  for (const t of [0.1, 0.44, 0.56, 0.9]) L(l, [[t * len, -r(t)], [t * len + 0.04, 0], [t * len, r(t)]], 0.02);
}
const FN = 4, FINGERS: [string, number, number, number, number][] = [['f1', 0.5, -0.25, 1.75, 0.1], ['f2', 0.62, -0.1, 2.15, 0.105], ['f3', 0.64, 0.07, 2.05, 0.1], ['f4', 0.55, 0.22, 1.6, 0.092], ['f5', 0.2, 0.26, 1.3, 0.11]];
export const SKABARM: PuppetDef = { free: 0.26, parts: [
  { name: 'over', at: [0, 0], draw: (l) => turned(l, UP, 0.3, 0) }, { name: 'under', on: 'over', at: [UP, 0], draw: (l) => turned(l, LOW, 0.25, 2) }, { name: 'haand', on: 'under', at: [LOW, 0] },
  ...FINGERS.flatMap(([n, x, y, len, w]) => chain(n, { n: FN, len, on: 'haand', at: [x, y], line: 0.04, edge: LINE, w: (t) => w * (1 - 0.62 * t) + 0.045 * Math.exp(-(((t * FN) % 1) ** 2) * 18), paint: (t, v) => mix3(mix3(LIT, MID, t), DARK, clamp(0.3 + v * 0.55, 0, 1)),
    more: (l, i, d) => { if (i === FN - 1) ink(l, [[d * 0.5, 0], [d * 1.0, 0.0], [d + 0.2, 0.03]], 0.05, { open: true, paint: '#150B14' }); else L(l, [[d * 0.15, -w * 0.5], [d * 0.2, 0], [d * 0.15, w * 0.5]], 0.012); } })),
  { name: 'flade', on: 'haand', at: [0, 0], draw: (l) => { cut(l, [[-0.18, -0.17], [0.12, -0.28], [0.5, -0.37], [0.72, -0.22], [0.76, 0.06], [0.64, 0.33], [0.3, 0.38], [-0.08, 0.22]], { paint: (x, y) => mix3(LIT, DARK, clamp(0.3 + y * 0.9 + 0.25 * grain(y, x), 0, 1)), shade: LIFT, step: 0.06 }, 0.04); for (const y of [-0.16, 0.0, 0.15]) L(l, [[0.05, y * 0.5], [0.35, y], [0.62, y * 1.1]], 0.012); } },
] };
/** From the shoulder x,y to the wrist at tx,ty. side -1: it is the one on the left. knaek: which way the elbow turns. vrid: the way the hand points, radians in its own picture. krum: how far the fingers are bent, 0 stiff .. 1 shut. spred: how far apart. */
export function moveArm(p: Puppet, s: { x: number; y: number; tx: number; ty: number; size: number; side: 1 | -1; knaek?: 1 | -1; vrid?: number; krum?: number; spred?: number }) {
  p.x = s.x; p.y = s.y; p.size = s.size; p.flip = s.side; const dx = ((s.tx - s.x) / s.size) * s.side, dy = (s.ty - s.y) / s.size, D = clamp(Math.hypot(dx, dy), 0.4, UP + LOW - 0.03), b = s.knaek ?? 1;
  const a = Math.acos(clamp((UP * UP + D * D - LOW * LOW) / (2 * UP * D), -1, 1)) * b, e = (Math.PI - Math.acos(clamp((UP * UP + LOW * LOW - D * D) / (2 * UP * LOW), -1, 1))) * b, over = Math.atan2(dy, dx) - a;
  p.joint('over').r = over; p.joint('under').r = e; p.joint('haand').r = (s.vrid ?? over + e) - over - e;
  const k = s.krum ?? 0.1, sp = s.spred ?? 0.5; FINGERS.forEach(([n], i) => curl(p, n, FN, (_t, q) => (q === 1 ? (i - 1.5) * 0.3 * sp + (i === 4 ? 0.75 - 0.5 * k : 0) + k * 0.25 : k * 0.62 * (i === 4 ? 0.7 : 1))));
}
