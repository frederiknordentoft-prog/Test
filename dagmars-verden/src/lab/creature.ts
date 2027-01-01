// /lab.html?lab=creature&only=cat,bird&act=stand|walk|jump|fall|glide|turn|ink&at=0.2,0.4 (seconds, one column each; without it one cell per creature)
// &bg=pale|dark   &slope=0.4   &cols=6   &zoom=1   &look=you   &speed=1   &play=1   &ppt=37 (the scale of the game) &face=1 (keeps the eyes in the middle)
// &page=chasm&x=21&act=leap   on the profile of a real page: runs from x and jumps at &jump=25.4. &from=grab|jump|land|slip: times count from that event.
// act=dissolve: runs back to a sheet up on the left and is whole again after 0.6 s. act=touch: a finger touches it at t = 1.
// act=swim|drift|wade|climb|slip (lets go after 3 s)|tiptoe|wake|breath|press: the new places of the forest, each on its own page.
// act=worms|stones|moths|stroll|shy|rope|creak|stand|flee|lose: the night. lose: the hand takes a limb every 0.9 s from t = 0.6, and at the end all of it flows back. &bg=night
// &bg=wood|mist: the forest with and without its colour, in the light of the page.
// A name may carry another ink: cat:feather   &restored=chasm: the colour of that page is back
import type { AudioApi } from '../audio/api';
import { makeFrame, setFrame, FRAME_GLSL, type Frame } from '../core/frame';
import { createGL, drawFull, FULL_VS, Program, Target } from '../core/gl';
import type { Drawing, InkId, Limb, SimInput } from '../core/types';
import { createCreature, type Creature } from '../creature';
import { deriveAbilities } from '../creature/abilities';
import { derivePersonality } from '../creature/personality';
import { InkRenderer } from '../ink/renderer';
import { buildRig } from '../rig/build';
import { lookingAs, nextLoss, withoutLimb } from '../rig/lose';
import { createBody, emit, stepBody, type Body } from '../sim/body';
import { PAGES } from '../pages/index';
import { profileAt, VOID, type PageDef, type Things } from '../sim/page';
import { PageRun } from '../sim/run';
import { livePage, stepThings } from '../sim/things';
import { pageLight } from '../world';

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
const near = (t: Things, b: Body) => { t.handX = b.x - 7; t.handY = b.y - 2; t.after = 1; t.content = 0; };
/** The new places of the forest: which page, where it starts, how high over the ground, and what the finger does. */
const ACTS: Record<string, { page: PageDef['id']; x: number; up?: number; move: number; /** Said to be so, whatever the page thinks. */ set?: (t: Things, b: Body) => void }> = {
  swim: { page: 'pond', x: 31, up: 6, move: 1 }, drift: { page: 'pond', x: 34, up: 7, move: 0 }, wade: { page: 'pond', x: 28, move: 1 }, climb: { page: 'trunk', x: 25, move: 1 }, slip: { page: 'trunk', x: 25, move: 1 },
  tiptoe: { page: 'sleeper', x: 18, move: 0.4 }, wake: { page: 'sleeper', x: 24, move: 1 }, breath: { page: 'sleeper', x: 17, move: 0 }, press: { page: 'lever', x: 18, move: 1 },
  worms: { page: 'dark', x: 14.5, move: 0 }, stones: { page: 'dark', x: 20, up: 0.5, move: 1, set: (t) => { t.lit.fill(1); } }, moths: { page: 'dark', x: 24, up: 1.4, move: 0, set: (t, b) => { t.lit.fill(1); t.moths = 1; t.mothX = b.x; t.mothY = b.y - 3; } },
  stroll: { page: 'deep', x: 24, move: 1 }, shy: { page: 'deep', x: 31, move: 0 },
  rope: { page: 'thread', x: 24, move: 1 }, creak: { page: 'thread', x: 27, move: 0.5, set: (t) => { t.strain = Math.min(0.95, t.clock); } }, stand: { page: 'thread', x: 27, move: 0 },
  flee: { page: 'hand', x: 24, move: 1, set: near }, lose: { page: 'hand', x: 24, move: 1, set: near },
};
const input: SimInput = { move: 0, jump: false, hold: false };
/** What the finger does at time t. */
function script(act: string, t: number, pace: number, a: Pick<Actor, 'b' | 'jumped'>, jump: number): SimInput {
  if (act === 'leap') { input.jump = !a.jumped && a.b.x >= jump; a.jumped ||= input.jump; input.hold = a.jumped; input.move = pace; return input; }
  const there = ACTS[act];
  input.move = there ? (act === 'slip' && t > 3 || act === 'press' && a.b.x > 23 ? 0 : there.move * pace) : act === 'walk' || act === 'ink' ? pace : act === 'turn' ? (t < 1 ? pace : -pace) : (act === 'jump' || act === 'glide') && t < 1.6 ? 0.7 : 0;
  input.jump = act === 'jump' && Math.abs(t - 1) < 0.005; input.hold = act === 'glide';
  return input;
}

export const BACK = `${FRAME_GLSL} in vec2 vUv; out vec4 o; uniform float uNight; uniform float uGround[65]; uniform float uWater;
void main(){ vec2 w=uCam+(vUv-.5)*vec2(1.,1.)*uRes/uPpt; float at=vUv.x*64.; int gi=int(min(at,63.)); float ga=uGround[gi], gb=uGround[gi+1], g=abs(ga-gb)>2.?(fract(at)<.5?ga:gb):mix(ga,gb,at-float(gi)); float n=fbm(w*1.3)-.5, fine=vnoise(w*22.)-.5;
  vec3 sky=mix(mix(vec3(.86,.87,.85),vec3(.76,.79,.80),vUv.y),mix(vec3(.10,.17,.27),vec3(.17,.27,.38),vUv.y),uNight), soil=mix(vec3(.80,.755,.655),vec3(.07,.12,.19),uNight);
  if(uNight>1.5){ float m=uNight>2.5?1.:0.; sky=mix(mix(vec3(.60,.72,.52),vec3(.17,.33,.25),smoothstep(.0,.9,vUv.y)),mix(vec3(.80),vec3(.52,.54,.56),vUv.y),m); soil=mix(vec3(.065,.15,.12),vec3(.36,.375,.40),m); if(w.y>uWater&&w.y<g) sky=mix(vec3(.10,.24,.21),vec3(.43,.45,.48),m); }
  vec3 c=sky*(1.+.10*n); if(abs(w.y-uWater)*uPpt<1.2&&w.y<g) c+=.3; float d=(w.y-g-.02*n)*uPpt; c*=1.-.16*exp(-max(-(w.y-g),0.)*3.); c=mix(c,soil*(1.+.14*n)*(1.-.1*clamp(w.y-g,0.,2.)),clamp(d,0.,1.)); c=mix(c,c*1.18,exp(-abs(d-1.5)*.5)*step(0.,d)); o=vec4(c*(1.+.05*fine),1.); }`;

const heights = new Float32Array(65);
/** The ground under one picture, for BACK. */
export function groundOf(f: Frame, ground: (x: number) => number): Float32Array {
  for (let i = 0; i < 65; i++) heights[i] = ground(f.camX + ((i / 64 - 0.5) * f.resX) / f.ppt);
  return heights;
}

type Actor = { /** What is left of it, when the hand has been there. */ whole?: { c: Creature; d: Drawing }; d: Drawing; gone: number; takes: number; name: string; c: Creature; b: Body; /** One of its own: what it does there moves the ground. */ page: PageDef; t: number; /** When the clock of the pictures starts. */ zero: number; jumped: boolean };

export default (canvas: HTMLCanvasElement, q: URLSearchParams) => {
  const num = (k: string, d: number) => Number(q.get(k) ?? d), f = makeFrame(), act = q.get('act') ?? 'stand', dark = q.get('bg') === 'dark' || q.get('bg') === 'night';
  f.dpr = devicePixelRatio; canvas.width = innerWidth * f.dpr; canvas.height = innerHeight * f.dpr;
  const gl = createGL(canvas), ink = new InkRenderer(gl), colours = q.get('restored') as PageDef['id'] | null, place = q.get('page') as PageDef['id'] | null, special = ACTS[act], page = special ? PAGES[special.page] : place ? PAGES[place] : flatPage(num('slope', 0), act === 'ink'), start = num('x', special ? special.x : act === 'ink' ? 97 : 90), ground = (x: number) => profileAt(page.ground, x);
  const names = q.get('only')?.split(',') ?? NAMES, times = q.get('at')?.split(',').map(Number) ?? null;
  const took = new WeakMap<object, Limb>();
  const actors: Actor[] = names.map((name) => {
    const [base, tint] = name.split(':') as [string, InkId?], d = tint ? { ...golden(base), strokes: golden(base).strokes.map((s) => ({ ...s, ink: tint })) } : golden(base);
    const rig = buildRig(d), a = deriveAbilities(rig, d), c = createCreature(gl, ink, silent, d, rig, a, derivePersonality(rig, a, d));
    const own = special ? livePage(page) : page, up = act === 'fall' || act === 'glide' ? 14 : special?.up ?? 0, b = createBody(rig, a, start, ground(start) - up);
    if (up) b.mode = 'air';
    c.animator.bind(b, (x) => profileAt(own.ground, x), own);
    if (colours) c.view.page = colours;
    if (q.get('look') === 'you') c.animator.mind.lookAtYou(99);
    return { name, d, gone: 0, takes: -1, c, b, page: own, t: 0, zero: 0, jumped: false };
  });
  /** The hand gets one more, or all of it comes back. */
  const lose = (a: Actor) => {
    const n = (a.t - 0.6) / 0.9, { rig } = a.c.animator, side = a.b.facing * rig.facing > 0 ? -1 : 1, limb = nextLoss(rig, side);
    if (n > a.gone && limb >= 0) { a.gone++; a.takes = limb; }
    const over = limb < 0 && a.whole && n > a.gone + 1;
    if (!over && !a.c.animator.crumbled) return;
    const shed = a.c.animator.shed!, old = a.c, run = new PageRun(a.page, rig, a.b.a);
    const d = over ? a.whole!.d : withoutLimb(a.d, rig, rig.limbs.findIndex((l) => l === took.get(shed))), next = over ? a.whole!.c.animator.rig : lookingAs(buildRig(d), rig), ab = deriveAbilities(next, d);
    a.whole ??= { c: a.c, d: a.d };
    a.c = over ? a.whole.c : createCreature(gl, ink, silent, d, next, ab, old.animator.p);
    run.body = a.b; run.shed(next, ab); a.b = run.body; a.d = d;
    a.c.animator.bind(a.b, (x) => profileAt(a.page.ground, x), a.page);
    if (over) a.c.animator.flowBack(old.animator); else a.c.animator.takeOver(old.animator);
    a.c.view.takeOver(old.view); if (old !== a.whole.c) old.dispose();
    if (over) delete a.whole;
  };
  const tick = (a: Actor) => {
    if (act === 'lose') lose(a);
    const { animator } = a.c;
    stepThings(a.page, [a.b], 1 / 60); special?.set?.(a.page.things!, a.b); if (a.page.shades && special?.set) a.page.shades.forEach((s, i) => { a.page.ledges[i]!.y = s.y; }); stepBody(a.b, script(act, a.t, num('speed', 1), a, num('jump', 1e9)), a.page);
    if (a.takes >= 0) { emit(a.b, 'rubbed', a.takes); a.takes = -1; }
    animator.tick(); a.t += 1 / 60;
    if (animator.shed?.way === 1 && !took.has(animator.shed)) took.set(animator.shed, animator.rig.limbs[Math.round(a.b.events.find((e) => e.kind === 'rubbed')!.value)]!);
    if (act === 'dissolve') { animator.sheet.x = start - 9; animator.sheet.y = -7; animator.dissolve = Math.max(0, Math.min(1, a.t < 1.6 ? (a.t - 1) / 0.35 : 1 - (a.t - 1.6) / 0.35)); }
    if (act === 'touch' && Math.abs(a.t - 1) < 0.005) animator.touched();
    animator.update(1 / 60, 1);
  };
  const step = (a: Actor, to: number) => { while (a.t < a.zero + to - 1e-6) tick(a); };
  const from = q.get('from'), happened = (b: Body) => { for (let i = 0; i < b.eventCount; i++) if (b.events[i]!.kind === from) return true; return false; };
  if (from) for (const a of actors) { while (a.t < 20 && !happened(a.b)) tick(a); a.zero = a.t; }
  const cols = times ? times.length : num('cols', Math.ceil(Math.sqrt(actors.length * 1.3))), rows = times ? actors.length : Math.ceil(actors.length / cols);
  const w = Math.floor(canvas.width / cols), h = Math.floor(canvas.height / rows), scene = new Target(gl, canvas.width, canvas.height, { msaa: 4 });
  const back = new Program(gl, FULL_VS, BACK), copy = new Program(gl, FULL_VS, 'in vec2 vUv; out vec4 o; uniform sampler2D uT; void main(){ o=texture(uT,vec2(vUv.x,1.-vUv.y)); }');
  if (colours) f.revealR = 1e6;
  if (q.get('bg') === 'night') { const l = pageLight(page, start); f.lightX = l.x; f.lightY = l.y; f.lightColor = l.color; } else if (dark) { f.lightColor = [0.80, 0.90, 1.05]; f.lightX = 0.6; f.lightY = -0.8; }
  const wood = q.get('bg') === 'wood' ? 2 : q.get('bg') === 'mist' ? 3 : 0, water = page.zones.find((z) => z.kind === 'water')?.rect.y0 ?? 1e3;
  if (wood) { const l = pageLight(special ? page : PAGES[place ?? colours ?? 'pond'], start); f.lightX = l.x; f.lightY = l.y; f.lightColor = l.color; }
  f.resX = w; f.resY = h;
  const cell = (a: Actor, col: number, row: number) => {
    const { bounds } = a.c.animator.rig, show = Math.max(bounds.w * 1.35, (bounds.h * 1.45 * w) / h, 3.4) / num('zoom', 1);
    f.ppt = w / show; f.camX = a.b.x; f.camY = a.b.y - Math.max(0.42 * bounds.h, 0.5) + (act === 'ink' ? 1 : 0); f.time = a.t;
    if (q.has('ppt')) { f.ppt = num('ppt', 37) * f.dpr; f.camY = a.b.y - (0.44 * h) / f.ppt; const e = a.c.animator; if (q.has('face')) { f.camX = e.eyeX; f.camY = e.eyeY; } }
    if (act === 'ink') { f.ppt = w / 17; f.camX = 98; f.camY = 0; }
    if (act === 'dissolve') { f.ppt = w / 20; f.camX = start - 5; f.camY = -5; }
    gl.viewport(col * w, canvas.height - (row + 1) * h, w, h);
    setFrame(back.use(), f).set('uNight', wood || (dark ? 1 : 0)).set('uWater', water).set('uGround', groundOf(f, (x) => profileAt(a.page.ground, x))); drawFull(gl);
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
