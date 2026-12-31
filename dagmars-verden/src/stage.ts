// One page being played: the world, the creature, the sheet over it, and the camera that holds them together.
import type { Surface } from './audio/api';
import { embody, type Being, type Kit } from './cast';
import { makeFrame, screenToWorld, worldToScreen, type Frame } from './core/frame';
import { bindScreen, Target } from './core/gl';
import { clamp, damp, easeInOut, lerp, smooth } from './core/math';
import type { Ptr } from './core/pointer';
import { SCENE_SCALE } from './core/quality';
import type { Drawing, PageId, Rig, SimInput, SolutionTag, Stroke } from './core/types';
import { Awakening, Wander } from './creature';
import { isStill } from './flow';
import type { Sheet } from './ink/sheet';
import { PAGES } from './pages/index';
import { shotAt, STAGING, type Haunt, type Shot } from './pages/staging';
import { rigAsync } from './rig/client';
import { createBody, stepBody, type Body } from './sim/body';
import { Gestures, type OnScreen } from './sim/gesture';
import { profileAt, VOID, type PageDef } from './sim/page';
import { landingBefore, PageRun } from './sim/run';
import { wallBetween } from './sim/terrain';
import { pageLight, World, type Actor, type Post } from './world';

const SHEET_VIEW = 27, AHEAD = 4.5;
/** The sky was painted for no more than this. */
const WIDEST = 41;
/** While the colour runs out the page is seen from here, for this many seconds: on the way, still, and back. */
const VISTA = { view: 40, foot: 0.09, out: 3, hold: 4.5, back: 7.5 } as const;
/** Clear sky between Viskeren and the hero, tern, and the reach of the figure to each side, in its own measure. */
const CLEAR = 3, WISP_R = 2.3;
/** Those who live here stand a little behind the path: smaller, and higher in the picture. */
const BEHIND = { size: 0.88 } as const;
/** World and sheet always share one scale, so a square is a square. Room for the tools: css px. */
const SIDE = 72, FOOT = 104, TOP = 52;
const SURFACE: Record<PageId, Surface> = { shore: 'sand', chasm: 'sand', crevice: 'rock', gale: 'grass', pond: 'grass', lever: 'grass', trunk: 'grass', sleeper: 'grass' };
const AIR: Record<PageId, { wind: number; sea: number }> = { shore: { wind: 0.25, sea: 0.6 }, chasm: { wind: 0.5, sea: 0.15 }, crevice: { wind: 0.12, sea: 0.05 }, gale: { wind: 0.85, sea: 0.1 },
  pond: { wind: 0.12, sea: 0.2 }, lever: { wind: 0.2, sea: 0 }, trunk: { wind: 0.35, sea: 0 }, sleeper: { wind: 0.08, sea: 0 } };
/** Seconds from full colour until the wisp turns away, and how long its walk takes. */
const WISP_WAIT = 5, WISP_WALK = 17;

/** How long ink takes to leave the world for the paper, or to come back. */
const DISSOLVE_S = 0.7;
/** After a failed attempt it looks at what stopped it, and the pencil stirs, for this many seconds. */
const SORE_S = 4.5;
/** Left alone this long it looks where the page goes on; if nobody has ever led it, it takes a few steps by itself. */
const BORED_S = 6, RESTLESS_S = 10;

/** The world lights up in this time, while whoever woke is still in the air. */
const VEIL_S = 0.55;

/** gone: 0 here, 1 dissolved. */
type Dweller = { who: Being; body: Body; mind: Wander; haunt: Haunt; home: boolean; gone: number; leaving: boolean };
export type StageHost = {
  /** A new or redrawn creature, to be saved. */
  drawn(d: Drawing): void;
  /** Lines nobody has woken yet, so that nothing is lost if the game is closed now. null: none. */
  draft(strokes: Stroke[] | null): void;
  solved(page: PageId, tag: SolutionTag): void;
  attempts(page: PageId, n: number): void;
  /** The creature walks off the page. False: there is nothing on that side. */
  left(side: -1 | 1): boolean;
  unlocked(): Pick<Parameters<Sheet['open']>[0], 'inks' | 'pigments' | 'fresh'>;
};
export type StageOptions = {
  restored: boolean; attempts: number;
  /** The creature that arrives, if there is one, and through which edge. */
  hero: Being | null; from: -1 | 1;
  /** Others who live here, oldest first. */
  dwellers: readonly Being[];
  draft: Stroke[] | null;
  bookId: string; reducedMotion: boolean; firstWake: boolean;
};

export class Stage {
  readonly page: PageDef; readonly world: World;
  run: PageRun | null = null; hero: Being | null = null;
  /** Seconds since the colour came back during this visit, or -1. */
  colour = -1;
  private dwellers: Dweller[] = [];
  /** The sheet has been unfolded during this visit. */
  unfolded = false;
  private wake: Awakening | null = null; private waking = false; private dead = false;
  /** The creature being redrawn is on the paper, not in the world: 0 here, 1 gone. */
  private away = 0; private onPaper = false; private readonly paperAt = { x: 0, y: 0 };
  private hands = new Gestures(); private keys = new Set<string>(); private keyJump = false;
  private readonly keyInput: SimInput = { move: 0, jump: false, hold: false };
  private readonly spot: OnScreen = { x: 0, y: 0, halfW: 0, height: 0, airborne: false };
  private finger: { x: number; y: number } | null = null;
  private cam = { x: 0, y: 0, view: 32, foot: 0.16, lead: AHEAD, cut: true }; private sheetK = 0; private focus = { x: 0, y: 0 };
  private scene: Target | null = null; private sf: Frame = makeFrame();
  private readonly shot: Shot = { x: 0, view: 0, foot: 0 };
  /** 1 while the finger leads it on: then the picture follows and does not linger. */
  private steered = 0;
  /** Dimming and squares: they come with the paper and leave a little after it. */
  private veil = 0;
  private warmed = false; private readonly df: Frame = makeFrame();
  private startled = false; private readonly front: Actor = { x: 0, y: 0, vx: 0, w: 5, h: 10 };
  private readonly leaping: Actor = { x: 0, y: 0, vx: 0, w: 0, h: 0 };
  private actors: Actor[] = []; private measure = 0; private jolt = 0;
  private draftKept: Stroke[] | null; private rigging: { strokes: Stroke[]; id: string; rig: Promise<Rig> } | null = null; private rigTimer = 0;
  private attempts: number; private leftOnce = false; private pulse = 0; private sore = 0; private alone = 0; private led = false; private atEdge = false;
  rigMs = 0;
  /** Somebody else steers: the automated play-through. */
  pilot: ((run: PageRun) => SimInput) | null = null;

  constructor(private k: Kit, private post: Post, private sheet: Sheet, id: PageId, private host: StageHost, private o: StageOptions) {
    this.page = PAGES[id];
    this.world = new World(k.gl, this.page);
    this.draftKept = o.draft; this.attempts = o.attempts;
    if (o.hero) this.arrive(o.hero, o.from);
    const room = this.haunts.length;
    o.dwellers.forEach((d, i, all) => { if (i < all.length - room) d.dispose(); else { const h = this.free(0); this.settle(d, h, h.x); } });
  }

  get awake() { return this.wake !== null; }
  get lost() { return !this.hero && !this.waking; }
  /** The pencil is what helps now. */
  get asks() { return this.lost || this.sore > 0 || this.run !== null && this.run.hint !== 'none'; }

  // ---- who is here ----

  private arrive(who: Being, from: -1 | 1) {
    this.hero = who;
    this.run = new PageRun(this.page, who.rig, who.abilities, { restored: this.o.restored, attempts: this.attempts });
    if (from > 0) { const x = this.page.exitX - 3; this.run.body = createBody(who.rig, who.abilities, x, this.floor(x)); this.run.body.facing = -1; }
    else this.run.body.facing = 1;
    this.bind(who, this.run.body);
  }
  private bind(who: Being, body: Body) { who.animator.stage.on = false; who.view.awake = true; who.view.page = this.page.id; who.animator.bind(body, (x) => this.under(body, x)); }
  private floor = (x: number) => profileAt(this.page.ground, x);
  /** The floor as a body feels it: on a wall it cannot get over, the head slides off well below the rim. */
  private under(b: Body, x: number): number {
    const up = b.mode === 'ground' ? wallBetween(this.page.ground, b.x, x) : 0;
    return this.floor(x) + (up > b.shape.step ? up - 0.6 * b.shape.step : 0);
  }

  /** Nobody lives past what nobody has passed. */
  private get haunts() { const all = STAGING[this.page.id].haunts; return this.o.restored ? all : all.filter((h) => h.x < this.page.obstacle.rect.x0); }
  /** The nearest empty place to live. When all are taken, whoever has lived here longest moves out. */
  private free(x: number): Haunt {
    const here = this.dwellers.filter((d) => !d.leaving), empty = this.haunts.filter((h) => !here.some((d) => d.haunt === h));
    if (empty.length) return x ? empty.reduce((a, b) => (Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a)) : empty[0]!;
    here[0]!.leaving = true;
    return here[0]!.haunt;
  }
  private settle(who: Being, haunt: Haunt, x: number, gone = 0) {
    const body = createBody(who.rig, who.abilities, x, this.floor(x)), [a, b] = this.calmGround(haunt.x);
    if (x === haunt.x) body.facing = haunt.sees.x < x ? -1 : 1;
    this.bind(who, body);
    this.dwellers.push({ who, body, mind: new Wander(who.animator.p, Math.max(a, haunt.x - 1.6), Math.min(b, haunt.x + 1.6)), haunt, home: x === haunt.x, gone, leaving: false });
  }
  /** Even ground around x without holes, walls or roofs. */
  private calmGround(x: number, far = 7): [number, number] {
    const { page } = this, roof = page.ceilings[0], ok = (q: number, s: number) => {
      const y = this.floor(q), z = this.floor(q + s * 0.6);
      return q > 2 && q < page.exitX - 1 && y < VOID && z < VOID && Math.abs(y - z) < 0.45 && !(roof && q > roof[0]![0] - 2 && q < roof.at(-1)![0] + 1);
    };
    const reach = (s: number) => { let q = x; while (Math.abs(q - x) < far && ok(q + s * 0.6, s)) q += s * 0.6; return q - s * 0.8; };
    return [Math.min(x, reach(-1)), Math.max(x, reach(1))];
  }

  // ---- the sheet ----

  openSheet() {
    if (this.sheet.isOpen || this.waking || this.leftOnce) return;
    this.letGo();
    this.unfolded = true;
    // An empty sheet is not a draft: put away, it leaves the creature as it was.
    this.sheet.onChange = (s) => { this.draftKept = s.length ? s : null; this.host.draft(this.draftKept); this.onPaper = isStill(this.hero?.drawing, s); this.think(s); };
    this.sheet.onWake = (s) => void this.awaken(s);
    this.sheet.onDismiss = () => { this.shut = true; };
    this.shut = false;
    const strokes = this.draftKept ?? this.hero?.drawing.strokes ?? [];
    this.onPaper = isStill(this.hero?.drawing, strokes);
    this.focusOnObstacle();
    this.sheet.open({ strokes, ...this.host.unlocked(), rect: this.sheetRect(this.f) });
    if (strokes.length) this.think(strokes.slice());
  }

  /** The rig is made while the pen rests, so that nothing has to be waited for when the corner is touched. */
  private think(strokes: Stroke[]) {
    clearTimeout(this.rigTimer);
    if (!strokes.length) { this.rigging = null; return; }
    this.rigTimer = window.setTimeout(() => { this.rigging = this.startRig(strokes); }, 250);
  }
  private startRig(strokes: Stroke[]) {
    const d = this.compose(strokes);
    return { strokes, id: d.id, rig: rigAsync(d).then((r) => { this.rigMs = r.ms; return r.rig; }) };
  }
  private compose(strokes: Stroke[]): Drawing {
    const h = this.hero?.drawing;
    if (h && isStill(h, strokes)) return { ...h, strokes };
    return { id: crypto.randomUUID(), bookId: this.o.bookId, createdAt: new Date().toISOString(), pageId: this.page.id, strokes, version: 1 };
  }

  private async awaken(strokes: Stroke[]) {
    clearTimeout(this.rigTimer);
    this.waking = true;
    const ready = this.rigging && sameStrokes(this.rigging.strokes, strokes) ? this.rigging : this.startRig(strokes);
    const rig = await ready.rig;
    if (this.dead) return;
    const d = this.compose(strokes), f = this.f, old = this.hero, edited = old?.drawing.id === d.id;
    d.id = edited ? d.id : ready.id;
    const who = embody(this.k, d, rig, this.sheet.view(f).ppt);
    const here = old && this.run ? this.run.body : null;
    if (this.run) this.run.replace(who.rig, who.abilities);
    else this.run = new PageRun(this.page, who.rig, who.abilities, { restored: this.o.restored, attempts: this.attempts });
    if (old && edited) old.dispose();
    else if (old && here) this.stay(old, here);
    this.hero = who; this.away = 0; this.draftKept = null; this.rigging = null; this.sore = 0; this.alone = 0;
    this.host.drawn(d);
    this.sheet.hideInk();
    this.wake = new Awakening(who, this.run.body, this.floor, this.sheet.view(f), this.k.audio, { surface: SURFACE[this.page.id], reducedMotion: f.reducedMotion });
  }
  /** Whoever was here before stays and lives here from now on. It walks home if there is a way, else it seeps through the ground. */
  private stay(who: Being, body: Body) {
    const { x } = body, haunt = this.free(x), [a, b] = this.calmGround(x, 40);
    if (body.mode === 'ground' && haunt.x > a && haunt.x < b) this.settle(who, haunt, x, this.away); else this.settle(who, haunt, haunt.x, 1);
  }

  // ---- hands ----

  down(p: Ptr) {
    if (this.sheet.isOpen && !this.waking && !this.shut) { this.sheet.down(p); return; }
    if (this.wake && !this.o.firstWake) this.wake.skip();
    if (this.lost) { this.openSheet(); return; }
    // Also while it wakes up: a finger that is already pointing the way counts as soon as it stands.
    this.finger = { x: p.x, y: p.y }; this.led = true;
    this.hands.down(p.id, p.x, p.y, p.t);
  }
  move(p: Ptr, samples: Ptr[]) {
    if (this.sheet.isOpen && !this.waking && !this.shut) { this.sheet.move(p, samples); return; }
    if (this.finger) { this.finger.x = p.x; this.finger.y = p.y; }
    for (const s of samples) this.hands.move(s.id, s.x, s.y, s.t);
  }
  up(p: Ptr, cancelled: boolean) {
    // Both may hold a touch that began before the sheet opened or closed.
    this.sheet.up(p, cancelled); this.hands.up(p.id, p.t, cancelled); this.finger = null;
  }
  /** The glass is empty and no key is down. */
  letGo() { this.hands.cancel(); this.finger = null; this.keys.clear(); this.keyJump = false; }
  key(code: string, down: boolean) {
    if (!down) { this.keys.delete(code); return; }
    if (code === 'KeyE') this.openSheet();
    if ((code === 'Space' || code === 'ArrowUp') && !this.keys.has(code)) this.keyJump = true;
    this.keys.add(code); this.led = true;
  }
  private input(now: number): SimInput {
    const g = this.hands.read(now, this.spot), k = this.keyInput, dir = (this.keys.has('ArrowRight') ? 1 : 0) - (this.keys.has('ArrowLeft') ? 1 : 0), up = this.keys.has('Space') || this.keys.has('ArrowUp');
    this.alone = this.finger || dir || up ? 0 : this.alone + 1 / 60;
    if (dir || this.keyJump || up) {
      k.move = dir; k.jump = this.keyJump; k.hold = up; this.keyJump = false;
      return k;
    }
    if (!this.led && this.alone > RESTLESS_S && !this.o.restored && this.run!.body.x < this.page.obstacle.rect.x0 - 5) { k.move = (this.alone - RESTLESS_S) % 7 < 0.8 ? 0.45 : 0; k.jump = k.hold = false; return k; }
    return g;
  }

  // ---- one tick ----

  /** Whoever has just made room walks briskly home; at home it does as it likes. */
  private steer(d: Dweller): SimInput {
    const off = d.haunt.x - d.body.x;
    d.home ||= Math.abs(off) < 0.4 || d.body.blocked !== 0;
    if (d.home) return d.mind.step(d.body);
    HOMEWARD.move = 0.85 * Math.sign(off);
    return HOMEWARD;
  }

  step() {
    this.sore = Math.max(0, this.sore - 1 / 60);
    for (const d of this.dwellers) { stepBody(d.body, this.steer(d), this.page); d.who.animator.tick(); }
    const { run, hero } = this;
    if (!run || !hero || (this.waking && !this.wake)) return;
    const b = run.body, free = !this.sheet.isOpen && !this.wake && !this.leftOnce;
    const input = this.wake ? this.wake.input : free ? this.pilot?.(run) ?? this.input(performance.now()) : STILL;
    run.step(input);
    this.steered = damp(this.steered, this.colour > 1.2 && Math.abs(input.move) > 0.5 ? 1 : 0, 1.6, 1 / 60);
    hero.animator.tick();
    this.listen(b, hero);
    if (run.attempts !== this.attempts) { if (run.attempts > this.attempts) this.sore = SORE_S; this.attempts = run.attempts; this.host.attempts(this.page.id, this.attempts); }
    if (run.solution) {
      this.o.restored = true; this.sore = 0;
      this.host.solved(this.page.id, run.solution);
      run.solution = null;
    }
    if (!free) return;
    for (let e = this.hands.poll(); e; e = this.hands.poll()) {
      if (e === 'hold') { this.openSheet(); return; }
      hero.animator.touched(); this.k.audio.play('touch'); this.k.audio.speak(hero.voice, 'touch', this.pan(b.x));
    }
    const back = b.x < 1.2 && b.facing < 0 && input.move < 0;
    // At the outer edge of the first page it is asked once per visit to the edge, not once per tick.
    if (run.exited) this.leftOnce = this.host.left(1);
    else if (back && !this.atEdge) this.leftOnce = this.host.left(-1);
    this.atEdge = back;
  }

  private pan(x: number) { return clamp((x - this.f.camX) / 16, -0.8, 0.8); }

  private listen(b: Body, hero: Being) {
    const { audio } = this.k, pan = this.pan(b.x), say = (m: Parameters<typeof audio.speak>[1]) => audio.speak(hero.voice, m, pan), heavy = clamp(b.a.mass / 40, 0, 1);
    for (let i = 0; i < b.eventCount; i++) {
      const e = b.events[i]!;
      if (e.kind === 'jump') { audio.play('jump', { pan, rate: 1.15 - 0.35 * heavy }); if (b.a.mass > 24) say('effort'); }
      else if (e.kind === 'flap') audio.play('flap', { pan, rate: 1.2 - 0.4 * heavy });
      else if (e.kind === 'land') {
        audio.play('land', { pan, gain: clamp(e.value / 14, 0.15, 1), rate: 1.2 - 0.45 * heavy });
        if (e.value > 9 && b.a.mass > 14) this.jolt = Math.min(0.15, 0.004 * e.value * (0.6 + heavy));
      }
      else if (e.kind === 'bonk') audio.play('land', { pan, gain: 0.5, rate: 1.4 });
      else if (e.kind === 'grab') say('effort');
      else if (e.kind === 'slip') audio.footstep(SURFACE[this.page.id], b.a.mass * 0.6, pan);
      else if (e.kind === 'wobble' || e.kind === 'topple' || e.kind === 'blown') say('worry');
      else if (e.kind === 'fall') audio.play('inkFall', { pan });
      else if (e.kind === 'return') audio.play('inkReturn', { pan });
      else if (e.kind === 'wellTouched') {
        this.colour = 0; this.steered = 0;
        this.f.revealX = b.x; this.f.revealY = b.y;
        audio.play('wellTouch', { pan }); audio.play('reveal'); say('happy');
        hero.animator.mind.lookAtYou(1.2);
      }
    }
  }

  // ---- one picture ----

  private f: Frame = makeFrame();

  update(f: Frame, alpha: number) {
    this.f = f;
    const { sheet, wake, hero, run, world } = this, { audio } = this.k, dt = f.dt, id = this.page.id;
    sheet.update(dt);
    this.reveal(f, dt);
    this.veil = Math.max(smooth(0, 1, sheet.openness), this.veil - dt / VEIL_S);
    this.moveCamera(f, alpha);
    if (sheet.isOpen) { const r = this.sheetRect(f), w = screenToWorld(f, r.x + r.ppt * 8, r.y + r.ppt * 6); this.paperAt.x = w.x; this.paperAt.y = w.y; }
    f.grid = smooth(0, 1, this.veil); f.windX = 1;
    const light = pageLight(this.page, run ? run.body.x : f.camX);
    f.lightX = light.x; f.lightY = light.y; f.lightColor = light.color;

    if (hero && run) {
      const a = hero.animator, b = run.body;
      if (wake) {
        wake.update(dt, f);
        if (wake.closeSheet && !sheet.busy && sheet.isOpen) sheet.close();
        // Every foot stirs the sand it comes down on.
        if (wake.closeSheet) for (let i = 0; i < a.stepCount; i++) { const q = a.steps[i]!; world['puffs'].kick(q.x, q.y, 6, 0.9, 0); }
        if (wake.done) { this.wake = null; this.waking = false; this.o.firstWake = false; }
      } else {
        this.away = clamp(this.away + (this.onPaper && sheet.isOpen && !this.shut ? dt : -dt) / DISSOLVE_S, 0, 1);
        a.dissolve = this.away; a.sheet.x = this.paperAt.x; a.sheet.y = this.paperAt.y;
        this.gaze(f, a, b); a.update(dt, alpha);
      }
      const s = worldToScreen(f, b.x, b.y), css = f.ppt / f.dpr;
      this.spot.x = s.x; this.spot.y = s.y; this.spot.halfW = (hero.rig.bounds.w / 2) * css; this.spot.height = b.shape.height * css; this.spot.airborne = b.mode === 'air';
      if (!wake) for (let i = 0; i < a.stepCount; i++) audio.footstep(SURFACE[id], (b.a.mass / Math.max(1, a.footCount)) * clamp(a.steps[i]!.strength, 0.3, 1.5), this.pan(b.x));
    }
    for (let i = this.dwellers.length - 1; i >= 0; i--) {
      const d = this.dwellers[i]!;
      d.gone = clamp(d.gone + (d.leaving ? dt : -dt) / DISSOLVE_S, 0, 1);
      if (d.leaving && d.gone === 1) { d.who.dispose(); this.dwellers.splice(i, 1); continue; }
      const a = d.who.animator;
      // Whoever moves in or out seeps through the ground.
      a.dissolve = d.gone; a.sheet.x = d.body.x; a.sheet.y = d.body.y + 2;
      this.idle(d, f.time);
      a.update(dt, alpha);
    }

    world.gustClock = run ? run.body.clock : f.time;
    this.actors.length = 0;
    if (hero && run && wake) {
      // Off the paper it throws its shadow on the sand before it gets there, and stirs it up when it does.
      const st = hero.animator.stage, a = this.leaping;
      if (wake.closeSheet) { a.x = st.on ? st.x : run.body.x; a.y = st.on ? Math.min(st.y, run.body.y) : run.body.y; a.w = hero.rig.bounds.w; a.h = run.body.shape.height; this.actors.push(a); }
    } else if (hero && run && run.body.mode !== 'ink' && this.away < 0.5) this.actors.push(actor(hero, run.body));
    for (const d of this.dwellers) if (d.gone < 0.5) this.actors.push(actor(d.who, d.body, BEHIND.size));
    // The colour reaches the edge of the picture: the gulls there take off, and show the way.
    if (!this.startled && this.colour >= 0 && f.revealR > 16) { this.startled = true; const a = this.front; a.x = this.page.goal.x + 6; a.y = this.floor(a.x) - 9.5; this.actors.push(a); }
    world.update(f, this.actors);
    this.placeWisp(f);
    // On the open sheet the squares are what counts, so there the measure comes one step earlier.
    const hint = run?.hint ?? 'none';
    this.measure = damp(this.measure, hint === 'measure' || hint === 'look' && sheet.isOpen && !this.shut ? 1 : 0, 2.5, dt);
    if (id === 'gale' && f.revealR >= 1e5) world.wispProgress = Math.min(1, world.wispProgress + (this.colour >= 0 && this.colour < WISP_WAIT ? 0 : dt / WISP_WALK));

    const quiet = sheet.isOpen && !(wake && wake.t > 2) ? 1 : 0;
    const speed = run && hero ? Math.abs(run.body.vx) / 6 : 0;
    this.pulse = damp(this.pulse, clamp(speed, 0, 1), 0.6, dt);
    audio.duck(quiet);
    audio.music({ place: id, pulse: 0.15 + 0.85 * this.pulse, melody: run ? 0.55 + 0.45 * this.pulse : 0.3, warmth: this.warmth(f) });
    const gust = run && run.body.wind.fy + run.body.wind.fx !== 0 ? 1 : 0.7;
    audio.ambience({ wind: AIR[id].wind * gust, sea: AIR[id].sea * (1 - 0.6 * smooth(8, 50, f.camX)) });
  }
  private warmth(f: Frame) { return f.revealR < 0 ? 0 : this.colour < 0 ? 1 : clamp(this.colour / 4, 0, 1); }

  private reveal(f: Frame, dt: number) {
    if (this.colour < 0) { f.revealR = this.o.restored ? 1e6 : -1; f.revealX = this.page.goal.x; f.revealY = this.page.goal.y; return; }
    this.colour += dt;
    const t = this.colour, r = 3 * t + 2.2 * t * t;
    f.revealR = r > 90 ? 1e6 : r;
  }

  /** Between two walks it looks at what there is to see from home, and up at whoever comes by. */
  private idle(d: Dweller, time: number) {
    const a = d.who.animator, b = this.wake ? null : this.run?.body, { sees } = d.haunt;
    if (b && Math.abs(b.x - d.body.x) < 9) a.lookAt(b.x, b.y - b.shape.height);
    else if ((time + d.haunt.x) % 11 < 6) a.lookAt(sees.x, sees.y);
    else a.lookAway();
  }
  /** The figure on the horizon keeps its own piece of sky: ahead of whoever is played, unless that one is too low to reach it. */
  private placeWisp(f: Frame) {
    const { world, run, hero } = this, { wisp, anchor } = world['scene'], b = hero && run?.body;
    if (world.wispProgress > 0) return;
    const reach = WISP_R * wisp.size, usual = wisp.x - anchor.x - (f.camX - anchor.x) * wisp.par, feet = wisp.y - anchor.y - (f.camY - anchor.y) * wisp.par;
    const at0 = b ? b.x : this.page.checkpoints[0]!.x, x = at0 - f.camX, half = b ? (b.facing > 0 ? b.shape.noseX : b.shape.tailX) : 4, under = (q: Body) => q.y - q.shape.height - f.camY > feet - 0.5;
    const free = b ? under(b) : false, sky = STAGING[this.page.id].skies?.find((s) => at0 > s.x0 && at0 < s.x1);
    let at = free ? usual : Math.max(usual, x + half + CLEAR + reach);
    if (sky) at = free || sky.clear + reach < x - half ? sky.clear : sky.hidden;
    // Past those who live here too, as long as everybody stands still.
    else if (b && Math.abs(b.vx) < 0.5) for (const d of this.dwellers) { const r = BEHIND.size * d.who.rig.bounds.w / 2 + 1 + reach, off = d.body.x - f.camX; if (!under(d.body) && Math.abs(at - off) < r) at = off + r; }
    this.wispAt = this.wispAt === null ? at - usual : damp(this.wispAt, at - usual, 1.1, f.dt);
    world.wispX = this.wispAt;
  }
  private wispAt: number | null = null;

  /** It looks at your finger, at what is in the way when you are stuck, and otherwise wherever it likes. */
  private gaze(f: Frame, a: Being['animator'], b: Body) {
    const o = this.page.obstacle.rect, t = this.colour;
    // It follows the colour out, and then looks where the page goes on.
    if (t > 1 && t < 3.4) a.lookAt(f.revealX + 0.8 * f.revealR, f.revealY - 3 - 0.5 * f.revealR);
    else if (t >= 3.4 && t < 8 && b.vx === 0) a.lookAt(Math.max(this.page.exitX, b.x + 9), b.y - 2);
    else if (this.finger) { const w = screenToWorld(f, this.finger.x, this.finger.y); a.lookAt(w.x, w.y); }
    else if (this.sheet.isOpen) a.lookAt(this.paperAt.x, this.paperAt.y);
    else if ((this.sore > 0 || this.run!.hint !== 'none') && b.vx === 0) a.lookAt((o.x0 + o.x1) / 2, (o.y0 + o.y1) / 2);
    else if (this.alone > BORED_S && !this.o.restored && this.alone % 6 < 2.2) a.lookAt(b.x + 14, b.y - 2);
    else a.lookAway();
  }

  // ---- camera ----

  private sheetPpt(f: Frame) { const w = f.resX / f.dpr, h = f.resY / f.dpr; return Math.min(w / SHEET_VIEW, (h - TOP - FOOT) / 12); }
  private sheetRect(f: Frame) { const ppt = this.sheetPpt(f), h = f.resY / f.dpr; return { x: SIDE, y: Math.max(TOP, (h - 12 * ppt) / 2 - 18), ppt }; }
  resized(f: Frame) { if (this.sheet.isOpen) this.sheet.place(this.sheetRect(f)); this.cam.cut = true; }

  /** What must be seen beside the sheet: the thing to measure, or else the ground where the creature lands. */
  private focusOnObstacle() {
    const { page, run } = this, { measure, rect } = page.obstacle, i = run ? run.landing : landingBefore(page.checkpoints, rect.x0), land = page.checkpoints[i]!;
    const past = this.o.restored || land.x > rect.x1;
    this.focus.x = measure && !past ? (measure.x0 + measure.x1) / 2 : land.x + 2.5;
    this.focus.y = measure && !past ? Math.min(-4.2, (rect.y0 + rect.y1) / 2) : this.floor(land.x) - 4.2;
  }

  /** 0..1: how far the picture has opened for the colour. */
  private get vista() { const t = this.colour; return t < 0 ? 0 : smooth(0, VISTA.out, t) * (1 - smooth(VISTA.hold, VISTA.back, t)) * (1 - this.steered); }

  private moveCamera(f: Frame, alpha: number) {
    const { cam, run, wake, sheet } = this, dt = f.dt, w = f.resX / f.dpr, tallness = f.resY / f.resX;
    const b = run?.body, x = b ? lerp(b.px, b.x, alpha) : this.page.spawn.x, y = b ? lerp(b.py, b.y, alpha) : this.page.spawn.y;
    const speed = b ? Math.abs(b.vx) : 0, tall = b ? b.shape.height : 0, long = b ? b.rig.bounds.w : 6, size = Math.max(long, tall), half = cam.view / 2;
    const shot = shotAt(STAGING[this.page.id].shots, x, this.shot), vista = this.vista;
    // Closer to a tiny one, further from a giant.
    const near = shot.view * (0.84 + 0.16 * smooth(1.5, 4.5, size)) * (1 + 0.09 * smooth(4, 9, speed)) * (1 + 0.12 * smooth(9, 12, tall));
    const view = Math.min(WIDEST, lerp(Math.max(near, 1.9 * long), VISTA.view, vista)), foot = lerp(shot.foot, VISTA.foot, vista);
    // It stands to one side of the picture and looks into the rest; that only changes when it really walks the other way.
    const ahead = this.colour >= 0 && this.colour < VISTA.back ? 1 : b ? b.facing : 1;
    if (cam.cut) { cam.lead = AHEAD * ahead; cam.view = view; cam.foot = foot; }
    else if (speed > 0.6 || this.colour >= 0) cam.lead = damp(cam.lead, AHEAD * ahead, 1.3, dt);
    const tx = clamp(x + cam.lead, half - 6, this.page.width + 5 - half);
    const ground = this.floor(x), lift = (0.5 - cam.foot) * cam.view * tallness;
    // Over a hole or in the air it keeps the last ground in view instead of diving after the feet.
    const ty = (b && b.mode === 'air' && ground < VOID ? lerp(y, ground, 0.35) : Math.min(y, ground >= VOID ? y : ground + 1)) - lift;
    if (cam.cut) { cam.x = tx; cam.y = ty; cam.cut = false; }
    cam.x = damp(cam.x, tx, 2.6, dt); cam.y = damp(cam.y, ty, b?.mode === 'air' ? 1.8 : 2.8, dt); cam.view = damp(cam.view, view, 1.2, dt); cam.foot = damp(cam.foot, foot, 1.2, dt);

    if (wake) this.sheetK = Math.min(this.sheetK, 1 - wake.camera);
    else this.sheetK = clamp(this.sheetK + (sheet.isOpen && !this.shut ? dt : -dt) / 0.55, 0, 1);
    const k = easeInOut(this.sheetK), ppt = lerp(w / cam.view, this.sheetPpt(f), k), sp = this.sheetPpt(f);
    // The middle of what is left of the screen to the right of the sheet.
    const right = SIDE + 16 * sp + 46, sx = this.focus.x - ((right + w) / 2 - w / 2) / sp;
    this.jolt = damp(this.jolt, 0, 9, dt);
    f.ppt = ppt * f.dpr;
    f.camX = lerp(cam.x, sx, k); f.camY = lerp(cam.y, this.focus.y, k) + (f.reducedMotion ? 0 : this.jolt * Math.sin(f.time * 70));
  }
  /** The sheet was put away without waking anyone. */
  private shut = false;

  draw(f: Frame, into: Target | null = null) {
    const { gl } = this.k, { world, hero, wake, sf, post } = this, s = SCENE_SCALE[f.quality];
    const w = Math.round(f.resX * s), h = Math.round(f.resY * s);
    // Nearly every edge smooths itself in its own shader. Samples are for the birds and for folds in a creature.
    if (this.scene?.w !== w || this.scene.h !== h) { this.scene?.dispose(); this.scene = new Target(gl, w, h, { msaa: f.dpr > 1.5 ? 2 : 4, depth: true }); this.drawnAt = -1; }
    Object.assign(sf, f); sf.resX = w; sf.resY = h; sf.ppt = f.ppt * s; sf.dpr = f.dpr * s;
    const { scene } = this, open = this.sheet.openness === 1 && !into, resting = open && !wake && this.sheetK === 1 && (this.away === 0 || this.away === 1);
    // Behind the open sheet, dim and still, every second picture of the world is enough.
    const same = resting && f.time - this.drawnAt < 0.025;
    if (!same) { this.drawWorld(scene, open); this.drawnAt = f.time; }
    post.grade = world.grade;
    post.draw(scene, sf, { dim: 0.4 * smooth(0, 1, this.veil), same }, into);
    if (into) return;
    bindScreen(gl);
    if (this.sheet.isOpen) this.sheet.draw(f);
    if (hero && !wake && this.away > 0 && this.sheet.isOpen) hero.view.drawRunning(f, hero.animator);
    if (wake && wake.layer === 'sheet') { bindScreen(gl); wake.draw(f); }
  }
  /** f.time of the last picture of the world. */
  private drawnAt = -1;

  private drawWorld(scene: Target, covered: boolean) {
    const { world, hero, run, wake, sf } = this;
    scene.bind([1, 1, 1, 1]);
    if (covered) {
      // The paper hides what is behind it, but light bleeds this far in from its edges.
      const r = this.sheetRect(this.f), css = sf.dpr, bleed = 100 * sf.dpr / this.f.dpr;
      this.hidden.set([r.x * css + bleed, r.y * css + bleed, 16 * r.ppt * css - 2 * bleed, 12 * r.ppt * css - 2 * bleed]);
    }
    // On a phone the sheet is so small that light reaches everywhere behind it.
    world.drawBack(sf, covered && this.hidden[2]! > 0 && this.hidden[3]! > 0 ? this.hidden : null);
    for (const d of this.dwellers) if (d.gone < 1) d.who.view.draw(this.behind(sf, d.body), d.who.animator);
    if (wake && hero && !this.warmed) this.warm(hero);
    if (hero && run) { if (!wake) { if (this.away < 1) hero.view.draw(sf, hero.animator); } else if (wake.layer === 'world') wake.draw(sf); }
    world.drawFront(sf);
    if (this.page.obstacle.measure) world.drawMeasure(sf, this.page.obstacle.measure, this.measure);
    scene.resolve();
  }
  /** The same frame, for somebody a step further in: shrunk towards the feet. */
  private behind(f: Frame, b: Body): Frame {
    const k = BEHIND.size, d = Object.assign(this.df, f);
    d.ppt = f.ppt * k; d.camX = b.x - (b.x - f.camX) / k; d.camY = b.y - (b.y - f.camY) / k;
    return d;
  }
  /** A graphics card prepares its programs anew for every kind of target. One pixel while it still lies on the paper, or the picture halts just as it lands. */
  private warm(who: Being) {
    const { gl } = this.k, v = who.view, { paper, sweep, shadow, awake } = v;
    this.warmed = v.awake = true; v.paper = v.sweep = v.shadow = 1;
    gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, 1, 1);
    v.draw(this.sf, who.animator);
    gl.disable(gl.SCISSOR_TEST);
    v.paper = paper; v.sweep = sweep; v.shadow = shadow; v.awake = awake;
  }
  private readonly hidden = new Float32Array(4);
  /** Give the big textures back while something else covers the page. The next draw() makes them again. */
  rest() { this.scene?.dispose(); this.scene = null; }

  /** Give the hero away so that it can walk onto the next page. */
  release(): Being | null { const h = this.hero; if (h) h.animator.dissolve = 0; this.hero = null; this.run = null; return h; }
  dispose() {
    clearTimeout(this.rigTimer); this.dead = true;
    for (const d of this.dwellers) d.who.dispose();
    this.hero?.dispose(); this.world.dispose(); this.scene?.dispose();
  }
}

const STILL: SimInput = { move: 0, jump: false, hold: false }, HOMEWARD: SimInput = { ...STILL };
const actor = (w: Being, b: Body, k = 1): Actor => ({ x: b.x, y: b.y, vx: b.vx, w: k * w.rig.bounds.w, h: k * b.shape.height });
const sameStrokes = (a: readonly Stroke[], b: readonly Stroke[]) => a.length === b.length && a.every((s, i) => s === b[i]);
