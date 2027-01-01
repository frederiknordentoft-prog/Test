import { FRAME_GLSL } from '../core/frame';
import { DEPTH_CODE } from './builder';
import { NIGHT_GLSL } from './night';

/** How far a point is from the feet that woke the colour. Water runs downhill, so below them it is nearer. */
export const FRONT_GLSL = `
// x: left of it everything has its colour for good. y: the present wash stops here. z: right of it nothing has been drawn yet.
uniform vec3 uDone;
bool runs(){ return uReveal.z>=0.&&uReveal.z<1e4; }
float travel(vec2 p,float par){ vec2 q=p-uReveal.xy; q.y*=q.y>0.?.82:1.22; return length(q)+(1.-min(par,1.))*1.3; }
float reach(vec2 p,float par){ return max(uDone.x-p.x,min(uReveal.z-6.-travel(p,par),uDone.y-p.x)); }
/** Cheap 0..1 for things that need no ragged edge of their own. */
float colour(vec2 p,float par){ return uReveal.z<0.?0.:uReveal.z>=1e4?1.:smoothstep(-1.2,1.2,reach(p,par)); }
/** Graphite on grey paper: a value, cool in the darks. */
vec3 lead(float v){ v=clamp(v,0.,1.); return v*mix(vec3(.93,.985,1.15),vec3(1.002,1.,.986),smoothstep(.25,.85,v)); }
/** Pigment that has settled thick somewhere: the local colour, cooled by a little indigo. */
vec3 dye(vec3 c,float k){ return -log(max(c,.02))*.42+mix(vec3(.60,.33,.13),vec3(.95,.52,.22),k); }
`;

/** The colour front. One field for every sheet, so that the wash climbs from one to the next without a tear. k: size of its lobes, 1 on land. */
export const RUN_GLSL = `
float front(vec2 p,float par,float k){ vec4 q=texture(uWash,p*.045*k+.17); return reach(p,par)+(textureLod(uWash,p*.024,2.5).g-.5)*5.+(q.g-.5)*5.2+(q.a-.5)*1.1/k; }
vec3 soak(vec3 grey,vec3 col,float f,float m,vec4 w,vec4 g){
  float x=max(f,0.), rim=exp(-x*5.)*m, tide=exp(-abs(f-1.25-(w.r-.5)*1.5)*7.)*.55*m, fresh=exp(-x*.38)*m;
  // The first of it is lantern light; further out it is whatever the page is made of.
  vec3 ink=mix(dye(col,w.r),vec3(.06,.46,1.30),.70*exp(-uReveal.z*.13))*(.72+.6*g.g), c=mix(grey,col,m)*exp(-ink*(rim*.95+tide*.32+fresh*.08));
  float l=dot(c,vec3(.3,.59,.11));
  c=mix(vec3(l),c,1.+fresh*.16);
  // Wet paper catches the light for a moment.
  c+=vec3(1.,.80,.50)*.30*(1.-.75*l)*exp(-pow((x-1.5)/1.1,2.))*m*smoothstep(.55,.95,l);
  // Clear water runs ahead: the paper goes dark and blue, then the first pigment stains it.
  float halo=smoothstep(-.85,-.03,f+(w.a-.5)*.5)*(1.-m);
  return c*mix(vec3(1.),vec3(.78,.86,.96),halo)*exp(-ink*.26*smoothstep(-.4,0.,f)*(1.-m)*w.g*1.6); }
`;
/** Where nothing has been drawn yet: bare paper, and close to its edge the picture half sketched in strokes. grey: the faded picture, before the dark. */
const RUB_GLSL = `
const vec3 PAGE=vec3(.957,.933,.875);
float rubbed(vec2 p,float edge){ return uDone.z>1e5?0.:smoothstep(-.10,.16,p.x-uDone.z+edge*2.8+.9*sin(p.y*.55+uDone.z*.12)+.3*sin(p.y*2.3)); }
vec3 rubOut(vec3 c,vec3 grey,vec2 p,float m){ if(p.x<uDone.z-3.) return c;
  vec4 q=texture(uWash,p*.11), h=texture(uPaper,p*.125); float k=rubbed(p,(q.g-.5)*.9+(h.g-.5)*.4)*(1.-m); if(k<=0.) return c;
  float x=max(p.x-uDone.z,0.), side=texture(uWash,vec2(p.x*.05+p.y*.035,p.y*.34-p.x*.22)).b, was=1.-clamp(dot(grey,vec3(.3,.59,.11)),0.,1.);
  float left=.95*exp(-x*.24)*smoothstep(.40,.66,side)*mix(.5,was,.45)+(.03+.04*h.b)*was;
  return mix(c,PAGE*(1.+(h.r-.5)*.18)*(1.-left*vec3(1.,.97,.90)),k); }
`;

export const SHEET_VS = FRAME_GLSL + FRONT_GLSL + `
in vec4 aPos; in vec4 aRoot; in vec4 aSkin;
// uLayer: parallax and the offset that makes authored coordinates match the world at the anchor camera.
uniform vec3 uLayer; uniform vec2 uPile; uniform float uSway; uniform float uPush; uniform float uDuck; uniform float uSill;
uniform vec4 uActors[4]; // x, y, vx, half width
uniform vec4 uCast;      // skew, flattening, place in the pile, darkness (0 = not a shadow pass)
uniform vec4 uTurn; uniform vec3 uAt; // a jointed piece: its matrix, and where it is; uAt.z 1 when there is one
out vec2 vW; out vec2 vP; out vec2 vN; out vec3 vCol; out float vD; out vec4 vR; out float vK; flat out vec4 vMat;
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
    float e=uReveal.z<0.?-9.:reach(c,uLayer.x), up=clamp(e/3.5,0.,1.), k=up-1.;
    float rise=1.+2.2*k*k*k+1.2*k*k;
    float a=aRoot.z*uSway*(.35*uWind+uWind*gust*mix(.45,1.,up))+aRoot.w*(1.-rise);
    if(uPush>0.) for(int i=0;i<4;i++){ vec4 A=uActors[i]; float dx=aRoot.x-A.x, q=A.w+.55;
      float near=exp(-dx*dx/(q*q))*step(abs(aRoot.y-A.y),1.6); a+=aRoot.z*near*(sign(dx)*2.6+clamp(A.z*.55,-3.,3.)); }
    float s=sin(a),q=cos(a); mat2 m=mat2(q,s,-s,q);
    w=root+m*r; vN=m*vN;
    if(uDuck>0.){ // the frame nearest the eye keeps to the sides: it sinks away when it would cross the stage
      float sx=abs(c.x-uCam.x)*uPpt/(uRes.x*.5);
      w.y+=7.*(1.-smoothstep(.62,.90,sx));
      for(int i=0;i<4;i++){ vec4 A=uActors[i]; if(A.w>0.) vK=min(vK,mix(.25,1.,smoothstep(1.,3.2,abs(c.x-A.x)-A.w))); }
    }
  }
  if(uAt.z>.5){ mat2 T=mat2(uTurn.xy,uTurn.zw); w=T*w+uAt.xy; vN=T*vN/max(sqrt(abs(determinant(T))),1e-3); order=0.; }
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
uniform vec2 uStream;  // the clock that strips of air run by, and how clear they are
uniform vec2 uTone;    // how dark the darkest and the lightest paint of this layer is while the page is faded
uniform vec4 uActors[4];
uniform vec3 uLayer; uniform vec4 uCast;
uniform float uFree;   // how much of the dark this layer is spared
in vec2 vW; in vec2 vP; in vec2 vN; in vec3 vCol; in float vD; in vec4 vR; in float vK; flat in vec4 vMat; out vec4 o;
const vec3 SHEET=vec3(.957,.933,.875), ACCENT=vec3(.894,.341,.18);
${RUN_GLSL}${NIGHT_GLSL}${RUB_GLSL}void main(){
  int mat=int(vMat.x+.5); float weight=vMat.y, sd=vMat.z;
#ifndef SOLID
  float keep=1.-rubbed(vP,0.)*(1.-colour(vP,1.));
  if(uCast.w>0.){ float m=colour(vP,1.), a=smoothstep(-.03,.03+.02*vK,vD)*uCast.w*mix(.55,1.,m)*exp(-vK*.20)*keep; o=vec4(inNight(mix(vec3(.24,.25,.29),uShade,m),vP,1.,m)*a,a); return; }
  if(mat==2){ float t=vD*.5+.5, a=t*t*(3.-2.*t)*vCol.b*uAlpha*vK*keep, m=colour(vP,uLayer.x); a*=mix(uLayer.x>.99?1.5:1.,1.,m); o=vec4(inNight(mix(vec3(.20,.21,.26),uShade,m),vP,uLayer.x,m)*a,a); return; }
  if(mat==8||mat==9){ float t=clamp(vD*.5+.5,0.,1.), m=colour(vP,uLayer.x); t=t*t*(3.-2.*t);
    if(runs()) m+=(uNight.a>0.?.6:2.2)*exp(-pow((reach(vP,uLayer.x)-2.5)/2.2,2.)); // flares as the colour reaches it
    vec3 c=keep*vCol*t*(mat==8?(uNight.a>0.?.55:.30)*m:((uNight.a>0.?.24:.10)+(uNight.a>0.?.22:.34)*pow(.5+.5*sin(uTime*1.7),2.))*max(1.-m,0.));
    if(uNight.a>0.) c=min(c,1.); c*=uAlpha; o=vec4(c,uNight.a>0.?max(c.r,max(c.g,c.b)):0.); return; } // by night it tints what is light instead of burning it out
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
    float d=vD-vR.w*(1.-body*wide), a=(uNight.a>0.?.55*smoothstep(0.,vR.w,d):clamp(d*uPpt/1.4+.5,0.,1.))*step(.01,body)*smoothstep(0.,.06,vR.x)*(1.-smoothstep(.86,1.,vR.x))*show;
    float m=colour(vP,1.); vec3 c=mix(vec3(dot(vCol,vec3(.33))),vCol,m)*mix(mix(.80,.84,m),1.,smoothstep(-.7,.7,turn))*(.88+.12*smoothstep(0.,.06,d));
    a*=keep; o=vec4(inNight(c,vP,1.,m)*a,a); return; }
#endif
  vec2 sh=vec2(sd*7.3,sd*3.7);
  vec4 g=texture(uPaper,vW*.125+sh), w=texture(uWash,vW*.045+sh);
  float par=uLayer.x, d=vD+(g.g-.5)*.010+(w.a-.5)*.012*step(.12,vD+.1);
  bool torn=mat==12;
  if(torn) d=vD+(w.g-.5)*.30+(g.g-.5)*.09-.04;
#ifdef SOLID
  float a=1.;
#else
  float a=mat==11? smoothstep(-.02,1.25,vD+(w.r-.5)*.5)*(uNight.a>0.?.58:uReveal.z<0.?.30:.62) : clamp(d*uPpt/uSoft+.5,0.,1.);
  a*=uAlpha*vK;
#endif

  // --- the colour front, in the plane of play but drawn by each sheet's own fibres: broad lobes, fingers, feathering.
  bool run=runs(); float f=uReveal.z<0.?-99.:99.;
  if(run) f=front(vP,par,1.)+(g.g-.5)*.12+(w.a-.5)*.3;
  float m=run?smoothstep(0.,.05,f):step(0.,f);

#ifndef SOLID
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
  if(f<.1){ // grey paper and a pencil: first the value, then hatching that follows the form, then the contour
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
  c*=1.+(g.r-.5)*mix(.18+.06*near,.30,m)*(vD>20.?.55:1.);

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
  c=mix(c,mix(uAir.rgb,vec3(dot(uAir.rgb,vec3(.33)))*vec3(.99,1.,1.),1.-m),uAir.w);
  c=1.-(1.-c)*(1.-uLightColor*vec3(1.,.86,.62)*warm*(.05+.45*uAir.w+.05*(1.-min(par,1.))));
  if(uNight.a>0.){ vec2 to; vec3 lit=lamps(vP,par,(w.g-.5)*.34+(g.g-.5)*.12,to), dim=mix(ambient(vP,m),vec3(1.),uFree);
    c*=shone(dim,lit);
#ifndef SOLID
    // Whatever edge is turned towards a lamp catches it, and what is turned up catches the moon.
    float lip=exp(-max(d,0.)/.055)*edge*(brush?0.:hard); vec2 n=normalize(vN+1e-5);
    c+=lip*(lit*.55*(1.-.7*m)*smoothstep(.0,.9,dot(n,normalize(to+1e-5)))+dim*uLightColor*.42*up*near);
#endif
  }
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

export const BIRD_VS = FRAME_GLSL + `in vec3 aB; in float aTone; uniform vec4 uBird; uniform float uLift; uniform vec2 uShift; uniform float uPar; uniform float uZ; uniform vec2 uAnchor; out float vTone;
// uBird: x, y, size, facing. aB.z: how far out on a wing, negative on the far one.
void main(){ float w=abs(aB.z); vec2 p=aB.xy; vTone=aTone;
  p+=vec2(aB.z<0.?w*1.0-w*w*.75:w*.10-w*w*.75,-w*(.16+1.15*uLift)-.38*uLift*sin(w*3.14)); p.x*=uBird.w;
  gl_Position=project(uBird.xy+p*uBird.z+uShift-uAnchor*(1.-uPar),uPar); gl_Position.z=uZ; }`;
export const BIRD_FS = FRAME_GLSL + FRONT_GLSL + NIGHT_GLSL + `in float vTone; uniform vec4 uBird; uniform vec3 uInk; uniform float uPar; uniform float uGhost; out vec4 o;
void main(){ float m=colour(uBird.xy,1.); vec3 c=mix(vec3(.985,.98,.965),uInk,vTone); if(uPar<1.) c=mix(uInk,c,.30)*1.15;
  c=inNight(mix(vec3(dot(c,vec3(.33))),c,m),uBird.xy,uPar,m); o=uGhost>0.?vec4(uInk*uGhost,uGhost):vec4(c,1.); }`;

/** Floating dust: a handful of points, wrapped around the camera. */
export const DUST_VS = FRAME_GLSL + `
in vec4 aMote; out float vA; uniform vec2 uDrift;
void main(){ float par=.7+aMote.z*.7; vec2 span=vec2(38.,26.);
  vec2 p=aMote.xy*span+uDrift*uTime*(.3+.7*aMote.w)*uWind+vec2(0.,sin(uTime*.4+aMote.w*40.)*.5)-uCam*par;
  p=mod(p,span)-span*.5;
  gl_Position=vec4(p*uPpt/(uRes*.5)*vec2(1.,-1.),0.,1.);
  gl_PointSize=uPpt*(.04+.08*aMote.w*aMote.z); vA=.35+.35*sin(uTime*.7+aMote.x*50.); }`;
export const DUST_FS = FRAME_GLSL + `
in float vA; out vec4 o; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.2,d)*vA*.7; o=vec4(uLightColor*a,a*.4); }`;
