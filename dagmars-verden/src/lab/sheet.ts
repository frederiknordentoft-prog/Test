import type { AudioApi } from '../audio/api';
import { FRAME_GLSL, makeFrame, setFrame } from '../core/frame';
import { bindScreen, createGL, drawFull, FULL_VS, Program } from '../core/gl';
import { attachPointers } from '../core/pointer';
import type { InkId, PigmentId } from '../core/types';
import { InkRenderer } from '../ink/renderer';
import { Sheet, type Tool } from '../ink/sheet';
import { cat } from './ink';

// /lab.html?lab=sheet&ppt=46&state=fold|draw|curl|erase|flip&t=0..1&tool=ink|feather|coral|eraser&inks=ink,feather&pigments=coral,sea&fresh=feather,sea&play=1
const silent = new Proxy({}, { get: () => () => {} }) as AudioApi;

export default (canvas: HTMLCanvasElement, q: URLSearchParams) => {
  const f = makeFrame(), num = (k: string, d: number) => Number(q.get(k) ?? d);
  f.dpr = devicePixelRatio; f.resX = canvas.width = innerWidth * f.dpr; f.resY = canvas.height = innerHeight * f.dpr; f.ppt = innerWidth / 32 * f.dpr;
  const gl = createGL(canvas), ink = new InkRenderer(gl), sheet = new Sheet(gl, ink, silent);
  const bg = new Program(gl, FULL_VS, `${FRAME_GLSL} in vec2 vUv; out vec4 o; void main(){ vec2 p=vUv*vec2(1.44,1.0); float n=fbm(p*4.0+3.0); vec3 c=mix(vec3(0.80,0.81,0.80),vec3(0.62,0.645,0.68),vUv.y*0.8+n*0.35);
    float h1=0.62+0.10*fbm(vec2(p.x*2.0,1.0))+0.01*vnoise(p*90.0), h2=0.76+0.07*fbm(vec2(p.x*3.0,5.0))+0.008*vnoise(p*120.0); float s1=smoothstep(0.0,0.003,vUv.y-h1), s2=smoothstep(0.0,0.003,vUv.y-h2);
    c*=1.0-0.16*smoothstep(-0.05,0.0,vUv.y-h1)*(1.0-s1); c=mix(c,vec3(0.50,0.53,0.58)*(0.85+0.3*n),s1); c*=1.0-0.25*smoothstep(-0.05,0.0,vUv.y-h2)*(1.0-s2); c=mix(c,vec3(0.33,0.355,0.41)*(0.85+0.35*n),s2); c*=0.96+0.08*vnoise(vUv*uRes*0.35); o=vec4(c,1); }`);
  const ppt = num('ppt', 46), w = 16 * ppt, h = 12 * ppt;
  const list = <T extends string>(k: string, d: string) => (q.get(k) ?? d).split(',').filter(Boolean) as T[];
  const inks = list<InkId>('inks', 'ink,feather'), pigments = list<PigmentId>('pigments', 'coral,sea');
  const strokes = q.get('empty') ? [] : cat(7.2, 5.7, 1.25);
  sheet.open({ strokes, inks, pigments, fresh: list<InkId | PigmentId>('fresh', ''), rect: { x: num('x', (innerWidth - w) / 2), y: num('y', (innerHeight - h) / 2 + 4), ppt } });
  const tool = q.get('tool') ?? 'ink';
  const pick = (): Tool => (tool === 'eraser' ? { kind: 'eraser' } : inks.includes(tool as InkId) ? { kind: 'pen', ink: tool as InkId } : { kind: 'wash', pigment: tool as PigmentId });
  attachPointers(canvas, { down: (p) => sheet.down(p), move: (p, s) => sheet.move(p, s), up: (p, c) => sheet.up(p, c) });
  sheet.onWake = () => { sheet.hideInk(); console.log('wake'); }; sheet.onDismiss = () => console.log('dismiss');
  const paint = () => { bindScreen(gl); setFrame(bg.use(), f); drawFull(gl); sheet.draw(f); };
  const step = (s: number) => { for (let i = 0; i < s * 60; i++) { sheet.update(1 / 60); f.time += 1 / 60; } };
  const state = q.get('state') ?? 'curl';
  const win = window as unknown as { __ready: boolean; sheet: Sheet; paint: () => void; step: (s: number) => void };
  Object.assign(win, { sheet, paint, step });
  if (state === 'fold') step(0.46 * num('t', 0.5)); else { step(0.5); sheet.tool = pick(); step(state === 'curl' ? 4.4 : 1.0); }
  if (q.get('play')) {
    let last = performance.now();
    const loop = (t: number) => { sheet.update(Math.min(0.05, (t - last) / 1000)); last = t; paint(); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  } else paint();
  win.__ready = gl.getError() === 0;
};
