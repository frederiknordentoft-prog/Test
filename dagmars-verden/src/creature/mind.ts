// What goes on inside: where it looks, when it blinks, what it does when nobody asks for anything.
import { clamp, damp, lerp, smooth, spring } from '../core/math';
import { rng, type Rng } from '../core/rng';
import type { Personality, Tern } from '../core/types';

export type Habit = 'none' | 'glance' | 'scratch' | 'tap' | 'shift' | 'yawn' | 'sniff' | 'preen' | 'hop' | 'shiver' | 'you' | 'stretch' | 'sit' | 'shake';
/** After this long without a wish from anybody it sits down. */
const SIT_S = 8;

/** What the face and body are told this frame. */
export class Mind {
  /** Where the eyes point, -1..1, x along the nose, y down. */
  gazeX = 0; gazeY = 0;
  /** 0..1: looks straight out of the page at whoever holds it. */
  you = 0;
  /** 0 open, 1 shut. */
  lid = 0;
  /** 0..1 how wide the eyes are open beyond normal. */
  wide = 0;
  /** Turn of the head in radians, positive = nose down. */
  head = 0;
  habit: Habit = 'none';
  /** 0..1 through the habit, and a soft envelope of it. */
  t = 0; amount = 0;
  /** 0..1 lets the body hang when nothing happens. */
  calm = 0;
  /** Set for one frame when a habit wants the body to jump on the spot. */
  leap = false;
  /** 0..1, set from outside: how fast asleep it is. */
  sleep = 0;
  /** True in the first picture of a habit. */
  fresh = false;

  private r: Rng; private wait = 1.5; private length = 1; private still = 0;
  private blinkIn = 1.2; private blinkT = 1; private blinks = 1;
  private gx = { x: 0, v: 0 }; private gy = { x: 0, v: 0 }; private tilt = { x: 0, v: 0 };
  private aim = { x: 0, y: 0, on: false }; private saccade = 0; private jitterX = 0; private jitterY = 0;
  private youFor = 0;

  constructor(private p: Personality, private blind: boolean, private body: { legs: number; wings: boolean; round: boolean }) { this.r = rng(p.seed ^ 0x51f15e); }

  /** dx, dy: from the eyes to what matters, tern, x along the nose. */
  lookAt(dx: Tern, dy: Tern): void { this.aim.x = dx; this.aim.y = dy; this.aim.on = true; }
  lookAway(): void { this.aim.on = false; }
  lookAtYou(seconds: number): void { this.youFor = Math.max(this.youFor, seconds); }
  /** Wide awake, and not a muscle moves. */
  startle(): void { this.blinkT = 1; this.blinkIn = 1.4; this.wide = 1; this.lid = 0; this.habit = 'none'; this.wait = 1.6; }
  blink(times = 1): void { this.blinkT = 0; this.blinks = times; this.blinkIn = Math.max(this.blinkIn, 1.6); }

  /** The same mind in another body. */
  takeOver(from: Mind): void { const { p, blind, body } = this; Object.assign(this, from); this.p = p; this.blind = blind; this.body = body; }

  /** Something makes it do that now. */
  feel(h: Habit, seconds: number): void { if (this.habit !== h && this.sleep < 0.3) this.begin(h, seconds); }
  /** Whatever is on it has to go. */
  shake(): void { this.begin('shake', 1); this.t = -0.12; }

  /** busy: it is walking, flying, falling. alarm 0..1: about to topple or lost in the wind. air: how far down it looks while it flies, NaN on the ground. */
  step(dt: number, busy: boolean, alarm: number, air: number): void {
    const { p, r } = this;
    this.leap = this.fresh = false;
    this.still = busy ? 0 : this.still + dt;
    this.calm = damp(this.calm, busy ? 0 : smooth(1.5, 5, this.still) * (this.habit === 'sit' ? 1.6 : 1) * (0.25 + 0.75 * p.lazy), 2, dt);
    if (busy && this.habit !== 'none') this.wait = 0.8;
    if (busy || this.sleep > 0.3) this.habit = 'none';
    if (this.sleep > 0) { this.calm = Math.max(this.calm, 1.6 * this.sleep); this.wait = Math.max(this.wait, 0.5); }
    if (this.habit === 'none') { this.amount = damp(this.amount, 0, 9, dt); this.wait -= busy ? 0 : dt; if (this.wait <= 0) this.pick(); }
    else {
      const from = this.t; this.t += dt / this.length; this.fresh = from <= 0 && this.t > 0; this.amount = smooth(0, 0.18, this.t) * (1 - smooth(0.8, 1, this.t));
      if (this.t >= 1) { this.last = this.habit; this.habit = 'none'; this.wait = lerp(1.7, 0.5, clamp(0.5 * p.nervous + 0.6 * p.curious, 0, 1)) * (0.5 + r()); }
    }
    this.eyes(dt, busy, alarm, air);
    this.lids(dt, alarm, !Number.isNaN(air));
  }

  private pick(): void {
    const { p, r, body } = this;
    const bag: [Habit, number, number][] = [
      ['glance', 0.9 + 1.2 * p.curious, 2.4], ['you', 0.45 + 0.4 * p.curious, 1.9], ['shift', 0.2 + 0.4 * p.heavy, 2.2], ['yawn', 0.12 + 0.75 * p.lazy, 2.6],
      ['stretch', 0.55 + 0.5 * p.lazy, 2.6], ['sit', this.still > SIT_S ? 1.1 + 2 * p.lazy + 0.8 * p.heavy : 0, 4.2], ['shake', 0.35 + 0.3 * p.nervous, 1],
      ['sniff', this.blind ? 2.4 : 0.25 + 0.4 * p.curious, 1.5], ['shiver', 0.9 * p.nervous, 0.8],
      ['scratch', body.legs >= 3 ? 0.65 : 0, 1.5], ['tap', body.legs >= 2 ? 0.5 + 0.6 * p.proud : 0, 1.4], ['preen', body.wings ? 0.8 : 0, 1.3], ['hop', body.legs ? (this.blind ? 1 : 0) : body.round ? 0.8 : 0.6, 0.7],
    ];
    let sum = 0;
    // Never the same thing twice in a row.
    for (const b of bag) { if (b[0] === this.last) b[1] = 0; sum += b[1]; }
    let at = r() * sum, k = 0;
    while (k < bag.length - 1 && (at -= bag[k]![1]) > 0) k++;
    this.begin(bag[k]![0], bag[k]![2] * lerp(1.15, 0.8, p.nervous) * (0.85 + 0.3 * r()));
    this.jitterX = r() < 0.55 ? 0.6 + 0.4 * r() : -0.6 - 0.4 * r(); this.jitterY = (r() - 0.62) * 0.9;
    if (this.habit === 'hop') this.leap = true;
    if (this.habit === 'you') this.lookAtYou(this.length);
  }

  private last: Habit = 'none';
  private begin(h: Habit, seconds: number): void { this.habit = h; this.length = seconds; this.t = 0; }

  private eyes(dt: number, busy: boolean, alarm: number, air: number): void {
    const { p, r } = this;
    this.youFor = Math.max(0, this.youFor - dt);
    const you = this.youFor > 0 && alarm < 0.5;
    this.you = damp(this.you, you ? 1 : 0, you ? 13 : 7, dt);
    this.saccade -= dt;
    let x = busy ? 0.75 : 0.35, y = busy ? 0.05 : 0;
    if (this.aim.on) { const l = Math.hypot(this.aim.x, this.aim.y) || 1, k = smooth(0, 1.2, l); x = (k * this.aim.x) / l; y = (k * this.aim.y) / l; }
    else if (!Number.isNaN(air)) { x = 0.8; y = air; }
    else if (this.habit === 'glance') { x = this.t < 0.55 ? this.jitterX : -0.7 * this.jitterX; y = this.t < 0.55 ? this.jitterY : -0.6 * this.jitterY; }
    else if (this.habit === 'scratch' || this.habit === 'preen') { x = -0.6; y = 0.5; }
    if (alarm > 0.2) { if (this.saccade < 0) { this.saccade = 0.12 + 0.2 * r(); this.jitterX = 2 * r() - 1; this.jitterY = 0.8 * r(); } x = this.jitterX; y = 0.2 + this.jitterY; }
    if (you) { x = 0; y = 0.04; }
    const n = dt > 0.009 ? 2 : 1;
    for (let k = 0; k < n; k++) { spring(this.gx, x, 5.5, 0.72, dt / n); spring(this.gy, y, 5.5, 0.72, dt / n); }
    this.gazeX = clamp(this.gx.x, -1, 1); this.gazeY = clamp(this.gy.x, -1, 1);
    let head = 0.16 * y - 0.07 * (p.proud - 0.4) + (you ? -0.1 - 0.06 * p.curious : 0);
    // It turns its head and holds it, as one does who has heard something.
    if (this.habit === 'glance') head += this.amount * (this.t < 0.55 ? 1 : -0.7) * (this.jitterY < -0.1 ? -0.4 : 0.34);
    if (this.habit === 'stretch') head += this.amount * (this.t < 0.55 ? -0.3 : 0.1);
    if (this.habit === 'shake') head += 0.3 * this.amount * Math.sin(this.t * 40);
    if (this.habit === 'yawn') head -= 0.4 * this.amount;
    if (this.habit === 'sniff') head += this.amount * (0.10 + 0.10 * Math.sin(this.t * 34) + 0.26 * Math.sin(this.t * 6));
    if (this.habit === 'scratch') head -= 0.12 * this.amount;
    head += 0.1 * this.calm * p.lazy;
    for (let k = 0; k < n; k++) spring(this.tilt, head, lerp(2.3, 3.4, p.nervous), 0.6, dt / n);
    this.head = this.tilt.x;
    this.wide = damp(this.wide, Math.max(you ? 1 : 0, alarm, this.aim.on ? 0.35 : 0, Number.isNaN(air) ? 0 : 0.55), 14, dt);
  }

  /** open: nobody shuts their eyes in the middle of a jump. */
  private lids(dt: number, alarm: number, open: boolean): void {
    const { p, r } = this;
    if (open) { this.blinkT = 1; this.blinkIn = Math.max(this.blinkIn, 0.35); }
    this.blinkIn -= dt * (alarm > 0.3 ? 0.3 : 1);
    if (this.blinkIn <= 0) { this.blink(r() < 0.22 ? 2 : 1); this.blinkIn = lerp(4.6, 1.9, p.nervous) * (0.45 + 1.1 * r()); }
    const T = lerp(0.21, 0.3, p.lazy);
    if (this.blinkT < 1) { this.blinkT = Math.min(1, this.blinkT + dt / T); if (this.blinkT === 1 && --this.blinks > 0) this.blinkT = 0; }
    const shut = this.blinkT < 1 ? smooth(0, 0.32, this.blinkT) * (1 - smooth(0.5, 1, this.blinkT)) : 0;
    const sleepy = this.habit === 'yawn' ? smooth(0.2, 0.45, this.t) * (1 - smooth(0.7, 0.85, this.t)) : 0;
    this.lid = Math.max(shut, sleepy, this.sleep, 0.42 * this.calm * p.lazy * (1 - this.you) * (open ? 0 : 1));
  }
}
