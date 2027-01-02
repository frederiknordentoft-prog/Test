// Story 6, the castle: nothing but cold grey stone, and on the shelves every colour that was ever stolen. At the end it all gets out.
import { clamp, lerp, smooth } from '../core/math';
import { blend, hex, toHex, type RGB } from '../core/palette';
import { rng } from '../core/rng';
import { FUGL, moveFugl } from '../cast/fugl';
import { KANIN, moveKanin } from '../cast/kanin';
import { killingDef, moveKilling } from '../cast/killing';
import { HAAND, KONGE, KONGE_LYS, kongeform, LILLE, mellem, moveHaand, moveKonge, moveLille, movePyt, PYT, SKYGGE, type Kongeform } from '../cast/konge';
import { moveNat, natDef } from '../cast/nat';
import { moveRaev, RAEV } from '../cast/raev';
import { moveSael, SAEL } from '../cast/sael';
import { Hatch, LayerBuilder, Mat, mix3, type Shade } from '../paper/builder';
import { outline, type Line, type Pt } from '../paper/geom';
import type { Profile } from '../paper/ground';
import { peaks } from '../paper/reef';
import type { LayerDef, Scene } from '../paper/scene';
import { cut, ink, LIFT, type PartDef, type Puppet, type PuppetDef } from '../stage/puppet';
import type { SetDef, Show } from '../stage/set';

/** Stations 4..12. The wall lies at parallax P; w(H)(x) is where on it stands what is seen at x from station H. */
const H = [0, 24, 48, 72, 96, 120, 144, 168, 192] as const, P = 0.8, w = (h: number) => (x: number) => x - h * (1 - P);
const BACK = -0.75, LOFT = -6.9, END = 214;
const ground: Profile = []; for (let x = -26; x <= END + 6; x += 4) ground.push([x, 0]);
const two = (a: string, b: string, k: number): RGB => mix3(hex(a), hex(b), clamp(k, 0, 1));
const wash2 = (a: string, b: string, k: (x: number, y: number) => number) => (x: number, y: number) => two(a, b, k(x, y));
const LIGHT = '#C6CCD3', MID = '#8C949F', DARK = '#4A515E', JOINT = '#525A67';
const line = (l: LayerBuilder, p: Pt[], k: number, paint: string, step = 0.8) => l.strip(p, () => k, { paint, mat: Mat.sheet, line: 0, shade: null, step });

/** Only what lies between two slanted lines x + lean * y = a and = b, of everything that is drawn. */
function between(l: LayerBuilder, a: number, b: number, lean = 0): LayerBuilder {
  const at = (x: number, y: number) => x + lean * y;
  const half = (p: Line, k: number, s: 1 | -1): Line => { const out: Line = []; p.forEach((q, i) => { const n = p[(i + 1) % p.length]!, u = s * (at(q[0], q[1]) - k), v = s * (at(n[0], n[1]) - k); if (u >= 0) out.push(q); if (u * v < 0) { const t = u / (u - v); out.push([lerp(q[0], n[0], t), lerp(q[1], n[1], t)]); } }); return out; };
  return {
    sheet: (p: readonly Pt[] | Line, s: Parameters<LayerBuilder['sheet']>[1]) => { const c = half(half(s.raw ? (p as Line) : outline(p as Pt[], s.step ?? 0.14), a - 0.012, 1), b + 0.012, -1); if (c.length > 3) l.sheet(c, { ...s, raw: true, shade: null, seed: 0.3, line: 0 }); },
    strip: (p: Pt[] | Line, wide: (t: number) => number, s: Parameters<LayerBuilder['strip']>[2]) => { const c: Line = s.raw ? (p as Line) : p.map(([x, y]): [number, number] => [x, y]), fine: [number, number, number][] = []; c.forEach((q, i) => { const n = c[i + 1]; if (!n) { fine.push([q[0], q[1], 1]); return; } const m = Math.max(1, Math.ceil(Math.hypot(n[0] - q[0], n[1] - q[1]) / 0.06)); for (let k = 0; k < m; k++) fine.push([lerp(q[0], n[0], k / m), lerp(q[1], n[1], k / m), (i + k / m) / (c.length - 1)]); });
      let run: typeof fine = []; const end = () => { if (run.length > 1) { const r = run; l.strip(r.map(([x, y]): [number, number] => [x, y]), (t) => { const u = t * (r.length - 1), i = Math.min(r.length - 2, Math.floor(u)); return wide(lerp(r[i]![2], r[i + 1]![2], u - i)); }, { ...s, raw: true, seed: 0.3 }); } run = []; };
      for (const q of fine) { const v = at(q[0], q[1]); if (v >= a && v <= b) run.push(q); else end(); } end(); },
  } as unknown as LayerBuilder;
}

// --- Glass.
const COLOURS = ['#E8402C', '#2F84E8', '#54B548', '#F7C93A', '#1FA39A', '#F2762E', '#8C50CC', '#2A58C0', '#B7D23C', '#E0577E', '#F2A52C', '#39C0DC'];
type Jar = { x: number; y: number; w: number; h: number; kind: number; c: string };
const SHAPES: readonly (readonly (readonly [number, number, 1?])[])[] = [
  [[1, 0, 1], [1.02, 0.5], [1, 0.74], [0.72, 0.86], [0.7, 0.96, 1]], [[0.62, 0, 1], [1.05, 0.28], [0.98, 0.58], [0.42, 0.78], [0.4, 0.96, 1]], [[0.86, 0, 1], [0.84, 0.5], [0.84, 0.9], [0.84, 0.96, 1]], [[0.7, 0, 1], [1.08, 0.2], [1.02, 0.66], [0.6, 0.86], [0.62, 0.96, 1]]];
const glassOf = (j: Jar, k = 1, high = 1): Pt[] => { const s = SHAPES[j.kind]!, p = s.filter((q) => q[1] <= high).map(([u, v, e]): Pt => (e ? [u * j.w * k, -v * j.h, 1] : [u * j.w * k, -v * j.h])); return [...p.map(([x, y, e]): Pt => (e ? [-x, y, 1] : [-x, y])), ...p.reverse()]; };
/** Empty glass, and the light that always lies on it. */
function empty(l: LayerBuilder, j: Jar) {
  const at = (p: Pt[]) => p.map(([x, y, e]): Pt => (e ? [x + j.x, y + j.y, 1] : [x + j.x, y + j.y]));
  l.sheet(at(glassOf(j)), { paint: (x, y) => { const u = (x - j.x) / j.w, v = (j.y - y) / j.h; return mix3(two('#98A4AF', '#59636F', 0.25 + 0.8 * Math.exp(-((u * 1.5) ** 2)) * (1 - 0.35 * v)), hex('#D5DEE4'), 0.55 * smooth(0.66, 0.95, Math.abs(u))); }, shade: { dx: 0.07, dy: 0.05, soft: 0.14, alpha: 0.4 }, step: j.y < -8 ? 0.42 : 0.26, depth: 0.1, fill: j.y < -8 ? 0.8 : 0.55, line: 0.7 });
}
const shine = (l: LayerBuilder, j: Jar) => { for (const [u, a, b, k] of [[-0.62, 0.16, 0.66, 0.05], [0.66, 0.3, 0.5, 0.03]] as const) l.strip([[u * j.w, -a * j.h], [u * j.w * 1.06, -(a + b) * 0.5 * j.h], [u * j.w * 0.96, -b * j.h]], (t) => k * j.w * 1.4 * Math.sin(Math.PI * clamp(0.08 + t * 0.9, 0, 1)), { paint: '#FFFFFF', mat: Mat.ink, shade: null, step: 0.12 }); };
const filling = (j: Jar) => (l: LayerBuilder) => {
  const top = 0.74, p = [...glassOf(j, 0.88, top - 0.02)], i = p.length / 2; p.splice(i, 0, [-0.66 * j.w, -top * j.h, 1], [0, -(top - 0.02) * j.h], [0.66 * j.w, -top * j.h, 1]);
  l.glow(0, -j.h * 0.42, j.w * 2.3, j.h * 1.15, blend(j.c, '#000000', 0.35));
  l.sheet(p.map(([x, y, e]): Pt => (e ? [x, y - 0.03, 1] : [x, y - 0.03])), { paint: (x, y) => { const d = Math.hypot(x / j.w, (y + 0.36 * j.h) / j.h * 1.6); return d < 0.55 ? mix3(mix3(hex(j.c), [1, 1, 0.9], 0.45), hex(j.c), d / 0.55) : mix3(hex(j.c), [0.06, 0.05, 0.14], 0.42 * smooth(0.55, 1.25, d)); }, shade: null, step: 0.2, depth: 0.1, fill: 0.36, line: 0.2 });
  ink(l, [[-0.64 * j.w, -top * j.h], [0, -(top - 0.03) * j.h], [0.64 * j.w, -top * j.h]], 0.02, { open: true, paint: blend(j.c, '#FFFFFF', 0.5) }); shine(l, j);
};
const lidOf = (j: Jar) => (l: LayerBuilder) => { const s = (SHAPES[j.kind]!.at(-1)![0]) * j.w; cut(l, [[-s * 1.12, 0.03, 1], [-s * 1.16, -0.12, 1], [-s * 0.5, -0.2], [s * 0.5, -0.2], [s * 1.16, -0.12, 1], [s * 1.12, 0.03, 1]], { paint: wash2('#D8D3C8', '#7D7B80', (x, y) => (y + 0.2) * 3 + x), step: 0.16, fill: 0.6, depth: 0.1, shade: LIFT }, 0.02); ink(l, [[-s * 1.1, -0.02], [0, 0.02], [s * 1.1, -0.02]], 0.018, { open: true }); };
/** Boards at these heights; figures only as high as one sees on a wide page, the rest is part of the wall. */
const BOARDS = [-1.15, -3.2, -5.25, -7.3, -9.35, -11.4, -13.45], LIVE = 5;
function jars(seed: number, x0: number, x1: number): Jar[] {
  const r = rng(seed), out: Jar[] = []; let n = Math.floor(seed * 3.7);
  BOARDS.forEach((y, b) => { for (let x = x0 + 0.55; x < x1 - 0.35;) { const kind = Math.floor(r() * 4), wide = 0.34 + 0.24 * r(), high = Math.min(1.58, wide * (kind === 2 ? 3.3 : kind === 1 ? 2.5 : 2.6)) * (0.9 + 0.15 * r()); x += wide; if (x + wide > x1 - 0.2) break; out.push({ x, y, w: wide, h: high, kind, c: COLOURS[(n += 1 + Math.floor(r() * 4)) % COLOURS.length]! }); x += wide + 0.12 + 0.28 * r(); } void b; });
  return out;
}
const J4 = jars(11, -11.5, 2.7), J12 = jars(29, w(H[8])(H[8] - 10.5), w(H[8])(H[8] - 3.5));
/** f: what is in the jar, l: its lid. */
const shelfDef = (list: Jar[], lids: boolean): PuppetDef => ({ free: 0.55, parts: list.filter((j) => j.y >= BOARDS[LIVE - 1]!).flatMap((j, i): PartDef[] => [{ name: `f${i}`, at: [j.x, j.y], draw: filling(j) }, ...(lids ? [{ name: `l${i}`, at: [j.x, j.y - 0.95 * j.h] as [number, number], free: 0.2, draw: lidOf(j) }] : [])]) });
const SIF_JAR: Jar = { x: 0, y: 0, w: 0.86, h: 2.5, kind: 0, c: '#E8402C' };
/** The last glass: empty, with a label tied around it. `a` is the label in front, `b` the same label seen through the glass from behind. */
const sifGlas: PuppetDef = { free: 0.34, parts: [
  { name: 'glas', at: [0, 0], draw: (l) => { empty(l, SIF_JAR); ink(l, glassOf(SIF_JAR), 0.03); } },
  { name: 'b', on: 'glas', at: [0, -1.0], draw: (l) => l.sheet([[-0.5, -0.42, 1], [0.5, -0.42, 1], [0.5, 0.36, 1], [-0.5, 0.36, 1]], { paint: '#8E97A0', shade: null, step: 0.1, depth: 0.1, line: 0.2 }) },
  { name: 'skin', on: 'glas', at: [0, 0], draw: (l) => { shine(l, SIF_JAR); ink(l, [[-0.6, -2.32], [0, -2.26], [0.6, -2.32]], 0.03, { open: true }); ink(l, [[-0.62, -2.18], [0, -2.1], [0.62, -2.18]], 0.022, { open: true, paint: '#DCE5EA' }); } },
  { name: 'a', on: 'glas', at: [0, -1.0], free: 0.75, draw: (l) => {
    cut(l, [[-0.56, -0.46, 1], [0, -0.49], [0.57, -0.44, 1], [0.54, 0.4, 1], [0.1, 0.43], [-0.55, 0.39, 1]], { paint: wash2('#F6EFDC', '#C9BFA6', (x, y) => 0.3 + y * 0.6 + x * 0.2), step: 0.08, fill: 0.2 }, 0.024);
    const W = 0.052, pen = (p: Pt[]) => ink(l, p, W, { open: true, step: 0.04, taper: false });
    pen([[-0.18, -0.2], [-0.29, -0.28], [-0.41, -0.2], [-0.37, -0.06], [-0.24, 0.02], [-0.18, 0.14], [-0.3, 0.24], [-0.43, 0.17]]); pen([[-0.02, -0.26], [0.0, 0.0], [-0.01, 0.23]]); pen([[0.18, 0.24], [0.17, 0.0], [0.18, -0.25]]); pen([[0.17, -0.25], [0.3, -0.255], [0.42, -0.24]]); pen([[0.17, -0.02], [0.27, -0.025], [0.35, -0.015]]);
  } },
] };

// --- Stone.
type Hole = { a: number; b: number; foot: number; top: number };
const HOLES: Hole[] = [{ a: w(H[0])(4.1), b: w(H[0])(8.0), foot: BACK, top: -6.3 }, { a: w(H[4])(86.6), b: w(H[4])(92.4), foot: BACK, top: -6.6 }, { a: w(H[8])(189.0), b: w(H[8])(193.8), foot: -1.9, top: -5.9 }];
/** A pointed arch, from the left foot over the top to the right one. */
const arch = (o: Hole, g = 0): Pt[] => { const m = (o.a + o.b) / 2, r = (o.b - o.a) / 2 + g, foot = o.foot + (o.foot < -1 ? g : 0.2); return [[m - r, foot, 1], [m - r, o.top, 1], [m - r * 0.8, o.top - r * 0.56], [m - r * 0.42, o.top - r * 0.98], [m, o.top - r * 1.25, 1], [m + r * 0.42, o.top - r * 0.98], [m + r * 0.8, o.top - r * 0.56], [m + r, o.top, 1], [m + r, foot, 1]]; };
/** How light the wall is: pools between the pillars, dark up and down and around the throne. */
const tone = (x: number, y: number) => 0.34 + 0.34 * smooth(-5.5, -13, y) + 0.2 * smooth(-2.6, -0.4, y) + 0.1 * Math.sin(x * 0.33 + 0.8) + 0.05 * Math.sin(x * 1.1);
function wall(): LayerBuilder {
  const l = new LayerBuilder(0.5), r = rng(60), paint = (x: number, y: number): RGB => { const k = tone(x, y); return k < 0.5 ? two(LIGHT, MID, k * 2) : two(MID, DARK, k * 2 - 1); }, x0 = -14, x1 = END * P + 14, top = -19;
  // The wall is cut around the holes in it: from hole to hole, and a lintel over each.
  let a = x0; for (const h of [...HOLES, null]) { const b = h ? h.a : x1; l.sheet([[a, 0.4, 1], [a, top, 1], [b, top, 1], [b, 0.4, 1]], { paint, shade: null, step: 1.1, fill: 1.9, depth: 0.1, line: 0, hatch: Hatch.fall }); if (h) { const p = arch(h); l.sheet([[h.a - 0.03, top, 1], [h.a - 0.03, h.top, 1], ...p.slice(2, 7), [h.b + 0.03, h.top, 1], [h.b + 0.03, top, 1]], { paint, shade: null, step: 0.25, fill: 1, depth: 0.1, line: 0, hatch: Hatch.fall }); if (h.foot < -1) l.sheet([[h.a - 0.03, 0.4, 1], [h.a - 0.03, h.foot, 1], [h.b + 0.03, h.foot, 1], [h.b + 0.03, 0.4, 1]], { paint, shade: null, step: 0.3, fill: 1, depth: 0.1, line: 0, hatch: Hatch.fall }); a = h.b; } }
  const inside = (x: number, y: number) => HOLES.some((h) => x > h.a - 0.7 && x < h.b + 0.7 && y > h.top - 4.7 && y < h.foot + 0.3);
  for (let y = BACK - 1.05, i = 0; y > -18; y -= 1.18, i++) { let from = x0; for (const h of [...HOLES, null]) { const open = h && y > h.top - 3.6 && y < h.foot + 0.5, end = h ? (open ? h.a - 0.6 : from) : x1; if (h && !open) continue; if (end - from > 1) { line(l, [[from, y], [(from + end) / 2, y + 0.03], [end, y]], 0.024, JOINT, 1.6); line(l, [[from, y + 0.05], [(from + end) / 2, y + 0.08], [end, y + 0.05]], 0.014, '#DDE2E6', 1.6); } from = h ? h.b + 0.6 : end; }
    for (let x = x0 + (i % 2) * 1.2; x < x1; x += 2.1 + 0.7 * r()) if (!inside(x, y)) { line(l, [[x, y], [x + 0.02, y + 1.12]], 0.022, JOINT, 1); if (r() < 0.16) l.sheet([[x + 0.06, y + 0.08, 1], [x + 1.9, y + 0.08, 1], [x + 1.9, y + 1.1, 1], [x + 0.06, y + 1.1, 1]], { paint: ((d: boolean) => (px: number, py: number) => mix3(paint(px, py), hex(d ? '#E2E6EA' : '#3C434F'), 0.22))(r() < 0.5), shade: null, step: 0.5, depth: 0.1, line: 0.2, hatch: Hatch.fall }); } }
  for (const h of HOLES) { const o = arch(h, 0.55), i = arch(h).reverse(); l.sheet([...o, ...i], { paint: (x, y) => mix3(paint(x, y), hex(x < (h.a + h.b) / 2 ? '#5A6270' : '#E8ECEF'), 0.5), shade: { dx: 0.06, dy: 0.08, soft: 0.25, alpha: 0.4 }, step: 0.2, depth: 0.24, line: 0.7, hatch: Hatch.fall }); }
  // A skirting of bigger stones.
  for (let x = x0; x < x1; x += 2.9) { if (HOLES.some((h) => h.foot > -1 && x + 2.9 > h.a - 0.5 && x < h.b + 0.5)) continue; l.sheet([[x + 0.03, 0.2, 1], [x + 0.03, BACK - 0.48, 1], [x + 2.86, BACK - 0.48, 1], [x + 2.86, 0.2, 1]], { paint: (px, py) => mix3(paint(px, py), hex('#39404C'), 0.45), shade: { dx: 0, dy: -0.06, soft: 0.14, alpha: 0.3 }, step: 0.4, depth: 0.1, line: 0.6, hatch: Hatch.level }); }
  shelves(l, -11.7, 2.8, J4); shelves(l, w(H[8])(H[8] - 10.8), w(H[8])(H[8] - 3.35), J12);
  throne(l, w(H[8])(H[8] + 3.5), BACK + 0.12, 0.62); valley(inArch(l, HOLES[2]!), false); bars(l, HOLES[2]!); for (const i of [0, 1, 2]) banner(l, i, false);
  return l;
}
function shelves(l: LayerBuilder, x0: number, x1: number, list: Jar[]) {
  const wood = wash2('#7B7F89', '#31363F', (_x, y) => 0.45 + 0.3 * Math.sin(y * 7) + 0.2 * smooth(-6, -14, y)), n = Math.round((x1 - x0) / 3.5), step = (x1 - x0) / n;
  l.sheet([[x0, 0.1, 1], [x0, -15.4, 1], [x1, -15.4, 1], [x1, 0.1, 1]], { paint: wash2('#5A616D', '#262B36', (x, y) => 0.3 + 0.3 * Math.abs(Math.sin(((x - x0) / step) * Math.PI)) + 0.4 * smooth(-6, -14, y)), shade: { dx: 0.14, dy: 0.05, soft: 0.5, alpha: 0.5 }, step: 0.5, fill: 0.9, depth: 0.24, line: 0.6, hatch: Hatch.fall });
  for (const j of list) { empty(l, j); if (j.y < BOARDS[LIVE - 1]!) continue; l.strip([[j.x - j.w * 0.55, j.y - 0.14 * j.h], [j.x - j.w * 0.6, j.y - 0.45 * j.h], [j.x - j.w * 0.5, j.y - 0.68 * j.h]], (t) => 0.05 * j.w * Math.sin(Math.PI * clamp(0.1 + 0.85 * t, 0, 1)) + 0.005, { paint: '#F2F6F8', mat: Mat.sheet, line: 0, shade: null, step: 0.2 }); }
  for (const y of BOARDS) l.sheet([[x0 - 0.12, y, 1], [x1 + 0.12, y, 1], [x1 + 0.12, y + 0.2, 1], [x0 - 0.12, y + 0.2, 1]], { paint: wash2('#B4B8BE', '#4A4F59', (_x, v) => (v - y) * 4.4), shade: { dx: 0, dy: 0.18, soft: 0.24, alpha: 0.5 }, step: 0.5, depth: 0.1, line: 0.7, hatch: Hatch.level });
  for (let i = 0; i <= n; i++) { const x = x0 + i * step; l.sheet([[x - 0.13, 0.1, 1], [x - 0.13, -15.6, 1], [x + 0.13, -15.6, 1], [x + 0.13, 0.1, 1]], { paint: wood, shade: { dx: 0.08, dy: 0, soft: 0.16, alpha: 0.4 }, step: 0.5, depth: 0.1, line: 0.7, hatch: Hatch.fall }); }
}
/** The ceiling comes towards us over her head: where the wall ends it lies as deep as the wall, and at the top of the picture as near as she is. */
const SPANS = [[12.2, 80.4], [108.3, 176.4]] as const;
function ceiling(): LayerBuilder {
  const l = new LayerBuilder(0.5), deep = (y: number) => lerp(P, 1, clamp((LOFT - y) / 4.6, 0, 1)), far = LOFT - 4.6, top = -19; l.par = (_x, y) => deep(y);
  // A beam leans far over in the coordinates of this layer, so it is laid as a surface, row behind row.
  const rows = [LOFT, LOFT - 1.1, LOFT - 2.3, LOFT - 3.5, far, -15, top], lay = (xs: readonly (readonly [number, string, string])[]) => l.face(rows.slice(1).flatMap((_, i) => [rows[i]!, rows[i + 1]!].map((y) => xs.map(([x, c, d]) => ({ x: x * deep(y), y, par: deep(y), u: x, v: y, c: two(c, d, smooth(LOFT + 0.8, -12.5, y)) })))));
  for (const [a, b] of SPANS) {
    lay(Array.from({ length: 24 }, (_, i) => [lerp(a, b, i / 23), i % 2 ? '#757D89' : '#6A727E', '#232833'] as const));
    for (let y = LOFT - 1.3, d = 1.3; y > top; d *= 1.35, y -= d) { const k = deep(y); line(l, [[a * k, y], [((a + b) / 2) * k, y], [b * k, y]], 0.03 * (1 + (LOFT - y) * 0.12), '#2B303B', 2); }
    for (let x = a + 1.5; x < b - 1; x += 4.4) lay([[x - 0.5, '#E2E6EA', '#6C7481'], [x - 0.42, '#C3C9D0', '#4F5765'], [x + 0.1, '#A3AAB4', '#3F4654'], [x + 0.38, '#8D95A0', '#353B48'], [x + 0.381, '#3E4551', '#171B24'], [x + 0.72, '#4A515E', '#1B1F28'], [x + 0.95, '#6A727E', '#232833']]);
  }
  l.par = null;
  for (const [a, b] of SPANS.map(([u, v]) => [u * P, v * P] as const)) { l.sheet([[a, LOFT - 0.12, 1], [b, LOFT - 0.12, 1], [b, LOFT + 0.34, 1], [a, LOFT + 0.34, 1]], { paint: wash2('#C3C9D0', '#565E6B', (_x, y) => (y - LOFT + 0.12) * 2.3), shade: { dx: 0, dy: 0.16, soft: 0.3, alpha: 0.45 }, step: 0.5, depth: 0.1, line: 0.8 }); for (let x = a + 0.4; x < b; x += 0.95) l.sheet([[x, LOFT + 0.3, 1], [x + 0.42, LOFT + 0.3, 1], [x + 0.38, LOFT + 0.62, 1], [x + 0.04, LOFT + 0.62, 1]], { paint: '#8E96A1', shade: LIFT, step: 0.2, depth: 0.1, line: 0.5 }); }
  // Where that ceiling begins and ends, a pier runs up the wall.
  for (const x of [12.2, 80.4, 108.3, 176.4].map((q) => q * P)) for (const [a, b, k] of [[0.62, 0.15, 0.5], [0.4, 0, 0.3]] as const) l.sheet([[x - a, 0.1, 1], [x - a, top, 1], [x + a, top, 1], [x + a, 0.1, 1]], { paint: wash2('#CBD0D7', '#39404C', (px, y) => k + (px - x) * 0.55 + b + 0.25 * smooth(-5, -14, y)), shade: { dx: 0.16, dy: 0, soft: 0.35, alpha: 0.45 }, step: 0.5, depth: 0.24, fill: 0.5, line: 0.8, hatch: Hatch.fall });
  return l;
}

// --- What one sees through the holes.
/** Outside: cold and far, except where the gate is, where it is day. */
function outside(): LayerBuilder {
  const l = new LayerBuilder(0.2), r = rng(4), par = 0.1, day = H[4] * par; // the gate is seen from station 8
  l.sheet([[-14, 8, 1], [-14, -18, 1], [36, -18, 1], [36, 8, 1]], { paint: (x, y) => { const k = Math.exp(-(((x - day + 7.5) / 5) ** 2)); return mix3(two('#8A99A8', '#DDE5EA', smooth(-10, -1, y)), two('#8FC6D8', '#FFF0B8', smooth(-9, -2, y)), k); }, shade: null, step: 1, fill: 1.2, depth: 0.1, line: 0 });
  l.sheet([[day - 13.4, 3, 1], [day - 13.4, -13, 1], [day - 2.2, -13, 1], [day - 2.2, 3, 1]], { paint: (_x, y) => mix3(two('#9CCFE6', '#FFF3CC', smooth(-10.5, -4, y)), hex('#FFDE8E'), 0.8 * smooth(-4.5, -1, y)), shade: null, step: 0.6, fill: 0.7, depth: 0.1, line: 0 });
  peaks(l, r, -14, 36, 0.5, [[-4, -3, 5], [3, -4, 6], [7.5, -3, 5], [13, -4.4, 6], [20, -3.4, 6], [28, -4, 6]], { lit: '#E8E6D6', mid: '#A9B4BC', dark: '#7D8B98', air: '#DCE2E0' }, { sun: -1, snow: '#FBFAF0' });
  return l;
}
const NEARLY: Shade = { dx: 0.06, dy: 0.1, soft: 0.2, alpha: 0.4 };
/** Three banners high on the wall by the window: a leaf, a wave and the sun. Grey, until the very end. */
const BANNERE = [[2.75, '#B5382E', '#F2A03A'], [4.85, '#23609C', '#7FD3DC'], [6.95, '#2E7E55', '#F4CF58']] as const;
function banner(l: LayerBuilder, i: number, colour: boolean) {
  const [dx, c0, c1] = BANNERE[i]!, x = w(H[8])(H[8] + dx), grey = (c: string) => { if (colour) return c; const q = hex(c), v = 0.25 + 0.6 * (q[0] * 0.3 + q[1] * 0.59 + q[2] * 0.11); return toHex([v * 0.98, v, v * 1.05]); }, y0 = -9.7 - 0.25 * (i % 2), at = (p: readonly (readonly [number, number, 1?])[]): Pt[] => p.map(([a, b, k]): Pt => (k ? [x + a, y0 + b, 1] : [x + a, y0 + b]));
  line(l, [[x - 0.95, y0 - 0.02], [x + 0.95, y0 - 0.02]], 0.06, '#3A404C');
  l.sheet(at([[-0.78, 0, 1], [0.78, 0, 1], [0.76, 2.0], [0.8, 3.5, 1], [0, 4.25, 1], [-0.8, 3.5, 1], [-0.74, 2.0]]), { paint: (px, py) => mix3(hex(grey(c0)), hex('#1A1A2C'), 0.08 + 0.2 * Math.abs(Math.sin((px - x) * 3.2)) + 0.04 * (py - y0)), shade: NEARLY, step: 0.2, depth: 0.24, fill: 0.3, line: 0.6, hatch: Hatch.fall });
  const s = (p: readonly (readonly [number, number, 1?])[], c = c1) => l.sheet(at(p), { paint: grey(c), shade: LIFT, step: 0.1, depth: 0.1, line: 0.4 });
  s([[-0.79, 0.24, 1], [0.79, 0.24, 1], [0.79, 0.38, 1], [-0.79, 0.38, 1]]); s([[-0.78, 3.28, 1], [0, 4.0, 1], [0.78, 3.28, 1], [0.78, 3.42, 1], [0, 4.14, 1], [-0.78, 3.42, 1]]);
  if (i === 0) { s([[0, 0.85, 1], [0.42, 1.5], [0.34, 2.15], [0, 2.75, 1], [-0.34, 2.15], [-0.42, 1.5]]); line(l, at([[0, 1.1], [0, 3.0]]), 0.03, grey(c0)); }
  if (i === 1) for (const q of [1.15, 1.75, 2.35]) s([[-0.55, q + 0.2, 1], [-0.3, q - 0.1], [-0.05, q + 0.12], [0.2, q - 0.1], [0.55, q + 0.16, 1], [0.25, q + 0.1], [-0.02, q + 0.34], [-0.28, q + 0.1]]);
  if (i === 2) { s([[-0.32, 1.8], [0, 1.48], [0.32, 1.8], [0, 2.12]]); for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4, u = Math.cos(a), v = Math.sin(a); s([[u * 0.42 - v * 0.05, 1.8 + v * 0.42 + u * 0.05, 1], [u * 0.68, 1.8 + v * 0.68, 1], [u * 0.42 + v * 0.05, 1.8 + v * 0.42 - u * 0.05, 1]]); } }
}
const bannere: PuppetDef = { free: 0.3, parts: [0, 1, 2].map((i): PartDef => ({ name: `b${i}`, at: [0, 0], draw: (l) => banner(l, i, true) })) };
/** Another hall behind this one, just as full, and another behind that. */
function beyond(): LayerBuilder {
  const l = new LayerBuilder(0.3), r = rng(9), par = 0.5, c = (x: number) => H[0] * par + x;
  for (const [x0, s, hi, lo] of [[c(2.4), 0.62, '#AEB6BF', '#7C8590']] as const) {
    l.sheet([[x0 - 10, 0.5, 1], [x0 - 10, -11, 1], [x0 + 12, -11, 1], [x0 + 12, 0.5, 1]], { paint: wash2(hi, lo, (x, y) => 0.5 + 0.06 * y + 0.3 * Math.min(1.6, Math.abs(x - x0 - 3.6) / 4)), shade: null, step: 0.8, fill: 1, depth: 0.1, line: 0 });
    for (let i = 0; i < 7; i++) { const y = -1.2 - i * 1.35 * s * 1.25; line(l, [[x0 - 10, y], [x0 + 12, y]], 0.05, '#6A727E', 2); for (let x = x0 - 9.8; x < x0 + 11; x += 0.5 + 0.35 * r()) { const k = 0.17 + 0.1 * r(), hgt = 0.5 + 0.35 * r(); l.sheet([[x - k, y, 1], [x - k, y - hgt * 0.7], [x - k * 0.5, y - hgt, 1], [x + k * 0.5, y - hgt, 1], [x + k, y - hgt * 0.7], [x + k, y, 1]], { paint: blend('#929BA6', '#C6CDD4', r()), shade: null, step: 0.3, depth: 0.1, line: 0.2 }); } }
  }
  return l;
}
/** The land below the mountain, as one sees it from the big window: all the places she has been. */
function valley(l: LayerBuilder, colour: boolean, only?: string) {
  const h = HOLES[2]!, x = (u: number) => lerp(h.a - 0.1, h.b + 0.1, u), y = (v: number) => lerp(h.top - 3.2, h.foot + 0.1, v), C = (c: string) => { if (colour) return c; const q = hex(c), v = 0.18 + 0.72 * (q[0] * 0.3 + q[1] * 0.59 + q[2] * 0.11); return `#${[0.97 * v, v, 1.05 * v].map((k) => Math.round(clamp(k, 0, 1) * 255).toString(16).padStart(2, '0')).join('')}`; };
  const has = (n: string) => !only || only === n, big = (p: readonly (readonly [number, number, 1?])[], a: string, b: string, y0: number, y1: number, line = 0.4) => l.sheet(p.map(([u, v, k]): Pt => (k ? [x(u), y(v), 1] : [x(u), y(v)])), { paint: wash2(C(a), C(b), (_x, q) => (q - y(y0)) / (y(y1) - y(y0))), shade: null, step: 0.12, depth: 0.24, fill: 0.5, line });
  if (has('himmel')) { big([[-0.1, -0.1, 1], [1.1, -0.1, 1], [1.1, 0.62, 1], [-0.1, 0.62, 1]], '#3F86C8', '#FFE08A', 0.1, 0.56, 0); big([[0.62, 0.36], [0.7, 0.315], [0.78, 0.36], [0.7, 0.405]], '#FFF6CF', '#FFE39A', 0.3, 0.4, 0); }
  if (has('hav')) { big([[0.3, 0.55, 1], [0.7, 0.54], [1.1, 0.55, 1], [1.1, 0.8, 1], [0.3, 0.8, 1]], '#2F9FD0', '#1C4FA0', 0.55, 0.76); for (const [u, v, k] of [[0.72, 0.58, 0.1], [0.84, 0.62, 0.12], [0.66, 0.65, 0.09], [0.92, 0.67, 0.1]] as const) l.strip([[x(u - k), y(v)], [x(u), y(v - 0.004)], [x(u + k), y(v)]], (t) => 0.02 * Math.sin(Math.PI * t) + 0.004, { paint: C('#CFF2F4'), mat: Mat.sheet, line: 0, shade: null, step: 0.1 });
    big([[0.9, 0.56, 1], [0.91, 0.44, 1], [0.95, 0.44, 1], [0.965, 0.56, 1]], '#FFFFFF', '#E0563E', 0.42, 0.57); big([[0.895, 0.445, 1], [0.93, 0.405, 1], [0.965, 0.445, 1]], '#D8432F', '#D8432F', 0, 1); }
  if (has('mose')) { big([[0.34, 0.66, 1], [0.52, 0.645], [0.75, 0.7], [1.1, 0.72, 1], [1.1, 0.95, 1], [0.34, 0.95, 1]], '#8CC653', '#2F7F58', 0.64, 0.9); for (const [u, v] of [[0.6, 0.76], [0.8, 0.8], [0.52, 0.84]] as const) big([[u - 0.07, v], [u, v - 0.012], [u + 0.08, v], [u, v + 0.014]], '#5FD0C4', '#2F8F9A', v - 0.02, v + 0.02); }
  if (has('skov')) { big([[-0.1, 0.5, 1], [0.12, 0.52], [0.36, 0.6], [0.56, 0.74], [0.6, 1.1, 1], [-0.1, 1.1, 1]], '#D9532B', '#7E2A3C', 0.5, 0.95); const r = rng(3); for (let i = 0; i < 26; i++) { const u = -0.02 + 0.52 * r(), v = 0.55 + 0.33 * u + 0.3 * r() * (1 - u) + 0.02, k = 0.03 + 0.016 * r(), c = ['#F0803A', '#E2452F', '#F7B23C', '#B9303A'][Math.floor(r() * 4)]!; big([[u, v - k * 1.5, 1], [u + k * 0.9, v], [u, v + k * 0.3], [u - k * 0.9, v]], c, blend(c, '#5A1E36', 0.55), v - k * 1.5, v + k * 0.4); } }
  if (has('hus')) { big([[0.3, 0.97, 1], [0.6, 0.88], [1.1, 0.84, 1], [1.1, 1.1, 1], [0.3, 1.1, 1]], '#B7D65A', '#4E8F46', 0.84, 1.05); big([[0.68, 0.92, 1], [0.68, 0.79, 1], [0.84, 0.79, 1], [0.84, 0.92, 1]], '#FFD75A', '#EFA53A', 0.78, 0.92); big([[0.655, 0.8, 1], [0.76, 0.705, 1], [0.87, 0.8, 1]], '#A5484A', '#7A3044', 0.7, 0.8); big([[0.74, 0.92, 1], [0.74, 0.85, 1], [0.79, 0.85, 1], [0.79, 0.92, 1]], '#5A3046', '#5A3046', 0, 1); }
}
/** The window is round above: what would lie outside it is cut away, edge by edge. */
function inArch(l: LayerBuilder, h: Hole): LayerBuilder {
  const m = (h.a + h.b) / 2, f = outline(arch(h, 0.02), 0.5), flat = between(l, h.a, h.b);
  return { strip: flat.strip, sheet: (p: Pt[], s: Parameters<LayerBuilder['sheet']>[1]) => { let c: Line = outline(p, s.step ?? 0.14);
    for (let i = 0; i < f.length; i++) { const u = f[i]!, v = f[(i + 1) % f.length]!, ex = v[0] - u[0], ey = v[1] - u[1], side = (q: readonly number[]) => ex * (q[1]! - u[1]) - ey * (q[0]! - u[0]), o = Math.sign(side([m, h.top + 1])), out: Line = []; c.forEach((q, k) => { const z = c[(k + 1) % c.length]!, s0 = side(q) * o, s1 = side(z) * o; if (s0 >= 0) out.push(q); if (s0 * s1 < 0) { const t = s0 / (s0 - s1); out.push([lerp(q[0], z[0], t), lerp(q[1], z[1], t)]); } }); c = out; if (c.length < 3) return; }
    l.sheet(c, { ...s, raw: true }); } } as unknown as LayerBuilder;
}
const bars = (l: LayerBuilder, h: Hole) => { const m = (h.a + h.b) / 2, r = (h.b - h.a) / 2, top = h.top - r * 1.25, k = (p: Pt[], q = 0.07) => { line(l, p.map(([x, y]): Pt => [x + 0.03, y + 0.04]), q, '#2B303B', 0.3); line(l, p, q, '#7D8591', 0.3); line(l, p.map(([x, y]): Pt => [x - 0.03, y]), q * 0.25, '#D9DEE3', 0.3); }; for (const d of [-0.34, 0.34]) k([[m + d * r, h.foot], [m + d * r, h.top - 0.3], [m + d * r * 0.9, top + r * 0.42]]); for (const y of [-3.3, -4.7, -6.1]) k([[h.a, y], [h.b, y]], 0.05); };
const dal: PuppetDef = { free: 0.6, parts: [...['himmel', 'hav', 'mose', 'skov', 'hus'].map((n): PartDef => ({ name: n, at: [0, 0], draw: (l) => valley(inArch(l, HOLES[2]!), true, n) })), { name: 'ramme', at: [0, 0], free: 0.2, draw: (l) => bars(l, HOLES[2]!) }] };

// --- The floor: big slabs, laid askew. tile() is one of them, for the floor itself and for the colours that lie on it.
const ROWS = [BACK, -0.46, -0.02, 0.62, 1.6, 3.1, 5.4, 9], TW = 2.3, askew = (y: number) => -0.5 * (y - BACK);
const tile = (c: number, i: number, in_ = 0.02): Pt[] => { const y0 = ROWS[i]! + in_, y1 = ROWS[i + 1]! - in_, x = c * TW + (i % 2) * TW * 0.5; return [[x + in_ + askew(y0), y0, 1], [x + TW - in_ + askew(y0), y0, 1], [x + TW - in_ + askew(y1), y1, 1], [x + in_ + askew(y1), y1, 1]]; };
function floor(): LayerBuilder {
  const l = new LayerBuilder(0.7), r = rng(77), x0 = -26, x1 = END + 6, base = (x: number, y: number) => mix3(two('#A4ABB4', '#4C5360', smooth(BACK, 2.4, y) * 0.9 + 0.08 * Math.sin(x * 0.5)), hex('#2C323D'), 0.5 * smooth(2, 5, y));
  l.sheet([[x0, 15, 1], [x0, BACK, 1], [x1, BACK, 1], [x1, 15, 1]], { paint: base, shade: null, step: 0.8, fill: 0.9, depth: 0.1, line: 0.8, hatch: Hatch.level });
  for (let i = 0; i < ROWS.length - 1; i++) for (let c = Math.floor(x0 / TW) + 1; c < x1 / TW - 1; c++) { const k = r(); if (i > 5 && k > 0.3) continue; if (k < 0.62) l.sheet(tile(c, i), { paint: (x, y) => mix3(base(x, y), hex(k < 0.34 ? '#39404C' : '#D0D6DC'), k < 0.34 ? 0.34 : 0.2), shade: null, step: 0.7, depth: 0.1, line: 0.35, hatch: Hatch.level }); else line(l, [tile(c, i)[1]!, tile(c, i)[2]!].map(([x, y]): Pt => [x, y]), 0.018, '#454C58', 2); }
  for (const y of ROWS.slice(1, -1)) line(l, [[x0, y], [x1, y]], 0.016 + 0.006 * (y + 1), '#454C58', 3);
  for (let i = 0; i < 60; i++) { const x = lerp(-14, END, r()), y = lerp(-0.5, 2.4, r() * r()); line(l, [[x, y], [x + 0.2 * (r() - 0.3), y + 0.2], [x + 0.5 * (r() - 0.3), y + 0.3], [x + 0.6 * r(), y + 0.55]], 0.014, '#3A404B', 0.2); }
  return l;
}
/** Colour that lies on the slabs, each its own piece: p0 .. from the left. */
const WARM = ['#B9683F', '#CFA060', '#A4573F', '#C68A4C', '#9C6E52'], BRIGHT = ['#C4523F', '#D9A548', '#4A86B4', '#5E9A62', '#D07A45', '#7B64A8', '#3E938E', '#DDBE66'];
const tilesDef = (at: number, from: number, n: number, paints: string[], k: number): PuppetDef => ({ free: 0.25, parts: Array.from({ length: n }, (_, c): PartDef => ({ name: `p${c}`, at: [0, 0], draw: (l) => { const r = rng(c * 7 + at); for (let i = 0; i < 6; i++) { const q = paints[Math.floor(r() * paints.length)]!; l.sheet(tile(from + c, i, 0.05), { paint: toHex(mix3(hex(q), hex('#2C2A3A'), 0.16 + k * smooth(BACK, 3.5, (ROWS[i]! + ROWS[i + 1]!) / 2))), shade: null, step: 0.5, depth: 0.1, line: 0.5, hatch: Hatch.level }); } } })) });
const F6 = Math.floor((H[2] - 10) / TW), F12 = Math.floor((H[8] - 11.5) / TW);

// --- The throne, seen from the front, 0,0 between its feet. Nobody has ever been able to sit on it.
const BACKREST: Pt[] = [[-1.5, -0.3, 1], [-1.62, -4.4, 1], [-1.95, -6.1, 1], [-1.05, -5.0, 1], [-0.72, -6.5, 1], [-0.3, -5.25, 1], [0, -7.3, 1], [0.3, -5.25, 1], [0.72, -6.5, 1], [1.05, -5.0, 1], [1.95, -6.1, 1], [1.62, -4.4, 1], [1.5, -0.3, 1]];
function throne(l: LayerBuilder, x: number, y: number, s: number, behind = false) {
  const t = (p: readonly Pt[]) => p.map(([a, b, k]): Pt => (k ? [x + a * s, y + b * s, 1] : [x + a * s, y + b * s])), stone = (a: number) => wash2('#C9CFD6', '#3C4350', (px, py) => a + ((px - x) / s) * 0.16 + 0.05 * ((py - y) / s + 4)), sh: Shade = { dx: 0.14, dy: 0.08, soft: 0.35, alpha: 0.5 };
  const put = (p: readonly Pt[], a: number, o: { line?: number } = {}) => { const q = t(p); l.sheet(q, { paint: stone(a), shade: sh, step: 0.16, depth: 0.24, fill: 0.5, line: 0.9, hatch: Hatch.fall, ...o }); ink(l, q, 0.035, { step: 0.2 }); };
  put([[-2.7, 0, 1], [-2.7, -0.3, 1], [2.7, -0.3, 1], [2.7, 0, 1]], 0.3); put([[-2.25, -0.28, 1], [-2.25, -0.56, 1], [2.25, -0.56, 1], [2.25, -0.28, 1]], 0.24); put(BACKREST, 0.38);
  const carve = (p: Pt[], k = 0.035) => { ink(l, t(p).map(([a, b]): Pt => [a + 0.03, b + 0.04]), k * 0.6, { open: true, paint: '#DDE2E7' }); ink(l, t(p), k, { open: true, paint: '#2A303B' }); };
  carve([[-1.2, -0.7], [-1.28, -4.3], [0, -4.75], [1.28, -4.3], [1.2, -0.7]]);
  if (behind) { for (const y0 of [-1.5, -2.6, -3.7]) carve([[-1.26, y0], [0, y0 - 0.05], [1.26, y0]], 0.03); carve([[-0.5, -4.3], [-0.2, -3.3], [-0.42, -2.5], [0.0, -1.7], [-0.14, -0.8]], 0.03); return; }
  carve([[-0.55, -3.1], [0, -4.1], [0.55, -3.1], [0, -2.5], [-0.55, -3.1]], 0.04); carve([[-0.28, -3.15], [0, -3.3], [0.28, -3.15], [0, -3.0], [-0.28, -3.15]], 0.04);
  put([[-1.3, -0.5, 1], [-1.3, -1.72, 1], [1.3, -1.72, 1], [1.3, -0.5, 1]], 0.5); put([[-1.45, -1.62, 1], [-1.3, -1.95, 1], [1.3, -1.95, 1], [1.45, -1.62, 1]], 0.16);
  for (const d of [-1, 1]) { put([[d * 1.25, -0.5, 1], [d * 1.3, -2.5, 1], [d * 1.18, -2.85], [d * 1.5, -3.1], [d * 1.92, -2.9], [d * 1.86, -2.5, 1], [d * 1.9, -0.5, 1]], d < 0 ? 0.22 : 0.5); carve([[d * 1.4, -2.78], [d * 1.58, -2.92], [d * 1.74, -2.74], [d * 1.6, -2.62], [d * 1.52, -2.74]], 0.028); }
}
/** The gold line that lies around it when something burns behind it. */
const kant: PuppetDef = { free: 1, colour: true, parts: [{ name: 'gloed', at: [0, 0], draw: (l) => { l.glow(0, -2.6, 4.6, 5.4, '#7A4A12'); l.glow(0, -0.6, 4.2, 1.5, '#8A5414'); } }, { name: 'kant', at: [0, 0], draw: (l) => { ink(l, BACKREST, 0.1, { open: true, paint: '#B8681C', taper: false }); ink(l, BACKREST, 0.045, { open: true, paint: '#FFD77A', taper: false }); ink(l, [[-2.7, -0.32], [-1.5, -0.32]], 0.03, { open: true, paint: '#FFC75E' }); ink(l, [[1.5, -0.32], [2.7, -0.32]], 0.03, { open: true, paint: '#FFC75E' }); } }] };

const T5 = H[1] + 3.2, T10 = H[6] + 4.4, T11 = H[7] - 6.2;
function things(): LayerBuilder {
  const l = new LayerBuilder(0.8);
  // Pillars between one room and the next, thicker than she could reach around.
  for (const x of [-12.6, 12.3, 36.2, 60.3, 84.2, 108.2, 132.2, 156.4, 180.3, 204.5]) {
    const col = (k: number) => (px: number, y: number): RGB => { const u = (px - x) / 1.05, lit = 0.5 + 0.55 * u + 0.12 * Math.sin(u * 17) + k + 0.2 * smooth(-5, -13, y); return lit < 0.5 ? two('#D6DBE0', MID, lit * 2) : two(MID, '#2B313D', lit * 2 - 1); };
    l.sheet([[x - 0.95, 0.15, 1], [x - 0.9, -9], [x - 0.95, -18, 1], [x + 0.95, -18, 1], [x + 0.9, -9], [x + 0.95, 0.15, 1]], { paint: col(0), shade: { dx: 0.25, dy: 0, soft: 0.5, alpha: 0.5 }, step: 0.5, depth: 0.1, fill: 0.55, line: 0.9, hatch: Hatch.fall });
    for (const [a, b, h0, h1] of [[1.5, 1.5, 0.25, -0.35], [1.22, 1.3, -0.33, -0.75], [1.06, 1.1, -0.73, -1.0]] as const) l.sheet([[x - a, h0, 1], [x - b, h1, 1], [x + b, h1, 1], [x + a, h0, 1]], { paint: col(-0.05), shade: { dx: 0.06, dy: 0.1, soft: 0.2, alpha: 0.4 }, step: 0.25, depth: 0.24, fill: 0.4, line: 0.9, hatch: Hatch.fall });
    for (const y of [-4.4, -8.6, -12.8]) line(l, [[x - 0.93, y], [x, y + 0.14], [x + 0.93, y]], 0.03, '#2B313D', 0.3);
  }
  // The stand for the last glass.
  const S = H[0] + 5.7; for (const [a, b, h0, h1] of [[1.15, 1.15, 0.12, -0.22], [0.62, 0.55, -0.2, -1.5], [0.95, 1.05, -1.48, -1.78]] as const) { const p: Pt[] = [[S - a, h0, 1], [S - b, h1, 1], [S + b, h1, 1], [S + a, h0, 1]]; l.sheet(p, { paint: wash2('#D6DBE0', '#4A515E', (x) => 0.4 + (x - S) * 0.5), shade: NEARLY, step: 0.14, depth: 0.24, fill: 0.3, line: 0.9 }); ink(l, p, 0.028, { step: 0.2 }); }
  throne(l, T5, -0.05, 0.94); throne(l, T10, -0.02, 1, true); throne(l, T11, 0.25, 1.35, true);
  // His light: a stump of candle in a saucer.
  const C = H[7] + 1.1; cut(l, [[C - 0.42, -0.06], [C - 0.34, 0.03], [C + 0.34, 0.03], [C + 0.42, -0.06], [C, -0.02]], { paint: '#8D93A0', step: 0.06 }, 0.025); cut(l, [[C - 0.14, -0.02, 1], [C - 0.13, -0.5, 1], [C - 0.02, -0.56], [C + 0.13, -0.48, 1], [C + 0.17, -0.02, 1]], { paint: wash2('#FBF3DC', '#C6B694', (x) => 0.4 + (x - C) * 2), step: 0.05 }, 0.025); ink(l, [[C - 0.13, -0.42], [C - 0.16, -0.25], [C - 0.14, -0.16]], 0.03, { open: true, paint: '#FBF3DC' });
  return l;
}
const flamme: PuppetDef = { free: 1, colour: true, parts: [{ name: 'skaer', at: [0, 0], draw: (l) => l.glow(0, -0.2, 2.6, 2.4, '#8A5A1E') }, { name: 'ild', at: [0, 0], draw: (l) => { l.sheet([[0, 0.06], [0.11, -0.1], [0.06, -0.26], [0, -0.46, 1], [-0.07, -0.24], [-0.1, -0.08]], { paint: (_x, y) => two('#FFF3C4', '#FF9A2E', -y * 1.9), mat: Mat.ink, shade: null, step: 0.04, depth: 0.1, line: 0 }); ink(l, [[0, 0.05], [0.01, -0.04]], 0.018, { open: true }); } }] };
/** A big stone jar on the floor behind the throne. One can sit behind it. */
const krukke: PuppetDef = { free: 0.12, shadow: 0.95, parts: [{ name: 'k', at: [0, 0], draw: (l) => {
  const stone = wash2('#AEB5BE', '#2C323E', (x, y) => 0.5 + x * 0.42 + 0.06 * Math.sin(y * 9 + x * 3) + 0.05 * (y + 1)), p: Pt[] = [[-0.62, 0.06, 1], [-0.95, -0.5], [-1.06, -1.1], [-0.86, -1.72], [-0.58, -1.98], [-0.6, -2.12], [-0.76, -2.26, 1], [-0.2, -2.3], [0.16, -2.12, 1], [0.36, -2.3, 1], [0.74, -2.26, 1], [0.58, -2.1], [0.56, -1.96], [0.88, -1.68], [1.06, -1.1], [0.94, -0.48], [0.62, 0.06, 1]];
  cut(l, p, { paint: stone, step: 0.1, fill: 0.26, hatch: Hatch.fall }, 0.035);
  for (const [y, w] of [[-1.72, 0.84], [-1.58, 0.92]] as const) ink(l, [[-w, y], [0, y + 0.13], [w, y]], 0.02, { open: true, paint: '#3A404D' });
  ink(l, [[0.16, -2.12], [0.08, -1.8], [0.24, -1.5], [0.14, -1.1], [0.3, -0.8]], 0.02, { open: true });
  ink(l, [[-0.66, -1.5], [-0.78, -1.0], [-0.66, -0.55]], 0.045, { open: true, paint: '#E9EDF0' });
} }] };
/** What the colours throw on the walls while they fly, and what stays of it. */
const skaer: PuppetDef = { free: 1, parts: ([[-7, -5, 4.5, 6, '#6A3A22'], [0.2, -5, 5, 6, '#6A5020'], [4.8, -6.5, 4.6, 5.5, '#2A4A66'], [3.2, 0.6, 8, 1.8, '#5A4420']] as const).map(([x, y, a, b, c], i): PartDef => ({ name: `s${i}`, at: [x, y], draw: (l) => l.glow(0, 0, a, b, c) })) };
/** The little door behind everything. */
const DOOR = 0.95;
const doer: PuppetDef = { free: 0.2, parts: [
  { name: 'karm', at: [0, 0], draw: (l) => { const f = (g: number): Pt[] => [[-DOOR - g, 0.1, 1], [-DOOR - g, -3.0, 1], [-DOOR * 0.6 - g * 0.8, -3.75 - g * 0.5], [0, -4.1 - g, 1], [DOOR * 0.6 + g * 0.8, -3.75 - g * 0.5], [DOOR + g, -3.0, 1], [DOOR + g, 0.1, 1]]; cut(l, f(0.34), { paint: wash2('#C3C9D0', '#565E6B', (x, y) => 0.5 + x * 0.3 - y * 0.05), step: 0.15, fill: 0.4, shade: NEARLY }, 0.035); l.sheet(f(0.02), { paint: '#0B0B18', shade: null, step: 0.2, depth: 0.1, line: 0 }); } },
  { name: 'lys', at: [0, 0], free: 1, draw: (l) => { const e: Pt[] = [[-DOOR, 0, 1], [-DOOR, -3.0, 1], [-DOOR * 0.6, -3.75], [0, -4.1, 1], [DOOR * 0.6, -3.75], [DOOR, -3.0, 1], [DOOR, 0, 1]]; l.glow(0, -2, 2.6, 3.4, '#4A2490'); ink(l, e, 0.13, { open: true, paint: '#7A3AD8', taper: false, step: 0.2 }); ink(l, e, 0.07, { open: true, paint: '#E3BDFF', taper: false, step: 0.2 }); l.glow(0, 0.05, 2.9, 1.1, '#6A2FC0'); l.glow(0, 0.0, 1.5, 0.5, '#9A4CF0'); l.sheet([[-DOOR, -0.16, 1], [DOOR, -0.16, 1], [DOOR, 0.05, 1], [-DOOR, 0.05, 1]], { paint: '#D9A6FF', mat: Mat.ink, shade: null, step: 0.2, depth: 0.1, line: 0 }); } },
  { name: 'blad', at: [0, 0], draw: (l) => { cut(l, [[-DOOR, -0.1, 1], [-DOOR, -3.0, 1], [-DOOR * 0.6, -3.75], [0, -4.1, 1], [DOOR * 0.6, -3.75], [DOOR, -3.0, 1], [DOOR, -0.1, 1]], { paint: wash2('#6C7480', '#2E3440', (x, y) => 0.4 + 0.2 * Math.sin(x * 11) - y * 0.05), step: 0.14, fill: 0.4, hatch: Hatch.fall }, 0.035); for (const x of [-0.47, 0.02, 0.5]) ink(l, [[x, -0.12], [x + 0.02, -2], [x, -3.5]], 0.018, { open: true }); for (const y of [-0.75, -2.8]) ink(l, [[-DOOR, y], [0, y + 0.02], [0.6, y]], 0.06, { open: true, paint: '#22262F' }); ink(l, [[0.66, -1.7], [0.58, -1.58], [0.66, -1.46], [0.75, -1.58], [0.66, -1.7]], 0.03, { open: true, taper: false, paint: '#D2D8DE' }); } },
  { name: 'spild', at: [0, 0], free: 1, draw: (l) => { l.glow(-0.3, 0.5, 3.6, 1.35, '#8A48F0'); l.glow(0, 0.1, 1.7, 0.5, '#C48AFF'); } },
  { name: 'hul', at: [0.66, -1.95], free: 1, draw: (l) => { l.glow(0, 0, 0.5, 0.5, '#8A4CE0'); ink(l, [[0, -0.06], [0.005, 0.0], [0, 0.09]], 0.035, { open: true, paint: '#E3BDFF' }); } },
] };
const gate: PuppetDef = { free: 0.12, parts: (() => { const h = HOLES[1]!, m = (h.a + h.b) / 2, r = (h.b - h.a) / 2, top = (u: number) => h.top - 1.25 * r * Math.sin(u * 1.5) / Math.sin(1.5); return ([-1, 1] as const).map((d): PartDef => ({ name: d < 0 ? 'v' : 'h', at: [m + d * r, 0], draw: (l) => { const X = (u: number) => -d * u * r; cut(l, [[0, BACK + 0.15, 1], [0, h.top, 1], [X(0.35), top(0.35)], [X(0.7), top(0.72)], [X(1), top(1), 1], [X(1), BACK + 0.15, 1]], { paint: wash2('#7C848F', '#2A303C', (x, y) => 0.45 + 0.2 * Math.sin(Math.abs(x) * 8) + 0.03 * (y + 4)), step: 0.2, fill: 0.5, hatch: Hatch.fall }, 0.04); for (const u of [0.2, 0.4, 0.6, 0.8]) ink(l, [[X(u), BACK], [X(u), -4], [X(u), top(u) + 0.15]], 0.02, { open: true, paint: '#171C26' }); for (const y of [-1.7, -4, -6.3]) { ink(l, [[0, y], [X(0.5), y + 0.02], [X(0.92), y]], 0.12, { open: true, paint: '#1D222C' }); for (const u of [0.15, 0.4, 0.65]) ink(l, [[X(u) - 0.05, y], [X(u) + 0.05, y]], 0.05, { open: true, paint: '#AEB6BF' }); } } })); })() };
/** Day, flooding in over the floor. */
const dag: PuppetDef = { free: 1, parts: [{ name: 'a', at: [0, 0], draw: (l) => { l.glow(0, -4.2, 5.2, 6.4, '#B58A3C'); l.glow(0, -3.6, 3.0, 4.4, '#8A6E3A'); l.glow(3.4, 0.9, 8.5, 1.9, '#A87A34'); l.glow(1.2, 0.5, 4.5, 1.1, '#8A6A30'); } }] };

// --- The Grey that comes over the floor: a tide of ash in torn paper, crest behind crest, and a dust between them that takes the colour out of whatever it lies on.
const pap = (l: LayerBuilder, p: Pt[], s: Parameters<typeof cut>[2]) => { l.sheet(p, { depth: 0.55, shade: LIFT, line: 0.4, ...s, mat: Mat.ink }); ink(l, p, 0.03, { step: 0.42 }); };
/** Where each crest stands behind the edge of it, and how big it is: far ones first. */
const KAMME = [[14.6, -0.4, 0.5], [11.2, -0.42, 0.62], [7.9, -0.38, 0.72], [4.6, -0.34, 0.8], [1.7, -0.3, 0.86], [12.6, 0.32, 0.74], [8.7, 0.3, 0.86], [4.3, 0.28, 1.0], [0, 0.34, 1.22], [13.2, 1.3, 0.72], [9.4, 1.35, 0.66], [5.4, 1.3, 0.8], [1.5, 1.42, 0.66]] as const;
const boelge: PuppetDef = { free: 0.3, colour: true, parts: [
  { name: 'flade', at: [0, 0], draw: (l) => l.sheet([[-0.9, 0.4], [0.1, BACK - 0.5], [3, BACK - 0.5, 1], [34, BACK - 0.5, 1], [35.5, 0.5], [34.6, 1.6], [35.4, 4], [34, 9, 1], [-2.0, 9, 1], [-2.4, 4.6], [-1.3, 2.6], [-1.7, 1.2]], { paint: (x, y) => two('#B4B8BE', '#6E737D', smooth(-0.8, 3, y) + 0.1 * Math.sin(x * 1.3 + y * 2)), mat: Mat.mist, shade: null, step: 0.8, depth: 1.6, fill: 1.6, line: 0 }) },
  ...KAMME.map(([x, y, s], i): PartDef => ({ name: `kam${i}`, at: [x, y], draw: (l) => {
    // No two break in the same way: the claws lean a little more on one than on the next.
    const r = rng(i * 13 + 5), v = 0.12 * (r() - 0.5), at = (p: readonly (readonly [number, number, 1?])[]): Pt[] => p.map(([a, b, k]): Pt => { const q: [number, number] = [(a + v * b * (b < -0.5 ? 1.5 : 0)) * s, b * s]; return k ? [...q, 1] : q; });
    pap(l, at([[5.4, 0.36, 1], [3.4, 0.36], [1.2, 0.36], [-0.7, 0.3], [-0.55, -0.15], [0.05, -0.6], [0.2, -1.1], [-0.08, -1.42], [-0.3, -1.3], [-0.72, -0.72, 1], [-0.62, -1.28], [-1.02, -1.02, 1], [-0.85, -1.56], [-1.38, -1.5, 1], [-0.95, -1.9], [-1.45, -2.06, 1], [-0.7, -2.2], [-0.95, -2.5, 1], [-0.2, -2.3], [0.6, -2.0], [1.4, -1.3], [2.3, -0.9], [2.55, -1.12, 1], [3.1, -0.62], [4.0, -0.34], [4.2, -0.5, 1], [4.9, 0.02], [5.5, 0.2, 1]]), { paint: wash2('#E6E8EA', '#5F636D', (px, py) => 1.0 + (py / s) * 0.44 + 0.05 * (px / s)), step: s < 0.9 ? 0.5 : 0.36, fill: s < 0.9 ? 1.3 : 1, depth: 0.1 });
    for (const p of [[[-0.1, 0.12], [0.55, -0.45], [0.62, -1.25], [0.2, -1.75], [-0.4, -1.85]], [[0.6, 0.18], [1.15, -0.35], [1.1, -1.05], [0.65, -1.6]], [[1.7, 0.2], [2.1, -0.2], [2.0, -0.7]], [[3.0, 0.24], [3.4, 0.0], [3.5, -0.3]]] as const) ink(l, at(p), 0.022, { open: true, paint: '#5A5E68' });
  } })),
] };

// --- Nat, and how the grey takes it: stone underneath, and over it its own fur in slices that go out from behind.
const NATP = natDef(), SKIVER = { bug: [-1, -0.5, -0.2, 0.1, 0.4, 1], hoved: [-0.8, -0.18, 0.12, 0.8] } as const;
const pels: PuppetDef = { colour: true, free: 0.35, parts: NATP.parts.flatMap((p): PartDef[] => {
  if (p.name === 'oejne') return [{ name: 'oejne', on: 'hoved', at: p.at }, ...([-1, 1] as const).map((d): PartDef => ({ name: d < 0 ? 'oejeB' : 'oejeF', on: 'oejne', at: [0, 0], free: 0.97, draw: (l) => p.draw!(between(l, d < 0 ? -1 : 0, d < 0 ? 0 : 1)) }))];
  const s = SKIVER[p.name as keyof typeof SKIVER]; if (!s) return [p];
  return [{ name: p.name, on: p.on, at: p.at }, ...s.slice(1).map((b, i): PartDef => ({ name: `${p.name}_${i}`, on: p.name, at: [0, 0], draw: (l) => p.draw!(between(l, s[i]!, b, 0.35)) }))];
}) };
/** The stone one, its legs with a line around them. */
const STONE = natDef(true), sten: PuppetDef = { ...STONE, parts: STONE.parts.map((p) => (/^ben/.test(p.name) ? { ...p, draw: (l: LayerBuilder) => { ink(l, [[0, -0.05], [0.015, 0.4], [0, 0.78]], 0.108, { open: true, taper: false }); ink(l, [[-0.05, 0.745], [0.06, 0.75], [0.16, 0.755]], 0.085, { open: true }); p.draw!(l); } } : p)) };
/** k 0: all fur, 1: all stone but for one eye. It does what Nat itself would be doing, as far as stiv lets it. */
function greyNat(s: Show, o: { x: number; y?: number; flip: 1 | -1; sx?: number; k: number; stiv: number; eyes?: number; r?: number }) {
  const st = s.p('sten'), pe = s.p('pels'), names = NATP.parts.map((p) => p.name);
  for (const q of [st, pe]) { q.shown = true; q.x = o.x; q.y = o.y ?? 0; q.flip = o.flip; q.sx = o.sx ?? 1; q.r = o.r ?? 0; q.plane = 'plan'; q.order = q === st ? -1.2 : -1; }
  s.nat.shown = false; st.shadow = 0.72 * clamp(1 + 2 * (o.y ?? 0), 0, 1); pe.shadow = 0;
  moveNat(st, { pose: 'staa', now: 7, dt: 0, speed: 0, snap: true });
  names.forEach((n) => { const a = s.nat.joint(n), b = st.joint(n), c = pe.joint(n); for (const f of ['r', 'x', 'y', 'sx', 'sy'] as const) c[f] = b[f] = lerp(a[f], b[f], o.stiv); });
  pe.joint('oejne').sy = o.eyes ?? pe.joint('oejne').sy; st.joint('oejne').sy = Math.max(0.15, o.eyes ?? 1);
  const off = (a: number, b: number) => 1 - smooth(a, b, o.k);
  for (let i = 1; i <= 8; i++) { const a = off(0.28 - i * 0.033, 0.36 - i * 0.033); pe.joint(`hale${i}`).a = a; pe.joint(`hale${i}_`).a = a; }
  for (let i = 0; i < 5; i++) pe.joint(`bug_${i}`).a = off(0.3 + i * 0.075, 0.38 + i * 0.075); for (let i = 0; i < 3; i++) pe.joint(`hoved_${i}`).a = off(0.68 + i * 0.07, 0.76 + i * 0.07);
  pe.joint('ben1').a = pe.joint('ben2').a = off(0.34, 0.46); pe.joint('ben3').a = pe.joint('ben4').a = off(0.58, 0.68); pe.joint('oejeB').a = off(0.93, 0.99); pe.joint('oejeF').a = 1;
}
// --- Everybody she ever brought home. hjem: where they stand on pages 8, 9, 10 and 12, counted from the station; y > 0 is nearer. oeje: which piece of them has the eye, where on it, how big, its colour in the dark, and how far apart when one sees both.
/** Where Nat of stone stands on page 9: in front of her, so that she can take it up as she goes. */
const NAT9 = 3.1;
type Dyr = { n: string; slags: 'raev' | 'kanin' | 'killing' | 'sael' | 'fugl'; ind: [number, number]; hjem: Record<8 | 9 | 10 | 12, [number, number]>; oeje: [string, number, number, number, string, number] };
/** On page 8 they spread out on the floor between the gate and her, big ones behind and small ones in front; later they only move closer together. */
const FLOK: Dyr[] = [
  { n: 'raev', slags: 'raev', ind: [1.4, 3.1], hjem: { 8: [-3.9, -0.45], 9: [-7.06, -0.45], 10: [-9.42, -0.45], 12: [-7.95, -0.45] }, oeje: ['oeje', 0, 0, 1.35, '#FFC766', 0] },
  { n: 'kanin0', slags: 'kanin', ind: [2.9, 4.5], hjem: { 8: [-7.2, -0.5], 9: [-10.16, -0.5], 10: [-12.06, -0.5], 12: [-10.72, -0.5] }, oeje: ['oeje', 0.135, -0.1, 0.95, '#FFB7A6', 0] },
  { n: 'kanin1', slags: 'kanin', ind: [2.4, 4.1], hjem: { 8: [-1.3, -0.45], 9: [-4.62, -0.45], 10: [-7.34, -0.45], 12: [-5.76, -0.45] }, oeje: ['oeje', 0.135, -0.1, 0.95, '#FFB7A6', 0] },
  { n: 'kanin2', slags: 'kanin', ind: [2.1, 4.0], hjem: { 8: [0.3, -0.4], 9: [-3.11, -0.4], 10: [-6.06, -0.4], 12: [-4.42, -0.4] }, oeje: ['oeje', 0.135, -0.1, 0.95, '#FFB7A6', 0] },
  { n: 'kanin3', slags: 'kanin', ind: [1.8, 3.8], hjem: { 8: [1.75, -0.05], 9: [-1.75, -0.05], 10: [-4.9, -0.05], 12: [-3.2, -0.05] }, oeje: ['oeje', 0.135, -0.1, 0.95, '#FFB7A6', 0] },
  { n: 'kanin4', slags: 'kanin', ind: [2.6, 4.5], hjem: { 8: [0.75, 1.15], 9: [-2.69, 1.15], 10: [-5.7, 1.15], 12: [-4.04, 1.15] }, oeje: ['oeje', 0.135, -0.1, 0.95, '#FFB7A6', 0] },
  { n: 'roed', slags: 'killing', ind: [3.1, 4.5], hjem: { 8: [-3.7, 1], 9: [-6.87, 1], 10: [-9.26, 1], 12: [-7.78, 1] }, oeje: ['oejne', 0, 0, 1.1, '#B9F08A', 0.3] },
  { n: 'hvid', slags: 'killing', ind: [3.4, 4.8], hjem: { 8: [-2.2, 1.35], 9: [-5.46, 1.35], 10: [-8.06, 1.35], 12: [-6.52, 1.35] }, oeje: ['oejne', 0, 0, 1.1, '#8FE0E8', 0.3] },
  { n: 'stribet', slags: 'killing', ind: [3.7, 5], hjem: { 8: [-0.75, 1.05], 9: [-4.1, 1.05], 10: [-6.9, 1.05], 12: [-5.3, 1.05] }, oeje: ['oejne', 0, 0, 1.1, '#F2E07A', 0.3] },
  { n: 'sael', slags: 'sael', ind: [4.3, 6.7], hjem: { 8: [-6.6, 1.3], 9: [-9.6, 1.3], 10: [-11.58, 1.3], 12: [-10.21, 1.3] }, oeje: ['oeje', 0, 0, 1.5, '#9FC4DA', 0] },
  { n: 'fugl', slags: 'fugl', ind: [0.9, 3.0], hjem: { 8: [5.3, -1.52], 9: [NAT9 - 0.2, -1.52], 10: [-3.5, -1.52], 12: [-0.6, -1.5] }, oeje: ['oeje', 0, 0, 0.8, '#9AD4FF', 0] },
];
const PORT = -6.5;
/** From one way of holding itself (a) to another (b): k says how far it has come, so that nobody snaps from the one to the other. */
function glid(p: Puppet, k: number, a: () => void, b: () => void) {
  if (k <= 0) { a(); return; } if (k >= 1) { b(); return; }
  a(); const was = Object.values(p.j).map((j) => ({ ...j })); b(); Object.values(p.j).forEach((j, i) => { const q = was[i]!; for (const f of ['r', 'x', 'y', 'sx', 'sy', 'a'] as const) j[f] = lerp(q[f], j[f], k); });
}
/** Turned around like a piece of paper: v goes from -1 to 1. */
const vend = (p: Puppet, v: number) => { p.flip = v < 0 ? -1 : 1; p.sx = Math.max(0.12, Math.abs(v)); };
/** One of them, where it is now. go 0: it stands, 1: it is on its way. Long strides, so that the legs can be seen when they keep up with her. */
function dyr(s: Show, d: Dyr, x: number, y: number, go: number, size = 1, fase = x * { raev: 1.5, kanin: Math.PI / 2, killing: 2, sael: 1.5, fugl: 0 }[d.slags]) {
  const p = s.p(d.n); p.shown = true; p.x = x; p.y = y; p.size = size; p.order = y > 0 ? 2 + y : -6 + y; p.colour = false;
  const o = { now: s.now, fase };
  if (d.slags === 'raev') glid(p, go, () => moveRaev(p, { ...o, pose: 'staa' }), () => moveRaev(p, { ...o, pose: 'gaa' }));
  else if (d.slags === 'kanin') glid(p, go, () => moveKanin(p, { ...o, pose: d.n === 'kanin1' || d.n === 'kanin2' ? 'lyt' : 'sid' }), () => moveKanin(p, { ...o, pose: 'hop' }));
  else if (d.slags === 'killing') glid(p, go, () => moveKilling(p, { ...o, pose: d.n === 'roed' ? 'sid' : 'staa' }), () => moveKilling(p, { ...o, pose: 'gaa' }));
  else if (d.slags === 'sael') { p.size = size * 0.86; glid(p, go, () => moveSael(p, { ...o, pose: 'op' }), () => moveSael(p, { ...o, pose: 'hop' })); }
}
/** The bird, and its wings that open and close on the way. */
const flyv = (s: Show, go: number, ned = 0) => { const p = s.p('fugl'); glid(p, go, () => moveFugl(p, { pose: 'sid', now: s.now }), () => moveFugl(p, { pose: 'flyv', now: s.now, ned })); };
const skjul = (s: Show) => { for (const d of FLOK) s.p(d.n).shown = false; };
/** How far she has come from the last page to this one: 1 when she stands there. Only to be asked after everybody has taken their place. */
const kommet = (s: Show, a: number, b: number) => (s.live ? 1 : clamp((s.sif.x - a) / (b - a), 0, 1));
/** They all go along with her. The bird first: it sits on Nat, and she is about to pick Nat up. */
function flok(s: Show, side: 9 | 10, u: number) { const i = side - 4; for (const d of FLOK) { const a = d.hjem[(side - 1) as 8 | 9], b = d.hjem[side], f = d.slags === 'fugl' ? u : clamp(u * 1.15 - 0.1, 0, 1), x = lerp(H[i - 1]! + a[0], H[i]! + b[0], f), y = lerp(a[1], b[1], f), go = smooth(0, 0.05, f) * (1 - smooth(0.93, 1, f)); if (d.slags === 'fugl') { const p = s.p('fugl'); p.shown = true; p.x = x; p.size = 0.95; p.order = 4; p.y = y - 4.2 * Math.max(0, Math.sin(Math.PI * f)) ** 0.75; flyv(s, go); } else dyr(s, d, x, y, go); } }

// --- The king goes along too, on his wall. What he looks like on every page, and how dark it is there.
type Stand = { x: number; size: number; f: Kongeform; m: number; a?: number };
const STAND: Record<number, (s: Show) => Stand> = {
  5: (s) => ({ x: w(H[1])(H[1] + 3.2), size: 0.8, m: 0, f: kongeform({ op: s.k(0.6, 5.2, 'lige') ** 0.85, krone: s.k(5.3, 6.1, 'slag'), v: [lerp(-1.3, -0.25, s.k(3.4, 5.6)), 0.6, 0.5], h: [lerp(-1.3, -0.5, s.k(3.4, 5.6)), 0.6, 0.5], vred: lerp(1, 0.4, s.k(5, 5.6)), flak: 0.1 }) }),
  6: (s) => ({ x: w(H[2])(H[2] + 5.2), size: 0.8, m: 0, f: kongeform({ v: [lerp(-0.3, -0.16, s.k(0.3, 1.2)), -0.1, lerp(0.5, 1, s.k(0.3, 1.2))], h: [-0.7, 0.8, 0.5], gab: 0.3 * s.puls(0.1, 0.4, 0.9, 1.3), vred: 0.75, flak: 0.1 }) }),
  7: () => ({ x: w(H[3])(H[3] + 16), size: 0.8, m: 0, f: kongeform({ v: [-0.6, 0.8, 0.4], flak: 0.1 }) }),
  8: (s) => { const b = s.puls(0.5, 0.8, 1.6, 3.5); return { x: w(H[4])(H[4] + 7.9 + 0.9 * s.k(0.5, 1.2, 'ud')), size: 0.8, m: 0, f: kongeform({ bukket: 1.0 - 0.35 * s.k(0.45, 1.1), v: [lerp(0.62, 0.25, s.k(0.45, 1.1)), lerp(-0.45, 1.5, s.k(0.45, 1.1)), 0.9], h: [-0.4, 0.6, 0.6], vred: lerp(0.8, 0.1, s.k(0.5, 0.8)), flak: 0.1 + 0.4 * b + 0.08 * s.k(2, 3) }) }; },
  9: (s) => ({ x: w(H[5])(H[5] + 6.3), size: 0.8 - 0.07 * s.puls(0.9, 2, 4.4, 5.4), m: 0.53 * s.k(5.3, 6.1), f: kongeform({ bukket: lerp(1.0, 0.45, s.k(0.9, 2) * (1 - s.k(4.4, 5.4))) + 0.5 * s.puls(0.9, 2, 4.2, 5.2) * Math.sin(s.now * 2.6), nik: lerp(0.35, 0, s.puls(0.9, 2, 4.4, 5.4)), v: [0.55, 0.15, 0.6], h: [-0.4, 0.6, 0.5], vred: lerp(0.7, 0, s.k(0.8, 1.8)), flak: 0.03 + 0.97 * s.k(0.7, 1.8) - 0.5 * s.k(4.4, 5.4) }) }),
  10: (s) => { const g = s.puls(1.9, 2.3, 4.2, 5); return { x: w(H[6])(T10 + 0.1), size: 0.8, m: 0.6 - 0.3 * s.k(0.8, 2.2), f: kongeform({ bukket: 0.9 + 0.2 * g, v: [s.t < 4.6 ? lerp(-0.6, 1.0, s.k(2.0, 2.75)) : lerp(-1.75, -0.45, s.k(4.6, 5.8)), 0.2, lerp(0.9, 0.35, s.k(4.6, 5.8))], h: [lerp(-0.6, 0.3, g), 0.3, 1], gab: g, vred: 0.9, flak: 0.2 + 0.25 * g }) }; },
  11: (s) => { const k = s.k(3.2, 5.6); return { x: w(H[7])(H[7] + lerp(3.9, 2.8, k)), size: lerp(0.47, 0.07, k), m: 0.2 * (1 - s.k(2.6, 4)), a: 1 - s.k(4.9, 5.6), f: kongeform({ loft: 9, bukket: 0.5, nik: 0.1, v: [-0.8, 0.5, 0.5], h: [-0.8, 0.5, 0.5], vred: lerp(0.5, 0, s.k(0.9, 1.5)), flak: 0.28 + 0.4 * s.puls(2.6, 3.2, 5, 5.6) }) }; },
};
const SIFX: Record<number, [number, number]> = { 4: [H[0] - 5.4, H[0] + 1.9], 5: [H[1] - 5.2, H[1] - 4.8], 6: [H[2] - 5.4, H[2] - 5.4], 7: [H[3] - 2.9, H[3] - 2.9], 8: [H[4] + 3.4, H[4] + 3.4], 9: [H[5] + 1.3, H[5] + 1.3], 10: [H[6] - 2.0, H[6] + 1.3], 11: [H[7] - 3.3, H[7] - 1.9], 12: [H[8] + 1.0, H[8] + 4.5] };
/** How grey her scarf is on every page; on the way from one to the next it grows, and how far she has come is the answer. */
const GRAA: Record<number, number> = { 4: 0.55, 5: 0.55, 6: 0.6, 7: 0.65, 8: 0.75, 9: 0.78, 10: 0.8, 11: 0.82, 12: 0.85 };
function undervejs(s: Show, side: number) { const u = kommet(s, SIFX[side - 1]![1], SIFX[side]![0]); s.graa = lerp(GRAA[side - 1]!, GRAA[side]!, u); return u; }
const ENDE: Record<number, number> = { 5: 7, 6: 6, 7: 6.6, 8: 7.4, 9: 6.4, 10: 6.2 };
function kongen(s: Show, side: number): number {
  const now = STAND[side]!(s), u = side > 5 ? kommet(s, SIFX[side - 1]![1], SIFX[side]![0]) : 1; let q = now;
  if (u < 1) { const t = s.t; s.t = ENDE[side - 1]!; const was = STAND[side - 1]!(s); s.t = t; q = { x: lerp(was.x, now.x, u), size: lerp(was.size, now.size, u), f: mellem(was.f, now.f, u), m: lerp(was.m, now.m, u), a: 1 }; }
  const k = s.p('konge'); on(k); k.shown = side > 5 || s.t > 0; k.x = q.x; k.y = BACK; k.size = q.size; k.alpha = q.a ?? 1; moveKonge(k, { ...q.f, now: s.now }); if (side === 5) for (const e of ['oeje0', 'oeje1']) k.joint(e).a = s.k(3.9, 4.2);
  // His foot is on the wall, but what runs out from it lies on the floor, which moves faster past the eye.
  const pyt = s.p('pyt'), mid = (side > 5 ? lerp(H[side - 5]!, H[side - 4]!, u) : H[1]) + s.cam.x, ude = side === 10 ? 1 - u : side === 11 ? smooth(0.9, 1, u) * (q.a ?? 1) : 1; pyt.shown = k.shown && ude > 0.01; pyt.x = q.x + mid * (1 - P); pyt.y = side === 5 ? 0.06 : side === 6 ? lerp(0.06, BACK, u) : BACK; pyt.size = q.size; pyt.alpha = q.a ?? 1; movePyt(pyt, { now: s.now, op: clamp(q.f.op * 1.3, 0, 1) * ude, flak: q.f.flak });
  const m = s.p('moerke'); m.shown = q.m > 0.004; m.x = s.sif.x; m.alpha = q.m;
  const e = s.p('kongelys'); e.shown = q.m > 0.1 && (side !== 11 || u < 1); if (e.shown) { on(e); e.plane = 'foran'; e.order = 1; e.x = q.x; e.y = BACK; e.size = q.size; e.alpha = smooth(0.1, 0.5, q.m); moveKonge(e, { ...q.f, now: s.now }); }
  return u;
}
/** Nat of stone. She takes it up as she passes where it stood (fra), carries it, and puts it down at x on page `side`, a little further off the slower she goes. It looks at her all the way and never has to be turned. */
function stenNat(s: Show, side: number, fra: number, x: number, u: number) {
  const h = s.sif.point('krop', 0.34, -0.35), arm = s.sif.x + 0.4, op = smooth(fra - 1.4, fra + 0.1, arm), ned = smooth(0.84, 1, u);
  greyNat(s, { x: u < 1 ? lerp(fra, arm, op) + (x - SIFX[side]![0] - 0.4) * smooth(0.78, 1, u) : x, y: (h.y + 0.95) * op * (1 - ned), flip: -1, k: 1, stiv: 1 }); if (op > 0.2 && ned < 0.7) for (const n of ['sten', 'pels']) s.p(n).order = n === 'sten' ? 1.4 : 1.5;
}
/** Both arms around it, from just before she has it until she lets go. Asked for in play itself: after that her pose is taken. */
const favn = (s: Show, fra: number, u: number) => { if (u < 0.95 && s.sif.x > fra - 2.4) s.pose('baer'); };

// --- Everything in the dark, and the eyes in it.
const moerke: PuppetDef = { free: 1, colour: true, parts: [{ name: 'm', at: [0, 0], draw: (l) => l.sheet([[-60, -40, 1], [60, -40, 1], [60, 30, 1], [-60, 30, 1]], { paint: '#0000FF', mat: Mat.shadow, shade: null, step: 30, depth: 1.1, line: 0 }) }] };
const blikke: PuppetDef = { free: 1, colour: true, parts: FLOK.map(({ oeje: [, , , s, c, d] }, i) => ({ name: `o${i}`, at: [0, 0] as [number, number], draw: (l: LayerBuilder) => { for (const q of d ? [-d / 2, d / 2] : [0]) { l.sheet([[q - 0.135 * s, 0], [q, -0.115 * s], [q + 0.135 * s, 0], [q, 0.11 * s]], { paint: c, mat: Mat.ink, shade: null, step: 0.03, depth: 0.1, line: 0 }); ink(l, [[q, -0.07 * s], [q, 0.07 * s]], 0.034 * s, { open: true, paint: '#0A0C17', taper: false, step: 0.02 }); } } })) };

// --- What was in the jars, on its way home: broad veils of coloured light, without a line around them.
/** Paths from a jar on the shelf, counted from the station, and when they set out. ud: it thins out through the window; else it blows on through the hall and over the floor. */
type Baand = { c: string; lys: string; fra: number; w: number; ud?: true; p: Pt[] };
const BAAND: Baand[] = [
  { c: '#FF5A3A', lys: '#FFB08A', fra: 1.2, w: 1.0, p: [[-5.0, -3.9], [-3.9, -6.0], [-1.2, -8.3], [3.0, -8.2], [6.0, -5.2], [8.0, -2.0], [11, 0.3], [16, 1.4]] },
  { c: '#3E93FF', lys: '#A6DBFF', fra: 1.5, w: 1.1, ud: true, p: [[-7.2, -5.9], [-5.6, -8.2], [-2.0, -9.6], [2.6, -8.9], [3.9, -6.3], [1.8, -4.2], [-0.4, -4.6], [-0.9, -6.0]] },
  { c: '#FFC93A', lys: '#FFF0B0', fra: 1.35, w: 1.0, p: [[-6.4, -1.9], [-4.6, -2.9], [-1.8, -2.2], [1.6, -3.9], [5.2, -3.4], [8.6, -5.4], [12, -7.8], [16, -8.2]] },
  { c: '#5FD05A', lys: '#D2F5A0', fra: 1.9, w: 1.2, p: [[-8.3, -3.9], [-7.4, -1.6], [-4.4, 0.2], [-0.4, 1.3], [4.2, 0.9], [8.4, 1.6], [12, 0.7], [16, 1.3]] },
  { c: '#A566F2', lys: '#E2C2FF', fra: 2.0, w: 1.0, p: [[-8.9, -8.0], [-6.2, -9.3], [-2.4, -7.4], [1.0, -6.6], [4.4, -7.6], [8.0, -9.4], [12, -9.2], [16, -10.5]] },
  { c: '#FF8A36', lys: '#FFD39A', fra: 2.25, w: 0.9, ud: true, p: [[-9.6, -5.9], [-7.2, -7.3], [-4.2, -5.0], [-1.4, -2.9], [1.6, -3.0], [2.2, -5.6], [0.4, -7.2], [-0.9, -6.0]] },
  { c: '#2FC7B8', lys: '#B8F7E8', fra: 2.45, w: 1.0, p: [[-10.0, -1.9], [-8.6, 0.2], [-10.5, 1.3], [-6, 2.0], [0, 2.0], [6, 1.9], [11, 2.2], [16, 1.6]] },
  { c: '#F2649A', lys: '#FFC6DA', fra: 2.6, w: 0.9, p: [[-9.2, -3.9], [-9.9, -6.8], [-7.6, -9.7], [-3, -10.4], [3, -10.2], [6.6, -7.0], [10, -5.0], [16, -5.6]] },
];
/** One step along a path; each step is a piece that swells and dies into the next, so that together they are one veil that can come and go along its length. */
const LED = 1.95;
const vej = (b: Baand): Line => { const q: Line = [], n = b.p.length - 1; let rest = 0; for (let i = 0; i < n * 40; i++) { const t = i / 40, k = Math.floor(t), u = t - k, a = b.p[Math.max(0, k - 1)]!, c = b.p[k]!, e = b.p[k + 1]!, f = b.p[Math.min(n, k + 2)]!, at = (m: 0 | 1) => 0.5 * (2 * c[m] + (e[m] - a[m]) * u + (2 * a[m] - 5 * c[m] + 4 * e[m] - f[m]) * u * u + (3 * c[m] - a[m] - 3 * e[m] + f[m]) * u * u * u), z: [number, number] = [at(0), at(1)], y = q.at(-1); if (!y) { q.push(z); continue; } rest = Math.hypot(z[0] - y[0], z[1] - y[1]); if (rest >= LED / 3) q.push(z); } return q; };
/** Strands of it: where across, how wide, how strong, how pale. */
const TRAADE = [[0, 1.0, 0.5, 0], [-0.34, 0.42, 0.42, 0.25], [0.3, 0.36, 0.42, 0.35], [-0.05, 0.14, 0.55, 1], [0.64, 0.17, 0.5, 0.65]] as const;
const baandDef = (b: Baand, i0: number): PuppetDef => {
  const q = vej(b), m = q.length, n = Math.floor(m / 3);
  return { free: 1, colour: true, parts: Array.from({ length: n }, (_, i): PartDef => ({ name: `l${i}`, at: [0, 0], draw: (l) => {
    const mid = i * 3 + 1, lo = Math.max(0, mid - 5), hi = Math.min(m - 1, mid + 5); if (hi - lo < 3) return;
    const wide = (k: number) => { const s = (k / (m - 1)) * m * (LED / 3), end = m * (LED / 3) - s; return b.w * (0.16 + 0.84 * smooth(0, 4, s)) * (b.ud ? 0.12 + 0.88 * smooth(0, 7, end) : 1) * (1 + 0.16 * Math.sin(s * 0.55 + i0)); };
    for (const [u, g, a, pale] of TRAADE) {
      const p: Pt[] = [], at: number[] = []; for (let k = lo; k <= hi; k += k + 2 > hi && k < hi ? 1 : 2) { at.push(k); const e = q[Math.min(m - 1, k + 1)]!, z = q[Math.max(0, k - 1)]!, d = Math.hypot(e[0] - z[0], e[1] - z[1]) || 1, o = wide(k) * (u + (g < 1 ? 0.22 * Math.sin(k * 0.21 + u * 9 + i0) : 0)); p.push([q[k]![0] - ((e[1] - z[1]) / d) * o, q[k]![1] + ((e[0] - z[0]) / d) * o]); }
      const c = mix3(hex(b.c), hex(b.lys), pale);
      // How strong it is follows from where along the path one stands: nothing at both ends of the piece.
      const near = (x: number, y: number) => { let best = 0, dist = 1e9; p.forEach((z, k) => { const d = (z[0] - x) ** 2 + (z[1] - y) ** 2; if (d < dist) { dist = d; best = k; } }); const t = (at[best]! - mid) / 5; return 0.5 + 0.5 * Math.cos(Math.PI * clamp(t, -1, 1)); };
      l.beam(p, (t) => wide(lerp(lo, hi, t)) * g, (x, y) => { const k = near(x, y) * a; return [c[0] * k, c[1] * k, c[2] * k]; });
    }
  } })) };
};
/** t: seconds since it left its jar. */
function blaes(p: Puppet, b: Baand, t: number, now: number, i0: number) {
  const n = p.def.parts.length, head = t * 9.5, tail = (t - 1.5) * 8.5; p.shown = t > 0 && tail < n * LED + 6;
  for (let i = 0; i < n; i++) { const j = p.joint(`l${i}`), s = i * LED; j.a = smooth(0, 4, head - s) * (1 - smooth(-1, 6, tail - s)) * (b.ud && i > n - 3 ? 0.5 : 1); j.y = 0.22 * Math.sin(now * 1.7 - s * 0.42 + i0) * smooth(0, 3, s); j.x = 0.1 * Math.sin(now * 1.2 - s * 0.3 + i0 * 2); }
}

function front(): LayerDef {
  const l = new LayerBuilder(0.3, false), r = rng(15), dark = (x: number) => smooth(148, 153, x) * (1 - smooth(207, 212, x)), top = (x: number) => -1.25 - 0.3 * Math.sin(x * 0.4 + 1) - 0.14 * Math.sin(x * 1.1) + 4.5 * dark(x);
  for (let x = -18; x < 300; x += 3.4 + 4.6 * r()) {
    const clear = H.some((h, i) => Math.abs(x - h * 1.35) < (i === 3 || i === 7 ? 7.5 : 2.4)), s = 0.8 + 0.7 * r(), y = top(x) + 0.3, tip = (r() - 0.5) * (r() < 0.4 ? 2.4 : 0.3), kind = Math.floor(r() * 4), j: Jar = { x: 0, y: 0, w: 0.72 * s, h: 1.7 * s, kind, c: '' }, c = Math.cos(tip), z = Math.sin(tip), turn = (p: Pt[]): Pt[] => p.map(([a, b, k]): Pt => { const q: [number, number] = [x + a * c - b * z, y + a * z + b * c]; return k ? [...q, 1] : q; }), bend = { x, y: 6, height: 30, flex: 0.0006, wilt: 0 }; if (clear) continue;
    l.sheet(turn(glassOf(j)), { paint: wash2('#7D8794', '#262B36', (px, py) => 0.35 + (px - x) * 0.3 + (py - y + 1.5) * 0.25), shade: { dx: 0.12, dy: -0.1, soft: 0.5, alpha: 0.3 }, step: 0.42, depth: 0.1, fill: 0.9, bend }); l.strip(turn([[-0.5 * j.w, -0.2 * j.h], [-0.58 * j.w, -0.5 * j.h], [-0.5 * j.w, -0.7 * j.h]]), () => 0.05 * s, { paint: '#B5C0CA', mat: Mat.sheet, line: 0, shade: null, step: 0.2, bend });
  }
  const p: Pt[] = []; for (let x = -20; x <= 304; x += 0.9) p.push([x, top(x) + (r() - 0.5) * 0.1]);
  l.sheet([[-20, 7, 1], ...p, [304, 7, 1]], { paint: wash2('#454C59', '#171B24', (_x, y) => (y + 1.6) / 2), shade: { dx: 0.12, dy: -0.1, soft: 0.5, alpha: 0.3 }, step: 0.9, depth: 0.1, fill: 1.9 });
  return { paper: l, par: 1.35, thick: 0.08, soft: 4, sill: -1e3, tone: [0.27, 0.52] };
}

const scene = (): Scene => ({
  sky: { top: hex('#6E7B8A'), mid: hex('#AEB9C3'), low: hex('#E6EAEA'), band: hex('#C9CFD4'), sun: hex('#FFF7DE'), horizon: 0.75, sunAt: [0, 0.1, 0.4, 0.3], cloud: [0.42, 0.5, 0.35, 0.3] },
  far: [{ paper: outside(), par: 0.1, thick: 0.03, haze: 0.02, soft: 1.4, free: 0.5 }, { paper: beyond(), par: 0.5, thick: 0.03, haze: 0.25, soft: 1.5 }, { paper: wall(), par: P, thick: 0.07, haze: 0.03, soft: 1 }, { paper: ceiling(), par: P, thick: 0.07, haze: 0.02, soft: 1 }],
  ground: { paper: floor(), par: 1, thick: 0.05 },
  near: [{ paper: things(), par: 1, thick: 0.09 }], front: [front()],
  air: hex('#A9B2BD'), shade: hex('#12151F'), sun: [-2, -2, 0.5], cast: [0.9, 0.24, 0.3],
  light: { x: -0.5, y: -0.86, color: [1.0, 1.0, 1.0] }, grade: { warm: [1.03, 1.0, 0.96], cool: [0.95, 0.98, 1.05], sun: [0.4, 0.5] },
  night: { dark: [0.47, 0.50, 0.56], dusk: [0.80, 0.81, 0.83], deep: 0.85, calm: 0.75, sky: 1.3, hue: 0.12 }, wind: 0.4,
});

const on = (q: Puppet) => { q.par = P; q.home = 0; q.plane = 'bag'; };
const far = (s: Show, h: number) => Math.abs(s.sif.x - h) > 34;
/** The wind itself: long pale strokes; and her scarf, that is blown forwards past her. */
const vind: PuppetDef = { free: 0.6, colour: true, parts: Array.from({ length: 9 }, (_, i): PartDef => ({ name: `v${i}`, at: [0, 0], draw: (l) => l.strip([[-3.2, 0.2], [-1.6, -0.18], [0, 0.05], [1.7, 0.16], [2.8, -0.15], [2.9, -0.55], [2.45, -0.62]].map(([x, y]): Pt => [x! * (0.8 + 0.1 * (i % 5)), y! * (i % 2 ? 1 : -1)]), (t) => 0.05 * Math.sin(Math.PI * clamp(0.04 + 0.9 * t, 0, 1)) + 0.006, { paint: '#EEF2F4', mat: Mat.ink, shade: null, step: 0.15 }) })) };
const NAT10 = H[6] - 3.3, NATX = H[8] - 1.6, TILES12 = 11, L12 = J12.filter((j) => j.y >= BOARDS[LIVE - 1]!), POP = ((r) => L12.map((j) => 0.8 + 0.3 * (w(H[8])(H[8] - 3.6) - j.x) + 0.5 * r()))(rng(8));
const set: SetDef = {
  id: '6b', ground, scene,
  cast: {
    glas4: { def: shelfDef(J4, false), plane: 'bag', order: -5 }, glasSif: { def: sifGlas, order: -6 }, konge: { def: KONGE, plane: 'bag', order: 1 }, pyt: { def: PYT, order: -18 }, kongelys: { def: KONGE_LYS, plane: 'foran', order: 1 }, fliser6: { def: tilesDef(1, F6, 10, WARM, 0.5), order: -20 }, boelge: { def: boelge, order: -4 },
    sten: { def: sten, order: -1.2 }, pels: { def: pels, order: -1 }, haand: { def: HAAND, order: -3 },
    port: { def: gate, plane: 'bag', order: -6 }, dag: { def: dag, plane: 'plan', order: -12 }, raev: { def: RAEV }, ...Object.fromEntries([0, 1, 2, 3, 4].map((i) => [`kanin${i}`, { def: KANIN }])), roed: { def: killingDef('roed') }, hvid: { def: killingDef('hvid') }, stribet: { def: killingDef('stribet') }, sael: { def: SAEL }, fugl: { def: FUGL },
    moerke: { def: moerke, plane: 'foran', order: 0 }, blikke: { def: blikke, plane: 'foran', order: 2 }, kant: { def: kant, plane: 'foran', order: 2 }, vind: { def: vind, plane: 'foran', order: -1 }, slag: { def: SKYGGE, plane: 'foran', order: 4 },
    flamme: { def: flamme, plane: 'foran', order: 1 }, lille: { def: LILLE, order: 0 }, glas12: { def: shelfDef(J12, true), plane: 'bag', order: -5 }, bannere: { def: bannere, plane: 'bag', order: -9 }, skaer: { def: skaer, order: -15 }, dal: { def: dal, plane: 'bag', order: -8 }, doer: { def: doer, plane: 'bag', order: -7 }, fliser12: { def: tilesDef(5, F12, TILES12, BRIGHT, 0.42), order: -20 },
    ...Object.fromEntries(BAAND.map((b, i) => [`baand${i}`, { def: baandDef(b, i * 1.7), order: -9 + 0.1 * i }])), krukke: { def: krukke, order: 0.4 },
  },
  weather: [{ kind: 'stoev', rate: 0.14, wind: 0.08, colors: ['#D5DBE0'] }], sound: [{ bed: 'sal' }], step: 'sten', music: 'konge',
  stations: [
    { side: 4, x: H[0], sif: { x: -5.4 }, sifEnd: { x: 1.9, pose: 'op' }, nat: { x: -7.4 }, natEnd: { x: -1.2, pose: 'staa' }, dur: 6.5, play: (s) => {
      // Nobody is there before the page that has them puts them there.
      for (const n of ['sten', 'pels', 'haand', 'konge', 'pyt', 'kongelys', 'moerke', 'blikke', 'kant', 'slag', 'vind', 'lille', ...BAAND.map((_, i) => `baand${i}`)]) s.p(n).shown = false; skjul(s);
      const g = s.p('glas4'), q = s.p('glasSif'); on(g); g.shown = !far(s, H[0]); s.graa = 0.55;
      J4.filter((j) => j.y >= BOARDS[LIVE - 1]!).forEach((j, i) => { const at = 0.5 + (j.x + 11) * 0.27 + 0.03 * ((i * 7) % 9), a = s.k(at, at + 0.35), f = g.joint(`f${i}`); f.a = a * (0.94 + 0.06 * Math.sin(s.now * 2 + i)); f.sy = 0.5 + 0.5 * a; if (i % 5 === 0) s.lyd(at, 'glas', 0.45); });
      if (s.t > 0.4) for (const [k, c] of [[0, [1, 0.5, 0.35]], [1, [0.45, 0.75, 1]], [2, [0.6, 1, 0.5]]] as const) s.lamp(-7 + k * 4, -4.6 + k * 0.6, 4, 0.5 * s.k(1 + k, 2 + k), c as unknown as RGB);
      q.x = H[0] + 5.7; q.y = -1.76; const a = Math.PI * (1 - s.k(4.3, 5.8)), c = Math.cos(a); q.joint('a').x = 0.5 * Math.sin(a); q.joint('a').sx = Math.max(0.02, c); q.joint('a').a = c > 0 ? 1 : 0; q.joint('b').sx = Math.max(0.02, -c); q.joint('b').x = -0.4 * Math.sin(a); q.joint('b').a = c < 0 ? 0.8 : 0;
      s.lyd(4.3, 'skridt', 0.3); s.lyd(5.7, 'klang', 0.7); s.lamp(H[0] + 5.7, -3.4, 3, 0.75 * s.k(4, 5.4), [0.95, 0.97, 1]); s.cam = { x: 0.9 * s.k(3.8, 5.4), y: 0, zoom: 1 + 0.1 * s.k(3.8, 5.4) };
    } },
    { side: 5, x: H[1], sif: { x: SIFX[5]![0] }, sifEnd: { x: SIFX[5]![1], pose: 'op' }, nat: { x: H[1] - 7.3 }, natEnd: { x: H[1] - 7.0, pose: 'hvaes' }, dur: ENDE[5]!, play: (s) => {
      s.graa = 0.55; s.cam = { x: 0, y: -1.2 * s.k(2.4, 5.4), zoom: 1 - 0.03 * s.k(2.4, 5.4) }; s.after.push(() => void kongen(s, 5)); if (s.t > 4.4) s.pose('bange'); s.lyd(0.6, 'sus'); s.lyd(2.2, 'knurre', 0.6); s.lyd(5.3, 'dunk'); s.ryst(5.3, 0.14, 0.7);
    } },
    { side: 6, x: H[2], sif: { x: SIFX[6]![0] }, nat: { x: H[2] - 3.1, pose: 'hvaes' }, natEnd: { x: H[2] - 3.6 }, y: -0.7, dur: ENDE[6]!, play: (s) => {
      const f = s.p('fliser6'), b = s.p('boelge'), go = s.k(0.7, 4.5, 'lige'), X = H[2] + 12.4 - 14 * go, still = 1 - s.k(4.4, 4.7), flee = s.k(3.5, 4.3); undervejs(s, 6); f.shown = !far(s, H[2]); b.shown = go > 0 && !far(s, H[2]); b.x = X; b.y = 0;
      for (let c = 0; c < 10; c++) f.joint(`p${c}`).a = (c > 7 ? 0 : 0.85) * smooth(H[2] - 26, H[2] - 17, s.sif.x) * (1 - smooth(-0.3, 1.3, (F6 + c + 0.5) * TW - X));
      // It rolls through from the back to the front; and when she walks on it sinks together and is only dust on the floor.
      const ned = smooth(H[2] - 5.3, H[2] - 2.6, s.sif.x); KAMME.forEach(([kx], i) => { const q = b.joint(`kam${i}`), v = s.now * 2.1 + kx * 0.75 + (i > 8 ? 1.5 : i > 4 ? 0.7 : 0); q.a = 1 - smooth(0.5, 1, ned); q.r = -0.06 * Math.sin(v) * still; q.y = 0.07 * Math.sin(v + 1) * still; q.x = 0.2 * Math.cos(v) * still; q.sy = (0.45 + 0.55 * s.k(1, 2)) * (1 + 0.13 * Math.sin(v + 0.6) * still) * (1 - 0.8 * ned); q.sx = 1 + 0.05 * Math.sin(v + 2) * still; });
      if (s.t > 1.2) s.pose('bange'); s.lyd(0.1, 'brum'); s.lyd(1.0, 'sus'); s.lyd(3.6, 'hvaes'); s.lyd(4.5, 'suk'); s.burst({ kind: 'aske', at: 4.45, x: H[2] - 1.6, y: -0.6, n: 26, force: 3, colors: ['#C9CBD0', '#8E919A'] });
      // It turns to run, and the grey gets hold of its tail.
      if (s.t >= 0) { s.nat.x = H[2] - 3.1 - 0.5 * flee; vend(s.nat, 1 - 2 * s.k(3.35, 3.55, 'lige')); if (s.t > 4.4) s.kat('staa'); }
      s.after.push(() => { kongen(s, 6); if (s.t > 3.5) greyNat(s, { x: s.nat.x, flip: s.nat.flip, sx: s.nat.sx, k: 0.2 * s.k(4.4, 5.2), stiv: 0.5 * s.k(4.4, 4.8) }); });
    } },
    { side: 7, x: H[3], sif: { x: SIFX[7]![0], pose: 'knael' }, nat: { x: H[3] + 0.9, flip: -1 }, zoom: 1.6, y: 1.15, dur: ENDE[7]!, play: (s) => {
      const h = s.p('haand'), u = undervejs(s, 7); vend(s.nat, -1 + 2 * (smooth(0, 0.3, s.nat.x - H[2] + 3.6) - smooth(-0.35, -0.03, s.nat.x - H[3] - 0.9))); s.lantern = { k: 1 + 0.25 * s.puls(1.6, 2.2, 3.4, 4), r: lerp(1, 0.85, u) + 0.2 * s.puls(1.6, 2.2, 3.4, 4) }; if (s.t > 1.5) s.pose(s.t > 5.6 ? 'knael' : 'raek'); s.lyd(0.5, 'tik', 0.4); s.lyd(1.0, 'kravl', 0.6); s.lyd(3.6, 'knurre', 0.5); s.lyd(5.3, 'sluk', 0.7); s.lyd(5.9, 'stemme', 0.5);
      s.after.push(() => { kongen(s, 7); h.shown = true; h.x = H[3] + 4.3; h.y = -21 + 6 * (u < 1 ? smooth(0.7, 1, u) : 1) + 1.3 * s.k(0.5, 5.5); h.r = Math.PI / 2 + 0.16; moveHaand(h, { now: s.now, aaben: lerp(0.25, 0.75, s.k(4.8, 6)), bue: 0.25 });
        greyNat(s, { x: s.nat.x, flip: s.nat.flip, sx: s.nat.sx, k: 0.2 + 0.8 * s.k(1.2, 5.5, 'lige'), stiv: Math.max(0.5 * (1 - smooth(0, 0.08, u)), s.k(1.6, 4.6)), eyes: lerp(lerp(1, 0.07, smooth(0.85, 1, u)), 1.1, s.k(0.35, 0.6)) }); });
      for (const [at, x] of [[1.6, 2.0], [2.6, 1.3], [3.8, 0.8], [4.8, 0.3]] as const) s.burst({ kind: 'aske', at, x: H[3] + x, y: -1.1, n: 12, force: 1.3, up: 0.3, life: 1.3, size: 0.07, seed: at * 10, colors: ['#C9CBD0', '#8E919A'] });
    } },
    { side: 8, x: H[4], sif: { x: SIFX[8]![0], flip: -1 }, nat: null, y: -0.55, dur: ENDE[8]!, farve: 0.4, fra: { x: H[4] + PORT, y: -3 }, play: (s) => {
      const p = s.p('port'), d = s.p('dag'), o = s.k(0.45, 0.8, 'ud'); on(p); p.shown = !far(s, H[4]); for (const [n, e] of [['v', 1], ['h', 1]] as const) { p.joint(n).sx = e * (1 - 0.86 * o + 0.05 * Math.sin(s.t * 14) * s.puls(0.8, 0.85, 0.9, 1.5)); p.joint(n).sy = 1 + 0.03 * o; }
      d.x = H[4] + PORT; d.y = 0; d.shown = o > 0 && !far(s, H[4]); d.alpha = o; s.lamp(H[4] + PORT + 1, -3.4, 9, 1.0 * o, [1, 0.88, 0.6]); s.lamp(H[4] - 1, -1, 6, 0.6 * o, [1, 0.86, 0.6]); const u = undervejs(s, 8); s.lantern = { k: 1, r: lerp(0.85, 1, u) }; favn(s, H[3] + 0.9, u);
      s.ryst(0.45, 0.3, 0.9); s.lyd(0.45, 'brag'); s.lyd(0.9, 'vinge'); s.lyd(1.6, 'skridt'); s.lyd(2.4, 'hop'); s.lyd(2.9, 'hop'); s.lyd(3.3, 'pote'); s.lyd(4.4, 'plask', 0.3); s.lyd(5.2, 'bump', 0.6); s.lyd(5.9, 'bump', 0.6); s.lyd(6.8, 'pust');
      s.burst({ kind: 'stoev', at: 0.45, x: H[4] + PORT + 1, y: -2.5, n: 46, force: 8, up: 0.15, life: 2, size: 0.4, colors: ['#F2E2B4', '#D9C69A'] }); if (s.t > 0.6) s.pose('op');
      s.after.push(() => { kongen(s, 8); stenNat(s, 8, H[3] + 0.9, H[4] + 5.5, u); skjul(s);
        // The black fingers are drawn up to the ceiling again when she walks on.
        if (u < 0.5) { const h = s.p('haand'); h.shown = true; h.x = H[3] + 4.3; h.y = -13.7 - 12 * smooth(0, 0.45, u); h.r = Math.PI / 2 + 0.16; moveHaand(h, { now: s.now, aaben: 0.75, bue: 0.25 }); }
        if (s.t < 0) return;
        for (const q of FLOK) { const [a, b] = q.ind, k = s.k(a, b, 'lige'), e = 1 - (1 - k) ** 1.7, [hx, hy] = q.hjem[8], ind = Math.min(PORT, hx - 1.6), go = 1 - smooth(0.82, 1, k); if (k <= 0) continue;
          if (q.slags === 'fugl') { const f = s.p('fugl'); f.shown = true; f.alpha = smooth(0, 0.07, k); f.x = H[4] + lerp(PORT, hx, e); f.y = lerp(-3.8, hy, smooth(0.35, 1, k)) - 3.4 * Math.sin(Math.PI * k); f.order = 4; f.colour = true; f.size = lerp(0.6, 0.95, k); flyv(s, go, lerp(-0.2, 0.3, k)); }
          else { dyr(s, q, H[4] + lerp(ind, hx, e), lerp(BACK + 0.05, hy, smooth(0, 0.6, k)), go, lerp(0.74, 1, smooth(0, 0.6, k)), q.slags === 'sael' ? k * 6 * Math.PI : undefined); s.p(q.n).alpha = smooth(0, 0.07, k); } } });
    } },
    { side: 9, x: H[5], sif: { x: SIFX[9]![0] }, nat: null, y: -0.6, dur: ENDE[9]!, play: (s) => {
      const blow = s.puls(0.5, 1.4, 4.4, 5.4), u = undervejs(s, 9); favn(s, H[4] + 5.5, u); s.lantern = { k: (1 - 0.3 * blow * (0.5 + 0.5 * Math.sin(s.now * 13))) * (1 - s.k(5.1, 5.3)), r: 1 }; if (s.t > 2.2) s.pose('op'); if (s.t > 4.7) s.pose('staa');
      s.lyd(0.5, 'vind'); s.lyd(1.4, 'sus'); s.lyd(5.1, 'sluk'); for (let i = 0; i < 6; i++) s.burst({ kind: 'stoev', at: 0.5 + i * 0.6, x: H[5] - 11 + i * 1.1, y: -2 - (i % 3) * 1.7, n: 20, force: 15, up: 0.02, life: 2.2, size: 0.26, seed: i + 2, colors: ['#DDE2E6', '#B7BFC8'] }); for (let i = 0; i < 4; i++) s.burst({ kind: 'blad', at: 0.6 + i * 0.8, x: H[5] - 9.5, y: -2.4 - i * 0.7, n: 7, force: 15, up: 0.02, life: 2.6, size: 0.15, seed: i + 9, colors: ['#D9552B', '#E28A35', '#8CC653'] });
      s.after.push(() => { kongen(s, 9); stenNat(s, 9, H[4] + 5.5, H[5] + NAT9, u); flok(s, 9, u); blink(s, s.p('moerke').alpha * (s.p('moerke').shown ? 1 : 0)); wind(s, blow); });
    } },
    { side: 10, x: H[6], sif: { x: SIFX[10]![0] }, sifEnd: { x: SIFX[10]![1], pose: 'staa' }, nat: null, y: -0.5, dur: ENDE[10]!, farve: 0.8, fra: { x: T10, y: -2 }, play: (s) => {
      const k = s.p('kant'), q = s.p('slag'), up = s.k(0.5, 1.9) * (0.93 + 0.07 * Math.sin(s.now * 9)); const u = undervejs(s, 10); favn(s, H[5] + NAT9, u); s.lantern = { k: 0, r: 1 }; k.x = T10; k.y = -0.02; k.shown = up > 0 && !far(s, H[6]); k.alpha = up; if (s.sif.x > H[6] + 1.4 && s.sif.x < H[7]) { k.plane = 'plan'; k.order = -3; } s.lamp(T10, -2, 8, 1.1 * up, [1, 0.74, 0.36]); s.lamp(T10 - 3.4, -0.4, 5.5, 0.9 * up, [1, 0.74, 0.36]);
      s.lyd(0.5, 'suk', 0.5); s.lyd(2.0, 'knurre'); s.lyd(2.2, 'brag', 0.5); s.lyd(3.25, 'svup'); s.ryst(2.1, 0.12, 1.4);
      const u0 = clamp((s.t - 2.75) / 0.7, 0, 1), ned = u0 * u0, glider = s.k(3.45, 5.1, 'ud'), off = s.k(4.1, 5.1), loes = s.k(2.6, 2.85), slaar = loes > 0;
      s.after.push(() => { kongen(s, 10); stenNat(s, 10, H[5] + NAT9, NAT10, u); flok(s, 10, u); blink(s, s.p('moerke').alpha);
        // His arm leaves the wall, falls down over her, and is nothing but less light on a coat and on a floor. She does not even stop.
        q.shown = slaar && off < 1; q.x = T10 - 1.5; q.y = -4.35; q.size = 1; q.r = lerp(-2.1, -3.62, ned) - 0.66 * glider; q.sx = 1 + 0.12 * ned; q.alpha = loes * lerp(1, 0.78, ned) * (1 - off);
        if (slaar) for (const n of ['v1', 'v1_', 'vl2', 'vl3', 'vl4', 'vl5']) s.p('konge').joint(n).a = 1 - loes + s.k(4.6, 4.75); });
    } },
    { side: 11, x: H[7], zoom: 1.45, y: 1.05, sif: { x: SIFX[11]![0], pose: 'snig' }, sifEnd: { x: SIFX[11]![1], pose: 'raek' }, nat: null, dur: 7, farve: 0.5, fra: { x: H[7] + 1.1, y: -0.7 }, play: (s) => {
      const f = s.p('flamme'), l = s.p('lille'), fl = 1 + 0.07 * Math.sin(s.now * 12) + 0.04 * Math.sin(s.now * 17), lit = s.k(2.6, 2.85), g = s.k(3.2, 4.8, 'lige'), u = undervejs(s, 11); s.lantern = { k: lit, r: 1 };
      f.x = H[7] + 1.1; f.y = -0.58; f.shown = !far(s, H[7]); f.joint('ild').sy = fl; f.joint('ild').r = 0.09 * Math.sin(s.now * 5) * (1 + 0.5 * Math.sin(s.now * 2.3)); s.lamp(H[7] + 1.2, -1.2, 5.6, 0.85 * fl, [1, 0.72, 0.38]); s.lamp(H[7] + 2.8, -1.4, 4, 0.22 * s.k(3, 4), [0.85, 1, 0.7]);
      s.lyd(0.7, 'sus', 0.3); s.lyd(2.6, 'taend'); s.lyd(3.3, 'klang', 0.6); s.lyd(5.0, 'suk', 0.7); if (s.t > 2.3) s.pose('raek');
      // While she reads there is only the light, and the shadow it throws. Then two paper points come up from behind the jar, and then the rest of him.
      const kr = s.p('krukke'), ud = s.k(0.45, 1.0, 'ud'), hen = s.k(1.45, 2.5), trip = Math.PI * 3 * s.k(1.45, 2.5, 'lige'); kr.shown = !far(s, H[7]); kr.x = H[7] + 4.7; kr.y = 0.1;
      if (!far(s, H[7])) { l.order = 0; l.shadow = 0.42; l.shown = s.t > 0.3; l.x = H[7] + lerp(lerp(4.7, 3.75, ud), 2.75, hen); l.y = 0.06 - 0.14 * Math.abs(Math.sin(trip)); l.size = 1.12; l.flip = -1; const o = { now: s.now, groen: g, krone: 1 - s.k(4.1, 4.6, 'slag'), ryst: 1 - 0.85 * s.k(4.2, 5) }, frem = s.k(5.1, 5.5); glid(l, frem || s.puls(2.4, 2.7, 4.2, 4.5), () => moveLille(l, { ...o, pose: 'staa' }), () => moveLille(l, { ...o, pose: frem ? 'haender' : 'krum' })); l.r = 0.07 * Math.sin(trip) - 0.16 * ud * (1 - s.k(1.3, 1.5)); }
      // Those she walks away from stay where they are, until they are out of the picture.
      s.after.push(() => { kongen(s, 11); if (u < 1) { greyNat(s, { x: NAT10, flip: -1, k: 1, stiv: 1 }); flok(s, 10, 1); blink(s, s.p('moerke').alpha); } });
    } },
    { side: 12, x: H[8], sif: { x: H[8] + 1.0, flip: -1 }, nat: null, dur: 10, play: (s) => {
      const g = s.p('glas12'), v = s.p('dal'), d = s.p('doer'), t = s.p('fliser12'), l = s.p('lille'), here = !far(s, H[8]), T = s.t; for (const q of [g, v, d]) { on(q); q.shown = here; } t.shown = here; d.x = w(H[8])(H[8] + 6.35); d.y = BACK + 0.1;
      L12.forEach((j, i) => { const at = POP[i]!, q = T - at, f = g.joint(`f${i}`), c = g.joint(`l${i}`); const e = s.k(at + 0.1, at + 0.9); f.sy = Math.max(0.02, 1 - e); f.a = 1 - smooth(0.7, 1, e); if (q > 0) { const k = Math.min(q, 1.3); c.x = (i % 2 ? 1 : -1) * (0.8 + 0.3 * (i % 3)) * k; c.y = -4.2 * k + 5.2 * k * k; c.r = (i % 2 ? 7 : -6) * k; c.a = 1 - smooth(0.7, 1.2, q); } void j; });
      // The land below gets its colours back, one place after the other.
      (['himmel', 'skov', 'hav', 'mose', 'hus'] as const).forEach((n, i) => { v.joint(n).a = s.k(2.6 + i * 0.5, 3.4 + i * 0.5); }); const bn3 = s.p('bannere'), sk = s.p('skaer'); on(bn3); bn3.shown = sk.shown = here; sk.x = H[8]; for (let i = 0; i < 3; i++) bn3.joint(`b${i}`).a = s.k(3.2 + i * 0.45, 4.0 + i * 0.45); for (let i = 0; i < 4; i++) sk.joint(`s${i}`).a = s.k(1.2 + i * 0.5, 2.6 + i * 0.5);
      for (let c = 0; c < TILES12; c++) t.joint(`p${c}`).a = 0.9 * s.k(1.6 + c * 0.27, 2.4 + c * 0.27);
      const k0 = Math.floor((T - 5.3) / 0.38), knock = T > 5.3 && T < 6.5 ? Math.max(0, 1 - ((T - 5.3) % 0.38) / 0.16) * (k0 < 3 ? 1 : 0) : 0, vio = s.k(5.3, 6.6); d.joint('blad').x = 0.07 * knock; d.joint('blad').sx = 1 - 0.03 * knock; d.joint('lys').a = d.joint('spild').a = d.joint('hul').a = vio * (0.9 + 0.1 * Math.sin(s.now * 2.4)); s.ryst(5.3, 0.06, 0.2); s.ryst(5.68, 0.06, 0.2); s.ryst(6.06, 0.08, 0.25);
      s.lamp(H[8] + 6.1, -0.4, 5.6, 1.35 * vio, [0.66, 0.34, 1]); s.lamp(H[8] - 0.6, -4, 8, 0.85 * s.k(2.8, 4.4), [1, 0.93, 0.76]); s.lamp(H[8] - 6.4, -3.6, 6, 0.6 * s.k(1.2, 2.4), [1, 0.9, 0.7]);
      for (const [at, n, q] of [[0.6, 'glas', 0.8], [1.0, 'glas', 0.8], [1.4, 'klang', 0.8], [1.9, 'sus', 1], [2.3, 'glas', 0.6], [3.9, 'svip', 0.8], [5.3, 'dunk', 1], [5.68, 'dunk', 1], [6.06, 'dunk', 1], [7.0, 'skridt', 0.5]] as const) s.lyd(at, n, q);
      BAAND.forEach((b, i) => s.burst({ kind: 'stoev', at: b.fra - 0.15, x: H[8] + b.p[0]![0], y: b.p[0]![1], n: 9, force: 2.2, up: 0.3, life: 1.3, size: 0.3, seed: i + 1, colors: [b.c, b.lys] }));
      BAAND.forEach((b, i) => { const q = s.p(`baand${i}`); q.shown = false; if (here && T > b.fra) { q.x = H[8]; blaes(q, b, T - b.fra, s.now, i * 1.7); } });
      // He runs along the shelf and tears at whatever he can reach.
      const up = s.k(0.2, 0.95, 'lige'), run = s.k(0.95, 2.2, 'lige'), back = s.k(2.3, 3.3, 'lige'), ned = s.k(3.4, 4.4, 'lige'), hide = s.k(5.7, 6.3, 'ud'), board = BOARDS[1]!, u = undervejs(s, 12), o = { now: s.now, groen: 1, krone: 0.2 * hide, ryst: hide * 0.8, fase: T * 15 };
      if (here && u > 0) {
        l.shown = true; l.size = 1.12; l.r = 0; l.shadow = up > 0 && ned < 1 ? 0 : 0.42; l.x = H[8] - 2.55 - 1.65 * up - 3.4 * run + 3.2 * back + 7.1 * ned + 0.45 * hide; l.y = lerp(lerp(0.95, board, up), 0.25, ned) - 1.6 * Math.sin(Math.PI * up) - 1.3 * Math.sin(Math.PI * ned) - 0.35 * s.puls(0.85, 1.05, 3.2, 3.4) * Math.abs(Math.sin(T * 9));
        l.order = ned >= 1 ? 1.6 : up < 0.25 ? 2.9 : -2; vend(l, -1 + 2 * (s.k(2.2, 2.35, 'lige') - s.k(4.4, 4.55, 'lige') + s.k(5.15, 5.3, 'lige'))); glid(l, hide > 0 ? s.k(5.7, 5.95) : s.puls(0.7, 0.9, 3.25, 3.5), () => moveLille(l, { ...o, pose: 'staa' }), () => moveLille(l, { ...o, pose: hide > 0 ? 'bange' : 'riv' }));
        // From the candle he trots along with her, all the way.
        if (u < 1) { const go = smooth(0, 0.04, u) * (1 - smooth(0.95, 1, u)); l.x = lerp(H[7] + 2.75, l.x, u); l.y = lerp(0.06, 0.95, smooth(0.15, 0.4, u)) - 0.22 * go * Math.abs(Math.sin(l.x * 1.6)); l.r = 0.07 * go * Math.sin(l.x * 1.6); l.order = u < 0.2 ? 0 : 2.9; vend(l, 2 * go - 1); glid(l, smooth(0, 0.04, u), () => moveLille(l, { ...o, pose: 'haender' }), () => moveLille(l, { ...o, pose: 'staa' })); }
      }
      // Nat last: it shakes the grey off as if it were water.
      const red = s.k(3.0, 3.7), wake = s.k(3.9, 5.1, 'lige'), shake = s.puls(3.9, 4.1, 5.0, 5.4); s.graa *= 1 - red; if (T > 5) s.kat('hvaes');
      if (T >= 0) vend(s.sif, -1 + 2 * s.k(5.35, 5.55, 'lige')); if (T > 6.7) { s.sif.x = H[8] + 1.0 + 3.5 * s.k(6.7, 9.2); if (T > 9) s.pose('raek'); } else if (T > 0.3 && T < 5.2) s.pose('op');
      s.burst({ kind: 'aske', at: 4.0, x: NATX, y: -1.1, n: 40, force: 4, life: 1.3, colors: ['#C9CBD0', '#8E919A', '#B3B5BC'] });
      s.after.push(() => { skjul(s); if (here) for (const q of FLOK) { const [x, y] = q.hjem[12]; if (q.slags === 'fugl') { const f = s.p('fugl'); f.shown = true; f.x = H[8] + x; f.y = -1.5; f.order = -3; f.size = 0.95; moveFugl(f, { pose: 'sid', now: s.now }); } else dyr(s, q, H[8] + x, y, 0); }
        if (here) greyNat(s, { x: NATX + 0.07 * shake * Math.sin(T * 16), flip: 1, k: 1 - wake, stiv: 1 - s.k(3.9, 4.3), r: 0.08 * shake * Math.sin(T * 16 - 0.8) }); });
      s.cam = { x: 1.4 * s.k(6.7, 9.5), y: 0, zoom: 1 + 0.06 * s.k(6.7, 9.5) };
    } },
  ],
};
/** What shines in the dark: one pair each, where they stand. */
function blink(s: Show, m: number) { const b = s.p('blikke'); b.shown = m > 0.05; b.x = b.y = 0; b.alpha = smooth(0.1, 0.6, m); FLOK.forEach((d, i) => { const p = s.p(d.n), j = b.joint(`o${i}`); p.solve(); const e = p.point(d.oeje[0], d.oeje[1], d.oeje[2]); j.x = e.x; j.y = e.y; j.sy = (s.now * 0.9 + i * 1.7) % 4.3 > 4.15 ? 0.1 : 1; }); }
function wind(s: Show, k: number) { const v = s.p('vind'), q = s.now * 9; v.shown = k > 0.02; v.x = H[5]; v.y = 0; for (let i = 0; i < 9; i++) { const j = v.joint(`v${i}`), u = ((s.t * 0.62 + i * 0.37) % 1 + 1) % 1; j.x = -13 + 27 * u; j.y = -1.2 - ((i * 2.9) % 8.3) + 0.4 * Math.sin(u * 7 + i); j.a = 0.75 * k * Math.sin(Math.PI * u); }
  s.sif.joint('toerk1').r += -k * 1.9 + k * 0.25 * Math.sin(q); s.sif.joint('toerk2').r += k * 0.3 * Math.sin(q - 1); s.sif.joint('toerk3').r += k * 0.4 * Math.sin(q - 2); }
export default set;
