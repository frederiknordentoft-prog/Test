import { FRAME_GLSL } from '../core/frame';
import { DEPTH_CODE } from './builder';
import { NIGHT_GLSL } from './dark';

/** How far a point is from the feet that woke the colour. Water runs downhill, so below them it is nearer. */
export const FRONT_GLSL = `
bool runs(){ return uReveal.z>=0.&&uReveal.z<1e4; }
float travel(vec2 p,float par){ vec2 q=p-uReveal.xy; q.y*=q.y>0.?.82:1.22; return length(q)+(1.-min(par,1.))*1.3; }
/** Cheap 0..1 for things that need no ragged edge of their own. */
float colour(vec2 p,float par){ return uReveal.z<0.?0.:uReveal.z>=1e4?1.:smoothstep(-1.2,1.2,uReveal.z-travel(p,par)); }
/** What is left in the well, 1..0. The front runs 3t + 2.2t^2 (see stage), and t is what the paint has to sink by. */
float level(){ if(uReveal.z<0.) return 1.; if(uReveal.z>=1e4) return 0.; return 1.-smoothstep(.5,3.9,(sqrt(9.+8.8*uReveal.z)-3.)/4.4); }
/** Graphite on grey paper: a value, cool in the darks. */
vec3 lead(float v){ v=clamp(v,0.,1.); return v*mix(vec3(.93,.985,1.15),vec3(1.002,1.,.986),smoothstep(.25,.85,v)); }
/** Pigment that has settled thick somewhere: the local colour, cooled by a little indigo. */
vec3 dye(vec3 c,float k){ return -log(max(c,.02))*.42+mix(vec3(.60,.33,.13),vec3(.95,.52,.22),k); }
`;

/** The colour front. One field for every sheet, so that the wash climbs from one to the next without a tear. k: size of its lobes, 1 on land. */
export const RUN_GLSL = `
float front(vec2 p,float par,float k){ vec4 q=texture(uWash,p*.045*k+.17); return uReveal.z-travel(p,par)+(textureLod(uWash,p*.024,2.5).g-.5)*5.+(q.g-.5)*5.2+(q.a-.5)*1.1/k; }
vec3 soak(vec3 grey,vec3 col,float f,float m,vec4 w,vec4 g){
  float x=max(f,0.), rim=exp(-x*5.)*m, tide=exp(-abs(f-1.25-(w.r-.5)*1.5)*7.)*.55*m, fresh=exp(-x*.38)*m;
  // The first of it is the paint from the well; further out it is whatever the page is made of.
  vec3 ink=mix(dye(col,w.r),vec3(.10,1.02,1.62),.85*exp(-uReveal.z*.17))*(.72+.6*g.g), c=mix(grey,col,m)*exp(-ink*(rim*.95+tide*.32+fresh*.08));
  float l=dot(c,vec3(.3,.59,.11));
  c=mix(vec3(l),c,1.+fresh*.16);
  // Wet paper catches the light for a moment.
  c+=vec3(1.,.80,.50)*.30*(1.-.75*l)*exp(-pow((x-1.5)/1.1,2.))*m*smoothstep(.55,.95,l);
  // Clear water runs ahead: the paper goes dark and blue, then the first pigment stains it.
  float halo=smoothstep(-.85,-.03,f+(w.a-.5)*.5)*(1.-m);
  return c*mix(vec3(1.),vec3(.78,.86,.96),halo)*exp(-ink*.26*smoothstep(-.4,0.,f)*(1.-m)*w.g*1.6); }
`;
/** What the hand leaves: bare paper, and close to its edge the picture half rubbed out in strokes. grey: the faded picture, before the dark. */
const RUB_GLSL = `
vec3 rubOut(vec3 c,vec3 grey,vec2 p,float m){ if(uRub.y<=0.||p.x>uRub.x+3.) return c;
  vec4 q=texture(uWash,p*.11), h=texture(uPaper,p*.125); float k=rubbed(p,(q.g-.5)*.9+(h.g-.5)*.4)*(1.-m); if(k<=0.) return c;
  float x=max(uRub.x-p.x,0.), side=texture(uWash,vec2(p.x*.05+p.y*.035,p.y*.34-p.x*.22)).b, was=1.-clamp(dot(grey,vec3(.3,.59,.11)),0.,1.);
  float left=.75*exp(-x*.30)*smoothstep(.40,.66,side)*mix(.5,was,.25)+(.03+.04*h.b)*was;
  return mix(c,vec3(.945,.938,.918)*(1.+(h.r-.5)*.18)*(1.-left*vec3(1.,.97,.90)),k); }
`;
/** Half axes of the pool, and how far the paint stands above the middle line where it hides the feet. */
export const POOL = { rx: 2.25, ry: 0.27 } as const;

export const SHEET_VS = FRAME_GLSL + FRONT_GLSL + `
in vec4 aPos; in vec4 aRoot; in vec4 aSkin;
// uLayer: parallax and the offset that makes authored coordinates match the world at the anchor camera.
uniform vec3 uLayer; uniform vec2 uPile; uniform float uSway; uniform float uPush; uniform float uDuck; uniform float uSill;
uniform vec4 uActors[4]; // x, y, vx, half width
uniform vec4 uCast;      // skew, flattening, place in the pile, darkness (0 = not a shadow pass)
uniform vec3 uMove; uniform vec4 uMoved; // see moving.ts
uniform vec2 uDraw;      // where the sleeper has its nose, and what it draws in
out vec2 vW; out vec2 vP; out vec2 vN; out vec3 vCol; out float vD; out vec4 vR; out float vK; flat out vec4 vMat;
/** What lies on the trunk stays on it: along with the slope of its arm, square to it. */
vec2 moved(vec2 p,out float turn){ turn=0.; if(uMove.z<.5) return p;
  if(uMove.z>2.5){ // afloat: across at the pace of the current, then in among the others by the bank, until it goes down
    float wide=uMoved.y-uMoved.x, u=fract((uMoved.y-aRoot.x+uMoved.z)/(wide*1.4))*1.4, q=min(u,.88)+.09*(1.-exp(-max(u-.88,0.)*11.)); vec2 r=p-vec2(aRoot.x,0.);
    vK*=smoothstep(0.,.05,u)*(1.-smoothstep(1.2,1.4,u)); return vec2(uMoved.y-wide*q+r.x,r.y+.035*sin(uTime*1.3+aRoot.x*3.)+r.x*.07*sin(uTime*.9+aRoot.x*5.)); }
  vec2 r=p-uMove.xy; if(uMove.z>1.5) return uMove.xy+r*uMoved.xy+uMoved.zw;
  float arm=smoothstep(-.6,.6,r.x), rest=r.x*(r.x<0.?uMoved.x:uMoved.y); turn=mix(atan(uMoved.z)-atan(uMoved.x),atan(uMoved.w)-atan(uMoved.y),arm);
  float off=r.y-rest; return uMove.xy+vec2(r.x-off*sin(turn),r.x*(r.x<0.?uMoved.z:uMoved.w)+off*cos(turn)); }
void main(){
  vec2 w=aPos.xy, root=aRoot.xy; vW=w; vN=aPos.zw; vR=aRoot; vK=1.;
  int code=int(aSkin.z), mat=code&15; vMat=vec4(float(mat),float((code>>4)&15)*.1,fract(aSkin.z),float(code>>8));
  // A point may lie deeper or nearer than its layer: then the second half of its place in the pile says how deep.
  float order=floor(aSkin.w*2.)*.5, own=(aSkin.w-order)/${DEPTH_CODE}; vec3 L=uLayer;
  if(own>0.){ L=vec3(own,uLayer.yz*((1.-own)/(1.-uLayer.x))); if(mat==13) vW=root; else { vW.y*=2.6; vR.x*=2.6; } } // ground seen from low down: its grain lies flat
  if(uSill<0.){ // the bank under the eye: measured from the lower edge of the picture, highest in the corners, gone when the camera climbs
    float sx=abs((aRoot.z>0.?root.x:w.x)-uLayer.y-uCam.x*uLayer.x)*uPpt/(uRes.x*.5);
    float lift=uLayer.z+uCam.y*uLayer.x+uRes.y*.5/uPpt+1.5*(1.-smoothstep(.30,.98,sx))+1.35*max(uSill-uCam.y,0.);
    w.y+=lift; root.y+=lift; }
  else if(uSill>0.) w.y+=uLayer.z+uCam.y*uLayer.x-uRes.y*.5/uPpt; // and what hangs in from above: from the upper edge
  if(mat==10){ float t=aRoot.x; w+=vec2(.12,.30)*sin(t*7.+aRoot.y*40.-uTime*1.3)*sin(3.14159*t); }
  else if(aRoot.z<0.) w.x+=aRoot.z*sin(uTime*.42+vMat.z*6.283);
  else if(aRoot.z+aRoot.w!=0.||uDuck>0.){
    vec2 r=w-root, c=uCam+(root-L.yz-uCam*L.x);
    float gust=.62*sin(uTime*1.05-aRoot.x*.33)+.28*sin(uTime*2.3-aRoot.x*.9)+.1*sin(uTime*5.1+aRoot.x*7.);
    float e=uReveal.z<0.?-9.:uReveal.z-travel(c,uLayer.x), up=clamp(e/3.5,0.,1.), k=up-1.;
    float rise=1.+2.2*k*k*k+1.2*k*k;
    float a=aRoot.z*uSway*(.35*uWind+uWind*gust*mix(.45,1.,up))+aRoot.w*(1.-rise);
    if(uPush>0.) for(int i=0;i<4;i++){ vec4 A=uActors[i]; float dx=aRoot.x-A.x, q=A.w+.55;
      float near=exp(-dx*dx/(q*q))*step(abs(aRoot.y-A.y),1.6); a+=aRoot.z*near*(sign(dx)*2.6+clamp(A.z*.55,-3.,3.)); }
    if(uDraw.y!=0.&&c.x<uDraw.x) a+=aRoot.z*uDraw.y*4.5*exp((c.x-uDraw.x)/6.)*smoothstep(.6,.86,uLayer.x);
    float s=sin(a),q=cos(a); mat2 m=mat2(q,s,-s,q);
    w=root+m*r; vN=m*vN;
    if(uDuck>0.){ // the frame nearest the eye keeps to the sides: it sinks away when it would cross the stage
      float sx=abs(c.x-uCam.x)*uPpt/(uRes.x*.5);
      w.y+=7.*(1.-smoothstep(.62,.90,sx));
      for(int i=0;i<4;i++){ vec4 A=uActors[i]; if(A.w>0.) vK=min(vK,mix(.25,1.,smoothstep(1.,3.2,abs(c.x-A.x)-A.w))); }
    }
  }
  float turn; w=moved(w,turn); if(turn!=0.) vN=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*vN;
  if(uCast.w>0.){ float h=max(aRoot.y-w.y,0.); vK=h; w=vec2(w.x+h*uCast.x,aRoot.y+h*uCast.y); order=uCast.z; }
  vec2 l=w-L.yz; vP=uCam+(l-uCam*L.x);
  gl_Position=project(l,L.x); gl_Position.z=1.-2.*(uPile.x+order)*uPile.y;
  int c=int(aSkin.y); vCol=vec3(c>>16,(c>>8)&255,c&255)/255.;
  vD=aSkin.x;
}`;

/** One source, two programs: SOLID is the inside of sheets, where nothing is transparent and no edge is near. */
export const sheetFs = (solid: boolean) => FRAME_GLSL + FRONT_GLSL + (solid ? '#define SOLID\n' : '') + `
uniform sampler2D uPaper; uniform sampler2D uWash;
uniform float uSoft;   // edge softness in pixels: distance blur per layer
uniform float uThick;  // visible paper thickness in tern
uniform float uAlpha;
uniform vec4 uAir;     // aerial haze: colour and amount; also quiets the pencil
uniform vec3 uShade;   // colour of shadows once the page is restored
uniform vec3 uSun;     // where the sun stands on screen (offset from the camera), and how far its warmth reaches
uniform float uCall;   // 1: somebody has gone past the well without touching it
uniform vec2 uStream;  // the clock that strips of air run by, and how clear they are
uniform vec2 uTone;    // how dark the darkest and the lightest paint of this layer is while the page is faded
uniform vec4 uActors[4];
uniform vec3 uLayer; uniform vec4 uCast;
uniform float uBuried; // this layer has insides that no snow falls on
uniform float uFree;   // how much of the dark this layer is spared
uniform vec4 uBleed;   // a stone that only light brings out: the middle of its top, how far it has come up, how close light is; below 0: no such stone
in vec2 vW; in vec2 vP; in vec2 vN; in vec3 vCol; in float vD; in vec4 vR; in float vK; flat in vec4 vMat; out vec4 o;
const vec3 SHEET=vec3(.957,.933,.875), ACCENT=vec3(.894,.341,.18), BLIND=vec3(.60,.62,.68);
${RUN_GLSL}${NIGHT_GLSL}${RUB_GLSL}void main(){
  int mat=int(vMat.x+.5); float weight=vMat.y, sd=vMat.z;
#ifndef SOLID
  float keep=uRub.y>0.&&mat!=0?1.-rubbed(vP,0.)*(1.-colour(vP,1.)):1.;
  if(uCast.w>0.){ float m=colour(vP,1.), a=smoothstep(-.03,.03+.02*vK,vD)*uCast.w*mix(uHours.x>0.?.25:.55,1.,m)*exp(-vK*.20)*keep; o=vec4(inNight(mix(uHours.x>0.?BLIND:vec3(.24,.25,.29),uShade,m),vP,1.,m)*a,a); return; }
  if(mat==2){ float t=vD*.5+.5, a=t*t*(3.-2.*t)*vCol.b*uAlpha*vK*keep*(uBleed.w<0.?1.:smoothstep(.3,.9,uBleed.z)), m=colour(vP,uLayer.x); a*=mix(uHours.x>0.?.62:uLayer.x>.99?1.5:1.,1.,m); o=vec4(inNight(mix(uHours.x>0.?BLIND:vec3(.20,.21,.26),uShade,m),vP,uLayer.x,m)*a,a); return; }
  if(mat==8||mat==9){ float t=clamp(vD*.5+.5,0.,1.), m=colour(vP,uLayer.x); t=t*t*(3.-2.*t)*(weight>.5&&uHours.x<=0.?level():1.);
    if(uHours.x>0.){ vec3 c=vCol*t*m*(weight>.5?.55*uHours.y*(.85+.15*sin(uTime*1.1+vP.x)):.30*uSun.z); o=vec4(c,weight>.5?max(c.r,max(c.g,c.b))*.6:0.); return; } // sunlight, or what only comes out at night
    if(runs()) m+=(uNight.a>0.?.6:2.2)*exp(-pow((uReveal.z-travel(vP,uLayer.x)-2.5)/2.2,2.)); // flares as the colour reaches it
    vec3 c=keep*vCol*t*(mat==8?(uNight.a>0.?.55:.30)*m:((uNight.a>0.?.24:.10)+(uNight.a>0.?.22:.34)*pow(.5+.5*sin(uTime*1.7),2.)+(weight>.5?uCall*(.35+.25*sin(uTime*1.7)):0.))*max(1.-m,0.));
    if(uNight.a>0.) c=min(c,1.); o=vec4(c,uNight.a>0.?max(c.r,max(c.g,c.b)):0.); return; } // by night it tints what is light instead of burning it out
  if(mat==10&&weight<.9){ // air: a few feathered lines of chalk and lead in a faint haze, never as much as half there
    float x=vR.x, u=fract(x-uStream.x*vR.z+vR.y), m=colour(vP,1.), big=step(.65,weight), pale=0., dark=0., all=0.; vec4 g=texture(uPaper,vP*.23+vR.y);
    for(int i=0;i<5;i++){ float k=float(i), h=fract(vR.y*7.3+k*.618), q=u-.10*h, body=smoothstep(0.,.20,q)*(1.-smoothstep(.34,.46,q));
      float c=(k-2.)*.34+.13*sin(x*8.+k*2.3+vR.y*40.-uTime*.5), d=(vD-c)*vR.w/max(.026+.030*h,1./uPpt), l=exp(-d*d)*body*(.75+.25*h); all+=body*.2;
      if(i==1||i==3) dark=max(dark,l); else pale=max(pale,l); }
    float haze=all*exp(-vD*vD*3.5)*(1.-vD*vD)*mix(.42,.80,big), ends=smoothstep(0.,.05,x)*(1.-smoothstep(.90,1.,x));
    if(weight>.55) ends*=1.-smoothstep(0.,.16,x-uStream.x*vR.z-.05); // what is breathed out has not been there before
    pale=max(pale,haze)*(.85+.4*g.g); dark*=.75+.5*g.g; float a=min(max(pale,dark),1.)*ends*uStream.y*mix(.42,.46,m);
    a*=keep; o=vec4(inNight(mix(mix(vec3(dot(vCol,vec3(.33))),vCol,m),mix(vec3(.27,.28,.33),uShade,m),dark/(pale+dark+1e-4)),vP,1.,m)*a,a); return; }
  if(mat==10){ // a strip of paper turning over in the wind
    float u=fract(vR.x-uStream.x*vR.z+vR.y), turn=cos(u*17.+vR.y*50.+uTime*.8), body=smoothstep(0.,.14,u)*(1.-smoothstep(.22,.40,u)), wide=.36+.64*abs(turn), show=uStream.y*mix(1.,.45,colour(vP,1.)); // on the painted page the wind is only just seen
    if(weight>1.){ float q=(u-.016)/.016; body=max(1.-q*q,0.); turn=cos(uTime*4.6+vR.y*90.); wide=.25+.75*abs(turn); show=min(.4+.6*uStream.y,uStream.y*4.); } // a leaf, tumbling
    float d=vD-vR.w*(1.-body*wide), a=(uNight.a>0.&&uHours.x<=0.?.55*smoothstep(0.,vR.w,d):clamp(d*uPpt/1.4+.5,0.,1.))*step(.01,body)*smoothstep(0.,.06,vR.x)*(1.-smoothstep(.86,1.,vR.x))*show;
    float m=colour(vP,1.); vec3 c=mix(vec3(dot(vCol,vec3(.33))),vCol,m)*mix(mix(.80,.84,m),1.,smoothstep(-.7,.7,turn))*(.88+.12*smoothstep(0.,.06,d));
    a*=uHours.x>0.?m:keep; o=vec4(inNight(c,vP,1.,m)*a,a); return; }
#endif
  vec2 sh=vec2(sd*7.3,sd*3.7);
  vec4 g=texture(uPaper,vW*.125+sh), w=texture(uWash,vW*.045+sh);
  float par=uLayer.x, d=vD+(g.g-.5)*.010+(w.a-.5)*.012*step(.12,vD+.1);
  bool torn=mat==12;
  if(torn) d=vD+(w.g-.5)*.30+(g.g-.5)*.09-.04;
#ifdef SOLID
  float a=1.;
#else
  float a=mat==11? smoothstep(-.02,1.25,vD+(w.r-.5)*.5)*(uNight.a>0.&&uHours.x<=0.?.58:uReveal.z<0.?.30:.62) : clamp(d*uPpt/uSoft+.5,0.,1.);
  a*=uAlpha*vK;
#endif

  // --- the colour front, in the plane of play but drawn by each sheet's own fibres: broad lobes, fingers, feathering.
  bool run=runs(); float f=uReveal.z<0.?-99.:99.;
  if(run) f=front(vP,par,1.)+(g.g-.5)*.12+(w.a-.5)*.3;
  float m=run?smoothstep(0.,.05,f):step(0.,f);

#ifndef SOLID
  if(uHours.x>0.&&(mat==3||mat==5)){ vec3 c=mix(embossed(-.55,g.r),mat==3?mix(vCol,vCol*1.5+.05,g.g*.35):vCol,m); a*=mix(.55,mat==3?.9+.25*(w.b-.5):.1,m); o=vec4(inNight(c,vP,par,m)*a,a); return; } // in the white only the dent of the pen
  if(mat==3){ float dry=.9+.25*(w.b-.5); vec3 c=mix(vCol,vCol*1.5+.05,g.g*.35); a*=dry*keep; o=vec4(inNight(c,vP,par,m)*a,a); return; }
  if(mat==7){ a*=.85*m; o=vec4(inNight(vCol,vP,par,m)*a,a); return; }
  if(mat==5){ a*=(1.-.9*m)*keep; o=vec4(inNight(vCol,vP,par,m)*a,a); return; } // cracks close when the well fills
#endif

  float lum=dot(vCol,vec3(.3,.59,.11)), pool=exp(-max(d,0.)/.13);
  bool blade=mat==6, brush=mat==1;
  vec3 col=vec3(1.), grey=col;
  if(f>-3.){ // transparent pigment on white paper
    float dens=1.+(w.r-.5)*1.0+(.5-g.g)*.30+pool*.42-exp(-abs(d-.42)/.22)*.10;
    col=pow(vCol,vec3(max(dens,.25)))*mix(SHEET,vec3(1.),.75);
    if(brush) col=pow(vCol,vec3(max(dens,.4))); }
  float near=smoothstep(.55,1.,par);
#ifndef SOLID
  float face=dot(normalize(vN+1e-5),uLight), spine=length(vN);
#endif
  if(f<.1&&uHours.x>0.){ // everything has been rubbed out: white paper, pressed from behind. One sees where it turns, and hardly that
    float turn=dot(normalize(vN+1e-5),uLight), rise=turn*.34*exp(-max(d,0.)/.55)*(brush?0.:1.);
#ifndef SOLID
    rise+=(turn*(1.-smoothstep(.02,.20,abs(d-.02)))*.75-.34*min(weight,1.1)*exp(-pow((d-.115)/.035,2.))*smoothstep(.30,.62,w.r*.8+w.a*.2))*(brush||vD>20.?0.:blade?.55:1.)*mix(.55,1.,near)*(torn?.5:1.);
#endif
    grey=embossed(rise,g.r); }
  else if(f<.1){ // grey paper and a pencil: first the value, then hatching that follows the form, then the contour
    float v=mix(uTone.x,uTone.y,smoothstep(.10,.96,lum))*(1.+(w.r-.5)*.13);
    int dir=int(vMat.w);
    if(dir>0&&!brush){
      vec2 p=vec2(vW.x,vW.y-(dir==2?vR.x:0.));
      p=dir==3?vec2(p.y*.995+p.x*.10,p.y*.10-p.x*.995):dir==4?vec2(p.x*.6-p.y*.8,p.x*.8+p.y*.6):vec2(p.x+p.y*.05,p.y-p.x*.05);
      vec2 h=texture(uPaper,p*mix(.21,.115,near)+sh).ba; float dark=1.-v;
      v*=1.-mix(.16,.66,near)*(h.x*smoothstep(.18,.46,dark)+h.y*smoothstep(.40,.74,dark))*(.55+.5*g.g); }
#ifndef SOLID
    if(blade) v*=mix(1.,.80,near);
    else if(!brush&&vD<20.){
      // The hand leans on the pencil where a form turns from the light, and lifts it where the light falls. Only the walking line is ink.
      float ink=step(1.05,weight)*smoothstep(-.05,-.45,normalize(vN+1e-5).y), away=smoothstep(.55,-.45,face), press=smoothstep(.34,.70,w.r*.85+w.a*.15+away*.34-.07);
      float wide=mix((.010+.022*weight)*(.5+press),.060*(.65+.7*w.a),ink), at=torn?.10:wide+.012;
      float line=(1.-smoothstep(wide-.6/uPpt,wide+.8/uPpt,abs(d-at)))*mix(press*(.30+.65*min(weight,1.))*(.45+.7*g.g),.96,ink)*(1.-min(uAir.w*1.4,.7))*(torn?.45*away:1.)*(weight>1.05?mix(.5,1.,ink):1.); // where the walking line turns down a face it lets go
      v=mix(v,mix(uTone.x*.62,.14,ink),clamp(line,0.,1.)); }
#endif
    grey=lead(v);
    if(brush) grey=lead(mix(uTone.x,uTone.y,lum)*.86);
    if(uNight.a>0.) grey=mix(grey,grey*vCol/max(lum,.05),max(uTint-.25,0.)*uFree); }
#ifndef SOLID
  if(brush){ float dry=smoothstep(.22,.62,texture(uWash,vW*vec2(.10,.34)+sh).b+.16+.25*(g.g-.5)); a*=mix(.5*smoothstep(.35,.8,g.g*.7+w.b*.5),.8*dry,m); }
#endif
  vec3 c=run&&f>-3.&&f<14.?soak(grey,col,f,m,w,g):mix(grey,col,m);
#ifndef SOLID
  if(mat==4){ // the colour well: a dry, chalky cake; then a living spring; then an empty bowl with a stain and a little rain in it
    vec2 q=(vW-vR.xy)/vec2(${POOL.rx},${POOL.ry}); float r=length(q), L=level(), size=mix(.52,1.03,sqrt(L));
    float swirl=textureLod(uWash,vW*.16+vec2(uTime*.021,-uTime*.034),1.).r-.5, stir=0.;
    for(int i=0;i<4;i++){ vec4 A=uActors[i]; if(A.w>0.&&abs(A.y-vR.y)<.8){ float e=length((vW-A.xy)*vec2(1.,5.)); stir+=sin(e*7.-uTime*7.)*exp(-e*.8); } }
    vec2 p=(q-vec2(0.,.30*(1.-L)))/size; float e=length(p)+(w.a-.5)*.05, ring=sin(e*11.-uTime*2.1+swirl*7.);
    vec3 dry=ACCENT*(.80+.2*g.g)*(.90+.24*w.r), paint=pow(ACCENT,vec3(.72-.25*swirl))*(1.03+.09*ring+.14*stir);
    paint+=vec3(1.,.72,.50)*smoothstep(.80,1.,ring+swirl*.9+stir*.4)*.26*smoothstep(.95,.3,e);
    vec3 water=mix(uAir.rgb*vec3(.74,.87,.93),uAir.rgb,smoothstep(.1,-.7,p.y+swirl*.5))*(1.+.10*stir)+.10*smoothstep(.93,1.,ring*.5+.5+swirl*.3);
    vec3 bowl=vCol*(.84+.14*smoothstep(-1.,.8,q.y))*(.92+.16*w.r);
    float stain=.80*exp(-pow((r-.955)/.035,2.))*(.45+.8*w.a)+.26*exp(-pow((r-.80+(w.r-.5)*.1)/.05,2.))+.13*exp(-pow((r-.64)/.06,2.))+.07;
    bowl*=exp(-vec3(.10,1.02,1.62)*stain);
    vec3 wet=mix(water,paint,smoothstep(.0,.35,L)); wet*=1.-.22*smoothstep(.90,1.,e);
    c=mix(dry,mix(bowl,wet,1.-smoothstep(.98,1.02,e)),m);
    if(weight>.5) a*=mix(1.,.90,m); }
#endif
  c*=1.+(g.r-.5)*mix(.18+.06*near,.30,m)*(vD>20.?.55:1.);
  if(uHours.w>0.) c*=mix(vec3(1.),vec3(.74,.78,.84)+.10*w.r,uHours.w*near*m);
  if(uHours.z>0.&&!brush&&int(vMat.w)!=1&&vD<9.&&(uBuried==0.||weight>1.05)){ // snow lies in torn scraps on whatever is turned up, but not on water
    float top=smoothstep(.45,.85,-normalize(vN+1e-5).y)*(blade?1.:smoothstep(.45,.95,length(vN)))*(par<1.05?1.:.5), thick=(uBuried>0.?.09+.14*w.g:.08+.22*w.g+.12*w.b)*mix(.6,1.,near)*min(1.,uHours.z*1.4)*(blade?.5:1.), e=d+(g.g-.5)*.05, on=top*m*smoothstep(0.,.25,uHours.z-.35*w.a)*(1.-smoothstep(thick-.012,thick+.012+.8/uPpt,e));
    c=mix(c,vec3(.965,.98,1.)*(1.+(g.r-.5)*.14)*(1.-.17*smoothstep(thick*.55,thick,e)),on*.96); c*=1.-.16*top*m*smoothstep(0.,.3,uHours.z)*(1.-smoothstep(0.,.07,abs(e-thick-.05)))*(blade?0.:1.); }

#ifndef SOLID
  // Cut edge: the paper core shows where the sheet faces the light, and falls into shade where it turns away.
  // On strips |vN| runs from 1 at the edge to 0 on the spine, which gives their half-width and a folded midrib.
  float edge=step(vD,20.), cut=mix(par>.8&&weight<1.05?.30:0.,1.,m); // a faded page is drawn, not built: hardly any thickness, and only close by
  float half_=blade? vD/max(1.-spine,.04) : 9.;
  float up=smoothstep(.05,.8,face), down=smoothstep(.0,.7,-face), hard=min(weight,1.);
  float ed=torn? .05+.20*w.b : min(uThick*mix(.40,.95,up)*(.22+1.45*smoothstep(.25,.78,w.r))*mix(.6,1.,hard),half_*.42);
  float rim=(1.-smoothstep(ed-1.1/uPpt,ed+1.1/uPpt,d))*edge*(torn?.55+.45*g.g:brush?0.:1.);
  vec3 core=mix(vec3(.95,.95,.945),SHEET*1.09*uLightColor,m);
  vec3 lit=mix(c*1.28+.05,core,(.35+.5*smoothstep(.15,.6,lum))*mix(.8,1.,m));
  if(torn) lit=mix(core,c,.25*(1.-up));
  c=mix(c,lit,rim*(torn?mix(.45,1.,up)*max(cut,.45):up*cut)*hard);
  c*=mix(vec3(1.),mix(vec3(.70),vec3(.60,.66,.80),m),rim*down*(torn?.25:1.)*mix(.35,1.,hard)*cut);
  if(blade){ c*=.92+.15*smoothstep(-.35,.35,face*spine);
    c+=col*uLightColor*m*.16*(1.-smoothstep(.05,.30,half_))*smoothstep(-.5,.9,face); } // low sun through thin leaves
  // The sheet curls a little towards its edge.
  if(!brush) c*=1.+face*.12*exp(-max(d,0.)/(uThick*4.5))*edge*min(1.,hard*2.+.2)*max(cut,.2);
#endif
  vec2 s=(vP-uCam-uSun.xy)*vec2(.055,.080); float warm=uSun.z*exp(-dot(s,s))*m;
  c=mix(c,mix(uAir.rgb,uHours.x>0.?vec3(.975):vec3(dot(uAir.rgb,vec3(.33)))*vec3(.99,1.,1.),1.-m),uAir.w);
  c=1.-(1.-c)*(1.-uLightColor*vec3(1.,.86,.62)*warm*(.05+.45*uAir.w+.05*(1.-min(par,1.))));
  if(uNight.a>0.){ vec2 to; vec3 lit=lamps(vP,par,(w.g-.5)*.34+(g.g-.5)*.12,to), dim=mix(ambient(vP,m),vec3(1.),uFree);
    if(uBleed.w>=0.) lit+=uBleed.z*(1.-m)*vec3(.40,.44,.36)*exp(-max(vW.y-uBleed.y,0.)*.42); // what light has brought out keeps a little of it
    c*=shone(dim,lit);
#ifndef SOLID
    // Whatever edge is turned towards a lamp catches it, and what is turned up catches the moon.
    float lip=exp(-max(d,0.)/.055)*edge*(brush?0.:hard); vec2 n=normalize(vN+1e-5);
    c+=lip*(lit*.55*(1.-.7*m)*smoothstep(.0,.9,dot(n,normalize(to+1e-5)))+dim*uLightColor*.42*up*near*(uHours.x>0.?uHours.y:1.));
#endif
  }
#ifndef SOLID
  if(uBleed.w>=0.){ // it comes up in the paper like wet ink, from the middle of its top; lower down there never was more of it
    vec2 q=vW-uBleed.xy; float far=length(q*vec2(.36,q.y>0.?.17:.5))+(w.g-.5)*.55+(g.g-.5)*.14, e=1.75*uBleed.z-.06-far, in_=uBleed.z>=1.?1.:smoothstep(-.02,.05,e);
    c*=1.-(uBleed.z<1.?.55*exp(-abs(e-.03)/.07):0.);
    float trace=exp(-abs(d-.04)/.045)*smoothstep(.25,.65,g.g*.6+w.a*.5)*.8*uBleed.w*(1.-in_); c=mix(c,vec3(.68,.74,.84),trace/(trace+in_+1e-4));
    a*=max(in_,trace)*(1.-smoothstep(3.,7.4,q.y+(w.g-.5)*3.)); }
#endif
  c=rubOut(c,grey,vP,m);
  o=vec4(c*a,a);
}`;

/** The sky, painted wet in wet once per page: rgb the restored wash, a the tone the pencil sees. */
export const SKY_BAKE_FS = `in vec2 vUv; out vec4 o; uniform sampler2D uWash;
uniform vec3 uTop,uMid,uLow,uSunC,uBand,uBare; uniform vec4 uSunAt; uniform float uHor; uniform vec4 uCloud; // how much, how streaky, drift, dark undersides
float n(vec2 p,float l){ return textureLod(uWash,p,l).g; }
void main(){ vec2 u=vUv; vec2 q=(u-.5)*vec2(1.25,1.);
  vec2 warp=(vec2(textureLod(uWash,u*.30+.13,3.).r,textureLod(uWash,u*.33+.61,3.).r)-.5);
  vec2 p=vec2(q.x*uCloud.y,q.y)+warp*vec2(.22,.10)+vec2(uCloud.z,0.);
  float big=n(p*vec2(.42,1.05)+.2,3.)*.55+n(p*vec2(.9,2.3)+.57,2.)*.30+n(p*vec2(2.1,4.6)+.31,1.)*.15;
  float open=smoothstep(uCloud.x-.16,uCloud.x+.14,big); // 1 where the blue wash was laid, 0 where the paper stayed bare
  float t=smoothstep(.16,1.,(u.y+warp.y*.30)/uHor);
  vec3 blue=mix(uTop,uMid,smoothstep(.0,.62,t));
  float dens=(1.-smoothstep(.30,.98,t))*mix(.18,1.15,open)+.32*exp(-pow((big-uCloud.x)*13.,2.))*(1.-t);
  vec3 c=uBare*pow(blue,vec3(dens));
  c=mix(c,uLow,smoothstep(.40,.95,t+warp.x*.5));
  float under=smoothstep(uCloud.x-.02,uCloud.x-.20,big)*uCloud.w*(1.-smoothstep(.45,1.,t));
  c*=mix(vec3(1.),uBand,under);
  float streak=smoothstep(.54,.74,n(vec2(q.x*.35,q.y*3.4)+warp*.2+.8,2.))*smoothstep(.40,.72,t)*(1.-smoothstep(.93,1.,t));
  c*=mix(vec3(1.),uBand,streak*.75);
  vec2 s=(q-uSunAt.xy)/uSunAt.zw; c=mix(c,uSunC,.80*exp(-dot(s,s)));
  o=vec4(clamp(c,0.,1.),clamp(.55+.45*(1.-dens)-under*.35-streak*.18,0.,1.)); }`;

export const SKY_VS = FRAME_GLSL + `uniform vec3 uAt; out vec2 vUv; out vec2 vP; // screen offset of the picture's centre, and its half size
uniform vec2 uHalf;
void main(){ vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; vec2 s=uRes*.5/uPpt*c; vP=uCam+s; vUv=(s-(uAt.xy-uCam)*uAt.z)/uHalf*.5+.5;
  gl_Position=vec4(c.x,-c.y,.99999,1.); }`;
export const SKY_FS = FRAME_GLSL + FRONT_GLSL + `
in vec2 vUv; in vec2 vP; out vec4 o; uniform sampler2D uSky,uPaper,uWash;
${RUN_GLSL}${NIGHT_GLSL}${RUB_GLSL}void main(){ vec4 s=texture(uSky,vec2(vUv.x,1.-vUv.y)); vec2 A=vUv*vec2(5.2,4.2); vec4 g=texture(uPaper,A), w=texture(uWash,A*.36);
  vec3 col=s.rgb*(1.-(w.r-.5)*.10-(g.g-.5)*.05);
  // Bare paper. The side of the lead has been rubbed over it with a thumb in a few places.
  float thumb=textureLod(uWash,A*vec2(.07,.15)+.4,5.).g;
  vec3 grey=lead(.915+.03*(s.a-.7)-.10*smoothstep(.44,.72,thumb)*(.6+.5*g.g)*smoothstep(.62,.25,vUv.y)), plain=grey; float m=uReveal.z<0.?0.:1.;
  // By night the same sky, drained: what was moonlight is still paler.
  if(uNight.a>0.) grey=drained(col)*(.94-.12*smoothstep(.44,.72,thumb)*g.g);
  vec3 c=mix(grey,col,m);
  if(runs()){ float f=(front(vP,0.,.5)+(g.g-.5)*.5)*.62; m=smoothstep(0.,.07,f); c=soak(grey,col,f,m,w,g); }
  o=vec4(rubOut(c*(1.+(g.r-.5)*mix(.10,.17,m)),plain,vP,m),1.); }`;

const WISP_AT = `uniform vec4 uWisp; uniform float uPar; uniform float uZ; uniform vec2 uAnchor; out vec2 vL; out vec2 vP;
void place(vec2 p){ vL=p; vec2 l=uWisp.xy+p*uWisp.z-uAnchor*(1.-uPar); vP=uCam+(l-uCam*uPar); gl_Position=project(l,uPar); gl_Position.z=uZ; }`;
/** Viskeren is where nobody painted: the wash stops short of a body made of bare paper, and below the knees there is no body yet. */
export const WISP_BODY_VS = FRAME_GLSL + WISP_AT + `uniform vec4 uBox; void main(){ place(mix(uBox.xy,uBox.zw,vec2(gl_VertexID&1,gl_VertexID>>1))); }`;
export const WISP_BODY_FS = FRAME_GLSL + FRONT_GLSL + NIGHT_GLSL + `
in vec2 vL; in vec2 vP; out vec4 o; uniform sampler2D uPaper,uWash,uSky; uniform vec3 uAt; uniform vec2 uHalf; uniform vec4 uSeg[11]; uniform vec2 uRad[11]; uniform vec3 uSheet,uLead; uniform vec2 uFade; uniform vec4 uWisp; uniform float uVeil,uLift;
void main(){ float d=-9.; vec2 side=vec2(0.);
  for(int i=0;i<11;i++){ vec2 p=vL-uSeg[i].xy, b=uSeg[i].zw-uSeg[i].xy; float h=clamp(dot(p,b)/dot(b,b),0.,1.), r=mix(uRad[i].x,uRad[i].y,h); vec2 q=p-b*h; float e=r-length(q);
    float k=clamp(.5+.5*(e-d)/.32,0.,1.); d=mix(d,e,k)+.32*k*(1.-k); side=mix(side,q/r,k); }
  float m=colour(vP,.05); vec4 w=texture(uWash,vL*.055+.3), g=texture(uPaper,vP*.125);
  float drag=texture(uWash,vec2(vL.x*.16+vL.y*.10,vL.y*.03-vL.x*.02)).b;
  float foot=1.-smoothstep(uFade.x,uFade.y,vL.y+(w.g-.5)*1.6+(drag-.5)*2.4);
  float edge=d+.13+(w.g-.5)*.42+(g.g-.5)*.05, in_=smoothstep(-.03,.05,edge);
  // The side turned from the light was hatched, a little, and then left.
  float lee=smoothstep(-.1,.9,-dot(side,uLight)), tone=lee*smoothstep(.35,.7,w.r+.25*lee);
  vec3 c=mix(vec3(.975,.975,.968),uSheet,m)*(1.+(g.r-.5)*.16);
  c=mix(c,mix(vec3(.42,.43,.47),uLead,m),tone*(.10+.62*g.b)*uWisp.w);
  // Where the wash met the bare paper it dried with a dark rim.
  float rim=exp(-pow((edge+.05)/.075,2.))*.26*m*foot*(1.-.5*uVeil);
  // So far off that the air has got into it.
  float a=in_*foot*mix(.86,.72,m)*(1.-.5*uVeil);
  if(uNight.a>0.){ // by night the sky goes through where nobody painted, a shade lighter, and no hill does: the pencil has to carry it
    vec2 s=vP-uCam, u=(s-(uAt.xy-uCam)*uAt.z)/uHalf*.5+.5; vec3 sky=texture(uSky,vec2(u.x,1.-u.y)).rgb; c=mix(mix(drained(sky),sky,m)+.032,mix(drained(uSheet),uSheet,m),uLift)*(1.+(g.r-.5)*.12)*(1.-tone*.16*g.b); a=in_*foot; rim*=.5; }
  o=vec4(c*a,a)+vec4(uLead,1.)*rim*(1.-a); }`;
export const WISP_LINE_VS = FRAME_GLSL + WISP_AT + `in vec2 aAt; in vec2 aRun; in float aPress; out vec3 vPen; void main(){ vPen=vec3(aRun,aPress); place(aAt); }`;
export const WISP_LINE_FS = FRAME_GLSL + FRONT_GLSL + NIGHT_GLSL + `
in vec2 vL; in vec2 vP; in vec3 vPen; out vec4 o; uniform sampler2D uPaper; uniform vec3 uLead; uniform vec2 uFade; uniform vec4 uWisp;
void main(){ float m=colour(vP,.05); vec4 g=texture(uPaper,vP*.17);
  float tooth=smoothstep(.75-vPen.z*.75,1.35-vPen.z*.6,g.g*.7+g.r*.6), foot=1.-smoothstep(uFade.x+.6,uFade.y+1.1,vL.y);
  float a=smoothstep(1.,.35,abs(vPen.x))*vPen.z*(.35+.75*tooth)*foot*uWisp.w; o=vec4(mix(uNight.a>0.?uLead:vec3(.33,.34,.39),uLead,m)*a,a); }`;
/** What it leaves behind: the picture rubbed out with the side of a hand: a pale, soft band where the paper shows through. */
export const TRAIL_VS = FRAME_GLSL + `uniform vec4 uRect; uniform float uPar,uZ; uniform vec2 uAnchor; out vec2 vL;
void main(){ vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1); vec2 w=mix(uRect.xy,uRect.zw,c); vL=w; gl_Position=project(w-uAnchor*(1.-uPar),uPar); gl_Position.z=uZ; }`;
export const TRAIL_FS = FRAME_GLSL + NIGHT_GLSL + `in vec2 vL; uniform sampler2D uWash,uPaper; uniform vec4 uRect; out vec4 o;
void main(){ vec2 q=vec2(vL.x+vL.y*.5,vL.y-vL.x*.10); vec4 w=texture(uWash,vL*vec2(.035,.10)), s=texture(uWash,q*vec2(.03,.42)), g=texture(uPaper,vL*.125);
  vec2 e=min(vL-uRect.xy,uRect.zw-vL); float rub=smoothstep(.0,2.2,e.y+(w.g-.5)*2.6+(s.b-.5)*.5)*smoothstep(0.,4.5,e.x+(w.r-.5)*3.);
  float lead=smoothstep(.02,.5,rub)*(1.-smoothstep(.5,.95,rub))*w.b*.10;
  float a=rub*(.30+.34*w.b); vec3 c=mix(vec3(.985,.975,.945)*(1.+(g.r-.5)*.14),vec3(.50,.50,.55),lead)*ambient(vL,1.); o=vec4(c*a,a); }`;


export const BIRD_VS = FRAME_GLSL + `in vec3 aB; in float aTone; uniform vec4 uBird; uniform float uLift; uniform vec2 uShift; uniform float uPar; uniform float uZ; uniform vec2 uAnchor; out float vTone;
// uBird: x, y, size, facing. aB.z: how far out on a wing, negative on the far one.
void main(){ float w=abs(aB.z); vec2 p=aB.xy; vTone=aTone;
  p+=vec2(aB.z<0.?w*1.0-w*w*.75:w*.10-w*w*.75,-w*(.16+1.15*uLift)-.38*uLift*sin(w*3.14)); p.x*=uBird.w;
  gl_Position=project(uBird.xy+p*uBird.z+uShift-uAnchor*(1.-uPar),uPar); gl_Position.z=uZ; }`;
export const BIRD_FS = FRAME_GLSL + FRONT_GLSL + NIGHT_GLSL + `in float vTone; uniform vec4 uBird; uniform vec3 uInk; uniform float uPar; uniform float uGhost; uniform vec2 uAnchor; out vec4 o;
void main(){ float m=uHours.x>0.?colour(uCam*(1.-uPar)+uBird.xy-uAnchor*(1.-uPar),uPar):colour(uBird.xy,1.); vec3 c=mix(vec3(.985,.98,.965),uInk,vTone); if(uPar<1.) c=mix(uInk,c,.30)*1.15;
  c=inNight(mix(vec3(dot(c,vec3(.33))),c,m),uBird.xy,uPar,m); o=uGhost>0.?vec4(uInk*uGhost,uGhost):vec4(c,1.); if(uHours.x>0.) o*=m; }`;

/** Floating dust: a handful of points, wrapped around the camera. */
export const DUST_VS = FRAME_GLSL + `
in vec4 aMote; out float vA; uniform vec2 uDrift;
void main(){ float par=.7+aMote.z*.7; vec2 span=vec2(38.,26.);
  float k=max(1.,uRes.x/uPpt/42.); // only ever wider than that on the last page
  vec2 p=aMote.xy*span+uDrift*uTime*(.3+.7*aMote.w)*uWind+vec2(0.,sin(uTime*.4+aMote.w*40.)*.5)-uCam*par/k;
  p=(mod(p,span)-span*.5)*k;
  gl_Position=vec4(p*uPpt/(uRes*.5)*vec2(1.,-1.),0.,1.);
  gl_PointSize=uPpt*k*(.04+.08*aMote.w*aMote.z); vA=.35+.35*sin(uTime*.7+aMote.x*50.); }`;
export const DUST_FS = FRAME_GLSL + `
in float vA; out vec4 o; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.2,d)*vA*.7; o=vec4(uLightColor*a,a*.4); }`;
/** Sand and scraps kicked up by feet. x, y, size, life. */
export const PUFF_VS = FRAME_GLSL + `in vec4 aPuff; out float vA; out float vFalls; out vec2 vP; void main(){ gl_Position=project(aPuff.xy,1.); vP=aPuff.xy; gl_PointSize=max(aPuff.z*uPpt,1.); vFalls=step(2.,aPuff.w); vA=aPuff.w-vFalls*2.; }`;
export const PUFF_FS = FRAME_GLSL + FRONT_GLSL + NIGHT_GLSL + `in float vA; in float vFalls; in vec2 vP; uniform vec3 uSand; uniform vec3 uFalls; out vec4 o; // uFalls: what drops of it look like on a faded page
void main(){ float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.15,d)*vA; float m=colour(vP,1.); o=vec4(inNight(mix(mix(vec3(.88),uFalls,vFalls),uSand,m),vP,1.,m)*a,a); }`;

/** One square of the world is one square of the sheet. Strongest where there is something to measure. */
export const GRID_FS = FRAME_GLSL + FRONT_GLSL + `
in vec2 vUv; out vec4 o; uniform vec4 uSpot; uniform sampler2D uPaper;
void main(){ vec2 p=uCam+(vUv-.5)*uRes/uPpt; vec4 g=texture(uPaper,p*.21);
  vec2 q=abs(fract(p+.5)-.5)*uPpt/(uPpt/52.); float l=max(1.-smoothstep(.35,1.45,q.x+(g.g-.5)*.5),1.-smoothstep(.35,1.45,q.y+(g.g-.5)*.5));
  vec2 e=max(abs(p-uSpot.xy)-uSpot.zw,0.); float near=exp(-dot(e,e)*.020);
  float a=l*(.55+.6*g.g)*mix(.16,.62,near)*uGrid; vec3 c=mix(vec3(.30,.33,.40),vec3(.13,.29,.42),.6);
  float veil=.16*uGrid*near; o=vec4(c*a+vec3(.95,.94,.90)*veil*(1.-a),a+veil*(1.-a)); }`;
