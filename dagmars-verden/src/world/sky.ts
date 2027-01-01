// What the weather and the hour are made of on the last page: one sky for every hour, the sun and the moon cut from paper, clouds, rain, snow, seeds and glow-worms.
import { FRAME_GLSL, setFrame, type Frame } from '../core/frame';
import { drawFull, Mesh, Target, type GL } from '../core/gl';
import type { RGB } from '../core/palette';
import { rng } from '../core/rng';
import { LAYOUT, LayerBuilder } from './builder';
import { NIGHT_GLSL, type Night } from './dark';
import { cloud, type CLOUDS } from './heaven';
import { toward } from './light';
import type { Kit } from './resources';
import { FRONT_GLSL, RUN_GLSL } from './shader';
import type { Cloud, Heavens } from './weather';

/** What the brush did, once: where the wash lies, the streaks, and how wavy its edges are. The colours come later. */
export const HEAVEN_BAKE_FS = `in vec2 vUv; out vec4 o; uniform sampler2D uWash;
float n(vec2 p,float l){ return textureLod(uWash,p,l).g; }
void main(){ vec2 u=vUv, q=(u-.5)*vec2(1.25,1.);
  vec2 warp=vec2(textureLod(uWash,u*.30+.13,3.).r,textureLod(uWash,u*.33+.61,3.).r)-.5, p=vec2(q.x*.42,q.y)+warp*vec2(.22,.10)+vec2(.35,0.);
  float big=n(p*vec2(.42,1.05)+.2,3.)*.55+n(p*vec2(.9,2.3)+.57,2.)*.30+n(p*vec2(2.1,4.6)+.31,1.)*.15, streak=smoothstep(.54,.74,n(vec2(q.x*.35,q.y*3.4)+warp*.2+.8,2.));
  o=vec4(big,streak,warp+.5); }`;
export const HEAVEN_VS = FRAME_GLSL + `out vec2 vUv; out vec2 vP; uniform vec2 uHalf;
void main(){ vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; vec2 s=uRes*.5/uPpt*c; vP=uCam+s; vUv=s/uHalf*.5+.5; gl_Position=vec4(c.x,-c.y,.99999,1.); }`;
/** The same sky as on the other pages, but mixed anew for every picture: what the hour changes it may change without a seam. */
export const HEAVEN_FS = FRAME_GLSL + FRONT_GLSL + `
in vec2 vUv; in vec2 vP; out vec4 o; uniform sampler2D uSky,uPaper,uWash; uniform vec3 uTop,uMid,uLow,uBand,uBare,uHalo; uniform vec3 uSunAt,uMoonAt; uniform vec2 uHalf;
uniform vec4 uCloud; // height of the horizon, share of bare paper, how grey, how many stars
uniform vec2 uTurn;  // the stars go round once a day
${RUN_GLSL}${NIGHT_GLSL}
float halo(vec2 s,vec3 b,float far){ vec2 e=(s-b.xy)/far; return b.z*exp(-dot(e,e)); }
void main(){ vec4 s=texture(uSky,vec2(vUv.x,1.-vUv.y)); vec2 A=vUv*vec2(5.2,4.2), warp=s.zw-.5; vec4 g=texture(uPaper,A), w=texture(uWash,A*.36);
  vec3 plain=embossed(0.,g.r); if(uReveal.z<0.){ o=vec4(plain,1.); return; }
  vec2 at=vP-uCam; float k=uHalf.x/21., big=s.x, open=smoothstep(uCloud.y-.16,uCloud.y+.14,big), t=smoothstep(.16,1.,(vUv.y+warp.y*.30)/uCloud.x);
  vec3 blue=mix(uTop,uMid,smoothstep(0.,.62,t)), col;
  float dens=(1.-smoothstep(.30,.98,t))*mix(.18,1.15,open)+.32*exp(-pow((big-uCloud.y)*13.,2.))*(1.-t), rim=s.y*smoothstep(.40,.72,t)*(1.-smoothstep(.93,1.,t));
  // Wet on dry: where no wash was laid one sees the paper, in the light of the hour.
  col=mix(mix(uBare*pow(blue,vec3(dens)),blue,.30+.55*max(uNight.a*uHours.y,uCloud.z)),uLow,smoothstep(.40,.95,t+warp.x*.5));
  col*=mix(vec3(1.),mix(uBand/max(max(uBand.r,max(uBand.g,uBand.b)),.01),vec3(1.),.35),smoothstep(uCloud.y-.02,uCloud.y-.20,big)*.30*(1.-smoothstep(.45,1.,t))+rim*.45);
  float near=halo(at,uSunAt,6.5*k)*.38+halo(at,uSunAt,15.*k)*.27+halo(at,uMoonAt,4.5*k)*.30+halo(at,uMoonAt,11.*k)*.14;
  col=mix(col,uHalo,min(near,.9));
  if(uCloud.w>.01){ // a handful of snips from the same scissors, most of them faint
    vec2 p=(at/k-vec2(5.,-13.)); p=vec2(p.x*uTurn.x-p.y*uTurn.y,p.x*uTurn.y+p.y*uTurn.x)*.62; vec2 i=floor(p), h=vec2(hash21(i+71.3),hash21(i+13.7)); float pick=hash21(i+37.1), r=.018+.075*pow(h.x,7.);
    vec2 e=abs(fract(p)-.15-.7*h); float d=(r-e.x-e.y)*uPpt*k/.62; col+=vec3(.92,.95,1.)*clamp(d/1.4+.5,0.,1.)*step(.42,pick)*(.35+.65*h.y)*(.86+.14*sin(uTime*(.7+h.x)+pick*40.))*uCloud.w*(1.-smoothstep(.55,.85,t))*mix(.55,1.,open)*(1.-near); }
  col*=1.-(w.r-.5)*.10-(g.g-.5)*.05;
  float m=1.; vec3 c=col;
  if(runs()){ float f=(front(vP,0.,.5)+(g.g-.5)*.5)*.62; m=smoothstep(0.,.07,f); c=soak(plain,col,f,m,w,g); }
  o=vec4(c*(1.+(g.r-.5)*mix(.10,.17,m)),1.); }`;

/** The sun or the moon: a disc of thick paper, and its light in the air around it. uBody: middle and radius in tern from the middle of the picture, 1 for the moon. */
export const BODY_VS = FRAME_GLSL + `uniform vec4 uBody; uniform float uZ; out vec2 vQ; out vec2 vP;
void main(){ vQ=(vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.)*5.; vP=uCam+uBody.xy+vQ*uBody.z; gl_Position=project(vP,1.); gl_Position.z=uZ; }`;
export const BODY_FS = FRAME_GLSL + FRONT_GLSL + NIGHT_GLSL + `in vec2 vQ; in vec2 vP; out vec4 o; uniform sampler2D uPaper,uWash; uniform vec4 uBody; uniform vec3 uFace,uRim,uGlow; uniform float uShine;
void main(){ float m=colour(vP,0.), l=length(vQ), px=uPpt*uBody.z; if(m<=0.) discard;
  vec2 dir=vQ/max(l,.01); vec4 g=texture(uPaper,vQ*.21+uBody.w*.4), w=texture(uWash,vQ*.085+.31+uBody.w*.37), e=texture(uWash,dir*.07+.5+uBody.w*.2);
  float edge=1.+(e.r-.5)*.07, d=(edge-l)*px, a=clamp(d+.5,0.,1.);
  // A halo that the paper breaks up a little.
  float glow=(exp(-max(l-1.,0.)*1.5)*.55+exp(-l*l*.16)*.34)*(1.-smoothstep(3.6,5.,l))*(.86+.28*w.g)*uShine; vec3 c=uGlow*glow; float al=glow*.30;
  if(uBody.w<.5){ // the sun lies on a second, torn sheet that is only just there
    float r=1.34+(e.g-.5)*.30+.05*sin(atan(vQ.y,vQ.x)*9.+1.), b=clamp((r-l)*px*.25+.5,0.,1.)*.34*(.8+.4*g.g)*uShine; c=mix(c,mix(uGlow,uFace,.55),b); al=mix(al,1.,b); }
  float under=smoothstep(.18,-.10,length(vQ-vec2(.05,.09))-edge)*.16*(1.-a); c*=1.-under; al=mix(al,1.,under);
  vec3 face=mix(uFace,uRim,smoothstep(.1,1.9,length(vQ+vec2(.30,.42)))); face*=1.+(g.r-.5)*.20-(w.r-.5)*.10;
  if(uBody.w>.5){ // its seas: one thin wash over the other
    vec4 q=texture(uWash,vQ*.10+vec2(.12,.63)), q2=texture(uWash,vQ*.17+vec2(.71,.22)); float sea=smoothstep(.47,.56,q.r+.10*(.4-l)), sea2=smoothstep(.50,.57,q2.g+.10*(vQ.x<0.?.4:-.3));
    face*=mix(vec3(1.),vec3(.80,.83,.92),sea*.75)*mix(vec3(1.),vec3(.86,.88,.95),sea2*.6); }
  // Cut from thick paper: lit from above, in shade below.
  float lip=exp(-max(d,0.)/max(px*.05,1.)); face*=1.+lip*(.10*-dir.y+.02);
  o=vec4(mix(c,face,a),mix(al,1.,a))*m; }`;

/** Everything that falls or flies, one mesh for all of it. aSeed: place in the picture, how far off, and whose turn it is; aAt: corner. */
export const FALL_VS = FRAME_GLSL + FRONT_GLSL + `in vec2 aAt; in vec4 aSeed; uniform vec3 uFall_; uniform vec4 uKind; uniform vec3 uWorm[3]; out vec2 vQ; out vec2 vP; out vec2 vOf; flat out float vS;
// uFall_: how far everything has come, and how much it leans. uKind: 0 rain 1 snow 2 seeds 3 glow-worms, how much of it, which share of the mesh is near, strength
void main(){ vQ=aAt; vS=aSeed.w; float z=(2.+floor(aSeed.z*4.))*.2, k=uRes.x/uPpt/40., t=uTime; vec2 box=uRes/uPpt*1.16, p, r; int kind=int(uKind.x);
  float on=1.-smoothstep(uKind.y-.04,uKind.y+.001,fract(aSeed.w*7.31));
  if(kind==3){ vec3 W=uWorm[int(aSeed.z*2.999)]; float a=aSeed.x*6.283, b=aSeed.y*6.283; on=uKind.y*W.z*(.25+.75*smoothstep(-.2,.7,sin(t*(.5+aSeed.y)+a*3.)));
    p=W.xy+vec2(2.9*sin(t*(.13+.10*aSeed.y)+a)+.5*sin(t*.9+b),1.25*sin(t*(.19+.1*aSeed.x)+b)+.25*sin(t*1.3+a)-.3); r=vec2(.34)*max(k,1.); vP=p+aAt*r; }
  else { p=(fract(aSeed.xy+uFall_.xy*z)-.5)*box;
    if(kind==0){ vec2 d=normalize(vec2(uFall_.z,1.)); float l=(.55+.85*aSeed.w)*z*k; p+=d*aAt.y*l+vec2(d.y,-d.x)*aAt.x*max(.019*k,.9/uPpt); }
    else if(kind==1){ float a=t*(.5+aSeed.x*1.4)+aSeed.y*40.; p.x+=.35*k*sin(t*(.5+.4*aSeed.w)+aSeed.x*30.); r=vec2(.06+.13*aSeed.w*aSeed.w)*z*k*1.4; vec2 q=aAt*r*vec2(1.,.45+.55*abs(sin(a*.8))); p+=mat2(cos(a),sin(a),-sin(a),cos(a))*q; }
    else { float a=.35*sin(t*(1.1+aSeed.x)+aSeed.y*30.)+.25; p.y+=.9*k*sin(t*(.7+.5*aSeed.w)+aSeed.x*30.); r=vec2(.23)*z*k; p+=mat2(cos(a),sin(a),-sin(a),cos(a))*(aAt*r); }
    vP=uCam+p; }
  vOf=vec2(on*uKind.w*colour(vP,1.),z); gl_Position=on<=.003||(kind<3&&(aSeed.z<.5)==(uKind.z>.5))?vec4(2.,2.,0.,1.):project(vP,1.); }`;
export const FALL_FS = FRAME_GLSL + FRONT_GLSL + NIGHT_GLSL + `in vec2 vQ; in vec2 vP; in vec2 vOf; flat in float vS; uniform vec4 uKind; uniform sampler2D uPaper; out vec4 o;
void main(){ int kind=int(uKind.x); float a, l=length(vQ); vec3 c;
  if(kind==3){ float q=exp(-l*l*5.)*(1.-l), dot_=smoothstep(.20,.10,l); c=(vec3(.62,.92,.44)*q*.55+vec3(.96,1.,.78)*dot_)*vOf.x; o=vec4(c*step(l,1.),dot_*vOf.x); return; }
  if(kind==0){ float tooth=smoothstep(.25,.75,texture(uPaper,vec2(vQ.x*.01+vS*3.,vQ.y*.16+vS*7.)).g); a=(1.-vQ.x*vQ.x)*smoothstep(0.,.35,vQ.y)*(1.-smoothstep(.75,1.,vQ.y))*(.35+.65*tooth)*.62*vOf.x; c=mix(vec3(.24,.30,.40),vec3(.86,.92,1.),step(.60,fract(vS*3.7))*.9); }
  else if(kind==1){ float an=atan(vQ.y,vQ.x), R=.72+.13*sin(an*2.+vS*40.)+.11*sin(an*5.-vS*70.); a=smoothstep(R,R-.22,l)*vOf.x; c=vec3(.985,.99,1.)*(.90+.10*smoothstep(.3,-.3,vQ.y)); }
  else if(vS<.62){ // a seed under its parasol of hairs
    vec2 q=vQ-vec2(0.,.55); float an=atan(vQ.x,-(vQ.y-.45)), rad=length(vQ-vec2(0.,.45)), hair=smoothstep(.16,.03,abs(fract(an*3.2+.5)-.5)*rad)*step(abs(an),1.25)*smoothstep(1.25,1.,rad)*smoothstep(.1,.3,rad); a=max(hair*.85,smoothstep(.17,.07,length(q*vec2(1.5,.7))))*vOf.x; c=mix(vec3(.99,.98,.94),vec3(.48,.36,.28),smoothstep(.35,.5,vQ.y)); }
  else { vec2 q=vQ; float w=.42*(1.-q.x*q.x)*(.7+.3*q.x); a=smoothstep(0.,.08,w-abs(q.y+.16*q.x*q.x))*vOf.x; c=mix(vec3(.80,.62,.32),vec3(.62,.66,.40),step(.8,vS))*(.86+.22*step(q.y+.16*q.x*q.x,0.)); }
  o=vec4(min(inNight(c,vP,1.,1.)*(1.+(kind==0?.9:.6)*uHours.y),1.)*a,a); }`; // against the dark it catches what light there is

const FALLS = 560;
function falls(gl: GL): Mesh {
  const r = rng(77), v: number[] = [], t: number[] = [];
  for (let i = 0; i < FALLS; i++) { const s = [r(), r(), r(), r()]; for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) v.push(x, y, ...s); const b = i * 4; t.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
  return new Mesh(gl, [2, 4], Float32Array.from(v), Uint16Array.from(t));
}

const SHAPES: readonly (keyof typeof CLOUDS)[] = ['scrap', 'thread', 'slope', 'anvil', 'train', 'bank', 'train', 'anvil', 'bank'];
const LEAN = { rain: 0.10, snow: 0.16 };
/** Draws what Heavens knows. Everything lies behind the land, except what falls. */
export class SkyView {
  private wash: Target; private cut: Mesh[]; private fall: Mesh;
  private half = new Float32Array(2); private cloud = new Float32Array(4); private turn = new Float32Array(2); private sunAt = new Float32Array(3); private moonAt = new Float32Array(3); private body = new Float32Array(4);
  private layer = new Float32Array(3); private at = Float32Array.of(0, 0, 2); private by = Float32Array.of(1, 1, 0, 0); private air = new Float32Array(4); private paper = new Float32Array(4); private hours = Float32Array.of(1, 0, 0, 0); private pile = new Float32Array(2);
  private face = new Float32Array(3); private rim = new Float32Array(3); private glow = new Float32Array(3);
  private come = { rain: new Float32Array(3), snow: new Float32Array(3), wind: new Float32Array(3) }; private kind = new Float32Array(4); private camX = NaN; private camY = 0;
  private worms = new Float32Array(9);
  constructor(private gl: GL, private kit: Kit, private heavens: Heavens, private night: Night, worms: readonly { x: number; y: number }[]) {
    this.wash = new Target(gl, 768, 576, { mips: false, half: true });
    this.wash.bind(); gl.disable(gl.BLEND); kit.heavenBake.use().set('uWash', kit.wash); drawFull(gl); gl.enable(gl.BLEND);
    this.cut = heavens.clouds.map((c, i) => { const l = new LayerBuilder(0.25, false); cloud(l, SHAPES[i]!, -c.w / 2, c.h / 2, c.w, c.h, i % 2 ? ['#FFFFFF', '#CBD5E0'] : ['#FFFDF8', '#D3D8E0'], 0, { dx: 0.11, dy: -0.10, k: 0.86 }); const b = l.bake(); return new Mesh(gl, LAYOUT, b.verts, b.idx); });
    this.fall = falls(gl);
    worms.slice(0, 3).forEach((w, i) => this.worms.set([w.x, w.y, 1], i * 3));
  }
  get tris() { return this.cut.reduce((s, m) => s + m.count / 3, 0) + FALLS * 2; }

  /** Rain and snow fall at their own pace, whatever the camera does. */
  update(f: Frame): void {
    const { come, heavens: { now } } = this, w = (f.resX / f.ppt) * 1.16, h = (f.resY / f.ppt) * 1.16, dx = Number.isNaN(this.camX) ? 0 : (this.camX - f.camX) / w, dy = Number.isNaN(this.camX) ? 0 : (this.camY - f.camY) / h;
    this.camX = f.camX; this.camY = f.camY;
    const gust = 1 + 0.35 * Math.sin(f.time * 0.9) + 0.2 * Math.sin(f.time * 2.3), calm = f.reducedMotion ? 0.5 : 1;
    const go = (a: Float32Array, x: number, y: number) => { a[0] = (a[0]! + x * calm * f.dt + dx + 5) % 5; a[1] = (a[1]! + y * calm * f.dt + dy + 5) % 5; };
    go(come.rain, 1.5 * LEAN.rain * (1 + 3 * now.wind), 1.9); come.rain[2] = LEAN.rain * (1 + 3 * now.wind) * (w / h);
    go(come.snow, 0.035 + 0.35 * now.wind, 0.11); go(come.wind, 0.34 * gust * now.wind, 0.02);
  }

  /** Behind everything. z: places in the pile behind the first layer, for the two in the sky and for the clouds. */
  drawBack(f: Frame, zBody: number, pile: number): void {
    const { gl, kit, heavens: { tone, sun, moon, now, clouds, lit }, night, half, cloud: c } = this, w = f.resX / f.ppt / 2, h = f.resY / f.ppt / 2, over = now.cloud;
    half[0] = w * 1.03; half[1] = Math.max(h * 1.03, half[0] * 0.66);
    c[0] = (this.heavens.skyline - 0.5) * (h / half[1]!) + 0.52; c[1] = 0.42 + 0.34 * over; c[2] = Math.max(0, over - 0.3) * 1.3; c[3] = Math.max(0, tone.night * 1.25 - 0.25) * Math.max(0, 1 - 1.15 * Math.max(0, over - 0.15));
    const a = (now.hour / 24) * Math.PI * 2, clear = 1 - 0.8 * Math.min(1, Math.max(0, over - 0.3) * 1.6); this.turn[0] = Math.cos(a); this.turn[1] = Math.sin(a);
    this.sunAt.set([sun.x * w, sun.y * h, Math.min(1, sun.lit * 1.6) * clear]); this.moonAt.set([moon.x * w, moon.y * h, moon.lit * clear * tone.night]);
    setFrame(kit.heaven.use(), f); night.set(kit.heaven).set('uSky', this.wash.tex).set('uPaper', kit.paper).set('uWash', kit.wash).set('uHalf', half).set('uCloud', c).set('uTurn', this.turn).set('uSunAt', this.sunAt).set('uMoonAt', this.moonAt)
      .set('uTop', tone.top).set('uMid', tone.mid).set('uLow', tone.low).set('uBand', tone.band).set('uBare', tone.bare).set('uHalo', tone.halo);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.enable(gl.BLEND); gl.depthMask(false);
    for (const [b, isMoon] of [[sun, 0], [moon, 1]] as const) {
      if (b.y > 1.3 || f.revealR < 0) continue;
      const { body, face, rim, glow } = this, up = b.lit * b.lit, pale = isMoon ? 0.35 + 0.65 * tone.night : 1;
      body[0] = b.x * w; body[1] = b.y * h; body[2] = b.r * w; body[3] = isMoon;
      if (isMoon) { const dim = 0.6 + 0.4 * clear; face.set([0.99 * dim, 0.975 * dim, 0.93 * dim]); rim.set([0.90 * dim, 0.86 * dim, 0.82 * dim]); glow.set([0.30, 0.36, 0.52]); } else { face.set([1, 0.90 + 0.05 * up, 0.62 + 0.13 * up]); rim.set([1, 0.56 + 0.22 * up, 0.28 + 0.12 * up]); glow.set([0.60, 0.34 + 0.16 * up, 0.14 + 0.18 * up]); }
      // Through thick weather it is only a pale piece of paper.
      if (!isMoon) { toward(face, WAN, Math.min(1, (1 - clear) * 1.15)); toward(rim, WAN, (1 - clear) * 0.8); }
      setFrame(kit.body.use(), f); night.set(kit.body).set('uPaper', kit.paper).set('uWash', kit.wash).set('uBody', body).set('uZ', zBody).set('uFace', face).set('uRim', rim).set('uGlow', glow).set('uShine', clear * pale * (isMoon ? 0.9 : 0.85 + 0.15 * up));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    this.drawClouds(f, clouds, w, h, pile, lit);
  }
  /** Torn from white paper, each with the piece it was torn from behind it. Sheets like all others, only held somewhere else. */
  private drawClouds(f: Frame, clouds: readonly Cloud[], w: number, h: number, pile: number, lit: number): void {
    const { kit, heavens: { tone, now, night: dark }, layer, at, by, air, paper, hours } = this, k = w / 20, p = kit.blend, storm = now.rain;
    // They hang in the sky's own light: a little of what lies behind them goes into them.
    for (let i = 0; i < 3; i++) paper[i] = tone.tint[i]! * (1 - 0.16 * storm);
    toward(paper, tone.low, 0.30 + 0.12 * dark); paper[3] = 1; hours[1] = dark;
    air.set([0.80, 0.84, 0.90, 0.10 + 0.45 * storm + 0.12 * now.cloud]); this.pile[0] = 0.5; this.pile[1] = pile;
    setFrame(p.use(), f); this.night.set(p).set('uNight', paper).set('uHours', hours);
    p.set('uPaper', kit.paper).set('uWash', kit.wash).set('uSway', 0).set('uCast', NONE).set('uSun', DIM).set('uShade', tone.shade).set('uThick', 0.14).set('uAir', air).set('uPush', 0).set('uDuck', 0).set('uSill', 0).set('uFree', 0).set('uBleed', DRY).set('uPile', this.pile);
    clouds.forEach((c, i) => {
      if (c.k < 0.01 || f.quality === 0 && i % 2 === 0 && c.from > 0.4) return;
      // Touched it gives a little, like a cushion; and now and then it does so by itself.
      const nod = c.nod < 2.2 ? Math.sin(c.nod * 7.5) * Math.exp(-c.nod * 2.1) * 0.16 : 0, size = (0.82 + 0.18 * c.k + (c.from > 0.4 ? 0.45 * Math.max(0, now.cloud - 0.5) : 0)) * k;
      layer[0] = 0; layer[1] = -c.x * w; layer[2] = -c.y * h - 0.04 * k * Math.sin(f.time * 0.31 + i * 2); at[0] = at[1] = 0; by[0] = size * (1 + nod) * (i % 3 === 1 ? -1 : 1); by[1] = size * (1 - 1.3 * nod);
      p.set('uLayer', layer).set('uMove', at).set('uMoved', by).set('uSoft', 1.3 / size).set('uAlpha', c.k * (0.96 - 0.10 * lit));
      this.cut[i]!.draw();
    });
    this.night.set(p);
  }
  /** What falls behind whoever walks there (near 0), and in front of them (near 1). */
  drawFall(f: Frame, near: 0 | 1): void {
    const { gl, kit, heavens: { now, night }, come, kind } = this, share = [0.35, 0.7, 1][f.quality]!;
    if (f.revealR < 0) return;
    const p = setFrame(kit.fall.use(), f); this.night.set(p).set('uPaper', kit.paper).set('uWorm', this.worms);
    const draw = (k: number, much: number, strength: number, way: Float32Array, part = 1) => { if (much < 0.01) return; kind[0] = k; kind[1] = much; kind[2] = near; kind[3] = strength; p.set('uKind', kind).set('uFall_', way); this.fall.draw(gl.TRIANGLES, Math.floor(FALLS * part) * 6); };
    draw(0, now.rain * share, 0.9, come.rain); draw(1, now.snow * share, 1, come.snow); draw(2, Math.max(0, now.wind - 0.35) * 0.24 * share, 1, come.wind);
    if (near) draw(3, Math.max(0, night * 1.4 - 0.4) * (1 - 0.8 * Math.max(now.rain, now.snow)) * (1 - 0.6 * now.wind), 1, come.wind, 0.1);
  }
  dispose(): void { this.wash.dispose(); for (const m of this.cut) m.dispose(); this.fall.dispose(); }
}
const WAN: RGB = [0.90, 0.90, 0.88], NONE = new Float32Array(4), DIM = new Float32Array(3), DRY = Float32Array.of(0, 0, 1, -1);
