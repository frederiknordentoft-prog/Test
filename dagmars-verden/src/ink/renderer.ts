import { blendPremultiplied, Program, Target, type GL, type Tex } from '../core/gl';
import { PIGMENT_COLOR } from '../core/palette';
import type { Stroke } from '../core/types';
import { makeGrain } from './grain';
import { FIELD_FS, FIELD_VS, LOOK_VS, LOOKS, lookFs, PAD, type LookId } from './look';
import { Ribbon, STRIDE, type Bounds } from './ribbon';
import type { StrokeBuilder } from './strokes';

/** ox, oy: sheet position at the target's top-left. ppt: target pixels per tern. w, h: target size in px. */
export type View = { ox: number; oy: number; ppt: number; w: number; h: number };
export type Rect = { x: number; y: number; w: number; h: number };
export type DrawOpts = {
  /** 0..1 along the total line length: a drawing that draws itself. */
  progress?: number;
  /** ms since the LAST stroke was finished; it is still wet for DRY_MS. Default: everything is dry. */
  age?: number;
  /** Only this part of the sheet is touched. */
  clip?: Bounds;
  /** Unit vector towards the light, y down. */
  light?: readonly [number, number];
  /** 'under': slide beneath what the target already holds (new washes go under old lines). */
  order?: 'over' | 'under';
  /** Line width times this: writing that is shown much smaller or larger than it was written keeps its weight. */
  swell?: number;
  /** 0..1: only a trace of it, on a target that is still empty. */
  faint?: number;
};
export type Baked = {
  /** Premultiplied colour and the material map: coverage of feather, graphite, amber, glow in RGBA. */
  color: Target; material: Target;
  /** The part of the sheet they cover. Like every Target, the top edge is at v = 1. */
  rect: Rect; ppt: number;
  dispose(): void;
};

export const DRY_MS = { pen: 420, wash: 950 } as const;
const ALL_DRY = 1e9;
const LIGHT = [-0.45, -0.89] as const;
const look = (s: Pick<Stroke, 'tool' | 'ink'>): LookId => (s.tool === 'wash' ? 'wash' : s.ink);

/** Centreline on the GPU: one instance per segment, reading sample i and i+1 from the same buffer. */
class Line {
  readonly bounds: Bounds = { x0: 0, y0: 0, x1: 0, y1: 0 };
  length = 0; segments = 0; duration = 0;
  private vao: WebGLVertexArrayObject; private vbo: WebGLBuffer; private cap = 0;
  constructor(private gl: GL) {
    this.vao = gl.createVertexArray()!; this.vbo = gl.createBuffer()!;
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
    [[4, 0], [3, 4], [4, STRIDE], [3, STRIDE + 4]].forEach(([size, at], i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size!, gl.FLOAT, false, STRIDE * 4, at! * 4);
      gl.vertexAttribDivisor(i, 1);
    });
    gl.bindVertexArray(null);
  }
  set(r: Ribbon): this {
    const gl = this.gl, bytes = r.n * STRIDE * 4;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
    if (bytes > this.cap) { this.cap = Math.max(bytes, this.cap * 2); gl.bufferData(gl.ARRAY_BUFFER, this.cap, gl.DYNAMIC_DRAW); }
    if (r.n) gl.bufferSubData(gl.ARRAY_BUFFER, 0, r.data, 0, r.n * STRIDE);
    Object.assign(this.bounds, r.bounds);
    this.length = r.length; this.segments = Math.max(0, r.n - 1);
    this.duration = r.n ? r.data[(r.n - 1) * STRIDE + 6]! : 0;
    return this;
  }
  draw() {
    const gl = this.gl;
    gl.bindVertexArray(this.vao);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.segments);
    gl.bindVertexArray(null);
  }
  dispose() { this.gl.deleteVertexArray(this.vao); this.gl.deleteBuffer(this.vbo); }
}

/** Device-pixel box in GL window coordinates (y up). */
type Box = { x0: number; y0: number; x1: number; y1: number };

export class InkRenderer {
  readonly grain: Tex;
  private field: Target;
  private fieldProg: Program;
  private looks: Record<LookId, Program>;
  private lines = new WeakMap<Stroke, Line>();
  private readonly freed: FinalizationRegistry<Line>;
  private live: Line;
  private ribbon = new Ribbon();
  private box: Box = { x0: 0, y0: 0, x1: 0, y1: 0 };
  private emptyVao: WebGLVertexArrayObject;

  constructor(private gl: GL) {
    this.grain = makeGrain(gl);
    this.field = new Target(gl, 256, 256, { half: true, linear: false });
    this.fieldProg = new Program(gl, FIELD_VS, FIELD_FS, ['aA', 'aB', 'bA', 'bB']);
    this.looks = Object.fromEntries(LOOKS.map((id) => [id, new Program(gl, LOOK_VS, lookFs(id))])) as Record<LookId, Program>;
    this.live = new Line(gl);
    this.emptyVao = gl.createVertexArray()!;
    this.freed = new FinalizationRegistry((l) => l.dispose());
  }

  /** Draw finished strokes into the bound framebuffer (viewport is set to view.w x view.h). Washes lie under pen lines. */
  draw(strokes: readonly Stroke[], view: View, opts: DrawOpts = {}) {
    let total = 0;
    if (opts.progress !== undefined) for (const s of strokes) total += this.line(s).length + 0.3;
    const reach = opts.progress === undefined ? Infinity : total * opts.progress;
    this.layer(strokes, view, opts, 'wash', reach);
    this.layer(strokes, view, opts, 'pen', reach);
  }

  private layer(strokes: readonly Stroke[], view: View, opts: DrawOpts, tool: Stroke['tool'], reach: number, data = 0) {
    let batch: Stroke[] = [], start = 0, batchStart = 0;
    const flush = () => { if (batch.length) this.pass(batch, view, opts, reach - batchStart, strokes[strokes.length - 1]!, data); batch = []; };
    // Later washes slide under earlier ones, so painting back to front means newest first.
    const order = tool === 'wash' && opts.order !== 'under' ? strokes.map((s) => s).reverse() : strokes;
    const starts = reach === Infinity ? null : new Map<Stroke, number>();
    if (starts) for (const s of strokes) { starts.set(s, start); start += this.line(s).length + 0.3; }
    for (const s of order) {
      if (s.tool !== tool || (opts.clip && !overlap(this.line(s).bounds, opts.clip, PAD))) continue;
      const at = starts?.get(s) ?? 0;
      if (at >= reach) continue;
      // Strokes that do not touch can share one field pass and still look exactly as if drawn one by one.
      const apart = !starts && batch.length > 0 && look(batch[0]!) === look(s) && batch[0]!.pigment === s.pigment
        && batch.every((b) => !overlap(this.line(b).bounds, this.line(s).bounds, PAD));
      if (!apart) { flush(); batchStart = at; }
      batch.push(s);
    }
    flush();
  }

  private pass(batch: Stroke[], view: View, opts: DrawOpts, cut: number, newest: Stroke, data: number) {
    const b = unite(batch.map((s) => this.line(s).bounds));
    if (!this.toBox(b, view, opts.clip, Math.max(0, (opts.swell ?? 1) - 1) * 0.25)) return;
    const head = batch[0]!;
    this.beginField(view, head.tool, cut, opts.swell);
    for (const s of batch) {
      const l = this.line(s);
      const wet = opts.age !== undefined && s === newest;
      this.fieldProg.set('uNow', wet ? l.duration + opts.age! : ALL_DRY);
      l.draw();
    }
    this.compose(look(head), head.pigment, view, opts, data);
  }

  /** The stroke under the pen, from every sample received so far. now: same clock as the pointer timestamps given to add(). */
  drawLive(b: StrokeBuilder, view: View, now: number, opts: DrawOpts = {}) {
    const pts = b.points(10);
    if (!pts.length) return;
    this.live.set(this.ribbon.build(b.style.tool, pts));
    if (!this.toBox(this.live.bounds, view, opts.clip)) return;
    this.beginField(view, b.style.tool, Infinity);
    this.fieldProg.set('uNow', b.elapsed(now));
    this.live.draw();
    this.compose(look(b.style), b.style.pigment, view, opts, 0);
  }

  /** A whole drawing as textures: the skin of a creature. */
  bake(strokes: readonly Stroke[], rect: Rect, ppt: number): Baked {
    const { gl } = this, w = Math.ceil(rect.w * ppt), h = Math.ceil(rect.h * ppt);
    const view: View = { ox: rect.x, oy: rect.y, ppt, w, h };
    const before = gl.getParameter(gl.FRAMEBUFFER_BINDING) as WebGLFramebuffer | null;
    const color = new Target(gl, w, h, { mips: true }), material = new Target(gl, w, h, { mips: true });
    color.bind([0, 0, 0, 0]);
    this.draw(strokes, view);
    color.tex.genMips();
    material.bind([0, 0, 0, 0]);
    this.layer(strokes, view, {}, 'pen', Infinity, 1);
    material.tex.genMips();
    gl.bindFramebuffer(gl.FRAMEBUFFER, before);
    return { color, material, rect, ppt, dispose() { color.dispose(); material.dispose(); } };
  }

  /** Bounds of a finished stroke including its width, sheet tern. */
  bounds(s: Stroke): Bounds { return this.line(s).bounds; }

  /** These will not be drawn again. Everybody else's buffers go when the strokes themselves do, which is up to the browser. */
  forget(strokes: readonly Stroke[]) { for (const s of strokes) { this.lines.get(s)?.dispose(); this.lines.delete(s); } }

  dispose() { this.live.dispose(); this.field.dispose(); this.grain.dispose(); }

  private line(s: Stroke): Line {
    let l = this.lines.get(s);
    if (!l) { l = new Line(this.gl).set(this.ribbon.build(s.tool, s.pts)); this.lines.set(s, l); this.freed.register(s, l); }
    return l;
  }

  /** Sheet bounds -> this.box in window px, clipped to the target. False if nothing is visible. */
  private toBox(b: Bounds, v: View, clip?: Bounds, more = 0) {
    const m = PAD + more;
    const x0 = clip ? Math.max(b.x0 - m, clip.x0) : b.x0 - m, x1 = clip ? Math.min(b.x1 + m, clip.x1) : b.x1 + m;
    const y0 = clip ? Math.max(b.y0 - m, clip.y0) : b.y0 - m, y1 = clip ? Math.min(b.y1 + m, clip.y1) : b.y1 + m;
    const o = this.box;
    // The nudge keeps a clip that already sits on whole pixels on those pixels.
    const lo = (n: number) => Math.max(0, Math.floor(n + 1e-3)), hi = (n: number, m: number) => Math.min(m, Math.ceil(n - 1e-3));
    o.x0 = lo((x0 - v.ox) * v.ppt); o.x1 = hi((x1 - v.ox) * v.ppt, v.w);
    o.y0 = lo(v.h - (y1 - v.oy) * v.ppt); o.y1 = hi(v.h - (y0 - v.oy) * v.ppt, v.h);
    return o.x1 > o.x0 && o.y1 > o.y0;
  }

  private target: WebGLFramebuffer | null = null;
  private beginField(v: View, tool: Stroke['tool'], cut: number, swell = 1) {
    const { gl, box } = this;
    this.target = gl.getParameter(gl.FRAMEBUFFER_BINDING) as WebGLFramebuffer | null;
    const w = box.x1 - box.x0, h = box.y1 - box.y0;
    if (w > this.field.w || h > this.field.h) {
      const up = (a: number, b: number) => Math.max(a, Math.ceil(b / 256) * 256);
      const nw = up(this.field.w, w), nh = up(this.field.h, h);
      this.field.dispose();
      this.field = new Target(gl, nw, nh, { half: true, linear: false });
    }
    this.field.bind([-1, 0, 0, 0]);
    gl.blendEquation(gl.MAX);
    this.fieldProg.use().set('uView', [v.ox, v.oy, v.ppt]).set('uSize', [v.w, v.h]).set('uOff', [box.x0, box.y0])
      .set('uField', [this.field.w, this.field.h]).set('uPad', PAD).set('uSwell', swell).set('uCut', Math.min(cut, 1e6)).set('uDry', DRY_MS[tool])
      .set('uBristle', tool === 'pen' ? 0.035 : 0.14).set('uGrain', this.grain);
  }

  /** data 0: colour. 1: material weights (coverage knocks out what is below, then weight * coverage is added). */
  private compose(id: LookId, pigment: Stroke['pigment'], v: View, opts: DrawOpts, data: number) {
    const { gl, box: b } = this;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.target);
    gl.viewport(0, 0, v.w, v.h);
    const p = this.looks[id].use();
    p.set('uF', this.field.tex).set('uGrain', this.grain).set('uView', [v.ox, v.oy, v.ppt]).set('uSize', [v.w, v.h]).set('uOff', [b.x0, b.y0])
      .set('uBox', [b.x0, b.y0, b.x1, b.y1]).set('uLight', opts.light ?? LIGHT).set('uPig', pigment ? PIGMENT_COLOR[pigment] : [1, 1, 1]);
    gl.bindVertexArray(this.emptyVao);
    gl.blendEquation(gl.FUNC_ADD);
    const run = (d: number) => { p.set('uData', d); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
    if (data) {
      gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_COLOR); run(1);
      gl.blendFunc(gl.ONE, gl.ONE); run(2);
    } else {
      if (opts.faint !== undefined) { gl.blendColor(0, 0, 0, opts.faint); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE); }
      else if (opts.order === 'under') gl.blendFunc(gl.ONE_MINUS_DST_ALPHA, gl.ONE);
      else gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      run(0);
    }
    blendPremultiplied(gl);
    gl.bindVertexArray(null);
  }
}

const overlap = (a: Bounds, b: Bounds, m: number) => a.x0 - m < b.x1 && b.x0 - m < a.x1 && a.y0 - m < b.y1 && b.y0 - m < a.y1;
function unite(bs: Bounds[]): Bounds {
  const o = { ...bs[0]! };
  for (const b of bs) { o.x0 = Math.min(o.x0, b.x0); o.y0 = Math.min(o.y0, b.y0); o.x1 = Math.max(o.x1, b.x1); o.y1 = Math.max(o.y1, b.y1); }
  return o;
}
