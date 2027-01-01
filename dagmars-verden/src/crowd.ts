// Everybody who was ever drawn, on the last page: first they come and build a stair, and afterwards they live there.
import type { Being, Kit } from './cast';
import type { Frame } from './core/frame';
import type { Drawing } from './core/types';
import type { Body } from './sim/body';
import type { PageDef } from './sim/page';

export class Crowd {
  /** drawings: oldest first, without the one who is led. settled: the page has its colour, and they have lived here for long. */
  constructor(private k: Kit, private page: PageDef, private drawings: readonly Drawing[], private settled: boolean) {}
  /** How many will come. */
  get size(): number { return this.drawings.length; }
  /** Those close enough to shine and to be talked to. */
  readonly bodies: readonly Body[] = [];
  /** They set out, in the order they were drawn. things.there is kept by this class. */
  come(): void { if (this.page.things) this.page.things.there = this.size; }
  /** The stair is no longer needed: everybody goes to where they like to live. */
  spread(): void { this.settled = true; }
  /** 60 times a second. hero: whoever is led. */
  step(_hero: Body | null): void {}
  update(_f: Frame, _alpha: number): void {}
  /** Behind and in front of whoever is led. night 0..1. */
  drawBack(_f: Frame, _night: number): void {}
  drawFront(_f: Frame, _night: number): void {}
  /** Whoever stands under that point of the world, if one may lead it. */
  at(_x: number, _y: number): Being | null { return null; }
  /** Out of the crowd, to be led; and into it, from where it stands. */
  take(_who: Being): Body | null { return null; }
  give(_who: Being, _body: Body): void {}
  dispose(): void { void this.k; void this.settled; }
}
