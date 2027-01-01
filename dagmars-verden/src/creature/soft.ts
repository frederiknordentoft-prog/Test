// Everything that hangs on the body and follows a moment later: tail, ears, hair, arms, neck, wings, loose parts.
import { clamp, damp, lerp, smooth } from '../core/math';
import type { Abilities, Limb, LimbKind, Personality, Tern } from '../core/types';
import { wrap, type Pose } from './skeleton';

/** freq in Hz, damping ratio, largest turn per joint, answer to acceleration, answer to air. */
type Feel = { freq: number; damping: number; limit: number; gain: number; drag: number };
const FEEL: Record<Exclude<LimbKind, 'leg'>, Feel> = {
  tail: { freq: 1.7, damping: 0.34, limit: 0.5, gain: 0.3, drag: 0.55 },
  arm: { freq: 2.1, damping: 0.42, limit: 0.62, gain: 0.26, drag: 0.35 },
  horn: { freq: 3.6, damping: 0.3, limit: 0.36, gain: 0.32, drag: 0.5 },
  head: { freq: 2.8, damping: 0.55, limit: 0.5, gain: 0.1, drag: 0.05 },
  wing: { freq: 4.2, damping: 0.62, limit: 1.15, gain: 0.08, drag: 0 },
};

type Part = { bone: number; feel: Feel; q: number; v: number; aim: number; along: number; want: number; px: number; py: number; vx: number; vy: number; fresh: boolean; ax: number; ay: number };
/** A second torso: a loose part that hovers after the body, or another creature that walks along. */
type Loose = { bone: number; x: number; y: number; vx: number; vy: number; phase: number; walks: boolean };

type Wing = { parts: Part[]; /** Turn that brings the tip down. */ down: 1 | -1; fold: number; folded: boolean; late: number; area: number };

/** What the air and the ground do to the soft parts this frame, all in body space. */
export type Motion = { x: Tern; y: Tern; vx: number; vy: number; /** Do not read speed from this frame: the body was turned over. */ cut: boolean };

export class Soft {
  private parts: Part[] = []; private loose: Loose[] = [];
  /** Per bone: index into parts, or -1 - index into loose. */
  private slot: Int16Array;
  readonly wings: Wing[] = [];
  readonly heads: Part[][] = []; readonly tails: Part[][] = []; readonly arms: { parts: Part[]; side: 1 | -1; /** Hangs from the head in front of all legs. */ trunk: boolean; /** 0..1, kept off the ground in front of it. */ held: number }[] = []; readonly horns: Part[] = [];
  /** Seconds one beat takes. */
  readonly beatTime: number;
  private beat = 1; private open = 0; private flutter = 0;

  /** skip: bones that somebody else poses. */
  constructor(private pose: Pose, limbs: readonly Limb[], a: Abilities, p: Personality, skip: ReadonlySet<number>) {
    const { joints, rig } = pose, made = new Map<number, Part>(), slow = lerp(1.12, 0.82, p.heavy);
    const lead = new Map(limbs.flatMap((l) => l.bones.map((b) => [b, l] as const)));
    this.slot = new Int16Array(joints.length).fill(9999);
    joints.forEach((_, i) => {
      if (i === 0 || skip.has(i)) return;
      const l = lead.get(i);
      if (!l) { this.slot[i] = -1 - this.loose.length; this.loose.push({ bone: i, x: 0, y: 0, vx: 0, vy: 0, phase: i * 1.7, walks: limbs.some((q) => q.kind === 'leg' && joints[q.bones[0]!]!.parent === i) }); return; }
      if (l.kind === 'leg') return;
      const base = FEEL[l.kind], feel = { ...base, freq: base.freq * slow * clamp(1.15 / Math.sqrt(0.4 + l.length * 0.6), 0.6, 1.4), limit: l.kind === 'head' ? base.limit / Math.sqrt(l.bones.length) : base.limit };
      const part: Part = { bone: i, feel, q: 0, v: 0, aim: 0, along: 1, want: 1, px: 0, py: 0, vx: 0, vy: 0, ax: 0, ay: 0, fresh: true };
      this.slot[i] = this.parts.length; made.set(i, part); this.parts.push(part);
    });
    let area = 0;
    for (const l of limbs) {
      const parts = l.bones.map((b) => made.get(b)).filter((b) => b !== undefined);
      if (!parts.length) continue;
      const rx = (l.root.x - rig.origin.x) * rig.facing, dx = (l.tip.x - l.root.x) * rig.facing, dy = l.tip.y - l.root.y, len = Math.hypot(dx, dy) || 1, side = rx >= (rig.torso.x - rig.origin.x) * rig.facing ? 1 : -1;
      if (l.kind === 'head') { this.heads.push(parts); this.faces.add(parts[parts.length - 1]!); }
      if (l.kind === 'tail') this.tails.push(parts);
      if (l.kind === 'horn') this.horns.push(...parts);
      if (l.kind === 'arm') for (const p of parts) this.hands.add(p);
      if (l.kind === 'arm') this.arms.push({ parts, side, trunk: isTrunk(l, limbs, rig), held: 0 });
      if (l.kind !== 'wing') continue;
      area += l.area;
      const down = dx > 0.3 * len ? 1 : -1, toDown = Math.acos(clamp(dy / len, -1, 1)), folded = l.confidence < 0.5;
      this.wings.push({ parts, down, folded, fold: folded ? 0 : Math.min(0.75, 0.42 * toDown), late: this.wings.length * 0.045, area: l.area });
    }
    if (new Set(this.wings.map((w) => w.down)).size > 1) for (const w of this.wings) w.fold = Math.min(0.42, 0.6 * w.fold);
    this.beatTime = clamp(0.16 + 0.095 * Math.sqrt(area) * (a.wingLoading !== null && a.wingLoading < 1 ? 1.1 : 1), 0.17, 0.62);
  }

  /** One full stroke, down and up again. */
  flap(): void { this.beat = 0; }

  /** Aims for the wings. open: 0 folded on the back, 1 spread. air: 0..1 how much they work on their own. */
  fly(dt: number, open: number, gliding: boolean, air: number, time: number): void {
    this.open = damp(this.open, open, open > this.open ? 16 : 6, dt);
    this.beat = Math.min(1, this.beat + dt / this.beatTime);
    this.flutter += (dt / this.beatTime) * (gliding ? 0.42 : 1);
    for (const w of this.wings) {
      const b = clamp(this.beat - w.late, 0, 1), stroke = b < 1 ? Math.sin(Math.PI * 2 * b ** 0.72) * (1 - 0.35 * b) : 0;
      const own = air * (gliding ? 0.24 : 0.42) * Math.sin(6.2831853 * (this.flutter - w.late * 2)), swing = clamp(stroke + own, -1, 1);
      const reach = w.folded ? 0.4 : 0.85, rest = (1 - this.open) * w.fold, lift = gliding && !w.folded ? -0.12 * this.open : 0;
      w.parts.forEach((p, k) => {
        const trail = k === 0 ? 1 : 0.3;
        p.aim = w.down * (k === 0 ? rest + lift + reach * swing : rest * 0.22 + reach * trail * swing + (gliding ? 0.05 * Math.sin(time * 5 + k) : 0));
        // Paper wings turn about their hinge, so from here they get shorter in the middle of a stroke and when they are put away.
        p.want = lerp(w.folded ? 1 : 0.8, 1, this.open) * (1 - (w.folded ? 0.12 : 0.22) * (1 - Math.abs(swing)) * Math.min(1, Math.abs(stroke) * 4 + air * (gliding ? 0 : 0.6)));
      });
    }
  }

  /** Water or breath draws everything loose towards this direction (body space), by k. Call after the aims are set. arms: whether they too let themselves be drawn. */
  stream(angle: number, k: number, time: number, arms = true): void {
    if (k < 0.01) return;
    for (const p of this.parts) {
      if (p.feel === FEEL.wing || !arms && this.hands.has(p)) continue;
      const a = this.pose.joints[p.bone]!.angle + this.pose.turn[0]!;
      p.aim = lerp(p.aim, clamp(wrap(angle - a), -1, 1) * p.feel.limit + 0.13 * Math.sin(2.3 * time + 1.7 * p.bone), k * (this.faces.has(p) ? 0.25 : 1));
    }
  }
  /** How far a trunk is held up. */
  get held(): number { return this.arms.reduce((m, a) => Math.max(m, a.held), 0); }
  /** Arms that climb reach further than arms that swing. */
  free = 1;

  step(dt: number, m: Motion, gust: number, time: number): void {
    for (const p of this.parts) {
      const j = this.pose.joints[p.bone]!, f = p.feel, w = 6.2831853 * f.freq, x = m.x + this.pose.x[p.bone]!, y = m.y + this.pose.y[p.bone]!;
      const kept = Number.isNaN(p.px), vx = kept ? p.vx : clamp((x - p.px) / dt, -30, 30), vy = kept ? p.vy : clamp((y - p.py) / dt, -30, 30);
      if (!p.fresh && !m.cut) { p.ax = damp(p.ax, clamp((vx - p.vx) / dt, -90, 90), 22, dt); p.ay = damp(p.ay, clamp((vy - p.vy) / dt, -90, 90), 22, dt); }
      p.px = x; p.py = y; p.vx = vx; p.vy = vy; p.fresh = false;
      const a = j.angle + this.pose.turn[p.bone]!, dx = Math.cos(a), dy = Math.sin(a), len = Math.max(0.5, j.len);
      // The free end stays behind when the joint is pulled away, and streams in the air that comes against it.
      const pull = clamp((-(dx * p.ay - dy * p.ax) * f.gain) / len, -40, 40), wind = (dx * (0.4 * Math.sin(time * 2.1 + x) * gust - m.vy) - dy * (gust - m.vx)) * f.drag * 1.6;
      const n = dt > 0.009 ? 2 : 1, h = dt / n;
      for (let k = 0; k < n; k++) { p.v += (w * w * (p.aim - p.q) - 2 * f.damping * w * p.v + pull + wind) * h; p.q += p.v * h; }
      const lim = f.limit * this.free;
      if (p.q > lim) { p.q = lim; p.v *= -0.2; } else if (p.q < -lim) { p.q = -lim; p.v *= -0.2; }
      p.along = damp(p.along, p.want, 24, dt);
    }
    for (const l of this.loose) {
      if (l.walks) { l.x = damp(l.x, 0, 8, dt); l.y = -0.05 * smooth(0.5, 3, Math.abs(m.vx)) * Math.abs(Math.sin(time * 9 + l.phase)); continue; }
      const tx = clamp(-0.09 * m.vx, -0.8, 0.8), ty = clamp(-0.06 * m.vy, -0.6, 0.6) + 0.09 * Math.sin(time * 1.7 + l.phase);
      l.vx += (90 * (tx - l.x) - 9 * l.vx) * dt; l.vy += (90 * (ty - l.y) - 9 * l.vy) * dt;
      l.x += l.vx * dt; l.y += l.vy * dt;
    }
  }

  /** The same tail, ears and arms on a body that has been put together anew: they swing on as they did. */
  takeOver(from: Soft): void {
    const { joints, rig } = this.pose, { joints: old, rig: was } = from.pose;
    for (const p of this.parts) for (const o of from.parts) {
      const a = joints[p.bone]!, b = old[o.bone]!;
      if (Math.hypot((a.x - b.x) * rig.facing + rig.origin.x - was.origin.x, a.y + rig.origin.y - b.y - was.origin.y) > 0.3 || Math.abs(wrap(a.angle - b.angle)) > 0.4) continue;
      p.q = o.q; p.v = o.v; p.aim = o.aim; p.along = o.along; p.want = o.want; p.vx = o.vx; p.vy = o.vy; p.ax = o.ax; p.ay = o.ay; p.px = p.py = NaN; p.fresh = false;
    }
    this.beat = from.beat; this.open = from.open; this.flutter = from.flutter; this.face = from.face;
  }

  /** 0..1: it turns its face to whoever holds the paper, and the head comes a little nearer. */
  face = 0; private faces = new Set<Part>(); private hands = new Set<Part>();
  /** Hangs bone i on its parent, if it is one of ours. k: 0 = exactly as drawn. */
  hang(i: number, k: number): void {
    const { pose } = this, p = this.parts[this.slot[i]!], l = this.loose[-1 - this.slot[i]!];
    if (!l) { const near = p && this.faces.has(p) ? 1 + 0.1 * k * this.face : 1; pose.follow(i, p ? k * p.q : 0, near * (p ? lerp(1, p.along, k) : 1), near); return; }
    const j = pose.joints[i]!;
    pose.set(i, pose.mapX(j.parent, j.x, j.y) + k * l.x, pose.mapY(j.parent, j.x, j.y) + k * l.y, pose.turn[j.parent]!);
  }
  /** The body has stopped: ears, tail and arms go on down. */
  drop(v: number): void { for (const p of this.parts) p.v += v * Math.cos(this.pose.joints[p.bone]!.angle); }
  /** A sudden shudder through everything that is loose. */
  jolt(v: number): void { this.parts.forEach((p, i) => { p.v += v * (i % 2 ? 1 : -1); }); }
}

function isTrunk(l: Limb, all: readonly Limb[], rig: Pose['rig']): boolean {
  const legs = all.filter((q) => q.kind === 'leg'), size = Math.max(rig.bounds.w, rig.bounds.h), ahead = legs.every((q) => (l.root.x - q.root.x) * rig.facing > 0.15 * rig.bounds.w);
  return legs.length > 1 && ahead && l.tip.y > l.root.y + 0.5 * l.length && rig.eyes.some((e) => Math.hypot(e.x - l.root.x, e.y - l.root.y) < 0.28 * size);
}
