// Kuglebane: a marble run that plays. A finger draws brass rails, glass marbles roll on them and ring their notes.
// World units: x = 0 is the middle of the screen, y = 0 lies just below the shell's header, y points down.
// Everything is seen from a little above: depth goes up the screen, so the rails show their lit top face.

const TOP = 84, R = 21, HT = 5, SKIN = R + HT, GAP = 10;          // marble radius, half thickness of a rail, spacing of its points
const STEP = 1 / 240, GRAV = 1400, BEAT = 1.45, MAXM = 120, MAXPEG = 12, MAXRAIL = 14, EDGE = 2 * R + 10, MAXLEN = 1100, MAXINK = 5600;
const MAXP = 260, BP = 2.4, BLOBS = 900, STYLES = 3;              // BP: the bowl is y = D (1 - |x / a|^BP). EDGE: between a rail and the edge of the screen there is always room for a marble
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const num = (v) => typeof v === 'number' && Number.isFinite(v);

/* ------------------------------------------------------------------ shaders */

const HEAD = `#version 300 es
precision highp float; precision highp int;
const vec3 LAMP = vec3(-.50, -.66, .56);
float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 x){ vec2 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(h1(i), h1(i + vec2(1,0)), f.x), mix(h1(i + vec2(0,1)), h1(i + vec2(1,1)), f.x), f.y); }
float gs(float x, float w){ x /= w; return exp(-x * x); }
`;
// How the lamp falls across the room, and what a piece of brass makes of it. B: half width, height, rim of the bowl, half width of the bowl.
const LIGHT = `
uniform vec4 B;
float lamp(vec2 p){ vec2 g = (p - vec2(-.34 * B.x, .22 * B.y)) / vec2(B.x * 1.15, B.y * .88); return .42 + .78 * exp(-dot(g, g) * 1.1); }
vec3 brass(vec3 n, vec3 tint, float grain){
  vec3 r = vec3(2. * n.z * n.xy, 2. * n.z * n.z - 1.); float k = dot(r, LAMP);
  vec3 c = tint * (.13 + .17 * n.z);
  c += tint * vec3(.50, .20, .22) * smoothstep(-.1, 1., r.y) * .42;                              // the plum floor below
  c += tint * (.62 * pow(max(k, 0.), 3.)) * (.82 + .36 * grain);
  c += mix(tint, vec3(1., .93, .80), .62) * smoothstep(.80, .985, k + (grain - .5) * .05) * .95;  // the lamp itself
  c += tint * vec3(1., .72, .66) * smoothstep(.55, .9, dot(r, vec3(.80, .30, .52))) * .22;       // a weak return from the right
  return c; }
`;
const PLACE = `uniform vec4 V; uniform float SW; vec4 place(vec2 w){ w = w * V.x + V.yz; return vec4(w.x / SW * 2. - 1., 1. - w.y / V.w * 2., 0., 1.); }
`;
const QUAD_VS = HEAD + `in vec2 a; out vec2 u; void main(){ u = a * .5 + .5; gl_Position = vec4(a, 0., 1.); }`;
const BOX_VS = HEAD + PLACE + `in vec2 a; uniform vec4 Q; out vec2 p; void main(){ p = mix(Q.xy, Q.zw, a * .5 + .5); gl_Position = place(p); }`;

// The inside of each marble, seen through its refracting surface. Baked once: five colours, three ways of working the glass.
const ATLAS_FS = HEAD + `
in vec2 u; out vec4 o; uniform vec3 C[5];
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float band(float x, float w){ return smoothstep(w, w * .5, abs(x)); }
vec4 vol(int t, vec3 k, vec3 k2, vec3 p){
  const vec3 W = vec3(1., .945, .87); float rr = length(p); vec3 q = p; q.yz *= rot(.55); q.xy *= rot(.35);
  k *= mix(vec3(1.), k, .55) * 1.12; vec4 glass = vec4(k * .8, .16);
  if (t == 0) {                                   // cat's eye: three twisted vanes
    q.xz *= rot(q.y * 1.7); float an = atan(q.z, q.x), f = abs(fract(an * 3. / 6.28318) - .5) / 3. * 6.28318, ra = length(q.xz);
    float w = .74 * sqrt(max(0., 1. - q.y * q.y * 1.12)), v = band(ra * sin(f), .085 + .03 * ra) * smoothstep(w, w - .05, ra);
    return mix(glass, vec4(mix(k, W, smoothstep(w - .20, w - .10, ra)), 15.), v);
  }
  if (t == 1) {                                   // a ribbon core in a cage of threads
    q.xz *= rot(q.y * 2.4); float w = .52 * sqrt(max(0., 1. - q.y * q.y)), v = band(q.x, .13) * smoothstep(w, w - .05, abs(q.z));
    float an = atan(q.z, q.x), ra = length(q.xz), sh = .82 * sqrt(max(.02, 1. - q.y * q.y));
    float th = abs(fract(an * 4. / 6.28318) - .5) / 4. * 6.28318 * max(ra, .05), cage = smoothstep(.085, .045, length(vec2(th, ra - sh)));
    vec4 c = mix(glass, vec4(mix(k, k2, smoothstep(-.1, .1, q.z)), 15.), v);
    return mix(c, vec4(W, 22.), cage);
  }
  float e = q.y + .17 * sin(q.x * 3.6 + .6) * cos(q.z * 2.8), c = smoothstep(.77, .72, rr);   // a painted core in a clear shell
  vec3 b = mix(k, W, band(e - .02, .17)); b = mix(b, k2 * .55, smoothstep(.36, .40, abs(e - .02)));
  return mix(glass, vec4(b, 15.), c);
}
void main(){
  vec2 g = u * vec2(5., ${STYLES}.); ivec2 ti = ivec2(floor(g));
  vec2 q = (fract(g) * 2. - 1.) * 1.06; float l = length(q); if (l > .985) q *= .985 / l;
  vec3 n = vec3(q, sqrt(1. - dot(q, q))), d = refract(vec3(0, 0, -1), n, 1. / 1.42), a = vec3(0);
  float L = -2. * dot(n, d), T = 1., s = L / 56., j = h1(gl_FragCoord.xy);
  for (int i = 0; i < 56; i++) {
    vec3 p = n + d * s * (float(i) + j); vec4 v = vol(ti.y, C[ti.x], C[(ti.x + 1) % 5], p);
    float k = 1. - exp(-v.a * s), dif = .78 + .42 * clamp(dot(p, vec3(-.45, -.6, .6)), -.7, 1.);
    a += T * k * v.rgb * dif; T *= 1. - k; if (T < .01) break;
  }
  o = vec4(a, 1. - T);
}`;

// The room without the run: a plastered wall in a pool of lamp light, and the lacquered table under it. Baked per size.
const ROOM_FS = HEAD + LIGHT + `
out vec4 o; uniform vec4 V; uniform float floorY;
float fb(vec2 p){ return vn(p) * .5 + vn(p * 2.1 + 7.) * .28 + vn(p * 4.3 + 3.) * .15 + vn(p * 9.1) * .07; }
float hgt(vec2 p){ return fb(p * vec2(.011, .016)) * 5. + fb(p * .09) * .55; }
void main(){
  vec2 p = (vec2(gl_FragCoord.x, V.w - gl_FragCoord.y) - V.yz) / V.x;
  float h0 = hgt(p), rake = clamp((hgt(p + vec2(-3., -4.)) - h0) * .55, -1., 1.);
  float l = lamp(p); vec2 g = (p - vec2(-.95 * B.x, -.25 * B.y)) / (B.x + B.y);
  vec3 c = mix(vec3(.066, .034, .058), vec3(.262, .136, .200), smoothstep(.40, 1.2, l));
  c += vec3(.17, .085, .052) * exp(-dot(g, g) * 11.);
  c *= 1. + rake * .20 + (fb(p * .006 + 4.) - .5) * .22;
  float hz = floorY - 26., tb = smoothstep(-1.5, 1.5, p.y - hz), y = max(0., p.y - hz);
  vec2 gt = vec2((p.x + .16 * B.x) / (B.x * 1.0), y / 90.);
  float gr = vn(vec2(p.x * .012, p.y * .55)) * .6 + vn(vec2(p.x * .03 + 9., p.y * 1.3)) * .4;
  vec3 t = mix(vec3(.050, .024, .042), vec3(.235, .118, .150), exp(-dot(gt, gt) * 1.1)) * (.88 + .24 * gr);
  t += vec3(.14, .078, .07) * gs(y - 1.5, 1.6) * l * .8;
  c *= 1. - .45 * smoothstep(60., 0., hz - p.y) * (1. - tb);
  c = mix(c, t, tb);
  o = vec4(c + (h1(gl_FragCoord.xy) - .5) / 150., tb);
}`;

// Wall plus what moves in the light: li.rgb is coloured light, li.a how much of the lamp still gets through.
const SCREEN_FS = HEAD + `
in vec2 u; out vec4 o; uniform sampler2D bg, li; uniform float warm;
void main(){ vec4 c = texture(bg, u), l = texture(li, u); vec3 k = c.rgb * mix(vec3(.30, .25, .34), vec3(1.), l.a);
  k += l.rgb * (c.rgb * 1.9 + .055); k *= 1. + warm * vec3(.20, .11, .02);
  o = vec4(k + (h1(gl_FragCoord.xy) - .5) / 255., 1.); }`;

// A rail is one strip of triangles. Instances repeat it along a line: into the wall for its depth, down to the right for its shadow.
const RAIL_VS = HEAD + PLACE + `
in vec2 a, n; in vec3 k; uniform vec4 X, O, W; uniform vec2 wob; out vec2 q, w; flat out float L, hw, soft, lay; out vec2 N;
void main(){
  float i = W.x > 1. ? float(gl_InstanceID) / (W.x - 1.) : 0.; lay = i; L = wob.y; hw = W.y; soft = mix(W.z, W.w, i);
  float e = hw + soft; vec2 T = vec2(n.y, -n.x), p = a + n * k.y * e + T * k.z * e; q = vec2(k.x + k.z * e, k.y * e);
  p += n * wob.x * sin(3.14159 * clamp(k.x / L, 0., 1.));
  mat2 M = mat2(X.x, X.y, -X.y, X.x); N = M * n; w = M * p + X.zw + mix(O.xy, O.zw, i); gl_Position = place(w);
}`;
const RAIL_FS = HEAD + LIGHT + `
in vec2 q, w, N; flat in float L, hw, soft, lay; out vec4 o; uniform int mode; uniform sampler2D li; uniform vec4 C, H0, H1; uniform vec4 V; uniform float SW;
float wave(vec4 h){ return h.z * gs(abs(q.x - h.x) - h.y, 16. + h.y * .10); }
void main(){
  vec2 e = vec2(q.x < 0. ? q.x : max(0., q.x - L), q.y); float r = length(e);
  if (mode == 0) { o = vec4(0., 0., 0., C.a * smoothstep(hw + soft, hw - soft, r)); return; }
  float px = 1. / V.x, al = smoothstep(hw + px * .6, hw - px * .6, r) * C.a; if (al <= 0.) discard;
  vec2 T = vec2(N.y, -N.x), m = (N * e.y + T * e.x) / hw; float grain = vn(vec2(q.x * .05, q.y * 1.7 + 30.)) * .7 + vn(vec2(q.x * .4, q.y * 4.)) * .3;
  vec2 s = w * V.x + V.yz; vec3 l = texture(li, vec2(s.x / SW, 1. - s.y / V.w)).rgb, c; float lam = lamp(w), hot = wave(H0) + wave(H1) + H0.w, wd = H1.w;
    vec3 teak = vec3(0);                              // oiled rosewood: dark veins drawn out along the rail
    if (wd > 0.) { float v = vn(vec2(q.x * .016 + 3., q.y * .55 + 9. + lay * 7.)), g = vn(vec2(q.x * .09, q.y * 3.1 + lay * 30.)); teak = mix(vec3(.50, .235, .145), vec3(.19, .072, .058), smoothstep(.30, .85, v) * .62 + .22 * g); }
  if (mode == 1) {                                // the top face, running into the wall
    vec2 up = N * (N.y < 0. ? 1. : -1.); vec3 nn = normalize(vec3(up + T * clamp(e.x / hw, -1., 1.), .30));
    float d = clamp(dot(nn, normalize(vec3(-.42, -.80, .42))), 0., 1.);
    float sky = .30 + .55 * smoothstep(0., .30, lay) - .42 * gs(lay - .58, .20) + .75 * smoothstep(.70, 1., lay);   // polished: bands of dark and bright
    c = C.rgb * (.07 + .80 * d * d) * sky * (.90 + .20 * grain) * lam + vec3(1., .90, .70) * d * d * .16 * smoothstep(.86, 1., lay) * lam;
    if (wd > 0.) c = mix(c, teak * (.16 + .95 * d * d) * lam + vec3(1., .86, .68) * d * d * (.10 * smoothstep(.30, .05, lay) + .13 * smoothstep(.86, 1., lay)) * lam, wd);
    c += (C.rgb * .7 + .3) * l * 1.7 * (.35 + .65 * d);
  } else {                                        // the front: a satin face with polished edges
    float b = smoothstep(.40, 1., r / hw); vec3 nn = normalize(vec3(m * (.16 + .95 * b), 1. - .62 * b));
    vec3 h = normalize(vec3(LAMP.xy + (vec2(-.5, -.2) * B.xy - w) / 1500., 1.56)); float th = dot(vec3(T, 0.), h), sheen = pow(max(0., 1. - th * th), 9.);   // brushed lengthwise, so the sheen wanders as it bends
    c = brass(nn, C.rgb, grain) * lam * .8 + mix(C.rgb, vec3(1., .92, .76), .4) * sheen * (.16 + .34 * smoothstep(.75, -.25, m.y)) * (.75 + .5 * grain) * lam * (1. - b * .5);
    if (wd > 0.) { float k = max(0., dot(nn, normalize(vec3(-.45, -.62, .9)))); vec3 t = teak * (.30 + .85 * k) * lam + vec3(1., .90, .76) * (pow(k, 26.) * .30 + sheen * .05) * lam; t = mix(t, c * 1.1, gs(e.y - .2, .85) * step(0., q.x) * step(q.x, L)); c = mix(c, t, wd); }   // with a brass thread let into the front
    c += C.rgb * l * (.75 + .5 * b); c *= 1. - .45 * smoothstep(.2, 1., m.y);
  }
  c += (C.rgb * .6 + vec3(.5, .42, .30)) * hot;
  o = vec4(c, 1.) * al;
}`;

const BEAD_VS = HEAD + PLACE + `
in vec2 a; in vec4 i0, i1; out vec2 q; flat out vec4 f0, f1;
void main(){ q = a * 1.04; gl_Position = place(i0.xy + q * i0.z); f0 = i0; f1 = i1; }`;
const BEAD_FS = HEAD + `
in vec2 q; flat in vec4 f0, f1; out vec4 o; uniform sampler2D at, li, bg; uniform vec4 V; uniform float SW, lod; uniform vec3 C[5];
vec2 uv(vec2 w){ w = w * V.x + V.yz; return vec2(w.x / SW, 1. - w.y / V.w); }
void main(){
  float aa = 1.3 / (f0.z * V.x), r = length(q), e = smoothstep(1., 1. - aa, r); if (e <= 0.) discard;
  vec2 n = q * min(1., .995 / max(r, 1e-3)); float r2 = dot(n, n), z = sqrt(1. - r2), t = f0.w, ci = mod(t, 5.); vec3 k = C[int(ci)];
  vec2 p = mat2(f1.x, -f1.y, f1.y, f1.x) * n; p = clamp(p / 1.06, -.98, .98) * .5 + .5;
  vec4 pat = textureLod(at, (vec2(ci, floor(t / 5.)) + p) / vec2(5., ${STYLES}.), lod);
  float nl = dot(vec3(n, z), LAMP);
  // behind the glass the wall stands on its head
  vec2 b = f0.xy - n * f0.z * (1.1 + 2.2 * r2 * r2); vec4 l = texture(li, uv(b)); vec3 back = texture(bg, uv(b)).rgb * mix(.45, 1.15, l.a) + l.rgb * .55;
  vec3 near = texture(li, uv(f0.xy + n * f0.z * 1.3)).rgb;
  float wrap = .56 + .58 * clamp(nl * .75 + .32, 0., 1.);
  vec2 cq = n - vec2(.38, .50); cq = vec2(cq.x * .8 - cq.y * .6, cq.x * .6 + cq.y * .8);
  float ca = exp(-(cq.x * cq.x * 3. + cq.y * cq.y * 12.)), cs = exp(-dot(cq, cq) * 42.);
  vec3 c = pat.rgb * wrap * 1.12 + back * (1. - pat.a) * .85, tint = mix(k, vec3(1., .92, .82), .12);
  c += tint * ca * (.34 + .36 * (1. - pat.a)) + mix(tint, vec3(1., .95, .88), .6) * cs * .46;
  float f = r2 * r2 * r2; c *= 1. - .80 * f * (1. - .40 * clamp(nl + .2, 0., 1.)); c *= 1. - .34 * gs(length(n - vec2(-.20, -.30)) - .0, .62) * (1. - pat.a * .4);
  c += near * f * .75 + vec3(1., .82, .70) * f * r2 * (.05 + .42 * clamp(nl + .05, 0., 1.));
  c += vec3(1., .74, .46) * f * smoothstep(.35, .95, n.y) * .16;      // warm brass from below
  vec3 R = 2. * z * vec3(n, z) - vec3(0, 0, 1), X = vec3(.746, .0, .666), Y = cross(LAMP, X); float h = dot(R, LAMP); vec2 s = vec2(dot(R, X), dot(R, Y)) / max(h, .05);
  vec2 bx = abs(s) - vec2(.22, .34); float sd = length(max(bx, 0.)) + min(max(bx.x, bx.y), 0.) - .14, sa = .07 + aa * 2.4, sp = step(.05, h) * smoothstep(sa, -sa, sd);
  c = mix(c, vec3(1., .965, .91), sp * .84); c += vec3(1., .88, .76) * exp(-max(sd, 0.) * 6.) * step(.05, h) * .09;
  c += f1.z * (tint * .55 * exp(-r2 * .9) + vec3(1., .80, .56) * exp(-r2 * 4.) * .55);
  c = mix(c, 1. - .32 * exp(-(c - .68) * 3.125), step(.68, c));
  o = vec4(c, 1.) * e * f1.w;
}`;

// Brass bells on the wall: a polished dome on a turned rim. The dome mirrors the lamp and the coloured light of the marbles near it.
const PEG_VS = HEAD + PLACE + `
in vec2 a; in vec4 i0, i1; out vec2 q, w; flat out vec4 f0, f1; void main(){ q = a * 1.04; vec2 p = a * 1.04; w = i0.xy + p * i0.z; gl_Position = place(w); f0 = i0; f1 = i1; }`;
const PEG_FS = HEAD + LIGHT + `
in vec2 q, w; flat in vec4 f0, f1; out vec4 o; uniform sampler2D li; uniform vec4 V; uniform float SW;
void main(){
  float R = f0.z, r = length(q), aa = 1.2 / (R * V.x), e = smoothstep(1., 1. - aa, r) * f1.y; if (e <= 0.) discard;
  vec2 d = q / max(r, 1e-3), s = w * V.x + V.yz; vec3 l = texture(li, vec2(s.x / SW, 1. - s.y / V.w)).rgb, tint = mix(vec3(.96, .62, .31), vec3(1., .78, .44), f1.z), c; float lam = lamp(w);
  if (f0.w > .5) { float up = clamp(-d.y, 0., 1.); c = tint * (.10 + .62 * up * up * smoothstep(1., -.6, d.x)) * lam * .9 + tint * l * .9; }   // the side, running into the wall
  else {
    float big = smoothstep(15., 26., R), px = 1. / (R * V.x), x = r / .80;            // slope of the surface, outwards positive
    float dome = .10 + 1.15 * x * x * x, rim = .10 + 1.7 * smoothstep(.93, 1., r) - .8 * smoothstep(.88, .82, r), knob = 1.5 * pow(r / .15, 2.);
    float g = mix(mix(dome, rim, smoothstep(.79 - px, .81 + px * 2., r)), knob, smoothstep(.15 + px * 1.5, .15 - px * 1.5, r)); g = mix(1.7 * r * r * r + .12 * r, g, big);
    vec3 n = normalize(vec3(d * g, 1.)), h = normalize(vec3(LAMP.xy, LAMP.z + 1.)), W = vec3(1., .93, .80); float k = dot(n, h), up = dot(d, vec2(-.60, -.80));
    c = brass(n, tint, .5) * lam * 1.12;
    c += W * (smoothstep(.972, .992, k) * .55 + smoothstep(.86, 1., k) * .10) * lam * (r < .15 ? 1. : .8);      // the lamp, a soft oval on the shoulder of the dome
    c += tint * pow(.5 + .5 * cos(2. * (atan(q.y, q.x) + .92)), 9.) * .16 * lam * big * smoothstep(.15, .5, r) * smoothstep(.82, .7, r);   // the turning marks fan the light out
    vec2 m = (w + n.xy * R * 2.6) * V.x + V.yz; l += texture(li, vec2(m.x / SW, 1. - m.y / V.w)).rgb * 1.1; c += tint * l * (.55 + .5 * g);
    c *= 1. - big * (.62 * gs(r - .815, .014 + px) + .40 * gs(r - .165, .016 + px) + .16 * gs(r - .70, .008 + px) + .12 * gs(r - .655, .006 + px));
    c += W * big * gs(r - .955, .022) * (.60 * pow(max(up, 0.), 3.) + .16 * pow(max(-up, 0.), 4.)) * lam;
    c += (tint * .5 + vec3(.5, .40, .28)) * f1.x * (.35 + .65 * exp(-r * r * 2.));
  }
  o = vec4(c, 1.) * e;
}`;

// The glass bowl on its brass foot. pass 0 lies behind the marbles, pass 1 in front of them.
const BOWL_FS = HEAD + LIGHT + `
in vec2 p; out vec4 o; uniform vec4 V; uniform float D, glow; uniform int pass; uniform sampler2D li; uniform float SW;
void main(){
  vec2 q = vec2(p.x, p.y - B.z); float a = B.w, ax = abs(q.x), u = min(ax / a, 1.), px = 1. / V.x, sgn = q.x < 0. ? -1. : 1.;
  float f = D * (1. - pow(u, ${BP})), sl = D * ${BP} / a * pow(u, ${BP - 1}), cs = 1. / sqrt(1. + sl * sl), d = (f - q.y) * cs, th = mix(7., 16., smoothstep(1., .1, u));
  float ra = a + 7., ry = a * .046; vec2 rp = vec2(q.x / ra, q.y / ry); float rl = length(rp), rd = (rl - 1.) * rl / max(1e-4, length(rp / vec2(ra, ry)));
  float below = smoothstep(-px, px, q.y - ry * sqrt(max(0., 1. - u * u)) * (pass == 0 ? -1. : 1.)), wid = smoothstep(px, -px, ax - ra);
  float inside = smoothstep(-px, px, d) * below * wid, wall = smoothstep(px, -px, d) * smoothstep(-px, px, d + th) * smoothstep(-px, px, q.y) * smoothstep(a + 1., a - 1., ax);
  float rim = smoothstep(1.5 + px, 1.5 - px, abs(rd)) * smoothstep(ra + 2., ra, ax), lam = lamp(p); vec2 s = p * V.x + V.yz; vec3 l = texture(li, vec2(s.x / SW, 1. - s.y / V.w)).rgb;
  vec3 c = vec3(0); float al = 0.; const vec3 K = vec3(1., .90, .78);
  if (pass == 0) {
    al = inside * .22 * smoothstep(0., 40., d); c += inside * (vec3(.075, .042, .052) * smoothstep(60., 0., d) + l * .10);
    c += K * rim * step(q.y, 0.) * (.10 + .42 * gs(q.x + a * .52, a * .26) + .16 * gs(q.x - a * .72, a * .12));
    c += glow * vec3(1., .72, .46) * inside * .30 * smoothstep(D * 1.1, 0., abs(q.y - D * .7));
    o = vec4(c, al) ; return;
  }
  // foot: a turned brass ring
  float fx = a * .24, fy = q.y - D - 9., fe = ax - fx + 3. * smoothstep(9., 0., fy), fm = smoothstep(px, -px, fe) * smoothstep(-px, px, fy) * smoothstep(px, -px, fy - 13. - 2.5 * sqrt(max(0., 1. - q.x * q.x / (fx * fx))));
  vec3 n = normalize(vec3(clamp(q.x / fx, -1., 1.) * .96, .12 * (fy - 6.) / 6., sqrt(max(.02, 1. - .92 * q.x * q.x / (fx * fx)))));
  c += brass(n, vec3(.98, .64, .35), .5) * (lam + .5) * (1. - .5 * gs(fy - 6., 1.1)) * fm * (1. - .5 * smoothstep(5., 14., fy)); al = fm;
  // the wall of the bowl in section: dark core, bright lips where the light bends
  float w = -d / th, side = sgn < 0. ? 1. : .55; vec3 g = vec3(.070, .038, .052) + l * 1.5;
  float e0 = gs(w - .06, .08), e1 = gs(w - .93, .09);
  g += K * (e1 * (.20 + .60 * gs(q.x + a * .62, a * .34) + .26 * gs(q.x - a * .78, a * .18)) + e0 * (.14 + .46 * gs(q.x + a * .34, a * .40) + .16 * gs(q.x - a * .5, a * .2)) + .16 * gs(w - .5, .22) * gs(q.x - a * .28, a * .30));
  g += vec3(1., .70, .42) * glow * (.30 + .5 * e1);
  c = mix(c, g, wall * .86); al = max(al, wall * .80);
  // reflections on the front of the glass
  float y = q.y / D, pane = smoothstep(-.80, -.775, q.x / a + .10 * y) * smoothstep(-.43, -.455, q.x / a + .16 * y) * smoothstep(8., 9.5, d) * smoothstep(.16, .22, y);
  float pan2 = smoothstep(.60, .612, q.x / a - .10 * y) * smoothstep(.680, .668, q.x / a - .10 * y) * smoothstep(7., 8.5, d) * smoothstep(.16, .22, y);
  float thin = smoothstep(-.405, -.398, q.x / a + .17 * y) * smoothstep(-.372, -.379, q.x / a + .17 * y) * smoothstep(8., 9.5, d) * smoothstep(.16, .22, y);
  c += inside * K * (pane * mix(.20, .05, clamp(y * 1.2, 0., 1.)) + thin * .12 + pan2 * .07) * lam;
  c += inside * (K * (.030 + .075 * smoothstep(.55, .0, y) * gs(q.x + a * .25, a * .7)) + l * .10) + K * rim * step(0., q.y) * (.16 + .80 * gs(q.x + a * .50, a * .22) + .26 * gs(q.x - a * .70, a * .11));
  c += vec3(1., .70, .42) * glow * inside * .10;
  o = vec4(c, al);
}`;

// The glass pipe that feeds the run, and its brass mouth.
const PIPE_FS = HEAD + LIGHT + `
in vec2 p; out vec4 o; uniform vec4 V; uniform vec4 P; uniform int pass;
void main(){
  vec2 q = p - P.xy; float px = 1. / V.x, ax = abs(q.x), r = ${R + 7}., lam = lamp(p) * 1.1; const vec3 K = vec3(1., .90, .78);
  float tube = smoothstep(px, -px, ax - r) * smoothstep(px, -px, q.y + 20.), u = clamp(q.x / r, -1., 1.); vec3 c = vec3(0); float al = 0.;
  if (pass == 0) { al = tube * .30; c = tube * vec3(.07, .038, .05) * (.6 + u * u); o = vec4(c, al); return; }
  float w = smoothstep(r - 4.5, r - 3., ax);
  c = tube * (K * (.55 * gs(u + .62, .055) + .16 * gs(u + .46, .03) + .20 * gs(u - .74, .05)) + w * K * (u < 0. ? .26 : .12) + .02); al = tube * w * .35;
  // mouth: a turned collar with two grooves and a flared lip
  float y = q.y + 30., hw = r + 3.5 + 1.5 * smoothstep(3., 0., abs(y - 2.)) + 3.5 * smoothstep(20., 31., y) - 1.5 * gs(y - 17., 4.) - P.w * .8, m = smoothstep(px, -px, ax - hw) * smoothstep(-px, px, y) * smoothstep(px, -px, y - 31. - 3. * sqrt(max(0., 1. - q.x * q.x / (hw * hw))));
  vec3 n = normalize(vec3(clamp(q.x / hw, -1., 1.) * .97, .34 * smoothstep(17., 24., y) - .30 * smoothstep(25., 31., y) - .6 * smoothstep(2.5, 1.5, y), sqrt(max(.03, 1. - .94 * q.x * q.x / (hw * hw)))));
  vec3 b = brass(n, vec3(1., .68, .37), .5) * lam; b *= 1. - .55 * (gs(y - 7., 1.) + gs(y - 11., 1.)); b += vec3(1., .80, .5) * P.z * (.25 + .5 * smoothstep(6., 31., y)); b += K * .16 * gs(y - 30.5, 1.) * (1. - u * u);
  c = mix(c, b, m); al = mix(al, 1., m);
  o = vec4(c, al);
}`;

// kind 0 soft glow or shadow, 1 spark, 2 ring, 3 soft box
const BLOB_VS = HEAD + PLACE + `
in vec2 a; in vec4 i0, i1; in vec2 i2; out vec2 q; flat out vec4 c; flat out vec3 k;
void main(){ vec2 p = a * i0.zw; float s = sin(i2.y), d = cos(i2.y); p = vec2(p.x * d - p.y * s, p.x * s + p.y * d); gl_Position = place(i0.xy + p); q = a; c = i1; k = vec3(i2.x, i0.zw * V.x); }`;
const BLOB_FS = HEAD + `
in vec2 q; flat in vec4 c; flat in vec3 k; out vec4 o;
void main(){ float r = dot(q, q), g;
  if (k.x < .5) g = max(0., exp(-r * 3.6) - .0273);
  else if (k.x < 1.5) { float l = sqrt(r); g = smoothstep(.26, .16, l) + .42 * max(0., exp(-r * 6.) - .0025); }
  else if (k.x < 2.5) { float l = sqrt(r), w = 2.2 / k.y + .010; g = exp(-pow((l - .90) / w, 2.)) * smoothstep(1., .97, l); }
  else g = smoothstep(1., .25, abs(q.x)) * smoothstep(1., .25, abs(q.y));
  o = c * g; }`;

/* ------------------------------------------------------------------ sound */

// A struck bar: fundamental, its double octave, and a short click of glass. Brass rings on, wood (the deep ones) answers round and short as a marimba.
// What her own hand does is always heard: the marbles leave some voices free for it.
let ringing = 0;
function bar(snd, f, vel, pan, mine, wood = 0) {
  const r = snd.raw(); if (!r || r.ctx.state !== 'running' || ringing > (mine ? 34 : 20)) return;
  const a = r.ctx, t = a.currentTime, out = a.createGain(), wet = a.createGain(), p = a.createStereoPanner ? a.createStereoPanner() : null;
  if (p) { p.pan.value = clamp(pan, -0.8, 0.8); out.connect(p); }
  (p || out).connect(r.bus); wet.gain.value = 0.5; (p || out).connect(wet); wet.connect(r.wet);
  const low = clamp(330 / f, 0.7, 1.5), part = (hz, v, d, type) => {
    const o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.value = hz;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(out); o.start(t); o.stop(t + d + 0.02); return o;
  };
  ringing++; part(f, (wood ? 0.25 : 0.20) * vel * low, (0.7 + 0.5 * low) * (wood ? 0.6 : 1), 'sine').onended = () => { ringing--; out.disconnect(); p?.disconnect(); wet.disconnect(); };
  if (!wood) part(f * 2.005, 0.045 * vel * low, 0.5, 'sine'); part(f * (wood ? 3.95 : 4), (wood ? 0.08 : 0.05) * vel, (wood ? 0.09 : 0.16) + 0.12 * vel, 'sine'); if (f < 900) part(f * 6.3, 0.022 * vel, 0.05, 'triangle');
}
// The soft singing of a rail while something rolls on it.
function hum(snd, f, pan) {
  const r = snd.raw(); if (!r) return null;
  const a = r.ctx, g = a.createGain(), lp = a.createBiquadFilter(), p = a.createStereoPanner ? a.createStereoPanner() : null, os = [];
  g.gain.value = 0; lp.type = 'lowpass'; lp.frequency.value = 700; lp.Q.value = 0.5;
  for (const [hz, v, type] of [[f * 0.998, 0.5, 'triangle'], [f * 1.003, 0.5, 'triangle'], [f * 0.5, 0.35, 'sine']]) { const o = a.createOscillator(), v1 = a.createGain(); o.type = type; o.frequency.value = hz; v1.gain.value = v; o.connect(v1).connect(lp); o.start(); o.ratio = hz / f; os.push(o); }
  lp.connect(g); if (p) { p.pan.value = clamp(pan, -0.7, 0.7); g.connect(p).connect(r.bus); } else g.connect(r.bus);
  return {
    set(v, b) { g.gain.setTargetAtTime(v * 0.085, a.currentTime, 0.06); lp.frequency.setTargetAtTime(400 + b * 1500, a.currentTime, 0.08); },
    tune(hz) { for (const o of os) o.frequency.setTargetAtTime(hz * o.ratio, a.currentTime, 0.02); },
    stop() { const t = a.currentTime; g.gain.setTargetAtTime(0, t, 0.06); for (const o of os) o.stop(t + 0.4); os[0].onended = () => { g.disconnect(); p?.disconnect(); }; },
  };
}

/* ------------------------------------------------------------------ toy */

function create(host, ctx) {
  const snd = ctx.snd, note = snd.note, calm = !!ctx.calm;
  const cv = document.createElement('canvas');
  cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;background:#1B0E18;-webkit-touch-callout:none';
  host.appendChild(cv);
  const pal = ctx.colors.map(hex), CREAM = [1, 0.945, 0.886], LAMPLIGHT = [1, 0.72, 0.45];

  let W = 1, H = 1, dpr = 1, S = 1, half = 500, high = 800, floorY = 760, span = 500;
  const bowl = { a: 400, D: 92, y: 640, glow: 0, sing: 0 }, mouth = { x: -300, y: 44, glow: 0, squeeze: 0 };
  const saved = ctx.saved && typeof ctx.saved === 'object' ? ctx.saved : {}, visits = Number.isInteger(saved.n) && saved.n >= 0 ? saved.n % 1e6 + 1 : 1;
  const mode = (visits * 2) % 5 - 2;                  // each visit leans on another step of the scale

  function layout() {
    W = Math.max(60, host.clientWidth); H = Math.max(60, host.clientHeight);
    S = clamp(Math.sqrt(W * Math.max(200, H - TOP) / 1e6), 0.72, 1.25);
    half = W / S / 2; high = Math.max(360, (H - TOP) / S); floorY = high - (W < 500 ? 46 : 36) / S;
    bowl.a = Math.min(half - 30, 610); bowl.D = clamp(bowl.a * 0.2, 80, 114); bowl.y = floorY - bowl.D - 24;
    mouth.x = -half * 0.52; mouth.y = 40 / S; span = bowl.y - mouth.y;
    bowl.cap = Math.max(12, Math.floor(0.706 * 2 * bowl.a * bowl.D / (Math.PI * R * R) * 0.4));
  }

  /* ---- rails ---- */
  const rails = [], pegs = [], scrA = new Float32Array(MAXP * 2), scrB = new Float32Array(MAXP * 2), verts = new Float32Array((MAXP + 2) * 14);
  let clock = 0, crowd = 0, muted = true, dirty = true, over = false, humming = 0;

  function makeRail() {
    return { pts: new Float32Array(MAXP * 2), wp: new Float32Array(MAXP * 2), n: 0, L: 1, x: 0, y: 0, a: 0, c: 1, s: 0, vx: 0, vy: 0, va: 0, hit: -9, note: 99, f: 440, amp: 0, ph: 0, waves: [{ s: 0, d: 0, a: 0 }, { s: 0, d: 0, a: 0 }], flip: 0, last: 0, glow: 0, roll: 0, held: 0, leave: 0, toss: -9, wood: 0, teak: -1, hum: null, hush: 0, die: 0, fly: false, temp: 0, base: null, gl: null, stale: true };
  }
  // Smooths a stroke with its ends pinned and lays points along it at an even distance.
  function shape(r, src, n, passes) {
    let p = scrA, q = scrB; for (let i = 0; i < n * 2; i++) p[i] = src[i];
    for (let k = 0; k < passes; k++) {
      q[0] = p[0]; q[1] = p[1]; q[n * 2 - 2] = p[n * 2 - 2]; q[n * 2 - 1] = p[n * 2 - 1];
      for (let i = 2; i < n * 2 - 2; i++) q[i] = (p[i - 2] + 2 * p[i] + p[i + 2]) * 0.25;
      const t = p; p = q; q = t;
    }
    let L = 0; for (let i = 2; i < n * 2; i += 2) L += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]);
    const m = clamp(Math.round(L / GAP), 1, MAXP - 2), d = L / m, o = r.pts; let j = 2, at = 0, seg = n > 1 ? Math.hypot(p[2] - p[0], p[3] - p[1]) : 0;
    o[0] = p[0]; o[1] = p[1];
    for (let i = 1; i < m; i++) {
      const want = i * d; while (at + seg < want && j < n * 2 - 2) { at += seg; j += 2; seg = Math.hypot(p[j] - p[j - 2], p[j + 1] - p[j - 1]); }
      const t = seg > 1e-6 ? clamp((want - at) / seg, 0, 1) : 0; o[i * 2] = mix(p[j - 2], p[j], t); o[i * 2 + 1] = mix(p[j - 1], p[j + 1], t);
    }
    o[m * 2] = p[n * 2 - 2]; o[m * 2 + 1] = p[n * 2 - 1]; r.n = m + 1; r.L = Math.max(1, L); r.stale = true; dirty = true;
  }
  function centre(r) {                                 // moves the origin of the rail to its middle
    let x = 0, y = 0; const p = r.pts, e = r.n * 2;
    for (let i = 0; i < e; i += 2) { x += p[i]; y += p[i + 1]; }
    x /= r.n; y /= r.n; for (let i = 0; i < e; i += 2) { p[i] -= x; p[i + 1] -= y; }
    r.x += r.c * x - r.s * y; r.y += r.s * x + r.c * y; r.stale = true; dirty = true;
  }
  function world(r) { const p = r.pts, w = r.wp; for (let i = 0, e = r.n * 2; i < e; i += 2) { w[i] = r.x + r.c * p[i] - r.s * p[i + 1]; w[i + 1] = r.y + r.s * p[i] + r.c * p[i + 1]; } }
  function turn(r, a) { r.a = a; r.c = Math.cos(a); r.s = Math.sin(a); }
  // Long and low on the wall rings deep and is made of wood, short and high rings bright and is made of brass.
  function pitch(r, loud) {
    const y = r.n ? r.y + (r.s * r.pts[r.n & ~1] + r.c * r.pts[(r.n & ~1) + 1]) : r.y;
    const n = clamp(Math.round(4 - 3.1 * Math.log2(Math.max(30, r.L) / 200) - 8 * (y / span - 0.45)), -8, 11) + mode;
    if (n === r.note) return false; r.note = n; r.f = note(n); r.wood = n - mode < 1 ? 1 : 0; r.hum?.tune(r.f); if (loud && !muted) bar(snd, r.f, loud, r.x / half, true, r.wood); return true;
  }
  function kill(r) { if (!r.die) { r.die = 0.001; dirty = true; if (!over && !muted) bar(snd, r.f * 0.5, 0.16, r.x / half, false, r.wood); } }
  function limit() {
    let ink = 0, n = 0; for (const r of rails) if (!r.die && !r.fly) { ink += r.L; n++; }
    for (const r of rails) { if (n <= MAXRAIL && ink <= MAXINK) break; if (r.die || r.fly || r.held || r.drawn) continue; ink -= r.L; n--; kill(r); }
    let k = 0; for (const p of pegs) if (!p.die) k++;
    for (const p of pegs) { if (k <= MAXPEG) break; if (p.die || p.held) continue; k--; p.die = 0.001; }
  }
  // What is drawn belongs to the view it was drawn in. In another view it hangs from the spout and is pushed closer together where there is less room.
  function fit(b) {
    const same = Math.abs(b.w - half * 2) < 2 && Math.abs(b.h - high) < 2, kx = Math.min(1, half * 2 / b.w), ky = Math.min(1, high / b.h);
    return same ? null : { kx, ky, k: Math.sqrt(Math.min(kx, ky)), sx: -b.w * 0.26 };
  }
  function keep(r) { world(r); r.base = { w: half * 2, h: high, p: r.wp.slice(0, r.n * 2) }; }
  function refit(r) {
    const b = r.base, f = fit(b), n = b.p.length / 2; if (n < 2) return;
    r.x = r.y = 0; turn(r, 0); r.n = n; r.pts.set(b.p); r.L = 0; for (let i = 1; i < n; i++) r.L += Math.hypot(b.p[i * 2] - b.p[i * 2 - 2], b.p[i * 2 + 1] - b.p[i * 2 - 1]);
    centre(r);
    if (f) {
      for (let i = 0; i < n * 2; i++) r.pts[i] *= f.k; r.L *= f.k;
      r.x = mouth.x + (r.x - f.sx) * f.kx; r.y = mouth.y + (r.y - mouth.y) * f.ky; inside(r);
    }
    pitch(r); r.stale = dirty = true;
  }
  function inside(r) {
    world(r); let x0 = 1e9, x1 = -1e9, y1 = -1e9, y0 = 1e9;
    for (let i = 0; i < r.n; i++) { const x = r.wp[i * 2], y = r.wp[i * 2 + 1]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const l = half - EDGE; r.x += x1 - x0 < 2 * l ? Math.max(0, -l - x0) - Math.max(0, x1 - l) : -(x0 + x1) / 2; r.y -= Math.max(0, y1 - bowl.y + 16); if (y0 < 8 && y1 - y0 < span) r.y += 8 - y0; dirty = true;
  }

  function addPeg(x, y, r = 12) { const p = { x, y, r, vx: 0, vy: 0, note: 99, f: 880, amp: 0, hit: -9, glow: 0, held: 0, t: 0, die: 0, temp: 0, alone: 0, leave: 0, base: null }; pegs.push(p); tunePeg(p); return p; }
  function tunePeg(p) { const n = Math.round(mix(11, -3, smooth(8, 46, p.r))) + mode; if (n === p.note) return false; p.note = n; p.f = note(n); return true; }

  /* ---- segments in a grid of cells that wraps around ---- */
  const SEG = 3000, CELL = 46, head = new Int32Array(4096), next = new Int32Array(40000), item = new Int32Array(40000);
  const sx = new Float32Array(SEG), sy = new Float32Array(SEG), ex = new Float32Array(SEG), ey = new Float32Array(SEG), el = new Float32Array(SEG), es = new Float32Array(SEG), er = new Array(SEG).fill(null);
  function grid() {
    dirty = false; head.fill(-1); let n = 0, k = 0;
    for (const r of rails) {
      if (r.die || r.fly) continue; world(r); const w = r.wp, d = r.L / Math.max(1, r.n - 1), m = SKIN + 2;
      for (let i = 0; i < r.n - 1 && n < SEG; i++, n++) {
        const x = w[i * 2], y = w[i * 2 + 1], X = w[i * 2 + 2], Y = w[i * 2 + 3];
        sx[n] = x; sy[n] = y; ex[n] = X - x; ey[n] = Y - y; el[n] = 1 / Math.max(1e-4, ex[n] * ex[n] + ey[n] * ey[n]); es[n] = i * d; er[n] = r;
        const a0 = Math.floor((Math.min(x, X) - m) / CELL), a1 = Math.floor((Math.max(x, X) + m) / CELL), b0 = Math.floor((Math.min(y, Y) - m) / CELL), b1 = Math.floor((Math.max(y, Y) + m) / CELL);
        for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1 && k < 40000; a++) { const c = (b & 63) * 64 + (a & 63); item[k] = n; next[k] = head[c]; head[c] = k++; }
      }
    }
    er.fill(null, n);
  }

  /* ---- marbles ---- */
  const ms = [], spare = [], queue = [];
  let hue = Math.floor(Math.random() * 5);
  const design = () => { hue = (hue + 1 + Math.floor(Math.random() * 3)) % 5; return hue + 5 * Math.floor(Math.random() * STYLES); };
  for (let i = 0; i < 9; i++) queue.push(design());
  let shift = 0, drip = BEAT - 0.35, released = 0, flush = 0, flushAt = 0, lastClick = -1, lastRub = 0, rolling = 0;

  function addMarble(x, y, c) {
    const m = spare.pop() || {}; m.x = m.px = x; m.y = m.py = y; m.vx = m.vy = m.w = 0; m.a = m.pa = Math.random() * 6.28; m.c = c; m.on = null; m.onT = -9; m.hx = m.hy = 0; m.rest = 0; m.ax = x; m.ay = y;
    m.age = 0; m.out = false; m.table = 0; m.in = false; m.die = 0; m.glow = 0; m.note = 2 + mode; m.mark = false; m.dir = Math.random() < 0.5 ? -1 : 1; m.peg = null; m.pairT = -9; m.fresh = false; m.bx = x; m.by = y; m.since = 0; m.tries = 0; m.s = 0; ms.push(m); return m;
  }
  function release(v) {
    const x = mouth.x + (released & 1 ? 2.5 : -2.5), y = mouth.y - 12;
    let free = true;
    for (const m of ms) if (!m.die && Math.hypot(m.x - x, m.y - y) < 2 * R - 1) { free = false; const d = m.x < mouth.x ? -1 : 1; m.vx += d * 90; if (m.rest > 0.4) { m.vy -= 70; m.vx += m.dir * 120; m.dir = -m.dir; } }   // something is in the way: the next marble shoves it aside
    if (!free) return false;
    if (ms.length >= MAXM) { let o = null; for (const m of ms) if (!m.die && (!o || (m.in && !o.in) || (m.in === o.in && m.age > o.age))) o = m; if (o) dissolve(o); return false; }
    const m = addMarble(x, y, queue.shift()); m.fresh = true; m.vy = v; m.w = (Math.random() - 0.5) * 2; queue.push(design()); shift = 2 * R; released++; mouth.glow = Math.max(mouth.glow, 0.35);
    return m;
  }
  function dissolve(m) { if (m.die) return; m.die = 0.001; m.glow = Math.max(m.glow, 0.5); if (!muted && !over) { bar(snd, note(m.note), 0.2, m.x / half); motes(m.x, m.y, 4, 40, pal[m.c % 5]); } }

  function strike(r, m, vn, s) {
    const v = clamp((vn - 20) / 620, 0.03, 1) ** 0.75;
    if (muted) { r.struck = true; return; }
    m.note = r.note; m.glow = Math.max(m.glow, v * 0.55);
    if (clock - r.hit < 0.045 && v < r.last) return;
    r.hit = clock; r.last = v; ring(r, v, s); bar(snd, r.f, (0.16 + 0.84 * v) * 1.4 / (1 + crowd * 0.16), m.x / half, false, r.wood); crowd++; if (v > 0.45) motes(m.x + m.hx * -R, m.y - m.hy * R, 2, 90 * v, LAMPLIGHT);
  }
  function ring(r, v, s) { const h = r.waves[r.flip ^= 1]; h.s = s; h.d = 0; h.a = 0.2 + 0.8 * v; r.amp = Math.max(r.amp * 0.5, v * (calm ? 0.8 : 2.6)); r.ph = 0; r.glow = Math.max(r.glow, v * 0.5); }

  // One contact: x, y point from the surface to the marble. Returns the speed it came in with.
  function touch(m, x, y, pen, svx, svy, e, mu) {
    if (pen > 0) { m.x += x * pen; m.y += y * pen; }
    const vn = (m.vx - svx) * x + (m.vy - svy) * y; if (vn >= 0) return 0;
    const j = -vn * (vn < -90 ? 1 + e : 1); m.vx += x * j; m.vy += y * j;
    const slip = (m.vx - svx) * y - (m.vy - svy) * x + m.w * R, f = clamp(-slip * 0.2857, -mu * j, mu * j);
    m.vx += y * f; m.vy -= x * f; m.w += 2.5 * f / R; return -vn;
  }

  const CN = 16, cnx = new Float32Array(CN), cny = new Float32Array(CN), cd = new Float32Array(CN), cs = new Float32Array(CN), cr = new Array(CN).fill(null);
  function onRails(m) {
    let k = head[(Math.floor(m.y / CELL) & 63) * 64 + (Math.floor(m.x / CELL) & 63)], n = 0, a = -1;
    for (; k >= 0; k = next[k]) {
      const i = item[k], dx = m.x - sx[i], dy = m.y - sy[i], t = clamp((dx * ex[i] + dy * ey[i]) * el[i], 0, 1), x = dx - ex[i] * t, y = dy - ey[i] * t, d2 = x * x + y * y;
      if (d2 >= SKIN * SKIN || n >= CN) continue; const d = Math.sqrt(d2) || 1e-3; cnx[n] = x / d; cny[n] = y / d; cd[n] = d; cs[n] = es[i] + t * GAP; cr[n] = er[i]; if (a < 0 || d < cd[a]) a = n; n++;
    }
    if (a < 0) return;
    let b = -1; for (let i = 0; i < n; i++) if (cnx[i] * cnx[a] + cny[i] * cny[a] < 0.8 && (b < 0 || cd[i] < cd[b])) b = i;
    const x0 = m.x, y0 = m.y; contactRail(m, a, SKIN - cd[a]);
    if (b >= 0) contactRail(m, b, SKIN - cd[b] - (m.x - x0) * cnx[b] - (m.y - y0) * cny[b]);
  }
  function contactRail(m, i, pen) {
    if (pen <= 0) return; const r = cr[i], k = r.held ? 0.7 : 0, v = touch(m, cnx[i], cny[i], Math.min(pen, 9), r.vx * k, r.vy * k, 0.34, 0.45);
    if (r !== m.on || clock - m.onT > 0.09) { if (v > 26 || r !== m.on) strike(r, m, v, cs[i]); }
    if (r !== m.on) m.tries = 0; m.on = r; m.onT = clock; m.hx = cnx[i]; m.hy = cny[i]; m.s = cs[i];
    // A hand drawn line is full of small dips. None of them holds a marble: a slow one creeps on towards the lower end.
    if (cny[i] < -0.3 && !r.held) { const d = downhill(r); if ((m.vy * cnx[i] - m.vx * cny[i]) * d < 110) { m.vx -= cny[i] * d * 420 * STEP; m.vy += cnx[i] * d * 420 * STEP; } }
    const sp = Math.abs(m.vx * cny[i] - m.vy * cnx[i]); r.roll = Math.max(r.roll, Math.min(1, sp / 620)); rolling += sp;
    m.w *= 0.9995;
  }
  const downhill = (r) => { const w = r.wp, e = r.n * 2 - 2; return (w[e + 1] > w[1] ? 1 : -1) * (Math.sign(w[e] - w[0]) || 1); };
  // A rail that has carried a resting marble for too long rings and throws it over its nearest end, next time over the other one. So a cup becomes a fountain, not a stopper.
  function throwOn(m) {
    const r = m.on, w = r.wp, e = r.n * 2 - 2, k = ++m.tries, i = (Math.hypot(w[0] - m.x, w[1] - m.y) < Math.hypot(w[e] - m.x, w[e + 1] - m.y)) === (k % 2 > 0) ? 0 : e, d = Math.sign(w[i] - m.x) || 1;
    const up = clamp(m.y - w[i + 1], 0, 240) + 44 + 12 * k, vy = Math.sqrt(2 * GRAV * up), t = vy / GRAV + 0.24; r.toss = clock; m.vx = clamp((w[i] + d * 34 - m.x) / t, -460, 460) * (0.92 + 0.16 * Math.random()); m.vy = -vy; m.w = d * 12; m.rest = 0; m.y -= 2;
    if (!muted) { ring(r, 0.45, m.s); bar(snd, r.f, 0.34, m.x / half, false, r.wood); m.glow = Math.max(m.glow, 0.5); }
  }
  function onPegs(m) {
    for (let i = 0; i < pegs.length; i++) {
      const p = pegs[i], q = p.r + R, dx = m.x - p.x, dy = m.y - p.y, d2 = dx * dx + dy * dy; if (d2 >= q * q || p.die) continue;
      const d = Math.sqrt(d2) || 1e-3, x = dx / d, y = dy / d, v = touch(m, x, y, Math.min(q - d, 9), 0, 0, 0.72, 0.25);
      if (v > 30 && (m.peg !== p || clock - p.hit > 0.06)) {
        const want = mix(120, 330, smooth(8, 40, p.r)), vn = m.vx * x + m.vy * y; if (vn < want) { m.vx += x * (want - vn); m.vy += y * (want - vn); }   // it answers a little harder than it was hit
        m.peg = p; if (!muted) { const k = clamp(v / 700, 0.12, 1); m.note = p.note; m.glow = Math.max(m.glow, k * 0.6); chime(p, 0.25 + 0.7 * k); if (p.r > 16) wave(p.x, p.y, p.r, p.r + 50 + 60 * k, 0.45 * k); }
      }
      m.hx = x; m.hy = y;
    }
  }
  function chime(p, v, mine) { if (clock - p.hit < 0.03) return; p.hit = clock; p.alone = 0; p.amp = Math.max(p.amp, v); p.glow = Math.max(p.glow, v * 0.8); snd.glass(p.f * (p.f < 700 ? 2 : 1), 0.25 + v * 0.5, p.x / half); bar(snd, p.f, 0.2 + v * 0.6, p.x / half, mine); }
  function inBowl(m) {
    const ax = Math.abs(m.x), g = m.x < 0 ? -1 : 1;
    if (!m.out && ax > bowl.a + 2 && m.y > bowl.y + 4) m.out = true;
    const rx = g * (bowl.a + 2) - m.x, ry = bowl.y - m.y, rd = Math.hypot(rx, ry) || 1;
    if (rd < R + 4) { const v = touch(m, -rx / rd, -ry / rd, R + 4 - rd, 0, 0, 0.3, 0.2); clink(m, v, 6); }
    m.in = false;
    if (m.out) { if (ax < bowl.a + R * 0.5) touch(m, g, 0, bowl.a + R * 0.5 - ax, 0, 0, 0.2, 0.1); }
    else if (ax < bowl.a && m.y > bowl.y - 30) {
      const u = ax / bowl.a, f = bowl.D * (1 - Math.pow(u, BP)), sl = -g * bowl.D * BP / bowl.a * Math.pow(u, BP - 1), l = 1 / Math.sqrt(1 + sl * sl), d = (bowl.y + f - m.y) * l;
      m.in = m.y > bowl.y - 12;
      if (d < R) { const v = touch(m, sl * l, -l, R - d, 0, 0, 0.26, 0.3); clink(m, v, 1); m.hx = sl * l; m.hy = -l; }
    }
    if (m.y > floorY - R) { const v = touch(m, 0, -1, m.y - floorY + R, 0, 0, 0.3, 0.3); if (v > 60 && !muted) { snd.wood(300, clamp(v / 800, 0.1, 0.6), m.x / half); } m.table += STEP; }
  }
  function clink(m, v, n) { if (v > 55 && !muted && clock - lastClick > 0.03) { lastClick = clock; const k = clamp(v / 800, 0.05, 1); snd.glass(note(n + mode + (m.c % 5)), (0.10 + 0.4 * k) / (1 + crowd * 0.06), m.x / half); if (v > 260) snd.thud(0.3 * k, 170, m.x / half); } }

  function step() {
    clock += STEP; const n = ms.length;
    for (let i = 0; i < n; i++) {
      const m = ms[i]; m.px = m.x; m.py = m.y; m.pa = m.a; m.age += STEP;
      if (m.die) { m.y += 24 * STEP; m.a += m.w * STEP; continue; }
      m.vy += GRAV * STEP; const v = Math.hypot(m.vx, m.vy); if (v > 1900) { m.vx *= 1900 / v; m.vy *= 1900 / v; }
      if (m.in) { const k = v < 14 ? 0.95 : 0.9935; m.vx *= k; m.vy *= k; m.w *= k; }
      m.x += m.vx * STEP; m.y += m.vy * STEP; m.a += m.w * STEP;
      if (m.fresh) m.fresh = m.y < mouth.y + 16 && Math.abs(m.x - mouth.x) < 8; else if (m.y < mouth.y + R + 10) { const q = 2 * R + 10, x = m.x - mouth.x, y = Math.max(0, m.y - mouth.y + 28), d = Math.hypot(x, y) || 1; if (d < q) touch(m, x / d, y / d, Math.min(q - d, 6), 0, 0, 0.3, 0.2); }   // the pipe
      // the edge of the screen is the side of the box, and the last bit of it leads into the bowl
      if (Math.abs(m.x) > half - R) { const v = touch(m, m.x < 0 ? 1 : -1, 0, Math.abs(m.x) - half + R, 0, 0, 0.5, 0.05); if (v > 60 && !muted) snd.wood(420, clamp(v / 1400, 0.06, 0.4), m.x / half); }
      if (m.y > bowl.y - 230 && m.y < bowl.y && Math.abs(m.x) > bowl.a - 30 && m.vx * m.x > -320 * Math.abs(m.x)) m.vx -= Math.sign(m.x) * 3200 * STEP;
      onRails(m); if (pegs.length) onPegs(m); if (m.y > bowl.y - 60) inBowl(m); else m.in = false;
      if (m.in) continue;
      // Nothing lies still for ever: first its rail throws it on, in the end it turns into light.
      const gx = m.x - m.ax, gy = m.y - m.ay;
      if (gx * gx + gy * gy > 400) { m.ax = m.x; m.ay = m.y; m.rest = 0; } else if ((m.rest += STEP) > (clock - m.pairT < 0.1 ? 1.2 : 2.2) && m.on && m.tries < 5 && clock - m.onT < 0.05 && !m.on.held && clock - m.on.toss > 0.2) throwOn(m);
      if ((m.since += STEP) > 9) { if (Math.abs(m.x - m.bx) + Math.abs(m.y - m.by) < 90) m.rest = 9; m.since = 0; m.bx = m.x; m.by = m.y; }   // ... also when it only jostles in a queue
      if (m.rest > 6.5 || m.table > 1.3 || m.age > 45) dissolve(m);
    }
    for (let k = 0; k < 3; k++) {
      for (let i = 0; i < n; i++) {
        const a = ms[i]; if (a.die) continue;
        for (let j = i + 1; j < n; j++) {
          const b = ms[j], dx = b.x - a.x; if (dx > 2 * R || dx < -2 * R) continue; const dy = b.y - a.y, d2 = dx * dx + dy * dy; if (d2 >= 4 * R * R || b.die) continue;
          const d = Math.sqrt(d2) || 1e-3, x = dx / d, y = dy / d, p = Math.min((2 * R - d) * 0.5, 4) * 0.9; a.pairT = b.pairT = clock; a.x -= x * p; a.y -= y * p; b.x += x * p; b.y += y * p;
          const vn = (b.vx - a.vx) * x + (b.vy - a.vy) * y; if (vn >= 0) continue;
          const q = -vn * (vn < -70 ? 0.76 : 0.5); a.vx -= x * q; a.vy -= y * q; b.vx += x * q; b.vy += y * q;
          const sl = ((b.vx - a.vx) * -y + (b.vy - a.vy) * x) * 0.02; a.vx -= y * sl; a.vy += x * sl; b.vx += y * sl; b.vy -= x * sl;
          if (k === 0 && vn < -70) clink(a, -vn * 0.8, 6);
        }
        if (k && a.y > bowl.y - 30) inBowl(a);
      }
    }
  }
  function sweepMarbles() {
    for (let i = ms.length - 1; i >= 0; i--) { const m = ms[i]; if (m.die >= 1 || Math.abs(m.x) > half + 60 || m.y > high + 60) { spare.push(m); ms[i] = ms[ms.length - 1]; ms.pop(); } }
  }

  /* ---- light that flies: motes and rings ---- */
  const MOTES = 120, mo = Array.from({ length: MOTES }, () => ({ x: 0, y: 0, vx: 0, vy: 0, t: 1, k: 1, c: CREAM })), rings = Array.from({ length: 14 }, () => ({ x: 0, y: 0, r0: 0, r1: 0, t: 1, a: 0 }));
  let moAt = 0, riAt = 0;
  function motes(x, y, n, v, c) { if (calm) n >>= 1; for (; n > 0; n--) { const m = mo[moAt = (moAt + 1) % MOTES], a = Math.random() * 6.28; m.x = x + Math.cos(a) * 8; m.y = y + Math.sin(a) * 8; m.vx = Math.cos(a) * v * Math.random(); m.vy = Math.sin(a) * v * Math.random() - v * 0.5; m.t = 0; m.k = 0.6 + Math.random() * 0.7; m.c = c; } }
  function wave(x, y, r0, r1, a) { const q = rings[riAt = (riAt + 1) % rings.length]; q.x = x; q.y = y; q.r0 = r0; q.r1 = r1; q.t = 0; q.a = calm ? a * 0.5 : a; }

  /* ---- hands ---- */
  // A finger is a rail being drawn, a bell that grows, a grip on something that is there already, a hand in the bowl, or an open spout.
  const fingers = [], toX = (x) => (x - W / 2) / S, toY = (y) => (y - TOP) / S;
  let touched = false, idle = 0, pouring = false, pourT = 0;
  const made = (id, touch) => ({ id, touch, mode: '', x: 0, y: 0, x0: 0, y0: 0, ax: 0, ay: 0, t: 0, still: 0, r: null, p: null, lx: 0, ly: 0, raw: null, n: 0, tick: 0, temp: 0 });

  function near(x, y) {                                // the rail under a finger, if any
    let best = 15 / S, hit = null;
    for (const r of rails) { if (r.die || r.fly || r.temp) continue; const w = r.wp; for (let i = 0; i < r.n - 1; i++) { const X = w[i * 2 + 2] - w[i * 2], Y = w[i * 2 + 3] - w[i * 2 + 1], dx = x - w[i * 2], dy = y - w[i * 2 + 1], t = clamp((dx * X + dy * Y) / (X * X + Y * Y || 1), 0, 1), d = Math.hypot(dx - X * t, dy - Y * t); if (d < best) { best = d; hit = r; } } }
    return hit;
  }
  function begin(f, x, y) {
    f.x = f.x0 = f.ax = x; f.y = f.y0 = f.ay = y; f.t = f.still = 0;
    if (Math.abs(x - mouth.x) < Math.max(46, 34 / S) && y < mouth.y + 26) { f.mode = 'pour'; pouring = true; pourT = 1; mouth.glow = 1; if (!f.temp) snd.wood(note(-2), 0.5, mouth.x / half); return; }
    for (const p of pegs) if (!p.die && Math.hypot(p.x - x, p.y - y) < Math.max(p.r + 6, 20 / S)) { f.mode = 'peg'; f.p = p; f.lx = p.x - x; f.ly = p.y - y; p.held++; p.leave = 0; p.t = growAt(p.r); chime(p, 0.6, true); wave(p.x, p.y, p.r, p.r + 60, 0.5); return; }
    const r = near(x, y);
    if (r) { if (r.ease) settleRail(r); f.mode = 'grab'; f.r = r; r.held++; r.leave = 0; local(f); r.vx = r.vy = 0; for (const g of fingers) if (g !== f && g.r === r) local(g); bar(snd, r.f, 0.6, r.x / half, true, r.wood); ring(r, 0.7, r.L * 0.5); return; }
    if (y > bowl.y - 12) { f.mode = 'bowl'; bowl.glow = Math.max(bowl.glow, 0.5); snd.glass(note(-3 + mode), 0.7, x / half); snd.glass(note(2 + mode), 0.3, x / half); return; }
    f.mode = 'new';
    if (!f.temp) { const m = marbleAt(x, y); if (m) { flick(m, x); return; } snd.glass(note(9 + mode), 0.35, x / half); snd.tick(0.5, 900); }
    plant(f);
  }
  function plant(f) { const p = f.p = addPeg(f.x0, f.y0, 11); p.temp = f.temp; p.held = 1; }
  // A marble on the run can be poked: it hops, rings its last note, and leaves the finger free to draw or to hold.
  function marbleAt(x, y) { let b = null, bd = Math.max(R + 8, 26 / S); for (const m of ms) if (!m.in && !m.out && !m.die) { const d = Math.hypot(m.x - x, m.y - y); if (d < bd) { bd = d; b = m; } } return b; }
  function flick(m, x) { const d = clamp((m.x - x) / R, -1, 1); m.vx += d * 260 + (Math.random() - 0.5) * 60; m.vy = Math.min(m.vy, 0) - 430; m.w += d * 14; m.rest = m.tries = 0; m.glow = 1; snd.glass(note(m.note), 0.7, m.x / half); bar(snd, note(m.note), 0.4, m.x / half, true); wave(m.x, m.y, R, R + 46, 0.4); }
  const growAt = (r) => { for (let t = 0; t < 2.6; t += 0.05) if (size(t) >= r) return t; return 2.6; };   // where in its growth a bell of this size is
  const size = (t) => 11 + 37 * smooth(0.22, 2.6, t) ** 0.8;
  function local(f) { const r = f.r, x = f.x - r.x, y = f.y - r.y; f.lx = r.c * x + r.s * y; f.ly = r.c * y - r.s * x; }

  function point(f, x, y) {                            // adds to the stroke; round the mouth of the spout it goes outside
    const dx = x - mouth.x, dy = y - mouth.y + 20, d = Math.hypot(dx, dy), q = 78; if (d < q) { const a = d < 1 ? 1.57 : Math.atan2(dy, dx); x = mouth.x + Math.cos(a) * q; y = mouth.y - 20 + Math.sin(a) * q; }
    const a = f.raw, n = f.n, l = half - EDGE; if (Math.abs(x) > l) return; y = clamp(y, 2, bowl.y - 14);   // beyond the edge the line simply stops
    if (n > 1 && Math.hypot(x - a[n * 2 - 4], y - a[n * 2 - 3]) < 6) { a[n * 2 - 2] = x; a[n * 2 - 1] = y; return; }   // the last point is always the finger itself
    if (n && Math.hypot(x - a[n * 2 - 2], y - a[n * 2 - 1]) < 0.5) return;
    if (n >= MAXP - 2) { a.copyWithin(0, 8, n * 2); f.n -= 4; }
    a[f.n * 2] = x; a[f.n * 2 + 1] = y; f.n++;
  }
  function stroke(f, x, y) { const r = makeRail(); r.drawn = true; r.held = 1; r.temp = f.temp; rails.push(r); f.r = r; f.mode = 'draw'; f.raw = new Float32Array(MAXP * 2); f.n = 0; point(f, x, y); }
  // Which end of a gripped rail the finger leaves outwards, if it does: then she is drawing on, not moving the rail. -1, or the index of that end.
  function drawsOn(f, x, y) {
    const r = f.r, w = r.wp, e = r.n * 2 - 2; if (r.held > 1 || f.t > 0.35 || r.n < 3) return -1;
    for (const [i, j] of [[0, Math.min(6, e)], [e, Math.max(0, e - 6)]]) if (Math.hypot(w[i] - f.x0, w[i + 1] - f.y0) * S < 22) { const X = w[i] - w[j], Y = w[i + 1] - w[j + 1]; if ((x - f.x0) * X + (y - f.y0) * Y > 0.25 * Math.hypot(X, Y) * Math.hypot(x - f.x0, y - f.y0)) return i; }
    return -1;
  }
  function moved(f, x, y) {
    f.x = x; f.y = y; const far = Math.hypot(x - f.x0, y - f.y0) * S;
    if (f.mode === 'pour' && f.t < 0.8 && far > 56) { pouring = fingers.some((g) => g !== f && g.mode === 'pour'); stroke(f, mouth.x - clamp((x - f.x0) * 2, -52, 52), mouth.y + 50); }   // led out of the spout: a rail for its marbles
    else if (f.mode === 'grab' && !f.tried && far > 9) { f.tried = true; const r = f.r, i = drawsOn(f, x, y); if (i >= 0) { r.held = 0; r.vx = r.vy = 0; if (r.base) refit(r); world(r); stroke(f, r.wp[i], r.wp[i + 1]); } }
    else if (f.mode === 'bowl' && y < bowl.y - 40) stroke(f, x, y);                                                       // ... or up out of the bowl
    if (f.mode === 'new' && far > 9) {
      if (f.t < 0.9) {                                 // it was the start of a rail
        const p = f.p; f.p = null; if (p) pegs.splice(pegs.indexOf(p), 1); stroke(f, f.x0, f.y0);
      } else if (Math.hypot(x - f.ax, y - f.ay) * S > 11) { f.mode = 'peg'; f.lx = f.p.x - x; f.ly = f.p.y - y; }
    }
    if (f.mode === 'draw') {
      // a fast finger is sampled sparsely: walk the gap in small steps
      const a = f.raw, n = f.n, px = n ? a[n * 2 - 2] : x, py = n ? a[n * 2 - 1] : y, k = Math.min(60, Math.ceil(Math.hypot(x - px, y - py) / 8)); for (let i = k ? 1 : 0; i <= k; i++) point(f, px + (x - px) * i / k, py + (y - py) * i / k);
      f.moved = true;
    }
  }
  function redraw(f, passes) {
    const r = f.r; if (f.n < 2) return;
    shape(r, f.raw, f.n, passes);
    while (r.L > MAXLEN && f.n > 8) { f.raw.copyWithin(0, 2, f.n * 2); f.n--; shape(r, f.raw, f.n, passes); if (Math.random() < 0.3) motes(r.pts[0], r.pts[1], 1, 20, LAMPLIGHT); }   // an endless stroke lets go of its own tail
    r.x = r.y = 0; turn(r, 0); pitch(r, f.temp ? 0 : 0.2);
  }
  function end(f, dropped) {
    const i = fingers.indexOf(f); if (i >= 0) fingers.splice(i, 1);
    const r = f.r, p = f.p;
    if (f.mode === 'pour') { pouring = fingers.some((g) => g.mode === 'pour'); if (!f.temp) snd.wood(note(-4), 0.3, mouth.x / half); }
    if (p) { p.held--; p.vx = p.vy = 0; if (Math.abs(p.x) > half - 4 || p.y < 2) p.die = 0.001; if (f.mode === 'new' && !f.temp) { chime(p, 0.4, true); wave(p.x, p.y, p.r, p.r + 40, 0.35); } p.base = { w: half * 2, h: high, x: p.x, y: p.y, r: p.r }; limit(); }
    if (f.mode === 'draw') {
      redraw(f, 6); r.held = 0; r.drawn = false; r.raw = f.raw; r.rawN = f.n; r.ease = 0.001;
      if (r.L < 30) { rails.splice(rails.indexOf(r), 1); scrap(r); dirty = true; const q = addPeg(f.x0, f.y0); q.temp = f.temp; q.base = { w: half * 2, h: high, x: q.x, y: q.y, r: q.r }; if (!f.temp) chime(q, 0.3, true); limit(); }
      else { pitch(r); ring(r, 0.8, r.L); if (!f.temp) bar(snd, r.f, 0.65, r.x / half, true, r.wood); limit(); }
    }
    if (f.mode === 'grab') {
      r.held--; if (r.held) return;
      const gone = Math.abs(r.x) > half - 10 || r.y < -10 || r.y > high - 30, fast = Math.hypot(r.vx, r.vy) > 750 && (Math.abs(r.x + r.vx * 0.3) > half || r.y + r.vy * 0.3 < 0);
      if ((gone || fast) && !dropped) { r.fly = true; dirty = true; r.vx = Math.abs(r.vx) > 300 ? r.vx : Math.sign(r.x) * 420; r.va = (r.vx > 0 ? 1 : -1) * 2.2; snd.whoosh(0.5, 0.45, false); bar(snd, r.f, 0.35, r.x / half, true, r.wood); }
      else { inside(r); keep(r); r.vx = r.vy = 0; pitch(r); ring(r, 0.5, r.L * 0.5); bar(snd, r.f, 0.45, r.x / half, true, r.wood); }
    }
  }

  // Once per picture: what the hands have done since the last one.
  function hands(dt) {
    for (let i = fingers.length - 1; i >= 0; i--) {
      const f = fingers[i]; f.t += dt; const k = 1 - Math.exp(-dt * 4); f.ax += (f.x - f.ax) * k; f.ay += (f.y - f.ay) * k;
      f.still = Math.hypot(f.x - f.ax, f.y - f.ay) * S < 6 ? f.still + dt : 0;
      const p = f.p, r = f.r;
      if (f.mode === 'new' && !p) { if (f.t > 0.3) plant(f); }
      else if (f.mode === 'new' || f.mode === 'peg') {
        if (f.mode === 'peg') { const x = clamp(f.x + f.lx, -half - 20, half + 20), y = clamp(f.y + f.ly, -20, bowl.y - p.r * 0.5); p.x = mix(p.x, x, 0.7); p.y = mix(p.y, y, 0.7); f.lx *= 0.9; f.ly *= 0.9; }
        if (f.mode === 'new' || f.still > 0.3) {
          p.t += dt; const was = p.r; p.r = Math.max(p.r, size(p.t)); if (p.r > was && tunePeg(p) && !f.temp) { bar(snd, p.f, 0.34, p.x / half, true); p.glow = Math.max(p.glow, 0.5); }
          if (p.t > 2.7) {                             // full grown: it keeps ringing, and its sound pushes the marbles about
            p.t -= 0.72; chime(p, 0.75, true); wave(p.x, p.y, p.r, p.r + 170, 0.7);
            for (const m of ms) { const dx = m.x - p.x, dy = m.y - p.y, d = Math.hypot(dx, dy) || 1, q = clamp(1 - (d - p.r) / 190, 0, 1); if (q > 0 && !m.die) { m.vx += dx / d * 420 * q; m.vy += dy / d * 420 * q; m.glow = Math.max(m.glow, q * 0.5); } }
          }
        }
      } else if (f.mode === 'draw') { if (f.moved) { redraw(f, 6); f.moved = false; } if (f.still > 0.25) { r.amp = Math.max(r.amp, 0.9); r.glow = Math.max(r.glow, 0.5); } }
      else if (f.mode === 'grab' && r.held && !f.led) {
        const g = fingers.find((o) => o !== f && o.r === r), ox = r.x, oy = r.y; let fx = f.x, fy = f.y, lx = f.lx, ly = f.ly;
        if (g) { turn(r, Math.atan2(g.y - f.y, g.x - f.x) - Math.atan2(g.ly - f.ly, g.lx - f.lx)); fx = (fx + g.x) / 2; fy = (fy + g.y) / 2; lx = (lx + g.lx) / 2; ly = (ly + g.ly) / 2; g.led = true; }
        r.x = fx - r.c * lx + r.s * ly; r.y = fy - r.s * lx - r.c * ly;
        const vx = (r.x - ox) / dt, vy = (r.y - oy) / dt; r.vx = clamp(mix(r.vx, vx, 0.45), -2600, 2600); r.vy = clamp(mix(r.vy, vy, 0.45), -2600, 2600);
        if (vx || vy || g) { dirty = true; pitch(r, 0.32); } if (f.still > 0.25) { r.amp = Math.max(r.amp, 1); r.glow = Math.max(r.glow, 0.45); }
      } else if (f.mode === 'bowl') {
        bowl.sing = Math.max(bowl.sing, 0.4 + 0.6 * smooth(0, 1, f.still)); bowl.glow = Math.max(bowl.glow, 0.45);
        for (const m of ms) { const dx = m.x - f.x, dy = m.y - f.y, d = Math.hypot(dx, dy) || 1, q = R + 24; if (d < q && !m.die) { m.x += dx / d * (q - d) * 0.5; m.y += dy / d * (q - d) * 0.5; m.vx += dx / d * 60; m.vy += dy / d * 60; } }
        if (f.still > 0.45 && (f.tick += dt) > 0.16) { f.tick = 0; let b = null, bd = 1e9; for (const m of ms) if (m.in && !m.die) { const d = Math.hypot(m.x - f.x, m.y - f.y); if (d < bd) { bd = d; b = m; } } if (b) dissolve(b); }   // held: the marbles turn to light, one after another
      }
      f.led = false;
    }
  }

  const slot = (id) => { for (let i = 0; i < fingers.length; i++) if (fingers[i].id === id) return fingers[i]; return null; };
  let box = { left: 0, top: 0 }, down = 0;
  function onDown(e) {
    if (over || dead) return; e.preventDefault(); snd.unlock();
    if (!touched) { touched = true; clearTemp(); } idle = 0; rest = 0;
    let f = slot(e.pointerId); if (f) end(f, true); if (fingers.length >= 10) return;
    try { cv.setPointerCapture(e.pointerId); } catch {}
    box = cv.getBoundingClientRect(); f = made(e.pointerId, e.pointerType === 'touch'); fingers.push(f); if (dirty) grid(); begin(f, toX(e.clientX - box.left), toY(e.clientY - box.top));
  }
  // A finger that was let go because the screen turned or the app slept, but is still there, takes hold again.
  function onMove(e) { const f = slot(e.pointerId); if (!f) { if (e.buttons && e.pointerType === 'touch') onDown(e); return; } idle = 0; const c = f.mode === 'draw' && e.getCoalescedEvents ? e.getCoalescedEvents() : null; if (c && c.length > 1) for (const q of c) moved(f, toX(q.clientX - box.left), toY(q.clientY - box.top)); moved(f, toX(e.clientX - box.left), toY(e.clientY - box.top)); }
  // For a touch only a real lift counts, or that no finger is left: Safari cancels pointers that are still there.
  function onUp(e) { const f = slot(e.pointerId); if (f && !(e.type !== 'pointerup' && f.touch && down)) end(f); }
  const stop = (e) => { e.preventDefault(); down = e.targetTouches.length; }, menu = (e) => e.preventDefault();
  const lift = (e) => { down = e.targetTouches.length; if (!down) for (const f of fingers.slice()) if (f.touch) end(f); };
  const ears = [['pointerdown', onDown], ['pointermove', onMove], ['pointerup', onUp], ['pointercancel', onUp], ['lostpointercapture', onUp], ['touchstart', stop], ['touchend', lift], ['touchcancel', lift], ['contextmenu', menu]];
  for (const [k, h] of ears) cv.addEventListener(k, h, { passive: false });

  /* ---- before the first touch: a faint hand draws a rail, and next time opens the spout ---- */
  let ghost = null, demoT = 0, demoN = 0;
  function clearTemp() { if (ghost) { const g = ghost; ghost = null; end(g, true); } for (const r of rails) if (r.temp && !r.die) r.die = 0.001; for (const p of pegs) if (p.temp && !p.die) p.die = 0.001; dirty = true; }
  function emptyWall() {
    let best = -1, bx = 0, by = 0;
    for (let i = 0; i < 40; i++) {
      const x = mix(-half * 0.85, half * 0.3, (i % 8) / 7), y = mouth.y + span * mix(0.3, 0.8, Math.floor(i / 8) / 4); let d = 120;
      for (const r of rails) for (let j = 0; j < r.n; j += 3) for (let k = 0; k < 4; k++) d = Math.min(d, Math.hypot(r.wp[j * 2] - x - k * half * 0.17, r.wp[j * 2 + 1] - y - 20 - k * 12)); for (const p of pegs) d = Math.min(d, Math.hypot(p.x - x - half * 0.26, p.y - y));
      if (d > best) { best = d; bx = x; by = y; }
    }
    return [bx, by];
  }
  // Where a falling marble will be in a moment, if there is room for a rail there.
  function meeting() {
    for (const m of ms) {
      if (m.in || m.out || m.die || m.vy < 60 || clock - m.onT < 0.05) continue; const t = 0.42, x = m.x + m.vx * t, y = m.y + m.vy * t + GRAV * t * t / 2; if (Math.abs(x) > half - EDGE || y > bowl.y - 70) continue;
      let free = true; for (const r of rails) if (!r.die) for (let i = 0; i < r.n && free; i += 2) { const X = r.wp[i * 2], Y = r.wp[i * 2 + 1]; if (Math.hypot(X - x, Y - y) < 64 || (Math.abs(X - m.x) < 40 && Y > m.y && Y < y)) free = false; }
      if (free) return [x, y + SKIN];
    }
    return null;
  }
  // One after another: a rail right under a falling marble, the open spout, a bell in a marble's way.
  function demo(dt) {
    if (idle < 2.5 || (idle > 30 && !ghost)) return; const kind = demoN % 3;
    if (!ghost) {
      demoT += dt; if (demoT < 0) return; let at = kind === 1 ? [mouth.x, mouth.y] : meeting(); if (!at && demoT < 2) return; at ||= emptyWall(); const d = at[0] > 0 ? -1 : 1;
      demoT = 0; ghost = made(null, false); ghost.temp = 1; ghost.dir = d; fingers.push(ghost); if (kind === 1) begin(ghost, ...at); else { ghost.x = ghost.x0 = at[0] - d * (kind ? 20 : 62); ghost.y = ghost.y0 = at[1] + (kind ? 20 : -6); ghost.mode = 'new'; if (kind) plant(ghost); }
    }
    demoT += dt; const t = demoT, g = ghost;
    if (!kind) { const u = 1 - (1 - clamp(t / 1.5, 0, 1)) ** 2; moved(g, g.x0 + g.dir * u * Math.min(330, half * 0.62), Math.min(bowl.y - 20, g.y0 + Math.sin(u * 2.6) * 26 + u * 54)); }
    if (t > (kind === 2 ? 1.6 : 1.9)) { ghost = null; end(g, true); demoN++; demoT = -3.6; }
  }

  /* ---- what happens by itself, once per picture ---- */
  // A scribble is combed out into a curl, a clean line is only eased.
  function finest(r) { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < r.rawN; i++) { const x = r.raw[i * 2], y = r.raw[i * 2 + 1]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } const k = r.L / (Math.hypot(x1 - x0, y1 - y0) + 20); return Math.round(16 + 64 * smooth(2.2, 4, k) + 260 * smooth(3.9, 5.6, k)); }
  function settleRail(r) { r.x = r.y = 0; turn(r, 0); shape(r, r.raw, r.rawN, r.fine || finest(r)); centre(r); keep(r); pitch(r); r.raw = null; r.ease = r.fine = 0; }
  function scrap(r) { r.hum?.stop(); r.hum = null; if (r.gl && G) { gl.deleteBuffer(r.gl.b); gl.deleteVertexArray(r.gl.v); } r.gl = null; }
  function live(dt) {
    for (let i = rails.length - 1; i >= 0; i--) {
      const r = rails[i];
      if (r.ease) { r.ease += dt; if (r.ease > 0.24) settleRail(r); else { r.fine ||= finest(r); shape(r, r.raw, r.rawN, Math.round(mix(6, r.fine, r.ease / 0.24))); } }
      if (r.leave && (r.leave -= dt) <= 0) { r.leave = 0; r.glow = 1; kill(r); }
      if (r.temp && !r.drawn && !r.die && (r.temp += dt) > 3.4) r.die = 0.001;
      if (r.fly) { r.vy += GRAV * dt; r.x += r.vx * dt; r.y += r.vy * dt; turn(r, r.a + r.va * dt); r.die = Math.max(r.die, 0.001); if (Math.abs(r.x) > half + r.L * 0.5 + 60 || r.y > high + r.L) r.die = 1; }
      else if (r.die) r.die += dt / 0.9;
      if (r.die >= 1) { scrap(r); rails.splice(i, 1); dirty = true; continue; }
      r.teak = r.teak < 0 ? r.wood : r.teak + (r.wood - r.teak) * (1 - Math.exp(-dt * 9)); r.ph += dt * (30 + r.f * 0.05); r.amp *= Math.exp(-dt * 5.5); r.glow *= Math.exp(-dt * 4);
      for (const h of r.waves) if (h.a > 0.004) { h.d += dt * 620; h.a *= Math.exp(-dt * 3.4); } else h.a = 0;
    }
    for (let i = pegs.length - 1; i >= 0; i--) { const p = pegs[i]; if (p.temp && !p.held && !p.die && (p.temp += dt) > 3) p.die = 0.001; if (p.leave && (p.leave -= dt) <= 0) { p.leave = 0; p.die = 0.001; }
      if (p.r < 15 && !p.held && !p.die && (p.alone += dt) > 20) p.die = 0.001;   // a small pin that no marble finds
      if (p.die && (p.die += dt / 0.7) >= 1) { pegs.splice(i, 1); continue; } p.amp *= Math.exp(-dt * 7); p.glow *= Math.exp(-dt * 4); }
    for (const m of ms) { m.glow *= Math.exp(-dt * 3.2); if (m.die) m.die += dt / 0.75; }
    for (const m of mo) if (m.t < 1) { m.t += dt / (0.9 * m.k); m.x += m.vx * dt; m.y += m.vy * dt; m.vx *= 1 - 2 * dt; m.vy += (26 - m.vy * 1.5) * dt; }
    for (const q of rings) if (q.t < 1) q.t += dt / 0.7;
    crowd *= Math.exp(-dt * 1.4);                      // about how many strikes there were lately: the more, the softer each
    shift *= Math.exp(-dt * (pouring ? 34 : 16)); bowl.glow *= Math.exp(-dt * 2); bowl.sing *= Math.exp(-dt * 5);
    mouth.glow = pouring ? 1 : mouth.glow * Math.exp(-dt * 4); mouth.squeeze += ((pouring ? 1 : 0) - mouth.squeeze) * (1 - Math.exp(-dt * 20));
    sweepMarbles(); feed(dt); empty(dt); mixSound();
  }
  function feed(dt) {
    if (over) return;
    if (pouring) { pourT += dt; if (pourT > 0.135 && release(250)) { pourT = 0; const n = released % 5; snd.wood(note(3 + mode + n), 0.22, mouth.x / half); } drip = 0; return; }
    if (idle > 40) return;                             // nobody there: the run goes quiet
    drip += dt; if (drip > BEAT) { const m = release(50); if (m) { drip = Math.min(drip - BEAT, 0.1); snd.wood(note(1 + mode), 0.14, mouth.x / half); } }
  }
  function empty(dt) {                                 // a full bowl gives its marbles back as light, each with the last note it played
    if (!flush) { let n = 0; for (const m of ms) if (m.in && !m.die) n++; if (n < bowl.cap || over) return; flush = 1; for (const m of ms) m.mark = m.in; snd.bell(note(-5 + mode), 0.7); snd.bell(note(0 + mode), 0.4, 0, 0.1); }
    bowl.glow = Math.max(bowl.glow, 0.9); flushAt += dt; if (flushAt < 0.07) return; flushAt = 0;
    let b = null; for (const m of ms) if (m.mark && m.in && !m.die && (!b || m.y > b.y)) b = m;
    if (b) dissolve(b); else flush = 0;
  }

  /* ---- sound that lasts ---- */
  let rub = null, sing = null, soundT = 0;
  function mixSound() {
    if (muted || ++soundT % 2) return;
    if (!rub && snd.raw()) { rub = snd.hiss({ freq: 700, q: 1.1 }); sing = snd.pad([note(-10 + mode), note(-5 + mode), note(-3 + mode), note(0 + mode)]); }
    for (const r of rails) {
      const roll = r.die ? 0 : Math.max(r.roll, r.held ? 0.35 : 0); r.roll = 0;
      if (roll > 0.03) { if (!r.hum && humming < 9 && (r.hum = hum(snd, r.f, r.x / half))) humming++; r.hush = 0; if (r.hum) { r.hum.set(roll, roll); r.sung = true; } r.glow = Math.max(r.glow, roll * 0.10); }
      else if (r.hum) { if (r.sung) { r.hum.set(0, 0); r.sung = false; } if (++r.hush > 40) { r.hum.stop(); r.hum = null; humming--; } }
    }
    const v = Math.min(1, rolling / 9000); rolling = 0; lastRub += (v - lastRub) * 0.3; if (lastRub < 0.002) lastRub = 0;
    rub?.set(lastRub * 0.5, 420 + lastRub * 1100); sing?.set(bowl.sing * 0.3, 0.25 + bowl.sing * 0.2);
  }
  function hush() { rub?.set(0); sing?.set(0, 0); lastRub = 0; for (const r of rails) if (r.hum) { r.hum.stop(); r.hum = null; } humming = 0; }

  /* ---- GL ---- */
  const gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  const QM = MAXM + 16, beads = new Float32Array(QM * 8), discs = new Float32Array((MAXPEG + 14) * 6 * 8), blobs = new Float32Array(BLOBS * 10);
  let G = null, lost = false, broken = null, baked = false, nBead = 0, nDisc = 0, nBlob = 0;

  function program(vs, fs, attrs) {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); gl.deleteShader(o); }
    attrs.forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('kugler: ' + gl.getAttachedShaders(p).map((s) => gl.getShaderInfoLog(s)).join('') + gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0;
    for (let i = 0; i < n; i++) { const k = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[k] = gl.getUniformLocation(p, k); }
    gl.useProgram(p); for (const [k, v] of [['at', 0], ['li', 1], ['bg', 2]]) if (u[k]) gl.uniform1i(u[k], v);
    return { p, u };
  }
  function texture(w, h, mip) {
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, mip, gl.RGBA8, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip > 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t;
  }
  function target(t, w, h) { gl.bindFramebuffer(gl.FRAMEBUFFER, t ? G.fb : null); if (t) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.viewport(0, 0, w, h); }
  function bind(unit, t) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); }
  function initGL() {
    G = { fb: gl.createFramebuffer(), w: 0, h: 0 }; for (const r of rails) { r.gl = null; r.stale = true; }
    G.room = program(QUAD_VS, ROOM_FS, ['a']); G.screen = program(QUAD_VS, SCREEN_FS, ['a']); G.rail = program(RAIL_VS, RAIL_FS, ['a', 'n', 'k']); G.bead = program(BEAD_VS, BEAD_FS, ['a', 'i0', 'i1']);
    G.peg = program(PEG_VS, PEG_FS, ['a', 'i0', 'i1']); G.bowl = program(BOX_VS, BOWL_FS, ['a']); G.pipe = program(BOX_VS, PIPE_FS, ['a']); G.blob = program(BLOB_VS, BLOB_FS, ['a', 'i0', 'i1', 'i2']);
    const qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const vao = (data, sizes) => {
      const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      let b = null; if (data) { b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW); sizes.forEach((_, i) => { gl.enableVertexAttribArray(i + 1); gl.vertexAttribDivisor(i + 1, 1); }); }
      return { v, b, sizes, stride: sizes.reduce((a, c) => a + c, 0) * 4 };
    };
    G.quad = vao(null, []); G.beads = vao(beads, [4, 4]); G.discs = vao(discs, [4, 4]); G.blobs = vao(blobs, [4, 4, 2]);
    const c = new Float32Array(15); pal.forEach((k, i) => c.set(k, i * 3)); gl.useProgram(G.bead.p); gl.uniform3fv(G.bead.u.C, c);
    G.tile = (self.devicePixelRatio || 1) > 1.3 ? 192 : 128; const pr = program(QUAD_VS, ATLAS_FS, ['a']), w = G.tile * 5, h = G.tile * STYLES;
    G.atlas = texture(w, h, 5); target(G.atlas, w, h); gl.disable(gl.BLEND); gl.useProgram(pr.p); gl.uniform3fv(pr.u.C, c); quad();
    bind(0, G.atlas); gl.generateMipmap(gl.TEXTURE_2D); gl.deleteProgram(pr.p); baked = false;
  }
  function quad() { gl.bindVertexArray(G.quad.v); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  function use(p) {
    gl.useProgram(p.p); const u = p.u; if (u.V) gl.uniform4f(u.V, S * dpr, cv.width / 2, TOP * dpr, cv.height); if (u.SW) gl.uniform1f(u.SW, cv.width); if (u.B) gl.uniform4f(u.B, half, high, bowl.y, bowl.a); return u;
  }
  function bake() {
    baked = true; const w = cv.width, h = cv.height;
    if (G.w !== w || G.h !== h) { for (const t of [G.bg, G.li]) if (t) gl.deleteTexture(t); G.w = w; G.h = h; G.lw = Math.max(8, Math.round(W / 2.4)); G.lh = Math.max(8, Math.round(H / 2.4)); G.bg = texture(w, h, 1); G.li = texture(G.lw, G.lh, 1); }
    gl.disable(gl.BLEND); target(G.bg, w, h); gl.uniform1f(use(G.room).floorY, floorY); quad();
  }

  function upload(r) {
    if (!r.gl) {
      r.gl = { v: gl.createVertexArray(), b: gl.createBuffer() }; gl.bindVertexArray(r.gl.v); gl.bindBuffer(gl.ARRAY_BUFFER, r.gl.b); gl.bufferData(gl.ARRAY_BUFFER, verts.byteLength, gl.DYNAMIC_DRAW);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 28, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 28, 8); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 28, 16); for (let i = 0; i < 3; i++) gl.enableVertexAttribArray(i);
    }
    const p = r.pts, n = r.n, d = r.L / Math.max(1, n - 1); let o = 0;
    for (let i = -1; i <= n; i++) {
      const j = clamp(i, 0, n - 1), a = Math.max(0, j - 1) * 2, b = Math.min(n - 1, j + 1) * 2, tx = p[b] - p[a], ty = p[b + 1] - p[a + 1], l = Math.hypot(tx, ty) || 1;
      for (let s = -1; s < 2; s += 2) { verts[o++] = p[j * 2]; verts[o++] = p[j * 2 + 1]; verts[o++] = -ty / l; verts[o++] = tx / l; verts[o++] = j * d; verts[o++] = s; verts[o++] = i < 0 ? -1 : i === n ? 1 : 0; }
    }
    r.stale = false; r.gl.n = o / 7; gl.bindBuffer(gl.ARRAY_BUFFER, r.gl.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, verts, 0, o);
  }
  // part 0: shadow, 1: top face, 2: front
  function drawRails(part) {
    const u = use(G.rail); gl.uniform1i(u.mode, part);
    if (part === 0) { gl.uniform4f(u.O, 2, -2, 30, 40); gl.uniform4f(u.W, 10, HT, 2.5, 15); } else if (part === 1) { gl.uniform4f(u.O, 0, -9, 0, 3.5); gl.uniform4f(u.W, 14, HT, 1, 1); } else { gl.uniform4f(u.O, 0, 4.5, 0, 4.5); gl.uniform4f(u.W, 1, HT, 1, 1); }
    for (const r of rails) {
      if (r.n < 2) continue; if (r.stale || !r.gl) upload(r);
      const k = (r.fly ? 1 : 1 - smooth(0, 1, r.die)) * (r.temp ? 0.5 : 1), t = clamp((r.note - mode + 8) / 19, 0, 1), c = Math.cos(r.ph) * r.amp;
      gl.uniform4f(u.X, r.c, r.s, r.x, r.y); gl.uniform2f(u.wob, c, r.L);
      if (part === 0) gl.uniform4f(u.C, 0, 0, 0, 0.193 * k);
      else { gl.uniform4f(u.C, mix(0.95, 1, t), mix(0.57, 0.80, t), mix(0.28, 0.46, t), k); const a = r.waves[0], b = r.waves[1]; gl.uniform4f(u.H0, a.s, a.d, a.a * 0.75, r.glow * 0.16 + (r.die && !r.fly ? 0.35 * Math.sin(Math.min(1, r.die) * 3.1) : 0)); gl.uniform4f(u.H1, b.s, b.d, b.a * 0.75, Math.max(0, r.teak)); }
      gl.bindVertexArray(r.gl.v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, r.gl.n, part === 0 ? 10 : part === 1 ? 14 : 1);
    }
  }
  function bead(x, y, c, a, glow, alpha, r = R) { if (nBead >= QM) return; const o = nBead++ * 8, d = beads; d[o] = x; d[o + 1] = y; d[o + 2] = r; d[o + 3] = c; d[o + 4] = Math.cos(a); d[o + 5] = Math.sin(a); d[o + 6] = glow; d[o + 7] = alpha; }
  function disc(x, y, r, side, glow, alpha, t) { const o = nDisc * 8, d = discs; if (o + 8 > d.length) return; nDisc++; d[o] = x; d[o + 1] = y; d[o + 2] = r; d[o + 3] = side; d[o + 4] = glow; d[o + 5] = alpha; d[o + 6] = t; d[o + 7] = 0; }
  function blob(x, y, rx, ry, c, k, a, kind = 0, rot = 0) { if (nBlob >= BLOBS) return; const o = nBlob++ * 10, d = blobs; d[o] = x; d[o + 1] = y; d[o + 2] = rx; d[o + 3] = ry; d[o + 4] = c[0] * k; d[o + 5] = c[1] * k; d[o + 6] = c[2] * k; d[o + 7] = a; d[o + 8] = kind; d[o + 9] = rot; }
  function draws(p, set, from, to) {                   // a run of instances out of one of the three buffers
    if (to <= from) return; use(p); gl.bindVertexArray(set.v); gl.bindBuffer(gl.ARRAY_BUFFER, set.b); let at = from * set.stride;
    set.sizes.forEach((n, i) => { gl.vertexAttribPointer(i + 1, n, gl.FLOAT, false, set.stride, at); at += n * 4; }); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, to - from);
  }
  function fill(set, data, n) { gl.bindBuffer(gl.ARRAY_BUFFER, set.b); if (n) gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, n * set.stride / 4); }
  function box4(p, x0, y0, x1, y1) { const u = use(p); gl.uniform4f(u.Q, x0, y0, x1, y1); return u; }

  const BLACK = [0, 0, 0]; let warm = 0;
  function draw(al) {
    if (!gl || lost || !G) return; if (!baked) bake();
    nBead = nDisc = nBlob = 0; const n = ms.length, mx = mouth.x;
    // --- into the light map: shadows on the wall, and the coloured light that the glass throws into them
    blob(mx + 20, mouth.y - 120, R + 15, 150, BLACK, 0, 0.42, 3); blob(mx + 22, mouth.y + 14, R + 24, 34, BLACK, 0, 0.5);
    blob(bowl.a * 0.07, floorY + 2, bowl.a * 1.02, 24, BLACK, 0, 0.72); blob(8, floorY + 3, bowl.a * 0.36, 11, BLACK, 0, 0.8);
    for (const p of pegs) { const k = 1 - smooth(0, 1, p.die), s = mix(0.6, 1, smooth(8, 40, p.r)); for (let i = 1; i < 5; i++) blob(p.x + i * 6.5 * s, p.y + i * 9 * s, p.r * 1.18 + 5 + i * 2, p.r * 1.18 + 5 + i * 2, BLACK, 0, 0.34 * k); if (p.glow > 0.02) blob(p.x, p.y, p.r * 3.2, p.r * 3.2, LAMPLIGHT, p.glow * 0.45 * k, 0); }
    for (let i = 0; i < n; i++) {
      const m = ms[i], c = pal[m.c % 5], x = mix(m.px, m.x, al), y = mix(m.py, m.y, al), k = 1 - smooth(0, 1, m.die), low = y > bowl.y - 30 && !m.out;
      if (!low) { blob(x + 15, y + 21, R * 1.55, R * 1.55, BLACK, 0, 0.66 * k); blob(x + 21, y + 30, R * 0.95, R * 0.66, c, 0.50 * k, 0, 0, 0.9); blob(x + 21, y + 30, R * 0.42, R * 0.30, CREAM, 0.34 * k, 0, 0, 0.9); }
      else blob(x + 30, floorY + 8 + (x * 7 % 5), 48, 11, c, 0.34 * k, 0);
      blob(x, y, R * 2.7, R * 2.7, c, (0.09 + m.glow * 0.5) * k + (m.die ? 0.5 * k : 0), 0);
    }
    for (const r of rails) if (r.glow > 0.03 && !r.die) for (let i = 2; i < r.n; i += 6) blob(r.x + r.c * r.pts[i * 2] - r.s * r.pts[i * 2 + 1], r.y + r.s * r.pts[i * 2] + r.c * r.pts[i * 2 + 1], 60, 60, LAMPLIGHT, r.glow * 0.07, 0);
    for (const f of fingers) { const k = smooth(0, 0.12, f.t) * (f.temp ? 1.3 : 1); blob(f.x, f.y, 105, 105, LAMPLIGHT, 0.20 * k, 0); }
    if (mouth.glow > 0.02) blob(mx, mouth.y + 8, 90, 90, LAMPLIGHT, mouth.glow * 0.3, 0); if (bowl.glow > 0.02) { blob(0, bowl.y + bowl.D * 0.6, bowl.a * 1.25, 150, LAMPLIGHT, bowl.glow * 0.34, 0); }
    if (sweepY > -1e5) blob(0, sweepY, half * 1.3, 120, LAMPLIGHT, 0.30, 0);
    const b0 = nBlob;
    // --- where glass touches brass: a dark kiss, and the caustic beside it
    for (let i = 0; i < n; i++) { const m = ms[i]; if (clock - m.onT > 0.03 || m.die || m.in) continue; const x = mix(m.px, m.x, al) - m.hx * (R + 1), y = mix(m.py, m.y, al) - m.hy * (R + 1), a = Math.atan2(m.hx, -m.hy), c = pal[m.c % 5]; blob(x - 2, y - 1, 15, 4.5, BLACK, 0, 0.75, 0, a); blob(x + 15 * Math.abs(m.hy), y - 1, 14, 4, c, 0.95, 0, 0, a); blob(x + 14 * Math.abs(m.hy), y - 1, 7, 2.2, CREAM, 0.75, 0, 0, a); }
    const b1 = nBlob;
    for (const m of mo) if (m.t < 1) { const k = Math.min(1, m.t * 8) * (1 - m.t), r = 7 * m.k; blob(m.x, m.y, r, r, m.c, k * 0.9, 0, 1); }
    for (const q of rings) if (q.t < 1) { const e = 1 - (1 - q.t) ** 2.2, r = mix(q.r0, q.r1, e) / 0.9; blob(q.x, q.y, r, r, LAMPLIGHT, q.a * (1 - q.t) ** 1.5 * 0.7, 0, 2); }
    for (const f of fingers) if (f.temp) { blob(f.x, f.y, 24, 24, CREAM, 0.5, 0, 2); blob(f.x, f.y, 30, 30, CREAM, 0.25, 0); }
    // --- brass bells: sides first, faces after the marbles
    for (const p of pegs) { const k = 1 - smooth(0, 1, p.die), d = mix(5, 11, smooth(8, 40, p.r)); for (let i = 0; i < 5; i++) disc(p.x, p.y + 3 - d + d * i / 4, p.r, 1, 0, k * (p.temp ? 0.5 : 1), 0); }
    const d0 = nDisc; for (const p of pegs) { const k = 1 - smooth(0, 1, p.die); disc(p.x, p.y + 3, p.r * (1 + 0.06 * p.amp * Math.sin(clock * 60)), 0, p.glow, k * (p.temp ? 0.5 : 1), clamp((p.note - mode + 3) / 14, 0, 1)); }
    for (let i = 0; i < n; i++) { const m = ms[i]; bead(mix(m.px, m.x, al), mix(m.py, m.y, al), m.c, mix(m.pa, m.a, al), m.glow + (m.die ? 1.2 * smooth(0, 0.4, m.die) : 0), 1 - smooth(0.35, 1, m.die), R * (1 - 0.25 * smooth(0.3, 1, m.die))); }
    for (let i = 0; i < queue.length; i++) { const y = mouth.y - 12 - 2 * R * (i + 1) - shift + 2 * R * 0.2; if (y > -TOP / S - 30) bead(mx + ((released + i) & 1 ? 3 : -3), y, queue[i], queue[i] * 1.7 + (released + i) * 2.1, 0.04, 1); }

    fill(G.blobs, blobs, nBlob); fill(G.beads, beads, nBead); fill(G.discs, discs, nDisc);
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);
    bind(0, G.atlas); bind(1, G.bg); bind(2, G.bg); target(G.li, G.lw, G.lh); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); drawRails(0); draws(G.blob, G.blobs, 0, b0);
    target(null, cv.width, cv.height); bind(1, G.li); gl.disable(gl.BLEND); gl.uniform1f(use(G.screen).warm, warm); quad();
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const by0 = bowl.y - 34, by1 = floorY + 8, bx = bowl.a + 14;
    for (let pass = 0; pass < 2; pass++) {
      let u = box4(G.bowl, -bx, by0, bx, by1); gl.uniform1i(u.pass, pass); gl.uniform1f(u.D, bowl.D); gl.uniform1f(u.glow, bowl.glow); quad();
      u = box4(G.pipe, mx - 38, -TOP / S - 4, mx + 38, mouth.y + 8); gl.uniform1i(u.pass, pass); gl.uniform4f(u.P, mx, mouth.y, mouth.glow, mouth.squeeze); quad();
      if (pass) break;
      drawRails(1); draws(G.peg, G.discs, 0, d0); draws(G.blob, G.blobs, b0, b1); draws(G.bead, G.beads, 0, nBead); drawRails(2); draws(G.peg, G.discs, d0, nDisc);
    }
    draws(G.blob, G.blobs, b1, nBlob);
  }

  /* ---- loop ---- */
  let raf = 0, run = false, last = 0, acc = 0, dead = false, rest = 0, done = null, doneTimer = 0, overT = 0, sweepY = -1e6, call = [];
  let cap = 2, sharp = 2, before = 0, fixed = false, slow = 0, frames = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame); const gap = now - last; last = now; let dt = Math.min(gap / 1000, 0.05); if (Math.abs(dt - 1 / 60) < 0.0025) dt = 1 / 60;
    tick(dt); if (rest < 0.6) draw(acc / STEP);
    if (!fixed && gap < 200 && ++frames > 40) { slow += gap; if (frames === 85) { adapt(slow / 45); frames = slow = 0; } }
  }
  function tick(dt) {
    if (dt <= 0) return; if (!fingers.length || ghost) idle += dt;
    if (!touched && !over) demo(dt);
    hands(dt); if (dirty) grid();
    acc += dt; while (acc >= STEP - 1e-7) { step(); acc = Math.max(0, acc - STEP); }
    live(dt); if (over) ending(dt); warm += ((over ? 1 : 0) - warm) * (1 - Math.exp(-dt / 0.5));
    let busy = fingers.length || over || flush; if (!busy) { for (const m of ms) if (!m.in || m.die || Math.abs(m.vx) + Math.abs(m.vy) > 8) { busy = true; break; } for (const r of rails) if (r.amp > 0.02 || r.die || r.ease) busy = true; for (const p of pegs) if (p.die) busy = true; }
    rest = busy || idle < 41 ? 0 : rest + dt;          // nothing moves: nothing needs drawing
  }
  // An old iPad gets fewer pixels rather than fewer frames. Where that does not help (Low Power Mode is 30 fps), take it back and stop.
  function adapt(avg) {
    if (avg < 24) { before = 0; sharp = cap; return; }
    if (dpr > 1.3) { before = before || avg; cap = Math.max(1.25, dpr - 0.3); } else if (before && avg > before * 0.88) { fixed = true; cap = sharp; } else return;   // all the way down before it is judged: a screen counts in whole frames
    fitCanvas();
  }
  function fitCanvas() { dpr = Math.min(cap, self.devicePixelRatio || 1); const w = Math.round(W * dpr), h = Math.round(H * dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } baked = false; }
  function resize() {
    if (host.clientWidth !== W || host.clientHeight !== H) { for (const f of fingers.slice()) end(f, true); ghost = null; for (const r of rails) if (r.raw) settleRail(r); }
    const w = W, h = H, a = bowl.a, y = bowl.y, d = bowl.D, my = mouth.y, mx = mouth.x; layout(); fitCanvas(); box = cv.getBoundingClientRect();
    if (w === W && h === H) return; rest = 0;
    for (const r of rails) if (r.base) refit(r);
    for (const p of pegs) placePeg(p);
    for (const m of ms) { if (m.in) { m.x *= bowl.a / a; m.y = bowl.y + (m.y - y) * bowl.D / d; } else { m.x = mouth.x + (m.x - mx) * Math.min(1, W / w); m.y = mouth.y + (m.y - my) * (bowl.y - mouth.y) / (y - my); } m.px = m.x; m.py = m.y; m.ax = m.x; }
    grid();
  }
  function placePeg(p) { const b = p.base; if (!b) return; const f = fit(b); p.x = b.x; p.y = b.y; if (f) { p.x = clamp(mouth.x + (b.x - f.sx) * f.kx, -half + 10, half - 10); p.y = clamp(mouth.y + (b.y - mouth.y) * f.ky, 10, bowl.y - p.r - 10); } }

  // The last look: the lamp goes down the wall and every rail answers once, from the top to the bottom.
  function ending(dt) {
    const t0 = overT; overT += dt; const T = 1.35, y = (t) => mix(-60, bowl.y + 60, clamp((t - 0.1) / T, 0, 1)); sweepY = overT < T + 0.3 ? y(overT) : -1e6;
    for (const o of call) if (!o.called && o.at < y(overT)) { o.called = true; if (o.p) { o.p.glow = 1; o.p.amp = 0.8; snd.glass(o.p.f, 0.4, o.p.x / half); } else { ring(o.r, 1, 0); o.r.glow = 1; bar(snd, o.r.f, 0.55, o.r.x / half, true, o.r.wood); } }
    if (t0 < 1.45 && overT >= 1.45) { bowl.glow = 1.3; snd.bell(note(-5 + mode), 0.6); snd.bell(note(0 + mode), 0.45, 0, 0.09); snd.bell(note(2 + mode), 0.3, 0, 0.18); for (const m of ms) { m.glow = Math.max(m.glow, 0.8); if (!m.in) dissolve(m); } }
    if (overT > 1.45) bowl.glow = Math.max(bowl.glow, 1.1 - (overT - 1.45) * 0.5);
    if (overT > 2.4 && done) settle();
  }
  function settle() { clearTimeout(doneTimer); const d = done; done = null; hush(); if (d) d(); }

  const onLost = (e) => { e.preventDefault(); lost = true; G = null; }, onBack = () => { if (dead) return; lost = false; rest = 0; initGL(); };
  cv.addEventListener('webglcontextlost', onLost); cv.addEventListener('webglcontextrestored', onBack);

  /* ---- begin ---- */
  function lay(p, b) { const r = makeRail(); r.base = b || { w: half * 2, h: high, p: Float32Array.from(p) }; refit(r); rails.push(r); return r; }
  // First visit: two rails that are known to work, because a marble has just run through them in secret.
  function firstRun() {
    const rnd = (a, b) => a + Math.random() * (b - a);
    for (let k = 0; k < 14; k++) {
      for (const r of rails) scrap(r); rails.length = 0; const w = half * 2, curve = (x, y, dx, fall, lip) => { const p = []; for (let i = 0; i <= 24; i++) { const t = i / 24; p.push(x + dx * t, y + fall * (t + 0.55 * Math.sin(t * 2.2) * (1 - t)) - lip * t * t * t); } return p; };
      const xa = mouth.x - 52, ya = mouth.y + span * rnd(0.20, 0.27), la = w * rnd(0.34, 0.44), fa = la * rnd(0.16, 0.22), xe = xa + la, xb = Math.min(half - EDGE, xe + rnd(110, 190)), yb = ya + fa + span * rnd(0.12, 0.20), lb = Math.min(w * rnd(0.30, 0.40), xb + half * 0.5), fb = lb * rnd(0.17, 0.24);
      lay(curve(xa, ya, la, fa, 14)); lay(curve(xb, yb, -lb, fb, 12)); grid(); const m = addMarble(mouth.x, mouth.y - 12, 0); m.vy = 50; let ok = false;
      for (let i = 0; i < 2200 && !ok && !m.die && !m.out; i++) { step(); ok = m.in && rails[0].struck && rails[1].struck; }
      ms.length = 0; if (ok) break;
    }
  }
  // Coming back: a handful of hidden marbles run through what she built. The rail where most of them get stuck has had its day, and so have
  // old rails that none of them found, if there are many. They are not gone when she looks: they glow once, say goodbye, and fade.
  function tidy() {
    const away = []; let pass = 0;
    for (; pass < 5 && rails.length > 2; pass++) {
      for (const r of rails) r.struck = false; let n = 0, home = 0; const sat = new Map();
      for (let i = 0; i < 1900; i++) { if (i % 130 === 0 && n < 8) { const m = addMarble(mouth.x + (n & 1 ? 2.5 : -2.5), mouth.y - 12, 0); m.vy = 50; m.fresh = true; n++; } step(); }
      for (const m of ms) if (m.in) home++; else if (m.on && (m.tries || m.rest > 0.4)) sat.set(m.on, (sat.get(m.on) || 0) + 1); ms.length = 0;
      let r = null, most = 0; for (const [q, c] of sat) if (c > most) { most = c; r = q; }
      if (home >= 5 || !r || pass === 4) break; away.push(r); rails.splice(rails.indexOf(r), 1); grid();
    }
    for (let i = 0; i < rails.length && rails.length > 9; i++) if (!rails[i].struck) { away.push(rails[i]); rails.splice(i--, 1); }
    away.forEach((r, i) => { r.leave = 0.5 + i * 0.3; }); rails.unshift(...away); dirty = true;
    for (let i = 0; i < pegs.length - 8; i++) pegs[i].leave = 0.6 + i * 0.2;
  }
  function load() {
    const list = (v, n) => (Array.isArray(v) ? v.slice(0, n) : []), view = (q) => num(q[0]) && num(q[1]) && q[0] > 200 && q[0] < 4000 && q[1] > 200 && q[1] < 4000;
    for (const q of list(saved.r, MAXRAIL)) {
      if (!Array.isArray(q) || !view(q) || q.length < 6 || q.length > MAXP * 2 || !q.every(num)) continue;
      const p = Float32Array.from(q.slice(2, 2 + ((q.length - 2) & ~1)), (v) => clamp(v / 10, -4000, 4000)); let L = 0; for (let i = 2; i < p.length; i += 2) L += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]);
      if (L > 20 && L < MAXLEN * 1.3) lay(null, { w: q[0], h: q[1], p });
    }
    for (const q of list(saved.p, MAXPEG)) if (Array.isArray(q) && view(q) && num(q[2]) && num(q[3]) && num(q[4])) { const p = addPeg(0, 0, clamp(q[4], 7, 46)); p.base = { w: q[0], h: q[1], x: clamp(q[2], -3000, 3000), y: clamp(q[3], -100, 3000), r: p.r }; placePeg(p); }
    if (!rails.length && !pegs.length) firstRun();
    grid(); if (rails.length > 2) tidy();
    for (const q of list(saved.m, 60)) if (Array.isArray(q) && num(q[0]) && num(q[1]) && Number.isInteger(q[2]) && q[2] >= 0 && q[2] < 5 * STYLES) { const m = addMarble(clamp(q[0] / 1000, -0.9, 0.9) * bowl.a, bowl.y + clamp(q[1] / 1000, -0.4, 0.9) * bowl.D, q[2]); m.a = m.pa = num(q[3]) ? q[3] / 100 : 0; }
    if (ms.length) for (let i = 0; i < 400; i++) step();
    for (const m of ms) { m.age = 0; m.glow = 0; } limit(); for (const r of rails) { r.hit = -9; r.amp = r.glow = 0; r.waves[0].a = r.waves[1].a = 0; } clock = 0; muted = false;
  }
  layout(); try { load(); } catch { rails.length = pegs.length = ms.length = 0; muted = true; firstRun(); ms.length = 0; muted = false; }
  fitCanvas(); if (gl) try { initGL(); } catch (e) { lost = true; G = null; broken = e; }

  const go = () => { if (dead || run) return; run = true; rest = 0; last = performance.now(); raf = requestAnimationFrame(frame); };
  return {
    start: go, resume: go,
    pause() { run = false; cancelAnimationFrame(raf); for (const f of fingers.slice()) end(f, true); ghost = null; hush(); },
    resize() { if (dead) return; resize(); draw(1); },
    finish() {
      if (over || dead) return Promise.resolve();
      for (const f of fingers.slice()) end(f, true); ghost = null; clearTemp(); over = true; pouring = false; flush = 0; rest = 0;
      call = rails.filter((r) => !r.die).map((r) => ({ r, at: r.y })).concat(pegs.filter((p) => !p.die).map((p) => ({ p, at: p.y })));
      return new Promise((ok) => { done = ok; doneTimer = setTimeout(settle, 2850); });
    },
    save() {
      for (const r of rails) if (r.raw && !r.drawn) settleRail(r);
      return { v: 1, n: visits, r: rails.filter((r) => r.base && !r.die && !r.temp && !r.leave).map((r) => [Math.round(r.base.w), Math.round(r.base.h), ...Array.from(r.base.p, (v) => Math.round(v * 10))]), p: pegs.filter((p) => p.base && !p.die && !p.temp && !p.leave).map((p) => [Math.round(p.base.w), Math.round(p.base.h), Math.round(p.base.x), Math.round(p.base.y), Math.round(p.r * 10) / 10]), m: ms.filter((m) => m.in && !m.die).map((m) => [Math.round(m.x / bowl.a * 1000), Math.round((m.y - bowl.y) / bowl.D * 1000), m.c, Math.round(m.a % 6.2832 * 100)]) };
    },
    destroy() {
      if (dead) return; dead = true; run = false; cancelAnimationFrame(raf); settle(); rub?.stop(); sing?.stop(); rub = sing = null;
      for (const [k, h] of ears) cv.removeEventListener(k, h); cv.removeEventListener('webglcontextlost', onLost); cv.removeEventListener('webglcontextrestored', onBack);
      gl?.getExtension('WEBGL_lose_context')?.loseContext(); G = null; cv.width = cv.height = 1; cv.remove(); rails.length = pegs.length = ms.length = fingers.length = 0;
    },
  };
}

export default { id: 'kugler', name: 'Kuglebane', create };
