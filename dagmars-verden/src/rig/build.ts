// Drawing -> Rig. Pure, deterministic, never throws.
import { SHEET_H, SHEET_W, type Bone, type Drawing, type Limb, type Rig } from '../core/types';
import { readAnatomy, type Anatomy } from './anatomy';
import { addBody, type Skin } from './bones';
import { GH, GN, GW, PPT, cx, cy, nearest, pixelAt } from './grid';
import { buildMesh, softWeights, unstitch } from './mesh';
import { findEyes, innerShapes, lineRadius, masses } from './parts';
import { cleanLines, silhouette, type Line, type Silhouette } from './silhouette';
import { skeleton, type Node } from './skeleton';

export { MAX_BONES } from './bones';

type Box = { x0: number; y0: number; x1: number; y1: number };
type Body = { /** Mass labels per pixel. */ region: Int32Array | null; nodes: Node[]; owner: Int32Array; anatomy: Anatomy; eyes: Rig['eyes']; area: number };
const PIXEL = 1 / (PPT * PPT);

function readBody(s: Silhouette, id: number, depth: Float32Array, lines: Line[]): Body {
  const box = { x0: 99, y0: 99, x1: -99, y1: -99 };
  let area = 0, seed = -1;
  for (let i = 0; i < GN; i++) {
    if (s.group[i] !== id) continue;
    if (seed < 0 || depth[i]! > depth[seed]!) seed = i;
    if (!s.solid[i]) continue;
    area += PIXEL;
    const x = cx(i), y = cy(i), h = 0.5 / PPT;
    box.x0 = Math.min(box.x0, x - h); box.x1 = Math.max(box.x1, x + h); box.y0 = Math.min(box.y0, y - h); box.y1 = Math.max(box.y1, y + h);
  }
  const mine = lines.filter((l) => s.group[pixelAt(l.pts[0]!.x, l.pts[0]!.y)] === id);
  const size = Math.max(box.x1 - box.x0, box.y1 - box.y0);
  const { region, blobs, depth: thick } = masses(s.group, id, depth, mine), core = blobs.find((b) => b.core);
  if (core) { seed = -1; for (let i = 0; i < GN; i++) if (region[i] === core.id && (seed < 0 || thick[i]! > thick[seed]!)) seed = i; }
  const skel = skeleton(s.group, id, core ? thick : depth, region, seed, Math.max(0.1, Math.min(0.3, 0.05 * size)));
  const { eyes, dots } = findEyes(mine, depth, box.y0, box.y1);
  const anatomy = readAnatomy({ inner: innerShapes(mine, depth), skel, region, blobs, eyes, dots, box, solid: s.solid, line: lineRadius(mine), ownerOf: (x, y) => skel.owner[pixelAt(x, y)]! }, area);
  claim(region, skel.nodes, skel.owner, anatomy);
  return { region, nodes: skel.nodes, owner: skel.owner, anatomy, eyes, area };
}

/** The rim of a wing or a head belongs to it, even where another part (a feeler, say) runs closer. */
function claim(region: Int32Array, nodes: Node[], owner: Int32Array, a: Anatomy): void {
  const by = new Map(a.parts.filter((p) => p.blob && p.blob.id !== a.mass && (p.kind === 'wing' || p.kind === 'head')).map((p) => [p.blob!.id, p]));
  for (let i = 0; i < GN; i++) {
    const p = by.get(region[i]!), o = owner[i]!, now = p && o >= 0 ? a.partOf[o] : null;
    if (!p || o < 0 || now === p || now?.parent === p) continue;
    let best = Infinity;
    for (const k of p.path) { const d = Math.hypot(nodes[k]!.x - cx(i), nodes[k]!.y - cy(i)); if (d < best) { best = d; owner[i] = k; } }
  }
}

/** A part that floats along, or a body whose reading failed: one bone, no limbs. */
function rigid(s: Silhouette, id: number, depth: Float32Array): Body {
  let x = 0, y = 0, n = 0, r = 0;
  const owner = new Int32Array(GN).fill(-1);
  for (let i = 0; i < GN; i++) if (s.group[i] === id) { x += cx(i); y += cy(i); n++; r = Math.max(r, depth[i]!); owner[i] = 0; }
  x /= n; y /= n;
  const torso = { x, y, r, x0: x - r, y0: y - r, x1: x + r, y1: y + r };
  return {
    region: null, nodes: [{ x, y, r, px: pixelAt(x, y), next: [] }], owner, eyes: [], area: n * PIXEL,
    anatomy: { torso, parts: [], facing: 1, locomotion: 'hop', partOf: [null], along: new Float32Array(1), fold: null, mass: 0 },
  };
}

const MAX_SATELLITES = 8;

/** Ground contacts in sheet x, and the height of the ground: the sole of the lowest foot. */
function stand(limbs: Limb[], s: Silhouette, how: Rig['locomotion'], box: Box): { xs: number[]; y: number } {
  if (how === 'legs') {
    const feet = limbs.filter((l) => l.kind === 'leg').map((l) => {
      let y = Math.floor(l.tip.y * PPT);
      const x = pixelAt(l.tip.x, 0);
      while (y > 0 && y < GH - 1 && s.solid[(y + 1) * GW + x]) y++;
      return { x: l.tip.x, y: (y + 1) / PPT, len: l.length };
    });
    const y = Math.min(box.y1, Math.max(...feet.map((f) => f.y)));
    return { xs: feet.filter((f) => f.y > y - Math.max(0.5, 0.35 * f.len)).map((f) => f.x), y };
  }
  if (how === 'slither') {
    const n = Math.max(3, Math.round((box.x1 - box.x0) / 1.2));
    return { xs: Array.from({ length: n }, (_, k) => box.x0 + 0.1 + ((box.x1 - box.x0 - 0.2) * k) / (n - 1)), y: box.y1 };
  }
  let x0 = 99, x1 = -99;
  for (let i = 0; i < GN; i++) if (s.solid[i] && cy(i) > box.y1 - 0.2 - 0.08 * (box.y1 - box.y0)) { x0 = Math.min(x0, cx(i)); x1 = Math.max(x1, cx(i)); }
  return { xs: how === 'hop' && x1 - x0 > 0.6 ? [x0 + 0.1, x1 - 0.1] : [(x0 + x1) / 2], y: box.y1 };
}

function assemble(lines: Line[], simple: boolean): Rig {
  const s = silhouette(lines), depth = nearest(s.body, 0).d;
  // Pixels at the very edge of the sheet touch the outside too.
  for (let i = 0; i < GN; i++) if (s.body[i]) { const x = i % GW, y = (i - x) / GW; depth[i] = Math.min(depth[i]!, (Math.min(x, y, GW - 1 - x, GH - 1 - y) + 1) / PPT); }
  const main = simple ? rigid(s, 1, depth) : readBody(s, 1, depth, lines), bodies = [main];
  for (let g = 2; g <= Math.min(s.groups, MAX_SATELLITES + 1); g++) {
    let b = rigid(s, g, depth);
    // A second creature walks on its own legs.
    if (!simple && b.area > 0.8 && b.area > 0.25 * main.area && main.anatomy.locomotion === 'legs') { const full = readBody(s, g, depth, lines); if (full.anatomy.locomotion === 'legs') b = full; }
    bodies.push(b);
  }
  const bones: Bone[] = [], limbs: Limb[] = [], skins: Skin[] = [];
  bodies.forEach((b, k) => skins.push(addBody(b.nodes, b.anatomy, (i) => b.anatomy.mass > 0 && b.region![i] === b.anatomy.mass, k ? 0 : -1, lines, bones, limbs)));

  const bodyAt = (i: number) => bodies[s.group[i]! - 1];
  const far = (a: number, b: number): boolean => {
    const u = bodyAt(a), v = bodyAt(b);
    if (!u || u !== v) return u !== v;
    const na = u.owner[a]!, nb = u.owner[b]!, p = u.anatomy.partOf[na] ?? null, q = u.anatomy.partOf[nb] ?? null, sa = u.anatomy.along[na]!, sb = u.anatomy.along[nb]!;
    if (p === q) return p !== null && Math.abs(sa - sb) > 0.9;
    if (p && p.parent === q) return sa + (q ? Math.abs(p.parentAt - sb) : 0) > 0.9;
    if (q && q.parent === p) return sb + (p ? Math.abs(q.parentAt - sa) : 0) > 0.9;
    // Legs come apart as soon as both have left the hip.
    return p?.kind === 'leg' && q?.kind === 'leg' ? Math.min(sa, sb) > 0.55 : sa + sb > 0.9;
  };
  const skin = buildMesh(s.body, far), { pts, home } = skin;
  const weights = new Float32Array(home.length * bones.length);
  for (let v = 0; v < home.length; v++) {
    const i = home[v]!, k = s.group[i]! - 1, b = bodies[k];
    if (b) skins[k]!.weigh(b.owner[i]!, i, weights, v * bones.length); else weights[v * bones.length] = 1;
  }
  const raw = Array.from(weights);
  // Legs that touch must be free to pass each other. Everything else is closer to one skin than to two.
  const legOf = (i: number) => { const b = bodyAt(i), p = b && (b.anatomy.partOf[b.owner[i]!] ?? null); return b && p?.kind === 'leg' ? s.group[i]! * 64 + b.anatomy.parts.indexOf(p) : -1; };
  const idx = unstitch(skin, raw, bones.length, { part: legOf, apart: (a, b) => legOf(a) >= 0 && legOf(b) >= 0 && far(a, b) });
  const n = pts.length / 2;
  const uv = new Float32Array(2 * n);
  for (let v = 0; v < n; v++) { uv[2 * v] = pts[2 * v]! / SHEET_W; uv[2 * v + 1] = pts[2 * v + 1]! / SHEET_H; }

  const box = { x0: 99, y0: 99, x1: -99, y1: -99 };
  let area = 0, mx = 0, count = 0;
  for (let i = 0; i < GN; i++) {
    if (!s.solid[i]) continue;
    const x = cx(i), y = cy(i), h = 0.5 / PPT;
    area += PIXEL;
    if (s.group[i] === 1 || bodies[s.group[i]! - 1]?.anatomy.parts.length) { mx += x; count++; }
    box.x0 = Math.min(box.x0, x - h); box.x1 = Math.max(box.x1, x + h); box.y0 = Math.min(box.y0, y - h); box.y1 = Math.max(box.y1, y + h);
  }
  const { torso, facing, locomotion } = main.anatomy;
  const { xs, y } = stand(limbs, s, locomotion, box);
  xs.sort((a, b) => a - b);
  // The centre of mass must rest over its own feet, or a long neck would never let it stand.
  const x = Math.max(xs[0]!, Math.min(xs[xs.length - 1]!, mx / count));
  return {
    bones, limbs, eyes: bodies.flatMap((b) => b.eyes), facing, locomotion, fallback: limbs.length === 0,
    mesh: { pos: Float32Array.from(pts), uv, idx, ...softWeights(idx, Float32Array.from(raw), bones.length, 3) },
    bounds: { w: box.x1 - box.x0, h: box.y1 - box.y0 }, min: { x: box.x0, y: box.y0 }, origin: { x, y },
    torso: { x: torso.x, y: torso.y, r: torso.r }, contacts: locomotion === 'roll' ? [0] : xs.map((v) => v - x),
    area, sdf: { w: GW, h: GH, data: s.sdf },
  };
}

/** What an empty sheet comes alive as. */
const DOT: Line[] = [{ pen: true, ink: 'ink', pts: [{ x: 8, y: 6, r: 0.25, s: 0 }], len: 0, loop: 0, x0: 7.75, y0: 5.75, x1: 8.25, y1: 6.25 }];

export function buildRig(d: Drawing): Rig {
  try {
    const lines = cleanLines(d);
    if (!lines.length) return assemble(DOT, false);
    try { return assemble(lines, false); } catch { return assemble(lines, true); }
  } catch { return assemble(DOT, true); }
}
