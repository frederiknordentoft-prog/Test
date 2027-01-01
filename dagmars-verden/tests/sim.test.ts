import { describe, expect, test } from 'vitest';
import type { SimInput } from '../src/core/types';
import { PAGE_ORDER } from '../src/core/palette';
import { rng } from '../src/core/rng';
import { PAGES } from '../src/pages';
import { COYOTE, INK_TIME, createBody, stepBody, type Body, type BodyEventKind, type BodyMode } from '../src/sim/body';
import { playPage } from '../src/sim/bot';
import { lightsOf } from '../src/sim/light';
import { profileAt, VOID, type PageDef, type Profile } from '../src/sim/page';
import { PageRun } from '../src/sim/run';
import { livePage } from '../src/sim/things';
import { ARCHETYPES, archetype, make } from './archetypes';
import { host, settle } from './host';

const DT = 1 / 60;
const go = (move = 1, jump = false, hold = false): SimInput => ({ move, jump, hold });
const flat: Profile = [[-50, 0], [200, 0]];
const page = (ground: Profile, extra: Partial<PageDef> = {}): PageDef => ({
  ...PAGES.shore, width: 150, ground, ceilings: [], ledges: [], zones: [], checkpoints: [{ x: 5, y: 0 }], ...extra,
});
const hole = (w: number): Profile => [[-50, 0], [20, 0], [20, VOID], [20 + w, VOID], [20 + w, 0], [200, 0]];
const wall = (h: number): Profile => [[-50, 0], [20, 0], [20, -h], [200, -h]];
const spawn = (name: string, x = 5, y = 0) => { const c = archetype(name); return createBody(c.rig, c.a, x, y); };
const had = (b: Body, k: BodyEventKind) => b.events.slice(0, b.eventCount).some((e) => e.kind === k);
/** Steps until `until` or n ticks. Returns ticks used. */
function run(b: Body, p: PageDef, input: SimInput, n: number, until: () => boolean = () => false): number {
  for (let i = 0; i < n; i++) { stepBody(b, input, p); if (until()) return i + 1; }
  return n;
}
function apex(b: Body, p: PageDef): number {
  stepBody(b, go(0, true), p);
  let top = b.y;
  run(b, p, go(0), 200, () => { top = Math.min(top, b.y); return b.mode === 'ground'; });
  return -top;
}

describe('controller', () => {
  test('same input, same path, to the last bit', () => {
    const path = () => {
      const out: number[] = [], c = archetype('bird');
      playPage(PAGES.gale, c.rig, c.a, { seconds: 40, onTick: ({ body: b }) => out.push(b.x, b.y, b.vx, b.vy, b.pitch) });
      return out;
    };
    expect(path()).toEqual(path());
  });

  test('reaches the promised jump height', () => {
    for (const n of ARCHETYPES) {
      const b = spawn(n), h = apex(b, page(flat));
      expect(h, n).toBeGreaterThan(b.a.jumpHeight - 0.1);
      expect(h, n).toBeLessThan(b.a.jumpHeight + 0.5);
    }
  });

  test('coyote time: jumps just after the edge, not much later', () => {
    const jumpsAfter = (late: number) => {
      const b = spawn('long legs', 15), p = page(hole(30));
      run(b, p, go(), 300, () => b.mode === 'air');
      run(b, p, go(), Math.round(late / DT));
      stepBody(b, go(1, true), p);
      return had(b, 'jump');
    };
    expect(jumpsAfter(0)).toBe(true);
    expect(jumpsAfter(COYOTE - 0.03)).toBe(true);
    expect(jumpsAfter(COYOTE + 0.05)).toBe(false);
  });

  test('jump buffer: a press just before landing counts, an early one does not', () => {
    const jumpsAgain = (early: number) => {
      const p = page(flat), probe = spawn('long legs');
      stepBody(probe, go(0, true), p);
      const air = run(probe, p, go(0), 300, () => probe.mode === 'ground');
      const b = spawn('long legs');
      stepBody(b, go(0, true), p);
      run(b, p, go(0), air - Math.round(early / DT));
      stepBody(b, go(0, true), p);
      let again = false;
      run(b, p, go(0), 30, () => (again ||= had(b, 'jump')));
      return again;
    };
    expect(jumpsAgain(0.1)).toBe(true);
    expect(jumpsAgain(0.25)).toBe(false);
  });

  test('three flaps per airtime, given back on landing', () => {
    const b = spawn('bird'), p = page(flat);
    let flaps = 0;
    for (let i = 0; i < 60; i++) { stepBody(b, go(0, i % 8 === 0), p); if (had(b, 'flap')) flaps++; }
    expect(flaps).toBe(3);
    run(b, p, go(0), 400, () => b.mode === 'ground');
    expect(b.flapsLeft).toBe(3);
  });

  test('holding glides, letting go falls', () => {
    const fall = (hold: boolean) => { const b = spawn('bird', 5), p = page(flat); stepBody(b, go(1, true), p); return run(b, p, go(1, false, hold), 600, () => b.mode === 'ground'); };
    expect(fall(true)).toBeGreaterThan(fall(false) * 1.4);
  });

  test('a throw keeps its speed when the finger leaves the glass', () => {
    const b = spawn('long legs'), p = page(flat);
    run(b, p, go(), 60);
    stepBody(b, go(1, true), p);
    const v = b.vx;
    run(b, p, go(0), 30);
    expect(b.vx).toBeCloseTo(v, 1);
  });

  test('turns within a fifth of a second', () => {
    for (const n of ['long legs', 'many legs', 'giant', 'long snake', 'bird']) {
      const b = spawn(n, 50), p = page(flat);
      run(b, p, go(), 90);
      expect(run(b, p, go(-1), 60, () => b.vx < -0.5 * b.a.walkSpeed) * DT, n).toBeLessThan(0.2);
    }
  });

  test('a ball gains speed downhill and keeps rolling', () => {
    const b = spawn('ball', 10, 0), p = page([[-50, 0], [10, 0], [50, 15], [200, 15]]);
    run(b, p, go(), 600, () => b.x > 48);
    expect(b.vx).toBeGreaterThan(b.a.walkSpeed * 1.2);
    run(b, p, go(0), 30);
    expect(b.vx).toBeGreaterThan(5);
  });
});

describe('the ground', () => {
  test('a body as long as the hole walks across it; a shorter one falls and returns as ink within 0.8 s', () => {
    for (const w of [5, 7, 9]) for (const over of [0, -0.8]) {
      const span = w + over;
      const c = make({ how: 'legs', w: span + 0.5, h: 3, body: 10, leg: 1.5, contacts: [-span / 2, -span / 4, span / 4, span / 2] });
      const b = createBody(c.rig, c.a, 10, 0), p = page(hole(w));
      let ink = 0;
      run(b, p, go(), 900, () => { if (b.mode === 'ink') ink++; return had(b, 'return') || b.x > 24 + w; });
      if (over === 0) { expect(b.x).toBeGreaterThan(24 + w); expect(ink).toBe(0); }
      else { expect(b.x).toBe(10); expect(ink * DT).toBeLessThanOrEqual(0.8); }
    }
    expect(INK_TIME).toBeLessThanOrEqual(0.8);
  });

  test('a near miss is pulled over the edge', () => {
    const p = page([[-50, 0], [20, 0], [20, VOID], [30, VOID], [30, 0], [200, 0]]), b = spawn('small', 29.7, -0.1);
    b.mode = 'air'; b.vy = 4;
    run(b, p, go(0), 8);
    expect(b.mode).toBe('ground');
    expect(b.x).toBeGreaterThan(30);
  });

  test('walks up what its feet can take and stops at more', () => {
    for (const n of ARCHETYPES) for (const extra of [-0.1, 0.15]) {
      if (n === 'blob') continue; // its hops are higher than its feet
      const b = spawn(n, 10), h = Math.max(0.1, b.shape.step + extra);
      run(b, page(wall(h)), go(), 600);
      if (extra < 0) expect(b.x, `${n} over ${h}`).toBeGreaterThan(21);
      else expect(b.x, `${n} at ${h}`).toBeLessThanOrEqual(20);
    }
  });

  test('a long snake rears up a wall of a third of its length', () => {
    const b = spawn('long snake', 10);
    run(b, page(wall(3)), go(), 600);
    expect(b.x).toBeGreaterThan(24);
  });

  test('ledges hold from above and let through from below', () => {
    const p = page(flat, { ledges: [{ x0: 0, x1: 30, y: -3 }] }), b = spawn('long legs', 10);
    stepBody(b, go(0, true), p);
    run(b, p, go(0), 200, () => b.mode === 'ground');
    expect(b.y).toBeCloseTo(-3, 0);
    run(b, p, go(), 600, () => b.x > 32);
    run(b, p, go(0), 60);
    expect(b.y).toBeCloseTo(0, 1);
  });

  test('fits under a rock of its own height, not under a lower one', () => {
    const under = (h: number, x: number) => { const b = spawn('small', 5); run(b, page(flat, { ceilings: [[[10, -9], [10, -h], [20, -h], [20, -9]]] }), go(), 900); return b.x > x; };
    expect(under(2.4, 22)).toBe(true);
    expect(under(2.1, 9.5)).toBe(false);
  });

  test('a tall body on a narrow stance wobbles before it topples, a wide one does not', () => {
    const p = page(flat, { zones: [{ kind: 'topple', rect: { x0: 10, y0: -20, x1: 20, y1: 1 } }] });
    const tall = spawn('long legs', 5), wide = spawn('many legs', 5);
    const warned = run(tall, p, go(), 600, () => had(tall, 'wobble')), fell = run(tall, p, go(), 600, () => tall.mode === 'topple');
    expect(warned).toBeLessThan(600);
    expect(fell * DT).toBeGreaterThan(0.4);
    expect(tall.x).toBeLessThan(20);
    run(wide, p, go(), 600);
    expect(wide.wobble).toBe(0);
    expect(wide.x).toBeGreaterThan(20);
  });

  test('random play: never inside the ground, never through anything, never stuck', () => {
    // The last page twice: while everybody comes, and when it is where they all live.
    for (const [id, restored] of [...PAGE_ORDER.map((id) => [id, false] as const), ['white', true] as const]) for (const n of ARCHETYPES) {
      const c = archetype(n, 'ink'), r = rng(n.length * 31 + id.length), game = new PageRun(PAGES[id], c.rig, c.a, { restored }), g = game.page.ground;
      const input = go();
      for (let i = 0; i < 60 * 60; i++) {
        if (i % 20 === 0) { input.move = r() < 0.7 ? 1 : r() * 2 - 1; input.hold = r() < 0.5; }
        input.jump = r() < 0.04;
        const b = game.body;
        game.step(input); host(game, n.length);
        const at = `${n} on ${id}, tick ${i}, x ${b.x.toFixed(2)}, y ${b.y.toFixed(2)}, ${b.mode}`;
        expect(Number.isFinite(b.x + b.y + b.vx + b.vy + b.pitch), at).toBe(true);
        if (b.mode === 'ink' || b.mode === 'topple') continue;
        expect(Math.abs(b.x - b.px), at).toBeLessThan(0.5);
        const deep = (b.mode === 'air' ? b.y : b.ground) - profileAt(g, b.x);
        expect(deep, at).toBeLessThan(b.mode === 'air' ? b.shape.catchUp + 0.5 : 0.02);
      }
      settle(game, n.length);
      const from = game.body.x;
      let far = 0;
      for (const dir of [1, -1]) for (let i = 0; i < 300; i++) { game.step(go(dir, i % 40 === 0, true)); host(game, n.length); far = Math.max(far, Math.abs(game.body.x - from)); }
      expect(far, `${n} on ${id} stuck at ${from}`).toBeGreaterThan(2);
    }
  }, 300000);
});

describe('monotony', () => {
  const legs = (leg: number, body = 10) => make({ how: 'legs', w: 4, h: leg + 3, body, leg, contacts: [-1.5, 1.5] });
  const high = (c: ReturnType<typeof make>) => apex(createBody(c.rig, c.a, 5, 0), page(flat));
  const sorted = (v: number[]) => v.every((x, i) => i === 0 || x >= v[i - 1]! - 1e-6);
  test('longer legs never jump lower', () => expect(sorted([0.5, 1, 2, 3, 4, 5, 6].map((l) => high(legs(l))))).toBe(true));
  test('more mass never jumps higher', () => expect(sorted([40, 25, 15, 8, 4].map((m) => high(legs(3, m))))).toBe(true));
  test('bigger wings never fall faster', () => {
    const down = [2, 4, 8, 16].map((wing) => {
      const c = make({ how: 'legs', w: 5, h: 3, body: 5, leg: 1, contacts: [-0.5, 0.5], wing }), b = createBody(c.rig, c.a, 5, -10);
      b.mode = 'air';
      return run(b, page(flat), go(0, false, true), 900, () => b.mode === 'ground');
    });
    expect(sorted(down)).toBe(true);
  });
});

describe('a page', () => {
  test('hints come after three and five attempts, and leave once the colour is back', () => {
    const c = archetype('small'), r = new PageRun(PAGES.chasm, c.rig, c.a), seen: string[] = [];
    for (let i = 0; i < 60 * 80 && r.attempts < 5; i++) { r.step(go()); if (r.attempts !== seen.length) seen.push(r.hint); }
    expect(seen).toEqual(['none', 'none', 'look', 'look', 'measure']);
    r.restored = true;
    expect(r.hint).toBe('none');
  });
  test('the creature looks after 90 seconds without progress', () => {
    const c = archetype('small'), r = new PageRun(PAGES.chasm, c.rig, c.a);
    for (let i = 0; i < 60 * 91; i++) r.step(go(0));
    expect(r.hint).toBe('look');
  });
  test('a new creature starts at the last safe place, where it has room', () => {
    const c = archetype('small'), r = new PageRun(PAGES.crevice, c.rig, c.a);
    for (let i = 0; i < 60 * 30 && r.body.x < 45; i++) r.step(go());
    const small = archetype('small');
    r.replace(small.rig, small.a);
    // Not beyond the passage: whoever climbs out must also have fitted in.
    expect(r.body.x).toBeCloseTo(17);
    const wheel = make({ how: 'legs', w: 15, h: 12, body: 60, leg: 3, contacts: [-6, 6] });
    r.replace(wheel.rig, wheel.a);
    expect(r.body.x).toBeLessThan(20);
  });
});

describe('company', () => {
  test('two on the rocking trunk ride it, whoever is led, and neither is ever inside it', () => {
    for (const [n1, n2] of [['giant', 'small'], ['big wheel', 'long legs'], ['blob', 'giant'], ['long snake', 'many legs']] as const) {
      const c = archetype(n1), d = archetype(n2), r = rng(n1.length), game = new PageRun(PAGES.lever, c.rig, c.a), other = createBody(d.rig, d.a, 24, 0), mine = go(), its = go(), g = game.page.ground;
      for (let i = 0; i < 60 * 60; i++) {
        if (i % 25 === 0) { mine.move = r() * 2 - 1; its.move = r() * 2 - 1; mine.hold = its.hold = r() < 0.5; }
        mine.jump = r() < 0.02; its.jump = r() < 0.02;
        const led = game.body, left = led === other ? game.others[0]! : other;
        if (i === 0) game.others = [other]; else if (i % 700 === 0) { game.others = [led]; game.take(left); continue; }
        for (const o of game.others) stepBody(o, its, game.page);
        game.step(mine);
        for (const b of [game.body, ...game.others]) {
          const deep = (b.mode === 'air' ? b.y : b.ground) - profileAt(g, b.x), at = `${n1} and ${n2}, tick ${i}, x ${b.x.toFixed(2)}, ${b.mode}`;
          expect(deep, at).toBeLessThan(b.mode === 'air' ? b.shape.catchUp + 0.5 : 0.02);
          expect(Math.abs(b.y - b.py), at).toBeLessThan(0.6);
        }
      }
    }
  });
  test('each game has its own things, and the pages themselves never move', () => {
    const c = archetype('giant'), was = JSON.stringify(PAGES.lever), a = new PageRun(PAGES.lever, c.rig, c.a), b = new PageRun(PAGES.lever, c.rig, c.a);
    for (let i = 0; i < 60 * 30 && a.page.things!.tilt < 0.9; i++) a.step(go(a.body.x < 22.6 ? 1 : 0));
    expect(a.page.things!.tilt).toBeGreaterThan(0.9);
    expect(b.page.things!.tilt).toBe(0);
    expect(JSON.stringify(PAGES.lever)).toBe(was);
  });
  test('a trunk that has been pressed is a ramp from the start', () => {
    const c = archetype('small'), r = new PageRun(livePage(PAGES.lever, true, true), c.rig, c.a, { restored: true });
    for (let i = 0; i < 60 * 60 && !r.exited; i++) { r.step(go()); expect(r.solution).toBeNull(); }
    expect(r.exited).toBe(true);
  });
});

describe('what is reached is kept', () => {
  const PAST = (['chasm', 'crevice', 'gale', 'pond', 'lever', 'trunk', 'sleeper', 'dark', 'deep', 'thread', 'hand'] as const).map((id) => PAGES[id]), one = archetype('small'), other = archetype('blob');
  /** Solved, and standing at x. */
  const solved = (p: PageDef, x: number) => { const r = new PageRun(p, one.rig, one.a, { restored: true, at: 9 }); r.body.x = x; r.body.y = r.body.ground = profileAt(p.ground, x); return r; };
  test('whoever is drawn on a solved page lands on the side that was reached', () => {
    for (const p of PAST) { const r = solved(p, p.goal.x + 2); r.replace(other.rig, other.a); expect(r.body.x, p.id).toBeGreaterThan(p.obstacle.rect.x1); expect(Math.abs(r.body.x - p.goal.x), p.id).toBeLessThan(9); }
  });
  test('the same one, only changed, stays where it stood', () => {
    for (const p of PAST) { const x = p.goal.x + 4, r = solved(p, x); r.replace(other.rig, other.a, true); expect(r.body.x, p.id).toBe(x); }
  });
  test('on a grey page both begin before the obstacle', () => {
    for (const p of PAST) for (const same of [true, false]) { const r = new PageRun(p, one.rig, one.a); r.replace(other.rig, other.a, same); expect(r.body.x, p.id).toBeLessThan(p.obstacle.rect.x0); }
  });
  test('the book opens where it was closed', () => {
    for (const p of PAST) for (const at of p.checkpoints.keys()) expect(new PageRun(p, one.rig, one.a, { at }).checkpoint(), `${p.id} ${at}`).toBe(at);
  });
  test('nothing happens to somebody who is on the paper, but the trunk still feels it', () => {
    const c = archetype('giant'), r = new PageRun(PAGES.lever, c.rig, c.a), b = r.body;
    for (let i = 0; i < 1200 && b.x < 22.8; i++) r.step(go());
    for (let i = 0; i < 300; i++) r.wait();
    expect(b.x).toBeLessThan(23); expect(r.page.things!.hooked).toBe(true);
    const swims = new PageRun(PAGES.pond, one.rig, one.a);
    for (let i = 0; i < 1200 && swims.body.wet < 0.3; i++) swims.step(go());
    const { x, y } = swims.body;
    for (let i = 0; i < 600; i++) swims.wait();
    expect([swims.body.x, swims.body.y, swims.attempts]).toEqual([x, y, 0]);
  });
  test('somebody new does not land on top of those who are there', () => {
    const r = new PageRun(PAGES.lever, one.rig, one.a), c = archetype('giant');
    r.others = [createBody(c.rig, c.a, 17, 0)];
    r.replace(other.rig, other.a);
    expect(Math.abs(r.body.x - 17)).toBeGreaterThan(3);
  });
});

describe('light', () => {
  const lamp = (w: number, glow: number) => { const c = make({ how: 'legs', w, h: 4, body: 12, leg: 2, contacts: [-1, 1] }); return { ...c, a: { ...c.a, lightRadius: 2 + 1.5 * Math.sqrt(glow) } }; };
  test('only what has glow in it shines, and nobody does as ink; the glow-worms come last', () => {
    const { page: p } = new PageRun(PAGES.dark, archetype('blob').rig, archetype('blob').a), bodies = [lamp(3, 0), lamp(3, 1), lamp(3, 4)].map((c, i) => createBody(c.rig, c.a, 5 * i, 0));
    expect(lightsOf(p, bodies).map((l) => l.r)).toEqual([3.5, 5, PAGES.dark.swarm!.reach]);
    bodies[2]!.mode = 'ink';
    const out = lightsOf(p, bodies), again = lightsOf(p, bodies, out);
    expect(again).toBe(out);
    expect(out.length).toBe(2);
    expect([out[1]!.x, out[1]!.y]).toEqual([p.things!.swarm.x, p.things!.swarm.y]);
  });
  test('the light hangs low enough to fall on what it walks on', () => {
    for (const g of [0.5, 1, 4, 20]) { const c = lamp(3, g), b = createBody(c.rig, c.a, 0, 0), l = lightsOf(PAGES.deep, [b])[0]!; expect(Math.sqrt(l.r ** 2 - l.y ** 2)).toBeGreaterThan(0.8 * l.r); }
  });
});

describe('the hand takes a piece', () => {
  test('another body goes on in the same place, at the same speed', () => {
    const c = archetype('bird'), d = archetype('small'), r = new PageRun(PAGES.hand, c.rig, c.a);
    for (let i = 0; i < 100; i++) r.step(go(1, i === 80));
    const { x, y, vx, vy, mode, clock } = r.body;
    r.shed(d.rig, d.a);
    expect(r.body).toMatchObject({ x, y, vx, vy, mode, clock });
    expect(r.body.a).toBe(d.a); expect(r.body.contactX.length).toBe(d.rig.contacts.length);
    for (let i = 0; i < 300; i++) r.step(go(1));
    expect(r.body.x).toBeGreaterThan(x + 8);
  });
  test('it goes on slowly while somebody draws', () => {
    const c = archetype('small'), far = (slow: boolean) => { const r = new PageRun(PAGES.hand, c.rig, c.a); for (let i = 0; i < 2000 && r.body.x < 30; i++) r.step(go()); const from = r.page.things!.handX; for (let i = 0; i < 60; i++) { if (slow) r.wait(); else r.step(go(0)); } return r.page.things!.handX - from; };
    expect(far(true)).toBeGreaterThan(0);
    expect(far(true)).toBeLessThan(0.4 * far(false));
  });
});

describe('edges', () => {
  test('front feet on the edge pull the body over, and letting go drops it', () => {
    const over = (move: number) => {
      const b = spawn('long and wide', 18.6, 0.6), p = page([[-50, 0], [10, 0], [10, VOID], [20, VOID], [20, 0], [200, 0]]);
      b.mode = 'air'; b.vy = 1; b.vx = 4; b.safe.y = 0;
      stepBody(b, go(1), p);
      expect(b.grab).toBe(1);
      run(b, p, go(move), 60);
      return b.x > 20 && (b.mode as BodyMode) === 'ground';
    };
    expect(over(1)).toBe(true);
    expect(over(0)).toBe(true);
    expect(over(-1)).toBe(false);
  });
  test('a tall body that tiptoes stays up where a hurried one topples', () => {
    const c = make({ how: 'legs', w: 5, h: 9.5, body: 14, leg: 4, contacts: [-1.4, 1.4] });
    const falls = (move: number) => {
      const b = createBody(c.rig, c.a, 34, 0), p = page(flat, { zones: [{ kind: 'topple', rect: { x0: 33, y0: -20, x1: 40, y1: 1 } }] });
      run(b, p, go(move), 900, () => b.x > 41 || b.mode === 'topple');
      return b.mode === 'topple';
    };
    expect(falls(1)).toBe(true);
    expect(falls(0.4)).toBe(false);
  });
});
