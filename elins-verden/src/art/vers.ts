/** Rimerens små vers og den scene, der bliver levende i snekuglen, når det sidste ord falder på plads. */
import type { G } from '../engine/scene';
import type { Line } from '../lines';
import type { WordId } from '../words';
import { TAU, clamp, ease, lerp } from '../engine/util';
import { heartPath, starPath } from '../engine/particles';
import { box, circle, clay, fill, gloss, line, oval, path, poly, sprite } from './kit';
import { glow, softTree, snowPine } from './envs';
import { flower } from './things';
import { icon } from './icons';
import { FIGS } from './figures';

export type Bag = 'sne' | 'eng' | 'nat' | 'skov' | 'himmel' | 'hav' | 'stue' | 'cirkus' | 'bakke' | 'vej';
/** Kuglens indre er en cirkel med radius 200 og origo i midten. Jorden ligger ved y = 100. */
export interface Q {
  g: G; t: number; /** Sekunder, siden ordet faldt på plads. 0 = det mangler endnu. */ s: number;
  /** Et billede: midte, størrelse, drejning. */ ic: (w: WordId, x: number, y: number, k?: number, r?: number, flip?: boolean) => void;
}
export interface Vers {
  /** Ordet inde i verset og ordet til sidst. */ a: WordId; b: WordId;
  /** Rimer også, men passer ikke til historien. */ naer?: WordId[];
  /** Passer til historien, men rimer ikke. */ snyd?: WordId[];
  /** Kunne også være rigtigt: må aldrig ligge på bordet. */ forbi?: WordId[];
  bag: Bag; /** Hullet, hvor ordet mangler. */ hul: [number, number]; tegn: (q: Q) => void;
}
const pop = (s: number, d = 0.5) => (s <= 0 ? 0 : ease.back(clamp(s / d)));
const hop = (t: number, h: number, v = 7) => -Math.abs(Math.sin(t * v)) * h;
const hjerter = (q: Q, x: number, y: number) => { for (let i = 0; i < 4; i++) { const k = (q.s * 0.5 + i / 4) % 1; q.g.save(); q.g.globalAlpha *= Math.sin(k * Math.PI); q.g.translate(x + Math.sin(k * 6 + i * 2) * 26, y - k * 90); q.g.beginPath(); heartPath(q.g, 12); q.g.fillStyle = '#ff5d86'; q.g.fill(); q.g.restore(); } };
const noder = (q: Q, x: number, y: number) => { for (let i = 0; i < 3; i++) { const k = (q.s * 0.55 + i / 3) % 1; q.g.save(); q.g.globalAlpha *= Math.sin(k * Math.PI); q.g.translate(x + (i - 1) * 60 + Math.sin(k * 7) * 12, y - k * 70); fill(q.g, oval(0, 0, 9, 7, -0.4), '#6b4fc0'); line(q.g, '#6b4fc0', 4, (c) => { c.moveTo(7, -2); c.lineTo(7, -28); c.lineTo(17, -22); }); q.g.restore(); } };
const damp = (q: Q, x: number, y: number) => { for (let i = 0; i < 4; i++) { const k = (q.t * 0.4 + i / 4) % 1; q.g.save(); q.g.globalAlpha *= Math.sin(k * Math.PI) * 0.6; fill(q.g, circle(x + Math.sin(k * 5 + i * 2) * 16 + (i - 1.5) * 14, y - k * 70, 8 + k * 12), '#ffffff'); q.g.restore(); } };
const fart = (q: Q, y: number, c = 'rgba(255,255,255,.7)') => line(q.g, c, 5, (z) => { for (let i = 0; i < 5; i++) { const x = 200 - ((q.t * 420 + i * 97) % 480), yy = y + (i % 3) * 26; z.moveTo(x, yy); z.lineTo(x + 54, yy); } });

/** Versene. Nøglen er også replikken vers.<nøgle>, som slutter lige før det sidste ord. */
export const VERS = {
  hat: { a: 'kat', b: 'hat', naer: ['nat'], snyd: ['krone', 'sko'], forbi: ['skat'], bag: 'stue', hul: [0, -72], tegn: (q) => {
    const d = Math.max(0, Math.sin(q.s * 2.2)) * (q.s > 1 ? 1 : 0); q.ic('kat', 0, 44, 1.6, q.s ? Math.sin(q.t * 3) * 0.05 : 0); if (q.s) q.ic('hat', 0, lerp(-210, -22 - d * 46, ease.bounce(clamp(q.s / 0.7))), 1.75, Math.sin(q.t * 3) * 0.05 + d * 0.12);
  } },
  mus: { a: 'hus', b: 'mus', snyd: ['snegl', 'ugle'], bag: 'eng', hul: [0, 78], tegn: (q) => {
    const a = q.s * 2.1, front = Math.cos(a) > 0, m = () => q.ic('mus', Math.sin(a) * 128, 88 + Math.cos(a) * 14 + hop(q.t, 12, 11), 0.62 * pop(q.s) * (1 + Math.cos(a) * 0.14), 0, Math.cos(a) > 0); if (q.s && !front) m(); q.ic('hus', 0, 14 + (q.s ? hop(q.t, 5, 9) : 0), 1.65); if (q.s && front) m();
  } },
  gris: { a: 'is', b: 'gris', snyd: ['hest', 'raev'], bag: 'sne', hul: [66, 34], tegn: (q) => {
    const n = clamp(q.s / 3), sl = q.s ? Math.sin(q.t * 7) : 0; if (q.s) q.ic('gris', 62 - sl * 7, 34 + sl * 4, 1.4 * pop(q.s), -0.12 + sl * 0.05); q.g.save(); q.g.beginPath(); q.g.rect(-200, -90 + n * 74, 400, 300); q.g.clip(); q.ic('is', -58, 34, 1.35, sl * 0.05); q.g.restore();
    if (q.s > 1) { for (const [x, y, r] of [[44, 58, 10], [80, 62, 8], [62, 72, 9]]) fill(q.g, circle(x - sl * 7, y + sl * 4, r), '#ff8fb0'); }
  } },
  vand: { a: 'and', b: 'vand', naer: ['tand', 'mand'], bag: 'eng', hul: [-20, -92], tegn: (q) => {
    const f = ease.inOut(clamp((q.s - 0.5) / 1.6)), y = lerp(150, 34, f), g = q.g; if (q.s) { q.ic('vand', -40, -112, 1.05 * pop(q.s), 1.9 * ease.out(clamp((q.s - 0.2) / 0.5))); if (f > 0 && f < 1) line(g, '#5cbcf2', 22, (c) => { c.moveTo(14, -90); c.quadraticCurveTo(46, -60, 40, y + 20); }); }
    q.ic('and', q.s ? Math.sin(q.t * 1.3) * 70 : 0, Math.min(54, y - 42) + Math.sin(q.t * 3) * 6, 1.25, Math.sin(q.t * 3 + 1) * 0.14 * f);
    if (f > 0) { g.save(); g.globalAlpha *= 0.78; g.fillStyle = '#5cbcf2'; g.beginPath(); g.moveTo(-210, 220); for (let x = -210; x <= 210; x += 14) g.lineTo(x, y + Math.sin(x * 0.045 + q.t * 4) * 7); g.lineTo(210, 220); g.fill(); g.restore(); line(g, 'rgba(255,255,255,.75)', 5, (c) => { for (let x = -210; x <= 210; x += 14) c.lineTo(x, y + Math.sin(x * 0.045 + q.t * 4) * 7); }); }
  } },
  tand: { a: 'mand', b: 'tand', naer: ['vand'], snyd: ['sok', 'krone'], forbi: ['and'], bag: 'stue', hul: [104, 66], tegn: (q) => {
    const x = Math.sin(q.s * 1.1) * 130, ned = q.s > 0.5; q.ic('mand', q.s ? x * -0.12 : -34, 22 + (q.s ? hop(q.t, 8, 9) : 0), 1.6, q.s ? x * 0.0012 : 0); if (q.s) q.ic('tand', ned ? 104 * (1 - clamp((q.s - 0.5) * 2)) + x * clamp((q.s - 0.5) * 2) : 104, 84 + hop(q.t, 74, 6), 0.7 * pop(q.s), Math.sin(q.t * 6) * 0.3);
  } },
  stol: { a: 'sol', b: 'stol', snyd: ['sky', 'ballon'], bag: 'eng', hul: [0, 62], tegn: (q) => {
    const k = ease.bounce(clamp((q.s - 0.5) / 0.9)), v = k >= 1 ? Math.sin(q.t * 2.4) * 0.07 : 0; if (q.s) q.ic('stol', 0, 62, 1.35 * pop(q.s), v); q.ic('sol', Math.sin(v) * -70, lerp(-86, -10, k) + (q.s ? 0 : Math.sin(q.t * 2) * 6), 1.45, v * 1.4 + (q.s ? 0 : Math.sin(q.t) * 0.06));
    if (q.s > 1.5) for (let i = 0; i < 3; i++) { const u = (q.s * 0.4 + i / 3) % 1; q.g.save(); q.g.globalAlpha *= Math.sin(u * Math.PI); q.g.translate(74 + u * 40, -40 - u * 80); const r = 8 + u * 9; line(q.g, '#8a6fd0', 5, (c) => { c.moveTo(-r, -r); c.lineTo(r, -r); c.lineTo(-r, r); c.lineTo(r, r); }); q.g.restore(); }
  } },
  bog: { a: 'tog', b: 'bog', bag: 'eng', hul: [-124, 24], tegn: (q) => {
    const b = hop(q.t, 4, q.s ? 12 : 5); fart(q, -120, 'rgba(255,255,255,.55)'); q.g.save(); q.g.translate(-62, 18 + b); q.g.scale(0.62, 0.62); FIGS.dryp.draw(q.g, { t: q.t, happy: q.s > 0 }); q.g.restore(); q.ic('tog', 24, 34 + b, 1.75);
    if (q.s) q.ic('bog', -72, -38 + b + Math.sin(q.t * 2) * 3, 0.78 * pop(q.s), -0.1 + Math.sin(q.t * 2) * 0.05); damp(q, 62, -44);
  } },
  svane: { a: 'hane', b: 'svane', snyd: ['gris', 'fisk'], bag: 'sne', hul: [76, 40], tegn: (q) => {
    const k = Math.max(0, Math.sin(q.s * 1.9 - 0.8)) * (q.s ? 1 : 0); q.ic('hane', -74 + k * 24, 42, 1.3, k * 0.2, true); if (q.s) { q.ic('svane', 78 - k * 14, 40, 1.35 * pop(q.s), -k * 0.12); hjerter(q, 4, -28); }
  } },
  vest: { a: 'hest', b: 'vest', naer: ['fest'], snyd: ['hat', 'pose'], bag: 'stue', hul: [14, 86], tegn: (q) => {
    const d = q.s ? Math.sin(q.t * 5) * 0.1 : 0; if (q.s) { q.ic('vest', 12, lerp(200, 92, pop(q.s)), 1.35, d * 0.5); } q.ic('hest', 0, -30 + (q.s ? hop(q.t, 9, 5) : 0), 1.42, d); if (q.s > 0.6) { const u = Math.sin(q.t * 3); for (const [x, y] of [[-98, -50], [104, -8], [-80, 70]]) { q.g.save(); q.g.translate(x, y); q.g.rotate(q.t); q.g.globalAlpha *= Math.abs(u); starPath(q.g, 16, 0.25, 4); q.g.fillStyle = '#ffd75e'; q.g.fill(); q.g.restore(); } }
  } },
  skaal: { a: 'aal', b: 'skaal', naer: ['baal'], snyd: ['krukke', 'pose'], bag: 'stue', hul: [0, 62], tegn: (q) => {
    const v = Math.sin(q.t * 1.7) * 0.09; if (q.s) { q.ic('aal', 0, lerp(-46, 4, ease.bounce(clamp(q.s / 0.8))), 0.98, v); q.ic('skaal', 0, 70, 1.65 * pop(q.s), v); hvil(q, 70, -20); } else q.ic('aal', 0, -46 + Math.sin(q.t * 2) * 5, 1.2, v);
  } },
  lanterne: { a: 'stjerne', b: 'lanterne', snyd: ['lampe', 'krone'], bag: 'nat', hul: [70, 40], tegn: (q) => {
    const sw = Math.sin(q.t * 2) * 0.14; if (q.s) glow(q.g, 70, 40, 190 * pop(q.s), '#ffd27a', 0.8 + Math.sin(q.t * 5) * 0.08); q.ic('stjerne', -34, -26 + Math.sin(q.t * 1.6) * 6, 1.5, sw * 0.5);
    if (q.s) { q.ic('lanterne', 70, 44, 1.15 * pop(q.s), sw); for (let i = 0; i < 7; i++) { const a = i * 0.9 + 3.3, k = pop(q.s - 0.6 - i * 0.18); q.g.save(); q.g.translate(Math.cos(a) * 150, -40 + Math.sin(a) * 105); q.g.scale(k, k); q.g.rotate(q.t * 0.6 + i); starPath(q.g, 13); q.g.fillStyle = '#ffe78a'; q.g.fill(); q.g.restore(); } }
  } },
  kugle: { a: 'ugle', b: 'kugle', snyd: ['ballon', 'appelsin'], bag: 'bakke', hul: [-60, 44], tegn: (q) => {
    const u = q.s ? (q.s * 0.36) % 1 : 0, x = q.s ? lerp(-150, 170, ease.in(u) * 0.5 + u * 0.5) : -60, y = 6 + (x + 60) * 0.29; if (q.s) q.ic('kugle', x, y + 46, 1.15 * pop(q.s), q.s * 5); q.ic('ugle', x, y - 62 + (q.s ? hop(q.t, 9, 14) : 60), 1.05, q.s ? Math.sin(q.t * 11) * 0.2 : 0); if (q.s) fart(q, -80);
  } },
  oern: { a: 'bjoern', b: 'oern', snyd: ['drage', 'fugl'], bag: 'himmel', hul: [0, 62], tegn: (q) => {
    const y = Math.sin(q.t * 2.2) * 12, fl = 1 + Math.sin(q.t * 9) * 0.1; if (q.s) { fart(q, -130); q.g.save(); q.g.translate(0, 62 + y); q.g.scale(fl, 2 - fl); q.ic('oern', 0, 0, 1.75 * pop(q.s), Math.sin(q.t) * 0.08); q.g.restore(); } q.ic('bjoern', 0, -42 + y, 1.1, Math.sin(q.t) * 0.08);
  } },
  delfin: { a: 'kanin', b: 'delfin', naer: ['rosin', 'appelsin'], snyd: ['hest', 'elefant'], bag: 'hav', hul: [0, 60], tegn: (q) => {
    const a = q.s * 2.4, y = q.s ? -Math.max(0, Math.sin(a)) * 96 : 0, r = q.s ? Math.cos(a) * -0.4 : 0; q.g.save(); q.g.translate(0, 56 + y); q.g.rotate(r); if (q.s) q.ic('delfin', 0, 0, 1.55 * pop(q.s)); q.ic('kanin', -8, -86, 0.92, q.s ? -r * 0.4 : Math.sin(q.t * 2) * 0.05); q.g.restore(); bolger(q, 100);
  } },
  appelsin: { a: 'kanin', b: 'appelsin', naer: ['delfin'], forbi: ['rosin'], bag: 'eng', hul: [0, -104], tegn: (q) => {
    const h = q.s > 0.6 ? Math.abs(Math.sin(q.s * 3.4)) : 0, r = Math.sin(q.t * 4) * 0.08; q.ic('kanin', 0, 44 + (h < 0.15 && q.s > 0.6 ? 8 : 0), 1.6, q.s ? r : 0); if (q.s) q.ic('appelsin', Math.sin(q.s * 1.7) * 14, lerp(-190, -86, ease.bounce(clamp(q.s / 0.6))) - h * 48, 0.92, q.s * 3);
  } },
  sko: { a: 'ko', b: 'sko', naer: ['bro'], bag: 'eng', hul: [0, 92], tegn: (q) => {
    const d = Math.sin(q.t * 8); q.ic('ko', 0, 0 + (q.s ? hop(q.t, 16, 8) : 0), 1.6, q.s ? d * 0.09 : 0); if (q.s) { for (const s of [-1, 1]) q.ic('sko', s * 52, 98 - Math.max(0, s * d) * 34, 0.82 * pop(q.s), s * d * -0.2, s > 0); noder(q, 0, -84); }
  } },
  bro: { a: 'ko', b: 'bro', naer: ['sko'], snyd: ['pande', 'lampe'], bag: 'eng', hul: [0, 78], tegn: (q) => {
    const x = q.s ? Math.sin(q.s * 0.9 - 1.2) * 92 : 0, y = -Math.cos((x / 130) * 1.5) * 34; if (q.s) { q.g.save(); q.g.translate(0, 78); q.g.rotate(Math.sin(q.t * 7) * 0.02 + x * 0.0004); q.ic('bro', 0, 0, 2.3 * pop(q.s)); q.g.restore(); } q.ic('ko', x, q.s ? y - 12 + hop(q.t, 10, 6) : -20, 1.05, q.s ? Math.sin(q.t * 6) * 0.12 : 0);
  } },
  groed: { a: 'broed', b: 'groed', snyd: ['ost', 'fisk'], bag: 'stue', hul: [0, 66], tegn: (q) => {
    if (q.s) { q.ic('groed', 0, 58, 2.3 * pop(q.s)); damp(q, -90, -10); } const x = q.s ? Math.sin(q.t * 0.9) * 62 : 0; q.g.save(); q.g.translate(x, (q.s ? 22 : 10) + Math.sin(q.t * 2.4) * 5); q.g.rotate(Math.sin(q.t * 2) * 0.12); if (q.s) { const g = q.g; line(g, '#a9714b', 7, (c) => { c.moveTo(0, -20); c.lineTo(0, -128); }); clay(g, path((p) => { p.moveTo(5, -124); p.quadraticCurveTo(66, -88, 5, -46); }), '#ec5148', -124, -46, 4); } q.ic('broed', 0, 0, q.s ? 0.95 : 1.5); q.g.restore();
  } },
  mave: { a: 'gave', b: 'mave', snyd: ['pose', 'sko'], bag: 'stue', hul: [40, 30], tegn: (q) => {
    if (!q.s) { q.ic('gave', -70, 40 + hop(q.t, 5, 3), 1.15, Math.sin(q.t * 3) * 0.05); return; } const r = Math.sin(q.t * 13) * 0.03; q.ic('mave', 0, 26, 1.95 * pop(q.s), r); q.g.save(); q.g.globalAlpha *= 0.85 * clamp((q.s - 0.4) * 2); q.ic('gave', Math.sin(q.t * 5) * 9, 50 + Math.cos(q.t * 7) * 7, 0.52, Math.sin(q.t * 6) * 0.4); q.g.restore(); line(q.g, '#e0705a', 5, (c) => { for (const s of [-1, 1]) for (const d of [0, 16]) { c.moveTo(s * (112 + d), 24); c.quadraticCurveTo(s * (124 + d + Math.sin(q.t * 13) * 5), 48, s * (112 + d), 72); } });
  } },
  lampe: { a: 'svampe', b: 'lampe', snyd: ['paraply', 'stjerne'], bag: 'skov', hul: [66, -62], tegn: (q) => {
    if (q.s) { const g = q.g; g.save(); g.globalAlpha *= 0.55 * pop(q.s); fill(g, poly(40, -40, 100, -40, 130, 106, -110, 106), '#fff0a0'); g.restore(); } q.ic('svampe', -34, 40 + (q.s ? hop(q.t, 5, 4) : 0), 1.55, q.s ? Math.sin(q.t * 2) * 0.04 : 0); if (q.s) { q.ic('lampe', 74, -66, 1.15 * pop(q.s), Math.sin(q.t * 1.6) * 0.06); q.ic('bog', -10, 88, 0.62 * pop(q.s - 0.4)); }
  } },
  dukke: { a: 'krukke', b: 'dukke', snyd: ['mus', 'fe'], bag: 'eng', hul: [0, -62], tegn: (q) => {
    const k = q.s ? 0.5 - 0.5 * Math.cos(Math.max(0, q.s - 0.1) * 2.4) : 0; if (q.s) { q.g.save(); q.g.beginPath(); q.g.rect(-200, -220, 400, 252); q.g.clip(); q.ic('dukke', 0, lerp(60, -74, k), 1.1, Math.sin(q.t * 5) * 0.1 * k); q.g.restore(); } q.ic('krukke', 0, 56, 1.65, q.s ? Math.sin(q.t * 9) * 0.04 * (1 - k) : 0);
  } },
  pil: { a: 'bil', b: 'pil', snyd: ['hest', 'helikopter'], bag: 'vej', hul: [30, -78], tegn: (q) => {
    const x = q.s ? Math.sin(q.s * 1.5) * 34 : 0; if (q.s) { fart(q, -40); fart(q, 96, 'rgba(255,255,255,.5)'); q.ic('pil', 20 - x * 1.6, -78 + Math.sin(q.t * 14) * 3, 1.25 * pop(q.s), 0.72); } q.ic('bil', x - 10, 52 + (q.s ? hop(q.t, 5, 15) : 0), 1.65, q.s ? Math.sin(q.t * 15) * 0.015 : 0, true);
  } },
  ost: { a: 'kost', b: 'ost', snyd: ['pose', 'banan'], bag: 'stue', hul: [84, 58], tegn: (q) => {
    const f = Math.sin(q.t * 5), k = pop(q.s - 0.8, 0.6); if (q.s) q.ic('ost', 76, 62, 1.35 * pop(q.s), 0); q.ic('mus', lerp(-20, 78, k), lerp(56, -12, k) - Math.sin(clamp((q.s - 0.8) / 0.6) * Math.PI) * 60 + (k >= 1 ? hop(q.t, 12, 6) : 0), 1.02, 0, k < 0.5); q.ic('kost', lerp(-96, -124, k) + f * 12 * (1 - k), 38 + k * 16, 1.1, f * 0.12 * (1 - k) - k * 0.3);
  } },
  te: { a: 'fe', b: 'te', naer: ['ske'], snyd: ['vand', 'pande'], bag: 'sne', hul: [0, 66], tegn: (q) => {
    if (!q.s) { q.ic('fe', Math.sin(q.t * 34) * 2, -20 + Math.sin(q.t * 2) * 5, 1.35); return; } q.g.save(); q.g.beginPath(); q.g.rect(-200, -220, 400, 262); q.g.clip(); q.ic('fe', -4, lerp(-40, 0, ease.bounce(clamp(q.s / 0.8))) + Math.sin(q.t * 2.6) * 5, 1.25, Math.sin(q.t * 2.6) * 0.06); q.g.restore(); q.ic('te', 4, 62, 1.7 * pop(q.s)); damp(q, 0, 0); hjerter(q, 90, 0);
  } },
  rose: { a: 'pose', b: 'rose', snyd: ['blomst', 'appelsin'], bag: 'eng', hul: [0, -76], tegn: (q) => {
    const k = ease.back(clamp((q.s - 0.1) / 0.9)); if (q.s) { q.g.save(); q.g.beginPath(); q.g.rect(-200, -220, 400, 246); q.g.clip(); q.ic('rose', 0, lerp(80, -58, k), 1.35, Math.sin(q.t * 2.2) * 0.1); q.g.restore(); } q.ic('pose', 0, 60, 1.5, q.s ? Math.sin(q.t * 8) * 0.03 * (1 - clamp(q.s - 1)) : Math.sin(q.t * 9) * 0.04 * Math.max(0, Math.sin(q.t * 1.4)));
    if (q.s > 0.9) for (let i = 0; i < 2; i++) { const a = q.t * 1.6 + i * Math.PI, x = Math.cos(a) * 112, y = -66 + Math.sin(a * 2) * 28; q.ic('sommerfugl', x, y, 0.4 + Math.sin(q.t * 15 + i) * 0.03, Math.sin(a) * 0.4); }
  } },
  sok: { a: 'kok', b: 'sok', snyd: ['hat', 'fisk'], bag: 'stue', hul: [56, 34], tegn: (q) => {
    const v = q.s ? Math.sin(q.t * 18) * 0.03 : 0; q.ic('kok', -52, -8, 1.45, v); const u = q.s > 0.4 ? 0.5 - 0.5 * Math.cos((q.s - 0.4) * 2.2) : 0; if (q.s) { q.g.save(); q.g.beginPath(); q.g.rect(-200, -220, 400, 276); q.g.clip(); q.ic('sok', 64, lerp(60, -40, u), 0.95 * pop(q.s), Math.sin(q.t * 3) * 0.16); q.g.restore(); if (u > 0.4) for (const [x, d] of [[44, 0], [62, 0.5], [78, 0.2]]) { const k = (q.t * 1.3 + d) % 1; q.g.save(); q.g.globalAlpha *= 1 - k; fill(q.g, oval(x, lerp(-40 + (1 - u) * 90, 60, k), 5, 8), '#f0a04a'); q.g.restore(); } } q.ic('skaal', 60, 78, 1.35, v * 0.5); damp(q, 62, 30);
  } },
  paraply: { a: 'sky', b: 'paraply', snyd: ['stol', 'hat'], bag: 'eng', hul: [0, 14], tegn: (q) => {
    const g = q.g, tt = q.t; line(g, '#5aa9ea', 5, (c) => { for (let i = 0; i < 16; i++) { const x = -120 + i * 16, k = (tt * 1.5 + i * 0.37) % 1, stop = q.s && Math.abs(x) < 84 ? 0.34 + Math.abs(x) * 0.0012 : 1; if (k < stop) { const y = -66 + k * 180; c.moveTo(x, y); c.lineTo(x - 4, y + 14); } } }); q.ic('sky', 0, -104 + Math.sin(tt * 2) * 5, 1.75);
    q.ic('mus', 0, 82 + (q.s ? hop(tt, 9, 5) : 0), 0.8, q.s ? 0 : Math.sin(tt * 26) * 0.03); if (q.s) q.ic('paraply', 26, 26 + (q.s ? hop(tt, 9, 5) : 0), 1.55 * pop(q.s), Math.sin(tt * 2) * 0.05);
  } },
  hjul: { a: 'fugl', b: 'hjul', snyd: ['hest', 'elefant'], bag: 'cirkus', hul: [0, 62], tegn: (q) => {
    const x = q.s ? Math.sin(q.s * 1.4) * 92 : 0; if (q.s) q.ic('hjul', x, 62, 0.98 * pop(q.s), x / 54); q.ic('fugl', x, q.s ? -38 : 30, 1.12, q.s ? Math.sin(q.t * 7) * 0.13 : Math.sin(q.t * 2) * 0.04, Math.cos(q.s * 1.4) > 0 && !!q.s);
    if (q.s) for (let i = 0; i < 3; i++) { const a = q.t * 3.2 + (i * TAU) / 3; q.g.save(); q.g.translate(x + Math.cos(a) * 62, -122 + Math.sin(a) * 34); clay(q.g, circle(0, 0, 13), ['#ec5148', '#ffcb3a', '#4fbf63'][i], -13, 13, 2.5); q.g.restore(); }
  } },
  spejl: { a: 'snegl', b: 'spejl', snyd: ['aeg', 'hus'], bag: 'stue', hul: [84, 16], tegn: (q) => {
    const k = q.s ? Math.max(0, Math.sin(q.s * 2)) : 0; q.ic('snegl', -52 + k * 14, 48, 1.4, -k * 0.07, true); if (!q.s) return; q.ic('spejl', 92, 6, 1.5 * pop(q.s), 0.08); q.g.save(); q.g.beginPath(); q.g.arc(94, -18, 42, 0, TAU); q.g.clip(); q.ic('snegl', 100 - k * 8, -4, 0.62 * pop(q.s - 0.3)); q.g.restore(); hjerter(q, 10, -34);
  } },
} satisfies Record<string, Vers>;
export type VersId = keyof typeof VERS;
export const VERSENE = Object.keys(VERS) as VersId[];
export const vers = (v: VersId): Vers => VERS[v];
export const versLinje = (v: VersId) => `vers.${v}` as Line;

function hvil(q: Q, x: number, y: number) { if (q.s > 0.9) for (let i = 0; i < 3; i++) { const u = (q.s * 0.35 + i / 3) % 1, r = 7 + u * 9; q.g.save(); q.g.globalAlpha *= Math.sin(u * Math.PI); q.g.translate(x + u * 36, y - u * 84); line(q.g, '#6f7fd8', 5, (c) => { c.moveTo(-r, -r); c.lineTo(r, -r); c.lineTo(-r, r); c.lineTo(r, r); }); q.g.restore(); } }
function bolger(q: Q, y: number) { for (const [d, c, v] of [[-22, '#6cc6f4', 2.2], [6, '#3f9fe4', -2.8]] as const) { q.g.fillStyle = c; q.g.beginPath(); q.g.moveTo(-210, 220); for (let x = -210; x <= 210; x += 14) q.g.lineTo(x, y + d + Math.sin(x * 0.05 + q.t * v) * 8); q.g.lineTo(210, 220); q.g.fill(); } }

// ---- Tosserim: to ting, der rimer, gør noget sammen ----
export const TOSSET = ['danser', 'flyver', 'sidder', 'triller', 'gynger'] as const;
export type Tosset = (typeof TOSSET)[number];
export const TOSSEBAG: Record<Tosset, Bag> = { danser: 'cirkus', flyver: 'himmel', sidder: 'eng', triller: 'bakke', gynger: 'eng' };
export function tosse(q: Q, a: WordId, b: WordId, k: Tosset) {
  const { g, t, s } = q; if (k === 'danser') { const u = s * 1.8, x = Math.cos(u) * 72, f = Math.sin(u); const A = () => q.ic(a, x, 36 + hop(t, 26, 6), 1.1 + f * 0.16, Math.sin(t * 6) * 0.25), B = () => q.ic(b, -x, 36 + hop(t + 0.26, 26, 6), 1.1 - f * 0.16, -Math.sin(t * 6) * 0.25); if (f > 0) { B(); A(); } else { A(); B(); } noder(q, 0, -80); return; }
  if (k === 'flyver') { const y = -Math.min(1, s / 3) * 16 + Math.sin(t * 2) * 8; fart(q, 110, 'rgba(255,255,255,.4)'); [[-62, '#ec5148', a], [62, '#ffcb3a', b]].forEach(([x0, c, w], i) => { const x = +x0 + Math.sin(t * 1.3 + i) * 8, yy = y + Math.sin(t * 2.4 + i * 2) * 9; line(g, 'rgba(110,100,150,.8)', 3.5, (z) => { z.moveTo(x, -70 + yy); z.lineTo(x, 26 + yy); }); clay(g, oval(x, -112 + yy, 40, 47), c as string, -159 + yy, -65 + yy, 6); gloss(g, x - 15, -130 + yy, 7, 12, 0.5); q.ic(w as WordId, x, 62 + yy, 0.98, Math.sin(t * 2.2 + i) * 0.16); }); return; }
  if (k === 'triller') { const u = (s * 0.4) % 1; [a, b].forEach((w, i) => { const v = (u + 1 - i * 0.34) % 1, x = lerp(-190, 200, v), y = 24 + (x + 60) * 0.29 - 14 - Math.abs(Math.sin(v * 12)) * 26; q.ic(w, x, y, 0.95, v * 13); }); fart(q, -110); return; }
  if (k === 'gynger') { const r = Math.sin(s * 3) * 0.26, bt = box(-140, -9, 280, 18, 9); clay(g, poly(-30, 112, 0, 52, 30, 112), '#9b6bdf', 52, 112, 5); g.save(); g.translate(0, 56); g.rotate(r); clay(g, bt, '#ffb84d', -9, 9, 4); q.ic(a, -98, -56 - Math.max(0, r) * 90, 0.95, -r * 0.6); q.ic(b, 98, -56 - Math.max(0, -r) * 90, 0.95, -r * 0.6); g.restore(); return; }
  const v = Math.sin(t * 3) * 0.12, fald = ease.bounce(clamp(s / 0.8)); q.ic(b, 0, 52, 1.4, v * 0.4); q.ic(a, v * -50, lerp(-190, -54, fald), 1.1, v * 1.3);
}

// ---- Kuglens baggrunde ----
/** Udsigten inde i kuglen. Fylder en cirkel med radius 200. */
export function udsigt(g: G, b: Bag) {
  sprite(g, 'versbag' + b, 404, 404, (q) => {
    q.beginPath(); q.arc(0, 0, 200, 0, TAU); q.clip(); const him = (...c: string[]) => { const gr = q.createLinearGradient(0, -200, 0, 130); c.forEach((v, i) => gr.addColorStop(i / (c.length - 1), v)); q.fillStyle = gr; q.fillRect(-200, -200, 400, 400); };
    const jord = (c: string, y = 96, a = 10) => clay(q, path((p) => { p.moveTo(-210, 210); p.lineTo(-210, y + a); p.quadraticCurveTo(-90, y - a, 10, y); p.quadraticCurveTo(110, y + a, 210, y - a * 0.4); p.lineTo(210, 210); p.closePath(); }), c, y - a, 200, 4);
    const sky = (x: number, y: number, s: number) => { for (const [dx, dy, r] of [[-26, 4, 18], [0, -8, 25], [26, 3, 19]]) fill(q, circle(x + dx * s, y + dy * s, r * s), 'rgba(255,255,255,.8)'); };
    if (b === 'eng') { him('#8fd6f5', '#cdeef7', '#fdf6dc'); sky(-120, -110, 1); sky(118, -76, 0.8); jord('#9ddb8c', 72, 18); jord('#7ccb78', 102); for (const [x, y, c] of [[-150, 128, '#ff8fba'], [148, 122, '#ffcb3a'], [-104, 156, '#ffffff'], [104, 160, '#ff9a3d']] as const) { q.save(); q.translate(x, y); flower(q, 0, c, 0.42); q.restore(); } }
    else if (b === 'sne') { him('#a9ccf6', '#d7e9fd', '#f3ecff'); snowPine(q, -138, 92, 0.86); snowPine(q, 146, 88, 0.72, '#5fb0a4'); jord('#e4f0ff', 78, 14); jord('#f6fbff', 104); }
    else if (b === 'nat') { him('#1f2263', '#3f3f98', '#7a6fcf'); for (let i = 0; i < 24; i++) fill(q, circle(((i * 83) % 380) - 190, ((i * 47) % 230) - 190, 1.6 + (i % 3)), 'rgba(255,240,190,.8)'); jord('#35408f', 100, 16); jord('#283277', 124); }
    else if (b === 'skov') { him('#7fc9b8', '#c4ecc6', '#eef8cf'); softTree(q, -150, 100, 0.95, '#5cae72', 3); softTree(q, 156, 96, 0.8, '#6cbf7c', 5); jord('#8ed27e', 86, 12); jord('#6fbf6c', 110); }
    else if (b === 'himmel') { him('#6fbdf2', '#a9dcfa', '#e3f5ff'); sky(-126, -104, 1.2); sky(130, -40, 0.9); sky(-110, 92, 1.3); sky(96, 136, 1.6); }
    else if (b === 'hav') { him('#8fd6f5', '#d2f0fa', '#fff2d6'); fill(q, circle(116, -104, 34), '#ffdf7a'); sky(-104, -112, 1); fill(q, box(-200, 66, 400, 200, 0), '#8fd4f6'); }
    else if (b === 'cirkus') { him('#ffd9a8', '#ffe9c9', '#fff4df'); for (let i = -5; i < 5; i++) fill(q, poly(0, -260, i * 46, -60, (i + 1) * 46, -60), i % 2 ? '#ec5148' : '#fffaf0'); for (let i = -4; i < 5; i++) clay(q, circle(i * 48, -58, 14), i % 2 ? '#ffcb3a' : '#3f9cf0', -72, -44, 3); clay(q, oval(0, 142, 190, 56), '#e8b06e', 86, 198, 6); clay(q, oval(0, 136, 168, 42), '#f5d29a', 94, 178, 3); }
    else if (b === 'bakke') { him('#8fd6f5', '#d5f1f8', '#fdf6dc'); sky(96, -112, 1.1); clay(q, path((p) => { p.moveTo(-210, 40); p.lineTo(210, 164); p.lineTo(210, 220); p.lineTo(-210, 220); p.closePath(); }), '#7ccb78', 40, 210, 8); for (const [x, c] of [[-150, '#ff8fba'], [-30, '#ffffff'], [90, '#ffcb3a']] as const) { q.save(); q.translate(x, 100 + (x + 60) * 0.29); flower(q, 0, c, 0.36); q.restore(); } }
    else if (b === 'vej') { him('#8fd6f5', '#d5f1f8', '#fdf6dc'); sky(-110, -106, 1); jord('#9ddb8c', 58, 20); jord('#7ccb78', 84); fill(q, box(-210, 94, 420, 62, 0), '#8b86a6'); fill(q, box(-210, 90, 420, 8, 0), '#b9b4d0'); for (let i = -4; i < 5; i++) fill(q, box(i * 54 - 16, 124, 32, 6, 3), '#fffaf0'); }
    else { him('#cfa9ea', '#e8cdf4', '#fbe6ee'); for (let x = -180; x < 200; x += 60) fill(q, box(x - 8, -200, 16, 300, 0), 'rgba(255,255,255,.2)'); clay(q, box(-146, -128, 84, 92, 12), '#fffaf0', -128, -36, 4); fill(q, box(-137, -119, 66, 74, 6), '#8fd4f7'); line(q, '#fffaf0', 5, (c) => { c.moveTo(-104, -118); c.lineTo(-104, -46); c.moveTo(-136, -82); c.lineTo(-72, -82); }); clay(q, box(-210, 88, 420, 130, 0), '#e0a873', 88, 210, 3); clay(q, box(-210, 78, 420, 16, 4), '#fffaf0', 78, 94, 3); clay(q, oval(0, 136, 142, 30), '#ff9fc0', 106, 166, 4); fill(q, oval(0, 135, 112, 20), '#ffc4da'); }
  }, 1.1);
}
/** Et ords billede i skarp størrelse. */
export const ordbillede = (g: G, w: WordId) => sprite(g, 'versord' + w, 134, 134, (z) => icon(z, w), 1.5);
