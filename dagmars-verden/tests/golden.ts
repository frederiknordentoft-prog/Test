import type { Abilities, Drawing, InkId, LimbKind, Rig, Stroke } from '../src/core/types';
import { SHEET_H, SHEET_W } from '../src/core/types';
import { deriveAbilities, weight } from '../src/creature/abilities';
import { buildRig } from '../src/rig/build';

/** The drawings in fixtures/golden as living creatures, in any ink. Works in tests and in the lab. */
const files = import.meta.glob<{ default: Drawing }>(['../fixtures/golden/*.json', '!**/expected.json'], { eager: true });
const drawings = Object.fromEntries(Object.entries(files).map(([path, m]) => [path.split('/').pop()!.replace('.json', ''), m.default]));
export const GOLDEN = Object.keys(drawings).sort();

export type InkUse = InkId | 'feather wings' | 'amber feet' | 'glow part' | 'glow part, graphite' | 'much glow, graphite';
/** A part of glow and the rest in this: its share of the material, about. */
const PARTS: Partial<Record<InkUse, [InkId, number]>> = { 'glow part': ['ink', 0.1], 'glow part, graphite': ['graphite', 0.1], 'much glow, graphite': ['graphite', 0.55] };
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

/** The lines that come nearest to that share, one after the other; of a single line its end. */
function partly(d: Drawing, share: number, rest: InkId): Drawing {
  const pens = d.strokes.filter((s) => s.tool === 'pen'), sum = pens.reduce((n, s) => n + weight(s), 0), glow = new Set<Stroke>();
  for (let left = share * sum; left > 0.04 * sum;) {
    const next = pens.filter((s) => !glow.has(s) && weight(s) < left + 0.12 * sum).sort((a, b) => Math.abs(weight(a) - left) - Math.abs(weight(b) - left))[0];
    if (!next) break;
    glow.add(next); left -= weight(next);
  }
  if ([...glow].reduce((n, s) => n + weight(s), 0) > 0.3 * share * sum) return { ...d, strokes: d.strokes.map((s) => ({ ...s, ink: glow.has(s) ? 'glow' : rest })) };
  return { ...d, strokes: d.strokes.flatMap((s) => { const n = Math.max(1, Math.round(s.pts.length * (1 - share))); return s === pens[0] && s.pts.length > 4 ? [{ ...s, ink: rest, pts: s.pts.slice(0, n + 1) }, { ...s, ink: 'glow' as const, pts: s.pts.slice(n) }] : [{ ...s, ink: rest }]; }) };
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
  } else if (PARTS[ink]) {
    drawing = partly(drawing, PARTS[ink]![1], PARTS[ink]![0]);
    rig = buildRig(drawing);
  } else if (ink !== 'ink') {
    // The ink is no part of the shape: only the tips know it.
    drawing = recolour(drawing, () => true, ink as InkId);
    rig = { ...rig, limbs: rig.limbs.map((l) => ({ ...l, tipInk: ink as InkId })) };
  }
  return { name, drawing, rig, a: deriveAbilities(rig, drawing) };
}
