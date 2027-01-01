import type { XY } from '../pencil';
import { TINT } from '../glaze';
import { curve, inside, placer, Sketch, type Drawn, type Joint, type Limb } from '../sketch';

/** A sand lizard on a warm stone. Its tail was once shorter: after the break it goes on plain, pale and blunt. About 52 x 42 units. */
export function lizard(): Drawn {
  const s = new Sketch(163), rock = stone(s);
  const farFoot = foot(s, 41.6, 25.0, 0.12, 0.72, 0.85), farFore = limb(s, [[35.2, 17.6, 1.5], [38.0, 20.6, 1.2], [38.4, 22.6, 0.9], [40.8, 24.8, 0.62]], [0.2, 0.2]);
  // Hips to break in one line: it lies round its own hind foot.
  const tail = s.limb([[15.0, 20.8, 2.7], [11.4, 21.4, 2.25], [8.0, 23.4, 1.95], [6.2, 27.0, 1.8], [7.2, 31.0, 1.68], [11.0, 34.0, 1.55], [16.2, 35.4, 1.42], [21.4, 35.8, 1.28]], { weight: 0.5, base: 0.12 });
  const grown = s.limb([[20.9, 35.8, 0.98], [21.6, 35.8, 1.12], [24.0, 35.7, 1.16], [28.0, 35.1, 1.10], [32.0, 33.8, 1.00], [35.6, 32.0, 0.86], [38.0, 30.4, 0.66], [38.8, 29.8, 0.34]], { weight: 0.45, base: 0.1, cap: true });
  const back = s.limb([[38.6, 12.0, 2.1], [36.0, 13.8, 2.2], [33.0, 15.8, 2.8], [29.0, 17.8, 3.55], [24.0, 19.0, 3.95], [19.0, 19.6, 3.6], [15.0, 20.4, 2.85], [12.4, 21.1, 2.4]], { weight: 0, base: 0, hide: true });
  const top = back.right.slice(0, -1), low = back.left;
  s.edge(top.slice(4).reverse(), -1, { raw: true, base: 0.14, weight: 0.25, taper: 0.05 }); s.edge(low.slice(3, -4), -1, { raw: true, base: 0.16, weight: 0.5, taper: 0.05 });
  // k: -1 along the spine side, +1 along the belly.
  const across = (l: Limb, sign: 1 | -1) => (x: number, y: number) => { let best = 1e9, k = 0; for (let i = 0; i <= 60; i++) { const m = l.at(i / 60, 0), a = l.at(i / 60, sign), d = Math.hypot(x - m[0], y - m[1]); if (d < best) { best = d; k = ((x - m[0]) * (a[0] - m[0]) + (y - m[1]) * (a[1] - m[1])) / (Math.hypot(a[0] - m[0], a[1] - m[1]) ** 2 || 1); } } return k; };
  const trunk = across(back, -1), stump = across(tail, -1), fresh = across(grown, 1);
  const bodyFlow = (x: number) => { const a = back.at(Math.max(0, Math.min(1, (38.6 - x) / 26.2) - 0.04), 0), b = back.at(Math.min(1, (38.6 - x) / 26.2 + 0.04), 0); return Math.atan2(b[1] - a[1], b[0] - a[0]); };
  // Belly and flank in shade; rows of scales.
  s.hatch(back.shape, { angle: -0.95, gap: 0.26, p: 0, bow: 0.6, tone: (x, y) => (trunk(x, y) - 0.18) * 1.25 });
  s.hatch(back.shape, { angle: 0.1, gap: 0.27, p: 0.02, tone: (x, y) => (trunk(x, y) - 0.62) * 2.2 });
  s.pelt(back.shape, { gap: 0.52, len: 0.34, flow: bodyFlow, p: 0.06, tone: (x, y) => 0.55 - Math.abs(trunk(x, y)) * 0.25 });
  const band: XY[] = [...Array.from({ length: 30 }, (_, i) => back.at(0.06 + i / 29 * 0.94, 0.86)), ...Array.from({ length: 30 }, (_, i) => back.at(1 - i / 29 * 0.94, 0.30))], stripe: XY[] = [...Array.from({ length: 30 }, (_, i) => tail.at(0.02 + i / 29 * 0.96, 0.84)), ...Array.from({ length: 30 }, (_, i) => tail.at(0.98 - i / 29 * 0.96, 0.05))], blotches: XY[][] = [], pearls: XY[][] = [];
  const blob = (q: XY, rx: number, ry: number, turn: number, seed: number): XY[] => curve(placer(q[0], q[1], turn)(Array.from({ length: 8 }, (_, i): XY => { const a = i / 8 * 6.283, w = 0.86 + 0.2 * Math.sin(i * 2.4 + seed); return [Math.cos(a) * rx * w, Math.sin(a) * ry * w]; })), true, 0.14);
  const spot = (l: Limb, u: number, k: number, rx: number, ry: number, pearl: boolean, seed: number) => {
    const q = l.at(u, k), a = l.at(Math.max(0, u - 0.03), k), b = l.at(Math.min(1, u + 0.03), k), t = Math.atan2(b[1] - a[1], b[0] - a[0]), d = blob(q, rx, ry, t, seed);
    blotches.push(d); s.hatch(d, { angle: t + 0.9, gap: 0.17, p: 0.06 });
    if (pearl) { const w = blob(q, rx * 0.30, ry * 0.42, t, seed + 2); s.over(w); pearls.push(w); s.line(w, 0.04, { raw: true }); }
  };
  for (let i = 0; i < 10; i++) spot(back, 0.13 + i * 0.088, 0.56, 1.05, 0.80, i % 2 === 0, i);
  for (let i = 0; i < 9; i++) spot(back, 0.20 + i * 0.086, -0.10 - 0.05 * (i % 2), 0.66, 0.60, true, i * 1.7);
  for (let i = 0; i < 6; i++) spot(back, 0.27 + i * 0.105, -0.58, 0.42, 0.34, false, i * 2.3);
  // The old part of the tail: whorl after whorl, the pattern still running down it.
  s.hatch(tail.shape, { angle: -0.9, gap: 0.24, p: 0, tone: (x, y) => (stump(x, y) - 0.1) * 1.3 });
  for (let i = 3; i < 46; i++) { const u = i / 46, v = Math.min(1, u + 0.014); s.line([tail.at(u, 0.97), tail.at(v, 0.5), tail.at(v, 0), tail.at(v, -0.5), tail.at(u, -0.97)], [0.1, 0.03, 0.06, 0.14]); for (const k of [-0.6, -0.2, 0.2, 0.6]) s.line([tail.at(v, k), tail.at(Math.min(1, v + 0.012), k)], 0.05); }
  for (let i = 0; i < 11; i++) spot(tail, 0.12 + i * 0.080, 0.30, 0.74 - i * 0.03, 0.52 - i * 0.018, false, i * 1.3);
  // The new part: small scales in no order, and a seam where it starts.
  s.hatch(grown.shape, { angle: 1.1, gap: 0.24, p: 0, tone: (x, y) => (fresh(x, y) - 0.25) * 1.3 });
  s.pelt(grown.shape, { gap: 0.36, len: 0.2, flow: (x, y) => x * 2 + y, p: 0.03, tone: () => 0.6 });
  s.line([tail.at(1, 1.04), [21.75, 35.2], [21.55, 35.9], [21.85, 36.5], tail.at(1, -1.04)], [0.2, 0.34, 0.2, 0.36, 0.2]);

  const hind = limb(s, [[16.2, 20.6, 2.5], [19.4, 22.8, 2.15], [21.4, 24.6, 1.5], [19.2, 26.6, 1.15], [16.2, 28.0, 0.9], [15.6, 29.0, 0.72]], [0.28, 0.34]), hindFoot = foot(s, 16.4, 29.6, 0.10, 1.25, 1.55);
  const fore = limb(s, [[32.6, 17.8, 1.95], [30.8, 20.8, 1.6], [29.9, 23.2, 1.15], [31.6, 25.6, 0.95], [33.6, 27.4, 0.68]], [0.26, 0.26]), foreFoot = foot(s, 34.3, 27.8, 0.16, 0.92, 1);
  const { skull, eye, pupil, throat } = head(s);

  const lit = [back.shape, skull, hind.shape, fore.shape, hindFoot, foreFoot], old = [tail.shape], all = [...lit, ...old, grown.shape, farFore.shape, farFoot], cast = (dx: number, dy: number) => [back.shape, tail.shape, grown.shape, hind.shape, fore.shape].map((q) => q.map(([x, y]): XY => [x + dx, y + dy]));
  s.glaze({ shapes: [rock], bare: all, tint: TINT.mist, load: 0.75, wet: 0.7, loose: 0.9 }).glaze({ shapes: [rock], bare: all, tint: TINT.sand, load: 0.35, wet: 1, loose: 1.2, open: 4 });
  s.glaze({ shapes: [curve([[12.6, 24.4], [20, 22.6], [30, 22.0], [37, 21.0], [40.8, 25.4], [38, 29.2], [28, 30.4], [18, 31.4], [11.0, 30.2], [9.6, 27]], true)], bare: all, tint: TINT.dusk, load: 0.75, wet: 0.6, loose: 0.5 });
  s.glaze({ shapes: cast(1.0, 1.1), bare: all, tint: TINT.dusk, load: 0.6, wet: 0.5, loose: 0.3 });
  s.glaze({ shapes: [rock], bare: all, tint: TINT.dusk, deep: 3.6, load: 0.6, wet: 1, loose: 1.0 });
  s.glaze({ shapes: [farFore.shape, farFoot], tint: TINT.moss, load: 0.8 }).glaze({ shapes: [farFore.shape, farFoot], tint: TINT.dusk, load: 0.6, wet: 0.6 });
  s.glaze({ shapes: [...lit], bare: [eye, ...pearls], tint: TINT.moss, load: 0.8, open: 0.7, loose: 0.35 }).glaze({ shapes: [Array.from({ length: 24 }, (_, i) => tail.at((i < 12 ? i : 23 - i) / 11 * 0.3, i < 12 ? 0.9 : -0.95))], tint: TINT.moss, load: 0.55, wet: 1, loose: 0.9 }).glaze({ shapes: old, tint: TINT.sand, load: 0.45, open: 0.5, loose: 0.2 }).glaze({ shapes: old, bare: [back.shape], tint: TINT.umber, load: 0.6, open: 0.5, wet: 0.8, loose: 0.2 });
  s.glaze({ shapes: [back.shape], bare: [band, hind.shape, fore.shape, skull], tint: TINT.moss, load: 0.45, wet: 0.9 }).glaze({ shapes: [band], bare: [skull, ...pearls], tint: TINT.umber, load: 0.75, loose: 0.3, wet: 0.5 }).glaze({ shapes: [hind.shape], tint: TINT.sienna, load: 0.35, wet: 0.9, open: 0.6 });
  s.glaze({ shapes: [stripe], bare: [back.shape], tint: TINT.umber, load: 0.5, loose: 0.2, wet: 0.7 });
  s.glaze({ shapes: blotches, bare: [hind.shape, fore.shape, ...pearls], tint: TINT.umber, load: 1.35, loose: 0.12, wet: 0.2 });
  s.glaze({ shapes: [skull], bare: [eye, throat], tint: TINT.umber, load: 0.7, open: 0.5, wet: 0.6 }).glaze({ shapes: [throat], bare: [eye], tint: TINT.moss, load: 0.55, loose: 0.2, wet: 0.7 });
  s.glaze({ shapes: [back.shape], bare: [hind.shape, fore.shape], tint: TINT.fir, deep: 2.0, load: 0.7, wet: 0.9 }).glaze({ shapes: [tail.shape], tint: TINT.dusk, deep: 0.9, load: 0.8, wet: 0.6 }).glaze({ shapes: [hind.shape, fore.shape, skull], bare: [eye], tint: TINT.fir, deep: 1.0, load: 0.6, wet: 0.7 });
  s.glaze({ shapes: [grown.shape], tint: TINT.rose, load: 0.30, open: 0.4, loose: 0.1 }).glaze({ shapes: [grown.shape], tint: TINT.mist, load: 0.6, loose: 0.1 }).glaze({ shapes: [grown.shape], tint: TINT.dusk, deep: 0.6, load: 0.5, wet: 0.5 });
  s.glaze({ shapes: [eye], tint: TINT.sand, load: 1.3, loose: 0 }).glaze({ shapes: [pupil], tint: TINT.night, load: 2.4, loose: 0, wet: 0.1 });
  return s.done();
}

function limb(s: Sketch, joints: Joint[], from: readonly [number, number]): Limb {
  const l = s.limb(joints, { weight: 0.45, base: 0.12, from });
  s.hatch(l.shape, { angle: 0.5, gap: 0.24, p: 0, tone: (x, y) => (inside(l.shape, x + 0.6, y + 0.6) ? 0 : 0.9) });
  s.pelt(l.shape, { gap: 0.44, len: 0.26, flow: (x, y) => x + y, p: 0.05, tone: () => 0.5 });
  return l;
}

/** Long, thin, jointed toes with a claw on each; the fourth is the longest, and on the hind foot by far. heel at x, y, toes along +x. */
function foot(s: Sketch, x: number, y: number, turn: number, k: number, long: number): XY[] {
  const at = placer(x, y, turn, k), tips: [number, number, number][] = [[-0.95, 1.9, 0.9], [-0.55, 3.0, 1], [-0.22, 3.9 * (0.5 + long * 0.5), 1], [0.08, 4.3 * long, 1], [0.62, 2.7, 0.9]];
  const toes = tips.map(([a, l, w]) => {
    const p = (r: number, h: number): XY => { const b = a * 0.62 + 0.16 * (r / l) ** 2; return at([[0.5 + Math.cos(b) * r - Math.sin(b) * h, Math.sin(b) * r * 0.72 + h]])[0]!; }, j = (r: number, q: number) => [...p(r, r > l * 0.9 ? 0 : -0.22 * Math.sin(r / l * 7)), q * k * w] as const;
    const t = s.limb([j(0, 0.42), j(l * 0.35, 0.32), j(l * 0.6, 0.32), j(l * 0.88, 0.24), j(l, 0.13)], { weight: 0.35, base: 0.14 });
    for (let i = 1; i < 6; i++) s.line([t.at(i / 6, -0.9), t.at(i / 6 + 0.02, 0), t.at(i / 6, 0.9)], 0.06);
    s.line([p(l * 0.97, 0), p(l * 1.10, -0.12), p(l * 1.22, 0.12)], [0.3, 0.16, 0]);
    return t.shape;
  });
  const palm = curve(at([[-1.0, -0.6], [0.2, -0.95], [1.2, -0.7], [1.5, 0], [1.1, 0.75], [0.1, 0.8], [-0.9, 0.5]]), true);
  s.over(palm); s.line(palm.slice(6, -4), [0.02, 0.12, 0.02]); s.pelt(palm, { gap: 0.4, len: 0.2, flow: () => turn, p: 0.05 });
  // One outline for the brush: palm and every toe.
  return [palm, ...toes].reduce<XY[]>((n, q) => [...n, ...q, q[0]!, palm[0]!], []);
}

/** Short, high and blunt for a lizard; plates on top, a row of shields along the lip. */
function head(s: Sketch): { skull: XY[]; eye: XY[]; pupil: XY[]; throat: XY[] } {
  const at = placer(40.6, 10.6, -0.16, 1.1), P = (...p: XY[]) => at(p);
  const skull = curve(P([-3.4, -1.7], [-1.6, -2.6], [0.4, -2.8], [2.0, -2.3], [3.6, -1.3], [4.9, -0.3], [5.4, 0.6], [5.0, 1.3], [3.6, 1.7], [1.6, 2.2], [-0.4, 2.8], [-2.2, 3.1], [-3.6, 2.8], [-4.2, 1.0]), true);
  s.over(skull);
  s.edge(P([-4.0, -1.5], [-3.4, -1.7], [-1.6, -2.6], [0.4, -2.8], [2.0, -2.3], [3.6, -1.3], [4.9, -0.3], [5.4, 0.6], [5.0, 1.3], [3.6, 1.7], [1.6, 2.2], [-0.4, 2.8], [-2.2, 3.1], [-3.4, 3.2]), -1, { weight: 0.45, base: 0.14 });
  const lip = curve(P([5.1, 0.75], [3.8, 0.75], [2.2, 0.95], [0.6, 1.35], [-0.7, 1.35], [-1.5, 1.0]), false, 0.2);
  s.line(lip, [0.14, 0.3, 0.2, 0.28, 0.06], { raw: true });
  for (const x of [4.2, 3.3, 2.4, 1.5, 0.6, -0.2]) { s.line(P([x, 0.1 + (3.5 - x) * 0.06], [x - 0.05, 0.72 + (4 - x) * 0.11]), 0.08); s.line(P([x, 0.9 + (4 - x) * 0.11], [x - 0.15, 1.5 + (4 - x) * 0.13]), 0.07); }
  s.line(P([4.6, 0.15], [3.0, 0.1], [1.9, 0.35]), [0.04, 0.1, 0]);
  // Plates.
  s.line(P([3.8, -0.9], [2.4, -1.2], [1.2, -1.75], [-0.6, -1.85], [-2.6, -1.3]), [0.05, 0.16, 0.2, 0.14, 0]);
  for (const [a, b] of [[[3.2, -1.55], [2.9, -1.1]], [[2.2, -2.2], [1.9, -1.35]], [[0.6, -2.75], [0.5, -1.85]], [[-1.0, -2.75], [-0.9, -1.85]], [[-2.3, -2.25], [-2.1, -1.5]]] as [XY, XY][]) s.line(P(a, b), 0.12);
  s.blot(P([4.45, -0.35], [4.7, -0.5], [4.85, -0.2], [4.6, -0.1]), 0.2);
  // Lid, golden ring, round pupil.
  const ring = (rx: number, ry: number): XY[] => P(...Array.from({ length: 8 }, (_, i): XY => [1.0 + Math.cos(i * 0.785) * rx, -0.55 + Math.sin(i * 0.785) * ry]));
  s.over(curve(ring(1.1, 0.85), true)); s.line([...ring(1.1, 0.85), ring(1.1, 0.85)[0]!], [0.05, 0.1, 0.04, 0.24, 0.2]);
  const eye = curve(ring(0.78, 0.62), true, 0.12); s.line(eye, 0.2, { raw: true }); s.hatch(curve(ring(0.44, 0.46), true, 0.1), { angle: 0.5, gap: 0.07, p: 0.5, layer: 'contour', wobble: 0 });
  const [gx, gy] = P([0.84, -0.74])[0]!; s.over(curve([[gx - 0.15, gy - 0.13], [gx + 0.12, gy - 0.15], [gx + 0.1, gy + 0.09], [gx - 0.14, gy + 0.1]], true, 0.06));
  s.line(P([-0.2, -0.9], [0.6, -1.5], [1.6, -1.35], [2.2, -0.8]), [0.05, 0.32, 0.2, 0.02]);
  // The ear is an open hole well behind the mouth.
  const ear = P([-2.4, 0.5], [-2.0, -0.1], [-1.55, 0.3], [-1.6, 1.2], [-2.1, 1.5]); s.blot(ear, 0.12); s.line([...ear, ear[0]!], 0.14);
  const collar = curve(P([-1.0, 3.0], [-2.2, 3.4], [-3.6, 3.3]), false); collar.forEach(([x, y], i) => { if (i % 3 === 0) s.line([[x + 0.2, y - 0.3], [x - 0.05, y + 0.1], [x - 0.35, y + 0.05]], [0.08, 0.2, 0.04]); });
  const throat = curve(P([5.0, 1.0], [3.4, 1.0], [0.6, 1.5], [-1.4, 1.6], [-3.6, 1.6], [-3.7, 2.9], [-2.2, 3.1], [1.6, 2.2], [4.8, 1.4]), true);
  s.pelt(skull, { gap: 0.42, len: 0.22, flow: (x) => x, p: 0.04, tone: (x, y) => (inside(throat, x, y) ? 0.5 : x < 39.6 ? 0.6 : 0) });
  s.hatch(skull, { angle: 0.75, gap: 0.22, p: 0, tone: (x, y) => (inside(skull, x + 0.7, y + 1.1) ? 0 : 0.9) });
  return { skull, eye, pupil: curve(ring(0.52, 0.54), true, 0.1), throat };
}

/** Flat on top, broken off in front. */
function stone(s: Sketch): XY[] {
  const rim: XY[] = [[1.2, 33.4], [2.4, 27.6], [6.4, 22.6], [14, 19.4], [25, 17.8], [37, 18.6], [46.4, 22.4], [50.6, 27.4], [50.2, 31.4]], front: XY[] = [[50.2, 31.4], [46.4, 35.2], [39.6, 38.2], [30, 40.0], [19, 40.3], [9.4, 38.6], [3.4, 36.4], [1.2, 33.4]];
  s.edge(rim, -1, { base: 0.04, weight: 0.15 }); s.edge(front, -1, { base: 0.1, weight: 0.5 });
  const shape = curve([...rim, ...front.slice(1, -1)], true), foot = front.map(([x, y], i): XY => [x + (x - 26) * 0.02, y + 1.6 + 1.2 * Math.sin(i * 0.5)]);
  s.edge(foot.slice(0, 7), -1, { base: 0.04, weight: 0.4, search: false });
  s.hatch(curve([...front.slice(0, 7), ...foot.slice(0, 7).reverse()], true), { angle: 1.25, gap: 0.3, p: 0.03 });
  for (const q of [[[41.4, 37.3], [38.6, 33.6], [40.2, 31.6], [44.6, 30.2]], [[2.9, 30.4], [3.6, 31.6], [3.0, 33.0]], [[44.8, 22.2], [43.0, 24.0], [45.8, 25.2], [48.4, 24.8]]] as XY[][]) s.line(q, [0.24, 0.1, 0.12, 0]);
  s.pelt(shape, { gap: 1.05, len: 0.3, flow: (x) => x * 2, p: 0.05, tone: () => 0.4 });
  for (const [x, y, r] of [[45.2, 27.6, 1.5], [47.2, 29.6, 0.9], [26.4, 32.6, 1.2], [3.9, 27.2, 0.8]] as const) for (const w of [1, 0.55]) s.line(Array.from({ length: 13 }, (_, i): XY => { const a = i / 12 * 6.283, q = r * w * (0.8 + 0.25 * Math.sin(i * 2.7 + x)); return [x + Math.cos(a) * q, y + Math.sin(a) * q * 0.55]; }), [0.02, 0.1, 0.03, 0.08]);
  return curve([...rim, ...foot.slice(1, -1)], true);
}
