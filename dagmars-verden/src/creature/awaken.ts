// The awakening: a drawing that lies on the sheet becomes somebody who stands in the world. Seconds follow the table in the plan.
import type { AudioApi, Surface } from '../audio/api';
import type { Frame } from '../core/frame';
import { clamp, easeInOut, lerp, smooth } from '../core/math';
import type { SimInput } from '../core/types';
import type { View } from '../ink/renderer';
import type { Body } from '../sim/body';
import type { PageDef } from '../sim/page';
import type { Creature } from './index';
import type { Ground } from './legs';

const T = { gleam: 0.02, breath: 0.35, eyes: 0.8, peel: 1.1, close: 1.34, leap: 1.38, shake: 1.5, down: 1.62, stand: 1.95, step: 2, world: 1.74, end: 2.2 } as const;

export class Awakening {
  /** Seconds since it began. */
  t = 0;
  /** 'sheet': draw it on top of the open sheet, after post-processing. 'world': draw it where creatures are drawn. */
  layer: 'sheet' | 'world' = 'sheet';
  /** True from the moment the sheet should fold itself away: call sheet.close() once. */
  closeSheet = false;
  /** 0: the camera stays where it was while the sheet was open. 1: it follows the creature. */
  camera = 0;
  /** What the simulation gets instead of the player's finger. Zero until the first step. */
  readonly input: SimInput = { move: 0, jump: false, hold: false };
  done = false;

  private readonly sheet = { x: 0, y: 0, scale: 1 }; private lying = false;
  private cues: { at: number; run: () => void }[];
  private readonly calm: number; private readonly surface: Surface;

  /** body: already placed in the world, at rest. It is turned the way it was drawn. view: sheet.view(frame). page: where it wakes, so that it is at home there from the first step. */
  constructor(private c: Creature, private body: Body, ground: Ground, private view: View, private audio: AudioApi, o: { surface?: Surface; reducedMotion?: boolean; page?: PageDef } = {}) {
    const { animator: a, view: v } = c, st = a.stage, legs = a.footCount, surface = this.surface = o.surface ?? 'sand';
    this.calm = o.reducedMotion ? 0.25 : 1;
    body.facing = a.rig.facing;
    a.bind(body, ground, o.page);
    Object.assign(st, { on: true, dir: a.rig.facing, turn: 0, alive: 0, peel: 0, height: 0, breath: 0, feet: 0, hover: 0, tilt: 0, abroad: 0 });
    v.paper = 0; v.sweep = 0; v.volume = 0; v.shadow = 0; v.gleam = 0; v.awake = false;
    const bump = (k: number) => () => { a.knock(-3.2 * k); audio.footstep(surface, (0.5 + 0.5 * k) * a.a.mass); };
    this.cues = [
      { at: T.breath, run: () => audio.play('breath') },
      { at: T.eyes - 0.02, run: () => { v.awake = true; a.mind.lookAtYou(1.7); a.mind.blink(); } },
      { at: T.eyes + 0.05, run: () => audio.play('blink') }, { at: T.eyes + 0.19, run: () => audio.play('blink', { rate: 1.12 }) },
      { at: T.peel - 0.04, run: () => audio.play('peel') },
      { at: T.close, run: () => { this.closeSheet = true; } },
      { at: T.shake, run: () => { audio.play('shake'); a.shake(7 * this.calm); v.puff(st.x, st.y - 1, 12, 1.6); } },
      ...(legs ? [] : [{ at: T.down, run: bump(1) }, { at: T.down + 0.2, run: bump(0.5) }]),
      { at: T.step, run: () => audio.speak(c.voice, 'wake') },
    ];
  }

  /** Straight to the end: it stands where it should and is ready to go. */
  skip(): void {
    if (this.t >= T.step) return;
    this.t = T.step - 0.01; this.closeSheet = this.c.view.awake = true;
    this.cues = this.cues.filter((q) => q.at >= T.step);
  }

  /** Instead of animator.update(), after the simulation has had `input`. */
  update(dt: number, f: Frame): void {
    if (this.done) return;
    this.t += dt;
    const { t, body, calm } = this, { animator: a, view: v } = this.c, st = a.stage;
    if (!this.lying) this.lieDown(f);
    while (this.cues.length && this.cues[0]!.at <= t) this.cues.shift()!.run();
    v.gleam = clamp((t - T.gleam) / 0.5, 0, 1) % 1;
    st.breath = 0.04 * smooth(T.breath, 0.56, t) * (1 - smooth(0.56, 0.84, t)) + 0.02 * smooth(1.0, 1.2, t) * (1 - smooth(1.3, 1.45, t));
    v.paper = smooth(0.4, 0.95, t); v.volume = 0.55 * smooth(0.38, 0.62, t) + 0.45 * smooth(T.peel, 1.35, t);
    v.sweep = smooth(T.peel - 0.06, 1.26, t); v.shadow = smooth(T.peel, 1.25, t);
    st.alive = 0.35 * smooth(T.eyes, 1.05, t) + 0.65 * smooth(1.2, T.leap, t);
    st.peel = smooth(T.peel, 1.36, t); st.abroad = smooth(T.leap, T.down, t);
    this.move(t, calm);
    const n = a.footCount;
    st.feet = t < T.down ? 0 : Math.min(n || 1, 1 + Math.floor(((t - T.down) / (T.stand - T.down)) * n));
    if (t >= T.step) st.on = false;
    this.input.move = t >= T.step ? 0.5 * body.facing * smooth(T.step, T.step + 0.08, t) : 0;
    this.camera = easeInOut(clamp((t - 1.72) / (T.end - 1.72), 0, 1));
    this.layer = t < T.world ? 'sheet' : 'world';
    a.update(dt, 1);
    for (let i = 0; i < a.stepCount; i++) this.audio.footstep(this.surface, a.a.mass / Math.max(1, n));
    if (t < T.end) return;
    this.done = true; this.input.move = 0; this.camera = 1; v.gleam = 0;
  }

  /** Draws the creature, and while it is on the sheet also the hole it leaves there. */
  draw(f: Frame): void {
    const { animator: a, view: v } = this.c, open = smooth(T.peel + 0.03, 1.2, this.t) * (1 - smooth(T.close - 0.02, T.close + 0.1, this.t));
    if (this.layer === 'sheet') v.drawHole(f, a, open);
    v.draw(f, a);
  }

  private lieDown(f: Frame): void {
    const { origin } = this.c.animator.rig, w = this.view;
    this.lying = true;
    this.sheet.scale = w.ppt / f.ppt;
    this.sheet.x = f.camX + ((origin.x - w.ox) * w.ppt - f.resX / 2) / f.ppt;
    this.sheet.y = f.camY + ((origin.y - w.oy) * w.ppt - f.resY / 2) / f.ppt;
  }

  /** Off the sheet and down to the ground: it gathers itself, leaps, shakes off the last of the paper and lands. */
  private move(t: number, calm: number): void {
    const { sheet: s, body: b } = this, a = this.c.animator, st = a.stage, u = clamp((t - T.leap) / (T.down - T.leap), 0, 1), k = u * u * (1.6 - 0.6 * u), far = Math.hypot(b.x - s.x, b.y - s.y);
    const legs = a.footCount > 0, gather = smooth(1.26, T.leap, t) * (1 - smooth(T.leap, T.leap + 0.05, t));
    st.scale = lerp(s.scale, 1, k); st.x = lerp(s.x, b.x, k); st.y = lerp(s.y, b.y, k) - calm * Math.min(1.6, 0.5 + 0.12 * far) * Math.sin(Math.PI * u) + 0.12 * gather;
    st.height = 0.95 * smooth(T.peel, 1.34, t) + 0.3 * Math.sin(Math.PI * u) - 0.95 * smooth(0.4, 1, u);
    // Long bodies turn less: what counts is how far their ends fly.
    const fade = Math.exp(-(t - T.shake) * 5.5), wide = Math.min(1, (5.5 / Math.hypot(a.rig.bounds.w, a.rig.bounds.h)) ** 1.5);
    const shiver = t > T.shake ? calm * 0.17 * wide * fade * Math.sin((t - T.shake) * 58) * (1 - smooth(1.85, T.step, t)) : 0;
    st.turn = shiver - st.dir * 0.05 * smooth(T.peel, 1.3, t) * (1 - u) - st.dir * 0.10 * Math.sin(Math.PI * smooth(T.leap - 0.05, T.down, t));
    const settle = smooth(T.down, T.stand, t);
    if (legs) { st.hover = 0.13 * a.legLength * (1 - settle) * u; st.tilt = -0.09 * (1 - settle) * u; return; }
    const hop = t < T.down ? 0 : t < T.down + 0.2 ? 0.2 * bounce((t - T.down) / 0.2) : 0.06 * bounce((t - T.down - 0.2) / 0.13);
    st.y -= hop * calm * (0.5 + 0.25 * a.rig.bounds.h);
  }
}
const bounce = (u: number) => 4 * clamp(u, 0, 1) * (1 - clamp(u, 0, 1));
