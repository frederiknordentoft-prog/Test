// Water for the sand glass. It has a volume, a surface that carries waves, a slow flow below it, and dye that the flow
// stirs. Sand keeps its own grid: water fills what the sand leaves free, so a handful of sand lifts the surface.
const PER = 2;                                        // cells of water in one drop
const MAXD = 2600, STRIDE = 5;                        // drop: x, y, vx, vy, kind (0-4 colour, 5-9 spray, 10 bubble, 15 what runs out, 16 its spray)
const SPRAY = 5, BUBBLE = 10, OUT = 15;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

/** g: the sand grid, column by column (0 = free). hwt: half width of the glass per row. plug: the row of the shutter. */
export function createWater({ g, W, H, CX, plug, hwt, colors, rnd, calm }) {
  const INK = Array.from({ length: 5 }, (_, c) => { const n = parseInt(String(colors?.[c] || '#4E8FD0').slice(1), 16) || 0; return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; });
  const D = new Float32Array(MAXD * STRIDE); let nd = 0;
  const free = new Int16Array(plug), eta = new Float32Array(W), ev = new Float32Array(W), line = new Uint8Array(W * 2);
  // Dye: two cells to a texel. Flow: four cells to a node.
  const DX = W / 2, DY = plug / 2, NX = Math.ceil(W / 4) + 1, NY = Math.ceil(plug / 4) + 1;
  let dye = new Float32Array(DX * DY * 3), old = new Float32Array(DX * DY * 3); const pix = new Uint8Array(DX * DY * 4).fill(255);
  let u = new Float32Array(NX * NY), v = new Float32Array(NX * NY), u2 = new Float32Array(NX * NY), v2 = new Float32Array(NX * NY);
  const pr = new Float32Array(NX * NY), dv = new Float32Array(NX * NY), open = new Uint8Array(NX * NY);
  const halfAt = Float32Array.from({ length: DY }, (_, r) => hwt[r * 2 + 1] - 1.5);
  const neck = new Float32Array([0.4, 0.5, 0.6]);
  let vol = 0, level = plug, last = 3, fresh = 0, stirred = 0, recount = true, energy = 0, landed = 0, dirty = true, time = 0;

  const surf = (x) => level + eta[clamp(x | 0, 0, W - 1)];
  function measure() {
    if (recount) { recount = false; free.fill(0); for (let x = 0; x < W; x++) for (let y = 0, i = x * H; y < plug; y++, i++) if (g[i] === 0) free[y]++; }
    let left = vol, y = plug - 1;
    while (y >= 0 && left >= free[y]) left -= free[y--];
    level = y < 0 ? 0 : y + 1 - (free[y] ? left / free[y] : 0);
    if (level < 1.5) { vol -= (1.5 - level) * free[1]; level = 1.5; }
  }

  // --- Drops in the air, and bubbles in the water
  function drop(x, y, vx, vy, k) { if (nd >= MAXD) return false; const i = nd++ * STRIDE; D[i] = x; D[i + 1] = y; D[i + 2] = vx; D[i + 3] = vy; D[i + 4] = k; return true; }
  const kick = (x, k) => { for (let d = -5; d <= 5; d++) { const c = (x | 0) + d; if (c > 0 && c < W - 1) ev[c] += k * (1 - Math.abs(d) / 6); } energy = Math.min(1, energy + Math.abs(k) * 0.03); };
  function paint(x, y, c, amount) {                   // amount: cells of new water that arrive here
    const k = INK[c], a = clamp(amount / 20, 0, 1), cx = x / 2 | 0, cy = y / 2 | 0;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const px = cx + i, py = cy + j; if (px < 0 || px >= DX || py < 0 || py >= DY) continue;
      const m = (px * DY + py) * 3, w = a * (i || j ? 0.75 : 1.5); for (let q = 0; q < 3; q++) dye[m + q] += (k[q] - dye[m + q]) * w;
    }
    dirty = true;
  }
  function push(x, y, du, dw, r = 2) {                // stir: du, dw in cells per tick
    const cx = x / 4, cy = y / 4;
    for (let i = Math.max(1, cx - r | 0); i <= Math.min(NX - 2, cx + r + 1); i++) for (let j = Math.max(1, cy - r | 0); j <= Math.min(NY - 2, cy + r + 1); j++) {
      const q = 1 - Math.hypot(i - cx, j - cy) / (r + 0.5); if (q <= 0) continue;
      const n = i * NY + j; u[n] = clamp(u[n] + du * q, -6, 6); v[n] = clamp(v[n] + dw * q, -6, 6);
    }
    stirred = 240;
  }
  function add(x, y, c, amount) {
    if (vol < 60) { const k = INK[c]; for (let m = 0; m < dye.length; m += 3) { dye[m] = k[0]; dye[m + 1] = k[1]; dye[m + 2] = k[2]; } dirty = true; }
    vol += amount; last = c; fresh = 1; landed += amount; stirred = 240; paint(x, y, c, amount);
  }
  function drops(lean) {
    for (let n = nd - 1; n >= 0; n--) {
      const i = n * STRIDE, k = D[i + 4]; let gone = false;
      if (k === BUBBLE) {
        D[i + 2] = D[i + 2] * 0.8 + (rnd() - 0.5) * 0.3; D[i + 3] = D[i + 3] * 0.9 - 0.13; D[i] += D[i + 2]; D[i + 1] += D[i + 3];
        const r = hwt[clamp(D[i + 1] | 0, 0, H)] - 3; D[i] = clamp(D[i], CX - r, CX + r);
        if (D[i + 1] < surf(D[i]) + 1.5 || g[(D[i] | 0) * H + clamp(D[i + 1] | 0, 0, H - 1)] !== 0) gone = true;
      } else {
        const was = D[i + 1]; D[i + 2] = (D[i + 2] + lean) * 0.995; D[i + 3] = (D[i + 3] + 0.36) * 0.992; D[i] += D[i + 2]; const y = D[i + 1] += D[i + 3];
        const r = hwt[clamp(y | 0, 0, H)] - 2.5; if (y > 0 && Math.abs(D[i] - CX) > r) { D[i] = clamp(D[i], CX - r, CX + r); D[i + 2] *= -0.3; }
        const x = D[i], vy = D[i + 3];
        if (was >= plug) { if (y > H - 4) { gone = true; if ((k < SPRAY || k === OUT) && rnd() < 0.25) drop(x, H - 5, (rnd() - 0.5) * 3, -1 - rnd() * 1.6, k === OUT ? OUT + 1 : k + SPRAY); } }
        else if (vol > 40 && y >= surf(x)) {
          gone = true;
          if (k < SPRAY) {
            const s = surf(x); add(x, Math.min(plug - 2, s + 4), k, PER); kick(x, Math.min(0.05, vy * 0.0042) * (rnd() * 1.7 - 0.79)); push(x, s + 6, D[i + 2] * 0.05, vy * 0.05, 1.5);
            if (vy > 3 && rnd() < 0.10) drop(x, s - 1, (rnd() - 0.5) * 3.4, -1.2 - rnd() * 2.2, k + SPRAY);
            if (rnd() < 0.07) drop(x + (rnd() - 0.5) * 8, Math.min(plug - 4, s + 10 + rnd() * 26), 0, 0.6, BUBBLE);
          } else kick(x, 0.1 * rnd() - 0.05);
        } else if (y >= plug - 1 || (y > 0 && g[(x | 0) * H + (y | 0)] !== 0)) { // dry sand drinks it, and it shows up where there is room
          gone = true; if (k < SPRAY) { add(x, Math.min(y, plug - 2), k, PER); if (rnd() < 0.16) drop(x, Math.min(y, plug - 2) - 2, (rnd() - 0.5) * 3, -0.8 - rnd() * 1.6, k + SPRAY); }
        }
      }
      if (gone) { nd--; const j = nd * STRIDE; if (j !== i) for (let q = 0; q < STRIDE; q++) D[i + q] = D[j + q]; }
    }
  }

  // --- The surface: a taut string over the width of the glass that wants to lie level in the room, however the glass leans
  function waves(tilt) {
    const r = Math.max(6, hwt[clamp(level | 0, 0, plug)] - 1), a = Math.ceil(CX - r), b = Math.floor(CX + r), lean = -Math.tan(tilt), soft = calm ? 0.93 : 0.986;
    for (let s = 0; s < 5; s++) {
      for (let x = a; x <= b; x++) { const e = eta[x] - (x - CX) * lean, l = x > a ? eta[x - 1] - (x - 1 - CX) * lean : e, q = x < b ? eta[x + 1] - (x + 1 - CX) * lean : e; ev[x] += (l + q - 2 * e) * 0.62; }
      for (let x = a; x <= b; x++) { ev[x] *= 0.997; eta[x] += ev[x] * 0.9; }
    }
    let sum = 0, mean = 0, e2 = 0; for (let x = a; x <= b; x++) { sum += eta[x]; mean += ev[x]; } sum /= b - a + 1; mean /= b - a + 1;   // the amount sets the height, waves only move it about
    for (let x = a; x <= b; x++) { eta[x] = clamp(eta[x] - sum, -34, 34); ev[x] = clamp((ev[x] - mean) * soft, -3, 3); e2 += ev[x] * ev[x]; }
    for (let x = a + 1; x < b; x++) eta[x] += (eta[x - 1] + eta[x + 1] - 2 * eta[x]) * 0.06;  // the finest ripples go first
    for (let x = 0; x < a; x++) { eta[x] = eta[a]; ev[x] = 0; } for (let x = b + 1; x < W; x++) { eta[x] = eta[b]; ev[x] = 0; }
    energy += (Math.min(1, Math.sqrt(e2 / (b - a + 1)) * 2.2) - energy) * 0.12;
  }

  // --- The flow below: advect, then push the divergence out
  function flow(tilt) {
    for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) {
      const x = i * 4, y = j * 4, n = i * NY + j;
      open[n] = i > 0 && j > 0 && i < NX - 1 && j < NY - 1 && x < W && y < plug - 1 && Math.abs(x - CX) < hwt[y] - 1 && y > surf(x) - 3 && g[x * H + y] === 0 ? 1 : 0;
    }
    for (let i = 1; i < NX - 1; i++) for (let j = 1, n = i * NY + 1; j < NY - 1; j++, n++) {
      if (!open[n]) { u2[n] = v2[n] = 0; continue; }
      const x = clamp(i - u[n] * 0.25, 0, NX - 1.01), y = clamp(j - v[n] * 0.25, 0, NY - 1.01), a = x | 0, b = y | 0, s = x - a, t = y - b, m = a * NY + b, k = m + NY;
      const w0 = (1 - s) * (1 - t), w1 = (1 - s) * t, w2 = s * (1 - t), w3 = s * t;
      u2[n] = (u[m] * w0 + u[m + 1] * w1 + u[k] * w2 + u[k + 1] * w3) * 0.988; v2[n] = (v[m] * w0 + v[m + 1] * w1 + v[k] * w2 + v[k + 1] * w3) * 0.988;
    }
    [u, u2] = [u2, u]; [v, v2] = [v2, v];
    for (let i = 1; i < NX - 1; i++) for (let j = 1, n = i * NY + 1; j < NY - 1; j++, n++) dv[n] = open[n] ? (u[n + NY] - u[n - NY] + v[n + 1] - v[n - 1]) * 0.5 : 0;
    for (let k = 0; k < 12; k++) for (let i = 1; i < NX - 1; i++) for (let j = 1, n = i * NY + 1; j < NY - 1; j++, n++) {
      if (!open[n]) continue; const c = pr[n], L = open[n - NY] ? pr[n - NY] : c, R = open[n + NY] ? pr[n + NY] : c, T = open[n - 1] ? pr[n - 1] : c, B = open[n + 1] ? pr[n + 1] : c;
      pr[n] += ((L + R + T + B - dv[n]) * 0.25 - c) * 1.5;
    }
    for (let i = 1; i < NX - 1; i++) for (let j = 1, n = i * NY + 1; j < NY - 1; j++, n++) {
      if (!open[n]) { pr[n] = 0; continue; } const c = pr[n];
      u[n] -= ((open[n + NY] ? pr[n + NY] : c) - (open[n - NY] ? pr[n - NY] : c)) * 0.5; v[n] -= ((open[n + 1] ? pr[n + 1] : c) - (open[n - 1] ? pr[n - 1] : c)) * 0.5;
    }
  }
  function carry(out) {                               // the dye follows the flow; out: cells per tick that leave through the neck
    const from = Math.max(0, (level - 36) / 2 | 0); old.set(dye);
    for (let c = 0; c < DX; c++) {
      const x = c * 2 + 1, gx = x / 4, a = Math.min(NX - 2, gx | 0), s = gx - a;
      for (let r = from; r < DY; r++) {
        if (Math.abs(x - CX) > halfAt[r] + 3) continue;
        const gy = (r * 2 + 1) / 4, b = gy | 0, t = gy - b, m = a * NY + b, k = m + NY, w0 = (1 - s) * (1 - t), w1 = (1 - s) * t, w2 = s * (1 - t), w3 = s * t;
        let du = u[m] * w0 + u[m + 1] * w1 + u[k] * w2 + u[k + 1] * w3, dw = v[m] * w0 + v[m + 1] * w1 + v[k] * w2 + v[k + 1] * w3;
        if (out) { const q = out / (2 * halfAt[r]), z = (x - CX) / halfAt[r]; dw += q * (1.3 - 0.9 * z * z); du += r ? (x - CX) * (halfAt[r] - halfAt[r - 1]) / (2 * halfAt[r]) * q : 0; }
        if (du * du + dw * dw < 0.0009) continue;     // still water keeps its edges sharp
        const py = clamp(r - dw * 0.5, from, DY - 1.01), hw = halfAt[py | 0] / 2 - 0.5, px = clamp(c - du * 0.5, CX / 2 - hw, CX / 2 + hw - 1), i = px | 0, j = py | 0, p = px - i, q = py - j;
        const o = (i * DY + j) * 3, e = o + DY * 3, n = (c * DY + r) * 3, k0 = (1 - p) * (1 - q), k1 = (1 - p) * q, k2 = p * (1 - q), k3 = p * q;
        for (let z = 0; z < 3; z++) dye[n + z] = old[o + z] * k0 + old[o + 3 + z] * k1 + old[e + z] * k2 + old[e + 3 + z] * k3;
      }
    }
    dirty = true;
  }
  function crown() {                                  // rows that the surface is about to reach take the colour of the top, and of what is being poured
    const k = INK[last], m = 0.24 * fresh;
    for (let c = 0; c < DX; c++) {
      const r = clamp((surf(c * 2) + 4) / 2 | 0, 1, DY - 1); let n = (c * DY + r) * 3;
      for (let j = r - 1; j >= Math.max(0, r - 16); j--) { const t = (c * DY + j) * 3; for (let z = 0; z < 3; z++) dye[t + z] = dye[n + z] + (k[z] - dye[n + z]) * (j === r - 1 ? m : 0); n = t; }
    }
    fresh *= 0.9;
  }

  /** One tick. open: the shutter is open. Returns how many cells ran out. */
  function step(tilt, leak) {
    time++; drops(Math.sin(tilt) * 0.36); let out = 0;
    if (vol > 0) {
      measure();
      if (leak) {
        const sandy = g[CX * H + plug - 3] !== 0; out = Math.min(vol, sandy ? 46 : 30 + 110 * Math.sqrt(clamp((plug - level) / 270, 0, 1)));
        vol -= out; if (vol < 20) vol = 0;
        const m = ((CX / 2 | 0) * DY + DY - 4) * 3; for (let q = 0; q < 3; q++) neck[q] += (dye[m + q] - neck[q]) * 0.2;
        for (let n = 0; n < out / 5; n++) drop(CX + 3.4 * Math.sin(time * 0.5 + n) + (rnd() - 0.5) * 3, plug + 2 + rnd() * 4, (rnd() - 0.5) * 0.24, 3 + rnd() * 0.5, OUT);
        stirred = 60;
      }
      waves(tilt); crown(); dirty = true;
      if (stirred > 0) { stirred--; flow(tilt); carry(out); }
    } else { level = plug; if (energy > 0.001) { eta.fill(0); ev.fill(0); u.fill(0); v.fill(0); energy = 0; } }
    return out;
  }

  // --- Drawing
  let R = null; const part = [0, 0, 0, 0];
  const view = Array.from({ length: Math.ceil(MAXD / 200) + 1 }, (_, n) => D.subarray(0, Math.min(MAXD, n * 200) * STRIDE));
  function init(gl, program, texture, { HEAD, PROFILE, VS_QUAD }) {
    R = { body: program(VS_QUAD, HEAD + PROFILE + `varying vec2 p;uniform sampler2D uL,uD,uM;uniform float uTime,uWarm,uBusy;
float lv(float x){vec2 t=texture2D(uL,vec2((x+.5)/${W}.,.5)).ra;return (t.x*255.*256.+t.y*255.)/128.-64.;}
float sf(float x){x=clamp(x,0.,${W - 1}.);float i=floor(x);return mix(lv(i),lv(min(i+1.,${W - 1}.)),x-i);}
vec3 ink(vec2 q){return texture2D(uD,vec2(q.y/${plug}.,q.x/${W}.)).rgb;}
void main(){
  float dx=p.x-${CX}.,r=hw(p.y),ax=abs(dx);if(p.y>${plug}.+1.||p.y<-8.){discard;}
  vec2 q=p;float over=max(0.,ax-r),t=ho(p.y)-r,fade=1.;
  if(over>0.){float k=over/t;q.x=${CX}.+sign(dx)*(r-1.-k*9.);fade=k<1.?.66*(1.-k)*(1.-k):0.;}  // the thick wall bends the water outwards
  float s=sf(q.x),z=clamp(dx/r,-1.,1.),el=4.6*sqrt(max(0.,1.-z*z))*smoothstep(${plug}.,${plug - 46}.,s);
  float body=smoothstep(s+el-.7,s+el+.7,p.y),top=smoothstep(s-el-.5,s-el+.5,p.y)*(1.-body);
  if(fade<.01||body+top<.01){discard;}
  float deep=max(0.,p.y-s),sl=sf(q.x+3.)-sf(q.x-3.);
  // a lens of water: what lies behind shifts with the surface and bends more towards the sides
  vec2 w=q+vec2(sin(p.y*.09+uTime*1.3)+sin(p.y*.05-uTime*.9+p.x*.04),sin(p.x*.08+uTime*1.1))*(.5+uBusy*2.5);
  vec3 c=ink(w);float g=dot(c,vec3(.33));c=max(vec3(0.),g+(c-g)*1.28);c*=c;
  float sand=texture2D(uM,vec2(p.y/${H}.,p.x/${W}.)).a;
  float cyl=.30+.62*exp(-pow((z+.30)/.42,2.))+.58*exp(-pow((z-.66)/.20,2.));   // lit from the left, and gathered again on the right
  cyl*=.5+.5*smoothstep(0.,10.,r-ax+over);
  float fall=.50+.62*exp(-deep*.012);
  float web=sin(q.x*.13+uTime*.8+sin(q.y*.06+uTime*.5)*2.2)+sin(q.x*.09-q.y*.10-uTime*.7+sin(q.x*.05)*1.7);
  float caustic=pow(max(0.,1.-abs(web)*.9),3.)*exp(-deep*.016)*(.5+.5*uBusy);
  vec3 col=c*cyl*fall*(vec3(1.75,1.6,1.42)+uWarm*.35)+c*caustic*.55*cyl+vec3(.030,.024,.030);
  col+=(c*.8+vec3(.10,.09,.08))*exp(-deep*.22)*.55*(.4+cyl);                      // light caught just under the skin
  col=sqrt(col);
  float a=mix(.84,.40,smoothstep(.3,.9,sand));
  // the skin itself, seen a little from above
  vec3 sky=sqrt(c*1.15+vec3(.075,.06,.06))*(.62+.5*exp(-pow((z+.34+sl*.05)/.34,2.)));
  sky+=vec3(1.,.93,.84)*(.50*exp(-pow((z+.52+sl*.09)/.11,2.))+.20*exp(-pow((z-.55+sl*.07)/.10,2.)));
  float lip=exp(-pow((p.y-s-el)/.75,2.))*(.34+.55*exp(-pow((z+.42)/.24,2.))+.28*exp(-pow((z-.68)/.16,2.)));
  float back=exp(-pow((p.y-s+el)/.6,2.))*.16;
  vec3 o=mix(col,sky,top/(body+top));float al=mix(a,.80,top/(body+top))*min(1.,body+top);
  o*=al;o+=vec3(1.,.93,.86)*(lip+back)*min(1.,body+top);
  gl_FragColor=vec4(o,min(1.,al+lip*.5))*fade;
}`),
      drop: program(HEAD + `attribute vec4 a;attribute float c;uniform vec4 uT;uniform vec2 uRes;uniform vec3 uK[5];uniform vec3 uO;uniform float uLag;varying vec3 k;varying vec4 v;varying vec2 q;
void main(){vec2 p=a.xy+a.zw*uLag;q=p;vec2 s=uT.xy+vec2(p.x*uT.z-p.y*uT.w,p.x*uT.w+p.y*uT.z);float S=length(uT.zw),sp=length(a.zw);
float kind=c>15.5?1.:c>14.5?0.:c>9.5?2.:c>4.5?1.:0.;k=c>14.5?max(vec3(0.),mix(vec3(dot(uO,vec3(.333))),uO,2.1))*.72:uK[int(mod(c,5.)+.5)];float len=kind>1.5?4.+2.5*fract(a.x*.73+1.):kind>.5?3.6:7.4+min(sp*.25,1.5);
v=vec4(a.zw*mat2(uT.z,uT.w,-uT.w,uT.z)/(S*max(sp,.01)),len,kind);gl_PointSize=len*S;gl_Position=vec4(s.x/uRes.x*2.-1.,1.-s.y/uRes.y*2.,0.,1.);}`,
      HEAD + `varying vec3 k;varying vec4 v;varying vec2 q;
void main(){vec2 g=(gl_PointCoord-.5)*v.z;vec3 w=vec3(1.,.95,.88);
if(v.w>1.5){float r=length(g)/(v.z*.5);float e=smoothstep(1.,.86,r);vec2 h=g/v.z-vec2(-.18,-.2);gl_FragColor=vec4(w*(e*smoothstep(.55,.95,r)*.34+exp(-dot(h,h)*160.)*.8),e*.05);return;}
float R=v.w>.5?1.0:3.3,al=dot(g,v.xy),sd=dot(g,vec2(-v.y,v.x)),h=max(0.,v.z*.5-R-.2);vec2 e=vec2(max(abs(al)-h,0.),sd);float d=length(e)/R;
float a=1.-smoothstep(v.w>.5?.55:.30,1.,d);float cyl=.66+.5*exp(-pow((q.x-80.)/62.,2.));
vec3 c=k*cyl*(v.w>.5?1.1:1.0+.10*sin(q.y*.16)-.10*g.x/R)+w*(v.w>.5?.10:.05+.10*exp(-pow((g.x+R*.35)/(R*.45),2.)))*cyl;   // soft drops run together to one jet
gl_FragColor=vec4(c,.92)*a*(v.w>.5?.85:.72);}`) };
    R.line = texture(4, gl.NEAREST); gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE_ALPHA, W, 1, 0, gl.LUMINANCE_ALPHA, gl.UNSIGNED_BYTE, line);
    R.dye = texture(5, gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, DY, DX, 0, gl.RGBA, gl.UNSIGNED_BYTE, pix);
    R.pts = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, R.pts); gl.bufferData(gl.ARRAY_BUFFER, D.byteLength, gl.DYNAMIC_DRAW); R.flat = new Float32Array(INK.flat()); dirty = true;
  }
  /** mid: what is drawn between the water and its drops, the grains on their way down. */
  function draw(mid, gl, quad, BOX, T, width, height, dpr, warm, lag) {
    if (!R) { mid(); return; }
    if (vol > 0) {
      if (dirty) {
        dirty = false;
        for (let x = 0; x < W; x++) { const n = clamp((surf(x) + 64) * 128, 0, 65535) | 0; line[2 * x] = n >> 8; line[2 * x + 1] = n & 255; }
        for (let m = 0, k = 0; m < dye.length; m += 3, k += 4) { pix[k] = dye[m] * 255; pix[k + 1] = dye[m + 1] * 255; pix[k + 2] = dye[m + 2] * 255; }
        gl.activeTexture(gl.TEXTURE4); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, W, 1, gl.LUMINANCE_ALPHA, gl.UNSIGNED_BYTE, line);
        gl.activeTexture(gl.TEXTURE5); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, DY, DX, gl.RGBA, gl.UNSIGNED_BYTE, pix);
      }
      const k = R.body.u; part[0] = BOX[0]; part[1] = Math.max(BOX[1], level - 42); part[2] = BOX[2]; part[3] = plug + 1.5;   // only where there can be water
      quad(R.body, part, T[0], T[1], T[2], T[3], width, height);
      gl.uniform1i(k.uL, 4); gl.uniform1i(k.uD, 5); gl.uniform1i(k.uM, 1); gl.uniform1f(k.uTime, (time % 36000) / 60); gl.uniform1f(k.uWarm, warm); gl.uniform1f(k.uBusy, Math.min(1, energy * 2)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    mid();
    if (nd) {
      const k = R.drop.u; gl.useProgram(R.drop.p); gl.bindBuffer(gl.ARRAY_BUFFER, R.pts); gl.bufferSubData(gl.ARRAY_BUFFER, 0, view[Math.ceil(nd / 200)]); gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, STRIDE * 4, 0); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, STRIDE * 4, 16);
      gl.uniform4f(k.uT, T[0] * dpr, T[1] * dpr, T[2] * dpr, T[3] * dpr); gl.uniform2f(k.uRes, width * dpr, height * dpr); gl.uniform1f(k.uLag, lag); gl.uniform3fv(k['uK[0]'], R.flat); gl.uniform3fv(k.uO, neck); gl.drawArrays(gl.POINTS, 0, nd);
    }
  }

  // --- Kept between visits: the amount, and the dye on a coarse net
  const SX = 15, SY = 23;
  function save() {
    let air = 0; for (let n = 0; n < nd; n++) if (D[n * STRIDE + 4] < SPRAY && D[n * STRIDE + 1] < plug) air += PER;
    if (vol + air < 60) return null; let s = '';
    for (let i = 0; i < SX; i++) for (let j = 0; j < SY; j++) { const m = (i * (DX - 1) / (SX - 1) | 0) * DY + (j * (DY - 1) / (SY - 1) | 0); for (let q = 0; q < 3; q++) s += Math.round(clamp(dye[m * 3 + q], 0, 1) * 35).toString(36); }
    return { v: Math.round(vol + air), d: s };
  }
  function restore(w) {
    if (!w || !(w.v > 0) || w.v > W * H || typeof w.d !== 'string' || w.d.length !== SX * SY * 3) return;
    const a = Array.from(w.d, (c) => parseInt(c, 36) / 35); if (a.some((n) => !(n >= 0))) return;
    for (let c = 0; c < DX; c++) for (let r = 0; r < DY; r++) {
      const x = c * (SX - 1) / (DX - 1), y = r * (SY - 1) / (DY - 1), i = Math.min(SX - 2, x | 0), j = Math.min(SY - 2, y | 0), p = x - i, q = y - j, o = (i * SY + j) * 3, e = o + SY * 3;
      for (let z = 0; z < 3; z++) dye[(c * DY + r) * 3 + z] = a[o + z] * (1 - p) * (1 - q) + a[o + 3 + z] * (1 - p) * q + a[e + z] * p * (1 - q) + a[e + 3 + z] * p * q;
    }
    vol = +w.v; measure();
  }
  return {
    step, drop, add, push, kick, surf, init, draw, save, restore, tint(c) { const m = ((CX / 2 | 0) * DY + clamp((level + 30) / 2 | 0, 0, DY - 1)) * 3 + c; return dye[m] ** 2; },
    sandMoved() { recount = true; }, lost() { R = null; },
    get vol() { return vol; }, get level() { return level; }, get energy() { return energy; }, get landed() { const n = landed; landed = 0; return n; }, get drops() { return nd; },
  };
}
