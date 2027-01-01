// The open naturalist's sketchbook: the player's own creature on the right gets the show, nature's answer is a side note on the left.
import type { AudioApi } from '../audio/api';
import type { Frame } from '../core/frame';
import { bindScreen, drawFull, FULL_VS, Program, Target, type GL } from '../core/gl';
import { clamp, damp, smooth } from '../core/math';
import { PAGE_ORDER, type RGB } from '../core/palette';
import type { Ptr } from '../core/pointer';
import type { PageId, SolutionTag, Stroke } from '../core/types';
import { COPY_FS, PAPER_GLSL } from '../ink/paper';
import type { InkRenderer, View } from '../ink/renderer';
import { albatross } from './animals/albatross';
import { anglerfish } from './animals/anglerfish';
import { elephant } from './animals/elephant';
import { gecko } from './animals/gecko';
import { giraffe } from './animals/giraffe';
import { kangaroo } from './animals/kangaroo';
import { lizard } from './animals/lizard';
import { octopus } from './animals/octopus';
import { otter } from './animals/otter';
import { owl } from './animals/owl';
import { strider } from './animals/strider';
import { HEAD, viskeren } from './animals/viskeren';
import { whale } from './animals/whale';
import { Painter, TINT } from './glaze';
import { FACTS, TAG_WORD, type Entry } from './notes';
import type { XY } from './pencil';
import { Plate, Soak } from './plate';
import { LINE_K, type Drawn } from './sketch';
import { FINE, fine, INK, LEAD, Specimen, TOLD, type Layout, type Tools } from './specimen';
import type { Typesetter } from './text';

export type FieldPage = {
  page: PageId;
  /** Kinds of solutions found here so far, in the order they were found. */
  found: readonly SolutionTag[];
  /** Oldest first. The newest is shown. */
  creatures: readonly Entry[];
  /** So many came before them and are not in the list. */
  before?: number;
  /** The animal appears only when the page is restored; fresh: it draws itself now. */
  restored: boolean; fresh: boolean;
  /** What Viskeren got for a face, in sheet coordinates. Only its own page shows it. */
  face?: readonly Stroke[];
};

/** Sketch units: what part of its plane each animal takes up, and the height of the ground it stands on. */
const ANIMAL: Record<PageId, { draw: () => Drawn; x: number; w: number; h: number; ground: number; tint: RGB }> = {
  shore: { draw: giraffe, x: 4, w: 35, h: 44, ground: 43.4, tint: TINT.coral }, chasm: { draw: kangaroo, x: -3.5, w: 48, h: 42, ground: 41.2, tint: TINT.sea },
  crevice: { draw: octopus, x: 2, w: 43, h: 42, ground: 39.6, tint: TINT.sand }, gale: { draw: albatross, x: -1, w: 54, h: 42, ground: 40.6, tint: TINT.dusk },
  pond: { draw: otter, x: 1.5, w: 45, h: 32, ground: 32.0, tint: TINT.fir }, lever: { draw: elephant, x: 1.5, w: 45, h: 42, ground: 42.2, tint: TINT.russet },
  trunk: { draw: gecko, x: 8, w: 32, h: 47, ground: 45.0, tint: TINT.moss }, sleeper: { draw: owl, x: 4, w: 48, h: 41, ground: 40.6, tint: TINT.slate },
  dark: { draw: anglerfish, x: 1, w: 53, h: 43, ground: 43.0, tint: TINT.glow }, deep: { draw: whale, x: 5, w: 46, h: 52, ground: 51.0, tint: TINT.sea },
  thread: { draw: strider, x: 2.5, w: 51, h: 46, ground: 46.0, tint: TINT.slate }, hand: { draw: lizard, x: 3, w: 46, h: 35, ground: 41.0, tint: TINT.rose },
  white: { draw: viskeren, x: 1, w: 44, h: 44, ground: 43.6, tint: TINT.mist },
};
/** Of the room it could have had. It is not what the page is about, except for the last one. */
const MODEST = 0.74, ITS_OWN = 0.82, LEFT_MIDDLE = 300;
/** Seconds. The animal waits until everything has been said about the creature. */
const DRAW = 4.5, DRAWN = 7.6, END = 8.8;

const PAGE_FS = `in vec2 vUv; out vec4 o; uniform sampler2D uGrain; uniform vec2 uRes; uniform float uPpt; uniform float uAt; ${PAPER_GLSL}
void main(){ vec2 p=vUv*uRes/uPpt, half_=uRes/uPpt*0.5; float x=p.x-half_.x, s=abs(x), side=sign(x); vec3 c=paperSheet(p,vec2(-0.45,-0.89),0.0,side<0.0?1.0:4.0);
  // Old paper: browner towards the edges, a few damp spots, the ghost of the drawing on the other side of the leaf.
  float e=min(half_.x-s,min(p.y,half_.y*2.0-p.y)); vec4 b=pg(p*0.22+side); c*=mix(vec3(0.925,0.880,0.800),vec3(1),smoothstep(0.0,2.6,e+1.5*(b.b-0.4))); c=mix(c,c*vec3(0.94,0.89,0.80),smoothstep(0.60,0.92,pg(p*0.16+vec2(5.0,1.0)).b)*0.4);
  // The leaves dive into the gutter; the lamp stands to the left, so the right page turns towards it.
  float dip=exp(-s*0.80); c*=side<0.0?1.0-0.42*dip-0.08*exp(-s*0.25):1.0-0.34*dip*exp(-s*1.2)+0.055*exp(-pow(s-1.9,2.0)*0.6); c*=1.0-0.85*exp(-s*13.0);
  // The edges of the leaves beneath: read ones to the left, the rest of the book to the right.
  float w=0.34*(side<0.0?0.45+1.1*uAt:1.55-1.1*uAt)+0.05*pg(vec2(p.y*0.1,1.0)).b, k=half_.x-s; if(k<w){ float q=k*14.7, f=fract(q); c=vec3(0.80,0.735,0.62)*(0.72+0.26*f)*(0.92+0.16*pg(vec2(p.y*0.8,floor(q)*3.1)).a); c*=0.80+0.20*smoothstep(0.0,0.5,k/w); } else c*=1.0-0.20*exp(-(k-w)*9.0);
  vec2 v=(vUv-vec2(0.44,0.42))*vec2(0.9,1.0); c*=1.045-0.30*dot(v,v); o=vec4(c,1); }`;

/** Where the sheet lies over the head of Viskeren, when one sketch unit is that large. */
export const faceView = (v: View): View => ({ ...v, ox: 8 - (HEAD.x - v.ox) / HEAD.k, oy: 6 - (HEAD.y - v.oy) / HEAD.k, ppt: v.ppt * HEAD.k });

/** Another creature is leafed to: the whole page as one picture, on its way in or out. */
type Leaf = { flat: Target; show: number };

export class FieldBook {
  /** The player is finished with the book. */
  onClose: () => void = () => {};
  private bg: Program; private copy: Program; private tools: Tools;
  private page: FieldPage | null = null;
  private drawn: Drawn | null = null;
  private base: Target | null = null; private plate: Plate | null = null; private washes: Target | null = null;
  private mine: Specimen | null = null; private coming: Leaf | null = null; private leaving: Leaf | null = null;
  private index = 0; private shown = -1; private t = 0; private penDown = false; private drag = 0; private pull = 0;
  private touch: { id: number; x: number; y: number; right: boolean } | null = null;
  private at: Layout = { resX: 0, resY: 0, dpr: 1, u: 1, H: 820, ground: 570 }; private marks: Stroke[] = [];

  constructor(private gl: GL, private ink: InkRenderer, private type: Typesetter, private audio: AudioApi) {
    this.bg = new Program(gl, FULL_VS, PAGE_FS); this.copy = new Program(gl, FULL_VS, COPY_FS);
    this.tools = { gl, ink, type, painter: new Painter(gl, ink.grain), soak: new Soak(gl, ink) };
  }

  open(p: FieldPage) {
    this.close();
    this.page = p; this.index = p.creatures.length - 1; this.shown = -1; this.t = 0;
    this.drawn = p.restored ? ANIMAL[p.page].draw() : null;
  }
  /** Give the textures back. */
  close() {
    this.lift();
    if (this.drawn) this.ink.forget(this.drawn.lines);
    this.release();
    this.page = null; this.drawn = null; this.at.resX = 0; this.touch = null; this.drag = this.pull = 0;
  }
  private release() {
    this.base?.dispose(); this.plate?.dispose(); this.washes?.dispose(); this.mine?.dispose(); this.coming?.flat.dispose(); this.leaving?.flat.dispose();
    this.ink.forget(this.marks);
    this.base = this.plate = this.washes = this.mine = this.coming = this.leaving = null;
  }
  get isOpen() { return this.page !== null; }
  /** Everything there is to see has been drawn. */
  get settled() { return this.t >= this.end; }
  /** Only the first visit draws the animal: later it is already there. */
  private get draws() { return this.drawn !== null && this.page!.fresh; }
  private get end() { return this.draws ? END : TOLD; }

  update(dt: number) {
    if (!this.page) return;
    this.t += dt;
    const { t } = this, animal = this.draws && t > DRAW && t < DRAWN;
    if (animal || Specimen.drawing(t)) {
      if (!this.penDown) { this.penDown = true; this.audio.penStart(animal ? 'ink' : 'graphite', false); }
      this.audio.penMove(9, 0.25);
    } else this.lift();
    if (this.coming && (this.coming.show += dt / 0.9) >= 1) { this.coming.flat.dispose(); this.coming = null; }
    if (this.leaving && (this.leaving.show -= dt / 0.45) <= 0) { this.leaving.flat.dispose(); this.leaving = null; }
    this.mine?.update(dt, t, animal);
    this.pull = damp(this.pull, this.drag, 16, dt);
  }
  private lift() { if (this.penDown) { this.penDown = false; this.audio.penStop(); } }

  // ---- hands ----

  down(p: Ptr) { if (!this.touch) this.touch = { id: p.id, x: p.x, y: p.y, right: p.x > this.at.resX / this.at.dpr / 2 }; }
  move(p: Ptr) { if (this.touch?.id === p.id && this.touch.right) this.drag = clamp((p.x - this.touch.x) * 0.35, -60, 60); }
  up(p: Ptr, cancelled: boolean) {
    const t = this.touch;
    if (t?.id !== p.id) return;
    this.touch = null; this.drag = 0;
    const dx = p.x - t.x;
    if (cancelled || !this.page) return;
    if (Math.abs(dx) > 40) { if (t.right) this.leaf(dx < 0 ? 1 : -1); return; }
    if (Math.abs(p.y - t.y) > 30) return;
    if (!this.settled) { this.t = this.end; return; }
    this.onClose();
  }
  private leaf(step: number) {
    const n = this.page!.creatures.length, i = clamp(this.index + step, 0, n - 1);
    if (i === this.index) return;
    this.index = i; this.t = Math.max(this.t, this.draws ? DRAW : TOLD);
    this.audio.play('paperTap');
  }

  // ---- picture ----

  draw(f: Frame, into: Target | null = null) {
    const { gl, page, at } = this;
    if (!page) return;
    if (at.resX !== f.resX || at.resY !== f.resY) this.resize(f);
    if (this.shown !== this.index) this.take();
    const t = this.draws ? this.t : END;
    this.plate?.advance(this.reach(t));
    if (into) into.bind(); else bindScreen(gl);
    this.copy.use().set('uT', this.base!.tex); drawFull(gl);
    const { soak } = this.tools;
    if (this.plate && this.washes) {
      soak.put(this.washes, 0, smooth(DRAWN - 0.5, END, t), at);
      soak.put(this.plate.target, 0, 1, at);
      this.plate.tip();
      gl.viewport(0, 0, at.resX, at.resY);
      this.fact(page.page, t);
    }
    const slide = this.pull * f.dpr;
    if (this.leaving) soak.put(this.leaving.flat, slide, this.leaving.show, at);
    if (this.coming) soak.put(this.coming.flat, slide, this.coming.show, at); else this.mine?.draw(this.t, slide);
  }
  private reach(t: number) { const u = clamp((t - DRAW) / (DRAWN - DRAW), 0, 1); return 0.55 * u + 0.45 * u * u; }

  private fact(page: PageId, t: number) {
    const { type } = this.tools, { u, ground } = this.at, l = type.set(FACTS[page], 'note', Math.round(24 * u), 380 * u, 'center');
    type.draw(l, LEFT_MIDDLE * u - (l.w / 2 - l.pad), (ground + 66) * u, INK, this.at, { show: smooth(DRAWN - 1.4, END, t) });
  }

  private animalView(k: number) {
    const a = ANIMAL[this.page!.page], { u, H, ground, resX, resY } = this.at, size = Math.min(456 / a.w, (H - 215) / a.h) * (this.page!.page === 'white' ? ITS_OWN : MODEST);
    return { ox: (a.x + a.w / 2 - LEFT_MIDDLE / size) * k, oy: (a.ground - ground / size) * k, ppt: size * u / k, w: resX, h: resY };
  }

  /** The layout is made for a spread 1180 wide. */
  private resize(f: Frame) {
    const { gl, at } = this, page = this.page!, u = f.resX / 1180, H = f.resY / u, w = f.resX >> 1;
    Object.assign(at, { resX: f.resX, resY: f.resY, dpr: f.dpr, u, H, ground: H - 268 });
    this.type.clear();
    this.release();
    this.shown = -1;
    // The empty spread never changes while it is open: paper and notes at the foot are worked out once.
    this.base = new Target(gl, f.resX, f.resY);
    this.base.bind();
    this.bg.use().set('uGrain', this.ink.grain).set('uRes', [f.resX, f.resY]).set('uPpt', f.resX / 32).set('uAt', PAGE_ORDER.indexOf(page.page) / (PAGE_ORDER.length - 1)); drawFull(gl);
    const room = places(page.page, page.found);
    this.marks = marks(page.found, room, H);
    this.ink.draw(this.marks, { ox: 0, oy: 0, ppt: u * FINE, w: f.resX, h: f.resY });
    page.found.forEach((tag, i) => {
      const l = this.type.set(TAG_WORD[tag], 'note', Math.round(21 * u));
      this.type.draw(l, markX(i, room) * u - (l.w / 2 - l.pad), (H - 42) * u, LEAD, at, { turn: -0.02 });
    });
    if (!this.drawn) return;
    this.plate = new Plate(gl, this.ink, 0, w, f.resY);
    const on = this.animalView(1);
    this.plate.load(this.drawn.lines, this.animalView(LINE_K), page.page === 'white' && page.face ? { lines: page.face, view: faceView(on) } : undefined);
    this.washes = new Target(gl, w, f.resY);
    this.washes.bind([0, 0, 0, 0]);
    this.tools.painter.paint(this.drawn.washes, { ...this.animalView(1), w }, this.washes);
  }

  /** Put the creature that is wanted on the right page. The first one is drawn there; when leafing they come and go whole. */
  private take() {
    const { page, index, mine, gl, at } = this, e = page!.creatures[index];
    this.shown = index;
    if (!e) return;
    const picture = (s: Specimen): Leaf => { const flat = new Target(gl, at.resX, at.resY); flat.bind([0, 0, 0, 0]); s.draw(TOLD); return { flat, show: 1 }; };
    this.leaving?.flat.dispose(); this.coming?.flat.dispose();
    this.leaving = this.coming = null;
    if (mine) { this.leaving = picture(mine); mine.dispose(); }
    this.mine = new Specimen(this.tools, e, (page!.before ?? 0) + index + 1, at, ANIMAL[page!.page].tint);
    if (mine) { this.mine.update(1 / 60, TOLD, false); this.coming = { ...picture(this.mine), show: 0 }; }
  }
}

const MARK_STEP = 104;
/** Room for three; a page that knows a fourth way makes room for it, and the first and the last page only know one. */
const places = (page: PageId, found: readonly SolutionTag[]) => Math.max(page === 'shore' || page === 'white' ? 1 : 3, found.length), markX = (i: number, room: number) => LEFT_MIDDLE + (i - (room - 1) / 2) * MARK_STEP;
/** Three short pencil lines at the foot of the page. A kind of solution that has been found stands on its line as a small sketch; the others are just lines. */
function marks(found: readonly SolutionTag[], room: number, H: number): Stroke[] {
  return Array.from({ length: room }, (_, i) => i).flatMap((i) => {
    const tag = found[i], x = markX(i, room), y = H - 66, at = (pts: readonly XY[], p: number | number[], s: number) => fine(pts.map(([a, b]) => [x + a, y + b] as const), p, s + i * 40);
    return [at([[-27, 0.6], [0, -0.4], [27, 0.4]], [0, 0.04, 0], 11), ...(tag ? PICTURE[tag].map((l, k) => at(l.map(([a, b]): XY => [a * 0.95, b * 0.95 - 17]), [0.12, 0.20, 0.06], 20 + k)) : [])];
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
