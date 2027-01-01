import type { XY } from '../pencil';
import { TINT } from '../glaze';
import { curve, inside, placer, Sketch, type Drawn } from '../sketch';

/** A deep-sea anglerfish hanging still behind its own lamp. Paper left dry around the lure is the only light there is. About 54 x 42 units. */
export function anglerfish(): Drawn {
  const s = new Sketch(127), lure: XY = [7.0, 7.2];
  // Soft fins far back: rays with a little slack skin between them.
  const tail = fan(s, [[42.2, 23.0], [42.8, 25.2], [42.2, 27.6]], [[50.4, 16.6], [52.6, 18.8], [53.6, 21.6], [54.0, 24.6], [53.8, 27.6], [52.8, 30.4], [50.6, 32.8]], 0.5);
  const dorsal = fan(s, [[33.8, 14.0], [36.6, 16.4], [39.2, 19.6]], [[36.6, 8.6], [39.2, 8.9], [41.4, 10.2], [43.2, 12.2], [44.2, 14.6], [44.4, 17.2]], 0.36);
  const anal = fan(s, [[39.6, 30.4], [37.6, 32.6], [35.2, 34.6]], [[45.0, 33.4], [44.2, 35.8], [42.4, 37.8], [40.2, 39.0]], 0.5);

  const body: XY[] = [
    [13.0, 17.2], [13.5, 15.2], [15.6, 13.2], [19.2, 11.4], [24.2, 10.7], [29.6, 11.7], [34.2, 14.4], [37.8, 18.4], [40.4, 21.9], [42.9, 23.2],
    [43.2, 27.2], [40.8, 28.6], [38.0, 32.0], [34.2, 35.6], [29.4, 38.0], [24.0, 38.9], [18.4, 38.0], [13.4, 35.6], [9.2, 32.0], [6.5, 27.8], [5.5, 24.6], [5.2, 22.5], [6.2, 22.0], [9.6, 21.4],
  ];
  const shape = curve(body, true);
  s.over(shape);
  s.edge(body.slice(0, 10), -1, { search: false }); s.edge(body.slice(10, 22), -1, { weight: 0.5 });
  // The gape: palate and far cheek lie in the dark between the lips.
  const upper: XY[] = [[12.9, 17.2], [14.2, 19.8], [16.4, 22.8], [19.0, 25.6], [21.6, 28.6]], lower: XY[] = [[21.6, 28.6], [19.4, 31.0], [15.8, 31.7], [11.8, 30.2], [8.4, 26.8], [6.3, 22.4]];
  const gape = curve([...upper, ...lower.slice(1), [8.0, 22.4], [10.4, 21.2], [12.2, 19.0]], true);
  s.over(gape);
  s.hatch(gape, { angle: 0.95, gap: 0.2, p: 0.12, bow: 0.5, tone: (x) => Math.min(1, (x - 7.0) / 5) });
  s.hatch(gape, { angle: -0.35, gap: 0.22, p: 0.12, tone: (x) => (x - 11.5) / 5 });
  s.edge(upper, 1, { base: 0.24, weight: 0.2, search: false }); s.edge(lower.slice().reverse(), -1, { base: 0.2, weight: 0.3, search: false });
  s.line([[6.4, 22.4], [8.0, 22.5], [10.4, 21.3], [12.2, 19.0], [12.9, 17.2]], [0.02, 0.1, 0.05]);
  const teeth = jaws(s, upper, lower);
  // Lips, and loose skin in the corner of the mouth.
  s.line([[14.0, 17.0], [15.5, 19.6], [17.8, 22.5], [20.6, 25.1], [23.0, 27.4], [23.4, 29.0]], [0.04, 0.16, 0.1, 0.18, 0.08]);
  s.line([[23.4, 29.4], [21.6, 32.2], [17.6, 33.5], [13.2, 32.6], [9.0, 29.6], [6.4, 25.6]], [0.1, 0.22, 0.12, 0.1, 0.02]);
  for (const d of [0, 1, 2]) s.line([[23.9 + d * 0.8, 25.9 - d * 0.3], [24.8 + d * 0.9, 28.3], [24.3 + d * 1.0, 30.7 + d * 0.3]], [0, 0.14 - d * 0.03, 0]);

  // It turns away from its lamp: round, soft and nearly black at the back.
  const dark = (x: number, y: number) => Math.max(0, (Math.hypot(x - lure[0], (y - lure[1]) * 0.9) - 17) / 18), skin = (x: number, y: number) => !inside(gape, x, y);
  const flow = (x: number, y: number) => Math.atan2(x - 29, -(y - 25) * 1.1) + 0.0;
  s.hatch(shape, { angle: -0.62, gap: 0.26, p: 0.03, bow: -1.4, tone: (x, y) => (skin(x, y) ? dark(x, y) * 1.15 : 0) });
  s.hatch(shape, { angle: 0.5, gap: 0.27, p: 0.05, bow: 1.2, tone: (x, y) => (skin(x, y) ? (dark(x, y) - 0.5) * 1.5 : 0) });
  s.hatch(shape, { angle: -1.3, gap: 0.3, p: 0.04, bow: 0.8, tone: (x, y) => (skin(x, y) ? (y - 31 + Math.abs(x - 24) * 0.1) / 6 : 0) });
  s.pelt(shape, { gap: 0.62, len: 0.34, flow, p: 0.06, tone: (x, y) => (skin(x, y) ? 0.42 - dark(x, y) * 0.2 : 0) });
  // Creases where the skin is a size too large.
  for (const [a, b, c] of [[[26.6, 13.2], [28.2, 16.6], [28.0, 20.2]], [[31.6, 15.2], [33.0, 18.6], [32.6, 22.4]], [[36.2, 19.6], [37.2, 22.4], [36.8, 25.2]], [[39.4, 22.4], [40.0, 24.6], [39.6, 27.0]], [[17.4, 36.4], [21.2, 37.0], [25.0, 36.5]], [[22.6, 34.3], [26.0, 33.8], [29.0, 32.2]]] as [XY, XY, XY][]) s.line([a, b, c], [0, 0.16, 0]);
  // Small feelers stand along the jaw and over the eye: the whole skin listens.
  for (const [x, y] of [[9.2, 31.0], [11.6, 33.2], [14.6, 34.9], [18.2, 35.8], [25.6, 19.4], [23.4, 21.6], [27.2, 23.2], [24.0, 15.2], [29.4, 27.0], [26.4, 30.2]] as const) { s.line([[x + 0.1, y], [x - 0.35, y + 0.35], [x - 0.95, y + 0.45]], [0.2, 0.1, 0]); s.line([[x + 0.05, y - 0.32], [x + 0.35, y], [x + 0.05, y + 0.32]], 0.06); }
  const eye = sight(s, placer(20.6, 17.0, -0.2, 1));
  const pec = fan(s, [[28.6, 25.2], [29.4, 27.0], [28.8, 28.9]], [[33.6, 23.6], [35.2, 25.2], [35.7, 27.2], [35.2, 29.3], [33.8, 31.0]], 0.24);

  // The rod stands between the eyes and carries the lamp out in front of the mouth.
  const rod = s.limb([[17.4, 13.2, 0.62], [17.3, 10.0, 0.42], [15.6, 6.4, 0.34], [12.2, 4.0, 0.29], [9.2, 4.0, 0.27], [7.5, 5.3, 0.30]], { weight: 0.3, base: 0.12, from: [0.08, 0.08] }).shape;
  for (let i = 0; i < 9; i++) { const [x, y] = curve([[17.3, 10.0], [15.6, 6.4], [12.2, 4.0], [9.2, 4.0]], false, 0.5)[i * 2 + 1]!; s.line([[x - 0.2, y - 0.2], [x + 0.2, y + 0.2]], 0.06); }
  const L = placer(lure[0], lure[1], 0.25, 1), bulb = s.form(L([[-0.5, -1.9], [0.5, -1.9], [1.5, -0.9], [1.75, 0.5], [1.05, 1.7], [0, 2.1], [-1.05, 1.7], [-1.75, 0.5], [-1.5, -0.9]]), { base: 0.1, weight: 0.3, search: false });
  const core = curve(L([[0, -1.0], [0.85, -0.3], [0.9, 0.7], [0, 1.3], [-0.9, 0.7], [-0.85, -0.3]]), true, 0.2);
  s.line(core, 0.0, { raw: true, ink: 'graphite' });
  s.line(L([[0, 2.1], [0.12, 2.6], [-0.15, 3.1]]), [0.2, 0.1, 0]); for (const k of [-1, 1]) s.line(L([[k * 0.55, 1.95], [k * 0.95, 2.5], [k * 0.8, 3.1]]), [0.14, 0.06, 0]);
  s.line(L([[-0.45, -1.85], [0, -1.6], [0.45, -1.85]]), 0.16); s.line(L([[1.3, 0.9], [0.75, 1.55], [0.1, 1.8]]), [0, 0.14, 0]);
  // Snow that sinks from above shows only near the light.
  for (let i = 0; i < 30; i++) { const a = i * 2.399, r = 3.4 + (i * 0.37) % 7.4, x = lure[0] + Math.cos(a) * r, y = lure[1] + Math.sin(a) * r * 0.92; if (!inside(shape, x, y) && !inside(rod, x, y)) s.line([[x, y], [x + 0.12, y + 0.1], [x + 0.04, y + 0.24]], 0.12 - r * 0.008, { ink: 'graphite' }); }

  const fins = [tail, dorsal, anal], all = [shape, ...fins, rod, bulb], round = (r: number, k = 0): XY[] => curve(Array.from({ length: 9 }, (_, i): XY => { const a = i / 9 * 6.283, q = r * (1 + 0.07 * Math.sin(i * 2.3 + k)); return [lure[0] + Math.cos(a) * q, lure[1] + Math.sin(a) * q]; }), true);
  const water = (k: number): XY[] => curve(([[1.5, 2], [10, -0.5], [22, 0.6], [34, 1.4], [46, 4], [53.5, 11], [55.5, 22], [55, 33], [49, 39.6], [38, 42.4], [25, 43.2], [12, 41], [4, 34], [0.2, 24], [-0.6, 11]] as const).map(([x, y]): XY => [27 + (x - 27) * k, 21 + (y - 21) * k]), true);
  s.glaze({ shapes: [round(9.0)], bare: [round(2.6, 2), ...all], tint: TINT.glow, load: 0.5, wet: 1, loose: 0.6 }).glaze({ shapes: [round(5.4, 1)], bare: [round(2.6, 2), ...all], tint: TINT.glow, load: 0.5, wet: 1, loose: 0.6 });
  s.glaze({ shapes: [water(1)], bare: [round(6.6), ...all], tint: TINT.slate, load: 0.62, wet: 1, loose: 1.2 });
  s.glaze({ shapes: [water(0.95)], bare: [round(10.5, 1), shape, rod, bulb], tint: TINT.night, load: 0.55, wet: 1, loose: 1.0 });
  s.glaze({ shapes: [curve([[26, 33], [44, 31], [50, 34], [46, 39], [36, 42], [22, 42.4], [9, 38], [5, 32], [12, 36]], true)], bare: [shape], tint: TINT.night, load: 0.6, wet: 1, loose: 1.0 });
  s.glaze({ shapes: fins, bare: [shape], tint: TINT.dusk, load: 0.55, wet: 0.5 });
  s.glaze({ shapes: [shape, rod], bare: [...teeth, eye], tint: TINT.umber, load: 1.15, open: 1.3, loose: 0.3, wet: 0.5 }).glaze({ shapes: [shape], bare: [gape, eye], tint: TINT.dusk, load: 0.55, wet: 0.9, loose: 0.8, open: 2.2 });
  s.glaze({ shapes: [shape], bare: [gape, eye], tint: TINT.dusk, deep: 3.4, load: 1.25, wet: 1 }).glaze({ shapes: [shape], bare: [gape, eye, pec], tint: TINT.night, deep: 3.4, load: 0.8, wet: 1, loose: 1.0 });
  s.glaze({ shapes: [pec], tint: TINT.dusk, load: 0.6, deep: 0.8 });
  s.glaze({ shapes: [gape], bare: teeth, tint: TINT.dusk, load: 1.3, loose: 0.1, wet: 0.4 }).glaze({ shapes: [gape], bare: teeth, tint: TINT.night, load: 1.2, loose: 0.1, wet: 0.6 });
  s.glaze({ shapes: [bulb], bare: [core], tint: TINT.glow, load: 1.5, loose: 0.1, wet: 0.7 }).glaze({ shapes: [eye], tint: TINT.sea, load: 0.5, loose: 0 });
  return s.done();
}

/** Long and thin as needles, no two alike, all leaning inwards: what comes in does not go out. Returns what stays white: a little more than the lines hold. */
function jaws(s: Sketch, upper: readonly XY[], lower: readonly XY[]): XY[][] {
  const out: XY[][] = [], row = (lip: readonly XY[], sizes: readonly number[], side: 1 | -1) => {
    const p = curve(lip, false, 0.1);
    sizes.forEach((l, i) => {
      const k = Math.round((0.05 + i / sizes.length * 0.84) * (p.length - 1)), a = p[Math.max(0, k - 5)]!, b = p[Math.min(p.length - 1, k + 5)]!, dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1, tx = dx / n, ty = dy / n, nx = -ty * side, ny = tx * side, [x, y] = p[k]!;
      const tooth = (w: number, h: number) => curve(([[-w, -0.15], [-w * 0.45 + l * 0.02, h * 0.5], [l * 0.16, h], [w * 0.75 + l * 0.10, h * 0.5], [w, -0.15]] as XY[]).map(([u, v]): XY => [x + tx * u + nx * v, y + ty * u + ny * v]), false, 0.12), w = 0.24 + l * 0.075, q = tooth(w, l);
      s.over(q); s.line(q, [0.12, 0.08, 0.02, 0.18, 0.2], { raw: true, layer: 'contour' }); s.line([q[q.length - 3]!, [x + tx * w * 0.4 + nx * l * 0.3, y + ty * w * 0.4 + ny * l * 0.3]], 0.04);
      out.push(tooth(w * 1.55, l * 1.12));
    });
  };
  row(upper, [3.4, 1.7, 4.5, 2.2, 3.4, 1.4, 2.2, 1.0], 1);
  row(lower.slice().reverse(), [3.0, 4.6, 2.0, 5.2, 2.4, 3.8, 1.6, 2.4, 1.0], -1);
  return out;
}

/** A fin: bare rays from a short root to their tips, and skin that hangs in between. slack 0..1. */
function fan(s: Sketch, root: readonly XY[], tips: readonly XY[], slack: number): XY[] {
  const r = curve(root, false, 0.1), foot = (i: number) => r[Math.round(i / (tips.length - 1) * (r.length - 1))]!, rim: XY[] = [];
  tips.forEach((t, i) => { const n = tips[i + 1]; rim.push(t); if (n) { const m: XY = [(t[0] + n[0]) / 2, (t[1] + n[1]) / 2], g = foot(i + 0.5); rim.push([m[0] + (g[0] - m[0]) * slack * 0.4, m[1] + (g[1] - m[1]) * slack * 0.4]); } });
  const edge = curve(rim, false, 0.25), shape = [...edge, ...r.slice().reverse()];
  s.over(shape);
  s.line(edge, [0.04, 0.1, 0.06, 0.12, 0.05], { raw: true, layer: 'contour' });
  tips.forEach((t, i) => {
    const f = foot(i), dx = t[0] - f[0], dy = t[1] - f[1], b = (i / (tips.length - 1) - 0.5) * 0.10, mid: XY = [f[0] + dx * 0.55 - dy * b, f[1] + dy * 0.55 + dx * b];
    for (const d of [-0.10, 0.10]) s.line([[f[0] + d, f[1] + d], [mid[0] + d, mid[1] + d], [t[0] + dx * 0.03, t[1] + dy * 0.03]], [0.14, 0.1, 0.04]);
    for (let k = 2; k < 8; k++) { const u = k / 8.5; s.line([[f[0] + dx * u - 0.16, f[1] + dy * u + 0.12], [f[0] + dx * u + 0.16, f[1] + dy * u - 0.12]], 0.03); }
  });
  return shape;
}

/** Hardly more than a bead: it only has to see that something has come. */
function sight(s: Sketch, at: (p: readonly XY[]) => XY[]): XY[] {
  const ring = (r: number, k = 1): XY[] => at([[0, -r], [r * 0.8, -r * 0.7 * k], [r, 0], [r * 0.75, r * 0.7], [0, r], [-r * 0.75, r * 0.7], [-r, 0], [-r * 0.8, -r * 0.7 * k]]);
  s.line([...ring(1.75), ring(1.75)[0]!], [0.04, 0.2, 0.05, 0.14]); s.line(ring(2.25).slice(0, 4), [0, 0.12, 0]);
  const eye = s.form(ring(1.05), { base: 0.26, weight: 0.3, search: false });
  s.blot(ring(0.52), 0.5); s.over(curve(at([[-0.42, -0.3], [-0.2, -0.5], [0.02, -0.3], [-0.2, -0.1]]), true, 0.1));
  return eye;
}
