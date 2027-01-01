// Where there is light in the night, the same for the rules and for everybody who draws it.
import type { Body } from './body';
import type { PageDef } from './page';

/** A middle and how far it reaches, in squares. */
export type Light = { x: number; y: number; r: number };

/** Without glow in it nobody gives any light, whatever its lightRadius says. */
export const shines = (b: Body): boolean => b.a.lightRadius > 2.05 && b.mode !== 'ink';
/** The light of one body, where its glowing lines are. What hangs high falls low and what trails comes along: a hat or a tail of glow lights the path too. */
export function lampOf(b: Body, out: Light): Light {
  const { lamp } = b.shape, r = b.a.lightRadius;
  out.x = b.x + Math.max(-r / 2, Math.min(r / 2, lamp.x)) * b.facing; out.y = b.y - Math.min(lamp.y, 0.55 * r); out.r = r;
  return out;
}
/** Everything that shines here: whoever has glow in it, in the order of bodies, and last the glow-worms, or the one that got lost in the deep. out is filled again and returned. */
export function lightsOf(page: PageDef, bodies: readonly Body[], out: Light[] = []): Light[] {
  let n = 0;
  const next = () => (out[n++] ??= { x: 0, y: 0, r: 0 });
  for (const b of bodies) if (shines(b)) lampOf(b, next());
  if (page.swarm && page.things) { const l = next(), s = page.things.swarm; l.x = s.x; l.y = s.y; l.r = page.swarm.reach; }
  if (page.things?.spark.r) Object.assign(next(), { x: page.things.spark.x, y: page.things.spark.y, r: page.things.spark.r });
  out.length = n;
  return out;
}
/** How far it is from a light to a box. */
export const distanceTo = (l: Light, x0: number, y0: number, x1: number, y1: number): number => Math.hypot(Math.max(x0 - l.x, 0, l.x - x1), Math.max(y0 - l.y, 0, l.y - y1));
