import { bindScreen, blendPremultiplied, createGL, drawFull, FULL_VS, Program, Target } from '../core/gl';
import { FRAME_GLSL, makeFrame, setFrame } from '../core/frame';
import type { InkId, PigmentId, Point, Stroke } from '../core/types';
import { InkRenderer } from '../ink/renderer';
import { PAGES } from '../pages/index';
import { ACT } from '../sim/page';
import { livePage } from '../sim/things';
import { GiantView, sculptGiant } from '../world/giant';
import { getKit } from '../world/resources';
import { golden } from './creature';

// Viskeren alone. ?lab=giant&show=<name of a strip below, or JSON of Shot[]>&cols=<n>&play=<number of a shot, live>
type Shot = { act?: keyof typeof ACT; /** Seconds before the picture. */ t?: number; palm?: [number, number]; lift?: number; look?: [number, number]; face?: string; /** Seconds awake at the picture; without it, it has lived for long. */ wake?: number; night?: number; land?: boolean; view?: number; cam?: [number, number]; lid?: boolean };

const line = (pts: [number, number][], ink: InkId = 'ink', press = 0.6): Stroke => ({ tool: 'pen', ink, pigment: null, pts: pts.map(([x, y], i): Point => ({ x, y, p: press, t: i * 12 })) });
const wash = (pts: [number, number][], pigment: PigmentId): Stroke => ({ tool: 'wash', ink: 'ink', pigment, pts: pts.map(([x, y], i): Point => ({ x, y, p: 0.6, t: i * 12 })) });
const arc = (x: number, y: number, rx: number, ry: number, a = 0, b = 6.4, n = 28): [number, number][] => Array.from({ length: n + 1 }, (_, i) => { const q = a + ((b - a) * i) / n; return [x + Math.cos(q) * rx * (1 + 0.03 * Math.sin(q * 3)), y + Math.sin(q) * ry]; });
const spiral = (x: number, y: number, r: number): [number, number][] => Array.from({ length: 40 }, (_, i) => [x + Math.cos(i * 0.7) * r * (1 - i / 44), y + Math.sin(i * 0.7) * r * (1 - i / 44)]);
const zig = (x0: number, y0: number, w: number, h: number, n: number): [number, number][] => Array.from({ length: n }, (_, i) => [x0 + (i % 2) * w, y0 + (i * h) / n]);
export const FACES: Record<string, () => Stroke[]> = {
  rings: () => [line(arc(6, 5, 0.95, 1.05)), line(spiral(6.15, 5.2, 0.4)), line(arc(10, 4.9, 1, 1.05)), line(spiral(9.85, 5.15, 0.42)), line(arc(8, 7.4, 2, 1.5, 0.35, 2.8)), line([[8, 5.9], [7.7, 7], [8.2, 7.1]]), line([[5, 3.4], [6, 3], [7, 3.3]]), line([[9, 3.2], [10, 2.9], [11, 3.3]])],
  dots: () => [line(spiral(6.3, 5.4, 0.28)), line(spiral(9.7, 5.4, 0.28)), line(arc(8, 7.3, 1, 0.6, 0.2, 2.9)), wash(zig(5, 7, 1, 1, 6), 'coral'), wash(zig(10, 7, 1, 1, 6), 'coral')],
  paint: () => [wash(zig(4.2, 2.5, 7.6, 8, 22), 'ochre'), line(arc(6.1, 5.2, 1.1, 0.8)), wash(zig(5.6, 4.9, 0.9, 0.7, 5), 'sea'), line(spiral(6.1, 5.2, 0.35)), line(arc(9.9, 5.2, 1.1, 0.8)), wash(zig(9.4, 4.9, 0.9, 0.7, 5), 'sea'), line(spiral(9.9, 5.2, 0.35)), line([[8, 5.5], [7.5, 7.1], [8.3, 7.2]]), line(arc(8, 8.5, 1.4, 0.45)), wash(zig(7, 8.3, 2, 0.5, 5), 'coral'),
    ...[-4.2, -3.3, -2.2, -1, 0.2, 1.4, 2.6, 3.6, 4.3].map((x) => line([[8 + x * 0.85, 2.2 - 1.2 * Math.sqrt(1 - (x / 5) ** 2)], [8 + x * 1.05, 0.6], [8 + x * 1.35, 0.2 + 0.1 * Math.abs(x)]], 'amber', 0.8)), line(arc(3, 6, 0.6, 1, 1.6, 4.8)), line(arc(13, 6, 0.6, 1, -1.6, 1.6))],
  glow: () => [line(arc(6, 5.2, 0.9, 0.9), 'glow', 0.9), line(spiral(6, 5.2, 0.35)), line(arc(10, 5.2, 0.9, 0.9), 'glow', 0.9), line(spiral(10, 5.2, 0.35)), line(arc(8, 7.2, 2, 1.4, 0.2, 2.9), 'glow', 0.9), line([[8, 0.8], [8, 3.2]], 'glow'), line(arc(8, 2, 1.1, 1.1), 'graphite')],
  chalk: () => [line(spiral(6.2, 5.1, 0.6), 'graphite', 0.9), line(spiral(9.8, 5.1, 0.6), 'graphite', 0.9), line(arc(8, 9.2, 1.6, 1.1, 3.5, 5.9), 'graphite', 0.9), line(zig(5, 3.2, 2, 0.4, 7), 'feather', 0.9), line(zig(9, 3.2, 2, 0.4, 7), 'amber', 0.9)],
  scribble: () => golden('scribble').strokes, cat: () => golden('cat').strokes, letters: () => golden('text').strokes, dot: () => golden('dot').strokes, many: () => golden('strokes-400').strokes,
};
const lifted: Shot = { act: 'FREE', palm: [71.5, -10.5], lift: 1, look: [NaN, NaN] };
const SHOWS: Record<string, Shot[]> = {
  one: [{ act: 'COME', palm: [77, -0.4], look: [52, -2], view: 34 }],
  legs: [{ act: 'FACE', palm: [76, -15], lift: 1, view: 26, cam: [84, -9] }, { act: 'FREE', palm: [74, -0.4], face: 'dots', view: 26, cam: [84, -9] }],
  two: [{ act: 'WAIT', palm: [77, -0.4], view: 34 }, { act: 'FACE', palm: [71.5, -10.5], lift: 1, view: 34 }],
  figure: [{ act: 'WAIT', palm: [77, -0.4] }, { act: 'COME', palm: [77, -0.4], look: [52, -2] }, { act: 'CLIMB', palm: [77, -7], look: [66, -6] }, { act: 'FACE', palm: [71.5, -10.5], lift: 1 }, { act: 'WAIT', palm: [77, -0.4], land: true }, { act: 'FREE', palm: [77, -0.4], face: 'rings', land: true, night: 0.9 }],
  faces: ['rings', 'dots', 'paint', 'glow', 'chalk', 'cat'].map((face) => ({ ...lifted, face, land: true, view: 22, cam: [82, -13] as [number, number] })),
  odd: ['scribble', 'letters', 'dot', 'many', 'cat', 'glow'].map((face, i) => ({ ...lifted, face, lid: i < 4, night: i === 5 ? 1 : 0, land: i === 5, view: 22, cam: [82, -13] as [number, number] })),
  turn: [[52, -2], [66, -8], [100, -2], [112, -14], [71.5, -11], [84, -30]].map((look) => ({ ...lifted, face: 'paint', look: look as [number, number], land: true, view: 26, cam: [82, -12] as [number, number] })),
  blink: ['rings', 'dots', 'paint'].flatMap((face) => [{ ...lifted, face, lid: true, view: 20, cam: [82, -14] as [number, number] }, { ...lifted, face, look: [60, -4] as [number, number], view: 20, cam: [82, -14] as [number, number] }]),
  lift: [[77, -0.4, 0], [77, -3, 0], [77, -7, 0.05], [76, -8, 0.3], [73, -9.5, 0.7], [71.5, -10.5, 1]].map(([x, y, lift]) => ({ act: 'LIFT' as const, palm: [x!, y!] as [number, number], lift: lift! })),
  night: ['rings', 'glow', 'paint', 'chalk', '', 'glow'].map((face, i) => ({ ...lifted, face, night: i > 4 ? 0.5 : 1, land: true })),
  wake: [0.05, 0.4, 0.9, 1.3, 1.85, 2, 2.5, 2.9, 3.1, 3.6, 4.4, 6].map((wake) => ({ ...lifted, act: 'WAKE' as const, face: 'rings', wake, view: 24, cam: [81, -13] as [number, number] })),
};

export default (canvas: HTMLCanvasElement, q: URLSearchParams) => {
  const f = makeFrame(), dpr = devicePixelRatio, W = innerWidth * dpr, H = innerHeight * dpr;
  canvas.width = W; canvas.height = H;
  const gl = createGL(canvas), ink = (getKit(gl), new InkRenderer(gl)), t0 = performance.now(), cut = sculptGiant(), made = Math.round(performance.now() - t0);
  const back = new Program(gl, FULL_VS, `${FRAME_GLSL} in vec2 vUv; out vec4 o; uniform float uLand,uNight; void main(){ vec2 p=uCam+(vUv-.5)*uRes/uPpt; vec3 c=vec3(.98,.98,.973)-.02*fbm(p*.4);
    c-=.05*smoothstep(0.,.12,p.y)*smoothstep(1.2,0.,p.y)+.015*smoothstep(0.,.3,p.y+6.+3.*sin(p.x*.13));
    vec3 l=mix(vec3(.55,.74,.82),vec3(.96,.88,.74),smoothstep(-26.,-4.,p.y)); l=mix(l,vec3(.50,.66,.58)+.1*fbm(p*.5),smoothstep(0.,.2,p.y+7.+3.*sin(p.x*.13))); l=mix(l,vec3(.78,.66,.44)+.12*fbm(p),smoothstep(-.02,.05,p.y)); l*=mix(vec3(1.),vec3(.20,.26,.48),uNight); o=vec4(mix(c,l,uLand),1.); }`);
  const small = new Program(gl, `${FRAME_GLSL} out vec2 q; uniform vec2 uAt; void main(){ q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; gl_Position=project(uAt+q*vec2(1.1,1.3)+vec2(0.,-1.25),1.); }`, 'in vec2 q; out vec4 o; void main(){ float a=1.-smoothstep(.92,1.,length(q)); o=vec4(vec3(.89,.34,.18)*a,a); }');
  const copy = new Program(gl, FULL_VS, 'in vec2 vUv; out vec4 o; uniform sampler2D uT; void main(){ o=texture(uT,vec2(vUv.x,1.-vUv.y)); }'), raw = q.get('show') ?? 'figure', shots: Shot[] = SHOWS[raw] ?? JSON.parse(raw);
  const cols = Number(q.get('cols') ?? (shots.length > 6 ? 4 : Math.min(3, shots.length))), rows = Math.ceil(shots.length / cols), w = Math.floor(W / cols), h = Math.floor(H / rows), scene = new Target(gl, w, h, { msaa: 4, depth: true });
  f.dpr = dpr; f.resX = w; f.resY = h;
  const start = (s: Shot) => {
    const page = livePage(PAGES.white, false), t = page.things!, v = new GiantView(gl, page, cut), strokes = s.face ? FACES[s.face]!() : null, wakes = s.wake !== undefined, run = wakes ? 3 : s.t ?? 9;
    t.act = ACT[s.act ?? 'FREE']; if (wakes) t.act = ACT.FACE; [t.palm.x, t.palm.y] = s.palm ?? [77, -0.4]; t.lift = s.lift ?? 0;
    v.setFace(strokes, ink, !wakes); if (s.look) v.lookAt(...s.look);
    f.dt = 1 / 60; f.time = 0;
    for (let i = 0; i < run * 60; i++) { v.update(f); f.time += f.dt; }
    if (wakes) { t.act = ACT.WAKE; v.wake(); for (let i = 0; i < s.wake! * 60; i++) { if (v.awake > 3.2) t.act = ACT.COLOUR; v.update(f); f.time += f.dt; } }
    const inner = v as unknown as { lids: Float32Array }; if (s.lid !== undefined) inner.lids.fill(s.lid ? 1 : 0); else if (!wakes) inner.lids.fill(0);
    return { v, t };
  };
  const picture = ({ v, t }: ReturnType<typeof start>, s: Shot) => {
    f.ppt = w / (s.view ?? 44); [f.camX, f.camY] = s.cam ?? [81, -h / f.ppt / 2 + 3.5];
    scene.bind([0, 0, 0, 1]); blendPremultiplied(gl);
    setFrame(back.use(), f).set('uLand', s.land ? 1 : 0).set('uNight', s.night ?? 0); drawFull(gl);
    v.drawBack(f, s.night ?? 0); setFrame(small.use(), f).set('uAt', [t.palm.x, t.palm.y]); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); v.drawFront(f, s.night ?? 0);
    scene.resolve();
  };
  let tris = 0, err = 0;
  bindScreen(gl); gl.clearColor(0.2, 0.2, 0.2, 1); gl.clear(gl.COLOR_BUFFER_BIT);
  shots.forEach((s, i) => { const g = start(s); err ||= gl.getError() && i * 10 + 1; picture(g, s); err ||= gl.getError() && i * 10 + 2; tris = g.v.tris; bindScreen(gl); gl.viewport((i % cols) * w, H - (Math.floor(i / cols) + 1) * h, w - 3, h - 3); gl.disable(gl.BLEND); copy.use().set('uT', scene.tex); drawFull(gl); gl.enable(gl.BLEND); g.v.dispose(); });
  Object.assign(window, { __ready: true, __stats: { made, tris, err } });
  if (q.get('play')) { const s = shots[Number(q.get('play'))]!, g = start(s), loop = () => { g.v.update(f); f.time += f.dt; picture(g, s); bindScreen(gl); copy.use().set('uT', scene.tex); drawFull(gl); requestAnimationFrame(loop); }; loop(); }
};
