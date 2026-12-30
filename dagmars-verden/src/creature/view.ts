// Draws one creature: a cut-out of the paper it was drawn on, standing in the light of the world.
import { setFrame, type Frame } from '../core/frame';
import { blendPremultiplied, Mesh, Program, Tex, type GL } from '../core/gl';
import { clamp, easeInOut, smooth } from '../core/math';
import { rng } from '../core/rng';
import type { Drawing, Rig, Tern } from '../core/types';
import type { Baked, InkRenderer } from '../ink/renderer';
import type { Animator } from './animator';
import { around, fillColor, formTexels, inkShare, paintOrder, readEyes, type Eye } from './form';
import { DROP_FS, DROP_VS, HOLE_FS, PATCH_FS, PATCH_VS, SHADOW_FS, SIDE_FS, SKIN_VS, skinFs } from './glsl';

const LAYOUT = [2, 2, 2, 1] as const, ATTRIBS = ['aPos', 'aSheet', 'aAxis', 'aLift'] as const;
const CORNERS = [-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1] as const;
const DROPS = 56, MARGIN = 0.35, MAX_TEXTURE = 1536;

// Uniforms are handed over at once, so one of each size serves them all.
const pair: [number, number] = [0, 0], three: [number, number, number] = [0, 0, 0], quad: [number, number, number, number] = [0, 0, 0, 0];
const v2 = (x: number, y: number) => { pair[0] = x; pair[1] = y; return pair; };
const v3 = (x: number, y: number, z: number) => { three[0] = x; three[1] = y; three[2] = z; return three; };
const v4 = (x: number, y: number, z: number, w: number) => { quad[0] = x; quad[1] = y; quad[2] = z; quad[3] = w; return quad; };

type Kit = ReturnType<typeof makeKit>;
let kit: { gl: GL; made: Kit } | null = null;
function makeKit(gl: GL) {
  const skin = (fs: string) => new Program(gl, SKIN_VS, fs, ATTRIBS);
  return {
    shadow: skin(SHADOW_FS), side: skin(SIDE_FS), skin: skin(skinFs(false)), eye: skin(skinFs(true)), hole: skin(HOLE_FS),
    patch: new Program(gl, PATCH_VS, PATCH_FS, ['aPatch', 'aC']), drop: new Program(gl, DROP_VS, DROP_FS, ['aDrop', 'aC']),
    none: new Tex(gl, 1, 1, new Uint8Array(4)),
  };
}
/** Programs are shared by all creatures. Call early: compiling them takes a moment. */
export function warmCreatures(gl: GL): Kit {
  if (kit?.gl !== gl || !gl.isTexture(kit.made.none.tex)) kit = { gl, made: makeKit(gl) };
  return kit.made;
}

/** x, y, size, strength per sprite, expanded to two triangles each. */
class Sprites {
  readonly data: Float32Array; private v: Float32Array; private mesh: Mesh;
  constructor(gl: GL, readonly max: number) { this.data = new Float32Array(4 * max); this.v = new Float32Array(36 * max); this.mesh = new Mesh(gl, [4, 2], undefined, undefined, true); }
  draw(n: number, from = this.data): void {
    for (let i = 0, o = 0; i < n; i++) for (let c = 0; c < 12; c += 2) { for (let k = 0; k < 4; k++) this.v[o++] = from[4 * i + k]!; this.v[o++] = CORNERS[c]!; this.v[o++] = CORNERS[c + 1]!; }
    this.mesh.setVerts(this.v, 36 * n);
    this.mesh.draw(this.mesh.gl.TRIANGLES, 6 * n);
  }
  dispose(): void { this.mesh.dispose(); }
}

export class CreatureView {
  /** 0: only the ink exists, the sheet is still its paper. 1: a cut-out. */
  paper = 1;
  /** How far the cut has come round the body, 0..1. */
  sweep = 1;
  /** 0..1: a sheen running over the ink while it dries. */
  gleam = 0;
  /** False while the eyes are still only drawn. */
  awake = true;
  /** 0: lit like the flat sheet, 1: has volume. */
  volume = 1;
  /** Strength of the shadow it throws on what lies behind it. */
  shadow = 1;
  /** Colour and strength of all its shadows. */
  shade: [number, number, number, number] = [0.10, 0.17, 0.27, 0.3];

  private baked: Baked; private form: Tex; private body: Mesh; private near: Mesh; private eyes: { eye: Eye; /** Nearest other eye. */ other: [Tern, Tern]; first: number; count: number }[] = [];
  private fill: [number, number, number]; private has: [number, number, number, number]; private seed: number; private rect: [number, number, number, number];
  private sprites: Sprites; private dust: Float32Array; private dusty: number; private alive = 0; private next = 0; private r = rng(77);
  private rest: Mesh | null = null;

  constructor(private gl: GL, private ink: InkRenderer, drawing: Drawing, private rig: Rig, o: { /** Texture pixels per tern; give it the sheet's own for an invisible handover. */ ppt?: number } = {}) {
    const m = MARGIN, w = rig.bounds.w + 2 * m, h = rig.bounds.h + 2 * m, ppt = Math.min(o.ppt ?? 92, MAX_TEXTURE / Math.max(w, h));
    this.baked = ink.bake(drawing.strokes, { x: rig.min.x - m, y: rig.min.y - m, w, h }, ppt);
    this.rect = [this.baked.rect.x, this.baked.rect.y, ppt / this.baked.color.w, ppt / this.baked.color.h];
    const share = inkShare(drawing);
    this.has = [share.feather > 0 ? 1 : 0, share.graphite > 0 ? 1 : 0, share.amber > 0 ? 1 : 0, share.glow > 0 ? 1 : 0];
    this.dusty = share.feather;
    this.fill = fillColor(drawing); this.seed = (drawing.strokes.length * 1.37 + rig.area) % 8;
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    this.form = new Tex(gl, rig.sdf.w, rig.sdf.h, formTexels(rig));
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    const order = paintOrder(rig);
    this.body = new Mesh(gl, LAYOUT, undefined, order, true);
    this.near = this.eyeMesh(drawing, order);
    this.sprites = new Sprites(gl, DROPS); this.dust = new Float32Array(DROPS * 6);
    warmCreatures(gl);
  }

  private eyeMesh(d: Drawing, order: Uint16Array): Mesh {
    const all: number[] = [];
    const eyes = readEyes(this.rig, d);
    for (const eye of eyes) {
      const next = eyes.filter((e) => e !== eye).sort((a, b) => Math.hypot(a.x - eye.x, a.y - eye.y) - Math.hypot(b.x - eye.x, b.y - eye.y))[0];
      const tris = around(this.rig, order, eye.x, eye.y, eye.r * 1.8);
      this.eyes.push({ eye, other: next ? [next.x, next.y] : [1e3, 1e3], first: all.length, count: tris.length });
      all.push(...tris);
    }
    return new Mesh(this.gl, LAYOUT, undefined, Uint16Array.from(all), true);
  }

  /** Chalk comes off where it is knocked. */
  puff(x: Tern, y: Tern, n: number, power: number): void {
    const { r, dust } = this;
    for (let i = 0; i < Math.round(n * Math.min(1, this.dusty * 2)); i++) {
      const o = 6 * this.next, a = r() * 6.28;
      this.next = (this.next + 1) % DROPS;
      dust[o] = x + (r() - 0.5) * 0.5; dust[o + 1] = y - 0.1 * r(); dust[o + 2] = Math.cos(a) * power * r(); dust[o + 3] = -0.4 - power * 0.6 * r(); dust[o + 4] = 0.07 + 0.2 * r() * r(); dust[o + 5] = 1;
      this.alive = 1.5;
    }
  }

  /** Into the bound framebuffer. Mind the order: this covers shadow, paper, eyes and drops of one creature. */
  draw(f: Frame, a: Animator): void {
    const { gl } = this, k = warmCreatures(gl), { stage, mind } = a, size = stage.on ? stage.scale : 1;
    for (let i = 0; i < a.stepCount; i++) { const s = a.steps[i]!; this.puff(s.x, s.y, 3, 0.5 + s.strength); }
    blendPremultiplied(gl);
    this.body.setVerts(a.verts);
    const px = f.ppt * size, solid = this.paper * this.sweep;
    if (a.patchCount && !a.running) { setFrame(k.patch.use(), f).set('uShade', v4(this.shade[0], this.shade[1], this.shade[2], this.shade[3] * 1.5)); this.sprites.draw(a.patchCount, a.patches); }
    const cast = 0.10 + 0.05 * Math.min(2, this.rig.torso.r);
    if (this.shadow * solid > 0.01) {
      this.common(k.shadow, f, a, px).set('uCast', v4(-f.lightX * cast, -f.lightY * cast * 0.8, -f.lightX * 0.8, -f.lightY * 0.6 + 0.55)).set('uShade', this.shade).set('uLoose', this.shadow * solid);
      this.body.draw();
    }
    if (solid > 0.01) {
      const t = 0.055 * (1 - 0.4 * a.edge);
      this.common(k.side, f, a, px).set('uCast', v4(-f.lightX * t, -f.lightY * t, 0, 0)).set('uPaper', solid);
      if (this.sweep >= 1) this.body.draw();
    }
    this.surface(k.skin, f, a, px); this.body.draw();
    if (this.eyes.length && this.awake) {
      this.near.setVerts(a.verts);
      this.surface(k.eye, f, a, px).set('uGaze', v4(mind.gazeX * (stage.on ? Math.sign(stage.dir) || 1 : a.heading), mind.gazeY, mind.wide, mind.you));
      for (const { eye: e, other, first, count } of this.eyes) {
        k.eye.set('uEye', v4(e.x, e.y, e.r, mind.lid)).set('uPupil', v4(e.px, e.py, e.pr, e.ring ? 1 : 0)).set('uOther', other);
        this.near.draw(gl.TRIANGLES, count, first);
      }
    }
    if (a.running) this.drops(f, a, k.drop); else if (this.alive > 0) this.motes(f, k.drop);
  }

  /** The hole it leaves in the sheet. open 0..1. The first call remembers where: make it while the drawing still lies flat. */
  drawHole(f: Frame, a: Animator, open: number): void {
    this.rest ??= new Mesh(this.gl, LAYOUT, a.verts.slice(), paintOrder(this.rig));
    this.common(warmCreatures(this.gl).hole, f, a, f.ppt * a.stage.scale).set('uCast', v4(0, 0, 0, 0)).set('uOpen', open);
    this.rest.draw();
  }

  private common(p: Program, f: Frame, a: Animator, px: number): Program {
    return setFrame(p.use(), f).set('uForm', this.form).set('uInk', this.baked.color.tex).set('uGrain', this.ink.grain).set('uRect', this.rect)
      .set('uFill', this.fill).set('uHand', a.hand).set('uMelt', a.melt).set('uLevel', a.level).set('uSeed', this.seed).set('uPx', px);
  }
  private surface(p: Program, f: Frame, a: Animator, px: number): Program {
    const t = this.rig.torso;
    return this.common(p, f, a, px).set('uMat', this.baked.material.tex).set('uHas', this.has).set('uCast', v4(0, 0, 0, 0)).set('uPaper', this.paper).set('uSweep', v3(this.sweep * 1.12, t.x, t.y))
      .set('uGleam', v2(this.gleam, 0.55 * Math.max(this.rig.bounds.w, this.rig.bounds.h))).set('uFlat', this.volume).set('uTurn', a.edge);
  }

  /** One running line of ink, thick in front and thin behind, and a few drops that lost touch. */
  private drops(f: Frame, a: Animator, p: Program): void {
    const d = this.sprites.data, t = a.progress, big = clamp(0.27 * Math.sqrt(this.rig.area), 0.2, 0.7), chain = DROPS - 9;
    let n = 0;
    for (let i = 0; i < DROPS; i++) {
      const stray = i >= chain, late = stray ? ((i * 0.618) % 1) * 1.15 : i / chain, u = clamp((t - 0.12 - 0.26 * late) / 0.56, 0, 1), at = a.wayOf(easeInOut(u)), off = stray ? 0.7 * (((i * 0.383) % 1) - 0.5) : 0;
      const born = smooth(0, 0.12, u) * (1 - smooth(0.93, 1, u)), r = born * big * (stray ? 0.12 + 0.12 * ((i * 0.77) % 1) : (1 - 0.84 * late ** 0.8) * (1 + 0.16 * Math.sin(late * 17 - t * 22)));
      if (r < 0.004) continue;
      d[n++] = at.x + off; d[n++] = at.y - 0.12 * big + off * 0.8; d[n++] = r; d[n++] = stray ? 1 : 0.9;
    }
    setFrame(p.use(), f).set('uDust', 0);
    this.sprites.draw(n / 4);
  }
  private motes(f: Frame, p: Program): void {
    const { dust, sprites: { data } } = this, dt = Math.min(f.dt, 0.05);
    this.alive -= dt;
    for (let i = 0; i < DROPS; i++) {
      const o = 6 * i;
      dust[o]! += (dust[o + 2]! + 0.25 * f.windX) * dt; dust[o + 1]! += dust[o + 3]! * dt; dust[o + 2]! *= 1 - 2.5 * dt; dust[o + 3]! += (0.12 - dust[o + 3]! * 2.5) * dt; dust[o + 4]! += 0.1 * dt; dust[o + 5]! = Math.max(0, dust[o + 5]! - 0.8 * dt);
      data[4 * i] = dust[o]!; data[4 * i + 1] = dust[o + 1]!; data[4 * i + 2] = dust[o + 4]!; data[4 * i + 3] = dust[o + 5]!;
    }
    setFrame(p.use(), f).set('uDust', 1);
    this.sprites.draw(DROPS);
  }

  dispose(): void { this.baked.dispose(); this.form.dispose(); this.body.dispose(); this.near.dispose(); this.rest?.dispose(); this.sprites.dispose(); }
}
