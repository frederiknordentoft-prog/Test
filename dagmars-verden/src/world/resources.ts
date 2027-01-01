import { drawFull, FULL_VS, Mesh, Program, Target, type GL } from '../core/gl';
import { smooth } from '../core/math';
import type { RGB } from '../core/palette';
import { rng } from '../core/rng';
import { ATTRIBS } from './builder';
import { outline, type Pt } from './geom';
import { RESIN_FS, RESIN_VS, WATER_FS, WATER_VS } from './lake';
import { FLY_FS, FLY_VS } from './moths';
import type { Sky } from './scene';
import * as S from './shader';
import { BODY_FS, BODY_VS, FALL_FS, FALL_VS, HEAVEN_BAKE_FS, HEAVEN_FS, HEAVEN_VS } from './sky';
import { SHY_FS, SHY_VS } from './shy';
import { bakeTextures } from './textures';
import { SILK_FS, SILK_VS } from './web';

export type Kit = ReturnType<typeof makeKit>;
let kit: { gl: GL; made: Kit } | null = null;

function makeKit(gl: GL) {
  return {
    ...bakeTextures(gl),
    solid: new Program(gl, S.SHEET_VS, S.sheetFs(true), ATTRIBS),
    blend: new Program(gl, S.SHEET_VS, S.sheetFs(false), ATTRIBS),
    sky: new Program(gl, S.SKY_VS, S.SKY_FS),
    skyBake: new Program(gl, FULL_VS, S.SKY_BAKE_FS),
    wispBody: new Program(gl, S.WISP_BODY_VS, S.WISP_BODY_FS),
    wispLine: new Program(gl, S.WISP_LINE_VS, S.WISP_LINE_FS, ['aAt', 'aRun', 'aPress']),
    trail: new Program(gl, S.TRAIL_VS, S.TRAIL_FS),
    bird: new Program(gl, S.BIRD_VS, S.BIRD_FS, ['aB', 'aTone']),
    dust: new Program(gl, S.DUST_VS, S.DUST_FS, ['aMote']),
    puff: new Program(gl, S.PUFF_VS, S.PUFF_FS, ['aPuff']),
    grid: new Program(gl, FULL_VS, S.GRID_FS),
    water: new Program(gl, WATER_VS, WATER_FS, ['aAt']),
    resin: new Program(gl, RESIN_VS, RESIN_FS, ['aAt']),
    fly: new Program(gl, FLY_VS, FLY_FS, ['aFly', 'aLook']),
    silk: new Program(gl, SILK_VS, SILK_FS, ['aAt', 'aOf']),
    shy: new Program(gl, SHY_VS, SHY_FS, ['aArm', 'aBow']),
    heavenBake: new Program(gl, FULL_VS, HEAVEN_BAKE_FS),
    heaven: new Program(gl, HEAVEN_VS, HEAVEN_FS),
    body: new Program(gl, BODY_VS, BODY_FS),
    fall: new Program(gl, FALL_VS, FALL_FS, ['aAt', 'aSeed']),
    birdMesh: birdMesh(gl), motes: motes(gl),
  };
}

/** Programs and paper are shared by all pages. */
export function getKit(gl: GL): Kit {
  if (kit?.gl !== gl) kit = { gl, made: makeKit(gl) };
  return kit.made;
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

const BARE: RGB = [0.985, 0.965, 0.915];
export function bakeSky(gl: GL, k: Kit, s: Sky): Target {
  const t = new Target(gl, 1024, 768, { mips: false });
  t.bind();
  gl.disable(gl.BLEND);
  k.skyBake.use().set('uWash', k.wash).set('uTop', s.top).set('uMid', s.mid).set('uLow', s.low).set('uBand', s.band).set('uSunC', s.sun).set('uSunAt', s.sunAt).set('uCloud', s.cloud).set('uHor', s.horizon).set('uBare', s.bare ?? BARE);
  drawFull(gl);
  gl.enable(gl.BLEND);
  return t;
}
