// A drawing without one of its limbs: the lines that made it are cut off at the joint, and everything else stays as it was drawn.
import type { Drawing, Limb, Point, Rig, Stroke } from '../core/types';
import { GH, GN, GW, PPT, pixelAt } from './grid';

/** Shorter than this, tern, what is left of a cut line is a crumb: a line, and a wash. */
const CRUMB = 0.35, CRUMB_WASH = 0.7;
/** A line that went out along the limb and came back is closed across the joint when the way across is this much shorter. */
const DETOUR = 0.6;

/** A limb shorter than this is none, in parts of the whole body. */
const STUMP = 0.12;
/** And what is more than this part of everybody there is no limb either, but the trunk. */
const MOST = 0.55;

/** The bones of the limb and of everything that hangs on it. */
function hanging(rig: Rig, limb: Limb): Uint8Array {
  const on = new Uint8Array(rig.bones.length);
  for (const b of limb.bones) on[b] = 1;
  for (const b of rig.bones) if (b.parent >= 0 && on[b.parent]) on[b.id] = 1;
  return on;
}

/** Which pixels of the sheet follow these bones: 1 yes, 2 another part of the body, 0 nobody. */
function reach({ mesh: { pos, idx, boneIdx, boneW } }: Rig, on: Uint8Array): Uint8Array {
  const of = new Uint8Array(GN), w = new Float32Array(pos.length / 2);
  for (let v = 0; v < w.length; v++) for (let k = 0; k < 4; k++) if (on[boneIdx[4 * v + k]!]) w[v]! += boneW[4 * v + k]!;
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t]!, b = idx[t + 1]!, c = idx[t + 2]!, ax = pos[2 * a]! * PPT - 0.5, ay = pos[2 * a + 1]! * PPT - 0.5, bx = pos[2 * b]! * PPT - 0.5, by = pos[2 * b + 1]! * PPT - 0.5, cx = pos[2 * c]! * PPT - 0.5, cy = pos[2 * c + 1]! * PPT - 0.5;
    const all = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    if (!(all > 0)) continue;
    for (let y = Math.max(0, Math.ceil(Math.min(ay, by, cy))); y <= Math.min(GH - 1, Math.max(ay, by, cy)); y++) for (let x = Math.max(0, Math.ceil(Math.min(ax, bx, cx))); x <= Math.min(GW - 1, Math.max(ax, bx, cx)); x++) {
      const u = ((bx - x) * (cy - y) - (by - y) * (cx - x)) / all, v = ((cx - x) * (ay - y) - (cy - y) * (ax - x)) / all;
      if (u >= -1e-3 && v >= -1e-3 && u + v <= 1.001) of[y * GW + x] = u * w[a]! + v * w[b]! + (1 - u - v) * w[c]! > 0.5 ? 1 : 2;
    }
  }
  return of;
}

const step = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const long = (p: readonly Point[]) => { let s = 0; for (let i = 1; i < p.length; i++) s += step(p[i - 1]!, p[i]!); return s; };

/** What is left of a line: itself when it was not touched. */
function cut(s: Stroke, gone: (p: Point) => boolean): Stroke[] {
  const off = s.pts.map(gone);
  if (!off.includes(true)) return [s];
  const left: Point[][] = [];
  let now: Point[] = [], from = -1;
  s.pts.forEach((p, i) => {
    if (off[i]) { if (from < 0) from = i; return; }
    const was = now[now.length - 1];
    if (from > 0 && was && !(s.tool === 'pen' && step(was, p) < DETOUR * long(s.pts.slice(from - 1, i + 1)))) { left.push(now); now = []; }
    from = -1;
    now.push(p);
  });
  left.push(now);
  return left.filter((p) => long(p) >= (s.tool === 'pen' ? CRUMB : CRUMB_WASH)).map((pts) => ({ ...s, pts }));
}

/** The drawing without rig.limbs[limb] and what hangs on it. Lines that were not touched are the very same objects. Never empty. */
export function withoutLimb(d: Drawing, rig: Rig, limb: number): Drawing {
  const l = rig.limbs[limb];
  if (!l) return d;
  const on = hanging(rig, l), of = reach(rig, on);
  const gone = (p: Point) => {
    const i = pixelAt(p.x, p.y);
    for (const j of [i, i + 1, i - 1, i + GW, i - GW]) if (of[j]) return of[j] === 1;
    return false;
  };
  let strokes = d.strokes.flatMap((s) => cut(s, gone));
  // Too small to have lines of its own: what lies around its tip.
  if (strokes.length === d.strokes.length && strokes.every((s, i) => s === d.strokes[i])) strokes = d.strokes.flatMap((s) => cut(s, (p) => Math.hypot(p.x - l.tip.x, p.y - l.tip.y) < 0.6 * l.length));
  const first = d.strokes.find((s) => s.tool === 'pen') ?? d.strokes[0];
  if (first && !strokes.some((s) => s.tool === first.tool)) strokes.push({ ...first, pts: [{ x: rig.torso.x, y: rig.torso.y, p: 0.6, t: 0 }] });
  return { ...d, strokes };
}

/** A line that was lost is made up for when this much of it has something new within so many squares. */
const MOSTLY = 0.4, INSTEAD = 1;
/** Somebody drew on what was `left` of the `whole`: that drawing with the lost lines back, but for those she made up for or whose remains she took away. The same array when there are none, or nothing of the first one is left. */
export function giveBack(drawn: Stroke[], left: readonly Stroke[], whole: readonly Stroke[]): Stroke[] {
  if (!drawn.some((s) => left.includes(s))) return drawn;
  const fresh = drawn.filter((s) => !left.includes(s) && !whole.includes(s)).flatMap((s) => s.pts), bits = new Set<Stroke>();
  const back = whole.filter((s) => {
    if (left.includes(s) || drawn.includes(s)) return drawn.includes(s);
    const own = new Set(s.pts), rest = left.filter((q) => q.pts.every((p) => own.has(p)));
    for (const q of rest) for (const p of q.pts) own.delete(p);
    if (!rest.every((q) => drawn.includes(q)) || [...own].filter((p) => fresh.some((q) => step(p, q) < INSTEAD)).length > MOSTLY * own.size) return false;
    for (const q of rest) bits.add(q);
    return true;
  });
  return back.every((s) => drawn.includes(s)) ? drawn : [...back, ...drawn.filter((s) => !bits.has(s) && !whole.includes(s))];
}

/** Which limb a hand that comes from `side` of the sheet gets: the one that reaches furthest that way, but never the face (the head, or whatever the eyes are on, or without any what goes first) nor what was the trunk from the beginning. -1: there is nothing else left. */
export function nextLoss(rig: Rig, side: -1 | 1): number {
  const { pos, boneIdx, boneW } = rig.mesh, crumb = STUMP * Math.max(rig.bounds.w, rig.bounds.h);
  const at = (p: { x: number; y: number }) => { let v = 0, near = Infinity; for (let i = 0; i < pos.length / 2; i++) { const d = Math.hypot(pos[2 * i]! - p.x, pos[2 * i + 1]! - p.y); if (d < near) { near = d; v = i; } } return v; };
  const eyes = (rig.eyes.length ? rig.eyes : [{ x: rig.min.x + (rig.facing > 0 ? rig.bounds.w : 0), y: rig.min.y + 0.3 * rig.bounds.h }]).map(at), trunk = at(rig.torso);
  const spared = (l: Limb) => { const on = hanging(rig, l), share = (v: number) => [0, 1, 2, 3].reduce((s, k) => s + (on[boneIdx[4 * v + k]!] ? boneW[4 * v + k]! : 0), 0); return eyes.some((v) => share(v) > 0.3) || rig.locomotion !== 'slither' && share(trunk) > 0.5 || rig.limbs.reduce((n, q) => n + (on[q.bones[0]!] ? q.area : 0), 0) > MOST * rig.area; };
  let best = -1, far = -Infinity;
  rig.limbs.forEach((l, i) => {
    // What hangs on another limb goes with that one. A stump or a tuft is a part of the trunk.
    if (l.kind === 'head' || l.length < crumb || rig.bones[rig.bones[l.bones[0]!]!.parent]!.len > 0) return;
    const v = Math.max(l.root.x * side, l.tip.x * side);
    if (v > far && !spared(l)) { far = v; best = i; }
  });
  return best;
}

/** The rig of what is left, with the same eyes, the same trunk and looking the same way: a body that has lost a limb must not turn round in the middle of a run, and the end of a line that was cut off is no eye. */
export const lookingAs = (rig: Rig, was: Rig): Rig => ({ ...rig, facing: was.facing, eyes: was.eyes, torso: was.torso });
