// The creature as cut paper: one vertex shader, and one fragment shader per layer it is made of.
import { FRAME_GLSL } from '../core/frame';
import { PAPER, type RGB } from '../core/palette';
import { GRAIN_TILE } from '../ink/grain';
import { FLOOR, HOLES } from './footing';
import { DROPS } from './liquid';

/** The form texture stores the signed distance in red as (sd + FORM_LOW) / FORM_SPAN. */
export const FORM_LOW = 0.3, FORM_SPAN = 1.2;
/** Lights that reach one creature, its own among them. */
export const LAMPS = 4;
const v3 = (c: RGB) => `vec3(${c.map((x) => x.toFixed(4)).join(',')})`;

const COMMON = `
uniform sampler2D uForm; uniform sampler2D uInk; uniform sampler2D uMat; uniform sampler2D uGrain;
uniform vec4 uRect;   // where the baked ink lies on the sheet: x, y, and sheet -> texture scale
uniform vec3 uFill; uniform float uHand; uniform float uSeed; uniform float uPx; // uPx: device px per tern of this creature
uniform vec3 uBase; uniform float uLoose; // a point of the ground line it stands on and its slope; 1: the ground hides nothing, -1: it has fallen into the hole, or stands in water, and the bank is in front of whatever goes into it
uniform float uWash; // 0..1: how much of the page's colour has run into the paper
uniform float uLine; // 1: it is all line and no body: the ink and a wider edge of paper have to carry the colour
uniform float uCold; // 0..1: it stands out in the grey world and takes its light
const vec3 PAPER=${v3(PAPER)};
const float EDGE=0.115; const int FLOOR=${FLOOR};
uniform vec2 uSpan; uniform vec2 uFloor[FLOOR]; uniform vec4 uHole[${HOLES}]; uniform int uHoles; // the ground under it: first x and step, heights and how far from a wall they are, 0..1, and the holes in it, from x to x and the heights of their edges
uniform float uTouch; // 1: on its feet, 0: in the air
uniform float uDark; uniform vec4 uLamp[${LAMPS}]; uniform vec3 uHue[${LAMPS}]; // how much of the night there is, and the lights in it: x, y, reach, strength
#define MOONLIT mix(vec3(.64,.67,.80),vec3(.57,.63,.88),uWash) // what the night leaves of white paper that somebody is made of: more than of the ground, and as grey as that is until the colour comes
/** What falls on a point of the paper that is turned towards n. edge: the same for the very rim of it. */
vec3 lamps(vec2 w,vec2 n,out vec3 edge){ vec3 s=vec3(0.); edge=s; for(int i=0;i<${LAMPS};i++){ vec4 L=uLamp[i]; if(L.w<=0.) continue; vec2 e=L.xy-w; float d=length(e), q=L.w*(1.-smoothstep(.12,1.06,d/L.z)), t=dot(n,e/max(d,.05)); s+=uHue[i]*q*(.55+.85*smoothstep(-.35,.55,t)); edge+=uHue[i]*q*smoothstep(.02,.6,t); } return s; }
vec4 form(vec2 s){ return texture(uForm,s/vec2(16.,12.)); }
float dist(vec4 f){ return f.r*${FORM_SPAN.toFixed(3)}-${FORM_LOW.toFixed(3)}; }
vec2 inkUv(vec2 s){ return vec2((s.x-uRect.x)*uRect.z,1.-(s.y-uRect.y)*uRect.w); }
vec4 grain(vec2 p){ return texture(uGrain,p/${GRAIN_TILE.toFixed(1)}); }
// The hand that cut it was good, not perfect.
// Out in the world, less of the bare paper is left around it than on the sheet.
float cutAt(vec2 s,float sd){ return sd+EDGE-(.05-.05*uLine)*uWash-.04*uCold+(grain(s*.6+uSeed).b-.5)*.035+(grain(s*1.7+uSeed).a-.5)*.012; }
/** Height of the ground at x, and in y how far it is from a wall, 0..1. Over a hole it is very far down, and no height is carried across one. */
vec2 floorAt(float x){ float u=clamp((x-uSpan.x)/uSpan.y,0.,float(FLOOR)-1.001); int i=int(u); float l=uSpan.x+float(i)*uSpan.y, r=l+uSpan.y; vec2 a=uFloor[i], b=uFloor[i+1];
  for(int k=0;k<uHoles;k++){ vec4 h=uHole[k]; if(x>h.x&&x<h.y) return vec2(1e3,1.); if(h.y<=x&&h.y>l){ l=h.y; a.x=h.w; } if(h.x>=x&&h.x<r){ r=h.x; b.x=h.z; } }
  return mix(a,b,clamp((x-l)/max(r-l,1e-4),0.,1.)); }
/** What the hand rubs out goes in crumbs, and what comes back closes up the same way. */
float kept(vec2 s,float gone){ if(gone<=0.) return 1.; float at=.28+.44*(grain(s*1.6+uSeed).b*.6+grain(s*3.1).a*.4); return 1.-smoothstep(at-.03,at+.03,gone); }
/** Height of the ground line it stands on, carried on past its feet. */
float base(float x){ return uBase.y+(x-uBase.x)*uBase.z; }
/** How much of its own floor the ground at x is, 0..1. A ledge beside it, or a wall, neither hides nor darkens it. */
float own(vec2 g,float x){ return uTouch*smoothstep(0.,.4,g.y)*(1.-smoothstep(.2,.7,abs(g.x-base(x)))); }
/** What stands on the ground is pressed a little into it, and what falls into a hole falls behind its edge. */
float sunk(vec2 w){ if(uLoose>.5) return 1.; vec2 g=floorAt(w.x); float a=1.-smoothstep(.055,.055+1.3/uPx,w.y-g.x-.05*(texture(uGrain,vec2(w.x*.06,.37)).b-.5)); return uLoose<-.5?a:mix(1.,a,own(g,w.x)); }
`;

export const SKIN_VS = FRAME_GLSL + `
in vec2 aPos; in vec2 aSheet; in vec2 aAxis; in float aLift;
uniform vec4 uCast;   // offset of this layer, and more offset per tern that the paper is lifted
out vec2 vS; out vec2 vAx; out float vZ; out float vGone; out vec2 vW; // below 0 aLift says how much of this spot is gone
void main(){ vS=aSheet; vAx=aAxis; vZ=max(aLift,0.); vGone=max(-aLift,0.); vW=aPos+uCast.xy+uCast.zw*vZ; gl_Position=project(vW,1.); }`;

const IN = `in vec2 vS; in vec2 vAx; in float vZ; in float vGone; in vec2 vW; out vec4 o;`;

/** Soft shadow on whatever lies behind: the near ground takes it, the sea and the sky are too far away. */
export const SHADOW_FS = FRAME_GLSL + COMMON + IN + `uniform vec4 uShade; uniform float uPaper;
void main(){ float sd=dist(form(vS)), blur=.10+.50*vZ, a=smoothstep(-.19,-.19+.22+blur*.6,sd+.02)*uShade.a*(1.+.5*min(vZ*3.,1.))/(1.+.55*vZ)*uPaper*sunk(vW);
  a*=(1.-smoothstep(.1,.5,vGone))*(uLoose>.5?1.:mix(1.,.22,smoothstep(.2,2.4,base(vW.x)-vW.y))); o=vec4(uShade.rgb*a,a); }`;

/** The same shape laid over the ground, away from the sun. */
export const CAST_VS = FRAME_GLSL + COMMON + `in vec2 aPos; in vec2 aSheet; in vec2 aAxis; in float aLift; uniform vec2 uThrow; // skew and flattening
out vec2 vS; out vec2 vW; out float vH; out float vGone;
void main(){ vS=aSheet; vGone=max(-aLift,0.); vH=max(base(aPos.x)-aPos.y,0.); float x=aPos.x+vH*uThrow.x; vec2 g=floorAt(x);
  vW=vec2(x,(abs(g.x-base(x))<1.5?g.x:base(x))+.05+vH*uThrow.y); gl_Position=project(vW,1.); gl_Position.z=-.999; }`;
export const CAST_FS = FRAME_GLSL + COMMON + `in vec2 vS; in vec2 vW; in float vH; in float vGone; out vec4 o; uniform vec4 uShade; uniform float uPaper;
void main(){ vec2 g=floorAt(vW.x); float sd=dist(form(vS)), a=(1.-smoothstep(.1,.5,vGone))*smoothstep(-.13,-.07+.035*vH,sd)*exp(-vH*.17)*(1.-smoothstep(.8,1.6,abs(g.x-base(vW.x))))*smoothstep(0.,1.,g.y);
  if(a<.03) discard; a*=uShade.a*uPaper*(1.+.35*(grain(vW*vec2(.7,1.6)).b-.5)); o=vec4(uShade.rgb*a,a); }`;

/** The thickness of the paper, seen where it turns away from the light. */
export const SIDE_FS = FRAME_GLSL + COMMON + IN + `uniform float uPaper;
void main(){ float sd=dist(form(vS)), a=clamp(cutAt(vS,sd)*uPx+.5,0.,1.)*uPaper*sunk(vW)*kept(vS,vGone); vec3 c=uFill*mix(1.,.86,uCold)*mix(mix(vec3(.60,.62,.70),uLightColor*.80,.25),vec3(.46,.55,.68),uWash)*(.94+.12*grain(vS*2.).r); if(uDark>0.){ vec3 e; c*=mix(vec3(1.),MOONLIT*.8+.7*lamps(vW,vec2(0.),e),uDark); } o=vec4(c*a,a); }`;

/** Everything one sees of the paper and the ink on it. Two programs: the whole body, and once more around each eye with the eye alive. */
export const skinFs = (eye: boolean) => FRAME_GLSL + COMMON + IN + `
uniform float uPaper;  // 0: only the ink exists, the sheet is still the paper. 1: cut out.
uniform vec3 uSweep;   // how far the cut has come round the body, and its centre
uniform vec2 uGleam;   // a sheen that runs over the ink while it dries: 0..1, and the reach of the body
uniform float uFlat; uniform float uTurn; uniform vec4 uHas;
uniform vec3 uBody;    // the middle of the body in the world and its reach
uniform vec3 uWet;     // how much of the paper is gone, how wet the ink is, and how much of it is left
uniform vec3 uPigA; uniform vec3 uPigB; // two of the page's own pigments: what white paper looks like through them
uniform vec4 uBleed;   // how high the first has climbed, which way the second came from, and how far it got
uniform vec4 uFoot;    // the drawing on the sheet: its middle, the line it stands on, half its width, its height
uniform vec3 uFace;    // around the eyes the paper stays dry
uniform float uGlow;   // how bright what is drawn with glow ink burns right now
uniform float uKept;   // 0..1: it stays ink on paper all the same, for in the dark the light it throws is the bright thing. Less so behind water
uniform float uRub;    // what goes: 1 white under the hand, 0 comes back as ink
uniform vec3 uLineInk; uniform float uTwine;   // 0..1: winds round a thread
uniform sampler2D uOwn; uniform float uOwned; // where she has painted herself
${eye ? `uniform vec4 uEye;     // x, y, r on the sheet, lid 0..1
uniform vec2 uOther;   // the eye next to it, which draws its own half
uniform vec4 uPupil;   // x, y, r of the dark part, 1 if it sits inside a drawn ring
uniform vec3 uRim;     // half width and height of the eye, and how square it is: 2 = an ellipse
uniform vec4 uGaze;    // where it looks (world axes, -1..1), how wide, and how much it looks at you
` : ''}
vec2 toWorld(vec2 g){ return g.x*vAx+g.y*vec2(-vAx.y,vAx.x)*uHand; }
vec2 toSheet(vec2 w){ return vec2(dot(w,vAx),dot(w,vec2(-vAx.y,vAx.x))*uHand)/max(dot(vAx,vAx),.05); }
void main(){
  vec4 F=form(vS); float sd=dist(F), edge=cutAt(vS,sd);
  float cut=1.; if(uSweep.x<1.12){ vec2 q=vS-uSweep.yz; float a=fract(atan(q.y,q.x)/6.2831853+.32); cut=smoothstep(uSweep.x,uSweep.x-.10,a); }
  vec4 g=grain(vS), g2=grain(vS*2.7+3.); float texel=uRect.z*float(textureSize(uInk,0).x);
  vec2 at=vS; float mask=1.;
${eye ? `
  // The drawing itself looks: what is dark in the eye glides towards what it sees, and the paper around it gives way.
  vec2 q=vS-uEye.xy; float r=uEye.z, ring=uPupil.w, R=r*(ring>.5?1.3:2.15), d=length(q); if(d>R||dot(q,q)>dot(vS-uOther,vS-uOther)) discard;
  mask=1.-smoothstep(R*.90,R,d);
  float wide=uGaze.z*(ring>.5?.07:.20)+uGaze.w*(ring>.5?.05:.17);
  vec2 look=toSheet(uGaze.xy), go=look*r*(ring>.5?.34*clamp((1.-uPupil.z/r)*1.5,.25,1.):.40);
  if(ring>.5) go+=(uEye.xy-uPupil.xy)*(.45+.45*uGaze.w);
  if(ring>.5){ float near=length(vS-uPupil.xy-go), in_=1.-smoothstep(uPupil.z*1.05,max(r*.86,uPupil.z*1.35),near); at-=go*in_; at=uPupil.xy+(at-uPupil.xy)*mix(1.,1.-uGaze.z*.13-uGaze.w*.17,in_); at=mix(at,uEye.xy+(at-uEye.xy)*(1.-wide),1.-smoothstep(r*.98,R*.92,d)); }
  else { float k=1.-smoothstep(r*1.25,R*.94,length(q-go*.5)); at-=go*k; at=mix(at,uEye.xy+(at-uEye.xy)*(1.-wide),k); }
` : ''}
  vec4 ink=texture(uInk,inkUv(at));
  // The colour climbs from the feet, and what she has painted herself stays hers.
  float up=(uFoot.y-vS.y)/uFoot.w, tall=clamp((base(vW.x)-vW.y)/(1.7*uBody.z),0.,1.), tide=uWash*1.35-clamp(up,0.,1.)-.30*(g.b-.2), wash=smoothstep(0.,.07,tide)*step(.001,uWash);
  // What it is drawn with has rubbed off on the paper between the lines: how much of each lies near here.
  vec4 mt=vec4(0.), rub=vec4(0.); bool mats=uHas.x+uHas.y+uHas.z+uHas.w>0.;
  if(mats){ mt=texture(uMat,inkUv(at))*uHas; rub=(.5*textureLod(uMat,inkUv(vS),log2(.45*texel))+.5*textureLod(uMat,inkUv(vS),log2(1.1*texel)))*uHas; }
  // Under chalk the blue sheet gives way to white paper as the colour comes, or every pigment would turn green on it.
  vec3 paper=mix(uFill,PAPER,.85*wash*uHas.x)*(1.+(g.b-.5)*.05)*(1.-.05*smoothstep(.45,1.,g.g));
  paper*=1.-.10*(grain(vS-.012).r-grain(vS+vec2(.012)).r)*2.;
  paper*=mix(vec3(1.),vec3(.89,.912,.95),uCold);
  if(mats){ float tooth=smoothstep(.62,.30,g.r*.6+.4*g2.r);
    paper*=1.-uHas.y*(1.-.35*wash)*(.10+.5*min(rub.y,.6))*(.35+.8*tooth)*mix(vec3(1.,.95,.86),vec3(.62,.78,.62),wash);
    paper=mix(paper,vec3(.97,.965,.94),rub.x*.55*smoothstep(.50,.72,g2.r*.6+.4*g.r)); }
  vec2 n=toWorld((F.gb-.5)*2.); float l=dot(n,uLight), body=F.a;
  // The light of the whole scene: the side towards the sun, the side towards the sky, and what the well throws up from below.
  vec3 tone=uLightColor/dot(uLightColor,vec3(.333)); tone*=tone; tone*=tone;
  float sun=smoothstep(-.75,.75,.55*l+.8*dot(vW-uBody.xy,uLight)/uBody.z);
  float open=0., rings=0.; vec3 tint=vec3(0.), clean=paper;
  if(wash>0.){
    vec4 w1=grain(vS*.55+uSeed*1.7), w2=grain(vS*1.25+uSeed*2.9+2.1); float fine=grain(vS*.9+uSeed).a-.5, slow=(w1.b-.5)*.9+(w2.b-.5)*.45, near=textureLod(uInk,inkUv(vS),log2(.17*texel)).a;
    // Two wet fronts, in tern inside each edge. The first rises from the feet, the second comes from somewhere else.
    vec2 mid=vec2(uFoot.x,uFoot.y-.5*uFoot.w), half_=vec2(uFoot.z,.5*uFoot.w);
    float e1=(uBleed.x-up)*uFoot.w+slow*(.35+.28*uFoot.w)+fine*.10, e2=(dot((vS-mid)/half_,uBleed.yz)-uBleed.w)*min(half_.x,half_.y)*1.1-slow*(.30+.22*uFoot.w)-(w2.a-.5)*.10;
    // What is left where a front stopped and dried: a hard dark edge outside, and paler paper behind it.
    float k1=smoothstep(-.012,.035,e1)*(.40+.50*smoothstep(.0,1.5,e1)+.62*exp(-max(e1,0.)*15.)), k2=smoothstep(-.012,.035,e2)*(.42+.40*smoothstep(0.,1.4,e2)+.55*exp(-max(e2,0.)*15.));
    // Back-runs: a drop of water pushed the pigment out into a ring.
    float b=w2.b*.72+grain(vS*2.9+uSeed).b*.28, ring=smoothstep(.555,.60,b)*smoothstep(.68,.60,b), wet=smoothstep(.60,.66,b);
    float all=1.+.55*ring-.50*wet, grit=1.+1.5*(.5-g.r)+.7*(.5-g2.r), pool=smoothstep(.12,.62,near);
    float dry=1.-(1.-smoothstep(.55,1.15,length(vS-uFace.xy)/max(uFace.z,.01)+slow*.35))*.78*step(.02,uFace.z);
    if(uOwned>0.) dry*=1.-smoothstep(.03,.22,texture(uOwn,inkUv(vS)).a);
    float k=wash*dry*all*grit*(.72+.62*pool)*(1.+.45*uHas.x)*(1.+.32*uLine*smoothstep(.12,.0,sd));
    // On rough paper a brush that runs dry only touches the tops.
    k*=mix(1.,smoothstep(.30,.62,g.r*.6+.4*g2.r+.35*(k1+k2)),.5);
    paper*=pow(uPigA,vec3(1.15*k*k1))*pow(uPigB,vec3(1.05*k*k2))*mix(mix(vec3(1.),vec3(.93,.965,1.0),wash),mix(vec3(1.),vec3(1.0,.965,.90)*mix(vec3(1.),tone,.35),wash),sun);
    paper*=1.-.20*exp(-pow((tide-.06)*14.,2.))*step(uWash,.999);
    // Ink is made of colours too, and water draws them apart: in the middle of the line, never at its edge.
    vec2 inward=(F.gb-.5)*2.; float thin=(1.-smoothstep(.20,.34,max(sd,dist(form(vS-inward*(.34/max(length(inward),.12)))))))*(1.-.32*uLine);
    float core=smoothstep(.62,.97,textureLod(uInk,inkUv(at),log2(.10*texel)).a), i1=grain(vS*.42+uSeed*3.3).b*.62+w2.b*.38+(g2.b-.5)*.16;
    open=smoothstep(.37,.66,i1+.20*thin)*core*(.62+.38*thin)*dry; rings=exp(-pow((i1+.20*thin-.40)*26.,2.))*core;
    tint=mix(uPigA,uPigB,smoothstep(.28,.72,w1.b+(g2.b-.5)*.25)); tint=pow(tint,vec3(2.1)); tint=mix(tint,vec3(dot(tint,vec3(.3,.5,.2)))*vec3(.80,.86,1.15),.05+.38*smoothstep(.15,.7,tint.r-tint.b))*(.62+.40*thin+.75*(.5-g.r)+.28*wet); }
  // Soft volume: the paper is pressed out from behind and rounds off towards its edge.
  vec3 beam=mix(uLightColor,vec3(dot(uLightColor,vec3(.333)))*vec3(.985,1.,1.02),.9*uCold);
  vec3 lit=mix(mix(vec3(.75,.775,.85),vec3(.75,.81,.90),wash),beam*1.04,smoothstep(-.75,.45,l));
  lit*=.93+.10*body; lit+=beam*.07*max(l,0.);
  float px=1./uPx;
  // The cut edge: a bright line where it meets the light, a cool one where it does not.
  float rim=1.-smoothstep(.028+.03*wash-.010*uCold,.055+.04*wash-.022*uCold+px,edge), face=smoothstep(.05,.75,l), away=smoothstep(.05,.8,-l);
  vec3 c=paper*(1.-ink.a)+ink.rgb;
  // Black ink turns indigo in coloured light, and opens where it was wettest.
  if(wash>0.){ float black=ink.a*wash*(1.-smoothstep(.10,.45,dot(ink.rgb,vec3(.34))))*(1.-.75*mt.y);
    c+=black*mix(vec3(.012,.035,.115),vec3(.060,.045,.085),sun)*(.7+.9*g.b)*(1.-.6*open); c*=1.-black*.45*rings; c=mix(c,tint+.25*c,black*open*.88); }
  if(mats){
    // Chalk lies on the tooth and scatters; graphite is a mirror made of dust; amber lets the light through from behind.
    c+=vec3(1.,.99,.96)*mt.x*(.05+.10*smoothstep(.45,.8,g2.a))*max(l+.4,0.);
    float streak=grain(vec2(dot(vS,vec2(.8,.6))*.35,dot(vS,vec2(-.6,.8))*2.4)).a, sheen=pow(max(0.,1.-abs(dot(normalize(vAx+n*.8+1e-4),uLight)+.35+.4*(streak-.5))),5.);
    // The shine lies across the whole body like on a pencil drawing held up to a window, and slides over it as it moves.
    float band=dot(vS,vec2(.45,.89))+.9*dot(vAx,uLight)+.25*vW.x+.5*(g.b-.5), wave=.5+.5*sin(band*2.6); wave*=wave*wave; float metal=max(mt.y,.40*uHas.y*min(1.,1.6*rub.y+.25));
    c+=mix(uLightColor,vec3(.93,.97,1.06),.6)*(mt.y*sheen*(.42+.55*streak)+metal*wave*(.10+.34*smoothstep(.40,.72,streak*.6+.4*g.r)));
    // Light goes through amber and comes out on the paper beside it.
    c+=vec3(1.,.56,.16)*mt.z*(.14+.26*max(-l,0.))*(.7+.6*g.b); c+=vec3(1.,.93,.76)*mt.z*pow(max(l,0.),4.)*.45;
    c*=mix(vec3(1.),vec3(1.03,.80,.46),min(1.,1.5*rub.z)*(1.-ink.a)*(.55+.45*smoothstep(.5,-.6,l))); c+=vec3(.30,.13,.02)*rub.z*(1.-ink.a)*(.5+.5*max(-l,0.));
    }
  float spark=0., eyed=0., ringed=0.;
${eye ? `
  // A spark of light in the dark of the eye, always on the side the light comes from.
  float pr=max(uPupil.z,.03); vec2 pc=uPupil.xy+go, side=toSheet(uLight)*.36+look*.10;
  pr*=1.+wide; float gr=max(pr*(.25+.09*uGaze.w+.03*uDark),(1.3+.2*uDark)*px); vec2 gp=vS-pc-side*pr; float dark=ink.a*(1.-smoothstep(.25,.6,dot(ink.rgb/max(ink.a,.01),vec3(.34))));
  // An eye is wet: pencil goes dark there, and in light ink it needs a pupil to look with.
  if(uHas.x+uHas.y+uHas.z+uHas.w>0.){ vec4 pm=texture(uMat,inkUv(uPupil.xy))*uHas; float od=length(vS-pc)/pr, spot=(1.-smoothstep(.62-px/pr,.62+px/pr,od))*max(pm.x,max(pm.z,pm.w)), lead=ink.a*mt.y*(1.-smoothstep(1.,1.25,od));
    c=mix(c,vec3(.10,.115,.15),lead*.82); c=mix(c,vec3(.075,.095,.15),spot*.95); dark=max(dark,max(spot,lead)); ringed=pm.w*smoothstep(.58,.70,od)*(1.-smoothstep(.80,1.15,od)); }
  float glint=(1.-smoothstep(gr-px,gr+px,length(gp)))+.55*uGaze.w*(1.-smoothstep(gr*.5-px,gr*.5+px,length(vS-pc+side*pr*1.05)));
  glint*=smoothstep(.25,.8,dark);
  c=mix(c,vec3(1.,.995,.97),glint*.96); spark=glint; eyed=dark;
  // The lid is a piece of the same paper that comes down over the drawn eye, with a line of ink along its edge.
  if(uEye.w>.01){ vec2 up=normalize(toSheet(vec2(0.,-1.))+1e-4), sd2=vec2(-up.y,up.x); vec2 e=vS-uEye.xy-go*(ring>.5?.0:.75); vec2 rim=uRim.xy*(ring>.5?1.:1.22)*(1.+wide*.6); float ex=length(sd2*rim), er=length(up*rim), u=dot(e,sd2)/ex, v=dot(e,up)/er, sq=uRim.z;
    float arc=pow(max(0.,1.-pow(abs(u),sq)),1./sq), y=mix(arc,-arc*.42,uEye.w), th=.050+.10*r; vec2 en=abs(e/rim); float inside=1.-smoothstep(1.-px*1.5/er,1.,pow(pow(en.x,sq)+pow(en.y,sq),1./sq));
    float w=.15; vec3 around=paper*w; for(int i=0;i<4;i++){ float a=float(i)*1.5708+.785; vec4 s=textureLod(uInk,inkUv(uEye.xy+vec2(cos(a),sin(a))*r*(ring>.5?1.35:1.7)),2.); float k=pow(1.02-s.a*(1.-dot(s.rgb,vec3(.33))),6.)+1e-3; around+=k*(paper*(1.-s.a)+s.rgb); w+=k; }
    vec3 lid=around/w; float dv=(v-y)*er, lidA=smoothstep(-px,px,dv)*inside; lid*=.965-.07*smoothstep(.0,.9,v)*uEye.w;
    float line=(1.-smoothstep(th*.5-px*.5,th*.5+px,abs(dv)))*smoothstep(1.04,.90,abs(u))*smoothstep(.02,.35,uEye.w); c=mix(c,lid,lidA); c=mix(c,vec3(.075,.095,.15),line*.95); spark*=(1.-lidA)*(1.-line); }
` : ''}
  c*=mix(vec3(1.),lit,uFlat);
  vec3 glow=mix(mix(vec3(1.,.985,.94)*uLightColor*1.04,beam*.97,uCold),vec3(1.02,.985,.92)*mix(vec3(1.),tone,.45),wash);
  glow*=mix(vec3(1.),paper/max(clean,.01),.40); c=mix(c,glow,rim*face*cut*uFlat*(mix(.72,.80,wash)-.34*uCold)); c*=1.-rim*away*.24*cut*uFlat;
  c+=glow*wash*.16*face*smoothstep(.34,.05,edge)*uFlat; // the sun comes round the edge
  if(wash>0.){ vec2 q=(vW-uReveal.xy)*vec2(.36,.44); c+=vec3(.30,.13,.05)*wash*exp(-dot(q,q))*smoothstep(-.35,.8,.75*n.y+.5-tall)*(1.-.6*ink.a); }
  // Out in the grey it takes the dusk near the ground, and its seam is no whiter than the rest.
  c*=1.-uCold*uFlat*(.17*smoothstep(.75,.0,tall)+.08*smoothstep(.13,.02,edge)*(1.-ink.a));
  // Where it touches the ground, no light gets in between.
  if(uLoose<.5){ vec2 g=floorAt(vW.x); float gap=g.x-vW.y; c*=1.-(.42+.16*uCold)*uFlat*own(g,vW.x)*exp(-max(gap+.04,0.)*(11.-3.*uCold))*smoothstep(-.7,-.2,gap); }
  c*=1.-.20*uTurn;
  // In the night the same colours under the moon: a cool rim where it comes from, and the side towards any lamp is as by day.
  if(uDark>0.){ vec3 glare; vec3 got=lamps(vW,n,glare); got+=MOONLIT*(.80+.34*smoothstep(-.6,.6,l)); float most=max(got.r,max(got.g,got.b)); got*=min(1.,(1.+.22*(1.-exp(1.-max(most,1.))))/most); c*=mix(vec3(1.),got,uDark*uFlat);
    c+=uDark*uFlat*cut*(1.-.55*ink.a)*(vec3(.30,.38,.62)*rim*smoothstep(.05,.7,l)+vec3(.10,.14,.26)*smoothstep(.42,.0,edge)*max(l,0.)+glare*(.42*rim+.16*smoothstep(.40,.0,edge)));
    // The eyes catch what light there is.
    c=mix(c,vec3(.90,.96,1.),spark*uDark); }
  // Glow ink gives light instead of taking it: a core that burns, and its shine on the paper around it.
  if(uHas.w>0.){ float far=textureLod(uMat,inkUv(vS),log2(2.1*texel)).w, core=smoothstep(.45,1.,textureLod(uMat,inkUv(vS),log2(max(1.,.09*texel))).w)*(1.-.9*eyed), breath=.90+.10*sin(uTime*2.1+vS.x*1.3+vS.y*.7);
    float pool=smoothstep(.30,.70,grain(vS*.8+uSeed).b*.65+g2.b*.35), laid=1.+.34*(.5-g.r)+.16*(.5-g2.r);
    vec3 burn=mix(vec3(.27,.84,.70),vec3(.86,1.,.96),core*core*core*min(1.,.3+.7*uGlow)), kept_=mix(vec3(.11,.51,.44),vec3(.60,.97,.86),core*(.35+.65*pool))*laid;
    c+=mix(uFill,vec3(1.),.3)*vec3(.20,.72,.60)*(1.-ink.a)*(.62*rub.w+.42*far)*uGlow*breath*(1.-mix(.6,.95,uKept)*eyed)*mix(vec3(1.),.65*max(1.-c,0.),uKept);
    c=mix(c,mix(burn,kept_,uKept)*(.86+.16*uGlow*breath),mt.w*(.25+.75*min(uGlow,1.))*(1.-.9*eyed)); c=mix(c,vec3(.72,1.,.92),.75*ringed*uKept); }
  if(uTwine>0.){ // the thread it winds round runs in front of every other turn
    float d=abs(vW.y-floorAt(vW.x).x), over=uTwine*smoothstep(.05,.16,vAx.y*sign(vAx.x))*(1.-smoothstep(.030,.030+1.4*px,d)); c=mix(c,vec3(.74,.82,.98),over); c*=1.-.35*uTwine*smoothstep(.05,.16,vAx.y*sign(vAx.x))*smoothstep(.16,.03,d)*(1.-over); }
  if(vGone>0.) c=mix(c,mix(uLineInk,vec3(.95,.96,.98),uRub),smoothstep(.0,.30,vGone)*.94);
  // Before the cut the sheet is still its paper: the body only shows as a tint inside its own lines.
  float skin=uPaper*mix(smoothstep(-.03,.10,sd),clamp(edge*uPx+.5,0.,1.),cut), a=skin;
  float whole=1.; if(uWet.x>0.){ float soak=uWet.x*1.24-.12-mix(g.b,g2.b,.35); c=mix(c,c*vec3(.50,.58,.76),smoothstep(-.22,.02,soak)); whole=1.-smoothstep(-.02,.03,soak); skin*=whole; a=skin; }
  if(skin<1.){ a=max(ink.a,skin); a=mix(a,skin,cut*uPaper*whole); c=mix(ink.rgb/max(ink.a,.004),c,clamp(skin/max(a,.004),0.,1.)); }
  if(uGleam.x>0.){ float at_=dot(vS-uSweep.yz,vec2(.86,.51))/uGleam.y, d=(at_-(uGleam.x*2.8-1.4))*2.6+(g.b-.5)*.8; c+=ink.a*vec3(.62,.72,.90)*exp(-d*d)*(.30+1.1*smoothstep(.02,.09,sd)*(.3+g2.b)); }
  if(uWet.y>0.){ // the ink runs together and shines
    c+=ink.a*uWet.y*(vec3(.02,.035,.075)*g2.b+vec3(.36,.44,.56)*pow(max(l,0.),4.)*g.b); }
  a*=mix(uWet.z,1.,step(1.,uWet.z))*sunk(vW)*kept(vS,vGone);
  a*=mask; o=vec4(c*a,a); }`;

/** Contact shadows: under each sole a small dark oval with a soft wide one around it. */
export const PATCH_VS = FRAME_GLSL + `in vec4 aPatch; in vec2 aC; uniform vec2 uAlong; out vec2 vC; out float vA; // uAlong: which way the ground runs
void main(){ vC=aC*2.2; vA=aPatch.w; vec2 q=vC*vec2(aPatch.z,min(aPatch.z*.42,.16))+vec2(-uLight.x*.22*aPatch.z,.085); gl_Position=project(aPatch.xy+vec2(q.x*uAlong.x-q.y*uAlong.y,q.x*uAlong.y+q.y*uAlong.x),1.); }`;
export const PATCH_FS = `in vec2 vC; in float vA; out vec4 o; uniform vec4 uShade;
void main(){ float d=length(vC), a=(.72*smoothstep(1.05,.25,d)+.34*pow(max(1.-d/2.2,0.),1.5))*vA*uShade.a; o=vec4(uShade.rgb*a,a); }`;

/** Ink on the run. Every drop knows the next one along its stroke, and a thread as thick as w joins them, bowed by uBow: as wide as the pen it is still the stroke. */
/** The box around all drops in LIQUID_TILES squared tiles, one instance each. A tile that no drop touches is folded away: most of the box is air. */
export const LIQUID_TILES = 14;
/** How far glow ink on the run lights the air around it, tern. */
const HALO = '.62';
export const LIQUID_VS = FRAME_GLSL + `uniform vec4 uBox; uniform highp vec4 uDrop[${DROPS}]; uniform highp vec2 uBow[${DROPS}]; uniform float uGlow; out vec2 vW;
void main(){ float halo=uGlow>0.?${HALO}:0.; vec4 B=uBox+vec4(-halo,-halo,halo,halo); vec2 n=(B.zw-B.xy)/${LIQUID_TILES}., lo=B.xy+n*vec2(gl_InstanceID%${LIQUID_TILES},gl_InstanceID/${LIQUID_TILES}), m=lo+.5*n; float reach=.5*length(n)+.12+halo, hit=0.;
  for(int i=0;i<${DROPS};i++){ vec4 A=uDrop[i]; if(A.z<=0.) continue; vec2 b=A.w>0.&&i<${DROPS - 1}?uDrop[i+1].xy-A.xy:vec2(0.), p=m-A.xy; float r=b==vec2(0.)?A.z:max(A.z,uDrop[i+1].z)+length(uBow[i]);
    if(length(p-b*clamp(dot(p,b)/max(dot(b,b),1e-5),0.,1.))<reach+r){ hit=1.; break; } }
  vW=lo+n*hit*vec2(gl_VertexID&1,gl_VertexID>>1); gl_Position=project(vW,1.); }`;
export const LIQUID_FS = FRAME_GLSL + COMMON + `in vec2 vW; out vec4 o; uniform highp vec4 uDrop[${DROPS}]; uniform highp vec2 uBow[${DROPS}]; uniform vec3 uDeep; uniform vec3 uThin; uniform float uDry; uniform float uGlow; // uDry: 0 running ink, else a stain that is this far from gone
float e=-9.; vec2 side=vec2(0.); float R=.1;
void join(float d,vec2 q,float r){ float s=.075, k=clamp(.5+.5*(d-e)/s,0.,1.); e=mix(e,d,k)+s*k*(1.-k); side=mix(side,q/max(r,.01),k); R=mix(R,r,k); }
void main(){
  for(int i=0;i<${DROPS};i++){ vec4 A=uDrop[i]; if(A.z<=0.) continue; vec2 p=vW-A.xy; join(A.z-length(p),p,A.z);
    if(A.w>0.&&i<${DROPS - 1}){ vec4 B=uDrop[i+1]; vec2 b=B.xy-A.xy; float h=clamp(dot(p,b)/max(dot(b,b),1e-5),0.,1.), q=2.*h-1., w=min(A.w,min(A.z,B.z)), r=mix(w,mix(A.z,B.z,h),pow(abs(q),2.6)); vec2 v=p-b*h-uBow[i]*(1.-q*q); join(r-length(v),v,r); } }
  vec4 g=grain(vW), g2=grain(vW*2.3+1.7); float px=1./uPpt; e+=(g2.a-.5)*(uDry>0.?.05:.012);
  float halo=uGlow*smoothstep(.02,.11,R)*pow(smoothstep(-${HALO},.05,e),2.); if(halo<=0.&&e<-px) discard;
  float a=clamp(e*uPpt+.5,0.,1.);
  if(uDry>0.){ float rim=exp(-e*26.), t=smoothstep(-.10,.12,uDry*1.25-.15-mix(g.r,g.b,.55)); a*=t*(.26+.42*rim+.30*(g.b-.5)+.2*uDry); o=vec4(mix(uDeep,uThin,.45)*a,a); return; }
  float seen=sunk(vW-vec2(0.,.06)); a*=seen;
  float t=clamp(e/max(R,.02),0.,1.), up=dot(side,uLight);
  // Thin at the rim, where light comes through; then the dark line where pigment gathers; then slow clouds.
  float pool=exp(-pow((e-.045)*34.,2.)), cloud=smoothstep(.35,.75,g.b*.7+g2.b*.3);
  vec3 c=mix(uDeep,uThin,(1.-smoothstep(0.,.05,e))*.85+.30*cloud*smoothstep(.03,.12,e))*(1.-.30*pool);
  c=mix(c,uThin*1.15,.42*smoothstep(.15,.95,-up)*smoothstep(.75,.25,t)*smoothstep(.04,.2,t));
  float fat=smoothstep(.05,.13,R);
  c+=vec3(.80,.88,.96)*smoothstep(.45,.80,up)*smoothstep(.10,.26,t)*smoothstep(.62,.34,t)*(.35+.65*fat);
  // In the dark it is its rim one sees.
  c+=uDark*vec3(.20,.27,.48)*(1.-smoothstep(.0,.06,e))*(1.-step(.001,uGlow));
  // Glow ink burns from within, as it does in the lines: dark at the edge, palest in the middle of what is thick.
  if(uGlow>0.){ float deep=smoothstep(.05,.8,t); vec3 burn=mix(uDeep*.72,uThin*.86,deep); burn=mix(burn,vec3(.74,1.,.92),smoothstep(.40,.92,t)*(.45+.45*fat)*(.75+.4*cloud)); burn+=.30*vec3(.80,1.,.96)*smoothstep(.55,.85,up)*smoothstep(.10,.26,t)*smoothstep(.62,.34,t)*fat; c=mix(c,mix(burn*(.84+.14*uGlow),uThin*(.8+.45*deep),.45*step(.5,uLoose)),uDark); } // paler on its way to the sheet, where it will lie pale
  a*=mix(.70,.97,smoothstep(0.,.05,e)); float air=(.05+.27*uDark)*halo*(1.-a)*mix(.3+.7*seen,seen,uDark); o=vec4(c*a+uThin*air,a+air); }`; // it tints the air: added up it would burn the open sheet white

/** What flies off when it lands or shakes itself: chalk, paper dust, or the last of the ink. */
export const DROP_VS = FRAME_GLSL + `in vec4 aDrop; in vec2 aC; out vec2 vC; out float vA; void main(){ vC=aC; vA=aDrop.w; gl_Position=project(aDrop.xy+aC*aDrop.z,1.); }`;
export const DROP_FS = `in vec2 vC; in float vA; out vec4 o; uniform vec4 uTint; uniform vec2 uLight; // uTint.a: 1 = dust, 0 = a drop, 2 = a bubble, 3 = light
void main(){ float d=length(vC);
  if(uTint.a>2.5){ float a=vA*pow(max(1.-d,0.),2.2); o=vec4(uTint.rgb*a,0.); return; }
  if(uTint.a>1.5){ float ring=smoothstep(.45,.84,d)*smoothstep(1.,.88,d), spot=smoothstep(.26,.10,length(vC-vec2(-.34,-.38))), a=min(vA*3.,1.)*(.12*smoothstep(1.,.9,d)+.85*ring*(.6+.4*dot(vC,uLight))+.95*spot); o=vec4(uTint.rgb*a,a*.8); return; }
  if(uTint.a>.5){ float a=vA*pow(max(1.-d,0.),1.6)*.55; o=vec4(uTint.rgb*a,a); return; }
  float a=smoothstep(1.,.80,d)*min(vA*4.,1.); vec3 c=uTint.rgb+vec3(.6,.72,.86)*pow(max(dot(vC,uLight),0.),2.)*smoothstep(.9,.5,d); o=vec4(c*a,a); }`;

/** Pieces of line, and crumbs of an eraser: rolled, bent, round in the light and with some of the ink in them. */
export const CRUMB_VS = FRAME_GLSL + `in vec2 aPos; in vec2 aC; in vec2 aBit; out vec2 vC; out vec2 vBit; void main(){ vC=aC; vBit=aBit; gl_Position=project(aPos,1.); }`;
export const CRUMB_FS = `in vec2 vC; in vec2 vBit; out vec4 o; uniform vec3 uPen; uniform vec3 uWhite;
void main(){ vec2 q=abs(vC); float a; vec3 c=uPen;
  if(vBit.y<1.){ float r=(vC.y+.28-.65*vC.x*vC.x)/(.62-.26*q.x*q.x); a=smoothstep(1.,.7,abs(r))*smoothstep(1.,.84,q.x); c=mix(uWhite,uPen,clamp(vBit.y+.35*sin(vC.x*9.+r*2.5+vBit.y*40.),0.,1.))*(.86-.26*r); }
  else { a=smoothstep(1.,.35,q.y)*smoothstep(1.,.75,q.x); if(vBit.y>1.5) c=uWhite; }
  a*=vBit.x; o=vec4(c*a,a); }`;

/** The place in the sheet the creature was lifted out of: a hole with the next sheet below it. */
export const HOLE_FS = FRAME_GLSL + COMMON + IN + `uniform float uOpen;
void main(){ float e=cutAt(vS,dist(form(vS))), a=clamp(e*uPx+.5,0.,1.)*uOpen; float lee=clamp(cutAt(vS+uLight*.16,dist(form(vS+uLight*.16)))/.20,0.,1.);
  vec3 c=PAPER*vec3(.90,.90,.91)*(1.+(grain(vS+5.).b-.5)*.06); c*=mix(vec3(.60,.63,.72),vec3(1.),lee); c*=mix(vec3(.80,.82,.88),vec3(1.),smoothstep(0.,.09,e)); o=vec4(c*a,a); }`;
