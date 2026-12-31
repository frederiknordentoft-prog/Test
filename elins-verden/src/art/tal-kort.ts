/** Kortene i vælgeren for talstedet: 260 × 260 med origo i midten. Hvert kort viser det, man laver. */
import type { G } from '../engine/scene';
import { clamp, light } from '../engine/util';
import { INK, PAL, box, circle, clay, fill, oval, shadow, sprite } from './kit';
import { FIGS } from './figures';
import { drawElin } from './elin';
import { crown, lin, softTree } from './envs';
import { kasse, moent, mus, planke, skildpadde, vare, vareKasse } from './tal';

/** Himmel øverst og jord nederst, tegnet én gang. */
export const bund = (g: G, k: string, himmel: string[], y: number, jord: string[], f?: (q: G) => void) => sprite(g, 'kort-' + k, 268, 268, (q) => { q.fillStyle = lin(q, -134, y, ...himmel); q.fillRect(-134, -134, 268, 134 + y); f?.(q); q.fillStyle = lin(q, y, 134, ...jord); q.beginPath(); q.moveTo(-134, y + 6); q.quadraticCurveTo(0, y - 10, 134, y + 6); q.lineTo(134, 134); q.lineTo(-134, 134); q.fill(); });
const tal = (g: G, s: string | number, x: number, y: number, z: number, c = INK) => { g.fillStyle = c; g.font = `700 ${z}px Fredoka, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(s), x, y + z * 0.04); };

/** Elin hopper fra felt til felt, og terningen viser tre. */
export function kortLoeb(g: G, t: number) {
  bund(g, 'loeb', ['#8fd8f7', '#e2f5f2'], -4, ["#a4de87', '#6fbf63'], (q) => { softTree(q, -104, 14, 0.62, '#62bd6c', 3); softTree(q, 108, 14, 0.5, '#7ecb74', 5); });
  const p = (t * 0.55) % 4, k = Math.min(2, Math.floor(p)), u = p < 3 ? clamp((p - k) * 1.7) : 1, X = (i: number) => -92 + i * 62, x = X(k + u);
  for (let i = 0; i < 4; i++) { const on = (u >= 1 ? k + 1 : k) === i, c = on ? '#ffc93c' : ['#ffd6a3', '#b9e6bb', '#b7dbff', '#e2ccfa'][i]; g.save(); g.translate(X(i), 14 + (on ? 3 : 0)); clay(g, box(-28, -6, 56, 56, [12, 12, 18, 18]), c, -6, 50, 5); clay(g, box(-28, -18, 56, 28, 14), light(c, 0.4), -18, 10, 2); tal(g, i + 1, 0, 30, 34); g.restore(); }
  g.save(); g.translate(x, 12 - Math.sin(u * Math.PI) * 42); g.scale(0.44, 0.44); shadow(g, 0, Math.sin(u * Math.PI) * 90, 60, 0.2); drawElin(g, { t, seed: 2, open: 0.4, happy: u < 1, look: { x: 0.8, y: 0.1 } }); g.restore();
  g.save(); g.translate(34, 98 - Math.abs(Math.sin(t * 2.2)) * 5); g.rotate(-0.12 + Math.sin(t * 2.2) * 0.05); clay(g, box(-27, -27, 54, 54, 15), '#fff3e0', -27, 27, 5); for (const d of [-13, 0, 13]) fill(g, circle(d, d, 5.6), '#b04fa3'); g.restore();
}
/** En kunde ved disken, varer i kasser og en mønt, der snurrer ned i kassen. */
export function kortButik(g: G, t: number) {
  bund(g, 'butik', ['#ffe6c7', '#ffd5b0'], 34, ['#d99a62', '#c07f4b'], (q) => { for (let x = -134; x < 134; x += 44) fill(q, box(x, -134, 22, 180, 0), 'rgba(255,255,255,.28)'); for (let i = 0; i < 7; i++) clay(q, box(-140 + i * 40, -140, 40, 44, [0, 0, 20, 20]), i % 2 ? '#fffaf0' : '#ff8a80', -140, -96, 3); });
  g.save(); g.translate(-52, 74 + Math.sin(t * 2.6) * 3); g.scale(0.68, 0.68); FIGS.raev.draw(g, { t, seed: 4, sit: true, open: 0.2 + Math.max(0, Math.sin(t * 3)) * 0.4, look: { x: 0.8, y: 0.3 } }); g.restore();
  clay(g, box(-140, 40, 280, 110, 14), '#e9b27a', 40, 150, 7); fill(g, box(-140, 40, 280, 16, 8), 'rgba(255,250,240,.45)');
  g.save(); g.translate(-78, 92); g.scale(0.62, 0.62); vareKasse(g, 'aeble'); g.restore(); g.save(); g.translate(68, 58); g.scale(0.5, 0.5); kasse(g, 5, 0, t); g.restore();
  for (const [x, v] of [[-26, 'banan'], [6, 'gulerod']] as const) { g.save(); g.translate(x, 104); g.scale(0.4, 0.4); vare(g, v); g.restore(); }
  const p = (t * 0.6) % 1; g.save(); g.translate(8 + p * 52, 10 - Math.sin(p * Math.PI) * 58 + p * 6); g.scale(0.58 * Math.cos(p * 12.6), 0.58); if (p < 0.94) moent(g, 5); g.restore();
}
/** Vippen: en tung firer mod mus. Den vipper op og ned. */
export function kortVippe(g: G, t: number) {
  bund(g, 'vippe', ['#86d3f4', '#fff2d2'], 28, ['#9bd97f', '#6fbf63'], (q) => { for (let i = 0; i < 6; i++) crown(q, -130 + i * 52, 26, 34, 24, ['#8fd193', '#7fc98d'][i % 2], i + 2, 2); fill(q, oval(0, 86, 118, 24), '#fbe3b0'); });
  const a = Math.sin(t * 1.5) * 0.17; g.save(); g.translate(0, 92); g.scale(0.6, 0.6); skildpadde(g, t, a, Math.sin(t * 1.5) > 0.7); g.translate(0, -104); g.rotate(a); planke(g, 218);
  for (const [i, x] of [-122, -70].entries()) { g.save(); g.translate(x, -10); g.scale(1.25, 1.25); mus(g, i, i ? 'krone' : '', t + i, a < -0.1); g.restore(); }
  g.save(); g.translate(98, -58); clay(g, box(-42, -46, 84, 92, 24), PAL.orange, -46, 46, 7); fill(g, box(-31, -35, 62, 68, 16), '#fffaf0'); tal(g, 2, 0, -8, 48); for (const x of [-9, 9]) fill(g, circle(x, 22, 6), PAL.orange); g.restore(); g.restore();
}
