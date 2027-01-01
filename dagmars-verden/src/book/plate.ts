// A layer of the page. Ink soaks into the paper, and a pen can be at work on it.
import { drawFull, FULL_VS, Program, Target, type GL } from '../core/gl';
import type { Stroke } from '../core/types';
import type { InkRenderer, View } from '../ink/renderer';
import { pathLength } from '../ink/strokes';

export type Res = { resX: number; resY: number; dpr: number };

/** Thick places first. */
const FS = `in vec2 vUv; out vec4 o; uniform sampler2D uT; uniform sampler2D uGrain; uniform vec4 uBox; uniform vec2 uRes; uniform float uShow; uniform float uPpt;
void main(){ vec2 px=vUv*uRes, q=(px-uBox.xy)/uBox.zw; if(q.x<0.0||q.y<0.0||q.x>1.0||q.y>1.0){ o=vec4(0); return; } vec4 c=texture(uT,vec2(q.x,1.0-q.y)); vec4 g=texture(uGrain,px/uPpt/8.0);
  float a=smoothstep(0.0,0.30,uShow*1.30-(g.b*0.55+g.r*0.35+0.10*g.a)); o=c*a; }`;

export class Soak {
  private prog: Program;
  constructor(private gl: GL, private ink: InkRenderer) { this.prog = new Program(gl, FULL_VS, FS); }
  /** Onto the bound picture of the whole spread. x: left edge, device px. show 0..1. */
  put(t: Target, x: number, show: number, res: Res) {
    if (show <= 0) return;
    const { gl } = this;
    gl.viewport(0, 0, res.resX, res.resY);
    this.prog.use().set('uT', t.tex).set('uGrain', this.ink.grain).set('uBox', [x, 0, t.w, t.h]).set('uRes', [res.resX, res.resY]).set('uShow', show).set('uPpt', res.resX / 32);
    gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.floor(x), 0, t.w + 1, t.h);
    drawFull(gl);
    gl.disable(gl.SCISSOR_TEST);
  }
}

/** Milliseconds do not matter to a drawing that draws itself; length does. Short marks still need the pen to land. */
const effort = (s: Stroke) => pathLength(s.pts) * (s.ink === 'graphite' ? 0.25 : 1) + 2.2;

export class Plate {
  readonly target: Target;
  /** Where the pen is, in the units of the strokes. */
  readonly pen = { x: 0, y: 0 };
  private lines: readonly Stroke[] = []; private ends: number[] = []; private views!: readonly [View, View]; private split = 0; private done = 0; private at = 0;
  /** x: where on the spread this layer lies, device px. */
  constructor(gl: GL, private ink: InkRenderer, private x: number, w: number, h: number) { this.target = new Target(gl, w, h); }

  /** Start on a new drawing. view: of the whole spread. then: drawn into it afterwards, in a measure of its own. */
  load(lines: readonly Stroke[], view: View, then: { lines: readonly Stroke[]; view: View } = { lines: [], view }) {
    let total = 0;
    this.lines = [...lines, ...then.lines]; this.split = lines.length; this.views = [view, then.view]; this.done = this.at = 0;
    this.ends = this.lines.map((s) => (total += effort(s)));
    this.target.bind([0, 0, 0, 0]);
  }

  /** Everything finished since last time moves into the texture, so a drawing of a thousand strokes costs a few per frame. u 0..1 of the whole work. */
  advance(u: number) {
    const { lines, ends, target, split } = this, from = this.done;
    this.at = (ends.at(-1) ?? 0) * u;
    while (this.done < lines.length && ends[this.done]! <= this.at + 1e-6) this.done++;
    if (this.done === from) return;
    target.bind();
    for (let i = from, to; i < this.done; i = to) {
      to = Math.min(this.done, i + 24, i < split ? split : Infinity);
      const some = lines.slice(i, to), v = this.views[i < split ? 0 : 1], mine = { ...v, ox: v.ox + this.x / v.ppt, w: target.w };
      this.ink.draw(some.filter((s) => s.tool === 'pen'), mine);
      this.ink.draw(some.filter((s) => s.tool === 'wash'), mine, { order: 'under' });
    }
  }

  /** The stroke that is being drawn right now, straight onto the page. */
  tip(slide = 0) {
    const { done, lines, ends, pen } = this, v = this.views[done < this.split ? 0 : 1], s = lines[done], start = done ? ends[done - 1]! : 0;
    if (!s || this.at <= start) return;
    const k = (this.at - start) / (ends[done]! - start), p = s.pts[Math.round(k * (s.pts.length - 1))]!;
    pen.x = p.x; pen.y = p.y;
    this.ink.draw([s], slide ? { ...v, ox: v.ox - slide / v.ppt } : v, { progress: k });
  }
  dispose() { this.target.dispose(); }
}
