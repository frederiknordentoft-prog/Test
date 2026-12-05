// Dev tool: how forgiving is a level? Sweeps one assignment of a skill across walkers and x positions.
// Usage: sweep [id] [skill] [from] [to] [step] [dir]   (x range defaults to the whole level, step 6;
// dir 1 or -1 only taps walkers heading that way, so a tap never lands on the way back)
import { LEVELS } from '../src/levels/levels';
import { buildMask } from '../src/sim/level';
import { Sim } from '../src/sim/sim';
import { SKILL_NAMES } from '../src/sim/constants';

const id = process.argv[2] ?? '2-2';
const sk = Number(process.argv[3] ?? 6);
const def = LEVELS.find((l) => l.id === id)!;
const from = Number(process.argv[4] ?? 30);
const to = Number(process.argv[5] ?? def.w - 30);
const step = Number(process.argv[6] ?? 6);
const dir = process.argv[7] ? Number(process.argv[7]) : 0;
const base = buildMask(def);

/** Saved count when walker w gets the skill once it has passed x (heading `dir`, if given). */
function saved(w: number, x: number): number {
  const sim = new Sim(def, base);
  let done = false;
  while (!sim.done && sim.tick < 9000) {
    const k = sim.walkers[w];
    if (!done && k && (!dir || k.dir === dir) && (k.x - x) * k.dir >= 0) done = sim.assign(k, sk);
    sim.step();
  }
  return sim.saved;
}

console.log(`${id} ${def.name}: one ${SKILL_NAMES[sk]} on walker w at x${dir ? (dir > 0 ? ', heading right' : ', heading left') : ''} (need ${def.need}, best ${def.best})`);
for (const w of [0, 1, 3, 6]) {
  const row: string[] = [];
  for (let x = from; x <= to; x += step) {
    const s = saved(w, x);
    row.push(s >= def.best ? '#' : s >= def.need ? '+' : s > 0 ? '.' : ' ');
  }
  console.log(`w${w} |${row.join('')}|`);
}
console.log(`    x=${from}..${to}, step ${step}.  # best  + need  . some`);
