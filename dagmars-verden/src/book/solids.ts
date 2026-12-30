// Shapes the book is made of. Vertices: position, normal, and a free pair for the material.
import { Mesh, type GL } from '../core/gl';

const LAYOUT = [3, 3, 2];
type Ring = { inset: number; z: number; out: number; up: number };

/** A board or stack with rounded corners and a soft edge: rings of the same outline, closed at top and bottom. */
export function slab(gl: GL, box: { x0: number; y0: number; x1: number; y1: number }, height: number, radius: readonly [number, number], bevel: number): Mesh {
  const q = Math.SQRT1_2, b = bevel;
  const rings: Ring[] = [
    { inset: b, z: 0, out: 0, up: -1 }, { inset: b * 0.29, z: b * 0.29, out: q, up: -q }, { inset: 0, z: b, out: 1, up: 0 },
    { inset: 0, z: height - b, out: 1, up: 0 }, { inset: b * 0.29, z: height - b * 0.29, out: q, up: q }, { inset: b, z: height, out: 0, up: 1 },
  ];
  const edge = outline(box, radius), n = edge.length, v: number[] = [], idx: number[] = [];
  const mx = (box.x0 + box.x1) / 2, my = (box.y0 + box.y1) / 2;
  for (const r of rings) for (const p of edge) v.push(p.x - p.nx * r.inset, p.y - p.ny * r.inset, r.z, p.nx * r.out, p.ny * r.out, r.up, p.at, r.z);
  rings.slice(1).forEach((_, k) => edge.forEach((_p, i) => {
    const a = k * n + i, c = k * n + (i + 1) % n;
    idx.push(a, a + n, c, c, a + n, c + n);
  }));
  const cap = (ring: number, z: number, up: number) => {
    const m = v.length / 8;
    v.push(mx, my, z, 0, 0, up, 0, z);
    for (let i = 0; i < n; i++) { const a = ring * n + i, c = ring * n + (i + 1) % n; idx.push(...(up > 0 ? [m, c, a] : [m, a, c])); }
  };
  cap(0, 0, -1); cap(rings.length - 1, height, 1);
  return new Mesh(gl, LAYOUT, new Float32Array(v), new Uint16Array(idx));
}

/** radius: at the spine side and at the fore edge. at: running length, for anything that follows the edge. */
function outline(b: { x0: number; y0: number; x1: number; y1: number }, radius: readonly [number, number]) {
  const out: { x: number; y: number; nx: number; ny: number; at: number }[] = [];
  const corner = (cx: number, cy: number, r: number, a0: number) => {
    for (let i = 0; i <= 6; i++) { const a = a0 + i / 6 * Math.PI / 2, nx = Math.cos(a), ny = Math.sin(a); out.push({ x: cx + nx * r, y: cy + ny * r, nx, ny, at: 0 }); }
  };
  const [l, r] = radius;
  corner(b.x1 - r, b.y0 + r, r, -Math.PI / 2); corner(b.x1 - r, b.y1 - r, r, 0);
  corner(b.x0 + l, b.y1 - l, l, Math.PI / 2); corner(b.x0 + l, b.y0 + l, l, Math.PI);
  for (let i = 1; i < out.length; i++) out[i]!.at = out[i - 1]!.at + Math.hypot(out[i]!.x - out[i - 1]!.x, out[i]!.y - out[i - 1]!.y);
  return out;
}

/** A flat grid 0..1 x 0..1 whose shape is decided in the vertex shader. */
export function sheetGrid(gl: GL, nx: number, ny: number): Mesh {
  const v: number[] = [], idx: number[] = [];
  for (let y = 0; y <= ny; y++) for (let x = 0; x <= nx; x++) v.push(x / nx, y / ny);
  // Column by column: a leaf that folds over itself is seen from above, and its free edge is always the higher part.
  for (let x = 0; x < nx; x++) for (let y = 0; y < ny; y++) { const a = y * (nx + 1) + x, b = a + nx + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  return new Mesh(gl, [2], new Float32Array(v), new Uint16Array(idx));
}

/** Turned about the x axis. profile: [x, radius, flatten] from one end to the other. */
export function lathe(gl: GL, profile: readonly (readonly [number, number, number])[], sides = 28): Mesh {
  const v: number[] = [], idx: number[] = [];
  profile.forEach(([x, r, f], i) => {
    const a = profile[Math.max(0, i - 1)]!, b = profile[Math.min(profile.length - 1, i + 1)]!;
    const sx = b[0] - a[0], sr = b[1] - a[1], l = Math.hypot(sx, sr) || 1;
    for (let k = 0; k <= sides; k++) {
      const t = k / sides * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
      v.push(x, c * r, s * r * f, -sr / l, c * sx / l, s * sx / l, x, t);
    }
  });
  const n = sides + 1;
  for (let i = 0; i < profile.length - 1; i++) for (let k = 0; k < sides; k++) { const a = i * n + k, b = a + n; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  return new Mesh(gl, LAYOUT, new Float32Array(v), new Uint16Array(idx));
}
