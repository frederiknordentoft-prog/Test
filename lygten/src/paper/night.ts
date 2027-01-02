// The dark, and the lamps that push it back.
import type { Program } from '../core/gl';
import type { RGB } from '../core/palette';

export const LAMPS = 8;
/** reach in tern, k: strength 0..1. */
export type Lamp = { x: number; y: number; r: number; k: number; c: RGB };
/** How dark it is. Whatever is drawn is multiplied by what light there is, so paint as under a bright moon, never black. */
export type Dark = {
  /** What is left of white paper where no light falls, once the page has its colour; and while it is pencil (nearly grey). */
  dark: RGB; dusk?: RGB;
  /** How much of that dark there is while the page is pencil, and once it has its colour, 0..1. */
  deep: number; calm?: number;
  /** How much light and how much colour the pencil sky has kept, 0..1. */
  sky?: number; hue?: number;
  /** Below this height it gets darker still, by so much per tern. */
  from?: number; perTern?: number;
};

/** Comes after FRAME_GLSL and FRONT_GLSL. */
export const NIGHT_GLSL = `
uniform vec4 uNight; uniform vec4 uFall; // what the dark leaves of white paper, and how deep it is, 0 by day; the height below which it gets deeper, by how much, and what stays of it when the colour is back
uniform vec4 uLamp[${LAMPS}]; uniform vec3 uHue[${LAMPS}]; // x, y, reach, strength
uniform vec4 uDusk; uniform float uTint;
vec3 ambient(vec2 p,float m){ return mix(vec3(1.),mix(uDusk.rgb,uNight.rgb,m)*exp(-max(p.y-uFall.x,0.)*uFall.y),uNight.a*mix(1.,uFall.z,m)); }
/** rag: what the paper does to the edge of the light. to: where the light comes from. */
vec3 lamps(vec2 p,float par,float rag,out vec2 to){ vec3 s=vec3(0.); to=vec2(0.); if(par<.45) return s;
  for(int i=0;i<${LAMPS};i++){ vec4 L=uLamp[i]; if(L.w<=0.) continue; vec2 e=(L.xy-p)/L.z; float q=L.w*(1.-smoothstep(.06,1.04,length(e)+rag));
    s+=mix(uHue[i],vec3(1.,.98,.90),.45*q*q)*q*1.35; to+=e*q; }
  return s*smoothstep(.45,.95,par)*(par>1.05?.45:1.); }
/** The same lamp does less where it is light already: nothing burns out. */
vec3 shone(vec3 dim,vec3 lit){ return dim+lit*clamp(1.32-1.28*dim,.05,1.); }
vec3 inNight(vec3 c,vec2 p,float par,float m){ if(uNight.a<=0.) return c; vec2 to; return c*shone(ambient(p,m),lamps(p,par,0.,to)); }
/** The painted sky as it is before its colour comes: drained, in the grey of this page. */
vec3 drained(vec3 c){ const vec3 L=vec3(.3,.59,.11); return mix(dot(c,L)*uDusk.rgb/max(dot(uDusk.rgb,L),.01),c,uTint)*uDusk.a; }
`;

export class Night {
  private lamp = new Float32Array(LAMPS * 4); private hue = new Float32Array(LAMPS * 3); private n = 0;
  private dark = new Float32Array(4); private dusk = Float32Array.of(1, 1, 1, 1); private fall = Float32Array.of(1e6, 0, 0.3, 0); private tint = 0.25;
  constructor(d?: Dark) {
    if (!d) return;
    this.dark.set([...d.dark, d.deep]); this.dusk.set([...(d.dusk ?? d.dark), d.sky ?? 1]); this.fall.set([d.from ?? 1e6, d.perTern ?? 0, d.calm ?? 0.3, 0]); this.tint = d.hue ?? 0.25;
  }
  get on() { return this.dark[3]! > 0; }
  clear() { this.n = 0; this.lamp.fill(0); }
  put(l: Lamp) {
    if (this.n >= LAMPS || l.k <= 0 || l.r <= 0) return;
    const i = this.n++; this.lamp.set([l.x, l.y, l.r, l.k], i * 4); this.hue.set(l.c, i * 3);
  }
  set(p: Program): Program { return p.set('uNight', this.dark).set('uFall', this.fall).set('uLamp', this.lamp).set('uHue', this.hue).set('uTint', this.tint).set('uDusk', this.dusk); }
}
