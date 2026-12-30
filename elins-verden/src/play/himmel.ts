/** Det, der hænger øverst i rummet: solen, månen og skyen med ansigter, kameraet, filmhylden og skiltene til naboerne. Kun tegning. */
import type { G } from '../engine/scene';
import type { Env, Room } from '../store';
import { starPath } from '../engine/particles';
import { PAL, blinkAt, box, cheeks, circle, clay, dropSprites, eyes, fill, gloss, line, mouth, path, poly, shadow } from '../art/kit';
import { landmark } from '../art/places';
import { moon, sun } from '../art/things';
import { envBack, envLife, lump } from '../art/envs';
import { TAU, clamp, ease } from '../engine/util';
import { billede } from './lager';

/** Solen om dagen, månen om natten. ned = hvor langt barnet har trukket den mod jorden. */
export function klode(g: G, t: number, nat: number, ned: number) {
  const k = 0.78 + ned * 0.1; g.scale(k, k); g.globalAlpha *= clamp((1 - ned) * 4);
  if (nat < 0.5) { sun(g, t, ned > 0.05); } else { g.rotate(-0.12 + Math.sin(t * 0.7) * 0.05); moon(g); }
}
/** Skyen med ansigt. Bag den kigger det vejr frem, der kommer, når man prikker på den. */
export function sky(g: G, t: number, v: Room['weather'], nat: boolean, pop: number) {
  const n = v === 'sol' ? 'sne' : v === 'sne' ? 'regnbue' : 'sol', b = Math.sin(t * 1.4) * 2; g.save(); g.translate(46, -30 + b); g.rotate(Math.sin(t * 0.9) * 0.08);
  billede(g, 'naeste' + n, 90, 90, (q) => {
    if (n === 'sne') { clay(q, circle(0, 0, 27), '#7fc4f2', -27, 27, 4); for (let i = 0; i < 3; i++) line(q, '#ffffff', 5, (c) => { const a = (i * Math.PI) / 3 + 0.26; c.moveTo(Math.cos(a) * -17, Math.sin(a) * -17); c.lineTo(Math.cos(a) * 17, Math.sin(a) * 17); }); }
    else if (n === 'regnbue') ['#ff6258', '#ffcb3a', '#4fbf63', '#3f9cf0', '#9b6bdf'].forEach((c, i) => line(q, c, 7.5, (p) => p.arc(-4, 14, 36 - i * 6.6, Math.PI * 1.1, Math.PI * 2)));
    else { for (let i = 0; i < 10; i++) { q.save(); q.rotate((i / 10) * TAU); fill(q, poly(-6, -26, 6, -26, 0, -39), '#ffd75e'); q.restore(); } clay(q, circle(0, 0, 25), '#ffcf45', -25, 25, 4); }
  }); g.restore();
  g.save(); g.scale(1 + pop * 0.12, 1 - pop * 0.1); billede(g, 'vejrsky' + v + nat, 180, 130, (q) => {
    if (v === 'regnbue') { q.save(); q.beginPath(); q.rect(-90, 6, 180, 60); q.clip(); ['#ff6258', '#ffcb3a', '#4fbf63', '#3f9cf0', '#9b6bdf'].forEach((c, i) => fill(q, box(-34 + i * 14, 0, 14, 46 - Math.abs(i - 2) * 7, [0, 0, 7, 7]), c)); q.restore(); }
    lump(q, path((p) => { for (const [x, y, r] of [[-44, 10, 24], [-16, -10, 32], [22, -4, 28], [48, 12, 21], [0, 12, 27], [-22, 16, 22], [24, 16, 22]]) { p.moveTo(x + r, y); p.arc(x, y, r, 0, TAU); } }), nat ? '#b7bdf0' : v === 'sne' ? '#e6f0ff' : '#ffffff', -42, 38, 5);
    if (v === 'sne') { clay(q, path((p) => { p.moveTo(-44, -14); p.bezierCurveTo(-40, -52, 8, -52, 14, -20); p.quadraticCurveTo(-14, -30, -44, -14); }), '#ff6f78', -46, -14, 4); clay(q, circle(-18, -48, 9), '#ffffff', -57, -39, 2); line(q, '#ffffff', 9, (c) => { c.moveTo(-45, -13); c.quadraticCurveTo(-14, -30, 15, -18); }); }
    cheeks(q, 0, 14, 54, 10); mouth(q, 0, 13, 16, v === 'regnbue' ? 0.5 : 0);
  }); eyes(g, 0, 4, 32, 6, { blink: blinkAt(t, 1), happy: pop > 0.2 }); g.restore();
}
/** Optageknappen er et kamera med ansigt. Under en optagelse er munden åben, og øjet følger lyden. */
export function kamera(g: G, t: number, rec: boolean, lyd: number) {
  const bob = Math.sin(t * 2) * 1.5; g.translate(0, bob); if (rec) line(g, 'rgba(255,98,88,.45)', 6 + lyd * 16, (q) => q.arc(0, 0, 58 + lyd * 12, 0, TAU));
  for (const [x, y, r] of [[-20, -39, 15], [15, -42, 18]] as const) { g.save(); g.translate(x, y); g.rotate(rec ? t * 4 : t * 0.3); billede(g, 'spole' + r, 50, 50, (q) => { clay(q, circle(0, 0, r), '#7a5f9e', -r, r, 3); for (let i = 0; i < 4; i++) fill(q, circle(Math.cos((i / 4) * TAU) * r * 0.55, Math.sin((i / 4) * TAU) * r * 0.55, r * 0.2), '#c9b5ea'); }); g.restore(); }
  billede(g, 'kamera' + rec, 150, 130, (q) => { shadow(q, 0, 44, 52, 0.2); clay(q, path((p) => { p.moveTo(40, -8); p.lineTo(64, -24); p.quadraticCurveTo(69, -26, 69, -19); p.lineTo(69, 23); p.quadraticCurveTo(69, 30, 64, 28); p.lineTo(40, 14); p.closePath(); }), '#7a5f9e', -26, 30, 3); clay(q, box(-50, -30, 94, 70, 20), PAL.red, -30, 40, 7); gloss(q, -26, -20, 15, 5, -0.1, 0.4); if (rec) { clay(q, circle(-3, 5, 25), '#fffaf0', -20, 30, 3); fill(q, box(-14, -6, 22, 22, 5), PAL.red); } });
  if (!rec) { eyes(g, -3, -2, 34, 9, { blink: blinkAt(t, 4), look: { x: Math.sin(t * 0.6), y: 0.4 } }, true); cheeks(g, -3, 16, 58, 9, '#ffd0a0', 0.8); mouth(g, -3, 15, 18, 0.12 + Math.max(0, Math.sin(t * 0.8)) * 0.25); }
}
/** Filmhylden: en lille stabel filmdåser. Hver film er en stjerne. */
export function hylde(g: G, n: number) {
  if (!n) return; billede(g, 'filmhylde', 130, 130, (q) => { shadow(q, 0, 46, 48, 0.22); clay(q, box(-48, -36, 96, 76, 16), '#5a4a7a', -36, 40, 6); for (const y of [-29, 24]) for (let i = 0; i < 5; i++) fill(q, box(-40 + i * 17.8, y, 10, 9, 3), '#fffaf0'); fill(q, box(-40, -15, 80, 34, 6), '#bfe6fb'); fill(q, poly(-10, -9, 14, 2, -10, 13), '#fffaf0'); });
  for (let i = 0; i < Math.min(8, n); i++) { g.save(); g.translate((i - (Math.min(8, n) - 1) / 2) * 13, 53); g.beginPath(); starPath(g, 7); g.fillStyle = '#ffcb3a'; g.fill(); g.restore(); }
}
/** Skiltet til naboen. Holdes en ven hen over det, vokser det og åbner sig som et kighul ind til det næste sted. */
export function skilt(g: G, e: Env, d: number, aab: number, t: number) {
  const o = ease.out(aab), s = 1 + o * 0.5; if (o < 0.6) { billede(g, 'skiltpael' + d, 150, 260, (q) => { q.translate(0, 20); shadow(q, d * -14, 104, 34, 0.24); clay(q, box(d * -14 - 9, -86, 18, 190, 6), '#a9714b', -86, 104, 4); for (const y of [-30, 40, 72]) line(q, 'rgba(80,45,25,.3)', 3, (c) => { c.moveTo(d * -14 - 5, y); c.quadraticCurveTo(d * -14, y - 5, d * -14 + 5, y + 2); }); }); }
  g.save(); g.rotate(Math.sin(t * 2) * 0.02 * (1 - o)); g.scale(s, s); g.globalAlpha *= 1 - o * 0.9;
  billede(g, 'skilt' + e + d, 150, 160, (q) => {
    clay(q, path((p) => { p.moveTo(-d * 48, -52); p.lineTo(d * 18, -52); p.quadraticCurveTo(d * 24, -52, d * 30, -44); p.lineTo(d * 58, -6); p.quadraticCurveTo(d * 62, 0, d * 58, 6); p.lineTo(d * 30, 44); p.quadraticCurveTo(d * 24, 52, d * 18, 52); p.lineTo(-d * 48, 52); p.quadraticCurveTo(-d * 56, 52, -d * 56, 44); p.lineTo(-d * 56, -44); p.quadraticCurveTo(-d * 56, -52, -d * 48, -52); }), '#fff1d6', -52, 52, 7);
    q.save(); q.translate(-d * 10, 36); q.scale(0.4, 0.4); landmark(q, e, 1); q.restore(); dropSprites('mk' + e); // vartegnet er malet på skiltet og skal ikke også ligge for sig
  }); g.restore();
  if (o < 0.02) return; const R = 26 + o * 78, puls = aab >= 1 ? Math.sin(t * 7) * 4 : 0; g.save(); g.globalAlpha *= clamp(o * 2); clay(g, circle(0, 0, R + 11 + puls), aab >= 1 ? '#ffcb3a' : '#fff1d6', -R, R, 5); g.beginPath(); g.arc(0, 0, R + puls, 0, TAU); g.clip();
  billede(g, 'kig' + e, 250, 250, (q) => { q.scale(0.42, 0.42); q.translate(e === 'by' ? -430 : e === 'skov' ? -400 : e === 'slot' ? -560 : -330, -430); envBack(q, e, 1180, 820, 'dag', { x0: 0, x1: 1180 }); envLife(q, e, 1180, 820, 1, 'dag'); }); g.restore();
  for (let i = 0; i < 6; i++) { const a = t * 2.4 + (i * TAU) / 6; g.save(); g.globalAlpha *= o; g.translate(Math.cos(a) * (R + 16), Math.sin(a) * (R + 16)); g.rotate(a); g.beginPath(); starPath(g, 9); g.fillStyle = '#fff3b0'; g.fill(); g.restore(); }
}
