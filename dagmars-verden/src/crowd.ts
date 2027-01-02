// Everybody who was ever drawn, on the last page: first they come and build a stair, and afterwards they live there.
// Each has squares of its own: whoever stands further back is smaller, and its page is as much larger, so that it walks there at its own pace without sliding.
import type { Voice } from './audio/api';
import { embody, type Being, type Kit } from './cast';
import { makeFrame, type Frame } from './core/frame';
import { clamp, damp, lerp, smooth, spring } from './core/math';
import { hash, rng, type Rng } from './core/rng';
import type { Drawing, Rig, SimInput, Tern } from './core/types';
import { Wander } from './creature';
import { heap, type Spot } from './creature/heap';
import { rigAsync } from './rig/client';
import { canGlide, createBody, emit, stepBody, type Body } from './sim/body';
import { stairFoot, stairOf, steep } from './sim/finale';
import { lampOf, shines, type Light } from './sim/light';
import { ACT, profileAt, type PageDef, type Profile, type Zone } from './sim/page';

/** So many come close; the rest stay small and further back. */
const NEAR = 40;
/** Size of those who live here: by the path, on the meadow behind it, and further in. */
const HOME = 0.88, MEADOW = 0.68, AFAR = 0.5;
/** Rigs under way at a time, seconds after which nobody waits for one any more, and pictures between two who are painted. */
const ASKED = 2, LOST_S = 7, REST = 3;
/** Texture pixels per tern of somebody as big as drawn, and bytes for everybody. */
const FINE = 74, ROOM = 44e6;
/** So many come one by one, in the order they were drawn. Seconds before the first is seen, between two of those, and from the edge to the stair: for them, and for whoever comes in the throng. */
const SOLO = 9, HEARD = 1.6, GAP = 1, WALKS = 4.4, RUNS = 3;
/** A body that lies in a heap is this high, in parts of its height, and its legs are folded by so much. */
const LYING = 0.68, FOLD = 0.6;
/** Where they stand while the colour runs out, to each side of Viskeren. All of it is in the picture, and dry. */
const GROUP = [45, 73, 93, 102.5] as const;
/** Level meadow with more of it behind the path: there is room for twice as many, and whoever is far away lives nowhere else. */
const MEADOWS: readonly (readonly [Tern, Tern])[] = [[51, 71.5], [94, 102], [131, 149]];
/** Everybody else has a stretch of path, and the dune, where nobody can step back, holds the fewest: where it ends, and how many live on a tern of it. */
const PATHS: readonly (readonly [Tern, Tern, number])[] = [[4, 19, 1], [19, 51, 0.6], ...MEADOWS.map(([a, b]) => [a, b, 1.8] as const), [149, 164, 1]];
/** u 0..1 along all of them. */
function along(ways: readonly (readonly [Tern, Tern, number?])[], u: number): Tern {
  let left = u * ways.reduce((n, [a, b, k = 1]) => n + (b - a) * k, 0);
  for (const [a, b, k = 1] of ways) { if (left <= (b - a) * k) return a + left / k; left -= (b - a) * k; }
  return ways.at(-1)![1];
}
/** Everybody's own page begins here: nobody gets to the end of it. */
const MIDDLE = 500;

const OFF = 0, WALK = 1, CLIMB = 2, PILE = 3, WATCH = 4, LEAVE = 5, LIVE = 6;
type Way = typeof OFF | typeof WALK | typeof CLIMB | typeof PILE | typeof WATCH | typeof LEAVE | typeof LIVE;
/** What it does on its way: nothing in particular, looks round the corner first, stops and looks, says hello. */
type Manner = 'runs' | 'peeps' | 'stops' | 'greets';

type Guest = {
  i: number; drawing: Drawing; r: Rng; near: boolean; way: Way; who: Being | null; body: Body; page: PageDef; mind: Wander; lost: boolean; /** Seconds since its rig was asked for, or -1. */ asked: number;
  /** World = size * own + offset. dy: how far in front of the path it stands. */
  k: number; ox: Tern; oy: Tern; dy: Tern; wx: Tern; wy: Tern; to: number;
  spot: Spot; bed: { w: Tern; h: Tern }; /** Where it runs to, when it sets out, and how fast, parts of its own pace. */ goal: Tern; at: number; pace: number; manner: Manner; halt: number; halted: boolean;
  /** The leap it is in. */ hop: { x0: Tern; y0: Tern; x1: Tern; y1: Tern; t: number; d: number; high: Tern; last: boolean }; rest: number;
  duck: { x: number; v: number }; trod: boolean; tilt: number; lying: number;
  /** Who came just before it. */ after: Guest | null; home: Tern; /** Where it lives: dy and size there. */ deep: Tern; small: number; /** Seconds until a hop, and until it is awake. */ cheer: number; nap: number; awake: number; sail: number; sleepy: number;
  /** Seconds since its last pose, where that was, whether it is in the picture, and how large. */ since: number; px: Tern; py: Tern; seen: boolean; z: number;
  /** As others see it, in the squares of the world. */ shown: Body; lights: Light[]; puppet: SimInput;
};

const box = (d: Drawing) => { let x0 = 99, x1 = -99, y0 = 99, y1 = -99; for (const s of d.strokes) for (const p of s.pts) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); } return { w: Math.max(0.5, x1 - x0 + 0.3), h: Math.max(0.5, y1 - y0 + 0.3) }; };

export class Crowd {
  private readonly all: Guest[]; private readonly base: Profile; private readonly df = makeFrame();
  private f: Frame | null = null; private clock = 0; private coming = -1; private painted = 0; private dead = false; private wet = 0;
  private sway = { x: 0, v: 0 }; private readonly order: Guest[]; private readonly row: [Guest[], Guest[]] = [[], []];
  /** The weather and how dark it is, 0..1 each: set from outside. */
  rain = 0; snow = 0; wind = 0; night = 0;
  /** Those close enough to shine and to be talked to. */
  readonly bodies: Body[] = [];

  /** drawings: oldest first, without the one who is led. settled: the page has its colour, and they have lived here for long. */
  constructor(private k: Kit, private page: PageDef, drawings: readonly Drawing[], private settled: boolean) {
    this.base = page.ground.map(([x, y]) => [x, y]);
    // The newest come close, the very first, and the last one drawn on every page: most likely it is the one who got through.
    const close = new Set(drawings.slice(-NEAR));
    if (drawings.length > NEAR) {
      const last = [...new Set([...drawings.slice(0, SOLO), ...new Map(drawings.map((d) => [d.pageId, d])).values()])].filter((d) => !close.has(d));
      for (const d of last) { close.add(d); close.delete([...close].find((q) => !last.includes(q))!); }
    }
    this.all = drawings.map((d, i) => this.guest(d, i, close.has(d)));
    this.order = [...this.all].sort((a, b) => Number(b.near) - Number(a.near));
    this.settle();
    if (settled) for (const g of this.all) this.moveIn(g);
  }

  private guest(drawing: Drawing, i: number, near: boolean): Guest {
    const r = rng(hash(drawing.id) ^ 0x5eed), nobody = null as unknown as Body;
    return {
      i, drawing, r, near, way: OFF, who: null, body: nobody, page: { ...this.page, things: undefined, ground: [], zones: [], ledges: [], width: 2 * MIDDLE }, mind: null as unknown as Wander, lost: false, asked: -1,
      k: near ? HOME : AFAR, ox: 0, oy: 0, dy: 0, wx: 0, wy: 0, to: near ? HOME : AFAR, spot: { x: 0, up: 0, size: 1, row: 1 }, bed: box(drawing), goal: 0, at: 0, pace: 1, manner: 'runs', halt: 0, halted: false,
      hop: { x0: 0, y0: 0, x1: 0, y1: 0, t: 0, d: 1, high: 0, last: false }, rest: 0, duck: { x: 0, v: 0 }, trod: false, tilt: 0, lying: 0, after: null, home: 0, deep: 0, small: HOME, cheer: 0, nap: 0, awake: 0, sail: 8 + 20 * r(), sleepy: r(),
      since: r() * 0.05, px: 0, py: 0, seen: false, z: 0, shown: nobody, lights: [], puppet: { move: 0, jump: false, hold: false },
    };
  }

  get voices(): Voice[] { return this.all.flatMap((g) => (g.who ? [g.who.voice] : [])); }
  /** How many will come. */
  get size(): number { return this.all.length; }

  // ---- into the world, a few at a time ----

  private load(dt: number): void {
    let asked = 0;
    for (const g of this.order) {
      if (g.asked < 0 || g.who || g.lost) continue;
      if ((g.asked += dt) > LOST_S) this.lose(g); else asked++;
    }
    for (const g of this.order) {
      if (asked >= ASKED) return;
      if (g.asked >= 0) continue;
      g.asked = 0; asked++;
      void rigAsync(g.drawing).then(({ rig }) => { if (!this.dead && !g.who) this.rigged.push({ g, rig }); });
    }
  }
  private readonly rigged: { g: Guest; rig: Rig }[] = [];
  /** Nobody waits for it. Should it come after all, it is welcome. */
  private lose(g: Guest): void { g.lost = true; }

  private paint(f: Frame): void {
    if (--this.painted > 0) return;
    const next = this.rigged.shift();
    if (next) {
      const { g, rig } = next;
      g.who = embody(this.k, g.drawing, rig, this.fineness(g)); g.lost = false;
      g.who.view.page = g.drawing.pageId; g.who.view.plain = !g.near;
      g.body = createBody(rig, g.who.abilities, MIDDLE, 0); g.shown = Object.create(g.body) as Body;
      g.mind = new Wander(g.who.animator.p, 0, 1);
      if (this.settled) this.turnUp(g); else if (this.lying) this.tuck(g);
      this.painted = REST;
      return;
    }
    // Whoever has come nearer since it was painted is painted once more, and whoever is far away gives back what it does not need.
    let bytes = 0, best: Guest | null = null, far: Guest | null = null, need = 1.35;
    for (const g of this.all) {
      if (!g.who) continue;
      const { ppt } = g.who.view, want = this.wanted(g, f);
      bytes += g.who.view.bytes;
      if (g.seen && want / ppt > need) { need = want / ppt; best = g; }
      if (!g.seen && ppt > 1.3 * this.fineness(g) && (!far || ppt > far.who!.view.ppt)) far = g;
    }
    this.bytes = bytes;
    const g = bytes > ROOM ? far : best ?? null;
    if (!g) { this.painted = 10; return; }
    g.who!.view.sharpen(g === best ? this.wanted(g, f) : this.fineness(g));
    this.painted = 2 * REST;
  }
  /** What everybody's textures take. */
  bytes = 0;
  /** For the whole crowd at once, out of the picture. */
  private fineness(g: Guest): number { return Math.max(18, Math.min(g.near ? 48 : 26, 52 * Math.sqrt(20 / Math.max(20, this.all.length)))); }
  private wanted(g: Guest, f: Frame): number { return Math.min(FINE, 1.05 * f.ppt * g.k); }

  // ---- its own squares ----

  /** Stands at x, y of the world, k times as big as drawn. */
  private put(g: Guest, x: Tern, y: Tern, k: number, over: Profile | null = null): void {
    const b = g.body;
    g.k = k; g.wx = x; g.wy = y; g.ox = x - k * b.x; g.oy = y - k * b.y;
    this.lay(g, over);
  }
  /** The ground as it feels it: the land, or what it lies on. */
  private lay(g: Guest, over: Profile | null = null): void {
    const { k, ox, oy, dy, page } = g;
    page.ground = (over ?? this.base).map(([x, y]) => [(x - ox) / k, (y + (over ? 0 : dy) - oy) / k]);
    page.zones = over || g.way < LEAVE ? [] : this.page.zones.map((z): Zone => { const { x0, y0, x1, y1 } = z.rect, rect = { x0: (x0 - ox) / k, y0: (y0 - oy) / k, x1: (x1 - ox) / k, y1: (y1 - oy) / k }; return z.kind === 'wind' ? { ...z, rect, fx: z.fx / k, fy: z.fy / k } : { ...z, rect } as Zone; });
  }
  /** Bigger or smaller, feet where they are. */
  private grow(g: Guest, dt: number): void {
    if (g.k === g.to) return;
    const k = Math.abs(g.k - g.to) < 0.004 ? g.to : damp(g.k, g.to, 2.6, dt);
    this.put(g, g.wx, g.wy, k);
  }
  private floor(x: Tern): Tern { return profileAt(this.base, x); }
  private read(g: Guest): void { const b = g.body; g.wx = g.k * b.x + g.ox; g.wy = g.k * b.y + g.oy; }
  /** From nowhere: out of the picture, or as ink out of the ground. */
  private appear(g: Guest, x: Tern, home = false): void {
    const { animator: a } = g.who!, b = g.body, y = this.floor(x) + g.dy;
    Object.assign(b, { x: MIDDLE, px: MIDDLE, y: 0, py: 0, vx: 0, vy: 0, mode: 'ground', ground: 0, settle: 0, slope: 0, airTime: 0, hopping: false, grab: 0, wet: 0, ledge: -1, eventCount: 0 } satisfies Partial<Body>);
    g.way = home ? LIVE : WALK;
    if (home) g.k = g.to;
    b.facing = home ? (g.r() < 0.5 ? 1 : -1) : 1;
    this.put(g, x, y, g.k);
    a.tumble = 0; g.who!.view.piled = false;
    a.bind(b, () => 0, g.page);
    if (home) { a.dissolve = 1; this.range(g); }
    this.read(g); this.pose(g, 1 / 60);
  }

  // ---- they come ----

  /** They set out, in the order they were drawn. things.there is kept by this class. */
  come(): void {
    const { page, all } = this, giant = page.giant!, n = all.length, near = all.filter((g) => g.near);
    this.coming = 0;
    if (!n) return;
    const spots = heap(near.map(({ bed }) => ({ w: bed.w, h: LYING * bed.h })), stairOf(giant, n), rng(hash(all[0]!.drawing.id)), steep(giant, stairOf(giant, n))), solo = Math.min(n - 1, SOLO), rest = n - 1 - solo;
    near.forEach((g, i) => { g.spot = spots[i]!; });
    all.forEach((g, i) => {
      const { r } = g;
      // First one hears them. Then each has a moment alone in all the white. After those they come quicker and quicker, until they all come at once.
      g.at = HEARD + GAP * Math.min(i, solo) + (i ? 0.5 : 0) + (i > solo ? 12 * (1 - Math.exp(-rest / 25)) * (1 - (1 - (i - solo) / rest) ** 2) : 0);
      g.after = i && i <= solo ? all[i - 1]! : null;
      g.manner = i === 0 ? 'stops' : i >= n - 2 && g.near ? 'greets' : i < SOLO ? (['runs', 'stops', 'runs', 'greets', 'peeps', 'runs', 'stops', 'greets'] as const)[i - 1]! : i % 9 === 4 ? 'peeps' : i % 6 === 2 ? 'stops' : 'runs';
      g.halted = g.manner === 'runs'; g.halt = 0;
      // Three depths. Whoever would hide the one who is led walks behind it.
      const lane = g.near ? (i % 3 === 1 && g.bed.h < 4.5 ? 2 : i % 2) : 0;
      g.dy = g.near ? [-1.3, -0.3, 0.55][lane]! : -1.2 - 1.4 * r();
      g.z = g.near ? lane : -1;
      g.to = g.k = g.near ? Math.min(0.9, g.spot.size * 1.3) * [0.9, 1, 1.06][lane]! : 0.3 + 0.1 * r();
      g.goal = g.near ? giant.stair.x1 + g.spot.x : lerp(37, 73, r());
      // Whoever was led until now is here already, and comes along from where it stands.
      if (g.way === WATCH) { if (g.seen) { this.put(g, g.wx, this.floor(g.wx) + g.dy, g.k); g.way = WALK; } else g.way = OFF; }
    });
  }
  /** They lie there already: the book was closed while the stair stood. */
  private lying = false;
  heaped(): void { this.come(); this.lying = true; }
  private tuck(g: Guest): void {
    const { spot } = g, x = g.goal;
    this.appear(g, x);
    if (g.near) { this.raise(g); g.k = g.to; this.put(g, x, this.floor(x) - spot.up, g.k); this.lie(g); g.lying = 1; } else this.watch(g);
    g.who!.animator.dissolve = 1;
  }

  /** Where they come from: out of the left edge of the picture, or from behind the dune. */
  private edge(g: Guest): Tern { const { f } = this, half = f ? f.resX / f.ppt / 2 : 20; return Math.max(8, (f ? f.camX : this.page.giant!.notice) - half - 0.55 * g.k * g.bed.w); }
  /** Whoever came just before it is well inside the picture. */
  private alone(g: Guest): boolean { const o = g.after; return !o || o.lost || o.way > WALK || o.way === WALK && o.wx - 0.5 * o.k * o.bed.w > this.edge(g) + 0.55 * g.k * g.bed.w + 1; }

  private walk(g: Guest, hero: Body | null, dt: number): void {
    const { body: b, puppet: p } = g, a = g.who!.animator, hx = hero ? hero.x : this.page.giant!.notice, foot = g.near ? Math.max(g.goal - 3.2, Math.min(g.goal - 0.4, stairFoot(this.page.giant!, this.page.things!.stair) - 0.8)) : g.goal;
    p.jump = false;
    if (g.halt > 0) {
      g.halt -= dt; p.move = 0;
      if (hero) { a.lookAt(hero.x, hero.y - 0.7 * hero.shape.height); this.face(g, hero.x); }
      // Hello.
      if (g.manner === 'greets' && b.mode === 'ground' && (g.rest -= dt) < 0 && g.halt > 0.35) { p.jump = true; g.rest = 0.42; }
      if (g.manner === 'stops' && g.halt < 0.5 && g.i === 0) a.mind.lookAtYou(0.4);
      if (g.manner === 'peeps' && g.halt < 0.42) p.move = -0.5;
    } else {
      const left = (foot - g.wx) / g.k, late = Math.max(0.5, g.at + (g.at > HEARD + GAP * SOLO + 0.5 ? (g.near ? RUNS : RUNS + 1.3) : WALKS) + (g.halted && g.manner !== 'runs' ? 0.9 : 0) - this.coming);
      // As fast as it takes to be there in time, each in its own way, but nobody slower than at a trot.
      const pace = clamp(left / late / b.a.walkSpeed, 0.9, b.rig.locomotion === 'roll' ? 1.5 : 3.7);
      g.pace = damp(g.pace, pace, 3, dt); p.move = Math.sign(left) * g.pace;
      // Nobody overtakes one of the first: it waits behind whoever has stopped.
      const o = g.after;
      if (o && o.way === WALK && o.wx > g.wx) { const most = Math.max(0, o.k * o.body.vx + 2.5 * (o.wx - g.wx - 0.5 * (o.k * o.bed.w + g.k * g.bed.w) - 0.8)) / g.k; p.move = Math.min(p.move, most / b.a.walkSpeed); b.vx = Math.min(b.vx, most + 0.3); }
      if (g.manner === 'peeps' && !g.halted && g.wx > this.edge(g) + 0.55 * g.k * g.bed.w) { g.halted = true; g.halt = 1.1; a.mind.blink(); }
      if ((g.manner === 'stops' || g.manner === 'greets') && !g.halted && g.wx > hx - (g.manner === 'greets' ? 2.2 : 4.5) - (hero?.shape.tailX ?? 2)) { g.halted = true; g.halt = g.i === 0 ? 1.5 : 0.8; g.rest = 0.12; b.vx *= 0.3; this.say(g, 'curious'); }
      // The light-footed cannot keep still even while they run.
      if (g.halted && b.mode === 'ground' && a.p.nervous > 0.3 && g.r() < dt * 0.9) p.jump = true;
      if (left < 0.5) { if (g.near) this.climb(g); else this.watch(g); return; }
      if (hero && g.halted) a.lookAway(); else if (hero) a.lookAt(hero.x, hero.y - 2);
    }
    a.dusk.flee = damp(a.dusk.flee, Math.abs(b.vx) > 1.35 * b.a.walkSpeed ? 0.8 : 0, 4, dt);
    stepBody(b, p, g.page, dt);
    // Nobody is made for such haste: a hopper would never come down again.
    const most = 2.5 * b.a.walkSpeed * Math.max(1, Math.abs(p.move)); b.vx = clamp(b.vx, -most, most);
    if (p.jump) b.vy *= 0.6;
    this.read(g);
  }
  private face(g: Guest, x: Tern): void { if (Math.abs(x - g.wx) > 0.8) g.body.facing = x > g.wx ? 1 : -1; }
  private watch(g: Guest): void { g.way = WATCH; g.body.vx = 0; }

  // ---- up over each other ----

  private top(x: Tern): Tern { return Math.min(profileAt(this.page.ground, x), this.floor(x)); }
  /** The next leap towards its place. */
  private climb(g: Guest): void {
    const { hop: h, spot } = g, x1 = this.page.giant!.stair.x1 + spot.x, y1 = this.floor(x1) - spot.up, far = x1 - g.wx, n = Math.max(1, Math.ceil(Math.max(Math.abs(far) / 2.6, (g.wy - y1) / 2.2)));
    if (g.way !== CLIMB) { g.way = CLIMB; this.raise(g); }
    h.x0 = g.wx; h.y0 = g.wy; h.last = n === 1; h.x1 = g.wx + far / n; h.y1 = h.last ? y1 : Math.min(this.top(h.x1), this.floor(h.x1));
    h.t = 0; h.high = 0.7 + 0.35 * g.r() + 0.25 * Math.max(0, h.y0 - h.y1); h.d = 0.26 + 0.06 * Math.hypot(h.x1 - h.x0, h.y1 - h.y0);
    this.leap(g);
  }
  private raise(g: Guest): void { g.to = g.spot.size; g.z = g.spot.row === 2 ? 4 : g.spot.row === 0 ? 1.1 : 1.5; g.who!.view.piled = true; }
  private leap(g: Guest): void {
    const { body: b, hop: h } = g;
    b.mode = 'air'; b.airTime = b.groundTime = 0; b.hopping = false; if (Math.abs(h.x1 - h.x0) > 0.3) b.facing = h.x1 > h.x0 ? 1 : -1;
    b.eventCount = 0; emit(b, 'jump');
    const y = h.y1; this.lay(g, [[-1e3, y], [1e3, y]]);
  }
  /** One leap, by hand: it comes down exactly there. */
  private fly(g: Guest, dt: number): boolean {
    const { body: b, hop: h } = g;
    if (h.t > 0) b.eventCount = 0;
    h.t = Math.min(1, h.t + dt / h.d);
    const u = h.t, x = lerp(h.x0, h.x1, u), y = lerp(h.y0, h.y1, u) - 4 * h.high * u * (1 - u);
    if (g.k !== g.to) { g.k = Math.abs(g.k - g.to) < 0.004 ? g.to : damp(g.k, g.to, 5, dt); const bx = b.x, by = b.y; g.ox = g.wx - g.k * bx; g.oy = g.wy - g.k * by; this.lay(g, [[-1e3, h.y1], [1e3, h.y1]]); }
    b.px = b.x; b.py = b.y; b.ppitch = b.pitch; b.x = (x - g.ox) / g.k; b.y = (y - g.oy) / g.k; b.vx = (b.x - b.px) / dt; b.vy = (b.y - b.py) / dt; b.airTime += dt;
    if (b.rig.locomotion === 'roll') b.roll += (b.x - b.px) / b.shape.radius;
    b.pitch = damp(b.pitch, clamp(0.018 * b.vy, -0.3, 0.3) * b.facing, 6, dt);
    this.read(g);
    if (u < 1) return false;
    b.mode = 'ground'; b.airTime = 0; emit(b, 'land', 7 + 2 * h.high); b.vx = b.vy = 0;
    return true;
  }
  /** Somebody comes down there: whoever lies under it gives way. */
  private stamp(x: Tern, y: Tern, hard: number, by: Guest | null): void {
    for (const o of this.all) {
      if (o === by || o.way !== PILE) continue;
      const near = 1 - Math.hypot(o.wx - x, 0.6 * (o.wy - 0.4 * o.k * o.bed.h - y)) / (0.5 * o.k * o.bed.w + 1.1);
      if (near <= 0) continue;
      o.duck.v += 2.4 * hard * near;
      if (by && near > 0.35 && o.r() < 0.6) { const a = o.who!.animator; a.mind.blink(); a.lookAt(by.wx, by.wy - 1); o.awake = 1.1; }
    }
    this.sway.v += 0.5 * hard * (x > this.page.giant!.stair.x1 - 6 ? 1 : -1);
  }
  private lie(g: Guest): void {
    const { body: b, spot, r } = g, how = b.rig.locomotion, { x1 } = this.page.giant!.stair, x = x1 + spot.x, y = this.floor(x) - spot.up;
    g.way = PILE; g.to = g.k; g.lying = 0; g.duck.x = 0; g.duck.v = 3.2; g.awake = 0.6 + r();
    // Most look up to the hand. One lies on its back, and a snake lies along the stair.
    const back = how === 'legs' && spot.row === 1 && g.i % 7 === 3;
    g.tilt = back ? Math.PI + 0.5 * (r() - 0.5) : how === 'roll' ? 0 : how === 'slither' ? 0 : (spot.up > 0.4 ? -0.22 : 0) + 0.34 * (r() - 0.5);
    if (r() < 0.3) b.facing = b.facing > 0 ? -1 : 1;
    const s = how === 'slither' && spot.up > 0.2 ? 0.42 : 0;
    this.lay(g, [[x - 50, y + 50 * s], [x + 50, y - 50 * s]]);
    g.who!.view.low = spot.up < 0.1;
    this.stamp(x, y, 1, g);
  }
  /** It lies there, breathes, gives way and comes up again. */
  private rests(g: Guest, hero: Body | null, dt: number): void {
    const { body: b, duck, spot } = g, { animator: a } = g.who!, { x1 } = this.page.giant!.stair, tall = g.bed.h, x = x1 + spot.x;
    b.eventCount = 0; g.lying = Math.min(1, g.lying + dt / 0.45);
    let press = 0;
    // Whoever is led walks over it.
    if (hero && hero.mode === 'ground' && this.page.things!.act >= ACT.CLIMB) {
      const over = 1 - Math.abs(hero.x - g.wx) / (0.5 * g.k * g.bed.w + 0.4), head = g.wy - g.k * tall * LYING;
      if (over > 0 && head < hero.y + 1.6) press = smooth(0, 0.5, over) * 0.22;
      if (press > 0.05 && !g.trod) { g.trod = true; duck.v += 2.2; a.knock(-3.2); a.shake(1.6); a.mind.blink(); this.say(g, g.r() < 0.5 ? 'effort' : 'touch'); }
      if (press <= 0) g.trod = false;
    }
    spring(duck, press, 2.6, 0.24, dt);
    duck.x = clamp(duck.x, -0.1, 0.34);
    const t = this.clock, u = g.lying, shaky = 0.05 * this.sway.x * (0.4 + 0.25 * spot.up) + 0.018 * Math.sin(1.9 * t + 1.7 * g.i);
    b.px = b.x; b.py = b.y; b.ppitch = b.pitch; b.pitch = damp(b.pitch, 0, 8, dt); b.mode = 'ground'; b.groundTime += dt;
    const fold = b.rig.locomotion === 'legs' && Math.abs(g.tilt) < 2 ? FOLD * a.legLength * smooth(0, 1, u) : 0, back = Math.abs(g.tilt) > 2;
    b.x = (x + shaky - g.ox) / g.k; b.vx = 0;
    b.y = (this.floor(x) - spot.up - g.oy) / g.k + fold + duck.x * tall * Math.min(0.9, 0.3 + 0.5 * spot.up);
    if (back) b.mode = 'air';
    a.tumble = (g.tilt + 0.1 * Math.sin(1.3 * t + g.i) * (back ? 1 : 0.25) + 0.4 * shaky) * smooth(0, 1, u) ;
    this.read(g);
  }

  // ---- what there is to look at ----

  private gaze(g: Guest, hero: Body | null, dt: number): void {
    const { act } = this.page.things!, a = g.who!.animator, { face } = this.page.giant!;
    if ((g.awake -= dt) > 0) return;
    const turn = (this.clock * (0.11 + 0.05 * g.sleepy) + g.sleepy * 7) % 1;
    if (act === ACT.COME) { const o = this.all[Math.floor(turn * 977 + g.i * 13) % this.all.length]!; if (turn < 0.55 && o.who && o.way === WALK) a.lookAt(o.wx, o.wy - 1); else if (hero && turn < 0.85) a.lookAt(hero.x, hero.y - 2); else a.lookAt(face.x, face.y); }
    else if (hero && (act === ACT.CLIMB || act === ACT.LIFT || act === ACT.FACE && turn < 0.6)) a.lookAt(hero.x, hero.y - 0.6 * hero.shape.height);
    else a.lookAt(face.x, face.y);
  }

  /** The stair is no longer needed: they come down, a few steps to each side, and turn round to look up at the face. Nobody leaves the picture, and nobody goes near the water. */
  spread(): void {
    this.settled = true;
    this.settle();
    const { all } = this, n = all.length, rows = n > 16 ? 3 : 2;
    [...all].sort((a, b) => (a.way === OFF ? a.home : a.wx) - (b.way === OFF ? b.home : b.wx)).forEach((g, i) => {
      const x = ((i + 0.3 + 0.4 * g.r()) / n) * (GROUP[1] - GROUP[0] + GROUP[3] - GROUP[2]) + GROUP[0];
      g.goal = x < GROUP[1] ? x : x - GROUP[1] + GROUP[2];
      // In rows, as for a picture, the many far up the meadow.
      const row = g.near ? i % rows : rows;
      g.z = 1 - 0.3 * row; g.small = [HOME, 0.74, 0.6, 0.46][row]!; g.deep = [0, -1.1 - 0.5 * g.r(), -2.8 - 0.6 * g.r(), -4.3 - 1.4 * g.r()][row]!;
      // From the top, or those below would pull the stair away under the others.
      g.at = this.clock + (g.way === PILE ? 1.4 - 0.15 * g.spot.up + 0.5 * g.r() : 0.8 * g.r());
      if (g.who && g.way === OFF) this.turnUp(g);
    });
  }
  /** Too late for the stair, out of the ground. */
  private turnUp(g: Guest): void { const free = this.page.things!.act === ACT.FREE; g.to = g.small; g.dy = g.deep; this.appear(g, free ? g.home : g.goal, true); if (!free) g.way = LEAVE; }
  /** Nobody is looking: everybody is where they like to live. */
  goHome(): void { this.settle(); for (const g of this.all) { g.nap = 0; this.moveIn(g, g.who !== null); if (g.who) g.who.animator.dissolve = 0; } }
  /** Who lives where: swimmers in the tarn, gliders on the hill, whoever climbs by the trunk, and everybody else spread over the land. */
  private settle(): void {
    const { tree, zones } = this.page, water = zones.find((z) => z.kind === 'water')?.rect, wind = zones.find((z) => z.kind === 'wind')?.rect;
    // Whoever was drawn one after the other lives far apart.
    const ranks = [true, false].map((near) => this.all.filter((g) => g.near === near).sort((a, b) => (a.i * 0.618034) % 1 - (b.i * 0.618034) % 1));
    this.all.forEach((g, i) => {
      const all = ranks[g.near ? 0 : 1]!, rank = all.indexOf(g);
      // Nobody under its hand, and nobody in the water who cannot float.
      let x = along(g.near ? PATHS : MEADOWS, (rank + 0.2 + 0.6 * g.r()) / all.length);
      const inks = g.drawing.strokes.filter((s) => s.tool === 'pen'), of = (ink: string) => inks.filter((s) => s.ink === ink).length > 0.6 * inks.length;
      if (water && of('feather') && i % 2 === 0) x = lerp(water.x0 + 3, water.x1 - 3, g.r()); else if (wind && of('feather')) x = lerp(wind.x0 - 6, wind.x0 + 1, g.r()); else if (tree && inks.some((s) => s.ink === 'amber')) x = tree.x - 2 - 5 * g.r();
      // Every second one that lives there stands further in, and whoever is small in front.
      const back = MEADOWS.some(([a, b]) => x > a && x < b) && (!g.near || rank % 2 === 1), front = g.near && !back && i % 3 === 0 && g.bed.h < 3, u = g.r();
      // The small ones far up the meadow, where there is one: by the trunk the forest stands close.
      const up = g.near ? 0.8 + 1.2 * u : x < 110 ? 2.3 + 2.2 * u : 1.3 + 1.2 * u;
      g.home = x; g.z = back ? (g.near ? 0.5 : 0) - 0.5 * u : front ? 4 : g.near ? 1 : 0;
      g.small = back ? (g.near ? MEADOW : AFAR) * (1.1 - 0.2 * u) : g.near ? HOME : AFAR; g.deep = back ? -up : front ? 0.3 : g.near ? 0 : -0.1;
    });
  }
  private moveIn(g: Guest, now = false): void { g.k = g.to = g.small; g.dy = g.deep; if (now) this.appear(g, g.home, true); }
  private range(g: Guest): void { const own = (x: Tern) => (x - g.ox) / g.k, far = 2 + 3 * g.r(); g.mind = new Wander(g.who!.animator.p, own(Math.max(2, g.home - far)), own(Math.min(this.page.width - 4, g.home + far))); }

  /** Down from the heap, and a few steps to where it stands to look. */
  private leave(g: Guest, dt: number): void {
    const { body: b, puppet: p } = g, v = g.who!.view;
    p.jump = p.hold = false;
    if (v.piled) {
      if (g.way === PILE) {
        if (this.clock < g.at) return;
        // Over the nearest side, in one leap or two.
        const h = g.hop, s = this.page.giant!.stair, to = g.goal > s.x1 ? s.x1 + 2.5 + 2 * g.r() : Math.max(Math.min(g.wx - 3, g.goal), 40);
        g.way = LEAVE; g.dy = g.deep; g.to = g.small; g.who!.animator.tumble = 0;
        Object.assign(h, { x0: g.wx, y0: g.wy, x1: to, y1: this.floor(to) + g.dy, t: 0, d: 0.42 + 0.05 * (this.floor(to) - g.wy), high: 0.8 + g.r(), last: true });
        this.leap(g); return;
      }
      if (!this.fly(g, dt)) return;
      v.piled = false; b.ground = b.y; b.settle = 0; this.put(g, g.wx, g.wy, g.k);
      return;
    }
    if (this.clock < g.at) return;
    if (g.way !== LEAVE) { g.way = LEAVE; if (g.dy !== g.deep) { g.dy = g.deep; g.to = g.small; this.put(g, g.wx, this.floor(g.wx) + g.dy, g.k); } }
    const left = (g.goal - g.wx) / g.k, { face } = this.page.giant!;
    if (Math.abs(left) < (g.nap ? 3 : 0.8)) {
      // There it stands, turned to the face, also what would roll on.
      g.nap = 1; p.move = damp(p.move, 0, 8, dt); b.vx = damp(b.vx, 0, 5, dt); this.face(g, face.x);
      if (this.clock % 7 < 5.4 - 2 * g.sleepy) g.who!.animator.lookAt(face.x, face.y); else g.who!.animator.lookAway();
    } else { g.nap = 0; p.move = damp(p.move, Math.sign(left) * Math.min(lerp(1, 1.6, g.sleepy), 0.2 + 0.3 * Math.abs(left)), 5, dt); g.who!.animator.lookAt(face.x, face.y); }
    if (b.mode === 'ground' && g.r() < (g.nap ? 0.06 : 0.5) * dt) p.jump = true;
    stepBody(b, p, g.page, dt); this.read(g);
  }

  // ---- they live ----

  private live(g: Guest, hero: Body | null, dt: number): void {
    const { body: b, puppet: p, r } = g, a = g.who!.animator, { face } = this.page.giant!, { lift } = this.page.things!, off = hero ? Math.abs(hero.x - g.wx) : 99, near = off < 8 || lift > 0.1 && off < 20;
    const tired = this.night > 0.55 && g.sleepy < 0.75 && off > 3.5 && b.mode === 'ground' && this.rain < 0.2;
    // In the morning they wake one after the other.
    if (tired) g.nap = 0.2 + 7 * g.sleepy; else if (g.nap > 0 && (g.nap = off < 3.5 ? 0 : g.nap - dt) <= 0 && a.mind.sleep > 0.5) { a.mind.sleep = 0.29; a.mind.feel(r() < 0.5 ? 'yawn' : 'stretch', 2.6); }
    const sleeps = tired || g.nap > 0 && a.mind.sleep > 0.5;
    a.mind.sleep = damp(a.mind.sleep, sleeps ? 1 : 0, sleeps ? 0.5 : 3, dt); if (!sleeps && a.mind.sleep < 0.01) a.mind.sleep = 0;
    let input = g.mind.step(b, dt);
    // Snow is to be looked at and to hop in, and a gale takes them along for a few steps.
    const room = hero ? 0.35 * (g.k * g.bed.w + hero.rig.bounds.w) : 0, beside = hero !== null && hero.mode === 'ground' && Math.abs(hero.vx) < 0.5 && b.mode === 'ground' && g.dy > -0.7;
    const gust = this.wind > 0.6 && (this.clock + 5 * g.sleepy) % 11 < 1.3;
    if (sleeps) { p.move = 0; p.jump = p.hold = false; input = p; }
    else if (canGlide(b.a) && this.page.zones.some((z) => z.kind === 'wind' && g.home > z.rect.x0 - 8 && g.home < z.rect.x0 + 3)) input = this.sails(g, input, dt);
    // Whoever stands right by the one who is led makes room, and does not come back.
    else if (beside && off < room) { p.move = (g.wx < hero.x ? -0.5 : 0.5) * (g.wx < 5 || g.wx > this.page.width - 7 ? -1 : 1); p.jump = p.hold = false; input = p; }
    else if (beside && off < room + 1.5 && input.move * (hero!.x - g.wx) > 0) input.move = 0;
    else if (gust && b.mode === 'ground') { p.move = g.wx < Math.min(g.home + 5, this.page.width - 7) ? 0.9 : 0; p.jump = p.hold = false; input = p; }
    if (g.cheer > 0 && (g.cheer -= dt) <= 0 && !sleeps) input.jump = true;
    if (input.move !== 0 || b.mode !== 'ground' || Math.abs(b.vx) > 0.01 || input.jump || b.wet > 0 || b.settle !== 0 || Math.abs(b.pitch - b.ppitch) > 1e-4) stepBody(b, input, g.page, dt);
    else { b.eventCount = 0; b.px = b.x; b.py = b.y; b.clock += dt; }
    this.read(g);
    if (this.rain > 0.3) { if ((g.awake -= dt) < 0) { g.awake = 5 + 8 * r(); a.dry(); } } else if (this.wet > 0.3 && g.awake < 99) { g.awake = 99; a.dry(); }
    else if (this.snow > 0.3 && !sleeps && (g.awake = Math.min(g.awake, 9) - dt) < 0) { g.awake = 4 + 7 * r(); if (r() < 0.6) a.mind.feel('shiver', 0.8); else g.cheer = 0.1; }
    const turn = (this.clock * 0.06 + 5 * g.sleepy) % 1;
    if (hero && near && (turn < 0.8 || lift > 0.1)) a.lookAt(hero.x, hero.y - 0.7 * hero.shape.height); else if (this.snow > 0.3 && turn < 0.5) a.lookAt(g.wx + 3, g.wy - 14); else if (turn < 0.2 && Math.abs(face.x - g.wx) < 40) a.lookAt(face.x, face.y);
    else if (turn < 0.5) { const o = this.all[(g.i * 7 + Math.floor(this.clock / 9)) % this.all.length]!; if (o !== g && Math.abs(o.wx - g.wx) < 9) a.lookAt(o.wx, o.wy - 1); else a.lookAway(); } else a.lookAway();
  }
  private up = false;
  /** Somebody is set down after having been all the way up: the nearest are glad. */
  private greet(hero: Body): void {
    const { lift, act } = this.page.things!;
    if (act !== ACT.FREE || lift > 0.95) { this.up = act === ACT.FREE; return; }
    if (!this.up || lift > 0.02) return;
    this.up = false;
    this.all.filter((g) => g.way === LIVE && Math.abs(g.wx - hero.x) < 20).sort((a, b) => Math.abs(a.wx - hero.x) - Math.abs(b.wx - hero.x)).slice(0, 5).forEach((g, i) => { g.cheer = 0.25 + 0.18 * i; });
  }
  /** From the top of the hill out on the wind, now and then. */
  private sails(g: Guest, input: SimInput, dt: number): SimInput {
    const { body: b, puppet: p } = g;
    if (b.mode === 'air') { p.move = b.facing; p.hold = true; p.jump = false; return p; }
    if ((g.sail -= dt) > 0) return input;
    if (g.sail > -1.2) { p.move = 1; p.hold = true; p.jump = false; } else { p.move = 1; p.jump = true; g.sail = 14 + 18 * g.r(); }
    return p;
  }

  // ---- one tick, one picture ----

  private sorted = 0;
  /** 60 times a second. hero: whoever is led. */
  step(hero: Body | null): void {
    const dt = 1 / 60, t = this.page.things!;
    this.clock += dt;
    // Those around whoever is led are seen first.
    if (this.settled && hero && this.clock > this.sorted) { this.sorted = this.clock + 3; this.order.sort((a, b) => Math.abs(a.home - hero.x) - Math.abs(b.home - hero.x)); }
    this.load(dt);
    if (hero && this.settled) this.greet(hero);
    if (this.coming >= 0) this.coming += dt;
    spring(this.sway, 0, 0.9, 0.12, dt); this.sway.x = clamp(this.sway.x, -1.6, 1.6);
    let there = 0;
    for (const g of this.all) {
      if (g.lost && !g.who) { there++; continue; }
      if (!g.who) continue;
      if (this.settled && g.way !== LIVE) this.leave(g, dt);
      else if (g.way === OFF) { if (this.coming < g.at || this.coming < 0 || !this.f || !this.alone(g)) continue; this.appear(g, this.edge(g)); g.pace = g.after || !g.i ? 1.2 : 2; g.body.vx = g.pace * g.body.a.walkSpeed; }
      else if (g.way === WALK) this.walk(g, hero, dt);
      else if (g.way === CLIMB) { if (g.rest > 0) { g.rest -= dt; g.body.eventCount = 0; g.body.px = g.body.x; g.body.py = g.body.y; if (g.rest <= 0) this.climb(g); } else if (this.fly(g, dt)) { if (g.hop.last) this.lie(g); else { this.stamp(g.wx, g.wy, 0.8, g); g.rest = 0.05; } } }
      else if (g.way === PILE) this.rests(g, hero, dt);
      else if (g.way === WATCH) { g.body.eventCount = 0; g.puppet.move = 0; g.puppet.jump = g.body.mode === 'ground' && g.r() < 0.25 * dt; this.face(g, t.act === ACT.COME ? 66 : this.page.giant!.face.x); const { body: b } = g, { x } = b; stepBody(b, g.puppet, g.page, dt); /* Joy, but on the spot. */ b.x = b.px = x; b.vx = 0; this.read(g); }
      else if (g.seen || Math.abs(g.wx - (hero?.x ?? 0)) < 24) { this.grow(g, dt); this.live(g, hero, dt); } else continue;
      // Whoever waits there before they come has not come yet.
      if (g.way === PILE || g.way === WATCH) { if (this.coming >= 0) there++; this.gaze(g, hero, dt); }
      // The stair does not wait for those who only come to look.
      else if (g.way === WALK && !g.near) there++;
      g.who.animator.tick();
    }
    this.wet = this.rain > 0.3 ? 1 : Math.max(0, this.wet - dt / 3);
    t.there = there;
    this.tell(hero);
  }
  /** Who is near, in the squares of the world. */
  private tell(hero: Body | null): void {
    this.bodies.length = 0;
    for (const g of this.all) {
      if (!g.who || g.way === OFF || !g.near || Math.abs(g.wx - (hero?.x ?? this.f?.camX ?? 0)) > 26) continue;
      const { shown: s, body: b } = g;
      s.x = g.wx; s.y = g.wy; s.vx = b.vx * g.k; s.px = s.x - s.vx / 60; s.py = s.y; s.ground = g.wy; s.ledge = -1; s.eventCount = 0;
      this.bodies.push(s);
    }
  }
  private voiced = -9;
  private say(g: Guest, mood: 'curious' | 'effort' | 'touch'): void {
    if (this.clock - this.voiced < 0.22) return;
    this.voiced = this.clock;
    this.k.audio.speak(g.who!.voice, mood, clamp((g.wx - (this.f?.camX ?? g.wx)) / 24, -0.8, 0.8));
  }

  update(f: Frame, alpha: number): void {
    this.f = f;
    this.paint(f);
    const half = f.resX / f.ppt / 2, tall = f.resY / f.ppt / 2;
    let n = 0;
    for (const g of this.all) {
      if (!g.who || g.way === OFF) { g.seen = false; continue; }
      const { animator: a } = g.who, w = 0.6 * g.k * g.bed.w + 1;
      g.seen = Math.abs(g.wx - f.camX) < half + w && g.wy - g.k * g.bed.h - 1 < f.camY + tall && g.wy + 1 > f.camY - tall;
      if (a.dissolve > 0) a.dissolve = Math.max(0, a.dissolve - f.dt / 0.7);
      if (!g.seen) { g.since = 0; continue; }
      a.sheet.x = g.body.x; a.sheet.y = g.body.y + 2;
      g.since += f.dt; n++;
      // Whoever lies still or is small moves in every second or third picture, never all in the same one.
      const { quality: q } = f, large = (f.ppt / f.dpr) * g.k * Math.max(g.bed.w, g.bed.h), every = a.dissolve > 0 || g.body.mode === 'air' && g.near ? 1 : large > 110 ? 1 : large > 45 || g.near && g.way === WALK ? 2 : 3, rest = every > 1 && q < 2 ? every + 1 : every;
      g.who.view.plain = !g.near || q === 0 && g.way === PILE;
      if (rest === 1 || (this.pictures + g.i) % rest === 0 || g.since > (q < 2 ? 0.14 : 0.09)) this.pose(g, g.since, alpha);
    }
    this.pictures++;
    this.posed = n;
  }
  private pictures = 0; /** In the picture now. */ posed = 0;
  private pose(g: Guest, dt: number, alpha = 1): void {
    const { body: b } = g;
    g.who!.animator.update(Math.max(dt, 1e-3), alpha); g.since = 0; g.px = lerp(b.px, b.x, alpha); g.py = lerp(b.py, b.y, alpha);
  }

  private draw(f: Frame, front: 0 | 1, night: number): void {
    const list = this.row[front], d = this.df;
    list.length = 0;
    for (const g of this.all) if (g.seen && g.z >= 2 === (front === 1)) list.push(g);
    // Further back first; in the heap from the top down, so that the faces of those below are free.
    list.sort((a, b) => a.z - b.z || (a.way === PILE && b.way === PILE ? b.spot.up - a.spot.up : a.i - b.i));
    for (const g of list) {
      const { view, animator } = g.who!, { body: b, k } = g;
      // Between two poses it is carried along.
      const sx = b.x - g.px, sy = b.y - g.py;
      Object.assign(d, f); d.ppt = f.ppt * k; d.camX = (f.camX - g.ox) / k - sx; d.camY = (f.camY - g.oy) / k - sy;
      view.dark = night; view.lights = night > 0.05 && shines(b) === false ? this.lit(g) : null;
      view.draw(d, animator);
    }
  }
  private readonly lamp: Light = { x: 0, y: 0, r: 0 };
  /** Who shines on it, in its own squares. */
  private lit(g: Guest): readonly Light[] {
    let n = 0;
    for (const s of this.bodies) if (n < 3 && shines(s) && Math.abs(s.x - g.wx) < 14) { const { x, y, r } = lampOf(s, this.lamp); g.lights[n++] = { x: (x - g.ox) / g.k, y: (y - g.oy) / g.k, r: r / g.k }; }
    g.lights.length = n;
    return g.lights;
  }
  /** Behind and in front of whoever is led. night 0..1. */
  drawBack(f: Frame, night: number): void { this.draw(f, 0, night); }
  drawFront(f: Frame, night: number): void { this.draw(f, 1, night); }

  // ---- one of them is led ----

  /** Whoever stands under that point of the world, if one may lead it. off: how near somebody else is already, see Stage.hits. */
  at(x: number, y: number, off = 1): Being | null {
    let best: Being | null = null;
    const m = this.f ? (22 * this.f.dpr) / this.f.ppt : 0.5;
    for (const g of this.all) {
      if (!g.who || g.way < LEAVE || g.who.view.piled || g.who.animator.dissolve > 0.3) continue;
      const w = (g.k * g.body.rig.bounds.w) / 2, h = (g.k * g.body.shape.height) / 2, q = Math.max(Math.abs(x - g.wx) / (w + m), Math.abs(y - g.wy + h) / (h + m));
      if (q < off) { off = q; best = g.who; }
    }
    return best;
  }
  /** Out of the crowd, to be led; and into it, from where it stands. */
  take(who: Being): Body | null {
    const i = this.all.findIndex((g) => g.who === who), g = this.all[i];
    if (!g) return null;
    const { body: b, k } = g, { view, animator: a } = who, { clock } = b;
    this.all.splice(i, 1); this.order.splice(this.order.indexOf(g), 1);
    const body = createBody(b.rig, b.a, g.wx, b.mode === 'ground' ? this.floor(g.wx) : g.wy);
    body.facing = b.facing; body.clock = clock; body.roll = b.roll; if (b.mode === 'air' || b.mode === 'swim') body.mode = b.mode;
    a.mind.sleep = 0; a.tumble = 0; a.dissolve = 0; view.size = k; view.plain = false; view.lights = null; view.dark = null;
    if (view.ppt < 0.8 * FINE) view.sharpen(FINE);
    return body;
  }
  give(who: Being, body: Body): void {
    const g = this.guest(who.drawing, this.all.reduce((m, q) => Math.max(m, q.i), -1) + 1, true);
    g.who = who; g.asked = 0; g.body = body; g.shown = Object.create(body) as Body; g.way = this.settled ? LIVE : WATCH; g.home = clamp(body.x, 4, this.page.width - 6); g.z = 1; g.small = HOME;
    g.to = HOME;
    const { x, y } = body;
    // What it stood on is no ledge to them: it comes down.
    if (body.ledge >= 0) { body.ledge = -1; body.mode = 'air'; }
    body.x = body.px = MIDDLE;
    who.view.size = 1; who.view.page = who.drawing.pageId;
    this.put(g, x, y, 1);
    who.animator.bind(body, () => 0, g.page);
    this.range(g); this.read(g); this.pose(g, 1 / 60);
    this.all.push(g); this.order.push(g);
  }

  dispose(): void { this.dead = true; this.rigged.length = 0; for (const g of this.all) { g.who?.dispose(); this.k.ink.forget(g.drawing.strokes); } this.all.length = this.order.length = this.bodies.length = 0; }
}
