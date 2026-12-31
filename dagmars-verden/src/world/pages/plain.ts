// PLACEHOLDER: bare ground, so that a page can be walked before it is painted. Goes when all pages are.
import { hex } from '../../core/palette';
import { INK, LayerBuilder, wash } from '../builder';
import { blocks, on, slab } from '../land';
import type { Place } from '../places';
import { well } from '../well';

export const plain: Place = {
  light: { x: -0.6, y: -0.8, color: [0.98, 1, 0.92] },
  grade: { warm: [1.03, 1.03, 0.95], cool: [0.95, 1, 1], sun: [0.1, 0.2] },
  build(page) {
    const ground = new LayerBuilder(1), none = () => new LayerBuilder(1), land = blocks(page.ground);
    for (const b of land) ground.sheet(slab(b.pts), { paint: wash('#8FA57A', '#3E6B52', -2, 6), step: 0.3, line: INK });
    const things = none(), last = land[land.length - 1]!;
    return {
      anchor: { x: 22, y: -6 },
      sky: { top: hex('#3E6B52'), mid: hex('#8FAE86'), low: hex('#C9D8A6'), band: hex('#AFC596'), sun: hex('#F3E6B0'), horizon: 0.6, sunAt: [-0.2, -0.2, 0.26, 0.17], cloud: [0.6, 0.45, 0.2, 0.3] },
      far: [{ paper: none(), par: 0.05, thick: 0.03 }, { paper: none(), par: 0.2, thick: 0.03 }], ground: { paper: ground, par: 1, thick: 0.09 }, near: [{ paper: things, par: 1, thick: 0.07 }],
      over: well(things, page.goal.x, on(last.pts), ['#C9D8A6', '#7C9A6A']), front: [],
      wisp: { x: 30, y: -3, size: 1, par: 0.06, after: 0, pose: { yaw: 140, hip: [0, 4.6], spine: [18, 46, 98], right: [14, 30], left: [24, 40], legRight: [8, -6], legLeft: [-10, -14] }, paper: hex('#FCF7EA'), graphite: hex('#66737C'), lead: 0.8, fade: [-2, 1] },
      birds: [], air: hex('#C9D8A6'), shade: hex('#10261F'), sun: [-8, -5, 1], cast: [0.8, 0.3, 0.4], sand: hex('#C9D8A6'), dust: [0.1, 0],
    };
  },
};
