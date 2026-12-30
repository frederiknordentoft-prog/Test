import type { SimInput } from '../core/types';
import { clamp } from '../core/math';

/** Where the creature is on the glass, in CSS px. (x, y) is its ground point. */
export type OnScreen = { x: number; y: number; halfW: number; height: number; airborne: boolean };
export type GestureEvent = 'tap' | 'hold';

/** Distances in CSS px, times in ms. */
export const DEAD_ZONE = 30;
/** Once walking it goes all the way to the finger. */
const ARRIVED = 12;
const FULL_SPEED_AT = 230;
const FLICK_UP = 30, FLICK_WINDOW = 110;
/** A flick must end before the same finger can flick again. */
const REARM_AFTER = 90;
const TAP_TIME = 260, HOLD_TIME = 500, STILL = 14;
/** Around the creature, so small bodies are easy to touch. */
const TOUCH_MARGIN = 22;
/** Of a long body only the middle is "the creature"; a finger on its head or tail shows the way. */
const TOUCH_HALF = 100;
/** Without contact, how long a flicked direction lasts if the creature never leaves the ground. */
const THROW_TIME = 220;

const HISTORY = 12;
type Finger = {
  id: number; downAt: number; x0: number; y0: number; x: number; y: number;
  onCreature: boolean; moved: boolean; held: boolean; flicked: boolean; flickAt: number;
  hx: Float64Array; hy: Float64Array; ht: Float64Array; n: number;
};

/**
 * Fingers on the glass to SimInput. The first finger steers, a flick upwards jumps, any further finger jumps too.
 * Feed it every pointer sample, then call `read` once per simulation tick.
 */
export class Gestures {
  readonly input: SimInput = { move: 0, jump: false, hold: false };
  private fingers: Finger[] = [];
  private jump = false;
  private events: GestureEvent[] = [];
  private thrown = 0;
  private thrownAt = -1e9;
  private wasAirborne = false;
  private walking = false;
  private at: OnScreen = { x: 0, y: 0, halfW: 0, height: 0, airborne: false };

  down(id: number, x: number, y: number, t: number): void {
    if (this.fingers.length) this.jump = true;
    this.thrown = 0;
    const f: Finger = {
      id, downAt: t, x0: x, y0: y, x, y, onCreature: this.touches(x, y), moved: false, held: false, flicked: false, flickAt: -1e9,
      hx: new Float64Array(HISTORY), hy: new Float64Array(HISTORY), ht: new Float64Array(HISTORY), n: 0,
    };
    record(f, x, y, t);
    this.fingers.push(f);
  }

  move(id: number, x: number, y: number, t: number): void {
    const f = this.fingers.find((g) => g.id === id);
    if (!f) return;
    f.x = x; f.y = y;
    record(f, x, y, t);
    if (Math.hypot(x - f.x0, y - f.y0) > STILL) f.moved = true;
    this.detectFlick(f, t);
  }

  up(id: number, t: number, cancelled = false): void {
    const i = this.fingers.findIndex((g) => g.id === id);
    if (i < 0) return;
    const f = this.fingers.splice(i, 1)[0]!;
    if (!cancelled && f.onCreature && !f.moved && !f.held && t - f.downAt < TAP_TIME) this.events.push('tap');
  }

  /** Forget everything, for example when the sheet opens. */
  cancel(): void { this.fingers.length = 0; this.events.length = 0; this.jump = false; this.thrown = 0; }

  /** Once per tick. `now` on the same clock as the samples. */
  read(now: number, creature: OnScreen): SimInput {
    this.at = creature;
    const f = this.fingers[0], out = this.input;
    if (this.wasAirborne && !creature.airborne || !creature.airborne && now - this.thrownAt > THROW_TIME) this.thrown = 0;
    this.wasAirborne = creature.airborne;
    out.jump = this.jump; this.jump = false;
    out.hold = f !== undefined;
    out.move = f ? this.steer(f) : this.thrown;
    this.walking = f !== undefined && out.move !== 0;
    if (f?.onCreature && !f.moved && !f.held && now - f.downAt >= HOLD_TIME) { f.held = true; this.events.push('hold'); }
    return out;
  }

  /** Next thing the player did to the creature itself, or undefined. */
  poll(): GestureEvent | undefined { return this.events.shift(); }

  private steer(f: Finger): number {
    if (f.onCreature && !f.moved) return 0;
    const dx = f.x - this.at.x, dead = DEAD_ZONE + Math.min(this.at.halfW * 0.5, 40), d = Math.abs(dx) - dead;
    if (Math.abs(dx) < (this.walking ? ARRIVED : dead)) return 0;
    return Math.sign(dx) * clamp(0.35 + (0.65 * d) / (FULL_SPEED_AT - dead), 0.35, 1);
  }

  private touches(x: number, y: number): boolean {
    const c = this.at;
    return Math.abs(x - c.x) < Math.min(c.halfW, TOUCH_HALF) + TOUCH_MARGIN && y < c.y + TOUCH_MARGIN && y > c.y - c.height - TOUCH_MARGIN;
  }

  private detectFlick(f: Finger, t: number): void {
    // Compare with the lowest point of the last moments: it works for a flick out of a hold and for a free one.
    let low = -1;
    for (let k = Math.max(0, f.n - HISTORY); k < f.n; k++) {
      const i = k % HISTORY;
      if (t - f.ht[i]! <= FLICK_WINDOW && (low < 0 || f.hy[i]! > f.hy[low]!)) low = i;
    }
    if (low < 0) return;
    const rise = f.hy[low]! - f.y, dx = f.x - f.hx[low]!;
    if (f.flicked && rise < FLICK_UP * 0.4 && t - f.flickAt > REARM_AFTER) f.flicked = false;
    if (f.flicked || rise < FLICK_UP || rise < Math.abs(dx) * 0.7) return;
    f.flicked = true; f.flickAt = t; f.moved = true;
    this.jump = true;
    this.thrown = Math.abs(dx) > rise * 0.2 ? clamp((1.6 * dx) / rise, -1, 1) : clamp(this.steer(f), -1, 1);
    this.thrownAt = t;
  }
}

function record(f: Finger, x: number, y: number, t: number): void {
  const i = f.n++ % HISTORY;
  f.hx[i] = x; f.hy[i] = y; f.ht[i] = t;
}
