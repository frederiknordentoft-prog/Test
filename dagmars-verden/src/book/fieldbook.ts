// The open naturalist's sketchbook: nature's answer on the left, the player's own creatures on the right.
import type { AudioApi } from '../audio/api';
import type { Frame } from '../core/frame';
import { bindScreen, drawFull, FULL_VS, Program, Target, type GL } from '../core/gl';
import { clamp, damp, smooth } from '../core/math';
import type { RGB } from '../core/palette';
import type { Ptr } from '../core/pointer';
import type { PageId, SolutionTag, Stroke } from '../core/types';
import { PAPER_GLSL } from '../ink/paper';
import type { InkRenderer } from '../ink/renderer';
import { pathLength, strokeWidth } from '../ink/strokes';
import { albatross } from './animals/albatross';
import { giraffe } from './animals/giraffe';
import { kangaroo } from './animals/kangaroo';
import { octopus } from './animals/octopus';
import { FACTS, observe, TAG_WORD, terns, type Entry } from './notes';
import { line, type XY } from './pencil';
import { LINE_K, WASH_K, type Drawn } from './sketch';
import type { Typesetter } from './text';

export type FieldPage = {
  page: PageId;
  /** Kinds of solutions found here so far, in the order they were found. */
  found: readonly SolutionTag[];
  /** Oldest first. The newest is shown. */
  creatures: readonly Entry[];
  /** The animal appears only when the page is restored; fresh: it draws itself now. */
  restored: boolean; fresh: boolean;
};

/** Sketch units: what part of its plane each animal takes up, so that it can be centred on the page. */
const ANIMAL: Record<PageId, { draw: () => Drawn; x: number; y: number; w: number; h: number }> = {
  shore: { draw: giraffe, x: 4, y: 0.5, w: 35, h: 44 }, chasm: { draw: kangaroo, x: -3.5, y: 0, w: 48, h: 42 },
  crevice: { draw: octopus, x: 2, y: 1.2, w: 43, h: 42 }, gale: { draw: albatross, x: -1, y: -0.5, w: 54, h: 42 },
};
const DRAW_S = 6.5, WASH_S = 2.2;
const INK: RGB = [0.075, 0.09, 0.14], LEAD: RGB = [0.30, 0.31, 0.35];

const PAGE_FS = `in vec2 vUv; out vec4 o; uniform sampler2D uGrain; uniform vec2 uRes; uniform float uPpt; ${PAPER_GLSL}
void main(){ vec2 p=vUv*uRes/uPpt, half_=uRes/uPpt*0.5; float x=p.x-half_.x, s=abs(x), side=sign(x); vec3 c=paperSheet(p,vec2(-0.45,-0.89),0.0,side<0.0?1.0:4.0);
  // Old paper: browner towards the edges, a few damp spots, the ghost of the drawing on the other side of the leaf.
  float e=min(half_.x-s,min(p.y,half_.y*2.0-p.y)); vec4 b=pg(p*0.22+side); c*=mix(vec3(0.925,0.880,0.800),vec3(1),smoothstep(0.0,2.6,e+1.5*(b.b-0.4))); c=mix(c,c*vec3(0.94,0.89,0.80),smoothstep(0.60,0.92,pg(p*0.16+vec2(5.0,1.0)).b)*0.4);
  // The leaves dive into the gutter; the lamp stands to the left, so the right page turns towards it.
  float dip=exp(-s*0.80); c*=side<0.0?1.0-0.42*dip-0.08*exp(-s*0.25):1.0-0.34*dip*exp(-s*1.2)+0.055*exp(-pow(s-1.9,2.0)*0.6); c*=1.0-0.85*exp(-s*13.0);
  // The edges of the leaves beneath.
  float w=0.34+0.05*pg(vec2(p.y*0.1,1.0)).b, k=half_.x-s; if(k<w){ float q=k/w*5.0, f=fract(q); c=vec3(0.80,0.735,0.62)*(0.72+0.26*f)*(0.92+0.16*pg(vec2(p.y*0.8,floor(q)*3.1)).a); c*=0.80+0.20*smoothstep(0.0,0.5,k/w); } else c*=1.0-0.20*exp(-(k-w)*9.0);
  vec2 v=(vUv-vec2(0.44,0.42))*vec2(0.9,1.0); c*=1.045-0.30*dot(v,v); o=vec4(c,1); }`;

/** A layer of ink that soaks in: thick places first. */
const LAYER_FS = `in vec2 vUv; out vec4 o; uniform sampler2D uT; uniform sampler2D uGrain; uniform vec4 uBox; uniform vec2 uRes; uniform float uShow; uniform float uPpt;
void main(){ vec2 px=vUv*uRes, q=(px-uBox.xy)/uBox.zw; if(q.x<0.0||q.y<0.0||q.x>1.0||q.y>1.0){ o=vec4(0); return; } vec4 c=texture(uT,vec2(q.x,1.0-q.y)); vec4 g=texture(uGrain,px/uPpt/8.0);
  float a=smoothstep(0.0,0.30,uShow*1.30-(g.b*0.55+g.r*0.35+0.10*g.a)); o=c*a; }`;

/** Milliseconds do not matter to a drawing that draws itself; length does. Short marks still need the pen to land. */
const effort = (s: Stroke) => pathLength(s.pts) * (s.ink === 'graphite' ? 0.25 : 1) + 2.2;

type Plate = { target: Target; lines: Stroke[]; ends: number[]; total: number; done: number };
type Card = { target: Target; index: number; show: number };

export class FieldBook {
  /** The player is finished with the book. */
  onClose: () => void = () => {};
  private bg: Program; private layer: Program;
  private page: FieldPage | null = null;
  private drawn: Drawn | null = null;
  private plate: Plate | null = null; private washes: Target | null = null;
  private card: Card | null = null; private leaving: Card | null = null;
  private index = 0; private t = 0; private drag = 0; private pull = 0;
  private touch: { id: number; x: number; y: number; right: boolean } | null = null;
  private res = { resX: 0, resY: 0, dpr: 1 }; private marks: Stroke[] = [];

  constructor(private gl: GL, private ink: InkRenderer, private type: Typesetter, private audio: AudioApi) {
    this.bg = new Program(gl, FULL_VS, PAGE_FS); this.layer = new Program(gl, FULL_VS, LAYER_FS);
  }

  open(p: FieldPage) {
    this.close();
    this.page = p; this.index = p.creatures.length - 1;
    this.drawn = p.restored ? ANIMAL[p.page].draw() : null;
    this.t = p.restored && !p.fresh ? DRAW_S + WASH_S : 0;
    this.marks = marks(p.found);
  }
  /** Give the textures back. */
  close() {
    this.plate?.target.dispose(); this.washes?.dispose(); this.card?.target.dispose(); this.leaving?.target.dispose();
    this.plate = this.washes = this.card = this.leaving = null; this.page = null; this.drawn = null; this.res.resX = 0; this.touch = null; this.drag = this.pull = 0;
  }
  get isOpen() { return this.page !== null; }
  /** The animal is complete. */
  get settled() { return !this.drawn || this.t >= DRAW_S + WASH_S; }

  update(dt: number) {
    if (!this.page) return;
    const before = this.t;
    if (this.drawn) this.t = Math.min(DRAW_S + WASH_S, this.t + dt);
    if (this.drawn && before < DRAW_S) { if (this.t < DRAW_S) this.audio.penMove(9, 0.25); else this.audio.penStop(); if (before === 0) this.audio.penStart('ink', false); }
    if (this.card) this.card.show = Math.min(1, this.card.show + dt / 0.9);
    if (this.leaving && (this.leaving.show -= dt / 0.45) <= 0) { this.leaving.target.dispose(); this.leaving = null; }
    this.pull = damp(this.pull, this.drag, 16, dt);
  }

  // ---- hands ----

  down(p: Ptr) { if (!this.touch) this.touch = { id: p.id, x: p.x, y: p.y, right: p.x > this.res.resX / this.res.dpr / 2 }; }
  move(p: Ptr) { if (this.touch?.id === p.id && this.touch.right) this.drag = clamp((p.x - this.touch.x) * 0.35, -60, 60); }
  up(p: Ptr, cancelled: boolean) {
    const t = this.touch;
    if (t?.id !== p.id) return;
    this.touch = null; this.drag = 0;
    const dx = p.x - t.x;
    if (cancelled || !this.page) return;
    if (Math.abs(dx) > 40) { if (t.right) this.leaf(dx < 0 ? 1 : -1); return; }
    if (Math.abs(p.y - t.y) > 30) return;
    if (!this.settled) { this.t = DRAW_S + WASH_S; this.audio.penStop(); return; }
    this.onClose();
  }
  private leaf(step: number) {
    const n = this.page!.creatures.length, i = clamp(this.index + step, 0, n - 1);
    if (i === this.index) return;
    this.index = i;
    this.audio.play('paperTap');
  }

  // ---- picture ----

  draw(f: Frame, into: Target | null = null) {
    const { gl, page } = this;
    if (!page) return;
    if (this.res.resX !== f.resX || this.res.resY !== f.resY) this.resize(f);
    this.advance();
    if (this.card?.index !== this.index && this.index >= 0) this.turnCard();
    if (into) into.bind(); else bindScreen(gl);
    this.bg.use().set('uGrain', this.ink.grain).set('uRes', [f.resX, f.resY]).set('uPpt', f.resX / 32); drawFull(gl);
    const u = this.unit;
    if (this.plate && this.washes) {
      this.put(this.washes, 0, 0, smooth(DRAW_S - 0.6, DRAW_S + WASH_S, this.t));
      this.put(this.plate.target, 0, 0, 1);
      this.penTip();
    }
    if (into) into.bind(); else gl.viewport(0, 0, f.resX, f.resY);
    this.ink.draw(this.marks, { ox: 0, oy: 0, ppt: u * FINE, w: f.resX, h: f.resY });
    this.words(page);
    const slide = this.pull * f.dpr;
    if (this.leaving) this.put(this.leaving.target, f.resX / 2 + slide, 0, Math.max(0, this.leaving.show));
    if (this.card) this.put(this.card.target, f.resX / 2 + slide, 0, this.card.show);
  }

  /** Device px per design px: the layout is made for a spread 1180 wide. */
  private get unit() { return this.res.resX / 1180; }

  private words(p: FieldPage) {
    const { type, res } = this, u = this.unit, H = res.resY / u, at = (x: number, y: number) => [x * u, y * u] as const;
    if (this.drawn) {
      const l = type.set(FACTS[p.page], 'note', Math.round(27 * u), 420 * u, 'center'), [x, y] = at(318, H - 112);
      type.draw(l, x - (l.w / 2 - l.pad), y, INK, res, { show: smooth(DRAW_S * 0.45, DRAW_S * 0.95, this.t) });
    }
    [0, 1, 2].forEach((i) => {
      const tag = p.found[i];
      if (!tag) return;
      const l = type.set(TAG_WORD[tag], 'small', Math.round(20 * u)), [x, y] = at(MARK_X, MARK_Y + i * MARK_STEP + 48);
      type.draw(l, x - (l.w / 2 - l.pad), y, LEAD, res);
    });
  }

  /** The stroke that is being drawn right now, straight onto the page. */
  private penTip() {
    const p = this.plate!, at = this.reach();
    if (p.done >= p.lines.length || at <= 0) return;
    const start = p.done ? p.ends[p.done - 1]! : 0, k = (at - start) / (p.ends[p.done]! - start);
    if (k > 0) this.ink.draw([p.lines[p.done]!], this.animalView(LINE_K), { progress: k });
  }
  private reach() { const t = clamp(this.t / DRAW_S, 0, 1); return this.plate!.total * (0.55 * t + 0.45 * t * t); }

  /** Everything finished since last frame moves into the plate, so a drawing of a thousand strokes costs a few per frame. */
  private advance() {
    const p = this.plate;
    if (!p || p.done >= p.lines.length) return;
    const at = this.reach(), from = p.done;
    while (p.done < p.lines.length && p.ends[p.done]! <= at + 1e-6) p.done++;
    if (p.done === from) return;
    p.target.bind();
    for (let i = from; i < p.done; i += 24) this.ink.draw(p.lines.slice(i, Math.min(p.done, i + 24)), this.animalView(LINE_K));
  }

  private animalView(k: number) {
    const a = ANIMAL[this.page!.page], u = this.unit, H = this.res.resY / u, size = Math.min(456 / a.w, (H - 215) / a.h) * u, cx = 320 * u, cy = (46 + (H - 215) / 2) * u;
    return { ox: (a.x + a.w / 2 - cx / size) * k, oy: (a.y + a.h / 2 - cy / size) * k, ppt: size / k, w: Math.round(this.res.resX / 2), h: this.res.resY };
  }

  private resize(f: Frame) {
    Object.assign(this.res, { resX: f.resX, resY: f.resY, dpr: f.dpr });
    const { gl } = this, w = Math.round(f.resX / 2), h = f.resY;
    this.type.clear();
    this.plate?.target.dispose(); this.washes?.dispose(); this.plate = this.washes = null;
    this.card?.target.dispose(); this.leaving?.target.dispose(); this.card = this.leaving = null;
    if (!this.drawn) return;
    let total = 0;
    const ends = this.drawn.lines.map((s) => (total += effort(s)));
    this.plate = { target: new Target(gl, w, h), lines: this.drawn.lines, ends, total, done: 0 };
    this.plate.target.bind([0, 0, 0, 0]);
    this.washes = new Target(gl, w, h);
    this.washes.bind([0, 0, 0, 0]);
    this.ink.draw(this.drawn.washes, this.animalView(1 / WASH_K));
  }

  private turnCard() {
    this.leaving?.target.dispose();
    const first = !this.card && !this.leaving;
    this.leaving = this.card;
    const target = new Target(this.gl, Math.round(this.res.resX / 2), this.res.resY);
    this.card = { target, index: this.index, show: first ? 1 : 0 };
    target.bind([0, 0, 0, 0]);
    this.creature(this.page!.creatures[this.index]!, target);
  }

  /** One creature as it was drawn, measured. Coordinates: design px on the right page. */
  private creature(e: Entry, target: Target) {
    const u = this.unit, W = 590, H = this.res.resY / u, b = extent(e.drawing.strokes), w = Math.max(1, b.x1 - b.x0), h = Math.max(1, b.y1 - b.y0);
    const k = Math.min(356 / w, (H - 380) / h, 40), cx = W / 2 - 22, floor = 90 + (H - 380) / 2 + h * k / 2 + 20, x0 = cx - w * k / 2, x1 = cx + w * k / 2, y0 = floor - h * k;
    const res = { resX: target.w, resY: target.h, dpr: this.res.dpr }, size = { w: target.w, h: target.h };
    this.ink.draw(e.drawing.strokes, { ox: b.x0 - x0 / k, oy: b.y0 - y0 / k, ppt: k * u, ...size });
    const rules = [...measure([x0, floor + 34], [x1, floor + 34], 1), ...measure([x1 + 32, y0], [x1 + 32, floor], 2)], legs = e.rig.limbs.filter((l) => l.kind === 'leg').sort((p, q) => p.tip.x - q.tip.x);
    const leg = legs[0], to = (p: { x: number; y: number }): XY => [x0 + (p.x - b.x0) * k, y0 + (p.y - b.y0) * k];
    if (leg && leg.length * k > 45) { const r = to(leg.root), t = to(leg.tip), out = Math.min(r[0], t[0]) - 24; rules.push(...measure([out, r[1]], [out, t[1]], 3)); }
    this.ink.draw(rules, { ox: 0, oy: 0, ppt: u * FINE, ...size });
    this.gl.viewport(0, 0, target.w, target.h);
    const { type } = this, label = (t: string, x: number, y: number, right = false) => { const l = type.set(t, 'note', Math.round(22 * u)); type.draw(l, right ? x * u : x * u - (l.w / 2 - l.pad), y * u, LEAD, res, { turn: -0.02 }); };
    label(terns(e.rig.bounds.w), cx, floor + 64); label(terns(e.rig.bounds.h), x1 + 44, (y0 + floor) / 2 + 7, true);
    label(`Nr. ${this.page!.creatures.indexOf(e) + 1}`, W - 84, 62);
    const note = type.set(observe(e), 'note', Math.round(28 * u), 430 * u, 'center');
    type.draw(note, cx * u - (note.w / 2 - note.pad), (H - 122) * u, INK, res);
  }

  private put(t: Target, x: number, y: number, show: number) {
    if (show <= 0) return;
    this.layer.use().set('uT', t.tex).set('uGrain', this.ink.grain).set('uBox', [x, y, t.w, t.h]).set('uRes', [this.res.resX, this.res.resY]).set('uShow', show).set('uPpt', this.res.resX / 32);
    drawFull(this.gl);
  }
}

/** Pencil lines are given in design px and drawn with a much finer point: one pencil unit is this many px. */
const FINE = 9;
const fine = (pts: readonly XY[], p: number | readonly number[], seed: number) => line(pts.map(([x, y]) => [x / FINE, y / FINE] as const), { p, seed, shake: 0.02 });

/** A dimension line with its two ticks. */
function measure(a: XY, b: XY, seed: number): Stroke[] {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l * 7, ny = dx / l * 7, m: XY = [(a[0] + b[0]) / 2 + nx * 0.12, (a[1] + b[1]) / 2 + ny * 0.12];
  const tick = (q: XY, s: number) => fine([[q[0] - nx, q[1] - ny], [q[0], q[1]], [q[0] + nx, q[1] + ny]], 0.02, s);
  return [fine([a, m, b], [0.03, 0, 0.03], seed), tick(a, seed + 10), tick(b, seed + 20)];
}

const MARK_X = 58, MARK_Y = 74, MARK_STEP = 92;
/** Three small places in the margin. Each found kind of solution fills one; the rest wait as faint rings. */
function marks(found: readonly SolutionTag[]): Stroke[] {
  return [0, 1, 2].flatMap((i) => {
    const y = MARK_Y + i * MARK_STEP, tag = found[i], at = (pts: XY[], p: number | number[], s: number) => fine(pts.map(([a, b]) => [MARK_X + a, y + b] as const), p, s + i * 40);
    if (!tag) return Array.from({ length: 9 }, (_, k) => { const a = k / 9 * 6.283 + 0.3; return at([0, 0.2, 0.4].map((d): XY => [Math.cos(a + d) * 21, Math.sin(a + d) * 20]), 0, k); });
    const ring = Array.from({ length: 15 }, (_, k): XY => { const a = -1.9 + k / 14 * 6.7; return [Math.cos(a) * (22 + k * 0.12), Math.sin(a) * (21 - k * 0.08)]; });
    return [at(ring, [0.16, 0.05, 0.12], 11), ...PICTURE[tag].map((l, k) => at(l, [0.24, 0.32, 0.12], 20 + k))];
  });
}
const PICTURE: Record<SolutionTag, XY[][]> = {
  over: [[[-15, 9], [-5, 9]], [[5, 9], [15, 9]], [[-12, 3], [-7, -8], [0, -12], [7, -8], [11, 1]], [[6, -2], [11, 2], [14, -4]]],
  under: [[[-14, -3], [0, -4], [14, -3]], [[-13, 1], [-7, 8], [0, 11], [7, 8], [12, 0]], [[7, 1], [12, 0], [14, 6]]],
  through: [[[-1, -14], [0, -9], [-1, -5]], [[-1, 5], [0, 9], [-1, 14]], [[-14, 0], [0, 0.6], [13, 0]], [[8, -4], [13, 0], [8, 4]]],
  heavy: [[[-13, 11], [0, 12], [13, 11]], [[-8, 9], [-6, -3], [6, -3], [8, 9]], [[-3, -4], [-3, -9], [3, -9], [3, -4]], [[-4, 1], [4, 0]], [[-5, 4], [5, 3]]],
  light: [[[-11, 12], [-4, 4], [4, -4], [11, -12]], [[-4, 4], [-7, -3], [-1, -10], [11, -12], [9, -1], [3, 5], [-4, 4]], [[0, 0], [-3, -4]], [[4, -4], [7, -2]]],
  together: [[[-8, -7], [-14, -1], [-10, 6], [-3, 5], [-1, -2], [-7, -7]], [[7, -7], [1, -1], [4, 6], [11, 6], [14, -1], [8, -7]], [[-15, 12], [0, 13], [15, 12]]],
};

function extent(strokes: readonly Stroke[]) {
  const b = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 };
  for (const s of strokes) for (const p of s.pts) { const r = strokeWidth(s.tool, p.p) / 2; b.x0 = Math.min(b.x0, p.x - r); b.x1 = Math.max(b.x1, p.x + r); b.y0 = Math.min(b.y0, p.y - r); b.y1 = Math.max(b.y1, p.y + r); }
  return b.x0 < b.x1 ? b : { x0: 0, y0: 0, x1: 1, y1: 1 };
}
