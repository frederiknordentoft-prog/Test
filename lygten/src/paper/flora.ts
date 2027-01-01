import { lerp } from '../core/math';
import type { Rng } from '../core/rng';
import type { Bend, LayerBuilder, Paint, Shade } from './builder';
import type { Pt } from './geom';

const THIN: Shade = { dx: 0.1, dy: 0.12, soft: 0.13, alpha: 0.24 };
/** Widest low down, then thinner all the way to nothing. */
const blade = (w: number) => (t: number) => 1.12 * w * Math.min(1, 0.6 + t * 2.6) * (1 - t) ** 0.72 + 0.005;
const leaf = (w: number) => (t: number) => w * Math.min(1, 0.25 + t * 3.4) * (1 - t ** 1.7) + 0.006;
const pick = (r: Rng, a: readonly Paint[]) => a[Math.floor(r() * a.length)]!;

type Tuft = { n: number; h: number; spread?: number; w?: number; lean?: number; paints: readonly Paint[]; shade?: Shade | null; wilt?: number; cast?: boolean; /** Which way the wind blows here. */ dir?: 1 | -1 };
/** Marram grass: a fan of arching blades, the outer ones shorter and more bent, all swept by the same wind. */
export function tuft(l: LayerBuilder, r: Rng, x: number, y: number, o: Tuft) {
  const wilt = o.wilt ?? 0.62, spread = o.spread ?? 0.95, dir = o.dir ?? 1;
  for (let i = 0; i < o.n; i++) {
    // Outer blades first, so the upright heart of the tuft lies on top.
    const side = i % 2 ? 1 : -1, k = 1 - i / o.n, a = side * k * spread + dir * (o.lean ?? 0.2) + (r() - 0.5) * 0.34;
    const h = o.h * (0.55 + 0.45 * (1 - k * k)) * (r() < 0.22 ? 1.1 + r() * 0.2 : 0.5 + r() * 0.5), dx = Math.sin(a), dy = -Math.cos(a), bend: Bend = { x, y, height: o.h, flex: 0.12, wilt: wilt * (0.35 + r() * 0.8) };
    const root = x + side * k * 0.13 * o.h * (0.5 + r()), droop = h * (0.05 + 0.3 * k) * (0.4 + r());
    const sweep = (side * k * 0.8 + dir * 0.5) * droop;
    l.strip([[root, y + 0.12], [root + dx * h * 0.45, y + dy * h * 0.5], [root + dx * h * 0.85 + sweep * 0.5, y + dy * h * 0.88 + droop * 0.18], [root + dx * h + sweep * 1.2, y + dy * h * 0.98 + droop]],
      blade((o.w ?? 0.075) * (0.7 + r() * 0.6)), { paint: pick(r, o.paints), bend, shade: o.shade === undefined ? THIN : o.shade, step: h / 6, cast: o.cast ? y : undefined });
  }
}

type Sward = { step: number; h: number; w: number; paints: readonly Paint[]; lean?: number; dense?: number; wilt?: number; dir?: 1 | -1 };
/** Grass along a ridge: tufts that share a root, tall and low ones, bare ground between them, and a few blades that stand alone. */
export function sward(l: LayerBuilder, r: Rng, x0: number, x1: number, top: (x: number) => number, o: Sward) {
  const dir = o.dir ?? 1, lean = o.lean ?? 0, wide = 0.34 + (o.dense ?? 0) * 1.6;
  for (let x = x0; x < x1;) {
    const alone = r() < 0.18, big = alone ? 0.3 : r(), n = alone ? 1 : Math.round(3 + big * big * 10), room = n * o.step, h = o.h * (0.5 + 0.72 * big);
    for (let i = 0; i < n; i++) {
      const u = n > 1 ? i / (n - 1) - 0.5 : 0, bx = x + (u + (r() - 0.5) * 0.3) * room * wide;
      if (bx > x1) continue;
      // The heart of a tuft stands, its edges fall out, and here and there one crosses the others.
      const hh = h * (1 - 0.5 * Math.abs(u)) * (0.45 + 0.75 * r()), a = u * 1.0 + dir * (0.10 + lean * 0.75) + (r() - 0.5) * (r() < 0.25 ? 1.3 : 0.45), y = top(bx) + 0.12;
      const dx = Math.sin(a) * hh, dy = Math.cos(a) * hh, bow = dir * (0.03 + 0.2 * r() * r()) * hh, sag = Math.abs(bow) * 0.35;
      l.strip([[bx, y], [bx + dx * 0.42 - bow * 0.15, y - dy * 0.5], [bx + dx * 0.8 + bow * 0.3, y - dy * 0.86], [bx + dx + bow, y - dy + sag]], blade(o.w * (0.55 + r() * 0.8)),
        { paint: pick(r, o.paints), bend: { x: bx, y, height: hh, flex: 0.12, wilt: (o.wilt ?? 0.42) * (0.1 + 1.1 * r()) }, shade: null, step: hh / 5 });
    }
    x += room * (0.7 + 0.7 * r());
  }
}

type Reed = { h: number; lean: number; w?: number; stem: Paint; leaf: Paint; leaf2: Paint; plume: Paint; plume2: Paint; shade?: Shade | null; leaves?: number; wilt?: number; cast?: boolean };
/** Common reed: a stiff stem, long straight leaves streaming downwind, and a feathered head combed to one side. */
export function reed(l: LayerBuilder, r: Rng, x: number, y: number, o: Reed) {
  const w = o.w ?? 1, shade = o.shade === undefined ? THIN : o.shade, cast = o.cast ? y : undefined;
  const bend: Bend = { x, y, height: o.h, flex: 0.09, wilt: (o.wilt ?? 0.4) * (0.7 + 0.6 * r()) };
  const at = (t: number): [number, number] => [x + o.lean * t * t + Math.sin(t * 2.6 + x) * 0.012 * o.h, y - o.h * t];
  const n = o.leaves ?? 5;
  for (let i = 0; i < n; i++) {
    const t = lerp(0.12, 0.66, (i + r() * 0.7) / n), [sx, sy] = at(t), side = r() < 0.7 ? 1 : -1;
    const len = o.h * lerp(0.36, 0.24, t) * (0.7 + r() * 0.5), rise = 0.45 + r() * 0.6, sag = r() * r() * 0.7;
    l.strip([[sx, sy + len * 0.1], [sx + side * len * 0.14, sy - len * rise * 0.42], [sx + side * len * 0.5, sy - len * rise * 0.86], [sx + side * len * 0.98, sy - len * (rise * 0.9 - sag * 0.6)]],
      leaf(0.1 * w * (0.75 + r() * 0.5)), { paint: i % 2 ? o.leaf : o.leaf2, bend, shade, step: len / 6, cast });
  }
  // Fine strands along the top of the stalk, longest a third of the way up, all falling to the lee side.
  const spine: Pt[] = [0, 0.25, 0.5, 0.75, 0.92, 1].map((t) => at(t));
  l.strip(spine, (t) => 0.05 * w * (1 - 0.75 * t), { paint: o.stem, bend, shade, step: o.h / 14, cast });
  const m = 30, len = Math.min(o.h * 0.2, 1.05);
  for (let i = 0; i < m; i++) {
    const u = i / (m - 1), [bx, by] = at(0.76 + 0.24 * u), s = len * (0.30 + 0.62 * Math.sin(Math.PI * (0.16 + u * 0.72))) * (0.75 + r() * 0.4);
    const side = i % 3 === 0 ? -0.55 : 1, out = side * (0.26 + 0.30 * r()) + 0.12;
    l.strip([[bx, by + 0.03], [bx + out * s * 0.40, by - s * 0.52], [bx + out * s * 0.95, by - s * 0.72], [bx + (out + 0.22) * s * 1.35, by - s * (0.62 - 0.35 * r())]], leaf(0.036 * w * (0.8 + r() * 0.5)),
      { paint: i % 3 ? o.plume : o.plume2, bend, shade: null, step: s / 4, cast });
  }
}

/** Sea thrift: round heads on bare stalks, no two the same height. */
export function thrift(l: LayerBuilder, r: Rng, x: number, y: number, n: number, h: number, paints: readonly Paint[]) {
  tuft(l, r, x, y, { n: 9, h: h * 0.5, spread: 1.1, w: 0.05, paints: ['#6E9484', '#8AAA8C'], shade: null });
  for (let i = 0; i < n; i++) {
    const hh = h * (0.6 + r() * 0.5), dx = (i - (n - 1) / 2) * h * 0.3 + (r() - 0.5) * 0.2, bend: Bend = { x, y, height: h, flex: 0.12, wilt: 0.8 };
    l.strip([[x + dx * 0.3, y + 0.1], [x + dx * 0.7, y - hh * 0.55], [x + dx, y - hh]], () => 0.022, { paint: '#6F9480', bend, step: hh / 5 });
    const s = 0.12 + r() * 0.05, head: Pt[] = [];
    for (let k = 0; k < 7; k++) { const a = Math.PI + (k / 6) * Math.PI; head.push([x + dx + Math.cos(a) * s * 1.15, y - hh + Math.sin(a) * s, 1], [x + dx + Math.cos(a + 0.26) * s * 1.35, y - hh + Math.sin(a + 0.26) * s * 1.2]); }
    head.pop();
    l.sheet([...head, [x + dx, y - hh + s * 0.4]], { paint: pick(r, paints), bend, step: 0.08, depth: 0.1, shade: null, line: 0.2 });
  }
}

/** Sea holly: a rosette of stiff blue-grey leaves and a few spiked heads. */
export function holly(l: LayerBuilder, r: Rng, x: number, y: number, s: number, cast = false) {
  const bend: Bend = { x, y, height: 1.5 * s, flex: 0.06, wilt: 0.55 };
  for (let i = 0; i < 10; i++) {
    const a = ((i * 0.618) % 1) * 2.8 - 1.4, len = s * (0.75 + 0.35 * r()), dx = Math.sin(a), dy = -Math.cos(a) * 0.62;
    l.strip([[x + a * 0.05, y + 0.08], [x + dx * len * 0.5, y + dy * len * 0.62 - 0.08], [x + dx * len, y + dy * len]], (t) => s * (0.15 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.95)) * (0.75 + 0.35 * Math.abs(Math.sin(t * 13))) + 0.004),
      { paint: i % 3 ? '#7FA5AC' : '#A3C0BC', bend, shade: THIN, step: 0.07, cast: cast ? y : undefined });
  }
  for (const [dx, h] of [[-0.42, 0.95], [0.1, 1.35], [0.55, 1.02]] as const) {
    const hx = x + dx * s, hy = y - h * s;
    l.strip([[x, y], [x + dx * s * 0.45, y - h * s * 0.55], [hx, hy]], () => 0.035 * s, { paint: '#6D8FA6', bend, step: 0.12, shade: null });
    for (let i = 0; i < 13; i++) { const a = (i / 13) * 6.2832 + dx, q = s * (0.32 + 0.08 * r()); l.strip([[hx, hy], [hx + Math.cos(a) * q * 0.5, hy + Math.sin(a) * q * 0.45], [hx + Math.cos(a) * q, hy + Math.sin(a) * q * 0.85 - 0.02]], (t) => s * 0.045 * (1 - t) + 0.004, { paint: i % 2 ? '#5C7FB0' : '#8AA3CC', bend, shade: null, step: 0.09 }); }
    l.sheet([[hx - 0.12 * s, hy + 0.03], [hx - 0.05 * s, hy - 0.13 * s], [hx + 0.07 * s, hy - 0.12 * s], [hx + 0.12 * s, hy + 0.04], [hx, hy + 0.11 * s]], { paint: '#4C6C9E', bend, shade: null, step: 0.05, depth: 0.1 });
  }
}

/** Dry seed heads on bare stalks: the thinnest thing on the page, and the first to show the wind. */
export function seedheads(l: LayerBuilder, r: Rng, x: number, y: number, n: number, h: number, paint: Paint, lean = 0.3) {
  for (let i = 0; i < n; i++) {
    const hh = h * (0.65 + r() * 0.5), dx = (i - (n - 1) / 2) * 0.16 * h + lean * hh, bend: Bend = { x, y, height: h, flex: 0.15, wilt: 0.7 };
    const top: Pt = [x + dx, y - hh];
    l.strip([[x + (i - n / 2) * 0.06, y + 0.1], [x + dx * 0.4, y - hh * 0.6], top], () => 0.018, { paint, bend, shade: null, step: hh / 6 });
    for (let k = 0; k < 7; k++) { const t = k / 7, s = 0.15 * (1 - t * 0.4), side = k % 2 ? 1 : -1, bx = top[0] - lean * t * 0.35, by = top[1] + t * 0.62; l.strip([[bx, by], [bx + side * s * 0.6 + 0.04, by - s * 0.8], [bx + side * s + 0.1, by - s * 1.1]], (q) => 0.03 * Math.sin(Math.PI * (0.1 + q * 0.85)), { paint, bend, shade: null, step: 0.06 }); }
  }
}
