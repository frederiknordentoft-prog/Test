// Strokes -> what is body and what is paper.
import { SHEET_H, SHEET_W, type Drawing, type InkId } from '../core/types';
import { strokeWidth } from '../ink/strokes';
import { GH, GN, GW, NX, NY, PPT, components, cx, cy, fillPolygon, nearest, outside, pixelAt, segment } from './grid';

export type Pt = { x: number; y: number };
/** A cleaned stroke. r = half width, s = length travelled so far. */
export type Line = {
  pen: boolean; ink: InkId; pts: (Pt & { r: number; s: number })[]; len: number;
  /** Bounding box. */
  x0: number; y0: number; x1: number; y1: number;
  /** Area inside when the ends (nearly) meet or cross, else 0. */
  loop: number;
};
export type Silhouette = {
  /** 1 = visible body. */
  solid: Uint8Array;
  /** solid plus invisible bridges between loose parts, without holes. */
  body: Uint8Array;
  /** Signed distance to solid in tern, positive inside. */
  sdf: Float32Array;
  /** Per body pixel: which group of joined parts it belongs to (1 = the main one). 0 elsewhere. */
  group: Int32Array; groups: number;
};

const EDGE = 0.06;
/** Loose parts closer than this are joined; further away they float along. */
const JOIN = 1.3;
const MAX_GAP = 1.2;
const REACH = 0.35;

export function cleanLines(d: Drawing): Line[] {
  const out: Line[] = [];
  let strays: Line[] = [];
  for (const s of d.strokes) {
    const pts: Line['pts'] = [];
    let inside = false, len = 0;
    for (const p of s.pts) {
      if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
      inside ||= p.x > 0 && p.y > 0 && p.x < SHEET_W && p.y < SHEET_H;
      const x = Math.max(EDGE, Math.min(SHEET_W - EDGE, p.x)), y = Math.max(EDGE, Math.min(SHEET_H - EDGE, p.y));
      const last = pts[pts.length - 1];
      const step = last ? Math.sqrt((x - last.x) ** 2 + (y - last.y) ** 2) : 0;
      if (last && step < 0.03) continue;
      len += step;
      pts.push({ x, y, r: strokeWidth(s.tool, Number.isFinite(p.p) ? Math.max(0, Math.min(1, p.p)) : 0.5) / 2, s: len });
    }
    if (!pts.length) continue;
    len = alongEdge(pts, len);
    const line: Line = { pen: s.tool === 'pen', ink: s.ink, pts, len, loop: 0, x0: 99, y0: 99, x1: -99, y1: -99 };
    for (const p of pts) { line.x0 = Math.min(line.x0, p.x - p.r); line.x1 = Math.max(line.x1, p.x + p.r); line.y0 = Math.min(line.y0, p.y - p.r); line.y1 = Math.max(line.y1, p.y + p.r); }
    line.loop = loopArea(line);
    (inside ? out : strays).push(line);
  }
  if (out.length) strays = [];
  return [...out, ...strays];
}

/** An outline that leaves the sheet and comes back is closed along the edge of the paper. */
function alongEdge(pts: Line['pts'], len: number): number {
  const a = pts[0]!, b = pts[pts.length - 1]!, out = (v: number, max: number) => (v <= EDGE ? 0 : v >= max - EDGE ? max - EDGE : null);
  const ax = out(a.x, SHEET_W), ay = out(a.y, SHEET_H), bx = out(b.x, SHEET_W), by = out(b.y, SHEET_H);
  if (pts.length < 8 || (ax === null && ay === null) || (bx === null && by === null)) return len;
  const go = (x: number, y: number) => { const p = pts[pts.length - 1]!, d = Math.hypot(x - p.x, y - p.y); if (d < 0.03) return; len += d; pts.push({ x, y, r: b.r, s: len }); };
  if (!(ax !== null && ax === bx) && !(ay !== null && ay === by)) go(ax ?? bx ?? a.x, ay ?? by ?? a.y);
  go(a.x, a.y);
  return len;
}

/** Children overshoot or stop short, so the ends may meet anywhere along the first and last quarter. */
function loopArea(l: Line): number {
  const n = l.pts.length;
  if (n < 5 || l.len < 0.3) return 0;
  const size = Math.max(l.x1 - l.x0, l.y1 - l.y0);
  const end = l.pts[n - 1]!, start = l.pts[0]!;
  let best = Infinity;
  for (const p of l.pts) {
    if (p.s < l.len * 0.25) best = Math.min(best, Math.hypot(p.x - end.x, p.y - end.y));
    if (p.s > l.len * 0.75) best = Math.min(best, Math.hypot(p.x - start.x, p.y - start.y));
  }
  if (best > Math.min(0.6, 0.3 * size) + 0.08) return 0;
  let a = 0;
  for (let i = 0, j = n - 1; i < n; j = i++) a += l.pts[j]!.x * l.pts[i]!.y - l.pts[i]!.x * l.pts[j]!.y;
  return Math.abs(a) / 2;
}

export const eachSegment = (l: Line, reach: number, paint: (i: number, d: number) => void) => {
  const p = l.pts;
  if (p.length === 1) segment(p[0]!.x, p[0]!.y, p[0]!.r, p[0]!.x, p[0]!.y, p[0]!.r, reach, paint);
  for (let i = 1; i < p.length; i++) segment(p[i - 1]!.x, p[i - 1]!.y, p[i - 1]!.r, p[i]!.x, p[i]!.y, p[i]!.r, reach, paint);
};

type Bridge = { ax: number; ay: number; bx: number; by: number; gap: number };

/** From a loose line end to the ink it was probably meant to reach. */
function gapsAt(lines: Line[], own: Line, atEnd: boolean, out: Bridge[]): void {
  const n = own.pts.length, e = own.pts[atEnd ? n - 1 : 0]!, back = own.pts[atEnd ? Math.max(0, n - 4) : Math.min(n - 1, 3)]!;
  const tx = e.x - back.x, ty = e.y - back.y, tl = Math.sqrt(tx * tx + ty * ty) || 1;
  let touching = false, other: Bridge | null = null, self: Bridge | null = null;
  for (const l of lines) {
    const m = MAX_GAP + e.r;
    if (l.x0 - m > e.x || l.x1 + m < e.x || l.y0 - m > e.y || l.y1 + m < e.y) continue;
    for (const p of l.pts) {
      const dx = p.x - e.x, dy = p.y - e.y, d = Math.sqrt(dx * dx + dy * dy), gap = d - e.r - p.r;
      if (gap > MAX_GAP) continue;
      if (l === own) {
        if (Math.abs(p.s - e.s) > 3 * d + 0.8 && (!self || gap < self.gap)) self = { ax: e.x, ay: e.y, bx: p.x, by: p.y, gap };
      } else if (gap < 0.05) touching = true;
      else if ((!other || gap < other.gap) && dx * tx + dy * ty > 0.5 * d * tl) other = { ax: e.x, ay: e.y, bx: p.x, by: p.y, gap };
    }
  }
  if (self && self.gap > 0) out.push(self);
  if (other && !touching && !(self && self.gap <= 0)) out.push(other);
}

/**
 * Closes outlines whose ends do not quite meet. Every loose end gets a trial bridge; a bridge is kept only
 * when it shuts in a room clearly wider than the gap itself. That closes bodies but never fuses two legs.
 */
function closeGaps(field: Float32Array, lines: Line[]): void {
  const pens = lines.filter((l) => l.pen), bridges: Bridge[] = [];
  for (const l of pens) if (l.len > 0.6) { gapsAt(pens, l, true, bridges); gapsAt(pens, l, false, bridges); }
  if (!bridges.length) return;
  const wall = new Uint8Array(GN), id = new Int32Array(GN);
  for (let i = 0; i < GN; i++) if (field[i]! < INK_EDGE) wall[i] = 1;
  const before = outside(wall);
  bridges.forEach((b, k) => segment(b.ax, b.ay, EDGE, b.bx, b.by, EDGE, 0.01, (i) => { if (!wall[i]) id[i] = k + 1; }));
  for (let i = 0; i < GN; i++) if (id[i]) wall[i] = 1;
  const after = outside(wall);
  const fresh = new Uint8Array(GN);
  for (let i = 0; i < GN; i++) if (before[i] && !after[i] && !wall[i]) fresh[i] = 1;
  const { label, size } = components(fresh);
  if (size.length === 1) return;
  const room = nearest(wall, 1).d, inner = new Float32Array(size.length), sides: Set<number>[] = size.map(() => new Set());
  for (let i = 0; i < GN; i++) {
    const c = label[i]!;
    if (!c) continue;
    inner[c] = Math.max(inner[c]!, room[i]!);
    const x = i % GW, y = (i - x) / GW;
    for (let q = 0; q < 4; q++) {
      const nx = x + NX[q]!, ny = y + NY[q]!;
      if (nx >= 0 && ny >= 0 && nx < GW && ny < GH && id[ny * GW + nx]) sides[c]!.add(id[ny * GW + nx]! - 1);
    }
  }
  const keep = new Set<number>();
  sides.forEach((s, c) => {
    let gap = 0;
    for (const k of s) gap = Math.max(gap, bridges[k]!.gap);
    if (c && inner[c]! > Math.max(0.12, (gap > 0.6 ? 1.15 : 0.9) * gap)) for (const k of s) keep.add(k);
  });
  for (const k of keep) { const b = bridges[k]!; segment(b.ax, b.ay, EDGE, b.bx, b.by, EDGE, REACH, (i, d) => { if (d < field[i]!) field[i] = d; }); }
}

const INK_EDGE = 0.02;

const fill = (field: Float32Array): Uint8Array => {
  const m = new Uint8Array(GN);
  for (let i = 0; i < GN; i++) if (field[i]! < INK_EDGE) m[i] = 1;
  const out = outside(m);
  for (let i = 0; i < GN; i++) m[i] = out[i] ? 0 : 1;
  return m;
};

/** Watercolour is only colour, unless it was painted where there is no line at all. */
function addWash(field: Float32Array, solid: Uint8Array, lines: Line[]): boolean {
  const washes = lines.filter((l) => !l.pen);
  if (!washes.length) return false;
  const near = nearest(solid, 1).d;
  const some = lines.some((l) => l.pen);
  let added = false;
  for (const w of washes) {
    let out = 0;
    for (const p of w.pts) if (near[pixelAt(p.x, p.y)]! > 0.5) out++;
    if (some && out < 0.6 * w.pts.length) continue;
    added = true;
    eachSegment(w, REACH, (i, d) => { if (d < field[i]!) field[i] = d; });
  }
  return added;
}

/** Joins loose parts to their nearest neighbour. Lines drawn side by side are joined all along. */
function join(solid: Uint8Array, air: Uint8Array, cut: Uint8Array): Pick<Silhouette, 'body' | 'group' | 'groups'> {
  const { label, size } = components(solid), near = nearest(solid, 1);
  const body = solid.slice(), n = size.length;
  type Link = { a: number; b: number; d: number; /** Border pixels where they run close. */ close: number };
  const links = new Map<number, Link>();
  const each = (visit: (i: number, j: number, a: number, b: number, d: number) => void) => {
    if (n <= 2) return;
    for (let i = 0; i < GN - GW; i++) for (let q = 0; q < 2; q++) {
      if (!q && i % GW === GW - 1) continue;
      const si = near.src[i]!, sj = near.src[q ? i + GW : i + 1]!, a = label[si]!, b = label[sj]!;
      if (a === b) continue;
      const ax = si % GW, bx = sj % GW, dx = ax - bx, dy = (si - ax - sj + bx) / GW;
      visit(si, sj, Math.min(a, b), Math.max(a, b), Math.sqrt(dx * dx + dy * dy) / PPT);
    }
  };
  each((_i, _j, a, b, d) => { const k = a * n + b, l = links.get(k); if (!l) links.set(k, { a, b, d, close: d < 0.6 ? 1 : 0 }); else { l.d = Math.min(l.d, d); if (d < 0.6) l.close++; } });
  const root = Array.from({ length: n }, (_, i) => i);
  const find = (i: number): number => { while (root[i] !== i) i = root[i] = root[root[i]!]!; return i; };
  const used = new Map<number, Link>();
  for (const l of [...links.values()].sort((p, q) => p.d - q.d || p.a - q.a || p.b - q.b)) {
    if (l.d > JOIN || find(l.a) === find(l.b)) continue;
    root[find(l.a)] = find(l.b);
    used.set(l.a * n + l.b, l);
  }
  each((i, j, a, b, d) => {
    const l = used.get(a * n + b);
    if (l && d <= (l.close > 3 * PPT ? 0.6 : l.d + 0.12)) segment(cx(i), cy(i), 0.08, cx(j), cy(j), 0.08, 0.02, (p) => { body[p] = 1; });
  });
  if (used.size) { const out = outside(body); for (let i = 0; i < GN; i++) body[i] = out[i] || air[i] ? 0 : 1; }
  let parts = components(body);
  const parted = body.slice();
  for (let i = 0; i < GN; i++) if (cut[i]) parted[i] = 0;
  const after = components(parted);
  // A cut may part two legs from each other, never a leg from its body.
  if (after.size.length === parts.size.length) { body.set(parted); parts = after; }
  const order = parts.size.map((_, i) => i).slice(1).sort((a, b) => parts.size[b]! - parts.size[a]! || a - b);
  const rank = new Int32Array(parts.size.length);
  order.forEach((c, k) => { rank[c] = k + 1; });
  for (let i = 0; i < GN; i++) parts.label[i] = rank[parts.label[i]!]!;
  return { body, group: parts.label, groups: order.length };
}

function signedDistance(field: Float32Array, solid: Uint8Array): Float32Array {
  // Outside pixels know their exact distance to the ink, so the edge is smooth far below pixel size.
  const lead = new Float32Array(GN);
  for (let i = 0; i < GN; i++) lead[i] = field[i]! < REACH ? Math.max(0, field[i]!) : 0;
  const inn = nearest(solid, 0, 1, lead).d, out = nearest(solid, 1, 99).d, sdf = new Float32Array(GN);
  for (let i = 0; i < GN; i++) sdf[i] = solid[i] ? Math.max(0.001, Math.min(inn[i]!, 99)) : -(field[i]! < REACH ? Math.max(0.001, field[i]!) : Math.min(out[i]!, 99));
  return sdf;
}

/** Long lines drawn side by side all the way, like the bands of a rainbow, are one broad band. */
function fuseBands(field: Float32Array, lines: Line[]): void {
  const long = lines.filter((l) => l.pen && l.len > 5 && !l.loop);
  if (long.length < 3) return;
  for (const a of long) for (const b of long) {
    if (a === b) continue;
    const ties: { p: Line['pts'][number]; q: Line['pts'][number] }[] = [];
    for (const p of a.pts) {
      let q = b.pts[0]!, best = Infinity;
      for (const c of b.pts) { const d = Math.hypot(c.x - p.x, c.y - p.y); if (d < best) { best = d; q = c; } }
      if (best - p.r - q.r < 0.45) ties.push({ p, q });
    }
    if (ties.length > 0.75 * a.pts.length) for (const { p, q } of ties) segment(p.x, p.y, EDGE, q.x, q.y, EDGE, REACH, (i, d) => { if (d < field[i]!) field[i] = d; });
  }
}

/** A foot that touches the next leg shuts in the air between them. That room is not belly: it is let out again. */
function airBetweenLegs(solid: Uint8Array, field: Float32Array, lines: Line[]): Uint8Array {
  const room = new Uint8Array(GN), air = new Uint8Array(GN), pens = lines.filter((l) => l.pen);
  let y0 = GH, y1 = 0;
  for (let i = 0; i < GN; i++) { if (solid[i]) { y0 = Math.min(y0, Math.floor(i / GW)); y1 = Math.floor(i / GW); if (field[i]! >= INK_EDGE) room[i] = 1; } }
  const size = (y1 - y0) / PPT, { label, size: count } = components(room);
  if (count.length === 1) return air;
  const near = nearest(room, 0).d, wide = new Float32Array(count.length), low = new Float32Array(count.length), deep = new Int32Array(count.length);
  for (let i = 0; i < GN; i++) { const c = label[i]!; if (c) { low[c] = cy(i); if (near[i]! > wide[c]!) { wide[c] = near[i]!; deep[c] = i; } } }
  const open = new Set<number>();
  for (let c = 1; c < count.length; c++) {
    if (count[c]! < 12 || wide[c]! > 0.11 * size || low[c]! * PPT < y1 - 0.3 * (y1 - y0)) continue;
    const at = { x: cx(deep[c]!), y: cy(deep[c]!) };
    if (pens.some((l) => closes(l) && inside(l.pts, at))) continue;
    const feet = pens.filter((l) => l.y1 > low[c]! - 0.05 && l.y1 < low[c]! + 0.8 && l.x0 < at.x + wide[c]! + 1 && l.x1 > at.x - wide[c]! - 1 && borders(l, label, c));
    if (feet.length >= 2) open.add(c);
  }
  if (open.size) for (let i = 0; i < GN; i++) if (open.has(label[i]!)) { air[i] = 1; solid[i] = 0; }
  return air;
}

const closes = (l: Line) => { const a = l.pts[0]!, b = l.pts[l.pts.length - 1]!; return l.loop > 0 || Math.hypot(a.x - b.x, a.y - b.y) < 0.5 * l.len; };

/** True where two lines really cross. A toe that ends on the other line only touches it. */
function crossing(a: Line, b: Line): boolean {
  let best = Infinity, u = a.pts[0]!, v = b.pts[0]!;
  for (const p of a.pts) for (const q of b.pts) { const d = Math.hypot(p.x - q.x, p.y - q.y); if (d < best) { best = d; u = p; v = q; } }
  return best < 0.5 * Math.min(u.r + v.r, 0.3) && a.len - u.s > 0.35 && b.len - v.s > 0.35;
}

/** Legs drawn so close that their lines touch are cut apart where they touch, or they could never step. */
function cutLegs(solid: Uint8Array, lines: Line[]): Uint8Array {
  const cut = new Uint8Array(GN);
  let y0 = GH, y1 = 0;
  for (let i = 0; i < GN; i++) if (solid[i]) { y0 = Math.min(y0, Math.floor(i / GW)); y1 = Math.floor(i / GW); }
  const floor = y1 / PPT, h = floor - y0 / PPT;
  const legs = lines.filter((l) => l.pen && l.len > 0.5 && l.y1 > floor - 0.15 * h && l.y1 - l.y0 > 1.2 * (l.x1 - l.x0) && l.y1 - l.y0 < 0.65 * h).slice(0, 24);
  const reach = 0.12;
  const near = (l: Line) => { const m = new Map<number, number>(); eachSegment(l, reach, (i, d) => { if (d < (m.get(i) ?? 9)) m.set(i, d); }); return m; };
  const fields = new Map<Line, Map<number, number>>();
  const fieldOf = (l: Line) => { let f = fields.get(l); if (!f) { f = near(l); fields.set(l, f); } return f; };
  for (let p = 0; p < legs.length; p++) for (let q = p + 1; q < legs.length; q++) {
    const a = legs[p]!, b = legs[q]!;
    if (a.x0 > b.x1 || b.x0 > a.x1 || crossing(a, b)) continue;
    const fa = fieldOf(a), fb = fieldOf(b), hip = Math.max(a.y0, b.y0) + 0.25;
    for (const [i, d] of fa) { const e = fb.get(i); if (e !== undefined && Math.abs(d - e) < 0.07 && cy(i) > hip) cut[i] = 1; }
  }
  return cut;
}

const inside = (pts: readonly Pt[], at: Pt): boolean => {
  let odd = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[j]!, b = pts[i]!; if (a.y > at.y !== b.y > at.y && at.x < a.x + ((b.x - a.x) * (at.y - a.y)) / (b.y - a.y)) odd = !odd; }
  return odd;
};

/** Does the line run along room c for a while? */
function borders(l: Line, label: Int32Array, c: number): boolean {
  let n = 0;
  for (const p of l.pts) { const r = p.r + 0.1; if ([pixelAt(p.x + r, p.y), pixelAt(p.x - r, p.y), pixelAt(p.x, p.y + r), pixelAt(p.x, p.y - r)].some((i) => label[i] === c)) n++; }
  return n > 3;
}

export function silhouette(lines: Line[]): Silhouette {
  const field = new Float32Array(GN).fill(1e9);
  for (const l of lines) if (l.pen) eachSegment(l, REACH, (i, d) => { if (d < field[i]!) field[i] = d; });
  fuseBands(field, lines);
  closeGaps(field, lines);
  let solid = fill(field);
  if (addWash(field, solid, lines)) solid = fill(field);
  const air = airBetweenLegs(solid, field, lines);
  return { solid, sdf: signedDistance(field, solid), ...join(solid, air, cutLegs(solid, lines)) };
}

/** Pixels inside a closed stroke, its line included. */
export function loopMask(l: Line): Uint8Array {
  const m = new Uint8Array(GN);
  fillPolygon(l.pts, (i) => { m[i] = 1; });
  eachSegment(l, 0.02, (i) => { m[i] = 1; });
  return m;
}
