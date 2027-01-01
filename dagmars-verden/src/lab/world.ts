import { bindScreen, blendPremultiplied, createGL, Mesh, Target, type GL } from '../core/gl';
import { makeFrame, setFrame, type Frame } from '../core/frame';
import type { PageId } from '../core/types';
import { profileAt, VOID } from '../sim/page';
import { PAGES } from '../pages/index';
import { LAYOUT, LayerBuilder, Mat, type Shade } from '../world/builder';
import { outline, type Line, type Pt } from '../world/geom';
import { getKit } from '../world/resources';
import { pageLight, Post, World, type Actor } from '../world';

// &free=1: this page with every hour and weather of the last one: &h=<hour>&cloud=&rain=&snow=&wind=<0..1>
// ?lab=world&page=shore|chasm|crevice|gale&r=<reveal radius, -1 faded, 1e6 restored>&x=&y=&cx=&foot=&t=&grid=&view=&dim=&m=<measure 0..1>&wisp=<0..1>&q=<quality>&run=1&nocreature=1
export default (canvas: HTMLCanvasElement, q: URLSearchParams) => {
  const num = (k: string, d: number) => Number(q.get(k) ?? d);
  const plain = PAGES[(q.get('page') ?? 'shore') as PageId], page = q.get('free') ? { ...plain, giant: PAGES.white.giant } : plain, f = makeFrame();
  f.dpr = devicePixelRatio;
  canvas.width = f.resX = Math.round(innerWidth * f.dpr); canvas.height = f.resY = Math.round(innerHeight * f.dpr);
  const gl = createGL(canvas), floor = (x: number) => { const y = profileAt(page.ground, x); return y >= VOID ? 0 : y; };
  f.ppt = f.resX / num('view', 32); f.camX = num('x', page.obstacle.rect.x0); f.camY = num('y', floor(f.camX) - (0.5 - num('foot', 0.15)) * f.resY / f.ppt);
  f.time = num('t', 3); f.grid = num('grid', 0); f.quality = num('q', 2) as Frame['quality'];
  const actor: Actor = { x: num('cx', f.camX - 4.5), y: 0, vx: 0, w: 5.4, h: 5 };
  actor.y = num('cy', floor(actor.x));
  f.revealX = num('rx', actor.x); f.revealY = num('ry', actor.y); f.revealR = num('r', 1e6);
  const scene = new Target(gl, f.resX, f.resY, { msaa: 4, depth: true }), post = new Post(gl);
  const t0 = performance.now(), world = new World(gl, page, page.giant && { hour: num('h', 9), cloud: num('cloud', 0.2), rain: num('rain', 0), snow: num('snow', 0), wind: num('wind', 0.2) });
  const built = performance.now() - t0;
  post.grade = world.grade;
  world.wispProgress = num('wisp', 0);
  const actors = q.get('nocreature') ? [] : [actor], animal = new StandIn(gl);
  const draw = () => {
    const l = pageLight(page, f.camX);
    f.lightX = l.x; f.lightY = l.y; f.lightColor = l.color;
    world.update(f, actors);
    scene.bind([1, 1, 1, 1]);
    blendPremultiplied(gl);
    world.drawBack(f);
    if (actors.length) animal.draw(f, actor);
    world.drawFront(f);
    if (page.obstacle.measure) world.drawMeasure(f, page.obstacle.measure, num('m', 0));
    scene.resolve();
    bindScreen(gl);
    post.draw(scene, f, { dim: num('dim', 0) });
  };
  /** Another place, seen another way, without building the page again. */
  const set = (x: number, view: number, foot: number, r: number, cx: number) => {
    f.ppt = f.resX / view; f.camX = x; actor.x = cx; actor.y = floor(cx); f.camY = actor.y - (0.5 - foot) * f.resY / f.ppt;
    f.revealX = cx; f.revealY = actor.y; f.revealR = r; f.dt = 5; draw(); f.dt = 1 / 60;
  };
  draw();
  const js = performance.now();
  for (let i = 0; i < 20; i++) world.update(f, actors);
  Object.assign(window, { __world: world, __frame: f, __draw: draw, __set: set, __ready: true, __stats: { built: Math.round(built), update: (performance.now() - js) / 20, ...world.stats, err: gl.getError() } });
  if (q.get('run')) { let last = performance.now(); const tick = (now: number) => { f.dt = Math.min(0.05, (now - last) / 1000); last = now; f.time += f.dt; actor.vx = num('v', 0); actor.x += actor.vx * f.dt; actor.y = floor(actor.x); f.camX += actor.vx * f.dt; f.camY += (floor(f.camX) - 5.2 - f.camY) * 0.03; draw(); requestAnimationFrame(tick); }; requestAnimationFrame(tick); }
};

const INK = '#1B2333', LIFT: Shade = { dx: 0.07, dy: 0.09, soft: 0.16, alpha: 0.25 };
/** A child's animal, about 5 tern tall, only here to judge the stage. */
class StandIn {
  private mesh: Mesh;
  constructor(private gl: GL) { const b = drawAnimal().bake(); this.mesh = new Mesh(gl, LAYOUT, b.verts, b.idx); }
  draw(f: Frame, a: Actor) {
    const k = getKit(this.gl), p = setFrame(k.blend.use(), f);
    p.set('uPaper', k.paper).set('uWash', k.wash).set('uSway', 0).set('uAlpha', 1).set('uCast', [0, 0, 0, 0]).set('uShade', [0.1, 0.2, 0.3]).set('uSun', [0, 0, 0])
      .set('uLayer', [1, -a.x, -a.y]).set('uSoft', 1).set('uThick', 0.1).set('uAir', [1, 1, 1, 0]).set('uPile', [0, 0.0001]).set('uPush', 0).set('uDuck', 0);
    this.mesh.draw();
  }
}
function drawAnimal(): LayerBuilder {
  const l = new LayerBuilder(1, false), paint = '#F3EDDD', far = '#E0D9C8';
  const ink = (pts: readonly Pt[], inset: number, a: number, b: number, w: number) => {
    const c = outline(pts, 0.07), n = c.length, p: Line = [], cw = c.reduce((s, q, i) => { const e = c[(i + 1) % n]!; return s + q[0] * e[1] - e[0] * q[1]; }, 0) > 0 ? 1 : -1;
    for (let i = Math.floor(a * n); i <= b * n; i++) { const u = c[(i + n - 2) % n]!, q = c[i % n]!, v = c[(i + 2) % n]!, k = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1, j = inset + 0.025 * Math.sin(i * 0.31); p.push([q[0] - ((v[1] - u[1]) / k) * j * cw, q[1] + ((v[0] - u[0]) / k) * j * cw]); }
    l.strip(p, (t) => w * (0.72 + 0.38 * Math.sin(t * 9 + 1) * Math.sin(t * 4)), { paint: INK, mat: Mat.ink, raw: true, shade: null });
  };
  const piece = (p: Pt[], c: string, a: number, b: number, w: number) => { l.sheet(p, { paint: c, shade: LIFT, step: 0.05, depth: 0.55 }); ink(p, 0.14, a, b, w); };
  const leg = (cx: number, top: number, p: string, bow: number) => piece([[cx - 0.36, top], [cx - 0.3 + bow, top * 0.5], [cx - 0.3, -0.16], [cx - 0.12, 0], [cx + 0.34, 0], [cx + 0.44, -0.16], [cx + 0.26 + bow, top * 0.5], [cx + 0.34, top]], p, 0.06, 0.9, 0.055);
  piece([[-1.7, -2.5], [-2.3, -2.85], [-2.65, -3.5], [-2.5, -4.1], [-2.16, -4.05], [-2.2, -3.5], [-1.95, -3.15], [-1.5, -2.95]], far, 0.05, 0.86, 0.05);
  leg(-0.55, -2, far, 0.06); leg(1.75, -2.1, far, -0.05); leg(-1.3, -2.1, paint, -0.05); leg(1.05, -2.1, paint, 0.05);
  piece([[-1.85, -1.75], [-2.1, -2.5], [-1.65, -3.15], [-0.6, -3.3], [0.45, -3.2], [1.05, -3.5], [1.3, -4.2], [1.65, -4.75], [2.35, -4.92], [3.0, -4.7], [3.4, -4.2], [3.25, -3.72], [2.6, -3.55], [2.2, -3.2], [2.2, -2.3], [1.85, -1.65], [0.9, -1.4], [-0.6, -1.36]], paint, 0.01, 1.02, 0.07);
  piece([[1.5, -4.35], [1.25, -4.95], [1.42, -5.55], [1.78, -5.15], [1.95, -4.55]], paint, 0.02, 0.84, 0.05);
  l.sheet([[2.49, -4.36], [2.62, -4.5], [2.75, -4.36], [2.62, -4.22]], { paint: INK, mat: Mat.ink, shade: null, step: 0.03, depth: 0.1 });
  for (const [sx, h] of [[-1.35, 0.62], [-0.8, 0.85], [-0.2, 0.7], [0.4, 0.78]] as const) l.strip([[sx, -3.06], [sx + 0.1, -3.06 + h * 0.5], [sx - 0.02, -3.06 + h]], () => 0.05, { paint: INK, mat: Mat.ink, step: 0.06, shade: null });
  return l;
}
