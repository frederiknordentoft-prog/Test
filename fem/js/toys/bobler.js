// Bobler: soap bubbles in a dark room, over a shallow wet dish. Hold to blow, touch to pop.
// World units: y points down, origin top left, the screen is about a million units in area however it is turned.
// One that is blown in the middle of the foam stands in front of it, and floats up along it until it is free to stick.
// A bubble is a circle with shape modes (n = 2..5, each a damped spring) and a film whose thickness gives its colour.
// Where bubbles stick, each point belongs to the one with the least (distance^2 - r^2) / r. That makes every wall an arc
// through the corners, bent by the higher pressure of the smaller one, as in real foam, and three walls always meet.

const MAX = 64, LIVE = 52, COLS = 16, NEAR = COLS - 6, STEP = 1 / 60, SUB = 2, DROPS = 620, MICRO = 90, RINGS = 48, SPRITES = 1400, SF = 11;
const BIG = 150, FULL = 0.40;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const CREAM = [1, 0.945, 0.886];

/* ------------------------------------------------------------------ light */

// Newton's colours: what white light keeps after two reflections that lie a path of 0..2400 nm apart.
const PATH = 2400, LUTN = 512;
function newton() {
  const g = (l, m, a, b) => Math.exp(-0.5 * ((l - m) * (l < m ? a : b)) ** 2), out = new Float32Array(LUTN * 4), S = [];
  for (let l = 400; l <= 700; l += 6) {
    const x = 1.056 * g(l, 599.8, 0.0264, 0.0323) + 0.362 * g(l, 442, 0.0624, 0.0374) - 0.065 * g(l, 501.1, 0.049, 0.0382);
    const y = 0.821 * g(l, 568.8, 0.0213, 0.0247) + 0.286 * g(l, 530.9, 0.0613, 0.0322), z = 1.217 * g(l, 437, 0.0845, 0.0278) + 0.681 * g(l, 459, 0.0385, 0.0725);
    S.push([l, 3.2406 * x - 1.5372 * y - 0.4986 * z, -0.9689 * x + 1.8758 * y + 0.0415 * z, 0.0557 * x - 0.204 * y + 1.057 * z]);
  }
  const sum = [1, 2, 3].map((c) => S.reduce((a, s) => a + s[c], 0));
  for (let i = 0; i < LUTN; i++) {
    const c = [0, 0, 0];
    for (const s of S) { const k = Math.sin(Math.PI * (i / (LUTN - 1)) * PATH / s[0]) ** 2; for (let j = 0; j < 3; j++) c[j] += k * s[j + 1] / sum[j]; }
    for (let j = 0; j < 3; j++) out[i * 4 + j] = Math.max(0, c[j]);
    out[i * 4 + 3] = 1;
  }
  return out;
}

/* ------------------------------------------------------------------ shaders */

const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
`;
const QUAD_VS = HEAD + `layout(location=0) in vec2 a; out vec2 u; void main(){ u=a*.5+.5; gl_Position=vec4(a,0.,1.); }`;
const HASH = `float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
`;
// Tileable noise, baked once: rg two broad fields, b a fine one.
const NOISE_FS = HEAD + HASH + `
in vec2 u; out vec4 o;
float vn(vec2 p,float n,float s){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); vec2 a=mod(i,n),b=mod(i+1.,n);
  return mix(mix(h1(a/n+s),h1(vec2(b.x,a.y)/n+s),f.x),mix(h1(vec2(a.x,b.y)/n+s),h1(b/n+s),f.x),f.y); }
float fb(vec2 p,float n,float s){ float v=0.,a=.5; for(int i=0;i<4;i++){ v+=a*vn(p*n,n,s); n*=2.; a*=.45; s+=3.7; } return v*1.06; }
void main(){ o=vec4(fb(u,6.,.13),fb(u,6.,5.31),fb(u,24.,2.71),1.); }`;

// The room: plum dark, a warm lamp up to the left, a table, and the dish. alpha: 1 where the wall can take coloured light.
const ROOM_FS = HEAD + HASH + `
in vec2 u; out vec4 o; uniform vec2 W; uniform vec4 D; uniform float K;
const vec3 PL=vec3(.1059,.0549,.0941), WA=vec3(.2275,.1216,.1922);
float gs(float x,float w){ x/=w; return exp(-x*x); }
void main(){
  vec2 w=vec2(u.x,1.-u.y)*W, p=w-D.xy; float a=D.z, b=a*.115, px=1./K, ty=D.w;
  vec2 g=(p-vec2(-.10*a,-a*.78))/vec2(a*1.55,a*1.35); vec3 c=mix(PL*.80,WA*1.02,exp(-dot(g,g)*1.1));
  vec2 g2=(w-vec2(W.x*.06,-20.))/vec2(560.,520.); c+=vec3(.105,.050,.034)*exp(-dot(g2,g2)*1.5);
  // the table
  float hz=ty-46., tb=smoothstep(hz-26.,hz+26.,p.y); vec2 gt=(p-vec2(-.15*a,ty+18.))/vec2(a*1.5,150.);
  c=mix(c,mix(PL*.66,vec3(.300,.158,.200),exp(-dot(gt,gt)*1.2)),tb*.94);
  vec2 sh=(p-vec2(a*.16,ty+5.))/vec2(a*.92,27.); c*=1.-.60*exp(-dot(sh,sh)*1.2)*smoothstep(-40.,20.,p.y-ty+30.);
  vec2 s2=(p-vec2(6.,ty+5.))/vec2(a*.36,10.); c*=1.-.72*exp(-dot(s2,s2)*1.1);
  float wall=1.-.55*tb;
  // the dish: dark bronze, with a polished lip and a low foot
  float x=p.x/a, cx=sqrt(max(0.,1.-x*x)), lip=b*cx, und=ty*.80;
  float fq=clamp((p.y-und)/(ty-und),0.,1.), fx=p.x/(a*mix(.20,.27,fq*fq)), foot=smoothstep(1.+.01,1.-.01,abs(fx))*step(und-20.,p.y)*smoothstep(px,-px,p.y-(ty-4.+9.*sqrt(max(0.,1.-fx*fx))));
  if(foot>0.){ vec3 f=vec3(.115,.060,.058)+vec3(.62,.34,.20)*(gs(fx+.52,.22)*.62+gs(fx-.64,.10)*.20)+vec3(.30,.16,.10)*gs(p.y-ty+7.,2.); c=mix(c,f*(.55+.45*smoothstep(und,ty,p.y)),foot); wall*=1.-foot; }
  float ax=abs(x), prof=lip+(und-b)*pow(max(0.,1.-pow(ax,2.3)),.66);      // the underside
  float body=smoothstep(px,-px,p.y-prof)*step(ax,1.)*step(-lip,p.y);
  if(body>0.){ float v=clamp((p.y-lip)/max(1.,prof-lip),0.,1.);
    float hl=gs(x+.50-.10*v,.16)*(1.-.55*v)+.34*gs(x+.18-.04*v,.05)*(1.-v)+.26*gs(x-.72,.07)*(1.-v);
    vec3 f=mix(vec3(.150,.082,.082),vec3(.048,.022,.034),smoothstep(0.,1.,v*.85+.25*max(0.,x)));
    f+=vec3(.70,.37,.20)*hl*.74*smoothstep(0.,.10,v)+vec3(.20,.09,.07)*gs(v-1.,.22)*gs(x+.1,.5);
    f*=1.+.05*(h1(vec2(floor(p.x*.9),3.))-.5);
    c=mix(c,f,body); wall*=1.-body; }
  // the wet inside and the lip
  vec2 e=p/vec2(a,b); float l=max(.05,length(e)), lw=(l-1.)*l/max(1e-5,length(e/vec2(a,b)));
  float in1=smoothstep(px,-px,lw+4.2);
  if(in1>0.){ float t=clamp(e.y*.5+.5,0.,1.);
    vec3 f=mix(vec3(.150,.082,.118),vec3(.055,.026,.046),smoothstep(0.,.9,t));
    f+=vec3(.88,.52,.32)*(gs(e.x+.56,.10)*.62+gs(e.x+.40,.035)*.32)*smoothstep(-1.,-.2,e.y)*smoothstep(1.,.2,e.y);
    float m=(.966-l); f+=vec3(.9,.55,.38)*gs(lw+6.,1.5)*(.22+.40*smoothstep(.3,-.8,e.x));                    // the meniscus
    f*=1.-.38*gs(lw+12.,7.)*step(e.y,0.);
    c=mix(c,f,in1); wall=mix(wall,.0,in1); }
  float ring=smoothstep(3.0+px,3.0-px,abs(lw+1.)); float fr=smoothstep(-.25,.25,e.y);
  vec3 br=vec3(.34,.19,.13)+vec3(1.,.66,.40)*(gs(x+.52,.26)*.86+gs(x-.70,.13)*.34+.10)+vec3(1.,.9,.75)*gs(x+.50,.10)*.5;
  c=mix(c,mix(br*.52,br*(.78+.42*gs(lw+2.2,1.2)),fr),ring*step(ax,1.02)); wall*=1.-ring;
  o=vec4(c,wall);
}`;

const SCREEN_FS = HEAD + HASH + `
in vec2 u; out vec4 o; uniform sampler2D bg,li; uniform vec2 W; uniform vec4 D; uniform float warm,seed;
void main(){
  vec4 c=texture(bg,u); vec3 l=texture(li,u).rgb; l/=1.+.5*max(l.r,max(l.g,l.b)); vec2 w=vec2(u.x,1.-u.y)*W, p=w-D.xy; float b=D.z*.115;
  c.rgb+=l*c.a; c.rgb+=c.rgb*l*.8;
  float t=smoothstep(D.w-60.,D.w+30.,p.y);                             // the table mirrors a little of it
  if(t>0.&&c.a>.01) c.rgb+=texture(li,vec2(u.x,1.-(D.y+D.w-50.-(p.y-D.w)*2.4)/W.y)).rgb*t*c.a*.55*exp(-max(0.,p.y-D.w-20.)/70.);
  float e=dot(p/vec2(D.z*.975,b*.95),p/vec2(D.z*.975,b*.95)); if(e<1.) c.rgb+=texture(li,vec2(u.x,1.-(D.y-30.-p.y*1.6)/W.y)).rgb*.62*smoothstep(1.,.8,e);
  vec2 g=(w-vec2(W.x*.06,-20.))/vec2(900.,820.); c.rgb*=1.+warm*vec3(.62,.42,.28)*exp(-dot(g,g));
  o=vec4(c.rgb+(h1(gl_FragCoord.xy+seed)-.5)/170.,1.);
}`;

// Every bubble is one instance; all it knows lies in its row of the data texture.
const FILM_VS = HEAD + `
layout(location=0) in vec2 a; uniform sampler2D T; uniform vec2 W; uniform vec4 D; uniform float flip;
out vec2 q; out vec2 wp; flat out vec4 f0,f1,f2,f3,f4,f5; flat out int row;
void main(){ row=gl_InstanceID;
  f0=texelFetch(T,ivec2(0,row),0); f1=texelFetch(T,ivec2(1,row),0); f2=texelFetch(T,ivec2(2,row),0); f3=texelFetch(T,ivec2(3,row),0); f4=texelFetch(T,ivec2(4,row),0); f5=texelFetch(T,ivec2(5,row),0);
  float ext=1.03+length(f2.xy)+length(f2.zw)+length(f3.xy)+length(f3.zw); q=a*ext; wp=f0.xy+q*f0.z; if(flip>0.){ wp.y=clamp(2.*flip-wp.y,flip-20.,flip+D.z*.115); q.y=(2.*flip-wp.y-f0.y)/f0.z; }
  gl_Position=vec4(wp.x/W.x*2.-1.,1.-wp.y/W.y*2.,0.,1.); if(flip>0.&&f0.y+f0.z*ext<flip-70.) gl_Position=vec4(2.,2.,0.,1.); }`;
const FILM_FS = HEAD + `
in vec2 q; in vec2 wp; flat in vec4 f0,f1,f2,f3,f4,f5; flat in int row; out vec4 o;
uniform sampler2D T,nz,lut,li; uniform vec3 C[5]; uniform vec2 W; uniform vec4 D; uniform float K,t,flip,warm;
vec2 cm(vec2 a,vec2 b){ return vec2(a.x*b.x-a.y*b.y,a.x*b.y+a.y*b.x); }
const vec3 L=vec3(-.600,-.718,.353), X=vec3(.507,0.,.862), Y=vec3(-.620,.696,.364);
// What the film mirrors: the lamp behind a window with a cross, its glow on the wall, a faint strip of light to the right, the table.
vec3 env(vec3 R,float aa,out vec3 hot){
  float c=dot(R,L); vec3 o=vec3(.050,.021,.038)*(1.1-.5*R.y)+vec3(.95,.44,.24)*.55*exp((c-1.)*2.6);
  vec2 s=vec2(dot(R,X),dot(R,Y))/max(c,.05); float d=max(abs(s.x)-.27,max(s.y-.46,-.26-s.y)), k=.022+aa*2.6, bar=.55*k;   // an arched window, y down
  if(s.y<-.26) d=length(vec2(s.x,s.y+.26))-.27;
  float w=step(.05,c)*smoothstep(k,-k,d)*(1.-.80*smoothstep(.95,.3,k*9.)*max(smoothstep(.018+bar,.018-bar,abs(s.x)),max(smoothstep(.018+bar,.018-bar,abs(s.y+.22)),smoothstep(.018+bar,.018-bar,abs(s.y-.12)))));
  hot=vec3(1.,.83,.62)*(15.+9.*warm)*w; o+=vec3(1.,.55,.30)*1.2*step(.05,c)*exp(-max(d,0.)*4.2);
  vec3 R2=vec3(.905,-.12,.41); c=dot(R,R2); s=vec2(dot(R,vec3(.413,0.,-.911)),R.y+.12)/max(c,.05); vec2 b=abs(s)-vec2(.06,.62);
  o+=vec3(.95,.42,.66)*1.5*step(.05,c)*smoothstep(.16,-.06,length(max(b,0.))+min(max(b.x,b.y),0.)-.05);
  return o+vec3(.62,.25,.18)*.55*smoothstep(.15,1.,R.y); }
// Thickness: drained towards the bottom, stirred by slow eddies. Seen obliquely the path through it is shorter.
// The back film lies a quarter turn off in the same eddies, so both are read at once.
void eddies(vec2 n2,float z,out vec2 a,out vec2 b){
  vec2 s=n2/(1.+z); s=vec2(s.x*f5.z-s.y*f5.w,s.x*f5.w+s.y*f5.z); float g=.55+.45*min(1.,f0.z/90.);
  vec2 sd=vec2(f4.y,f4.y*1.7); a=texture(nz,s*.20*g+sd+vec2(t*.0060,0.)).rg-.5; b=texture(nz,s*vec2(.27,.36)*g+a*.85+sd.yx-t*.0085).rg-.5; }
vec3 film(vec3 n,vec2 a,vec2 b,out float N1){
  float y=n.y+1.5*b.x+.8*a.y, h=max(0.,f4.x*(1.+.40*y)+f4.x*.55*b.y), ct=sqrt(1.-(1.-n.z*n.z)*.565); if(f0.w>1.) h*=smoothstep(0.,.55,y+1.9-3.2*(f0.w-1.));
  vec3 N=texture(lut,vec2(2.66*h*ct/${PATH}.,.5)).rgb; N1=dot(N,vec3(.3,.5,.2));
  // The soap is dyed: its own colour leads, the interference plays round it.
  int k=int(f4.z); vec3 m=C[k], m2=C[(k+1+int(f4.y*7.))%5]; m=mix(m,m2,smoothstep(.05,.42,b.x+a.x*.6+.12));
  return mix(N,m*(.14+1.75*N1),.66); }
float fres(float z){ float k=1.-z; k*=k*(1.-z)*k; return .030+.60*k; }
void main(){
  float r=f0.z, l=length(q), aa=1.2/(r*K); vec2 e=l>1e-4?q/l:vec2(1.,0.), c2=cm(e,e), c3=cm(c2,e);
  float R=dot(f2.xy,c2)+dot(f2.zw,c3)+dot(f3.xy,cm(c2,c2))+dot(f3.zw,cm(c3,c2)); if(l>1.+max(R,0.)) discard;
  float w=9., w2=9.; int nb=int(f5.y);
  for(int i=0;i<nb;i++){ vec4 k=texelFetch(T,ivec2(6+i,row),0); vec2 v=q-k.xy, g=v/k.z-q; float s=.5*((dot(v,v)/k.z-k.z)-l*l+1.)/max(.02,length(g))+k.w; if(s<w){ w2=w; w=s; } else w2=min(w2,s); }
  float px=aa*.84; if(w<-.5*px) discard;
  R=1.+R*smoothstep(0.,.45,min(w,f5.x-q.y+.1)); float d=R-l; if(d<=0.) discard;                // by a wall the outline is the circle, so that the corners meet
  float fl=9., bk=0., arc=0.; if(f5.x<1.){ float m=max(0.,1.-f5.x*f5.x-q.x*q.x), y=.115*sqrt(m); arc=y*r; fl=f5.x+y-q.y; bk=m>0.?smoothstep(aa*1.6,0.,abs(f5.x-y-q.y)):0.; if(fl<=0.) discard; }
  float in0=min(1.,min(d,fl)/aa)*clamp(w/px+.5,0.,1.); w=max(w,0.); if(flip>0.){ vec2 z=(wp-D.xy)/vec2(D.z*.972,D.z*.115*.94); in0*=smoothstep(1.,.9,dot(z,z))*smoothstep(0.,2.,wp.y-D.y-arc); if(in0<=0.) discard; }
  vec2 n2=q/R; float z=sqrt(max(0.,1.-dot(n2,n2))); z=max(z,.02); vec3 n=vec3(n2,z);
  float A=1.,B=1.,torn=0.;
  if(f1.x>0.){ vec3 h=vec3(f1.yz,sqrt(max(0.,1.-dot(f1.yz,f1.yz)))); vec2 v=normalize(n.xy-h.xy+1e-4); float j=(texture(nz,v*.23+f4.y).b-.5)*.9+(texture(nz,v*.9+f4.y).b-.5)*.16, ph=f1.x+j*.34*sin(min(f1.x,3.14));
    float ea=acos(clamp(dot(n,h),-1.,1.))-ph, eb=acos(clamp(dot(vec3(n2,-z),h),-1.,1.))-ph; float j2=aa*2.+.02; A=smoothstep(0.,j2,ea); B=smoothstep(0.,j2,eb);
    torn=A*(exp(-max(0.,ea)*34.)+.08*exp(-max(0.,ea)*6.))+.5*B*exp(-max(0.,eb)*30.); if(A+B<=0.) discard; }
  float na,nbk; vec2 ea0,eb0; eddies(n2,z,ea0,eb0); vec3 fa=film(n,ea0,eb0,na), fb=film(vec3(n2,-z),-ea0.yx,-eb0.yx,nbk); float F=fres(z), G=4.*F/((1.-F)*(1.-F)+1.);
  vec3 Ra=vec3(2.*z*n2,2.*z*z-1.), Rb=vec3(-2.*z*n2,2.*z*z-1.);
  vec3 ra=fa*G, rb=fb*G*.8;
  vec3 ha,hb,ea=env(Ra,aa,ha),eb=env(Rb,aa,hb); float rim=pow(1.-z,2.6), thin=.24+.76*min(1.,rim*3.5);
  vec3 c=A*ra*ea*thin+B*rb*eb*thin*(1.-.5*ra);
  c+=A*mix(ra,vec3(G*na*.9),.55)*ha+B*mix(rb,vec3(G*nbk*.7),.55)*hb*.8;
  // light caught inside the film near the silhouette, and from coloured neighbours
  vec2 uv=vec2(wp.x,W.y-wp.y)/W; vec3 nl=texture(li,uv+vec2(n2.x,-n2.y)*r*.55/W).rgb; nl/=1.+1.4*max(nl.r,max(nl.g,nl.b)); float by=.3+.7*smoothstep(0.,.16,w); rim*=by; float lit=.55-.45*dot(n2,normalize(vec2(.6,.72)));
  c+=(A*fa+B*fb*.6)*(rim*(.16+.62*lit)+.010+nl*rim*2.2);
  c+=A*fa*by*(1.-smoothstep(0.,aa*2.2+.010,d))*(.20+.75*lit);
  // walls: the film seen edge on, thicker where three of them meet
  float lw=.75/r+aa*.75, wl=exp(-w*w/(lw*lw)*.7)*(f1.x>0.?.25:1.), pb=exp(-(w+w2)*r*.11)+exp(-(w+d)*r*.13);
  c+=fa*(wl*(.22+.38*lit)+exp(-w*r*.09)*(.03+.07*lit))+vec3(1.,.74,.54)*wl*(.03+.42*pb*lit);
  if(f5.x<1.){ c+=vec3(1.,.72,.52)*(smoothstep(aa*2.6,0.,fl)*(.16+.55*lit)+bk*.10)+fa*exp(-fl*r*.10)*.10; }
  c+=(fa*.9+vec3(1.,.8,.6)*.35)*torn;
  c+=f1.w*(fa*.55*(.35+rim*2.)+vec3(1.,.62,.36)*.10);
  c*=1.-.22*(f1.x>0.?1.:f4.w); float al=(A+B)*.5*(f4.w*.50+.05+.30*rim+.10*wl+.10*(1.-smoothstep(0.,.05,w)));
  c=pow(1.-exp(-c*1.85),vec3(.4545)); float v=in0*min(1.,f0.w); if(flip>0.) v*=.46*exp(-(wp.y-D.y-arc)/24.);
  if(f1.x>0.){ float k=max(smoothstep(.55,.05,w),f5.y>1.5?.85:0.), e=max(c.r,max(c.g,c.b)); c*=1.-.45*k; al=max(al,.6*k*(A+B)*.5*min(1.,e*1.3)); }
  o=vec4(c*v,min(1.,al)*v);
}`;

// kind 0 soft glow, 1 droplet, 2 thin ring, 3 tiny bubble, 4 light that a bubble throws on the wall
const DOT_VS = HEAD + `
layout(location=0) in vec2 a; layout(location=1) in vec4 i0; layout(location=2) in vec4 i1; layout(location=3) in vec3 i2; uniform vec2 W; uniform float K;
out vec2 q; flat out vec4 c; flat out vec2 k;
void main(){ vec2 x=i0.zw, y=vec2(-x.y,x.x)/max(1e-3,length(x))*i2.x, p=i0.xy+a.x*x+a.y*y; gl_Position=vec4(p.x/W.x*2.-1.,1.-p.y/W.y*2.,0.,1.); q=a; c=i1; k=vec2(i2.y,1.3/(length(x)*K)); }`;
const DOT_FS = HEAD + `
in vec2 q; flat in vec4 c; flat in vec2 k; out vec4 o;
void main(){ float r=dot(q,q), l=sqrt(r), g; vec3 h=vec3(0.);
  if(k.x<.5) g=max(0.,exp(-r*3.6)-.0273);
  else if(k.x<1.5){ g=smoothstep(1.,1.-max(.25,k.y*2.),l)*(.35+.65*l*l); h=vec3(1.,.86,.68)*exp(-dot(q-vec2(-.34,-.38),q-vec2(-.34,-.38))*9.)*c.a*1.2; }
  else if(k.x<2.5){ float w=max(k.y*1.2,c.a); g=exp(-pow((l-.86)/w,2.)*(l>.86?2.5:1.))*smoothstep(1.,.95,l); }
  else if(k.x<3.5){ float w=max(k.y*1.1,.10); g=exp(-pow((l-.84)/w,2.))*(.55+.45*dot(q,vec2(-.6,-.7)))+.06*step(l,.84); h=vec3(1.,.88,.72)*exp(-dot(q-vec2(-.34,-.4),q-vec2(-.34,-.4))*40.)*c.a; }
  else g=smoothstep(1.,.62,l)*(.34+.66*smoothstep(.15,.74,l));
  o=vec4(c.rgb*g+h,k.x>.5&&k.x<1.5?g*c.a*.25:0.); }`;

/* ------------------------------------------------------------------ toy */

let able = 2;                                             // pixel density this iPad was found to manage, kept between visits
function create(host, ctx) {
  const snd = ctx.snd, note = snd.note, calm = !!ctx.calm, pal = ctx.colors.map(hex), rnd = Math.random;
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;background:#1B0E18';
  host.appendChild(canvas);

  /* ---- the world ---- */
  let width = 1, height = 1, S = 1, W = 1000, H = 1000, dx = 500, dy = 800, da = 330, table = 90, quality = able, dpr = 1;
  function layout() {
    width = host.clientWidth || 1; height = host.clientHeight || 1;
    S = Math.max(0.64, Math.sqrt(width * height) / 1000); W = width / S; H = height / S;
    da = Math.min(W * 0.43, 250 + 0.11 * W); table = da * 0.27; dx = W / 2; dy = H - table - 50 - Math.max(0, H - 900) * 0.16;
  }

  /* ---- bubbles ---- */
  const ANG = 40, outline = new Float32Array(ANG);
  const all = [], pool = [], bond = new Float32Array(MAX * MAX), free = [];
  for (let i = MAX - 1; i >= 0; i--) free.push(i);
  let clock = 0, lively = 0, over = -1, seed = rnd() * 100, muted = true;

  function add(x, y, r, k = pick(), parent = null) {
    if (!free.length) return null;
    const b = pool.pop() || { m: new Float32Array(8), v: new Float32Array(8), wall: new Float32Array(NEAR * 4) };
    b.slot = free.pop(); b.x = b.px = b.ox = x; b.y = b.py = b.oy = y; b.vx = b.vy = 0; b.r = r; b.k = k; b.parent = parent; b.m.fill(0); b.v.fill(0);
    b.seed = rnd(); b.spin = rnd() * 6.28; b.th = 620; b.age = 0; b.held = null; b.floor = 0; b.glow = 0; b.pop = 0; b.hx = b.hy = 0; b.soft = false; b.doom = 0; b.due = 0; b.out = 0; b.ties = 0; b.rung = false; b.walls = 0; b.thin = 0; b.lap = b.front = b.over = false; b.inn = parent ? 1 : 0;
    for (let j = 0; j < MAX; j++) bond[b.slot * MAX + j] = bond[j * MAX + b.slot] = 0;
    all.push(b); return b;
  }
  let lastPick = Math.floor(rnd() * 5);
  function pick() { lastPick = (lastPick + 1 + Math.floor(rnd() * 3)) % 5; return lastPick; }
  const pitch = (r) => Math.round(mix(10, -9, clamp(Math.log(r / 15) / Math.log(BIG / 15), 0, 1)));
  const pan = (x) => clamp(x / W * 2 - 1, -1, 1) * 0.7;

  /** A push on the skin from direction (c, s): dents it there, and it rings on. */
  function dent(b, c, s, a) {
    let x = c, y = s;
    for (let i = 0; i < 8; i += 2) { const t = x * c - y * s; y = x * s + y * c; x = t; const k = a * omega(b, i) / (1 + i * 0.7); b.v[i] -= x * k; b.v[i + 1] -= y * k; }
  }
  const BASE = [1, 2, 3.16, 4.47];                     // sqrt(n(n-1)(n+2)) for n = 2..5, over its first
  const omega = (b, i) => Math.min(70, 15 * BASE[i >> 1] * Math.pow(62 / Math.max(22, b.r), 0.9));
  function modes(b, h) {
    const m = b.m, v = b.v;
    for (let i = 0; i < 8; i++) { const w = omega(b, i); v[i] += (-w * w * m[i] - (calm ? 0.4 : 0.15 + i * 0.012) * w * v[i]) * h; m[i] = clamp(m[i] + v[i] * h, -0.3, 0.3); }
  }

  /** A flat wall towards (c, s) at distance h is gone: the shape starts as it was and springs round. */
  function round(b, c, s, h) {
    for (let i = 0; i < ANG; i++) { const t = Math.cos(i / ANG * 6.2832) * c + Math.sin(i / ANG * 6.2832) * s; outline[i] = t > Math.max(0.05, h) ? Math.max(0.3, h / t) - 1 : 0; }
    fitModes(b);
  }
  function fitModes(b) { for (let j = 0; j < 8; j++) { let k = 0; const n = (j >> 1) + 2; for (let i = 0; i < ANG; i++) { const t = n * i / ANG * 6.2832; k += outline[i] * (j & 1 ? Math.sin(t) : Math.cos(t)); } b.m[j] = clamp(b.m[j] + k * 2 / ANG, -0.3, 0.3); } }

  /** The film tears open from (x, y). Everything near feels the air of it. */
  function pop(b, x, y, vel = 1, soft = false) {
    if (b.pop) return;
    let hx = (x - b.x) / b.r, hy = (y - b.y) / b.r; const l = Math.hypot(hx, hy); if (l > 0.86) { hx *= 0.86 / l; hy *= 0.86 / l; }
    b.hx = hx; b.hy = hy; b.pop = soft ? 0.1 : 0.34; b.soft = soft; b.glow = Math.max(b.glow, soft ? 0.05 : 0.2);
    if (b.held) { b.held.b = null; b.held.rest = 0.12; b.held = null; }
    for (const c of all) if (c.parent === b) { c.parent = b.parent; c.age = Math.min(c.age, 1); dent(c, rnd() - 0.5, 1, 0.1); }
    const push = (soft ? 0.18 : 1) * Math.sqrt(b.r / 60);
    for (const c of all) {
      if (c === b || c.pop || c.parent !== b.parent) continue;
      const ex = c.x - b.x, ey = c.y - b.y, e = Math.hypot(ex, ey) || 1, k = push * clamp(1.5 - (e - b.r - c.r) / (b.r * 2.2 + 40), 0, 1.5); if (k <= 0) continue;
      if (bond[b.slot * MAX + c.slot] > 0.3) round(c, -ex / e, -ey / e, (e * e + c.r * c.r - b.r * b.r) / (2 * e * c.r));
      if (!c.held) { c.vx += ex / e * 150 * k; c.vy += ey / e * 150 * k; } dent(c, -ex / e, -ey / e, 0.055 * k); c.glow = Math.max(c.glow, 0.05 * k);
    }
    if (!soft) ring(b.x, b.y, b.r * 0.96, 130 + b.r * 1.5, pal[b.k], 0.34, 0.5);
    const n = pitch(b.r);
    if (muted) return;
    lively = 6;
    snd.bloop(note(n) * 0.62, (soft ? 0.2 : 1.15) * vel, pan(b.x)); snd.glass(note(n), (soft ? 0.1 : 1) * vel, pan(b.x));
    if (!soft) { snd.tick(0.9 * vel, clamp(3600 - b.r * 14, 1200, 3600)); if (b.r > 84) snd.thud(0.6 * vel, 170 - b.r * 0.5, pan(b.x)); }
  }
  // The rim of the hole throws droplets as it runs.
  function tear(b) {
    const was = b.pop;
    b.pop += STEP * (3.3 / (0.13 + b.r * 0.00105)) * (b.soft ? 0.7 : 1);
    const hz = Math.sqrt(Math.max(0, 1 - b.hx * b.hx - b.hy * b.hy)), n = b.soft ? 1 : Math.ceil(2 + b.r * 0.16);
    let ux = hz, uz = -b.hx; const ul = Math.hypot(ux, uz) || 1; ux /= ul; uz /= ul;                 // u, w span the plane across the hole's axis
    const wx = b.hy * uz, wy = hz * ux - b.hx * uz, c = Math.cos(was), s = Math.sin(was);
    for (let i = 0; i < n; i++) {
      const t = rnd() * 6.283, p = Math.cos(t), q = Math.sin(t), ox = ux * p + wx * q, oy = wy * q, nx = b.hx * c + ox * s, ny = b.hy * c + oy * s;
      const sp = (110 + rnd() * 190) * Math.sqrt(b.r / 60) * (b.soft ? 0.35 : 1);
      drop(b.x + nx * b.r, b.y + ny * b.r, (-b.hx * s + ox * c) * sp + nx * sp * 0.75 + b.vx * 0.5, (-b.hy * s + oy * c) * sp + ny * sp * 0.75 + b.vy * 0.5 - 30, (0.55 + 1.7 * rnd() ** 4) * (0.8 + b.r / 200), 0.45 + rnd() * 0.7, b.k);
    }
    if (b.pop >= 3.5) b.pop = 9;
  }

  /** Two that share a wall become one: the new outline starts as the outline of both, and rings until it is round. */
  function merge(a, b) {
    if (b.r > a.r) { const t = a; a = b; b = t; }
    const ra = a.r, rb = b.r, r = Math.min(BIG * 1.05, Math.hypot(ra, rb)), q = rb * rb / (ra * ra + rb * rb), x = mix(a.x, b.x, q), y = mix(a.y, b.y, q);
    a.m.fill(0); a.v.fill(0);
    for (let i = 0; i < ANG; i++) {
      const c = Math.cos(i / ANG * 6.2832), s = Math.sin(i / ANG * 6.2832); let far = 0;
      for (const o of [a, b]) { const ex = o.x - x, ey = o.y - y, t = ex * c + ey * s, d = o.r * o.r - (ex * ex + ey * ey - t * t); if (d > 0) far = Math.max(far, t + Math.sqrt(d)); }
      outline[i] = far / r - 1;
    }
    fitModes(a);
    for (const c of all) if (c.parent === b) c.parent = a;
    for (let j = 0; j < MAX; j++) if (bond[b.slot * MAX + j] > bond[a.slot * MAX + j]) bond[a.slot * MAX + j] = bond[j * MAX + a.slot] = bond[b.slot * MAX + j];
    a.x = a.px = a.ox = x; a.y = a.py = a.oy = y; a.r = r; a.glow = Math.max(a.glow, 0.5); a.th = Math.max(a.th, b.th); a.age = Math.min(a.age, 5); a.vx = mix(a.vx, b.vx, q); a.vy = mix(a.vy, b.vy, q);
    b.pop = 9; if (!muted) { snd.bloop(note(pitch(r)) * 0.8, 0.4, pan(x)); snd.glass(note(pitch(ra)), 0.16, pan(x)); }
  }

  /* ---- drops, tiny bubbles, rings ---- */
  const D = new Float32Array(DROPS * 7), M = new Float32Array(MICRO * 6), G = new Float32Array(RINGS * 9);
  let dn = 0, mn = 0, gn = 0;
  function drop(x, y, vx, vy, r, life, k) { const o = dn * 7; dn = (dn + 1) % DROPS; D[o] = x; D[o + 1] = y; D[o + 2] = vx; D[o + 3] = vy; D[o + 4] = r; D[o + 5] = life; D[o + 6] = k; }
  function micro(x, y, vx, vy, r) { const o = mn * 6; mn = (mn + 1) % MICRO; M[o] = x; M[o + 1] = y; M[o + 2] = vx; M[o + 3] = vy; M[o + 4] = r; M[o + 5] = 1.2 + rnd() * 1.6; }
  function ring(x, y, r, grow, c, a, life, flat = 1) { const o = gn * 9; gn = (gn + 1) % RINGS; G[o] = x; G[o + 1] = y; G[o + 2] = r; G[o + 3] = grow; G[o + 4] = a; G[o + 5] = life; G[o + 6] = life; G[o + 7] = pal.indexOf(c); G[o + 8] = flat; }
  let lastDrip = 0;
  function particles(h) {
    const b = da * 0.109;
    for (let o = 0; o < D.length; o += 7) {
      if (D[o + 5] <= 0) continue;
      D[o + 5] -= h; const k = 1 - 2.6 * h; D[o + 2] *= k; D[o + 3] = D[o + 3] * k + 620 * h; D[o] += D[o + 2] * h; D[o + 1] += D[o + 3] * h;
      const ex = (D[o] - dx) / (da * 0.95); if (D[o + 3] > 0 && D[o + 1] > dy && ex * ex < 1 && D[o + 1] < dy + 40) {  // falls into the dish: a ring on the water
        if (rnd() < 0.3) { const z = Math.sqrt(1 - ex * ex) * b * 0.8; ring(D[o], dy + (rnd() * 1.7 - 0.7) * z, 2, 26 + rnd() * 20, null, 0.24, 0.7, 0.16); if (clock - lastDrip > 0.07) { lastDrip = clock; snd.glass(note(8 + Math.floor(rnd() * 5)), 0.05, pan(D[o])); } }
        D[o + 5] = 0;
      }
    }
    for (let o = 0; o < M.length; o += 6) { if (M[o + 5] <= 0) continue; M[o + 5] -= h; M[o + 2] *= 0.96; M[o + 3] += (-34 - M[o + 3]) * 0.03; M[o] += (M[o + 2] + Math.sin(clock * 3 + o) * 9) * h; M[o + 1] += M[o + 3] * h; }
    for (let o = 0; o < G.length; o += 9) if (G[o + 5] > 0) { G[o + 5] -= h; G[o + 2] += G[o + 3] * h * (G[o + 5] / G[o + 6]) * 1.6; }
  }

  /* ---- motion ---- */
  const flowX = (x, y) => 20 * Math.sin(y * 0.0060 + clock * 0.21 + seed) + 13 * Math.sin(y * 0.0113 - clock * 0.17 + x * 0.004);
  const flowY = (x, y) => 15 * Math.sin(x * 0.0052 + clock * 0.19 + seed * 2) + 9 * Math.sin(x * 0.0101 - clock * 0.13 + y * 0.003);
  // How far apart two that stick want to be: three films meet at 120 degrees, a little looser here so that the shapes stay round.
  const apart = (a, b, t) => mix(a + b, Math.sqrt(a * a + b * b - a * b), 0.64 * t);

  function physics(h) {
    const n = all.length;
    for (let i = 0; i < n; i++) {
      const b = all[i]; if (b.pop) { b.x += b.vx * h * 0.3; b.y += b.vy * h * 0.3; continue; }
      b.px = b.x; b.py = b.y;
      if (b.held) { const f = b.held, tx = f.lx, ty = f.ly - Math.min(26, b.r * 0.22); b.x += (tx - b.x) * 0.24; b.y += (ty - b.y) * 0.24; }
      else {
        let u, w, k = 2.1;
        if (b.parent) { const p = b.parent; u = p.vx; w = p.vy + 16; k = 3; }
        else {
          const warm = Math.exp(-b.age / 4.5), low = clamp((b.y - H * 0.5) / (dy - H * 0.5), 0, 1);
          u = flowX(b.x, b.y); w = flowY(b.x, b.y) + mix(25 + b.r * 0.16, -62, warm);
          if (b.y - b.r < 120) w += 120 - b.y + b.r;
          const off = dx - b.x; if (Math.abs(off) > da * 0.55) u += off * 0.30 * low;
          if (b.front) w = -110 - b.r * 0.5;
          else if (b.ties || b.floor) { u *= b.floor ? 0.06 : 1.3; w = b.floor ? 40 : w * 1.5; k = b.floor ? 7 : 3; }
        }
        const g = 1 - Math.exp(-h * k); b.vx += (u - b.vx) * g; b.vy += (w - b.vy) * g;
        const v = Math.hypot(b.vx, b.vy); if (v > 900) { b.vx *= 900 / v; b.vy *= 900 / v; }
        b.x += b.vx * h; b.y += b.vy * h;
      }
      modes(b, h); if (b.ties) { const q = 1 - 5 * h; for (let j = 0; j < 8; j++) b.m[j] *= q; } b.ties = 0;
    }
    for (let it = 0; it < 3; it++) {
      for (let i = 0; i < n; i++) {
        const a = all[i]; if (a.pop) continue;
        for (let j = i + 1; j < n; j++) {
          const b = all[j]; if (b.pop || a.parent !== b.parent) continue;
          const ex = b.x - a.x, ey = b.y - a.y, s = a.r + b.r; if (ex > s || ex < -s || ey > s || ey < -s) { if (!it) bond[a.slot * MAX + b.slot] = bond[b.slot * MAX + a.slot] = 0; continue; }
          const d = Math.hypot(ex, ey) || 0.01; let t = bond[a.slot * MAX + b.slot];
          if (!it) {
            if (!a.parent) { if ((a.held || a.front) && !b.front && d < b.r * 0.94) a.over = true; if ((b.held || b.front) && !a.front && d < a.r * 0.94) b.over = true; }
            const shy = a.front !== b.front || (a.held && b.age < 2.2) || (b.held && a.age < 2.2);
            if (d < s && !shy) { if (!t) touch(a, b, ex / d, ey / d); t = Math.min(1, t + h / 0.42); } else { t = Math.max(0, t - h / 0.2); if (d < s * 0.96) (b.front || b.held || (!a.front && !a.held && b.age < a.age) ? b : a).lap = true; }
            bond[a.slot * MAX + b.slot] = bond[b.slot * MAX + a.slot] = t;
          }
          if (d >= s || a.front !== b.front) continue;
          const want = apart(a.r, b.r, t), ia = a.held ? 0 : 1 / (a.r * a.r), ib = b.held ? 0 : 1 / (b.r * b.r), sum = ia + ib; if (!sum) continue;
          a.ties++; b.ties++;
          const k = Math.min(2.2, (want - d) * (d < want ? 0.28 : 0.05 * t)) / sum / d; a.x -= ex * k * ia; a.y -= ey * k * ia; b.x += ex * k * ib; b.y += ey * k * ib;
        }
      }
      for (let i = 0; i < n; i++) { const b = all[i]; if (!b.pop && !b.held) bounds(b, h, it); }
    }
    for (let i = 0; i < n; i++) {
      const b = all[i]; if (b.pop) continue; b.front = b.over && b.age < 6; b.over = false;
      // Film has hardly any bounce: of what the contacts moved it, little becomes speed.
      const q = b.held ? 1 : 0.07; b.vx += ((b.x - b.px) / h - b.vx) * q; b.vy += ((b.y - b.py) / h - b.vy) * q;
      if (b.ties && !b.held) { b.vx *= 0.985; b.vy *= 0.985; }
      if (b.held) { b.vx = clamp(b.vx, -500, 500); b.vy = clamp(b.vy, -500, 500); const v = Math.hypot(b.vx, b.vy); if (v > 20) { const k = b.ties ? 0 : Math.min(0.13, v * 0.0005), c = b.vx / v, s = b.vy / v; b.m[0] += (k * (c * c - s * s) - b.m[0]) * 0.08; b.m[1] += (k * 2 * c * s - b.m[1]) * 0.08; } }
    }
  }
  function touch(a, b, c, s) {                          // the first moment two films meet
    const v = Math.abs((a.vx - b.vx) * c + (a.vy - b.vy) * s), k = clamp(v / 160, 0.12, 1);
    dent(a, c, s, 0.05 * k); dent(b, -c, -s, 0.05 * k);
    if (!muted && v > 14 && clock - lastKiss > 0.09) { lastKiss = clock; snd.glass(note(pitch(Math.min(a.r, b.r)) + 5), 0.05 + 0.12 * k, pan(a.x)); }
  }
  let lastKiss = 0;
  function bounds(b, h, it) {
    if (b.parent) {                                     // inside another one
      const p = b.parent, ex = b.x - p.x, ey = b.y - p.y, d = Math.hypot(ex, ey) || 1, m = p.r * 0.95 - b.r; if (d > m) { const k = (d - Math.max(0, m)) / d * 0.5; b.x -= ex * k; b.y -= ey * k; }
      if (p.ties) for (const c of all) { if (c === p || c.pop || c.parent !== p.parent || !bond[c.slot * MAX + p.slot]) continue; const fx = c.x - p.x, fy = c.y - p.y, l = Math.hypot(fx, fy) || 1, o = ((b.x - p.x) * fx + (b.y - p.y) * fy) / l + b.r * 1.04 - (l * l + p.r * p.r - c.r * c.r) / (2 * l); if (o > 0) { b.x -= fx / l * o * 0.5; b.y -= fy / l * o * 0.5; } }
      if (p.floor && b.y > dy - b.r * 1.03) b.y = dy - b.r * 1.03;
      return;
    }
    const roof = 76 / S + b.r; if (b.y < roof) b.y += (roof - b.y) * 0.08;
    if (b.x < b.r + 4) b.x += (b.r + 4 - b.x) * 0.3; else if (b.x > W - b.r - 4) b.x -= (b.x - W + b.r + 4) * 0.3;
    const ox = Math.abs(b.x - dx), inside = ox < da * 0.95 - b.r * 0.25 || (b.floor > 0 && ox < da);
    if (inside && !b.front) {
      const want = dy - b.r * mix(1, 0.34, b.floor * (2 - b.floor));
      if (b.y > dy - b.r || b.floor) {
        if (!it) { if (!b.floor && !muted) { dent(b, 0, 1, 0.06); ring(b.x, dy + 2, b.r * 0.5, b.r * 1.4, null, 0.3, 0.9, 0.13); if (clock - lastKiss > 0.06) { lastKiss = clock; snd.bloop(note(pitch(b.r) - 4) * 0.7, 0.13, pan(b.x)); } } b.floor = Math.min(1, b.floor + h / 0.5); }
        if (b.y > want) b.y += (want - b.y) * 0.3; else if (b.y < dy - b.r * 1.01) b.floor = 0; else b.y += (want - b.y) * 0.03;
        const foot = b.r * 0.94 * b.floor, lim = Math.max(0, da * 0.965 - foot); if (ox > lim) b.x += (b.x < dx ? 1 : -1) * (ox - lim) * 0.06;
      }
    } else {
      b.floor = 0; if (b.front) return;
      if (b.y > dy + table - b.r && it === 0) { b.out += h; if (b.out > 0.9 && b.age > 1) pop(b, b.x, b.y + b.r, 0.8, true); }   // the dry table
      if (b.y > dy + table - b.r) b.y += (dy + table - b.r - b.y) * 0.4;
    }
  }

  /* ---- fingers ---- */
  // mode: 'blow' a bubble grows at the finger, 'sweep' it pops what it meets
  const fingers = [], find = (id) => { for (let i = 0; i < fingers.length; i++) if (fingers[i].id === id) return fingers[i]; return null; };
  const finger = (id, x, y) => ({ id, x, y, lx: x, ly: y, ax: x, ay: y, touch: false, mode: 'blow', b: null, rest: 0, still: 0, speed: 0, wait: 0, mine: null, count: 0, trail: 0, calm: 0, hit: 0 });
  let touched = false, idle = 0, ghost = null;

  const swell = (t, lim) => 12 + 25 * (1 - Math.exp(-t / 0.085)) + 130 * (1 - Math.exp(-t / 2.5)) * (lim > 75 ? 1 : 0.45);
  function inhale(f, parent) {
    const b = add(f.lx, f.ly, 12, undefined, parent); if (!b) return null;
    b.held = f; b.t = 0; b.front = !parent && all.some((c) => c !== b && !c.parent && !c.pop && Math.hypot(c.x - b.x, c.y - b.y) < c.r * 0.94); b.lim = parent ? Math.min(75, parent.r * (0.3 + rnd() * 0.2)) : f.count++ % 3 === 2 ? 70 + rnd() * 40 : 112 + rnd() * 38;
    f.b = b; b.glow = 0.35; if (!muted) snd.bloop(note(6) * 0.5, 0.3, pan(b.x)); return b;
  }
  function letGo(b, vx = 0, vy = 0) {
    b.held.b = null; b.held = null; b.age = 0; b.vx = clamp(vx, -420, 420); b.vy = clamp(vy, -420, 420) - 40;
    dent(b, 0, 1, 0.11); if (!muted) { snd.glass(note(pitch(b.r)), 0.34, pan(b.x)); snd.bloop(note(pitch(b.r)) * 0.5, 0.5, pan(b.x)); }
  }
  function blow(f) {
    let b = f.b;
    if (!b) { if ((f.rest -= STEP) > 0) return; let p = around(f.lx, f.ly, true), kids = 0; if (p) { for (const c of all) if (c.parent === p && !c.pop) kids++; if (kids > 2) { shove(p, f); if ((f.wait += STEP) < 0.15) return; p = null; } } f.wait = 0; b = inhale(f, p); if (!b) { f.rest = 0.2; softest(); return; } }
    b.t += STEP; b.r = Math.max(b.r, swell(b.t, b.lim)); b.th = mix(760, 400, clamp(b.r / BIG, 0, 1)); b.age = 0;
    // It trembles more and more, as a big one does in a breath.
    const full = b.r / (b.lim + 6), k = 0.006 + 0.055 * full ** 4; const a = rnd() * 6.283; dent(b, Math.cos(a), Math.sin(a), k * (calm ? 0.4 : 1));
    const p = b.parent;
    if (p) { if (p.pop) b.parent = p.parent; else if (Math.hypot(b.x - p.x, b.y - p.y) > p.r - b.r * 0.8 - 3) { letGo(b); f.rest = 0.1; return; } }
    if (p && p.age > 1) shove(p, f);
    if (b.r >= b.lim) { letGo(b, 0, p ? 0 : -60); if (!p) { b.vx += (rnd() - 0.5) * 60; } f.rest = 0.16; }
  }
  /** The big one that a finger stands in makes way for the next. */
  function shove(p, f) {
    if (p.held || p.pop) return;
    const ex = p.x - f.lx, ey = p.y - f.ly - 12, l = Math.hypot(ex, ey) || 1, k = Math.min(190, 60 + 40 * p.age); p.vx += (ex / l * k - p.vx) * 0.06; p.vy += (ey / l * k - p.vy) * 0.06;
  }
  /** The big bubble that a finger stands in. To a new touch only one that another finger is blowing counts: any other it pops. */
  function around(x, y, holding) { let q = null; for (const b of all) if (!b.pop && !b.parent && b.r > 78 && (b.held || holding) && Math.hypot(b.x - x, b.y - y) < b.r * 0.72) q = b; return q; }
  function under(x, y) {
    let best = null, m = 1e9;
    for (const b of all) if (!b.pop && !b.parent && !b.due) { const d = Math.hypot(b.x - x, b.y - y) - Math.max(b.r, 26) - 5; if (d < 0 && d < m) { m = d; best = b; } }
    return best;
  }
  let wave = 0, waveAt = 0;
  function prick(b, x, y, vel) {                         // a fast finger through many gives a run, not one bang
    if (b.due || b.pop) return;
    if (clock >= waveAt) { waveAt = clock + 0.045; wave = 0; pop(b, x, y, vel); } else { b.due = waveAt; waveAt += 0.045; b.hx = x - b.x; b.hy = y - b.y; }
  }
  function sweep(f, x0, y0) {
    const ex = f.lx - x0, ey = f.ly - y0, l = ex * ex + ey * ey;
    for (let i = 0; i < all.length; i++) {
      const b = all[i]; if (b.pop || b.due || b === f.mine || b.held) continue;
      const t = l > 0.01 ? clamp(((b.x - x0) * ex + (b.y - y0) * ey) / l, 0, 1) : 1, x = x0 + ex * t, y = y0 + ey * t;
      if (Math.hypot(b.x - x, b.y - y) < Math.max(b.r * 0.9, 20)) { f.hit = clock + 0.25; prick(b, x, y, 0.8 + Math.min(0.2, f.speed / 4000)); }
    }
    f.trail += Math.sqrt(l); if (f.trail > 26) { f.trail = 0; if (clock - lastKiss > 0.06) { lastKiss = clock; snd.glass(note(7 + Math.floor(rnd() * 6)), 0.16, pan(f.lx)); } micro(f.lx + (rnd() - 0.5) * 16, f.ly + (rnd() - 0.5) * 16, ex * 12 + (rnd() - 0.5) * 50, ey * 12 + (rnd() - 0.5) * 50, 2.5 + rnd() * rnd() * 9); }
  }
  /** The air that a hand drags along takes the floating ones with it. */
  function wake(x, y, vx, vy) {
    for (let i = 0; i < all.length; i++) { const b = all[i]; if (b.held || b.pop || b.parent || b.floor) continue; const k = 0.05 * (1 - Math.max(0, Math.hypot(b.x - x, b.y - y) - b.r) / 150); if (k > 0) { b.vx += (vx * 0.4 - b.vx) * k; b.vy += (vy * 0.4 - b.vy) * k; } }
  }
  function hand(f) {
    const x0 = f.lx, y0 = f.ly; f.lx += (f.x - f.lx) * 0.6; f.ly += (f.y - f.ly) * 0.6;
    f.speed += (Math.hypot(f.lx - x0, f.ly - y0) / STEP - f.speed) * 0.3;
    // A child's finger trembles: it counts as still until it gets away from an anchor that follows it slowly.
    f.ax += (f.lx - f.ax) * 0.1; f.ay += (f.ly - f.ay) * 0.1; const moving = Math.hypot(f.lx - f.ax, f.ly - f.ay) * S > 9;
    f.still = moving ? 0 : f.still + STEP;
    if (f.mine && (f.mine.pop || Math.hypot(f.mine.x - f.lx, f.mine.y - f.ly) > f.mine.r + 12)) f.mine = null;
    if (f.speed > 140) wake(f.lx, f.ly, clamp((f.lx - x0) / STEP, -900, 900), clamp((f.ly - y0) / STEP, -900, 900));
    if (f.mode === 'blow') {
      if (moving && f.speed * S > 520) { f.mode = 'sweep'; f.mine = f.b; if (f.b) { const b = f.b; letGo(b, b.vx * 0.5, b.vy * 0.5); } }
      else blow(f);
    } else { if (moving) sweep(f, x0, y0); f.calm = f.speed * S > 380 || f.hit > clock ? 0 : f.calm + STEP; if (f.still > 0.2 || f.calm > 0.3) { f.mode = 'blow'; f.rest = f.calm = 0; } }
  }
  function onDown(e) {
    e.preventDefault(); if (over >= 0 || dead || !raf || find(e.pointerId) || fingers.length >= 10) return;
    snd.unlock(); voices(); try { canvas.setPointerCapture(e.pointerId); } catch {}
    if (!touched) { touched = true; if (ghost?.b) letGo(ghost.b); ghost = null; }
    const x = (e.clientX - left) / S, y = (e.clientY - top) / S, f = finger(e.pointerId, x, y); f.touch = e.pointerType === 'touch'; fingers.push(f); lively = 6;
    const p = around(x, y, false), b = p ? null : under(x, y);
    if (b) { f.mode = 'sweep'; prick(b, x, y, 1); } else blow(f);
  }
  function onMove(e) { const f = find(e.pointerId); if (f) { f.x = (e.clientX - left) / S; f.y = (e.clientY - top) / S; } }
  function release(f) { const i = fingers.indexOf(f); if (i >= 0) fingers.splice(i, 1); if (f.b) letGo(f.b, f.b.vx * 0.6, f.b.vy * 0.6); }
  // As in the sand glass: for a touch only a real lift counts, or that no finger is left.
  let down = 0, left = 0, top = 0;
  function onUp(e) { const f = find(e.pointerId); if (f && !(e.type !== 'pointerup' && e.pointerType === 'touch' && down)) release(f); }
  const stop = (e) => { e.preventDefault(); down = e.targetTouches.length; };
  const lift = (e) => { down = e.targetTouches.length; if (!down) for (const f of fingers.slice()) if (f.touch) release(f); };
  const quiet = (e) => e.preventDefault();

  /* ---- what happens by itself ---- */
  function softest() {                                   // the oldest makes room
    let q = null; for (const b of all) if (!b.pop && !b.held && !b.doom && !b.parent && b.age > 3 && (!q || b.age > q.age)) q = b;
    if (q) q.doom = 1.3;
  }
  let nextMerge = 5, nextSoft = 0;
  function life() {
    let area = 0, live = 0;
    for (let i = 0; i < all.length; i++) {
      const b = all[i]; if (b.pop) { if (b.pop < 9) tear(b); continue; }
      b.age += STEP; b.inn += ((b.parent || b.lap ? 1 : 0) - b.inn) * (b.held ? 1 : 0.06); b.lap = false; b.glow = b.glow < 0.004 ? 0 : b.glow * 0.94; live++; if (!b.parent && !b.doom) area += b.r * b.r * 3.1416;
      if (b.due && clock >= b.due) { b.due = 0; pop(b, b.x + b.hx, b.y + b.hy, 0.9); continue; }
      if (!b.held) b.th += ((b.parent ? 420 : 250 + 130 * b.seed) - b.th) * STEP * 0.018;
      if (b.doom) { b.thin = Math.min(1, b.thin + STEP / b.doom); if (b.thin >= 1) pop(b, b.x - b.r * 0.2, b.y - b.r * 0.8, 0.7, true); } // it drains from the top until it is black, as a real one does
    }
    const limit = Math.min(1, W * H / 1e6) * 1e6 * FULL;
    if ((area > limit || live > LIVE) && clock > nextSoft) { nextSoft = clock + (area > limit * 1.15 ? 0.25 : 0.6); softest(); }
    lively = Math.max(0, lively - STEP);
    if (lively > 0 && clock > nextMerge && over < 0) {
      nextMerge = clock + 2.5 + rnd() * 5;
      for (let i = 0, n = all.length, s = Math.floor(rnd() * n); i < n; i++) { const a = all[(i + s) % n]; if (!fit(a)) continue; const b = all.find((c) => c !== a && fit(c) && c.parent === a.parent && bond[a.slot * MAX + c.slot] >= 1 && Math.hypot(a.r, c.r) < BIG); if (b) { merge(a, b); break; } }
    }
    let n = 0; for (let i = 0; i < all.length; i++) { const b = all[i]; if (b.pop >= 9) { free.push(b.slot); pool.push(b); } else all[n++] = b; } all.length = n;
  }
  const fit = (b) => !b.pop && !b.held && !b.doom && !b.due && b.age > 3 && b.r < 96;

  // Nobody touches it: a breath from nowhere shows how.
  function demo() {
    idle += STEP; if (idle < 2.5) return;
    const t = (idle - 2.5) % 6.5, n = Math.floor((idle - 2.5) / 6.5); if (n > 3) return;
    if (t < 2.1) { if (!ghost) { const x = dx + (n % 2 ? 0.25 : -0.22) * W * (0.7 + rnd() * 0.4); ghost = finger(-1, x, Math.max(190, dy - 320 - rnd() * 90)); } blow(ghost); if (ghost.b) { ghost.b.lim = 400; ghost.b.r = Math.min(ghost.b.r, 92); } }
    else if (ghost) { if (ghost.b) letGo(ghost.b); ghost = null; }
  }

  function tick() {
    clock += STEP; time += STEP;
    for (let i = fingers.length - 1; i >= 0; i--) hand(fingers[i]);
    if (!touched && over < 0) demo();
    for (let i = 0; i < all.length; i++) { const b = all[i]; b.ox = b.x; b.oy = b.y; }
    for (let i = 0; i < SUB; i++) physics(STEP / SUB);
    life(); particles(STEP);
    if (over >= 0) ending();
    if (++ticks % 3 === 0) breathe();
  }
  let time = seed, ticks = 0;

  /* ---- sound of breath ---- */
  let air = null;
  function voices() { if (!air && snd.raw()) air = { a: snd.hiss({ q: 1.1, freq: 900 }), b: snd.hiss({ q: 2.2, freq: 500 }), pad: snd.pad([note(-10), note(-7), note(-5), note(-3)]), on: 0 }; }
  function breathe() {
    if (!air) return;
    let r = 0, full = 0; for (const f of fingers) if (f.b && f.b.r > r) { r = f.b.r; full = r / f.b.lim; }
    air.on += ((r ? 1 : 0) - air.on) * 0.25; if (air.on < 0.01) air.on = 0;
    const f = note(4) * Math.pow(30 / Math.max(r, 20), 0.75), shake = 1 + (rnd() - 0.5) * 0.9 * full ** 3, l = air.on;
    air.a.set(l * 0.75 * shake, r ? f * 2.1 * shake : 0); air.b.set(l * 1.0 * shake, r ? f : 0); air.pad.set(l * (0.75 + 0.25 * full), 0.10 + 0.25 * full);
  }
  function hush() { if (air) { air.on = 0; air.a.set(0); air.b.set(0); air.pad.set(0, 0); } }

  /* ---- the end: the lamp comes up, and a light runs through the foam ---- */
  let done = null, doneTimer = 0, rung = 0, warm = 0, ended = null;
  function ending() {
    over += STEP; warm += ((over > 0 ? 1 : 0) - warm) * 0.03;
    const x = mix(-80, W + 80, clamp((over - 0.15) / 1.45, 0, 1));
    for (const b of all) if (!b.rung && !b.pop && b.x < x) { b.rung = true; b.glow = Math.max(b.glow, 0.42); dent(b, -1, 0, 0.07); if (clock - rung > 0.085) { rung = clock; snd.glass(note(pitch(b.r)), 0.26, pan(b.x)); } }
    if (over > 2.25) settle();
  }
  function settle() { clearTimeout(doneTimer); if (done) { hush(); const d = done; done = null; d(); } }

  /* ---- WebGL2 ---- */
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  if (!gl) { canvas.remove(); throw new Error('bobler: no WebGL2'); }
  const rows = new Float32Array(MAX * COLS * 4), dots = new Float32Array(SPRITES * SF);
  let R = null, n0 = 0, baked = false, rowsN = 0, frameNo = 0;
  function program(vs, fs) {
    const p = gl.createProgram();
    for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); gl.deleteShader(s); }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('bobler: ' + gl.getAttachedShaders(p).map((s) => gl.getShaderInfoLog(s)).join('') + gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; i < n; i++) { const k = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[k] = gl.getUniformLocation(p, k); }
    return { p, u };
  }
  function texture(fmt, w, h, filter, wrap = gl.CLAMP_TO_EDGE, mips = 1) {
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, mips, fmt, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips > 1 ? gl.LINEAR_MIPMAP_LINEAR : filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap); return t;
  }
  const bind = (unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); };
  function into(t, w, h) { gl.bindFramebuffer(gl.FRAMEBUFFER, t ? R.fb : null); if (t) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.viewport(0, 0, w, h); }
  function use(r) {
    const u = r.u; gl.useProgram(r.p); if (u.W) gl.uniform2f(u.W, W, H); if (u.D) gl.uniform4f(u.D, dx, dy, da, table); if (u.K) gl.uniform1f(u.K, S * dpr);
    if (u.warm) gl.uniform1f(u.warm, warm); return u;
  }
  const quad = (n) => (n === undefined ? gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) : n > 0 && gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n));
  function initGL() {
    if (gl.isContextLost()) return;
    const half = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
    R = { fb: gl.createFramebuffer(), room: program(QUAD_VS, ROOM_FS), screen: program(QUAD_VS, SCREEN_FS), film: program(FILM_VS, FILM_FS), dot: program(DOT_VS, DOT_FS), fmt: half ? gl.RGBA16F : gl.RGBA8 };
    const qb = gl.createBuffer(); R.vq = gl.createVertexArray(); R.vd = gl.createVertexArray(); R.bd = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    for (const v of [R.vq, R.vd]) { gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); }
    gl.bindBuffer(gl.ARRAY_BUFFER, R.bd); gl.bufferData(gl.ARRAY_BUFFER, dots.byteLength, gl.DYNAMIC_DRAW); for (let i = 1; i < 4; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, 1); }
    R.data = texture(gl.RGBA32F, COLS, MAX, gl.NEAREST);
    R.lut = texture(gl.RGBA16F, LUTN, 1, gl.LINEAR); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, LUTN, 1, gl.RGBA, gl.FLOAT, newton());
    R.noise = texture(gl.RGBA8, 256, 256, gl.LINEAR, gl.REPEAT, 6); const bake = program(QUAD_VS, NOISE_FS); gl.disable(gl.BLEND); gl.bindVertexArray(R.vq); into(R.noise, 256, 256); gl.useProgram(bake.p); quad(); bind(7, R.noise); gl.generateMipmap(gl.TEXTURE_2D); gl.deleteProgram(bake.p);
    baked = false;
  }
  function bakeRoom() {
    baked = true; const w = canvas.width, h = canvas.height; if (R.bg) { gl.deleteTexture(R.bg); gl.deleteTexture(R.li); }
    R.lw = Math.max(32, Math.round(W / 6)); R.lh = Math.max(32, Math.round(H / 6)); R.bg = texture(gl.RGBA8, w, h, gl.LINEAR); R.li = texture(R.fmt, R.lw, R.lh, gl.LINEAR);
    gl.disable(gl.BLEND); gl.bindVertexArray(R.vq); into(R.bg, w, h); use(R.room); quad();
  }
  function dot(x, y, ax, ay, w, kind, c, k, a = 0) {
    if (n0 >= SPRITES) return; const o = n0++ * SF; dots[o] = x; dots[o + 1] = y; dots[o + 2] = ax; dots[o + 3] = ay; dots[o + 4] = c[0] * k; dots[o + 5] = c[1] * k; dots[o + 6] = c[2] * k; dots[o + 7] = a; dots[o + 8] = w; dots[o + 9] = kind; dots[o + 10] = 0;
  }
  function row(b, lag) {
    let o = rowsN++ * COLS * 4; const d = rows, r = b.r, x = b.x + (b.x - b.ox) * lag, y = b.y + (b.y - b.oy) * lag;
    d[o] = x; d[o + 1] = y; d[o + 2] = r; d[o + 3] = b.held && b.t < 0.05 ? 0.7 : 1 + b.thin; d[o + 4] = b.pop; d[o + 5] = b.hx; d[o + 6] = b.hy; d[o + 7] = b.glow;
    for (let i = 0; i < 8; i++) d[o + 8 + i] = b.m[i];
    d[o + 16] = b.th; d[o + 17] = b.seed; d[o + 18] = b.k; d[o + 19] = b.inn; d[o + 20] = b.floor ? clamp((dy - y) / r, -0.9, 9) : 9; d[o + 22] = Math.cos(b.spin); d[o + 23] = Math.sin(b.spin);
    let n = 0; const e = o + 24;
    if (b.pop) { n = b.walls; d.set(b.wall, e); } else for (let i = 0; i < all.length && n < NEAR; i++) {
      const c = all[i]; if (c === b || c.parent !== b.parent || c.pop) continue;
      const ex = c.x + (c.x - c.ox) * lag - x, ey = c.y + (c.y - c.oy) * lag - y, l2 = ex * ex + ey * ey, s = r + c.r; if (l2 >= s * s * 1.02) continue;
      const q = e + n++ * 4; d[q] = ex / r; d[q + 1] = ey / r; d[q + 2] = c.r / r; d[q + 3] = 3 * Math.max(0, 1 - 3 * bond[b.slot * MAX + c.slot]);
    }
    if (!b.pop) for (let i = 0; i < n * 4; i++) b.wall[i] = d[e + i];
    b.walls = n; d[o + 21] = n;
  }
  function draw(lag) {
    if (!R || gl.isContextLost()) return;
    if (!baked) bakeRoom();
    // light on the wall, down to the right of what throws it
    n0 = 0; const n = all.length;
    for (let i = 0; i < n; i++) { const b = all[i], f = b.pop ? Math.max(0, 1 - b.pop / 3) : 1, r = b.r * 1.15, k = (0.075 + 0.34 * b.glow) * f; if (b.parent) continue; dot(b.x + b.r * 0.5 + 10, b.y + b.r * 0.6 + 12, r, 0, r, 4, pal[b.k], k); dot(b.x, b.y, b.r * 2.3, 0, b.r * 2.3, 0, pal[b.k], k * 0.9); }
    for (const f of fingers) dot(f.lx, f.ly, 190, 0, 190, 0, CREAM, 0.07); if (ghost) dot(ghost.lx, ghost.ly, 190, 0, 190, 0, CREAM, 0.11);
    const n1 = n0;
    for (let o = 0; o < D.length; o += 7) { const a = D[o + 5]; if (a <= 0) continue; const v = Math.hypot(D[o + 2], D[o + 3]) || 1, r = D[o + 4] * Math.min(1, a * 5), s = r * (1 + Math.min(1, v * 0.002)) / v; dot(D[o], D[o + 1], D[o + 2] * s, D[o + 3] * s, r, 1, pal[D[o + 6]], 0.95, 0.9); }
    for (let o = 0; o < M.length; o += 6) { const a = M[o + 5]; if (a > 0) dot(M[o], M[o + 1], M[o + 4], 0, M[o + 4], 3, pal[(o / 6) % 5], 0.75 * Math.min(1, a * 5), 0.9); }
    for (let o = 0; o < G.length; o += 9) { const t = G[o + 5]; if (t <= 0) continue; const k = t / G[o + 6]; dot(G[o], G[o + 1], G[o + 2], 0, G[o + 2] * G[o + 8], 2, G[o + 7] < 0 ? CREAM : pal[G[o + 7]], G[o + 4] * k * k, G[o + 8] < 1 ? 0.03 : 0.10); }
    // the foam, then what stands in front of it or is torn, then what floats inside others
    rowsN = 0; for (let p = 0; p < 3; p++) for (let i = 0; i < n; i++) if ((all[i].parent ? 2 : all[i].inn > 0.3 || all[i].pop ? 1 : 0) === p) row(all[i], lag);

    bind(0, R.data); if (rowsN) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, COLS, rowsN, gl.RGBA, gl.FLOAT, rows);
    gl.bindBuffer(gl.ARRAY_BUFFER, R.bd); gl.bufferSubData(gl.ARRAY_BUFFER, 0, dots, 0, n0 * SF);
    bind(3, null); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    into(R.li, R.lw, R.lh); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); sprites(0, n1);
    into(null, canvas.width, canvas.height); gl.disable(gl.BLEND); gl.bindVertexArray(R.vq);
    bind(3, R.li); bind(4, R.bg); let u = use(R.screen); gl.uniform1i(u.bg, 4); gl.uniform1i(u.li, 3); gl.uniform1f(u.seed, (frameNo = (frameNo + 1) % 8) * 17.3); quad();
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    u = use(R.film); bind(1, R.noise); bind(2, R.lut); gl.uniform1i(u.T, 0); gl.uniform1i(u.nz, 1); gl.uniform1i(u.lut, 2); gl.uniform1i(u.li, 3); gl.uniform3fv(u.C, LIN); gl.uniform1f(u.t, time);
    gl.uniform1f(u.flip, dy); quad(rowsN); gl.uniform1f(u.flip, -1); quad(rowsN);
    sprites(n1, n0);
  }
  const LIN = new Float32Array(pal.flatMap((c) => c.map((v) => v ** 2.2)));
  function sprites(from, to) {
    use(R.dot); gl.bindVertexArray(R.vd); gl.bindBuffer(gl.ARRAY_BUFFER, R.bd); const s = SF * 4, b = from * s;
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, s, b); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, s, b + 16); gl.vertexAttribPointer(3, 3, gl.FLOAT, false, s, b + 32); quad(to - from);
  }
  const onLost = (e) => { e.preventDefault(); R = null; }, onBack = () => { if (!dead) initGL(); };

  /* ---- loop ---- */
  let raf = 0, last = 0, acc = 0, dead = false, slow = 0, seen = 0, sharp = 2, before = 0, fixed = false;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const gap = now - last; last = now; acc += clamp(gap, 0, 50) / 1000;
    if (over >= 0 && gap > 50) over += Math.min(0.4, (gap - 50) / 1000);          // the ending keeps real time, also on a slow machine
    while (acc >= STEP) { acc -= STEP; tick(); }
    draw(acc / STEP - 1);                               // between the last two ticks
    if (!fixed && gap < 200 && ++seen > 40) { slow += gap; if (seen === 85) { adapt(slow / 45); seen = slow = 0; } }
  }
  // A tired iPad gets fewer pixels, not fewer frames. Where that does not help (Low Power Mode is 30 fps), take it back and stop.
  function adapt(avg) {
    if (avg < 22) { before = 0; sharp = quality; return; }
    if (dpr > 1.25) { before = before || avg; quality = Math.max(1.25, dpr * clamp(Math.sqrt(17 / avg), 0.7, 0.87)); } else if (before && avg > before * 0.88) { fixed = true; quality = sharp; } else return;   // all the way down before it is judged: a screen counts in whole frames
    able = quality; resize();
  }
  function run() { if (raf || dead) return; last = performance.now(); raf = requestAnimationFrame(frame); }
  function halt() { cancelAnimationFrame(raf); raf = 0; for (const f of fingers.slice()) release(f); hush(); }

  /** What lies in the dish keeps its place in the dish; what floats keeps its place in the room. */
  function move(W0, H0, x0, y0, a0) {
    const k = Math.min(1, da / a0);
    for (const b of all) {
      const near = clamp((b.y - (y0 - 420)) / 140, 0, 1), fx = b.x * W / W0, fy = b.y * H / H0;
      b.x = b.px = mix(fx, dx + (b.x - x0) * k, near); b.y = b.py = mix(fy, dy + b.y - y0, near);
    }
    for (const f of fingers) { f.lx = f.x; f.ly = f.y; }
    ghost = null; for (const b of all) if (b.held && !fingers.includes(b.held)) { b.held = null; b.age = 0; }
  }
  function resize() {
    const W0 = W, H0 = H, x0 = dx, y0 = dy, a0 = da; layout(); dpr = Math.min(self.devicePixelRatio || 1, quality);
    const w = Math.round(width * dpr), h = Math.round(height * dpr), r = host.getBoundingClientRect(); left = r.left; top = r.top;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    if (W !== W0 || H !== H0) { move(W0, H0, x0, y0, a0); muted = true; for (let i = 0; i < 24; i++) physics(STEP / SUB); for (const b of all) { b.ox = b.x; b.oy = b.y; } muted = false; }
    baked = false; if (raf) draw(0);
  }

  function finish() {
    if (ended) return ended;
    for (const f of fingers.slice()) release(f); if (ghost?.b) letGo(ghost.b); ghost = null; hush(); over = 0;
    snd.bell(note(-3), 0.26);
    return (ended = new Promise((ok) => { done = ok; doneTimer = setTimeout(settle, 2850); if (!raf) settle(); }));
  }
  const r1 = (v) => Math.round(v * 10) / 10;
  function save() {
    const list = all.filter((b) => !b.pop && !b.doom);
    return { v: 1, w: r1(W), h: r1(H), b: list.map((b) => [r1(b.x - dx), r1(b.y - dy), r1(b.r), b.k, Math.round(b.seed * 1e3) / 1e3, r1(b.spin), Math.round(b.th), b.floor ? 1 : 0, list.indexOf(b.parent)]) };
  }
  function load(s) {
    const ok = (v, a, b) => typeof v === 'number' && v >= a && v <= b;
    if (!s || typeof s !== 'object' || !Array.isArray(s.b)) return;
    const made = [];
    for (const q of s.b.slice(0, LIVE)) {
      if (!Array.isArray(q) || !ok(q[0], -3000, 3000) || !ok(q[1], -4000, 400) || !ok(q[2], 8, 170) || ![0, 1, 2, 3, 4].includes(q[3])) { made.push(null); continue; }
      const b = add(dx + q[0], dy + q[1], q[2], q[3]); made.push(b); if (!b) break;
      b.seed = ok(q[4], 0, 1) ? q[4] : b.seed; b.spin = ok(q[5], -99, 99) ? q[5] : 0; b.th = ok(q[6], 1, 900) ? q[6] : 420; b.floor = q[7] === 1 ? 1 : 0; b.age = 12 + made.length * 0.1; b.up = q[8];
    }
    for (const b of made) if (b) { const p = Number.isInteger(b.up) ? made[b.up] : null; if (p && p !== b && !p.parent && p.r > b.r) { b.parent = p; b.inn = 1; } }
    for (const a of made) for (const b of made) {
      if (!a || !b || a === b || a.parent !== b.parent) continue; const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (!a.parent && d < a.r * 0.9 && b.r <= a.r && !a.front && !b.floor) { b.front = true; b.age = 1; } else if (d < a.r + b.r) bond[a.slot * MAX + b.slot] = 1;
    }
    if (s.w !== r1(W) || s.h !== r1(H)) { for (const b of all) { b.x = clamp(b.x, b.r, W - b.r); b.y = Math.max(b.y, b.r + 70); } for (let i = 0; i < 40; i++) physics(STEP / SUB); }
  }
  /** The first time there is a little foam to begin with, and one in the air. */
  function welcome() {
    for (const [x, r] of [[-0.50, 44], [-0.30, 62], [-0.06, 40], [0.12, 30], [0.52, 36]]) { const b = add(dx + (x + (rnd() - 0.5) * 0.08) * da, dy - r * 0.4, r * (0.85 + rnd() * 0.3)); b.floor = 1; b.age = 20; b.th = 330 + rnd() * 120; }
    for (let i = 0; i < 400; i++) { clock += STEP / SUB; physics(STEP / SUB); }
    for (const [x, y, r] of [[-0.19, 0.38, 84], [0.20, 0.27, 50], [0.27, 0.50, 27]]) { const b = add(dx + (x + (rnd() - 0.5) * 0.1) * W, y * H, r * (0.9 + rnd() * 0.2)); b.age = 4; b.th = 480 + rnd() * 120; }
  }

  function destroy() {
    if (dead) return; halt(); dead = true; settle(); if (air) { air.a.stop(); air.b.stop(); air.pad.stop(); air = null; }
    for (const [k, f] of events) canvas.removeEventListener(k, f);
    gl.getExtension('WEBGL_lose_context')?.loseContext(); R = null; canvas.width = canvas.height = 1; canvas.remove(); all.length = pool.length = 0;
  }
  const events = [['pointerdown', onDown], ['pointermove', onMove], ['pointerup', onUp], ['pointercancel', onUp], ['lostpointercapture', onUp], ['touchstart', stop], ['touchend', lift], ['touchcancel', lift], ['contextmenu', quiet], ['webglcontextlost', onLost], ['webglcontextrestored', onBack]];
  for (const [k, f] of events) canvas.addEventListener(k, f, { passive: false });

  layout(); load(ctx.saved); if (!all.length) welcome();
  clock = 1; muted = false; resize(); initGL();
  return { start: run, pause: halt, resume: run, resize, finish, destroy, save };
}

export default { id: 'bobler', name: 'Bobler', create };
