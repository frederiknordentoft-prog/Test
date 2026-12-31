import type { XY } from '../pencil';
import { TINT } from '../glaze';
import { curve, inside, Sketch, type Drawn, type Joint, type Limb } from '../sketch';

/** An old cow elephant, standing: four columns, and everything else hangs from them. About 46 x 40 units. */
export function elephant(): Drawn {
  const s = new Sketch(73);
  const farHind = leg(s, [[16.6, 22.6, 3.6], [18.0, 27.2, 3.0], [17.9, 30.6, 2.45], [16.8, 34.0, 2.05], [16.7, 37.0, 2.15], [17.0, 39.3, 2.55]], true);
  const farFore = leg(s, [[31.0, 21.0, 3.4], [32.0, 26.0, 2.9], [32.7, 30.4, 2.4], [32.8, 34.0, 2.1], [33.1, 37.0, 2.2], [33.5, 39.4, 2.6]], true);
  tail(s);
  // Far ear and far tusk, seen past the head.
  const farEar = curve([[39.0, 11.6], [40.8, 8.6], [43.2, 7.4], [44.8, 9.0], [45.2, 12.4], [44.2, 16.0], [42.4, 18.2], [40.6, 18.0]], true);
  s.over(farEar); s.edge(farEar, -1, { raw: true, weight: 0.25, taper: 0.03 }); s.hatch(farEar, { angle: 0.9, gap: 0.28, p: 0, tone: (x) => Math.max(0.2, (44.6 - x) / 3.6) });
  const farTusk = s.form([[41.0, 21.4], [42.6, 23.6], [44.8, 24.7], [47.2, 24.6], [47.0, 24.2], [45.0, 23.8], [43.4, 22.6], [42.2, 20.6]], { base: 0.08, weight: 0.3 });

  // The back is a slung line between two high points: the shoulder and the hips.
  const top: XY[] = [[31.6, 9.0], [28.6, 7.7], [25.2, 8.0], [21.6, 9.3], [17.8, 9.3], [14.0, 8.0], [10.4, 7.9], [7.4, 9.8], [5.6, 13.0], [5.0, 17.0]];
  const low: XY[] = [[5.4, 21.6], [8.4, 25.6], [13.0, 27.0], [18.0, 28.0], [22.6, 27.6], [26.6, 26.2], [31.0, 24.8], [34.2, 21.4], [35.2, 14.0]];
  const body = curve([...top, ...low], true);
  s.over(body);
  s.edge(top, -1, { base: 0.12, taper: 0.03 }); s.edge(low.slice(2, 6), -1, { weight: 0.5, base: 0.12, taper: 0.1 });
  const round = (x: number, y: number) => Math.max(0, (y - 18.6 + (x - 18) * 0.05) / 7.5);
  s.hatch(body, { angle: 1.25, gap: 0.3, p: 0, bow: -1.1, tone: (x, y) => round(x, y) * 1.05 });
  s.hatch(body, { angle: 0.30, gap: 0.3, p: 0, bow: 0.9, tone: (_x, y) => Math.max(0, (y - 23.0) / 4.4) });
  // Slack skin over the ribs and the flank.
  for (const [x, y, h, b] of [[15.0, 13.0, 7, 1.1], [16.8, 14.6, 8, 1.0], [19.0, 13.2, 9, 0.8], [21.2, 15.0, 8, 0.5], [13.4, 16.4, 6, 1.2]] as const) s.line([[x, y], [x + b, y + h * 0.5], [x + b * 0.7, y + h]], [0, 0.07, 0]);
  s.pelt(body, { gap: 1.0, len: 1.0, flow: (x, y) => 1.2 + 0.5 * Math.sin(x * 0.6 + y * 0.3), p: 0.02, bend: 0.8, tone: (x, y) => (y > 9.5 && x < 25 ? 0.34 : 0) });

  const hind = leg(s, [[10.4, 17.6, 5.3], [11.0, 23.0, 4.7], [11.9, 27.4, 3.6], [11.5, 30.8, 2.75], [10.2, 34.2, 2.25], [10.2, 37.4, 2.4], [10.7, 40.0, 2.95]], false, [0.62, 0.30]);
  const fore = leg(s, [[27.2, 17.4, 4.6], [27.4, 23.0, 3.9], [27.5, 28.0, 3.1], [27.4, 32.2, 2.6], [27.3, 35.4, 2.35], [27.4, 37.8, 2.5], [27.8, 40.2, 3.0]], false, [0.40, 0.42]);
  s.line([[14.9, 21.6], [15.9, 24.4], [15.9, 27.4]], [0.02, 0.22, 0.12]); s.line([[7.2, 13.4], [6.7, 17.4], [7.4, 21.4]], [0, 0.05, 0]);
  s.line([[12.8, 11.4], [14.6, 13.6], [14.4, 16.6]], [0, 0.08, 0]);
  const { skull, trunk, ear, tusk } = head(s);

  s.line([[-1, 42.5], [5, 42.2], [12, 42.6], [20, 42.2], [29, 42.6], [37, 42.2], [48, 42.5]], [0.02, 0.12, 0.03, 0.1, 0.02], { ink: 'graphite' });
  for (const [x, y, w] of [[7.6, 42.1, 10], [15.0, 41.3, 7], [24.6, 42.3, 10], [31.4, 41.4, 8]] as const) s.hatch(curve([[x, y - 0.2], [x + w * 0.6, y - 0.4], [x + w, y + 0.3], [x + w * 0.5, y + 0.9], [x + 0.4, y + 0.6]], true), { angle: 0.04, gap: 0.24, p: 0.08 });
  for (const x of [2.4, 4.0, 21.0, 22.2, 39.8, 41.2, 43.6]) for (const k of [-0.5, 0, 0.45]) s.line([[x + k * 0.4, 42.3], [x + k, 41.3 - 0.4 * Math.cos(k * 3)], [x + k * 2.2, 40.7]], [0.08, 0.03]);

  const far = [farHind.shape, farFore.shape], near = [body, hind.shape, fore.shape, skull, trunk.shape], shin = (l: Limb, u: number): XY[] => [-1, 1].flatMap((k) => Array.from({ length: 16 }, (_, i) => l.at(u + (1 - u) * (k < 0 ? i : 15 - i) / 15, k)));
  s.glaze({ shapes: [curve([[4, 42.2], [10, 41.0], [20, 40.6], [32, 40.7], [44, 41.4], [49, 42.4], [40, 43.6], [24, 44.0], [9, 43.5]], true)], tint: TINT.dusk, load: 0.7, wet: 0.6, loose: 0.8 });
  s.glaze({ shapes: [...far, farEar], bare: near, tint: TINT.slate, load: 0.9, loose: 0.2 }).glaze({ shapes: far, bare: near, tint: TINT.dusk, load: 0.95, wet: 0.3, loose: 0.2 }).glaze({ shapes: [farEar], bare: near, tint: TINT.rose, load: 0.4, wet: 0.8 });
  s.glaze({ shapes: near, bare: [tusk, ear], tint: TINT.slate, open: 1.6, load: 0.66, loose: 0.6 });
  // Dust from the ground sits on the legs and along the back.
  const dust = (l: Limb, u: number): XY[] => { const q = shin(l, u), [x, y] = l.at(u - 0.16, 0.5); return [...q, [x, y]]; };
  s.glaze({ shapes: [dust(hind, 0.70), dust(fore, 0.66)], tint: TINT.sand, load: 0.42, open: 0.9, wet: 1, loose: 0.9 }).glaze({ shapes: [curve([[8, 11], [14, 9.6], [21, 11.4], [23, 15], [17, 17], [10, 16.4]], true)], tint: TINT.sand, load: 0.35, wet: 1, loose: 1.4 });
  // The shadow side, form by form: under the belly, behind the ear, down each column.
  s.glaze({ shapes: [curve([[13.4, 21.0], [16.6, 24.0], [20.4, 23.6], [23.2, 20.4], [24.4, 24.4], [23.8, 27.4], [18.2, 28.2], [15.4, 27.4]], true)], tint: TINT.dusk, load: 0.55, wet: 1, loose: 1.1 });
  s.glaze({ shapes: [curve([[14.6, 24.0], [18.4, 26.4], [23.9, 24.6], [23.9, 27.3], [18.2, 28.1], [15.3, 27.4]], true)], tint: TINT.dusk, load: 0.6, wet: 0.7, loose: 0.6 });
  s.glaze({ shapes: [curve([[22.4, 11.4], [21.2, 16], [22.4, 21], [25.6, 25.4], [29.4, 28.8], [31.2, 27.0], [29.6, 26.8], [25.6, 23.4], [23.2, 19.6]], true)], bare: [ear], tint: TINT.dusk, load: 0.85, wet: 0.5, loose: 0.3 });
  s.glaze({ shapes: [shin(hind, 0.30), shin(fore, 0.42)], tint: TINT.dusk, deep: 2.0, load: 0.85, wet: 0.9 }).glaze({ shapes: [curve([[33.4, 19.4], [36.6, 19.2], [39.6, 22.4], [39.4, 25.2], [37.2, 24.6], [34.6, 22.0], [31.6, 25.2], [29.6, 27.6], [31.2, 24.4]], true)], bare: [tusk, ear], tint: TINT.dusk, load: 0.8, wet: 0.7 });
  s.glaze({ shapes: [trunk.shape, skull], bare: [tusk], tint: TINT.dusk, deep: 1.4, load: 0.7, wet: 0.7 });
  s.glaze({ shapes: [ear], tint: TINT.slate, open: 1.1, load: 0.6, loose: 0.4 }).glaze({ shapes: [ear], tint: TINT.rose, load: 0.35, open: 2.2, wet: 1 }).glaze({ shapes: [ear], tint: TINT.dusk, deep: 1.8, load: 0.75, wet: 0.7 });
  s.glaze({ shapes: [tusk, farTusk], tint: TINT.sand, deep: 0.5, load: 0.45, wet: 0.5 });
  return s.done();
}

/** A column that spreads under its load: creases where it bends, nails at the front, the sole flat on the ground. */
function leg(s: Sketch, joints: Joint[], far: boolean, from: readonly [number, number] = [0.25, 0.25]): Limb {
  const l = s.limb(joints, { weight: far ? 0.3 : 0.45, base: far ? 0.06 : 0.12, from }), [x, y, w] = joints.at(-1)!;
  const foot = curve([[x - w + 0.35, y - 1.6], [x - w - 0.12, y - 0.2], [x - w - 0.05, y + 0.85], [x - w + 0.5, y + 1.25], [x + w - 0.3, y + 1.25], [x + w + 0.35, y + 0.75], [x + w + 0.3, y - 0.4], [x + w - 0.35, y - 1.7]], false);
  s.over([...foot, l.at(0.9, 1), l.at(0.9, -1)]); s.edge(foot, 1, { raw: true, weight: 0.5, base: far ? 0.08 : 0.16, taper: 0.06, search: false });
  for (const k of [0.98, 0.42, -0.22]) { const c = x + w * k, r = 0.62 - 0.22 * Math.abs(k - 0.3); s.line([[c - r, y + 1.05], [c - r * 0.9, y + 0.1], [c, y - 0.3], [c + r * 0.8, y + 0.1], [c + r * 0.85, y + 1.05]], far ? 0.04 : 0.12); }
  const ring = (u: number, sag: number, p: number, a = -0.75, b = 0.85) => { const m = l.at(u, (a + b) / 2); s.line([l.at(u, -a), [m[0], m[1] + sag], l.at(u, -b)], [0, p, p * 0.6, 0]); };
  for (let i = 0; i < 6; i++) ring(0.60 + i * 0.026, 0.35, far ? 0.02 : 0.08, -0.8 + (i % 3) * 0.3, 0.2 + (i % 2) * 0.6);
  for (let i = 0; i < 5; i++) ring(0.84 + i * 0.024, 0.3, far ? 0.02 : 0.07, -0.9 + (i % 2) * 0.5, 0.35 + (i % 3) * 0.28);
  const side = (x0: number, y0: number) => { let best = 1e9, k = 0; for (let i = 0; i <= 20; i++) { const m = l.at(i / 20, 0), a = l.at(i / 20, -1), d = Math.hypot(x0 - m[0], y0 - m[1]); if (d < best) { best = d; k = ((x0 - m[0]) * (a[0] - m[0]) + (y0 - m[1]) * (a[1] - m[1])) / (Math.hypot(a[0] - m[0], a[1] - m[1]) ** 2 || 1); } } return k; };
  // Round, so it darkens towards the right; the far ones stand in the shadow of the belly.
  s.hatch(l.shape, { angle: 0.10, gap: 0.27, p: 0, bow: 0.35, tone: (x0, y0) => (y0 < joints[1]![1] ? 0 : far ? 0.85 : Math.max(0, side(x0, y0) - 0.05) * 1.1) });
  s.hatch(l.shape, { angle: far ? -0.7 : 1.3, gap: 0.3, p: 0, tone: (x0, y0) => (far ? Math.max(0, (33 - y0) / 6) : y0 < joints[1]![1] ? 0 : Math.max(0, side(x0, y0) - 0.45) * 1.3) });
  return l;
}

function tail(s: Sketch) {
  const l = s.limb([[6.2, 11.4, 0.75], [3.9, 14.6, 0.6], [3.0, 19.0, 0.46], [2.9, 23.4, 0.36], [2.6, 26.6, 0.3]]);
  s.hatch(l.shape, { angle: 0.2, gap: 0.3, p: 0, tone: () => 0.6 });
  for (let i = 0; i < 11; i++) { const k = i / 10 - 0.5; s.line([[2.6 + k * 0.5, 26.2], [2.3 + k * 1.7, 28.8], [2.7 + k * 1.2, 31.2 - Math.abs(k) * 2.4]], [0.3, 0.2, 0.02]); }
}

function head(s: Sketch): { skull: XY[]; trunk: Limb; ear: XY[]; tusk: XY[] } {
  const trunkLine: Joint[] = [[39.4, 17.4, 3.1], [40.6, 21.4, 2.6], [41.2, 25.6, 2.15], [41.0, 30.0, 1.75], [40.6, 34.0, 1.45], [41.2, 37.4, 1.2], [43.2, 39.4, 1.0], [45.4, 39.0, 0.82], [46.4, 37.4, 0.7]];
  const jaw = s.form([[33.0, 19.0], [35.0, 21.8], [37.4, 24.6], [39.0, 25.2], [39.6, 23.8], [38.6, 21.0]], { base: 0.1, weight: 0.5 });
  s.line([[34.8, 21.6], [32.8, 24.2], [30.6, 26.6]], [0.05, 0.25, 0.05]);
  s.hatch(jaw, { angle: 0.8, gap: 0.24, p: 0.02 });
  const trunk = s.limb(trunkLine, { weight: 0.5, base: 0.12, from: [0.16, 0.12] });
  // Two fingers at the end of it.
  s.line([[45.7, 37.2], [46.2, 36.4], [46.7, 36.6], [46.9, 37.1], [47.4, 36.8], [47.4, 37.6], [47.0, 38.0]], 0.16);
  for (let i = 0; i < 42; i++) { const u = 0.10 + 0.87 * (i / 42) ** 0.9, a = -0.95 + ((i * 7) % 5) * 0.12, b = 0.15 + ((i * 3) % 4) * 0.25, sag = (v: number) => trunk.at(Math.min(1, u + 0.012 * (1 - v * v)), v); s.line([0, 1, 2, 3, 4, 5].map((k) => sag(-a + (a - b) * k / 5)), [0.02, 0.10, 0]); }
  const side = (x: number, y: number) => { let best = 1e9, k = 0; for (let i = 0; i <= 26; i++) { const m = trunk.at(i / 26, 0), a = trunk.at(i / 26, -1), d = Math.hypot(x - m[0], y - m[1]); if (d < best) { best = d; k = ((x - m[0]) * (a[0] - m[0]) + (y - m[1]) * (a[1] - m[1])) / (Math.hypot(a[0] - m[0], a[1] - m[1]) ** 2 || 1); } } return k; };
  s.hatch(trunk.shape, { angle: 1.35, gap: 0.26, p: 0.02, tone: (x, y) => Math.max(0, 0.15 - side(x, y)) * 1.1 });
  const crown: XY[] = [[31.4, 9.4], [33.2, 7.2], [35.8, 6.6], [38.2, 7.6], [40.0, 9.8], [41.2, 12.6], [42.2, 15.6], [42.9, 18.6]];
  const skull = curve([...crown, [41.6, 20.4], [39.2, 21.6], [36.6, 22.0], [34.0, 20.6], [32.0, 16.6]], true);
  s.over(skull); s.edge(crown, -1, { base: 0.12, taper: 0.05 });
  s.line([[41.4, 20.2], [39.8, 21.6], [37.8, 22.0]], [0.02, 0.14, 0.04]);
  const tusk = s.form([[37.4, 20.6], [37.9, 22.6], [39.4, 25.2], [41.8, 27.1], [44.6, 27.8], [47.0, 27.4], [46.8, 26.9], [44.6, 26.6], [42.4, 25.4], [40.9, 23.4], [40.2, 20.9]].reverse() as unknown as XY[], { base: 0.14, weight: 0.4 });
  s.hatch(tusk, { angle: 0.5, gap: 0.2, p: 0, tone: (x, y) => (inside(tusk, x + 0.1, y + 0.75) ? 0 : 0.9) });
  s.line([[36.9, 20.2], [38.4, 21.2], [40.6, 20.4]], [0.05, 0.24, 0.08]); s.line([[37.0, 19.4], [38.6, 20.3], [40.6, 19.5]], [0.02, 0.1, 0.02]);
  // The eye is small, under a heavy brow, in a nest of wrinkles.
  s.blot([[37.6, 14.4], [38.0, 14.0], [38.6, 14.1], [38.8, 14.5], [38.3, 14.8], [37.8, 14.7]], 0.4);
  s.line([[36.9, 14.8], [37.5, 13.8], [38.5, 13.5], [39.3, 14.4]], [0.04, 0.26, 0.24, 0.05]); s.line([[37.2, 15.2], [38.2, 15.3], [39.1, 14.8]], 0.1);
  for (const [d, p] of [[0.55, 0.08], [1.1, 0.05], [1.7, 0.02]] as const) { s.line([[36.7 - d * 0.2, 15.2 + d * 0.6], [38.1, 15.3 + d], [39.5, 14.8 + d * 0.8]], [0, p, 0]); s.line([[36.6 - d * 0.3, 14.0 - d * 0.4], [38.0, 13.3 - d], [39.4 + d * 0.1, 13.8 - d * 0.7]], [0, p, 0]); }
  for (const x of [38.5, 38.9, 39.2]) s.line([[x, 14.2], [x + 0.7, 14.5], [x + 1.1, 15.0]], 0.08);
  s.line([[35.6, 9.4], [36.8, 10.6], [37.2, 12.0]], [0, 0.06, 0]); s.line([[35.0, 17.4], [36.0, 19.0], [37.0, 19.6]], [0, 0.08, 0]);
  s.hatch(skull, { angle: 0.9, gap: 0.26, p: 0, bow: 0.5, tone: (x, y) => Math.max(0, (y - 16.0 - (x - 34) * 0.25) / 4.4) });
  s.hatch(skull, { angle: 1.4, gap: 0.27, p: 0, bow: -0.4, tone: (x, y) => Math.max(0, (x - 38.6 - (y - 10) * 0.28) / 2.2) * (y < 13 || y > 16.4 ? 1 : 0.3) });

  const lobe: XY[] = [[34.6, 9.8], [32.2, 8.3], [28.8, 8.0], [25.2, 9.4], [22.8, 12.2], [22.2, 16.0], [23.2, 20.0], [25.4, 23.6], [28.0, 26.6], [29.8, 27.2], [31.0, 25.2], [32.2, 21.8], [33.8, 18.6], [35.0, 15.8], [35.4, 12.6]];
  const ear = curve(lobe, true);
  s.over(ear); s.edge(lobe.slice(0, 13), -1, { base: 0.16, weight: 0.5, taper: 0.03 }); s.edge(lobe.slice(12), -1, { base: 0.02, weight: 0.2 });
  s.line([[33.4, 9.9], [30.4, 9.3], [27.0, 10.2], [24.8, 12.4], [24.0, 14.6]], [0.03, 0.16, 0.1, 0]);
  for (const p of [[[34.4, 13.0], [30.6, 13.2], [27.0, 14.8], [24.4, 17.4]], [[34.2, 14.8], [31.0, 16.6], [28.2, 19.4], [26.0, 22.0]], [[34.0, 16.6], [31.8, 19.6], [30.2, 22.6], [29.0, 25.2]], [[29.6, 13.6], [28.6, 11.8], [27.2, 11.2]], [[29.6, 18.0], [27.4, 18.4], [25.4, 19.8]]] as XY[][]) s.line(p, [0.1, 0.05, 0]);
  s.hatch(ear, { angle: 1.05, gap: 0.27, p: 0, bow: -0.8, tone: (x, y) => Math.max(0, (y - 14.6 - Math.abs(x - 28) * 0.12) / 10) + Math.max(0, (x - 32.6) / 4) });
  s.hatch(ear, { angle: 0.35, gap: 0.27, p: 0, tone: (_x, y) => Math.max(0, (y - 20.6) / 6) });
  return { skull: [...skull], trunk, ear, tusk };
}
