// Story 4, the loft: old clocks that have all stopped, a small mirror by the door, and a big one. What stands in the big one does not stand in the room.
// The mirror is a hole in the paper: glass, the room inside it and everybody in there lie under the wall and its frame ('plan', orders -60 .. -30).
// She comes back to the same place again and again, and there the colour has already been; so the Grey creeps out again over the loft while one reads ('graa', a copy without colours).
import { clamp, lerp, smooth, stroll } from '../core/math';
import { blend, hex, type RGB } from '../core/palette';
import { rng, type Rng } from '../core/rng';
import { greyed, killingDef, moveKilling, setGrey, withGrey } from '../cast/killing';
import { SIF } from '../cast/sif';
import { moveArm, moveSkab, SKAB, SKABARM } from '../cast/skab';
import { Hatch, LayerBuilder, Mat, mix3, type Paint, type Shade } from '../paper/builder';
import type { Pt } from '../paper/geom';
import type { Scene } from '../paper/scene';
import { cut, ink, LIFT, type PartDef, type Puppet, type PuppetDef } from '../stage/puppet';
import type { SetDef, Show } from '../stage/set';

/** Middle of the big mirror; its glass is 6.4 wide, from -0.95 up to the top of its arch. */
const M = 11, GW = 3.2, GB = -0.95, GA = -6.35, GT = 2.35, FLOOR = -0.72, DOOR = -4.5, LILLE: [number, number] = [-1.75, -4.15];
const S: Shade = { dx: 0.1, dy: 0.1, soft: 0.3, alpha: 0.4 }, NEAR: Shade = { dx: 0.05, dy: 0.08, soft: 0.14, alpha: 0.4 };
const L = (l: LayerBuilder, pts: Pt[], w = 0.02, paint = '#33263C') => l.strip(pts, (t) => w * (0.7 + 0.3 * Math.sin(t * 9 + pts[0]![0] * 3)), { paint, mat: Mat.sheet, line: 0, shade: null, step: 0.2 });
const box = (x0: number, y0: number, x1: number, y1: number): Pt[] => [[x0, y0, 1], [x1, y0, 1], [x1, y1, 1], [x0, y1, 1]];
/** Painted wood: grain along it, lighter where the light falls. up: it stands. */
const wood = (a: string, b: string, c: string, up = true, s = 0): Paint => { const A = hex(a), B = hex(b), C = hex(c); return (x, y) => { const u = up ? x : y, v = up ? y : x, g = 0.5 + 0.5 * Math.sin(u * 13 + s + 1.8 * Math.sin(v * 0.6 + u * 2 + s)), k = clamp(0.25 + 0.5 * g + 0.25 * Math.sin(v * 0.35 + s), 0, 1); return k < 0.5 ? mix3(A, B, k * 2) : mix3(B, C, k * 2 - 1); }; };
const arch = (w: number, top: number, n = 12): Pt[] => Array.from({ length: n + 1 }, (_, i): Pt => { const a = Math.PI * (1 - i / n); return [w * Math.cos(a), GA - top * Math.sin(a)]; });

// ---- the room ----
/** The slope of the roof, far in under it: boards across, rafters up, and the round window. */
function roof(l: LayerBuilder, x0: number, x1: number, window = true) {
  const r = rng(3); let i = 0;
  for (let y = -17; y < FLOOR; y += 1.02, i++) l.sheet(box(x0, y, x1, y + 1.06), { paint: (x, v) => mix3(mix3(hex('#8D8FBC'), hex('#5A5686'), 0.5 + 0.35 * Math.sin(v * 9 + Math.sin(x * 0.4 + i) * 2) + 0.15 * Math.sin(x * 1.7 + i * 3)), hex('#3A3560'), clamp(0.55 - (v + 11) * 0.05 + 0.25 * (i % 2), 0, 0.75)), shade: null, step: 0.9, fill: 0.9, depth: 0.55, line: 0.25, hatch: Hatch.level });
  for (let y = -16; y < FLOOR; y += 1.02) for (let k = 0; k < 2; k++) { const x = x0 + r() * (x1 - x0); L(l, [[x, y], [x, y + 1]], 0.02, '#3A3458'); }
  for (let x = x0 + 0.6; x < x1; x += 2.85) l.sheet([[x - 0.17, -18, 1], [x + 0.17, -18, 1], [x + 0.19, FLOOR + 0.2, 1], [x - 0.19, FLOOR + 0.2, 1]], { paint: wood('#3E3860', '#5C5484', '#827CAC', true, x), shade: S, step: 0.8, fill: 0.5, depth: 0.55, line: 0.4 });
  if (window) moonpane(l, 2.75, -8.1, 1.35);
}
function moonpane(l: LayerBuilder, x: number, y: number, R: number) {
  const ring = (q: number, n = 20): Pt[] => Array.from({ length: n }, (_, i): Pt => { const a = (i / n) * 6.2832; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; });
  l.glow(x, y, R * 3.4, R * 3.4, '#5A76B8');
  l.sheet(ring(R * 1.24), { paint: wood('#5A4A66', '#8A7288', '#B89AA0'), shade: S, step: 0.15, fill: 0.3 });
  l.sheet(ring(R), { paint: (a, b) => mix3(hex('#DCEBFF'), hex('#6C8ED0'), clamp(Math.hypot(a - x - 0.35, b - y + 0.3) / R * 0.8, 0, 1)), shade: null, step: 0.14, fill: 0.25 });
  l.sheet(ring(R * 0.36, 12).map(([a, b]): Pt => [a + 0.38, b - 0.34]), { paint: '#FFFDF0', shade: null, step: 0.08, line: 0.2 });
  for (const p of [[[x - R, y], [x + R, y]], [[x, y - R], [x, y + R]]] as Pt[][]) l.strip(p, () => 0.07, { paint: '#5A4A66', mat: Mat.sheet, line: 0.4, shade: null, step: 0.3 });
}
/** The boards one stands on, wider and wider towards the eye. */
const ROWS = [FLOOR, -0.42, 0.02, 0.62, 1.42, 2.5, 4, 6.4, 10];
function floor(l: LayerBuilder, x0: number, x1: number, slice = false) {
  const r = rng(12), A = hex('#C59A84'), B = hex('#8A6470'), C = hex('#4E3A5A');
  l.sheet(box(x0, FLOOR, x1, 12), { paint: (x, y) => { let n = 0; while (n < ROWS.length - 1 && y > ROWS[n + 1]!) n++; const g = 0.5 + 0.5 * Math.sin(y * 7 / (1 + n * 0.4) + Math.sin(x * 0.5 + n * 2) * 1.5); return mix3(mix3(A, B, 0.2 + 0.45 * g + 0.25 * Math.sin(n * 2.4 + Math.floor((x + n * 3.7) / 5.5) * 1.9)), C, clamp((y - 0.6) / 4.2, 0, 1)); }, shade: slice ? null : S, step: 0.9, fill: 0.55, depth: 0.55, line: slice ? 0 : 0.8, hatch: Hatch.level });
  for (let n = 1; n < ROWS.length; n++) { const y = ROWS[n]!; L(l, [[x0, y], [(x0 + x1) / 2, y + 0.02], [x1, y]], 0.018 + 0.006 * n, '#3E2C46'); if (n < 7) for (let x = Math.ceil((x0 + n * 3.7) / 5.5) * 5.5 - n * 3.7; x < x1; x += 5.5) { L(l, [[x, ROWS[n - 1]!], [x + 0.02, y]], 0.018 + 0.004 * n, '#3E2C46'); for (const d of [-0.16, 0.18]) L(l, [[x + d, (y + ROWS[n - 1]!) / 2 - 0.02], [x + d, (y + ROWS[n - 1]!) / 2 + 0.03]], 0.03, '#33243C'); } }
  for (let i = 0; i < (x1 - x0) * 0.8; i++) { const x = x0 + r() * (x1 - x0 - 2), y = -0.3 + 2.4 * r(), w = 0.7 + 1.5 * r(); if (x + w < x1) L(l, [[x, y], [x + w * 0.5, y + 0.03], [x + w, y]], 0.022, r() < 0.5 ? '#E2BFA4' : '#6A4A5A'); }
}
const post = (l: LayerBuilder, x: number, w: number, s: number) => { l.sheet([[x - w, -18, 1], [x + w, -18, 1], [x + w * 1.05, FLOOR + 0.1, 1], [x - w * 1.05, FLOOR + 0.1, 1]], { paint: wood('#4A2F38', '#7A4E4A', '#AE7A62', true, s), shade: S, step: 0.6, fill: 0.3, hatch: Hatch.fall }); for (const d of [-0.4, 0.15]) L(l, [[x + d * w, -14], [x + d * w + 0.05, -7], [x + d * w - 0.03, -1.4]], 0.016); };
/** The wall by the door: boards that were yellow once. The door stands open, and it is dark out on the stairs. */
function doorWall(l: LayerBuilder) {
  for (let x = -26, i = 0; x < -0.8; x += 1.05, i++) if (x < DOOR - 1.9 || x > DOOR + 0.55 || true) l.sheet(box(x, -18, x + 1.08, FLOOR), { paint: wood(blend('#A88646', '#8A6A48', 0.5 * (i % 3) / 2), '#D2AE62', '#EBCF8A', true, i * 2.1), shade: null, step: 0.9, fill: 0.35, depth: 0.55, line: 0.5, hatch: Hatch.fall });
  cut(l, box(-26, -1.25, -0.8, FLOOR + 0.05), { paint: wood('#54323A', '#7E4B42', '#A8694E', false), step: 0.6, shade: NEAR }, 0);
  const x = DOOR, w = 1.15, top = -6.1;
  l.sheet(box(x - w - 0.3, top - 0.32, x + w + 0.3, FLOOR + 0.02), { paint: wood('#54323A', '#7E4B42', '#AE7052'), shade: S, step: 0.4, fill: 0.4 });
  l.sheet(box(x - w, top, x + w, FLOOR + 0.02), { paint: (_a, y) => mix3(hex('#1C1428'), hex('#4A3040'), smooth(-4.5, -0.7, y)), shade: null, step: 0.4, fill: 0.5 });
  // The rail of the stairs, going down.
  for (const [a, b] of [[0.1, -3.1], [0.55, -2.6], [1.0, -2.1]] as const) L(l, [[x + a, b], [x + a, FLOOR]], 0.035, '#5E3E48'); L(l, [[x - 0.2, -3.5], [x + 1.14, -2.0]], 0.06, '#7A5052');
  // Its leaf, folded back against the wall.
  cut(l, [[x - w - 0.02, top + 0.04, 1], [x - w - 0.02, FLOOR, 1], [x - w - 0.62, FLOOR + 0.3, 1], [x - w - 0.62, top - 0.3, 1]], { paint: wood('#5A2F30', '#8A4B3A', '#B96E4C'), step: 0.3, shade: S }, 0.03);
  for (const [a, b] of [[-5.6, -3.6], [-3.1, -1.2]] as const) L(l, [[x - w - 0.16, a], [x - w - 0.48, a - 0.08], [x - w - 0.48, b + 0.08], [x - w - 0.16, b], [x - w - 0.16, a]], 0.02, '#4A262C');
  l.sheet([[x - w - 0.56, -3.4], [x - w - 0.48, -3.5], [x - w - 0.4, -3.4], [x - w - 0.48, -3.3]], { paint: '#D9AE5C', shade: NEAR, step: 0.05, depth: 0.1 });
  // A hook, and around it the paler patch where something has hung for a hundred years.
  const [a, b] = LILLE; l.sheet(Array.from({ length: 12 }, (_, i): Pt => { const t = (i / 12) * 6.2832; return [a + Math.cos(t) * 0.52, b + 0.02 + Math.sin(t) * 0.72]; }), { paint: '#EFD99C', shade: null, step: 0.12, line: 0.1, depth: 0.1 }); L(l, [[a, b - 1.06], [a, b - 0.94], [a + 0.09, b - 0.9]], 0.035, '#2E2230');
}
const ROSE = ['#DDA9A4', '#B98490', '#7A5470'] as const;
/** What is on a clock: when it stopped, and its tones. */
type Clock = { x: number; h: number; w: number; at: [number, number]; c: [string, string, string]; kind: 'gulv' | 'rund' | 'kuk' | 'hylde'; y?: number; /** On the wall with the big mirror. */ rosen?: boolean };
const MAH: [string, string, string] = ['#4E2A30', '#87483A', '#BD7350'], GUL: [string, string, string] = ['#A17C3C', '#D2AC58', '#F0D58E'], ROS: [string, string, string] = ['#8A5A6C', '#C08E94', '#E6BDB2'], BLA: [string, string, string] = ['#3E4468', '#626C98', '#98A4C8'];
const CLOCKS: Clock[] = [
  { kind: 'gulv', x: 0.45, h: 6.3, w: 0.78, at: [0.9, 4.1], c: MAH }, { kind: 'gulv', x: 2.25, h: 5.0, w: 0.66, at: [5.3, 2.2], c: GUL }, { kind: 'gulv', x: 4.05, h: 7.1, w: 0.82, at: [3.6, 0.3], c: ROS },
  { kind: 'rund', x: -7.6, y: -5.6, h: 0.8, w: 0.8, at: [1.9, 5], c: MAH }, { kind: 'kuk', x: -7.2, y: -3.1, h: 1, w: 0.62, at: [4, 2.4], c: BLA }, { kind: 'rund', x: -2.0, y: -7.5, h: 0.68, w: 0.68, at: [2.6, 1.1], c: ROS }, { kind: 'kuk', x: -9.6, y: -4.6, h: 1, w: 0.7, at: [5.5, 1], c: GUL },
  { kind: 'gulv', x: -9.3, h: 5.4, w: 0.7, at: [1, 3], c: ROS },
  { kind: 'hylde', x: -4.5, y: -6.95, h: 1, w: 1.7, at: [2.2, 4.4], c: GUL },
  { kind: 'rund', x: 6.15, y: -6.9, h: 0.5, w: 0.5, at: [0.6, 2.9], c: GUL, rosen: true }, { kind: 'gulv', x: 17.1, h: 6.5, w: 0.8, at: [4.6, 2], c: MAH, rosen: true }, { kind: 'kuk', x: 19.3, y: -4.5, h: 1, w: 0.68, at: [0.9, 5.2], c: ROS, rosen: true }, { kind: 'rund', x: 19.2, y: -7.5, h: 0.62, w: 0.62, at: [3.5, 5.7], c: BLA, rosen: true },
];
function dial(l: LayerBuilder, x: number, y: number, r: number, at: [number, number]) {
  const ring = (q: number): Pt[] => Array.from({ length: 14 }, (_, i): Pt => { const a = (i / 14) * 6.2832; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; });
  cut(l, ring(r * 1.14), { paint: '#B98A44', step: 0.09, shade: NEAR }, 0.025); l.sheet(ring(r), { paint: (a, b) => mix3(hex('#FBF0D2'), hex('#D8BE94'), clamp(Math.hypot(a - x + r * 0.3, b - y + r * 0.3) / r * 0.7, 0, 1)), shade: null, step: 0.1, depth: 0.1, line: 0.3 });
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.2832, k = i % 3 ? 0.84 : 0.74; ink(l, [[x + Math.cos(a) * r * k, y + Math.sin(a) * r * k], [x + Math.cos(a) * r * 0.93, y + Math.sin(a) * r * 0.93]], i % 3 ? 0.012 : 0.022, { open: true }); }
  for (const [a, k, w] of [[at[0], 0.72, 0.022], [at[1], 0.5, 0.034]] as const) ink(l, [[x - Math.cos(a) * r * 0.12, y - Math.sin(a) * r * 0.12], [x + Math.cos(a) * r * k, y + Math.sin(a) * r * k]], w, { open: true }); ink(l, [[x, y - 0.03], [x + 0.03, y], [x, y + 0.03], [x - 0.03, y]], 0.02, { step: 0.03 });
}
/** Returns nothing; where its pendulum hangs is `pivot`. */
function clock(l: LayerBuilder, c: Clock) {
  const { x, w, h } = c, W3 = wood(c.c[0], c.c[1], c.c[2], true, x * 3);
  if (c.kind === 'gulv') {
    const y = FLOOR + 0.28, head = y - h, r = w * 0.66, hw = w * 1.12;
    cut(l, [[x - w * 1.12, y, 1], [x - w * 1.08, y - 1.2, 1], [x + w * 1.08, y - 1.2, 1], [x + w * 1.12, y, 1], [x + w * 0.8, y, 1], [x + w * 0.6, y - 0.14], [x - w * 0.6, y - 0.14], [x - w * 0.8, y, 1]], { paint: W3, shade: S, fill: 0.2, step: 0.12 }, 0.035);
    cut(l, box(x - w * 0.66, y - 0.98, x + w * 0.66, y - 0.34), { paint: wood(blend(c.c[0], '#2A1A2A', 0.2), c.c[0], c.c[1], false, x), shade: null, fill: 0.3 }, 0.018);
    cut(l, box(x - w * 0.84, head + 1.7 * w, x + w * 0.84, y - 1.15), { paint: W3, shade: S, fill: 0.2, step: 0.15 }, 0.035);
    // The long window: it is dark in there.
    cut(l, [[x - w * 0.5, y - 1.42, 1], [x - w * 0.5, head + 2.75 * w], [x - w * 0.3, head + 2.45 * w], [x, head + 2.36 * w], [x + w * 0.3, head + 2.45 * w], [x + w * 0.5, head + 2.75 * w], [x + w * 0.5, y - 1.42, 1]], { paint: (_a, b) => mix3(hex('#2A1E30'), hex('#4A3444'), clamp((b - head) / h, 0, 1)), shade: null, fill: 0.3 }, 0.028);
    cut(l, [[x - hw, head + 2 * w, 1], [x - hw, head + 0.42 * w, 1], [x + hw, head + 0.42 * w, 1], [x + hw, head + 2 * w, 1]], { paint: W3, shade: S, fill: 0.2, step: 0.12 }, 0.035);
    cut(l, [[x - hw * 1.14, head + 0.5 * w, 1], [x - hw * 0.9, head + 0.22 * w], [x - w * 0.42, head + 0.14 * w], [x - w * 0.2, head - 0.24 * w, 1], [x, head - 0.1 * w], [x + w * 0.2, head - 0.24 * w, 1], [x + w * 0.42, head + 0.14 * w], [x + hw * 0.9, head + 0.22 * w], [x + hw * 1.14, head + 0.5 * w, 1]], { paint: wood(c.c[1], c.c[2], c.c[2]), shade: NEAR, step: 0.08 }, 0.032);
    dial(l, x, head + 1.24 * w, r, c.at);
  } else if (c.kind === 'rund') {
    const y = c.y!; cut(l, Array.from({ length: 8 }, (_, i): Pt => { const a = ((i + 0.5) / 8) * 6.2832; return [x + Math.cos(a) * w * 1.06, y + Math.sin(a) * w * 1.06, 1]; }), { paint: W3, shade: S, fill: 0.2, step: 0.1 }, 0.035); dial(l, x, y, w * 0.72, c.at);
    cut(l, [[x - w * 0.4, y + w * 0.9, 1], [x + w * 0.4, y + w * 0.9, 1], [x + w * 0.34, y + w * 1.75, 1], [x, y + w * 1.95], [x - w * 0.34, y + w * 1.75, 1]], { paint: W3, shade: NEAR, step: 0.1 }, 0.03);
  } else if (c.kind === 'hylde') {
    // A shelf, and on it whatever there was no other room for.
    const y = c.y!; cut(l, box(x - w, y, x + w, y + 0.16), { paint: wood(...MAH, false), shade: S, step: 0.3 }, 0.03); for (const d of [-0.75, 0.75]) cut(l, [[x + d * w - 0.07, y + 0.16, 1], [x + d * w + 0.07, y + 0.16, 1], [x + d * w + 0.02, y + 0.5], [x + d * w - 0.06, y + 0.44]], { paint: MAH[1], shade: null, step: 0.1 }, 0.02);
    [[-1.15, 0.36, BLA, 1.1, 3.9], [-0.1, 0.5, MAH, 5.2, 2.6], [1.1, 0.4, ROS, 2.8, 0.4]].forEach(([d, r, k, a, b], i) => { const q = x + (d as number), R0 = r as number, K = k as [string, string, string], t = y - R0 * 2.35; cut(l, i === 1 ? [[q - R0 * 1.7, y, 1], [q - R0 * 1.5, y - R0 * 0.8], [q - R0 * 1.0, t + R0 * 0.7], [q, t], [q + R0 * 1.0, t + R0 * 0.7], [q + R0 * 1.5, y - R0 * 0.8], [q + R0 * 1.7, y, 1]] : [[q - R0 * 1.15, y, 1], [q - R0 * 1.1, t + R0 * 0.5, 1], [q, t - R0 * 0.3, 1], [q + R0 * 1.1, t + R0 * 0.5, 1], [q + R0 * 1.15, y, 1]], { paint: wood(K[0], K[1], K[2], true, i), shade: NEAR, step: 0.1, fill: 0.2 }, 0.03); dial(l, q, y - R0 * 1.18, R0 * 0.72, [a as number, b as number]); });
  } else {
    const y = c.y!; cut(l, [[x - w, y + 0.7, 1], [x - w, y - 0.45, 1], [x - w * 1.35, y - 0.3, 1], [x, y - 1.3, 1], [x + w * 1.35, y - 0.3, 1], [x + w, y - 0.45, 1], [x + w, y + 0.7, 1]], { paint: W3, shade: S, fill: 0.2, step: 0.1 }, 0.035); dial(l, x, y + 0.14, w * 0.56, c.at);
    cut(l, box(x - 0.16, y - 0.82, x + 0.16, y - 0.42), { paint: '#2A1E30', shade: null, step: 0.1 }, 0.022); for (const d of [-0.3, 0.3]) { L(l, [[x + d, y + 0.7], [x + d, y + 1.5 + d]], 0.014); cut(l, [[x + d - 0.08, y + 1.5 + d, 1], [x + d + 0.08, y + 1.5 + d, 1], [x + d + 0.05, y + 1.95 + d], [x + d - 0.05, y + 1.95 + d]], { paint: '#8A6238', shade: null, step: 0.06 }, 0.018); }
  }
}
/** Pendulums that can swing again. */
const PEND = CLOCKS.filter((c) => c.kind === 'gulv').map((c) => ({ x: c.x, y: FLOOR + 0.28 - c.h + 2.55 * c.w, len: c.h - 2.55 * c.w - 1.95, r: c.w * 0.3 }));
const pendul = (len: number, r: number): PuppetDef => ({ free: 0.35, parts: withGrey([{ name: 'p', at: [0, 0], draw: (l) => { ink(l, [[0, 0], [0, len]], 0.03, { open: true, paint: '#C7994A', taper: false }); cut(l, Array.from({ length: 10 }, (_, i): Pt => { const a = (i / 10) * 6.2832; return [Math.cos(a) * r, len + Math.sin(a) * r]; }), { paint: (x, y) => mix3(hex('#FFE19A'), hex('#A8722E'), clamp(Math.hypot(x + r * 0.4, y - len + r * 0.4) / r / 1.5, 0, 1)), step: 0.07, shade: null }, 0.022); } }]) });
/** An old trunk; on it the small mirror comes to stand. */
const TRUNK = { x: 7.45, y: -1.5 };
function trunk(l: LayerBuilder) {
  const { x } = TRUNK, w = 1.0, y = FLOOR + 0.35, t = TRUNK.y;
  cut(l, box(x - w, t + 0.3, x + w, y), { paint: wood('#3F3A62', '#5B5886', '#8A88B0', false, 1), shade: S, fill: 0.2 }, 0.035); cut(l, [[x - w * 1.05, t + 0.36, 1], [x - w * 1.02, t + 0.06], [x - w * 0.8, t, 1], [x + w * 0.8, t, 1], [x + w * 1.02, t + 0.06], [x + w * 1.05, t + 0.36, 1]], { paint: wood('#5B5886', '#8A88B0', '#AFAECB', false, 2), shade: NEAR, step: 0.1 }, 0.035);
  for (const d of [-0.6, 0.6]) cut(l, box(x + d - 0.09, t + 0.03, x + d + 0.09, y), { paint: '#A87A48', shade: null, step: 0.1 }, 0.02);
}
function posts(l: LayerBuilder) {
  l.sheet(box(-1.2, -11.1, 30, -10.35), { paint: wood('#4A2F38', '#7A4E4A', '#AE7A62', false, 4), shade: S, step: 0.6, fill: 0.3 });
  post(l, -0.82, 0.24, 1);
  l.sheet([[-0.62, -7.7, 1], [-0.62, -8.35, 1], [1.5, -10.4, 1], [2.1, -10.4, 1]], { paint: wood('#4A2F38', '#7A4E4A', '#AE7A62', false, 4), shade: S, step: 0.4, fill: 0.3 }); l.sheet([[5.1, -7.7, 1], [5.1, -8.35, 1], [3.0, -10.4, 1], [2.4, -10.4, 1]], { paint: wood('#4A2F38', '#7A4E4A', '#AE7A62', false, 4), shade: S, step: 0.4, fill: 0.3 });
}
// ---- the wall with the big mirror, over everything that is in the glass ----
const VX0 = 5.3 - M, VX1 = 19;
/** Faded roses on yellow stripes, and the boards where the paper has come off. In the mirror's own coordinates, 0 its middle. part: which piece of it. */
function wall(l: LayerBuilder, part: 'top' | 'venstre' | 'hoejre') {
  const c: Pt[] = part === 'top' ? [[VX0, -18, 1], [VX1, -18, 1], [VX1, GA, 1], ...arch(GW + 0.12, GT + 0.12).reverse().map(([x, y]): Pt => [x, y]), [VX0, GA, 1]] : part === 'venstre' ? box(VX0, GA - 0.04, -GW - 0.12, FLOOR) : box(GW + 0.12, GA - 0.04, VX1, FLOOR);
  if (part === 'top') { const k = c.length - 14; c[k - 0] = [c[k]![0], c[k]![1], 1]; c[3] = [c[3]![0], c[3]![1], 1]; }
  const hole = (x: number, y: number) => part === 'top' && Math.abs(x) < GW + 0.3 && y > GA - (GT + 0.3) * Math.sqrt(Math.max(0, 1 - (x / (GW + 0.3)) ** 2)) - 0.1, [x0, x1, y0, y1] = part === 'top' ? [VX0, VX1, -17, GA] : part === 'venstre' ? [VX0, -GW - 0.12, GA, FLOOR] : [GW + 0.12, VX1, GA, FLOOR];
  l.sheet(c, { paint: (x, y) => { const d = Math.min(1, Math.max(0, 0.5 + 0.28 * Math.sin(x * 0.7 + y * 0.5) + 0.22 * Math.sin(y * 1.1 - x * 0.3))); return mix3(mix3(hex(ROSE[0]), hex(ROSE[1]), d), hex(ROSE[2]), clamp(0.12 + 0.05 * (y + 6) + (y > -2 ? 0.16 * (y + 2) : 0), 0, 0.6)); }, shade: null, step: 0.5, fill: 0.34, depth: 0.55, line: 0, hatch: Hatch.fall });
  const low = (x: number) => (part === 'top' && Math.abs(x) < GW + 0.2 ? GA - (GT + 0.3) * Math.sqrt(Math.max(0, 1 - (x / (GW + 0.3)) ** 2)) - 0.1 : y1);
  for (let x = Math.ceil(x0 / 1.3) * 1.3; x + 0.22 < x1; x += 1.3) { l.sheet([[x, y0, 1], [x + 0.22, y0, 1], [x + 0.22, low(x + 0.22), 1], [x, low(x), 1]], { paint: (_x, y) => mix3(hex('#DDB878'), hex('#8E6460'), clamp(0.1 + 0.05 * (y + 6) + (y > -2 ? 0.16 * (y + 2) : 0), 0, 0.6)), shade: null, step: 0.8, fill: 0.5, line: 0.3, depth: 0.1 }); }
  // A small faded rose on every stripe.
  for (let i = 0, x = Math.ceil(x0 / 1.3) * 1.3 + 0.76; x < Math.min(x1, 9); x += 1.3, i++) for (let y = -15.5 + (((Math.round(x * 10) % 2) + 2) % 2) * 0.9 ; y < y1 - 0.5; y += 1.9) { if (y < y0 + 0.4 || x + 0.25 > x1 || (part === 'venstre' && y > -6) || hole(x - 0.3, y + 0.3) || hole(x + 0.3, y + 0.3)) continue;
    l.sheet([[x - 0.17, y], [x - 0.05, y - 0.16], [x + 0.12, y - 0.12], [x + 0.17, y + 0.05], [x, y + 0.15]], { paint: '#A35E6C', shade: null, step: 0.08, depth: 0.1, line: 0 }); L(l, [[x - 0.07, y - 0.02], [x + 0.02, y - 0.07], [x + 0.07, y + 0.02], [x - 0.01, y + 0.05]], 0.013, '#F0CBB8'); L(l, [[x, y + 0.14], [x + 0.03, y + 0.42], [x - 0.02, y + 0.62]], 0.016, '#7C7A58'); for (const d of [-1, 1]) L(l, [[x + 0.02, y + 0.38], [x + 0.02 + d * 0.15, y + 0.28]], 0.026, '#7C7A58'); }
  if (part !== 'top') cut(l, box(x0, -1.25, x1, FLOOR + 0.05), { paint: wood('#54323A', '#7E4B42', '#A8694E', false), step: 0.6, shade: NEAR }, 0);
}
const GOLD: Paint = (x, y) => mix3(mix3(hex('#FFE6A4'), hex('#C08C3E'), 0.5 + 0.5 * Math.sin(x * 5 + y * 4.3)), hex('#7A4E34'), clamp((y + 5) * 0.09 + 0.1, 0, 0.6));
/** Gilded and carved, and the gold has come off in places. */
function frame(l: LayerBuilder) {
  const path = (o: number): Pt[] => [[-GW - o, GB + 0.5, 1], [-GW - o, -3.5], [-GW - o, GA], ...arch(GW + o, GT + o).slice(1, -1), [GW + o, GA], [GW + o, -3.5], [GW + o, GB + 0.5, 1]];
  l.strip(path(0.3), () => 0.4, { paint: '#3A2030', mat: Mat.ink, shade: { dx: 0.14, dy: 0.16, soft: 0.5, alpha: 0.5 }, step: 0.16 });
  l.strip(path(0.3), () => 0.345, { paint: GOLD, mat: Mat.sheet, shade: null, step: 0.16, line: 0.5 });
  for (const [o, w, c] of [[0.02, 0.05, '#4A2C34'], [0.13, 0.035, '#FFF0BE'], [0.42, 0.03, '#8A5A34'], [0.56, 0.04, '#FFE9AE']] as const) l.strip(path(o), () => w, { paint: c, mat: Mat.sheet, line: 0, shade: null, step: 0.2 });
  // Leaves, one after another all the way round.
  const p = path(0.3), at: Pt[] = []; for (let i = 0; i + 1 < p.length; i++) { const [a, b] = [p[i]!, p[i + 1]!], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.62)); for (let k = 0; k < n; k++) at.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)]); }
  at.forEach(([x, y], i) => { const q = at[Math.min(at.length - 1, i + 1)]!, b = at[Math.max(0, i - 1)]!, a = Math.atan2(q[1] - b[1], q[0] - b[0]), T = (u: number, v: number): Pt => [x + Math.cos(a) * u - Math.sin(a) * v, y + Math.sin(a) * u + Math.cos(a) * v]; if (i % 9 === 4) return; ink(l, [T(-0.22, 0.12), T(-0.02, -0.13), T(0.2, -0.02)], 0.032, { open: true, paint: '#6A3E30' }); ink(l, [T(-0.2, 0.08), T(0, -0.16), T(0.2, -0.06)], 0.018, { open: true, paint: '#FFEEB8' }); });
  // The foot of it.
  cut(l, [[-GW - 0.82, GB + 0.62, 1], [-GW - 0.72, GB + 0.02, 1], [GW + 0.72, GB + 0.02, 1], [GW + 0.82, GB + 0.62, 1]], { paint: GOLD, shade: NEAR, step: 0.14, fill: 0.2 }, 0.045); L(l, [[-GW - 0.7, GB + 0.2], [0, GB + 0.22], [GW + 0.7, GB + 0.2]], 0.03, '#8A5A34');
  for (let x = -3.4; x < 3.5; x += 0.48) ink(l, [[x, GB + 0.5], [x + 0.16, GB + 0.32], [x + 0.34, GB + 0.48]], 0.022, { open: true, paint: '#6A3E30' });
  // The crest: two scrolls and a shell.
  const top = GA - GT - 0.5; for (const d of [-1, 1]) { const s: Pt[] = [[d * 2.2, top + 0.95], [d * 1.5, top + 0.35]]; for (let i = 0; i < 13; i++) { const a = i * 0.52 + 0.3, q = 0.42 * Math.exp(-i * 0.11); s.push([d * (0.95 + Math.cos(a) * q), top + 0.02 - Math.sin(a) * q]); } l.strip(s, (t) => 0.17 * (1 - 0.5 * t), { paint: '#3A2030', mat: Mat.ink, shade: S, step: 0.08 }); l.strip(s, (t) => 0.125 * (1 - 0.5 * t), { paint: GOLD, mat: Mat.sheet, line: 0, shade: null, step: 0.08 }); }
  cut(l, [[-0.62, top + 0.3, 1], [-0.72, top - 0.22], [-0.42, top - 0.66], [0, top - 0.84], [0.42, top - 0.66], [0.72, top - 0.22], [0.62, top + 0.3, 1], [0, top + 0.48]], { paint: GOLD, shade: S, step: 0.08 }, 0.045); for (const d of [-0.42, -0.2, 0, 0.2, 0.42]) ink(l, [[d * 0.5, top + 0.3], [d * 1.05, top - 0.2], [d * 1.25, top - 0.56 + Math.abs(d) * 0.3]], 0.022, { open: true, paint: '#6A3E30' });
}
// ---- what is in the glass: the same loft, turned around, and without any warmth ----
const HOR = -3.9, VX = 1.15;
/** d 0: just behind the glass. 1: at the door on the far side. x0: how far from the middle it would stand if it were near. */
const deep = (d: number, x0 = 0) => { const z = 1 + 2.2 * d; return { x: M + VX + (x0 - VX) / z, y: HOR + 2.72 / z, size: 0.86 / z }; };
function inside(l: LayerBuilder) {
  const P = (x0: number, y0: number, d: number): Pt => { const z = 1 + 2.2 * d; return [VX + (x0 - VX) / z, HOR + (y0 - HOR) / z, 1]; }, B = hex('#2C3558'), C = hex('#161A34');
  const dim: Paint = (x, y) => mix3(B, C, clamp(Math.hypot((x - VX) * 0.22, (y - HOR) * 0.2), 0, 1));
  l.sheet(box(-GW - 0.3, -9.4, GW + 0.3, GB + 0.35), { paint: dim, shade: null, step: 0.5, fill: 0.5, line: 0 });
  // Floor boards run away from us, the roof leans in.
  const E = GW + 0.3, far = P(0, -1.18, 1)[1]; l.sheet(box(-E, far, E, GB + 0.35), { paint: (_x, y) => mix3(hex('#3B4466'), hex('#7384A8'), clamp((y - HOR) / 3, 0, 1)), shade: null, step: 0.4, fill: 0.35, line: 0 });
  for (let x = -11; x < 14; x += 0.95) { const a = P(x, -1.18, 1), b = P(x, -1.18, -0.2), q = Math.abs(b[0]) > E ? (Math.sign(b[0]) * E - a[0]) / (b[0] - a[0]) : 1; if (Math.abs(a[0]) < E && q > 0.03) L(l, [a, [lerp(a[0], b[0], q), lerp(a[1], b[1], q)]], 0.016, '#262C4A'); }
  for (const d of [0.08, 0.36, 0.7]) { const y = P(0, -1.18, d)[1]; L(l, [[-E, y], [E, y]], 0.01, '#333B5C'); }
  const wallAt = (d: number): Pt[] => [P(-2.2, -1.18, d), P(-2.2, -6.2, d), P(0.2, -8.6, d), P(4.2, -8.6, d), P(6.0, -6.2, d), P(6.0, -1.18, d)];
  l.sheet(wallAt(1), { paint: (_x, y) => mix3(hex('#50608A'), hex('#343E64'), clamp((y + 5.6) / 3, 0, 1)), shade: null, step: 0.2, fill: 0.3, line: 0.3 });
  for (let x = -1.9; x < 6; x += 0.5) L(l, [P(x, -1.18, 1), P(x, -6.4, 1)], 0.007, '#2A3254');
  for (const d of [0.7, 0.4, 0.17]) { const w = wallAt(d); for (let i = 0; i + 1 < w.length; i++) if (i !== 2 || true) { const [a, b] = [w[i]!, w[i + 1]!]; l.strip([[a[0], a[1]], [b[0], b[1]]], () => 0.2 / (1 + 2.2 * d), { paint: mix3h('#242A48', '#5B6A94', 1 - d * 1.1), mat: Mat.sheet, shade: null, line: 0.3, step: 0.3 }); } }
  // The door over there, the moon in its window, and tiny: the small mirror on its hook.
  const D = (x: number, y: number) => P(x, y, 1); l.sheet([D(3.2, -1.18), D(3.2, -5.9), D(5.2, -5.9), D(5.2, -1.18)], { paint: '#151730', shade: null, step: 0.1, line: 0.4 }); for (const x of [3.1, 5.3]) L(l, [D(x, -1.18), D(x, -6.0)], 0.03, '#6E7CA4'); L(l, [D(3.0, -6.0), D(5.4, -6.0)], 0.03, '#6E7CA4');
  l.sheet([D(-0.75, -3.3), D(-0.75, -4.6), D(0.0, -4.6), D(0.0, -3.3)].map(([a, b]): Pt => [a, b]), { paint: '#C9D8F2', shade: null, step: 0.05, depth: 0.1, line: 0.3 });
  // Clocks along both sides, with faces like blind eyes.
  for (const [x, d, h] of [[-3.3, 0.32, 5.6], [-3.1, 0.62, 6.4], [6.3, 0.5, 6.2], [5.9, 0.8, 5.2]] as const) { l.sheet([P(x - 0.6, -1.18, d), P(x - 0.55, -1.18 - h, d), P(x, -1.18 - h - 0.5, d), P(x + 0.55, -1.18 - h, d), P(x + 0.6, -1.18, d)], { paint: wash2('#47547C', '#1D2240'), shade: null, step: 0.12, line: 0.4 }); const [a, b] = P(x, -h - 0.35, d), q = 0.42 / (1 + 2.2 * d); l.sheet([[a - q, b], [a, b - q], [a + q, b], [a, b + q]], { paint: '#A9B6D2', shade: null, step: 0.06, depth: 0.1, line: 0.3 }); }
}
const mix3h = (a: string, b: string, t: number): Paint => { const c = mix3(hex(a), hex(b), clamp(t, 0, 1)); return () => c; };
const wash2 = (a: string, b: string): Paint => (_x, y) => mix3(hex(a), hex(b), clamp((y + 6.5) / 4, 0, 1));
const oval = (a: number, b: number, n = 16, y = 0): Pt[] => Array.from({ length: n }, (_, i): Pt => { const t = (i / n) * 6.2832; return [Math.cos(t) * a, y + Math.sin(t) * b]; });
/** What walks in there leaves marks in the dust: four toes each time, from the door and up to the glass. */
const TRACK = [0.95, 0.8, 0.66, 0.53, 0.42, 0.32];
const tracks: PuppetDef = { free: 0.12, parts: TRACK.map((d, i): PartDef => { const p = deep(d, lerp(1.5, 3.9, smooth(0.25, 1, d)) + (i % 2 ? 0.75 : -0.75)), z = p.size; return { name: `t${i}`, at: [p.x - M, p.y], draw: (l) => { for (const [a, n] of [[-1.2, 0.62], [-0.45, 0.8], [0.35, 0.85], [1.1, 0.66]] as const) { const t: Pt[] = [[0, 0], [Math.sin(a) * n * 0.55 * z, 0.05 * z], [Math.sin(a) * n * z, Math.cos(a) * n * 0.26 * z]]; l.strip(t, (q) => z * (0.085 - 0.06 * q), { paint: '#1C2444', mat: Mat.sheet, line: 0, shade: null, step: 0.05 }); } } }; }) };
/** The dark under it, where it stands. */
const under: PuppetDef = { free: 0, parts: [0, 1, 2, 3, 4, 5].map((i): PartDef => ({ name: `s${i}`, at: [0, 0], draw: (l) => l.sheet(oval(3.3 - i * 0.3, 0.52 - i * 0.065, 20), { paint: '#060814', shade: null, line: 0, step: 0.15, depth: 0.1 }) })) };
const pane = (o: number): Pt[] => [[-GW - o, GB + 0.3, 1], [-GW - o, GA], ...arch(GW + o, GT + o).slice(1, -1), [GW + o, GA], [GW + o, GB + 0.3, 1]];
const mirror: PuppetDef = { free: 0.12, parts: [{ name: 'rum', at: [0, 0], draw: inside }] };
/** Over what is in there: a cold film, two streaks of light, rings as in water, and a skin of dust one cannot see through. */
const glass: PuppetDef = { free: 0.3, parts: [
  { name: 'film', at: [0, 0], draw: (l) => l.sheet(pane(0.25), { paint: '#6F8CC4', shade: null, step: 0.5, fill: 0.8, line: 0 }) },
  { name: 'stribe', at: [0, 0], free: 0.8, draw: (l) => { for (const [x, w] of [[-1.1, 0.34], [-0.35, 0.12]] as const) l.sheet([[x - w - 1.3, GB, 1], [x + w - 1.3, GB, 1], [x + w + 1.2, -8.9, 1], [x - w + 1.2, -8.9, 1]], { paint: '#E8F1FF', shade: null, step: 0.6, line: 0, depth: 0.1 }); } },
  ...[0, 1, 2].map((i): PartDef => ({ name: `ring${i}`, at: [0, 0], free: 0.8, draw: (l) => { const p: Pt[] = Array.from({ length: 33 }, (_, k): Pt => { const a = (k / 32) * 6.2832; return [Math.cos(a), Math.sin(a) * 0.9]; }); l.strip(p, () => 0.045 - 0.01 * i, { paint: '#D6E6FF', mat: Mat.sheet, line: 0, shade: null, step: 0.1 }); } })),
  { name: 'stoev', at: [0, 0], free: 0.7, draw: (l) => { const r: Rng = rng(6); l.sheet(pane(0.25), { paint: (x, y) => { const v = 0.44 + 0.08 * Math.sin(x * 0.9 + y * 0.6) + 0.06 * Math.sin(x * 2.1 - y * 1.3) - 0.03 * (y + 5); return [v * 0.96, v, v * 1.08]; }, shade: null, step: 0.4, fill: 0.4, line: 0 }); for (let i = 0; i < 40; i++) { const x = -3 + 6 * r(), y = -8 + 6.8 * r(), w = 0.3 + 0.9 * r(); L(l, [[x, y], [x + w * 0.5, y - w * 0.5], [x + w, y - w * 0.9]], 0.015, r() < 0.6 ? '#9AA0AE' : '#585E70'); } } },
] };
/** The small mirror, its middle at 0,0. bag: its back. I it: dark glass, an eye, and Skab behind Skab behind Skab. */
function tinySkab(l: LayerBuilder, s: number) {
  const q = (p: [number, number][]): Pt[] => p.map(([x, y]) => [x * s, y * s, 1]);
  cut(l, q([[-0.3, 0.56], [-0.34, -0.36], [-0.46, -0.44], [-0.46, -0.7], [-0.28, -0.52], [0.28, -0.52], [0.46, -0.7], [0.46, -0.44], [0.34, -0.36], [0.3, 0.56]]), { paint: '#8E4A36', shade: null, step: 0.05 }, 0.018 * s + 0.006); l.sheet(q([[-0.2, 0.44], [-0.2, -0.06], [0.2, -0.06], [0.2, 0.44]]), { paint: '#100A16', shade: null, step: 0.05, line: 0, depth: 0.1 });
  for (const d of [-1, 1]) { l.sheet([[d * 0.06 * s, -0.22 * s], [d * 0.16 * s, -0.32 * s], [d * 0.27 * s, -0.24 * s], [d * 0.16 * s, -0.16 * s]], { paint: '#FFE27A', mat: Mat.ink, shade: null, step: 0.03, depth: 0.1 }); ink(l, [[d * 0.15 * s, -0.29 * s], [d * 0.15 * s, -0.18 * s]], 0.018 * s, { open: true, paint: '#120B14' }); }
}
const LITEN1: PartDef[] = [
  { name: 'ramme', at: [0, 0], draw: (l) => { ink(l, oval(0.1, 0.1, 8, -0.94), 0.028, { paint: '#8A5E30' }); cut(l, oval(0.6, 0.82), { paint: GOLDS, shade: LIFT, step: 0.08 }, 0.035); for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.2832; ink(l, [[Math.cos(a) * 0.5, Math.sin(a) * 0.71], [Math.cos(a + 0.16) * 0.56, Math.sin(a + 0.16) * 0.78]], 0.022, { open: true, paint: '#7A4A30' }); } } },
  { name: 'glas', at: [0, 0], draw: (l) => cut(l, oval(0.44, 0.64), { paint: (x, y) => mix3(hex('#8FA6CC'), hex('#26304F'), clamp(0.35 + x * 0.6 + y * 0.6, 0, 1)), shade: null, step: 0.07, fill: 0.12 }, 0.028) },
  { name: 'moerk', at: [0, 0], free: 0.2, draw: (l) => cut(l, oval(0.44, 0.64), { paint: '#120D1E', shade: null, step: 0.07 }, 0.028) },
  { name: 'oeje', at: [0, 0], free: 0.95, draw: (l) => { const c: Pt[] = [[-0.33, 0.06], [-0.12, -0.16], [0.14, -0.17], [0.34, 0.02], [0.12, 0.17], [-0.14, 0.18]]; l.sheet(c, { paint: (x, y) => mix3(hex('#FFF3A8'), hex('#B87C2E'), clamp(Math.hypot(x, y) * 3, 0, 1)), mat: Mat.ink, shade: null, step: 0.04, fill: 0.06 }); ink(l, c, 0.022, { step: 0.04 }); ink(l, [[0, -0.14], [0.01, 0], [0, 0.14]], 0.045, { open: true, paint: '#120B14', step: 0.03 }); } },
  ...[1, 2, 3].map((i): PartDef => ({ name: `skab${i}`, at: [0, 0], free: 0.7, draw: (l) => { const s = [0.84, 0.42, 0.2][i - 1]!, y = [0.03, 0.12, 0.16][i - 1]!; if (i > 1) cut(l, oval(0.5 * s, 0.68 * s, 12, y), { paint: '#2A2440', shade: null, step: 0.05 }, 0.016); const o = greyedNone(l, y); tinySkab(o, s); } })),
  { name: 'glimt', at: [0, 0], free: 0.95, draw: (l) => l.sheet([[-0.3, 0.28, 1], [-0.14, 0.42, 1], [0.32, -0.3, 1], [0.2, -0.46, 1]], { paint: '#FFFBEA', shade: null, step: 0.1, line: 0, depth: 0.1 }) },
  { name: 'bag', at: [0, 0], draw: (l) => { cut(l, oval(0.6, 0.82), { paint: wood('#5A3A34', '#8A5E48', '#B08460'), shade: LIFT, step: 0.08 }, 0.035); cut(l, oval(0.45, 0.64), { paint: wood('#7A5444', '#A07A5C', '#C29C74'), shade: null, step: 0.08 }, 0.018); ink(l, [[-0.38, -0.2], [0, -0.1], [0.38, -0.2]], 0.014, { open: true }); } },
];
const LITEN: PuppetDef = { free: 0.42, parts: [...LITEN1, { name: 'graat', at: [0, 0], draw: (l) => { const g = greyed(l); LITEN1[0]!.draw!(g); LITEN1[1]!.draw!(g); } }] };
function GOLDS(x: number, y: number): RGB { return mix3(hex('#FFE6A4'), hex('#A87034'), clamp(0.3 + x * 0.35 + y * 0.5, 0, 1)); }
/** Draws further down. */
function greyedNone(l: LayerBuilder, y: number): LayerBuilder { const m = (p: readonly (readonly [number, number, 1?])[]) => p.map(([a, b, c]) => (c ? [a, b + y, 1] : [a, b + y]) as Pt); return { sheet: (p: Pt[], s: Parameters<LayerBuilder['sheet']>[1]) => l.sheet(m(p), s), strip: (p: Pt[], w: (t: number) => number, s: Parameters<LayerBuilder['strip']>[2]) => l.strip(m(p), w, s) } as unknown as LayerBuilder; }
/** A cloth hangs over the mirror when she comes, like somebody standing there. Nine folds side by side: each of them slips down by itself, from the one side to the other. */
const FOLDS = 9, hem = (x: number) => -10.1 + 0.02 * x * x + 1.9 * smooth(0.5, 4.3, Math.abs(x)) ** 1.5 + 1.1 * smooth(3.1, 4.3, Math.abs(x)) ** 2;
const cloth: PuppetDef = { free: 0.2, parts: Array.from({ length: FOLDS }, (_, i): PartDef => { const x = -3.72 + i * 0.93; return { name: `fold${i}`, at: [x, 0.1], draw: (l) => {
  const w = 0.56, e = i === 0 ? 1 : i === FOLDS - 1 ? -1 : 0, top = (a: number) => hem(x + a) - 0.1, c: Pt[] = [[-w, 0.02, 1], [-w - 0.03, -3], [-w + (e > 0 ? 0.1 : 0), top(-w) * 0.7], [-w + (e > 0 ? 0.14 : 0), top(-w), 1], [0, top(0) - 0.03], [w - (e < 0 ? 0.14 : 0), top(w), 1], [w - (e < 0 ? 0.1 : 0), top(w) * 0.7], [w + 0.03, -3], [w, 0.02, 1], [0.1, i % 2 ? 0.2 : -0.1]];
  l.sheet(c, { paint: (a, y) => mix3(mix3(hex('#EAD5CA'), hex('#9F7F94'), clamp(0.42 + 0.5 * Math.sin(a * 4.2 + 0.9 + 0.25 * Math.sin(y * 0.5 + i) + i * 0.4), 0, 1)), hex('#5E4668'), clamp((y + 7) * 0.05 + Math.abs(x + a) * 0.06, 0, 0.55)), shade: i ? null : S, step: 0.25, fill: 0.3, line: 0 });
  L(l, [[0.34, top(0.34) * 0.96], [0.42 + 0.05 * Math.sin(i * 2), top(0) * 0.5], [0.36, -0.2]], 0.03, '#7E5F78'); ink(l, [[-w, top(-w)], [0, top(0) - 0.03], [w, top(w)]], 0.04, { open: true, taper: false }); ink(l, [[-w, 0.03], [0.1, i % 2 ? 0.2 : -0.1], [w, 0.03]], 0.035, { open: true, taper: false });
  if (e) ink(l, [[-w * e, top(-w * e)], [-w * e, top(-w * e) * 0.7], [(-w - 0.03) * e, -3], [-w * e, 0.02]], 0.045, { open: true, taper: false });
} }; }) };
const heap: PuppetDef = { free: 0.15, parts: withGrey([{ name: 'bunke', at: [0, 0], draw: (l) => { cut(l, [[-3.7, 0.3, 1], [-3.1, -0.05], [-2.0, 0.06], [-1.2, -0.16], [0.2, 0.05], [1.4, -0.1], [2.6, 0.1], [3.9, 0.32, 1], [2.4, 0.5], [0.2, 0.42], [-2, 0.52]], { paint: (x, y) => mix3(hex('#E0C4BC'), hex('#8A6A84'), clamp(0.4 + 0.4 * Math.sin(x * 3.1) + y * 0.8, 0, 1)), shade: S, step: 0.12 }, 0.035); for (const x of [-2.6, -1.1, 0.7, 2.2]) L(l, [[x, 0.05], [x + 0.5, 0.25], [x + 0.9, 0.42]], 0.02, '#7A5A74'); } }]) };
/** The dark when her eyes close. */
const shut: PuppetDef = { free: 0, parts: [{ name: 'm', at: [0, 0], draw: (l) => l.sheet(box(-16, -14, 16, 12), { paint: '#000000', shade: null, step: 3, line: 0, depth: 0.1 }) }] };
const breath: PuppetDef = { free: 0.6, colour: true, parts: [{ name: 'a', at: [0, 0], draw: (l) => l.sheet([[-1.1, 0], [-0.6, -0.34], [0, -0.28], [0.5, -0.42], [1.0, -0.1], [0.7, 0.22], [0.1, 0.16], [-0.5, 0.34]], { paint: '#CFE0FF', mat: Mat.mist, shade: null, step: 0.12, depth: 0.55, fill: 0.15, line: 0 }) }] };
const tear: PuppetDef = { free: 0.95, colour: true, parts: [{ name: 't', at: [0, 0], draw: (l) => { l.sheet([[0, -0.1, 1], [0.05, 0.02], [0, 0.08], [-0.05, 0.02]], { paint: '#DFF2FF', mat: Mat.ink, shade: null, step: 0.02, depth: 0.1 }); } }] };
// ---- the Grey over the room ----
type Slice = { name: string; x: number; draw: (l: LayerBuilder) => void };
const span = (a: number, b: number, n: number) => Array.from({ length: n }, (_, i): [number, number] => [lerp(a, b, i / n), lerp(a, b, (i + 1) / n)]);
const ROOM: Slice[] = [
  ...span(-22, 30, 13).map(([a, b], i): Slice => ({ name: `gulv${i}`, x: (a + b) / 2, draw: (l) => floor(l, a, b + 0.02, true) })),
  { name: 'doer', x: -4, draw: doorWall }, { name: 'stolper', x: 1, draw: posts }, ...CLOCKS.filter((c) => !c.rosen).map((c, i): Slice => ({ name: `ur${i}`, x: c.x, draw: (l) => clock(l, c) })),
  ...(['top', 'venstre', 'hoejre'] as const).map((n): Slice => ({ name: n, x: M, draw: (l) => wall(at(l, M), n) })), { name: 'stolpe', x: 5.3, draw: (l) => post(l, 5.3, 0.26, 7) }, ...CLOCKS.filter((c) => c.rosen).map((c, i): Slice => ({ name: `rosenur${i}`, x: c.x, draw: (l) => clock(l, c) })), { name: 'ramme', x: M, draw: (l) => frame(at(l, M)) }, { name: 'kuffert', x: TRUNK.x, draw: trunk },
];
/** Draws further to the right. */
function at(l: LayerBuilder, x: number): LayerBuilder { const m = (p: readonly (readonly [number, number, 1?])[]) => p.map(([a, b, c]) => (c ? [a + x, b, 1] : [a + x, b]) as Pt), g = (p: Paint): Paint => (typeof p === 'function' ? (a, b) => p(a - x, b) : p); return { sheet: (p: Pt[], s: Parameters<LayerBuilder['sheet']>[1]) => l.sheet(m(p), { ...s, paint: g(s.paint) }), strip: (p: Pt[], w: (t: number) => number, s: Parameters<LayerBuilder['strip']>[2]) => l.strip(m(p), w, { ...s, paint: g(s.paint) }) } as unknown as LayerBuilder; }
/** Comes creeping back while she turns to the next page: where it was, the last station said (`set`); below 0 it may grow. */
const creep = (p: Puppet, now: number) => { const m = p.mem, dt = now - (m.last ?? -9); m.last = now; m.v = dt < 0 || dt > 0.25 || m.v === undefined ? 1 : m.set! >= 0 ? m.set! : Math.min(1, m.v + dt / 1.2); };
const graa: PuppetDef = { free: 0.66, colour: true, idle: creep, parts: ROOM.map((r): PartDef => ({ name: r.name, at: [0, 0], draw: (l) => r.draw(greyed(l, 0.1, 0.9)) })) };
const graaTag: PuppetDef = { free: 0.66, colour: true, idle: creep, parts: [{ name: 'tag', at: [0, 0], draw: (l) => roof(greyed(l, 0.16, 0.9), -24, 24) }] };
const wallDef: PuppetDef = { free: 0.02, parts: [{ name: 'vaeg', at: [0, 0], draw: (l) => { wall(l, 'top'); wall(l, 'venstre'); wall(l, 'hoejre'); post(l, VX0, 0.26, 7); for (const c of CLOCKS) if (c.rosen) clock(at(l, -M), c); frame(l); trunk(at(l, -M)); } }] };

/** What the grey does on a page: w 1 all over, going away from x from second a on. none: the page is pencil already. */
function grey(s: Show, x: number, a: number, none = false) {
  const g = s.p('graa'), t = s.p('graatag'), f = (d: number) => (none ? 0 : s.t < 0 ? g.mem.v ?? 1 : 1 - s.k(a + d / 14, a + 1.7 + d / 14));
  for (const r of ROOM) g.joint(r.name).a = f(Math.abs(r.x - x)); t.par = 0.72; t.joint('tag').a = f(5); g.mem.set = t.mem.set = none ? 0 : s.t < 0 ? -1 : f(0); if (s.t >= 0 && !none) g.mem.set = t.mem.set = f(4);
  PEND.forEach((c, i) => { const p = s.p(`pend${i}`); p.x = c.x; p.y = c.y; p.r = 0.09 * (i % 2 ? 1 : -1); setGrey(p, f(Math.abs(c.x - x))); }); s.p('lille').joint('graat').a = f(Math.abs(LILLE[0] - x)); setGrey(s.p('bunke'), f(Math.abs(M - x)));
}
type In = { d: number; x0?: number; aaben?: number; vaagen?: number; blik?: [number, number]; katte?: number; skraek?: number; fod?: number };
/** How far the page has been turned: 0 she leaves the last one, 1 she stands here. from, to: where she stood then, and stands now. */
const came = (s: Show, from: number, to: number) => (s.t >= 0 ? 1 : clamp((s.sif.x - from) / (to - from), 0, 1));
/** She must not blink as long as she has to hold it with her eyes; `unshift`, so that her image does as she does. */
const stare = (s: Show, k = 1.12) => s.after.unshift(() => { s.sif.joint('oejne').sy = k; });
/** When nobody looks, the glass mists over, and what it shows when it clears is something else. Half way it is blind. */
const mist = (w: number, from: number, to: number) => (w < 0.5 ? lerp(from, 1, smooth(0, 0.45, w)) : lerp(1, to, smooth(0.55, 1, w)));
/** Everything about the big mirror. dust: how blind it is. sif: where her image stands. spor: how many of its tracks are seen. */
function glassAt(s: Show, o: { dust: number; sif?: { d: number; x0?: number; over?: boolean } | null; skab?: In | null; film?: number; spor?: number }) {
  const g = s.p('glas'), q = s.p('rum'); q.x = g.x = M; s.p('vaeg').x = M; g.joint('film').a = o.film ?? (o.skab ? 0.09 : 0.18); g.joint('stribe').a = o.skab ? 0.1 : 0.16; g.joint('stoev').a = o.dust; for (let i = 0; i < 3; i++) g.joint(`ring${i}`).a = 0;
  const f = s.p('kradse'), n = o.spor ?? 0; f.x = M; f.shown = n > 0; TRACK.forEach((_d, i) => { f.joint(`t${i}`).a = clamp(n - i, 0, 1); });
  const m = s.p('spejlsif'), me = o.sif; m.shown = !!me; m.shadow = 0;
  if (me) { const p = deep(me.d, me.x0 ?? -1.75); m.x = p.x; m.y = p.y; m.size = p.size; m.order = me.over ? -40 : -45; s.after.push(() => { m.flip = s.sif.flip === 1 ? -1 : 1; for (const k of Object.keys(s.sif.j)) Object.assign(m.joint(k), s.sif.j[k]!); m.solve(); const h = m.point('lygte', 0, 0.56); if (o.dust < 0.9 && s.lantern.r > 0) s.lamp(h.x, h.y, 3.6 * p.size + 1.2, 0.5 * s.lantern.k * (1 - o.dust), [1, 0.9, 0.72]); }); }
  const k = s.p('skab'), a = o.skab; k.shown = !!a; s.p('armV').shown = s.p('armH').shown = false; s.p('lille2').shown = false;
  if (a) { const p = deep(a.d, a.x0 ?? 1.2); k.x = p.x; k.y = p.y; k.size = p.size; moveSkab(k, { ...a, now: s.now }); }
  const u = s.p('mulm'); u.shown = !!a; u.x = k.x; u.y = k.y - 0.05 * k.size; u.size = k.size; u.alpha = 0.12;
}
// What the glass shows on each page; the next one begins with it.
const inSix = (s: Show, dust: number) => { glassAt(s, { dust, sif: { d: 0 }, spor: 8, skab: { d: 0.2, x0: 1.5 } }); arms(s, [-2.75, -3.7], [2.7, -3.6], { krum: 0.2 }); for (const n of ['fodV', 'fodH']) { const j = s.p('skab').joint(n); j.sx = 1.12; j.sy = 1.12; j.y = -0.05; } };
const inSeven = (s: Show, dust: number, open = 1, awake = 1, katte = 3) => { glassAt(s, { dust, sif: { d: 0 }, spor: 8, skab: { d: 0.05, x0: 1.15, aaben: open, vaagen: awake, blik: [-0.9, 0.6], katte } }); arms(s, ...HANG, { front: false, krum: 0.12 + 0.2 * open }); };
/** q: how far she has come, backwards, into its arms. */
const inEight = (s: Show, dust: number, q = 1) => { const x0 = lerp(-1.9, 0.35, smooth(0, 0.72, q)); glassAt(s, { dust, sif: { d: lerp(-0.07, 0.1, q), x0, over: x0 < 0.24 }, spor: 8, skab: { d: 0.13, x0: 0.35, aaben: 1, vaagen: 1, blik: [lerp(-0.9, 0, q), 0.6], katte: 3 } }); arms(s, [-2.95, -4.35], [2.95, -4.3], { vrid: [2.45, 2.45], krum: 0.16, spred: 0.85 }); };
/** Its hands come from both sides and shut. When it has seen itself (hit) it stays like that. */
const grip = (s: Show, dust: number, grab = 1, hit = 1, x0 = -1.8, katte = 3) => { glassAt(s, { dust, sif: { d: 0, x0 }, spor: 8, skab: { d: 0, x0: 1.3, aaben: 1, vaagen: 1, katte, blik: [-0.9, 0.7], skraek: hit } }); s.p('skab').r = -0.05 * grab;
  const shake = 0.05 * Math.sin(s.now * 15) * s.k(0.95, 1.2) * (1 - hit); arms(s, [lerp(8.1, 8.15, grab), lerp(-6.3, -3.8, grab)], [lerp(11.95, 10.25, grab) + 0.15 * hit, lerp(-4.3, -3.0, grab)], { world: true, vrid: [lerp(2.05, 1.85, grab), lerp(2.45, 2.7, grab)], krum: 0.12 + 0.56 * grab - 0.2 * hit + shake, spred: 0.85 - 0.45 * grab }); };
/** Its arms. reach: where the wrists are, left and right, in tern from its middle at full size; y from its feet. */
function arms(s: Show, v: [number, number], h: [number, number], o: { vrid?: [number, number]; krum?: number; spred?: number; knaek?: 1 | -1; world?: boolean; front?: boolean } = {}) {
  const k = s.p('skab'), z = k.size; (['V', 'H'] as const).forEach((n, i) => { const q = s.p(`arm${n}`), d = i ? 1 : -1, [a, b] = i ? h : v; q.shown = k.shown; q.order = o.front === false ? -47 : -41; moveArm(q, { x: k.x + d * 1.62 * z, y: k.y - 5.75 * z, tx: o.world ? a : k.x + a * z, ty: o.world ? b : k.y + b * z, size: z, side: d as 1 | -1, vrid: o.vrid?.[i] ?? 1.45, krum: o.krum ?? 0.12, spred: o.spred ?? 0.35, knaek: o.knaek ?? 1 }); });
}
const HANG: [[number, number], [number, number]] = [[-2.35, -1.75], [2.35, -1.7]];
const kid = ['roed', 'hvid', 'stribet'] as const, KID = 1.14;
/** Only the page one is on may light lamps, and after the first page what is in the glass has its colour for good (what is not to be seen yet lies under the dust): it comes last, and puts out those of the others. */
function hide(s: Show, seen = true) { s.lamps = []; for (const n of ['rum', 'kradse', 'mulm', 'glas', 'skab', 'armV', 'armH', 'vaeg', 'bunke', 'lille']) s.p(n).colour = seen; for (const n of [...kid, 'klaede', 'moerke', 'aande', 'taare', 'taare2']) s.p(n).shown = false; s.after.push(() => { s.sif.joint('mund').sy = -1; }); s.p('bunke').x = M; s.p('bunke').y = 0.05; }
/** The small mirror on its hook, or in her far hand: up 0 by her side with its back to us .. 1 held out in front of her. */
function small(s: Show, where: 'krog' | 'haand', up = 0) {
  const q = s.p('lille'); if (where === 'haand') q.colour = true; if (where === 'haand') q.joint('graat').a = 0; for (const n of ['moerk', 'oeje', 'skab1', 'skab2', 'skab3', 'glimt']) q.joint(n).a = 0; q.joint('bag').a = 0; q.size = 1.25;
  if (where === 'krog') { q.x = LILLE[0]; q.y = LILLE[1]; q.order = -12; return; }
  q.order = up > 0.05 ? 3 : 0; q.joint('bag').a = up > 0.5 ? 0 : 1;
  s.after.push(() => { const f = s.sif; f.joint('armB').r = lerp(0.1, -1.95, up); f.joint('underB').r = lerp(-0.2, -0.25, up); f.solve(); const h = f.point('haandB', 0, 0.16); q.x = h.x + f.flip * 0.1; q.y = h.y + lerp(0.62, -0.72, up); q.r = f.flip * lerp(0.1, 0.06, up); q.sx = 1 - 0.9 * Math.sin(Math.PI * up); });
}
/** The same mirror in the hand of her image, seen from the other side. Comes after `grip`. */
function twin(s: Show, up = 1) {
  const q = s.p('lille'), t = s.p('lille2'); t.shown = true; t.order = -40; for (const n of ['graat', 'oeje', 'skab1', 'skab2', 'skab3', 'glimt', 'moerk']) t.joint(n).a = 0; t.joint('bag').a = up > 0.5 ? 1 : 0;
  s.after.push(() => { const m = s.p('spejlsif'), h = m.point('haandB', 0, 0.16); t.size = m.size * q.size; t.x = h.x + m.flip * 0.1; t.y = h.y + m.size * lerp(0.62, -0.72, up); t.r = m.flip * 0.1; t.sx = q.sx; });
}
/** A kitten goes from one pose into the next: each with how far it has come into it, 0..1, one after the other. */
function flow(q: Puppet, o: Omit<Parameters<typeof moveKilling>[1], 'pose'>, ...to: [Parameters<typeof moveKilling>[1]['pose'], number][]) {
  let i = to.length - 1; while (i && to[i]![1] <= 0) i--; const [pose, k] = to[i]!;
  if (k >= 1 || !i) { moveKilling(q, { ...o, pose }); return; }
  moveKilling(q, { ...o, pose: to[i - 1]![0] }); const was = Object.values(q.j).map((j) => ({ ...j })); moveKilling(q, { ...o, pose }); Object.values(q.j).forEach((j, n) => { for (const f of ['r', 'x', 'y', 'sx', 'sy'] as const) j[f] = lerp(was[n]![f], j[f], k); });
}
/** near: it does not begin before it has sat down. */
const wash = (s: Show, a: number, b: number, near = 1) => { const k = near * s.puls(a, a + 0.4, b, b + 0.4); s.after.push(() => { const n = s.nat, w = Math.sin(s.now * 9); n.joint('ben4').r += -2.05 * k; n.joint('ben4').sy = lerp(n.joint('ben4').sy, 0.72, k); n.joint('hoved').r += k * (0.34 + 0.12 * w); n.joint('hoved').y += 0.12 * k; n.joint('oejne').sy *= 1 - 0.8 * k; }); };
const SX = M - 5.0, LAST = [M + 2.85, M + 1.45, M - 0.05] as const, ROWK = [0.55, 0.95, 0.75] as const;

const scene = (): Scene => {
  const far = new LayerBuilder(0.4), ground = new LayerBuilder(0.8), near = new LayerBuilder(0.9), front = new LayerBuilder(0.3, false), air = new LayerBuilder(0.1);
  roof(far, -24, 24); floor(ground, -26, 34); doorWall(near); posts(near); for (const c of CLOCKS) if (!c.rosen) clock(near, c);
  // The moon falls in across the floor.
  air.beam([[2.6, -7.8], [3.4, -4], [4.3, 0.4]], (t) => 0.9 + 0.9 * t, (_x, y) => { const k = 0.26 * clamp(1.15 + y * 0.03, 0, 1); return [k * 0.55, k * 0.72, k * 1.15]; });
  // Nearest the eye: more clocks, quite dark.
  for (const [x, h] of [[-8.2, 8.6], [22.3, 9.4]] as const) clock(greyed(front, 0.07, 0.34, [0.95, 0.94, 1.25]), { kind: 'gulv', x, h, w: 1.25, at: [2.2, 5.6], c: MAH });
  return {
    sky: { top: hex('#1C2450'), mid: hex('#3C4C86'), low: hex('#8AA0D0'), band: hex('#56609A'), sun: hex('#DCE8FF'), horizon: 0.8, sunAt: [0.1, -0.1, 0.3, 0.2], cloud: [0.42, 0.5, 0.2, 0.3] },
    far: [{ paper: far, par: 0.72, thick: 0.05, haze: 0.05, soft: 1.3 }], ground: { paper: ground, par: 1, thick: 0.06 }, near: [{ paper: near, par: 1, thick: 0.07 }, { paper: air, par: 0.95, thick: 0.02 }], front: [{ paper: front, par: 1.35, thick: 0.08, soft: 5, tone: [0.27, 0.5] }],
    air: hex('#8E96C4'), shade: hex('#1E1838'), sun: [-2, -4, 0.35], cast: [-0.8, 0.2, 0.3], light: { x: -0.4, y: -0.9, color: [0.94, 0.99, 1.1] }, grade: { warm: [1.04, 1, 0.96], cool: [0.94, 0.97, 1.07], sun: [0.4, 0.4] },
    night: { dark: [0.44, 0.47, 0.72], dusk: [0.78, 0.79, 0.84], deep: 0.95, calm: 0.9, sky: 1.3, hue: 0.12 }, wind: 0.2,
  };
};
const MOON = { x: 4.1, y: -0.4, r: 3, k: 0.4, c: [0.6, 0.76, 1.1] as RGB };
const set: SetDef = {
  id: '4b', ground: [[-30, 0], [40, 0]], scene,
  cast: {
    rum: { def: mirror, order: -60 }, kradse: { def: tracks, order: -55 }, mulm: { def: under, order: -52 }, skab: { def: SKAB, order: -50 }, armV: { def: SKABARM, order: -41 }, armH: { def: SKABARM, order: -41 }, spejlsif: { def: SIF, order: -45 }, lille2: { def: LITEN, order: -40 },
    glas: { def: glass, order: -32 }, vaeg: { def: wallDef, order: -30 }, ...Object.fromEntries(PEND.map((c, i) => [`pend${i}`, { def: pendul(c.len, c.r), order: -24 }])), graatag: { def: graaTag, plane: 'bag' as const, order: -70 }, graa: { def: graa, order: -28 },
    bunke: { def: heap, order: -14 }, klaede: { def: cloth, order: -13 }, lille: { def: LITEN, order: -12 }, roed: { def: killingDef('roed'), order: 0 }, hvid: { def: killingDef('hvid'), order: 2 }, stribet: { def: killingDef('stribet'), order: 3 },
    aande: { def: breath, order: 4 }, taare: { def: tear, order: 5 }, taare2: { def: tear, order: 5 }, moerke: { def: shut, plane: 'foran' as const, order: -5 },
  },
  lamps: [MOON], lygte: { r: 7, k: 0.86 },
  weather: [{ kind: 'stoev', rate: 0.22, wind: 0.06, colors: ['#DCE6FF', '#F0DCC0'] }], sound: [{ bed: 'hus' }], step: 'trae', music: 'skab',
  stations: [
    // 4: the light goes from clock to clock, and at the far end something under a cloth.
    { side: 4, x: 2.2, zoom: 1.05, y: -1.25, sif: { x: -3.9 }, sifEnd: { x: 0.9, pose: 'loeft' }, nat: { x: -5.0 }, natEnd: { x: -1.0, pose: 'sid' }, dur: 7, play: (s) => {
      hide(s, false); grey(s, 0, 0, true); small(s, 'krog'); glassAt(s, { dust: 0.6 - 0.35 * s.k(5.1, 6.1), skab: null }); if (s.t > 0.5) s.pose('loeft'); s.cam = { x: 4.2 * s.k(1.9, 4.1), y: 0, zoom: 1 };
      const k = s.k(0.9, 3.9); s.lamp(lerp(-2, M - 1, k), lerp(-4.5, -4.6, k), 4.8, lerp(0.45, 0.95, k) * s.puls(0.6, 1.1, 5.9, 7) + 0.4 * s.k(5.9, 7), [1, 0.82, 0.5]); s.p('lille').joint('glimt').a = 0.8 * s.puls(1.0, 1.25, 1.5, 2.0); s.lyd(1.0, 'glas', 0.4);
      const q = s.p('klaede'); q.shown = s.t < 5.4; q.x = M; for (let i = 0; i < FOLDS; i++) { const a = 3.4 + i * 0.045, f = s.k(a, a + 1.2, 'lige') ** 1.8, j = q.joint(`fold${i}`); j.sy = 1 - 0.955 * f; j.sx = 1 + 0.25 * f; j.x = 0.55 * f * (i / FOLDS) - 0.1 * f; j.r = -0.1 * Math.sin(Math.PI * Math.min(1, f * 1.6)) * (1 - f); } q.alpha = 1 - s.k(5.0, 5.35); s.p('bunke').alpha = s.k(4.6, 5.0); s.lyd(3.5, 'sus'); s.burst({ kind: 'stoev', at: 4.65, x: M - 1, y: -0.2, n: 30, force: 3, life: 2.2, size: 0.26, colors: ['#CDBFC6'] });
      const g = s.p('glas'); g.joint('stribe').a = 0.16 + 0.6 * s.puls(5.0, 5.3, 5.6, 6.2); g.joint('stribe').x = lerp(-3, 2.6, s.k(4.9, 6.2)); tremble(s, 5.5, 0.2, -3.4, 1); s.lyd(5.5, 'mjav', 0.6); // a cat's miaow, small, behind glass
    } },
    // 5: in the glass there is a wardrobe by the door. In the room there is none: she turns, and the picture turns with her.
    { side: 5, x: 8.6, zoom: 1.3, y: -0.3, sif: { x: 3.5 }, sifEnd: { x: SX }, nat: { x: 2.2 }, natEnd: { x: 4.2 }, dur: 8.3, play: (s) => {
      hide(s); grey(s, SX, 0.1); small(s, 'krog'); const near = s.k(0.2, 2), x = lerp(3.5, SX, near); if (s.t >= 0) { s.sif.x = x; s.sif.flip = s.t > 4.3 ? -1 : 1; }
      glassAt(s, { dust: s.t < 0 ? lerp(0.25, 0.97, came(s, 0.9, 3.5)) : 0.97 * (1 - s.k(0.9, 2.1)), sif: { d: 0.3 * (1 - near) }, skab: { d: 0.95, x0: 1.7, fod: 0 } }); s.p('skab').alpha = s.k(2.3, 3.1); s.p('spejlsif').alpha = smooth(0, 0.3, came(s, 0.9, 3.5)); s.p('mulm').alpha = 0.12 * s.k(2.3, 3.1);
      const p = deep(0.95, 1.7), turn = smooth(4.4, 6.6, s.t), look = s.k(2.3, 3.3) * (1 - turn); s.lamp(lerp(M - 1, p.x, s.k(2.2, 3.2)), p.y - 1.3, 2.2, 0.62 * s.k(2.2, 3.2), [1, 0.82, 0.6]); s.lyd(3.1, 'dunk', 0.5); if (s.t > 2.2 && s.t < 4.3) s.pose('raek'); if (s.t >= 4.3) s.pose('loeft'); s.lyd(4.3, 'svup', 0.3);
      s.cam = { x: 2.6 * look - 6 * turn, y: -0.25 * look - 0.1 * turn, zoom: 1 + 0.5 * look - 0.1 * turn }; s.lamp(lerp(5, -2.6, smooth(4.5, 6.5, s.t)), -1.2, 5.6, 0.95 * s.k(4.5, 5.9), [1, 0.82, 0.5]);
    } },
    // 6: it has moved. It stands quite still, and it has feet.
    { side: 6, x: 9.4, zoom: 1.4, y: -0.25, sif: { x: SX - 0.1, flip: -1 }, nat: { x: 4.4, flip: -1 }, natEnd: { x: 4.3, flip: 1 }, dur: 7.6, play: (s) => {
      hide(s); grey(s, SX, 0.7); small(s, 'krog'); if (s.t > 0.5) s.sif.flip = 1; if (s.t > 1) s.pose('raek');
      const w = came(s, SX, SX - 0.1); if (w < 0.5) glassAt(s, { dust: mist(w, 0, 0.97), sif: { d: 0 }, skab: { d: 0.95, x0: 1.7, fod: 0 } }); else inSix(s, s.t < 0 ? mist(w, 0, 0.97) : 0.97 * (1 - s.k(1.0, 2.0)));
      const p = deep(0.2, 1.5), z = p.size, down = s.k(3.0, 4.3); s.lamp(p.x - 0.2, p.y - lerp(6, 0.5, down) * z, lerp(3.6, 2.7, down), (0.95 + 0.35 * down) * s.k(1.2, 2.2), [1, 0.84, 0.56]); s.lyd(1.9, 'dunk', 0.9); s.ryst(1.9, 0.05, 0.3);
      const c = s.puls(2.8, 4.3, 6.1, 7.6); s.cam = { x: 3.2 * c, y: 1.75 * c, zoom: 1 + 1.1 * c }; s.lyd(4.0, 'knirk', 0.5);
    } },
    // 7: she looks away for as long as a cat needs to wash a paw.
    { side: 7, x: 9.6, zoom: 1.42, y: -0.25, sif: { x: SX + 0.05 }, nat: { x: M - 2.9, pose: 'sid', flip: -1, y: 0.3 }, dur: 6.6, play: (s) => {
      hide(s); grey(s, SX, 0.1); small(s, 'krog'); wash(s, -2, 2.5, s.t < 0 ? smooth(0.88, 1, (s.nat.x - 4.3) / (M - 7.2)) : 1); const w = came(s, SX - 0.1, SX + 0.05); if (w < 0.5) inSix(s, mist(w, 0, 0.42)); else inSeven(s, s.t < 0 ? mist(w, 0, 0.42) : 0.42 * (1 - s.k(0.1, 0.9)), s.k(1.1, 2.5), s.k(1.9, 2.7), 3 * s.k(3.3, 4.7, 'lige'));
      const down = s.puls(0.2, 1.1, 2.45, 3.2), close = s.k(4.4, 6.4); s.cam = { x: -1.5 * down + 0.9 * close, y: 1.3 * down - 0.1 * close, zoom: 1 + 0.5 * down + 0.06 * close };
      const look = s.puls(0.3, 0.7, 2.7, 2.95); s.after.unshift(() => { s.sif.joint('hoved').r += 0.5 * look; s.sif.joint('oejne').y += 0.02 * look; }); if (s.t > 2.95) { s.pose('bange'); stare(s, 1 + 0.35 * s.k(2.95, 3.15)); } s.lyd(1.1, 'knirk'); s.lyd(2.95, 'brag', 0.35);
      for (let i = 0; i < 3; i++) s.lyd(3.4 + i * 0.45, 'glas', 0.25); s.lyd(4.9, 'stemme'); tremble(s, 4.9, 1.1, -4.2, 1.2); s.lamp(M + 1, -4.6, 5, 0.75 * s.k(1.6, 3), [0.95, 0.86, 0.66]);
    } },
    // 8: backwards through the loft, with her eyes on the glass.
    { side: 8, x: 8.7, zoom: 1.22, y: -0.75, sif: { x: SX + 0.2, pose: 'raek' }, sifEnd: { x: 2.6, pose: 'raek', flip: 1 }, nat: { x: M - 2.9, flip: -1, y: 0.35 }, natEnd: { x: 4.9, flip: -1 }, dur: 7, play: (s) => {
      hide(s); grey(s, SX, 0); small(s, 'krog'); const k = s.t < 0 ? 0 : clamp((s.t - 0.5) / 5.2, 0, 1), q = k + Math.sin(k * 6.2832 * 6) * 0.018; if (s.t >= 0) { s.sif.x = lerp(SX + 0.2, 2.6, q); s.sif.flip = 1; }
      const w = came(s, SX + 0.05, SX + 0.2); if (w < 0.5) inSeven(s, mist(w, 0, 0.3)); else inEight(s, s.t < 0 ? mist(w, 0, 0.3) : 0.3 * (1 - s.k(0, 0.7)), q); const c = s.k(2.2, 5.9); s.cam = { x: 1.5 * c, y: 0.45 * c, zoom: 1 + 0.24 * c };
      stare(s); const p = deep(0.13, 0.35); s.lamp(p.x, p.y - 3.2, 4.2, 0.85, [1, 0.85, 0.6]); for (let i = 0; i < 6; i++) s.lyd(0.8 + i * 0.85, 'skridt', 0.6); s.lyd(3.2, 'knirk', 0.4);
    } },
    // 9: her hand behind her, and then her eyes. She has come the last of the way backwards too.
    { side: 9, x: 1.6, zoom: 1.5, y: 0, sif: { x: -0.25 }, nat: { x: 2.3, flip: -1 }, dur: 6.6, play: (s) => {
      hide(s); grey(s, 0, 0); small(s, 'krog'); s.sif.flip = 1; const on = s.k(0.7, 1.8), shutEyes = s.k(4.0, 4.18), q = s.p('lille'), dark = s.k(4.05, 4.5), w = came(s, 2.6, -0.25), creeps = s.k(4.6, 6.4);
      if (w < 0.5) inEight(s, mist(w, 0, 0.12)); else { glassAt(s, { dust: mist(w, 0, 0.12), spor: 8, skab: { d: lerp(0.1, -0.05, creeps), x0: lerp(-2.0, -2.5, creeps), aaben: 1, vaagen: 1, blik: [-1, 0.4], katte: 0 } }); arms(s, [-2.9, -3.9], [2.9, -4.2], { vrid: [2.2, 2.3], krum: 0.2, spred: 0.85 }); } s.lamp(9.6, -5, 4, 0.5 * (1 - dark), [0.95, 0.86, 0.66]);
      q.r = 0.1 * Math.sin((s.t - 1.8) * 16) * (s.t > 1.8 ? Math.exp(-(s.t - 1.8) * 3.5) : 0); s.lyd(1.8, 'klang', 0.5); const c = s.k(2.1, 3.7); s.cam = { x: -1.9 * c, y: -0.35 * c, zoom: 1 + 0.42 * c };
      s.after.push(() => { const f = s.sif; f.joint('armB').r = lerp(f.joint('armB').r, 1.95 - 0.35 * s.puls(0.9, 1.2, 1.3, 1.7), on); f.joint('underB').r = lerp(f.joint('underB').r, 0.12, on); f.joint('hoved').r += 0.03 * Math.sin(s.now * 15) * s.puls(2.6, 3, 3.9, 4); f.joint('oejne').sy = lerp(lerp(1.12, 1.3, s.k(1.5, 2.5)), 0.07, shutEyes); f.joint('bryn').y -= 0.07 * s.k(2.2, 3) * (1 - shutEyes);
        f.solve(); for (const [n, x] of [['taare', -0.19], ['taare2', 0.2]] as const) { const d = s.p(n), h = f.point('oejne', x, 0.1); d.shown = s.t > 2.5; d.x = h.x; d.y = h.y + 0.42 * s.k(4.1, 6) ** 2; d.size = 1.7 * s.k(2.5, 3.9) * (1 - s.k(5.4, 6.3)); } });
      const b = s.p('aande'), v = s.k(0.2, 2.4, 'lige'); b.shown = s.t > 0.2 && s.t < 2.6; b.x = lerp(-3.3, -0.7, v); b.y = -3.9 - 0.2 * Math.sin(v * 3); b.size = 0.8 + 0.5 * v; b.alpha = s.puls(0.3, 0.9, 1.7, 2.5); s.lyd(0.3, 'pust', 0.7);
      const m = s.p('moerke'); m.shown = dark > 0; m.x = -0.3; m.alpha = 0.86 * dark; if (dark > 0) { s.sif.plane = q.plane = 'foran'; q.order = -4; for (const n of ['taare', 'taare2', 'aande']) s.p(n).plane = 'foran'; } s.lantern = { k: 1 - 0.25 * dark, r: 1 - 0.45 * dark };
      const e = s.k(5.0, 5.35); q.joint('moerk').a = dark; q.joint('oeje').a = e > 0 ? 1 : 0; q.joint('oeje').sx = 1.15; q.joint('oeje').sy = 1.3 * Math.max(0.05, e); s.lyd(4.05, 'sus', 0.8); s.lyd(5.0, 'knirk', 0.6);
    } },
    // 10: hands, and then a mirror in the way.
    { side: 10, x: 9.6, zoom: 1.42, y: -0.25, sif: { x: SX, pose: 'bange' }, nat: { x: 4.2, pose: 'hvaes' }, dur: 7, play: (s) => {
      hide(s); grey(s, SX, 0.1); const w = came(s, -0.25, SX), grab = s.k(0.3, 0.95, 'ud'), up = smooth(1.95, 2.7, s.t), hit = s.k(2.7, 2.9), q = s.p('lille'), off = s.t < 0 ? smooth(0, 0.6, w) : 1, wake = s.t < 0 ? smooth(0, 0.3, w) : 1; small(s, 'haand', up); if (s.t > 2) s.pose('staa'); if (s.t < 3) stare(s, lerp(0.07, lerp(1.35, 1.1, s.k(2, 2.3)), wake)); s.lantern = { k: lerp(0.75, 1, wake), r: lerp(0.55, 1, wake) };
      // Off its hook, turning its back to us on the way, as her arm comes down (it follows her hand all the way); and the dark goes with her.
      if (off < 1) { const eye = off < 0.5 ? 1 : 0; q.joint('moerk').a = q.joint('oeje').a = eye; q.joint('bag').a = 1 - eye; q.joint('oeje').sx = 1.15; q.joint('oeje').sy = 1.3; s.after.push(() => { const f = s.sif, A = f.joint('armB'), B = f.joint('underB'), to = [A.r, B.r] as const; A.r = 1.95; B.r = 0.12; f.solve(); const h0 = f.point('haandB', 0, 0.16); A.r = lerp(1.95, to[0], off); B.r = lerp(0.12, to[1], off); f.solve(); const h = f.point('haandB', 0, 0.16); q.x = h.x + lerp(LILLE[0] + 0.25 + f.x - h0.x, f.flip * 0.1, off); q.y = h.y + lerp(LILLE[1] - h0.y, 0.62, off); q.r *= off; q.sx = 1 - 0.9 * Math.sin(Math.PI * off); }); }
      if (w < 0.3) { const m = s.p('moerke'); m.shown = true; m.x = 2; m.alpha = 0.86 * (1 - smooth(0, 0.3, w)); s.sif.plane = q.plane = 'foran'; q.order = -4; }
      grip(s, s.t < 0 ? mist(0.5 + w / 2, 0, 0.25) : 0.25 * (1 - s.k(0, 0.5)), grab, hit);
      s.lyd(0.5, 'svip'); s.lyd(0.95, 'bump'); s.ryst(0.95, 0.14, 0.5); s.lyd(2.05, 'svup'); s.lyd(2.7, 'glas'); s.ryst(2.7, 0.06, 0.3); s.lyd(3.1, 'knirk', 0.9);
      for (let i = 1; i <= 3; i++) q.joint(`skab${i}`).a = s.k(2.6 + i * 0.28, 2.8 + i * 0.28); q.joint('glimt').a = 0.9 * s.puls(2.45, 2.6, 2.75, 3.1); if (off >= 1) q.joint('moerk').a = s.k(2.3, 2.6);
      twin(s, up);
      if (up > 0) s.lamp(SX + 1.3, -3.9, 3.2, 0.4 * up, [1, 0.93, 0.8]); s.lamp(M + 1, -4.8, 5, 0.45 + 0.3 * up, [0.95, 0.86, 0.66]); tremble(s, 2.7, -1, -4); const c = s.puls(2.7, 3.4, 4.6, 5.4); s.cam = { x: -1.3 * c, y: -0.35 * c, zoom: 1 + 0.35 * c }; s.after.push(() => { const e = s.sif.joint('oejne'); e.sy = lerp(e.sy, 0.1, s.puls(5.6, 5.75, 6.15, 6.3)); });
    } },
    // 11: out through the glass, grey in there, and in their own colours when they land.
    { side: 11, x: 10.2, zoom: 1.35, y: 0, sif: { x: SX - 0.4 }, nat: { x: M - 2.9, pose: 'sid', flip: -1, y: 0.5 }, dur: 8.9, play: (s) => {
      hide(s); grey(s, SX, 0); const w = came(s, SX, SX - 0.4); if (s.t < 0) s.sif.flip = 1; stiff(s, 3 - s.k(0.6, 0.7) - s.k(2.0, 2.1) - s.k(3.4, 3.5), 0.2 * w * (1 - s.k(0, 0.5)), lerp(-1.8, -3.15, w));
      const c = s.puls(4.8, 5.8, 7.9, 8.9); s.cam = { x: -1.05 * c, y: 1.62 * c, zoom: 1 + 0.9 * c };
      // t0 it leaps, in there; t1 it lands, out here, and only then it turns to us and sits down.
      kid.forEach((n, i) => { const q = s.p(n), t0 = 0.6 + i * 1.4, t1 = t0 + 1.35, a = s.k(t0, t0 + 0.55, 'lige'), b = s.k(t0 + 0.55, t1, 'lige'), k = s.p('skab'), out = b > 0, end = LAST[i]!, fy = ROWK[i]!, sx = k.x + [0.5, 0.1, -0.5][i]! * k.size, mx = M + [1.8, 0.8, 0.1][i]!, face = end > mx ? 1 : -1, turn = face > 0 ? s.k(t1 + 0.3, t1 + 0.65, 'lige') : 0;
        q.shown = a > 0; q.alpha = s.k(t0, t0 + 0.25); q.order = out ? 2 + i : -36; const x = out ? lerp(mx, end, b) : lerp(sx, mx, a), y = out ? lerp(-1.9, fy, b * b) - 1.7 * b * (1 - b) * 2 : lerp(k.y - 3.0, -1.9, a) - 1.3 * a * (1 - a) * 2; q.x = x; q.y = y; q.size = out ? KID : lerp(0.7, 1, a) * KID; q.flip = turn > 0.5 ? -1 : face; q.r = face * (out ? lerp(-0.1, 0.45, b) * (1 - s.k(t1 - 0.1, t1 + 0.2)) : lerp(-0.5, -0.1, a)); q.shadow = 0.42 * b; q.mem.ground = fy; const land = s.puls(t1, t1 + 0.1, t1 + 0.14, t1 + 0.4); q.sy = 1 - 0.16 * land; q.sx = (1 + 0.1 * land) * Math.max(0.12, Math.abs(Math.cos(Math.PI * turn)));
        const o = { now: s.now, graa: 1 - s.k(t1 - 0.2, t1 + 0.7) }, down = s.k(t1 - 0.1, t1 + 0.15); tremble(s, t0 + 0.5, mx - M, -2.3, 0.95); s.burst({ kind: 'gnist', at: t0 + 0.55, x: mx, y: -2.2, n: 14, force: 3.4, life: 0.7, size: 0.07, seed: i + 3, colors: ['#CFE0FF', '#9FB8E8'] }); s.lyd(t0, 'hop', 0.5); s.lyd(t0 + 0.55, 'plask', 0.3); s.lyd(t1, 'pote'); s.lyd(t1 + 0.1, 'mjav', 0.4);
        if (i < 2) { flow(q, o, ['hop', 1], ['staa', down], ['sid', s.k(t1 + 0.7, t1 + 1.1)]); return; }
        const go = s.k(5.2, 5.8), back = s.k(7.4, 7.9); if (b >= 1) { q.x = end - 0.42 * go + 0.3 * back; q.y = fy - 0.06 * go + 0.06 * back; } flow(q, { ...o, fase: -q.x * 5, bid: s.puls(5.85, 6.05, 6.65, 6.85) }, ['hop', 1], ['staa', down], ['gaa', s.k(5.2, 5.35)], ['staa', s.k(5.7, 5.85)], ['gaa', s.k(7.4, 7.55)], ['sid', s.k(7.7, 8.1)]); });
      // It turns round, without any hurry.
      const round = s.k(6.85, 7.45, 'lige'); if (s.t >= 0) { s.nat.flip = round > 0.5 ? 1 : -1; s.nat.sx = Math.max(0.12, Math.abs(Math.cos(Math.PI * round))); }
      s.lyd(5.95, 'bid', 0.5); const lie = s.t < 0 ? 0 : s.puls(4.5, 5.3, 6.45, 6.8); s.after.push(() => { const n = s.nat, hurt = s.puls(5.95, 6.1, 6.35, 6.65); for (let i = 1; i <= 8; i++) for (const q of [n.joint(`hale${i}`), n.joint(`hale${i}_`)]) q.r = lerp(q.r, i === 1 ? 3.78 + 0.05 * hurt * Math.sin(s.now * 15) : i > 5 ? -0.1 : 0.07, lie); n.joint('oejne').sy = lerp(1 + 0.35 * hurt, 0.55, s.k(6.7, 7)); });
    } },
    // 12: two mirrors look at each other, and time goes on. Nat goes last.
    { side: 12, x: 8.4, zoom: 1.25, y: -0.5, sif: { x: SX - 0.2 }, sifEnd: { x: -1.3, flip: -1 }, nat: { x: M - 2.5, pose: 'sid', y: 0.35 }, dur: 10.6, play: (s) => {
      hide(s); const w = came(s, SX - 0.4, SX - 0.2); stiff(s, 0, 0.12 * w * (1 - s.k(0, 0.6)), -3.15, false); grey(s, TRUNK.x, 1.3); const q = s.p('lille'), put = s.k(0.3, 1.1), free = s.k(1.1, 1.6), walk = smooth(1.7, 6.0, s.t);
      // Out of her hand and on to the trunk; then the arm falls back to where it would have been.
      let arm = 0, lower = 0; s.after.unshift(() => { arm = s.sif.joint('armB').r; lower = s.sif.joint('underB').r; }); small(s, 'haand', 1 - 0.45 * put); shows(s); if (put >= 1) q.order = -12; q.joint('glimt').a = 0.5 * s.puls(1.1, 1.3, 1.6, 2.2); s.lyd(1.1, 'bump', 0.4);
      s.after.push(() => { q.x = lerp(q.x, TRUNK.x + 0.1, put); q.y = lerp(q.y, TRUNK.y - 0.98, put); q.r = lerp(q.r, 0.07, put); q.sx = lerp(1, 0.86, put); const a = s.sif.joint('armB'), b = s.sif.joint('underB'); a.r = lerp(a.r, arm, free); b.r = lerp(b.r, lower, free); });
      if (s.t >= 0) { s.sif.x = lerp(SX - 0.2, -1.3, walk); s.sif.flip = walk > 0.01 ? -1 : 1; }
      PEND.forEach((_c, i) => { const a = s.k(2 + i * 0.4, 3.4 + i * 0.4), p = s.p(`pend${i}`); p.r = lerp(p.r, 0.13 * Math.sin(s.now * 3.14 + i * 1.3), a); }); for (let i = 0; i < 15; i++) s.lyd(2.2 + i * 0.55, 'tik', i % 2 ? 0.35 : 0.5); // tik and tak: every other one softer
      s.lamp(2.4, -4.6, 5.5, 0.45 * s.k(2, 4), [1, 0.84, 0.6]); s.lamp(8.4, -3.2, 4.6, 0.6 * s.k(1, 1.5), [1, 0.9, 0.7]); s.lamp(-7, -4.5, 4.6, 0.45 * s.k(3, 5), [1, 0.84, 0.6]); s.lantern = { k: 1 - 0.25 * s.k(4, 6), r: 1 };
      kid.forEach((n, i) => { const k = s.p(n), a = LAST[i]! - (i === 2 ? 0.12 : 0), b = [-2.8, -3.9, -4.9][i]!, t0 = 0.5 + 0.45 * (2 - i), go = stroll(s.k(t0, t0 + 4.5, 'lige')); k.x = lerp(a, b, go); k.y = lerp(ROWK[i]!, [0.35, 0.1, 0.6][i]!, go); k.size = KID; k.mem.ground = k.y; k.flip = -1; k.shown = true; k.order = [3, 2, 4][i]!; flow(k, { fase: -k.x * 2.5, now: s.now }, ['sid', 1], ['gaa', s.k(t0, t0 + 0.4)], [i ? 'staa' : 'sid', s.k(t0 + 4.2, t0 + 4.5)]); });
      const back = smooth(4.6, 6.4, s.t), follow = s.k(1.8, 4.1) * (1 - back), cat = back * (1 - s.k(7.7, 9.4)), out = s.k(7.8, 10.0), shutUp = s.puls(5.9, 6.9, 7.5, 8.6); s.cam = { x: -4.2 * follow + 1.2 * cat - 0.9 * shutUp - 3.8 * out, y: 0.25 * cat + 1.0 * shutUp - 0.1 * out, zoom: 1 + 0.18 * cat + 0.62 * shutUp - 0.06 * out };
      const off = smooth(7.9, 10.4, s.t); if (s.t >= 0) { s.nat.x = lerp(M - 2.5, 3.2, off); s.nat.flip = off > 0.01 ? -1 : 1; } if (off > 0) s.kat('staa');
      const shutE = s.puls(6.5, 7.0, 7.5, 7.9); s.after.push(() => { const n = s.nat; n.joint('oejne').sy = lerp(1, 0.08, shutE); n.joint('hoved').r -= 0.3 * (1 - s.k(7.7, 8.2)); });
    } },
  ],
};
/** In the small mirror: Skab behind Skab behind Skab. */
function shows(s: Show) { const q = s.p('lille'); q.joint('moerk').a = 1; for (let i = 1; i <= 3; i++) q.joint(`skab${i}`).a = 1; }
/** What it is when it has caught sight of itself: open, staring, its hands shut on nothing. x0: where her image has gone. */
function stiff(s: Show, katte: number, dust: number, x0: number, held = true) {
  if (held) { small(s, 'haand', 1); shows(s); }
  grip(s, dust, 1, 1, x0, katte); if (held) twin(s); else s.p('spejlsif').shown = false; s.lamp(M + 0.9, -4.6, 5, 0.75, [0.95, 0.86, 0.66]);
}
/** len: how long each of the rings lives. */
function tremble(s: Show, at: number, x: number, y: number, len = 1.5) { const g = s.p('glas'); for (let i = 0; i < 3; i++) { const q = s.t - at - i * 0.22, k = clamp(q / len, 0, 1), j = g.joint(`ring${i}`); if (q > 0 && q < len) { j.x = x; j.y = y; j.sx = j.sy = 0.2 + 2.6 * k; j.a = 0.55 * (1 - k) * Math.min(1, q * 6); } } }
export default set;
