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
import { PAGE_ORDER, PAGE_PIGMENT } from './core/palette';
import { attachPointers, type Ptr } from './core/pointer';
import { Governor } from './core/quality';
import { save } from './core/save';
import type { Book, Drawing, PageId, Settings, SolutionTag, Stroke } from './core/types';
import { warmCreatures } from './creature';
import { deriveAbilities } from './creature/abilities';
import { InkRenderer } from './ink/renderer';
import { Sheet } from './ink/sheet';
import { rigAsync } from './rig/client';
import { Stage } from './stage';
import { Props } from './ui/props';
import { Post } from './world';

/** Where the player was. */
type Place = { page: PageId; hero: string | null };
type Draft = { page: PageId; strokes: Stroke[] };
/** Before the first sheet unfolds by itself: long enough to see the beach. */
const FIRST_LOOK = 1.6;
const LIVING_PPT = 74;

export class Game {
  readonly gl: GL; readonly f: Frame = makeFrame(); readonly audio: AudioApi;
  scene: BookScene; stage: Stage | null = null; sheet: Sheet; field: FieldBook;
  mode: 'table' | 'page' | 'turn' | 'field' = 'table';
  book: Book | null = null;
  private kit: Kit; private ink: InkRenderer; private post: Post; private turner: PageTurn; private props: Props;
  private books: Book[] = []; private drawings: Drawing[] = []; private place: Place = { page: 'shore', hero: null };
  private settings: Settings = { volume: 0.9, music: 0.8, reducedMotion: false }; private wokenBefore = false;
  private turn = { t: 0, from: null as Target | null, to: null as Target | null, back: false, done: () => {} };
  private preparing: Promise<void> | null = null; private look = 0; private news = new Set<PageId>(); private shot: Target | null = null;
  readonly governor = new Governor(() => { this.f.quality = this.governor.quality; });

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
    const [, books, settings, last, woken] = await Promise.all([this.scene.ready(), save.books(), save.settings(), save.get<string>('last'), save.get<boolean>('woken')]);
    this.books = books; this.wokenBefore = woken ?? false;
    this.apply(settings);
    const { scene } = this;
    scene.onNamed = (name, strokes) => this.newBook(name, strokes);
    scene.onOpen = (b) => { void this.enter(b); };
    scene.onOpened = () => this.opened();
    scene.onClosed = () => { this.toTable(); };
    scene.onSettings = (s) => { this.apply(s); void save.putSettings(s); };
    scene.onImported = (b) => { void save.books().then((all) => { this.books = all; this.stage?.dispose(); this.stage = null; this.book = null; scene.show(all, this.settings, b.id); this.expect(b); }); };
    scene.show(this.books, settings, last);
    void rigAsync({ id: 'warm', bookId: '', createdAt: '', pageId: 'shore', strokes: [], version: 1 });
    warmCreatures(this.gl);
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
      move: (p, s) => this.hand()?.move(p, s),
      up: (p, c) => this.hand()?.up(p, c),
    });
    window.addEventListener('keydown', (e: KeyboardEvent) => { if (this.mode === 'page' && !e.repeat) this.stage?.key(e.code, true); });
    window.addEventListener('keyup', (e: KeyboardEvent) => this.stage?.key(e.code, false));
    addEventListener('resize', () => this.resize());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.audio.suspend(); else this.audio.resume(); });
    this.canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
    this.canvas.addEventListener('webglcontextrestored', () => { if (this.mode !== 'table' && this.book) sessionStorage.setItem('resume', this.book.id); location.reload(); });
  }
  private get portrait() { return this.f.resY > this.f.resX; }
  private hand(): Pick<BookScene, 'move' | 'up'> | null {
    return this.mode === 'table' ? this.scene : this.mode === 'field' ? this.field : this.mode === 'page' ? this.stage : null;
  }
  private down(p: Ptr) {
    if (this.portrait) return;
    if (this.mode === 'table') this.scene.down(p);
    else if (this.mode === 'field') this.field.down(p);
    else if (this.mode === 'page' && this.stage) {
      const hit = this.idle ? this.props.hit(p.x, p.y, this.f) : null;
      if (hit) this.props.press(hit);
      if (hit === 'pencil') this.stage.openSheet();
      else if (hit === 'ribbon') this.closeBook();
      else this.stage.down(p);
    }
  }
  private get idle() { return this.mode === 'page' && !this.sheet.isOpen && !this.stage?.awake; }

  private resize() {
    const { canvas, f } = this, dpr = Math.min(2, devicePixelRatio || 1), w = Math.max(1, Math.round(innerWidth * dpr)), h = Math.max(1, Math.round(innerHeight * dpr));
    if (canvas.width === w && canvas.height === h && f.resX === w) return;
    canvas.width = w; canvas.height = h;
    f.resX = w; f.resY = h; f.dpr = dpr;
    this.shot?.dispose(); this.shot = null;
    this.stage?.resized(f);
  }

  // ---- books ----

  private newBook(name: string, coverStrokes: Stroke[]): Book {
    const b: Book = { id: crypto.randomUUID(), name, coverStrokes, pages: PAGE_ORDER.map((pageId) => ({ pageId, restored: false, found: [], attempts: 0 })), inks: ['ink'], pigments: [], finished: false, version: 1, createdAt: new Date().toISOString() };
    this.books.push(b);
    void save.putBook(b);
    return b;
  }
  private keep() { if (this.book) void save.putBook(this.book); }
  private state(id: PageId) { return this.book!.pages.find((p) => p.pageId === id)!; }

  /** Build the page a book will open on while it still lies closed. */
  private expect(b: Book) { if (this.book?.id !== b.id || !this.stage) this.preparing = this.load(b); }
  private async load(b: Book) {
    this.stage?.dispose(); this.stage = null;
    this.book = b;
    const [drawings, place] = await Promise.all([save.drawings(b.id), save.get<Place>(`place:${b.id}`)]);
    if (this.book !== b) return;
    this.drawings = drawings;
    this.place = place ?? { page: b.pages.find((p) => !p.restored)?.pageId ?? 'shore', hero: null };
    const hero = drawings.find((d) => d.id === this.place.hero) ?? drawings.at(-1);
    await this.buildStage(this.place.page, hero ? await raise(this.kit, hero, LIVING_PPT) : null, -1);
  }
  private async enter(b: Book) {
    this.scene.image = null;
    this.expect(b);
    await this.preparing;
    if (this.stage && this.book === b && this.scene.mode !== 'open') this.scene.image = this.photograph().tex;
    void save.set('last', b.id);
  }
  /** The camera has gone all the way down into the page. */
  private opened() {
    const go = () => { this.mode = 'page'; this.look = 0; this.scene.rest(); };
    if (this.stage) go(); else void this.preparing?.then(go);
  }
  private closeBook() {
    if (!this.stage) return;
    this.scene.show(this.books, this.settings, this.book!.id);
    this.scene.close(this.photograph().tex);
    this.audio.ambience({ wind: 0, sea: 0 }); this.audio.duck(0);
    this.mode = 'table';
  }
  private toTable() { this.scene.image = null; }

  // ---- pages ----

  private async buildStage(id: PageId, hero: Being | null, from: -1 | 1) {
    const b = this.book!, st = this.state(id), draft = await save.get<Draft>(`draft:${b.id}`);
    const others = await Promise.all(this.drawings.filter((d) => d.pageId === id && d.id !== hero?.drawing.id).slice(-3).map((d) => raise(this.kit, d, LIVING_PPT)));
    this.stage = new Stage(this.kit, this.post, this.sheet, id, {
      drawn: (d) => this.drawn(d),
      draft: (strokes) => { void save.set(`draft:${b.id}`, strokes ? ({ page: id, strokes } satisfies Draft) : undefined); },
      solved: (p, tag, first) => this.solved(p, tag, first),
      attempts: (p, n) => { this.state(p).attempts = n; this.keep(); },
      left: (side) => { void this.leave(side); },
      unlocked: () => ({ inks: b.inks, pigments: b.pigments }),
    }, { restored: st.restored, attempts: st.attempts, hero, from, dwellers: others, draft: draft?.page === id ? draft.strokes : null, bookId: b.id, reducedMotion: this.f.reducedMotion, firstWake: !this.wokenBefore });
    this.place = { page: id, hero: hero?.drawing.id ?? null };
    void save.set(`place:${b.id}`, this.place);
    this.sheet.warm(b.inks, b.pigments, this.f.dpr);
    // One tick and one update, so that everybody stands where they should in the first picture.
    this.stage.step(); this.f.dt = 1 / 60; this.stage.update(this.f, 1);
  }

  private drawn(d: Drawing) {
    const i = this.drawings.findIndex((o) => o.id === d.id);
    if (i < 0) this.drawings.push(d); else this.drawings[i] = d;
    this.place.hero = d.id; this.wokenBefore = true;
    void save.putDrawing(d); void save.set(`place:${d.bookId}`, this.place); void save.set('woken', true);
    this.news.add(d.pageId);
  }
  private solved(id: PageId, tag: SolutionTag, first: boolean) {
    const b = this.book!, st = this.state(id);
    if (!st.found.includes(tag)) { st.found.push(tag); this.news.add(id); }
    if (first) {
      st.restored = true; this.news.add(id);
      if (!b.pigments.includes(PAGE_PIGMENT[id])) b.pigments.push(PAGE_PIGMENT[id]);
      if (id === 'crevice' && !b.inks.includes('feather')) b.inks.push('feather');
      if (b.pages.every((p) => p.restored)) b.finished = true;
    }
    this.keep();
  }

  /** Off the edge of the page. Forwards the field book lies in between when it has something new to say. */
  private async leave(side: -1 | 1) {
    const { stage } = this, id = stage!.page.id, next = PAGE_ORDER[PAGE_ORDER.indexOf(id) + side];
    if (!next && side < 0) { stage!.stayHere(); return; }
    const from = this.photograph(true);
    if (side > 0 && (this.news.has(id) || !next)) {
      const fresh = this.state(id).found.length === 1 && this.colouredNow;
      this.news.delete(id);
      const mine = this.drawings.slice(-12);
      const creatures = await Promise.all(mine.map(async (d) => { const { rig } = await rigAsync(d); return { drawing: d, rig, abilities: deriveAbilities(rig, d) }; }));
      this.field.open({ page: id, found: this.state(id).found, creatures, restored: true, fresh });
      const to = new Target(this.gl, this.f.resX, this.f.resY);
      this.field.draw(this.f, to);
      this.field.onClose = () => { void this.fromField(next ?? null); };
      this.startTurn(from, to, false, () => { this.mode = 'field'; });
      return;
    }
    await this.goTo(next!, side < 0 ? 1 : -1, from);
  }
  private get colouredNow() { return (this.stage?.colour ?? -1) >= 0; }

  private async fromField(next: PageId | null) {
    if (this.mode !== 'field') return;
    this.mode = 'turn';
    if (next) {
      const from = new Target(this.gl, this.f.resX, this.f.resY);
      this.field.draw(this.f, from); this.field.close();
      await this.goTo(next, -1, from);
      return;
    }
    // The last page: the book closes by itself.
    this.scene.show(this.books, this.settings, this.book!.id);
    const last = new Target(this.gl, this.f.resX, this.f.resY, { mips: true });
    this.field.draw(this.f, last); last.tex.genMips(); this.field.close();
    this.shot?.dispose(); this.shot = last;
    this.scene.close(last.tex); this.mode = 'table';
    this.audio.ambience({ wind: 0, sea: 0 }); this.audio.duck(0);
    const hero = this.stage!.release();
    this.stage!.dispose(); this.stage = null;
    // Next time it opens at the beginning, in full colour, where the first ones live.
    this.preparing = this.buildStage('shore', hero, -1);
  }

  private async goTo(id: PageId, from: -1 | 1, picture: Target) {
    this.mode = 'turn'; this.turn.from = null;
    const hero = this.stage!.release();
    this.stage!.dispose(); this.stage = null;
    await this.buildStage(id, hero, from);
    this.startTurn(picture, this.photograph(true), from > 0, () => { this.mode = 'page'; this.look = 0; });
  }
  private startTurn(from: Target, to: Target, back: boolean, done: () => void) {
    Object.assign(this.turn, { t: 0, from, to, back, done });
    this.mode = 'turn';
    this.audio.play('pageTurn');
  }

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
  /** Set by the automated play-through, which calls advance() and picture() itself. */
  manual = false;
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
    if (this.portrait) return;
    if (this.mode === 'table') this.scene.update(dt);
    else if (this.mode === 'field') this.field.update(dt);
    else if (this.mode === 'turn') this.updateTurn(dt);
    else if (stage) {
      this.look += dt;
      const lost = stage.lost && !this.sheet.isOpen;
      if (lost && this.look > FIRST_LOOK && this.look - dt <= FIRST_LOOK) stage.openSheet();
      props.shown = stage.lost ? (lost && this.look > FIRST_LOOK + 1 ? 1 : 0) : this.idle ? 1 : 0;
      props.attention = stage.lost || stage.run?.hint !== 'none';
      props.update(dt, f);
      stage.update(f, alpha);
    }
  }
  picture() {
    const { f, stage, turn } = this;
    if (this.portrait || this.mode === 'table') this.scene.draw(f);
    else if (this.mode === 'field') this.field.draw(f);
    else if (this.mode === 'turn') { if (turn.from && turn.to) this.turner.draw(turn.from.tex, turn.to.tex, turn.t, f, turn.back); }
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
