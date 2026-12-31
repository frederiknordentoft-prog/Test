import type { XY } from '../pencil';
import { TINT } from '../glaze';
import { curve, inside, placer, Sketch, type Drawn } from '../sketch';

/** A tawny owl on its way between the trees, tilted into a turn, seen from a little below. About 54 x 42 units. */
export function owl(): Drawn {
  const s = new Sketch(103), lean = -0.13, cx = 27.4, cy = 16.4, at = placer(cx, cy, lean);
  // Tail first: a short fan, spread to steer.
  const fan: XY[][] = [], bars: XY[][] = [];
  for (const i of [-3, 3, -2, 2, -1, 1, 0]) {
    const a = i * 0.145 + 0.02, l = 9.0 - Math.abs(i) * 0.30, root = placer(...(at([[i * 0.42, 9.0]])[0] as [number, number]), lean + Math.PI - a * 1.0);
    const f = vane(s, (q) => root(q), l, 1.0, 0.98, bars, 4); fan.push(f);
  }
  const left = wing(s, placer(...(at([[-3.6, 1.6]])[0] as [number, number]), lean - 0.02, 1.03, -1.0), bars), right = wing(s, placer(...(at([[3.8, 1.6]])[0] as [number, number]), lean + 0.10, 0.98, 0.90), bars);
  // Breast and belly, foreshortened under the head.
  const trunk: XY[] = [[-5.2, 0.6], [-4.0, -1.0], [4.0, -1.0], [5.3, 0.8], [5.4, 4.4], [4.6, 8.0], [2.9, 10.8], [0.2, 12.2], [-2.5, 11.0], [-4.4, 8.2], [-5.3, 4.6]], body = curve(at(trunk), true);
  s.over(body); s.tufts(at([[5.2, 1.0], [5.4, 4.4], [4.6, 8.0], [2.9, 10.8], [0.2, 12.2], [-2.5, 11.0], [-4.4, 8.2], [-5.3, 4.6], [-5.2, 1.0]]), -1, { len: 1.6, lift: 0.3 });
  const down = lean + Math.PI / 2, own = (x: number, y: number): XY => { const c = Math.cos(-lean), n = Math.sin(-lean), dx = x - cx, dy = y - cy; return [dx * c - dy * n, dx * n + dy * c]; };
  s.pelt(body, { gap: 0.62, len: 1.0, flow: (x, y) => down - own(x, y)[0] * 0.07, p: 0.03, tone: (x, y) => 0.22 + Math.max(0, own(x, y)[0] / 8) });
  // Streaks with small cross strokes, like fir twigs hung upside down.
  for (const [u, v, l] of [[-3.8, 5.0, 2], [-2.4, 5.8, 2.4], [-0.9, 6.0, 2.4], [0.8, 6.1, 2.4], [2.4, 5.8, 2.4], [3.9, 5.0, 2], [-3.2, 7.9, 1.8], [-1.6, 8.6, 1.9], [0.1, 8.8, 1.8], [1.8, 8.6, 1.9], [3.2, 7.9, 1.8]] as const) {
    s.line(at([[u, v], [u * 0.97 + 0.05, v + l * 0.5], [u * 0.92, v + l]]), [0.14, 0.36, 0.02]);
    for (const k of [0.3, 0.62]) s.line(at([[u - 0.55, v + l * k - 0.2], [u, v + l * k + 0.1], [u + 0.55, v + l * k - 0.2]]), [0.02, 0.14, 0.02]);
  }
  s.hatch(body, { angle: 1.0, gap: 0.26, p: 0, bow: -0.6, tone: (x, y) => { const [u, v] = own(x, y); return Math.max(0, (u - 1.6) / 4.4) + Math.max(0, (5.6 - v) / 5) * (v > 3 ? 1 : 0.9); } });
  const { skull, disc, eyes, gleams, bill } = head(s, at, lean);

  // Below it the tops of the forest, out of focus.
  const wood = (y: number, h: number, n: number, x0: number, x1: number, k: number): XY[] => { const top: XY[] = []; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, t = h * (0.55 + 0.45 * Math.sin(i * 2.7 + k) * Math.sin(i * 1.1 + k * 2)) * Math.sin(Math.PI * (0.06 + 0.88 * i / n)) ** 0.5; top.push([x - (x1 - x0) / n * 0.42, y - t * 0.25], [x, y - t]); } return [...top, [x1 + 1.4, y + 0.4], [x1 - 3, y + 1.3], [(x0 + x1) / 2, y + 1.9], [x0 + 3, y + 1.3], [x0 - 1.4, y + 0.4]]; };
  const near = wood(40.4, 5.6, 17, 9, 47, 1.3);
  for (let i = 1; i < 35; i += 2) { const [x, y] = near[i]!, d = 40.4 - y; if (d > 2.4) for (let j = 1; j < d * 1.7; j++) s.line([[x + 0.1, y + j * 0.5], [x + 0.14 + j * 0.09, y + j * 0.5 + 0.1], [x + 0.2 + j * 0.17, y + j * 0.5 + 0.34]], 0, { ink: 'graphite' }); }
  const bird = [body, skull, ...fan, left.shape, right.shape];
  s.glaze({ shapes: [curve([[4, 19], [8, 10], [15, 5], [25, 3.4], [35, 2.6], [46, 6], [51, 14], [49, 22], [43, 27], [36, 31], [24, 33], [13, 29], [6, 25]], true)], bare: bird, tint: TINT.dusk, load: 0.42, wet: 1, loose: 1.6 });
  s.glaze({ shapes: [wood(39.4, 5.0, 13, 5, 51, 0.2)], tint: TINT.mist, load: 0.9, wet: 0.9, loose: 0.8 }).glaze({ shapes: [near], tint: TINT.fir, load: 0.55, wet: 0.5, loose: 0.5 });
  s.glaze({ shapes: [left.shape, right.shape, ...fan], tint: TINT.sand, load: 0.55, loose: 0.4 }).glaze({ shapes: [left.lining, right.lining], tint: TINT.sienna, load: 0.55, open: 0.7, wet: 0.7, loose: 0.6 });
  s.glaze({ shapes: bars, bare: [body, skull], tint: TINT.umber, load: 1.25, loose: 0.15, wet: 0.3 });
  s.glaze({ shapes: [left.shape, right.shape], tint: TINT.dusk, deep: 1.6, load: 0.6, wet: 0.9 }).glaze({ shapes: fan, bare: [body], tint: TINT.dusk, load: 0.4, wet: 0.7 });
  s.glaze({ shapes: [body], tint: TINT.sand, open: 1.2, load: 0.5, loose: 0.5 }).glaze({ shapes: [body], bare: [skull], tint: TINT.sienna, deep: 2.6, load: 0.75, wet: 0.8 });
  s.glaze({ shapes: [curve(at([[-5.0, 2.6], [-3, 4.6], [0, 5.6], [3, 4.8], [5.2, 2.6], [5.0, 5.4], [2.6, 6.8], [0, 7.0], [-2.8, 6.4], [-5.0, 4.6]]), true)], bare: [skull], tint: TINT.umber, load: 0.55, wet: 1, loose: 0.9 });
  s.glaze({ shapes: [skull], bare: disc, tint: TINT.sienna, load: 0.95, open: 0.8, wet: 0.4 }).glaze({ shapes: [skull], bare: disc, tint: TINT.umber, load: 0.7, wet: 0.6 }).glaze({ shapes: disc, bare: [...eyes, bill], tint: TINT.sand, load: 0.34, open: 0.5, wet: 0.8 }).glaze({ shapes: disc, bare: [bill], tint: TINT.umber, deep: 1.4, load: 0.6, wet: 0.8 });
  s.glaze({ shapes: eyes, bare: gleams, tint: TINT.umber, load: 1.9, loose: 0 }).glaze({ shapes: [bill], tint: TINT.sand, load: 1.1, loose: 0.1 });
  return s.done();
}

/** One feather, root at 0,0, tip up. No hard edge anywhere: the rim ends in down, which is what keeps it quiet. */
function vane(s: Sketch, at: (p: readonly XY[]) => XY[], l: number, w: number, blunt: number, bars: XY[][], n: number): XY[] {
  const half = (u: number, k: number): XY => { const t = u < 0.78 ? 0.45 + 0.55 * Math.min(1, u / 0.45) : blunt * Math.sqrt(Math.max(0, 1 - ((u - 0.78) / 0.22) ** 2.4)); return [k * w * t, -l * u]; };
  const us = Array.from({ length: 22 }, (_, i) => i / 21), side = (k: number) => us.map((u) => half(u, k)), shape = at([...side(-1), ...side(1).reverse()]);
  s.over(shape);
  s.line(at([[0, 0], [0.04, -l * 0.5], [0, -l * 0.97]]), [0.12, 0.08, 0.02]);
  s.line(at(side(-1)), [0.02, 0.10, 0.14], { raw: true }); s.line(at(side(1)), [0.02, 0.14, 0.18], { raw: true });
  // Barbs run out and forward; past the edge they are only fringe.
  const step = 0.42 / l;
  for (let u = 0.12; u < 0.99; u += step) for (const k of [-1, 1]) {
    const [x, y] = half(Math.min(0.995, u + 0.05), k), bar = Math.sin((u * n + 0.12) * Math.PI * 2) > 0.15 && u > 0.1;
    if (bar) { s.line(at([[0.06 * k, -l * u], [x * 0.55, (y - l * u) / 2 - 0.08], [x * 0.94, y]]), [0.16, 0.2, 0.08]); s.line(at([[0.06 * k, -l * (u + step * 0.5)], [x * 0.94, y - l * step * 0.5]]), 0.12); }
    if (u > 0.3) s.line(at([[x * 0.86, y + 0.02], [x * 1.03, y - 0.18], [x * 1.08, y - 0.40]]), 0, { ink: 'graphite' });
  }
  for (let i = 0; i < 9; i++) { const k = i / 8 * 2 - 1, y = -l * (1 - 0.06 * k * k); s.line(at([[k * w * 0.62, y + 0.2], [k * w * 0.70, y - 0.1], [k * w * 0.67, y - 0.36]]), 0, { ink: 'graphite' }); }
  for (let i = 0; i < n; i++) { const a = (i + 0.02) / n, b = Math.min(0.97, a + 0.34 / n); if (a > 0.08) bars.push(at([half(a, -0.96), half(b, -0.96), [0, -l * (b + 0.02)], half(b, 0.96), half(a, 0.96), [0, -l * (a + 0.02)]])); }
  return shape;
}

/** The underside of a wing in its own axes: shoulder at 0,0, the wing going out along +x, y down. */
function wing(s: Sketch, at: (p: readonly XY[]) => XY[], bars: XY[][]): { shape: XY[]; lining: XY[] } {
  // The arm goes up to the wrist and out; the hand opens, and every long feather has air round its tip.
  const arm = curve([[0.2, 0.4], [4.0, -2.4], [8.4, -4.6], [11.2, -5.4], [14.0, -5.5], [16.6, -4.9]], false, 0.1), on = (u: number) => arm[Math.round(u * (arm.length - 1))]!;
  // tip: length and direction, 0 = straight down, + outwards.
  const feathers: [u: number, l: number, a: number, w: number][] = [];
  for (let i = 0; i < 9; i++) feathers.push([0.10 + i * 0.066, 9.8 + i * 0.12, 0.04 + i * 0.036, 1.12]);
  for (let i = 0; i < 9; i++) feathers.push([0.68 + i * 0.038, 10.6 + 2.5 * Math.sin((i + 1) / 9 * 2.3), 0.42 + i * 0.148, 0.98 - i * 0.022]);
  const shapes = feathers.map(([u, l, a, w], i) => { const [x, y] = on(u), f = placer(x, y, Math.PI - a); return vane(s, (q) => at(f(q)), l, w, i > 14 ? 0.8 : 1, bars, i > 8 ? 5 : 4); });
  // Lining: soft rows from the front edge down over the roots of the long feathers.
  const n = arm.length, off = (i: number, d: number): XY => { const a = arm[Math.max(0, i - 6)]!, b = arm[Math.min(n - 1, i + 6)]!, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [arm[i]![0] - dy / l * d, arm[i]![1] + dx / l * d]; };
  const deep = (u: number) => 1.0 + 3.7 * Math.sin(Math.PI * Math.min(1, 0.25 + u * 0.72)), idx = Array.from({ length: 26 }, (_, i) => Math.round(i / 25 * (n - 1)));
  const lining = at([...idx.map((i) => off(i, -0.75 + 0.4 * (i / n) ** 4)), ...idx.slice().reverse().map((i) => off(i, deep(i / n)))]);
  s.over(lining);
  for (const [r, c] of [[1.0, 17], [0.72, 19], [0.45, 21]] as const) for (let j = 0; j < c; j++) {
    const u0 = (j + 0.1 * (r * 10 % 3)) / c, u1 = Math.min(1, u0 + 1.15 / c), um = (u0 + u1) / 2, q = (u: number, k: number) => off(Math.round(Math.min(1, u) * (n - 1)), deep(u) * k);
    s.line(at([q(u0, r - 0.2), q(u0 + 0.1 / c, r - 0.04), q(um, r + 0.06), q(u1 - 0.1 / c, r - 0.04), q(u1, r - 0.2)]), [0, 0.1, 0.12, 0.1, 0]);
    if (j % 2 === 0) s.line(at([q(um, r - 0.24), q(um, r - 0.08), q(um, r)]), [0.02, 0.24, 0.04]);
    for (const k of [-0.25, 0.1, 0.35]) s.line(at([q(um + k / c, r), q(um + k / c, r + 0.10)]), 0.02);
  }
  const front = at(idx.map((i) => off(i, -0.75 + 0.4 * (i / n) ** 4))), up = front[0]![0] < front.at(-1)![0] ? 1 : -1;
  s.tufts(front, up === 1 ? -1 : 1, { len: 1.5, lift: 0.2, p: 0.16 });
  const [tx, ty] = feathers.at(-1)!, tip = placer(...(on(tx) as [number, number]), Math.PI - feathers.at(-1)![2]);
  // The comb along the outermost feather: it breaks the air before the wing meets it.
  for (let i = 2; i < 26; i++) { const y = -ty * i / 27; s.line(at(tip([[-0.80, y], [-1.02, y - 0.10], [-1.22, y - 0.34]])), [0.12, 0.08, 0]); }
  s.hatch(lining, { angle: 0.35 * up, gap: 0.25, p: 0, tone: (x, y) => (inside(lining, x, y - 1.9) ? 0 : 0.55) });
  // One mask for the whole wing: roots, lining and every tip.
  const rim = [...lining.slice(0, 26), ...shapes.slice().reverse().flatMap((q) => q.slice(12, 32)), lining.at(-1)!];
  return { shape: rim, lining };
}

/** Round as a plate, two dark wells, a small hooked bill half buried between them. */
function head(s: Sketch, at: (p: readonly XY[]) => XY[], lean: number): { skull: XY[]; disc: XY[][]; eyes: XY[][]; gleams: XY[][]; bill: XY[] } {
  const P = (...p: XY[]) => at(p.map(([u, v]): XY => [u * 1.08 + 0.2, v * 1.08 - 0.9]));
  const skull = curve(P([-5.2, 0.8], [-5.1, -2.0], [-3.8, -4.4], [-1.5, -5.6], [1.5, -5.6], [3.8, -4.4], [5.1, -2.0], [5.2, 0.8], [4.4, 3.4], [2.4, 5.0], [0, 5.5], [-2.4, 5.0], [-4.4, 3.4]), true);
  s.over(skull); s.tufts(skull, -1, { len: 1.5, lift: 0.18, p: 0.1 });
  const [ox, oy] = P([0, -0.2])[0]!, up = lean - Math.PI / 2;
  s.pelt(skull, { gap: 0.46, len: 0.55, flow: (x, y) => Math.atan2(y - oy, x - ox), p: 0.18, tone: (x, y) => (inside(skull, ox + (x - ox) * 1.13, oy + (y - oy) * 1.13) ? 0.8 : 0) });
  // Each half of the face is a shallow dish of its own, meeting over the bill.
  const half = (k: number): XY[] => { const q = P([k * 0.1, -2.5], [k * 0.9, -3.7], [k * 2.4, -3.9], [k * 3.8, -2.7], [k * 4.4, -0.6], [k * 4.2, 1.6], [k * 3.0, 3.4], [k * 1.3, 4.2], [k * 0.1, 4.2], [k * 0.5, 2.4], [k * 0.45, 0.4]); return curve(k > 0 ? q : q.reverse(), true); };
  const disc = [half(-1), half(1)], eyes: XY[][] = [], gleams: XY[][] = [];
  for (const q of disc) s.over(q);
  for (const [i, k] of [-1, 1].entries()) {
    const q = disc[i]!, [ex, ey] = P([k * 1.95, -0.35])[0]!;
    // The rim: a ring of short, dense, dark feathers.
    for (let j = 0; j < q.length - 1; j += 1) { const [x, y] = q[j]!, a = Math.atan2(y - ey, x - ex), [px] = [Math.abs((x - ox) * Math.cos(lean) + (y - oy) * Math.sin(lean))]; if (px < 0.9 && y > ey - 2) continue; s.line([[x - Math.cos(a) * 0.12, y - Math.sin(a) * 0.12], [x + Math.cos(a + 0.4) * 0.25, y + Math.sin(a + 0.4) * 0.25], [x + Math.cos(a + 0.8) * 0.55, y + Math.sin(a + 0.8) * 0.55]], [0.3, 0.3, 0.05]); }
    // Fine rays from the eye, and three faint rings where they darken.
    for (let j = 0; j < 46; j++) { const a = j / 46 * 6.283, r1 = 1.75 + 0.5 * Math.sin(j * 2.3), r2 = r1 + 0.8 + 0.5 * Math.sin(j * 1.7); const p = (r: number): XY => [ex + Math.cos(a) * r, ey + Math.sin(a) * r]; if (inside(q, ...p(r2))) s.line([p(r1), p((r1 + r2) / 2), p(r2)], [0, 0.05, 0]); }
    for (const r of [2.2, 2.9, 3.5]) { let run: XY[] = []; const end = () => { if (run.length > 3) s.line(run, [0, 0.03, 0]); run = []; }; for (let j = 0; j <= 60; j++) { const a = j / 60 * 6.283 + 0.4, p: XY = [ex + Math.cos(a) * r, ey + Math.sin(a) * r]; if (inside(q, ...p) && j % 11 < 8) run.push(p); else end(); } end(); }
    const eye = curve(P([k * 1.95 - 1.12, -0.3], [k * 1.95 - 0.85, -1.05], [k * 1.95, -1.4], [k * 1.95 + 0.85, -1.05], [k * 1.95 + 1.12, -0.3], [k * 1.95 + 0.8, 0.5], [k * 1.95, 0.8], [k * 1.95 - 0.8, 0.5]), true, 0.2);
    eyes.push(eye); s.over(eye); s.hatch(eye, { angle: 0.5, gap: 0.10, p: 0.55, layer: 'contour', wobble: 0 }); s.edge(eye, -1, { raw: true, base: 0.3, weight: 0.2, search: false });
    const gleam = curve(P([k * 1.95 - 0.62, -0.62], [k * 1.95 - 0.42, -0.98], [k * 1.95 - 0.02, -1.0], [k * 1.95 - 0.12, -0.6], [k * 1.95 - 0.42, -0.42]), true, 0.1);
    s.over(gleam); gleams.push(gleam);
    // The lid lies low over it and gives it its look.
    s.line(P([k * 0.75, 0.2], [k * 0.95, -1.0], [k * 1.95, -1.7], [k * 2.95, -1.25], [k * 3.3, -0.2]), [0.05, 0.3, 0.34, 0.26, 0.04]);
    // A pale brow, whiskers down to the bill.
    for (const d of [0, 1, 2, 3, 4]) s.line(P([k * (0.35 + d * 0.06), -0.6 + d * 0.5], [k * (0.7 + d * 0.05), 0.5 + d * 0.5], [k * (0.75 + d * 0.02), 1.6 + d * 0.42]), [0.02, 0.06, 0]);
    for (const d of [0, 1, 2]) s.line(P([k * (0.28 + d * 0.2), -2.4 - d * 0.25], [k * (0.7 + d * 0.3), -2.9 - d * 0.22], [k * (1.5 + d * 0.3), -3.1 - d * 0.14]), 0.02);
  }
  const bill = s.form(P([-0.52, 0.5], [-0.3, -0.4], [0, -0.75], [0.3, -0.4], [0.52, 0.5], [0.42, 1.5], [0.06, 2.35], [-0.36, 1.5]), { base: 0.14, weight: 0.4 });
  s.line(P([0.06, -0.5], [0.12, 0.6], [0.06, 2.0]), 0.06); s.hatch(bill, { angle: up, gap: 0.15, p: 0.05, tone: (x, y) => (inside(bill, x + 0.35, y) ? 0 : 1) });
  s.line(P([-0.9, 2.7], [0, 3.1], [0.9, 2.7]), [0, 0.06, 0]);
  return { skull, disc, eyes, gleams, bill };
}
