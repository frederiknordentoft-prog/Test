import { bindScreen, createGL, drawFull, FULL_VS, Program } from '../core/gl';
import type { InkId, PigmentId, Stroke } from '../core/types';
import { PAPER_GLSL } from '../ink/paper';
import { InkRenderer, type View } from '../ink/renderer';
import { penStyle, StrokeBuilder, washStyle, type StrokeStyle } from '../ink/strokes';
import { TOOL_PX, ToolSprites, type ToolId } from '../ink/tools';
import { rng } from '../core/rng';

// /lab.html?lab=ink&ppt=70&ox=0&oy=0&scene=page|cat|many|tools&bg=paper|dark&age=0..&progress=0..1&bake=1&live=1

type Pt = [number, number];
/** Play a path through the real builder at a speed profile, with a hand that shakes a little. */
export function hand(style: StrokeStyle, path: Pt[], speed: (u: number) => number, seed = 1, pen = false, shake = 0.035): StrokeBuilder {
  const r = rng(seed), b = new StrokeBuilder(style);
  const at = (u: number): Pt => {
    const f = u * (path.length - 1), i = Math.min(path.length - 2, Math.floor(f)), t = f - i;
    const p = [path[Math.max(0, i - 1)]!, path[i]!, path[i + 1]!, path[Math.min(path.length - 1, i + 2)]!];
    const c = (k: 0 | 1) => 0.5 * (2 * p[1]![k] + (p[2]![k] - p[0]![k]) * t + (2 * p[0]![k] - 5 * p[1]![k] + 4 * p[2]![k] - p[3]![k]) * t * t + (3 * p[1]![k] - p[0]![k] - 3 * p[2]![k] + p[3]![k]) * t ** 3);
    return [c(0), c(1)];
  };
  let u = 0, t = 0, wx = 0, wy = 0, last = at(0);
  b.add(last[0], last[1], 0.5, 0, pen);
  while (u < 1) {
    t += 8;
    let left = speed(u) * 0.008;
    while (left > 0 && u < 1) { u += 0.0008; const n = at(Math.min(1, u)); left -= Math.hypot(n[0] - last[0], n[1] - last[1]); last = n; }
    wx = wx * 0.9 + (r() - 0.5) * shake; wy = wy * 0.9 + (r() - 0.5) * shake;
    b.add(last[0] + wx, last[1] + wy, 0.25 + 0.5 * Math.sin(u * 3.14) ** 0.7, t, pen);
  }
  return b;
}
const steady = (v: number) => () => v;
const circle = (x: number, y: number, rx: number, ry = rx, a0 = -1.4, turns = 1.03, n = 26): Pt[] =>
  Array.from({ length: n }, (_, i) => { const a = a0 + (i / (n - 1)) * turns * 6.283; return [x + Math.cos(a) * rx, y + Math.sin(a) * ry]; });

const pen = (ink: InkId, path: Pt[], v: number, seed = 1) => hand(penStyle(ink), path, steady(v), seed).finish();
const wash = (pig: PigmentId, path: Pt[], v: number, seed = 1) => hand(washStyle(pig), path, steady(v), seed, false, 0.08).finish();
const dot = (ink: InkId, x: number, y: number, ms: number): Stroke => { const b = new StrokeBuilder(penStyle(ink)); b.add(x, y, 0.5, 0, false); b.add(x + 0.01, y, 0.5, ms, false); return b.finish(); };

export function cat(x: number, y: number, k = 1, ink: InkId = 'ink'): Stroke[] {
  const q = (pts: Pt[]): Pt[] => pts.map(([a, b]) => [x + a * k, y + b * k]);
  return [
    wash('ochre', q([[-0.9, 0.2], [0.8, -0.1], [2.2, 0.2], [2.4, 0.9], [0.6, 0.9], [-0.6, 0.8]]), 14, 3),
    wash('coral', q([[3.0, -1.4], [3.9, -1.3], [3.5, -0.8]]), 9, 4),
    pen(ink, q([[2.5, -0.5], [1.4, -0.8], [0, -0.75], [-1.2, -0.4], [-1.5, 0.5], [-1.1, 1.3], [0.4, 1.5], [1.8, 1.4], [2.7, 1.0], [2.9, 0.4]]), 9, 5),
    pen(ink, q(circle(3.5, -1.1, 1.05, 0.95, 2.2, 1.04)), 8, 6),
    pen(ink, q([[2.75, -1.75], [2.7, -2.9], [3.35, -2.1]]), 9, 7),
    pen(ink, q([[3.8, -2.1], [4.6, -2.75], [4.4, -1.6]]), 11, 8),
    dot(ink, x + 3.2 * k, y - 1.25 * k, 260), dot(ink, x + 3.95 * k, y - 1.2 * k, 420),
    pen(ink, q([[3.45, -0.85], [3.6, -0.72], [3.75, -0.85]]), 4, 9),
    ...[[-0.95, 1.2], [-0.1, 1.5], [1.5, 1.45], [2.3, 1.2]].map(([a, b], i) => pen(ink, q([[a!, b!], [a! - 0.08, b! + 0.9], [a! + 0.04, b! + 1.75], [a! + 0.4, b! + 1.8]]), 10 + i * 3, 20 + i)),
    pen(ink, q([[-1.45, 0.1], [-2.6, -0.5], [-3.0, -1.8], [-2.3, -2.9], [-1.7, -2.4], [-2.1, -1.9]]), 13, 12),
    ...[-0.12, 0.05, 0.22].map((d, i) => pen(ink, q([[4.1, -0.8 + d * 0.5], [5.4, -1 + d * 2.4]]), 34, 30 + i)),
  ];
}

function page(): Stroke[] {
  const inks: InkId[] = ['ink', 'feather', 'graphite', 'amber', 'glow'];
  const out: Stroke[] = [];
  inks.forEach((ink, i) => {
    const y = 0.8 + i * 1.05;
    out.push(pen(ink, [[0.4, y], [1.6, y - 0.35], [2.6, y + 0.3], [3.8, y - 0.1]], 3.2, 40 + i));
    out.push(pen(ink, [[4.2, y + 0.2], [5.2, y - 0.3], [6.4, y + 0.25], [7.2, y - 0.2]], 40, 50 + i));
    out.push(dot(ink, 7.7, y, 60), dot(ink, 8.2, y, 800));
  });
  out.push(hand(penStyle('ink'), Array.from({ length: 90 }, (_, i): Pt => { const a = i * 0.42, r = 0.13 + i * 0.0085; return [10.1 + Math.cos(a) * r + i * 0.006, 1.3 + Math.sin(a) * r]; }), steady(11), 60).finish());
  out.push(hand(penStyle('ink'), Array.from({ length: 80 }, (_, i): Pt => [8.9 + i * 0.075 + Math.cos(i * 0.62) * 0.32, 3.2 + Math.sin(i * 0.62) * 0.42]), (u) => 6 + 26 * u, 61).finish());
  out.push(hand(penStyle('ink'), [[9, 4.6], [10, 4.2], [11.5, 4.9], [13, 4.1], [15.2, 4.6]], steady(12), 62, true, 0.01).finish());
  out.push(pen('ink', [[12.3, 0.5], [13.1, 1.7], [12.4, 1.5], [13.6, 0.6], [13.2, 2.1], [14.6, 0.7], [15.2, 2.0]], 24, 63));
  out.push(wash('sea', [[0.9, 6.7], [3.8, 6.5]], 12, 70), wash('coral', [[2.9, 6.9], [5.8, 7.1]], 12, 71));
  out.push(wash('dusk', [[1, 8.6], [3.6, 8.3]], 38, 72), wash('ochre', [[1.2, 9.4], [3.9, 9.3], [2.0, 10.2], [4.4, 10.4]], 14, 73));
  out.push(...cat(10.6, 8.6, 1.05));
  return out;
}

/** Close-up of every tool, lying and lifted. */
function toolTable(canvas: HTMLCanvasElement, zoom: number) {
  const dpr = devicePixelRatio * zoom;
  canvas.width = innerWidth * devicePixelRatio; canvas.height = innerHeight * devicePixelRatio;
  const gl = createGL(canvas), ink = new InkRenderer(gl), tools = new ToolSprites(gl, ink);
  const ids: ToolId[] = ['ink', 'feather', 'graphite', 'amber', 'glow', 'eraser', 'undo', 'blank', 'coral', 'sea', 'ochre', 'dusk'];
  tools.prepare(ids, dpr);
  bindScreen(gl);
  new Program(gl, FULL_VS, `uniform sampler2D uGrain; uniform vec2 uS; in vec2 vUv; out vec4 o; ${PAPER_GLSL} void main(){ vec2 p=vUv*uS; o=vec4(paperSheet(p,vec2(-0.45,-0.89),0.0,0.0)*mix(1.0,0.62,step(0.5,vUv.x)),1); }`)
    .use().set('uGrain', ink.grain).set('uS', [canvas.width / 52 / dpr, canvas.height / 52 / dpr]); drawFull(gl);
  const s = TOOL_PX * dpr * 1.05;
  ids.forEach((id, i) => tools.draw(id, s * (0.6 + i % 6), s * (0.65 + Math.floor(i / 6) * 2), 0, 0, canvas.width, canvas.height));
  ids.forEach((id, i) => tools.draw(id, s * (0.6 + i % 6), s * (1.65 + Math.floor(i / 6) * 2), 0, 1, canvas.width, canvas.height));
  return gl.getError() === 0;
}

const ready = (ok: boolean) => { (window as unknown as { __ready: boolean }).__ready = ok; };

export default (canvas: HTMLCanvasElement, q: URLSearchParams) => {
  if (q.get('scene') === 'tools') return ready(toolTable(canvas, Number(q.get('zoom') ?? 2)));
  const dpr = devicePixelRatio, num = (k: string, d: number) => Number(q.get(k) ?? d);
  canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
  const gl = createGL(canvas), ink = new InkRenderer(gl);
  const v: View = { ox: num('ox', 0), oy: num('oy', 0), ppt: num('ppt', 70) * dpr, w: canvas.width, h: canvas.height };
  const bg = new Program(gl, FULL_VS, `uniform sampler2D uGrain; uniform vec3 uV; uniform vec2 uS; uniform float uDark; in vec2 vUv; out vec4 o; ${PAPER_GLSL}
    void main(){ vec2 p=uV.xy+vUv*uS/uV.z; vec3 c=paperSheet(p,vec2(-0.45,-0.89),1.0,0.0); if(uDark>0.5) c=vec3(0.13,0.21,0.29)*(0.8+0.4*pg(p).b); o=vec4(c,1); }`);
  const many = () => { const r = rng(3); return Array.from({ length: 400 }, (_, i) => { const x = 1 + r() * 14, y = 1 + r() * 9; return pen('ink', [[x, y], [x + r() * 2, y + r()], [x + r() * 2 - 1, y + r() * 2], [x + 1, y + 1]], 6 + r() * 30, i); }); };
  const strokes = q.get('scene') === 'cat' ? cat(8, 6, 1.6) : q.get('scene') === 'many' ? many() : page();
  if (q.get('live')) {
    const b = hand(penStyle('ink'), circle(4, 4, 2.4, 2, 0, 0.9), steady(12), 5), w = hand(washStyle('sea'), [[8, 3], [11, 4], [9, 5.5]], steady(12), 5, false, 0.08);
    bindScreen(gl); bg.use().setAll({ uGrain: ink.grain, uV: [v.ox, v.oy, v.ppt], uS: [v.w, v.h], uDark: 0 }); drawFull(gl);
    ink.drawLive(w, v, w.lastAt); ink.drawLive(b, v, b.lastAt);
  } else {
    bindScreen(gl); bg.use().setAll({ uGrain: ink.grain, uV: [v.ox, v.oy, v.ppt], uS: [v.w, v.h], uDark: q.get('bg') === 'dark' ? 1 : 0 }); drawFull(gl);
    const t0 = performance.now();
    if (q.get('bake')) {
      const b = ink.bake(strokes, { x: v.ox, y: v.oy, w: v.w / v.ppt, h: v.h / v.ppt }, v.ppt);
      bindScreen(gl);
      new Program(gl, FULL_VS, 'uniform sampler2D uT; uniform float uM; in vec2 vUv; out vec4 o; void main(){ o=texture(uT,vec2(vUv.x,1.0-vUv.y)); if(uM>0.5) o=vec4(o.rgb+o.a,1.0); }')
        .use().set('uT', q.get('bake') === 'material' ? b.material.tex : b.color.tex).set('uM', q.get('bake') === 'material' ? 1 : 0);
      drawFull(gl);
    } else ink.draw(strokes, v, { ...(q.has('age') ? { age: num('age', 0) } : {}), ...(q.has('progress') ? { progress: num('progress', 1) } : {}) });
    document.title = `js ${(performance.now() - t0).toFixed(1)} ms`;
  }
  ready(gl.getError() === 0);
};
