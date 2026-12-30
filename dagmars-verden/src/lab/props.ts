import { makeFrame } from '../core/frame';
import { bindScreen, blendPremultiplied, createGL, Target } from '../core/gl';
import type { PageId } from '../core/types';
import { PAGES } from '../pages/index';
import { profileAt, VOID } from '../sim/page';
import { pageLight, Post, World } from '../world';
import { Props, type PropId } from '../ui/props';

// ?lab=props&page=shore|chasm|crevice|gale | &flat=<rrggbb> plain backdrop | &r=<reveal> | &run=1 live, tap the things
// &script=0.0:show,2:attention,3:press-pencil,3.1:hide  &at=<seconds to photograph>  &calm=1
export default (canvas: HTMLCanvasElement, q: URLSearchParams) => {
  const f = makeFrame(), flat = q.get('flat'), page = PAGES[(q.get('page') ?? 'shore') as PageId];
  f.dpr = devicePixelRatio;
  canvas.width = f.resX = Math.round(innerWidth * f.dpr); canvas.height = f.resY = Math.round(innerHeight * f.dpr);
  f.reducedMotion = q.has('calm');
  const gl = createGL(canvas), props = new Props(gl);
  let back = () => { bindScreen(gl); const n = parseInt(flat!, 16); gl.clearColor((n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255, 1); gl.clear(gl.COLOR_BUFFER_BIT); };
  if (!flat) {
    const y = profileAt(page.ground, f.camX = Number(q.get('x') ?? page.obstacle.rect.x0 + 2));
    f.camY = (y >= VOID ? 0 : y) - 5.2; f.ppt = f.resX / 32; f.time = 3; f.revealX = f.camX; f.revealR = Number(q.get('r') ?? 1e6);
    const l = pageLight(page, f.camX); f.lightX = l.x; f.lightY = l.y; f.lightColor = l.color;
    const scene = new Target(gl, f.resX, f.resY, { msaa: 4, depth: true }), post = new Post(gl), world = new World(gl, page);
    post.grade = world.grade;
    world.update(f, []);
    scene.bind([1, 1, 1, 1]); blendPremultiplied(gl); world.drawBack(f); world.drawFront(f); scene.resolve();
    back = () => post.draw(scene, f, { dim: 0 });
  }
  const steps = (q.get('script') ?? '0:show').split(',').map((s) => s.split(':') as [string, string]);
  let t = 0, next = 0;
  const step = (dt: number) => {
    for (; next < steps.length && Number(steps[next]![0]) <= t; next++) {
      const w = steps[next]![1];
      if (w === 'show') props.shown = 1; else if (w === 'hide') props.shown = 0; else if (w === 'attention') props.attention = true;
      else props.press(w.slice(6) as PropId);
    }
    props.update(dt, f); t += dt;
  };
  const seek = (to: number) => { while (t < to) step(1 / 60); back(); props.draw(f); };
  seek(Number(q.get('at') ?? 4));
  Object.assign(window, { __ready: true, __props: props, __frame: f, __seek: seek, __err: gl.getError() });
  if (q.has('run')) {
    canvas.addEventListener('pointerdown', (e) => { const id = props.hit(e.clientX, e.clientY, f); if (id) props.press(id); });
    let last = performance.now();
    const tick = (now: number) => { step((now - last) / 1000); last = now; back(); props.draw(f); requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }
};
