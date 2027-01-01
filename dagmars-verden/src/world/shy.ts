// Something alive in the passage: a curtain of soft arms that hangs and stands in the way, and only draws aside for light.
import { FRAME_GLSL, setFrame, type Frame } from '../core/frame';
import { Mesh, type GL } from '../core/gl';
import { damp, smooth } from '../core/math';
import { rng } from '../core/rng';
import type { PageDef, Shy } from '../sim/page';
import { NIGHT_GLSL } from './dark';
import type { Kit } from './resources';
import { FRONT_GLSL } from './shader';

/** A small light that drifts by now and then, close past its arms: what it likes, one can see before one has any. Written into out: x, y, and how bright. */
export function strayAt({ rect: { x0, y0, y1 } }: Shy, time: number, out: Float32Array): void {
  const u = (time / 11) % 1, s = smooth(0.05, 0.95, u);
  out[0] = x0 - 5 + 1.5 * Math.sin(u * 5) + 5.1 * Math.exp(-(((s - 0.55) / 0.26) ** 2)) + 0.18 * Math.sin(time * 2.1); out[1] = y1 - 0.9 - (y1 - y0 - 1.6) * s + 0.14 * Math.sin(time * 3.1); out[2] = smooth(0, 0.14, u) * (1 - smooth(0.86, 1, u));
}

/** aArm: root, length, half width. aBow: where along it 0..1, across -1..1, which side it goes to when it opens, and how much it leans that way always, seed + 2 if it grows from below. */
export const SHY_VS = FRAME_GLSL + `in vec4 aArm; in vec4 aBow; uniform vec3 uShy,uStray; out vec2 vP; out vec3 vT; out float vSeed; out float vFace; // uShy: how far open, how curious, how lively
void main(){ float t=aBow.x, seed=fract(aBow.w), up=step(2.,aBow.w), side=sign(aBow.z), live=uShy.z, slow=.6+.8*seed, like=.62*uStray.z*exp(-pow((aArm.x-uStray.x)/1.1,2.))*smoothstep(3.6,1.2,abs(aArm.y+(up>.5?-.6:.45)*aArm.z-uStray.y)), open=smoothstep(.22*seed,.72+.28*seed,max(uShy.x,like))*smoothstep(1.2,2.6,aArm.z), lies=step(2.,aBow.w), k0=1.-.30*open, L=aArm.z*k0*(1.+.03*live*sin(uTime*.8+seed*40.));
  // Every arm is an arc: where it sets out, and how much it turns on its way. Shut they only sway; open they roll up to the sides like young ferns.
  float sway=live*(.07*sin(uTime*.5*slow+seed*6.3+aArm.x*.9)+.035*sin(uTime*1.25+seed*17.)), nosy=uShy.y*(1.-open)*(.35*sin(uTime*.9*slow+seed*25.)-.25*side);
  float a0=mix(side*(.16*(seed-.2)+abs(aBow.z)-1.)+sway,side*(mix(.55,.95,lies)+mix(.75,.3,lies)*seed),open), k=mix(.55*(seed-.5)+sway*3.+nosy,side*mix(1.5+2.2*seed,.25+.25*seed,lies)+sway*2.*(1.-lies),open); if(abs(k)<.05) k=k<0.?-.05:.05;
  float e=a0+k*t, ripple=live*.10*sin(t*7.-uTime*1.3+seed*20.)*t*(1.-open*.6); vec2 p=vec2(cos(a0)-cos(e),sin(e)-sin(a0))*L/k, n=vec2(cos(e),-sin(e)); p+=n*ripple;
  // It swells and thins like something that breathes, and ends in a drop.
  float s=(1.-t)*L, R=(.13+.5*aArm.w*.35)*k0, w=aArm.w*(.34+.66*pow(1.-t,.75))*(1.+.08*live*sin(t*16.-uTime*1.4+seed*9.)); w=min(w,R*.55+s*.22);
  w*=sqrt(smoothstep(-.02,.35,t*L));
  if(s<2.*R) w=max(w*smoothstep(0.,R,s),sqrt(max(R*R-(s-R)*(s-R),0.)));
  if(up>.5){ p.y=-p.y; n.y=-n.y; }
  vP=aArm.xy+p+n*aBow.y*w; vT=vec3(t,aBow.y,s/R); vSeed=seed; vFace=dot(n*aBow.y,uLight); gl_Position=project(vP,1.); }`;
export const SHY_FS = FRAME_GLSL + FRONT_GLSL + NIGHT_GLSL + `in vec2 vP; in vec3 vT; in float vSeed; in float vFace; out vec4 o; uniform sampler2D uPaper,uWash; uniform vec3 uShy; uniform float uBack;
void main(){ float m=colour(vP,1.), t=vT.x, r=abs(vT.y); vec4 g=texture(uPaper,vP*.25), w=texture(uWash,vP*.07+vSeed);
  float edge=(1.-r)/max(fwidth(r),1e-4), a=clamp(edge,0.,1.), young=smoothstep(.0,1.,t*.8+.5*(vSeed-.5)+.5*(w.g-.5));
  // Wet paper: wine at the root, rose where it is young, and light comes through its edges.
  vec3 col=mix(mix(vec3(.40,.22,.46),vec3(.66,.34,.52),step(.5,vSeed)*.7),vec3(.95,.70,.78),young); float l=dot(col,vec3(.3,.59,.11));
  vec3 c=mix(vec3(l)*vec3(.95,1.,1.10)*.9+.10,col,m); c*=.74+.34*sqrt(max(1.-r*r,0.))+.22*vFace; c*=1.+(g.r-.5)*.26+(w.r-.5)*.30;
  c*=1.-.34*smoothstep(2.6,.4,edge)*(1.-young*.5); c*=uBack;
  vec2 to; vec3 lit=lamps(vP,1.,0.,to); c=c*(ambient(vP,m)*mix(1.7,1.15,m)+lit);
  // The ends have a light of their own, and more of it when they have found somebody.
  float bead=1.-smoothstep(1.7,2.3,vT.z), halo=exp(-max(vT.z-1.5,0.)*.35), beat=.72+.28*sin(uTime*(.6+.5*vSeed)+vSeed*30.); vec3 shine=mix(vec3(.49,.95,.82),vec3(1.,.74,.80),step(.62,vSeed)*.85);
  vec2 q=vec2(vT.y,(vT.z-1.)); float ball=sqrt(max(1.-dot(q,q)*.9,0.)); c=mix(c,shine*(.55+.55*ball)*beat,bead*(.55+.35*uShy.y)); c+=shine*halo*(1.-bead)*(.10+.12*uShy.y)*beat*uBack; o=vec4(c*a,a); }`;

/** Rows along an arm: even ones, and then closer and closer where it ends in a drop. */
const ROWS = [...Array.from({ length: 15 }, (_, i) => (i / 15) * 0.955), 0.958, 0.967, 0.975, 0.983, 0.99, 0.995, 0.9985, 1];
export class Curtain {
  private mesh: Mesh; private look = new Float32Array(3); private stray = new Float32Array(3); private split: number; private shy: Shy;
  constructor(gl: GL, private kit: Kit, private page: PageDef) {
    const s = (this.shy = page.shy!), { x0, x1, y0, y1 } = s.rect, r = rng(71), v: number[] = [], idx: number[] = [], tall = y1 - y0, mid = (x0 + x1) / 2, wide = (x1 - x0) / 2, roof = page.ceilings[0]?.[0]?.[0] ?? x0;
    const arm = (to: number, y: number, len: number, w: number, below: boolean) => {
      // Nothing hangs from open water: in front of the rock they lean out from it.
      const x = below ? to : Math.max(to, roof + 0.2 + 0.35 * (to - x0)), lean = (x - to) / Math.max(len, 1), base = v.length / 8, side = lean > 0 || to + (r() - 0.5) * 0.9 * wide < mid ? -1 : 1, seed = Math.min(0.999, r()) + (below ? 2 : 0);
      ROWS.forEach((t, i) => { for (const q of [-1, 0, 1]) v.push(x, y, len, w, t, q, side * (1 + lean), seed); if (i) for (const q of [0, 1]) { const b = base + i * 3 + q; idx.push(b - 3, b - 2, b, b - 2, b + 1, b); } });
    };
    // From the back to the front: rows that hang, rows that stand, short thick ones where they come out of the rock, and the last of them in front of whoever goes through.
    const row = (n: number, spread: number, len: number, w: number, below: boolean) => { for (let i = 0; i < n; i++) { const u = ((i * 0.618 + 0.13) % 1) * 2 - 1; arm(mid + u * spread * wide, below ? y1 + 0.3 : y0 - 0.15 - 0.45 * r(), len * (0.8 + 0.32 * r()) * (1 - 0.16 * u * u), w * (0.75 + 0.5 * r()), below); } };
    row(13, 1.0, tall * 0.98, 0.34, false); row(11, 1.05, tall * 0.42, 0.30, true); row(12, 0.95, tall * 0.84, 0.24, false); row(8, 0.9, tall * 0.26, 0.26, true); row(9, 1.02, tall * 0.2, 0.42, false);
    this.split = idx.length;
    row(6, 0.95, tall * 0.68, 0.17, false); row(7, 1.1, tall * 0.2, 0.2, true); row(7, 1.08, tall * 0.13, 0.36, false);
    this.mesh = new Mesh(gl, [4, 4], Float32Array.from(v), Uint16Array.from(idx));
  }
  get tris() { return this.mesh.count / 3; }
  update(f: Frame): void {
    strayAt(this.shy, f.time, this.stray);
    const t = this.page.things, near = t?.calm ? 1 : this.near;
    this.look[0] = t?.open ?? 0; this.look[1] = damp(this.look[1]!, near, 2, f.dt); this.look[2] = f.reducedMotion ? 0.35 : 1;
  }
  /** 0..1: how close light is; it notices long before it gives way. */
  near = 0;
  get at() { return this.shy; }
  draw(f: Frame, front: boolean): void {
    const { kit, mesh, split } = this;
    setFrame(kit.shy.use(), f).set('uPaper', kit.paper).set('uWash', kit.wash).set('uShy', this.look).set('uStray', this.stray).set('uBack', front ? 1.08 : 0.9);
    if (front) mesh.draw(4, mesh.count - split, split); else mesh.draw(4, split);
  }
  dispose(): void { this.mesh.dispose(); }
}
