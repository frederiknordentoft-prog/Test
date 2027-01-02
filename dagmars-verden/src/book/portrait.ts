// The picture on the back of the book: a pen draws everybody on one old sheet, those in front first, and last of all Viskeren behind them.
import { drawFull, FULL_VS, Program, Target, Tex, type GL } from '../core/gl';
import { clamp, smooth } from '../core/math';
import { PAGE_PIGMENT, PAPER, PIGMENT_COLOR, type RGB } from '../core/palette';
import type { Book, Drawing, InkId, Stroke } from '../core/types';
import { PAPER_GLSL } from '../ink/paper';
import type { InkRenderer, View } from '../ink/renderer';
import { pathLength } from '../ink/strokes';
import { GH, GW, PPT as GRID } from '../rig/grid';
import { cleanLines, silhouette } from '../rig/silhouette';
import { HEAD, viskeren } from './animals/viskeren';
import { Painter, type Glaze } from './glaze';
import { dateLine, extent, GIANT, paceOf, seat, SHEET, signature, type Box } from './group';
import { LINE_K } from './sketch';
import type { Typesetter } from './text';
import { bookTitle, genitive } from './title';

/** Device px to one tern of the sheet, on the book and in the file that is sent. */
const PPT = 84, FILE_W = 2400, STRIPS = 7;
const INK = [0.075, 0.09, 0.14] as [number, number, number];
/** How wide a line is on the sheet of a creature, and never thinner than that here, in tern. */
const MEAN = 0.27, FINEST = 0.05;
const ALL = Object.values(PAGE_PIGMENT);

/** Somebody in it. x, y, k: where its own corner lies and how large its squares are. */
type Item = { lines: readonly Stroke[]; k: number; x: number; y: number; swell: number; box: Box; /** Seconds the pen takes. */ takes: number; who: Drawing | null; tint: RGB; /** Distance to its outline: whoever is drawn later stands behind it. */ cut: Tex | null };
/** The part of the sheet a target shows. */
type Window = { y: number; h: number; ppt: number };

/** What was drawn just now, over or under the line that is being drawn, and never where somebody stands in front. */
const LAY_FS = `in vec2 vUv; out vec4 o; uniform sampler2D uT; uniform sampler2D uTip; uniform sampler2D uMask; uniform sampler2D uGrain; uniform vec4 uPart; uniform float uUnder; uniform float uHasTip; uniform float uShow;
void main(){ vec2 t=vec2(vUv.x,1.0-vUv.y); vec4 c=texture(uT,vec2(t.x,1.0-(uPart.x+vUv.y*uPart.y))); if(uHasTip>0.5){ vec4 p=texture(uTip,t); c=uUnder>0.5?c+p*(1.0-c.a):p+c*(1.0-p.a); }
  if(uShow<1.0){ vec4 g=texture(uGrain,vUv*vec2(1.5,2.1)); c*=smoothstep(0.0,0.30,uShow*1.30-(g.b*0.55+g.r*0.35+0.10*g.a)); } o=c*(1.0-texture(uMask,t).a); }`;
/** An outline from its distances, with a narrow rim of bare paper round it. */
const CUT_VS = `uniform vec4 uAt; out vec2 vT; void main(){ vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1); vT=c; vec2 p=uAt.xy+c*uAt.zw; gl_Position=vec4(p.x*2.0-1.0,1.0-p.y*2.0,0,1); }`;
const CUT_FS = `in vec2 vT; out vec4 o; uniform sampler2D uT; uniform float uRim; void main(){ float d=texture(uT,vT).a-0.5+uRim, w=max(fwidth(d),0.01); o=vec4(0,0,0,smoothstep(-w,w,d)); }`;
/** The colour of its page under somebody, as thin as the violet behind them all: it strays a little from the lines, and comes up through the paper from the feet. */
const TINT_FS = `in vec2 vT; out vec4 o; uniform sampler2D uT; uniform sampler2D uMask; uniform sampler2D uGrain; uniform vec4 uAt; uniform vec4 uPart; uniform vec3 uTint; uniform float uShow; uniform float uSoft;
void main(){ vec2 m=uAt.xy+vT*uAt.zw, p=vec2(m.x*${SHEET.w.toFixed(2)},uPart.x+m.y*uPart.y); vec4 g=texture(uGrain,p*0.11+uPart.z), f=texture(uGrain,p*0.37+0.7), slow=texture(uGrain,p*0.045+uPart.z*1.7);
  float e=texture(uT,vT+uSoft*0.4*(vec2(slow.b,g.b)-0.5)/vec2(${(GW / GRID).toFixed(1)},${(GH / GRID).toFixed(1)})).a-0.5, w=max(0.6*fwidth(e),0.03), cover=smoothstep(-w,w,e+0.10*(f.a-0.5));
  cover*=smoothstep(0.0,0.35,uShow*1.9-0.55*(1.0-vT.y)-g.b)*(1.0-texture(uMask,vec2(m.x,1.0-m.y)).a);
  float d=0.36*(0.72+1.0*(slow.b-0.5)+0.9*(g.b-0.5)+0.5*smoothstep(0.16,0.0,e)+0.3*(0.5-f.r)); vec3 T=exp(log(max(uTint,vec3(0.03)))*max(d,0.03)); float k=min(T.r,min(T.g,T.b)); o=vec4(vec3(0.957,0.933,0.875)*(T-k),1.0-k)*cover; }`;
/** In few tones: a grain as fine as this one would fill most of the file. */
const PAPER_FS = `in vec2 vUv; out vec4 o; uniform sampler2D uGrain; uniform vec4 uPart; ${PAPER_GLSL} void main(){ vec2 p=vec2(vUv.x*${SHEET.w.toFixed(2)},uPart.x+vUv.y*uPart.y); vec3 c=paperSheet(p*1.4,vec2(-0.45,-0.89),0.0,7.0); o=vec4(${`vec3(${PAPER.map((v) => v.toFixed(4)).join(',')})`}*floor(c.g/${PAPER[1].toFixed(4)}*70.0+0.5)/70.0,1); }`;

/** What the pictures are made with. Made once, and kept. */
export class Easel {
  readonly lay: Program; readonly cutter: Program; readonly tinter: Program; readonly paper: Program; readonly painter: Painter;
  constructor(readonly gl: GL, readonly ink: InkRenderer, readonly type: Typesetter) {
    this.lay = new Program(gl, FULL_VS, LAY_FS); this.cutter = new Program(gl, CUT_VS, CUT_FS); this.tinter = new Program(gl, CUT_VS, TINT_FS); this.paper = new Program(gl, FULL_VS, PAPER_FS); this.painter = new Painter(gl, ink.grain);
  }
}

export class Portrait {
  /** What lies on the book, edges included. */
  readonly picture: Target;
  /** Where the pen is on the sheet, whether it touches it, and what is in it. */
  readonly pen = { x: SHEET.w / 2, y: SHEET.floor, down: false, ink: 'ink' as InkId };
  private items: Item[]; private giant: { lines: Stroke[]; washes: Glaze[] };
  private gl: GL; private ink: InkRenderer;
  private plate: Target; private mask: Target; private scratch: Target; private tip: Target; private wash: Target | null = null;
  /** Who is being drawn, for how long, how many of its strokes are finished, and where each of them ends. */
  private at = 0; private t = 0; private done = 0; private ends: number[] = []; private soaked = 0; private written = 0; private dead = false;

  /** What is set in type under them: all of the title, or only what follows a name written by hand. Where it begins, how wide and how large it is, tern. */
  private title = { text: '', x: 0, w: 0, size: 1.22 }; private date: string;

  constructor(private easel: Easel, drawings: readonly Drawing[], book: Book) {
    const gl = (this.gl = easel.gl);
    this.ink = easel.ink;
    const w = Math.round(SHEET.w * PPT), h = Math.round(SHEET.h * PPT), t = () => { const q = new Target(gl, w, h); q.bind([0, 0, 0, 0]); return q; };
    this.picture = new Target(gl, w, h, { mips: true }); this.picture.bind([0, 0, 0, 0]); this.picture.tex.genMips();
    this.plate = t(); this.mask = t(); this.scratch = t(); this.tip = t();
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const who = drawings.filter((d) => d.strokes.some((s) => s.pts.length)), boxes = who.map((d) => extent(d.strokes)), seats = seat(boxes), n = who.length;
    this.date = dateLine(book.ended);
    const place = (lines: readonly Stroke[], k: number, x: number, y: number, b: Box, takes: number, d: Drawing | null, wide: number, like = 1): Item => ({ lines, k, x, y, swell: clamp((wide / (MEAN * k)) ** like, 0.6, 2.4), box: { x0: x + b.x0 * k, y0: y + b.y0 * k, x1: x + b.x1 * k, y1: y + b.y1 * k }, takes, who: d, tint: PIGMENT_COLOR[(d && PAGE_PIGMENT[d.pageId]) ?? ALL[lines.length % ALL.length]!], cut: null });
    // It is one pen that draws them all: large and small come closer to each other than their sizes do.
    const wide = clamp(0.8 * MEAN * (seats.map((s) => s.k).sort((a, b) => a - b)[n >> 1] ?? 1), FINEST, 0.13);
    // Front row first, to and fro. Quicker, the more there are.
    const pace = paceOf(n);
    this.items = who.map((d, i) => place(d.strokes, seats[i]!.k, seats[i]!.x, seats[i]!.y, boxes[i]!, pace * clamp(d.strokes.length / 9, 0.7, 1.5), d, wide, 0.65)).map((it, i) => ({ it, row: seats[i]!.row })).sort((a, b) => a.row - b.row || (a.it.box.x0 - b.it.box.x0) * (a.row % 2 ? -1 : 1)).map(({ it }) => it);
    this.giant = viskeren();
    this.items.push(place(this.giant.lines, GIANT.k / LINE_K, GIANT.x, GIANT.y, extent(this.giant.lines), 3.4, null, 0.053));
    const k = GIANT.k * HEAD.k, { face, coverStrokes: name } = book;
    if (face?.length) this.items.push(place(face, k, GIANT.x + HEAD.x * GIANT.k - 8 * k, GIANT.y + HEAD.y * GIANT.k - 6 * k, extent(face), clamp(face.length * 0.16, 1.2, 3.5), null, MEAN * k));
    // And underneath, as on the cover: in the hand it was written in.
    const wideOf = (text: string) => { const l = easel.type.set(text, 'note', 200); return (l.w - 2 * l.pad) / 200; }, line = SHEET.h - 1.62, { title } = this;
    if (name.some((s) => s.pts.length)) {
      title.text = `${genitive(book.name)} verden`;
      const at = signature(name, wideOf(title.text));
      this.items.push(place(name, at.k, at.x, line + at.y, extent(name), clamp(name.length * 0.3, 1.2, 3), null, 0.11));
      Object.assign(title, at.rest);
    } else { title.text = bookTitle(book.name); const w = wideOf(title.text); title.size = Math.min(1.22, (SHEET.w - 1) / w); title.w = w * title.size; title.x = (SHEET.w - title.w) / 2; }
  }

  /** Everything is there, the words as well. */
  get finished() { return this.written >= 1; }

  /** Work that can be done before anybody is looking: one outline at a time. */
  prepare() { const it = this.items.find((o) => o.who && !o.cut); if (it) this.cut(it); }

  /** The pen goes on. */
  play(dt: number) {
    if (this.finished) return;
    this.prepare();
    const it = this.items[this.at];
    if (!it) {
      this.pen.down = false;
      this.written = Math.min(1, this.written + dt / 2.2); this.soaked = 1;
      const u = this.written, { title } = this;
      this.pen.x = u < 0.6 ? title.x + title.w * smooth(0, 0.55, u) : SHEET.w / 2 + (smooth(0.6, 1, u) - 0.5) * 3.6; this.pen.y = SHEET.h - (u < 0.6 ? 1.75 : 0.72); this.pen.down = true;
      if (u >= 1) this.close(); else this.show(null);
      return;
    }
    if (!it.who) { this.ground(); this.soaked = Math.min(1, this.soaked + dt / 3.2); }
    if (this.t === 0) this.begin(it);
    this.t = Math.min(1, this.t + dt / it.takes);
    this.advance(it, this.t);
    this.show(it);
    if (this.t >= 1) this.end(it);
  }
  /** Without anybody watching: a few at a time, until it is finished. */
  hurry(most: number) {
    for (; most > 0 && this.at < this.items.length; most--) {
      const it = this.items[this.at]!;
      if (!it.who) { this.ground(); this.soaked = 1; }
      if (this.t === 0) this.begin(it);
      this.advance(it, 1); this.end(it);
    }
    if (this.at >= this.items.length && !this.finished) { this.written = 1; this.soaked = 1; this.close(); }
  }

  // ---- one of them ----

  private cut(it: Item): Tex {
    const { sdf } = silhouette(cleanLines(it.who!)), px = new Uint8Array(GW * GH * 4);
    for (let i = 0; i < sdf.length; i++) px[i * 4 + 3] = clamp(127.5 + sdf[i]! * 127.5, 0, 255);
    return (it.cut = new Tex(this.gl, GW, GH, px));
  }
  private ground() {
    if (this.wash) return;
    const { gl, picture: { w, h } } = this;
    this.wash = new Target(gl, w, h);
    this.wash.bind([0, 0, 0, 0]);
    this.easel.painter.paint(this.giant.washes, { ox: -GIANT.x / GIANT.k, oy: -GIANT.y / GIANT.k, ppt: PPT * GIANT.k, w, h }, this.wash);
  }
  private begin(it: Item) {
    let total = 0;
    this.done = 0; this.ends = it.lines.map((s) => (total += pathLength(s.pts) + 1.5));
    this.scratch.bind([0, 0, 0, 0]);
  }
  private view(it: Item, w: Window, width: number): View { const ppt = w.ppt * it.k; return { ox: -it.x / it.k, oy: (w.y - it.y) / it.k, ppt, w: width, h: Math.round(w.h * w.ppt) }; }
  private readonly whole: Window = { y: 0, h: SHEET.h, ppt: PPT };

  private advance(it: Item, u: number) {
    const { ends, scratch, tip, pen } = this, upTo = ends.at(-1)! * u, from = this.done, v = this.view(it, this.whole, scratch.w);
    while (this.done < ends.length && ends[this.done]! <= upTo + 1e-6) this.done++;
    for (let i = from; i < this.done; i += 24) {
      const some = it.lines.slice(i, Math.min(this.done, i + 24));
      scratch.bind();
      this.ink.draw(some.filter((s) => s.tool === 'pen'), v, { swell: it.swell }); this.ink.draw(some.filter((s) => s.tool === 'wash'), v, { order: 'under' });
    }
    const s = it.lines[this.done];
    pen.down = s !== undefined;
    if (!s) return;
    const start = this.done ? ends[this.done - 1]! : 0, k = clamp((upTo - start) / (ends[this.done]! - start), 0, 1), p = s.pts[Math.round(k * (s.pts.length - 1))]!;
    pen.x = it.x + p.x * it.k; pen.y = it.y + p.y * it.k; pen.ink = s.ink;
    tip.bind([0, 0, 0, 0]);
    this.ink.draw([s], v, { progress: k, ...(s.tool === 'pen' ? { swell: it.swell } : {}) });
  }
  /** It stands: into the picture, and from now on in front of the others. */
  private end(it: Item) {
    if (it.who) this.tint(it, this.plate, this.mask, this.whole);
    this.put(this.scratch.tex, this.plate, this.mask);
    if (it.who) this.outline(it, this.mask, this.whole);
    this.at++; this.t = 0;
  }

  // ---- layers ----

  private put(from: Tex, to: Target, mask: Target, o: { under?: boolean; tip?: boolean; show?: number; part?: readonly [number, number] } = {}) {
    const { gl } = this;
    to.bind();
    if (o.under) gl.blendFunc(gl.ONE_MINUS_DST_ALPHA, gl.ONE);
    this.easel.lay.use().set('uT', from).set('uTip', o.tip ? this.tip.tex : from).set('uMask', mask.tex).set('uGrain', this.ink.grain).set('uPart', [...(o.part ?? [0, 1]), 0, 0]).set('uHasTip', o.tip ? 1 : 0).set('uUnder', this.items[this.at]?.lines[this.done]?.tool === 'wash' ? 1 : 0).set('uShow', o.show ?? 1);
    drawFull(gl);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  /** Where its own sheet lies in the window, from above, in parts of that. */
  private spot(it: Item, w: Window) { return [it.x / SHEET.w, (it.y - w.y) / w.h, GW / GRID * it.k / SHEET.w, GH / GRID * it.k / w.h] as const; }
  private tint(it: Item, to: Target, mask: Target, w: Window, show = 1) {
    const { gl } = this, cut = it.cut ?? this.cut(it);
    to.bind();
    this.easel.tinter.use().set('uT', cut).set('uMask', mask.tex).set('uGrain', this.ink.grain).set('uAt', this.spot(it, w)).set('uPart', [w.y, w.h, it.x * 0.37 % 1, 0]).set('uTint', it.tint).set('uShow', show).set('uSoft', clamp(0.35 / it.k, 0.6, 2));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  private outline(it: Item, mask: Target, w: Window) {
    const { gl } = this;
    mask.bind();
    this.easel.cutter.use().set('uT', it.cut ?? this.cut(it)).set('uRim', Math.min(0.4, 0.045 / it.k) / 2).set('uAt', this.spot(it, w));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  /** Together, as it lies there now. */
  private show(now: Item | null) {
    const { picture } = this;
    picture.bind([0, 0, 0, 0]);
    if (this.wash) this.put(this.wash.tex, picture, this.mask, { show: this.soaked });
    this.put(this.plate.tex, picture, this.none);
    if (now?.who) this.tint(now, picture, this.mask, this.whole, smooth(0.35, 1, this.t));
    if (now) this.put(this.scratch.tex, picture, this.mask, { tip: this.pen.down });
    this.words(picture.w, picture.h, this.whole);
    this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, null);
    picture.tex.genMips();
  }
  /** Nobody in front of anything. */
  private get none(): Target { if (!this.empty) { this.empty = new Target(this.gl, 1, 1); this.empty.bind([0, 0, 0, 0]); this.picture.bind(); } return this.empty; }
  private empty: Target | null = null;

  private words(resX: number, resY: number, w: Window) {
    if (!this.written) return;
    const { easel: { type }, title, written: u } = this, res = { resX, resY, dpr: w.ppt / 40 };
    const put = (text: string, size: number, y: number, show: number, left?: number) => { const l = type.set(text, 'note', Math.round(size * w.ppt)); type.draw(l, left === undefined ? SHEET.w / 2 * w.ppt - (l.w / 2 - l.pad) : left * w.ppt, (y - w.y) * w.ppt, INK, res, { show }); };
    this.gl.viewport(0, 0, resX, resY);
    put(title.text, title.size, SHEET.h - 1.62, smooth(0, 0.55, u), title.x);
    put(this.date, 0.82, SHEET.h - 0.6, smooth(0.6, 1, u));
  }
  private close() {
    this.pen.down = false;
    this.show(null);
    for (const t of [this.plate, this.mask, this.scratch, this.tip]) t.dispose();
  }

  // ---- the file ----

  /** The picture alone, on paper of its own, as a PNG. Worked out strip by strip, one for each picture on the screen, so that nothing stops meanwhile. frame: resolves when the next strip may be drawn. */
  async file(name: string, frame: () => Promise<void>): Promise<File | null> {
    const { gl } = this, ppt = FILE_W / SHEET.w, H = Math.round(SHEET.h * ppt), h = Math.ceil(H / STRIPS), c = document.createElement('canvas'), g = c.getContext('2d')!;
    c.width = FILE_W; c.height = H;
    const t = () => new Target(gl, FILE_W, h), plate = t(), mask = t(), scratch = t(), px = new Uint8Array(FILE_W * h * 4), image = new ImageData(FILE_W, h);
    for (let i = 0; i < STRIPS && !this.dead; i++) {
      await frame();
      if (this.dead) break;
      const w: Window = { y: i * h / ppt, h: h / ppt, ppt };
      plate.bind([0, 0, 0, 0]); mask.bind([0, 0, 0, 0]);
      const mine = this.items.filter((it) => it.box.y1 > w.y - 0.3 && it.box.y0 < w.y + w.h + 0.3);
      for (const it of mine) {
        if (it.who) this.tint(it, plate, mask, w);
        scratch.bind([0, 0, 0, 0]);
        this.ink.draw(it.lines, this.view(it, w, FILE_W), { swell: it.swell });
        this.put(scratch.tex, plate, mask);
        if (it.who) this.outline(it, mask, w);
      }
      this.put(this.wash!.tex, plate, mask, { under: true, part: [w.y / SHEET.h, w.h / SHEET.h] });
      plate.bind(); this.words(FILE_W, h, w);
      plate.bind();
      gl.blendFunc(gl.ONE_MINUS_DST_ALPHA, gl.ONE);
      this.easel.paper.use().set('uGrain', this.ink.grain).set('uPart', [w.y, w.h, 0, 0]); drawFull(gl);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.readPixels(0, 0, FILE_W, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      for (let y = 0; y < h; y++) image.data.set(px.subarray((h - 1 - y) * FILE_W * 4, (h - y) * FILE_W * 4), y * FILE_W * 4);
      g.putImageData(image, 0, i * h);
    }
    for (const q of [plate, mask, scratch]) q.dispose();
    if (this.dead) return null;
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/png'));
    c.width = c.height = 0;
    return blob && new File([blob], name, { type: 'image/png' });
  }

  dispose() {
    this.dead = true;
    for (const t of [this.picture, this.plate, this.mask, this.scratch, this.tip, this.wash, this.empty]) t?.dispose();
    for (const it of this.items) it.cut?.dispose();
    for (const it of this.items) this.ink.forget(it.lines);
  }
}
