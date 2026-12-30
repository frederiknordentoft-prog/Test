// Those who live on a page: they stroll, stop, look around and stroll back.
import { rng, type Rng } from '../core/rng';
import type { Personality, SimInput, Tern } from '../core/types';
import type { Body } from '../sim/body';

export class Wander {
  private r: Rng; private left = 1; private to: Tern;
  private readonly input: SimInput = { move: 0, jump: false, hold: false };
  private pace = 0.4;

  /** Keeps to x0..x1; choose a stretch without holes, walls or wind. */
  constructor(private p: Personality, private x0: Tern, private x1: Tern) { this.r = rng(p.seed ^ 0xa11ce); this.to = (x0 + x1) / 2; this.left = 1 + 3 * this.r(); }

  /** One tick. The result is reused. */
  step(b: Body, dt = 1 / 60): SimInput {
    const { input, p, r } = this, off = this.to - b.x;
    input.jump = false;
    this.left -= dt;
    if (input.move !== 0 && (Math.abs(off) < 0.35 || b.blocked !== 0 || this.left < -6)) { input.move = 0; this.left = (1.5 + 5 * r()) * (0.6 + 1.2 * p.lazy); }
    else if (input.move === 0 && this.left <= 0) {
      // Short walks mostly, and now and then all the way.
      const reach = (this.x1 - this.x0) * (r() < 0.25 ? 1 : 0.35), aim = b.x + (r() - 0.5) * 2 * reach;
      this.to = Math.max(this.x0, Math.min(this.x1, aim)); this.pace = 0.22 + 0.25 * p.nervous + 0.12 * r(); this.left = 0;
      if (Math.abs(this.to - b.x) > 0.8) input.move = Math.sign(this.to - b.x) * this.pace; else this.left = 1 + r();
    } else if (input.move !== 0) input.move = Math.sign(off) * this.pace * Math.min(1, 0.4 + Math.abs(off));
    return input;
  }
}
