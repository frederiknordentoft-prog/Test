import type { G } from '../engine/scene';
import type { Life } from './critters';
import { stub } from './stub';
export type DrypPose = 'idle' | 'wave' | 'cheer' | 'point' | 'think' | 'sleep' | 'dance' | 'head' | 'nose';
/** Dryp, snemanden, der taler (munden følger `speaking`). Origo ved bunden, ca. 280 høj. */
export class Dryp {
  pose: DrypPose = 'idle'; t = Math.random() * 9;
  react(p: DrypPose, s = 1.4) { this.pose = p; void s; }
  lookAt(_dx: number, _dy: number) {}
  step(dt: number) { this.t += dt; }
  draw(g: G) { stub(g, 'dryp', 130, 260, '#ffffff'); }
}
/** Dryp som figur i Legelandet, ca. 220 høj. */
export function drawDryp(g: G, l: Life) { void l; stub(g, 'dryp', 120, 210, '#ffffff'); }
