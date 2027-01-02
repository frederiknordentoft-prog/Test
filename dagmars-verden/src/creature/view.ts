// Draws one creature: a cut-out of the paper it was drawn on, standing in the light of the world.
import { makeFrame, setFrame, type Frame } from '../core/frame';
import { blendPremultiplied, Mesh, Program, Tex, type GL } from '../core/gl';
import { clamp, damp, lerp } from '../core/math';
import { NIGHT, PIGMENT_COLOR, type RGB } from '../core/palette';
import { hash, rng } from '../core/rng';
import type { Drawing, InkId, PageId, Rig, Tern } from '../core/types';
import type { Baked, InkRenderer } from '../ink/renderer';
import { lampOf, shines, type Light } from '../sim/light';
import { VOID } from '../sim/page';
import { isVoid, waterAt } from '../sim/terrain';
import { THREADS, type Animator } from './animator';
import { Crumbs } from './crumbs';
import { FLOOR, Footing } from './footing';
import { around, fillColor, forms, formTexels, inkShare, mixColor, paintOrder, readEyes, type Eye } from './form';
import { CAST_FS, CAST_VS, CRUMB_FS, CRUMB_VS, DROP_FS, DROP_VS, HOLE_FS, LAMPS, LIQUID_FS, LIQUID_TILES, LIQUID_VS, PATCH_FS, PATCH_VS, SHADOW_FS, SIDE_FS, SKIN_VS, skinFs } from './glsl';
import { beads, DROPS, Liquid, place, type Bead } from './liquid';
import { STRIDE } from './skeleton';

const LAYOUT = [2, 2, 2, 1] as const, ATTRIBS = ['aPos', 'aSheet', 'aAxis', 'aLift'] as const;
const CORNERS = [-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1] as const;
const MARGIN = 0.35, MAX_TEXTURE = 1536;
/** How far the colour runs on the last page until the light is that of the day, tern. */
const DAWNS = 40, LAMPLIT: RGB = [1.06, 0.95, 0.82];
/** Seconds the page's colour takes from the feet to the ears. */
const WASH_S = 1.3;
/** The pigments of each page in pairs that stay clear when they run into each other. What white paper looks like through them; the first comes from the feet. */
const TEAL: RGB = [0.40, 0.69, 0.73], OCHRE: RGB = [0.94, 0.75, 0.44], ROSE: RGB = [0.88, 0.60, 0.73], MARRAM: RGB = [0.62, 0.75, 0.46], BLUE: RGB = [0.42, 0.63, 0.82], HEATHER: RGB = [0.71, 0.56, 0.78],
  FERN: RGB = [0.42, 0.69, 0.55], SLATE: RGB = [0.42, 0.59, 0.71], LICHEN: RGB = [0.87, 0.78, 0.49], DUSK: RGB = [0.63, 0.51, 0.74], APRICOT: RGB = [0.95, 0.74, 0.60], CORAL: RGB = [0.96, 0.61, 0.49], HONEY: RGB = [0.99, 0.77, 0.50], PLUM: RGB = [0.76, 0.52, 0.66];
const PIGMENTS: Record<PageId, readonly (readonly [RGB, RGB])[]> = {
  shore: [[TEAL, OCHRE], [OCHRE, MARRAM], [ROSE, TEAL], [ROSE, OCHRE], [TEAL, ROSE], [MARRAM, TEAL]],
  chasm: [[BLUE, MARRAM], [MARRAM, OCHRE], [HEATHER, BLUE], [BLUE, HEATHER], [OCHRE, BLUE], [MARRAM, BLUE]],
  crevice: [[FERN, LICHEN], [SLATE, FERN], [LICHEN, FERN], [FERN, SLATE], [SLATE, LICHEN], [FERN, BLUE]],
  gale: [[DUSK, MARRAM], [APRICOT, SLATE], [SLATE, APRICOT], [DUSK, SLATE], [MARRAM, DUSK], [SLATE, DUSK]],
  // In the forest the light itself is green and yellow: reds and blues stay themselves in it, yellows and greens would drown.
  pond: [[APRICOT, ROSE], [CORAL, HONEY], [ROSE, HONEY], [CORAL, BLUE], [HONEY, ROSE], [PLUM, APRICOT]],
  lever: [[HONEY, PLUM], [CORAL, APRICOT], [ROSE, HONEY], [APRICOT, DUSK], [CORAL, SLATE], [ROSE, CORAL]],
  trunk: [[ROSE, BLUE], [CORAL, HEATHER], [BLUE, APRICOT], [HEATHER, ROSE], [APRICOT, BLUE], [HONEY, DUSK]],
  sleeper: [[APRICOT, HEATHER], [CORAL, BLUE], [ROSE, APRICOT], [PLUM, HONEY], [CORAL, ROSE], [HONEY, DUSK]],
  // By night everything around is blue and violet: whoever lives there is warm.
  dark: [[HONEY, CORAL], [APRICOT, ROSE], [CORAL, HONEY], [ROSE, APRICOT], [HONEY, ROSE], [APRICOT, OCHRE]], deep: [[CORAL, HONEY], [HONEY, APRICOT], [ROSE, HONEY], [APRICOT, CORAL], [OCHRE, ROSE], [HONEY, CORAL]],
  thread: [[ROSE, HONEY], [HONEY, APRICOT], [CORAL, ROSE], [APRICOT, HONEY], [OCHRE, CORAL], [HONEY, ROSE]], hand: [[CORAL, HONEY], [ROSE, APRICOT], [HONEY, CORAL], [APRICOT, ROSE], [OCHRE, CORAL], [ROSE, HONEY]],
  white: [[CORAL, HONEY], [TEAL, OCHRE], [ROSE, BLUE], [MARRAM, HONEY], [DUSK, APRICOT], [FERN, LICHEN]],
};
/** Flying bits: x, y, speed, size, life, kind. */
const MOTES = 56, MOTE = 7, CHALK = 0, DUST = 1, DROP = 2, WATER = 3, BUBBLE = 4;
const STRAIGHT = new Float32Array(2 * DROPS);
const WHITE: RGB = [0.985, 0.975, 0.94], SAND: RGB = [0.93, 0.90, 0.83], POOL: RGB = [0.50, 0.66, 0.66], AIR: RGB = [0.72, 0.86, 1];
/** How much of the night a creature feels: all of it while the page is faded, and so much once it has its colour. */
const NIGHTLY: Partial<Record<PageId, number>> = { dark: 1, deep: 0.84, thread: 1, hand: 0.9 }, STAYS = 0.5;
const LAMP: RGB = NIGHT.accent, WORMS: RGB = [0.72, 0.94, 0.56];
/** Places on its glowing lines that a halo hangs on, and how far that reaches, tern. */
const HALOS = 10, HALO = 1.35;
/** Running ink where it is deep, and where light gets through. */
const LIQUID: Record<InkId, readonly [RGB, RGB]> = {
  ink: [[0.045, 0.062, 0.115], [0.235, 0.315, 0.475]], feather: [[0.87, 0.88, 0.87], [0.60, 0.69, 0.80]], graphite: [[0.20, 0.215, 0.255], [0.42, 0.45, 0.51]], amber: [[0.56, 0.28, 0.06], [0.90, 0.59, 0.20]], glow: [[0.15, 0.56, 0.49], [0.50, 0.95, 0.83]],
};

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
    shadow: skin(SHADOW_FS), side: skin(SIDE_FS), skin: skin(skinFs(false)), eye: skin(skinFs(true)), hole: skin(HOLE_FS), cast: new Program(gl, CAST_VS, CAST_FS, ATTRIBS), liquid: new Program(gl, LIQUID_VS, LIQUID_FS),
    patch: new Program(gl, PATCH_VS, PATCH_FS, ['aPatch', 'aC']), drop: new Program(gl, DROP_VS, DROP_FS, ['aDrop', 'aC']), crumb: new Program(gl, CRUMB_VS, CRUMB_FS, ['aPos', 'aC', 'aBit']),
    none: new Tex(gl, 1, 1, new Uint8Array(4)),
  };
}
/** Programs are shared by all creatures. Call early: compiling them takes a moment. */
export function warmCreatures(gl: GL): Kit {
  if (kit?.gl !== gl) kit = { gl, made: makeKit(gl) };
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
  /** Lights that the others here give. Its own and the glow-worms it finds by itself. Null: nobody says. */
  lights: readonly Light[] | null = null;
  /** How dark it is around it, 0..1. Null: as dark as its page is. */
  dark: number | null = null;
  /** Part of a heap: no ground hides its feet or takes its shadow. low: it lies at the very bottom. */
  piled = false; low = false;
  /** Far away: no soft shadow, and nothing round its feet. */
  plain = false;
  /** Seen this much smaller, feet where they are; of itself it grows to 1. */
  size = 1; private readonly nf: Frame = makeFrame();
  /** Colour and strength of all its shadows. */
  shade: [number, number, number, number] = [0.10, 0.17, 0.27, 0.3];
  /** Whose pigments run into its paper once the colour is back. Until somebody says otherwise: those of the page it was drawn on. */
  page: PageId;

  private baked: Baked; private form: Tex; private body: Mesh; private near: Mesh; private eyes: { eye: Eye; /** Nearest other eye. */ other: [Tern, Tern]; first: number; count: number }[] = [];
  private fill: [number, number, number]; private has: [number, number, number, number]; private seed: number; private rect: [number, number, number, number];
  private sprites: Sprites; private dust = new Float32Array(MOTE * MOTES); private dusty: number; private alive = 0; private next = 0; private r = rng(77);
  private rest: Mesh | null = null;
  private own: Baked | null = null; private bleed: [number, number, number, number]; private foot: [number, number, number, number]; private face: [number, number, number] = [0, 0, 0]; private pair: number; private line: number; /** How far it has come out into the grey world. */ private cold = 0;
  private lamps = new Float32Array(4 * LAMPS); private hues = new Float32Array(3 * LAMPS); private readonly lamp: Light = { x: 0, y: 0, r: 0 }; private night = 0; /** How bright its glow burns. */ private burns = 0.4;
  private halos: Bead[]; private halo = new Float32Array(4 * HALOS); private crumbs: Crumbs | null = null;
  private footing = new Footing(); /** See uLoose in glsl.ts. */ private loose = 0; private flowing = 1; /** 0..1, the page's colour in its paper; -1 before the first picture. */ private wash = -1;
  /** Seconds since its last picture, and when that was. */ private passed = 0; private seen = 0;
  private strands = new Float32Array(4 * DROPS); private strandBox = new Float32Array(4);
  private liquid: Liquid; private tint: readonly [RGB, RGB]; private blank: WebGLVertexArrayObject; private hand = 1; /** The vertex nearest the middle of the body. */ private middle = 0;

  constructor(private gl: GL, private ink: InkRenderer, private drawing: Drawing, private rig: Rig, o: { /** Texture pixels per tern; give it the sheet's own for an invisible handover. */ ppt?: number } = {}) {
    const m = MARGIN, w = rig.bounds.w + 2 * m, h = rig.bounds.h + 2 * m, ppt = Math.min(o.ppt ?? 92, MAX_TEXTURE / Math.max(w, h));
    const share = inkShare(drawing);
    this.has = [share.feather > 0 ? 1 : 0, share.graphite > 0 ? 1 : 0, share.amber > 0 ? 1 : 0, share.glow > 0 ? 1 : 0];
    this.baked = ink.bake(drawing.strokes, { x: rig.min.x - m, y: rig.min.y - m, w, h }, ppt);
    this.rect = this.lie();
    this.dusty = share.feather;
    this.fill = fillColor(drawing); this.seed = (drawing.strokes.length * 1.37 + rig.area) % 8; this.page = drawing.pageId;
    // Every drawing takes the colour in its own way, and always the same way.
    const p0 = drawing.strokes[0]?.pts[0], chance = rng(hash(`${drawing.strokes.length} ${rig.area.toFixed(2)} ${p0?.x.toFixed(2)} ${p0?.y.toFixed(2)}`)), turn = -Math.PI / 2 + (chance() - 0.5) * 2.4;
    this.pair = chance();
    const tall = Math.max(0.6, rig.bounds.h), belly = rig.origin.y - rig.torso.y;
    this.bleed = [(belly + lerp(-0.15, 0.6, chance()) * Math.min(rig.torso.r, 0.5 * tall)) / tall, Math.cos(turn), Math.sin(turn), lerp(-0.05, 0.40, chance())];
    this.foot = [rig.min.x + rig.bounds.w / 2, rig.origin.y, Math.max(0.5, rig.bounds.w / 2), tall];
    // Mean depth inside the silhouette: 0.15 for a stick figure, 0.7 for a ball.
    let deep = 0, inside = 0;
    for (const v of rig.sdf.data) if (v > 0) { deep += v; inside++; }
    this.line = clamp((0.38 - deep / Math.max(1, inside)) / 0.2, 0, 1);
    if (rig.eyes.length) {
      const n = rig.eyes.length, x = rig.eyes.reduce((s, e) => s + e.x, 0) / n, y = rig.eyes.reduce((s, e) => s + e.y, 0) / n;
      this.face = [x, y, Math.max(...rig.eyes.map((e) => Math.hypot(e.x - x, e.y - y) + 2.4 * e.r), 0.55)];
    }
    const washes = drawing.strokes.filter((s) => s.tool === 'wash');
    if (washes.length) this.own = ink.bake(washes, this.baked.rect, Math.min(ppt, 14));
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    this.form = new Tex(gl, rig.sdf.w, rig.sdf.h, forms.get(rig) ?? formTexels(rig));
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    const order = paintOrder(rig);
    this.body = new Mesh(gl, LAYOUT, undefined, order, true);
    this.near = this.eyeMesh(drawing, order);
    this.sprites = new Sprites(gl, MOTES);
    const lines = share.glow > 0 ? drawing.strokes.filter((s) => s.tool === 'pen' && s.ink === 'glow') : [];
    this.halos = lines.length ? beads({ ...drawing, strokes: lines }, rig, HALOS) : [];
    this.liquid = new Liquid(drawing, rig); this.blank = gl.createVertexArray()!;
    // Somebody painted without a line runs in the colour of the paint.
    const paint = drawing.strokes.some((s) => s.tool === 'pen') ? undefined : drawing.strokes.find((s) => s.pigment)?.pigment;
    this.tint = paint ? [mixColor(PIGMENT_COLOR[paint], [0, 0, 0], 0.3), PIGMENT_COLOR[paint]] : LIQUID[(Object.keys(share) as InkId[]).reduce((a, b) => (share[b] > share[a] ? b : a), 'ink')];
    let near = Infinity;
    for (let v = 0; v < rig.mesh.pos.length / 2; v++) { const l = Math.hypot(rig.mesh.pos[2 * v]! - rig.torso.x, rig.mesh.pos[2 * v + 1]! - rig.torso.y); if (l < near) { near = l; this.middle = v; } }
    warmCreatures(gl);
  }

  /** Where the ink lies on the sheet. Nobody asks for the material of plain ink. */
  private lie(): [number, number, number, number] {
    const { rect, ppt, color, material } = this.baked;
    if (!this.mixed) material.dispose();
    return [rect.x, rect.y, ppt / color.w, ppt / color.h];
  }
  private get mixed(): boolean { return this.has[0] + this.has[1] + this.has[2] + this.has[3] > 0; }
  /** Texture pixels per tern, and what its textures take, bytes. */
  get ppt(): number { return this.baked.ppt; }
  get bytes(): number { const { color: c } = this.baked, f = this.form; return (this.mixed ? 2 : 1) * 5.33 * c.w * c.h + 4 * f.w * f.h; }
  /** It is seen from nearer now, or from further away: its ink once more, this fine. */
  sharpen(ppt: number): void {
    const { rect } = this.baked, was = this.baked;
    this.baked = this.ink.bake(this.drawing.strokes, rect, Math.min(ppt, MAX_TEXTURE / Math.max(rect.w, rect.h)));
    was.dispose(); this.rect = this.lie();
  }

  /** What flew off `from` flies on, and the colour it had stays: this is what has become of it. Call before that one is disposed of. */
  takeOver(from: CreatureView): void {
    this.crumbs?.dispose(); this.crumbs = from.crumbs; from.crumbs = null;
    this.dust.set(from.dust); this.alive = from.alive; this.next = from.next;
    this.seed = from.seed; this.pair = from.pair; this.page = from.page; this.wash = from.wash; this.cold = from.cold; this.seen = from.seen; this.burns = from.burns; this.lights = from.lights; this.dark = from.dark;
    // The end of a line that was cut off is not an eye.
    if (this.rig.limbs.length < from.rig.limbs.length) this.eyes = this.eyes.filter(({ eye }) => from.eyes.some((q) => Math.hypot(q.eye.x - eye.x, q.eye.y - eye.y) < 0.4));
    this.footing.touch = from.footing.touch; this.hand = from.hand;
  }

  private eyeMesh(d: Drawing, order: Uint16Array): Mesh {
    const all: number[] = [];
    const eyes = readEyes(this.rig, d);
    for (const eye of eyes) {
      const next = eyes.filter((e) => e !== eye).sort((a, b) => Math.hypot(a.x - eye.x, a.y - eye.y) - Math.hypot(b.x - eye.x, b.y - eye.y))[0];
      const tris = around(this.rig, order, eye.x, eye.y, eye.r * 2.2);
      this.eyes.push({ eye, other: next ? [next.x, next.y] : [1e3, 1e3], first: all.length, count: tris.length });
      all.push(...tris);
    }
    return new Mesh(this.gl, LAYOUT, undefined, Uint16Array.from(all), true);
  }

  /** Chalk comes off where it is knocked. */
  puff(x: Tern, y: Tern, n: number, power: number): void { this.add(x, y, Math.round(n * Math.min(1, this.dusty * 2)), power, CHALK); }

  /** Into the bound framebuffer. Mind the order: this covers shadow, paper, eyes and drops of one creature. */
  draw(f: Frame, a: Animator): void {
    if (a.dissolve >= 1) return;
    const { gl } = this, k = warmCreatures(gl), { stage, mind } = a, size = stage.on ? stage.scale : 1;
    this.hand = a.hand; this.passed = Math.max(0, f.time - this.seen); this.seen = f.time;
    if (a.place?.giant && (f.revealR < DAWNS || this.dark)) f = this.pale(f);
    if (this.size !== 1 && a.follows) f = this.grow(f, a.follows);
    const posed = a.stamp !== this.stamp || a !== this.posed;
    this.stamp = a.stamp; this.posed = a;
    if (posed) this.fling(a);
    this.stand(f, a);
    this.light(a);
    blendPremultiplied(gl);
    if (posed) this.body.setVerts(a.verts);
    const px = f.ppt * size, solid = this.paper * this.sweep * Math.max(0, 1 - 2.5 * a.bare), { shade } = this;
    if (solid > 0.01) {
      if (a.dusk.rope < 0.5) this.cast(f, a, k.cast, px, solid);
      if (a.patchCount && (!this.piled || this.low) && !this.plain) { setFrame(k.patch.use(), f).set('uAlong', v2(a.face.c, a.face.s)).set('uShade', v4(shade[0] * 0.6, shade[1] * 0.6, shade[2] * 0.6, 0.86 * solid)); this.sprites.draw(a.patchCount, a.patches); }
      const cast = 0.10 + 0.05 * Math.min(2, this.rig.torso.r);
      if (this.shadow > 0.01 && !this.plain) {
        this.common(k.shadow, f, px).set('uCast', v4(-f.lightX * cast, -f.lightY * cast * 0.8, -f.lightX * 0.8, -f.lightY * 0.6 + 0.55)).set('uShade', shade).set('uPaper', this.shadow * solid);
        this.body.draw();
      }
      // In a heap nobody sees how thick the paper is.
      if (this.sweep >= 1 && !this.piled && !this.plain) {
        const t = 0.055 * (1 - 0.4 * a.edge) * (1 - 0.35 * this.wash);
        this.common(k.side, f, px).set('uCast', v4(-f.lightX * t, -f.lightY * t, 0, 0)).set('uPaper', solid);
        this.body.draw();
      }
    }
    this.stains(f, a, k.liquid);
    if (this.halos.length && solid > 0.01) this.shine(f, a, k.drop, solid);
    if (a.threadCount) this.resin(f, a, k.liquid);
    if (a.ink > 0) {
      this.surface(k.skin, f, a, px); this.body.draw();
      if (this.eyes.length && this.awake) {
        if (posed) this.near.setVerts(a.verts);
        this.surface(k.eye, f, a, px).set('uGaze', v4(mind.gazeX * (stage.on ? Math.sign(stage.dir) || 1 : a.heading), mind.gazeY, Math.max(mind.wide, 0.6 * this.night), mind.you));
        for (const { eye: e, other, first, count } of this.eyes) {
          k.eye.set('uEye', v4(e.x, e.y, e.r, mind.lid)).set('uPupil', v4(e.px, e.py, e.pr, e.ring ? 1 : 0)).set('uOther', other).set('uRim', v3(e.w, e.h, e.square));
          this.near.draw(gl.TRIANGLES, count, first);
        }
      }
    }
    this.drops(f, a, k.liquid);
    if (this.alive > 0) this.motes(f, k.drop);
    if (this.crumbs?.flying) this.scatter(f, a, k.crumb);
  }

  private stamp = -1; private posed: Animator | null = null;
  /** The last page's light: without colour where everything has been rubbed out, and by night the warm one of page `dark`,
   * because what the night takes is taken in the shader and blue on blue would be neon. */
  private pale(f: Frame): Frame {
    const d = Object.assign(this.nf, f), k = clamp(f.revealR / DAWNS, 0, 1);
    for (let i = 0; i < 3; i++) this.daylight[i] = lerp(1, lerp(f.lightColor[i]!, LAMPLIT[i]!, this.dark ?? 0), k);
    d.lightColor = this.daylight;
    return d;
  }
  private readonly daylight: RGB = [1, 1, 1];
  private grow(f: Frame, b: { x: Tern; y: Tern }): Frame {
    const k = (this.size = Math.abs(1 - this.size) < 0.004 ? 1 : damp(this.size, 1, 5, Math.min(this.passed, 0.05))), d = Object.assign(this.nf, f);
    d.ppt = f.ppt * k; d.camX = b.x - (b.x - f.camX) / k; d.camY = b.y - (b.y - f.camY) / k;
    return d;
  }

  /** Only the ink on its way: once more on top, where the open sheet hides the world it runs through. */
  drawRunning(f: Frame, a: Animator): void { if (a.running && a.dissolve < 1) { blendPremultiplied(this.gl); this.drops(f, a, warmCreatures(this.gl).liquid); } }

  /** The hole it leaves in the sheet. open 0..1. The first call remembers where: make it while the drawing still lies flat. */
  drawHole(f: Frame, a: Animator, open: number): void {
    this.rest ??= new Mesh(this.gl, LAYOUT, a.verts.slice(), paintOrder(this.rig));
    this.loose = 1;
    this.common(warmCreatures(this.gl).hole, f, f.ppt * a.stage.scale).set('uCast', v4(0, 0, 0, 0)).set('uOpen', open);
    this.rest.draw();
  }

  /** The ground around it, how it stands there, and how much of the page's colour has reached it. */
  private stand(f: Frame, a: Animator): void {
    const b = a.follows, { footing, rig: { bounds } } = this;
    if (!b) return;
    const reach = 0.6 * bounds.w + 1, far = 1.1 * bounds.h * Math.min(2, Math.abs(f.lightX / f.lightY)), ink = b.mode === 'ink', x0 = ink ? Math.min(b.inkFrom.x, b.inkTo.x) : b.x, x1 = ink ? Math.max(b.inkFrom.x, b.inkTo.x) : b.x;
    // Nobody can hide behind a thread.
    const web = a.place?.web, g = a.floorAt(b.x), flying = b.mode === 'air' || b.mode === 'swim' || ink, hole = isVoid(g) || flying && (web || a.place?.shades) !== undefined && b.y > g + 0.6;
    if (!this.piled) footing.read(web && flying ? (x) => (x > web.x0 && x < web.x1 ? VOID : a.floorAt(x)) : a.floorAt, x0 - reach - (f.lightX > 0 ? far : 0), x1 + reach + (f.lightX < 0 ? far : 0));
    if (this.piled) footing.stand(b.x, g, 0);
    else if (!flying) footing.stand(b.x, b.y - b.settle, b.mode === 'topple' ? 0 : b.slope);
    else if (hole) footing.stand(b.x, Math.min(footing.heights[0]!, footing.heights[FLOOR - 1]!), 0);
    else footing.stand(b.x, g, (a.floorAt(b.x + 0.4) - a.floorAt(b.x - 0.4)) / 0.8);
    if (!this.piled) footing.weigh(!flying, this.passed);
    this.loose = this.piled || a.stage.on || b.grab || b.blown || a.face.k > 0.4 || a.dusk.rope > 0.5 ? 1 : flying && (hole || ink && !a.home) || b.wet > 0 ? -1 : 0;
    const [sx, sy] = footing.base, q = a.stage.on ? 0 : a.place?.giant ? 1 : f.revealR < 0 ? 0 : f.revealR >= 1e5 ? 1 : f.revealR > Math.hypot(sx - f.revealX, sy - f.revealY) + 0.4 ? 1 : 0;
    // Whoever is already here when the page opens in colour has had it all along.
    this.wash = this.wash < 0 ? q : q ? Math.min(1, this.wash + this.passed / WASH_S) : f.revealR < 0 && !a.place?.giant ? 0 : this.wash;
    this.cold = (a.stage.on ? a.stage.abroad : 1) * (1 - this.wash);
  }

  /** How dark it is, and who shines on it. */
  private light(a: Animator): void {
    const { lamps: l, lamp } = this, b = a.follows, page = a.place, out = a.stage.on ? a.stage.abroad : 1;
    this.night = out * (this.dark ?? (NIGHTLY[page?.id ?? 'shore'] ?? 0) * lerp(1, STAYS, Math.max(0, this.wash)));
    // Brighter in motion, and by day only a shimmer.
    this.burns = damp(this.burns, lerp(0.34, 0.95, this.night) + (b ? 0.22 * Math.min(1, Math.abs(b.vx) / b.a.walkSpeed) : 0), 3, this.passed);
    this.surface_ = page?.shy || page?.giant ? waterAt(page, b?.x ?? 0)?.rect.y0 ?? 1e9 : 1e9;
    l.fill(0);
    if (!b || this.night === 0) return;
    const t = page?.things, worms = page?.swarm;
    let n = 0;
    lamp.x = lamp.y = 1e9;
    if (shines(b)) { lampOf(b, lamp); this.put(n++, lamp.x, lamp.y, 0.8 * lamp.r, 0.3, LAMP); }
    if (worms && t) this.put(n++, t.swarm.x, t.swarm.y, worms.reach * 1.5, 1, WORMS);
    if (this.lights) for (const q of this.lights) if (n < LAMPS && Math.abs(q.x - lamp.x) + Math.abs(q.y - lamp.y) > 0.05 && !(worms && t && Math.abs(q.x - t.swarm.x) + Math.abs(q.y - t.swarm.y) < 0.05) && Math.abs(q.x - b.x) < q.r + this.rig.bounds.w) this.put(n++, q.x, q.y, q.r, 0.9, LAMP);
  }
  private put(n: number, x: Tern, y: Tern, r: Tern, k: number, c: RGB): void { const l = this.lamps; l[4 * n] = x; l[4 * n + 1] = y; l[4 * n + 2] = r; l[4 * n + 3] = k; this.hues.set(c, 3 * n); }
  /** The mist of light around its glowing lines. */
  private shine(f: Frame, a: Animator, p: Program, solid: number): void {
    const { halos, halo, night } = this, k = (1 + 0.07 * Math.sin(f.time * 2.1)) * this.burns * solid * lerp(0.05, 0.17, night) * Math.max(0, 1 - 3 * a.progress);
    halos.forEach((q, i) => { halo[4 * i] = place(a.verts, q, 0); halo[4 * i + 1] = place(a.verts, q, 1); halo[4 * i + 2] = HALO * lerp(0.8, 1.1, night); halo[4 * i + 3] = a.verts[q.a * STRIDE + 6]! < -0.3 ? 0 : k; });
    setFrame(p.use(), f).set('uTint', v4(LAMP[0], LAMP[1], LAMP[2], 3)); this.sprites.draw(halos.length, halo);
  }
  /** What the hand has rubbed out is on its way to it, or comes home. */
  private scatter(f: Frame, a: Animator, p: Program): void {
    const t = a.place?.things, b = a.follows, n = this.crumbs!.step(Math.min(this.passed, a.shed?.t ?? 0.1), a.verts, t && t.handX > -90 ? t.handX : (b?.x ?? 0) - 9, t && t.handX > -90 ? t.handY : b?.y ?? 0);
    if (!n) return;
    const home = a.flowing, [c, d] = this.tint;
    setFrame(p.use(), f).set('uPen', home ? v3(d[0] + 0.12 * this.night, d[1] + 0.16 * this.night, d[2] + 0.28 * this.night) : v3(lerp(c[0], 0.62, 0.6), lerp(c[1], 0.66, 0.6), lerp(c[2], 0.78, 0.6))).set('uWhite', v3(0.74, 0.79, 0.90));
    this.crumbs!.draw(n);
  }

  /** Its shape on the ground, away from the sun. The depth buffer keeps two legs from darkening the same spot twice. */
  private cast(f: Frame, a: Animator, p: Program, px: number, solid: number): void {
    const b = a.follows, { gl, footing } = this, lift = b ? footing.base[1] - (a.stage.on ? a.stage.y : b.y) : 9;
    if (!b || this.piled || this.shadow * solid < 0.1 || lift > 7 || f.quality === 0 || a.running || a.stage.on && a.stage.feet === 0 || b.mode === 'air' && this.loose < 0 || b.wet > 0.2 || a.face.k > 0.3) return;
    // What it walks over are bodies.
    const g = a.place?.giant; if (g && a.place!.things?.stair && b.y < -0.4 && b.x > g.stair.x0 && b.x < g.stair.x1 + 1) return;
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.depthMask(true);
    this.common(p, f, px).set('uThrow', v2(clamp(f.lightX / Math.min(-0.3, f.lightY), -1.9, 1.9), 0.27)).set('uShade', v4(this.shade[0], this.shade[1], this.shade[2], lerp(0.24, 0.36, Math.max(0, this.wash)) * this.shadow * (1 - Math.max(0, lift) / 7))).set('uPaper', solid);
    this.body.draw();
    gl.depthMask(false); gl.disable(gl.DEPTH_TEST); gl.depthMask(true);
  }

  private common(p: Program, f: Frame, px: number): Program {
    const { footing: g } = this;
    return setFrame(p.use(), f).set('uForm', this.form).set('uInk', this.baked.color.tex).set('uGrain', this.ink.grain).set('uRect', this.rect)
      .set('uFill', this.fill).set('uLine', this.line).set('uHand', this.hand).set('uSeed', this.seed).set('uPx', px).set('uWash', Math.max(0, this.wash)).set('uCold', this.cold)
      .set('uSpan', g.span).set('uFloor', g.floor).set('uTouch', g.touch).set('uHole', g.holes).set('uHoles', g.count).set('uBase', g.base).set('uLoose', this.loose).set('uDark', this.night).set('uLamp', this.lamps).set('uHue', this.hues).set('uGlow', this.has[3] ? this.burns : 0);
  }
  private surface(p: Program, f: Frame, a: Animator, px: number): Program {
    const { torso: t, bounds: { w, h } } = this.rig, e = a.verts, m = this.middle * STRIDE;
    const [pa, pb] = PIGMENTS[this.page][Math.floor(this.pair * PIGMENTS[this.page].length)]!;
    return this.common(p, f, px).set('uPigA', pa).set('uPigB', pb).set('uBleed', this.bleed).set('uFoot', this.foot).set('uFace', this.face).set('uOwn', this.own?.color.tex ?? warmCreatures(this.gl).none).set('uOwned', this.own ? 1 : 0).set('uMat', this.mixed ? this.baked.material.tex : warmCreatures(this.gl).none).set('uHas', this.has).set('uCast', v4(0, 0, 0, 0)).set('uPaper', this.paper).set('uSweep', v3(this.sweep * 1.12, t.x, t.y))
      .set('uGleam', v2(this.gleam, 0.55 * Math.max(w, h))).set('uFlat', this.volume).set('uTurn', a.edge).set('uBody', v3(e[m]!, e[m + 1]!, 0.5 * Math.hypot(w, h))).set('uWet', v3(a.bare, a.bare, a.ink)).set('uRub', a.flowing ? 0 : 1).set('uLineInk', this.tint[0]).set('uTwine', a.winds).set('uKept', this.night * (1 - 0.6 * (a.follows?.wet ?? 0)));
  }

  private drops(f: Frame, a: Animator, p: Program): void {
    const b = a.follows, { liquid } = this;
    if (!b || !a.running) return;
    if (a.homeward) liquid.flee(a.dissolve, a.verts, this.hand, a.sheet); else liquid.fall(a.progress, a.verts, this.hand, b.inkFrom, b.inkTo, a.groundAt);
    this.flowing = a.homeward ? 1 : -1;
    this.pour(f, p, liquid.drops, liquid.box, 0);
  }
  private stains(f: Frame, a: Animator, p: Program): void {
    if (!a.running) this.liquid.rest(this.passed);
    if (this.liquid.wet > 0) this.pour(f, p, this.liquid.stain, this.liquid.stainBox, this.liquid.wet);
  }
  /** Threads between the trunk and the feet that have let go of it. */
  private resin(f: Frame, a: Animator, p: Program): void {
    const { strands, strandBox: box } = this, { threads } = a;
    strands.fill(0); box[0] = box[1] = 1e9; box[2] = box[3] = -1e9;
    for (let i = 0; i < Math.min(THREADS, a.threadCount); i++) for (let e = 0; e < 2; e++) {
      const o = 4 * (2 * i + e), x = threads[5 * i + 2 * e]!, y = threads[5 * i + 2 * e + 1]!, w = threads[5 * i + 4]!;
      strands[o] = x; strands[o + 1] = y; strands[o + 2] = 1.5 * w; strands[o + 3] = e ? 0 : w;
      box[0] = Math.min(box[0]!, x - 0.3); box[1] = Math.min(box[1]!, y - 0.3); box[2] = Math.max(box[2]!, x + 0.3); box[3] = Math.max(box[3]!, y + 0.3);
    }
    const mine = this.tint; this.tint = LIQUID.amber; this.flowing = 1;
    this.pour(f, p, strands, box, 0);
    this.tint = mine;
  }
  private pour(f: Frame, p: Program, drops: Float32Array, box: Float32Array, dry: number): void {
    if (box[2]! < box[0]!) return;
    this.common(p, f, f.ppt).set('uBox', box).set('uDrop', drops).set('uBow', dry > 0 || drops === this.strands ? STRAIGHT : this.liquid.bows).set('uDeep', this.tint[0]).set('uThin', this.tint[1]).set('uDry', dry).set('uLoose', this.flowing).set('uGlow', dry === 0 && this.tint === LIQUID.glow ? this.burns : 0);
    this.gl.bindVertexArray(this.blank); this.gl.drawArraysInstanced(this.gl.TRIANGLE_STRIP, 0, 4, LIQUID_TILES * LIQUID_TILES); this.gl.bindVertexArray(null);
  }

  /** What a landing or a good shake sends flying. */
  private fling(a: Animator): void {
    if (a.fresh && a.shed) { a.fresh = false; const t = a.place?.things, b = a.follows; (this.crumbs ??= new Crumbs(this.gl)).burst(this.drawing, this.rig, a.shed, a.verts, a.hand, t && t.handX > -90 ? Math.max(t.handX, a.eyeX - 14) : (b?.x ?? 0) - 9, b?.y ?? 0); }
    if (a.grazed) { a.grazed = false; (this.crumbs ??= new Crumbs(this.gl)).graze(a.verts, a.heading); }
    if (a.dusk.bubbles) { this.add(a.eyeX + 0.3 * a.heading, a.eyeY + 0.25, a.dusk.bubbles, 0.5, BUBBLE); a.dusk.bubbles = 0; }
    for (let i = 0; i < a.stepCount; i++) { const s = a.steps[i]!; this.puff(s.x, s.y, 3, 0.5 + s.strength); }
    if (a.thud > 0) { for (let i = 0; i < a.patchCount; i++) this.add(a.patches[4 * i]!, a.patches[4 * i + 1]!, Math.round((2 + 5 * a.thud) * Math.min(1, 4 / a.patchCount)), 0.9 + 1.5 * a.thud, DUST); a.thud = 0; }
    if (a.spray > 0) { const n = a.bare > 0.2 || a.spray > 1 ? 12 : 7, { rig: { mesh } } = this; for (let i = 0; i < n; i++) { const v = Math.floor(this.r() * (mesh.pos.length / 2)) * STRIDE; this.add(a.verts[v]!, a.verts[v + 1]!, 1, a.bare > 0.2 || a.spray > 1 ? 3.4 : 2, a.bare > 0.2 ? DROP : a.spray > 1 ? WATER : DUST); } a.spray = 0; }
  }
  private add(x: Tern, y: Tern, n: number, power: number, kind: number): void {
    const { r, dust } = this, drop = kind === DROP || kind === WATER;
    for (let i = 0; i < n; i++) {
      const o = MOTE * this.next, a = drop ? 3.1416 * (1 + r()) : r() * 6.2832, v = drop ? 0.5 + 0.5 * r() : r();
      this.next = (this.next + 1) % MOTES; this.alive = 1.5;
      dust[o] = x + (drop ? 0 : (r() - 0.5) * 0.5); dust[o + 1] = y - 0.1 * r(); dust[o + 2] = Math.cos(a) * power * v; dust[o + 3] = drop ? Math.sin(a) * power * v - 1 : -0.4 - power * 0.6 * r();
      dust[o + 4] = drop ? 0.03 + 0.06 * r() * r() : 0.07 + 0.2 * r() * r(); dust[o + 5] = 1; dust[o + 6] = kind;
      if (kind === BUBBLE) { dust[o + 2] = 0.6 * (r() - 0.5); dust[o + 3] = -1.1 - 0.9 * r(); dust[o + 4] = 0.10 + 0.17 * r() * r(); dust[o + 1]! += 0.5 * i * r(); this.alive = 5; }
    }
  }
  /** Height of the water over it: bubbles end there. */ private surface_ = -1e9;
  private motes(f: Frame, p: Program): void {
    const { dust, sprites } = this, { data } = sprites, dt = Math.min(f.dt, 0.05);
    this.alive -= dt;
    setFrame(p.use(), f);
    for (let kind = CHALK; kind <= BUBBLE; kind++) {
      const drop = kind === DROP || kind === WATER, air = kind === BUBBLE;
      let n = 0;
      for (let i = 0; i < MOTES; i++) {
        const o = MOTE * i;
        if (dust[o + 6] !== kind || dust[o + 5]! <= 0) continue;
        dust[o]! += (dust[o + 2]! + (drop ? 0 : 0.25 * f.windX)) * dt; dust[o + 1]! += dust[o + 3]! * dt;
        if (air) { dust[o]! += 0.35 * Math.sin(f.time * 3.1 + i) * dt; dust[o + 5]! -= 0.24 * dt; if (dust[o + 1]! < this.surface_) dust[o + 5] = 0; }
        else if (drop) { dust[o + 3]! += 22 * dt; dust[o + 5]! -= 2 * dt; if (dust[o + 1]! > this.footing.base[1] + 0.1) dust[o + 5] = 0; }
        else { dust[o + 2]! *= 1 - 2.5 * dt; dust[o + 3]! += (0.12 - dust[o + 3]! * 2.5) * dt; dust[o + 4]! += 0.1 * dt; dust[o + 5]! = Math.max(0, dust[o + 5]! - 0.8 * dt); }
        data[4 * n] = dust[o]!; data[4 * n + 1] = dust[o + 1]!; data[4 * n + 2] = dust[o + 4]!; data[4 * n + 3] = dust[o + 5]!; n++;
      }
      if (!n) continue;
      const [cr, cg, cb] = air ? AIR : kind === WATER ? POOL : kind === DROP ? this.tint[0] : kind === CHALK ? WHITE : SAND;
      const lit = air ? 1 : 1 - 0.45 * this.night;
      p.set('uTint', v4(cr * lit, cg * lit, cb * lit, air ? 2 : drop ? 0 : 1)); sprites.draw(n);
    }
  }

  dispose(): void { this.baked.dispose(); this.own?.dispose(); this.form.dispose(); this.body.dispose(); this.near.dispose(); this.rest?.dispose(); this.crumbs?.dispose(); this.sprites.dispose(); this.gl.deleteVertexArray(this.blank); }
}
