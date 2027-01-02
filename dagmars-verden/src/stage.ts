// One page being played: the world, the creature, the sheet over it, and the camera that holds them together.
import type { Ambience, Surface } from './audio/api';
import { embody, type Being, type Kit } from './cast';
import { makeFrame, screenToWorld, worldToScreen, type Frame } from './core/frame';
import { bindScreen, Target } from './core/gl';
import { clamp, damp, easeInOut, lerp, smooth } from './core/math';
import type { Ptr } from './core/pointer';
import { SCENE_SCALE } from './core/quality';
import type { Drawing, PageId, Rig, SimInput, SolutionTag, Stroke } from './core/types';
import { Awakening, createCreature, Wander } from './creature';
import { deriveAbilities } from './creature/abilities';
import { Finale, type FinaleHost, type FinaleOptions } from './finale';
import { FLOCK, flocks, isStill } from './flow';
import type { Sheet } from './ink/sheet';
import { PAGES } from './pages/index';
import { shotAt, STAGING, type Haunt, type Shot } from './pages/staging';
import { rigAsync } from './rig/client';
import { giveBack, lookingAs, nextLoss, withoutLimb } from './rig/lose';
import { createBody, stepBody, type Body } from './sim/body';
import { Gestures, type OnScreen } from './sim/gesture';
import { lampOf, lightsOf, type Light } from './sim/light';
import { ACT, profileAt, VOID, type PageDef, type Things } from './sim/page';
import { landingBefore, PageRun } from './sim/run';
import { livePage, stepThings } from './sim/things';
import { wallBetween } from './sim/terrain';
import { pageLight, World, type Actor, type Post } from './world';

/** Texture pixels per square for whoever was not just drawn. */
export const LIVING_PPT = 74;
const SHEET_VIEW = 27;
/** The sky was painted for no more than this. */
const WIDEST = 41;
/** While the colour runs out the page is seen from here, for this many seconds: on the way, still, and back. */
const VISTA = { view: 40, foot: 0.09, out: 3, hold: 4.5, back: 7.5 } as const;
/** Clear sky between Viskeren and the hero, tern, and the reach of the figure to each side, in its own measure. */
const CLEAR = 3, WISP_R = 2.3;
/** Those who live here stand a little behind the path: smaller, and higher in the picture. Where several are led, whoever waits is also flatter, its shadow softer, and its lines a step towards the paper behind them. */
const BEHIND = { size: 0.88, volume: 0.35, shadow: 0.4, ink: 0.72 } as const;
/** World and sheet always share one scale, so a square is a square. Room for the tools: css px. */
const SIDE = 72, FOOT = 104, TOP = 52;
/** Below this height the sheet has its tools in two rows, and needs this much on the left. */
const LOW = 420, SIDE_LOW = 104;
const SURFACE: Record<PageId, Surface> = { shore: 'sand', chasm: 'sand', crevice: 'rock', gale: 'grass', pond: 'moss', lever: 'moss', trunk: 'moss', sleeper: 'moss', dark: 'rock', deep: 'rock', thread: 'grass', hand: 'sand', white: 'sand' };
const AIR: Record<PageId, Ambience> = { shore: { wind: 0.25, sea: 0.6 }, chasm: { wind: 0.5, sea: 0.15 }, crevice: { wind: 0.12, sea: 0.05 }, gale: { wind: 0.85, sea: 0.1 },
  pond: { wind: 0.06, sea: 0, leaves: 0.3, water: 0.6 }, lever: { wind: 0.12, sea: 0, leaves: 0.45 }, trunk: { wind: 0.2, sea: 0, leaves: 0.6 }, sleeper: { wind: 0.04, sea: 0, leaves: 0.22 },
  dark: { wind: 0.06, sea: 0, crickets: 0.35, high: 0.15 }, deep: { wind: 0.04, sea: 0, water: 0.4, crickets: 0.12 }, thread: { wind: 0.35, sea: 0, crickets: 0.1, high: 0.6 }, hand: { wind: 0.2, sea: 0 }, white: { wind: 0, sea: 0 } };
/** A finger on another creature is a touch for this long, ms, or until it has moved this far, css px. After that it shows the way like any other. */
const PICK_MS = 200, PICK_FAR = 14;
/** Seconds from full colour until the wisp turns away, and how long its walk takes. */
const WISP_WAIT = 5, WISP_WALK = 17;

/** How long ink takes to leave the world for the paper, or to come back. */
const DISSOLVE_S = 0.7;
/** After a failed attempt it looks at what stopped it, and the pencil stirs, for this many seconds. */
const SORE_S = 4.5;
/** Seconds between two times the trunk stirs by itself, and how hard. */
const STIRS_S = 5, STIR = 1.1;
/** Left alone this long it looks where the page goes on; if nobody has ever led it, it takes a few steps by itself. */
const BORED_S = 6, RESTLESS_S = 10;

/** Squares between two places where the hand sets its fingers down. */
const GRIP = 5;
const NO_AIR: Partial<Ambience> = { leaves: 0, water: 0, breath: 0, crickets: 0, deepwater: 0, high: 0, swarm: 0, moths: 0, rub: 0, under: 0, hush: 0 };

/** The world lights up in this time, while whoever woke is still in the air. */
const VEIL_S = 0.55;

/** gone: 0 here, 1 dissolved. depth: 0 in front where one leads, 1 a step further in. stays: was led here and left standing, on the spot. draft: lines on its sheet when it was left. */
type Dweller = { who: Being; body: Body; mind: Wander; haunt: Haunt; home: boolean; gone: number; leaving: boolean; depth: number; stays: boolean; draft: Stroke[] | null };
/** What will be left of `of` without one of its limbs, made before the hand is there. */
type Rest = { of: Being; limb: number; who: Being | null };
export type StageHost = {
  /** A new or redrawn creature, to be saved. */
  drawn(d: Drawing): void;
  /** Lines nobody has woken yet, on the sheet and on those of the others by their id, so that nothing is lost if the game is closed now. */
  draft(strokes: Stroke[], others: Record<string, Stroke[]>): void;
  solved(page: PageId, tag: SolutionTag): void;
  /** Who is led now, and who else stands on the page. */
  here(hero: string, others: string[]): void;
  /** How far it has got, and what stays as it was left. See Place. */
  reached(at: number, hooked: string | undefined): void;
  attempts(page: PageId, n: number): void;
  /** The creature walks off the page. False: there is nothing on that side. */
  left(side: -1 | 1): boolean;
  unlocked(): Pick<Parameters<Sheet['open']>[0], 'inks' | 'pigments' | 'fresh'>;
} & FinaleHost;
export type StageOptions = {
  restored: boolean; attempts: number;
  /** The creature that arrives, if there is one, and through which edge. */
  hero: Being | null; from: -1 | 1;
  /** Where on the page it was the last time, instead of at that edge. */
  at?: number;
  /** The trunk lies pressed, as it was left; strong: by the hero alone. */
  hooked: boolean; strong: boolean;
  /** Others who live here, oldest first. */
  dwellers: readonly Being[];
  draft: Stroke[] | null; drafts: Record<string, Stroke[]>;
  bookId: string; reducedMotion: boolean; firstWake: boolean;
  /** Only asked for on the last page. */
  finale: Omit<FinaleOptions, 'restored'>;
};

export class Stage {
  readonly page: PageDef; readonly world: World; readonly finale: Finale | null;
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
  /** A finger that came down on another creature: nobody knows yet whether it means that one or the way there. */
  private pick: { go: () => void; p: Ptr } | null = null; /** The finger that leads the sun. */ private sun = -1; private depth = 0; private readonly bodies: Body[] = [];
  /** Somebody has been led by a touch since the game was opened: no need to ask for it any more. */
  private static known = false; private hooked: boolean; private awoke = -1; /** Seconds until resin drips. */ private drip = 2;
  /** Seconds it has stood on the trunk without being enough, and seconds somebody else has been asking to come along. */
  private held = 0; private call = 0;
  private readonly spot: OnScreen = { x: 0, y: 0, halfW: 0, height: 0, airborne: false };
  private finger: { x: number; y: number } | null = null;
  private cam = { x: 0, y: 0, view: 32, foot: 0.16, lead: 4.5, cut: true }; private sheetK = 0; private focus = { x: 0, y: 0 };
  private scene: Target | null = null; private sf: Frame = makeFrame();
  private readonly shot: Shot = { x: 0, view: 0, foot: 0, ahead: 0 };
  /** 1 while the finger leads it on: then the picture follows and does not linger. */
  private steered = 0;
  /** Dimming and squares: they come with the paper and leave a little after it. */
  private veil = 0;
  private warmed = false; private readonly df: Frame = makeFrame();
  private startled = false; private readonly front: Actor = { x: 0, y: 0, vx: 0, w: 5, h: 10 };
  private readonly leaping: Actor = { x: 0, y: 0, vx: 0, w: 0, h: 0 };
  private actors: Actor[] = []; /** Who can give light. */ private readonly shining: Body[] = []; private readonly lights: Light[] = []; private measure = 0; private jolt = 0;
  private draftKept: Stroke[] | null; private rigging: { strokes: Stroke[]; id: string; rig: Promise<Rig> } | null = null; private rigTimer = 0;
  private attempts: number; private leftOnce = false; private pulse = 0; private sore = 0; private alone = 0; private led = false; private atEdge = false;
  rigMs = 0;
  /** Somebody else steers: the automated play-through. */
  pilot: ((run: PageRun) => SimInput) | null = null;

  constructor(private k: Kit, private post: Post, private sheet: Sheet, id: PageId, private host: StageHost, private o: StageOptions) {
    this.page = livePage(PAGES[id], o.restored, o.hooked); this.hooked = this.page.things!.hooked;
    this.world = new World(k.gl, this.page, o.finale.weather);
    // Viskeren has been found, and sits by its path.
    if (o.finale.face && !o.finale.before) { this.world.wispProgress = 1; this.world.wispX = 1e4; }
    this.finale = this.page.giant ? new Finale(k, this.page, this.world, host, { ...o.finale, restored: o.restored }) : null;
    if (this.finale) Object.assign(this.finale.sheets, o.drafts);
    this.draftKept = o.draft; this.attempts = o.attempts;
    if (o.hero) this.arrive(o.hero, o.from);
    const room = this.flock ? Math.min(FLOCK - 1, this.haunts.length) : this.haunts.length;
    o.dwellers.forEach((d, i, all) => { if (i < all.length - room) d.dispose(); else { const h = this.free(0); this.settle(d, h, h.x); } });
  }

  /** Nothing may lie on the picture now. */
  get awake() { return this.wake !== null || this.finale?.silent === true; }
  /** The hand is out, or will be: what it takes, and what is drawn meanwhile, never touches the drawing in the book. */
  get hunted() { return this.page.chase !== undefined && !this.page.things!.calm; }
  get lost() { return !this.hero && !this.waking; }
  /** The pencil is what helps now. */
  get asks() { return this.lost || this.finale?.blank || this.sore > 0 || this.run !== null && this.run.hint !== 'none'; }

  // ---- who is here ----

  private arrive(who: Being, from: -1 | 1) {
    this.hero = who;
    this.run = new PageRun(this.page, who.rig, who.abilities, { restored: this.o.restored, attempts: this.attempts, at: this.o.at, strong: this.o.strong });
    this.at = this.run.checkpoint();
    const at = this.o.finale.before && this.finale ? this.page.things!.palm.x : from > 0 ? this.page.exitX - 3 : null;
    if (at !== null) { this.run.body = createBody(who.rig, who.abilities, at, this.floor(at)); this.run.body.facing = from > 0 ? -1 : 1; }
    else this.run.body.facing = 1;
    this.bind(who, this.run.body);
  }
  private get flock() { return flocks(this.page.id); }
  private bind(who: Being, body: Body) { who.animator.stage.on = false; who.view.awake = true; this.colours(who); who.animator.bind(body, (x) => this.under(body, x), this.page); }
  /** On the last page everybody keeps the colours of where it was drawn. */
  private colours({ view, drawing }: Being) { view.page = this.finale ? drawing.pageId : this.page.id; }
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
    this.dwellers.push({ who, body, mind: new Wander(who.animator.p, Math.max(a, haunt.x - 1.6), Math.min(b, haunt.x + 1.6)), haunt, home: x === haunt.x, gone, leaving: false, depth: x === haunt.x ? 1 : 0, stays: false, draft: this.o.drafts[who.drawing.id] ?? null });
  }
  /** It was led and is left: it stands exactly where it stood, and keeps doing what it did there. One too many: the lightest that does no work moves out. */
  private leave(who: Being, body: Body, draft: Stroke[] | null = null) {
    const here = this.dwellers.filter((d) => !d.leaving), o = this.page.obstacle.rect, worth = ({ body: q, draft: d }: Dweller) => (q.x > o.x0 && q.x < o.x1 ? 1000 : 0) + (d ? 500 : 0) + q.a.mass;
    if (here.length > FLOCK - 2) here.reduce((a, b) => (worth(b) < worth(a) ? b : a)).leaving = true;
    this.dwellers.push({ who, body, mind: new Wander(who.animator.p, body.x, body.x), haunt: { x: body.x, sees: { x: body.x + 9 * body.facing, y: body.y - 2 } }, home: true, gone: this.away, leaving: false, depth: this.depth, stays: true, draft });
  }
  /** Touched: from now on this is the one you lead. */
  private lead(d: Dweller) {
    const { run, hero, draftKept } = this;
    if (!run || !hero || d.leaving) return;
    this.dwellers.splice(this.dwellers.indexOf(d), 1);
    // Lines of the one who is left stay with it; those of nobody yet stay on the sheet, unless there are others that belong there.
    const its = draftKept && (d.draft || isStill(hero.drawing, draftKept)) ? draftKept : null;
    this.leave(hero, run.body, its);
    if (its || d.draft) { this.draftKept = d.draft; this.saveDrafts(); }
    this.follow(run, d);
  }
  /** On the last page: somebody out of the crowd. */
  private leadGuest(who: Being) {
    const { run, hero, draftKept } = this, { sheets } = this.finale!, body = run && hero ? this.finale!.choose(who) : null;
    if (!run || !hero || !body) return;
    const its = sheets[who.drawing.id] ?? null, old = draftKept && (its || isStill(hero.drawing, draftKept)) ? draftKept : null;
    this.finale!.leave(hero, run.body);
    delete sheets[who.drawing.id];
    if (old) sheets[hero.drawing.id] = old;
    if (old || its) { this.draftKept = its; this.saveDrafts(); }
    this.bind(who, body);
    this.follow(run, { who, body, depth: 0, gone: 0 });
  }
  private follow(run: PageRun, d: Pick<Dweller, 'who' | 'body' | 'depth' | 'gone'>) {
    const { audio } = this.k;
    d.body.clock = run.body.clock;
    run.take(d.body);
    this.hero = d.who; this.depth = d.depth; this.away = d.gone; this.onPaper = false; this.sore = this.alone = 0; this.led = Stage.known = true;
    this.hands.cancel();
    d.who.animator.touched(); audio.play('touch'); audio.speak(d.who.voice, 'touch', this.pan(d.body.x));
    this.tell();
  }
  private tell() { if (this.hero) this.host.here(this.hero.drawing.id, this.flock ? this.dwellers.filter((d) => !d.leaving).map((d) => d.who.drawing.id) : []); }
  private saveDrafts() { if (this.hunted) return; const all: Record<string, Stroke[]> = { ...this.finale?.sheets }; for (const { who, draft } of this.dwellers) if (draft) all[who.drawing.id] = draft; this.host.draft(this.draftKept ?? [], all); }
  /** Another creature under the finger, unless the one that is led is nearer. */
  private otherAt(p: Ptr): Dweller | null {
    const { run } = this;
    if (!this.flock || !run || this.waking || this.wake || this.hunted) return null;
    let best: Dweller | null = null, at = Math.min(1, this.hits(run.body, p, 1));
    for (const d of this.dwellers) { const q = this.hits(d.body, p, this.sizeOf(d.depth)); if (q < at && !d.leaving) { at = q; best = d; } }
    return best;
  }
  /** How far from somebody of k times its size a finger is: under 1 it touches. */
  private hits(b: Body, p: Ptr, k: number): number {
    const { f } = this, w = screenToWorld(f, p.x, p.y), m = (22 * f.dpr) / f.ppt;
    return Math.max(Math.abs(w.x - b.x) / ((k * b.rig.bounds.w) / 2 + m), Math.abs(w.y - b.y + (k * b.shape.height) / 2) / ((k * b.shape.height) / 2 + m));
  }
  private sizeOf(depth: number) { return lerp(1, BEHIND.size, depth); }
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
    const { finale } = this;
    if (finale?.blank) { this.openFace(); return; }
    if (this.sheet.isOpen || this.waking || this.leftOnce || finale && (finale.silent || finale.facing) || this.hunted && this.run?.body.mode === 'ink') return;
    this.letGo();
    this.unfolded = true;
    // An empty sheet is not a draft: put away, it leaves the creature as it was.
    this.sheet.onChange = (s) => { this.draftKept = s.length ? s : null; this.saveDrafts(); this.onPaper = isStill(this.hero?.drawing, s); this.think(s); };
    this.sheet.onWake = (s) => void this.awaken(s);
    this.sheet.onDismiss = () => { this.shut = true; };
    this.shut = false;
    const strokes = this.draftKept ?? this.hero?.drawing.strokes ?? [];
    this.onPaper = isStill(this.hero?.drawing, strokes);
    this.focusOnObstacle();
    this.sheet.open({ strokes, ...this.host.unlocked(), rect: this.sheetRect(this.f), trace: this.whole?.drawing.strokes.filter((q) => !strokes.includes(q)) });
    if (strokes.length) this.think(strokes.slice());
  }

  /** The sheet lies over Viskeren's face, as big as that is. Nothing on it has to do with the one who is led. */
  private openFace() {
    const { sheet } = this, finale = this.finale!;
    if (sheet.isOpen || this.waking || this.wake || this.leftOnce || finale.waking) return;
    this.letGo();
    finale.facing = true; this.onPaper = this.shut = false;
    sheet.onChange = (s) => finale.sketched(s);
    sheet.onWake = (s) => { finale.give(s); sheet.melt(); };
    sheet.onDismiss = () => { this.shut = true; };
    sheet.open({ strokes: finale.lines, ...this.host.unlocked(), rect: this.sheetRect(this.f), trace: finale.oval, lasting: true });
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
    // The sheet may have been opened just before the hand got something.
    if (h && (this.hunted ? sameStrokes(h.strokes, strokes) || this.whole && sameStrokes(this.whole.drawing.strokes, strokes) : isStill(h, strokes))) return { ...h, strokes };
    return { id: crypto.randomUUID(), bookId: this.o.bookId, createdAt: new Date().toISOString(), pageId: this.page.id, strokes, version: 1 };
  }

  private async awaken(strokes: Stroke[]) {
    clearTimeout(this.rigTimer);
    this.waking = true;
    const ready = this.rigging && sameStrokes(this.rigging.strokes, strokes) ? this.rigging : this.startRig(strokes);
    const d = this.compose(strokes), old = this.hero, edited = old?.drawing.id === d.id, { whole } = this;
    if (!edited) d.id = ready.id;
    // Somebody new is made of what the hand has left, and what it took will flow back to that one.
    const all = whole && old && !edited ? { ...d, strokes: giveBack(strokes, old.drawing.strokes, whole.drawing.strokes) } : d;
    const [rig, more] = await Promise.all([ready.rig, all.strokes === strokes ? null : rigAsync(all)]);
    if (this.dead) return;
    const f = this.f;
    const who = embody(this.k, d, rig, this.sheet.view(f).ppt);
    const here = old && this.run ? this.run.body : null;
    if (this.run && this.hunted) this.run.shed(who.rig, who.abilities);
    else if (this.run) this.run.replace(who.rig, who.abilities, edited);
    else this.run = new PageRun(this.page, who.rig, who.abilities, { restored: this.o.restored, attempts: this.attempts });
    // The one who was drawn first is not here any more, but safe and whole in the book.
    if (!edited && whole && whole !== old) whole.dispose();
    if (this.hunted) { this.forget(); if (!edited) this.whole = more && remains(this.k, who, all, lookingAs(more.rig, rig)); }
    if (old && (edited || this.hunted)) old.dispose();
    else if (old && here) { if (this.finale) this.finale.leave(old, here); else if (this.flock) this.leave(old, here); else this.stay(old, here); }
    this.hero = who; this.away = this.depth = 0; this.draftKept = null; this.rigging = null; this.sore = 0; this.alone = 0;
    if (!this.hunted || !edited) this.host.drawn(all);
    this.saveDrafts(); this.tell();
    this.sheet.hideInk();
    this.colours(who);
    const { body } = this.run;
    this.wake = new Awakening(who, body, (x) => this.under(body, x), this.sheet.view(f), this.k.audio, { surface: this.surface(body), reducedMotion: f.reducedMotion, page: this.page });
  }
  /** Whoever was here before stays and lives here from now on. It walks home if there is a way, else it seeps through the ground. */
  private stay(who: Being, body: Body) {
    const { x } = body, haunt = this.free(x), [a, b] = this.calmGround(x, 40);
    if (body.mode === 'ground' && haunt.x > a && haunt.x < b) this.settle(who, haunt, x, this.away); else this.settle(who, haunt, haunt.x, 1);
  }

  // ---- what the hand takes ----

  /** As it was drawn, while the one who is led is only what the hand has left of it. */
  private whole: Being | null = null; private rest_: Rest | null = null;
  /** The hand has just got a piece, and this will be left. */
  private losing: Rest | null = null;
  /** The next piece is known before it is taken: cutting, rigging and painting what is left takes longer than a stride. */
  private foresee(limb = -1): Rest | null {
    const { hero, run, rest_: was } = this;
    if (!hero || !run || !this.hunted) return null;
    const i = limb < 0 ? nextLoss(hero.rig, run.body.facing * hero.rig.facing > 0 ? -1 : 1) : limb;
    if (was?.of === hero && was.limb === i) return was;
    this.forget();
    if (i < 0) return null;
    const rest: Rest = this.rest_ = { of: hero, limb: i, who: null }, d = withoutLimb(hero.drawing, hero.rig, i);
    void rigAsync(d).then(({ rig }) => { if (!this.dead && this.rest_ === rest) rest.who = remains(this.k, hero, d, lookingAs(rig, hero.rig)); });
    return rest;
  }
  private forget() { this.rest_?.who?.dispose(); this.rest_ = this.losing = null; }
  /** Somebody else in the same place, in the same stride. */
  private become(who: Being) {
    const old = this.hero!, run = this.run!;
    run.shed(who.rig, who.abilities);
    this.bind(who, run.body);
    // What was missing runs back in from where it was rubbed out.
    if (who === this.whole && run.body.mode !== 'ink') who.animator.flowBack(old.animator); else who.animator.takeOver(old.animator);
    who.view.takeOver(old.view);
    this.hero = who;
    if (old === this.rest_?.of) this.forget();
    if (old !== this.whole) old.dispose();
  }
  private lose() {
    const { losing, hero } = this, who = losing?.who;
    if (!who || !hero!.animator.crumbled) return;
    losing.who = this.losing = null; this.whole ??= hero;
    this.become(who);
  }
  /** Every line flows back. */
  private mend() {
    const { whole } = this;
    this.losing = null;
    if (!whole) return;
    this.become(whole); this.whole = null; this.draftKept = null;
    this.k.audio.play('linesBack', { pan: this.pan(this.run!.body.x) });
  }

  // ---- hands ----

  down(p: Ptr) {
    if (this.sheet.isOpen && !this.waking && !this.shut) { this.sheet.down(p); return; }
    if (this.wake && !this.o.firstWake) this.wake.skip();
    if (this.lost) { this.openSheet(); return; }
    if (this.finale) this.finale.tapped = true;
    // Also while it wakes up: a finger that is already pointing the way counts as soon as it stands.
    if (this.pick) this.point();
    const go = this.finger ? null : this.meant(p);
    if (go === 'sun') { this.sun = p.id; this.finale!.lead(this.f, p); return; }
    this.finger = { x: p.x, y: p.y }; this.led = true;
    if (go) this.pick = { go, p: { ...p } }; else this.hands.down(p.id, p.x, p.y, p.t);
  }
  /** What a short touch there does, if it is for somebody else than the one who is led. */
  private meant(p: Ptr): (() => void) | 'sun' | null {
    const { finale, run } = this;
    if (!finale) { const d = this.otherAt(p); return d && (() => this.lead(d)); }
    if (this.waking || this.wake) return null;
    const on = finale.touch(this.f, p, run ? this.hits(run.body, p, 1) : 1);
    return on === 'face' ? () => this.openFace() : on === 'cloud' ? () => finale.stir() : on === 'sun' || !on ? on : () => this.leadGuest(on);
  }
  /** It did not mean the creature, but the way there. */
  private point() { const { p } = this.pick!; this.pick = null; this.hands.down(p.id, p.x, p.y, p.t); }
  move(p: Ptr, samples: Ptr[]) {
    if (this.sheet.isOpen && !this.waking && !this.shut) { this.sheet.move(p, samples); return; }
    if (p.id === this.sun) { this.finale!.lead(this.f, p); return; }
    if (this.finger) { this.finger.x = p.x; this.finger.y = p.y; }
    if (this.pick?.p.id === p.id) { if (Math.hypot(p.x - this.pick.p.x, p.y - this.pick.p.y) < PICK_FAR) return; this.point(); }
    for (const s of samples) this.hands.move(s.id, s.x, s.y, s.t);
  }
  up(p: Ptr, cancelled: boolean) {
    if (p.id === this.sun) { this.sun = -1; this.finale!.release(); return; }
    if (this.pick?.p.id === p.id) { const { go } = this.pick; this.pick = this.finger = null; if (!cancelled) go(); return; }
    // Both may hold a touch that began before the sheet opened or closed.
    this.sheet.up(p, cancelled); this.hands.up(p.id, p.t, cancelled); this.finger = null;
  }
  /** The glass is empty and no key is down. */
  letGo() { this.hands.cancel(); this.finger = this.pick = null; if (this.sun >= 0) { this.sun = -1; this.finale!.release(); } this.keys.clear(); this.keyJump = false; }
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
    const { page: { lever: l, sleeper }, run } = this, { x } = d.body;
    if (d === this.caller && this.hop) { this.hop = false; return HOP; }
    // Whoever weighs on the trunk stays there, and nobody who lives here moves while something sleeps.
    if (d === this.caller || l && x > l.near && x < l.far || sleeper && !this.o.restored) return STILL;
    // Nor does a light that holds the way open for the other.
    if ((d.stays || d.home) && !this.page.shy) this.makeRoom(d);
    if (d.stays) return STILL;
    const off = d.haunt.x - d.body.x;
    d.home ||= Math.abs(off) < 0.4 || d.body.blocked !== 0;
    if (d.home) return run && this.flock && Math.abs(run.body.x - x) < (run.body.rig.bounds.w + d.body.rig.bounds.w) / 2 + 2 ? STILL : d.mind.step(d.body);
    HOMEWARD.move = 0.85 * Math.sign(off);
    return HOMEWARD;
  }

  /** Would somebody nearer hide its face, if it stood at x turned that way? */
  private behindSomebody(d: Dweller, x: number, turned: number): boolean {
    const { eyes, origin, facing } = d.body.rig, face = x + (eyes.length ? (eyes.reduce((s, e) => s + e.x, 0) / eyes.length - origin.x) * facing * turned : 0), over = (q: Body) => { const ahead = (face - q.x) * q.facing; return ahead < q.shape.noseX + 0.6 && -ahead < q.shape.tailX + 0.6; };
    return over(this.run!.body) || this.dwellers.slice(this.dwellers.indexOf(d) + 1).some((o) => !o.leaving && over(o.body));
  }
  /** When the one who is led has stopped in front of its face, it moves house to the nearest spot where it can be seen, if there is one. */
  private makeRoom(d: Dweller) {
    const b = this.run?.body, { x, facing } = d.body;
    if (!this.flock || !b || this.wake || b.mode !== 'ground' || Math.abs(b.vx) > 0.3 || !this.behindSomebody(d, x, facing)) return;
    const [lo, hi] = this.calmGround(x, 9), end = x < this.page.obstacle.rect.x0 ? Math.min(hi, this.page.obstacle.rect.x0) : hi;
    for (let off = 0.5; off < 9; off += 0.5) for (const s of [-1, 1]) {
      const to = x + s * off;
      if (to < lo || to > end || this.behindSomebody(d, to, s)) continue;
      d.haunt = { x: to, sees: d.haunt.sees }; d.home = d.stays = false; d.mind = new Wander(d.who.animator.p, to, to);
      return;
    }
  }

  step() {
    if (this.page.lever && this.sore >= 2 && this.sore - 1 / 60 < 2 && !this.wake) this.hero?.animator.mind.lookAtYou(1.6);
    this.sore = Math.max(0, this.sore - 1 / 60);
    for (const d of this.dwellers) {
      const input = this.steer(d);
      stepBody(d.body, input, this.page);
      // Only to be seen: a hop on the spot, not a leap.
      if (input === HOP) d.body.vy *= 0.6;
      d.who.animator.tick();
    }
    const { run, bodies, finale } = this;
    let { hero } = this;
    finale?.step(run?.body ?? null);
    bodies.length = 0;
    for (const d of this.dwellers) if (!d.leaving) bodies.push(d.body);
    const off = this.waking && !this.wake, { hunted } = this;
    if (!run || !hero || off && !hunted) { stepThings(this.page, bodies, 1 / 60); return; }
    if (this.pick && performance.now() - this.pick.p.t > PICK_MS) this.point();
    run.others = bodies;
    let b = run.body;
    const free = !this.sheet.isOpen && !this.wake && !this.leftOnce && !finale?.holds;
    const input = this.wake ? this.wake.input : free ? this.pilot?.(run) ?? this.input(performance.now()) : STILL;
    // The hand does not go up before the pen is put away.
    if (finale && (this.sheet.isOpen || this.waking)) this.page.things!.waits = Math.min(0, this.page.things!.waits);
    // While it lies on the paper nothing happens to it out here. The hand does not wait for the pen, but it takes its time.
    if (this.sheet.isOpen && !this.shut && !this.wake && (this.onPaper || hunted) || hunted && (off || this.wake && !input.move && !this.wake.done)) run.wait(); else run.step(input);
    if (off) return;
    if (hunted) { this.flee(run); b = run.body; hero = this.hero!; }
    if (this.page.lever) this.weigh(b, this.page.things!);
    if (this.page.shy) this.held = clamp(this.held + (this.page.things!.open < 0.4 && Math.abs(b.x - this.page.shy.x) < 5 ? 1 : -0.3) / 60, 0, 9);
    this.keepPlace(run, hero);
    if (this.alone > 1 && this.past(b) && run.standing) b.facing = -1;
    this.steered = damp(this.steered, this.colour > 1.2 && Math.abs(input.move) > 0.5 ? 1 : 0, 1.6, 1 / 60);
    hero.animator.tick();
    this.listen(b, hero);
    if (run.attempts !== this.attempts) { if (run.attempts > this.attempts) this.sore = SORE_S; this.attempts = run.attempts; this.host.attempts(this.page.id, this.attempts); }
    if (run.solution) {
      this.o.restored = true; this.sore = 0;
      this.host.solved(this.page.id, run.solution);
      run.solution = null;
      if (this.whole) { this.mend(); b = run.body; hero = this.hero!; }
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

  /** The others stand aside before the hand comes past. */
  private flee(run: PageRun) {
    if (this.page.things!.after > 0) { for (const d of this.dwellers) d.leaving = true; if (!this.losing && run.body.facing > 0) this.foresee(); }
    this.lose();
    // As ink it has no shape: what comes together again at the other end is all of it.
    if (this.whole && run.body.mode === 'ink' && run.body.t > 0.5) this.mend();
  }

  /** Standing on the trunk without being enough. Alone there it looks at what gives way under it, and then at you. */
  private weigh(b: Body, t: Things) {
    const { near } = this.page.lever!, tries = this.surface(b) === 'wood' && b.vx === 0 && !t.hooked && t.pressed < 1;
    if (this.sore === 0) this.held = clamp(this.held + (tries ? 1 : -0.3) / 60, 0, 9);
    if (this.held > 2.5 && this.dwellers.every((d) => d.leaving)) { this.held = 0; this.sore = SORE_S; }
    // Tried again and again: now and then the trunk stirs on its stone by itself.
    if (this.run!.hint === 'measure' && t.tilt < 0.01 && !t.hooked && b.x < near && b.clock % STIRS_S < 1 / 60) t.turning = STIR;
  }
  private at = 0; private presser: string | undefined;
  /** So that the book opens where it was closed. */
  private keepPlace(run: PageRun, hero: Being) {
    const at = run.checkpoint(), by = this.page.things!.hooked ? this.presser ?? (run.strong === run.body ? hero.drawing.id : '') : undefined;
    if (at === this.at && by === this.presser) return;
    this.at = at; this.presser = by;
    this.host.reached(at, by);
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
      else if (e.kind === 'splash') { audio.play('splash', { pan, gain: clamp(0.25 + e.value / 14 + 0.3 * heavy, 0.3, 1), rate: 1.25 - 0.45 * heavy }); if (e.value > 5) this.jolt = 0.05 * heavy; }
      else if (e.kind === 'surface') audio.play('surface', { pan, rate: 1.2 - 0.4 * heavy });
      else if (e.kind === 'stroke') audio.play('stroke', { pan, gain: 0.7, rate: 1.2 - 0.4 * heavy });
      else if (e.kind === 'woke' || e.kind === 'snap') say('worry');
      else if (e.kind === 'rubbed') {
        audio.play('rubOut', { pan }); say('worry'); this.jolt = 0.04;
        this.losing = this.foresee(e.value);
        // Nothing of this one sticks out: it only felt the finger tips.
        if (e.value < 0) hero.animator.mind.startle();
      }
      else if (e.kind === 'slip') audio.footstep(this.surface(b), b.a.mass * 0.6, pan);
      else if (e.kind === 'wobble' || e.kind === 'topple' || e.kind === 'blown') say('worry');
      else if (e.kind === 'fall' || e.kind === 'gone') audio.play('inkFall', { pan });
      else if (e.kind === 'return') audio.play('inkReturn', { pan });
      else if (e.kind === 'wellTouched') {
        this.colour = 0; this.steered = 0;
        this.f.revealX = b.x; this.f.revealY = b.y;
        audio.play('wellTouch', { pan }); audio.play('reveal'); say('happy');
        hero.animator.mind.lookAtYou(1.2);
      }
    }
  }

  private surface(b: Body): Surface {
    const { page: { id, lever, sleeper, obstacle, shades, web } } = this, on = (x0: number, x1: number) => b.x > x0 && b.x < x1;
    if (this.finale) return this.finale.surface(b, this.colour < 0 ? this.o.restored : this.colour > 2);
    return b.climbing ? 'resin' : b.wet > 0.4 ? (id === 'deep' ? 'deep' : 'mud') : web && on(web.x0, web.x1) ? 'thread' : b.ledge >= 0 && b.ledge < (shades?.length ?? 0) ? 'lit' : b.ledge >= 0 || lever && on(lever.near, lever.far) || id === 'trunk' && b.y < obstacle.rect.y1 - 2 ? 'wood' : sleeper && on(sleeper.body.x0, sleeper.body.x1) ? 'hide' : SURFACE[id];
  }
  /** What moves by itself is heard, and shakes the ground a little. */
  private hear(f: Frame) {
    const { audio } = this.k, { lever, sleeper, things: t, id } = this.page, b = this.run?.body, x = b ? b.x : f.camX, y = b ? b.y : 0, air = AIR[id], a = this.air;
    if (this.finale) {
      const under = b ? smooth(0.6, 1, b.wet) : 0;
      if (b && under > 0.9 && b.mode === 'ground' && f.time % 4.3 < f.dt) audio.play('bubbles', { pan: this.pan(b.x), gain: 0.6 });
      this.finale.hear(f, x); audio.ambience(this.finale.air(x, this.warmth(f), under)); return;
    }
    Object.assign(a, NO_AIR, air);
    a.wind = air.wind * (air.leaves || b && b.wind.fy + b.wind.fx !== 0 ? 1 : 0.7); a.sea = air.sea * (1 - 0.6 * smooth(8, 50, f.camX)); a.water = 0;
    if (this.water) { const { x0, x1 } = this.water; a.water = (air.water ?? 0) * (1 - 0.8 * smooth(2, 20, Math.max(x0 - x, x - x1))); }
    if (id === 'trunk') {
      a.wind += 0.2 * smooth(0, 18, -y);
      const o = this.page.obstacle.rect, near = 1 - smooth(3, 14, Math.abs(x - o.x1));
      if ((this.drip -= f.dt) < 0) { this.drip = 1.6 + 3.4 * Math.abs(Math.sin(f.time * 7.3)); if (near > 0) audio.play('resinDrop', { pan: this.pan(o.x1), gain: 0.5 * near }); }
    }
    if (lever) {
      const pan = this.pan(lever.pivot);
      audio.groan(t!.tilt, pan);
      if (t!.hooked && !this.hooked) { this.hooked = true; audio.play('hook', { pan: this.pan(lever.far) }); this.jolt = 0.12; }
    }
    if (sleeper) {
      const { nose } = sleeper, pan = this.pan(nose.x), off = Math.max(0, nose.x - x, x - sleeper.body.x1);
      a.breath = t!.awake >= 0 ? 0 : t!.breath * (1 - 0.85 * smooth(3, 24, off));
      // The snort draws its breath first: what blows one away comes 0.3 s after it begins.
      if (t!.awake >= 0 && this.awoke < 0) audio.play('eyelid', { pan });
      if (t!.awake >= 0.3 && this.awoke < 0.3) audio.play('snort', { pan });
      if (t!.awake >= 0.6 && this.awoke < 0.6) this.jolt = 0.15;
      if (t!.awake < 0 && this.awoke >= 0) audio.play('eyelid', { pan, gain: 0.6 });
      this.awoke = t!.awake;
    }
    if (t) this.hearNight(f, t, x);
    audio.ambience(a);
  }
  /** Stones of light that come and go, wings, somebody shy, a thread, a hand. */
  private hearNight(f: Frame, t: Things, x: number) {
    const { audio } = this.k, { page: { shades, swarm, moths, shy, web, chase, id }, was, air: a } = this, b = this.run?.body, near = (q: number, far: number) => 1 - smooth(2, far, Math.abs(q - x)), every = (s: number) => f.time % s < f.dt;
    shades?.forEach((s, i) => {
      const on = t.lit[i]! > 0.5;
      if (on !== was.lit[i]) { if (was.lit[i] !== undefined) audio.play(on ? 'stoneLit' : 'stoneGone', { at: i / (shades.length - 1), pan: this.pan(s.x0), gain: 0.25 + 0.75 * near(s.x0, 16) }); was.lit[i] = on; }
    });
    if (swarm) a.swarm = near(t.swarm.x, 16);
    if (moths) { a.moths = t.moths * near(t.mothX, 14); if (t.moths > 0.3 && every(1.5 - t.moths)) audio.play('mothBrush', { pan: this.pan(t.mothX), gain: t.moths }); }
    if (id === 'deep') {
      const under = b ? clamp(b.wet, 0, 1) : 0;
      a.under = under; a.deepwater = 0.7 * under; a.crickets = a.crickets! * (1 - under);
      if (b && under > 0.9 && every(4.3)) audio.play('bubbles', { pan: this.pan(b.x), gain: 0.6 });
    }
    if (shy) {
      // Where it turned last. When it only trembles it is quiet.
      const way = Math.sign(t.open - was.open), turned = way !== was.way && Math.abs(t.open - was.open) > 0.12;
      if (turned) { was.way = way; audio.play(way > 0 ? 'shyOpen' : 'shyClose', { pan: this.pan(shy.x), gain: (0.3 + 0.7 * near(shy.x, 16)) * (t.open < 0.5 && way > 0 ? 0.6 : 1) }); }
      if (turned || way === was.way) was.open = t.open;
    }
    if (web) {
      audio.thread(t.torn > 0 ? 0 : t.strain, this.pan(x));
      if (t.torn > 0 !== was.torn) { was.torn = t.torn > 0; audio.play(was.torn ? 'threadSnap' : 'threadMend', { pan: this.pan(t.tornAt) }); if (was.torn) this.jolt = 0.1; }
    }
    if (chase) {
      const far = this.hunted ? Math.max(0, x - t.handX) : 99, speed = clamp((t.handX - was.hand) / Math.max(f.dt, 1e-3) / 6, 0, 1);
      a.hush = t.content > 0 && this.hunted ? 1 : 0; a.rub = a.hush ? 0 : speed * (1 - smooth(4, 26, far)); a.crickets = this.hunted ? 0 : 0.2;
      // It gets hold anew every few squares, and the ground feels it.
      if (t.after > 0.3 && Math.floor(t.handX / GRIP) > Math.floor(was.hand / GRIP)) { const k = 1 - smooth(4, 24, far); audio.play('handSet', { pan: this.pan(t.handX), gain: 0.4 + 0.6 * k }); this.jolt = Math.max(this.jolt, 0.05 * k); }
      was.hand = t.handX;
    }
  }
  /** As it was when it was last heard. */
  private readonly was = { lit: [] as boolean[], open: 0, way: 0, torn: false, hand: 1e9 };
  private readonly air: Ambience = { wind: 0, sea: 0 };
  private get water() { for (const z of this.page.zones) if (z.kind === 'water') return z.rect; return null; }

  // ---- one picture ----

  private f: Frame = makeFrame();

  update(f: Frame, alpha: number) {
    this.f = f;
    const { sheet, wake, hero, run, world } = this, { audio } = this.k, dt = f.dt, id = this.page.id;
    sheet.update(dt);
    if (this.finale) this.direct(f, alpha);
    this.reveal(f, dt);
    this.veil = Math.max(smooth(0, 1, sheet.openness), this.veil - dt / VEIL_S);
    this.moveCamera(f, alpha);
    if (sheet.isOpen) { const r = this.sheetRect(f), w = screenToWorld(f, r.x + r.ppt * 8, r.y + r.ppt * 6); this.paperAt.x = w.x; this.paperAt.y = w.y; }
    f.grid = smooth(0, 1, this.veil); f.windX = 1;
    // Where there is a sky to reach, that gives the light: see World.
    if (!world.heavens) { const light = pageLight(this.page, run ? run.body.x : f.camX); f.lightX = light.x; f.lightY = light.y; f.lightColor = light.color; }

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
        this.recede(hero, this.depth);
      }
      const s = worldToScreen(f, b.x, b.y), css = f.ppt / f.dpr;
      this.spot.x = s.x; this.spot.y = s.y; this.spot.halfW = (hero.rig.bounds.w / 2) * css; this.spot.height = b.shape.height * css; this.spot.airborne = b.mode === 'air';
      this.depth = Math.max(0, damp(this.depth, 0, 6, dt) - 0.01 * dt);
      if (!wake && b.mode !== 'swim') for (let i = 0; i < a.stepCount; i++) audio.footstep(this.surface(b), (b.a.mass / Math.max(1, a.footCount)) * clamp(a.steps[i]!.strength, 0.3, 1.5), this.pan(b.x));
      const { web } = this.page;
      if (web && !wake && b.mode === 'ground' && b.x > web.x0 && b.x < web.x1) for (let i = 0; i < a.stepCount; i++) audio.play('pluck', { at: clamp((a.steps[i]!.x - web.x0) / (web.x1 - web.x0), 0, 1), pan: this.pan(b.x), gain: clamp(b.a.footPressure / web.holds, 0.2, 1) });
    }
    this.findCaller();
    for (let i = this.dwellers.length - 1; i >= 0; i--) {
      const d = this.dwellers[i]!;
      d.gone = clamp(d.gone + (d.leaving ? dt : -dt) / DISSOLVE_S, 0, 1);
      if (d.leaving && d.gone === 1) { d.who.dispose(); this.dwellers.splice(i, 1); continue; }
      d.depth = damp(d.depth, 1, 4, dt);
      const a = d.who.animator;
      // Whoever moves in or out seeps through the ground.
      a.dissolve = d.gone; a.sheet.x = d.body.x; a.sheet.y = d.body.y + 2;
      if (d === this.caller) this.ask(d, dt); else this.idle(d, f.time);
      a.update(dt, alpha);
      this.recede(d.who, d.depth);
    }

    world.gustClock = run ? run.body.clock : f.time;
    this.actors.length = 0;
    if (hero && run && wake) {
      // Off the paper it throws its shadow on the sand before it gets there, and stirs it up when it does.
      const st = hero.animator.stage, a = this.leaping;
      if (wake.closeSheet) { a.x = st.on ? st.x : run.body.x; a.y = st.on ? Math.min(st.y, run.body.y) : run.body.y; a.w = hero.rig.bounds.w; a.h = run.body.shape.height; this.actors.push(a); }
    } else if (hero && run && run.body.mode !== 'ink' && this.away < 0.5) this.actors.push(actor(hero, run.body));
    for (const d of this.dwellers) if (d.gone < 0.5) this.actors.push(actor(d.who, d.body, this.sizeOf(d.depth)));
    // The colour reaches the edge of the picture: the gulls there take off, and show the way.
    if (!this.startled && this.colour >= 0 && f.revealR > 16) { this.startled = true; const a = this.front; a.x = this.page.goal.x + 6; a.y = this.floor(a.x) - 9.5; this.actors.push(a); }
    this.shining.length = 0;
    if (run && hero && !(wake && !wake.closeSheet)) this.shining.push(run.body);
    for (const d of this.dwellers) if (!d.leaving) this.shining.push(d.body);
    if (this.finale) this.gather(run?.body ?? null);
    world.update(f, this.actors, this.shining);
    lightsOf(this.page, this.shining, this.lights);
    if (hero) { hero.view.lights = this.lights; if (this.finale) hero.view.dark = this.finale.night; }
    for (const d of this.dwellers) d.who.view.lights = this.lights;
    this.placeWisp(f);
    // On the open sheet the squares are what counts, so there the measure comes one step earlier.
    const hint = run?.hint ?? 'none';
    this.measure = damp(this.measure, !this.fits && (hint === 'measure' || hint === 'look' && sheet.isOpen && !this.shut) ? 1 : 0, 2.5, dt);
    if (world['scene'].wisp.leave && f.revealR >= 1e5) world.wispProgress = Math.min(1, world.wispProgress + (this.colour >= 0 && this.colour < WISP_WAIT ? 0 : dt / WISP_WALK));

    const quiet = sheet.isOpen && !(wake && wake.t > 2) ? 1 : 0;
    const speed = run && hero ? Math.abs(run.body.vx) / 6 : 0;
    this.pulse = damp(this.pulse, clamp(speed, 0, 1), 0.6, dt);
    audio.duck(quiet);
    audio.music({ place: id, pulse: 0.15 + 0.85 * this.pulse, melody: run ? 0.55 + 0.45 * this.pulse : 0.3, warmth: this.warmth(f), ...(this.hunted && run ? { drive: this.reach * this.page.things!.after, whole: this.whole && hero ? hero.rig.limbs.length / Math.max(1, this.whole.rig.limbs.length) : 1 } : {}), ...this.finale?.score });
    this.hear(f);
  }
  private warmth(f: Frame) { return f.revealR < 0 ? 0 : this.colour < 0 ? 1 : clamp(this.colour / 4, 0, 1); }

  /** The last page goes on by itself. */
  private direct(f: Frame, alpha: number) {
    const finale = this.finale!, { sheet } = this, now = finale.update(f, alpha, this.run?.body ?? null, !sheet.isOpen, this.finger !== null || this.keys.size > 0);
    if (now === 'unfold') this.openFace();
    if (finale.facing && !sheet.isOpen && this.sheetK === 0) finale.facing = this.shut = false;
    // From here on it is solved, whatever becomes of this visit.
    if (!this.o.restored && finale.act >= ACT.WAKE) { this.o.restored = true; this.run?.end(); }
    if (now === 'colour') { this.colour = this.steered = 0; this.k.audio.play('reveal'); }
  }
  /** Who of the crowd shines, and the three nearest, who stir what they walk through. */
  private gather(b: Body | null) {
    const { bodies } = this.finale!.crowd, near = [...bodies].filter((q) => b && Math.abs(q.x - b.x) < 16).sort((p, q) => Math.abs(p.x - b!.x) - Math.abs(q.x - b!.x)).slice(0, 3);
    for (const q of bodies) this.shining.push(q);
    for (const q of near) this.actors.push({ x: q.x, y: q.y, vx: q.vx, w: q.rig.bounds.w, h: q.shape.height });
  }

  private reveal(f: Frame, dt: number) {
    if (this.colour < 0) { f.revealR = this.o.restored && this.finale?.act !== ACT.WAKE ? 1e6 : -1; const { x, y } = this.page.giant?.face ?? this.page.goal; f.revealX = x; f.revealY = y; return; }
    this.colour += dt;
    const t = this.colour, r = 3 * t + 2.2 * t * t;
    f.revealR = r > (this.finale ? 125 : 90) ? 1e6 : r;
  }

  /** Between two walks it looks at what there is to see from home, and up at whoever comes by. */
  private idle(d: Dweller, time: number) {
    const a = d.who.animator, b = this.wake ? null : this.run?.body, { sees } = d.haunt;
    if (b && Math.abs(b.x - d.body.x) < 9) a.lookAt(b.x, b.y - b.shape.height);
    else if ((time + d.haunt.x) % 11 < 6) a.lookAt(sees.x, sees.y);
    else a.lookAway();
  }
  /** Alone one is too light here, or too dark, and nobody has ever led more than one: whoever stands nearest makes itself known. */
  private findCaller() {
    const { run, page: { lever, shy, things } } = this, stuck = (lever || shy) && run && !Stage.known && !things!.hooked && !this.o.restored && !this.sheet.isOpen && (this.sore > 0 || run.hint !== 'none' || this.held > 2.5);
    this.caller = null;
    if (stuck) for (const d of this.dwellers) if (!d.leaving && d.gone === 0 && (!this.caller || Math.abs(d.body.x - run.body.x) < Math.abs(this.caller.body.x - run.body.x))) this.caller = d;
    if (!this.caller) this.call = 0;
  }
  private caller: Dweller | null = null; private hop = false;
  /** It looks at the one who is led, at the trunk or whoever is in the way, hops twice on the spot, and looks at you. */
  private ask({ who, body }: Dweller, dt: number) {
    const a = who.animator, b = this.run!.body, { lever: l, shy } = this.page, was = this.call % 6, x = l ? (l.near + l.pivot) / 2 : shy!.x, u = (this.call += dt) % 6, at = (t: number) => was < t && u >= t;
    if (u < 1.6) { a.lookAt(b.x, b.y - b.shape.height); if (Math.abs(b.x - body.x) > 1) body.facing = b.x > body.x ? 1 : -1; }
    else if (u < 3.2) { a.lookAt(x, shy ? shy.y : this.floor(x)); body.facing = x > body.x ? 1 : -1; }
    else a.lookAway();
    this.hop ||= at(3.2) || at(3.85);
    if (at(3.3) && this.call % 18 < 6) this.k.audio.speak(who.voice, 'curious', this.pan(body.x));
    if (at(4.3)) a.mind.lookAtYou(1.7);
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

  /** Sailed over the well while it is still dry: the way on is back. */
  private past(b: Body) { return !this.o.restored && b.x > this.page.goal.x + 3; }
  /** Low enough for the way under the rock: then it is not its height that stops it. */
  private get fits() { const { shy, obstacle: { measure } } = this.page; return shy !== undefined && (!this.run || this.run.body.shape.height < measure!.terns); }
  /** What stops it, and where it would have to be done differently: the end of the trunk to press, the eye that must stay shut, the lamp they all come to, the worms that went on without it, the feet on the thread. */
  private get trouble() {
    const { lever, sleeper, shy, moths, web, things, obstacle: { rect: o } } = this.page, b = this.run!.body;
    if (moths) return b.a.lightRadius > moths.over ? lampOf(b, this.own) : things!.swarm;
    if (web) return { x: b.x + b.facing, y: b.y };
    return shy ? shy : lever ? { x: lever.near + 1, y: this.floor(lever.near + 1) } : sleeper ? { x: sleeper.nose.x + 6, y: sleeper.nose.y - 1.2 } : { x: (o.x0 + o.x1) / 2, y: (o.y0 + o.y1) / 2 };
  }
  private readonly own: Light = { x: 0, y: 0, r: 0 };

  /** It looks at your finger, at what is in the way when you are stuck, and otherwise wherever it likes. */
  private gaze(f: Frame, a: Being['animator'], b: Body) {
    const t = this.colour, { goal, exitX } = this.page, to = this.finale?.sees(b);
    if (to) { a.lookAt(to.x, to.y); return; }
    // It follows the colour out, and then looks where the page goes on.
    if (t > 1 && t < 3.4) a.lookAt(f.revealX + 0.8 * f.revealR, f.revealY - 3 - 0.5 * f.revealR);
    else if (t >= 3.4 && t < 8 && b.vx === 0) a.lookAt(Math.max(exitX, b.x + 9), b.y - 2);
    else if (this.past(b) && !this.sheet.isOpen) a.lookAt(goal.x, goal.y);
    else if (this.hunted && this.reach > 0.35 && !this.sheet.isOpen && b.clock % 2.6 < 0.9) { const { handX, handY } = this.page.things!; a.lookAt(handX, handY - 2); }
    else if (this.finger) { const w = screenToWorld(f, this.finger.x, this.finger.y); a.lookAt(w.x, w.y); }
    else if (this.sheet.isOpen) a.lookAt(this.paperAt.x, this.paperAt.y);
    else if ((this.sore > 0 || this.run!.hint !== 'none') && b.vx === 0) { const { x, y } = this.trouble; a.lookAt(x, y); }
    else if (this.alone > BORED_S && !this.o.restored && this.alone % 6 < 2.2) a.lookAt(b.x + 14, b.y - 2);
    else a.lookAway();
  }

  // ---- camera ----

  private sheetPpt(f: Frame) { const w = f.resX / f.dpr, h = f.resY / f.dpr; if (this.finale?.facing) return Math.min((w - 2 * SIDE) / 16, (h - TOP - FOOT) / 12); return Math.min(w / SHEET_VIEW, (h - TOP - FOOT) / 12); }
  private sheetRect(f: Frame) { const ppt = this.sheetPpt(f), h = f.resY / f.dpr, side = 12 * ppt < LOW ? SIDE_LOW : SIDE; return { x: this.finale?.facing ? Math.max(side, (f.resX / f.dpr - 16 * ppt) / 2) : side, y: Math.max(TOP, (h - 12 * ppt) / 2 - 18), ppt }; }
  resized(f: Frame) { if (this.sheet.isOpen) this.sheet.place(this.sheetRect(f)); this.cam.cut = true; }

  /** What must be seen beside the sheet: the thing to measure, or else the ground where the creature lands. */
  private focusOnObstacle() {
    const { page, run } = this, { measure, rect } = page.obstacle, i = run ? run.landing : landingBefore(page.checkpoints, rect.x0), land = page.checkpoints[i]!;
    if (this.hunted && run) { this.chased = true; return; }
    this.chased = false;
    if (this.finale && run) { const { x } = run.body; this.focus.x = x + 2.5; this.focus.y = this.floor(x) - 4.2; return; }
    const past = this.o.restored || land.x > rect.x1, thing = page.lever ? page.lever.near + 2 : page.sleeper ? page.sleeper.nose.x + 1 : page.shades ? page.shades[0]!.x1 : page.web ? page.web.x0 + 2 : null;
    this.focus.x = past ? land.x + 2.5 : thing ?? (!measure ? land.x + 2.5 : page.shy ? (this.fits ? page.shy.x - 1.5 : measure.x0 - 2.5) : this.water ? measure.x0 + 4 : (measure.x0 + measure.x1) / 2);
    // High up it shows all of the height, over water the bottom too.
    this.focus.y = page.shy && !past ? (this.water!.y0 + page.shy.rect.y1) / 2 : past || !measure ? this.floor(past || page.shades || page.web ? land.x : thing ?? land.x) - (page.shades || page.web ? 2.6 : 4.2) : this.water ? this.water.y0 - 2.6 : Math.min(-4.2, (rect.y0 + rect.y1) / 2);
  }

  /** The sheet lies over the chase: beside it is whoever runs, and what comes. */
  private chased = false;
  /** 0..1: how near the finger tips are. */
  private get reach() { const b = this.run?.body, t = this.page.things!; return b && this.page.chase ? 1 - smooth(1, 12, b.x - b.shape.tailX - t.handX) : 0; }

  /** 0..1: how far the picture has opened for the colour. */
  private get vista() { const t = this.colour; return t < 0 ? 0 : smooth(0, VISTA.out, t) * (1 - smooth(VISTA.hold, VISTA.back, t)) * (1 - this.steered); }

  private moveCamera(f: Frame, alpha: number) {
    const { cam, run, wake, sheet } = this, dt = f.dt, w = f.resX / f.dpr, tallness = f.resY / f.resX;
    const b = run?.body, x = b ? lerp(b.px, b.x, alpha) : this.page.spawn.x, y = b ? lerp(b.py, b.y, alpha) : this.page.spawn.y;
    const speed = b ? Math.abs(b.vx) : 0, tall = b ? b.shape.height : 0, long = b ? b.rig.bounds.w : 6, size = Math.max(long, tall), half = cam.view / 2;
    const shot = shotAt(STAGING[this.page.id].shots, x, this.shot), vista = this.vista;
    // Closer to a tiny one, further from a giant.
    const near = shot.view * (0.84 + 0.16 * smooth(1.5, 4.5, size)) * (1 + 0.09 * smooth(4, 9, speed)) * (1 + 0.12 * smooth(9, 12, tall));
    const view = Math.min(WIDEST, lerp(Math.max(near, 1.9 * long), VISTA.view, vista)), { vista: whole } = STAGING[this.page.id], foot = lerp(shot.foot, whole?.foot ?? VISTA.foot, vista);
    // It stands to one side of the picture and looks into the rest; that only changes when it really walks the other way.
    const ahead = shot.ahead * (this.hunted ? 1 : this.colour >= 0 && this.colour < VISTA.back ? 1 : b && !this.past(b) ? b.facing : b ? -1 : 1);
    if (cam.cut) { cam.lead = ahead; cam.view = view; cam.foot = foot; }
    else if (speed > 0.6 || this.colour >= 0) cam.lead = damp(cam.lead, ahead, 1.3, dt);
    // Whoever has just woken something looks it in the eye. In the wide picture whoever did it is always whole.
    const { sleeper, things } = this.page, eye = sleeper && things!.awake >= 0 && things!.awake < 1.1 ? sleeper.nose.x + 8 : lerp(x + cam.lead, whole ? Math.max(whole.x, x + long / 2 + 2 - half) : x + cam.lead, vista);
    const tx = clamp(eye, half - 6, this.page.width + 5 - half);
    const ground = this.floor(x), lift = (0.5 - cam.foot) * cam.view * tallness;
    // Over a hole or in the air it keeps the last ground in view instead of diving after the feet.
    let feet = b && b.mode === 'air' && ground < VOID ? lerp(y, ground, 0.35) : Math.min(y, ground >= VOID ? y : ground + 1);
    // In water it stays by the surface: that is how far down one is, and how far it is to the other side. Where the way is along the bottom it goes down with it.
    if (this.water) feet = lerp(feet, lerp(this.water.y0, feet, this.page.shy ? 0.9 : 0.25), smooth(0, 3, Math.min(x - this.water.x0, this.water.x1 - x)));
    const aim = this.aim; aim.x = tx; aim.y = feet - lift; aim.view = view;
    const quick = this.finale?.frame(aim, b ?? null, tallness, cam.cut, dt) ?? 0;
    if (cam.cut) { cam.x = aim.x; cam.y = aim.y; cam.view = aim.view; cam.cut = false; }
    cam.x = damp(cam.x, aim.x, quick || 2.6, dt); cam.y = damp(cam.y, aim.y, quick || (b?.mode === 'air' ? 1.8 : 2.8), dt); cam.view = damp(cam.view, aim.view, quick || 1.2, dt); cam.foot = damp(cam.foot, foot, 1.2, dt);

    if (wake) this.sheetK = Math.min(this.sheetK, 1 - wake.camera);
    else if (this.finale?.facing) this.sheetK = clamp(this.sheetK + (this.shut ? -dt / 0.9 : sheet.isOpen || this.finale.near ? dt / 0.9 : -dt / 1.8), 0, 1);
    else this.sheetK = clamp(this.sheetK + (sheet.isOpen && !this.shut ? dt : -dt) / 0.55, 0, 1);
    // Where there is far from what one looked at while drawing to where it lands, the picture is there before it is.
    if (wake && b && (this.page.shy || this.page.chase)) { if (wake.t > 0.35) { this.focus.x = damp(this.focus.x, b.x + 2.5, 5, dt); this.focus.y = damp(this.focus.y, this.floor(b.x) - 4.2, 5, dt); } }
    else if (this.chased && b) { this.focus.x = Math.min(b.x - 0.5, Math.max(b.x - 10, this.page.things!.handX - 1.5)); this.focus.y = damp(this.focus.y || ground, Math.min(y, this.floor(x)) - 5, 4, dt); }
    const k = easeInOut(this.sheetK), sp = this.sheetPpt(f), { jolt } = this;
    this.jolt = damp(jolt, 0, 9, dt);
    if (this.finale?.facing) {
      // One square of the sheet over its face is so many of the world's, and both lie in the same place.
      const s = this.finale.sheet, r = this.sheetRect(f), near = sp / s.scale;
      f.ppt = (w / cam.view) * (near * cam.view / w) ** k * f.dpr;
      // Straight towards it: what one goes to must not swing out of the picture on the way.
      const u = near === w / cam.view ? k : (f.dpr / f.ppt - cam.view / w) / (1 / near - cam.view / w);
      f.camX = lerp(cam.x, s.x + (w / 2 - r.x) / near, u); f.camY = lerp(cam.y, s.y + (f.resY / f.dpr / 2 - r.y) / near, u);
      return;
    }
    const ppt = lerp(w / cam.view, sp, k);
    // The middle of what is left of the screen to the right of the sheet.
    const right = this.sheetRect(f).x + 16 * sp + 46, sx = this.focus.x - ((right + w) / 2 - w / 2) / sp;
    f.ppt = ppt * f.dpr;
    f.camX = lerp(cam.x, sx, k); f.camY = lerp(cam.y, this.focus.y, k) + (f.reducedMotion ? 0 : this.jolt * Math.sin(f.time * 70));
  }
  private readonly aim = { x: 0, y: 0, view: 0 };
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
    for (const d of this.dwellers) if (d.gone < 1 && d.depth >= this.depth) d.who.view.draw(this.behind(sf, d), d.who.animator);
    this.finale?.drawBack(sf);
    if (wake && hero && !this.warmed) this.warm(hero);
    if (hero && run) { if (!wake) { if (this.away < 1) hero.view.draw(this.depth > 0 ? this.behind(sf, { body: run.body, depth: this.depth }) : sf, hero.animator); } else if (wake.layer === 'world') wake.draw(sf); }
    // Just left: for a moment still nearer than the one who comes forward.
    for (const d of this.dwellers) if (d.gone < 1 && d.depth < this.depth) d.who.view.draw(this.behind(sf, d), d.who.animator);
    this.finale?.drawFront(sf);
    world.drawFront(sf);
    if (this.page.obstacle.measure) world.drawMeasure(sf, this.page.obstacle.measure, this.measure);
    scene.resolve();
  }
  /** After its update(): that is where the ink is whole again. */
  private recede({ view, animator: a }: Being, depth: number) {
    if (!this.flock) return;
    view.volume = lerp(1, BEHIND.volume, depth); view.shadow = lerp(1, BEHIND.shadow, depth);
    if (a.ink === 1 && a.bare === 0) a.ink = lerp(1, BEHIND.ink, depth);
  }
  /** The same frame, for somebody a step further in: shrunk towards the feet. */
  private behind(f: Frame, { body: b, depth }: { body: Body; depth: number }): Frame {
    const k = this.sizeOf(depth), d = Object.assign(this.df, f);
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
  /** Nobody steps the page now: a breath must not hang in the air. */
  hush() { if (this.finale) { this.finale.hush(); return; } Object.assign(this.air, { breath: 0, rub: 0, hush: 0 }); this.k.audio.ambience(this.air); if (this.page.web) this.k.audio.thread(0); }
  /** Give the big textures back while something else covers the page. The next draw() makes them again. */
  rest() { this.hush(); this.scene?.dispose(); this.scene = null; }

  /** Give the hero away so that it can walk onto the next page. */
  release(): Being | null { this.forget(); const h = this.whole ?? this.hero; if (this.whole) this.hero?.dispose(); this.whole = null; if (h) { h.animator.dissolve = 0; h.view.dark = null; } this.hero = null; this.run = null; return h; }
  dispose() {
    clearTimeout(this.rigTimer); this.dead = true;
    for (const d of this.dwellers) d.who.dispose();
    this.forget(); this.whole?.dispose(); this.hero?.dispose(); this.finale?.dispose(); this.world.dispose(); this.scene?.dispose();
  }
}

const STILL: SimInput = { move: 0, jump: false, hold: false }, HOMEWARD: SimInput = { ...STILL }, HOP: SimInput = { ...STILL, jump: true };
const actor = (w: Being, b: Body, k = 1): Actor => ({ x: b.x, y: b.y, vx: b.vx, w: k * w.rig.bounds.w, h: k * b.shape.height });
const sameStrokes = (a: readonly Stroke[], b: readonly Stroke[]) => a.length === b.length && a.every((s, i) => s === b[i]);
/** What is left of somebody: another body, the same character and the same voice. */
function remains({ gl, ink }: Kit, of: Being, drawing: Drawing, rig: Rig): Being {
  const abilities = deriveAbilities(rig, drawing);
  return { ...createCreature(gl, ink, { makeVoice: () => of.voice }, drawing, rig, abilities, of.animator.p, { ppt: LIVING_PPT }), drawing, rig, abilities };
}
