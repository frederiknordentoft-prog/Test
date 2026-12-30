import type { XY } from '../pencil';
import { TINT } from '../glaze';
import { curve, Sketch, type Drawn, type Joint } from '../sketch';

/** At rest on the sand, every arm with an errand of its own. About 44 x 42 units. */
export function octopus(): Drawn {
  const s = new Sketch(31);
  // Arms behind the body, furthest first. Each tapers all the way to nothing and curls at the end.
  const far1 = arm(s, [[19.6, 22.0, 1.8], [15.4, 21.4, 1.55], [10.8, 21.8, 1.25], [6.6, 20.0, 1.0], [4.4, 16.4, 0.78]], 1, 0.36, true);
  const far2 = arm(s, [[25.4, 21.0, 1.8], [29.6, 19.0, 1.5], [33.6, 17.2, 1.2], [37.0, 14.0, 0.95], [38.0, 9.8, 0.74]], -1, -0.38, true);
  const bag = mantle(s);
  const a = arm(s, [[18.0, 23.2, 2.1], [13.0, 24.4, 1.85], [8.0, 26.4, 1.5], [4.4, 29.8, 1.15], [3.8, 33.8, 0.86]], -1, -0.36);
  const b = arm(s, [[27.0, 22.6, 2.1], [31.4, 23.6, 1.8], [35.8, 25.4, 1.42], [40.2, 24.6, 1.08], [42.6, 21.4, 0.8]], 1, -0.4);
  const c = arm(s, [[20.0, 23.8, 2.2], [16.6, 27.6, 2.0], [14.2, 32.0, 1.6], [14.6, 36.4, 1.22], [17.8, 39.0, 0.92]], -1, -0.38);
  const d = arm(s, [[25.6, 23.6, 2.2], [28.4, 27.4, 1.95], [30.2, 31.6, 1.55], [33.6, 34.4, 1.2], [37.8, 34.2, 0.9]], 1, -0.38);
  const e = arm(s, [[22.8, 24.0, 2.2], [23.4, 28.4, 1.9], [22.8, 32.4, 1.55], [24.8, 36.0, 1.2], [28.4, 38.8, 0.92]], -1, -0.42);
  const lids = eyes(s);
  const near = [bag, a, b, c, d, e];
  s.glaze({ shapes: [curve([[1, 38.4], [9, 37.4], [20, 38.2], [32, 37.2], [43, 38.2], [36, 41.0], [22, 41.6], [8, 40.8]], true)], bare: near, tint: TINT.sea, load: 0.4, wet: 0.8, loose: 0.8 });
  s.glaze({ shapes: [far1, far2], tint: TINT.coral, load: 0.6, open: 0.4 }).glaze({ shapes: [far1, far2], tint: TINT.dusk, load: 0.55, wet: 0.7 });
  s.glaze({ shapes: near, bare: lids, tint: TINT.coral, open: 1.5, load: 0.6, loose: 0.6 });
  s.glaze({ shapes: near, bare: lids, tint: TINT.coral, deep: 3.2, load: 0.6, wet: 0.8, loose: 0.6 });
  s.glaze({ shapes: [bag], bare: lids, tint: TINT.dusk, deep: 2.6, load: 0.6, wet: 0.7 }).glaze({ shapes: [a, b, c, d, e], tint: TINT.dusk, deep: 0.8, load: 0.65, wet: 0.5 });
  return s.done();
}

function mantle(s: Sketch): XY[] {
  const bag: XY[] = [
    [17.4, 19.6], [15.4, 17.0], [12.4, 14.6], [9.4, 11.4], [8.0, 7.4], [9.4, 3.8], [13.0, 1.8], [17.4, 2.0], [21.6, 4.2], [24.8, 7.6], [26.6, 11.4], [27.0, 14.4],
    [28.4, 16.4], [29.0, 19.4], [28.2, 22.6], [25.2, 24.8], [20.8, 25.2], [17.4, 23.8], [16.6, 21.6],
  ];
  const shape = curve(bag, true);
  s.over(shape);
  s.edge(bag.slice(0, 12), -1, { weight: 0.5, taper: 0.03, base: 0.1 }); s.edge(bag.slice(11, 14), -1, { taper: 0.1 }); s.edge([...bag.slice(17), bag[0]!], -1, { taper: 0.1, base: 0.1 });
  // The form turns away from the light on the right and underneath; the lines run round it like the hoops of a barrel.
  const down = (x: number, y: number) => x * 0.62 + y * 0.78, sack = (x: number, y: number) => y < 17.4 - Math.max(0, 14 - x) * 0.2;
  s.hatch(shape, { angle: 0.92, gap: 0.24, p: 0, bow: -1.6, tone: (x, y) => (sack(x, y) ? Math.max(0, (Math.abs(x * 0.78 - y * 0.62 - 7.2) + x * 0.30 + y * 0.5 - 11.6) / 6) * (x * 0.78 - y * 0.62 > 7 ? 1 : 0.75) : 0) });
  s.hatch(shape, { angle: 0.2, gap: 0.26, p: 0, bow: 1.4, tone: (x, y) => (sack(x, y) ? Math.max(0, (down(x, y) - 22.6) / 6) : Math.max(0, (y - 21.4) / 4)) });
  s.hatch(shape, { angle: -0.62, gap: 0.27, p: 0, bow: 0.5, tone: (x, y) => (sack(x, y) ? Math.max(0, (down(x, y) - 26.6) / 5) : 0) });
  const warts: XY[] = [[12.2, 5.4], [15.0, 4.2], [18.0, 4.8], [11.0, 8.4], [13.8, 7.6], [16.6, 7.6], [19.6, 7.4], [12.6, 11.0], [15.6, 10.8], [18.6, 10.6], [21.4, 10.0], [16.4, 14.0], [19.4, 13.6], [22.4, 13.0]];
  warts.forEach(([x, y], i) => { const r = 0.3 + 0.14 * Math.sin(i * 2.3); s.line([[x - r, y], [x - r * 0.4, y + r * 0.8], [x + r * 0.8, y + r * 0.5], [x + r, y - r * 0.3]], 0.06); });
  for (const [x, y] of [[10.4, 6.4], [16.6, 3.2], [14.2, 13.0], [21.0, 16.2]] as const) s.line([[x, y], [x + 0.25, y + 0.2]], 0.12);
  return shape;
}

function eyes(s: Sketch): XY[][] {
  const lids: XY[][] = [];
  for (const [x, y, k] of [[19.0, 18.9, 1], [26.4, 17.9, -1]] as const) {
    const lid = curve([[x - 1.9, y + 0.5], [x - 1.2, y - 1.2], [x + 0.2, y - 1.7], [x + 1.5, y - 1.0], [x + 1.9, y + 0.6], [x + 0.9, y + 1.5], [x - 0.9, y + 1.5]], true);
    lids.push(lid); s.over(lid); s.edge(lid, -1, { raw: true, base: 0.16, weight: 0.25 });
    s.line([[x - 1.3, y + 0.2], [x - 0.2, y - 0.75], [x + 1.3, y + 0.1]], [0.05, 0.25, 0.05]);
    s.blot([[x - 0.95, y + 0.1], [x, y - 0.28], [x + 0.95, y + 0.1], [x + 0.9, y + 0.55], [x, y + 0.5], [x - 0.9, y + 0.55]], 0.35);
    s.line([[x - 1.5 * k, y + 2.0], [x, y + 2.3], [x + 1.4 * k, y + 1.9]], 0.03); s.line([[x - 1.9, y - 1.5], [x - 0.2, y - 2.5], [x + 1.7, y - 1.7]], 0.04);
  }
  s.line([[21.4, 17.0], [22.6, 16.4], [24.0, 16.7]], 0.03);
  return lids;
}

/** The last stretch rolls up by itself: turn is how sharply, radians a step, + clockwise. */
function curled(joints: Joint[], turn: number): Joint[] {
  const out = joints.slice(), a = joints.at(-2)!, b = joints.at(-1)!;
  let h = Math.atan2(b[1] - a[1], b[0] - a[0]) + turn, [x, y, w] = b, step = 1.7;
  for (let i = 0; i < 15; i++) { x += Math.cos(h) * step; y += Math.sin(h) * step; w *= 0.865; out.push([x, y, w]); h += turn * (1 + i * 0.045); step *= 0.905; }
  return out;
}

function arm(s: Sketch, joints: Joint[], suckers: 1 | -1, turn: number, far = false): XY[] {
  const l = s.limb(curled(joints, turn), { weight: 0.42, base: far ? 0.04 : 0.1, from: [0.1, 0.1] });
  const n = 34;
  for (let i = 4; i < n; i++) {
    const u = i / n, a = l.at(u, suckers), m = l.at(u, 0), r = 0.42 * Math.hypot(a[0] - m[0], a[1] - m[1]) ** 0.8 * 0.8;
    // Two rows, seen from the side: rings that sit just inside the edge and get flatter towards it.
    const x = m[0] + (a[0] - m[0]) * 0.62, y = m[1] + (a[1] - m[1]) * 0.62, b = l.at(Math.min(1, u + 0.02), 0), dx = b[0] - m[0], dy = b[1] - m[1], d = Math.hypot(dx, dy) || 1, tx = dx / d, ty = dy / d;
    const ring = Array.from({ length: 9 }, (_, j): XY => { const t = j / 8 * 6.283, p = Math.cos(t) * r * 0.82, q = Math.sin(t) * r * 0.6; return [x + tx * p - ty * q, y + ty * p + tx * q]; });
    s.line(ring, far ? 0 : 0.05);
    if (r > 0.26) s.line([[x - tx * r * 0.2, y - ty * r * 0.2], [x + tx * r * 0.2, y + ty * r * 0.2]], 0.1);
  }
  const back = (x: number, y: number) => { let best = 1e9, side = 0; for (let i = 0; i <= 24; i++) { const m = l.at(i / 24, 0), a = l.at(i / 24, -suckers), d = Math.hypot(x - m[0], y - m[1]); if (d < best) { best = d; side = ((x - m[0]) * (a[0] - m[0]) + (y - m[1]) * (a[1] - m[1])) / (Math.hypot(a[0] - m[0], a[1] - m[1]) ** 2 || 1); } } return side; };
  if (far) s.hatch(l.shape, { angle: 0.75, gap: 0.27, p: 0, bow: 0.2, tone: (x, y) => (back(x, y) > 0.0 ? 0.85 : 0) });
  else s.hatch(l.shape, { angle: 0.75, gap: 0.27, p: 0, bow: 0.2, tone: (x, y) => { const e = back(x, y); return e > 0.1 ? Math.max(0, e - 0.1) * 0.9 : 0; } });
  return l.shape;
}
