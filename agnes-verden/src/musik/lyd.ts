import { audioCtx, buses, timeScale } from '../engine/audio';
import { har } from '../gaver';

/**
 * Spillestedets lyde. Alt er rene svingninger lagt på AudioContext-uret, så takten aldrig afhænger af billederne.
 * Toner angives som trin i C-dur: 0 = c, 4 = g, 7 = c' og negative tal nedad. Halve trin er de sorte tangenter.
 */
export const KLANGE = ['xylofon', 'klaver', 'trommer', 'kor', 'glas', 'trut', 'harpe', 'robot'] as const;
export type Klang = (typeof KLANGE)[number];
/** Dem, hun har at spille på: harpen og robotklaveret er gaver. */
export const mine = () => KLANGE.filter((k) => (k !== 'harpe' || har('musik.harpe')) && (k !== 'robot' || har('musik.robot')));
export type Lag = 'trommer' | 'bas' | 'harmonika' | 'trompet' | 'rasler' | 'svaev';

const SKALA = [0, 2, 4, 5, 7, 9, 11];
export const halv = (trin: number) => { const n = Math.floor(trin); return SKALA[((n % 7) + 7) % 7] + 12 * Math.floor(n / 7) + (trin > n ? 1 : 0); };
const hz = (trin: number, okt = 0) => 523.25 * 2 ** (halv(trin) / 12 + okt);
/** Vokaler som tre formanter. */
const VOKAL = { u: [320, 820, 2300], o: [470, 900, 2450], a: [760, 1250, 2600], ae: [640, 1750, 2550], e: [430, 2050, 2700], i: [310, 2350, 3000] } as const;
type Vokal = keyof typeof VOKAL;
/** Dyrekorets stemmer: fra hvilken vokal til hvilken. Koen siger mu-u, killingen mi-a. */
const KOR: [Vokal, Vokal][] = [['o', 'o'], ['u', 'u'], ['u', 'a'], ['ae', 'ae'], ['o', 'a'], ['i', 'a'], ['u', 'i'], ['e', 'i']];

export class Lyd {
  ud: GainNode; private rum: GainNode; private stoej: AudioBuffer; private hammer: PeriodicWave; private blaes: PeriodicWave;
  constructor(public c: AudioContext) {
    const g = (v: number, to: AudioNode) => { const n = c.createGain(); n.gain.value = v; n.connect(to); return n; };
    this.ud = g(1.15, buses().sfx);
    const n = Math.round(c.sampleRate * 0.9), b = c.createBuffer(2, n, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let lp = 0; for (let i = 0; i < n; i++) { const q = i / n; lp += (Math.random() * 2 - 1 - lp) * (0.7 - q * 0.55); d[i] = lp * (1 - q) ** 3; } }
    const v = c.createConvolver(); v.buffer = b; v.connect(this.ud); this.rum = g(0.5, v);
    this.stoej = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = this.stoej.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const bølge = (a: number[]) => c.createPeriodicWave(new Float32Array(a.length + 1), new Float32Array([0, ...a]));
    this.hammer = bølge([1, 0.5, 0.34, 0.2, 0.13, 0.07, 0.04, 0.03]); this.blaes = bølge([0.8, 1, 0.85, 0.6, 0.42, 0.28, 0.18, 0.11, 0.06]);
  }
  get nu() { return this.c.currentTime; }
  /** Lydstyrken over tid: hurtigt op og blødt ned. vaad = hvor meget rummet svarer. */
  private env(t: number, v: number, a: number, d: number, to: AudioNode, vaad = 0) {
    const g = this.c.createGain(), e = g.gain; e.setValueAtTime(0, t); e.linearRampToValueAtTime(v, t + a); e.setTargetAtTime(0, t + a, d / 4.2); g.connect(to);
    if (vaad) { const w = this.c.createGain(); w.gain.value = vaad; g.connect(w).connect(this.rum); }
    return g;
  }
  /** Som env, men tonen holdes i len sekunder. */
  private hold(t: number, v: number, a: number, len: number, to: AudioNode, vaad = 0) {
    const g = this.env(t, 0, 0.001, 9, to, vaad), e = g.gain; e.cancelScheduledValues(t); e.setValueAtTime(0, t); e.linearRampToValueAtTime(v, t + a); e.setValueAtTime(v, t + Math.max(a, len - 0.07)); e.linearRampToValueAtTime(0, t + len + 0.05); return g;
  }
  private osc(type: OscillatorType | PeriodicWave, f: number, t: number, len: number, to: AudioNode, bend?: [number, number], cents = 0) {
    const o = this.c.createOscillator(); if (type instanceof PeriodicWave) o.setPeriodicWave(type); else o.type = type; o.frequency.setValueAtTime(f, t); if (bend) o.frequency.exponentialRampToValueAtTime(bend[0], t + bend[1]); o.detune.value = cents;
    o.connect(to); o.start(t); o.stop(t + len); return o;
  }
  private sus(t: number, len: number, type: BiquadFilterType, f: number, q: number, to: AudioNode) {
    const s = this.c.createBufferSource(), b = this.c.createBiquadFilter(); s.buffer = this.stoej; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; s.connect(b).connect(to); s.start(t, Math.random() * 0.8); s.stop(t + len); return b;
  }
  private lav(t: number, f0: number, f1: number, s: number, to: AudioNode, q = 0.7) { const f = this.c.createBiquadFilter(); f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.setTargetAtTime(f1, t, s); f.connect(to); return f; }
  private vibrato(o: OscillatorNode, t: number, len: number, cents = 14, fart = 5.4) { const l = this.c.createOscillator(), g = this.c.createGain(); l.frequency.value = fart; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(cents, t + 0.18); l.connect(g).connect(o.detune); l.start(t); l.stop(t + len); }

  /** Én tone på et instrument. i er tangentens nummer (trommer og kor klinger efter den). */
  spil(k: Klang, trin: number, i: number, t = this.nu, v = 1, len = 0.5, to: AudioNode = this.ud) {
    t = Math.max(t, this.nu);
    if (k === 'xylofon') { const f = hz(trin); this.osc('sine', f, t, 1.3, this.env(t, 0.5 * v, 0.002, 1, to, 0.3)); this.osc('sine', f * 3.94, t, 0.3, this.env(t, 0.13 * v, 0.001, 0.2, to, 0.2)); this.osc('sine', f * 9.3, t, 0.1, this.env(t, 0.04 * v, 0.001, 0.05, to)); this.sus(t, 0.05, 'bandpass', 2300, 1.4, this.env(t, 0.22 * v, 0.001, 0.025, to)); }
    else if (k === 'klaver') { const f = hz(trin, -1), e = this.env(t, 0.42 * v, 0.003, 2, to, 0.25), lp = this.lav(t, 5200, 900, 0.35, e); for (const c of [-3, 3]) this.osc(this.hammer, f, t, 2.4, lp, undefined, c); this.sus(t, 0.05, 'lowpass', 1100, 0.6, this.env(t, 0.2 * v, 0.001, 0.03, to)); }
    else if (k === 'kor') {
      const f = hz(trin, -1), [a, b] = KOR[i] ?? KOR[0], l = Math.max(0.42, len), e = this.hold(t, 0.55 * v, 0.045, l, to, 0.35), src = this.c.createGain(); src.gain.value = 0.5;
      VOKAL[a].forEach((q, n) => { const p = this.c.createBiquadFilter(), g = this.c.createGain(); p.type = 'bandpass'; p.Q.value = [5, 8, 10][n]; g.gain.value = [2.1, 1.1, 0.5][n]; p.frequency.setValueAtTime(q, t); p.frequency.linearRampToValueAtTime(VOKAL[b][n], t + Math.min(0.24, l * 0.6)); src.connect(p).connect(g).connect(e); });
      const o = this.osc('sawtooth', f * 0.94, t, l + 0.1, src, [f, 0.06]); this.vibrato(o, t, l + 0.1, i === 3 ? 45 : 16, i === 3 ? 7 : 5.3); this.osc('triangle', f, t, l + 0.1, this.hold(t, 0.16 * v, 0.05, l, to));
    }
    else if (k === 'glas') { const f = hz(trin, 0), e = this.env(t, 0.42 * v, 0.006, 2.2, to, 0.7); this.osc('sine', f, t, 2.6, e); this.osc('sine', f, t, 2.6, this.env(t, 0.1 * v, 0.03, 2, to, 0.4), undefined, 7); this.osc('sine', f * 2.71, t, 0.9, this.env(t, 0.1 * v, 0.001, 0.5, to, 0.5)); this.osc('sine', f * 5.18, t, 0.3, this.env(t, 0.05 * v, 0.001, 0.14, to, 0.4)); }
    else if (k === 'trut') { const f = hz(trin, -1), l = Math.max(0.24, Math.min(len, 0.7)), e = this.hold(t, 0.4 * v, 0.02, l, to, 0.25), lp = this.lav(t, 700, 2900, 0.03, e, 2.2); lp.frequency.setTargetAtTime(1300, t + 0.09, 0.08); this.osc(this.blaes, f * 0.9, t, l + 0.1, lp, [f, 0.045]); this.osc('square', f * 0.9, t, l + 0.1, this.lav(t, 1500, 1500, 1, this.hold(t, 0.07 * v, 0.02, l, to)), [f, 0.045], 6); this.sus(t, 0.07, 'bandpass', 900, 1, this.env(t, 0.2 * v, 0.004, 0.05, to)); }
    else if (k === 'harpe') { const f = hz(trin, 0), e = this.env(t, 0.55 * v, 0.002, 1.7, to, 0.6), lp = this.lav(t, 5200, 900, 0.12, e); this.osc('triangle', f, t, 2.1, lp); this.osc('sawtooth', f, t, 2.1, this.lav(t, 3600, 500, 0.06, this.env(t, 0.2 * v, 0.002, 0.6, to)), undefined, 5); }
    else if (k === 'robot') { const f = hz(trin, 0), e = this.env(t, 0.17 * v, 0.004, 0.6, to, 0.25), lp = this.lav(t, 4200, 1500, 0.1, e); const o = this.osc('square', f, t, 0.7, lp); o.frequency.setValueAtTime(f * 2, t + 0.045); o.frequency.setValueAtTime(f, t + 0.09); this.osc('triangle', f / 2, t, 0.7, this.env(t, 0.24 * v, 0.004, 0.5, to)); }
    else this.slag(i, t, v, to);
  }
  /** De otte trommer: stortromme, gulvtam, tam, lilletromme, hihat, koklokke, tamburin, bækken. */
  slag(i: number, t = this.nu, v = 1, to: AudioNode = this.ud) {
    if (i === 0) { this.osc('sine', 150, t, 0.5, this.env(t, 0.95 * v, 0.002, 0.34, to), [48, 0.09]); this.osc('triangle', 330, t, 0.06, this.env(t, 0.45 * v, 0.001, 0.04, to), [90, 0.03]); }
    else if (i <= 2) { const f = i === 1 ? 135 : 205; this.osc('sine', f * 1.5, t, 0.6, this.env(t, 0.75 * v, 0.002, 0.38, to, 0.25), [f, 0.07]); this.sus(t, 0.06, 'lowpass', 1500, 0.7, this.env(t, 0.3 * v, 0.001, 0.04, to)); }
    else if (i === 3) { this.sus(t, 0.3, 'highpass', 1400, 0.6, this.env(t, 0.5 * v, 0.001, 0.2, to, 0.3)); this.osc('triangle', 240, t, 0.16, this.env(t, 0.42 * v, 0.001, 0.1, to), [175, 0.05]); }
    else if (i === 4) this.sus(t, 0.12, 'highpass', 7600, 0.8, this.env(t, 0.5 * v, 0.001, 0.07, to));
    else if (i === 5) { const b = this.c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = 900; b.Q.value = 1; b.connect(this.env(t, 0.55 * v, 0.001, 0.3, to, 0.3)); this.osc('square', 562, t, 0.4, b); this.osc('square', 845, t, 0.4, b); }
    else if (i === 6) for (const [d, a] of [[0, 1], [0.028, 0.6], [0.055, 0.35]]) { this.sus(t + d, 0.14, 'bandpass', 8600, 2.2, this.env(t + d, 0.75 * a * v, 0.001, 0.09, to)); this.osc('sine', 4300, t + d, 0.1, this.env(t + d, 0.05 * a * v, 0.001, 0.07, to)); }
    else { this.sus(t, 1.8, 'highpass', 4600, 0.5, this.env(t, 0.42 * v, 0.002, 1.3, to, 0.3)); for (const f of [2110, 3170, 4780]) this.osc('square', f, t, 0.8, this.env(t, 0.012 * v, 0.001, 0.6, to)); }
  }
  klap(t = this.nu, v = 1, to: AudioNode = this.ud) { for (const [d, a, l] of [[0, 0.55, 0.012], [0.011, 0.6, 0.012], [0.023, 0.75, 0.14]]) this.sus(t + d, l + 0.08, 'bandpass', 1350, 0.9, this.env(t + d, 1.4 * a * v, 0.001, l, to, 0.3)); }

  // ---- Bandets lag ----
  bas(t: number, trin: number, len: number, v: number, to: AudioNode) { const f = hz(trin, -3), e = this.hold(t, 0.42 * v, 0.008, len, to), lp = this.lav(t, 900, 330, 0.08, e, 2.5); this.osc('sawtooth', f, t, len + 0.1, lp); this.osc('sine', f, t, len + 0.1, e); this.osc('triangle', f * 2, t, 0.1, this.env(t, 0.16 * v, 0.001, 0.07, to)); }
  harmonika(t: number, trin: number[], len: number, v: number, to: AudioNode) { const e = this.hold(t, 0.075 * v, 0.03, len, to, 0.3), lp = this.lav(t, 2300, 2300, 1, e); for (const n of trin) for (const c of [-9, 9]) this.osc(this.blaes, hz(n, -1), t, len + 0.1, lp, undefined, c); }
  trompet(t: number, trin: number, len: number, v: number, to: AudioNode) { const f = hz(trin, 0), e = this.hold(t, 0.13 * v, 0.025, len, to, 0.35), lp = this.lav(t, 900, 3200, 0.04, e, 1.2), o = this.osc(this.blaes, f * 0.97, t, len + 0.1, lp, [f, 0.03]); this.vibrato(o, t, len + 0.1, 10); }
  rasle(t: number, v: number, to: AudioNode) { this.sus(t, 0.12, 'bandpass', 5600, 1.3, this.env(t, 0.5 * v, 0.012, 0.05, to)); }
  svaev(t: number, trin: number, fra: number, len: number, v: number, to: AudioNode) { const o = this.osc('sine', hz(fra, 0), t, len + 0.15, this.hold(t, 0.15 * v, 0.06, len, to, 0.7), [hz(trin, 0), Math.min(0.16, len * 0.5)]); this.vibrato(o, t, len + 0.15, 26, 6); }
  /** Bifald fra salen: mange små klap og et sus af glade stemmer. */
  bifald(len = 2.4, v = 1) {
    const t = this.nu; for (let i = 0; i < 46 * Math.min(1.4, len / 2.4); i++) { const q = t + Math.random() * len * 0.85; this.sus(q, 0.06, 'bandpass', 1000 + Math.random() * 1100, 1.1, this.env(q, 0.34 * v * (1 - (q - t) / len / 1.3), 0.001, 0.035, this.ud, 0.2)); }
    const g = this.hold(t, 0.1 * v, 0.3, len, this.ud, 0.3); this.sus(t, len + 0.2, 'bandpass', 1150, 0.7, g);
  }
}
let nu: Lyd | null = null;
/** Lydmaskinen, eller null når der endnu ikke er lyd (før første tryk, eller når iPad'en har lagt appen væk). */
export function lyd(): Lyd | null { const c = audioCtx(); if (!c || c.state !== 'running') return null; if (nu?.c !== c) nu = new Lyd(c); return nu; }

/** Takturet. Går i lydens egen tid, når der er lyd, og ellers i spillets, så alt også virker lydløst og i hurtige tests. */
export class Ur {
  pos = 0; private sidst = -1; private c: AudioContext | null = null;
  step(dt: number) { const l = lyd(); if (l && timeScale === 1) { const n = l.nu; this.pos += this.c === l.c && this.sidst >= 0 ? n - this.sidst : dt; this.sidst = n; this.c = l.c; } else { this.pos += dt; this.sidst = -1; this.c = null; } }
  /** Lydens tidspunkt for et sted på uret. */
  til(at: number) { return this.sidst >= 0 ? this.sidst + at - this.pos : (lyd()?.nu ?? 0) + Math.max(0, at - this.pos) / timeScale; }
}
interface Tegn { at: number; /** Lægges lidt i forvejen på lydens ur. */ lyd?: (l: Lyd, t: number) => void; /** Sker på skærmen, når tiden er inde. */ vis?: () => void; lagt?: boolean }
const FORUD = 0.2;
/** En kø af toner og blink. Lyden lægges i forvejen, billederne følger uret. */
export class Plan {
  private k: Tegn[] = [];
  constructor(private ur: Ur) {}
  get tom() { return !this.k.length; }
  laeg(...h: Tegn[]) { this.k.push(...h); }
  ryd() { this.k = []; }
  step() {
    const p = this.ur.pos, l = lyd(); if (!this.k.length) return; const nu = this.k.filter((h) => h.at <= p);
    for (const h of this.k) if (!h.lagt && h.at < p + FORUD) { h.lagt = true; if (l && h.lyd && h.at > p - 0.4) h.lyd(l, Math.max(l.nu, this.ur.til(h.at))); }
    if (nu.length) { this.k = this.k.filter((h) => h.at > p); for (const h of nu) h.vis?.(); }
  }
}

// ---- Bandet ----
/** Et grundtrin for en hel takt, eller to for hver sin halvdel. */
export type Akkord = number | [number, number];
export type Stil = 'pop' | 'rolig' | 'samba' | 'vals' | 'seks';
/** Tegn i mønstrene: X hårdt, x almindeligt, o svagt. */
const S: Record<string, number> = { X: 1, x: 0.75, o: 0.4 };
interface Mønster { bpm: number; spark: string; lille: string; hat: string; rasle: string; /** [16.-del, trin over grundtonen, længde] */ bas: [number, number, number][]; akk: [number, number][]; horn: [number, number, number][][]; gang: number[] }
const M: Record<Stil, Mønster> = {
  pop: { bpm: 104, spark: 'X.....x.X.......', lille: '....X.......X..o', hat: 'x.o.x.o.x.o.x.o.', rasle: '..x...x...x...x.', bas: [[0, 0, 3], [3, 0, 1], [6, 4, 2], [8, 0, 3], [11, 2, 1], [14, 4, 2]], akk: [[4, 2], [10, 2], [12, 3]], horn: [[[0, 4, 3], [4, 2, 2], [6, 4, 4]], [[2, 2, 2], [4, 3, 2], [6, 4, 2], [8, 2, 5]], [[0, 4, 3], [4, 5, 2], [6, 4, 4]], [[0, 2, 2], [2, 1, 2], [4, 0, 6]]], gang: [0, 5, 3, 4] },
  rolig: { bpm: 80, spark: 'X.........x.....', lille: '....x.......x...', hat: 'o...o...o...o...', rasle: 'o.x.o.x.o.x.o.x.', bas: [[0, 0, 6], [8, 4, 4], [12, 2, 3]], akk: [[0, 7], [8, 6]], horn: [[[0, 2, 7], [8, 4, 7]], [[0, 4, 5], [6, 3, 2], [8, 2, 7]], [[0, 2, 7], [8, 1, 7]], [[0, 0, 12]]], gang: [0, 3, 0, 4] },
  samba: { bpm: 122, spark: 'X..xX..xX..xX..x', lille: 'x..x..x...x.x...', hat: 'xoxoxoxoxoxoxoxo', rasle: 'xooxooxoxooxooxo', bas: [[0, 0, 2], [3, 4, 1], [4, 4, 2], [8, 0, 2], [11, 4, 1], [12, 2, 2]], akk: [[0, 1], [3, 1], [6, 1], [10, 1], [12, 2]], horn: [[[0, 4, 1], [2, 4, 1], [3, 5, 2], [6, 4, 2], [10, 2, 3]], [[0, 2, 1], [2, 3, 1], [3, 4, 5]], [[0, 4, 1], [2, 5, 1], [3, 7, 2], [6, 5, 2], [10, 4, 3]], [[0, 2, 2], [3, 1, 2], [6, 0, 6]]], gang: [0, 3, 4, 0] },
  vals: { bpm: 112, spark: 'X...........', lille: '....o...o...', hat: 'x...o...o...', rasle: '..o.x...x.o.', bas: [[0, 0, 4], [8, 4, 3]], akk: [[4, 2], [8, 2]], horn: [[[0, 2, 7], [8, 4, 3]], [[0, 4, 10]]], gang: [0, 0, 4, 0] },
  seks: { bpm: 100, spark: 'X.....x.....', lille: '......X....o', hat: 'x.o.o.x.o.o.', rasle: '..x.x...x.x.', bas: [[0, 0, 4], [6, 4, 4]], akk: [[4, 1], [10, 1]], horn: [[[0, 2, 5], [6, 4, 5]], [[0, 4, 3], [4, 3, 1], [6, 2, 5]]], gang: [0, 0, 4, 0] },
};
export const FART: Stil[] = ['rolig', 'pop', 'samba'];

/** Et band, hvor hver spiller er sit eget lag. Alle lag følger samme takt og samme akkorder. */
export class Band {
  stil: Stil = 'pop'; /** Hvor på uret takt 0 ligger, og længden af en 16.-del. */ at = 0; s16 = 60 / 104 / 4;
  /** Akkorder pr. takt som grundtrin. null = stilens egne. */ akkorder: Akkord[] | null = null;
  private lag = new Map<Lag, { n: number; g: GainNode | null }>(); private vol = 1; private sted = new Map<Lag, number>();
  constructor(private ur: Ur) {}
  get trinPrTakt() { return M[this.stil].spark.length; }
  get spiller() { return this.lag.size > 0; }
  til(l: Lag) { return this.lag.has(l); }
  /** Slag (fjerdedele) siden takt 0, til dansen. */
  get slag() { return (this.ur.pos - this.at) / (this.s16 * 4); }
  get takt() { return Math.floor((this.ur.pos - this.at) / this.s16 / this.trinPrTakt); }
  start(stil: Stil, s16 = 60 / M[stil].bpm / 4, at = this.ur.pos + 0.08, akkorder: Akkord[] | null = null) { this.stil = stil; this.s16 = s16; this.at = at; this.akkorder = akkorder; for (const k of [...this.lag.keys()]) { this.fra(k); this.lag.set(k, { n: 0, g: null }); } }
  /** Skifter tempo og stil midt i en takt, uden at slaget hopper. */
  skift(stil: Stil) { const p = (this.ur.pos - this.at) / this.s16, s = 60 / M[stil].bpm / 4; this.stil = stil; this.s16 = s; this.at = this.ur.pos - p * s; for (const e of this.lag.values()) e.n = Math.ceil(p + 0.05 / s); }
  taend(l: Lag) {
    if (this.lag.has(l)) return;
    if (!this.lag.size && !this.akkorder) this.at = this.ur.pos + 0.05; // den første begynder på et et-slag
    this.lag.set(l, { n: Math.max(0, Math.ceil((this.ur.pos + 0.03 - this.at) / this.s16)), g: null });
  }
  fra(l: Lag) { const e = this.lag.get(l); if (!e) return; this.lag.delete(l); this.sted.delete(l); const g = e.g; if (g) { const t = g.context.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + 0.08); setTimeout(() => g.disconnect(), 300); } }
  skiftLag(l: Lag) { if (this.til(l)) this.fra(l); else this.taend(l); return this.til(l); }
  stop() { for (const l of [...this.lag.keys()]) this.fra(l); this.akkorder = null; }
  /** Skruer ned, mens nogen taler. */
  dæmp(v: number) { if (Math.abs(v - this.vol) < 0.01) return; this.vol = v; for (const e of this.lag.values()) e.g?.gain.setTargetAtTime(v, e.g.context.currentTime, 0.12); }
  akkord(takt: number, s = 0) { const a = this.akkorder ?? M[this.stil].gang, v = a[((takt % a.length) + a.length) % a.length]; return typeof v === 'number' ? v : v[s * 2 < this.trinPrTakt ? 0 : 1]; }
  step() {
    const p = this.ur.pos, l = lyd(), m = M[this.stil], N = m.spark.length;
    for (const [k, e] of this.lag) {
      if (l && e.g?.context !== l.c) { e.g = l.c.createGain(); e.g.gain.value = this.vol; e.g.connect(l.ud); }
      for (; this.at + e.n * this.s16 < p + FORUD; e.n++) {
        const q = this.at + e.n * this.s16; if (!l || !e.g || q < p - 0.03 || e.n < 0) continue; // var iPad'en væk et øjeblik, springes de tabte slag over
        const b = Math.floor(e.n / N), s = e.n % N; this.slaa(k, l, e.g, m, b, s, Math.max(l.nu, this.ur.til(q)));
      }
    }
  }
  private slaa(k: Lag, l: Lyd, g: GainNode, m: Mønster, b: number, s: number, t: number) {
    const a = this.akkord(b, s), d = this.s16, v = (p: string) => S[p[s]] ?? 0;
    if (k === 'trommer') { const x = v(m.spark), y = v(m.lille), z = v(m.hat); if (x) l.slag(0, t, 0.72 * x, g); if (y) l.slag(3, t, 0.5 * y, g); if (z) l.slag(4, t, 0.42 * z, g); if (s === 0 && b % 8 === 0 && b) l.slag(7, t, 0.4, g); }
    else if (k === 'rasler') { const x = v(m.rasle); if (x) l.rasle(t, x * 0.8, g); }
    else if (k === 'bas') { for (const [n, i, len] of m.bas) if (n === s) l.bas(t, a + i, len * d * 0.95, 1, g); }
    else if (k === 'harmonika') { const r = a > 3 ? a - 7 : a; for (const [n, len] of m.akk) if (n === s) l.harmonika(t, [r, r + 2, r + 4].map((n) => (n < -1 ? n + 7 : n)), len * d, 1, g); }
    else for (const [n, i, len] of m.horn[b % m.horn.length]) if (n === s) { const r = a > 3 ? a - 7 : a, tr = r + i; if (k === 'trompet') l.trompet(t, tr, len * d * 0.92, 1, g); else { l.svaev(t, tr + 2, this.sted.get(k) ?? tr, len * d, 1, g); this.sted.set(k, tr + 2); } }
  }
}
