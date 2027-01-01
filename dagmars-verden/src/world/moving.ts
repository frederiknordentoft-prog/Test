// Paper that moves by itself: where a mover has got to, for the sheet shader.
import { clamp, damp, smooth } from '../core/math';
import type { PageDef, Things } from '../sim/page';
import { leverEnds } from '../sim/things';
import type { Mover } from './scene';

/**
 * pivot x, y and kind (0 lies still, 1 lever, 2 stretch, 3 afloat), then the slopes of the two arms at rest and now, or stretch and shift,
 * or the two banks and how far the water has run. air: for strips of air that do not follow the wind of the page: their own clock, and how clear they are.
 */
export type Moved = { at: Float32Array; by: Float32Array; air?: Float32Array; /** For a shade: the middle of its top, how far it has come up in the paper, and how close light is. */ bleed?: Float32Array };
export const STILL: Moved = { at: new Float32Array(3), by: Float32Array.of(1, 1, 0, 0) };
/** Seconds are 1 / this: how quickly an eye opens, and how slowly it falls shut. */
const OPENS = 14, SHUTS = 2.2;
/** Seconds after the eye opened: it draws its breath, and the snort leaves the nose, a moment before whoever stands there is thrown. */
const GASP = 0.12, SPENT = 0.85;
export const SNORT = 0.46;

/** What goes in (+) and out (-) through the nose of the sleeper, in parts of a quiet breath. */
export function draught(t: Things | undefined): number {
  if (!t) return 0;
  if (t.awake < 0) return t.breath * (t.calm ? 0.5 : 1);
  return t.awake < GASP ? 0 : t.awake < SNORT ? 2.4 : -5 * Math.exp(-(t.awake - SNORT) * 3.2);
}

export class Moving {
  readonly moved: Moved;
  private open = 0;
  constructor(private d: Pick<Mover, 'how' | 'pivot' | 'amount'>, private page: PageDef) {
    const l = d.how === 'lever' ? page.lever : undefined;
    this.moved = { at: l ? Float32Array.of(l.pivot, l.y, 1) : Float32Array.of(d.pivot.x, d.pivot.y, 2), by: Float32Array.of(1, 1, 0, 0) };
    const w = d.how === 'afloat' && page.zones.find((z) => z.kind === 'water');
    if (w) { this.moved.at[2] = 3; this.moved.by.set([w.rect.x0, w.rect.x1, 0, w.current]); }
    if (d.how === 'shade') this.moved = { ...STILL, bleed: Float32Array.of(d.pivot.x, d.pivot.y, 0, 0) };
    if (d.how === 'sniff' || d.how === 'snort') this.moved = { ...STILL, air: new Float32Array(2) };
  }
  /** near: how close the nearest light is, for what only light brings out. */
  update(dt: number, clock: number, near?: (x: number, y: number) => number): void {
    const { d, page, moved: { by, air, bleed } } = this, t: Things | undefined = page.things;
    if (bleed) { bleed[2] = t?.calm ? 1 : t?.lit[d.amount ?? 0] ?? 1; bleed[3] = near?.(bleed[0]!, bleed[1]!) ?? 0; return; }
    if (d.how === 'lever') {
      const l = page.lever;
      if (!l) return;
      const rest = leverEnds(l, 0), now = leverEnds(l, t?.tilt ?? 0), near = l.pivot - l.near, far = l.far - l.pivot;
      by[0] = (l.y - rest.near) / near; by[1] = (rest.far - l.y) / far; by[2] = (l.y - now.near) / near; by[3] = (now.far - l.y) / far;
    } else if (d.how === 'breath') by[0] = by[1] = 1 + (d.amount ?? 0.02) * (t?.breath ?? 0);
    else if (d.how === 'nose') by[0] = by[1] = damp(by[0]!, 1 + (d.amount ?? 0) * clamp(draught(t), -1.5, 2.4), 18, dt);
    else if (d.how === 'afloat') by[2]! -= by[3]! * dt;
    else if (d.how === 'sniff') { const k = draught(t) * (d.amount ?? 1); air![0] = k > 0 || air![1]! > 0.01 ? air![0]! + clamp(k, 0, 1.8) * dt : 0; air![1] = damp(air![1]!, smooth(0.08, 0.5, k), 7, dt); }
    else if (d.how === 'snort') { const s = (t?.awake ?? -1) - SNORT; air![0] = s; air![1] = smooth(0, 0.05, s) * (1 - smooth(SPENT * 0.6, SPENT, s)); }
    else {
      const wide = t && t.awake >= 0 ? 1 : 0, stir = clamp(t?.stir ?? 0, 0, 1);
      this.open = damp(this.open, wide, wide ? OPENS : SHUTS, dt);
      // Asleep it twitches in short fits, more of them the lighter the sleep.
      const twitch = 0.16 * stir * stir * smooth(0.2, 0.9, Math.sin(clock * 2.3) * Math.sin(clock * 0.9 + 1) + 0.5 * stir) * (0.5 + 0.5 * Math.sin(clock * 31));
      by[1] = 1 - Math.min(0.94, 0.94 * this.open + twitch * (1 - this.open));
    }
  }
}
