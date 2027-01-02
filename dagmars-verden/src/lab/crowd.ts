// /lab.html?lab=crowd&n=25   everybody comes, by the real rules. window.go(seconds) runs on to that moment and draws it; &settled=1 &night=0.8 &x=40 &view=40: they live here. &only=cat,bird
import { golden, NAMES, silent } from './creature';
import { embody } from '../cast';
import { makeFrame, setFrame, FRAME_GLSL } from '../core/frame';
import { createGL, drawFull, FULL_VS, Program, Target } from '../core/gl';
import { rng } from '../core/rng';
import type { Drawing, PageId } from '../core/types';
import { PAGE_ORDER } from '../core/palette';
import { Crowd } from '../crowd';
import { InkRenderer } from '../ink/renderer';
import { PAGES } from '../pages/index';
import { buildRig } from '../rig/build';
import { createBody, stepBody } from '../sim/body';
import { heed } from '../sim/finale';
import { ACT, profileAt } from '../sim/page';
import { livePage, stepThings } from '../sim/things';

const BACK = `${FRAME_GLSL} in vec2 vUv; out vec4 o; uniform float uGround[257]; uniform float uNight; uniform vec3 uHand;
void main(){ vec2 w=uCam+(vUv-.5)*uRes/uPpt; float at=vUv.x*256.; int i=int(min(at,255.)); float g=mix(uGround[i],uGround[i+1],at-float(i)), d=w.y-g, n=fbm(w*1.3)-.5;
  vec3 c=mix(vec3(.985,.985,.975),vec3(.93,.935,.94),clamp(vUv.y*.9,0.,1.)); c=mix(c,vec3(.90,.905,.915)*(1.+.04*n),smoothstep(-.02,.04,d)); c-=.10*exp(-abs(d)*uPpt*.5); c=mix(c,c*vec3(.14,.17,.30),uNight); if(abs(w.x-uHand.x)<3.&&abs(w.y-uHand.y-.25)<.25) c=vec3(.80,.81,.83); o=vec4(c,1.); }`;

export default async (canvas: HTMLCanvasElement, q: URLSearchParams) => {
  const num = (k: string, d: number) => Number(q.get(k) ?? d), f = makeFrame(), n = num('n', 25), settled = q.has('settled'), night = num('night', 0);
  f.dpr = devicePixelRatio; f.resX = canvas.width = innerWidth * f.dpr; f.resY = canvas.height = innerHeight * f.dpr; f.lightColor = [1, 1, 1];
  const gl = createGL(canvas), ink = new InkRenderer(gl), page = livePage(PAGES.white, settled), t = page.things!, names = q.get('only')?.split(',') ?? NAMES, r = rng(num('seed', 5));
  // Every one of them drawn a little larger or smaller, as a child does.
  const drawn = (i: number): Drawing => { const d = golden(names[q.has('only') ? i % names.length : Math.floor(r() * names.length)]!), k = 0.45 + 0.5 * r(); return { ...d, id: `d${i}`, pageId: PAGE_ORDER[Math.floor((i / n) * 12)] as PageId, strokes: d.strokes.map((s) => ({ ...s, pts: s.pts.map((p) => ({ ...p, x: 8 + (p.x - 8) * k, y: 11 + (p.y - 11) * k })) })) }; };
  const k = { gl, ink, audio: silent }, hero = embody(k, golden(q.get('hero') ?? 'cat'), buildRig(golden(q.get('hero') ?? 'cat')), 74), x0 = num('x', 52.5), b = createBody(hero.rig, hero.abilities, x0, profileAt(page.ground, x0));
  hero.animator.bind(b, (x) => profileAt(page.ground, x), page);
  const crowd = new Crowd(k, page, Array.from({ length: n }, (_, i) => drawn(i)), settled), scene = new Target(gl, canvas.width, canvas.height, { msaa: 4, depth: true }), back = new Program(gl, FULL_VS, BACK), copy = new Program(gl, FULL_VS, 'in vec2 vUv; out vec4 o; uniform sampler2D uT; void main(){ o=texture(uT,vec2(vUv.x,1.-vUv.y)); }');
  f.revealR = settled ? 1e6 : -1;
  const cam = { x: 0, y: 0, v: 0 }, cost = { step: 0, update: 0, draw: 0, n: 0, worst: 0 }, heights = new Float32Array(257), input = { move: 0, jump: false, hold: false };
  let time = 0, was: number = t.act, go = 0;
  const box = (l: number, rt: number, top: number, low: number) => { const tall = f.resY / f.resX, v = Math.max(rt - l, (low - top) / tall); return { v, x: (l + rt) / 2, y: (top + low) / 2 - 0.35 * Math.max(0, v * tall - (low - top)) }; };
  const aim = () => {
    if (settled || t.act >= ACT.FREE) { const v = num('view', 40); return { v, x: b.x, y: profileAt(page.ground, b.x) - 0.3 * v * f.resY / f.resX }; }
    if (t.act === ACT.COLOUR) { const v = 95; return { v, x: 86, y: -0.33 * v * f.resY / f.resX }; }
    return t.act <= ACT.COME ? box(Math.min(b.x - 9, t.act === ACT.COME && t.actT > 0.8 ? 28 : 99), 95, -23, 5) : box(Math.min(b.x - 8, 58), 93, -22, Math.max(b.y + 4, -t.stair / 2));
  };
  const tick = () => {
    time += 1 / 60; f.dt = 1 / 60; f.time = time;
    input.move = go; input.jump = false;
    let c = performance.now(), all = 0;
    t.guests = crowd.size; crowd.step(b); all += performance.now() - c; cost.step += performance.now() - c;
    stepThings(page, [b, ...crowd.bodies], 1 / 60); stepBody(b, heed(page, b, input), page); hero.animator.tick(); hero.animator.update(1 / 60, 1);
    if (t.act === ACT.COME && was !== ACT.COME) crowd.come();
    if (t.act === ACT.FACE && t.actT > 1) { t.act = ACT.COLOUR; t.actT = 0; crowd.spread(); }
    if (t.act === ACT.COLOUR || settled) f.revealR = 1e6;
    was = t.act;
    const to = aim(), e = cam.v ? 1 - Math.exp(-1.5 / 60) : 1; cam.x += (to.x - cam.x) * e; cam.y += (to.y - cam.y) * e; cam.v += (to.v - cam.v) * e;
    f.camX = cam.x; f.camY = cam.y; f.ppt = f.resX / cam.v;
    c = performance.now(); crowd.update(f, 1); all += performance.now() - c; cost.update += performance.now() - c; cost.n++;
    cost.worst = Math.max(cost.worst, all);
  };
  const draw = () => {
    for (let i = 0; i < 257; i++) heights[i] = profileAt(page.ground, f.camX + ((i / 256 - 0.5) * f.resX) / f.ppt);
    scene.bind([1, 1, 1, 1]); setFrame(back.use(), f).set('uGround', heights).set('uNight', night).set('uHand', [t.palm.x, t.palm.y, 0]); drawFull(gl);
    const c = performance.now(); crowd.night = night; crowd.drawBack(f, night); let spent = performance.now() - c;
    hero.view.dark = night; hero.view.draw(f, hero.animator);
    const d = performance.now(); crowd.drawFront(f, night); spent += performance.now() - d;
    scene.resolve(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); copy.use().set('uT', scene.tex); drawFull(gl);
    return spent;
  };
  // Everybody is rigged before the first picture, as on a slow walk through the white.
  const ready = () => crowd['all'].every((a) => a.who);
  for (let i = 0; i < 4000 && !ready(); i++) { if (!settled) t.act = was = ACT.WAIT; tick(); if (i % 5 === 0) await new Promise((done) => setTimeout(done, 15)); }
  time = 0; Object.assign(cost, { step: 0, update: 0, n: 0, worst: 0 });
  if (!settled) { t.act = ACT.COME; t.actT = 0; crowd.come(); was = ACT.COME; }
  Object.assign(window, { __ready: true, crowd, page, hero: b, frame: f, run: (m: number) => { go = m; }, tick,
    go: (to: number) => { Object.assign(cost, { step: 0, update: 0, n: 0, worst: 0 }); while (time < to) tick(); const spent = draw(); return { time, act: t.act, there: t.there, stair: t.stair, hero: [b.x, b.y], posed: crowd.posed, mb: crowd.bytes / 1e6, step: cost.step / cost.n, update: cost.update / cost.n, worst: cost.worst, draw: spent, err: gl.getError() }; },
    /** Script for one picture, when many are drawn in a row. */
    bench: (m: number) => { let d = 0; for (let i = 0; i < m; i++) { tick(); d += draw(); } return d / m; } });
};
