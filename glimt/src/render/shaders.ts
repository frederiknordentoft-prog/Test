// GLSL ES 3.00 shaders for the Glimt renderer.

const H = `#version 300 es
precision highp float;
`;

export const NOISE = `
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec2 h22(vec2 p){ float n = h21(p); return vec2(n, h21(p + n + 17.17)); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), u.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++){ s += a * vnoise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= .5; } return s; }
float fbm3(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 3; i++){ s += a * vnoise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= .5; } return s; }
float ridge(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 4; i++){ float n = 1. - abs(vnoise(p) * 2. - 1.); s += a * n * n; p = p * 2.1 + 3.1; a *= .5; } return s; }
vec3 voro(vec2 p){
  vec2 i = floor(p), f = fract(p); float d1 = 8., d2 = 8., id = 0.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){
    vec2 g = vec2(x, y); vec2 r = g + h22(i + g) - f; float d = dot(r, r);
    if (d < d1){ d2 = d1; d1 = d; id = h21(i + g); } else if (d < d2) d2 = d;
  }
  return vec3(sqrt(d1), id, sqrt(d2) - sqrt(d1));
}
`;

// ---------- vertex shaders ----------
export const VS_FULL = `${H}
out vec2 vUv;
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); vUv = p; gl_Position = vec4(p * 2. - 1., 0., 1.); }
`;

const CAM = `
uniform vec4 uCam; // cam x, cam y (world, top-left of view), 2*scale/viewW, 2*scale/viewH
vec4 toClip(vec2 w){ vec2 c = (w - uCam.xy) * uCam.zw; return vec4(c.x - 1., 1. - c.y, 0., 1.); }
`;

export const VS_RECT = `${H}${CAM}
layout(location=0) in vec2 aQ;
layout(location=1) in vec4 aRect;
layout(location=2) in vec4 aP;
out vec2 vW; out vec2 vL; out vec4 vP;
void main(){ vW = aRect.xy + aQ * aRect.zw; vL = aQ; vP = aP; gl_Position = toClip(vW); }
`;

export const VS_SPRITE = `${H}${CAM}
layout(location=0) in vec2 aQ;
layout(location=1) in vec4 aA; // foot x, foot y, frame, flip
layout(location=2) in vec4 aB; // tint rgb, alpha
layout(location=3) in vec2 aS; // scale, glow
uniform vec2 uCell; uniform vec2 uAnchor; uniform vec2 uGrid;
out vec2 vUv; out vec4 vT; out float vG;
void main(){
  vec2 local = (aQ * uCell - uAnchor) * aS.x; local.x *= aA.w;
  float col = mod(aA.z, uGrid.x), row = floor(aA.z / uGrid.x);
  vUv = (vec2(col, row) + aQ) / uGrid;
  vT = aB; vG = aS.y;
  gl_Position = toClip(aA.xy + local);
}
`;

export const VS_POINT = `${H}${CAM}
layout(location=0) in vec2 aQ;
layout(location=1) in vec3 aA; // x, y, radius
layout(location=2) in vec4 aC; // colour (premultiplied; a=0 means additive)
out vec2 vQ; out vec4 vC;
void main(){ vQ = aQ * 2. - 1.; vC = aC; gl_Position = toClip(aA.xy + vQ * aA.z); }
`;

export const VS_FX = `${H}${CAM}
layout(location=0) in vec2 aQ;
layout(location=1) in vec4 aA; // x, y, size, type
layout(location=2) in vec4 aP; // params
layout(location=3) in vec4 aC; // colour
out vec2 vQ; out vec4 vP; out vec4 vC; flat out int vType;
void main(){ vQ = aQ * 2. - 1.; vP = aP; vC = aC; vType = int(aA.w + .5); gl_Position = toClip(aA.xy + vQ * aA.z); }
`;

// ---------- fragment shaders ----------
export const FS_LIGHT = `${H}
in vec2 vQ; in vec4 vC; out vec4 o;
void main(){ float d = dot(vQ, vQ); if (d > 1.) discard; float f = 1. - d; f *= f; o = vec4(vC.rgb * f * vC.a, 1.); }
`;

export const FS_POINT = `${H}
in vec2 vQ; in vec4 vC; out vec4 o;
void main(){ float d = length(vQ); if (d > 1.) discard; float a = 1. - smoothstep(0.15, 1., d); o = vC * a; }
`;

export const FS_BAKE = `${H}${NOISE}
in vec2 vUv; out vec4 o;
uniform vec2 uSize; uniform float uSeed;
uniform vec3 uA, uB, uC, uVein; uniform float uVeinAmt; uniform int uWorld;
void main(){
  vec2 p = vUv * uSize + uSeed * 37.;
  float warp = fbm(p * .018);
  float n = fbm(p * .045 + warp * 2.);
  // sediment bands, warped
  float b = sin((p.y + warp * 70. + n * 18.) * .11) * .5 + .5;
  vec3 col = mix(uA, uB, smoothstep(.15, .85, n));
  col = mix(col, uC, smoothstep(.62, .95, b) * .55);
  // pebbles
  vec3 v = voro(p * .16);
  float peb = smoothstep(.32, .1, v.x) * step(.55, v.y);
  col = mix(col, uC * (0.8 + v.y * .5), peb * .55);
  col *= .86 + .24 * vnoise(p * .22);
  // cracks
  float cr = smoothstep(.06, .0, v.z * (0.6 + fbm3(p * .05)));
  col *= 1. - cr * .35;
  float emis = 0.;
  if (uVeinAmt > 0.) {
    float r = ridge(p * .02 + vec2(warp * 3., 0.));
    float vein = smoothstep(.86, .97, r) * smoothstep(.35, .75, fbm3(p * .012 + 7.));
    emis = vein * uVeinAmt;
    col = mix(col, uVein * .6, vein * .6);
    // sparse glowing specks
    vec3 s = voro(p * .09 + 3.);
    emis += smoothstep(.08, .0, s.x) * step(.93, s.y) * .9;
  }
  o = vec4(col, clamp(emis, 0., 1.));
}
`;

export const FS_TERRAIN = `${H}${NOISE}
in vec2 vW; out vec4 o;
uniform sampler2D uMask; uniform sampler2D uAlb; uniform sampler2D uLight;
uniform vec2 uSize; uniform vec2 uRes; uniform float uTime;
uniform vec3 uAmb, uRim, uSteelA, uSteelB, uSteelEdge, uBrick, uVein;
float cov(vec2 w){ return texture(uMask, w / uSize).r; }
const vec2 D[8] = vec2[8](vec2(1,0), vec2(.707,.707), vec2(0,1), vec2(-.707,.707), vec2(-1,0), vec2(-.707,-.707), vec2(0,-1), vec2(.707,-.707));
void main(){
  float c = cov(vW);
  float a = smoothstep(.28, .62, c);
  if (a < .004) discard;
  vec2 cell = clamp(floor(vW), vec2(0.), uSize - 1.);
  float mat = texelFetch(uMask, ivec2(cell), 0).g * 255.;
  if (mat < .5) {
    // anti-aliased fringe on an air pixel: take the material of a solid neighbour
    for (int i = 0; i < 8; i += 2) { float m = texelFetch(uMask, ivec2(clamp(cell + D[i], vec2(0.), uSize - 1.)), 0).g * 255.; mat = max(mat, m); }
  }
  float e = 1.6;
  vec2 g = vec2(cov(vW + vec2(e, 0.)) - cov(vW - vec2(e, 0.)), cov(vW + vec2(0., e)) - cov(vW - vec2(0., e)));
  float d1 = 0., d2 = 0.;
  for (int i = 0; i < 8; i++) { d1 += cov(vW + D[i] * 4.); d2 += cov(vW + D[i] * 10.); }
  d1 *= .125; d2 *= .125;
  float inner = clamp(d1 * .45 + d2 * .55, 0., 1.);
  float edge = 1. - smoothstep(.6, .97, inner);
  float top = clamp(g.y * 1.6, 0., 1.) * (1. - smoothstep(.62, .9, d1));
  vec3 L = texture(uLight, gl_FragCoord.xy / uRes).rgb;
  vec3 col; vec3 emis = vec3(0.);
  float spec = 0.;
  if (mat > 2.5) {
    // light-bricks laid by glimt: warm stone with glowing seams
    vec2 bp = vW / vec2(6., 2.);
    bp.x += floor(bp.y) * .5;
    vec2 f = fract(bp);
    float seam = 1. - smoothstep(.0, .14, min(min(f.x, 1. - f.x) * 3., min(f.y, 1. - f.y)));
    col = mix(uBrick * .55, uBrick * .9, vnoise(floor(bp) * 7.));
    emis = uBrick * (.35 + seam * 1.1) * (.8 + .2 * sin(uTime * 2. + vW.x * .2));
  } else if (mat > 1.5) {
    // bedrock: dark faceted crystal
    vec3 v = voro(vW * .07);
    col = mix(uSteelA, uSteelB, v.y * .8 + .2 * vnoise(vW * .3));
    float facet = smoothstep(.06, .0, v.z);
    emis = uSteelEdge * facet * .35;
    spec = pow(clamp(dot(normalize(vec2(.6, -.8)), normalize(vec2(v.y - .5, v.y * .7 - .2) + 1e-3)), 0., 1.), 6.) * .25;
  } else {
    vec4 al = texture(uAlb, vW / uSize);
    col = al.rgb;
    emis = uVein * al.a * (1.2 + .5 * sin(uTime * 1.3 + vW.x * .05 + vW.y * .07));
  }
  float ao = mix(1., .38, smoothstep(.55, 1., inner));
  vec3 lit = col * (uAmb * ao + L * (.55 + .9 * edge));
  lit += uRim * top * (.32 + 1.1 * dot(L, vec3(.33)));
  lit += uRim * edge * .05;
  lit += (spec + .0) * (L + uAmb * .3);
  lit += emis;
  // darker, hazier deep interior so walkable edges read first
  lit = mix(lit, lit * .55, smoothstep(.8, 1., d2));
  o = vec4(lit * a, a);
}
`;

export const FS_BG = `${H}${NOISE}
in vec2 vUv; out vec4 o;
uniform vec2 uRes; uniform vec2 uCamPos; uniform float uScale; uniform vec2 uSize; uniform float uTime;
uniform vec3 uTop, uBot, uFar, uFog, uMote, uTimber;
uniform float uTimberAmt; // 0: no mine timber
uniform sampler2D uLight;
float ceil0(float x, float seed){ return 40. + 70. * fbm3(vec2(x * .012, seed)) + 60. * pow(vnoise(vec2(x * .05, seed + 3.)), 4.); }
float floor0(float x, float seed){ return uSize.y - 30. - 80. * fbm3(vec2(x * .01, seed + 9.)) - 55. * pow(vnoise(vec2(x * .045, seed + 5.)), 5.); }
float layer(vec2 w, float k, float seed){
  // stalactites from the ceiling and stalagmites from the floor, as a silhouette mask
  float x = w.x;
  float top = ceil0(x, seed);
  float bot = floor0(x, seed);
  float m = smoothstep(top + 3., top - 3., w.y) + smoothstep(bot - 3., bot + 3., w.y);
  return clamp(m, 0., 1.);
}
// Mine timber sets (two posts under a cap beam) standing on a parallax layer's floor; some sets are missing.
// Under a low roof the cap props the roof; in a tall hall the set stands free at a man-made height, so no post
// ever runs on through open air or down past the floor.
float timber(vec2 w, float seed){
  const float P = 190.;
  float c = floor(w.x / P);
  float fx = w.x - c * P;
  if (h21(vec2(c, seed)) < .3) return 0.;
  float span = 64. + 34. * h21(vec2(c, seed + 1.));
  float x0 = 24. + 40. * h21(vec2(c, seed + 2.));
  float pw = 7.;
  if (fx < x0 - 10. || fx > x0 + span + pw + 10.) return 0.;
  float xm = c * P + x0 + span * .5;
  float cap = max(ceil0(xm, seed) + 10., floor0(xm, seed) - 88. - 30. * h21(vec2(c, seed + 4.)));
  float px = fx < x0 + span * .5 ? x0 : x0 + span; // the post nearer this pixel stands on its own floor
  float sill = floor0(c * P + px + pw * .5, seed) + 5.;
  float post = smoothstep(x0 - .8, x0 + .8, fx) * smoothstep(x0 + pw + .8, x0 + pw - .8, fx)
             + smoothstep(x0 + span - .8, x0 + span + .8, fx) * smoothstep(x0 + span + pw + .8, x0 + span + pw - .8, fx);
  post *= smoothstep(cap - 1., cap + 1., w.y) * smoothstep(sill + 1., sill - 1., w.y);
  float beam = smoothstep(x0 - 9., x0 - 7., fx) * smoothstep(x0 + span + pw + 9., x0 + span + pw + 7., fx)
             * smoothstep(cap - 1., cap + 1., w.y) * smoothstep(cap + 9., cap + 7., w.y);
  return clamp(post + beam, 0., 1.);
}
void main(){
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 w = uCamPos + px / uScale;
  float t = clamp(w.y / uSize.y, 0., 1.);
  vec3 col = mix(uTop, uBot, t);
  // glow of the scene's lights in the air (cheap scattering)
  vec3 L = texture(uLight, gl_FragCoord.xy / uRes).rgb;
  col += L * .1;
  for (int i = 0; i < 3; i++) {
    float k = .35 + .2 * float(i);
    vec2 lw = vec2(uCamPos.x * k + px.x / uScale, w.y) + vec2(float(i) * 311., 0.);
    vec2 lp = lw * (1.25 - float(i) * .12);
    float m = layer(lp, k, float(i) * 13.1);
    vec3 lc = mix(uFog, uFar, .4 + .3 * float(i)) * (.5 + .25 * float(i));
    lc *= .8 + .3 * fbm3(lw * .04);
    if (uTimberAmt > 0. && i > 0) {
      // timber sits behind its layer's rock, hazed by distance
      float tm = timber(lp, float(i) * 13.1);
      vec3 tc = mix(uTimber, lc, .55 - .2 * float(i)) + L * .04;
      col = mix(col, tc, tm * uTimberAmt * (.5 + .2 * float(i)));
    }
    col = mix(col, lc + L * .05, m * (.55 + .15 * float(i)));
  }
  // drifting motes
  vec2 mp = (uCamPos * .6 + px / uScale) * .08 + vec2(uTime * .05, -uTime * .08);
  vec2 cell = floor(mp); vec2 f = fract(mp) - .5;
  vec2 off = (h22(cell) - .5) * .7;
  float tw = .5 + .5 * sin(uTime * (1. + h21(cell) * 2.) + h21(cell + 4.) * 6.28);
  float mote = smoothstep(.06, .0, length(f - off)) * step(.6, h21(cell + 9.)) * tw;
  col += uMote * mote * .45;
  // gentle vertical haze
  col += uFog * .06 * (1. - t);
  o = vec4(col, 1.);
}
`;

export const FS_HAZARD = `${H}${NOISE}
in vec2 vW; in vec2 vL; in vec4 vP; out vec4 o;
uniform float uTime;
void main(){
  float kind = vP.x; // 1 = lava, 0 = water
  float y = vL.y; // 0 at surface
  float surf = 2.5 * sin(vW.x * .12 + uTime * 1.6) + 1.6 * sin(vW.x * .27 - uTime * 2.3);
  float yy = vW.y - (vP.y + surf * (1. - y) * .4);
  if (yy < 0.) discard;
  if (kind > .5) {
    // dark crust drifting over molten rock; light comes from the cracks and the surface line
    vec2 p = vW * .05 + vec2(uTime * .06, uTime * .02);
    float n = fbm(p + fbm(p * 1.7 - uTime * .04));
    float cr = ridge(vW * .035 + vec2(n * 1.4, uTime * .05));
    float crack = smoothstep(.78, .96, cr);
    vec3 col = mix(vec3(.10, .018, .008), vec3(.75, .12, .02), smoothstep(.38, .7, n));
    col += vec3(2.4, .62, .1) * crack * (.75 + .25 * sin(uTime * 2.2 + vW.x * .2));
    col += vec3(2.6, 1.05, .25) * smoothstep(4., 0., yy) * (.75 + .25 * sin(uTime * 3. + vW.x * .3));
    col *= 1. - smoothstep(8., 48., yy) * .6;
    o = vec4(col, 1.);
  } else {
    vec2 p = vW * .06 + vec2(uTime * .05, 0.);
    float c = ridge(p + vnoise(p * 2. + uTime * .2));
    vec3 col = mix(vec3(.02, .07, .12), vec3(.05, .25, .35), smoothstep(0., 40., 40. - yy));
    col += vec3(.3, .8, 1.) * pow(c, 6.) * .5;
    col += vec3(.6, .95, 1.) * smoothstep(2.5, 0., yy) * .9;
    o = vec4(col * .9, .9);
  }
}
`;

export const FS_SPRITE = `${H}
in vec2 vUv; in vec4 vT; in float vG; out vec4 o;
uniform sampler2D uTex;
void main(){
  vec4 c = texture(uTex, vUv);
  if (c.a < .01) discard;
  vec3 rgb = c.rgb / max(c.a, 1e-3);
  float lum = dot(rgb, vec3(.3, .55, .15));
  rgb = rgb * vT.rgb * (1. + vG * lum * lum * .7);
  float a = c.a * vT.a;
  o = vec4(rgb * a, a);
}
`;

export const FS_FX = `${H}${NOISE}
in vec2 vQ; in vec4 vP; in vec4 vC; flat in int vType; out vec4 o;
uniform float uTime;
float ring(float d, float r, float w){ return smoothstep(w, 0., abs(d - r)); }
void main(){
  vec2 q = vQ; float d = length(q);
  vec3 col = vec3(0.); float a = 0.;
  if (vType == 0) {
    // exit portal: luminous oval gate with a turning vortex; vP.x = pulse, vP.y = time offset
    vec2 e = q * vec2(1.35, 1.); float r = length(e);
    float ang = atan(e.y, e.x);
    float sw = fbm3(vec2(ang * 2. + uTime * 1.5 - r * 4., r * 3. - uTime));
    float inside = smoothstep(.62, .5, r);
    float rim = ring(r, .6, .07 + vP.x * .05);
    float halo = smoothstep(1., .55, r) * .35;
    vec3 core = vC.rgb;
    col = core * inside * (.55 + 1.2 * sw) * (1. - r) * 2.2 + vP.yzw * rim * (2.2 + vP.x * 3.) + vP.yzw * halo * (.6 + vP.x);
    a = max(inside, rim) * .9;
    col *= 1. + vP.x * 1.5;
  } else if (vType == 1) {
    // entrance: a seed pod of light that opens into a turning iris; vP.x = opening 0..1
    float open = vP.x;
    vec2 e = q * vec2(1.7 - open * .55, 1.);
    float r = length(e);
    float ang = atan(e.y, e.x);
    float sw = fbm3(vec2(ang * 2. - uTime * 2. + r * 5., r * 3. + uTime * .7));
    float rr = .22 + open * .38;
    float rim = ring(r, rr, .05 + .03 * open);
    float inner = smoothstep(rr, rr * .2, r) * open;
    float slit = smoothstep(.06, 0., abs(q.x)) * smoothstep(.9, .3, abs(q.y)) * (1. - open * .7);
    col = vC.rgb * (rim * 2. + inner * (.25 + .8 * sw) + slit * 2.2) + vC.rgb * smoothstep(1., .2, length(q)) * .12;
    a = clamp(rim + inner + slit, 0., 1.);
  } else if (vType == 2 && vP.y > .5) {
    // hanging mine lantern, swinging a little from its handle: bright glass between dim frame parts
    float sw = sin(uTime * 1.3 + vP.x * 2.1) * .12;
    vec2 pv = vec2(0., -.56);
    vec2 r = mat2(cos(sw), sin(sw), -sin(sw), cos(sw)) * (q - pv) + pv;
    vec2 gq = r - vec2(0., -.06);
    vec2 gb = abs(gq) - vec2(.13, .2);
    float glassD = length(max(gb, 0.)) + min(max(gb.x, gb.y), 0.) - .05;
    float glass = smoothstep(.02, -.02, glassD);
    float bars = smoothstep(.022, .0, abs(abs(r.x) - .085)) * glass;
    float capW = mix(.12, .24, clamp((r.y + .44) / .12, 0., 1.));
    float cap = step(abs(r.x), capW) * smoothstep(-.47, -.45, r.y) * smoothstep(-.3, -.32, r.y);
    float base = step(abs(r.x), .22) * smoothstep(.17, .19, r.y) * smoothstep(.27, .25, r.y);
    float hook = smoothstep(.03, .0, abs(length(r - vec2(0., -.5)) - .1)) * step(r.y, -.5);
    float frame = max(max(cap, base), hook);
    vec2 fq = (r - vec2(0., -.02)) * vec2(1., .7);
    float flame = smoothstep(.09, .0, length(fq + vec2(0., abs(fq.x) * .8)));
    float flick = .86 + .09 * sin(uTime * 7.3 + vP.x * 3.) + .05 * sin(uTime * 12.7 + vP.x);
    float halo = exp(-max(glassD, 0.) * 6.) * .45;
    float inner = .32 + .8 * exp(-dot(fq, fq) * 16.); // glass glows most around the flame
    col = vC.rgb * (glass * inner * (1. - bars * .75) * flick + frame * .6 + halo * flick) + vec3(1., .9, .7) * flame * 1.3 * flick;
    a = 0.;
  } else if (vType == 2) {
    // lamp crystal cluster
    vec2 p = q * 1.6;
    float best = 9.;
    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      vec2 c = vec2((fi - 1.) * .32, .25 - abs(fi - 1.) * .05);
      vec2 r = p - c;
      float ang = (fi - 1.) * .35;
      r = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * r;
      float h = .55 - abs(fi - 1.) * .18;
      float sd = max(abs(r.x) - .12, abs(r.y + h * .4) - h * .7);
      sd = max(sd, (r.y + h * 1.1) * -1. + abs(r.x) * 2.2 - .2);
      best = min(best, sd);
    }
    float body = smoothstep(.03, -.02, best);
    float glow = exp(-max(best, 0.) * 7.) * .7;
    float pulse = .8 + .2 * sin(uTime * 1.7 + vP.x * 6.);
    col = vC.rgb * (body * (1.4 + .8 * (1. - length(p))) + glow) * pulse;
    a = clamp(body + glow * .4, 0., 1.);
  } else if (vType == 8) {
    // lantern chain, one 12-unit piece per quad: vP.x = piece centre y, vP.y = chain bottom y (the lantern's
    // hook), vP.z = chain length. Links alternate face-on rings and edge-on bars, faintly lit by the lantern.
    vec2 u = q * 6.;
    float ly = vP.x + u.y;
    float k = floor(ly / 3.);
    float fy = ly - k * 3. - 1.5;
    float link = mod(k, 2.) < .5
      ? smoothstep(.34, .12, abs(length(vec2(u.x / 1.05, fy / 1.75)) - .78))
      : smoothstep(.5, .25, abs(u.x)) * smoothstep(1.95, 1.6, abs(fy));
    float lit = .2 + .3 * exp(-max(vP.y - ly, 0.) / max(vP.z * .5, 8.));
    col = vC.rgb * link * lit * step(ly, vP.y); a = 0.;
  } else if (vType == 3) {
    // expanding ring: vP.x = progress 0..1
    float t = vP.x;
    float rr = ring(d, .15 + t * .8, .05 + .06 * (1. - t));
    col = vC.rgb * rr * (1. - t) * 2.5; a = rr * (1. - t);
  } else if (vType == 4) {
    // aim ring around the walker that a tap would pick
    float ang = atan(q.y, q.x) + uTime * 2.;
    float dash = smoothstep(.2, .55, sin(ang * 6.) * .5 + .5);
    float rr = ring(d, .78, .06) * (.55 + .45 * dash);
    float fill = smoothstep(.8, .0, d) * .12;
    col = vC.rgb * (rr * 1.6 + fill); a = clamp(rr + fill, 0., 1.) * vC.a;
    col *= vC.a;
  } else if (vType == 5) {
    // soft disc glow (antenna tips, blocker aura): vP.x = strength
    float g = exp(-d * d * 5.) * vP.x;
    col = vC.rgb * g; a = 0.;
  } else if (vType == 6) {
    // aim path dot: vP.x = strength, vP.y = distance along the path (a shimmer runs toward the end)
    float k = vP.x * (.75 + .25 * sin(vP.y - uTime * 7.));
    col = (mix(vC.rgb, vec3(1.), .45) * smoothstep(.38, .14, d) * 1.9 + vC.rgb * exp(-d * d * 6.) * .6) * k; a = 0.;
  } else if (vType == 7) {
    // aim path end: vP.x = 1 a warning X in a pulsing ring (bedrock, death), 0 a soft ring (job done)
    float pulse = .5 + .5 * sin(uTime * 5.);
    if (vP.x > .5) {
      vec2 r = abs(mat2(.7071, -.7071, .7071, .7071) * q);
      float x = smoothstep(.12, .03, min(r.x, r.y)) * smoothstep(.55, .42, max(r.x, r.y));
      float rr = ring(d, .78, .06 + .04 * pulse);
      col = vC.rgb * (x * 2.2 + rr * (1. + pulse) + exp(-d * d * 4.) * .3);
    } else {
      col = vC.rgb * (ring(d, .55, .12) * (1.6 + .6 * pulse) + exp(-d * d * 6.) * .5);
    }
    a = 0.;
  }
  o = vec4(col, a * .0);
}
`;

// ---------- post ----------
export const FS_DOWN = `${H}
in vec2 vUv; out vec4 o;
uniform sampler2D uTex; uniform vec2 uTexel; uniform float uThresh; uniform int uPre;
vec3 pre(vec3 c){ float b = max(c.r, max(c.g, c.b)); float k = max(b - uThresh, 0.); k = k * k / (b * .5 + 1e-4 + k); return c * (k / max(b, 1e-4)); }
void main(){
  vec2 t = uTexel;
  vec3 s = texture(uTex, vUv).rgb * 4.;
  s += texture(uTex, vUv + vec2(-t.x, -t.y)).rgb;
  s += texture(uTex, vUv + vec2(t.x, -t.y)).rgb;
  s += texture(uTex, vUv + vec2(-t.x, t.y)).rgb;
  s += texture(uTex, vUv + vec2(t.x, t.y)).rgb;
  s *= 1. / 8.;
  if (uPre == 1) s = pre(s);
  o = vec4(s, 1.);
}
`;

export const FS_UP = `${H}
in vec2 vUv; out vec4 o;
uniform sampler2D uTex; uniform vec2 uTexel;
void main(){
  vec2 t = uTexel;
  vec3 s = texture(uTex, vUv + vec2(-t.x * 2., 0.)).rgb;
  s += texture(uTex, vUv + vec2(-t.x, t.y)).rgb * 2.;
  s += texture(uTex, vUv + vec2(0., t.y * 2.)).rgb;
  s += texture(uTex, vUv + vec2(t.x, t.y)).rgb * 2.;
  s += texture(uTex, vUv + vec2(t.x * 2., 0.)).rgb;
  s += texture(uTex, vUv + vec2(t.x, -t.y)).rgb * 2.;
  s += texture(uTex, vUv + vec2(0., -t.y * 2.)).rgb;
  s += texture(uTex, vUv + vec2(-t.x, -t.y)).rgb * 2.;
  o = vec4(s / 12., 1.);
}
`;

export const FS_COMPOSITE = `${H}${NOISE}
in vec2 vUv; out vec4 o;
uniform sampler2D uScene; uniform sampler2D uBloom;
uniform float uBloomAmt; uniform float uTime; uniform float uRewind; uniform float uFade; uniform vec3 uGrade; uniform vec2 uRes;
vec3 aces(vec3 x){ return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
void main(){
  vec2 uv = vUv;
  float rw = uRewind;
  if (rw > 0.) uv.x += sin(uv.y * 40. + uTime * 30.) * .0015 * rw;
  vec2 ca = (uv - .5) * (.0012 + rw * .012);
  vec3 c;
  c.r = texture(uScene, uv + ca).r;
  c.g = texture(uScene, uv).g;
  c.b = texture(uScene, uv - ca).b;
  vec3 b = texture(uBloom, uv).rgb;
  c += b * uBloomAmt;
  c = aces(c * 1.05) * uGrade;
  if (rw > 0.) {
    float l = dot(c, vec3(.3, .59, .11));
    c = mix(c, vec3(l) * vec3(.85, .95, 1.15), rw * .6);
    c *= 1. - rw * .12 * step(.5, fract(gl_FragCoord.y * .25));
  }
  float v = length((vUv - .5) * vec2(uRes.x / uRes.y, 1.) * .95);
  c *= 1. - smoothstep(.45, 1.15, v) * .55;
  c += (h21(gl_FragCoord.xy + fract(uTime) * 91.) - .5) * .025;
  c = pow(c, vec3(1. / 1.05));
  o = vec4(c * (1. - uFade), 1.);
}
`;
