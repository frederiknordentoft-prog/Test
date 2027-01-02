// The shaders of Kemi. p is always a place in glass units (see kemi-brew.js); light comes from up to the left.
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
`;
const BASE = `uniform vec2 W; uniform vec4 V; uniform float K,lamp,t; uniform sampler2D nz,li;
const vec3 L=vec3(-.55,-.68,.484), CREAM=vec3(1.,.86,.68);
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
vec2 h2(vec2 p){ return vec2(h1(p),h1(p+17.3)); }
float gs(float x,float w){ x/=w; return exp(-x*x); }
vec3 tone(vec3 c){ c=max(c,0.); float m=max(1e-4,max(c.r,max(c.g,c.b))); return pow(mix(1.-exp(-c*1.9),c*(1.-exp(-1.9*m))/m,.62),vec3(.4545)); } // mostly keeps the hue
vec3 near(vec2 p){ vec3 l=texture(li,vec2((V.x+p.x*V.z)/W.x,1.-(V.y+p.y*V.z)/W.y)).rgb; return l/(1.+.8*max(l.r,max(l.g,l.b))); }
float wallq(vec2 p){ float d1=length(p)-1., n=max(abs(p.x)-.5,p.y+.8), h=clamp(.5+(n-d1)*5.,0.,1.); return mix(n,d1,h)-.1*h*(1.-h); }
float flask(vec2 p){ float d1=length(p)-1., n=max(abs(p.x)-.5,max(p.y+.8,-1.2-p.y)), h=clamp(.5+(n-d1)*5.,0.,1.); return mix(n,d1,h)-.1*h*(1.-h); }
`;
export const BOX_VS = HEAD + `layout(location=0) in vec2 a; uniform vec4 Q,V; uniform vec2 W; out vec2 p;
void main(){ p=mix(Q.xy,Q.zw,a*.5+.5); vec2 s=V.xy+p*V.z; gl_Position=vec4(s.x/W.x*2.-1.,1.-s.y/W.y*2.,0.,1.); }`;
const FS = HEAD + BASE + `in vec2 p; out vec4 o;
`;

// Tileable noise, baked once: rg two broad fields, b a fine one, a broad again.
export const NOISE_FS = FS + `
float vn(vec2 p,float n,float s){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); vec2 a=mod(i,n),b=mod(i+1.,n);
  return mix(mix(h1(a/n+s),h1(vec2(b.x,a.y)/n+s),f.x),mix(h1(vec2(a.x,b.y)/n+s),h1(b/n+s),f.x),f.y); }
float fb(vec2 p,float n,float s){ float v=0.,a=.5; for(int i=0;i<4;i++){ v+=a*vn(p*n,n,s); n*=2.; a*=.45; s+=3.7; } return v*1.06; }
void main(){ o=vec4(fb(p,6.,.13),fb(p,6.,5.31),fb(p,24.,2.71),fb(p,6.,9.17)); }`;

/* ---- the room, baked: wall, table, tray, and the back of the brass stand. alpha: 1 where coloured light falls on it ---- */
export const ROOM_FS = FS + `
uniform vec4 T; uniform float port;
const vec3 PL=vec3(.1059,.0549,.0941), WA=vec3(.2275,.1216,.1922);
float box(vec2 q,vec2 b,float r){ q=abs(q)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
void main(){
  float px=1./(K*V.z); vec2 w=V.xy+p*V.z;
  vec2 g=(p-vec2(-.10,-.55))/vec2(2.5,2.3); vec3 c=mix(PL*.80,WA*1.04,exp(-dot(g,g)*1.1));
  vec2 g2=(w-vec2(W.x*.06,-20.))/vec2(560.,520.); c+=vec3(.105,.050,.034)*exp(-dot(g2,g2)*1.5);
  float hz=.80, tb=smoothstep(hz-.16,hz+.22,p.y); vec2 gt=(p-vec2(-.25,1.45))/vec2(3.1,.95+port*1.2);
  vec3 ta=mix(PL*.62,vec3(.305,.160,.198),exp(-dot(gt,gt)*1.25)); ta*=1.+.05*(texture(nz,vec2(p.x*.11,p.y*1.3)).b-.5); c=mix(c,ta,tb*.95);
  // shadows: the flask's long and soft, the bottles' small
  vec2 s=(p-vec2(.34,1.30))/vec2(1.20,.15); c*=1.-.55*exp(-dot(s,s)*1.1); s=(p-vec2(.03,1.275))/vec2(.56,.06); c*=1.-.62*exp(-dot(s,s));
  float wall=1.-.45*tb;
  // the tray
  vec2 q=p-T.xy; float hw=T.z, d=box(q,vec2(hw,.135),.10); vec2 sh=max(abs(q-vec2(.05,.07))-vec2(hw-.08,.06),0.); c*=1.-.62*exp(-dot(sh,sh)*130.)*smoothstep(-.02,.02,d);
  float side=smoothstep(px,-px,box(q-vec2(0.,.045),vec2(hw,.135),.10));
  if(side>0.){ float x=q.x/hw; vec3 f=vec3(.085,.042,.040)+vec3(.55,.29,.16)*(gs(x+.55,.20)*.55+gs(x-.70,.12)*.18); f+=vec3(.30,.16,.10)*gs(q.y-.168,.008)*.6; c=mix(c,f,side); wall*=1.-side*.75; }
  float top=smoothstep(px,-px,d);
  if(top>0.){ float x=q.x/hw; float br=.5+.5*texture(nz,vec2(q.x*.05+.3,q.y*2.6)).b;
    vec3 f=mix(vec3(.205,.112,.088),vec3(.075,.037,.040),smoothstep(-.9,.9,x+q.y*1.5))*(.85+.30*br); f+=vec3(.52,.28,.17)*gs(x+.52+q.y*.8,.26)*.42;
    float k=T.w, i=clamp(floor(q.x/k+.5),-3.,3.); vec2 e=(q-vec2(i*k,.012))/vec2(.150,.072); float l=length(e), hl=smoothstep(1.05,.93,l);
    vec3 ho=mix(vec3(.030,.014,.022),vec3(.20,.105,.078),smoothstep(-.7,1.,e.y*.8+e.x*.45)); f=mix(f,ho,hl); f+=vec3(.95,.55,.33)*gs(l-1.,.05)*(.10+.42*smoothstep(-.2,.9,e.y+e.x*.3)); 
    f+=vec3(1.,.62,.38)*gs(d+.010,.006)*(.20+.55*smoothstep(.06,-.12,q.y)*(.4+.6*gs(x+.45,.5))); c=mix(c,f,top); wall=mix(wall,.55,top); }
  o=vec4(c,wall);
}`;

// The room with the lamp's level and the coloured light of everything that glows.
export const SCREEN_FS = FS + `uniform sampler2D bg; uniform float seed,warm;
void main(){ vec2 s=V.xy+p*V.z; vec4 c=texture(bg,vec2(s.x/W.x,1.-s.y/W.y)); vec3 l=near(p); c.rgb*=mix(.22,1.,lamp);
  vec2 g=(s-vec2(W.x*.06,-20.))/vec2(900.,820.); c.rgb*=1.+warm*vec3(.62,.42,.28)*exp(-dot(g,g));
  float t0=smoothstep(.85,1.3,p.y); c.rgb+=l*c.a*(1.+.35*t0)+c.rgb*l*1.3;
  o=vec4(c.rgb+(h1(gl_FragCoord.xy+seed)-.5)/170.,1.); }`;

/* ---- the matter: what a place in the liquid looks like. A ground+light, B u v, C crest ---- */
const MATTER = `uniform sampler2D A,B,C; uniform float NN; uniform vec4 ing;       // ing: fizz soap cold glow
vec4 spl(sampler2D s,vec2 at){ vec2 q=at*NN-.5,i=floor(q),f=q-i,f2=f*f,f3=f2*f,e=1.-f; vec2 w0=e*e*e/6.,w1=(4.-6.*f2+3.*f3)/6.,w3=f3/6.,g0=w0+w1,g1=1.-g0,a=(i-.5+w1/g0)/NN,b=(i+1.5+w3/g1)/NN;
  return (texture(s,a)*g0.x+texture(s,vec2(b.x,a.y))*g1.x)*g0.y+(texture(s,vec2(a.x,b.y))*g0.x+texture(s,b)*g1.x)*g1.y; }
struct Mat { vec3 c,n; float crest,mem,front; };
Mat matter(vec2 p,vec2 off){ Mat m; float r2=dot(p,p); vec2 s=p*(1.-.13*(1.-r2))+off; vec2 wob=texture(nz,p*.30+.013*t).rg-.5; s+=wob*.045+(texture(nz,p*.9).ba-.5)*.010;
  vec2 q=s*.5+.5; vec4 a=spl(A,q),b=spl(B,q); vec3 cr=pow(spl(C,q).rgb,vec3(2.2)),gr=pow(a.rgb,vec3(2.2)); float e=.015,hx=dot(spl(B,q+vec2(e,0.)).rg,vec2(.5,1.5)),hy=dot(spl(B,q+vec2(0.,e)).rg,vec2(.5,1.5)),hh=dot(b.rg,vec2(.5,1.5));
  m.n=normalize(vec3((hh-hx)*1.5,(hh-hy)*1.5,1.)); float v=b.g, silk=texture(nz,vec2(s.x*.26+wob.y*.35,s.y*.40+wob.x*.3)+.02*t*.3).a, fold=texture(nz,vec2(s.x*.17+silk*.55,s.y*.75-silk*.3)-.006*t).r;
  m.front=gs(b.r-.48,.30)*smoothstep(.20,.05,v)*1.1; float pl=smoothstep(.55,.9,b.r)*smoothstep(.26,.08,v); m.crest=smoothstep(.07,.46,v);
  float veil=smoothstep(.34,.70,mix(silk,fold,.45+.4*ing.y)); gr=pow(gr,vec3(1.10,1.22,1.18))*(.34+1.25*veil*veil+.45*ing.y*pow(fold,4.));
  float w=sin(v*58.+3.*silk)*.5+.5, w2=sin(v*131.+5.*fold)*.5+.5;                    // the fine bands of an agate lie in the tail
  vec3 dk=gr*.22; m.c=mix(gr,cr*(.60+.50*w*.6+.30*w2*.5),m.crest*.90); m.c=mix(m.c,dk,.62*gs(v-.085,.045)); m.c=mix(m.c,cr*.40+gr*.30,.50*w*smoothstep(.06,.18,v)*smoothstep(.50,.26,v));
  m.c=mix(m.c,mix(cr,CREAM,.35)*.9,pl*.55); m.c+=mix(CREAM,cr,.30)*m.front*.50*(1.-.5*ing.w); 
  m.c=mix(m.c,m.c*.60+vec3(.20,.27,.36)*(.2+.8*fold),ing.z*.42*smoothstep(.44,.72,silk*.6+fold*.5)); // the cold is milky
  m.mem=a.a; return m; }
vec3 body(Mat m,vec2 mp,float mz){                                                  // light goes through the ball: brightest down to the right
  vec2 cq=mp-vec2(.30,.38); float rr=length(mp), dp=.13+1.05*exp(-dot(cq,cq)*2.0)+.26*exp(-dot(mp+vec2(.42,.45),mp+vec2(.42,.45))*3.2); dp*=mix(.20,1.,smoothstep(1.02,.74,rr)+.55*smoothstep(.1,.9,mp.x+mp.y));
  vec3 deep=pow(max(m.c,0.),vec3(.97,1.08,1.08)*(1.+.42*(1.-min(1.,dp)))); vec3 c=deep*dp*(.50+.95*max(0.,dot(m.n,normalize(vec3(-.5,-.6,.9)))))*mix(.16,1.,lamp)*1.55;
  c+=m.c*gs(rr-.93,.085)*smoothstep(-.2,.9,mp.x*.6+mp.y)*.75*lamp;                     // gathered along the lower wall
  float gl=ing.w, ink=ing.y*gl; c*=1.-.50*ink; c+=m.c*gl*(.10+.30*m.crest+.9*m.front)*(.35+.65*mz)*(1.-.45*ink)+mix(m.c*1.3,vec3(.80,1.,.72),smoothstep(.10,.85,m.mem)*.75)*m.mem*m.mem*gl*(.80+1.3*ink);
  c+=CREAM*pow(max(0.,dot(normalize(m.n+vec3(mp*.5,0.)),normalize(L+vec3(0.,0.,1.)))),40.)*.12*(.3+m.crest)*lamp; return c*.86; }
`;

export const FLASK_FS = FS + MATTER + `
uniform vec4 srf; uniform vec3 fro,GR,FC; uniform float mist; uniform vec4 bl[16]; uniform int nb; uniform vec3 OILC; uniform float oglow;   // srf: height, tilt, ripple, its place. fro: froth, its flow, stiffness
// Packed balls: the one in front at q. xy its normal, z how far in front (below 0: none), id its own number
vec3 pack(vec2 q,float share,out float id){ vec2 i=floor(q),f=q-i; vec3 o=vec3(0.,0.,-1.); id=0.; for(int y=-1;y<2;y++) for(int x=-1;x<2;x++){ vec2 g=vec2(x,y),c=i+g; float a=h1(c+3.1); if(a>share) continue; float b=h1(c+8.7),R=.44+.26*b; vec2 v=(f-g-h2(c)*.7-.15)/R; float d=dot(v,v); if(d<1.){ float z=sqrt(1.-d)*R+b*.35; if(z>o.z){ o=vec3(v,z); id=h1(c+5.3); } } } return o; }
void main(){
  float lip=length((p+vec2(0.,1.2))*vec2(1.,6.53)), aa=1.1/(K*V.z), d=p.y>-1.2?wallq(p):lip-.53, ins=smoothstep(-.030+aa,-.030-aa,d); if(d>.02){ o=vec4(0.); return; }
  float z=sqrt(max(0.,1.-min(1.,dot(p,p)))); vec3 c; float al;
  // empty glass: the room, a little dimmer, a little lighter along the wall
  vec3 nl=near(p*.9+vec2(0.,.2)); c=vec3(.016,.009,.014)*lamp+vec3(.10,.055,.065)*exp(d*9.)*.35*lamp+nl*.10*exp(d*5.); al=.22+.25*exp(d*14.);
  c=tone(c)*1.; 
  float rx=abs(p.x-srf.w), sy=srf.x+srf.y*p.x+srf.z*.011*sin(rx*17.-t*14.)*exp(-rx*3.4)+.0035*sin(p.x*7.+t*1.1), hw=sqrt(max(.02,.912-srf.x*srf.x)); vec2 el=vec2(p.x/hw,(p.y-sy)/(hw*.153)); float e2=dot(el,el), cov=p.y>sy?1.:smoothstep(1.+aa*9.,1.-aa*9.,e2); bool wet=cov>0.;
  // fog in the air space
  if(mist>.01&&!wet){ float m=texture(nz,p*.22+vec2(.021*t,-.012*t)).r*.6+texture(nz,p*.47+vec2(-.03*t,.017*t)).g*.5; float a=smoothstep(.30,.80,m+.18*mist)*mist*smoothstep(-1.28,-.95,p.y)*(.55+.45*z); float sh=smoothstep(.15,.75,texture(nz,(p+vec2(-.14,.16))*.22+vec2(.021*t,-.012*t)).r+.30*smoothstep(.6,-.8,p.x+p.y*.5)); vec3 fc=mix(mix(GR,vec3(.5,.34,.45),.5)*.30,vec3(1.,.93,.87)*.85,1.-sh*.75+.2*smoothstep(.5,-.7,p.x))*lamp+GR*ing.w*.9; c=mix(c,fc,a*.85); al=max(al,a*.9); }
  if(wet){
    vec2 q=p; if(p.y<sy+.02) q.y=sy+.02+max(0.,sy-p.y)*.4;
    float fb=0.,bi=0.; vec3 bn=vec3(0.,0.,1.); float hard=0.;
    if(nb>0){ float F=9.; vec2 gF=vec2(0.); float wsum=1e-4; for(int i=0;i<nb;i++){ vec2 v=q-bl[i].xy; float l=length(v), s=l-bl[i].z, k=.055*(1.-bl[i].w), h=k>.002?clamp(.5+.5*(F-s)/k,0.,1.):step(s,F); F=mix(F,s,h)-k*h*(1.-h); gF=mix(gF,v/bl[i].z,h); hard=mix(hard,bl[i].w,h); }
      fb=smoothstep(aa,-aa,F); float r=min(1.,length(gF)); bn=vec3(gF/max(1.,length(gF)),sqrt(max(0.,1.-r*r))); }
    Mat m=matter(q,vec2(0.)); vec3 b=body(m,q,z);
    if(nb>0){ // what lies behind a ball is bent, and under it the light it lets through gathers
      vec2 v=q; float sh=0.; for(int i=0;i<nb;i++){ vec2 w=q-bl[i].xy-vec2(.05,.075)*(.5+bl[i].z*2.); sh=max(sh,bl[i].z>.02?exp(-dot(w,w)/(bl[i].z*bl[i].z)*1.3):0.); } b*=1.-.45*sh; b+=OILC*sh*sh*.10*lamp; }
    if(fb>0.){ Mat m2=matter(q-bn.xy*.20*(1.-hard),vec2(0.)); float df=max(0.,dot(bn,L)), tr=max(0.,dot(bn,normalize(vec3(.55,.68,.25)))); float vein=texture(nz,bn.xy*.16+q*.1).r;
      vec3 w=OILC*(.20+.50*df*df+1.15*tr*tr*(1.-.6*hard))*lamp*1.35+m2.c*.20*(1.-hard)*lamp+OILC*vec3(1.,.55,.4)*.28*pow(1.-bn.z,2.)*lamp; w=mix(w,OILC*vec3(.62,.58,.66)*(.14+.95*df)*(.75+.5*vein)*lamp,hard*.75);
      float sp=pow(max(0.,dot(normalize(bn+vec3(0.,0.,.35)),normalize(L+vec3(0.,0.,1.)))),mix(150.,18.,hard)); w+=CREAM*sp*mix(2.2,.22,hard)*lamp; vec2 wq=bn.xy-vec2(-.45,-.52); w+=CREAM*smoothstep(.17,.11,length(wq*vec2(1.,1.3)))*1.1*(1.-hard)*lamp;
      float core=exp(-dot(bn.xy,bn.xy)*2.2); w+=mix(OILC,vec3(1.,.72,.30),core*.75)*oglow*(.30+2.2*core*(.85+.15*sin(t*2.+q.x*9.))); b=mix(b,w,fb); }
    // the lit underside of the surface, and the surface itself seen from above
    b+=m.c*gs(p.y-sy-.05,.05)*.35*lamp;
    float sf=smoothstep(1.+aa*9.,1.-aa*9.,e2); if(sf>0.){ float wl=.5-.5*el.y; vec3 s=mix(m.c*.62,b,.35)+CREAM*(.10+.42*smoothstep(.55,-.75,el.x+el.y*.35)*wl)*lamp*.55+m.c*ing.w*.7; float rp=sin(length(vec2(p.x-srf.w,(p.y-sy)*6.5))*24.-t*14.)*srf.z*exp(-rx*3.); s*=1.+rp*.45; b=mix(b,s,sf*.86); }
    b+=mix(CREAM,m.c,.3)*gs((sqrt(e2)-1.)*hw,.010)*step(sy-.01,p.y)*(.20+.95*smoothstep(.7,-.8,el.x))*mix(.3,1.,lamp)*.8;
    b+=CREAM*gs((sqrt(e2)-1.)*hw,.006)*step(p.y,sy)*.25*lamp;
    float edge=smoothstep(-.030,-.060,d); b*=mix(.35,1.,edge);
    c=mix(c,tone(b),ins*cov); al=mix(al,1.,ins*cov*.985);
  }
  // froth against the wall: cells, larger higher up
  if(fro.x>.004){ float top=sy-fro.x, hT=top>-.80?sqrt(max(.01,.895-top*top)):.455, hB=p.y>-.80?sqrt(max(.01,.912-p.y*p.y)):.47, xT=p.x/hT, bk=top-hT*.153*sqrt(max(0.,1.-xT*xT)), ft=top+hT*.153*sqrt(max(0.,1.-xT*xT)), lump=(texture(nz,vec2(p.x*.55,.3+t*.01)).r-.5)*.10*min(1.,fro.x*7.);
    float in0=ins*smoothstep(-aa*2.,aa*2.,p.y-bk-lump)*(e2<1.||p.y<sy?1.:0.)*(p.y<sy?1.:smoothstep(1.,.90,e2));
    if(in0>0.){ float onTop=smoothstep(ft+lump+.03,ft+lump-.03,p.y), x=p.x/hB, bow=asin(clamp(x,-.99,.99)); vec2 q=onTop>.5?vec2(p.x,(p.y-top)*2.3+3.):vec2(bow*hB,p.y+fro.y);
      float zb=sqrt(max(0.,1.-x*x)), lt=clamp(.42+.62*dot(normalize(vec3(x,-.15-.85*onTop,zb+.1)),L)+.26*onTop,0.,1.);
      q+=(texture(nz,q*.5).rg-.5)*.05; vec3 G2=pow(FC,vec3(.4545)), dpc=G2*.50+vec3(.06,.03,.05), hi=vec3(1.,.965,.925), f=mix(dpc,mix(G2,hi,.66),lt*.9)*.94; float id;
      for(int k=0;k<3;k++){ vec3 b=k==0?pack(q*23.+7.,1.,id):k==1?pack(q*17.,.80,id):pack(q*8.5+4.,.13,id); if(b.z<0.) continue; float r2=dot(b.xy,b.xy), l=sqrt(r2), bg=float(k/2); vec3 n=vec3(b.xy,sqrt(1.-r2));
        float s=clamp(lt+.20*dot(n,L)-.06+.16*(id-.5),0.,1.), ri=gs(l-.84,.13); vec3 w=mix(dpc,mix(G2,hi,.78),s); w=mix(w,mix(w,hi,.60),ri*(.35+.65*s)); w*=1.-.16*smoothstep(.88,1.,l)*(1.-s*.4); w+=hi*smoothstep(.32,.16,length((b.xy+vec2(.36,.42))*vec2(1.,1.4)))*(.16+.6*s); f=mix(f,w,mix(.95,.45+.5*ri,bg)*smoothstep(1.,.90,l)); }
      float q0=smoothstep(.50,.90,dot(f,vec3(.3333))); f*=mix(.20,1.,lamp)*mix(vec3(1.),G2*1.35,ing.w); f+=(1.-f)*clamp(tone(mix(FC,CREAM,.10*q0)*(.6+1.1*smoothstep(.9,0.,(sy-p.y)/1.2)))*ing.w*(.30+.70*q0)*mix(.45,1.,zb)*.92,0.,1.); c=mix(c,f,in0*.99); al=max(al,in0); } }
  float a=p.y>-1.2?smoothstep(aa,-aa,d):smoothstep(aa*4.,-aa*4.,d); o=vec4(c*al*a,al*a);
}`;

/* ---- the glass in front: only light, and the front of the stand ---- */
export const FRONT_FS = FS + `uniform float rim,sing,quiv; uniform vec3 GR; uniform vec4 hand;
void main(){
  float aa=1.1/(K*V.z), d=wallq(p), r=length(p); vec2 u=p/max(r,1e-3); vec3 c=vec3(0.); float al=0., neck=smoothstep(-.74,-.90,p.y); vec3 nl=near(p*1.06);
  float on=smoothstep(aa,-aa,d)*step(-1.2,p.y);
  // the wall: dark where it is seen edge on, with a bright thread outside and a fainter one inside
  float lit=.20+.80*smoothstep(.35,-.9,dot(u,vec2(.62,.78))), back=smoothstep(.55,1.,dot(u,vec2(.70,.71)));
  al=on*(.40*gs(d+.016,.016)); c+=CREAM*on*(gs(d+.007,.007)*(.10+.62*lit+.40*back)+gs(d+.040,.006)*(.03+.22*lit+.20*back))*lamp;
  c+=nl*on*(gs(d+.010,.014)*1.0+gs(d+.04,.03)*.45)+CREAM*on*gs(d+.008,.008)*.07;
  // the lamp behind its window, upper left; its light again, low on the right
  vec2 h=p-vec2(-.50,-.50); float ca=.72,sa=.69; h=vec2(ca*h.x-sa*h.y,sa*h.x+ca*h.y); h.y+=h.x*h.x*.50; h.x/=1.-h.y*.9; vec2 b=abs(h)-vec2(.245,.078); float w=max(b.x,b.y); w=max(w,-.0);
  float k=.006+aa*1.5, win=smoothstep(k,-k,max(b.x,b.y))*(1.-.86*smoothstep(.011+aa,.006,abs(h.x+.03)))*(1.-.7*smoothstep(.009+aa,.005,abs(h.y+.008))); c+=vec3(1.,.87,.70)*win*(.50+.25*h.x)*lamp; c+=vec3(1.,.6,.38)*exp(-max(0.,max(b.x,b.y))*15.)*.10*lamp*on;
  float arc=gs(r-.845,.022)*smoothstep(.72,.93,dot(u,vec2(.76,.65))); c+=vec3(1.,.72,.52)*arc*.20*lamp;
  // the neck
  float x=p.x/.5, nk=neck*on; c+=CREAM*nk*(gs(x+.80,.035)*.62+gs(x+.66,.016)*.28+gs(x-.86,.022)*.34+gs(x-.55,.10)*.05)*lamp*smoothstep(-.78,-.98,p.y);
  // the lip: a ring of solid glass
  vec2 e=(p-vec2(0.,-1.2))*vec2(1.,6.53); float l=length(e), fr=step(-1.2,p.y); float lp=gs(l-.540,.014)*(.30+.75*smoothstep(.2,-.5,p.x)+.35*gs(p.x-.38,.10)), lo=gs(l-.505,.010)*.35*(1.-fr); c+=CREAM*(lp*(.55+.45*fr)+lo)*mix(.12,1.,lamp); al=max(al,.30*gs(l-.53,.035)); c+=nl*(lp+lo)*1.3;
  c+=CREAM*gs(length(e*vec2(1.,1.)-vec2(-.40,.36))-.0,.05)*.9*lamp;
  c+=mix(CREAM,GR,.3)*gs(l-.535,.02)*(sing*1.1*(.5+.5*sin(atan(e.y,e.x+1e-4)*2.+t*9.))+rim);
  c+=CREAM*quiv*gs(l-.535,.013)*(.35+.65*pow(.5+.5*sin(atan(e.y,e.x+1e-4)-t*5.),6.));
  // a warm finger tip
  if(hand.w>.0){ vec2 v=p-hand.xy; float q=dot(v,v); c+=vec3(1.,.50,.26)*hand.w*(exp(-q*46.)*.42+exp(-q*9.)*.13)*on; }
  c=c*.92;
  // brass: the ring it stands in, and three short feet
  vec2 s=(p-vec2(0.,.835))*vec2(1.,5.2); float q=length(s)-.60, ring=smoothstep(.030+aa*3.,.030-aa*3.,abs(q)*.8)*(p.y>.835?1.:smoothstep(.995,1.005,r));
  for(int i=-1;i<2;i+=2){ vec2 f=p-vec2(float(i)*(.455+.10*(p.y-.9)),1.08); float wd=mix(.050,.030,smoothstep(.90,1.27,p.y)); float ft=smoothstep(wd+aa,wd-aa,abs(f.x))*step(.90,p.y)*smoothstep(1.285+aa,1.285-aa,p.y); if(ft>0.){ float g=f.x/wd; vec3 m=vec3(.085,.042,.038)+vec3(.80,.44,.25)*gs(g+.35,.30)+vec3(.40,.22,.14)*gs(g-.75,.14); c=mix(c,tone((m*.42)*mix(.18,1.,lamp)+nl*.35),ft); al=max(al,ft); } }
  if(ring>0.){ float g=(abs(q)<.05?q:0.)/.036, x2=p.x/.6; vec3 m=vec3(.095,.048,.040)+vec3(.95,.55,.32)*(gs(x2+.48,.22)*.75+gs(x2-.66,.10)*.35+.10)*(.35+.65*gs(g+.3,.55))+vec3(1.,.86,.66)*gs(x2+.47,.09)*gs(g+.35,.22); c=mix(c,tone((m*.50)*mix(.18,1.,lamp)+nl*.45*(.4+.6*gs(g,.6))),ring); al=max(al,ring); }
  o=vec4(c,al);
}`;

/* ---- the bottles: five different glasses, one shader. q: foot in the middle at the bottom, y up, in units of R ---- */
export const BOTTLE_FS = FS + `uniform int kind; uniform vec4 pos; uniform vec3 C0; uniform vec4 st; uniform float flip,BS;       // pos: foot x y, angle, height. st: fill, hold light, glow, bubbling
float wid(float y){ float h=y/pos.w, w;                                           // half the width at a height
  if(kind==0){ w=mix(.150,.062,smoothstep(.56,.74,h)); w=mix(w,.092,smoothstep(.945,.965,h)); }
  else if(kind==1){ float s=clamp((h-.44)/.28,0.,1.); w=mix(.195,.075,1.-sqrt(1.-s*s)); w=h>.72?.075:w; w=mix(w,.112,smoothstep(.915,.94,h)); }
  else if(kind==2){ w=mix(.226,.168,smoothstep(.76,.86,h)); w=mix(w,.200,smoothstep(.90,.93,h)); }
  else if(kind==3){ w=mix(.175,.062,smoothstep(.50,.66,h)); w=mix(w,.100,smoothstep(.90,.93,h)); }
  else { float b=sin(clamp(h/.66,0.,1.)*2.55+.50); w=.065+.165*max(0.,b)*smoothstep(.78,.50,h); w+=.050*smoothstep(.80,1.,h)*smoothstep(.80,1.,h); w=max(w,.066); }
  float c=.055; return y<c?w-(c-sqrt(max(0.,c*c-(c-y)*(c-y))))*.75:w; }
void main(){
  vec2 s=p-pos.xy; if(flip>0.) s.y=-s.y+.02; float ca=cos(pos.z),sa=sin(pos.z); vec2 q=vec2(ca*s.x+sa*s.y,sa*s.x-ca*s.y)/BS; float H=pos.w, aa=1.1/(K*V.z*BS);
  float ly=q.y; vec2 le=vec2(q.x,(q.y-H)*6.5); float lw=wid(H), ll=length(le), inl=smoothstep(lw+aa*3.,lw-aa*3.,ll);
  float w=wid(clamp(q.y,0.,H)), bot=-.153*sqrt(max(0.,w*w-q.x*q.x))*.9, sl=(wid(clamp(q.y+.01,0.,H))-wid(clamp(q.y-.01,0.,H)))*50., d=(abs(q.x)-w)/sqrt(1.+sl*sl); d=max(d,max(bot-q.y,q.y-H));
  float on=max(smoothstep(aa,-aa,d),inl*step(H-.06,q.y)); if(on<=0.){ o=vec4(0.); return; }
  float th=kind==2?.040:.020, x=clamp(q.x/w,-1.,1.), nzz=sqrt(1.-x*x), in1=smoothstep(-th+aa,-th-aa,d)*smoothstep(th*1.2+bot,th*1.2+bot+aa*2.,q.y);
  vec2 up=vec2(-sa,ca); float tip=clamp(abs(pos.z)/1.83,0.,1.), rest=1.-smoothstep(.0,.25,tip), lv=mix(-H*.36+H*.70*st.x,-.010,tip)+.006*sin(t*5.+q.x*9.)*st.y, hgt=dot(q-vec2(0.,H*.40),up)-lv;
  vec3 nl=near(p), c=vec3(.0075,.0035,.0055)*lamp; float al=.16+.30*abs(x)*abs(x), y=q.y/H;
  // the contents: light goes through and gathers low on the right; along the edge one sees only the dark room
  float sil=texture(nz,vec2(q.x*.5+float(kind)*.3,q.y*.4-.02*t)).r, deep=1.-.25*nzz;
  float thru=.16+.95*gs(x-.40,.36)*(.55+.75*smoothstep(.62,.02,y))+.30*gs(x+.20,.55)+.55*exp(-dot(vec2(x-.15,(y-.06)*5.),vec2(x-.15,(y-.06)*5.))*1.3); thru*=mix(.30,1.,smoothstep(1.,.74,abs(x)))*mix(.72,1.,smoothstep(.95,.3,y));
  vec3 C1=pow(C0,vec3(1.,1.12,1.12)*(1.25-.35*min(1.,thru))), b=C1*thru*1.12;
  float mb=rest*(.153*sqrt(max(0.,w*w-q.x*q.x))), liq=in1*smoothstep(aa,-aa,hgt+mb*.0);
  if(kind==0){ float cs=0.; for(int i=0;i<4;i++){ float fi=float(i), ro=h1(vec2(fi,4.)), dn=17.+9.*ro, sp=.16+.09*ro, yy=q.y*dn-t*sp*dn*(1.+2.*st.w)+fi*3.7, n0=floor(yy), cy=fract(yy)-.5, jy=(h1(vec2(n0,fi))-.5)*.5, cx=-.092+.060*fi+.02*(ro-.5)+.016*(h1(vec2(n0,fi+5.))-.5)+.005*sin(q.y*40.+fi+t*3.); float rr=.12+.15*h1(vec2(n0,fi+2.))*(.5+q.y); vec2 v=vec2((q.x-cx)*dn,cy-jy); float l=length(v); cs+=smoothstep(rr+.07,rr,l)*(.16+.60*smoothstep(rr*.3,rr,l)+1.1*smoothstep(rr*.5,rr*.1,length(v-vec2(-rr*.35,rr*.35))))*step(h1(vec2(n0,fi+9.)),.72)*step(q.y,H*.58); } b+=vec3(1.,.88,.58)*cs*(.25+.5*thru)+C0*.10*gs(hgt,.03)*2.; }
  else if(kind==1){ float f=texture(nz,vec2(q.x*.9+sil*.7,q.y*.35-.012*t)).a, g=smoothstep(.34,.66,f); b*=.38+1.35*g*g; b+=vec3(1.,.84,.93)*pow(smoothstep(.42,.66,f),4.)*.30*thru; }
  else if(kind==2){ float f=texture(nz,q*.55+vec2(.01*t,-.018*t)).r, m=smoothstep(.34,-.04,-hgt); b=mix(b*(.7+.6*f),vec3(.62,.70,.80)*(.10+.95*f*thru),m*.72); b+=C0*.55*exp(-dot(q-vec2(0.,H*.26),q-vec2(0.,H*.26))*70.); }
  else if(kind==3) b=vec3(.005,.009,.009)+C0*.05*thru;
  else { float ph=t*.38; vec2 dc=vec2(.018*sin(t*.5),H*(.29+.13*sin(ph))); float dr=.098; vec2 v=(q-dc)/dr*vec2(1.+.06*cos(ph),1.-.06*cos(ph)); float l=length(v); b=mix(vec3(.62,.22,.10),C0,.35)*thru*.50; b*=1.-.35*gs(length(v-vec2(.3,-.4)),1.1); if(l<1.){ float z=sqrt(1.-l*l); vec3 n=vec3(v.x,-v.y,z); float df=max(0.,dot(n,L)), tr=max(0.,dot(n,normalize(vec3(.55,.68,.25)))); vec3 g=C0*(.10+.60*df*df+1.15*tr*tr)*1.10+CREAM*smoothstep(.24,.12,length(v-vec2(-.42,.46)))*1.2; b=mix(b,g,smoothstep(1.,1.-aa*16.,l)); } }
  b*=mix(.18,1.,lamp); c=mix(c,b,liq); al=mix(al,.97,liq);
  // its surface, seen from a little above
  float e0=length(vec2(q.x/max(.02,w-th),hgt/max(.01,(w-th)*.153))); float top=rest*in1*smoothstep(1.02,.97,e0); c=mix(c,(kind==2?vec3(.45,.52,.62):C0)*(.16+.50*smoothstep(.8,-.8,x))*mix(.2,1.,lamp),top*.85); al=max(al,top*.9); c+=mix(CREAM,C0,.4)*(gs(hgt,.005)*(1.-rest)*.5+rest*gs(e0-1.,.05)*step(hgt,.004)*(.15+.5*smoothstep(.5,-.8,x)))*in1*lamp;
  if(kind==3){ al=max(al,in1*.97); float br=.75+.25*sin(t*1.1), run=smoothstep(.05,.10,q.y)*smoothstep(H*.56,H*.50,q.y); c+=vec3(.60,1.,.84)*smoothstep(.011+aa,.011-aa,abs(q.x-.002))*run*2.1*br+C0*(exp(-abs(q.x)*30.)*.55*smoothstep(.0,.12,q.y)*smoothstep(H*.66,H*.46,q.y))*br; c+=C0*gs(ll-lw*.7,.03)*.5*inl; }
  // the glass: dark where it is thick, lit along the left, and the lamp's window drawn out long
  c*=1.-.62*gs(d+th*.45,th*.50); al=max(al,.52*gs(d+th*.5,th*.55)); float lit=smoothstep(.2,-1.,x);
  c+=(CREAM*(gs(d+.0055,.0045)*(.006+.60*lit)+gs(d+.0055,.0040)*.20*smoothstep(.6,1.,x))+C0*gs(d+.009,.010)*smoothstep(.5,1.,x)*(kind==3?.1:.34))*lamp+nl*gs(d+.008,.012)*.9;
  float e1=kind==2?.70:kind==4?.50:.50, hb=smoothstep(.06,.16,y)*smoothstep(e1,e1-.16,y); c+=vec3(1.,.87,.70)*(smoothstep(.060,.030,abs(x+.62))*.62+smoothstep(.030,.012,abs(x+.46))*.22)*hb*(1.-.75*gs(y-.33,.014))*(.55+.45*y/e1)*lamp; c+=CREAM*gs(x-.78,.035)*hb*.12*lamp;
  float sh=gs(y-e1-(kind==2?.07:.085),.035)*gs(x+.42,.20); c+=CREAM*sh*.42*lamp; c+=CREAM*gs(x+.50,.14)*smoothstep(.74,.80,y)*smoothstep(.97,.90,y)*.30*lamp;
  c+=CREAM*gs(q.y-bot-.012,.007)*(.04+.30*gs(x-.38,.30)+.10*lit)*lamp+C0*gs(q.y-bot-.030,.020)*(.15+.9*gs(x-.3,.5))*.42*lamp*(kind==3?.15:1.);
  // the lip
  if(q.y>H-.06){ float ins=smoothstep(lw-.018,lw-.026,ll), lp=gs(ll-lw+.010,.009); c=mix(c,vec3(.016,.008,.012)+(kind==2?vec3(.20,.25,.32)*lamp*(.5+sil):C0*.05),ins*.88); al=max(al,inl*.72); c+=CREAM*lp*(.16+.85*smoothstep(.2,-.9,q.x/lw)+.22*gs(q.x/lw-.75,.2))*mix(.15,1.,lamp); }
  c+=(C0*.55+CREAM*.20)*st.y*(gs(d+.01,.03)*.7+.07);
  float fade=flip>0.?.34*exp(-max(0.,s.y)*5.5)*smoothstep(-.02,.04,s.y):1.; o=vec4(tone(c)*on*al*fade,on*al*fade);
}`;

/* ---- what falls ---- */
export const POUR_VS = HEAD + `layout(location=0) in vec4 a; layout(location=1) in vec4 b; uniform vec4 V; uniform vec2 W; out vec2 q; out vec4 c;
void main(){ vec2 s=V.xy+a.xy*V.z; q=a.zw; c=b; gl_Position=vec4(s.x/W.x*2.-1.,1.-s.y/W.y*2.,0.,1.); }`;
export const POUR_FS = HEAD + BASE + `in vec2 q; in vec4 c; out vec4 o; uniform vec3 pal[5];
void main(){ int k=int(c.x+.5); float x=q.x, z=sqrt(max(0.,1.-x*x)), e=smoothstep(1.,.80,abs(x)), y=q.y; vec3 C0=pal[k], f; float al=.92;
  float n=texture(nz,vec2(x*.12+.3*c.x,y*.35-t*1.3)).b, lt=.25+.75*smoothstep(.7,-.8,x);
  f=C0*(.28+.80*gs(x-.35,.40))+CREAM*(gs(x+.45,.13)*.85+gs(x-.78,.08)*.22);
  if(k==0){ f=C0*(.45+.9*gs(x-.3,.5))+CREAM*(gs(x+.4,.2)*.8+smoothstep(.62,.72,n)*1.1); al=.80; }
  if(k==1){ float w=texture(nz,vec2(x*.10+.5,y*.55-t*.55)).a; f=C0*(.35+1.1*smoothstep(.35,.65,w))+CREAM*gs(x+.45+.3*(w-.5),.15)*.8; }
  if(k==2){ float w=texture(nz,vec2(x*.16,y*.38-t*.42)).r*.6+texture(nz,vec2(x*.30,y*.9-t*.9)).g*.4; f=mix(vec3(.80,.86,.92)*(.30+.55*lt),C0*1.25,gs(x,.30)*.75); al=.72*(.4+.9*w); e=smoothstep(1.,.1,abs(x)+.5*(w-.5)); }
  if(k==3){ f=mix(C0*1.6,vec3(.85,1.,.9)*1.8,gs(x,.5)); al=1.; }
  f=f*(k==3?1.:mix(.22,1.,lamp)); e*=c.w; o=vec4(tone(f)*al*e,al*e); }`;

/* ---- everything small: one instanced quad. i2: width, kind, two extras ---- */
export const DOT_VS = HEAD + `layout(location=0) in vec2 a; layout(location=1) in vec4 i0; layout(location=2) in vec4 i1; layout(location=3) in vec4 i2; uniform vec2 W; uniform vec4 V; uniform float K;
out vec2 q,g; flat out vec4 c; flat out vec4 k;
void main(){ vec2 x=i0.zw, y=vec2(-x.y,x.x)/max(1e-5,length(x))*i2.x; g=i0.xy+a.x*x+a.y*y; vec2 s=V.xy+g*V.z; gl_Position=vec4(s.x/W.x*2.-1.,1.-s.y/W.y*2.,0.,1.); q=a; c=i1; k=vec4(i2.y,1.3/(length(x)*V.z*K),i2.zw); }`;
// 0 glow  1 drop  2 thin ring  3 bubble in the liquid  4 spark  5 foam  6 what lies under the foam  7 pearl  8 smoke ring  9 fog  10 shadow  11 dust  12 leaping ball
export const DOT_FS = HEAD + BASE + `in vec2 q,g; flat in vec4 c,k; out vec4 o;
void main(){ float r=dot(q,q), l=sqrt(r); int n=int(k.x+.5); if(l>=1.) discard; float z=sqrt(1.-min(r,1.)), e=smoothstep(1.,1.-max(.04,k.y*1.6),l);
  if(n==0) o=vec4(c.rgb*max(0.,exp(-r*3.6)-.0273),0.);
  else if(n==1){ float a=smoothstep(1.,1.-max(.25,k.y*2.),l); o=vec4((c.rgb*(.35+.65*l*l)+CREAM*exp(-dot(q+vec2(.34,.38),q+vec2(.34,.38))*9.)*.9)*a*mix(.25,1.,lamp),a*.55)*c.a; }
  else if(n==2){ float w=max(k.y*1.2,c.a); o=vec4(c.rgb*exp(-pow((l-.86)/w,2.)*(l>.86?2.5:1.))*smoothstep(1.,.95,l),0.); }
  else if(n==3){ float w=max(k.y*1.2,.15), ri=exp(-pow((l-.80)/w,2.)); vec3 f=CREAM*ri*(.30+.60*smoothstep(.6,-.8,dot(q,vec2(.6,.7))))+CREAM*exp(-dot(q+vec2(.34,.40),q+vec2(.34,.40))*26.)*.9; f*=mix(.20,1.,lamp); f+=mix(c.rgb,CREAM,.3)*k.z*(.9*ri+.9*exp(-r*2.5)); o=vec4(f*c.a,(.10*e+.18*ri)*c.a); }
  else if(n==4) o=vec4((mix(c.rgb*1.3,vec3(1.,.95,.82),exp(-r*9.))*exp(-r*5.)*1.25)*c.a*smoothstep(1.,.7,l),0.);
  else if(n==5){ vec3 nn=vec3(q,z); float li0=k.z, big=step(.5,fract(k.w)), id=floor(k.w)/255.; vec3 gr=pow(c.rgb,vec3(.4545)), hi=vec3(1.,.965,.925), dp=gr*.58+vec3(.06,.03,.05);
    float s=clamp(li0+.20*dot(nn,L)-.02,0.,1.); vec3 f=mix(dp,mix(gr,hi,.78),s); float ri=gs(l-.84,.13); f=mix(f*(1.-.22*ri*0.),mix(f,hi,.60),ri*(.35+.65*s)); f*=1.-.30*smoothstep(.90,1.,l)*(1.-s*.4);
    float a=mix(.90,.40,big)+.5*ri*big; f+=hi*smoothstep(.30,.16,length((q+vec2(.36,.42))*mat2(.8,-.6,.6,.8)*vec2(1.,1.6)))*(.18+.62*s); f+=hi*.16*smoothstep(.25,.10,length(q-vec2(.42,.46)));
    f*=mix(.20,1.,lamp); f+=mix(gr,CREAM,.30)*c.a*(.28+.62*ri+.30*(1.-s))*.9; vec3 nl=near(g); f+=nl*.22; a*=e; o=vec4(f*a,a); }
  else if(n==6){ vec3 gr=pow(c.rgb,vec3(.4545)), f=mix(gr*.55+vec3(.06,.03,.05),mix(gr,vec3(1.,.96,.92),.66),k.z*.85)*mix(.20,1.,lamp)+c.rgb*c.a*.55; float a=smoothstep(1.,.55,l)*.96; o=vec4(f*a,a); }
  else if(n==7){ vec3 nn=vec3(q,z); float df=max(0.,dot(nn,L)), tr=max(0.,dot(nn,normalize(vec3(.55,.68,.25)))), hd=k.z; vec3 f=c.rgb*(.10+.65*df*df+.95*tr*tr*(1.-.6*hd))*1.3; f=mix(f,c.rgb*vec3(.70,.66,.74)*(.16+.95*df),hd*.7); f+=CREAM*smoothstep(.32,.20,length(q+vec2(.38,.44)))*mix(1.1,.25,hd); f*=mix(.22,1.,lamp); f+=mix(c.rgb,vec3(1.,.72,.32),exp(-r*2.5))*c.a*(.25+1.6*exp(-r*2.4)); o=vec4(tone(f)*e,e)*k.w; }
  else if(n==12){ vec3 nn=vec3(q,z); float df=max(0.,dot(nn,L)), tr=max(0.,dot(nn,normalize(vec3(.55,.68,.25)))); vec3 f=c.rgb*(.20+.50*df*df+1.10*tr*tr)*1.35+c.rgb*vec3(1.,.55,.4)*.28*pow(1.-z,2.)+CREAM*(smoothstep(.20,.13,length((q+vec2(.44,.50))*vec2(1.,1.3)))*1.2+.25*gs(l-.93,.05)*smoothstep(.2,-.9,dot(q,vec2(.6,.75)))); f*=mix(.20,1.,lamp); f+=mix(c.rgb,vec3(1.,.72,.30),exp(-r*2.2)*.75)*c.a*(.30+2.2*exp(-r*2.2)); float a=e*smoothstep(.006,-.006,g.y-k.w-k.z*.153*sqrt(max(0.,1.-q.x*q.x))); o=vec4(tone(f)*a,a); }
  else if(n==8){ vec2 d=q/max(l,1e-3); float n1=texture(nz,d*.16+vec2(k.w,l*.22-t*.06)).r, n2=texture(nz,d*.34+vec2(l*.3+t*.05,k.w)).g, b=gs(l-.66+.10*(n2-.5),.105+.075*n1)*smoothstep(1.,.84,l); b*=.50+.50*smoothstep(.28,.62,n1*.55+n2*.55); float sh=.45+.55*smoothstep(.8,-.8,q.x+q.y*.8)+.30*gs(l-.55,.08)*step(0.,q.y);
    vec3 f=mix(c.rgb*.45,vec3(1.,.94,.88),.80)*(.42+.62*sh)*mix(.16,1.,lamp)+c.rgb*k.z*.9; float al=min(1.,b*1.05)*c.a*.88; o=vec4(f*al,al); }
  else if(n==9){ float a=pow(max(0.,1.-r),1.6)*c.a; o=vec4(c.r*a,c.g*a,k.z*a,0.); }
  else if(n==10) o=vec4(0.,0.,0.,c.a*exp(-r*3.)*smoothstep(1.,.7,l));
  else o=vec4(CREAM*exp(-r*5.)*c.a*lamp,0.);
}`;

/* ---- fog ---- */
export const FOG_FS = FS + `uniform sampler2D F; uniform float back; uniform vec3 GR;
float den(vec2 w){ vec4 f=texture(F,w); return 2.*(back>.5?f.g:f.r); }
void main(){ vec2 s=V.xy+p*V.z, w=vec2(s.x/W.x,1.-s.y/W.y); float lay=smoothstep(.95,1.25,p.y); vec2 q=p*vec2(1.,mix(1.,2.4,lay)), dr=vec2(.020*t,-.014*t), wr=texture(nz,q*.17+dr*.7).rg-.5;
  w+=(texture(nz,q*.30-dr).ba-.5)*vec2(.16,.10)*V.z/W; float d=den(w); if(d<.006){ o=vec4(0.); return; }
  float n1=texture(nz,q*.26+wr*.34+dr).r, n2=texture(nz,q*.58-wr*.50-dr*1.9).g, n3=texture(nz,q*.52+wr*.3+dr*1.2).b, n=n1*.46+n2*.36+n3*.22-.5;
  float thick=max(0.,d*(1.+2.6*n)-.10*(1.-min(1.,d))), a=1.-exp(-thick*1.35); vec2 to=vec2(-.10,.11)*V.z/W; float s1=den(w+to)*.8+den(w+to*2.3)*.5, sh=clamp(exp(-s1*.62)*1.25+n*1.5,0.,1.);
  vec3 cold=mix(GR,vec3(.52,.36,.48),.62)*.50, c=mix(cold,vec3(1.,.935,.875),sh*.92)*mix(.10,1.,lamp); float g=min(1.5,2.*texture(F,w).b/max(.10,d)); c+=mix(GR,CREAM,.16)*g*(.35+.85*a)*(.7+1.2*max(0.,n+.3)); c+=near(p)*.35;
  a*=.88; o=vec4(c*a,a); }`;

export const LAY_FS = FS + `uniform sampler2D F;
void main(){ vec2 s=V.xy+p*V.z; o=texture(F,vec2(s.x/W.x,1.-s.y/W.y)); o.rgb+=(h1(gl_FragCoord.xy)-.5)/200.*o.a; }`;

/* ---- the ball of fog on the mouth, and when it lets go: the moon ---- */
export const DOME_FS = FS + `uniform vec4 D; uniform vec3 GR; uniform vec2 torn;      // D: x y radius light. torn: how far, free
void main(){ vec2 v=(p-D.xy)/D.z; float aa=1.3/(D.z*K*V.z), wob=.010*sin(atan(v.y,v.x+1e-4)*3.+t*5.)+.007*sin(atan(v.y,v.x+1e-4)*5.-t*7.), r=length(v)*(1.+wob), on=smoothstep(1.,1.-aa*1.5,r);
  float lipY=-1.2; if(torn.y<.5&&p.y>lipY+.0){ vec2 e=(p-vec2(0.,-1.2))*vec2(1.,6.53); on*=smoothstep(.50,.47,length(e)); } if(on<=0.){ o=vec4(0.); return; }
  float z=sqrt(max(0.,1.-min(1.,r*r))); vec2 b=v/(1.+z*.9); float a1=t*.16; vec2 sp=vec2(b.x+a1,b.y); vec2 wr=texture(nz,sp*.30+.5).rg-.5; float n=texture(nz,sp*.34+wr*.5+vec2(.05*t,0.)).r*.6+texture(nz,sp*.75-wr*.6-vec2(.03*t,.02*t)).g*.42+.12*(texture(nz,sp*1.6).b-.5);
  float fill=smoothstep(.22,.62,n+.16*v.y+.14), lt=clamp(.30+.75*dot(vec3(v,z),L),0.,1.);
  vec3 milk=mix(GR,vec3(1.,.94,.89),.72); vec3 f=mix(mix(GR,vec3(.5,.36,.46),.5)*.45,milk,clamp(.10+.95*fill,0.,1.)*(.40+.60*lt))*(.48+.58*lt)*mix(.10,1.,lamp); float al=.55+.42*fill*(.5+.5*z);
  float G=D.w; f=mix(f,mix(pow(GR,vec3(.4545))*.62,vec3(1.,.975,.89),.25+.70*fill)*(.40+.42*z+.18*fill),G); al=mix(al,.97,G);
  float rim=pow(1.-z,3.); f+=milk*rim*(.25+.70*smoothstep(.5,-.9,dot(v,vec2(.6,.75)))+.25*smoothstep(.6,1.,dot(v,vec2(.7,.7))))*mix(.25,1.,lamp)*.8; al=max(al,rim*.7);
  vec2 h=v-vec2(-.46,-.50); h=vec2(.72*h.x-.69*h.y,.69*h.x+.72*h.y); h.y+=h.x*h.x*.5; vec2 w=abs(h)-vec2(.20,.070); float win=smoothstep(.02,-.01,max(w.x,w.y))*(1.-.8*smoothstep(.016,.006,abs(h.x))); f+=vec3(1.,.88,.72)*win*.55*lamp*(1.-.7*G);
  if(torn.x>0.){ float y=.5+.5*dot(normalize(v+1e-4),vec2(-.45,.89)); float cut=texture(nz,v*.3).r*.5+(1.-r)*.3+y*.6; float k=smoothstep(torn.x*1.35-.06,torn.x*1.35+.06,cut); al*=k; f+=milk*k*(1.-k)*2.; }
  o=vec4(f*al*on,al*on); }`;

/* ---- the crystal: first arrival over grains that all point away from the finger ---- */
export const GRAIN_FS = FS + `uniform vec4 g[170]; uniform float half0;
void main(){ float b1=9.,b2=9.,sg=1.; int id=0; for(int i=0;i<170;i++){ if(g[i].z>=b2) continue; vec2 d=p-g[i].xy; float c=cos(g[i].w),s=sin(g[i].w); vec2 q=abs(vec2(c*d.x+s*d.y,-s*d.x+c*d.y))*(i==0?vec2(1.6):vec2(.6,4.6)); float a=g[i].z+.55*max(q.x*.866+q.y*.5,q.y); if(a<b1){ b2=b1; b1=a; id=i; sg=-s*d.x+c*d.y>0.?1.:-1.; } else b2=min(b2,a); }
  float e=h1(vec2(id,2.7))*6.283, tl=.18+.36*h1(vec2(id,7.1)); vec2 pe=vec2(-sin(g[id].w),cos(g[id].w))*sg*(id==0?0.:.42); vec3 n=normalize(vec3(cos(e)*tl*.75+pe.x,sin(e)*tl*.75+pe.y,1.));   // a needle has a ridge: its two sides turn from each other
  float arr=half0>.5?b1:b1/2.; o=vec4(arr,n.xy*.5+.5,exp(-(b2-b1)*60.)); }`;
export const CRYSTAL_FS = FS + MATTER + `uniform sampler2D X; uniform float TT,ball,scl,sy0; uniform vec4 bc; uniform vec2 tip; uniform vec4 bl[16]; uniform int nb; uniform vec3 OILC,GR;
// one look for the frozen mass, for what it shrinks to, and for the stone. mp: place in the ball, k: 0 mass, 1 stone
vec3 frozen(vec2 mp,float k,float body0,float aa,out float al){
  float mz=sqrt(max(0.,1.-min(1.,dot(mp,mp)))), fuse=1.-smoothstep(0.,.9,k); vec3 bn=vec3(mp,mz); vec4 x=texture(X,mp*vec2(.5,-.5)+.5); float arr=x.r*scl; vec3 fn=vec3((x.gb*2.-1.),0.); fn.z=sqrt(max(.1,1.-dot(fn.xy,fn.xy)));
  float fz=smoothstep(TT+.012,TT-.004,arr), front=(exp(-abs(TT-arr)*120.)+.35*exp(-max(0.,TT-arr)*22.)*step(arr,TT))*step(TT,1.6);
  Mat m=matter(mp,fn.xy*.17*fz*fuse); vec3 w=body(m,mp,mz);
  // ice: the same colours, cut. Each facet shows another place and takes the light its own way
  vec2 lv=normalize(vec2(-.5,-.55)+tip*1.1); float sd=.46+1.12*pow(max(0.,dot(fn,normalize(vec3(lv,.75)))),4.), gl=pow(max(0.,dot(normalize(fn+bn*.30),normalize(vec3(lv*.8,1.)+vec3(0.,0.,.25)))),34.);
  vec3 ic=(w*.80+m.c*.18*lamp)*sd*1.38+mix(vec3(.55,.66,.90),m.c,.5)*.045*sd*lamp+CREAM*(gl*.42+pow(x.a,3.)*.07*sd)*lamp; ic+=mix(m.c,CREAM,.3)*ing.w*.18*sd;
  vec3 c=mix(w,ic,fz*fuse); c=mix(c,w*1.25,(1.-fuse)); c+=mix(vec3(.85,.93,1.),CREAM,.4)*front*.75*fuse;
  for(int i=0;i<nb;i++){ vec2 v=(mp-bl[i].xy-fn.xy*.05*fz*fuse)/bl[i].z; float l=length(v); if(l<1.){ vec3 n=vec3(v,sqrt(1.-l*l)); float df=max(0.,dot(n,L)),tr=max(0.,dot(n,normalize(vec3(.55,.68,.25)))); vec3 b=OILC*(.24+.5*df*df+tr*tr)*mix(1.,sd,fz*fuse)*lamp*1.4+OILC*ing.w*.5*n.z+CREAM*smoothstep(.20,.12,length(v+vec2(.4,.46)))*lamp*.7; c=mix(c,b,smoothstep(1.,.95,l)*.94); } }
  float ph=smoothstep(.05,.8,k); vec3 st=c*(.34+.95*max(0.,dot(bn,L))+.55*pow(max(0.,dot(bn,normalize(vec3(.5,.62,.3)))),2.)); vec2 h=mp-vec2(-.40,-.48); st+=CREAM*(smoothstep(.215,.15,length(h*vec2(1.05,1.4)))*1.15+.18*exp(-dot(h,h)*7.))*lamp; st*=.30+.70*smoothstep(1.,.62,length(mp)); st+=vec3(.95,.55,.38)*pow(1.-mz,3.)*.10*lamp; 
  st+=mix(vec3(1.,.88,.94),m.c,.35)*ing.y*.16*pow(max(0.,dot(normalize(bn+.35*vec3(m.n.xy*2.,0.)),normalize(vec3(.35,-.35,.9)))),6.); // soap: pearly
  if(ing.x>.02){ vec2 q=mp*9.; vec2 i=floor(q),f=q-i; for(int yy=-1;yy<2;yy++) for(int xx=-1;xx<2;xx++){ vec2 g=vec2(xx,yy); vec2 r=g+h2(i+g)-f; float rr=.10+.14*h1(i+g+5.); if(h1(i+g+9.)<.55*ing.x){ float l=length(r)/rr; st+=CREAM*(smoothstep(1.,.75,l)*smoothstep(.35,.85,l)*.22+smoothstep(.4,.1,length(r/rr+vec2(.3,.35)))*.35)*lamp; } } }   // fizz: seed bubbles
  c=mix(c,st,ph); al=1.; return c; }
void main(){
  float aa=1.1/(K*V.z*bc.z), k=ball, c0; vec2 mp=(p-bc.xy)/bc.z; float al=1.;
  // from the liquid's shape to a ball
  float hw=sqrt(max(.02,.912-sy0*sy0)), ell=hw*.153*sqrt(max(0.,1.-mp.x*mp.x/(hw*hw))), sk=smoothstep(0.,.45,k);
  float body=max(length(mp)-mix(.955,1.,k),mix(sy0-ell,-1.05,sk)-mp.y); body=max(body,length(mp)-1.); float cov=smoothstep(aa,-aa,body); if(cov<=0.){ o=vec4(0.); return; }
  vec3 c=frozen(mp,k,body,aa,al); if(k<.45){ float top=mp.y-sy0-ell, tp=smoothstep(.006,-.006,top)*(1.-sk); c=mix(c,c*.72+CREAM*lamp*(.05+.16*smoothstep(.5,-.7,mp.x)),tp); c+=CREAM*(gs(top,.008)*.9+gs(mp.y-sy0+ell,.006)*.3)*lamp*(1.-sk)*(.25+.75*smoothstep(.75,-.6,mp.x)); c*=mix(mix(.35,1.,smoothstep(0.,.035,.955-length(mp))),1.,k*2.2); }
  o=vec4(tone(c)*cov,cov); }`;
// The crystals that stand up out of it, the nearest first: six-sided, clear towards the point, with the brew's own picture caught in the foot.
export const SPIRE_FS = FS + MATTER + `uniform vec4 s0[16],s1[16]; uniform int ns; uniform vec2 tip; uniform float ball,sy0; uniform vec3 GR;      // s0: foot, towards the point. s1: half width, grown, own number
void main(){
  float aa=1.2/(K*V.z); o=vec4(0.); vec2 lv=normalize(vec2(-.5,-.55)+tip*1.1);
  for(int i=ns-1;i>=0;i--){
    float gr=s1[i].y; if(gr<=.01) continue; vec2 d=p-s0[i].xy, ax=s0[i].zw; float L=length(ax); ax/=L; L*=gr; vec2 pe=vec2(-ax.y,ax.x); float s=dot(d,ax), v=dot(d,pe), w=s1[i].x*min(1.,.45+gr), id=s1[i].z; if(abs(v)>w+.02||s>L+.02||s<-.05) continue;
    float cap=min(L,w*(1.9+id)), tp=clamp((L-s)/cap,0.,1.), ap=(id-.5)*.5*w, vv=v-ap*(1.-tp), half0=w*tp, e=min(min(half0-abs(vv),L-s),(s+.018*sqrt(max(0.,1.-v*v/(w*w))))); float on=smoothstep(-aa*.5,aa*.5,e); if(on<=0.) continue;
    float x=vv/max(half0,1e-3), r=(fract(id*7.3)-.5)*.34, b0=-.40+r, b1=.44+r; bool tipf=s>L-cap; float f=x<b0?-1.:x>b1?1.:0.; vec3 n=normalize(vec3(pe*(f*.95+r*.8)+ax*(tipf?.50:0.),f==0.?1.:.62));
    vec2 look=s0[i].xy+vec2(n.x*.30+id*.2-.1,.14+s*.45-n.y*.10); Mat m=matter(clamp(look,-.8,.8),vec2(0.)); float up=clamp(s/max(.05,length(s0[i].zw)),0.,1.);
    float df=max(0.,dot(n,normalize(vec3(lv,.62)))), thr=max(0.,dot(n,normalize(vec3(-lv*.8,.5)))), gl=pow(max(0.,dot(n,normalize(vec3(lv*.9,1.45)))),60.);
    vec3 ic=mix(vec3(.60,.70,.94),GR,.35), c=m.c*(.28+.95*df+.55*thr*thr)*mix(1.45,.95,up)+ic*(.04+.34*df*df)*mix(.35,1.,up); c*=mix(.25,1.,lamp); c+=CREAM*gl*.85*lamp; 
    float ed=min(abs(x-b0),abs(x-b1))*half0, band=gs(s-L+cap+abs(x-.1)*w*.35,.006); c+=mix(vec3(.9,.95,1.),CREAM,.5)*(gs(ed,.0045)*.34+gs(e,.0065)*(.20+.50*smoothstep(.3,-.8,dot(pe*x,-lv)*-1.))+band*.22)*mix(.3,1.,lamp); c+=m.c*ing.w*(.30+.7*up);
    c+=CREAM*.9*exp(-dot(d-ax*L,d-ax*L)*900.)*step(gr,.985);                     // the point is hot while it grows
    float al=mix(.95,.70,up)*on; al=max(al,min(1.,.9*gs(e,.008))*on); o.rgb+=(1.-o.a)*tone(c)*al; o.a+=(1.-o.a)*al; if(o.a>.97) break; }
  o*=1.-smoothstep(.16,.36,ball); }`;
// one stone, supersampled, into its place in the atlas
export const STONE_FS = CRYSTAL_FS.replace(/void main\(\)\{[\s\S]*$/, `uniform float px0;
void main(){ vec4 s=vec4(0.); for(int j=0;j<4;j++) for(int i=0;i<4;i++){ vec2 q=p+(vec2(i,j)-1.5)*.25*px0; float l=length(q); if(l<1.){ float al; vec3 c=frozen(q,1.,0.,.01,al); s+=vec4(tone(c),1.); } } o=s/16.; }`);

export const GEM_FS = FS + `uniform sampler2D S; uniform vec2 cell; uniform vec3 C0; uniform float glow;   // cell: x0 width
void main(){ vec4 s=texture(S,vec2(cell.x+(p.x/2.12+.5)*cell.y,.5-p.y/2.12)); float z=sqrt(max(0.,1.-dot(p,p)));      // a little room is left round each, for its soft edge
  vec3 c=s.rgb*mix(.30,1.,lamp)*(1.+.28*glow)+(s.rgb*s.rgb*.7+C0*.34*s.a)*glow*(.15+.85*z*z); o=vec4(min(c,vec3(1.)),s.a); }`;
