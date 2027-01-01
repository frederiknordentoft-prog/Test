// One book as a solid thing: two boards, a leather spine, a block of paper, and leaves that turn.
// Drawn back to front without a depth buffer; the order in which its parts lie on each other is known.
import { Program, type GL, type Mesh, type Tex } from '../core/gl';
import { FOREST, NIGHT, SHORE, type RGB } from '../core/palette';
import { PAPER_GLSL } from '../ink/paper';
import { SHEET } from './group';
import { CAST, LAMP_GLSL, ROOM_GLSL, SHADE_FS, SOLID_VS } from './glsl';
import { sheetGrid, slab } from './solids';
import { hingeMatrix, LEAF_H, LEAF_W, mat4, mul, PAGE_H, PAGE_W, poseMatrix, type Lens, type Pose } from './space';
import { bakeCloth } from './surfaces';

/** Thickness of a board and of the paper in a closed book. */
export const BOARD = 0.42, BLOCK = 2.5;
export const THICK = 2 * BOARD + BLOCK;

export type BookLook = {
  cloth: RGB;
  /** Coverage of the title in alpha. The cover: PAGE_W x PAGE_H tern. The spine: read along it. */
  title: Tex | null; spine: Tex | null;
  /** 1: the name was written just now and glistens. 0: it has sunk into the cloth. */
  wet: number;
  /** What is drawn on the sheet on its back, while anybody can see it. */
  back?: Tex | null;
  /** It has been read to the end: the pages are painted, and that shows along their edges. */
  whole?: boolean;
};
/** Angles run from 0 (closed, lying to the right) to PI (lying to the left). */
export type Opening = {
  cover: number; leaves: readonly number[];
  /** Shown across both pages, exactly `view` tern large around the gutter. flat 1: nothing but the picture is left. */
  image: Tex | null; viewW: number; viewH: number; flat: number;
};
export const CLOSED: Opening = { cover: 0, leaves: [], image: null, viewW: 2 * PAGE_W, viewH: PAGE_H, flat: 0 };

/** The sheet on the back, seen from behind: its corner and its size. Clear of the leather. */
export const PASTED = { x: 1.15, y: 2.7, w: SHEET.w, h: SHEET.h } as const;

const DIM = `const vec2 SIZE=vec2(${PAGE_W}.0,${PAGE_H.toFixed(3)}); const float BOARD=${BOARD};`;

const BOARD_FS = `in vec3 vL; in vec3 vLN; in vec3 vP; in vec3 vN; in vec2 vM; out vec4 o; ${ROOM_GLSL} ${PAPER_GLSL} ${DIM} const vec4 PASTED=vec4(${[PASTED.x, PASTED.y, PASTED.w, PASTED.h].map((v) => v.toFixed(3)).join(',')});
uniform sampler2D uBack; uniform float uBehind;
uniform sampler2D uCloth; uniform sampler2D uTitle; uniform vec3 uDye; uniform float uWet; uniform float uHasTitle; uniform mat4 uModel; uniform float uOver; uniform vec4 uLid;
vec4 cl(vec2 p,float b){ return texture(uCloth,vec2(p.x,SIZE.y-p.y)/SIZE,b); }
float ink(vec2 p,float b){ return texture(uTitle,vec2(p.x,SIZE.y-p.y)/SIZE,b).a; }
// Leather on the spine side and on the two corners that get knocked about. > 0 inside.
float hide(vec2 p,float w){ float far=min(p.y,SIZE.y-p.y); return max(2.55-p.x,(3.9-(SIZE.x-p.x)-far)*0.7071)+w; }
float bump(vec2 p){ vec4 c=cl(p,0.0); float h=hide(p,(c.b-0.5)*0.05), l=smoothstep(-0.03,0.05,h); vec4 g=gr(p*2.1);
  float ground=mix(c.r*0.032+c.a*0.10,0.055+c.a*0.12+0.010*g.b+0.007*g.a+0.012*smoothstep(0.55,0.8,gr(p*0.9).b),l);
  ground-=0.18*exp(-pow((p.x-0.62)*3.6,2.0)); vec2 d=min(p,SIZE-p); d.x=SIZE.x-p.x; float rule=min(min(d.x,d.y)-0.85,99.0); ground-=0.022*exp(-rule*rule*900.0)*(1.0-l)*step(2.6,p.x); return ground; }
void main(){ vec2 p=vec2(vL.x,vL.y+SIZE.y*0.5); vec3 N=normalize(vN); float up=uBehind>0.5?-vLN.z:vLN.z, top=smoothstep(0.05,0.95,up); vec4 c=cl(p,0.0); float ao=1.0, sh=1.0, sheet=0.0;
  if(up<-0.3){ vec3 e=vec3(0.80,0.75,0.64)*(0.94+0.1*gr(p).b); o=vec4(tone(lit(lin(e),N,vP,0.1,0.02,0.5,0.7)),1); return; }
  float l=smoothstep(-0.03,0.03,hide(p,(c.b-0.5)*0.05)); vec4 g=gr(p*1.7);
  vec3 dye=lin(uDye); float rub=c.g; dye*=0.62+0.72*c.b; dye*=mix(0.80,1.18,c.r); vec3 bare=lin(vec3(0.735,0.690,0.590)); vec3 col=mix(dye,bare,smoothstep(0.05,1.10,rub)*0.62);
  float worn=smoothstep(0.35,1.0,rub+0.25*(g.b-0.5)); vec3 skin=mix(lin(vec3(0.240,0.140,0.095)),lin(vec3(0.430,0.285,0.190)),clamp(worn*0.85+0.22*(g.b-0.5)+0.10*(c.b-0.5),0.0,1.0)); skin*=0.86+0.25*g.a;
  col=mix(col,skin,l); float gloss=mix(0.10,0.36-0.20*worn,l), spec=mix(0.045,0.075,l);
  // The turned-in edge of the leather lies on the cloth.
  col*=1.0-0.42*smoothstep(-0.16,-0.01,hide(p,(c.b-0.5)*0.05))*(1.0-l);
  if(uBehind>0.5){ // An old sheet, pasted on: its edges are worn, the corners have come loose and been rubbed flat again.
    vec2 q=vec2(SIZE.x-p.x,p.y)-PASTED.xy, d=min(q,PASTED.zw-q); vec4 h=gr(q*0.45+3.0); float cut=0.06+0.05*(gr(q*0.24+5.0).a-0.3)+0.16*smoothstep(0.55,0.85,gr(q*0.19+1.0).b), e=min(d.x,d.y)-cut; e=min(e,(d.x+d.y)*0.7071-0.35-0.5*h.b);
    sheet=smoothstep(0.0,0.035,e)*top; col*=1.0-0.55*smoothstep(-0.22,0.0,e)*(1.0-sheet);
    if(sheet>0.0){ vec3 s=paperSheet(q*1.4,vec2(0.45,-0.89),0.0,7.0); float old=smoothstep(1.5,0.0,e+1.1*(gr(q*0.22).b-0.45)); s*=mix(vec3(1.0),vec3(0.90,0.83,0.71),0.35+0.55*old); s=mix(s,s*vec3(0.94,0.89,0.79),smoothstep(0.62,0.90,gr(q*0.16+2.0).b)*0.5);
      // Where the board beneath it was bent the paper has worn white.
      s=mix(s,vec3(0.97,0.95,0.90),smoothstep(0.90,1.5,rub+0.3*g.b)*0.45); vec4 t=texture(uBack,vec2(q.x,PASTED.w-q.y)/PASTED.zw); s=(s*(1.0-t.a)+t.rgb)*vec3(0.89,0.90,0.94); col=mix(col,lin(s),sheet); gloss=mix(gloss,0.12,sheet); spec=mix(spec,0.02,sheet); } }
  if(top>0.0){ float e=0.022; float b0=bump(p); vec2 s=vec2(bump(p+vec2(e,0))-b0,bump(p+vec2(0,e))-b0)/e; float t=0.0;
    if(uHasTitle>0.5){ t=ink(p,0.0); s*=1.0-0.86*uWet*t; float d0=ink(p,2.2), dx=ink(p+vec2(0.07,0),2.2)-d0, dy=ink(p+vec2(0,0.07),2.2)-d0; s+=vec2(dx,dy)*mix(-2.6,3.4,uWet); }
    vec3 nl=normalize(vec3(-s*0.85*(1.0-0.92*sheet),uBehind>0.5?-1.0:1.0)); N=normalize(mix(N,mat3(uModel)*nl,top));
    if(t>0.002){ // Leaf metal: no colour of its own, only the lamp and the dark room, broken where the cloth is rubbed.
      vec3 V=normalize(uEye-vP), R=reflect(-V,N), L=normalize(LAMP-vP); float up=clamp(R.z,0.0,1.0), hot=pow(max(dot(R,L),0.0),14.0), glow=pow(max(dot(R,L),0.0),2.5);
      vec3 F=lin(vec3(0.955,0.755,0.400)); vec3 E=WARM*cone(vP)*uLamp; vec3 metal=F*(E*(0.26+1.35*glow+5.5*hot)+NIGHT*0.25*up*uLamp); vec3 fluid=F*vec3(0.95,0.80,0.62)*0.30*E+F*E*(pow(max(dot(R,L),0.0),46.0)*7.0+1.15*glow*glow);
      float bite=mix(smoothstep(0.98,0.30,rub*0.9+0.55*(1.0-c.r)*0.6+0.35*(g.a-0.5)),1.0,uWet); vec3 under=lit(col*0.7,N,vP,gloss,spec,1.0,1.0);
      vec3 base=lit(col,N,vP,gloss,spec,1.0,1.0); o=vec4(tone(mix(base,mix(under,mix(metal,fluid,uWet),bite),smoothstep(0.05,0.85,t))),1); return; } }
  o=vec4(tone(lit(col,N,vP,gloss,spec,sh,ao)),1); }`;

const BLOCK_FS = `in vec3 vL; in vec3 vLN; in vec3 vP; in vec3 vN; in vec2 vM; out vec4 o; ${ROOM_GLSL} uniform float uTop; uniform float uShut; uniform float uWhole; const vec3 DYE[3]=vec3[3](${[SHORE.mid, FOREST.mid, NIGHT.mid].map((c) => `vec3(${c.map((v) => v.toFixed(3)).join(',')})`).join(',')});
// Sheets lie dead straight; only their edges are a little uneven. Seen from too far off, the lines melt into one tone.
float sheets(float y,float n,out float shade){ float k=y*n, f=abs(fract(k)-0.5)*2.0, id=floor(k); shade=gr(vec2(id*0.73,vM.x*0.02+n)).b-0.5; float see=smoothstep(0.55,0.22,fwidth(k)); shade*=see; return mix(0.25,smoothstep(0.62,1.0,f),see); }
void main(){ vec3 N=normalize(vN); float y=vM.y*uTop+(gr(vec2(vM.x*0.035,0.4)).b-0.5)*0.05, t0, t1; y+=(gr(vec2(0.2,y*1.3)).b-0.5)*0.32; float a=sheets(y,4.6,t0)*(0.35+1.1*gr(vec2(vM.x*0.16,floor(y*4.6)*0.37)).b), b=sheets(y+0.013,17.0,t1);
  vec3 c=vec3(0.945,0.885,0.765)*(1.0-0.26*a-0.14*b+0.30*t0+0.14*t1+0.05*(gr(vM*vec2(1.6,0.0)+vec2(0.0,floor(y*17.0)*0.37)).a-0.5)); c*=mix(vec3(0.95,0.92,0.87),vec3(1),smoothstep(0.3,0.6,gr(vec2(vM.x*0.12,1.0)).b));
  // The pictures run to the edge of the leaf: the sea lies on top, the night below it.
  if(uWhole>0.5&&vLN.z<0.5){ float leaf=floor(y*4.6), few=smoothstep(0.22,0.50,gr(vec2(leaf*0.41,vM.x*0.045)).b), k=clamp((1.0-vM.y)*3.0,0.0,2.99); vec3 d=DYE[int(k)]; d=mix(d,DYE[min(int(k+0.35),2)],0.5); c=mix(c,c*mix(vec3(1.0),d*1.25,0.85),few*(0.55+0.45*gr(vec2(vM.x*0.3,leaf*0.7)).a)); }
  float ao=smoothstep(0.0,0.16,vM.y)*mix(1.0,smoothstep(1.0,0.80,vM.y),uShut); if(vLN.z<0.5) N=normalize(N+vec3(0,0,0.18*(t0+t1)));
  o=vec4(tone(lit(lin(c),N,vP,0.12,0.02,0.35+0.65*ao,0.50+0.50*ao)),1); }`;

const SPINE_VS = `in vec2 aP; uniform mat4 uVP; uniform mat4 uModel; uniform vec4 uCast; uniform vec4 uEnd; ${DIM}
out vec3 vP; out vec3 vN; out vec2 vU; ${LAMP_GLSL}
vec2 arc(float u){ vec2 a=vec2(0.02,0.0), b=uEnd.xy; vec2 d=b-a; vec2 n=vec2(-d.y,d.x); float l=length(d); return mix(a,b,u)+n/max(l,0.01)*uEnd.z*pow(max(sin(3.14159*u),0.0),0.62); }
float bands(float v){ float k=abs(v-0.5); return exp(-pow((k-0.30)*78.0,4.0))+exp(-pow((k-0.37)*78.0,4.0)); }
vec3 at(vec2 q){ vec2 a=arc(q.x); vec2 c=arc(0.5)*0.5+vec2(0.5,uEnd.y*0.25); vec2 o=normalize(a-c+1e-4); a+=o*bands(q.y)*0.17*smoothstep(0.02,0.16,q.x)*smoothstep(0.98,0.84,q.x)*uEnd.w; return vec3(a.x,(q.y-0.5)*SIZE.y,a.y); }
void main(){ vec3 p=at(aP); vec2 m=clamp(aP,vec2(0.02),vec2(0.98)); vec3 a=at(m+vec2(0.01,0))-at(m-vec2(0.01,0)), b=at(m+vec2(0,0.004))-at(m-vec2(0,0.004)); vN=mat3(uModel)*normalize(cross(a,b)); vU=aP; vP=(uModel*vec4(p,1)).xyz;
  if(uCast.z>0.0){ vec3 f=vP+(vP-LAMP)*(vP.z/(LAMP.z-vP.z)); vec2 q=(f.xy-uCast.xy)/uCast.zw; gl_Position=vec4(q.x,-q.y,0.0,1.0); } else gl_Position=uVP*vec4(vP,1.0); }`;
const SPINE_FS = `in vec3 vP; in vec3 vN; in vec2 vU; out vec4 o; ${ROOM_GLSL} ${DIM} uniform sampler2D uSpine; uniform float uHasTitle; uniform float uShut;
void main(){ if(dot(vN,uEye-vP)<0.0){ if(uShut>0.5) discard; // Looking in at the end of the spine: the rounded back of the paper and the band sewn over it.
    vec3 N=vec3(0,sign(vP.y)*0.6,0.8); float leaf=0.5+0.5*sin(vU.x*70.0+gr(vec2(vU.x*4.0,1.0)).b*9.0); vec3 c=vec3(0.80,0.71,0.57)*(0.55+0.3*leaf); o=vec4(tone(lit(lin(c),N,vP,0.1,0.0,0.15,0.5)),1); return; }
  vec2 p=vec2(vU.x*4.2,vU.y*SIZE.y); vec4 g=gr(p*1.7), b=gr(p*0.6+2.0); vec3 N=normalize(vN); float e=0.03; N=normalize(N+0.9*vec3(0,g.b-gr(p*1.7+vec2(0,e*2.0)).b,0)+0.35*vec3(0,0,g.a-0.5));
  float mid=abs(vU.y-0.5), band=exp(-pow((mid-0.30)*78.0,2.0))+exp(-pow((mid-0.37)*78.0,2.0)); float ends=smoothstep(0.045,0.0,min(vU.y,1.0-vU.y)+(b.b-0.5)*0.05);
  float worn=clamp(0.75*ends+0.35*band*smoothstep(0.3,0.7,b.b)+0.7*smoothstep(0.60,0.78,b.b),0.0,1.0); vec3 c=mix(lin(vec3(0.240,0.140,0.095)),lin(vec3(0.430,0.285,0.190)),worn*0.85+0.2*(g.b-0.5)); c*=0.86+0.25*g.a;
  float ao=smoothstep(0.0,0.22,vU.x)*0.8+0.2; vec3 r=lit(c,N,vP,0.36-0.2*worn,0.18,ao,ao);
  if(uHasTitle>0.5){ float t=texture(uSpine,vec2(vU.y,1.0-(1.0-vU.x))).a*smoothstep(1.15,0.55,worn*0.7+g.a*0.3); vec3 V=normalize(uEye-vP), L=normalize(LAMP-vP), H=normalize(V+L); vec3 F=lin(vec3(0.955,0.755,0.400));
    r=mix(r,F*(WARM*cone(vP)*uLamp*(0.30+3.0*pow(max(dot(N,H),0.0),18.0))+NIGHT*0.12*uLamp),t); }
  o=vec4(tone(r),1); }`;

/** A leaf hangs in the gutter at angle uTurn.x and bends by uTurn.y towards its free edge. */
const LEAF_VS = `in vec2 aP; uniform mat4 uVP; uniform mat4 uModel; uniform vec4 uCast; uniform vec4 uTurn; uniform float uDip; out vec3 vP; out vec3 vN; out vec2 vS; ${LAMP_GLSL}
const vec2 LEAF=vec2(${LEAF_W.toFixed(3)},${LEAF_H.toFixed(3)});
void main(){ float s=aP.x*LEAF.x, y=(aP.y-0.5)*LEAF.y; float air=sin(clamp(uTurn.x,0.0,3.14159)); float a=uTurn.x+uTurn.w*air*(0.5-aP.y), k=uTurn.y*(1.0+0.25*(aP.y-0.5))/LEAF.x;
  float th=a+k*s; vec2 q=abs(k)>1e-4?vec2(sin(th)-sin(a),cos(a)-cos(th))/k:s*vec2(cos(a),sin(a));
  float rest=uDip*(1.0-smoothstep(0.0,0.35,air)), dip=-0.62*exp(-s*0.95); q.y+=dip*rest; float slope=0.589*exp(-s*0.95)*rest*sign(cos(a)); vec2 n=normalize(vec2(-sin(th),cos(th))-vec2(slope,0.0)*cos(th));
  vS=vec2(s,y); vP=(uModel*vec4(q.x,y,q.y+uTurn.z,1)).xyz; vN=mat3(uModel)*vec3(n.x,0.0,n.y);
  if(uCast.z>0.0){ vec3 f=vP+(vP-LAMP)*(vP.z/(LAMP.z-vP.z)); vec2 c=(f.xy-uCast.xy)/uCast.zw; gl_Position=vec4(c.x,-c.y,0.0,1.0); } else gl_Position=uVP*vec4(vP,1.0); }`;
const LEAF_FS = `in vec3 vP; in vec3 vN; in vec2 vS; out vec4 o; ${ROOM_GLSL} ${PAPER_GLSL}
uniform sampler2D uImage; uniform vec3 uView; uniform vec2 uShows; uniform vec3 uOver; const vec2 LEAF=vec2(${LEAF_W.toFixed(3)},${LEAF_H.toFixed(3)});
vec4 plate(vec2 q,float on){ if(on<0.5) return vec4(0); vec2 half_=uView.xy*0.5; vec2 u=q/uView.xy+0.5; float edge=min(half_.x-abs(q.x),half_.y-abs(q.y)); vec4 g=pg(q*0.55+3.0), h=pg(q*0.13);
  float in1=(1.0-uView.z)*(1.35+1.1*(h.b-0.5)); float d=edge-in1+(1.0-uView.z)*((g.b-0.5)*0.55+(g.a-0.5)*0.12); float a=mix(smoothstep(0.0,0.10,d),1.0,smoothstep(0.90,1.0,uView.z));
  vec3 c=texture(uImage,vec2(u.x,1.0-u.y)).rgb; c*=1.0-(1.0-uView.z)*0.16*exp(-max(d,0.0)*9.0); return vec4(c,a); }
void main(){ vec3 N=normalize(vN); bool front=dot(N,uEye-vP)>0.0; if(!front) N=-N; vec2 q=vec2(front?vS.x:-vS.x,vS.y); vec3 L=normalize(LAMP-vP);
  vec3 sheet=paperSheet(q+vec2(16,11),vec2(-0.45,-0.89),0.0,front?0.0:3.0); vec4 pic=plate(q,front?uShows.x:uShows.y); vec3 c=mix(sheet,pic.rgb*mix(1.0,0.93+0.10*pg(q).r,1.0-uView.z),pic.a);
  vec3 alb=lin(c); vec4 g=pg(q*1.3); float rim=min(LEAF.x-vS.x,LEAF.y*0.5-abs(vS.y)); alb*=mix(vec3(0.80,0.72,0.60),vec3(1),smoothstep(0.0,1.5,rim+1.2*g.b*step(0.0,rim)));
  // The leaf above shades what it still covers, from the lamp's side of the gutter.
  float sh=1.0; if(uOver.z>0.5){ float reach=LEAF.x*(cos(uOver.x)+uOver.y*sin(uOver.x)); sh=smoothstep(reach-0.5-6.0*sin(uOver.x),reach+0.7+2.5*sin(uOver.x),vS.x); sh=mix(sh,1.0,0.12+0.5*smoothstep(1.2,1.9,uOver.x)); }
  float gutter=smoothstep(0.0,2.6,vS.x); vec3 r=lit(alb,N,vP,0.12,0.02,sh*mix(0.45,1.0,gutter),mix(0.4,1.0,gutter)*mix(0.45,1.0,sh));
  // Held against the lamp, a leaf glows, and the fibres and what is drawn on the other side show through.
  float through=max(dot(-N,L),0.0); if(through>0.0){ vec4 back=plate(vec2(-q.x,q.y),front?uShows.y:uShows.x); vec3 T=lin(vec3(1.0,0.86,0.66))*mix(vec3(1),lin(back.rgb),back.a*0.75)*(0.78+0.5*g.b-0.30*g.g); vec3 l0; r+=T*lampAt(vP,l0)*through*0.34; }
  o=vec4(mix(tone(r),pic.rgb,smoothstep(0.55,1.0,uView.z)*step(0.5,front?uShows.x:uShows.y)),1); }`;

const OFF = [0, 0, 0, 0];

export class BookModel {
  private board: Mesh; private block: Mesh; private grid: Mesh;
  private cover: Program; private paper: Program; private spine: Program; private leaf: Program;
  private shade: { solid: Program; spine: Program; leaf: Program };
  readonly cloth: Tex;
  private base = mat4(); private part = mat4(); private hinge = mat4();
  private cast: readonly number[] = OFF; private lens!: Lens; private lamp = 1; private time = 0;

  constructor(private gl: GL, private grain: Tex) {
    const h = PAGE_H / 2;
    this.board = slab(gl, { x0: 0, y0: -h, x1: PAGE_W, y1: h }, BOARD, [0.15, 0.55], 0.13);
    this.block = slab(gl, { x0: 0, y0: -LEAF_H / 2, x1: LEAF_W, y1: LEAF_H / 2 }, 1, [0.04, 0.25], 0.03);
    this.grid = sheetGrid(gl, 40, 14);
    this.cover = new Program(gl, SOLID_VS, BOARD_FS, ['aP', 'aN', 'aM']);
    this.paper = new Program(gl, SOLID_VS, BLOCK_FS, ['aP', 'aN', 'aM']);
    this.spine = new Program(gl, SPINE_VS, SPINE_FS, ['aP']);
    this.leaf = new Program(gl, LEAF_VS, LEAF_FS, ['aP']);
    this.shade = { solid: new Program(gl, SOLID_VS, SHADE_FS, ['aP', 'aN', 'aM']), spine: new Program(gl, SPINE_VS, SHADE_FS, ['aP']), leaf: new Program(gl, LEAF_VS, SHADE_FS, ['aP']) };
    this.cloth = bakeCloth(gl, grain);
  }

  /** over: how far it is turned onto its face, 0..PI. shadow: flatten onto the table's shadow map instead of the screen. */
  draw(pose: Pose, look: BookLook, open: Opening, lens: Lens, lamp: number, time: number, shadow = false, over = 0) {
    this.lens = lens; this.lamp = lamp; this.time = time; this.cast = shadow ? CAST : OFF;
    poseMatrix(this.base, pose);
    if (over > 0) { this.turned(look, over); return; }
    const { gl } = this, th = open.cover, turned = open.leaves.length ? open.leaves.reduce((n, a) => n + a, 0) / open.leaves.length / Math.PI : th / Math.PI;
    const left = BLOCK / 2 * turned, right = BLOCK - left, ease = (1 - Math.cos(th)) / 2;
    const hinge = (BOARD + BLOCK) * (1 - ease) + BOARD * ease;
    gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.frontFace(gl.CCW);
    this.solid(this.cover, this.board, this.base, look, 1);
    if (th > Math.PI / 2) this.lid(look, th, hinge, left);
    this.slab(right, 0, look);
    gl.disable(gl.CULL_FACE);
    if (th > 0) { this.top(right + BOARD, 0, open); if (th > Math.PI / 2 && left > 0.02) this.top(left + BOARD, Math.PI, open); this.leaves(open, right, left); }
    if (th < Math.PI * 0.9) this.back(look, th, hinge);
    gl.enable(gl.CULL_FACE);
    if (th <= Math.PI / 2) this.lid(look, th, hinge, left);
    gl.disable(gl.CULL_FACE);
  }

  /** Up on its spine and over. What is nearest is told by which side of each board the eye is on. */
  private turned(look: BookLook, over: number) {
    const { gl, base, hinge } = this, c = Math.cos(over), s = Math.sin(over), eye = this.lens.eye;
    // It stands on the edge of the spine, first on the one corner of it, then on the other, and ends where it began.
    hingeMatrix(hinge, over, Math.max(0, -THICK * c) + 0.75 * s * s);
    hinge[12] = PAGE_W * (1 - c) / 2;
    mul(base, base, hinge);
    const x = eye[0] - base[12]!, y = eye[1] - base[13]!, z = eye[2] - base[14]!, across = x * base[0]! + y * base[1]! + z * base[2]!, high = x * base[8]! + y * base[9]! + z * base[10]!;
    gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.frontFace(gl.CCW);
    const spine = () => { gl.disable(gl.CULL_FACE); this.back(look, 0, BOARD + BLOCK, true); gl.enable(gl.CULL_FACE); };
    const lower = () => this.solid(this.cover, this.board, base, look, 1, true), upper = () => this.lid(look, 0, BOARD + BLOCK, 0), block = () => this.slab(BLOCK, 0, look);
    if (across > 0) spine();
    if (high > THICK / 2) { lower(); block(); upper(); } else { upper(); block(); lower(); }
    if (across <= 0) spine();
    gl.disable(gl.CULL_FACE);
  }

  private use(p: Program, model: Float32Array) {
    return p.use().set('uVP', this.lens.vp).set('uModel', model).set('uCast', this.cast).set('uEye', this.lens.eye).set('uLamp', this.lamp).set('uTime', this.time).set('uGrain', this.grain);
  }

  private solid(p: Program, m: Mesh, model: Float32Array, look: BookLook, stretch: number, behind = false) {
    const shadow = this.cast !== OFF;
    this.use(shadow ? this.shade.solid : p, model).set('uStretch', [1, 1, stretch]).set('uCloth', this.cloth).set('uDye', look.cloth).set('uWet', look.wet)
      .set('uHasTitle', look.title && !behind ? 1 : 0).set('uTitle', look.title ?? this.grain).set('uBehind', behind ? 1 : 0).set('uBack', look.back ?? this.grain);
    m.draw();
  }

  /** The front board with whatever paper has already gone over with it. */
  private lid(look: BookLook, angle: number, z: number, left: number) {
    mul(this.part, this.base, hingeMatrix(this.hinge, angle, z));
    this.solid(this.cover, this.board, this.part, look, 1);
    if (left > 0.02 && angle > Math.PI * 0.6) this.slab(left, Math.PI, look);
  }

  private slab(height: number, side: number, look: BookLook) {
    if (side) { const m = this.part; m.set(this.base); for (let i = 0; i < 3; i++) { m[i] = -m[i]!; m[4 + i] = -m[4 + i]!; } m[14]! += BOARD; }
    else { this.part.set(this.base); this.part[14]! += BOARD; }
    this.use(this.cast !== OFF ? this.shade.solid : this.paper, this.part).set('uStretch', [1, 1, height]).set('uTop', height).set('uShut', side ? 0 : 1).set('uWhole', look.whole ? 1 : 0);
    this.block.draw();
  }

  private back(look: BookLook, th: number, hinge: number, shut = false) {
    const x = -BOARD * Math.sin(th), z = hinge + BOARD * Math.cos(th);
    this.use(this.cast !== OFF ? this.shade.spine : this.spine, this.base).set('uEnd', [x, z, 0.95 * Math.cos(th / 2), Math.cos(th / 2)]).set('uShut', shut ? 1 : 0).set('uSpine', look.spine ?? this.grain).set('uHasTitle', look.spine ? 1 : 0);
    this.grid.draw();
  }

  private top(z: number, side: number, open: Opening) {
    const next = side ? Math.max(0, ...open.leaves.filter((a) => a < Math.PI - 0.01)) : Math.min(open.cover, ...open.leaves.filter((a) => a > 0.01), Math.PI);
    const landed = side ? open.leaves.every((a) => a > Math.PI - 0.02) : true;
    const above = side ? Math.PI - next : next;
    this.page(side, 0, z, open, [1, landed ? 1 : 0], [above, side ? -0.42 : 0.42, above < Math.PI - 0.02 && (!side || !landed) ? 1 : 0]);
  }

  private leaves(open: Opening, right: number, left: number) {
    const n = open.leaves.length, step = (i: number) => {
      const a = open.leaves[i]!;
      if (a <= 0.005 || a >= Math.PI - 0.005) return;
      const u = a / Math.PI, z = BOARD + right + (left - right) * u, bend = 1.5 * Math.sin(Math.PI * Math.min(1, u * 1.35)) * (1 - u) - 0.95 * Math.sin(Math.PI * u) * u;
      const before = i > 0 ? open.leaves[i - 1]! : open.cover, over = a < Math.PI / 2 ? before - a : a - (open.leaves[i + 1] ?? 0);
      this.page(a, bend, z, open, [0, i === n - 1 ? 1 : 0], [Math.min(over, Math.PI), 0.42, over < 1.6 ? 1 : 0]);
    };
    // Leaves on the left lie on those that landed before them; on the right the lowest angle is the lowest leaf.
    for (let i = 0; i < n; i++) if (open.leaves[i]! > Math.PI / 2) step(i);
    for (let i = n - 1; i >= 0; i--) if (open.leaves[i]! <= Math.PI / 2) step(i);
  }

  private page(angle: number, bend: number, z: number, open: Opening, shows: readonly [number, number], over: readonly [number, number, number]) {
    const has = open.image ? 1 : 0;
    this.use(this.cast !== OFF ? this.shade.leaf : this.leaf, this.base).set('uTurn', [angle, bend, z, 0.22]).set('uDip', 1 - open.flat).set('uImage', open.image ?? this.grain)
      .set('uView', [open.viewW, open.viewH, open.flat]).set('uShows', [shows[0] * has, shows[1] * has]).set('uOver', over);
    this.grid.draw();
  }
}
