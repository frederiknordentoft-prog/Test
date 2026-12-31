import index from '../voice-index.json';
import { lines, type Line } from '../lines';
import { rand } from './util';
import { store } from '../store';

export type { Line };
const spans = index as unknown as Record<string, [number, number]>;

let ctx: AudioContext | null = null;
let out!: GainNode, musicBus!: GainNode, sfxBus!: GainNode, voiceBus!: GainNode;
let noise!: AudioBuffer;
let stale = false;
let voiceBytes: Uint8Array<ArrayBuffer> | null = null, voiceGot = 0, sagt = 0;
let musicBuf: AudioBuffer | null = null;
let musicSrc: AudioBufferSourceNode | null = null;
let musicBytes: ArrayBuffer | null = null, letGo = 0;
let musicWanted = false, musicAt = 0, musicStart = 0;
const decoded = new Map<string, AudioBuffer>();

function build() {
  // 'playback': spillet kan høres, selv om iPad'en står på lydløs. Lydstyrkeknapperne virker som normalt.
  const session = (navigator as any).audioSession;
  if (session) session.type = 'playback';
  ctx = new AudioContext({ latencyHint: 'interactive' });
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -12; comp.ratio.value = 5;
  out = ctx.createGain(); out.connect(comp); comp.connect(ctx.destination);
  const bus = (v: number) => { const g = ctx!.createGain(); g.gain.value = v; g.connect(out); return g; };
  musicBus = bus(0); sfxBus = bus(0.55); voiceBus = bus(1.25);
  noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  musicSrc = null; stale = false;
}

/** Kaldes ved hver slip-berøring: iPadOS åbner kun for lyd fra en rigtig berøring. */
export function unlock() {
  if (!ctx || stale || ctx.state === 'closed') { ctx?.close().catch(() => {}); build(); }
  if (ctx!.state !== 'running') void ctx!.resume();
  if (musicWanted && !musicSrc) startMusic();
}
export const audioState = () => ctx?.state ?? 'none';
/** Til testen: hentet andel af talen, og hvor mange replikker der faktisk er afspillet. */
export const voiceState = () => ({ hentet: voiceBytes ? voiceGot / voiceBytes.length : 0, sagt });
/** Til moduler, der selv planlægger lyd (beats, optagelser). Undefined før første berøring. */
export const audioCtx = () => (ctx && ctx.state !== 'closed' ? ctx : undefined);
export const buses = () => ({ music: musicBus, sfx: sfxBus, voice: voiceBus });
/** Efter brug af mikrofonen: iPadOS kan have ændret lydvejen, så næste berøring bygger en ny. */
export const renewAudio = () => { stale = true; };

document.addEventListener('visibilitychange', () => {
  if (!ctx) return;
  if (document.hidden) {
    stopSource();
    // En kontekst, der har været i baggrunden, kan være stum på iPadOS, selv om den siger "running"
    // (WebKit 291892). Derfor kasseres den, og næste berøring bygger en ny.
    stale = true; stopVoice(); void ctx.suspend();
  } else void ctx.resume().then(() => { if (musicWanted && !musicSrc) startMusic(); });
});

// ---- Musik: kun når der ikke spilles ----
export async function loadMusic(bytes: ArrayBuffer, again = false): Promise<boolean> {
  try {
    // 32 kHz er rigeligt til en iPads højttaler og sparer en fjerdedel af hukommelsen
    const off = new OfflineAudioContext(2, 1, 32000);
    musicBuf = await off.decodeAudioData(bytes.slice(0)); musicBytes = bytes;
  } catch { return false; }
  stopSource(); if (!again) musicAt = 0;
  if (musicWanted) startMusic();
  return true;
}
function stopSource() {
  if (!musicSrc || !ctx) return;
  musicAt = (musicAt + ctx.currentTime - musicStart) % (musicBuf?.duration ?? 1);
  try { musicSrc.stop(); } catch { /* allerede stoppet */ }
  musicSrc = null;
}
/** Udpakket fylder sangen ca. 50 MB. Den slippes, når barnet er i gang et andet sted, og pakkes ud igen på vej hjem. */
function release() { letGo = window.setTimeout(() => { if (!musicWanted && !musicSrc && musicBytes) musicBuf = null; }, 12e3); }
function startMusic() {
  if (!musicBuf && musicBytes) { const b = musicBytes; musicBytes = null; void loadMusic(b, true).then((ok) => { if (!ok) musicBytes = b; }); return; }
  if (!ctx || !musicBuf || ctx.state === 'closed' || !store.music) return;
  musicSrc = ctx.createBufferSource();
  musicSrc.buffer = musicBuf; musicSrc.loop = true;
  musicSrc.connect(musicBus);
  musicStart = ctx.currentTime;
  musicSrc.start(0, musicAt % musicBuf.duration);
  ramp(musicBus, MUSIC, 1.2);
}
const MUSIC = 0.5;
function ramp(n: GainNode, v: number, s: number) {
  const g = n.gain, t = ctx!.currentTime;
  g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(v, t + s);
}
export const music = {
  play() { musicWanted = true; clearTimeout(letGo); if (ctx && !musicSrc) startMusic(); },
  /** Toner ud og husker, hvor i sangen vi var. */
  pause() {
    musicWanted = false; clearTimeout(letGo); release();
    if (!ctx || !musicSrc) return;
    ramp(musicBus, 0, 0.7);
    const s = musicSrc;
    setTimeout(() => { if (musicSrc === s && !musicWanted) stopSource(); }, 750);
  },
  refresh() { if (!store.music) stopSource(); else if (musicWanted && !musicSrc) startMusic(); },
  get playing() { return !!musicSrc; },
};

// ---- Tale ----
/** Talen fylder 21 MB. Hver replik kan siges, så snart netop dens stykke er hentet; de vigtigste ligger først. */
export async function loadVoice(forsoeg = 4): Promise<void> {
  try {
    const r = await fetch('voice.bin'); if (!r.ok || !r.body) throw new Error('voice.bin');
    voiceBytes ??= new Uint8Array(Object.values(spans).reduce((m, [o, l]) => Math.max(m, o + l), 0));
    const rd = r.body.getReader(); let n = 0;
    for (;;) { const { done, value } = await rd.read(); if (done) break; if (n + value.length > voiceBytes.length) break; voiceBytes.set(value, n); n += value.length; voiceGot = Math.max(voiceGot, n); }
    if (voiceGot < voiceBytes.length) throw new Error('talen kom ikke helt med');
  } catch (e) { if (!forsoeg) throw e; await new Promise((r) => setTimeout(r, 3000)); return loadVoice(forsoeg - 1); }
}
/** Lydklippet til en replik, fx når en rap skal lægges i takt. */
export async function clip(k: Line) {
  let b = decoded.get(k);
  if (!b && voiceBytes && ctx && spans[k] && voiceGot >= spans[k][0] + spans[k][1]) {
    const [o, l] = spans[k];
    b = await ctx.decodeAudioData(voiceBytes.slice(o, o + l).buffer);
    decoded.set(k, b);
    if (decoded.size > 90) decoded.delete(decoded.keys().next().value!);
  }
  return b;
}
let voiceSrc: AudioBufferSourceNode | null = null, voiceId = 0;
export let speaking = false;
/** Hvem der taler lige nu: '' = Dryp, ellers 'rim', 'sol', 'drage', 'fe', 'robot' eller 'guli'. */
export let speaker = '';
export const spoken: string[] = [];
export let timeScale = 1;
export const setTimeScale = (v: number) => (timeScale = v);
const sleep = (s: number) => new Promise<void>((r) => setTimeout(r, (s * 1000) / timeScale));

function stopVoice() {
  voiceId++; speaking = false;
  try { voiceSrc?.stop(); } catch { /* stoppet */ }
  voiceSrc = null;
}
/** Siger linjerne efter hinanden. Ny tale afbryder gammel. Løftet resolver altid, også uden lyd. */
export async function say(...keys: Line[]): Promise<void> {
  stopVoice(); keys = keys.filter((k) => k in lines); // en ukendt nøgle må ikke låse talen
  const id = voiceId;
  speaking = true;
  spoken.push(...keys); if (spoken.length > 60) spoken.splice(0, 20);
  if (ctx && musicWanted) ramp(musicBus, MUSIC * 0.28, 0.2);
  for (const k of keys) {
    const who = /^@(\w+) /.exec(lines[k])?.[1] ?? '';
    speaker = who;
    let dur = 0.5 + (lines[k].length - who.length) * 0.062;
    try {
      const b = await Promise.race([clip(k), sleep(1.5).then(() => undefined)]);
      if (id !== voiceId) return;
      if (b && ctx && ctx.state === 'running' && store.voice) {
        voiceSrc = ctx.createBufferSource(); voiceSrc.buffer = b; voiceSrc.playbackRate.value = timeScale;
        voiceSrc.connect(voiceBus); voiceSrc.start(); sagt++;
        dur = b.duration + 0.12;
      }
    } catch { /* tale må aldrig stoppe spillet */ }
    await sleep(dur);
    if (id !== voiceId) return;
  }
  speaking = false; speaker = '';
  if (ctx && musicSrc && musicWanted) ramp(musicBus, MUSIC, 0.6);
}
export const hush = stopVoice;

// ---- Effektlyde (alle syntetiseret) ----
interface ToneOpt { type?: OscillatorType; to?: number; dur?: number; vol?: number; at?: number; attack?: number }
export function tone(f: number, { type = 'sine', to = f, dur = 0.18, vol = 0.4, at = 0, attack = 0.005 }: ToneOpt = {}) {
  if (!ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(sfxBus); o.start(t); o.stop(t + dur + 0.02);
}
export function hiss(f: number, { to = f, dur = 0.2, vol = 0.3, at = 0, q = 1, type = 'bandpass' as BiquadFilterType } = {}) {
  if (!ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime + at, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noise; b.type = type; b.Q.value = q;
  b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.15); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(b).connect(g).connect(sfxBus); s.start(t, rand(0.6)); s.stop(t + dur + 0.02);
}
/** Marimba-agtig tone: grundtone + en kort overtone. */
export function bell(f: number, vol = 0.5, at = 0, dur = 1.1) {
  tone(f, { dur, vol, at }); tone(f * 3.98, { dur: dur * 0.18, vol: vol * 0.28, at }); tone(f * 2, { dur: dur * 0.5, vol: vol * 0.16, at });
}
const C = 523.25, st = (n: number) => C * 2 ** (n / 12);
let lastTick = 0;
export const sfx = {
  // Kælelyde og sjove lyde
  purr() { for (let i = 0; i < 16; i++) tone(i % 2 ? 62 : 74, { type: 'triangle', dur: 0.07, vol: 0.3, at: i * 0.055 }); hiss(260, { dur: 0.9, vol: 0.16, q: 1.4 }); },
  coo() { tone(520, { to: 780, dur: 0.28, vol: 0.2, attack: 0.05 }); tone(760, { to: 620, dur: 0.4, vol: 0.2, at: 0.27, attack: 0.05 }); },
  burp() { for (let i = 0; i < 9; i++) tone(rand(120, 86), { to: 70, type: 'sawtooth', dur: 0.07, vol: 0.2, at: i * 0.05 }); hiss(300, { to: 160, dur: 0.5, vol: 0.3, q: 2 }); },
  prut() { for (let i = 0; i < 8; i++) tone(rand(170, 110) + i * 9, { to: 90, type: 'square', dur: 0.05, vol: 0.09, at: i * 0.045 }); },
  sizzle() { hiss(4200, { to: 6200, dur: 0.9, vol: 0.16, q: 0.6 }); for (let i = 0; i < 6; i++) hiss(rand(6000, 3000), { dur: 0.03, vol: 0.16, at: rand(0.8) }); },
  chop() { hiss(2400, { dur: 0.04, vol: 0.4, q: 2 }); tone(260, { to: 140, dur: 0.06, vol: 0.4 }); },
  plop() { tone(300, { to: 900, dur: 0.09, vol: 0.34 }); },
  tweet() { for (const at of [0, 0.12, 0.3]) tone(rand(2300, 1900), { to: 2900, dur: 0.08, vol: 0.12, at }); },
  buzz() { for (let i = 0; i < 6; i++) tone(210 + (i % 2) * 26, { type: 'sawtooth', dur: 0.09, vol: 0.06, at: i * 0.08 }); },
  squeak() { tone(1500, { to: 2200, dur: 0.07, vol: 0.16 }); tone(1700, { to: 2400, dur: 0.08, vol: 0.16, at: 0.1 }); },
  creak() { tone(190, { to: 340, type: 'sawtooth', dur: 0.32, vol: 0.05 }); },
  ding() { bell(1318, 0.3, 0, 0.9); }, dingdong() { bell(880, 0.4, 0, 1); bell(698, 0.4, 0.36, 1.2); },
  cuckoo() { for (const at of [0, 0.8]) { tone(740, { dur: 0.26, vol: 0.26, at, attack: 0.03 }); tone(587, { dur: 0.36, vol: 0.26, at: at + 0.3, attack: 0.03 }); } },
  zap() { tone(1800, { to: 220, type: 'square', dur: 0.2, vol: 0.07 }); hiss(5000, { to: 1200, dur: 0.18, vol: 0.12 }); },
  slide(up = true) { tone(up ? 300 : 900, { to: up ? 1100 : 260, dur: 0.38, vol: 0.2 }); },
  tap() { tone(rand(620, 540), { to: 880, dur: 0.09, vol: 0.3 }); },
  pick() { tone(330, { to: 620, dur: 0.11, vol: 0.3 }); hiss(2600, { dur: 0.05, vol: 0.08 }); },
  tick() { const n = performance.now(); if (n - lastTick < 90) return; lastTick = n; tone(1150, { dur: 0.05, vol: 0.13 }); },
  /** Tingen lander det rigtige sted. */
  snap() { tone(180, { to: 90, dur: 0.12, vol: 0.5 }); hiss(1500, { dur: 0.05, vol: 0.2 }); },
  /** Rigtigt: altid samme lyse, stigende treklang, så barnet lærer lyden at kende. */
  yes(step = 0) { [0, 4, 7, 12].forEach((n, i) => bell(st(n + step), 0.34, i * 0.075, 0.8)); },
  /** Ikke rigtigt: blød, neutral "bo-ing". Aldrig en fejllyd. */
  no() { tone(300, { to: 215, dur: 0.17, vol: 0.28, type: 'triangle' }); tone(250, { to: 190, dur: 0.2, vol: 0.22, at: 0.13, type: 'triangle' }); },
  fanfare() { [[0, 0], [0, 0.13], [0, 0.26], [4, 0.39], [7, 0.56], [4, 0.73], [7, 0.86], [12, 1.02]].forEach(([n, at]) => { bell(st(n), 0.32, at, 0.7); tone(st(n - 12), { type: 'triangle', dur: 0.3, vol: 0.16, at }); }); },
  munch() { for (let i = 0; i < 4; i++) { hiss(900 + i * 120, { dur: 0.08, vol: 0.5, at: i * 0.14, q: 2 }); tone(150, { to: 95, dur: 0.07, vol: 0.3, at: i * 0.14 }); } },
  gulp() { tone(210, { to: 520, dur: 0.14, vol: 0.35 }); },
  boing() { tone(170, { to: 430, dur: 0.24, vol: 0.32, type: 'triangle' }); },
  giggle() { for (let i = 0; i < 5; i++) tone(rand(860, 720), { to: 1050, dur: 0.07, vol: 0.18, at: i * 0.085 }); },
  toot() { for (const at of [0, 0.32]) for (const f of [392, 494, 587]) tone(f, { type: 'triangle', dur: at ? 0.55 : 0.22, vol: 0.16, at, attack: 0.03 }); },
  chug() { hiss(420, { dur: 0.1, vol: 0.35, q: 0.8 }); },
  blow() { hiss(700, { to: 1900, dur: 0.45, vol: 0.5, q: 0.7 }); },
  whoosh() { hiss(350, { to: 2200, dur: 0.35, vol: 0.22, q: 0.9 }); },
  splash() { hiss(1700, { to: 500, dur: 0.35, vol: 0.45, q: 0.6 }); tone(500, { to: 190, dur: 0.16, vol: 0.2 }); },
  grow() { [0, 2, 4, 7, 9, 12, 16].forEach((n, i) => bell(st(n + 5), 0.2, i * 0.07, 0.6)); },
  count(n: number) { bell(st([0, 2, 4, 5, 7][n - 1] ?? 9), 0.45); },
  strike() { hiss(3000, { to: 6500, dur: 0.22, vol: 0.16 }); },
  night() { [12, 7, 4, 0].forEach((n, i) => bell(st(n - 5), 0.24, i * 0.34, 1.6)); },
  moo() { tone(150, { to: 118, type: 'sawtooth', dur: 0.75, vol: 0.13, attack: 0.09 }); tone(300, { to: 236, dur: 0.7, vol: 0.12, attack: 0.09 }); },
  oink() { for (const at of [0, 0.19]) { tone(210, { to: 330, type: 'sawtooth', dur: 0.12, vol: 0.12, at }); hiss(800, { dur: 0.1, vol: 0.2, at, q: 4 }); } },
  baa() { for (let i = 0; i < 8; i++) tone(i % 2 ? 400 : 445, { type: 'sawtooth', dur: 0.075, vol: 0.1, at: i * 0.062 }); },
  crow() { [[520, 0], [700, 0.14], [880, 0.28], [640, 0.62]].forEach(([f, at], i) => tone(f, { to: i === 3 ? 380 : f * 1.12, type: 'sawtooth', dur: i > 1 ? 0.34 : 0.12, vol: 0.1, at })); },
  woof() { for (const at of [0, 0.2]) { tone(330, { to: 150, type: 'sawtooth', dur: 0.1, vol: 0.18, at }); hiss(700, { dur: 0.08, vol: 0.25, at }); } },
  hoot() { for (const [at, d] of [[0, 0.18], [0.26, 0.42]]) tone(392, { to: 350, dur: d, vol: 0.34, at, attack: 0.04 }); },
  neigh() { for (let i = 0; i < 9; i++) tone(880 - i * 46 + (i % 2) * 130, { to: 760 - i * 46, type: 'triangle', dur: 0.09, vol: 0.2, at: i * 0.062 }); hiss(1400, { to: 700, dur: 0.5, vol: 0.12, at: 0.2 }); },
  clop() { for (const at of [0, 0.13, 0.32, 0.45]) { tone(720, { to: 380, dur: 0.05, vol: 0.28, at }); hiss(1900, { dur: 0.03, vol: 0.12, at, q: 3 }); } },
  meow() { tone(560, { to: 880, type: 'triangle', dur: 0.16, vol: 0.24 }); tone(880, { to: 460, type: 'triangle', dur: 0.34, vol: 0.24, at: 0.14 }); },
  magic() { [0, 4, 7, 11, 14, 19, 23].forEach((n, i) => bell(st(n + 7), 0.13, i * 0.055, 0.9)); hiss(5200, { to: 9000, dur: 0.6, vol: 0.05 }); },
  ice() { [24, 19, 26, 21].forEach((n, i) => bell(st(n), 0.12, i * 0.05, 0.5)); },
  pop() { tone(420, { to: 980, dur: 0.07, vol: 0.4 }); hiss(2600, { dur: 0.05, vol: 0.2 }); },
  quack() { for (const at of [0, 0.2]) tone(420, { to: 250, type: 'sawtooth', dur: 0.12, vol: 0.12, at }); },
};
