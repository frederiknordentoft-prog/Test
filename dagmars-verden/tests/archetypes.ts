import type { Abilities, InkId, Limb, Locomotion, Rig } from '../src/core/types';
import { clamp } from '../src/core/math';
import { INK_DENSITY } from '../src/core/palette';

/** Hand-made bodies: only what the simulation reads, abilities from the formulas in the plan. */
type Spec = { how: Locomotion; w: number; h: number; body: number; leg?: number; contacts: number[]; wing?: number; wingInk?: InkId; ink?: InkId };

export type Creature = { rig: Rig; a: Abilities };

export function make(s: Spec): Creature {
  const ink = INK_DENSITY[s.ink ?? 'ink'], wing = s.wing ?? 0, leg = s.leg ?? 0;
  const mass = s.body * ink + 0.35 * wing * INK_DENSITY[s.wingInk ?? s.ink ?? 'ink'];
  const massFactor = clamp((20 / mass) ** 0.25, 0.6, 1.3), tallest = Math.max(s.w, s.h);
  const size = Math.min(1, 0.45 + tallest / 14);
  const loading = wing > 0.8 ? mass / wing : null, flaps = loading !== null && loading < 1.2 ? 3 : 0;
  const speed = { legs: (3 + 1.1 * Math.sqrt(leg)) * massFactor * size, hop: (3 + 1.1 * Math.sqrt(leg)) * massFactor * size, roll: 8.5, slither: 4.5 }[s.how];
  const jump = s.how === 'hop' && !leg ? 1.6 * massFactor : Math.min((1 + 0.85 * leg) * massFactor, 1.3 * tallest);
  const wings: Limb[] = loading === null ? [] : [{ kind: 'wing', bones: [1], length: Math.sqrt(wing), area: wing, tipInk: 'ink', confidence: 1, root: { x: 8, y: 5 }, tip: { x: 5, y: 3 } }];
  return {
    rig: {
      bones: [0, 1].map((id) => ({ id, parent: id - 1, x: 8, y: 5, len: id, angle: 0 })), limbs: wings, eyes: [], facing: 1, locomotion: s.how, fallback: false,
      mesh: { pos: new Float32Array(), uv: new Float32Array(), idx: new Uint16Array(), boneIdx: new Uint8Array(), boneW: new Float32Array() },
      bounds: { w: s.w, h: s.h }, min: { x: 8 - s.w / 2, y: 11 - s.h }, origin: { x: 8, y: 11 },
      torso: { x: 8, y: 11 - s.h / 2, r: Math.sqrt(s.body / Math.PI) }, contacts: s.contacts, area: s.body + wing,
      sdf: { w: 0, h: 0, data: new Float32Array() },
    },
    a: {
      mass, walkSpeed: speed, jumpHeight: jump, stepHeight: 0.5 * leg + 0.3, wingLoading: loading, flaps, flapHeight: 0.45 * Math.sqrt(wing),
      density: ink, footPressure: mass / s.contacts.length, windFactor: ((s.body + wing) / mass) * (s.how === 'slither' ? 0.35 : 1),
      climbs: false, lightRadius: 2, noise: 0.5,
    },
  };
}

const spread = (w: number, n: number) => Array.from({ length: n }, (_, i) => -w / 2 + (w * i) / (n - 1));

const SPECS: Record<string, Spec> = {
  'long legs': { how: 'legs', w: 3.5, h: 7.5, body: 10, leg: 4.5, contacts: [-0.9, 0.9] },
  'long and wide': { how: 'legs', w: 5, h: 6.5, body: 12, leg: 4, contacts: [-2, -1.6, 1.6, 2] },
  'many legs': { how: 'legs', w: 8, h: 4, body: 14, leg: 2, contacts: spread(7.2, 8) },
  'bird': { how: 'legs', w: 6, h: 3.5, body: 5, leg: 1, contacts: [-0.4, 0.4], wing: 9 },
  'small flyer': { how: 'legs', w: 3, h: 2, body: 1.6, leg: 0.6, contacts: [-0.3, 0.3], wing: 3 },
  'long snake': { how: 'slither', w: 9, h: 1.4, body: 8, contacts: spread(8.4, 9) },
  'short snake': { how: 'slither', w: 4, h: 0.9, body: 3, contacts: spread(3.6, 6) },
  'ball': { how: 'roll', w: 2.6, h: 2.6, body: 5.3, contacts: [0] },
  'big wheel': { how: 'roll', w: 8.5, h: 8.5, body: 50, contacts: [0] },
  'blob': { how: 'hop', w: 3, h: 2.4, body: 5.5, contacts: [-0.9, 0, 0.9] },
  'giant': { how: 'legs', w: 9, h: 11.5, body: 55, leg: 4, contacts: [-2.6, -2, 2, 2.6] },
  'small': { how: 'legs', w: 1.8, h: 2.4, body: 1.8, leg: 1.2, contacts: [-0.4, 0.4] },
  'dot': { how: 'roll', w: 0.4, h: 0.4, body: 0.12, contacts: [0] },
};
export const ARCHETYPES = Object.keys(SPECS);
/** Same body, optionally drawn in feather chalk: all of it, or only the wings. */
export function archetype(name: string, ink: 'ink' | 'feather' | 'feather wings' = 'ink'): Creature {
  const s = SPECS[name]!;
  return make(ink === 'feather' ? { ...s, ink } : ink === 'feather wings' ? { ...s, wingInk: 'feather' } : s);
}
