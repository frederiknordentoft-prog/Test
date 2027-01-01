// What lives and lies in deep water, and the mountains around it: cut paper for pages/deep.ts, the mountains for pages/thread.ts too.
import { clamp, smooth } from '../core/math';
import { hex } from '../core/palette';
import type { Rng } from '../core/rng';
import { Hatch, Mat, mix3, wash, type Bend, type LayerBuilder, type Paint, type Shade } from './builder';
import type { Pt } from './geom';

const THIN: Shade = { dx: 0.05, dy: 0.08, soft: 0.12, alpha: 0.34 };
const pick = <T>(r: Rng, a: readonly T[]) => a[Math.floor(r() * a.length)]!;
const leaf = (w: number) => (t: number) => w * Math.sin(Math.PI * clamp(0.06 + 0.92 * t, 0, 1)) ** 0.7 + 0.004;

export type Stone = { lit: string; mid: string; dark: string; /** What its foot sinks into. */ air: string };
/** Mountains one behind the other are one sheet each: a torn crest with teeth, faces that the moon reaches, and old snow in the gullies. tops: x, y, and how far it spreads. */
export function peaks(l: LayerBuilder, r: Rng, x0: number, x1: number, foot: number, tops: readonly (readonly [x: number, y: number, w: number])[], c: Stone, o: { /** Which way the light comes from. */ sun?: 1 | -1; snow?: string } = {}) {
  const sun = o.sun ?? 1, [lit, mid, dark, air] = [hex(c.lit), hex(c.mid), hex(c.dark), hex(c.air)], a = r() * 9;
  const teeth = (x: number) => 0.34 * Math.abs(((x * 0.83 + a) % 1) - 0.5) + 0.6 * Math.abs(((x * 0.31 + a) % 1) - 0.5) + 0.14 * Math.sin(x * 9 + a);
  const up = (x: number) => { let y = foot; for (const [tx, ty, w] of tops) { const u = Math.abs(x - tx) / w; if (u < 1) y = Math.min(y, ty + (foot - ty) * (1 - (1 - u) ** 1.25) + teeth(x) * (foot - ty) * 0.13 * smooth(0, 0.12, u)); } return y; };
  const high = Math.min(...tops.map((t) => t[1])), sink = (q: ReturnType<typeof hex>, y: number) => mix3(q, air, smooth(high + 0.3 * (foot - high), foot, y)), crest: Pt[] = [];
  for (let x = x0; x <= x1; x += 0.3 + 0.4 * r()) crest.push([x, up(x), 1]);
  for (const [x, y] of tops) crest.splice(crest.findIndex((p) => p[0] > x), 0, [x, y, 1]);
  l.sheet([[x0, foot + 9, 1], ...crest, [x1, foot + 9, 1]], { paint: (_x, y) => sink(mid, y), shade: null, step: 0.4, depth: 0.24, fill: 1.6, line: 0.2, hatch: Hatch.fall });
  // Ribs come down from the crest, one beside the other; what lies between two of them looks one way.
  const rib = (x: number, y: number, h: number, w: number, side: 1 | -1, tone: typeof lit) => { const p: Pt[] = [[x, y, 1]], q: Pt[] = [], n = 4; for (let i = 1; i <= n; i++) { const t = i / n, v = y + h * t, wander = w * 0.3 * (r() - 0.5); p.push([x + side * w * 0.12 * t + wander, v + 0.1 * h * r(), 1]); q.unshift([x + side * w * (0.25 + 0.75 * t) * (i === n ? 0.5 : 1), Math.max(v - 0.12 * h * r(), up(x + side * w * (0.25 + 0.75 * t)) + 0.1), 1]); } l.sheet([...p, ...q], { paint: (_x, v) => sink(mix3(tone, mid, 0.15 + 0.8 * smooth(y, y + h, v)), v), shade: null, step: 0.4, depth: 0.1, line: 0, hatch: Hatch.fall }); };
  for (const [x, y, w] of tops) {
    const h = foot - y;
    rib(x, y, h * 0.85, w * 0.5, -sun as 1 | -1, dark); rib(x, y, h * 0.7, w * 0.42, sun, lit);
    for (const u of [0.2, 0.42, -0.24, -0.5]) { const q = x + u * w * (0.85 + 0.3 * r()), v = up(q); if (foot - v > 0.25 * h) rib(q, v + 0.04, (foot - v) * (0.5 + 0.3 * r()), w * 0.17, sun, u * sun > 0 ? lit : mix3(dark, mid, 0.5)); }
    if (o.snow) for (let i = 0; i < 5; i++) { const q = x + sun * w * (0.06 + 0.13 * i) * (0.8 + 0.4 * r()), v = up(q) + 0.05 * h, k = (foot - v) * (0.25 + 0.3 * r()); l.strip([[q, v], [q + sun * 0.05 * w, v + k * 0.4], [q + sun * 0.03 * w, v + k * 0.7], [q + sun * 0.1 * w, v + k]], (t) => 0.02 * w * Math.sin(Math.PI * clamp(0.05 + 0.9 * t, 0, 1)) * (0.6 + 0.5 * Math.sin(t * 9 + i)), { paint: o.snow, mat: Mat.sheet, line: 0, shade: null, step: k / 7 }); }
  }
}

/** A long stem that leans on the water, with leaves all the way: nothing in it ever hurries. */
export function kelp(l: LayerBuilder, r: Rng, x: number, y: number, h: number, o: { lean?: number; paints: readonly Paint[]; stem: Paint; leaf?: number; shade?: Shade | null; flex?: number }) {
  const s = o.leaf ?? 0.9, lean = (o.lean ?? 0.1) * h, a = r() * 6, bend: Bend = { x, y, height: h, flex: o.flex ?? 0.09, wilt: 0.05 };
  const at = (t: number): [number, number] => [x + lean * t * t + 0.055 * h * Math.sin(t * 5 + a) * t, y - h * t * (1 - 0.05 * t)], n = Math.round((h / s) * 2.1);
  for (let i = 0; i < n; i++) {
    const t = 0.1 + 0.88 * ((i + 0.5 * r()) / n), d = i % 2 ? 1 : -1, k = s * (0.65 + 0.6 * r()) * (1.1 - 0.5 * t), [px, py] = at(t), rise = 0.25 + 0.75 * r(), w = 0.16 * k * Math.sin(a + i);
    l.strip([[px, py], [px + d * k * 0.34, py - k * rise * 0.3 + w * 0.4], [px + d * k * 0.68, py - k * rise * 0.75 - w * 0.5], [px + d * k, py - k * rise + w]], leaf(0.085 * s), { paint: pick(r, o.paints), bend, shade: i % 3 ? null : o.shade ?? null, step: k / 3 });
  }
  l.strip([0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => at(t)), (t) => 0.045 * s * (1.15 - t), { paint: o.stem, bend, shade: null, step: h / 9 });
}
/** Eelgrass: a handful of ribbons from one root. */
export function ribbons(l: LayerBuilder, r: Rng, x: number, y: number, n: number, h: number, lean: number, paints: readonly Paint[], hang = false) {
  for (let i = 0; i < n; i++) {
    const k = h * (0.5 + 0.6 * r()), d = (i / Math.max(1, n - 1) - 0.5) * 0.7 * h * 0.5 + lean * k, v = hang ? -1 : 1, a = r() * 6, bend: Bend = { x, y, height: h * v, flex: hang ? -0.05 : 0.11, wilt: 0.1 };
    l.strip([[x + d * 0.08, y + 0.08 * v], [x + d * 0.3 + 0.06 * k * Math.sin(a), y - v * k * 0.36], [x + d * 0.7 - 0.07 * k * Math.sin(a), y - v * k * 0.7], [x + d * 1.15, y - v * k]], (t) => 0.05 * h ** 0.5 * (0.5 + 0.5 * Math.min(1, t * 5)) * (1 - t) ** 0.5 + 0.004, { paint: pick(r, paints), bend, shade: null, step: k / 5 });
  }
}

/** Chimneys that breathe water: each swells upwards and is open at the top. */
export function sponge(l: LayerBuilder, r: Rng, x: number, y: number, s: number, n: number, paints: readonly [light: string, dark: string], inside: string, lean = 0) {
  for (let i = 0; i < n; i++) {
    const k = ((i * 0.618 + 0.3) % 1) * 2 - 1, h = s * (1.25 - 0.55 * Math.abs(k)) * (0.75 + 0.5 * r()), w = s * (0.14 + 0.07 * r()), bx = x + k * s * 0.42, tx = bx + (k * 0.42 + lean) * h, ty = y - h, [hi, lo] = [hex(paints[0]), hex(paints[1])];
    const side = (d: 1 | -1, t: number): Pt => [bx + (tx - bx) * t ** 1.4 + d * w * (0.62 + 0.5 * t + 0.08 * Math.sin(t * 11 + i)), y + 0.12 - (h + 0.12) * t];
    l.sheet([...[0, 0.3, 0.6, 0.85].map((t) => side(-1, t)), [tx - w * 1.16, ty + 0.02, 1], [tx, ty + w * 0.25], [tx + w * 1.16, ty + 0.02, 1], ...[0.85, 0.6, 0.3, 0].map((t) => side(1, t))], { paint: (px, py) => mix3(mix3(hi, lo, smooth(ty, y, py)), lo, 0.5 * smooth(-0.4, 1, (px - (bx + (tx - bx) * clamp((y - py) / h, 0, 1))) / w)), shade: THIN, step: 0.22, depth: 0.1, line: 0.5, hatch: Hatch.fall });
    l.sheet(Array.from({ length: 10 }, (_, j): Pt => { const a = j * 0.6283; return [tx + Math.cos(a) * w * 1.1, ty + Math.sin(a) * w * 0.34]; }), { paint: inside, shade: null, step: 0.24, depth: 0.1, line: 0.5 });
    for (const q of [0.35, 0.62]) { const [a, b] = [side(-1, q), side(1, q)]; l.strip([[a[0] + 0.1 * w, a[1]], [(a[0] + b[0]) / 2, a[1] + 0.09 * w * 3], [b[0] - 0.1 * w, b[1]]], (t) => 0.018 * s * Math.sin(Math.PI * clamp(t, 0.05, 0.95)), { paint: paints[1], mat: Mat.sheet, line: 0, shade: null, step: w * 0.7 }); }
  }
}
/** A fan of lace that stands across the current: it forks and forks again. */
export function fan(l: LayerBuilder, r: Rng, x: number, y: number, s: number, paint: Paint, turn = 0) {
  const bend: Bend = { x, y, height: s, flex: 0.03, wilt: 0 };
  const grow = (px: number, py: number, a: number, len: number, w: number, left: number) => {
    const qx = px + Math.sin(a) * len, qy = py - Math.cos(a) * len, bow = (r() - 0.5) * 0.2 * len;
    l.strip([[px, py], [(px + qx) / 2 + Math.cos(a) * bow, (py + qy) / 2 + Math.sin(a) * bow], [qx, qy]], (t) => w * (1 - 0.35 * t), { paint, bend, shade: null, step: len / 2 });
    if (!left) return;
    const open = 0.3 + 0.16 * r();
    grow(qx, qy, a - open, len * (0.72 + 0.14 * r()), w * 0.68, left - 1); grow(qx, qy, a + open * (0.8 + 0.4 * r()), len * (0.7 + 0.14 * r()), w * 0.68, left - 1);
    if (left === 3) grow(qx, qy, a + (r() - 0.5) * 0.2, len * 0.9, w * 0.7, left - 1);
  };
  grow(x, y + 0.1, turn, s * 0.3, 0.045 * s, 4);
}
/** Plates that grow out of a wall, one over the other, pale along the rim. d: which way they reach. slant: how far the wall falls back for every tern up. */
export function plates(l: LayerBuilder, r: Rng, x: number, y: number, s: number, d: 1 | -1, n: number, paints: readonly [rim: string, under: string], slant = 0) {
  for (let i = n - 1; i >= 0; i--) {
    const k = s * (1 - 0.5 * (i / n)) * (0.8 + 0.4 * r()), py = y - i * s * 0.42 * (0.8 + 0.4 * r()), px = x - d * 0.25 - d * slant * (y - py), tip = -0.16 * k * r();
    l.sheet([[px, py - 0.06 * k, 1], [px + d * k * 0.55, py - 0.12 * k], [px + d * k * 1.12, py + tip, 1], [px + d * k * 1.02, py + 0.1 * k + tip], [px + d * k * 0.5, py + 0.24 * k], [px, py + 0.5 * k, 1]], { paint: wash(paints[0], paints[1], py - 0.1 * k, py + 0.22 * k), shade: { dx: 0.03, dy: 0.16, soft: 0.2, alpha: 0.42 }, step: 0.18, depth: 0.1, line: 0.6, hatch: Hatch.level });
  }
}
/** Something small that has its own light, and is there whether the page has its colour or not. */
export function lamp(l: LayerBuilder, x: number, y: number, s: number, color: string, bead = '#E4F6F4') {
  l.glow(x, y, s * 7, s * 7, color); l.glow(x, y, s * 7, s * 7, color, Mat.pulse);
  l.strip([[x - s, y], [x, y], [x + s, y]], (t) => s * Math.sin(Math.PI * clamp(t, 0.08, 0.92)), { paint: bead, mat: Mat.sheet, shade: null, step: s * 0.5, line: 0 });
}
/** Stalks with a light at the end, leaning together. */
export function lanterns(l: LayerBuilder, r: Rng, x: number, y: number, n: number, h: number, stalk: Paint, color: string, lean = 0) {
  for (let i = 0; i < n; i++) {
    const k = h * (0.5 + 0.6 * r()), d = (i - (n - 1) / 2) * 0.2 * h + lean * k, tx = x + d * 1.25, ty = y - k;
    l.strip([[x + d * 0.25, y + 0.1], [x + d * 0.6, y - k * 0.55], [tx, ty]], () => 0.018 + 0.006 * h, { paint: stalk, shade: null, step: k / 5 });
    lamp(l, tx, ty, 0.05 + 0.03 * r(), color);
  }
}
/** What is left of one of the very large: ribs that stand in the mud like a gate, and a few joints of its back. d: which way they bow. */
export function bones(l: LayerBuilder, r: Rng, list: readonly (readonly [x: number, y: number, h: number])[], d: 1 | -1, paints: readonly [light: string, dark: string]) {
  for (const [x, y, h] of list) {
    const w = 0.055 * h * (0.85 + 0.3 * r()), b = 0.9 + 0.25 * r();
    l.strip([[x, y], [x - d * 0.1 * h * b, y - 0.3 * h], [x + d * 0.02 * h, y - 0.68 * h], [x + d * 0.24 * h, y - 0.93 * h], [x + d * 0.5 * h * b, y - h]], (t) => w * (0.75 + 0.5 * Math.sin(Math.PI * t) - 0.75 * t ** 3), { paint: wash(paints[0], paints[1], y - h, y - 0.15 * h), shade: { dx: 0.06, dy: 0.1, soft: 0.2, alpha: 0.4 }, step: h / 9 });
    l.strip([[x - d * 0.06 * h * b, y - 0.35 * h], [x, y - 0.62 * h], [x + d * 0.17 * h, y - 0.88 * h]], (t) => 0.16 * w * Math.sin(Math.PI * clamp(t, 0.05, 0.95)), { paint: paints[1], mat: Mat.sheet, line: 0, shade: null, step: h / 7 });
  }
}
/** Nobody will believe it: the outline of something very large that lies still in the water, as far off as one can see. s: a tenth of its length. */
export function whale(l: LayerBuilder, r: Rng, x: number, y: number, s: number, body: string, lead: string) {
  const at = ([u, v]: readonly [number, number]): Pt => [x + u * s, y + (v + 0.012 * u * u) * s];
  const back = [[-5, -0.1], [-4, -0.3], [-2.4, -0.62], [-0.6, -1.0], [1, -1.18], [2.6, -1.24], [4, -1.2], [4.8, -0.95], [5.05, -0.3]] as const, belly = [[4.95, 0.3], [4.3, 0.55], [2.6, 0.62], [1, 0.95], [-0.8, 0.78], [-2.6, 0.34], [-4, 0.05], [-5, 0.06]] as const;
  const fluke = [[-4.9, -0.1], [-5.5, -0.5], [-6.3, -0.95], [-6.1, -0.35], [-5.75, 0.0], [-6.05, 0.45], [-6.1, 0.85], [-5.4, 0.45], [-4.9, 0.08]] as const;
  for (const p of [[...back, ...belly], fluke, [[1.7, 0.6], [1.5, 1.2], [0.9, 1.75], [0.95, 1.1], [1.15, 0.7]]] as const) l.sheet(p.map(at), { paint: body, mat: Mat.mist, shade: null, step: 0.3, depth: 1.1, fill: 0.8 });
  const line = (p: readonly (readonly [number, number])[], w: number) => l.strip(p.map(at), (t) => w * (0.35 + 0.65 * Math.abs(Math.sin(t * 7 + p.length))) * Math.sin(Math.PI * clamp(t, 0.03, 0.97)) ** 0.5, { paint: lead, mat: Mat.brush, shade: null, step: 0.4 });
  line(back.slice(1), 0.045); line(belly.slice(0, 6), 0.03); line([[4.9, 0.3], [3.8, 0.16], [2.6, 0.24]], 0.03); line(fluke.slice(0, 5), 0.03); line([[2.35, 0.0], [2.5, -0.06], [2.65, 0]], 0.035);
  l.strip([[2.3, 0.24], [2.42, 0.18], [2.56, 0.24]].map((q) => at(q as [number, number])), () => 0.03 * s, { paint: lead, mat: Mat.sheet, line: 0, shade: null, step: 0.06 });
  // Old furrows along its side.
  for (let i = 0; i < 7; i++) { const u = -2.5 + 6 * r(), v = -0.7 + 0.8 * r(); line([[u, v], [u + 0.7, v - 0.04], [u + 1.3 + r(), v + 0.02]], 0.02); }
}
