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

type Probe = { d: number; nx: number; ny: number };
/** Signed distance to a closed outline (positive inside) and the outward direction at the nearest edge. */
function probe(c: Line, x: number, y: number, out: Probe) {
  let best = 1e9, qx = 0, qy = 0, ex = 0, ey = 0, inside = false;
  for (let i = 0, j = c.length - 1; i < c.length; j = i++) {
    const a = c[j]!, b = c[i]!;
    const dx = b[0] - a[0], dy = b[1] - a[1];
    if (a[1] > y !== b[1] > y && x < a[0] + (dx * (y - a[1])) / dy) inside = !inside;
    const l = dx * dx + dy * dy || 1e-9;
    let t = ((x - a[0]) * dx + (y - a[1]) * dy) / l;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const px = a[0] + dx * t, py = a[1] + dy * t, e = (px - x) ** 2 + (py - y) ** 2;
    if (e < best) { best = e; qx = px; qy = py; ex = dx; ey = dy; }
  }
  const r = Math.sqrt(best), s = inside ? 1 : -1;
  out.d = r * s;
  if (r > 1e-4) { out.nx = ((qx - x) / r) * s; out.ny = ((qy - y) / r) * s; }
  else { const l = Math.hypot(ex, ey) || 1; out.nx = ey / l; out.ny = -ex / l; }
}

const area = (c: Line) => c.reduce((s, p, i) => { const q = c[(i + 1) % c.length]!; return s + p[0] * q[1] - q[0] * p[1]; }, 0);

export type Tess = { x: number[]; y: number[]; d: number[]; nx: number[]; ny: number[]; tri: number[] };

/**
 * Triangulate a closed outline together with rings at the given signed inset distances, so that linear
 * interpolation of `d` across the triangles is close to the true distance. Triangles further out than the
 * outermost ring are dropped; with `hollow`, so is everything deeper than the innermost ring. `fill` adds a grid
 * of that spacing between the rings, which resolves the ridge where two edges are equally near.
 */
export function tessellate(c: Line, rings: readonly number[], hollow = false, fill = 0): Tess {
  if (area(c) < 0) c.reverse();
  const t: Tess = { x: [], y: [], d: [], nx: [], ny: [], tri: [] };
  const pr: Probe = { d: 0, nx: 0, ny: 0 };
  const n = c.length;
  const step = Math.hypot(c[1]![0] - c[0]![0], c[1]![1] - c[0]![1]);
  for (const r of rings) {
    const stride = Math.max(1, Math.floor((Math.abs(r) * 0.6) / Math.max(step, 0.02)));
    for (let i = 0; i < n; i += stride) {
      const a = c[(i + n - 1) % n]!, p = c[i]!, b = c[(i + 1) % n]!;
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      // Outline runs clockwise on screen (y down), so outward is (dy, -dx).
      const nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l;
      const x = p[0] - nx * r, y = p[1] - ny * r;
      if (r !== 0) { probe(c, x, y, pr); if (Math.abs(pr.d - r) > 0.04 + Math.abs(r) * 0.12) continue; }
      else { pr.d = 0; pr.nx = nx; pr.ny = ny; }
      t.x.push(x); t.y.push(y); t.d.push(pr.d); t.nx.push(pr.nx); t.ny.push(pr.ny);
    }
  }
  if (fill > 0) {
    const xs = c.map((p) => p[0]), ys = c.map((p) => p[1]), deep = rings[rings.length - 1]!;
    for (let y = Math.min(...ys); y < Math.max(...ys); y += fill) for (let x = Math.min(...xs); x < Math.max(...xs); x += fill) {
      probe(c, x, y, pr);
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
    probe(c, (t.x[a]! + t.x[b]! + t.x[e]!) / 3, (t.y[a]! + t.y[b]! + t.y[e]!) / 3, pr);
    if (pr.d > lo) t.tri.push(a, b, e);
  }
  return t;
}
