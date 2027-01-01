// The squared sheet as a surface. Shared by the sheet itself, the blank stack and the lab.
import { drawFull, FULL_VS, Mesh, Program, Target, type GL, type Tex } from '../core/gl';
import { PAPER, SHORE } from '../core/palette';
import { SHEET_H, SHEET_W } from '../core/types';
import { GRAIN_TILE } from './grain';

/** The accent colour means "here": it is the light under the corner. */
const GLOW = SHORE.accent;

/** Needs uniform sampler2D uGrain. p in tern, L towards the light (y down), side 1 = printed front, 0 = blank back. seed: another sheet of the same paper. */
export const PAPER_GLSL = `
vec4 pg(vec2 p){ return texture(uGrain,p/${GRAIN_TILE.toFixed(1)}); }
// One family of printed lines: the printer's ink skips on the paper's tooth and the plate is never quite true.
float rule(float x,vec2 p,float w,vec4 g){ float k=floor(x+0.5); float wob=(pg(vec2(k*0.37,p.x+p.y)*0.21).b-0.5)*0.030;
  float d=abs(x-k-wob), fw=fwidth(x); float line=1.0-smoothstep(w-fw*0.5,w+fw*0.9,d+(g.a-0.5)*0.014);
  return line*(0.50+0.62*pg(vec2(k*1.7,(p.x+p.y)*0.35)).b)*smoothstep(1.0,0.55,g.r); }
vec3 paperSheet(vec2 at,vec2 L,float side,float seed){ vec2 p=at+seed*vec2(3.7,2.3); vec4 g=pg(p), far=pg(p*0.31+2.7);
  vec3 c=vec3(${PAPER.map((v) => v.toFixed(4)).join(',')});
  c*=1.0+vec3(0.030,0.034,0.044)*(far.b-0.5)*1.4;
  c-=vec3(0.050,0.055,0.066)*smoothstep(0.45,1.0,g.g)*(0.35+0.65*far.a);
  c+=vec3(0.018)*smoothstep(0.55,0.95,pg(p*0.83+4.1).g);
  float e=0.016; float relief=pg(p-L*e).r-pg(p+L*e).r; c*=1.0-0.085*relief;
  if(side>0.5){ float gx=rule(at.x,at.yy,0.0125,g), gy=rule(at.y,at.xx,0.0125,g);
    float edge=step(0.5,at.x)*step(at.x,15.5), edgeY=step(0.5,at.y)*step(at.y,11.5);
    float ink=max(gx*edge,gy*edgeY); c=mix(c,vec3(0.500,0.570,0.655),ink*0.62); }
  return c; }
`;

const VS = `in vec2 aP; in vec2 aIn; uniform vec4 uAt; uniform vec2 uRes; uniform vec4 uFold; uniform vec4 uCurl; uniform vec3 uMove; uniform float uRaise; uniform float uShadow;
out vec2 vP; out vec3 vN; out float vT; out float vZ;
const vec2 CN=vec2(0.8137,0.5812);
// Roll the corner: past the line vT=0 the sheet follows a cylinder, then runs on straight.
vec3 curl(vec2 p,out float t){ t=dot(p-vec2(16,12),CN)+uCurl.x; if(t<=0.0||uCurl.x<=0.0) return vec3(p,0);
  float R=uCurl.y, m=uCurl.z, a=min(t/R,m), k=max(t-R*m,0.0); return vec3(p-CN*t+CN*(R*sin(a)+k*cos(m)), R*(1.0-cos(a))+k*sin(m)); }
// Swing everything beyond the crease x=0 by angle a; bend k makes the free edge trail behind.
vec2 swing(float u,float z,float a,float k){ if(u<=0.0) return vec2(u,z); float th=a+k*u; vec2 c=abs(k)>1e-3?vec2(sin(th)-sin(a),cos(a)-cos(th))/k:u*vec2(cos(a),sin(a)); return c+z*vec2(-sin(th),cos(th)); }
vec3 place(vec2 p,out float t){ vec3 q=curl(p,t); q.yz=swing(q.y-6.0,q.z,uFold.y,uFold.w)+vec2(6,0); q.xz=swing(q.x-8.0,q.z,uFold.x,uFold.z)+vec2(8,0);
  vec2 c=vec2(8,6), d=q.xy-c; float s=sin(uMove.z),o=cos(uMove.z); q.xy=c+vec2(d.x*o-d.y*s,d.x*s+d.y*o)+uMove.xy; q.z+=uRaise; return q; }
// aIn points into this quarter: normals are taken there, so the creases stay sharp.
void main(){ vec3 q=place(aP,vT); float j; vec2 e=vec2(0.03,0), m=aP+aIn*0.04; vec3 a=place(m+e.xy,j)-place(m-e.xy,j), b=place(m+e.yx,j)-place(m-e.yx,j);
  vN=normalize(cross(a,b)); vP=aP; vZ=q.z; vec2 c=vec2(8,6); vec2 w=c+(q.xy-c)*(34.0/(34.0-q.z));
  w+=uShadow*(vec2(0.10,0.20)+vec2(0.45,0.80)*q.z*0.55); vec2 px=uAt.xy+w*uAt.z; gl_Position=vec4(px.x/uRes.x*2.0-1.0,1.0-px.y/uRes.y*2.0,0.0,1.0); }`;

const FS = `uniform sampler2D uGrain; uniform sampler2D uInk; uniform vec4 uLayer; uniform vec4 uFold; uniform vec4 uCurl; uniform vec4 uAt; uniform vec2 uUnder; uniform vec3 uGlow; uniform float uMode; uniform float uSeed; uniform float uCover;
in vec2 vP; in vec3 vN; in float vT; in float vZ; out vec4 o; ${PAPER_GLSL}
void main(){ vec2 rag=vec2(pg(vP*0.7+uSeed).a,pg(vP*0.7+4.0+uSeed).a); vec2 b=min(vP,vec2(16,12)-vP)-0.012-0.022*rag; float edge=min(b.x,b.y), aa=1.0/uAt.z;
  float a=smoothstep(-aa*0.5,aa*0.5,edge); if(uMode>1.5){ o=vec4(0,0,0,a); return; }
  // Three sheets on top of each other would shade every pixel three times: skip what the top one hides.
  if(uCover>=0.0&&vP.x>0.7&&vP.x<15.3&&vP.y>1.4&&vP.y<11.6&&dot(vP-vec2(16,12),vec2(0.8137,0.5812))+uCover<-0.8){ o=vec4(0); return; }
  float nz=abs(vN.z), fw=fwidth(vN.z); if(nz<0.5) a*=smoothstep(0.0,1.5,nz/max(fw,1e-4));
  vec2 lp=vec2(vP.x/16.0*uLayer.x,1.0-vP.y/12.0*uLayer.y); vec4 ink=texture(uInk,lp)*uLayer.z*step(0.0,edge);
  bool front=vN.z>0.0; vec3 N=front?vN:-vN; const vec3 L=vec3(-0.33,-0.655,0.68);
  if(uMode>0.5){ o=front?ink*a:vec4(0); return; }
  vec3 c=paperSheet(vP,L.xy*1.36,front?1.0:0.0,uSeed);
  if(front) c=c*(1.0-ink.a)+ink.rgb; else c=mix(c,c*vec3(0.90,0.91,0.94),ink.a*0.5);
  // Two old folds: one side of each crease catches the light, the ridge itself is worn pale.
  vec2 f=vP-vec2(8,6)-0.035*(vec2(pg(vec2(vP.y*0.5,0.3)).b,pg(vec2(0.7,vP.x*0.5)).b)-0.5); vec2 g=exp(-abs(f)*vec2(1.5,1.7))*sign(f); vec2 r=exp(-f*f*2600.0);
  float w=0.55+0.45*pg(vP*0.4+1.0).b; c*=1.0+(0.030*g.x+0.036*g.y)*w; c=mix(c,c*1.05+0.012,max(r.x,r.y)*0.55*w); c*=1.0-0.050*(exp(-pow((f.x-0.035)*32.0,2.0))+exp(-pow((f.y-0.035)*32.0,2.0)))*w;
  c*=1.0+0.020*(pg(vP*0.13+3.0).b-0.5)*2.0;
  float lit=dot(N,L)/L.z; c*=mix(vec3(0.74,0.76,0.82),vec3(1.0,0.995,0.985),clamp(lit,0.0,1.0))+max(lit-1.0,0.0)*vec3(0.17,0.16,0.13);
  if(!front) c*=0.985;
  // The flap throws shade on what it still covers.
  float flap=8.0+8.0*cos(uFold.x); if(front&&uFold.x>1.5708&&vP.x<8.0) c*=1.0-0.34*smoothstep(flap-3.0,flap+0.6,vP.x); float flapY=6.0+6.0*cos(uFold.y); if(front&&uFold.y>1.5708&&vP.y<6.0) c*=1.0-0.34*smoothstep(flapY-2.6,flapY+0.6,vP.y);
  float rim=smoothstep(0.055,0.0,edge); vec2 side=vec2(vP.x>8.0?1.0:-1.0,vP.y>6.0?1.0:-1.0); float at=b.x<b.y?-side.x*L.x:-side.y*L.y; c+=rim*(at<0.0?0.045:-0.075);
  if(uCurl.x>0.0&&vT<=0.0) c*=1.0-0.20*exp(vT*2.6)*uCurl.w;
  // The next sheet, seen through the opened corner: shaded by the curl and warm from the light that waits there.
  if(uUnder.x>0.0){ float t=dot(vP-vec2(16,12),vec2(0.8137,0.5812))+uUnder.x; float in1=smoothstep(-0.6,0.15,t); float depth=clamp(t/uUnder.x,0.0,1.0);
    c*=1.0-0.30*in1*pow(1.0-depth,3.0); vec3 warm=mix(uGlow*1.06,vec3(1.0,0.86,0.62),smoothstep(0.05,1.05,depth)); c=mix(c,c*warm*1.13+vec3(0.075,0.02,0.0),in1*uUnder.y*(1.0-0.55*depth*depth)); }
  if(!front&&uCurl.w>0.0) c=mix(c,c*vec3(1.03,0.93,0.84)+vec3(0.05,0.01,0.0),uUnder.y*exp(-vZ*1.2));
  o=vec4(c,1.0)*a; }`;

const BLUR_FS = `uniform sampler2D uT; uniform vec2 uD; in vec2 vUv; out vec4 o; void main(){ vec2 t=vec2(vUv.x,1.0-vUv.y); vec4 s=texture(uT,t)*0.227;
  s+=(texture(uT,t+uD*1.38)+texture(uT,t-uD*1.38))*0.316+(texture(uT,t+uD*3.23)+texture(uT,t-uD*3.23))*0.0703; o=s; }`;
const CAST_FS = `uniform sampler2D uT; uniform float uA; in vec2 vUv; out vec4 o; void main(){ o=vec4(0.045,0.055,0.10,1.0)*(texture(uT,vec2(vUv.x,1.0-vUv.y)).a*uA); }`;

export const COPY_FS = `uniform sampler2D uT; in vec2 vUv; out vec4 o; void main(){ o=texture(uT,vec2(vUv.x,1.0-vUv.y)); }`;

/** uT, a picture of the whole screen with the sheet on it, goes from the edges of the sheet in: uS is its middle and half its size in uv, uU how far it has got. */
const MELT_FS = `uniform sampler2D uT; uniform sampler2D uGrain; uniform vec4 uS; uniform float uU; uniform vec2 uRes; in vec2 vUv; out vec4 o;
void main(){ vec2 q=(vUv-uS.xy)/uS.zw; vec2 g=vUv*uRes/900.0; float n=texture(uGrain,g).b-0.5+0.5*(texture(uGrain,g*3.1).b-0.5), d=min(1.25,pow(pow(abs(q.x),3.0)+pow(abs(q.y),3.0),0.3333));
  o=texture(uT,vec2(vUv.x,1.0-vUv.y))*(1.0-smoothstep(0.0,0.55,uU*2.3-(1.5-d)-0.28*n)); }`;

/** How the sheet is bent and placed right now. Angles in radians: 0 is flat, PI folded over. */
export type Pose = {
  foldX: number; foldY: number; bendX: number; bendY: number;
  /** Tern of the corner's diagonal that is rolled up, and how far round it goes. */
  curl: number; roll: number;
  moveX: number; moveY: number; turn: number; raise: number;
};
export const FLAT: Readonly<Pose> = { foldX: 0, foldY: 0, bendX: 0, bendY: 0, curl: 0, roll: 0, moveX: 0, moveY: 0, turn: 0, raise: 0 };

/** Device px: sheet's top-left, pixels per tern, target size. */
export type Placement = { x: number; y: number; ppt: number; resX: number; resY: number };
export type SheetLook = {
  /** null: a blank sheet. inkOnly: just the ink, bent like the paper. */
  ink: Tex | null; inkOnly?: boolean;
  /** Seen beneath a curled corner: that curl's size and how strongly the light shines, 0..1. */
  under?: number; glow?: number; seed?: number;
  /** A flat sheet lies on top with this much of its corner curled: leave out what it hides. */
  covered?: number;
};

const NX = 72, NY = 56, SHADOW_SCALE = 8;
const NONE = [0, 0, 0, 0];

export class PaperMesh {
  private mesh: Mesh; private prog: Program; private blur: Program; private cast: Program;
  private shade: [Target, Target] | null = null; private copier: Program; private melter: Program | null = null;
  /** The caller draws through a scissor: it must not cut into what is made on the side. */
  clipped = false;
  constructor(private gl: GL, private grain: Tex) {
    this.prog = new Program(gl, VS, FS, ['aP', 'aIn']);
    this.blur = new Program(gl, FULL_VS, BLUR_FS);
    this.cast = new Program(gl, FULL_VS, CAST_FS);
    this.copier = new Program(gl, FULL_VS, COPY_FS);
    const { verts, idx } = grid();
    this.mesh = new Mesh(gl, [2, 2], verts, idx);
  }

  draw(at: Placement, pose: Pose, look: SheetLook) {
    this.setup(at, pose, look.inkOnly ? 1 : 0, 0);
    this.prog.set('uInk', look.ink ?? this.grain).set('uLayer', look.ink ? [SHEET_W * at.ppt / look.ink.w, SHEET_H * at.ppt / look.ink.h, 1, 0] : NONE)
      .set('uUnder', [look.under ?? 0, look.glow ?? 0]).set('uSeed', look.seed ?? 0).set('uCover', look.covered ?? -1);
    this.panels(pose);
  }

  /** A finished picture of the whole screen, laid over what is there. */
  copy(t: Tex) { this.copier.use().set('uT', t); drawFull(this.gl); }

  /** The same picture, u of its way into what lies under the sheet. */
  melt(t: Tex, at: Placement, u: number) {
    const w = SHEET_W * at.ppt / 2, h = SHEET_H * at.ppt / 2;
    (this.melter ??= new Program(this.gl, FULL_VS, MELT_FS)).use().set('uT', t).set('uGrain', this.grain).set('uRes', [at.resX, at.resY]).set('uS', [(at.x + w) / at.resX, (at.y + h) / at.resY, w / at.resX, h / at.resY]).set('uU', u);
    drawFull(this.gl);
  }

  /** Soft shadow of any number of sheets on whatever lies below. Leaves the screen framebuffer bound. */
  shadow(at: Placement, poses: readonly Pose[], strength: number) {
    const { gl } = this, before = gl.getParameter(gl.FRAMEBUFFER_BINDING) as WebGLFramebuffer | null, w = Math.ceil(at.resX / SHADOW_SCALE), h = Math.ceil(at.resY / SHADOW_SCALE);
    if (this.shade?.[0].w !== w || this.shade[0].h !== h) {
      this.shade?.forEach((t) => t.dispose());
      this.shade = [new Target(gl, w, h), new Target(gl, w, h)];
    }
    const [a, b] = this.shade!;
    if (this.clipped) gl.disable(gl.SCISSOR_TEST);
    a.bind([0, 0, 0, 0]);
    for (const p of poses) { this.setup(at, p, 2, 1); this.panels(p); }
    gl.disable(gl.BLEND);
    for (let i = 0; i < 2; i++) {
      const s = 1 + i * 1.6;
      b.bind(); this.blur.use().set('uT', a.tex).set('uD', [s / w, 0]); drawFull(gl);
      a.bind(); this.blur.set('uT', b.tex).set('uD', [0, s / h]); drawFull(gl);
    }
    gl.enable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, before);
    gl.viewport(0, 0, at.resX, at.resY);
    if (this.clipped) gl.enable(gl.SCISSOR_TEST);
    this.cast.use().set('uT', a.tex).set('uA', strength);
    drawFull(gl);
  }

  private setup(at: Placement, p: Pose, mode: number, shadow: number) {
    this.prog.use().set('uGrain', this.grain).set('uAt', [at.x, at.y, at.ppt, 0]).set('uRes', [at.resX, at.resY])
      .set('uFold', [p.foldX, p.foldY, p.bendX, p.bendY]).set('uCurl', [p.curl, 0.44, p.roll, Math.min(1, p.curl)])
      .set('uMove', [p.moveX, p.moveY, p.turn]).set('uRaise', p.raise).set('uShadow', shadow).set('uMode', mode).set('uGlow', GLOW);
  }

  /** Back to front without a depth buffer: the order in which folded quarters lie on each other. */
  private panels(p: Pose) {
    const n = this.mesh.count / 4, over = p.foldX > Math.PI / 2;
    for (const k of over ? [0, 2, 3, 1] : [0, 1, 2, 3]) this.mesh.draw(this.gl.TRIANGLES, n, k * n);
  }

  dispose() { this.mesh.dispose(); this.shade?.forEach((t) => t.dispose()); }
}

/** Four quarters (top-left, top-right, bottom-left, bottom-right), each ordered towards the corner that curls. */
function grid() {
  const nx = NX / 2, ny = NY / 2, verts: number[] = [], idx: number[] = [];
  for (let k = 0; k < 4; k++) {
    const qx = k & 1, qy = k >> 1, base = verts.length / 4;
    for (let y = 0; y <= ny; y++) for (let x = 0; x <= nx; x++)
      verts.push((qx + x / nx) * SHEET_W / 2, (qy + y / ny) * SHEET_H / 2, 1 - 2 * x / nx, 1 - 2 * y / ny);
    for (let d = 0; d < nx + ny; d++) for (let y = 0; y < ny; y++) {
      const x = d - y;
      if (x < 0 || x >= nx) continue;
      const i = base + y * (nx + 1) + x, j = i + nx + 1;
      // Split across the diagonal that runs along the roll, so the curl bends without teeth.
      idx.push(i, i + 1, j, i + 1, j + 1, j);
    }
  }
  return { verts: new Float32Array(verts), idx: new Uint16Array(idx) };
}
