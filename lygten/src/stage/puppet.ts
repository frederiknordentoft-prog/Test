// A figure of cut paper: pieces on joints. Each piece is drawn in its own coordinates with the joint at 0,0.
import { Mesh, type GL } from '../core/gl';
import { LAYOUT, LayerBuilder, Mat, type Baked, type Shade, type Skin } from '../paper/builder';
import { outline, type Line, type Pt } from '../paper/geom';
import { INK } from '../core/palette';

export type PartDef = {
  name: string;
  /** The piece it hangs on; the figure itself (feet on the ground at 0,0) when missing. */
  on?: string;
  /** Where the joint sits on that piece. */
  at: [number, number];
  /** Draw it. Pieces are laid on top of each other in the order of the list. */
  draw?: (l: LayerBuilder) => void;
  /** Lies above the dark by this much, 0..1: eyes that shine. */
  free?: number;
};
/** How a joint is turned right now. r in radians (positive: clockwise on screen), a: how solid. */
export type Joint = { r: number; x: number; y: number; sx: number; sy: number; a: number };
export type PuppetDef = {
  parts: PartDef[];
  /** Always in colour, or only where the colour has come. */
  colour?: boolean;
  /** Share of the dark it is spared, so that it stands out. */
  free?: number;
  /** Half width of the soft shadow under it, 0 for none. */
  shadow?: number;
  /** Everything that moves by itself: breathing, blinking. Called every frame before the station's own play. */
  idle?: (p: Puppet, now: number) => void;
};
export type BakedPuppet = { parts: (Baked | null)[] };

/** Ink with pressure in it: a line along a closed shape or an open one, as by a brush pen. w: half its width. */
export function ink(l: LayerBuilder, pts: readonly Pt[], w = 0.035, o: { open?: boolean; paint?: string; seed?: number; step?: number; taper?: boolean } = {}) {
  const c: Line = o.open ? (pts as Pt[]).map((p) => [p[0], p[1]]) : outline(pts, o.step ?? 0.08);
  const s = o.seed ?? pts.length * 1.7 + pts[0]![0] * 3.1, open = !!o.open;
  if (!open) c.push([c[0]![0], c[0]![1]]);
  const len = (t: number) => t * (open ? 5 : 9);
  l.strip(open ? pts : c, (t) => w * (0.78 + 0.30 * Math.sin(len(t) + s) + 0.14 * Math.sin(len(t) * 2.7 + s * 2)) * (open && o.taper !== false ? Math.min(1, 0.35 + 6 * Math.min(t, 1 - t)) : 1), { paint: o.paint ?? INK, mat: Mat.ink, shade: null, raw: !open, step: o.step ?? 0.08 });
}
export const LIFT: Shade = { dx: 0.035, dy: 0.06, soft: 0.11, alpha: 0.34 };
/** A piece of paper with its inked edge: what every figure is made of. */
export function cut(l: LayerBuilder, pts: readonly Pt[], s: Omit<Skin, 'mat'> & { step?: number; fill?: number; depth?: number }, w = 0.035) {
  l.sheet(pts, { step: 0.07, depth: 0.55, fill: 0.28, shade: LIFT, line: 0.4, ...s });
  if (w > 0) ink(l, pts, w, { step: s.step ?? 0.07 });
}

/**
 * A long thing that bends: a root, a tentacle, a finger, a tail. It runs to the right from its joint. The pieces are called `name`1 .. `name`n;
 * the dark edge is its own row of pieces under them (`name`1_ ..), turned along by `curl`.
 */
export function chain(name: string, o: { n: number; len: number; /** Half its width, t 0 at the root .. 1 at the tip. */ w: (t: number) => number; paint: Skin['paint']; edge?: string; line?: number; on?: string; at?: [number, number]; free?: number; /** Anything drawn on a piece: x 0..len of the piece, t0..t1 along the whole. */ more?: (l: LayerBuilder, i: number, len: number, t0: number, t1: number) => void }): PartDef[] {
  const d = o.len / o.n, out: PartDef[] = [], line = o.line ?? 0.045;
  const piece = (i: number, grow: number, paint: Skin['paint'], mat: Skin['mat']) => (l: LayerBuilder) => {
    const t0 = i / o.n, t1 = (i + 1) / o.n, a = o.w(t0) + grow, b = o.w(t1) + grow, p: Pt[] = [], last = i === o.n - 1, k = last ? 1.3 : 1;
    // Round at both ends, so that it holds together however it is bent.
    for (let q = 0; q <= 6; q++) { const u = Math.PI / 2 + (Math.PI * q) / 6; p.push([Math.cos(u) * a, -Math.sin(u) * a]); }
    p.reverse(); const e: Pt[] = []; for (let q = 0; q <= 6; q++) { const u = -Math.PI / 2 + (Math.PI * q) / 6; e.push([d + Math.cos(u) * b * k, Math.sin(u) * b]); }
    l.sheet([...p.reverse().map(([x, y]): Pt => [x, -y]), ...e], { paint, mat, shade: null, step: Math.max(0.03, a * 0.35), depth: 0.24, fill: Math.max(0.08, a * 0.6), line: 0 });
  };
  for (const under of [true, false]) for (let i = 0; i < o.n; i++) {
    const s = under ? '_' : '', t0 = i / o.n, t1 = (i + 1) / o.n;
    out.push({ name: `${name}${i + 1}${s}`, on: i ? `${name}${i}${s}` : o.on, at: i ? [d, 0] : (o.at ?? [0, 0]), free: o.free, draw: (l) => {
      if (under) { piece(i, line, o.edge ?? INK, Mat.ink)(l); return; }
      piece(i, 0, typeof o.paint === 'function' ? ((x, y) => (o.paint as (x: number, y: number) => [number, number, number])(Math.max(0, Math.min(1, (t0 * o.len + x) / o.len)), y / Math.max(0.02, o.w(Math.max(0, Math.min(1, t0 + (t1 - t0) * (x / d))))))) : o.paint, Mat.sheet)(l); o.more?.(l, i, d, t0, t1);
    } });
  }
  return out;
}
/** Bend a chain of n pieces: f gives the turn at each joint, t 0..1 along it. Positive turns clockwise (down, for what runs to the right). */
export function curl(p: Puppet, name: string, n: number, f: (t: number, i: number) => number) { for (let i = 1; i <= n; i++) { const r = f((i - 1) / Math.max(1, n - 1), i); p.joint(`${name}${i}`).r = r; p.joint(`${name}${i}_`).r = r; } }

const layerFor = () => new LayerBuilder(0.4, false);
export function bakePuppet(d: PuppetDef): BakedPuppet {
  return { parts: d.parts.map((p) => { if (!p.draw) return null; const l = layerFor(); p.draw(l); return l.bake(); }) };
}
export const puppetBuffers = (b: BakedPuppet) => b.parts.flatMap((p) => (p ? [p.verts.buffer, p.idx.buffer] : []));

/** Depth of the figure among the layers. 'bag': behind the ground, so that it can rise from below it. 'plan': on the path. 'foran': over everything that stands there. */
export type Plane = 'bag' | 'plan' | 'foran';

export class Puppet {
  x = 0; y = 0; flip: 1 | -1 = 1; size = 1; r = 0; alpha = 1; shown = true;
  /** Parallax; only for what is far off. x is then where it would be seen at the camera of `home`. */
  par = 1; home = 0;
  plane: Plane = 'plan'; order = 0;
  /** Squash around the feet. */
  sx = 1; sy = 1;
  /** In colour whatever the page says. */
  colour: boolean;
  free: number; shadow: number;
  readonly j: Record<string, Joint> = {};
  private joints: Joint[]; private parents: number[]; private mesh: (Mesh | null)[];
  private m: Float32Array; private index: Record<string, number> = {};
  /** Anything a figure wants to remember between frames (only for looks). */
  mem: Record<string, number> = {};
  private base = { plane: 'plan' as Plane, order: 0 };
  constructor(readonly gl: GL, readonly name: string, readonly def: PuppetDef, baked: BakedPuppet) {
    this.mesh = baked.parts.map((b) => (b ? new Mesh(gl, LAYOUT, b.verts, b.idx) : null));
    this.joints = def.parts.map((p, i) => { this.index[p.name] = i; return (this.j[p.name] = { r: 0, x: 0, y: 0, sx: 1, sy: 1, a: 1 }); });
    this.parents = def.parts.map((p) => { if (!p.on) return -1; const k = this.index[p.on]; if (k === undefined) throw new Error(`${name}: ${p.name} sidder på ${p.on}, som ikke findes`); return k; });
    this.m = new Float32Array(def.parts.length * 6);
    this.colour = def.colour ?? false; this.free = def.free ?? 0.3; this.shadow = def.shadow ?? 0;
  }
  setPlane(plane: Plane, order = 0) { this.base = { plane, order }; this.plane = plane; this.order = order; }
  /** Back to how it was made: everything a station says, it says anew every frame. */
  reset() {
    for (const j of this.joints) { j.r = j.x = j.y = 0; j.sx = j.sy = j.a = 1; }
    this.r = 0; this.alpha = this.sx = this.sy = this.size = this.flip = 1; this.shown = true; this.y = 0; this.par = 1; this.plane = this.base.plane; this.order = this.base.order;
    this.colour = this.def.colour ?? false; this.free = this.def.free ?? 0.3; this.shadow = this.def.shadow ?? 0;
  }
  /** Joint by name; unknown names are an error, so that a typo is found at once. */
  joint(n: string): Joint { const j = this.j[n]; if (!j) throw new Error(`${this.name} har ikke delen ${n}`); return j; }
  /** World matrices, parents before or after their children alike. */
  solve() {
    const { m, def: { parts }, joints, parents } = this, done = new Uint8Array(parts.length);
    const c = Math.cos(this.r), s = Math.sin(this.r), rx = this.flip * this.size * this.sx, ry = this.size * this.sy;
    const root = [c * rx, s * rx, -s * ry, c * ry, this.x, this.y];
    const go = (i: number) => {
      if (done[i]) return; done[i] = 1;
      const k = parents[i]!, j = joints[i]!, at = parts[i]!.at;
      if (k >= 0) go(k);
      const a = k < 0 ? root : m.subarray(k * 6, k * 6 + 6), x = at[0] + j.x, y = at[1] + j.y, q = Math.cos(j.r), z = Math.sin(j.r);
      const l0 = q * j.sx, l1 = z * j.sx, l2 = -z * j.sy, l3 = q * j.sy;
      m.set([a[0]! * l0 + a[2]! * l1, a[1]! * l0 + a[3]! * l1, a[0]! * l2 + a[2]! * l3, a[1]! * l2 + a[3]! * l3, a[0]! * x + a[2]! * y + a[4]!, a[1]! * x + a[3]! * y + a[5]!], i * 6);
    };
    for (let i = 0; i < parts.length; i++) go(i);
  }
  /** Where a point of a piece is in the world. After solve(). */
  point(part: string, x = 0, y = 0): { x: number; y: number } {
    const i = this.index[part]; if (i === undefined) throw new Error(`${this.name} har ikke delen ${part}`);
    const m = this.m, k = i * 6; return { x: m[k]! * x + m[k + 2]! * y + m[k + 4]!, y: m[k + 1]! * x + m[k + 3]! * y + m[k + 5]! };
  }
  each(f: (mesh: Mesh, m: Float32Array, alpha: number, free: number) => void) {
    const { def: { parts }, joints, parents } = this;
    for (let i = 0; i < parts.length; i++) {
      const g = this.mesh[i]; let a = this.alpha; for (let k = i; k >= 0; k = parents[k]!) a *= joints[k]!.a;
      if (g && a > 0.004) f(g, this.m.subarray(i * 6, i * 6 + 6), a, parts[i]!.free ?? this.free);
    }
  }
  get tris() { return this.mesh.reduce((s, m) => s + (m?.count ?? 0) / 3, 0); }
  dispose() { for (const m of this.mesh) m?.dispose(); }
}
