// /lab.html?lab=creature&only=cat,bird&act=stand|walk|jump|fall|glide|turn|ink&at=0.2,0.4 (seconds, one column each; without it one cell per creature)
// &bg=pale|dark   &slope=0.4   &cols=6   &zoom=1   &look=you   &speed=1   &play=1
// A name may carry another ink: cat:feather
import type { AudioApi } from '../audio/api';
import { makeFrame, setFrame, FRAME_GLSL } from '../core/frame';
import { createGL, drawFull, FULL_VS, Program, Target } from '../core/gl';
import type { Drawing, InkId, SimInput } from '../core/types';
import { createCreature, type Creature } from '../creature';
import { deriveAbilities } from '../creature/abilities';
import { derivePersonality } from '../creature/personality';
import { InkRenderer } from '../ink/renderer';
import { buildRig } from '../rig/build';
import { createBody, stepBody, type Body } from '../sim/body';
import { profileAt, VOID, type PageDef } from '../sim/page';

const files = import.meta.glob<{ default: Drawing }>('../../fixtures/golden/*.json', { eager: true });
export const golden = (name: string): Drawing => files[`../../fixtures/golden/${name}.json`]!.default;
export const NAMES = Object.keys(files).map((f) => f.replace(/.*\/|\.json/g, '')).filter((n) => n !== 'expected');
export const silent = new Proxy({}, { get: () => () => ({}) }) as AudioApi;

export function flatPage(slope = 0, hole = false): PageDef {
  return {
    id: 'shore', width: 400, ground: hole ? [[0, 0], [100, 0], [100, VOID], [120, VOID], [120, 0], [400, 0]] : slope ? [[0, 0], [98, 0], [140, -42 * slope], [400, -42 * slope]] : [[0, 0], [400, 0]], ceilings: [], ledges: [], zones: [], spawn: { x: 90, y: 0 }, goal: { x: 390, y: 0 }, exitX: 399,
    obstacle: { rect: { x0: 0, y0: 0, x1: 1, y1: 1 }, measure: null }, checkpoints: [{ x: 96, y: 0 }], tag: () => 'over',
  };
}
const input: SimInput = { move: 0, jump: false, hold: false };
/** What the finger does at time t. */
function script(act: string, t: number, pace: number): SimInput {
  input.move = act === 'walk' || act === 'ink' ? pace : act === 'turn' ? (t < 1 ? pace : -pace) : (act === 'jump' || act === 'glide') && t < 1.6 ? 0.7 : 0;
  input.jump = act === 'jump' && Math.abs(t - 1) < 0.005; input.hold = act === 'glide';
  return input;
}

export const BACK = `${FRAME_GLSL} in vec2 vUv; out vec4 o; uniform float uNight; uniform float uSlope;
void main(){ vec2 w=uCam+(vUv-.5)*vec2(1.,1.)*uRes/uPpt; float g=uSlope>0.?-clamp(w.x-98.,0.,42.)*uSlope:0.; float n=fbm(w*1.3)-.5, fine=vnoise(w*22.)-.5;
  vec3 sky=mix(mix(vec3(.86,.87,.85),vec3(.76,.79,.80),vUv.y),mix(vec3(.10,.17,.27),vec3(.17,.27,.38),vUv.y),uNight), soil=mix(vec3(.80,.755,.655),vec3(.07,.12,.19),uNight);
  vec3 c=sky*(1.+.10*n); float d=(w.y-g-.02*n)*uPpt; c*=1.-.16*exp(-max(-(w.y-g),0.)*3.); c=mix(c,soil*(1.+.14*n)*(1.-.1*clamp(w.y-g,0.,2.)),clamp(d,0.,1.)); c=mix(c,c*1.18,exp(-abs(d-1.5)*.5)*step(0.,d)); o=vec4(c*(1.+.05*fine),1.); }`;

type Actor = { name: string; c: Creature; b: Body; t: number };

export default (canvas: HTMLCanvasElement, q: URLSearchParams) => {
  const num = (k: string, d: number) => Number(q.get(k) ?? d), f = makeFrame(), act = q.get('act') ?? 'stand', dark = q.get('bg') === 'dark';
  f.dpr = devicePixelRatio; canvas.width = innerWidth * f.dpr; canvas.height = innerHeight * f.dpr;
  const gl = createGL(canvas), ink = new InkRenderer(gl), page = flatPage(num('slope', 0), act === 'ink'), ground = (x: number) => profileAt(page.ground, x);
  const names = q.get('only')?.split(',') ?? NAMES, times = q.get('at')?.split(',').map(Number) ?? null;
  const actors: Actor[] = names.map((name) => {
    const [base, tint] = name.split(':') as [string, InkId?], d = tint ? { ...golden(base), strokes: golden(base).strokes.map((s) => ({ ...s, ink: tint })) } : golden(base);
    const rig = buildRig(d), a = deriveAbilities(rig, d), c = createCreature(gl, ink, silent, d, rig, a, derivePersonality(rig, a, d));
    const b = createBody(rig, a, act === 'ink' ? 97 : 90, act === 'fall' || act === 'glide' ? -14 : 0);
    if (act === 'fall' || act === 'glide') b.mode = 'air';
    c.animator.bind(b, ground);
    if (q.get('look') === 'you') c.animator.mind.lookAtYou(99);
    return { name, c, b, t: 0 };
  });
  const step = (a: Actor, to: number) => { while (a.t < to - 1e-6) { stepBody(a.b, script(act, a.t, num('speed', 1)), page); a.c.animator.tick(); a.t += 1 / 60; a.c.animator.update(1 / 60, 1); } };
  const cols = times ? times.length : num('cols', Math.ceil(Math.sqrt(actors.length * 1.3))), rows = times ? actors.length : Math.ceil(actors.length / cols);
  const w = Math.floor(canvas.width / cols), h = Math.floor(canvas.height / rows), scene = new Target(gl, canvas.width, canvas.height, { msaa: 4 });
  const back = new Program(gl, FULL_VS, BACK), copy = new Program(gl, FULL_VS, 'in vec2 vUv; out vec4 o; uniform sampler2D uT; void main(){ o=texture(uT,vec2(vUv.x,1.-vUv.y)); }');
  if (dark) { f.lightColor = [0.80, 0.90, 1.05]; f.lightX = 0.6; f.lightY = -0.8; }
  f.resX = w; f.resY = h;
  const cell = (a: Actor, col: number, row: number) => {
    const { bounds } = a.c.animator.rig, show = Math.max(bounds.w * 1.35, (bounds.h * 1.45 * w) / h, 3.4) / num('zoom', 1);
    f.ppt = w / show; f.camX = a.b.x; f.camY = a.b.y - Math.max(0.42 * bounds.h, 0.5) + (act === 'ink' ? 1 : 0); f.time = a.t;
    if (act === 'ink') { f.ppt = w / 17; f.camX = 98; f.camY = 0; }
    gl.viewport(col * w, canvas.height - (row + 1) * h, w, h);
    setFrame(back.use(), f).set('uNight', dark ? 1 : 0).set('uSlope', num('slope', 0)); drawFull(gl);
    gl.enable(gl.SCISSOR_TEST); gl.scissor(col * w, canvas.height - (row + 1) * h, w, h);
    a.c.view.draw(f, a.c.animator);
    gl.disable(gl.SCISSOR_TEST);
  };
  const paint = (fn: () => void) => { scene.bind([0.5, 0.5, 0.5, 1]); fn(); scene.resolve(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); copy.use().set('uT', scene.tex); drawFull(gl); };
  if (times) paint(() => actors.forEach((a, row) => times.forEach((t, col) => { step(a, t); cell(a, col, row); })));
  else {
    actors.forEach((a) => step(a, num('t', 0.4)));
    paint(() => actors.forEach((a, i) => cell(a, i % cols, Math.floor(i / cols))));
  }
  if (q.get('play')) { let last = performance.now(); const loop = (now: number) => { f.dt = Math.min(0.05, (now - last) / 1000); last = now; actors.forEach((a) => step(a, a.t + f.dt)); paint(() => actors.forEach((a, i) => cell(a, i % cols, Math.floor(i / cols)))); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
  Object.assign(window, { __ready: true, __err: gl.getError() });
};
