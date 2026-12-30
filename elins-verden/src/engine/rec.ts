import type { Sound } from '../store';
import { store } from '../store';
import { audioCtx, buses, renewAudio, unlock } from './audio';
import { clamp } from './util';

const MAX = 90, RATE = 24000;
const session = () => (navigator as unknown as { audioSession?: { type: string } }).audioSession;

let stream: MediaStream | null = null, ctx: AudioContext | null = null;
let src: MediaStreamAudioSourceNode | null = null, tap: AudioNode | null = null;
let chunks: [number, Float32Array][] = [], from = -1, until = 0, lvl = 0, opening: Promise<boolean> | null = null;
const ready = new WeakSet<AudioContext>();

function take(frame: number, x: Float32Array) {
  let p = 0; for (let i = 0; i < x.length; i += 4) { const a = Math.abs(x[i]); if (a > p) p = a; }
  lvl = Math.max(p, lvl * 0.86);
  if (from >= 0 && frame + x.length > from && frame < until) chunks.push([frame, x]);
}
/** Kobler mikrofonen på lydmotoren. Worklet først; ScriptProcessor er kun til iPads, hvor modulet ikke vil. */
async function wire(c: AudioContext, s: MediaStream) {
  src = c.createMediaStreamSource(s);
  const mute = c.createGain(); mute.gain.value = 0; mute.connect(c.destination);
  try {
    if (!ready.has(c)) { await c.audioWorklet.addModule('optager.js'); ready.add(c); }
    const n = new AudioWorkletNode(c, 'optager', { numberOfInputs: 1, numberOfOutputs: 1, channelCount: 1, channelCountMode: 'explicit' });
    n.port.onmessage = (e) => take(e.data[0], e.data[1]);
    tap = n;
  } catch {
    const n = c.createScriptProcessor(1024, 1, 1);
    n.onaudioprocess = (e) => take(Math.round(e.playbackTime * c.sampleRate) - 2048, e.inputBuffer.getChannelData(0).slice());
    tap = n;
  }
  src.connect(tap); tap.connect(mute); ctx = c;
}
function unwire() { try { src?.disconnect(); tap?.disconnect(); } catch { /* konteksten er væk */ } if (tap instanceof AudioWorkletNode) tap.port.onmessage = null; src = tap = ctx = null; }
function drop() { unwire(); stream?.getTracks().forEach((t) => t.stop()); stream = null; lvl = 0; }
const live = () => !!stream?.getAudioTracks().some((t) => t.readyState === 'live');
/** Tiden fra lyden forlader højttaleren, til den kommer ind igen. Barnet rapper til det, det hører, så optagelsen rykkes tilsvarende. */
function lag(c: AudioContext) {
  const out = (c as { outputLatency?: number }).outputLatency || c.baseLatency || 0.02, mic = (stream?.getAudioTracks()[0]?.getSettings() as { latency?: number })?.latency ?? 0.02;
  return clamp(out + mic, 0, 0.25);
}
async function ask(): Promise<boolean> {
  // Alt før første await sker inde i berøringen. Ellers siger iPadOS nej uden at spørge.
  unlock();
  const s = session(); if (s) s.type = 'play-and-record';
  let late = false;
  const want = navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
  void want.then((m) => { if (late) m.getTracks().forEach((t) => t.stop()); }).catch(() => {});
  try {
    const got = await Promise.race([want, new Promise<null>((r) => setTimeout(() => r(null), 30000))]);
    if (!got) { late = true; throw 0; }
    stream = got;
    const c = audioCtx(); if (!c) throw 0;
    // iPadOS sætter lyden på pause, mens den skifter til mikrofon
    if (c.state !== 'running') await Promise.race([c.resume(), new Promise((r) => setTimeout(r, 1200))]);
    await wire(c, got);
    return true;
  } catch { drop(); if (s) s.type = 'playback'; return false; }
}
document.addEventListener('visibilitychange', () => { if (document.hidden && stream) { until = Math.min(until, ctx ? Math.round(ctx.currentTime * ctx.sampleRate) : 0); drop(); } });

/** Mikrofon. Lyden bliver på iPad'en. */
export const recorder = {
  /** Beder om mikrofonen. SKAL kaldes direkte fra en berøring (onTap). false = nej tak eller findes ikke. */
  async open(): Promise<boolean> {
    if (!store.mic || !navigator.mediaDevices?.getUserMedia) return false;
    if (opening) return opening;
    if (live()) {
      stream!.getAudioTracks().forEach((t) => (t.enabled = true));
      const c = audioCtx();
      if (c && c === ctx) return true;
      if (c) try { unwire(); await wire(c, stream!); return true; } catch { /* spørg forfra */ }
    }
    drop();
    opening = ask(); const ok = await opening; opening = null;
    return ok;
  },
  /** Starter optagelsen. Returnerer AudioContext-tiden for første sample. */
  start(): number {
    const c = ctx ?? audioCtx(); if (!c) return 0;
    const t = c.currentTime; chunks = [];
    from = Math.round((t + (ctx ? lag(c) : 0)) * c.sampleRate); until = from + MAX * c.sampleRate; t0 = t; rate = c.sampleRate;
    return t;
  },
  stop(): Sound | null {
    if (from < 0) return null;
    const c = audioCtx(), f0 = from, end = Math.min(until, c && c.sampleRate === rate && c.currentTime > t0 ? f0 + Math.round((c.currentTime - t0) * rate) : until);
    from = -1; const got = chunks; chunks = [];
    if (!got.length) return null;
    const last = got[got.length - 1], n = Math.min(MAX * rate, Math.max(end, Math.min(until, last[0] + last[1].length)) - f0);
    // Efter sample-nummer, ikke efter ankomst: en tabt klump giver et lille hul og ikke en rap, der skrider
    const x = new Float32Array(Math.max(1, n));
    for (const [f, b] of got) { const o = f - f0; if (o >= 0 && o + b.length <= n) x.set(b, o); else for (let i = 0; i < b.length; i++) if (o + i >= 0 && o + i < n) x[o + i] = b[i]; }
    return polish(x, rate);
  },
  /** 0–1, til en levende måler. */
  level(): number { return clamp(Math.pow(lvl, 0.6) * 1.25); },
  /** Slipper mikrofonen og gør lyden klar igen. Kald den altid, når scenen forlades. */
  close() {
    from = -1; chunks = [];
    if (!stream) return;
    drop();
    const s = session(); if (s) s.type = 'playback';
    renewAudio();
  },
  get live() { return live(); },
  /** Er der overhovedet nogen lyd i optagelsen? */
  heard(s: Sound) { const x = new Int16Array(s.pcm); let p = 0; for (let i = 0; i < x.length; i += 3) p = Math.max(p, Math.abs(x[i])); return p > 900; },
};
let t0 = 0, rate = 48000;

/** Nedsampling, rumlen væk, blød støjport og en lydstyrke, der passer til beatet. Starten røres ikke, for takten skal passe. */
function polish(x: Float32Array, sr: number): Sound {
  const k = Math.max(1, Math.round(sr / RATE)), r = sr / k, n = Math.floor(x.length / k), y = new Float32Array(n);
  if (k === 1) y.set(x); else {
    const M = 8 * k, h = Array.from({ length: 2 * M + 1 }, (_, i) => { const t = i - M, w = 0.5 + 0.5 * Math.cos((Math.PI * t) / (M + 1)), c = 0.9 / k; return w * (t ? Math.sin(Math.PI * c * t) / (Math.PI * t) : c); }), sum = h.reduce((a, b) => a + b);
    for (let i = 0; i < n; i++) { let s = 0; const o = i * k - M; for (let j = 0; j <= 2 * M; j++) { const q = o + j; if (q >= 0 && q < x.length) s += x[q] * h[j]; } y[i] = s / sum; }
  }
  const a = Math.exp((-2 * Math.PI * 95) / r); let px = 0, py = 0;
  for (let i = 0; i < n; i++) { const v = y[i]; py = a * (py + v - px); px = v; y[i] = py; }
  const F = Math.round(r * 0.02), m = Math.ceil(n / F), rms = new Float32Array(m), pk = new Float32Array(m);
  for (let j = 0; j < m; j++) { let s = 0, p = 0; const e = Math.min(n, (j + 1) * F); for (let i = j * F; i < e; i++) { s += y[i] * y[i]; p = Math.max(p, Math.abs(y[i])); } rms[j] = Math.sqrt(s / F); pk[j] = p; }
  const q = (b: Float32Array, f: number) => [...b].sort((u, v) => u - v)[Math.min(m - 1, Math.floor(m * f))] ?? 0;
  const gate = Math.min(q(rms, 0.15) * 2.2, q(rms, 0.95) * 0.16), top = q(pk, 0.985), gain = top > 0.004 ? Math.min(14, 0.8 / top) : 1;
  const pcm = new Int16Array(n); let g = 1, hold = 0;
  for (let i = 0; i < n; i++) {
    const j = Math.floor(i / F);
    if (i % F === 0) hold = Math.max(rms[j], rms[j + 1] ?? 0) > gate ? 8 : hold - 1;
    g += ((hold > 0 ? 1 : 0.1) - g) * (hold > 0 ? 0.02 : 0.0012);
    const fade = Math.min(1, i / (r * 0.004), (n - i) / (r * 0.03)), v = y[i] * g * gain * fade;
    pcm[i] = Math.round((Math.abs(v) < 0.7 ? v : Math.sign(v) * (0.7 + 0.28 * Math.tanh((Math.abs(v) - 0.7) / 0.28))) * 32767);
  }
  return { pcm: pcm.buffer, rate: r };
}

/** Strækker lyden r gange uden at ændre tonehøjden (WSOLA). Afspillet r gange hurtigere er tempoet det samme, men stemmen en anden. */
function stretch(x: Float32Array, r: number): Float32Array {
  const N = 960, H = N / 2, S = 260, out = new Float32Array(Math.ceil(x.length * r) + N), win = Float32Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * (i + 0.5)) / N));
  let prev = 0;
  const like = (a: number, b: number, step: number) => { let c = 0, e = 1e-6; for (let i = 0; i < H; i += step) { const v = x[b + i] ?? 0; c += (x[a + i] ?? 0) * v; e += v * v; } return c / Math.sqrt(e); };
  for (let k = 0; k * H < out.length - N; k++) {
    const want = Math.round((k * H) / r); let at = want;
    if (k) {
      const next = prev + H; let best = -Infinity;
      for (let d = -S; d <= S; d += 5) { const p = want + d; if (p < 0) continue; const v = like(next, p, 5); if (v > best) { best = v; at = p; } }
      const mid = at; for (let d = -4; d <= 4; d++) { const p = mid + d; if (p < 0) continue; const v = like(next, p, 2); if (v > best) { best = v; at = p; } }
    }
    for (let i = 0, o = k * H; i < N; i++) out[o + i] += (x[at + i] ?? 0) * (k ? win[i] : i < H ? 1 : win[i]);
    prev = at;
  }
  return out;
}
const cache = new WeakMap<ArrayBuffer, Map<number, Float32Array>>();
function pitched(s: Sound, r: number) {
  let m = cache.get(s.pcm); if (!m) cache.set(s.pcm, (m = new Map()));
  let v = m.get(r);
  if (!v) { if (r === 1) v = Float32Array.from(new Int16Array(s.pcm), (q) => q / 32768); else v = stretch(pitched(s, 1), r); m.set(r, v); }
  return v;
}
/** Sæt afstanden mellem ekkoerne (sekunder), så de falder i takt med et beat. */
export const echo = { time: 0.33 };
export const FX = ['ren', 'mus', 'kaempe', 'robot', 'ekko', 'kor'] as const;
export type FxId = (typeof FX)[number];
/** Regner stemmerne ud på forhånd, så et skift til mus eller kæmpe sker med det samme. */
export const warm = (s: Sound, f: FxId) => { for (const [r] of VOICES[f] ?? []) pitched(s, r); };
// [tonehøjde, styrke, forsinkelse, side]
const VOICES: Partial<Record<FxId, [number, number, number, number][]>> = { mus: [[1.58, 1, 0, 0]], kaempe: [[0.64, 1.25, 0, 0]], kor: [[1, 0.75, 0, 0], [1.26, 0.45, 0.018, -0.7], [0.75, 0.5, 0.031, 0.7], [1.012, 0.45, 0.045, 0.3]] };

/** Afspiller en optagelse. at = AudioContext-tid (gerne i fortiden: så hoppes der ind midt i). Returnerer en stopfunktion. */
export function playSound(s: Sound, fx = 'ren', at?: number): { stop(): void; dur: number } {
  const dur = s.pcm.byteLength / 2 / s.rate, c = audioCtx();
  if (!c || dur < 0.02) return { stop() {}, dur };
  const parts = (VOICES[fx as FxId] ?? [[1, 1, 0, 0]]).map((v) => [...v, pitched(s, v[0])] as const);
  const now = c.currentTime, t = at ?? now + 0.02, out = c.createGain(), mixIn = c.createGain(); out.gain.value = 0.85;
  const nodes: AudioNode[] = [out, mixIn], srcs: AudioScheduledSourceNode[] = [], keep = <T extends AudioNode>(n: T) => { nodes.push(n); return n; };
  if (fx === 'robot') {
    const ring = keep(c.createGain()), osc = c.createOscillator(), dry = keep(c.createGain()), d = keep(c.createDelay(0.1)), fb = keep(c.createGain());
    ring.gain.value = 0; osc.type = 'square'; osc.frequency.value = 62; osc.connect(ring.gain); osc.start(); srcs.push(osc);
    dry.gain.value = 0.35; d.delayTime.value = 0.0085; fb.gain.value = 0.55;
    mixIn.connect(ring); mixIn.connect(dry); ring.connect(d); dry.connect(d); d.connect(fb).connect(d); d.connect(out); ring.connect(out); out.gain.value = 0.8;
  } else if (fx === 'ekko') {
    const d = keep(c.createDelay(1.5)), fb = keep(c.createGain()), lp = keep(c.createBiquadFilter());
    d.delayTime.value = echo.time; fb.gain.value = 0.46; lp.frequency.value = 2600;
    mixIn.connect(out); mixIn.connect(d); d.connect(lp).connect(fb).connect(d); fb.connect(out);
  } else if (fx === 'kaempe') {
    const low = keep(c.createBiquadFilter()); low.type = 'lowshelf'; low.frequency.value = 260; low.gain.value = 5; mixIn.connect(low).connect(out);
  } else if (fx === 'mus') {
    const hi = keep(c.createBiquadFilter()); hi.type = 'highpass'; hi.frequency.value = 260; mixIn.connect(hi).connect(out);
  } else mixIn.connect(out);
  out.connect(buses().voice);
  for (const [r, vol, late, pan, x] of parts) {
    const b = c.createBuffer(1, x.length, s.rate), n = c.createBufferSource(), g = keep(c.createGain()), start = t + late, skip = Math.max(0, now + 0.005 - start);
    b.copyToChannel(x as Float32Array<ArrayBuffer>, 0); n.buffer = b; n.playbackRate.value = r; g.gain.value = vol; n.connect(g);
    if (pan && c.createStereoPanner) { const p = keep(c.createStereoPanner()); p.pan.value = pan; g.connect(p).connect(mixIn); } else g.connect(mixIn);
    if (skip >= dur) continue;
    n.start(Math.max(start, now), skip * r, (dur - skip) * r); srcs.push(n);
  }
  let off = false;
  const stop = (tail = 0.05) => {
    if (off) return; off = true; const q = c.currentTime;
    out.gain.setTargetAtTime(0, q, tail / 4); for (const n of srcs) try { n.stop(q + tail); } catch { /* aldrig startet */ }
    setTimeout(() => nodes.forEach((n) => n.disconnect()), tail * 1000 + 100);
  };
  // Ekkoet får lov at klinge ud, før der ryddes op
  const lastSrc = srcs[srcs.length - 1]; if (lastSrc) lastSrc.onended = () => { if (!off) setTimeout(() => stop(), 2500); };
  return { stop: () => stop(), dur };
}
