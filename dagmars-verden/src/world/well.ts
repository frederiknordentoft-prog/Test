import { hex } from '../core/palette';
import { rng } from '../core/rng';
import { LayerBuilder, Mat, mix3, type Bend, type Paint } from './builder';
import type { Pt } from './geom';
import { STONES, type Greys } from './rock';

/** The one thing on every page that is worth going to. The colour is used nowhere else. */
const ACCENT = '#E4572E';

/** The dried-up colour well: a low ring of beach stones, seen as a flat ellipse, around a cracked cake of old pigment. */
export function well(l: LayerBuilder, gx: number, ground: (x: number) => number, greys: Greys = STONES) {
  const r = rng(61), gy = ground(gx) + 0.34, RX = 2.05, RY = 0.42;
  const bend: Bend = { x: gx, y: gy, height: 99, flex: 0, wilt: 0 };
  const oval = (rx: number, ry: number, dy = 0): Pt[] => Array.from({ length: 28 }, (_, i): Pt => { const a = (i / 28) * Math.PI * 2, k = 1 + 0.018 * Math.sin(i * 1.9 + rx); return [gx + Math.cos(a) * rx * k, gy + dy + Math.sin(a) * ry * k]; });
  // Stones take a little of the colour once it stands beside them; that is painted in, the front brings it out.
  const near = hex('#F3B48E');
  const stone = (a: number, w: number, h: number) => {
    const cx = gx + Math.cos(a) * (RX + 0.24), cy = gy + Math.sin(a) * (RY + 0.12) - h * 0.45, back = Math.sin(a) < 0, j = () => 0.88 + r() * 0.24, [p, q] = greys[Math.floor(r() * greys.length)]!, [hi, lo] = [hex(p), hex(q)];
    const paint: Paint = (x, y) => { const t = Math.min(1, Math.max(0, (y - cy + h) / (h * 2))), c = mix3(hi, lo, t); return mix3(c, near, (back ? 0.30 * t : 0.26 * (1 - t)) * (1 - 0.4 * Math.abs(x - cx) / w)); };
    l.sheet([[cx - w * j(), cy + h * 0.35], [cx - w * 0.86 * j(), cy - h * 0.5 * j()], [cx - w * 0.2, cy - h * j()], [cx + w * 0.66 * j(), cy - h * 0.86 * j()], [cx + w * j(), cy + h * 0.02], [cx + w * 0.8 * j(), cy + h * 0.8], [cx - w * 0.6 * j(), cy + h * 0.9]],
      { paint, step: 0.06, depth: 0.24, shade: { dx: 0.07, dy: 0.06, soft: 0.14, alpha: 0.32 }, cast: back ? undefined : gy + 0.6 });
  };
  l.glow(gx, gy - 0.3, 4.6, 1.9, ACCENT, Mat.pulse);
  const n = 22;
  for (let i = 0; i < n; i++) { const a = Math.PI + ((i + 0.5) / n) * Math.PI; if (i % 2 === 0) stone(a, 0.30 + r() * 0.08, 0.17 + r() * 0.05); }
  l.sheet(oval(RX + 0.10, RY + 0.07, -0.02), { paint: '#5A4A50', shade: null, step: 0.08, line: 0, mat: Mat.sheet });
  l.sheet(oval(RX, RY), { paint: ACCENT, mat: Mat.pool, step: 0.07, line: 0, bend, shade: null });
  for (const c of [[[-1.9, -0.02], [-1.1, 0.06], [-0.5, -0.04], [0.2, 0.09], [1, 0], [1.9, 0.04]], [[-0.5, -0.04], [-0.8, -0.34]], [[0.2, 0.09], [-0.1, 0.36]], [[1, 0], [1.2, -0.3]], [[-1.1, 0.06], [-1.35, 0.26]], [[0.62, 0.04], [0.86, 0.3]], [[-0.65, -0.18], [0.1, -0.2], [0.3, -0.36]]] as Pt[][])
    l.strip(c.map(([x, y]): Pt => [gx + x, gy + y]), (t) => 0.026 * (1.15 - t), { paint: '#94381F', mat: Mat.crack, step: 0.08, shade: null });
  for (const [cx, cy, w] of [[-0.9, -0.17, 0.5], [-0.5, -0.09, 0.26], [0.85, 0.12, 0.34]] as const) l.strip([[gx + cx - w, gy + cy + 0.02], [gx + cx, gy + cy], [gx + cx + w, gy + cy + 0.02]], (t) => 0.026 * Math.sin(Math.PI * (0.03 + 0.94 * t)), { paint: '#FFE2C8', mat: Mat.gleam, step: 0.1, shade: null });
  for (let i = 0; i < 9; i++) stone(((i + 0.5) / 9) * Math.PI, 0.38 + r() * 0.12, 0.22 + r() * 0.07);
  l.glow(gx, gy - 0.5, 5.2, 2.6, ACCENT);
}
