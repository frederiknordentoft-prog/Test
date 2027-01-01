import type { Frame } from '../core/frame';
import { bindScreen, drawFull, FULL_VS, Program, Target, type GL } from '../core/gl';
import type { Kit } from './kit';
import type { Grade } from './scene';

const V = 'in vec2 vUv; out vec4 o; ';
const DOWN = V + `uniform sampler2D uT; uniform vec2 uPx; void main(){ vec2 u=vec2(vUv.x,1.-vUv.y);
  o=.25*(texture(uT,u+uPx*vec2(-1,-1))+texture(uT,u+uPx*vec2(1,-1))+texture(uT,u+uPx*vec2(-1,1))+texture(uT,u+uPx*vec2(1,1))); }`;
const BLUR = V + `uniform sampler2D uT; uniform vec2 uPx; void main(){ vec2 u=vec2(vUv.x,1.-vUv.y);
  o=texture(uT,u)*.227+(texture(uT,u+uPx*1.385)+texture(uT,u-uPx*1.385))*.316+(texture(uT,u+uPx*3.231)+texture(uT,u-uPx*3.231))*.0703; }`;
/** The page: paper from edge to edge, and the picture painted on it with a wet brush that never quite kept to the line. */
const FINAL = V + `uniform sampler2D uT,uSoft,uPaper,uWash; uniform float uLife,uBloom,uShow,uDim; uniform vec3 uWarm,uCool,uPage; uniform vec2 uSunAt,uSize; uniform vec4 uBox; uniform vec4 uBleed; uniform float uUnit;
void main(){ vec2 px=vUv*uSize, q=px/uUnit; vec4 g=texture(uPaper,q*.0042), w=texture(uWash,q*.0011+.37), w2=texture(uWash,q*.0034+.11);
  vec3 page=uPage*(1.+(g.r-.5)*.15+(w.r-.5)*.022); o=vec4(page,1.);
  vec2 a=px-uBox.xy, b=uBox.xy+uBox.zw-px; // how far inside each edge; an edge that runs off the page has no edge
  float d=min(min(a.x+uBleed.x,b.x+uBleed.y),min(a.y+uBleed.z,b.y+uBleed.w))/uUnit;
  d+=(w.g-.5)*30.+(w2.g-.5)*22.+(w2.a-.5)*5.+(g.g-.5)*3.-9.;
  if(d>-14.){
    vec2 v=clamp(a/uBox.zw,0.,1.), u=vec2(v.x,1.-v.y); vec3 c=texture(uT,u).rgb;
    if(uBloom>0.){ vec3 s=texture(uSoft,u).rgb; vec3 glow=max(s-.66,0.)*uBloom; c=1.-(1.-c)*(1.-glow*mix(vec3(1.),uWarm,uLife)); }
    float l=1.-smoothstep(0.,1.05,length((v-uSunAt)*vec2(1.,.8)));
    c*=mix(vec3(1.02),mix(uCool,uWarm,l),uLife); c=mix(c,c*c*(3.-2.*c),mix(.08,.20,uLife));
    float y=dot(c,vec3(.3,.59,.11)); c=mix(vec3(y),c,1.+.10*uLife);
    vec2 e=(v-.5)*vec2(1.,1.05); c*=1.-smoothstep(.40,1.,length(e))*.16;
    float in_=smoothstep(-.8,1.2,d), rim=exp(-max(d,0.)*.22)*.55;
    // Where the wash stopped, the pigment settled; and a last thin stain went on a little further.
    vec3 wet=c*mix(vec3(1.),c*.55+.42,rim*(1.-smoothstep(.75,1.,y)));
    float stain=.20*smoothstep(-9.,-1.,d)*(1.-in_)*(1.-y)*step(.0,uShow);
    page*=1.-stain*(1.-c*.6);
    o.rgb=mix(page,wet,in_*uShow); }
  o.rgb*=1.-uDim; }`;

export type PageBox = { x: number; y: number; w: number; h: number; /** Sides that run off the page: px beyond it. */ bleed: [number, number, number, number] };

export class Post {
  private down: Program; private blur: Program; private final: Program; private soft: { a: Target; b: Target; half: Target } | null = null;
  constructor(readonly gl: GL, private kit: Kit) { this.down = new Program(gl, FULL_VS, DOWN); this.blur = new Program(gl, FULL_VS, BLUR); this.final = new Program(gl, FULL_VS, FINAL); }
  private targets(scene: Target) {
    const w = Math.ceil(scene.w / 8), h = Math.ceil(scene.h / 8);
    if (this.soft?.a.w !== w || this.soft.a.h !== h) { this.drop(); this.soft = { half: new Target(this.gl, Math.ceil(scene.w / 3), Math.ceil(scene.h / 3)), a: new Target(this.gl, w, h), b: new Target(this.gl, w, h) }; }
    return this.soft;
  }
  /** box in device px from the top left. page: colour of the paper. life: how much of the picture has its colour. show: how much of the picture there is. */
  draw(scene: Target, f: Frame, box: PageBox, page: readonly number[], grade: Grade, life: number, show: number, unit: number, dim = 0) {
    const { gl } = this, soft = f.quality === 2;
    gl.disable(gl.BLEND);
    if (soft) {
      const { a, b, half } = this.targets(scene);
      half.bind(); this.down.use().set('uT', scene.tex).set('uPx', [0.75 / scene.w, 0.75 / scene.h]); drawFull(gl);
      a.bind(); this.down.set('uT', half.tex).set('uPx', [0.7 / half.w, 0.7 / half.h]); drawFull(gl);
      this.blur.use();
      for (const k of [1, 2.1]) { b.bind(); this.blur.set('uT', a.tex).set('uPx', [k / a.w, 0]); drawFull(gl); a.bind(); this.blur.set('uT', b.tex).set('uPx', [0, k / a.h]); drawFull(gl); }
    }
    bindScreen(gl);
    this.final.use().set('uT', scene.tex).set('uPaper', this.kit.paper).set('uWash', this.kit.wash).set('uBloom', soft ? 0.7 : 0).set('uLife', life).set('uWarm', grade.warm).set('uCool', grade.cool).set('uSunAt', grade.sun)
      .set('uSize', [gl.drawingBufferWidth, gl.drawingBufferHeight]).set('uBox', [box.x, box.y, box.w, box.h]).set('uBleed', box.bleed).set('uPage', page).set('uShow', show).set('uUnit', unit).set('uDim', dim);
    if (this.soft) this.final.set('uSoft', this.soft.a.tex);
    drawFull(gl); gl.enable(gl.BLEND);
  }
  private drop() { this.soft?.a.dispose(); this.soft?.b.dispose(); this.soft?.half.dispose(); this.soft = null; }
}
