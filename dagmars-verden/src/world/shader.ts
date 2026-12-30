import { FRAME_GLSL } from '../core/frame';

/** How far a point is from the feet that woke the colour. Water runs downhill, so below them it is nearer. */
export const FRONT_GLSL = `
bool runs(){ return uReveal.z>=0.&&uReveal.z<1e4; }
float travel(vec2 p,float par){ vec2 q=p-uReveal.xy; q.y*=q.y>0.?.82:1.22; return length(q)+(1.-min(par,1.))*2.2; }
/** Cheap 0..1 for things that need no ragged edge of their own. */
float colour(vec2 p,float par){ return uReveal.z<0.?0.:uReveal.z>=1e4?1.:smoothstep(-1.2,1.2,uReveal.z-travel(p,par)); }
const vec3 F_DARK=vec3(.29,.31,.361), F_MID=vec3(.663,.671,.69), F_LIGHT=vec3(.89,.89,.878);
vec3 faded(float l){ l=clamp(l,0.,1.); l=mix(l,l*l*(3.-2.*l),.7); return l<.5?mix(F_DARK,F_MID,l*2.):mix(F_MID,F_LIGHT,l*2.-1.); }
/** Pigment that has settled thick somewhere: the local colour, cooled by a little indigo. */
vec3 dye(vec3 c,float k){ return -log(max(c,.02))*.42+mix(vec3(.60,.33,.13),vec3(.95,.52,.22),k); }
`;

export const SHEET_VS = FRAME_GLSL + FRONT_GLSL + `
in vec4 aPos; in vec4 aRoot; in vec4 aSkin;
// uLayer: parallax and the offset that makes authored coordinates match the world at the anchor camera.
uniform vec3 uLayer; uniform vec2 uPile; uniform float uSway; uniform float uPush; uniform float uDuck;
uniform vec4 uActors[4]; // x, y, vx, half width
uniform vec4 uCast;      // skew, flattening, place in the pile, darkness (0 = not a shadow pass)
out vec2 vW; out vec2 vP; out vec2 vN; out vec3 vCol; out float vD; out vec4 vR; out float vK; flat out vec3 vMat;
void main(){
  vec2 w=aPos.xy; vW=w; vN=aPos.zw; vR=aRoot; vK=1.;
  int code=int(aSkin.z), mat=code&15; vMat=vec3(float(mat),float(code>>4)*.1,fract(aSkin.z));
  float order=aSkin.w;
  if(mat==10){ float t=aRoot.x; w+=vec2(.12,.30)*sin(t*7.+aRoot.y*40.-uTime*1.3)*sin(3.14159*t); }
  else if(aRoot.z<0.) w.x+=aRoot.z*sin(uTime*.42+vMat.z*6.283);
  else if(aRoot.z+aRoot.w!=0.||uDuck>0.){
    vec2 r=w-aRoot.xy, c=uCam+(aRoot.xy-uLayer.yz-uCam*uLayer.x);
    float gust=.62*sin(uTime*1.05-aRoot.x*.33)+.28*sin(uTime*2.3-aRoot.x*.9)+.1*sin(uTime*5.1+aRoot.x*7.);
    float e=uReveal.z<0.?-9.:uReveal.z-travel(c,uLayer.x), up=clamp(e/3.5,0.,1.), k=up-1.;
    float rise=1.+2.2*k*k*k+1.2*k*k;
    float a=aRoot.z*uSway*(.35*uWind+uWind*gust*mix(.45,1.,up))+aRoot.w*(1.-rise);
    if(uPush>0.) for(int i=0;i<4;i++){ vec4 A=uActors[i]; float dx=aRoot.x-A.x, q=A.w+.55;
      float near=exp(-dx*dx/(q*q))*step(abs(aRoot.y-A.y),1.6); a+=aRoot.z*near*(sign(dx)*2.6+clamp(A.z*.55,-3.,3.)); }
    float s=sin(a),q=cos(a); mat2 m=mat2(q,s,-s,q);
    w=aRoot.xy+m*r; vN=m*vN;
    if(uDuck>0.){ // the frame nearest the eye keeps to the sides: it sinks away when it would cross the stage
      float sx=abs(c.x-uCam.x)*uPpt/(uRes.x*.5);
      w.y+=7.*(1.-smoothstep(.62,.90,sx));
      for(int i=0;i<4;i++){ vec4 A=uActors[i]; if(A.w>0.) vK=min(vK,mix(.25,1.,smoothstep(1.,3.2,abs(c.x-A.x)-A.w))); }
    }
  }
  if(uCast.w>0.){ float h=max(aRoot.y-w.y,0.); vK=h; w=vec2(w.x+h*uCast.x,aRoot.y+h*uCast.y); order=uCast.z; }
  vec2 l=w-uLayer.yz; vP=uCam+(l-uCam*uLayer.x);
  gl_Position=project(l,uLayer.x); gl_Position.z=1.-2.*(uPile.x+order)*uPile.y;
  int c=int(aSkin.y+.5); vCol=vec3(c>>16,(c>>8)&255,c&255)/255.;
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
uniform float uGust;
uniform vec3 uLayer; uniform vec4 uCast;
in vec2 vW; in vec2 vP; in vec2 vN; in vec3 vCol; in float vD; in vec4 vR; in float vK; flat in vec3 vMat; out vec4 o;
const vec3 SHEET=vec3(.957,.933,.875);
void main(){
  int mat=int(vMat.x+.5); float weight=vMat.y, sd=vMat.z;
#ifndef SOLID
  if(uCast.w>0.){ float m=colour(vP,1.), a=smoothstep(-.03,.03+.02*vK,vD)*uCast.w*mix(.55,1.,m)*exp(-vK*.20); o=vec4(mix(vec3(.24,.25,.29),uShade,m)*a,a); return; }
  if(mat==2){ float t=vD*.5+.5, a=t*t*(3.-2.*t)*vCol.b*uAlpha*vK; o=vec4(mix(vec3(.20,.21,.26),uShade,colour(vP,uLayer.x))*a,a); return; }
  if(mat==8||mat==9){ float t=clamp(vD*.5+.5,0.,1.), m=colour(vP,uLayer.x); t=t*t*(3.-2.*t);
    o=vec4(vCol*t*(mat==8?.30*m:(.10+.34*pow(.5+.5*sin(uTime*1.7),2.))*(1.-m)),0.); return; }
  if(mat==10){ // a strip of paper turning over in the wind
    float u=fract(vR.x-uTime*vR.z+vR.y), turn=cos(u*17.+vR.y*50.+uTime*.8), body=smoothstep(0.,.14,u)*(1.-smoothstep(.22,.40,u));
    float d=vD-vR.w*(1.-body*(.36+.64*abs(turn))), a=clamp(d*uPpt/1.4+.5,0.,1.)*step(.01,body)*smoothstep(0.,.06,vR.x)*(1.-smoothstep(.86,1.,vR.x))*uGust;
    float m=colour(vP,1.); vec3 c=mix(vec3(dot(vCol,vec3(.33))),vCol,m)*mix(mix(.80,.84,m),1.,smoothstep(-.7,.7,turn))*(.88+.12*smoothstep(0.,.06,d));
    o=vec4(c*a,a); return; }
#endif
  vec2 sh=vec2(sd*7.3,sd*3.7);
  vec4 g=texture(uPaper,vW*.125+sh), w=texture(uWash,vW*.045+sh);
  float par=uLayer.x, d=vD+(g.g-.5)*.010+(w.a-.5)*.012*step(.12,vD+.1);
  bool torn=mat==12;
  if(torn) d=vD+(w.g-.5)*.30+(g.g-.5)*.09-.04;
#ifdef SOLID
  float a=1.;
#else
  float a=mat==11? smoothstep(-.02,1.25,vD+(w.r-.5)*.5)*(uReveal.z<0.?.30:.62) : clamp(d*uPpt/uSoft+.5,0.,1.);
  a*=uAlpha*vK;
#endif

  // --- the colour front, in the plane of play but drawn by each sheet's own fibres: broad lobes, fingers, feathering.
  bool run=runs(); float f=uReveal.z<0.?-99.:99.;
  float wetEdge=0.;
  if(run){ float n=textureLod(uWash,vP*.024+par*.31,2.5).g;
    f=uReveal.z-travel(vP,par)+(n-.5)*9.+(w.g-.5)*5.2+(w.a-.5)*1.1+(g.g-.5)*.12; }
  float m=run?smoothstep(0.,.05,f):step(0.,f);

#ifndef SOLID
  if(mat==3){ float dry=.9+.25*(w.b-.5); vec3 c=mix(vCol,vCol*1.5+.05,g.g*.35); a*=dry; o=vec4(c*a,a); return; }
  if(mat==7){ a*=.85*m; o=vec4(vCol*a,a); return; }
  if(mat==5){ a*=1.-.9*m; o=vec4(vCol*a,a); return; } // cracks close when the well fills
#endif

  float lum=dot(vCol,vec3(.3,.59,.11)), pool=exp(-max(d,0.)/.13);
  bool blade=mat==6, brush=mat==1;
  vec3 col=vec3(1.), grey=col;
  if(f>-3.){ // transparent pigment on white paper
    float dens=1.+(w.r-.5)*1.0+(.5-g.g)*.30+pool*.42-exp(-abs(d-.42)/.22)*.10;
    col=pow(vCol,vec3(max(dens,.25)))*mix(SHEET,vec3(1.),.75);
    if(brush) col=pow(vCol,vec3(max(dens,.4))); }
  if(f<.1){ // grey laid paper, tone carried by pencil
    float tone=1.-lum, hatch=g.b*smoothstep(.12,.55,tone)+g.a*1.15*smoothstep(.42,.85,tone);
    grey=faded(mix(lum,.72,.06)+(w.r-.5)*.09)*(1.-.62*hatch*(brush?0.:1.))*mix(.58,1.,smoothstep(.02,.34,lum));
    float at=torn?.30:.13;
    float line=exp(-pow((d-at-(w.a-.5)*.05)*uPpt/(1.2+.8*weight),2.))*smoothstep(.15,.55,w.a+g.g*.4)*.50*min(weight,1.)*(1.-min(uAir.w*1.6,.8));
    grey*=1.-line*step(vD,20.);
    if(brush) grey=faded(lum*.75)*.82; }
#ifndef SOLID
  if(brush){ float dry=smoothstep(.22,.62,texture(uWash,vW*vec2(.10,.34)+sh).b+.16+.25*(g.g-.5)); a*=mix(.55*smoothstep(.2,.6,g.g+.25),.8*dry,m); }
#endif
  vec3 c=mix(grey,col,m);
  if(run&&f>-3.&&f<14.){
    float x=max(f,0.), rim=exp(-x*5.)*m, tide=exp(-abs(f-1.25-(w.r-.5)*1.5)*7.)*.55*m, fresh=exp(-x*.38)*m;
    vec3 ink=dye(col,w.r)*(.72+.6*g.g);
    c*=exp(-ink*(rim*.95+tide*.32+fresh*.08));
    c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.+fresh*.16);
    // Clear water runs ahead: the paper goes dark and blue, then the first pigment stains it.
    float halo=smoothstep(-1.35,-.05,f+(w.a-.5)*.9)*(1.-m);
    c*=mix(vec3(1.),vec3(.76,.85,.96),halo)*exp(-ink*.26*smoothstep(-.5,0.,f)*(1.-m)*w.g*1.6);
  }
#ifndef SOLID
  if(mat==4){ // the colour well: a dry, chalky cake that becomes a living spring
    vec2 q=(vW-vR.xy)*vec2(1.,3.4); float r=length(q);
    float swirl=textureLod(uWash,vW*.16+vec2(uTime*.021,-uTime*.034),1.).r-.5, ring=sin(r*5.2-uTime*2.1+swirl*7.);
    vec3 dry=vCol*(.80+.2*g.g)*(.90+.24*w.r), wet=pow(vCol,vec3(.70-.25*swirl))*(1.04+.10*ring*smoothstep(2.6,.4,r));
    wet+=vec3(1.,.72,.50)*smoothstep(.80,1.,ring+swirl*.9)*.30*smoothstep(2.4,.8,r);
    c=mix(dry,wet,m); }
#endif
  c*=1.+(g.r-.5)*mix(.40,.30,m)*(vD>20.?.55:1.);

#ifndef SOLID
  // Cut edge: the paper core shows where the sheet faces the light, and falls into shade where it turns away.
  // On strips |vN| runs from 1 at the edge to 0 on the spine, which gives their half-width and a folded midrib.
  float face=dot(normalize(vN+1e-5),uLight), spine=length(vN), edge=step(vD,20.);
  float half_=blade? vD/max(1.-spine,.04) : 9.;
  float up=smoothstep(.05,.8,face), down=smoothstep(.0,.7,-face), hard=min(weight,1.);
  float ed=torn? .05+.20*w.b : min(uThick*mix(.40,.95,up)*(.22+1.45*smoothstep(.25,.78,w.r))*mix(.6,1.,hard),half_*.42);
  float rim=(1.-smoothstep(ed-1.1/uPpt,ed+1.1/uPpt,d))*edge*(torn?.55+.45*g.g:brush?0.:1.);
  vec3 core=mix(vec3(.95,.95,.945),SHEET*1.09*uLightColor,m);
  vec3 lit=mix(c*1.28+.05,core,(.35+.5*smoothstep(.15,.6,lum))*mix(.8,1.,m));
  if(torn) lit=mix(core,c,.25*(1.-up));
  c=mix(c,lit,rim*(torn?mix(.45,1.,up):up)*hard);
  c*=mix(vec3(1.),mix(vec3(.70),vec3(.60,.66,.80),m),rim*down*(torn?.25:1.)*mix(.35,1.,hard));
  if(blade){ c*=.92+.15*smoothstep(-.35,.35,face*spine);
    c+=col*uLightColor*m*.16*(1.-smoothstep(.05,.30,half_))*smoothstep(-.5,.9,face); } // low sun through thin leaves
  // The sheet curls a little towards its edge.
  if(!brush) c*=1.+face*.12*exp(-max(d,0.)/(uThick*4.5))*edge*min(1.,hard*2.+.2);
#endif
  vec2 s=(vP-uCam-uSun.xy)*vec2(.055,.080); float warm=uSun.z*exp(-dot(s,s))*m;
  c=mix(c,mix(uAir.rgb,vec3(dot(uAir.rgb,vec3(.33)))*vec3(.99,1.,1.),1.-m),uAir.w);
  c=1.-(1.-c)*(1.-uLightColor*vec3(1.,.86,.62)*warm*(.05+.45*uAir.w+.05*(1.-min(par,1.))));
  o=vec4(c*a,a);
}`;

/** The sky, painted wet in wet once per page: rgb the restored wash, a the tone the pencil sees. */
export const SKY_BAKE_FS = `in vec2 vUv; out vec4 o; uniform sampler2D uWash;
uniform vec3 uTop,uMid,uLow,uSunC,uBand; uniform vec4 uSunAt; uniform float uHor; uniform vec4 uCloud; // how much, how streaky, drift, dark undersides
float n(vec2 p,float l){ return textureLod(uWash,p,l).g; }
void main(){ vec2 u=vUv; vec2 q=(u-.5)*vec2(1.25,1.);
  vec2 warp=(vec2(textureLod(uWash,u*.30+.13,3.).r,textureLod(uWash,u*.33+.61,3.).r)-.5);
  vec2 p=vec2(q.x*uCloud.y,q.y)+warp*vec2(.22,.10)+vec2(uCloud.z,0.);
  float big=n(p*vec2(.42,1.05)+.2,3.)*.55+n(p*vec2(.9,2.3)+.57,2.)*.30+n(p*vec2(2.1,4.6)+.31,1.)*.15;
  float open=smoothstep(uCloud.x-.16,uCloud.x+.14,big); // 1 where the blue wash was laid, 0 where the paper stayed bare
  float t=smoothstep(.16,1.,(u.y+warp.y*.30)/uHor);
  vec3 blue=mix(uTop,uMid,smoothstep(.0,.62,t));
  float dens=(1.-smoothstep(.30,.98,t))*mix(.18,1.15,open)+.32*exp(-pow((big-uCloud.x)*13.,2.))*(1.-t);
  vec3 paper=vec3(.985,.965,.915);
  vec3 c=paper*pow(blue,vec3(dens));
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
void main(){ vec4 s=texture(uSky,vec2(vUv.x,1.-vUv.y)); vec2 A=vUv*vec2(5.2,4.2); vec4 g=texture(uPaper,A), w=texture(uWash,A*.36);
  vec3 col=s.rgb*(1.-(w.r-.5)*.10-(g.g-.5)*.05);
  float hatch=g.b*.16*smoothstep(.95,.60,s.a);
  vec3 grey=faded(.66+.30*s.a+(w.r-.5)*.08)*(1.-hatch);
  float m=uReveal.z<0.?0.:1.;
  if(runs()){ float n=textureLod(uWash,vP*.024+.006,2.5).g, f=uReveal.z-travel(vP,.0)+(n-.5)*11.+(w.g-.5)*3.;
    // Wet in wet: no edge anywhere, only a cool bloom running ahead.
    m=smoothstep(-1.6,3.4,f); col*=mix(vec3(.80,.90,1.),vec3(1.),smoothstep(0.,5.5,f)); grey*=mix(vec3(1.),vec3(.86,.92,.99),smoothstep(-3.6,-.4,f)); }
  o=vec4(mix(grey,col,m)*(1.+(g.r-.5)*.17),1.); }`;

/** Viskeren: a tall veiled figure with a bowed head. Two stances, blended point by point: standing, and turned to go. */
export const WISP_VS = FRAME_GLSL + `
in vec2 aUV; in vec3 aFront; in vec3 aAway; uniform vec4 uWisp; uniform float uTurn; uniform float uPar; uniform float uZ; uniform vec2 uAnchor;
out vec2 vU; out vec2 vP; out float vHalf;
void main(){ vec3 e=mix(aFront,aAway,uTurn); float h=1.-aUV.y;
  float mid=(e.x+e.y)*.5, half_=(e.y-e.x)*.5+.55; float x=mid+half_*aUV.x;
  float step_=uWisp.w*uTime; // a slow, heavy gait; standing, it only breathes
  x+=h*h*.22*sin(uTime*.31+aUV.y*1.6)+uTurn*(.16*sin(step_)*(1.-h)+aUV.y*.35); float y=-e.z*(1.+.006*sin(uTime*.6))-uTurn*.14*abs(sin(step_));
  x+=.12*h*h*sin(aUV.x*5.+uTime*.5+step_);
  vec2 w=uWisp.xy+vec2(x,y)*uWisp.z; vU=aUV; vHalf=half_;
  vec2 l=w-uAnchor*(1.-uPar); vP=uCam+(l-uCam*uPar); gl_Position=project(l,uPar); gl_Position.z=uZ; }`;
export const WISP_FS = FRAME_GLSL + FRONT_GLSL + `
in vec2 vU; in vec2 vP; in float vHalf; out vec4 o; uniform sampler2D uPaper,uWash; uniform float uTurn; uniform vec3 uVeil,uFold; uniform float uFoot;
void main(){ float m=colour(vP,.05); vec4 w=texture(uWash,vU*vec2(.10,.30)+.3), g=texture(uPaper,vP*.11);
  float d=(1.-abs(vU.x))*vHalf, foot=smoothstep(1.,uFoot,vU.y), top=smoothstep(0.,.06,vU.y);
  float a=smoothstep(.10,.80,d+(w.g-.5)*.35)*top*mix(.10,1.,foot);
  // Folds hang from the shoulders and open downwards; the hood is hollow and empty.
  float v=vU.y, k=vU.x+.10*sin(v*4.+uTime*.2), fold=0.;
  fold+=smoothstep(.16,0.,abs(k-.10-.26*v))+.8*smoothstep(.13,0.,abs(k+.42-.10*v))+.7*smoothstep(.12,0.,abs(k-.60-.08*v));
  fold*=smoothstep(.24,.50,v)*(1.-smoothstep(.75,1.,v));
  vec2 hd=(vec2(vU.x*vHalf,(v-.150)*15.)-vec2(mix(-1.25,.62,uTurn),0.))/vec2(.62,1.05); float hood=exp(-dot(hd,hd)*1.3)*(1.-uTurn*.6);
  float lee=smoothstep(-.1,1.,vU.x);
  float dark=fold*.30+hood*.55+lee*.42+.10*v;
  vec3 c=mix(mix(vec3(.945,.945,.94),vec3(.80,.81,.83),dark),mix(uVeil,uFold,dark),m);
  a*=.93; o=vec4(c*(1.+(g.r-.5)*.10)*a,a); }`;
/** What it leaves behind: paper with nothing on it. */
export const TRAIL_VS = FRAME_GLSL + `uniform vec4 uRect; uniform float uPar,uZ; uniform vec2 uAnchor; out vec2 vL; out vec2 vS;
void main(){ vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1); vec2 w=mix(uRect.xy,uRect.zw,c); vL=w; vS=c; gl_Position=project(w-uAnchor*(1.-uPar),uPar); gl_Position.z=uZ; }`;
export const TRAIL_FS = FRAME_GLSL + `in vec2 vL; in vec2 vS; uniform sampler2D uWash; uniform vec4 uRect; out vec4 o;
void main(){ vec4 w=texture(uWash,vL*vec2(.035,.10)); vec2 e=min(vL-uRect.xy,uRect.zw-vL);
  float a=smoothstep(.1,.9,e.y+(w.g-.5)*1.1)*smoothstep(0.,1.6,e.x+(w.g-.5)*1.2)*(.80+.2*w.b); o=vec4(vec3(.985,.975,.945)*a,a); }`;

/** The long shadow an animal throws: its box, laid down along the sand. */
export const LONG_VS = FRAME_GLSL + `uniform vec4 uBox; uniform vec4 uCast; uniform float uZ; uniform float uSlope; out vec2 vL;
void main(){ vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1); float H=uBox.w, W=uBox.z; vec2 l=vec2(mix(-W*.8,W*.8+H*uCast.x*1.1,c.x),mix(-.1,H*uCast.y*1.15+.12,c.y)); vL=l;
  gl_Position=project(uBox.xy+vec2(l.x,l.y+uSlope*l.x),1.); gl_Position.z=uZ; }`;
export const LONG_FS = FRAME_GLSL + FRONT_GLSL + `in vec2 vL; uniform vec4 uBox; uniform vec4 uCast; uniform vec3 uShade; out vec4 o;
void main(){ float h=max(vL.y,0.)/uCast.y, x=vL.x-h*uCast.x, H=uBox.w, W=uBox.z*.5;
  vec2 b=vec2(x/(W*.92),(h-H*.62)/(H*.44)); float body=1.-smoothstep(.45,1.15,length(b));
  float legs=(1.-smoothstep(W*.45,W*.95,abs(x)))*(1.-smoothstep(H*.35,H*.62,h))*.75;
  float a=max(body,legs)*uCast.w*exp(-h*.10)*smoothstep(-.1,.05,vL.y); o=vec4(mix(vec3(.24,.25,.29),uShade,colour(uBox.xy,1.))*a,a); }`;

export const BIRD_VS = FRAME_GLSL + `in vec3 aB; in float aTone; uniform vec4 uBird; uniform float uLift; uniform vec2 uShift; uniform float uPar; uniform float uZ; uniform vec2 uAnchor; out float vTone;
// uBird: x, y, size, facing. aB.z: how far out on a wing, negative on the far one.
void main(){ float w=abs(aB.z); vec2 p=aB.xy; vTone=aTone;
  p+=vec2(aB.z<0.?w*1.0-w*w*.75:w*.10-w*w*.75,-w*(.16+1.15*uLift)-.38*uLift*sin(w*3.14)); p.x*=uBird.w;
  gl_Position=project(uBird.xy+p*uBird.z+uShift-uAnchor*(1.-uPar),uPar); gl_Position.z=uZ; }`;
export const BIRD_FS = FRAME_GLSL + FRONT_GLSL + `in float vTone; uniform vec4 uBird; uniform vec3 uInk; uniform float uPar; uniform float uGhost; out vec4 o;
void main(){ float m=colour(uBird.xy,1.); vec3 c=mix(vec3(.985,.98,.965),uInk,vTone); if(uPar<1.) c=mix(uInk,c,.30)*1.15;
  c=mix(vec3(dot(c,vec3(.33))),c,m); o=uGhost>0.?vec4(uInk*uGhost,uGhost):vec4(c,1.); }`;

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
/** Sand and scraps kicked up by feet. x, y, size, life. */
export const PUFF_VS = FRAME_GLSL + `in vec4 aPuff; out float vA; out vec2 vP; void main(){ gl_Position=project(aPuff.xy,1.); vP=aPuff.xy; gl_PointSize=max(aPuff.z*uPpt,1.); vA=aPuff.w; }`;
export const PUFF_FS = FRAME_GLSL + FRONT_GLSL + `in float vA; in vec2 vP; uniform vec3 uSand; out vec4 o;
void main(){ float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.15,d)*vA; o=vec4(mix(vec3(.88),uSand,colour(vP,1.))*a,a); }`;

/** One square of the world is one square of the sheet. Strongest where there is something to measure. */
export const GRID_FS = FRAME_GLSL + FRONT_GLSL + `
in vec2 vUv; out vec4 o; uniform vec4 uSpot; uniform sampler2D uPaper;
void main(){ vec2 p=uCam+(vUv-.5)*uRes/uPpt; vec4 g=texture(uPaper,p*.21);
  vec2 q=abs(fract(p+.5)-.5)*uPpt/(uPpt/52.); float l=max(1.-smoothstep(.35,1.45,q.x+(g.g-.5)*.5),1.-smoothstep(.35,1.45,q.y+(g.g-.5)*.5));
  vec2 e=max(abs(p-uSpot.xy)-uSpot.zw,0.); float near=exp(-dot(e,e)*.020);
  float a=l*(.55+.6*g.g)*mix(.16,.62,near)*uGrid; vec3 c=mix(vec3(.30,.33,.40),vec3(.13,.29,.42),.6);
  float veil=.16*uGrid*near; o=vec4(c*a+vec3(.95,.94,.90)*veil*(1.-a),a+veil*(1.-a)); }`;
