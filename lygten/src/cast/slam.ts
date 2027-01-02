// Slam: the bog itself, got up. A wave of mud and black water with a mouth and ten pale eyes, leaning to the left. About 10 tern high out of the water, 0,0 at the waterline.
// And what belongs to it: its eyes alone out in the mist, and voices, which are seen as rings in the air.
import { clamp, lerp } from '../core/math';
import { hex, type RGB } from '../core/palette';
import { rng } from '../core/rng';
import { Mat, mix3, type LayerBuilder } from '../paper/builder';
import type { Pt } from '../paper/geom';
import { chain, curl, cut, ink, type PartDef, type Puppet, type PuppetDef } from '../stage/puppet';

const LIT = hex('#9C9C62'), MOSS = hex('#56613F'), MUD = hex('#323B2C'), DEEP = hex('#141D1A'), EDGE = '#0C1413';
type Eye = readonly [x: number, y: number, r: number, tilt: number];
/** One eye: the hollow it lies in, the pale ball, the slit. They close as an eye does, by getting narrow. */
function eye(i: number, [x, y, r]: Eye, on: string | undefined, hollow: boolean, shine = 1): PartDef[] {
  const ring = (kx: number, ky: number): Pt[] => Array.from({ length: 9 }, (_, k): Pt => { const a = (k / 9) * 6.2832 + 0.3; return [Math.cos(a) * r * kx * (1 + 0.05 * Math.sin(k * 2.3 + i)), Math.sin(a) * r * ky * (1 + 0.06 * Math.sin(k * 1.7 + i))]; });
  return [
    { name: `hul${i}`, on, at: [x, y], draw: !hollow ? undefined : (l) => { l.sheet(ring(1.45, 1.35), { paint: (_u, v) => mix3(hex('#0E1716'), MUD, clamp(0.25 + (v / r) * 0.45, 0, 1)), shade: null, line: 0, step: 0.1, depth: 0.24 }); ink(l, [[-r * 1.3, r * 0.1], [-r * 0.2, r * 0.34], [r * 1.25, r * 0.05]], 0.05, { open: true, paint: EDGE }); ink(l, [[-r * 1.2, -r * 0.75], [0, -r * 1.4], [r * 1.2, -r * 0.7]], 0.045, { open: true, paint: EDGE }); } },
    { name: `laag${i}`, on: `hul${i}`, at: [0, 0], draw: !hollow ? undefined : (l) => { l.sheet(ring(1.12, 1.02), { paint: (_u, v) => mix3(MOSS, DEEP, clamp(0.35 + (v / r) * 0.55, 0, 1)), shade: null, line: 0.5, step: 0.09, depth: 0.24, fill: 0.3 }); for (const [k, w] of [[0.34, 0.05], [0.02, 0.02], [-0.3, 0.018]] as const) ink(l, [[-r * 1.02, r * (k - 0.3)], [-r * 0.3, r * (k + 0.06)], [r * 0.4, r * (k + 0.04)], [r * 1.02, r * (k - 0.32)]], w, { open: true, paint: EDGE }); } },
    { name: `glans${i}`, on: `hul${i}`, at: [0, 0], free: 0.95, draw: (l) => { for (let k = 0; k < shine; k++) l.glow(0, 0, (r * 2.9 + 0.25) * (1 + 0.5 * (shine - 1)) / (k + 1), (r * 2.7 + 0.25) * (1 + 0.5 * (shine - 1)) / (k + 1), '#7C8F38'); } },
    { name: `oje${i}`, on: `hul${i}`, at: [0, 0], free: 0.96, draw: (l) => {
      const c = ring(1, 0.94); l.sheet(c, { paint: (u, v) => { const d = Math.hypot(u - r * 0.1, v + r * 0.12) / r; return d < 0.55 ? mix3(hex('#FBFBD8'), hex('#E6EE9A'), d / 0.55) : mix3(hex('#E6EE9A'), hex('#8FA24A'), clamp((d - 0.55) * 1.9, 0, 1)); }, mat: Mat.ink, shade: null, step: 0.06, depth: 0.24, fill: 0.12 }); ink(l, c, hollow ? 0.05 : 0.028, { paint: hollow ? EDGE : '#4C5E28', step: 0.08 });
      for (let k = 0; k < 7; k++) { const a = k * 0.9 + i; ink(l, [[Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.85], [Math.cos(a + 0.12) * r * 0.66, Math.sin(a + 0.12) * r * 0.62]], 0.012, { open: true, paint: '#7E8F43' }); }
    } },
    { name: `pup${i}`, on: `oje${i}`, at: [0, 0], free: 0.9, draw: (l) => { l.sheet([[0, -r * 0.7, 1], [r * 0.17, 0], [0, r * 0.7, 1], [-r * 0.17, 0]], { paint: '#0B1210', mat: Mat.ink, shade: null, step: 0.04, depth: 0.1 }); l.sheet([[r * 0.14, -r * 0.34], [r * 0.26, -r * 0.45], [r * 0.36, -r * 0.32], [r * 0.24, -r * 0.22]], { paint: '#FFFFFF', mat: Mat.ink, shade: null, step: 0.04, depth: 0, line: 0 }); } },
    // The upper lid hangs over it, lowest towards the middle of the face: it does not stare, it aims.
    { name: `vip${i}`, on: `oje${i}`, at: [0, 0], free: hollow ? undefined : 0.05, draw: (l) => { const c: Pt[] = [[-r * 1.0, -r * 0.34, 1], [-r * 0.86, -r * 0.66], [-r * 0.3, -r * 1.0], [r * 0.4, -r * 0.98], [r * 0.92, -r * 0.5], [r * 1.02, -r * 0.05, 1], [r * 0.5, -r * 0.4], [-r * 0.2, -r * 0.52]]; l.sheet(c, { paint: (_u, v) => mix3(hollow ? MOSS : hex('#2A4A2C'), hollow ? DEEP : hex('#14281F'), clamp(1.1 + v / r, 0, 1)), shade: null, line: 0, step: 0.07, depth: 0.1 }); ink(l, [[-r * 1.04, -r * 0.36], [-r * 0.2, -r * 0.52], [r * 0.5, -r * 0.4], [r * 1.07, -r * 0.03]], (hollow ? 0.05 : 0.024) * Math.min(1, r * 1.3), { open: true, paint: EDGE }); } },
  ];
}
/** open: how wide eye i is, 0..1. slit: whether there is a pupil in the light. look: where they look, -1..1 both ways. */
type Gaze = { open?: (i: number) => number; slit?: number; look?: readonly [number, number]; /** 0..1: from a small light to the whole eye. */ stor?: number };
function gaze(p: Puppet, at: readonly Eye[], g: Gaze, now: number) {
  at.forEach((e, i) => {
    const k = clamp(g.open?.(i) ?? 1, 0, 1), blink = ((now * 0.9 + i * 1.37) % 7) > 6.8 ? 0.15 : 1, a = k * (g.slit === 0 ? 1 : blink), [lx, ly] = g.look ?? [-0.6, 0.4], r = e[2];
    p.joint(`hul${i}`).r = e[3]; const big = lerp(Math.min(1, 0.17 / r), 1, g.stor ?? 1); p.joint(`oje${i}`).sx = big; p.joint(`oje${i}`).sy = Math.max(0.03, a) * big; p.joint(`oje${i}`).a = a < 0.05 ? 0 : 1; p.joint(`vip${i}`).a = clamp((g.slit ?? 1) * 1.5 - 0.5, 0, 1); p.joint(`glans${i}`).a = a * (0.75 + 0.25 * Math.sin(now * 1.3 + i * 2)); p.joint(`glans${i}`).sx = p.joint(`glans${i}`).sy = (0.6 + 0.4 * a) * lerp(Math.min(1, 0.55 + 0.1 / r), 1, g.stor ?? 1);
    const q = p.joint(`pup${i}`), s = Math.sin(now * 0.5 + i) * 0.04; q.x = r * (lx * 0.34 + s); q.y = r * ly * 0.3; q.r = -e[3]; q.a = g.slit ?? 1; q.sx = 0.4 + 0.6 * (g.slit ?? 1);
  });
}

// --- the whole of it
const EYES: Eye[] = [[-4.35, -1.55, 0.34, -0.35], [-2.75, -2.35, 0.98, -0.2], [-1.0, -3.35, 0.42, 0.1], [-1.2, -1.45, 0.3, 0.25], [0.75, -2.35, 0.74, 0.16], [2.0, -3.15, 0.27, 0.35], [-4.0, -0.75, 0.22, -0.2], [2.45, -1.3, 0.44, 0.3], [-0.35, -0.5, 0.2, 0], [1.2, -0.95, 0.24, 0.1]];
const mud = (x: number, y: number, top: number, low: number): RGB => { const k = clamp((y - top) / (low - top) + 0.05 * Math.sin(x * 2.1 + y * 0.6) + 0.04 * Math.sin(x * 5.3) - (x < 0 ? 0 : -0.03 * x), 0, 1); return k < 0.22 ? mix3(LIT, MOSS, k / 0.22) : k < 0.6 ? mix3(MOSS, MUD, (k - 0.22) / 0.38) : mix3(MUD, DEEP, (k - 0.6) / 0.4); };
/** A lower edge that drips: from x0 to x1 (leftwards or rightwards), hanging down by up to `deep`. */
function dripping(r: () => number, pts: readonly (readonly [number, number])[], deep: number, gap = 0.55): Pt[] {
  const out: Pt[] = []; for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i]!, b = pts[i + 1]!, n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / gap));
    for (let k = 0; k < n; k++) { const t = k / n, d = (b[0] - a[0]) / n, x = lerp(a[0], b[0], t), y = lerp(a[1], b[1], t), h = deep * (0.25 + 0.75 * r() * r()) ; out.push([x, y], [x + d * 0.32, y + h * 0.8], [x + d * 0.45, y + h], [x + d * 0.6, y + h * 0.75]); } }
  return [...out, [pts[pts.length - 1]![0], pts[pts.length - 1]![1]]];
}
/** Where the mud has run: long strokes down the form, light beside dark. */
function runs(l: LayerBuilder, r: () => number, n: number, x0: number, x1: number, y: (x: number) => number, len: number, paints: readonly string[]) {
  for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * ((i + r() * 0.8) / n), a = y(x) + r() * len * 0.7, h = len * (0.3 + 0.7 * r()), s = 0.16 * (r() - 0.5); l.strip([[x, a], [x + s, a + h * 0.5], [x + s * 0.4, a + h]], (t) => (0.03 + 0.06 * r()) * Math.sin(Math.PI * clamp(t * 0.9 + 0.08, 0, 0.98)) ** 0.5 * 1 + 0.012, { paint: paints[i % paints.length]!, mat: Mat.sheet, line: 0, shade: null, step: 0.3 }); }
}
const HANG = [[-5.3, 0.1, 2.6], [-4.3, 0.45, 1.5], [-3.1, 0.7, 3.4], [-0.9, 0.8, 1.7], [2.7, 1.5, 3.2], [-2.0, 0.6, 2.4], [0.9, 1.0, 3.6]] as const;
/** The mouth: a line from its right corner to its left tip. The lower lip hangs from both ends and sinks as it opens. */
const A: Pt = [1.7, 0.75], B: Pt = [-5.6, -0.15], N_LIP = 12, CHORD = Math.hypot(B[0] - A[0], B[1] - A[1]), TILT = Math.atan2(A[1] - B[1], A[0] - B[0]), MID: [number, number] = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
const lipW = (t: number) => 0.2 + 0.52 * Math.sin(Math.PI * clamp(t * 0.86 + 0.09, 0, 1)) ** 0.8;
/** In the mouth's own coordinates: x along the line, y down into the opening. */
const sag = (t: number, deep: number): Pt => { const a = Math.PI * t; return [(CHORD / 2) * Math.cos(a) * (1 + 0.04 * Math.min(1, deep)), deep * Math.sin(a) ** 0.75]; };
const tuftOn = (l: LayerBuilder, r: () => number, x: number, y: number, n: number, h: number) => { for (let i = 0; i < n; i++) { const a = (i / Math.max(1, n - 1) - 0.5) * 1.1 + 0.25, q = h * (0.5 + 0.6 * r()); l.strip([[x + a * 0.2, y + 0.2], [x + a * q * 0.5, y - q * 0.6], [x + a * q * 1.25, y - q * 0.95]], (t) => 0.075 * (1 - t) ** 0.8 + 0.006, { paint: i % 2 ? '#8C9455' : '#55683F', line: 0.5, shade: null, step: 0.2 }); } };

export const SLAM: PuppetDef = { free: 0.3, parts: [
  { name: 'krop', at: [0, 0], draw: (l) => {
    const r = rng(7), c: Pt[] = [[-6.4, 4, 1], [-6.0, 1.2], [-4.9, 0.1], [-3.9, -0.8], [-3.5, -2.2], [-3.7, -3.8], [-3.2, -5.6], [-1.4, -7.0], [0.8, -7.8], [3.1, -6.8], [4.0, -5.0], [4.4, -3.1], [5.0, -1.3], [6.2, 0.1], [6.8, 1.4], [7, 4, 1]];
    cut(l, c, { paint: (x, y) => mix3(mud(x, y, -8.4, 1.4), DEEP, clamp(0.5 - (x + 2.6) * 0.3, 0, 0.75) * clamp((y + 6.5) / 2, 0, 1)), step: 0.22, fill: 0.5, depth: 1.1 }, 0.08);
    runs(l, r, 38, -3.2, 4.2, (x) => -4.6 + 0.3 * Math.abs(x - 1), 4.4, ['#6F7C4C', '#1C2A23', '#4E6040', '#131D1A']);
    for (const [x, y, w] of [[2.2, -2.2, 1.9], [0.2, -0.6, 2.6], [3.6, -0.3, 1.8]] as const) ink(l, [[x - w, y + 0.35], [x - w * 0.3, y], [x + w * 0.5, y + 0.12], [x + w, y + 0.5]], 0.035, { open: true, paint: EDGE });
    // What it has taken: a plank and two poles of somebody's bridge.
    cut(l, [[3.1, -3.3, 1], [5.9, -5.7, 1], [6.2, -5.35, 1], [5.95, -5.15, 1], [6.05, -4.95, 1], [3.5, -2.8, 1]], { paint: (x) => mix3(hex('#5C5340'), hex('#A08F68'), clamp((x - 3) / 3, 0, 1)), step: 0.14, shade: null }, 0.05); ink(l, [[3.7, -3.5], [5.7, -5.2]], 0.02, { open: true });
    tuftOn(l, r, 4.25, -3.4, 6, 1.5); tuftOn(l, r, 5.2, -1.2, 5, 1.2);
  } },
  { name: 'hoved', on: 'krop', at: [0.6, -5.6] },
  ...[4, 1, 5, 6].map((i): PartDef[] => chain(`bagdryp${i}`, { n: 5, len: HANG[i]![2], on: 'hoved', at: [HANG[i]![0] + 0.4, HANG[i]![1] - 0.2], w: (t) => 0.2 * (1 - 0.7 * t) + 0.03 + 0.07 * Math.exp(-(((t - 0.93) / 0.08) ** 2)), paint: (t) => mix3(MUD, DEEP, t), edge: EDGE, line: 0.035 })).flat(),
  // The mouth lies on its own line: the dark in it, folds deeper in, threads of mud, and the lip that hangs.
  { name: 'mund', on: 'hoved', at: MID },
  { name: 'gab', on: 'mund', at: [0, 0], draw: (l) => l.sheet([[CHORD / 2 - 0.5, -0.25, 1], [CHORD / 2 - 0.1, 0], ...Array.from({ length: 13 }, (_, i): Pt => sag((i + 1) / 14, 1)), [-CHORD / 2 + 0.3, 0], [-CHORD / 2 + 0.8, -0.25, 1]], { paint: (_x, y) => mix3(hex('#22302A'), hex('#0A1110'), clamp(1 - y * 0.35, 0, 1)), shade: null, step: 0.2, depth: 0.1, line: 0 }) },
  { name: 'svaelg', on: 'mund', at: [0.3, 0], draw: (l) => { for (let k = 0; k < 4; k++) { const w = 2.75 - k * 0.52, h = 0.41 - k * 0.085, c: Pt[] = Array.from({ length: 12 }, (_, i): Pt => { const a = (i / 12) * 6.2832; return [k * 0.2 + Math.cos(a) * w * (1 + 0.05 * Math.sin(i * 2.7 + k)), 0.47 - k * 0.02 + Math.sin(a) * h * (1 + 0.06 * Math.sin(i * 1.9 + k))]; }); l.sheet(c, { paint: ['#3B5040', '#2A3B31', '#182420', '#050908'][k]!, mat: Mat.sheet, shade: null, step: 0.14, depth: 0.1, line: 0 }); } } },
  ...[0, 1, 2, 3, 4, 5].map((i): PartDef => ({ name: `traad${i}`, on: 'mund', at: [0, 0], draw: (l) => { const w = [0.09, 0.05, 0.12, 0.045, 0.1, 0.06][i]!, c: Pt[] = [[0, -0.1], [0.06 * (i % 3 - 1), 0.5], [0, 1.05]]; l.strip(c, (t) => w * (1.5 - 3.9 * t * (1 - t)) + 0.035, { paint: '#0A100F', mat: Mat.ink, shade: null, step: 0.08 }); l.strip(c, (t) => w * (1.4 - 3.9 * t * (1 - t)), { paint: '#71804F', mat: Mat.sheet, line: 0, shade: null, step: 0.08 }); } })),
  ...[true, false].flatMap((under) => Array.from({ length: N_LIP }, (_, i): PartDef => ({ name: `laebe${i}${under ? '_' : ''}`, on: 'mund', at: [0, 0], draw: (l) => {
    const r = rng(90 + i), d = CHORD / N_LIP, t0 = i / N_LIP, t1 = (i + 1) / N_LIP, a = lipW(t0), b = lipW(t1), g = under ? 0.07 : 0, c: Pt[] = [];
    // Drawn from right to left, so 'down' is -y here.
    for (let q = 0; q <= 5; q++) { const u = Math.PI / 2 + (Math.PI * q) / 5; c.push([Math.cos(u) * (a + g) * 0.7, Math.sin(u) * (a + g)]); } for (let q = 0; q <= 5; q++) { const u = -Math.PI / 2 + (Math.PI * q) / 5; c.push([d + Math.cos(u) * (b + g) * 0.7, Math.sin(u) * (b + g)]); }
    const drip = (x: number, h: number, w: number): Pt[] => [[x - w - g, -a * 0.6], [x - w * 0.8 - g, -a - h * 0.5], [x, -a - h - g], [x + w * 0.8 + g, -a - h * 0.5], [x + w + g, -a * 0.6]], x0 = d * (0.2 + 0.3 * r()), h0 = 0.25 + 0.75 * r() * r(), two = r() < 0.5, h1 = 0.15 + 0.3 * r();
    const paint = (_x: number, y: number): RGB => { const k = clamp(0.5 - y / (2 * a), 0, 1); return k < 0.3 ? mix3(LIT, MOSS, k / 0.3) : k < 0.65 ? mix3(MOSS, MUD, (k - 0.3) / 0.35) : mix3(MUD, DEEP, (k - 0.65) / 0.35); };
    for (const s of [...(i === N_LIP - 1 ? [] : [drip(x0, h0, 0.13)]), ...(two && i < N_LIP - 1 ? [drip(x0 + 0.3, h1, 0.1)] : []), c]) l.sheet(s, { paint: under ? EDGE : paint, mat: under ? Mat.ink : Mat.sheet, shade: null, step: 0.09, depth: 0.24, fill: 0.25, line: 0 });
    if (!under) for (let k = 0; k < 2; k++) { const x = d * (0.2 + 0.6 * r()); l.strip([[x, a * 0.5], [x + 0.03, -a * 0.1], [x, -a * 0.7]], (t) => 0.045 * Math.sin(Math.PI * clamp(t, 0.05, 0.95)), { paint: k ? '#8B9460' : '#1A2721', mat: Mat.sheet, line: 0, shade: null, step: 0.12 }); }
  } }))),
  { name: 'haette', on: 'hoved', at: [0, 0], draw: (l) => {
    const r = rng(33), lip = [[-5.95, -0.3], [-4.4, 0.25], [-2.4, 0.45], [-0.3, 0.6], [1.7, 0.85]] as const;
    const c: Pt[] = [[3.9, 2.6], [3.95, 0.4], [3.5, -1.9], [2.6, -3.7], [1.0, -4.75], [-0.5, -4.6], [-1.3, -4.85], [-3.0, -4.35], [-4.5, -3.2], [-5.35, -1.9], [-5.9, -0.9], ...dripping(r, [...lip, [2.3, 1.3], [3.1, 1.9]], 0.75, 0.62)];
    cut(l, c, { paint: (x, y) => { const q = mud(x, y, -5.0, 3.6), rim = clamp((-3.2 - x) * 0.35 + (y + 1) * 0.1, 0, 0.5); return mix3(q, LIT, rim * 0.35); }, step: 0.14, fill: 0.45, depth: 1.1 }, 0.085);
    runs(l, r, 34, -5.3, 3.4, (x) => -3.9 + 0.11 * (x + 0.8) ** 2, 3.4, ['#C0BE7E', '#22322A', '#7E8A55', '#18241F', '#4B5D3E']);
    for (const p of [[[-4.9, -2.2], [-3.6, -3.75], [-1.6, -4.05]], [[-0.2, -4.2], [1.3, -4.1], [2.5, -2.9]], [[-5.3, 0.05], [-3.4, 0.45], [-1.2, 0.55], [0.9, 0.4]], [[2.9, -2.4], [3.3, -0.6], [3.2, 1.0]]] as Pt[][]) ink(l, p, 0.04, { open: true, paint: EDGE });
    tuftOn(l, r, -0.6, -4.5, 9, 1.9); tuftOn(l, r, 1.5, -4.35, 6, 1.4); tuftOn(l, r, 3.0, -2.9, 5, 1.2); tuftOn(l, r, -3.2, -4.15, 5, 0.9);
  } },
  ...[0, 2, 3].map((i): PartDef[] => chain(`dryp${i}`, { n: 5, len: HANG[i]![2], on: 'hoved', at: [HANG[i]![0], HANG[i]![1]], w: (t) => 0.17 * (1 - 0.72 * t) + 0.03 + 0.08 * Math.exp(-(((t - 0.93) / 0.08) ** 2)), paint: (t, v) => mix3(v < 0 ? LIT : MOSS, MUD, clamp(t + 0.2, 0, 1)), edge: EDGE, line: 0.035 })).flat(),
  ...EYES.flatMap((e, i) => eye(i, e, 'hoved', true)),
] };
/** laen 0..1: how far it bends over to the left. gab 0..1: mouth. */
export function moveSlam(p: Puppet, s: Gaze & { now: number; laen?: number; gab?: number; slap?: number }) {
  const t = s.now, a = s.laen ?? 0, g = s.gab ?? 0, j = (n: string) => p.joint(n), sway = Math.sin(t * 0.55), slow = Math.sin(t * 0.8 + 1);
  j('krop').r = 0.06 - 0.2 * a + 0.012 * sway; j('krop').sx = 1 + 0.012 * slow; j('krop').sy = 1 + 0.014 * sway;
  const turn = 0.08 - 0.3 * a + 0.12 * g + 0.02 * slow + 0.25 * (s.slap ?? 0); j('hoved').r = turn; j('hoved').y = 0.06 * slow + 0.9 * (s.slap ?? 0); j('hoved').x = -0.6 * a; j('hoved').y -= 0.5 * g;
  // The mouth. Closed, the lip lies against the line; open, it hangs in a bow with everything pulled long between.
  const deep = 0.42 + 4.9 * g; j('mund').r = TILT; j('gab').sy = j('svaelg').sy = deep; j('svaelg').a = clamp(g * 4 - 0.3, 0, 1);
  for (let i = 0; i < N_LIP; i++) { const [x0, y0] = sag(i / N_LIP, deep), [x1, y1] = sag((i + 1) / N_LIP, deep), w = 0.03 * Math.sin(t * 1.1 + i * 0.9); for (const n of [`laebe${i}`, `laebe${i}_`]) { const q = j(n); q.x = x0; q.y = y0 + w; q.r = Math.atan2(y1 - y0, x1 - x0); q.sx = Math.hypot(x1 - x0, y1 - y0) / (CHORD / N_LIP); q.sy = 1 - 0.28 * g; } }
  for (let i = 0; i < 6; i++) { const q = j(`traad${i}`), u = [0.16, 0.3, 0.42, 0.57, 0.7, 0.85][i]!, [x, y] = sag(u, deep), snap = g > 0.5 && i % 2 ? Math.max(0.3, 1 - (g - 0.5) * 1.6) : 1; q.x = x; q.sy = Math.max(0.05, y * snap); q.r = 0.03 * Math.sin(t * 0.9 + i); q.a = clamp(g * 8, 0, 1); }
  const hang = Math.PI / 2 - turn - j('krop').r;
  for (const [n, k] of [['dryp', 0], ['dryp', 2], ['dryp', 3], ['bagdryp', 4], ['bagdryp', 1], ['bagdryp', 5], ['bagdryp', 6]] as const) curl(p, `${n}${k}`, 5, (q) => (q === 0 ? hang + 0.05 * Math.sin(t * 0.9 + k) : 0.06 * Math.sin(t * 1.2 - q * 2.5 + k * 1.7)));
  gaze(p, EYES, s, t);
}

// --- ten lights in the mist
// They sit as they do in its face, only further apart: whoever turns the page will know them again.
const LIGHTS: Eye[] = [[-0.45, -4.3, 0.3, -0.3], [1.3, -5.5, 0.8, -0.18], [3.1, -7.0, 0.36, 0.1], [2.95, -4.1, 0.27, 0.2], [4.95, -5.5, 0.62, 0.16], [6.25, -6.7, 0.25, 0.3], [0.1, -2.9, 0.22, -0.2], [6.75, -3.95, 0.4, 0.28], [3.85, -2.6, 0.2, 0], [5.4, -3.25, 0.23, 0.1]];
export const LYGTEMAEND: PuppetDef = { colour: true, free: 0.9, parts: [
  // What they sit in: its own shape, brow and hanging lip and shoulder, with reeds on its back; no more than a darker place in the mist.
  { name: 'tyk', at: [0, 0], free: 0.06, draw: (l) => {
    const r = rng(61), tone = (_x: number, y: number): RGB => mix3(hex('#16302F'), hex('#0A191B'), clamp((y + 8.5) / 7, 0, 1));
    const c: Pt[] = [[-4.2, 2, 1], [-3.4, 0.2], [-2.2, -0.7], [-1.6, -1.3], ...dripping(r, [[-1.5, -2.1], [-2.3, -2.5], [-3.1, -3.2]], 0.85, 0.5), [-3.25, -3.9], [-2.9, -5.1], [-2.0, -6.5], [-0.9, -7.5], [0.0, -7.9], [0.5, -8.5], [1.9, -8.7], [2.6, -8.45], [3.7, -9.0], [5.3, -8.75], [6.6, -7.9], [7.6, -6.6], [8.0, -5.2], [8.55, -3.9], [8.4, -2.9], ...dripping(r, [[8.3, -2.5], [7.9, -2.0]], 0.7, 0.4), [8.5, -1.2], [9.9, -0.4], [11.2, 0.3], [11.8, 2, 1]];
    l.sheet(c, { paint: tone, mat: Mat.sheet, shade: null, line: 0, step: 0.2, fill: 0.8, depth: 1.1 });
    for (const [x, y, n, h] of [[0.9, -8.4, 6, 1.7], [4.2, -8.7, 5, 1.3], [6.7, -7.6, 4, 1.1], [-1.9, -6.5, 4, 0.9]] as const) for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * 1.1 + 0.25, q = h * (0.5 + 0.6 * r()); l.strip([[x + a * 0.3, y + 0.25], [x + a * q * 0.5, y - q * 0.6], [x + a * q * 1.25, y - q * 0.95]], (t) => 0.07 * Math.min(1, t * 6) * (1 - t) ** 0.8 + 0.006, { paint: '#16302F', mat: Mat.sheet, line: 0, shade: null, step: 0.2 }); }
  } },
  // What runs off it, long and uneven, and the mist it stands in.
  { name: 'tyk2', at: [0, 0], free: 0.3, draw: (l) => { const r = rng(15); for (let i = 0; i < 11; i++) { const x = -2.6 + i * 1.02 + 0.6 * r(), y = -2.7 + 0.1 * x - 1.5 * r(), h = 1.2 + 1.9 * r(), w = 0.035 + 0.05 * r(); l.strip([[x, y], [x + 0.1 * (r() - 0.5), y + h * 0.6], [x, y + h]], (t) => w * (1 - 0.7 * t) * Math.min(1, t * 4 + 0.1) + 0.045 * Math.exp(-(((t - 0.95) / 0.04) ** 2)), { paint: '#0D2420', mat: Mat.sheet, line: 0, shade: null, step: 0.12 }); } for (let i = 0; i < 9; i++) l.glow(-3.5 + i * 1.9, -0.75 - 0.5 * r(), 2.6 + 1.2 * r(), 0.75 + 0.3 * r(), '#4F7A6C', Mat.mist); } },
  ...LIGHTS.flatMap((e, i) => eye(i, e, undefined, false, 1.7)),
] };
export const N_OEJNE = 10;
/** tyk 0..1: how much of what they sit in can be made out behind them. */
export const moveLygtemaend = (p: Puppet, s: Gaze & { now: number; tyk?: number }) => { gaze(p, LIGHTS, s, s.now); p.joint('tyk').a = s.tyk ?? 0; p.joint('tyk2').a = Math.min(1, 1.4 * (s.tyk ?? 0)); LIGHTS.forEach((_, i) => { p.joint(`hul${i}`).y = 0.09 * Math.sin(s.now * 0.8 + i * 1.9); p.joint(`hul${i}`).x = 0.06 * Math.sin(s.now * 0.5 + i * 2.7); }); };

// --- voices
/** They are cut bigger than they are shown, so that the grain of the ink does not eat the thin lines. */
const N_RING = 6, STOR = 1.8, SKAEV = new WeakSet<PuppetDef>();
/**
 * A voice in the air, cut from thin paper: three clean arcs about the same mouth, trembling a little as a string does. Running to the right from 0,0.
 * Hers are warm and true. What the bog sends back are the same arcs as troubled water would show them: bent, out of true, and dripping.
 */
export function ringDef(skaev: boolean, tone: [string, string, string] = skaev ? ['#DDF29A', '#B4D86E', '#1C3A26'] : ['#FFE7B0', '#FFC266', '#7A3E14']): PuppetDef {
  const def: PuppetDef = { colour: true, free: 0.97, parts: Array.from({ length: N_RING }, (_, i): PartDef => ({ name: `r${i}`, at: [0, 0], draw: (l) => {
    const r = rng(71 + i * 13), f = i * 1.7;
    const at = (R: number, a: number): [number, number] => { const q = R * (1 + 0.0045 * Math.sin(a * 14 + i)), x = Math.cos(a) * q, y = Math.sin(a) * q; const z: [number, number] = skaev ? [x + 0.085 * Math.sin(y * 4.1 + f) * (0.55 + 0.45 * Math.abs(y)) + 0.016 * Math.sin(y * 9 + f * 2), y + 0.05 * Math.sin(y * 3.1 + f)] : [x, y]; return [z[0] * STOR, z[1] * STOR]; };
    const arc = (R: number, a: number): [number, number][] => Array.from({ length: 46 }, (_, n) => at(R, lerp(-a, a, n / 45)));
    l.beam(arc(0.93, 1.1).filter((_, n) => n % 3 === 0), (t) => STOR * (0.34 * Math.sin(Math.PI * clamp(t, 0.02, 0.98)) + 0.01), skaev ? '#4E6A26' : '#8A521C');
    for (const [R, a, w, c] of [[1, 1.26, 0.021, 0], [0.85, 1.14, 0.013, 0], [0.72, 1.0, 0.0075, 1]] as const) { const p = arc(R, a), f = (t: number) => STOR * w * Math.min(1, 12 * Math.min(t, 1 - t) + 0.12); l.strip(p, (t) => f(t) + 0.009 * STOR, { paint: tone[2], mat: Mat.ink, shade: null, raw: true }); l.strip(p, f, { paint: tone[c], mat: Mat.ink, shade: null, raw: true }); }
    if (skaev) for (const [R, a] of [[1, 1.25], [1, 0.62 + 0.2 * r()], [0.85, 1.13]] as const) { const [x, y] = at(R, a), h = STOR * (0.14 + 0.26 * r()); l.strip([[x, y - 0.02], [x + 0.01, y + h * 0.5], [x, y + h]], (t) => 0.036 * (1 - t) ** 2 + 0.01 + 0.045 * Math.exp(-(((t - 0.93) / 0.06) ** 2)), { paint: tone[0], mat: Mat.ink, shade: null, step: 0.09 }); }
  } })) };
  if (skaev) SKAEV.add(def); return def;
}
/** t: seconds since the sound. til: how far it goes; vokser: how big a ring is when it gets there; n: how many. */
export function moveRinge(p: Puppet, t: number, o: { til: number; vokser?: number; n?: number; tid?: number; hver?: number; fald?: number }) {
  const n = o.n ?? N_RING, tid = o.tid ?? 1.6, hver = o.hver ?? 0.26, big = o.vokser ?? 2, skaev = SKAEV.has(p.def); let any = false;
  for (let i = 0; i < N_RING; i++) { const q = p.joint(`r${i}`), u = (t - i * hver) / tid, on = i < n && u > 0 && u < 1; q.a = on ? Math.min(1, u * 7) * (1 - u ** 2.6) : 0; if (!on) continue; any = true; const e = 1 - (1 - u) ** 1.7; q.x = o.til * e; q.y = (o.fald ?? 0) * e; q.sx = q.sy = (lerp(0.28, big, e) / STOR) * (1 + 0.012 * Math.sin(t * 14 + i)); q.sx *= 0.85; if (skaev) { q.r = 0.07 * Math.sin(t * 2.3 + i * 1.9); q.sx *= 1 + 0.1 * Math.sin(t * 3.1 + i * 2.4); } }
  p.shown = any;
}
