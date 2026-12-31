/** Personerne i "Detektiven": hver har fem kendetegn, der kan ses på en meters afstand. Og de små billeder på sporkortene. */
import type { G } from '../engine/scene';
import { TAU, dark, light } from '../engine/util';
import { INK, blinkAt, box, cheeks, circle, clay, eyes, fill, gloss, line, oval, path, poly, shadow } from './kit';

export const HVEM = ['kat', 'hund', 'kanin', 'bjoern', 'gris', 'raev', 'pige', 'dreng', 'fletning', 'krus', 'lang', 'kort'] as const;
export type Hvem = (typeof HVEM)[number];
export const DYR: readonly Hvem[] = ['kat', 'hund', 'kanin', 'bjoern', 'gris', 'raev'];
export const FARVER = ['roed', 'blaa', 'gul', 'groen'] as const; export type Farve = (typeof FARVER)[number];
export const TROEJE: Record<Farve, string> = { roed: '#f2504b', blaa: '#3f8ef0', gul: '#ffc62e', groen: '#45b95c' };
export interface Person { hvem: Hvem; hat: boolean; briller: boolean; sur: boolean; farve: Farve }
export interface Liv { t: number; seed?: number; glad?: boolean; sover?: boolean; blik?: { x: number; y: number }; mund?: number }

const PELS: Record<Hvem, string> = { kat: '#b9b2d6', hund: '#eabf85', kanin: '#f3e6da', bjoern: '#b98055', gris: '#ffb4c2', raev: '#ff9350', pige: '#ffd9bd', dreng: '#f2c19a', fletning: '#8d5a3c', krus: '#7a4a32', lang: '#ffe0c8', kort: '#d99c70' };
const HAAR: Partial<Record<Hvem, string>> = { pige: '#e58a35', dreng: '#6b4226', fletning: '#2f2230', krus: '#33242a', lang: '#f4c95d', kort: '#3a2a2e' };

/** Tegnet forfra med origo ved fødderne, ca. 215 høj og 120 bred. */
export function person(g: G, p: Person, l: Liv) {
  const t = l.t + (l.seed ?? 0) * 1.7, c = PELS[p.hvem], h = HAAR[p.hvem], tr = TROEJE[p.farve], hop = l.glad ? Math.abs(Math.sin(t * 6)) * 12 : 0, b = Math.sin(t * (l.sover ? 1.4 : 2.1)) * 1.6;
  if (!l.sover) shadow(g, 0, 0, 58, 0.3); g.translate(0, -hop);
  // Ben, krop i trøje, arme
  for (const s of [-1, 1]) { clay(g, box(s * 21 - 13, -34, 26, 30, 9), dark(tr, 0.42), -34, -4, 3); clay(g, oval(s * 23, -5, 19, 10), h ? '#5a4a63' : dark(c, 0.14), -15, 5, 3); }
  if (p.hvem === 'raev' || p.hvem === 'kat') { g.save(); g.translate(38, -38); g.rotate(0.5 + Math.sin(t * 2.4) * 0.14); clay(g, oval(18, -12, 12, 34, 0.5), c, -46, 22, 4); if (p.hvem === 'raev') clay(g, oval(31, -34, 9, 13, 0.5), '#fff6e6', -47, -21, 2); g.restore(); }
  clay(g, path((q) => { q.moveTo(-29, -88); q.bezierCurveTo(-46, -66, -48, -34, -42, -22); q.quadraticCurveTo(0, -12, 42, -22); q.bezierCurveTo(48, -34, 46, -66, 29, -88); q.closePath(); }), tr, -90, -16, 8);
  line(g, light(tr, 0.45), 7, (q) => { q.moveTo(-41, -27); q.quadraticCurveTo(0, -18, 41, -27); }); line(g, light(tr, 0.45), 6, (q) => { q.moveTo(-40, -52); q.quadraticCurveTo(0, -43, 40, -52); });
  for (const s of [-1, 1]) { g.save(); g.translate(s * 36, -78); g.rotate(s * (l.glad ? -2.3 + Math.sin(t * 12) * 0.25 : p.sur ? 0.42 : -0.3 + Math.sin(t * 1.8 + s) * 0.05)); clay(g, oval(0, 20, 12, 25), tr, -5, 45, 4); clay(g, circle(0, 45, 10.5), c, 34, 56, 3); g.restore(); }
  g.translate(0, b); g.rotate(Math.sin(t * 1.3) * 0.02 + (l.glad ? Math.sin(t * 7) * 0.05 : 0));
  // Hår og ører bag hovedet
  if (p.hvem === 'lang' && h) clay(g, box(-60, -168, 120, 112, 46), h, -168, -56, 7); if (p.hvem === 'pige' && h) for (const s of [-1, 1]) clay(g, circle(s * 57, -110, 21), h, -131, -89, 5);
  if (p.hvem === 'fletning' && h) for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) clay(g, circle(s * (55 + i * 3), -102 + i * 19, 12 - i), h, -114 + i * 19, -90 + i * 19, 3); fill(g, circle(s * 62, -50, 6), TROEJE.roed); }
  if (p.hvem === 'krus' && h) clay(g, path((q) => { for (let i = 0; i <= 12; i++) { const a = (i / 12) * TAU, m = a - TAU / 24; if (!i) q.moveTo(58 * Math.cos(a), -140 + 50 * Math.sin(a)); else q.quadraticCurveTo(80 * Math.cos(m), -140 + 70 * Math.sin(m), 58 * Math.cos(a), -140 + 50 * Math.sin(a)); } q.closePath(); }), h, -210, -76, 7);
  const oere = (x: number, y: number, r: number, w: number, k: number, ind: string, rund = false) => { for (const s of [-1, 1]) { g.save(); g.translate(s * x, y); g.rotate(s * r); if (rund) { clay(g, circle(0, 0, w), c, -w, w, 4); fill(g, circle(0, 2, w * 0.55), ind); } else { clay(g, path((q) => { q.moveTo(-w, 6); q.quadraticCurveTo(-w * 0.7, -k * 0.8, 0, -k); q.quadraticCurveTo(w * 0.7, -k * 0.8, w, 6); q.closePath(); }), c, -k, 6, 4); fill(g, path((q) => { q.moveTo(-w * 0.55, 2); q.quadraticCurveTo(-w * 0.35, -k * 0.6, 0, -k * 0.72); q.quadraticCurveTo(w * 0.35, -k * 0.6, w * 0.55, 2); q.closePath(); }), ind); } g.restore(); } };
  // Med hat på stikker ørerne ud til siden, så begge dele kan ses
  const ud = p.hat ? 0.42 : 0; if (p.hvem === 'kat') oere(38 + ud * 20, -156 + ud * 26, 0.32 + ud, 21, 38, '#ffb3c4'); if (p.hvem === 'raev') oere(37 + ud * 22, -156 + ud * 26, 0.3 + ud, 23, 42, '#8a4630'); if (p.hvem === 'kanin') oere(24 + ud * 62, -160 + ud * 40, 0.14 + ud * 1.9, 15, 66, '#ffb3c4'); if (p.hvem === 'gris') oere(40 + ud * 20, -154 + ud * 26, 0.6 + ud, 19, 28, '#ff8fa8'); if (p.hvem === 'bjoern') oere(42 + ud * 22, -158 + ud * 28, 0, 20, 0, '#e8b98a', true);
  if (h) for (const s of [-1, 1]) clay(g, circle(s * 53, -112, 11), c, -123, -101, 3);
  clay(g, path((q) => { q.moveTo(0, -172); q.bezierCurveTo(38, -172, 57, -148, 57, -120); q.bezierCurveTo(57, -90, 34, -76, 0, -76); q.bezierCurveTo(-34, -76, -57, -90, -57, -120); q.bezierCurveTo(-57, -148, -38, -172, 0, -172); }), c, -172, -76, 8);
  if (p.hvem === 'hund') for (const s of [-1, 1]) { g.save(); g.translate(s * 50, -148); g.rotate(-s * 0.25); clay(g, oval(0, 26, 16, 32), '#a86a3e', -6, 58, 5); g.restore(); }
  // Håret foran
  if (h && p.hvem !== 'krus') { const q = path((v) => { v.moveTo(-58, -118); v.bezierCurveTo(-62, -168, -30, -184, 0, -182); v.bezierCurveTo(30, -184, 62, -168, 58, -118); if (p.hvem === 'dreng' || p.hvem === 'kort') { v.quadraticCurveTo(50, -140, 34, -146); v.quadraticCurveTo(24, -132, 10, -146); v.quadraticCurveTo(-4, -130, -18, -146); v.quadraticCurveTo(-34, -134, -40, -142); v.quadraticCurveTo(-54, -136, -58, -118); } else { v.quadraticCurveTo(48, -146, 8, -154); v.quadraticCurveTo(-42, -146, -58, -118); } v.closePath(); }); clay(g, q, h, -184, -118, 6); }
  if (p.hvem === 'krus' && h) clay(g, path((v) => { v.moveTo(-54, -128); v.bezierCurveTo(-50, -176, 50, -176, 54, -128); v.quadraticCurveTo(40, -142, 27, -136); v.quadraticCurveTo(13, -148, 0, -138); v.quadraticCurveTo(-13, -148, -27, -136); v.quadraticCurveTo(-40, -142, -54, -128); }), h, -170, -126, 4);
  if (p.hvem === 'raev') for (const s of [-1, 1]) clay(g, path((q) => { q.moveTo(s * 56, -118); q.quadraticCurveTo(s * 22, -112, 0, -92); q.quadraticCurveTo(s * 20, -76, s * 34, -82); q.quadraticCurveTo(s * 56, -92, s * 56, -118); }), '#fff6e6', -118, -78, 3);
  // Ansigtet: sure bryn og nedadvendt mund mod smil og bløde bryn
  const ey = -120, sur = p.sur && !l.glad, sov = !!l.sover; if (sov) for (const s of [-1, 1]) line(g, INK, 4.5, (q) => { q.moveTo(s * 23 - 10, ey); q.quadraticCurveTo(s * 23, ey + 9, s * 23 + 10, ey); }); else eyes(g, 0, ey, 46, 10.5, { blink: blinkAt(t, l.seed), happy: l.glad, look: l.blik });
  if (!h) { if (p.hvem === 'gris') { clay(g, oval(0, -102, 17, 12), '#ff92a8', -114, -90, 3); for (const s of [-1, 1]) fill(g, oval(s * 6, -102, 3, 4.6), '#c0506c'); } else { if (p.hvem !== 'raev') fill(g, oval(0, -96, 23, 15), light(c, 0.55)); fill(g, oval(0, -105, 8, 6), p.hvem === 'kanin' || p.hvem === 'kat' ? '#ff7f9a' : INK); } } else line(g, dark(c, 0.2), 3.4, (q) => { q.moveTo(-3, -107); q.quadraticCurveTo(3, -102, 5, -107); });
  if (sur && !sov) { for (const s of [-1, 1]) line(g, '#3b2f4a', 7.5, (q) => { q.moveTo(s * 38, ey - 25); q.lineTo(s * 12, ey - 14); }); line(g, INK, 5, (q) => { q.moveTo(-13, -84); q.quadraticCurveTo(0, -96, 13, -84); }); }
  else if (l.glad || l.mund) { fill(g, path((q) => { q.moveTo(-15, -95); q.quadraticCurveTo(0, -90, 15, -95); q.quadraticCurveTo(12, -76, 0, -76); q.quadraticCurveTo(-12, -76, -15, -95); }), '#8c2f45'); fill(g, oval(0, -81, 7, 4), '#ff7f8f'); }
  else line(g, INK, 5, (q) => { q.moveTo(-15, -95); q.quadraticCurveTo(0, -80, 15, -95); });
  if (!sur) cheeks(g, 0, -100, 78, 14);
  if (p.briller) brillerne(g, 0, ey, 46, 20); if (p.hat) { g.save(); g.translate(0, -160); hatten(g); g.restore(); }
}
/** Bowlerhatten, origo midt på skyggen. */
export function hatten(g: G) { clay(g, path((q) => { q.moveTo(-40, 0); q.bezierCurveTo(-44, -52, -26, -60, 0, -60); q.bezierCurveTo(26, -60, 44, -52, 40, 0); q.closePath(); }), '#6a4fb0', -60, 0, 7); fill(g, box(-41, -17, 82, 14, 3), '#ffcb3a'); clay(g, box(-62, -7, 124, 17, 9), '#5a4199', -7, 10, 4); gloss(g, -20, -44, 9, 5); }
export function brillerne(g: G, x: number, y: number, gap: number, r: number) { for (const s of [-1, 1]) { g.fillStyle = 'rgba(225,245,255,.32)'; g.beginPath(); g.arc(x + (s * gap) / 2, y, r, 0, TAU); g.fill(); line(g, '#2c2140', 6.5, (q) => q.arc(x + (s * gap) / 2, y, r, 0, TAU)); line(g, '#2c2140', 6, (q) => { q.moveTo(x + s * (gap / 2 + r), y - 3); q.lineTo(x + s * (gap / 2 + r + 11), y - 8); }); line(g, 'rgba(255,255,255,.8)', 3.5, (q) => q.arc(x + (s * gap) / 2, y, r * 0.62, Math.PI * 1.1, Math.PI * 1.5)); } line(g, '#2c2140', 6, (q) => { q.moveTo(x - gap / 2 + r - 1, y - 3); q.quadraticCurveTo(x, y - 9, x + gap / 2 - r + 1, y - 3); }); }

export type Tegn = 'hat' | 'briller' | 'dyr' | 'menneske' | 'glad' | 'sur' | Farve | 'yderst' | 'ved.hat' | 'ved.briller' | 'mellem.dyr' | 'ved.sur';
/** Billedet på et sporkort: ca. 90 × 90 med origo i midten. */
export function tegnet(g: G, k: Tegn) {
  const lille = (x: number, f: () => void, s = 1) => { g.save(); g.translate(x, 0); g.scale(s, s); f(); g.restore(); }, mand = (x: number, c: string, y = 12) => { clay(g, box(x - 11, y, 22, 24, 9), c, y, y + 24, 3); clay(g, circle(x, y - 10, 11), c, y - 21, y + 1, 3); };
  if (k === 'hat') { g.translate(0, 22); g.scale(0.8, 0.8); hatten(g); }
  else if (k === 'briller') { g.scale(0.94, 0.94); brillerne(g, 0, 4, 48, 20); }
  else if (k === 'dyr') { const c = '#c98f62'; clay(g, oval(0, 15, 25, 21), c, -6, 36, 5); for (const [x, y] of [[-30, -6], [-11, -24], [11, -24], [30, -6]]) clay(g, oval(x, y, 10, 13), c, y - 13, y + 13, 3); }
  else if (k === 'menneske') { g.translate(0, 74); g.scale(0.62, 0.62); person(g, { hvem: 'pige', hat: false, briller: false, sur: false, farve: 'roed' }, { t: 0.4 }); }
  else if (k === 'glad' || k === 'sur') { clay(g, circle(0, 0, 40), '#ffd45e', -40, 40, 6); for (const s of [-1, 1]) { fill(g, oval(s * 14, -6, 5, 7), INK); if (k === 'sur') line(g, INK, 6, (q) => { q.moveTo(s * 25, -24); q.lineTo(s * 8, -16); }); } if (k === 'glad') { line(g, INK, 6, (q) => { q.moveTo(-18, 10); q.quadraticCurveTo(0, 30, 18, 10); }); cheeks(g, 0, 8, 56, 10); } else line(g, INK, 6, (q) => { q.moveTo(-14, 24); q.quadraticCurveTo(0, 10, 14, 24); }); }
  else if (k in TROEJE) { const c = TROEJE[k as Farve]; for (const s of [-1, 1]) clay(g, poly(s * 20, -28, s * 46, -4, s * 34, 10, s * 18, -4), c, -30, 12, 4); clay(g, path((q) => { q.moveTo(-26, -32); q.quadraticCurveTo(0, -20, 26, -32); q.lineTo(28, 34); q.quadraticCurveTo(0, 42, -28, 34); q.closePath(); }), c, -34, 40, 6); for (const y of [2, 22]) line(g, light(c, 0.45), 5, (q) => { q.moveTo(-26, y); q.quadraticCurveTo(0, y + 7, 26, y); }); }
  else {
    g.scale(1.16, 1.16); g.translate(k.startsWith('ved') ? 2 : 0, -4); const S = '#ffb51f', a = '#b9c4dd'; // pladsen: den gule er den, vi leder efter
    if (k === 'yderst') { mand(-31, S); mand(-10, a); mand(11, a); mand(32, S); line(g, S, 5, (q) => { q.moveTo(-31, -26); q.lineTo(-31, -18); q.moveTo(32, -26); q.lineTo(32, -18); }); }
    else if (k === 'mellem.dyr') { mand(0, S, 8); for (const s of [-1, 1]) lille(s * 31, () => tegnet(g, 'dyr'), 0.42); }
    else { mand(-18, S); mand(16, a); g.save(); if (k === 'ved.hat') { g.translate(16, -4); g.scale(0.46, 0.46); hatten(g); } else if (k === 'ved.briller') { g.translate(16, 2); g.scale(0.46, 0.46); brillerne(g, 0, 0, 46, 20); } else { g.translate(16, 2); g.scale(0.42, 0.42); tegnet(g, 'sur'); } g.restore(); }
  }
}
