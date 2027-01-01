import type { Frame } from '../core/frame';
import { setFrame } from '../core/frame';
import { Mesh, type GL, type Tex } from '../core/gl';
import { clamp, lerp, smooth } from '../core/math';
import type { Kit } from './resources';
import type { Wisp as Def } from './scene';

/**
 * A pose in the plane of the body: forward and up, turned by `yaw` (0 looks right, 90 at you, 180 left). Degrees.
 * hip: forward, up. spine: lean of the hips, chest and neck, from upright. arm and leg: upper and lower part, from hanging, forward positive.
 */
export type Pose = { yaw: number; hip: [number, number]; spine: [number, number, number]; right: [number, number]; left: [number, number]; legRight: [number, number]; legLeft: [number, number] };
const flat = (p: Pose) => Float64Array.of(p.yaw, ...p.hip, ...p.spine, ...p.right, ...p.left, ...p.legRight, ...p.legLeft);
/** On its way: what it wears when it turns and goes. */
const GOING = flat({ yaw: 171, hip: [0, 4.6], spine: [10, 34, 62], right: [6, 14], left: [6, 14], legRight: [0, -6], legLeft: [0, -6] });

/** Joints: hip, chest, neck, head, then shoulder, elbow, hand and hip, knee, foot, right before left. */
const HIP = 0, CHEST = 1, NECK = 2, HEAD = 3, ARM = [4, 7], LEG = [10, 13], JOINTS = 16;
const RAD = Math.PI / 180, SPAN = 2 * Math.PI;
/** The body for the shader: two joints, their radii. */
const PARTS: readonly (readonly [number, number, number, number])[] = [
  [HIP, CHEST, 0.98, 1.36], [CHEST, NECK, 1.36, 0.66], [NECK, HEAD, 0.52, 0.8],
  [4, 5, 0.5, 0.36], [5, 6, 0.36, 0.36], [7, 8, 0.5, 0.36], [8, 9, 0.36, 0.36],
  [10, 11, 0.66, 0.48], [11, 12, 0.48, 0.4], [13, 14, 0.66, 0.48], [14, 15, 0.48, 0.4],
];
/** Seconds until it looks up. */
const LOOK_AT = 7;
const VERTS = 3200, FLOATS = 5, PEN = 80, REDRAW_S = 0.045;

/** Viskeren: a drawing somebody began. Its body is the bare paper, its outline the first searching lines. */
export class Wisp {
  private mesh: Mesh; private verts = new Float32Array(VERTS * FLOATS); private n = 0;
  private rest: Float64Array; private pose = new Float64Array(GOING.length);
  private x = new Float64Array(JOINTS); private y = new Float64Array(JOINTS); private z = new Float64Array(JOINTS);
  private seg = new Float32Array(PARTS.length * 4); private radii = new Float32Array(PARTS.length * 2);
  private at = new Float32Array(4); private box = new Float32Array(4); private rect = new Float32Array(4); private fade: Float32Array;
  private px = new Float64Array(PEN); private py = new Float64Array(PEN); private pp = new Float64Array(PEN); private pn = 0;
  private spine = { sx: new Float64Array(6), sy: new Float64Array(6) };
  private time = 0; private cos = 1; private sin = 0;
  /** Seconds since somebody came, the side they are on, and how far the face is turned to them. */
  private seen = 0; private side = 1; private look = 0;

  constructor(gl: GL, private def: Def) {
    this.mesh = new Mesh(gl, [2, 2, 1], this.verts, undefined, true);
    this.rest = flat(def.pose);
    this.fade = Float32Array.of(def.fade[0], def.fade[1]);
    PARTS.forEach((p, i) => { this.radii[i * 2] = p[2]; this.radii[i * 2 + 1] = p[3]; });
  }

  /** Once on every page it slowly turns the empty face to whoever has come. dx: how far off they are, 0 is nobody. */
  notice(f: Frame, dx: number) {
    if (dx === 0 || f.reducedMotion) return;
    this.seen += f.dt;
    if (this.look === 0) this.side = Math.sign(dx);
    this.look = smooth(LOOK_AT, LOOK_AT + 3.5, this.seen) * (1 - smooth(LOOK_AT + 8, LOOK_AT + 12, this.seen));
  }

  /** progress 0..1: it turns and goes. dx: how far it stands from its place. veil 0..1: held back behind somebody. */
  draw(f: Frame, kit: Kit, progress: number, dx: number, veil: number, anchor: Float32Array, z: number, sky: { tex: Tex; at: Float32Array; half: Float32Array }) {
    const { gl } = this.mesh, { def, at } = this, to = def.leave?.to ?? def.x, { par } = def;
    const turn = smooth(0.02, 0.24, progress), walk = smooth(0.16, 1, progress) * 0.35 + clamp((progress - 0.16) / 0.84, 0, 1) * 0.65;
    at[0] = def.x + dx + (to - def.x) * walk; at[1] = def.y; at[2] = def.size * (1 - 0.12 * walk); at[3] = def.lead * (1 - 0.5 * veil);
    if (def.leave && walk > 0) {
      const back = Math.sign(def.x - to), a = at[0] - 0.4 * back, b = def.x + 2.4 * back, { rect } = this;
      rect[0] = Math.min(a, b); rect[1] = def.leave.y0; rect[2] = Math.max(a, b); rect[3] = def.leave.y1;
      setFrame(kit.trail.use(), f).set('uWash', kit.wash).set('uPaper', kit.paper).set('uRect', rect).set('uPar', par).set('uAnchor', anchor).set('uZ', z);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    // Standing, it moves a tenth of a pixel between two of these.
    const t = f.reducedMotion ? 0 : f.time, fresh = !this.n || turn > 0 || Math.abs(t - this.time) > REDRAW_S;
    if (fresh) { this.move(t, turn, Math.abs(to - def.x) * walk / def.size); this.sketch(); }
    setFrame(kit.wispBody.use(), f).set('uSky', sky.tex).set('uAt', sky.at).set('uHalf', sky.half).set('uPaper', kit.paper).set('uWash', kit.wash).set('uWisp', at).set('uPar', par).set('uZ', z).set('uAnchor', anchor)
      .set('uSeg', this.seg).set('uRad', this.radii).set('uBox', this.box).set('uSheet', def.paper).set('uLift', def.lift ?? 0).set('uVeil', veil).set('uLead', def.graphite).set('uFade', this.fade);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    setFrame(kit.wispLine.use(), f).set('uPaper', kit.paper).set('uWisp', at).set('uPar', par).set('uZ', z).set('uAnchor', anchor).set('uLead', def.graphite).set('uFade', this.fade);
    if (fresh) this.mesh.setVerts(this.verts, this.n * FLOATS);
    this.mesh.draw(gl.TRIANGLE_STRIP);
  }

  // ---- the body ----

  private joint(i: number, from: number, len: number, deg: number, side = 0) {
    const a = deg * RAD, fwd = Math.sin(a) * len, up = Math.cos(a) * len;
    this.x[i] = this.x[from]! + fwd * this.cos + side * this.sin; this.y[i] = this.y[from]! - up; this.z[i] = this.z[from]! + fwd * this.sin - side * this.cos;
  }
  /** t: seconds, turn: 0 at rest, 1 on its way. gone: how far it has walked, in its own measure. */
  private move(t: number, turn: number, gone: number) {
    const { pose: p, rest, def } = this, right = def.leave !== undefined && def.leave.to > def.x;
    this.time = t;
    for (let i = 0; i < p.length; i++) p[i] = lerp(rest[i]!, i || !right ? GOING[i]! : 180 - GOING[0]!, turn);
    const breath = Math.sin(t * 0.7), shift = Math.sin(t * 0.23) * (1 - turn), step = gone * 1.15, gait = smooth(0, 1.4, gone);
    this.cos = Math.cos(p[0]! * RAD); this.sin = Math.sin(p[0]! * RAD);
    const sway = 0.16 * shift + 0.22 * gait * Math.sin(step), dip = 0.16 * gait * Math.abs(Math.cos(step));
    this.x[HIP] = p[1]! * this.cos + sway * this.sin; this.y[HIP] = -p[2]! + dip; this.z[HIP] = p[1]! * this.sin;
    this.joint(CHEST, HIP, 2.6, p[3]! + 1.6 * shift + 0.5 * breath);
    this.joint(NECK, CHEST, 1.35, p[4]! * (1 - 0.35 * this.look) + 0.8 * breath);
    this.joint(HEAD, NECK, 1.05, lerp(p[5]!, 22, this.look * (1 - turn)) + 3 * Math.sin(t * 0.17 + 1) * (1 - turn) + 3 * gait * Math.sin(step * 2));
    for (let k = 0; k < 2; k++) {
      const s = k ? 1 : -1, a = ARM[k]!, l = LEG[k]!, u = k ? 8 : 6, g = k ? 12 : 10, swing = gait * Math.sin(step) * s;
      this.joint(a, CHEST, 0.35, 20, s * 1.5);
      this.joint(a + 1, a, 2.35, 180 - p[u]! - 13 * swing - 1.5 * shift, s * 0.3);
      this.joint(a + 2, a + 1, 2.3, 180 - p[u + 1]! - 13 * swing - 5 * Math.max(0, swing), -s * 0.05);
      this.joint(l, HIP, 0.2, 180, s * 0.62);
      this.joint(l + 1, l, 2.35, 180 - p[g]! + 22 * swing, s * 0.05);
      this.joint(l + 2, l + 1, 2.35, 180 - p[g + 1]! + 22 * swing + 16 * gait * (Math.cos(step) * s * 0.5 + 0.5), 0);
    }
    const { box, x, y } = this;
    box.fill(0);
    for (let i = 0; i < JOINTS; i++) { box[0] = Math.min(box[0]!, x[i]! - 2); box[1] = Math.min(box[1]!, y[i]! - 2); box[2] = Math.max(box[2]!, x[i]! + 2); box[3] = Math.max(box[3]!, y[i]! + 1.4); }
    for (let k = 0; k < PARTS.length; k++) { const [i, j] = PARTS[k]!; this.seg[k * 4] = x[i]!; this.seg[k * 4 + 1] = y[i]!; this.seg[k * 4 + 2] = x[j]!; this.seg[k * 4 + 3] = y[j]!; }
  }

  // ---- the pencil ----

  private dot(x: number, y: number, press: number) { const i = this.pn++; this.px[i] = x; this.py[i] = y; this.pp[i] = press; }
  /** Finish a line: the hand trembles a little, and searches again very slowly. */
  private lift(width: number, seed: number, tremble = 0.05) {
    const { px, py, pp, pn, verts: v } = this, t = this.time * 0.35;
    let run = seed * 7.3;
    for (let i = 0; i < pn; i++) {
      const a = Math.max(0, i - 1), b = Math.min(pn - 1, i + 1), dx = px[b]! - px[a]!, dy = py[b]! - py[a]!, l = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / l, ny = dx / l;
      if (i) { const ex = px[i]! - px[i - 1]!, ey = py[i]! - py[i - 1]!; run += Math.sqrt(ex * ex + ey * ey); }
      const off = tremble * (Math.sin(run * 1.7 + seed * 5 + t) + 0.45 * Math.sin(run * 4.1 + seed * 11 - t * 1.6)), w = width * (0.65 + 0.35 * Math.sin(run * 0.9 + seed * 3)), press = pp[i]!;
      const first = this.n;
      if (i === 0 && first) { v.copyWithin(first * FLOATS, (first - 1) * FLOATS, first * FLOATS); this.n++; }
      for (let s = -1; s <= 1; s += 2) {
        const q = this.n++ * FLOATS;
        v[q] = px[i]! + nx * (off + s * w); v[q + 1] = py[i]! + ny * (off + s * w); v[q + 2] = s; v[q + 3] = run; v[q + 4] = press;
        if (i === 0 && s < 0 && first) { v.copyWithin(this.n * FLOATS, q, q + FLOATS); this.n++; }
      }
    }
    this.pn = 0;
  }
  private oval(x: number, y: number, rx: number, ry: number, tilt: number, from: number, turns: number, width: number, press: number, seed: number) {
    const n = Math.round(30 * turns), c = Math.cos(tilt), s = Math.sin(tilt);
    for (let i = 0; i <= n; i++) {
      const u = i / n, a = from + u * turns * SPAN, k = 1 + 0.05 * (u - 0.5) + 0.02 * Math.sin(a * 2 + seed), ex = Math.cos(a) * rx * k, ey = Math.sin(a) * ry * k;
      this.dot(x + ex * c - ey * s, y + ex * s + ey * c, press * Math.sin(Math.PI * (0.05 + 0.9 * u)) ** 0.6);
    }
    this.lift(width, seed);
  }
  /** From one point past another, bowed sideways, begun and ended in the air. */
  private stroke(ax: number, ay: number, bx: number, by: number, bow: number, over: number, width: number, press: number, seed: number, tremble = 0.05) {
    const dx = bx - ax, dy = by - ay, n = Math.max(6, Math.min(40, Math.round(Math.hypot(dx, dy) * 4)));
    for (let i = 0; i <= n; i++) { const u = lerp(-over, 1 + over, i / n), k = 4 * u * (1 - u) * bow; this.dot(ax + dx * u - dy * k, ay + dy * u + dx * k, press * Math.sin(Math.PI * (0.04 + 0.92 * i / n)) ** 0.7); }
    this.lift(width, seed, tremble);
  }
  /** Both sides of an arm or a leg. */
  private limb(i: number, j: number, ra: number, rb: number, width: number, press: number, seed: number) {
    const { x, y } = this, ax = x[i]!, ay = y[i]!, bx = x[j]!, by = y[j]!, l = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / l, ny = (bx - ax) / l;
    for (let s = -1; s <= 1; s += 2) this.stroke(ax + nx * ra * s, ay + ny * ra * s, bx + nx * rb * s, by + ny * rb * s, -0.05 * s, 0.07, width, press, seed + s);
  }

  /** The whole drawing: a few searching lines, left off as soon as they were nearly right, and one shape that is meant, the face. */
  private sketch() {
    const { x, y, z, cos, sin, look } = this;
    this.n = 0;
    const hx = x[HEAD]!, hy = y[HEAD]!, nx = x[NECK]!, ny = y[NECK]!, cx = x[CHEST]!, cy = y[CHEST]!, bx = x[HIP]!, by = y[HIP]!;
    const nod = Math.atan2(hx - nx, ny - hy), wide = Math.abs(sin);
    // Arms and legs, the farther pair first and fainter.
    const first = z[ARM[0]!]! < z[ARM[1]!]! ? 0 : 1;
    for (let q = 0; q < 2; q++) {
      const near = q === 1, k = near ? 1 - first : first, a = ARM[k]!, l = LEG[k]!, p = near ? 0.8 : 0.4, w = near ? 0.045 : 0.034, s = 20 + k * 20;
      this.limb(l, l + 1, 0.6, 0.44, w, p * 0.7, s); this.limb(l + 1, l + 2, 0.42, 0.34, w * 0.9, p * 0.5, s + 3);
      this.limb(a, a + 1, 0.44, 0.31, w, p, s + 8); this.limb(a + 1, a + 2, 0.31, 0.27, w, p * 0.9, s + 11);
      if (near) this.oval(x[a]!, y[a]!, 0.55, 0.6, 0.3, 3.6, 0.45, 0.03, p * 0.6, s + 6);
      this.hand(a + 1, a + 2, near, p, s + 14);
    }
    // One long line from the crown over the back and down: the first one drawn, and the best.
    const back = cos >= 0 ? -1 : 1;
    const { sx, sy } = this.spine;
    for (let q = 0; q < 2; q++) {
      const o = q * 0.13;
      sx[0] = hx; sx[1] = nx + back * 0.45; sx[2] = cx + back * (1.14 + 0.1 * wide); sx[3] = (cx + bx) / 2 + back * (1.2 + o); sx[4] = bx + back * (0.95 + o); sx[5] = bx + back * (0.85 + o * 2);
      sy[0] = hy - 1 - o; sy[1] = ny - 0.62 - o; sy[2] = cy - 0.75; sy[3] = (cy + by) / 2; sy[4] = by; sy[5] = 0.2 + o;
      // The second time the hand only went over the shoulder.
      const end = q ? 3 : 5;
      for (let i = q; i < end; i++) for (let k = i > q ? 1 : 0; k <= 7; k++) { const u = k / 7; this.dot(spline(sx, i, u), spline(sy, i, u), (q ? 0.4 * Math.sin(Math.PI * (i + u - 1) / 2) : 0.95 * Math.min(1, (i + u) * 1.5 + 0.2)) * (1 - smooth(3.4, 5, i + u))); }
      this.lift(q ? 0.032 : 0.055, 60 + q, 0.04);
    }
    this.stroke(cx - back * 1.2, cy + 0.5, bx - back * 0.95, by + 0.4, back * 0.1, -0.06, 0.038, 0.5, 63);
    // The face: an egg with nothing in it. Turned to you it is broader.
    const rx = 0.77 + 0.1 * look, tilt = nod * 0.55 * (1 - 0.6 * look), fx = hx + 0.12 * look * this.side;
    this.oval(fx, hy, rx, 0.98, tilt, 2.6, 1.15, 0.062, 1, 70);
    this.oval(fx + 0.07, hy - 0.05, rx + 0.06, 0.94, tilt + 0.2, 4.4, 0.55, 0.03, 0.5, 71);
    // Two lines say which way it faces, no more than that, and only while it looks.
    if (look > 0.01) for (let q = 0; q < 2; q++) {
      for (let i = 0; i <= 14; i++) {
        const u = (i / 14) * 1.5 - 0.75, ex = q ? u * 0.9 : this.side * 0.3 * Math.sqrt(1 - u * u), ey = q ? 0.05 + 0.2 * (1 - u * u) : u;
        this.dot(fx + ex, hy + ey, 0.5 * look * Math.sin(Math.PI * (0.08 + 0.84 * i / 14)) ** 0.5);
      }
      this.lift(0.028, 74 + q, 0.02);
    }
  }
  /** The near hand was begun: an open palm and the first fingers. The other is only a hook. */
  private hand(wrist: number, i: number, near: boolean, press: number, seed: number) {
    const { x, y } = this, dx = x[i]! - x[wrist]!, dy = y[i]! - y[wrist]!, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, px = x[i]! + ux * 0.2, py = y[i]! + uy * 0.2;
    if (!near) { this.oval(px, py, 0.42, 0.3, Math.atan2(uy, ux), 1, 0.4, 0.028, press * 0.8, seed); return; }
    for (let k = -1.5; k <= 1.5; k++) this.stroke(px - uy * k * 0.2, py + ux * k * 0.2, px + ux * (1.05 - 0.12 * Math.abs(k)) - uy * k * 0.3, py + uy * (1.05 - 0.12 * Math.abs(k)) + ux * k * 0.3, 0.1 * k, 0.05, 0.034, press * 0.8, seed + 2 + k, 0.03);
  }

  dispose() { this.mesh.dispose(); }
}

/** Catmull-Rom through p, on the stretch from i to i + 1. */
function spline(p: Float64Array, i: number, t: number): number {
  const a = p[Math.max(0, i - 1)]!, b = p[i]!, c = p[i + 1]!, d = p[Math.min(p.length - 1, i + 2)]!;
  return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
}
