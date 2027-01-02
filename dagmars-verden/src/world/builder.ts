import type { RGB } from '../core/palette';
import { hex } from '../core/palette';
import { clamp } from '../core/math';
import { curve, outline, tessellate, type Line, type Pt } from './geom';

/** What a piece is made of. The numbers are read by the shader. */
export const Mat = {
  sheet: 0, brush: 1, shadow: 2, ink: 3, pool: 4, crack: 5, blade: 6, gleam: 7, glow: 8, pulse: 9, stream: 10, mist: 11, torn: 12, face: 13,
} as const;
/** Which way the pencil went. level: water. slope: along the line in `follow`. fall: down a face. cross: slanted, for foliage. */
export const Hatch = { none: 0, level: 1, slope: 2, fall: 3, cross: 4 } as const;
/** What a stream is: air drawn in, breathed out or snorted, a strip of paper, a leaf. The numbers are its line weight, read by the shader. */
export const Air = { in: 0.5, out: 0.6, snort: 0.7, strip: 1, leaf: 1.5 } as const;
type HatchId = (typeof Hatch)[keyof typeof Hatch];
type MatId = (typeof Mat)[keyof typeof Mat];
export type Paint = string | ((x: number, y: number) => RGB);
export type Shade = { dx: number; dy: number; soft: number; alpha: number };
/** How a plant hangs together: every part bends around the same root by an angle that grows with height. */
export type Bend = { x: number; y: number; height: number; flex: number; wilt: number };

export const mix3 = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const pack = (c: RGB) => (Math.round(clamp(c[0], 0, 1) * 255) << 16) | (Math.round(clamp(c[1], 0, 1) * 255) << 8) | Math.round(clamp(c[2], 0, 1) * 255);
const painter = (p: Paint) => { if (typeof p === 'function') return (x: number, y: number) => pack(p(x, y)); const k = pack(hex(p)); return () => k; };
/** Vertical wash between two colours. */
export const wash = (a: string, b: string, y0: number, y1: number): Paint => {
  const [p, q] = [hex(a), hex(b)];
  return (_x, y) => mix3(p, q, clamp((y - y0) / (y1 - y0), 0, 1));
};

/** position + normal, root + bend, then: distance to the edge, colour, material/line/seed, place in the pile and, in its last half, a parallax of its own. */
export const LAYOUT = [4, 4, 4] as const;
/** Share of half a step in the pile that says how deep a point lies. */
export const DEPTH_CODE = 0.49;
export const ATTRIBS = ['aPos', 'aRoot', 'aSkin'] as const;
const STRIDE = 12;
const CHUNK = 8;
/** Deeper inside a sheet than this there is no edge to blend, and the cheap opaque pass takes over. */
const SOLID = 0.24, SOLID_TORN = 0.62;

/** Line weight of the walking line: drawn in ink where all else is pencil. */
export const INK = 1.3;
export const NEAR: Shade = { dx: 0.09, dy: 0.15, soft: 0.2, alpha: 0.34 };
export type Skin = {
  paint: Paint; mat?: MatId; shade?: Shade | null; bend?: Bend;
  /** Sideways drift in tern, for water and clouds. */
  drift?: number; seed?: number;
  /** Weight of the white cut edge and the pencil contour: 0.5 dunes, 0.2 far away. INK is the one firm line that is walked on. */
  line?: number;
  hatch?: HatchId; follow?: (x: number) => number;
  /** Throws a long shadow on the sand, from this ground height. */
  cast?: number;
};
/** A stretch of the index buffer and the box it covers. p0 to p1: how deep that lies, where it has depths of its own. */
type Box = { x0: number; x1: number; y0: number; y1: number; p0: number; p1: number };
export type Range = Box & { first: number; count: number };
type Bucket = Box & { idx: number[]; at: number };
const grow = (b: Box, x: number, y: number) => { b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y); };
export type Baked = { verts: Float32Array; idx: Uint16Array | Uint32Array; solid: Range[]; cast: Range[]; blend: Range[]; orders: number };

/** Collects one parallax layer into a single buffer in painter's order, shadows included. */
export class LayerBuilder {
  private verts = new Float32Array(STRIDE * 2048); private size = 0;
  private solid = new Map<number, Bucket>();
  private casts = new Map<number, Bucket>();
  private runs: Bucket[] = [];
  private order = 1;
  /** Parallax of what is laid from now on, where one sheet runs from near to far; null: that of the layer. Only for layers that are not at 1. */
  par: number | ((x: number, y: number) => number) | null = null;
  /** sortable: false keeps everything in one blended pile, for layers that are seen through. */
  constructor(private line = 1, private sortable = true) {}

  private vert(x: number, y: number, nx: number, ny: number, d: number, col: number, mat: MatId, seed: number, s: Skin, order = this.order): void {
    let rx = 0, ry = 0, flex = 0, wilt = 0;
    if (s.bend) {
      const b = s.bend, h = clamp((b.y - y) / b.height, 0, 1.3) ** 1.5;
      rx = b.x; ry = b.y; flex = h * b.flex; wilt = h * b.wilt;
    } else {
      if (s.follow) rx = s.follow(x);
      if (s.drift) flex = -s.drift;
      else if (s.cast !== undefined) ry = s.cast;
    }
    const line = Math.round(clamp(s.line ?? this.line, 0, 1.5) * 10);
    let i = this.size;
    if (i + STRIDE > this.verts.length) { const more = new Float32Array(this.verts.length * 2); more.set(this.verts); this.verts = more; }
    const v = this.verts;
    v[i++] = x; v[i++] = y; v[i++] = nx; v[i++] = ny; v[i++] = rx; v[i++] = ry; v[i++] = flex; v[i++] = wilt; v[i++] = d; v[i++] = col; v[i++] = mat + 16 * line + 256 * (s.hatch ?? 0) + seed * 0.98; v[i++] = order + (this.par === null ? 0 : DEPTH_CODE * clamp(typeof this.par === 'number' ? this.par : this.par(x, y), 0.01, 1));
    this.size = i;
  }
  private seed(s: Skin) { this.order++; return s.seed ?? ((this.order * 0.61803) % 1); }

  private put(b: Bucket, i: number, j: number, k: number) {
    const v = this.verts;
    b.idx.push(i, j, k);
    for (const n of [i, j, k]) grow(b, v[n * STRIDE]!, v[n * STRIDE + 1]!);
    // What runs into the depth is never where the layer thinks it is.
    if (this.par !== null) { b.y0 = -1e9; b.y1 = 1e9; for (const n of [i, j, k]) { const p = this.own(n); b.p0 = Math.min(b.p0, p); b.p1 = Math.max(b.p1, p); } }
  }
  private own(n: number) { const w = this.verts[n * STRIDE + 11]!; return (w - Math.floor(w * 2) / 2) / DEPTH_CODE; }
  private cell = (i: number, j: number, k: number) => this.par !== null ? -1 - Math.floor(8 * this.own(i)) : Math.floor((this.verts[i * STRIDE]! + this.verts[j * STRIDE]! + this.verts[k * STRIDE]!) / (3 * CHUNK));
  private bucket(m: Map<number, Bucket>, at: number) {
    let b = m.get(at);
    if (!b) m.set(at, (b = { idx: [], x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9, p0: 1, p1: 0, at }));
    return b;
  }
  /** Triangles of one part of one shape: they never overlap each other, so they may be regrouped by place. */
  private part(tri: readonly number[], base: number, solidFrom = Infinity) {
    const local = new Map<number, Bucket>(), D = (n: number) => this.verts[n * STRIDE + 8]!;
    for (let t = 0; t < tri.length; t += 3) {
      const i = base + tri[t]!, j = base + tri[t + 1]!, k = base + tri[t + 2]!, at = this.cell(i, j, k);
      this.put(this.bucket(D(i) >= solidFrom && D(j) >= solidFrom && D(k) >= solidFrom ? this.solid : local, at), i, j, k);
    }
    for (const at of [...local.keys()].sort((a, b) => a - b)) {
      const b = local.get(at)!, last = this.runs[this.runs.length - 1];
      if (last?.at === at) { for (const i of b.idx) last.idx.push(i); grow(last, b.x0, b.y0); grow(last, b.x1, b.y1); last.p0 = Math.min(last.p0, b.p0); last.p1 = Math.max(last.p1, b.p1); }
      else this.runs.push(b);
    }
  }
  private throwShadow(tri: readonly number[], base: number) {
    for (let t = 0; t < tri.length; t += 3) { const i = base + tri[t]!, j = base + tri[t + 1]!, k = base + tri[t + 2]!; this.put(this.bucket(this.casts, this.cell(i, j, k)), i, j, k); }
  }

  /** A cut sheet. `depth` is how far in the distance field is resolved; `fill` adds inner points so the paint can turn. */
  sheet(pts: readonly Pt[] | Line, s: Skin & { step?: number; depth?: number; fill?: number; raw?: boolean }) {
    const seed = this.seed(s), torn = s.mat === Mat.torn;
    const c = s.raw ? (pts as Line).slice() : outline(pts as Pt[], s.step ?? 0.14);
    const sh = s.shade === undefined ? NEAR : s.shade;
    if (sh) {
      const off = Math.hypot(sh.dx, sh.dy);
      // What is blurred needs only every second point of the outline, or fewer still where they lie closer than the blur is wide.
      const n = c.length, every = sh.soft < 0.2 || n < 24 ? 1 : clamp(Math.round((0.8 * sh.soft * n) / c.reduce((a, p, i) => { const q = c[(i + 1) % n]!; return a + Math.hypot(q[0] - p[0], q[1] - p[1]); }, 0)), 2, Math.min(5, Math.floor(n / 8)));
      const t = tessellate(every === 1 ? c : c.filter((_, i) => i % every === 0), [-sh.soft, 0, sh.soft, sh.soft + off], true), base = this.size / STRIDE;
      t.x.forEach((x, i) => this.vert(x + sh.dx, t.y[i]! + sh.dy, 0, 0, clamp(t.d[i]! / sh.soft, -1, 1), Math.round(sh.alpha * 255), Mat.shadow, seed, s, this.order - 0.5));
      this.part(t.tri, base);
    }
    const col = painter(s.paint), deep = s.depth ?? 1.6;
    const t = tessellate(c, [torn ? -0.25 : -0.05, 0, 0.1, 0.24, 0.55, 0.64, 1.1, 1.6, 2.6].filter((r) => r <= deep && (r !== 0.64 || torn)), false, s.fill, torn ? 0 : 0.1);
    const base = this.size / STRIDE, mat = s.mat ?? Mat.sheet;
    t.x.forEach((x, i) => this.vert(x, t.y[i]!, t.nx[i]!, t.ny[i]!, t.d[i]!, col(x, t.y[i]!), mat, seed, s));
    this.part(t.tri, base, !this.sortable ? Infinity : mat === Mat.sheet ? SOLID - 0.02 : torn ? SOLID_TORN : Infinity);
    if (s.cast !== undefined) this.throwShadow(t.tri, base);
  }

  /** A surface seen in perspective, row behind row. Rows come from far to near, two and two: the end of one step and the beginning of the next. u, v: where the paper's grain is taken from. */
  face(rows: readonly (readonly { x: number; y: number; par: number; u: number; v: number; c: RGB }[])[]) {
    const seed = this.seed({ paint: '' }), was = this.par;
    for (let i = 0; i + 1 < rows.length; i += 2) {
      const base = this.size / STRIDE, n = rows[i]!.length, tri: number[] = [];
      this.order++;
      for (const row of [rows[i]!, rows[i + 1]!]) for (const q of row) { this.par = q.par; this.vert(q.x, q.y, 0, 0, 3, pack(q.c), Mat.face, seed, { paint: '', line: 0, hatch: Hatch.level }); this.root(q.u, q.v); }
      for (let k = 0; k + 1 < n; k++) tri.push(k, k + 1, n + k, k + 1, n + k + 1, n + k);
      this.part(tri, base, 0);
    }
    this.par = was;
  }
  private root(u: number, v: number) { this.verts[this.size - STRIDE + 4] = u; this.verts[this.size - STRIDE + 5] = v; }

  /** Coloured light that only exists once the page is restored. spring: it comes from the well and goes out with it. */
  glow(x: number, y: number, rx: number, ry: number, color: string, mat: MatId = Mat.glow, spring = false) {
    const base = this.size / STRIDE, n = 32, s: Skin = { paint: color, line: spring ? 1 : 0 }, seed = this.seed(s), col = pack(hex(color)), tri: number[] = [];
    this.vert(x, y, 0, 0, 1, col, mat, seed, s);
    for (let i = 0; i < n; i++) {
      const t = (i / n) * Math.PI * 2;
      this.vert(x + Math.cos(t) * rx, y + Math.sin(t) * ry, 0, 0, -1, col, mat, seed, s);
      tri.push(0, 1 + i, 1 + ((i + 1) % n));
    }
    this.part(tri, base);
  }

  /** A long thin piece (blade, stem) or a brush line: spine plus half-width along it. */
  strip(pts: readonly Pt[] | Line, width: (t: number) => number, s: Skin & { step?: number; raw?: boolean }) {
    const p = s.raw ? (pts as Line) : curve(pts as Pt[], s.step ?? 0.18), seed = this.seed(s);
    if (s.shade) {
      const { dx, dy, soft, alpha } = s.shade;
      this.ribbon(p, (w) => [-(w + soft), 0, w + soft], (w, o) => (o ? -1 : clamp((w / soft) * 1.6 - 0.3, -0.6, 1)), width, dx, dy, () => Math.round(alpha * 255), Mat.shadow, seed, { ...s, cast: undefined }, this.order - 0.5);
    }
    this.ribbon(p, (w) => [-w - 0.03, 0, w + 0.03], (w, o) => w - Math.abs(o), width, 0, 0, painter(s.paint), s.mat ?? Mat.blade, seed, s, this.order);
  }
  /** A beam of light: soft across, fading by its paint. As a shadow the paint's blue says how dark. */
  beam(pts: readonly Pt[], width: (t: number) => number, paint: Paint, mat: MatId = Mat.glow) {
    const s: Skin = { paint, line: 0 };
    this.ribbon(curve(pts, 0.8), (w) => [-w, -w * 0.5, 0, w * 0.5, w], (w, o) => 1 - 2 * Math.abs(o / w), width, 0, 0, painter(paint), mat, this.seed(s), s, this.order);
  }
  /** Carried by the air along a path: a long paper streamer, a single leaf, or nothing but the air itself. w: half the width; that of air may change on the way. */
  stream(pts: readonly Pt[], w: number | ((t: number) => number), speed: number, phase: number, paint: Paint, kind: (typeof Air)[keyof typeof Air] = Air.strip) {
    const p = curve(pts, 0.35), len = p.length * 0.35, from = this.size / STRIDE, s: Skin = { paint, line: kind }, wide = typeof w === 'number' ? () => w : w, bare = kind < Air.strip;
    // Of paper one must know how far the edge is, of air how far across one is.
    this.ribbon(p, bare ? (q) => [-q, 0, q] : (q) => [-q - 0.05, 0, q + 0.05], bare ? (q, o) => o / q : (q, o) => q - Math.abs(o), wide, 0, 0, painter(paint), Mat.stream, this.seed(s), s, this.order);
    for (let i = from, k = 0; i < this.size / STRIDE; i++, k++) {
      const v = i * STRIDE + 4, t = Math.floor(k / 3) / (p.length - 1);
      this.verts[v] = t; this.verts[v + 1] = phase; this.verts[v + 2] = speed / len; this.verts[v + 3] = wide(t);
    }
  }

  private ribbon(p: Line, across: (w: number) => number[], dist: (w: number, o: number) => number, width: (t: number) => number, dx: number, dy: number, col: (x: number, y: number) => number, mat: MatId, seed: number, s: Skin, order: number) {
    const base = this.size / STRIDE, tri: number[] = [];
    let n = 0;
    p.forEach((q, i) => {
      const a = p[Math.max(0, i - 1)]!, b = p[Math.min(p.length - 1, i + 1)]!;
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l;
      const w = width(i / (p.length - 1)), row = across(w), m = row.length;
      for (const o of row) { const x = q[0] + nx * o + dx, y = q[1] + ny * o + dy, k = Math.sign(o); this.vert(x, y, nx * k, ny * k, dist(w, o), col(x, y), mat, seed, s, order); }
      if (i) for (let j = 0; j + 1 < m; j++) tri.push(n - m + j, n - m + j + 1, n + j, n - m + j + 1, n + j + 1, n + j);
      n += m;
    });
    this.part(tri, base);
    if (s.cast !== undefined && mat !== Mat.shadow) this.throwShadow(tri, base);
  }

  bake(): Baked {
    const byPlace = (m: Map<number, Bucket>) => [...m.values()].sort((a, b) => a.at - b.at), parts = [byPlace(this.solid), byPlace(this.casts), this.runs];
    const total = parts.reduce((s, p) => s + p.reduce((n, b) => n + b.idx.length, 0), 0), idx = this.size / STRIDE < 65536 ? new Uint16Array(total) : new Uint32Array(total);
    let at = 0;
    const [solid, cast, blend] = parts.map((p) => p.map((b): Range => { const first = at; idx.set(b.idx, at); at += b.idx.length; return { first, count: b.idx.length, x0: b.x0, x1: b.x1, y0: b.y0, y1: b.y1, p0: b.p0, p1: b.p1 }; })) as [Range[], Range[], Range[]];
    return { verts: this.verts.slice(0, this.size), idx, solid, cast, blend, orders: this.order + 1 };
  }
}
