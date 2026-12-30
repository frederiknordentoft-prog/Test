// What somebody left on the table: a sheet of studies from the beach, a blank squared sheet that something has walked across, and three stones.
import type { GL } from '../core/gl';
import type { InkRenderer } from '../ink/renderer';
import { Painter, TINT } from './glaze';
import { Paper, type PlacedPaper } from './note';
import type { XY } from './pencil';
import { curve, LINE_K, Sketch, type Drawn } from './sketch';
import { heldMatrix, mat4, poseMatrix, type Pose } from './space';

/** size: half length, half width, height. */
export type Stone = { pose: Pose; size: readonly [number, number, number]; tone: number };
export const STONES: readonly Stone[] = [
  { pose: { x: -18.9, y: 11.6, z: 0, yaw: 0.5 }, size: [1.55, 1.15, 0.62], tone: 0.15 },
  { pose: { x: -16.6, y: 12.9, z: 0, yaw: -0.4 }, size: [0.95, 0.78, 0.46], tone: 0.75 },
  { pose: { x: 18.6, y: -4.2, z: 0, yaw: 0.9 }, size: [1.25, 1.0, 0.56], tone: 0.45 },
];

const UNIT = 0.27, PPT = 76;

export function strew(gl: GL, ink: InkRenderer): PlacedPaper[] {
  const studies = new Paper(gl, 11.4, 14.6, PPT), squared = new Paper(gl, 11.5, 9.4, PPT), painter = new Painter(gl, ink.grain);
  const put = (paper: Paper, d: Drawn, unit: number) => paper.mark((res) => {
    const size = { w: res.resX, h: res.resY };
    painter.paint(d.washes, { ox: 0, oy: 0, ppt: PPT * unit, ...size }, paper.content);
    ink.draw(d.lines, { ox: 0, oy: 0, ppt: PPT * unit / LINE_K, ...size });
  });
  put(studies, beach(), UNIT); put(squared, tracks(), UNIT);
  return [lay(studies, { x: -14.3, y: 4.6, z: 0.02, yaw: 0.17 }, 1.7, 0), lay(squared, { x: 13.4, y: -8.2, z: 0.02, yaw: -0.21 }, 5.2, 1)];
}
function lay(paper: Paper, p: Pose, seed: number, squared: number): PlacedPaper {
  const drop = mat4();
  heldMatrix(drop, { ...p, x: p.x + 0.12, y: p.y + 0.2, z: 0.01 }, 0);
  return { paper, model: poseMatrix(mat4(), p), seed, curl: 0.22, corner: 0.5, held: 0, squared, found: true, drop: { model: drop, soft: 0.45, dark: 0.6 } };
}

function beach(): Drawn {
  const s = new Sketch(71);
  feather(s);
  scallop(s, 29.5, 40.5, 8.2);
  whorl(s, 11.0, 44.5);
  // Dune grass, bent by the same wind as everything else out there.
  for (let i = 0; i < 9; i++) { const x = 5 + i * 0.55, h = 9 + 5 * Math.sin(i * 2.1) ** 2, lean = 1.5 + i * 0.9; s.line([[x, 27.5], [x + lean * 0.25, 27.5 - h * 0.6], [x + lean, 27.5 - h], [x + lean * 1.6, 27.5 - h + 1.4]], [0.3, 0.2, 0.02]); }
  s.line([[2.4, 27.8], [7, 27.3], [13, 27.7]], [0.02, 0.12, 0.02], { ink: 'graphite' });
  s.glaze({ shapes: [curve([[4.6, 27.6], [6.2, 21], [9, 15.5], [11.5, 14.6], [10.4, 19], [9.2, 23], [9.6, 27.6]], true)], tint: [0.68, 0.72, 0.50], load: 0.55, wet: 0.9, loose: 0.5, open: 0.4 }).glaze({ shapes: [curve([[1.5, 27.9], [8, 27.2], [14.5, 27.8], [8, 29.2]], true)], tint: TINT.sand, load: 0.5, wet: 0.8, loose: 0.6 });
  return s.done();
}

/** A jay's wing feather: barred blue on the narrow side, black on the broad one. */
function feather(s: Sketch) {
  const rib = curve([[15.0, 33.5], [18.0, 26.0], [22.6, 17.0], [28.6, 8.6], [33.6, 4.0]], false, 0.25), n = rib.length - 1, start = 0.2;
  const at = (u: number, side: number, w: number): XY => { const i = Math.round(u * n), a = rib[Math.max(0, i - 2)]!, b = rib[Math.min(n, i + 2)]!, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [rib[i]![0] - dy / l * w * side + dx / l * w * 0.75, rib[i]![1] + dx / l * w * side + dy / l * w * 0.75]; };
  const body = (u: number, side: number) => (side < 0 ? 2.1 : 4.3) * Math.min(1, ((u - start) / 0.10 + 0.25)) * Math.sqrt(Math.max(0, 1 - ((u - 0.35) / 0.68) ** 2 * (u > 0.35 ? 1 : 0.2)));
  const vane = (side: number): XY[] => [...Array.from({ length: 50 }, (_, i) => at(start + i / 49 * (1 - start), 0, 0)), ...Array.from({ length: 50 }, (_, i) => { const u = 1 - i / 49 * (1 - start); return at(u, side, body(u, side)); })];
  const narrow = vane(-1), broad = vane(1);
  for (const side of [-1, 1]) for (let i = 0; i < 74; i++) {
    const u = start + (i + 0.5) / 74 * (0.985 - start), w = body(u, side), notch = Math.abs(u - 0.47) < 0.012 && side > 0 ? 0.55 : 1;
    s.line([at(u, side, 0), at(u, side, w * 0.55), at(u, side, w * notch)], [0.02, side > 0 ? 0.14 : 0.04, 0.01]);
  }
  s.edge(narrow.slice(50), -1, { raw: true, weight: 0.2 }); s.edge(broad.slice(50), 1, { raw: true, weight: 0.3 });
  s.line(rib, [0.42, 0.34, 0.24, 0.1], { raw: true });
  for (let i = 0; i < 4; i++) s.line([at(0.13 + i * 0.022, 1, 0), at(0.12 + i * 0.022, 1, 0.9), at(0.135 + i * 0.022, 1, 1.7 + i * 0.5)], [0.06, 0.01]).line([at(0.13 + i * 0.022, -1, 0), at(0.125 + i * 0.022, -1, 0.7), at(0.14 + i * 0.022, -1, 1.1 + i * 0.3)], [0.06, 0.01]);
  const bar = (u: number): XY[] => [at(u, -1, 0.1), at(u, -1, body(u, -1) * 0.95), at(u + 0.022, -1, body(u + 0.022, -1) * 0.95), at(u + 0.022, -1, 0.1)];
  s.glaze({ shapes: [narrow], tint: [0.33, 0.60, 0.83], load: 0.85, open: 0.25, loose: 0.2, wet: 0.2 });
  s.glaze({ shapes: Array.from({ length: 11 }, (_, i) => bar(0.27 + i * 0.058)), tint: [0.22, 0.30, 0.46], load: 1, loose: 0.1, wet: 0.2 });
  s.glaze({ shapes: [broad], tint: TINT.slate, load: 1.1, open: 0.5, loose: 0.35, wet: 0.5 }).glaze({ shapes: [broad], tint: TINT.umber, deep: 1.8, load: 0.9, wet: 0.7 });
}

function scallop(s: Sketch, x: number, y: number, r: number) {
  const ray = (a: number, k: number): XY => [x + Math.sin(a) * r * k, y - Math.cos(a) * r * k * 0.94 + r * 0.42], n = 13, wide = 1.12;
  const rim = Array.from({ length: n * 4 + 1 }, (_, i): XY => { const a = -wide + i / (n * 4) * 2 * wide; return ray(a, 1 + 0.028 * Math.cos(i / 4 * 6.283) - 0.10 * (a / wide) ** 4); });
  const shell = s.form([...rim, [x + 1.9, y + r * 0.44], [x + 1.7, y + r * 0.56], [x, y + r * 0.5], [x - 1.7, y + r * 0.56], [x - 1.9, y + r * 0.44]], { weight: 0.45 });
  for (let i = 1; i < n; i++) { const a = -wide + (i - 0.5) / (n - 1) * 2 * wide * 0.97; s.line([ray(a, 0.10), ray(a, 0.55), ray(a, 0.95)], [0.03, 0.16, 0.08]); }
  for (const k of [0.45, 0.68, 0.84]) s.line(Array.from({ length: 17 }, (_, i) => ray((-1 + i / 8) * wide * 0.9, k - 0.05 * (1 - i / 8) ** 2)), [0, 0.05, 0]);
  s.hatch(shell, { angle: 1.1, gap: 0.26, p: 0, tone: (px, py) => Math.max(0, (px - x + (py - y) * 0.6 - 2.2) / 5) });
  s.glaze({ shapes: [shell], tint: TINT.rose, load: 0.6, open: 1.6, loose: 0.6 }).glaze({ shapes: [shell], tint: TINT.coral, deep: 3.0, load: 0.5, wet: 0.7 }).glaze({ shapes: [curve([[x + 1, y + r * 0.46], [x + r * 0.8, y + r * 0.1], [x + r * 1.05, y + r * 0.35], [x + 3, y + r * 0.66]], true)], bare: [shell], tint: TINT.dusk, load: 0.5, wet: 0.8 });
}
function whorl(s: Sketch, x: number, y: number) {
  const turn = Array.from({ length: 70 }, (_, i): XY => { const a = i / 69 * 15.4, r = 4.3 * Math.exp(-a * 0.155); return [x + Math.cos(a + 0.4) * r * 1.12, y + Math.sin(a + 0.4) * r]; });
  const shell = curve([...turn.slice(0, 29), turn[0]!], true);
  s.edge(turn, 1, { raw: true, weight: 0.35, taper: 0.03 });
  s.hatch(shell, { angle: 0.8, gap: 0.26, p: 0, tone: (px, py) => Math.max(0, (px - x + (py - y) * 1.3 - 0.6) / 4) });
  s.glaze({ shapes: [shell], tint: TINT.sand, load: 0.8, open: 1 }).glaze({ shapes: [shell], tint: TINT.umber, deep: 1.7, load: 0.7, wet: 0.6 });
}

/** Small wet feet, from the book and off over the edge. */
function tracks(): Drawn {
  const s = new Sketch(5), path = curve([[2.5, 24.5], [10.5, 21.5], [17.5, 15.5], [24.5, 14.5], [31.0, 9.0], [40.5, 6.2]], false, 0.3);
  for (let i = 4, k = 0; i < path.length - 3; i += 9, k++) {
    const [px, py] = path[i]!, [qx, qy] = path[i + 2]!, h = Math.atan2(qy - py, qx - px), c = Math.cos(h), d = Math.sin(h), side = k % 2 ? 1.1 : -1.1, wet = Math.max(0.12, 0.62 - k * 0.022);
    const to = (u: number, v: number): XY => [px + u * c - (v + side) * d, py + u * d + (v + side) * c];
    for (const v of [-0.26, 0, 0.26]) s.line([to(-0.5 + Math.abs(v), v), to(0, v * 1.2), to(0.42 - Math.abs(v) * 0.5, v)], Math.min(1, wet * 1.5));
    for (const v of [-0.62, 0, 0.62]) s.line([to(0.75 - Math.abs(v) * 0.3, v), to(1.25 - Math.abs(v) * 0.6, v * 1.2)], wet);
  }
  return s.done();
}
