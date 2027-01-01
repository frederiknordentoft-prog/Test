import { FRAME_GLSL, setFrame, type Frame } from '../core/frame';
import { Mesh, Program, type GL } from '../core/gl';
import { clamp, damp, lerp, smooth } from '../core/math';
import { rng } from '../core/rng';
import { CRUMB_FS, CRUMB_VS } from '../creature/glsl';
import { profileAt, VOID, type PageDef, type Profile, type Things } from '../sim/page';
import { NIGHT_GLSL, type Night } from './dark';
import type { Kit } from './resources';
import { FRONT_GLSL } from './shader';

/**
 * Viskeren's hand: a left hand with its palm down, the thumb nearest to us. It is carved once out of round forms in a straight rest pose,
 * hung on seventeen bones, and drawn as bare paper that a pencil has shaded. Here x points along the fingers, y out of the back of the hand
 * and z towards the thumb and the eye; on the page x is to the right and y up, until the shader turns it down.
 */
export type V3 = [number, number, number];
export const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const mix = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
/** Where a bone begins, its direction, and which way its back is turned. */
export type Bone = { o: V3; x: V3; y: V3; z: V3 };
export const bone = (o: V3, x: V3, back: V3): Bone => { const y = unit(add(back, x, -dot(back, x))); return { o, x, y, z: cross(x, y) }; };

type Digit = { root: V3; dir: V3; back: V3; len: V3; r: [number, number, number, number]; /** Where it stands compared with the longest finger, which lane, and when in the ripple it steps. */ home: number; lane: number; turn: number };
const finger = (root: V3, splay: number, len: V3, r: Digit['r'], home: number, lane: number, turn: number): Digit => ({ root, dir: [Math.cos(splay), 0, Math.sin(splay)], back: [0, 1, 0], len, r, home, lane, turn });
/** Fore, middle, ring, little finger and thumb. */
export const DIGITS: readonly Digit[] = [
  finger([7.7, 0.15, 2.85], 0.24, [5.6, 3.6, 2.7], [0.98, 0.82, 0.68, 0.52], -2.2, 4.2, 0.62),
  finger([8.1, 0.35, 0.9], 0.05, [6.2, 4.2, 2.9], [1.0, 0.84, 0.70, 0.54], -0.2, 1.4, 0.41),
  finger([7.5, 0.2, -1.05], -0.15, [5.8, 4.0, 2.8], [0.94, 0.79, 0.66, 0.51], 0, -1.6, 0.2),
  finger([6.6, -0.15, -2.8], -0.36, [4.7, 3.0, 2.5], [0.84, 0.69, 0.57, 0.45], -0.9, -4.6, 0),
  { root: [1.5, -0.7, 2.3], dir: unit([0.74, -0.2, 0.62]), back: [-0.3, 0.62, 0.72], len: [4.9, 3.9, 3.1], r: [1.25, 0.95, 0.86, 0.6], home: -7.6, lane: 5.6, turn: 0.84 },
];
export const THUMB = 4, BONES = 17, ARM = 0, PALM = 1, first = (d: number) => 2 + d * 3;
/** The joints of a digit in the rest pose, its tip last. */
const jointsOf = ({ root, dir, len }: Digit): [V3, V3, V3, V3] => { const a = add(root, dir, len[0]), b = add(a, dir, len[1]); return [root, a, b, add(b, dir, len[2])]; };
export const REST: readonly Bone[] = [bone([0, 0, 0], [1, 0, 0], [0, 1, 0]), bone([0, 0, 0], [1, 0, 0], [0, 1, 0]), ...DIGITS.flatMap((d) => jointsOf(d).slice(0, 3).map((o) => bone(o, d.dir, d.back)))];

// ---------------------------------------------------------------- carving

/** From a to b, a round form that tapers; k: how softly it runs into the others of its part. */
type Form = { a: V3; b: V3; ra: number; rb: number; k: number };
function forms(): Form[][] {
  const palm: Form[] = [], f = (to: Form[], a: V3, b: V3, ra: number, rb: number, k: number) => { to.push({ a, b, ra, rb, k }); };
  // Forearm: two bones, the swelling of the muscle, and the knob at the wrist on the side of the little finger.
  f(palm, [-16, -0.1, 0.9], [-0.6, 0, 0.75], 2.7, 1.32, 1.2); f(palm, [-16, 0.1, -1.2], [-0.6, 0.1, -0.75], 2.6, 1.28, 1.2); f(palm, [-16, -1.1, 0.5], [-6, -0.5, 0.2], 2.9, 1.7, 2);
  f(palm, [-1.3, 0.75, -1.35], [-1.0, 0.72, -1.4], 0.72, 0.7, 0.9); f(palm, [-0.9, 0.3, 1.5], [0.4, 0.1, 1.6], 0.75, 0.8, 0.9);
  DIGITS.slice(0, THUMB).forEach((d, i) => { // the long bones of the hand, and a tendon from the wrist to every knuckle
    const [x, y, z] = d.root; f(palm, [0.8, 0, z * 0.42], [x - 0.5, y - 0.1, z * 0.96], 1.28, 1.02 - 0.04 * i, 1.1); f(palm, [1.2, 1.18, z * 0.24], [x - 0.5, y + 0.95, z], 0.2, 0.24, 0.42); f(palm, [x - 0.15, y + 0.34, z], [x + 0.2, y + 0.3, z], 0.86, 0.84, 0.5);
  });
  // The ball of the thumb, and the heel on the other side.
  f(palm, [1.5, -0.95, 1.9], [4.9, -0.9, 3.0], 1.45, 1.0, 1.4); f(palm, [1.3, -0.8, -1.7], [5.4, -0.7, -2.5], 1.25, 1.0, 1.2); f(palm, [3.2, -0.3, 2.3], [6.3, -0.05, 3.1], 0.7, 0.7, 1.2);
  return [palm, ...DIGITS.map((d, i) => {
    const own: Form[] = [], j = jointsOf(d), up = REST[first(i)]!.y, thumb = i === THUMB, [r0, r1, r2, r3] = d.r, at = (p: V3, k: number) => add(p, up, k);
    f(own, j[0], j[1], r0, r1 * 0.94, 0.4); f(own, j[1], j[2], r1 * 0.94, r2 * 0.95, 0.4); f(own, j[2], j[3], r2 * 0.95, r3, 0.3);
    f(own, at(j[1], 0.1), at(add(j[1], d.dir, 0.1), 0.1), r1 * 1.02, r1, 0.45); f(own, at(j[2], 0.04), at(add(j[2], d.dir, 0.1), 0.04), r2 * 1.02, r2, 0.35); // joints
    f(own, at(add(j[0], d.dir, 1.6), -0.34), at(add(j[1], d.dir, -1.3), -0.26), r0 * 0.78, r1 * 0.8, 0.5); // flesh below, between the joints, and the pad of the tip
    f(own, at(add(j[1], d.dir, 1), -0.16), at(add(j[2], d.dir, -0.9), -0.14), r1 * 0.78, r2 * 0.82, 0.45); f(own, at(add(j[2], d.dir, 1.1), -0.16), at(add(j[3], d.dir, -0.15), -0.12), r2 * 0.8, r3 * 0.95, 0.4);
    if (thumb) f(own, at(add(j[0], d.dir, 0.4), 0.55), at(j[1], 0.72), 0.3, 0.3, 0.5);
    return own;
  })];
}
/** The forms of every part as plain numbers, and a capsule around each digit: whatever is far from it need not be asked about. */
const PARTS = forms().map((own) => Float64Array.from(own.flatMap(({ a, b, ra, rb, k }) => { const d = add(b, a, -1); return [...a, ...d, 1 / dot(d, d), ra, rb - ra, k]; })));
const WIDE = 1.75, SEAM = 1;
/** The surface at p: distance, and with it the thickness of what is nearest and which part that is. */
const near = { r: 1, part: 0 };
function carve(x: number, y: number, z: number): number {
  let all = 1e3, thick = 1, part = 0;
  for (let g = 0; g < PARTS.length; g++) {
    let k = 0;
    if (g) {
      const { root, dir, len } = DIGITS[g - 1]!, px = x - root[0], py = y - root[1], pz = z - root[2], s = px * dir[0] + py * dir[1] + pz * dir[2], c = clamp(s, 0, len[0] + len[1] + len[2]);
      if ((px - dir[0] * c) ** 2 + (py - dir[1] * c) ** 2 + (pz - dir[2] * c) ** 2 > Math.max(0.1, all + SEAM + WIDE) ** 2) continue;
      // Between two fingers the skin is stretched near the knuckles only.
      k = lerp(SEAM, 0.1, smooth(1, g === THUMB + 1 ? 5 : 3.4, s));
    }
    const f = PARTS[g]!;
    let d = 1e3, r = 1;
    for (let i = 0; i < f.length; i += 10) {
      const px = x - f[i]!, py = y - f[i + 1]!, pz = z - f[i + 2]!, dx = f[i + 3]!, dy = f[i + 4]!, dz = f[i + 5]!, u = (px * dx + py * dy + pz * dz) * f[i + 6]!, t = u < 0 ? 0 : u > 1 ? 1 : u, q = f[i + 7]! + f[i + 8]! * t, m = f[i + 9]!;
      const ex = px - dx * t, ey = py - dy * t, ez = pz - dz * t, e = Math.sqrt(ex * ex + ey * ey + ez * ez) - q, h = 0.5 + (0.5 * (d - e)) / m;
      if (h <= 0) continue;
      if (h >= 1) { d = e; if (q > 0.45) r = q; } else { d += (e - d) * h - m * h * (1 - h); if (q > 0.45) r += (q - r) * h; }
    }
    if (!g) { all = d; thick = r; continue; }
    const h = clamp(0.5 + (0.5 * (all - d)) / k, 0, 1);
    if (d < all) part = g;
    all += (d - all) * h - k * h * (1 - h); thick += (r - thick) * h;
  }
  near.r = thick; near.part = part;
  return all;
}

const CELL = 0.375, LOW: V3 = [-15.4, -4.4, -8.2], SIZE: V3 = [102, 23, 52], BLOCK = 4, FLOATS = 20;
export type Cut = { verts: Float32Array; idx: Uint16Array };
type Net = { /** Points on the surface, the way out of it there, how deep they lie between others, 0..1, and who lies beside whom. */ p: V3[]; n: V3[]; deep: number[]; tri: number[]; beside: Set<number>[] };
/** The skin of whatever `carve` measures the distance to: one point in every cell the surface runs through, moved onto it. */
export function net(carve: (x: number, y: number, z: number) => number, low: V3, size: Readonly<V3>, cell_: number): Net {
  const [nx, ny, nz] = size, at = (i: number, j: number, k: number) => i + nx * (j + ny * k), val = new Float32Array(nx * ny * nz), half = (BLOCK * cell_) / 2, pos = (n: number, c: number) => low[c]! + n * cell_;
  /** Corners of the blocks the surface may run through. Nothing happens in the others. */
  const live: [number, number, number][] = [], each = (from: number, f: (i: number, j: number, k: number) => void) => { for (const [a, b, c] of live) for (let k = Math.max(from, c); k < Math.min(nz - 1, c + BLOCK); k++) for (let j = Math.max(from, b); j < Math.min(ny - 1, b + BLOCK); j++) for (let i = Math.max(from, a); i < Math.min(nx - 1, a + BLOCK); i++) f(i, j, k); };
  for (let k = 0; k < nz; k += BLOCK) for (let j = 0; j < ny; j += BLOCK) for (let i = 0; i < nx; i += BLOCK) {
    const d = carve(pos(i, 0) + half, pos(j, 1) + half, pos(k, 2) + half), far = Math.abs(d) > half * 1.75;
    if (!far) live.push([i, j, k]);
    for (let c = k; c < Math.min(nz, k + BLOCK); c++) for (let b = j; b < Math.min(ny, j + BLOCK); b++) for (let a = i; a < Math.min(nx, i + BLOCK); a++) val[at(a, b, c)] = far ? d : carve(pos(a, 0), pos(b, 1), pos(c, 2));
  }
  const cell = new Int32Array(val.length).fill(-1), p: V3[] = [], tri: number[] = [];
  each(0, (i, j, k) => {
    const o = at(i, j, k), within = val[o]! < 0;
    let n = 0, sx = 0, sy = 0, sz = 0, cuts = false;
    for (let c = 1; c < 8 && !cuts; c++) cuts = val[o + (c & 1) + nx * ((c >> 1) & 1) + nx * ny * (c >> 2)]! < 0 !== within;
    if (!cuts) return;
    for (let e = 0; e < 12; e++) {
      const ax = e >> 2, u = e & 1, v = (e >> 1) & 1, a = ax === 0 ? [0, u, v] : ax === 1 ? [u, 0, v] : [u, v, 0], b = a.map((q, c) => (c === ax ? 1 : q)), p0 = val[at(i + a[0]!, j + a[1]!, k + a[2]!)]!, p1 = val[at(i + b[0]!, j + b[1]!, k + b[2]!)]!;
      if (p0 < 0 === p1 < 0) continue;
      const t = p0 / (p0 - p1); n++; sx += a[0]! + (b[0]! - a[0]!) * t; sy += a[1]! + (b[1]! - a[1]!) * t; sz += a[2]! + (b[2]! - a[2]!) * t;
    }
    if (n) { cell[at(i, j, k)] = p.length; p.push([pos(i + sx / n, 0), pos(j + sy / n, 1), pos(k + sz / n, 2)]); }
  });
  each(1, (i, j, k) => { for (let ax = 0; ax < 3; ax++) {
    const a = val[at(i, j, k)]!, b = val[at(i + (ax === 0 ? 1 : 0), j + (ax === 1 ? 1 : 0), k + (ax === 2 ? 1 : 0))]!;
    if (a < 0 === b < 0) continue;
    const [u, v] = ax === 0 ? [[0, 1, 0], [0, 0, 1]] : ax === 1 ? [[0, 0, 1], [1, 0, 0]] : [[1, 0, 0], [0, 1, 0]], c = (s: number, t: number) => cell[at(i - s * u![0]! - t * v![0]!, j - s * u![1]! - t * v![1]!, k - s * u![2]! - t * v![2]!)]!;
    tri.push(c(0, 0), c(1, 0), c(1, 1), c(0, 0), c(1, 1), c(0, 1));
  } });
  const beside: Set<number>[] = p.map(() => new Set()), out: V3[] = [], deep: number[] = [];
  for (let t = 0; t < tri.length; t += 3) for (let q = 0; q < 3; q++) { beside[tri[t + q]!]!.add(tri[t + ((q + 1) % 3)]!); beside[tri[t + q]!]!.add(tri[t + ((q + 2) % 3)]!); }
  p.forEach((q, i) => {
    const e = 0.04, c = (a: number, b: number, d: number) => carve(q[0] + a * e, q[1] + b * e, q[2] + d * e), s0 = c(1, -1, -1), s1 = c(-1, -1, 1), s2 = c(-1, 1, -1), s3 = c(1, 1, 1), n = unit([s0 - s1 - s2 + s3, s2 + s3 - s0 - s1, s1 + s3 - s0 - s2]);
    p[i] = q = add(q, n, -(s0 + s1 + s2 + s3) / 4); out.push(n); deep.push(clamp(carve(...add(q, n, 1.3)) / 1.3, 0, 1));
  });
  return { p, n: out, deep, tri, beside };
}
/** Skin gives: what carries a point is shared with its neighbours. Then the four that carry it most, and how much each. */
export function carry(verts: Float32Array, carried: Float32Array[], beside: readonly Set<number>[]): void {
  const bones = carried[0]!.length;
  for (let pass = 0; pass < 4; pass++) { const was = carried.map((w) => w.slice()); beside.forEach((s, i) => { const w = carried[i]!; for (const j of s) for (let b = 0; b < bones; b++) w[b]! += was[j]![b]! / s.size; for (let b = 0; b < bones; b++) w[b]! /= 2; }); }
  carried.forEach((w, i) => {
    const top = [...w.keys()].sort((a, b) => w[b]! - w[a]!).slice(0, 4), sum = top.reduce((s, b) => s + w[b]!, 0);
    top.forEach((b, k) => { verts[i * FLOATS + 12 + k] = b; verts[i * FLOATS + 16 + k] = w[b]! / sum; });
  });
}
/** Cut it out, which takes a while and needs no screen: every point with its normal, how deep it lies between others, and the bones that carry it. from: where the forearm is cut off. */
export function sculpt(cell = CELL, from = LOW[0]): Cut {
  const { p, n: out, deep, tri, beside } = net(carve, [from, LOW[1], LOW[2]], [Math.ceil((SIZE[0] * CELL + LOW[0] - from) / cell), Math.ceil((SIZE[1] * CELL) / cell), Math.ceil((SIZE[2] * CELL) / cell)], cell), verts = new Float32Array(p.length * FLOATS), carried: Float32Array[] = [];
  p.forEach((q, i) => {
    const n = out[i]!;
    carve(...q);
    const o = i * FLOATS, g = near.part, r = near.r, w = new Float32Array(BONES), lie = [99, 0, 0, 99];
    // Who carries it: along the nearest digit, or the palm and the arm.
    let d = g - 1;
    if (d < 0) { let best = 1.9; DIGITS.slice(0, THUMB).forEach((f, k) => { const v = add(q, f.root, -1), s = dot(v, f.dir), off = Math.abs(dot(v, [-f.dir[2], 0, f.dir[0]])); if (s > -1.2 && off < best) { best = off; d = k; } }); }
    if (d < 0) { const k = smooth(-2, 1.4, q[0]); w[ARM] = 1 - k; w[PALM] = k; }
    else {
      const f = DIGITS[d]!, b = first(d), s = dot(add(q, f.root, -1), f.dir), k0 = d === THUMB ? smooth(-0.4, 2.6, s) : smooth(-1.1, 1.0, s), k1 = smooth(-0.62, 0.62, s - f.len[0]), k2 = smooth(-0.5, 0.5, s - f.len[0] - f.len[1]), { y, z } = REST[b]!, v = add(q, f.root, -1);
      w[PALM] = 1 - k0; w[b] = k0 * (1 - k1); w[b + 1] = k0 * k1 * (1 - k2); w[b + 2] = k0 * k1 * k2;
      if (g > 0) { const e1 = s - f.len[0], e2 = e1 - f.len[1]; lie[0] = (e2 * 2.6) / f.len[2]; lie[1] = dot(v, z) / r; lie[2] = dot(n, y); lie[3] = Math.abs(e1) < Math.abs(e2) ? e1 : e2; }
    }
    carried.push(w);
    verts.set([...q, r, ...n, deep[i]!, ...lie], o);
  });
  carry(verts, carried, beside);
  return { verts, idx: Uint16Array.from(tri) };
}

// ---------------------------------------------------------------- shaders

export const skinVs = (bones: number) => FRAME_GLSL + `
in vec4 aAt; in vec4 aOut; in vec4 aLie; in vec4 aWho; in vec4 aHow; uniform vec4 uBone[${bones * 3}]; out vec3 vRest; out vec3 vN; out vec4 vLie; out vec2 vP; out vec2 vForm; out float vDeep;
void main(){ vec4 a=vec4(0.),b=a,c=a; for(int i=0;i<4;i++){ int k=int(aWho[i]+.5)*3; float w=aHow[i]; a+=uBone[k]*w; b+=uBone[k+1]*w; c+=uBone[k+2]*w; }
  vec4 q=vec4(aAt.xyz,1.); vec3 p=vec3(dot(a,q),dot(b,q),dot(c,q)); vN=vec3(dot(a.xyz,aOut.xyz),dot(b.xyz,aOut.xyz),dot(c.xyz,aOut.xyz));
  vRest=aAt.xyz; vForm=vec2(aAt.w,aOut.w); vLie=aLie; vDeep=p.z; vP=vec2(p.x,-p.y); gl_Position=project(vP,1.); gl_Position.z=-p.z*.03; }`;
/** How a pencil shades a round form, 0..1: r where it is at rest, form how thick it is there and how open it lies, g and w the two textures of the kit. */
export const PENCIL_GLSL = `
float pencil(sampler2D paper,vec3 r,vec3 n,vec2 form,vec4 g,vec4 w){ float px=1./uPpt, nz=clamp(n.z,0.,1.);
  vec2 q=vec2(r.y*.9-r.z*.75,r.x+.16*(r.y+r.z)); vec4 h=texture(paper,q*vec2(.085,.10)), h2=texture(paper,vec2(q.x*.8+q.y*.55,q.y*.8-q.x*.55)*.10+.37);
  // Light from above and ahead, where the morning will be. Between the fingers it does not reach.
  float lit=dot(n,normalize(vec3(.42,.80,.52))), tone=smoothstep(.72,-.62,lit)+.42*(1.-form.y)+(w.r-.5)*.22;
  // Cross-hatching runs around the form, a second layer over the first where it is darkest; a thumb has softened it.
  float a1=h.b*smoothstep(.24,.62,tone), a2=h.a*smoothstep(.44,.80,tone), a3=h2.a*smoothstep(.66,1.05,tone), lead_=.05*smoothstep(.1,.5,tone)+.20*smoothstep(.35,1.15,tone)*(.7+.6*w.g)+(.46*a1+.52*a2+.50*a3)*(.55+.55*g.g);
  // The contour: pressed where the form turns from the light, let go where it meets it.
  float e=form.x*(1.-sqrt(1.-nz*nz)), press=smoothstep(.95,-.35,lit)*.75+.25*smoothstep(.35,.7,w.b), wide=.022+.062*press*(.5+w.a);
  return max(lead_,(1.-smoothstep(wide-px*.6,wide+px*.9,e))*(.34+.66*press)*(.55+.6*g.g)*smoothstep(-.22,.02,n.z)); }
`;
const SKIN_FS = FRAME_GLSL + FRONT_GLSL + NIGHT_GLSL + PENCIL_GLSL + `
in vec3 vRest; in vec3 vN; in vec4 vLie; in vec2 vP; in vec2 vForm; in float vDeep; out vec4 o; uniform sampler2D uPaper,uWash; uniform float uShow;
void main(){ vec3 n=normalize(vN); float px=1./uPpt;
  vec4 g=texture(uPaper,vP*.125), w=texture(uWash,vRest.xz*.05+vRest.y*.03); float lead_=pencil(uPaper,vRest,n,vForm,g,w);
  // Folds of skin over the joints, and the nail, cut short.
  float back=smoothstep(.15,.6,vLie.z), s=vLie.w+.16*vLie.y*vLie.y;
  for(int i=-1;i<2;i++){ float k=float(i), d=abs(s-k*.25-(w.g-.5)*.12); lead_=max(lead_,(1.-smoothstep(.010,.022+px,d))*back*(.62-.16*abs(k))*smoothstep(.75+.1*k,.35,abs(vLie.y))*(.5+.7*g.g)); }
  vec2 m=vec2((vLie.x-1.92)/.82,vLie.y/.74); float nail=pow(pow(abs(m.x),2.6)+pow(abs(m.y),2.6),1./2.6), on=smoothstep(.1,.35,vLie.z);
  lead_=max(lead_*(1.-.5*on*smoothstep(1.02,.9,nail)),(1.-smoothstep(.004,.016+px,abs(nail-1.)*.6))*on*(.30+.45*smoothstep(.3,-.8,m.x)*w.a)*(.6+.6*g.g));
  lead_=min(1.,lead_+.10*smoothstep(-.5,-7.,vDeep)); float mm=colour(vP,1.); vec3 c=mix(vec3(.985,.975,.945),vec3(.235,.245,.315),clamp(lead_,0.,.92))*(1.+(g.r-.5)*.22);
  c=mix(c,inNight(c,vP,1.,mm),.14);
  o=vec4(c,1.)*uShow; }`;
/** Shadows, rubbed places and crumbs: points that say how light and how thick they are. */
export const FLAT_VS = FRAME_GLSL + `in vec3 aAt; out float vA; void main(){ vA=aAt.z; gl_Position=project(aAt.xy,1.); }`;
export const FLAT_FS = `in float vA; out vec4 o; void main(){ o=vec4(vec3(.035,.05,.13)*vA,vA); }`;

let made: { gl: GL; skin: Program; flat: Program; crumb: Program; mesh: Mesh } | null = null;
let cut: Cut | null = null;
function tools(gl: GL) {
  if (made?.gl !== gl) { cut ??= sculpt(); made = { gl, skin: new Program(gl, skinVs(BONES), SKIN_FS, ['aAt', 'aOut', 'aLie', 'aWho', 'aHow']), flat: new Program(gl, FLAT_VS, FLAT_FS, ['aAt']), crumb: new Program(gl, CRUMB_VS, CRUMB_FS, ['aPos', 'aC', 'aBit']), mesh: new Mesh(gl, [4, 4, 4, 4, 4], cut.verts, cut.idx) }; }
  return made;
}

// ---------------------------------------------------------------- the hand

/** A smooth line through four points, between the two in the middle. */
const spline = (a: number, b: number, c: number, d: number, u: number) => b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)));

/** Math.hypot makes garbage of its arguments, and this runs over a thousand times a picture. */
const len = (x: number, y: number) => Math.sqrt(x * x + y * y);

/** Length of one round of the fingers, and the share of it that each of them stands. */
const ROUND = 7.4, STAND = 0.66;
/** Heights over the ground that the shadow is worked out at, and the corners of the two triangles between four of them: 1 the next column, 2 the next row. */
const ROWS = [15, 5, 0.02, -0.4, -1.2, -3.6], QUAD = [0, 1, 2, 1, 3, 2];
const SCRAPS = 90, COLUMNS = 40, FLAT_FLOATS = 3, SCRAP_FLOATS = 6, LINE_FLOATS = 5, LINES = 3000;
/** A rolled crumb of eraser: half its length and width, and how much of the ink is in it. */
type Scrap = { x: number; y: number; vx: number; vy: number; turn: number; spin: number; len: number; wide: number; ink: number; life: number };
/** The colours creature/view.ts gives its own. */
const RUBBED = Float32Array.of(0.52, 0.57, 0.70), RUBBER = Float32Array.of(0.74, 0.79, 0.90);

/** Searching lines of graphite over what is drawn: y up, in the world. */
export class Pencil {
  private data: Float32Array; private mesh: Mesh; n = 0; time = 0; readonly lead = Float32Array.of(0.24, 0.25, 0.32);
  constructor(private gl: GL, lines = LINES) { this.data = new Float32Array(lines * LINE_FLOATS); this.mesh = new Mesh(gl, [2, 2, 1], this.data, undefined, true); }
  /** One searching line through the points, begun and ended in the air; now and then it is drawn again a little differently. */
  stroke(p: readonly (readonly [number, number])[], width: number, press: number, seed: number) {
    const v = this.data, N = 8 * (p.length - 1), q = Math.floor(this.time * 5 + seed * 0.37) % 7, last = p.length - 1;
    if ((this.n + N * 2 + 4) * LINE_FLOATS > v.length) return;
    let run = seed * 7.3, x0 = p[0]![0], y0 = p[0]![1], x = x0, y = y0;
    for (let i = 0; i <= N; i++) {
      // One point ahead of the one that is drawn: the line runs the way from the last to the next.
      const j = Math.min(N, i + 1), s = Math.min(last - 1, j >> 3), u = j / 8 - s, a = p[Math.max(0, s - 1)]!, b = p[s]!, c = p[s + 1]!, d = p[Math.min(last, s + 2)]!;
      const x1 = spline(a[0], b[0], c[0], d[0], u), y1 = spline(a[1], b[1], c[1], d[1], u), l = len(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / l, ny = (x1 - x0) / l;
      if (i) run += len(x - x0, y - y0);
      const off = 0.05 * Math.sin(run * 1.1 + seed * 5 + q) + 0.03 * Math.sin(run * 2.9 + seed * 11 + q * 2), force = press * Math.sin(Math.PI * (0.03 + (0.94 * i) / N)) ** 0.6, w = width * (0.7 + 0.3 * Math.sin(run * 0.9 + seed));
      if (!i && this.n) { v.copyWithin(this.n * LINE_FLOATS, (this.n - 1) * LINE_FLOATS, this.n * LINE_FLOATS); this.n++; }
      for (let k = i || !this.n ? 0 : -1; k < 2; k++) { const o = this.n++ * LINE_FLOATS, side = k > 0 ? 1 : -1, at = off + side * w; v[o] = x + nx * at; v[o + 1] = -(y + ny * at); v[o + 2] = side; v[o + 3] = run; v[o + 4] = force; }
      x0 = x; y0 = y; x = x1; y = y1;
    }
  }
  draw(f: Frame, kit: Kit, night?: Night) {
    setFrame(kit.wispLine.use(), f).set('uPaper', kit.paper).set('uWisp', AT).set('uPar', 1).set('uZ', 0).set('uAnchor', ANCHOR).set('uLead', this.lead).set('uFade', FADE);
    night?.set(kit.wispLine);
    this.mesh.setVerts(this.data, this.n * LINE_FLOATS); this.mesh.draw(this.gl.TRIANGLE_STRIP);
  }
  dispose() { this.mesh.dispose(); }
}
const AT = Float32Array.of(0, 0, 1, 1), ANCHOR = new Float32Array(2), FADE = Float32Array.of(1e5, 2e5);

export class Hand {
  private bones = new Float32Array(BONES * 12); private pose: Bone[] = [...REST]; private tips: V3[] = DIGITS.map(() => [0, 0, 0]);
  private lines: Pencil;
  private flats: Mesh; private flatData = new Float32Array(COLUMNS * 5 * 6 * FLAT_FLOATS); private m = 0; private rolls: Mesh; private rollData = new Float32Array(SCRAPS * 6 * SCRAP_FLOATS); /** For each column how dark it is at every height, and then its ground. */ private darks = new Float32Array((COLUMNS + 1) * 7);
  private scraps: Scrap[] = []; private r = rng(77);
  private line: Profile; private show = 0; private x = NaN; private speed = 0; private time = 0;
  /** Closed around something, open again, reaching for somebody, lying down: 0..1 each. And what it had when we last looked. */
  private held = 0; private reach = 0; /** How high it feels for whoever runs there. */ private up = 0; private rest = 0; private taken = 0; private let = true;

  constructor(private gl: GL, private kit: Kit, private page: PageDef, ready?: Cut) {
    cut ??= ready ?? null; tools(gl);
    this.lines = new Pencil(gl); this.flats = new Mesh(gl, [2, 1], this.flatData, undefined, true); this.rolls = new Mesh(gl, [2, 2, 2], this.rollData, undefined, true);
    this.line = page.ground.filter(([, y]) => y < VOID);
  }
  get tris() { return tools(this.gl).mesh.count / 3 + this.lines.n + this.m / 3 + this.scraps.length * 2; }
  /** Over a hole it feels its way as if the ground went on. */
  private floor = (x: number) => -profileAt(this.line, x);

  update(f: Frame, t: Things) {
    const { dt } = f, chase = this.page.chase, rest = chase?.rest ?? 3, lies = t.calm, to = lies ? (chase?.from ?? 2) - 0.5 : t.handX, here = lies || to > -60;
    if (!here) { this.show = 0; this.x = NaN; return; }
    if (Number.isNaN(this.x)) { this.x = to; this.taken = t.taken; this.rest = lies ? 1 : 0; }
    this.time += f.reducedMotion ? 0 : dt; this.show = damp(this.show, 1, 3, dt);
    const was = this.x; this.x = Math.abs(to - was) > 5 ? damp(was, to, 5, dt) : damp(was, to, 18, dt);
    this.speed = damp(this.speed, Math.abs(this.x - was) / Math.max(dt, 1e-3), 6, dt); this.rest = damp(this.rest, lies ? 1 : 0, 1.5, dt);
    if (t.taken > this.taken) this.let = false;
    this.taken = t.taken;
    const e = rest - t.content, open = t.content <= 0 || e > rest * 0.68;
    this.held = damp(this.held, open ? 0 : 1, open ? 4 : 9, dt);
    this.reach = damp(this.reach, lies || t.content > 0 ? 0 : smooth(0.3, 1, t.after), 2.2, dt); this.up = damp(this.up, -t.handY, 6, dt);
    this.stand();
    const [fx, fy] = this.tips[0]!;
    if (t.content > 0 && !this.let) { if (this.r() < dt * 22) this.scrap(fx, fy, 1); if (open) { this.let = true; for (let i = 0; i < 46; i++) this.scrap(fx, fy, 3); } }
    for (const s of this.scraps) { s.life -= dt; s.vy -= 11 * dt; s.vx *= 1 - 0.8 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.turn += s.spin * dt; const g = this.floor(s.x) + 0.05 - 0.4 * s.ink; if (s.y < g) { s.y = g; s.vy *= -0.2; s.vx *= 0.5; s.spin *= 0.4; } }
    this.scraps = this.scraps.filter((s) => s.life > 0);
  }
  /** They fall and are gone; one in nine stays on the ground a little. */
  private scrap(x: number, y: number, v: number) {
    const { r } = this, a = 6.28 * r();
    if (this.scraps.length < SCRAPS) this.scraps.push({ x: x + 2 * (r() - 0.5), y: y + r() - 0.5, vx: Math.cos(a) * v * r() + 0.6, vy: v * (0.2 - 1.3 * r()), turn: a, spin: (r() - 0.5) * 18, len: 0.1 + 0.17 * r() * r(), wide: 0.07 + 0.06 * r(), ink: 0.7 * r() * r(), life: r() < 0.11 ? 2.2 : 0.5 + 0.45 * r() });
  }

  // ---- the pose ----

  private stand() {
    const { x, time: t, held, rest, reach, pose, tips } = this, go = smooth(0.1, 1.6, this.speed) * (1 - rest), breath = Math.sin(t * 0.75), ground = lerp(this.floor(x - 4), this.floor(x - 11), 0.4);
    const wave = Math.sin((x / ROUND) * 6.283), up = held * (1 - rest);
    // The palm: it hangs below the wrist, turned a little, so that we see the back of it.
    const pitch = lerp(-0.20, -0.10, rest) - 0.05 * wave * go + 0.16 * up + 0.05 * reach, roll = lerp(0.52, 0.62, rest) + 0.05 * breath * (1 - go), yaw = 0.16 - 0.1 * reach;
    const [cp, sp, cr, sr, cy, sy] = [Math.cos(pitch), Math.sin(pitch), Math.cos(roll), Math.sin(roll), Math.cos(yaw), Math.sin(yaw)], turn = ([a, b, c]: V3): V3 => { const b1 = b * cr - c * sr, c1 = b * sr + c * cr, a2 = a * cp - b1 * sp, b2 = a * sp + b1 * cp; return [a2 * cy + c1 * sy, b2, c1 * cy - a2 * sy]; };
    const wrist: V3 = [x - lerp(17.6, 19.4, rest) + 0.25 * wave * go - 1.2 * up - 0.9 * reach, ground + lerp(9.9, 4.7, rest) + 0.35 * Math.sin((x / ROUND) * 12.57) * go + 0.16 * breath + 2.8 * up, 0];
    const palm = (pose[PALM] = bone(wrist, turn([1, 0, 0]), turn([0, 1, 0]))), lift = lerp(0.50, 0.12, rest);
    pose[ARM] = bone(wrist, unit([Math.cos(lift), -Math.sin(lift), -0.12]), turn([0, 1, 0.1]));
    // Where they meet when it closes: a pinch below the knuckles.
    const pinch = add(add(wrist, palm.x, 13.5), palm.y, -5.6);
    DIGITS.forEach((d, i) => {
      const from = add(add(add(wrist, palm.x, d.root[0]), palm.y, d.root[1]), palm.z, d.root[2]), phase = x / ROUND + d.turn, n = Math.floor(phase), u = phase - n, s = smooth(STAND, 1, u), thumb = i === THUMB;
      const foot = (k: number) => (k - d.turn + STAND / 2) * ROUND + d.home - (STAND / 2) * ROUND, step = lerp(foot(n), foot(n + 1), s), high = Math.sin(Math.PI * s) * (thumb ? 1.0 : 2.1);
      const idle = Math.max(0, Math.sin(t * 0.9 - i * 0.75)) ** 5 * (thumb ? 0.2 : 0.8) * (1 - go), lie = x + d.home * (thumb ? 1.05 : 1) - (thumb ? 0 : 0.2);
      const gx = lerp(step, lie, rest), stand: V3 = [gx, this.floor(gx) + 0.56 + high * (1 - rest) + idle, d.lane * lerp(1, 1.25, rest)];
      const rub = 0.28 * held, got = add(pinch, [thumb ? -0.55 : 0.35 - 0.35 * i, thumb ? -0.4 : 0.5 - 0.15 * i, [1.7, 0.4, -0.8, -1.8, 2.9][i]!]);
      got[0] += rub * Math.cos(t * 7 + i); got[1] += rub * Math.sin(t * 7 + i);
      let to = mix(stand, got, smooth(0.06 * i, 0.72 + 0.06 * i, held));
      // The forefinger goes first, the next one follows it a little.
      if (i < 2) to = mix(to, [x + 0.2 - i * 2.4, this.up + 0.35 * Math.sin(t * 1.3 + i) - i * 0.6, d.lane * 0.7], reach * (i ? 0.34 : 0.85));
      tips[i] = this.bend(i, from, to, thumb ? unit(add(add([0.1, 0.35, 0.9], palm.y, 0.4), palm.x, 0.3)) : unit(add(palm.y, [0, 0.5, 0])));
    });
    pose.forEach((b, i) => {
      const q = REST[i]!, m = this.bones, o = i * 12;
      for (let c = 0; c < 3; c++) { let move = b.o[c]!; for (let a = 0; a < 3; a++) { const v = b.x[c]! * q.x[a]! + b.y[c]! * q.y[a]! + b.z[c]! * q.z[a]!; m[o + c * 4 + a] = v; move -= v * q.o[a]!; } m[o + c * 4 + 3] = move; }
    });
  }
  /** Bend digit i from its root until its tip is at `to`, or as near as it can come. All its joints give together. */
  private bend(i: number, root: V3, to: V3, back: V3): V3 {
    const [a, b, c] = DIGITS[i]!.len, k = i === THUMB ? 1.5 : 1.3 + 0.35 * this.held, v = add(to, root, -1), far = Math.min(Math.hypot(...v), (a + b + c) * 0.995), u = unit(v), n = unit(add(back, u, -dot(back, u)));
    let lo = 0.04, hi = i === THUMB ? 1.1 : 2, x = 0, y = 0;
    for (let s = 0; s < 18; s++) { const q = (lo + hi) / 2; x = a + b * Math.cos(q) + c * Math.cos(k * q); y = -b * Math.sin(q) - c * Math.sin(k * q); if (Math.hypot(x, y) > far) lo = q; else hi = q; }
    let ang = -Math.atan2(y, x), at = root;
    [a, b, c].forEach((len, j) => { const dir = add([u[0] * Math.cos(ang), u[1] * Math.cos(ang), u[2] * Math.cos(ang)], n, Math.sin(ang)); this.pose[first(i) + j] = bone(at, dir, add([n[0] * Math.cos(ang), n[1] * Math.cos(ang), n[2] * Math.cos(ang)], u, -Math.sin(ang))); at = add(at, dir, len); ang -= j ? (k - 1) * lo : lo; });
    return at;
  }

  // ---- the pencil ----

  /** What the one who drew it needed first: the axis of every finger, a loop at the joints, an arc over the knuckles, long lines down the arm. */
  private sketch() {
    const { pose, tips, lines } = this, xy = (p: V3): [number, number] => [p[0], p[1]], roots: V3[] = [];
    lines.n = 0; lines.time = this.time;
    DIGITS.forEach((d, i) => {
      const b = [0, 1, 2].map((j) => pose[first(i) + j]!), e = tips[i]!, soft = i === THUMB || i === 0 ? 1 : 0.7;
      roots.push(add(b[0]!.o, b[0]!.y, 1.15));
      b.forEach((q, j) => { const len = d.len[j]!; lines.stroke([xy(add(q.o, q.x, -0.9 - 0.3 * j)), xy(add(add(q.o, q.x, len * 0.5), q.y, 0.10)), xy(add(q.o, q.x, len + 1.1 - 0.3 * j))], 0.022, 0.34 * soft, i * 5 + j); });
      // The outer contour, looked for once more beside itself.
      lines.stroke([add(b[0]!.o, b[0]!.y, d.r[0] + 0.28), add(add(b[0]!.o, b[0]!.x, d.len[0] * 0.55), b[0]!.y, d.r[1] + 0.12), add(b[1]!.o, b[1]!.y, d.r[1] + 0.28), add(add(b[1]!.o, b[1]!.x, d.len[1] * 0.6), b[1]!.y, d.r[2] + 0.14)].map(xy), 0.026, 0.46 * soft, 31 + i);
      for (const [j, k] of [[1, 1.34], [2, 1.3]] as const) { const q = b[j]!, r = d.r[j]! * k, a0 = 1.1 + i * 0.7 + j; lines.stroke(Array.from({ length: 8 }, (_, s): [number, number] => { const a = a0 + s * 0.84; return [q.o[0] + Math.cos(a) * r * 0.9, q.o[1] + Math.sin(a) * r]; }), 0.02, 0.4 * soft, 50 + i * 3 + j); }
      lines.stroke([xy(add(e, b[2]!.x, 0.2)), xy(add(e, b[2]!.x, 1.3)), xy(add(e, b[2]!.x, 2.6))], 0.016, 0.3 * soft, 70 + i);
    });
    const { o, x, y } = pose[PALM]!, arm = pose[ARM]!, [k0, k1, k2, k3] = roots as [V3, V3, V3, V3];
    lines.stroke([add(k0, x, -1.6), k0, k1, k2, k3, add(add(k3, x, -1.4), y, -1)].map(xy), 0.03, 0.5, 80); lines.stroke([add(k0, y, 0.5), add(k1, y, 0.42), add(k2, y, 0.5), add(k3, y, 0.3)].map(xy), 0.022, 0.34, 81);
    for (const [s, h, p, w] of [[82, 1.9, 0.5, 0.03], [83, 2.4, 0.3, 0.022], [84, -2.0, 0.36, 0.024]] as const) lines.stroke([add(add(o, arm.x, -15), arm.y, h * 1.5), add(add(o, arm.x, -6), arm.y, h * 1.1), add(o, arm.y, h * 0.82), add(add(o, x, 4), y, h * 0.86), add(add(o, x, 9), y, h * 0.9)].map(xy), w, p, s);
    for (let i = 0; i < 4; i++) { const r = roots[i]!; lines.stroke([add(add(o, x, 0.6), y, 1.4), mix(add(add(o, x, 0.6), y, 1.4), r, 0.5), r].map(xy), 0.016, 0.26, 90 + i); }
  }

  // ---- shadow and crumbs ----

  private point(x: number, y: number, a: number) { const v = this.flatData; let o = this.m++ * FLAT_FLOATS; v[o++] = x; v[o++] = -y; v[o] = a; }
  /** It darkens the page ahead of it before it is there; under every finger lies its own small shadow, sharper the nearer it is to the ground. */
  private gloom(f: Frame) {
    const { x, tips, show, rest } = this, near = (1 - 0.72 * rest) * show, x0 = Math.max(x - 12, f.camX - f.resX / f.ppt / 2 - 1), dx = (x + 15 - x0) / COLUMNS;
    this.m = 0;
    if (dx <= 0) return;
    const dark = this.darks;
    for (let i = 0; i <= COLUMNS; i++) {
      const px = x0 + i * dx, fall = smooth(x + 14, x - 1, px) * smooth(x - 7, x - 1, px), g = this.floor(px); let own = 0;
      for (const [tx, ty] of tips) { const h = Math.max(0, ty - g - 0.5), w = 1.0 + 0.5 * h; own += (0.5 / (1 + 0.5 * h)) * Math.exp(-(((px - tx - 0.5 - 0.6 * h) / w) ** 2)); }
      const all = near * smooth(x - 11, x - 7, px), o = i * 7;
      dark[o] = dark[o + 5] = 0; dark[o + 1] = all * 0.20 * fall; dark[o + 2] = all * 0.34 * fall; dark[o + 3] = all * Math.min(0.8, 0.46 * fall + own); dark[o + 4] = all * Math.min(0.8, 0.34 * fall + 0.3 * own); dark[o + 6] = g;
    }
    for (let i = 0; i < COLUMNS; i++) for (let k = 0; k < 5; k++) for (const c of QUAD) { const q = i + (c & 1), r = k + (c >> 1); this.point(x0 + q * dx, dark[q * 7 + 6]! + ROWS[r]!, dark[q * 7 + r]!); }
  }
  private crumbs(f: Frame) {
    const { rollData: v, scraps } = this, p = tools(this.gl).crumb; let o = 0;
    if (!scraps.length) return;
    for (const s of scraps) {
      const c = Math.cos(s.turn), q = Math.sin(s.turn), a = smooth(0, 0.3, s.life);
      for (const k of QUAD) { const ex = k & 1 ? 1 : -1, ey = k >> 1 ? 1 : -1, l = ex * s.len, w = ey * s.wide; v[o++] = s.x + l * c - w * q; v[o++] = -(s.y + l * q + w * c); v[o++] = ex; v[o++] = ey; v[o++] = a; v[o++] = s.ink; }
    }
    setFrame(p.use(), f).set('uPen', RUBBED).set('uWhite', RUBBER); this.rolls.setVerts(v, o); this.rolls.draw();
  }
  private flat(f: Frame) { const p = tools(this.gl).flat; setFrame(p.use(), f); this.flats.setVerts(this.flatData, this.m * FLAT_FLOATS); this.flats.draw(); }

  draw(f: Frame, night: Night) {
    const { gl, kit } = this, half = f.resX / f.ppt / 2;
    if (!this.show || this.x + 16 < f.camX - half) return;
    const { skin, mesh } = tools(gl);
    gl.disable(gl.DEPTH_TEST);
    this.gloom(f); this.flat(f);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND);
    setFrame(skin.use(), f).set('uPaper', kit.paper).set('uWash', kit.wash).set('uBone', this.bones).set('uShow', 1); night.set(skin);
    mesh.draw();
    gl.enable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    this.sketch();
    this.lines.draw(f, kit, night);
    this.crumbs(f);
  }
  dispose() { this.lines.dispose(); this.flats.dispose(); this.rolls.dispose(); }
}
