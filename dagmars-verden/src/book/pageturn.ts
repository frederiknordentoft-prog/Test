// A leaf turns between two full-screen pictures. The gutter is the middle of the screen, as in the open book.
import type { Frame } from '../core/frame';
import { bindScreen, blendPremultiplied, drawFull, FULL_VS, Program, Target, type GL, type Mesh, type Tex } from '../core/gl';
import { clamp, easeInOut } from '../core/math';
import { BLUR_FS } from './glsl';
import { sheetGrid } from './solids';

export const TURN_S = 1.2;

// x, y in half screen widths from the centre, z towards the player. Same bend as a leaf in the book.
const LEAF = `uniform vec4 uTurn; uniform float uAspect; const float EYE=4.6;
vec3 leaf(vec2 q,out vec2 n){ float s=q.x, h=1.0/uAspect, y=(q.y*2.0-1.0)*h, air=sin(clamp(uTurn.x,0.0,3.14159)); float a=uTurn.x+uTurn.z*air*(0.5-q.y), k=uTurn.y*(1.0+0.35*(q.y-0.5)), th=a+k*s;
  vec2 c=abs(k)>1e-4?vec2(sin(th)-sin(a),cos(a)-cos(th))/k:s*vec2(cos(a),sin(a)); n=vec2(-sin(th),cos(th)); return vec3(c.x,y,c.y); }`;
const VS = `in vec2 aP; ${LEAF} uniform float uCast; out vec2 vS; out vec3 vP; out vec3 vN;
void main(){ vec2 n; vec3 p=leaf(aP,n); vS=aP; vN=vec3(n.x,0.0,n.y); vP=p; float w=EYE/(EYE-p.z); vec2 q=p.xy*w; if(uCast>0.0) q=p.xy+p.z*vec2(0.34,0.26); gl_Position=vec4(q.x,-q.y*uAspect,0.0,1.0); }`;
const CAST_FS = `in vec2 vS; in vec3 vP; in vec3 vN; out vec4 o; void main(){ o=vec4(1.0); }`;
const FS = `in vec2 vS; in vec3 vP; in vec3 vN; out vec4 o; uniform sampler2D uFrom; uniform sampler2D uTo; uniform sampler2D uGrain; uniform float uAspect; uniform float uLoose; const float EYE=4.6;
void main(){ vec3 N=normalize(vN); vec3 V=vec3(0,0,EYE)-vP; bool front=dot(N,V)>0.0; if(!front) N=-N; vec2 a=vec2(0.5+vS.x*0.5,1.0-vS.y), b=vec2(0.5-vS.x*0.5,1.0-vS.y);
  vec3 face=front?texture(uFrom,a).rgb:texture(uTo,b).rgb, other=front?texture(uTo,b).rgb:texture(uFrom,a).rgb; vec2 p=vec2(vS.x,vS.y/uAspect); vec4 g=texture(uGrain,p*1.9), h=texture(uGrain,p*0.6+0.3);
  vec3 L=normalize(vec3(-0.45,-0.60,1.15)); float lit=dot(N,L)/L.z; vec3 c=face*mix(1.0,clamp(0.42+0.58*lit,0.30,1.14),uLoose);
  // Paper comes forward when the leaf leaves the book: tooth, fibres, and what is on the other side against the light.
  c*=1.0+uLoose*(0.10*(0.5-g.r)-0.05*smoothstep(0.55,0.95,g.g)); float back=max(dot(-N,L),0.0); c+=uLoose*back*other*vec3(0.62,0.50,0.36)*(0.55+0.5*h.b-0.25*g.g);
  float gutter=smoothstep(0.0,0.20,vS.x); c*=1.0-uLoose*0.45*(1.0-gutter); float edge=min(min(1.0-vS.x,vS.y/uAspect*2.0),(1.0-vS.y)/uAspect*2.0); c=mix(c,vec3(0.96,0.93,0.86)*clamp(0.35+0.65*lit,0.2,1.05),uLoose*smoothstep(0.0055,0.0015,edge)*0.85); // The canvas has no multisampling: the free edges fade over one pixel instead.
  float rim=min(min((1.0-vS.x)/fwidth(vS.x),vS.y/fwidth(vS.y)),(1.0-vS.y)/fwidth(vS.y)); float al=mix(1.0,clamp(rim,0.0,1.0),uLoose); o=vec4(c*al,al); }`;
const BASE_FS = `in vec2 vUv; out vec4 o; uniform sampler2D uFrom; uniform sampler2D uTo; uniform sampler2D uShade; uniform float uLoose; void main(){ vec2 t=vec2(vUv.x,1.0-vUv.y); vec3 c=vUv.x<0.5?texture(uFrom,t).rgb:texture(uTo,t).rgb; float s=texture(uShade,t).r;
  c*=mix(vec3(1),vec3(0.30,0.32,0.40),s*0.86*uLoose); float g=abs(vUv.x-0.5)*2.0; c*=1.0-uLoose*0.40*exp(-g*16.0); o=vec4(c,1); }`;

export class PageTurn {
  private grid: Mesh; private base: Program; private leaf: Program; private cast: Program; private blur: Program;
  private shade: [Target, Target] | null = null;
  constructor(private gl: GL, private grain: Tex) {
    this.grid = sheetGrid(gl, 56, 18);
    this.base = new Program(gl, FULL_VS, BASE_FS); this.leaf = new Program(gl, VS, FS, ['aP']); this.cast = new Program(gl, VS, CAST_FS, ['aP']); this.blur = new Program(gl, FULL_VS, BLUR_FS);
  }

  /** from, to: screen-sized snapshots (Target.tex, top edge at v = 1). progress: linear 0..1. back: leaf the other way. */
  draw(from: Tex, to: Tex, progress: number, f: Frame, back = false, into: Target | null = null) {
    if (back) { this.draw(to, from, 1 - progress, f, false, into); return; }
    const { gl } = this, u = clamp(progress, 0, 1), t = easeInOut(u) * 0.75 + u * u * (3 - 2 * u) * 0.25, a = Math.PI * t;
    // Lifted by its edge, then it lags behind the hand, then the air lets it down.
    const bend = 1.9 * Math.sin(Math.PI * Math.min(1, u * 1.5)) * (1 - u) - 1.15 * Math.sin(Math.PI * u) * u, turn = [a, bend, 0.30, 0], loose = Math.min(1, u * 9, (1 - u) * 9), aspect = f.resX / f.resY;
    gl.disable(gl.BLEND);
    const shade = this.shadow(turn, aspect, f);
    if (into) into.bind(); else bindScreen(gl);
    this.base.use().set('uFrom', from).set('uTo', to).set('uShade', shade.tex).set('uLoose', loose); drawFull(gl);
    gl.enable(gl.BLEND); blendPremultiplied(gl);
    this.leaf.use().set('uTurn', turn).set('uAspect', aspect).set('uFrom', from).set('uTo', to).set('uGrain', this.grain).set('uLoose', loose);
    this.grid.draw();
    gl.enable(gl.BLEND);
  }

  private shadow(turn: readonly number[], aspect: number, f: Frame): Target {
    const { gl } = this, w = Math.ceil(f.resX / 10), h = Math.ceil(f.resY / 10);
    if (this.shade?.[0].w !== w || this.shade[0].h !== h) { this.release(); this.shade = [new Target(gl, w, h), new Target(gl, w, h)]; }
    const [a, b] = this.shade!;
    a.bind([0, 0, 0, 0]);
    this.cast.use().set('uTurn', turn).set('uAspect', aspect).set('uCast', 1); this.grid.draw();
    const reach = 0.6 + 2.2 * Math.sin(turn[0]!);
    for (let i = 1; i <= 2; i++) {
      b.bind(); this.blur.use().set('uT', a.tex).set('uD', [reach * i / w, 0]); drawFull(gl);
      a.bind(); this.blur.set('uT', b.tex).set('uD', [0, reach * i / h]); drawFull(gl);
    }
    return a;
  }
  release() { this.shade?.forEach((t) => t.dispose()); this.shade = null; }
}
