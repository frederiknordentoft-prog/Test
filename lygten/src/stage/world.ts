// Draws one landscape and the figures in it into a target the size of the picture.
import { setFrame, type Frame } from '../core/frame';
import { blendPremultiplied, Mesh, type GL, type Program, type Target } from '../core/gl';
import { lerp, smooth } from '../core/math';
import { LAYOUT, type Range } from '../paper/builder';
import { bakeSky, type Kit } from '../paper/kit';
import { Night } from '../paper/night';
import { Bits } from './bits';
import { Puppet } from './puppet';
import { CAM_Y, type BakedSet, type SetDef, type Sheets } from './set';

type Layer = { mesh: Mesh; solid: Range[]; cast: Range[]; blend: Range[]; def: Sheets; offset: [number, number, number]; air: [number, number, number, number]; pile: [number, number]; tone: readonly [number, number] };
/** The value plan of a pencil page: pale far away, a clear step darker where one walks. */
const tones = (par: number): [number, number] => [par > 0.99 ? 0.26 : lerp(0.80, 0.46, smooth(0.1, 0.95, par)), par > 0.99 ? 0.80 : lerp(0.95, 0.84, smooth(0.05, 0.8, par))];
const STILL = Float32Array.of(0, 0, 0), ONE = Float32Array.of(1, 0, 0, 1), FLAT = Float32Array.of(1, 0, 0), NOAIR = new Float32Array(4);
const shadowPart = { alpha: 0.30 };

export class World {
  readonly night: Night; readonly bits: Bits; readonly puppets = new Map<string, Puppet>();
  private far: Layer[]; private ground: Layer; private near: Layer[]; private front: Layer[]; private sky: Target; private inv: number;
  private slots = { bag: 0, cast: 0, plan: 0 };
  private actors = new Float32Array(16); private light: Float32Array; private lightColor: Float32Array;
  private skyAt = Float32Array.of(0, 0, 0.012); private skyHalf = Float32Array.of(1, 1);
  constructor(readonly gl: GL, private kit: Kit, readonly def: SetDef, private s: BakedSet, extra: Puppet[]) {
    let pile = 2;
    const lay = (d: Sheets): Layer => {
      const b = d.baked, l: Layer = { mesh: new Mesh(gl, LAYOUT, b.verts, b.idx), solid: b.solid, cast: b.cast, blend: b.blend, def: d, offset: [d.par, 0, CAM_Y * (1 - d.par)], air: [...s.air, d.haze ?? 0], pile: [pile, 1], tone: d.tone ?? tones(d.par) };
      pile += b.orders + 3; return l;
    };
    this.far = s.far.map(lay); this.slots.bag = pile; pile += 2;
    this.ground = lay(s.ground); this.slots.cast = pile - 2; this.near = s.near.map(lay); this.slots.plan = pile; this.front = s.front.map(lay);
    this.inv = 1 / (pile + 2); for (const l of this.all) l.pile[1] = this.inv;
    this.light = Float32Array.of(s.light.x, s.light.y); this.lightColor = Float32Array.from(s.light.color);
    this.sky = bakeSky(gl, kit, s.sky); this.night = new Night(s.night); this.bits = new Bits(gl);
    for (const [k, c] of Object.entries(def.cast)) { const p = new Puppet(gl, k, c.def, s.figures[k]!); p.setPlane(c.plane ?? 'plan', c.order ?? 0); this.puppets.set(k, p); }
    for (const p of extra) this.puppets.set(p.name, p);
    this.extra = new Set(extra.map((p) => p.name));
    gl.flush();
  }
  private extra: Set<string>;
  private get all() { return [...this.far, this.ground, ...this.near, ...this.front]; }
  get grade() { return this.s.grade; }
  get stats() { return { tris: Math.round(this.all.reduce((n, l) => n + l.mesh.count / 3, 0)), figures: Math.round([...this.puppets.values()].reduce((n, p) => n + p.tris, 0)), draws: this.draws }; }
  private draws = 0;

  private sheets(p: Program, f: Frame): Program {
    const { s } = this;
    return this.night.set(setFrame(p.use(), f)).set('uPaper', this.kit.paper).set('uWash', this.kit.wash).set('uSway', f.reducedMotion ? 0.25 : 1).set('uAlpha', 1).set('uActors', this.actors)
      .set('uCast', NOAIR).set('uShade', s.shade).set('uSun', s.sun).set('uLight', this.light).set('uLightColor', this.lightColor).set('uWind', s.wind ?? 1).set('uStream', [f.time, 1]).set('uAt', STILL).set('uTurn', ONE).set('uDuck', 0).set('uFree', 0);
  }
  private layer(p: Program, l: Layer) { const d = l.def; p.set('uLayer', l.offset).set('uSoft', d.soft ?? 1).set('uThick', d.thick).set('uAir', l.air).set('uPile', l.pile).set('uPush', d.push ? 1 : 0).set('uSill', d.sill ?? 0).set('uTone', l.tone).set('uFree', d.free ?? 0); }
  private ranges(f: Frame, l: Layer, rs: readonly Range[]) {
    const par = l.offset[0], half = f.resX / f.ppt / 2 + 1.6, mid = f.camX * par, tall = l.def.sill || rs === l.cast ? 1e9 : f.resY / f.ppt / 2 + 1.6, high = l.offset[2] + f.camY * par;
    let first = -1, end = -1;
    const call = () => { if (first >= 0) { l.mesh.draw(this.gl.TRIANGLES, end - first, first); this.draws++; } };
    for (const r of rs) {
      if (r.x1 < mid - half || r.x0 > mid + half || r.y1 < high - tall || r.y0 > high + tall) continue;
      if (first >= 0 && r.first - end < 1200) { end = r.first + r.count; continue; }
      call(); first = r.first; end = r.first + r.count;
    }
    call();
  }
  private z(slot: number) { return Float32Array.of(slot, this.inv); }

  /** Figures of one plane, far orders first. */
  private figures(f: Frame, plane: 'bag' | 'plan' | 'foran', slot: number) {
    const list = [...this.puppets.values()].filter((p) => p.shown && p.alpha > 0.004 && p.plane === plane).sort((a, b) => a.order - b.order);
    if (!list.length) return;
    const p = this.sheets(this.kit.blend, f), at = new Float32Array(3), turn = new Float32Array(4); at[2] = 1;
    p.set('uSoft', 1).set('uThick', 0.05).set('uPile', this.z(slot)).set('uPush', 0).set('uSill', 0).set('uTone', [0.22, 0.92]).set('uAir', NOAIR);
    const own = { ...f };
    for (const q of list) {
      q.solve();
      const off = (1 - q.par) * q.home; p.set('uLayer', q.par === 1 ? FLAT : [q.par, off, CAM_Y * (1 - q.par)]).set('uAir', q.par < 1 ? [...this.s.air, (1 - q.par) * 0.5] : NOAIR);
      if (q.colour) { own.doneX = 1e6; setFrame(p, own).set('uLight', this.light).set('uLightColor', this.lightColor).set('uWind', this.s.wind ?? 1); }
      q.each((mesh, m, alpha, free) => { turn.set([m[0]!, m[1]!, m[2]!, m[3]!]); at[0] = m[4]!; at[1] = m[5]!; p.set('uAt', at).set('uTurn', turn).set('uAlpha', alpha).set('uFree', free); mesh.draw(); this.draws++; });
      if (q.colour) setFrame(p, f).set('uLight', this.light).set('uLightColor', this.lightColor).set('uWind', this.s.wind ?? 1);
    }
    p.set('uAt', STILL).set('uTurn', ONE).set('uAlpha', 1);
  }
  /** x, y, vx, half width of whoever pushes the grass aside. */
  walkers(list: readonly { x: number; y: number; vx: number; w: number }[]) { this.actors.fill(0); list.slice(0, 4).forEach((a, i) => this.actors.set([a.x, a.y, a.vx, a.w], i * 4)); }

  draw(f: Frame, shadow: Puppet | null) {
    const { gl, kit, s } = this;
    this.draws = 0; blendPremultiplied(gl);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND);
    const solid = this.sheets(kit.solid, f), stack = [...this.far, this.ground, ...this.near];
    for (let i = stack.length - 1; i >= 0; i--) { const l = stack[i]!; if (l.solid.length) { this.layer(solid, l); this.ranges(f, l, l.solid); } }
    // The sky covers the picture whatever its shape.
    const w = f.resX / f.ppt / 2 + 2.5, h = f.resY / f.ppt / 2 + 1.5; this.skyHalf[0] = Math.max(w, h * 4 / 3); this.skyHalf[1] = Math.max(h, w * 0.6); this.skyAt[0] = (this.def.stations[0]!.x + this.def.stations[this.def.stations.length - 1]!.x) / 2; this.skyAt[1] = f.camY;
    this.night.set(setFrame(kit.sky.use(), f)).set('uSky', this.sky.tex).set('uPaper', kit.paper).set('uWash', kit.wash).set('uAt', this.skyAt).set('uHalf', this.skyHalf);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.enable(gl.BLEND); gl.depthMask(false);
    let blend = this.sheets(kit.blend, f);
    for (const l of this.far) { this.layer(blend, l); this.ranges(f, l, l.blend); }
    this.figures(f, 'bag', this.slots.bag); blend = this.sheets(kit.blend, f);
    this.layer(blend, this.ground); this.ranges(f, this.ground, this.ground.blend);
    blend.set('uCast', [s.cast[0], s.cast[1], 0, s.cast[2]]);
    for (const l of this.near) if (l.cast.length) { this.layer(blend, l); blend.set('uPile', this.z(this.slots.cast)); this.ranges(f, l, l.cast); }
    blend.set('uCast', NOAIR);
    for (const l of this.near) { this.layer(blend, l); this.ranges(f, l, l.blend); }
    if (shadow) this.feet(f, shadow);
    this.figures(f, 'plan', this.slots.plan);
    gl.disable(gl.DEPTH_TEST);
    this.bits.draw(f, this.night);
    this.figures(f, 'foran', 1); blend = this.sheets(kit.blend, f);
    if (f.quality > 0) for (const l of this.front) { this.layer(blend, l); this.ranges(f, l, l.blend); }
    gl.depthMask(true);
  }
  /** The soft dark under everybody who stands on the path. */
  private feet(f: Frame, blob: Puppet) {
    const p = this.sheets(this.kit.blend, f), at = Float32Array.of(0, 0, 1), turn = Float32Array.of(1, 0, 0, 1);
    p.set('uSoft', 1).set('uThick', 0.05).set('uPile', this.z(this.slots.plan)).set('uPush', 0).set('uSill', 0).set('uTone', [0.2, 0.9]).set('uAir', NOAIR).set('uLayer', FLAT);
    for (const q of this.puppets.values()) {
      if (!q.shown || q.shadow <= 0 || q.plane !== 'plan') continue;
      const g = q.mem.ground ?? 0, lift = Math.max(0, g - q.y), k = q.shadow * q.size / (1 + lift * 0.3);
      blob.solve(); at[0] = q.x; at[1] = g + 0.03; turn[0] = k; turn[3] = 0.9 * q.size;
      blob.each((m) => { p.set('uAt', at).set('uTurn', turn).set('uAlpha', q.alpha * shadowPart.alpha * 3 / (1 + lift)); m.draw(); });
    }
    p.set('uAt', STILL).set('uTurn', ONE).set('uAlpha', 1);
  }
  dispose() { for (const l of this.all) l.mesh.dispose(); for (const [k, p] of this.puppets) if (!this.extra.has(k)) p.dispose(); this.sky.dispose(); }
}
