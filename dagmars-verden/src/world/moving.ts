// Paper that moves by itself: where a mover has got to, for the sheet shader.
import { clamp, damp, smooth } from '../core/math';
import type { PageDef, Things } from '../sim/page';
import { leverEnds } from '../sim/things';
import type { Mover } from './scene';

/** pivot x, y and kind (0 lies still, 1 lever, 2 stretch), then either the slopes of the two arms at rest and now, or stretch and shift. */
export type Moved = { at: Float32Array; by: Float32Array };
export const STILL: Moved = { at: new Float32Array(3), by: Float32Array.of(1, 1, 0, 0) };
/** Seconds are 1 / this: how quickly an eye opens, and how slowly it falls shut. */
const OPENS = 14, SHUTS = 2.2;

export class Moving {
  readonly moved: Moved;
  private open = 0;
  constructor(private d: Pick<Mover, 'how' | 'pivot' | 'amount'>, private page: PageDef) {
    const l = d.how === 'lever' ? page.lever : undefined;
    this.moved = { at: l ? Float32Array.of(l.pivot, l.y, 1) : Float32Array.of(d.pivot.x, d.pivot.y, 2), by: Float32Array.of(1, 1, 0, 0) };
  }
  update(dt: number, clock: number): void {
    const { d, page, moved: { by } } = this, t: Things | undefined = page.things;
    if (d.how === 'lever') {
      const l = page.lever;
      if (!l) return;
      const rest = leverEnds(l, 0), now = leverEnds(l, t?.tilt ?? 0), near = l.pivot - l.near, far = l.far - l.pivot;
      by[0] = (l.y - rest.near) / near; by[1] = (rest.far - l.y) / far; by[2] = (l.y - now.near) / near; by[3] = (now.far - l.y) / far;
    } else if (d.how === 'breath') by[0] = by[1] = 1 + (d.amount ?? 0.02) * (t?.breath ?? 0);
    else {
      const wide = t && t.awake >= 0 ? 1 : 0, stir = clamp(t?.stir ?? 0, 0, 1);
      this.open = damp(this.open, wide, wide ? OPENS : SHUTS, dt);
      // Asleep it twitches in short fits, more of them the lighter the sleep.
      const twitch = 0.16 * stir * stir * smooth(0.2, 0.9, Math.sin(clock * 2.3) * Math.sin(clock * 0.9 + 1) + 0.5 * stir) * (0.5 + 0.5 * Math.sin(clock * 31));
      by[1] = 1 - Math.min(0.94, 0.94 * this.open + twitch * (1 - this.open));
    }
  }
}
