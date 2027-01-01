// Watercolour the way a naturalist lays it: one light wash that lets the lit side stand white, then a darker glaze where the form turns away.
// The masks are the same shapes the lines were made of, so the colour follows the form even where it strays from the contour.
import { drawFull, FULL_VS, Program, Target, Tex, type GL } from '../core/gl';
import type { RGB } from '../core/palette';
import type { View } from '../ink/renderer';
import { BLUR_FS } from './glsl';
import type { XY } from './pencil';

export type Glaze = {
  /** Laid in one go: shapes that touch run together. */
  shapes: readonly (readonly XY[])[];
  /** Left dry. */
  bare?: readonly (readonly XY[])[];
  /** What the paper looks like through one good layer of it. */
  tint: RGB;
  /** Sketch units kept white along the side towards the light. */
  open?: number;
  /** Only this far in from the side away from the light: the second glaze. 0: everywhere. */
  deep?: number;
  /** 0.5 thin .. 1.5 thick. */
  load?: number;
  /** How far, in units, the brush strays from the outline. */
  loose?: number;
  /** 0: edges dry sharp. 1: they are lost in wet paper. */
  wet?: number;
};

/** Towards the light, as in the hatching. y down. */
export const SUN: XY = [-0.55, -0.83];

const FS = `in vec2 vUv; out vec4 o; uniform sampler2D uNear; uniform sampler2D uWide; uniform sampler2D uGrain; uniform vec4 uView; uniform vec2 uSize; uniform vec3 uTint; uniform vec4 uHow; uniform vec2 uWet; const vec2 SUN=vec2(${SUN[0]},${SUN[1]});
vec4 gr(vec2 p){ return texture(uGrain,p*0.125); }
vec2 at(vec2 p){ vec2 u=(p-uView.xy)*uView.z/uSize; return vec2(u.x,1.0-u.y); }
void main(){ vec2 p=uView.xy+vUv*uSize/uView.z; vec4 g=gr(p*0.60), f=gr(p*1.5+0.7), slow=gr(p*0.16+uView.w), mid=gr(p*0.42+uView.w*1.7);
  // The hand is quick: it cuts corners and overshoots a little, never the same way twice.
  vec2 q=p+uWet.y*3.2*(vec2(slow.b,gr(p*0.16+uView.w+3.3).b)-0.5)+0.13*(vec2(g.a,f.a)-0.5)+0.35*(vec2(g.b,f.b)-0.5);
  float near=texture(uNear,at(q)).a, e=near, dry=0.0;
  if(uHow.x>0.0){ float lit=texture(uNear,at(q+SUN*uHow.x*(0.35+1.3*mid.b))).a; dry=smoothstep(0.95,0.35,lit); e=min(e,lit+0.05); }
  float w=0.055+uWet.x*0.30*smoothstep(0.35,0.70,mid.b); float cover, core=1.0;
  if(uHow.y>0.0){ float away=1.0-texture(uWide,at(q-SUN*uHow.y*(0.55+0.9*slow.b))).a; cover=smoothstep(0.5-w,0.5+w,e)*smoothstep(0.50-0.07-uWet.x*0.35,0.50+0.07+uWet.x*0.35,away+0.10*(f.a-0.5)); core=away; }
  else cover=smoothstep(0.5-w,0.5+w,e);
  // Where the brush was nearly empty the paint only catches the top of the paper.
  cover*=mix(1.0,smoothstep(-0.10,0.14,g.r*0.6+f.r*0.4-0.42-0.20*(dry-0.5)),dry*0.85);
  // Pigment: drawn to the drying edge, sunk to the foot of every shape, pushed about by late drops of water, resting in the hollows of the paper.
  float rim=smoothstep(0.80,0.54,e)*(1.0-uWet.x)*smoothstep(0.30,0.62,slow.b+0.15), foot=1.0-texture(uWide,at(p-SUN*1.5)).a; float bloom=gr(p*0.30+uView.w*2.3).b, back=smoothstep(0.52,0.555,bloom)*smoothstep(0.64,0.555,bloom);
  float d=uHow.z*(0.62+0.95*(slow.b-0.5)+0.55*(mid.b-0.5)+0.34*rim+0.42*foot*step(uHow.y,0.0)+0.16*back-0.12*smoothstep(0.56,0.62,bloom)); d*=1.0+0.55*(0.5-g.r)+0.35*(0.5-f.r); d=max(d,0.04);
  vec3 T=exp(log(max(uTint,vec3(0.03)))*d); float m=min(T.r,min(T.g,T.b)); vec3 paper=vec3(0.957,0.933,0.875); o=vec4(paper*(T-m),1.0-m)*cover; }`;

export class Painter {
  private prog: Program; private blur: Program;
  constructor(private gl: GL, private grain: Tex) { this.prog = new Program(gl, FULL_VS, FS); this.blur = new Program(gl, FULL_VS, BLUR_FS); }

  /** Lay all glazes into a target, oldest first. view: in sketch units. */
  paint(glazes: readonly Glaze[], view: View, into: Target) {
    const { gl, prog } = this, k = Math.min(1, 700 / view.w), w = Math.round(view.w * k), h = Math.round(view.h * k), u = view.ppt * k;
    const c = document.createElement('canvas'), g = c.getContext('2d')!;
    c.width = w; c.height = h;
    const mask = new Tex(gl, w, h), near = new Target(gl, w, h), wide = new Target(gl, w, h), spare = new Target(gl, w, h);
    const trace = (s: readonly XY[]) => { g.beginPath(); for (const [x, y] of s) g.lineTo(x, y); g.closePath(); g.fill(); };
    const smear = (from: Tex, to: Target, r: number) => {
      gl.disable(gl.BLEND);
      spare.bind(); this.blur.use().set('uT', from).set('uD', [r * u / 2.1 / w, 0]); drawFull(gl);
      to.bind(); this.blur.set('uT', spare.tex).set('uD', [0, r * u / 2.1 / h]); drawFull(gl);
      gl.enable(gl.BLEND);
    };
    glazes.forEach((z, i) => {
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h);
      // Upside down, as targets are.
      g.setTransform(u, 0, 0, -u, -view.ox * u, h + view.oy * u);
      g.globalCompositeOperation = 'source-over'; g.fillStyle = '#fff'; z.shapes.forEach(trace);
      g.globalCompositeOperation = 'destination-out'; z.bare?.forEach(trace);
      mask.upload(c);
      smear(mask, near, 0.26); smear(near.tex, wide, 0.55); smear(wide.tex, wide, 0.95);
      into.bind();
      prog.use().set('uNear', near.tex).set('uWide', wide.tex).set('uGrain', this.grain).set('uView', [view.ox, view.oy, view.ppt, i * 1.37 + 0.4]).set('uSize', [view.w, view.h])
        .set('uTint', z.tint).set('uHow', [z.open ?? 0, z.deep ?? 0, z.load ?? 1, 0]).set('uWet', [z.wet ?? 0.4, z.loose ?? 0.3]);
      drawFull(gl);
    });
    mask.dispose(); for (const t of [near, wide, spare]) t.dispose();
    into.bind();
  }
}

export const TINT = {
  sand: [0.905, 0.735, 0.455], sienna: [0.765, 0.475, 0.290], umber: [0.545, 0.435, 0.400], russet: [0.800, 0.520, 0.370], coral: [0.905, 0.500, 0.390], rose: [0.910, 0.640, 0.580],
  dusk: [0.560, 0.480, 0.590], sea: [0.420, 0.640, 0.715], slate: [0.500, 0.580, 0.670], mist: [0.780, 0.830, 0.850], moss: [0.560, 0.670, 0.440], fir: [0.330, 0.480, 0.410],
  night: [0.270, 0.330, 0.520], glow: [0.640, 0.925, 0.800],
} satisfies Record<string, RGB>;
