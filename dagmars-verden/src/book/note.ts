// Loose pieces of paper in the room: the note with the settings, and the scrap that takes a stroke back.
import { Program, Target, type GL, type Mesh, type Tex } from '../core/gl';
import type { Settings } from '../core/types';
import { PAPER_GLSL } from '../ink/paper';
import type { InkRenderer } from '../ink/renderer';
import type { Stroke } from '../core/types';
import { CAST, ROOM_GLSL, SHADED } from './glsl';
import { line, type XY } from './pencil';
import { sheetGrid } from './solids';
import type { Lens, Mat4 } from './space';
import type { Typesetter } from './text';

const VS = `in vec2 aP; uniform mat4 uVP; uniform mat4 uModel; uniform vec4 uSize; out vec3 vP; out vec3 vN; out vec3 vFlat; out vec2 vQ;
float lift(vec2 q){ return uSize.z*(0.5*q.x*q.x*q.x*q.y+0.35*q.y*q.y*q.y*q.y)+uSize.w*pow(max(0.5*(q.x-q.y),0.0),4.0); }
void main(){ vec2 q=aP*2.0-1.0; float e=0.02; vec2 g=vec2(lift(q+vec2(e,0))-lift(q-vec2(e,0)),lift(q+vec2(0,e))-lift(q-vec2(0,e)))/(2.0*e)/(uSize.xy*0.5);
  vQ=q*uSize.xy*0.5; vFlat=normalize(vec3(-g,1.0)); vN=normalize(mat3(uModel)*vec3(-g,1.0)); vP=(uModel*vec4(vQ,lift(q),1.0)).xyz; gl_Position=uVP*vec4(vP,1.0); }`;
const FS = `in vec3 vP; in vec3 vN; in vec3 vFlat; in vec2 vQ; out vec4 o; uniform float uHeld; ${ROOM_GLSL} ${PAPER_GLSL} uniform sampler2D uT; uniform vec4 uSize; uniform float uSeed; uniform float uSquared; uniform float uFound; uniform sampler2D uSharp; uniform sampler2D uSoft; uniform vec4 uCast; ${SHADED}
void main(){ vec2 h=uSize.xy*0.5, p=vQ+h; vec2 b=min(p,uSize.xy-p); vec2 rag=vec2(pg(p*0.35+uSeed).a+0.6*pg(p*0.16+uSeed).b,pg(p*0.35+4.0+uSeed).a+0.6*pg(p*0.16+5.0+uSeed).b); float torn=p.y-0.10-0.32*rag.y; vec2 k=b-0.02-0.03*rag; float e=min(min(k.x,k.y),torn); float a=smoothstep(0.0,fwidth(e)*1.2,e); if(a<=0.0) discard;
  vec3 c=paperSheet(p,vec2(-0.45,-0.89),uSquared,uSeed); c*=mix(vec3(0.985,0.965,0.925),vec3(0.86,0.81,0.725)*(0.90+0.16*pg(p*0.13+uSeed).b),uFound); c*=1.0-0.09*exp(-pow((p.y-uSize.y*0.5-0.05*pg(vec2(p.x*0.3,1.0)).b)*5.0,2.0)); c=mix(c,vec3(1.0,0.99,0.96),smoothstep(0.10,0.0,torn)*0.7);
  vec4 t=texture(uT,vec2(p.x/uSize.x,1.0-p.y/uSize.y)); c=c*(1.0-t.a)+t.rgb; // Held up, it is still lit like something lying in the pool of light: the lamp's cone is narrow that high up.
  vec3 Q=mix(vP,vec3(vQ*0.5,3.0),uHeld), N=normalize(mix(vN,vFlat,uHeld)); vec2 dark=shaded(vP.xy)*step(vP.z,1.0); vec3 r=lit(lin(c),N,Q,0.1,0.02*(1.0-uHeld),(1.0-0.32*uHeld)*(1.0-dark.x),1.0-dark.y); o=vec4(tone(r),1.0)*a; }`;
/** A soft shadow on whatever lies at height uModel.z below: a blurred rectangle, no texture. */
const DROP_VS = `in vec2 aP; uniform mat4 uVP; uniform mat4 uModel; uniform vec4 uSize; out vec2 vQ; void main(){ vQ=(aP*2.0-1.0)*(uSize.xy*0.5+uSize.z*2.0); gl_Position=uVP*(uModel*vec4(vQ,0.0,1.0)); }`;
const DROP_FS = `in vec2 vQ; out vec4 o; uniform vec4 uSize; void main(){ vec2 d=(uSize.xy*0.5-abs(vQ))/uSize.z; vec2 s=smoothstep(-1.2,1.2,d); o=vec4(0,0,0,s.x*s.y*uSize.w); }`;

export class Paper {
  readonly content: Target;
  constructor(private gl: GL, readonly w: number, readonly h: number, readonly ppt: number) { this.content = new Target(gl, Math.round(w * ppt), Math.round(h * ppt), { mips: true }); }
  /** Draw on it. Leaves the screen framebuffer bound. */
  mark(fn: (res: { resX: number; resY: number; dpr: number }) => void) {
    this.content.bind([0, 0, 0, 0]);
    fn({ resX: this.content.w, resY: this.content.h, dpr: 2 });
    this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, null);
    this.content.tex.genMips();
  }
}
export type PlacedPaper = {
  paper: Paper; model: Mat4; seed: number;
  /** How much it curls, tern, and how far the upper right corner stands up. */
  curl: number; corner: number;
  /** 1: held up in front of the player. */
  held: number;
  /** 1: printed with squares, like the player's own paper. */
  squared: number;
  /** Has lain on the table for years. */
  found: boolean;
  /** Where its shadow falls, how soft and how dark. */
  drop: { model: Mat4; soft: number; dark: number };
};

export class PaperRenderer {
  private grid: Mesh; private prog: Program; private drop: Program;
  constructor(private gl: GL, private grain: Tex) {
    this.grid = sheetGrid(gl, 16, 16);
    this.prog = new Program(gl, VS, FS, ['aP']); this.drop = new Program(gl, DROP_VS, DROP_FS, ['aP']);
  }
  draw(n: PlacedPaper, lens: Lens, lamp: number, time: number, cast: { sharp: Target; soft: Target }) {
    const { gl } = this, { w, h } = n.paper;
    gl.enable(gl.BLEND);
    this.drop.use().set('uVP', lens.vp).set('uModel', n.drop.model).set('uSize', [w, h, n.drop.soft, n.drop.dark]);
    this.grid.draw();
    this.prog.use().set('uVP', lens.vp).set('uModel', n.model).set('uSize', [w, h, n.curl, n.corner]).set('uEye', lens.eye).set('uLamp', lamp).set('uTime', time)
      .set('uGrain', this.grain).set('uT', n.paper.content.tex).set('uSeed', n.seed).set('uHeld', n.held).set('uSquared', n.squared).set('uFound', n.found ? 1 : 0).set('uSharp', cast.sharp.tex).set('uSoft', cast.soft.tex).set('uCast', CAST);
    this.grid.draw();
    gl.disable(gl.BLEND);
  }
}

// ---- the settings note ----

export const NOTE_W = 12.5, NOTE_H = 15.6;
const FINE = 0.42;
const INK_BLUE = [0.055, 0.07, 0.115] as [number, number, number], LEAD = [0.26, 0.27, 0.31] as [number, number, number];
/** Slider ends, and the lines of the note, tern from its top-left corner. */
const X0 = 1.9, X1 = 10.6;
const ROW = { volume: 3.0, music: 5.9, calm: 8.25, export: 11.0, import: 12.9, word: 14.55 } as const;
export type NoteHit = 'volume' | 'music' | 'calm' | 'export' | 'import';

/** What is at this place on the note? */
export function noteHit(x: number, y: number): NoteHit | null {
  if (x < 0.4 || x > NOTE_W - 0.4) return null;
  const near = (row: number, r: number) => Math.abs(y - row) < r;
  if (near(ROW.volume - 0.35, 1.35)) return 'volume';
  if (near(ROW.music - 0.35, 1.35)) return 'music';
  if (near(ROW.calm - 0.25, 1.0)) return 'calm';
  if (near(ROW.export - 0.25, 0.95)) return 'export';
  if (near(ROW.import - 0.25, 0.95)) return 'import';
  return null;
}
export const sliderValue = (x: number) => Math.round(Math.min(1, Math.max(0, (x - X0) / (X1 - X0))) * 20) / 20;

const fine = (pts: readonly XY[], o: Parameters<typeof line>[1]) => line(pts.map(([x, y]) => [x / FINE, y / FINE] as const), o);
function slider(y: number, v: number, seed: number): Stroke[] {
  const out = [fine([[X0 - 0.15, y + 0.03], [5, y - 0.03], [X1 + 0.2, y + 0.02]], { p: [0.24, 0.12, 0.2], seed })];
  for (let i = 0; i <= 10; i++) { const x = X0 + (X1 - X0) * i / 10, h = i % 5 ? 0.17 : 0.32; out.push(fine([[x, y - h], [x + 0.03, y + h * 0.8]], { p: 0.1, seed: seed + i + 1 })); }
  const x = X0 + (X1 - X0) * v;
  // The value is a plumb-bob: shaded in by hand, so it is easy to see and to grab.
  out.push(fine([[x, y + 0.02], [x - 0.34, y - 0.52], [x - 0.30, y - 0.92], [x + 0.02, y - 1.0], [x + 0.32, y - 0.9], [x + 0.34, y - 0.5], [x, y + 0.02]], { p: [0.4, 0.26, 0.42], seed: seed + 20, shake: 0.02 }));
  for (let i = 0; i < 6; i++) { const k = i / 5, w = 0.27 * Math.min(1, 1.25 - k * 1.05); out.push(fine([[x - w, y - 0.86 + k * 0.62], [x + w, y - 0.96 + k * 0.62]], { p: 0.42, seed: seed + 30 + i })); }
  return out;
}
function arrow(x: number, y: number, dir: 1 | -1, seed: number): Stroke[] {
  return [fine([[x, y - 0.55 * dir], [x + 0.03, y + 0.1 * dir], [x, y + 0.42 * dir]], { p: 0.32, seed }), fine([[x - 0.26, y + 0.12 * dir], [x, y + 0.46 * dir], [x + 0.28, y + 0.1 * dir]], { p: 0.32, seed: seed + 1, step: 0.12 }),
    fine([[x - 0.5, y + 0.30], [x - 0.48, y + 0.72], [x, y + 0.74], [x + 0.5, y + 0.72], [x + 0.5, y + 0.28]], { p: 0.26, seed: seed + 2, step: 0.1 })];
}

export function writeNote(paper: Paper, ink: InkRenderer, type: Typesetter, s: Settings, word = '') {
  const { ppt } = paper, px = (n: number) => Math.round(n * ppt);
  paper.mark((res) => {
    const strokes = [...slider(ROW.volume, s.volume, 3), ...slider(ROW.music, s.music, 57), ...arrow(2.25, ROW.export - 0.32, 1, 120), ...arrow(2.25, ROW.import - 0.32, -1, 130),
      fine([[1.9, ROW.calm - 0.62], [2.62, ROW.calm - 0.65], [2.6, ROW.calm + 0.06], [1.88, ROW.calm + 0.04], [1.9, ROW.calm - 0.64]], { p: 0.26, seed: 90, step: 0.1 }),
      fine([[1.7, 9.45], [6, 9.5], [10.8, 9.42]], { p: [0.05, 0.12, 0.04], seed: 95 })];
    if (s.reducedMotion) strokes.push(fine([[1.98, ROW.calm - 0.42], [2.2, ROW.calm - 0.06], [2.95, ROW.calm - 1.05]], { ink: 'ink', p: [0.3, 0.55, 0.15], seed: 96, step: 0.1 }));
    ink.draw(strokes, { ox: 0, oy: 0, ppt: ppt * FINE, w: res.resX, h: res.resY });
    const put = (t: string, x: number, y: number, size = 0.92) => type.draw(type.set(t, 'note', px(size)), px(x), px(y), INK_BLUE, res);
    put('Lyd', 1.8, ROW.volume - 1.32); put('Musik', 1.8, ROW.music - 1.32);
    put('Roligere bevægelse', 3.45, ROW.calm);
    put('Gem bogen som fil', 3.45, ROW.export); put('Hent en bog', 3.45, ROW.import);
    if (word) type.draw(type.set(word, 'note', px(0.78)), px(1.9), px(ROW.word), LEAD, res);
  });
}

/** A slip with a word on it, and a line under that: something happens when it is touched. */
export function writeWord(paper: Paper, ink: InkRenderer, type: Typesetter, word: string) {
  const { ppt, w, h } = paper, size = 1.1, y = h * 0.6, px = (n: number) => Math.round(n * ppt);
  paper.mark((res) => {
    const l = type.set(word, 'note', px(size)), half = (l.w / 2 - l.pad) / ppt;
    type.draw(l, px(w / 2) - (l.w / 2 - l.pad), px(y), INK_BLUE, res);
    ink.draw([line([[w / 2 - half - 0.1, y + 0.5], [w / 2 - half * 0.2, y + 0.43], [w / 2 + half + 0.15, y + 0.52]].map(([a, b]) => [a! / FINE, b! / FINE] as const), { ink: 'ink', seed: 9, p: [0.1, 0.24, 0.05], step: 0.1 })], { ox: 0, oy: 0, ppt: ppt * FINE, w: res.resX, h: res.resY });
  });
}

/** The slip that says the name is finished. Nothing happens before it is touched. */
export const SLIP_W = 5, SLIP_H = 3.5;
export function writeSlip(paper: Paper, ink: InkRenderer, type: Typesetter) {
  const { ppt } = paper, px = (n: number) => Math.round(n * ppt), at = (pts: XY[], seed: number, p: number[]) => line(pts.map(([x, y]) => [x / FINE, y / FINE] as const), { ink: 'ink', seed, p, step: 0.1 });
  paper.mark((res) => {
    const l = type.set('OK', 'note', px(1.9));
    type.draw(l, px(SLIP_W / 2) - (l.w / 2 - l.pad), px(2.2), INK_BLUE, res);
    ink.draw([at([[1.35, 2.68], [2.4, 2.62], [3.75, 2.72]], 8, [0.3, 0.5, 0.15])], { ox: 0, oy: 0, ppt: ppt * FINE, w: res.resX, h: res.resY });
  });
}

export const SCRAP = 3.1;
export function writeScrap(paper: Paper, ink: InkRenderer) {
  const k = FINE * 1.3, at = (pts: XY[], seed: number, p: number | number[]) => line(pts.map(([x, y]) => [x / k, y / k] as const), { seed, p, step: 0.16 });
  paper.mark((res) => ink.draw([at([[2.23, 2.17], [2.5, 1.77], [2.38, 1.32], [1.94, 1.11], [1.36, 1.1], [0.84, 1.13]], 5, 0.55), at([[1.34, 0.66], [0.78, 1.13], [1.37, 1.61]], 6, 0.5)], { ox: 0, oy: 0, ppt: paper.ppt * k, w: res.resX, h: res.resY }));
}
