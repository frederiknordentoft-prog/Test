// The things that lie around the sheet. Each is modelled once as a small solid, lit by the scene's light,
// baked to a sprite, and from then on just picked up and put down.
import { FULL_VS, Program, Target, drawFull, type GL } from '../core/gl';
import { PIGMENT_COLOR, SHORE } from '../core/palette';
import type { InkId, PigmentId, Stroke } from '../core/types';
import { GRAIN_TILE } from './grain';
import type { InkRenderer } from './renderer';

export type ToolId = InkId | PigmentId | 'eraser' | 'undo' | 'blank';

/** Side of a sprite in css px. The object itself fills about 0.75 of it. */
export const TOOL_PX = 108;

const SDF = `
float box(vec3 p,vec3 b,float r){ vec3 q=abs(p)-b+r; return length(max(q,0.0))+min(max(q.x,max(q.y,q.z)),0.0)-r; }
float cylY(vec3 p,float r,float h,float e){ vec2 d=vec2(length(p.xz)-r,abs(p.y)-h)+e; return min(max(d.x,d.y),0.0)+length(max(d,0.0))-e; }
float cylX(vec3 p,float r,float h,float e){ return cylY(p.yxz,r,h,e); }
float smin(float a,float b,float k){ float h=max(k-abs(a-b),0.0)/k; return min(a,b)-h*h*k*0.25; }
mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
float n2(vec2 p){ return texture(uGrain,p/${GRAIN_TILE.toFixed(1)}).b; }
float nf(vec2 p){ return texture(uGrain,p/${GRAIN_TILE.toFixed(1)}).a; }
`;

/** Each kind: map(p) -> (distance, material) and surf(): sets colour, gloss and alpha at a hit. y down, z towards the eye. */
const KIND: Record<string, string> = {
  ink: `
  float body(vec3 p){ return smin(box(p-vec3(0,0.30,0),vec3(0.60,0.44,0.34),0.13),cylY(p-vec3(0,-0.24,0),0.23,0.20,0.03),0.16); }
  vec2 map(vec3 p){ float g=body(p); float cap=cylY(p-vec3(0,-0.56,0),0.31+0.006*sin(atan(p.x,p.z)*26.0)*step(p.y,-0.46),0.17,0.035);
    float lip=cylY(p-vec3(0,-0.40,0),0.27,0.035,0.03); vec2 r=vec2(min(g,lip),1); if(cap<r.x) r=vec2(cap,2);
    float lab=max(box(p-vec3(0,0.36,0.33),vec3(0.36,0.23,0.03),0.012),-1.0); if(lab<r.x) r=vec2(lab,3); return r; }
  void surf(float m,vec3 p,vec3 n,inout vec3 c,inout float gloss,inout float a){
    if(m<1.5){ float level=-0.02+0.03*sin(p.x*4.0); float rim=1.0-abs(n.z); float wall=smoothstep(0.35,0.95,rim);
      if(p.y>level){ c=mix(vec3(0.050,0.075,0.140),vec3(0.17,0.29,0.47),pow(rim,2.5)); c+=vec3(0.10,0.20,0.34)*smoothstep(0.35,0.72,p.y)*(1.0-wall)*0.8;
        c+=vec3(0.25,0.36,0.48)*smoothstep(0.035,0.0,p.y-level); a=0.97; }
      else { c=vec3(0.68,0.78,0.80); a=mix(0.38,0.85,wall); }
      c=mix(c,vec3(0.72,0.84,0.88),wall*0.35); gloss=1.0; }
    else if(m<2.5){ float k=n2(p.xy*5.0); c=mix(vec3(0.42,0.30,0.19),vec3(0.66,0.50,0.33),k*0.7+0.3*nf(p.xy*3.0)); c*=0.82+0.3*nf(vec2(atan(p.x,p.z)*2.0,p.y*1.5)); gloss=0.12; }
    else { c=vec3(0.955,0.925,0.855)*(0.95+0.08*nf(p.xy*3.0)); vec2 q=p.xy-vec2(0.0,0.37); float drop=length(q*vec2(1.0,1.0-0.45*smoothstep(0.02,-0.12,q.y))-vec2(0,0.02))-0.105-0.05*smoothstep(0.0,-0.14,q.y)*0.0;
      float tip=max(abs(q.x)-0.10*(q.y+0.17)/0.17,max(-q.y-0.17,q.y)); float ink=smoothstep(0.012,-0.012,min(drop,tip)+0.02*(nf(p.xy*2.0)-0.5));
      c=mix(c,vec3(0.09,0.12,0.20)*(0.9+0.5*n2(p.xy*4.0)),ink); gloss=0.03; } }`,
  feather: `
  vec3 Q(vec3 p){ p.xy=rot(0.62)*p.xy; return p; }
  vec2 map(vec3 p){ vec3 q=Q(p); float worn=0.10*smoothstep(0.55,0.86,q.x)*(q.y*0.9+0.35);
    float d=cylX(q-vec3(-0.02,0,0),0.215-0.012*n2(q.xy*3.0)-worn*0.55,0.84,0.05+0.02*nf(q.xy)); d=max(d,dot(q-vec3(0.80,0,0.05),normalize(vec3(0.8,-0.25,0.62)))-0.02);
    vec2 r=vec2(d,1); float sleeve=cylX(q-vec3(-0.40,0,0),0.232,0.34+0.012*nf(q.yz*2.0),0.012); if(sleeve<r.x) r=vec2(sleeve,2); return r; }
  void surf(float m,vec3 p,vec3 n,inout vec3 c,inout float gloss,inout float a){ vec3 q=Q(p); vec2 u=vec2(q.x,atan(q.y,q.z)*0.25);
    if(m<1.5){ c=vec3(0.985,0.972,0.940)*(0.93+0.10*nf(u*3.5)); c-=0.10*smoothstep(0.62,0.80,n2(u*6.0)); }
    else { c=mix(vec3(0.44,0.53,0.60),vec3(0.52,0.61,0.67),nf(u*4.0)); float s=abs(q.x+0.40); c=mix(c,vec3(0.93,0.90,0.83),smoothstep(0.012,0.0,abs(s-0.27)-0.012)+smoothstep(0.012,0.0,abs(s-0.215)-0.004)); c*=0.97+0.05*nf(u*9.0); }
    gloss=0.02; }`,
  graphite: `
  vec3 Q(vec3 p){ p.xy=rot(0.62)*p.xy; return p; }
  vec2 map(vec3 p){ vec3 q=Q(p); float an=0.5236, th=atan(q.z,q.y), k=mod(th+an,2.0*an)-an; float hex=length(q.yz)*cos(k)-0.19; float d=max(hex,abs(q.x)-0.86);
    float cone=length(q.yz)*0.92-(0.88-q.x)*0.42; float wood=max(d,cone); return vec2(wood,1); }
  void surf(float m,vec3 p,vec3 n,inout vec3 c,inout float gloss,inout float a){ vec3 q=Q(p); float cone=(0.88-q.x)*0.457; float r=length(q.yz);
    c=mix(vec3(0.27,0.29,0.34),vec3(0.44,0.46,0.52),nf(vec2(q.x*0.25,atan(q.y,q.z)*3.0))); c+=vec3(0.30,0.32,0.36)*smoothstep(0.60,0.78,n2(vec2(q.x*2.0,atan(q.y,q.z)*7.0))); c+=vec3(0.26,0.28,0.32)*exp(-pow((q.x+0.10)*2.6,2.0)); c*=vec3(0.97,0.93,0.87); gloss=0.75;
    if(q.x<-0.66) { c=vec3(0.62,0.57,0.46); gloss=0.5; } }`,
  amber: `
  vec3 Q(vec3 p){ p.xy=rot(-0.4)*p.xy; return p; }
  vec2 map(vec3 p){ vec3 q=Q(p); float d=length(q*vec3(0.80,1.10,1.25))-0.58; d+=0.06*sin(q.x*4.2+1.0)*sin(q.y*3.7)+0.045*sin(q.y*6.0+q.z*5.0); d=-smin(-d,-(dot(q,normalize(vec3(0.62,0.50,0.60)))-0.43-0.006*sin(length(q.xy-vec2(0.7,0.1))*24.0)),0.05); return vec2(d*0.72,1); }
  void surf(float m,vec3 p,vec3 n,inout vec3 c,inout float gloss,inout float a){ vec3 q=Q(p); float th=clamp(n.z,0.0,1.0), lee=clamp(dot(n.xy,vec2(0.45,0.89))*0.9+0.25,0.0,1.0), cut=smoothstep(0.90,0.97,dot(n,normalize(vec3(0.62*0.921-0.50*0.389,0.50*0.921+0.62*0.389,0.60))));
    c=mix(vec3(0.42,0.13,0.01),vec3(0.80,0.36,0.04),th); c+=vec3(0.62,0.44,0.10)*lee*lee*1.15; c+=vec3(0.30,0.21,0.05)*cut; c*=0.90+0.20*nf(q.xy*1.1);
    // A gnat that did not get away, and the air it breathed.
    vec2 e=q.xy-vec2(-0.20,0.02); float bug=length(e*vec2(1.0,2.1))-0.085; bug=min(bug,length(e-vec2(0.095,0.0))-0.035); bug=min(bug,max(abs(e.y+0.9*abs(e.x-0.02))-0.010,abs(e.x-0.02)-0.13)); c=mix(c,vec3(0.13,0.045,0.02),0.85*smoothstep(0.018,-0.012,bug));
    float air=length(q.xy-vec2(-0.42,-0.16))-0.034; air=min(air,length(q.xy-vec2(-0.02,-0.27))-0.022); air=min(air,length(q.xy-vec2(0.12,0.10))-0.018); c=mix(c,vec3(1.0,0.76,0.36),0.8*smoothstep(0.012,0.0,abs(air)));
    gloss=1.0; a=0.97; }`,
  glow: `
  float body(vec3 p){ return smin(length(p-vec3(0,0.22,0))-0.50,cylY(p-vec3(0,-0.36,0),0.17,0.18,0.03),0.14); }
  vec2 map(vec3 p){ vec2 r=vec2(body(p),1); float cork=cylY(p-vec3(0,-0.62,0),0.18+0.02*p.y,0.12,0.03); if(cork<r.x) r=vec2(cork,2); return r; }
  void surf(float m,vec3 p,vec3 n,inout vec3 c,inout float gloss,inout float a){ if(m<1.5){ float rim=1.0-abs(n.z); float lv=0.04;
      if(p.y>lv){ c=mix(vec3(0.78,1.0,0.93),vec3(0.24,0.74,0.64),pow(rim,1.4)); c=mix(c,vec3(1.0),0.3*n2(p.xy*4.0)*(1.0-rim)); a=1.0; } else { c=vec3(0.66,0.86,0.84); a=mix(0.35,0.9,smoothstep(0.4,1.0,rim)); } gloss=0.9; }
    else { c=vec3(0.60,0.45,0.29)*(0.8+0.4*nf(p.xy*3.0)); gloss=0.05; } }`,
  pan: `
  vec2 map(vec3 p){ p.xy=rot(uTurn)*p.xy; float out1=box(p,vec3(0.60,0.60,0.20),0.10), hole=box(p-vec3(0,0,0.20),vec3(0.52,0.52,0.26),0.07); vec2 r=vec2(max(out1,-hole)-0.008,1);
    float dip=0.13*exp(-dot(p.xy-vec2(0.06,-0.04),p.xy-vec2(0.06,-0.04))*6.5); float cake=max(box(p-vec3(0,0,-0.04),vec3(0.515,0.515,0.16),0.05),p.z-0.115+dip+0.018*(n2(p.xy*1.6)-0.5));
    if(cake<r.x) r=vec2(cake,2); return r; }
  void surf(float m,vec3 p,vec3 n,inout vec3 c,inout float gloss,inout float a){ vec2 q=rot(uTurn)*p.xy;
    if(m<1.5){ c=vec3(0.870,0.860,0.825); float chip=smoothstep(0.70,0.76,n2(q*4.0+uTurn*9.0)); c=mix(c,vec3(0.25,0.27,0.31),chip*0.7); float st=smoothstep(0.52,0.75,n2(q*3.0+4.0)); c=mix(c,uColor,st*0.40*smoothstep(0.0,0.2,p.z)); gloss=0.65; }
    else { float dipk=exp(-dot(q-vec2(0.06,-0.04),q-vec2(0.06,-0.04))*6.5); c=uColor*mix(0.80,0.62,dipk)*(0.90+0.2*n2(q*7.0)); c=mix(c,uColor*1.12,smoothstep(0.25,0.6,length(q))*0.5); gloss=0.25+0.75*smoothstep(0.35,0.65,dipk+0.25*(n2(q*3.0)-0.5)); } }`,
  // A sheet that was crumpled up: start again. Flat facets, sharp folds, and squares that bend with them.
  blank: `
  vec3 dir(int i){ float k=float(i)+0.5, y=1.0-2.0*k/17.0, a=k*2.39996; float r=sqrt(max(0.0,1.0-y*y)); return vec3(cos(a)*r,y,sin(a)*r); }
  vec3 fold(vec3 p){ return p+0.10*vec3(n2(p.yz*1.3+2.0)-0.5,n2(p.xz*1.3+5.0)-0.5,n2(p.xy*1.3)-0.5); }
  vec2 map(vec3 p){ vec3 q=fold(p); float d=-1.0,e=-1.0; for(int i=0;i<17;i++){ float v=dot(q,dir(i))-0.52-0.13*fract(sin(float(i)*12.9898)*43758.5453); if(v>d){ e=d; d=v; } else if(v>e) e=v; }
    d+=0.035*smoothstep(0.05,0.0,abs(d-e-0.09)); return vec2(d*0.72,1); }
  void surf(float m,vec3 p,vec3 n,inout vec3 c,inout float gloss,inout float a){ vec3 q=fold(p); float best=-9.0,k=0.0; for(int i=0;i<17;i++){ float v=dot(q,dir(i))-0.52-0.13*fract(sin(float(i)*12.9898)*43758.5453); if(v>best){ best=v; k=float(i); } }
    vec2 g=rot(k*1.9)*p.xy*3.6+k*0.37; vec2 l=abs(fract(g)-0.5); c=vec3(1.16,1.10,0.98)*(0.95+0.08*nf(p.xy*3.0)); c=mix(c,vec3(0.56,0.66,0.74),0.45*smoothstep(0.045,0.015,min(l.x,l.y))); gloss=0.02; }`,
  eraser: `
  vec3 Q(vec3 p){ p.xy=rot(0.38)*p.xy; return p; }
  vec2 map(vec3 p){ vec3 q=Q(p); float d=box(q,vec3(0.74,0.36,0.22),0.10); vec3 w=q-vec3(0.90,0.42,0.25); d=smin(d,1e3,0.01); d=-smin(-d,length(w)-0.30,0.18); d+=0.0022*nf(q.xy*1.2)+0.012*n2(q.xy*1.5);
    vec2 r=vec2(d,1); float s=box(q-vec3(-0.26,0,0),vec3(0.36,0.378,0.238),0.045); if(s<r.x) r=vec2(s,2); return r; }
  void surf(float m,vec3 p,vec3 n,inout vec3 c,inout float gloss,inout float a){ vec3 q=Q(p);
    if(m<1.5){ c=vec3(0.880,0.810,0.735)*(0.95+0.08*nf(q.xy*3.0)); float w=smoothstep(0.52,0.16,length(q-vec3(0.76,0.30,0.20))); c=mix(c,vec3(0.36,0.38,0.45),clamp(w*(0.35+0.9*nf(q.xy*1.4+3.0)),0.0,1.0)); gloss=0.06; }
    else { c=vec3(0.36,0.53,0.62); float b=abs(q.x+0.26); c=mix(c,vec3(0.94,0.91,0.84),smoothstep(0.012,-0.012,b-0.13)); c=mix(c,vec3(0.20,0.30,0.40),smoothstep(0.012,0.0,abs(b-0.17)-0.012)); c*=0.94+0.10*nf(q.xy*5.0); c=mix(c,vec3(0.93,0.90,0.84),smoothstep(0.62,0.80,nf(q.xy*1.6+1.0))*smoothstep(0.25,0.35,max(abs(q.y),b))*0.8); gloss=0.10; } }`,
};

const bakeFs = (kind: string) => `uniform sampler2D uGrain; uniform vec3 uColor; uniform float uTurn; in vec2 vUv; out vec4 o; ${SDF} ${KIND[kind]}
vec3 nrm(vec3 p){ vec2 e=vec2(0.004,0); return normalize(vec3(map(p+e.xyy).x-map(p-e.xyy).x,map(p+e.yxy).x-map(p-e.yxy).x,map(p+e.yyx).x-map(p-e.yyx).x)); }
vec4 shot(vec2 q){ vec3 p=vec3(q,1.0); vec2 h=vec2(1); for(int i=0;i<56;i++){ h=map(p); if(h.x<0.0015||p.z<-0.7) break; p.z-=h.x*0.8; } if(h.x>0.02) return vec4(0);
  vec3 n=nrm(p), L=normalize(vec3(-0.45,-0.89,1.05)), H=normalize(L+vec3(0,0,1)); vec3 c=vec3(0.5); float gloss=0.0,a=1.0; surf(h.y,p,n,c,gloss,a);
  float sh=1.0,t=0.05; for(int i=0;i<14;i++){ float d=map(p+L*t).x; sh=min(sh,7.0*d/t); t+=clamp(d,0.03,0.14); } sh=clamp(sh,0.0,1.0);
  float ao=clamp(0.35+3.2*map(p+n*0.20).x,0.0,1.0), dif=max(dot(n,L),0.0);
  vec3 lit=vec3(1.0,0.965,0.90)*dif*mix(0.25,1.0,sh)*0.92+vec3(0.40,0.44,0.52)*(0.62+0.38*n.z)*ao*0.86+vec3(0.16,0.12,0.08)*max(n.y,0.0);
  float sp=pow(max(dot(n,H),0.0),mix(12.0,140.0,gloss))*gloss, win=smoothstep(0.90,0.94,dot(n,normalize(vec3(-0.42,-0.55,1.15))))*smoothstep(0.985,0.965,dot(n,normalize(vec3(-0.42,-0.55,1.15))));
  float fr=pow(1.0-max(n.z,0.0),3.0)*gloss; c=c*lit+vec3(1.0,0.98,0.94)*(sp*0.9*sh+win*0.16*gloss)+vec3(0.55,0.65,0.75)*fr*0.30;
  a=max(a,clamp(sp+win*0.16*gloss,0.0,1.0)); return vec4(c,1.0)*a; }
void main(){ vec2 q=(vUv*2.0-1.0)*1.04; vec2 d=vec2(dFdx(q.x),dFdy(q.y))*0.25; vec4 s=shot(q+d*vec2(-1,-0.5))+shot(q+d*vec2(0.5,-1))+shot(q+d*vec2(1,0.5))+shot(q+d*vec2(-0.5,1)); o=s*0.25; }`;

/** A torn scrap with one corner turned back; the arrow on it is drawn with the real graphite. */
const SCRAP_FS = `uniform sampler2D uGrain; in vec2 vUv; out vec4 o; ${SDF}
float shape(vec2 q){ vec2 r=rot(-0.07)*q; r+=0.055*(vec2(n2(r*2.2),n2(r*2.2+3.0))-0.5)+0.030*(vec2(nf(r*2.5),nf(r*2.5+3.0))-0.5); vec2 d=abs(r)-vec2(0.70,0.62); return max(d.x,d.y); }
void main(){ vec2 q=(vUv*2.0-1.0)*1.04; float aa=fwidth(q.x); vec2 N=normalize(vec2(1.0,-0.86)); float t=dot(q,N)-0.62; float d=shape(q);
  vec4 g=texture(uGrain,q*0.42/${GRAIN_TILE.toFixed(1)}*4.0); vec3 c=vec3(0.945,0.915,0.845)*(0.97+0.06*g.b)-vec3(0.05)*smoothstep(0.5,1.0,g.g); c*=1.0+0.10*(g.a-0.5);
  float a=smoothstep(aa,-aa,d)*smoothstep(aa,-aa,t); c=mix(c,vec3(1.0,0.985,0.95),smoothstep(-0.05,0.0,d)*0.8); c*=1.0-0.30*exp(t*7.0)*step(t,0.0);
  vec2 m=q-N*2.0*t; float fd=shape(m); float f=smoothstep(aa,-aa,fd)*smoothstep(-aa,aa,-t); f*=step(-0.52,t);
  float roll=clamp(-t/0.30,0.0,1.0); vec3 fc=vec3(0.985,0.965,0.915)*(0.80+0.22*smoothstep(0.0,0.35,roll))*(0.97+0.05*g.a);
  float fs=smoothstep(0.10,-0.02,shape(m+vec2(-0.03,-0.05)))*step(t,0.0)*step(-0.52,t); c*=1.0-0.22*fs*(1.0-f); c=mix(c,fc,f); a=max(a,f); o=vec4(c,1)*a; }`;

/** One step back: the sign is written with the player's own ink, thick enough to be read across the table. */
const ARROW: Stroke[] = [[[4.45, 4.75], [4.95, 3.95], [4.75, 3.05], [3.9, 2.62], [2.8, 2.6], [1.75, 2.66]], [[2.72, 1.72], [1.66, 2.66], [2.78, 3.62]]]
  .map((path, k) => ({ tool: 'pen', ink: 'ink', pigment: null, pts: soft(path as [number, number][], k ? 6 : 5).map(([x, y], i) => ({ x, y, p: 0.95, t: i * 30 })) }));
/** Corners stay, everything else bends. */
function soft(path: [number, number][], n: number): [number, number][] {
  if (path.length === 3) return path;
  const at = (i: number) => path[Math.min(path.length - 1, Math.max(0, i))]!, cr = (a: number, b: number, c: number, d: number, t: number) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  return path.slice(1).flatMap((_, i) => Array.from({ length: n }, (_v, j): [number, number] => [0, 1].map((k) => cr(at(i - 1)[k]!, at(i)[k]!, at(i + 1)[k]!, at(i + 2)[k]!, (j + 1) / n)) as [number, number]));
}

/** The tin the pans lie in: white enamel with a blue rim, chipped where it has been knocked. */
const TRAY_FS = `uniform sampler2D uGrain; uniform vec2 uHalf; uniform vec2 uWell; uniform float uPans; in vec2 vT; out vec4 o; vec4 g8(vec2 p){ return texture(uGrain,p/300.0); }
float rb(vec2 p,vec2 b,float r){ vec2 q=abs(p)-b+r; return length(max(q,0.0))+min(max(q.x,q.y),0.0)-r; }
void main(){ vec2 p=(vT*2.0-1.0)*(uHalf+30.0); float d=rb(p,uHalf,15.0); float aa=fwidth(p.x); float a=smoothstep(aa,-aa,d); float s=rb(p-vec2(4.0,9.0),uHalf,15.0); float under=0.50*smoothstep(20.0,-8.0,s); if(a<=0.0){ o=vec4(vec3(0.05,0.06,0.11)*under,under); return; } vec4 g=g8(p), f=g8(p*3.1);
  // Rolled rim, sloping wall, flat floor; the light comes from the upper left.
  float e=0.8; vec2 n=vec2(rb(p+vec2(e,0),uHalf,15.0)-rb(p-vec2(e,0),uHalf,15.0),rb(p+vec2(0,e),uHalf,15.0)-rb(p-vec2(0,e),uHalf,15.0))/(2.0*e); float lit=dot(n,vec2(-0.45,-0.89));
  float rim=smoothstep(-7.0,-5.5,d), roll=sin(clamp((d+7.0)/7.0,0.0,1.0)*3.14159), wall=smoothstep(-16.0,-7.0,d)*(1.0-rim);
  vec3 c=vec3(0.900,0.890,0.850)*(0.97+0.05*g.b); c*=1.0-wall*(0.20+0.20*lit); vec3 blue=vec3(0.170,0.270,0.385); c=mix(c,blue*(0.72+0.55*roll)+vec3(0.55,0.60,0.62)*pow(roll,3.0)*max(lit,0.0)*0.8,rim);
  float chip=smoothstep(0.80,0.83,g8(p*3.3+vec2(61.0,20.0)).b)*smoothstep(-9.0,-5.0,d); c=mix(c,vec3(0.17,0.165,0.175)*(0.8+0.5*f.a),chip*0.9);
  // Each pan throws a shade on the floor of the tin, and has left some of its colour there.
  float x=p.x-clamp(floor((p.x+uPans*0.5*uWell.x)/uWell.x)+0.5,0.5,uPans-0.5)*uWell.x+uPans*0.5*uWell.x; float w=rb(vec2(x-3.0,p.y-uWell.y-5.0),vec2(34.0),12.0); c*=1.0-0.42*smoothstep(9.0,-5.0,w)*(1.0-rim);
  c-=0.06*smoothstep(0.55,0.8,g8(p*0.8+7.0).b); o=vec4(c,1.0)*a+vec4(vec3(0.05,0.06,0.11)*under,under)*(1.0-a); }`;

const SPRITE_VS = `uniform vec4 uAt; uniform vec2 uRes; uniform vec2 uRot; out vec2 vT;
void main(){ vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.0-1.0; vT=c*0.5+0.5; vec2 q=c*uAt.zw; q=vec2(q.x*uRot.x-q.y*uRot.y,q.x*uRot.y+q.y*uRot.x)+uAt.xy; gl_Position=vec4(q.x/uRes.x*2.0-1.0,1.0-q.y/uRes.y*2.0,0.0,1.0); }`;
const SPRITE_FS = `uniform sampler2D uT; uniform vec4 uShade; uniform vec3 uTone; uniform vec2 uGlint; in vec2 vT; out vec4 o;
void main(){ vec2 t=vec2(vT.x,1.0-vT.y); if(uShade.a<=0.0){ o=texture(uT,t); o.rgb*=uGlint.y; float b=vT.x+0.45*vT.y-uGlint.x; o.rgb+=vec3(1.0,0.95,0.84)*o.a*(0.85*exp(-b*b*160.0)+0.35*exp(-pow((b+0.17)*22.0,2.0))); return; }
  float s=0.0; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 u=(t-0.5)*1.5+0.5+vec2(x,y)*uShade.b; vec2 in1=step(vec2(0),u)*step(u,vec2(1)); s+=textureLod(uT,u,uShade.g).a*in1.x*in1.y; }
  o=vec4(uTone,1.0)*(s/9.0*uShade.a); }`;

export class ToolSprites {
  private sprites = new Map<ToolId, Target>();
  private readonly bakers: Record<string, Program>;
  private prog: Program; private tin: Program;
  private vao: WebGLVertexArrayObject;
  private px = 0;
  constructor(private gl: GL, private ink: InkRenderer) {
    this.prog = new Program(gl, SPRITE_VS, SPRITE_FS);
    this.tin = new Program(gl, SPRITE_VS, TRAY_FS);
    // Here, not at the first use, so that they compile side by side with everything else.
    this.bakers = Object.fromEntries(['ink', 'feather', 'graphite', 'amber', 'glow', 'pan', 'eraser', 'blank', 'undo'].map((k) => [k, new Program(gl, FULL_VS, k === 'undo' ? SCRAP_FS : bakeFs(k))]));
    this.vao = gl.createVertexArray()!;
  }

  /** Bake what is missing. Call when the sheet opens, not while drawing. */
  prepare(ids: readonly ToolId[], dpr: number) {
    const px = Math.round(TOOL_PX * dpr);
    if (px !== this.px) { this.dispose(); this.px = px; }
    for (const id of ids) if (!this.sprites.has(id)) this.sprites.set(id, this.bake(id, px));
  }

  private bake(id: ToolId, px: number): Target {
    const { gl } = this, t = new Target(gl, px, px, { mips: true });
    const color = id in PIGMENT_COLOR ? PIGMENT_COLOR[id as PigmentId] : null;
    const kind = color ? 'pan' : id;
    t.bind([0, 0, 0, 0]);
    gl.disable(gl.BLEND);
    this.bakers[kind]!.use().set('uGrain', this.ink.grain).set('uColor', color ?? [0, 0, 0]).set('uTurn', color ? (color[0] * 7 % 1 - 0.5) * 0.24 : 0);
    drawFull(gl);
    gl.enable(gl.BLEND);
    if (id === 'undo') this.ink.draw(ARROW, { ox: 0, oy: 0, ppt: px / 6.4, w: px, h: px });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    t.tex.genMips();
    return t;
  }

  /**
   * x, y: centre in device px. lift 0..1 raises the thing off the ground: larger, and its shadow slides away and softens.
   * glint: a light that runs over it, 0..1. warm: how strongly it glows in the accent colour. dim: 1 fully lit.
   */
  draw(id: ToolId, x: number, y: number, angle: number, lift: number, resX: number, resY: number, o: { size?: number; alpha?: number; glint?: number; warm?: number; dim?: number } = PLAIN) {
    const s = this.sprites.get(id), { gl } = this;
    if (!s || o.alpha === 0) return;
    const size = o.size ?? 1, half = this.px / 2 * size * (1 + 0.22 * lift), u = this.px / TOOL_PX * size;
    const p = this.prog.use().set('uT', s.tex).set('uRes', [resX, resY]).set('uRot', [Math.cos(angle), Math.sin(angle)]).set('uGlint', [(o.glint ?? 0) * 2.2 - 0.4, o.dim ?? 1]).set('uTone', SHADE);
    gl.bindVertexArray(this.vao);
    const pass = (dx: number, dy: number, k: number, shade: readonly number[]) => {
      p.set('uAt', [x + dx * u, y + dy * u, half * k, half * k]).set('uShade', shade); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    const mip = Math.log2(this.px / 84);
    if (o.warm) { p.set('uTone', SHORE.accent); pass(0, 0, 1.5, [0, 3.2 + mip, 0.075, o.warm]); p.set('uTone', SHADE); }
    pass(3 + 6 * lift, 6 + 14 * lift, 1.5, [0, 2.2 + 0.8 * lift + mip, 0.035 + 0.035 * lift, 0.42]);
    pass(1 + 2 * lift, 2 + 4 * lift, 1.5, [0, 1 + 1.2 * lift + mip, 0.012 + 0.02 * lift, 0.38 * (1 - 0.6 * lift)]);
    pass(0, 0, 1, NONE);
    gl.bindVertexArray(null);
  }

  /** The tin for `pans` pans, `step` css px apart. x, y: its centre, css px. halfH: css px. wellY: the pans' centre, seen from there. */
  tray(pans: number, step: number, x: number, y: number, halfH: number, wellY: number, dpr: number, resX: number, resY: number) {
    const { gl } = this, w = pans * step / 2 + 12;
    this.tin.use().set('uGrain', this.ink.grain).set('uHalf', [w, halfH]).set('uWell', [step, wellY]).set('uPans', pans).set('uRes', [resX, resY]).set('uRot', [1, 0]).set('uAt', [x * dpr, y * dpr, (w + 30) * dpr, (halfH + 30) * dpr]);
    gl.bindVertexArray(this.vao);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.bindVertexArray(null);
  }

  dispose() { for (const t of this.sprites.values()) t.dispose(); this.sprites.clear(); }
}
const PLAIN = {}, NONE = [0, 0, 0, 0], SHADE = [0.05, 0.06, 0.11];
