// The rig in a common frame, and the pose of one moment.
// BODY SPACE: origin at the ground point under the centre of mass, y down, the nose always towards +x.
import type { Rig } from '../core/types';

/** Floats per vertex in Skin output: world x, y | sheet x, y | direction of the sheet's x axis in the world | height above the ground plane of the paper. */
export const STRIDE = 7;

export type Joint = { parent: number; x: number; y: number; angle: number; len: number };

export class Pose {
  readonly joints: Joint[];
  /** Posed joint positions and turn away from rest, in body space. */
  readonly x: Float32Array; readonly y: Float32Array; readonly turn: Float32Array;
  /** Rest position -> body space, 2x3 per bone. */
  private m: Float32Array;
  private dir: Float32Array;
  /** Four per vertex, for the bones in mesh.boneIdx. */
  readonly weight: Float32Array;

  constructor(readonly rig: Rig) {
    const f = rig.facing, o = rig.origin, n = rig.bones.length;
    this.joints = rig.bones.map((b) => ({ parent: b.parent, x: (b.x - o.x) * f, y: b.y - o.y, angle: Math.atan2(Math.sin(b.angle), Math.cos(b.angle) * f), len: b.len }));
    this.x = new Float32Array(n); this.y = new Float32Array(n); this.turn = new Float32Array(n);
    this.m = new Float32Array(6 * n); this.dir = new Float32Array(2 * n);
    this.weight = apart(rig);
    for (let i = 0; i < n; i++) this.set(i, this.joints[i]!.x, this.joints[i]!.y, 0);
  }

  /** Puts a joint at x, y with a turn; along and across scale the bone in its own direction (x and y for a torso). */
  set(i: number, x: number, y: number, turn: number, along = 1, across = 1): void {
    const j = this.joints[i]!, c = Math.cos(j.angle), s = Math.sin(j.angle), C = Math.cos(j.angle + turn), S = Math.sin(j.angle + turn), m = this.m, o = 6 * i;
    // R(angle + turn) * scale * R(-angle), then moved so that the rest joint lands on x, y.
    const a = C * along * c + S * across * s, b = S * along * c - C * across * s, d = C * along * s - S * across * c, e = S * along * s + C * across * c;
    m[o] = a; m[o + 1] = b; m[o + 2] = d; m[o + 3] = e;
    m[o + 4] = x - a * j.x - d * j.y; m[o + 5] = y - b * j.x - e * j.y;
    this.x[i] = x; this.y[i] = y; this.turn[i] = turn;
    this.dir[2 * i] = Math.cos(turn); this.dir[2 * i + 1] = Math.sin(turn);
  }
  /** Where bone i carries a rest point to. */
  mapX(i: number, x: number, y: number): number { const m = this.m, o = 6 * i; return m[o]! * x + m[o + 2]! * y + m[o + 4]!; }
  mapY(i: number, x: number, y: number): number { const m = this.m, o = 6 * i; return m[o + 1]! * x + m[o + 3]! * y + m[o + 5]!; }
  /** Hangs a bone on its parent with an extra turn. */
  follow(i: number, extra: number, along = 1): void {
    const j = this.joints[i]!, p = j.parent;
    this.set(i, this.mapX(p, j.x, j.y), this.mapY(p, j.x, j.y), this.turn[p]! + extra, along);
  }
  /** Lays a bone between two points: turned and stretched. */
  span(i: number, x0: number, y0: number, x1: number, y1: number): void {
    const j = this.joints[i]!;
    this.set(i, x0, y0, wrap(Math.atan2(y1 - y0, x1 - x0) - j.angle), Math.hypot(x1 - x0, y1 - y0) / Math.max(j.len, 1e-3));
  }
  /** Linear blend skinning of vertex v: body x, y and turn vector into out. */
  skin(v: number, rx: number, ry: number, out: Float32Array): void {
    const { boneIdx } = this.rig.mesh, { m, dir, weight } = this;
    let x = 0, y = 0, c = 0, s = 0;
    for (let k = 4 * v; k < 4 * v + 4; k++) {
      const w = weight[k]!;
      if (w === 0) continue;
      const b = boneIdx[k]!, o = 6 * b;
      x += w * (m[o]! * rx + m[o + 2]! * ry + m[o + 4]!); y += w * (m[o + 1]! * rx + m[o + 3]! * ry + m[o + 5]!);
      c += w * dir[2 * b]!; s += w * dir[2 * b + 1]!;
    }
    out[0] = x; out[1] = y; out[2] = c; out[3] = s;
  }
}

export const wrap = (a: number) => a - 6.2831853 * Math.round(a / 6.2831853);

/** Below the knee: which leg a bone belongs to, or -1. */
export function shinOf(rig: Rig): Int16Array {
  const of = new Int16Array(rig.bones.length).fill(-1);
  rig.limbs.forEach((l, i) => { if (l.kind === 'leg' && l.bones.length) of[l.bones[l.bones.length - 1]!] = i; });
  return of;
}

/** Skin weights without the paper that two legs share where they were drawn close together. Below the knee each vertex goes with one of them; hips stay soft. */
function apart(rig: Rig): Float32Array {
  const { boneIdx, boneW } = rig.mesh, w = boneW.slice(), shin = shinOf(rig), leg = new Int16Array(rig.bones.length).fill(-1);
  rig.limbs.forEach((l, i) => { if (l.kind === 'leg') for (const b of l.bones) leg[b] = i; });
  for (let v = 0; v < w.length; v += 4) {
    let mine = -1, most = 0, sum = 0, low = false;
    for (let k = v; k < v + 4; k++) {
      const b = boneIdx[k]!;
      low ||= w[k]! > 0.05 && shin[b]! >= 0;
      if (leg[b]! >= 0 && w[k]! > most) { most = w[k]!; mine = leg[b]!; }
    }
    if (!low) continue;
    for (let k = v; k < v + 4; k++) { const of = leg[boneIdx[k]!]!; if (of >= 0 && of !== mine) w[k] = 0; sum += w[k]!; }
    for (let k = v; k < v + 4; k++) w[k]! /= sum || 1;
  }
  return w;
}
