// A snake: one long body that lies on the ground it has under it, with a wave that stands still in the world while the body slides through.
import { clamp, damp, lerp, smooth } from '../core/math';
import type { Limb, Tern } from '../core/types';
import { isVoid } from '../sim/terrain';
import type { Stance } from './legs';
import type { Pose } from './skeleton';

const N = 24;
/** As steep as the simulation lets it lie. */
const STEEP = 2.1;

export class Spine {
  readonly bones: ReadonlySet<number>;
  private chains: number[][];
  private x0: Tern; private span: Tern;
  /** Height of the drawn centre line over its own average, and how far everything is pushed right now. */
  private line = new Float32Array(N); private push = new Float32Array(N); private want = new Float32Array(N);
  private wave: number; private size: Tern;
  /** Depth of the lowest bend below the average: flattened out, the body comes to lie there. */
  private low: Tern;
  private go = 0; private grip = 1; private travelled = 0;

  constructor(private pose: Pose, limbs: readonly Limb[]) {
    const { rig, joints } = pose, own = limbs.filter((l) => (l.kind === 'tail' || l.kind === 'head') && joints[l.bones[0]!]!.parent === 0);
    this.chains = own.map((l) => l.bones);
    this.bones = new Set(this.chains.flat());
    this.x0 = rig.facing > 0 ? rig.min.x - rig.origin.x : rig.origin.x - rig.min.x - rig.bounds.w; this.span = Math.max(0.2, rig.bounds.w);
    const pts = [{ x: joints[0]!.x, y: joints[0]!.y }];
    for (const c of this.chains) for (const b of c) { const j = joints[b]!; pts.push({ x: j.x, y: j.y }, { x: j.x + Math.cos(j.angle) * j.len, y: j.y + Math.sin(j.angle) * j.len }); }
    pts.sort((a, b) => a.x - b.x);
    let mean = 0, turns = 0, dev = 0;
    for (let i = 0; i < N; i++) {
      const x = this.x0 + (this.span * i) / (N - 1), at = pts.findIndex((p) => p.x >= x), k = at < 0 ? pts.length - 1 : Math.max(1, at), a = pts[k - 1]!, b = pts[k]!;
      this.line[i] = lerp(a.y, b.y, clamp((x - a.x) / Math.max(1e-3, b.x - a.x), 0, 1)); mean += this.line[i]! / N;
    }
    for (let i = 0; i < N; i++) { this.line[i]! -= mean; dev += this.line[i]! ** 2 / N; }
    for (let i = 1; i < N - 1; i++) if ((this.line[i]! - this.line[i - 1]!) * (this.line[i + 1]! - this.line[i]!) < 0) turns++;
    dev = Math.sqrt(dev);
    // A drawn wave keeps its own length; anything straight gets waves that suit its size.
    const thick = rig.area > 0.105 * this.span ** 2, drawn = !thick && dev > 0.05 * this.span && turns >= 2;
    this.wave = (6.2831853 * (drawn ? turns / 2 + 0.25 : clamp(this.span / 3.6, 1, 2))) / this.span;
    this.size = drawn ? Math.min(0.5, 1.1 * dev) : clamp((thick ? 0.02 : 0.05) * this.span, 0.05, 0.3);
    if (!drawn) this.line.fill(0);
    this.low = 0.85 * Math.max(...this.line);
  }

  private field(x: Tern): number { const u = clamp(((x - this.x0) / this.span) * (N - 1), 0, N - 1.001), i = Math.floor(u); return lerp(this.push[i]!, this.push[i + 1]!, u - i); }

  step(dt: number, s: Stance, time: number, curious: number): void {
    const pace = Math.abs(s.speed), dx = this.span / (N - 1), { want } = this;
    this.go = damp(this.go, s.grounded ? smooth(0.1, 1.6, pace) : 0.35, 7, dt);
    this.grip = damp(this.grip, s.grounded ? 1 : 0, s.grounded ? 24 : 9, dt);
    this.travelled += s.speed * dt * 1.15 + (s.grounded ? 0 : dt * 2.5);
    const mid = clamp(Math.round((-this.x0 / this.span) * (N - 1)), 0, N - 1);
    for (let k = 0, i = mid, prev = 0; k < N; k++) {
      if (k === N - mid) { i = mid - 1; prev = want[mid]!; } else if (k) i += k < N - mid ? 1 : -1;
      const g = s.ground(s.x + s.dir * (this.x0 + i * dx)) - s.y;
      prev = want[i] = isVoid(g + s.y) ? prev : clamp(g, k ? prev - STEEP * dx : -0.6, k ? prev + STEEP * dx : 0.6);
    }
    const breath = 0.02 * Math.sin(time * 1.9) * this.span ** 0.5;
    for (let i = 0; i < N; i++) {
      const x = this.x0 + i * dx, u = i / (N - 1), head = smooth(0.72, 1, u);
      const wave = (0.5 - 0.5 * Math.cos(this.wave * (x + this.travelled))) * this.size * 2 * lerp(1, 0.45, head);
      const droop = (1 - this.grip) * 0.16 * this.span * (u - 0.5) ** 2 * 4 * clamp(s.vy * 0.12, -1, 1);
      const lie = this.grip * want[i]! - this.go * (0.85 * this.line[i]! * (1 - 0.6 * head) + wave - this.low * (1 - 0.6 * head)) - droop - head * (0.10 + 0.12 * curious) * (1 - this.go) * (1 + Math.sin(time * 0.9)) + breath * Math.sin(u * 5 + time);
      this.push[i] = damp(this.push[i]!, lie, 30, dt);
    }
  }

  /** k: 0 = exactly as drawn. */
  apply(k: number, dx: Tern, dy: Tern): void {
    const { pose } = this, root = pose.joints[0]!, e = 0.3;
    const y = (x: number) => k * this.field(x), at = (x: number, v: number) => v + y(x) + dy;
    pose.set(0, root.x + dx, at(root.x, root.y), Math.atan2(y(root.x + e) - y(root.x - e), 2 * e));
    for (const c of this.chains) for (const b of c) {
      const j = pose.joints[b]!, tx = j.x + Math.cos(j.angle) * j.len, ty = j.y + Math.sin(j.angle) * j.len;
      pose.span(b, j.x + dx, at(j.x, j.y), tx + dx, at(tx, ty));
    }
  }
}
