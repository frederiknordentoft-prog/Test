import Delaunator from 'delaunator';

/** Control point. A third element of 1 marks a sharp corner: the scissors stopped and turned. */
export type Pt = [number, number, 1?];
export type Line = [number, number][];

function catmull(p: Line, step: number, out: Line) {
  for (let i = 1; i < p.length - 2; i++) {
    const [a, b, c, d] = [p[i - 1]!, p[i]!, p[i + 1]!, p[i + 2]!];
    const n = Math.max(1, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      const f = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3);
      out.push([f(0), f(1)]);
    }
  }
}

/** Smooth open curve through the points, broken at corners. */
export function curve(pts: readonly Pt[], step: number): Line {
  const out: Line = [];
  let run: Line = [];
  const flush = () => {
    if (run.length < 2) return;
    const [a, b, y, z] = [run[0]!, run[1]!, run[run.length - 2]!, run[run.length - 1]!];
    catmull([[2 * a[0] - b[0], 2 * a[1] - b[1]], ...run, [2 * z[0] - y[0], 2 * z[1] - y[1]]], run.length === 2 ? step * 3 : step, out);
  };
  pts.forEach((p, i) => {
    run.push([p[0], p[1]]);
    if (p[2] && i > 0) { flush(); run = [[p[0], p[1]]]; }
  });
  flush();
  const last = pts[pts.length - 1]!;
  out.push([last[0], last[1]]);
  return out;
}

/** Closed outline. Starts at the first corner if there is one, else wraps smoothly. */
export function outline(pts: readonly Pt[], step: number): Line {
  const c = pts.findIndex((p) => p[2]);
  if (c >= 0) { const o = curve([...pts.slice(c), ...pts.slice(0, c), pts[c]!], step); o.pop(); return o; }
  const n = pts.length, ring: Line = [], out: Line = [];
  for (let i = -1; i < n + 2; i++) { const p = pts[(i + n) % n]!; ring.push([p[0], p[1]]); }
  catmull(ring, step, out);
  return out;
}

/** Edges per box. */
const RUN = 12;
/** Signed distance to a closed outline (positive inside) and the outward direction at the nearest edge. Boxes around runs of edges keep it cheap. */
class Probe {
  d = 0; nx = 0; ny = 0;
  private p: Float64Array; private box: Float64Array; private last = 0;
  constructor(c: Line) {
    const n = c.length, p = (this.p = new Float64Array(n * 2 + 2)), runs = Math.ceil(n / RUN), b = (this.box = new Float64Array(runs * 4));
    // The edge that closes the outline comes first.
    for (let i = 0; i <= n; i++) { const q = c[(i + n - 1) % n]!; p[i * 2] = q[0]; p[i * 2 + 1] = q[1]; }
    for (let k = 0; k < runs; k++) {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (let i = k * RUN; i <= Math.min(n, (k + 1) * RUN); i++) { const x = p[i * 2]!, y = p[i * 2 + 1]!; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      b[k * 4] = x0; b[k * 4 + 1] = y0; b[k * 4 + 2] = x1; b[k * 4 + 3] = y1;
    }
  }
  at(x: number, y: number): this {
    const { p, box: b } = this, runs = b.length / 4, n = p.length / 2 - 1;
    let best = Infinity, qx = 0, qy = 0, ex = 0, ey = 0, inside = false;
    for (let m = 0; m < runs; m++) {
      // Neighbouring questions have neighbouring answers: begin where the last one ended.
      const k = m === 0 ? this.last : m <= this.last ? m - 1 : m, o = k * 4, x0 = b[o]!, y0 = b[o + 1]!, x1 = b[o + 2]!, y1 = b[o + 3]!;
      const gx = x < x0 ? x0 - x : x > x1 ? x - x1 : 0, gy = y < y0 ? y0 - y : y > y1 ? y - y1 : 0, close = gx * gx + gy * gy < best, crosses = y >= y0 && y <= y1 && x <= x1;
      if (!close && !crosses) continue;
      for (let i = k * RUN, end = Math.min(n, i + RUN); i < end; i++) {
        const ax = p[i * 2]!, ay = p[i * 2 + 1]!, bx = p[i * 2 + 2]!, by = p[i * 2 + 3]!, dx = bx - ax, dy = by - ay;
        if (ay > y !== by > y && x < ax + (dx * (y - ay)) / dy) inside = !inside;
        if (!close) continue;
        const l = dx * dx + dy * dy || 1e-9;
        let t = ((x - ax) * dx + (y - ay) * dy) / l;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const px = ax + dx * t, py = ay + dy * t, e = (px - x) ** 2 + (py - y) ** 2;
        if (e < best) { best = e; qx = px; qy = py; ex = dx; ey = dy; this.next = k; }
      }
    }
    this.last = this.next;
    const r = Math.sqrt(best), s = inside ? 1 : -1;
    this.d = r * s;
    if (r > 1e-4) { this.nx = ((qx - x) / r) * s; this.ny = ((qy - y) / r) * s; }
    else { const l = Math.hypot(ex, ey) || 1; this.nx = ey / l; this.ny = -ex / l; }
    return this;
  }
  private next = 0;
}

const area = (c: Line) => c.reduce((s, p, i) => { const q = c[(i + 1) % c.length]!; return s + p[0] * q[1] - q[0] * p[1]; }, 0);

export type Tess = { x: number[]; y: number[]; d: number[]; nx: number[]; ny: number[]; tri: number[] };

/**
 * Triangulate a closed outline together with rings at the given signed inset distances, so that linear
 * interpolation of `d` across the triangles is close to the true distance. Triangles further out than the
 * outermost ring are dropped; with `hollow`, so is everything deeper than the innermost ring. `fill` adds a grid
 * of that spacing between the rings, which resolves the ridge where two edges are equally near. Between two rings the
 * distance is a straight line, so `spare` is only laid where the ring after it does not fit: in tips and necks.
 */
export function tessellate(c: Line, rings: readonly number[], hollow = false, fill = 0, spare = 0): Tess {
  if (area(c) < 0) c.reverse();
  const t: Tess = { x: [], y: [], d: [], nx: [], ny: [], tri: [] };
  const pr = new Probe(c);
  const n = c.length;
  const step = Math.hypot(c[1]![0] - c[0]![0], c[1]![1] - c[0]![1]);
  const roomy = new Uint8Array(n), next = rings[rings.indexOf(spare) + 1];
  for (const r of spare && next ? [next, ...rings.filter((q) => q !== next)] : rings) {
    const stride = Math.max(1, Math.floor((Math.abs(r) * 0.6) / Math.max(step, 0.02)));
    for (let i = 0; i < n; i += stride) {
      if (r === spare && roomy[i]) continue;
      const a = c[(i + n - 1) % n]!, p = c[i]!, b = c[(i + 1) % n]!;
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      // Outline runs clockwise on screen (y down), so outward is (dy, -dx).
      const nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l;
      const x = p[0] - nx * r, y = p[1] - ny * r;
      if (r !== 0) { pr.at(x, y); if (Math.abs(pr.d - r) > 0.04 + Math.abs(r) * 0.12) continue; }
      else { pr.d = 0; pr.nx = nx; pr.ny = ny; }
      if (r === next) roomy.fill(1, i, i + stride);
      t.x.push(x); t.y.push(y); t.d.push(pr.d); t.nx.push(pr.nx); t.ny.push(pr.ny);
    }
  }
  if (fill > 0) {
    const xs = c.map((p) => p[0]), ys = c.map((p) => p[1]), deep = rings[rings.length - 1]!;
    for (let y = Math.min(...ys); y < Math.max(...ys); y += fill) for (let x = Math.min(...xs); x < Math.max(...xs); x += fill) {
      pr.at(x, y);
      if (pr.d < fill * 0.4 || pr.d > deep + fill || rings.some((r) => Math.abs(pr.d - r) < fill * 0.25)) continue;
      t.x.push(x); t.y.push(y); t.d.push(pr.d); t.nx.push(pr.nx); t.ny.push(pr.ny);
    }
  }
  const xy = new Float64Array(t.x.length * 2);
  // A hair of deterministic jitter keeps long straight runs out of degenerate cases.
  for (let i = 0; i < t.x.length; i++) { xy[i * 2] = t.x[i]! + ((i * 0.618) % 1) * 1e-5; xy[i * 2 + 1] = t.y[i]! + ((i * 0.377) % 1) * 1e-5; }
  const lo = Math.min(...rings), hi = Math.max(...rings);
  const { triangles: q } = new Delaunator(xy);
  for (let i = 0; i < q.length; i += 3) {
    const [a, b, e] = [q[i]!, q[i + 1]!, q[i + 2]!];
    if (hollow && t.d[a]! > hi * 0.9 && t.d[b]! > hi * 0.9 && t.d[e]! > hi * 0.9) continue;
    // Only a triangle that touches the rim can lie outside it.
    if (Math.max(t.d[a]!, t.d[b]!, t.d[e]!) < 0.05 && pr.at((t.x[a]! + t.x[b]! + t.x[e]!) / 3, (t.y[a]! + t.y[b]! + t.y[e]!) / 3).d <= lo) continue;
    t.tri.push(a, b, e);
  }
  return t;
}
