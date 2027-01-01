import type { Abilities, Rig, Tern } from '../core/types';
import { clamp } from '../core/math';

/** What the controller needs to know about a body. "Front" is the side the drawing faces. */
export type Shape = {
  /** Top of the silhouette above the ground point. */
  height: Tern;
  /** Silhouette reach ahead of and behind the centre of mass. */
  noseX: Tern; tailX: Tern;
  /** What bumps into walls: outermost contacts, or the round body itself. */
  frontX: Tern; backX: Tern;
  /** Widest hole the body can span. */
  span: Tern;
  /** Height climbed without jumping, and caught by the feet while airborne. */
  step: Tern; catchUp: Tern;
  /** How far ahead of the centre of mass the feet can catch an edge. */
  grip: Tern;
  /** Steepest dy/dx it can walk up. */
  maxSlope: number;
  /** Room between the belly and the ground, so a bump between the feet does not lift the body. */
  belly: Tern;
  radius: Tern;
  /** Height relative to stance. Above 1 it wobbles on narrow ground. */
  tall: number;
  /** Speed it can paddle at when it floats, tern/s. Nothing to paddle with: 0. */
  paddle: number;
  /** The middle of what glows in it: ahead of and above the ground point. */
  lamp: { x: Tern; y: Tern };
};

const limbs = (rig: Rig, kind: string) => rig.limbs.reduce((s, l) => s + (l.kind === kind ? l.length : 0), 0);
function paddling(rig: Rig, a: Abilities): number {
  if (rig.locomotion === 'slither') return 4.2;
  const oars = limbs(rig, 'leg') + 0.6 * limbs(rig, 'arm') + 0.2 * limbs(rig, 'wing');
  return oars ? Math.min(5, 0.5 + 1.05 * Math.sqrt(oars) * clamp((20 / a.mass) ** 0.25, 0.6, 1.3)) : 0;
}

/** Its glowing limbs, or the whole of it when the glow is in the body. */
function lampAt(rig: Rig): Shape['lamp'] {
  const glows = rig.limbs.filter((l) => l.tipInk === 'glow'), some = glows.length > 0 && glows.length < rig.limbs.length;
  const x = some ? glows.reduce((s, l) => s + l.root.x + l.tip.x, 0) / glows.length / 2 : rig.origin.x, y = some ? glows.reduce((s, l) => s + l.root.y + l.tip.y, 0) / glows.length / 2 : (rig.origin.y + rig.min.y) / 2;
  return { x: (x - rig.origin.x) * rig.facing, y: Math.max(0, rig.origin.y - y) };
}

const MAX_SLOPE = { legs: 0.9, hop: 1, roll: 1, slither: 2.1 } as const;

export function shapeOf(rig: Rig, a: Abilities): Shape {
  const f = rig.facing, w = rig.bounds.w, how = rig.locomotion;
  const left = rig.origin.x - rig.min.x, right = w - left;
  const c = rig.contacts.length ? rig.contacts : [0];
  const lo = Math.min(...c), hi = Math.max(...c), stance = hi - lo;
  const noseX = f > 0 ? right : left, tailX = f > 0 ? left : right;
  const radius = Math.max(0.15, Math.min(w, rig.bounds.h) / 2);
  const round = how === 'roll' || how === 'hop' && stance < 0.3 * w;
  const step = Math.max(a.stepHeight, how === 'slither' ? 0.35 * w : how === 'roll' ? 0.3 * radius : 0);
  return {
    height: rig.origin.y - rig.min.y,
    noseX, tailX,
    frontX: round ? Math.min(radius, noseX) : Math.max(0, f > 0 ? hi : -lo),
    backX: round ? Math.min(radius, tailX) : Math.max(0, f > 0 ? -lo : hi),
    // Feet can stretch a little: a body counted to 7 squares on the sheet must cross 7 squares.
    span: how === 'roll' ? 0.9 * w : stance + 0.3,
    step, catchUp: 0.5 + 0.5 * step,
    grip: clamp(f > 0 ? hi : -lo, 0.4, how === 'legs' ? 2.5 : 1),
    maxSlope: a.climbs ? 2.1 : MAX_SLOPE[how],
    belly: how === 'legs' ? clamp(a.stepHeight, 0, 2) : 0.15,
    radius,
    tall: how === 'roll' || how === 'slither' ? 0 : rig.bounds.h / (Math.max(stance, round ? 0.7 * w : 0) + 1.2) / 1.6,
    paddle: paddling(rig, a),
    lamp: lampAt(rig),
  };
}
