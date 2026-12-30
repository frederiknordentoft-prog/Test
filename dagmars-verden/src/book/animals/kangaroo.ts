import type { XY } from '../pencil';
import { TINT } from '../glaze';
import { curve, Sketch, type Drawn } from '../sketch';

/** At the top of the push: the long foot has just let go, and the tail balances the head. About 46 x 36 units. */
export function kangaroo(): Drawn {
  const s = new Sketch(23);
  // Far arm and far leg, tucked behind.
  const farArm = s.limb([[32.6, 15.2, 1.1], [33.4, 17.6, 0.75], [35.2, 18.7, 0.55], [36.6, 18.8, 0.58]], { weight: 0.25 }).shape;
  const far = s.limb([[19.0, 21.0, 2.6], [23.6, 23.8, 1.9], [25.9, 26.0, 1.15], [23.2, 28.3, 0.92], [20.2, 30.0, 0.78]], { weight: 0.25 }).shape;
  s.hatch(far, { angle: 0.5, gap: 0.26, p: 0, bow: 0.15 });
  const farFoot = foot(s, [[20.4, 29.0], [19.2, 29.6], [19.0, 30.6], [20.4, 32.4], [22.4, 34.2], [23.8, 35.0], [24.6, 34.7], [24.0, 33.4], [22.4, 31.4], [21.4, 29.8]]);
  s.hatch(farFoot, { angle: 0.5, gap: 0.26, p: 0 });

  // Tail, back, belly: one long bow from nose to tip.
  const tail = s.limb([[14.8, 18.6, 3.0], [11.4, 19.4, 2.05], [7.6, 21.0, 1.45], [3.8, 21.6, 1.08], [0.4, 20.4, 0.8], [-2.0, 18.6, 0.5], [-2.8, 17.8, 0.2]], { cap: true });
  s.hatch(tail.shape, { angle: 1.25, gap: 0.28, p: 0, bow: 0.35, tone: (x, y) => Math.max(0, (y - 19.6 - (11 - Math.min(11, x)) * 0.10) / 1.5) });
  const trunk: XY[] = [
    [34.2, 7.4], [32.0, 8.7], [29.6, 9.8], [26.4, 10.9], [22.8, 11.6], [19.2, 12.6], [16.2, 14.4], [14.2, 16.6], [13.8, 19.4], [15.2, 22.2], [18.4, 24.0],
    [22.2, 23.0], [25.6, 21.2], [28.8, 19.2], [31.8, 17.6], [34.0, 15.8], [36.2, 13.8], [37.8, 11.4], [37.0, 9.0],
  ];
  const body = curve(trunk, true);
  s.over(body);
  s.edge(trunk.slice(0, 9), -1, { taper: 0.03, base: 0.1 }); s.edge([...trunk.slice(11), [35.6, 8.6]], -1, { weight: 0.5, taper: 0.04 });
  s.edge(trunk.slice(8, 12), -1, { weight: 0.4 });
  s.hatch(body, { angle: 1.0, gap: 0.27, p: 0, bow: 0.5, tone: (x, y) => Math.max(0, (y - (29.6 - x * 0.42)) / 4.6) });
  s.hatch(body, { angle: 0.35, gap: 0.3, p: 0, bow: -0.4, tone: (x, y) => (x > 24 ? Math.max(0, (y - (32.2 - x * 0.44)) / 4) : 0) });
  fur(s, curve(trunk.slice(0, 8), false, 1.05));

  // The great spring: haunch, shin, and the tendon standing out behind the heel.
  const haunch: XY[] = [[14.4, 17.4], [15.8, 15.2], [18.4, 14.4], [21.2, 15.4], [23.4, 18.0], [24.8, 21.2], [24.9, 23.8], [23.6, 25.6], [21.6, 26.2], [19.0, 25.2], [16.2, 23.4], [14.4, 20.6]];
  const thigh = curve(haunch, true);
  const shin = s.limb([[22.6, 23.8, 1.9], [20.2, 26.2, 1.5], [16.8, 28.6, 1.05], [13.6, 30.6, 0.76], [12.4, 31.3, 0.74]], { from: [0.24, 0.12] });
  s.over(thigh);
  s.edge(haunch.slice(1, 9), -1, { weight: 0.42 }); s.edge(haunch.slice(9, 12), -1, { weight: 0.3, base: 0.03 });
  s.hatch(thigh, { angle: 1.15, gap: 0.27, p: 0, bow: -0.7, tone: (x, y) => Math.max(0, (x * 0.55 + y - 34.3) / 4.4) });
  s.hatch(thigh, { angle: 0.45, gap: 0.3, p: 0, bow: 0.6, tone: (x, y) => Math.max(0, (x * 0.4 + y - 33.0) / 3) });
  s.line([[16.6, 17.4], [18.6, 16.6], [20.6, 17.8]], 0.02); s.line([[17.0, 21.8], [19.4, 23.2], [21.6, 23.4]], 0.03);
  s.hatch(shin.shape, { angle: 1.1, gap: 0.26, p: 0, tone: (x, y) => ((y - 27.6) - (18.2 - x) * 0.62 > 0.1 ? 0.9 : 0) });
  s.line([[18.4, 26.0], [15.6, 28.0], [13.0, 29.9]], [0.05, 0.2, 0.08]); s.line([[18.0, 26.6], [15.6, 28.5], [13.4, 30.2]], [0.02, 0.08, 0.02]);
  const near = foot(s, [[12.6, 30.2], [11.2, 30.6], [10.9, 31.8], [12.0, 33.4], [14.2, 35.4], [16.4, 37.2], [18.0, 38.0], [19.0, 37.7], [18.6, 36.4], [16.8, 34.4], [14.8, 32.4], [13.6, 31.0]]);
  s.hatch(near, { angle: 1.1, gap: 0.26, p: 0, tone: (x, y) => (y - 31.6 - (x - 11) * 0.86 > 0 ? 0.8 : 0) });
  s.line([[15.4, 35.4], [17.0, 35.6], [18.6, 36.9]], 0.06); s.line([[18.4, 37.1], [19.8, 38.2]], 0.3); s.line([[17.2, 37.4], [18.2, 38.6]], 0.25);

  // Near arm folded against the chest.
  const arm = s.limb([[31.0, 13.6, 1.5], [30.8, 16.6, 1.05], [31.0, 18.4, 0.8], [32.8, 19.8, 0.62], [34.2, 20.1, 0.56], [35.4, 20.6, 0.66]], { from: [0.16, 0.2] });
  s.hatch(arm.shape, { angle: 0.3, gap: 0.24, p: 0, tone: (x, y) => (y > 15 && x > 31.0 && y < 19 ? 0.7 : y >= 19 ? 0.4 : 0) });
  for (const [x, y, d] of [[35.3, 20.2, 0.1], [35.5, 20.6, 0.45], [35.2, 21.0, 0.85]] as const) s.line([[x, y], [x + 0.9, y + 0.1 + d * 0.3], [x + 1.5, y + 0.5 + d]], [0.16, 0.2, 0.03]);
  const face = head(s);

  s.line([[8, 41.2], [14, 41.0], [20, 41.3], [27, 41.0], [33, 41.3]], [0.02, 0.1, 0.03, 0.08, 0.02], { ink: 'graphite' });
  s.hatch(curve([[13, 40.7], [20, 40.4], [27, 40.9], [22, 41.8], [15, 41.7]], true), { angle: 0.03, gap: 0.26, p: 0.03 });
  // Where the foot has been: a spray of sand.
  for (const [x, y, a, b] of [[10.4, 40.4, -1.8, -1.4], [9.2, 40.7, -2.4, -0.7], [11.6, 40.2, -1.0, -1.7]] as const) s.line([[x, y], [x + a * 0.6, y + b * 0.8], [x + a, y + b]], 0.03);

  const under = [far, farFoot, farArm];
  s.glaze({ shapes: [curve([[8.5, 41.2], [14, 40.3], [22, 40.2], [30, 40.7], [31.5, 41.6], [22, 42.4], [12, 42.0]], true)], tint: TINT.dusk, load: 0.55, wet: 0.7, loose: 0.7 });
  s.glaze({ shapes: under, tint: TINT.russet, load: 0.8 }).glaze({ shapes: under, tint: TINT.dusk, load: 0.6, wet: 0.7 });
  s.glaze({ shapes: [body, tail.shape, thigh, shin.shape, near, arm.shape, ...face], tint: TINT.sand, open: 1.0, load: 0.55, loose: 0.5 });
  s.glaze({ shapes: [body, tail.shape, thigh, shin.shape, near, arm.shape, ...face], bare: [curve([[37.6, 11.6], [35, 15.6], [31.4, 18.6], [26.6, 21.6], [25.4, 22.4], [25.0, 20.0], [28.6, 17.2], [32.6, 14.2], [35.4, 11.4]], true)], tint: TINT.russet, open: 1.5, load: 0.8, loose: 0.6 });
  s.glaze({ shapes: [body], tint: TINT.dusk, deep: 2.6, load: 0.5, wet: 0.7 }).glaze({ shapes: [thigh], tint: TINT.umber, deep: 2.4, load: 0.8, wet: 0.7 });
  s.glaze({ shapes: [tail.shape, shin.shape, near, arm.shape, ...face], tint: TINT.umber, deep: 1.0, load: 0.75, wet: 0.5 });
  return s.done();
}

function foot(s: Sketch, path: XY[]): XY[] {
  // Given clockwise from the heel's top, seen from the player's side: the sole is the shaded edge.
  const back = path.slice().reverse();
  return s.form(back, { weight: 0.45 });
}

function fur(s: Sketch, path: XY[]) {
  path.forEach(([x, y], i) => { if (i % 3 !== 1) s.line([[x + 0.3, y + 0.35], [x - 0.35, y + 0.25], [x - 0.95, y + 0.45]], 0.02); });
}

function head(s: Sketch): XY[][] {
  const far = s.form([[36.6, 5.4], [36.7, 3.4], [36.0, 1.5], [35.1, 0.5], [34.4, 1.5], [34.5, 3.6], [35.0, 5.4]], { base: 0.1 });
  const skull: XY[] = [[33.8, 7.4], [34.8, 5.6], [36.6, 4.9], [38.4, 5.4], [40.2, 6.6], [42.0, 7.9], [43.2, 9.0], [43.3, 10.2], [42.2, 10.9], [40.4, 10.9], [38.4, 11.2], [36.4, 11.3], [34.8, 10.6], [33.8, 9.2]];
  const shape = curve(skull, true);
  s.over(shape);
  s.edge(skull.slice(1, 12), -1);
  const ear: XY[] = [[34.5, 6.6], [32.9, 5.2], [31.3, 3.0], [30.8, 0.9], [31.6, 0.3], [33.4, 1.4], [35.0, 3.3], [35.9, 5.5], [35.6, 6.3]];
  const near = s.form(ear, { base: 0.1 });
  s.hatch(curve([[34.2, 5.6], [32.8, 4.2], [31.7, 1.5], [33.2, 2.1], [34.7, 4.0], [35.0, 5.6]], true), { angle: 1.05, gap: 0.2, p: 0.02 });
  s.line([[34.7, 5.8], [33.2, 3.7], [31.9, 1.5]], 0.04);
  s.blot([[37.7, 7.0], [38.2, 6.6], [38.9, 6.9], [38.8, 7.5], [38.1, 7.6]], 0.3);
  s.line([[37.2, 7.1], [37.9, 6.3], [38.9, 6.4], [39.4, 7.2]], [0.08, 0.28, 0.16, 0.03]); s.line([[37.5, 7.8], [38.3, 8.05], [39.1, 7.7]], 0.04);
  s.blot([[42.4, 8.4], [43.2, 8.8], [43.5, 9.5], [42.9, 9.5], [42.3, 9.0]], 0.2);
  s.line([[43.1, 10.0], [41.8, 10.1], [40.6, 9.8]], [0.1, 0.18, 0.04]);
  s.hatch(shape, { angle: -0.7, gap: 0.2, p: 0, tone: (x, y) => Math.max(0, (y - 9.0) / 1.6) * (x < 42 ? 1 : 0.4) });
  s.hatch(curve([[36.6, 7.8], [38.2, 8.2], [38.8, 9.6], [36.8, 9.8]], true), { angle: 0.6, gap: 0.22, p: 0 });
  for (const d of [0, 0.35, 0.7]) s.line([[41.4, 9.4 + d * 0.5], [42.6, 10.5 + d], [43.6, 11.3 + d]], 0);
  return [shape, near, far];
}
