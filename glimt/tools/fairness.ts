// Dev tool: how fair is each level for a human? For every step of the stored solution it replays the tap at
// every tick the walker could take it (so x, y and direction are exact, and early, late and wrong-way taps are
// all covered) and reports:
//   - the window around the stored tap that still passes (need) or gets all stars (best), as walker x-range and ticks;
//   - for critical steps, every stretch of the walker's life where the tap fails, whether that run stalls or loses
//     everyone, and whether one tap of a spare skill can still rescue it;
//   - whether a "naive" tap right at the obstacle works;
// and per level: skills the plan can do without, the whole plan shifted onto later walkers, and pure traps.
// "!!" lines need fixing (a too-narrow window, a failing naive tap, a near miss that locks the run, a lesson skill
// that is optional, a pure trap); "~~" lines are notes.
// Build+run: npx rolldown tools/fairness.ts --platform node -f esm -o /tmp/f.mjs && node /tmp/f.mjs [id ...]
import { LEVELS } from '../src/levels/levels';
import { W4A_ACCEPTED, W4A_LESSON } from '../src/levels/world4a';
import { W4B_ACCEPTED, W4B_LESSON } from '../src/levels/world4b';
import { SKILL_NAMES, SK_BASH, SK_BLOCK, SK_BUILD, SK_CLIMB, SK_DIG, SK_FLOAT, SK_JUMP, SK_MINE } from '../src/sim/constants';
import { buildMask, type LevelDef, type PlanStep } from '../src/sim/level';
import { Sim } from '../src/sim/sim';

const MAX_TICKS = 6000; // a run still going after this (200 s of game time) counts as a stall
const SPAN = 150; // ticks either side of the stored tap swept for the windows
const LIFE_STRIDE = 2; // ticks between taps in the whole-life sweep of a critical step
const LIFE_AFTER = 600; // the whole-life sweep stops this many ticks after the stored tap
const MIN_X_WINDOW = 30; // a critical step needs at least this much room (units)...
const MIN_T_WINDOW = 40; // ...or this much (ticks), for steps the walker takes standing still
const ROOMY = 2; // a window this many times the minimum is generous: missing it by far is the player's call
const MIN_MISS = 3; // failing stretches shorter than this (ticks) are too brief for a human to hit

/** The skills each level is there to teach: the stored plan must fail without them. */
const LESSON: Record<string, number[]> = {
  '1-1': [SK_BASH], '1-2': [SK_DIG], '1-3': [SK_BUILD], '1-4': [SK_BLOCK], '1-5': [SK_CLIMB], '1-6': [SK_FLOAT],
  '2-1': [SK_JUMP], '2-2': [SK_MINE], '2-3': [SK_BLOCK, SK_BUILD], '2-4': [SK_BASH, SK_DIG], '3-1': [SK_FLOAT, SK_BUILD],
  ...W4A_LESSON,
  ...W4B_LESSON,
};

/** Flags looked at and kept on purpose, by level and step, with the reason. */
const ACCEPTED: Record<string, Record<number, string>> = {
  '2-3': {
    0: 'no spare Bygger on purpose: with a third one, three builders cross without any Stopper (12/12) and the lesson is gone',
  },
  ...W4A_ACCEPTED,
  ...W4B_ACCEPTED,
};

/** A plan step that may also demand a walking direction, or pin the tap to one exact tick. */
type Step = PlanStep & { dir?: number; at?: number };

interface Run {
  saved: number;
  done: boolean;
  at: number[]; // tick each step was applied, -1 if never
  sim: Sim;
}

function play(def: LevelDef, base: Uint8Array, plan: Step[], watch?: (sim: Sim) => void, giveUp = false): Run {
  const sim = new Sim(def, base);
  const at = plan.map(() => -1);
  while (!sim.done && sim.tick < MAX_TICKS) {
    if (giveUp && sim.saved + sim.active < def.need) break; // can no longer pass
    for (let i = 0; i < plan.length; i++) {
      if (at[i] >= 0) continue;
      const p = plan[i];
      const w = sim.walkers[p.w];
      if (!w) continue;
      if (p.at !== undefined && sim.tick !== p.at) continue;
      if (p.t !== undefined && sim.tick < p.t) continue;
      if (p.dir !== undefined && w.dir !== p.dir) continue;
      if (p.x !== undefined && (w.x - p.x) * w.dir < 0) continue;
      if (p.y !== undefined && w.y < p.y) continue;
      if (sim.assign(w, p.s)) at[i] = sim.tick;
    }
    watch?.(sim);
    sim.step();
  }
  return { saved: sim.saved, done: sim.done, at, sim };
}

type Grade = '#' | '+' | 's' | 'x';
const grade = (def: LevelDef, r: Run): Grade => (r.saved >= def.best ? '#' : r.saved >= def.need ? '+' : r.done ? 'x' : 's');
const GRADE_NAME: Record<Grade, string> = { '#': 'best', '+': 'need', s: 'stall', x: 'too few' };

/** Where a walker is, tick by tick, and whether it could take a skill then. */
interface Spot {
  tick: number;
  x: number;
  y: number;
  dir: number;
}

/** The ticks at which walker `w` could take skill `s` in a run of `plan`, with its position. */
function chances(def: LevelDef, base: Uint8Array, plan: Step[], w: number, s: number, from = 0, to = MAX_TICKS): Spot[] {
  const out: Spot[] = [];
  play(def, base, plan, (sim) => {
    const k = sim.walkers[w];
    if (k && sim.tick >= from && sim.tick <= to && sim.canAssign(k, s)) out.push({ tick: sim.tick, x: k.x, y: k.y, dir: k.dir });
  });
  return out;
}

/**
 * What a first-time player would try for each step: tap right at the obstacle the step deals with.
 * x: tap when the walker reaches this x (heading the stored way). tAfter: tap this many ticks after the
 * n-th event of a kind in the stored run (e.g. right when the first bridge is finished).
 */
type Naive = { x?: number; tAfter?: { ev: 'buildEnd'; n: number; wait: number }; why: string };
const NAIVE: Record<string, (Naive | null)[]> = {
  '1-1': [{ x: 256, why: 'Borer touching the hill' }],
  '1-2': [{ x: 326, why: 'Graver right above the exit' }],
  '1-3': [{ x: 243, why: 'Bygger at the gap edge' }],
  '1-4': [{ x: 394, why: 'Stopper at the lava edge' }],
  '1-5': Array.from({ length: 8 }, () => ({ x: 296, why: 'Klatrer at the wall' })),
  '1-6': Array.from({ length: 10 }, () => ({ x: 234, why: 'Svæver at the drop' })),
  '2-1': Array.from({ length: 10 }, () => ({ x: 246, why: 'Springer at the gap edge' })),
  '2-2': [{ x: 290, why: 'Skråborer right before the bedrock' }],
  '2-3': [
    { x: 298, why: 'Bygger at the gap edge' },
    { x: 290, why: 'Stopper right behind the builder' },
    { tAfter: { ev: 'buildEnd', n: 0, wait: 15 }, why: 'Stopper builds as soon as the first bridge ends' },
  ],
  '2-4': [
    { x: 326, why: 'Borer touching the pillar' },
    { x: 456, why: 'Graver just past the bedrock' },
    { x: 534, why: 'Borer touching the mound' },
  ],
  '3-1': [
    ...Array.from({ length: 8 }, () => ({ x: 196, why: 'Svæver at the ledge edge' })),
    { x: 276, why: 'Bygger at the island edge' },
    { x: 262, why: 'Stopper right behind the builder' },
    { tAfter: { ev: 'buildEnd', n: 0, wait: 15 }, why: 'Stopper builds as soon as the first bridge ends' },
  ],
  '3-2': [
    { x: 224, why: 'Borer touching the pillar' },
    { x: 336, why: 'Bygger at the lava edge' },
    { x: 322, why: 'Stopper right behind the builder' },
    { tAfter: { ev: 'buildEnd', n: 0, wait: 0 }, why: 'Skråborer the moment the bridge is done' },
    { tAfter: { ev: 'buildEnd', n: 0, wait: 15 }, why: 'Stopper builds as soon as the first bridge ends' },
  ],
  // World 4: the hints send children to the lamps, so the naive tap is "at the lamp, heading the stored way".
  '4-1': [180, 330, 475].map((x) => ({ x, why: 'Graver under the lamp' })),
  '4-2': [118, 236, 362].map((x) => ({ x, why: 'Borer at the lamp, heading for the wall' })),
  '4-3': [
    { x: 160, why: 'Borer at the lamp' },
    { x: 350, why: 'Graver under the lamp' },
    { x: 420, why: 'Borer at the lamp' },
    { x: 575, why: 'Graver under the lamp' },
  ],
  '4-4': [146, 282, 418].map((x) => ({ x, why: 'Skråborer at the lamp, heading down the ramp' })),
  '4-5': [
    { x: 126, why: 'Borer at the lamp' },
    { x: 480, why: 'Graver under the lamp' },
    { x: 292, why: 'Skråborer at the lamp' },
    { x: 168, why: 'Borer at the lamp' },
  ],
  '4-6': [
    { x: 126, why: 'Borer at the lamp' },
    { x: 352, why: 'Skråborer at the lamp' },
    { x: 520, why: 'Graver under the lamp' },
    { x: 388, why: 'Skråborer at the lamp' },
    { x: 270, why: 'Borer at the lamp' },
  ],
};

/** Contiguous stretch of taps around index `mid` that pass `ok`. */
function windowAround(spots: Spot[], res: Grade[], mid: number, ok: (g: Grade) => boolean): Spot[] {
  if (mid < 0 || !ok(res[mid])) return [];
  let lo = mid;
  let hi = mid;
  while (lo > 0 && ok(res[lo - 1]) && spots[lo - 1].tick === spots[lo].tick - 1) lo--;
  while (hi < spots.length - 1 && ok(res[hi + 1]) && spots[hi + 1].tick === spots[hi].tick + 1) hi++;
  return spots.slice(lo, hi + 1);
}

const xSpan = (w: Spot[]) => (w.length ? Math.max(...w.map((s) => s.x)) - Math.min(...w.map((s) => s.x)) + 1 : 0);
const fmtWin = (w: Spot[]) => {
  if (!w.length) return 'none';
  const xs = w.map((s) => s.x);
  return `x ${Math.min(...xs)}..${Math.max(...xs)} (${xSpan(w)}u ${w.length}t)`;
};
const arrow = (d: number) => (d > 0 ? '→' : '←');

/** Runs of equal (direction, grade) along a walker's life. */
function segments(spots: Spot[], res: Grade[]): { a: number; b: number }[] {
  const out: { a: number; b: number }[] = [];
  for (let i = 0; i < spots.length; i++) {
    const last = out[out.length - 1];
    if (last && res[last.b] === res[i] && spots[last.b].dir === spots[i].dir) last.b = i;
    else out.push({ a: i, b: i });
  }
  return out;
}

/** Skills left over once the stored solution has used its share. */
function spares(def: LevelDef): number[] {
  const left = def.skills.slice();
  for (const p of def.solution ?? []) left[p.s]--;
  return left;
}

/** One extra tap of a spare skill, on any walker, any time after `after`, that lifts the run back to `need`. */
function rescue(def: LevelDef, base: Uint8Array, plan: Step[], after: number): string {
  const left = spares(def);
  const skills = left.map((n, s) => (n > 0 ? s : -1)).filter((s) => s >= 0);
  if (!skills.length) return 'no spare skill: rewind only';
  // Where everyone is in the failed run, sampled every 30 ticks; walkers bunched on one spot count once.
  const samples: { tick: number; w: number; x: number; y: number; dir: number }[] = [];
  play(def, base, plan, (sim) => {
    if (sim.tick < after || (sim.tick - after) % 30 !== 0 || sim.tick > after + 1500) return;
    const seen = new Set<number>();
    for (const w of sim.walkers) {
      const key = (w.x >> 2) * 4096 + (w.y >> 2) * 2 + (w.dir > 0 ? 1 : 0);
      if (w.st < 12 && !seen.has(key)) {
        seen.add(key);
        samples.push({ tick: sim.tick, w: w.id, x: w.x, y: w.y, dir: w.dir });
      }
    }
  });
  for (const s of skills) {
    for (const c of samples) {
      const r = play(def, base, [...plan, { w: c.w, s, at: c.tick }], undefined, true);
      if (r.at[plan.length] >= 0 && r.saved >= def.need) return `rescued: ${SKILL_NAMES[s]} on w${c.w} ${arrow(c.dir)} at (${c.x},${c.y}) → ${r.saved}`;
    }
  }
  return 'NOT rescued by one spare tap';
}

function analyse(def: LevelDef): { lines: string[]; rows: string[] } {
  const out: string[] = [];
  const rows: string[] = [];
  const flags: string[] = [];
  const notes: string[] = [];
  const base = buildMask(def);
  const sol: Step[] = (def.solution ?? []).map((p) => ({ ...p }));
  const ref = play(def, base, sol);
  out.push(`${def.id} ${def.name}: need ${def.need}, best ${def.best} of ${def.total}; stored solution saves ${ref.saved}`);

  sol.forEach((p, i) => {
    const T = ref.at[i];
    const others = sol.filter((_, j) => j !== i);
    const critical = play(def, base, others).saved < def.need;
    const par = p.x === undefined && p.t !== undefined ? 't' : 'x';
    const name = SKILL_NAMES[p.s];
    const withTap = (at: number) => sol.map((q, j) => (j === i ? { w: q.w, s: q.s, at } : q));
    // The walker's chances in a run where this step is held back; identical to the stored run up to T.
    // They start once the walker has taken its earlier steps (a release comes after the Stopper, say).
    const from = Math.max(0, ...sol.map((q, j) => (j < i && q.w === p.w ? ref.at[j] + 1 : 0)));
    const life = chances(def, base, others, p.w, p.s, from, T + (critical ? LIFE_AFTER : SPAN));
    const tried = new Map<number, Grade | null>();
    const tryAt = (tick: number) => {
      if (!tried.has(tick)) {
        const r = play(def, base, withTap(tick));
        tried.set(tick, r.at[i] >= 0 ? grade(def, r) : null);
      }
      return tried.get(tick)!;
    };
    const near = life.filter((c) => Math.abs(c.tick - T) <= SPAN && tryAt(c.tick) !== null);
    const res = near.map((c) => tryAt(c.tick)!);
    const mid = near.findIndex((c) => c.tick === T);
    const needW = windowAround(near, res, mid, (g) => g === '#' || g === '+');
    const bestW = windowAround(near, res, mid, (g) => g === '#');
    const room = (k: number) => (par === 't' ? needW.length >= MIN_T_WINDOW * k : xSpan(needW) >= MIN_X_WINDOW * k || needW.length >= MIN_T_WINDOW * 2 * k);
    if (critical && !room(1)) flags.push(`step ${i} (${name}): need-window ${fmtWin(needW)} is too tight`);

    // Naive tap.
    let naive = '-';
    const nv = NAIVE[def.id]?.[i];
    if (nv) {
      const q: Step = { ...p };
      if (nv.x !== undefined) {
        q.x = nv.x;
        q.y = undefined;
        q.dir = near[mid]?.dir;
      }
      if (nv.tAfter) {
        const at = tickOfEvent(def, base, ref.sim, nv.tAfter.ev, nv.tAfter.n);
        if (at >= 0) {
          q.at = at + nv.tAfter.wait;
          q.t = q.x = q.y = undefined;
        }
      }
      const plan = sol.map((s, j) => (j === i ? q : s));
      const r = play(def, base, plan);
      naive = r.at[i] < 0 ? 'never applies' : `${GRADE_NAME[grade(def, r)]} ${r.saved}/${def.total}`;
      if (critical && r.saved < def.need) {
        const fix = r.at[i] < 0 ? 'NOT' : rescue(def, base, plan, r.at[i]);
        naive += fix.startsWith('rescued') ? ', then ' + fix : '';
        if (!fix.startsWith('rescued')) flags.push(`step ${i} (${name}): naive tap fails (${nv.why}) and ${fix}`);
      }
    }

    out.push(
      `  step ${i} ${name} on w${p.w}${critical ? '' : ' (not critical)'}: stored ${par === 't' ? 't ' + p.t : 'x ' + p.x}${p.y !== undefined ? ' y≥' + p.y : ''}, tapped at t${T}`,
    );
    out.push(`    need-window ${fmtWin(needW)}   best-window ${fmtWin(bestW)}   naive: ${naive}`);
    rows.push(`${def.id.padEnd(4)} ${String(i).padStart(2)} ${name.padEnd(10)} ${(critical ? 'yes' : 'no').padEnd(4)} ${fmtWin(needW).padEnd(26)} ${fmtWin(bestW).padEnd(26)} ${naive}`);

    // Whole life of a critical step's walker: where does the tap fail, and can a spare skill still save the run?
    if (!critical) return;
    const sampled = life.filter((c) => (c.tick % LIFE_STRIDE === 0 || c.tick === T) && tryAt(c.tick) !== null);
    const lres = sampled.map((c) => tryAt(c.tick)!);
    const segs = segments(sampled, lres);
    const xr = (g: { a: number; b: number }) => {
      const xs = sampled.slice(g.a, g.b + 1).map((c) => c.x);
      return `${Math.min(...xs)}..${Math.max(...xs)}`;
    };
    const failed = (g: { a: number }) => lres[g.a] === 's' || lres[g.a] === 'x';
    const map = segs.map((g) => `${arrow(sampled[g.a].dir)}${xr(g)}${lres[g.a]}`);
    out.push(`    whole life (${sampled.length} taps, ${lres.filter((g) => g === 's' || g === 'x').length} fail; # best, + need, s stall, x too few): ${map.join(' ')}`);
    // The stretches right before and after the window are the misses of a player who has the right idea.
    const hit = segs.findIndex((g) => sampled[g.a].tick <= T && sampled[g.b].tick >= T);
    let first = hit;
    let last = hit;
    while (first > 0 && !failed(segs[first - 1])) first--;
    while (last >= 0 && last < segs.length - 1 && !failed(segs[last + 1])) last++;
    segs.forEach((g, k) => {
      if (!failed(g) || sampled[g.b].tick - sampled[g.a].tick + 1 < MIN_MISS) return;
      // Judge the stretch by its tap nearest the stored one: the likeliest miss, and the hardest to rescue late.
      const m = sampled[Math.abs(sampled[g.a].tick - T) < Math.abs(sampled[g.b].tick - T) ? g.a : g.b];
      const plan = withTap(m.tick);
      const rr = play(def, base, plan);
      const what = `${arrow(m.dir)} x ${xr(g)} (${GRADE_NAME[lres[g.a]]}, e.g. t${m.tick} at (${m.x},${m.y}) saves ${rr.saved}, lost ${rr.sim.lost})`;
      const fix = rescue(def, base, plan, m.tick);
      out.push(`      fails ${what}: ${fix}`);
      if (fix.startsWith('rescued')) return;
      // A near miss on the stored pass that cannot be undone is a lock-up when a spare of the same skill is left
      // (the player still holds the right tool), and unforgiving when the window is narrow. Else noted only.
      const miss = hit >= 0 && (k === first - 1 || k === last + 1) && m.dir === sampled[segs[hit].a].dir;
      const why = ACCEPTED[def.id]?.[i];
      if (miss && (spares(def)[p.s] > 0 || !room(ROOMY)) && !why) flags.push(`step ${i} (${name}): ${what} cannot be rescued`);
      else notes.push(`step ${i} (${name}): ${what} cannot be rescued${miss && why ? ` (accepted: ${why})` : ''}`);
    });
  });

  // Skills the stored plan can do without.
  for (const s of new Set(sol.map((p) => p.s))) {
    const saved = play(def, base, sol.filter((p) => p.s !== s)).saved;
    if (saved < def.need) continue;
    const msg = `${SKILL_NAMES[s]} is optional: the stored plan without it saves ${saved}`;
    (LESSON[def.id]?.includes(s) ? flags : notes).push(msg);
  }

  // The whole plan on later walkers.
  const shifted: string[] = [];
  const maxW = Math.max(...sol.map((p) => p.w));
  for (let k = 1; k <= 3 && maxW + k < def.total; k++) shifted.push(`+${k}: ${play(def, base, sol.map((p) => ({ ...p, w: p.w + k }))).saved}`);
  out.push(`  plan shifted onto later walkers: ${shifted.join('  ') || '-'}`);

  // Pure traps: skills in the budget that no single tap makes useful.
  const used = new Set(sol.map((p) => p.s));
  def.skills.forEach((n, s) => {
    if (n <= 0 || used.has(s)) return;
    let useful = '';
    outer: for (const w of [0, 1]) {
      for (const dir of [1, -1]) {
        for (let x = 30; x <= def.w - 30; x += 6) {
          const tap: Step = { w, s, x, dir };
          if (play(def, base, [tap]).saved >= def.need) {
            useful = `alone on w${w} ${arrow(dir)} at x ${x}`;
            break outer;
          }
          for (let j = 0; j < sol.length; j++) {
            if (play(def, base, [...sol.filter((_, k) => k !== j), tap]).saved >= def.need) {
              useful = `instead of step ${j}, on w${w} ${arrow(dir)} at x ${x}`;
              break outer;
            }
          }
        }
      }
    }
    if (useful) out.push(`  ${SKILL_NAMES[s]} (unused by the solution) can help: ${useful}`);
    else flags.push(`${SKILL_NAMES[s]} x${n} is a pure trap: no tested tap makes it useful`);
  });

  for (const n of notes) out.push(`  ~~ ${n}`);
  for (const f of flags) out.push(`  !! ${f}`);
  if (!flags.length) out.push('  ok');
  return { lines: out, rows };
}

/** Tick of the n-th event of a kind when the stored run is replayed (events carry no tick). -1 if it never happens. */
function tickOfEvent(def: LevelDef, base: Uint8Array, ref: Sim, kind: string, n: number): number {
  const sim = new Sim(def, base);
  sim.inputs = ref.inputs.slice();
  let seen = 0;
  while (sim.tick < ref.tick) {
    sim.events.length = 0;
    sim.step();
    for (const e of sim.events) if (e.k === kind && seen++ === n) return sim.tick;
  }
  return -1;
}

const only = process.argv.slice(2);
const table: string[] = [];
for (const def of LEVELS) {
  if (only.length && !only.includes(def.id)) continue;
  const { lines, rows } = analyse(def);
  console.log(lines.join('\n') + '\n');
  table.push(...rows);
}
console.log('level step skill   crit need-window                best-window                naive');
console.log(table.join('\n'));
