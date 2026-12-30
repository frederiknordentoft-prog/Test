// The creature as cut paper: one vertex shader, and one fragment shader per layer it is made of.
import { FRAME_GLSL } from '../core/frame';
import { PAPER, type RGB } from '../core/palette';
import { GRAIN_TILE } from '../ink/grain';

/** The form texture stores the signed distance in red as (sd + FORM_LOW) / FORM_SPAN. */
export const FORM_LOW = 0.3, FORM_SPAN = 1.2;
const v3 = (c: RGB) => `vec3(${c.map((x) => x.toFixed(4)).join(',')})`;

const COMMON = `
uniform sampler2D uForm; uniform sampler2D uInk; uniform sampler2D uMat; uniform sampler2D uGrain;
uniform vec4 uRect;   // where the baked ink lies on the sheet: x, y, and sheet -> texture scale
uniform vec3 uFill; uniform float uHand; uniform float uMelt; uniform float uLevel; uniform float uSeed; uniform float uPx; // uPx: device px per tern of this creature
const vec3 PAPER=${v3(PAPER)};
const float EDGE=0.115;
vec4 form(vec2 s){ return texture(uForm,s/vec2(16.,12.)); }
float dist(vec4 f){ return f.r*${FORM_SPAN.toFixed(3)}-${FORM_LOW.toFixed(3)}; }
vec2 inkUv(vec2 s){ return vec2((s.x-uRect.x)*uRect.z,1.-(s.y-uRect.y)*uRect.w); }
vec4 grain(vec2 p){ return texture(uGrain,p/${GRAIN_TILE.toFixed(1)}); }
// The hand that cut it was good, not perfect.
float cutAt(vec2 s,float sd){ return sd+EDGE+(grain(s*.6+uSeed).b-.5)*.035+(grain(s*1.7+uSeed).a-.5)*.012; }
// While it runs, the body is a vessel: nothing is left of it above the surface of the ink.
float drained(vec2 w,out float d){ d=w.y-uLevel+.07*sin(w.x*4.3+uTime*13.)+.10*(grain(vec2(w.x*.9,uTime*1.3)).b-.5); return clamp(d*uPx*.7+.5,0.,1.); }
`;

export const SKIN_VS = FRAME_GLSL + `
in vec2 aPos; in vec2 aSheet; in vec2 aAxis; in float aLift;
uniform vec4 uCast;   // offset of this layer, and more offset per tern that the paper is lifted
out vec2 vS; out vec2 vAx; out float vZ; out vec2 vW;
void main(){ vS=aSheet; vAx=aAxis; vZ=aLift; vW=aPos+uCast.xy+uCast.zw*aLift; gl_Position=project(vW,1.); }`;

const IN = `in vec2 vS; in vec2 vAx; in float vZ; in vec2 vW; out vec4 o;`;

/** Soft shadow on whatever lies behind. */
export const SHADOW_FS = FRAME_GLSL + COMMON + IN + `uniform vec4 uShade; uniform float uLoose;
void main(){ float sd=dist(form(vS)), q; float blur=.10+.50*vZ, a=smoothstep(-.19,-.19+.22+blur*.6,sd+.02)*uShade.a*(1.+.5*min(vZ*3.,1.))/(1.+.55*vZ)*uLoose*drained(vW,q); o=vec4(uShade.rgb*a,a); }`;

/** The thickness of the paper, seen where it turns away from the light. */
export const SIDE_FS = FRAME_GLSL + COMMON + IN + `uniform float uPaper;
void main(){ float sd=dist(form(vS)), q, a=clamp(cutAt(vS,sd)*uPx+.5,0.,1.)*uPaper*drained(vW,q); vec3 c=mix(vec3(1.),vec3(.10,.13,.2),uMelt)*uFill*mix(vec3(.60,.62,.70),uLightColor*.80,.25)*(.94+.12*grain(vS*2.).r); o=vec4(c*a,a); }`;

/** Everything one sees of the paper and the ink on it. Two programs: the whole body, and once more around each eye with the eye alive. */
export const skinFs = (eye: boolean) => FRAME_GLSL + COMMON + IN + `
uniform float uPaper;  // 0: only the ink exists, the sheet is still the paper. 1: cut out.
uniform vec3 uSweep;   // how far the cut has come round the body, and its centre
uniform vec2 uGleam;   // a sheen that runs over the ink while it dries: 0..1, and the reach of the body
uniform float uFlat; uniform float uTurn; uniform vec4 uHas;
${eye ? `uniform vec4 uEye;     // x, y, r on the sheet, lid 0..1
uniform vec2 uOther;   // the eye next to it, which draws its own half
uniform vec4 uPupil;   // x, y, r of the dark part, 1 if it sits inside a drawn ring
uniform vec4 uGaze;    // where it looks (world axes, -1..1), how wide, and how much it looks at you
` : ''}
vec2 toWorld(vec2 g){ return g.x*vAx+g.y*vec2(-vAx.y,vAx.x)*uHand; }
vec2 toSheet(vec2 w){ return vec2(dot(w,vAx),dot(w,vec2(-vAx.y,vAx.x))*uHand)/max(dot(vAx,vAx),.05); }
void main(){
  vec4 F=form(vS); float sd=dist(F), edge=cutAt(vS,sd);
  float cut=1.; if(uSweep.x<1.12){ vec2 q=vS-uSweep.yz; float a=fract(atan(q.y,q.x)/6.2831853+.32); cut=smoothstep(uSweep.x,uSweep.x-.10,a); }
  vec4 g=grain(vS), g2=grain(vS*2.7+3.);
  vec2 at=vS; float mask=1.;
${eye ? `
  // The drawing itself looks: what is dark in the eye glides towards what it sees, and the paper around it gives way.
  vec2 q=vS-uEye.xy; float r=uEye.z, ring=uPupil.w, R=r*(ring>.5?1.3:1.75), d=length(q); if(d>R||dot(q,q)>dot(vS-uOther,vS-uOther)) discard;
  mask=1.-smoothstep(R*.90,R,d);
  float wide=uGaze.z*(ring>.5?.10:.24);
  vec2 look=toSheet(uGaze.xy), go=look*r*(ring>.5?.34*clamp((1.-uPupil.z/r)*1.5,.25,1.):.40);
  if(ring>.5) go+=(uEye.xy-uPupil.xy)*(.45+.45*uGaze.w);
  if(ring>.5){ float near=length(vS-uPupil.xy-go), in_=1.-smoothstep(uPupil.z*1.05,max(r*.86,uPupil.z*1.35),near); at-=go*in_; at=uPupil.xy+(at-uPupil.xy)*mix(1.,1.-uGaze.z*.16,in_); at=mix(at,uEye.xy+(at-uEye.xy)*(1.-wide),1.-smoothstep(r*.98,R*.92,d)); }
  else { float k=1.-smoothstep(r*1.0,R*.94,length(q-go*.5)); at-=go*k; at=mix(at,uEye.xy+(at-uEye.xy)*(1.-wide),k); }
` : ''}
  vec4 ink=texture(uInk,inkUv(at));
  vec3 base=uFill*(1.+(g.b-.5)*.05)*(1.-.05*smoothstep(.45,1.,g.g));
  base*=1.-.10*(grain(vS-.012).r-grain(vS+vec2(.012)).r)*2.;
  vec2 n=toWorld((F.gb-.5)*2.); float l=dot(n,uLight), body=F.a;
  // Soft volume: the paper is pressed out from behind and rounds off towards its edge.
  vec3 lit=mix(vec3(.75,.775,.85),uLightColor*1.04,smoothstep(-.75,.45,l));
  lit*=.93+.10*body; lit+=uLightColor*.07*max(l,0.);
  float px=1./uPx;
  // The cut edge: a bright line where it meets the light, a cool one where it does not.
  float rim=1.-smoothstep(.028,.055+px,edge), face=smoothstep(.05,.75,l), away=smoothstep(.05,.8,-l);
  vec3 c=base*(1.-ink.a)+ink.rgb;
  vec4 mt=vec4(0.);
  if(uHas.x+uHas.y+uHas.z+uHas.w>0.){ mt=texture(uMat,inkUv(at))*uHas;
    // Chalk lies on the tooth and scatters; graphite is a mirror made of dust; amber lets the light through from behind.
    c+=vec3(1.,.99,.96)*mt.x*(.05+.10*smoothstep(.45,.8,g2.a))*max(l+.4,0.);
    float streak=grain(vec2(dot(vS,vec2(.8,.6))*.35,dot(vS,vec2(-.6,.8))*2.4)).a, sheen=pow(max(0.,1.-abs(dot(normalize(vAx+n*.8+1e-4),uLight)+.35+.4*(streak-.5))),5.);
    c+=uLightColor*mt.y*sheen*(.34+.5*streak);
    c+=vec3(1.,.56,.16)*mt.z*(.20+.26*max(-l,0.))*(.7+.6*g.b); c+=vec3(1.,.93,.76)*mt.z*pow(max(l,0.),4.)*.45; }
${eye ? `
  // A spark of light in the dark of the eye, always on the side the light comes from.
  float pr=max(uPupil.z,.03); vec2 pc=uPupil.xy+go, side=toSheet(uLight)*.36+look*.10;
  pr*=1.+wide; float gr=max(pr*(.25+.09*uGaze.w),1.3*px); vec2 gp=vS-pc-side*pr; float dark=ink.a*(1.-smoothstep(.25,.6,dot(ink.rgb/max(ink.a,.01),vec3(.34))));
  float glint=(1.-smoothstep(gr-px,gr+px,length(gp)))+.55*uGaze.w*(1.-smoothstep(gr*.5-px,gr*.5+px,length(vS-pc+side*pr*1.05)));
  glint*=smoothstep(.25,.8,dark);
  c=mix(c,vec3(1.,.995,.97),glint*.96);
  // The lid is a piece of the same paper that comes down over the drawn eye, with a line of ink along its edge.
  if(uEye.w>.01){ vec2 up=normalize(toSheet(vec2(0.,-1.))+1e-4), sd2=vec2(-up.y,up.x); vec2 e=vS-uEye.xy-go*(ring>.5?.0:.75); float er=(ring>.5?r*.93:r*1.22)*(1.+wide*.6), u=dot(e,sd2)/er, v=dot(e,up)/er;
    float arc=sqrt(max(0.,1.-u*u)), y=mix(arc,-arc*.42,uEye.w), th=.050+.10*r; float inside=(1.-smoothstep(er-px*1.5,er,length(e)));
    float w=.15; vec3 around=base*w; for(int i=0;i<4;i++){ float a=float(i)*1.5708+.785; vec4 s=textureLod(uInk,inkUv(uEye.xy+vec2(cos(a),sin(a))*r*(ring>.5?1.35:1.7)),2.); float k=pow(1.02-s.a*(1.-dot(s.rgb,vec3(.33))),6.)+1e-3; around+=k*(base*(1.-s.a)+s.rgb); w+=k; }
    vec3 lid=around/w; float dv=(v-y)*er, lidA=smoothstep(-px,px,dv)*inside; lid*=.965-.07*smoothstep(.0,.9,v)*uEye.w;
    float line=(1.-smoothstep(th*.5-px*.5,th*.5+px,abs(dv)))*smoothstep(1.04,.90,abs(u))*smoothstep(.02,.35,uEye.w); c=mix(c,lid,lidA); c=mix(c,vec3(.075,.095,.15),line*.95); }
` : ''}
  c*=mix(vec3(1.),lit,uFlat);
  c=mix(c,mix(c,vec3(1.,.985,.94)*uLightColor*1.04,.72),rim*face*cut*uFlat); c*=1.-rim*away*.24*cut*uFlat;
  c*=1.-.20*uTurn;
  c+=vec3(.36,.88,.75)*mt.w*(.18+.08*sin(uTime*2.3+vS.x*2.)); // glow gives light instead of taking it
  // Before the cut the sheet is still its paper: the body only shows as a tint inside its own lines.
  float skin=uPaper*mix(smoothstep(-.03,.10,sd),clamp(edge*uPx+.5,0.,1.),cut), a=skin;
  if(skin<1.){ a=max(ink.a,skin); a=mix(a,skin,cut*uPaper); c=mix(ink.rgb/max(ink.a,.004),c,clamp(skin/max(a,.004),0.,1.)); }
  if(uGleam.x>0.){ float at_=dot(vS-uSweep.yz,vec2(.86,.51))/uGleam.y, d=(at_-(uGleam.x*2.8-1.4))*2.6+(g.b-.5)*.8; c+=ink.a*vec3(.62,.72,.90)*exp(-d*d)*(.30+1.1*smoothstep(.02,.09,sd)*(.3+g2.b)); }
  if(uMelt>0.){ float soak=smoothstep(-.12,.12,uMelt*1.24-.12-mix(g.b,g2.b,.35)), q; a*=drained(vW,q);
    vec3 wet=vec3(.075,.098,.158)*(1.+.5*(g.b-.5))+vec3(.42,.52,.66)*pow(max(l,0.),3.)*smoothstep(.0,.05,edge)*smoothstep(.22,.08,edge)+vec3(.35,.45,.60)*exp(-abs(q-.05)*30.);
    c=mix(c,mix(wet,c*vec3(.55,.60,.72),.10),soak); }
  a*=mask; o=vec4(c*a,a); }`;

/** Contact shadows: soft ovals pressed into the ground. */
export const PATCH_VS = FRAME_GLSL + `in vec4 aPatch; in vec2 aC; out vec2 vC; out float vA;
void main(){ vC=aC; vA=aPatch.w; gl_Position=project(aPatch.xy+aC*vec2(aPatch.z,min(aPatch.z*.34,.17))+vec2(-uLight.x*.10*aPatch.z,.02),1.); }`;
export const PATCH_FS = `in vec2 vC; in float vA; out vec4 o; uniform vec4 uShade; void main(){ float d=dot(vC,vC), a=exp(-d*2.6)*(1.-smoothstep(.7,1.,d))*vA*uShade.a; o=vec4(uShade.rgb*a,a); }`;

/** Drops that ran ahead or fell behind, and the dust that comes off chalk. */
export const DROP_VS = FRAME_GLSL + `in vec4 aDrop; in vec2 aC; out vec2 vC; out float vA; void main(){ vC=aC; vA=aDrop.w; gl_Position=project(aDrop.xy+aC*aDrop.z,1.); }`;
export const DROP_FS = `in vec2 vC; in float vA; out vec4 o; uniform float uDust; uniform vec2 uLight;
void main(){ float d=length(vC); if(uDust>.5){ float a=vA*pow(max(1.-d,0.),1.6)*.55; o=vec4(vec3(.985,.975,.94)*a,a); return; }
  float a=smoothstep(1.,.86,d), h=vA<1.?0.:pow(max(dot(vC,uLight),0.),2.)*smoothstep(.9,.5,d); o=vec4((vec3(.075,.098,.158)+h*vec3(.6,.72,.86))*a,a); }`;

/** The place in the sheet the creature was lifted out of: a hole with the next sheet below it. */
export const HOLE_FS = FRAME_GLSL + COMMON + IN + `uniform float uOpen;
void main(){ float e=cutAt(vS,dist(form(vS))), a=clamp(e*uPx+.5,0.,1.)*uOpen; float lee=clamp(cutAt(vS+uLight*.16,dist(form(vS+uLight*.16)))/.20,0.,1.);
  vec3 c=PAPER*vec3(.90,.90,.91)*(1.+(grain(vS+5.).b-.5)*.06); c*=mix(vec3(.60,.63,.72),vec3(1.),lee); c*=mix(vec3(.80,.82,.88),vec3(1.),smoothstep(0.,.09,e)); o=vec4(c*a,a); }`;
