import { LayerBuilder, Mat, type Baked } from './builder';
import type { Pt } from './geom';

/** A pencil hand, one square high. y 0 is the top of a figure, 1 the line it stands on. */
const HAND: Record<string, { w: number; lines: Pt[][] }> = {
  '0': { w: 0.62, lines: [[[0.36, 0.02], [0.1, 0.2], [0.05, 0.62], [0.24, 0.98], [0.48, 0.84], [0.56, 0.42], [0.42, 0.06], [0.3, 0.05]]] },
  '1': { w: 0.4, lines: [[[0.06, 0.28], [0.26, 0.03, 1], [0.24, 0.5], [0.21, 1]]] },
  '2': { w: 0.6, lines: [[[0.06, 0.24], [0.24, 0.02], [0.48, 0.16], [0.4, 0.5], [0.04, 0.98, 1], [0.34, 0.93], [0.56, 0.96]]] },
  '3': { w: 0.56, lines: [[[0.08, 0.1], [0.34, 0.02], [0.46, 0.22], [0.22, 0.46, 1], [0.5, 0.62], [0.42, 0.94], [0.04, 0.92]]] },
  '4': { w: 0.64, lines: [[[0.34, 0.02], [0.04, 0.64, 1], [0.58, 0.6]], [[0.42, 0.34], [0.38, 1.02]]] },
  '5': { w: 0.58, lines: [[[0.52, 0.04], [0.16, 0.05, 1], [0.1, 0.42], [0.42, 0.42], [0.5, 0.74], [0.28, 0.99], [0.03, 0.9]]] },
  '6': { w: 0.58, lines: [[[0.44, 0.02], [0.16, 0.32], [0.05, 0.74], [0.24, 0.99], [0.48, 0.84], [0.42, 0.56], [0.1, 0.64]]] },
  '7': { w: 0.56, lines: [[[0.04, 0.06], [0.52, 0.03, 1], [0.32, 0.48], [0.2, 1]], [[0.16, 0.5], [0.46, 0.46]]] },
  '8': { w: 0.58, lines: [[[0.46, 0.14], [0.22, 0.03], [0.1, 0.24], [0.44, 0.6], [0.42, 0.94], [0.12, 0.94], [0.1, 0.66], [0.46, 0.3], [0.44, 0.12]]] },
  '9': { w: 0.56, lines: [[[0.48, 0.2], [0.24, 0.04], [0.06, 0.28], [0.22, 0.5], [0.46, 0.3], [0.48, 0.18], [0.44, 0.6], [0.28, 1]]] },
  ',': { w: 0.26, lines: [[[0.12, 0.92], [0.12, 1.02], [0.04, 1.16]]] },
  t: { w: 0.4, lines: [[[0.2, 0.18], [0.16, 0.8], [0.26, 0.99], [0.4, 0.9]], [[0.02, 0.44], [0.36, 0.4]]] },
  e: { w: 0.42, lines: [[[0.04, 0.72], [0.32, 0.64], [0.24, 0.45], [0.06, 0.6], [0.1, 0.96], [0.42, 0.88]]] },
  r: { w: 0.38, lines: [[[0.04, 0.48], [0.1, 0.62], [0.09, 1]], [[0.1, 0.68], [0.22, 0.48], [0.38, 0.52]]] },
  n: { w: 0.48, lines: [[[0.04, 0.48], [0.09, 0.62], [0.08, 1]], [[0.09, 0.68], [0.26, 0.47], [0.36, 0.62], [0.35, 0.9], [0.46, 0.98]]] },
};
const GAP = 0.13, SPACE = 0.42;
const PENCIL = '#2C4256', CHALK = '#AFC4C2';

export type Measure = { x0: number; y0: number; x1: number; y1: number; terns: number };

/** A thin pencil dimension line: end ticks, a mark for every square, and the number written beside it. In the dark it is chalk. */
export function measureSheet(m: Measure, dark = false): Baked {
  const l = new LayerBuilder(1, false), paint = dark ? CHALK : PENCIL, dx = m.x1 - m.x0, dy = m.y1 - m.y0, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
  // Beside the thing measured: above a gap, to the left of a height.
  const nx = uy === 0 ? 0 : -Math.abs(uy), ny = uy === 0 ? -1 : 0, off = 0.55;
  const at = (t: number, n: number): Pt => [m.x0 + ux * t + nx * n, m.y0 + uy * t + ny * n];
  const pen = (pts: readonly Pt[], w: number) => l.strip(pts, (t) => w * (0.75 + 0.35 * Math.sin(t * 7 + pts[0]![0])), { paint, mat: Mat.ink, step: 0.1 });
  const bow = (t: number) => 0.035 * Math.sin((t / len) * 5.1);
  pen(Array.from({ length: 9 }, (_, i) => at((len * i) / 8, off + bow((len * i) / 8))), 0.028);
  for (let i = 0; i <= Math.round(len); i++) { const t = Math.min(i, len), end = i === 0 || i === Math.round(len), h = end ? 0.42 : 0.14; pen([at(t - 0.02, off - (end ? 0.4 : h)), at(t + 0.02, off + h)], end ? 0.034 : 0.022); }
  const text = `${String(m.terns).replace('.', ',')} tern`, size = 0.95;
  const width = [...text].reduce((s, c) => s + (HAND[c] ? HAND[c].w + GAP : SPACE), -GAP) * size;
  const [cx, cy] = at(len / 2, off);
  let x = uy === 0 ? cx - width / 2 : cx - width - 0.55;
  const top = uy === 0 ? cy - size - 0.35 : cy - size / 2;
  for (const c of text) {
    const g = HAND[c];
    if (!g) { x += SPACE * size; continue; }
    for (const line of g.lines) l.strip(line.map((p): Pt => { const q: [number, number] = [x + (p[0] + (1 - p[1]) * 0.08) * size, top + p[1] * size]; return p[2] ? [q[0], q[1], 1] : q; }), (t) => 0.043 * size * (0.8 + 0.3 * Math.sin(t * 5 + x)), { paint, mat: Mat.ink, step: 0.05 });
    x += (g.w + GAP) * size;
  }
  return l.bake();
}
