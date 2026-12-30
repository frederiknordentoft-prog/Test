import hits from './rap-hits.json';
import { clamp } from '../engine/util';

/** Rapscenens lydmaskine: trommer, bas og melodi lavet af rene svingninger, lagt på AudioContext-uret. */
export type Part = 'intro' | 'vers' | 'hook' | 'slut' | 'stille';
export interface Beat { id: 'boombap' | 'disko' | 'pony' | 'is'; bpm: number; /** Hvor sent de ulige 16.-dele kommer (andel af en 16.-del). */ swing: number; color: string; echo: number; step: (k: Kit, bar: number, s: number, t: number, p: Part) => void }

const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
const noises = new WeakMap<BaseAudioContext, AudioBuffer>(), rooms = new WeakMap<BaseAudioContext, AudioBuffer>();
function noiseOf(c: BaseAudioContext) {
  let b = noises.get(c); if (b) return b;
  b = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  noises.set(c, b); return b;
}
function roomOf(c: BaseAudioContext) {
  let b = rooms.get(c); if (b) return b;
  const n = Math.round(c.sampleRate * 0.9); b = c.createBuffer(2, n, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let lp = 0; for (let i = 0; i < n; i++) { const q = i / n; lp += (Math.random() * 2 - 1 - lp) * (0.75 - q * 0.6); d[i] = lp * (1 - q) ** 3.2; } }
  rooms.set(c, b); return b;
}

/** Instrumenterne. Alle tider er AudioContext-tider. */
export class Kit {
  drums: GainNode; keys: GainNode; wet: GainNode; echo: GainNode; private noise: AudioBuffer;
  constructor(public c: BaseAudioContext, public out: AudioNode, public s16 = 0.17, echo = 0) {
    const g = (v: number, to: AudioNode) => { const n = c.createGain(); n.gain.value = v; n.connect(to); return n; };
    this.noise = noiseOf(c); this.drums = g(1, out); this.keys = g(1, out);
    const room = c.createConvolver(); room.buffer = roomOf(c); room.connect(out); this.wet = g(0.5, room);
    const d = c.createDelay(1), fb = g(0.36, d), lp = c.createBiquadFilter(); lp.frequency.value = 3200; d.delayTime.value = s16 * 3; d.connect(lp).connect(fb); lp.connect(this.keys); this.echo = g(echo, d);
  }
  /** Tangenterne viger et øjeblik for stortrommen, så den kan mærkes i en lille højttaler. */
  pump(t: number, depth = 0.45, len = 0.2) { const g = this.keys.gain; g.setValueAtTime(depth, t); g.linearRampToValueAtTime(1, t + len); }
  env(t: number, v: number, a: number, d: number, to: AudioNode, wet = 0) {
    const g = this.c.createGain(), e = g.gain; e.setValueAtTime(0, t); e.linearRampToValueAtTime(v, t + a); e.setTargetAtTime(0, t + a, d / 4.2); g.connect(to);
    if (wet) { const w = this.c.createGain(); w.gain.value = wet; g.connect(w).connect(this.wet); }
    return g;
  }
  osc(type: OscillatorType, f: number, t: number, len: number, to: AudioNode, bend?: [number, number], cents = 0) {
    const o = this.c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (bend) o.frequency.exponentialRampToValueAtTime(bend[0], t + bend[1]); o.detune.value = cents;
    o.connect(to); o.start(t); o.stop(t + len); return o;
  }
  hiss(t: number, len: number, type: BiquadFilterType, f: number, q: number, to: AudioNode, bend?: [number, number]) {
    const s = this.c.createBufferSource(), b = this.c.createBiquadFilter(); s.buffer = this.noise; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); if (bend) b.frequency.exponentialRampToValueAtTime(bend[0], t + bend[1]); b.Q.value = q;
    s.connect(b).connect(to); s.start(t, Math.random() * 0.8); s.stop(t + len); return b;
  }
  pan(p: number, to: AudioNode) { if (!this.c.createStereoPanner) return to; const n = this.c.createStereoPanner(); n.pan.value = p; n.connect(to); return n; }

  kick(t: number, v = 1, long = 0.3) {
    this.osc('sine', 165, t, long + 0.1, this.env(t, 0.78 * v, 0.002, long, this.drums), [50, 0.075]);
    this.osc('triangle', 320, t, 0.05, this.env(t, 0.5 * v, 0.001, 0.04, this.drums), [90, 0.03]);   // anslaget, som en iPad kan gengive
    this.pump(t);
  }
  snare(t: number, v = 1) {
    this.hiss(t, 0.26, 'highpass', 1500, 0.6, this.env(t, 0.6 * v, 0.0015, 0.2, this.drums, 0.5));
    this.osc('triangle', 230, t, 0.14, this.env(t, 0.42 * v, 0.0015, 0.1, this.drums), [172, 0.05]);
  }
  clap(t: number, v = 1, to: AudioNode = this.drums) {
    for (const [d, a, l] of [[0, 0.55, 0.012], [0.011, 0.6, 0.012], [0.023, 0.75, 0.15]]) this.hiss(t + d, l + 0.08, 'bandpass', 1350, 0.9, this.env(t + d, 1.5 * a * v, 0.001, l, to, 0.4));
  }
  snap(t: number, v = 1) { this.hiss(t, 0.1, 'bandpass', 2500, 2.6, this.env(t, 1.7 * v, 0.001, 0.06, this.drums, 0.9)); this.osc('sine', 1250, t, 0.05, this.env(t, 0.16 * v, 0.001, 0.025, this.drums, 0.4)); }
  hat(t: number, v = 1, open = false, pan = 0.18) { this.hiss(t, open ? 0.3 : 0.08, 'highpass', open ? 7200 : 8200, 0.8, this.env(t, 0.62 * v, 0.001, open ? 0.22 : 0.05, this.pan(pan, this.drums))); }
  hoof(t: number, v = 1, high = false) {
    const p = this.pan(high ? 0.3 : -0.3, this.drums), f = high ? 980 : 700;
    this.osc('sine', f, t, 0.09, this.env(t, 0.85 * v, 0.001, 0.055, p, 0.35), [f * 0.55, 0.05]); this.hiss(t, 0.04, 'bandpass', f * 2.6, 3, this.env(t, 0.9 * v, 0.001, 0.02, p));
  }
  bass(t: number, m: number, len: number, v = 1, bright = 520) {
    const f = this.c.createBiquadFilter(), e = this.c.createGain(); f.Q.value = 3; f.frequency.setValueAtTime(bright, t); f.frequency.setTargetAtTime(bright * 0.4, t, 0.09);
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.34 * v, t + 0.006); e.gain.setValueAtTime(0.34 * v, t + Math.max(0.01, len - 0.04)); e.gain.linearRampToValueAtTime(0, t + len); f.connect(e).connect(this.keys);
    this.osc('sawtooth', hz(m), t, len + 0.02, f); this.osc('sine', hz(m), t, len + 0.02, e);
  }
  /** Elpiano: varm grundtone og et lille klokkeanslag. */
  ep(t: number, ms: number[], len: number, v = 1) {
    ms.forEach((m, i) => { const p = this.pan((i / (ms.length - 1 || 1) - 0.5) * 0.7, this.keys), d = i * 0.006;
      this.osc('sine', hz(m), t + d, len + 0.3, this.env(t + d, 0.22 * v, 0.004, len, p, 0.25)); this.osc('triangle', hz(m), t + d, len + 0.3, this.env(t + d, 0.13 * v, 0.004, len * 0.7, p)); this.osc('sine', hz(m) * 4, t + d, 0.2, this.env(t + d, 0.05 * v, 0.001, 0.12, p)); });
  }
  pluck(t: number, m: number, v = 1, len = 0.22, pan = 0) {
    const f = this.c.createBiquadFilter(); f.frequency.setValueAtTime(3800, t); f.frequency.setTargetAtTime(700, t, 0.05); f.connect(this.env(t, 0.5 * v, 0.002, len, this.pan(pan, this.keys), 0.3));
    this.osc('sawtooth', hz(m), t, len + 0.1, f); this.osc('triangle', hz(m), t, len + 0.1, f, undefined, 6);
  }
  bell(t: number, m: number, v = 1, len = 0.9, pan = 0) {
    const p = this.pan(pan, this.keys), f = hz(m);
    for (const [r, a, d] of [[1, 0.3, 1], [2.76, 0.085, 0.45], [5.4, 0.045, 0.2]]) { const e = this.env(t, a * v, 0.001, len * d, p, 0.6); this.osc('sine', f * r, t, len * d + 0.2, e); if (r === 1) e.connect(this.echo); }
  }
  strings(t: number, ms: number[], len: number, v = 1, a = 0.015, cut = 2600) {
    const f = this.c.createBiquadFilter(), e = this.c.createGain(); f.frequency.value = cut; f.Q.value = 0.4;
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.08 * v, t + a); e.gain.setValueAtTime(0.08 * v, t + Math.max(a + 0.01, len - 0.05)); e.gain.linearRampToValueAtTime(0, t + len + 0.06);
    f.connect(e); e.connect(this.keys); const w = this.c.createGain(); w.gain.value = 0.5; e.connect(w).connect(this.wet);
    for (const m of ms) for (const c of [-9, 8]) this.osc('sawtooth', hz(m), t, len + 0.08, f, undefined, c);
  }
  whistle(t: number, m: number, len: number, v = 1) { const e = this.env(t, 0.2 * v, 0.03, len * 1.6, this.keys, 0.5), o = this.osc('sine', hz(m) * 0.97, t, len + 0.25, e, [hz(m), 0.05]); const l = this.c.createOscillator(), g = this.c.createGain(); l.frequency.value = 5.6; g.gain.value = 9; l.connect(g).connect(o.detune); l.start(t); l.stop(t + len + 0.25); }

  // ---- Stemmer og DJ-lyde ----
  /** En lille råbestemme: savtak gennem to formanter. 'hey', 'yeah' og 'wow' er bare forskellige veje mellem vokaler. */
  shout(t: number, kind: 'hey' | 'yeah' | 'wow', v = 1, f0 = 230) {
    const V = { hey: [[640, 1900, 0], [560, 2050, 0.09], [330, 2450, 0.26]], yeah: [[300, 2350, 0], [620, 1900, 0.08], [780, 1350, 0.34]], wow: [[320, 700, 0], [780, 1250, 0.14], [340, 760, 0.38]] }[kind], len = V[2][2] + 0.1;
    const e = this.env(t, 0.5 * v, 0.02, len * 1.5, this.drums, 0.55), src = this.c.createGain(); src.gain.value = 0.6;
    for (const [i, q, a] of [[0, 5, 1], [1, 9, 0.55]]) { const b = this.c.createBiquadFilter(), g = this.c.createGain(); b.type = 'bandpass'; b.Q.value = q; g.gain.value = a * 2.2; b.frequency.setValueAtTime(V[0][i], t); b.frequency.linearRampToValueAtTime(V[1][i], t + V[1][2]); b.frequency.linearRampToValueAtTime(V[2][i], t + V[2][2]); src.connect(b).connect(g).connect(e); }
    const o = this.osc('sawtooth', f0 * 0.92, t, len + 0.3, src, [f0 * 1.12, 0.09]); o.frequency.exponentialRampToValueAtTime(f0 * 0.8, t + len + 0.2);
    if (kind === 'hey') this.hiss(t, 0.07, 'bandpass', 1500, 0.8, this.env(t, 0.18 * v, 0.004, 0.05, this.drums));
  }
  crowd(t: number, kind: 'hey' | 'yeah' | 'wow' = 'hey', v = 1) { for (const [f, d] of [[205, 0], [262, 0.012], [318, 0.024], [390, 0.008]]) this.shout(t + d, kind, 0.3 * v, f * (0.97 + Math.random() * 0.06)); }
  cheer(t: number, len = 2.2, v = 1) {
    const g = this.c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.2 * v, t + 0.25); g.gain.setTargetAtTime(0, t + len * 0.55, len * 0.18); g.connect(this.drums);
    this.hiss(t, len + 0.6, 'bandpass', 900, 0.5, g, [1700, 0.5]); this.hiss(t, len + 0.6, 'bandpass', 2600, 0.7, g);
    for (let i = 0; i < 5; i++) this.shout(t + 0.05 + Math.random() * len * 0.5, i % 2 ? 'wow' : 'yeah', 0.22 * v, 230 + Math.random() * 230);
    for (let i = 0; i < 16; i++) this.hiss(t + Math.random() * len * 0.8, 0.05, 'bandpass', 1100 + Math.random() * 900, 1.2, this.env(t + Math.random() * len * 0.8, 0.12 * v, 0.001, 0.03, this.drums));
  }
  scratch(t: number, v = 1) {
    const s = this.s16, e = this.c.createGain(), g = e.gain, b = this.c.createBiquadFilter(); b.type = 'bandpass'; b.Q.value = 3.2; b.connect(e).connect(this.drums);
    g.setValueAtTime(0, t); const o = this.osc('sawtooth', 120, t, s * 2.1, b), n = this.hiss(t, s * 2.1, 'bandpass', 1500, 1, b);
    // frem, tilbage, frem: tre strøg på pladen
    [[0, 0.42, 300, 2600], [0.5, 0.4, 2100, 420], [1, 0.9, 260, 3200]].forEach(([at, l, a, z]) => { const q = t + at * s, d = l * s; g.setValueAtTime(0.0001, q); g.linearRampToValueAtTime(0.85 * v, q + d * 0.25); g.linearRampToValueAtTime(0.0001, q + d); for (const f of [b.frequency, n.frequency]) { f.setValueAtTime(a, q); f.exponentialRampToValueAtTime(z, q + d); } o.frequency.setValueAtTime(a / 4, q); o.frequency.exponentialRampToValueAtTime(z / 5, q + d); });
  }
  cow(t: number, v = 1) { const b = this.c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = 900; b.Q.value = 1; b.connect(this.env(t, 0.6 * v, 0.001, 0.3, this.drums, 0.4)); this.osc('square', 562, t, 0.4, b); this.osc('square', 845, t, 0.4, b); }
  horn(t: number, v = 1) {
    for (const [d, l] of [[0, 0.09], [0.13, 0.09], [0.26, 0.62]]) { const f = this.c.createBiquadFilter(), e = this.c.createGain(); f.frequency.setValueAtTime(900, t + d); f.frequency.linearRampToValueAtTime(3400, t + d + 0.05); f.Q.value = 1; f.connect(e); e.connect(this.drums);
      e.gain.setValueAtTime(0, t + d); e.gain.linearRampToValueAtTime(0.13 * v, t + d + 0.015); e.gain.setValueAtTime(0.13 * v, t + d + l * 0.7); e.gain.linearRampToValueAtTime(0, t + d + l);
      for (const [m, c] of [[65, -8], [65, 9], [69, 4], [72, -5]]) { const o = this.osc('sawtooth', hz(m), t + d, l + 0.03, f, undefined, c); if (l > 0.3) o.frequency.exponentialRampToValueAtTime(hz(m) * 0.94, t + d + l); } }
  }
  crash(t: number, v = 1) { this.hiss(t, 2, 'highpass', 4200, 0.5, this.env(t, 0.42 * v, 0.002, 1.5, this.pan(-0.3, this.drums), 0.3)); this.clap(t, 0.8 * v); }
  stick(t: number, v = 1) { this.osc('square', 1700, t, 0.05, this.env(t, 0.16 * v, 0.001, 0.03, this.drums, 0.3), [1300, 0.02]); this.hiss(t, 0.04, 'bandpass', 3200, 2, this.env(t, 0.3 * v, 0.001, 0.02, this.drums)); }
}

const on = (s: number, ...a: number[]) => a.includes(s);
/** Akkorder pr. takt: [bas, ...toner]. */
type Chord = number[];
export const BEATS: Beat[] = [
  { id: 'boombap', bpm: 88, swing: 0.24, color: '#ff9a3d', echo: 0, step(k, bar, s, t, p) {
    const C: Chord = [[45, 60, 64, 67, 71], [38, 60, 64, 65, 69], [43, 59, 62, 65, 69], [48, 59, 62, 64, 67]][bar % 4], odd = bar % 2 === 1, s16 = k.s16;
    if (p === 'stille') return;
    if (on(s, 0, 10) || (s === 7 && !odd) || (s === 3 && odd)) k.kick(t, s === 0 ? 1 : 0.82);
    if (on(s, 4, 12)) k.snare(t); if (s === 15 && odd) k.snare(t, 0.22); if (s === 9) k.snare(t, 0.13);
    if (s % 2 === 0) k.hat(t, s % 4 ? 0.95 : 0.6, s === 14 && odd); else if (on(s, 7, 11, 15)) k.hat(t, 0.32);
    if (p === 'intro' && bar % 2 === 0) return;
    if (s === 0) { k.bass(t, C[0], s16 * 2.6, 1); k.ep(t, C.slice(1), s16 * 6, 1); }
    if (s === 3) k.bass(t, C[0], s16 * 0.9, 0.7); if (s === 7) k.bass(t, C[0] + 12, s16 * 0.9, 0.6); if (s === 10) { k.bass(t, C[0], s16 * 2.4, 0.95); k.ep(t, C.slice(1), s16 * 2.2, 0.75); }
    if (s === 14) k.bass(t, C[0] + [5, 5, 5, -3][bar % 4], s16 * 1.4, 0.75);
    // Svaret i den tomme takt: en lille vibrafon-figur, der spørger og svarer
    const riff: Record<number, number> = odd ? { 6: 76, 8: 79, 9: 76, 11: 74, 13: 72 } : { 13: 67, 14: 69 }, m = riff[s]; if (m && (p === 'hook' || odd)) k.bell(t, m, p === 'hook' ? 0.62 : 0.42, 0.45, odd ? 0.25 : -0.25);
    if (p === 'hook') { if (s % 4 === 2) k.pluck(t, C[2 + ((s >> 2) % 3)] + 12, 0.5, 0.16, -0.3); if (on(s, 4, 12)) k.clap(t, 0.5); }
  } },
  { id: 'disko', bpm: 100, swing: 0.05, color: '#ff6fae', echo: 0, step(k, bar, s, t, p) {
    const C: Chord = [[38, 65, 69, 72], [43, 65, 67, 71], [40, 64, 67, 71], [45, 64, 67, 72]][bar % 4], s16 = k.s16;
    if (p === 'stille') return;
    if (s % 4 === 0) k.kick(t, 0.95, 0.24);
    if (on(s, 4, 12)) k.clap(t, 0.85); if (s % 4 === 2) k.hat(t, 0.95, true); else k.hat(t, s % 2 ? 0.3 : 0.45);
    if (p === 'intro' && bar % 2 === 0) return;
    if (s % 2 === 0) k.bass(t, C[0] + (s % 4 ? 12 : 0) + (s === 14 ? -2 : 0), s16 * 1.5, 0.9, 760);
    if (on(s, 3, 6) || (s === 11 && p === 'hook')) k.strings(t, C.slice(1), s16 * (s === 6 ? 1.6 : 0.8), 1);
    if (on(s, 2, 3, 9, 10, 11, 13)) k.pluck(t, C[1 + (s % 3)] + 12, s % 2 ? 0.34 : 0.5, 0.07, 0.45);
    if (bar % 4 === 3 && s >= 8) k.strings(t, [72 + [0, 2, 4, 5, 7, 9, 11, 12][s - 8]], s16 * 0.8, 1.3, 0.01, 3600);
    if (p === 'hook') { const m = ({ 0: 81, 3: 79, 6: 76, 8: 77, 11: 76, 14: 74 } as Record<number, number>)[s]; if (m) k.strings(t, [m + (bar % 2 ? -2 : 0)], s16 * 2, 1.7, 0.02, 3400); }
  } },
  { id: 'pony', bpm: 96, swing: 0.3, color: '#b9825a', echo: 0, step(k, bar, s, t, p) {
    const C: Chord = [[43, 59, 62, 67], [43, 59, 62, 67], [48, 60, 64, 67], [50, 62, 66, 69]][bar % 4], s16 = k.s16;
    if (p === 'stille') return;
    // Galop: ti-DUM, ti-DUM
    if (s % 4 === 0) k.hoof(t, 1, s % 8 === 4); if (s % 4 === 3) k.hoof(t, 0.62, s % 8 === 3); if (s % 4 === 2 && bar % 2) k.hoof(t, 0.36, true);
    if (on(s, 0, 8)) k.kick(t, 0.85, 0.2); if (on(s, 4, 12)) { k.clap(t, 0.62); k.snare(t, 0.3); }
    if (s % 2 === 0) k.hat(t, s % 4 ? 0.6 : 0.3);
    if (p === 'intro' && bar % 2 === 0) return;
    if (on(s, 0, 8)) k.bass(t, s ? C[0] - 5 : C[0], s16 * 2.4, 1.05, 420); if (s === 14 && bar % 4 === 1) k.bass(t, 47, s16 * 1.5, 0.9, 420);
    const roll = [0, -1, 2, 1, -1, 3, 2, -1, 1, -1, 3, 2, -1, 1, 3, -1][s]; if (roll >= 0) k.pluck(t, (roll === 3 ? C[1] + 12 : C[1 + roll]) + 12, on(s, 0, 8) ? 0.75 : 0.5, 0.13, -0.35 + (s % 4) * 0.2);
    if (on(s, 4, 12)) k.pluck(t, C[3], 0.35, 0.09, 0.4);
    if (p === 'hook') { const m = ([{ 0: 74, 3: 76, 4: 79, 8: 83, 12: 81 }, { 0: 79, 4: 76, 8: 79 }, { 0: 76, 3: 79, 4: 84, 8: 83, 12: 81 }, { 0: 81, 4: 78, 8: 81, 12: 78 }] as Record<number, number>[])[bar % 4][s]; if (m) k.whistle(t, m, s16 * 3.2, 1); }
  } },
  { id: 'is', bpm: 84, swing: 0.12, color: '#6cc4ef', echo: 0.4, step(k, bar, s, t, p) {
    const C: Chord = [[41, 64, 67, 69, 72], [43, 62, 67, 71, 74], [40, 62, 64, 67, 71], [45, 60, 64, 67, 72]][bar % 4], s16 = k.s16, odd = bar % 2 === 1;
    if (p === 'stille') return;
    if (on(s, 0) || (s === 10 && !odd) || (odd && on(s, 6, 9))) k.kick(t, s ? 0.78 : 1, 0.42);
    if (on(s, 4, 12)) k.snap(t, 1);
    if (s % 2 === 0) k.hat(t, s % 4 ? 0.5 : 0.32, false, s % 4 ? 0.35 : -0.35); if (odd && s === 14) for (let i = 1; i < 4; i++) k.hat(t + (i * s16) / 2, 0.22 + i * 0.07, false, -0.4 + i * 0.2);
    if (s === 0) k.strings(t, C.slice(1), s16 * 15.4, 0.62, 0.25, 1500);
    const arp = [4, -1, 3, 2, -1, 4, -1, 3, 1, -1, 2, 4, -1, 3, -1, 2][s]; if (arp > 0 && (p !== 'intro' || s % 4 === 0)) k.bell(t, C[arp] + 12, s === 0 ? 0.6 : 0.4, 0.7, -0.5 + (s % 5) * 0.25);
    if (p === 'intro' && !odd) return;
    if (s === 0) k.bass(t, C[0], s16 * 5, 1.05, 320); if (s === 10) k.bass(t, C[0], s16 * 3, 0.9, 320); if (odd && s === 6) k.bass(t, C[0] + 12, s16 * 1.6, 0.6, 420);
    if (p === 'hook') { const m = ([{ 0: 88, 6: 84, 8: 83, 14: 84 }, { 0: 86, 6: 83, 8: 79 }, { 0: 83, 6: 79, 8: 76, 14: 79 }, { 0: 84, 8: 88, 12: 91 }] as Record<number, number>[])[bar % 4][s]; if (m) k.bell(t, m, 0.75, 1.1); }
  } },
];

/** Spiller et beat fra et givent tidspunkt. schedule() kaldes hvert billede og lægger lyden lidt ud i fremtiden. */
export class Groove {
  bus: GainNode; kit: Kit; readonly spb: number; at = 0;
  private n = 0;
  /** Hvad takt nr. n skal være. Kan skiftes undervejs. */
  part: (bar: number) => Part = () => 'vers';
  constructor(public ctx: BaseAudioContext, dest: AudioNode, public beat: Beat) {
    this.spb = 60 / beat.bpm; this.bus = ctx.createGain();
    // iPad'ens små højttalere: lidt mindre dyb bas, lidt mere glans
    const lo = ctx.createBiquadFilter(), hi = ctx.createBiquadFilter(); lo.type = 'lowshelf'; lo.frequency.value = 130; lo.gain.value = -3.5; hi.type = 'highshelf'; hi.frequency.value = 2400; hi.gain.value = 4; this.bus.connect(lo).connect(hi).connect(dest);
    this.kit = new Kit(ctx, this.bus, this.spb / 4, beat.echo);
  }
  start(at: number, bar = 0) { this.at = at - bar * this.spb * 4; this.n = bar * 16; }
  /** Slag siden takt 0. */
  pos(t: number) { return (t - this.at) / this.spb; }
  time(beat: number) { return this.at + beat * this.spb; }
  schedule(until: number) {
    const s16 = this.spb / 4, now = this.ctx.currentTime;
    for (;;) {
      const t = this.at + this.n * s16; if (t >= until) break;
      const bar = Math.floor(this.n / 16), s = this.n % 16; this.n++;
      // Var iPad'en væk et øjeblik, springes de forpassede slag over i stedet for at komme på én gang
      if (t < now - 0.02) continue;
      const p = this.part(bar);
      // Sidste takt er ét fælles slag med bækken, og så er der ro til jubel
      if (p === 'slut') { if (s === 0) { this.beat.step(this.kit, Math.floor(bar / 4) * 4 + 3, 0, t, 'hook'); this.kit.crash(t); } continue; }
      this.beat.step(this.kit, bar, s, t + (s % 2 ? this.beat.swing * s16 : 0), p);
    }
  }
  /** Nærmeste 16.-del, der endnu kan nås. */
  snap(t: number) { const s = this.spb / 4, n = Math.round((t - this.at) / s); return Math.max(t, this.at + n * s + (((n % 2) + 2) % 2 ? this.beat.swing * s : 0)); }
  duck(v: number, t: number, s = 0.08) { this.bus.gain.setTargetAtTime(v, Math.max(t, this.ctx.currentTime), s); }
  stop(fade = 0.12) { const g = this.bus.gain, t = this.ctx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + fade); const b = this.bus; setTimeout(() => b.disconnect(), fade * 1000 + 80); }
}

/** Lydstyrken i 10 ms-skridt. Bruges til mundbevægelser og til at finde rimordet. */
export function envelope(x: Float32Array | Int16Array, rate: number) {
  const F = Math.round(rate * 0.01), m = Math.floor(x.length / F), e = new Float32Array(m), k = x instanceof Int16Array ? 1 / 32768 : 1;
  for (let j = 0; j < m; j++) { let s = 0; for (let i = j * F; i < (j + 1) * F; i++) s += (x[i] * k) ** 2; e[j] = Math.sqrt(s / F); }
  return e;
}
export interface Fit { /** Slaget (0–8), hvor klippet begynder. */ from: number; rate: number; /** Sekunder ind i klippet, hvor rimordet slår an. */ hit: number; dur: number; /** Slaget, hvor hvert ord slår an (kun når ordene er målt). */ words?: number[] }
/** Målt af voice/rap_hits.py: varighed og hvert ords anslag regnet fra første hørbare lyd. */
const HITS = hits as unknown as Record<string, [number, number[]]>;
/** Lægger et klip, så rimordet lander på slaget `on`, og begyndelsen på en ottendedel. Højst 8 % hurtigere eller langsommere. */
export function fit(b: AudioBuffer | undefined, text: string, spb: number, on = 4, key = ''): Fit {
  const last = text.trim().split(/\s+/).pop()!, long = (last.match(/[aeiouyæøå]+/gi) ?? []).length > 1;
  let a = 0, z = 0.35 + text.length * 0.058, hit = z - (long ? 0.42 : 0.32), at: number[] | undefined;
  if (b) {
    const e = envelope(b.getChannelData(0), b.sampleRate), m = e.length, top = Math.max(...e), h = HITS[key];
    a = e.findIndex((v) => v > top * 0.07) * 0.01; z = b.duration;
    if (h && Math.abs(h[0] - z) < 0.12) { at = h[1]; hit = a + at[at.length - 1]; }
    else {
      // Ikke målt (ny optagelse): gæt på den største stigning i lydstyrke der, hvor sidste vokal plejer at ligge
      let end = m - 1; while (end > 0 && e[end] < top * 0.01) end--;
      const mean = (i: number) => { let s = 0; for (let j = i; j < i + 6; j++) s += Math.log(Math.max(e[clamp(j, 0, m - 1)] / top, 0.1)); return s / 6; };
      const mid = end - (long ? 34 : 26); let best = -9, i = mid;
      for (let j = Math.max(6, mid - 20); j <= Math.min(end - 4, mid + 20); j++) { const v = mean(j) - mean(j - 6) - ((j - mid) / 8) ** 2; if (v > best) { best = v; i = j; } }
      hit = i * 0.01;
    }
  }
  const p = (hit - a) / spb, from = Math.min(on - 0.5, Math.round((on - p) * 2) / 2), rate = clamp(p / (on - from), 0.92, 1.08);
  return { from: on - p / rate, rate, hit, dur: z, words: at?.map((t) => on + (a + t - hit) / rate / spb) };
}
