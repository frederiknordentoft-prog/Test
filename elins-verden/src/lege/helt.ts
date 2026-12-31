import type { Leg } from '.';
import { dyr } from '../art/dyr';
import { hatten, person, type Person } from '../art/helt';
import { box, circle, clay, fill, gloss, line, oval, path, shadow } from '../art/kit';
import { glow, lin } from '../art/envs';
import type { G } from '../engine/scene';
import { heartPath, starPath } from '../engine/particles';
import { TAU, clamp, ease, lerp } from '../engine/util';
import { Helt } from '../games/helt';
import { Hvem } from '../games/helt-hvem';
import { Signal } from '../games/helt-signal';

const flade = (g: G, ...c: string[]) => { g.fillStyle = lin(g, -130, 130, ...(c as [string, string, string])); g.fillRect(-130, -130, 260, 260); };
/** Beskeden siges til hunden, og kronen flyver på plads. */
function giver(g: G, t: number) {
  flade(g, '#8f9bff', '#b9c4ff', '#e4e8ff'); g.save(); g.globalAlpha = 0.4; for (let i = 0; i < 12; i++) { g.rotate(TAU / 12); fill(g, path((q) => { q.moveTo(0, 20); q.lineTo(-24, -230); q.lineTo(24, -230); q.closePath(); }), i % 2 ? '#fff' : 'rgba(255,255,255,0)'); } g.restore();
  const u = t % 4.4, k = ease.inOut(clamp((u - 1.5) / 0.7)), glad = u > 2.2 && u < 4.2, c = ['#ffc62e', '#f2504b', '#45b95c'][Math.floor(t / 4.4) % 3], ud = clamp((4.4 - u) / 0.2);
  clay(g, oval(-26, 104, 84, 22), '#5a66c8', 82, 126, 6); fill(g, oval(-26, 99, 70, 15), '#a9b6ff'); g.save(); g.translate(-26, 98); g.scale(0.92, 0.92); dyr(g, 'hund', { t, happy: glad, open: glad ? 0.6 : 0, look: { x: 0.7, y: -0.5 } }); g.restore();
  const krone = (x: number, y: number, s: number, r = 0) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(s, s); clay(g, path((q) => { q.moveTo(-42, 22); q.lineTo(-48, -20); q.lineTo(-22, -2); q.lineTo(0, -34); q.lineTo(22, -2); q.lineTo(48, -20); q.lineTo(42, 22); q.closePath(); }), c, -34, 22, 5); for (const [a, b] of [[-48, -23], [0, -37], [48, -23]]) clay(g, circle(a, b, 7), '#fffaf0', b - 7, b + 7, 2); g.restore(); };
  // Taleboblen med det, der skal huskes
  const b = clamp(u / 0.3) * clamp((1.9 - u) / 0.3); if (b > 0) { g.save(); g.translate(72, -74); g.scale(b, b); clay(g, path((q) => { q.roundRect(-50, -40, 100, 78, 30); q.moveTo(-30, 30); q.lineTo(-52, 60); q.lineTo(-6, 36); }), '#fffaf0', -40, 50, 3); krone(0, 4, 0.72); g.restore(); }
  if (u > 1.4) { g.globalAlpha = ud; const hop = glad ? Math.abs(Math.sin(t * 6)) * 8 : 0; krone(lerp(82, -26, k), lerp(78, -58, k) - Math.sin(k * Math.PI) * 50 - hop, 0.9, k * TAU); g.globalAlpha = 1; }
}
const FOLK: Person[] = [{ hvem: 'raev', hat: false, briller: true, sur: false, farve: 'groen' }, { hvem: 'fletning', hat: true, briller: false, sur: false, farve: 'gul' }, { hvem: 'kat', hat: false, briller: false, sur: true, farve: 'roed' }];
/** Luppen leder, til den finder den med hatten. */
function leder(g: G, t: number) {
  flade(g, '#2b6f86', '#4a9aa6', '#8fd0c4'); glow(g, 0, -10, 150, '#fff3c4', 0.6); clay(g, box(-150, 82, 300, 70, 10), '#c98549', 82, 150, 6); const u = t % 5, i = u < 1.2 ? 0 : u < 2.4 ? 2 : 1, x = [-82, 0, 82][i], for_ = u < 1.2 ? 0 : u < 2.4 ? -82 : 82, s = ease.inOut(clamp((u < 1.2 ? u : u < 2.4 ? u - 1.2 : u - 2.4) / 0.6)), mx = lerp(u < 1.2 ? 0 : for_, x, s), fundet = u > 3;
  FOLK.forEach((p, j) => { g.save(); g.translate([-82, 0, 82][j], 96); const k = 0.72 * (fundet && j === 1 ? 1.12 : 1); g.scale(k, k); person(g, p, { t, seed: j, glad: fundet, blik: { x: clamp((mx - [-82, 0, 82][j]) / 80, -1, 1), y: 0.2 } }); g.restore(); });
  g.save(); g.translate(mx + 4, -8 + Math.sin(t * 2.2) * 5); g.rotate(-0.5); clay(g, box(-9, 44, 18, 62, 9), '#8a5a3c', 44, 106, 4); g.fillStyle = 'rgba(214,240,255,.28)'; g.beginPath(); g.arc(0, 0, 46, 0, TAU); g.fill(); line(g, '#6a4fb0', 13, (q) => q.arc(0, 0, 46, 0, TAU)); line(g, '#ffcb3a', 4, (q) => q.arc(0, 0, 41, 0, TAU)); gloss(g, -20, -22, 11, 6, -0.7, 0.8); g.restore();
  const v = clamp((3 - u) / 0.2) * clamp(u / 0.2); if (v > 0) { g.save(); g.translate(-88, -92); g.scale(v * 0.78, v * 0.78); clay(g, box(-42, -40, 84, 80, 22), '#fffaf0', -40, 40, 4); g.translate(0, 20); g.scale(0.62, 0.62); hatten(g); g.restore(); }
  if (fundet) for (let j = 0; j < 7; j++) { const a = (j / 7) * TAU + t; g.save(); g.translate(Math.cos(a) * 74, -40 + Math.sin(a) * 62); starPath(g, 10); g.fillStyle = '#ffd75e'; g.fill(); g.restore(); }
}
const RK = [0, 2, 1, 3], KC = ['#ff5f5f', '#ffc62e', '#45b95c', '#3f8ef0'];
/** Fire knapper lyser i rækkefølge, og lamperne husker dem. */
function lyser(g: G, t: number) {
  flade(g, '#3d3a86', '#5a55ad', '#8b84dc'); const u = (t % 4.6) / 0.62, n = Math.floor(u); clay(g, box(-108, -112, 216, 66, 33), '#aab6ff', -112, -46, 6); fill(g, box(-99, -103, 198, 48, 24), '#1c1f56');
  RK.forEach((k, i) => { const x = (i - 1.5) * 46; if (i <= n) glow(g, x, -79, 30, KC[k], 0.9); clay(g, circle(x, -79, 15), i <= n ? KC[k] : '#5a68b0', -94, -64, 3); });
  KC.forEach((c, k) => { const x = (k % 2 ? 1 : -1) * 56, y = k > 1 ? 82 : 6, on = RK[n] === k ? 1 - (u - n) * 0.8 : 0, d = on * 7; if (on) glow(g, x, y, 88, c, on); shadow(g, x, y + 26, 46, 0.35); clay(g, oval(x, y + 14, 48, 30), '#2f3a8c', y - 16, y + 44, 4); clay(g, oval(x, y + d, 42, 29), c, y - 29 + d, y + 29 + d, 6); g.save(); g.translate(x, y + d - 1); g.scale(0.62, 0.46); g.fillStyle = on ? '#fff' : 'rgba(255,250,240,.85)'; g.beginPath(); if (k === 0) heartPath(g, 25); else if (k === 1) starPath(g, 31); else if (k === 2) { g.moveTo(0, -28); g.lineTo(28, 20); g.lineTo(-28, 20); g.closePath(); } else g.arc(0, 0, 24, 0, TAU); g.fill(); g.restore(); gloss(g, x - 17, y - 15 + d, 10, 5); });
}

/** Stedets spil, i den rækkefølge de står i vælgeren. */
export const lege: Leg[] = [
  { id: 'helt', spil: Helt, navn: 'valg.helt', oever: 'Lytte til en besked og huske den', kort: giver },
  { id: 'helt.hvem', spil: Hvem, navn: 'valg.helt.hvem', oever: 'Udelukke og slutte sig frem', kort: leder },
  { id: 'helt.signal', spil: Signal, navn: 'valg.helt.signal', oever: 'Huske rækker, ting og beskeder', kort: lyser },
];
