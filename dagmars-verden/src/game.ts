// The whole book: table, pages, field book, and the paper that turns between them.
import type { AudioApi } from './audio/api';
import { createAudio } from './audio/engine';
import { FieldBook } from './book/fieldbook';
import { PageTurn, TURN_S } from './book/pageturn';
import { BookScene } from './book/scene';
import { Typesetter } from './book/text';
import { raise, type Being, type Kit } from './cast';
import { makeFrame, type Frame } from './core/frame';
import { createGL, Target, type GL } from './core/gl';
import { startLoop } from './core/loop';
import { attachPointers, type Ptr } from './core/pointer';
import { Governor } from './core/quality';
import { save } from './core/save';
import { viewSize } from './core/screen';
import type { Book, Drawing, InkId, PageId, PigmentId, Settings, Stroke } from './core/types';
import { warmCreatures } from './creature';
import { deriveAbilities } from './creature/abilities';
import { adopt, beside, company, doorstep, hasGrown, lines, mend, newBook, solve, usable, type Draft, type Place, type Read } from './flow';
import { InkRenderer } from './ink/renderer';
import { Sheet } from './ink/sheet';
import { rigAsync } from './rig/client';
import { ACT } from './sim/page';
import { LIVING_PPT, Stage } from './stage';
import { Props } from './ui/props';
import { Post, prepareWorld, warmWorld } from './world';
import type { Weather } from './world/weather';

type Hand = Pick<BookScene, 'down' | 'move' | 'up'>;
/** Before the first sheet unfolds by itself: long enough to see the beach. If it was put away undrawn, it comes back after a while. */
const FIRST_LOOK = 1.6, LOOK_AGAIN = 6;
/** Viskeren has a face, and nobody has seen all of it wake: the book has not ended yet. */
const unseen = (b: Book): boolean => b.face !== undefined && !b.ended;

export class Game {
  readonly gl: GL; readonly f: Frame = makeFrame(); readonly audio: AudioApi;
  scene: BookScene; stage: Stage | null = null; sheet: Sheet; field: FieldBook;
  mode: 'table' | 'page' | 'turn' | 'field' = 'table';
  book: Book | null = null;
  private kit: Kit; private ink: InkRenderer; private post: Post; private turner: PageTurn; private props: Props;
  private books: Book[] = []; private drawings: Drawing[] = []; private place: Place = { page: 'shore', hero: null };
  private settings: Settings = { volume: 0.9, music: 0.8, reducedMotion: false }; private wokenBefore = false;
  private turn = { t: 0, from: null as Target | null, to: null as Target | null, back: false, done: () => {} };
  /** The page being built. Whoever holds an old ticket when it is finished throws its work away. */
  private preparing: Promise<void> | null = null; private ticket = 0; private loading = false;
  private look = 0; private drawnOn = new Set<PageId>(); private read: Read = {}; private shown: (InkId | PigmentId)[] = []; private shot: Target | null = null;
  /** A face nobody has woken yet, and the sky over the free page. */
  private sketch: Stroke[] = []; private sky: Weather | undefined;
  /** Books that ended where there is now more to see. */
  private grown = new Set<string>();
  /** Every finger on the glass belongs to whoever it came down on, until it is lifted. */
  private fingers = new Map<number, { hand: Hand; at: Ptr }>();
  readonly governor = new Governor(() => { this.f.quality = this.governor.quality; });

  /** Does the book lie closed on the table, with nobody writing on it? */
  onTable: (on: boolean) => void = () => {};

  constructor(private canvas: HTMLCanvasElement) {
    const gl = (this.gl = createGL(canvas));
    this.audio = createAudio();
    this.ink = new InkRenderer(gl);
    const type = new Typesetter(gl, this.ink.grain);
    this.kit = { gl, ink: this.ink, audio: this.audio };
    this.sheet = new Sheet(gl, this.ink, this.audio);
    this.scene = new BookScene(gl, this.ink, type, this.audio);
    this.field = new FieldBook(gl, this.ink, type, this.audio);
    this.turner = new PageTurn(gl, this.ink.grain);
    this.post = new Post(gl);
    this.props = new Props(gl);
    this.resize();
  }

  async start() {
    void save.persist();
    const [, books, settings, last, woken] = await Promise.all([
      this.scene.ready(), save.books(), save.settings(), save.get<string>('last'), save.get<boolean>('woken'),
    ]);
    this.shelve(books); this.wokenBefore = woken ?? false;
    this.apply(settings);
    const { scene } = this;
    scene.onNamed = (name, strokes) => this.addBook(name, strokes);
    scene.onOpen = (b) => { void this.enter(b); };
    scene.onOpened = () => this.opened();
    scene.onClosed = () => this.forgetShot();
    scene.onSettings = (s) => { this.apply(s); void save.putSettings(s); };
    scene.onImported = (b) => { void this.addImported(b); };
    scene.show(this.books, settings, last);
    void rigAsync({ id: 'warm', bookId: '', createdAt: '', pageId: 'shore', strokes: [], version: 1 });
    warmCreatures(this.gl); warmWorld(this.gl);
    if (!this.books.length) void prepareWorld('shore');
    this.props.update(0.01, this.f);
    this.sheet.warm(['ink'], [], this.f.dpr);
    const now = this.books.find((b) => b.id === last) ?? this.books.at(-1);
    if (now) this.expect(now);
    this.listen();
    startLoop(() => this.step(), (alpha, dt) => this.frame(alpha, dt));
    // After a lost graphics context the page is loaded again: go straight back to where the player was.
    const resume = sessionStorage.getItem('resume');
    sessionStorage.removeItem('resume');
    if (now && resume === now.id) scene.open();
  }

  private apply(s: Settings) { this.settings = s; this.f.reducedMotion = s.reducedMotion; this.audio.setVolume(s.volume, s.music); }

  private listen() {
    attachPointers(this.canvas, {
      down: (p) => { this.audio.unlock(); this.down(p); },
      move: (p, samples) => { const f = this.fingers.get(p.id); if (f) { f.at = p; f.hand.move(p, samples); } },
      up: (p, cancelled) => { const f = this.fingers.get(p.id); this.fingers.delete(p.id); f?.hand.up(p, cancelled); },
    });
    window.addEventListener('keydown', (e: KeyboardEvent) => { if (this.mode === 'page' && !this.portrait && !e.repeat) this.stage?.key(e.code, true); });
    window.addEventListener('keyup', (e: KeyboardEvent) => this.stage?.key(e.code, false));
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('blur', () => this.stage?.letGo());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.audio.suspend(); else this.audio.resume(); });
  }
  private get portrait() { return this.f.resY > this.f.resX; }
  private down(p: Ptr) {
    if (this.portrait) return;
    const { mode, stage } = this;
    if (mode === 'page' && this.idle) {
      const hit = this.props.hit(p.x, p.y, this.f);
      if (hit) this.props.press(hit);
      if (hit === 'pencil') { stage!.openSheet(); return; }
      if (hit === 'ribbon') { this.closeBook(); return; }
    }
    const hand = mode === 'table' ? this.scene : mode === 'field' ? this.field : mode === 'page' ? stage : null;
    if (!hand) return;
    this.fingers.set(p.id, { hand, at: p });
    hand.down(p);
  }
  /** Nobody is touching the glass any more, whatever the browser forgot to say. */
  private letGo() {
    for (const { hand, at } of this.fingers.values()) hand.up(at, true);
    this.fingers.clear();
    this.stage?.letGo();
  }
  private get idle() { return this.mode === 'page' && this.stage !== null && !this.sheet.isOpen && !this.stage.awake; }

  private resize() {
    const { canvas, f } = this, v = viewSize(), { dpr } = v, w = Math.round(v.w * dpr), h = Math.round(v.h * dpr);
    if (canvas.width === w && canvas.height === h && f.resX === w) return;
    canvas.width = w; canvas.height = h;
    f.resX = w; f.resY = h; f.dpr = dpr;
    this.letGo();
    if (!this.portrait) this.stage?.resized(f);
  }

  // ---- books ----

  private addBook(name: string, cover: Stroke[]): Book {
    const b = newBook(crypto.randomUUID(), name, cover, new Date().toISOString());
    this.books.push(b);
    void save.putBook(b);
    return b;
  }
  private async addImported(b: Book) {
    this.drop(); this.book = null;
    this.shelve(await save.books());
    this.scene.show(this.books, this.settings, b.id);
    const mine = this.books.find((o) => o.id === b.id);
    if (mine) this.expect(mine);
  }
  private shelve(all: Book[]) { for (const b of all) if (hasGrown(b)) this.grown.add(b.id); this.books = all.map(mend); }
  private keep() { if (this.book) void save.putBook(this.book); }
  private state(id: PageId) { return this.book!.pages.find((p) => p.pageId === id)!; }

  /** Forget the page that lies open, and the one that is on its way. */
  private drop(): number { this.stage?.dispose(); this.stage = null; this.loading = false; return ++this.ticket; }

  /** Build the page a book will open on while it still lies closed. */
  private expect(b: Book) { if (this.book?.id !== b.id || !(this.stage || this.loading)) this.preparing = this.load(b); }
  private async load(b: Book) {
    const mine = this.drop();
    this.book = b; this.loading = true;
    const [drawings, place, read, shown, sketch, sky] = await Promise.all([save.drawings(b.id), save.get<Place>(`place:${b.id}`), save.get<Read>(`read:${b.id}`), save.get<(InkId | PigmentId)[]>(`shown:${b.id}`), save.get<Stroke[]>(`face:${b.id}`), save.get<Weather>(`sky:${b.id}`)]);
    if (mine !== this.ticket) return;
    this.drawings = usable(drawings); this.read = read ?? {}; this.shown = shown ?? []; this.drawnOn.clear();
    this.sketch = lines(sketch); this.sky = sky;
    this.place = place ?? { page: 'shore', hero: null };
    // A finished book from a file opens where everybody lives.
    const more = this.grown.has(b.id), page = unseen(b) ? 'white' : more ? doorstep(b) : (b.pages.find((p) => p.pageId === place?.page) ?? b.pages.find((p) => !p.restored) ?? b.pages.at(-1)!).pageId;
    const hero = this.drawings.find((d) => d.id === place?.hero) ?? this.drawings.at(-1), who = hero ? await raise(this.kit, hero, LIVING_PPT) : null;
    if (mine !== this.ticket) { who?.dispose(); return; }
    await this.buildStage(page, who, more ? 1 : -1, mine);
    // It stands at the edge where the new pages begin, and turns towards them.
    const there = (this.stage as Stage | null)?.run;
    if (more && there) there.body.facing = 1;
  }
  private async enter(b: Book) {
    this.scene.image = null;
    this.expect(b);
    await this.preparing;
    if (this.stage && this.book === b && this.scene.mode !== 'open') {
      // The room and the page are never both held at full size: together they are the most the game ever asks for.
      this.scene.rest();
      this.scene.image = this.photograph().tex;
      this.stage.rest();
    }
    void save.set('last', b.id);
  }
  /** The camera has gone all the way down into the page. */
  private opened() {
    const go = () => { this.mode = 'page'; this.look = 0; this.scene.rest(); this.forgetShot(); };
    if (this.stage) go(); else void this.preparing?.then(go);
  }
  private closeBook() {
    if (!this.stage) return;
    const { scene } = this, b = this.book!, ends = unseen(b);
    if (ends) { b.ended = new Date().toISOString(); this.keep(); }
    scene.show(this.books, this.settings, b.id);
    const { tex } = this.photograph();
    // The first time after the last page it turns over, and everybody is on its back.
    if (ends) scene.ending(tex, this.drawings); else scene.close(tex);
    this.stage.rest();
    this.audio.ambience({ wind: 0, sea: 0 }); this.audio.duck(0);
    this.letGo();
    this.mode = 'table';
    // Out of the hand's reach: the next time everybody is whole, and at the last safe place.
    if (this.stage.hunted) this.preparing = this.load(this.book!);
  }

  // ---- pages ----

  private async buildStage(id: PageId, hero: Being | null, from: -1 | 1, mine = ++this.ticket) {
    const b = this.book!, st = this.state(id), before = id !== 'white' ? undefined : unseen(b) ? ACT.WAKE : !b.face && this.sketch.length && hero ? ACT.FACE : undefined;
    this.loading = true;
    const was = this.place.page === id ? this.place : null, up = was?.hooked;
    const [draft, others] = await Promise.all([
      save.get<Draft>(`draft:${b.id}`),
      Promise.all((id === 'white' ? [] : company(this.drawings, id, hero?.drawing.id, this.place)).map((d) => raise(this.kit, d, LIVING_PPT))),
      prepareWorld(id),
    ]);
    // The leaf after this one is cut while this one is played.
    const next = this.next(id, 1);
    if (next) void prepareWorld(next);
    if (mine !== this.ticket) { hero?.dispose(); for (const o of others) o.dispose(); return; }
    this.loading = false;
    const saved = draft?.page === id ? draft : null, kept = lines(saved?.strokes);
    this.stage = new Stage(this.kit, this.post, this.sheet, id, {
      drawn: (d) => this.drawn(d),
      draft: (strokes, others) => { void save.set(`draft:${b.id}`, strokes.length || Object.keys(others).length ? ({ page: id, strokes, others } satisfies Draft) : undefined); },
      solved: (p, tag) => { solve(b, p, tag); this.keep(); },
      here: (hero, others) => { this.keepPlace({ hero, others }); },
      reached: (at, hooked) => { this.keepPlace({ at, hooked }); },
      attempts: (p, n) => { this.state(p).attempts = n; this.keep(); },
      left: (side) => this.leave(side),
      unlocked: () => this.unlocked(b),
      sketched: (s) => { this.sketch = s ?? []; void save.set(`face:${b.id}`, s); },
      faced: (s) => { b.face = s; this.keep(); },
      over: () => { if (this.mode === 'page') this.closeBook(); },
      weather: (w) => { this.sky = w; void save.set(`sky:${b.id}`, w); },
    }, {
      restored: st.restored && !before, attempts: st.attempts, hero, from, at: was?.at, hooked: up !== undefined || st.found.some((t) => t === 'heavy' || t === 'together'), strong: up !== undefined && up === hero?.drawing.id, dwellers: others, bookId: b.id, reducedMotion: this.f.reducedMotion, firstWake: !this.wokenBefore,
      draft: kept.length ? adopt(kept, hero?.drawing.strokes ?? []) : null,
      drafts: Object.fromEntries((id === 'white' ? this.drawings : others.map((o) => o.drawing)).flatMap((d) => { const s = lines(saved?.others?.[d.id]); return s.length ? [[d.id, adopt(s, d.strokes)]] : []; })),
      finale: { everybody: this.drawings.filter((d) => d.id !== hero?.drawing.id), face: b.face ?? null, sketch: this.sketch.length ? this.sketch : null, weather: this.sky, before },
    });
    this.place = { ...was, page: id, hero: hero?.drawing.id ?? null, others: was?.others ?? [] };
    this.keepPlace({});
    this.sheet.warm(b.inks, b.pigments, this.f.dpr);
    // One tick and one update, so that everybody stands where they should in the first picture.
    this.stage.step(); this.f.dt = 1 / 60; this.stage.update(this.f, 1);
  }

  private drawn(d: Drawing) {
    const i = this.drawings.findIndex((o) => o.id === d.id);
    if (i < 0) this.drawings.push(d); else this.drawings[i] = d;
    this.place.hero = d.id; this.wokenBefore = true;
    void save.putDrawing(d); void save.set(`place:${d.bookId}`, { ...this.place }); void save.set(`draft:${d.bookId}`, undefined); void save.set('woken', true);
    this.drawnOn.add(d.pageId);
  }

  private keepPlace(p: Partial<Place>) { Object.assign(this.place, p); void save.set(`place:${this.book!.id}`, { ...this.place }); }

  /** The tools of this book, and which of them the sheet has not shown before. */
  private unlocked(b: Book) {
    const all = [...b.inks, ...b.pigments], fresh = all.filter((t) => t !== 'ink' && !this.shown.includes(t));
    if (fresh.length) { this.shown = all; void save.set(`shown:${b.id}`, all); }
    return { inks: b.inks, pigments: b.pigments, fresh };
  }

  /** The page on that side. Once Viskeren has its face the book is a ring. */
  private next(id: PageId, side: -1 | 1) { return beside(id, side, this.state('white').restored); }
  /** Off the edge of the page; false when there is nothing on that side. Forwards the field book lies in between when it has something new to say. */
  private leave(side: -1 | 1): boolean {
    if (this.mode !== 'page') return false;
    const id = this.stage!.page.id, next = this.next(id, side);
    if (!next) return false;
    // Whoever leaves before the book has ended sees that first.
    if (this.book!.face && !this.book!.ended) { this.closeBook(); return false; }
    if (side > 0 && this.grown.delete(this.book!.id)) this.keep();
    this.letGo();
    const from = this.photograph(true), found = this.state(id).found.length;
    this.mode = 'turn'; this.turn.from = from; this.turn.to = null;
    this.stage!.rest();
    if (side > 0 && (this.drawnOn.has(id) || found > (this.read[id] ?? 0))) void this.toField(id, next, from);
    else void this.goTo(next, side < 0 ? 1 : -1, from);
    return true;
  }
  private async toField(id: PageId, next: PageId, from: Target) {
    const creatures = await Promise.all(this.drawings.slice(-12).map(async (d) => { const { rig } = await rigAsync(d); return { drawing: d, rig, abilities: deriveAbilities(rig, d) }; }));
    this.field.open({ page: id, found: this.state(id).found, creatures, face: this.book!.face, restored: true, fresh: !this.read[id], before: Math.max(0, this.drawings.length - 12) });
    const to = new Target(this.gl, this.f.resX, this.f.resY);
    this.field.draw(this.f, to);
    this.field.onClose = () => { this.fromField(id, next); };
    this.startTurn(from, to, false, () => { this.mode = 'field'; });
  }

  private fromField(id: PageId, next: PageId) {
    if (this.mode !== 'field') return;
    this.letGo();
    this.drawnOn.delete(id); this.read[id] = this.state(id).found.length;
    void save.set(`read:${this.book!.id}`, { ...this.read });
    const from = new Target(this.gl, this.f.resX, this.f.resY);
    this.field.draw(this.f, from); this.field.close();
    this.mode = 'turn'; this.turn.from = from; this.turn.to = null;
    void this.goTo(next, -1, from);
  }

  private async goTo(id: PageId, from: -1 | 1, picture: Target) {
    const hero = this.stage!.release();
    this.drop();
    await this.buildStage(id, hero, from);
    this.startTurn(picture, this.photograph(true), from > 0, () => { this.mode = 'page'; this.look = 0; });
  }
  private startTurn(from: Target, to: Target, back: boolean, done: () => void) {
    Object.assign(this.turn, { t: 0, from, to, back, done });
    this.audio.play('pageTurn');
  }

  /** The picture on the open pages is only needed while the book opens or closes. */
  private forgetShot() { this.scene.image = null; this.shot?.dispose(); this.shot = null; }

  /** The page as it looks right now, without the things lying on it. own: the caller disposes of it. */
  private photograph(own = false): Target {
    const { f, gl } = this;
    let t = own ? null : this.shot;
    if (!t || t.w !== f.resX || t.h !== f.resY) { if (!own) this.shot?.dispose(); t = new Target(gl, f.resX, f.resY, { mips: true }); if (!own) this.shot = t; }
    this.stage!.draw(f, t);
    t.tex.genMips();
    return t;
  }

  // ---- time ----

  private step() { if (!this.portrait && this.mode === 'page') this.stage?.step(); }

  /** Milliseconds of script in the last frame. */
  js = 0;
  /** Set by the automated play-through, which calls advance() and picture() itself, and waits while something is being built. */
  manual = false;
  get busy() { return this.loading || this.turn.from !== null && this.turn.to === null; }
  private frame(alpha: number, dt: number) {
    if (this.manual) return;
    const t = performance.now();
    this.governor.frame(dt);
    this.update(alpha, Math.min(dt, 0.05));
    this.picture();
    this.js = performance.now() - t;
  }
  /** Let the game run without drawing it. */
  advance(seconds: number) { for (let i = Math.round(seconds * 60); i > 0; i--) { this.step(); this.update(1, 1 / 60); } }

  private update(alpha: number, dt: number) {
    const { f, stage, props } = this;
    f.dt = dt; f.time += dt;
    this.onTable(this.mode === 'table' && this.scene.mode === 'table');
    if (this.portrait) { this.scene.wait(dt); if (this.mode === 'page') stage?.hush(); return; }
    if (this.mode === 'table') this.scene.update(dt);
    else if (this.mode === 'field') this.field.update(dt);
    else if (this.mode === 'turn') this.updateTurn(dt);
    else if (stage) {
      this.look = this.sheet.isOpen ? 0 : this.look + dt;
      // Nobody lives here yet: the paper comes by itself, and comes again.
      if (stage.lost && this.look > (stage.unfolded ? LOOK_AGAIN : FIRST_LOOK)) stage.openSheet();
      props.shown = this.idle && (stage.unfolded || !stage.lost) ? 1 : 0;
      props.attention = stage.asks;
      props.update(dt, f);
      stage.update(f, alpha);
    }
  }
  picture() {
    const { f, stage, turn } = this;
    if (this.portrait || this.mode === 'table') this.scene.draw(f);
    else if (this.mode === 'field') this.field.draw(f);
    else if (this.mode === 'turn') { if (turn.from) this.turner.draw(turn.from.tex, (turn.to ?? turn.from).tex, turn.to ? turn.t : 0, f, turn.to !== null && turn.back); }
    else if (stage) { stage.draw(f); this.props.draw(f); }
  }
  private updateTurn(dt: number) {
    const t = this.turn;
    if (!t.from || !t.to) return;
    if (t.t < 1) { t.t = Math.min(1, t.t + dt / TURN_S); return; }
    t.from.dispose(); t.to.dispose(); t.from = t.to = null;
    this.turner.release();
    t.done();
  }
}
