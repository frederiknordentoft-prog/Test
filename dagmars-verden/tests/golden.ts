import type { Abilities, Drawing, InkId, LimbKind, Rig, Stroke } from '../src/core/types';
import { SHEET_H, SHEET_W } from '../src/core/types';
import { deriveAbilities } from '../src/creature/abilities';
import { buildRig } from '../src/rig/build';

/** The drawings in fixtures/golden as living creatures, in any ink. Works in tests and in the lab. */
const files = import.meta.glob<{ default: Drawing }>(['../fixtures/golden/*.json', '!**/expected.json'], { eager: true });
const drawings = Object.fromEntries(Object.entries(files).map(([path, m]) => [path.split('/').pop()!.replace('.json', ''), m.default]));
export const GOLDEN = Object.keys(drawings).sort();

export type InkUse = Exclude<InkId, 'glow'> | 'feather wings' | 'amber feet';
/** Size in squares the same subject is redrawn at: what a player does after measuring. */
export type Redraw = { w?: number; h?: number };
export type Living = { name: string; drawing: Drawing; rig: Rig; a: Abilities };

const recolour = (d: Drawing, pick: (s: Stroke) => boolean, ink: InkId): Drawing => ({ ...d, strokes: d.strokes.map((s) => (pick(s) ? { ...s, ink } : s)) });

function resize(d: Drawing, to: Redraw): Drawing {
  const pts = d.strokes.flatMap((s) => s.pts), x = pts.map((p) => p.x), y = pts.map((p) => p.y);
  const x0 = Math.min(...x), y0 = Math.min(...y), w = Math.max(...x) - x0, h = Math.max(...y) - y0;
  // One missing measure keeps the proportions.
  const kx = (to.w ?? w * ((to.h ?? h) / h)) / w, ky = (to.h ?? h * ((to.w ?? w) / w)) / h;
  const place = (p: Stroke['pts'][number]) => ({ ...p, x: (SHEET_W - w * kx) / 2 + (p.x - x0) * kx, y: (SHEET_H - h * ky) / 2 + (p.y - y0) * ky });
  return { ...d, strokes: d.strokes.map((s) => ({ ...s, pts: s.pts.map(place) })) };
}

/** Strokes that mostly lie nearest to a bone of that kind of limb. */
function onLimbs(rig: Rig, kind: LimbKind, share: number): (s: Stroke) => boolean {
  const limb = new Set(rig.limbs.filter((l) => l.kind === kind).flatMap((l) => l.bones));
  const far = (b: Rig['bones'][number], x: number, y: number) => {
    const u = Math.cos(b.angle), v = Math.sin(b.angle), s = Math.max(0, Math.min(b.len, (x - b.x) * u + (y - b.y) * v));
    return Math.hypot(x - b.x - u * s, y - b.y - v * s);
  };
  const nearest = (x: number, y: number) => rig.bones.reduce((best, b) => (far(b, x, y) < far(best, x, y) ? b : best)).id;
  return (s) => s.pts.filter((p) => limb.has(nearest(p.x, p.y))).length > share * s.pts.length;
}

const rigs = new Map<string, { drawing: Drawing; rig: Rig }>();
/** The drawing in plain ink and its rig, made once. */
function plain(name: string, to?: Redraw) {
  const key = name + JSON.stringify(to ?? {});
  let p = rigs.get(key);
  if (!p) { const drawing = to ? resize(drawings[name]!, to) : drawings[name]!; rigs.set(key, (p = { drawing, rig: buildRig(drawing) })); }
  return p;
}

export function living(name: string, ink: InkUse = 'ink', to?: Redraw): Living {
  let { drawing, rig } = plain(name, to);
  if (ink === 'feather wings' || ink === 'amber feet') {
    drawing = recolour(drawing, onLimbs(rig, ink === 'amber feet' ? 'leg' : 'wing', 0.6), ink === 'amber feet' ? 'amber' : 'feather');
    rig = buildRig(drawing);
  } else if (ink !== 'ink') {
    // The ink is no part of the shape: only the tips know it.
    drawing = recolour(drawing, () => true, ink);
    rig = { ...rig, limbs: rig.limbs.map((l) => ({ ...l, tipInk: ink })) };
  }
  return { name, drawing, rig, a: deriveAbilities(rig, drawing) };
}
