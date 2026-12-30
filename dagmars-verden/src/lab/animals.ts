import { bindScreen, createGL, drawFull, FULL_VS, Program } from '../core/gl';
import { LINE_K, WASH_K, type Drawn } from '../book/sketch';
import { PAPER_GLSL } from '../ink/paper';
import { InkRenderer } from '../ink/renderer';

// /lab.html?lab=animals&which=giraffe|kangaroo|octopus|albatross&u=13&ox=0&oy=0&progress=1
const all = import.meta.glob<Record<string, () => Drawn>>('../book/animals/*.ts');
export default async (canvas: HTMLCanvasElement, q: URLSearchParams) => {
  const dpr = devicePixelRatio, which = q.get('which') ?? 'giraffe', num = (k: string, d: number) => Number(q.get(k) ?? d);
  canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
  const gl = createGL(canvas), ink = new InkRenderer(gl), ppt = num('u', 13) * dpr;
  const t0 = performance.now(), s = (await all[`../book/animals/${which}.ts`]!())[which]!(), t1 = performance.now();
  bindScreen(gl);
  new Program(gl, FULL_VS, `uniform sampler2D uGrain; uniform vec2 uS; in vec2 vUv; out vec4 o; ${PAPER_GLSL} void main(){ o=vec4(paperSheet(vUv*uS,vec2(-0.45,-0.89),0.0,0.0),1); }`).use().set('uGrain', ink.grain).set('uS', [canvas.width / 37 / dpr, canvas.height / 37 / dpr]);
  drawFull(gl);
  const ox = num('ox', 0), oy = num('oy', 0), size = { w: canvas.width, h: canvas.height };
  ink.draw(s.washes, { ox: ox / WASH_K, oy: oy / WASH_K, ppt: ppt * WASH_K, ...size });
  ink.draw(s.lines, { ox: ox * LINE_K, oy: oy * LINE_K, ppt: ppt / LINE_K, ...size }, q.has('progress') ? { progress: num('progress', 1) } : {});
  console.log(which, s.lines.length, 'strokes', s.lines.reduce((n, a) => n + a.pts.length, 0), 'points', (t1 - t0).toFixed(0), 'ms build', (performance.now() - t1).toFixed(0), 'ms draw');
  (window as unknown as { __ready: boolean }).__ready = gl.getError() === 0;
};
