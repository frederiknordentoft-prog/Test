import { probeDisplay } from './loop';
import type { Quality } from './types';

/** Sharpness of the world behind the creature per step. The sheet and the book always keep full resolution. */
export const SCENE_SCALE: Record<Quality, number> = { 2: 1, 1: 0.85, 0: 0.7 };

const WINDOW = 90, LATE = 0.4;
/** Aim for 60 pictures a second, also on a 120 Hz display. */
const FULL = 1 / 60;

/**
 * Steps down when frames come late for a while. Never up again: a picture that keeps changing is worse than a plain one.
 * Late means later than the display allows, so low power mode (30 a second) costs no beauty.
 */
export class Governor {
  quality: Quality = 2;
  private period = FULL; private slow = 0; private seen = 0; private hitches = 0;
  constructor(private onChange: () => void, private probe = probeDisplay) {}

  /** dt: seconds since the last frame. */
  frame(dt: number): void {
    // One long frame is something being loaded. Several in a row are a slow picture.
    if (dt <= 0.09) this.hitches = 0; else if (++this.hitches < 4) return;
    // Quicker than the cap that was measured: low power mode was switched off.
    if (dt < this.period * 0.7) this.period = FULL;
    this.seen++;
    if (dt > this.period * 1.26) this.slow++;
    if (this.seen < WINDOW) return;
    const late = this.slow / this.seen;
    this.seen = this.slow = 0;
    if (late < LATE || this.quality === 0) return;
    if (this.period > FULL) this.down();
    else this.probe((quickest) => { if (quickest > FULL * 1.5) this.period = quickest; else this.down(); });
  }
  private down() { this.quality = (this.quality - 1) as Quality; this.onChange(); }
}
