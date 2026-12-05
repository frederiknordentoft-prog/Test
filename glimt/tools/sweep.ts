// Dev tool: how forgiving is a level? Sweeps one assignment of a skill across walkers and x positions.
import { LEVELS } from '../src/levels/levels';
import { runPlan } from '../src/sim/plan';
import { SKILL_NAMES } from '../src/sim/constants';

const id = process.argv[2] ?? '2-2';
const sk = Number(process.argv[3] ?? 6);
const def = LEVELS.find((l) => l.id === id)!;
console.log(`${id} ${def.name}: one ${SKILL_NAMES[sk]} on walker w at x (need ${def.need}, best ${def.best})`);
for (const w of [0, 1, 3, 6]) {
  const row: string[] = [];
  for (let x = 90; x <= 330; x += 6) {
    const s = runPlan(def, [{ w, s: sk, x }]);
    row.push(s.saved >= def.best ? '#' : s.saved >= def.need ? '+' : s.saved > 0 ? '.' : ' ');
  }
  console.log(`w${w} |${row.join('')}|`);
}
console.log('    x=90' + ' '.repeat(32) + 'x=330, step 6.  # best  + need  . some');
