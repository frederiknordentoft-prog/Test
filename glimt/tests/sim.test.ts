import { describe, expect, it } from 'vitest';
import { LEVELS } from '../src/levels/levels';
import { MAX_FALL } from '../src/sim/constants';
import { buildMask } from '../src/sim/level';
import { runPlan } from '../src/sim/plan';
import { Sim } from '../src/sim/sim';
import { Terrain } from '../src/sim/terrain';

describe('terrain', () => {
  it('undo log restores every change', () => {
    const t = new Terrain(40, 30);
    t.fillRect(0, 10, 39, 29, 1);
    const before = t.mask.slice();
    const mark = t.logLen;
    t.clearRect(5, 5, 20, 20);
    t.fillRect(0, 0, 10, 4, 3);
    expect(t.mask).not.toEqual(before);
    t.undoTo(mark);
    expect(t.mask).toEqual(before);
  });
});

describe.each(LEVELS.map((l) => [l.id, l] as const))('level %s', (_id, def) => {
  const base = buildMask(def);

  it('has sane geometry', () => {
    const t = new Terrain(def.w, def.h, base.slice());
    for (const s of def.start) {
      expect(t.solid(s.x, s.y)).toBe(false);
      let y = s.y;
      while (y < def.h && !t.solid(s.x, y + 1)) y++;
      expect(y - s.y).toBeLessThanOrEqual(MAX_FALL);
    }
    for (const e of def.exits) {
      expect(t.solid(e.x, e.y)).toBe(false);
      expect(t.solid(e.x, e.y + 1) || t.solid(e.x, e.y + 2) || t.solid(e.x, e.y + 3)).toBe(true);
    }
    expect(def.need).toBeLessThanOrEqual(def.good);
    expect(def.good).toBeLessThanOrEqual(def.best);
    expect(def.best).toBeLessThanOrEqual(def.total);
  });

  it('is solved for three stars by its stored solution', () => {
    const sim = runPlan(def, def.solution, 30000, base);
    expect(sim.done).toBe(true);
    expect(sim.saved).toBeGreaterThanOrEqual(def.best);
    expect(sim.stars()).toBe(3);
  });

  it('is not solved by doing nothing', () => {
    const sim = new Sim(def, base);
    while (!sim.done && sim.tick < 12000) sim.step();
    expect(sim.saved).toBeLessThan(def.need);
  });

  it('replays recorded inputs to the identical state', () => {
    const played = runPlan(def, def.solution, 30000, base);
    const replay = new Sim(def, base);
    replay.inputs = played.inputs.slice();
    while (replay.tick < played.tick) replay.step();
    expect(replay.hash()).toBe(played.hash());
  });

  it('rewinds to exactly the earlier state', () => {
    const played = runPlan(def, def.solution, 30000, base);
    const end = Math.min(played.tick, 900);
    const at = [Math.floor(end * 0.3), Math.floor(end * 0.55) + 7, end - 1];
    // Reference hashes from a fresh replay.
    const ref = new Sim(def, base);
    ref.inputs = played.inputs.slice();
    const want = new Map<number, number>();
    while (ref.tick <= end) {
      if (at.includes(ref.tick)) want.set(ref.tick, ref.hash());
      ref.step();
    }
    const sim = new Sim(def, base);
    sim.inputs = played.inputs.slice();
    while (sim.tick < end) sim.step();
    for (const t of [...at].reverse()) {
      sim.rewindTo(t);
      expect(sim.tick).toBe(t);
      expect(sim.hash()).toBe(want.get(t));
    }
    // Playing forward again from the rewound point (same inputs) ends where the original did.
    while (!sim.done && sim.tick < 30000) sim.step();
    expect(sim.saved).toBe(played.saved);
    expect(sim.hash()).toBe(played.hash());
  });
});
