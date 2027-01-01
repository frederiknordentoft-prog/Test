// The dark on the night pages, the lamps that push it back, and the white that the hand leaves behind it.
import type { Frame } from '../core/frame';
import type { Program } from '../core/gl';
import { clamp, damp, smooth } from '../core/math';
import { NIGHT, type RGB } from '../core/palette';
import type { Body } from '../sim/body';
import { lightsOf } from '../sim/light';
import type { PageDef } from '../sim/page';
import type { NightSky } from './scene';

/** Lamps there is room for. The first is the quiet moonlight behind whoever is led. */
const LAMPS = 6;
const GLOW: RGB = NIGHT.accent, WORMS: RGB = [0.72, 0.94, 0.56], MOON: RGB = [0.62, 0.74, 1], CORAL: RGB = [1, 0.5, 0.34];

/** Comes after FRAME_GLSL and FRONT_GLSL. Everything that is drawn on a night page multiplies what it is by what falls on it. */
export const NIGHT_GLSL = `
uniform vec4 uNight; uniform vec4 uFall; // what the dark leaves of white paper, and how deep it is, 0 by day; then the height below which it gets deeper, by how much, and what stays of it when the colour is back
uniform vec4 uLamp[${LAMPS}]; uniform vec3 uHue[${LAMPS}]; // x, y, reach, strength
uniform vec4 uDusk; // while the page is faded: what the dark leaves of white paper then, nearly grey, and how much of its light the sky has
uniform float uTint; // how much colour the faded sky has kept
uniform vec4 uHours; // the last page, which has all hours: 1, how much of the night there is, how much snow lies, how wet everything is
uniform vec2 uRub; // left of x the hand has rubbed everything out
vec3 ambient(vec2 p,float m){ return mix(vec3(1.),mix(uDusk.rgb,uNight.rgb,m)*exp(-max(p.y-uFall.x,0.)*uFall.y),uNight.a*mix(1.,uFall.z,m)); }
/** White paper on white paper: one only sees which way it is turned. relief: -1 away from the light .. 1 towards it. */
vec3 embossed(float relief,float grain){ float v=.970+.030*max(relief,0.)-.23*max(-relief,0.)+(grain-.5)*.03; return v*mix(vec3(.955,.975,1.02),vec3(1.,1.,.994),smoothstep(.78,.96,v)); }
/** rag: what the paper does to the edge of the light. to: where the light comes from. */
vec3 lamps(vec2 p,float par,float rag,out vec2 to){ vec3 s=vec3(0.); to=vec2(0.); if(par<.45) return s;
  for(int i=0;i<${LAMPS};i++){ vec4 L=uLamp[i]; if(L.w<=0.) continue; vec2 e=(L.xy-p)/L.z; float q=L.w*(1.-smoothstep(.12,1.04,length(e)+rag));
    s+=mix(uHue[i],vec3(1.,1.02,.90),.55*q*q)*q*(i>0?1.5:1.); to+=e*q; }
  return s*smoothstep(.45,.95,par)*(par>1.05?.30:1.); }
/** The same lamp does less where it is light already: nothing burns out. */
vec3 shone(vec3 dim,vec3 lit){ return dim+lit*clamp(1.32-1.28*dim,.05,1.); }
vec3 inNight(vec3 c,vec2 p,float par,float m){ if(uNight.a<=0.) return c; vec2 to; return c*shone(ambient(p,m),lamps(p,par,0.,to)); }
/** The painted sky as it is before its colour comes: drained, in the grey of this page. */
vec3 drained(vec3 c){ const vec3 L=vec3(.3,.59,.11); return mix(dot(c,L)*uDusk.rgb/max(dot(uDusk.rgb,L),.01),c,uTint)*uDusk.a; }
float rubbed(vec2 p,float edge){ return uRub.y<=0.?0.:uRub.y*smoothstep(-.10,.16,uRub.x-p.x+edge*2.8+.9*sin(p.y*.55+uRub.x*.12)+.3*sin(p.y*2.3)); }
`;

export class Night {
  readonly lamps = new Float32Array(LAMPS * 4); private hues = new Float32Array(LAMPS * 3);
  private tint = 0.25; private dark = new Float32Array(4); private dusk = new Float32Array(4); private fall = new Float32Array(4); private rub = new Float32Array(2);
  private hours = new Float32Array(4);
  private found: { x: number; y: number; r: number }[] = [];
  /** How bright each lamp is by now: nobody is switched on. */
  private glow = new Float32Array(LAMPS);
  constructor(private page: PageDef, n?: NightSky) {
    if (n) { this.dark.set([...n.dark, n.deep]); this.dusk.set([...(n.dusk ?? n.dark), n.sky ?? 1]); this.fall.set([n.from ?? 1e6, n.perTern ?? 0, n.calm ?? 0.3, 0]); this.tint = n.hue ?? 0.25; }
    this.rub[0] = -1e4;
  }
  /** On the last page the hour says how dark it is, every time anew. */
  tell(h: { tint: RGB; night: number }, lies: number, wet: number, worms: readonly { x: number; y: number }[]): void {
    const { dark: d, hours: q } = this;
    d[0] = h.tint[0]; d[1] = h.tint[1]; d[2] = h.tint[2]; d[3] = 1; this.fall[0] = 1e6; this.fall[2] = 1; this.dusk.fill(1);
    q[0] = 1; q[1] = h.night; q[2] = lies; q[3] = wet; this.worms = worms;
  }
  private worms: readonly { x: number; y: number }[] = [];
  get on() { return this.dark[3]! > 0; }
  /** x of the white edge, for whoever draws along it. */
  get edge() { return this.rub[0]!; }

  /** led: who stands out from the dark a little, wherever it is. */
  update(f: Frame, bodies: readonly Body[], led: { x: number; y: number; w: number; h: number } | undefined): void {
    const { page, page: { things: t }, lamps: l, found } = this;
    if (page.chase && t) {
      // It rubs quickly, and what was rubbed out comes back slowly.
      const to = f.revealR >= 1e5 ? -1e4 : Math.max(t.handX - 4, page.chase.from - 40), at = this.rub[0]!;
      this.rub[0] = at < -999 || to < -999 ? to : damp(at, to, to > at ? 9 : 1.4, f.dt); this.rub[1] = f.revealR >= 1e5 ? 0 : 1;
    }
    if (!this.on) return;
    lightsOf(page, bodies, found);
    const dark = this.hours[0] ? this.hours[1]! : 1;
    if (dark > 0.02) for (const w of this.worms) found.push({ x: w.x, y: w.y, r: 4.2 });
    // The nearest first: what is out of the picture lights nothing in it.
    if (found.length > LAMPS - 1) found.sort((a, b) => Math.abs(a.x - f.camX) - Math.abs(b.x - f.camX));
    l.fill(0);
    if (led) this.put(0, led.x, led.y - led.h / 2, Math.max(led.w, led.h) * 0.7 + 1.6, 0.17 * dark, MOON);
    let n = 1;
    for (const q of found) {
      if (n === LAMPS) break;
      if (q.r <= 0.2) continue;
      const wild = this.worms.some((w) => w.x === q.x && w.y === q.y), worm = wild || !!t && Math.hypot(q.x - t.swarm.x, q.y - t.swarm.y) < 0.01, breath = f.reducedMotion ? 1 : 1 + 0.022 * Math.sin(f.time * 1.7 + n) + 0.012 * Math.sin(f.time * 4.3 + n * 2);
      this.glow[n] = damp(this.glow[n]!, 1, 4, f.dt);
      this.put(n, q.x, q.y, q.r * breath, this.glow[n]! * (worm ? 0.8 : 1) * (wild ? 0.6 * dark : this.hours[0] ? 0.25 + 0.75 * dark : 1), worm ? WORMS : GLOW); n++;
    }
    for (let i = n; i < LAMPS; i++) this.glow[i] = 0;
    // The well still glimmers, until it has run out.
    if (n < LAMPS && f.revealR < 1e5 && !this.hours[0]) this.put(n, page.goal.x, page.goal.y - 0.6, 5, (0.30 + 0.10 * Math.sin(f.time * 1.7)) * (1 - smooth(0, 30, f.revealR)), CORAL);
  }
  private put(i: number, x: number, y: number, r: number, k: number, c: RGB) { const l = this.lamps, h = this.hues; l[i * 4] = x; l[i * 4 + 1] = y; l[i * 4 + 2] = r; l[i * 4 + 3] = k; h[i * 3] = c[0]; h[i * 3 + 1] = c[1]; h[i * 3 + 2] = c[2]; }

  /** What the lamps, without the moon, throw at x, y. */
  at(x: number, y: number, out: RGB): RGB {
    const { lamps: l, hues: h } = this;
    out[0] = out[1] = out[2] = 0;
    for (let i = 1; i < LAMPS; i++) if (l[i * 4 + 3]! > 0) { const q = l[i * 4 + 3]! * (1 - smooth(0.12, 1.04, Math.hypot(l[i * 4]! - x, l[i * 4 + 1]! - y) / l[i * 4 + 2]!)); for (const k of [0, 1, 2] as const) out[k] += h[i * 3 + k]! * q; }
    return out;
  }
  /** How close x, y is to being lit: 1 and more when it is, 0 when the nearest light is twice as far off as it reaches. */
  near(x: number, y: number): number {
    const l = this.lamps;
    let best = 0;
    for (let i = 1; i < LAMPS; i++) if (l[i * 4 + 3]! > 0) best = Math.max(best, 2 - Math.hypot(l[i * 4]! - x, l[i * 4 + 1]! - y) / l[i * 4 + 2]!);
    return clamp(best, 0, 1);
  }
  /** Programs are shared between pages: to be called whenever one is taken into use. */
  set(p: Program): Program { return p.set('uNight', this.dark).set('uFall', this.fall).set('uLamp', this.lamps).set('uHue', this.hues).set('uRub', this.rub).set('uTint', this.tint).set('uDusk', this.dusk).set('uHours', this.hours); }
}
