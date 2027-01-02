// Slim: a thick glossy slab of marbled slime in a dark tray. One verb: press and pull.
// The slab is a viscoelastic sheet on a coarse CPU grid (elastic part wobbles, plastic part creeps back). The GPU smooths
// it with a cubic spline, so no float render targets are needed. The marbling is an RGBA8 texture of pigment shares;
// the grid carries a displacement map, and only now and then is the marbling redrawn through it: ribbons stay sharp.
// Units: CSS px, y down, heights in px too.

const STEP = 1 / 60, NODES = 12500, THICK = 46, EDGE = 62, FLAKES = 1500, PEARLS = 7, TEXELS = 420000, STRIDE = 8;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const linear = (hex) => [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
// Which colours lie well together: most, less, an accent. Indices into persimmon, honey, jade, sea, orchid.
const SETS = [[4, 0, 1], [3, 2, 4], [0, 1, 4], [2, 3, 1], [3, 4, 0], [4, 3, 1]];

// ---------------------------------------------------------------- shaders (GLSL 1.00: the same text for WebGL 1 and 2)

const HEAD = `precision highp float; precision highp sampler2D;
varying vec2 uv; uniform vec2 uRes, uGrid, uTex; uniform float uSeed;
float h1(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn(vec2 p){ vec2 i=floor(p), f=p-i; f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return vn(p)*.54+vn(p*2.03+7.1)*.29+vn(p*4.1+3.7)*.17; }
// Cubic B-spline in four bilinear taps.
vec4 spline(sampler2D t, vec2 at, vec2 n){
  vec2 p=at*n-.5, i=floor(p), f=p-i, f2=f*f, f3=f2*f, o=1.-f;
  vec2 w0=o*o*o/6., w1=(4.-6.*f2+3.*f3)/6., w3=f3/6., g0=w0+w1, g1=1.-g0, a=(i-.5+w1/g0)/n, b=(i+1.5+w3/g1)/n;
  return (texture2D(t,a)*g0.x+texture2D(t,vec2(b.x,a.y))*g1.x)*g0.y+(texture2D(t,vec2(a.x,b.y))*g0.x+texture2D(t,b)*g1.x)*g1.y;
}
`;
const VS = `attribute vec2 a; varying vec2 uv; void main(){ uv=a; gl_Position=vec4(a.x*2.-1.,1.-a.y*2.,0.,1.); }`;      // to the screen: y down
const VS_TEX = `attribute vec2 a; varying vec2 uv; void main(){ uv=a; gl_Position=vec4(a*2.-1.,0.,1.); }`;              // to a texture

// Fresh marbling: bands folded by noise, as poured and combed.
const FS_MARBLE = HEAD + `
void main(){
  vec2 q=(uv-.5)*uRes/min(uRes.x,uRes.y);
  for(int i=0;i<4;i++){ // stirred in a few places first
    float j=float(i)+uSeed*17.; vec2 o=(vec2(h1(vec2(j,1.)),h1(vec2(j,5.)))-.5)*vec2(uRes/min(uRes.x,uRes.y))*.86; vec2 d=q-o; float r=dot(d,d)/(.02+.05*h1(vec2(j,9.)));
    float w=(h1(vec2(j,3.))>.5?1.:-1.)*(2.2+2.6*h1(vec2(j,7.)))*exp(-r), c=cos(w), s=sin(w); q=o+mat2(c,s,-s,c)*d; }
  float w=uSeed*6.283, c=cos(w), s=sin(w); q=mat2(c,s,-s,c)*q+uSeed*vec2(7.3,3.1);
  vec2 k=q+.30*vec2(fbm(q*1.7+3.),fbm(q*1.7+11.)); k+=.17*vec2(fbm(k*3.8+5.),fbm(k*3.8+17.));
  float t=k.y*8.5+1.5*fbm(k*1.3+31.), f=fract(t/3.)*3., n=1.7*(vn(vec2(t*.33+4.,k.x*1.1))-.5), n2=1.25*(vn(vec2(t*.33+9.,k.x*1.1+7.))-.5);
  vec3 W; W.x=step(0.,f)*smoothstep(1.62+n,1.58+n,f); W.y=(1.-W.x)*smoothstep(2.66+.5*n2,2.62+.5*n2,f); W.z=1.-W.x-W.y;
  float v=abs(fract(t*.77+.3*vn(k*5.))-.5), on=smoothstep(.50,.62,vn(vec2(t*.5,k.x*1.7+3.)));           // and hairlines of the next colour
  W=mix(W,W.zxy,on*smoothstep(.055,.03,v));
  float hair=.5*vn(vec2(k.x*5.,t*7.))+.5*vn(vec2(k.x*9.+4.,t*17.));
  gl_FragColor=vec4(W,hair);
}`;
// Redraw the marbling through the displacement map. Neighbours even out a little and the larger share wins: pigments part along
// smooth lines instead of turning to mud.
const FS_CARRY = HEAD + `uniform sampler2D uA, uC; uniform float uKeen, uAll; uniform vec2 uDec;
vec4 cubic(vec2 at){
  vec2 p=at*uTex, c=floor(p-.5)+.5, f=p-c;
  vec2 w0=f*(-.5+f*(1.-.5*f)), w1=1.+f*f*(-2.5+1.5*f), w2=f*(.5+f*(2.-1.5*f)), w3=f*f*(-.5+.5*f), w=w1+w2, a=(c-1.)/uTex, b=(c+w2/w)/uTex, d=(c+2.)/uTex;
  vec4 r=texture2D(uC,vec2(b.x,a.y))*w.x*w0.y+texture2D(uC,vec2(a.x,b.y))*w0.x*w.y+texture2D(uC,b)*w.x*w.y+texture2D(uC,vec2(d.x,b.y))*w3.x*w.y+texture2D(uC,vec2(b.x,d.y))*w.x*w3.y;
  return r/(w.x*w0.y+w0.x*w.y+w.x*w.y+w3.x*w.y+w.x*w3.y);
}
void main(){
  vec2 d=(spline(uA,uv,uGrid).xy-uDec.y)*uDec.x; vec4 k=clamp(cubic(uv-d/uRes),0.,1.); float keen=uKeen*max(uAll,smoothstep(.3,7.,length(d)));   // what has not moved is left alone
  vec3 w=k.rgb/max(k.r+k.g+k.b,.01);
  vec2 e=mix(1.1,2.4,uAll)/uTex, q=uv-d/uRes; vec4 m=.25*(texture2D(uC,q+vec2(e.x,0.))+texture2D(uC,q-vec2(e.x,0.))+texture2D(uC,q+vec2(0.,e.y))+texture2D(uC,q-vec2(0.,e.y)));
  w=mix(w,m.rgb/max(m.r+m.g+m.b,.01),keen*.9); w+=keen*2.2*w*(w-dot(w,w)); w=clamp(w,0.,1.); w/=w.r+w.g+w.b;
  float a=k.a+keen*.12*(k.a-.5)*(1.-abs(2.*k.a-1.)); a=mix(a,fbm(uv*uRes*.05+uSeed*91.),(.04*keen));
  gl_FragColor=vec4(w,a);
}`;
const FS_COPY = HEAD + `uniform sampler2D uC; uniform vec4 uM; uniform float uMode;
void main(){
  vec2 q=mat2(uM.xy,uM.zw)*(uv-.5)+.5;
  if(uMode<.5){ gl_FragColor=texture2D(uC,q); return; }                                                         // turned or stretched
  if(uMode<1.5){ vec4 s=vec4(0.); for(int i=0;i<4;i++) for(int j=0;j<4;j++) s+=texture2D(uC,q+(vec2(i,j)-1.5)*.25/uTex); gl_FragColor=s/16.; return; } // small, for saving
  // Grown from the smaller saved one.
  vec4 k=spline(uC,q,uTex); vec3 w=max(k.rgb,0.); gl_FragColor=vec4(w/(w.r+w.g+w.b+1e-5),k.a);
}`;
// A stroke of fresh pigment laid into the marbling.
const VS_DAB = `attribute vec2 a; varying vec2 p; uniform vec2 uRes; uniform vec4 uSeg; uniform vec2 uInk; void main(){ p=mix(min(uSeg.xy,uSeg.zw)-uInk.x,max(uSeg.xy,uSeg.zw)+uInk.x,a); gl_Position=vec4(p/uRes*2.-1.,0.,1.); }`;
const FS_DAB = `precision highp float; varying vec2 p; uniform vec3 uPig; uniform vec4 uSeg; uniform vec2 uInk;
void main(){ vec2 b=uSeg.zw-uSeg.xy, c=p-uSeg.xy; float d=length(c-b*clamp(dot(c,b)/max(dot(b,b),1e-4),0.,1.))/uInk.x, a=uInk.y*smoothstep(1.,.7,d); gl_FragColor=vec4(uPig*a,a); }`;

const LIGHT = `
uniform vec2 uLamp; uniform float uWarm;
float rbox(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
// What a mirror at P (in short sides from the middle) sees along R: a long softbox up to the left, a strip low behind it, a dark room.
vec3 env(vec3 R, vec2 P, float rough){
  vec2 h=P+R.xy/max(R.z,.04)*1.15-uLamp; h=mat2(.829,-.559,.559,.829)*h; float on=smoothstep(.04,.2,R.z);
  float d=rbox(h,vec2(.50,.085),.03), soft=rough+.07*smoothstep(.08,.5,abs(h.x)), s=smoothstep(soft,-soft,d)*(.20+1.75*exp(-dot(h*vec2(3.1,8.),h*vec2(3.1,8.))));
  float d2=rbox(h-vec2(.05,.20),vec2(.50,.011),.011), s2=smoothstep(rough,-rough,d2)*smoothstep(.52,.12,abs(h.x-.05));
  vec2 f=vec2(dot(R.xy,vec2(.75,-.66)),dot(R.xy,vec2(-.66,-.75))); float far=smoothstep(.56,.60,f.y)*smoothstep(.97,.80,f.y)*smoothstep(.62,.35,abs(f.x));
  float low=pow(max(0.,dot(R.xy,vec2(.66,.75))),3.);
  return vec3(1.,.86,.68)*((s*14.+s2*4.5+.30*exp(-max(d,0.)*5.))*on+far*13.)+vec3(.95,.45,.55)*(low*.55)+vec3(.05,.025,.045);
}`;

const FS_MAIN = HEAD + LIGHT + `uniform sampler2D uA, uB, uC; uniform vec3 uK[3]; uniform vec4 uTray, uDecA, uBiasA, uDecB, uBiasB; uniform float uRough, uCorner, uTick, uSkin, uPart, uRad; uniform vec4 uPull;
vec3 tone(vec3 x){ x*=1.+.12*uWarm; x=x/(1.+.24*max(x.r,max(x.g,x.b))); return mix(12.92*x,1.055*pow(max(x,1e-5),vec3(1./2.4))-.055,step(.0031308,x)); }
// Between two fingers: a film with threads in it, drawn together in the middle, and slits that open as it is pulled further.
float web(vec2 p){
  vec2 d=uPull.zw-uPull.xy, c=p-.5*(uPull.xy+uPull.zw); float l=length(d), t=dot(c,d)/(l*l)*2., s=(c.x*d.y-c.y*d.x)/l, q=max(0.,1.-t*t)*smoothstep(1.3,3.4,length(vec2((1.-abs(t))*l*.5,s))/uRad), u=s*(1.+.75*q)+22.*(vn(vec2(t*1.5+5.,s*.022))-.5)+7.*(vn(vec2(t*4.+uSeed*30.,s*.05))-.5);
  float a=vn(vec2(u*.055+9.,t*.8+uSeed*40.)), b=vn(vec2(u*.16,t*1.1+uSeed*70.)), f=.64*a+.36*b, cut=mix(.10,.45,uPart)*sqrt(q);
  return 3.4+13.*smoothstep(.45,.85,f)+5.*b*b*(1.-.5*q)+4.5*exp(-pow((f-cut-.05)/.035,2.))*q-9.*smoothstep(cut+.02,cut-.05,f);
}
void main(){
  vec2 p=uv*uRes; float S=min(uRes.x,uRes.y); vec2 P=(p-.5*uRes)/S;
  const vec3 L=vec3(-.52,-.58,.627);
  vec4 A=(spline(uA,uv,uGrid)-uBiasA)*uDecA, B=(spline(uB,uv,uGrid)-uBiasB)*uDecB;
  float H=A.z; vec2 g=B.xy;
  float pool=exp(-2.1*dot(P-vec2(-.25,-.22),P-vec2(-.25,-.22)));

  // --- the tray: dark glazed stoneware
  vec2 mid=.5*(uTray.xy+uTray.zw), hw=.5*(uTray.zw-uTray.xy), c=p-mid; float d=rbox(c,hw,uCorner);
  vec2 e=vec2(1.,0.), n2=normalize(vec2(rbox(c+e.xy,hw,uCorner)-d,rbox(c+e.yx,hw,uCorner)-d)+1e-5);
  vec3 col=mix(vec3(.0100,.0042,.0082),vec3(.044,.0150,.0315),pool)*(.94+.12*fbm(p*.012));
  float under=smoothstep(34.,-14.,rbox(c-vec2(15.,20.),hw,uCorner)); col*=1.-.72*under;
  float lip=15., inner=smoothstep(-lip+1.,-lip-1.,d);
  float on=smoothstep(.8,-.8,d);
  if(on>0.){
    float t=clamp(-d/lip,0.,1.), sl=mix(1.1,-1.5,smoothstep(.1,1.,t));
    float wall=smoothstep(-lip-16.,-lip,d); // the inside falls away in a cove
    vec3 N=normalize(vec3(mix(n2*sl,-n2*1.25*wall,inner),1.)), R=vec3(2.*N.z*N.xy,2.*N.z*N.z-1.);
    float dif=max(dot(N,L),0.);
    float sh=smoothstep(26.,-26.,rbox(c-vec2(16.,19.),hw-lip,uCorner-lip)); // the lip shades the floor below it
    vec3 clay=mix(vec3(.050,.0225,.040),vec3(.030,.0125,.0235),inner)*(.8+.4*fbm(p*.05))+vec3(.02,.012,.012)*step(.965,h1(floor(p*.8)))*(1.-inner*.6);
    vec3 tray=clay*(.22+1.5*dif*mix(1.,.35+.65*sh,inner))*(.45+.9*pool);
    float F=.045+.5*pow(1.-N.z,4.);
    tray+=env(R,P,.07)*F*mix(.85,.16,inner)*(.5+.6*pool);
    // the slab's own shade
    float over=(texture2D(uA,uv+vec2(-15.,-18.)/uRes).z-uBiasA.z)*uDecA.z, near=(texture2D(uA,uv+vec2(-5.,-6.)/uRes).z-uBiasA.z)*uDecA.z;
    tray*=1.-inner*(.55*smoothstep(0.,34.,over)+.3*smoothstep(0.,16.,near));
    col=mix(col,tray,on);
  }

  // --- the slime
  if(H>.4){
    vec2 q=uv-A.xy/uRes; vec4 m=texture2D(uC,q);
    float st=B.w, thin=smoothstep(30.,6.,H);
    // fine strands across the pull: they stand up when the slime is stretched and let go of each other when it is thin
    vec2 o=1./uRes; vec4 rel=vec4(2.2,-1.8,.3,3.9), m0=texture2D(uC,q+vec2(o.x,0)), m1=texture2D(uC,q-vec2(o.x,0)), m2=texture2D(uC,q+vec2(0,o.y)), m3=texture2D(uC,q-vec2(0,o.y));
    vec2 mg=vec2(dot(m0-m1,rel),dot(m2-m3,rel)); m.rgb=.36*m.rgb+.16*(m0+m1+m2+m3).rgb;        // the same four soften the steps of the texture
    float micro=.003+.24*smoothstep(.15,1.6,st)*(1.-.5*thin);
    H=max(H+(m.a-.56)*30.*thin*smoothstep(.2,1.,st),min(H,4.));
    g+=mg*micro;
    float film2=uSkin*smoothstep(.25,1.1,st)*smoothstep(30.,10.,H);
    if(film2>.01){ float y=web(p); g=mix(g,vec2(web(p+vec2(1.,0.))-y,web(p+vec2(0.,1.))-y),film2); H=mix(H,y,film2); }
    float gl=length(g), edge=smoothstep(-.8,.8,(H-2.2)/max(gl,.22));
    vec3 N=normalize(vec3(-g,1.)), M=normalize(vec3(-g*2.3,1.)), R=vec3(2.*N.z*N.xy,2.*N.z*N.z-1.);
    vec3 w=m.rgb*m.rgb*m.rgb; w/=w.r+w.g+w.b+1e-4; vec3 k=uK[0]*w.r+uK[1]*w.g+uK[2]*w.b;
    // one sees a little way down into it: the ribbons below, bent by the surface
    vec3 w2=texture2D(uC,q+(N.xy*-.34*H+vec2(7.,9.))/uRes).rgb; k=mix(k,uK[0]*w2.r+uK[1]*w2.g+uK[2]*w2.b,.30);
    float wrap=max(0.,(dot(M,L)+.30)/1.30), film=max(max(A.w,film2),.8*thin*smoothstep(.2,1.,st)), depth=H/46.; wrap*=wrap;
    k=mix(k,vec3(.90,.70,.56),.05+.20*smoothstep(.56,.86,m.a)); vec3 body=pow(k,vec3(.88+.22*depth))*mix(.76,1.06,m.a)*.92;
    float shade=(texture2D(uA,uv+vec2(-13.,-15.)/uRes).z-uBiasA.z)*uDecA.z-H, far=(texture2D(uA,uv+vec2(-30.,-34.)/uRes).z-uBiasA.z)*uDecA.z-H;
    float ao=1.-.80*clamp(B.z,0.,1.), shadow=1.-.45*smoothstep(3.,24.,shade)-.18*smoothstep(6.,36.,far);
    vec3 lit=vec3(1.20,1.0,.82)*(2.7*wrap)*shadow+vec3(.13,.07,.13);
    vec3 x=(body*lit*ao+pow(k,vec3(1.5))*vec3(.26,.12,.15)*(1.-min(1.,wrap*1.6)))*(.20+.86*pool);
    // light goes in up to the left and comes out, redder, where the slab is thin and on the far side of every fold
    float back=max(0.,dot(normalize(g+1e-4),-L.xy/.78))*smoothstep(.15,1.1,gl);
    x+=pow(k,vec3(1.45))*vec3(1.25,.90,.8)*(.60*exp(-H/17.)+.50*back*exp(-H/60.))*(.35+.75*pool)*ao;
    x+=mix(k,vec3(1.,.9,.8),.35)*film*.28*(.4+.7*pool);
    // translucent where thin
    float op=1.-exp(-max(H-1.5,0.)/mix(3.,9.,film2)); op=mix(op,max(op,mix(.62,.48,film2)),film);
    float F=.040+.55*pow(1.-N.z,4.);
    vec3 spec=env(R,P,uRough+.05*smoothstep(.10,.9,st)+.02*film2)*F*mix(1.,.75,1.-ao);
    col=mix(col,x*mix(1.,.9,thin),op*edge)+spec*edge*smoothstep(1.5,6.,H)*(1.-.5*smoothstep(8.,30.,shade));
  }
  col*=1.-.30*smoothstep(.5,1.15,length(P*vec2(.8,.95)));
  gl_FragColor=vec4(tone(col)+(h1(gl_FragCoord.xy+uTick)-.5)*.012,1.);
}`;

// Flakes, pearls and blisters: x, y, radius, kind (0, 1, 2), r, g, b, glint
const VS_BIT = `attribute vec4 a, b; varying vec4 c; varying float k; varying vec2 at; uniform vec2 uRes; uniform float uDpr;
void main(){ gl_Position=vec4(a.x/uRes.x*2.-1.,1.-a.y/uRes.y*2.,0.,1.); gl_PointSize=a.z*2.*uDpr; c=b; k=a.w; at=a.xy; }`;
const FS_BIT = `precision highp float; varying vec4 c; varying float k; varying vec2 at; uniform vec2 uRes;` + LIGHT + `
void main(){
  vec2 q=gl_PointCoord*2.-1.; float r=length(q);
  if(k<.5){ float a=smoothstep(1.,.35,r)*c.a; gl_FragColor=vec4(c.rgb*a,a*.9); return; }
  float S=min(uRes.x,uRes.y); vec3 L=vec3(-.52,-.58,.627);
  if(k>1.5){ // a blister: a thin dome of slime over air. It is mostly what one sees through it, a bright edge and the lamp twice.
    float R=.84, l=r/R, in_=smoothstep(1.,.955,l); vec3 N=vec3(q/R,sqrt(max(.0,1.-min(l*l,1.)))); float up=dot(q,vec2(-.66,-.75))/max(r,.01);
    float rim=smoothstep(.62,1.,l)*in_, a=in_*(.10+.30*rim*(.5+.5*up))*c.a, wet=exp(-pow((l-1.03)/.07,2.))*.35*c.a;
    vec2 h=q/R-vec2(-.36,-.42); h=mat2(.75,-.66,.66,.75)*h; float win=smoothstep(.06,.0,rbox(h,vec2(.20,.10),.07)); vec2 h2=q/R-vec2(.44,.50); h2=mat2(.75,-.66,.66,.75)*h2; float win2=smoothstep(.14,.0,rbox(h2,vec2(.16,.03),.03));
    vec3 x=vec3(1.,.90,.76)*(win*.92+win2*.34+pow(rim,2.)*(.16+.50*max(0.,-up)))*in_*c.a+c.rgb*rim*.25*c.a;
    gl_FragColor=vec4(x,min(1.,a+wet*(1.-in_)+win*.9*in_*c.a)); return; }
  // a pearl, half sunk: the slime climbs a little up its side
  float R=.70, px=.06; vec2 s=q/R; float l=length(s), body=smoothstep(1.,1.-px*1.6,l); vec3 N=vec3(s*.96,sqrt(max(0.,1.-min(l*l,1.)*.92)));
  float d=max(0.,(dot(N,L)+.25)/1.25);
  // nacre: rose, cream and a breath of green lie in rings round the light
  float turned=dot(N,normalize(vec3(-.35,-.4,.85))); vec3 sheen=mix(vec3(.86,.60,.66),vec3(.98,.86,.72),smoothstep(.35,.95,turned)); sheen=mix(sheen,vec3(.70,.80,.78),.55*exp(-pow((turned-.55)/.16,2.)));
  vec3 x=mix(vec3(.13,.06,.09),sheen,d*(.35+.65*d))*c.a*1.9;
  x+=(c.rgb*.34+vec3(.10,.05,.05))*smoothstep(.35,1.,l)*max(0.,dot(N.xy,vec2(.66,.75)))*c.a;                       // it takes up the colour it lies in
  vec2 hw=s-vec2(-.34,-.40); hw=mat2(.75,-.66,.66,.75)*hw; x+=vec3(1.,.93,.80)*smoothstep(.09,-.02,rbox(hw,vec2(.19,.085),.05))*1.5*c.a;
  x=x/(1.+.24*max(x.r,max(x.g,x.b))); x=pow(max(x,0.),vec3(.4545));
  float ring=smoothstep(1.,.80,r)*(1.-body), up=dot(normalize(q+1e-4),vec2(-.66,-.75));
  float dark=ring*(.30-.30*up)*smoothstep(1.,.72,r);
  gl_FragColor=vec4(x*body,body+dark*(1.-body));
}`;

// ---------------------------------------------------------------- saving

// The marbling is large calm areas, so a small adaptive arithmetic coder shrinks it well: first which pigment leads in each
// texel, guessed from its neighbours, then the silk in 16 steps at half the resolution.
const pack = (a) => { let s = ''; for (let i = 0; i < a.length; i += 4096) s += String.fromCharCode.apply(null, a.slice(i, i + 4096)); return btoa(s); };
function unpack(s) { try { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < a.length; i++) a[i] = b.charCodeAt(i); return a; } catch { return null; } }
/** One bit at a time. With data it reads, without it writes; both learn the same odds. */
function coder(data) {
  const odds = new Uint16Array(1024).fill(2048), out = []; let lo = 0, hi = 0xffffffff, x = 0, at = 0;
  if (data) for (; at < 4; at++) x = (x << 8 | (data[at] || 0)) >>> 0;
  return {
    bit(b, c) {
      const p = odds[c], mid = lo + ((hi - lo) >>> 12) * p; if (data) b = x <= mid ? 1 : 0;
      if (b) { hi = mid; odds[c] += (4096 - p) >> 4; } else { lo = mid + 1; odds[c] -= p >> 4; }
      while (((lo ^ hi) & 0xff000000) === 0) { if (data) x = (x << 8 | (data[at++] || 0)) >>> 0; else out.push(hi >>> 24); lo = lo << 8 >>> 0; hi = (hi << 8 | 255) >>> 0; }
      return b;
    },
    end() { for (let k = 0; k < 4; k++) { out.push(lo >>> 24); lo = lo << 8 >>> 0; } return out; },
  };
}
/** Walks both layers in the same order, writing or reading. */
function walk(c, w, h, lead, silk) {
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
    const l = x ? lead[i - 1] : 0, u = y ? lead[i - w] : 0, v = y && x < w - 1 ? lead[i - w + 1] : u, z = y && x ? lead[i - w - 1] : u, k = l * 27 + u * 9 + v * 3 + z;
    lead[i] = c.bit(lead[i] === l ? 1 : 0, k) ? l : (l + 1 + c.bit(lead[i] === (l + 2) % 3 ? 1 : 0, 81 + k)) % 3;
  }
  const sw = w >> 1, sh = h >> 1;
  for (let y = 0, i = 0; y < sh; y++) for (let x = 0; x < sw; x++, i++) {
    const near = (x ? silk[i - 1] : 8) + (y ? silk[i - sw] : 8) >> 1; let n = 1; for (let k = 3; k >= 0; k--) n = n * 2 + c.bit(silk[i] >> k & 1, 256 + near * 16 + n); silk[i] = n & 15;
  }
}
function freeze({ px, w, h }) {
  const lead = new Uint8Array(w * h), sw = w >> 1, silk = new Uint8Array(sw * (h >> 1)), c = coder();
  for (let i = 0; i < lead.length; i++) { const r = px[i * 4], g = px[i * 4 + 1], b = px[i * 4 + 2]; lead[i] = r >= g && r >= b ? 0 : g >= b ? 1 : 2; }
  for (let i = 0; i < silk.length; i++) { const j = ((i / sw | 0) * 2 * w + i % sw * 2) * 4 + 3; silk[i] = px[j] + px[j + 4] + px[j + w * 4] + px[j + w * 4 + 4] >> 6; }
  walk(c, w, h, lead, silk); return { w, h, c: pack(c.end()) };
}
function thaw(m) {
  if (!m || !Number.isInteger(m.w) || !Number.isInteger(m.h) || m.w < 20 || m.h < 20 || m.w > 1000 || m.h > 1000 || typeof m.c !== 'string' || m.c.length < 60) return null;
  const d = unpack(m.c), { w, h } = m, sw = w >> 1, sh = h >> 1; if (!d) return null;
  const lead = new Uint8Array(w * h).fill(9), silk = new Uint8Array(sw * sh), px = new Uint8Array(w * h * 4); walk(coder(d), w, h, lead, silk);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { // the silk evenly between its coarser points
    const u = Math.min(sw - 1, x >> 1), v = Math.min(sh - 1, y >> 1), u2 = clamp(u + (x & 1 ? 1 : -1), 0, sw - 1), v2 = clamp(v + (y & 1 ? 1 : -1), 0, sh - 1);
    px[i * 4 + lead[i]] = 255; px[i * 4 + 3] = 8 + 9 * silk[v * sw + u] + 3 * (silk[v * sw + u2] + silk[v2 * sw + u]) + silk[v2 * sw + u2];
  }
  return { w, h, px };
}

// ---------------------------------------------------------------- the toy

let nodes = NODES;                                            // fewer once this iPad has shown that it is slow

function create(host, ctx) {
  const snd = ctx.snd, calm = !!ctx.calm, rnd = Math.random, hues = ctx.colors.map(linear);
  const old = ctx.saved && typeof ctx.saved === 'object' ? ctx.saved : {}, kept = thaw(old.m);
  const okSet = Array.isArray(old.k) && old.k.length === 3 && new Set(old.k).size === 3 && old.k.every((k) => Number.isInteger(k) && k >= 0 && k < 5);
  const visits = (Number.isInteger(old.n) && old.n > 0 ? old.n % 1e6 : 0) + 1;
  let pig = kept && okSet ? old.k.slice() : SETS[Math.floor(rnd() * SETS.length)].slice();
  const seed = kept && old.s > 0 && old.s < 1 ? old.s : rnd(), part = (i) => { const v = Math.sin(seed * 971 + i * 12.9898) * 43758.5453; return v - Math.floor(v); };  // the lie of the slab comes from one number
  const lumps = Array.from({ length: 6 }, (_, i) => { const a = part(i) * 6.283, l = 170 + i * 52 + part(i + 9) * 40; return [Math.cos(a) * 6.283 / l, Math.sin(a) * 6.283 / l, part(i + 18) * 6.283, 2 + i * 0.6]; });

  // Her slime is as she left it, but while she plays the rarest colour slowly turns into one it did not have before.
  let next = pig, turned = 1, turnAt = 0;
  if (kept) { const sum = [0, 0, 0]; for (let i = 0; i < kept.px.length; i += 4) for (let c = 0; c < 3; c++) sum[c] += kept.px[i + c]; const others = [0, 1, 2, 3, 4].filter((c) => !pig.includes(c)); turnAt = sum.indexOf(Math.min(...sum)); next = pig.slice(); next[turnAt] = others[Math.floor(rnd() * 2)]; turned = 0; }

  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;background:#1B0E18;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none';
  host.appendChild(canvas);

  // --- The sheet. e: elastic pull (springs back), p: plastic pull (creeps back), c: pull since the marbling was last redrawn,
  // h: height above or below the resting slab, q: the part of h that has settled and only heals slowly.
  let W = 0, H = 0, cs = 8, gw = 0, gh = 0, n = 0, tray = [0, 0, 1, 1], corner = 60, RAD = 46, F = null, angle = 0;
  const NAMES = ['ex', 'ey', 'px', 'py', 'cx', 'cy', 'h', 'q'];
  function allocate() {
    n = gw * gh; F = { a: new Float32Array(n * 4), b: new Float32Array(n * 4) };
    for (const k of ['vx', 'vy', 'wx', 'wy', 'tx', 'ty', 'hv', 'rest', 'wall', 'top', 'base', 'blur', 'tmp', 'st']) F[k] = new Float32Array(n);
    for (const k of NAMES) { F[k] = new Float32Array(n); F[k + '2'] = new Float32Array(n); }
    const cx = (tray[0] + tray[2]) / 2, cy = (tray[1] + tray[3]) / 2, gap = W < 500 ? 13 : 24, hw = (tray[2] - tray[0]) / 2 - 15, hh = (tray[3] - tray[1]) / 2 - 15;
    const box = (x, y, a, b, r) => { const u = Math.abs(x) - a + r, v = Math.abs(y) - b + r; return Math.hypot(Math.max(u, 0), Math.max(v, 0)) + Math.min(Math.max(u, v), 0) - r; };
    for (let y = 0, i = 0; y < gh; y++) for (let x = 0; x < gw; x++, i++) {
      const X = (x + 0.5) * W / gw - cx, Y = (y + 0.5) * H / gh - cy;
      F.wall[i] = smooth(2, -16, box(X, Y, hw, hh, corner - 15));
      const wave = 6 * Math.sin(X * 0.011 + seed * 40) + 6 * Math.sin(Y * 0.014 - seed * 70) + 3 * Math.sin((X - Y) * 0.021 + seed * 20);
      const d = -box(X, Y, hw - gap, hh - gap, Math.min(hw, hh) * 0.42) + wave - 5, t = clamp(d / EDGE, 0, 1), dome = 1 - (1 - t) ** 2.4;
      let l = 0; for (const [kx, ky, f, m] of lumps) l += m * Math.sin(X * kx + Y * ky + f);
      F.rest[i] = (d < 0 ? Math.max(-40, d * THICK * 2.4 / EDGE) : THICK * dome) + l * smooth(0.1, 1, dome);  // below zero outside, so that the outline is smooth
    }
  }

  /** A slow iPad gets a coarser sheet: the spline evens it out. What is on it is carried over. */
  function coarsen() {
    if (R && moved > 0.05) { compose(); bake(); }
    const old = F, w = gw, h = gh; nodes = 8000; mesh();
    for (const k of [...NAMES, 'vx', 'vy', 'hv', 'st']) for (let y = 0, i = 0; y < gh; y++) for (let x = 0; x < gw; x++, i++) {
      const u = clamp((x + 0.5) * w / gw - 0.5, 0, w - 1.001), v = clamp((y + 0.5) * h / gh - 0.5, 0, h - 1.001), o = (v | 0) * w + (u | 0), s = u % 1, q = v % 1, a = old[k];
      F[k][i] = (a[o] * (1 - s) + a[o + 1] * s) * (1 - q) + (a[o + w] * (1 - s) + a[o + w + 1] * s) * q;
    }
    if (R) { gl.deleteTexture(R.A); gl.deleteTexture(R.B); R.A = grid(); R.B = grid(); }
  }
  const mesh = () => { cs = Math.max(6.4, Math.sqrt(W * H / nodes)); gw = Math.round(W / cs); gh = Math.round(H / cs); allocate(); };

  // --- Hands
  // A free slot has id null. Never test the sign: Safari on iPad gives fingers large negative ids.
  const hand = () => ({ id: null, touch: false, x: 0, y: 0, sx: 0, sy: 0, ox: 0, oy: 0, lx: 0, ly: 0, vx: 0, vy: 0, ax: 0, ay: 0, age: 0, still: 0, speed: 0, depth: 0, was: 0, sink: 0, k: 0, ring: 0, work: 0, amount: 1, mx: 0, my: 0, ux: 0, uy: 0, pen: 0, size: 0, drawn: false });
  const fingers = Array.from({ length: 10 }, hand), ghost = hand();
  let touched = false, idle = 0, over = false, dead = false, clock = 0, down = 0, nextHue = 0, busy = 0, energy = 0;
  const slot = (id) => { for (let i = 0; i < 10; i++) if (fingers[i].id === id) return fingers[i]; return null; };
  function grab(f, x, y) { f.x = f.sx = f.lx = f.ax = x; f.y = f.sy = f.ly = f.ay = y; f.vx = f.vy = f.age = f.still = f.speed = f.depth = f.was = f.sink = f.ring = f.work = 0; f.amount = 1; f.drawn = false; }

  function onDown(e) {
    if (over || dead) return;
    e.preventDefault(); snd.unlock(); sounds();
    const f = slot(e.pointerId) || slot(null); if (!f) return;
    try { canvas.setPointerCapture(e.pointerId); } catch {}
    const b = canvas.getBoundingClientRect();
    if (ghost.id !== null) letGo(ghost);
    touched = true; grab(f, e.clientX - b.left, e.clientY - b.top); f.id = e.pointerId; f.touch = e.pointerType === 'touch'; f.k = nextHue = (nextHue + 1) % 3;
    const u = thumb(f.x, f.y);
    if (!popAt(f.x, f.y, 1.25)) { snd.bloop(150 + rnd() * 40, 0.5, u); snd.thud(0.34, 105, u); }
    for (const g of pearls) if (Math.hypot(g.x - f.x, g.y - f.y) < 30) { snd.glass(snd.note(6 + pearls.indexOf(g) % 4), 0.16, u); break; }
  }
  function onMove(e) { const f = slot(e.pointerId); if (!f) return; const b = canvas.getBoundingClientRect(); f.x = e.clientX - b.left; f.y = e.clientY - b.top; }
  // For a touch only a real lift counts, or that no finger is left.
  function onUp(e) { const f = slot(e.pointerId); if (f && !(e.type !== 'pointerup' && e.pointerType === 'touch' && down)) letGo(f); }
  const onStart = (e) => { e.preventDefault(); down = e.targetTouches.length; };
  const onEnd = (e) => { down = e.targetTouches.length; if (!down) for (const f of fingers) if (f.id !== null && f.touch) letGo(f); };
  const thumb = (x) => clamp(x / W * 2 - 1, -1, 1) * 0.6;

  // The finger leaves: the slime springs up after it. From deep down it lets go with a blop.
  function letGo(f) {
    if (n && f !== ghost) while (f.age < 3) { steer(f); press(f); }                // a tap shorter than a picture still leaves its mark
    const quiet = f === ghost ? 0.25 : 1, deep = f.sink, d = f.depth; f.id = null;
    if (!n) return; if (f.drawn && R) runOut(f);
    const r = RAD * 1.5, kick = (150 + 420 * deep) * d * f.amount * (calm ? 0.6 : 1);
    around(f.sx, f.sy, r * 2, (i, r2) => { const g = Math.exp(-r2 / (r * r * 0.5)); F.hv[i] += kick * g; F.q[i] -= (F.q[i]) * 0.62 * Math.exp(-r2 / (r * r)); });
    const u = thumb(f.sx), v = quiet * clamp(0.3 + d * 0.5, 0, 1);
    if (deep > 0.25) { snd.bloop(mix(150, 92, deep), 0.9 * v, u); snd.bloop(mix(260, 190, deep), 0.5 * v, u); snd.thud(0.7 * v * deep, 82, u); if (rnd() < 0.8) bubble(f.sx, f.sy, 20 + 8 * deep); }
    else if (quiet === 1) { snd.bloop(185 + rnd() * 70, 0.42 * v, u); kiss(0.5 * v, u); }
    // Led far away it snaps back.
    const far = smooth(50, 170, Math.hypot(at(F.ex, f.sx, f.sy), at(F.ey, f.sx, f.sy))) * v; if (far > 0.1) { snd.bloop(330 - 120 * far, 0.7 * far, u); kiss(0.9 * far, u); snd.thud(0.5 * far, 130, u); }
    busy = 1;
  }
  function around(x, y, r, fn) {
    const kx = gw / W, ky = gh / H, x0 = Math.max(1, Math.ceil((x - r) * kx - 0.5)), x1 = Math.min(gw - 2, Math.floor((x + r) * kx - 0.5)), y0 = Math.max(1, Math.ceil((y - r) * ky - 0.5)), y1 = Math.min(gh - 2, Math.floor((y + r) * ky - 0.5)), rr = r * r;
    for (let j = y0; j <= y1; j++) for (let k = x0; k <= x1; k++) { const dx = (k + 0.5) / kx - x, dy = (j + 0.5) / ky - y, r2 = dx * dx + dy * dy; if (r2 < rr) fn(j * gw + k, r2, dx, dy); }
  }
  /** The same round the whole way a finger went in this tick, or a fast swipe would leave a row of separate dents. */
  function along(f, r, fn) {
    const lx = f.sx - f.ox, ly = f.sy - f.oy, l2 = lx * lx + ly * ly + 1e-6, rr = r * r;
    around(f.sx - lx / 2, f.sy - ly / 2, r + Math.sqrt(l2) / 2, (i, _, x, y) => { const t = clamp((x * lx + y * ly) / l2, -0.5, 0.5), dx = x - lx * t, dy = y - ly * t, r2 = dx * dx + dy * dy; if (r2 < rr) fn(i, r2, dx, dy); });
  }
  const reach = (f) => Math.hypot(f.sx - f.ox, f.sy - f.oy) / STEP;
  const at = (a, x, y) => { const u = clamp(x * gw / W - 0.5, 0, gw - 1.001), v = clamp(y * gh / H - 0.5, 0, gh - 1.001), i = u | 0, j = v | 0, s = u - i, t = v - j, o = j * gw + i; return (a[o] * (1 - s) + a[o + 1] * s) * (1 - t) + (a[o + gw] * (1 - s) + a[o + gw + 1] * s) * t; };

  // The pull of one finger on the sheet: it drags what it lies on, and the slime beside it turns back past it.
  function drag(f) {
    const s2 = RAD * RAD * 2.1, vx = f.vx, vy = f.vy, out = (f.depth - f.was) / STEP * 30, m = f.amount, V = F.vx, U = F.vy;
    const hold = smooth(0.5, 2, f.still), inn = hold * (7 + 5 * Math.sin(f.age * 0.09)), turn = hold * 15 * (f.k & 1 ? 1 : -1);
    along(f, RAD * 3.4, (i, r2, dx, dy) => {
      const u = r2 / s2, g = Math.exp(-u), on = (vx * dx + vy * dy) / s2, b = Math.min(1, 1.5 * Math.exp(-u * 0.8)) * m * F.wall[i], rl = Math.sqrt(r2) / RAD, rim = rl * Math.exp(-rl * rl * 0.5);
      const k = rim / (Math.sqrt(r2) + 1), rad = (out - inn) * k;
      V[i] += (g * (vx * (1 - 0.3 * u) + 0.3 * dx * on) + dx * rad - dy * turn * k - V[i]) * b;
      U[i] += (g * (vy * (1 - 0.3 * u) + 0.3 * dy * on) + dy * rad + dx * turn * k - U[i]) * b;
    });
  }
  // The dent: a fingertip's shape, deeper the longer it is held. What it pushes away stands up round it as a lip.
  function press(f) {
    const close = f.sink * (1 - f.sink * 0.1), rho = RAD * (0.98 - 0.26 * close), r2k = 1 / (rho * rho), D = THICK * f.depth * f.amount, h = F.h;
    along(f, rho * 2.4, (i, r2) => {
      const u = r2 * r2k, g = D * Math.exp(-u * u * 0.55), want = Math.max(-g, 6 - F.base[i]);      // a skin is always left under it
      if (h[i] > want && g > 1 && F.base[i] > 6) { h[i] += (want - h[i]) * 0.55; F.hv[i] *= 0.6; }
    });
    const ring = RAD * (1.58 - 0.46 * close), w = RAD * (0.40 - 0.06 * close), lip = (24 + 10 * close) * f.depth * f.amount * (1 - 0.9 * smooth(1100, 2200, reach(f)));
    const run = Math.min(1, f.speed / 260), sp = Math.hypot(f.vx, f.vy) + 1, ux = f.vx / sp * run, uy = f.vy / sp * run;            // none behind a moving finger, nor on a drawn skin
    along(f, ring + w * 2.4, (i, r2, dx, dy) => { const l = Math.sqrt(r2), t = (l - ring) / w, g = lip * Math.exp(-t * t) * F.wall[i] * (1 - smooth(0.3, 1, F.st[i])) * clamp(1 - run + (dx * ux + dy * uy) / (l + 1e-3) * 1.1, 0, 1); if (g > 0.3 && h[i] < g) { h[i] += (g - h[i]) * 0.3; F.hv[i] *= 0.8; } });
  }

  // Between two fingers that move apart it is drawn out to a skin, in the end to strands.
  const near = new Float32Array(100), web = { skin: 0, part: 0, snap: 0.15, x0: 0, y0: 0, x1: 1, y1: 0 };
  function stretch() {
    let most = 0, part = web.part;
    for (let i = 1; i < 10; i++) for (let j = 0; j < i; j++) {
      const a = fingers[i], b = fingers[j], k = i * 10 + j; if (a.id === null || b.id === null) { near[k] = 0; continue; }
      const dx = b.sx - a.sx, dy = b.sy - a.sy, d = Math.hypot(dx, dy) + 1; if (!near[k]) near[k] = Math.max(d, RAD * 1.6); near[k] = Math.max(Math.min(near[k], d), RAD * 1.6);
      const thin = smooth(1.15, 2.7, d / near[k]); if (thin < 0.01) continue;
      if (thin > most) { most = thin; web.x0 = a.sx; web.y0 = a.sy; web.x1 = b.sx; web.y1 = b.sy; part = smooth(1.8, 5, d / near[k]); }
      around((a.sx + b.sx) / 2, (a.sy + b.sy) / 2, d / 2 + RAD, (n, r2, x, y) => {
        const t = (x * dx + y * dy) / (d * d) * 2, s = (x * dy - y * dx) / d, w = RAD * (1.1 + 0.6 * thin) * (1 - 0.35 * t * t), g = thin * Math.exp(-((s / w) ** 4)) * smooth(0.1, 1.2, Math.hypot((1 - Math.abs(t)) * d / 2, s) / RAD) * (Math.abs(t) < 1 ? 1 : 0); if (g < 0.03) return;
        const want = (3.4 - F.base[n]) * g; if (F.h[n] > want) { F.h[n] += (want - F.h[n]) * 0.3; F.hv[n] *= 0.5; } F.st[n] = Math.max(F.st[n], 1.5 * g);
      });
    }
    web.skin = most ? mix(web.skin, most, 0.35) : web.skin * 0.84; web.part += ((most ? part : 1.3) - web.part) * 0.2;       // let go, the last threads part too
    if (!most) web.snap = 0.15; else if (web.part > web.snap) { web.snap += 0.06 + rnd() * 0.1; const u = thumb((web.x0 + web.x1) / 2); snd.bloop(380 + rnd() * 260, 0.3, u); kiss(0.55, u); }      // one thread after another lets go
  }

  function steer(f) {
    f.lx = mix(f.x, f.lx, 0.35); f.ly = mix(f.y, f.ly, 0.35);                     // irons out uneven touch events
    const ix = clamp(f.lx, tray[0] + 20, tray[2] - 20), iy = clamp(f.ly, tray[1] + 20, tray[3] - 20);
    if (!f.age) { f.sx = ix; f.sy = iy; }
    f.ox = f.sx; f.oy = f.sy;
    const vx = (ix - f.sx) / STEP, vy = (iy - f.sy) / STEP, v = Math.hypot(vx, vy), cap = v > 1500 ? 1500 / v : 1;
    f.vx = vx * cap * f.amount; f.vy = vy * cap * f.amount; f.sx = ix; f.sy = iy; f.speed += (Math.min(v, 2500) - f.speed) * 0.25; f.age++;
    // A child's finger trembles: it has moved when it gets away from an anchor that follows it slowly.
    f.ax += (ix - f.ax) * 0.06; f.ay += (iy - f.ay) * 0.06;
    const away = Math.hypot(ix - f.ax, iy - f.ay); if (away > 13) f.still = Math.max(0, f.still - 0.12); else f.still += STEP;
    f.was = f.depth;
    const want = away > 13 ? 0.60 : 0.58 + 0.40 * (1 - Math.exp(-f.still / 1.5));
    f.depth += (want - f.depth) * (f.depth < want ? (f.age < 12 ? 0.22 : 0.05) : 0.08);
    f.sink += ((f.still > 3 ? smooth(3, 6.5, f.still) : 0) - f.sink) * 0.05;
    // Held down for long, the slime keeps working round the finger: slow rings, and air finding its way out.
    if (f.still > 1.6 && f !== ghost) {
      f.ring += STEP;
      if (f.ring > 1.15) { f.ring = rnd() * 0.3; const k = 46 + 40 * f.sink; around(f.sx, f.sy, RAD * 3, (i, r2) => { const t = Math.sqrt(r2) / RAD - 1.5; F.hv[i] += k * Math.exp(-t * t * 6); }); snd.bloop(118 + rnd() * 70, 0.3 + 0.2 * f.sink, thumb(f.sx)); kiss(0.3, thumb(f.sx));
        if (f.still > 4 && rnd() < 0.55) { const a = rnd() * 6.283, r = RAD * (2.3 + rnd() * 1.2); bubble(f.sx + Math.cos(a) * r, f.sy + Math.sin(a) * r, 15 + rnd() * 9); } }
    }
    if (f !== ghost) {
      // Work done on the slime is heard as small wet sounds.
      f.work += Math.min(f.speed, 900) * STEP / 70 * (0.6 + rnd() * 0.8);
      if (f.work > 1) { f.work = 0; const q = Math.min(1, f.speed / 700); rnd() < 0.5 ? snd.bloop(130 + 150 * q + rnd() * 90, 0.16 + 0.2 * q, thumb(f.sx)) : kiss(0.28 + 0.4 * q, thumb(f.sx)); }
      popAt(f.sx, f.sy, 0.9);
      // In its wake a thread of another colour wells up from below.
      if (R && away > 13 && f.age > 14) thread(f, (f.sx - f.ax) / away, (f.sy - f.ay) / away); else { f.drawn = false; f.pen = 0; }
    }
  }

  // It starts as a hair, swells and thins as it goes, weaves a little and runs out in a point.
  function thread(f, ux, uy) {
    const t = f.age * 0.07 + f.k * 2, w = (6 * Math.sin(t * 1.9) + 4 * Math.sin(t * 0.8 + 1)) * (0.3 + 0.7 * f.pen), x = f.sx - at(F.cx, f.sx, f.sy) - uy * w, y = f.sy - at(F.cy, f.sx, f.sy) + ux * w;
    if (!f.drawn) { f.ux = f.uy = 0; f.mx = x; f.my = y; f.drawn = true; return; }
    const dx = x - f.mx, dy = y - f.my, l = Math.hypot(dx, dy); if (l < 1.5) return;      // it sticks to the slime: nothing to lay
    f.pen = Math.min(1, f.pen + l / 130); f.size = (W < 500 ? 4.2 : 6.5) * f.pen * (1 + 0.4 * Math.sin(t * 1.3) + 0.25 * Math.sin(t * 3.1)) * clamp(18 / l, 0.5, 1);
    dab(f.mx, f.my, x, y, Math.max(0.8, f.size), f.k, 0.7); f.ux += (clamp(dx, -12, 12) - f.ux) * 0.3; f.uy += (clamp(dy, -12, 12) - f.uy) * 0.3; f.mx = x; f.my = y;
  }
  function runOut(f) { for (let k = 1; k < 8; k++) { dab(f.mx, f.my, f.mx + f.ux, f.my + f.uy, Math.max(0.7, f.size * (1 - k / 8)), f.k, 0.7); f.mx += f.ux; f.my += f.uy; } f.drawn = false; }

  // --- Trapped air: a blister rises slowly, and bursts under a finger.
  const blisters = Array.from({ length: 8 }, () => ({ on: false, x: 0, y: 0, r: 0, t: 0, life: 9 }));
  let nextAir = 2.5;
  function bubble(x, y, r) {
    if (at(F.rest, x, y) < 34) return; for (const b of blisters) if (b.on && Math.hypot(b.x - x, b.y - y) < b.r + r + 8) return;
    for (const g of pearls) if (Math.hypot(g.x - x, g.y - y) < g.r + r + 4) return;
    const b = blisters.find((q) => !q.on); if (!b) return;
    b.on = true; b.x = x; b.y = y; b.r = r * (W < 500 ? 0.85 : 1); b.t = 0; b.life = 9 + rnd() * 8;
  }
  const dome = (b) => smooth(0, 1.5, b.t) * smooth(b.life, b.life - 2.2, b.t) * (1 + 0.04 * Math.sin(b.t * 5));
  function popAt(x, y, reach) {
    let hit = false;
    for (const b of blisters) if (b.on && dome(b) > 0.3 && Math.hypot(b.x - x, b.y - y) < b.r * reach + 10) { burst(b); hit = true; }
    return hit;
  }
  function burst(b) {
    b.on = false; busy = 1; const big = clamp((b.r - 14) / 18, 0, 1), u = thumb(b.x), r = b.r;
    around(b.x, b.y, r * 2.6, (i, r2) => { const t = Math.sqrt(r2) / r; F.h[i] += -15 * Math.exp(-t * t * 2.2) + 7 * Math.exp(-((t - 1.05) ** 2) * 9); F.hv[i] += 150 * Math.exp(-((t - 1.2) ** 2) * 5); });
    snd.bloop(mix(560, 300, big) * (0.94 + rnd() * 0.12), 0.75, u); snd.wood(mix(620, 380, big), 0.34, u); kiss(0.7, u);
  }
  function air() {
    nextAir -= STEP;
    if (nextAir < 0 && !over) { nextAir = 2.6 + rnd() * 3.6; for (let k = 0; k < 6; k++) { const x = mix(tray[0] + 60, tray[2] - 60, rnd()), y = mix(tray[1] + 60, tray[3] - 60, rnd()); if (fingers.every((f) => f.id === null || Math.hypot(f.sx - x, f.sy - y) > RAD * 3)) { bubble(x, y, 15 + rnd() * rnd() * 20); break; } } }
    for (const b of blisters) if (b.on) { b.t += STEP * (over ? 2.5 : 1); b.x += at(F.wx, b.x, b.y) * STEP; b.y += at(F.wy, b.x, b.y) * STEP; if (b.t > b.life) b.on = false; }
  }

  // --- One tick of the sheet, 1/60 s
  let haste = 0, moved = 0, still = 0, load = 0, pull = 0;
  function sheet() {
    const { vx, vy, wx, wy, tx, ty, hv, wall, top, ex, ey, px, py, cx, cy, h, q, st, ex2, ey2, px2, py2, cx2, cy2, h2, q2 } = F;
    let hands = ghost.id !== null ? 1 : 0; for (const f of fingers) if (f.id !== null) hands++;
    load += (Math.min(1.35, hands) - load) * (hands > load ? 0.2 : 0.5);             // while it is held the sheet gives; let go, it snaps back
    const taut = Math.min(load, 1), K = mix(150, 7, taut) * STEP, T = 6 * taut, damp = 1 - 6.2 * STEP, creep = over ? 1.6 : 0.16, loseE = (over ? 2.5 : 0.95) * STEP, Kh = mix(210, 50, taut) * STEP, wave = 5, dampH = 1 - 4.6 * STEP, heal = (over ? 2.2 : 0.30) * STEP, set = 1.1 * STEP, thin = 0.5 / cs * STEP;
    haste *= 0.97; for (const f of fingers) if (f.id !== null) haste = Math.max(haste, reach(f));
    const pulled = (hands > 1 ? 2.4 : 1.7) * (1 - 0.95 * smooth(900, 2000, haste));      // two hands pull it out to a skin; a swipe is over before it thins
    const soft = 0.07, gx = gw, e = n - gw - 1; let fast = 0, sum = 0;
    for (let i = gx + 1; i < e; i++) { const w = wall[i]; if (w === 0) { tx[i] = ty[i] = 0; continue; }
      tx[i] = (vx[i] * 0.72 + (vx[i - 1] + vx[i + 1] + vx[i - gx] + vx[i + gx]) * 0.07 - K * ex[i] + T * (ex[i - 1] + ex[i + 1] + ex[i - gx] + ex[i + gx] - 4 * ex[i])) * damp * w; ty[i] = (vy[i] * 0.72 + (vy[i - 1] + vy[i + 1] + vy[i - gx] + vy[i + gx]) * 0.07 - K * ey[i] + T * (ey[i - 1] + ey[i + 1] + ey[i - gx] + ey[i + gx] - 4 * ey[i])) * damp * w; }
    F.vx = tx; F.vy = ty; F.tx = vx; F.ty = vy;
    for (const f of fingers) if (f.id !== null) drag(f);
    if (ghost.id !== null) drag(ghost);
    for (let i = gx + 1; i < e; i++) { wx[i] = tx[i] - creep * px[i]; wy[i] = ty[i] - creep * py[i]; }
    const sx = STEP * gw / W, sy = STEP * gh / H;
    for (let y = 1, i = gx + 1; y < gh - 1; y++, i += 2) for (let x = 1; x < gw - 1; x++, i++) {
      if (wall[i] === 0) continue;
      const a = wx[i], b = wy[i], sp = a * a + b * b; if (sp > fast) fast = sp;
      // what was upstream, pulled one step further
      let u = x - a * sx, v = y - b * sy; u = u < 0 ? 0 : u > gw - 1.001 ? gw - 1.001 : u; v = v < 0 ? 0 : v > gh - 1.001 ? gh - 1.001 : v;
      const iu = u | 0, iv = v | 0, s = u - iu, t = v - iv, o = iv * gx + iu, w11 = s * t, w10 = s - w11, w01 = t - w11, w00 = 1 - s - t + w11, o1 = o + 1, o2 = o + gx, o3 = o2 + 1;
      const E = ex[o] * w00 + ex[o1] * w10 + ex[o2] * w01 + ex[o3] * w11 + tx[i] * STEP, G = ey[o] * w00 + ey[o1] * w10 + ey[o2] * w01 + ey[o3] * w11 + ty[i] * STEP;
      const lose = Math.min(0.2, loseE * (1 + (E * E + G * G) / 4200)); ex2[i] = E * (1 - lose) + soft * (ex[i - 1] + ex[i + 1] + ex[i - gx] + ex[i + gx] - 4 * E); ey2[i] = G * (1 - lose) + soft * (ey[i - 1] + ey[i + 1] + ey[i - gx] + ey[i + gx] - 4 * G);   // the further it is led, the sooner it gives in
      const P = px[o] * w00 + px[o1] * w10 + px[o2] * w01 + px[o3] * w11, Q = py[o] * w00 + py[o1] * w10 + py[o2] * w01 + py[o3] * w11, keep = Math.max(0.7, 1 - creep * STEP * (1.6 + (P * P + Q * Q) / 500)); // a good third stays where it was led
      px2[i] = P * keep + E * lose * 0.6 + soft * (px[i - 1] + px[i + 1] + px[i - gx] + px[i + gx] - 4 * P); py2[i] = Q * keep + G * lose * 0.6 + soft * (py[i - 1] + py[i + 1] + py[i - gx] + py[i + gx] - 4 * Q);
      cx2[i] = cx[o] * w00 + cx[o1] * w10 + cx[o2] * w01 + cx[o3] * w11 + a * STEP; cy2[i] = cy[o] * w00 + cy[o1] * w10 + cy[o2] * w01 + cy[o3] * w11 + b * STEP;
      const div = (wx[i + 1] - wx[i - 1] + wy[i + gx] - wy[i - gx]) * thin;
      const A = h[o] * w00 + h[o1] * w10 + h[o2] * w01 + h[o3] * w11, B = q[o] * w00 + q[o1] * w10 + q[o2] * w01 + q[o3] * w11, lap = h[i - 1] + h[i + 1] + h[i - gx] + h[i + gx] - 4 * A;       // against the carried value, or it rings at speed
      const S = st[i], give = 1 + 9 * S * S, nv = (hv[i] * 0.84 + (hv[i - 1] + hv[i + 1] + hv[i - gx] + hv[i + gx]) * 0.04 - Kh / give * (A - B) + wave * lap) * dampH; hv[i] = nv;
      const nh = A + nv * STEP + lap * soft - (top[i] > 0 ? top[i] : 0) * div * pulled; h2[i] = nh < -50 ? -50 : nh > 40 ? 40 : nh;
      q2[i] = (B + (A - B) * set * (1 + 2 * S)) * (1 - heal / give) + (q[i - 1] + q[i + 1] + q[i - gx] + q[i + gx] - 4 * q[i]) * 0.012;
      sum += nv * nv + sp;
    }
    for (const k of NAMES) { const o = F[k]; F[k] = F[k + '2']; F[k + '2'] = o; }
    fast = Math.sqrt(fast); moved += fast * STEP; energy = sum / n; return fast;
  }

  // Height, slope, shade and stretch, as the GPU wants them.
  function compose() {
    const { rest, ex, ey, px, py, cx, cy, h, top, blur, tmp, a, b, st, wall } = F, kx = gw / W, ky = gh / H;
    for (let y = 1, i = gw + 1; y < gh - 1; y++, i += 2) for (let x = 1; x < gw - 1; x++, i++) {
      if (wall[i] === 0) { top[i] = -40; continue; }
      let u = x - (ex[i] + px[i]) * kx, v = y - (ey[i] + py[i]) * ky; u = u < 0 ? 0 : u > gw - 1.001 ? gw - 1.001 : u; v = v < 0 ? 0 : v > gh - 1.001 ? gh - 1.001 : v;
      const iu = u | 0, iv = v | 0, s = u - iu, t = v - iv, o = iv * gw + iu, r = (rest[o] * (1 - s) + rest[o + 1] * s) * (1 - t) + (rest[o + gw] * (1 - s) + rest[o + gw + 1] * s) * t;
      F.base[i] = r; top[i] = Math.max(r < 7 ? r : 7, r + h[i] * (r < 0 ? 0 : r < 30 ? r / 30 : 1));
      const sx = ex[i + 1] - ex[i - 1] + px[i + 1] - px[i - 1], sy = ey[i + gw] - ey[i - gw] + py[i + gw] - py[i - gw], s1 = ex[i + gw] - ex[i - gw] + px[i + gw] - px[i - gw], s2 = ey[i + 1] - ey[i - 1] + py[i + 1] - py[i - 1];
      st[i] += (Math.min(4, Math.sqrt(sx * sx + sy * sy + s1 * s1 + s2 * s2) * 0.5 * kx) - st[i]) * 0.3; a[i * 4 + 3] = 0;
    }
    for (const B of blisters) if (B.on) { const m = dome(B), R = B.r * (0.7 + 0.3 * m); around(B.x, B.y, R * 1.9, (i, r2) => { const t = r2 / (R * R), k = t < 1 ? Math.sqrt(1 - t * 0.9) : 0.316 * Math.exp(-(t - 1) * 2.4); top[i] += m * R * 0.42 * k; a[i * 4 + 3] = m * smooth(1.25, 0.5, t); }); }
    // a wide soft copy of the height: what lies below it lies in shade
    const r = Math.max(2, Math.round(34 / cs)), iw = 1 / (2 * r + 1);
    for (let y = 0; y < gh; y++) { const o = y * gw; let s = 0; for (let x = -r; x <= r; x++) s += Math.max(0, top[o + clamp(x, 0, gw - 1)]); for (let x = 0; x < gw; x++) { tmp[o + x] = s * iw; s += Math.max(0, top[o + Math.min(gw - 1, x + r + 1)]) - Math.max(0, top[o + Math.max(0, x - r)]); } }
    const sumc = F.tx2 ??= new Float32Array(gw); sumc.fill(0);
    for (let y = -r; y <= r; y++) { const o = clamp(y, 0, gh - 1) * gw; for (let x = 0; x < gw; x++) sumc[x] += tmp[o + x]; }
    for (let y = 0; y < gh; y++) { const o = y * gw, o1 = Math.min(gh - 1, y + r + 1) * gw, o0 = Math.max(0, y - r) * gw; for (let x = 0; x < gw; x++) { blur[o + x] = sumc[x] * iw; sumc[x] += tmp[o1 + x] - tmp[o0 + x]; } }
    // evened out once, or a steep wall lying askew to the grid would show its steps as beads
    tmp.fill(-40); for (let i = gw + 1, e = n - gw - 1; i < e; i++) tmp[i] = top[i] * 0.25 + (top[i - 1] + top[i + 1] + top[i - gw] + top[i + gw]) * 0.125 + (top[i - gw - 1] + top[i - gw + 1] + top[i + gw - 1] + top[i + gw + 1]) * 0.0625;
    const gx = 0.5 * kx, gy = 0.5 * ky;
    for (let i = gw, j = gw * 4, e = n - gw; i < e; i++, j += 4) {
      a[j] = cx[i]; a[j + 1] = cy[i]; a[j + 2] = tmp[i];
      b[j] = (tmp[i + 1] - tmp[i - 1]) * gx; b[j + 1] = (tmp[i + gw] - tmp[i - gw]) * gy; b[j + 2] = (blur[i] - Math.max(0, tmp[i])) / 30; b[j + 3] = st[i] * smooth(8, 32, F.base[i]);                      // the outer edge is thin, but not stretched
    }
  }

  // --- Glitter and pearls lie in the slime and follow it
  const flakes = new Float32Array(FLAKES * 6), bits = new Float32Array((FLAKES + PEARLS + 8) * STRIDE);      // flake: x, y, normal x, normal y, size, hue
  const pearls = Array.from({ length: PEARLS }, (_, i) => ({ x: 0, y: 0, r: 8.5 + (i * 2.7) % 4.5 }));
  function scatter() {
    if (W < 500) for (const g of pearls) g.r *= 0.72;
    const put = (r) => { for (let k = 0; k < 40; k++) { const x = mix(tray[0], tray[2], rnd()), y = mix(tray[1], tray[3], rnd()); if (at(F.rest, x, y) > r) return [x, y]; } return [(tray[0] + tray[2]) / 2, (tray[1] + tray[3]) / 2]; };
    const drifts = (x, y) => { const u = Math.sin(x * 0.013 + 2.2 * Math.sin(y * 0.009 + seed * 50) + seed * 90); return 0.04 + u ** 10; };                  // it was strewn in drifts
    for (let i = 0; i < FLAKES; i++) { const o = i * 6; let [x, y] = put(26); for (let j = 0; j < 5 && rnd() > drifts(x, y); j++) [x, y] = put(26); const t = rnd() * 6.283, m = Math.sqrt(rnd()) * 0.75; flakes[o] = x; flakes[o + 1] = y; flakes[o + 2] = Math.cos(t) * m; flakes[o + 3] = Math.sin(t) * m; flakes[o + 4] = 0.7 + rnd() ** 4 * 0.9; flakes[o + 5] = rnd(); }
    const saved = Array.isArray(old.b) ? old.b : [];
    pearls.forEach((g, i) => { const s = saved[i]; if (Array.isArray(s) && s[0] > 0 && s[0] < 1 && s[1] > 0 && s[1] < 1) { const t = Boolean(old.o) !== W > H; g.x = (t ? s[1] : s[0]) * W; g.y = (t ? 1 - s[0] : s[1]) * H; if (at(F.rest, g.x, g.y) > 36) return; } for (let k = 0; k < 12; k++) { [g.x, g.y] = put(41); if (pearls.every((o, j) => j >= i || Math.hypot(o.x - g.x, o.y - g.y) > Math.min(W, H) * 0.2)) break; } });
  }
  function carry(x, y, i, arr) { const u = clamp(x * gw / W - 0.5, 0, gw - 1.001), v = clamp(y * gh / H - 0.5, 0, gh - 1.001), o = (v | 0) * gw + (u | 0), s = u % 1, q = v % 1, a = (1 - s) * (1 - q), b = s * (1 - q), c = (1 - s) * q, d = s * q, p = o + gw, { wx, wy } = F; arr[i] = x + (wx[o] * a + wx[o + 1] * b + wx[p] * c + wx[p + 1] * d) * STEP; arr[i + 1] = y + (wy[o] * a + wy[o + 1] * b + wy[p] * c + wy[p + 1] * d) * STEP; }
  function drift() {
    for (let o = 0; o < flakes.length; o += 6) carry(flakes[o], flakes[o + 1], o, flakes);
    for (let i = 0; i < PEARLS; i++) {
      const g = pearls[i]; g.x += at(F.wx, g.x, g.y) * STEP; g.y += at(F.wy, g.x, g.y) * STEP;
      for (let j = 0; j < i; j++) { const o = pearls[j], dx = g.x - o.x, dy = g.y - o.y, d = Math.hypot(dx, dy) || 1, m = (g.r + o.r) * 1.25 - d; if (m > 0) { const k = m * 0.1 / d; g.x += dx * k; g.y += dy * k; o.x -= dx * k; o.y -= dy * k; } }
      // none is lost at the edge
      if (at(F.rest, g.x, g.y) < 40) { g.x += ((tray[0] + tray[2]) / 2 - g.x) * 0.004; g.y += ((tray[1] + tray[3]) / 2 - g.y) * 0.004; }
    }
  }
  let specks = 0, solid = 0;                                  // how many flakes, how many round things
  function gatherBits(lampX, lampY) {
    const S = Math.min(W, H); let k = 0;
    for (let i = 0; i < FLAKES; i++) {
      const o = i * 6, x = flakes[o], y = flakes[o + 1], u = clamp(x * gw / W | 0, 1, gw - 2), v = clamp(y * gh / H | 0, 1, gh - 2), j = (v * gw + u) * 4, t = F.a[j + 2]; if (t < 9) continue;
      // Each is a tiny foil mirror lying askew, honey or rose. One hardly sees it until the slope under it turns it towards the lamp.
      const nx = flakes[o + 2] - F.b[j] * 0.8, ny = flakes[o + 3] - F.b[j + 1] * 0.8, lx = (lampX - (x - W / 2) / S) * 0.5 - nx, ly = (lampY - (y - H / 2) / S) * 0.5 - ny, g = Math.exp(-(lx * lx + ly * ly) * 7), rose = flakes[o + 5];
      if (g < 0.05) continue;
      bits[k] = x; bits[k + 1] = y; const s = g * g * g; bits[k + 2] = flakes[o + 4] * (1 + 0.9 * s); bits[k + 3] = 0; bits[k + 4] = 1; bits[k + 5] = mix(0.76, 0.64, rose) + 0.2 * s; bits[k + 6] = mix(0.36, 0.60, rose) + 0.3 * s; bits[k + 7] = 0.9 * g; k += STRIDE;
    }
    const flat = k / STRIDE;
    for (const g of pearls) { const s = at(F.top, g.x, g.y); if (s < 5) continue; const P = Math.hypot(g.x / S - 0.5 * W / S + 0.25, g.y / S - 0.5 * H / S + 0.22); bits[k] = g.x; bits[k + 1] = g.y; bits[k + 2] = g.r / 0.7; bits[k + 3] = 1; const c = hues[pig[0]]; bits[k + 4] = c[0]; bits[k + 5] = c[1]; bits[k + 6] = c[2]; bits[k + 7] = 0.42 + 0.72 * Math.exp(-1.5 * P * P); k += STRIDE; }
    for (const g of blisters) if (g.on) { const m = dome(g); bits[k] = g.x; bits[k + 1] = g.y; bits[k + 2] = g.r * (0.6 + 0.4 * m) / 0.84; bits[k + 3] = 2; const c = hues[pig[0]]; bits[k + 4] = c[0]; bits[k + 5] = c[1]; bits[k + 6] = c[2]; bits[k + 7] = smooth(0.05, 0.7, m); k += STRIDE; }
    specks = flat; solid = k / STRIDE - flat;
  }

  // --- Fresh ribbons: where the marbling has run out of contrast, a new one wells up while the slime rests.
  let ribbon = null, restFor = 0, lookAt = 2.5;
  function lay(x, y, k, len) { ribbon = { x, y, k, a: rnd() * 6.283, w: (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 0.9), len, t: 0, size: (W < 500 ? 4.5 : 7) + rnd() * 4 }; }
  function grow() {
    const r = ribbon; if (!r || !R) return; r.t += STEP * 150; const u = r.t / r.len;
    if (u > 1) { ribbon = null; return; }
    const x = r.x, y = r.y; r.a += r.w * STEP * 1.5 * Math.cos(u * 7); r.x += Math.cos(r.a) * STEP * 150; r.y += Math.sin(r.a) * STEP * 150;
    if (at(F.rest, r.x, r.y) < 20) r.a += 0.09;
    const thick = r.size * Math.sin(Math.PI * Math.min(1, u * 0.96 + 0.04)) ** 0.7 * (1 + 0.35 * Math.sin(u * 19)), ox = -Math.sin(r.a), oy = Math.cos(r.a), o1 = thick * 2 + 5 * Math.sin(u * 11), o2 = -thick * 1.9 - 4 * Math.sin(u * 8 + 2);
    dab(x, y, r.x, r.y, thick, r.k, 0.5); dab(x + ox * o1, y + oy * o1, r.x + ox * o1, r.y + oy * o1, thick * 0.3, r.k, 0.5); dab(x + ox * o2, y + oy * o2, r.x + ox * o2, r.y + oy * o2, thick * 0.2, r.k, 0.5);
  }
  function tend() {                                          // looks at a small copy of the marbling now and then
    restFor = busy || fingers.some((f) => f.id !== null) ? 0 : restFor + STEP;
    if (over || ribbon || restFor < 1 || !R) return; if ((lookAt -= STEP) > 0) return; lookAt = 5;
    const s = snapshot(7000); if (!s) return;
    const sum = [0, 0, 0], { px: p, w, h } = s, all = w * h; for (let i = 0; i < p.length; i += 4) for (let c = 0; c < 3; c++) sum[c] += p[i + c];
    const least = sum.indexOf(Math.min(...sum)); let best = null, most = 0;
    for (let k = 0; k < 24; k++) { // the dullest place: a wide patch of one pigment
      const x = 0.14 + rnd() * 0.72, y = 0.2 + rnd() * 0.62; if (at(F.rest, x * W, y * H) < 40) continue; const c = [0, 0, 0];
      for (let j = 0; j < 40; j++) { const q = (clamp((y + (rnd() - 0.5) * 0.2) * h | 0, 0, h - 1) * w + clamp((x + (rnd() - 0.5) * 0.2 * H / W) * w | 0, 0, w - 1)) * 4; for (let l = 0; l < 3; l++) c[l] += p[q + l] / 10200; }
      const m = Math.max(...c); if (m > most) { most = m; best = [x * W, y * H, c.indexOf(m)]; }
    }
    if (best && (most > 0.86 || sum[least] / (all * 255) < 0.14)) { const k = best[2] === least ? (least + 1 + Math.floor(rnd() * 2)) % 3 : least; lay(best[0], best[1], k, 300 + rnd() * 240); }
  }

  // --- Sound: wet and low, following the hand
  let voice = null, aWet = 0, aTone = 0, aCreak = 0, flutter = 0;
  function sounds() { if (!voice && snd.raw()) voice = { wet: throat(1.5, 0.84), lips: throat(4, 0.68), low: throat(0.8, 0.68), creak: throat(14, 0.8) }; }
  /** A band of noise that may be opened wide: the wet mass between finger and tray. */
  function throat(q, loud) {
    const { ctx: a, bus, noise } = snd.raw(), s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.Q.value = q; f.frequency.value = 300; g.gain.value = 0; s.connect(f).connect(g).connect(bus); s.start(0, rnd() * 1.9);
    return { set(v, hz) { const t = a.currentTime; g.gain.setTargetAtTime(clamp(v, 0, 1) * loud, t, 0.025); if (hz) f.frequency.setTargetAtTime(hz, t, 0.03); }, stop() { const t = a.currentTime; g.gain.setTargetAtTime(0, t, 0.05); try { s.stop(t + 0.4); } catch {} } };
  }
  /** A small wet smack: noise through a throat that closes. */
  function kiss(vel, pan) {
    const r = snd.raw(); if (!r || r.ctx.state !== 'running') return;
    const t = r.ctx.currentTime, s = r.ctx.createBufferSource(), f = r.ctx.createBiquadFilter(), g = r.ctx.createGain(), d = 0.05 + rnd() * 0.06, hz = 420 + rnd() * 520;
    s.buffer = r.noise; f.type = 'bandpass'; f.Q.value = 3.2; f.frequency.setValueAtTime(hz * 1.9, t); f.frequency.exponentialRampToValueAtTime(hz * 0.55, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.32 * vel, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.03);
    s.connect(f).connect(g); if (r.ctx.createStereoPanner) { const p = r.ctx.createStereoPanner(); p.pan.value = pan || 0; g.connect(p).connect(r.bus); } else g.connect(r.bus);
    s.start(t, rnd() * 1.5, d + 0.08);
  }
  function mixSound() {
    let wet = 0, tone = 0, thinnest = 0;
    for (const f of fingers) if (f.id !== null) { const s = Math.min(1, f.speed / 900); wet += Math.sqrt(s) * (0.5 + 0.5 * f.depth) + 0.9 * clamp((f.depth - f.was) * 30, 0, 1) + (0.17 + 0.09 * Math.sin(f.age * 0.09)) * smooth(0.2, 1, f.still); tone = Math.max(tone, s); thinnest = Math.max(thinnest, at(F.st, f.sx - f.vx * 0.06, f.sy - f.vy * 0.06)); }
    flutter += (rnd() * 2 - 1 - flutter) * 0.35;
    aWet += (Math.min(1, wet) - aWet) * 0.3; aTone += (tone - aTone) * 0.2;
    const t = clamp(thinnest / 2.4, 0, 1), rise = Math.max(0, t - pull) * 22; pull += (t - pull) * 0.2; aCreak += (Math.min(1, rise * 2 + t * tone * 0.9) - aCreak) * 0.2;
    if (!voice) return; const g = aWet < 0.004 ? 0 : aWet;
    voice.wet.set(g * (0.55 + 0.45 * flutter), 330 + 480 * aTone + 200 * flutter); voice.low.set(g, 170 + 150 * aTone); voice.lips.set(g * clamp(aTone * 1.4 + 0.1, 0, 1) * clamp(0.3 + 0.9 * flutter, 0, 1), 900 + 700 * aTone + 380 * flutter);
    voice.creak.set(aCreak < 0.01 ? 0 : aCreak * (0.55 + 0.45 * Math.sin(clock * 46 + 5 * Math.sin(clock * 7))), 300 + 420 * t + 40 * flutter);
  }
  function hush() { aWet = aTone = aCreak = 0; if (voice) for (const k in voice) voice[k].set(0); }

  // --- Before the first touch an unseen finger presses, draws a little and lets go.
  function demo() {
    idle += STEP; const t = (idle - 2.5) % 5.2; if (idle < 2.5) return; const cx = W * 0.52, cy = H * 0.53, s = Math.min(W, H);
    if (ghost.id === null && t < 2.6) { grab(ghost, cx - s * 0.13, cy); ghost.id = 'ghost'; ghost.amount = 0.72; }
    if (ghost.id === null) return;
    const u = smooth(0.7, 2.5, t); ghost.x = cx - s * 0.13 + u * s * 0.26; ghost.y = cy + Math.sin(u * 5.5) * s * 0.05; steer(ghost); if (t >= 2.6) letGo(ghost);
  }

  /** Returns whether there is anything new to see. */
  function step() {
    const alive = ribbon !== null || (touched && turned < 1);                            // the marbling changes though the sheet is at rest
    clock += STEP; if (touched && turned < 1) { const was = turned; turned = Math.min(1, turned + STEP / 7); dye(); if (!ribbon && R && ((was < 0.25 && turned >= 0.25) || (was < 0.7 && turned >= 0.7))) lay(W * (0.25 + rnd() * 0.5), H * (0.35 + rnd() * 0.35), turnAt, 380); }
    if (!touched && !over) demo(); else if (ghost.id !== null) letGo(ghost);
    let any = ghost.id !== null; for (const f of fingers) if (f.id !== null) { any = true; steer(f); }
    for (const b of blisters) if (b.on) any = true;
    air(); tend(); grow();
    if (any) busy = 1; if (!busy) { mixSound(); return alive; }
    const fast = sheet(); stretch(); for (const f of fingers) if (f.id !== null) press(f); if (ghost.id !== null) press(ghost);
    drift(); mixSound();
    if (any || energy > 0.05) still = 0; else if (++still > 40) busy = 0;
    bakeDue = moved > 40 || (fast < 4 && moved > 0.6); return true;
  }

  // --- WebGL
  let gl = null, R = null, bakedAt = 0, gl2 = false, mode = 'byte', bakeDue = false, dpr = 1, quality = 2, lastShot = null, warm = 0, sweep = 0, ticks = 0, fixes = 0;
  const DEC_A = [180, 180, 150, 1], BIAS_A = [0.5, 0.5, 0.27, 0], DEC_B = [6, 6, 2, 4], BIAS_B = [0.5, 0.5, 0.5, 0], ONES = [1, 1, 1, 1], NONE = [0, 0, 0, 0];
  function program(vs, fs) {
    const p = gl.createProgram();
    for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); gl.deleteShader(s); }
    gl.bindAttribLocation(p, 0, 'a'); gl.bindAttribLocation(p, 1, 'b'); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('slim shader: ' + gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0, k = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; i < k; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
    return { p, u };
  }
  function texture() {
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); return t;
  }
  function target(w, h, data) {
    const tex = texture(), fb = gl.createFramebuffer(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data || null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); return { tex, fb, w, h };
  }
  const free = (t) => { if (t && gl) { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb); } };
  function use(r, out) {
    gl.useProgram(r.p); gl.bindFramebuffer(gl.FRAMEBUFFER, out ? out.fb : null); gl.viewport(0, 0, out ? out.w : canvas.width, out ? out.h : canvas.height);
    gl.bindBuffer(gl.ARRAY_BUFFER, R.quad); gl.disableVertexAttribArray(1); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const u = r.u; if (u.uRes) gl.uniform2f(u.uRes, W, H); if (u.uGrid) gl.uniform2f(u.uGrid, gw, gh); if (u.uSeed) gl.uniform1f(u.uSeed, seed);
  }
  const bind = (r, name, unit, tex) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(r.u[name], unit); };
  const quad = () => gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

  function initGL() {
    const o = { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' };
    gl = gl || canvas.getContext('webgl2', o) || canvas.getContext('webgl', o); R = null;
    if (!gl || gl.isContextLost()) return;
    gl2 = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
    // The grid is only read by the GPU, never drawn to: half floats if they can be filtered, else bytes.
    const hf = gl2 ? null : gl.getExtension('OES_texture_half_float'); mode = gl2 ? 'float' : hf && gl.getExtension('OES_texture_half_float_linear') ? 'half' : 'byte';
    R = { quad: gl.createBuffer(), bits: gl.createBuffer(), hf: hf?.HALF_FLOAT_OES, marble: program(VS_TEX, FS_MARBLE), carry: program(VS_TEX, FS_CARRY), copy: program(VS_TEX, FS_COPY), dab: program(VS_DAB, FS_DAB), main: program(VS, FS_MAIN), bit: program(VS_BIT, FS_BIT), A: null, B: null, c: null, c2: null };
    gl.bindBuffer(gl.ARRAY_BUFFER, R.quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, R.bits); gl.bufferData(gl.ARRAY_BUFFER, bits.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0); gl.disable(gl.BLEND); gl.disable(gl.DITHER);
  }
  // The marbling covers the whole screen; the slab is a window on it.
  function canvasFor(turn, from) {
    let polish = 0; const k = clamp(Math.sqrt(2e6 / (W * H)), 0.8, 2), w = Math.round(W * k), h = Math.round(H * k), was = R.c;
    const c = target(w, h), c2 = target(w, h);
    if (from) {
      const t = target(from.w, from.h, from.px); use(R.copy, c); bind(R.copy, 'uC', 0, t.tex); gl.uniform2f(R.copy.u.uTex, from.w, from.h); gl.uniform1f(R.copy.u.uMode, 2); turnBy(turn); quad(); free(t); polish = 8;
    } else if (was) { use(R.copy, c); bind(R.copy, 'uC', 0, was.tex); gl.uniform1f(R.copy.u.uMode, 0); turnBy(turn); quad(); }
    else { use(R.marble, c); quad(); }
    free(was); free(R.c2); gl.deleteTexture(R.A); gl.deleteTexture(R.B);
    R.c = c; R.c2 = c2;
    R.A = grid(); R.B = grid(); while (polish-- > 0) bake(0.2);                         // evens out the steps left by the small copy
  }
  const turnBy = (t) => t ? gl.uniform4f(R.copy.u.uM, 0, t, -t, 0) : gl.uniform4f(R.copy.u.uM, 1, 0, 0, 1);
  function grid() { const t = texture(); gl.texImage2D(gl.TEXTURE_2D, 0, mode === 'float' ? gl.RGBA16F : gl.RGBA, gw, gh, 0, gl.RGBA, mode === 'float' ? gl.FLOAT : mode === 'half' ? R.hf : gl.UNSIGNED_BYTE, null); return t; }
  const word = new Float32Array(1), wordBits = new Uint32Array(word.buffer); let halves = null, bytes = null;
  function half(v) { word[0] = v; const x = wordBits[0], s = x >>> 16 & 0x8000, e = (x >>> 23 & 255) - 112; return e <= 0 ? s : e > 30 ? s | 0x7bff : s | e << 10 | x >>> 13 & 1023; }
  function upload(tex, src, dec, bias) {
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); const L = src.length;
    if (mode === 'float') return gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gw, gh, gl.RGBA, gl.FLOAT, src);
    if (mode === 'half') { if (halves?.length !== L) halves = new Uint16Array(L); for (let i = 0; i < L; i++) halves[i] = half(src[i]); return gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gw, gh, gl.RGBA, R.hf, halves); }
    if (bytes?.length !== L) bytes = new Uint8ClampedArray(L); for (let i = 0; i < L; i += 4) for (let k = 0; k < 4; k++) bytes[i + k] = (src[i + k] / dec[k] + bias[k]) * 255;
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gw, gh, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(bytes.buffer));
  }
  /** Redraw the marbling through the map, and start the map afresh. What is seen does not change. */
  function bake(keen) {
    upload(R.A, F.a, DEC_A, BIAS_A); use(R.carry, R.c2); const u = R.carry.u, raw = mode !== 'byte';
    bind(R.carry, 'uA', 0, R.A); bind(R.carry, 'uC', 1, R.c.tex); gl.uniform2f(u.uTex, R.c.w, R.c.h); gl.uniform1f(u.uKeen, keen || clamp((clock - bakedAt) * 0.55, 0.02, 0.22)); bakedAt = clock; gl.uniform1f(u.uAll, keen ? 1 : 0); gl.uniform2f(u.uDec, raw ? 1 : 180, raw ? 0 : 0.5); quad();
    for (const f of fingers) if (f.drawn) { f.mx += at(F.cx, f.sx, f.sy); f.my += at(F.cy, f.sx, f.sy); }      // the pen lies on the marbling and moves with it
    const t = R.c; R.c = R.c2; R.c2 = t; F.cx.fill(0); F.cy.fill(0); for (let j = 0; j < F.a.length; j += 4) F.a[j] = F.a[j + 1] = 0; moved = 0; bakeDue = false;
  }
  function dab(x0, y0, x, y, r, k, a) {
    use(R.dab, R.c); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.colorMask(true, true, true, false);
    gl.uniform4f(R.dab.u.uSeg, x0, y0, x, y); gl.uniform2f(R.dab.u.uInk, r, a); gl.uniform3f(R.dab.u.uPig, k === 0 ? 1 : 0, k === 1 ? 1 : 0, k === 2 ? 1 : 0); quad(); gl.colorMask(true, true, true, true); gl.disable(gl.BLEND);
  }
  /** A smaller copy of the marbling, read back. */
  function snapshot(texels = TEXELS) {
    if (!R || gl.isContextLost()) return texels === TEXELS ? lastShot : null;
    if (moved > 0.05) { compose(); bake(); }
    const w = Math.round(Math.sqrt(texels * W / H)), h = Math.round(w * H / W), t = target(w, h), px = new Uint8Array(w * h * 4); use(R.copy, t); bind(R.copy, 'uC', 0, R.c.tex); gl.uniform2f(R.copy.u.uTex, w, h); gl.uniform1f(R.copy.u.uMode, 1); turnBy(0); quad();
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); free(t); const s = { w, h, px }; if (texels === TEXELS) lastShot = s; return s;
  }

  function draw() {
    if (!R || !W || gl.isContextLost()) return;
    compose(); if (bakeDue) bake(); else upload(R.A, F.a, DEC_A, BIAS_A); upload(R.B, F.b, DEC_B, BIAS_B);
    const r = R.main, u = r.u, raw = mode !== 'byte', sw = smooth(0, 1, sweep), S = Math.min(W, H); use(r, null);
    bind(r, 'uA', 0, R.A); bind(r, 'uB', 1, R.B); bind(r, 'uC', 2, R.c.tex);
    gl.uniform4fv(u.uDecA, raw ? ONES : DEC_A); gl.uniform4fv(u.uBiasA, raw ? NONE : BIAS_A); gl.uniform4fv(u.uDecB, raw ? ONES : DEC_B); gl.uniform4fv(u.uBiasB, raw ? NONE : BIAS_B);
    gl.uniform3fv(u['uK[0]'], tints); gl.uniform4f(u.uTray, tray[0], tray[1], tray[2], tray[3]); gl.uniform1f(u.uCorner, corner); gl.uniform1f(u.uRough, 0.011); gl.uniform1f(u.uSkin, web.skin); gl.uniform1f(u.uPart, web.part); gl.uniform1f(u.uRad, RAD); gl.uniform4f(u.uPull, web.x0, web.y0, web.x1, web.y1); gl.uniform1f(u.uWarm, warm); gl.uniform1f(u.uTick, (ticks = (ticks + 1) % 8) * 17.3);
    const lx = -0.30 * W / S, ly = -0.30 * H / S - 0.06, arc = Math.sin(sw * Math.PI) * (calm ? 0.35 : 1), lampX = lx + arc * 0.62 * W / S, lampY = ly + arc * 0.62 * H / S; gl.uniform2f(u.uLamp, lampX, lampY); quad();
    gatherBits(lampX, lampY); const fl = specks, pe = solid, b = R.bit; gl.useProgram(b.p); gl.enableVertexAttribArray(1); gl.bindBuffer(gl.ARRAY_BUFFER, R.bits); gl.bufferSubData(gl.ARRAY_BUFFER, 0, bits);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, STRIDE * 4, 0); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, STRIDE * 4, 16); gl.uniform2f(b.u.uRes, W, H); gl.uniform1f(b.u.uDpr, dpr); gl.uniform2f(b.u.uLamp, lampX, lampY);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); if (fl) gl.drawArrays(gl.POINTS, 0, fl); if (pe) gl.drawArrays(gl.POINTS, fl, pe); gl.disable(gl.BLEND);
  }
  const tints = new Float32Array(9);
  function dye() {
    pig.forEach((k, i) => tints.set(hues[k], i * 3)); if (next === pig) return;
    // From one colour to the next by way of clear ones: a plain mix would be grey half way.
    const a = hues[pig[turnAt]], b = hues[next[turnAt]], u = smooth(0, 1, turned), m = a.map((v, j) => mix(v, b[j], u)), span = (c) => Math.max(...c) - Math.min(...c), l = (m[0] + m[1] + m[2]) / 3, k = Math.min(2.2, mix(span(a), span(b), u) / (span(m) + 0.01));
    tints.set(m.map((v) => clamp(l + (v - l) * k, 0.01, 1)), turnAt * 3);
  }

  function layout() {
    const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
    const now = screen.orientation?.angle ?? self.orientation ?? 0, first = !W, size = () => { dpr = Math.min(self.devicePixelRatio || 1, quality); const a = Math.round(w * dpr), b = Math.round(h * dpr); if (canvas.width !== a || canvas.height !== b) { canvas.width = a; canvas.height = b; } };
    if (w === W && h === H) { angle = now; size(); if (raf) draw(); return; }
    if (!first && R && moved > 0.05) { compose(); bake(); }
    const turn = !first && (W > H) !== (w > h) ? (((now - angle + 540) % 360) - 180 < 0 ? -1 : 1) : 0, oW = W, oH = H;
    angle = now; W = w; H = h; size();
    const side = W < 500 ? 10 : 30; tray = [side, W < 500 ? 88 : 92, W - side, H - 36]; corner = W < 500 ? 44 : 70; RAD = clamp(Math.min(W, H) * 0.066, 33, 56);
    mesh();
    const move = (x, y) => { const u = x / oW - 0.5, v = y / oH - 0.5; return turn ? [(0.5 + turn * v) * W, (0.5 - turn * u) * H] : [(0.5 + u) * W, (0.5 + v) * H]; };
    if (first) scatter(); else {
      for (let o = 0; o < flakes.length; o += 6) [flakes[o], flakes[o + 1]] = move(flakes[o], flakes[o + 1]);
      for (const g of [...pearls, ...blisters]) [g.x, g.y] = move(g.x, g.y); ribbon = null; ghost.id = null;
      for (const f of fingers) if (f.id !== null) { const [x, y] = move(f.x, f.y); grab(f, x, y); }
    }
    moved = 0; busy = 1; if (R) canvasFor(turn); if (raf) draw(); else compose();
  }

  // --- Loop
  let raf = 0, last = 0, acc = 0, cost = 0, costs = -90, slow = 0, seen = 0, sharp = 2, before = 0, fixed = false;
  function frame(now) {
    raf = requestAnimationFrame(frame); const gap = now - last, dt = clamp(gap, 0, 50); last = now; acc += dt;
    let fresh = over; const t0 = performance.now(); while (acc >= 16.6) { acc -= 16.6667; fresh = step() || fresh; costs++; }
    if (costs <= 0) cost = 0; else if (busy) cost += performance.now() - t0; else costs = 0;                 // the first ticks do not count: the code is still cold
    if (costs > 60) { if (cost / costs > 4.5 && nodes === NODES) coarsen(); costs = 0; }
    if (over) { sweep = Math.min(1, sweep + clamp(gap, 0, 120) / 2150); warm += (1 - warm) * (1 - Math.exp(-dt / 500)); }
    if (fresh) draw();
    if (!fixed && gap < 200 && ++seen > 40) { slow += gap; if (seen === 85) { adapt(slow / 45); seen = slow = 0; } }
  }
  // A tired iPad gets fewer pixels, not fewer frames. Where that does not help (Low Power Mode is 30 fps), take it back and stop.
  function adapt(avg) {
    if (avg < 24) { before = 0; sharp = quality; return; }
    if (quality > 1) { before = before || avg; quality = Math.max(1, Math.min(quality, self.devicePixelRatio || 1) - 0.25); } else if (before && avg > before * 0.88) { fixed = true; quality = sharp; } else return;   // all the way down before it is judged: a screen counts in whole frames
    layout();
  }
  function run() { if (raf || dead) return; layout(); last = performance.now(); acc = 0; raf = requestAnimationFrame(frame); }
  function halt() { cancelAnimationFrame(raf); raf = 0; for (const f of fingers) f.id = null; ghost.id = null; hush(); }

  const onLost = (e) => { e.preventDefault(); R = null; }, onBack = () => { if (dead) return; try { initGL(); if (R && W) { canvasFor(0, lastShot); if (raf) draw(); } } catch { R = null; } };
  const LISTEN = [['pointerdown', onDown], ['pointermove', onMove], ['pointerup', onUp], ['pointercancel', onUp], ['lostpointercapture', onUp], ['touchstart', onStart], ['touchend', onEnd], ['touchcancel', onEnd], ['contextmenu', (e) => e.preventDefault()], ['webglcontextlost', onLost], ['webglcontextrestored', onBack]];
  for (const [k, f] of LISTEN) canvas.addEventListener(k, f, { passive: false });

  dye(); try { initGL(); } catch { R = null; }
  const gate = R; R = null; layout(); R = gate;                                      // the sheet first, then its picture
  if (R && W) canvasFor(kept && Boolean(old.o) !== W > H ? 1 : 0, kept);

  let ending = null, settle = null;
  function finish() {
    if (ending) return ending;
    over = true; for (const f of fingers) if (f.id !== null) letGo(f);
    // One last slow wave runs out through the slab, and the lamp passes over it.
    if (n && !calm) around((tray[0] + tray[2]) / 2, (tray[1] + tray[3]) / 2, RAD * 3, (i, r2) => { F.hv[i] += 190 * Math.exp(-r2 / (RAD * RAD * 1.4)) - 80 * Math.exp(-((Math.sqrt(r2) / RAD - 1.9) ** 2) * 3); }); busy = 1;
    snd.bloop(140, 0.5); snd.bell(snd.note(-5), 0.3); snd.bell(snd.note(0), 0.24, 0, 0.5); snd.bell(snd.note(2), 0.2, 0, 1.05);
    return (ending = new Promise((ok) => { const t = setTimeout(() => settle?.(), 2300); settle = () => { clearTimeout(t); settle = null; hush(); ok(); }; if (!raf) settle(); }));
  }
  function save() {
    const s = dead ? lastShot : snapshot(); if (!s) return ctx.saved ?? null;
    let m = freeze(s); for (let t = TEXELS * 0.8; m.c.length > 56000 && t > 20000; t *= 0.8) { const q = dead ? null : snapshot(t); if (!q) break; m = freeze(q); }
    return { v: 1, n: visits, k: next, s: seed, o: W > H, m, b: pearls.map((g) => [+(g.x / W).toFixed(3), +(g.y / H).toFixed(3)]) };
  }
  function destroy() {
    if (dead) return; halt(); settle?.(); dead = true;
    if (voice) { for (const k in voice) voice[k].stop(); voice = null; }
    for (const [k, f] of LISTEN) canvas.removeEventListener(k, f);
    R = null; gl?.getExtension('WEBGL_lose_context')?.loseContext(); gl = null; canvas.remove(); F = null; n = 0;
  }
  return { start: run, pause() { snapshot(); halt(); }, resume: run, resize: layout, finish, destroy, save };
}

export default { id: 'slim', name: 'Slim', create };
