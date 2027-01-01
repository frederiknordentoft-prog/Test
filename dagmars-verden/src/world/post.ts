import type { Frame } from '../core/frame';
import { lerp } from '../core/math';
import { bindScreen, drawFull, FULL_VS, Program, Target, type GL } from '../core/gl';

const V = 'in vec2 vUv; out vec4 o; ';
/** Quarter size: what is bright enough to bleed, and in alpha nothing. */
const DOWN = V + `uniform sampler2D uT; uniform vec2 uPx; void main(){ vec2 u=vec2(vUv.x,1.-vUv.y);
  o=.25*(texture(uT,u+uPx*vec2(-1,-1))+texture(uT,u+uPx*vec2(1,-1))+texture(uT,u+uPx*vec2(-1,1))+texture(uT,u+uPx*vec2(1,1))); }`;
const BLUR = V + `uniform sampler2D uT; uniform vec2 uPx; void main(){ vec2 u=vec2(vUv.x,1.-vUv.y);
  o=texture(uT,u)*.227+(texture(uT,u+uPx*1.385)+texture(uT,u-uPx*1.385))*.316+(texture(uT,u+uPx*3.231)+texture(uT,u-uPx*3.231))*.0703; }`;
const FINAL = V + `uniform sampler2D uT,uSoft; uniform float uDim,uLife,uBloom; uniform vec3 uWarm,uCool; uniform vec2 uSunAt; uniform float uEdge;
void main(){ vec2 u=vec2(vUv.x,1.-vUv.y); vec3 c=texture(uT,u).rgb;
  if(uBloom>0.){ vec3 s=texture(uSoft,u).rgb; vec3 glow=max(s-.72,0.)*uBloom; c=1.-(1.-c)*(1.-glow*mix(vec3(1.),uWarm,uLife)); c=mix(c,s,uDim*.62); }
  float l=1.-smoothstep(0.,1.05,length((vUv-uSunAt)*vec2(1.,.8)));
  c*=mix(vec3(1.02),mix(uCool,uWarm,l),uLife);
  c=mix(c,c*c*(3.-2.*c),mix(.10,.22,uLife));
  float g=dot(c,vec3(.3,.59,.11)); c=mix(vec3(g),c,1.+.08*uLife);
  vec2 v=(vUv-.5)*vec2(1.,1.08); c*=1.-smoothstep(.36,.98,length(v))*uEdge;
  c=mix(c,c*vec3(.62,.64,.70),uDim*(1.-.35*smoothstep(.7,.1,length(vUv-.5))));
  o=vec4(c,1.); }`;

export type Grade = { warm: [number, number, number]; cool: [number, number, number]; sun: [number, number]; /** How much darker the corners are while the page is faded. */ edge?: number };

/** From the scene target to the screen: a little bloom, a colour grade per place, a faint vignette. */
export class Post {
  grade: Grade = { warm: [1.06, 1.02, 0.96], cool: [0.98, 1, 1.02], sun: [0.2, 0.1] };
  private down: Program; private blur: Program; private final: Program;
  private soft: { a: Target; b: Target; half: Target } | null = null;
  constructor(readonly gl: GL) { this.down = new Program(gl, FULL_VS, DOWN); this.blur = new Program(gl, FULL_VS, BLUR); this.final = new Program(gl, FULL_VS, FINAL); }

  private targets(scene: Target) {
    const w = Math.ceil(scene.w / 8), h = Math.ceil(scene.h / 8);
    if (this.soft?.a.w !== w || this.soft.a.h !== h) {
      this.drop();
      this.soft = { half: new Target(this.gl, Math.ceil(scene.w / 3), Math.ceil(scene.h / 3)), a: new Target(this.gl, w, h), b: new Target(this.gl, w, h) };
    }
    return this.soft;
  }
  /** dim 0..1: the world steps back while the sheet is open. same: the scene has not changed since last time, so neither has its bloom. Draws to the screen, or to `into`. */
  draw(scene: Target, f: Frame, o: { dim: number; same?: boolean }, into: Target | null = null) {
    const { gl } = this, soft = f.quality === 2 || o.dim > 0;
    gl.disable(gl.BLEND);
    if (soft && !(o.same && this.soft)) {
      const { a, b, half } = this.targets(scene);
      half.bind(); this.down.use().set('uT', scene.tex).set('uPx', [0.75 / scene.w, 0.75 / scene.h]); drawFull(gl);
      a.bind(); this.down.set('uT', half.tex).set('uPx', [0.7 / half.w, 0.7 / half.h]); drawFull(gl);
      this.blur.use();
      for (const k of [1, 2.1]) {
        b.bind(); this.blur.set('uT', a.tex).set('uPx', [k / a.w, 0]); drawFull(gl);
        a.bind(); this.blur.set('uT', b.tex).set('uPx', [0, k / a.h]); drawFull(gl);
      }
    }
    // Where the white is wider than any other page, it stays white until the colour has got there.
    const life = f.revealR < 0 ? 0 : Math.min(1, f.revealR / (this.grade.edge === undefined ? 40 : 110));
    if (into) into.bind(); else bindScreen(gl);
    this.final.use().set('uT', scene.tex).set('uDim', o.dim).set('uBloom', soft ? 0.55 : 0).set('uLife', life).set('uWarm', this.grade.warm).set('uCool', this.grade.cool).set('uSunAt', this.grade.sun).set('uEdge', lerp(this.grade.edge ?? 0.24, 0.24, life));
    if (this.soft) this.final.set('uSoft', this.soft.a.tex);
    drawFull(gl);
    gl.enable(gl.BLEND);
  }
  private drop() { this.soft?.a.dispose(); this.soft?.b.dispose(); this.soft?.half.dispose(); this.soft = null; }
  dispose() { this.drop(); for (const p of [this.down, this.blur, this.final]) this.gl.deleteProgram(p.prog); }
}
