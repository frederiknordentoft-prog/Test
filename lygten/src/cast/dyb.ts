// Dyb: something the size of a hill that lives on light. A wet hump, one eye as large as a house, and far too many arms.
import { clamp, lerp, smooth } from '../core/math';
import { hex, type RGB } from '../core/palette';
import { rng } from '../core/rng';
import { LayerBuilder, Mat, mix3 } from '../paper/builder';
import { curve, type Pt } from '../paper/geom';
import { chain, curl, ink, type PartDef, type Puppet, type PuppetDef } from '../stage/puppet';

const DEEP = hex('#08182A'), BODY = hex('#17424C'), WET = hex('#54928A'), PALE = hex('#C3D6B4'), EDGE = '#08131C';
/** Middle of the eye, and half its width and height, before the hump is made larger. */
export const EYE = { x: 0.3, y: -4.5, w: 2.75, h: 2.2 };
const noise = (x: number, y: number) => 0.5 + 0.25 * Math.sin(x * 1.7 + 2.1 * Math.sin(y * 0.9)) + 0.25 * Math.sin(y * 2.3 + 1.6 * Math.sin(x * 1.1 + 1));
const crest: Pt[] = [[-8.4, 3, 1], [-7.75, 0.2], [-7.3, -1.5], [-6.75, -3.0], [-5.95, -4.2], [-5.6, -5.7], [-4.5, -7.05], [-3.1, -7.6], [-1.7, -8.5], [0.2, -8.95], [2.0, -8.55], [3.2, -7.75], [4.5, -7.2], [5.45, -5.8], [5.9, -4.3], [6.95, -2.8], [7.4, -0.8], [8.3, 3, 1]];
const inner = (a: number, b: number, k: number): Pt[] => crest.slice(a, b).map(([x, y]) => [x * (1 - k * 0.11), y + k * 0.36 * (1 - Math.abs(x) / 9)]);
/** Wet skin: lit from the upper left, darker below, mottled. */
const skin = (x: number, y: number): RGB => {
  const q = clamp(-y / 8.6, 0, 1), lit = clamp(0.25 + 0.75 * q - 0.055 * x + 0.34 * (noise(x, y) - 0.5), 0, 1);
  return mix3(DEEP, mix3(BODY, WET, smooth(0.72, 1.12, lit)), smooth(0.05, 0.85, lit));
};
const ring = (w: number, h: number, n = 22, x0 = 0, y0 = 0): Pt[] => Array.from({ length: n }, (_, i): Pt => { const a = (i / n) * Math.PI * 2; return [x0 + Math.cos(a) * w * (1 + 0.02 * Math.sin(a * 3)), y0 + Math.sin(a) * h * (1 + 0.025 * Math.sin(a * 2 + 1))]; });

function body(l: LayerBuilder) {
  const r = rng(41);
  l.sheet(crest, { paint: skin, shade: null, step: 0.2, fill: 0.42, depth: 1.1, line: 0.4 }); ink(l, crest.slice(1, -1), 0.085, { open: true, step: 0.2, taper: false, paint: EDGE });
  // Where the sky lies on the wet of it.
  for (const [p, w, c] of [[inner(3, 11, 0.55), 0.1, '#A6CCC2'], [inner(4, 9, 1.35), 0.06, '#5E9C94'], [inner(10, 13, 0.6), 0.07, '#84B8AE'], [inner(13, 16, 0.5), 0.045, '#4F8A84']] as [Pt[], number, string][]) l.strip(p, (t) => w * Math.sin(Math.PI * clamp(0.04 + 0.92 * t, 0, 1)) * (0.6 + 0.6 * Math.abs(Math.sin(t * 13))), { paint: c, mat: Mat.sheet, line: 0, shade: null, step: 0.2 });
  // Folds that gather round the eye, heavy above it like a brow.
  const fold = (p: Pt[], w = 0.045) => { ink(l, p, w, { open: true, step: 0.25, paint: '#07141F' }); l.strip(p.map(([x, y]): Pt => [x + 0.03, y + 0.11]), (t) => 0.055 * Math.sin(Math.PI * clamp(t, 0.03, 0.97)), { paint: '#35706E', mat: Mat.sheet, line: 0, shade: null, step: 0.3 }); };
  for (let i = 0; i < 6; i++) { const k = 1.34 + 0.17 * i, a0 = Math.PI * (1.06 + 0.12 * r()), a1 = Math.PI * (1.92 - 0.2 * r()), p: Pt[] = []; for (let n = 0; n <= 7; n++) { const a = lerp(a0, a1, n / 7); p.push([EYE.x + Math.cos(a) * EYE.w * k, EYE.y + Math.sin(a) * EYE.h * k * 0.9 + 0.14 * Math.sin(n * 2.1 + i)]); } if (p.every(([x, y]) => y > -8.1 + 0.08 * x * x)) fold(p, 0.05); }
  // Below it the skin hangs, as on something very old.
  for (let i = 0; i < 11; i++) { const u = (i - 5) / 5, x = EYE.x + u * 3.9, y = EYE.y + EYE.h * (1.52 - 0.95 * u * u) + 0.3 * r(), h = 1.3 + 2 * r(); fold([[x, y], [x + u * 0.5 + 0.12, y + h * 0.35], [x + u * 0.8 - 0.1, y + h * 0.7], [x + u * 1.3, y + h]], 0.04); }
  for (const p of [[[-1.9, -5.6], [-0.9, -5.2], [0.3, -5.35], [1.2, -5.05]], [[-1.2, -4.3], [-0.2, -4.0], [0.9, -4.25], [2.2, -3.9]], [[-2.2, -3.6], [-1.3, -3.1], [-0.5, -3.25]], [[1.0, -6.3], [1.9, -5.9], [2.6, -5.95]], [[0.4, -3.0], [1.1, -2.5], [2.0, -2.7]]] as Pt[][]) fold(p, 0.03);
  // Warts, large ones with a shine, and shells that have sat there for a hundred years.
  for (let i = 0; i < 74; i++) { const x = -6.6 + 13.2 * r(), y = -8 + 8 * r(), e = Math.hypot((x - EYE.x) / (EYE.w * 1.36), (y - EYE.y) / (EYE.h * 1.4)), s = 0.07 + 0.19 * r() ** 2; if ((e < 1 && i % 3) || y < -8.1 + 0.19 * x * x * 0.95) continue; const c = skin(x, y); l.sheet(ring(s * 1.15, s, 8, x, y), { paint: (px, py) => mix3(mix3(c, WET, 0.5), DEEP, clamp(0.5 + (py - y) / s * 0.5 + (px - x) / s * 0.2, 0, 1)), shade: { dx: 0.05, dy: 0.08, soft: 0.1, alpha: 0.4 }, step: s * 0.5, depth: 0.1, line: 0.2 }); if (s > 0.14) l.strip([[x - s * 0.6, y - s * 0.3], [x - s * 0.2, y - s * 0.62], [x + s * 0.2, y - s * 0.6]], () => s * 0.1, { paint: '#A9CDB8', mat: Mat.sheet, line: 0, shade: null, step: 0.08 }); }
  for (const [x, y, s] of [[4.7, -4.9, 0.3], [5.15, -4.4, 0.24], [4.55, -4.3, 0.2], [-4.9, -2.2, 0.32], [-4.35, -1.75, 0.24], [-5.3, -1.6, 0.22], [1.9, -7.5, 0.22], [2.35, -7.25, 0.17]] as const) { l.sheet(ring(s, s * 0.86, 9, x, y), { paint: (px, py) => mix3(hex('#A9B5A6'), hex('#3E5558'), clamp(0.5 + (py - y) / s * 0.5 + (px - x) / s * 0.3, 0, 1)), shade: { dx: 0.05, dy: 0.09, soft: 0.1, alpha: 0.5 }, step: 0.08, depth: 0.24, line: 0.4 }); for (let k = 0; k < 6; k++) { const a = k * 1.05 + x; ink(l, [[x + Math.cos(a) * s * 0.4, y + Math.sin(a) * s * 0.34], [x + Math.cos(a) * s * 0.9, y + Math.sin(a) * s * 0.78]], 0.014, { open: true, paint: '#2C4046' }); } l.sheet([[x - s * 0.3, y + s * 0.04, 1], [x - s * 0.05, y - s * 0.16], [x + s * 0.3, y - s * 0.02, 1], [x + s * 0.02, y + s * 0.13]], { paint: '#0E1C24', mat: Mat.ink, shade: null, step: 0.06, depth: 0.1 }); }
  // Weed it has come up through.
  for (const [x, y, h] of [[-3.3, -7.55, 2.6], [-3.05, -7.7, 1.7], [-3.6, -7.35, 1.9], [3.9, -7.15, 2.1], [4.15, -6.95, 1.4], [-6.1, -3.4, 1.9], [6.0, -3.7, 1.8]] as const) { const d = Math.sign(x); l.strip([[x - d * 0.5, y - 0.02], [x, y + 0.02], [x + d * 0.34, y + h * 0.3], [x + d * 0.36, y + h * 0.65], [x + d * 0.52, y + h]], (t) => 0.13 * (0.6 + 0.5 * Math.sin(t * 15 + x)) * (1 - 0.7 * t) + 0.02, { paint: (_x, v) => mix3(hex('#3C6A50'), hex('#10303A'), clamp((v - y) / h, 0, 1)), mat: Mat.sheet, shade: { dx: 0.06, dy: 0.05, soft: 0.1, alpha: 0.5 }, step: 0.14, line: 0.3 }); }
}
function ball(l: LayerBuilder) {
  l.sheet(ring(EYE.w, EYE.h, 26), { paint: (x, y) => mix3(mix3(hex('#EAF3DC'), hex('#A9CDB6'), smooth(0.2, 0.85, Math.hypot(x / EYE.w, y / EYE.h))), hex('#3D6E6A'), 0.85 * smooth(0.5, 1.05, Math.hypot(x / EYE.w, (y + 0.9) / EYE.h) * (y < 0.4 ? 0.62 : 1) + (y < -EYE.h * 0.45 ? 0.35 * (-y / EYE.h) : 0))), mat: Mat.sheet, shade: null, step: 0.2, fill: 0.34, depth: 1.1, line: 0 });
  const r = rng(6); for (let i = 0; i < 17; i++) { const a = (i / 17) * 6.283 + 0.2 * r(), q = 0.52 + 0.16 * r(), m = a + 0.14 * (r() - 0.5), at = (k: number, b: number): Pt => [Math.cos(b) * EYE.w * k, Math.sin(b) * EYE.h * k]; l.strip([at(1, a), at(0.85, m), at(q, a + 0.1 * (r() - 0.5))], (t) => 0.026 * (1 - 0.8 * t), { paint: '#5D9C8C', mat: Mat.sheet, line: 0, shade: null, step: 0.12 }); }
}
function iris(l: LayerBuilder) {
  const R = 1.42, r = rng(12);
  l.sheet(ring(R, R, 24), { paint: (x, y) => { const d = Math.hypot(x, y) / R, a = Math.atan2(y, x); return mix3(mix3(hex('#D9CF7A'), hex('#3F9A82'), smooth(0.34, 0.62, d + 0.06 * Math.sin(a * 9))), hex('#0C2F38'), smooth(0.66, 1, d + 0.05 * Math.sin(a * 13 + 1))); }, mat: Mat.sheet, shade: { dx: 0, dy: 0.08, soft: 0.22, alpha: 0.5 }, step: 0.14, fill: 0.15, depth: 0.55, line: 0 });
  for (let i = 0; i < 46; i++) { const a = (i / 46) * 6.283, q = 0.5 + 0.12 * r(), e = 0.8 + 0.14 * r(); l.strip([[Math.cos(a) * R * q, Math.sin(a) * R * q], [Math.cos(a + 0.03) * R * (q + e) / 2, Math.sin(a + 0.03) * R * (q + e) / 2], [Math.cos(a) * R * e, Math.sin(a) * R * e]], (t) => 0.02 * (0.5 + Math.sin(Math.PI * t)), { paint: i % 3 ? '#8FD0A8' : '#123F46', mat: Mat.sheet, line: 0, shade: null, step: 0.12 }); }
  ink(l, ring(R, R, 24), 0.05, { step: 0.12, paint: '#071A22' });
}
/** A wavering slot, as such animals have it. */
function pupil(l: LayerBuilder) { l.sheet([[-0.98, -0.02], [-0.86, -0.34], [-0.46, -0.42], [0, -0.36], [0.46, -0.42], [0.86, -0.34], [0.98, -0.02], [0.8, 0.28], [0.42, 0.42], [0, 0.46], [-0.42, 0.42], [-0.8, 0.28]], { paint: '#02070D', mat: Mat.ink, shade: null, step: 0.07, depth: 0.24, fill: 0.2 }); }
const lid = (up: boolean) => (l: LayerBuilder) => {
  const s = up ? -1 : 1, w = EYE.w + 0.22, h = EYE.h + 0.22, p: Pt[] = [];
  for (let i = 0; i <= 12; i++) { const a = Math.PI * (i / 12); p.push([-Math.cos(a) * w, s * Math.sin(a) * h]); }
  const edge: Pt[] = [[w * 0.66, up ? 0.28 : 0.2], [0, up ? 0.44 : 0.34], [-w * 0.66, up ? 0.28 : 0.2]];
  // Drawn around the hinge: the far rim of the eye.
  const oy = -s * h, shift = (q: Pt): Pt => [q[0], q[1] + oy, q[2]], paint = (x: number, y: number) => mix3(skin(x + EYE.x, y - oy + EYE.y), up ? WET : DEEP, up ? 0.1 * smooth(h * 0.4, h, Math.abs(y)) : 0.18);
  l.sheet([...p, ...edge].map(shift), { paint, shade: up ? { dx: 0, dy: 0.16, soft: 0.3, alpha: 0.5 } : null, step: 0.18, fill: 0.4, depth: 0.55, line: 0 });
  for (const k of up ? [0.22, 0.5] : [0.3, 0.6]) ink(l, [[-w * (0.5 + 0.3 * k), s * h * (0.72 - k * 0.6)], [-w * 0.2, s * h * (0.5 - k * 0.5) + 0.3], [w * (0.3 + 0.2 * k), s * h * (0.56 - k * 0.5) + 0.26]].map((q) => shift(q as Pt)), 0.028, { open: true, step: 0.25, paint: '#07141F' });
  ink(l, [[w, 0], ...edge, [-w, 0]].map((q) => shift(q as Pt)), 0.06, { open: true, step: 0.2, paint: EDGE });
};
const FALL = [[-5.6, -4.3, 3.9], [-4.4, -6.2, 4.6], [-2.9, -7.5, 3.6], [2.9, -7.5, 4.2], [4.5, -6.2, 4.6], [5.7, -4.2, 3.8]] as const;
export const DYB: PuppetDef = { free: 0.26, parts: [
  { name: 'krop', at: [0, 0], draw: body },
  { name: 'aeble', on: 'krop', at: [EYE.x, EYE.y], free: 0.62, draw: ball },
  { name: 'iris', on: 'aeble', at: [0, 0], free: 0.62, draw: iris }, { name: 'pupil', on: 'iris', at: [0, 0], free: 0.9, draw: pupil },
  // Full of light: what it looks like when it has had enough.
  { name: 'fuld', on: 'aeble', at: [0, 0], free: 1, draw: (l) => { l.sheet(ring(EYE.w, EYE.h, 26), { paint: (x, y) => mix3(hex('#FFFFF6'), hex('#FFE9A6'), smooth(0.35, 1, Math.hypot(x / EYE.w, y / EYE.h))), mat: Mat.ink, shade: null, step: 0.2, fill: 0.4, depth: 0.55, line: 0 }); l.glow(0, 0, EYE.w * 2.1, EYE.h * 2.1, '#FFE2A0'); } },
  { name: 'glimt', on: 'aeble', at: [0, 0], free: 1, draw: (l) => { for (const [x, y, s] of [[-0.75, -0.85, 0.34], [0.85, 0.8, 0.12]] as const) l.sheet([[x - s, y + s * 0.2], [x - s * 0.3, y - s * 0.55], [x + s, y - s * 0.3], [x + s * 0.4, y + s * 0.55]], { paint: '#FBFFF2', mat: Mat.ink, shade: null, step: 0.08, depth: 0.1 }); } },
  { name: 'laagU', on: 'krop', at: [EYE.x, EYE.y + EYE.h + 0.22], draw: lid(false) }, { name: 'laagO', on: 'krop', at: [EYE.x, EYE.y - EYE.h - 0.22], draw: lid(true) },
  { name: 'rand', on: 'krop', at: [EYE.x, EYE.y], draw: (l) => {
    const rag = (k: number): Pt[] => Array.from({ length: 26 }, (_, i): Pt => { const a = (i / 26) * Math.PI * 2, q = k + 0.1 * Math.sin(a * 5 + 1) * Math.sin(a * 2), up = Math.sin(a) < 0 ? 0.9 : 1.04; return [Math.cos(a) * (EYE.w + q), Math.sin(a) * (EYE.h + q) * up - 0.12 * Math.cos(a)]; }), p = rag(0.2);
    l.strip([...p, p[0]!, p[1]!], (t) => 0.3 + 0.08 * Math.sin(t * 27) + 0.2 * Math.max(0, Math.sin(Math.PI * (2 * t - 1))) ** 2, { paint: (x, y) => mix3(skin(x * 1.3 + EYE.x, y * 1.3 + EYE.y), y < 0 ? WET : DEEP, y < 0 ? 0.16 : 0.34), mat: Mat.sheet, line: 0.35, shade: { dx: 0.03, dy: 0.18, soft: 0.3, alpha: 0.6 }, step: 0.18 });
    ink(l, [...rag(-0.08), rag(-0.08)[0]!], 0.07, { step: 0.16, paint: EDGE, open: true, taper: false });
    for (const [k, a, b] of [[0.5, 1, 10], [0.44, 13, 25], [0.32, 15, 22], [0.3, 3, 8]] as const) ink(l, rag(k).slice(a, b), 0.04, { open: true, step: 0.2, paint: EDGE });
  } },
  // Sea running off it, each one from its top down.
  ...FALL.map(([x, y, h], i): PartDef => ({ name: `foss${i}`, on: 'krop', at: [x, y], free: 0.45, draw: (l) => { const d = Math.sign(x), r = rng(i + 3); for (let k = 0; k < 6; k++) { const q = (k - 2.5) * 0.2, m = h * (0.6 + 0.5 * r()); l.strip([[q * 0.7, 0.1 * Math.abs(q)], [q + d * 0.16 * m * 0.4, m * 0.35], [q + d * 0.3 * m * 0.7, m * 0.7], [q + d * 0.34 * m, m]], (t) => (0.035 + 0.02 * k % 0.05) * Math.sin(Math.PI * clamp(0.1 + 0.9 * t, 0, 1)) ** 0.6 * (1 + 0.3 * Math.sin(t * 19 + k)), { paint: k % 2 ? '#DDEDE2' : '#9CC3BE', mat: Mat.sheet, line: 0, shade: null, step: 0.2 }); } } })),
] };
/** aaben 0..1: how far the eye is open. se: where it looks, -1..1 each way. fuld: how full of light it is. pupil: 1 as drawn, larger when it wants something. foss: how much water still runs off it. */
export function moveDyb(p: Puppet, s: { aaben: number; se?: [number, number]; now: number; fuld?: number; pupil?: number; foss?: number; fald?: number }) {
  const j = (n: string) => p.joint(n), a = s.aaben, [x, y] = s.se ?? [0, 0], q = Math.min(1, 1 / Math.max(1, Math.hypot(x, y))), breath = Math.sin(s.now * 0.9), pu = s.pupil ?? 1, f = s.foss ?? 0;
  j('krop').sy = 1 + 0.008 * breath; j('krop').sx = 1 - 0.004 * breath;
  j('iris').x = 1.12 * x * q; j('iris').y = 0.74 * y * q; j('iris').sx = 1 - 0.16 * Math.abs(x * q); j('iris').sy = 1 - 0.14 * Math.abs(y * q); j('iris').r = 0.06 * Math.sin(s.now * 0.5);
  j('pupil').sx = 0.9 + 0.1 * pu; j('pupil').sy = pu * (1 + 0.05 * Math.sin(s.now * 2.3));
  // Shut, it is not there at all: only skin.
  j('laagO').sy = 1 - 0.74 * a; j('laagU').sy = 1 - 0.88 * a; for (const n of ['aeble', 'rand', 'laagO', 'laagU']) j(n).a = smooth(0, 0.07, a); j('fuld').a = s.fuld ?? 0; j('glimt').a = 1 - 0.6 * (s.fuld ?? 0);
  FALL.forEach((_, i) => { const g = j(`foss${i}`); g.a = f * (0.75 + 0.25 * Math.sin(s.now * 9 + i * 2)); g.sy = 0.4 + 0.6 * (s.fald ?? 1); g.sx = 0.9 + 0.12 * Math.sin(s.now * 11 + i); });
}

/** One arm: it starts at 0,0 and runs to the right, suckers below. Turn it with `arm`. far: its root is thin and dark, for it comes from a long way off. */
export const armDef = (len: number, w: number, n = 20, free = 0.3, far = false): PuppetDef => {
  const wide = (t: number) => (w * (1 - 0.9 * t ** 0.85) + 0.035) * (far ? 0.3 + 0.7 * smooth(0, 0.17, t) : 1), d = len / n, seed = len * 3 + w;
  const parts = chain('a', { n, len, w: wide, line: 0.05, edge: EDGE, paint: (t, v) => mix3(v < 0.12 ? mix3(BODY, WET, clamp(-v * 1.1 - 0.12 + 0.3 * (noise(t * 19 + seed, v * 2) - 0.5), 0, 1)) : mix3(BODY, PALE, clamp((v - 0.12) * 1.25, 0, 0.8)), DEEP, clamp(0.32 - t * 0.3 + 0.35 * smooth(0.75, 1, v) + (far ? 0.6 * (1 - smooth(0, 0.16, t)) : 0), 0, 1)) });
  // Shine and suckers lie on top of all the pieces, or the next piece would cover them.
  for (let i = 0; i < n; i++) parts.push({ name: `s${i + 1}`, on: `a${i + 1}`, at: [0, 0], draw: (l) => {
    const t0 = (i + 0.5) / n, a = wide(t0), k = Math.max(1, Math.round(d / (a * 0.86)));
    l.strip([[-0.02, -wide(i / n) * 0.62], [d * 0.5, -a * 0.64], [d + 0.02, -wide((i + 1) / n) * 0.62]], (t) => a * 0.1 * (0.7 + 0.5 * Math.sin(t * 3 + i * 1.7)), { paint: '#9CC9B4', mat: Mat.sheet, line: 0, shade: null, step: d / 2.5 });
    if (i % 3 === 1) l.sheet(ring(a * 0.17, a * 0.12, 7, d * 0.4, -a * (0.15 + 0.2 * Math.sin(i))), { paint: '#123236', shade: null, step: 0.08, depth: 0.1, line: 0 });
    if (i < n - 1) for (let q = 0; q < k; q++) { const x = (q + 0.5) * d / k, s = Math.min(a * 0.38, d / k * 0.47), y = a * (0.66 + 0.1 * ((i * k + q) % 2)); const o = (k: number, paint: string | ((x: number, y: number) => RGB), mat: 0 | 3, dy = 0, depth = 0) => l.sheet(ring(s * k, s * k * 0.82, 7, x, y + dy), { paint, mat, shade: null, step: Math.max(0.05, s * 0.8), depth, line: 0 }); o(1.14, '#14303A', Mat.ink); o(1, (_px, py) => mix3(hex('#F0EBD0'), hex('#8FA791'), clamp(0.5 + (py - y) / s * 0.6, 0, 1)), Mat.sheet, 0, 0.1); if (a > 0.11) o(0.5, '#2B4B4C', Mat.ink, s * 0.06); }
  } });
  return { free, parts: parts.map((q) => ({ ...q, free })) };
};
/** Turn all its joints: f gives the turn at each, t 0 at the root .. 1 at the tip. */
export const arm = (p: Puppet, f: (t: number) => number) => curl(p, 'a', p.def.parts.filter((q) => q.name[0] === 's').length, f);
/** The way every piece of an arm points when it lies along a line that starts at its root: as many turns as it has joints, the last of the line goes on, rolled up by `roll` a joint. */
export function along(p: Puppet, pts: readonly Pt[], roll = 0): number[] {
  const n = p.def.parts.filter((q) => q.name[0] === 's').length, d = p.def.parts.find((q) => q.name === 'a2')!.at[0] * p.size, c = curve(pts as Pt[], d / 5), out: number[] = []; let i = 0, x = c[0]![0], y = c[0]![1], a = 0;
  for (let k = 0; k < n; k++) { let hit = false; for (; i < c.length; i++) { const q = c[i]!; if (Math.hypot(q[0] - x, q[1] - y) >= d) { hit = true; break; } } if (hit) { const q = c[i]!, b = Math.atan2(q[1] - y, q[0] - x); a += Math.atan2(Math.sin(b - a), Math.cos(b - a)); } else a += roll; x += Math.cos(a) * d; y += Math.sin(a) * d; out.push(a); }
  return out;
}
/** Halfway between two ways of lying; lag: how much later the tip follows, 0..1. */
export const between = (a: readonly number[], b: readonly number[], k: number, lag = 0.4) => a.map((v, i) => { const t = (i / a.length) * lag; return lerp(v, b[i]!, smooth(t, t + 1 - lag, k)); });
/** Lay it out, seen from outside; live: how much it crawls by itself. */
export function lay(p: Puppet, x: number, y: number, way: readonly number[], now: number, live = 0.05) { p.x = x; p.y = y; const w = way.map((v, i) => v + live * Math.sin(i * 0.5 - now * 2.1) * (0.3 + i / way.length)); arm(p, () => 0); w.forEach((v, i) => { const r = v - (i ? w[i - 1]! : 0); p.joint(`a${i + 1}`).r = r; p.joint(`a${i + 1}_`).r = r; }); }
