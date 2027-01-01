// One thread over nothing, drawn where the ground of the simulation is: what one sees sag is what one stands on.
import { FRAME_GLSL, setFrame, type Frame } from '../core/frame';
import { Mesh, type GL } from '../core/gl';
import { clamp, damp, smooth } from '../core/math';
import { rng } from '../core/rng';
import type { Body } from '../sim/body';
import { profileAt, VOID, type PageDef, type Web } from '../sim/page';
import { NIGHT_GLSL } from './dark';
import type { Kit } from './resources';
import { FRONT_GLSL } from './shader';

const STEP = 0.125, HANGERS = 11, HANG = 14, DROPS = 46, FRAYS = 12, FRAY = 6, STRIDE = 8;
/** aAt: place, across -1..1, half the width. aOf: alpha, kind (0 silk, 1 drop, 2 the one that bears), along, how tight. */
export const SILK_VS = FRAME_GLSL + `in vec4 aAt; in vec4 aOf; out vec2 vP; out vec4 vAt; out vec4 vOf; void main(){ vP=aAt.xy; vAt=aAt; vOf=aOf; gl_Position=project(aAt.xy,1.); }`;
export const SILK_FS = FRAME_GLSL + FRONT_GLSL + NIGHT_GLSL + `in vec2 vP; in vec4 vAt; in vec4 vOf; out vec4 o;
void main(){ o=vec4(0.); float m=colour(vP,1.); vec2 to; vec3 lit=lamps(vP,1.,0.,to), light=max(ambient(vP,m)*1.7,vec3(.80,.86,.98))+lit;
  if(vOf.y==1.){ vec2 q=vec2(vAt.z,vOf.z); float d=length(q), a=smoothstep(1.,1.-2.2/(vAt.w*uPpt),d)*vOf.x; // a drop: dark above, the night upside down in it, and one hard light
    vec3 c=mix(vec3(.26,.34,.56),vec3(.80,.90,1.),smoothstep(-.5,.9,q.y))*light+vec3(.9,.97,1.)*smoothstep(.34,.12,length(q-vec2(-.34,-.38)))+lit*.5*smoothstep(.5,1.,d); o=vec4(c*a,a); return; }
  if(vOf.y>1.5){ // the one that bears is twisted from three, and the clearest line there is: pulled hard they lie closer, and one by one they give
    float px=1./(vAt.w*uPpt), best=0., over=-2., tight=vOf.w;
    for(int i=0;i<3;i++){ float k=float(i)*2.0944+vOf.z*mix(5.2,3.4,tight), y=.56*sin(k), z=cos(k), d=abs(vAt.z-y), a=1.-smoothstep(.40-px,.40+px,d); if(a>.3&&z>over){ over=z; best=1.-.55*smoothstep(.10,.42,d); } o.a=max(o.a,a); }
    vec3 c=mix(vec3(.90,.94,1.),vec3(1.,.985,.96),tight)*(.58+.42*best)*(.80+.20*over)*max(light,vec3(.94)); float a=clamp(o.a,0.,1.)*vOf.x; o=vec4(c*a,a); return; }
  float wide=vAt.w*uPpt, core=clamp((1.-abs(vAt.z))*wide/1.1,0.,1.), shine=.62+.38*sin(vOf.z*3.1+uTime*.8+4.*sin(vOf.z*.37)), tight=vOf.w;
  vec3 c=mix(vec3(.72,.80,.97)*shine,vec3(1.),tight)*max(light,vec3(tight)); float a=core*vOf.x*mix(.82,1.,tight)*min(wide/.8,1.); o=vec4(c*a,a*.9); }`;

export class Silk {
  private mesh: Mesh; private v: Float32Array; private idx: Uint16Array; private size = 0; private tri = 0; private last = 0;
  private web: Web; private hang: { u: number; dx: number; len: number; up: boolean; p: number }[] = []; private drops: { u: number; s: number; h: number; /** Shaken off: how far it has fallen, and how fast. */ y: number; v: number }[] = [];
  private tense = 0; /** How far it has come apart, 0..1, around where, and how far it goes. */ private gap = 0; private at = 0; private wide = 2;
  constructor(gl: GL, private kit: Kit, private page: PageDef) {
    const w = (this.web = page.web!), r = rng(53), n = Math.ceil((w.x1 - w.x0) / STEP) + 1;
    for (let i = 0; i < HANGERS; i++) { const up = i % 3 !== 2; this.hang.push({ u: (i + 0.5 + (r() - 0.5) * 0.7) / HANGERS, dx: up ? (r() - 0.5) * 7 : 0, len: up ? 7 + r() * 5 : 0.8 + r() * 1.8, up, p: r() * 6.28 }); }
    for (let i = 0; i < DROPS; i++) this.drops.push({ u: (i + 0.5 * r()) / DROPS, s: 0.045 + 0.075 * r() ** 3, h: i < 12 ? r() : -1, y: 0, v: 0 });
    const verts = (n + HANGERS * HANG + FRAYS * FRAY) * 2 + DROPS * 4;
    this.v = new Float32Array(verts * STRIDE); this.idx = new Uint16Array(verts * 3 + DROPS * 6);
    this.mesh = new Mesh(gl, [4, 4], this.v, this.idx, true);
  }
  get tris() { return this.tri / 3; }
  private vert(x: number, y: number, across: number, half: number, alpha: number, kind: number, along: number, tight: number) { const { v } = this; let i = this.size * STRIDE; v[i++] = x; v[i++] = y; v[i++] = across; v[i++] = half; v[i++] = alpha; v[i++] = kind; v[i++] = along; v[i] = tight; return this.size++; }
  private px = 0; private py = 0;
  /** One more point of the line that is being drawn. join: it hangs on to the one before. */
  private line(x: number, y: number, half: number, alpha: number, along: number, tight: number, join: boolean, kind = 0) {
    const l = Math.hypot(x - this.px, y - this.py) || 1, nx = join ? -(y - this.py) / l : 0, ny = join ? (x - this.px) / l : 1, { idx } = this;
    const a = this.vert(x - nx * half, y - ny * half, -1, half, alpha, kind, along, tight), b = this.vert(x + nx * half, y + ny * half, 1, half, alpha, kind, along, tight), c = a - 2;
    if (join) { idx[this.tri++] = c; idx[this.tri++] = c + 1; idx[this.tri++] = a; idx[this.tri++] = c + 1; idx[this.tri++] = b; idx[this.tri++] = a; }
    this.px = x; this.py = y;
  }
  /** Where feet are on it, and how hard each of them pulls, 0..1. */
  private feet: { x: number; k: number }[] = [];
  update(f: Frame, bodies: readonly Body[]): void {
    const { web: w, page } = this, t = page.things, wide = w.x1 - w.x0, time = f.time, k = f.reducedMotion ? 0.3 : 1;
    this.size = this.tri = 0;
    this.tense = damp(this.tense, t?.strain ?? 0, 9, f.dt);
    // Broken, the two ends run back from the hole and hang; mended, they find each other again.
    this.gap = damp(this.gap, t && t.torn > 0 ? 1 : 0, t && t.torn > 0 ? 7 : 3, f.dt);
    let lo = 1e9, hi = -1e9;
    if (t && t.torn > 0) { for (const [x, q] of page.ground) if (q >= VOID && x >= w.x0 && x <= w.x1) { lo = Math.min(lo, x); hi = Math.max(hi, x); } if (hi > lo) { this.at = (lo + hi) / 2; this.wide = (hi - lo) / 2; } }
    const hole = this.gap > 0.04 ? this.gap * this.wide : 0, at = this.at, tight = this.tense, white = smooth(0.55, 1, tight);
    this.feet.length = 0;
    for (const b of bodies) if (b.mode === 'ground') for (let i = 0; i < b.contactX.length; i++) { const x = b.contactX[i]!; if (b.contactOn[i] && x > w.x0 && x < w.x1) this.feet.push({ x, k: clamp(b.a.footPressure / w.holds, 0.15, 1.2) }); }
    /** Between the feet it runs straight, so at every one of them it has a corner: the harder the sharper. */
    const dent = (x: number) => { let near = 9, k = 0; for (const q of this.feet) { const d = Math.abs(x - q.x); if (d < near) { near = d; k = q.k; } } return near < 9 ? -0.34 * k * (1 - Math.exp(-near * 2.6)) * Math.exp(-near * 0.55) : 0; };
    const y = (x: number) => {
      const u = (x - w.x0) / wide, last = t ? t.hung.length - 1 : 0, j = Math.min(last - 1, Math.floor(u * last)), q = u * last - j;
      let g = last > 0 ? (t!.hung[j]! + t!.hang[j]!) * (1 - q) + (t!.hung[j + 1]! + t!.hang[j + 1]!) * q : profileAt(page.ground, x);
      const free = Math.sin(Math.PI * clamp(u, 0, 1));
      // Silk is never still: a slow swing, and a fine quick one the harder it is pulled.
      g += k * free * (0.05 * Math.sin(time * 1.1 + x * 0.35) + 0.04 * tight * Math.sin(time * 47 + x * 1.1) + 0.03 * smooth(0.5, 1, tight) * Math.sin(time * 71 - x * 2.3));
      if (hole) { const e = Math.max(0, 1 - (Math.abs(x - at) - hole) / 5); g += (1.5 * e * e + 0.25 * e * Math.sin(time * 3 + x)) * smooth(0, 1.2, hole); }
      return g + 0.02 + dent(x) * Math.min(1, 12 * u * (1 - u));
    };
    let join = false;
    for (let x = w.x0; x <= w.x1 + 1e-6; x += STEP) { if (hole && Math.abs(x - at) < hole) { join = false; continue; } this.line(x, y(x), 0.085 * (1 - 0.3 * white), 1, x, white, join, 2); join = true; }
    // Before it breaks it says so: one fibre after the other springs loose where the load is, and curls.
    for (let i = 0; i < FRAYS && this.feet.length; i++) {
      const out = smooth(0.56 + 0.034 * i, 0.60 + 0.034 * i, tight), q = this.feet[i % this.feet.length]!, d = i % 4 < 2 ? 1 : -1, x = q.x + d * (0.12 + 0.11 * (i % 5)), len = (0.35 + 0.1 * ((i * 7) % 4)) * out;
      if (out > 0.02) for (let j = 0; j < FRAY; j++) { const u = j / (FRAY - 1), a = (i % 3 ? -1 : 0.7) * (0.5 + 1.9 * u) + 0.12 * Math.sin(time * 9 + i * 2); this.line(x + d * len * u * Math.cos(a), y(x) + len * u * Math.sin(a), 0.04 * (1 - 0.5 * u), 1, u + i, 1, j > 0); }
    }
    for (const h of this.hang) {
      const x = w.x0 + wide * h.u, y0 = y(x);
      if (hole && Math.abs(x - at) < hole + 0.2) continue;
      for (let i = 0; i < HANG; i++) {
        const q = i / (HANG - 1), sway = 0.16 * k * Math.sin(time * 0.9 + h.p + q * 2);
        // Those above hold it up and are lost in the dark; those below only hang.
        if (h.up) this.line(x + h.dx * q + sway * q * (1 - q) * 4, y0 - h.len * q + 0.5 * Math.sin(Math.PI * q), 0.014, 0.62 * (1 - q) ** 1.3, q * 5 + h.p, white * 0.6 * (1 - q), i > 0);
        else this.line(x + sway * q * q * 2, y0 + h.len * q, 0.014, 0.55 * (1 - 0.5 * q), q * 3, 0, i > 0);
      }
    }
    for (const d of this.drops) {
      const h = d.h >= 0 ? this.hang[Math.floor(d.h * HANGERS)]! : null, x = h ? w.x0 + wide * h.u : w.x0 + wide * d.u, s = d.s;
      if (hole && Math.abs(x - at) < hole + 0.2) continue;
      // Shaken off when it trembles, those nearest to the load first, and back with the next dew.
      if (!h && !d.v && this.feet.some((q) => Math.abs(q.x - x) < 9 * (tight - 0.5))) d.v = 0.4;
      if (d.v) { d.v += 12 * f.dt; d.y += d.v * f.dt; if (d.y > 12 && tight < 0.5) d.y = d.v = 0; }
      if (d.y > 12) continue;
      const q = h ? (d.u * 7) % 1 : 0, px = h?.up ? x + h.dx * q * 0.7 : x, py = (h ? y(x) + (h.up ? -h.len * q * 0.7 + 0.5 * Math.sin(Math.PI * q * 0.7) : h.len) : y(x) + s * 0.9 + d.y), a = h?.up ? 1 - q * 0.8 : 1, b = this.size, { idx } = this;
      for (const [cx, cy] of CORNER) this.vert(px + cx * s, py + cy * s * 1.12, cx, s, a, 1, cy, 0);
      for (const i of [0, 1, 2, 1, 3, 2]) idx[this.tri++] = b + i;
    }
  }
  draw(f: Frame): void {
    this.mesh.setVerts(this.v, this.size * STRIDE);
    const key = this.tri * 65536 + this.size;
    if (key !== this.last || this.gap > 0.04) { this.mesh.setIndex(this.idx); this.last = key; }
    setFrame(this.kit.silk.use(), f); this.mesh.draw(4, this.tri);
  }
  dispose(): void { this.mesh.dispose(); }
}
const CORNER = [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const;
