// GLSL for the ink: the stroke field, and one surface per material that turns the field into pigment on paper.
import { PAPER, type RGB } from '../core/palette';
import { GRAIN_TILE } from './grain';

/** Tern beyond the edge that the field still knows about; halos and spurs live there. */
export const PAD = 0.3;

const VIEW = `uniform vec3 uView; uniform vec2 uSize; uniform vec2 uOff;`; // ox, oy, ppt | target px | field origin px (y up)

/** Field texel: signed distance to the edge (tern, + inside), flow, pool, wetness. Blended with MAX: the union of the whole stroke. */
export const FIELD_VS = `${VIEW}
in vec4 aA; in vec3 aB; in vec4 bA; in vec3 bB; uniform vec2 uField; uniform float uPad; uniform float uSwell;
out vec2 vP; flat out vec4 vA; flat out vec4 vB; flat out vec3 vA2; flat out vec3 vB2;
void main(){ vec2 d=bA.xy-aA.xy; float l=length(d); d=l>1e-5?d/l:vec2(1,0); vec2 n=vec2(-d.y,d.x);
  float r=max(aA.z,bA.z)*uSwell+uPad; vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1);
  vP=aA.xy+d*mix(-r,l+r,c.x)+n*mix(-r,r,c.y); vA=aA; vB=bA; vA.z*=uSwell; vB.z*=uSwell; vA2=aB; vB2=bB;
  vec2 px=(vP-uView.xy)*uView.z; px.y=uSize.y-px.y; gl_Position=vec4((px-uOff)/uField*2.0-1.0,0.0,1.0); }`;

export const FIELD_FS = `in vec2 vP; flat in vec4 vA; flat in vec4 vB; flat in vec3 vA2; flat in vec3 vB2; out vec4 o;
uniform float uCut; uniform float uNow; uniform float uDry; uniform float uBristle; uniform sampler2D uGrain;
void main(){ if(vA.w>uCut) discard;
  vec2 ab=vB.xy-vA.xy, q=vP-vA.xy; float l2=dot(ab,ab), h=l2>1e-9?clamp(dot(q,ab)/l2,0.0,1.0):0.0;
  h=min(h,(uCut-vA.w)/max(vB.w-vA.w,1e-6));
  vec2 e=q-ab*h; float r=mix(vA.z,vB.z,h), sd=r-length(e); if(sd<-0.3) discard;
  vec3 k=mix(vA2,vB2,h); float side=(ab.x*q.y-ab.y*q.x)/(sqrt(l2)+1e-5)/max(r,0.02);
  // Everything irregular hangs on the place on the paper, so cutting a stroke in two never changes what is left.
  vec2 at=vA.xy+ab*h; float hair=texture(uGrain,vec2(side*uBristle+0.3,(at.x+at.y*0.7)*0.035)).a;
  float dry=1.0-k.x, inside=smoothstep(-0.05,0.0,sd);
  float flow=clamp(1.0-dry*(0.55+1.5*(hair-0.45)),0.0,1.0);
  o=vec4(sd,flow*inside,k.y*smoothstep(-0.04,0.05,sd),clamp(1.0-(uNow-k.z)/uDry,0.0,1.0)*inside); }`;

export const LOOK_VS = `${VIEW} uniform vec4 uBox; void main(){ vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1);
  gl_Position=vec4(mix(uBox.xy,uBox.zw,c)/uSize*2.0-1.0,0.0,1.0); }`;

const v3 = (c: RGB) => `vec3(${c.map((x) => x.toFixed(4)).join(',')})`;

const LOOK_HEAD = `${VIEW} uniform sampler2D uF; uniform sampler2D uGrain; uniform vec2 uLight; uniform vec3 uPig; uniform float uTime; uniform int uData; out vec4 o;
const vec3 PAPER=${v3(PAPER)};
#define AT(d) texelFetch(uF,ivec2(gl_FragCoord.xy-uOff+(d)),0)
vec2 pos(){ return uView.xy+vec2(gl_FragCoord.x,uSize.y-gl_FragCoord.y)/uView.z; }
vec4 grain(vec2 p){ return texture(uGrain,p/${GRAIN_TILE.toFixed(1)}); }
// Slope of the field in sheet axes (y down), points inwards.
vec2 slope(float px){ return vec2(AT(vec2(px,0)).r-AT(vec2(-px,0)).r, AT(vec2(0,-px)).r-AT(vec2(0,px)).r)*uView.z/(2.0*px); }
void main(){ vec4 f=AT(vec2(0)); if(f.r<=-0.29){ o=vec4(0); return; } vec2 p=pos(); vec4 g=grain(p), g2=grain(p*2.3+1.7); float aa=0.65/uView.z;
  vec3 c=vec3(0); float a=0.0;
`;
const LOOK_TAIL = `
  if(uData==1){ o=vec4(a); return; } if(uData==2){ o=WEIGHT*a; return; }
  o=vec4(c*a,a); }`;

/** Each body sets c (straight colour) and a (coverage). */
const PEN = {
  ink: `
  float rough=smoothstep(0.38,0.72,grain(p*0.9+2.0).b)+0.6*(1.0-f.g);
  float rag=((g2.a-0.5)*0.016+(g.a-0.5)*0.012)*(0.5+rough)+(g.r-0.5)*0.008;
  float spur=smoothstep(0.5,0.9,g.g)*0.028*(0.25+rough)*smoothstep(-0.045,-0.004,f.r);
  float sd=f.r+rag+spur-0.004, cover=smoothstep(-aa,aa,sd);
  float dry=1.0-f.g, tooth=0.6*g.r+0.4*g2.r;
  float hold=smoothstep(dry*0.95-0.16,dry*0.95+0.06,1.0-tooth+0.25*(1.0-dry));
  // Pigment settles where the line dried last: a thin rim, drifting to one side, and in slow blotches along the way.
  float drift=grain(p*1.7+5.0).b, rim=exp(-pow(max(sd,0.0)*32.0,1.5))*smoothstep(0.30,0.62,drift+0.10), deep=smoothstep(0.02,0.16,sd);
  float pig=0.66+0.72*(drift-0.5)+0.30*rim-0.12*deep+0.55*f.b+0.45*(0.5-g.r)+0.20*(0.5-g2.a)-0.30*dry;
  pig=clamp(mix(pig,1.0,0.5*f.a),0.0,1.0);
  c=mix(vec3(0.230,0.300,0.425),vec3(0.055,0.070,0.112),pig);
  a=cover*mix(hold,1.0,0.35*f.a)*mix(0.80,0.985,pig); a=max(a,0.16*smoothstep(-0.028,0.0,sd)*rough);
  if(f.a>0.01){ vec2 n=slope(1.5); float up=dot(n,uLight*-1.0), band=smoothstep(0.0,0.035,sd)*smoothstep(0.13,0.045,sd);
    c*=1.0-0.35*f.a; c+=vec3(0.86,0.92,1.0)*pow(max(up,0.0),3.0)*band*f.a*(0.75+0.9*g.b); c+=vec3(0.13,0.18,0.28)*deep*f.a*smoothstep(0.3,0.75,g2.b); }`,
  feather: `
  float tooth=0.62*g.r+0.38*g2.r, body=smoothstep(-0.055,0.075,f.r+(g.a-0.5)*0.06);
  float press=mix(0.42,0.80,body)*mix(0.7,1.0,f.g)+0.16*f.b;
  a=smoothstep(-0.10,0.10,press*1.08-tooth-0.02)*smoothstep(0.0,0.55,body);
  float dust=smoothstep(-0.20,0.05,f.r)*0.10*smoothstep(0.35,0.7,g2.a);
  vec2 n=slope(2.0); float lee=clamp(dot(n,uLight),-1.0,1.0)*smoothstep(0.13,0.0,f.r);
  float relief=clamp((grain(p-uLight*-0.022).r-g.r)*3.2,-1.0,1.0);
  c=mix(vec3(0.985,0.970,0.935),vec3(0.44,0.53,0.66),clamp(0.72*max(lee,0.0)+0.42*max(relief,0.0)+0.34*(1.0-body)+0.10*(g.b-0.4),0.0,0.85));
  c+=0.03*max(-relief,0.0); a=max(a,dust);`,
  // Worn into the tooth like chalk, but it lies in scales that shine as the light catches them: lighter than ink, and never flat.
  graphite: `
  float tooth=0.65*g.r+0.35*g2.r, body=smoothstep(-0.035,0.05,f.r+(g.a-0.5)*0.045);
  float press=mix(0.40,0.86,body)*mix(0.75,1.0,f.g)+0.15*f.b;
  a=smoothstep(-0.14,0.13,press-tooth)*smoothstep(0.0,0.4,body)*0.96;
  vec4 g3=grain(p*3.7+4.1); float across=0.5+0.5*sin(p.x*2.1+p.y*3.3+g.b*5.0), sheen=across*across*across*smoothstep(-0.01,0.10,f.r);
  c=mix(vec3(0.43,0.45,0.50),vec3(0.215,0.230,0.275),clamp(body*0.62+f.b*0.5+0.5*(0.5-g.r),0.0,1.0));
  c+=vec3(0.24,0.26,0.30)*sheen*(0.55+0.9*(g.r-0.3));
  float scale=smoothstep(0.60,0.74,g3.r)*smoothstep(0.35,0.6,g2.b); c+=vec3(0.42,0.45,0.50)*scale*(0.25+0.75*across)*body; c-=0.09*smoothstep(0.52,0.34,g3.r)*body;`,
  // A thick bead of clear resin: the paper shows through it, and the light that enters above gathers on the far side.
  amber: `
  float sd=f.r+(g.a-0.5)*0.016, cover=smoothstep(-aa,aa,sd); vec2 n=0.5*(slope(1.5)+slope(4.0));
  float rim=exp(-max(sd,0.0)*24.0), up=dot(n,-uLight), core=smoothstep(0.0,0.16,sd), pour=grain(p*0.8+3.0).b;
  c=mix(vec3(0.46,0.19,0.03),vec3(0.80,0.43,0.08),core*0.8+0.3*(pour-0.4)); a=cover*(0.93-0.24*core+0.05*pour);
  float lee=smoothstep(0.05,0.85,-up)*smoothstep(0.0,0.035,sd)*smoothstep(0.17,0.05,sd); c=mix(c,vec3(1.0,0.72,0.24),0.85*lee); a=max(a,cover*0.92*lee);
  float gl=smoothstep(0.55,0.95,up)*smoothstep(0.012,0.032,sd)*smoothstep(0.085,0.045,sd)*smoothstep(0.30,0.55,grain(p*0.9+1.0).b); c=mix(c,vec3(1.0,0.965,0.86),0.9*gl); a=max(a,cover*gl);
  float bubble=smoothstep(0.74,0.80,g2.b)*core; c=mix(c,vec3(1.0,0.80,0.42),0.45*bubble);`,
  glow: `
  // On paper nothing can be lighter than the paper: a white heart, colour only where it ends, and a wide fall-off that the eye takes for light.
  float sd=f.r+(g.a-0.5)*0.03, cover=smoothstep(-aa,aa,sd), core=smoothstep(0.0,0.065,sd);
  float halo=(0.62*exp(-max(-f.r,0.0)*17.0)+0.34*exp(-max(-f.r,0.0)*6.5))*smoothstep(-0.29,-0.10,f.r);
  c=mix(vec3(0.10,0.66,0.57),vec3(0.90,1.0,0.97),core*(0.85+0.15*g.b)+0.15*f.b);
  c=mix(vec3(0.27,0.87,0.73),c,cover); a=max(cover*0.97,halo*(0.82+0.3*g.r));`,
};
const WEIGHT = { ink: 'vec4(0)', feather: 'vec4(1,0,0,0)', graphite: 'vec4(0,1,0,0)', amber: 'vec4(0,0,1,0)', glow: 'vec4(0,0,0,1)' };

// Watercolour is a filter over paper, not a layer of paint: T is what the light keeps after passing twice through it.
// Written as premultiplied colour so that over PAPER it equals paper*T, and over a dark world it is still a glaze.
const WASH = `
  float slow=(g.b-0.5), sd=f.r+slow*0.30+(grain(p*0.55+3.1).a-0.5)*0.05+(g.a-0.5)*0.030;
  float cover=smoothstep(-aa*1.6,aa*1.6,sd), dried=1.0-f.a;
  float rim=exp(-pow(max(sd-0.018,0.0)/0.040,1.3))*(0.45+0.9*g2.b), seep=exp(-max(sd,0.0)*5.0);
  float b=grain(p*1.35+vec2(5.3,2.1)).b*0.75+0.25*grain(p*2.9).b, ring=smoothstep(0.50,0.555,b)*smoothstep(0.66,0.555,b);
  float pool=grain(p*0.6+7.0).b;
  float d=0.42+0.55*(pool-0.42)+0.13*seep+0.16*f.b;
  d+=dried*(0.62*rim+0.22*ring-0.14*smoothstep(0.555,0.60,b)); d*=1.0+dried*0.75*(0.5-g.r)+dried*0.3*(0.5-g2.r);
  d*=mix(0.55,1.0,f.g)*mix(1.0,smoothstep(0.15,0.5,1.15-g.r-(1.0-f.g)*0.6),1.0-f.g);
  d=max(d,0.05); vec3 T=exp(log(max(uPig,vec3(0.03)))*d); float m=min(T.r,min(T.g,T.b)); a=(1.0-m)*cover;
  if(uData==1){ o=vec4(0); return; } if(uData==2){ o=vec4(0); return; }
  vec3 prem=PAPER*(T-m)*cover; float gl=f.a*cover*(0.05+0.16*smoothstep(0.55,0.8,g.b)); 
  o=vec4(prem*(1.0-gl)+vec3(0.95,0.98,1.0)*gl, a*(1.0-gl)+gl); }`;

export type LookId = keyof typeof PEN | 'wash';
export const LOOKS: LookId[] = ['ink', 'feather', 'graphite', 'amber', 'glow', 'wash'];
export const lookFs = (id: LookId) => LOOK_HEAD + (id === 'wash' ? WASH : PEN[id] + LOOK_TAIL.replace('WEIGHT', WEIGHT[id]));
