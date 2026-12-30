// One page being played: the world, the creature, the sheet over it, and the camera that holds them together.
import type { Surface } from './audio/api';
import { embody, type Being, type Kit } from './cast';
import { makeFrame, screenToWorld, worldToScreen, type Frame } from './core/frame';
import { bindScreen, Target } from './core/gl';
import { clamp, damp, easeInOut, lerp, smooth } from './core/math';
import type { Ptr } from './core/pointer';
import { SCENE_SCALE } from './core/quality';
import { hash } from './core/rng';
import type { Drawing, PageId, Rig, SimInput, SolutionTag, Stroke } from './core/types';
import { Awakening, Wander } from './creature';
import type { Sheet } from './ink/sheet';
import { PAGES } from './pages/index';
import { rigAsync } from './rig/client';
import { createBody, stepBody, type Body } from './sim/body';
import { Gestures, type OnScreen } from './sim/gesture';
import { profileAt, VOID, type PageDef } from './sim/page';
import { landingBefore, PageRun } from './sim/run';
import { pageLight, World, type Actor, type Post } from './world';

const VIEW = 32, SHEET_VIEW = 27, AHEAD = 3, EYE = 5.2;
/** World and sheet always share one scale, so a square is a square. Room for the tools: css px. */
const SIDE = 64, FOOT = 104, TOP = 52;
const DWELLERS = 3;
const SURFACE: Record<PageId, Surface> = { shore: 'sand', chasm: 'sand', crevice: 'rock', gale: 'grass' };
const AIR: Record<PageId, { wind: number; sea: number }> = { shore: { wind: 0.25, sea: 0.6 }, chasm: { wind: 0.5, sea: 0.15 }, crevice: { wind: 0.12, sea: 0.05 }, gale: { wind: 0.85, sea: 0.1 } };
/** Seconds from full colour until the wisp turns away, and how long its walk takes. */
const WISP_WAIT = 5, WISP_WALK = 17;

type Dweller = { who: Being; body: Body; mind: Wander };
export type StageHost = {
  /** A new or redrawn creature, to be saved. */
  drawn(d: Drawing): void;
  /** Unfinished lines, so that nothing is lost if the game is closed now. null: nothing unfinished. */
  draft(strokes: Stroke[] | null): void;
  solved(page: PageId, tag: SolutionTag, first: boolean): void;
  attempts(page: PageId, n: number): void;
  /** The creature walks off the page. */
  left(side: -1 | 1): void;
  unlocked(): Pick<Parameters<Sheet['open']>[0], 'inks' | 'pigments'>;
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
  private wake: Awakening | null = null; private waking = false; private leaving: Being | null = null;
  private hands = new Gestures(); private keys = new Set<string>(); private keyJump = false;
  private readonly keyInput: SimInput = { move: 0, jump: false, hold: false };
  private readonly spot: OnScreen = { x: 0, y: 0, halfW: 0, height: 0, airborne: false };
  private finger: { x: number; y: number } | null = null;
  private cam = { x: 0, y: 0, view: VIEW, cut: true }; private sheetK = 0; private focus = { x: 0, y: 0 };
  private scene: Target | null = null; private sf: Frame = makeFrame();
  private actors: Actor[] = []; private measure = 0; private jolt = 0;
  private draftKept: Stroke[] | null; private rigging: { strokes: Stroke[]; id: string; rig: Promise<Rig> } | null = null; private rigTimer = 0;
  private attempts: number; private leftOnce = false; private pulse = 0;
  rigMs = 0;
  /** Somebody else steers: the automated play-through. */
  pilot: ((run: PageRun) => SimInput) | null = null;

  constructor(private k: Kit, private post: Post, private sheet: Sheet, id: PageId, private host: StageHost, private o: StageOptions) {
    this.page = PAGES[id];
    this.world = new World(k.gl, this.page);
    this.draftKept = o.draft; this.attempts = o.attempts;
    if (o.hero) this.arrive(o.hero, o.from);
    o.dwellers.slice(-DWELLERS).forEach((d, i, all) => this.settle(d, this.home(i, all.length)));
  }

  get awake() { return this.wake !== null; }
  get lost() { return !this.hero && !this.waking; }

  // ---- who is here ----

  private arrive(who: Being, from: -1 | 1) {
    this.hero = who;
    this.run = new PageRun(this.page, who.rig, who.abilities, { restored: this.o.restored, attempts: this.attempts });
    if (from > 0) { const x = this.page.exitX - 3; this.run.body = createBody(who.rig, who.abilities, x, this.floor(x)); this.run.body.facing = -1; }
    else this.run.body.facing = 1;
    this.bind(who, this.run.body);
  }
  private bind(who: Being, body: Body) { who.animator.stage.on = false; who.view.awake = true; who.animator.bind(body, this.floor); }
  private floor = (x: number) => profileAt(this.page.ground, x);

  /** A quiet stretch of ground for someone who lives here. */
  private home(i: number, n: number): number {
    const { goal, exitX, checkpoints } = this.page;
    const spots = this.o.restored ? [checkpoints[0]!.x + 5, goal.x + 5, exitX - 5] : [checkpoints[0]!.x + 6, checkpoints[0]!.x + 2, checkpoints[0]!.x + 9];
    return spots[(i + (n < 3 ? hash(this.o.bookId) : 0)) % spots.length]!;
  }
  private settle(who: Being, x: number) {
    const body = createBody(who.rig, who.abilities, x, this.floor(x)), [a, b] = this.calmGround(x);
    this.bind(who, body);
    this.dwellers.push({ who, body, mind: new Wander(who.animator.p, a, b) });
    if (this.dwellers.length > DWELLERS) this.dwellers.shift()!.who.dispose();
  }
  /** Even ground around x without holes, walls or roofs. */
  private calmGround(x: number): [number, number] {
    const { page } = this, roof = page.ceilings[0], ok = (q: number, s: number) => {
      const y = this.floor(q), z = this.floor(q + s * 0.6);
      return q > 2 && q < page.exitX - 1 && y < VOID && z < VOID && Math.abs(y - z) < 0.45 && !(roof && q > roof[0]![0] - 2 && q < roof.at(-1)![0] + 1);
    };
    const reach = (s: number) => { let q = x; while (Math.abs(q - x) < 7 && ok(q + s * 0.6, s)) q += s * 0.6; return q - s * 0.8; };
    return [Math.min(x, reach(-1)), Math.max(x, reach(1))];
  }

  // ---- the sheet ----

  openSheet() {
    if (this.sheet.isOpen || this.waking) return;
    this.hands.cancel(); this.finger = null; this.keys.clear();
    this.sheet.onChange = (s) => { this.draftKept = s; this.host.draft(s); this.think(s); };
    this.sheet.onWake = (s) => void this.awaken(s);
    this.sheet.onDismiss = () => { this.shut = true; };
    this.shut = false;
    const strokes = this.draftKept ?? this.hero?.drawing.strokes ?? [];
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
  /** The same creature as long as one of its lines is left; otherwise somebody new. */
  private compose(strokes: Stroke[]): Drawing {
    const h = this.hero?.drawing, old = new Set(h?.strokes), same = h && strokes.some((s) => old.has(s));
    if (same) return { ...h, strokes };
    return { id: crypto.randomUUID(), bookId: this.o.bookId, createdAt: new Date().toISOString(), pageId: this.page.id, strokes, version: 1 };
  }

  private async awaken(strokes: Stroke[]) {
    clearTimeout(this.rigTimer);
    this.waking = true;
    const ready = this.rigging && sameStrokes(this.rigging.strokes, strokes) ? this.rigging : this.startRig(strokes);
    const rig = await ready.rig, d = this.compose(strokes), f = this.f, old = this.hero, edited = old?.drawing.id === d.id;
    d.id = edited ? d.id : ready.id;
    const who = embody(this.k, d, rig, this.sheet.view(f).ppt);
    const here = old && this.run ? this.run.body : null;
    if (this.run) this.run.replace(who.rig, who.abilities);
    else this.run = new PageRun(this.page, who.rig, who.abilities, { restored: this.o.restored, attempts: this.attempts });
    if (old && edited) this.leaving = old;
    else if (old && here) this.stay(old, here);
    this.hero = who; this.draftKept = null; this.rigging = null;
    this.host.draft(null); this.host.drawn(d);
    this.sheet.hideInk();
    this.wake = new Awakening(who, this.run.body, this.floor, this.sheet.view(f), this.k.audio, { surface: SURFACE[this.page.id], reducedMotion: f.reducedMotion });
  }
  /** Whoever was here before stays and lives here from now on. */
  private stay(who: Being, body: Body) {
    const x = body.mode === 'ground' ? body.x : this.run!.body.safe.x;
    this.settle(who, x);
  }

  // ---- hands ----

  down(p: Ptr) {
    if (this.sheet.isOpen && !this.waking) { this.sheet.down(p); return; }
    if (this.wake) { if (!this.o.firstWake) this.wake.skip(); return; }
    if (!this.hero) return;
    this.finger = { x: p.x, y: p.y };
    this.hands.down(p.id, p.x, p.y, p.t);
  }
  move(p: Ptr, samples: Ptr[]) {
    if (this.sheet.isOpen && !this.waking) { this.sheet.move(p, samples); return; }
    if (this.finger) { this.finger.x = p.x; this.finger.y = p.y; }
    for (const s of samples) this.hands.move(s.id, s.x, s.y, s.t);
  }
  up(p: Ptr, cancelled: boolean) {
    // Both may hold a touch that began before the sheet opened or closed.
    this.sheet.up(p, cancelled); this.hands.up(p.id, p.t, cancelled); this.finger = null;
  }
  key(code: string, down: boolean) {
    if (!down) { this.keys.delete(code); return; }
    if (code === 'KeyE') this.openSheet();
    if ((code === 'Space' || code === 'ArrowUp') && !this.keys.has(code)) this.keyJump = true;
    this.keys.add(code);
  }
  private input(now: number): SimInput {
    const g = this.hands.read(now, this.spot), k = this.keyInput, dir = (this.keys.has('ArrowRight') ? 1 : 0) - (this.keys.has('ArrowLeft') ? 1 : 0);
    if (dir || this.keyJump || this.keys.has('Space') || this.keys.has('ArrowUp')) {
      k.move = dir; k.jump = this.keyJump; k.hold = this.keys.has('Space') || this.keys.has('ArrowUp'); this.keyJump = false;
      return k;
    }
    return g;
  }

  // ---- one tick ----

  step() {
    for (const d of this.dwellers) { stepBody(d.body, d.mind.step(d.body), this.page); d.who.animator.tick(); }
    const { run, hero } = this;
    if (!run || !hero || (this.waking && !this.wake)) return;
    const b = run.body, free = !this.sheet.isOpen && !this.wake && !this.leftOnce;
    run.step(this.wake ? this.wake.input : free ? this.pilot?.(run) ?? this.input(performance.now()) : STILL);
    hero.animator.tick();
    this.listen(b, hero);
    if (run.attempts !== this.attempts) { this.attempts = run.attempts; this.host.attempts(this.page.id, this.attempts); }
    if (run.solution) {
      const first = !this.o.restored;
      this.o.restored = true;
      this.host.solved(this.page.id, run.solution, first);
      run.solution = null;
    }
    if (!free) return;
    for (let e = this.hands.poll(); e; e = this.hands.poll()) {
      if (e === 'hold') { this.openSheet(); return; }
      hero.animator.touched(); this.k.audio.play('touch'); this.k.audio.speak(hero.voice, 'touch', this.pan(b.x));
    }
    if (run.exited) this.leave(1);
    else if (b.x < 1.2 && b.vx < -0.5 && b.mode === 'ground') this.leave(-1);
  }
  private leave(side: -1 | 1) { this.leftOnce = true; this.hands.cancel(); this.finger = null; this.host.left(side); }
  /** The game had nowhere to go in that direction. */
  stayHere() { this.leftOnce = false; }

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
        this.colour = 0;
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
    const open = smooth(0, 1, sheet.openness);
    this.moveCamera(f, alpha);
    f.grid = open; f.windX = 1;
    const light = pageLight(this.page, run ? run.body.x : f.camX);
    f.lightX = light.x; f.lightY = light.y; f.lightColor = light.color;

    if (hero && run) {
      const a = hero.animator, b = run.body;
      if (wake) {
        wake.update(dt, f);
        if (wake.closeSheet && !sheet.busy && sheet.isOpen) sheet.close();
        if (wake.t > 0.05 && this.leaving) { this.leaving.dispose(); this.leaving = null; }
        if (wake.done) { this.wake = null; this.waking = false; this.o.firstWake = false; }
      } else { this.gaze(f, a, b); a.update(dt, alpha); }
      const s = worldToScreen(f, b.x, b.y), css = f.ppt / f.dpr;
      this.spot.x = s.x; this.spot.y = s.y; this.spot.halfW = (hero.rig.bounds.w / 2) * css; this.spot.height = b.shape.height * css; this.spot.airborne = b.mode === 'air';
      if (!wake) for (let i = 0; i < a.stepCount; i++) audio.footstep(SURFACE[id], (b.a.mass / Math.max(1, a.footCount)) * clamp(a.steps[i]!.strength, 0.3, 1.5), this.pan(b.x));
    }
    for (const d of this.dwellers) d.who.animator.update(dt, alpha);

    world.gustClock = run ? run.body.clock : f.time;
    this.actors.length = 0;
    if (hero && run && !(wake && wake.layer === 'sheet') && run.body.mode !== 'ink') this.actors.push(actor(hero, run.body));
    for (const d of this.dwellers) this.actors.push(actor(d.who, d.body));
    world.update(f, this.actors);
    this.measure = damp(this.measure, run?.hint === 'measure' ? 1 : 0, 2, dt);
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

  /** It looks at your finger, at what is in the way when you are stuck, and otherwise wherever it likes. */
  private gaze(f: Frame, a: Being['animator'], b: Body) {
    const hint = this.run!.hint, o = this.page.obstacle.rect;
    if (this.finger) { const w = screenToWorld(f, this.finger.x, this.finger.y); a.lookAt(w.x, w.y); }
    else if (this.sheet.isOpen) { const r = this.sheetRect(f), w = screenToWorld(f, r.x + r.ppt * 8, r.y + r.ppt * 6); a.lookAt(w.x, w.y); }
    else if (hint !== 'none' && b.vx === 0) a.lookAt((o.x0 + o.x1) / 2, (o.y0 + o.y1) / 2);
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

  private moveCamera(f: Frame, alpha: number) {
    const { cam, run, wake, sheet } = this, dt = f.dt, w = f.resX / f.dpr;
    const b = run?.body, x = b ? lerp(b.px, b.x, alpha) : this.page.spawn.x, y = b ? lerp(b.py, b.y, alpha) : this.page.spawn.y;
    const speed = b ? Math.abs(b.vx) : 0, tall = b ? b.shape.height : 0, half = cam.view / 2;
    const view = VIEW * (1 + 0.09 * smooth(4, 9, speed)) * (1 + 0.12 * smooth(9, 12, tall));
    const tx = clamp(x + (b ? b.facing * AHEAD * smooth(0.3, 3, speed) + 1.5 : 6), half - 6, this.page.width + 5 - half);
    const ground = this.floor(x), lift = EYE + 1.5 * smooth(7, 12, tall);
    // Over a hole or in the air it keeps the last ground in view instead of diving after the feet.
    const ty = (b && b.mode === 'air' && ground < VOID ? lerp(y, ground, 0.35) : Math.min(y, ground >= VOID ? y : ground + 1)) - lift;
    if (cam.cut) { cam.x = tx; cam.y = ty; cam.view = view; cam.cut = false; }
    cam.x = damp(cam.x, tx, 2.6, dt); cam.y = damp(cam.y, ty, b?.mode === 'air' ? 1.8 : 2.8, dt); cam.view = damp(cam.view, view, 1.2, dt);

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
    const { gl } = this.k, { world, hero, run, wake, sf, post } = this, s = SCENE_SCALE[f.quality];
    const w = Math.round(f.resX * s), h = Math.round(f.resY * s);
    if (this.scene?.w !== w || this.scene.h !== h) { this.scene?.dispose(); this.scene = new Target(gl, w, h, { msaa: 4, depth: true }); }
    Object.assign(sf, f); sf.resX = w; sf.resY = h; sf.ppt = f.ppt * s; sf.dpr = f.dpr * s;
    this.scene.bind([1, 1, 1, 1]);
    world.drawBack(sf);
    for (const d of this.dwellers) d.who.view.draw(sf, d.who.animator);
    if (this.leaving) this.leaving.view.draw(sf, this.leaving.animator);
    if (hero && run) { if (!wake) hero.view.draw(sf, hero.animator); else if (wake.layer === 'world') wake.draw(sf); }
    world.drawFront(sf);
    if (this.page.obstacle.measure) world.drawMeasure(sf, this.page.obstacle.measure, this.measure);
    this.scene.resolve();
    post.grade = world.grade;
    post.draw(this.scene, sf, { dim: 0.4 * smooth(0, 1, this.sheet.openness) }, into);
    if (into) return;
    bindScreen(gl);
    if (this.sheet.isOpen) this.sheet.draw(f);
    if (wake && wake.layer === 'sheet') { bindScreen(gl); wake.draw(f); }
  }

  /** Give the hero away so that it can walk onto the next page. */
  release(): Being | null { const h = this.hero; this.hero = null; this.run = null; return h; }
  dispose() {
    clearTimeout(this.rigTimer);
    for (const d of this.dwellers) d.who.dispose();
    this.hero?.dispose(); this.leaving?.dispose(); this.world.dispose(); this.scene?.dispose();
  }
}

const STILL: SimInput = { move: 0, jump: false, hold: false };
const actor = (w: Being, b: Body): Actor => ({ x: b.x, y: b.y, vx: b.vx, w: w.rig.bounds.w, h: b.shape.height });
const sameStrokes = (a: readonly Stroke[], b: readonly Stroke[]) => a.length === b.length && a.every((s, i) => s === b[i]);
