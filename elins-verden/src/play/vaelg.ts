import type { Node, Scene } from '../engine/scene';
import { landmark } from '../art/places';
import { sfx } from '../engine/audio';
import { ease } from '../engine/util';
import { ENVS } from '../store';
import { go } from '../app';
import { nav } from '../nav';

/** Fem små verdener på række. Et tryk tager figuren (ref) med derhen. */
export function envRow(s: Scene, ref: string, y: number, x0: number, x1: number, z = 1200): Node[] {
  const step = Math.min(212, (x1 - x0) / ENVS.length), k = Math.min(1, step / 200), mid = (x0 + x1) / 2;
  return ENVS.map((e, i) => {
    const n = s.add((g) => landmark(g, e, s.t), { x: mid + (i - 2) * step, y: y + 260, scale: k, z, hitW: 190, hitH: 210, hitY: -100, tag: 'env:' + e });
    n.update = () => { n.rot = Math.sin(s.t * 1.6 + i * 1.1) * 0.02; };
    n.onDown = () => sfx.pick(); n.onTap = () => go(nav.room(e, ref), n.x, n.y - 100);
    void s.tween(n, { y }, 0.6, ease.back, i * 0.07);
    return n;
  });
}
