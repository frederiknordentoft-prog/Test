// Who is it? Read from the shape, with a pinch of chance from the hand that drew it.
import { clamp } from '../core/math';
import { rng } from '../core/rng';
import type { Abilities, Drawing, Personality, Rig } from '../core/types';

/** FNV-1a over the strokes themselves, so a copied drawing keeps its character whatever its id. */
function seedOf(d: Drawing): number {
  let h = 0x811c9dc5;
  const eat = (v: number) => { h = Math.imul(h ^ (v & 0xffff), 0x01000193); };
  for (const s of d.strokes) { eat(s.pts.length); eat(s.ink.length); for (const p of s.pts) { eat(Math.round(p.x * 64)); eat(Math.round(p.y * 64)); } }
  return h >>> 0;
}

export function derivePersonality(rig: Rig, a: Abilities, drawing: Drawing): Personality {
  const seed = seedOf(drawing), r = rng(seed), { w, h } = rig.bounds, size = Math.max(w, h, 0.1);
  const of = (kind: string) => rig.limbs.filter((l) => l.kind === kind);
  const legs = of('leg'), head = of('head')[0], wings = of('wing');
  const leg = legs.reduce((s, l) => s + l.length, 0) / Math.max(1, legs.length);
  const eye = rig.eyes.reduce((s, e) => Math.max(s, e.r), 0);
  const bulk = clamp(a.mass / 45, 0, 1), slim = clamp(leg / size, 0, 1);
  // How high the head is carried over the middle of the body.
  const top = rig.eyes.length ? Math.min(...rig.eyes.map((e) => e.y)) : head ? head.tip.y : rig.torso.y;
  const bearing = clamp((rig.torso.y - top) / size, 0, 1);
  const trait = (v: number) => clamp(v + (r() - 0.5) * 0.3, 0, 1);
  return {
    heavy: trait(0.1 + 0.9 * bulk),
    nervous: trait(0.55 - 0.7 * bulk - 0.03 * size + 0.05 * legs.length),
    proud: trait(0.1 + 0.9 * bearing + 0.25 * clamp(h / w - 0.8, 0, 1) + (wings.length ? 0.12 : 0)),
    curious: trait(0.2 + clamp(eye * 1.1, 0, 0.5) + 0.35 * clamp((head?.length ?? 0) / size, 0, 0.6) + (rig.eyes.length === 0 ? 0.1 : 0)),
    lazy: trait(0.35 + 0.4 * bulk - 0.7 * slim + (rig.locomotion === 'legs' ? 0 : 0.2)),
    seed,
  };
}
