import { describe, expect, it } from 'vitest';
import { LEVELS } from '../src/levels/levels';
import { KEYFRAME_EVERY, S_BURN, SK_DIG, SK_MINE } from '../src/sim/constants';
import type { LevelDef, Shape } from '../src/sim/level';
import { planTick } from '../src/sim/plan';
import { previewPath } from '../src/sim/preview';
import { Sim } from '../src/sim/sim';

const def = LEVELS.find((l) => l.id === '2-2')!;

/** Plays `d` until walker 0 has walked to x and can take `skill`; fails instead of hanging if it never does. */
function at(x: number, { d = def, skill = SK_MINE, plan = false } = {}): Sim {
  const sim = new Sim(d);
  const todo = plan ? (d.solution ?? []).filter((p) => p.w !== 0) : [];
  for (let t = 0; t < 3000; t++) {
    const w = sim.walkers[0];
    if (w && w.x >= x && sim.canAssign(w, skill)) return sim;
    planTick(sim, todo);
    sim.step();
  }
  throw new Error(`walker 0 never reached x=${x} able to take skill ${skill}`);
}

// Small hand-made levels, so these tests do not depend on how the real levels are laid out.
const rect = (x: number, y: number, w: number, h: number, m?: 'steel'): Shape => ({ k: 'rect', x, y, w, h, r: 0, m });
const tiny = (shapes: Shape[], skill: number, extra: Partial<LevelDef> = {}): LevelDef => ({
  id: 'tiny', name: '', world: 0, hint: '', w: 240, h: 160, seed: 1, total: 1, need: 1, good: 1, best: 1, rate: 30,
  skills: [0, 1, 2, 3, 4, 5, 6, 7].map((k) => (k === skill ? 1 : 0)), start: [{ x: 20, y: 30 }], exits: [{ x: 220, y: 40 }],
  shapes, ...extra,
});

describe('aim path preview', () => {
  it('matches what the real walker then does, tick by tick', () => {
    const sim = at(190, { plan: true });
    const w = sim.walkers[0];
    const p = previewPath(sim, w, SK_MINE, 300)!;
    expect(p).not.toBeNull();
    const n = p.points.length / 2;
    expect(n).toBeGreaterThan(30);
    const real = [w.x, w.y];
    expect(sim.assign(w, SK_MINE)).toBe(true);
    for (let i = 1; i < n; i++) {
      sim.step();
      real.push(w.x, w.y);
    }
    expect(real).toEqual(p.points);
  });

  it('leaves the real sim untouched', () => {
    const sim = at(200);
    expect(sim.events.length).toBeGreaterThan(0); // nobody drains them here, so they must survive
    const hash = sim.hash();
    const inputs = sim.inputs.length;
    const events = sim.events.slice();
    const keys = (Reflect.get(sim, 'keys') as { tick: number }[]).map((k) => k.tick);
    const log = sim.terrain.logLen;
    const w = sim.walkers[0];
    const pos = [w.x, w.y, w.st, w.dir];
    expect(previewPath(sim, w, SK_MINE)).not.toBeNull();
    expect(sim.hash()).toBe(hash);
    expect(sim.inputs.length).toBe(inputs);
    expect(sim.events).toEqual(events);
    expect((Reflect.get(sim, 'keys') as { tick: number }[]).map((k) => k.tick)).toEqual(keys);
    expect(sim.terrain.logLen).toBe(log);
    expect(sim.walkers[0]).toBe(w);
    expect([w.x, w.y, w.st, w.dir]).toEqual(pos);
    for (let i = 0; i < KEYFRAME_EVERY; i++) sim.step(); // the real sim still keeps its rewind history
    expect((Reflect.get(sim, 'keys') as unknown[]).length).toBe(keys.length + 1);
  });

  it('reports a bedrock stop for a Skråborer that runs into bedrock', () => {
    // Flat earth with a bedrock block under the surface a little ahead.
    const d = tiny([rect(0, 60, 240, 100), rect(60, 66, 40, 94, 'steel')], SK_MINE, { exits: [{ x: 220, y: 59 }] });
    const sim = at(30, { d });
    const p = previewPath(sim, sim.walkers[0], SK_MINE)!;
    expect(p.end.kind).toBe('clang');
    expect(p.end.x).toBeGreaterThan(55);
    expect(p.end.x).toBeLessThan(70);
  });

  it('ends in death, not a done ring, when the walker hops down ledges into lava after the job', () => {
    // A Graver breaks through a thin floor onto a staircase of short drops above lava: a few steps on
    // each ledge, never long enough on foot to count as a finished job.
    const shapes = [rect(0, 40, 80, 5), rect(180, 50, 60, 110)];
    for (let i = 0; i < 8; i++) shapes.push(rect(60 + 4 * i, 56 + 8 * i, 4, 110));
    const d = tiny(shapes, SK_DIG, { hazards: [{ x: 92, y: 120, w: 88, h: 40, kind: 'lava' }] });
    const sim = at(64, { d, skill: SK_DIG });
    const w = sim.walkers[0];
    const p = previewPath(sim, w, SK_DIG)!;
    expect(p.end.kind).toBe('die');
    sim.assign(w, SK_DIG);
    for (let i = 0; i < 400 && w.st !== S_BURN; i++) sim.step();
    expect(w.st).toBe(S_BURN);
    expect([p.end.x, p.end.y]).toEqual([w.x, w.y]);
  });

  it('shows nothing for skills without a path or walkers that cannot take one', () => {
    const sim = at(150);
    const w = sim.walkers[0];
    expect(previewPath(sim, w, 3)).toBeNull(); // Stopper: no path
    sim.skills[SK_MINE] = 0;
    expect(previewPath(sim, w, SK_MINE)).toBeNull();
  });
});
