import type { G } from '../engine/scene';
import { clay, box, fill, circle, shadow } from './kit';
/** Midlertidig tegning, til den rigtige er klar. */
export function stub(g: G, id: string, w: number, h: number, c = '#c9b8f2') {
  shadow(g, 0, 0, w * 0.5); clay(g, box(-w / 2, -h, w, h, 30), c, -h, 0, 6);
  for (const s of [-1, 1]) fill(g, circle(s * w * 0.15, -h * 0.7, 7), '#3b2f4a');
  g.fillStyle = '#3b2f4a'; g.font = '700 24px Fredoka'; g.textAlign = 'center'; g.fillText(id, 0, -h * 0.35);
}
