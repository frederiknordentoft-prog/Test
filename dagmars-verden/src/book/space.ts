// The room around the book. Units are tern: x right, y towards the player, z up from the table top.
import { clamp } from '../core/math';

/** A page. Two of them side by side are 32 tern wide, exactly what the world camera shows. */
export const PAGE_W = 16, PAGE_H = 22.25;
/** The paper is a little smaller than the boards that protect it. */
export const LEAF_W = PAGE_W - 0.5, LEAF_H = PAGE_H - 0.7;

export type Mat4 = Float32Array;
export const mat4 = (): Mat4 => { const m = new Float32Array(16); m[0] = m[5] = m[10] = m[15] = 1; return m; };

export function mul(out: Mat4, a: Mat4, b: Mat4): Mat4 {
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++)
    SCRATCH[c * 4 + r] = a[r]! * b[c * 4]! + a[4 + r]! * b[c * 4 + 1]! + a[8 + r]! * b[c * 4 + 2]! + a[12 + r]! * b[c * 4 + 3]!;
  out.set(SCRATCH);
  return out;
}
const SCRATCH = new Float32Array(16);

/** Where a thing lies: its origin, and how far it is turned on the table. */
export type Pose = { x: number; y: number; z: number; yaw: number };
export function poseMatrix(out: Mat4, p: Pose): Mat4 {
  const c = Math.cos(p.yaw), s = Math.sin(p.yaw);
  out.fill(0);
  out[0] = c; out[1] = s; out[4] = -s; out[5] = c; out[10] = 1; out[15] = 1;
  out[12] = p.x; out[13] = p.y; out[14] = p.z;
  return out;
}
/** Something held up in the air: tilt PI/2 stands it upright, facing the player. */
export function heldMatrix(out: Mat4, p: Pose, tilt: number, scale = 1): Mat4 {
  const c = Math.cos(p.yaw) * scale, s = Math.sin(p.yaw) * scale, ct = Math.cos(tilt), st = Math.sin(tilt);
  out.fill(0);
  out[0] = c; out[1] = s * ct; out[2] = -s * st;
  out[4] = -s; out[5] = c * ct; out[6] = -c * st;
  out[9] = st * scale; out[10] = ct * scale; out[15] = 1;
  out[12] = p.x; out[13] = p.y; out[14] = p.z;
  return out;
}
/** Swing about an axis parallel to y through (0, 0, z): angle 0 lies to the right, PI to the left. */
export function hingeMatrix(out: Mat4, angle: number, z: number): Mat4 {
  const c = Math.cos(angle), s = Math.sin(angle);
  out.fill(0);
  out[0] = c; out[2] = s; out[5] = 1; out[8] = -s; out[10] = c; out[14] = z; out[15] = 1;
  return out;
}

/** pitch 0 looks straight down; PI/2 would be level with the table. fov factor: 1 / tan(half the vertical angle). */
export type Camera = { x: number; y: number; z: number; dist: number; pitch: number; roll: number; shiftY: number };
export const FOCAL = 4.33;

export class Lens {
  readonly vp = mat4();
  readonly eye: [number, number, number] = [0, 0, 1];
  private cam: Camera = { x: 0, y: 0, z: 0, dist: 80, pitch: 0, roll: 0, shiftY: 0 };
  private aspect = 1;

  aim(c: Camera, aspect: number): this {
    const m = this.vp, s = Math.sin(c.pitch), k = Math.cos(c.pitch), cr = Math.cos(c.roll), sr = Math.sin(c.roll);
    Object.assign(this.cam, c); this.aspect = aspect;
    const eye = this.eye;
    eye[0] = c.x; eye[1] = c.y + c.dist * s; eye[2] = c.z + c.dist * k;
    // Screen axes in the room: right, down, and into the picture.
    const R = [1, 0, 0], D = [0, k, -s], F = [0, -s, -k];
    const X = [0, 1, 2].map((i) => cr * R[i]! - sr * D[i]!), Y = [0, 1, 2].map((i) => sr * R[i]! + cr * D[i]!);
    const dot = (v: number[]) => v[0]! * eye[0]! + v[1]! * eye[1]! + v[2]! * eye[2]!;
    for (let i = 0; i < 3; i++) {
      m[i * 4] = X[i]! * FOCAL / aspect; m[i * 4 + 1] = -Y[i]! * FOCAL + c.shiftY * F[i]!; m[i * 4 + 2] = 0; m[i * 4 + 3] = F[i]!;
    }
    m[12] = -dot(X) * FOCAL / aspect; m[13] = dot(Y) * FOCAL - c.shiftY * dot(F); m[14] = 0; m[15] = -dot(F);
    return this;
  }

  /** Room -> normalised device coordinates (y up). */
  project(x: number, y: number, z: number) {
    const m = this.vp, w = m[3]! * x + m[7]! * y + m[11]! * z + m[15]!;
    return { x: (m[0]! * x + m[4]! * y + m[8]! * z + m[12]!) / w, y: (m[1]! * x + m[5]! * y + m[9]! * z + m[13]!) / w };
  }

  /** Distance into the picture, along the view direction. */
  depth(x: number, y: number, z: number) { const m = this.vp; return m[3]! * x + m[7]! * y + m[11]! * z + m[15]!; }

  /** The point at height z under a screen position given in normalised device coordinates. */
  pick(nx: number, ny: number, z: number) {
    const c = this.cam, s = Math.sin(c.pitch), k = Math.cos(c.pitch), cr = Math.cos(c.roll), sr = Math.sin(c.roll);
    const a = nx * this.aspect / FOCAL, b = -(ny - c.shiftY) / FOCAL;
    const u = cr * a + sr * b, v = -sr * a + cr * b;
    const dx = u, dy = v * k - s, dz = -v * s - k;
    const t = (z - this.eye[2]) / dz;
    return { x: this.eye[0] + dx * t, y: this.eye[1] + dy * t };
  }
}

/** Camera height at which a view of this height (tern) fills the screen when looking straight down. */
export const distFor = (viewH: number) => viewH / 2 * FOCAL;

/** The part of the open book that fills a screen of this shape: centred on the gutter, never past the paper. */
export function spreadView(aspect: number): { w: number; h: number } {
  const w = 0.994 * Math.min(2 * LEAF_W, LEAF_H * aspect);
  return { w, h: w / aspect };
}

/** 0..1 inside a stretch of a longer timeline. */
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a), 0, 1);
