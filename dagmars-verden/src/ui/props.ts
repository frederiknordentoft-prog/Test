// The two things that lie on top of the book during play: a pencil that opens the sheet and a ribbon that closes the book.
// They belong to the reader's room, not to the page, so they keep the room's light (the same as the sheet's tools).
import type { Frame } from '../core/frame';
import { blendPremultiplied, drawFull, FULL_VS, Program, Target, type GL } from '../core/gl';
import { clamp, damp, smooth, spring } from '../core/math';

export type PropId = 'pencil' | 'ribbon';

// Sizes in css px at size class 1.
const PENCIL_L = 142, PENCIL_R = 7.6, PENCIL_BOX = [156, 26] as const, REST = -0.36;
/** The pencil is baked in several positions around its own axis, so it can truly roll. Radians to each side. */
const ROLL = 0.42, ROLLS = 9;
const RIBBON_W = 26, RIBBON_L = 84, RIBBON_BOX = [34, 168] as const;
/** Sprites are baked this much finer than the screen: they are always drawn at an angle or bent. */
const FINE = 1.6;
const TAP = 28, EDGE = 24;

const NOISE = `
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*(3.0-2.0*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float nf(vec2 p){ return (vn(p)*4.0+vn(p*2.1+7.3)*2.0+vn(p*4.3+1.7))/7.0; }
vec3 lin(vec3 c){ return c*c; }`;

/** Pencil space: x along the pencil towards the tip, y down across it, z towards the eye, in css px. */
const PENCIL_BAKE = `in vec2 vUv; out vec4 o; ${NOISE}
const float R=${PENCIL_R.toFixed(2)}, X1=${(PENCIL_L / 2).toFixed(1)}, TAPER=0.232, PI3=1.0471976;
const vec2 REST=vec2(${Math.cos(REST).toFixed(5)},${Math.sin(REST).toFixed(5)});
float roll;
vec3 turn(vec3 p){ float c=cos(roll),s=sin(roll); return vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z); }
// Teeth: place along the pencil, place around it, half length, half width, depth.
const int TEETH=8;
const vec4 T[TEETH]=vec4[](vec4(-63.2,0.42,1.25,3.0),vec4(-58.6,0.10,1.35,3.9),vec4(-53.4,0.30,1.30,3.6),vec4(-47.9,0.02,1.0,2.6),vec4(-60.2,1.25,1.3,2.8),vec4(-55.0,1.18,1.25,2.8),vec4(-61.4,-1.10,1.4,3.0),vec4(-55.9,-0.98,1.3,3.0));
const float TD[TEETH]=float[](1.5,2.1,1.7,0.8,1.6,1.4,1.7,1.5);
float bite(vec3 q,out float rim){ float th=atan(q.y,q.z), d=0.0; rim=0.0;
  for(int i=0;i<TEETH;i++){ vec4 t=T[i]; vec2 e=vec2(q.x-t.x+0.10*(th-t.y)*R*(h1(vec2(i,3))-0.5)*5.0,(th-t.y)*R)/t.zw; float r=length(e); d+=TD[i]*exp(-r*r*1.3); rim=max(rim,TD[i]*exp(-(r-1.05)*(r-1.05)*7.0)); }
  return d; }
float cone(vec3 q){ return (length(q.yz)-(X1+1.6-q.x)*TAPER)*0.974; }
float hexa(vec3 q){ float a=atan(q.y,q.z), k=mod(a+PI3*0.5,PI3)-PI3*0.5, r=length(q.yz); vec2 c=vec2(r*cos(k),abs(r*sin(k)));
  float e=0.9; vec2 d=vec2(c.x-R+e,c.y-(R-e)*0.57735); return d.y>0.0?length(vec2(max(d.x,0.0),d.y))-e:d.x-e; }
float map(vec3 p){ vec3 q=turn(p); float rim, b=q.x<-44.0?bite(q,rim):0.0;
  float d=hexa(q)+b, end=-X1-q.x+0.55*nf(q.yz*0.35)-0.25; float h=max(d,end); vec2 c=vec2(d,end)+1.7; if(c.x>0.0&&c.y>0.0) h=length(c)-1.7;
  float k=cone(q)+0.10*nf(vec2(atan(q.y,q.z)*3.0,q.x*0.10)); return max(max(h,k),q.x-X1+0.5+0.07*dot(q.yz,q.yz)); }
void surf(vec3 q,out vec3 c,out float gloss){
  float th=atan(q.y,q.z), k=mod(th+PI3*0.5,PI3)-PI3*0.5, edge=abs(k)/(PI3*0.5), r=length(q.yz); vec2 s=vec2(q.x,th*R);
  float cut=hexa(q)-cone(q), rag=0.7*(nf(s*0.7)-0.5)+0.5*(vn(s*1.9)-0.5);
  vec3 wood=mix(lin(vec3(0.78,0.63,0.47)),lin(vec3(0.90,0.78,0.63)),nf(vec2(s.x*0.045,th*3.2+4.0)));
  wood*=0.80+0.30*nf(vec2(s.x*0.10,th*9.0)); wood*=0.93+0.10*vn(vec2(s.x*1.7,th*1.3));
  if(cut<0.0+rag*0.35){
    float lead=2.05+0.35*(vn(vec2(th*2.0,3.0))-0.5)*2.0; float g=smoothstep(0.18,-0.18,r-lead);
    wood*=1.0-0.55*smoothstep(3.6,1.9,r)*nf(vec2(s.x*0.25,th*2.5));
    vec3 gr=lin(vec3(0.30,0.31,0.35))*(0.75+0.5*nf(vec2(s.x*0.5,th*5.0)));
    c=mix(wood,gr,g); gloss=mix(0.04,0.62,g); return; }
  vec3 blue=mix(lin(vec3(0.200,0.305,0.445)),lin(vec3(0.300,0.410,0.535)),nf(s*vec2(0.035,0.16)));
  blue=mix(blue,lin(vec3(0.38,0.48,0.58)),0.35*smoothstep(0.45,0.8,nf(s*vec2(0.02,0.4)+9.0)));
  c=blue; gloss=0.5;
  float band=q.x+X1; vec3 cream=lin(vec3(0.84,0.79,0.68))*(0.88+0.2*nf(s*0.5)); float dip=smoothstep(-0.15,0.15,8.6-band+0.35*(vn(vec2(th*2.5,1.0))-0.5));
  c=mix(c,cream,dip); c=mix(c,lin(vec3(0.70,0.60,0.40)),smoothstep(0.75,0.45,abs(band-10.9))*(0.35+0.5*smoothstep(0.38,0.5,nf(s*0.9))));
  // Wear: the paint goes first along the edges, where a hand holds it, and in fine scratches.
  float hold=smoothstep(-10.0,25.0,q.x)*smoothstep(48.0,30.0,q.x);
  float thin=edge+0.55*(nf(s*vec2(0.10,0.6)+2.0)-0.5)+0.35*(vn(s*vec2(0.5,1.4))-0.5)+0.16*hold;
  float w=smoothstep(1.02,1.10,thin); c=mix(c,mix(c,lin(vec3(0.62,0.66,0.68)),0.55),smoothstep(0.70,1.0,thin)*0.6);
  float scr=smoothstep(0.80,0.86,vn(vec2(s.x*0.09+3.0,s.y*2.6)))*smoothstep(0.45,0.6,vn(s*vec2(0.06,0.3)+5.0));
  w=max(w,scr*0.35);
  float chip=smoothstep(0.775,0.795,nf(s*vec2(0.30,0.42)+3.7)+0.13*edge*edge+0.03*hold); w=max(w,chip);
  float rim=0.0, b=q.x<-44.0?bite(q,rim):0.0; float crack=smoothstep(0.86,1.0,rim*(0.20+0.95*vn(s*0.8+1.0))); w=max(w,crack*0.6);
  float bruise=smoothstep(0.35,1.3,b); w=max(w,smoothstep(0.95,1.25,b*(0.45+0.9*nf(s*1.2+4.0)))*0.8);
  w=max(w,smoothstep(0.55,0.0,cut)*0.9);
  c=mix(c,wood*0.86,w); c*=1.0-0.38*bruise; gloss=mix(gloss,0.05,w)*(1.0-0.5*bruise); gloss*=0.75+0.4*nf(s*vec2(0.05,0.5)); }
vec3 nrm(vec3 p){ vec2 e=vec2(0.12,0); return normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx))); }
vec4 shot(vec2 q){ if(abs(q.y)>R*1.3||abs(q.x)>X1+1.0) return vec4(0); vec3 p=vec3(q,R*1.2); float h=1.0;
  for(int i=0;i<48;i++){ h=map(p); if(h<0.02||p.z<-R) break; p.z-=h*0.7; } if(h>0.15) return vec4(0);
  vec3 n=nrm(p), W=normalize(vec3(-0.45,-0.89,1.05)), L=vec3(REST.x*W.x+REST.y*W.y,-REST.y*W.x+REST.x*W.y,W.z), H=normalize(L+vec3(0,0,1));
  vec3 c; float gloss; surf(turn(p),c,gloss);
  float dif=max(dot(n,L),0.0), ao=clamp(0.45+1.1*map(p+n*0.9)/0.9*0.5,0.0,1.0)*mix(0.55,1.0,smoothstep(-R*0.9,R*0.5,p.z));
  vec3 lit=vec3(1.0,0.95,0.86)*dif*1.22+vec3(0.34,0.40,0.52)*(0.55+0.45*n.z)*ao*0.62+vec3(0.30,0.24,0.17)*max(n.y,0.0)*(1.0-n.z)*0.5;
  float sp=pow(max(dot(n,H),0.0),mix(10.0,90.0,gloss))*gloss, fr=pow(1.0-max(n.z,0.0),3.0)*gloss;
  c=c*lit+vec3(1.0,0.97,0.92)*sp*0.8+vec3(0.45,0.55,0.68)*fr*0.16; return vec4(sqrt(c),1.0); }
void main(){ float fy=vUv.y*${ROLLS}.0, i=min(floor(fy),${ROLLS - 1}.0); roll=(i/${ROLLS - 1}.0*2.0-1.0)*${ROLL.toFixed(3)};
  vec2 q=(vec2(vUv.x,fy-i)-0.5)*vec2(${PENCIL_BOX[0]}.0,${PENCIL_BOX[1]}.0); vec2 d=vec2(dFdx(q.x),fwidth(fy)*${PENCIL_BOX[1]}.0)*0.25;
  o=(shot(q+d*vec2(-1,-1))+shot(q+d*vec2(1,1))+shot(q+d*vec2(-1,1))+shot(q+d*vec2(1,-1)))*0.25; }`;

/** Flat silk in a bookbinder's oxblood, the same on every page: colour and weave only. The folds and the sheen are found per frame. v = 0 at the upper end, the tails end at v = 1. */
const RIBBON_BAKE = `in vec2 vUv; out vec4 o; ${NOISE}
const vec2 BOX=vec2(${RIBBON_BOX[0]}.0,${RIBBON_BOX[1]}.0); const float HW=${(RIBBON_W / 2).toFixed(1)}, FORK=11.0, END=${(RIBBON_BOX[1] - 5).toFixed(1)};
float inside(vec2 p,float aa){ float e=abs(p.x)-HW-0.25*(nf(vec2(p.y*0.35,p.x>0.0?3.0:9.0))-0.5); float cutLine=END-FORK*(1.0-abs(p.x)/HW)+0.5*(vn(vec2(p.x*1.6,2.0))-0.5);
  float a=smoothstep(aa,-aa,max(e,p.y-cutLine)); float id=floor(p.x/0.62), fr=h1(vec2(id,5.0)); float len=fr>0.62?(fr-0.62)*9.0:0.0;
  float th=smoothstep(0.26+aa*0.5,0.10,abs(p.x+0.35*sin(p.y*0.9+id)*smoothstep(0.0,3.0,p.y-cutLine)-(id+0.5)*0.62)); return max(a,th*step(e,0.0)*smoothstep(aa,-aa,p.y-cutLine-len)*0.75); }
void main(){ vec2 p=vec2((vUv.x-0.5)*BOX.x,vUv.y*BOX.y); float aa=fwidth(p.x)*0.6, a=inside(p,aa);
  float ax=abs(p.x), warp=vn(vec2(p.x*2.3,p.y*0.035)), slub=vn(vec2(p.x*0.35,floor(p.y/1.5)*7.0));
  float rib=0.5+0.5*cos(6.2831853*(p.y/1.5+0.06*sin(p.x*0.8))), fil=0.5+0.5*cos(6.2831853*p.x/0.9+3.1416*floor(p.y/1.5));
  vec3 c=mix(lin(vec3(0.285,0.082,0.125)),lin(vec3(0.345,0.108,0.150)),warp);
  c*=0.86+0.16*rib+0.10*fil*rib+0.12*(slub-0.5);
  float fade=smoothstep(0.35,0.75,nf(p*vec2(0.10,0.035)+2.0))*0.5+0.5*smoothstep(END-46.0,END,p.y); c=mix(c,lin(vec3(0.46,0.24,0.26))*(0.9+0.12*rib),fade*0.24);
  float sel=smoothstep(HW-2.0,HW-1.5,ax); c=mix(c,c*(1.10+0.10*cos(6.2831853*p.y/1.5)),sel); c*=1.0-0.30*smoothstep(0.45,0.0,abs(ax-(HW-2.1)));
  float cutLine=END-FORK*(1.0-ax/HW); c=mix(c,c*1.35,smoothstep(2.4,0.0,cutLine-p.y)*0.6);
  o=vec4(sqrt(c),1.0)*a; }`;

/** One quad per thing, in css px around uAt; the fragment shader lays the object over its own shadow. */
const VS = `uniform vec4 uAt; uniform vec4 uBox; out vec2 vP;
void main(){ vP=mix(uBox.xy,uBox.zw,vec2(gl_VertexID&1,gl_VertexID>>1)); vec2 q=(uAt.xy+vP)*uAt.zw; gl_Position=vec4(q.x*2.0-1.0,1.0-q.y*2.0,0.0,1.0); }`;

const OVER = `const vec3 NIGHT=vec3(0.05,0.06,0.11);
vec4 over(vec4 a,float shade){ return a+vec4(NIGHT,1.0)*shade*(1.0-a.a); }`;

/** uPose: cos, sin of the angle, roll 0..1 through the frames, lift. uShine: sweep position, sweep strength, tip glint, light. */
const PENCIL_FS = `uniform sampler2D uT; uniform vec4 uPose; uniform vec4 uShine; uniform vec3 uTint; uniform float uMute; in vec2 vP; out vec4 o; ${OVER}
const float R=${PENCIL_R.toFixed(2)}, X1=${(PENCIL_L / 2).toFixed(1)};
vec2 local(vec2 p,float lift){ vec2 q=vec2(p.x*uPose.x+p.y*uPose.y,p.y*uPose.x-p.x*uPose.y); float k=1.0+lift*(0.07+0.07*q.x/X1); return q/vec2(k*(1.0-0.05*lift),k); }
float body(vec2 q){ float half1=min(R*1.06,(X1+1.6-q.x)*0.24); vec2 d=vec2(abs(q.x)-X1,abs(q.y)-max(half1,0.3)); return length(max(d,0.0))+min(max(d.x,d.y),0.0); }
float shade(vec2 off,float blur,float lift){ float d=body(local(vP-off,lift)); float s=clamp(0.5-0.5*d/blur,0.0,1.0); return s*s*(3.0-2.0*s); }
vec4 tap(vec2 q,float i){ vec2 t=vec2(q.x/${PENCIL_BOX[0]}.0+0.5,clamp(q.y/${PENCIL_BOX[1]}.0+0.5,0.02,0.98)); if(abs(t.x-0.5)>0.5) return vec4(0); return textureGrad(uT,vec2(t.x,1.0-(t.y+i)/${ROLLS}.0),dFdx(q)*vec2(1.0/${PENCIL_BOX[0]}.0,-1.0/${PENCIL_BOX[1] * ROLLS}.0)*0.75,dFdy(q)*vec2(1.0/${PENCIL_BOX[0]}.0,-1.0/${PENCIL_BOX[1] * ROLLS}.0)*0.75); }
void main(){ float lift=uPose.w; vec2 q=local(vP,lift); float f=uPose.z*${ROLLS - 1}.0, i=min(floor(f),${ROLLS - 2}.0);
  vec4 c=mix(tap(q,i),tap(q,i+1.0),f-i);
  float l=dot(c.rgb,vec3(0.3,0.59,0.11)); float sweep=exp(-pow((q.x-uShine.x)/11.0,2.0))*uShine.y*smoothstep(3.0,-5.0,q.y); c.rgb+=c.a*vec3(1.0,0.97,0.90)*sweep*(0.05+0.45*l)*smoothstep(-0.02,0.10,c.b-c.r);
  vec2 g=(q-vec2(X1-5.5,-0.9))*vec2(0.30,1.15); c.rgb+=c.a*vec3(1.0,0.98,0.94)*uShine.z*exp(-dot(g,g))*0.85;
  c.rgb=mix(c.rgb,(vec3(dot(c.rgb,vec3(0.3,0.59,0.11)))*0.80+0.055*c.a)*vec3(0.98,1.0,1.05),0.62*uMute);
  c.rgb=min(c.rgb*uTint,c.a);
  float s1=shade(vec2(0.9,1.9)+lift*vec2(7.0,14.0),2.6+7.0*lift,lift)*0.50*(1.0-0.55*lift), s2=shade(vec2(3.4,6.6)+lift*vec2(9.0,18.0),8.0+9.0*lift,lift)*0.34;
  o=over(c,1.0-(1.0-s1)*(1.0-s2)); }`;

/** uWave: phase, height of the waves, sideways swing, pull. uLen: visible length from the page's top edge to the tips. */
const RIBBON_FS = `uniform sampler2D uT; uniform vec4 uWave; uniform float uLen; in vec2 vP; out vec4 o; ${OVER}
const float HW=${(RIBBON_W / 2).toFixed(1)}, FORK=11.0, END=${(RIBBON_BOX[1] - 5).toFixed(1)};
// y down the ribbon -> height above the page, its slope, sideways drift, twist
vec4 hang(float y){ float t=clamp(y/uLen,0.0,1.3), a=t*5.6-uWave.x, b=t*3.1-uWave.x*0.63+1.0; float g=uWave.y*(0.35+0.65*t);
  float z=1.6+g*(1.0+sin(a))*1.7+1.2*t*t*t, dz=g*cos(a)*1.7*5.6/max(uLen,50.0)+3.6*t*t/max(uLen,50.0); float x=g*1.9*t*sin(b)+uWave.z*t*t+1.8*sin(t*3.4+0.3); return vec4(z,dz,x,g*0.20*sin(b*1.4+0.8)*t+0.10*t); }
float mask(vec2 p,float blur){ vec4 h=hang(p.y); float u=(p.x-h.z)/cos(h.w); float d=max(abs(u)-HW,(p.y-uLen+FORK*(1.0-min(abs(u)/HW,1.0)))*0.78); float s=clamp(0.5-0.5*d/blur,0.0,1.0); return s*s*(3.0-2.0*s); }
void main(){ vec4 h=hang(vP.y); float u=(vP.x-h.z)/cos(h.w);
  vec2 t=vec2(u/${RIBBON_BOX[0]}.0+0.5,(vP.y-uLen+END)/${RIBBON_BOX[1]}.0); vec4 c=abs(t.x-0.5)<0.5?texture(uT,vec2(t.x,1.0-clamp(t.y,0.004,0.999)),-0.5):vec4(0);
  vec3 T=normalize(vec3(0.0,1.0,h.y*3.2)), N=normalize(vec3(-h.w*1.6+u/HW*0.22,-h.y*3.2,1.0)), L=normalize(vec3(-0.45,-0.89,1.05)), H=normalize(L+vec3(0,0,1));
  float dif=max(dot(N,L),0.0), th=dot(T,H), silk=pow(sqrt(max(1.0-th*th,0.0)),16.0);
  vec3 a=c.rgb*(0.50+0.58*dif); a+=c.rgb*silk*0.30+c.a*vec3(0.85,0.88,0.84)*silk*0.045;
  c.rgb=min(a,c.a);
  float s1=mask(vP-h.x*vec2(0.22,0.42),1.6+0.35*h.x)*0.44, s2=mask(vP-h.x*vec2(0.55,1.0)-vec2(0.8,1.6),4.0+0.8*h.x)*0.30;
  o=over(c,(1.0-(1.0-s1)*(1.0-s2))*smoothstep(1.0,18.0,uLen)); }`;

type Spring = { x: number; v: number };
/** Seconds from one invitation to the next, and how long one takes. */
const CALL_EVERY = 5.2, CALL = 1.9;

export class Props {
  /** 0 or 1, set by the caller; the things slide on or off by themselves. */
  shown = 0;
  /** The pencil would like to be picked up. */
  attention = false;

  private pencil: Program; private ribbon: Program; private readonly bakers: readonly [Program, Program];
  private vao: WebGLVertexArrayObject;
  private pencilArt: Target | null = null; private ribbonArt: Target | null = null;
  private key = '';
  /** Size class: css px per design px. */
  private k = 1;
  private safe = { top: 0, right: 0, bottom: 0, left: 0 };

  private inP: Spring = { x: 0, v: 0 }; private inR: Spring = { x: 0, v: 0 };
  private roll: Spring = { x: 0, v: 0 }; private lift: Spring = { x: 0, v: 0 };
  private tug: Spring = { x: 0, v: 0 }; private swing: Spring = { x: 0, v: 0 };
  private wait = 0; private was = 0; private held = 0; private pull = 0; private call = 0; private phase = 0; private calm = 0;
  /** 1 while the page is grey and the pencil is not needed: then it is as quiet as the page. */
  private mute = 0;

  private at = new Float32Array(4); private box = new Float32Array(4); private pose = new Float32Array(4);
  private shine = new Float32Array(4); private wave = new Float32Array(4); private tint = new Float32Array(3);

  constructor(private gl: GL) {
    this.pencil = new Program(gl, VS, PENCIL_FS);
    this.ribbon = new Program(gl, VS, RIBBON_FS);
    this.bakers = [new Program(gl, FULL_VS, PENCIL_BAKE), new Program(gl, FULL_VS, RIBBON_BAKE)];
    this.vao = gl.createVertexArray()!;
  }

  /** Bakes when the size has changed, and then leaves the default framebuffer bound: call it before the frame's passes. */
  update(dt: number, f: Frame): void {
    this.fit(f);
    dt = Math.min(dt, 1 / 30);
    const still = f.reducedMotion, on = this.shown > 0.5 ? 1 : 0;
    if (on !== this.was) { this.was = on; this.wait = 0; this.call = 0; }
    this.wait += dt;
    // The ribbon follows a moment after the pencil.
    spring(this.inP, on, on ? 1.0 : 1.45, still ? 1 : 0.72, dt);
    if (this.wait > 0.13) spring(this.inR, on, on ? 1.15 : 1.5, still ? 1 : 0.64, dt);

    this.held = Math.max(0, this.held - dt); this.pull = Math.max(0, this.pull - dt);
    spring(this.lift, this.held > 0 ? 1 : 0, this.held > 0 ? 3 : 2.2, still ? 1 : 0.62, dt);
    spring(this.tug, this.pull > 0 ? 1 : 0, this.pull > 0 ? 4 : 2.6, still ? 1 : 0.42, dt);
    spring(this.swing, 0, 0.9, 0.22, dt);

    const asks = this.attention && on === 1 && this.held <= 0 && this.inP.x > 0.9;
    if (asks || this.call > 0) {
      const before = this.call;
      this.call += dt;
      if (!still && this.call < CALL && (nudged(before, this.call, 0.25) || nudged(before, this.call, 0.72))) this.roll.v += before < 0.5 ? 5.2 : -4.4;
      if (this.call > CALL_EVERY || (!asks && this.call > CALL)) this.call = 0;
    }
    // A six-sided pencil tips on its edge and falls back; sliding across the page makes it rock too.
    spring(this.roll, clamp(this.inP.v * (still ? 0 : 0.055) + this.lift.x * (still ? 0 : 0.3), -0.3, 0.3), 1.9, 0.26, dt);

    const quiet = f.revealR < 0 && !this.attention ? 1 : 0;
    this.mute = this.inP.x < 0.01 ? quiet : damp(this.mute, quiet, 1.4, dt);
    this.calm = damp(this.calm, still ? 0.35 : 1, 3, dt);
    this.phase += dt * (0.85 + 0.12 * Math.min(4, Math.abs(f.windX))) * this.calm;
  }

  hit(xCss: number, yCss: number, f: Frame): PropId | null {
    if (this.shown < 0.5) return null;
    const { k } = this, w = f.resX / f.dpr;
    if (this.inR.x > 0.6 && Math.abs(xCss - this.ribbonX(w)) < Math.max(TAP, RIBBON_W * k * 0.5 + 10) && yCss < this.ribbonLen() + 14) return 'ribbon';
    if (this.inP.x > 0.6) {
      const c = Math.cos(REST), s = Math.sin(REST), dx = xCss - this.pencilX(), dy = yCss - this.pencilY(f.resY / f.dpr);
      const along = dx * c + dy * s, over = Math.max(0, Math.abs(along) - PENCIL_L * k * 0.5);
      if (Math.hypot(over, dy * c - dx * s) < TAP + 2) return 'pencil';
    }
    return null;
  }

  press(id: PropId): void {
    if (id === 'pencil') { this.held = 0.42; this.roll.v += 2.4; this.call = 0; }
    else { this.pull = 0.16; this.swing.v += 34; }
  }

  /** Onto the bound screen, after post-processing. */
  draw(f: Frame): void {
    const { gl, pencilArt, ribbonArt } = this;
    if (!pencilArt || !ribbonArt || (this.shown < 0.5 && this.inP.x < 0.004 && this.inR.x < 0.004)) return;
    const { k, at, box, tint } = this, w = f.resX / f.dpr, h = f.resY / f.dpr;
    blendPremultiplied(gl);
    gl.bindVertexArray(this.vao);
    for (let i = 0; i < 3; i++) tint[i] = 1 + (Math.min(1, f.lightColor[i]!) - 1) * 0.25;
    at[2] = k / w; at[3] = k / h;

    if (this.inP.x > 0.002) {
      const roll = clamp(this.roll.x, -ROLL, ROLL), lift = Math.max(0, this.lift.x), out = 1 - this.inP.x;
      const angle = REST - 0.16 * lift + 0.05 * roll, away = out * (PENCIL_L + 60), side = PENCIL_R * roll;
      const cs = Math.cos(REST), sn = Math.sin(REST);
      at[0] = this.pencilX() / k - away * cs + side * sn + lift * 3; at[1] = this.pencilY(h) / k - away * sn - side * cs - lift * 13;
      box[0] = -96; box[1] = -70; box[2] = 112; box[3] = 92;
      this.pose[0] = Math.cos(angle); this.pose[1] = Math.sin(angle); this.pose[2] = roll / ROLL * 0.5 + 0.5; this.pose[3] = lift;
      const t = this.call / CALL;
      this.shine[0] = -PENCIL_L * 0.7 + PENCIL_L * 1.25 * smooth(0.12, 0.72, t);
      this.shine[1] = f.reducedMotion ? 0 : smooth(0, 0.2, t) * (1 - smooth(0.7, 0.85, t));
      this.shine[2] = smooth(0.5, 0.7, t) * (1 - smooth(0.72, 1, t));
      this.pencil.use().set('uT', pencilArt.tex).set('uAt', at).set('uBox', box).set('uPose', this.pose).set('uShine', this.shine).set('uTint', tint).set('uMute', this.mute);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    if (this.inR.x > 0.002) {
      const len = Math.max(1, (this.ribbonLen() / k + 24 * this.tug.x) - (1 - this.inR.x) * (this.ribbonLen() / k + 26));
      at[0] = this.ribbonX(w) / k; at[1] = 0;
      box[0] = -34; box[1] = 0; box[2] = 44; box[3] = len + 34;
      this.wave[0] = this.phase; this.wave[1] = (0.55 + 0.45 * this.calm) * (1 - 0.75 * clamp(this.tug.x, 0, 1)) + 0.05 * Math.min(8, Math.abs(this.swing.x)); this.wave[2] = this.swing.x;
      this.ribbon.use().set('uT', ribbonArt.tex).set('uAt', at).set('uBox', box).set('uWave', this.wave).set('uLen', len);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    gl.bindVertexArray(null);
  }

  dispose(): void {
    const { gl } = this;
    this.pencilArt?.dispose(); this.ribbonArt?.dispose();
    this.pencilArt = this.ribbonArt = null; this.key = '';
    for (const p of [this.pencil, this.ribbon, ...this.bakers]) gl.deleteProgram(p.prog); gl.deleteVertexArray(this.vao);
  }

  private pencilX() { return this.safe.left + (18 + PENCIL_L * 0.5 * Math.cos(REST)) * this.k; }
  private pencilY(h: number) { return h - Math.max(EDGE, this.safe.bottom) - (15 - PENCIL_L * 0.5 * Math.sin(REST)) * this.k; }
  private ribbonX(w: number) { return w - this.safe.right - 62 * this.k; }
  /** Longer where the system keeps a strip of the top edge for itself. */
  private ribbonLen() { return RIBBON_L * this.k + this.safe.top * 0.6; }

  private lastW = 0; private lastH = 0; private lastDpr = 0;
  private fit(f: Frame) {
    if (f.resX === this.lastW && f.resY === this.lastH && f.dpr === this.lastDpr) return;
    this.lastW = f.resX; this.lastH = f.resY; this.lastDpr = f.dpr;
    this.safe = safeArea();
    const side = Math.min(f.resX, f.resY) / f.dpr;
    this.k = side < 600 ? 0.86 : side < 960 ? 1 : 1.08;
    const key = `${f.dpr}/${this.k}`;
    if (key === this.key) return;
    this.key = key;
    this.pencilArt?.dispose(); this.ribbonArt?.dispose();
    const px = f.dpr * this.k * FINE;
    this.pencilArt = this.bake(this.bakers[0], PENCIL_BOX[0] * px, PENCIL_BOX[1] * ROLLS * px);
    this.ribbonArt = this.bake(this.bakers[1], RIBBON_BOX[0] * px, RIBBON_BOX[1] * px);
  }

  private bake(p: Program, w: number, h: number): Target {
    const { gl } = this, t = new Target(gl, Math.round(w), Math.round(h), { mips: true });
    t.bind([0, 0, 0, 0]);
    gl.disable(gl.BLEND);
    p.use(); drawFull(gl);
    gl.enable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    t.tex.genMips();
    return t;
  }
}

const nudged = (a: number, b: number, at: number) => a < at && b >= at;

function safeArea() {
  const e = document.createElement('div');
  e.style.cssText = 'position:fixed;visibility:hidden;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
  document.body.append(e);
  const s = getComputedStyle(e), r = { top: parseFloat(s.paddingTop) || 0, right: parseFloat(s.paddingRight) || 0, bottom: parseFloat(s.paddingBottom) || 0, left: parseFloat(s.paddingLeft) || 0 };
  e.remove();
  return r;
}
