// Sand and water: a tall glass vessel, filled with coloured strata from the fingertips. The water lives in water.js.
// Settled grains live in a byte grid (cellular automaton), grains in the air are free particles that
// accelerate, splash and become cells when they land. Drawn with WebGL1: room, sand, grains, glass.
// The grid is the same size on every screen, so turning the iPad or coming back later never loses a grain.

import { createWater } from './water.js';

// --- Geometry, in cells. y points down, 0 is just below the rim. Keep hw() in step with PROFILE below.
const W = 210, H = 330, CX = 105, MW = W / 2, MH = H / 2;
const NECK = 284, PLUG = 276, BASE_HW = 86, BASE_H = 17, FOOT = H + BASE_H;
const WALL = 255, SHADES = 48;                       // sand byte = 1 + colour * SHADES + shade
const MAXP = 7000, STRIDE = 5;                       // particle: x, y, vx, vy, byte
const ramp = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
function hw(y) {
  return mix(mix(94 + 6 * ramp(0, 110, y), 10, ramp(192, 274, y)), 74, ramp(286, 334, y));
}
const HWT = Float32Array.from({ length: H + 1 }, (_, y) => hw(y));

const PROFILE = `
float ramp(float a,float b,float v){v=clamp((v-a)/(b-a),0.,1.);return v*v*(3.-2.*v);}
float hw(float y){return mix(mix(94.+6.*ramp(0.,110.,y),10.,ramp(192.,274.,y)),74.,ramp(286.,334.,y));}
float ho(float y){float n=(y-279.)/13.;return hw(y)+7.+5.*exp(-n*n);}
`;
const HEAD = 'precision highp float;\n';
const VS_QUAD = HEAD + `attribute vec2 a;uniform vec4 uBox,uT;uniform vec2 uRes;varying vec2 p;
void main(){p=mix(uBox.xy,uBox.zw,a);vec2 s=uT.xy+vec2(p.x*uT.z-p.y*uT.w,p.x*uT.w+p.y*uT.z);
gl_Position=vec4(s.x/uRes.x*2.-1.,1.-s.y/uRes.y*2.,0.,1.);}`;

// The room: plum dark, one warm lamp up to the left, a lacquered table, light falling through the sand.
const FS_ROOM = HEAD + `varying vec2 p;uniform vec2 uRes;uniform vec4 uFoot;uniform vec3 uTint;uniform float uWarm,uTilt;
float n(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
void main(){
  float S=uFoot.z;vec2 d=(p-uFoot.xy)/S;
  vec2 g=(p-vec2(uFoot.x-60.*S,uFoot.y-215.*S))/(vec2(250.,270.)*S);
  float glow=exp(-dot(g,g)*.95);
  vec3 c=mix(vec3(.084,.043,.075),vec3(.262,.142,.208),glow*(.84+.2*uWarm));
  vec2 b=(p-vec2(-.05,-.08)*uRes)/max(uRes.x,uRes.y);
  c+=vec3(.15,.082,.052)*exp(-dot(b,b)*7.)*(.6+.35*uWarm);
  float ty=d.y+34.;                                   // the table's far edge sits behind the base
  float table=smoothstep(-3.,3.,ty);
  float spread=exp(-d.x*d.x/42000.);
  vec3 t=mix(vec3(.088,.044,.073),vec3(.25,.135,.17),spread*exp(-ty*.016));
  c=mix(c,t,table);
  c+=table*vec3(.07,.045,.04)*exp(-abs(ty)*.35)*spread;
  vec2 k=vec2((d.x-46.)/128.,(d.y+1.)/15.);          // soft shadow, thrown right
  c*=1.-.72*table*exp(-dot(k,k)*1.1);
  k=vec2(d.x/92.,(d.y-.5)/4.5);c*=1.-.75*table*exp(-dot(k,k)*1.4);
  k=vec2((d.x-104.-uTilt*120.)/66.,(d.y-4.-(d.x-104.)*.03)/10.);      // coloured light on the table
  c+=table*uTint*.5*exp(-dot(k,k)*1.3);
  c*=1.+uWarm*vec3(.16,.07,-.02);
  c+=(n(gl_FragCoord.xy)-.5)/170.;
  gl_FragColor=vec4(c,1.);
}`;

const FS_SAND = HEAD + PROFILE + `varying vec2 p;uniform sampler2D uG,uM,uC;uniform float uTime,uWarm,uValve,uCell;
float n(vec2 q){q=fract(q*vec2(.1031,.1130));q+=dot(q,q.yx+33.33);return fract((q.x+q.y)*q.x);}
vec2 m(vec2 q){return texture2D(uM,vec2(q.y/${H}.,q.x/${W}.)).ra;}
void main(){
  vec2 q=p;float dx=p.x-${CX}.,r=hw(p.y),ax=abs(dx),over=max(0.,ax-r),t=ho(p.y)-r;
  float fade=1.;
  if(over>0.){float u=over/t;q.x=${CX}.+sign(dx)*(r-1.-u*7.);fade=u<1.?.62*(1.-u)*(1.-u):0.;}   // the thick wall bends the sand outwards
  vec4 o=vec4(0.);
  if(q.y>0.&&q.y<${H}.&&fade>.01){
    // every pixel belongs to the nearest of the four grains around it; each grain sits a little off its cell
    vec2 o0=floor(q-.5);float best=9.,v=0.;vec2 g=vec2(0.),id=vec2(0.);
    for(int i=0;i<4;i++){
      vec2 cell=o0+vec2(mod(float(i),2.),floor(float(i)*.5));
      float b=floor(texture2D(uG,vec2((cell.y+.5)/${H}.,(cell.x+.5)/${W}.)).r*255.+.5);
      if(b<.5||b>254.5)continue;
      vec2 j=cell+.5+(vec2(n(cell+b*3.),n(cell.yx+b*5.))-.5)*.72;vec2 e=q-j;float d=dot(e,e);
      if(d<best){best=d;v=b;g=e;id=cell;}
    }
    if(v>.5){
      vec2 a=m(q);
      float h=n(id+v*3.),h2=n(id.yx+v);
      vec3 base=texture2D(uC,vec2((v+.5)/256.,.5)).rgb;base*=base;
      float dense=smoothstep(.45,.9,a.y);
      float rr=best*2.3,fine=smoothstep(2.2,4.2,uCell);
      float lit=dot(vec3(g*1.5,sqrt(max(0.,1.-rr))),vec3(-.5,-.62,.6));
      vec2 e=vec2(2.6,0.);
      vec2 nrm=vec2(m(q+e.xy).y-m(q-e.xy).y,m(q+e.yx).y-m(q-e.yx).y);
      float facing=clamp(dot(nrm,vec2(.52,.85))*2.1,-1.,1.2);
      float u=dx/(r+3.);
      float cyl=.36+.78*exp(-pow((u+.26)/.60,2.));
      cyl*=.45+.55*smoothstep(0.,16.,r-ax);
      float sun=a.x*(1.+.6*max(0.,facing))*(1.-.45*max(0.,-facing));
      vec3 c=base*cyl*(vec3(.50,.44,.50)+vec3(1.10,.98,.80)*(1.+.25*uWarm)*sun);
      c*=.93+.07*sin(q.x*.061+sin(q.y*.05)*2.)+.05*sin(q.y*.13+q.x*.027);
      c*=mix(1.,.55+.68*lit,fine*.9);
      float crest=max(0.,facing)*smoothstep(.95,.35,a.y);
      c+=(base*.5+vec3(.10,.08,.055))*crest*cyl*a.x*1.2;
      float tw=sin(uTime*(.5+h2)+h*61.+p.x*.05);
      c+=vec3(1.,.93,.8)*step(.988,h)*smoothstep(.86,1.,tw)*(.25+a.x)*cyl*1.3;
      float cover=max(dense,1.-smoothstep(.30,.62,best));
      o=vec4(sqrt(max(c,0.)),1.)*cover*fade;
    }
  }
  // the brass shutter in the neck, turned edge-on when it opens
  vec2 k=p-vec2(${CX}.,${PLUG}.5);float cs=cos(uValve),sn=sin(uValve);k=vec2(k.x*cs+k.y*sn,k.y*cs-k.x*sn);
  float d=length(vec2(max(abs(k.x)-8.3,0.),k.y))-1.6;
  float br=1.-smoothstep(-.3,.3,d);
  o=mix(o,vec4(mix(vec3(.36,.2,.13),vec3(1.,.8,.52),clamp(.55-k.y*.24-k.x*.03,0.,1.)),1.),br);
  gl_FragColor=o;
}`;

const VS_GRAIN = HEAD + `attribute vec4 a;attribute float c;uniform vec4 uT;uniform vec2 uRes;uniform float uLag,uMode,uJit;
varying vec4 v;varying float len;varying vec2 q;
void main(){vec2 p=a.xy+a.zw*uLag*(1.-uMode);p.x+=uJit*(fract(a.w*61.7+c*.37)-.5)*3.4;q=p;vec2 s=uT.xy+vec2(p.x*uT.z-p.y*uT.w,p.x*uT.w+p.y*uT.z);
float S=length(uT.zw),sp=length(a.zw);
v=vec4(c,(a.zw.x*uT.z-a.zw.y*uT.w)/(S*max(sp,.01)),(a.zw.x*uT.w+a.zw.y*uT.z)/(S*max(sp,.01)),sp);
len=mix(1.25+min(sp*.3,3.6),a.z,uMode);gl_PointSize=len*S+1.;if(uMode>.5)v.w=a.w;
gl_Position=vec4(s.x/uRes.x*2.-1.,1.-s.y/uRes.y*2.,0.,1.);}`;
const FS_GRAIN = HEAD + `varying vec4 v;varying float len;varying vec2 q;uniform sampler2D uC;uniform float uMode;
void main(){vec2 g=(gl_PointCoord-.5)*len;vec3 b=texture2D(uC,vec2((floor(v.x+.5)+.5)/256.,.5)).rgb;
if(uMode>.5){float r=length(g)/len*2.;float e=pow(max(0.,1.-r),2.2)*v.w;gl_FragColor=vec4(mix(b,vec3(1.,.93,.85),.15)*e,e*.1);return;}
float along=dot(g,v.yz),side=dot(g,vec2(-v.z,v.y)),h=max(0.,len*.5-.6);
float d=length(vec2(max(abs(along)-h,0.),side));
float e=(1.-smoothstep(.24,.48,d))*mix(1.,.6,clamp(v.w*.08,0.,1.));
float cyl=(.7+.45*exp(-pow((q.x-80.)/62.,2.)))*(1.-.4*exp(-pow((q.y-276.)/10.,2.)));
gl_FragColor=vec4(b*cyl,1.)*e;}`;

// The glass itself, baked once per size: a thick surface of revolution that reflects a small lit studio.
const FS_GLASS = HEAD + PROFILE + `varying vec2 p;uniform float uPx;
float box(float a,float b,float s,float v){return smoothstep(a-s,a+s,v)*(1.-smoothstep(b-s,b+s,v));}
vec3 env(vec3 r,float k){
  // k: the softbox is a long one that fades towards the floor
  float front=smoothstep(-.1,.15,r.z);
  vec3 c=vec3(1.,.93,.84)*box(-.80,-.60,.02,r.x)*smoothstep(-.95,-.05,r.y)*front*8.5*k;
  c+=vec3(1.,.90,.80)*box(-.53,-.495,.012,r.x)*smoothstep(-.9,.0,r.y)*front*4.*k;
  c+=vec3(1.,.72,.62)*box(.80,.93,.05,r.x)*box(-.35,.8,.2,r.y)*front*1.5*k;
  c+=vec3(.95,.72,.70)*box(.30,.95,.16,abs(r.x))*(1.-front)*.85;
  c+=vec3(.55,.30,.36)*(.25+.5*max(0.,r.y));
  c+=vec3(.62,.34,.28)*smoothstep(.1,.9,-r.y)*.8;
  return c;}
vec3 nrm(float u,float s){return normalize(vec3(u,s,sqrt(max(0.,1.-u*u))));}   // y up; s = dr/dy
vec3 refl(vec3 n){vec3 r=reflect(vec3(0.,0.,-1.),n);return r;}
float fres(float c){return .045+.955*pow(1.-c,5.);}
void over(inout vec4 o,vec4 s){o=s+o*(1.-s.a);}
void main(){
  float px=uPx,x=p.x-${CX}.,ax=abs(x),y=p.y;
  vec4 o=vec4(0.);
  float top=-10.,R0=ho(top),ry=5.2;
  float el=sqrt(max(0.,1.-x*x/(R0*R0)))*ry;
  float Ro=ho(max(y,top)),Ri=hw(y);
  float in1=(1.-smoothstep(-px,px,ax-Ro))*smoothstep(-px,px,y-(top+el))*(1.-smoothstep(-px,px,y-${H}.));
  if(in1>0.){
    float so=(ho(y+.5)-ho(y-.5)),si=(hw(y+.5)-hw(y-.5));
    float u=clamp(x/Ro,-1.,1.);vec3 n=nrm(u,so);
    float k=(1.-smoothstep(35.,190.,y))*.92+.08;k*=.55+.45*smoothstep(-10.,22.,y);if(y>240.)k=0.;
    vec3 c=env(refl(n),k)*fres(n.z);
    float a=.03;
    c+=vec3(1.,.88,.76)*(.28*exp(-pow((y-199.-9.*(u+.72))/5.5,2.)-pow((u+.70)/.13,2.))+.13*exp(-pow((y-200.)/6.,2.)-pow((u-.74)/.10,2.)));
    c+=vec3(1.,.88,.76)*.34*exp(-pow((y-282.)/9.,2.)-pow((u+.42)/.10,2.));
    float inner=1.-smoothstep(-px,px,ax-Ri);
    // inner wall: a second, softer reflection, shifted
    float ui=clamp(x/Ri,-1.,1.);vec3 ni=nrm(ui*.985,si);
    c+=inner*env(refl(ni),k)*fres(ni.z)*.30;
    // back of the vessel seen through the front
    vec3 nb=nrm(-ui*.9,si);c+=inner*env(refl(nb),k)*.008;
    a+=inner*(.05+.30*pow(abs(ui),7.));
    // the wall in section: dark core, bright lips where the light bends
    float w=clamp((ax-Ri)/(Ro-Ri),0.,1.);float wall=1.-inner;
    float L=x<0.?1.:.62;
    a+=wall*(.34+.30*sin(w*3.14));
    c+=wall*vec3(.72,.50,.47)*L*(.16*exp(-pow((w-.80)/.10,2.))+.34*exp(-pow((w-.10)/.07,2.))+.10*smoothstep(.2,.7,w)*(1.-smoothstep(.7,1.,w)));
    c+=vec3(1.,.86,.76)*L*.5*exp(-pow((ax-Ro+.9)/.55,2.));
    c+=vec3(1.,.86,.76)*.20*exp(-pow((ax-Ri)/.5,2.))*L;
    // light pooling in the heavy glass round the neck
    float nk=exp(-pow((y-279.)/15.,2.))*wall;
    c+=nk*vec3(1.,.66,.45)*.30*exp(-pow((w-.5)/.22,2.))*L;
    over(o,vec4(c,clamp(a,0.,1.))*in1);
  }
  // rim: an elliptical ring of thick glass
  vec2 e=vec2(x/R0,(y-top)/ry);float er=length(e);
  float Rin=(R0-8.)/R0;vec2 e2=vec2(x/(R0*Rin),(y-top)/(ry*.72));float er2=length(e2);
  float ring=(1.-smoothstep(1.-px*.06,1.+px*.06,er))*smoothstep(1.-px*.06,1.+px*.06,er2);
  float ang=atan(e.y+1e-4,e.x);
  float hl=exp(-pow((ang+2.5)/.42,2.))+.55*exp(-pow((ang-2.3)/.3,2.))+.35*exp(-pow((ang-.75)/.3,2.));
  over(o,vec4(vec3(.50,.35,.36)*.55+vec3(1.,.92,.82)*hl*.8,.55)*ring);
  float d1=(er-1.)*er/max(length(vec2(x/(R0*R0),(y-top)/(ry*ry))),.002),d2=(er2-1.)*er2/max(length(vec2(x/(R0*R0),(y-top)/(ry*ry*.52))),.002);
  float lip=smoothstep(.5,.8,er)*exp(-pow((d1+.5)/.5,2.))*.7+smoothstep(.5,.8,er)*exp(-pow(d2/.45,2.))*.35;
  o.rgb+=vec3(1.,.87,.77)*lip*(.24+.9*hl);
  // the brass foot
  float by=y-${H}.,bh=${BASE_H}.;
  float edge=${BASE_HW}.-2.4*(1.-smoothstep(0.,3.,by))-1.8*smoothstep(bh-2.5,bh,by);
  float brass=(1.-smoothstep(-px,px,ax-edge))*smoothstep(-px,px,by+2.2*sqrt(max(0.,1.-x*x/(edge*edge))))*(1.-smoothstep(-px,px,by-bh-1.5*sqrt(max(0.,1.-x*x/(edge*edge)))));
  if(brass>0.){
    float u=x/edge;
    float groove=exp(-pow((by-5.6)/.5,2.))+exp(-pow((by-7.4)/.5,2.));
    float s=(by<1.?-1.1:0.)+(by>bh-2.?.8:0.);
    vec3 n=nrm(clamp(u,-1.,1.),0.);
    float key=exp(-pow((u+.42)/.17,2.))*1.05+exp(-pow((u+.72)/.06,2.))*.35+exp(-pow((u-.74)/.09,2.))*.38;
    float grain=fract(sin(floor(y*3.)*91.7)*437.5)*.05;
    vec3 c=vec3(.30,.165,.10)*(.45+.55*n.z)+vec3(.98,.70,.40)*key*(.62+grain)+vec3(.25,.12,.10)*grain;
    c*=1.-.55*groove;c+=vec3(1.,.78,.5)*key*.25*exp(-pow((by-8.5)/.5,2.));
    c*=1.-.45*smoothstep(4.,bh,by);
    c+=(by<.8?1.:0.)*(vec3(.30,.19,.12)+vec3(.8,.6,.38)*exp(-pow((u+.3)/.4,2.)))*.55;
    over(o,vec4(c,1.)*brass);
  }
  gl_FragColor=vec4(min(o.rgb,1.),o.a);
}`;

// --- Saved columns: one character per run, colour * 15 + length, from an alphabet that is safe in JSON.
const ABC = Array.from({ length: 92 }, (_, i) => String.fromCharCode(35 + i)).filter((c) => c !== '\\').join('');
function pack(g) {
  let s = '';
  for (let min = 1; min < 9; min += 2) {              // if the strata are very mixed, drop the shortest runs
    s = '';
    for (let x = 0; x < W; x++) {
      let sym = -1, len = 0;
      for (let y = 0; y <= NECK; y++) {
        const b = y === NECK ? -1 : g[x * H + y], k = b < 0 ? -1 : b === 0 || b === WALL ? 0 : 1 + (((b - 1) / SHADES) | 0);
        if (k === sym || (k > 0 && sym > 0 && len < min)) { len++; continue; }
        for (; len > 0; len -= 15) s += ABC[sym * 15 + Math.min(15, len) - 1];
        sym = k; len = 1;
      }
      s += ' ';
    }
    if (s.length < 50000) break;
  }
  return s;
}

const LUTS = new Map();
function lut(colors) {                                // byte -> grain colour; shades carry pale, dark and warm grains
  const key = String(colors); if (LUTS.has(key)) return LUTS.get(key);
  const d = new Uint8Array(1024);
  for (let c = 0; c < 5; c++) {
    const n = parseInt(String(colors?.[c] || '#F5B84B').slice(1), 16) || 0, rgb = [n >> 16 & 255, n >> 8 & 255, n & 255];
    for (let v = 0; v < SHADES; v++) {
      let k = 0.86 + 0.24 * ((v * 29) % SHADES) / SHADES, pale = 0;
      if (v % 12 === 5) k = 0.66; if (v % 16 === 9) pale = 0.38;
      for (let j = 0; j < 3; j++) d[(1 + c * SHADES + v) * 4 + j] = clamp(mix(rgb[j], [255, 236, 214][j], pale) * k, 0, 255);
      d[(1 + c * SHADES + v) * 4 + 3] = 255;
    }
  }
  LUTS.set(key, d); return d;
}

let patterBuf = null;                                 // a loop of tiny clicks, louder the more grains land
function patter(snd) {
  const r = snd.raw(); if (!r) return null;
  const a = r.ctx;
  if (!patterBuf || patterBuf.sampleRate !== a.sampleRate) {
    patterBuf = a.createBuffer(1, a.sampleRate * 2, a.sampleRate);
    const d = patterBuf.getChannelData(0);
    for (let k = 0; k < 420; k++) {
      const at = (Math.random() * (d.length - 400)) | 0, v = 0.2 + 0.8 * Math.random() ** 3, tau = 20 + Math.random() * 50;
      for (let i = 0; i < 400; i++) d[at + i] += v * (Math.random() * 2 - 1) * Math.exp(-i / tau);
    }
  }
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  s.buffer = patterBuf; s.loop = true; f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = 0.6; g.gain.value = 0;
  s.connect(f).connect(g).connect(r.bus); s.start();
  return {
    set(v, hz) { g.gain.setTargetAtTime(clamp(v, 0, 1.5) * 0.5, a.currentTime, 0.05); f.frequency.setTargetAtTime(hz, a.currentTime, 0.1); },
    stop() { g.gain.setTargetAtTime(0, a.currentTime, 0.05); s.stop(a.currentTime + 0.4); s.onended = () => g.disconnect(); },
  };
}

function create(host, ctx) {
  const snd = ctx.snd, calm = !!ctx.calm;
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;background:#1B0E18';
  host.appendChild(canvas);

  // --- State
  const g = new Uint8Array(W * H).fill(WALL);
  const lo = new Int16Array(W).fill(H), hi = new Int16Array(W).fill(-1);
  const P = new Float32Array(MAXP * STRIDE);
  const light = new Uint8Array(MW * MH * 2), occ = new Float32Array(MW * MH), tmp = new Float32Array(MW * MH), lum = new Float32Array(MW * MH);
  const colourSum = new Float32Array(5), tint = new Float32Array(3);
  let np = 0, count = 0, capacity = 0, seed = (Math.random() * 2 ** 31) | 1, dirty = true;
  let colour = 0, tick = 0, flip = false, loose = 0, flood = false;
  let tilt = 0, tiltV = 0, tiltTo = 0, shake = 0, shakeV = 0, warm = 0;
  let drain = 0, valve = 0, spill = 0;                // drain: 0 closed, >0 ticks since it opened
  let emitted = 0, landed = 0, slid = 0, aFlow = 0, aLand = 0, aSlide = 0, aWet = 0;
  const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; };
  let q1 = 0, q2 = 0;                                 // even sequences: strata bend smoothly where pure chance would fray them
  const spread = () => (q1 = (q1 + 0.6180339887) % 1);
  const bell = (q) => clamp(Math.log((q + 0.004) / (1.004 - q)) * 0.3, -1.3, 1.3);
  const sand = (b) => b !== 0 && b !== WALL;
  const grain = (c) => 1 + c * SHADES + ((rnd() * SHADES) | 0);

  for (let x = 0; x < W; x++) for (let y = 0; y < H - 1; y++) if (Math.abs(x + 0.5 - CX) < HWT[y] - 0.3) { g[x * H + y] = 0; if (y < PLUG) capacity++; }
  let wet = false; const water = createWater({ g, W, H, CX, plug: PLUG, hwt: HWT, colors: ctx.colors, rnd, calm });
  const wake = (x, a, b) => { for (let k = x < 6 ? 0 : x - 6, e = Math.min(W - 1, x + 6); k <= e; k++) { if (a < lo[k]) lo[k] = a < 0 ? 0 : a; if (b > hi[k]) hi[k] = b > H - 2 ? H - 2 : b; } dirty = true; water.sandMoved(); };
  const wakeAll = () => { lo.fill(0); hi.fill(H - 2); dirty = true; water.sandMoved(); };
  for (let x = CX - 12; x < CX + 12; x++) g[x * H + PLUG] = g[x * H + PLUG + 1] = WALL;   // the shutter; the outflow takes grains from just above it

  (function restore(s) {
    try {
      if (!s || typeof s !== 'object' || s.v !== 1 || typeof s.s !== 'string' || s.s.length > 90000) throw 0;
      if (s.c >= 0 && s.c < 5) colour = s.c | 0;
      wet = s.m === 1; const cols = s.s.split(' ');
      for (let x = 0; x < W; x++) {
        let y = 0; const col = cols[x] || '';
        for (let j = 0; j < col.length && y < PLUG; j++) {
          const k = ABC.indexOf(col[j]); if (k < 0 || k >= 90) continue;
          for (let n = k % 15 + 1, c = (k / 15) | 0; n > 0 && y < PLUG; n--, y++) if (c && g[x * H + y] === 0) { g[x * H + y] = grain(c - 1); count++; }
        }
      }
    } catch {
      // First visit: a quiet bed of two strata, so the glass is never just empty.
      for (let x = 0; x < W; x++) for (let y = 0; y < PLUG; y++) {
        const i = x * H + y, w = Math.sin(x * 0.045) * 5 + Math.sin(x * 0.11 + 1) * 1.5;
        if (g[i] === 0 && y > 212 + w) { g[i] = grain(y > 236 - w * 0.8 ? 3 : 1); count++; }
      }
      colour = 0;
    }
  })(ctx.saved);
  try { water.restore(ctx.saved?.w); } catch {}

  // --- Grains in the air
  function spawn(x, y, vx, vy, b) {
    if (np >= MAXP) return false;
    const i = np++ * STRIDE; P[i] = x; P[i + 1] = y; P[i + 2] = vx; P[i + 3] = vy; P[i + 4] = b; return true;
  }
  function place(x, y, b) {                           // put a grain in the first free cell at or above y
    x = clamp(x, 1, W - 2); const col = x * H, end = y > PLUG ? col + PLUG + 2 : col; let i = col + Math.min(y, H - 2);
    while (i >= end && g[i] !== 0) i--;
    if (i < end) return;
    g[i] = b; count++; wake(x, i - col - 1, i - col + 1);
  }
  function particles(gx, gy) {
    for (let n = np - 1; n >= 0; n--) {
      const i = n * STRIDE;
      let vx = (P[i + 2] + gx) * 0.992, vy = (P[i + 3] + gy) * 0.992;
      let x = P[i], y = P[i + 1];
      if (water.vol > 40 && y < PLUG && y + vy > water.surf(x)) {         // grains sink through water, and wrinkle it on the way in
        if (y < water.surf(x)) water.kick(x, Math.min(0.05, vy * 0.005) * (rnd() * 2 - 1));
        vx = vx * 0.84 + (rnd() - 0.5) * 0.3; vy = Math.min(vy, mix(vy, 1.9, 0.35)); if (rnd() < 0.05) water.push(x, y, 0, 0.12, 1);
      }
      const far = Math.max(Math.abs(vx), Math.abs(vy)), steps = Math.ceil(far) || 1, sx = vx / steps, sy = vy / steps;
      let gone = false;
      for (let k = 0; k < steps; k++) {
        let nx = x + sx; const ny = y + sy, r = HWT[ny < 0 ? 0 : ny > H ? H : ny | 0] - 0.6;
        if (nx < CX - r || nx > CX + r) { nx = nx < CX ? CX - r : CX + r; vx *= -0.3; }
        const cx = nx | 0, cy = Math.floor(ny);
        if (cy < 0) { x = nx; y = ny; continue; }
        const at = cx * H + cy;
        if (cy >= H - 1 || g[at] !== 0) {
          landed++;
          if (cy > PLUG && rnd() < 0.85) { gone = true; break; }   // most of it goes straight through the foot
          const hit = cy < H - 1 ? g[at] : WALL;
          if (vy > 4 && rnd() < 0.2) {                // a few grains skip
            vy *= -0.1 - 0.16 * rnd(); vx = vx * 0.4 + (rnd() - 0.5) * 2.2;
            if (vy < -0.6) break;
          }
          if (vy > 7 && hit !== WALL && cy > 0 && g[at - 1] === 0 && np < MAXP - 200 && rnd() < 0.3) { // ... and kick others loose
            g[at] = 0; count--; wake(cx, cy - 1, cy + 1); spawn(nx, cy - 0.5, (rnd() - 0.5) * 2.4, -0.5 - rnd() * 1.5, hit);
          }
          let px = x | 0, py = Math.max(0, Math.floor(y)), at2 = px * H + py;
          // Run down the slope before settling. Under a long pour the grains run all the way, or the heap would be a tower that chokes the stream.
          for (let roll = (rnd() * (flood ? 300 : 34)) | 0, d = rnd() < 0.5 ? H : -H, reach = flood ? 3 : 1; roll > 0 && py < H - 2; roll--) {
            if (g[at2] !== 0) break;
            if (g[at2 + 1] === 0) { at2++; py++; continue; }
            let to = 0;
            for (let t = 0; t < 2 && !to; t++, d = to ? d : -d) for (let m = 1; m <= reach && g[at2 + m * d] === 0; m++) if (g[at2 + m * d + 1] === 0) { to = m * d + 1; break; }
            if (!to) break;
            at2 += to; px += (to - 1) / H; py++;
          }
          place(px, py, P[i + 4]); gone = true; break;
        }
        x = nx; y = ny;
      }
      if (gone) { np--; const j = np * STRIDE; for (let k = 0; k < STRIDE; k++) P[i + k] = P[j + k]; }
      else { P[i] = x; P[i + 1] = y; P[i + 2] = vx; P[i + 3] = vy; }
    }
  }

  // --- Settled sand. One sweep; only the awake part of each column is visited.
  function sweep(kL, kR, skip) {
    flip = !flip;
    for (let n = 1; n < W - 1; n++) {
      const x = flip ? n : W - 1 - n, top = lo[x], bot = hi[x], col = x * H;
      if (top > bot) continue;
      lo[x] = H; hi[x] = -1;
      let a = H, b = -1;
      for (let y = bot; y >= top; y--) {
        const i = col + y, c = g[i];
        if (c === 0 || c === WALL) continue;
        if (g[i + 1] === 0) {
          seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
          if ((seed & 255) >= skip) { g[i + 1] = c; g[i] = 0; }
          if (y < a) a = y; if (y > b) b = y;
          continue;
        }
        const freeL = g[i - H] === 0, freeR = g[i + H] === 0;
        if (!freeL && !freeR) continue;
        seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
        let right = (seed & 1024) !== 0;
        const own = ((c * 37) & 63) / 64;             // rounder grains roll further; it is a property of the grain, so sand can sleep
        for (let t = 0; t < 2; t++, right = !right) {
          if (!(right ? freeR : freeL)) continue;
          const k = ((right ? kR : kL) + own) | 0, d = right ? H : -H;
          let j = i, m = 0, hit = false;
          for (; m < k; m++) { j += d; if (g[j] !== 0) break; if (g[j + 1] === 0) { hit = true; break; } }
          if (hit) { g[j + 1] = c; g[i] = 0; slid++; if (y < a) a = y; if (y + 1 > b) b = y + 1; break; }
        }
      }
      if (b >= 0) wake(x, a - 1, b + 1);
    }
  }
  function squeeze(x, y, b) {                         // press a grain in at (x, y); the column above lifts by one
    if (x < 1 || x > W - 2 || y < 0 || y >= PLUG) return false;
    const col = x * H; let i = col + y;
    if (g[i] === WALL) return false;
    while (i >= col && g[i] !== 0) i--;
    if (i < col) return false;
    if (i < col + y) g.copyWithin(i, i + 1, col + y + 1);
    g[col + y] = b; count++; wake(x, i - col - 1, y + 1); return true;
  }

  // --- Hands
  // A free slot has id null. Never test the sign: Safari on iPad gives fingers large negative ids.
  const fingers = Array.from({ length: 10 }, () => ({ id: null, mode: '', x: 0, y: 0, sx: 0, sy: 0, lx: 0, ly: 0, c: 0, age: 0, ax: 0, ay: 0, move: false, src: 0, down: 0, downY: 0, from: 0, side: 0 }));
  const ghost = { c: 0, age: 0, ax: 0, ay: 0, move: false, src: 0, lx: CX, ly: 0, sx: 0, sy: 0 };
  let touched = false, idle = 0, over = false, dead = false, width = 1, height = 1, S = 2, footX = 0, footY = 0, dpr = 1, quality = 2;
  const T = new Float32Array(4);                      // grid to screen: origin, cos * S, sin * S
  function transform() {
    const s = tilt < 0 ? -1 : 1, c = Math.cos(tilt) * S, n = Math.sin(tilt) * S, px = CX + s * (BASE_HW - 2);
    T[0] = footX + shake * S + s * (BASE_HW - 2) * S - (px * c - FOOT * n); T[1] = footY - (px * n + FOOT * c); T[2] = c; T[3] = n;
  }
  const toGrid = (f, x, y) => { const dx = x - T[0], dy = y - T[1], q = S * S; f.lx = (dx * T[2] + dy * T[3]) / q; f.ly = (dy * T[2] - dx * T[3]) / q; };

  function knock(side, y, vel) {
    const from = side < 0 ? 0 : W;
    for (let x = 2; x < W - 2; x++) {
      const near = Math.exp(-Math.abs(x - from) / 95); let n = Math.round((4 + 15 * near) * vel), col = x * H, y0 = 0;
      while (y0 < PLUG && !sand(g[col + y0])) y0++;
      for (let q = y0; n > 0 && q < PLUG && sand(g[col + q]) && np < MAXP - 400; q++, n--) {
        const lift = (2.2 + 3.6 * near) * vel * (1 - 0.35 * rnd()) * (1 - (q - y0) / 30);
        spawn(x + 0.5, q, -side * (0.3 + rnd() * 1.1) * vel * (0.5 + near), -lift, g[col + q]); g[col + q] = 0; count--;
      }
    }
    for (let k = 0; k < 9; k++) water.kick(Math.abs(from - 8 - k * 6), -1.3 * vel * Math.cos(k / 9 * 1.57) ** 2); water.push(from ? W - 24 : 24, clamp(y, 20, PLUG - 20), -side * 2.2 * vel, 0, 4);
    loose = Math.max(loose, 26 * vel); wakeAll(); shakeV -= side * 0.9 * vel; tiltV -= calm ? 0 : side * 0.004 * vel;
    snd.glass(snd.note(-7 + Math.round(4 * count / capacity)), 0.75 * vel, side * 0.5); snd.thud(0.55 * vel, 150, side * 0.4);
  }

  function plough(f, dx, dy) {                        // a finger moving through sand pushes it ahead and leaves a groove
    const R = 7, dist = Math.hypot(dx, dy), ux = dx / dist, flat = Math.abs(ux) > 0.45, x0 = Math.floor(f.lx), y0 = Math.floor(f.ly);
    let moved = 0;
    for (let ox = -R; ox <= R; ox++) for (let oy = -R; oy <= R; oy++) {
      if (ox * ox + oy * oy > R * R || ox * dx + oy * dy < -2 * dist) continue;  // only what lies ahead is pushed; the rest falls in behind
      const x = x0 + ox, y = y0 + oy; if (x < 1 || x > W - 2 || y < 0 || y >= PLUG) continue;
      const i = x * H + y, b = g[i]; if (!sand(b)) continue;
      g[i] = 0; count--; moved++;
      if (dist > 1.6 && (y < 7 || g[i - 7] === 0) && spawn(x + 0.5, y, dx * (0.35 + 0.4 * rnd()), Math.min(0, dy * 0.4) - rnd() * 1.6, b)) continue;
      const s = flat ? Math.sign(ux) : ox < 0 ? -1 : 1, span = Math.sqrt(R * R - oy * oy);
      const q = spread(), off = Math.round(span + 1 + 20 * (1 - Math.sqrt(1 - q)));   // evenly, so the strata bend instead of fraying
      if (squeeze(x0 + s * off, y, b) || squeeze(x0 - s * off, y, b)) continue;
      place(x, y, b);
    }
    if (moved) { wake(x0 - 6, y0 - R - 1, y0 + R + 1); wake(x0 + 6, y0 - R - 1, y0 + R + 1); slid += moved * 3; }
  }

  function pour(f, rate) {
    f.lx = mix(f.sx, f.lx, 0.65); f.ly = mix(f.sy, f.ly, 0.65);  // irons out uneven touch events
    const dx = f.lx - f.sx, dy = f.ly - f.sy, dist = Math.hypot(dx, dy);
    const yy = Math.min(f.ly, PLUG - 3), r = HWT[clamp(yy | 0, 0, H)] - 4, x = clamp(f.lx, CX - r, CX + r), y = yy;
    const buried = y > 1 && sand(g[(x | 0) * H + (y | 0)]);
    // A child's finger trembles. It is drawn only when it gets away from an anchor that follows it slowly.
    if (f.age < 1) { f.ax = f.lx; f.ay = f.ly; f.move = false; }
    f.ax += (f.lx - f.ax) * 0.1; f.ay += (f.ly - f.ay) * 0.1; f.move = Math.hypot(f.lx - f.ax, f.ly - f.ay) > (f.move ? 4 : 8);
    const under = water.vol > 40 && y > water.surf(x);
    if (under && dist > 0.3) { water.push(x, y, dx * 0.12, dy * 0.12, 2.6); if (Math.abs(y - water.surf(x)) < 26) water.kick(x, clamp(dy * 0.05 + Math.abs(dx) * 0.02, -0.5, 0.5)); }
    if (f.move && dist > 0.35 && y > -8) plough({ lx: x, ly: y }, dx, dy);
    f.age++; if (f.age > 30 && f !== ghost) flood = true;
    if (wet && f.move && (buried || under)) {         // a finger drawn through the water leaves a ribbon of dye
      const n = Math.ceil(dist / 3); for (let k = 0; k < n; k++) water.add(x - dx * k / n, Math.min(y - dy * k / n, PLUG - 2), f.c, 16 / n); emitted += 12;
    } else if (buried && f.move) {                            // a finger moving through the sand leaves a thread of new colour in its groove
      for (let k = 0, n = Math.min(40, dist * 3.2); k < n; k++) {
        const t = rnd(); if (squeeze((x - dx * t + (rnd() - 0.5) * 3) | 0, (y - dy * t + (rnd() - 0.5) * 3) | 0, grain(f.c))) emitted += 0.8;
      }
    } else {
      // Held still it pours for as long as the finger is there, also when the finger is down in the sand: the stream
      // starts well above the heap and climbs with it. It also grows, so that holding fills the glass faster than tapping.
      const grow = f === ghost ? 0 : clamp((f.age - 20) / 90, 0, 1);
      let top = 0; while (top < PLUG && !sand(g[(x | 0) * H + top])) top++;
      if (water.vol > 40) top = Math.min(top, water.surf(x));
      const from = f.move ? 0 : Math.max(-34, Math.min(y, top - 76)) - y;   // above the finger
      f.src = f.age < 2 ? from : f.src + (from - f.src) * 0.16;
      const n = rate * (drain ? 0.3 : 1 + 1.9 * grow) * (0.82 + 0.36 * rnd()) | 0, rim = Math.min(r, HWT[clamp(y + f.src | 0, 0, H)] - 4), vx = clamp(dx * 0.3, -3, 3), wide = 4.2 + 4.6 * grow;
      if (wet) {                                      // a jet: close together and with one speed, so it reads as one ribbon
        for (let k = 0, m = n * 0.68; k < m; k++) {
          const t = k / m, a = (rnd() + rnd() - 1) * (0.4 + 0.7 * grow) + Math.sin((tick + t) * 0.11) * 0.5;
          if (water.drop(clamp(x - dx * t + vx * 0.7 * t + a, CX - rim, CX + rim), y + f.src - dy * t + t * 2.84, vx * 0.7 + a * 0.02, 2.5 + t * 0.36 + Math.max(0, dy * 0.3), f.c)) emitted++;
        }
      } else for (let k = 0; k < n; k++) {
        const t = rnd(), a = (rnd() + rnd() + rnd() - 1.5) * wide;
        const qx = clamp(x - dx * t + a, CX - rim, CX + rim), qy = y + f.src - dy * t + (rnd() - 0.5) * 7;
        if (qy > 1 && g[(qx | 0) * H + (qy | 0)] !== 0) continue;
        if (spawn(qx, qy, vx + (rnd() - 0.5) * 0.35, 1.2 + rnd() * 0.9 + Math.max(0, dy * 0.3), grain(f.c))) emitted++;
      }
      if (f !== ghost && f.age % 200 === 0) { f.c = colour; colour = (colour + 1) % 5; snd.glass(snd.note(f.c - 2), 0.3, clamp(f.lx / CX - 1, -1, 1) * 0.6); } // a long hold lays stripes by itself
    }
    f.sx = f.lx; f.sy = f.ly;
  }

  function slot(id) { for (let i = 0; i < 10; i++) if (fingers[i].id === id) return fingers[i]; return null; }
  function onDown(e) {
    if (over || dead) return;
    e.preventDefault(); snd.unlock(); sounds();
    const f = slot(e.pointerId) || slot(null); if (!f) return;
    try { canvas.setPointerCapture(e.pointerId); } catch {}
    const b = canvas.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
    f.id = e.pointerId; f.touch = e.pointerType === 'touch'; f.x = f.down = x; f.y = f.downY = y; f.age = 0; toGrid(f, x, y); f.sx = f.lx; f.sy = f.ly;
    touched = true; idle = 0;
    const d = Math.abs(f.lx - CX) - HWT[clamp(f.ly | 0, 0, H)];
    if (f.ly > PLUG + 2) { f.mode = 'tilt'; f.side = f.lx < CX ? -1 : 1; f.from = tiltTo; snd.tick(0.5, 700); return; }
    f.c = colour; colour = (colour + 1) % 5;
    if (d > -5 && f.ly > 4) { f.mode = 'wall'; f.side = f.lx < CX ? -1 : 1; knock(f.side, f.ly, 1); return; }
    f.mode = 'pour'; snd.glass(snd.note(f.c - 2), 0.34, clamp(f.lx / CX - 1, -1, 1) * 0.6);
    pour(f, 16);
  }
  function onMove(e) {
    const f = slot(e.pointerId); if (!f) return;
    const b = canvas.getBoundingClientRect(); f.x = e.clientX - b.left; f.y = e.clientY - b.top;
  }
  function release(f) { if (f.mode === 'tilt') tiltTo = 0; f.id = null; f.mode = ''; }
  // The glass must not think the finger is gone while it is still there: for a touch, only a real lift counts, or that no finger is left.
  let down = 0;
  function onUp(e) { const f = slot(e.pointerId); if (f && !(e.type !== 'pointerup' && e.pointerType === 'touch' && down)) release(f); }
  // --- Sand or water: two halves of one pill, down in the corner
  const pick = document.createElement('div'), halves = [];
  pick.style.cssText = 'position:absolute;z-index:2;display:flex;gap:4px;padding:5px;border-radius:40px;background:rgb(255 241 226/.1);box-shadow:inset 0 0 0 1.5px rgb(255 241 226/.22)';
  const ICONS = ['<path d="M3 19.5c3.2-.6 5.3-7.5 9-7.5s5.8 6.9 9 7.5z" fill="currentColor"/><g fill="currentColor"><circle cx="12" cy="3.4" r="1.3"/><circle cx="10.6" cy="7.6" r="1.1"/><circle cx="13.6" cy="6.4" r=".9"/></g>', '<path d="M12 2.6c3.5 4.6 6.3 7.8 6.3 11.5a6.3 6.3 0 0 1-12.6 0C5.7 10.4 8.5 7.2 12 2.6z" fill="currentColor"/>'];
  function choose(w, loud) {
    wet = w; halves.forEach((b, i) => { const on = i === (w ? 1 : 0); b.setAttribute('aria-pressed', on); b.style.background = on ? '#FFF1E2' : 'transparent'; b.style.color = on ? '#2B1622' : '#FFF1E2'; });
    if (!loud) return; if (w) { snd.bloop(snd.note(-3), 0.9); snd.bloop(snd.note(1), 0.5, 0.2); } else { snd.wood(snd.note(2), 0.5); snd.tick(0.7, 900); }
    for (const f of fingers) if (f.id !== null) f.age = Math.min(f.age, 1);
  }
  ICONS.forEach((icon, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', i ? 'Vand' : 'Sand'); b.innerHTML = `<svg viewBox="0 0 24 24" width="28" height="28" style="display:block;pointer-events:none">${icon}</svg>`;
    b.style.cssText = 'width:64px;height:54px;border:0;padding:0;border-radius:36px;display:grid;place-items:center;touch-action:none;cursor:pointer;transition:background .18s,color .18s;-webkit-tap-highlight-color:transparent';
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); if (over || dead) return; snd.unlock(); sounds(); choose(i === 1, true); }); b.addEventListener('click', () => { if (!over && !dead && wet !== (i === 1)) choose(i === 1, true); });
    halves.push(b); pick.append(b);
  });
  host.append(pick); choose(wet);

  const stop = (e) => { e.preventDefault(); down = e.targetTouches.length; };
  const lift = (e) => { down = e.targetTouches.length; if (!down) for (const f of fingers) if (f.id !== null && f.touch) release(f); };
  canvas.addEventListener('pointerdown', onDown); canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp); canvas.addEventListener('pointercancel', onUp); canvas.addEventListener('lostpointercapture', onUp);
  canvas.addEventListener('touchstart', stop, { passive: false }); canvas.addEventListener('touchend', lift); canvas.addEventListener('touchcancel', lift); canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  // --- One tick, 1/60 s
  function step() {
    tick++; emitted = landed = slid = 0; flood = false;
    transform();
    for (let i = 0; i < 10; i++) {
      const f = fingers[i]; if (f.id === null) continue;
      if (f.mode === 'tilt') {
        // Held on the foot without rocking the glass: then she wants sand, as everywhere else.
        if (++f.age > 18 && Math.hypot(f.x - f.down, f.y - f.downY) < 8 && !tiltTo) { f.mode = 'wall'; f.c = colour; colour = (colour + 1) % 5; }
        else { if (Math.hypot(f.x - f.down, f.y - f.downY) >= 8 || tiltTo) tiltTo = clamp(f.from + (f.x - f.down + (f.y - f.downY) * f.side) / (S * 420), -0.23, 0.23); continue; }
      }
      toGrid(f, f.x, f.y);
      if (f.mode === 'wall' && ++f.age > 11) { f.mode = 'pour'; f.age = 0; f.sx = f.lx; f.sy = f.ly; }
      if (f.mode === 'pour') pour(f, 15);
    }
    if (!touched && !over) demo();

    // the glass rocks on the edge of its foot, and lands with a small thud
    const was = tilt; tiltV += (tiltTo - tilt) * (tiltTo ? 0.045 : 0.02); tiltV *= tiltTo ? 0.72 : calm ? 0.72 : 0.93; tilt += tiltV;
    if (!tiltTo && Math.abs(tilt) < 0.0006 && Math.abs(tiltV) < 0.0006) tilt = tiltV = 0;
    if (was * tilt < 0) { const v = Math.min(1, Math.abs(tiltV) * 32); tiltV *= 0.55; if (v > 0.12) { snd.thud(0.5 * v, 95); loose = Math.max(loose, 10 * v); } }
    if (Math.abs(tilt - was) > 0.0004) wakeAll();
    shakeV += -shake * 0.42; shakeV *= 0.74; shake += shakeV;

    particles(Math.sin(tilt) * 0.36, 0.36); spill += water.step(tilt, drain > 0);
    if (loose > 0) { loose--; if (loose <= 0) { loose = 0; } else wakeAll(); }
    const rep = drain ? 0.24 : loose ? 0.34 : 0.56 - Math.abs(tilt) * 0.35, kR = 1 / Math.tan(Math.max(0.17, rep - tilt)), kL = 1 / Math.tan(Math.max(0.17, rep + tilt));
    if (drain) outflow();
    for (let k = 0; k < (drain || flood ? 5 : 3); k++) sweep(kL, kR, 40);
    sink();
    openWhenFull();

    aFlow += (Math.min(1, wet ? 0 : emitted / 26) - aFlow) * 0.25; aWet += (Math.min(1, water.landed / 44) - aWet) * 0.2; aLand += (Math.min(1, landed / 30) - aLand) * 0.2; aSlide += (Math.min(1, slid / 220) - aSlide) * 0.16;
    if (tick % 3 === 0 && voice) mixSound();
  }
  function demo() {
    if (++idle < 150) return;
    const t = (idle - 150) % 330;
    if (t === 0) { ghost.c = colour; ghost.age = 0; }
    if (t < 150) {
      const k = t / 150; ghost.lx = CX + Math.sin(k * 5.2 + idle * 0.002) * 52; ghost.ly = 26; if (t === 0) { ghost.sx = ghost.lx; ghost.sy = ghost.ly; } pour(ghost, 6);
    } else if (t === 225 && !calm) tiltV += 0.007;
  }
  // Hourglass flow: a hole starts at the neck and climbs to the surface, and every grain on its way drops one
  // cell. The holes follow the walls of the glass and prefer the middle, so strata are drawn into a swirl, not stirred.
  function outflow() {
    const turn = tick * 0.05;
    for (let n = 0; n < 64; n++) {
      const q = 2 * spread() - 1, a = q * (0.52 + 0.48 * q * q);
      let y = PLUG - 1, i = ((CX + a * (HWT[y] - 1)) | 0) * H + y;
      if (!sand(g[i])) { let x = CX - 10; while (x < CX + 10 && !sand(g[x * H + y])) x++; if (x === CX + 10) break; i = x * H + y; }
      if (np < MAXP - 50) spawn(CX + 5 * Math.sin(tick * 0.55 + (n & 1) * Math.PI + rnd() * 1.1) + (rnd() - 0.5) * 3.4, PLUG + 2.2 + rnd() * 3, (rnd() - 0.5) * 0.16, 2.6 + rnd() * 0.5, g[i]); // two strands, twisted
      count--; spill++;
      while (y > 0) {
        const sway = y > 200 ? 0.16 * (1 - a * a) * ((y - 200) / 76) * Math.sin(turn + y * 0.05) : 0;
        const j = ((CX + (a + sway) * (HWT[y - 1] - 1)) | 0) * H + y - 1, c = g[j];
        if (!sand(c)) break;
        g[i] = c; i = j; y--;
      }
      g[i] = 0;
    }
    wakeAll();
  }
  function sink() {                                   // the foot swallows what has run through
    let low = 0; for (let x = CX - 70; x < CX + 70; x++) if (sand(g[x * H + H - 2])) low++;
    if (!low) return;
    for (let k = 0; k < (drain ? 5 : 2); k++) for (let x = CX - 70; x < CX + 70; x++) { const i = x * H + H - 2; if (sand(g[i]) && rnd() < 0.5 * Math.exp(-(((x - CX) / 42) ** 2)) + 0.03) { g[i] = 0; count--; wake(x, H - 5, H - 2); } }
  }
  function openWhenFull() {
    valve += ((drain ? Math.PI / 2 : 0) - valve) * 0.16;
    if (!drain) {
      if (over || tick % 6) return;
      let full = 0; for (let x = 8; x < W - 8; x++) if (sand(g[x * H + 3])) full++;
      if (count + water.vol < capacity * (full < 9 ? 0.94 : 0.8) && !(water.vol > 400 && water.level < 9)) return;   // one narrow tower at the rim is not a full glass
      drain = 1; spill = 0; snd.bell(snd.note(-5), 0.8); snd.wood(520, 0.8); snd.thud(0.7, 110); snd.whoosh(0.8, 1.2, false);
      return;
    }
    drain++;
    if (drain % 90 === 0) { const s = spill; spill = 0; if (s < 30 || count + water.vol < capacity * 0.04) { drain = 0; snd.wood(440, 0.4); snd.bell(snd.note(0), 0.35); } }
  }

  // --- Sound
  let voice = null;
  function sounds() { if (!voice && snd.raw()) voice = { pour: snd.hiss({ freq: 4200, q: 0.5 }), slide: snd.hiss({ freq: 900, q: 0.6 }), land: patter(snd), neck: snd.hiss({ freq: 500, q: 7 }), wash: snd.hiss({ freq: 700, q: 0.8 }) }; }
  let lastTing = 0;
  function mixSound() {
    const full = Math.min(1, (count + water.vol) / capacity), runs = drain && water.vol > 0;
    voice.pour.set(aFlow, 3300 + 1700 * full);
    voice.slide.set(aSlide * 0.9 + (drain && !runs ? 0.45 : 0), (drain ? 620 : 850) + 700 * aSlide);
    voice.land?.set(aLand * 1.5, 1900 + 1500 * full);
    // The glass sings higher the fuller it gets, as a bottle does, and now and then a grain rings against it.
    voice.neck.set(aLand * 1.6 + aWet * 1.2, 460 + 1900 * full * full + 500 * full);
    const now = performance.now();
    // Water murmurs where it lands, washes when it rocks, and drops ring in it; the fuller, the higher.
    const rock = Math.min(0.4, water.energy * 2.5); voice.wash.set(Math.max(aWet * 0.85, rock) + (runs ? 0.55 : 0), 420 + 700 * full + 900 * Math.max(aWet, rock));
    if (aWet > 0.1 && now - lastTing > 70 && Math.random() < 0.22 + aWet * 0.25) { lastTing = now; snd.bloop(snd.note(-9 + Math.round(full * 8) + Math.floor(Math.random() * 5)), 0.2 + Math.random() * 0.3, Math.random() * 0.8 - 0.4); }
    else if (runs && now - lastTing > 90 && Math.random() < 0.4) { lastTing = now; snd.bloop(snd.note(-12 + Math.floor(Math.random() * 4)), 0.35, 0); }
    if (aLand > 0.12 && now - lastTing > 110 && Math.random() < 0.1 + aLand * 0.1) { lastTing = now; snd.glass(snd.note(3 + colour + Math.floor(Math.random() * 4)), 0.12 + Math.random() * 0.2, Math.random() * 1.2 - 0.6); }
  }
  function hush() { aFlow = aLand = aSlide = aWet = 0; if (voice) { voice.wash.set(0); voice.pour.set(0); voice.slide.set(0); voice.neck.set(0); voice.land?.set(0, 2400); } }

  // --- Light: half resolution. Brightness seeps down from the upper left; density gives soft normals.
  function shade() {
    colourSum.fill(0);
    for (let x = 0; x < MW; x++) for (let y = 0, m = x * MH, i = 2 * x * H; y < MH; y++, m++, i += 2) {
      const a = g[i], b = g[i + 1], c = g[i + H], d = g[i + H + 1];
      let n = 0; if (a !== 0 && a !== WALL) { n++; colourSum[((a - 1) / SHADES) | 0]++; } if (b !== 0 && b !== WALL) n++; if (c !== 0 && c !== WALL) n++; if (d !== 0 && d !== WALL) n++;
      occ[m] = n * 0.25;
      const up = y ? lum[m - 1] : 1, ul = x && y ? lum[m - MH - 1] : 1;
      lum[m] = (up * 0.58 + ul * 0.42) * (1 - 0.055 * n) + 0.002;
    }
    for (let pass = 0; pass < 2; pass++) {
      for (let m = MH, e = MW * MH - MH; m < e; m++) tmp[m] = (occ[m - 1] + occ[m + 1]) * 0.25 + occ[m] * 0.5;
      for (let m = MH, e = MW * MH - MH; m < e; m++) occ[m] = (tmp[m - MH] + tmp[m + MH]) * 0.25 + tmp[m] * 0.5;
    }
    for (let m = 0, e = MW * MH; m < e; m++) { light[2 * m] = lum[m] * 255; light[2 * m + 1] = occ[m] * 255; }
    let all = 300 ** 3; for (let c = 0; c < 5; c++) all += colourSum[c] ** 3;      // the strongest colour leads
    for (let j = 0; j < 3; j++) { let t = 0; for (let c = 0; c < 5; c++) t += (LUT[(1 + c * SHADES) * 4 + j] / 255) ** 2 * colourSum[c] ** 3 / all; const w = water.vol / (water.vol + count * 0.7 + 1); tint[j] += (mix(t, water.tint(j), w) - tint[j]) * 0.06; }
  }

  // --- WebGL
  const LUT = lut(ctx.colors);
  let gl = null, R = null;
  const views = Array.from({ length: Math.ceil(MAXP / 250) + 1 }, (_, n) => P.subarray(0, Math.min(MAXP, n * 250) * STRIDE));
  const glow = new Float32Array(12 * STRIDE);
  function program(vs, fs) {
    const p = gl.createProgram();
    for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); gl.deleteShader(s); }
    gl.bindAttribLocation(p, 0, 'a'); gl.bindAttribLocation(p, 1, 'c'); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('sand shader: ' + gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
    return { p, u };
  }
  function texture(unit, filter) {
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t;
  }
  const BOX = [-22, -24, W + 22, H + 24];
  function initGL() {
    gl = gl || canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
    if (!gl || gl.isContextLost()) { R = null; return; }
    R = { room: program(VS_QUAD, FS_ROOM), sand: program(VS_QUAD, FS_SAND), grain: program(VS_GRAIN, FS_GRAIN), bake: program(VS_QUAD, FS_GLASS),
      glass: program(VS_QUAD, HEAD + `varying vec2 p;uniform sampler2D uS;uniform vec4 uBox;uniform float uWarm;void main(){vec2 q=(p-uBox.xy)/(uBox.zw-uBox.xy);vec4 c=texture2D(uS,vec2(q.x,1.-q.y));c.rgb*=1.+uWarm*vec3(.22,.12,.02);gl_FragColor=c;}`) };
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    texture(0, gl.NEAREST); gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, H, W, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, g);
    texture(1, gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE_ALPHA, MH, MW, 0, gl.LUMINANCE_ALPHA, gl.UNSIGNED_BYTE, light);
    texture(2, gl.NEAREST); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, LUT);
    R.glassTex = texture(3, gl.LINEAR); R.fbo = gl.createFramebuffer();
    R.quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, R.quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    R.pts = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, R.pts); gl.bufferData(gl.ARRAY_BUFFER, P.byteLength, gl.DYNAMIC_DRAW);
    R.glow = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, R.glow); gl.bufferData(gl.ARRAY_BUFFER, glow.byteLength, gl.DYNAMIC_DRAW);
    water.init(gl, program, texture, { HEAD, PROFILE, VS_QUAD });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enableVertexAttribArray(0);
    dirty = true; bake();
  }
  function quad(r, b, t0, t1, t2, t3, rw, rh) {
    gl.useProgram(r.p); gl.disableVertexAttribArray(1); gl.bindBuffer(gl.ARRAY_BUFFER, R.quad); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.uniform4f(r.u.uBox, b[0], b[1], b[2], b[3]); gl.uniform4f(r.u.uT, t0, t1, t2, t3); gl.uniform2f(r.u.uRes, rw, rh);
  }
  function bake() {
    if (!R) return;
    const k = S * dpr, w = Math.ceil((BOX[2] - BOX[0]) * k), h = Math.ceil((BOX[3] - BOX[1]) * k);
    gl.activeTexture(gl.TEXTURE3); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, R.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, R.glassTex, 0);
    gl.viewport(0, 0, w, h); gl.disable(gl.BLEND);
    quad(R.bake, BOX, -BOX[0], -BOX[1], 1, 0, BOX[2] - BOX[0], BOX[3] - BOX[1]); gl.uniform1f(R.bake.u.uPx, 0.75 / k);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.enable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  const SCREEN = [0, 0, 1, 1];
  function draw(lag) {
    if (!R || gl.isContextLost()) return;
    transform();
    if (dirty) {
      dirty = false; shade();
      gl.activeTexture(gl.TEXTURE0); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, H, W, gl.LUMINANCE, gl.UNSIGNED_BYTE, g);
      gl.activeTexture(gl.TEXTURE1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, MH, MW, gl.LUMINANCE_ALPHA, gl.UNSIGNED_BYTE, light);
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
    SCREEN[2] = width; SCREEN[3] = height;
    quad(R.room, SCREEN, 0, 0, 1, 0, width, height);
    gl.uniform4f(R.room.u.uFoot, footX, footY, S, 0); gl.uniform3f(R.room.u.uTint, tint[0], tint[1], tint[2]); gl.uniform1f(R.room.u.uWarm, warm); gl.uniform1f(R.room.u.uTilt, tilt);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    quad(R.sand, BOX, T[0], T[1], T[2], T[3], width, height);
    const u = R.sand.u; gl.uniform1i(u.uG, 0); gl.uniform1i(u.uM, 1); gl.uniform1i(u.uC, 2);
    gl.uniform1f(u.uTime, (tick % 36000) / 60); gl.uniform1f(u.uWarm, warm); gl.uniform1f(u.uValve, valve); gl.uniform1f(u.uCell, S * dpr);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    water.draw(() => { if (np) { gl.bindBuffer(gl.ARRAY_BUFFER, R.pts); gl.bufferSubData(gl.ARRAY_BUFFER, 0, views[Math.ceil(np / 250)]); points(np, 0, lag); again(np, lag - 0.33, 1); again(np, lag - 0.67, -1); } }, gl, quad, BOX, T, width, height, dpr, warm, lag);
    quad(R.glass, BOX, T[0], T[1], T[2], T[3], width, height); gl.uniform1i(R.glass.u.uS, 3); gl.uniform1f(R.glass.u.uWarm, warm);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    let n = 0;                                        // a breath of coloured light under each finger
    for (let i = 0; i < 10; i++) { const f = fingers[i]; if (f.id === null || f.mode === 'tilt') continue; const k = n++ * STRIDE; glow[k] = f.lx; glow[k + 1] = f.ly; glow[k + 2] = 92; glow[k + 3] = 0.34; glow[k + 4] = 1 + f.c * SHADES; }
    if (n) { gl.bindBuffer(gl.ARRAY_BUFFER, R.glow); gl.bufferSubData(gl.ARRAY_BUFFER, 0, glow); points(n, 1, 0); }
  }
  function points(n, mode, lag) {
    const r = R.grain; gl.useProgram(r.p); gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, STRIDE * 4, 0); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, STRIDE * 4, 16);
    // gl_PointSize is in device pixels, so this pass works in device pixels throughout
    gl.uniform4f(r.u.uT, T[0] * dpr, T[1] * dpr, T[2] * dpr, T[3] * dpr); gl.uniform2f(r.u.uRes, canvas.width, canvas.height);
    gl.uniform1f(r.u.uLag, lag); gl.uniform1f(r.u.uMode, mode); gl.uniform1f(r.u.uJit, 0); gl.uniform1i(r.u.uC, 2);
    gl.drawArrays(gl.POINTS, 0, n);
  }
  function again(n, lag, jit) { gl.uniform1f(R.grain.u.uLag, lag); gl.uniform1f(R.grain.u.uJit, jit); gl.drawArrays(gl.POINTS, 0, n); } // the same grains between ticks: a denser stream for free
  const onLost = (e) => { e.preventDefault(); R = null; water.lost(); }, onBack = () => { if (!dead) initGL(); };
  canvas.addEventListener('webglcontextlost', onLost); canvas.addEventListener('webglcontextrestored', onBack);

  // --- Loop
  let raf = 0, last = 0, acc = 0, slow = 0, seen = 0, sharp = 2, before = 0, fixed = false;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const gap = now - last, dt = clamp(gap, 0, 50); last = now; acc += dt;
    while (acc >= 16.6) { acc -= 16.6667; step(); }
    warm += ((over ? 1 : 0) - warm) * (1 - Math.exp(-dt / 420));
    draw(clamp(acc / 16.6667, 0, 1) - 1);
    if (!fixed && gap < 200 && ++seen > 40) { slow += gap; if (seen === 85) { adapt(slow / 45); seen = slow = 0; } }
    if (settle && performance.now() > settle.from && np === 0 && water.drops === 0 && water.energy < 0.05 && aSlide < 0.02 && warm > 0.9) settle.done();
  }
  // A tired iPad gets fewer pixels, not fewer frames. Where that does not help (Low Power Mode is 30 fps), take it back and stop.
  function adapt(avg) {
    if (avg < 24) { before = 0; sharp = quality; return; }
    if (quality > 1.5) { before = before || avg; quality -= 0.25; } else if (before && avg > before * 0.88) { fixed = true; quality = sharp; } else return;   // all the way down before it is judged: a screen counts in whole frames
    resize();
  }
  function run() { if (raf || dead) return; last = performance.now(); raf = requestAnimationFrame(frame); }
  function halt() { cancelAnimationFrame(raf); raf = 0; for (const f of fingers) if (f.id !== null) release(f); hush(); }
  function resize() {
    width = host.clientWidth || 1; height = host.clientHeight || 1; dpr = Math.min(self.devicePixelRatio || 1, quality);
    const w = Math.round(width * dpr), h = Math.round(height * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const side = width < 500 ? 22 : 56, above = 122, below = width < 700 ? 70 : 42;
    S = Math.max(0.2, Math.min((width - 2 * side) / 216, (height - above - below) / (FOOT + 10)));
    footX = width / 2; footY = height - below - Math.max(0, (height - above - below - S * (FOOT + 10)) * 0.42);
    const low = width < 700; pick.style.left = low ? '50%' : 'calc(30px + env(safe-area-inset-left))'; pick.style.transform = low ? 'translateX(-50%)' : ''; pick.style.bottom = low ? '8px' : 'calc(28px + env(safe-area-inset-bottom))';
    pick.style.flexDirection = !low && footX - BASE_HW * S < 190 ? 'column' : 'row';   // upright: clear of the foot, which is for tilting
    transform(); bake(); if (raf) draw(0);
  }

  let settle = null, ending = null;
  function finish() {
    if (ending) return ending;
    over = true; for (const f of fingers) if (f.id !== null) release(f);
    drain = 0;
    snd.bell(snd.note(-3), 0.28); snd.bell(snd.note(2), 0.2, 0, 0.16);
    return (ending = new Promise((ok) => {
      const done = () => { if (!settle) return; clearTimeout(settle.timer); settle = null; hush(); ok(); };
      settle = { from: performance.now() + 1300, timer: setTimeout(done, 2600), done };
    }));
  }
  function save() {
    const g2 = g.slice();                             // grains still in the air are laid to rest in the copy
    for (let n = 0; n < np; n++) { const i = n * STRIDE, x = clamp(P[i] | 0, 1, W - 2); if (P[i + 1] >= PLUG) continue; let y = clamp(P[i + 1] | 0, 0, PLUG - 1); while (y < PLUG - 1 && g2[x * H + y + 1] === 0) y++; while (y >= 0 && g2[x * H + y] !== 0) y--; if (y >= 0) g2[x * H + y] = P[i + 4]; }
    return { v: 1, c: colour, s: pack(g2), m: wet ? 1 : 0, w: water.save() };
  }
  function destroy() {
    if (dead) return;
    halt(); dead = true; settle?.done();
    if (voice) { voice.pour.stop(); voice.slide.stop(); voice.neck.stop(); voice.wash.stop(); voice.land?.stop(); voice = null; }
    canvas.removeEventListener('webglcontextlost', onLost); canvas.removeEventListener('webglcontextrestored', onBack);
    gl?.getExtension('WEBGL_lose_context')?.loseContext(); R = gl = null; canvas.remove(); pick.remove();
  }

  wakeAll(); resize(); initGL();
  return { start: run, pause: halt, resume: run, resize, finish, destroy, save };
}

export default { id: 'sand', name: 'Sand', create };
