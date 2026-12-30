import { drawFull, FULL_VS, Mesh, Program, Target, type GL } from '../core/gl';
import { smooth } from '../core/math';
import { rng } from '../core/rng';
import { ATTRIBS } from './builder';
import { outline, type Pt } from './geom';
import type { Sky } from './scene';
import * as S from './shader';
import { bakeTextures } from './textures';

export type Kit = ReturnType<typeof makeKit>;
let kit: { gl: GL; made: Kit } | null = null;

function makeKit(gl: GL) {
  return {
    ...bakeTextures(gl),
    solid: new Program(gl, S.SHEET_VS, S.sheetFs(true), ATTRIBS),
    blend: new Program(gl, S.SHEET_VS, S.sheetFs(false), ATTRIBS),
    sky: new Program(gl, S.SKY_VS, S.SKY_FS),
    skyBake: new Program(gl, FULL_VS, S.SKY_BAKE_FS),
    wisp: new Program(gl, S.WISP_VS, S.WISP_FS, ['aUV', 'aFront', 'aAway']),
    trail: new Program(gl, S.TRAIL_VS, S.TRAIL_FS),
    long: new Program(gl, S.LONG_VS, S.LONG_FS),
    bird: new Program(gl, S.BIRD_VS, S.BIRD_FS, ['aB', 'aTone']),
    dust: new Program(gl, S.DUST_VS, S.DUST_FS, ['aMote']),
    puff: new Program(gl, S.PUFF_VS, S.PUFF_FS, ['aPuff']),
    grid: new Program(gl, FULL_VS, S.GRID_FS),
    wispMesh: wispMesh(gl), birdMesh: birdMesh(gl), motes: motes(gl),
  };
}

/** Programs and paper are shared by all pages. After a lost context the old objects are dead and are made again. */
export function getKit(gl: GL): Kit {
  if (kit?.gl !== gl || !gl.isTexture(kit.made.paper.tex)) kit = { gl, made: makeKit(gl) };
  return kit.made;
}

/** Outline by height: [height, left, right] for the bowed figure seen from the front, and for its back as it leaves. */
const STAND: [number, number, number][] = [[0, -6.1, 7.1], [3.2, -5.5, 6.2], [6.3, -4.7, 5.4], [8.8, -3.9, 4.7], [10.1, -3.2, 4.1], [10.8, -2.75, 3.6], [11.5, -2.8, 3.0], [12.4, -3.2, 2.2], [13.6, -3.05, 1.2], [14.6, -2.3, 0.1], [15, -1.6, -0.9]];
const LEAVE: [number, number, number][] = [[0, -5, 4.6], [3.2, -4.7, 4.2], [6.3, -4.3, 3.7], [8.8, -3.9, 3.1], [10.1, -3.4, 2.5], [10.8, -3, 1.9], [11.5, -2.6, 1.3], [12.4, -2.6, 0.8], [13.6, -2.35, 0.4], [14.6, -1.6, -0.2], [15, -1, -0.6]];
function wispMesh(gl: GL): Mesh {
  const rows = 40, cols = 12, v: number[] = [], idx: number[] = [];
  const at = (p: [number, number, number][], h: number): [number, number, number] => {
    let i = 1;
    while (i < p.length - 1 && p[i]![0] < h) i++;
    const a = p[i - 1]!, b = p[i]!, t = (h - a[0]) / (b[0] - a[0]), s = t * t * (3 - 2 * t) * 0.5 + t * 0.5;
    return [a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s, h];
  };
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
    const h = 15 * (1 - j / rows);
    v.push((i / cols) * 2 - 1, j / rows, ...at(STAND, h), ...at(LEAVE, h));
    if (i < cols && j < rows) { const a = j * (cols + 1) + i, b = a + cols + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  }
  return new Mesh(gl, [2, 3, 3], Float32Array.from(v), Uint16Array.from(idx));
}

/** Triangles of the gull that flies; the rest of the mesh is the one that stands. */
export const FLYING = { first: 0, count: 0 }, STANDING = { first: 0, count: 0 };
/** A gull in two poses. Tone: 0 is paper white, 1 the ink of the page. */
function birdMesh(gl: GL): Mesh {
  const v: number[] = [];
  const fan = (pts: Pt[], tone: number, low = tone) => {
    const c = outline(pts, 0.06), n = c.length, y0 = Math.min(...c.map((p) => p[1])), y1 = Math.max(...c.map((p) => p[1]));
    const mx = c.reduce((s, p) => s + p[0], 0) / n, my = c.reduce((s, p) => s + p[1], 0) / n;
    const at = (x: number, y: number) => v.push(x, y, 0, tone + (low - tone) * smooth(0.4, 1, (y - y0) / (y1 - y0)));
    c.forEach((p, i) => { const q = c[(i + 1) % n]!; at(mx, my); at(p[0], p[1]); at(q[0], q[1]); });
  };
  const wing = (s: 1 | -1, dx: number, tone: number) => {
    const n = 12, chord = (t: number) => 0.23 * (1 - t) ** 0.62 * (1 - 0.15 * t);
    const at = (t: number, k: number) => v.push(dx + k * chord(t) + 0.12 * Math.sin(t * 3.1), -0.06, s * Math.max(t, 0.002), t > 0.74 ? 0.92 : tone + (k > 0 ? 0.10 : 0));
    for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; at(a, -1); at(a, 1); at(b, -1); at(a, 1); at(b, 1); at(b, -1); }
  };
  wing(-1, 0.16, 0.46);
  fan([[-0.98, -0.05, 1], [-0.5, -0.13], [0, -0.17], [0.42, -0.16], [0.62, -0.20], [0.80, -0.15], [0.84, -0.04], [0.6, 0.05], [0.1, 0.13], [-0.5, 0.07], [-1.0, 0.06, 1]], 0.02, 0.28);
  fan([[0.78, -0.13, 1], [1.02, -0.05, 1], [0.79, -0.03, 1]], 0.75);
  wing(1, 0.04, 0.34);
  FLYING.count = v.length / 4;
  STANDING.first = FLYING.count;
  for (const x of [0.0, 0.17]) fan([[x, 0.1, 1], [x + 0.05, 0.1, 1], [x + 0.04, 0.44, 1], [x + 0.13, 0.48, 1], [x - 0.02, 0.48, 1]], 0.7);
  fan([[-1.22, 0.02, 1], [-0.7, -0.22], [-0.4, -0.16], [-0.5, 0.02, 1]], 0.9);
  fan([[0.46, -0.62], [0.62, -0.73], [0.78, -0.65], [0.79, -0.50], [0.70, -0.30], [0.60, -0.04], [0.36, 0.14], [0.0, 0.2], [-0.4, 0.12], [-0.86, -0.06, 1], [-0.45, -0.24], [0.05, -0.34], [0.34, -0.42]], 0.02, 0.26);
  fan([[0.77, -0.60, 1], [1.04, -0.50, 1], [1.01, -0.45, 1], [0.78, -0.49, 1]], 0.7);
  fan([[0.36, -0.30], [0.12, -0.35], [-0.35, -0.25], [-1.02, -0.02, 1], [-0.5, 0.04], [0.0, 0.05], [0.32, -0.08]], 0.40, 0.54);
  fan([[0.62, -0.60], [0.665, -0.625], [0.70, -0.59], [0.66, -0.555]], 1);
  STANDING.count = v.length / 4 - STANDING.first;
  return new Mesh(gl, [3, 1], Float32Array.from(v));
}

const DUST = 60;
function motes(gl: GL): Mesh { const r = rng(90); return new Mesh(gl, [4], Float32Array.from({ length: DUST * 4 }, () => r())); }

export function bakeSky(gl: GL, k: Kit, s: Sky): Target {
  const t = new Target(gl, 1024, 768, { mips: false });
  t.bind();
  gl.disable(gl.BLEND);
  k.skyBake.use().set('uWash', k.wash).set('uTop', s.top).set('uMid', s.mid).set('uLow', s.low).set('uBand', s.band).set('uSunC', s.sun).set('uSunAt', s.sunAt).set('uCloud', s.cloud).set('uHor', s.horizon);
  drawFull(gl);
  gl.enable(gl.BLEND);
  return t;
}
