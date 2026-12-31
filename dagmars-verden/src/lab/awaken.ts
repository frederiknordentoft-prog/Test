// /lab.html?lab=awaken&only=cat,bird,ball,snake&at=0,0.2,...  filmstrip, one row per creature. &bg=dark  &cols=6
// &one=cat&t=1.2  a single full-size frame with the real sheet around it. &play=1 loops it.
import { makeFrame, setFrame, type Frame } from '../core/frame';
import { bindScreen, createGL, drawFull, FULL_VS, Program, Target } from '../core/gl';
import type { Drawing } from '../core/types';
import { Awakening, createCreature, type Creature } from '../creature';
import { deriveAbilities } from '../creature/abilities';
import { derivePersonality } from '../creature/personality';
import { InkRenderer } from '../ink/renderer';
import { Sheet } from '../ink/sheet';
import { buildRig } from '../rig/build';
import { createBody, stepBody, type Body } from '../sim/body';
import { profileAt, type PageDef } from '../sim/page';
import { BACK, flatPage, golden, groundOf, silent } from './creature';

type Show = { d: Drawing; sheet: Sheet; c: Creature; b: Body; w: Awakening; f: Frame; page: PageDef; closed: boolean };
const DT = 1 / 60;

export default (canvas: HTMLCanvasElement, q: URLSearchParams) => {
  const num = (k: string, d: number) => Number(q.get(k) ?? d), one = q.get('one'), dark = q.get('bg') === 'dark', dpr = devicePixelRatio;
  canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
  const gl = createGL(canvas), ink = new InkRenderer(gl), back = new Program(gl, FULL_VS, BACK), copy = new Program(gl, FULL_VS, 'in vec2 vUv; out vec4 o; uniform sampler2D uT; void main(){ o=texture(uT,vec2(vUv.x,1.-vUv.y)); }');
  const names = one ? [one] : (q.get('only') ?? 'cat,bird,ball,snake-outline').split(','), times = one ? [num('t', 1.2)] : (q.get('at') ?? '0,0.25,0.56,0.86,1.0,1.24,1.36,1.5,1.64,1.8,2,2.2').split(',').map(Number);
  // The strip is drawn at full size and shrunk per frame, so every picture is what the player sees.
  const W = 1180, H = 820, scene = new Target(gl, W * dpr, H * dpr, { msaa: 4, mips: true });
  const start = (name: string): Show => {
    const f = makeFrame(), d = golden(name), rig = buildRig(d), a = deriveAbilities(rig, d), page = flatPage();
    f.dpr = dpr; f.resX = W * dpr; f.resY = H * dpr; f.ppt = f.resX / 32; f.camX = 90; f.camY = -5.4;
    if (dark) { f.lightColor = [0.8, 0.9, 1.05]; f.lightX = 0.6; f.lightY = -0.8; }
    const sheet = new Sheet(gl, ink, silent);
    sheet.open({ strokes: d.strokes, inks: ['ink', 'feather'], pigments: ['coral', 'sea'], rect: { x: 222, y: 120, ppt: 46 } });
    for (let i = 0; i < 130; i++) sheet.update(DT);
    // The sheet makes its layers the first time it is drawn, and leaves the screen bound when it has done so.
    sheet.draw(f);
    const c = createCreature(gl, ink, silent, d, rig, a, derivePersonality(rig, a, d), { ppt: 46 * dpr }), b = createBody(rig, a, 90 + num('dx', 1), 0);
    sheet.hideInk();
    return { d, sheet, c, b, page, f, closed: false, w: new Awakening(c, b, (x) => profileAt(page.ground, x), sheet.view(f), silent) };
  };
  const step = (s: Show) => {
    stepBody(s.b, s.w.input, s.page); s.c.animator.tick();
    if (s.w.done) s.c.animator.update(DT, 1); else s.w.update(DT, s.f);
    if (s.w.closeSheet && !s.closed) { s.closed = true; s.sheet.close(); }
    s.sheet.update(DT); s.f.time += DT; s.f.camX = 90 + (s.b.x + 1 - 90) * s.w.camera;
  };
  const picture = (s: Show) => {
    scene.bind([0, 0, 0, 1]);
    setFrame(back.use(), s.f).set('uNight', dark ? 1 : 0).set('uWater', 1e3).set('uGround', groundOf(s.f, () => 0)); drawFull(gl);
    if (s.w.layer === 'world') s.w.draw(s.f);
    s.sheet.draw(s.f);
    if (s.w.layer === 'sheet') s.w.draw(s.f);
    scene.resolve(); scene.tex.genMips();
  };
  const cols = one ? 1 : num('cols', Math.min(times.length, 6)), rows = names.length * Math.ceil(times.length / cols), w = Math.floor(canvas.width / cols), h = Math.floor(Math.min(canvas.height / rows, (w * H) / W));
  const shows = names.map(start);
  bindScreen(gl); gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0.2, 0.2, 0.2, 1); gl.clear(gl.COLOR_BUFFER_BIT);
  names.forEach((name, row) => {
    const s = shows[row]!;
    let t = 0;
    times.forEach((to, i) => {
      while (t < to + 1e-6) { step(s); t += DT; }
      picture(s);
      bindScreen(gl); gl.viewport((i % cols) * w, canvas.height - (row * Math.ceil(times.length / cols) + Math.floor(i / cols) + 1) * h, w - 4, h - 4);
      gl.disable(gl.BLEND); copy.use().set('uT', scene.tex); drawFull(gl); gl.enable(gl.BLEND);
    });
    if (q.get('play')) { let show = s; const loop = () => { step(show); if (show.f.time > 4.5) show = start(name); picture(show); bindScreen(gl); copy.use().set('uT', scene.tex); drawFull(gl); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
  });
  Object.assign(window, { __ready: true, __err: gl.getError() });
};
