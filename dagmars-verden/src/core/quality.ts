import type { Quality } from './types';

/** Sharpness of the world behind the creature per step. The sheet and the book always keep full resolution. */
export const SCENE_SCALE: Record<Quality, number> = { 2: 1, 1: 0.85, 0: 0.7 };

/** Steps down when frames come late for a while. Never up again: a picture that keeps changing is worse than a plain one. */
export class Governor {
  quality: Quality = 2;
  private slow = 0; private seen = 0; private settled = false;
  constructor(private onChange: () => void) {}
  /** dt: seconds since the last frame. */
  frame(dt: number): void {
    if (this.settled || dt > 0.09) return; // A hitch from loading says nothing about drawing.
    this.seen++;
    if (dt > 0.021) this.slow++;
    if (this.seen < 90) return;
    const late = this.slow / this.seen;
    this.seen = this.slow = 0;
    if (late < 0.4) return;
    if (this.quality > 0) this.quality = (this.quality - 1) as Quality;
    // Plainer pictures did not help: the display itself is capped (low power mode). Take the good ones back.
    else { this.quality = 2; this.settled = true; }
    this.onChange();
  }
}
