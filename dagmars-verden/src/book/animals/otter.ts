import type { XY } from '../pencil';
import { TINT } from '../glaze';
import { curve, inside, placer, Sketch, type Drawn } from '../sketch';

/** A sea otter adrift on its back, looking at us over its own chest; paws and feet are kept out of the water. About 50 x 36 units. */
export function otter(): Drawn {
  const s = new Sketch(61);
  const tail = s.limb([[37.6, 27.6, 1.5], [41.6, 28.7, 1.3], [45.4, 28.9, 1.05], [48.6, 28.0, 0.5]], { weight: 0.3, base: 0.05, cap: true }).shape;
  s.pelt(tail, { gap: 0.55, len: 1.2, flow: () => 0.1, p: 0.08 });
  const farFoot = flipper(s, placer(36.8, 25.4, 0.10, 0.82), 0.2);
  // Breast and belly are a low island; the water line closes it.
  const back: XY[] = [[8.4, 19.0], [10.4, 18.6], [14.6, 19.4], [19.0, 18.6], [24.0, 18.6], [29.0, 19.8], [33.6, 22.0], [37.4, 24.6], [40.2, 27.4]];
  const line: XY[] = [[40.2, 28.2], [36.4, 29.8], [31.0, 30.7], [25.0, 31.0], [18.4, 30.5], [12.4, 29.4], [8.2, 27.6], [6.4, 24.8], [6.8, 21.4]];
  const body = curve([...back, ...line], true);
  s.over(body);
  s.tufts(curve(back.slice(2)), -1, { len: 1.4, lift: 0.5 }); s.tufts(curve([[7.8, 27.0], [6.4, 24.8], [6.8, 21.4], [8.4, 19.0]]), -1, { len: 1.2, lift: 0.4 });
  const nearFoot = flipper(s, placer(40.4, 26.6, 0.42, 0.93), 0.36);
  // The coat runs from the chest towards the feet and down round the sides, darkest where it is wet.
  const flow = (x: number, y: number) => 0.18 + (y - 22) * 0.075 + (x - 24) * 0.012;
  s.pelt(body, { gap: 0.5, len: 1.5, flow, p: 0.06, tone: (x, y) => 0.24 + Math.max(0, (y - 23.4 - Math.max(0, x - 30) * 0.42) / 5.6) * 1.1 });
  s.pelt(body, { gap: 0.55, len: 1.3, flow, p: 0.20, tone: (_x, y) => Math.max(0, (y - 26.6) / 3.4) });
  s.hatch(body, { angle: 0.12, gap: 0.26, p: 0.02, bow: 0.8, tone: (x, y) => Math.max(0, (y - 27.0 + Math.abs(x - 23) * 0.10) / 3.4) });
  const farArm = arm(s, [[26.0, 21.8, 1.8], [26.6, 19.4, 1.4], [25.2, 16.4, 1.1]], placer(24.8, 14.5, -0.06, 0.9, -1));
  const nearArm = arm(s, [[17.8, 22.8, 2.1], [20.0, 21.4, 1.8], [21.4, 18.9, 1.4], [22.0, 16.8, 1.15]], placer(22.7, 14.9, 0.34, 0.98));
  const face = head(s);
  // The water parts around it.
  const swell = (x: number, y: number, w: number, p: number, dip = 1) => s.line(Array.from({ length: 9 }, (_, i): XY => { const u = i / 8; return [x + w * u, y + dip * 4 * u * (1 - u) * 0.7 - 0.24 * Math.abs(Math.sin(i * 1.4 + x))]; }), [0, p, 0.02, p * 0.8, 0]);
  s.line(curve(line.slice(0, 7).reverse()).map(([x, y], i): XY => [x, y + 0.25 + 0.16 * Math.sin(i * 0.5) + 0.1 * Math.sin(i * 1.3)]), [0.05, 0.22, 0.1, 0.3, 0.12, 0.26, 0.05], { raw: true });
  swell(3.0, 28.4, 15, 0.14, 2.6); swell(14, 32.3, 21, 0.16, 0.6); swell(30.5, 32.0, 13, 0.10, -0.9); swell(6.5, 32.2, 11, 0.08, 1.6); swell(21, 34.5, 20, 0.12, 0.3); swell(43.6, 30.6, 8, 0.12, 0.2); swell(-1.6, 26.6, 6, 0.08, 0.6); swell(9, 35.4, 9, 0.06, 0.4);
  const dry = [body, tail, ...farArm, ...nearArm, ...face, farFoot, nearFoot];
  const pool = (x0: number, x1: number, y: number, h: number): XY[] => curve([[x0, y], [x0 + (x1 - x0) * 0.22, y - h * 0.7], [x0 + (x1 - x0) * 0.6, y - h * 0.8], [x1, y - h * 0.15], [x0 + (x1 - x0) * 0.8, y + h * 0.55], [x0 + (x1 - x0) * 0.4, y + h * 0.8]], true);
  s.glaze({ shapes: [pool(-3, 52, 29.8, 5.4)], bare: dry, tint: TINT.sea, load: 0.5, wet: 0.7, loose: 0.9 });
  s.glaze({ shapes: [pool(3, 43, 31.6, 2.2), pool(17, 47, 34.0, 1.0)], bare: dry, tint: TINT.sea, load: 0.85, wet: 0.4, loose: 0.6 });
  s.glaze({ shapes: [pool(7, 39, 31.4, 1.3)], bare: dry, tint: TINT.dusk, load: 0.7, wet: 0.6, loose: 0.5 });
  s.glaze({ shapes: [body, tail], tint: TINT.sienna, open: 1.3, load: 0.7, loose: 0.5 }).glaze({ shapes: [body, tail], tint: TINT.umber, load: 0.55, open: 2.0, wet: 0.6 });
  s.glaze({ shapes: [body], tint: TINT.umber, deep: 3.0, load: 1.1, wet: 0.8 });
  s.glaze({ shapes: [farFoot, nearFoot, ...farArm, ...nearArm], tint: TINT.umber, open: 0.5, load: 0.95, loose: 0.3 }).glaze({ shapes: [farFoot, farArm[0]!, nearArm[0]!], tint: TINT.dusk, deep: 1.0, load: 0.7, wet: 0.5 });
  s.glaze({ shapes: face, tint: TINT.sand, open: 1.0, load: 0.55, loose: 0.4 }).glaze({ shapes: face, tint: TINT.umber, deep: 2.2, load: 0.6, wet: 0.8 });
  return s.done();
}

/** A hind foot, all web: the outermost toe is the longest. Its own axes: heel at 0,0, toes up. */
function flipper(s: Sketch, at: (p: readonly XY[]) => XY[], weight: number): XY[] {
  const tips: XY[] = [[-2.5, -8.4], [-0.5, -10.0], [1.6, -10.8], [3.8, -11.0], [5.8, -10.2]], rim: XY[] = [];
  tips.forEach(([x, y], i) => { rim.push([x - 0.6, y + 0.35], [x, y], [x + 0.6, y + 0.3]); const n = tips[i + 1]; if (n) rim.push([(x + n[0]) / 2 - 0.05, (y + n[1]) / 2 + 0.95]); });
  const shape = curve(at([[-1.5, 1.6], [-1.7, -1.2], [-2.3, -4.6], ...rim, [4.6, -6.0], [2.8, -2.4], [1.9, 1.2]]), true, 0.2);
  s.over(shape); s.edge(shape, -1, { raw: true, weight, base: 0.1, taper: 0.02 });
  tips.forEach(([x, y], i) => { for (const d of [-0.32, 0.32]) s.line(at([[(i - 2) * 0.42 + d * 0.8, -1.4], [x * 0.55 + d, y * 0.5], [x + d * 0.8, y + 0.9]]), [0, 0.1, 0.05]); });
  s.hatch(shape, { angle: 1.0, gap: 0.25, p: 0, tone: (x, y) => { const [o, u] = at([[0, 0], [1.6, -9]]) as [XY, XY], side = (x - o[0]) * (u[1] - o[1]) - (y - o[1]) * (u[0] - o[0]); return side < 0 ? 0.75 : 0.1; } });
  return shape;
}

/** A short arm and a mitten: the pads show, the fingers hardly do. at: axes of the paw, wrist down. */
function arm(s: Sketch, joints: [number, number, number][], at: (p: readonly XY[]) => XY[]): XY[][] {
  const l = s.limb(joints, { weight: 0, base: 0, hide: true, from: [0.5, 0.5] }), side = (k: number) => Array.from({ length: 12 }, (_, i) => l.at(0.12 + i / 11 * 0.88, k));
  s.tufts(side(-1), -1, { len: 0.9, lift: 0.22 }); s.tufts(side(1), 1, { len: 0.9, lift: 0.22 });
  s.pelt(l.shape, { gap: 0.5, len: 1.0, flow: () => 1.9, p: 0.08, tone: (x, y) => (inside(l.shape, x + 0.8, y + 0.3) ? 0.25 : 1) });
  const paw = s.form(at([[-1.2, 1.6], [-1.6, 0.2], [-1.45, -1.2], [-0.9, -2.1], [-0.35, -2.3], [0.35, -2.35], [1.0, -2.0], [1.45, -1.0], [1.45, 0.4], [1.1, 1.6]]), { base: 0.12, search: false });
  for (const [x, l] of [[-0.62, 0.8], [0.02, 0.95], [0.66, 0.8]] as const) s.line(at([[x, -2.1], [x * 1.05, -2.1 + l]]), [0.12, 0.02]);
  // One rough pad under all of it.
  s.pelt(curve(at([[-1.0, 0.8], [-1.05, -0.9], [0, -1.3], [1.0, -0.8], [0.95, 0.8], [0, 1.2]]), true), { gap: 0.36, len: 0.22, flow: () => 0.4, p: 0.12 });
  return [l.shape, paw];
}

function head(s: Sketch): XY[][] {
  const at = placer(11.8, 15.4, -0.20, 1.06), P = (...p: XY[]) => at(p);
  const e = placer(...(at([[-3.9, -2.3]])[0] as [number, number]), -1.0), ear = s.form(e([[-0.9, 0.8], [-1.0, -0.4], [-0.3, -1.1], [0.6, -0.9], [0.95, 0.0], [0.7, 0.9]]), { search: false });
  const rim = P([-5.0, 1.4], [-5.2, -1.2], [-4.0, -3.5], [-1.4, -4.7], [1.6, -4.6], [3.8, -3.5], [4.9, -2.0], [5.8, -0.6], [6.7, 0.9], [6.6, 2.7], [5.3, 4.2], [2.9, 5.2], [0, 5.5], [-3.3, 4.2]);
  const shape = curve(rim, true);
  s.over(shape); s.tufts(shape, -1, { len: 1.0, lift: 0.3, p: 0.08 });
  // The near ear: a low fold, half lost in the fur.
  const near = P([-3.6, 0.9], [-3.9, -0.3], [-3.2, -1.2], [-2.3, -0.9], [-2.1, 0.1]);
  s.line(near, [0.06, 0.24, 0.2, 0.06]); s.hatch(curve(P([-3.4, 0.6], [-3.5, -0.4], [-2.9, -0.8], [-2.5, -0.3], [-2.7, 0.5]), true), { angle: 1.0, gap: 0.16, p: 0.12 });
  const [cx, cy] = at([[4.6, 0.6]])[0]!, flow = (x: number, y: number) => Math.atan2(y - cy, x - cx);
  const muzzle = curve(P([1.7, 2.2], [2.2, 0.6], [3.6, -0.5], [5.4, -0.7], [6.6, 0.9], [6.6, 2.6], [5.2, 3.8], [3.0, 3.7]), true);
  s.pelt(shape, { gap: 0.52, len: 1.05, flow, p: 0.06, tone: (x, y) => (inside(muzzle, x, y) ? 0 : 0.10 + Math.max(0, (Math.hypot(x - cx, y - cy) - 3.4) / 8) + Math.max(0, (y - cy + (cx - x) * 0.22 - 1.6) / 5)) });
  // Under the chin and along the jaw the head throws its own shadow.
  s.hatch(shape, { angle: 0.6, gap: 0.24, p: 0.03, tone: (x, y) => Math.max(0, (y - cy - 2.6 + (x - cx) * 0.10) / 2.0) });
  // Small eyes, the far one half round the corner; the broad nose nearly reaches them.
  const eye = (x: number, y: number, k: number) => {
    s.blot(P([x - 0.68 * k, y + 0.1], [x - 0.3 * k, y - 0.45], [x + 0.35 * k, y - 0.48], [x + 0.70 * k, y], [x + 0.35 * k, y + 0.46], [x - 0.35 * k, y + 0.48]), 0.4);
    s.over(curve(P([x - 0.30 * k, y - 0.30], [x - 0.02, y - 0.35], [x + 0.02, y - 0.10], [x - 0.24 * k, y - 0.06]), true, 0.1));
    s.line(P([x - 1.1 * k, y + 0.35], [x - 0.5 * k, y - 0.62], [x + 0.4 * k, y - 0.78], [x + 1.0 * k, y - 0.1]), [0.05, 0.2, 0.2, 0.04]); s.line(P([x - 0.7 * k, y + 0.85], [x + 0.1, y + 0.95], [x + 0.8 * k, y + 0.6]), 0.05);
  };
  eye(1.0, -0.9, 1); eye(4.7, -1.55, 0.62);
  s.blot(P([3.2, 0.1], [3.9, -0.55], [4.9, -0.65], [5.8, -0.55], [6.1, 0.1], [5.6, 0.9], [4.95, 1.25], [4.0, 0.85]), 0.34);
  s.over(curve(P([3.95, -0.25], [4.6, -0.36], [4.6, -0.10], [3.95, 0.0]), true, 0.1));
  s.line(P([4.95, 1.25], [5.05, 2.1]), 0.2);
  s.line(P([5.05, 2.1], [4.3, 2.75], [3.0, 3.0], [1.9, 3.7]), [0.2, 0.18, 0.14, 0.02]); s.line(P([5.05, 2.1], [5.7, 2.55], [6.35, 2.6]), [0.2, 0.14, 0.05]); s.line(P([3.5, 3.7], [4.6, 3.8], [5.5, 3.4]), 0.05);
  for (const [x, y] of [[3.3, 1.5], [2.7, 1.9], [3.6, 2.1], [2.9, 2.5], [5.8, 1.5], [6.1, 2.0]] as const) s.line(P([x, y], [x + 0.12, y + 0.1]), 0.14);
  // Whiskers: stiff, heavy, a little down.
  for (const d of [0, 1, 2, 3, 4, 5]) {
    s.line(P([3.4 - 0.12 * d, 1.5 + d * 0.22], [1.6 - 0.05 * d, 2.0 + d * 0.62], [-0.3 + 0.42 * d, 3.3 + d * 0.82]), [0.16, 0.12, 0]);
    if (d < 4) s.line(P([5.9, 1.4 + d * 0.25], [7.3, 1.7 + d * 0.6], [8.5 - 0.3 * d, 2.8 + d * 0.8]), [0.14, 0.1, 0]);
  }
  return [shape, ear];
}
