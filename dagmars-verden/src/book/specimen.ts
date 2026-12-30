// One of the player's creatures on a page of its own: drawn again, risen from the paper, measured. Lengths are design px on the spread unless named otherwise.
import { makeFrame } from '../core/frame';
import { Target, type GL } from '../core/gl';
import { clamp, smooth } from '../core/math';
import type { RGB } from '../core/palette';
import { hash, rng } from '../core/rng';
import type { Stroke } from '../core/types';
import { Animator, CreatureView } from '../creature';
import { derivePersonality } from '../creature/personality';
import type { InkRenderer, View } from '../ink/renderer';
import { createBody } from '../sim/body';
import { TINT, type Glaze, type Painter } from './glaze';
import { observe, terns, type Entry } from './notes';
import { line, type XY } from './pencil';
import { Plate, type Res, type Soak } from './plate';
import { curve } from './sketch';
import type { Typesetter } from './text';

export type Tools = { gl: GL; ink: InkRenderer; type: Typesetter; painter: Painter; soak: Soak };
export type Layout = Res & {
  /** Device px per design px, and the height of the spread. */
  u: number; H: number;
  /** The line that everything on both pages stands on. */
  ground: number;
};
export const PAGE = 590;
export const INK: RGB = [0.075, 0.09, 0.14], LEAD: RGB = [0.30, 0.31, 0.35];

/** Seconds since the page lay open: the drawing is finished, it stands up, it is measured, there is something to say about it. */
const START = 0.2, RISE = 1.9, UP = 2.6, RULE = 2.5, RULED = 4.0;
export const TOLD = 4.4;
const MIDDLE = PAGE + 264;
/** Design px per unit of the brush, as on the page opposite. */
const BRUSH = 10;

/** Pencil lines are given in design px and drawn with a much finer point: one pencil unit is this many px. */
export const FINE = 9;
export const fine = (pts: readonly XY[], p: number | readonly number[], seed: number) => line(pts.map(([x, y]) => [x / FINE, y / FINE] as const), { p, seed, shake: 0.02 });

/** A dimension line with its two ticks. */
function measure(a: XY, b: XY, seed: number): Stroke[] {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l * 7, ny = dx / l * 7, m: XY = [(a[0] + b[0]) / 2 + nx * 0.12, (a[1] + b[1]) / 2 + ny * 0.12];
  const tick = (q: XY, s: number) => fine([[q[0] - nx, q[1] - ny], [q[0], q[1]], [q[0] + nx, q[1] + ny]], 0.02, s);
  return [tick(a, seed + 10), fine([a, m, b], [0.03, 0, 0.03], seed), tick(b, seed + 20)];
}

type Rule = { text: string; x: number; y: number; align: 0 | 0.5 | 1; lines: Stroke[] };

export class Specimen {
  private wash: Target; private plate: Plate; private view: CreatureView; private animator: Animator; private frame = makeFrame();
  private rules: Rule[]; private ruling = false; private note: string; private alive: number;
  /** Sheet position s is at left + s.x * k, top + s.y * k. */
  private k: number; private left: number; private top: number;

  constructor(private tools: Tools, private e: Entry, private number: number, private at: Layout, tint: RGB) {
    const { gl, ink } = tools, { u, resX, resY, ground: g } = at, { rig, abilities, drawing } = e;
    const { w, h } = rig.bounds, k = (this.k = Math.min(376 / w, (g - 84) / h, 48));
    this.left = MIDDLE - (rig.min.x + w / 2) * k; this.top = g - rig.origin.y * k;
    const x0 = MIDDLE - w * k / 2, x1 = MIDDLE + w * k / 2, y0 = this.top + rig.min.y * k, y1 = y0 + h * k;
    this.rules = [
      { text: terns(h), x: x1 + 43, y: (y0 + y1) / 2 + 7, align: 0, lines: measure([x1 + 32, y1], [x1 + 32, y0], 2) },
      { text: terns(w), x: MIDDLE, y: g + 74, align: 0.5, lines: measure([x0, g + 44], [x1, g + 44], 1) },
      ...this.legRule(),
    ];
    this.note = observe(e);

    const mid = resX >> 1;
    this.plate = new Plate(gl, ink, mid, resX - mid, resY);
    this.plate.load(drawing.strokes, { ox: -this.left / k, oy: -this.top / k, ppt: k * u, w: resX, h: resY });
    this.wash = new Target(gl, resX - mid, resY);
    this.wash.bind([0, 0, 0, 0]);
    tools.painter.paint(this.washes(tint, x0, x1, y0), { ox: mid / u / BRUSH, oy: 0, ppt: u * BRUSH, w: resX - mid, h: resY }, this.wash);
    ink.draw([fine([[x0 - 34, g + 2], [x0 + w * k * 0.3, g], [x0 + w * k * 0.7, g + 3], [x1 + 14, g + 1]], [0.02, 0.12, 0.05, 0.12, 0.02], 7)], { ...this.pencil(), ox: mid / u / FINE, w: resX - mid });

    this.view = new CreatureView(gl, ink, drawing, rig, { ppt: k * u });
    this.animator = new Animator(rig, abilities, derivePersonality(rig, abilities, drawing));
    const body = createBody(rig, abilities, rig.origin.x, rig.origin.y);
    body.facing = rig.facing;
    this.animator.bind(body, () => rig.origin.y);
    // It stands still for its portrait. One that crawls keeps the wave it was drawn with, or the measures would be wrong.
    this.alive = rig.locomotion === 'slither' ? 0 : 1;
    Object.assign(this.animator.stage, { on: true, x: rig.origin.x, y: rig.origin.y, dir: rig.facing });
    this.view.awake = false; this.view.shade = [0.24, 0.17, 0.20, 0.30];
    // The least quality leaves out the long shadow over the ground, which would fall across the measures: here the shadow is painted.
    Object.assign(this.frame, { quality: 0, resX, resY, dpr: at.dpr, ppt: k * u, camX: (resX / 2 / u - this.left) / k, camY: (resY / 2 / u - this.top) / k, windX: 0 });
  }

  /** The leg in front of all the others, when it says the same as the note does. */
  private legRule(): Rule[] {
    const legs = this.e.rig.limbs.filter((l) => l.kind === 'leg').sort((p, q) => Math.min(p.tip.x, p.root.x) - Math.min(q.tip.x, q.root.x)), leg = legs[0], { k } = this;
    if (!leg) return [];
    const text = terns(legs.reduce((n, l) => n + l.length, 0) / legs.length), high = leg.tip.y - leg.root.y, out = this.left + Math.min(leg.root.x, leg.tip.x) * k - 24;
    if (terns(high) !== text || high * k < 45) return [];
    const from = this.top + leg.root.y * k, to = this.top + leg.tip.y * k;
    return [{ text, x: out - 11, y: (from + to) / 2 + 7, align: 1, lines: measure([out, to], [out, from], 3) }];
  }

  /** Damp paper behind it in the colour of the page, and the shadow under its feet. */
  private washes(tint: RGB, x0: number, x1: number, y0: number): Glaze[] {
    const g = this.at.ground, r = rng(hash(this.e.drawing.id)), cy = (y0 + g) / 2 - 8, rx = (x1 - x0) / 2 + 46, ry = Math.min((g - y0) / 2 + 34, g + 4 - cy);
    const cloud = Array.from({ length: 11 }, (_, i): XY => { const a = i / 11 * 6.283, q = 0.80 + 0.30 * r(); return [(MIDDLE + Math.cos(a) * rx * q) / BRUSH, Math.min(cy + Math.sin(a) * ry * q, g + 2) / BRUSH]; });
    const { contacts, origin } = this.e.rig, from = this.left + (origin.x + contacts[0]!) * this.k - 22, to = this.left + (origin.x + contacts.at(-1)!) * this.k + 58, w = to - from;
    const pool = curve(([[0, 1], [0.25, -5], [0.6, -3], [1, -2], [0.94, 7], [0.55, 11], [0.12, 8]] as const).map(([x, y]): XY => [(from + w * x) / BRUSH, (g + y) / BRUSH]), true);
    return [
      { shapes: [curve(cloud, true)], tint, load: 0.27, wet: 1, loose: 1.5 },
      { shapes: [pool], tint, load: 0.30, wet: 0.7, loose: 0.7 }, { shapes: [pool], tint: TINT.dusk, load: 0.55, wet: 0.7, loose: 0.8 },
    ];
  }
  private pencil(): View { const { u, resX, resY } = this.at; return { ox: 0, oy: 0, ppt: u * FINE, w: resX, h: resY }; }

  /** t: seconds since the page lay open. elsewhere: what is going on across the gutter is worth a look. */
  update(dt: number, t: number, elsewhere: boolean) {
    const { view: v, animator: a, plate: { pen } } = this;
    this.frame.time += dt; this.frame.dt = dt;
    if (t < RISE) return;
    v.gleam = clamp((t - RISE) / 0.6, 0, 1) % 1;
    v.paper = v.volume = smooth(RISE, RISE + 0.45, t); v.sweep = smooth(RISE + 0.1, UP, t); v.shadow = smooth(RISE + 0.2, UP, t);
    a.stage.alive = this.alive * smooth(RISE + 0.2, UP, t);
    if (!v.awake) { v.awake = true; a.mind.blink(2); }
    // It keeps an eye on the pencil, and then on the other one.
    if (t < RULED) a.lookAt((pen.x * FINE - this.left) / this.k, (pen.y * FINE - this.top) / this.k);
    else if (elsewhere) a.lookAt(-40, a.rig.origin.y - 2);
    else if (this.watching) { a.lookAway(); a.mind.lookAtYou(2.2); a.mind.blink(); }
    this.watching = t < RULED || elsewhere;
    a.update(dt, 1);
  }
  private watching = true;

  /** Is the pen on the paper. */
  static drawing(t: number) { return t > START && t < RISE || t > RULE && t < RULED; }

  /** Onto the bound picture of the spread. slide: device px to the side. */
  draw(t: number, slide = 0) {
    const { tools: { soak, gl }, at, plate, rules } = this, x = at.resX - plate.target.w + slide;
    const before = gl.getParameter(gl.FRAMEBUFFER_BINDING) as WebGLFramebuffer | null;
    if (t >= RISE && !this.ruling) { this.ruling = true; plate.load(rules.flatMap((r) => r.lines), this.pencil()); }
    const done = this.ruling ? clamp((t - RULE) / (RULED - RULE), 0, 1) : clamp((t - START) / (RISE - START), 0, 1);
    plate.advance(done);
    gl.bindFramebuffer(gl.FRAMEBUFFER, before);
    soak.put(this.wash, x, smooth(0.9, 2.5, t), at);
    soak.put(plate.target, x, 1, at);
    plate.tip(slide);
    gl.viewport(0, 0, at.resX, at.resY);
    if (this.ruling) { const { frame: f } = this, cam = f.camX; f.camX -= slide / f.ppt; this.view.draw(f, this.animator); f.camX = cam; }
    this.words(t, done, slide);
  }

  private words(t: number, done: number, slide: number) {
    if (!this.ruling) return;
    const { tools: { type }, at, rules } = this, { u, H } = at;
    rules.forEach((r, i) => {
      const l = type.set(r.text, 'note', Math.round(22 * u)), show = clamp(done * rules.length - i - 0.5, 0, 0.5) * 2;
      if (show > 0) type.draw(l, r.x * u + slide - (l.w - 2 * l.pad) * r.align, r.y * u, LEAD, at, { turn: -0.02, show });
    });
    const show = smooth(RULED - 0.7, TOLD, t);
    if (show <= 0) return;
    const no = type.set(`Nr. ${this.number}`, 'note', Math.round(22 * u)), l = type.set(this.note, 'note', Math.round(28 * u), 440 * u, 'center');
    type.draw(no, (PAGE + 484) * u + slide, 62 * u, LEAD, at, { turn: -0.02, show });
    type.draw(l, MIDDLE * u + slide - (l.w / 2 - l.pad), (H - 112) * u, INK, at, { show });
  }

  dispose() { this.wash.dispose(); this.plate.dispose(); this.view.dispose(); this.tools.ink.forget(this.rules.flatMap((r) => r.lines)); }
}
