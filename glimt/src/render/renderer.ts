import {
  BUILD_PERIOD, EXIT_TICKS, MINE_PERIOD, S_BASH, S_BLOCK, S_BUILD, S_BURN, S_CLIMB, S_DEAD, S_DIG, S_EXIT, S_FALL,
  S_FLOAT, S_HOIST, S_JUMP, S_MINE, S_SAVED, S_SHRUG, S_SPLAT, S_WALK, HOIST_TICKS,
} from '../sim/constants';
import type { PathPreview } from '../sim/preview';
import type { Sim, Walker } from '../sim/sim';
import { ANCHOR_X, ANCHOR_Y, ANIMS, CELL, TIPS, buildAtlas } from './atlas';
import { batch, bindTarget, caps, drawBatch, freeTarget, fullscreen, program, target, texture, type Batch, type GL, type Program, type Target } from './gl';
import { Particles } from './particles';
import * as SH from './shaders';
import type { Theme } from './theme';

export interface View {
  x: number; // world x at the left edge of the screen
  y: number; // world y at the top edge
  scale: number; // CSS px per level unit
}

export interface Aim {
  x: number;
  y: number;
  color: number[];
  strength: number;
  path: PathPreview | null; // where the aimed walker would go with the selected skill
}

export interface FrameInput {
  sim: Sim;
  alpha: number; // interpolation between previous and current tick
  time: number;
  view: View;
  aim: Aim | null;
  rewind: number;
  fade: number;
  exitPulse: number[];
  entranceOpen: number;
  flash: Map<number, number>; // walker id -> flash 0..1
}

interface TLight {
  x: number;
  y: number;
  r: number;
  c: number[];
  i: number;
  life: number;
  max: number;
}
interface TRing {
  x: number;
  y: number;
  size: number;
  c: number[];
  life: number;
  max: number;
}

const WARN = [1, 0.38, 0.16]; // look-ahead ends in bedrock or death
const DOT_START = 8; // first path dot, clear of the aim ring
const DOT_GAP = 6;
type PushF = (x: number, y: number, size: number, type: number, p4: number[], c: number[]) => void;

function frameOf(w: Walker): number {
  const a = (name: string, i: number) => {
    const an = ANIMS[name];
    return an.start + (((Math.floor(i) % an.count) + an.count) % an.count);
  };
  const clampA = (name: string, i: number) => {
    const an = ANIMS[name];
    return an.start + Math.min(an.count - 1, Math.max(0, Math.floor(i)));
  };
  switch (w.st) {
    case S_WALK:
      return a('walk', w.age / 1.2);
    case S_FALL:
      return a('fall', w.age / 2);
    case S_FLOAT:
      return a('float', w.age / 4);
    case S_CLIMB:
      return a('climb', w.age / 2);
    case S_HOIST:
      return clampA('hoist', (w.t / HOIST_TICKS) * 4);
    case S_BLOCK:
      return a('block', w.age / 5);
    case S_BUILD:
      return a('build', (((w.t - 1) % BUILD_PERIOD) / BUILD_PERIOD) * 8);
    case S_SHRUG:
      return a('shrug', w.t / 4);
    case S_BASH:
      return a('bash', (w.t - 1) * 1);
    case S_MINE:
      return a('mine', (((w.t - 1) % MINE_PERIOD) / MINE_PERIOD) * 8);
    case S_DIG:
      return a('dig', w.t - 1);
    case S_JUMP:
      return clampA('jump', w.jt < 2 ? 0 : w.jt < 6 ? 1 : w.jt < 12 ? 2 : 3);
    case S_SPLAT:
      return clampA('splat', w.t / 3);
    case S_BURN:
      return clampA('burn', w.t / 3);
    case S_EXIT:
      return clampA('exit', (w.t / EXIT_TICKS) * 8);
  }
  return ANIMS.walk.start;
}

export class Renderer {
  readonly gl: GL;
  readonly particles = new Particles();
  private hdr: boolean;
  private pBake: Program;
  private pTerrain: Program;
  private pBg: Program;
  private pHazard: Program;
  private pSprite: Program;
  private pPoint: Program;
  private pLight: Program;
  private pFx: Program;
  private pDown: Program;
  private pUp: Program;
  private pComp: Program;
  private bRect: Batch;
  private bSprite: Batch;
  private bPoint: Batch;
  private bLight: Batch;
  private bFx: Batch;
  private atlasTex: WebGLTexture;
  private atlasGrid: [number, number];
  private maskTex: WebGLTexture | null = null;
  private maskRG: Uint8Array | null = null;
  private alb: Target | null = null;
  private scene: Target | null = null;
  private light: Target | null = null;
  private blooms: Target[] = [];
  private w = 1;
  private h = 1;
  private cssW = 1;
  private cssH = 1;
  dpr = 1;
  renderScale = 1;
  private sim: Sim | null = null;
  private theme: Theme | null = null;
  private lights: TLight[] = [];
  private rings: TRing[] = [];

  constructor(readonly canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, premultipliedAlpha: true, powerPreference: 'high-performance' });
    if (!gl) throw new Error('WebGL2 ikke tilgængelig');
    this.gl = gl;
    this.hdr = caps(gl).hdr;
    this.pBake = program(gl, SH.VS_FULL, SH.FS_BAKE);
    this.pTerrain = program(gl, SH.VS_RECT, SH.FS_TERRAIN);
    this.pBg = program(gl, SH.VS_FULL, SH.FS_BG);
    this.pHazard = program(gl, SH.VS_RECT, SH.FS_HAZARD);
    this.pSprite = program(gl, SH.VS_SPRITE, SH.FS_SPRITE);
    this.pPoint = program(gl, SH.VS_POINT, SH.FS_POINT);
    this.pLight = program(gl, SH.VS_POINT, SH.FS_LIGHT);
    this.pFx = program(gl, SH.VS_FX, SH.FS_FX);
    this.pDown = program(gl, SH.VS_FULL, SH.FS_DOWN);
    this.pUp = program(gl, SH.VS_FULL, SH.FS_UP);
    this.pComp = program(gl, SH.VS_FULL, SH.FS_COMPOSITE);
    this.bRect = batch(gl, [4, 4], 64);
    this.bSprite = batch(gl, [4, 4, 2], 512);
    this.bPoint = batch(gl, [3, 4], 3000);
    this.bLight = batch(gl, [3, 4], 600);
    this.bFx = batch(gl, [4, 4, 4], 512);
    const at = buildAtlas();
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    this.atlasTex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.atlasTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, at.canvas);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    this.atlasGrid = [at.cols, at.rows];
  }

  get isHDR(): boolean {
    return this.hdr;
  }

  resize(cssW: number, cssH: number, dpr: number, renderScale = this.renderScale): void {
    this.cssW = cssW;
    this.cssH = cssH;
    this.dpr = dpr;
    this.renderScale = renderScale;
    const k = dpr * renderScale;
    const w = Math.max(1, Math.round(cssW * k));
    const h = Math.max(1, Math.round(cssH * k));
    this.canvas.width = Math.max(1, Math.round(cssW * dpr));
    this.canvas.height = Math.max(1, Math.round(cssH * dpr));
    if (w === this.w && h === this.h && this.scene) return;
    this.w = w;
    this.h = h;
    const gl = this.gl;
    freeTarget(gl, this.scene);
    freeTarget(gl, this.light);
    this.blooms.forEach((t) => freeTarget(gl, t));
    this.scene = target(gl, w, h, this.hdr);
    this.light = target(gl, w / 3, h / 3, this.hdr);
    this.blooms = [];
    let bw = w / 2;
    let bh = h / 2;
    for (let i = 0; i < 5; i++) {
      this.blooms.push(target(gl, bw, bh, this.hdr));
      bw /= 2;
      bh /= 2;
    }
  }

  setLevel(sim: Sim, theme: Theme): void {
    const gl = this.gl;
    this.sim = sim;
    this.theme = theme;
    this.lights = [];
    this.rings = [];
    this.particles.n = 0;
    const { w, h } = sim.def;
    if (this.maskTex) gl.deleteTexture(this.maskTex);
    this.maskRG = new Uint8Array(w * h * 2);
    this.fillRG(sim, 0, 0, w - 1, h - 1);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    this.maskTex = texture(gl, w, h, gl.RG8, gl.RG, gl.UNSIGNED_BYTE, gl.LINEAR, this.maskRG);
    sim.terrain.clearDirty();
    // Bake the rock albedo once per level, at two texels per unit.
    freeTarget(gl, this.alb);
    this.alb = target(gl, w * 2, h * 2, false);
    bindTarget(gl, this.alb);
    gl.disable(gl.BLEND);
    const p = this.pBake;
    gl.useProgram(p.p);
    gl.uniform2f(p.u.uSize, w, h);
    gl.uniform1f(p.u.uSeed, (sim.def.seed % 97) * 0.731);
    gl.uniform3fv(p.u.uA, theme.earthA);
    gl.uniform3fv(p.u.uB, theme.earthB);
    gl.uniform3fv(p.u.uC, theme.earthC);
    gl.uniform3fv(p.u.uVein, theme.vein);
    gl.uniform1f(p.u.uVeinAmt, theme.veinAmt);
    gl.uniform1i(p.u.uWorld, sim.def.world);
    fullscreen(gl);
  }

  /** Re-binds to a sim object that replaced the old one (e.g. after restart) without re-baking. */
  rebind(sim: Sim): void {
    this.sim = sim;
    this.syncMask(true);
  }

  addLight(x: number, y: number, r: number, c: number[], i: number, life: number): void {
    if (this.lights.length < 120) this.lights.push({ x, y, r, c, i, life, max: life });
  }

  ring(x: number, y: number, size: number, c: number[], life = 0.5): void {
    if (this.rings.length < 80) this.rings.push({ x, y, size, c, life, max: life });
  }

  /** Aim look-ahead: a dot every few units along the path, fading toward its end marker. */
  private pushPath(path: PathPreview, c: number[], pushF: PushF): void {
    const P = path.points;
    let len = 0;
    for (let i = 2; i < P.length; i += 2) len += Math.hypot(P[i] - P[i - 2], P[i + 1] - P[i - 1]);
    const fadeTo = path.end.kind === 'open' ? 0.1 : 0.4;
    let s = 0;
    let next = DOT_START;
    for (let i = 2; i < P.length && next <= len; i += 2) {
      const dx = P[i] - P[i - 2];
      const dy = P[i + 1] - P[i - 1];
      const seg = Math.hypot(dx, dy);
      for (; seg > 0 && next <= s + seg; next += DOT_GAP) {
        const k = (next - s) / seg;
        const u = next / len;
        pushF(P[i - 2] + dx * k, P[i - 1] + dy * k - 1.5, 2.8, 6, [1 - (1 - fadeTo) * u, next * 0.22, 0, 0], c);
      }
      s += seg;
    }
    const e = path.end;
    if (e.kind === 'clang' || e.kind === 'die') pushF(e.x, e.y - 2, 6.5, 7, [1, 0, 0, 0], WARN);
    else if (e.kind === 'done') pushF(P[P.length - 2], P[P.length - 1] - 1.5, 7.5, 7, [0, 0, 0, 0], c);
  }

  /** R = smoothed coverage (3x3 tent) for soft, round edges; G = material id for texelFetch. */
  private fillRG(sim: Sim, x0: number, y0: number, x1: number, y1: number): void {
    const T = sim.terrain;
    const m = T.mask;
    const rg = this.maskRG!;
    const W = T.w;
    const H = T.h;
    const at = (x: number, y: number) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : m[y * W + x] ? 1 : 0);
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const i = y * W + x;
        const c =
          4 * at(x, y) +
          2 * (at(x - 1, y) + at(x + 1, y) + at(x, y - 1) + at(x, y + 1)) +
          at(x - 1, y - 1) + at(x + 1, y - 1) + at(x - 1, y + 1) + at(x + 1, y + 1);
        rg[i * 2] = Math.round((c / 16) * 255);
        rg[i * 2 + 1] = m[i];
      }
    }
  }

  private syncMask(all = false): void {
    const sim = this.sim;
    const gl = this.gl;
    if (!sim || !this.maskTex || !this.maskRG) return;
    const T = sim.terrain;
    let x0 = T.dx0;
    let y0 = T.dy0;
    let x1 = T.dx1;
    let y1 = T.dy1;
    if (all) {
      x0 = 0;
      y0 = 0;
      x1 = T.w - 1;
      y1 = T.h - 1;
    }
    if (x0 > x1) return;
    // coverage is a 3x3 tent of the mask, so a change reaches one texel further
    x0 = Math.max(0, x0 - 1);
    y0 = Math.max(0, y0 - 1);
    x1 = Math.min(T.w - 1, x1 + 1);
    y1 = Math.min(T.h - 1, y1 + 1);
    const rg = this.maskRG;
    this.fillRG(sim, x0, y0, x1, y1);
    gl.bindTexture(gl.TEXTURE_2D, this.maskTex);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, T.w);
    gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, x0);
    gl.pixelStorei(gl.UNPACK_SKIP_ROWS, y0);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, x0, y0, x1 - x0 + 1, y1 - y0 + 1, gl.RG, gl.UNSIGNED_BYTE, rg);
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
    gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0);
    gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
    T.clearDirty();
  }

  frame(f: FrameInput, dt: number): void {
    const gl = this.gl;
    const sim = f.sim;
    const th = this.theme;
    if (!th || !this.scene || !this.light || !this.alb || !this.maskTex) return;
    this.sim = sim;
    this.syncMask();
    this.particles.update(dt);
    for (const l of this.lights) l.life -= dt;
    this.lights = this.lights.filter((l) => l.life > 0);
    for (const r of this.rings) r.life -= dt;
    this.rings = this.rings.filter((r) => r.life > 0);

    const def = sim.def;
    const v = f.view;
    const S = v.scale * this.dpr * this.renderScale; // render px per unit
    const cam = [v.x, v.y, (2 * v.scale) / this.cssW, (2 * v.scale) / this.cssH];
    const t = f.time;
    const lerp = (w: Walker) => [w.px + (w.x - w.px) * f.alpha, w.py + (w.y - w.py) * f.alpha];

    // ---------- light pass ----------
    const L = this.bLight;
    let n = 0;
    const pushL = (x: number, y: number, r: number, c: number[], k: number) => {
      if (n >= 600) return;
      const o = n++ * 7;
      L.data[o] = x;
      L.data[o + 1] = y;
      L.data[o + 2] = r;
      L.data[o + 3] = c[0] * k;
      L.data[o + 4] = c[1] * k;
      L.data[o + 5] = c[2] * k;
      L.data[o + 6] = 1;
    };
    const warm = [1, 0.74, 0.42];
    for (const w of sim.walkers) {
      if (w.st === S_DEAD || w.st === S_SAVED) continue;
      const [x, y] = lerp(w);
      let k = 0.85;
      if (w.st === S_SPLAT || w.st === S_BURN) k = 0.85 * (1 - w.t / 24) + (w.t < 4 ? 1.5 : 0);
      if (w.st === S_EXIT) k = 1.2 * (1 - w.t / EXIT_TICKS);
      pushL(x, y - 6, 52, warm, k);
    }
    def.exits.forEach((e, i) => pushL(e.x, e.y - 14, 120, th.portalRim, 1.1 + (f.exitPulse[i] ?? 0) * 1.5));
    def.exits.forEach((e) => pushL(e.x, e.y - 14, 50, th.portal, 0.8));
    for (const s of def.start) pushL(s.x, s.y - 30, 80, th.entrance, 0.35 + f.entranceOpen * 0.6);
    (def.lamps ?? []).forEach((l) => pushL(l.x, l.y, 105, th.lamp[l.c ?? 0], 1.0));
    for (const z of def.hazards ?? []) {
      const lava = z.kind === 'lava';
      for (let x = z.x + 10; x < z.x + z.w; x += 34) pushL(x, z.y + 4, lava ? 80 : 50, lava ? [1, 0.38, 0.1] : [0.2, 0.6, 0.8], lava ? 1.3 : 0.4);
    }
    for (const l of this.lights) pushL(l.x, l.y, l.r, l.c, l.i * (l.life / l.max));
    const pe = f.aim?.path?.end;
    if (pe && (pe.kind === 'clang' || pe.kind === 'die')) pushL(pe.x, pe.y - 2, 30, WARN, 0.6);
    L.count = n;
    bindTarget(gl, this.light);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(this.pLight.p);
    gl.uniform4fv(this.pLight.u.uCam, cam);
    drawBatch(gl, L);

    // ---------- scene ----------
    bindTarget(gl, this.scene);
    gl.disable(gl.BLEND);
    let p = this.pBg;
    gl.useProgram(p.p);
    gl.uniform2f(p.u.uRes, this.w, this.h);
    gl.uniform2f(p.u.uCamPos, v.x, v.y);
    gl.uniform1f(p.u.uScale, S);
    gl.uniform2f(p.u.uSize, def.w, def.h);
    gl.uniform1f(p.u.uTime, t);
    gl.uniform3fv(p.u.uTop, th.bgTop);
    gl.uniform3fv(p.u.uBot, th.bgBot);
    gl.uniform3fv(p.u.uFar, th.far);
    gl.uniform3fv(p.u.uFog, th.fog);
    gl.uniform3fv(p.u.uMote, th.mote);
    gl.uniform3fv(p.u.uTimber, th.timber ?? th.far);
    gl.uniform1f(p.u.uTimberAmt, th.timber ? 1 : 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.light.tex);
    gl.uniform1i(p.u.uLight, 0);
    fullscreen(gl);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    // fx behind terrain: lamps and portals sit in the cave air
    const F = this.bFx;
    let nf = 0;
    const pushF: PushF = (x, y, size, type, p4, c) => {
      if (nf >= 512) return;
      const o = nf++ * 12;
      F.data[o] = x;
      F.data[o + 1] = y;
      F.data[o + 2] = size;
      F.data[o + 3] = type;
      F.data[o + 4] = p4[0];
      F.data[o + 5] = p4[1];
      F.data[o + 6] = p4[2];
      F.data[o + 7] = p4[3];
      F.data[o + 8] = c[0];
      F.data[o + 9] = c[1];
      F.data[o + 10] = c[2];
      F.data[o + 11] = c[3] ?? 1;
    };
    // crystals bob in the air; lanterns hang still and swing in the shader
    const lantern = th.lantern ? 1 : 0;
    (def.lamps ?? []).forEach((l, i) => pushF(l.x, l.y + (lantern ? 0 : Math.sin(t * 0.9 + i) * 1.5), lantern ? 17 : 14, 2, [i, lantern, 0, 0], th.lamp[l.c ?? 0]));
    if (lantern) {
      // each lantern hangs on a chain from the rock above its hook; the terrain drawn next hides the top end
      for (const l of def.lamps ?? []) {
        const x = Math.round(l.x);
        const hook = l.y - 9.8;
        let y = Math.floor(hook);
        while (y > 0 && hook - y < 220 && !sim.terrain.solid(x, y - 1)) y--;
        if (!sim.terrain.solid(x, y - 1)) continue; // nothing above to hang from
        const top = y - 3;
        const len = hook - top;
        for (let s = top + 6; s - 6 < hook; s += 12) pushF(l.x, s, 6, 8, [s, hook, len, 0], th.lamp[l.c ?? 0]);
      }
    }
    for (const s of def.start) pushF(s.x, s.y - 6, 16, 1, [f.entranceOpen, 0, 0, 0], th.entrance);
    F.count = nf;
    p = this.pFx;
    gl.useProgram(p.p);
    gl.uniform4fv(p.u.uCam, cam);
    gl.uniform1f(p.u.uTime, t);
    drawBatch(gl, F);

    // terrain
    const R = this.bRect;
    R.data.set([0, 0, def.w, def.h, 0, 0, 0, 0]);
    R.count = 1;
    p = this.pTerrain;
    gl.useProgram(p.p);
    gl.uniform4fv(p.u.uCam, cam);
    gl.uniform2f(p.u.uSize, def.w, def.h);
    gl.uniform2f(p.u.uRes, this.w, this.h);
    gl.uniform1f(p.u.uTime, t);
    gl.uniform3fv(p.u.uAmb, th.ambient);
    gl.uniform3fv(p.u.uRim, th.rim);
    gl.uniform3fv(p.u.uSteelA, th.steelA);
    gl.uniform3fv(p.u.uSteelB, th.steelB);
    gl.uniform3fv(p.u.uSteelEdge, th.steelEdge);
    gl.uniform3fv(p.u.uBrick, th.brick);
    gl.uniform3fv(p.u.uVein, th.vein);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.maskTex);
    gl.uniform1i(p.u.uMask, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.alb.tex);
    gl.uniform1i(p.u.uAlb, 1);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, this.light.tex);
    gl.uniform1i(p.u.uLight, 2);
    drawBatch(gl, R);
    gl.activeTexture(gl.TEXTURE0);

    // hazards
    const hz = def.hazards ?? [];
    if (hz.length) {
      hz.forEach((z, i) => R.data.set([z.x, z.y - 4, z.w, z.h + 4, z.kind === 'lava' ? 1 : 0, z.y, 0, 0], i * 8));
      R.count = hz.length;
      p = this.pHazard;
      gl.useProgram(p.p);
      gl.uniform4fv(p.u.uCam, cam);
      gl.uniform1f(p.u.uTime, t);
      drawBatch(gl, R);
    }

    // portals (additive light shapes)
    nf = 0;
    def.exits.forEach((e, i) => {
      const pulse = f.exitPulse[i] ?? 0;
      pushF(e.x, e.y - 13, 19 + pulse * 3, 0, [pulse, th.portalRim[0], th.portalRim[1], th.portalRim[2]], th.portal);
    });
    // blocker auras go under the sprites so the Stopper's spread arms stay readable
    for (const w of sim.walkers) {
      if (w.st !== S_BLOCK) continue;
      const [x, y] = lerp(w);
      pushF(x, y - 6, 16 + Math.sin(t * 4 + w.id) * 1.5, 3, [0.35 + 0.15 * Math.sin(t * 3 + w.id), 0, 0, 0], [1, 0.45, 0.4, 1]);
    }
    F.count = nf;
    gl.useProgram(this.pFx.p);
    drawBatch(gl, F);

    // walkers
    const B = this.bSprite;
    let ns = 0;
    // two passes: Stoppers last, so walkers turning at them never cover the spread arms
    for (let pass = 0; pass < 2; pass++) for (const w of sim.walkers) {
      if (w.st === S_DEAD || w.st === S_SAVED || ns >= 512 || (w.st === S_BLOCK) !== (pass === 1)) continue;
      const [x, y] = lerp(w);
      const o = ns++ * 10;
      const fl = f.flash.get(w.id) ?? 0;
      B.data[o] = x;
      B.data[o + 1] = y + 1;
      B.data[o + 2] = frameOf(w);
      B.data[o + 3] = w.dir;
      B.data[o + 4] = 1 + fl * 0.8;
      B.data[o + 5] = 1 + fl * 0.8;
      B.data[o + 6] = 1 + fl * 0.6;
      B.data[o + 7] = 1;
      B.data[o + 8] = 1;
      B.data[o + 9] = 0.55 + fl;
    }
    B.count = ns;
    p = this.pSprite;
    gl.useProgram(p.p);
    gl.uniform4fv(p.u.uCam, cam);
    gl.uniform2f(p.u.uCell, CELL, CELL);
    gl.uniform2f(p.u.uAnchor, ANCHOR_X, ANCHOR_Y);
    gl.uniform2f(p.u.uGrid, this.atlasGrid[0], this.atlasGrid[1]);
    gl.bindTexture(gl.TEXTURE_2D, this.atlasTex);
    gl.uniform1i(p.u.uTex, 0);
    drawBatch(gl, B);

    // glows on top: antenna tips, rings, aim
    nf = 0;
    for (const w of sim.walkers) {
      if (w.st >= S_SPLAT) continue;
      const [x, y] = lerp(w);
      const [tx, ty] = TIPS[frameOf(w)] ?? [-1.5, -13];
      const tipX = x + w.dir * tx;
      const tipY = y + 1 + ty;
      const tip = w.climber && w.floater ? [0.6, 1, 0.9] : w.climber ? [0.55, 1, 0.5] : w.floater ? [0.55, 0.85, 1] : [1, 0.95, 0.7];
      pushF(tipX, tipY, w.climber || w.floater ? 5 : 3.5, 5, [w.climber || w.floater ? 1.3 : 0.8, 0, 0, 0], tip);
    }
    for (const r of this.rings) pushF(r.x, r.y, r.size, 3, [1 - r.life / r.max, 0, 0, 0], r.c);
    if (f.aim) {
      if (f.aim.path) this.pushPath(f.aim.path, f.aim.color, pushF);
      pushF(f.aim.x, f.aim.y - 6, 11, 4, [0, 0, 0, 0], [f.aim.color[0], f.aim.color[1], f.aim.color[2], f.aim.strength]);
    }
    F.count = nf;
    gl.useProgram(this.pFx.p);
    gl.uniform4fv(this.pFx.u.uCam, cam);
    drawBatch(gl, F);

    // particles
    const P = this.bPoint;
    P.count = this.particles.write(P.data, 3000);
    gl.useProgram(this.pPoint.p);
    gl.uniform4fv(this.pPoint.u.uCam, cam);
    drawBatch(gl, P);

    // ---------- bloom ----------
    gl.disable(gl.BLEND);
    let src: Target = this.scene;
    p = this.pDown;
    gl.useProgram(p.p);
    this.blooms.forEach((dst, i) => {
      bindTarget(gl, dst);
      gl.bindTexture(gl.TEXTURE_2D, src.tex);
      gl.uniform1i(p.u.uTex, 0);
      gl.uniform2f(p.u.uTexel, 0.5 / src.w, 0.5 / src.h);
      gl.uniform1f(p.u.uThresh, this.hdr ? 0.95 : 0.7);
      gl.uniform1i(p.u.uPre, i === 0 ? 1 : 0);
      fullscreen(gl);
      src = dst;
    });
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    p = this.pUp;
    gl.useProgram(p.p);
    for (let i = this.blooms.length - 1; i > 0; i--) {
      const from = this.blooms[i];
      const to = this.blooms[i - 1];
      bindTarget(gl, to);
      gl.bindTexture(gl.TEXTURE_2D, from.tex);
      gl.uniform1i(p.u.uTex, 0);
      gl.uniform2f(p.u.uTexel, 0.5 / from.w, 0.5 / from.h);
      fullscreen(gl);
    }
    gl.disable(gl.BLEND);

    // ---------- composite ----------
    bindTarget(gl, null, this.canvas.width, this.canvas.height);
    p = this.pComp;
    gl.useProgram(p.p);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.scene.tex);
    gl.uniform1i(p.u.uScene, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.blooms[0].tex);
    gl.uniform1i(p.u.uBloom, 1);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1f(p.u.uBloomAmt, this.hdr ? 0.42 : 0.6);
    gl.uniform1f(p.u.uTime, t);
    gl.uniform1f(p.u.uRewind, f.rewind);
    gl.uniform1f(p.u.uFade, f.fade);
    gl.uniform3fv(p.u.uGrade, th.grade);
    gl.uniform2f(p.u.uRes, this.canvas.width, this.canvas.height);
    fullscreen(gl);
  }
}

export { S_BLOCK, S_SHRUG, S_BASH, S_BUILD, S_CLIMB, S_DIG, S_MINE, S_JUMP };
