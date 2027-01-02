// Perler: glass beads that merge. Own circle physics, one WebGL2 canvas.
// World units: y points down, the rim of the bowl is y = 0, its bottom y = depth, x = 0 is the middle.

const N = 9, R = [24, 30, 37, 46, 57, 71, 89, 111, 138];
const MAX = 150, STEP = 1 / 120, GRAV = 2500, FUSE = 0.17, PUSHABLE = 5;
const AREA = 430000, RIM = 7, FOOT = 46, SEG = 28, MOTES = 260, BLOBS = 1400;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

/* ------------------------------------------------------------------ shaders */

const HEAD = `#version 300 es
precision highp float; precision highp int;
`;
const NOISE = `
float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float h3(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p){ return vn(p) * .55 + vn(p * 2.03 + 7.1) * .3 + vn(p * 4.1 + 3.7) * .15; }
`;
const QUAD_VS = HEAD + `in vec2 a; out vec2 u; void main(){ u = a * .5 + .5; gl_Position = vec4(a, 0., 1.); }`;

// The inside of each glass bead, seen through its refracting surface. Baked once; only rotated afterwards.
const ATLAS_FS = HEAD + NOISE + `
in vec2 u; out vec4 o; uniform vec3 C[6];
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float band(float x, float w){ return smoothstep(w, w * .55, abs(x)); }
vec4 vol(int t, vec3 p){
  vec3 P = C[0], H = C[1], J = C[2], S = C[3], O = C[4], W = C[5];
  vec3 q = p; q.yz *= rot(.62); q.xy *= rot(.45);
  float rr = length(p), ra = length(q.xz);
  if (t == 0) {                                   // clear honey, a few air bubbles
    vec4 v = vec4(mix(H, vec3(.98,.56,.14), smoothstep(-.3, .9, q.y + .35 * sin(q.x * 3. + q.z * 2.))), .95);
    float b = 0.;
    b += band(length(p - vec3(.3, -.25, .2)) - .13, .05); b += band(length(p - vec3(-.38, .1, .1)) - .09, .045);
    b += band(length(p - vec3(.05, .45, .25)) - .07, .04); b += band(length(p - vec3(-.1, -.5, 0.)) - .06, .04);
    return mix(v, vec4(1., .95, .8, 5.), clamp(b, 0., 1.) * .75);
  }
  if (t == 1) {                                   // milky persimmon, like opal
    float f = fbm(q * 2.1 + vec3(0., fbm(q * 1.6) * 2.6, 0.));
    return vec4(mix(P, vec3(1., .80, .70), smoothstep(.44, .72, f)), 4.2);
  }
  if (t == 2) {                                   // jade with one cream swirl
    q.xz *= rot(q.y * 2.3); float s = q.x + .34 * sin(q.z * 3.4);
    return mix(vec4(J * .82, 1.25), vec4(W, 9.), band(s, .115) * smoothstep(1., .86, rr));
  }
  if (t == 3) {                                   // two-tone core in a clear shell
    float e = q.y + .15 * sin(q.x * 4. + .6) * cos(q.z * 3.), c = smoothstep(.69, .63, rr);
    vec3 k = mix(W * vec3(1.05, .97, .88), S * .92, smoothstep(-.03, .03, e));
    return mix(vec4(S * 1.05, .42), vec4(k, 13.), c);
  }
  if (t == 4) {                                   // twisted vane, a cat's eye
    q.xz *= rot(q.y * 2.1); float w = .6 * sqrt(max(0., 1. - q.y * q.y * 1.15));
    float v = band(q.x, .1) * smoothstep(w, w - .05, abs(q.z)), e = smoothstep(w - .16, w - .09, abs(q.z));
    float v2 = band(q.z, .07) * smoothstep(w, w - .05, abs(q.x));
    vec4 c = vec4(O * 1.02, .40);
    c = mix(c, vec4(W, 12.), v2 * .95);
    return mix(c, vec4(mix(O * vec3(.9, .62, .9), W, e), 13.), v);
  }
  if (t == 5) {                                   // layered honey and persimmon, as agate
    vec3 k = q + .32 * vec3(fbm(q * 1.5), fbm(q * 1.5 + 9.), fbm(q * 1.5 + 21.));
    float a = k.y * 2.35 + .55 * sin(k.x * 2.2 + k.z * 1.4), f = fract(a), l = floor(a);
    vec3 c = mix(H, P, smoothstep(.34, .42, f)); c = mix(c, vec3(.56, .14, .12), smoothstep(.70, .76, f) * .85);
    c = mix(c, W, band(f - .38, .05)); c = mix(c, H, smoothstep(.93, .99, f));
    return vec4(c, 5.5);
  }
  if (t == 6) {                                   // clear jade, ribbon core and a cage of cream threads
    vec3 k = q; k.xz *= rot(q.y * 2.5); float w = .50 * sqrt(max(0., 1. - q.y * q.y));
    float rib = max(band(k.x, .11) * smoothstep(w, w - .05, abs(k.z)), band(k.z, .11) * smoothstep(w, w - .05, abs(k.x)));
    float ro = smoothstep(w - .17, w - .11, max(abs(k.z), abs(k.x)));
    float an = atan(q.z, q.x) - q.y * 2.5, sh = .80 * sqrt(max(.02, 1. - q.y * q.y * .98));
    float n = 6., th = abs(fract(an * n / 6.28318) - .5) / n * 6.28318 * max(ra, .05);
    float cage = smoothstep(.060, .028, length(vec2(th, ra - sh)));
    vec4 c = vec4(J * vec3(.50, .92, .88), .42);
    c = mix(c, vec4(mix(J * vec3(.72, 1.12, 1.04), W, ro), 16.), rib);
    return mix(c, vec4(H * vec3(1., .96, .86), 24.), cage);
  }
  if (t == 7) {                                   // deep sea glass around beaten gold
    float ph = atan(q.z, q.x) * 7. + q.y * 7.5, fl = .5 + .5 * cos(ph), d = rr - .48 - .055 * sqrt(fl) * smoothstep(.02, .3, ra);
    float lu = clamp(.5 + .55 * sin(ph + .7) * smoothstep(.0, .2, ra) + .25 * (q.y + q.x), 0., 1.);
    vec3 g = mix(vec3(.34, .11, .03), vec3(.90, .46, .08), smoothstep(.05, .55, lu)); g = mix(g, vec3(1., .70, .24), smoothstep(.62, .88, lu)); g = mix(g, vec3(1., .88, .58), smoothstep(.95, 1.02, lu));
    float an = atan(q.z, q.x) + q.y * 2.2, sh = .85 * sqrt(max(.02, 1. - q.y * q.y));
    float th = abs(fract(an * 3. / 6.28318) - .5) / 3. * 6.28318 * max(ra, .05);
    float veil = smoothstep(.17, .02, th) * smoothstep(.07, .02, abs(ra - sh));
    vec4 c = vec4(S * vec3(.45, .80, 1.1), .12 + .75 * smoothstep(.58, .95, rr));
    c = mix(c, vec4(mix(S, W, .62), 9.), veil * .9);
    return mix(c, vec4(g, 60.), step(d, 0.));
  }
  // the largest: a slow spiral of light with gold dust, in plum glass
  vec3 k = p; k.yz *= rot(.72); k.xy *= rot(.3); float rk = length(k.xz), an = atan(k.z, k.x) + 3.4 * log(rk + .16);
  float n = fbm(k * 3.2 + 3.), arm = pow(.5 + .5 * cos(an * 2. + (n - .5) * 1.6), 2.6);
  float hgt = .035 + .15 * rk, disk = exp(-k.y * k.y / (hgt * hgt)) * smoothstep(.92, .55, rk);
  float core = exp(-dot(k, k) * 60.);
  vec3 c = mix(O * vec3(.95, .72, 1.), P, smoothstep(.55, .18, rk + n * .2)); c = mix(c, H, smoothstep(.30, .08, rk)); c = mix(c, W * 1.25, clamp(core * 2.2, 0., 1.));
  c = mix(c, W, smoothstep(.72, .95, arm * (n + .35)) * .55);
  float de = disk * (.35 + 17. * arm * smoothstep(.15, .6, n + .1)) + core * 40.;
  float halo = smoothstep(1., .5, rr) * (.16 + .5 * smoothstep(.45, .75, fbm(p * 2.2 + 5.)));
  vec3 cell = floor(k * 24.); float s = step(.972, h3(cell + 2.)) * smoothstep(.40, .18, length(fract(k * 24.) - .5)) * exp(-k.y * k.y * 14.) * smoothstep(.34, .42, rk) * step(rr, .86);
  vec4 v = vec4(mix(vec3(.44, .15, .42), c, clamp(de * .8, 0., 1.)), de + halo);
  return mix(v, vec4(1., .88, .58, 90.), s);
}
void main(){
  vec2 g = u * 3.; ivec2 ti = ivec2(floor(g)); int t = ti.y * 3 + ti.x;
  vec2 q = (fract(g) * 2. - 1.) * 1.06; float l = length(q); if (l > .985) q *= .985 / l;
  vec3 n = vec3(q, sqrt(1. - dot(q, q))), d = refract(vec3(0, 0, -1), n, 1. / 1.46);
  float L = -2. * dot(n, d), T = 1.; vec3 a = vec3(0); const int K = 60; float s = L / float(K);
  float j = h1(gl_FragCoord.xy);
  for (int i = 0; i < K; i++) {
    vec3 p = n + d * s * (float(i) + j); vec4 v = vol(t, p); if (t < 3 || t == 5) v.a *= smoothstep(1., .90, length(p)) + .03;
    float k = 1. - exp(-v.a * s), dif = .80 + .34 * clamp(dot(p, vec3(-.45, -.6, .6)), -.7, 1.);
    a += T * k * v.rgb * dif; T *= 1. - k; if (T < .01) break;
  }
  o = vec4(a, 1. - T);
}`;

// Room and bowl, baked per size. pass 0: what lies behind the beads. pass 1: the glass in front of them.
const ROOM_FS = HEAD + NOISE + `
out vec4 o; uniform vec4 V; uniform vec3 B; uniform int pass; uniform vec2 S[${SEG + 1}];
const vec3 PL = vec3(.1059, .0549, .0941), WA = vec3(.2275, .1216, .1922);
float prof(vec2 p, out vec2 nn){ float m = 1e9, sg = 1.; p.x = abs(p.x);
  for (int i = 0; i < ${SEG}; i++) { vec2 a = S[i], e = S[i + 1] - a, w = p - a; w -= e * clamp(dot(w, e) / dot(e, e), 0., 1.);
    float d = dot(w, w); if (d < m) { m = d; vec2 k = normalize(vec2(e.y, -e.x)); sg = dot(w, k) > 0. ? 1. : -1.; nn = k; } }
  return sqrt(m) * sg; }
float gs(float x, float w){ x /= w; return exp(-x * x); }
void main(){
  vec2 p = (vec2(gl_FragCoord.x, V.w - gl_FragCoord.y) - V.yz) / V.x; float a = B.x, D = B.y, px = 1. / V.x;
  vec2 nn = vec2(0); float d = prof(p, nn); nn.x *= sign(p.x);
  float yn = p.y / D, th = mix(12., 32., smoothstep(.35, 1., yn)), w = d / th;
  float below = smoothstep(-px, px, p.y);
  // the rim is a circle seen almost from the side
  float ra = a + 12., ry = a * .052; vec2 rp = vec2(p.x / ra, p.y / ry); float rl = length(rp);
  float inside = smoothstep(px, -px, d) * max(below, smoothstep(1., .99, rl)), wall = smoothstep(-px, px, d) * smoothstep(px, -px, d - th) * below;
  float rd = (rl - 1.) * rl / max(1e-3, length(rp / vec2(ra, ry)));
  float rw = mix(2.4, 1.6, smoothstep(.9, 1., abs(rp.x))); float rim = smoothstep(rw + px, rw - px, abs(rd)), front = smoothstep(-.2, .2, rp.y);
  float foot = D + 30., fx = abs(p.x), fw = a * .33 + 9. * smoothstep(-16., 12., p.y - foot), fb = foot + 4. + 11. * sqrt(max(0., 1. - fx * fx / (fw * fw)));
  float fm = smoothstep(px, -px, fx - fw) * smoothstep(px, -px, p.y - fb) * smoothstep(-px, px, d - th) * step(D * .8, p.y);
  float lit = clamp(dot(nn, vec2(-.6, -.25)) + .45, 0., 1.);
  if (pass == 0) {
    vec2 g = (p - vec2(-.12 * a, .30 * D)) / vec2(a * 1.25, a * 1.02);
    vec3 c = mix(PL * .82, WA, exp(-dot(g, g) * 1.15));
    vec2 g2 = (p - vec2(-.62 * a, -.42 * D)) / vec2(a * .9, a * .7);
    c += vec3(.060, .030, .030) * exp(-dot(g2, g2) * 1.4);
    // table: a soft horizon behind the bowl, light falling from the left
    float hz = D * .80, tb = smoothstep(hz - 46., hz + 46., p.y);
    vec2 gt = (p - vec2(-.10 * a, D + 20.)) / vec2(a * 1.5, 230.);
    vec3 tc = mix(PL * .74, vec3(.262, .140, .205), exp(-dot(gt, gt) * 1.25));
    c = mix(c, tc, tb * .92);
    // shadow of the bowl, thrown to the right
    vec2 sh = (p - vec2(a * .20, foot + 16.)) / vec2(a * .98, 46.);
    c *= 1. - .62 * exp(-dot(sh, sh) * 1.3) * tb;
    vec2 s2 = (p - vec2(6., foot + 17.)) / vec2(fw * 1.12, 13.); c *= 1. - .7 * exp(-dot(s2, s2) * 1.2);
    // glass behind the beads
        c = mix(c, PL * .62, inside * .30 * smoothstep(.0, -.32 * a, d) * smoothstep(-ry, D * .5, p.y));
    c += vec3(.085, .048, .062) * inside * smoothstep(-.22 * a, 0., d);
    c += vec3(.10, .055, .06) * inside * gs(p.x + a * .25, a * .5) * gs(p.y - D, D * .30);
    c += vec3(1., .90, .80) * rim * (1. - front) * (.10 + .26 * gs(p.x + a * .55, a * .28) + .12 * gs(p.x - a * .7, a * .2));
    c += (h1(gl_FragCoord.xy) - .5) / 170.;
    o = vec4(c, inside * .8 + wall); return;
  }
  float e0 = gs(w, .09), e1 = gs(w - 1., .10), fr = pow(abs(w * 2. - 1.), 3.), side = p.x < 0. ? 1. : .0;
  wall *= smoothstep(0., 10., p.y); float hi = wall * (e1 * (.10 + .55 * lit) + e0 * (.06 + .20 * lit));
  // long highlights that follow the curve
  hi += wall * side * gs(w - .48, .16) * smoothstep(.03, .10, yn) * smoothstep(.72, .40, yn) * .85;
  hi += wall * (1. - side) * gs(w - .55, .12) * smoothstep(.10, .24, yn) * smoothstep(.80, .55, yn) * .30;
  hi += wall * gs(w - .30, .14) * gs(p.x - a * .30, a * .17) * smoothstep(.8, 1., yn) * .55;
  float b0 = -d / a;
  float pane = smoothstep(.040, .044, b0) * smoothstep(.118, .112, b0) * smoothstep(.13, .19, yn) * smoothstep(.66, .52, yn);
  hi += inside * side * pane * mix(.17, .05, smoothstep(.15, .6, yn));
  float pan2 = smoothstep(.030, .033, b0) * smoothstep(.050, .047, b0) * smoothstep(.2, .3, yn) * smoothstep(.74, .6, yn);
  hi += inside * (1. - side) * pan2 * .09;
  hi += rim * front * (.13 + .78 * gs(p.x + a * .52, a * .20) + .28 * gs(p.x - a * .66, a * .12));
  hi += smoothstep(1., .96, rl) * front * .018;
  // foot
  hi += fm * (.04 + .42 * gs(p.y - fb + 2.5, 2.2) * (.35 + .65 * gs(p.x + fw * .45, fw * .5)) + .30 * gs(fx - fw + 3., 3.) * (p.x < 0. ? 1. : .45) + .22 * gs(p.x + fw * .62, fw * .10));
  float tint = wall * (.30 + .85 * fr) + fm * .75 + inside * smoothstep(-.10 * a, 0., d) * .16 + rim * front * .25;
  float dark = wall * (.42 - .30 * fr) + fm * .35;
  o = vec4(hi * .72, tint * .8, dark, 1.);
}`;

const SCREEN_FS = HEAD + NOISE + `
in vec2 u; out vec4 o; uniform sampler2D bg, li; uniform vec4 V; uniform vec3 B; uniform vec4 fl;
void main(){
  vec4 c = texture(bg, u); vec2 px = vec2(gl_FragCoord.x, V.w - gl_FragCoord.y), p = (px - V.yz) / V.x;
  vec3 l = texture(li, u).rgb; c.rgb += l * (c.a * .30 + .07);
  // the table drinks the coloured light that passes through the bowl
  float t = smoothstep(-26., 40., p.y - B.y);
  if (t > 0.) { float m = B.y + 10. - (p.y - B.y) * 1.9; vec2 q = vec2(p.x * .93 - 26., m) * V.x + V.yz;
    c.rgb += texture(li, vec2(q.x / B.z, 1. - q.y / V.w)).rgb * t * .50 * exp(-max(0., p.y - B.y - 30.) / 90.); }
  vec2 g = (p - fl.yz) / (B.x * 1.15); c.rgb += vec3(.95, .58, .52) * fl.x * exp(-dot(g, g) * 2.);
  o = vec4(c.rgb + (h1(px) - .5) / 255., 1.);
}`;

const FRONT_FS = HEAD + `
in vec2 u; out vec4 o; uniform sampler2D fr, li;
void main(){ vec4 f = texture(fr, u); vec3 l = texture(li, u).rgb;
  vec3 c = vec3(1., .93, .84) * f.r * 1.38 + (l * 1.5 + vec3(.085, .045, .065)) * f.g;
  o = vec4(c, clamp(f.b + f.r * .55, 0., 1.)); }`;

const BEAD_VS = HEAD + `
in vec2 a; in vec4 i0, i1, i2, i3; uniform vec4 V; uniform float SW;
out vec2 q; flat out vec4 f0, f1, f2; flat out vec2 f3;
void main(){
  float ext = 1.03 + length(i3.xy) + i3.z * .28; vec2 p = a * ext; q = p;
  float c = cos(i2.x), s = sin(i2.x), k = 1. + i2.y; vec2 e = vec2(c, s);
  float al = dot(p, e), pe = dot(p, vec2(-s, c)); p = e * al * k + vec2(-s, c) * pe / k;
  vec2 w = (i0.xy + p * i0.z) * V.x + V.yz;
  gl_Position = vec4(w.x / SW * 2. - 1., 1. - w.y / V.w * 2., 0., 1.);
  f0 = i0; f1 = i1; f2 = vec4(i2.zw, i3.zw); f3 = i3.xy;
}`;
const BEAD_FS = HEAD + `
in vec2 q; flat in vec4 f0, f1, f2; flat in vec2 f3; out vec4 o;
uniform sampler2D at, li; uniform vec4 V; uniform float SW;
vec3 light(vec2 w){ w = w * V.x + V.yz; return texture(li, vec2(w.x / SW, 1. - w.y / V.w)).rgb; }
vec4 tile(float t, vec2 p){ p = mat2(f1.x, -f1.y, f1.y, f1.x) * p; p = clamp(p / 1.06, -.98, .98) * .5 + .5;
  return textureLod(at, (vec2(mod(t, 3.), floor(t / 3.)) + p) / 3., f2.x); }
void main(){
  vec2 n = q; float e, t = f0.w; vec4 pat; float aa = 1.25 / (f0.z * V.x);
  if (f2.z > 0.) {                              // two beads flowing into one
    vec2 a = q - f3, b = q + f3; float la = length(a), lb = length(b), h = clamp(.5 + .5 * (lb - la) / f2.z, 0., 1.);
    float d = mix(lb, la, h) - f2.z * h * (1. - h);
    vec2 g = mix(b / max(lb, 1e-3), a / max(la, 1e-3), h);
    float r = clamp(d, 0., 1.); n = g * r; e = smoothstep(1., 1. - aa, d);
    pat = mix(mix(tile(t - 1., b), tile(t - 1., a), h), tile(t, q), f2.y);
  } else { e = smoothstep(1., 1. - aa, length(q)); pat = tile(t, q); }
  if (e <= 0.) discard;
  float r2 = min(dot(n, n), .9999), z = sqrt(1. - r2), r = sqrt(r2);
  const vec3 L = vec3(-.48, -.64, .60);
  float nl = dot(vec3(n, z), L);
  vec3 near = light(f0.xy + n * f0.z * 1.25), thru = light(f0.xy - n * f0.z * .95);
  vec3 back = vec3(.125, .066, .104) * (1.15 - .5 * nl) + thru * .62;
  // body: lit from above, the far side gathers the light that came through
  float wrap = .57 + .56 * clamp(nl * .75 + .32, 0., 1.);
  vec2 cq = n - vec2(.40, .52); cq = vec2(cq.x * .79 - cq.y * .61, cq.x * .61 + cq.y * .79);
  float ca = exp(-(cq.x * cq.x * 3.2 + cq.y * cq.y * 13.)), cs = exp(-dot(cq, cq) * 46.);
  vec3 c = pat.rgb * wrap + back * (1. - pat.a);
  vec3 tint = pat.rgb / max(.45, max(pat.r, max(pat.g, pat.b))); vec3 warm = mix(tint, vec3(1., .90, .78), .28);
  c += tint * warm * ca * (.34 + .24 * (1. - pat.a)) + mix(tint, vec3(1., .95, .88), .6) * cs * .34 * (1.25 - .6 * pat.a);
  // rim: total reflection darkens, neighbours shine in
  float f = r2 * r2 * r2;
  c *= 1. - .58 * f * (1. - .45 * clamp(nl + .2, 0., 1.)) ;
  c += near * f * .62 + vec3(1., .82, .72) * f * r2 * (.06 + .34 * clamp(nl + .05, 0., 1.));
  // one softbox up to the left, mirrored in the curved surface
  vec3 R = 2. * z * vec3(n, z) - vec3(0, 0, 1); vec3 X = vec3(.768, .10, .633); vec3 Y = cross(L, X);
  float k = dot(R, L); vec2 s = vec2(dot(R, X), dot(R, Y)) / max(k, .05);
  vec2 bx = abs(s) - vec2(.20, .36); float sd = length(max(bx, 0.)) + min(max(bx.x, bx.y), 0.) - .13, sa = .05 + aa * 2.6;
  float spec = step(.05, k) * smoothstep(sa, -sa, sd);
  c = mix(c, vec3(1., .965, .91), spec * (.76 - .22 * clamp(s.y + .5, 0., 1.)));
  c += vec3(1., .88, .76) * exp(-max(sd, 0.) * 5.) * step(.05, k) * .10;
  vec2 bq = n - vec2(-.10, .80); c += vec3(1., .78, .66) * exp(-(bq.x * bq.x * 9. + bq.y * bq.y * 120.)) * .16;
  // light inside the glass
  c += f1.z * (tint * .50 * exp(-r2 * .9) + vec3(1., .80, .56) * exp(-r2 * 5.) * .62); c = mix(c, 1. - .32 * exp(-(c - .68) * 3.125), step(.68, c));
  o = vec4(c, 1.) * e * f1.w;
}`;

// kind 0 soft glow / shadow, 1 light bead, 2 thread, 3 ring
const BLOB_VS = HEAD + `
in vec2 a; in vec4 i0, i1; in vec2 i2; uniform vec4 V; uniform float SW; out vec2 q; flat out vec4 c; flat out vec2 k;
void main(){ vec2 p = a * i0.zw; float s = sin(i2.y), cc = cos(i2.y); p = vec2(p.x * cc - p.y * s, p.x * s + p.y * cc);
  vec2 w = (i0.xy + p) * V.x + V.yz; gl_Position = vec4(w.x / SW * 2. - 1., 1. - w.y / V.w * 2., 0., 1.); q = a; c = i1; k = vec2(i2.x, i0.z * V.x); }`;
const BLOB_FS = HEAD + `
in vec2 q; flat in vec4 c; flat in vec2 k; out vec4 o;
void main(){ float r = dot(q, q), g;
  if (k.x < .5) g = max(0., exp(-r * 3.6) - .0273);
  else if (k.x < 1.5) { float l = sqrt(r); g = smoothstep(.26, .16, l) + .42 * max(0., exp(-r * 6.) - .0025); }
  else if (k.x < 2.5) g = clamp((1. - abs(q.x)) * k.y * .5, 0., 1.) * smoothstep(-1., .9, q.y);
  else { float l = sqrt(r), w = 5. / k.y + .012; g = exp(-pow((l - .90) / w, 2.)) * smoothstep(1., .97, l); }
  o = c * g; }`;

/* ------------------------------------------------------------------ toy */

function create(host, ctx) {
  const snd = ctx.snd, note = snd.note, calm = !!ctx.calm;
  const cv = document.createElement('canvas');
  cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;background:#1B0E18';
  host.appendChild(cv);

  const pal = ctx.colors.map(hex), CREAM = [1, 0.945, 0.886];
  const AVG = [pal[1], pal[0], pal[2], pal[3], pal[4], pal[0].map((v, i) => mix(v, pal[1][i], 0.5)), pal[2], pal[3], pal[4].map((v, i) => mix(v, pal[0][i], 0.35))];

  let W = 1, H = 1, dpr = 1, S = 1, ox = 0, oy = 0, half = 500, depth = 430, hangY = -150;
  const prof = new Float32Array((SEG + 1) * 2), pnx = new Float32Array(SEG), pny = new Float32Array(SEG);

  /* ---- layout ---- */
  function shape(w, h) {
    const r = w / h;
    half = r > 0.75 ? mix(380, 500, smooth(0.75, 1.3, r)) : mix(330, 380, smooth(0.46, 0.75, r));
    depth = AREA / 2 / half;
  }
  function layout() {
    W = Math.max(60, host.clientWidth); H = Math.max(60, host.clientHeight);
    shape(W, H);
    S = Math.min((H - 84) / (depth + 305), W / (2 * half + 64));
    const free = H - 84 - S * (depth + 305);
    ox = W / 2; oy = 84 + free * 0.52 + S * 215;
    hangY = -Math.min(150 + free / S * 0.2, 230);
    for (let i = 0; i <= SEG; i++) {
      const t = (i / SEG) * Math.PI / 2, p = 2 / 2.55;
      prof[i * 2] = i === SEG ? 0 : half * Math.pow(Math.cos(t), p); prof[i * 2 + 1] = depth * Math.pow(Math.sin(t), p);
    }
    for (let i = 0; i < SEG; i++) {
      const ex = prof[i * 2 + 2] - prof[i * 2], ey = prof[i * 2 + 3] - prof[i * 2 + 1], l = Math.hypot(ex, ey) || 1;
      pnx[i] = ey / l; pny[i] = -ex / l; // points out of the bowl (for x > 0)
    }
  }

  /* ---- bodies ---- */
  const bodies = [], pool = [], free = [];
  for (let i = MAX - 1; i >= 0; i--) free.push(i);
  let clock = 0, stepNo = 2, quiet = 0, asleep = false, muted = true, merging = false, best = 0;

  function add(size, x, y, rot = Math.random() * 6.28) {
    if (!free.length) return null;
    const b = pool.pop() || {};
    b.slot = free.pop(); b.size = size; b.x = b.px = x; b.y = b.py = y; b.vx = b.vy = 0; b.a = b.pa = rot; b.w = 0;
    b.r = R[size]; setMass(b); b.age = 0; b.fuse = 1; b.fx = b.fy = 0; b.glow = 0; b.sq = b.sv = 0; b.sa = 0; b.out = false; b.outT = 0; b.held = null; b.rung = false; b.dead = false;
    bodies.push(b); wake(); return b;
  }
  function setMass(b) { const m = Math.pow(b.r / 25, 1.6); b.im = 1 / m; b.ii = 1 / (0.4 * m * b.r * b.r); }
  function remove(b) { b.dead = true; }
  function sweep() {
    let n = 0;
    for (let i = 0; i < bodies.length; i++) { const b = bodies[i]; if (b.dead) { free.push(b.slot); pool.push(b); } else bodies[n++] = b; }
    bodies.length = n;
  }
  function wake() { asleep = false; quiet = 0; }

  /* ---- contacts ---- */
  const MC = 900, W1 = MAX + 2;
  const ci = new Array(MC).fill(null), cj = new Array(MC).fill(null);
  const nx = new Float32Array(MC), ny = new Float32Array(MC), off = new Float32Array(MC), pn = new Float32Array(MC), pt = new Float32Array(MC), rest = new Float32Array(MC), key = new Int32Array(MC);
  const memN = new Float32Array(W1 * W1), memT = new Float32Array(W1 * W1), memS = new Int32Array(W1 * W1);
  let nc = 0, lastClick = 0;

  // off: for walls the plane constant, for pairs unused
  function contact(a, b, x, y, o, k) {
    if (nc >= MC) return;
    const i = nc++; ci[i] = a; cj[i] = b; nx[i] = x; ny[i] = y; off[i] = o; key[i] = k;
    const old = memS[k] === stepNo - 1;
    pn[i] = old ? memN[k] : 0; pt[i] = old ? memT[k] : 0;
    const vn = (b ? b.vx : 0) * x + (b ? b.vy : 0) * y - a.vx * x - a.vy * y;
    rest[i] = vn < -110 ? -vn * (b ? 0.24 : 0.20) : 0;
    if (!old && vn < -75 && !muted) hit(a, b, -vn);
  }
  function hit(a, b, v) {
    if (clock - lastClick < 0.028) return; lastClick = clock;
    const s = b ? Math.min(a.size, b.size) : a.size, k = clamp((v - 60) / 1100, 0.04, 1), pan = a.x / half * 0.6;
    snd.wood(note(11 - s), 0.25 + k * 0.7, pan);
    if (v > 160) snd.glass(note(b ? 9 - s : 4 - s), 0.1 + k * (b ? 0.45 : 0.6), pan);
    if (v > 500 && a.size > 2) snd.thud(k * 0.35, 150 - a.size * 8, pan);
    a.glow = Math.max(a.glow, k * 0.3);
  }

  function walls(b) {
    const sx = b.x < 0 ? -1 : 1, ax = b.x * sx, lim = half + 3;
    if (!b.out && ax > lim + 5 && b.y < 16) { b.out = true; b.outT = 0; if (!muted) { snd.glass(note(3 - b.size), 0.16, sx * 0.6); } }
    else if (b.out && ax < lim - 6 && b.y < 0) b.out = false;
    // rim
    const rx = lim * sx, dx = rx - b.x, dy = -b.y, d = Math.hypot(dx, dy) || 1, k0 = b.slot * W1 + MAX;
    if (b.y < 6 && d < b.r + RIM + 1) { contact(b, null, dx / d, dy / d, -1, k0); }
    if (b.y <= 0 && !b.out) return;
    // nearest piece of the profile
    let m = 1e12, at = 0, qx = 0, qy = 0;
    for (let i = 0; i < SEG; i++) {
      const x0 = prof[i * 2], y0 = prof[i * 2 + 1], ex = prof[i * 2 + 2] - x0, ey = prof[i * 2 + 3] - y0;
      const t = clamp(((ax - x0) * ex + (b.y - y0) * ey) / (ex * ex + ey * ey), 0, 1), cx = x0 + ex * t, cy = y0 + ey * t;
      const q = (ax - cx) * (ax - cx) + (b.y - cy) * (b.y - cy);
      if (q < m) { m = q; at = i; qx = cx; qy = cy; }
    }
    let wx = pnx[at], wy = pny[at];
    const sd = (ax - qx) * wx + (b.y - qy) * wy; // negative inside
    if (!b.out) {
      // smooth normal: from the centre towards the nearest point
      const l = Math.sqrt(m); if (sd < 0 && l > 1) { wx = (qx - ax) / l; wy = (qy - b.y) / l; }
      if (sd + b.r > -1) contact(b, null, wx * sx, wy, (qx * wx + qy * wy), k0 + 1);
    } else {
      if (b.y > 0 && sd - 16 < b.r) contact(b, null, -wx * sx, -wy, -(qx * wx + qy * wy) - 16, k0 + 1);
      if (b.y + b.r > depth + FOOT - 2) { contact(b, null, 0, 1, depth + FOOT, k0); b.w += sx * 0.5 / b.r * 14; }
    }
  }
  // how far a contact overlaps right now
  function overlap(i) {
    const a = ci[i], b = cj[i];
    if (b) { const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1; nx[i] = dx / d; ny[i] = dy / d; return a.r + b.r - d; }
    if (off[i] === -1) { const dx = (half + 3) * (a.x < 0 ? -1 : 1) - a.x, dy = -a.y; return a.r + RIM - Math.hypot(dx, dy); }
    return a.x * nx[i] + a.y * ny[i] + a.r - off[i];
  }

  function step(h) {
    clock += h; stepNo++;
    const n = bodies.length;
    for (let i = 0; i < n; i++) {
      const b = bodies[i]; b.px = b.x; b.py = b.y; b.pa = b.a; b.age += h;
      if (b.fuse < 1) { b.fuse = Math.min(1, b.fuse + h / FUSE); const t = 1 - Math.pow(1 - b.fuse, 2); b.r = mix(R[b.size - 1] * 1.04, R[b.size], t); setMass(b); }
      const acc = -190 * b.sq - 15 * b.sv; b.sv += acc * h * 5; b.sq += b.sv * h;
      b.vy += GRAV * h; b.vx *= 0.9995; b.w *= 0.9985;
      if (b.held) { // led softly by a finger, never torn out of the bowl
        const p = b.held, tx = clamp(p.wx + p.gx, -half + b.r, half - b.r), ty = Math.max(p.wy + p.gy, b.r * 0.55);
        let dx = (tx - b.x) * 11, dy = (ty - b.y) * 11; const l = Math.hypot(dx, dy), m = 620; if (l > m) { dx *= m / l; dy *= m / l; }
        b.vx += (dx - b.vx) * 0.20; b.vy += (dy - b.vy) * 0.20;
      }
      if (b.out) b.outT += h;
    }
    nc = 0;
    for (let i = 0; i < n; i++) {
      const a = bodies[i]; walls(a);
      if (a.out) continue;
      for (let j = i + 1; j < n; j++) {
        const b = bodies[j], dx = b.x - a.x, same = a.size === b.size, rr = a.r + b.r + (same ? a.r * (a.size >= PUSHABLE ? 1.6 : 0.55) : 0);
        if (dx > rr || dx < -rr) continue;
        const dy = b.y - a.y; if (dy > rr || dy < -rr) continue;
        const d2 = dx * dx + dy * dy; if (d2 > rr * rr || b.out || a.dead || b.dead) continue;
        const touch = a.r + b.r + 1.5;
        if (same && merging && d2 > touch * touch) { // equals lean towards each other
          const d = Math.sqrt(d2), f = 1500 * h * (1 - (d - touch) / (rr - touch)) + (a.size >= PUSHABLE ? 650 : 260) * h, x = dx / d * f, y = dy / d * f; a.vx += x; a.vy += y; b.vx -= x; b.vy -= y; continue;
        }
        if (merging && same && a.age > 0.1 && b.age > 0.1 && a.fuse === 1 && b.fuse === 1) { merge(a, b); continue; }
        const d = Math.sqrt(d2) || 1;
        if (d > a.r + b.r) continue;
        contact(a, b, dx / d, dy / d, 0, a.slot < b.slot ? a.slot * W1 + b.slot : b.slot * W1 + a.slot);
      }
    }
    // warm start
    for (let i = 0; i < nc; i++) push(i, pn[i], pt[i]);
    for (let it = 0; it < 10; it++) {
      for (let c = 0; c < nc; c++) {
        const i = it & 1 ? nc - 1 - c : c, a = ci[i], b = cj[i]; if (a.dead || (b && b.dead)) continue;
        const x = nx[i], y = ny[i], im = a.im + (b ? b.im : 0), bx = b ? b.vx : 0, by = b ? b.vy : 0, bw = b ? b.w * b.r : 0;
        const vt = (bx - a.vx) * -y + (by - a.vy) * x - bw - a.w * a.r, cap = 0.42 * pn[i];
        const t1 = clamp(pt[i] - vt / (3.5 * im), -cap, cap), dt = t1 - pt[i]; pt[i] = t1;
        const vn = (bx - a.vx) * x + (by - a.vy) * y, n1 = Math.max(0, pn[i] - (vn - rest[i]) / im), dn = n1 - pn[i]; pn[i] = n1;
        push(i, dn, dt);
      }
    }
    let moving = false, roll = 0;
    for (let i = 0; i < nc; i++) {
      const a = ci[i], b = cj[i]; memN[key[i]] = pn[i]; memT[key[i]] = pt[i]; memS[key[i]] = stepNo;
      // rolling friction
      const dw = (b ? b.w : 0) - a.w, k = a.ii + (b ? b.ii : 0), lim = 0.035 * pn[i] * (b ? Math.min(a.r, b.r) : a.r), q = clamp(-dw / k, -lim, lim);
      a.w -= q * a.ii; if (b) b.w += q * b.ii;
    }
    for (let i = 0; i < n; i++) {
      const b = bodies[i]; let v = b.vx * b.vx + b.vy * b.vy;
      if (v > 4.84e6) { const s = 2200 / Math.sqrt(v); b.vx *= s; b.vy *= s; }
      if (v < 90 && b.w * b.w * b.r * b.r < 90) { b.vx *= 0.9; b.vy *= 0.9; b.w *= 0.9; }
      else moving = true;
      roll += Math.min(900, Math.abs(b.w) * b.r) * b.r;
      b.x += b.vx * h; b.y += b.vy * h; b.a += b.w * h;
    }
    for (let it = 0; it < 4; it++) for (let c = 0; c < nc; c++) {
      const i = it & 1 ? nc - 1 - c : c, a = ci[i], b = cj[i], p = overlap(i); if (p < 0.5 || a.dead || (b && b.dead)) continue;
      const k = Math.min(5, (p - 0.5) * 0.35) / (a.im + (b ? b.im : 0)), x = nx[i] * k, y = ny[i] * k;
      a.x -= x * a.im; a.y -= y * a.im; if (b) { b.x += x * b.im; b.y += y * b.im; }
    }
    rolling = roll;
    for (let i = 0; i < n; i++) {
      const b = bodies[i];
      if (b.out && (Math.abs(b.x) * S > W / 2 + b.r * S + 30 || b.outT > 5)) remove(b);
      else if (!(Math.abs(b.x) < 5000 && b.y < 5000 && b.y > -5000)) remove(b);
    }
    sweep();
    quiet = moving ? 0 : quiet + h;
    if (quiet > 0.5) { asleep = true; rolling = 0; for (const b of bodies) { b.vx = b.vy = b.w = 0; b.px = b.x; b.py = b.y; b.pa = b.a; } }
  }
  function push(i, n, t) {
    const a = ci[i], b = cj[i], x = nx[i] * n - ny[i] * t, y = ny[i] * n + nx[i] * t;
    a.vx -= x * a.im; a.vy -= y * a.im; a.w -= t * a.r * a.ii;
    if (b) { b.vx += x * b.im; b.vy += y * b.im; b.w -= t * b.r * b.ii; }
  }
  let rolling = 0;

  /* ---- merging ---- */
  let flash = 0, flashX = 0, flashY = 0;
  function shock(x, y, r, power) {
    const reach = r * 2.1 + 70;
    for (let i = 0; i < bodies.length; i++) {
      const b = bodies[i], dx = b.x - x, dy = b.y - y, d = Math.hypot(dx, dy) || 1, k = 1 - (d - b.r) / reach;
      if (b.dead || b.out || k <= 0 || d < 2) continue;
      const v = power * Math.min(1, k) / Math.sqrt(b.r / 40); b.vx += dx / d * v; b.vy += dy / d * v; b.glow = Math.max(b.glow, k * 0.22);
    }
  }
  function merge(a, b) {
    const s = a.size + 1, x = (a.x + b.x) / 2, y = (a.y + b.y) / 2, pan = x / half * 0.6;
    const hx = a.x - x, hy = a.y - y, vx = (a.vx + b.vx) / 2, vy = (a.vy + b.vy) / 2, w = (a.w + b.w) / 2, rot = a.a, hold = a.held || b.held;
    remove(a); remove(b);
    flash = Math.max(flash, 0.02 + s * s * 0.0026); flashX = x; flashY = y;
    if (s === N) { dissolve(a, b); return; }
    const c = add(s, x, y, rot); if (!c) return;
    c.vx = vx * 0.6; c.vy = vy * 0.6 - 60; c.w = w; c.fuse = 0; c.r = R[s - 1] * 1.04; setMass(c); c.fx = hx; c.fy = hy;
    c.glow = 1; c.sa = Math.atan2(hy, hx); c.sq = 0.10; c.sv = calm ? -1.5 : -5.2; c.px = x; c.py = y;
    if (hold && s >= PUSHABLE) { hold.body = c; c.held = hold; hold.gx = x - hold.wx; hold.gy = y - hold.wy; }
    shock(x, y, R[s], 95 + s * 16);
    for (let i = 0; i < 3 + s; i++) { const t = Math.random() * 6.28, q = R[s] * (0.5 + Math.random() * 0.5); mote(x + Math.cos(t) * q, y + Math.sin(t) * q, Math.cos(t) * 90, Math.sin(t) * 90 - 50, 0.5 + Math.random() * 0.6, 2.2 + Math.random() * 2.4, AVG[s], 0); }
    if (muted) return;
    snd.bloop(note(s - 4), 0.7, pan); snd.glass(note(s), 1, pan); snd.glass(note(s + 5), 0.35, pan); snd.bell(note(s - 5), 0.4 + s * 0.06, pan, 0.03);
    if (s > 3) snd.thud(0.16 + s * 0.05, 130 - s * 7, pan);
    if (s > best) { best = s; if (s > 4) { snd.bell(note(s - 3), 0.34, pan, 0.16); snd.bell(note(s), 0.3, pan, 0.32); flash = Math.max(flash, 0.20); } }
  }
  function dissolve(a, b) {
    flash = 0.42; shock((a.x + b.x) / 2, (a.y + b.y) / 2, 200, 260);
    for (let i = 0; i < 170; i++) {
      const o = i & 1 ? a : b, t = Math.random() * 6.28, q = Math.sqrt(Math.random()) * o.r, c = i % 9 === 0 ? CREAM : [pal[4], pal[0], pal[1]][i % 3];
      mote(o.x + Math.cos(t) * q, o.y + Math.sin(t) * q, Math.cos(t) * 40, Math.sin(t) * 40 - 30, 4.5 + Math.random() * 3.5, 2.2 + Math.random() * Math.random() * 5.5, c, 1);
    }
    if (muted) return;
    snd.whoosh(0.5, 1.4, true); snd.thud(0.5, 70);
    for (let i = 0; i < 9; i++) snd.bell(note(i - 3), 0.34 - i * 0.02, (i % 3 - 1) * 0.4, i * 0.13);
  }

  /* ---- light beads ---- */
  const motes = []; for (let i = 0; i < MOTES; i++) motes.push({ on: false, x: 0, y: 0, vx: 0, vy: 0, t: 0, life: 1, r: 1, c: CREAM, swarm: 0, ph: 0 });
  let nextMote = 0, lastTwinkle = 0;
  function mote(x, y, vx, vy, life, r, c, swarm) {
    for (let k = 0; k < MOTES; k++) { const m = motes[nextMote = (nextMote + 1) % MOTES]; if (m.on && (m.swarm && !swarm)) continue;
      m.on = true; m.x = x; m.y = y; m.vx = vx; m.vy = vy; m.t = 0; m.life = life; m.r = r; m.c = c; m.swarm = swarm; m.ph = Math.random() * 6.28; return; }
  }
  function moveMotes(dt) {
    for (let i = 0; i < MOTES; i++) {
      const m = motes[i]; if (!m.on) continue;
      m.t += dt; if (m.t > m.life) { m.on = false; continue; }
      const k = Math.exp(-dt * (m.swarm ? 1.6 : 3)); m.vx *= k; m.vy *= k;
      if (m.swarm) {
        const s = clock * 0.7 + m.ph * 0.25;
        m.vx += (Math.sin(m.y * 0.011 + s * 2.1) + Math.cos(m.y * 0.005 - s)) * 190 * dt; m.vy += (Math.cos(m.x * 0.010 - s * 1.7) * 170 - 95) * dt;
        for (let j = 0; j < ptrs.length; j++) { const p = ptrs[j], dx = p.wx - m.x, dy = p.wy - m.y, d = Math.hypot(dx, dy) + 40, f = 62000 / (d + 90) * dt; m.vx += (dx - dy * 0.7) / d * f; m.vy += (dy + dx * 0.7) / d * f; }
        if (clock - lastTwinkle > 0.17 && Math.random() < 0.02) { lastTwinkle = clock; snd.glass(note(5 + Math.floor(m.ph * 1.6)), 0.10, m.x / half * 0.7); }
      } else m.vy -= 60 * dt;
      m.x += m.vx * dt; m.y += m.vy * dt;
    }
  }

  /* ---- the thread: current bead, and the one after it ---- */
  const lines = []; // {size, next, x, tx, th, tv, t, ptr, lift}
  let touched = false, over = false, overT = 0, wait = 0;
  const queue = [];
  function pick() {
    if (!merging || Math.random() < 0.5) { let s = 0, m = 0; for (const b of bodies) if (b.size < 4 && !b.out && Math.random() * ++m < 1) s = b.size; if (m > 2) return s; }
    const q = Math.random(); return q < 0.36 ? 0 : q < 0.67 ? 1 : q < 0.88 ? 2 : 3;
  }
  function take() { while (queue.length < 2) queue.push(pick()); const s = queue.shift(); queue.push(pick()); return s; }
  function addLine(x) { const l = { size: take(), next: 0, x, tx: x, th: 0, tv: 0, t: 0, ptr: null, lift: 0 }; l.next = queue[0]; lines.push(l); return l; }
  // When the heap reaches the hanging bead, the largest one turns to light and the heap sinks.
  function relieve() {
    let big = null, high = false;
    for (const b of bodies) {
      if (b.dead || b.out || b.age < 1) continue;
      if (b.y - b.r < hangY + 70) high = true;
      if (!b.held && (!big || b.size > big.size)) big = b;
    }
    if (high && big) { remove(big); dissolve(big, big); wake(); }
  }
  const bound = (x, s) => clamp(x, -half + R[s] + 4, half - R[s] - 4);
  function release(l) {
    const x = bound(l.tx, l.size), b = add(l.size, x, hangY, l.th * 2);
    if (b) { b.vy = 120; b.px = x; b.age = 0.05; }
    snd.tick(0.8, note(8 - l.size)); snd.bloop(note(3 - l.size), 0.3, x / half * 0.6);
    relieve();
    const other = lines.some((k) => k !== l && !k.ptr);
    if (other || lines.length > 3) lines.splice(lines.indexOf(l), 1);
    else { l.size = take(); l.next = queue[0]; l.t = 0; l.ptr = null; l.tx = x; l.tv += 1.4 * (Math.random() < 0.5 ? -1 : 1); }
  }

  /* ---- fingers ---- */
  const ptrs = [];
  const find = (id) => { for (let i = 0; i < ptrs.length; i++) if (ptrs[i].id === id) return ptrs[i]; return null; };
  let box = { left: 0, top: 0 };
  function place(p, e) { p.wx = (e.clientX - box.left - ox) / S; p.wy = (e.clientY - box.top - oy) / S; }
  function grip(p) {
    let hit = null, m = 1e9;
    if (p.wy > -20) for (const b of bodies) if (b.size >= PUSHABLE && !b.out && !b.held) { const d = Math.hypot(b.x - p.wx, b.y - p.wy) - b.r; if (d < 4 && d < m) { m = d; hit = b; } }
    return hit;
  }
  function aim(p, x = p.wx) {
    let l = lines.find((k) => !k.ptr); if (!l) { if (lines.length > 4) return; l = addLine(x); l.x = x; }
    l.ptr = p; p.line = l; l.tx = bound(x, l.size);
  }
  function down(e) {
    if (over) return; e.preventDefault(); touched = true; demo.on = false;
    box = cv.getBoundingClientRect();
    try { cv.setPointerCapture(e.pointerId); } catch {}
    let p = find(e.pointerId); if (p) lift(p, false);
    p = { id: e.pointerId, wx: 0, wy: 0, gx: 0, gy: 0, sx: e.clientX, sy: e.clientY, t: performance.now(), line: null, body: null, far: false };
    place(p, e); ptrs.push(p);
    const b = grip(p), pan = p.wx / half * 0.6;
    if (b) { p.body = b; b.held = p; p.gx = b.x - p.wx; p.gy = b.y - p.wy; b.glow = Math.max(b.glow, 0.45); wake(); snd.glass(note(b.size - 5), 0.35, pan); }
    else { aim(p); snd.tick(0.45, note(6)); snd.glass(note(8 - (p.line ? p.line.size : 0)), 0.10, pan); }
    if (!roar && snd.raw && snd.raw()) roar = snd.hiss({ type: 'bandpass', q: 1.1, freq: 420 });
  }
  function move(e) {
    const p = find(e.pointerId); if (!p || over) return;
    place(p, e); if (Math.hypot(e.clientX - p.sx, e.clientY - p.sy) > 12) p.far = true;
    if (p.line) {
      const x = bound(p.wx, p.line.size), n = Math.floor(x / (half / 9)); if (p.notch !== undefined && n !== p.notch) snd.tick(0.12, note(7)); p.notch = n;
      p.line.tx = x;
    } else if (p.body) wake();
  }
  function lift(p, drop) {
    const i = ptrs.indexOf(p); if (i >= 0) ptrs.splice(i, 1);
    if (p.body) { p.body.held = null; wake(); if (drop && !p.far && performance.now() - p.t < 260) aim(p); p.body = null; }
    if (p.line) { const l = p.line; l.ptr = null; p.line = null; if (drop && !over) release(l); else if (!over && lines.length > 1) lines.splice(lines.indexOf(l), 1); }
  }
  function up(e) { const p = find(e.pointerId); if (p) { if (e.type === 'pointerup') { place(p, e); if (p.line) p.line.tx = bound(p.wx, p.line.size); } lift(p, true); } }
  const stop = (e) => e.preventDefault();
  cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('lostpointercapture', up);
  cv.addEventListener('touchstart', stop, { passive: false }); cv.addEventListener('contextmenu', stop);
  let roar = null, roarV = 0;

  /* ---- a quiet demonstration until the first touch ---- */
  const demo = { on: false, t: 0, n: 0, x0: 0, x1: 0, a: 0 };
  function runDemo(dt) {
    if (touched || over) { demo.a = Math.max(0, demo.a - dt * 5); return; }
    wait += dt; const l = lines[0]; if (!l) return;
    if (!demo.on) {
      demo.a = Math.max(0, demo.a - dt * 3);
      if (wait > (demo.n ? 2.6 : 2.5) && demo.n < 5) {
        let m = null; for (const b of bodies) if (b.size === l.size && !b.out && (!m || b.y < m.y)) m = b;
        demo.on = true; demo.t = 0; demo.n++; demo.x0 = l.x; demo.x1 = bound(m ? m.x : l.x > 0 ? -half * 0.4 : half * 0.4, l.size);
      }
      return;
    }
    demo.t += dt; demo.a = Math.min(1, demo.a + dt * 3);
    l.tx = mix(demo.x0, demo.x1, smooth(0.35, 1.35, demo.t));
    if (demo.t > 1.7) { demo.on = false; wait = 0; release(l); }
  }

  /* ---- GL ---- */
  const gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  const beadData = new Float32Array((MAX + 16) * 16), blobData = new Float32Array(BLOBS * 10);
  let broken = null, G = null, nBead = 0, nBlob = 0, bakeRoom = true, lost = false;

  function program(vs, fs, attrs) {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); gl.deleteShader(o); }
    attrs.forEach((a, i) => gl.bindAttribLocation(p, i, a));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('perler: ' + gl.getAttachedShaders(p).map((s) => gl.getShaderInfoLog(s)).join('') + gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0;
    for (let i = 0; i < n; i++) { const k = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[k] = gl.getUniformLocation(p, k); }
    return { p, u };
  }
  function texture(w, h, mip) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, mip, gl.RGBA8, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip > 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  function target(tex, w, h) { gl.bindFramebuffer(gl.FRAMEBUFFER, tex ? G.fb : null); if (tex) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.viewport(0, 0, w, h); }
  function bind(unit, t) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); }
  function quad() { gl.bindVertexArray(G.vq); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }

  function initGL() {
    G = { fb: gl.createFramebuffer(), sizeW: 0, sizeH: 0 };
    G.room = program(QUAD_VS, ROOM_FS, ['a']); G.screen = program(QUAD_VS, SCREEN_FS, ['a']); G.front = program(QUAD_VS, FRONT_FS, ['a']);
    G.bead = program(BEAD_VS, BEAD_FS, ['a', 'i0', 'i1', 'i2', 'i3']); G.blob = program(BLOB_VS, BLOB_FS, ['a', 'i0', 'i1', 'i2']);
    const qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const vao = (data, n) => {
      const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      let b = null; if (data) { b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW); for (let i = 1; i <= n; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, 1); } }
      return [v, b];
    };
    [G.vq] = vao(null, 0); [G.vb, G.bb] = vao(beadData, 4); [G.vl, G.bl] = vao(blobData, 3);
    // atlas
    G.tile = window.devicePixelRatio > 1.3 ? 448 : 320; const A = G.tile * 3, pr = program(QUAD_VS, ATLAS_FS, ['a']);
    G.atlas = texture(A, A, 6); target(G.atlas, A, A); gl.disable(gl.BLEND); gl.useProgram(pr.p);
    const c = new Float32Array(18); pal.concat([CREAM]).forEach((k, i) => c.set(k, i * 3)); gl.uniform3fv(pr.u.C, c);
    gl.enable(gl.SCISSOR_TEST); // one bead at a time, so that no single draw call is long
    for (let i = 0; i < N; i++) { gl.scissor((i % 3) * G.tile, Math.floor(i / 3) * G.tile, G.tile, G.tile); quad(); }
    gl.disable(gl.SCISSOR_TEST); bind(0, G.atlas); gl.generateMipmap(gl.TEXTURE_2D); gl.deleteProgram(pr.p);
    bakeRoom = true;
  }
  const PW = () => cv.width, PH = () => cv.height;
  function view(u) { gl.uniform4f(u.V, S * dpr, ox * dpr, oy * dpr, PH()); if (u.SW) gl.uniform1f(u.SW, PW()); }

  function bake() {
    bakeRoom = false; const w = PW(), h = PH();
    if (G.sizeW !== w || G.sizeH !== h) {
      for (const t of [G.bg, G.fr, G.li]) if (t) gl.deleteTexture(t);
      G.sizeW = w; G.sizeH = h; G.lw = 176; G.lh = Math.max(8, Math.round(176 * h / w)); if (h > w) { G.lh = 176; G.lw = Math.max(8, Math.round(176 * w / h)); }
      G.bg = texture(w, h, 1); G.fr = texture(w, h, 1); G.li = texture(G.lw, G.lh, 1);
    }
    gl.disable(gl.BLEND); gl.useProgram(G.room.p); view(G.room.u); gl.uniform3f(G.room.u.B, half, depth, w); gl.uniform2fv(G.room.u.S, prof);
    target(G.bg, w, h); gl.uniform1i(G.room.u.pass, 0); quad();
    target(G.fr, w, h); gl.uniform1i(G.room.u.pass, 1); quad();
  }

  function bead(x, y, r, size, a, glow, alpha, sa, sq, fuse, fx, fy) {
    if (nBead >= MAX + 16) return;
    const o = nBead++ * 16, d = beadData;
    d[o] = x; d[o + 1] = y; d[o + 2] = r; d[o + 3] = size; d[o + 4] = Math.cos(a); d[o + 5] = Math.sin(a); d[o + 6] = glow; d[o + 7] = alpha;
    d[o + 8] = sa; d[o + 9] = sq; d[o + 10] = clamp(Math.log2(G.tile / (r * 2.12 * S * dpr)) - 0.35, 0, 5); d[o + 11] = smooth(0.25, 0.95, fuse);
    const k = fuse < 1 ? 1 - smooth(0, 1, fuse) : 0; d[o + 12] = fx * k / r; d[o + 13] = fy * k / r; d[o + 14] = fuse < 1 ? 0.02 + 3.2 * fuse * (1 - fuse) : 0; d[o + 15] = 0;
  }
  function blob(x, y, rx, ry, c, k, a, kind = 0, rot = 0) {
    if (nBlob >= BLOBS) return;
    const o = nBlob++ * 10, d = blobData; d[o] = x; d[o + 1] = y; d[o + 2] = rx; d[o + 3] = ry; d[o + 4] = c[0] * k; d[o + 5] = c[1] * k; d[o + 6] = c[2] * k; d[o + 7] = a; d[o + 8] = kind; d[o + 9] = rot;
  }
  const BLACK = [0.045, 0.014, 0.036];
  function drawBlobs(from, to) {
    if (to <= from) return; gl.useProgram(G.blob.p); view(G.blob.u); gl.bindVertexArray(G.vl); gl.bindBuffer(gl.ARRAY_BUFFER, G.bl); const s = 40, b = from * s;
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, s, b); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, s, b + 16); gl.vertexAttribPointer(3, 2, gl.FLOAT, false, s, b + 32);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, to - from);
  }
  function drawBeads(from, to) {
    if (to <= from) return; gl.useProgram(G.bead.p); view(G.bead.u); gl.uniform1i(G.bead.u.at, 0); gl.uniform1i(G.bead.u.li, 1); bind(0, G.atlas); bind(1, G.li);
    gl.bindVertexArray(G.vb); gl.bindBuffer(gl.ARRAY_BUFFER, G.bb); for (let i = 0; i < 4; i++) gl.vertexAttribPointer(1 + i, 4, gl.FLOAT, false, 64, from * 64 + i * 16);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, to - from);
  }
  // where a bead dropped at x would first touch something
  function landing(x, r) {
    let y = depth;
    for (let i = 0; i < SEG; i++) { const ax = Math.abs(x); if (ax <= prof[i * 2] && ax >= prof[i * 2 + 2]) { const t = (ax - prof[i * 2 + 2]) / (prof[i * 2] - prof[i * 2 + 2] || 1); y = mix(prof[i * 2 + 3], prof[i * 2 + 1], t) - r * 0.9; } }
    for (let i = 0; i < bodies.length; i++) { const b = bodies[i], dx = Math.abs(b.x - x), q = b.r + r; if (!b.out && dx < q && b.age > 0.25) y = Math.min(y, b.y - Math.sqrt(q * q - dx * dx)); }
    return y;
  }

  let pulse = 0;
  function draw(al) {
    if (!gl || lost || !G) return;
    if (bakeRoom) bake();
    nBead = nBlob = 0; const n = bodies.length;
    // coloured light
    for (let i = 0; i < n; i++) { const b = bodies[i], c = AVG[b.size], k = 0.34 + b.glow * 0.75, x = mix(b.px, b.x, al), y = mix(b.py, b.y, al); blob(x, y, b.r * 2.05, b.r * 2.05, c, k, 0); }
    for (let i = 0; i < MOTES; i++) { const m = motes[i]; if (m.on && m.swarm) blob(m.x, m.y, 70, 70, m.c, 0.22 * Math.min(1, (m.life - m.t) * 0.7), 0); }
    for (let i = 0; i < lines.length; i++) { const l = lines[i], r = R[l.size] * 2; blob(l.x, hangY - l.lift, r, r, AVG[l.size], 0.30 * l.t, 0); }
    if (sweepX > -1e5) blob(sweepX, depth * 0.45, 130, depth * 0.9, CREAM, 0.34, 0);
    const b0 = nBlob;
    // soft coloured shadows
    for (let i = 0; i < n; i++) {
      const b = bodies[i], x = mix(b.px, b.x, al), y = mix(b.py, b.y, al), c = AVG[b.size]; if (b.out) continue;
      blob(x + b.r * 0.26, y + b.r * 0.34, b.r * 1.62, b.r * 1.62, BLACK, 0.6, 0.62);
      blob(x + b.r * 0.62, y + b.r * 0.80, b.r * 0.80, b.r * 0.62, c, 0.30, 0, 0, 0.65);
    }
    for (let i = 0; i < lines.length; i++) { // where it will land
      const l = lines[i]; if (!l.ptr && !demo.on) continue;
      const r = R[l.size], y = landing(l.tx, r), y0 = hangY + r; if (y < y0) continue;
      blob(l.tx, (y + y0) / 2, r * 0.9, (y - y0) / 2 + r * 0.6, AVG[l.size], 0.085, 0, 0); if (y - y0 > 50) blob(l.tx, y, r, r, CREAM, 0.13, 0, 3);
    }
    const b1 = nBlob;
    for (let i = 0; i < n; i++) { const b = bodies[i]; if (!b.out) bead(mix(b.px, b.x, al), mix(b.py, b.y, al), b.r, b.size, mix(b.pa, b.a, al), b.glow + (b.size > 6 ? 0.07 + 0.05 * Math.sin(pulse * 1.6 + b.slot) : 0), 1, b.sa, b.sq, b.fuse, b.fx, b.fy); }
    const d1 = nBead;
    for (let i = 0; i < n; i++) { const b = bodies[i]; if (b.out) { const x = mix(b.px, b.x, al), y = mix(b.py, b.y, al), f = clamp((depth + FOOT - y - b.r) / 200, 0, 1); blob(x + 8 + f * 20, depth + FOOT + 2, b.r * (1.2 + f), b.r * 0.22, BLACK, 0.7, 0.7 * (1 - f)); } }
    for (let i = 0; i < lines.length; i++) { // threads
      const l = lines[i], r = R[l.size], top = -oy / S - 20, len = hangY - l.lift - top;
      blob(l.x, top + len / 2 - 4, 1.1, len / 2, CREAM, 0.42, 0, 2, 0);
    }
    const b2 = nBlob;
    for (let i = 0; i < n; i++) { const b = bodies[i]; if (b.out) bead(mix(b.px, b.x, al), mix(b.py, b.y, al), b.r, b.size, mix(b.pa, b.a, al), b.glow, clamp((5 - b.outT) * 2, 0, 1), b.sa, b.sq, b.fuse, b.fx, b.fy); }
    for (let i = 0; i < lines.length; i++) {
      const l = lines[i], r = R[l.size], e = 1 - Math.pow(1 - l.t, 3), y1 = hangY - l.lift, q = l.th, yn = y1 - r - R[l.next] * 0.42 - 9;
      const ya = y1 - r * 0.8 - 30, back = 1 + 0.10 * Math.sin(Math.min(1, l.t) * Math.PI);
      bead(l.x + Math.sin(q) * 14, mix(ya, y1, e), r * mix(0.42, 1, e) * back, l.size, q * 2.2, (1 - e) * 0.25 + (l.ptr ? 0.10 : 0), 1, 0, 0, 1, 0, 0);
      bead(l.x + Math.sin(q) * 7, yn - (1 - e) * 26, R[l.next] * 0.42 * e, l.next, q * 1.5, 0, smooth(0.3, 1, e), 0, 0, 1, 0, 0);
    }
    for (let i = 0; i < MOTES; i++) { const m = motes[i]; if (!m.on) continue; const k = Math.min(1, m.t * 6) * Math.min(1, (m.life - m.t) * (m.swarm ? 0.8 : 3)) * (m.swarm ? 0.72 + 0.28 * Math.sin(m.t * 5 + m.ph) : 0.8), r = m.r * 4.2; blob(m.x, m.y, r, r, m.c, k, 0.0, 1); }
    for (let i = 0; i < n; i++) { const b = bodies[i]; if (b.glow > 0.30 && b.fuse < 1 || b.glow > 0.55) { const t = 1 - b.glow; blob(b.x, b.y, b.r * (1.5 + t * 2.1), b.r * (1.5 + t * 2.1), AVG[b.size], 0.34 * (b.glow - 0.3), 0, 3); blob(b.x, b.y, b.r * 2.4, b.r * 2.4, AVG[b.size], 0.34 * (b.glow - 0.3), 0); } }
    if (demo.a > 0 && lines[0]) { const k = demo.a * (demo.on ? 1 : 0.6), pr = demo.on ? 30 : 42; blob(lines[0].x, hangY + 118, pr * 2, pr * 2, CREAM, 0.30 * k, 0); blob(lines[0].x, hangY + 118, pr, pr, CREAM, 0.45 * k, 0, 3); }

    gl.bindBuffer(gl.ARRAY_BUFFER, G.bl); gl.bufferSubData(gl.ARRAY_BUFFER, 0, blobData, 0, nBlob * 10);
    gl.bindBuffer(gl.ARRAY_BUFFER, G.bb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, beadData, 0, nBead * 16);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    target(G.li, G.lw, G.lh); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); drawBlobs(0, b0);
    target(null, PW(), PH()); gl.disable(gl.BLEND);
    gl.useProgram(G.screen.p); view(G.screen.u); gl.uniform1i(G.screen.u.bg, 0); gl.uniform1i(G.screen.u.li, 1); gl.uniform3f(G.screen.u.B, half, depth, PW()); gl.uniform4f(G.screen.u.fl, calm ? flash * 0.3 : flash, flashX, flashY, 0);
    bind(0, G.bg); bind(1, G.li); quad();
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    drawBlobs(b0, b1); drawBeads(0, d1);
    gl.useProgram(G.front.p); gl.uniform1i(G.front.u.fr, 0); gl.uniform1i(G.front.u.li, 1); bind(0, G.fr); bind(1, G.li);
    const k = S * dpr, x0 = Math.max(0, Math.floor(ox * dpr - (half + 24) * k)), yb = Math.floor(PH() - oy * dpr - (depth + 60) * k); // only where there is a bowl
    gl.enable(gl.SCISSOR_TEST); gl.scissor(x0, Math.max(0, yb), Math.ceil((half + 24) * 2 * k), Math.ceil((depth + 60 + half * 0.07) * k)); quad(); gl.disable(gl.SCISSOR_TEST);
    drawBlobs(b1, b2); drawBeads(d1, nBead); drawBlobs(b2, nBlob);
  }

  /* ---- loop ---- */
  let raf = 0, run = false, last = 0, acc = 0, slow = 0, frames = 0, sweepX = -1e6, done = null, doneTimer = 0, sweepRing = 0, dead = false;
  const SWEEP = 1.55;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const gap = now - last, dt = clamp(gap / 1000, 0, 0.05); last = now;
    tick(dt); draw(asleep ? 1 : acc / STEP);
    if (!fixed && gap < 200 && ++frames > 40) { slow += gap; if (frames === 85) { adapt(slow / 45); frames = slow = 0; } }
  }
  // An old iPad gets fewer pixels rather than fewer frames. Where that does not help (Low Power Mode is 30 fps), take it back and stop.
  let sharp = 2, before = 0, fixed = false;
  function adapt(avg) {
    if (avg < 24) { before = 0; sharp = cap; return; }
    if (dpr > 1.3) { before = before || avg; cap = Math.max(1.25, dpr - 0.4); } else if (before && avg > before * 0.88) { fixed = true; cap = sharp; } else return;   // all the way down before it is judged: a screen counts in whole frames
    size();
  }
  function tick(dt) {
    pulse += dt; if (asleep) clock += dt;
    acc += dt; if (asleep) acc = 0; while (acc >= STEP) { step(STEP); acc -= STEP; if (asleep) { acc = 0; break; } }
    for (let i = 0; i < bodies.length; i++) { const b = bodies[i]; b.glow = b.glow < 0.004 ? 0 : b.glow * Math.exp(-dt * 4.2); }
    flash *= Math.exp(-dt * 3.2);
    for (let i = 0; i < lines.length; i++) {
      const l = lines[i], x0 = l.x; l.t = Math.min(1, l.t + dt * 6.5); l.x = mix(l.x, l.tx, 1 - Math.exp(-dt * 48));
      l.tv += (-90 * l.th - 7 * l.tv - clamp((l.x - x0) * 2.2, -60, 60)) * dt; l.th = clamp(l.th + l.tv * dt, -0.9, 0.9);
      if (over) l.lift += dt * (300 + l.lift * 5);
    }
    moveMotes(dt); runDemo(dt);
    const v = clamp(rolling / 90000, 0, 1) * 0.55; if (roar && (Math.abs(v - roarV) > 0.004)) { roarV = v; roar.set(v, 300 + v * 1600); }
    if (over) {
      overT += dt; const k = (overT - 0.25) / SWEEP; sweepX = k < 0 || k > 1.15 ? -1e6 : mix(-half - 60, half + 60, k);
      if (k >= 0) for (let i = 0; i < bodies.length; i++) { const b = bodies[i]; if (!b.rung && b.x < sweepX + 20) { b.rung = true; b.glow = Math.max(b.glow, 0.62); if (clock - sweepRing > 0.045) { sweepRing = clock; snd.glass(note(8 - b.size), 0.15, b.x / half * 0.7); } } }
      if (overT > 2.25 && done) settle();
    }
  }
  function settle() { clearTimeout(doneTimer); const d = done; done = null; if (d) d(); }

  let cap = 2;
  function size() {
    const h0 = half, d0 = depth; layout();
    dpr = Math.min(cap, window.devicePixelRatio || 1); const w = Math.round(W * dpr), h = Math.round(H * dpr);
    if (h0 !== half) { const kx = half / h0, ky = depth / d0; for (const b of bodies) if (!b.out) { b.x *= kx; b.y = b.y > 0 ? b.y * ky : b.y; b.px = b.x; b.py = b.y; } for (const l of lines) { l.tx = l.x = bound(l.x * kx, l.size); } if (bodies.length) { wake(); stepNo += 2; } }
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    bakeRoom = true; box = cv.getBoundingClientRect();
  }
  const onLost = (e) => { e.preventDefault(); lost = true; G = null; };
  const onBack = () => { if (dead) return; lost = false; initGL(); };
  cv.addEventListener('webglcontextlost', onLost); cv.addEventListener('webglcontextrestored', onBack);

  /* ---- begin ---- */
  layout();
  (function load() {
    const s = ctx.saved, num = (v) => typeof v === 'number' && Number.isFinite(v), sz = (v) => Number.isInteger(v) && v >= 0 && v < N;
    if (s && typeof s === 'object' && Array.isArray(s.b)) {
      const kx = half / (num(s.a) && s.a > 100 && s.a < 2000 ? s.a : half), ky = depth / (num(s.d) && s.d > 100 && s.d < 2000 ? s.d : depth);
      for (const q of s.b.slice(0, MAX - 20)) if (Array.isArray(q) && sz(q[0]) && num(q[1]) && num(q[2])) add(q[0], clamp(q[1] * kx, -half + R[q[0]], half - R[q[0]]), clamp(q[2] * ky, -260, depth - R[q[0]]), num(q[3]) ? q[3] % 6.2832 : 0);
      if (Array.isArray(s.q)) for (const v of s.q.slice(0, 2)) if (sz(v) && v < 4) queue.push(v);
      if (sz(s.best)) best = s.best;
    }
    if (!bodies.length) [[4, -95, 0], [2, 20, 0], [3, 120, 0], [1, -210, 0], [0, 205, 0], [2, 270, -60], [1, 60, -90], [0, -20, -120]].forEach(([k, x, y]) => add(k, x * half / 500, depth * 0.62 + y));
    for (let i = 0; i < 260 && !asleep; i++) step(STEP);
    for (const b of bodies) { b.age = 0; best = Math.max(best, b.size); }
    rolling = 0; muted = false; merging = true; wake(); addLine(0);
  })();
  size();
  if (gl) try { initGL(); } catch (e) { lost = true; G = null; broken = e; }

  return {
    start() { if (dead || run) return; run = true; last = performance.now(); raf = requestAnimationFrame(frame); },
    pause() { run = false; cancelAnimationFrame(raf); if (roar) { roar.set(0); roarV = 0; } for (const p of ptrs.slice()) lift(p, false); },
    resume() { if (dead || run) return; run = true; last = performance.now(); raf = requestAnimationFrame(frame); },
    resize() { if (dead) return; size(); draw(1); },
    finish() {
      if (over || dead) return Promise.resolve();
      for (const p of ptrs.slice()) lift(p, false);
      over = true; merging = false; overT = 0;
      return new Promise((ok) => { done = ok; doneTimer = setTimeout(settle, 2850); });
    },
    save() {
      const r1 = (v) => Math.round(v * 10) / 10;
      return { v: 1, a: r1(half), d: r1(depth), best, q: lines[0] ? [lines[0].size, lines[0].next] : queue.slice(0, 2), b: bodies.filter((b) => !b.out && !b.dead).map((b) => [b.size, r1(b.x), r1(b.y), Math.round((b.a % 6.2832) * 100) / 100]) };
    },
    destroy() {
      if (dead) return; dead = true; run = false; cancelAnimationFrame(raf); settle(); if (roar) roar.stop(); roar = null;
      cv.removeEventListener('webglcontextlost', onLost); cv.removeEventListener('webglcontextrestored', onBack);
      if (gl) { const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }
      cv.width = cv.height = 1; cv.remove(); bodies.length = lines.length = ptrs.length = 0; G = null;
    },
    // for the checks in dev only
    __debug: { get broken() { return broken; }, bodies, tick, draw, get asleep() { return asleep; }, get nc() { return nc; }, add, motes, lines, ptrs },
  };
}

export default { id: 'perler', name: 'Perler', create };
