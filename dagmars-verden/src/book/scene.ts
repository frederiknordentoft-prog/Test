// The table: which book lies in the light, what the player is doing to it, and the way into its pages.
import type { AudioApi } from '../audio/api';
import type { Frame } from '../core/frame';
import type { GL, Target, Tex } from '../core/gl';
import { clamp, damp, easeInOut, easeOut, lerp, smooth } from '../core/math';
import { hex } from '../core/palette';
import { lastPenAt, type Ptr } from '../core/pointer';
import { save } from '../core/save';
import type { Book, Drawing, Settings, Stroke } from '../core/types';
import { usable } from '../flow';
import type { InkRenderer } from '../ink/renderer';
import { penStyle, StrokeBuilder } from '../ink/strokes';
import { NameField } from './field';
import { fetchBook, packBook, sendFile } from './files';
import { CLOSED, PASTED, THICK, type BookLook, type Opening } from './model';
import { NOTE_H, NOTE_W, noteHit, Paper, SCRAP, sliderValue, SLIP_H, SLIP_W, writeNote, writeScrap, writeSlip, writeWord, type NoteHit, type PlacedPaper } from './note';
import { Easel, Portrait } from './portrait';
import { PEN_REST, Room, type PenPose, type PlacedBook, type RoomView } from './room';
import { distFor, heldMatrix, Lens, mat4, PAGE_H, PAGE_W, poseMatrix, seg, spreadView, type Camera, type Pose } from './space';
import { loadFonts, type Typesetter } from './text';
import { STONES, strew } from './things';
import { bookTitle, cleanName, isWriting } from './title';
import { TitlePlate } from './titles';

/** So many can be made here. Books that come in from files are always welcome. */
const MAX_BOOKS = 5;
/** Faded cloth, one per book in the order they were made. */
const CLOTHS = ['#2B5272', '#7E3B33', '#4F6242', '#94713A', '#5C4A66'].map(hex);

const OPEN_S = 2.9, CLOSE_S = 2.1, MOVE_S = 0.95;
/** Once OK has been touched the name sinks. A new line on the cover brings it back. */
const SINK_S = 2.3, ADMIRE_S = 1.3;
const HOLD_S = 2, PALM_MS = 10_000;
/** The book is turned over: how long that takes, when in that time it falls flat, and how long it lies still before. */
const TURN_S = 1.9, FALLEN = 0.8, STILL_S = 0.5;

type Shot = { x: number; y: number; vh: number; pitch: number };
const SHOT = {
  alone: { x: 0, y: -2.4, vh: 34.5, pitch: 0.70 }, many: { x: 0, y: -5.6, vh: 41, pitch: 0.78 }, naming: { x: 0, y: 1.5, vh: 29.2, pitch: 0.12 }, back: { x: 0, y: 0.9, vh: 25.4, pitch: 0.10 },
  /** Once the date is written: closer, with room beside it for the slip. */
  done: { x: 1.8, y: 1.15, vh: 22.2, pitch: 0.06 },
} satisfies Record<string, Shot>;

type Slot = { book: Book | null; plate: TitlePlate | null; look: BookLook; pose: Pose; from: Pose; to: Pose; t: number };
type Mode = 'table' | 'naming' | 'sinking' | 'opening' | 'open' | 'closing' | 'turning' | 'back';
type Touch = { id: number; kind: 'book' | 'shelf' | 'write' | 'hurry' | 'undo' | 'ok' | 'note' | 'outside' | 'tab' | 'turn' | 'send'; slot?: Slot; row?: NoteHit | null; held: number; at?: { x: number; y: number } };

const CENTRE: Pose = { x: -PAGE_W / 2, y: 0.4, z: 0, yaw: -0.055 };
const PEN_ON: PenPose = { x: 1.6, y: 2.6, z: THICK + PEN_REST, yaw: -0.52, roll: 0 };
/** As somebody right-handed holds it. */
const PEN_LEAN = 0.92, PEN_YAW = -2.42, PEN_TIP = 6.02;
const PEN_BY: PenPose = { x: 12.4, y: 1.2, z: PEN_REST, yaw: -1.36, roll: 9.4 };

export class BookScene {
  /** A named book was tapped and begins to open. Set `image` now, or any time before it is fully open. */
  onOpen: (book: Book) => void = () => {};
  /** The page fills the screen: from here on the caller draws. */
  onOpened: (book: Book) => void = () => {};
  /** Back on the table after close(). */
  onClosed: () => void = () => {};
  /** A name was written. Returns the new book, which the caller has saved or is saving. */
  onNamed: (name: string, strokes: Stroke[]) => Book = () => { throw new Error('onNamed'); };
  onSettings: (s: Settings) => void = () => {};
  /** A book came in from a file and is already stored. The caller answers with show(). */
  onImported: (book: Book) => void = () => {};
  /** What stands on the open pages, as it would fill the screen. null: blank paper. */
  image: Tex | null = null;
  /** Everybody who was drawn in a book, oldest first: they stand on its back once it has ended. */
  everybody: (book: Book) => Promise<readonly Drawing[]> = async (b) => usable(await save.drawings(b.id));
  mode: Mode = 'table';

  private room: Room; private lens = new Lens();
  private slots: Slot[] = []; private now: Slot | null = null;
  private shot: Shot = { ...SHOT.alone }; private from: Shot & { pose: Pose } = { ...SHOT.alone, pose: { ...CENTRE } };
  private t = 0; private lamp = 0;
  private strokes: Stroke[] = []; private live: StrokeBuilder | null = null; private stale = false;
  private pen: PenPose = { ...PEN_ON }; private penT = 0;
  private field: NameField | null = null;
  private touch: Touch | null = null;
  private note = { paper: null as Paper | null, t: 0, want: 0, word: '', dirty: true, file: null as File | null };
  private scrap: Paper; private scrapIn = 0; private slip: PlacedPaper | null = null; private slipIn = 0;
  /** The back of the book in the light. u: 0 front up .. 1 back up. way: where it is being turned. live: the pen is drawing it now. ended: who will stand there when the book has closed for the last time. */
  private back = { u: 0, way: 1, still: 0, live: false, picture: null as Portrait | null, file: null as File | null, asked: false, ended: null as readonly Drawing[] | null, pen: 0, drawing: false };
  private easel: Easel | null = null; private tab: PlacedPaper | null = null; private tabIn = 0; private send: PlacedPaper | null = null; private sendIn = 0; private frames: (() => void)[] = [];
  private settings: Settings = { volume: 0.9, music: 0.8, reducedMotion: false };
  private res = { w: 1, h: 1, dpr: 1 };
  private opening: Opening & { leaves: number[] } = { ...CLOSED, leaves: [] };
  private view: RoomView; private placed: PlacedBook[] = [];
  private notePlace: PlacedPaper | null = null; private scrapPlace: PlacedPaper;

  constructor(private gl: GL, private ink: InkRenderer, private type: Typesetter, private audio: AudioApi) {
    this.room = new Room(gl, ink.grain);
    this.scrap = new Paper(gl, SCRAP, SCRAP, 64);
    writeScrap(this.scrap, ink);
    this.scrapPlace = { paper: this.scrap, model: mat4(), seed: 6.3, curl: 0.12, corner: 0.35, held: 0, squared: 0, found: false, drop: { model: mat4(), soft: 0.5, dark: 0.5 } };
    this.view = { lens: this.lens, books: this.placed, pen: null, under: null, over: [], strewn: strew(gl, ink), stones: STONES, lamp: 0, flicker: 1, revision: 0, flat: 0 };
  }

  /** Fonts. Await once before the first frame. */
  ready() { return loadFonts(); }

  /** Lay the books out. current: the one in the light; default the newest. No books at all: a blank one waits there. */
  show(books: readonly Book[], settings: Settings, current?: string) {
    const old = this.slots;
    this.dropBack();
    this.settings = settings; this.note.dirty = true;
    this.slots = books.map((b, i) => this.slot(b, i, old.find((s) => s.book?.id === b.id)));
    if (books.length < MAX_BOOKS) this.slots.push(this.slot(null, books.length, old.find((s) => !s.book)));
    for (const s of old) if (!this.slots.includes(s)) s.plate?.dispose();
    this.now = this.slots.find((s) => s.book && s.book.id === current) ?? this.slots.filter((s) => s.book).at(-1) ?? this.slots[0]!;
    this.arrange(true);
    this.pen = { ...(this.now.book ? PEN_BY : PEN_ON) }; this.penT = this.now.book ? 1 : 0;
    this.mode = 'table'; this.shot = { ...this.home() }; this.strokes = []; this.live = null;
    this.audio.music({ place: 'table', pulse: 0.2, melody: 0.4, warmth: 0.6 });
  }

  private slot(book: Book | null, i: number, was?: Slot): Slot {
    if (was) { was.book = book; was.look.whole = book?.ended !== undefined; return was; }
    const look: BookLook = { cloth: CLOTHS[i % CLOTHS.length]!, title: null, spine: null, wet: 0, whole: book?.ended !== undefined };
    const s: Slot = { book, plate: null, look, pose: { ...CENTRE }, from: { ...CENTRE }, to: { ...CENTRE }, t: 1 };
    if (book) this.stamp(s, book.coverStrokes, book.name);
    return s;
  }

  private stamp(s: Slot, strokes: readonly Stroke[], name: string) {
    s.plate ??= new TitlePlate(this.gl, this.ink, this.type);
    s.plate.write(strokes, name); s.plate.back(strokes, name);
    s.look.title = s.plate.cover.tex; s.look.spine = s.plate.spine.tex; s.look.wet = 0; this.view.revision++;
  }

  /** The other books lie in two piles behind the light, their backs towards the player. */
  private arrange(atOnce: boolean) {
    const rest = this.slots.filter((s) => s !== this.now), left = Math.ceil(rest.length / 2);
    rest.forEach((s, i) => {
      const pile = i < left ? 0 : 1, k = pile ? i - left : i, wob = ((i * 37 + 11) % 17) / 17 - 0.5;
      this.slide(s, { x: pile ? 21 + wob * 1.6 : -20.5 + wob * 2.2, y: -15.5 - 0.7 * wob, z: k * THICK, yaw: -Math.PI / 2 + wob * 0.16 + (pile ? 0.09 : -0.07) }, atOnce);
    });
    if (this.now) this.slide(this.now, CENTRE, atOnce);
  }
  private slide(s: Slot, to: Pose, atOnce: boolean) {
    if (!atOnce && Math.hypot(s.to.x - to.x, s.to.y - to.y, s.to.z - to.z) < 0.01) return;
    s.from = { ...s.pose }; s.to = { ...to }; s.t = atOnce ? 1 : 0;
    if (atOnce) s.pose = { ...to };
  }
  private home(): Shot { return this.slots.length > 1 ? SHOT.many : SHOT.alone; }

  // ---- in and out of the pages ----

  /** Open the book in the light, as if it had been tapped. */
  open() {
    if (this.mode === 'opening' || this.mode === 'open' || !this.now?.book) return;
    this.mode = 'opening'; this.t = 0; this.note.want = 0;
    this.from = { ...this.shot, pose: { ...this.now.pose } };
    this.audio.play('bookOpen');
    this.onOpen(this.now.book);
  }
  /** From the page back to the table. image: what is on the screen right now. */
  close(image: Tex | null) {
    this.image = image; this.mode = 'closing'; this.t = 1; this.lamp = 1;
    this.from = { ...this.home(), pose: { ...CENTRE } };
    this.pen = { ...PEN_BY }; this.penT = 1;
    this.audio.play('bookClose');
  }
  /** The last time: it closes, is turned over, and a pen draws everybody on its back. drawings: oldest first. Otherwise as close(). */
  ending(image: Tex | null, drawings: readonly Drawing[]) { this.close(image); this.back.ended = drawings; }
  /** Free the large textures while the game is out in the pages. They come back by themselves. */
  rest() { this.room.release(); this.dropBack(); }

  // ---- its back ----

  private turnOver(drawings: readonly Drawing[], live: boolean) {
    const b = this.back, s = this.now!, book = s.book!;
    b.picture?.dispose();
    b.picture = new Portrait((this.easel ??= new Easel(this.gl, this.ink, this.type)), drawings, book);
    s.look.back = b.picture.picture.tex;
    Object.assign(b, { u: 0, way: 1, still: live ? STILL_S : 0, live, file: null, asked: false, ended: null, pen: 0 });
    this.mode = 'turning'; this.note.want = 0;
  }
  private turnBack() { Object.assign(this.back, { way: -1, still: 0 }); this.mode = 'turning'; this.hushPen(); this.audio.play('bookTurn'); }
  private dropBack() {
    const b = this.back;
    this.hushPen();
    b.picture?.dispose(); b.picture = null; b.file = null; b.ended = null; b.u = 0; b.pen = 0;
    for (const s of this.slots) s.look.back = null;
  }
  private hushPen() { if (this.back.drawing) { this.back.drawing = false; this.audio.penStop(); } }
  private updateBack(dt: number) {
    const b = this.back, p = b.picture;
    for (const go of this.frames.splice(0)) go();
    if (!p) return;
    if (this.mode === 'turning') {
      if (b.way > 0 && !b.live) p.hurry(1);
      // An outline is heavy work: only while nothing moves.
      if ((b.still -= dt) > 0) { p.prepare(); return; }
      if (b.way > 0 && b.u === 0) this.audio.play('bookTurn');
      b.u = clamp(b.u + b.way * dt / TURN_S, 0, 1);
      if (b.u === 1 && b.way > 0) this.mode = 'back';
      else if (b.u === 0 && b.way < 0) { this.mode = 'table'; this.dropBack(); }
      this.view.revision++;
      return;
    }
    if (!p.finished) {
      if (b.live) { b.pen = Math.min(1, b.pen + dt / 0.7); if (b.pen === 1) p.play(dt); else p.prepare(); } else p.hurry(2);
      this.view.revision++;
      if (b.live && p.pen.down !== b.drawing) { b.drawing = p.pen.down; if (b.drawing) this.audio.penStart(p.pen.ink, false); else this.audio.penStop(); }
      if (b.drawing) this.audio.penMove(11, 0.3);
      return;
    }
    this.hushPen();
    b.pen = Math.max(0, b.pen - dt / 0.9);
    if (b.asked || b.pen > 0) return;
    b.asked = true;
    void p.file(`${bookTitle(this.now!.book!.name)}.png`, () => new Promise((go) => this.frames.push(go))).then((f) => { if (b.picture === p) { b.file = f; this.audio.play('slip'); } });
  }
  /** 0..1 in time -> how far over, 0..PI: lifted slowly, and the last part it falls by itself. */
  private get tilt(): number {
    const b = this.back, u = b.way > 0 ? b.u : 1 - b.u, a = u < 0.5 ? 0.53 * easeInOut(u / 0.5) : u < FALLEN ? 0.53 + 0.47 * ((u - 0.5) / (FALLEN - 0.5)) ** 2 : 1 - 0.014 * Math.sin(Math.PI * seg(u, FALLEN, 0.94));
    return Math.PI * (b.way > 0 ? a : 1 - a);
  }
  /** From the sheet on the back into the room. */
  private onBack(x: number, y: number) {
    const o = this.now!.pose, c = Math.cos(o.yaw), s = Math.sin(o.yaw), dx = PASTED.x + x, dy = PASTED.y + y - PAGE_H / 2;
    return { x: o.x + dx * c - dy * s, y: o.y + dx * s + dy * c };
  }

  // ---- time ----

  /** Held upright, nothing goes on; but the lamp comes up all the same, or there is only darkness. */
  wait(dt: number) { this.lamp = Math.min(1, this.lamp + dt / 1.8); }
  update(dt: number) {
    this.wait(dt);
    for (const s of this.slots) if (s.t < 1) this.glide(s, dt);
    this.updateNote(dt); this.updatePen(dt); this.updateHold(dt); this.updateBack(dt);
    if (this.mode === 'opening') { this.t = Math.min(1, this.t + dt / OPEN_S); if (this.t === 1) { this.mode = 'open'; this.onOpened(this.now!.book!); } }
    else if (this.mode === 'closing') { this.t = Math.max(0, this.t - dt / CLOSE_S); if (this.t === 0) { this.mode = 'table'; this.shot = { ...this.from }; const all = this.back.ended; this.onClosed(); if (all && this.now?.book) this.turnOver(all, true); } }
    else {
      const to = this.mode === 'table' || this.mode === 'turning' && (this.back.way < 0 || this.back.u < 0.5) ? this.home() : this.mode === 'naming' || this.mode === 'sinking' ? SHOT.naming : this.back.picture?.finished && this.back.pen === 0 ? SHOT.done : SHOT.back, k = this.settings.reducedMotion ? 2.2 : 3.4;
      for (const key of ['x', 'y', 'vh', 'pitch'] as const) this.shot[key] = damp(this.shot[key], to[key], k, dt);
      if (this.mode === 'naming') this.updateNaming(); else if (this.mode === 'sinking') this.updateSinking(dt);
    }
    this.tabIn = damp(this.tabIn, this.mode === 'table' && this.now?.book?.ended && this.now.t === 1 ? 1 : 0, this.mode === 'table' ? 5 : 11, dt);
    this.sendIn = damp(this.sendIn, this.mode === 'back' && this.back.file ? 1 : 0, 9, dt);
    this.slipIn = damp(this.slipIn, this.mode === 'naming' && this.named ? 1 : 0, 9, dt);
    this.scrapIn = damp(this.scrapIn, this.mode === 'naming' && this.strokes.length ? 1 : 0, 9, dt);
  }

  private glide(s: Slot, dt: number) {
    s.t = Math.min(1, s.t + dt / MOVE_S);
    const u = easeInOut(s.t), { from: a, to: b, pose: p } = s;
    p.x = lerp(a.x, b.x, u); p.y = lerp(a.y, b.y, u); p.yaw = lerp(a.yaw, b.yaw, u);
    p.z = lerp(a.z, b.z, u) + Math.sin(Math.PI * u) * 5;
    if (s.t === 1) this.audio.play('paperTap', { gain: 0.7, rate: 0.6 });
  }

  private updatePen(dt: number) {
    const to = this.now?.book || this.mode !== 'table' ? 1 : 0;
    this.penT = to > this.penT ? Math.min(1, this.penT + dt / 0.9) : Math.max(0, this.penT - dt / 0.9);
    const u = easeInOut(this.penT), p = this.pen;
    for (const k of ['x', 'y', 'yaw', 'roll'] as const) p[k] = lerp(PEN_ON[k], PEN_BY[k], u);
    // It rolls across the cover, over the edge, and down onto the wood.
    const off = smooth(7.6, 9.8, p.x);
    p.z = lerp(PEN_ON.z, PEN_BY.z, off * off) + Math.sin(Math.PI * u) * 1.4;
    this.guidePen(dt);
  }

  /** Up into a hand nobody sees, and along with what it draws. */
  private guidePen(dt: number) {
    const b = this.back, p = this.pen, k = easeInOut(b.pen), n = this.nib;
    p.lean = 0; delete p.on;
    if (k <= 0 || !b.picture) return;
    const { pen } = b.picture, to = this.onBack(pen.x, pen.y), far = Math.hypot(to.x - n.x, to.y - n.y);
    if (b.pen < 0.1) { n.x = to.x; n.y = to.y; }
    n.x = damp(n.x, to.x, 34, dt); n.y = damp(n.y, to.y, 34, dt); n.z = damp(n.z, pen.down ? Math.min(0.9, far * 0.35) : 0.8, 30, dt);
    const lean = PEN_LEAN + 0.04 * Math.sin(n.x * 1.3 + n.y * 0.9), reach = PEN_TIP * Math.cos(lean), x = n.x - Math.cos(PEN_YAW) * reach, y = n.y - Math.sin(PEN_YAW) * reach;
    p.x = lerp(p.x, x, k); p.y = lerp(p.y, y, k); p.z = lerp(p.z, THICK + n.z + PEN_TIP * Math.sin(lean), k) + Math.sin(Math.PI * k) * 2; p.yaw = lerp(p.yaw, PEN_YAW, k); p.lean = lean * k; p.on = THICK;
  }
  private nib = { x: 0, y: 0, z: 1 };

  private updateHold(dt: number) {
    const c = this.touch;
    if (c?.kind !== 'book') return;
    c.held += dt;
    if (c.row === undefined && c.held > HOLD_S) { this.touch = null; this.openNote(); }
  }

  // ---- the name ----

  private startNaming() {
    this.mode = 'naming'; this.strokes = [];
    const s = this.now!;
    s.plate ??= new TitlePlate(this.gl, this.ink, this.type);
    s.plate.write([], '', 0, 0);
    s.look.title = s.plate.cover.tex; s.look.wet = 1;
    this.field = new NameField(document.body);
    this.audio.play('pickTool');
  }
  private updateNaming() {
    if (this.live) this.audio.penMove(this.live.speed, this.live.pressure);
    if (this.stale || this.live) { this.view.revision++; this.now!.plate!.write(this.strokes, '', 0, 0, this.live); this.stale = false; }
  }
  /** Is there a name to say OK to? */
  private get named() { return isWriting(this.strokes) || (this.field?.value.trim() ?? '') !== ''; }
  private updateSinking(dt: number) {
    const s = this.now!;
    this.t += dt;
    const u = clamp(this.t / SINK_S, 0, 1), name = cleanName(this.field?.value ?? '');
    if (u < 1 || this.stale) { this.view.revision++; s.plate!.write(this.strokes, name, easeInOut(seg(u, 0.1, 0.6)), seg(u, 0.55, 1)); this.stale = u < 1; }
    s.look.wet = 1 - smooth(0, 0.62, u);
    if (this.field?.busy) { this.wakeInk(); return; }
    if (this.t < SINK_S + ADMIRE_S) return;
    this.field?.remove(); this.field = null;
    s.book = this.onNamed(name, this.strokes);
    this.stamp(s, this.strokes, name);
    if (this.slots.length < MAX_BOOKS) this.slots.push(this.slot(null, this.slots.length));
    this.arrange(false);
    const blank = this.slots.at(-1)!;
    if (blank !== s) { blank.t = 1; blank.pose = { ...blank.to }; }
    this.open();
  }
  /** Not finished after all: the ink rises to the surface again. */
  private wakeInk() { this.mode = 'naming'; this.now!.look.wet = 1; this.stale = true; }
  private leaveNaming() {
    this.field?.remove(); this.field = null; this.live = null; this.strokes = [];
    const s = this.now!;
    s.look.title = null; this.mode = 'table';
  }

  // ---- the loose note ----

  private openNote() {
    const n = this.note;
    n.paper ??= new Paper(this.gl, NOTE_W, NOTE_H, 76);
    n.want = 1; n.word = ''; n.dirty = true; n.file = null;
    this.audio.play('sheetOpen', { gain: 0.8 });
    if (this.now?.book) void packBook(this.now.book).then((f) => { n.file = f; });
  }
  private updateNote(dt: number) {
    const n = this.note;
    const peek = this.touch?.kind === 'book' && this.touch.row === undefined ? 0.17 * smooth(0.5, HOLD_S, this.touch.held) : 0;
    n.t = n.want ? Math.min(1, n.t + dt / 0.95) : Math.max(peek, n.t - dt / 0.6);
    if (peek > n.t) n.t = peek;
    if (n.t > 0 && !n.paper) { n.paper = new Paper(this.gl, NOTE_W, NOTE_H, 76); n.dirty = true; }
    if (n.paper && n.dirty) { this.view.revision++; writeNote(n.paper, this.ink, this.type, this.settings, n.word); n.dirty = false; }
  }
  private useNote(row: NoteHit, x: number) {
    const n = this.note, s = this.settings;
    if (row === 'volume' || row === 'music') { const v = sliderValue(x); if (v === s[row]) return; this.settings = { ...s, [row]: v }; }
    else if (row === 'calm') this.settings = { ...s, reducedMotion: !s.reducedMotion };
    if (row === 'export') { if (n.file) void sendFile(n.file); return; }
    if (row === 'import') {
      fetchBook().then((b) => { if (b) { n.want = 0; this.onImported(b); } }, () => { n.word = 'Det var ikke en bog.'; n.dirty = true; });
      return;
    }
    n.dirty = true;
    this.onSettings(this.settings);
  }

  // ---- hands ----

  private ndc(p: Ptr) { return { x: p.x * this.res.dpr / this.res.w * 2 - 1, y: 1 - p.y * this.res.dpr / this.res.h * 2 }; }
  /** Screen -> cover tern of the book in the light. */
  private onCover(p: Ptr) {
    const n = this.ndc(p), w = this.lens.pick(n.x, n.y, THICK), o = this.now!.pose, c = Math.cos(o.yaw), s = Math.sin(o.yaw), dx = w.x - o.x, dy = w.y - o.y;
    return { x: dx * c + dy * s, y: -dx * s + dy * c + PAGE_H / 2 };
  }
  private onNote(p: Ptr) {
    const n = this.ndc(p), m = this.notePlace!.model, at = (x: number, y: number) => this.lens.project(m[0]! * x + m[4]! * y + m[12]!, m[1]! * x + m[5]! * y + m[13]!, m[2]! * x + m[6]! * y + m[14]!);
    const a = at(-NOTE_W / 2, -NOTE_H / 2), b = at(NOTE_W / 2, -NOTE_H / 2), c = at(-NOTE_W / 2, NOTE_H / 2);
    const ux = b.x - a.x, uy = b.y - a.y, vx = c.x - a.x, vy = c.y - a.y, d = ux * vy - uy * vx, px = n.x - a.x, py = n.y - a.y;
    return { x: (px * vy - py * vx) / d * NOTE_W, y: (ux * py - uy * px) / d * NOTE_H };
  }
  private slotAt(p: Ptr): Slot | null {
    const n = this.ndc(p);
    return [...this.slots].reverse().find((s) => {
      if (s === this.now) return false;
      let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
      const c = Math.cos(s.pose.yaw), k = Math.sin(s.pose.yaw);
      for (const lx of [0, PAGE_W]) for (const ly of [-PAGE_H / 2, PAGE_H / 2]) for (const lz of [0, THICK]) {
        const q = this.lens.project(s.pose.x + lx * c - ly * k, s.pose.y + lx * k + ly * c, s.pose.z + lz);
        x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y);
      }
      return n.x > x0 && n.x < x1 && n.y > y0 && n.y < y1;
    }) ?? null;
  }
  private get portrait() { return this.res.h > this.res.w; }

  down(p: Ptr) {
    if (this.portrait || this.touch || !this.now || (this.mode !== 'table' && this.mode !== 'naming' && this.mode !== 'sinking' && this.mode !== 'back')) return;
    this.audio.unlock();
    if (this.note.want) {
      const q = this.onNote(p), inside = q.x > 0 && q.y > 0 && q.x < NOTE_W && q.y < NOTE_H, row = inside ? noteHit(q.x, q.y) : null;
      if (row === 'volume' || row === 'music') this.useNote(row, q.x);
      this.touch = { id: p.id, kind: inside ? 'note' : 'outside', row, held: 0 };
      return;
    }
    const c = this.onCover(p), cover = c.x > -1.2 && c.x < PAGE_W && c.y > 0 && c.y < PAGE_H + 1;
    if (this.mode === 'back') {
      if (this.send && this.sendIn > 0.5 && this.near(this.send, p, 0.2, 0.13)) this.touch = { id: p.id, kind: 'send', held: 0 };
      else if (cover) this.touch = { id: p.id, kind: 'turn', held: 0 };
      return;
    }
    if (this.mode !== 'table') { this.downNaming(p, c, cover); return; }
    if (this.tab && this.tabIn > 0.5 && !cover && this.near(this.tab, p, 0.15, 0.12)) { this.touch = { id: p.id, kind: 'tab', held: 0 }; return; }
    if (cover) { this.touch = { id: p.id, kind: 'book', held: 0, ...(c.x < 2.6 ? {} : { row: null }) }; return; }
    const slot = this.slotAt(p);
    if (slot) this.touch = { id: p.id, kind: 'shelf', slot, held: 0 };
  }

  /** Within so much of the middle of a paper, in parts of half the screen. */
  private near(on: PlacedPaper, p: Ptr, w: number, h: number) { const at = this.ndc(p), s = this.lens.project(on.model[12]!, on.model[13]!, 0); return Math.abs(at.x - s.x) < w && Math.abs(at.y - s.y) < h; }

  private downNaming(p: Ptr, c: { x: number; y: number }, cover: boolean) {
    if (this.slip && this.slipIn > 0.5 && this.near(this.slip, p, 0.14, 0.14)) { this.field?.blur(); this.touch = { id: p.id, kind: 'ok', held: 0 }; return; }
    if (this.field?.busy) { this.field.blur(); return; }
    if (cover && c.x > 0) {
      if (!p.pen && p.t - lastPenAt < PALM_MS) return;
      // While the name sinks, a tap means get on with it. Only a line brings the ink back.
      if (this.mode === 'sinking') this.touch = { id: p.id, kind: 'hurry', held: 0, at: c }; else this.write(p, c);
      return;
    }
    if (this.scrapIn > 0.5 && this.near(this.scrapPlace, p, 0.09, 0.12)) { this.touch = { id: p.id, kind: 'undo', held: 0 }; return; }
    const slot = this.slotAt(p);
    if (slot) this.touch = { id: p.id, kind: 'shelf', slot, held: 0 };
  }

  private write(p: Ptr, c: { x: number; y: number }) {
    this.touch = { id: p.id, kind: 'write', held: 0 };
    this.live = new StrokeBuilder(penStyle('ink'));
    this.live.add(c.x, c.y, p.pressure, p.t, p.pen, p.tilt);
    this.audio.penStart('ink', false);
  }

  move(p: Ptr, samples: readonly Ptr[]) {
    const t = this.touch;
    if (t?.id !== p.id) return;
    if (t.kind === 'hurry' && this.mode === 'sinking') { const c = this.onCover(p); if (Math.hypot(c.x - t.at!.x, c.y - t.at!.y) > 0.4) { this.wakeInk(); this.write(p, t.at!); } }
    if (t.kind === 'write' && this.live) for (const s of samples) { const c = this.onCover(s); this.live.add(clamp(c.x, 0.3, PAGE_W - 0.3), clamp(c.y, 0.3, PAGE_H - 0.3), s.pressure, s.t, s.pen, s.tilt); }
    else if (t.kind === 'note' && (t.row === 'volume' || t.row === 'music')) this.useNote(t.row, this.onNote(p).x);
  }

  up(p: Ptr, cancelled: boolean) {
    const t = this.touch;
    if (t?.id !== p.id) return;
    this.touch = null;
    if (t.kind === 'write') {
      if (this.live && !cancelled) this.strokes.push(this.live.finish());
      this.live = null; this.stale = true;
      this.audio.penStop();
    }
    if (cancelled) return;
    if (t.kind === 'note' && (t.row === 'calm' || t.row === 'export' || t.row === 'import')) this.useNote(t.row, 0);
    else if (t.kind === 'outside') { this.note.want = 0; this.audio.play('sheetClose', { gain: 0.8 }); }
    else if (t.kind === 'hurry' && this.mode === 'sinking') this.t = Math.max(this.t, SINK_S + ADMIRE_S);
    else if (t.kind === 'ok' && this.mode === 'naming' && this.named) { this.mode = 'sinking'; this.t = 0; this.audio.play('paperTap'); this.audio.play('coverInk'); }
    else if (t.kind === 'undo') { this.strokes.pop(); this.stale = true; this.audio.play('undo'); }
    else if (t.kind === 'book' && t.held < 0.7) { this.audio.play('paperTap'); if (this.now!.book) this.open(); else this.startNaming(); }
    else if (t.kind === 'shelf') this.take(t.slot!);
    else if (t.kind === 'turn' && this.mode === 'back') { const { picture } = this.back; if (picture && !picture.finished) this.back.live = false; else this.turnBack(); }
    else if (t.kind === 'send' && this.back.file) void sendFile(this.back.file);
    else if (t.kind === 'tab' && this.mode === 'table') this.lookBehind();
  }

  /** Its back, as it was drawn when the book ended. */
  private lookBehind() {
    const book = this.now!.book!;
    this.audio.play('paperTap');
    void this.everybody(book).then((all) => { if (this.mode === 'table' && this.now?.book === book) this.turnOver(all, false); });
  }

  /** Take a book from the pile and put it in the light. */
  private take(s: Slot) {
    if (this.mode !== 'table') this.leaveNaming();
    this.now = s;
    this.arrange(false);
    this.audio.play('paperTap', { rate: 0.7 });
  }

  // ---- picture ----

  draw(f: Frame, into: Target | null = null) {
    this.res.w = f.resX; this.res.h = f.resY; this.res.dpr = f.dpr;
    if (!this.now) return;
    const v = this.view, aspect = f.resX / f.resY, going = this.mode === 'opening' || this.mode === 'open' || this.mode === 'closing';
    const u = going && !this.portrait ? this.t : 0, flicker = this.settings.reducedMotion ? 0 : 0.018 * Math.sin(f.time * 7.1) * Math.sin(f.time * 2.3);
    this.aim(u, aspect, going);
    v.flat = smooth(0.70, 0.985, u);
    v.flicker = 1 + flicker; v.lamp = easeOut(this.lamp) * lerp(1, 0.74, smooth(0.15, 0.6, u));
    this.placed.length = 0;
    const others = this.slots.filter((s) => s !== this.now).sort((a, b) => (a.t < 1 ? 1 : 0) - (b.t < 1 ? 1 : 0) || a.pose.z - b.pose.z);
    if (v.flat < 1) for (const s of others) this.placed.push({ pose: s.pose, look: s.look });
    this.placed.push({ pose: u > 0 ? this.openPose(u) : this.now.pose, look: this.now.look, open: this.opened(u, aspect), over: this.back.u > 0 ? this.tilt : 0 });
    v.pen = u > 0.45 ? null : this.pen;
    if (u > 0 && v.pen) { // The boards push it aside as they fall open.
      const away = easeInOut(seg(u, 0.04, 0.42)), p = this.pushed;
      Object.assign(p, this.pen); p.x += 17 * away; p.y -= 2 * away; p.roll += 30 * away; p.yaw -= 0.25 * away;
      v.pen = p;
    }
    this.papers(f);
    this.room.draw(v, f, into);
  }

  private aim(u: number, aspect: number, going: boolean) {
    const c = this.camera, from = going ? this.from : this.shot, full = spreadView(aspect), k = easeInOut(seg(u, 0.06, 1));
    c.x = lerp(from.x, 0, k); c.y = lerp(from.y, 0, k); c.z = lerp(0, 1.67, k); c.pitch = lerp(from.pitch, 0, easeInOut(seg(u, 0, 0.9))); c.shiftY = 0;
    const vh = lerp(from.vh, full.h, k);
    c.roll = this.portrait ? Math.PI / 2 : 0;
    c.dist = this.portrait ? distFor(30) / aspect : distFor(aspect < 1.3 ? vh * 1.3 / aspect : vh);
    if (u > 0 && !this.portrait) c.dist = distFor(vh);
    if (this.portrait) { c.x = 0; c.y = -1; c.pitch = 0.42; }
    this.lens.aim(c, aspect);
  }
  private pushed: PenPose = { ...PEN_BY };
  private camera: Camera = { x: 0, y: 0, z: 0, dist: 80, pitch: 0, roll: 0, shiftY: 0 };

  private openPose(u: number): Pose {
    const k = easeInOut(seg(u, 0.02, 0.62)), a = this.from.pose, p = this.openAt;
    p.x = lerp(a.x, 0, k); p.y = lerp(a.y, 0, k); p.z = 0; p.yaw = lerp(a.yaw, 0, k);
    return p;
  }
  private openAt: Pose = { x: 0, y: 0, z: 0, yaw: 0 };

  private opened(u: number, aspect: number): Opening {
    const o = this.opening, full = spreadView(aspect), n = this.settings.reducedMotion ? 2 : 6;
    o.image = this.image; o.viewW = full.w; o.viewH = full.h; o.flat = smooth(0.66, 0.985, u);
    o.cover = Math.PI * easeInOut(seg(u, 0, 0.46));
    o.leaves.length = 0;
    if (u > 0) for (let i = 0; i < n; i++) o.leaves.push(Math.min(o.cover, Math.PI * easeInOut(seg(u, 0.10 + i * 0.045, 0.52 + i * 0.045))));
    return o;
  }

  private papers(f: Frame) {
    const v = this.view, n = this.note;
    v.under = null; v.over.length = 0;
    if (this.tabIn > 0.01) this.slideIn((this.tab ??= this.word('Bagsiden', 5.4, 2.9, 5.1)), this.tabIn, 15.4, 8.4, 0.09);
    if (this.sendIn > 0.01) this.slideIn((this.send ??= this.word('Gem billedet', 6.3, 2.9, 8.3)), this.sendIn, 12.8, 10.35, -0.06);
    if (n.t > 0 && n.paper) {
      const place = (this.notePlace ??= { paper: n.paper, model: mat4(), seed: 2.4, curl: 0.35, corner: 0.8, held: 0, squared: 0, found: false, drop: { model: mat4(), soft: 1, dark: 0 } });
      const out = easeOut(seg(n.t, 0, 0.42)), up = easeInOut(seg(n.t, 0.36, 1)), o = this.now!.pose, cam = this.camera;
      // Out from between the pages at the foot of the book, then up in front of the player.
      const x0 = o.x + 8.2, y0 = o.y + 1.8 + 16.5 * out, dist = 0.40, e = this.lens.eye, away = 1 - dist;
      const tx = cam.x + (e[0] - cam.x) * dist, ty = cam.y + (e[1] - cam.y) * dist, tz = cam.z + (e[2] - cam.z) * dist, size = lerp(0.96, 0.78 * away * 2.1 * Math.min(1, f.resY / f.dpr / 760 * 1.05), up);
      const p = this.held;
      p.x = lerp(x0, tx, up); p.y = lerp(y0, ty, up); p.z = lerp(1.6, tz, up); p.yaw = lerp(o.yaw + 0.05, 0.022, up);
      heldMatrix(place.model, p, cam.pitch * up, size);
      place.held = up; place.curl = lerp(0.1, 0.45, up); place.corner = lerp(0.1, 0.9, up);
      p.x += p.z * 0.10; p.y += p.z * 0.12; p.z = up > 0.02 ? THICK : 0.02;
      heldMatrix(place.drop.model, p, 0, size); place.drop.soft = 0.4 + 5 * up; place.drop.dark = lerp(0.55, 0.42, up);
      if (up > 0) v.over.push(place); else v.under = place;
    }
    if (this.slipIn > 0.01 && !v.over.length) {
      if (!this.slip) { const paper = new Paper(this.gl, SLIP_W, SLIP_H, 64); writeSlip(paper, this.ink, this.type); this.slip = { paper, model: mat4(), seed: 3.7, curl: 0.15, corner: 0.4, held: 0, squared: 0, found: false, drop: { model: mat4(), soft: 0.5, dark: 0.5 } }; }
      const s = this.slip, p = this.held;
      p.x = lerp(24, 14.7, easeOut(this.slipIn)); p.y = 6.1; p.z = 0.03; p.yaw = -0.07;
      poseMatrix(s.model, p); poseMatrix(s.drop.model, { ...p, x: p.x + 0.12, y: p.y + 0.16, z: 0.01 });
      v.over.push(s);
    }
    if (this.scrapIn > 0.01 && (!v.over.length || v.over[0] === this.slip)) {
      const s = this.scrapPlace, k = this.scrapIn, p = this.held;
      p.x = lerp(20, 12.6, easeOut(k)); p.y = 10.2; p.z = 0.03; p.yaw = 0.16;
      poseMatrix(s.model, p); poseMatrix(s.drop.model, { ...p, x: p.x + 0.12, y: p.y + 0.16, z: 0.01 });
      v.over.push(s);
    }
  }
  private held: Pose = { x: 0, y: 0, z: 0, yaw: 0 };
  private word(text: string, w: number, h: number, seed: number): PlacedPaper {
    const paper = new Paper(this.gl, w, h, 72);
    writeWord(paper, this.ink, this.type, text);
    return { paper, model: mat4(), seed, curl: 0.12, corner: 0.35, held: 0, squared: 0, found: false, drop: { model: mat4(), soft: 0.5, dark: 0.5 } };
  }
  /** Over the wood from the right, out of the dark. */
  private slideIn(s: PlacedPaper, k: number, x: number, y: number, yaw: number) {
    x += 12 * (1 - easeOut(k));
    poseMatrix(s.model, { x, y, z: 0.03, yaw }); poseMatrix(s.drop.model, { x: x + 0.12, y: y + 0.16, z: 0.01, yaw });
    this.view.over.push(s);
  }
}
