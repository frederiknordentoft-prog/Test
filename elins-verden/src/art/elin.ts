import type { G } from '../engine/scene';
import type { Life } from './critters';
import { stub } from './stub';
export type Pose = 'idle' | 'wave' | 'cheer' | 'point' | 'think' | 'sleep' | 'dance' | 'walk';
/** Elin. Origo ved fødderne, ca. 310 høj. Farver fra store.hair, store.skin og store.dress. */
export class Elin {
  pose: Pose = 'idle'; t = Math.random() * 9;
  react(p: Pose, s = 1.4) { this.pose = p; void s; }
  lookAt(_dx: number, _dy: number) {}
  step(dt: number) { this.t += dt; }
  draw(g: G) { stub(g, 'elin', 120, 300, '#ff8fba'); }
}
/** Elin som figur i Legelandet, ca. 240 høj. */
export function drawElin(g: G, l: Life) { void l; stub(g, 'elin', 110, 230, '#ff8fba'); }
