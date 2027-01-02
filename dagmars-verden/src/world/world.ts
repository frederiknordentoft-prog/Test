import type { Frame } from '../core/frame';
import { setFrame } from '../core/frame';
import { blendPremultiplied, drawFull, Mesh, type GL, type Program, type Target, type Tex } from '../core/gl';
import { clamp, damp, lerp, smooth } from '../core/math';
import { gustAt, profileAt, VOID, type PageDef, type Zone } from '../sim/page';
import type { Body } from '../sim/body';
import { LAYOUT, type Range } from './builder';
import { Night } from './dark';
import { Flock } from './flock';
import { PAGES } from '../pages/index';
import { Hand } from './hand';
import { Flow, Lake } from './lake';
import { measureSheet, type Measure } from './measure';
import type { Grade } from './post';
import { Flyers } from './moths';
import { draught, Moving, SNORT, STILL, type Moved } from './moving';
import { Puffs } from './puffs';
import { bakeSky, getKit, type Kit } from './resources';
import { compose, PLACES, type Composed, type Sheets } from './places';
import { takeWorld } from './prepare';
import type { RGB } from '../core/palette';
import type { Light } from './scene';
import { Curtain } from './shy';
import { Silk } from './web';
import { GiantView } from './giant';
import { SkyView } from './sky';
import { Heavens, type Weather } from './weather';
import { Wisp } from './wisp';

/** Whoever walks here: feet at x, y. */
export type Actor = { x: number; y: number; vx: number; w: number; h: number };

/** The one low light of a page. `x`: inside the crevice the light changes with where you stand. */
export function pageLight(page: PageDef, x = page.spawn.x): Light {
  const l = PLACES[page.id].light, roof = page.ceilings[0];
  if (!roof || page.zones.some((z) => z.kind === 'water')) return l;
  const a = roof[0]![0], b = roof[roof.length - 1]![0], inside = smooth(a - 2.5, a + 2.5, x) * (1 - smooth(b - 4, b + 0.5, x)), dawn = smooth(b - 9, b - 1, x);
  const mix = (p: number, q: number) => p + (q - p) * inside;
  return { x: mix(l.x, 0.8), y: mix(l.y, -0.6), color: [mix(l.color[0], 0.72 + 0.4 * dawn), mix(l.color[1], 0.78 + 0.2 * dawn), mix(l.color[2], 0.92 - 0.1 * dawn)] };
}

const NOWHERE: readonly { x: number; y: number }[] = [], NOBODY: readonly Body[] = [], DRY = Float32Array.of(0, 0, 1, -1);
const ACTORS = 4, FLAT = Float32Array.of(1, 0, 0), NOAIR = new Float32Array(4), FLAT_TONE = Float32Array.of(0, 1);
type Layer = {
  mesh: Mesh; solid: Range[]; cast: Range[]; blend: Range[]; def: Sheets;
  offset: [number, number, number]; air: [number, number, number, number]; pile: [number, number]; tone: readonly [number, number]; bytes: number; moved: Moved;
};
/** The value plan of a faded page: pale far away, a clear step darker where one walks. */
const tones = (par: number): [number, number] => [par > 0.99 ? 0.24 : lerp(0.80, 0.46, smooth(0.1, 0.95, par)), par > 0.99 ? 0.71 : lerp(0.93, 0.80, smooth(0.05, 0.8, par))];

/** Earth, on a faded page. */
const SOIL = [0.42, 0.43, 0.48];
export class World {
  /** 0..1 on the last page: Viskeren turns and walks away along the horizon. */
  wispProgress = 0;
  /** Distance the distant figure stands from its usual place, in tern. */
  wispX = 0;
  /** The clock the simulation uses for gusts, so that what is seen is what pushes. Follows f.time if never set. */
  gustClock = NaN;
  readonly grade: Grade;
  /** Only on the last page: Viskeren by the path, and a sky one can reach. */
  readonly giant: GiantView | null; readonly heavens: Heavens | null;
  private kit: Kit;
  private scene: Composed;
  private far: Layer[]; private ground: Layer; private near: Layer[]; private over: Layer; private front: Layer[];
  private sky: Target; private heaven: { tex: Tex; at: Float32Array; half: Float32Array };
  private movers: { layer: Layer; how: Moving; front: boolean }[] = []; private lake: Lake | null = null; private flow: Flow | null = null;
  private night: Night; private flyers: Flyers | null = null; private silk: Silk | null = null; private curtain: Curtain | null = null; private hand: Hand | null = null;
  /** The last far layer that lies behind the back sheet of the water. */
  private sheet: number;
  /** Everything cut from paper. */
  private readonly all: Layer[]; private readonly casting: Layer[];
  private puffs: Puffs; private flock: Flock; private wisp: Wisp;
  private actorData = new Float32Array(ACTORS * 4);
  private actors: { x: number; y: number; w: number; h: number; ground: number; airborne: boolean }[] = [];
  private actorCount = 0;
  private steps = new Float32Array(ACTORS);
  private measure: { key: Measure; mesh: Mesh } | null = null;
  private spot = new Float32Array(4);
  private castOn = new Float32Array(4); private castOff = new Float32Array(4); private light: Float32Array; private lightColor: Float32Array;
  private slots = { wisp: 0, birds: 0, cast: 0, water: 0, flow: 0 };
  /** The last page: what hangs in the sky and falls from it, and what the page looks like at noon. */
  private skies: SkyView | null = null; private day: { air: RGB; shade: RGB; haze: number[] } | null = null;
  private anchor: Float32Array; private skyAt: Float32Array; private skyHalf = Float32Array.of(21, 15.75); private castPile = new Float32Array(2); private topPile = new Float32Array(2);
  private wind: Zone | undefined; private stream = new Float32Array(2); private draw = new Float32Array(2);
  private inv = 1;

  /** weather: as it was left, on the page that has any. */
  constructor(readonly gl: GL, readonly page: PageDef, weather?: Weather) {
    const place = PLACES[page.id];
    this.kit = getKit(gl);
    this.scene = takeWorld(page.id) ?? compose(PAGES[page.id]);
    this.grade = page.giant ? { ...place.grade, edge: 0.08 } : place.grade;
    this.light = Float32Array.of(place.light.x, place.light.y); this.lightColor = Float32Array.from(place.light.color);
    const { anchor } = this.scene;
    this.anchor = Float32Array.of(anchor.x, anchor.y); this.skyAt = Float32Array.of(anchor.x, anchor.y, 0.02);
    this.sky = bakeSky(gl, this.kit, this.scene.sky);
    this.heaven = { tex: this.sky.tex, at: this.skyAt, half: this.skyHalf };
    this.wind = page.zones.find((z) => z.kind === 'wind');
    this.sheet = this.scene.far.length - (this.scene.water?.inside ?? 0) - 1;
    let pile = 2;
    const lay = (d: Sheets): Layer => {
      const l = this.upload(d);
      l.pile[0] = pile; pile += d.baked.orders + 3;
      return l;
    };
    const { scene: s } = this;
    const moving = (front: boolean) => { for (const m of s.movers) if (!!m.front === front) { const how = new Moving(m, page), layer = lay(m); layer.moved = how.moved; this.movers.push({ layer, how, front }); } };
    this.far = s.far.map((d, i) => { const l = lay(d); if (i === this.sheet) this.slots.water = pile - 2; if (i === s.wisp.after) this.slots.wisp = pile - 2; if (i === 1) this.slots.birds = pile - 2; return l; });
    this.ground = lay(s.ground); this.slots.cast = pile - 2;
    moving(false); this.slots.flow = pile - 2; pile++;
    this.near = s.near.map(lay); moving(true); this.over = lay(s.over); this.front = s.front.map(lay);
    this.all = [...this.far, this.ground, ...this.movers.map((m) => m.layer), ...this.near, this.over, ...this.front];
    this.inv = 1 / (pile + 2);
    this.casting = [...this.movers.filter((m) => !m.front).map((m) => m.layer), ...this.near];
    for (const l of this.all) l.pile[1] = this.inv;
    this.castPile.set([this.slots.cast, this.inv]); this.topPile.set([1, this.inv]);
    this.castOn.set([s.cast[0], s.cast[1], 0, s.cast[2]]); this.castOff.set([0, 0, 0, 0]);
    for (const z of page.zones) {
      if (z.kind === 'water' && s.water) this.lake = new Lake(gl, this.kit, page, z, s.water);
      if (z.kind === 'resin' && s.resin) this.flow = new Flow(gl, this.kit, page, z, s.resin);
    }
    for (const m of this.movers) m.how.update(0, 0);
    this.night = new Night(page, s.night);
    if (s.night) this.flyers = new Flyers(gl, this.kit, page, this.night);
    if (page.web) this.silk = new Silk(gl, this.kit, page);
    if (page.shy) this.curtain = new Curtain(gl, this.kit, page);
    if (page.chase) this.hand = new Hand(gl, this.kit, page, s.hand);
    this.giant = page.giant ? new GiantView(gl, page, s.giant) : null; this.heavens = page.giant ? new Heavens(weather) : null;
    if (this.heavens) { this.skies = new SkyView(gl, this.kit, this.heavens, this.night, s.hours?.worms ?? []); this.day = { air: [...s.air], shade: [...s.shade], haze: this.all.map((l) => l.air[3]) }; s.shade = [...s.shade]; }
    this.puffs = new Puffs(gl, page.lever ? page.lever.y + page.lever.drop + 2 : NaN); this.tilt = page.things?.tilt ?? 0; this.flock = new Flock(s.birds); this.wisp = new Wisp(gl, s.wisp);
    for (let i = 0; i < ACTORS; i++) this.actors.push({ x: 0, y: 0, w: 1, h: 1, ground: 0, airborne: false });
    const o = page.obstacle.rect;
    this.spot.set([(o.x0 + o.x1) / 2, (o.y0 + o.y1) / 2, (o.x1 - o.x0) / 2 + 2, (o.y1 - o.y0) / 2 + 2]);
    // The first use of a program is what makes the driver compile it; better now than in the first frame.
    gl.flush();
  }

  private upload(def: Sheets): Layer {
    const { anchor, air } = this.scene, b = def.baked;
    return {
      mesh: new Mesh(this.gl, LAYOUT, b.verts, b.idx), solid: b.solid, cast: b.cast, blend: b.blend, def,
      offset: [def.par, anchor.x * (1 - def.par), anchor.y * (1 - def.par)], air: [...air, def.haze ?? 0], pile: [0, 1], tone: def.tone ?? tones(def.par), bytes: b.verts.byteLength + b.idx.byteLength, moved: STILL,
    };
  }

  get stats() {
    const { all } = this;
    return { layers: all.length, tris: all.reduce((s, l) => s + l.mesh.count / 3, 0) + (this.lake?.tris ?? 0) + (this.flow?.tris ?? 0) + (this.flyers?.tris ?? 0) + (this.silk?.tris ?? 0) + (this.curtain?.tris ?? 0) + (this.hand?.tris ?? 0) + (this.giant?.tris ?? 0) + (this.skies?.tris ?? 0), bufferMB: all.reduce((s, l) => s + l.bytes, 0) / 1e6, draws: this.draws, drawnTris: this.drawnTris };
  }
  private draws = 0; private drawnTris = 0;

  /** What the lamps throw at x, y: nothing by day, and nothing in the dark. */
  lampAt(x: number, y: number, out: RGB): RGB { return this.night.at(x, y, out); }

  /** bodies: whoever can shine here, the one who is led first. */
  update(f: Frame, actors: readonly Actor[], bodies: readonly Body[] = NOBODY) {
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
      this.lake?.meet(i, a.x, a.y, a.h, a.w, a.vx, f.dt); this.flow?.meet(a);
      s.x = a.x; s.y = a.y; s.w = a.w; s.h = a.h; s.airborne = air; s.ground = g;
      this.actorData[k] = a.x; this.actorData[k + 1] = a.y; this.actorData[k + 2] = a.vx; this.actorData[k + 3] = Math.max(0.2, a.w * 0.42);
    }
    this.stirred(); this.hours(f);
    this.puffs.update(f.dt); this.lake?.update(f.dt); this.flow?.update(f.dt);
    this.night.update(f, bodies, actors[0]);
    for (const m of this.movers) m.how.update(f.dt, f.time, this.outline);
    this.flyers?.update(f); this.silk?.update(f, bodies);
    if (this.curtain) { const { x, y } = this.curtain.at; this.curtain.near = this.lightNear(x, y); this.curtain.update(f); }
    if (this.page.things) this.hand?.update(f, this.page.things);
    this.giant?.update(f);
    if (!this.giant) this.fadeWisp(f, actors);
    this.asks = damp(this.asks, f.revealR < 0 && actors[0] && actors[0].x > this.page.goal.x + 3 ? 1 : 0, 1.6, f.dt);
    this.flock.update(f, actors);
  }

  /** Earth lets go of the root whenever the trunk moves; dust flies when the sleeper snorts. */
  private stirred() {
    const { page: { things: t, lever, sleeper }, puffs } = this;
    if (!t) return;
    if (lever) {
      const far = lever.far - 1.4;
      this.loose += Math.abs(t.tilt - this.tilt) * 60; this.tilt = t.tilt;
      for (; this.loose > 1; this.loose--) puffs.kick(far - 1.6 + 2.6 * ((this.loose * 7.3) % 1), profileAt(this.page.ground, far) + 4.2, 3, 0.3, 0, 12);
    }
    if (sleeper && t.awake >= SNORT && this.awake < SNORT) { puffs.kick(sleeper.nose.x - 0.4, sleeper.nose.y + 0.9, 14, 1.9, 44); for (const d of [0.9, 2.2, 3.6]) puffs.kick(sleeper.nose.x - d, profileAt(this.page.ground, sleeper.nose.x - d), 11, 1.7, 28); }
    this.awake = t.awake;
  }
  private tilt = 0; private loose = 0; private awake = -1;

  /** What sheets of their own ask for at night: for whoever brings a program with NIGHT_GLSL in it. It must be in use. */
  lamps(p: Program): Program { return this.night.set(p); }
  /** The hour and the weather, into everything that has a colour. */
  private hours(f: Frame) {
    const { heavens: h, day, scene: s } = this;
    if (!h || !day) return;
    const at = s.hours?.skyline ?? { y: -3, par: 0.05 }, y = this.anchor[1]! * (1 - at.par) + f.camY * at.par;
    h.skyline = 0.5 + ((at.y - y) * f.ppt) / f.resY;
    h.update(f);
    const { tone: t, now } = h, body = h.sun.lit > h.moon.lit ? h.sun : h.moon, thick = 0.5 * now.rain + 0.35 * now.snow + 0.12 * Math.max(0, now.cloud - 0.4);
    this.night.tell(t, h.lies, h.wet, s.hours?.worms ?? NOWHERE);
    for (const i of [0, 1, 2] as const) { s.shade[i] = lerp(t.shade[i], day.shade[i], t.day); this.grade.warm[i] = t.warm[i]; this.grade.cool[i] = t.cool[i]; }
    this.all.forEach((l, n) => { const k = l.offset[0]; for (let i = 0; i < 3; i++) l.air[i] = lerp(t.air[i]!, day.air[i]!, t.day * (1 - thick)); l.air[3] = lerp(day.haze[n]!, 1, thick * (1 - Math.min(1, k)) * 0.75); });
    // The one light: where it stands, how far its warmth reaches, and which way the shadows fall.
    const half = f.resX / f.ppt / 2; s.sun[0] = body.x * half; s.sun[1] = (body.y * f.resY) / f.ppt / 2; s.sun[2] = h.lit * (1 - t.night) * body.lit;
    this.grade.sun[0] = 0.5 + 0.5 * (h.sun.x * h.sun.lit + h.moon.x * h.moon.lit); this.grade.sun[1] = 0.5 + 0.5 * Math.min(h.sun.y, h.moon.y);
    this.castOn[0] = Math.max(-1.6, Math.min(1.6, (1.1 * f.lightX) / f.lightY)); this.castOn[3] = s.cast[2] * (0.25 + 0.75 * h.lit);
    const come = f.revealR < 0 ? 0 : smooth(0, 16, f.revealR); for (const i of [0, 1, 2] as const) this.giant!.tone[i] = lerp(1, h.tint[i], come); this.giant!.tone[3] = h.lit;
    this.light[0] = f.lightX; this.light[1] = f.lightY; this.lightColor.set(f.lightColor);
    this.blown += f.dt * (0.25 + 1.0 * now.wind); this.skies!.update(f); if (this.lake) this.lake.rain = now.rain;
  }
  private blown = 0;
  /** Wherever the figure on the horizon still stands behind somebody, it pales. */
  private fadeWisp(f: Frame, actors: readonly Actor[]) {
    const { par, x: home, size } = this.scene.wisp, x = home + this.wispX + (f.camX - this.anchor[0]!) * (1 - par), a = actors[0];
    let over = 0;
    for (const q of actors) over = Math.max(over, 1 - smooth(1, 3.5, Math.abs(x - q.x) - q.w / 2 - size));
    this.veil = damp(this.veil, over, 1.5, f.dt);
    this.wisp.notice(f, a ? a.x - x : 0);
  }
  private veil = 0;
  /** How loudly the well asks for whoever walked past it, 0..1. */
  private asks = 0;

  private lightNear = (x: number, y: number) => this.night.near(x, y);
  /** A stone nobody lights: its outline shows all the same to whoever is within a few steps of it. */
  private outline = (x: number, y: number) => Math.max(this.night.near(x, y), this.actorCount ? 0.9 * (1 - smooth(9.5, 12.5, Math.abs(x - this.actors[0]!.x))) : 0);

  private setSheets(p: Program, f: Frame): Program {
    const { scene: s, wind: z, stream, page } = this;
    stream[0] = f.time; stream[1] = z ? 0.35 + 0.65 * gustAt(z, Number.isNaN(this.gustClock) ? f.time : this.gustClock) : 1;
    if (this.heavens) { const { wind: w } = this.heavens.now; stream[0] = this.blown; stream[1] = smooth(0.45, 0.9, w); }
    if (page.sleeper) { this.draw[0] = page.sleeper.nose.x; this.draw[1] = draught(page.things); }
    return setFrame(p.use(), f).set('uPaper', this.kit.paper).set('uWash', this.kit.wash).set('uSway', f.reducedMotion ? 0.25 : 1).set('uAlpha', 1)
      .set('uActors', this.actorData).set('uCast', this.castOff).set('uShade', s.shade).set('uSun', s.sun).set('uLight', this.light).set('uLightColor', this.lightColor).set('uWind', f.windX * (s.wind ?? 1))
      .set('uDraw', this.draw).set('uCall', this.asks);
  }
  private setLayer(p: Program, l: Layer) {
    const d = l.def;
    // Of the ground only what is walked on lies under the sky.
    if (this.skies) p.set('uBuried', l === this.ground ? 1 : 0);
    p.set('uStream', l.moved.air ?? this.stream);
    p.set('uLayer', l.offset).set('uSoft', d.soft ?? 1).set('uThick', d.thick).set('uAir', l.air).set('uPile', l.pile).set('uPush', d.push ? 1 : 0).set('uDuck', d.duck ? 1 : 0).set('uSill', d.sill ?? 0).set('uTone', l.tone).set('uMove', l.moved.at).set('uMoved', l.moved.by).set('uBleed', l.moved.bleed ?? DRY).set('uFree', d.free ?? 0);
  }
  /** Draw the stretches that are on screen. Those with little between them share a call: a few unseen triangles cost less. */
  private ranges(f: Frame, l: Layer, rs: readonly Range[]) {
    const par = l.offset[0], half = f.resX / f.ppt / 2 + 1.6, mid = l.offset[1] + f.camX * par, ax = this.anchor[0]!;
    // Heights only count for what stays where it was laid: not for the frame near the eye, long shadows, or what is lifted.
    const free = l.def.sill || l.def.duck || rs === l.cast || l.moved.at[2] === 1, tall = free ? 1e9 : f.resY / f.ppt / 2 + 1.6, high = l.offset[2] + f.camY * par;
    let first = -1, end = -1;
    for (const r of rs) {
      // Where the middle of the picture is for the nearest and for the farthest of it.
      const own = r.p0 <= r.p1, m = own ? lerp(ax, f.camX, r.p0) : mid, n = own ? lerp(ax, f.camX, r.p1) : mid;
      if (l.moved.at[2] !== 3 && (r.x1 < Math.min(m, n) - half || r.x0 > Math.max(m, n) + half || r.y1 < high - tall || r.y0 > high + tall)) continue;
      if (first >= 0 && r.first - end < 1200) { end = r.first + r.count; continue; }
      if (first >= 0) this.call(l, first, end);
      first = r.first; end = r.first + r.count;
    }
    if (first >= 0) this.call(l, first, end);
  }
  private call(l: Layer, first: number, end: number) { l.mesh.draw(this.gl.TRIANGLES, end - first, first); this.draws++; this.drawnTris += (end - first) / 3; }
  private z = (slot: number) => 1 - 2 * slot * this.inv;

  /** Sky to gameplay ground: everything behind the creature. The bound target must have a depth buffer. hidden: a rectangle nobody will see, x, y, w, h in px from the top left. */
  drawBack(f: Frame, hidden: Float32Array | null = null) {
    const { gl, kit } = this;
    this.draws = this.drawnTris = 0;
    // Programs are shared, so every picture begins with saying how dark it is here.
    for (const p of [kit.solid, kit.blend, kit.sky, kit.wispBody, kit.wispLine, kit.trail, kit.bird, kit.puff, kit.water, kit.resin, kit.fly, kit.silk, kit.shy]) this.night.set(p.use());
    blendPremultiplied(gl);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT);
    if (hidden) { // Nothing gets in front of depth 0, so nothing there is shaded.
      gl.enable(gl.SCISSOR_TEST); gl.scissor(hidden[0]!, f.resY - hidden[1]! - hidden[3]!, hidden[2]!, hidden[3]!);
      gl.clearDepth(0); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.SCISSOR_TEST);
    }
    // The inside of every sheet, nearest first and without blending: what lies underneath is never shaded.
    gl.disable(gl.BLEND);
    const solid = this.setSheets(kit.solid, f);
    for (let i = this.near.length - 1; i >= 0; i--) this.solid(solid, f, this.near[i]!);
    for (let i = this.movers.length - 1; i >= 0; i--) if (!this.movers[i]!.front) this.solid(solid, f, this.movers[i]!.layer);
    this.solid(solid, f, this.ground);
    for (let i = this.far.length - 1; i >= 0; i--) {
      if (this.lake && i === this.sheet) { this.lake.drawBack(f, this.z(this.slots.water)); solid.use(); }
      this.solid(solid, f, this.far[i]!);
    }
    if (this.skies) this.skies.drawBack(f, this.z(0.25), this.inv);
    else { setFrame(kit.sky.use(), f).set('uSky', this.sky.tex).set('uPaper', kit.paper).set('uWash', kit.wash).set('uAt', this.skyAt).set('uHalf', this.skyHalf);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    // Edges and shadows, from the back.
    gl.enable(gl.BLEND); gl.depthMask(false);
    const blend = this.setSheets(kit.blend, f);
    this.far.forEach((l, i) => {
      this.setLayer(blend.use(), l); this.ranges(f, l, l.blend);
      if (i === this.scene.wisp.after && !this.giant) this.wisp.draw(f, kit, clamp(this.wispProgress, 0, 1), this.wispX, this.veil, this.anchor, this.z(this.slots.wisp), this.heaven);
      if (i === 1) this.drawBirds(f, true);
    });
    this.setLayer(blend.use(), this.ground); this.ranges(f, this.ground, this.ground.blend);
    if (f.quality > 0) this.drawCast(f, blend);
    for (const { layer, front } of this.movers) if (!front && !this.still(layer)) { this.setLayer(blend, layer); this.ranges(f, layer, layer.blend); }
    this.lake?.drawFarRings(f, this.z(this.slots.flow)); this.flow?.draw(f, this.z(this.slots.flow));
    for (const l of this.near) { this.setLayer(blend.use(), l); this.ranges(f, l, l.blend); }
    gl.disable(gl.DEPTH_TEST);
    this.silk?.draw(f); this.curtain?.draw(f, false); this.giant?.drawBack(f, this.heavens!.night);
    this.drawBirds(f, false); this.skies?.drawFall(f, 0);
    gl.depthMask(true);
  }
  /** Air that stands still is not there, nor is a stone far from all light. */
  private still = ({ moved: { air, bleed } }: Layer) => air ? air[1]! < 0.004 : !!bleed && bleed[2]! < 0.004 && bleed[3]! < 0.004;
  private solid(p: Program, f: Frame, l: Layer) { if (l.solid.length) { this.setLayer(p, l); this.ranges(f, l, l.solid); } }

  private drawCast(f: Frame, blend: Program) {
    blend.set('uCast', this.castOn);
    for (const l of this.casting) if (l.cast.length) { this.setLayer(blend, l); blend.set('uPile', this.castPile); this.ranges(f, l, l.cast); }
    blend.set('uCast', this.castOff);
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
    if (this.movers.some((m) => m.front && !this.still(m.layer))) this.drawFrontMovers(f);
    const over = this.setSheets(kit.blend, f);
    this.setLayer(over, this.over); this.ranges(f, this.over, this.over.blend);
    if (this.puffs.active) { setFrame(kit.puff.use(), f).set('uSand', s.sand).set('uFalls', SOIL); this.puffs.mesh.draw(gl.POINTS); }
    this.curtain?.draw(f, true); this.lake?.drawFront(f); this.flow?.drawFront(f);
    this.flyers?.draw(f); this.hand?.draw(f, this.night); this.giant?.drawFront(f, this.heavens!.night);
    if (f.quality > 0) {
      const blend = this.setSheets(kit.blend, f);
      for (const l of this.front) { this.setLayer(blend, l); this.ranges(f, l, l.blend); }
    }
    this.skies?.drawFall(f, 1);
    if (f.quality === 2) { setFrame(kit.dust.use(), f).set('uDrift', s.dust).set('uWind', f.windX * (s.wind ?? 1)).set('uLightColor', this.lightColor); kit.motes.draw(gl.POINTS); }
    if (f.grid > 0.001) { setFrame(kit.grid.use(), f).set('uSpot', this.spot).set('uPaper', kit.paper); drawFull(gl); }
  }

  /** They have an inside too, so they need their own pile; nothing behind counts any more. */
  private drawFrontMovers(f: Frame) {
    const { gl, kit } = this;
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND);
    const solid = this.setSheets(kit.solid, f);
    for (let i = this.movers.length - 1; i >= 0; i--) if (this.movers[i]!.front) this.solid(solid, f, this.movers[i]!.layer);
    gl.enable(gl.BLEND); gl.depthMask(false);
    const blend = this.setSheets(kit.blend, f);
    for (const { layer, front } of this.movers) if (front && !this.still(layer)) { this.setLayer(blend, layer); this.ranges(f, layer, layer.blend); }
    gl.disable(gl.DEPTH_TEST); gl.depthMask(true);
  }

  /** The pencil line that measures the obstacle. */
  drawMeasure(f: Frame, measure: Measure, alpha: number) {
    if (alpha <= 0.001) return;
    if (this.measure?.key !== measure) {
      this.measure?.mesh.dispose();
      const b = measureSheet(measure, this.night.on);
      this.measure = { key: measure, mesh: new Mesh(this.gl, LAYOUT, b.verts, b.idx) };
    }
    const p = this.setSheets(this.kit.blend, f);
    // It lies on the picture, not in the dark of it. drawBack gives the program its night again.
    p.set('uNight', NOAIR).set('uLayer', FLAT).set('uSoft', 1.4).set('uThick', 0.05).set('uAir', NOAIR).set('uPile', this.topPile).set('uPush', 0).set('uDuck', 0).set('uSill', 0).set('uTone', FLAT_TONE).set('uAlpha', alpha).set('uMove', STILL.at).set('uBleed', DRY).set('uFree', 0);
    this.measure.mesh.draw();
  }

  /** Textures and programs are shared between pages and stay. */
  dispose() {
    for (const l of this.all) l.mesh.dispose();
    this.lake?.dispose(); this.flow?.dispose(); this.flyers?.dispose(); this.silk?.dispose(); this.curtain?.dispose(); this.hand?.dispose(); this.giant?.dispose(); this.skies?.dispose();
    this.measure?.mesh.dispose(); this.puffs.dispose(); this.wisp.dispose(); this.sky.dispose();
  }
}
