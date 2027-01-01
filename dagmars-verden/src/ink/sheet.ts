import type { AudioApi } from '../audio/api';
import type { Frame } from '../core/frame';
import { Target, type GL } from '../core/gl';
import { clamp, easeInOut, easeOut, lerp, smooth, spring } from '../core/math';
import { lastPenAt, type Ptr } from '../core/pointer';
import { SHEET_H, SHEET_W, type InkId, type PigmentId, type Stroke } from '../core/types';
import { FLAT, PaperMesh, type Placement, type Pose } from './paper';
import { DRY_MS, type InkRenderer, type View } from './renderer';
import type { Bounds } from './ribbon';
import { eraseAt, penStyle, StrokeBuilder, washStyle } from './strokes';
import { ToolSprites, type ToolId } from './tools';

/** Where the sheet lies: top-left and size of one tern, css px. Leave about 60 px free on every side for the tools, and below a small sheet 90 px on the left. */
export type SheetRect = { x: number; y: number; ppt: number };
export type SheetOpen = { strokes: readonly Stroke[]; inks: readonly InkId[]; pigments: readonly PigmentId[]; rect: SheetRect;
  /** Unlocked since the sheet was last opened: these come in late, by themselves, with a sound and a glint. */
  fresh?: readonly (InkId | PigmentId)[];
  /** Lines that were here once: a trace of lead, to draw after. */
  trace?: readonly Stroke[];
  /** The trace is the outline of what the paper lies over, and stays when the sheet is emptied. */
  lasting?: boolean;
};
export type Tool = { kind: 'pen'; ink: InkId } | { kind: 'wash'; pigment: PigmentId } | { kind: 'eraser' };

const OPEN_S = 0.46, CLOSE_S = 0.36, FLIP_S = 0.5, MELT_S = 1.1;
const REST_S = 1.2, CURL = 2.55, ROLL = 2.75;
const ERASER_R = 0.42, PALM_MS = 10_000, TOUCH = 40;
/** Beside a sheet lower than this, css px, the tools are smaller and lie in two rows. */
const FULL_H = 420, LEAST = 0.62;
/** How far a tool slides, css px. The pans stand in a tin below the sheet, as close as twelve of them need, and get smaller when they are closer than they are wide. News waits this long, and glints this often. */
const TRAVEL = 78, PAN_STEP = 84, PAN_LEAST = 40, PAN_W = 66, TRAY_H = 60, NEWS_S = 0.7, GLINT_S = 2.6;
const PAPER_CLIP: Bounds = { x0: 0, y0: 0, x1: SHEET_W, y1: SHEET_H };

/** One thing beside the sheet. x, y: css px from the sheet's top-left. nx, ny: which way is out from under the paper. */
type Item = { id: ToolId; x: number; y: number; nx: number; ny: number; angle: number; delay: number; /** Arrives as news, until it has been picked. */ fresh: boolean; landed: boolean; lift: { x: number; v: number }; out: { x: number; v: number }; nudge: number };
type Touch =
  | { kind: 'draw'; pen: boolean; builder: StrokeBuilder | null }
  | { kind: 'erase'; x: number; y: number }
  | { kind: 'corner' } | { kind: 'idle' }
  | { kind: 'outside'; x: number; y: number; t: number };

export class Sheet {
  onWake: (strokes: Stroke[]) => void = () => {};
  onDismiss: (strokes: Stroke[]) => void = () => {};
  onChange: (strokes: Stroke[]) => void = () => {};
  tool: Tool = { kind: 'pen', ink: 'ink' };

  private paper: PaperMesh; private sprites: ToolSprites;
  private phase: 'closed' | 'opening' | 'open' | 'closing' = 'closed';
  private t = 0; private time = 0;
  private rect: SheetRect = { x: 0, y: 0, ppt: 40 };
  private inks: readonly InkId[] = ['ink']; private pigments: readonly PigmentId[] = [];
  private fresh: readonly ToolId[] = [];
  private items: Item[] = []; private ids: ToolId[] = [];
  private trace: readonly Stroke[] = []; private lasting = false; private strokes: Stroke[] = []; private history: Stroke[][] = [];
  /** Finished but still wet: drawn live until they have dried into the layer. */
  private wet: { stroke: Stroke; at: number }[] = [];
  private layer: Target | null = null; private spare: Target | null = null;
  private layerPpt = 0; private stale: Bounds | null = null;
  private touches = new Map<number, Touch>();
  private idle = 0; private curled = false; private awake = false; private inkHidden = false;
  private curl = { x: 0, v: 0 }; private stack = { x: 0, v: 0 };
  private flip = 1; private calm = false;
  /** Paper, stack, shadows and tools at rest, without ink: the same every frame while someone draws. */
  private still: Target | null = null; private stillGood = false;
  private pose: Pose = { ...FLAT }; private under: [Pose, Pose] = [{ ...FLAT }, { ...FLAT }]; private flying: Pose = { ...FLAT };

  constructor(private gl: GL, private ink: InkRenderer, private audio: AudioApi) {
    this.paper = new PaperMesh(gl, ink.grain);
    this.sprites = new ToolSprites(gl, ink);
  }

  /** True from open() until the sheet has folded away completely. */
  get isOpen() { return this.phase !== 'closed'; }
  /** Folding or unfolding: input is ignored. */
  get busy() { return this.phase === 'opening' || this.phase === 'closing'; }
  /** 0 folded away .. 1 flat. Drive the world's grid, dimming and music from this. */
  get openness() { return this.phase === 'open' ? 1 : this.phase === 'closed' ? 0 : this.phase === 'opening' ? clamp(this.t / OPEN_S, 0, 1) : 1 - clamp(this.t / this.closes, 0, 1); }
  /** It does not fold away, but melts into what it lies on. */
  private melting = false; private get closes() { return this.melting ? MELT_S : CLOSE_S; }
  get drawing(): readonly Stroke[] { return this.strokes; }

  /** Bake the tools ahead of time (behind a page turn, say), so the first open() does not stutter. */
  warm(inks: readonly InkId[], pigments: readonly PigmentId[], dpr: number) { this.sprites.prepare([...inks, ...pigments, 'eraser', 'undo', 'blank'], dpr); }

  open(o: SheetOpen) {
    this.strokes = o.strokes.slice(); this.history = []; this.wet = []; this.touches.clear();
    this.inks = o.inks; this.pigments = o.pigments; this.fresh = o.fresh ?? [];
    this.lasting = o.lasting ?? false; this.melting = false;
    this.trace = (o.trace ?? []).filter((s) => s.tool === 'pen').map((s) => ({ ...s, ink: 'graphite', pts: s.pts.map((p) => ({ ...p, p: 0.35 * p.p })) }));
    const { tool } = this;
    if ((tool.kind === 'pen' && !o.inks.includes(tool.ink)) || (tool.kind === 'wash' && !o.pigments.includes(tool.pigment)) || tool.kind === 'eraser')
      this.tool = { kind: 'pen', ink: o.inks[0] ?? 'ink' };
    this.phase = 'opening'; this.t = 0; this.idle = 0; this.flip = 1;
    this.curled = this.awake = this.inkHidden = false;
    this.curl = { x: 0, v: 0 }; this.stack = { x: 0, v: 0 };
    this.items = [];
    this.place(o.rect);
    this.stale = PAPER_CLIP;
    this.audio.play('sheetOpen', this.lasting ? { rate: 0.62 } : undefined);
  }

  /** Size of the tools, and the distance from pan to pan, css px. */
  private size = 1; private panStep = PAN_STEP; private panSize = 1;
  /** New position or size, also while open (rotation, split view). */
  place(rect: SheetRect) {
    this.rect = rect; this.stillGood = false;
    const old = this.items, w = SHEET_W * rect.ppt, h = SHEET_H * rect.ppt;
    this.items = [];
    let news = 0;
    const add = (id: ToolId, x: number, y: number, nx: number, ny: number, angle: number) => {
      const was = old.find((i) => i.id === id), fresh = was ? was.fresh : this.fresh.includes(id);
      this.items.push({ id, x, y, nx, ny, angle, fresh, landed: was?.landed ?? !fresh, delay: fresh ? NEWS_S + 0.45 * news++ : this.items.length * 0.03, lift: was?.lift ?? { x: 0, v: 0 }, out: was?.out ?? { x: 0, v: 0 }, nudge: 0 });
    };
    const k = this.size = clamp(h / FULL_H, LEAST, 1), step = k < 1 ? (h - 56) / 4 : Math.min(108, (h - 60) / this.inks.length), pans = this.pigments.length;
    this.inks.forEach((id, i) => add(id, k < 1 && i % 2 ? -64 : -20, (k < 1 ? 24 : 64) + step * i, -1, 0, [-0.05, 0.08, -0.04, 0.1, 0.03][i % 5]!));
    this.panStep = clamp((w - 34) / pans, PAN_LEAST, PAN_STEP * k);
    const q = this.panSize = Math.min(k, this.panStep / PAN_W);
    const tin = this.panStep * (pans - 1), x0 = Math.max(k < 1 ? -14 : 34, Math.min(w * 0.08 + 42 * k, (w - tin) / 2));
    this.pigments.forEach((id, i) => add(id, x0 + this.panStep * i, h + 46 * q, 0, 1, [0.03, -0.04, 0.05, -0.02][i % 4]!));
    const down = Math.min(103, h * 0.3), high = h * (k < 1 ? 0.15 : 0.24);
    add('eraser', w + 27, high, 1, 0, 0.5);
    add('undo', w + 37, high + down, 1, 0, 0.05);
    add('blank', w + 39, high + 2 * down, 1, 0, -0.1);
    this.ids = this.items.map((i) => i.id);
  }

  close() {
    if (this.phase === 'closed' || this.phase === 'closing') return;
    this.t = this.phase === 'opening' ? CLOSE_S * (1 - this.openness) : 0;
    this.phase = 'closing';
    this.endStrokes(true);
    this.touches.clear();
    this.audio.play('sheetClose');
  }
  /** Instead of close(), when the same ink already lies in the same place under it: only the paper goes, from its edges in. */
  melt() {
    if (this.phase !== 'open') return;
    this.phase = 'closing'; this.melting = true; this.t = 0;
    this.endStrokes(true);
    this.touches.clear();
  }

  /** The creature has taken over: from now on the paper is empty where it was. */
  hideInk() { this.inkHidden = true; }

  /** Maps sheet tern to device px of the screen, exactly as the flat sheet is drawn. */
  view(f: Frame): View {
    const ppt = this.rect.ppt * f.dpr;
    return { ox: -Math.round(this.rect.x * f.dpr) / ppt, oy: -Math.round(this.rect.y * f.dpr) / ppt, ppt, w: f.resX, h: f.resY };
  }

  // ---- input ----

  down(p: Ptr) {
    if (this.phase !== 'open' || this.awake) return;
    const s = this.toSheet(p), onPaper = inside(s.x, s.y, 0);
    const item = this.itemAt(p, inside(s.x, s.y, 0.35));
    if (item) { this.touches.set(p.id, { kind: 'idle' }); this.use(item); return; }
    if (this.curled && SHEET_W - s.x + SHEET_H - s.y < 3.6 && s.x < SHEET_W + 1 && s.y < SHEET_H + 1) {
      this.touches.set(p.id, { kind: 'corner' });
      this.audio.play('paperTap');
      return;
    }
    const palm = !p.pen && p.t - lastPenAt < PALM_MS;
    if (!onPaper) {
      const fromTop = -s.y * this.rect.ppt;
      if (fromTop > 0 && fromTop < 52 && s.x > 0 && s.x < SHEET_W + 0.4) { this.touches.set(p.id, { kind: 'idle' }); this.newSheet(); return; }
      this.touches.set(p.id, palm && p.t - lastPenAt < 1500 ? { kind: 'idle' } : { kind: 'outside', x: p.x, y: p.y, t: p.t });
      return;
    }
    if (palm || !this.makeRoom(p.pen)) return;
    this.rest();
    if (this.tool.kind === 'eraser') {
      this.settle();
      this.remember();
      this.touches.set(p.id, { kind: 'erase', x: s.x, y: s.y });
      this.audio.eraserStart();
      this.erase(s.x, s.y);
      return;
    }
    const touch: Touch = { kind: 'draw', pen: p.pen, builder: this.begin() };
    touch.builder!.add(s.x, s.y, p.pressure, p.t, p.pen, p.tilt);
    this.touches.set(p.id, touch);
  }

  move(p: Ptr, samples: readonly Ptr[]) {
    const t = this.touches.get(p.id);
    if (!t) return;
    if (t.kind === 'draw') {
      for (const q of samples) {
        const s = this.toSheet(q);
        if (inside(s.x, s.y, 0.04)) (t.builder ??= this.begin()).add(s.x, s.y, q.pressure, q.t, q.pen, q.tilt);
        else if (t.builder) { this.finish(t.builder); t.builder = null; }
      }
      this.rest();
    } else if (t.kind === 'erase') {
      for (const q of samples) {
        const s = this.toSheet(q), n = Math.ceil(Math.hypot(s.x - t.x, s.y - t.y) / (ERASER_R * 0.6));
        const x0 = t.x, y0 = t.y;
        for (let i = 1; i <= n; i++) this.erase(lerp(x0, s.x, i / n), lerp(y0, s.y, i / n));
        t.x = s.x; t.y = s.y;
      }
      this.rest();
    }
  }

  up(p: Ptr, cancelled: boolean) {
    const t = this.touches.get(p.id);
    if (!t) return;
    this.touches.delete(p.id);
    if (t.kind === 'draw') {
      if (t.builder && !cancelled) this.finish(t.builder);
      this.audio.penStop();
      this.rest();
    } else if (t.kind === 'erase') {
      this.audio.penStop();
      const before = this.history[this.history.length - 1];
      if (before && before.length === this.strokes.length && before.every((s, i) => s === this.strokes[i])) this.history.pop();
      else this.changed();
      this.rest();
    } else if (t.kind === 'corner' && !cancelled && this.curled) this.wake();
    else if (t.kind === 'outside' && !cancelled && p.t - t.t < 500 && Math.hypot(p.x - t.x, p.y - t.y) < 14) {
      this.close();
      this.onDismiss(this.strokes.slice());
    }
  }

  private toSheet(p: { x: number; y: number }) { return { x: (p.x - this.rect.x) / this.rect.ppt, y: (p.y - this.rect.y) / this.rect.ppt }; }

  private itemAt(p: Ptr, deepOnPaper: boolean): Item | null {
    if (deepOnPaper) return null;
    let best: Item | null = null, bd = TOUCH * 1.25;
    for (const i of this.items) {
      // Where the arrow and the ball were, an impatient finger is still asking for them, not for the sheet to go away.
      if (i.out.x < 0.5 && i.id !== 'undo' && i.id !== 'blank') continue;
      const d = Math.hypot(p.x - this.rect.x - i.x - i.nx * 6, p.y - this.rect.y - i.y - i.ny * 6);
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }

  /** One line at a time. A pen that arrives while a finger or palm is down takes over. */
  private makeRoom(pen: boolean): boolean {
    for (const [id, t] of this.touches) {
      if (t.kind !== 'draw' && t.kind !== 'erase') continue;
      if (!pen || t.kind === 'erase' || t.pen) return false;
      this.touches.delete(id);
    }
    return true;
  }

  private use(item: Item) {
    const { id } = item;
    item.nudge = 1; item.fresh = false;
    if (id === 'undo') { if (this.history.length) this.undo(); return; }
    if (id === 'blank') { if (this.strokes.length) this.newSheet(); return; }
    this.tool = id === 'eraser' ? { kind: 'eraser' } : this.inks.includes(id as InkId) ? { kind: 'pen', ink: id as InkId } : { kind: 'wash', pigment: id as PigmentId };
    this.audio.play('pickTool');
  }

  private begin(): StrokeBuilder {
    const { tool } = this;
    const style = tool.kind === 'wash' ? washStyle(tool.pigment) : penStyle(tool.kind === 'pen' ? tool.ink : 'ink');
    this.audio.penStart(style.ink, style.tool === 'wash');
    return new StrokeBuilder(style);
  }

  private finish(b: StrokeBuilder) {
    if (!b.started) return;
    const stroke = b.finish();
    this.remember();
    this.strokes.push(stroke);
    this.wet.push({ stroke, at: b.lastAt });
    this.changed();
  }

  private endStrokes(commit: boolean) {
    for (const t of this.touches.values()) if (t.kind === 'draw' && t.builder) { this.finish(t.builder); t.builder = null; }
    this.audio.penStop();
    if (commit) this.settle();
  }

  private erase(x: number, y: number) {
    const next = eraseAt(this.strokes, x, y, ERASER_R);
    if (!next) return;
    const kept = new Set(next);
    for (const s of this.strokes) if (!kept.has(s)) this.spoil(this.ink.bounds(s));
    this.strokes = next;
  }

  /** Public so a keyboard shortcut can use it. */
  undo() {
    const before = this.history.pop();
    this.audio.play('undo');
    if (!before) return;
    const kept = new Set(before);
    this.settle();
    for (const s of this.strokes) if (!kept.has(s)) this.spoil(this.ink.bounds(s));
    const had = new Set(this.strokes);
    for (const s of before) if (!had.has(s)) this.spoil(this.ink.bounds(s));
    this.strokes = before;
    this.rest();
    this.changed();
  }

  /** Everything away at once. One step back brings it all back. */
  newSheet() {
    this.stack.v += 4;
    this.audio.play('sheetOpen', { gain: 0.6 });
    if (!this.strokes.length) return;
    this.settle();
    if (this.layer) this.refresh(this.layerPpt, performance.now()); // The old sheet takes its wet lines along.
    this.remember();
    this.strokes = []; if (!this.lasting) this.trace = [];
    [this.layer, this.spare] = [this.spare, this.layer];
    this.flip = 0;
    this.stale = PAPER_CLIP;
    this.rest();
    this.changed();
  }

  private wake() {
    this.settle();
    this.awake = true;
    this.curl.v += 5;
    this.onWake(this.strokes.slice());
  }

  private remember() { this.history.push(this.strokes.slice()); if (this.history.length > 120) this.history.shift(); }
  private changed() { this.onChange(this.strokes.slice()); }
  private rest() { this.idle = 0; this.curled = false; }
  private spoil(b: Bounds) {
    const s = this.stale;
    this.stale = s ? { x0: Math.min(s.x0, b.x0), y0: Math.min(s.y0, b.y0), x1: Math.max(s.x1, b.x1), y1: Math.max(s.y1, b.y1) } : { ...b };
  }

  // ---- time ----

  update(dt: number) {
    if (this.phase === 'closed') return;
    this.t += dt; this.time += dt; this.flip = Math.min(1, this.flip + dt / FLIP_S);
    if (this.phase === 'opening' && this.t >= OPEN_S) { this.phase = 'open'; this.t = 0; }
    if (this.phase === 'closing' && this.t >= this.closes) { this.phase = 'closed'; this.still?.dispose(); this.still = null; return; }
    let active = false;
    for (const t of this.touches.values()) if (t.kind === 'draw') {
      active = true;
      if (t.builder) { const still = performance.now() - t.builder.lastAt > 60; this.audio.penMove(still ? 0 : t.builder.speed, t.builder.pressure); }
    } else if (t.kind === 'erase') active = true;
    if (this.phase === 'open' && !active && this.strokes.length) {
      this.idle += dt;
      if (this.idle > REST_S && !this.curled && !this.awake) { this.curled = true; this.audio.play('cornerCurl'); }
    }
    this.animate(dt);
  }

  private animate(dt: number) {
    const held = this.touch('corner') !== null, curl = (this.curled || this.awake) && this.phase !== 'closing' ? (held || this.awake ? 1.45 : 1) : 0, stack = this.phase === 'opening' ? 0 : 1;
    const steps = Math.ceil(dt / 0.008), h = dt / steps;
    for (let k = 0; k < steps; k++) {
      spring(this.curl, curl, this.curled ? 1.3 : 3, 0.55, h);
      spring(this.stack, stack, 2.4, 0.72, h);
      for (const i of this.items) {
        spring(i.out, this.shows(i) ? 1 : 0, i.fresh ? 1.5 : 3.2, i.fresh ? 0.5 : 0.68, h);
        spring(i.lift, this.chosen(i.id) ? 1 : i.fresh ? 0.6 : 0, 3.6, 0.6, h);
        i.nudge = Math.max(0, i.nudge - h * 3.2);
      }
    }
    if (curl === 0 && rests(this.curl, 0)) this.curl.x = this.curl.v = 0;
    let calm = rests(this.stack, stack);
    for (const i of this.items) {
      if (i.fresh && !i.landed && i.out.x > 0.8) { i.landed = true; this.audio.play('pickTool', { rate: 0.8 }); }
      // The tin is part of the kept picture and moves with the pans, also with those held up as news.
      if (i.ny) calm &&= rests(i.out, this.shows(i) ? 1 : 0);
      if (i.lift.x <= 0.5) calm &&= i.nudge === 0 && rests(i.out, this.shows(i) ? 1 : 0) && rests(i.lift, 0);
    }
    if (!calm || this.phase !== 'open' || this.flip < 1) this.stillGood = false;
    this.calmNow = calm;
  }
  private calmNow = false;
  /** Taking back is only offered when there is something to take back. */
  private shows(i: Item) { return this.phase === 'closing' && (!this.melting || i.out.x > 0.5) || (this.phase === 'open' && this.t > i.delay && (i.id !== 'undo' || this.history.length > 0) && (i.id !== 'blank' || this.strokes.length > 0)); }

  private touch<K extends Touch['kind']>(kind: K): Extract<Touch, { kind: K }> | null {
    for (const t of this.touches.values()) if (t.kind === kind) return t as Extract<Touch, { kind: K }>;
    return null;
  }

  private chosen(id: ToolId) { const { tool } = this; return id === (tool.kind === 'pen' ? tool.ink : tool.kind === 'wash' ? tool.pigment : 'eraser'); }

  // ---- picture ----

  /** Draws everything into the bound framebuffer (the screen), covering f.resX x f.resY. */
  draw(f: Frame) {
    if (this.phase === 'closed') return;
    this.calm = f.reducedMotion;
    const view = this.view(f), now = performance.now(), at = this.at;
    at.x = Math.round(this.rect.x * f.dpr); at.y = Math.round(this.rect.y * f.dpr); at.ppt = view.ppt; at.resX = f.resX; at.resY = f.resY;
    this.sprites.prepare(this.ids, f.dpr);
    this.refresh(view.ppt, now);
    if (this.melting) { this.drawMelting(f); return; }
    const pose = this.sheetPose(), glow = clamp(this.curl.x, 0, 1) * (0.72 + 0.28 * Math.sin(this.time * 2.1));
    if (this.phase === 'open' && this.calmNow && this.flip >= 1) this.drawStill(f, pose, glow); else this.drawPaper(f, pose, glow);
    if (this.phase === 'open' && !this.inkHidden) {
      this.drawWet('wash', view, now);
      if (pose.curl <= 0) this.paper.draw(at, pose, { ink: this.layer!.tex, inkOnly: true });
      this.drawWet('pen', view, now);
    }
    for (const i of this.items) if (i.lift.x > 0.5) this.drawItem(i, f);
    if (this.flip < 1 && this.spare) {
      const p = this.flyingPose();
      this.paper.shadow(at, [p], 0.4 * (1 - this.flip));
      this.paper.draw(at, p, { ink: this.spare.tex });
    }
  }
  private readonly at: Placement = { x: 0, y: 0, ppt: 1, resX: 1, resY: 1 };

  private drawMelting(f: Frame) {
    const { gl, at } = this, u = clamp(this.t / MELT_S, 0, 1);
    if (!this.still || this.still.w !== f.resX || this.still.h !== f.resY) { this.still?.dispose(); this.still = new Target(gl, f.resX, f.resY); }
    const before = gl.getParameter(gl.FRAMEBUFFER_BINDING) as WebGLFramebuffer | null;
    this.still.bind([0, 0, 0, 0]);
    this.drawPaper(f, this.sheetPose(), 0);
    for (const i of this.items) if (i.lift.x > 0.5) this.drawItem(i, f);
    gl.bindFramebuffer(gl.FRAMEBUFFER, before);
    gl.viewport(0, 0, f.resX, f.resY);
    this.paper.melt(this.still.tex, at, u);
  }

  /** Everything but the ink on a flat sheet. As soon as the sheet bends, its ink is part of it. */
  private drawPaper(f: Frame, pose: Pose, glow: number) {
    const { at } = this, flat = this.phase === 'open';
    if (flat || this.phase === 'closing') {
      const covered = flat ? pose.curl : -1;
      this.stackPoses();
      this.paper.shadow(at, this.under, 0.42);
      this.paper.draw(at, this.under[1], { ink: null, seed: 0.7, covered });
      this.paper.draw(at, this.under[0], { ink: null, seed: 0.4, under: pose.curl, glow, covered });
    }
    this.drawTray(f);
    for (const i of this.items) if (i.lift.x <= 0.5) this.drawItem(i, f);
    this.paper.shadow(at, [pose], lerp(0.62, 0.5, this.openness));
    this.paper.draw(at, pose, { ink: (flat && pose.curl <= 0) || this.inkHidden ? null : this.layer!.tex, glow });
  }

  /** From the kept picture; only the corner that curls is worked out anew. */
  private drawStill(f: Frame, pose: Pose, glow: number) {
    const { gl, at } = this;
    if (!this.still || this.still.w !== f.resX || this.still.h !== f.resY) { this.still?.dispose(); this.still = new Target(gl, f.resX, f.resY); this.stillGood = false; }
    if (!this.stillGood) {
      const before = gl.getParameter(gl.FRAMEBUFFER_BINDING) as WebGLFramebuffer | null;
      this.still.bind([0, 0, 0, 0]);
      this.drawPaper(f, FLAT, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, before);
      gl.viewport(0, 0, f.resX, f.resY);
      this.stillGood = true;
    }
    if (pose.curl <= 0) { this.paper.copy(this.still.tex); return; }
    // The flap throws a wide, soft shadow of its own.
    const wide = 1.2 * at.ppt + 110, x = Math.max(0, Math.floor(at.x + (SHEET_W - pose.curl / 0.8137) * at.ppt - wide)), top = Math.max(0, Math.floor(at.y + (SHEET_H - pose.curl / 0.5812) * at.ppt - wide)), h = f.resY - top;
    gl.enable(gl.SCISSOR_TEST);
    for (const above of BOTH) {
      if (above) gl.scissor(x, h, f.resX - x, f.resY - h); else gl.scissor(0, 0, x, f.resY);
      this.paper.copy(this.still.tex);
      if (!this.inkHidden) this.paper.draw(at, pose, { ink: this.layer!.tex, inkOnly: true });
    }
    gl.scissor(x, 0, f.resX - x, h);
    this.paper.clipped = true;
    this.drawPaper(f, pose, glow);
    this.paper.clipped = false;
    gl.disable(gl.SCISSOR_TEST);
  }

  private drawWet(tool: Stroke['tool'], view: View, now: number) {
    for (const w of this.wet) if (w.stroke.tool === tool) this.ink.draw([w.stroke], view, { age: now - w.at, clip: PAPER_CLIP });
    for (const t of this.touches.values()) if (t.kind === 'draw' && t.builder?.style.tool === tool) this.ink.drawLive(t.builder, view, now, { clip: PAPER_CLIP });
  }

  /** Bring the ink texture up to date: repaint what was rubbed out, take in what has dried. */
  private refresh(ppt: number, now: number) {
    const { gl } = this, w = Math.ceil(SHEET_W * ppt), h = Math.ceil(SHEET_H * ppt);
    if (!this.layer || this.layerPpt !== ppt) {
      this.layer?.dispose(); this.spare?.dispose();
      this.layer = new Target(gl, w, h); this.spare = new Target(gl, w, h);
      this.layerPpt = ppt; this.stale = PAPER_CLIP; this.flip = 1;
    }
    // What was taken back or rubbed out before it had dried never gets there.
    if (this.wet.length) this.wet = this.wet.filter((w) => this.strokes.includes(w.stroke));
    const isDry = (s: { stroke: Stroke; at: number }) => now - s.at > DRY_MS[s.stroke.tool];
    if (!this.stale && !this.wet.some(isDry)) return;
    const dry = this.wet.filter(isDry);
    const before = gl.getParameter(gl.FRAMEBUFFER_BINDING) as WebGLFramebuffer | null, view: View = { ox: 0, oy: 0, ppt, w, h };
    this.layer.bind();
    if (this.stale) this.repaint(view, this.stale);
    this.stale = null;
    for (const s of dry) this.ink.draw([s.stroke], view, { order: s.stroke.tool === 'wash' ? 'under' : 'over' });
    this.wet = this.wet.filter((s) => !isDry(s));
    gl.bindFramebuffer(gl.FRAMEBUFFER, before);
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
  }

  private repaint(v: View, b: Bounds) {
    const { gl } = this, m = 0.4;
    const x0 = Math.max(0, Math.floor((b.x0 - m) * v.ppt)), x1 = Math.min(v.w, Math.ceil((b.x1 + m) * v.ppt));
    const y0 = Math.max(0, Math.floor((b.y0 - m) * v.ppt)), y1 = Math.min(v.h, Math.ceil((b.y1 + m) * v.ppt));
    if (x1 <= x0 || y1 <= y0) return;
    gl.enable(gl.SCISSOR_TEST); gl.scissor(x0, v.h - y1, x1 - x0, y1 - y0);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.disable(gl.SCISSOR_TEST);
    const wet = new Set(this.wet.map((s) => s.stroke));
    const clip = { x0: x0 / v.ppt, y0: y0 / v.ppt, x1: x1 / v.ppt, y1: y1 / v.ppt };
    if (this.trace.length) this.ink.draw(this.trace, v, { clip, faint: 0.3 });
    this.ink.draw(this.strokes.filter((s) => !wet.has(s)), v, { clip });
  }

  /** Everything wet goes into the texture on the next frame. */
  private settle() { for (const w of this.wet) w.at = -1e9; }

  private sheetPose(): Pose {
    const p = this.pose, o = this.melting ? 1 : this.openness, u = this.calm ? 1 : o;
    const a = easeInOut(smooth01(0.10, 0.74, u)), b = easeInOut(smooth01(0.40, 1, u)), slide = easeOut(smooth01(0, 0.62, u));
    p.foldX = Math.PI * (1 - a); p.foldY = Math.PI * (1 - b);
    p.bendX = 0.11 * Math.sin(Math.PI * a); p.bendY = 0.13 * Math.sin(Math.PI * b);
    p.moveX = -5 * (1 - slide); p.moveY = (this.calm ? 14 * (1 - easeOut(o)) : 11 * (1 - slide)); p.turn = -0.32 * (1 - slide); p.raise = 1.4 * (1 - easeInOut(u));
    const breath = this.calm ? 0 : 0.17 * Math.sin(this.time * 2.1) + 0.16 * Math.max(0, Math.sin(this.time * 1.05)) ** 12;
    p.curl = Math.max(0, this.curl.x * (CURL + breath)); p.roll = ROLL * smooth(0, 0.8, this.curl.x);
    return p;
  }

  /** While the top sheet folds, the blank ones and the tools just slip off the table. 0..1. */
  private get dropped() { return this.phase === 'closing' && !this.melting ? (1 - this.openness) ** 2 : 0; }

  private stackPoses() {
    const k = this.stack.x, [a, b] = this.under, gone = this.dropped;
    aroundCorner(a, -0.012 * k, 0.05 * k, 0.05 * k);
    aroundCorner(b, 0.026 * k, -0.02 * k, -0.52 * k);
    for (const p of this.under) { p.moveX -= 5 * gone; p.moveY += 26 * gone; }
  }

  private flyingPose(): Pose {
    const p = this.flying, t = this.flip;
    p.bendX = -0.05 * Math.sin(Math.PI * t); p.bendY = 0.10 * smooth(0, 0.5, t); p.foldY = 0.35 * smooth(0, 0.6, t);
    p.moveX = -7 * t * t; p.moveY = -26 * t * t * t - 1.5 * t; p.turn = -0.5 * t * t; p.raise = 3.5 * smooth(0, 0.6, t);
    return p;
  }

  /** The pans stand in a tin that slides out with the first of them. */
  private drawTray(f: Frame) {
    const n = this.pigments.length, k = this.panSize;
    if (!n) return;
    let out = 0, x = 0, y = 0;
    for (const i of this.items) if (i.ny > 0) { out = Math.max(out, i.out.x); x += i.x / n; y = i.y; }
    const top = this.rect.y + y - 26 * k + 118 * (out - 1) + this.dropped * 26 * this.rect.ppt;
    if (out > 0.02) this.sprites.tray(n, this.panStep / k, (this.rect.x + x - this.dropped * 5 * this.rect.ppt) / k, top / k, TRAY_H + 12, 26, f.dpr * k, f.resX, f.resY);
  }

  private drawItem(i: Item, f: Frame) {
    const d = f.dpr, out = i.out.x, lift = clamp(i.lift.x, 0, 1.2), inPlay = i.id === 'eraser' ? this.touch('erase') : null, far = i.fresh ? TRAVEL * 1.8 : TRAVEL, over = i.ny ? 0 : 13 * lift, pan = i.ny ? 7 * lift : 0;
    // Tools slide out from under the paper; news comes from outside, over the edge of the screen.
    let x = this.rect.x + i.x + i.nx * ((i.fresh ? -far : far) * (out - 1) - over), y = this.rect.y + i.y + i.ny * (i.fresh ? -far : far) * (out - 1) - 4 * lift - pan, angle = i.angle - 0.07 * lift, up = lift;
    y += this.dropped * 26 * this.rect.ppt; x -= this.dropped * 5 * this.rect.ppt; angle += this.dropped * (i.x > 0 ? 0.8 : -0.8);
    if (i.id === 'undo' || i.id === 'blank') { angle -= 0.5 * i.nudge * Math.sin(i.nudge * 9); up = Math.sin(i.nudge * Math.PI) * 0.8; }
    if (inPlay) {
      x = this.rect.x + inPlay.x * this.rect.ppt + 16; y = this.rect.y + inPlay.y * this.rect.ppt - 12;
      angle = 3.0 + 0.10 * Math.sin((inPlay.x + inPlay.y) * 6); up = 0.35;
    }
    const o = this.itemLook, since = i.fresh ? (this.t - i.delay) % GLINT_S : 0;
    o.size = i.ny ? this.panSize : this.size; o.alpha = clamp(out * 4, 0, 1); o.glint = i.fresh && this.t - i.delay < 5 * GLINT_S ? clamp((since - 0.5) / 0.7, 0, 1) : 0; o.warm = i.fresh ? 0.55 * smooth(0.5, 1, out) * (0.75 + 0.25 * Math.sin(this.time * 2.1)) : 0; o.dim = lerp(0.84, 1, clamp(lift * 1.5, 0, 1));
    if (i.id === 'undo' || i.id === 'blank') o.dim = 1;
    this.sprites.draw(i.id, x * d, y * d, angle, up, f.resX, f.resY, o);
  }
  private readonly itemLook = { size: 1, alpha: 1, glint: 0, warm: 0, dim: 1 };

  dispose() { this.still?.dispose(); this.paper.dispose(); this.sprites.dispose(); this.layer?.dispose(); this.spare?.dispose(); }
}

const BOTH = [false, true] as const;
const rests = (s: { x: number; v: number }, at: number) => Math.abs(s.x - at) < 0.002 && Math.abs(s.v) < 0.03;
const inside = (x: number, y: number, m: number) => x > m && y > m && x < SHEET_W - m && y < SHEET_H - m;
const smooth01 = (a: number, b: number, v: number) => clamp((v - a) / (b - a), 0, 1);
/** Turn a sheet about its bottom-right corner, so the paper under the curl always reaches the edge. */
function aroundCorner(p: Pose, turn: number, dx: number, dy: number) {
  const c = Math.cos(turn), s = Math.sin(turn);
  p.turn = turn; p.moveX = 8 - (8 * c - 6 * s) + dx; p.moveY = 6 - (8 * s + 6 * c) + dy;
}
