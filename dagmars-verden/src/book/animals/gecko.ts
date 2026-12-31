import type { XY } from '../pencil';
import { TINT } from '../glaze';
import { curve, inside, placer, Sketch, type Drawn, type Joint, type Limb } from '../sketch';

/** A tokay on its way up a stem. One hand has just let go: it peels its toes off from the tips, so the pads show. About 32 x 46 units. */
export function gecko(): Drawn {
  const s = new Sketch(89);
  stem(s);
  const hr = limb(s, [[23.6, 28.0, 2.2], [27.0, 27.6, 2.05], [30.6, 28.8, 1.35], [30.6, 31.0, 1.15], [29.4, 34.0, 0.95], [28.7, 36.2, 0.78]], 0.45);
  const footHR = hand(s, 28.6, 37.2, 2.75, 1.02, false);
  const fr = limb(s, [[23.6, 15.0, 1.8], [27.0, 16.6, 1.6], [30.6, 16.6, 1.15], [31.9, 15.4, 1.05], [33.4, 12.6, 0.88], [34.3, 10.4, 0.72]], 0.4);
  const footFR = hand(s, 34.8, 9.4, 0.55, 1.12, true);
  const fl = limb(s, [[20.6, 16.2, 1.8], [17.4, 17.6, 1.6], [14.4, 17.2, 1.15], [13.4, 15.8, 1.05], [13.8, 12.4, 0.9], [14.3, 10.2, 0.74]], 0.3);
  const footFL = hand(s, 14.4, 9.2, -0.12, 1.0, false);
  const hl = limb(s, [[20.4, 28.2, 2.2], [17.0, 26.4, 2.0], [13.4, 25.8, 1.35], [12.7, 27.6, 1.15], [13.2, 30.4, 0.98], [13.8, 32.2, 0.8]], 0.3);
  const footHL = hand(s, 13.9, 33.2, 3.35, 1.02, false);

  // Head, back and tail are one line that swings from side to side.
  const back = s.limb([[24.6, 9.0, 1.75], [23.4, 11.4, 1.7], [22.4, 14.0, 2.25], [21.2, 18.0, 2.75], [20.6, 22.0, 2.95], [21.2, 26.0, 2.55], [22.4, 29.4, 2.05], [23.6, 32.4, 1.45], [24.2, 35.6, 1.35], [23.4, 39.2, 1.1], [21.0, 42.4, 0.82], [17.6, 44.0, 0.55], [14.4, 43.6, 0.3], [12.6, 42.4, 0.14]], { weight: 0.45, base: 0.12, cap: true });
  const across = (x: number, y: number) => { let best = 1e9, k = 0; for (let i = 0; i <= 60; i++) { const m = back.at(i / 60, 0), a = back.at(i / 60, 1), d = Math.hypot(x - m[0], y - m[1]); if (d < best) { best = d; k = ((x - m[0]) * (a[0] - m[0]) + (y - m[1]) * (a[1] - m[1])) / (Math.hypot(a[0] - m[0], a[1] - m[1]) ** 2 || 1); } } return k; };
  // at(u, -1) lies to the right as it climbs: that is the side in shade.
  s.hatch(back.shape, { angle: 0.35, gap: 0.24, p: 0, bow: 0.4, tone: (x, y) => Math.max(0, -across(x, y) - 0.12) * 1.05 });
  s.hatch(back.shape, { angle: 1.15, gap: 0.25, p: 0, tone: (x, y) => Math.max(0, -across(x, y) - 0.5) * 1.5 });
  // Granular skin: rows of small scales, a larger bead here and there.
  s.pelt(back.shape, { gap: 0.44, len: 0.2, flow: (x) => x, p: 0.03, tone: (x, y) => (y < 38 && Math.abs(across(x, y)) < 0.9 ? 0.6 : 0) });
  const spots: XY[][] = [], spot = (u: number, k: number, r: number) => { const [x, y] = back.at(u, k), q = curve(Array.from({ length: 7 }, (_, i): XY => { const a = i / 7 * 6.283, w = r * (0.94 + 0.1 * Math.sin(i * 2.6 + u * 40)); return [x + Math.cos(a) * w, y + Math.sin(a) * w * 0.9]; }), true, 0.12); spots.push(q); s.line(q, 0.03, { raw: true }); };
  for (let i = 0; i < 11; i++) { const u = 0.115 + i * 0.041, n = i % 2; for (const k of n ? [-0.66, 0.0, 0.68] : [-0.34, 0.34]) spot(u, k, 0.52 + 0.12 * Math.sin(i * 1.9 + k * 5)); }
  for (let i = 0; i < 9; i++) { const u = 0.60 + i * 0.041, m = back.at(u + 0.004, 0); s.line([back.at(u, -0.92), m, back.at(u, 0.92)], 0.1); s.line([back.at(u + 0.016, -0.92), back.at(u + 0.020, 0), back.at(u + 0.016, 0.92)], 0.06); const a = back.at(u, -1), b = back.at(u, 1), c = back.at(u + 0.016, 1), d = back.at(u + 0.016, -1); spots.push([a, b, c, d]); }
  const [skull, eyes, dots] = head(s);
  spots.push(...dots);

  const legs = [fl.shape, fr.shape, hl.shape, hr.shape], feet = [...footFL, ...footFR, ...footHL, ...footHR], all = [back.shape, skull, ...legs, ...feet], thrown = (dx: number, dy: number) => [back.shape, skull, fl.shape, hl.shape, hr.shape, ...footFL, ...footHL, ...footHR].map((q) => q.map(([x, y]): XY => [Math.min(x + dx, 31.4), y + dy]));
  s.glaze({ shapes: [curve([[14.6, 43.6], [12.6, 38], [13.8, 27], [12.6, 18], [13.6, 9], [15.4, 2.6], [21, 0.8], [27, 1.6], [31.0, 0.0], [31.4, 14], [31.0, 28], [31.8, 43], [27, 46], [20, 44.6]], true)], bare: all, tint: TINT.moss, load: 0.48, loose: 1.2, wet: 0.6 }).glaze({ shapes: [curve([[30.8, 1.4], [31.4, 7], [31.7, 14], [31.4, 28], [31.9, 41], [31.4, 45.2], [29.2, 40], [28.0, 30], [27.4, 14], [29.0, 6]], true)], bare: all, tint: TINT.fir, load: 0.42, wet: 1, loose: 0.9 });
  s.glaze({ shapes: thrown(1.5, 1.1), bare: all, tint: TINT.fir, load: 0.7, wet: 0.4, loose: 0.3 });
  s.glaze({ shapes: all, bare: eyes, tint: TINT.slate, open: 0.5, load: 0.6, loose: 0.3 }).glaze({ shapes: [...legs, ...feet], tint: TINT.slate, load: 0.5, loose: 0.2 }).glaze({ shapes: [back.shape, skull], bare: eyes, tint: TINT.sea, load: 0.4, open: 1.0, wet: 0.9 });
  s.glaze({ shapes: [back.shape, skull], bare: eyes, tint: TINT.dusk, deep: 1.7, load: 0.9, wet: 0.7 }).glaze({ shapes: legs, tint: TINT.dusk, deep: 0.7, load: 0.7, wet: 0.5 });
  s.glaze({ shapes: spots, tint: TINT.coral, load: 1.25, loose: 0.1, wet: 0.1 }).glaze({ shapes: footFR, tint: TINT.rose, load: 0.7, loose: 0.2 }).glaze({ shapes: eyes, tint: TINT.sand, load: 1.0, loose: 0.1 });
  return s.done();
}

function limb(s: Sketch, joints: Joint[], weight: number): Limb {
  const l = s.limb(joints, { weight, base: 0.1, from: [0.1, 0.1] });
  s.pelt(l.shape, { gap: 0.44, len: 0.2, flow: (x) => x, p: 0.02, tone: () => 0.45 });
  s.hatch(l.shape, { angle: 0.4, gap: 0.24, p: 0, tone: (x, y) => (inside(l.shape, x + 0.55, y + 0.5) ? 0 : 0.85) });
  return l;
}

/** Five toes, each a thin stalk that widens to a pad; across the pad run the folds that do the holding. turn 0: fingers up. under: seen from below, tips bent back. */
function hand(s: Sketch, x: number, y: number, turn: number, k: number, under: boolean): XY[][] {
  const at = placer(x, y, turn, k), out: XY[][] = [];
  const palm = curve(at([[-0.85, 1.1], [-1.15, 0.1], [-0.8, -0.8], [0, -1.05], [0.8, -0.8], [1.15, 0.1], [0.85, 1.1]]), true);
  for (const [a, l] of [[-1.75, 3.0], [-0.92, 3.9], [-0.12, 4.3], [0.66, 4.0], [1.55, 3.1]] as const) {
    const bow = a * 0.16, p = (r: number, side = 0): XY => { const h = a + bow * r / l; return [Math.sin(h) * r + Math.cos(h) * side, -Math.cos(h) * r + Math.sin(h) * side]; };
    const wide = under ? 1.12 : 1, m = (r: number, w: number) => { const [u, v] = at([p(r * l)])[0]!; return [u, v, w * k * wide] as const; };
    const toe = s.limb([m(0.12, 0.36), m(0.36, 0.33), m(0.52, 0.52), m(0.70, 0.78), m(0.86, 0.76), m(0.96, 0.52), m(1.0, 0.12)], { base: 0.12, weight: 0.35 });
    out.push(toe.shape);
    const folds = under ? 11 : 6, e = under ? 0.94 : 0.8;
    for (let i = 0; i < folds; i++) { const u = 0.50 + i * (under ? 0.042 : 0.075), dip = (v: number) => toe.at(Math.min(1, u + 0.03 * (1 - v * v)), v * e); s.line([-1, -0.5, 0, 0.5, 1].map(dip), under ? 0.08 : 0.04); }
    // A claw of almost nothing.
    s.line(at([p(l * 0.98), p(l * 1.08), p(l * 1.15, a > 0 ? 0.12 : -0.12)]), [0.24, 0.1, 0]);
  }
  s.over(palm); s.line(palm.slice(6, -6), [0.02, 0.1, 0.02]);
  if (under) s.pelt(palm, { gap: 0.36, len: 0.24, flow: () => turn, p: 0.08 });
  return [...out, palm];
}

/** Seen from above and a little from the right: a wide flat wedge, and eyes that stand out of it. */
function head(s: Sketch): [XY[], XY[][], XY[][]] {
  const at = placer(25.2, 6.9, 0.30, 1.16), P = (...p: XY[]) => at(p);
  const shape = s.form(P([-1.5, 4.2], [-2.7, 2.6], [-3.05, 0.9], [-2.75, -0.8], [-2.2, -2.6], [-1.3, -4.4], [-0.3, -5.2], [0.7, -5.1], [1.6, -4.2], [2.4, -2.4], [2.9, -0.6], [3.1, 1.2], [2.6, 2.8], [1.5, 4.2]), { base: 0.14, weight: 0.4 });
  s.over(curve(P([-1.5, 3.4], [1.5, 3.4], [1.5, 5.2], [-1.5, 5.2]), true));
  // The mouth runs all the way round, just inside the edge.
  s.line(P([2.75, 1.2], [2.35, -0.8], [1.8, -2.7], [0.9, -4.2], [0.2, -4.65], [-0.6, -4.4], [-1.5, -3.0], [-2.1, -1.4]), [0.03, 0.16, 0.12, 0.1, 0.04]);
  for (const x of [-0.45, 0.7]) s.blot(P([x - 0.16, -3.9], [x + 0.05, -4.1], [x + 0.2, -3.9], [x, -3.72]), 0.2);
  const eyes: XY[][] = [];
  for (const [x, y, k, t] of [[-2.35, -0.55, 0.92, -0.20], [2.35, -0.6, 1.0, 0.22]] as const) {
    const e = placer(...(at([[x, y]])[0] as [number, number]), 0.30 + t, k * 1.02), lid = s.form(e([[-0.86, 1.0], [-1.2, 0], [-0.86, -1.0], [0, -1.42], [0.86, -1.0], [1.2, 0], [0.86, 1.0], [0, 1.42]]), { base: 0.2, weight: 0.25, search: false });
    const iris = curve(e([[-0.68, 0.78], [-0.96, 0], [-0.68, -0.78], [0, -1.12], [0.68, -0.78], [0.96, 0], [0.68, 0.78], [0, 1.12]]), true, 0.15);
    eyes.push(iris); s.line(iris, 0.08, { raw: true });
    // A slit, as in daylight.
    for (const d of [-0.07, 0, 0.07]) s.line(e([[d, -0.94], [d * 2.4, -0.45], [d * 1.4, 0], [d * 2.4, 0.45], [d, 0.94]]), [0.2, 0.6, 0.5, 0.6, 0.2]);
    s.hatch(lid, { angle: 0.6, gap: 0.16, p: 0.05, tone: (a, b) => (inside(iris, a, b) ? 0 : 1) });
  }
  for (const k of [-1, 1]) s.blot(P([k * 2.5 - 0.14, 1.9], [k * 2.5 + 0.1, 1.6], [k * 2.5 + 0.18, 2.1], [k * 2.5, 2.35]), 0.24);
  s.line(P([-1.0, -1.6], [-0.6, -0.4], [-0.9, 1.2]), [0, 0.05, 0]); s.line(P([1.1, -1.6], [0.8, -0.4], [1.0, 1.2]), [0, 0.05, 0]);
  s.pelt(shape, { gap: 0.4, len: 0.18, flow: (x) => x, p: 0.03, tone: (x, y) => (eyes.some((q) => inside(q, x, y)) ? 0 : 0.6) });
  s.hatch(shape, { angle: 0.55, gap: 0.22, p: 0, tone: (x, y) => (inside(shape, x + 1.5, y + 0.6) || eyes.some((q) => inside(q, x, y)) ? 0 : 0.85) });
  const dots = ([[0.1, -2.6, 0.3], [-0.6, -1.0, 0.32], [0.7, -0.8, 0.34], [0.0, 0.6, 0.4], [-1.3, 1.7, 0.38], [1.4, 1.7, 0.38], [0.1, 2.3, 0.42]] as const).map(([x, y, r]) => { const q = curve(P([x - r, y], [x - r * 0.3, y - r], [x + r, y - r * 0.3], [x + r * 0.5, y + r * 0.9], [x - r * 0.5, y + r * 0.8]), true, 0.1); s.line(q, 0.02, { raw: true }); return q; });
  return [shape, eyes, dots];
}

/** Smooth bark with long fibres; it goes on above and below the sheet. */
function stem(s: Sketch) {
  const left: XY[] = [[11.4, 45.8], [11.8, 38], [11.2, 30], [11.6, 20], [11.0, 10], [11.5, -0.4]], right: XY[] = [[31.3, 0], [31.7, 10], [31.2, 20], [31.8, 30], [31.4, 38], [32.2, 46.2]];
  const shape = curve([...left, ...right], true);
  s.edge(left, -1, { base: 0.1, weight: 0.2, taper: 0.12 }); s.edge(right, -1, { base: 0.1, weight: 0.4, taper: 0.12 });
  // Closer together where it curves away.
  for (let i = 0; i < 74; i++) {
    const k = Math.sin((i / 73 - 0.36) * 2.4) / 1.02, x = 21.2 + k * 10, y = (i * 17.3) % 40, h = 4 + (i * 7.7) % 9, edge = Math.max(0, k);
    if (x < 11.8 || x > 31.3) continue;
    s.line([[x, y + 1], [x + 0.18 * Math.sin(i), y + 1 + h * 0.5], [x + 0.1 * Math.sin(i * 2.1), Math.min(45, y + 1 + h)]], [0, 0.03 + 0.12 * edge, 0]);
  }
  s.hatch(shape, { angle: 1.55, gap: 0.3, p: 0.02, wobble: 0.1, tone: (x, y) => Math.max(0, (x - 26.8) / 5) * Math.min(1, y / 6, (46 - y) / 6) });
  for (const [y, w] of [[7.0, 0.5], [24.0, 0.4], [40.6, 0.5]] as const) for (const d of [0, 0.5]) s.line([[11.5, y + d], [15.5, y + 1.4 + d + w], [21.5, y + 2.0 + d + w], [27.5, y + 1.4 + d + w], [31.5, y + d - 0.1]], [0.12, 0.05, 0.02, 0.08, 0.16]);
}
