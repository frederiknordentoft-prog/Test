// The raster the rig is read from: the whole sheet at 16 pixels per tern.
import { SHEET_H, SHEET_W } from '../core/types';

export const PPT = 16;
export const GW = SHEET_W * PPT;
export const GH = SHEET_H * PPT;
export const GN = GW * GH;
/** Neighbour offsets: 4 straight, then 4 diagonal. */
export const NX = [1, -1, 0, 0, 1, -1, 1, -1] as const;
export const NY = [0, 0, 1, -1, 1, 1, -1, -1] as const;
export const NL = [1, 1, 1, 1, Math.SQRT2, Math.SQRT2, Math.SQRT2, Math.SQRT2] as const;

export const cx = (i: number) => ((i % GW) + 0.5) / PPT;
export const cy = (i: number) => (Math.floor(i / GW) + 0.5) / PPT;
/** Pixel holding a sheet position, clamped to the sheet. */
export const pixelAt = (x: number, y: number) => {
  const px = Math.max(0, Math.min(GW - 1, Math.floor(x * PPT))), py = Math.max(0, Math.min(GH - 1, Math.floor(y * PPT)));
  return py * GW + px;
};

export type Near = { /** Nearest source pixel, -1 if there is none. */ src: Int32Array; /** Distance in tern. */ d: Float32Array };

// Scratch, valid inside one call of nearest() only.
const sx = new Int16Array(GN), sy = new Int16Array(GN), start = new Float32Array(GN);

/**
 * Nearest pixel with mask === value for every pixel, by two-pass vector propagation.
 * Only the bounding box of the ones in mask, widened by pad tern, is filled in; elsewhere src is -1 and d is huge.
 * lead: optional head start per source in tern, so a source can stand for an edge that lies closer than its pixel centre.
 */
export function nearest(mask: Uint8Array, value: 0 | 1, pad = 1, lead?: Float32Array): Near {
  const src = new Int32Array(GN).fill(-1), d = new Float32Array(GN).fill(1e9);
  let bx0 = GW, bx1 = -1, by0 = GH, by1 = -1;
  for (let y = 0, i = 0; y < GH; y++) for (let x = 0; x < GW; x++, i++) if (mask[i]) { if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; by1 = y; }
  const p = Math.ceil(pad * PPT), wx0 = Math.max(0, bx0 - p), wx1 = Math.min(GW, bx1 + p + 1), wy0 = Math.max(0, by0 - p), wy1 = Math.min(GH, by1 + p + 1);
  // Distances are kept squared unless head starts make that impossible.
  for (let y = wy0; y < wy1; y++) for (let x = wx0; x < wx1; x++) {
    const i = y * GW + x;
    if (mask[i] !== value) continue;
    src[i] = i; sx[i] = x; sy[i] = y;
    if (lead) { start[i] = lead[i]! * PPT; d[i] = -start[i]!; } else d[i] = 0;
  }
  const pull = (i: number, x: number, y: number, j: number) => {
    const s = src[j]!;
    if (s < 0 || s === src[i]) return;
    const dx = x - sx[j]!, dy = y - sy[j]!, v = lead ? Math.sqrt(dx * dx + dy * dy) - start[s]! : dx * dx + dy * dy;
    if (v < d[i]!) { d[i] = v; src[i] = s; sx[i] = sx[j]!; sy[i] = sy[j]!; }
  };
  const along = (y: number, dir: 1 | -1) => {
    const end = dir > 0 ? wx1 : wx0 - 1;
    for (let x = dir > 0 ? wx0 + 1 : wx1 - 2; x !== end; x += dir) { const i = y * GW + x; if (d[i]! > 0) pull(i, x, y, i - dir); }
  };
  /** One row, fed by its neighbour in the scan direction and by the row at offset o. */
  const row = (y: number, dir: 1 | -1, o: number) => {
    const end = dir > 0 ? wx1 : wx0 - 1, first = dir > 0 ? wx0 : wx1 - 1, last = end - dir;
    for (let x = first; x !== end; x += dir) {
      const i = y * GW + x;
      if (d[i]! <= 0) continue;
      if (x !== first) pull(i, x, y, i - dir);
      pull(i, x, y, i + o);
      if (x !== first) pull(i, x, y, i + o - dir);
      if (x !== last) pull(i, x, y, i + o + dir);
    }
  };
  for (let y = wy0; y < wy1; y++) { if (y > wy0) row(y, 1, -GW); else along(y, 1); along(y, -1); }
  for (let y = wy1 - 1; y >= wy0; y--) { if (y < wy1 - 1) row(y, -1, GW); else along(y, -1); along(y, 1); }
  for (let y = wy0; y < wy1; y++) for (let i = y * GW + wx0; i < y * GW + wx1; i++) if (src[i]! >= 0) d[i] = (lead ? d[i]! : Math.sqrt(d[i]!)) / PPT;
  return { src, d };
}

/** Marks everything 4-connected to the sheet edge that is not blocked. */
export function outside(blocked: Uint8Array): Uint8Array {
  const out = new Uint8Array(GN), stack = new Int32Array(GN);
  let n = 0;
  const push = (i: number) => { if (!out[i] && !blocked[i]) { out[i] = 1; stack[n++] = i; } };
  for (let x = 0; x < GW; x++) { push(x); push(GN - 1 - x); }
  for (let y = 0; y < GH; y++) { push(y * GW); push(y * GW + GW - 1); }
  while (n) {
    const i = stack[--n]!, x = i % GW;
    if (x > 0) push(i - 1);
    if (x < GW - 1) push(i + 1);
    if (i >= GW) push(i - GW);
    if (i < GN - GW) push(i + GW);
  }
  return out;
}

/** 8-connected components where key[i] > 0; neighbours join only with equal keys. Labels start at 1. */
export function components(key: ArrayLike<number>): { label: Int32Array; size: number[] } {
  const label = new Int32Array(GN), stack = new Int32Array(GN), size = [0];
  for (let s = 0; s < GN; s++) {
    if (!key[s] || label[s]) continue;
    const id = size.length, k = key[s];
    let n = 0, count = 0;
    label[s] = id; stack[n++] = s;
    while (n) {
      const i = stack[--n]!, x = i % GW, y = (i - x) / GW;
      count++;
      for (let q = 0; q < 8; q++) {
        const nx = x + NX[q]!, ny = y + NY[q]!;
        if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
        const j = ny * GW + nx;
        if (key[j] === k && !label[j]) { label[j] = id; stack[n++] = j; }
      }
    }
    size.push(count);
  }
  return { label, size };
}

/** Calls paint(pixel, distance to the round-ended segment's edge) for every pixel closer than reach. */
export function segment(x0: number, y0: number, r0: number, x1: number, y1: number, r1: number, reach: number, paint: (i: number, d: number) => void): void {
  const m = Math.max(r0, r1) + reach, dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy;
  const px0 = Math.max(0, Math.floor((Math.min(x0, x1) - m) * PPT)), px1 = Math.min(GW - 1, Math.ceil((Math.max(x0, x1) + m) * PPT));
  const py0 = Math.max(0, Math.floor((Math.min(y0, y1) - m) * PPT)), py1 = Math.min(GH - 1, Math.ceil((Math.max(y0, y1) + m) * PPT));
  for (let py = py0; py <= py1; py++) {
    const y = (py + 0.5) / PPT - y0;
    for (let px = px0; px <= px1; px++) {
      const x = (px + 0.5) / PPT - x0;
      const t = l2 > 0 ? Math.max(0, Math.min(1, (x * dx + y * dy) / l2)) : 0;
      const ex = x - dx * t, ey = y - dy * t;
      const d = Math.sqrt(ex * ex + ey * ey) - r0 - (r1 - r0) * t;
      if (d < reach) paint(py * GW + px, d);
    }
  }
}

/** Even-odd fill of a closed polygon. */
export function fillPolygon(pts: readonly { x: number; y: number }[], paint: (i: number) => void): void {
  let y0 = Infinity, y1 = -Infinity;
  for (const p of pts) { y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
  const xs: number[] = [];
  for (let py = Math.max(0, Math.floor(y0 * PPT)); py <= Math.min(GH - 1, Math.ceil(y1 * PPT)); py++) {
    const y = (py + 0.5) / PPT;
    xs.length = 0;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const a = pts[j]!, b = pts[i]!;
      if (a.y > y !== b.y > y) xs.push(a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y));
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const to = Math.min(GW - 1, Math.floor(xs[k + 1]! * PPT - 0.5));
      for (let px = Math.max(0, Math.ceil(xs[k]! * PPT - 0.5)); px <= to; px++) paint(py * GW + px);
    }
  }
}
