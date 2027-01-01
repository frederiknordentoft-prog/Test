import { drawFull, FULL_VS, Program, Target, type GL } from '../core/gl';
import type { RGB } from '../core/palette';
import { ATTRIBS } from './builder';
import type { Sky } from './scene';
import * as S from './shader';
import { bakeTextures } from './textures';

export type Kit = ReturnType<typeof makeKit>;
export const makeKit = (gl: GL) => ({
  ...bakeTextures(gl),
  solid: new Program(gl, S.SHEET_VS, S.sheetFs(true), ATTRIBS), blend: new Program(gl, S.SHEET_VS, S.sheetFs(false), ATTRIBS),
  sky: new Program(gl, S.SKY_VS, S.SKY_FS), skyBake: new Program(gl, FULL_VS, S.SKY_BAKE_FS),
});
const BARE: RGB = [0.985, 0.965, 0.915];
export function bakeSky(gl: GL, k: Kit, s: Sky): Target {
  const t = new Target(gl, 1024, 768, { mips: false });
  t.bind(); gl.disable(gl.BLEND);
  k.skyBake.use().set('uWash', k.wash).set('uTop', s.top).set('uMid', s.mid).set('uLow', s.low).set('uBand', s.band).set('uSunC', s.sun).set('uSunAt', s.sunAt).set('uCloud', s.cloud).set('uHor', s.horizon).set('uBare', s.bare ?? BARE);
  drawFull(gl); gl.enable(gl.BLEND);
  return t;
}
