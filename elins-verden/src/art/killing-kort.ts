/** Kortene i vælgeren for killingerne: 260 × 260 med origo i midten. Hvert kort viser det, man laver. */
import type { G } from '../engine/scene';
import { clamp, ease } from '../engine/util';
import { box, clay, fill, line, oval, path, shadow } from './kit';
import { FIGS } from './figures';
import { crown, softTree } from './envs';
import { bund } from './tal-kort';
import { busDoer, busHjul, busInde, busKrop, busTag, godt, rude, tallerken } from './killing';
import { head, kitten, paw } from '../games/killing';

/** En killing kigger op af kassen, og en hale stikker frem på gulvet. */
export function kortGem(g: G, t: number) {
  bund(g, 'gem', ['#ffeed6', '#ffe3c6'], 40, ['#d99a72', '#c5825a'], (q) => { for (let x = -134; x < 134; x += 40) fill(q, box(x, -134, 20, 180, 0), 'rgba(255,255,255,.35)'); fill(q, oval(0, 96, 128, 34), '#ffb3b3'); fill(q, oval(0, 96, 108, 26), '#ffd0cb'); });
  const p = (t * 0.45) % 1, e = ease.out(clamp(Math.sin(p * Math.PI) * 1.8)); shadow(g, 14, 108, 100, 0.26);
  clay(g, path((q) => { q.moveTo(-66, -4); q.lineTo(94, -4); q.lineTo(104, -36); q.lineTo(-76, -36); q.closePath(); }), '#cf9c66', -36, -4, 3); fill(g, box(-66, -6, 160, 60, 4), '#9c6b42');
  g.save(); g.beginPath(); g.rect(-134, -134, 268, 146); g.clip(); g.translate(14, 34 - e * 62); g.scale(0.92, 0.92); head(g, 0, { t, look: { x: Math.sin(t * 2) * 0.8, y: 0.2 }, happy: e > 0.95 }); g.restore();
  clay(g, box(-70, 0, 168, 106, [4, 4, 12, 12]), '#e3b57f', 0, 106, 6); fill(g, box(4, 0, 22, 106, 0), 'rgba(255,250,240,.3)'); if (e > 0.5) for (const s of [-1, 1]) paw(g, 0, 14 + s * 34, 4, 12);
  g.save(); g.translate(-94, 112); g.scale(0.52, 0.52); kitten(g, 4, { t, seed: 3, look: { x: 0.9, y: -0.4 } }); g.restore();
}
/** Bussen kører, og killingerne kigger ud. */
export function kortBus(g: G, t: number) {
  bund(g, 'bus', ['#8fd6f5', '#fff0cf'], 40, ['#9bd97f', '#7cc96c']);
  const x0 = -(t * 46) % 150; for (let i = -1; i < 4; i++) { g.save(); g.translate(x0 + i * 150 - 60, 50); if ((i + 4) % 2 === (Math.floor((t * 46) / 150) % 2)) softTree(g, 0, 0, 0.72, '#6cc274', 4); else crown(g, 0, -14, 40, 26, '#7fc98d', 6, 2); g.restore(); }
  fill(g, box(-134, 78, 268, 60, 0), '#8f88a8'); for (let i = -1; i < 5; i++) fill(g, box(-134 + i * 70 - ((t * 120) % 70), 108, 36, 6, 3), 'rgba(255,250,240,.8)');
  g.save(); g.translate(26, 104 + Math.sin(t * 17) * 0.8); g.scale(0.4, 0.4); shadow(g, 0, 0, 390, 0.3); g.save(); g.translate(0, -194); busInde(g); g.restore();
  for (const [i, f] of [[1, 0], [2, 3], [3, 4], [4, 8], [7, 5], [9, 1]]) { const r = rude(i), h = Math.abs(Math.sin(t * 2.4 + i * 1.7)) * 12; g.save(); g.beginPath(); g.rect(r.x - 48, r.y - 48, 96, 96); g.clip(); g.translate(r.x, r.y + 68 - h); g.scale(0.62, 0.62); kitten(g, f, { t, seed: i, happy: Math.sin(t * 1.3 + i) > 0.6 }); g.restore(); }
  g.save(); g.beginPath(); g.rect(322, -196, 60, 74); g.clip(); g.translate(346, -74); g.scale(0.62, 0.62); FIGS.hund.draw(g, { t, seed: 3, sit: true }); g.restore(); g.save(); g.translate(0, -190); busKrop(g, '#ff6f61'); g.restore(); busDoer(g, '#ff6f61', 0); g.save(); g.translate(-20, -356); busTag(g, '#ff6f61'); g.restore(); for (const x of [-236, 160]) busHjul(g, x, t * 4.4); g.restore();
}
/** To killinger deler fisk: én til dig, og én til mig. */
export function kortDel(g: G, t: number) {
  bund(g, 'del', ['#8fd6f5', '#fff4d9'], -20, ['#ff9aa2', '#ff8a94'], (q) => { for (let i = 0; i < 6; i++) crown(q, -130 + i * 52, -24, 34, 26, ['#8fd193', '#7fc98d'][i % 2], i + 2, 2); for (let x = -130; x < 134; x += 26) clay(q, box(x, -54, 17, 44, [8, 8, 0, 0]), '#fffaf0', -54, -10, 2); });
  for (let i = -3; i < 3; i++) line(g, 'rgba(255,250,240,.5)', 14, (q) => { q.moveTo(i * 46 + 23, -20); q.lineTo(i * 62 + 31, 134); }); for (const y of [16, 66, 112]) line(g, 'rgba(255,250,240,.5)', 14, (q) => { q.moveTo(-134, y); q.lineTo(134, y); });
  const p = (t * 0.7) % 2, s = p < 1 ? -1 : 1, u = p % 1; for (const k of [-1, 1]) { g.save(); g.translate(k * 62, 34); g.scale(0.62, 0.62); kitten(g, k < 0 ? 0 : 1, { t, seed: k + 2, look: { x: -k * 0.3, y: 0.8 }, open: s === k && u > 0.7 ? 0.7 : 0, happy: s === k && u > 0.8 }); g.restore(); g.save(); g.translate(k * 62, 56); g.scale(0.62, 0.62); tallerken(g, 180); for (const d of [-34, 34]) { g.save(); g.translate(d, -6); g.scale(0.52, 0.52); godt(g, 'fisk', 0); g.restore(); } g.restore(); }
  g.save(); g.translate(s * 62 * ease.out(u), 118 - Math.sin(u * Math.PI * 0.8) * 70); g.rotate(s * (0.3 - u * 0.5)); g.scale(0.42, 0.42); if (u < 0.95) godt(g, 'fisk', 0); g.restore();
}
