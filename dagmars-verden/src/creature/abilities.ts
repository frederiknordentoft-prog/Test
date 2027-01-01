// The drawn shape decides what the body can do. Pure and monotone: see tests/abilities.test.ts.
import { clamp } from '../core/math';
import { INK_DENSITY } from '../core/palette';
import type { Abilities, Bone, Drawing, InkId, Rig, Stroke } from '../core/types';
import { strokeWidth } from '../ink/strokes';

/**
 * A wing is drawn small next to the body it must carry, so it counts 1.3 times (the plan allows 30 %).
 * One wing seen from the side stands for two, and a wing drawn folded on the flank opens to twice its size.
 */
const LIFT = 1.3;
const FOLDED = 0.5;
const FLAP_LOADING = 1.55;
/** A folded wing is part of the torso and already counted in the body area. */
const isFolded = (confidence: number) => confidence < FOLDED;

function toBone(b: Bone, x: number, y: number): number {
  const ux = Math.cos(b.angle), uy = Math.sin(b.angle), s = clamp((x - b.x) * ux + (y - b.y) * uy, 0, b.len);
  return Math.hypot(x - b.x - ux * s, y - b.y - uy * s);
}

/** How much material a line stands for: its own ink plus what it encloses. */
export function weight(s: Stroke): number {
  let len = 0, twice = 0, ink = 0;
  for (let i = 0; i < s.pts.length; i++) {
    const a = s.pts[i ? i - 1 : s.pts.length - 1]!, b = s.pts[i]!, l = Math.hypot(b.x - a.x, b.y - a.y);
    twice += a.x * b.y - b.x * a.y;
    if (i) { len += l; ink += l * strokeWidth(s.tool, b.p); }
  }
  const a = s.pts[0]!, b = s.pts[s.pts.length - 1]!;
  return 0.05 + ink + (Math.hypot(a.x - b.x, a.y - b.y) < 0.15 * len ? Math.abs(twice) / 2 : 0);
}

/** Share of the body (wings left out) that each ink makes up. */
function materials(rig: Rig, d: Drawing): Partial<Record<InkId, number>> {
  const wing = new Set(rig.limbs.filter((l) => l.kind === 'wing').flatMap((l) => l.bones));
  const onWing = (s: Stroke) => {
    let n = 0;
    for (const p of s.pts) {
      let best = Infinity, bone = 0;
      for (const b of rig.bones) { const v = toBone(b, p.x, p.y); if (v < best) { best = v; bone = b.id; } }
      if (wing.has(bone)) n++;
    }
    return n > 0.6 * s.pts.length;
  };
  const pens = d.strokes.filter((s) => s.tool === 'pen' && s.pts.length > 0);
  const single = pens.every((s) => s.ink === pens[0]?.ink), body = single || !wing.size ? pens : pens.filter((s) => !onWing(s));
  const share: Partial<Record<InkId, number>> = {};
  let sum = 0;
  for (const s of body.length ? body : pens) { const w = weight(s); share[s.ink] = (share[s.ink] ?? 0) + w; sum += w; }
  if (!sum) return { ink: 1 };
  for (const k of Object.keys(share) as InkId[]) share[k]! /= sum;
  return share;
}

export function deriveAbilities(rig: Rig, drawing: Drawing): Abilities {
  const wings = rig.limbs.filter((l) => l.kind === 'wing'), legs = rig.limbs.filter((l) => l.kind === 'leg');
  const share = materials(rig, drawing);
  let density = 0;
  for (const k of Object.keys(share) as InkId[]) density += share[k]! * INK_DENSITY[k];

  let drawn = 0, wingArea = 0, wingMass = 0, glow = 0;
  for (const w of wings) {
    if (!isFolded(w.confidence)) { drawn += w.area; if (w.tipInk === 'glow') glow += w.area; wingMass += 0.35 * w.area * INK_DENSITY[w.tipInk]; }
    wingArea += w.area * (isFolded(w.confidence) ? 2 : 1);
  }
  if (wings.length === 1) wingArea *= 2;
  const mass = Math.max(0.03, Math.max(0, rig.area - drawn) * density + wingMass);
  glow += (share.glow ?? 0) * Math.max(0, rig.area - drawn);
  const leg = legs.length ? legs.reduce((s, l) => s + l.length, 0) / legs.length : 0;

  const size = Math.max(rig.bounds.w, rig.bounds.h), how = rig.locomotion;
  const massFactor = clamp((20 / mass) ** 0.25, 0.6, 1.3), sizeFactor = Math.min(1, 0.55 + size / 14);
  const climbs = legs.some((l) => l.tipInk === 'amber') || rig.limbs.some((l) => l.kind === 'arm' && l.tipInk === 'amber') || (how === 'slither' && (share.amber ?? 0) > 0.5);
  const walk = how === 'roll' ? 8.5 : how === 'slither' ? 4.5 : (3 + 1.1 * Math.sqrt(leg)) * massFactor * sizeFactor;
  const wingLoading = wingArea > 0 ? mass / (LIFT * wingArea) : null;
  return {
    mass, density, climbs, wingLoading,
    walkSpeed: climbs ? 0.8 * walk : walk,
    jumpHeight: how === 'hop' && !leg ? 1.6 * massFactor : Math.min((1 + 0.85 * leg) * massFactor, 1.3 * size),
    stepHeight: 0.5 * leg + 0.3,
    flaps: wingLoading !== null && wingLoading < FLAP_LOADING ? 3 : 0,
    flapHeight: 0.45 * Math.sqrt(wingArea),
    footPressure: mass / Math.max(1, rig.contacts.length),
    windFactor: (rig.area / mass) * (how === 'slither' ? 0.35 : 1),
    lightRadius: 2 + 1.5 * Math.sqrt(glow),
    // What is heard is the weight on each foot: many light legs tread softly.
    noise: clamp((0.1 + 0.006 * mass + (0.035 * mass) / Math.max(1, rig.contacts.length)) * (how === 'slither' ? 0.5 : how === 'roll' ? 0.6 : 1), 0, 1),
  };
}
