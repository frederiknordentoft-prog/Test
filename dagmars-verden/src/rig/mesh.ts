// The creature's paper skin: contour and inner points, triangulated so that every contour edge survives.
import Delaunator from 'delaunator';
import { SHEET_H, SHEET_W } from '../core/types';
import { GH, GN, GW, PPT, nearest } from './grid';

/** How far the mesh reaches beyond the ink, so that the cut paper edge has room. */
const MARGIN = 0.18;
const DIRX = [1, 0, -1, 0] as const, DIRY = [0, 1, 0, -1] as const;

export type Skeleton2D = { pts: number[]; idx: Uint16Array; /** Nearest body pixel per vertex, and per pixel. */ home: Int32Array; src: Int32Array };

/** Body plus margin, but parts that only happen to pass close to each other keep a slit between them. */
function skinMask(body: Uint8Array, apart: (a: number, b: number) => boolean): { mask: Uint8Array; src: Int32Array } {
  const { src, d } = nearest(body, 1), mask = new Uint8Array(GN);
  for (let i = 0; i < GN; i++) if (d[i]! <= MARGIN) mask[i] = 1;
  const cut: number[] = [];
  for (let i = 0; i < GN; i++) {
    if (!mask[i] || body[i]) continue;
    const x = i % GW, y = (i - x) / GW;
    scan: for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
      const nx = x + ox, ny = y + oy;
      if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
      const j = ny * GW + nx;
      if (mask[j] && src[j] !== src[i] && apart(src[i]!, src[j]!)) { cut.push(i); break scan; }
    }
  }
  for (const i of cut) mask[i] = 0;
  return { mask, src };
}

/** Walks the pixel edges around the mask, inside on the right hand. */
function contours(mask: Uint8Array): number[][] {
  const S = GW + 1, out = new Uint8Array(S * (GH + 1));
  const at = (x: number, y: number) => x >= 0 && y >= 0 && x < GW && y < GH && mask[y * GW + x] === 1;
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    if (!mask[y * GW + x]) continue;
    if (!at(x, y - 1)) out[y * S + x]! |= 1;
    if (!at(x + 1, y)) out[y * S + x + 1]! |= 2;
    if (!at(x, y + 1)) out[(y + 1) * S + x + 1]! |= 4;
    if (!at(x - 1, y)) out[(y + 1) * S + x]! |= 8;
  }
  const loops: number[][] = [];
  for (let s = 0; s < out.length; s++) while (out[s]) {
    let c = s, dir = [0, 1, 2, 3].find((q) => out[s]! & (1 << q))!;
    const pts: number[] = [];
    for (;;) {
      out[c]! &= ~(1 << dir);
      pts.push((c % S) / PPT, Math.floor(c / S) / PPT);
      c += DIRX[dir]! + DIRY[dir]! * S;
      if (!out[c]) break;
      dir = [1, 0, 3].map((t) => (dir + t) & 3).find((q) => out[c]! & (1 << q)) ?? dir;
    }
    if (pts.length >= 12) loops.push(pts);
  }
  return loops;
}

function soften(p: number[]): { p: number[]; len: number } {
  const n = p.length;
  let a = p;
  for (let pass = 0; pass < 2; pass++) a = a.map((v, i) => 0.25 * a[(i - 2 + n) % n]! + 0.5 * v + 0.25 * a[(i + 2) % n]!);
  let len = 0;
  for (let i = 0; i < n; i += 2) len += Math.hypot(a[(i + 2) % n]! - a[i]!, a[(i + 3) % n]! - a[i + 1]!);
  return { p: a, len };
}

function resample(p: number[], len: number, step: number, out: number[]): void {
  const count = Math.max(5, Math.round(len / step)), n = p.length;
  let next = 0, walked = 0, made = 0;
  for (let i = 0; i < n && made < count; i += 2) {
    const x = p[i]!, y = p[i + 1]!, dx = p[(i + 2) % n]! - x, dy = p[(i + 3) % n]! - y, l = Math.hypot(dx, dy);
    while (made < count && next <= walked + l) { const t = l ? (next - walked) / l : 0; out.push(x + dx * t, y + dy * t); made++; next = (made * len) / count; }
    walked += l;
  }
}

export function buildMesh(body: Uint8Array, apart: (a: number, b: number) => boolean): Skeleton2D {
  const { mask, src } = skinMask(body, apart);
  const rims = contours(mask).map(soften);
  let rim = 0, area = 0;
  for (const r of rims) rim += r.len;
  for (let i = 0; i < GN; i++) if (mask[i]) area += 1 / (PPT * PPT);
  const step = Math.max(0.1, Math.min(0.5, rim / 250));
  const pts: number[] = [];
  let edges: [number, number][] = [];
  for (const r of rims) {
    const a = pts.length / 2;
    resample(r.p, r.len, step, pts);
    const n = pts.length / 2 - a;
    for (let k = 0; k < n; k++) edges.push([a + k, a + ((k + 1) % n)]);
  }
  for (let i = 0; i < pts.length; i += 2) { pts[i] = Math.max(0, Math.min(SHEET_W, pts[i]!)); pts[i + 1] = Math.max(0, Math.min(SHEET_H, pts[i + 1]!)); }
  const border = pts.length / 2;
  // Inner points on a triangular grid, as dense as the vertex budget allows.
  const grid = Math.max(0.3, Math.min(0.9, Math.sqrt(area / Math.max(60, 400 - border))));
  for (let row = 0; row * grid * 0.866 < SHEET_H; row++) for (let col = 0; (col + (row % 2) / 2) * grid < SHEET_W; col++) {
    const x = (col + (row % 2) / 2) * grid, y = row * grid * 0.866, i = Math.min(GH - 1, Math.floor(y * PPT)) * GW + Math.min(GW - 1, Math.floor(x * PPT));
    if (!mask[i]) continue;
    let clear = true;
    for (let k = 0; k < border && clear; k++) clear = (pts[2 * k]! - x) ** 2 + (pts[2 * k + 1]! - y) ** 2 > 0.4 * grid * grid;
    if (clear) pts.push(x, y);
  }
  let tri = new Uint32Array(0);
  for (let round = 0; round < 8; round++) {
    tri = new Delaunator(pts).triangles;
    const n = pts.length / 2, have = new Set<number>();
    for (let t = 0; t < tri.length; t += 3) for (let q = 0; q < 3; q++) { const a = tri[t + q]!, b = tri[t + ((q + 1) % 3)]!; have.add(Math.min(a, b) * 65536 + Math.max(a, b)); }
    const kept: [number, number][] = [];
    for (const [a, b] of edges) {
      const dx = pts[2 * a]! - pts[2 * b]!, dy = pts[2 * a + 1]! - pts[2 * b + 1]!;
      if (have.has(Math.min(a, b) * 65536 + Math.max(a, b)) || dx * dx + dy * dy < 0.0009) { kept.push([a, b]); continue; }
      const m = pts.length / 2;
      pts.push((pts[2 * a]! + pts[2 * b]!) / 2, (pts[2 * a + 1]! + pts[2 * b + 1]!) / 2);
      kept.push([a, m], [m, b]);
    }
    edges = kept;
    if (pts.length / 2 === n || n > 1500) break;
  }
  const idx: number[] = [];
  for (let t = 0; t < tri.length; t += 3) {
    const a = tri[t]!, b = tri[t + 1]!, c = tri[t + 2]!;
    const ax = pts[2 * a]!, ay = pts[2 * a + 1]!, bx = pts[2 * b]!, by = pts[2 * b + 1]!, qx = pts[2 * c]!, qy = pts[2 * c + 1]!;
    const twice = (bx - ax) * (qy - ay) - (by - ay) * (qx - ax);
    if (Math.abs(twice) < 1e-5) continue;
    const x = (ax + bx + qx) / 3, y = (ay + by + qy) / 3;
    let odd = false;
    const solid = mask[Math.min(GH - 1, Math.floor(y * PPT)) * GW + Math.min(GW - 1, Math.floor(x * PPT))] === 1 && Math.abs(twice) > 0.05;
    if (solid) odd = true; else for (const [u, w] of edges) { const uy = pts[2 * u + 1]!, wy = pts[2 * w + 1]!; if (uy > y !== wy > y && x < pts[2 * u]! + ((pts[2 * w]! - pts[2 * u]!) * (y - uy)) / (wy - uy)) odd = !odd; }
    if (odd) { if (twice > 0) idx.push(a, b, c); else idx.push(a, c, b); }
  }
  const home = new Int32Array(pts.length / 2);
  for (let k = 0; k < home.length; k++) home[k] = src[Math.min(GH - 1, Math.floor(pts[2 * k + 1]! * PPT)) * GW + Math.min(GW - 1, Math.floor(pts[2 * k]! * PPT))]!;
  return { pts, idx: Uint16Array.from(idx), home, src };
}

type Seam = { /** Which limb a body pixel belongs to. */ part: (i: number) => number; /** Do these two body pixels only happen to touch? */ apart: (a: number, b: number) => boolean };

/**
 * Lines that touch without belonging together (two feet) are still one sheet here. Every triangle across such a seam is cut
 * along it, and each side gets corners of its own. Grows skin.pts and raw.
 */
export function unstitch(skin: Skeleton2D, raw: number[], bones: number, { part, apart }: Seam): Uint16Array {
  const { pts, idx, home, src } = skin, out: number[] = [], made = new Map<number, number>();
  const at = (x: number, y: number) => src[Math.min(GH - 1, Math.floor(y * PPT)) * GW + Math.min(GW - 1, Math.floor(x * PPT))]!;
  /** The point on the seam between corner a and corner b, as a's side sees it. */
  const on = (a: number, b: number): number => {
    const key = a * 65536 + b, old = made.get(key);
    if (old !== undefined) return old;
    const lo = Math.min(a, b), hi = Math.max(a, b), mine = part(home[lo]!), dx = pts[2 * hi]! - pts[2 * lo]!, dy = pts[2 * hi + 1]! - pts[2 * lo + 1]!;
    let t = 0.5;
    for (let k = 1; k < 16; k++) if (part(at(pts[2 * lo]! + (dx * k) / 16, pts[2 * lo + 1]! + (dy * k) / 16)) !== mine) { t = (k - 0.5) / 16; break; }
    const v = pts.length / 2;
    pts.push(pts[2 * lo]! + dx * t, pts[2 * lo + 1]! + dy * t);
    for (let q = 0; q < bones; q++) raw.push(raw[a * bones + q]!);
    made.set(key, v);
    return v;
  };
  for (let t = 0; t < idx.length; t += 3) {
    const [a, b, c] = [idx[t]!, idx[t + 1]!, idx[t + 2]!], cut = (u: number, v: number) => part(home[u]!) !== part(home[v]!) && apart(home[u]!, home[v]!);
    const cuts = [cut(a, b), cut(b, c), cut(c, a)], n = cuts.filter(Boolean).length;
    if (n === 0 || n === 3) { out.push(a, b, c); continue; }
    // One cut: from its point to the corner opposite. Two: the corner between them comes off.
    const r = n === 1 ? cuts.indexOf(true) : (cuts.indexOf(false) + 1) % 3, [u, v, w] = r === 0 ? [a, b, c] : r === 1 ? [b, c, a] : [c, a, b];
    if (n === 1) out.push(u, on(u, v), w, on(v, u), v, w);
    else out.push(on(v, u), v, on(v, w), u, on(u, v), on(w, v), u, on(w, v), w);
  }
  return Uint16Array.from(out);
}

/** Diffuses raw weights over the mesh so that joints bend softly, then keeps the four strongest per vertex. */
export function softWeights(idx: Uint16Array, raw: Float32Array, bones: number, passes: number): { boneIdx: Uint8Array; boneW: Float32Array } {
  const n = raw.length / bones, near: Set<number>[] = Array.from({ length: n }, () => new Set());
  for (let t = 0; t < idx.length; t += 3) for (let q = 0; q < 3; q++) { const a = idx[t + q]!, b = idx[t + ((q + 1) % 3)]!; near[a]!.add(b); near[b]!.add(a); }
  const ring = near.map((s) => [...s]);
  let cur: Float32Array = raw, next: Float32Array = new Float32Array(raw.length);
  for (let p = 0; p < passes; p++) {
    for (let v = 0; v < n; v++) {
      const r = ring[v]!;
      for (let b = 0; b < bones; b++) {
        let s = 0;
        for (let k = 0; k < r.length; k++) s += cur[r[k]! * bones + b]!;
        next[v * bones + b] = r.length ? 0.5 * cur[v * bones + b]! + (0.5 * s) / r.length : cur[v * bones + b]!;
      }
    }
    [cur, next] = [next, cur];
  }
  const boneIdx = new Uint8Array(4 * n), boneW = new Float32Array(4 * n);
  for (let v = 0; v < n; v++) {
    let sum = 0;
    for (let k = 0; k < 4; k++) {
      let best = -1;
      for (let b = 0; b < bones; b++) if (cur[v * bones + b]! > (best < 0 ? 0.01 : cur[v * bones + best]!)) best = b;
      if (best < 0) break;
      boneIdx[4 * v + k] = best; boneW[4 * v + k] = cur[v * bones + best]!; sum += cur[v * bones + best]!;
      cur[v * bones + best] = 0;
    }
    if (sum) for (let k = 0; k < 4; k++) boneW[4 * v + k]! /= sum; else boneW[4 * v] = 1;
  }
  return { boneIdx, boneW };
}
