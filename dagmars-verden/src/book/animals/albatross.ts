import type { XY } from '../pencil';
import { TINT } from '../glaze';
import { curve, Sketch, type Drawn } from '../sketch';

/** Gliding past just below us, banking on the wind. About 50 x 40 units. */
export function albatross(): Drawn {
  const s = new Sketch(47);
  const far = wing(s, [[27.8, 16.8], [31.2, 12.2], [35.2, 8.2], [40.0, 4.8], [45.8, 1.8], [52.0, 0.2]], [2.7, 2.35, 2.0, 1.65, 1.1, 0.1], -1);
  // Tail, back, breast: one long spindle.
  const fan: XY[] = [[19.2, 13.9], [15.6, 12.2], [12.0, 10.9], [11.0, 11.6], [11.2, 13.0], [12.2, 14.2], [15.4, 15.4], [19.0, 16.6]];
  const tail = s.form(fan, { base: 0.06 });
  for (const [x, y] of [[11.4, 11.4], [11.3, 12.4], [11.8, 13.5]] as const) s.line([[18.4, 14.4 + (y - 12) * 0.5], [15, 13.5 + (y - 12) * 0.8], [x, y]], [0.02, 0.1, 0.05]);
  const trunk: XY[] = [[18.4, 13.6], [22.0, 14.4], [26.0, 15.4], [30.0, 16.6], [33.6, 18.2], [36.0, 20.4], [36.2, 23.2], [33.8, 24.9], [30.0, 24.8], [26.0, 23.2], [22.0, 20.4], [18.6, 17.2], [17.2, 15.0]];
  const body = curve(trunk, true);
  s.over(body);
  s.edge(trunk.slice(0, 6), -1, { taper: 0.04 }); s.edge(trunk.slice(6), -1, { weight: 0.5, taper: 0.05 });
  s.hatch(body, { angle: 0.52, gap: 0.24, p: 0, bow: 0.9, tone: (x, y) => Math.max(0, (y - 9.6 - x * 0.40) / 3.6) });
  s.hatch(body, { angle: -0.9, gap: 0.27, p: 0, bow: 0.4, tone: (x, y) => Math.max(0, (y - 10.6 - x * 0.40) / 3.4) });
  s.hatch(body, { angle: 0.35, gap: 0.3, p: 0, tone: (x, y) => (x < 25 ? Math.max(0, (y - 5.2 - x * 0.40) / 9) : 0) });
  const [skull, bill] = head(s);
  const near = wing(s, [[26.4, 17.8], [22.4, 22.6], [18.0, 27.0], [13.0, 30.6], [6.6, 33.8], [-0.4, 36.0]], [2.9, 2.55, 2.15, 1.75, 1.15, 0.1], 1);
  // The sea far below: long swells, broken where the light lies on them.
  const swell = (x: number, y: number, w: number, p: number) => s.line(Array.from({ length: 9 }, (_, i): XY => [x + w * i / 8, y - 0.34 * Math.abs(Math.sin(i * 1.3 + x)) + 0.05 * i]), [0, p, 0.02, p * 0.8, 0]);
  swell(20, 37.6, 9, 0.08); swell(33, 36.9, 13, 0.1); swell(24.5, 39.2, 15, 0.12); swell(43, 38.9, 8, 0.06); swell(17, 40.7, 8, 0.1); swell(29, 41.2, 17, 0.12);
  const bird = [far.shape, body, tail, skull, bill, near.shape], band = (x0: number, x1: number, y: number, h: number): XY[] => curve([[x0, y], [x0 + (x1 - x0) * 0.3, y - h * 0.8], [x0 + (x1 - x0) * 0.65, y - h * 0.4], [x1, y - h * 0.1], [x0 + (x1 - x0) * 0.72, y + h * 0.7], [x0 + (x1 - x0) * 0.35, y + h * 0.4]], true);
  s.glaze({ shapes: [curve([[7, 21], [8, 13], [15, 7], [22, 8], [28, 4], [36, 3], [45, 8], [50, 10], [47, 17], [49, 23], [43, 28], [35, 28], [27, 31], [20, 31], [15, 26]], true)], bare: bird, tint: TINT.mist, load: 0.75, wet: 1, loose: 1.6 });
  s.glaze({ shapes: [band(15, 48, 38.0, 1.5), band(19, 51, 40.6, 1.7)], tint: TINT.sea, load: 0.6, wet: 0.5, loose: 0.8, open: 0.5 });
  s.glaze({ shapes: [band(22, 39, 39.0, 0.7), band(31, 50, 41.3, 0.8), band(16, 27, 41.2, 0.5)], tint: TINT.sea, load: 0.8, wet: 0.3, loose: 0.5 });
  s.glaze({ shapes: [body, tail, skull], tint: TINT.slate, deep: 2.6, load: 0.55, wet: 0.9 }).glaze({ shapes: [far.shape, near.shape], tint: TINT.slate, load: 0.45, open: 0.8, wet: 0.6 });
  s.glaze({ shapes: [far.tip, near.tip], tint: TINT.slate, load: 1.1, wet: 0.7, loose: 0.3 }).glaze({ shapes: [near.shape, body], tint: TINT.dusk, deep: 1.1, load: 0.45, wet: 0.6 });
  s.glaze({ shapes: [bill], tint: TINT.rose, load: 0.8, open: 0.35 }).glaze({ shapes: [bill], tint: TINT.sand, deep: 0.9, load: 0.8 });
  return s.done();
}

/** lead: the leading edge from shoulder to tip. chord: half widths. side 1: the wing on the left of the picture. */
function wing(s: Sketch, lead: XY[], chord: number[], side: 1 | -1): { shape: XY[]; tip: XY[] } {
  const wing = s.limb(lead.map(([x, y], i) => [x, y, chord[i]!] as const), { weight: 0, base: 0 });
  // The front edge is thick and rounded, with the wrist showing as a soft corner; the back edge is cut by feathers.
  const front = side === 1 ? -1 : 1;
  const n = 32, fr = (u: number) => wing.at(u, front), bk = (u: number) => wing.at(u, -front), mix = (u: number, k: number): XY => { const a = fr(u), b = bk(u); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; };
  s.over(wing.shape);
  s.edge(Array.from({ length: 60 }, (_, i) => fr(i / 59)), side === 1 ? -1 : 1, { raw: true, weight: 0.3, base: 0.24, taper: 0.05 });
  s.line(Array.from({ length: 30 }, (_, i) => mix(0.05 + i / 29 * 0.93, 0.16)), 0.02, { raw: true });
  // Flight feathers: short and square near the body, long and swept towards the tip.
  const swept = (u: number) => (u > 0.45 ? (u - 0.45) * 0.42 : 0), rag: XY[] = [];
  for (let i = 0; i < n; i++) {
    const u = 0.08 + i / (n - 1) * 0.9, root = Math.max(0, u - swept(u)), tip = mix(u, 1.0 + 0.05 * (1 - u));
    rag.push(tip, mix(Math.min(1, u + 0.55 / n), 0.955));
    s.line([mix(root, 0.5), mix((root + u) / 2 + 0.004, 0.74), mix(Math.min(1, u + 0.5 / n), 0.95)], [0.01, 0.07, 0.09]);
  }
  s.line(rag, [0.02, 0.2, 0.22, 0.2, 0.06]);
  // Coverts: two rows of small scales.
  for (const [k, count, d] of [[0.28, 30, 0.10], [0.44, 26, 0.12]] as const) for (let i = 0; i < count; i++) { const u = 0.06 + i / count * 0.72, w = 0.72 / count; s.line([mix(u, k), mix(u + w * 0.55, k + d), mix(u + w, k)], 0.02); }
  // Dark towards the tip, as on the living bird.
  const c = lead[lead.length - 1]!, o = lead[0]!, dx = c[0] - o[0], dy = c[1] - o[1], l = dx * dx + dy * dy, along = (x: number, y: number) => ((x - o[0]) * dx + (y - o[1]) * dy) / l;
  s.hatch(wing.shape, { angle: side === 1 ? 0.95 : 0.75, gap: 0.21, p: 0, tone: (x, y) => Math.max(0, (along(x, y) - 0.06) * 0.95) });
  s.hatch(wing.shape, { angle: side === 1 ? 0.45 : 1.2, gap: 0.24, p: 0.02, tone: (x, y) => Math.max(0, (along(x, y) - 0.5) * 1.8) });
  s.hatch(wing.shape, { angle: side === 1 ? -0.6 : 0.6, gap: 0.24, p: 0.03, tone: (x, y) => Math.max(0, (along(x, y) - 0.74) * 3.4) });
  const back = Array.from({ length: 30 }, (_, i) => mix(0.42 + i / 29 * 0.58, i < 12 ? 1 - i / 26 : 0.54));
  return { shape: wing.shape, tip: [...Array.from({ length: 30 }, (_, i) => fr(1 - i / 29 * 0.4)), ...back] };
}

function head(s: Sketch): [XY[], XY[]] {
  const skull: XY[] = [[32.48, 18.71], [33.52, 17.85], [35.24, 17.50], [36.96, 18.02], [38.33, 19.14], [38.93, 20.60], [38.68, 22.15], [37.47, 23.18], [35.75, 23.70], [33.86, 23.87], [32.14, 23.01], [31.62, 20.77]];
  const shape = curve(skull, true);
  // Long, heavy, hooked: nothing else at sea has that bill.
  const bill: XY[] = [[38.25, 20.00], [39.62, 20.51], [41.17, 21.55], [42.72, 22.58], [43.92, 23.27], [44.52, 24.13], [44.44, 25.16], [43.84, 24.81], [43.15, 24.56], [41.69, 24.21], [39.97, 23.61], [38.42, 22.75]];
  s.over(shape); s.edge(skull.slice(0, 7), -1, { base: 0.06, taper: 0.12 }); s.edge(skull.slice(6, 10), -1, { weight: 0.45, taper: 0.2 }); s.form(bill, { weight: 0.45, base: 0.12 });
  s.line([[38.76, 21.98], [40.31, 22.49], [42.03, 23.44], [43.58, 24.13]], [0.22, 0.12, 0.08]);
  s.line([[39.45, 21.03], [40.65, 21.63], [41.34, 22.15]], 0.08); s.blot([[39.79, 20.94], [40.40, 21.20], [40.22, 21.46], [39.71, 21.20]], 0.1);
  s.line([[42.72, 22.75], [42.98, 23.44], [42.80, 24.04]], 0.05); s.line([[38.68, 20.26], [39.02, 21.37], [38.68, 22.66]], 0.14);
  s.blot([[36.53, 20.08], [36.96, 19.74], [37.47, 19.91], [37.47, 20.43], [36.96, 20.60]], 0.34);
  s.hatch(curve([[35.32, 19.40], [36.70, 19.05], [38.25, 19.57], [38.07, 20.08], [36.87, 19.57], [35.84, 20.00]], true), { angle: 0.25, gap: 0.14, p: 0.1 });
  s.hatch(shape, { angle: 0.95, gap: 0.24, p: 0, bow: -0.3, tone: (x, y) => Math.max(0, (y - 21.2 - Math.abs(x - 35.6) * 0.1) / 1.8) });
  s.hatch(curve(bill, true), { angle: 0.5, gap: 0.2, p: 0, tone: (x, y) => (y - 21.3 - (x - 38.1) * 0.52 > 0.6 ? 0.9 : 0) });
  return [shape, curve(bill, true)];
}
