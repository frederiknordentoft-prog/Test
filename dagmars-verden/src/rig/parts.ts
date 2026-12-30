// Reads the masses of a body (torso, head, wings: anything round) and its eyes.
import { GN, GW, NX, NY, PPT, cx, cy, nearest, pixelAt } from './grid';
import { loopMask, type Line, type Pt } from './silhouette';

export type Blob = {
  id: number; x: number; y: number; /** Radius of the largest disc inside. */ r: number; area: number;
  /** Not a tube. */ round: boolean;
  /** A slim body flanked by wings. */ core?: boolean;
  /** Drawn as a closed shape of its own (0 = no). */ key: number;
  x0: number; y0: number; x1: number; y1: number;
};
export type Eye = Pt & { r: number };

const PIXEL = 1 / (PPT * PPT);

/** Half thickness of the drawing's ordinary line. */
export function lineRadius(lines: Line[]): number {
  let r = 0;
  for (const l of lines) {
    if (!l.pen || l.len < 0.4) continue;
    let sum = 0;
    for (const p of l.pts) sum += p.r;
    r = Math.max(r, sum / l.pts.length);
  }
  return r || 0.15;
}

/** Children draw part by part, so a closed line that is not a mere detail inside the body marks a part of its own. */
function loopKeys(lines: Line[], depth: Float32Array, area: number): Uint8Array {
  const key = new Uint8Array(GN).fill(255);
  const loops = lines.filter((l) => l.pen && l.loop >= Math.max(0.12, 0.035 * area)).sort((a, b) => b.loop - a.loop).slice(0, 24);
  const share = (l: Line, test: (i: number, r: number) => boolean) => l.pts.filter((p) => test(pixelAt(p.x, p.y), p.r)).length / l.pts.length;
  const kept: Uint8Array[] = [];
  for (const l of loops) {
    // Deep inside means detail, unless it is deep only because other parts lean on it from several sides.
    const buried = share(l, (i, r) => depth[i]! > r + 0.2) >= 0.7;
    if (buried && kept.filter((m) => share(l, (i) => (m[i]! | m[i - 4]! | m[i + 4]!) === 1) > 0.08).length < 2) continue;
    const m = loopMask(l);
    kept.push(m);
    for (let i = 0; i < GN; i++) if (m[i] && key[i] === 255) key[i] = kept.length;
  }
  return key;
}

/** Distance to the nearest place that is outside or belongs to another part. */
function depthPerKey(group: Int32Array, id: number, key: Uint8Array): Float32Array {
  const m = new Uint8Array(GN);
  for (let i = 0; i < GN - GW; i++) if (group[i] === id && i >= GW && key[i + 1] === key[i] && key[i + GW] === key[i]) m[i] = 1;
  const { d } = nearest(m, 0);
  for (let i = 0; i < GN; i++) d[i] = Math.max(d[i]!, 0.5 / PPT);
  return d;
}

/**
 * Peels off masses, thickest first. A mass is everything around a deepest point that is still at least 55 % as
 * thick, grown back to its rim. region: a label per pixel (0 = thin). depth: half thickness, part by part.
 */
export function masses(group: Int32Array, id: number, full: Float32Array, lines: Line[]): { region: Int32Array; blobs: Blob[]; depth: Float32Array } {
  const region = new Int32Array(GN), blobs: Blob[] = [], pixels: number[] = [];
  for (let i = 0; i < GN; i++) if (group[i] === id) pixels.push(i);
  const area = pixels.length * PIXEL, key = loopKeys(lines, full, area), depth = depthPerKey(group, id, key), thin = lineRadius(lines) * 1.8 + 0.03;
  let rMax = 0;
  const taken = new Uint8Array(GN), queue: number[] = [], core = new Int32Array(GN), tubes: { b: Blob; px: number[] }[] = [];
  let n = 0;
  pixels.sort((a, b) => depth[b]! - depth[a]! || a - b);
  for (const top of pixels) {
    if (taken[top]) continue;
    const r = depth[top]!;
    // Leftovers along the rim of a mass slope down from it; only a new summit is a new mass.
    let slope = false;
    for (let q = 0; q < 8 && !slope; q++) { const j = top + NX[q]! + NY[q]! * GW; slope = taken[j] === 1 && key[j] === key[top] && depth[j]! >= r; }
    if (slope) { taken[top] = 1; continue; }
    rMax = Math.max(rMax, r);
    if (r < Math.max(0.6 * thin, 0.12 * rMax) || n > 24) break;
    // Below the thickness of a double line only a closed shape can still be a (slim) body.
    const slim = r < Math.max(thin, 0.2 * rMax);
    if (slim && key[top] === 255) { taken[top] = 1; continue; }
    n++;
    // Core, then grown back towards the rim by the threshold.
    const cut = 0.55 * r, grow2 = (cut * PPT * 1.08 + 1.5) ** 2;
    queue.length = 0;
    const grab = (i: number, from: number) => { if (i >= 0 && i < GN && group[i] === id && !taken[i] && key[i] === key[top]) { taken[i] = 1; region[i] = n; core[i] = from; queue.push(i); } };
    grab(top, top);
    for (let k = 0; k < queue.length; k++) { const i = queue[k]!; for (const j of [i + 1, i - 1, i + GW, i - GW]) if (depth[j]! >= cut) grab(j, j); }
    const b: Blob = { id: n, x: 0, y: 0, r, area: 0, round: true, key: key[top] === 255 ? 0 : key[top]!, x0: 99, y0: 99, x1: -99, y1: -99 };
    for (let k = 0; k < queue.length; k++) {
      const i = queue[k]!, c = core[i]!, x = c % GW, y = (c - x) / GW;
      b.x += cx(i); b.y += cy(i);
      b.x0 = Math.min(b.x0, cx(i)); b.x1 = Math.max(b.x1, cx(i)); b.y0 = Math.min(b.y0, cy(i)); b.y1 = Math.max(b.y1, cy(i));
      for (let q = 0; q < 8; q++) { const j = i + NX[q]! + NY[q]! * GW, jx = j % GW; if ((jx - x) ** 2 + ((j - jx) / GW - y) ** 2 <= grow2) grab(j, c); }
    }
    b.x /= queue.length; b.y /= queue.length; b.area = queue.length * PIXEL;
    b.round = b.area < 3.4 * Math.PI * r * r;
    if (!slim && (b.round || r > 0.6 * rMax) && b.area > 0.025 * area) { blobs.push(b); continue; }
    for (const i of queue) region[i] = 0;
    if (b.key && b.area > 0.02 * area) tubes.push({ b, px: [...queue] });
  }
  // A slim body between two like wings is still the body.
  const wing = blobs[0] && blobs.reduce((a, b) => (b.area > a.area ? b : a));
  const flanked = (b: Blob) => wing !== undefined && blobs.some((q) => q !== b && b.area * 1.35 < Math.min(wing.area, q.area) && mirrored(wing, q, b.x) && Math.abs(b.x - wing.x) < b.r + 1.6 * wing.r);
  for (const t of tubes) if (flanked(t.b)) { blobs.push(t.b); for (const i of t.px) region[i] = t.b.id; }
  for (const b of blobs) b.core = flanked(b);
  fuse(region, blobs);
  petals(region, blobs);
  return { region, blobs, depth };
}

/** Two alike masses, one on each side of x. */
export const mirrored = (a: Blob, b: Blob, x: number): boolean =>
  (a.x - x) * (b.x - x) < 0 && Math.abs(a.y - b.y) < 0.5 * (a.r + b.r) + 0.2 && a.area > 0.5 * b.area && a.area < 2 * b.area && Math.abs(a.x + b.x - 2 * x) < 0.5 * Math.abs(a.x - b.x);

/** Masses that share a long border (a roof on a house, fur on a belly) are one mass. */
function fuse(region: Int32Array, blobs: Blob[]): void {
  const byId = new Map(blobs.map((b) => [b.id, b]));
  // Border length seen across a hair's breadth, and across a line.
  const border = new Map<number, { near: number; far: number }>();
  const touch = (a: number, b: number, near: number, far: number) => {
    if (!b || a === b) return;
    const k = Math.min(a, b) * 64 + Math.max(a, b), e = border.get(k) ?? { near: 0, far: 0 };
    e.near += near; e.far += far;
    border.set(k, e);
  };
  if (blobs.length > 1) for (let i = 0; i < GN - 5 * GW; i++) {
    const a = region[i]!;
    if (!a) continue;
    touch(a, region[i + 2]!, 0.5 / PPT, 0); touch(a, region[i + 2 * GW]!, 0.5 / PPT, 0);
    touch(a, region[i + 5]!, 0, 0.2 / PPT); touch(a, region[i + 5 * GW]!, 0, 0.2 / PPT);
  }
  for (const [k, { near, far }] of [...border].sort((p, q) => q[1].far - p[1].far || p[0] - q[0])) {
    let a = byId.get(k >> 6), b = byId.get(k & 63);
    if (!a || !b || a === b || a.key === b.key || a.core || b.core) continue;
    if (a.area < b.area) [a, b] = [b, a];
    // A flat roof as wide as the walls below it has less of a border, but is no head.
    const roof = Math.abs(b.x - a.x) < 0.2 * (a.x1 - a.x0) && b.y < a.y && b.x1 - b.x0 > 0.75 * (a.x1 - a.x0) && b.y1 - b.y0 < 0.75 * (b.x1 - b.x0) && far > 1.5 * b.r;
    if (!roof && (near < 3.6 * b.r || (a.key && b.key))) continue;
    const n = a.area + b.area;
    a.x = (a.x * a.area + b.x * b.area) / n; a.y = (a.y * a.area + b.y * b.area) / n; a.area = n; a.r = Math.max(a.r, b.r);
    a.x0 = Math.min(a.x0, b.x0); a.x1 = Math.max(a.x1, b.x1); a.y0 = Math.min(a.y0, b.y0); a.y1 = Math.max(a.y1, b.y1);
    for (let i = 0; i < GN; i++) if (region[i] === b.id) region[i] = a.id;
    byId.set(b.id, a);
    blobs.splice(blobs.indexOf(b), 1);
  }
}

/** Five or more like masses in a ring are a flower head, with or without a middle: one mass. */
function petals(region: Int32Array, blobs: Blob[]): void {
  if (blobs.length < 5) return;
  const usual = blobs.map((b) => b.area).sort((a, b) => a - b)[blobs.length >> 1] ?? 0;
  let like = blobs.filter((b) => b.area > 0.4 * usual && b.area < 2.5 * usual), x = 0, y = 0, far = 0;
  const away = (b: Blob) => Math.hypot(b.x - x, b.y - y);
  // A leaf on the stem looks like a petal too; whatever lies far off the ring is dropped.
  for (;;) {
    x = 0; y = 0;
    for (const b of like) { x += b.x / like.length; y += b.y / like.length; }
    far = like.reduce((s, b) => s + away(b) / like.length, 0);
    const odd = like.reduce((a, b) => (away(b) > away(a) ? b : a), like[0] ?? blobs[0]!);
    if (like.length <= 5 || away(odd) < 1.5 * far) break;
    like = like.filter((b) => b !== odd);
  }
  const ring = like.filter((b) => away(b) > 0.6 * far && away(b) < 1.5 * far);
  // Limbs round a big belly are no petals.
  if (blobs.some((b) => b.area > 2.5 * usual && away(b) < far)) return;
  if (ring.length < 5 || like.length - ring.length > 1 || ring.some((b) => away(b) > 5 * b.r)) return;
  const all = blobs.filter((b) => away(b) < 1.5 * far), hub = all[0]!, ids = new Set(all.map((b) => b.id));
  const area = all.reduce((s, b) => s + b.area, 0);
  for (const b of all) { hub.x0 = Math.min(hub.x0, b.x0); hub.x1 = Math.max(hub.x1, b.x1); hub.y0 = Math.min(hub.y0, b.y0); hub.y1 = Math.max(hub.y1, b.y1); }
  hub.x = x; hub.y = y; hub.area = area; hub.r = Math.sqrt(area / Math.PI); hub.round = true;
  for (let i = 0; i < GN; i++) if (ids.has(region[i]!) || (region[i] === 0 && Math.hypot(cx(i) - x, cy(i) - y) < far)) region[i] = hub.id;
  for (let k = blobs.length - 1; k >= 0; k--) if (blobs[k] !== hub && ids.has(blobs[k]!.id)) blobs.splice(k, 1);
}

type Spot = Eye & { closed: boolean; pupil: boolean; /** In a head whose outline was never closed. */ open: boolean; high: number };

/** Is there a line on at least three of its four sides? */
function hemmedIn(depth: Float32Array, x: number, y: number, r: number): boolean {
  let hits = 0;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) for (let s = r; s < r + 1.4; s += 0.05) if (depth[pixelAt(x + dx * s, y + dy * s)]! > 0) { hits++; break; }
  return hits >= 3;
}

function spots(lines: Line[], depth: Float32Array): Spot[] {
  const out: Spot[] = [];
  for (const l of lines) {
    if (!l.pen) continue;
    const w = l.x1 - l.x0, h = l.y1 - l.y0, size = Math.max(w, h), pr = l.pts[0]!.r;
    if (size > 2.1) continue;
    const longest = size - 2 * pr, flat = Math.min(w, h) - 2 * pr;
    const closed = l.loop > 0.35 * w * h - 0.02 && l.loop > 0.02 && Math.min(w, h) > 0.5 * size;
    const dot = !closed && size < 0.75 && (longest < 0.22 || flat > 0.45 * longest);
    if (!closed && !dot) continue;
    const x = (l.x0 + l.x1) / 2, y = (l.y0 + l.y1) / 2;
    const deep = depth[pixelAt(x, y)]! >= size / 2 + 0.03;
    if (!deep && (closed || !hemmedIn(depth, x, y, size / 2 + 0.05))) continue;
    out.push({ x, y, r: (w + h) / 4, closed, pupil: false, open: !deep, high: 0 });
  }
  // A pupil belongs to its circle.
  out.sort((a, b) => b.r - a.r || a.x - b.x);
  const kept: Spot[] = [];
  for (const s of out) {
    const host = kept.find((k) => Math.hypot(k.x - s.x, k.y - s.y) < Math.max(k.r, s.r) * 0.95);
    if (!host) kept.push(s); else if (host.closed) host.pupil = true;
  }
  return kept.filter((s) => s.pupil || s.r < 0.69);
}

/** A drawing of nothing but eyes: every line is a ring around a dot, or that dot. */
function onlyEyes(lines: Line[]): Eye[] {
  const pens = lines.filter((l) => l.pen), rings = pens.filter((l) => l.loop > 0.1 && l.loop < 4);
  const eye = (l: Line): Eye => ({ x: (l.x0 + l.x1) / 2, y: (l.y0 + l.y1) / 2, r: (l.x1 - l.x0 + l.y1 - l.y0) / 4 });
  const eyes = rings.map(eye);
  const rest = pens.filter((l) => !rings.includes(l)).map(eye);
  const dotIn = (e: Eye) => rest.some((d) => d.r < 0.7 * e.r && Math.hypot(d.x - e.x, d.y - e.y) < 0.5 * e.r);
  if (rings.length < 2 || rings.length > 3 || !eyes.every(dotIn)) return [];
  return rest.every((d) => eyes.some((e) => Math.hypot(d.x - e.x, d.y - e.y) < e.r)) ? eyes : [];
}

/** Small closed or filled shapes inside the body, preferably two alike, side by side and high up. */
export function findEyes(lines: Line[], depth: Float32Array, y0: number, y1: number): { eyes: Eye[]; /** Other dots, perhaps the eyes of a second head. */ dots: Eye[] } {
  const alone = onlyEyes(lines);
  if (alone.length) return { eyes: alone.sort((a, b) => a.x - b.x), dots: [] };
  const all = spots(lines, depth);
  // Four or more alike and scattered are a pattern, like the spots of a ladybird.
  const spotted = (s: Spot) => all.filter((o) => o.closed && s.closed && !o.pupil && Math.abs(o.r - s.r) < 0.35 * s.r).length >= 4;
  const pattern = all.filter(spotted);
  for (const s of pattern) all.splice(all.indexOf(s), 1);
  let best: Spot[] = [], top = -1;
  const offer = (s: Spot[], v: number) => { if (v > top + 1e-9) { top = v; best = s; } };
  for (const a of all) a.high = (y1 - a.y) / Math.max(0.3, y1 - y0);
  for (const a of all) {
    offer([a], 2.2 * a.high + (a.pupil ? 0.5 : 0) - (a.open ? 0.8 : 0));
    for (const b of all) {
      if (b.x <= a.x) continue;
      const dx = b.x - a.x, dy = Math.abs(b.y - a.y), alike = Math.min(a.r, b.r) / Math.max(a.r, b.r);
      if (alike < 0.45 || dy > 0.8 * dx || dx > 9 * (a.r + b.r) + 0.4) continue;
      offer([a, b], 1.1 * (a.high + b.high) + 0.2 + 0.3 * alike - 0.25 * (dy / dx) + (a.pupil || b.pupil ? 0.5 : 0) - (a.open || b.open ? 0.8 : 0));
    }
  }
  if (best.length === 2) {
    const [a, b] = best as [Spot, Spot], r = Math.max(a.r, b.r), y = (a.y + b.y) / 2;
    for (const c of all) if (!best.includes(c) && Math.abs(c.y - y) < r && c.r > 0.6 * r && c.r < 1.5 * r && Math.min(Math.abs(c.x - a.x), Math.abs(c.x - b.x)) < 1.6 * (b.x - a.x)) best.push(c);
  }
  const plain = (l: Spot[]) => l.map(({ x, y, r }) => ({ x, y, r })).sort((a, b) => a.x - b.x || a.y - b.y);
  return { eyes: plain(best), dots: plain(all.filter((s) => !best.includes(s) && !s.closed)) };
}


export type Flap = { mask: Uint8Array; area: number; pts: Pt[]; x: number; y: number };

/** Shapes drawn on the body, big enough to be a folded wing. Open U-shapes count as closed across their mouth. */
export function innerShapes(lines: Line[], depth: Float32Array): Flap[] {
  const out: Flap[] = [];
  for (const l of lines) {
    const a = l.pts[0]!, b = l.pts[l.pts.length - 1]!;
    if (!l.pen || l.len < 1.2 || (!l.loop && Math.hypot(a.x - b.x, a.y - b.y) > 0.6 * l.len)) continue;
    if (l.pts.filter((p) => depth[pixelAt(p.x, p.y)]! > p.r + 0.12).length < 0.75 * l.pts.length) continue;
    const mask = loopMask(l);
    let n = 0, x = 0, y = 0;
    for (let i = 0; i < GN; i++) if (mask[i]) { n++; x += cx(i); y += cy(i); }
    out.push({ mask, area: n * PIXEL, pts: l.pts, x: x / n, y: y / n });
  }
  return out.sort((a, b) => b.area - a.area);
}
