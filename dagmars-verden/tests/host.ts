import { ACT } from '../src/sim/page';
import { goTo } from '../src/sim/finale';
import type { PageRun } from '../src/sim/run';

/**
 * What the stage and the crowd do for the last page: so many guests, who come in one after the other and take their places, a face drawn in two seconds, and eyes that open.
 * Call it after every step. Does nothing on any other page.
 */
export function host(run: PageRun, guests: number): void {
  const { page } = run, t = page.things!;
  if (!page.giant) return;
  t.guests = guests;
  if (t.act === ACT.COME) t.there = Math.min(guests, Math.max(0, Math.floor((t.actT - 2) / 0.35)));
  if (t.act === ACT.FACE && t.actT > 2) goTo(t, ACT.WAKE);
  if (t.act === ACT.WAKE && t.actT > 5.5) { goTo(t, ACT.COLOUR); run.end(); }
}
/** Until the one who is led may go where it likes again. */
export function settle(run: PageRun, guests: number): void {
  const t = run.page.things!;
  if (run.page.giant) for (let i = 0; i < 60 * 30 && t.act >= ACT.LIFT && (t.act < ACT.FREE || t.lift > 0); i++) { run.step({ move: 1, jump: false, hold: false }); host(run, guests); }
}
