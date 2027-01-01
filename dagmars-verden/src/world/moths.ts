// What flies at night: glow-worms on their way over the dark, moths that come to whoever shines, and the haze around every lamp.
import { FRAME_GLSL, setFrame, type Frame } from '../core/frame';
import { Mesh, type GL } from '../core/gl';
import { clamp, damp } from '../core/math';
import { rng } from '../core/rng';
import type { PageDef } from '../sim/page';
import { NIGHT_GLSL, type Night } from './dark';
import type { Kit } from './resources';
import { FRONT_GLSL } from './shader';
import { strayAt } from './shy';

const WORMS = 26, MOTHS = 30, LAMPS = 6, CORNERS = 6, STRIDE = 8;
/** aFly: middle, half size, angle. aLook: how far the wings are open 0..1, alpha, what it is (0 haze, 1 worm, 2 moth), seed. */
export const FLY_VS = FRAME_GLSL + `in vec4 aFly; in vec4 aLook; out vec2 vQ; out vec2 vP; out vec4 vLook; out float vPx;
void main(){ int k=gl_VertexID%6; vec2 c=vec2(k==1||k==2||k==4?1.:-1.,k==2||k==4||k==5?1.:-1.); vQ=c; vLook=aLook; vPx=aFly.z*uPpt;
  float s=sin(aFly.w),q=cos(aFly.w); vP=aFly.xy+mat2(q,s,-s,q)*c*aFly.z; gl_Position=project(vP,1.); }`;
export const FLY_FS = FRAME_GLSL + FRONT_GLSL + NIGHT_GLSL + `in vec2 vQ; in vec2 vP; in vec4 vLook; in float vPx; out vec4 o;
/** A wing is an egg that leans: middle, half axes, lean. */
float egg(vec2 p,vec2 c,vec2 r,float a){ p-=c; p=vec2(p.x*cos(a)+p.y*sin(a),p.y*cos(a)-p.x*sin(a))/r; p.y*=1.+.35*p.x; return (1.-length(p))*min(r.x,r.y); }
void main(){ float d=length(vQ), m=colour(vP,1.);
  if(vLook.z<.5){ float a=max(1.-d,0.); int i=int(vLook.w+.5); vec3 c=uHue[i]*a*sqrt(a)*(.5+.5*a)*vLook.y*(.9+.2*vnoise(vP*1.3+uTime*.05))*(1.-.6*m); o=vec4(c,max(c.r,max(c.g,c.b))*m); return; }
  if(vLook.z<1.5){ vec3 c=mix(vec3(.86,1.,.52),vec3(.55,1.,.80),vLook.w); float core=smoothstep(.20,.07,d); o=vec4((c*.62*exp(-d*d*9.)*max(1.-d,0.)+vec3(1.,1.,.86)*core)*vLook.y,core*.5*vLook.y); return; }
  vec2 p=vec2(abs(vQ.x)/max(vLook.x,.10),vQ.y); float aa=1.3/vPx;
  float fore=egg(p,vec2(.47,-.20),vec2(.50,.27),-.42), hind=egg(p,vec2(.33,.30),vec2(.34,.27),.55), body=(.09-length(vec2(vQ.x,max(abs(vQ.y+.02)-.30,0.))))*1., wing=max(fore,hind);
  float a=clamp(max(wing,body)/aa+.5,0.,1.); if(a<=0.) discard;
  // Paper: a seam where the fore wing lies over the other, a darker band, and an eye.
  float band=smoothstep(.06,.0,abs(length(p-vec2(0.,-.1))-.66)), eye=smoothstep(.085,.06,length(p-vec2(.50,-.20))), seam=smoothstep(.05,.0,fore)*step(0.,fore);
  vec3 c=mix(vec3(.90,.89,.86),vec3(.74,.78,.90),m*.6)*(.82+.20*vLook.x)*(1.-.22*band-.14*seam)*(fore>0.?1.:.86); c=mix(c,c*.45,eye*.8); c=mix(c,vec3(.52,.50,.50),smoothstep(0.,.03,body));
  // Thin paper: light goes through it.
  vec2 to; vec3 lit=min(lamps(vP,1.,0.,to),vec3(.92,1.,.95)); c=c*(ambient(vP,m)*1.25+lit*.92); c*=1.-.45*smoothstep(.05,.0,max(wing,body)); a*=vLook.y; o=vec4(c*a,a); }`;

type Moth = { x: number; y: number; vx: number; vy: number; hx: number; hy: number; r: number; w: number; p: number; size: number; turn: number };
export class Flyers {
  private mesh: Mesh; private v: Float32Array; private n = 0; private moths: Moth[] = [];
  private stray = new Float32Array(3); private worms: { a: number; b: number; p: number; r: number; hue: number }[] = [];
  constructor(gl: GL, private kit: Kit, private page: PageDef, private night: Night) {
    const r = rng(47), m = page.moths?.rect;
    if (page.swarm) for (let i = 0; i < WORMS; i++) this.worms.push({ a: 0.35 + r() * 0.8, b: 0.5 + r() * 0.9, p: r() * 6.28, r: 0.35 + r() ** 0.6, hue: r() });
    // Until there is light they sit and drift far out in the dark.
    if (m) for (let i = 0; i < MOTHS; i++) { const hx = m.x0 + r() * (m.x1 - m.x0), hy = m.y0 + r() * (m.y1 - m.y0) * 0.8; this.moths.push({ x: hx, y: hy, vx: 0, vy: 0, hx, hy, r: 1.1 + r() * 2.2, w: (1.4 + r() * 2.2) * (r() < 0.5 ? -1 : 1), p: r() * 6.28, size: 0.26 + r() * 0.2, turn: 0 }); }
    this.v = new Float32Array((LAMPS + 2 + this.worms.length + this.moths.length) * CORNERS * STRIDE);
    this.mesh = new Mesh(gl, [4, 4], this.v, undefined, true);
  }
  get tris() { return this.n * 2; }
  private put(x: number, y: number, size: number, angle: number, open: number, alpha: number, kind: number, seed: number) {
    const { v } = this;
    for (let c = 0; c < CORNERS; c++) { const i = (this.n * CORNERS + c) * STRIDE; v[i] = x; v[i + 1] = y; v[i + 2] = size; v[i + 3] = angle; v[i + 4] = open; v[i + 5] = alpha; v[i + 6] = kind; v[i + 7] = seed; }
    this.n++;
  }
  update(f: Frame): void {
    const { page: { things: t }, night: { lamps: l } } = this, time = f.time, calm = f.reducedMotion ? 0.35 : 1;
    this.n = 0;
    if (!this.night.on) return;
    for (let i = 1; i < LAMPS; i++) if (l[i * 4 + 3]! > 0) this.put(l[i * 4]!, l[i * 4 + 1]!, l[i * 4 + 2]! * 1.05, 0, 0, 0.30 * l[i * 4 + 3]!, 0, i);
    if (t) for (const w of this.worms) {
      const u = time * calm, s = w.r * 1.7, x = t.swarm.x + s * Math.sin(u * w.a + w.p) + 0.25 * Math.sin(u * 2.1 + w.p * 3), y = t.swarm.y + 0.62 * s * Math.sin(u * w.b + w.p * 2) + 0.14 * Math.sin(u * 2.9 + w.p * 5);
      this.put(x, y, 0.42, 0, 0, 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(u * (1.1 + w.a) + w.p * 7)) ** 1.5, 1, w.hue);
    }
    const { shy } = this.page;
    if (shy) { strayAt(shy, time, this.stray); const [x, y, k] = this.stray as unknown as [number, number, number]; this.put(x, y, 1.9, 0, 0, 0.45 * k, 1, 0.8); this.put(x, y, 0.5, 0, 0, k, 1, 0.8); }
    const dt = Math.min(f.dt, 0.05);
    this.moths.forEach((q, i) => {
      // They come one by one, and stay as long as there is something to circle.
      const here = t ? clamp(t.moths * MOTHS * 1.1 - i, 0, 1) : 0, a = time * q.w * calm + q.p, far = 1.6 + q.r;
      const tx = here > 0 ? t!.mothX + Math.cos(a) * q.r * (1 + 0.4 * Math.sin(a * 0.37)) : q.hx + far * Math.sin(time * 0.21 + q.p), ty = here > 0 ? t!.mothY + Math.sin(a * 1.27 + q.p) * q.r * 0.8 : q.hy + 0.7 * far * Math.sin(time * 0.33 + q.p * 2);
      const pull = here > 0 ? 16 : 2.2, drag = here > 0 ? 5 : 2;
      q.vx += ((tx - q.x) * pull - q.vx * drag + 7 * here * Math.sin(time * 9 + q.p * 9)) * dt; q.vy += ((ty - q.y) * pull - q.vy * drag + 9 * here * Math.cos(time * 11 + q.p * 7)) * dt;
      const v = Math.hypot(q.vx, q.vy), k = v > 9 ? 9 / v : 1;
      q.x += q.vx * k * dt; q.y += q.vy * k * dt;
      q.turn = damp(q.turn, clamp(q.vx * 0.22, -1.1, 1.1) + 0.3 * Math.sin(time * 1.3 + q.p), 6, dt);
      const beat = Math.abs(Math.sin(time * (here > 0 ? 15 : 8) * calm + q.p * 5));
      this.put(q.x, q.y, q.size, q.turn, 0.22 + 0.78 * beat, here > 0 || i < 9 ? 1 : 0, 2, q.p);
    });
  }
  draw(f: Frame): void {
    if (!this.n) return;
    this.mesh.setVerts(this.v, this.n * CORNERS * STRIDE);
    setFrame(this.kit.fly.use(), f); this.mesh.draw();
  }
  dispose(): void { this.mesh.dispose(); }
}
