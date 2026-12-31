/** Venneskovens figurer: dyr med følelser, de store følelsesansigter og registeret over billeder til fotorammen. */
import type { G } from '../engine/scene';
import type { Life } from './critters';
import { TAU, dark, light } from '../engine/util';
import { INK, blinkAt, box, cheeks, circle, clay, eyes, fill, gloss, line, mouth, oval, path, shadow, sprite } from './kit';
import { dyr, guli, type DyrId } from './dyr';

export type Mood = 'glad' | 'ked' | 'vred' | 'bange';
export type Who = 'elin' | DyrId;
/** Billeder til fotorammen, som stedets spil melder til: "film:snemand:4" tegnes af FOTO.film. */
export const FOTO: Record<string, (g: G, ...v: string[]) => void> = {};

export const FUR: Partial<Record<Who, string>> = { guli: '#ffd34a', killing: '#cfc7dc', kanin: '#f0d3b4', hund: '#f3c98f', raev: '#7a5058', egern: '#d9784a' };
/** Øjne (y, afstand, størrelse), mund-y, farven bag munden og evt. skala, så brynene og munden passer til figurerne i dyr.ts. */
export const FACE: Partial<Record<Who, { eye: [number, number, number]; my: number; c: string; s?: number; w?: number }>> = {
  killing: { eye: [-105, 62, 15], my: -83, c: '#fffaf4', s: 0.9 }, kanin: { eye: [-108, 58, 11.5], my: -82, c: '#fff6ea' }, hund: { eye: [-108, 58, 11.5], my: -83, c: '#fff6e6' }, raev: { eye: [-108, 58, 11.5], my: -83, c: '#fff3e2' }, egern: { eye: [-108, 58, 11.5], my: -82, c: '#fff0da' },
  pindsvin: { eye: [-54, 46, 11], my: -30, c: '#ffe3c2' }, gris: { eye: [-136, 58, 9.5], my: -83, c: '#ffabba', w: 15 }, drage: { eye: [-117, 66, 12.5], my: -81, c: '#9adbb2', w: 19 }, guli: { eye: [-107, 56, 12], my: -84, c: '#fff0b8' },
};
/** En figur med ansigtsudtryk: bryn, mund, tårer og sved lægges oven på, og følger hovedets nik. */
export function figure(g: G, who: DyrId, l: Life, mood: Mood | null) {
  const F = FACE[who], t = l.t + (l.seed ?? 0) * 0.8, w = l.walk ?? 0; g.save(); if (who === 'guli') guli(g, l, mood === 'bange'); else dyr(g, who, l); g.restore();
  if (!mood || mood === 'glad' || l.happy || !F) return;
  g.save(); if (w && who === 'hund') { g.translate(0, -Math.abs(Math.sin(t * 9)) * 6 * w); g.rotate(Math.sin(t * 9) * 0.07 * w); }
  if (F.s) g.scale(F.s, F.s); if (l.sit) g.translate(0, 5);
  if (who === 'gris') g.translate(0, Math.sin(l.t * 2.2 + (l.seed ?? 0)) * 1.8); else if (who === 'pindsvin') g.translate(0, Math.sin(t * 2.2) * 0.6);
  else { g.translate((l.look?.x ?? 0) * 2.5, -72 + Math.sin(t * 2.2) * 1.4 + (l.look?.y ?? 0) * 1.5); g.rotate(Math.sin(t * 1.3) * 0.03); g.translate(0, 72); }
  const [ey, gap, r] = F.eye, m = F.w ?? 10, br = '#5a3f55', bw = 4.8;
  for (const s of [-1, 1]) line(g, br, mood === 'vred' ? bw + 1.6 : bw, (q) => { const ix = s * (gap / 2 - r * 1.15), ox = s * (gap / 2 + r * 1.05); if (mood === 'vred') { q.moveTo(ix, ey - r * 0.95); q.quadraticCurveTo(s * gap / 2, ey - r * 1.55, ox, ey - r * 2.1); } else { q.moveTo(ix, ey - r * 2.35); q.quadraticCurveTo(s * gap / 2, ey - r * 2.1, ox, ey - r * 1.45); } });
  if (who !== 'guli') {
    fill(g, oval(0, F.my + 1, m + 5, 7.5), F.c);
    if (mood === 'bange') line(g, br, 3.6, (q) => { for (let i = 0; i <= 18; i++) q.lineTo(-m + (i * m) / 9, F.my + 1.5 + Math.sin(i * 0.87 + Math.sin(t * 9) * 0.5) * 2.4); }); else line(g, br, 3.6, (q) => { q.moveTo(-m, F.my + 5); q.quadraticCurveTo(0, F.my - 6, m, F.my + 5); });
  }
  if (mood === 'ked') for (const s of [-1, 1]) { const k = (t * 0.75 + (s > 0 ? 0.5 : 0)) % 1, x = s * (gap / 2 + r * 0.5 + k * 5), y = ey + r * 1.1 + k * k * 34, z = Math.min(1, k * 5) * 6.5; g.globalAlpha = Math.min(1, (1 - k) * 4); clay(g, path((p) => { p.moveTo(x, y - z * 1.5); p.quadraticCurveTo(x + z * 1.2, y, x, y + z); p.quadraticCurveTo(x - z * 1.2, y, x, y - z * 1.5); }), '#6bbcf5', y - z, y + z, 1.5); g.globalAlpha = 1; }
  if (mood === 'bange') for (const [x, o] of [[-1, 0], [1, 0.5]]) { const k = (t * 0.9 + o) % 1; fill(g, oval(x * (gap / 2 + r * 2.7), ey - r * 1.6 + k * 16, 4, 6.5), `rgba(107,188,245,${(1 - k) * 0.95})`); }
  if (mood === 'vred') cheeks(g, 0, ey + r * 1.9, gap + 32, 21, '#ff3b3b', 0.55);
  g.restore();
}
/** De fire følelser, store og tydelige. */
export function drawFace(g: G, m: Mood, t: number) {
  const c = { glad: '#ffcf45', ked: '#79b2f2', vred: '#f4695f', bange: '#b49bf2' }[m]; shadow(g, 0, 78, 74, 0.25); if (m === 'bange') g.translate(Math.sin(t * 34) * 1.4, 0); else if (m === 'glad') g.translate(0, -Math.abs(Math.sin(t * 3)) * 5); else if (m === 'vred') g.translate(Math.sin(t * 28) * 0.9, 0);
  if (m === 'vred') for (const s of [-1, 1]) { const k = (t * 1.1 + (s > 0 ? 0.4 : 0)) % 1; g.fillStyle = `rgba(255,250,240,${0.9 * (1 - k)})`; for (const [a, b, r] of [[0, 0, 12], [12, -8, 10], [20, 4, 8]]) { g.beginPath(); g.arc(s * (70 + k * 18 + a), -40 - k * 16 + b, r * (0.6 + k * 0.7), 0, TAU); g.fill(); } }
  sprite(g, 'vefj' + m, 170, 170, (q) => { clay(q, circle(0, 0, 76), c, -76, 76, 11); gloss(q, -26, -56, 20, 8, -0.45, 0.4); });
  const b = 1 - blinkAt(t, 1.1), brow = dark(c, 0.62);
  if (m === 'glad') { cheeks(g, 0, 14, 104, 20, '#ff7a5c', 0.6); eyes(g, 0, -16, 58, 15, { happy: true }); mouth(g, 0, 12, 66, 1); }
  else if (m === 'ked') {
    eyes(g, 0, -4, 58, 14.5, { blink: 1 - b, look: { x: 0, y: 0.6 } }); for (const s of [-1, 1]) line(g, brow, 8, (q) => { q.moveTo(s * 14, -41); q.quadraticCurveTo(s * 30, -39, s * 47, -25); }); line(g, brow, 7.5, (q) => { q.moveTo(-24, 47); q.quadraticCurveTo(0, 22, 24, 47); });
    const k = (t * 0.6) % 1, y = 18 + k * 34, z = Math.min(1, k * 5) * 12; g.save(); g.globalAlpha *= Math.min(1, (1 - k) * 4); clay(g, path((p) => { p.moveTo(39, y - z * 1.6); p.quadraticCurveTo(39 + z * 1.25, y, 39, y + z); p.quadraticCurveTo(39 - z * 1.25, y, 39, y - z * 1.6); }), '#e4f5ff', y - z, y + z, 2); g.restore(); fill(g, oval(-37, 16, 7, 10), 'rgba(228,245,255,.9)');
  } else if (m === 'vred') {
    eyes(g, 0, -5, 58, 13.5, { blink: 1 - b }); for (const s of [-1, 1]) line(g, brow, 12, (q) => { q.moveTo(s * 10, -19); q.lineTo(s * 49, -41); }); cheeks(g, 0, 17, 108, 20, '#c21d1d', 0.4);
    const p = box(-29, 24, 58, 24, 11); fill(g, p, '#fffaf0'); line(g, brow, 5, (q) => { q.roundRect(-29, 24, 58, 24, 11); q.moveTo(-27, 36); q.lineTo(27, 36); for (const x of [-10, 10]) { q.moveTo(x, 26); q.lineTo(x, 46); } });
  } else {
    for (const s of [-1, 1]) { clay(g, oval(s * 28, -12, 20, 24 * b + 1), '#fffaf0', -36, 12, 2); if (b > 0.3) { fill(g, circle(s * 28, -10, 7), INK); fill(g, circle(s * 28 - 2, -13, 2.6), '#fff'); } line(g, brow, 7, (q) => { q.moveTo(s * 15, -53); q.quadraticCurveTo(s * 30, -53, s * 46, -40); }); }
    line(g, brow, 7, (q) => { for (let i = 0; i <= 6; i++) q.lineTo(-24 + i * 8, 36 + (i % 2 ? -6 : 6) + Math.sin(t * 24 + i) * 0.8); }); for (const s of [-1, 1]) clay(g, oval(s * 52, 34, 15, 19, s * 0.5), light(c, 0.3), 15, 53, 3);
    const k = (t * 0.8) % 1; fill(g, oval(62, -38 + k * 22, 6, 10), `rgba(228,245,255,${1 - k})`);
  }
}
