import type { G } from '../engine/scene';
import { starPath } from '../engine/particles';
import { box, circle, clay, fill, gloss, line, path } from '../art/kit';
import { TAU, dark, light } from '../engine/util';

/** Tøjets byggeklodser: stof med mønster, sko, hatte. Alt tegnes i kroppens mål: fødder i (±21, 0), skuldre i (±30, −132), hals i −148. */
export type Moenster = 'stribet' | 'prikket' | 'stjernet' | 'hjerter' | 'ternet';
const hjerte = (g: G, x: number, y: number, r: number) => { g.beginPath(); g.moveTo(x, y + r); g.bezierCurveTo(x - r * 1.7, y - r * 0.3, x - r * 0.7, y - r * 1.4, x, y - r * 0.4); g.bezierCurveTo(x + r * 0.7, y - r * 1.4, x + r * 1.7, y - r * 0.3, x, y + r); g.fill(); };
export function moenster(g: G, p: Path2D, m: Moenster, c: string, y0: number, y1: number) {
  g.save(); g.clip(p); g.fillStyle = c; g.globalAlpha *= 0.94;
  if (m === 'stribet') for (let y = Math.floor(y0 / 20) * 20; y < y1; y += 20) g.fillRect(-140, y, 280, 9);
  else if (m === 'ternet') { g.globalAlpha *= 0.55; for (let y = Math.floor(y0 / 26) * 26; y < y1; y += 26) g.fillRect(-140, y, 280, 12); for (let x = -136; x < 140; x += 26) g.fillRect(x, y0 - 10, 12, y1 - y0 + 20); }
  else { const st = m === 'prikket' ? 19 : 25; for (let j = 0, y = Math.floor(y0 / st) * st; y < y1 + st; y += st, j++) for (let x = -7 * st + ((Math.round(y / st) & 1) * st) / 2; x < 140; x += st) { if (m === 'prikket') { g.beginPath(); g.arc(x, y, 5, 0, TAU); g.fill(); } else if (m === 'hjerter') hjerte(g, x, y, 6); else { g.save(); g.translate(x, y); starPath(g, 8.5); g.fill(); g.restore(); } } }
  g.restore();
}
export function stof(g: G, p: Path2D, c: string, y0: number, y1: number, m?: Moenster, c2 = '#fffaf0', d?: number) { clay(g, p, c, y0, y1, d); if (m) moenster(g, p, m, c2, y0, y1); }

// ---- Krop ----
export const TROEJE = box(-40, -147, 80, 95, [28, 28, 13, 13]), JAKKE = box(-46, -148, 92, 100, [30, 30, 20, 20]);
export const KJOLE = path((q) => { q.moveTo(-27, -146); q.bezierCurveTo(-36, -110, -60, -72, -63, -48); q.quadraticCurveTo(0, -31, 63, -48); q.bezierCurveTo(60, -72, 36, -110, 27, -146); q.closePath(); });
export const BALKJOLE = path((q) => { q.moveTo(-27, -146); q.quadraticCurveTo(-30, -112, -33, -100); q.bezierCurveTo(-74, -70, -78, -34, -76, -16); q.quadraticCurveTo(0, 4, 76, -16); q.bezierCurveTo(78, -34, 74, -70, 33, -100); q.quadraticCurveTo(30, -112, 27, -146); q.closePath(); });
export const BADE = path((p) => { p.moveTo(-25, -140); p.quadraticCurveTo(-40, -90, -35, -58); p.quadraticCurveTo(-24, -46, -10, -44); p.lineTo(10, -44); p.quadraticCurveTo(24, -46, 35, -58); p.quadraticCurveTo(40, -90, 25, -140); p.quadraticCurveTo(0, -120, -25, -140); });
export const krave = (g: G, c = '#fffaf0') => { for (const s of [-1, 1]) clay(g, path((q) => { q.moveTo(0, -143); q.lineTo(s * 28, -153); q.quadraticCurveTo(s * 37, -140, s * 18, -130); q.closePath(); }), c, -153, -130, 2); };
export const kant = (g: G, c: string) => clay(g, box(-31, -154, 62, 16, 8), c, -154, -138, 2);
export const knapper = (g: G, c: string, x = 0, ys = [-120, -94, -68]) => { for (const y of ys) clay(g, circle(x, y, 5.5), c, y - 5, y + 5, 1); };
export const lyn = (g: G, c = '#fffaf0') => line(g, c, 5, (q) => { q.moveTo(0, -138); q.lineTo(0, -53); });
/** Bukser: hofte og to ben. ned = hvor langt de går (1 = til anklen). */
export function bukser(g: G, c: string, ned = 1, m?: Moenster, c2?: string) {
  const y1 = -62 + 56 * ned, r = Math.min(8, (y1 + 56) * 0.6), p = path((q) => { q.moveTo(-36, -88); q.lineTo(36, -88); q.lineTo(38, y1 - r); q.quadraticCurveTo(38, y1, 38 - r, y1); q.lineTo(5 + r, y1); q.quadraticCurveTo(5, y1, 5, y1 - r); q.lineTo(4, -54); q.quadraticCurveTo(0, -58, -4, -54); q.lineTo(-5, y1 - r); q.quadraticCurveTo(-5, y1, -5 - r, y1); q.lineTo(-38 + r, y1); q.quadraticCurveTo(-38, y1, -38, y1 - r); q.closePath(); });
  stof(g, p, c, -88, y1, m, c2, 4); fill(g, box(-36, -88, 72, 8, 3), 'rgba(59,47,74,.14)'); line(g, 'rgba(59,47,74,.14)', 2.5, (q) => { q.moveTo(0, -80); q.lineTo(0, -58); });
}
// ---- Fødder: s er siden, og foden står i (s·21, 0) ----
const Q = (s: number, a: number, b: number) => (s > 0 ? a : b);
export function stoevle(g: G, s: number, c: string, o: { h?: number; kant?: string; saal?: string; m?: Moenster; bred?: number } = {}) {
  const x = s * 21, h = o.h ?? 48, b = o.bred ?? 16, p = path((p) => { p.moveTo(x - b, -h); p.lineTo(x + b, -h); p.lineTo(x + b, -20); p.quadraticCurveTo(x + Q(s, 33, 18), -17, x + Q(s, 32, 17), -5); p.quadraticCurveTo(x + Q(s, 31, 16), 4, x + 8, 4); p.lineTo(x - 8, 4); p.quadraticCurveTo(x - Q(s, 16, 31), 4, x - Q(s, 17, 32), -5); p.quadraticCurveTo(x - Q(s, 18, 33), -17, x - b, -20); p.closePath(); });
  stof(g, p, c, -h, 5, o.m, undefined, 4); if (o.saal) { g.save(); g.clip(p); fill(g, box(x - 40, -3, 80, 9, 0), o.saal); g.restore(); } if (o.kant) clay(g, box(x - b - 4, -h - 6, b * 2 + 8, 15, 8), o.kant, -h - 6, -h + 9, 2);
}
export function sko(g: G, s: number, c: string, o: { stor?: number; snude?: string; rem?: string; pynt?: string } = {}) {
  const k = o.stor ?? 1, x = s * 21 + s * 6 * k, p = path((q) => { q.ellipse(x, -9 * Math.sqrt(k), 23 * k, 13 * Math.sqrt(k), 0, 0, TAU); }); clay(g, p, c, -22, 5, 3); g.save(); g.clip(p); if (o.snude) fill(g, circle(x + s * 17 * k, -7, 13 * k), o.snude); fill(g, box(x - 60, -1, 120, 8, 0), 'rgba(59,47,74,.28)'); g.restore(); gloss(g, x - 6, -15 * Math.sqrt(k), 7, 3, -0.2, 0.4);
  if (o.rem) line(g, o.rem, 5, (q) => { q.moveTo(s * 21 - 12, -17); q.quadraticCurveTo(s * 21, -25, s * 21 + 12, -17); }); if (o.pynt) clay(g, circle(x + s * 4, -17 * Math.sqrt(k), 6), o.pynt, -23, -11, 1);
}
/** Strømpe med hæl. h = hvor højt den går. */
export function sok(g: G, s: number, c: string, h: number, m?: Moenster, c2?: string) { const x = s * 21; stof(g, path((p) => { p.moveTo(x - 13, -h); p.lineTo(x + 13, -h); p.lineTo(x + 13, -14); p.quadraticCurveTo(x + Q(s, 27, 13), -13, x + Q(s, 27, 13), -5); p.quadraticCurveTo(x + Q(s, 26, 12), 3, x, 3); p.quadraticCurveTo(x - Q(s, 12, 26), 3, x - Q(s, 13, 27), -5); p.quadraticCurveTo(x - Q(s, 13, 27), -13, x - 13, -14); p.closePath(); }), c, -h, 3, m, c2, 3); clay(g, box(x - 15, -h - 3, 30, 11, 5), light(c, 0.35), -h - 3, -h + 8, 2); }

// ---- Hovedet: origo er halsen, øjnene er i −48, issen i −130 ----
export const pul = (g: G, c: string, m?: Moenster, c2?: string, top = -158) => stof(g, path((p) => { p.moveTo(-73, -84); p.bezierCurveTo(-71, top - 6, 71, top - 6, 73, -84); p.quadraticCurveTo(0, -100, -73, -84); }), c, -146, -80, m, c2, 5);
export const kvast = (g: G, x: number, y: number, r: number, c: string) => clay(g, circle(x, y, r), c, y - r, y + r, r * 0.22);
export const skygge = (g: G, c: string, bred = 92) => clay(g, path((p) => { p.moveTo(-bred, -74); p.quadraticCurveTo(0, -112, bred, -74); p.quadraticCurveTo(bred - 8, -60, 62, -68); p.quadraticCurveTo(0, -92, -62, -68); p.quadraticCurveTo(8 - bred, -60, -bred, -74); }), c, -100, -62, 4);
export function brille(g: G, c: string, glas: string, r = 24, rem = c) { line(g, rem, 6, (q) => { q.moveTo(-66, -54); q.lineTo(66, -54); }); for (const s of [-1, 1]) { clay(g, circle(s * 27, -47, r), c, -47 - r, -47 + r, 2); fill(g, circle(s * 27, -47, r - 6.5), glas); gloss(g, s * 27 - 6, -54, 6, 3.5, -0.6, 0.6); } }
/** Kappe bag ryggen. */
export const kappe = (g: G, t: number, c: string, inde = dark(c, 0.2), m?: Moenster) => { const v = Math.sin(t * 2.2) * 7; stof(g, path((p) => { p.moveTo(-34, -146); p.bezierCurveTo(-62, -104, -88 + v, -50, -92 + v, -16); p.quadraticCurveTo(-46, -28 + v, 0, -14); p.quadraticCurveTo(46, -28 - v, 92 + v, -16); p.bezierCurveTo(88 + v, -50, 62, -104, 34, -146); p.closePath(); }), c, -146, -14, m, undefined, 6); fill(g, path((p) => { p.moveTo(-30, -130); p.lineTo(30, -130); p.lineTo(46, -34); p.lineTo(-46, -34); p.closePath(); }), inde); };
export const vinge = (g: G, t: number, c: string, c2: string) => { for (const s of [-1, 1]) { g.save(); g.translate(s * 16, -112); g.rotate(s * (0.1 + Math.sin(t * 5) * 0.13)); clay(g, path((p) => { p.moveTo(0, 0); p.bezierCurveTo(s * 30, -84, s * 104, -92, s * 100, -36); p.bezierCurveTo(s * 96, 0, s * 50, 10, 0, 0); }), c, -78, 4, 4); clay(g, path((p) => { p.moveTo(0, 0); p.bezierCurveTo(s * 50, 4, s * 86, 24, s * 70, 56); p.bezierCurveTo(s * 50, 80, s * 14, 44, 0, 0); }), c2, 0, 66, 4); fill(g, circle(s * 70, -46, 9), 'rgba(255,255,255,.7)'); fill(g, circle(s * 48, 34, 7), 'rgba(255,255,255,.7)'); g.restore(); } };
