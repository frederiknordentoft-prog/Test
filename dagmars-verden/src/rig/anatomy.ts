// From centre lines and masses to a creature: which part is the torso, and what is every other part for?
import type { LimbKind, Locomotion } from '../core/types';
import { GN, PPT, cx, pixelAt } from './grid';
import type { Pt } from './silhouette';
import { mirrored, type Blob, type Eye, type Flap } from './parts';
import type { Skeleton } from './skeleton';

export type Part = {
  kind: LimbKind; confidence: number;
  /** Skeleton nodes from attachment to tip. */
  path: number[];
  /** Path length up to each node. */
  at: number[]; len: number;
  area: number; /** Typical half thickness. */ girth: number;
  parent: Part | null; /** Where along the parent it sits. */ parentAt: number;
  blob: Blob | null; eyes: boolean;
};
/** A wing drawn on the body itself. It moves the skin around it, so it must be flapped gently. */
export type Fold = Flap & { root: Pt; tip: Pt };
export type Torso = { x: number; y: number; r: number; x0: number; y0: number; x1: number; y1: number };
export type Anatomy = {
  torso: Torso; parts: Part[]; facing: -1 | 1; locomotion: Locomotion;
  /** Per skeleton node: the part that moves it (null = torso), and how far along it sits. */
  partOf: (Part | null)[]; along: Float32Array;
  fold: Fold | null;
  /** Region label of the torso mass, 0 for line figures. */
  mass: number;
};
type Box = { x0: number; y0: number; x1: number; y1: number };
export type Input = { inner: Flap[]; skel: Skeleton; region: Int32Array; blobs: Blob[]; /** Grows when a second head is found. */ eyes: Eye[]; dots: Eye[]; box: Box; /** Visible pixels. */ solid: Uint8Array; /** Half thickness of an ordinary line. */ line: number; ownerOf: (x: number, y: number) => number };

const PIXEL = 1 / (PPT * PPT);

/** The tree seen from one set of nodes. */
type View = { prev: Int32Array; order: number[]; walk: Float32Array };

class Reader {
  readonly n; readonly h; readonly w; readonly size;
  readonly blobOf: Int32Array;
  readonly areaOf: Float32Array;
  readonly dead: Uint8Array; readonly heir: Int32Array;
  constructor(readonly i: Input) {
    this.n = i.skel.nodes.length;
    this.w = i.box.x1 - i.box.x0; this.h = i.box.y1 - i.box.y0; this.size = Math.max(this.w, this.h);
    this.blobOf = Int32Array.from(i.skel.nodes, (n) => i.region[n.px]!);
    this.areaOf = new Float32Array(this.n);
    this.measure(-1);
    this.dead = new Uint8Array(this.n); this.heir = Int32Array.from({ length: this.n }, (_, k) => k);
    this.prune();
  }
  /** Visible area per node. Pixels of the torso mass count for no limb. */
  measure(torso: number) {
    const { skel, solid, region } = this.i;
    this.areaOf.fill(0);
    for (let p = 0; p < GN; p++) { const o = skel.owner[p]!; if (o >= 0 && solid[p] && region[p] !== torso) this.areaOf[o]! += PIXEL; }
  }
  node(k: number) { return this.i.skel.nodes[k]!; }
  next(k: number) { return this.node(k).next.filter((j) => !this.dead[j]); }
  blob(id: number) { return this.i.blobs.find((b) => b.id === id) ?? null; }

  /** From a leaf inwards to the first fork or mass. */
  twig(leaf: number): { nodes: number[]; end: number; len: number } {
    const nodes = [leaf];
    let prev = -1, k = leaf, len = 0;
    for (;;) {
      const on = this.next(k).filter((j) => j !== prev);
      if (on.length !== 1) return { nodes, end: k, len };
      prev = k; k = on[0]!;
      len += this.gap(prev, k);
      if (this.next(k).length > 2 || (this.blobOf[k] && !this.blobOf[leaf])) return { nodes, end: k, len };
      nodes.push(k);
    }
  }
  gap(a: number, b: number) { const p = this.node(a), q = this.node(b); return Math.hypot(p.x - q.x, p.y - q.y); }
  leaves() { const out: number[] = []; for (let k = 0; k < this.n; k++) if (!this.dead[k] && this.next(k).length === 1) out.push(k); return out; }

  /** Fingers, toes and stray ticks at the end of a line are part of that line. */
  private prune() {
    const max = Math.min(0.8, 0.11 * this.size);
    for (;;) {
      let pick: { nodes: number[]; end: number; len: number } | null = null;
      for (const leaf of this.leaves()) {
        const t = this.twig(leaf);
        if (this.blobOf[t.end] || this.blobOf[leaf] || this.next(t.end).length < 3 || t.len > max || t.len > 0.35 * this.trunk(t.end)) continue;
        if (!pick || t.len < pick.len) pick = t;
      }
      if (!pick) return;
      for (const k of pick.nodes) { this.dead[k] = 1; this.heir[k] = pick.end; }
    }
  }
  /** Length of the longest stretch that leaves fork k. */
  private trunk(k: number): number {
    let best = 0;
    for (const start of this.next(k)) {
      let prev = k, at = start, len = this.gap(k, start);
      while (this.next(at).length === 2 && !this.blobOf[at]) { const on = this.next(at).find((j) => j !== prev)!; prev = at; at = on; len += this.gap(prev, at); }
      best = Math.max(best, len);
    }
    return best;
  }
  root(k: number): number { while (this.dead[k]) k = this.heir[k]!; return k; }

  view(from: number[]): View {
    const prev = new Int32Array(this.n).fill(-2), walk = new Float32Array(this.n), order: number[] = [];
    for (const k of from) { prev[k] = -1; order.push(k); }
    for (let q = 0; q < order.length; q++) for (const j of this.next(order[q]!)) if (prev[j] === -2) { prev[j] = order[q]!; walk[j] = walk[order[q]!]! + this.gap(order[q]!, j); order.push(j); }
    return { prev, order, walk };
  }
  /** Does the line from this leaf to the next fork wind round itself, like the shell of a snail? */
  private coiled(leaf: number): boolean {
    const { nodes } = this.twig(leaf), step = 5;
    let turn = 0;
    for (let k = 2 * step; k < nodes.length; k += step) {
      const a = this.node(nodes[k - 2 * step]!), b = this.node(nodes[k - step]!), c = this.node(nodes[k]!);
      const ux = b.x - a.x, uy = b.y - a.y, vx = c.x - b.x, vy = c.y - b.y;
      turn += Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
    }
    return Math.abs(turn) > 5;
  }
  /** The longest line through the whole body. A coil sits on top of it and is left out. */
  spine(): { nodes: number[]; len: number } {
    const leaves = this.leaves(), coils = new Set(leaves.filter((l) => this.coiled(l))), skip = leaves.length - coils.size >= 2;
    const far = (v: View) => v.order.reduce((a, b) => (v.walk[b]! > v.walk[a]! + 1e-6 && !(skip && (coils.has(b) || (!leaves.includes(b) && b !== v.order[0]))) ? b : a), v.order[0]!);
    const a = far(this.view([leaves.find((l) => !coils.has(l)) ?? this.root(0)])), v = this.view([a]), nodes: number[] = [];
    let k = far(v);
    const len = v.walk[k]!;
    while (k >= 0) { nodes.push(k); k = v.prev[k]!; }
    return { nodes, len };
  }
}

/** Does this line end look like a foot? Judged before anything is known about the torso. */
function footLike(r: Reader, leaf: number): { end: number; len: number; tip: number } | null {
  const t = r.twig(leaf), tip = r.node(leaf), b = r.i.box;
  if (r.blobOf[leaf] || tip.y + tip.r < b.y1 - 0.35 * r.h || t.len < 0.05 * r.size + 0.12) return null;
  let top = tip.y, fat = 0, sum = 0;
  for (const k of t.nodes) { top = Math.min(top, r.node(k).y); sum += r.node(k).r; }
  fat = r.node(t.nodes[t.nodes.length - 1]!).r;
  if (tip.y - top < 0.35 * t.len && tip.y - top < 0.3 * r.h) return null;
  // A corner tapers away from its base; a leg keeps its width.
  const mean = sum / t.nodes.length;
  if (t.len < 1.3 * fat || (t.len < 3 * fat && mean < 0.62 * fat)) return null;
  return { end: t.end, len: t.len, tip: tip.y };
}

type TorsoPick = { nodes: number[]; blob: Blob | null };

function hull(r: Reader, ends: number[]): number[] {
  const v = r.view([ends[0]!]), on = new Set<number>([ends[0]!]);
  for (const e of ends) for (let k = e; k >= 0 && !on.has(k); k = v.prev[k]!) on.add(k);
  return [...on];
}

/** A line figure's trunk: where the legs meet, and on up to the shoulders. */
function lineTrunk(r: Reader, ends: number[], legLen: number): number[] {
  const base = hull(r, ends);
  const v = r.view(base), inBase = new Set(base);
  let span = 0;
  for (const k of r.view([base[0]!]).order) if (inBase.has(k)) span = Math.max(span, Math.hypot(r.node(k).x - r.node(ends[0]!).x, r.node(k).y - r.node(ends[0]!).y));
  if (span > 0.5 * legLen) return base;
  // Follow the way up that carries the most.
  const load = new Float32Array(r.n);
  for (let q = v.order.length - 1; q >= 0; q--) { const k = v.order[q]!; load[k]! += r.areaOf[k]! * (r.node(k).y < r.node(base[0]!).y ? 1 : 0); if (v.prev[k]! >= 0) load[v.prev[k]!]! += load[k]!; }
  const path: number[] = [];
  let k = base.reduce((a, b) => (r.next(b).some((j) => !inBase.has(j) && load[j]! > 0.5 * load[a]!) ? b : a), base[0]!), shoulder = -1;
  for (;;) {
    let up = -1;
    for (const j of r.next(k)) if (v.prev[j] === k && (up < 0 || load[j]! > load[up]!)) up = j;
    if (up < 0 || r.blobOf[up]) break;
    path.push(up); k = up;
    if (r.next(k).length > 2) shoulder = path.length;
  }
  const keep = shoulder > 0 ? shoulder : Math.floor(path.length * 0.7);
  return [...base, ...path.slice(0, keep)];
}

function pickTorso(r: Reader): TorsoPick {
  const feet = r.leaves().map((l) => footLike(r, l)).filter((t) => t !== null);
  const onBlob = new Map<number, number>(), loose: number[] = [];
  let legLen = 0;
  for (const f of feet) { legLen += f.len / feet.length; const b = r.blob(r.blobOf[f.end]!); if (b && f.tip - b.y1 < 0.5 * f.len) continue; if (b) onBlob.set(b.id, (onBlob.get(b.id) ?? 0) + 1); else loose.push(f.end); }
  const nodesOf = (b: Blob) => { const out: number[] = []; for (let k = 0; k < r.n; k++) if (!r.dead[k] && r.blobOf[k] === b.id) out.push(k); return out; };
  const blobs = r.i.blobs.filter((b) => nodesOf(b).length > 0);
  if (loose.length >= 2 && loose.length >= Math.max(0, ...onBlob.values())) {
    const nodes = lineTrunk(r, loose, legLen), body = blobs.find((b) => b.area > 1 && nodes.filter((k) => r.blobOf[k] === b.id).length > 0.3 * nodes.length);
    return body ? { nodes: nodesOf(body), blob: body } : { nodes, blob: null };
  }
  const legs = (b: Blob) => onBlob.get(b.id) ?? 0;
  if (!blobs.length) return { nodes: [], blob: null };
  const biggest = blobs.reduce((a, b) => (b.area > a.area ? b : a));
  let best = blobs.reduce((a, b) => (legs(b) > legs(a) || (legs(b) === legs(a) && b.area > a.area) ? b : a));
  const core = blobs.find((b) => b.core);
  if (legs(best) < 2 && core) best = core;
  else if (legs(best) < 2) {
    best = biggest;
    // A big head on a smaller body: the body is what sits below.
    const seen = (b: Blob) => r.i.eyes.some((e) => e.x > b.x0 && e.x < b.x1 && e.y > b.y0 && e.y < b.y1);
    if (seen(best)) for (const b of blobs) if (b !== biggest && b.area > 0.35 * biggest.area && b.y > biggest.y + 0.7 * biggest.r && Math.abs(b.x - biggest.x) < biggest.r) { best = b; break; }
  }
  return { nodes: nodesOf(best), blob: best };
}

/** Everything that hangs off the torso, cut into parts with parts of their own. */
function grow(r: Reader, torso: number[], headBlob: Blob | null, partOf: (Part | null)[], along: Float32Array): Part[] {
  const v = r.view(torso), parts: Part[] = [], kids: number[][] = Array.from({ length: r.n }, () => []);
  for (const k of v.order) if (v.prev[k]! >= 0) kids[v.prev[k]!]!.push(k);
  // A stem with a leaf goes on down to the ground, not out into the leaf.
  const reach = new Float32Array(r.n), lowest = new Float32Array(r.n), floor = r.i.box.y1 - 0.12 * r.h;
  const eyeNodes = new Set(r.i.eyes.map((e) => r.root(r.i.ownerOf(e.x, e.y))));
  const hasEye = new Uint8Array(r.n), hasHead = new Uint8Array(r.n);
  for (let q = v.order.length - 1; q >= 0; q--) {
    const k = v.order[q]!, p = v.prev[k]!;
    reach[k] = Math.max(reach[k]!, v.walk[k]!); lowest[k] = Math.max(lowest[k]!, r.node(k).y);
    if (eyeNodes.has(k)) hasEye[k] = 1;
    if (headBlob && r.blobOf[k] === headBlob.id) hasHead[k] = 1;
    if (p >= 0) { reach[p] = Math.max(reach[p]!, reach[k]!); lowest[p] = Math.max(lowest[p]!, lowest[k]!); hasEye[p]! |= hasEye[k]!; hasHead[p]! |= hasHead[k]!; }
  }
  const absorb = (k: number, part: Part | null, s: number) => { partOf[k] = part; along[k] = s; for (const j of kids[k]!) absorb(j, part, s); };
  const leafOf = (k: number): number => { while (kids[k]!.length) k = kids[k]!.reduce((a, b) => (reach[b]! > reach[a]! + 1e-6 ? b : a)); return k; };
  const branch = (start: number, parent: Part | null, parentAt: number) => {
    const from = v.prev[start]!, path = [from, start], base = r.node(from).r;
    const head = !parent && hasHead[start] === 1;
    let k = start;
    for (;;) {
      const on = kids[k]!;
      if (!on.length) break;
      const go = on.reduce((a, b) => {
        const worth = (j: number) => (head ? hasHead[j]! * 100 : 0) + (reach[j]! - v.walk[k]!) * (lowest[j]! > floor ? 1.5 : 1);
        return worth(b) > worth(a) + 1e-6 ? b : a;
      });
      // A head ends where its mass ends; ears and horns grow from it.
      if (head && !hasHead[go]) break;
      path.push(go); k = go;
    }
    const girth = path.slice(1).map((j) => r.node(j).r).sort((a, b) => a - b)[(path.length - 1) >> 1]!;
    const at = [0];
    for (let q = 1; q < path.length; q++) at.push(at[q - 1]! + r.gap(path[q - 1]!, path[q]!));
    const len = at[at.length - 1]!;
    let blob: Blob | null = null;
    for (const j of path) { const b = r.blob(r.blobOf[j]!); if (b && !torso.includes(j) && (!blob || b.area > blob.area)) blob = b; }
    const part: Part = { kind: 'arm', confidence: 0.6, path, at, len, area: 0, girth, parent, parentAt, blob, eyes: hasEye[start] === 1 };
    // Corners and bumps of the torso are not limbs.
    const early = r.node(path[Math.floor(path.length * 0.35)]!).r, late = r.node(path[Math.floor(path.length * 0.6)]!).r, tip = r.node(path[path.length - 1]!);
    const low = tip.y > r.i.box.y1 - 0.4 * r.h ? 1.9 : 1.7;
    const own = blob !== null && r.blobOf[from] !== blob.id && blob.round && blob.key > 0 && len > 0.5 * blob.r && r.node(start).y > r.i.box.y1 - 0.5 * r.h;
    const bump = !head && !own && (len < 0.045 * r.size + 0.1 || (len < low * base && late < 0.72 * early && !parent));
    if (bump) { absorb(start, parent, parentAt); return; }
    parts.push(part);
    const on = new Set(path);
    for (let q = 1; q < path.length; q++) {
      const j = path[q]!;
      partOf[j] = part; along[j] = at[q]!;
      for (const c of kids[j]!) {
        if (on.has(c)) continue;
        // The two corners of a broad foot are one foot.
        const other = r.node(leafOf(c));
        if (!head && girth > 2 * r.i.line && Math.hypot(other.x - tip.x, other.y - tip.y) < 2.6 * girth) { absorb(c, part, at[q]!); continue; }
        const own = reach[c]! - v.walk[j]! - r.node(j).r;
        if (own > Math.max(0.18, 0.05 * r.size, head ? 0 : 1.1 * r.node(j).r) && (reach[c]! - v.walk[j]!) > (head ? 0 : 0.3 * len)) branch(c, part, at[q]!);
        else absorb(c, part, at[q]!);
      }
    }
  };
  const starts = torso.flatMap((k) => kids[k]!);
  // A head that leans on the body can be reached along two ways. It is still one head.
  const way = starts.filter((c) => hasHead[c]).sort((a, b) => reach[b]! - reach[a]! || a - b);
  for (const c of way.slice(0, 1)) branch(c, null, 0);
  const neck = parts[0];
  for (const c of way.slice(1)) absorb(c, neck ?? null, neck ? neck.len / 2 : 0);
  for (const c of starts) if (!hasHead[c]) branch(c, null, 0);
  for (let k = 0; k < r.n; k++) if (partOf[k]) partOf[k]!.area += r.areaOf[k]!;
  return parts;
}

/** Seen from above: one alike on each side of a long body. */
const planeWings = (a: Blob, b: Blob, t: Torso) =>
  t.x1 - t.x0 > 2 * (t.y1 - t.y0) && (a.y - t.y) * (b.y - t.y) < 0 && Math.abs(a.x - b.x) < a.r + b.r && a.area > 0.5 * b.area && a.area < 2 * b.area;

/** The roundest, highest mass beside the torso, or the one with the eyes. Mirrored pairs are wings, not heads. */
function pickHead(r: Reader, t: TorsoPick, torso: Torso): Blob | null {
  const others = r.i.blobs.filter((b) => b !== t.blob);
  let best: Blob | null = null, top = 0;
  for (const b of others) {
    const eyes = r.i.eyes.filter((e) => r.i.region[pixelAt(e.x, e.y)] === b.id).length;
    const twin = others.some((o) => o !== b && (mirrored(o, b, torso.x) || planeWings(o, b, torso)));
    const up = (torso.y - b.y) / Math.max(0.5, r.h), round = Math.min(1, (Math.PI * b.r * b.r) / b.area);
    if (!eyes && (twin || !b.round || up < -0.02 || r.i.eyes.length)) continue;
    const v = eyes * 10 + 0.3 + up + 0.5 * round + 0.15 * Math.min(1, b.area / (torso.r * torso.r * 3));
    if (v > top) { top = v; best = b; }
  }
  return best;
}

function torsoShape(r: Reader, t: TorsoPick): Torso {
  const b = t.blob;
  if (b) return { x: b.x, y: b.y, r: b.r, x0: b.x0, y0: b.y0, x1: b.x1, y1: b.y1 };
  const s = { x: 0, y: 0, r: 0, x0: 99, y0: 99, x1: -99, y1: -99 };
  for (const k of t.nodes) { const n = r.node(k); s.x0 = Math.min(s.x0, n.x - n.r); s.x1 = Math.max(s.x1, n.x + n.r); s.y0 = Math.min(s.y0, n.y - n.r); s.y1 = Math.max(s.y1, n.y + n.r); }
  const mx = (s.x0 + s.x1) / 2, my = (s.y0 + s.y1) / 2;
  const mid = t.nodes.reduce((a, k) => (Math.hypot(r.node(k).x - mx, r.node(k).y - my) < Math.hypot(r.node(a).x - mx, r.node(a).y - my) ? k : a), t.nodes[0]!);
  s.x = r.node(mid).x; s.y = r.node(mid).y; s.r = Math.max(r.node(mid).r, Math.max(s.x1 - s.x0, s.y1 - s.y0) / 2);
  return s;
}

function classify(r: Reader, torso: Torso, trunk: Blob | null, parts: Part[], head: Blob | null): -1 | 1 {
  const { box } = r.i;
  const hw = Math.max(0.3, (torso.x1 - torso.x0) / 2), hh = Math.max(0.3, (torso.y1 - torso.y0) / 2);
  const mx = (torso.x0 + torso.x1) / 2, my = (torso.y0 + torso.y1) / 2, tArea = Math.max(0.3, Math.PI * hw * hh);
  const a = (p: Part) => r.node(p.path[0]!), t = (p: Part) => r.node(p.path[p.path.length - 1]!);
  const headPart = parts.find((p) => !p.parent && p.blob !== null && p.blob === head) ?? parts.find((p) => !p.parent && p.eyes) ?? null;
  const facing = face(r, torso, headPart, head, parts);
  const legLike = (p: Part): number => {
    const s = a(p), e = t(p), top = Math.min(...p.path.map((k) => r.node(k).y));
    const low = e.y + e.r > box.y1 - 0.35 * r.h, down = (e.y - s.y) / p.len, ay = (s.y - my) / hh, wide = p.area / (p.len * p.len);
    if (wide > 1.25) return 0;
    const floor = e.y + e.r > box.y1 - 0.15 * r.h;
    if (low && (down > 0.25 || (e.y - top) / p.len > 0.35) && (ay > -0.35 || floor)) return 0.6 + 0.4 * Math.min(1, Math.max(0, down));
    if (down > 0.6 && ay > 0.1 && wide < 0.9 && e.y > box.y1 - 0.55 * r.h) return 0.55;
    return 0;
  };
  const mark = (p: Part, kind: LimbKind, c: number) => { p.kind = kind; p.confidence = Math.min(1, c); };
  if (headPart) mark(headPart, 'head', headPart.eyes ? 1 : 0.7);
  const rest = parts.filter((p) => p !== headPart);
  // A fan behind the body is a tail fin, however low it hangs.
  const fin = (p: Part) => !p.parent && p.blob !== null && (a(p).x - mx) * facing < -0.6 * hw && Math.abs(a(p).y - my) < 0.6 * hh;
  const forked = (p: Part) => !p.parent || p.parent.kind === 'head' || (p.parent.kind === 'leg' && p.parentAt < 0.35 * p.parent.len && p.len > 0.5 * p.parent.len);
  const pinned = (p: Part) => !p.parent && p.blob !== null && p.area > 0.5 * p.blob.area
    && r.i.blobs.some((b) => b !== p.blob && ((trunk?.core === true && mirrored(b, p.blob!, torso.x)) || (!r.i.eyes.length && planeWings(b, p.blob!, torso))));
  for (const p of rest) { const c = fin(p) ? 0 : legLike(p); if (pinned(p)) mark(p, 'wing', 0.9); else if (c && forked(p)) mark(p, 'leg', c); else p.confidence = 0; }
  const legs = () => rest.filter((p) => p.kind === 'leg' && p.confidence > 0);
  dropTail(legs(), a, t, mx, hw, my, hh, facing, mark);
  // Round feet stuck straight onto the belly, and the flippers that hang above them.
  if (legs().length < 2 || legs().some((p) => t(p).y < box.y1 - 0.2 * r.h)) {
    const feet = rest.filter((p) => !p.parent && p.blob !== null && t(p).y + t(p).r > box.y1 - 0.15 * r.h && (a(p).y - my) / hh > 0.25 && p.len < 1.3 * hh);
    if (feet.length >= 2) { for (const p of legs()) if (!feet.includes(p)) mark(p, 'arm', 0.6); for (const p of feet) mark(p, 'leg', 0.7); }
  }
  for (const p of legs()) if (p.parent?.kind === 'tail') mark(p, 'tail', 0.6);
  // Tufts between the legs are not legs.
  const lens = legs().map((p) => p.len).sort((p, q) => p - q), usual = lens[lens.length >> 1] ?? 0;
  for (const p of legs()) if (p.len < 0.5 * usual && t(p).y < box.y1 - 0.5 * usual) mark(p, 'horn', 0.4);
  if (lens.length === 1 && usual < 0.45 * torso.r) for (const p of legs()) mark(p, 'horn', 0.4);
  const many = rest.filter((p) => !p.parent && p.girth < 0.3 && p.area / (p.len * p.len) < 0.65);
  const mid = [...many].sort((p, q) => p.len - q.len)[many.length >> 1]?.len ?? 0;
  const alike = many.filter((p) => p.len > 0.55 * mid && (p.kind !== 'tail' || p.len < 1.3 * mid));
  const left = alike.filter((p) => a(p).x < mx).length, radial = Math.min(left, alike.length - left);
  if (legs().length < 2 ? radial >= 1 && alike.length >= 3 : radial >= 3) for (const p of alike) if (!((p.blob || radial < 3) && t(p).y < a(p).y - 0.2 * p.len)) mark(p, 'leg', Math.max(p.confidence, 0.6));
  // Hands that reach the floor while real legs stand below them are still hands.
  if (legs().length >= 4 && legs().length <= 4 && !trunk && hh > 2 * hw) { const up = legs().filter((p) => (a(p).y - my) / hh < -0.2); if (up.length === 2) for (const p of up) mark(p, 'arm', 0.6); }
  const total = tArea + parts.reduce((v, p) => v + p.area, 0);
  const profile = r.i.eyes.length > 0 && r.i.eyes.every((e) => (e.x - mx) * facing > 0.2 * hw);
  const undecided = rest.filter((p) => p.confidence === 0);
  for (const p of undecided) {
    const s = a(p), e = t(p), wide = p.area / (p.len * p.len), ax = (s.x - mx) / hw, ay = (s.y - my) / hh;
    if (p.parent) { mark(p, p.parent.kind === 'head' ? (p.girth < 0.3 && p.len > 0.8 && p.parentAt < 0.7 * p.parent.len && Math.abs(e.x - s.x) > 0.45 * p.len ? 'arm' : 'horn') : p.parent.kind === 'leg' || p.parent.kind === 'arm' ? 'arm' : p.parent.kind === 'tail' ? 'tail' : p.blob && p.blob !== p.parent.blob && p.area > 0.5 * p.blob.area ? 'wing' : 'horn', 0.6); continue; }
    const out = Math.abs(e.x - s.x) / p.len, small = p.area < 0.13 * tArea || p.len < 0.3 * hh;
    const behind = ax * facing < -0.65 && (e.x - s.x) * facing < 0;
    const twin = rest.some((q) => q !== p && !q.parent && q.kind !== 'leg' && (a(q).x - mx) * (s.x - mx) < 0 && Math.abs(a(q).y - s.y) < 0.8 * hh && q.area > 0.4 * p.area && q.area < 2.5 * p.area && q.girth > 0.5 * p.girth && q.girth < 2 * p.girth);
    const hangs = e.y - s.y > 0.3 * p.len && wide < 0.5;
    const broad = p.girth > 1.25 * r.i.line && !hangs && (twin ? p.area > 0.08 * tArea : p.area > 0.1 * total) && (wide > 0.3 || (p.area > 2 && wide > 0.15));
    const beak = profile && (e.x - mx) * facing > 0.9 * hw && (e.x - s.x) * facing > 0.5 * p.len && p.len < 1.6 * hh && p.area < 0.12 * tArea;
    const ear = p.area < 0.3 * tArea && e.y < s.y && r.i.eyes.some((q) => Math.hypot(q.x - s.x, q.y - s.y) < 0.18 * r.size + 0.3);
    const second = p.blob?.round ? r.i.dots.filter((q) => r.i.region[pixelAt(q.x, q.y)] === p.blob!.id) : [];
    if (second.length && second.length < 3 && r.i.eyes.length && r.node(p.path[Math.floor(p.path.length * 0.3)]!).r < 0.5 * p.blob!.r) { mark(p, 'head', 0.8); r.i.eyes.push(...second); }
    else if (beak) mark(p, 'horn', 0.7);
    else if (behind && !twin && Math.abs(ay) < 0.75 && out > 0.55) mark(p, 'tail', 0.8);
    else if (broad && ay < 0.45 && !(small && out < 0.7) && !(ear && !pinned(p))) mark(p, 'wing', 0.6 + 0.4 * Math.min(1, wide));
    else if (behind && !twin && ay < 0.9) mark(p, 'tail', 0.7);
    else if (e.y < s.y && ay < 0 && (p.len < 0.7 * hh || ear || (small && out < 0.6))) mark(p, 'horn', 0.6);
    else mark(p, 'arm', 0.6);
  }
  // Nothing has five wings. Those are petals or rays.
  const wings = parts.filter((p) => p.kind === 'wing' && !pinned(p));
  if (wings.length > 4) for (const p of wings) p.kind = 'horn';
  return facing;
}

/**
 * A "leg" that leaves the rump sideways and stops short of the floor is a hanging tail.
 * One odd leg at the very front, rooted high, is a trunk.
 */
function dropTail(legs: Part[], a: (p: Part) => { x: number; y: number }, t: (p: Part) => { x: number; y: number }, mx: number, hw: number, my: number, hh: number, facing: number, mark: (p: Part, k: LimbKind, c: number) => void) {
  if (legs.length < 3) return;
  const floor = legs.map((p) => t(p).y).sort((p, q) => p - q)[legs.length >> 1]!;
  for (const p of legs) {
    const s = a(p), e = t(p);
    const last = legs.every((q) => q === p || t(q).y < floor - 0.4 || (a(q).x - s.x) * facing > 0);
    if (last && (s.x - mx) * facing < -0.4 * hw && (s.y - my) / hh < 0.5 && Math.abs(e.x - s.x) > 0.35 * Math.abs(e.y - s.y) && (legs.length % 2 === 1 || e.y < floor - 0.4)) mark(p, 'tail', 0.7);
    else if (legs.length === 3 && ((s.x - mx) * facing > 0.7 * hw || p.parent) && s.y < Math.min(...legs.filter((q) => q !== p).map((q) => a(q).y)) - 0.3 * hh) mark(p, 'arm', 0.6);
  }
}

function face(r: Reader, torso: Torso, headPart: Part | null, head: Blob | null, parts: Part[]): -1 | 1 {
  const sign = (d: number, min: number): -1 | 0 | 1 => (d > min ? 1 : d < -min ? -1 : 0);
  const eyes = r.i.eyes, ex = eyes.length ? eyes.reduce((s, e) => s + e.x, 0) / eyes.length : 0;
  const mx = (torso.x0 + torso.x1) / 2, hw = (torso.x1 - torso.x0) / 2;
  const hx = head ? head.x : headPart ? r.node(headPart.path[headPart.path.length - 1]!).x : null;
  if (hx !== null) {
    const side = sign(hx - mx, 0.5 * Math.max(hw, 0.5)) || (eyes.length ? sign(ex - hx, 0.25 * (head?.r ?? 0.5)) : 0);
    if (side) return side;
  } else if (eyes.length) { const side = sign(ex - mx, 0.22 * hw); if (side) return side; }
  if (hx === null) {
    const side = parts.filter((p) => !p.parent && (p.girth < 0.3 || p.blob)).sort((p, q) => q.len - p.len)[0];
    const tip = side && r.node(side.path[side.path.length - 1]!), root = side && r.node(side.path[0]!);
    if (tip && root && Math.abs(tip.x - root.x) > Math.abs(tip.y - root.y) && Math.abs(root.x - mx) > 0.6 * hw) return root.x > mx ? -1 : 1;
  }
  return 1;
}

/** A house stands; a ball touches the ground in one spot. */
function flatBottom(i: Input): boolean {
  const w = i.box.x1 - i.box.x0, y = i.box.y1 - 0.06 * (i.box.y1 - i.box.y0);
  let x0 = 99, x1 = -99;
  for (let p = pixelAt(0, y); p < GN; p++) if (i.solid[p] && cx(p) > i.box.x0 && cx(p) < i.box.x1) { x0 = Math.min(x0, cx(p)); x1 = Math.max(x1, cx(p)); }
  return x1 - x0 > 0.65 * w;
}

/** One drawn-out body lying down, whose length carries nearly all of it, and no feet but its own ends. */
function isLong(r: Reader, s: { nodes: number[]; len: number }, area: number): boolean {
  const xs = s.nodes.map((k) => r.node(k).x), ys = s.nodes.map((k) => r.node(k).y), on = new Set(s.nodes);
  if ((s.len * s.len) / area < 5.5 || Math.max(...xs) - Math.min(...xs) < 0.9 * (Math.max(...ys) - Math.min(...ys))) return false;
  if (s.nodes.reduce((v, k) => v + r.areaOf[k]!, 0) < 0.55 * area) return false;
  if (r.i.eyes.some((e) => s.nodes.every((k) => Math.hypot(r.node(k).x - e.x, r.node(k).y - e.y) > 0.6 + r.node(k).r))) return false;
  // A face in the middle means a body with wings, not a worm.
  const ends = [r.node(s.nodes[0]!), r.node(s.nodes[s.nodes.length - 1]!)];
  if (r.i.eyes.length && r.i.eyes.every((e) => ends.every((n) => Math.hypot(n.x - e.x, n.y - e.y) > 0.36 * s.len))) return false;
  const feet = r.leaves().filter((l) => !on.has(l) && r.node(l).r < 1.6 * r.i.line && (footLike(r, l)?.len ?? 0) > 0.3);
  return feet.length < 2;
}

/** One line whose two ends stand on the ground: an arch walks. */
function isArch(r: Reader, s: { nodes: number[]; len: number }): boolean {
  const ys = s.nodes.map((k) => r.node(k).y), top = Math.min(...ys), m = ys.indexOf(top), low = r.i.box.y1 - 0.3 * r.h;
  if (ys[0]! < low || ys[ys.length - 1]! < low || r.h < 0.3 * r.w) return false;
  let back = 0, hi = ys[0]!;
  for (let k = 0; k <= m; k++) { hi = Math.min(hi, ys[k]!); back = Math.max(back, ys[k]! - hi); }
  hi = top;
  for (let k = m; k < ys.length; k++) { hi = Math.max(hi, ys[k]!); back = Math.max(back, hi - ys[k]!); }
  return back < 0.2 * r.h;
}

const nearestTo = (r: Reader, nodes: number[], len: number, s: number) => {
  let at = 0, best = 0;
  for (let k = 1; k < nodes.length; k++) { at += r.gap(nodes[k - 1]!, nodes[k]!); if (at <= s * len) best = k; }
  return best;
};

/** A long body without limbs: the spine is the creature. Front half = 'head', back half = 'tail'. */
function snake(r: Reader, s: { nodes: number[]; len: number }, partOf: (Part | null)[], along: Float32Array): { parts: Part[]; torso: Torso; facing: -1 | 1 } {
  let nodes = s.nodes;
  const first = r.node(nodes[0]!), last = r.node(nodes[nodes.length - 1]!);
  const thick = (from: number) => { let v = 0; const n = Math.max(1, nodes.length >> 2); for (let k = 0; k < n; k++) v += r.node(nodes[from ? nodes.length - 1 - k : k]!).r / n; return v; };
  const eyes = r.i.eyes, d = (n: { x: number; y: number }) => eyes.reduce((m, e) => Math.min(m, Math.hypot(e.x - n.x, e.y - n.y)), 99);
  const t0 = thick(0), t1 = thick(1);
  // Without eyes: the end that carries feelers, else the thicker one, else the one held higher, else the right one.
  const feelers = (n: { x: number; y: number }) => r.leaves().filter((l) => { const q = r.node(l); return Math.hypot(q.x - n.x, q.y - n.y) < 0.15 * s.len + 0.3; }).length;
  const f0 = feelers(first), f1 = feelers(last), up = last.y - first.y;
  const headFirst = eyes.length ? d(first) < d(last) : f0 !== f1 ? f0 > f1 : t0 > 1.3 * t1 ? true : t1 > 1.3 * t0 ? false : Math.abs(up) > 0.15 * s.len ? up > 0 : first.x > last.x;
  if (!headFirst) nodes = [...nodes].reverse();
  const m = nearestTo(r, nodes, s.len, 0.5), c = r.node(nodes[m]!);
  const torso: Torso = { x: c.x, y: c.y, r: c.r, x0: c.x - c.r, x1: c.x + c.r, y0: c.y - c.r, y1: c.y + c.r };
  const v = r.view([nodes[m]!]);
  const part = (kind: LimbKind, path: number[]): Part => {
    const at = [0];
    for (let q = 1; q < path.length; q++) at.push(at[q - 1]! + r.gap(path[q - 1]!, path[q]!));
    const p: Part = { kind, confidence: 0.9, path, at, len: at[at.length - 1]!, area: 0, girth: c.r, parent: null, parentAt: 0, blob: null, eyes: kind === 'head' && eyes.length > 0 };
    path.forEach((k, q) => { if (q) { partOf[k] = p; along[k] = at[q]!; } });
    return p;
  };
  const parts = [part('head', nodes.slice(0, m + 1).reverse()), part('tail', nodes.slice(m))];
  const on = new Set(nodes);
  for (const k of v.order) if (!on.has(k)) { const p = v.prev[k]!; partOf[k] = partOf[p]!; along[k] = along[p]!; }
  for (let k = 0; k < r.n; k++) if (partOf[k]) partOf[k]!.area += r.areaOf[k]!;
  return { parts, torso, facing: r.node(nodes[0]!).x >= r.node(nodes[nodes.length - 1]!).x ? 1 : -1 };
}

/** Two legs, no arms, no other wings, and a shape on the flank: a bird with its wing folded. */
function foldedWing(r: Reader, torso: Torso, parts: Part[], facing: number): Fold | null {
  const n = (k: LimbKind) => parts.filter((p) => p.kind === k).length;
  if (n('leg') !== 2 || n('wing') || n('arm') > 1) return null;
  const hw = (torso.x1 - torso.x0) / 2, area = Math.PI * hw * (torso.y1 - torso.y0) / 2, head = parts.some((p) => p.kind === 'head');
  const ex = r.i.eyes.reduce((s, e) => s + e.x / r.i.eyes.length, 0);
  const flap = r.i.inner.find((f) => !r.i.eyes.some((e) => Math.hypot(e.x - f.x, e.y - f.y) < e.r) && f.area > 0.08 * area && f.area < 0.6 * area && f.x > torso.x0 && f.x < torso.x1 && f.y > torso.y0 && f.y < torso.y1 && (head || (r.i.eyes.length > 0 && (ex - f.x) * facing > 0.25 * hw)));
  if (!flap) return null;
  const pick = (score: (p: Pt) => number) => { const p = flap.pts.reduce((a, b) => (score(b) > score(a) + 1e-9 ? b : a)); return { x: p.x, y: p.y }; };
  const root = pick((p) => p.x * facing - 0.5 * p.y);
  return { ...flap, root, tip: pick((p) => Math.hypot(p.x - root.x, p.y - root.y)) };
}

export function readAnatomy(i: Input, area: number): Anatomy {
  const r = new Reader(i);
  const partOf: (Part | null)[] = Array.from({ length: r.n }, () => null), along = new Float32Array(r.n);
  const s = r.spine();
  const done = (a: Omit<Anatomy, 'partOf' | 'along' | 'fold' | 'mass'>, fold: Fold | null = null, mass = 0): Anatomy => {
    for (let k = 0; k < r.n; k++) if (r.dead[k]) { const h = r.root(k); partOf[k] = partOf[h]!; along[k] = along[h]!; }
    return { ...a, partOf, along, fold, mass };
  };
  let pick = pickTorso(r);
  const arch = !pick.blob && !pick.nodes.length && isArch(r, s);
  if (arch) pick = { nodes: s.nodes.slice(nearestTo(r, s.nodes, s.len, 0.36), nearestTo(r, s.nodes, s.len, 0.64) + 1), blob: null };
  if (pick.nodes.length) {
    const lies = !isArch(r, s) && isLong(r, s, area);
    if (pick.blob) r.measure(pick.blob.id);
    const torso = torsoShape(r, pick), head = pickHead(r, pick, torso);
    const parts = grow(r, pick.nodes, head, partOf, along);
    const facing = classify(r, torso, pick.blob, parts, head);
    if (arch) for (const p of parts) p.kind = 'leg';
    const legs = parts.filter((p) => p.kind === 'leg').length;
    const long = lies && !parts.some((p) => p.kind === 'wing' && p.path.filter((k) => s.nodes.includes(k)).length < 0.3 * p.path.length);
    r.measure(-1);
    if (!long) {
      const w = i.box.x1 - i.box.x0, h = i.box.y1 - i.box.y0, disc = area / (Math.PI / 4 * Math.max(w, h) ** 2);
      const loose = parts.filter((p) => p.len > 0.35 * torso.r).length;
      const locomotion: Locomotion = legs >= 2 ? 'legs' : legs === 0 && loose === 0 && disc > 0.7 && !flatBottom(i) ? 'roll' : 'hop';
      return done({ torso, parts, facing, locomotion }, foldedWing(r, torso, parts, facing), pick.blob?.id ?? 0);
    }
    partOf.fill(null); along.fill(0);
  }
  if (s.len < 0.7 || (s.len * s.len) / area < 4) {
    const n = r.node(s.nodes[s.nodes.length >> 1]!), b = i.box;
    return done({ torso: { x: n.x, y: n.y, r: n.r, ...b }, parts: [], facing: 1, locomotion: Math.min(r.w, r.h) > 0.7 * r.size ? 'roll' : 'hop' });
  }
  const worm = snake(r, s, partOf, along);
  return done({ ...worm, locomotion: r.h > 2.2 * r.w ? 'hop' : 'slither' });
}
