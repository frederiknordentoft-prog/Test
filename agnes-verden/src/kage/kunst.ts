/** Tegninger til fødselsdagen: kagen i 3D-agtig skrå vinkel, pynten, talkort, klokke og borddækning. */
import type { G } from '../engine/scene';
import { heartPath, starPath } from '../engine/particles';
import { INK, PAL, box, circle, clay, fill, gloss, line, oval, path, poly, shadow, sprite } from '../art/kit';
import { candle, food } from '../art/things';
import { TAU, alpha, clamp, dark, light } from '../engine/util';

export type Form = 'rund' | 'hjerte' | 'blomst' | 'firkant' | 'stjerne';
export type Moenster = 'prikker' | 'hjerter' | 'stjerner' | 'striber' | 'zigzag';
/** bar = uden creme på siden, så lagene kan ses hele vejen rundt. */
export interface Kagespec { form: Form; lag: string[]; creme: string; glasur: string; moenster: Moenster; pynt: string; bar?: boolean }
/** Halv bredde, højde og hvor fladt toppen ses. */
export const KR = 212, KH = 146, FLAD = 0.27, STK = 8;

type V = [number, number];
const N = 192;
const punkt = (f: Form, u: number): V => {
  const a = Math.PI / 2 + u * TAU, c = Math.cos(a), s = Math.sin(a);
  if (f === 'hjerte') { const t = Math.PI + u * TAU; return [(-16 * Math.sin(t) ** 3) / 16.4, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 15.5 + 0.08]; }
  const r = f === 'firkant' ? 0.92 / (Math.abs(c) ** 5 + Math.abs(s) ** 5) ** 0.2 : f === 'blomst' ? 0.86 + 0.14 * Math.abs(Math.cos(u * TAU * 4)) ** 0.7 : f === 'stjerne' ? 0.83 + 0.17 * Math.cos(u * TAU * 5) : 1;
  return [c * r, s * r];
};
const omrids = new Map<Form, V[]>();
/** Omridset oppefra, begyndende forrest i midten og mod venstre. */
const rand = (f: Form) => { let p = omrids.get(f); if (!p) omrids.set(f, (p = Array.from({ length: N }, (_, i) => punkt(f, i / N)))); return p; };

/**
 * Kagen med origo midt under bunden. m = stykker tilbage (af otte), trin = hvor pyntet den er (0–5).
 * Hver højde tegnes som en skive oven på den forrige: så passer snitflader, lag og kanter af sig selv.
 */
export function kage(g: G, sp: Kagespec, m = STK, trin = 5) {
  if (m <= 0) return;
  const P = rand(sp.form), hel = m >= STK, d = N / STK, fra = hel ? N / 2 : Math.round(d / 2), til = fra + (hel ? N : Math.round(m * d)); // en hel kage begynder bagerst, så samlingen ikke ses
  const bue: V[] = []; for (let i = fra; i <= til; i++) { const [x, y] = P[i % N]; bue.push([x * KR, y * KR * FLAD]); }
  const plan = path((p) => { if (!hel) p.moveTo(0, 0); for (const [x, y] of bue) p.lineTo(x, y); p.closePath(); }), ude = path((p) => bue.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))));
  const side = (c: string) => { const q = g.createLinearGradient(-KR, 0, KR, 0); q.addColorStop(0, dark(c, 0.06)); q.addColorStop(0.24, light(c, 0.3)); if (sp.form === 'hjerte') { q.addColorStop(0.495, light(c, 0.12)); q.addColorStop(0.505, dark(c, 0.09)); } else q.addColorStop(0.62, c); q.addColorStop(1, dark(c, 0.2)); return q; };
  const L = sp.lag.map(side), S = side(sp.creme), mel = side('#fffaf0'), n = L.length, hh = KH / n;
  g.save(); g.lineJoin = 'round';
  for (let z = 0; z <= KH; z += 1.25) {
    const k = Math.min(n - 1, Math.floor(z / hh)), fyld = k > 0 && z - k * hh < 11;
    g.save(); g.translate(0, -z); g.fillStyle = fyld ? mel : L[k]; g.fill(plan); if (!sp.bar || trin < 0) { g.strokeStyle = S; g.lineWidth = 9; g.stroke(ude); } else { g.strokeStyle = fyld ? mel : L[k]; g.lineWidth = 9; g.stroke(ude); } g.restore();
  }
  // Siden, vi kan se: de punkter, hvor kanten vender mod barnet
  const M = bue.length, frem = bue.map((_, i) => { const a = bue[Math.max(0, i - 1)], b = bue[Math.min(M - 1, i + 1)]; return a[0] - b[0] > 0.05; });
  const runs: [number, number][] = []; for (let i = 0; i < M; i++) if (frem[i] && (!i || !frem[i - 1])) { let j = i; while (j < M - 1 && frem[j + 1]) j++; runs.push([i, j]); i = j; }
  if (trin >= 1) {
    const dyb = (i: number) => { const u = ((fra + i) % N) / N; return 20 + 30 * (0.5 + 0.5 * Math.cos(u * TAU * 14)) ** 1.6 * (0.55 + 0.45 * Math.sin(u * TAU * 3 + 1.3) ** 2); };
    for (const [a, b] of runs) for (const [dy, c] of [[5, alpha(dark(sp.lag[0], 0.6), 0.22)], [0, sp.glasur]] as const) {
      const p = path((q) => { for (let i = a; i <= b; i++) q.lineTo(bue[i][0], bue[i][1] - KH - 1); for (let i = b; i >= a; i--) q.lineTo(bue[i][0], bue[i][1] - KH + dyb(i) + dy); q.closePath(); });
      g.lineWidth = 9; if (dy) { fill(g, p, c); continue; } const gr = g.createLinearGradient(-KR, 0, KR, 0); gr.addColorStop(0, sp.glasur); gr.addColorStop(0.25, light(sp.glasur, 0.4)); gr.addColorStop(0.6, sp.glasur); gr.addColorStop(1, dark(sp.glasur, 0.16)); g.fillStyle = gr; g.strokeStyle = gr; g.fill(p); g.stroke(p);
      line(g, 'rgba(255,255,255,.5)', 3.5, (q) => { for (let i = a + 2; i < b - 1; i++) { const D = dyb(i); if (D > 38 && dyb(i - 1) <= D && dyb(i + 1) <= D) { q.moveTo(bue[i][0] - 4, bue[i][1] - KH + D * 0.45); q.lineTo(bue[i][0] - 4, bue[i][1] - KH + D * 0.78); } } });
    }
  }
  if (trin >= 3) for (const [a, b] of runs) { // mønster rundt på siden, smallere ude ved kanterne
    let s = 0; const gab = 46;
    for (let i = a + 1; i <= b; i++) {
      const dx = bue[i - 1][0] - bue[i][0], dy = (bue[i][1] - bue[i - 1][1]) / FLAD, ds = Math.hypot(dx, dy); s += ds; if (s < gab) continue; s -= gab; const w = Math.abs(dx / ds); if (w < 0.3 || i < a + 4 || i > b - 4) continue;
      g.save(); g.translate(bue[i][0], bue[i][1] - 42); g.transform(w, (-(bue[i - 1][1] - bue[i][1]) / (dx || 1)) * w * -1, 0, 1, 0, 0); motiv(g, sp.moenster, sp.pynt); g.restore();
    }
  }
  // Toppen
  const top = g.createLinearGradient(0, -KH - KR * FLAD, 0, -KH + KR * FLAD), tc = trin >= 1 ? sp.glasur : sp.bar ? sp.lag[n - 1] : sp.creme; top.addColorStop(0, dark(tc, 0.03)); top.addColorStop(1, light(tc, 0.45));
  g.save(); g.translate(0, -KH - 1); g.fillStyle = top; g.fill(plan); g.strokeStyle = light(tc, 0.4); g.lineWidth = 5; g.stroke(ude); g.restore();
  if (trin >= 2) { // flødetoppe langs kanten, de bageste først
    const T: V[] = [], sk = N / 28; for (let u = fra + sk / 2; u < til; u += sk) { const [x, y] = P[Math.round(u) % N]; T.push([x * KR * 0.93, y * KR * FLAD * 0.9]); }
    T.sort((a, b) => a[1] - b[1]); for (const [x, y] of T) { g.save(); g.translate(x, y - KH - 3); toppe(g, trin >= 4 ? light(sp.pynt, 0.45) : '#fffaf0'); g.restore(); }
  }
  g.restore();
}
function toppe(g: G, c: string) { clay(g, oval(0, 0, 15, 9.5), c, -9, 9, 2.4); clay(g, oval(0, -7, 10.5, 7), c, -14, 0, 2); clay(g, oval(1, -13, 5.5, 5), c, -18, -8, 1.2); }
function motiv(g: G, m: Moenster, c: string) {
  if (m === 'prikker') { fill(g, circle(0, 0, 11), c); fill(g, circle(23, 22, 6), light(c, 0.5)); return; }
  if (m === 'striber') { fill(g, box(-8, -20, 16, 56, 8), c); return; }
  if (m === 'zigzag') { line(g, c, 7, (q) => { q.moveTo(-22, 16); q.lineTo(0, -8); q.lineTo(22, 16); }); fill(g, circle(0, 20, 5), light(c, 0.5)); return; }
  g.fillStyle = c; g.beginPath(); if (m === 'hjerter') heartPath(g, 14); else starPath(g, 17, 0.52); g.fill();
}
/** Et afskåret stykke, som lagene kan ses i. Ca. 110 × 90. */
export function stykke(g: G, sp: Kagespec) {
  const n = sp.lag.length, h = 62 / n; clay(g, path((p) => { p.moveTo(-52, -4); p.lineTo(48, -14); p.lineTo(48, -76); p.lineTo(-52, -66); p.closePath(); }), sp.lag[0], -76, 0, 0);
  sp.lag.forEach((c, i) => { const y = -h * i, k = (yy: number) => path((p) => { p.moveTo(-52, -4 + yy); p.lineTo(48, -14 + yy); p.lineTo(48, -14 + yy - h); p.lineTo(-52, -4 + yy - h); p.closePath(); }); fill(g, k(y), i % 2 ? dark(c, 0.04) : c); if (i) line(g, '#fffaf0', 6, (q) => { q.moveTo(-50, -4 + y); q.lineTo(47, -14 + y); }); });
  clay(g, path((p) => { p.moveTo(-54, -64); p.lineTo(26, -92); p.quadraticCurveTo(46, -92, 50, -76); p.lineTo(50, -66); p.quadraticCurveTo(38, -50, 28, -66); p.quadraticCurveTo(10, -44, -6, -62); p.quadraticCurveTo(-24, -44, -38, -60); p.quadraticCurveTo(-50, -52, -54, -64); }), sp.glasur, -92, -46, 4);
  g.save(); g.translate(16, -78); toppe(g, light(sp.pynt, 0.45)); g.restore();
}
/** Fadet på fod under kagen. */
export function fad(g: G) {
  shadow(g, 0, 12, 230, 0.26); clay(g, path((p) => { p.moveTo(-34, -20); p.quadraticCurveTo(-20, 0, -66, 14); p.quadraticCurveTo(0, 26, 66, 14); p.quadraticCurveTo(20, 0, 34, -20); p.closePath(); }), '#bfe0f5', -20, 22, 4);
  clay(g, oval(0, -22, 262, 68), '#d8edfa', -90, 46, 6); fill(g, oval(0, -27, 236, 56), '#eef8fe'); gloss(g, -170, -2, 34, 7, 0.2, 0.6);
}

// ---- Pynt: står på (0, 0), ca. 56 høj ----
export type PyntId = 'lys' | 'jordbaer' | 'blaabaer' | 'kirsebaer' | 'hjerte' | 'stjerne' | 'bolsje' | 'vingummi';
export const PYNT: PyntId[] = ['jordbaer', 'blaabaer', 'kirsebaer', 'hjerte', 'stjerne', 'bolsje', 'vingummi'];
const LYSC = [PAL.blue, PAL.yellow, PAL.green, PAL.purple, PAL.orange, PAL.red, PAL.pink];
/** v = farve (kun lys). */
export function pynt(g: G, k: PyntId, v = 0) {
  g.save(); g.translate(0, -66); sprite(g, `kage-p-${k}${k === 'lys' ? v % 7 : ''}`, 90, 150, (q) => {
    if (k === 'lys') { q.translate(0, 16); return candle(q, LYSC[v % 7]); }
    q.translate(0, 66); shadow(q, 0, 0, 27, 0.26); if (k === 'jordbaer' || k === 'blaabaer') { q.translate(0, -28); q.scale(0.56, 0.56); return food(q, k); }
    if (k === 'kirsebaer') { line(q, '#6a9a3a', 4.5, (c) => { c.moveTo(0, -32); c.quadraticCurveTo(0, -52, 9, -63); }); fill(q, path((p) => { p.moveTo(9, -62); p.quadraticCurveTo(25, -74, 35, -60); p.quadraticCurveTo(21, -50, 9, -62); }), '#4fbf63'); clay(q, circle(0, -20, 21), '#d92f4e', -41, 1, 4.5); line(q, '#a81f3c', 3, (c) => { c.moveTo(-6, -36); c.quadraticCurveTo(0, -31, 6, -36); }); gloss(q, -8, -27, 6, 4); return; }
    if (k === 'hjerte') { q.translate(0, -28); q.scale(1.02, 1.02); clay(q, path((p) => heartPath(p, 28)), '#7d4a34', -28, 28, 5); gloss(q, -13, -11, 6, 4); line(q, '#ffd9e6', 3.5, (c) => { c.moveTo(-14, 4); c.quadraticCurveTo(-4, -4, 2, 5); c.quadraticCurveTo(9, 12, 16, 1); }); return; }
    if (k === 'stjerne') { q.translate(0, -28); const s = path((p) => { for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2, r = i % 2 ? 17 : 31; p.lineTo(Math.cos(a) * r, Math.sin(a) * r); } p.closePath(); }); q.lineJoin = 'round'; q.lineWidth = 7; q.strokeStyle = '#ffcb3a'; q.stroke(s); clay(q, s, '#ffcb3a', -31, 28, 4); fill(q, circle(-6, -2, 2.6), INK); fill(q, circle(6, -2, 2.6), INK); line(q, INK, 2.4, (c) => c.arc(0, 2, 5, 0.3, 2.8)); return; }
    if (k === 'bolsje') { q.translate(0, -26); for (const s of [-1, 1]) clay(q, poly(s * 20, 0, s * 40, -15, s * 36, 0, s * 40, 15), '#7fd0f7', -15, 15, 2); const c = circle(0, 0, 24); clay(q, c, '#fffaf0', -24, 24, 4); q.save(); q.clip(c); for (let i = 0; i < 6; i++) { q.rotate(TAU / 6); fill(q, path((p) => { p.moveTo(0, 0); p.quadraticCurveTo(14, -4, 27, -17); p.lineTo(32, 4); p.quadraticCurveTo(14, 6, 0, 0); }), i % 2 ? '#3fb0e8' : '#59c1f0'); } q.restore(); gloss(q, -9, -12, 6, 4); return; }
    const c = '#5fd06f'; for (const s of [-1, 1]) { clay(q, circle(s * 12, -54, 7), c, -61, -47, 2); clay(q, oval(s * 13, -5, 9, 7), c, -12, 2, 2); clay(q, oval(s * 18, -25, 6, 9, s * -0.6), c, -34, -16, 2); } clay(q, oval(0, -19, 18, 17), c, -36, -2, 4); clay(q, oval(0, -43, 17, 15), light(c, 0.1), -58, -28, 4); gloss(q, -7, -50, 5, 3.4); for (const s of [-1, 1]) fill(q, circle(s * 6, -43, 2.4), dark(c, 0.55));
  }, 1.25); g.restore();
}

// ---- Tal ----
export const ciffer = (g: G, n: number | string, x: number, y: number, px: number, c = INK) => { g.fillStyle = c; g.font = `700 ${px}px Fredoka, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), x, y + px * 0.04); };
/** Prikker i rækker à fem: så kan fem og ti ses med et blik. on = så mange er udfyldt. */
export function femmere(g: G, n: number, x: number, y: number, r: number, c: string, on = n) {
  const rk = Math.ceil(n / 5); for (let i = 0; i < n; i++) { const k = Math.floor(i / 5), i5 = Math.min(5, n - k * 5), p = circle(x + ((i % 5) - (i5 - 1) / 2) * r * 2.55, y + (k - (rk - 1) / 2) * r * 2.6, r); fill(g, p, i < on ? c : 'rgba(59,47,74,.13)'); if (i >= on) { g.strokeStyle = alpha(c, 0.6); g.lineWidth = r * 0.3; g.stroke(p); } }
}
const TALC = ['', '#ff6258', '#3f9cf0', '#4fbf63', '#ff9a3d', '#9b6bdf', '#ff6fa8', '#17a9b8', '#e0a21b', '#7a86d8', '#e2504e'];
export const talfarve = (n: number) => TALC[clamp(n, 1, 10)];
/** Talkort 132 × 148, med tal og lige så mange prikker. */
export function talkort(g: G, n: number) {
  sprite(g, 'kage-tal' + n, 170, 190, (q) => { shadow(q, 0, 78, 72, 0.22); clay(q, box(-66, -74, 132, 148, 30), talfarve(n), -74, 74, 8); fill(q, box(-54, -62, 108, 122, 22), '#fffaf0'); ciffer(q, n, 0, -20, 74, dark(talfarve(n), 0.12)); femmere(q, n, 0, 36, n > 5 ? 7 : 8.4, talfarve(n)); });
}
/** Småkage med tal til talrækken, 84 bred. */
export function talkiks(g: G, n: number) {
  sprite(g, 'kage-kiks' + n, 110, 120, (q) => {
    const p = path((c) => { for (let i = 0; i <= 14; i++) { const a = (i / 14) * TAU; if (!i) c.moveTo(40, 0); else { const b = ((i - 0.5) / 14) * TAU; c.quadraticCurveTo(Math.cos(b) * 46, Math.sin(b) * 52, Math.cos(a) * 40, Math.sin(a) * 45); } } });
    clay(q, p, '#eab676', -48, 48, 5); fill(q, oval(0, 0, 33, 38), light(talfarve(n), 0.62)); ciffer(q, n, 0, -10, n > 9 ? 40 : 46, dark(talfarve(n), 0.16)); femmere(q, n, 0, 22, 4.4, talfarve(n));
  });
}
/** Bordklokken, der ringes med, når hun er færdig. */
export function klokke(g: G, t: number, sving: number) {
  sprite(g, 'kage-klokkefod', 160, 60, (q) => { shadow(q, 0, 6, 62, 0.25); clay(q, box(-52, -16, 104, 22, 10), '#8a5a3b', -16, 6, 4); });
  g.save(); g.translate(0, -14); g.rotate(Math.sin(t * 30) * 0.09 * sving); g.translate(0, -62);
  sprite(g, 'kage-klokke', 150, 160, (q) => { q.translate(0, 62); clay(q, circle(0, -86, 10), '#ffb52e', -96, -76, 2.5); clay(q, path((p) => { p.moveTo(-50, 0); p.bezierCurveTo(-48, -72, -28, -80, 0, -80); p.bezierCurveTo(28, -80, 48, -72, 50, 0); p.closePath(); }), '#ffcb3a', -80, 0, 7); clay(q, box(-56, -10, 112, 14, 7), '#ffb52e', -10, 4, 3); gloss(q, -24, -50, 7, 17, 0.35, 0.7); });
  g.restore();
}
export function tallerken(g: G, c = '#8fd0ff') { sprite(g, 'kage-tal-ler' + c, 220, 90, (q) => { shadow(q, 0, 10, 100, 0.24); clay(q, oval(0, 0, 96, 30), '#fffaf0', -30, 30, 5); q.lineWidth = 5; q.strokeStyle = c; q.stroke(oval(0, -2, 80, 23)); fill(q, oval(0, -1, 58, 15), '#f1ecf6'); }); }
/** Glaslåg over en portion. */
export function laag(g: G) { g.save(); g.translate(0, -70); sprite(g, 'kage-laag', 230, 190, (q) => { q.translate(0, 70); const p = path((c) => { c.moveTo(-94, 0); c.bezierCurveTo(-94, -128, 94, -128, 94, 0); c.quadraticCurveTo(0, 24, -94, 0); }); clay(q, p, '#b9a4ea', -100, 12, 8); gloss(q, -48, -58, 12, 26, 0.5, 0.45); clay(q, circle(0, -104, 13), '#ffcb3a', -117, -91, 3); for (let i = 0; i < 5; i++) { q.save(); q.translate(-60 + i * 30, -24 - Math.sin((i / 4) * Math.PI) * 30); starPath(q, 9); q.fillStyle = 'rgba(255,250,240,.75)'; q.fill(); q.restore(); } }); g.restore(); }
/** Kassen, man ikke kan se ned i. aaben 0–1. for = forsiden (tegnes over det, der falder ned i den). */
export function kasse(g: G, forside: boolean) {
  if (!forside) { sprite(g, 'kage-kasse-b', 300, 120, (q) => { clay(q, poly(-116, 20, -92, -34, 92, -34, 116, 20), '#8a5a3b', -34, 20, 0); fill(q, poly(-104, 14, -84, -28, 84, -28, 104, 14), '#4a3040'); }); return; }
  sprite(g, 'kage-kasse-f', 300, 210, (q) => { q.translate(0, -10); shadow(q, 0, 92, 136, 0.26); clay(q, box(-120, -70, 240, 160, [6, 6, 22, 22]), PAL.purple, -70, 90, 8); clay(q, box(-20, -70, 40, 160, 0), PAL.yellow, -70, 90, 3); ciffer(q, '?', -68, 14, 80, 'rgba(255,250,240,.9)'); ciffer(q, '?', 68, 14, 80, 'rgba(255,250,240,.9)'); });
}

// ---- Rummet ----
/** Bagvæggen med vimpler og bordet. bord = bordets bageste kant. */
export function stue(g: G, w: number, h: number, bord: number, a: string, b: string) {
  const gr = g.createLinearGradient(0, 0, 0, bord); gr.addColorStop(0, a); gr.addColorStop(1, light(a, 0.35)); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.globalAlpha = 0.5; for (let x = 0; x < w + 60; x += 88) fill(g, box(x, 0, 44, bord, 0), light(a, 0.28)); g.globalAlpha = 0.55; for (let y = 30, k = 0; y < bord; y += 74, k++) for (let x = (k % 2) * 44 + 22; x < w; x += 88) { g.save(); g.translate(x, y); g.fillStyle = light(b, 0.55); g.beginPath(); if (k % 3 === 0) heartPath(g, 6); else if (k % 3 === 1) starPath(g, 8); else g.arc(0, 0, 4.5, 0, TAU); g.fill(); g.restore(); } g.globalAlpha = 1;
  // Panel og bord
  clay(g, box(-20, bord - 92, w + 40, 120, 0), light(b, 0.5), bord - 92, bord + 28, 0); clay(g, box(-20, bord - 98, w + 40, 15, 6), '#fffaf0', bord - 98, bord - 83, 3); for (let x = 30; x < w; x += 118) { g.lineWidth = 4; g.strokeStyle = alpha(dark(b, 0.1), 0.35); g.stroke(box(x, bord - 70, 92, 80, 10)); }
}
/** Dugen. Tegnes foran figurerne bag bordet. */
export function dug(g: G, w: number, h: number, bord: number, c: string) {
  g.save(); g.globalAlpha = 0.18; fill(g, box(-20, bord - 14, w + 40, 30, 0), '#2e1f47'); g.restore();
  const gr = g.createLinearGradient(0, bord, 0, h); gr.addColorStop(0, light(c, 0.42)); gr.addColorStop(1, c); g.fillStyle = gr; g.fillRect(-10, bord, w + 20, h - bord + 10); fill(g, box(-20, bord - 6, w + 40, 14, 7), light(c, 0.7));
  g.save(); g.beginPath(); g.rect(0, bord + 8, w, h); g.clip(); g.globalAlpha = 0.2; for (let i = -14; i < 34; i++) line(g, '#fffaf0', 15, (q) => { q.moveTo(w / 2 + (i - 10) * 58, bord); q.lineTo(w / 2 + (i - 10) * 118, h + 10); }); g.globalAlpha = 0.14; for (let k = 0, y = bord + 34; y < h; k++, y += 34 + k * 9) fill(g, box(-10, y, w + 20, 13 + k * 3, 0), '#fffaf0'); g.restore();
}
/** Bakken forrest, hvor tingene ligger. */
export function bakke(g: G, w: number, h: number) { shadow(g, 0, h / 2 + 4, w * 0.52, 0.22); clay(g, box(-w / 2, -h / 2, w, h, 34), '#e8b27c', -h / 2, h / 2, 8); const p = box(-w / 2 + 13, -h / 2 + 12, w - 26, h - 28, 25); fill(g, p, '#f6d3a4'); g.save(); g.clip(p); g.globalAlpha = 0.35; for (let y = -h / 2 + 30; y < h / 2; y += 26) line(g, '#e0aa70', 3, (q) => { q.moveTo(-w / 2, y); q.bezierCurveTo(-w * 0.2, y + 8, w * 0.2, y - 8, w / 2, y + 3); }); g.restore(); }
