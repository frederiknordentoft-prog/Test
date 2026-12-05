import type { LevelDef, PlanStep } from './level';
import { Sim } from './sim';

/** Applies every plan step whose condition holds right now. Returns the steps still pending. */
export function planTick(sim: Sim, todo: PlanStep[]): PlanStep[] {
  for (let i = 0; i < todo.length; i++) {
    const p = todo[i];
    const w = sim.walkers[p.w];
    if (!w) continue;
    if (p.t !== undefined && sim.tick < p.t) continue;
    if (p.x !== undefined && (w.x - p.x) * w.dir < 0) continue;
    if (p.y !== undefined && w.y < p.y) continue;
    if (sim.assign(w, p.s)) {
      todo.splice(i, 1);
      i--;
    }
  }
  return todo;
}

/** Plays a level with a scripted plan, the way a player would tap. Used by tests, tools and the title demo. */
export function runPlan(def: LevelDef, plan: PlanStep[] = def.solution ?? [], maxTicks = 30000, base?: Uint8Array): Sim {
  const sim = new Sim(def, base);
  const todo = plan.slice();
  while (!sim.done && sim.tick < maxTicks) {
    planTick(sim, todo);
    sim.step();
  }
  return sim;
}
