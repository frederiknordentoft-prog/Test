import type { Frame } from '../core/frame';
import { setFrame } from '../core/frame';
import { blendPremultiplied, drawFull, Mesh, type GL, type Program, type Target } from '../core/gl';
import { clamp, smooth } from '../core/math';
import type { PageId } from '../core/types';
import { gustAt, profileAt, VOID, type PageDef, type Zone } from '../sim/page';
import { LAYOUT, type Baked, type Range } from './builder';
import { Flock } from './flock';
import { measureSheet, type Measure } from './measure';
import { chasm } from './pages/chasm';
import { crevice } from './pages/crevice';
import { gale } from './pages/gale';
import { shore } from './pages/shore';
import type { Grade } from './post';
import { Puffs } from './puffs';
import { bakeSky, getKit, type Kit } from './resources';
import type { LayerDef, Light, Scene } from './scene';

/** Whoever walks here: feet at x, y. */
export type Actor = { x: number; y: number; vx: number; w: number; h: number };
export type Place = { light: Light; grade: Grade; build: (page: PageDef) => Scene };
const PLACES: Record<PageId, Place> = { shore, chasm, crevice, gale };

/** The one low light of a page. `x`: inside the crevice the light changes with where you stand. */
export function pageLight(page: PageDef, x = page.spawn.x): Light {
  const l = PLACES[page.id].light, roof = page.ceilings[0];
  if (!roof) return l;
  const a = roof[0]![0], b = roof[roof.length - 1]![0], inside = smooth(a - 2.5, a + 2.5, x) * (1 - smooth(b - 4, b + 0.5, x)), dawn = smooth(b - 9, b - 1, x);
  const mix = (p: number, q: number) => p + (q - p) * inside;
  return { x: mix(l.x, 0.8), y: mix(l.y, -0.6), color: [mix(l.color[0], 0.72 + 0.4 * dawn), mix(l.color[1], 0.78 + 0.2 * dawn), mix(l.color[2], 0.92 - 0.1 * dawn)] };
}

const ACTORS = 4, FLAT = Float32Array.of(1, 0, 0), NOAIR = new Float32Array(4);
type Layer = {
  mesh: Mesh; solid: Range[]; cast: Range[]; blend: Range[]; def: LayerDef;
  offset: [number, number, number]; air: [number, number, number, number]; pile: [number, number]; bytes: number;
};

export class World {
  /** 0..1 on the last page: Viskeren turns and walks away along the horizon. */
  wispProgress = 0;
  /** Distance the distant figure stands from its usual place, in tern. */
  wispX = 0;
  /** The clock the simulation uses for gusts, so that what is seen is what pushes. Follows f.time if never set. */
  gustClock = NaN;
  readonly grade: Grade;
  private kit: Kit;
  private scene: Scene;
  private far: Layer[]; private ground: Layer; private near: Layer[]; private front: Layer[];
  private sky: Target;
  private puffs: Puffs; private flock: Flock;
  private actorData = new Float32Array(ACTORS * 4);
  private actors: { x: number; y: number; w: number; h: number; ground: number; slope: number; airborne: boolean }[] = [];
  private actorCount = 0;
  private steps = new Float32Array(ACTORS);
  private measure: { key: Measure; mesh: Mesh } | null = null;
  private box = new Float32Array(4); private wisp = new Float32Array(4); private rect = new Float32Array(4); private spot = new Float32Array(4);
  private castOn = new Float32Array(4); private castOff = new Float32Array(4); private light: Float32Array; private lightColor: Float32Array;
  private slots = { wisp: 0, birds: 0, cast: 0 };
  private anchor: Float32Array; private skyAt: Float32Array; private skyHalf = Float32Array.of(21, 15.75); private castPile = new Float32Array(2); private topPile = new Float32Array(2);
  private wind: Zone | undefined;
  private inv = 1;

  constructor(readonly gl: GL, readonly page: PageDef) {
    const place = PLACES[page.id];
    this.kit = getKit(gl);
    this.scene = place.build(page);
    this.grade = place.grade;
    this.light = Float32Array.of(place.light.x, place.light.y); this.lightColor = Float32Array.from(place.light.color);
    const { anchor } = this.scene;
    this.anchor = Float32Array.of(anchor.x, anchor.y); this.skyAt = Float32Array.of(anchor.x, anchor.y, 0.02);
    this.sky = bakeSky(gl, this.kit, this.scene.sky);
    this.wind = page.zones.find((z) => z.kind === 'wind');
    let pile = 2;
    const lay = (d: LayerDef): Layer => {
      const b = d.paper.bake(), l = this.upload(b, d);
      l.pile[0] = pile; pile += b.orders + 3;
      return l;
    };
    const { scene: s } = this;
    this.far = s.far.map((d, i) => { const l = lay(d); if (i === 0) this.slots.wisp = pile - 2; if (i === 1) this.slots.birds = pile - 2; return l; });
    this.ground = lay(s.ground); this.slots.cast = pile - 2;
    this.near = s.near.map(lay); this.front = s.front.map(lay);
    this.inv = 1 / (pile + 2);
    for (const l of [...this.far, this.ground, ...this.near, ...this.front]) l.pile[1] = this.inv;
    this.castPile.set([this.slots.cast, this.inv]); this.topPile.set([1, this.inv]);
    this.castOn.set([s.cast[0], s.cast[1], 0, s.cast[2]]); this.castOff.set([0, 0, 0, 0]);
    this.puffs = new Puffs(gl); this.flock = new Flock(s.birds);
    for (let i = 0; i < ACTORS; i++) this.actors.push({ x: 0, y: 0, w: 1, h: 1, ground: 0, slope: 0, airborne: false });
    const o = page.obstacle.rect;
    this.spot.set([(o.x0 + o.x1) / 2, (o.y0 + o.y1) / 2, (o.x1 - o.x0) / 2 + 2, (o.y1 - o.y0) / 2 + 2]);
    // The first use of a program is what makes the driver compile it; better now than in the first frame.
    gl.flush();
  }

  private upload(b: Baked, def: LayerDef): Layer {
    const { anchor, air } = this.scene;
    return {
      mesh: new Mesh(this.gl, LAYOUT, b.verts, b.idx), solid: b.solid, cast: b.cast, blend: b.blend, def,
      offset: [def.par, anchor.x * (1 - def.par), anchor.y * (1 - def.par)], air: [...air, def.haze ?? 0], pile: [0, 1], bytes: b.verts.byteLength + b.idx.byteLength,
    };
  }

  get stats() {
    const all = [...this.far, this.ground, ...this.near, ...this.front];
    return { layers: all.length, tris: all.reduce((s, l) => s + l.mesh.count / 3, 0), bufferMB: all.reduce((s, l) => s + l.bytes, 0) / 1e6, draws: this.draws, drawnTris: this.drawnTris };
  }
  private draws = 0; private drawnTris = 0;

  update(f: Frame, actors: readonly Actor[]) {
    this.actorCount = Math.min(ACTORS, actors.length);
    this.actorData.fill(0);
    for (let i = 0; i < this.actorCount; i++) {
      const a = actors[i]!, s = this.actors[i]!, k = i * 4, vy = (a.y - s.y) / Math.max(f.dt, 1e-3), g = profileAt(this.page.ground, a.x);
      const air = a.y < g - 0.35;
      if (g < VOID) {
        if (s.airborne && !air && Math.abs(vy) < 80) this.puffs.kick(a.x, g, 9, clamp(0.5 + a.w * 0.1, 0.5, 1.3), 0);
        else if (!air && Math.abs(a.vx) > 1.2) {
          this.steps[i]! += Math.abs(a.vx) * f.dt;
          if (this.steps[i]! > 1.1 + a.w * 0.12) { this.steps[i] = 0; this.puffs.kick(a.x - Math.sign(a.vx) * a.w * 0.25, g, 2, 0.45, a.vx); }
        }
      }
      s.x = a.x; s.y = a.y; s.w = a.w; s.h = a.h; s.airborne = air; s.ground = g;
      s.slope = clamp((profileAt(this.page.ground, a.x + 0.8) - profileAt(this.page.ground, a.x - 0.8)) / 1.6, -0.5, 0.5);
      this.actorData[k] = a.x; this.actorData[k + 1] = a.y; this.actorData[k + 2] = a.vx; this.actorData[k + 3] = Math.max(0.2, a.w * 0.42);
    }
    this.puffs.update(f.dt);
    this.flock.update(f, actors);
  }

  private setSheets(p: Program, f: Frame): Program {
    const z = this.wind, s = this.scene;
    return setFrame(p.use(), f).set('uPaper', this.kit.paper).set('uWash', this.kit.wash).set('uSway', f.reducedMotion ? 0.25 : 1).set('uAlpha', 1)
      .set('uActors', this.actorData).set('uCast', this.castOff).set('uShade', s.shade).set('uSun', s.sun).set('uLight', this.light).set('uLightColor', this.lightColor).set('uWind', f.windX * (s.wind ?? 1))
      .set('uGust', z ? 0.35 + 0.65 * gustAt(z, Number.isNaN(this.gustClock) ? f.time : this.gustClock) : 1);
  }
  private setLayer(p: Program, l: Layer) {
    const d = l.def;
    p.set('uLayer', l.offset).set('uSoft', d.soft ?? 1).set('uThick', d.thick).set('uAir', l.air).set('uPile', l.pile).set('uPush', d.push ? 1 : 0).set('uDuck', d.duck ? 1 : 0);
  }
  /** Draw the stretches that are on screen, joining neighbours into one call. */
  private ranges(f: Frame, l: Layer, rs: readonly Range[]) {
    const par = l.offset[0], half = f.resX / f.ppt / 2 + 1.6, mid = l.offset[1] + f.camX * par;
    let first = -1, end = -1;
    for (const r of rs) {
      if (r.x1 < mid - half || r.x0 > mid + half) continue;
      if (r.first === end) { end += r.count; continue; }
      if (first >= 0) this.call(l, first, end);
      first = r.first; end = r.first + r.count;
    }
    if (first >= 0) this.call(l, first, end);
  }
  private call(l: Layer, first: number, end: number) { l.mesh.draw(this.gl.TRIANGLES, end - first, first); this.draws++; this.drawnTris += (end - first) / 3; }
  private z = (slot: number) => 1 - 2 * slot * this.inv;

  /** Sky to gameplay ground: everything behind the creature. The bound target must have a depth buffer. */
  drawBack(f: Frame) {
    const { gl, kit } = this;
    this.draws = this.drawnTris = 0;
    blendPremultiplied(gl);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT);
    // The inside of every sheet, nearest first and without blending: what lies underneath is never shaded.
    gl.disable(gl.BLEND);
    const solid = this.setSheets(kit.solid, f);
    for (let i = this.near.length - 1; i >= 0; i--) this.solid(solid, f, this.near[i]!);
    this.solid(solid, f, this.ground);
    for (let i = this.far.length - 1; i >= 0; i--) this.solid(solid, f, this.far[i]!);
    setFrame(kit.sky.use(), f).set('uSky', this.sky.tex).set('uPaper', kit.paper).set('uWash', kit.wash).set('uAt', this.skyAt).set('uHalf', this.skyHalf);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    // Edges and shadows, from the back.
    gl.enable(gl.BLEND); gl.depthMask(false);
    const blend = this.setSheets(kit.blend, f);
    this.far.forEach((l, i) => {
      this.setLayer(blend.use(), l); this.ranges(f, l, l.blend);
      if (i === 0) this.drawWisp(f);
      if (i === 1) this.drawBirds(f, true);
    });
    this.setLayer(blend.use(), this.ground); this.ranges(f, this.ground, this.ground.blend);
    if (f.quality > 0) this.drawCast(f, blend);
    for (const l of this.near) { this.setLayer(blend.use(), l); this.ranges(f, l, l.blend); }
    gl.disable(gl.DEPTH_TEST);
    this.drawBirds(f, false);
    gl.depthMask(true);
  }
  private solid(p: Program, f: Frame, l: Layer) { if (l.solid.length) { this.setLayer(p, l); this.ranges(f, l, l.solid); } }

  private drawCast(f: Frame, blend: Program) {
    const { gl, kit, scene: s } = this;
    this.castOn[2] = 0;
    blend.set('uCast', this.castOn);
    for (const l of this.near) if (l.cast.length) { this.setLayer(blend, l); blend.set('uPile', this.castPile); this.ranges(f, l, l.cast); }
    blend.set('uCast', this.castOff);
    if (this.actorCount === 0) return;
    setFrame(kit.long.use(), f).set('uShade', s.shade).set('uZ', this.z(this.slots.cast));
    for (let i = 0; i < this.actorCount; i++) {
      const a = this.actors[i]!, lift = Math.max(0, a.ground - a.y);
      if (a.ground >= VOID || lift > 9) continue;
      this.box[0] = a.x + lift * s.cast[0]; this.box[1] = a.ground + lift * s.cast[1]; this.box[2] = a.w; this.box[3] = a.h;
      this.castOn[3] = s.cast[2] * 1.15 * (1 - lift / 9);
      kit.long.set('uBox', this.box).set('uCast', this.castOn).set('uSlope', a.slope);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    this.castOn[3] = s.cast[2];
  }

  private drawWisp(f: Frame) {
    const { gl, kit, scene: { wisp: w } } = this, p = clamp(this.wispProgress, 0, 1);
    const turn = smooth(0, 0.22, p), walk = smooth(0.14, 1, p) * 0.35 + clamp((p - 0.14) / 0.86, 0, 1) * 0.65, to = w.leave?.to ?? w.x, par = 0.06;
    const x = w.x + this.wispX + (to - w.x) * walk;
    if (w.leave && p > 0.14) {
      const back = Math.sign(w.x - to); this.rect[0] = Math.min(x - 0.6 * back, w.x + 2.2 * back); this.rect[1] = w.leave.y0; this.rect[2] = Math.max(x - 0.6 * back, w.x + 2.2 * back); this.rect[3] = w.leave.y1;
      setFrame(kit.trail.use(), f).set('uWash', kit.wash).set('uRect', this.rect).set('uPar', par).set('uAnchor', this.anchor).set('uZ', this.z(this.slots.wisp));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    this.wisp[0] = x; this.wisp[1] = w.y; this.wisp[2] = w.size * (1 - 0.18 * walk); this.wisp[3] = 1.5;
    setFrame(kit.wisp.use(), f).set('uPaper', kit.paper).set('uWash', kit.wash).set('uWisp', this.wisp).set('uTurn', turn).set('uPar', par).set('uZ', this.z(this.slots.wisp)).set('uAnchor', this.anchor)
      .set('uVeil', w.veil).set('uFold', w.fold).set('uFoot', 0.8);
    kit.wispMesh.draw();
  }
  private drawBirds(f: Frame, far: boolean) {
    const { kit, scene: s } = this;
    setFrame(kit.bird.use(), f).set('uInk', s.shade).set('uZ', far ? this.z(this.slots.birds) : 0).set('uAnchor', this.anchor);
    this.flock.draw(this.gl, kit.bird, kit.birdMesh, far);
  }

  /** What lies in front of the creature: dust, the frame nearest the eye, and the squares. */
  drawFront(f: Frame) {
    const { gl, kit, scene: s } = this;
    blendPremultiplied(gl);
    if (this.puffs.active) { setFrame(kit.puff.use(), f).set('uSand', s.sand); this.puffs.mesh.draw(gl.POINTS); }
    if (f.quality > 0) {
      const blend = this.setSheets(kit.blend, f);
      for (const l of this.front) { this.setLayer(blend, l); this.ranges(f, l, l.blend); }
    }
    if (f.quality === 2) { setFrame(kit.dust.use(), f).set('uDrift', s.dust).set('uWind', f.windX * (s.wind ?? 1)).set('uLightColor', this.lightColor); kit.motes.draw(gl.POINTS); }
    if (f.grid > 0.001) { setFrame(kit.grid.use(), f).set('uSpot', this.spot).set('uPaper', kit.paper); drawFull(gl); }
  }

  /** The pencil line that measures the obstacle. */
  drawMeasure(f: Frame, measure: Measure, alpha: number) {
    if (alpha <= 0.001) return;
    if (this.measure?.key !== measure) {
      this.measure?.mesh.dispose();
      const b = measureSheet(measure);
      this.measure = { key: measure, mesh: new Mesh(this.gl, LAYOUT, b.verts, b.idx) };
    }
    const p = this.setSheets(this.kit.blend, f);
    p.set('uLayer', FLAT).set('uSoft', 1.4).set('uThick', 0.05).set('uAir', NOAIR).set('uPile', this.topPile).set('uPush', 0).set('uDuck', 0).set('uAlpha', alpha);
    this.measure.mesh.draw();
  }

  /** Textures and programs are shared between pages and stay. */
  dispose() {
    for (const l of [...this.far, this.ground, ...this.near, ...this.front]) l.mesh.dispose();
    this.measure?.mesh.dispose(); this.puffs.dispose(); this.sky.dispose();
  }
}
