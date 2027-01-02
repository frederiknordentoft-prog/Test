// Listening room. Open it on the device: every sound, the pen, the voices, and the music with its layers.
// The tools render the same engine offline: window.audioLab.scene(name) gives samples back.
import type { InkId } from '../core/types';
import type { Ambience, AudioApi, OneShot, Surface } from '../audio/api';
import { Bank } from '../audio/bank';
import { createAudio, Engine } from '../audio/engine';
import { whiteAir } from '../audio/air';
import { SHOTS, STEPS } from '../audio/foley';
import { MOODS } from '../audio/voice';
import type { Place } from '../audio/score';
import { nightOf } from '../audio/score';
import { ACT } from '../sim/page';
import { MORNING, type Weather } from '../world/weather';
import { SAMPLE_VOICES } from './audio-samples';

type Cue = readonly [at: number, run: (e: Engine) => void];
export type Scene = { dur: number; every?: (e: Engine, t: number) => void; cues: readonly Cue[] };
const ramp = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
/** A place on its own: faded, then the colour comes back at `turn`, as in the game. */
const visit = (place: Place, turn: number, dur: number, wind: number, sea: number, more?: (t: number) => Partial<Ambience>): Scene => ({
  dur, cues: turn < dur ? [[turn - 0.5, (e) => e.play('wellTouch')], [turn, (e) => e.play('reveal')]] : [],
  every: (e, t) => { e.ambience({ wind, sea, ...more?.(t) }); e.music({ place, pulse: 0.5 + 0.4 * Math.sin(t * 0.4), melody: 1, warmth: ramp(t, turn, turn + 4) }); },
});
const only = (place: Place, m: { pulse: number; melody: number; warmth: number }): Scene => ({ dur: 34, cues: [], every: (e) => e.music({ place, ...m }) });
/** Handwriting: strokes of varying speed with a lift between them. */
const draw = (tool: InkId | 'wash' | 'eraser'): Scene => {
  let down = false;
  return { dur: 7, cues: [], every: (e, t) => {
    const u = t % 1.4, on = u < 1.15 && t < 6.6;
    if (on && !down) e.penStart(tool);
    if (!on && down) e.penStop();
    down = on;
    if (on) e.penMove((4 + 24 * Math.sin((Math.PI * u) / 1.15) ** 2 * (0.6 + 0.4 * Math.sin(u * 17))) * Math.min(1, u * 12), 0.3 + 0.5 * Math.sin((Math.PI * u) / 1.15));
  } };
};
const walk = (surface: Surface, mass: number, gap: number): Scene => ({ dur: 6, cues: Array.from({ length: Math.floor(5.4 / gap) }, (_, i): Cue => [0.2 + i * gap, (e) => e.footstep(surface, mass, i % 2 ? 0.05 : -0.05)]) });

/** The sleeper's breath, as sim/things.ts has it: in while it is above zero. */
const breath = (t: number) => Math.sin((t * 6.2831853) / 6.4);
const V = SAMPLE_VOICES;
/** A herd of n unlike animals. */
const many = (n: number) => Array.from({ length: n }, (_, i) => { const u = (i * 0.618) % 1, v = Object.values(V)[i % 4]!; return { ...v, pitch: 90 * 7 ** u, formant: 0.7 + u, seed: 100 + i }; });
/** The last page from the silence to the free day, with n who come. Times as in sim/finale.ts; the face is drawn in six seconds. */
const finale = (n: number): Scene => {
  const voices = many(n), come = 11.5, climb = come + Math.min(20, 5 + 0.45 * n), lift = climb + 10, face = lift + 3.6, wake = face + 8, colour = wake + 5.5, free = colour + 12;
  const acts = [0, 6.5, come, climb, lift, face, wake, colour, free], sky = { ...MORNING };
  return { dur: free + 26, every: (e, t) => {
    const act = acts.reduce((a, s, i) => (t >= s ? i : a), 0), there = Math.round(n * ramp(t, come + 3.5, climb) ** 0.8), warmth = ramp(t, colour, colour + 4);
    e.music({ place: 'white', pulse: 0.5, melody: 1, warmth, act, crowd: Math.min(1, there / 40), sky });
    e.ambience(whiteAir(60, sky, 0, warmth)); e.duck(t > face + 0.4 && t < wake ? 1 : 0);
    if (act >= ACT.WAIT) e.crowd({ coming: act === ACT.COME ? n - there : 0, there, voices, pan: -0.3 });
  }, cues: [...[0.5, 1.05, 1.6, 2.15, 2.7, 3.25, 3.8, 4.35, 4.9, 5.45].map((t): Cue => [t, (e) => e.footstep('blank', 9)]), ...Array.from({ length: 14 }, (_, i): Cue => [climb + 1 + 0.6 * i, (e) => e.footstep('paper', 9)]),
    [8.1, (e) => e.play('giantTurn')], [9.8, (e) => e.play('giantBreath', { gain: 0.8 })], [lift, (e) => e.play('palmUp')], [face + 0.3, (e) => e.play('sheetOpen', { rate: 0.62 })], [wake, (e) => e.play('gleam')], [wake + 0.5, (e) => e.play('giantBreath')], [wake + 1.9, (e) => e.play('giantBlink')], [colour, (e) => e.play('reveal')]] };
};
/** A free day by another light. */
const day = (w: Partial<Weather>, x = 60): Scene => ({ dur: 62, cues: [], every: (e) => { const sky = { ...MORNING, hour: 11, ...w }; e.ambience(whiteAir(x, sky, nightOf(sky.hour), 1)); e.music({ place: 'white', pulse: 0.5, melody: 1, warmth: 1, act: ACT.FREE, sky }); } });
export const SCENES: Record<string, Scene> = {
  shore: visit('shore', 34, 80, 0.25, 0.6), chasm: visit('chasm', 31, 66, 0.5, 0.15), crevice: visit('crevice', 37, 78, 0.12, 0.05), gale: visit('gale', 24, 60, 0.85, 0.1), table: visit('table', 1e3, 42, 0, 0),
  pond: visit('pond', 42, 92, 0.06, 0, () => ({ leaves: 0.3, water: 0.6 })), lever: visit('lever', 30, 72, 0.12, 0, () => ({ leaves: 0.45 })), trunk: visit('trunk', 28, 62, 0.25, 0, () => ({ leaves: 0.6 })),
  sleeper: visit('sleeper', 40, 100, 0.04, 0, (t) => ({ leaves: 0.22, breath: 0.8 * breath(t) })),
  // Four stones one after another, the glow-worms passing, moths when it shines too much.
  dark: (() => { const v = visit('dark', 62, 112, 0.05, 0, (t) => ({ crickets: 0.35, high: 0.12, swarm: 0.9 * Math.sin(Math.PI * ramp(t, 8, 30)), moths: t < 62 ? 0.8 * Math.sin(Math.PI * ramp(t, 34, 52)) : 0 }));
    return { ...v, cues: [...v.cues, ...[10, 13, 17, 21, 25].flatMap((t, i): Cue[] => [[t, (e) => e.play('stoneLit', { at: i / 4 })], [t + 2.4, (e) => e.footstep('lit', 6)], [t + 5, (e) => e.play('stoneGone', { at: i / 4 })]]), ...[40, 42, 43.1, 45].map((t): Cue => [t, (e) => e.play('mothBrush')])] }; })(),
  deep: visit('deep', 66, 120, 0.02, 0, (t) => ({ under: ramp(t, 4, 7) * (1 - ramp(t, 58, 62)), deepwater: 0.7 * ramp(t, 4, 7) * (1 - ramp(t, 58, 62)), water: 0.3 * (1 - ramp(t, 4, 7)) })),
  thread: visit('thread', 40, 84, 0.1, 0, () => ({ high: 0.6, crickets: 0.08 })),
  // It wakes, comes closer, gets a piece, is content, comes again; then the edge it cannot cross, the well and the dawn.
  hand: { dur: 84, every: (e, t) => {
    const near = ramp(t, 6, 22) * (t > 22 && t < 25 ? 0 : 1) * (1 - ramp(t, 44, 47)), whole = t < 22 ? 1 : t < 34 ? 0.66 : t < 50 ? 0.33 : 1;
    e.ambience({ wind: 0.1, sea: 0, high: 0.2, rub: t > 22 && t < 25 ? 0 : 0.9 * near, hush: t > 22 && t < 25 ? 1 : 0, crickets: t > 50 ? 0.2 : 0 });
    e.music({ place: 'hand', pulse: 0.6, melody: 1, warmth: ramp(t, 54, 58), drive: t < 48 ? near : undefined, whole });
  }, cues: [[6, (e) => e.play('handSet')], ...[10, 13, 15.5, 18, 20, 27, 29.5, 31.5, 36, 39].map((t): Cue => [t, (e) => e.play('handSet', { gain: 0.7, pan: -0.5 })]), [22, (e) => e.play('rubOut', { pan: -0.3 })], [34, (e) => e.play('rubOut', { pan: -0.3 })], [50, (e) => e.play('linesBack')], [53.5, (e) => e.play('wellTouch')], [54, (e) => e.play('reveal')]] },
  finale0: finale(0), finale1: finale(1), finale3: finale(3), finale25: finale(25), finale40: finale(40), finale80: finale(80),
  freeDay: day({}), freeDusk: day({ hour: 19 }), freeNight: day({ hour: 0 }, 130), freeRain: day({ rain: 1, cloud: 1 }), freeSnow: day({ snow: 1, cloud: 1 }), freeWind: day({ wind: 1 }, 10),
  sun: { dur: 12, cues: [], every: (e, t) => { e.ambience({ wind: 0, sea: 0 }); e.music({ place: 'white', pulse: 0, melody: 0, warmth: 1, act: ACT.FREE }); if (t > 1 && t < 9) e.sun(0.5 - 0.5 * Math.cos((t - 1) * (t < 5 ? 0.8 : 1.6))); } },
  small: { dur: 30, cues: (['cloudTouch', 'palmUp', 'palmDown', 'chosen', 'chosen', 'giantHum', 'giantHum', 'giantHum', 'bookTurn', 'slip'] as const).map((k, i): Cue => [0.5 + 2.9 * i, (e) => e.play(k, { at: (i * 0.37) % 1 })]) },
  night: { dur: 18, cues: [], every: (e) => e.ambience({ wind: 0, sea: 0, crickets: 0.8 }) }, deepwater: { dur: 14, cues: [], every: (e) => e.ambience({ wind: 0, sea: 0, deepwater: 0.8 }) }, high: { dur: 15, cues: [], every: (e) => e.ambience({ wind: 0, sea: 0, high: 0.8 }) },
  swarm: { dur: 10, cues: [], every: (e) => e.ambience({ wind: 0, sea: 0, swarm: 0.8 }) }, moths: { dur: 9, cues: [], every: (e) => e.ambience({ wind: 0, sea: 0, moths: 0.8 }) }, rub: { dur: 9, cues: [], every: (e, t) => e.ambience({ wind: 0, sea: 0, rub: 0.5 - 0.5 * Math.cos(t * 1.4) }) },
  // Out over the thread until it gives.
  silk: { dur: 16, cues: [[10, (e) => e.play('threadSnap')], [13, (e) => e.play('threadMend')]], every: (() => { let next = 0; return (e: Engine, t: number) => {
    if (t < 0.1) next = 0;
    e.ambience({ wind: 0, sea: 0, high: 0.4 }); e.music({ place: 'thread', pulse: 0, melody: 0, warmth: 0 }); e.thread(t < 10 ? t / 10 : 0);
    if (t < 9.8 && t > next) { next = t + 0.45; e.play('pluck', { at: t / 10 }); e.footstep('thread', 4); }
  }; })() },
  room: only('shore', { pulse: 0, melody: 0, warmth: 0 }), melody: only('shore', { pulse: 0, melody: 1, warmth: 0 }), pulse: only('shore', { pulse: 0.9, melody: 0, warmth: 0 }), warm: only('shore', { pulse: 0, melody: 0, warmth: 1 }),
  wind: { dur: 20, cues: [], every: (e) => e.ambience({ wind: 0.8, sea: 0 }) }, sea: { dur: 28, cues: [], every: (e) => e.ambience({ wind: 0, sea: 0.8 }) },
  leaves: { dur: 18, cues: [], every: (e) => e.ambience({ wind: 0, sea: 0, leaves: 0.8 }) }, water: { dur: 24, cues: [], every: (e) => e.ambience({ wind: 0, sea: 0, water: 0.8 }) },
  breath: { dur: 20, cues: [], every: (e, t) => e.ambience({ wind: 0, sea: 0, breath: breath(t) }) },
  // Pressed down, let up again, pressed down for good, and the roots catch.
  groan: { dur: 9, cues: [[7.2, (e) => e.play('hook')]], every: (e, t) => e.groan(ramp(t, 0.5, 2.5) - ramp(t, 3, 4) + ramp(t, 4.5, 6)) },
  // In, across, out; then one that walks on the bottom.
  swim: { dur: 12, cues: [[0.3, (e) => e.play('splash', { rate: 1.1, gain: 0.7 })], ...[1.2, 1.8, 2.4, 3, 3.6].map((t): Cue => [t, (e) => e.play('stroke')]), [4.4, (e) => e.play('surface')], [6, (e) => e.play('splash', { rate: 0.8 })], ...[7, 7.7, 8.4, 9.1].map((t): Cue => [t, (e) => e.footstep('mud', 45)]), [10, (e) => e.play('surface', { rate: 0.85 })]], every: (e) => e.ambience({ wind: 0, sea: 0, water: 0.5 }) },
  wake: { dur: 8, cues: [[4, (e) => e.play('eyelid')], [4.4, (e) => e.play('snort')], [7, (e) => e.play('eyelid')]], every: (e, t) => e.ambience({ wind: 0, sea: 0, breath: t < 4 ? breath(t) : 0 }) },
  ink: draw('ink'), feather: draw('feather'), wash: draw('wash'), eraser: draw('eraser'), graphite: draw('graphite'),
  walkSmall: walk('sand', 2, 0.21), walkBig: walk('rock', 45, 0.62), walkGrass: walk('grass', 12, 0.4), walkWood: walk('wood', 12, 0.4),
  walkMoss: walk('moss', 12, 0.4), walkHide: walk('hide', 6, 0.3), walkMud: walk('mud', 45, 0.6), climb: walk('resin', 8, 0.5),
  // Plan 3A: the pen stops, a breath, two blinks, the edge lifts, one bump per leg, its own call, and the music answers.
  awaken: { dur: 16, every: (e, t) => { e.ambience({ wind: 0.25, sea: 0.5 }); e.duck(t < 4 ? 1 : 1 - ramp(t, 4, 4.8)); e.music({ place: 'shore', pulse: 0.4, melody: 1, warmth: 0 }); if (t > 0.4 && t < 1.8) e.penMove(16 + 8 * Math.sin(t * 9), 0.6); },
    cues: [[0.4, (e) => e.penStart('ink')], [1.8, (e) => e.penStop()], [2.15, (e) => e.play('breath')], [2.6, (e) => e.play('blink')], [2.9, (e) => e.play('peel')], [3.3, (e) => e.play('shake')],
      ...[3.32, 3.42, 3.53, 3.62].map((t): Cue => [t, (e) => e.footstep('paper', 9)]), [3.8, (e) => e.speak(V.giraffe, 'wake')], ...[5.6, 6, 6.4, 6.8].map((t): Cue => [t, (e) => e.footstep('sand', 9)]), [8, (e) => e.speak(V.giraffe, 'curious')]] },
  // Everything at once, louder than the game should ever be: the ceiling must hold.
  crowd: { dur: 8, every: (e, t) => { e.ambience({ wind: 1, sea: 1, leaves: 1, water: 1, breath: 1, crickets: 1, deepwater: 1, high: 1, swarm: 1, moths: 1, rub: 1, rain: 1, snow: 1 }); e.music({ place: 'hand', pulse: 1, melody: 1, warmth: 1, drive: 1 }); e.footstep('rock', 60); e.penMove(30, 1); if (t > 3) (Object.keys(SHOTS) as OneShot[]).forEach((s) => e.play(s, { gain: 2 })); }, cues: [[0.1, (e) => e.penStart('graphite')]] },
};

const RATE = 48000;
let bank: Bank | null = null;
async function render(name: string): Promise<{ ch: Float32Array[]; sr: number }> {
  const s = SCENES[name]!, frames = Math.round(s.dur * RATE), ctx = new OfflineAudioContext(2, frames, RATE);
  const e = new Engine(ctx, (bank ??= Bank.complete()));
  const cues = [...s.cues].sort((a, b) => a[0] - b[0]);
  let next = 0, k = 0;
  e.tick();
  const step = 1024; // about 47 Hz
  for (let f = 0; f < frames; f += step) void ctx.suspend(f / RATE).then(() => {
    const t = ctx.currentTime;
    s.every?.(e, t);
    while (next < cues.length && cues[next]![0] <= t) cues[next++]![1](e);
    if (k++ % 4 === 0) e.tick();
    void ctx.resume();
  });
  const out = await ctx.startRendering();
  return { sr: RATE, ch: [out.getChannelData(0), out.getChannelData(1)] };
}
/** Base64 of interleaved float32. */
async function scene(name: string): Promise<string> {
  const { ch } = await render(name), n = ch[0]!.length, inter = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { inter[2 * i] = ch[0]![i]!; inter[2 * i + 1] = ch[1]![i]!; }
  const bytes = new Uint8Array(inter.buffer);
  let s = '';
  for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return btoa(s);
}

function button(to: HTMLElement, label: string, run: () => void) {
  const b = document.createElement('button');
  b.textContent = label;
  b.style.cssText = 'font:17px Georgia,serif;color:#1B2333;background:#FBF7EC;border:1px solid #C9BFA6;border-radius:3px;padding:9px 13px;margin:0 7px 7px 0;touch-action:manipulation';
  b.onclick = run;
  to.append(b);
}
function group(root: HTMLElement, title: string): HTMLElement {
  const h = document.createElement('h2'), d = document.createElement('div');
  h.textContent = title; h.style.cssText = 'font:italic 21px Georgia,serif;margin:22px 0 9px';
  root.append(h, d);
  return d;
}
/** Canvas-free: this lab is for ears. */
export default (canvas: HTMLCanvasElement) => {
  canvas.remove();
  const a: AudioApi = createAudio(), root = document.createElement('main');
  document.body.style.cssText = 'margin:0;overflow:auto;background:#F4EEDF;color:#1B2333;height:100vh;touch-action:pan-y';
  root.style.cssText = 'padding:24px 32px;max-width:1100px';
  document.body.append(root);
  addEventListener('pointerdown', () => a.unlock(), true);

  const m = { place: null as Place | null, pulse: 0.6, melody: 1, warmth: 0 }, w: Ambience = { wind: 0, sea: 0 };
  const places = group(root, 'Musik');
  for (const p of ['table', 'shore', 'chasm', 'crevice', 'gale', 'pond', 'lever', 'trunk', 'sleeper', 'dark', 'deep', 'thread', 'hand', 'white', null] as const) button(places, p ?? 'stille', () => { m.place = p; a.music(m); });
  const slide = (label: string, v: number, set: (v: number) => void) => {
    const l = document.createElement('label'), i = document.createElement('input');
    i.type = 'range'; i.min = '0'; i.max = '1'; i.step = '0.01'; i.value = String(v); i.oninput = () => set(Number(i.value));
    l.style.cssText = 'display:inline-flex;gap:8px;align-items:center;margin:0 20px 8px 0;font:17px Georgia,serif'; l.append(label, i); places.append(l);
  };
  slide('puls', m.pulse, (v) => { m.pulse = v; a.music(m); }); slide('melodi', m.melody, (v) => { m.melody = v; a.music(m); }); slide('varme', 0, (v) => { m.warmth = v; a.music(m); });
  slide('dæmp', 0, (v) => a.duck(v)); slide('vind', 0, (v) => { w.wind = v; a.ambience(w); }); slide('hav', 0, (v) => { w.sea = v; a.ambience(w); });
  slide('løv', 0, (v) => { w.leaves = v; a.ambience(w); }); slide('vand', 0, (v) => { w.water = v; a.ambience(w); }); slide('stamme', 0, (v) => a.groan(v));
  for (const k of ['crickets', 'deepwater', 'high', 'swarm', 'moths', 'rub', 'under', 'hush'] as const) slide(k, 0, (v) => { w[k] = v; a.ambience(w); });
  const acts = group(root, 'Sidste side'), sky: Weather = { ...MORNING }, page = { act: 0, crowd: 0, sky }, herd = many(40);
  const act = () => { a.music(Object.assign(m, page)); };
  (Object.keys(ACT) as (keyof typeof ACT)[]).forEach((k) => button(acts, k, () => { m.place = 'white'; page.act = ACT[k]; act(); }));
  setInterval(() => { if (page.act === ACT.COME) a.crowd({ coming: 40, there: Math.round(page.crowd * 40), voices: herd }); }, 50);
  slide('flok', 0, (v) => { page.crowd = v; act(); }); slide('time', 0.33, (v) => { sky.hour = 24 * v; act(); });
  for (const k of ['cloud', 'rain', 'snow', 'wind'] as const) slide(k, sky[k], (v) => { sky[k] = v; act(); a.ambience(whiteAir(60, sky, nightOf(sky.hour), 1)); });
  const flight = { drive: 0, whole: 1 };
  slide('hånd', 0, (v) => { flight.drive = v; a.music(Object.assign(m, flight)); }); slide('hel', 1, (v) => { flight.whole = v; a.music(Object.assign(m, flight)); });
  let strain = 0;
  slide('tråd', 0, (v) => { strain = v; }); setInterval(() => a.thread(strain), 50);
  slide('sol', 0, (v) => a.sun(v));
  let near = 0; const t0 = performance.now();
  slide('åndedræt', 0, (v) => { near = v; });
  setInterval(() => { if (near || w.breath) { w.breath = near * breath((performance.now() - t0) / 1000); a.ambience(w); } }, 50);

  const paper = group(root, 'Tegn her'), pad = document.createElement('div');
  let tool: InkId | 'wash' | 'eraser' = 'ink', last: { x: number; y: number; t: number } | null = null, speed = 0;
  for (const t of ['ink', 'feather', 'graphite', 'amber', 'glow', 'wash', 'eraser'] as const) button(paper, t, () => { tool = t; });
  pad.style.cssText = 'height:230px;background:#FBF7EC;box-shadow:0 2px 14px #0002;touch-action:none';
  pad.onpointerdown = (e) => { pad.setPointerCapture(e.pointerId); last = { x: e.clientX, y: e.clientY, t: e.timeStamp }; speed = 0; if (tool === 'eraser') a.eraserStart(); else a.penStart(tool === 'wash' ? 'ink' : tool, tool === 'wash'); };
  pad.onpointermove = (e) => {
    if (!last) return;
    const dt = Math.max(1, e.timeStamp - last.t) / 1000;
    speed += (Math.hypot(e.clientX - last.x, e.clientY - last.y) / 60 / dt - speed) * 0.5;
    last = { x: e.clientX, y: e.clientY, t: e.timeStamp };
    a.penMove(speed, e.pointerType === 'pen' ? e.pressure : 0.5);
  };
  pad.onpointerup = pad.onpointercancel = () => { last = null; a.penStop(); };
  paper.append(pad);

  const shots = group(root, 'Lyde'), steps = group(root, 'Fodtrin'), voices = group(root, 'Stemmer');
  for (const s of Object.keys(SHOTS) as OneShot[]) button(shots, s, () => a.play(s, { at: Math.random() }));
  for (const s of Object.keys(STEPS) as Surface[]) for (const mass of [2, 12, 50]) button(steps, `${s} ${mass}`, () => a.footstep(s, mass));
  for (const [n, v] of Object.entries(SAMPLE_VOICES)) for (const mood of MOODS) button(voices, `${n} ${mood}`, () => a.speak(v, mood));
  Object.assign(window, { audioLab: { scene, names: Object.keys(SCENES) }, __ready: true });
};
