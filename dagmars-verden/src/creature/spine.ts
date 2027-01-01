// A snake: one long body that lies with its whole weight on the ground. The drawn line is laid along the terrain; what is
// left of its wave is a ripple, and when it moves the ripple stands still while the body slides through.
import { clamp, damp, lerp, smooth } from '../core/math';
import type { Limb, Rig, Tern } from '../core/types';
import { isVoid } from '../sim/terrain';
import type { Face } from './face';
import type { Stance } from './legs';
import type { Mind } from './mind';
import type { Pose } from './skeleton';

const N = 32;
/** How sharply it bends over an edge, and as steep as the simulation lets it lie. */
const BEND = 0.55, STEEP = 2.1;
/** Paper outside the ink, tern. */
const RIM = 0.13;

export class Spine {
  readonly bones: ReadonlySet<number>;
  /** World height of the line that is laid down, at each sample. */
  readonly y = new Float32Array(N).fill(NaN);
  /** Where each sample is, body space. */
  readonly x = new Float32Array(N);
  /** Where it is when the wave has been laid flat: a line that is straightened gets longer, and the tail gives way. Only by a little, or the measure of the squares would no longer hold. */
  private flat = new Float32Array(N);
  private chains: number[][];
  private x0: Tern; private span: Tern; private dx: Tern;
  /** The drawn line: the middle of the body, or the underside of a tall one. Its slope, and how far below it the ground is felt. */
  private rest = new Float32Array(N); private restTurn = new Float32Array(N); private half = new Float32Array(N);
  /** Something stands on this body (a shell, letters): that rides on the wave without bending. */
  private tall: boolean; private calm = new Float32Array(N);
  /** What the drawn wave leaves when it lies down. */
  private ripple = new Float32Array(N);
  /** 0..1: it winds round a thread instead of lying on it. */
  winds = 0;
  private floor = new Float32Array(N); /** 1 on ground, less over a hole: there it holds itself straight. */ private firm = new Float32Array(N); private raw = new Float32Array(N); private c = new Float32Array(N).fill(1); private s = new Float32Array(N);
  private wave: number; private size: Tern; private thick: boolean; /** Too thick to bend sharply without creasing. */ private soft: boolean;
  private go = 0; private grip = 1; private travelled = 0; private lastY = 0; private nod = 0; private swum = 0; /** How high it carries its front end, tern. */ private head = 0;

  constructor(private pose: Pose, limbs: readonly Limb[]) {
    const { rig, joints } = pose, own = limbs.filter((l) => (l.kind === 'tail' || l.kind === 'head') && joints[l.bones[0]!]!.parent === 0);
    this.chains = own.map((l) => l.bones);
    this.bones = new Set(this.chains.flat());
    this.x0 = rig.facing > 0 ? rig.min.x - rig.origin.x : rig.origin.x - rig.min.x - rig.bounds.w; this.span = Math.max(0.2, rig.bounds.w); this.dx = this.span / (N - 1);
    const { rest, half } = this;
    this.tall = traceLine(rig, this.x0, this.dx, rest, half);
    let high = 0, turns = 0;
    for (let i = 0; i < N; i++) {
      this.restTurn[i] = this.tall ? 0 : Math.atan(slope(rest, i, this.dx));
      half[i]! *= Math.cos(this.restTurn[i]!);
    }
    // How high each bend stands over a line through the troughs next to it.
    const up = this.floor;
    for (let i = 0; i < N; i++) {
      let g = -99;
      for (let j = 0; j < N; j++) g = Math.max(g, rest[j]! + half[j]! - 0.05 * ((i - j) * this.dx) ** 2);
      up[i] = this.tall ? -rest[i]! : g - rest[i]! - half[i]!; high = Math.max(high, up[i]!);
    }
    for (let i = 2; i < N - 2; i++) if (slope(rest, i - 1, this.dx) * slope(rest, i, this.dx) < 0) turns++;
    this.soft = Math.max(...half) > 0.3;
    this.thick = rig.area > 0.105 * this.span ** 2;
    const drawn = turns >= 2 && high > 0.05 * this.span, kept = Math.min(0.85 * high, 0.08 + 0.17 * high);
    for (let i = 0; i < N; i++) this.ripple[i] = this.tall ? up[i]! : high > 0.05 ? kept * (up[i]! / high) ** 1.6 : 0;
    for (let k = 0; k < 3; k++) soften(this.ripple, 1);
    let nose = this.x0 + this.span;
    for (let i = N - 1; i >= 0; i--) { this.flat[i] = nose; nose -= this.dx * lerp(1, 1 / Math.cos(this.restTurn[i]!), 0.35); }
    // A drawn wave keeps its own length; anything straight gets waves that suit its size.
    this.wave = (6.2831853 * (drawn ? turns / 2 + 0.25 : clamp(this.span / 3.6, 1, 2.5))) / this.span;
    this.size = this.tall ? 0.16 : this.thick ? clamp(0.06 * this.span, 0.14, 0.5) : clamp(0.075 * this.span, 0.16, 0.8);
  }

  /** Forget where it lay: it has been turned over or moved. */
  lift(): void { this.y.fill(NaN); }

  /** The heights it is counted in have moved: it now lies along a face, or no longer. */
  shift(by: Tern): void { for (let i = 0; i < N; i++) this.y[i]! += by; this.lastY += by; }
  /** Back from a bent frame to the heights of the world, y being that of the body. */
  leave(face: Face, dir: number, y: Tern): void { for (let i = 0; i < N; i++) this.y[i]! += y + face.drop(dir * this.x[i]!); this.lastY += y; }

  /** Goes on from the line another snake lay along, or sinks down to the ground from where it stood. */
  takeOver(from: Spine | null): void {
    if (!from) { this.grip = 0; return; }
    this.go = from.go; this.grip = from.grip; this.travelled = from.travelled; this.nod = from.nod; this.head = from.head; this.winds = from.winds;
  }

  step(dt: number, st: Stance, time: number, mind: Mind, curious: number, face: Face | null, rope = 0): void {
    const { rest, half, ripple, floor, y, dx } = this, pace = Math.abs(st.speed), breath = 0.09 * Math.min(1, this.span / 6);
    this.go = damp(this.go, st.grounded ? smooth(0.1, 1.6, pace) : 0, 7, dt);
    this.grip = damp(this.grip, st.grounded ? 1 : face ? 0.6 : 0, st.grounded ? 26 : 10, dt);
    this.nod = damp(this.nod, mind.head, 8, dt);
    // The end that goes first is a head, eyes or not: it is carried, it sways and sniffs, bows over an edge and rises to look at you.
    const nose = st.x + st.dir * (this.x0 + this.span), edge = isVoid(st.ground(nose + 0.9 * st.dir)) && !isVoid(st.ground(nose - 0.4 * st.dir)), size = clamp(0.115 * this.span, 0.25, 1.15);
    const lift = edge ? 0.1 : (0.8 + 0.25 * curious) * (1 - 0.3 * this.go) + 0.35 * mind.you - 1.3 * this.nod + 0.09 * Math.sin(time * 1.3) - 0.75 * st.soft - (mind.habit === 'sit' ? 0.6 * mind.amount : 0) + (mind.habit === 'stretch' ? 0.4 * mind.amount : 0);
    this.head = damp(this.head, size * clamp(lift, 0.05, 1.3), 6, dt);
    // Thin bodies push themselves off the ground and slip a little; fat ones send a hump forward from the tail.
    this.travelled += st.speed * dt * (this.thick ? -0.55 : 1.22);
    this.winds = this.tall || this.thick ? 0 : rope;
    const { go, grip, winds } = this, around = (2 * Math.PI) / clamp(0.34 * this.span, 1.9, 4), fall = st.y - this.lastY, reach = 1 + 0.5 * (st.sticky ? go : 0), deep = st.swim * (this.thick ? 0.05 : 0.085) * this.span * (0.45 + 0.55 * st.stroke) * (1 - 0.6 * st.sink);
    this.lastY = st.y; this.swum += dt * (3.5 + 5 * st.stroke) * (1 - 0.7 * st.sink);
    for (let i = 0; i < N; i++) this.x[i] = lerp(this.x0 + i * dx, this.flat[i]!, grip);
    this.lie(st);
    for (let i = 0; i < N; i++) {
      const x = this.x0 + i * dx, u = i / (N - 1), front = smooth(0.70, 0.95, u), hump = Math.max(0, Math.cos(this.wave * (x + this.travelled))) ** 2;
      const rear = this.tall ? 0 : front * this.head;
      const over = Math.min(face ? Math.max(0, face.room(st.dir * this.x[i]!) - 2 * half[i]!) : 99, lerp(ripple[i]!, (this.tall ? 1 : 0.25) * ripple[i]! + this.firm[i]! * this.size * reach * hump * (1 - 0.7 * front) * (0.35 + 0.65 * smooth(0, 0.12, u)), go) + rear + breath * Math.sin(time * 1.7 - u * 5) ** 2 * (1 - go));
      const droop = 0.2 * this.span * (u - 0.5) ** 2 * 4 * clamp(st.vy * 0.12, -1, 1) * (1 - st.swim), air = (this.thick ? 0.03 : 0.06) * this.span * Math.sin(this.wave * x - time * 9) * (1 - st.swim);
      // In water the wave runs from the head to the tail and grows on the way; the head is carried over it. Whoever sinks hangs like a rope from its middle.
      const swim = (1 - grip) * (air + deep * (1.15 - 0.95 * u) * Math.sin(0.8 * this.wave * x + this.swum) - st.swim * (1 - st.sink) * 1.1 * size * front) - st.sink * 0.16 * this.span * (2 * u - 1) ** 2;
      // Over and under the thread it stands on: the turns stay where they are while it slides through them.
      const wound = winds ? lerp(floor[i]! - half[i]! - over, floor[i]! - rear + (half[i]! + 0.2) * Math.sin(around * (x + this.travelled * 0.9)) * (1 - front), winds) : floor[i]! - half[i]! - over;
      const to = lerp(st.y + rest[i]! - droop + swim, wound, grip), was = y[i]!;
      y[i] = Number.isNaN(was) ? to : damp(was + fall * (1 - grip), to, 26, dt);
      if (face) y[i] = Math.max(y[i]!, floor[i]! - Math.max(half[i]!, face.room(st.dir * this.x[i]!) - half[i]!));
      if (face || grip > 0.9 && !winds || st.swim > 0.5) y[i] = Math.min(y[i]!, floor[i]! - half[i]!);
    }
    if (this.tall) { for (let i = 0; i < N; i++) this.calm[i] = y[i]! - rest[i]!; for (let k = 0; k < 6; k++) soften(this.calm, 2); return; }
    for (let i = 0; i < N; i++) this.s[i] = Math.atan(clamp((y[Math.min(N - 1, i + 1)]! - y[Math.max(0, i - 1)]!) / (this.x[Math.min(N - 1, i + 1)]! - this.x[Math.max(0, i - 1)]!), -3, 3)) - this.restTurn[i]!;
    for (let k = 0; k < (this.soft ? 4 : 2); k++) soften(this.s, 1);
    for (let i = 0; i < N; i++) { this.c[i] = Math.cos(this.s[i]!); this.s[i] = Math.sin(this.s[i]!); }
  }

  /** The ground as a heavy, slightly stiff body feels it: no corners, and holes are crossed with a little sag. */
  private lie(st: Stance): void {
    const { raw, floor, dx } = this;
    for (let i = 0; i < N; i++) { raw[i] = st.ground(st.x + st.dir * this.x[i]!); this.firm[i] = isVoid(raw[i]!) ? 0.3 : 1; }
    soften(this.firm, 1);
    for (let i = 0; i < N; i++) {
      if (!isVoid(raw[i]!)) continue;
      let j = i;
      while (j < N && isVoid(raw[j]!)) j++;
      const a = i ? raw[i - 1]! : NaN, b = j < N ? raw[j]! : NaN, n = j - i + 1, w = n * dx;
      for (let k = i; k < j; k++) {
        const u = (k - i + 1) / n, d = (k - i + 1) * dx, e = (j - k) * dx;
        // Held at both ends it sags; the front reaches out, and the tail hangs.
        raw[k] = i && j < N ? lerp(a, b, u) + Math.min(0.42, 0.055 * w) * 4 * u * (1 - u) : i ? a + 0.012 * d * d : j < N ? b + Math.min(2, 0.045 * e * e) : st.y;
      }
      i = j;
    }
    for (let i = 0; i < N; i++) {
      let g = Infinity;
      for (let j = 0; j < N; j++) { const d = Math.abs(i - j) * dx; g = Math.min(g, raw[j]! + (d < STEEP / (2 * BEND) ? BEND * d * d : STEEP * (d - STEEP / (4 * BEND)))); }
      floor[i] = g;
    }
  }

  /** Carries a rest point along. k: 0 = exactly as drawn. y comes out relative to `base`. */
  place(rx: Tern, ry: Tern, k: number, base: Tern, out: Float32Array): void {
    const u = clamp((rx - this.x0) / this.dx, 0, N - 1.001), i = Math.floor(u), f = u - i, r = lerp(this.rest[i]!, this.rest[i + 1]!, f), d = ry - r, y = lerp(this.y[i]!, this.y[i + 1]!, f) - base, x = lerp(rx, lerp(this.x[i]!, this.x[i + 1]!, f) + rx - this.x0 - u * this.dx, k);
    if (this.tall) { out[0] = x; out[1] = ry + k * lerp(y - r, lerp(this.calm[i]!, this.calm[i + 1]!, f) - base, smooth(-0.5, -1.7, d)); out[2] = 1; out[3] = 0; return; }
    const c = lerp(1, lerp(this.c[i]!, this.c[i + 1]!, f), k), s = k * lerp(this.s[i]!, this.s[i + 1]!, f);
    // The rim of the paper at a steep end is pressed flat instead of going into the ground. In the air there is no ground.
    const lies = k * this.grip;
    out[0] = x - d * s; out[1] = Math.min(lerp(r, y, k) + d * c, lerp(this.floor[i]!, this.floor[i + 1]!, f) - base + RIM + (6 * (1 - lies)) / Math.max(0.01, lies) + 2 * this.winds); out[2] = c; out[3] = s;
  }

  /** Height of the underside at sample i, world. */
  under(i: number): Tern { return this.y[i]! + this.half[i]!; }
  /** Samples a shadow is wanted under. */
  static readonly SPOTS = [1, 5, 9, 13, 17, 21, 25, 29] as const;

  /** Poses the bones for whatever hangs on them. */
  apply(k: number, base: Tern): void {
    const { pose } = this, a = this.out, b = this.end, root = pose.joints[0]!;
    this.place(root.x, root.y, k, base, a);
    pose.set(0, a[0]!, a[1]!, Math.atan2(a[3]!, a[2]!));
    for (const c of this.chains) for (const n of c) {
      const j = pose.joints[n]!;
      this.place(j.x, j.y, k, base, a); this.place(j.x + Math.cos(j.angle) * j.len, j.y + Math.sin(j.angle) * j.len, k, base, b);
      pose.span(n, a[0]!, a[1]!, b[0]!, b[1]!);
    }
  }
  private readonly out = new Float32Array(4); private readonly end = new Float32Array(4);
}

const slope = (a: Float32Array, i: number, dx: Tern) => { const lo = Math.max(0, i - 1), hi = Math.min(N - 1, i + 1); return (a[hi]! - a[lo]!) / ((hi - lo) * dx); };

/** Evens out neighbours in place. */
function soften(a: Float32Array, reach: number): void {
  for (let i = 0, before = a[0]!; i < N; i++) { const now = a[i]!; a[i] = 0.25 * before + 0.5 * now + 0.25 * a[Math.min(N - 1, i + reach)]!; before = i < reach ? a[0]! : now; }
}

/** Follows the lowest part of the drawing from end to end: its middle and half height, y 0 on the ground. True when something tall stands on it: then its underside. */
function traceLine(rig: Rig, x0: Tern, dx: Tern, line: Float32Array, half: Float32Array): boolean {
  const { sdf: { w, h, data }, origin, facing } = rig, px = w / 16, low = new Float32Array(N).fill(NaN), high = new Float32Array(N).fill(NaN);
  let sum = 0, n = 0, above = 0;
  for (let i = 0; i < N; i++) {
    const x = clamp(Math.round((origin.x + facing * (x0 + i * dx)) * px), 0, w - 1);
    let y = h - 1, top = 0;
    while (y >= 0 && data[y * w + x]! <= 0) y--;
    if (y < 0) continue;
    while (top < y && data[top * w + x]! <= 0) top++;
    low[i] = Math.min(0, (y + 1) / px - origin.y); sum += (y - top) / px; n++;
    while (y >= 0 && data[y * w + x]! > 0) y--;
    high[i] = (y + 1) / px - origin.y;
    if (y - top > 0.8 * px) above++;
  }
  const tall = sum > 1.9 * n || above > 0.08 * n;
  for (let i = 0; i < N; i++) {
    let v = -99, near = i;
    for (let j = 0; j < N; j++) if (!Number.isNaN(low[j]!)) { v = Math.max(v, low[j]! - 0.5 * ((i - j) * dx) ** 2); if (Number.isNaN(low[near]!) || Math.abs(i - j) < Math.abs(i - near)) near = j; }
    line[i] = tall ? v : (low[near]! + high[near]!) / 2; half[i] = tall ? 0 : (low[near]! - high[near]!) / 2;
  }
  for (let k = 0; k < 3; k++) { soften(line, 1); soften(half, 1); }
  return tall;
}
