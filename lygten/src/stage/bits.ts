// Small things in the air: dust, sparks, snow, rain, leaves. Everything is a function of time, so a page can be wound forwards and back.
import { setFrame, type Frame, FRAME_GLSL } from '../core/frame';
import { Mesh, Program, type GL } from '../core/gl';
import { rng } from '../core/rng';
import { hex } from '../core/palette';
import { FRONT_GLSL } from '../paper/shader';
import { NIGHT_GLSL, type Night } from '../paper/night';

export type Kind = 'stoev' | 'gnist' | 'sne' | 'regn' | 'blad' | 'boble' | 'aske';
const KINDS: Kind[] = ['stoev', 'gnist', 'sne', 'regn', 'blad', 'boble', 'aske'];
/** rate: 0..1. wind: tern/s. */
export type Weather = { kind: Kind; rate: number; wind?: number; colors?: string[] };
export type Burst = { kind: Kind; at: number; x: number; y: number; n: number; /** How far it is thrown, tern/s. */ force?: number; /** Upwards 1, all around 0. */ up?: number; life?: number; size?: number; colors?: string[]; seed?: number };
const COLORS: Record<Kind, string[]> = { stoev: ['#CDBFA6'], gnist: ['#FFD98A', '#FFB347'], sne: ['#FFFFFF', '#EAF1FF'], regn: ['#C9D8E8'], blad: ['#B5482E', '#D08A3A', '#8E3A2A'], boble: ['#CFEDEA'], aske: ['#9BA0AA', '#C8CAD0'] };

const VS = FRAME_GLSL + `in vec4 aA; in vec4 aB; out float vA; flat out vec4 vB; flat out float vS; out vec2 vP; // x, y, size, alpha; kind, turn, colour
void main(){ vec2 p=aA.xy; vP=p; gl_Position=project(p,1.); gl_PointSize=clamp(aA.z*uPpt*2.,1.5,220.); vA=aA.w; vB=aB; vS=aA.z; }`;
const FS = FRAME_GLSL + FRONT_GLSL + NIGHT_GLSL + `in float vA; flat in vec4 vB; flat in float vS; in vec2 vP; out vec4 o;
void main(){ vec2 q=gl_PointCoord*2.-1.; int kind=int(vB.x+.5); int c=int(vB.z); vec3 col=vec3(c>>16,(c>>8)&255,c&255)/255.; float a=0., m=colour(vP,1.);
  float cs=cos(vB.y), sn=sin(vB.y); vec2 r=vec2(q.x*cs+q.y*sn,q.y*cs-q.x*sn);
  if(kind==0||kind==6) a=smoothstep(1.,.1,length(q))*(kind==0?.55:.8);
  else if(kind==1){ float d=length(q); a=exp(-d*d*9.)+.35*exp(-d*d*2.2)*(1.-d); a=max(a,0.)*smoothstep(1.,.8,d); o=vec4(col*a*vA,a*vA*.35); return; }
  else if(kind==2) a=smoothstep(1.,.45,length(q));
  else if(kind==3) a=smoothstep(.10,.0,abs(r.x))*smoothstep(1.,.2,abs(r.y))*.55;
  else if(kind==4){ float w=vB.w; r.y/=max(abs(w),.18); float e=1.-abs(r.x); a=smoothstep(0.,.14,e*.62*pow(max(1.-r.x*r.x,0.),.6)-abs(r.y)); col*=w>0.?1.:.74; col*=1.-.25*smoothstep(.07,.0,abs(r.y)); }
  else { float d=length(q); a=smoothstep(1.,.9,d)*(.16+.75*smoothstep(.62,.95,d))+.7*smoothstep(.26,.1,length(q-vec2(-.35,-.38))); }
  a*=vA; col=mix(vec3(dot(col,vec3(.33))),col,m); o=vec4(inNight(col,vP,1.,m)*a,a); }`;

const MAX = 700, pack = (c: string) => { const [r, g, b] = hex(c); return (Math.round(r * 255) << 16) | (Math.round(g * 255) << 8) | Math.round(b * 255); };

export class Bits {
  private prog: Program; private mesh: Mesh; private v = new Float32Array(MAX * 8); private n = 0;
  constructor(private gl: GL) { this.prog = new Program(gl, VS, FS, ['aA', 'aB']); this.mesh = new Mesh(gl, [4, 4], new Float32Array(MAX * 8), undefined, true); }
  clear() { this.n = 0; }
  private put(x: number, y: number, s: number, a: number, k: Kind, turn: number, c: string, w = 1) { if (this.n >= MAX || a <= 0) return; this.v.set([x, y, s, a, KINDS.indexOf(k), turn, pack(c), w], this.n++ * 8); }
  /** t: seconds since the page began to happen. */
  burst(b: Burst, t: number) {
    const q = t - b.at, life = b.life ?? 1.4; if (q < 0 || q > life) return;
    const r = rng((b.seed ?? 1) * 977 + b.n), col = b.colors ?? COLORS[b.kind], force = b.force ?? 3, up = b.up ?? 0.6;
    for (let i = 0; i < b.n; i++) {
      const a = r() * 6.283, v = force * (0.3 + 0.7 * r()), own = life * (0.5 + 0.5 * r()), k = q / own, s0 = (b.size ?? 0.14) * (0.5 + 0.9 * r()), spin = r() * 6.28, c = col[Math.floor(r() * col.length)]!, sway = r() * 6.28;
      if (k > 1) continue;
      const light = b.kind === 'stoev' || b.kind === 'aske' || b.kind === 'sne', drag = light ? 2.6 : b.kind === 'blad' ? 1.8 : 0.8, far = (1 - Math.exp(-drag * q)) / drag, g = light ? -0.25 : b.kind === 'boble' ? -2 : b.kind === 'blad' ? 1.6 : 6;
      const x = b.x + Math.cos(a) * v * far + (b.kind === 'blad' ? 0.35 * Math.sin(q * 3 + sway) : 0), y = b.y + (Math.sin(a) * (1 - up) - up * (0.35 + 0.65 * Math.abs(Math.sin(a)))) * v * far + 0.5 * g * q * q * (b.kind === 'blad' ? 0.35 : 1);
      this.put(x, y, s0 * (b.kind === 'stoev' ? 1 + 2.2 * k : 1), (1 - k) ** 0.7, b.kind, b.kind === 'regn' ? 0 : spin + q * (b.kind === 'blad' ? 3 : 1), c, b.kind === 'blad' ? Math.sin(q * 5 + sway) : 1);
    }
  }
  weather(w: Weather, f: Frame, clock: number, zoom: number) {
    const n = Math.round(w.rate * 240), near = f.ppt / zoom * 0.8, W = f.resX / near + 2, H = f.resY / near + 2, // The same room however close the camera goes: otherwise every flake would jump when it moves.
       r = rng(4242), wind = w.wind ?? 0, col = w.colors ?? COLORS[w.kind];
    for (let i = 0; i < n; i++) {
      const u = r(), v = r(), z = r(), ph = r() * 6.28, c = col[Math.floor(r() * col.length)]!;
      const fall = w.kind === 'regn' ? 17 + 6 * z : w.kind === 'sne' ? 0.9 + 1.1 * z : w.kind === 'blad' ? 0.8 + 0.7 * z : w.kind === 'aske' ? 0.35 + 0.4 * z : w.kind === 'boble' ? -0.9 - z : -0.05;
      const sway = w.kind === 'regn' ? 0 : 0.5 * Math.sin(clock * (0.6 + z) + ph), px = u * W * 2 + wind * (0.6 + 0.6 * z) * clock + sway, py = v * H + fall * clock;
      const mod = (a: number, b: number) => ((a % b) + b) % b, x = f.camX - W / 2 + mod(px - f.camX, W), y = f.camY - H / 2 + mod(py - f.camY, H);
      const s = w.kind === 'regn' ? 0.42 : w.kind === 'sne' ? 0.035 + 0.06 * z : w.kind === 'blad' ? 0.13 + 0.07 * z : 0.04 + 0.05 * z, turn = w.kind === 'regn' ? Math.atan2(wind, fall) : ph + clock * (0.8 + z);
      this.put(x, y, s, w.kind === 'stoev' ? 0.35 + 0.35 * Math.sin(clock * 0.7 + ph) : 0.9, w.kind, turn, c, Math.sin(clock * 2.2 + ph));
    }
  }
  draw(f: Frame, night: Night) {
    if (!this.n) return;
    this.mesh.setVerts(this.v, this.n * 8); night.set(setFrame(this.prog.use(), f)); this.mesh.draw(this.gl.POINTS, this.n);
  }
}
