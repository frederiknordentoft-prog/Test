// Parts -> bones, limbs and how strongly each skeleton node follows each bone.
import type { Bone, InkId, Limb, LimbKind } from '../core/types';
import type { Anatomy, Part } from './anatomy';
import type { Line } from './silhouette';
import type { Node } from './skeleton';

/** Upper bound on rig.bones.length. */
export const MAX_BONES = 48;

type Pt = { x: number; y: number };
/** Joint positions along the part: joints[k] is where bone k starts, the last entry is the tip. */
type Chain = { first: number; joints: number[] };
export type Skin = { /** Adds the weights of a skeleton node (and the body pixel it was found from) into row. */ weigh: (node: number, pixel: number, row: Float32Array, base: number) => void; root: number };

const RANK: Record<LimbKind, number> = { head: 0, leg: 1, wing: 2, tail: 3, arm: 4, horn: 5 };

const point = (nodes: Node[], p: Part, s: number): Pt => {
  // Averaged a little, so joints sit on the line and not on its pixels.
  let x = 0, y = 0, w = 0;
  for (let k = 0; k < p.path.length; k++) {
    const v = 0.16 - Math.abs(p.at[k]! - s);
    if (v > 0) { x += nodes[p.path[k]!]!.x * v; y += nodes[p.path[k]!]!.y * v; w += v; }
  }
  if (w) return { x: x / w, y: y / w };
  const n = nodes[p.path[p.at.findIndex((a) => a >= s)] ?? p.path[p.path.length - 1]!]!;
  return { x: n.x, y: n.y };
};

/** Fat limbs end in a flat foot; the centre line runs off into one of its corners. Gives the middle of the end instead. */
function bluntEnd(nodes: Node[], p: Part): { s: number; tip: Pt } | null {
  const rs = p.path.map((k) => nodes[k]!.r).sort((a, b) => a - b), mid = rs[rs.length >> 1]!;
  let k = p.path.length - 1;
  while (k > 0 && nodes[p.path[k]!]!.r < 0.85 * mid) k--;
  const s = p.at[k]!, r = nodes[p.path[k]!]!.r;
  if (mid < 0.2 || p.len - s > 2.2 * r || s < 0.4 * p.len) return null;
  const a = point(nodes, p, Math.max(0, s - 1.5 * r)), b = point(nodes, p, s), l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  return { s, tip: { x: b.x + ((b.x - a.x) / l) * r, y: b.y + ((b.y - a.y) / l) * r } };
}

/** Where the leg meets the ground: the ankle, when the foot was drawn as a line along the floor. */
function ankle(nodes: Node[], p: Part): number {
  const n = p.path.length, half = nodes[p.path[n >> 1]!]!, e = nodes[p.path[n - 1]!]!, dx = e.x - half.x, dy = e.y - half.y, l = Math.hypot(dx, dy) || 1;
  let best = 0.1, at = -1;
  for (let k = Math.floor(0.6 * n); k < n; k++) { const q = nodes[p.path[k]!]!, d = Math.abs((q.x - half.x) * dy - (q.y - half.y) * dx) / l; if (d > best) { best = d; at = k; } }
  if (at < 0) return p.len;
  const q = nodes[p.path[at]!]!;
  return p.len - p.at[at]! > 0.22 && Math.abs(e.x - q.x) > 1.2 * Math.abs(e.y - q.y) ? p.at[at]! : p.len;
}

function knee(nodes: Node[], p: Part, end: number): number {
  const a = point(nodes, p, 0), b = point(nodes, p, end), dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1;
  let best = 0.08 * end, at = 0.5 * end;
  for (let k = 0; k < p.path.length; k++) {
    if (p.at[k]! < 0.25 * end || p.at[k]! > 0.75 * end) continue;
    const n = nodes[p.path[k]!]!, d = Math.abs((n.x - a.x) * dy - (n.y - a.y) * dx) / l;
    if (d > best) { best = d; at = p.at[k]!; }
  }
  return at;
}

const even = (from: number, to: number, n: number) => Array.from({ length: n }, (_, k) => from + ((to - from) * k) / n);

function jointsOf(nodes: Node[], p: Part, worm: boolean): number[] {
  const L = p.len;
  if (worm) return [...even(0, L, Math.max(2, Math.min(8, Math.round(L / 0.9)))), L];
  if (p.kind === 'leg') { const e = ankle(nodes, p); return [0, knee(nodes, p, e), e]; }
  if (p.kind === 'head' && p.blob) {
    const k = p.path.findIndex((n) => Math.hypot(nodes[n]!.x - p.blob!.x, nodes[n]!.y - p.blob!.y) < Math.max(1.15 * p.blob!.r, nodes[n]!.r));
    const neck = k < 0 ? 0 : Math.min(p.at[k]!, 0.9 * L);
    return neck < 0.3 ? [0, L] : [...even(0, neck, Math.max(1, Math.min(3, Math.round(neck / 0.9)))), neck, L];
  }
  const n = p.kind === 'tail' ? Math.max(2, Math.min(4, Math.round(L / 0.7))) : p.kind === 'wing' ? (L < 0.9 ? 2 : 3) : p.kind === 'horn' ? (L < 0.8 ? 1 : 2) : L < 2.5 ? 2 : 3;
  return [...even(0, L, n), L];
}

const smooth01 = (t: number) => { const c = Math.max(0, Math.min(1, t)); return c * c * (3 - 2 * c); };

function tipInk(lines: Line[], x: number, y: number): InkId {
  let best = Infinity, ink: InkId = 'ink';
  for (const l of lines) if (l.pen) for (const p of l.pts) { const d = Math.hypot(p.x - x, p.y - y) - p.r; if (d < best - 1e-6) { best = d; ink = l.ink; } }
  return ink;
}

/** Appends one body (torso bone and limbs) to bones and limbs. */
export function addBody(nodes: Node[], a: Anatomy, inTorso: (pixel: number) => boolean, parent: number, lines: Line[], bones: Bone[], limbs: Limb[]): Skin {
  const root = bones.length;
  bones.push({ id: root, parent, x: a.torso.x, y: a.torso.y, len: 0, angle: 0 });
  const worm = a.locomotion === 'slither' && a.parts.length === 2 && !a.parts.some((p) => p.blob);
  const chains = new Map<Part, Chain>();
  const depth = (p: Part): number => (p.parent ? 1 + depth(p.parent) : 0);
  const order = [...a.parts].sort((p, q) => depth(p) - depth(q) || RANK[p.kind] - RANK[q.kind] || q.len - p.len);
  for (const p of order) {
    const joints = jointsOf(nodes, p, worm), up = p.parent ? chains.get(p.parent) : undefined;
    if ((p.parent && !up) || bones.length + joints.length - 1 > MAX_BONES) continue;
    const first = bones.length;
    let prev = root;
    if (up) { prev = up.first; for (let k = 1; k < up.joints.length - 1; k++) if (up.joints[k]! <= p.parentAt) prev = up.first + k; }
    const end = joints.length - 1, blunt = p.kind === 'leg' || p.kind === 'arm' ? bluntEnd(nodes, p) : null;
    if (blunt && p.kind === 'leg') joints[1] = 0.5 * blunt.s;
    const pts = joints.map((s) => point(nodes, p, s)), tip = nodes[p.path[p.path.length - 1]!]!;
    if (blunt) pts[end] = blunt.tip; else if (joints[end]! >= p.len) pts[end] = { x: tip.x, y: tip.y };
    if (p.kind === 'head' && p.blob) {
      // The head bone runs from the neck through the middle of the head to its far side.
      const b = p.blob, s = pts[end - 1]!, dx = b.x - s.x, dy = b.y - s.y, l = Math.hypot(dx, dy);
      if (l > 0.1) pts[end] = { x: b.x + (dx / l) * b.r, y: b.y + (dy / l) * b.r };
    }
    const ids: number[] = [];
    for (let k = 0; k < end; k++) {
      const s = pts[k]!, e = pts[k + 1]!;
      ids.push(first + k);
      bones.push({ id: first + k, parent: k ? first + k - 1 : prev, x: s.x, y: s.y, len: Math.hypot(e.x - s.x, e.y - s.y), angle: Math.atan2(e.y - s.y, e.x - s.x) });
    }
    chains.set(p, { first, joints });
    limbs.push({ kind: p.kind, bones: ids, length: joints[end]!, area: p.area, tipInk: tipInk(lines, pts[end]!.x, pts[end]!.y), confidence: p.confidence, root: pts[0]!, tip: pts[end]! });
  }
  const fold = a.fold, wing = bones.length;
  if (fold && wing < MAX_BONES) {
    const { root: s, tip: e } = fold, len = Math.hypot(e.x - s.x, e.y - s.y);
    bones.push({ id: wing, parent: root, x: s.x, y: s.y, len, angle: Math.atan2(e.y - s.y, e.x - s.x) });
    limbs.push({ kind: 'wing', bones: [wing], length: len, area: fold.area, tipInk: tipInk(lines, e.x, e.y), confidence: 0.4, root: s, tip: e });
  }
  const weigh: Skin['weigh'] = (node, pixel, row, base) => {
    if (fold?.mask[pixel]) { row[base + wing]! += 1; return; }
    if (inTorso(pixel)) { row[base + root]! += 1; return; }
    let p = a.partOf[node] ?? null, s = a.along[node]!;
    while (p && !chains.has(p)) { s = p.parentAt; p = p.parent; }
    const c = p && chains.get(p);
    if (!c || !p) { row[base + root]! += 1; return; }
    const n = c.joints.length - 1, r = Math.max(0.12, Math.min(0.5, nodes[node]!.r));
    let k = 0;
    while (k < n - 1 && s >= c.joints[k + 1]!) k++;
    const lo = c.joints[k]!, hi = c.joints[k + 1]!, band = Math.min(1.3 * r, 0.45 * (hi - lo));
    const before = s - lo < band ? 0.5 * (1 - smooth01((s - lo) / band)) : 0, after = k < n - 1 && hi - s < band ? 0.5 * (1 - smooth01((hi - s) / band)) : 0;
    row[base + c.first + k]! += 1 - before - after;
    if (before) row[base + (k ? c.first + k - 1 : bones[c.first]!.parent)]! += before;
    if (after) row[base + c.first + k + 1]! += after;
  };
  return { weigh, root };
}
