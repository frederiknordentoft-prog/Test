import type { XY } from '../pencil';
import { TINT } from '../glaze';
import { curve, inside, Sketch, type Drawn } from '../sketch';

/** The sheet's 16 x 12 lie over its head: the middle of the face, and sketch units to one tern. */
export const HEAD = { x: 23, y: 9.1, k: 1.06 };

/** Viskeren sits and looks at you, its arms round its knees. Only begun: thin searching lines, and a body that is the bare paper. About 28 x 44 units. */
export function viskeren(): Drawn {
  const s = new Sketch(131), cx = HEAD.x, thin = { base: 0.03, weight: 0.24 };
  const at = (k: number, p: readonly XY[]): XY[] => { const q = p.map(([x, y]): XY => [cx + x * k, y]); return k < 0 ? q.reverse() : q; };
  /** A second and a third try beside a line that was nearly right. */
  const again = (p: readonly XY[], off: number, p0 = 0.02) => s.line(p.map(([x, y], i): XY => [x + off * (0.6 + 0.4 * Math.sin(i * 2.1)), y + off * 0.35 * Math.cos(i * 1.7)]), [0, p0, p0, 0], { ink: 'graphite' });

  // The back is long and bowed: neck, sloping shoulders, and down behind the knees to the ground.
  const trunk = s.form([...at(1, [[1.4, 12.5], [1.7, 15.4], [3.6, 16.7], [6.0, 18.6], [7.1, 21.6], [7.4, 27], [7.9, 34], [8.3, 40.2], [6.4, 42.6]]), ...at(-1, [[1.2, 12.5], [1.5, 15.2], [3.5, 16.4], [6.1, 18.2], [7.3, 21.2], [7.5, 27], [7.8, 34], [8.1, 40.2], [6.2, 42.6]])], { ...thin });
  again(at(1, [[1.7, 15.0], [4.0, 16.3], [6.5, 18.4], [7.6, 21.4]]), 0.5); again(at(-1, [[7.7, 21], [6.6, 17.9], [3.8, 15.9], [1.7, 14.9]]), -0.4);
  s.line(at(1, [[0.5, 17.4], [2.2, 17.0], [4.2, 17.9]]), [0, 0.1, 0]); s.line(at(-1, [[4.1, 17.7], [2.1, 16.8], [0.5, 17.4]]), [0, 0.06, 0]);

  const legs: XY[][] = [], arms: XY[][] = [], hands: XY[][] = [];
  // Knees drawn up under the chin, the left one a little higher.
  for (const k of [1, -1]) {
    const o = k < 0 ? -0.5 : 0;
    const thigh = s.form(at(k, [[2.2, 24.2 + o], [3.9, 22.5 + o], [5.9, 23.3 + o], [7.0, 26.6 + o], [7.6, 32], [8.7, 38.2], [8.3, 42.0], [5.4, 42.9], [3.4, 40], [2.3, 32]]), { ...thin });
    const shin = s.limb([[cx + k * 3.5, 25.0 + o, 2.35], [cx + k * 3.35, 29.5, 1.75], [cx + k * 3.0, 35.5, 1.45], [cx + k * 2.9, 40.6, 1.1]], { ...thin, from: [0.1, 0.1] });
    const foot = s.form(at(k, [[1.6, 40.6], [2.9, 39.9], [4.4, 40.5], [5.3, 42.3], [5.1, 43.8], [3.4, 44.3], [1.5, 44.1], [0.9, 42.9]]), { ...thin });
    for (const i of [0, 1, 2, 3]) s.line(at(k, [[4.5 - i * 0.85, 44.0], [4.4 - i * 0.82, 43.5], [4.15 - i * 0.78, 43.1]]), [0.02, 0.06, 0]);
    legs.push(thigh, shin.shape, foot);
    s.line(at(k, [[2.0, 25.0 + o], [3.0, 24.2 + o], [4.6, 24.4 + o]]), [0, 0.1, 0]);
    again(at(k, [[6.0, 23.0 + o], [7.4, 26.6 + o], [8.1, 32.4], [9.1, 38.4]]), k * 0.4);
    s.hatch(shin.shape, { angle: 1.2, gap: 0.4, p: 0, tone: (x, y) => (y > 34.5 ? Math.max(0, (x - cx - k * 3.0 + 0.5) / 1.8) * 0.7 : 0) });
  }
  // Long arms round them, and one hand round the other wrist.
  for (const k of [-1, 1]) {
    const e = k < 0 ? 31.6 : 32.4, arm = s.limb([[cx + k * 6.0, 19.6, 1.4], [cx + k * 7.9, 23.4, 1.25], [cx + k * 9.3, e - 2.4, 1.05], [cx + k * 8.2, e + 0.5, 1.0], [cx + k * 4.9, e + 1.5, 0.86], [cx + k * (k < 0 ? 0.9 : 1.9), e + 2.0, 0.72]], { ...thin, from: [0.06, 0.06] });
    arms.push(arm.shape);
    again([[cx + k * 7.3, 18.9], [cx + k * 9.4, 23.0], [cx + k * 10.7, e - 2.6], [cx + k * 10.2, e - 0.4]], k * 0.45);
    s.hatch(arm.shape, { angle: 0.9, gap: 0.4, p: 0, tone: (x, y) => (k > 0 ? Math.max(0, (x - cx - 8.3) / 2) * (y < 30 ? 0.8 : 0) : 0) });
  }
  const fingers: readonly (readonly [number, number, number])[] = [[0, 32.5, 0.2], [0.35, 33.4, 0], [0.5, 34.3, -0.1], [0.2, 35.2, -0.3]];
  const palm = s.form([[cx + 3.0, 33.1], [cx + 1.9, 32.1], [cx + 0.3, 32.2], [cx - 0.3, 33.6], [cx + 0.2, 35.3], [cx + 1.6, 35.7], [cx + 2.9, 35.3]], { ...thin });
  hands.push(palm);
  for (const [x, y, b] of fingers) hands.push(s.limb([[cx + 0.9 + x * 0.4, y, 0.5], [cx - 1.1 + x * 0.5, y - 0.15 + b, 0.46], [cx - 3.0 + x, y + 0.35 + b, 0.32]], { ...thin, cap: true, from: [0.2, 0.2] }).shape);

  // The face: an egg, drawn round and round until it was right, and then nothing in it.
  const egg = (r: number, a0: number, turns: number, dx = 0, dy = 0): XY[] => Array.from({ length: Math.round(34 * turns) + 1 }, (_, i): XY => { const a = a0 + i / 34 * 6.2832, q = r * (1 + 0.012 * Math.sin(a * 2 + a0)); return [cx + dx + Math.cos(a) * 4.5 * HEAD.k * q * (1 - 0.05 * Math.sin(a)), HEAD.y + dy + Math.sin(a) * 5.5 * HEAD.k * q]; });
  const face = egg(1, 0, 1);
  s.over(face);
  s.line(egg(1, 3.9, 1.12), [0.1, 0.2, 0.3, 0.34, 0.3, 0.14, 0.06]);
  s.line(egg(1.035, 2.2, 0.62, 0.15, -0.1), [0, 0.03, 0.02, 0], { ink: 'graphite' }); s.line(egg(0.985, 5.1, 0.55, 0.2, 0.05), [0, 0.02, 0.03, 0], { ink: 'graphite' }); s.line(egg(1.05, 0.2, 0.4, -0.1, 0.1), [0, 0.03, 0], { ink: 'graphite' });
  s.hatch(trunk, { angle: 0.9, gap: 0.4, p: 0, tone: (x, y) => (inside(face, x, y) ? 0 : y < 17.2 && Math.abs(x - cx) < 2.4 ? 0.7 : Math.max(0, (x - cx - 2) / 4) * (y > 19 && y < 25 ? 0.6 : 0)) });
  s.hatch(face, { angle: 0.9, gap: 0.36, p: 0, tone: (x, y) => Math.max(0, Math.hypot((x - cx) / 4.77 + 0.34, (y - HEAD.y) / 5.83 + 0.42) - 1.2) * 2.2 });
  // What it sits on: three lines.
  s.line([[4, 43.6], [8, 43.1], [13, 43.8]], [0, 0.07, 0.02], { ink: 'graphite' }).line([[20, 44.7], [24, 44.9], [28, 44.6]], [0, 0.05, 0], { ink: 'graphite' }).line([[33, 43.7], [38, 43.2], [42.5, 43.6]], [0.02, 0.06, 0], { ink: 'graphite' });

  // Nobody painted it: the colour round it stops where it begins.
  const all = [trunk, face, ...legs, ...arms, ...hands];
  s.glaze({ shapes: [curve([[5, 33], [3.6, 24], [7, 13], [13, 5.2], [22, 1.2], [32, 2.6], [39.5, 9.5], [43, 20], [42.4, 31], [38, 39], [24, 41], [10, 39]], true)], bare: all, tint: TINT.slate, load: 0.5, wet: 1, loose: 1.5 });
  s.glaze({ shapes: [curve([[9, 30], [9.5, 20], [14, 11], [21, 6.5], [30, 7], [36, 15], [38, 27], [34, 36], [22, 38], [12, 36]], true)], bare: all, tint: TINT.dusk, load: 0.42, wet: 0.9, loose: 1.1 });
  s.glaze({ shapes: [curve([[4, 43.4], [12, 41.6], [24, 40.6], [36, 41.8], [43, 43.4], [34, 45.2], [22, 45.5], [10, 45.0]], true)], bare: all, tint: TINT.dusk, load: 0.6, wet: 0.8, loose: 0.9 });
  s.glaze({ shapes: [face], tint: TINT.slate, deep: 1.5, load: 0.2, wet: 1 }).glaze({ shapes: [trunk, ...legs, ...arms], bare: [face, ...hands], tint: TINT.slate, deep: 1.3, load: 0.24, wet: 1 });
  return s.done();
}
