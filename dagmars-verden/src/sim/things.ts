// What moves by itself on a page: the trunk on the stone, the breath of the sleeper. One per page being played, shared by everybody there.
import type { Tern } from '../core/types';
import type { Body } from './body';
import type { Lever, PageDef, Things } from './page';

export const newThings = (): Things => ({ clock: 0, tilt: 0, pressed: 0, held: 0, hooked: false, breath: 0, stir: 0, awake: -1 });

/** A page of its own to play on: its ground can move, and what happens there touches no other game. */
export function livePage(def: PageDef, restored = false): PageDef {
  const page: PageDef = { ...def, ground: def.ground.map(([x, y]) => [x, y]), things: newThings() };
  if (restored && page.lever) { page.things!.tilt = 1; page.things!.hooked = true; tiltGround(page, page.lever, 1); }
  return page;
}

/** One tick of what moves by itself. bodies: everybody who is there, whoever is led first. */
export function stepThings(page: PageDef, _bodies: readonly Body[], dt: number): void {
  if (page.things) page.things.clock += dt;
}

/** Height of the trunk at its two ends when tilted by k. */
export function leverEnds(l: Lever, k: number): { near: Tern; far: Tern } {
  const down = l.drop * k;
  return { near: l.y + down, far: l.y + 0.4 * (1 - k) - (down * (l.far - l.pivot)) / (l.pivot - l.near) };
}
/** The trunk is part of the ground: the vertices at its ends move, everything that stands on ground follows. */
export function tiltGround(page: PageDef, l: Lever, k: number): void {
  const e = leverEnds(l, k), g = page.ground, far = g.findIndex((v) => v[0] === l.far), near = g.findLastIndex((v) => v[0] === l.near);
  g[near]![1] = e.near; g[far]![1] = e.far;
}
