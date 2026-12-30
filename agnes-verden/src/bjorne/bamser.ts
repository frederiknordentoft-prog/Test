/** Bjørnefamilien: fem størrelser, fem personligheder. Origo ved fødderne; 250 høj ved skala 1. */
import type { G } from '../engine/scene';
import { heartPath } from '../engine/particles';
import { PAL, blinkAt, box, cheeks, circle, clay, eyes, fill, gloss, line, mouth, oval, path, poly, shadow, sprite } from '../art/kit';
import { TAU, dark, light } from '../engine/util';

export type Hvem = 'bitte' | 'bo' | 'bella' | 'brumme' | 'bulder';
/** Fra mindst til størst. */
export const FAMILIE: Hvem[] = ['bitte', 'bo', 'bella', 'brumme', 'bulder'];
export const STR: Record<Hvem, number> = { bitte: 0.45, bo: 0.59, bella: 0.75, brumme: 0.93, bulder: 1.13 };
/** Vægt på vippen: præcis 1–5, så to små kan veje det samme som en stor. */
export const VAEGT: Record<Hvem, number> = { bitte: 1, bo: 2, bella: 3, brumme: 4, bulder: 5 };
export const PELS: Record<Hvem, string> = { bitte: '#efc995', bo: '#c9793f', bella: '#dc9f6b', brumme: '#a9683f', bulder: '#8d7268' };
export const STEMME: Record<Hvem, string> = { bitte: 'mus', bo: 'nisse', bella: 'prinsesse', brumme: 'monster', bulder: 'trold' };

export type Moenster = 'ens' | 'prikker' | 'striber';
export type Ting = 'hue' | 'skaal' | 'ballon' | 'bold' | 'toerklaede' | 'krus' | 'paraply' | 'krone';
export interface Stil { c: string; m?: Moenster }
/** k = ekstra størrelse, når tingen med vilje ikke passer til bjørnen. */
export interface Paa { t: Ting; s: Stil; k?: number }
export interface BLiv {
  t: number; seed?: number; look?: { x: number; y: number }; happy?: boolean; open?: number;
  /** 0–1. */ sover?: number; gab?: number; /** Armene op over hovedet, 0–1. */ op?: number; sid?: boolean; gaar?: number; /** Uden kasket. */ bar?: boolean;
}
/** Hvor tingen sidder: x, y og hvor stor den er i forhold til bjørnen. */
export const SIDDER: Record<Ting, [number, number, number]> = { hue: [0, -224, 1], skaal: [0, -62, 0.95], ballon: [96, -238, 1], bold: [0, -62, 0.95], toerklaede: [0, -112, 1], krus: [70, -72, 0.9], paraply: [74, -226, 1.05], krone: [0, -224, 1] };

export function bamse(g: G, k: Hvem, l: BLiv, paa: Paa[] = [], foran?: (g: G) => void) {
  const c = PELS[k], sv = l.sover ?? 0, gab = l.gab ?? 0, op = l.op ?? (l.happy ? 1 : 0), t = l.t + (l.seed ?? 0), b = Math.sin(t * (sv > 0.5 ? 1.1 : 2)) * (sv > 0.5 ? 3.5 : 2), lys = light(c, 0.55);
  const f = { look: l.look, blink: sv > 0.5 || gab > 0.3 ? 1 : blinkAt(l.t, l.seed), happy: l.happy && gab < 0.3 }, har = (q: Ting) => paa.find((p) => p.t === q), ting = (q: Ting) => { const p = har(q); if (!p) return; const [x, y, s0] = SIDDER[q], s = s0 * (p.k ?? 1); g.save(); g.translate(x + (s - s0) * 20, y - Math.max(0, s - s0) * 95); g.scale(s, s); if (q === 'ballon') g.rotate(Math.sin(t * 2) * 0.08); tingen(g, q, p.s); g.restore(); };
  if (!l.sid) shadow(g, 0, 0, 86);
  if (k === 'bella') for (const s of [-1, 1]) clay(g, path((p) => { p.moveTo(0, -78); p.lineTo(s * 88, -44); p.quadraticCurveTo(s * 70, -26, s * 44, -30); p.quadraticCurveTo(s * 24, -22, 0, -30); p.closePath(); }), '#ffb7d2', -78, -24, 4); // balletskørtet bagtil
  for (const s of [-1, 1]) { const lo = Math.max(0, Math.sin(t * 9 + s * 1.57)) * -14 * (l.gaar ?? 0); clay(g, oval(s * (l.sid ? 50 : 38), -16 + lo, 30, 21), c, -37, 5, 5); fill(g, oval(s * (l.sid ? 53 : 41), -14 + lo, 15, 11), lys); }
  clay(g, oval(0, -72, 66, 62 + b * 0.4), c, -134, -10, 8); fill(g, oval(0, -64, 41, 42 + b * 0.4), lys);
  if (k === 'brumme') { fill(g, circle(-14, -44, 5), dark(lys, 0.16)); fill(g, circle(16, -66, 4), dark(lys, 0.16)); fill(g, oval(4, -52, 5, 6), dark(c, 0.1)); }
  if (k === 'bella') { clay(g, path((p) => { p.moveTo(-60, -76); p.quadraticCurveTo(0, -56, 60, -76); p.quadraticCurveTo(82, -56, 80, -44); for (let i = 0; i < 5; i++) p.quadraticCurveTo(64 - i * 32, -26, 48 - i * 32, -42); p.quadraticCurveTo(-82, -56, -60, -76); }), '#ff9fc4', -78, -26, 5); }
  const arm = (s: number) => { g.save(); g.translate(s * 56, -108); g.rotate(-s * (0.45 + op * (1.85 + Math.sin(t * 13 + s) * 0.22) + (sv > 0.5 ? -0.3 : 0))); clay(g, oval(0, 27, 18, 34), c, -7, 61, 5); g.restore(); };
  if (op < 0.5) { arm(-1); arm(1); }
  ting('toerklaede');
  g.save(); g.translate(0, b); if (sv > 0.02) { g.translate(0, -150); g.rotate(0.2 * sv); g.translate(0, 150 + 12 * sv); }
  for (const s of [-1, 1]) { clay(g, circle(s * 47, -218, 21), c, -239, -197, 4); fill(g, circle(s * 47, -217, 11), '#ffb3a0'); }
  clay(g, oval(0, -172, 67, 58), c, -230, -114, 8);
  if (k === 'bulder') { for (const s of [-1, 1]) clay(g, oval(s * 30, -207, 17, 7, s * 0.25), '#d8cdc8', -215, -199, 2); }
  clay(g, oval(0, -150, 32, 24), k === 'bulder' ? '#e6dcd6' : light(c, 0.6), -174, -126, 3);
  eyes(g, 0, -182, 58, 9.5, f); cheeks(g, 0, -158, 94, 16);
  if (k === 'bulder') { for (const s of [-1, 1]) { g.lineWidth = 5; g.strokeStyle = '#5a6b9a'; g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.arc(s * 29, -181, 20, 0, TAU); g.fill(); g.stroke(); } line(g, '#5a6b9a', 5, (q) => { q.moveTo(-9, -183); q.quadraticCurveTo(0, -189, 9, -183); }); }
  if (k === 'bella') for (const s of [-1, 1]) line(g, '#4a3a4f', 3.4, (q) => { q.moveTo(s * 37, -188); q.lineTo(s * 44, -195); q.moveTo(s * 39, -183); q.lineTo(s * 47, -186); });
  const aab = Math.max(gab, l.open ?? 0);
  if (k === 'bitte' && aab < 0.1 && !l.happy) { clay(g, oval(0, -146, 19, 14), '#7fd0f7', -160, -132, 3); g.lineWidth = 5; g.strokeStyle = '#ffcb3a'; g.beginPath(); g.arc(0, -138, 9, 0.2, Math.PI - 0.2); g.stroke(); clay(g, circle(0, -147, 7), '#fffaf0', -154, -140, 1.5); }
  else mouth(g, 0, -149, 20 + gab * 14, aab);
  clay(g, oval(0, -163, 13, 9), '#4a3a4f', -172, -154, 2); gloss(g, -4, -166, 4, 2);
  if (k === 'bo') { fill(g, circle(-34, -160, 2.6), dark(c, 0.2)); fill(g, circle(-42, -154, 2.6), dark(c, 0.2)); fill(g, circle(36, -160, 2.6), dark(c, 0.2)); fill(g, circle(43, -153, 2.6), dark(c, 0.2)); }
  // Hver sin ting på hovedet, når der ikke er plads til hue eller krone
  if (!har('hue') && !har('krone')) {
    if (k === 'bella') { g.save(); g.translate(36, -224); g.rotate(0.3); for (const s of [-1, 1]) clay(g, path((p) => { p.moveTo(0, 0); p.bezierCurveTo(s * 12, -26, s * 36, -24, s * 34, 0); p.bezierCurveTo(s * 36, 20, s * 12, 20, 0, 0); }), '#ff6fa8', -22, 16, 3); clay(g, circle(0, -1, 9), '#ff4f92', -10, 8, 2); g.restore(); }
    if (k === 'bo' && !l.bar) { clay(g, path((p) => { p.moveTo(-46, -208); p.bezierCurveTo(-44, -254, 44, -254, 46, -208); p.quadraticCurveTo(0, -222, -46, -208); }), PAL.green, -246, -208, 4); clay(g, path((p) => { p.moveTo(-44, -214); p.quadraticCurveTo(-88, -220, -84, -204); p.quadraticCurveTo(-62, -200, -42, -206); p.closePath(); }), dark(PAL.green, 0.12), -218, -202, 2); fill(g, circle(0, -242, 5), '#fffaf0'); }
    if (k === 'bitte') line(g, c, 7, (q) => { q.moveTo(-3, -226); q.quadraticCurveTo(-10, -246, 4, -248); q.quadraticCurveTo(14, -244, 6, -236); });
  }
  ting('hue'); ting('krone'); foran?.(g);
  g.restore();
  if (op >= 0.5) { arm(-1); arm(1); }
  for (const q of ['skaal', 'bold', 'krus', 'ballon', 'paraply'] as Ting[]) ting(q);
}

/** Mønstret kan kendes på formen, ikke kun på farven. */
function stof(g: G, p: Path2D, s: Stil, y0: number, y1: number, d: number) {
  clay(g, p, s.c, y0, y1, d); if (!s.m || s.m === 'ens') return; g.save(); g.clip(p);
  if (s.m === 'prikker') { for (let y = y0 + 8, k = 0; y < y1 + 10; y += 17, k++) for (let x = -60 + (k % 2) * 13; x < 64; x += 26) fill(g, circle(x, y, 5.4), 'rgba(255,250,240,.92)'); }
  else for (let y = y0 + 4; y < y1 + 12; y += 20) line(g, 'rgba(255,250,240,.9)', 8, (q) => { q.moveTo(-70, y); q.quadraticCurveTo(0, y + 12, 70, y); });
  g.restore();
}
/** En ting, centreret, ca. 100 stor ved skala 1. */
export function tingen(g: G, k: Ting, s: Stil) {
  sprite(g, `bjorne-t-${k}${s.c}${s.m ?? ''}`, 170, 220, (q) => {
    if (k === 'hue') { stof(q, path((p) => { p.moveTo(-42, 24); p.quadraticCurveTo(-40, -48, 0, -52); p.quadraticCurveTo(40, -48, 42, 24); p.quadraticCurveTo(0, 12, -42, 24); }), s, -52, 24, 5); clay(q, path((p) => { p.moveTo(-47, 14); p.quadraticCurveTo(0, 0, 47, 14); p.quadraticCurveTo(52, 30, 44, 33); p.quadraticCurveTo(0, 20, -44, 33); p.quadraticCurveTo(-52, 30, -47, 14); }), light(s.c, 0.55), 2, 33, 3); clay(q, circle(0, -56, 14), light(s.c, 0.55), -70, -42, 3); }
    else if (k === 'krone') { clay(q, path((p) => { p.moveTo(-44, 26); p.lineTo(-50, -26); p.lineTo(-24, -4); p.lineTo(0, -42); p.lineTo(24, -4); p.lineTo(50, -26); p.lineTo(44, 26); p.quadraticCurveTo(0, 14, -44, 26); }), '#ffcb3a', -42, 26, 5); for (const [x, y] of [[-50, -30], [0, -46], [50, -30]]) clay(q, circle(x, y, 7), s.c, y - 7, y + 7, 1.5); for (const x of [-22, 0, 22]) fill(q, circle(x, 9 - Math.abs(x) * 0.02, 6), s.c); }
    else if (k === 'skaal') { fill(q, oval(0, -10, 47, 14), dark(s.c, 0.25)); clay(q, oval(0, -13, 40, 12), '#f6d9a0', -25, -1, 2); stof(q, path((p) => { p.moveTo(-50, -10); p.bezierCurveTo(-46, 44, 46, 44, 50, -10); p.bezierCurveTo(30, 6, -30, 6, -50, -10); }), s, -10, 36, 5); if (!s.m) { q.save(); q.translate(0, 18); q.beginPath(); heartPath(q, 9); q.fillStyle = light(s.c, 0.65); q.fill(); q.restore(); } }
    else if (k === 'krus') { line(q, dark(s.c, 0.08), 10, (p) => p.arc(32, 4, 17, -1.3, 1.5)); stof(q, box(-34, -30, 66, 66, [8, 8, 20, 20]), s, -30, 36, 5); fill(q, oval(-1, -30, 32, 9), dark(s.c, 0.2)); fill(q, oval(-1, -29, 26, 6.5), '#8a5a3b'); fill(q, circle(-8, -31, 5), '#fffaf0'); fill(q, circle(5, -28, 4), '#fffaf0'); }
    else if (k === 'bold') { const p = circle(0, 0, 45); stof(q, p, s, -45, 45, 7); if (!s.m) { q.save(); q.clip(p); line(q, '#fff6e6', 10, (c) => { c.moveTo(-60, 4); c.quadraticCurveTo(0, 24, 60, 4); }); q.restore(); } gloss(q, -18, -20, 11, 7); }
    else if (k === 'ballon') { line(q, 'rgba(59,47,74,.5)', 3, (p) => { p.moveTo(0, 38); p.quadraticCurveTo(8, 70, -6, 104); }); stof(q, oval(0, -8, 41, 47), s, -55, 39, 7); clay(q, poly(-8, 45, 8, 45, 0, 34), s.c, 34, 45, 1); gloss(q, -16, -26, 7, 14, 0.4); }
    else if (k === 'paraply') { line(q, '#a9714b', 7, (p) => { p.moveTo(0, -40); p.lineTo(0, 84); p.quadraticCurveTo(2, 100, 15, 95); }); stof(q, path((p) => { p.moveTo(-72, 4); p.bezierCurveTo(-64, -72, 64, -72, 72, 4); p.quadraticCurveTo(54, -10, 36, 4); p.quadraticCurveTo(18, -10, 0, 4); p.quadraticCurveTo(-18, -10, -36, 4); p.quadraticCurveTo(-54, -10, -72, 4); }), s, -54, 4, 6); clay(q, circle(0, -56, 6), '#ffcb3a', -62, -50, 1.5); }
    else { stof(q, path((p) => { p.moveTo(18, 4); p.lineTo(46, 0); p.lineTo(52, 54); p.quadraticCurveTo(38, 60, 24, 56); p.closePath(); }), s, 0, 58, 3); for (const x of [29, 37, 45]) line(q, light(s.c, 0.3), 4, (p) => { p.moveTo(x, 56); p.lineTo(x + 1, 66); }); stof(q, path((p) => { p.moveTo(-52, -16); p.quadraticCurveTo(0, 6, 52, -16); p.quadraticCurveTo(60, 4, 48, 12); p.quadraticCurveTo(0, 32, -48, 12); p.quadraticCurveTo(-60, 4, -52, -16); }), s, -16, 26, 4); }
  }, 1.1);
}
/** Et Z, der stiger op fra en sovende bjørn. */
export function zzz(g: G, t: number) { for (let i = 0; i < 3; i++) { const p = (t * 0.35 + i / 3) % 1; g.save(); g.globalAlpha *= Math.sin(p * Math.PI) * 0.9; g.translate(p * 40 + Math.sin(p * 9) * 6, -p * 80); line(g, '#ffffff', 4 + p * 4, (q) => { const r = 6 + p * 9; q.moveTo(-r, -r); q.lineTo(r, -r); q.lineTo(-r, r); q.lineTo(r, r); }); g.restore(); } }
/** Et bjørneansigt som ikon til kort og bobler, ca. 100 bredt. */
export function ansigtet(g: G, k: Hvem, t = 0.5) { sprite(g, 'bjorne-ans' + k, 180, 190, (q) => { q.translate(0, 172); q.save(); q.beginPath(); q.rect(-90, -268, 180, 154); q.clip(); bamse(q, k, { t }); q.restore(); }); }
