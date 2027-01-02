// Story 3, the plank bridge: black water that mirrors everything, milk-white mist, moss green, and one amber lantern. What both landscapes of the bog share lives here too.
import { clamp, lerp, smooth, stroll } from '../core/math';
import { blend, hex, type RGB } from '../core/palette';
import { rng, type Rng } from '../core/rng';
import { RAEV, moveRaev } from '../cast/raev';
import { NAT } from '../cast/nat';
import { SIF } from '../cast/sif';
import { LYGTEMAEND, moveLygtemaend, moveRinge, ringDef } from '../cast/slam';
import { INK, LayerBuilder, Mat, mix3, type Shade } from '../paper/builder';
import { moss } from '../paper/forest';
import { tuft } from '../paper/flora';
import type { Pt } from '../paper/geom';
import type { Profile } from '../paper/ground';
import { on, roots, slab } from '../paper/land';
import type { LayerDef, Scene } from '../paper/scene';
import { curl, cut, ink, type PartDef, type Puppet, type PuppetDef } from '../stage/puppet';
import type { Cast, SetDef, Show } from '../stage/set';
import { branches } from './skov';

/** Where the near water stands, and where the further water ends against the mist. */
export const VAND = 0.78, BAG = -0.62;
const SOFT: Shade = { dx: 0.05, dy: 0.07, soft: 0.16, alpha: 0.3 };
const STEPS: [number, RGB][] = [[BAG, hex('#8FA68C')], [0.1, hex('#48706A')], [0.8, hex('#1B3A39')], [1.7, hex('#0D2022')], [4, hex('#07131A')]];
/** The water: mist lies in it far off, and nothing at all close by. */
export const sort = (y: number): RGB => { for (let i = 1; i < STEPS.length; i++) { const [b, q] = STEPS[i]!, [a, p] = STEPS[i - 1]!; if (y <= b) return mix3(p, q, clamp((y - a) / (b - a), 0, 1)); } return STEPS[STEPS.length - 1]![1]; };

// --- far off
type Far = { par: number; seed: number; x0: number; x1: number; floor: number; tree: string; mist: string; water: [string, string]; dead: number; rush: number; h: number; skip?: readonly (readonly [number, number])[]; /** Where day breaks. */ gry?: number };
/** A strip of the bog behind the mist: dead trees that stand in the water, rushes, low tussocks, and all of it once more upside down. */
export function mose(o: Far): LayerBuilder {
  const p = o.par, l = new LayerBuilder(0.1 + 0.3 * p), r = rng(o.seed), a = o.x0 * p - 12, b = o.x1 * p + 12, f = o.floor, free = (x: number) => !o.skip?.some(([m, n]) => x / p > m && x / p < n), fog = hex(o.mist), tree = hex(o.tree);
  const tone = (dark: number) => (_x: number, y: number): RGB => mix3(mix3(tree, fog, 1 - dark), fog, 0.7 * smooth(f - 1.1, f, y) * (y < f ? 1 : 0));
  l.sheet([[a - 2, 9, 1], [a - 2, f, 1], [b + 2, f, 1], [b + 2, 9, 1]], { paint: (_x, y) => mix3(hex(o.water[0]), hex(o.water[1]), clamp((y - f) / (0.5 + 1.6 * p), 0, 1)), shade: null, step: 0.6, fill: 1.4, depth: 0.24, line: 0 });
  const twice = (draw: (m: (x: number, y: number) => Pt, k: number) => void) => { draw((x, y) => [x + 0.05 * Math.sin(y * 9), f + (f - y) * 0.62], 0.42); draw((x, y) => [x, y], 1); };
  for (let x = a; x < b; x += lerp(1.4, 4.2, r()) / o.dead * (0.5 + p)) { if (!free(x)) continue;
    const h = o.h * (0.4 + 0.75 * r()), w = (0.07 + 0.11 * r()) * (0.6 + 1.5 * p), lean = (r() - 0.5) * 1.5, arms = Array.from({ length: 2 + Math.floor(r() * 3) }, () => [0.35 + 0.6 * r(), r() < 0.5 ? -1 : 1, 0.35 + 0.8 * r(), r()] as const), dark = 0.72 + 0.28 * r(), at = (t: number): [number, number] => [x + lean * t * t + 0.06 * Math.sin(t * 9 + x), f + 0.08 - h * t];
    twice((m, k) => { l.strip([0, 0.2, 0.45, 0.7, 0.9, 1].map((t) => m(...at(t))), (t) => w * (1.15 - 0.72 * t) + 0.25 * w * Math.exp(-t * 14), { paint: tone(dark * k), mat: Mat.sheet, line: k < 1 ? 0 : 0.3, shade: null, step: 0.3 });
      for (const [t, d, n, c] of arms) { const [x0, y0] = at(t), q = n * (0.5 + 1.2 * p) * (1.3 - 0.6 * t); l.strip([m(x0, y0), m(x0 + d * q * 0.5, y0 - q * (0.15 + 0.3 * c)), m(x0 + d * q, y0 - q * (0.1 + 0.9 * c))], (u) => w * 0.42 * (1 - 0.8 * u) + 0.006, { paint: tone(dark * k), mat: Mat.sheet, line: 0, shade: null, step: 0.2 }); } });
    if (p > 0.4 && r() < 0.5) branches(l, r, ...at(0.8), lean > 0 ? -0.9 : -2.2, 1.1 * p + 0.4, w * 0.35, blend(o.tree, o.mist, 1 - dark), 1, 0.6);
  }
  for (let x = a; x < b; x += lerp(0.8, 2.6, r()) / o.rush) { if (!free(x)) continue;
    const n = 4 + Math.floor(7 * r()), w = 0.35 + 1.1 * r(), low = 0.12 + 0.2 * r(), g = (0.5 + 0.9 * r()) * (0.5 + 1.5 * p), t0 = 0.65 + 0.35 * r(), stems = Array.from({ length: n }, (_, i) => [x + ((i + 0.5) / n - 0.5) * 1.5 * w, g * (0.5 + 0.7 * r()), (r() - 0.35) * 0.4, r()] as const);
    twice((m, k) => { l.sheet([m(x - w, f + 0.02), m(x - w * 0.55, f - low * 0.8), m(x + w * 0.1, f - low), m(x + w * 0.65, f - low * 0.7), m(x + w, f + 0.02)], { paint: tone(t0 * k), shade: null, step: 0.25, depth: 0.1, line: k < 1 ? 0 : 0.3 });
      for (const [sx, sh, d, c] of stems) { l.strip([m(sx, f), m(sx + d * sh * 0.4, f - sh * 0.6), m(sx + d * sh, f - sh)], (t) => (0.018 + 0.03 * p) * (1 - 0.8 * t) + 0.004, { paint: tone(t0 * k), mat: Mat.sheet, line: 0, shade: null, step: 0.25 }); if (c > 0.6 && k === 1) l.strip([m(sx + d * sh * 0.7, f - sh * 0.8), m(sx + d * sh * 0.95, f - sh * 0.98)], () => 0.02 + 0.055 * p, { paint: tone(t0), mat: Mat.sheet, line: 0, shade: null, step: 0.1 }); } });
  }
  if (o.gry) { l.glow(o.gry, f - 1.6, 11, 5.5, '#C98A3E'); l.glow(o.gry + 1, f - 0.6, 6, 2.4, '#D89A4A'); l.glow(o.gry, f + 1, 8, 1.6, '#A8743A'); }
  // Light that lies flat on the water.
  for (let i = 0; i < (b - a) * 1.4; i++) { const x = a + r() * (b - a), y = f + 0.08 + r() * (0.4 + 1.2 * p), w = (0.5 + 1.6 * r()) * (0.5 + p); l.strip([[x, y], [x + w * 0.5, y + 0.015], [x + w, y]], (t) => 0.018 * Math.sin(Math.PI * clamp(t, 0.03, 0.97)) + 0.003, { paint: i % 3 ? blend(o.mist, '#FFF6DC', 0.4) : o.water[1], mat: Mat.brush, drift: 0.15, shade: null, step: 0.4 }); }
  return l;
}
/** A bank of mist, torn into a few long pieces. */
export function dis(y: number, x0: number, x1: number, par: number, seed: number, o: { gap?: number; w?: number; h?: number; free?: number; paint?: string } = {}): LayerDef {
  const l = new LayerBuilder(0.1), r = rng(seed), w = o.w ?? 7, h = o.h ?? 0.9;
  for (let x = x0 * par - 14; x < x1 * par + 14; x += (o.gap ?? 8) * (0.6 + 0.8 * r())) { const q = w * (0.7 + 0.6 * r()), v = y + (r() - 0.5) * h, k = h * (0.7 + 0.6 * r()); l.sheet([[x - q, v], [x - q * 0.45, v - k * 0.8], [x + q * 0.25, v - k * 0.55], [x + q, v + 0.1], [x + q * 0.35, v + k * 0.75], [x - q * 0.5, v + k * 0.6]], { paint: o.paint ?? '#EFF0DE', mat: Mat.mist, shade: null, step: 0.5, depth: 1.1, fill: 0.8, drift: 0.35, line: 0 }); }
  return { paper: l, par, thick: 0.02, free: o.free ?? 0.5 };
}
/** A moon behind the mist, with its ring of wet air. */
export function maane(x: number, y: number, r: number): LayerBuilder { const l = new LayerBuilder(0.1); l.glow(x, y, r * 4.6, r * 3.9, '#8E8658'); l.glow(x, y, r * 2.2, r * 2, '#77704A'); for (const k of [1.42, 1.3, 1.2, 1.12]) l.sheet(Array.from({ length: 16 }, (_, i): Pt => { const a = (i / 16) * 6.2832; return [x + Math.cos(a) * r * k, y + Math.sin(a) * r * k]; }), { paint: (_u, v) => mix3(hex('#FFFBEA'), hex('#F4E8C2'), clamp(0.4 + (v - y) / r * 0.5, 0, 1)), mat: Mat.mist, shade: null, step: 0.12, fill: 0.5, depth: 1.1, line: 0 }); return l; }
// --- the near water
/** The black water from behind the bridge to under the eye, with what little lies on it. */
export function vand(l: LayerBuilder, r: Rng, x0: number, x1: number) {
  l.sheet([[x0, 9, 1], [x0, BAG, 1], [x1, BAG, 1], [x1, 9, 1]], { paint: (_x, y) => sort(y), shade: null, step: 0.7, fill: 0.9, depth: 0.55, line: 0 });
  for (let i = 0; i < (x1 - x0) * 1.1; i++) { const t = r(), x = x0 + r() * (x1 - x0), y = BAG + 0.1 + 4.4 * t * t, w = 0.6 + 2.2 * r() + 1.5 * t; l.strip([[x, y], [x + w * 0.5, y + 0.02], [x + w, y - 0.01]], (u) => (0.012 + 0.02 * r()) * Math.sin(Math.PI * clamp(u, 0.03, 0.97)) + 0.004, { paint: () => mix3(sort(y), i % 3 ? hex('#DDE3C4') : hex('#060E10'), i % 3 ? 0.42 - 0.3 * t : 0.5), mat: Mat.brush, drift: 0.2, shade: null, step: 0.4 }); }
  // Duckweed and lily pads.
  for (let i = 0; i < (x1 - x0) * 0.35; i++) { const x = x0 + r() * (x1 - x0), y = 1.5 + 1.9 * r(), w = 0.18 + 0.3 * r(); l.sheet([[x - w, y], [x - w * 0.5, y - w * 0.2], [x + w * 0.5, y - w * 0.2], [x + w, y], [x + w * 0.5, y + w * 0.2], [x + w * 0.1, y + w * 0.05, 1], [x - w * 0.45, y + w * 0.21]], { paint: i % 2 ? '#47643F' : '#5E7647', shade: null, step: 0.08, depth: 0.1, line: 0.5 }); }
}
/** A standing clump of reeds that only the wind moves. */
export function klynge(l: LayerBuilder, r: Rng, x: number, y: number, n: number, h: number, w: number, paints: readonly string[], head = '#6B4A34') {
  for (let i = 0; i < n; i++) { const u = (i + 0.5) / n - 0.5, X = x + u * w + (r() - 0.5) * 0.2, H = h * (0.55 + 0.5 * r()), d = u * 0.5 + (r() - 0.35) * 0.35, bend = { x: X, y, height: H, flex: 0.06, wilt: 0.22 }, at = (t: number): Pt => [X + d * H * 0.35 * t * t, y - H * t], c = paints[i % paints.length]!;
    l.strip([at(0), at(0.5), at(1)], (t) => 0.045 * (1 - 0.7 * t) + 0.006, { paint: c, bend, shade: null, step: H / 6 });
    if (r() < 0.45) { l.strip([at(0.82), at(0.9), at(0.97)], (t) => 0.1 * Math.sin(Math.PI * clamp(t * 0.8 + 0.1, 0, 1)) ** 0.4, { paint: head, bend, mat: Mat.sheet, line: 0.6, shade: null, step: 0.08 }); }
    for (let k = 0; k < 2; k++) { const t = 0.05 + 0.3 * r(), q = H * (0.45 + 0.3 * r()), s = r() < 0.5 ? -1 : 1, [a, b] = at(t); l.strip([[a, b], [a + s * q * 0.16, b - q * 0.55], [a + s * q * (0.3 + 0.35 * r()), b - q * (0.95 - 0.35 * r())]], (v) => 0.055 * Math.sin(Math.PI * clamp(v * 0.85 + 0.12, 0, 1)) + 0.004, { paint: paints[(i + k + 1) % paints.length]!, bend, shade: null, step: q / 5 }); }
  }
}
export const SIV = ['#6F8B4E', '#4C6B45', '#8F9C58', '#35543F'];
/** What stands nearest the eye, dark and out of focus, in the corners of each picture only: kant gives where the middles are. */
export function kant(mid: readonly number[], seed: number, land: [string, string] = ['#2B3F33', '#101D1B']): LayerDef {
  const par = 1.35, l = new LayerBuilder(0.3, false), r = rng(seed), x0 = mid[0]! * par - 16, x1 = mid[mid.length - 1]! * par + 16, open = (x: number) => Math.max(...mid.map((m) => Math.exp(-(((x - m * par) / 6.4) ** 4)))), top = (x: number) => -1.5 - (0.3 * Math.sin(x * 0.5 + 1) + 0.2 * Math.sin(x * 1.3)) * (1 - 0.7 * open(x)) - 0.06 * Math.sin(x * 3.7) + 0.95 * open(x);
  mid.forEach((m, i) => { for (const d of [-1, 1]) { const x = m * par + d * (9.1 + 0.9 * r()); klynge(l, r, x, top(x) + 0.3, 8 + Math.floor(4 * r()), (i + (d > 0 ? 1 : 0)) % 2 ? 6.2 : 4.4, 2.6, ['#2C4636', '#1C332C', '#3E5A3E'], '#3A2C26'); } });
  for (let x = x0; x < x1; x += 2.2 + 2.4 * r()) if (open(x) < 0.7) tuft(l, r, x, top(x) + 0.25, { n: 6, h: 0.9 + 0.8 * r(), w: 0.07, lean: 0.2, paints: ['#2E4A38', '#1D352C', '#4B6442'], shade: null });
  const line: Pt[] = []; for (let x = x0 - 2; x <= x1 + 2; x += 0.9) line.push([x, top(x) + (r() - 0.5) * 0.14]);
  l.sheet(slab(line, 7), { paint: (_x, y) => mix3(hex(land[0]), hex(land[1]), clamp((y + 2) / 1.6, 0, 1)), shade: { dx: 0.1, dy: -0.1, soft: 0.5, alpha: 0.3 }, step: 0.45, depth: 0.55 });
  return { paper: l, par, thick: 0.08, soft: 3.4, sill: -9.5, tone: [0.27, 0.52] };
}
/**
 * Firm ground at the edge of the bog: a low brink of peat with a mane of grass, and the same black water in front of it as everywhere else.
 * Runs from x0 to x1; ud: how the end that goes out into the water comes down (-1: that is the left end, 1: the right one).
 */
export function brink(l: LayerBuilder, r: Rng, x0: number, x1: number, ud: -1 | 1, top: (x: number) => number, o: { sod: [string, string]; peat: [string, string, string]; hair: readonly string[]; rod: string }) {
  const end = ud > 0 ? x1 : x0, far = (x: number) => Math.abs(x - end), low = (x: number) => 1.42 + 0.13 * Math.sin(x * 0.55 + 1) + 0.06 * Math.sin(x * 1.7), shelf = (x: number) => 0.16 * smooth(1.5, 0, far(x)), up = (x: number) => top(x) + shelf(x);
  const [s0, s1] = o.sod.map(hex) as [RGB, RGB], [p0, p1, p2] = o.peat.map(hex) as [RGB, RGB, RGB], over: Pt[] = [], under: Pt[] = [];
  for (let x = x0; x <= x1 + 1e-6; x += (x1 - x0) / Math.round((x1 - x0) / 0.7)) { over.push([x, up(x)]); const k = smooth(0, 1.4, far(x)); under.push([x + (r() - 0.5) * 0.2, lerp(up(end) + 0.78, low(x) + 0.1 * (r() - 0.5), k)]); }
  const wet: [number, number][] = under.map(([x, y]) => [x, y + 0.02]);
  // What it throws on the water, then itself: grass, dark turf, peat in beds that were laid down year by year, wet at the foot.
  l.sheet([...wet.map(([x, y]): Pt => [x, y - 0.15]), ...wet.slice().reverse().map(([x, y], i): Pt => [x, y + 0.75 + 0.3 * Math.sin(i * 1.3) + 0.3 * r()])], { paint: '#050E10', mat: Mat.mist, shade: null, step: 0.4, depth: 0.55, fill: 0.5, line: 0, drift: 0.06 });
  const nose: Pt[] = [[end + ud * 0.24, up(end) + 0.24], [end + ud * 0.14, up(end) + 0.55]]; l.sheet([...over, ...(ud > 0 ? nose : []), ...under.slice().reverse(), ...(ud < 0 ? nose.reverse() : [])], { paint: (x, y) => { const d = y - up(x), n = 0.06 * Math.sin(x * 0.9) + 0.03 * Math.sin(x * 2.7 + 1); if (d < 0.3) return mix3(s0, s1, clamp(d / 0.3, 0, 1)); const q = (d + n - 0.3) * 4.2, b = q - Math.floor(q), c = mix3(p0, p1, clamp((d - 0.3) * 1.1 + (Math.floor(q) % 2 ? 0.22 : 0), 0, 1)); return mix3(mix3(c, p2, b < 0.16 ? 0.45 : 0), p2, smooth(0.5, 1.15, d)); }, shade: { dx: 0, dy: 0.1, soft: 0.3, alpha: 0.35 }, step: 0.16, fill: 0.16, depth: 0.55, line: INK });
  for (let x = x0 + 1.5; x < x1 - 1.5; x += 2.6 + 3 * r()) if (far(x) < 34) roots(l, r, x, up(x) + 0.34, 0.75 + 0.4 * r(), o.rod);
  for (let x = x0 + 0.1; x < x1; x += 0.15 + 0.12 * r()) { if (far(x) > 34) continue; const y = up(x) + 0.02, h = (0.24 + 0.55 * r() * r()) * (1 + 0.4 * Math.sin(x * 1.1)), d = (r() - 0.5) * 0.3; l.strip([[x, y], [x + d * 0.7, y + h * 0.45], [x + d, y + h]], (t) => 0.048 * (1 - t) ** 0.8 + 0.006, { paint: o.hair[Math.floor(r() * o.hair.length)]!, line: 0.4, shade: null, step: 0.2 }); }
  // Where water meets it: one bright thread, and a few stones and tussocks that have come loose.
  l.strip(wet, (t) => 0.02 + 0.014 * Math.sin(t * 60), { paint: '#B9C8A4', line: 0, mat: Mat.sheet, shade: null, step: 0.4 });
  for (let x = x0 + 2; x < x1 - 1; x += 3.5 + 5 * r()) { if (far(x) > 34) continue; const w = 0.35 + 0.5 * r(), y = low(x) + 0.25 + 0.25 * r(); l.sheet([[x - w, y], [x - w * 0.7, y - w * 0.4], [x + w * 0.1, y - w * 0.58], [x + w * 0.75, y - w * 0.36], [x + w, y], [x, y + 0.07]], { paint: (_u, v) => mix3(s1, p2, clamp((v - y + w * 0.5) / (w * 0.6), 0, 1)), shade: null, step: 0.12, depth: 0.24, line: 0.7 }); l.strip([[x - w * 1.25, y + 0.02], [x, y + 0.09], [x + w * 1.25, y + 0.02]], (t) => 0.016 * Math.sin(Math.PI * clamp(t, 0.03, 0.97)) + 0.003, { paint: '#B9C8A4', line: 0, mat: Mat.sheet, shade: null, step: 0.2 }); tuft(l, r, x, y - w * 0.35, { n: 5, h: 0.5 + 0.4 * r(), w: 0.035, lean: 0.2, paints: o.hair, shade: null }); }
}
/** The moon in the near water, in pieces. mid: where the middles of the pictures are; x: where the moon stands in the picture of camera 0. */
export function maaneglans(l: LayerBuilder, r: Rng, mid: readonly number[], x: number, paint = '#D9DDB0') {
  for (const m of mid) for (let i = 0; i < 15; i++) { const t = i / 14, y = VAND + 0.28 + 2.1 * t ** 1.25, w = (0.25 + 0.95 * Math.sin(Math.PI * (0.15 + 0.7 * t))) * (0.55 + 0.7 * r()), X = m * 0.97 + x + (r() - 0.5) * 0.7; l.strip([[X - w, y], [X, y + 0.02], [X + w, y - 0.01]], (u) => (0.022 + 0.022 * t) * Math.sin(Math.PI * clamp(u, 0.03, 0.97)) + 0.003, { paint: () => mix3(sort(y), hex(paint), 0.62 - 0.25 * t), mat: Mat.brush, drift: 0.12, shade: null, step: 0.3 }); }
}
// --- what moves
/** The light of the moon in the wet air, laid over the dark that the page brings. x: where the moon is at camera 0. */
export const MAANELYS: PuppetDef = { free: 1, parts: [{ name: 'm', at: [0, 0], draw: (l) => { l.glow(0, 0, 7, 5.6, '#5F6442'); l.glow(0, 0, 3.6, 3.3, '#8C8A5E'); l.glow(0, 0, 2.15, 2.15, '#FFF2C8'); } }] };
export function maanelys(p: Puppet, x: number, y: number) { p.plane = 'bag'; p.order = -10; p.par = 0.03; p.home = 0; p.x = x; p.y = y; }
/** The mood of one page, hung between the distance and the bridge, 30 tern wide about its own middle. nat: the dark comes down; taet: pale mist hides the trees; kulde: what little colour there is in the dark. */
export const LUFT: PuppetDef = { free: 0.5, parts: [
  { name: 'taet', at: [0, 0], draw: (l) => { const r = rng(5); for (let i = 0; i < 26; i++) { const t = i / 25, y = -9 + 8.2 * t; l.glow((r() - 0.5) * 20, y, 9 + 5 * r(), 1.9 + 1.3 * r(), blend('#8FA89B', '#E3E7D0', t), Mat.mist); } } },
  { name: 'nat', at: [0, 0], draw: (l) => { for (const [x, y, rx, ry, k] of [[0, -10, 24, 8.5, 1], [0, -4.5, 20, 6.5, 0.8], [3, -2.5, 15, 4.2, 0.62], [-2, -7.5, 17, 6, 0.6]] as const) l.glow(x, y, rx, ry, `#0000${Math.round(k * 255).toString(16).padStart(2, '0')}`, Mat.shadow); } },
  { name: 'kulde', at: [0, 0], draw: (l) => { l.glow(0, -6, 19, 7, '#0B4A55'); l.glow(4, -1.6, 15, 2.6, '#2E6E62'); } },
] };
export function moveLuft(p: Puppet, x: number, o: { taet?: number; nat?: number; kulde?: number }) { p.x = x; p.y = 0; p.plane = 'bag'; p.order = -20; for (const n of ['taet', 'nat', 'kulde'] as const) p.joint(n).a = o[n] ?? 0; p.shown = Object.values(o).some((v) => v > 0.003); }
/** The water laid once more, thinly, over whatever is mirrored in it. */
export const slorDef = (x0: number, x1: number): PuppetDef => ({ free: 0, parts: [{ name: 'vand', at: [0, 0], draw: (l) => l.sheet([[x0, 9, 1], [x0, VAND + 0.1, 1], [x1, VAND + 0.1, 1], [x1, 9, 1]], { paint: (_x, y) => sort(y + 0.3), mat: Mat.mist, shade: null, step: 2, fill: 2, depth: 1.1, line: 0 }) }] });
/** The lantern in the water: a broken column of light. */
export const GLIMT: PuppetDef = { colour: true, free: 0.95, parts: Array.from({ length: 9 }, (_, i): PartDef => ({ name: `g${i}`, at: [0, (i - 4) * 0.3], draw: (l) => { const k = 1 - Math.abs(i - 4) / 5.2, w = 0.16 + 0.34 * k; if (i === 4) l.glow(0, 0, 1.5, 1.7, '#7A4E1E'); l.strip([[-w, 0.02], [0, 0], [w, 0.02]], (t) => 0.05 * (0.4 + k) * Math.sin(Math.PI * clamp(t, 0.02, 0.98)) + 0.004, { paint: k > 0.7 ? '#FFD98A' : '#E39A45', mat: Mat.ink, shade: null, step: 0.08 }); } })) };
/** Ripples: flat rings that widen on the water. */
export const KRUS: PuppetDef = { colour: true, free: 0.55, parts: [0, 1, 2, 3].map((i) => ({ name: `k${i}`, at: [0, 0] as [number, number], draw: (l: LayerBuilder) => { for (const [s, w, c] of [[1, 0.022, '#DCE6C6'], [0.95, 0.03, '#0A1717']] as const) { const o: Pt[] = Array.from({ length: 33 }, (_, k): Pt => { const a = (k / 32) * 6.2832 + 1; return [Math.cos(a) * s, Math.sin(a) * 0.24 * s + (s < 1 ? 0.02 : 0)]; }); l.strip(o, (t) => w * (0.35 + 0.65 * Math.abs(Math.sin(t * 6.2832 + i))), { paint: c, mat: Mat.ink, shade: null, step: 0.1 }); } } })) };
/** evig: they go on and on, t is then the clock. */
export function moveKrus(p: Puppet, t: number, o: { r: number; tid?: number; hver?: number; n?: number; evig?: boolean }) { const tid = o.tid ?? 2, n = o.n ?? 4; let any = false; for (let i = 0; i < 4; i++) { const q = p.joint(`k${i}`), u = o.evig ? (((t / tid - i / n) % 1) + 1) % 1 : (t - i * (o.hver ?? 0.5)) / tid, on = i < n && u > 0 && u < 1; q.a = on ? (1 - u) ** 0.8 * (o.evig ? Math.min(1, u * 6) : 1) : 0; if (on) { any = true; q.sx = q.sy = 0.12 + o.r * (1 - (1 - u) ** 1.6); } } p.shown = any; }
/** Reeds on joints: seven stems that bend the way a station tells them. The roots at 0,0. */
const STEMS = [[-1.3, 4.6], [-0.85, 6.2], [-0.35, 5.2], [0.05, 7.0], [0.5, 5.6], [0.95, 6.5], [1.35, 4.9]] as const, SEG = 4;
export function sivDef(seed = 1, size = 1): PuppetDef {
  const r = rng(seed);
  return { free: 0.15, parts: STEMS.flatMap(([x, h0], i) => { const h = h0 * size * (0.9 + 0.2 * r()), d = h / SEG, c = SIV[(i + seed) % 4]!, c2 = SIV[(i + seed + 1) % 4]!, lean = (r() - 0.5) * 0.4, ears = i % 2 === (seed % 2), sides = [r() < 0.5 ? -1 : 1, r() < 0.5 ? -1 : 1, 1];
    return Array.from({ length: SEG }, (_, k): PartDef => ({ name: `s${i}${k}`, on: k ? `s${i}${k - 1}` : undefined, at: k ? [0, -d] : [x * size, 0], draw: (l) => { const w = (t: number) => 0.06 * (1 - 0.68 * ((k + t) / SEG)) * size + 0.006, s: Pt[] = [[0, 0.03], [0, -d * 0.5], [0, -d - 0.02]];
      if (k < 3) { const D = sides[k]!, q = h * (0.42 - 0.06 * k), b: Pt[] = [[0, -d * 0.2], [D * q * 0.13 + lean * 0.3, -q * 0.55], [D * q * (0.42 - 0.08 * k), -q * (0.9 - 0.15 * k)]]; const v = (t: number) => 0.075 * size * Math.sin(Math.PI * clamp(t * 0.86 + 0.1, 0, 1)) ** 0.8 + 0.004; l.strip(b, (t) => v(t) + 0.022, { paint: '#16241F', mat: Mat.ink, shade: null, step: 0.2 }); l.strip(b, v, { paint: (_x, y) => mix3(hex(c2), hex('#BFC07A'), clamp(-y / q - 0.35, 0, 0.6)), mat: Mat.sheet, line: 0.5, shade: null, step: 0.2 }); }
      l.strip(s, (t) => w(t) + 0.024, { paint: '#16241F', mat: Mat.ink, shade: null, step: 0.3 }); l.strip(s, w, { paint: c, mat: Mat.sheet, line: 0.4, shade: null, step: 0.3 });
      if (k === SEG - 1 && ears) { const e: Pt[] = [[-0.1, -d * 0.35], [-0.12, -d * 0.62], [-0.08, -d * 0.86], [0.08, -d * 0.86], [0.12, -d * 0.62], [0.1, -d * 0.35]]; cut(l, e, { paint: (X) => mix3(hex('#9A6A42'), hex('#4A3028'), clamp(0.5 + X * 4, 0, 1)), step: 0.06, shade: null, fill: 0.1 }, 0.024); } } })); }).concat([{ name: 'fod', at: [0, 0], draw: (l: LayerBuilder) => { const w = 1.85 * size; l.sheet([[-w, 0.12], [-w * 0.84, -0.05], [-w * 0.55, -0.2], [-w * 0.34, -0.1], [-w * 0.05, -0.28], [w * 0.28, -0.12], [w * 0.5, -0.22], [w * 0.8, -0.04], [w, 0.12], [w * 0.6, 0.16], [w * 0.2, 0.13], [-w * 0.3, 0.19], [-w * 0.7, 0.15]], { paint: (_x, y) => mix3(hex('#48663F'), hex('#142825'), clamp((y + 0.15) / 0.28, 0, 1)), shade: null, step: 0.16, depth: 0.1, line: 0.5 }); } }, { name: 'straa', at: [0, 0], draw: (l: LayerBuilder) => { const w = 1.85 * size; for (let k = 0; k < 15; k++) { const X = w * (-0.92 + (1.84 * (k + 0.6 * r())) / 15), q = 0.35 + 0.75 * r(), d = (r() - 0.5) * 0.7; l.strip([[X, 0.08], [X + d * 0.4, -q * 0.55], [X + d, -q]], (t) => 0.05 * (1 - t) ** 0.8 + 0.006, { paint: SIV[k % 4]!, line: 0.5, shade: null, step: 0.2 }); } } }]) };
}
/** boej: how far they lean in all, radians, positive to the right. skil: stems left of the middle one way, right of it the other. */
export function moveSiv(p: Puppet, now: number, boej = 0, skil = 0) { for (let i = 0; i < STEMS.length; i++) for (let k = 0; k < SEG; k++) { const d = Math.sign(STEMS[i]![0] - 0.1) || 1; p.joint(`s${i}${k}`).r = (k ? 0.8 : 0.35) * (boej * (0.85 + 0.25 * Math.sin(i * 2.3)) + skil * d) * 0.36 + 0.014 * Math.sin(now * 1.1 + i * 1.3 - k * 0.7) * (1 + k) + (k ? 0.02 : 0.05) * STEMS[i]![0]; } }
/** A wall of mist, as wide as half the picture: long rags over each other, so that it has no outline. */
const RAGS = 9;
export const TAAGE: PuppetDef = { free: 0.6, parts: Array.from({ length: RAGS }, (_, i) => ({ name: `t${i}`, at: [0, 0] as [number, number], draw: (l: LayerBuilder) => { const r = rng(40 + i * 7), t = i / (RAGS - 1), y = -7.2 + 8 * t ** 0.8; for (let k = 0; k < 4; k++) l.glow((r() - 0.5) * 8, y + (r() - 0.5) * 1.1, 4.5 + 3.5 * r(), 1.3 + 1.1 * r(), blend('#DDE5D2', '#B9CAB4', t), Mat.mist); } })) };
export function moveTaage(p: Puppet, now: number, k = 1) { for (let i = 0; i < RAGS; i++) { const q = p.joint(`t${i}`); q.x = 0.6 * Math.sin(now * 0.22 + i * 2.1) + (1 - k) * (i % 3 - 1) * 1.5; q.y = 0.15 * Math.sin(now * 0.4 + i); q.a = k; } p.shown = k > 0.003; }
/** Some of Sif's own pieces once more, to be laid in front of what she holds or in front of her face. */
export const sifDel = (names: readonly string[]): PuppetDef => ({ colour: true, free: SIF.free, parts: SIF.parts.map((p) => (names.includes(p.name) ? p : { ...p, draw: undefined })) });
export const efter = (p: Puppet, q: Puppet) => { for (const d of p.def.parts) Object.assign(p.joint(d.name), q.joint(d.name)); p.x = q.x; p.y = q.y; p.flip = q.flip; p.r = q.r; p.size = q.size; p.shown = q.shown; p.alpha = q.alpha; };
/** Her mirror image and that of her lantern; to be said first at every station. vaad: how much water there is under somebody at x, 0..1, so that an image fades out where the land begins. */
export function spejl(s: Show, vaad: (x: number) => number) { s.p('haand').shown = false; s.after.push(() => { const m = s.p('spejl'), g = s.p('glimt'), n = s.p('katspejl'); s.nat.solve(); efter(n, s.nat); n.shadow = 0; n.order = -9; n.sy = -0.96 * s.nat.sy; n.y = 2 * VAND - s.nat.y; n.r = -s.nat.r; n.plane = 'plan'; n.alpha *= vaad(n.x); s.sif.solve(); efter(m, s.sif); m.shadow = 0; m.order = -9; m.sy = -0.96; m.y = 2 * VAND - s.sif.y; m.r = -s.sif.r; s.p('slor').order = -8; s.p('slor').alpha = 1; m.plane = 'plan'; m.alpha *= vaad(m.x); const at = s.sif.point('lygte', 0, 0.55); g.order = -7; g.x = at.x; g.y = Math.min(2 * VAND - at.y, 3.3); g.alpha = s.sif.shown ? 0.9 * Math.min(1, s.lantern.k) * vaad(g.x) : 0; for (let i = 0; i < 9; i++) { const q = g.joint(`g${i}`); q.x = 0.09 * Math.sin(s.now * 2.1 + i * 1.9); q.sx = 0.8 + 0.25 * Math.sin(s.now * 1.7 + i * 2.6); q.a = g.y + (i - 4) * 0.3 < VAND + 0.55 ? 0 : 1; } }); }
export const spejlCast = (x0: number, x1: number): Cast => ({ spejl: { def: SIF, order: -9 }, katspejl: { def: NAT, order: -9 }, slor: { def: slorDef(x0, x1), order: -8 }, glimt: { def: GLIMT, order: -7 } });
export const HIMMEL: Scene['sky'] = { top: hex('#1B3B3C'), mid: hex('#5E8C78'), low: hex('#F0DFAE'), band: hex('#9DB08C'), sun: hex('#FFE2A0'), horizon: 0.70, sunAt: [0.14, 0.1, 0.34, 0.22], cloud: [0.45, 0.35, 0.3, 0.3] };
export const MOSELYS = {
  air: hex('#DCE3C6'), shade: hex('#0D1D1C'), sun: [2.4, -1.4, 0.55] as [number, number, number], cast: [-0.9, 0.2, 0.3] as [number, number, number],
  light: { x: -0.4, y: -0.9, color: [1.0, 1.0, 0.9] as RGB }, grade: { warm: [1.03, 1.01, 0.94] as RGB, cool: [0.94, 1.0, 0.99] as RGB, sun: [0.5, 0.5] as [number, number] },
  night: { dark: [0.52, 0.60, 0.55] as RGB, dusk: [0.81, 0.83, 0.82] as RGB, deep: 0.85, calm: 0.75, sky: 1.35, hue: 0.12 }, wind: 0.5,
};

// --- the bridge
const ST = [0, 24, 48, 72, 96, 120, 144], HUL = [[120.3, 123.9], [144.1, 147.6]] as const, KYST = -1.7;
const vaad = (x: number) => smooth(KYST + 0.5, KYST + 2.5, x);
const inHul = (x: number) => HUL.some(([a, b]) => x > a && x < b);
const ground: Profile = []; for (let x = -24; x <= 172; x += 1) ground.push([x, x < KYST ? -0.06 * Math.min(1, KYST - x) + 0.05 * Math.sin(x * 0.9) : 0.035 * Math.sin(x * 0.7) + 0.02 * Math.sin(x * 2.1)]);
const top = on(ground.map(([x, y]): Pt => [x, y]));
const WOOD = { light: hex('#C9AE7C'), mid: hex('#8C7A58'), dark: hex('#4A4A3C'), wet: hex('#1D2A26') };
function plank(l: LayerBuilder, r: Rng, x: number, w: number, y: number, tilt: number, tone: number) {
  const a = y + tilt * 0.5, b = y - tilt * 0.5, back = -0.17, f = 0.13, s = 0.07, j = () => (r() - 0.5) * 0.05, lit = mix3(WOOD.light, WOOD.mid, tone);
  const t: Pt[] = [[x + s + j(), a + back + j(), 1], [x + w + s + j(), b + back + j(), 1], [x + w + j(), b + f, 1], [x + w * 0.5, (a + b) / 2 + f + j() * 0.5], [x + j(), a + f, 1]];
  l.sheet(t, { paint: (_X, Y) => mix3(lit, WOOD.mid, clamp((Y - y + 0.17) / 0.4, 0, 1)), shade: null, step: 0.3, depth: 0.1, line: INK });
  l.sheet([[x, a + f, 1], [x + w, b + f, 1], [x + w - 0.01, b + f + 0.15, 1], [x + 0.01, a + f + 0.15, 1]], { paint: mix3.bind(null, WOOD.mid, WOOD.dark, 0.55 + 0.3 * tone), shade: null, step: 0.4, depth: 0.1, line: 0.6 });
  for (let k = 0; k < 2; k++) { const v = y - 0.1 + 0.15 * r(); l.strip([[x + 0.07, v], [x + w - 0.02, v + 0.01]], () => 0.01, { paint: '#5A4C38', mat: Mat.sheet, line: 0, shade: null, step: 0.5 }); }
}
function post(l: LayerBuilder, r: Rng, x: number, up: number, w: number, lean: number, y = VAND) {
  const at = (t: number): Pt => [x + lean * (t - 1), lerp(-up, y, t)], side = (d: number, t: number): Pt => { const [a, b] = at(t); return [a + d * w * (1 + 0.08 * Math.sin(t * 11 + x)), b]; }, ring: Pt[] = [];
  // Its own image first, then where it goes in, then itself.
  const m: Pt[] = [0, 0.3, 0.6, 1].map((t) => [x + lean * 0.35 * t + 0.05 * Math.sin(t * 8 + x), y + 1.9 * t]); l.strip(m, (t) => w * (1.1 - 0.5 * t), { paint: (_x, v) => mix3(hex('#0B1817'), sort(v), clamp((v - y) / 2, 0, 1)), mat: Mat.sheet, line: 0, shade: null, step: 0.2 });
  l.sheet([[side(-1, 0)[0], side(-1, 0)[1] + 0.05, 1], [at(0)[0] + w * 0.2, -up - 0.08, 1], [side(1, 0)[0], side(1, 0)[1] + 0.02, 1], side(1, 0.5), side(1, 1), side(-1, 1), side(-1, 0.5)], { paint: (X, v) => mix3(mix3(WOOD.light, WOOD.dark, clamp(0.45 + (X - at(0.5)[0]) / w * 0.5, 0, 1)), WOOD.wet, clamp((v + 0.1) / 0.9, 0, 0.85)), shade: SOFT, step: 0.14, depth: 0.24, line: 0.7, fill: 0.3 });
  for (let k = 0; k < 3; k++) { const d = (k - 1) * 0.45 + 0.2 * (r() - 0.5); l.strip([0.08, 0.5, 0.95].map((t) => side(d, t)), (t) => 0.014 * Math.sin(Math.PI * clamp(t, 0.05, 0.95)) + 0.003, { paint: '#39372D', mat: Mat.sheet, line: 0, shade: null, step: 0.25 }); }
  for (let k = 0; k <= 16; k++) { const a = Math.PI * (k / 16); ring.push([x + Math.cos(a) * w * 2.3, y + 0.02 + Math.sin(a) * w * 0.55]); } l.strip(ring, (t) => 0.02 * Math.sin(Math.PI * clamp(t, 0.03, 0.97)) + 0.003, { paint: '#C3CFAE', mat: Mat.sheet, line: 0, shade: null, step: 0.08 });
}
function bro(): LayerBuilder {
  const l = new LayerBuilder(1), r = rng(11); vand(l, r, -32, 176);
  // Behind the bridge: clumps in the water, never where somebody's face will be.
  for (const [x, h, n] of [[7.2, 3.4, 8], [13.5, 4.6, 10], [18, 3.6, 8], [30.5, 3.2, 8], [37, 4.8, 11], [60, 4.4, 10], [64.6, 3.2, 7], [84, 4.6, 10], [88.5, 3.3, 7], [108, 4.5, 10], [113, 3.0, 7], [127.5, 3.3, 7], [133, 4.7, 11], [137, 3.2, 7], [152, 3.0, 7], [158, 4.4, 9]] as const) { const y = -0.12; l.sheet([[x - 1.5, y + 0.12], [x - 0.8, y - 0.14], [x + 0.3, y - 0.2], [x + 1.2, y - 0.08], [x + 1.7, y + 0.13], [x, y + 0.2]], { paint: '#2F4A3C', shade: null, step: 0.15, depth: 0.1, line: 0.5 }); klynge(l, r, x, y, n, h, 2, SIV); }
  // Land, where it starts.
  maaneglans(l, r, ST, 3.1);
  brink(l, r, -32, KYST, 1, top, { sod: ['#93A257', '#3E5236'], peat: ['#4C4B36', '#35402F', '#101E1D'], hair: ['#8A9A4E', '#5C7A48', '#A9A65A', '#3F5B3C'], rod: '#8E8A62' });
  // The bridge: posts behind, what carries it, and plank by plank, no two alike.
  let n = 0; for (let x = -0.9; x < 158; x += 3.1 + 0.5 * r(), n++) { const near = HUL.some(([a, b]) => x > a - 1.1 && x < b + 1.1); post(l, r, x + 0.2, near ? 0.05 : n % 3 === 1 ? 0.0 : 1.15 + 0.5 * r(), 0.13, (r() - 0.5) * 0.34, VAND - 0.28); }
  for (let x = KYST - 0.3; x < 158; x += 5.6) { const b = Math.min(x + 5.8, ...HUL.map(([a]) => (x < a ? a - 0.1 : 1e9))), a = HUL.some(([p, q]) => x > p - 0.3 && x < q) ? HUL.find(([p, q]) => x > p - 0.3 && x < q)![1] + 0.1 : x; if (b - a > 0.4) l.sheet([[a, 0.2, 1], [(a + b) / 2, 0.24], [b, 0.2, 1], [b, 0.44, 1], [(a + b) / 2, 0.48], [a, 0.44, 1]], { paint: (_X, v) => mix3(WOOD.dark, WOOD.wet, clamp((v - 0.2) / 0.3, 0, 1)), shade: SOFT, step: 0.3, depth: 0.24, line: 0.6 }); }
  // The dark of its underside on the water.
  for (let x = KYST + 0.5; x < 158; x += 0.9 + r()) if (!inHul(x) && !inHul(x + 1.2)) { const y = VAND + 0.28 + 0.3 * r(), w = 1 + r(); l.strip([[x, y], [x + w * 0.5, y + 0.02], [x + w, y]], (t) => 0.07 * Math.sin(Math.PI * clamp(t, 0.03, 0.97)), { paint: '#10211F', mat: Mat.brush, drift: 0.05, shade: null, step: 0.3 }); }
  for (let x = KYST + 0.1; x < 158;) { const w = 0.5 + 0.28 * r(); if (!HUL.some(([a, b]) => x + w > a && x < b)) { const gone = r() < 0.07 && !ST.some((s) => Math.abs(s - x) < 6); if (!gone) plank(l, r, x, w, top(x + w / 2), (r() - 0.5) * 0.09, r()); } x += w + 0.05 + (r() < 0.15 ? 0.1 : 0); }
  // Broken ends at the gaps: splinters that hang.
  for (const [a, b] of HUL) { l.sheet([[a - 0.25, 0.16, 1], [a + 0.05, 0.14, 1], [a + 0.42, 0.66, 1], [a + 0.3, 0.64, 1], [a + 0.28, 0.82, 1], [a + 0.12, 0.6, 1]], { paint: '#5E5440', shade: SOFT, step: 0.1, depth: 0.1, line: 0.8 }); l.sheet([[b + 0.25, 0.18, 1], [b - 0.05, 0.14, 1], [b - 0.5, 0.5, 1], [b - 0.3, 0.48, 1], [b - 0.34, 0.62, 1], [b + 0.05, 0.5, 1]], { paint: '#6B5F48', shade: SOFT, step: 0.1, depth: 0.1, line: 0.8 }); }
  return l;
}
function vaekst(): LayerBuilder {
  const l = new LayerBuilder(0.9), r = rng(29), G = ['#8A9A4E', '#5C7A48', '#B3A95A'];
  for (let x = -20; x < KYST; x += 0.7 + 1.2 * r()) tuft(l, r, x, top(x) + 0.08, { n: 7, h: 0.5 + 0.6 * r(), w: 0.04, lean: 0.3, paints: G, shade: null, cast: true });
  moss(l, r, -16, -6.6, top, 0.24, ['#93A04E', '#4C5E3A'], { puff: 0.04 });
  for (let x = 3; x < 158; x += 4 + 5 * r()) if (!HUL.some(([a, b]) => x > a - 1 && x < b + 1)) tuft(l, r, x, top(x) + 0.14, { n: 4, h: 0.25 + 0.25 * r(), w: 0.03, lean: 0.3, paints: G, shade: null });
  return l;
}
const scene = (): Scene => ({
  sky: HIMMEL,
  far: [
    { paper: maane(3.1, -4.6, 1.75), par: 0.03, thick: 0.0, haze: 0.06, soft: 7, free: 0.55 },
    { paper: mose({ par: 0.12, seed: 4, x0: 0, x1: 144, floor: -1.95, tree: '#9DB59A', mist: '#E9E4C2', water: ['#EDE6C4', '#C9D2B0'], dead: 0.8, rush: 1.5, h: 4.6 }), par: 0.12, thick: 0.02, haze: 0.2, soft: 2 },
    dis(-3.4, 0, 144, 0.2, 61, { h: 1.9, gap: 5 }),
    { paper: mose({ par: 0.3, seed: 9, x0: 0, x1: 144, floor: -1.55, tree: '#6B9080', mist: '#CFD9B8', water: ['#D5DCBC', '#A3B79A'], dead: 0.5, rush: 1.3, h: 6.2 }), par: 0.3, thick: 0.03, haze: 0.1, soft: 1.4 },
    dis(-2.5, 0, 144, 0.42, 62, { h: 1.7, gap: 7 }),
    { paper: mose({ par: 0.56, seed: 17, x0: 0, x1: 144, floor: -1.12, tree: '#3C6155', mist: '#9DB49A', water: ['#B4C4A4', '#8FA68C'], dead: 0.36, rush: 0.8, h: 8.5 }), par: 0.56, thick: 0.05, haze: 0.05, soft: 1 },
    dis(-1.2, 0, 144, 0.74, 63, { h: 0.8, gap: 9 }),
  ],
  ground: { paper: bro(), par: 1, thick: 0.08, push: true },
  near: [{ paper: vaekst(), par: 1, thick: 0.06, push: true }, dis(0.75, 0, 144, 0.94, 64, { h: 0.55, w: 5, gap: 11, free: 0.25 })],
  front: [kant(ST, 71)],
  ...MOSELYS,
});

/** Over the gap in one leap, when she walks on: from the very edge where she stood, and as she gathers speed on the way, her height follows the time (the root) and not the place. */
const spring = (s: Show, [a, b]: readonly [number, number]) => { const u = (s.sif.x - a + 0.56) / (b - a + 1.56); if (u > 0 && u < 1) s.sif.y -= 1.1 * Math.sin(Math.PI * u ** 0.7); };
/** The fox from standing (k 0) to walking (k 1) and back, so that no foot is lifted or put down from one picture to the next. About 2.4 radians of stride for each tern. */
export function trin(q: Puppet, k: number, o: Omit<Parameters<typeof moveRaev>[1], 'pose'>) {
  moveRaev(q, { ...o, pose: 'staa' }); if (k <= 0) return; const was = q.def.parts.map((d) => ({ ...q.joint(d.name) })); moveRaev(q, { ...o, pose: 'gaa' });
  q.def.parts.forEach((d, i) => { const j = q.joint(d.name), w = was[i]!; j.r = lerp(w.r, j.r, k); j.x = lerp(w.x, j.x, k); j.y = lerp(w.y, j.y, k); });
}
/** Her mouth, as the picture sees it. */
const MUND = 3.72;
const VREDE: PuppetDef = { colour: true, free: 0.35, parts: [{ name: 'laag', at: [0, 0], draw: (l) => { for (const d of [-1, 1]) { l.sheet([[d * 0.33, -0.13, 1], [d * 0.2, -0.16], [d * 0.05, -0.1, 1], [d * 0.07, 0.0, 1], [d * 0.19, -0.035], [d * 0.31, -0.075, 1]], { paint: '#3A3C56', mat: Mat.ink, shade: null, step: 0.03, depth: 0.1, line: 0 }); ink(l, [[d * 0.33, -0.085], [d * 0.19, -0.035], [d * 0.06, 0.008]], 0.024, { open: true, paint: '#12121C' }); } } }] };
const MAAD = Object.fromEntries([0, 1, 2, 3, 4, 5].map((i) => [`siv${i}`, { def: sivDef(i + 1, [1, 0.9, 1.1, 0.95, 1.05, 1][i]!), order: -4 }]));
const set: SetDef = {
  id: '3a', ground, scene,
  cast: { ...spejlCast(KYST + 3, 176), under: { def: LYGTEMAEND, order: -6 }, under7: { def: LYGTEMAEND, order: -6 }, krus7: { def: KRUS, order: -5 }, taage7: { def: TAAGE, order: 1 }, raev: { def: RAEV, order: 2 }, lyd: { def: ringDef(false), order: 6 }, svar: { def: ringDef(true), order: 6 }, sig: { def: ringDef(true), order: 6 }, egen: { def: ringDef(true, ['#FFC46A', '#F08A2E', '#7C3A16']), order: 6 }, lys: { def: LYGTEMAEND, order: -3 }, lysspejl: { def: LYGTEMAEND, order: -9 }, taageV: { def: TAAGE, order: 1 }, taageH: { def: TAAGE, order: 2 }, vrede: { def: VREDE, order: 2 }, maane: { def: MAANELYS, plane: 'bag' }, ...Object.fromEntries(ST.map((_, i) => [`luft${i + 1}`, { def: LUFT, plane: 'bag' as const }])), krus: { def: KRUS, order: -5 }, krus2: { def: KRUS, order: -5 }, haand: { def: sifDel(['underB', 'haandB']), order: 3 }, ...MAAD },
  weather: [{ kind: 'stoev', rate: 0.1, wind: 0.2, colors: ['#F3F0D8', '#D8E2B8'] }],
  sound: [{ bed: 'mose' }], step: 'trae', music: 'slam', lygte: { r: 7.2, k: 1 },
  stations: [
    { side: 1, x: ST[0]!, y: 0.5, sif: { x: -5.6 }, nat: { x: -3.0 }, dur: 6.9, play: (s) => {
      spejl(s, vaad); maanelys(s.p('maane'), 3.1, -4.6); const q = s.p('raev'), b = s.k(4.7, 6); q.x = 2.0 - 1.0 * b; q.y = top(q.x); q.mem.ground = q.y;
      trin(q, s.puls(4.6, 4.9, 5.7, 6.1), { now: s.now, fase: 1.2 - 2.4 * b, kald: s.puls(0.9, 1.3, 2.2, 2.7), ned: s.k(3.9, 4.6) }); s.lyd(1.1, 'stemme', 0.6); moveLuft(s.p('luft1'), 0, { nat: 0.42 * s.k(3.3, 5) });
      const l = s.p('lyd'), v = s.p('svar'); l.x = 3.3; l.y = -3.4; moveRinge(l, s.t - 1.15, { til: 7.2, vokser: 2.4, n: 4, tid: 2.1, hver: 0.32 }); v.x = 10.6; v.y = -3.1; v.flip = -1; moveRinge(v, s.t - 3.4, { til: 5.1, vokser: 2.4, n: 4, tid: 2.3, hver: 0.36 }); s.lyd(3.5, 'ekko'); s.lyd(4.7, 'pote', 0.8); if (s.t > 4.2) s.pose('bange');
      if (s.t > 5.9) s.pose('staa');
    } },
    { side: 2, x: ST[1]!, y: 0.9, sif: { x: 24.3, flip: -1 }, sifEnd: { x: 24.3, flip: -1 }, nat: { x: 21.4, pose: 'sid' }, natEnd: { x: 29, pose: 'staa' }, dur: 5.6, play: (s) => {
      spejl(s, vaad); const go = stroll(s.k(1.3, 4.8, 'lige')), x = 21.4 + 7.6 * go; s.nat.x = s.t < 0 ? s.nat.x : x; s.nat.flip = 1; if (s.t > 1.0) { s.kat('staa'); s.nat.order = 2; } if (s.t > 2.9) s.sif.flip = 1; s.lyd(1.4, 'pote'); moveLuft(s.p('luft2'), ST[1]!, { nat: 0.12 + 0.3 * s.k(0, 2.5) });
      const k = s.p('krus'); k.x = 22 + 6 * s.k(1.8, 4.9, 'lige'); k.y = 1.5; k.alpha = 1 - s.k(4.8, 5.4); moveKrus(k, s.t < 0 ? -1 : s.t % 2.2, { r: 0.9, tid: 1.4, hver: 0.35, n: 3 });
      for (const [i, t] of [1.9, 2.7, 3.5, 4.3].entries()) { s.burst({ kind: 'boble', at: t, x: 22.2 + 1.9 * i, y: 1.55, n: 1, force: 0.2, up: 1, life: 0.9, size: 0.2, colors: ['#CFE0B0'] }); s.lyd(t, 'pling', 0.25); }
    } },
    { side: 3, x: ST[2]!, y: 0.5, sif: { x: 43.2, pose: 'op' }, nat: { x: 45.5 }, dur: 8.3, play: (s) => {
      spejl(s, vaad); const a = s.p('lyd'), b = s.p('svar'), c = s.p('sig'), on = (s.t > 0.3 && s.t < 1.4) || (s.t > 3.1 && s.t < 4.2); a.x = 44.1; a.y = -MUND; b.x = 55.5; b.y = -3.7; b.flip = -1; c.x = 56; c.y = -3.3; c.flip = -1;
      if (s.t < 2.9) moveRinge(a, s.t - 0.45, { til: 9.5, vokser: 2.3, n: 3, tid: 1.6, hver: 0.32 }); else moveRinge(a, s.t - 3.25, { til: 9.5, vokser: 2.3, n: 3, tid: 1.6, hver: 0.32 });
      moveRinge(b, s.t - 1.8, { til: 9.8, vokser: 2.3, n: 3, tid: 1.8, hver: 0.32 }); moveRinge(c, s.t - 4.9, { til: 10.3, vokser: 3.1, n: 4, tid: 2.2, hver: 0.34 }); s.lyd(0.45, 'stemme', 0.7); s.lyd(1.9, 'ekko'); s.lyd(3.25, 'stemme', 0.7); s.lyd(4.9, 'ekko', 1.2); s.lyd(5, 'knirk', 0.5);
      // Two stand in the water behind the bridge, two before it, and two behind her: all bow to her.
      const bow = s.k(4.4, 6.9); ([[53.1, -0.36, -5, -1.25], [56.4, -0.36, -4, -1.3], [58.9, 1.35, 4, -1.2], [61.4, 1.2, 5, -1.1], [38.9, -0.36, -4, 0.5], [36.3, -0.36, -5, 0.6]] as const).forEach(([x, y, order, lean], i) => { const q = s.p(`siv${i}`); q.x = x; q.y = y; q.order = order; moveSiv(q, s.now, lean * bow); });
      // The mist comes in from both sides, behind her face and around her feet.
      const v = s.p('taageV'), h = s.p('taageH'), k = s.k(0.5, 4); v.x = 36 - 8 * (1 - k); h.x = 58.6 + 7 * (1 - k); v.order = 0.5; v.plane = 'plan'; h.plane = 'foran'; moveTaage(v, s.now, k); moveTaage(h, s.now, 0.75 * k); moveLuft(s.p('luft3'), ST[2]!, { taet: k, nat: 0.45 * s.k(2, 6.8) });
      if (on) s.pose('op'); else if (s.t > 4.6) s.pose('bange'); s.after.push(() => raab(s, on));
    } },
    { side: 4, x: ST[3]!, zoom: 1.5, y: 0.75, sif: { x: 71.2 }, nat: { x: 69.1 }, dur: 7.2, play: (s) => {
      spejl(s, vaad); const a = s.p('egen'), b = s.p('svar'), k = s.k(2.2, 2.9), keep = s.t > 0 ? s.now % 3.6 : 0; a.x = b.x = 79.5; a.y = -3.95; b.y = -3.4; a.flip = b.flip = -1;
      // And when it has turned green, it begins again in her own colour, and goes on.
      if (s.t < 5) moveRinge(a, s.t - 0.5, { til: 5.9, vokser: 1.9, n: 5, tid: 1.9, hver: 0.46 }); else { moveRinge(a, keep, { til: 5.9, vokser: 1.9, n: 4, tid: 2.1, hver: 0.5 }); a.alpha = s.k(5.6, 7) * (1 - clamp((s.sif.x - 71.6) / 2.5, 0, 1)); } moveRinge(b, s.t - 3.8, { til: 5.6, vokser: 2.3, n: 5, tid: 1.9, hver: 0.3 });
      s.lyd(0.5, 'stemme'); s.lyd(3.7, 'stemme', 0.8); s.lyd(1.9, 'pust', 0.6); if (s.t > 1.5 && s.t < 7.2) s.kat('hvaes');
      const wind = s.k(1.5, 2.4) * (1 - 0.6 * s.k(6, 7)); s.after.push(() => { toerk(s, wind); paaMund(s, k); }); moveLuft(s.p('luft4'), ST[3]!, { taet: 1, nat: 0.1 + 0.4 * s.k(0.4, 4), kulde: 0.5 * s.k(0.4, 3) });
    } },
    { side: 5, x: ST[4]!, y: 0.9, sif: { x: 90.4, pose: 'snig' }, nat: { x: 92.9 }, dur: 7.4, play: (s) => {
      // First small lights, each where it likes; then all of them shut at once; and what opens is ten eyes in one face.
      spejl(s, vaad); const q = s.p('lys'), m = s.p('lysspejl'), shut = s.puls(3.6, 3.8, 4.35, 4.85), nr = [3, 7, 0, 5, 8, 2, 9, 6, 1, 4], open = (i: number) => s.k(0.4 + nr[i]! * 0.28, 0.75 + nr[i]! * 0.28, 'slag') * (1 - shut), stor = s.t > 4.1 ? 1 : 0, look = [-0.95, 0.5] as const, tyk = s.k(4.0, 6.6);
      q.x = m.x = 95.6; q.y = 0.1; q.plane = 'bag'; m.size = 1; m.order = -6; moveLygtemaend(q, { now: s.now, open, slit: stor, look, tyk: 0.72 * tyk, stor }); m.y = 0.45; m.sy = -0.4; m.alpha = 0.55; moveLygtemaend(m, { now: s.now, open, slit: 0, look, tyk: 0, stor: 0.25 + 0.75 * stor }); q.shown = m.shown = s.t > 0;
      // Her hand comes down from her mouth, and the wind leaves her scarf, as she walks away from there.
      const fri = s.t < 0 ? smooth(2.2, 0, s.sif.x - 71.2) : 0; if (fri > 0) s.after.push(() => { toerk(s, 0.4 * fri); paaMund(s, fri); });
      moveLuft(s.p('luft5'), ST[4]! + 2, { nat: 0.2 + 0.7 * s.k(0, 2.4), kulde: s.k(0.3, 2.6), taet: 0.12 });
      for (let i = 0; i < 10; i++) s.lyd(0.4 + i * 0.28, 'pling', 0.35); s.lyd(3.6, 'klang', 0.5); s.lyd(4.5, 'ryst', 0.7); const k = s.k(0.5, 3) * (1 - 0.9 * shut); s.lamp(98, -3.6, 6.5, (0.25 + 0.3 * stor) * k, [0.72, 0.9, 0.4]); s.lamp(100.5, 1.6, 4, (0.2 + 0.2 * stor) * k, [0.72, 0.9, 0.4]);
      const naer = s.k(4.2, 7.2); s.cam.zoom = 1 + 0.09 * naer; s.cam.y = -0.3 * naer; if (s.t > 4.6) { s.pose('bange'); s.kat('hvaes'); }
    } },
    { side: 6, x: ST[5]! - 0.5, y: 1.1, zoom: 1.22, sif: { x: 116.4, pose: 'loeft', flip: -1 }, sifEnd: { x: 119.72 }, nat: { x: 92.9 }, dur: 7.4, play: (s) => {
      spejl(s, vaad); s.nat.shown = s.t < 0 && s.nat.x < 104; s.nat.flip = 1; const look = s.t < 1.1 ? -1 : 1, go = stroll(s.k(3.55, 5.3, 'lige')); if (s.t >= 0) { s.sif.x = 116.4 + 3.32 * go; s.sif.flip = look; s.pose(s.t < 3.1 ? 'loeft' : 'staa'); }
      const a = s.p('svar'), b = s.p('lyd'); a.x = 128.8; a.y = -2.0; a.flip = -1; moveRinge(a, s.t - 1.4, { til: 8.6, vokser: 1.9, n: 3, tid: 2, hver: 0.34 }); s.lyd(1.5, 'mjav'); b.x = 117.4; b.y = -MUND - 0.25; moveRinge(b, s.t - 2.9, { til: 8, vokser: 2, n: 3, tid: 1.6, hver: 0.3 }); s.lyd(2.9, 'stemme', 0.8);
      s.after.push(() => fod(s, s.k(5.2, 6.1), s.t > 2.8 && s.t < 3.6)); const k = s.p('krus'), d = s.p('krus2'), w = s.k(5.7, 6.6); k.x = 121.2; k.y = 1.0; k.alpha = w; moveKrus(k, s.now, { r: 1.7, tid: 2.8, evig: true }); d.shown = false; s.lyd(5.8, 'dryp');
      // The picture bends down after her foot: there it lies, just under the surface.
      under(s, 122.3, s.k(5.9, 7.2)); moveLuft(s.p('luft6'), ST[5]!, { taet: 0.5, nat: 0.15 + 0.5 * s.k(0, 5.5), kulde: 0.6 * s.k(0.5, 3) }); const ned = s.k(4.6, 7); s.cam.x = 0.9 * ned; s.cam.y = 0.35 * ned; s.cam.zoom = 1 + 0.16 * ned;
    } },
    { side: 7, x: ST[6]!, zoom: 1.25, y: 0.75, sif: { x: 143.52 }, nat: { x: 140.3, pose: 'sid' }, dur: 6.4, play: (s) => {
      spejl(s, vaad); spring(s, HUL[0]); const ude = s.t < 0 ? Math.max(smooth(0.8, 0, s.sif.x - 119.72), smooth(2.4, 0.1, 143.52 - s.sif.x)) : 1 - s.k(0.5, 1.15), v = s.p('taage7'), away = s.k(1.7, 4.3); s.nat.alpha = s.k(0.9, 1.7); s.nat.shown = s.t > 0.9; if (s.t >= 0) { s.sif.x = 143.52 - 1.0 * s.k(0.9, 2.1); if (s.t > 3.3) s.sif.flip = -1; if (s.t < 2.6) s.pose('staa'); }
      s.after.push(() => { fod(s, ude, false); const w = s.puls(4.4, 4.7, 4.85, 5.25); curl(s.nat, 'hale', 8, (q, i) => s.nat.joint(`hale${i}`).r + (q === 0 ? 0.9 : -0.1) * w); sur(s, s.t > 1.7 ? 1 : 0); }); s.lyd(1.15, 'skridt'); s.lyd(4.72, 'dunk', 0.5);
      v.x = 138.2 - 7.5 * away; v.plane = 'foran'; moveTaage(v, s.now, 1 - 0.85 * away); const k = s.p('krus7'); k.x = 145.2; k.y = 1.0; k.alpha = 1 - s.k(1.4, 3); moveKrus(k, s.now, { r: 1.7, tid: 2.8, evig: true }); under(s, 146.1, 1 - s.k(1.2, 2.2), 'under7'); if (s.t > 3.3) s.pose('snig'); if (s.t > 4.9) s.pose('staa');
      moveLuft(s.p('luft7'), ST[6]!, { taet: 0.3, nat: 0.12 + 0.4 * s.k(0, 3), kulde: 0.4 * s.k(0.5, 3) }); const naer = s.k(2.4, 5.2); s.cam.x = -1.9 * naer; s.cam.zoom = 1 + 0.16 * naer; s.cam.y = 0.15 * naer;
      s.lamp(140.3, -1.4, 3.2, 0.5 * s.k(2.6, 3.8), [1, 0.86, 0.5]);
    } },
  ],
};
/** She calls: mouth open, and her free hand beside it; it goes up as she arrives, and down when she has been answered. */
function raab(s: Show, on: boolean) { const j = (n: string) => s.sif.joint(n); if (on) { j('mundO').a = 1; j('mund').a = 0; j('mundO').sx = j('mundO').sy = 1.25; } const k = s.t < 0 ? smooth(2.6, 0.1, 43.2 - s.sif.x) : 1 - s.k(4.3, 4.9), h = s.p('haand'); h.shown = false; if (k <= 0) return; j('armB').r = lerp(j('armB').r, -1.5, k); j('underB').r = lerp(j('underB').r, -1.75, k); efter(h, s.sif); h.order = 3; h.shown = k > 0.5; }
/** Her hand over her own mouth. */
function paaMund(s: Show, k: number) { const j = (n: string) => s.sif.joint(n), h = s.p('haand'); h.shown = false; if (k <= 0) return; j('armB').r = lerp(j('armB').r, -0.95, k); j('underB').r = lerp(j('underB').r, -2.3, k); j('mund').sy = lerp(1, -0.7, k); j('haandB').r = -0.5 * k; j('hoved').r += 0.08 * k; j('oejne').sy = Math.max(j('oejne').sy, 0.3) * (1 + 0.25 * k); j('bryn').y = -0.1 * k; efter(h, s.sif); h.order = 3; h.shown = k > 0.35; }
/** The scarf in a wind that only it can feel, coming from the right. */
function toerk(s: Show, k: number) { const j = (n: string) => s.sif.joint(n), t = s.now * 8; j('toerk1').r = lerp(j('toerk1').r, 0.1 + 0.12 * Math.sin(t), k); j('toerk2').r = lerp(j('toerk2').r, 0.05 + 0.25 * Math.sin(t - 1.1), k); j('toerk3').r = lerp(j('toerk3').r, 0.32 * Math.sin(t - 2.2), k); }
/** One boot out over the water. */
function fod(s: Show, k: number, call: boolean) { const j = (n: string) => s.sif.joint(n); if (call) { j('mundO').a = 1; j('mund').a = 0; } if (k <= 0) return; j('laarF').r = lerp(j('laarF').r, -1.22, k); j('benF').r = lerp(j('benF').r, 0.78, k); j('laarB').r = lerp(j('laarB').r, 0.05, k); j('krop').r = lerp(j('krop').r, -0.06, k); j('armB').r = lerp(j('armB').r, 0.75, k); const a = j('arm').r, u = j('under').r; j('arm').r = lerp(a, -1.5, k); j('under').r = lerp(u, -0.25, k); j('lygte').r += a + u - j('arm').r - j('under').r; }
/** What waits under the surface: its face turned up, the two great eyes and a few of the small. */
function under(s: Show, x: number, k: number, hvem = 'under') { const q = s.p(hvem); q.colour = false; q.shown = k > 0.01; q.x = x - 2.95; q.y = 3.95; q.sy = 0.44; q.size = 0.95; q.alpha = 0.9; q.order = -6; moveLygtemaend(q, { now: s.now, open: (i) => ([1, 4, 2, 5, 7].includes(i) ? clamp(k * 2 - 1, 0, 1) : 0), slit: 1, look: [-0.5, -0.9], tyk: 0.8 * Math.min(1, k * 1.6) }); }
/** Nat is cross: two lids, drawn down towards the nose. */
function sur(s: Show, k: number) { const p = s.p('vrede'), n = s.nat; p.shown = k > 0 && n.shown; if (!p.shown) return; p.alpha = n.alpha; n.solve(); const o = n.point('hoved', 0.05, -0.1), x = n.point('hoved', 1.05, -0.1); p.x = o.x; p.y = o.y; p.flip = n.flip; p.r = Math.atan2(x.y - o.y, (x.x - o.x) * n.flip) * n.flip; }
export default set;
