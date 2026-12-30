import { audioCtx, buses, hiss } from '../engine/audio';
import { rand } from '../engine/util';
import type { GK, Unge, Voksen } from './dyr';

/**
 * Dyrenes stemmer. Hver er en strube (en rå tone med knæk i tonehøjden) gennem to resonanser, der flytter sig som en mund, der åbner og lukker.
 * Derfor siger koen "mu" og ikke bare en dyb tone, og derfor kan fåret og geden, anden og gåsen høres fra hinanden.
 */
interface Strube {
  /** Tid og tonehøjde. */ f: [t: number, hz: number][];
  /** Tid og to resonanser: munden. */ m: [t: number, a: number, b: number][];
  vol?: number; type?: OscillatorType; /** Rysten: gange i sekundet og hvor meget (0–1). */ ryst?: [number, number]; /** Luft i stemmen. */ luft?: number; q?: number; at?: number;
}
const LYD: Record<Voksen, Strube[]> = {
  ko: [{ f: [[0, 104], [0.18, 138], [0.8, 132], [1.25, 96]], m: [[0, 210, 500], [0.22, 330, 780], [0.75, 420, 860], [1.25, 260, 600]], vol: 0.95, q: 5 }],
  gris: [0, 0.27, 0.6].map((at, i) => ({ at, f: [[0, 120], [0.09, i === 2 ? 300 : 165], [i === 2 ? 0.3 : 0.17, i === 2 ? 210 : 100]] as [number, number][], m: [[0, 700, 1500], [0.17, 950, 2100]] as [number, number, number][], ryst: [34, 0.85] as [number, number], luft: 0.9, vol: 0.62, q: 3 })),
  faar: [{ f: [[0, 300], [0.12, 348], [0.75, 330], [1, 285]], m: [[0, 420, 1100], [0.14, 760, 1650], [0.8, 820, 1700], [1, 620, 1400]], ryst: [7.5, 0.72], vol: 0.6, q: 5 }],
  hest: [{ f: [[0, 760], [0.14, 1240], [0.42, 1020], [0.85, 610], [1.2, 330]], m: [[0, 1300, 2500], [0.3, 1700, 3000], [1.2, 800, 1900]], ryst: [15, 0.7], luft: 0.35, vol: 0.5, q: 3 }, { at: 1.22, f: [[0, 80], [0.34, 62]], m: [[0, 400, 1100], [0.34, 300, 900]], ryst: [24, 0.95], luft: 1.4, vol: 0.4, q: 2 }],
  ged: [0, 0.42].map((at, i) => ({ at, f: [[0, 560], [0.06, 690], [i ? 0.55 : 0.28, i ? 520 : 610]] as [number, number][], m: [[0, 1100, 2700], [0.3, 1300, 3000]] as [number, number, number][], ryst: [17, 0.95] as [number, number], vol: 0.42, q: 6 })),
  aesel: [0, 0.98].flatMap((at) => [{ at, f: [[0, 620], [0.3, 820], [0.42, 700]] as [number, number][], m: [[0, 1500, 2600], [0.42, 1700, 2900]] as [number, number, number][], luft: 0.8, vol: 0.34, q: 5 }, { at: at + 0.47, f: [[0, 215], [0.12, 180], [0.42, 160]] as [number, number][], m: [[0, 700, 1300], [0.42, 620, 1150]] as [number, number, number][], ryst: [26, 0.4] as [number, number], vol: 0.75, q: 4 }]),
  hund: [0, 0.36].map((at) => ({ at, f: [[0, 230], [0.04, 340], [0.16, 150]] as [number, number][], m: [[0, 500, 1000], [0.05, 900, 1500], [0.16, 420, 950]] as [number, number, number][], luft: 0.7, vol: 0.95, q: 2.5 })),
  kat: [{ f: [[0, 430], [0.16, 640], [0.4, 700], [0.95, 380]], m: [[0, 380, 2300], [0.18, 900, 2100], [0.45, 1050, 1600], [0.95, 450, 900]], vol: 0.62, q: 6 }],
  kanin: [],
  mus: [0, 0.13, 0.32].map((at, i) => ({ at, f: [[0, 2300], [0.05, i === 2 ? 3300 : 2900], [i === 2 ? 0.16 : 0.08, 2500]] as [number, number][], m: [[0, 2600, 3200], [0.16, 2900, 3600]] as [number, number, number][], type: 'triangle' as OscillatorType, vol: 0.5, q: 2 })),
  hoene: [0, 0.2, 0.4, 0.62].map((at, i) => ({ at, f: (i === 3 ? [[0, 420], [0.14, 640], [0.42, 760], [0.55, 480]] : [[0, 430], [0.03, 500], [0.09, 380]]) as [number, number][], m: [[0, 1000, 1900], [0.4, 1300, 2300]] as [number, number, number][], vol: 0.5, q: 5 })),
  hane: [[0, 0.13, 560, 600], [0.18, 0.12, 700, 740], [0.36, 0.3, 930, 1010], [0.72, 0.75, 900, 470]].map(([at, d, a, b]) => ({ at, f: [[0, a * 0.86], [0.03, a], [d * 0.7, (a + b) / 2], [d, b]] as [number, number][], m: [[0, 1000, 2200], [d, 1250, 2500]] as [number, number, number][], vol: 0.5, q: 3 })),
  and: [0, 0.21, 0.42].map((at, i) => ({ at, f: [[0, 250], [0.03, 290], [0.15, 205 - i * 12]] as [number, number][], m: [[0, 1050, 2500], [0.15, 1200, 2700]] as [number, number, number][], ryst: [48, 0.5] as [number, number], vol: 0.62, q: 7 })),
  gaas: [0, 0.5].map((at) => ({ at, f: [[0, 260], [0.1, 280], [0.13, 470], [0.36, 430], [0.42, 390]] as [number, number][], m: [[0, 620, 1300], [0.13, 900, 1500], [0.42, 760, 1400]] as [number, number, number][], vol: 0.74, q: 6 })),
  ugle: [[0, 0.2], [0.42, 0.16], [0.62, 0.62]].map(([at, d]) => ({ at, f: [[0, 330], [0.04, 372], [d, 335]] as [number, number][], m: [[0, 360, 380], [d, 350, 380]] as [number, number, number][], type: 'sine' as OscillatorType, vol: 1.1, q: 1 })),
  froe: [0, 0.4].map((at) => ({ at, f: [[0, 92], [0.24, 118]] as [number, number][], m: [[0, 500, 1300], [0.1, 1100, 2000], [0.24, 1500, 2500]] as [number, number, number][], ryst: [40, 0.6] as [number, number], vol: 0.95, q: 9 })),
  alpaka: [{ f: [[0, 270], [0.35, 345], [0.8, 290]], m: [[0, 260, 900], [0.4, 330, 1000], [0.8, 260, 900]], type: 'triangle', ryst: [5, 0.25], vol: 0.9, q: 2 }],
  paafugl: [0, 0.75].map((at) => ({ at, f: [[0, 620], [0.16, 1150], [0.36, 1100], [0.6, 560]] as [number, number][], m: [[0, 900, 2600], [0.2, 1500, 2900], [0.6, 700, 1700]] as [number, number, number][], vol: 0.45, q: 4 })),
};
/** Ungerne låner forældrenes strube, bare lysere og kortere. Kyllingen og ællingen pipper hver på sin måde. */
const MOR: Record<Unge, Voksen> = { kalv: 'ko', pattegris: 'gris', lam: 'faar', foel: 'hest', kid: 'ged', hvalp: 'hund', killing: 'kat', kaninunge: 'kanin', kylling: 'hoene', aelling: 'and', gaesling: 'gaas' };
export const morTil = (k: Unge) => MOR[k];
export const ungeTil = (k: GK) => (Object.keys(MOR) as Unge[]).find((u) => MOR[u] === k);
const PIP: Partial<Record<GK, Strube[]>> = {
  kylling: [0, 0.16, 0.36].map((at) => ({ at, f: [[0, 2100], [0.05, 2900], [0.11, 2300]] as [number, number][], m: [[0, 2400, 3000], [0.11, 2500, 3200]] as [number, number, number][], type: 'sine' as OscillatorType, vol: 0.7, q: 1 })),
};
const knaek = (p: AudioParam, t0: number, l: [number, number][]) => l.forEach(([t, v], i) => (i ? p.linearRampToValueAtTime(v, t0 + t) : p.setValueAtTime(v, t0)));
/** Bygger én strube i et givet lydrum. h: hvor meget lysere (1 = voksen). */
export function strube(c: BaseAudioContext, ud: AudioNode, o: Strube, t0: number, h = 1) {
  const k = h > 1 ? 0.8 : 1, sek = o.f[o.f.length - 1][0] * k, t = t0 + (o.at ?? 0) * k, gain = c.createGain(), mix = c.createGain(), osc = c.createOscillator();
  gain.gain.setValueAtTime(0.0001, t); gain.gain.linearRampToValueAtTime((o.vol ?? 0.5) * 0.55, t + Math.min(0.05, sek * 0.2)); gain.gain.setValueAtTime((o.vol ?? 0.5) * 0.55, t + sek * 0.72); gain.gain.exponentialRampToValueAtTime(0.0001, t + sek + 0.05);
  osc.type = o.type ?? 'sawtooth'; knaek(osc.frequency, t, o.f.map(([a, f]) => [a * k, f * h]));
  for (const i of [1, 2] as const) { const b = c.createBiquadFilter(), g = c.createGain(); b.type = 'bandpass'; b.Q.value = o.q ?? 4; knaek(b.frequency, t, o.m.map((q) => [q[0] * k, q[i] * (h > 1 ? 1 + (h - 1) * 0.6 : 1)])); g.gain.value = i === 1 ? 1 : 0.55; mix.connect(b); b.connect(g); g.connect(gain); }
  osc.connect(mix); osc.start(t); osc.stop(t + sek + 0.08);
  if (o.luft) { const n = Math.ceil(c.sampleRate * (sek + 0.1)), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.value = o.luft * 0.5; s.connect(g).connect(mix); s.start(t); s.stop(t + sek + 0.08); }
  if (o.ryst) { const r = c.createGain(), l = c.createOscillator(), d = c.createGain(); r.gain.value = 1 - o.ryst[1] / 2; l.frequency.value = o.ryst[0] * (h > 1 ? 1.15 : 1); d.gain.value = o.ryst[1] / 2; l.connect(d).connect(r.gain); l.start(t); l.stop(t + sek + 0.08); gain.connect(r).connect(ud); } else gain.connect(ud);
}
/** Målt, så alle dyr er lige høje i højttaleren. */
const NIVEAU: Partial<Record<GK, number>> = { ko: 1.7, gris: 2.8, faar: 2.8, hest: 2.5, ged: 4.4, aesel: 2.8, hund: 1.2, kat: 2.1, mus: 0.55, hoene: 2.8, hane: 1.7, and: 4.4, gaas: 1.9, ugle: 0.34, froe: 4.4, alpaka: 0.6, paafugl: 1.7, kylling: 0.4 };
const dele = (k: GK): [Strube[], number] => (PIP[k] ? [PIP[k]!, 1] : k in LYD ? [LYD[k as Voksen], 1] : [LYD[MOR[k as Unge]], 1.55]);
/** Hele stemmen i et givet lydrum (bruges også til at måle, om to stemmer ligner hinanden). */
export function stemmeI(c: BaseAudioContext, ud: AudioNode, k: GK, t0 = 0) { const [l, h] = dele(k), n = NIVEAU[k] ?? NIVEAU[MOR[k as Unge]] ?? 1; for (const o of l) strube(c, ud, { ...o, vol: (o.vol ?? 0.5) * n }, t0, h); }
/** Dyret siger noget. Returnerer, hvor længe det varer. Kaninen siger ikke noget, den tromler med bagbenene. */
export function stemme(k: GK, at = 0, styrke = 1): number {
  const c = audioCtx(); if (k === 'kanin' || k === 'kaninunge') { for (const d of [0, 0.16, 0.32]) hiss(120, { to: 70, dur: 0.09, vol: 1.1 * styrke, at: at + d, q: 1.4 }); return 0.5; }
  if (c && c.state === 'running') { const g = c.createGain(); g.gain.value = styrke; g.connect(buses().sfx); stemmeI(c, g, k, c.currentTime + at); } return varer(k);
}
export function varer(k: GK) { const [l, h] = dele(k); return l.length ? Math.max(...l.map((o) => (o.at ?? 0) + o.f[o.f.length - 1][0])) * (h > 1 ? 0.8 : 1) : 0.5; }
/** Bedre tid mellem to svar, end hvis alt faldt på slaget. */
export const lidt = () => rand(0.06);
/** Fårekyllinger til aftenrunden. */
export const faarekylling = (at = 0) => { for (let i = 0; i < 4; i++) hiss(4600, { dur: 0.04, vol: 0.1, at: at + i * 0.07, q: 14 }); };
