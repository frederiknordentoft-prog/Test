import type { XY } from '../pencil';
import { TINT } from '../glaze';
import { curve, inside, Sketch, type Drawn } from '../sketch';

/** A sperm whale on its way down, the light it came from behind it. The small fish are there to be measured against. About 46 x 50 units. */
export function whale(): Drawn {
  const s = new Sketch(139);
  // Its own axes: u runs from the notch of the flukes (0) to the snout (46), v from back (-) to belly (+), bent along the dive.
  const mid = curve([[45.4, 5.4], [39.4, 7.4], [33.6, 11.6], [28.8, 17.6], [25.0, 24.6], [21.8, 32.4], [19.0, 40.6], [17.0, 47.0]], false, 0.1);
  const step: number[] = [0]; for (let i = 1; i < mid.length; i++) step.push(step[i - 1]! + Math.hypot(mid[i]![0] - mid[i - 1]![0], mid[i]![1] - mid[i - 1]![1]));
  const full = step.at(-1)!, place = (u: number, v: number): XY => {
    const d = u / 46 * full; let i = 0; while (i < mid.length - 2 && step[i + 1]! < d) i++;
    const a = mid[Math.max(0, i - 8)]!, b = mid[Math.min(mid.length - 1, i + 8)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l, e = d - step[i]!;
    return [mid[i]![0] + tx * e + ty * v, mid[i]![1] + ty * e - tx * v];
  };
  const P = (...p: XY[]): XY[] => p.map(([u, v]) => place(u, v));
  const own = (x: number, y: number): XY => { let k = 0, d = 1e9; for (let i = 0; i < mid.length; i += 3) { const e = Math.hypot(mid[i]![0] - x, mid[i]![1] - y); if (e < d) { d = e; k = i; } } const a = mid[Math.max(0, k - 8)]!, b = mid[Math.min(mid.length - 1, k + 8)]!; return [step[k]! / full * 46, (x - mid[k]![0]) * (b[1] - a[1]) - (y - mid[k]![1]) * (b[0] - a[0]) > 0 ? d : -d]; };

  const top: XY[] = [[46.2, 1.4], [46.3, -1.4], [45.6, -3.6], [43.6, -4.7], [40.0, -5.0], [35.6, -4.9], [32.4, -4.5], [29.4, -4.8], [25.6, -5.2], [21.6, -5.0], [19.2, -4.9], [17.4, -5.3], [15.9, -4.5], [14.2, -3.5], [11.0, -2.6], [8.0, -1.8], [5.0, -1.1], [2.4, -0.9]];
  const under: XY[] = [[2.4, 0.9], [5.0, 1.3], [7.6, 2.3], [10.6, 3.1], [14.0, 4.3], [18.0, 5.5], [22.4, 6.1], [26.6, 5.9], [30.4, 5.2], [32.6, 4.3]], head: XY[] = [[34.2, 3.2], [37.6, 2.8], [41.4, 2.5], [44.6, 2.2]];
  // Flukes first: one towards us, one foreshortened beyond the stock.
  const fluke = (k: number, f: number): XY[] => P([4.2, 0.5 * k], [2.4, 2.0 * k * f], [0.4, 4.4 * k * f], [-2.4, 6.9 * k * f], [-4.7, 8.2 * k * f], [-5.1, 7.6 * k * f], [-4.5, 5.6 * k * f], [-3.9, 3.4 * k * f], [-3.3, 1.4 * k * f], [-2.0, 0.25 * k], [-0.6, 0.0], [1.0, -0.2 * k]);
  const far = s.form(cw(fluke(-1, 0.62)), { weight: 0.35 }), near = s.form(cw(fluke(1, 1)), { weight: 0.4 });

  const body = cw(curve(P(...top, ...under, ...head, [46.0, 2.0]), true));
  // The lower jaw: a narrow rod under all that forehead, hanging a little open.
  const jaw = cw(curve(P([32.4, 4.1], [35.0, 4.3], [38.6, 4.5], [42.0, 4.7], [43.6, 4.9], [44.0, 5.5], [43.4, 6.0], [40.0, 6.1], [36.0, 6.1], [32.6, 5.8], [30.0, 5.3]), true));
  const mouth = cw(curve(P([33.0, 3.7], [36.0, 3.0], [41.4, 2.6], [43.8, 2.7], [43.4, 4.9], [40.0, 4.8], [36.0, 4.5]), true));
  s.over(mouth); s.over(jaw);
  s.edge(jaw, -1, { raw: true, weight: 0.3, base: 0.12, taper: 0.03, search: false });
  s.over(body);
  s.edge(P(...top), 1, { weight: 0.3, base: 0.12 }); s.edge(P(...under), 1, { weight: 0.55, base: 0.14, search: false }); s.edge(P([32.0, 4.5], ...head, [46.0, 2.0], [46.3, 1.0]), 1, { weight: 0.5, base: 0.14, search: false });
  for (let u = 35.0; u < 43.4; u += 0.72) s.line(P([u - 0.14, 4.6 + (u - 35) * 0.03], [u + 0.03, 3.9], [u + 0.2, 4.6 + (u - 35) * 0.03]), 0.08);
  s.line(P([44.4, 2.9], [40.0, 3.2], [35.6, 3.5], [33.0, 4.0], [32.0, 3.8]), [0.03, 0.06, 0.12, 0.28, 0.06]);

  // Short flipper, square at the end, folded against the side.
  const flipper = s.form(cw(P([30.2, 3.0], [28.6, 2.6], [26.6, 3.9], [24.4, 6.0], [23.3, 7.6], [23.7, 8.5], [25.2, 8.4], [27.6, 7.3], [29.8, 5.3], [30.7, 4.0])), { weight: 0.5 });
  s.hatch(flipper, { angle: 2.4, gap: 0.26, p: 0.04, tone: (x, y) => (inside(flipper, x + 0.8, y + 0.6) ? 0.15 : 0.9) });
  for (const d of [0.9, 1.9, 2.9]) s.line(P([28.6 - d * 0.5, 3.4 + d * 0.75], [26.6 - d * 0.3, 5.2 + d * 0.62], [24.9, 6.9 + d * 0.3]), [0, 0.06, 0]);

  // Skin like a dried plum behind the head, stretched smooth over the forehead.
  const clear = (x: number, y: number) => !inside(flipper, x, y), along = (x: number, y: number) => { const [u] = own(x, y), a = place(Math.max(0, u - 1), 0), b = place(Math.min(46, u + 1), 0); return Math.atan2(b[1] - a[1], b[0] - a[0]); };
  s.pelt(body, { gap: 0.56, len: 1.5, flow: along, bend: 0.5, p: 0.07, tone: (x, y) => { const [u, v] = own(x, y); return !clear(x, y) || u > 33 || u < 4 ? 0 : Math.min(0.75, (33 - u) / 7) * (0.35 + Math.max(0, (v + 3) / 9)); } });
  for (let i = 0; i < 34; i++) { const u = 8 + (i * 7.31) % 21, v = -3.0 + (i * 2.83) % 7.0, l = 1.6 + (i * 1.37) % 1.8, w = 0.22; if (Math.abs(v) < 1.0 + u * 0.15 && clear(...place(u, v))) s.line(Array.from({ length: 7 }, (_, j) => place(u + l * j / 6, v + w * Math.sin(j * 1.9 + i))), [0, 0.18, 0.06, 0.16, 0]); }
  // It rounds away below; the forehead keeps one long core of shade.
  s.hatch(body, { angle: 1.15, gap: 0.27, p: 0.02, bow: -0.5, tone: (x, y) => { const [u, v] = own(x, y); return clear(x, y) ? (v - 1.0 + Math.max(0, u - 32) * 0.09) / 3.6 : 0; } });
  s.hatch(body, { angle: 0.25, gap: 0.28, p: 0.03, tone: (x, y) => { const [u, v] = own(x, y); return clear(x, y) ? (v - 2.7 + Math.max(0, u - 32) * 0.14) / 2.2 * (u > 8 ? 1 : 0) : 0; } });
  for (const d of [0.25, 0.5, 0.75]) s.line(P([1.4, 1.2 + d], [-1.4, 3.6 * (0.6 + d * 0.6)], [-3.6, 7.2 * (0.35 + d * 0.62)]), [0.04, 0.08, 0]);
  for (const q of [near, far]) s.hatch(q, { angle: q === near ? 1.3 : 0.2, gap: 0.3, p: 0, tone: (x, y) => (inside(q, x + 1.1, y + 0.9) ? 0.2 : 0.9) });
  // The case: one faint seam where skull and forehead meet, and a groove from the blowhole side.
  s.line(P([33.2, -3.8], [34.0, -2.2], [34.0, -0.4], [33.2, 1.2]), [0, 0.1, 0.08, 0]); s.line(P([45.4, -3.0], [42.0, -3.5], [38.0, -3.4], [35.4, -2.8]), [0.05, 0.12, 0.03, 0]);
  s.line(P([45.9, -3.1], [45.3, -3.5], [44.5, -3.5]), [0.1, 0.34, 0.06]);
  // Knuckles down the ridge behind the hump.
  for (const [u, v] of [[15.2, -3.5], [13.2, -2.7], [11.4, -2.2], [9.6, -1.8], [8.0, -1.4]] as const) s.line(P([u + 0.8, v + 0.45], [u, v - 0.18], [u - 0.8, v + 0.5]), [0.02, 0.16, 0.04]);
  // Old rings and scratches about the mouth.
  for (const [u, v, r] of [[43.4, 0.2, 0.42], [44.2, -1.0, 0.3], [41.8, 1.2, 0.36], [42.6, -0.8, 0.26], [40.2, 0.5, 0.3]] as const) { const q = curve(Array.from({ length: 7 }, (_, i) => place(u + Math.cos(i * 0.898) * r, v + Math.sin(i * 0.898) * r)), true, 0.1); s.line(q, 0.03, { raw: true }); }
  for (const [u, v, l] of [[44.6, 1.0, 5.0], [43.8, -2.0, 4.2], [41.0, -1.4, 4.6], [39.4, 1.6, 3.4]] as const) for (const d of [0, 0.32]) s.line(P([u, v + d], [u - l * 0.5, v + d + 0.35], [u - l, v + d + 0.15]), [0, 0.07, 0]);
  const eye = sight(s, P);
  // Somebody else's evening walk.
  const fish: XY[][] = [];
  for (let i = 0; i < 22; i++) { const a = i * 2.4, d = Math.sqrt(i / 22), x = 38.6 + Math.cos(a) * d * 7.0, y = 38.4 + Math.sin(a) * d * 3.6 - Math.cos(a) * d * 1.2, k = 0.55 + 0.18 * Math.sin(i * 2.1), q = curve([[x - k, y + 0.1 * k], [x, y - 0.30 * k], [x + 0.85 * k, y - 0.02], [x + 1.35 * k, y - 0.34 * k], [x + 1.3 * k, y + 0.36 * k], [x + 0.85 * k, y + 0.08], [x, y + 0.34 * k]], true, 0.12); fish.push(q); s.line(q, 0.08, { raw: true }); s.line([[x - k * 0.62, y], [x - k * 0.5, y + 0.02]], 0.2); }

  const all = [body, jaw, near, far, flipper], sea = (k: number): XY[] => curve(([[9, 4], [18, 1], [30, 0.4], [40, 1.0], [49, 3], [50.5, 12], [49.4, 24], [50, 36], [46, 46], [36, 50.5], [24, 51.8], [12, 50], [5, 42], [4.6, 30], [6.2, 18]] as const).map(([x, y]): XY => [27.5 + (x - 27.5) * k, 26 + (y - 26) * k]), true);
  // Shafts of light from above are simply paper that was never wetted.
  const shaft = (x: number, w: number, l: number): XY[] => curve([[x, -2], [x + w, -2], [x + w * 1.5 - l * 0.30, l * 0.55], [x + w * 0.9 - l * 0.52, l], [x + w * 0.3 - l * 0.50, l * 0.98], [x + w * 0.1 - l * 0.27, l * 0.5]], true), shafts = [shaft(17.0, 2.0, 21), shaft(23.5, 2.6, 27), shaft(31.0, 1.7, 15)];
  s.glaze({ shapes: [sea(1)], bare: [...shafts, ...all], tint: TINT.sea, load: 0.50, wet: 1, loose: 1.0 });
  s.glaze({ shapes: [curve([[3, 19], [12, 16], [22, 18], [36, 14], [51, 17], [50, 30], [51, 40], [44, 48], [30, 52], [14, 51], [4, 43], [3, 30]], true)], bare: [...all, shafts[1]!], tint: TINT.sea, load: 0.62, wet: 1, loose: 1.4 });
  s.glaze({ shapes: [curve([[5, 34], [14, 31], [26, 34], [38, 30], [49, 33], [48, 43], [40, 49], [26, 51.4], [12, 49.6], [5, 42]], true)], bare: all, tint: TINT.night, load: 0.62, wet: 1, loose: 1.4 });
  s.glaze({ shapes: [far], tint: TINT.slate, load: 0.9 }).glaze({ shapes: [far], tint: TINT.dusk, load: 0.6, wet: 0.7 });
  s.glaze({ shapes: [near], tint: TINT.slate, load: 0.7, open: 0.5 }).glaze({ shapes: [body, flipper], bare: [eye], tint: TINT.slate, open: 1.1, load: 0.95, loose: 0.2 }).glaze({ shapes: [body, near], bare: [eye], tint: TINT.umber, load: 0.5, open: 2.0, wet: 0.9, loose: 0.6 });
  s.glaze({ shapes: [body], bare: [eye, flipper], tint: TINT.dusk, deep: 3.0, load: 1.0, wet: 1 }).glaze({ shapes: [body, near], bare: [eye, flipper], tint: TINT.night, deep: 1.5, load: 0.75, wet: 0.9 }).glaze({ shapes: [flipper], tint: TINT.dusk, deep: 0.9, load: 0.9, wet: 0.6 });
  s.glaze({ shapes: [jaw], tint: TINT.umber, load: 0.6, loose: 0.1, open: 0.35 }).glaze({ shapes: [mouth], bare: [jaw], tint: TINT.rose, load: 0.8, loose: 0.1, wet: 0.5 }).glaze({ shapes: [jaw], tint: TINT.dusk, deep: 0.45, load: 0.9, loose: 0.1, wet: 0.6 });
  s.glaze({ shapes: [eye], tint: TINT.umber, load: 2.2, loose: 0, wet: 0.2 });
  s.glaze({ shapes: fish, tint: TINT.night, load: 0.8, loose: 0.1 });
  return s.done();
}

/** Forms are drawn clockwise; a bent axis may turn them over. */
function cw(p: XY[]): XY[] { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[i]!, r = p[(i + 1) % p.length]!; a += q[0] * r[1] - r[0] * q[1]; } return a > 0 ? p : p.reverse(); }

/** Low, just behind the corner of the mouth, and absurdly small. */
function sight(s: Sketch, P: (...p: XY[]) => XY[]): XY[] {
  const at = (r: number, k: number, n = 8): XY[] => P(...Array.from({ length: n }, (_, i): XY => { const a = i / n * 6.283; return [31.0 + Math.cos(a) * r, 2.3 + Math.sin(a) * r * k]; }));
  for (const r of [1.5, 1.1]) s.line([...at(r, 0.72), at(r, 0.72)[0]!], [0.02, 0.14, 0.05, 0.1, 0.02]);
  const eye = cw(curve(at(0.62, 0.68), true, 0.12));
  s.over(eye); s.blot(at(0.5, 0.72), 0.5);
  const [x, y] = P([31.1, 2.1])[0]!; s.over(curve([[x - 0.14, y - 0.13], [x + 0.08, y - 0.15], [x + 0.06, y + 0.06], [x - 0.14, y + 0.07]], true, 0.06));
  s.line(P([32.2, 1.6], [31.0, 1.3], [29.8, 1.7]), [0.02, 0.22, 0.02]); s.line(P([32.6, 1.1], [31.0, 0.7], [29.4, 1.2]), [0, 0.09, 0]); s.line(P([29.6, 2.4], [28.8, 2.3], [28.0, 2.6]), [0.1, 0.05, 0]); s.line(P([29.7, 2.9], [29.0, 3.1], [28.4, 3.6]), [0.08, 0.04, 0]);
  return eye;
}
