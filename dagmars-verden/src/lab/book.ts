import type { AudioApi } from '../audio/api';
import { BookScene } from '../book/scene';
import type { XY } from '../book/pencil';
import { Typesetter } from '../book/text';
import { makeFrame } from '../core/frame';
import { bindScreen, createGL, drawFull, FULL_VS, Program, Target } from '../core/gl';
import { attachPointers } from '../core/pointer';
import type { Book, Stroke } from '../core/types';
import { InkRenderer } from '../ink/renderer';
import { penStyle } from '../ink/strokes';
import { hand } from './ink';

// /lab.html?lab=book&state=first|table|many|naming|sinking|opening|note|portrait&t=0..1&time=&play=1&books=3&name=Dagmar&at=4.2,9.4,1.45 (x, baseline, size) or &scribble=x0,y0,x1,y1
const silent = new Proxy({}, { get: () => () => {} }) as AudioApi;

/** Someone's careful handwriting, one square per x-height. */
const LETTERS: Record<string, { w: number; s: XY[][] }> = {
  D: { w: 1.75, s: [[[0.25, -1.9], [0.2, -1], [0.22, 0.02]], [[-0.05, -1.82], [0.7, -1.95], [1.4, -1.4], [1.38, -0.55], [0.8, 0.02], [0.05, 0.06]]] },
  A: { w: 1.7, s: [[[0, 0.05], [0.45, -1.1], [0.8, -1.95], [1.1, -1], [1.5, 0.04]], [[0.3, -0.62], [0.8, -0.7], [1.3, -0.62]]] },
  a: { w: 1.15, s: [[[0.85, -0.85], [0.4, -1.02], [0.02, -0.55], [0.2, -0.02], [0.6, -0.12], [0.86, -0.8], [0.84, -0.3], [1.02, 0.02]]] },
  g: { w: 1.1, s: [[[0.85, -0.85], [0.42, -1.02], [0.04, -0.55], [0.25, -0.06], [0.62, -0.2], [0.86, -0.85], [0.84, 0.2], [0.55, 0.86], [0.02, 0.62]]] },
  m: { w: 1.6, s: [[[0.05, -0.92], [0.1, -0.4], [0.1, 0.02]], [[0.1, -0.5], [0.42, -0.98], [0.66, -0.7], [0.68, 0.02]], [[0.7, -0.5], [1.02, -0.98], [1.28, -0.68], [1.3, 0.04]]] },
  r: { w: 0.85, s: [[[0.08, -0.94], [0.12, -0.4], [0.1, 0.03]], [[0.12, -0.5], [0.4, -0.95], [0.72, -0.86]]] },
  M: { w: 2.0, s: [[[0.05, 0.03], [0.2, -1.0], [0.3, -1.9], [0.9, -0.6], [1.5, -1.92], [1.62, -1], [1.75, 0.03]]] },
  E: { w: 1.4, s: [[[1.1, -1.85], [0.2, -1.82], [0.15, -0.9], [0.2, 0.0], [1.15, -0.04]], [[0.2, -0.98], [0.9, -1.0]]] },
  U: { w: 1.6, s: [[[0.1, -1.9], [0.12, -0.6], [0.65, 0.04], [1.2, -0.5], [1.25, -1.88]]] },
  l: { w: 0.55, s: [[[0.2, -1.9], [0.16, -0.7], [0.3, 0.02]]] },
  e: { w: 1.0, s: [[[0.1, -0.5], [0.72, -0.58], [0.5, -0.98], [0.08, -0.6], [0.3, 0.0], [0.82, -0.2]]] },
  x: { w: 1.0, s: [[[0.05, -0.95], [0.75, 0.02]], [[0.75, -0.92], [0.03, 0.05]]] },
  o: { w: 1.1, s: [[[0.5, -0.98], [0.05, -0.6], [0.3, 0.0], [0.85, -0.3], [0.7, -0.9], [0.45, -0.97]]] },
  u: { w: 1.1, s: [[[0.08, -0.93], [0.1, -0.2], [0.5, 0.02], [0.8, -0.4], [0.84, -0.9], [0.86, -0.1], [1.0, 0.02]]] },
  i: { w: 0.5, s: [[[0.18, -0.92], [0.16, -0.3], [0.24, 0.02]], [[0.2, -1.42], [0.23, -1.38]]] },
};
export function written(name: string, x: number, y: number, k: number): Stroke[] {
  const out: Stroke[] = [];
  let at = 0;
  [...name].forEach((ch, i) => {
    const l = LETTERS[ch];
    if (!l) return;
    for (const [j, s] of l.s.entries()) out.push(hand(penStyle('ink'), s.map(([a, b]) => [x + (at + a) * k, y + (b + 0.05 * Math.sin(i * 2.1)) * k] as [number, number]), () => 9, i * 7 + j, false, 0.02).finish());
    at += l.w;
  });
  return out;
}

function by(q: URLSearchParams): Stroke[] {
  const box = q.get('scribble')?.split(',').map(Number), [x, y, k] = (q.get('at') ?? '4.2,9.4,1.45').split(',').map(Number) as [number, number, number];
  if (!box) return written(q.get('name') ?? 'Dagmar', x, y, k);
  const [x0, y0, x1, y1] = box as [number, number, number, number], mid = (y0 + y1) / 2, h = (y1 - y0) / 2;
  return [hand(penStyle('ink'), Array.from({ length: 24 }, (_, i): [number, number] => [x0 + (x1 - x0) * (i / 23) + Math.sin(i * 2.4) * 0.8, mid + Math.sin(i * 1.7) * h]), () => 14, 3, false, 0.02).finish()];
}
const book = (name: string, i: number, k = 1.45): Book => ({ id: name, name, coverStrokes: written(name, 4.2, 8.6, k), pages: [], inks: ['ink'], pigments: [], finished: false, version: 1, createdAt: `2026-01-0${i + 1}` });

/** A stand-in for the first page: grey sky, sea, a dune. */
function shore(gl: WebGL2RenderingContext, w: number, h: number) {
  const t = new Target(gl, w, h, { mips: true });
  t.bind();
  new Program(gl, FULL_VS, `in vec2 vUv; out vec4 o; float h1(vec2 p){ return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
    void main(){ vec2 p=vUv; float f=n(p*6.0)*0.5+n(p*13.0)*0.3+n(p*40.0)*0.2; vec3 c=mix(vec3(0.86,0.86,0.84),vec3(0.72,0.735,0.75),p.y+0.25*f); c=mix(c,vec3(0.60,0.62,0.655)+0.05*f,smoothstep(0.0,0.004,p.y-0.52-0.004*n(p*60.0)));
    float d=0.70+0.07*n(vec2(p.x*3.0,2.0))+0.01*n(vec2(p.x*30.0,2.0)); c=mix(c,vec3(0.50,0.52,0.56)+0.07*f,smoothstep(0.0,0.004,p.y-d)); float e=0.86-0.13*smoothstep(0.55,1.0,p.x)+0.02*n(vec2(p.x*9.0,7.0)); c=mix(c,vec3(0.33,0.355,0.41)+0.05*f,smoothstep(0.0,0.004,p.y-e)); o=vec4(c,1); }`).use();
  gl.disable(gl.BLEND); drawFull(gl); gl.enable(gl.BLEND);
  bindScreen(gl); t.tex.genMips();
  return t.tex;
}

export default async (canvas: HTMLCanvasElement, q: URLSearchParams) => {
  const num = (k: string, d: number) => Number(q.get(k) ?? d), f = makeFrame();
  f.dpr = devicePixelRatio; f.resX = canvas.width = innerWidth * f.dpr; f.resY = canvas.height = innerHeight * f.dpr; f.time = num('time', 12);
  document.body.style.background = '#0E0C0A';
  const gl = createGL(canvas), ink = new InkRenderer(gl), type = new Typesetter(gl, ink.grain), s = new BookScene(gl, ink, type, silent);
  await s.ready();
  const state = q.get('state') ?? 'table', names = ['Dagmar', 'Alma', 'Max', 'Emil', 'Uma'].slice(0, state === 'first' || state === 'naming' || state === 'sinking' ? 0 : num('books', state === 'many' ? 4 : 1));
  const settings = { volume: 0.9, music: 0.55, reducedMotion: q.has('calm') }, all = names.map((n, i) => book(n, i, n === 'Dagmar' ? 1.45 : 1.9));
  s.onNamed = (name, strokes) => { const b = { ...book('Dagmar', 0), id: 'new', name, coverStrokes: strokes }; all.push(b); return b; };
  s.onOpen = () => { s.image = shore(gl, f.resX, f.resY); };
  s.show(all, settings, all[0]?.id);
  const run = (sec: number) => { for (let i = 0; i < sec * 60; i++) { s.update(1 / 60); } }, raw = s as unknown as Record<string, unknown>;
  s.draw(f); run(3);
  if (state === 'naming' || state === 'sinking') { (raw.startNaming as () => void).call(s); raw.strokes = by(q); raw.stale = true; run(2); if (state === 'sinking') { raw.mode = 'sinking'; raw.t = 0; run(num('t', 1) * 2.3 + 0.1); } }
  if (state === 'opening') { s.open(); run(num('t', 0.5) * 2.9); }
  if (state === 'note') { (raw.openNote as () => void).call(s); run(num('t', 1) * 0.95 + 0.02); }
  if (q.get('play')) {
    attachPointers(canvas, { down: (p) => s.down(p), move: (p, c) => s.move(p, c), up: (p, c) => s.up(p, c) });
    let last = performance.now();
    const loop = (t: number) => { const dt = Math.min(0.05, (t - last) / 1000); last = t; f.time += dt; s.update(dt); s.draw(f); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  } else s.draw(f);
  Object.assign(window, { scene: s, __ready: gl.getError() === 0 });
};
