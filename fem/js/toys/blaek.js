// Blæk: glowing ink in dark water. A small stable-fluids solver on the GPU.
// World units: the short side of the screen is 1, origin bottom left, y up.
// Dye texels hold OKLab colour premultiplied by density (L*d, a*d, b*d, d), so inks mix
// like pigment: always between the five colours, never to white.

const STEP = 1 / 60, MAX_SPLATS = 320, FLOATS = 16, CREAM = [1, 0.945, 0.886], WARM = [1, 0.74, 0.5];
const TIERS = [
  { dye: 768, sim: 144, iter: 24, dpr: 1.5 },
  { dye: 600, sim: 128, iter: 20, dpr: 1.25 },
  { dye: 448, sim: 112, iter: 14, dpr: 1 },
];
const KIND = { stroke: 0, flower: 1, well: 2 };
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const ease = (x) => x * x * (3 - 2 * x);

function palette(hex) {
  const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = v.map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  const l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0515 * b), m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b), s = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * b);
  return { rgb: v, lab: [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.978 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s] };
}

// ---------------------------------------------------------------- shaders

const HEAD = `#version 300 es
precision highp float; precision highp sampler2D;
`;
const VS = HEAD + `layout(location=0) in vec2 q; out vec2 uv; void main(){ uv=q*.5+.5; gl_Position=vec4(q,0.,1.); }`;
const SPLAT_VS = HEAD + `
layout(location=0) in vec2 q; layout(location=1) in vec4 seg; layout(location=2) in vec4 col; layout(location=3) in vec4 vel; layout(location=4) in vec4 par;
uniform vec2 size; uniform float grow;
out vec2 P; flat out vec4 S, C, V, K;
void main(){
  vec2 d=seg.zw-seg.xy; float l=length(d); vec2 t=l>1e-5?d/l:vec2(1.,0.), n=vec2(-t.y,t.x); float R=par.x*grow;
  P=mix(seg.xy,seg.zw,q.x*.5+.5)+(t*q.x+n*q.y)*R; S=seg; C=col; V=vel; K=par;
  gl_Position=vec4(P/size*2.-1.,0.,1.);
}`;
const SPLAT_FS = HEAD + `
in vec2 P; flat in vec4 S, C, V, K; out vec4 o;
vec2 off(){ vec2 b=S.zw-S.xy, a=P-S.xy; return a-b*clamp(dot(a,b)/max(dot(b,b),1e-10),0.,1.); }
`;
// Strokes carry fine strands across their width; the water then folds them like silk.
const DYE_FS = SPLAT_FS + `
void main(){
  vec2 c=off(); float r=length(c)/K.x, a, lum=1.;
  if(K.y<.5){
    vec2 b=S.zw-S.xy; float l=length(b), s=l>1e-5?dot(P-S.xy,vec2(-b.y,b.x)/l)/K.x*K.w:r;
    float hair=.5+.5*sin(s*17.+K.z)*sin(s*6.3+K.z*.63+1.);
    a=(1.-smoothstep(.1,.58,r))*mix(.12,1.,hair)+.09*pow(1.-min(r,1.),2.); lum=mix(.84,1.08,hair)*(1.+.42*clamp(s,-.6,.6)*K.w);
  } else if(K.y<1.5){
    float w=sqrt(abs(cos(.5*(atan(c.y,c.x)*K.w+K.z)))), q=r/(.74+.26*w);
    a=exp(-pow((q-.58)/(q<.58?.2:.1),2.))*(1.-smoothstep(.9,1.,r))*(.25+.75*w); lum=(.7+.34*w)*(.8+.36*smoothstep(.35,.7,q));
  } else { a=1.-smoothstep(.45,1.,r); }
  a*=C.w; o=vec4(C.x*lum,C.yz*lum*min(lum,1.),1.)*a;
}`;
// A stroke drags the water along. A well lays down the exact outward flow of its source, so ink opens in round rings.
const PUSH_FS = SPLAT_FS + `uniform float cells;
void main(){
  vec2 c=off()/K.x; float q=dot(c,c);
  if(K.y<.5){ float a=exp(-1.3*q)*V.z; o=vec4(V.xy*a,0.,a); }
  else {
    float a=.3*smoothstep(0.,.02,V.w)*exp(-.25*q), w=1.+V.z*(1.6*sqrt(abs(cos(.5*(atan(c.y,c.x)*K.w+K.z))))-1.2);
    o=vec4(c*cells*V.w*K.x*w*(1.-exp(-1.4*q))/(2.8*max(q,1e-3))*a,0.,a);
  }
}`;
const SOURCE_FS = SPLAT_FS + `void main(){ vec2 c=off()/K.x; o=vec4(-V.w*exp(-1.4*dot(c,c)),0.,0.,0.); }`;

const SIM = HEAD + `in vec2 uv; out vec4 o; uniform vec2 px, size; uniform float dt, t;
#define N(s,x,y) texture(s,uv+vec2(x,y)*px)
`;
const CURL = SIM + `uniform sampler2D u; void main(){ o=vec4(.5*(N(u,1,0).y-N(u,-1,0).y-N(u,0,1).x+N(u,0,-1).x),0.,0.,1.); }`;
// Vorticity confinement keeps the curls alive; a faint slow current keeps the water from ever standing still.
const FORCE = SIM + `uniform sampler2D u, w; uniform float curl, mirror;
void main(){
  float c=N(w,0,0).x; vec2 g=vec2(abs(N(w,1,0).x)-abs(N(w,-1,0).x),abs(N(w,0,1).x)-abs(N(w,0,-1).x));
  g/=length(g)+.015; vec2 v=mix(N(u,0,0).xy,.25*(N(u,1,0)+N(u,-1,0)+N(u,0,1)+N(u,0,-1)).xy,.07)+dt*curl*c*vec2(g.y,-g.x);
  vec2 p=uv*size; 
  vec2 cur=vec2(cos(p.y*3.1+t*.21)+.6*cos(p.y*5.7-p.x*2.+t*.13),cos(p.x*2.7-t*.17)+.6*cos(p.x*5.1+p.y*2.-t*.11));
  vec2 m=p-.5*size; float r=length(m); vec2 spin=vec2(-m.y,m.x)*1.6*cos(r*9.-t*.25);
  v+=dt*mix(.013*cur,.022*spin,mirror);
  v*=exp(-dt*(.42+.3*dot(v,v)+mirror*9.*smoothstep(.42,.6,r)));
  o=vec4(v,0.,1.);
}`;
const DIV = SIM + `uniform sampler2D u; void main(){ o=vec4(.5*(N(u,1,0).x-N(u,-1,0).x+N(u,0,1).y-N(u,0,-1).y),0.,0.,1.); }`;
const JACOBI = SIM + `uniform sampler2D p, d; uniform float keep;
void main(){ o=vec4(.25*(keep*(N(p,1,0).x+N(p,-1,0).x+N(p,0,1).x+N(p,0,-1).x)-N(d,0,0).x),0.,0.,1.)*step(px.x,min(uv.x,1.-uv.x))*step(px.y,min(uv.y,1.-uv.y)); }`;
const PROJECT = SIM + `uniform sampler2D u, p;
void main(){
  vec2 v=N(u,0,0).xy-.5*vec2(N(p,1,0).x-N(p,-1,0).x,N(p,0,1).x-N(p,0,-1).x);
  o=vec4(v,0.,1.);
}`;
const DRIFT = SIM + `uniform sampler2D u; void main(){ vec2 v=texture(u,uv).xy; o=vec4(texture(u,uv-dt*v/size).xy,0.,1.); }`;
// Catmull-Rom in five bilinear taps: thin threads of ink stay thin for half a minute.
const CUBIC = `
vec4 cubic(sampler2D s, vec2 uv, vec2 px){
  vec2 p=uv/px, c=floor(p-.5)+.5, f=p-c;
  vec2 w0=f*(-.5+f*(1.-.5*f)), w1=1.+f*f*(-2.5+1.5*f), w2=f*(.5+f*(2.-1.5*f)), w3=f*f*(-.5+.5*f), w=w1+w2;
  vec2 a=(c-1.)*px, b=(c+w2/w)*px, d=(c+2.)*px;
  vec4 r=texture(s,vec2(b.x,a.y))*w.x*w0.y+texture(s,vec2(a.x,b.y))*w0.x*w.y+texture(s,b)*w.x*w.y+texture(s,vec2(d.x,b.y))*w3.x*w.y+texture(s,vec2(b.x,d.y))*w.x*w3.y;
  return r/(w.x*w0.y+w0.x*w.y+w.x*w.y+w3.x*w.y+w.x*w3.y);
}`;
const CARRY = SIM + CUBIC + `uniform sampler2D u, c; uniform float fade, mirror;
void main(){
  vec2 v=texture(u,uv-.5*dt*texture(u,uv).xy/size).xy;
  vec2 q=uv-dt*v/size, e=smoothstep(-px,px,q)*smoothstep(-px,px,1.-q);
  // In the mirror twelve hands paint at once: ink leaves sooner, and soonest outside the round basin.
  float away=mirror*(.07+.8*smoothstep(.46,.64,length((uv-.5)*size)));
  vec4 k=cubic(c,q,px)*fade*exp(-dt*away)*e.x*e.y; k*=max(0.,1.-.0003/max(k.w,1e-4)); float d=clamp(k.w,0.,1.3);
  o=d<.0008?vec4(0.):vec4(clamp(k.xyz,vec3(0.,-.3*d,-.3*d),vec3(d)),d);
}`;
const TURN = HEAD + `in vec2 uv; out vec4 o; uniform sampler2D c; uniform vec4 m; uniform float vec;
void main(){ mat2 M=mat2(m.xy,m.zw); vec2 q=M*(uv-.5)+.5; vec4 k=texture(c,q)*step(0.,min(min(q.x,1.-q.x),min(q.y,1.-q.y)));
  if(vec>.5){ vec2 a=normalize(m.xy), b=normalize(m.zw); k.xy=vec2(dot(k.xy,a),dot(k.xy,b)); } o=k; }`;

// Light: the density is read as a height field, lit from the upper left, with a soft shade behind thick ink.
const SHADE = SIM + `uniform sampler2D c, glow;
vec3 rgb(vec3 k){
  vec3 l=vec3(k.x+.3963*k.y+.2158*k.z,k.x-.1056*k.y-.0639*k.z,k.x-.0895*k.y-1.2915*k.z); l=l*l*l;
  return max(vec3(0.),vec3(4.0767*l.x-3.3077*l.y+.231*l.z,-1.2684*l.x+2.6098*l.y-.3413*l.z,-.0042*l.x-.7034*l.y+1.7076*l.z));
}
void main(){
  vec4 k=N(c,0,0); float d=k.w;
  if(d<.001){ o=vec4(0.); return; }
  const vec2 R=vec2(.75,.6); vec2 g=vec2(dot(N(c,1.5,0).xw-N(c,-1.5,0).xw,R),dot(N(c,0,1.5).xw-N(c,0,-1.5).xw,R));
  vec2 e=vec2(.02)/size; vec2 G=vec2(texture(glow,uv+vec2(e.x,0)).w-texture(glow,uv-vec2(e.x,0)).w,texture(glow,uv+vec2(0,e.y)).w-texture(glow,uv-vec2(0,e.y)).w);
  vec3 n=normalize(vec3(-(g*3.2+G*1.1),1.)), L=normalize(vec3(-.5,.62,.75));
  float lam=max(dot(n,L),0.)/L.z, cov=1.-exp(-2.6*d-3.*d*d);
  float shade=texture(glow,uv+vec2(-.03,.037)/size).w-d;
  float ao=1.-.45*smoothstep(0.,.5,shade);
  vec3 lab=k.xyz/d; float ch=length(lab.yz);
  float deep=mix(.66,1.,smoothstep(.02,.8,d)); lab.yz*=max(ch,.05)/max(ch,.02)*deep*.94; lab.x*=deep;
  float lit=clamp(lam*.9-.1,0.,1.35)*ao; vec3 col=rgb(lab)*mix(vec3(.24,.15,.25),vec3(1.06,.98,.92),lit);
  float sp=pow(max(dot(n,normalize(L+vec3(0,0,1))),0.),40.);
  float flat_=pow(normalize(L+vec3(0,0,1)).z,40.);
  col+=vec3(1.,.87,.74)*max(sp-flat_,0.)*.2*cov;
  o=vec4(col*cov,cov);
}`;
const DOWN = SIM + `uniform sampler2D c;
void main(){ o=.25*(N(c,-1,-1)+N(c,1,-1)+N(c,-1,1)+N(c,1,1)); }`;
const BLUR = SIM + `uniform sampler2D c; uniform vec2 dir;
void main(){ vec2 s=dir*px; o=texture(c,uv)*.196+(texture(c,uv+1.41*s)+texture(c,uv-1.41*s))*.297+(texture(c,uv+3.29*s)+texture(c,uv-3.29*s))*.0945+(texture(c,uv+5.18*s)+texture(c,uv-5.18*s))*.0104; }`;
const ROOM = SIM + CUBIC + `uniform sampler2D c, glow; uniform float fin, twist, seed;
float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
void main(){
  vec2 p=uv*size, m=p-.5*size; float r=length(m), dim=1.;
  vec2 q=uv;
  if(fin>0.){
    float s=mix(1.,.02,fin), a=-twist*pow(fin,1.4)*(1.4+8.*exp(-3.2*r/s));
    m=mat2(cos(a),sin(a),-sin(a),cos(a))*m/s; q=(m+.5*size)/size; dim=(1.-smoothstep(.72,1.,fin));
  }
  vec2 in_=smoothstep(vec2(-.002),vec2(.002+min(.3,fin*1.2)),q)*smoothstep(vec2(-.002),vec2(.002+min(.3,fin*1.2)),1.-q); float inside=in_.x*in_.y*dim;
  vec4 k=max(cubic(c,q,px),0.)*inside, b=texture(glow,q)*inside;
  k=mix(k,b*1.4,.8*smoothstep(.55,.95,fin));
  float fall=texture(glow,q+vec2(-.035,.045)/size).w*inside;
  vec2 f=(uv-vec2(.44,.56)); float halo=exp(-3.4*dot(f,f));
  float water=.5+.25*sin(p.x*3.1+p.y*2.3+t*.16)+.25*sin(p.x*-2.2+p.y*4.1-t*.12);
  vec3 bg=mix(vec3(.0095,.0038,.0078),vec3(.036,.0125,.0275),halo*(.72+.28*water));
  bg*=1.-.55*fall;
  vec3 x=bg*(1.-k.w)+k.rgb+b.rgb*b.rgb*.5+b.rgb*.13;
  x*=1.-.35*smoothstep(.45,1.05,length((uv-.5)*vec2(1.25,1.2)));
  x=x/(1.+.28*max(x.r,max(x.g,x.b)));
  x=mix(12.92*x,1.055*pow(max(x,1e-5),vec3(1./2.4))-.055,step(.0031308,x));
  x+=(h(gl_FragCoord.xy+seed)-.5)*(.012+.022*k.w*(1.-k.w)+.006*k.w);
  o=vec4(x,1.);
}`;
const LIGHT_FS = SPLAT_FS + `void main(){ float r=length(off())/K.x; float core=exp(-pow(r/max(K.z,.001),2.)*3.), f=exp(-r*r*4.5)*(1.-smoothstep(.8,1.,r));
  vec3 x=C.rgb*(f*V.x+core*V.y); o=vec4(x,1.); }`;

// ---------------------------------------------------------------- the GPU engine

function inkEngine(canvas, opts) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const E = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
  const bail = () => { gl.getExtension('WEBGL_lose_context')?.loseContext(); return null; };
  if (!E) return bail();

  const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const program = (fs, vs = VS) => {
    const p = gl.createProgram(), a = shader(gl.VERTEX_SHADER, vs), b = shader(gl.FRAGMENT_SHADER, fs);
    gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p); gl.deleteShader(a); gl.deleteShader(b);
    return { p, u: null };
  };
  const P = {
    curl: program(CURL), force: program(FORCE), div: program(DIV), jacobi: program(JACOBI), project: program(PROJECT), drift: program(DRIFT),
    carry: program(CARRY), turn: program(TURN), shade: program(SHADE), down: program(DOWN), blur: program(BLUR), room: program(ROOM),
    dye: program(DYE_FS, SPLAT_VS), push: program(PUSH_FS, SPLAT_VS), source: program(SOURCE_FS, SPLAT_VS), light: program(LIGHT_FS, SPLAT_VS),
  };
  for (const k in P) {
    const { p } = P[k];
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { opts.onerror?.(k + ': ' + gl.getProgramInfoLog(p)); return bail(); }
    const u = (P[k].u = {}), n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
  }

  const quad = gl.createBuffer(), vao = gl.createVertexArray(), inst = gl.createBuffer(), splatVao = gl.createVertexArray();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  for (const v of [vao, splatVao]) { gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); }
  gl.bindBuffer(gl.ARRAY_BUFFER, inst); gl.bufferData(gl.ARRAY_BUFFER, MAX_SPLATS * FLOATS * 4, gl.DYNAMIC_DRAW);
  for (let i = 1; i < 5; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, FLOATS * 4, (i - 1) * 16); gl.vertexAttribDivisor(i, 1); }
  gl.clearColor(0, 0, 0, 0);

  const target = (w, h, fmt) => {
    const tex = gl.createTexture(), fb = gl.createFramebuffer();
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, fmt, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.clear(gl.COLOR_BUFFER_BIT);
    return { tex, fb, w, h, ok };
  };
  const free = (t) => { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb); };
  const pick = (...f) => f.find((x) => { const t = target(4, 4, x); free(t); return t.ok; });
  const F4 = pick(gl.RGBA16F), F2 = pick(gl.RG16F, gl.RGBA16F), F1 = pick(gl.R16F, gl.RGBA16F);
  if (!F4) return bail();

  let T = null, W = 1, H = 1, size = [1, 1], cur = null, time = 0, frame = 0;
  const use = (prog, out) => {
    cur = prog.u; gl.useProgram(prog.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, out ? out.fb : null); gl.viewport(0, 0, out ? out.w : canvas.width, out ? out.h : canvas.height);
    if (cur.size) gl.uniform2f(cur.size, size[0], size[1]);
  };
  const tex = (name, unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t.tex); gl.uniform1i(cur[name], unit); };
  const px = (t) => gl.uniform2f(cur.px, 1 / t.w, 1 / t.h);
  const num = (name, v) => gl.uniform1f(cur[name], v);
  const fill = () => gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  const splat = (prog, out, n, grow) => { use(prog, out); num('grow', grow); if (cur.cells) num('cells', out.w / size[0]); gl.bindVertexArray(splatVao); gl.enable(gl.BLEND); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.disable(gl.BLEND); gl.bindVertexArray(vao); };
  const upload = (data, n) => { gl.bindBuffer(gl.ARRAY_BUFFER, inst); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, n * FLOATS); };
  const flip = (k) => { const a = T[k]; T[k] = T[k + '2']; T[k + '2'] = a; };

  const carryOver = (from, to, m, vec) => { use(P.turn, to); tex('c', 0, from); gl.uniform4f(cur.m, m[0], m[1], m[2], m[3]); num('vec', vec ? 1 : 0); fill(); };

  return {
    /** turn: quarter turns counter-clockwise that the tablet has made. The ink stays in its tray. */
    resize(w, h, tier, turn) {
      const old = T, short = Math.min(w, h), oldSize = size, d = Math.min(opts.dpr, tier.dpr);
      canvas.width = Math.round(w * d); canvas.height = Math.round(h * d);
      W = w; H = h; size = [w / short, h / short];
      const dim = (n) => [Math.round(size[0] * n), Math.round(size[1] * n)], [dw, dh] = dim(tier.dye), [sw, sh] = dim(tier.sim), [aw, ah] = dim(tier.dye / 3), [gw, gh] = dim(tier.dye / 6);
      T = { iter: tier.iter, dye: target(dw, dh, F4), dye2: target(dw, dh, F4), vel: target(sw, sh, F2), vel2: target(sw, sh, F2), prs: target(sw, sh, F1), prs2: target(sw, sh, F1), div: target(sw, sh, F1), crl: target(sw, sh, F1), lit: target(dw, dh, F4), mid: target(aw, ah, F4), glow: target(gw, gh, F4), glow2: target(gw, gh, F4) };
      if (old) {
        gl.bindVertexArray(vao);
        let m;
        if (turn) { const s = turn > 0 ? 1 : -1, kx = size[1] / oldSize[0], ky = size[0] / oldSize[1]; m = [0, -s * ky, s * kx, 0]; } // columns
        else { const k = Math.min(oldSize[0] / size[0], oldSize[1] / size[1]); m = [k * size[0] / oldSize[0], 0, 0, k * size[1] / oldSize[1]]; }
        carryOver(old.dye, T.dye, m, false); carryOver(old.vel, T.vel, m, true); carryOver(old.glow, T.glow, m, false);
        for (const k in old) if (old[k].tex) free(old[k]);
      }
    },
    step(data, n, mirror, calm) {
      time += STEP; gl.disable(gl.BLEND); gl.bindVertexArray(vao);
      if (n) { upload(data, n); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); splat(P.push, T.vel, n, 4); }
      use(P.curl, T.crl); tex('u', 0, T.vel); px(T.vel); fill();
      use(P.force, T.vel2); tex('u', 0, T.vel); tex('w', 1, T.crl); px(T.vel); num('dt', STEP); num('t', time); num('curl', calm ? 1 : 2.5); num('mirror', mirror ? 1 : 0); fill(); flip('vel');
      use(P.div, T.div); tex('u', 0, T.vel); px(T.vel); fill();
      if (n) { gl.blendFunc(gl.ONE, gl.ONE); splat(P.source, T.div, n, 2.4); }
      use(P.jacobi, T.prs2); px(T.vel); tex('d', 1, T.div);
      for (let i = 0; i < T.iter; i++) { gl.bindFramebuffer(gl.FRAMEBUFFER, T.prs2.fb); num('keep', i ? 1 : 0.85); tex('p', 0, T.prs); fill(); flip('prs'); }
      use(P.project, T.vel2); tex('u', 0, T.vel); tex('p', 1, T.prs); px(T.vel); fill(); flip('vel');
      use(P.carry, T.dye2); tex('u', 0, T.vel); tex('c', 1, T.dye); px(T.dye); num('dt', STEP); num('fade', Math.exp(-STEP * 0.022)); num('mirror', mirror ? 1 : 0); fill(); flip('dye');
      if (n) { gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); splat(P.dye, T.dye, n, 1); }
      use(P.drift, T.vel2); tex('u', 0, T.vel); num('dt', STEP); fill(); flip('vel');
    },
    draw(lights, n, fin, twist) {
      gl.disable(gl.BLEND); gl.bindVertexArray(vao);
      use(P.shade, T.lit); tex('c', 0, T.dye); tex('glow', 1, T.glow); px(T.dye); fill();
      use(P.down, T.mid); tex('c', 0, T.lit); px(T.lit); fill();
      use(P.blur, T.glow2); tex('c', 0, T.mid); px(T.glow); gl.uniform2f(cur.dir, 1, 0); fill();
      use(P.blur, T.glow); tex('c', 0, T.glow2); px(T.glow); gl.uniform2f(cur.dir, 0, 1); fill();
      use(P.blur, T.glow2); tex('c', 0, T.glow); px(T.glow); gl.uniform2f(cur.dir, 1.3, 0); fill();
      use(P.blur, T.glow); tex('c', 0, T.glow2); px(T.glow); gl.uniform2f(cur.dir, 0, 1.3); fill();
      use(P.room, null); tex('c', 0, T.lit); tex('glow', 1, T.glow); px(T.lit); num('t', time); num('fin', fin); num('twist', twist); num('seed', (frame = (frame + 1) % 8) * 17.3); fill();
      if (n) { upload(lights, n); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR); splat(P.light, null, n, 1); }
    },
    dispose() {
      for (const k in T) if (T[k].tex) free(T[k]);
      for (const k in P) gl.deleteProgram(P[k].p);
      for (const b of [quad, inst]) gl.deleteBuffer(b);
      gl.deleteVertexArray(vao); gl.deleteVertexArray(splatVao);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      canvas.width = canvas.height = 1;
    },
  };
}

// ---------------------------------------------------------------- the quiet fallback, canvas 2D

function trailEngine(canvas, opts) {
  const g = canvas.getContext('2d', { alpha: false }), ink = document.createElement('canvas'), ic = ink.getContext('2d'), N = 1400;
  const dots = Array.from({ length: N }, () => ({ x: 0, y: 0, vx: 0, vy: 0, life: 0, k: 0 }));
  let S = 1, W = 1, H = 1, room = null, next = 0, t = 0, ticks = 0;
  const sprite = (rgb, a) => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d'), f = x.createRadialGradient(32, 32, 0, 32, 32, 32), s = rgb.map((v) => Math.round(v * 255)).join();
    f.addColorStop(0, `rgba(${s},${a})`); f.addColorStop(0.5, `rgba(${s},${a * 0.45})`); f.addColorStop(1, `rgba(${s},0)`);
    x.fillStyle = f; x.fillRect(0, 0, 64, 64); return c;
  };
  const threads = opts.inks.map((i) => `rgb(${i.rgb.map((v) => Math.round(v * 255)).join()})`), sprites = opts.inks.map((i) => sprite(i.rgb, 0.4)), lamp = sprite(CREAM, 0.5);
  const inkOf = (a, b) => { let best = 0, d = 9; for (let i = 0; i < opts.inks.length; i++) { const l = opts.inks[i].lab, e = (l[1] - a) ** 2 + (l[2] - b) ** 2; if (e < d) { d = e; best = i; } } return best; };
  const put = (c, im, x, y, r) => c.drawImage(im, (x - r) * S, H - (y + r) * S, 2 * r * S, 2 * r * S);
  return {
    resize(w, h, tier, turn) {
      const was = document.createElement('canvas'), ow = ink.width, oh = ink.height, old = S, oW = W / S, oH = H / S; was.width = ow; was.height = oh; was.getContext('2d').drawImage(ink, 0, 0);
      const d = Math.min(opts.dpr, 1); W = canvas.width = ink.width = Math.round(w * d); H = canvas.height = ink.height = Math.round(h * d); S = Math.min(W, H);
      if (old > 1) {
        ic.save(); ic.translate(W / 2, H / 2); if (turn) ic.rotate(-turn * Math.PI / 2); ic.drawImage(was, -ow / 2, -oh / 2); ic.restore();
        for (const o of dots) { const x = o.x - oW / 2, y = o.y - oH / 2; o.x = W / S / 2 + (turn ? -turn * y : x); o.y = H / S / 2 + (turn ? turn * x : y); }
      }
      room = g.createRadialGradient(W * 0.44, H * 0.44, 0, W * 0.44, H * 0.44, Math.hypot(W, H) * 0.55);
      room.addColorStop(0, '#3a1f31'); room.addColorStop(1, '#1B0E18');
    },
    step(a, n) {
      t += STEP;
      if (++ticks % 8 === 0) { ic.globalCompositeOperation = 'destination-out'; ic.fillStyle = 'rgba(0,0,0,.014)'; ic.fillRect(0, 0, W, H); ic.globalCompositeOperation = 'source-over'; }
      for (let i = 0; i < n; i++) {
        const o = i * FLOATS; if (a[o + 7] < 0.01) continue;
        const k = inkOf(a[o + 5] / a[o + 4], a[o + 6] / a[o + 4]), stroke = a[o + 13] === KIND.stroke, m = stroke ? 3 : a[o + 13] === KIND.flower ? 16 : 4, R = a[o + 12];
        for (let j = 0; j < m; j++) {
          const q = dots[next = (next + 1) % N], w = stroke ? Math.random() * 6.283 : (j / m) * 6.283 + a[o + 14] * 0.3, r = R * (stroke ? 0.5 * Math.random() : 0.5), f = stroke ? 0 : 0.1 * (0.6 + 0.4 * Math.abs(Math.cos(w * 3)));
          q.x = a[o + 2] + Math.cos(w) * r; q.y = a[o + 3] + Math.sin(w) * r; q.vx = a[o + 8] * 0.3 + Math.cos(w) * f; q.vy = a[o + 9] * 0.3 + Math.sin(w) * f; q.life = 1; q.k = k;
        }
        ic.globalAlpha = stroke ? 0.16 : 0.05; put(ic, sprites[k], a[o + 2], a[o + 3], R * 1.3);
      }
      // Fine threads carried by a slow current: they gather into silk by themselves.
      ic.lineWidth = Math.max(0.8, S / 800); ic.globalAlpha = 0.34;
      for (let k = 0; k < opts.inks.length; k++) {
        ic.beginPath();
        for (const q of dots) {
          if (q.k !== k || q.life <= 0) continue;
          ic.moveTo(q.x * S, H - q.y * S);
          q.vx += (Math.cos(q.y * 9 + t * 0.4) * 0.09 - q.vx * 1.1) * STEP; q.vy += (Math.cos(q.x * 9 - t * 0.3) * 0.09 - q.vy * 1.1) * STEP;
          q.x += q.vx * STEP; q.y += q.vy * STEP; q.life -= STEP / 2.6; ic.lineTo(q.x * S, H - q.y * S);
        }
        ic.strokeStyle = threads[k]; ic.stroke();
      }
      ic.globalAlpha = 1;
    },
    draw(a, n, fin, twist) {
      g.globalAlpha = 1; g.fillStyle = room; g.fillRect(0, 0, W, H);
      const s = 1 - 0.98 * fin; g.save(); g.globalAlpha = 1 - ease(clamp((fin - 0.72) / 0.28, 0, 1)); g.translate(W / 2, H / 2); g.rotate(twist * fin * fin * 2.2); g.scale(s, s); g.drawImage(ink, -W / 2, -H / 2); g.restore();
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < n; i++) { const o = i * FLOATS; g.globalAlpha = clamp(a[o + 8] * 0.8 + a[o + 9], 0, 1); put(g, lamp, a[o], a[o + 1], a[o + 12] * (a[o + 9] > 0 ? 0.3 : 0.7)); }
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    },
    dispose() { canvas.width = canvas.height = ink.width = ink.height = 1; },
  };
}

// ---------------------------------------------------------------- the toy

export default {
  id: 'blaek',
  name: 'Blæk',
  create(host, ctx) {
    const snd = ctx.snd, calm = !!ctx.calm, inks = ctx.colors.map(palette);
    const visits = (Number.isInteger(ctx.saved?.visits) && ctx.saved.visits >= 0 ? ctx.saved.visits % 1e6 : 0) + 1, mirror = visits % 2 === 0;
    const a = new Float32Array(MAX_SPLATS * FLOATS), lights = new Float32Array(64 * FLOATS);
    const fingers = [], drops = Array.from({ length: 16 }, () => ({ t: 9, x: 0, y: 0, k: 0, R: 0, n: 6, phase: 0, power: 1 }));
    // The mirror room keeps to three inks at a time, so that the mandala stays one piece.
    // ctx.tier (0..2) pins the quality for tests; without it the toy adapts by itself.
    const order = mirror ? [[4, 0, 1], [3, 2, 4], [0, 4, 3], [2, 1, 3]][(visits / 2) % 4] : [0, 1, 2, 3, 4], ink = (i) => order[i % order.length];
    const opts = { dpr: 1, inks, onerror: ctx.onerror };
    let canvas, engine, gpu, lostTimer = 0, tier = clamp(ctx.tier | 0, 0, 2), W = 0, H = 0, sx = 1, sy = 1, angle = 0, left = 0, top = 0;
    let raf = 0, last = 0, acc = 0, n = 0, nl = 0, clock = 0, idle = 0, touched = false, dead = false, running = false, inkAt = mirror ? 0 : visits * 2, dropAt = 0, ghostInk = 0;
    let fin = -1, finDone = null, finTimer = 0, finNote = 0, pad = null, water = null, loud = 0, tone = 0, soundTick = 0, lastGlass = 0;
    let slow = 16, slowFrames = 0, slowBefore = 0;
    const ghost = finger(-1, 0, 0);

    function finger(id, x, y) { return { id, x, y, tx: x, ty: y, vx: 0, vy: 0, hx: 0, hy: 0, speed: 0, age: 0, still: 0, well: 0, moved: 0, k: 0, phase: Math.random() * 6, glow: 0, amount: 1, drop: null }; }

    // ---- splats. Every one is repeated round the centre when the room is a mirror.
    function put(x0, y0, x1, y1, lab, lum, amount, vx, vy, push, source, R, kind, phase, petals) {
      const copies = mirror ? 12 : 1, cx = sx / 2, cy = sy / 2;
      for (let i = 0; i < copies; i++) {
        if (n >= MAX_SPLATS) return;
        const flip = i & 1 ? -1 : 1, w = (i >> 1) * (Math.PI / 3), c = Math.cos(w), s = Math.sin(w), o = n++ * FLOATS;
        if (copies === 1) { a[o] = x0; a[o + 1] = y0; a[o + 2] = x1; a[o + 3] = y1; a[o + 8] = vx; a[o + 9] = vy; }
        else {
          const ax = x0 - cx, ay = (y0 - cy) * flip, bx = x1 - cx, by = (y1 - cy) * flip, wy = vy * flip;
          a[o] = cx + c * ax - s * ay; a[o + 1] = cy + s * ax + c * ay; a[o + 2] = cx + c * bx - s * by; a[o + 3] = cy + s * bx + c * by;
          a[o + 8] = c * vx - s * wy; a[o + 9] = s * vx + c * wy;
        }
        a[o + 4] = lab[0] * lum; a[o + 5] = lab[1] * lum * Math.min(1, lum); a[o + 6] = lab[2] * lum * Math.min(1, lum); a[o + 7] = amount;
        a[o + 10] = push; a[o + 11] = source; a[o + 12] = R; a[o + 13] = kind;
        a[o + 14] = kind === KIND.stroke ? phase : flip * phase - petals * w; a[o + 15] = kind === KIND.stroke ? flip : petals;
      }
    }

    function drop(x, y, k, power) { // returns the drop, so that a stroke can take over from it
      const d = drops[dropAt = (dropAt + 1) % drops.length];
      d.t = 0; d.x = x; d.y = y; d.k = k; d.power = power; d.n = 6 + Math.floor(Math.random() * 3); d.phase = Math.random() * 6.28; d.R = (mirror ? 0.044 : 0.075) * (0.8 + 0.3 * power);
      if (mirror) {
        // Near a mirror line the flower settles on it, so that it meets its own reflection petal for petal.
        const ax = x - sx / 2, ay = y - sy / 2, rad = Math.hypot(ax, ay), w = Math.round(Math.atan2(ay, ax) / (Math.PI / 6)) * (Math.PI / 6);
        const off = Math.abs(Math.sin(Math.atan2(ay, ax) - w)) * rad;
        d.n = 6; d.phase = -6 * w;
        if (off < d.R * 0.7) { const at = rad < d.R * 0.7 ? 0 : rad; d.x = sx / 2 + Math.cos(w) * at; d.y = sy / 2 + Math.sin(w) * at; }
      }
      return d;
    }

    function stepDrops() {
      for (const d of drops) {
        if (d.t > 0.7) continue;
        const f = 1 - d.t / 0.7, lab = inks[d.k].lab;
        // A ring of ink first, then the water opens it from within.
        const bloom = d.t < 0.045 ? 0 : d.t > 0.16 && d.t < 0.2 ? 1 : d.t > 0.34 && d.t < 0.38 ? 2 : -1;
        put(d.x, d.y, d.x, d.y, lab, 1.06 - 0.14 * bloom, bloom < 0 ? 0 : 0.42 * d.power, 0, 0, 0.5, (mirror ? 0.08 : 0.11) * f * f * d.power, d.R * (1 - 0.1 * bloom), KIND.flower, d.phase + bloom * 1.6, d.n);
        d.t += STEP;
      }
    }

    function stepFinger(f) {
      const scale = mirror ? 0.5 : 1, ox = f.x, oy = f.y;
      f.age += STEP;
      f.x += (f.tx - f.x) * 0.62; f.y += (f.ty - f.y) * 0.62;
      const dx = f.x - ox, dy = f.y - oy, dist = Math.hypot(dx, dy), v = dist / STEP;
      f.speed += (v - f.speed) * 0.25; f.moved += dist;
      const cap = v > 2.4 ? 2.4 / v : 1; f.vx = dx / STEP * cap; f.vy = dy / STEP * cap;
      const lab = inks[f.k].lab;
      if (f.speed > 0.05) {
        f.still = 0; f.well *= 0.9; if (f.drop) { if (f.drop.t < 0.3) f.drop.t = 9; f.drop = null; }
        const R = scale * (0.11 - 0.035 * clamp(f.speed / 1.6, 0, 1)) * (0.75 + 0.25 * Math.min(1, f.age * 4));
        put(ox, oy, f.x, f.y, lab, 1, 0.24 * f.amount, f.vx * 0.8, f.vy * 0.8, 0.22, 0, R, KIND.stroke, f.phase + f.moved * 2.2, 1);
        turnNote(f);
      } else if ((f.still += STEP) > 0.42) {
        // Holding still: the ink wells up in rings, like the rings of an agate.
        f.well = Math.min(1, f.well + STEP / 1.2);
        const ring = Math.sin((f.still - 0.42) * 9.5 + 1), R = scale * (0.03 + 0.016 * f.well);
        put(f.x, f.y, f.x, f.y, lab, 0.86 + 0.2 * ring, (0.12 + 0.2 * f.well) * f.amount, 0, 0, 0.1, (0.014 + 0.034 * f.well) * f.amount, R, KIND.well, f.still * 0.5 + f.phase, 7);
      }
    }

    // ---- sound
    function glass(x, y, vel) {
      if (clock - lastGlass < 0.09) return;
      lastGlass = clock; snd.glass(snd.note(Math.round(clamp(y / sy, 0, 1) * 9) - 3), vel, (x / sx) * 1.4 - 0.7);
    }
    let lastDrop = 0;
    function turnNote(f) {
      if (f === ghost) return;
      const l = Math.hypot(f.vx, f.vy); if (l < 0.25) return;
      const ux = f.vx / l, uy = f.vy / l;
      if (f.hx * ux + f.hy * uy < 0.25 && clock - lastGlass > 0.16) { if (f.hx || f.hy) glass(f.x, f.y, 0.4 + 0.35 * Math.min(1, l / 2)); f.hx = ux; f.hy = uy; }
      f.hx += (ux - f.hx) * 0.09; f.hy += (uy - f.hy) * 0.09;
    }
    function voices() {
      if (pad || !snd.raw()) return;
      pad = snd.pad([snd.note(-10), snd.note(-5), snd.note(-3), snd.note(-2), snd.note(0)]); water = snd.hiss({ type: 'bandpass', freq: 600, q: 0.9 });
    }
    function sound() {
      let level = 0, bright = 0;
      for (const f of fingers) { const s = Math.min(1, f.speed / 1.8); level += 0.1 + 0.75 * Math.sqrt(s) + 0.22 * f.well; bright = Math.max(bright, 0.08 + 0.8 * s); }
      if (fin >= 0) { level = 0.5 * (1 - fin); bright = 0.35 * (1 - fin); }
      loud += (Math.min(1, level) - loud) * 0.12; tone += (bright - tone) * 0.1;
      if (++soundTick % 3) return;
      pad?.set(loud, tone); water?.set(loud * 0.7 * (0.35 + tone), 420 + tone * 1500);
      // A hand through water leaves drops behind.
      if (tone > 0.22 && fingers.length && clock - lastDrop > 0.16 && Math.random() < 0.12 + tone * 0.2) { lastDrop = clock; snd.bloop(snd.note(-4 + Math.floor(Math.random() * 8)), 0.16 + tone * 0.22, Math.random() * 1.2 - 0.6); }
    }

    // ---- lights: a small lamp under each finger, and the pearl
    function light(x, y, rgb, R, halo, core, coreSize) {
      if (nl >= 64) return;
      const o = nl++ * FLOATS; lights[o] = lights[o + 2] = x; lights[o + 1] = lights[o + 3] = y; lights[o + 4] = rgb[0]; lights[o + 5] = rgb[1]; lights[o + 6] = rgb[2]; lights[o + 7] = 1;
      lights[o + 8] = halo; lights[o + 9] = core; lights[o + 12] = R; lights[o + 13] = 0; lights[o + 14] = coreSize;
    }

    function pearl(R, halo, core) { light(sx / 2, sy / 2, WARM, R, halo, 0, 0.1); light(sx / 2, sy / 2, CREAM, 0.06, core * 0.3, core, 0.32); }

    function step() {
      clock += STEP; n = 0;
      if (fin < 0) {
        for (const f of fingers) stepFinger(f);
        if (!touched) demo();
      }
      stepDrops();
      engine.step(a, n, mirror, calm);
    }

    // Before the first touch: a pearl opens into one small flower, and later a faint hand shows the way.
    function demo() {
      if (idle < 0.5 && idle + STEP >= 0.5) drop(sx / 2 + (mirror ? sy * 0.13 : 0), sy / 2, ink(inkAt), 0.9);
      idle += STEP;
      const t = (idle - 2.5) % 7.5; if (idle < 2.5) return;
      const u = t / 3.4; if (u > 1) { ghost.age = 0; return; }
      const w = ease(u) * 6.283, x = sx * (0.5 + 0.24 * Math.sin(w * 0.5 - 1.571)), y = sy * 0.48 + 0.17 * Math.sin(w * 1.5);
      if (ghost.age === 0) { ghost.x = x; ghost.y = y; ghost.speed = 0; ghost.k = ink(++ghostInk); }
      ghost.tx = x; ghost.ty = y; ghost.amount = 0.28 * Math.sin(Math.PI * u) ** 0.5; stepFinger(ghost);
    }

    function draw() {
      nl = 0;
      for (const f of fingers) { f.glow += (1 - f.glow) * 0.2; light(f.x, f.y, inks[f.k].rgb, 0.2 + 0.05 * f.well, 0.2 * f.glow, 0, 0.1); light(f.x, f.y, CREAM, 0.09, 0.1 * f.glow, 0, 0.1); }
      if (!touched && fin < 0 && idle < 1.2) { const b = Math.sin(Math.PI * clamp(idle / 1.2, 0, 1)); pearl(0.16, 0.18 * b, 0.6 * b); }
      let warp = 0;
      if (fin >= 0) {
        warp = ease(clamp(fin / 0.8, 0, 1));
        const b = Math.sin(Math.PI * clamp((fin - 0.45) / 0.55, 0, 1)), c = b * b * (3 - 2 * b);
        pearl(0.36, 0.26 * c, 0.95 * c);
      }
      engine.draw(lights, nl, warp, calm ? 0.25 : 1);
    }

    function loop(now) {
      if (!running) return;
      raf = requestAnimationFrame(loop);
      let dt = last ? now - last : 16.7; last = now;
      adapt(dt);
      if (fin >= 0) finishing(Math.min(dt, 400) / 1000); // real time: the ending may not drag on a slow machine
      dt = Math.min(dt, 50); if (Math.abs(dt - 16.67) < 3) dt = 16.67;
      if (!running || !engine || !W) return;
      acc = Math.min(acc + dt / 1000, 2.5 * STEP);
      let did = false;
      while (acc >= STEP * 0.99) { step(); acc -= STEP; did = true; }
      if (did) { sound(); draw(); }
    }

    // If the GPU cannot keep up, paint on a coarser grid. Stops when it no longer helps (Low Power Mode is 30 fps).
    function adapt(dt) {
      if (ctx.tier !== undefined || !gpu || dt > 200 || fin >= 0) return;
      slow += (dt - slow) * 0.04;
      if (++slowFrames < 110 || slow < 21 || tier >= 2) return;
      if (slowBefore && slow > slowBefore * 0.88) return;
      slowBefore = slow; slowFrames = 0; tier++; engine.resize(W, H, TIERS[tier], 0);
    }

    // ---- pointers
    const toX = (e) => ((e.clientX - left) / W) * sx, toY = (e) => (1 - (e.clientY - top) / H) * sy;
    const find = (id) => { for (let i = 0; i < fingers.length; i++) if (fingers[i].id === id) return i; return -1; };
    function onDown(e) {
      e.preventDefault(); if (fin >= 0 || !running || fingers.length >= 10 || find(e.pointerId) >= 0) return;
      try { canvas.setPointerCapture(e.pointerId); } catch {}
      voices(); touched = true;
      const f = finger(e.pointerId, toX(e), toY(e)); f.k = ink(inkAt++); fingers.push(f);
      f.drop = drop(f.x, f.y, f.k, 1); f.glow = 0.7; lastGlass = 0; glass(f.x, f.y, 0.34);
    }
    function onMove(e) { const i = find(e.pointerId); if (i < 0) return; fingers[i].tx = toX(e); fingers[i].ty = toY(e); }
    function onUp(e) {
      const i = find(e.pointerId); if (i < 0) return;
      fingers.splice(i, 1);
    }
    const onLost = (e) => {
      e.preventDefault(); engine = null;
      lostTimer = setTimeout(() => { if (!dead) mount(false); }, 1500);
    };
    const onRestored = () => { clearTimeout(lostTimer); if (!dead) mount(true); };

    const handlers = [['pointerdown', onDown], ['pointermove', onMove], ['pointerup', onUp], ['pointercancel', onUp], ['lostpointercapture', onUp], ['webglcontextlost', onLost], ['webglcontextrestored', onRestored], ['touchstart', (e) => e.preventDefault()]];
    function unmount() { if (!canvas) return; for (const [k, h] of handlers) canvas.removeEventListener(k, h); canvas.remove(); canvas = null; }
    function fresh() {
      unmount(); canvas = document.createElement('canvas');
      canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none';
      for (const [k, h] of handlers) canvas.addEventListener(k, h, { passive: false });
      host.appendChild(canvas);
    }
    function mount(useGpu) {
      if (!useGpu || !canvas) fresh();
      engine = null; gpu = false;
      if (useGpu) { try { engine = inkEngine(canvas, opts); gpu = !!engine; } catch { engine = null; } if (!engine) fresh(); }
      if (!engine) engine = trailEngine(canvas, opts);
      W = 0; layout();
    }

    function layout() {
      const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
      const r = host.getBoundingClientRect(); left = r.left; top = r.top;
      const now = screen.orientation?.angle ?? self.orientation ?? 0;
      if (w === W && h === H) { angle = now; return; }
      let turn = 0;
      if (W && (W > H) !== (w > h)) turn = ((now - angle + 540) % 360) - 180 < 0 ? -1 : 1;
      angle = now; W = w; H = h; opts.dpr = Math.min(2, self.devicePixelRatio || 1);
      const s = Math.min(w, h), ox = sx, oy = sy; sx = w / s; sy = h / s;
      engine?.resize(w, h, TIERS[tier], turn);
      const move = (o) => { const x = o.x - ox / 2, y = o.y - oy / 2; o.x = sx / 2 + (turn ? -turn * y : x); o.y = sy / 2 + (turn ? turn * x : y); };
      drops.forEach(move); for (const f of fingers) { move(f); f.tx = f.x; f.ty = f.y; }
      ghost.age = 0;
      if (running && engine) draw();
    }

    function finishing(dt) {
      const was = fin; fin = Math.min(1, fin + dt / 2.3);
      for (const [at, k] of [[0.02, 4], [0.2, 2], [0.38, 1]]) if (was < at && fin >= at) snd.glass(snd.note(k), 0.22, 0);
      if (was < 0.62 && fin >= 0.62) snd.bell(snd.note(0), 0.4);
      if (fin >= 1) { if (engine) draw(); halt(); settle(); }
    }
    function settle() { clearTimeout(finTimer); if (finDone) { pad?.set(0, 0); water?.set(0); finDone(); finDone = null; } }
    function halt() { running = false; cancelAnimationFrame(raf); }
    function go() { if (running || dead || (fin >= 1)) return; running = true; last = 0; acc = 0; raf = requestAnimationFrame(loop); }

    mount(true);
    let finished = null;
    return {
      start: go,
      pause() { halt(); fingers.length = 0; loud = tone = 0; pad?.set(0, 0); water?.set(0); },
      resume: go,
      resize: layout,
      finish() {
        return (finished ??= new Promise((ok) => {
          finDone = ok; fingers.length = 0; finTimer = setTimeout(() => { fin = 1; if (running && engine) draw(); halt(); settle(); }, 2900);
          fin = 0; if (!running) { fin = 1; settle(); }
        }));
      },
      save: () => ({ visits, mirror }),
      destroy() {
        if (dead) return; dead = true; halt(); clearTimeout(lostTimer); settle(); clearTimeout(finTimer); pad?.stop(); water?.stop();
        const e = engine; engine = null; fingers.length = 0;
        unmount(); try { e?.dispose(); } catch {}
      },
    };
  },
};
