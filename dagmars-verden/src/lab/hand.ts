import { bindScreen, blendPremultiplied, createGL, drawFull, FULL_VS, Program, Target } from '../core/gl';
import { FRAME_GLSL, makeFrame, setFrame } from '../core/frame';
import { PAGES } from '../pages/index';
import { profileAt } from '../sim/page';
import { livePage } from '../sim/things';
import { Night } from '../world/dark';
import { Hand } from '../world/hand';
import { getKit } from '../world/resources';

// Viskeren's hand alone in front of a plain night. ?lab=hand&x=<finger tips>&speed=<tern/s>&after=<0..1>&up=<height of the finger tips>&content=<seconds into being content, -1 none>&calm=1&view=32&cam=<x>&t=<seconds before the picture>
export default (canvas: HTMLCanvasElement, q: URLSearchParams) => {
  const num = (k: string, d: number) => Number(q.get(k) ?? d), f = makeFrame(), page = livePage(PAGES.hand, !!q.get('calm')), t = page.things!, rest = page.chase!.rest;
  f.dpr = devicePixelRatio; f.resX = canvas.width = innerWidth * f.dpr; f.resY = canvas.height = innerHeight * f.dpr; f.revealR = q.get('calm') ? 1e6 : -1;
  const gl = createGL(canvas), t0 = performance.now(), hand = new Hand(gl, getKit(gl), page), made = performance.now() - t0, night = new Night(page), scene = new Target(gl, f.resX, f.resY, { msaa: 4, depth: true });
  const back = new Program(gl, FULL_VS, `${FRAME_GLSL} in vec2 vUv; out vec4 o; uniform float uX,uY; void main(){ vec2 p=uCam+(vUv-.5)*uRes/uPpt; vec3 c=mix(vec3(.13,.17,.34),vec3(.25,.29,.47),vUv.y); c=mix(c,vec3(.10,.12,.22),smoothstep(0.,.05,p.y-uY)); c=mix(c,vec3(.93,.92,.90),smoothstep(-5.,-5.6,p.x-uX+.9*fbm(p*.7))); o=vec4(c,1.); }`), show = new Program(gl, FULL_VS, 'uniform sampler2D uT; in vec2 vUv; out vec4 o; void main(){ o=texture(uT,vec2(vUv.x,1.-vUv.y)); }');
  const set = (o: { x: number; speed?: number; after?: number; up?: number; content?: number; t?: number; cam?: number; view?: number }) => {
    const run = o.t ?? 2, dt = 1 / 60, v = o.speed ?? 0;
    f.dt = dt; t.after = o.after ?? 0; t.taken = 0; t.content = 0;
    for (let s = run; s >= 0; s -= dt) {
      t.handX = o.x - v * s; t.handY = profileAt(page.ground, t.handX) - (o.up ?? 1.2);
      if (o.content !== undefined && o.content >= 0 && s <= o.content) { t.taken = 1; t.content = rest - (o.content - s); }
      hand.update(f, t); f.time += dt;
    }
    f.ppt = f.resX / (o.view ?? 32); f.camX = o.cam ?? o.x + 4; f.camY = profileAt(page.ground, o.x) - f.resY / f.ppt * 0.24;
    scene.bind([0, 0, 0, 1]); blendPremultiplied(gl);
    setFrame(back.use(), f).set('uX', t.handX).set('uY', profileAt(page.ground, t.handX)); drawFull(gl);
    hand.draw(f, night); scene.resolve(); bindScreen(gl); show.use().set('uT', scene.tex); drawFull(gl);
  };
  set({ x: num('x', 30), speed: num('speed', 0), after: num('after', 0), up: num('up', 1.2), content: num('content', -1), t: num('t', 2), cam: num('cam', num('x', 30) + 4), view: num('view', 32) });
  Object.assign(window, { __set: set, __ready: true, __stats: { made: Math.round(made), tris: hand.tris, err: gl.getError() } });
};
