// The dark room: table, lamp light, shadows, the pen, dust in the beam, and the last pass onto the screen.
import { bindScreen, blendAdditive, blendPremultiplied, drawFull, FULL_VS, Program, Target, type GL, type Mesh, type Tex } from '../core/gl';
import type { Frame } from '../core/frame';
import { AIM, BLUR_FS, CAST, LAMP_GLSL, ROOM_GLSL, SHADE_FS, SHADED, SOLID_VS } from './glsl';
import { BookModel, CLOSED, type BookLook, type Opening } from './model';
import { PaperRenderer, type PlacedPaper } from './note';
import { lathe, sheetGrid } from './solids';
import { mat4, mul, poseMatrix, type Lens, type Pose } from './space';
import { bakeWood, WOOD } from './surfaces';
import type { Stone } from './things';

export type PlacedBook = { pose: Pose; look: BookLook; open?: Opening; /** How far it is turned onto its face, 0..PI. */ over?: number };
/** lean: how steeply it stands on its nib, from lying flat. on: height of what its shadow falls on. */
export type PenPose = Pose & { roll: number; lean?: number; on?: number };
export type RoomView = {
  lens: Lens; books: readonly PlacedBook[]; pen: PenPose | null;
  /** Loose papers: behind the last book, and in front of everything. */
  under: PlacedPaper | null; over: PlacedPaper[];
  /** What always lies on the table, under everything else. */
  strewn: readonly PlacedPaper[]; stones: readonly Stone[];
  /** 0 dark .. 1 lamp fully up. flicker: around 1, only for the finished picture. */
  lamp: number; flicker: number;
  /** Goes up whenever ink on a cover or a paper has changed. */
  revision: number;
  /** 0 the room .. 1 only the open page: haze, blur and vignette are gone. */
  flat: number;
};

const TABLE_VS = `in vec2 aP; uniform mat4 uVP; out vec3 vP; void main(){ vP=vec3((aP.x-0.5)*${WOOD.w}.0,(aP.y-0.5)*${WOOD.h}.0,0.0); gl_Position=uVP*vec4(vP,1); }`;
const TABLE_FS = `in vec3 vP; out vec4 o; ${ROOM_GLSL} uniform sampler2D uWood; uniform sampler2D uSharp; uniform sampler2D uSoft; uniform vec4 uCast; ${SHADED}
vec4 wood(vec2 p){ vec2 u=(p-vec2(${WOOD.x0}.0,${WOOD.y0}.0))/vec2(${WOOD.w}.0,${WOOD.h}.0); return texture(uWood,vec2(u.x,1.0-u.y)); }
void main(){ vec2 p=vP.xy; vec4 w=wood(p), g=gr(p*0.8), g2=gr(p*vec2(0.35,2.6)); float e=0.055; vec2 s=vec2(wood(p+vec2(e,0)).g-w.g,wood(p+vec2(0,e)).g-w.g)/e; s+=vec2(0.0,(gr(p*vec2(0.35,2.6)+vec2(0,0.012)).a-g2.a)*2.0);
  vec3 N=normalize(vec3(-s*0.10,1.0)); float t=clamp(w.r+0.16*(g2.a-0.5)+0.05*(g.b-0.5),0.0,1.0);
  vec3 c=mix(lin(vec3(0.125,0.080,0.062)),lin(vec3(0.545,0.370,0.260)),smoothstep(0.02,0.95,t)); c=mix(c,c*vec3(0.62,0.58,0.58),w.a*0.6);
  vec2 dark=shaded(p);
  float gloss=clamp(w.b*0.80+0.10*(g.a-0.5),0.05,0.72); o=vec4(tone(lit(c,N,vP,gloss,0.020+0.045*w.b,1.0-dark.x,1.0-dark.y)),1); }`;

const FALL_FS = `out vec4 o; void main(){ o=vec4(0.0,0.0,0.0,0.17); }`;

const PEN_FS = `in vec3 vL; in vec3 vLN; in vec3 vP; in vec3 vN; in vec2 vM; out vec4 o; ${ROOM_GLSL}
void main(){ float x=vM.x; vec3 N=normalize(vN); vec4 g=gr(vec2(x*0.9,vM.y*1.2)), f=gr(vec2(x*0.35,vM.y*6.0)); vec3 V=normalize(uEye-vP), L=normalize(LAMP-vP), R=reflect(-V,N);
  float brass=step(2.62,x)*step(x,3.75)+step(x,-7.35); float nib=step(3.75,x); float ring=smoothstep(0.03,0.0,abs(abs(x-3.18)-0.30)-0.02);
  if(brass+nib>0.5){ vec3 F=lin(nib>0.5?vec3(0.88,0.80,0.66):vec3(0.86,0.64,0.33)); float slit=nib*smoothstep(0.035,0.012,abs(vL.y))*step(4.2,x)*step(0.0,vL.z); float hole=nib*smoothstep(0.13,0.10,length(vec2(x-4.35,vL.y)))*step(0.0,vL.z);
    vec3 E=WARM*cone(vP)*uLamp; float hot=pow(max(dot(R,L),0.0),22.0); vec3 c=F*(E*(0.10+0.55*max(N.z,0.0)+4.2*hot)+NIGHT*0.6*uLamp*max(-R.y,0.0)); c*=0.80+0.35*g.b; c*=1.0-0.85*max(slit,hole); c*=1.0-0.55*ring*(1.0-nib);
    float ink=nib*smoothstep(5.1,5.7,x+0.4*(g.b-0.5)); c=mix(c,lit(vec3(0.012,0.016,0.030),N,vP,0.8,0.30,1.0,1.0),ink*0.85); o=vec4(tone(c),1); return; }
  vec3 wood=mix(lin(vec3(0.205,0.075,0.055)),lin(vec3(0.46,0.185,0.115)),clamp(0.35+0.9*(f.b-0.5)+0.5*(f.a-0.5),0.0,1.0)); wood=mix(wood,wood*1.5,smoothstep(0.62,0.80,g.b)*0.4); o=vec4(tone(lit(wood,N,vP,0.80,0.42,1.0,0.8)),1); }`;

const STONE_FS = `in vec3 vL; in vec3 vLN; in vec3 vP; in vec3 vN; in vec2 vM; out vec4 o; ${ROOM_GLSL} uniform float uTone;
void main(){ vec4 g=gr(vL.xy*0.9+uTone*7.0), f=gr(vL.xy*2.6+vL.z), s=gr(vL.xy*0.35+uTone*3.0); vec3 N=normalize(normalize(vN)+0.25*vec3(f.r-0.5,g.r-0.5,0.0)); vec3 c=mix(lin(vec3(0.27,0.28,0.31)),lin(vec3(0.56,0.51,0.45)),clamp(uTone+0.5*(g.b-0.5)+0.35*(f.a-0.5),0.0,1.0));
  float vein=smoothstep(0.035,0.0,abs(s.b-0.52)); c=mix(c,lin(vec3(0.86,0.84,0.80)),vein*0.45); float low=smoothstep(0.0,0.5,vP.z); o=vec4(tone(lit(c,N,vP,0.22,0.05,0.55+0.45*low,0.25+0.75*low)),1); }`;

const SHRINK_FS = `uniform sampler2D uT; uniform vec2 uD; in vec2 vUv; out vec4 o; void main(){ vec2 t=vec2(vUv.x,1.0-vUv.y); vec3 c=(texture(uT,t+uD*vec2(-1,-1)).rgb+texture(uT,t+uD*vec2(1,-1)).rgb+texture(uT,t+uD*vec2(-1,1)).rgb+texture(uT,t+uD*vec2(1,1)).rgb)*0.25; o=vec4(c,1); }`;

const RAY = `uniform vec3 uAxisX; uniform vec3 uAxisY; uniform vec3 uAxisF;`;
/** Light standing in the air between the eye and the table. */
const BEAM_FS = `in vec2 vUv; out vec4 o; ${RAY} ${ROOM_GLSL}
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
void main(){ vec2 n=vec2(vUv.x*2.0-1.0,1.0-vUv.y*2.0); vec3 d=normalize(uAxisF+uAxisX*n.x+uAxisY*n.y); float t1=(0.0-uEye.z)/d.z, t0=(46.0-uEye.z)/d.z; t0=max(t0,0.0); float s=0.0, j=h21(gl_FragCoord.xy);
  for(int i=0;i<16;i++){ float t=mix(t0,t1,(float(i)+j)/16.0); vec3 p=uEye+d*t; vec3 a=normalize(AIM-LAMP), v=p-LAMP; float ang=acos(clamp(dot(normalize(v),a),-1.0,1.0)); float k=smoothstep(0.30,0.05,ang); float smoke=0.62+0.9*(texture(uGrain,p.xz*0.0047+vec2(uTime*0.0016,p.y*0.004)).b-0.5)+0.5*(texture(uGrain,p.xy*0.011-vec2(uTime*0.0021,0)).b-0.5);
    s+=k*smoke*1400.0/dot(v,v)*(0.25+0.75*smoothstep(0.0,40.0,p.z)); }
  o=vec4(vec3(s/16.0)*uLamp,1); }`;

const AIM_V = `vec3(${AIM.map((x) => x.toFixed(2)).join(',')})`;
const DUST_VS = `uniform mat4 uVP; uniform float uTime; uniform float uAspect; uniform float uDpr; uniform float uH; out vec2 vC; out float vA; out float vSoft; ${LAMP_GLSL} const vec3 AIM=${AIM_V};
float h(float n){ return fract(sin(n*127.1)*43758.5453); }
void main(){ float i=float(gl_InstanceID); vec3 b=vec3(h(i+1.0),h(i+41.0),h(i+83.0)); float sp=0.4+h(i+7.0); vec3 p=vec3(mix(-26.0,24.0,b.x),mix(-20.0,18.0,b.y),0.0);
  p.x+=1.6*sin(uTime*0.11*sp+i)+0.5*sin(uTime*0.31*sp+i*2.0); p.y+=1.2*sin(uTime*0.09*sp+i*1.7); p.z=2.0+mod(b.z*30.0-uTime*0.24*sp,30.0); p.x-=p.z*0.47; p.y-=p.z*0.95;
  vec4 c=uVP*vec4(p,1.0); float near=smoothstep(10.0,32.0,p.z); float r=mix(1.0,1.7,h(i+3.0))*(1.0+near*4.5*h(i+17.0)); vC=vec2(gl_VertexID&1,gl_VertexID>>1)*2.0-1.0; vSoft=near;
  vec3 a=normalize(AIM-LAMP), v=normalize(p-LAMP); float k=smoothstep(0.30,0.10,acos(clamp(dot(v,a),-1.0,1.0))); float tw=0.35+0.65*pow(0.5+0.5*sin(uTime*(0.5+sp)+i*3.0),3.0); vA=k*tw*smoothstep(32.0,26.0,p.z)*smoothstep(2.0,5.0,p.z)*mix(0.75,0.16,near)*(0.4+0.6*h(i+29.0));
  gl_Position=c; gl_Position.xy+=vC*(r+1.0)*uDpr/uH*2.0*vec2(1.0/uAspect,1.0)*c.w; }`;
const DUST_FS = `in vec2 vC; in float vA; in float vSoft; out vec4 o; void main(){ float d=length(vC); float a=mix(exp(-d*d*4.5),smoothstep(1.0,0.72,d)*(0.7+0.3*d),vSoft)*step(d,1.0); o=vec4(vec3(1.0,0.80,0.56)*a*vA,0.0); }`;
const MOTES = 120;

const LAST_FS = `in vec2 vUv; out vec4 o; uniform sampler2D uT; uniform sampler2D uB; uniform sampler2D uBeam; uniform float uFlat; uniform float uLamp; uniform float uFocus;
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
void main(){ vec2 t=vec2(vUv.x,1.0-vUv.y); vec3 c=texture(uT,t).rgb; if(uFlat>=1.0){ o=vec4(c,1); return; } vec3 raw=c, b=texture(uB,t).rgb; float k=1.0-uFlat;
  float away=smoothstep(0.36,0.04,vUv.y)*uFocus; c=mix(c,b,away*0.92); vec3 over=max(b-0.42,0.0); c+=over*over*0.62; c+=vec3(1.0,0.76,0.50)*texture(uBeam,t).r*0.42*(1.0-c);
  vec2 q=(vUv-0.5)*vec2(1.05,1.0); c*=mix(1.0,smoothstep(0.98,0.30,length(q)),0.62); c=mix(vec3(0.021,0.018,0.018),c*uLamp,0.985); c+=(h21(gl_FragCoord.xy)+h21(gl_FragCoord.xy+7.3)-1.0)/255.0; o=vec4(mix(c,raw,uFlat),1); }`;

/** Barrel, ferrule, nib: x along the pen, radius, and how flat it is there. */
const PEN_PROFILE: readonly (readonly [number, number, number])[] = [
  [-8.6, 0.02, 1], [-8.58, 0.14, 1], [-8.45, 0.20, 1], [-7.9, 0.235, 1], [-7.36, 0.255, 1], [-7.34, 0.27, 1], [-6, 0.30, 1], [-3, 0.36, 1], [0, 0.42, 1], [1.4, 0.45, 1], [2.3, 0.42, 1], [2.6, 0.40, 1], [2.63, 0.44, 1], [2.75, 0.45, 1],
  [3.0, 0.42, 1], [3.4, 0.40, 1], [3.68, 0.39, 1], [3.74, 0.36, 1], [3.76, 0.30, 0.9], [4.1, 0.36, 0.6], [4.5, 0.36, 0.45], [5.0, 0.24, 0.42], [5.5, 0.11, 0.5], [5.95, 0.035, 0.8], [6.05, 0.0, 1],
];
/** A pebble before it is flattened: half length 1. */
const PEBBLE = Array.from({ length: 13 }, (_, i) => { const a = i / 12 * Math.PI; return [-Math.cos(a), Math.max(0.001, Math.sin(a) ** 0.86), 1] as const; });
/** The pen lies on its thickest ring. */
export const PEN_REST = 0.45;

type Sized = { w: number; h: number; scene: Target; small: [Target, Target]; beam: Target };

export class Room {
  private model: BookModel; private paper: PaperRenderer;
  private wood: Tex; private quad: Mesh; private pen: Mesh; private pebble: Mesh; private stone: Program; private stoneM = mat4();
  private table: Program; private penProg: Program; private shade: Program; private fall: Program; private blur: Program; private shrink: Program; private beam: Program; private dust: Program; private last: Program;
  private cast: { sharp: Target; soft: Target; spare: Target };
  private sized: Sized | null = null; private seen = new Float32Array(256); private at = 0; private moved = false; private fresh = true; private vao: WebGLVertexArrayObject;
  private penM = mat4(); private rollM = mat4();

  constructor(private gl: GL, private grain: Tex) {
    this.model = new BookModel(gl, grain);
    this.paper = new PaperRenderer(gl, grain);
    this.wood = bakeWood(gl, grain);
    this.quad = sheetGrid(gl, 1, 1); this.pen = lathe(gl, PEN_PROFILE); this.pebble = lathe(gl, PEBBLE);
    this.stone = new Program(gl, SOLID_VS, STONE_FS, ['aP', 'aN', 'aM']);
    this.table = new Program(gl, TABLE_VS, TABLE_FS, ['aP']);
    this.penProg = new Program(gl, SOLID_VS, PEN_FS, ['aP', 'aN', 'aM']); this.shade = new Program(gl, SOLID_VS, SHADE_FS, ['aP', 'aN', 'aM']);
    this.fall = new Program(gl, SOLID_VS, FALL_FS, ['aP', 'aN', 'aM']);
    this.blur = new Program(gl, FULL_VS, BLUR_FS); this.shrink = new Program(gl, FULL_VS, SHRINK_FS); this.beam = new Program(gl, FULL_VS, BEAM_FS);
    this.dust = new Program(gl, DUST_VS, DUST_FS); this.last = new Program(gl, FULL_VS, LAST_FS);
    this.vao = gl.createVertexArray()!;
    const t = () => new Target(gl, 416, 288);
    this.cast = { sharp: t(), soft: t(), spare: t() };
  }

  /** Give the big screen-sized textures back while the table is out of sight. */
  release() { const s = this.sized; if (s) [s.scene, ...s.small, s.beam].forEach((t) => t.dispose()); this.sized = null; }

  private size(w: number, h: number): Sized {
    if (this.sized && this.sized.w === w && this.sized.h === h) return this.sized;
    this.release();
    this.fresh = true;
    const { gl } = this, sw = Math.ceil(w / 4), sh = Math.ceil(h / 4);
    return (this.sized = { w, h, scene: new Target(gl, w, h, { msaa: 4 }), small: [new Target(gl, sw, sh), new Target(gl, sw, sh)], beam: new Target(gl, Math.ceil(w / 8), Math.ceil(h / 8)) });
  }

  draw(v: RoomView, f: Frame, into: Target | null = null) {
    const { gl } = this, s = this.size(f.resX, f.resY);
    if (this.changed(v)) { this.solids(v, f, s); if (v.flat < 1) this.haze(f, s); }
    if (v.flat < 1) this.air(v, f, s);
    if (into) into.bind(); else bindScreen(gl);
    gl.disable(gl.BLEND);
    this.last.use().set('uT', s.scene.tex).set('uB', s.small[0].tex).set('uBeam', s.beam.tex).set('uFlat', v.flat).set('uLamp', v.flicker).set('uFocus', Math.min(1, v.lens.eye[1] / 30));
    drawFull(gl);
    if (v.flat < 1) this.motes(v, f);
    gl.enable(gl.BLEND);
    blendPremultiplied(gl);
  }

  /** Nearly always nothing moves on the table but dust and the flame: then the last picture of it still holds. */
  private changed(v: RoomView): boolean {
    this.at = 0; this.moved = this.fresh; this.fresh = false;
    this.noteAll(v.lens.vp); this.note(v.lamp); this.note(v.flat); this.note(v.revision); this.note(v.books.length);
    for (const b of v.books) {
      this.notePose(b.pose); this.note(b.look.wet); this.note(b.look.title ? 1 : 0); this.note(b.look.cloth[0]); this.note(b.look.whole ? 1 : 0); this.note(b.over ?? 0);
      if (b.open) { this.note(b.open.cover); this.note(b.open.flat); this.note(b.open.image ? 1 : 0); this.noteAll(b.open.leaves); }
    }
    this.notePose(v.pen); this.note(v.pen ? v.pen.roll : 0); this.note(v.pen?.lean ?? 0); this.notePaper(v.under); this.note(v.over.length); for (const p of v.over) this.notePaper(p);
    return this.moved;
  }
  /** Compared with what was drawn, not with the last frame: slow movements add up until they can be seen. */
  private note(x: number) { const d = this.seen[this.at]! - x; if (!(d > -1e-3 && d < 1e-3)) { this.moved = true; this.seen[this.at] = x; } this.at++; }
  private noteAll(a: ArrayLike<number>) { for (let i = 0; i < a.length; i++) this.note(a[i]!); }
  private notePose(p: Pose | null) { this.note(p ? p.x : 1e3); if (p) { this.note(p.y); this.note(p.z); this.note(p.yaw); } }
  private notePaper(p: PlacedPaper | null) { this.note(p ? p.seed : 0); if (p) { this.noteAll(p.model); this.note(p.curl); this.note(p.corner); this.note(p.drop.soft); } }

  private solids(v: RoomView, f: Frame, s: Sized) {
    const { gl } = this;
    this.shadows(v, f.time);
    s.scene.bind([0.012, 0.011, 0.012, 1]);
    gl.disable(gl.BLEND);
    if (v.flat < 1) {
      this.table.use().set('uVP', v.lens.vp).set('uEye', v.lens.eye).set('uLamp', v.lamp).set('uTime', f.time).set('uGrain', this.grain)
        .set('uWood', this.wood).set('uSharp', this.cast.sharp.tex).set('uSoft', this.cast.soft.tex).set('uCast', CAST);
      this.quad.draw();
      for (const p of v.strewn) this.paper.draw(p, v.lens, v.lamp, f.time, this.cast);
      for (const p of v.stones) this.drawStone(this.stone, p, v, f.time, false);
    }
    v.books.forEach((b, i) => {
      if (v.under && i === v.books.length - 1) this.paper.draw(v.under, v.lens, v.lamp, f.time, this.cast);
      this.model.draw(b.pose, b.look, b.open ?? CLOSED, v.lens, v.lamp, f.time, false, b.over);
    });
    if (v.pen && v.pen.z > 1) {
      gl.enable(gl.BLEND);
      for (const [x, y] of WICK) this.drawPen(this.fall, v.pen, v, f.time, false, v.pen.on === undefined ? [x, y, v.pen.z - PEN_REST] : [x * 0.28, y * 0.28, v.pen.on]);
      gl.disable(gl.BLEND);
    }
    if (v.pen) this.drawPen(this.penProg, v.pen, v, f.time, false);
    for (const p of v.over) this.paper.draw(p, v.lens, v.lamp, f.time, this.cast);
    s.scene.resolve();
  }

  private drawPen(p: Program, pose: PenPose, v: RoomView, time: number, shadow: boolean, fall: readonly number[] = NONE3) {
    const { gl } = this, c = Math.cos(pose.roll), s = Math.sin(pose.roll), r = this.rollM;
    r.fill(0); r[0] = 1; r[5] = c; r[6] = s; r[9] = -s; r[10] = c; r[15] = 1;
    poseMatrix(this.penM, pose);
    if (pose.lean) { const a = Math.cos(pose.lean), b = Math.sin(pose.lean); mul(this.penM, this.penM, Float32Array.of(a, 0, -b, 0, 0, 1, 0, 0, b, 0, a, 0, 0, 0, 0, 1)); }
    mul(this.penM, this.penM, r);
    gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.frontFace(gl.CW);
    p.use().set('uVP', v.lens.vp).set('uModel', this.penM).set('uStretch', ONE).set('uCast', shadow ? CAST : NONE).set('uFall', fall).set('uEye', v.lens.eye).set('uLamp', v.lamp).set('uTime', time).set('uGrain', this.grain);
    this.pen.draw();
    gl.disable(gl.CULL_FACE);
  }

  private drawStone(p: Program, st: Stone, v: RoomView, time: number, shadow: boolean) {
    const { gl } = this, m = poseMatrix(this.stoneM, st.pose);
    m[14] = st.size[2] * 0.82;
    gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.frontFace(gl.CW);
    p.use().set('uVP', v.lens.vp).set('uModel', m).set('uStretch', st.size).set('uCast', shadow ? CAST : NONE).set('uFall', NONE3).set('uEye', v.lens.eye).set('uLamp', v.lamp).set('uTime', time).set('uGrain', this.grain).set('uTone', st.tone);
    this.pebble.draw();
    gl.disable(gl.CULL_FACE);
  }

  private shadows(v: RoomView, time: number) {
    const { gl } = this, { sharp, soft, spare } = this.cast;
    gl.disable(gl.BLEND);
    sharp.bind([0, 0, 0, 0]);
    if (v.flat < 1) for (const b of v.books) this.model.draw(b.pose, b.look, b.open ?? CLOSED, v.lens, v.lamp, time, true, b.over);
    if (v.flat < 1) for (const p of v.stones) this.drawStone(this.shade, p, v, time, true);
    if (v.pen) this.drawPen(this.shade, v.pen, v, time, true);
    this.smear(sharp, sharp, spare, 0.7);
    this.smear(sharp, soft, spare, 2.2); this.smear(soft, soft, spare, 4.2);
  }

  private smear(from: Target, to: Target, spare: Target, r: number) {
    const { gl } = this;
    spare.bind(); this.blur.use().set('uT', from.tex).set('uD', [r / from.w, 0]); drawFull(gl);
    to.bind(); this.blur.set('uT', spare.tex).set('uD', [0, r / from.h]); drawFull(gl);
  }

  private haze(f: Frame, s: Sized) {
    const { gl } = this, [a, b] = s.small;
    gl.disable(gl.BLEND);
    a.bind(); this.shrink.use().set('uT', s.scene.tex).set('uD', [1 / f.resX, 1 / f.resY]); drawFull(gl);
    this.smear(a, a, b, 1 * f.dpr * 0.5); this.smear(a, a, b, 2.4 * f.dpr * 0.5);
  }

  private air(v: RoomView, f: Frame, s: Sized) {
    const { gl } = this;
    gl.disable(gl.BLEND);
    s.beam.bind();
    const o = v.lens.pick(0, 0, 0), px = v.lens.pick(1, 0, 0), py = v.lens.pick(0, 1, 0), e = v.lens.eye;
    // Three rays through the picture plane give the axes back without inverting a matrix.
    const ray = (p: { x: number; y: number }) => { const k = 1 / v.lens.depth(p.x, p.y, 0); return [(p.x - e[0]) * k, (p.y - e[1]) * k, -e[2] * k] as const; };
    const c = ray(o), x = ray(px), y = ray(py);
    this.beam.use().set('uEye', e).set('uAxisF', c).set('uAxisX', [x[0] - c[0], x[1] - c[1], x[2] - c[2]]).set('uAxisY', [y[0] - c[0], y[1] - c[1], y[2] - c[2]]).set('uLamp', v.lamp).set('uTime', f.time).set('uGrain', this.grain);
    drawFull(gl);
  }

  private motes(v: RoomView, f: Frame) {
    const { gl } = this;
    gl.enable(gl.BLEND); blendAdditive(gl);
    gl.bindVertexArray(this.vao);
    this.dust.use().set('uVP', v.lens.vp).set('uTime', f.time).set('uAspect', f.resX / f.resY).set('uDpr', f.dpr).set('uH', f.resY);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.round(MOTES * v.lamp * (1 - v.flat)));
    gl.bindVertexArray(null);
  }
}
const ONE = [1, 1, 1], NONE = [0, 0, 0, 0], NONE3 = [0, 0, 0];
/** Points on the lamp: several thin shadows make one soft shadow. */
const WICK = [[-9, -4], [0, 7], [8, -5], [1, -10], [-6, 6]] as const;
