// Still water seen from the side, and resin on a steep trunk: what a page has that is neither paper nor air.
import { FRAME_GLSL, setFrame, type Frame } from '../core/frame';
import { Mesh, type GL, type Program } from '../core/gl';
import { clamp, damp } from '../core/math';
import { rng } from '../core/rng';
import { profileAt, type PageDef, type Profile, type Zone } from '../sim/page';
import { Puffs } from './puffs';
import type { Kit } from './resources';
import { NIGHT_GLSL } from './dark';
import type { Resin, Water } from './scene';
import { FRONT_GLSL, RUN_GLSL } from './shader';

type WaterZone = Extract<Zone, { kind: 'water' }>; type ResinZone = Extract<Zone, { kind: 'resin' }>;
/** Terns of picture kept above the surface for rings and the swell. */
const ROOM = 0.6;
const RINGS = 8, RING_S = 2.6;

const PAINT = FRAME_GLSL + FRONT_GLSL + 'uniform sampler2D uPaper,uWash;\n' + RUN_GLSL + NIGHT_GLSL;
/** aAt: x, height of the ground there, and 0 at the surface .. 1 at the bottom. uPart: 0 the water behind, 1 the far half of the rings, 2 everything in front. */
export const WATER_VS = FRAME_GLSL + `in vec3 aAt; uniform float uPart,uZ; uniform vec4 uPool; out vec2 vP; out float vG;
void main(){ float top=uPool.x-(uPart>.5?${ROOM}:0.), low=uPart==1.?uPool.x:max(aAt.y+(uPart>1.?0.:.35),uPool.x); vG=aAt.y; vP=vec2(aAt.x,mix(top,low,aAt.z)); gl_Position=project(vP,1.); gl_Position.z=uZ; }`;
export const WATER_FS = PAINT + `
in vec2 vP; in float vG; out vec4 o; uniform float uPart; uniform vec4 uPool; // surface, depth, current, how much the veil hides
uniform vec3 uTop,uDeep,uGlint,uOwn; uniform vec4 uRings[${RINGS}]; uniform float uRain; // x, seconds, strength; and how hard it rains
float beams(vec2 p){ float q=p.x-p.y*.42; return smoothstep(.47,.64,textureLod(uWash,vec2(q*.036+uTime*.0021,.31),1.).r*.62+textureLod(uWash,vec2(q*.083-uTime*.0037,.73),1.).g*.38); }
void main(){
  float d=vP.y-uPool.x+.022*sin(vP.x*1.15-uTime*.9)+.013*sin(vP.x*2.7+uTime*1.35), ring=0.;
  for(int i=0;i<${RINGS};i++){ vec4 R=uRings[i]; if(R.z<=0.) continue;
    float life=1.-R.y/${RING_S.toFixed(1)}, r=.25+1.45*R.y, x=vP.x-R.x-uPool.z*.5*R.y; vec2 e=vec2(x,(vP.y-uPool.x)*6.5); float l=length(e), w=.05+.07*R.y;
    ring+=R.z*life*(.4+.6*life)*(exp(-pow((l-r)/w,2.))+.7*exp(-pow((l-r*.62)/w,2.)));
    d+=.07*R.z*life*sin((abs(x)-r)*5.)*exp(-pow((abs(x)-r)/.6,2.)); }
  // Every drop has a place and a moment of its own: three rows of them, each square in its own time.
  if(uRain>0.) for(int i=0;i<3;i++){ float n=float(i), wide=.9+.35*n, t=uTime*(.8+.13*n)+n*.37, cell=floor(vP.x/wide+n*.4), on=hash21(vec2(cell,n+3.)), life=fract(t+on), turn=floor(t+on), h=hash21(vec2(cell*1.7+turn,n));
    float x=vP.x-(cell+.3+.4*h-n*.4)*wide, l=length(vec2(x,(vP.y-uPool.x-(h-.3)*.10)*6.)), r=.03+.34*life; ring+=step(h,uRain)*(1.-life)*.7*exp(-pow((l-r)/(.022+.02*life),2.)); }
  bool run=runs(); float f=uReveal.z<0.?-99.:99.; if(run) f=front(vP,1.,1.);
  float m=run?smoothstep(0.,.05,f):step(0.,f);
  if(uHours.x>0.&&m<=0.){ float q=exp(-pow((d-.05)/.05,2.)); o=uPart<.5?vec4(embossed(-.75*exp(-max(d,0.)*4.)+.5*q-.10*step(0.,d),texture(uPaper,vP*.125).r),1.):vec4(0.); return; } // white: a dent in the paper
  if(uPart==1.){ float a=clamp(ring*1.4,0.,1.)*.8; o=vec4(inNight(mix(vec3(.93),uGlint,m),vP,1.,m)*a,a); return; }
  float k=clamp(d/uPool.y,0.,1.), under=smoothstep(-.02,.02,d);
  // Strokes laid level, and drawn along by the current.
  vec4 g=texture(uPaper,vP*.125), w=texture(uWash,vP*.045); float slow=uTime*uPool.z, drag=texture(uWash,vec2(vP.x-slow*.35,vP.y*3.6)*vec2(.021,.055)).b-.5, light=beams(vP);
  if(uPart<.5){
    float tone=mix(.40,.03,pow(k,.55))+.07*drag+.16*light*exp(-1.7*k);
    vec2 h=texture(uPaper,vP*vec2(.10,.125)).ba; tone*=1.-(h.x*.30+h.y*.36*k)*(.55+.5*g.g);
    vec3 col=mix(uTop,uDeep,smoothstep(-.05,.78,k+.12*drag)); col=pow(col,vec3(1.+(w.r-.5)*.55+(.5-g.g)*.16-.22*drag));
    col+=mix(uTop,uGlint,.35)*light*.62*exp(-1.6*k);
    // Under its own skin the water is a mirror: a paler band that hangs from the surface.
    col=mix(col,uTop*1.22,.42*exp(-d*3.2)*(.55+.9*(drag+.5)));
    vec3 grey=lead(tone), c=run&&f>-3.&&f<14.?soak(grey,col,f,m,w,g):mix(grey,col,m);
    vec3 dark=c*(1.+(g.r-.5)*.2); c=inNight(dark,vP,1.,m);
    if(uNight.a>0.) c+=mix(vec3(dot(uOwn,vec3(.3,.59,.11)))*1.25+uOwn*.85,uOwn,m)*(.22+.78*smoothstep(.05,.85,k))*(.72+.5*w.g+.5*drag); // light of its own, from the bottom
    o=vec4(c,1.); return; }
  // In front: a thin wash that thickens with depth, and light that wanders over the bottom.
  float a=uPool.w*under*(.30+.70*smoothstep(0.,.9,k))*(1.+.35*drag), bed=vG-vP.y; vec3 c=mix(lead(mix(.30,.10,k)),mix(uTop,uDeep,.30+.55*k),m)*a;
  float web=1.-abs(textureLod(uWash,vP*vec2(.11,.20)+vec2(uTime*.011,uTime*.006),1.).g+textureLod(uWash,vP*vec2(.13,.17)+vec2(.4-uTime*.009,uTime*.008),1.).g-1.)*9.;
  float lit=under*(.13*light*exp(-1.3*k)+.20*max(web,0.)*exp(-max(bed,0.)*2.6)*(.35+.65*light)*exp(-1.*k)); c+=mix(vec3(.8),uGlint,m)*lit;
  // The surface: a cut edge of paper that catches the sky in places, and a second, broken gleam just below it.
  vec2 s=vec2(vP.x-slow*.8,0.); float wide=texture(uWash,s*.043+.11).r, fine=texture(uWash,s*.19+vec2(uTime*.012,.63)).a;
  float cut=(1.-smoothstep(.022,.022+1.6/uPpt,abs(d-.022)))*(.45+.55*smoothstep(.42,.60,wide*.7+fine*.3)), low=(1.-smoothstep(.0,.032,abs(d-.17-.05*(fine-.5))))*smoothstep(.56,.70,wide*.5+fine*.5);
  float star=smoothstep(.80,.97,fine*.6+wide*.55+.12*sin(uTime*1.6+vP.x*5.))*exp(-pow((d-.03)/.075,2.));
  float shine=clamp(max(max(cut*.92,low*.55),star)+clamp(ring*1.4,0.,1.)*.62*smoothstep(-.03,.03,d),0.,1.);
  float shade=.34*under*exp(-pow((d-.10)/.09,2.)); c*=1.-shade; a+=shade*(1.-a);
  c=mix(c,mix(vec3(.95),uGlint,m),shine); a=mix(a,1.,shine);
  o=vec4(inNight(c,vP,1.,m),a)*(1.-smoothstep(-.06,.03,-bed)); }`;

/** aAt: along the face, across it, and where that is in the world. Across: 0 is the line that is climbed, positive is into the wood. */
export const RESIN_VS = FRAME_GLSL + `in vec4 aAt; uniform float uZ; out vec2 vA; out vec2 vP; void main(){ vA=aAt.xy; vP=aAt.zw; gl_Position=project(vP,1.); gl_Position.z=uZ; }`;
export const RESIN_FS = PAINT + `
in vec2 vA; in vec2 vP; out vec4 o; uniform vec3 uBody,uShine; uniform vec4 uRun; // length of the face, speed
uniform vec4 uTouch; // somebody has hold of it from this height to that: how fresh it is, and how far off the face they stand
/** Thick below, drawn out above: a drop on its way down, one every \`gap\` tern. */
float drop(float y,float gap,float seed){ float h=fract((y-uTime*uRun.y)/gap+seed); float r=clamp((.10-1.+h)*gap/.17,0.,1.); return h*h*h*h*h*h*sqrt(1.-r*r); }
void main(){ float best=-1., deep=0., lie=0.; vec4 w=texture(uWash,vec2(vA.x*.07,vA.y*.018)), g=texture(uPaper,vP*.125);
  for(int i=0;i<6;i++){ float n=float(i), h=fract(n*.618+.13), at=i==0?.05:.06+.30*n+.12*h, end=uRun.x*(i==0?1.02:.35+.72*fract(n*.755+.2)), from=uRun.x*(i==0?-.1:.42*fract(n*.381));
    float bow=(textureLod(uWash,vec2(n*.171+.05,vA.y*.023),1.).r-.5)*(i==0?.14:.62), bead=drop(vA.y+.6*h,i==0?2.7:3.2+2.6*h,h);
    float thick=(i==0?.13:.085+.06*h)*(.7+.6*w.g)+(i==0?.22:.19)*bead*(.55+.45*h);
    // Where a run ends it hangs in a drop of its own.
    float tail=vA.y-end, r=clamp((tail+.15)/.15,0.,1.), tip=i==0?0.:.15*exp(-max(-tail-.15,0.)*2.6); thick=(thick*(tail>-.15?.6:1.)+tip)*smoothstep(-.2,2.6,vA.y-from)*(i==0?1.:sqrt(1.-r*r));
    float e=thick-.018-abs(vA.x-at-bow); if(e>best){ best=e; deep=thick; lie=(vA.x-at-bow)/max(thick,.01); } }
  float a=clamp(best*uPpt/1.2+.5,0.,1.);
  // Between the runs the wood is wet: a thin glaze that creeps down with them.
  float film=.30*smoothstep(-.01,.03,vA.x)*(1.-smoothstep(.35,1.55,vA.x+(w.g-.5)*.9))*smoothstep(.30,.62,texture(uWash,vec2(vA.x*.21,(vA.y-uTime*uRun.y)*.034)).r);
  // Where somebody has slid there is a smear, and between them and the wood it hangs in threads.
  if(uTouch.z>.01){ float s=uTouch.z*smoothstep(uTouch.x-.2,uTouch.x+.5,vP.y)*(1.-smoothstep(uTouch.y-.1,uTouch.y+.25,vP.y));
    film=max(film,s*.75*smoothstep(-.04,.0,vA.x)*(1.-smoothstep(.45,1.15,vA.x+(w.g-.5)*.5))*(.35+.65*smoothstep(.38,.60,texture(uWash,vec2(vA.x*.55,vA.y*.02)).b)));
    float q=-vA.x/max(uTouch.w,.05); if(q>0.&&q<1.&&uTouch.w>.05) for(int i=0;i<6;i++){ float n=float(i), y=mix(uTouch.x+.3,uTouch.y-.2,(n+.5+.35*sin(n*4.7))/6.)+.55*uTouch.w*q*(1.-q)*(1.2+sin(n*2.1))+.25*q*sin(n*3.3);
      float e=.02+.07*pow(abs(q-.5)*2.,3.)-abs(vP.y-y); if(e>best){ best=e; deep=.05; lie=(vP.y-y)/.05; } a=max(a,clamp(e*uPpt/1.2+.5,0.,1.)*s); } }
  if(a+film<=.004) discard;
  bool run=runs(); float f=uReveal.z<0.?-99.:99.; if(run) f=front(vP,1.,1.); float m=run?smoothstep(0.,.05,f):step(0.,f);
  float in_=clamp(best/max(deep,.02),0.,1.), dome=sqrt(in_), rim=1.-smoothstep(0.,.045,best);
  // Light goes in on one side and gathers at the other, as it does in amber.
  float side=smoothstep(-.6,.9,lie); vec3 col=mix(uBody*uBody*.85,uBody*1.08,dome*.55+.45*side); col=mix(col,uShine,.72*side*smoothstep(.25,.9,dome)*(.5+.7*g.g)); col*=1.-.5*rim;
  float spark=smoothstep(.20,.08,abs(lie+.42))*smoothstep(.075,.13,deep)*smoothstep(.40,.60,texture(uWash,vec2(vA.x*.3,(vA.y-uTime*uRun.y*.6)*.11)).a); col+=.42*spark;
  // It has kept its colour when nothing else has, only paler.
  float tone=mix(.36,.70,dome)*(1.-.5*rim)+.30*spark; vec3 c=mix(mix(lead(tone*(.92+.16*g.g)),col,.6),col,m); a*=mix(.94,.97,m);
  float under=film*mix(.75,1.,m)*(1.-a); o=vec4(c*a+uBody*under,a+under); }`;

/** x of a steep face at height y. */
function faceAt(g: Profile, z: ResinZone, y: number): number {
  for (let i = 1; i < g.length; i++) {
    const [ax, ay] = g[i - 1]!, [bx, by] = g[i]!;
    if (Math.abs(by - ay) > 2 * (bx - ax) && ax >= z.rect.x0 - 0.2 && bx <= z.rect.x1 + 0.2 && y >= Math.min(ay, by) && y <= Math.max(ay, by)) return ax + ((bx - ax) * (y - ay)) / (by - ay);
  }
  return (z.rect.x0 + z.rect.x1) / 2;
}
function grid(cols: number, rows: number): Uint16Array {
  const t: number[] = [];
  for (let c = 0; c + 1 < cols; c++) for (let r = 0; r + 1 < rows; r++) { const a = c * rows + r, b = a + rows; t.push(a, b, a + 1, b, b + 1, a + 1); }
  return Uint16Array.from(t);
}

type Swimmer = { x: number; y: number; h: number; wet: boolean; next: number; breath: number };
/** The water of a page. The world tells it who is there; it draws what is behind them, the rings around them, and what is in front. */
export class Lake {
  private mesh: Mesh; private pool: Float32Array; private rings = new Float32Array(RINGS * 4); private at = 0;
  private who: Swimmer[] = []; private spray: Puffs; private r = rng(29);
  private z: WaterZone;
  constructor(gl: GL, private kit: Kit, page: PageDef, z: WaterZone, private look: Water) {
    this.z = z;
    const { x0, x1, y0, y1 } = z.rect, a = x0 - 0.4, b = x1 + 0.4, xs = page.ground.map(([x]) => x).filter((x) => x > a && x < b), v: number[] = [];
    for (let x = a; x < b; x += 0.8) xs.push(x);
    xs.push(b); xs.sort((p, q) => p - q);
    for (const x of xs) { const g = profileAt(page.ground, x); v.push(x, g, 0, x, g, 1); }
    this.mesh = new Mesh(gl, [3], Float32Array.from(v), grid(xs.length, 2));
    this.pool = Float32Array.of(y0, y1 - y0, z.current, look.veil);
    this.spray = new Puffs(gl, y0);
  }
  get tris() { return this.mesh.count / 3; }
  private ring(x: number, strength: number) { this.rings.set([x, 0, strength, 0], this.at * 4); this.at = (this.at + 1) % RINGS; }

  /** i: whose turn it is; the same one keeps the same number for as long as it is here. */
  meet(i: number, x: number, y: number, h: number, w: number, vx: number, dt: number): void {
    const { rect: { x0, x1, y0 }, current } = this.z, s = (this.who[i] ??= { x, y, h, wet: false, next: 0, breath: 1 });
    const same = Math.abs(x - s.x) < 2 && Math.abs(y - s.y) < 3, over = x > x0 - 0.4 && x < x1 + 0.4, wet = over && y > y0 + 0.06, up = y - h < y0 - 0.05, was = s.wet && s.y - s.h < y0 - 0.05;
    const size = Math.min(1, 0.35 + w * 0.09), fall = Math.abs(y - s.y) / Math.max(dt, 1e-3);
    if (same && over && wet !== s.wet) { this.ring(x, size); if (fall > 2.5) this.spray.kick(x, y0, Math.min(18, 5 + fall), Math.min(1.8, 0.7 + fall * 0.09), -vx, 16); s.next = 0.35; }
    // The last of it goes under, or the first of it comes up.
    else if (same && wet && up !== was) { this.ring(x, size * 0.8); s.next = 0.6; }
    if (wet && up && (s.next -= dt * (0.5 + 0.55 * Math.min(3, Math.abs(vx - current)))) < 0) {
      s.next = 0.8 + this.r() * 0.3; this.ring(x + (this.r() - 0.5) * w * 0.4, 0.55 * size);
      if (Math.abs(vx - current) > 2.4) this.spray.kick(x - Math.sign(vx) * w * 0.35, y0, 2, 0.8, vx, 16);
    }
    // Whoever is all the way down lets go of a little air now and then.
    if (wet && !up && (s.breath -= dt) < 0) { s.breath = 0.5 + this.r() * 1.6; this.spray.kick(x + Math.sign(vx) * w * 0.3, y - h * 0.8, 1 + Math.floor(this.r() * 2), 0.35, vx, -5); }
    s.x = x; s.y = y; s.h = h; s.wet = wet;
  }
  update(dt: number): void {
    for (let i = 0; i < RINGS; i++) { const k = i * 4; if (this.rings[k + 2]! > 0 && (this.rings[k + 1]! += dt) > RING_S) this.rings[k + 2] = 0; }
    this.spray.update(dt);
  }
  /** How hard it rains on it. */
  rain = 0;
  private get stirred() { if (this.rain > 0) return true; for (let i = 0; i < RINGS; i++) if (this.rings[i * 4 + 2]! > 0) return true; return false; }
  private use(f: Frame, part: number, z: number): Program {
    const { kit, look } = this;
    return setFrame(kit.water.use(), f).set('uPaper', kit.paper).set('uWash', kit.wash).set('uPart', part).set('uZ', z).set('uPool', this.pool).set('uTop', look.surface).set('uDeep', look.deep).set('uGlint', look.glint).set('uOwn', look.own ?? NONE).set('uRings', this.rings).set('uRain', this.rain);
  }
  /** Opaque: goes with the solid sheets, at its own place in the pile. */
  drawBack(f: Frame, z: number): void { this.use(f, 0, z); this.mesh.draw(); }
  drawFarRings(f: Frame, z: number): void { if (this.stirred) { this.use(f, 1, z); this.mesh.draw(); } }
  drawFront(f: Frame): void {
    this.use(f, 2, 0); this.mesh.draw();
    if (this.spray.active) { setFrame(this.kit.puff.use(), f).set('uSand', this.look.glint).set('uFalls', FOAM); this.spray.mesh.draw(POINTS); }
  }
  dispose(): void { this.mesh.dispose(); this.spray.dispose(); }
}
/** gl.POINTS */
const POINTS = 0;

const NONE = [0, 0, 0];
/** Drops on a faded page. */
const FOAM = [0.88, 0.88, 0.88], AMBER = [0.78, 0.55, 0.26];
/** How far from the wood it still hangs in threads. */
const REACH = 1.3;
/** Resin on its way down a face. It moves at the speed at which one slides back. */
export class Flow {
  private mesh: Mesh; private run: Float32Array; private drops: Puffs; private next = 1; private r = rng(31); private face: (y: number) => number; private z: ResinZone;
  constructor(gl: GL, private kit: Kit, page: PageDef, z: ResinZone, private look: Resin) {
    this.z = z; this.face = (y) => faceAt(page.ground, z, y);
    const { y0, y1 } = z.rect, v: number[] = [], n = Math.ceil(y1 - y0);
    for (let i = 0; i <= n; i++) { const y = y0 + ((y1 - y0) * i) / n, x = this.face(y); for (const u of [-REACH, 1.9]) v.push(u, y - y0, x + u, y); }
    this.mesh = new Mesh(gl, [4], Float32Array.from(v), grid(n + 1, 2));
    this.run = Float32Array.of(y1 - y0, z.slide, 0, 0);
    this.drops = new Puffs(gl, y1);
  }
  private touch = new Float32Array(4); private held = false;
  /** Somebody is here: do they lean on the wood? */
  meet(a: { x: number; y: number; w: number; h: number }): void {
    const { touch: t, z: { rect: { y0, y1 } } } = this, off = this.face(clamp(a.y - a.h / 2, y0, y1)) - a.x - a.w / 2;
    if (off > REACH - 0.2 || off < -a.w - 1 || a.y < y0 + 1) return;
    if (t[2]! < 0.05) { t[0] = a.y - a.h * 0.8; t[1] = a.y - 0.1; }
    // What it leaves behind reaches from the highest place it had hold of to the lowest.
    t[0] = Math.min(t[0]!, a.y - a.h * 0.8); t[1] = Math.max(Math.min(t[1]!, a.y + 4), a.y - 0.1); t[3] = Math.max(0, off); this.held = true;
  }
  get tris() { return this.mesh.count / 3; }
  update(dt: number): void {
    this.drops.update(dt);
    this.touch[2] = damp(this.touch[2]!, this.held ? 1 : 0, this.held ? 3 : 0.5, dt); if (!this.held) this.touch[3] = 0;
    this.held = false;
    if ((this.next -= dt) > 0) return;
    const { y0, y1 } = this.z.rect, y = y0 + (y1 - y0) * this.r() * 0.9;
    this.next = 0.7 + this.r() * 1.8; this.drops.kick(this.face(y) - 0.45, y, 1, 0.3, 0.9, 11);
  }
  draw(f: Frame, z: number): void { setFrame(this.kit.resin.use(), f).set('uPaper', this.kit.paper).set('uWash', this.kit.wash).set('uZ', z).set('uBody', this.look.color).set('uShine', this.look.light).set('uRun', this.run).set('uTouch', this.touch); this.mesh.draw(); }
  drawFront(f: Frame): void { if (this.drops.active) { setFrame(this.kit.puff.use(), f).set('uSand', this.look.light).set('uFalls', AMBER); this.drops.mesh.draw(POINTS); } }
  dispose(): void { this.mesh.dispose(); this.drops.dispose(); }
}
