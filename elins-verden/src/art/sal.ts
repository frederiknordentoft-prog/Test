/** Gavesalen: et lille teater med fem glaskugler i nicher, podie, tæppe og gaver. */
import type { G } from '../engine/scene';
import { TAU, alpha, clamp, dark, ease, lerp, light, seeded } from '../engine/util';
import { starPath } from '../engine/particles';
import { ENVS } from '../store';
import { box, circle, clay, fill, gloss, line, oval, path, poly, shadow, sprite } from './kit';

const GOLD = '#ffcb3a', W = '#fffaf0', FLOEJL = '#cf3a72';
const star = (g: G, x: number, y: number, r: number, c: string, rot = 0) => { g.save(); g.translate(x, y); g.rotate(rot); starPath(g, r, 0.52); g.fillStyle = c; g.fill(); g.restore(); };
/** Gulvets bagkant, nichernes midter og podiet. Alt på scenen måles herfra. */
export const SAL = { bag: 0.47, gulv: 0.8, top: 58, niche: (i: number, w: number) => w / 2 + (i - 2) * Math.min(190, w * 0.157) };

export function salen(q: G, w: number, h: number) {
  const G0 = h * SAL.bag, cx = w / 2, r = seeded(11);
  let gr = q.createLinearGradient(0, 0, 0, G0); gr.addColorStop(0, '#33205f'); gr.addColorStop(1, '#6b44a8'); q.fillStyle = gr; q.fillRect(0, 0, w, G0 + 4);
  // Tapet: små stjerner i forskudte rækker
  for (let j = 0; j < 9; j++) for (let i = 0; i < 24; i++) star(q, (i + (j % 2) / 2) * 56, 20 + j * 48, 5, 'rgba(255,240,255,.08)', 0.2);
  gr = q.createRadialGradient(cx, G0 - 60, 30, cx, G0 - 60, w * 0.5); gr.addColorStop(0, 'rgba(255,170,220,.5)'); gr.addColorStop(1, 'rgba(255,170,220,0)'); q.fillStyle = gr; q.fillRect(0, 0, w, G0);
  // Nicherne, hver med himmel fra sin egen verden
  ENVS.forEach((_, i) => {
    const x = SAL.niche(i, w), a = (rx: number, top: number, y: number) => path((p) => { p.moveTo(x - rx, y); p.lineTo(x - rx, G0 - top + rx); p.arc(x, G0 - top + rx, rx, Math.PI, 0); p.lineTo(x + rx, y); p.closePath(); });
    clay(q, a(84, 212, G0), '#eab13a', G0 - 212, G0, 6); const n = q.createLinearGradient(0, G0 - 200, 0, G0); n.addColorStop(0, '#2c1a57'); n.addColorStop(1, ['#4d8f74', '#b55a92', '#4f86c9', '#3f8f78', '#7a63cf'][i]); q.fillStyle = n; q.fill(a(74, 200, G0));
    clay(q, circle(x, G0 - 212, 13), GOLD, G0 - 225, G0 - 199, 3); star(q, x, G0 - 212, 7, W);
  });
  // Gulvet: brædder, der løber mod nichen i midten
  gr = q.createLinearGradient(0, G0, 0, h); gr.addColorStop(0, '#a5637c'); gr.addColorStop(0.5, '#8d4d72'); gr.addColorStop(1, '#5d2f5f'); q.fillStyle = gr; q.fillRect(0, G0, w, h - G0);
  for (let i = -13; i <= 13; i++) { line(q, 'rgba(50,20,60,.2)', 3, (c) => { c.moveTo(cx + i * 46, G0); c.lineTo(cx + i * 128, h + 4); }); line(q, 'rgba(255,220,220,.06)', 2, (c) => { c.moveTo(cx + i * 46 + 3, G0); c.lineTo(cx + i * 128 + 5, h + 4); }); }
  for (let i = 0; i < 26; i++) { const y = G0 + 24 + r() * (h - G0), k = lerp(46, 128, (y - G0) / (h - G0)), n = Math.floor(r() * 24 - 12); line(q, 'rgba(50,20,60,.2)', 2.5, (c) => { c.moveTo(cx + n * k, y); c.lineTo(cx + (n + 1) * k, y); }); }
  // Hylden, kuglerne står på
  clay(q, box(-20, G0 - 5, w + 40, 34, 6), '#8757c4', G0 - 5, G0 + 29, 5); fill(q, box(-20, G0 - 5, w + 40, 7, 3), GOLD); for (let x = cx % 42; x < w; x += 42) fill(q, circle(x, G0 + 15, 4), 'rgba(255,214,102,.75)'); fill(q, path((p) => p.rect(0, G0 + 29, w, 12)), 'rgba(40,14,55,.22)');
  // Løberen og det runde tæppe
  const Y = h * SAL.gulv + 16; const run = (a: number, b: number) => poly(cx - a, Y + 40, cx + a, Y + 40, cx + b, h + 10, cx - b, h + 10); fill(q, run(168, 214), GOLD); fill(q, run(156, 200), '#c22f5f');
  fill(q, oval(cx, Y + 12, 366, 96), 'rgba(40,14,55,.28)'); for (let i = 0; i < 72; i++) { const a = (i / 72) * TAU; line(q, '#ffe08a', 5, (c) => { c.moveTo(cx + Math.cos(a) * 340, Y + Math.sin(a) * 84); c.lineTo(cx + Math.cos(a) * 358, Y + 4 + Math.sin(a) * 93); }); }
  clay(q, oval(cx, Y, 346, 86), '#e0447a', Y - 86, Y + 86, 5); q.lineWidth = 8; q.strokeStyle = GOLD; q.stroke(oval(cx, Y, 316, 75)); q.lineWidth = 3; q.strokeStyle = 'rgba(255,224,138,.8)'; q.stroke(oval(cx, Y, 292, 67));
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; q.save(); q.translate(cx + Math.cos(a) * 262, Y + Math.sin(a) * 58); q.scale(1, 0.5); star(q, 0, 0, 14, 'rgba(255,224,138,.85)', a); q.restore(); }
  // Mørkere ud mod siderne, så blikket falder på midten
  gr = q.createRadialGradient(cx, h * 0.56, h * 0.4, cx, h * 0.56, w * 0.68); gr.addColorStop(0, 'rgba(24,10,48,0)'); gr.addColorStop(1, 'rgba(24,10,48,.5)'); q.fillStyle = gr; q.fillRect(0, 0, w, h);
}

/** Podiet. Origo ved gulvet; man står på y = -SAL.top. */
export function podie(g: G) {
  shadow(g, 0, 6, 176, 0.42);
  sprite(g, 'podie', 380, 190, (q) => {
    clay(q, path((p) => { p.moveTo(-160, -22); p.lineTo(160, -22); p.lineTo(160, 4); p.bezierCurveTo(150, 40, -150, 40, -160, 4); p.closePath(); }), '#7a4fc0', -22, 32, 6); clay(q, oval(0, -22, 160, 36), '#9d74e0', -58, 14, 3);
    clay(q, path((p) => { p.moveTo(-132, -58); p.lineTo(132, -58); p.lineTo(132, -28); p.bezierCurveTo(122, 4, -122, 4, -132, -28); p.closePath(); }), '#fff1d6', -58, -4, 6);
    for (let i = -3; i <= 3; i++) star(q, i * 38, -20 - Math.abs(i) * 3.4, 9.5, i % 2 ? '#ff8fba' : GOLD);
    line(q, GOLD, 6, (c) => { c.moveTo(-159, 4); c.bezierCurveTo(-150, 38, 150, 38, 159, 4); });
    clay(q, oval(0, -58, 132, 29), '#ffd968', -87, -29, 4); fill(q, oval(0, -59, 114, 23), '#fff6dd'); fill(q, oval(-26, -66, 58, 7), 'rgba(255,255,255,.7)');
  });
}

/** Fortæppet. closed 1 = trukket for, 0 = samlet i siderne, -1 = helt ude af billedet, moerkt = hvor mørk salen er. Tegnes ens i opgaven og i salen, så skiftet ikke ses. */
export function fortaeppe(g: G, w: number, h: number, closed: number, t: number, moerkt = 0) {
  const ud = Math.max(0, -closed); closed = Math.max(0, closed);
  // Trukket fra er siderne to færdige, smalle billeder: det er meget billigere for en gammel iPad
  if (closed > 0.001) floejl(g, w, h, closed, t);
  else { const b = w * 0.19; for (const s of [-1, 1]) { g.save(); g.translate(s < 0 ? b / 2 - b * ud : w - b / 2 + b * ud, h / 2); sprite(g, 'fra' + s, b, h, (q) => { q.translate(s < 0 ? -b / 2 : b / 2 - w, -h / 2); floejl(q, w, h, 0, 0); }); g.restore(); } }
  const a = moerkt * (1 - closed), b = (w / 2 + 34) * lerp(0.215, 1, closed) - 14;
  if (a > 0.01) { g.fillStyle = `rgba(20,8,46,${a * 0.5})`; g.fillRect(0, 0, b, h); g.fillRect(w - b, 0, b, h); }
  g.save(); g.translate(w / 2, 62 - ud * 130); kappe(g, w); if (a > 0.01) { g.globalAlpha *= a * 0.42; sprite(g, 'kappem' + w, w + 20, 170, (q) => { kappe(q, w); q.globalCompositeOperation = 'source-atop'; q.fillStyle = '#14082e'; q.fillRect(-w, -90, w * 2, 180); }, 0.5); } g.restore();
  if (closed > 0.001) moerke(g, w, h, moerkt * 0.55 * closed, 330);
}
function floejl(g: G, w: number, h: number, closed: number, t: number) {
  const W2 = w / 2 + 34;
  for (const s of [-1, 1]) {
    const k = lerp(0.215, 1, closed) + Math.sin(t * 1.1 + s) * 0.004; g.save(); g.translate(s < 0 ? -14 : w + 14, h / 2); g.scale(-s * k, 1); g.translate(W2 / 2, 0);
    if (closed < 0.98) { const q = g.createLinearGradient(W2 / 2, 0, W2 / 2 + 60 / k, 0); q.addColorStop(0, 'rgba(24,8,40,.4)'); q.addColorStop(1, 'rgba(24,8,40,0)'); g.fillStyle = q; g.fillRect(W2 / 2 - 4, -h / 2, 64 / k, h); }
    sprite(g, 'fortaeppe', W2, h + 12, (q) => {
      const n = 9, f = W2 / n; for (let i = 0; i < n; i++) { const x = -W2 / 2 + i * f, gr = q.createLinearGradient(x, 0, x + f, 0); gr.addColorStop(0, dark(FLOEJL, 0.42)); gr.addColorStop(0.3, FLOEJL); gr.addColorStop(0.52, light(FLOEJL, 0.26)); gr.addColorStop(0.74, FLOEJL); gr.addColorStop(1, dark(FLOEJL, 0.42)); q.fillStyle = gr; q.fillRect(x - 0.5, -h / 2 - 6, f + 1, h + 12); }
      const gd = q.createLinearGradient(0, -h / 2, 0, h / 2); gd.addColorStop(0, 'rgba(50,8,50,.42)'); gd.addColorStop(0.3, 'rgba(50,8,50,0)'); gd.addColorStop(1, 'rgba(50,8,50,.3)'); q.fillStyle = gd; q.fillRect(-W2 / 2, -h / 2 - 6, W2, h + 12);
      fill(q, path((p) => p.rect(-W2 / 2, h / 2 - 64, W2, 15)), GOLD); for (let i = 0; i < W2 / 9; i++) { const x = -W2 / 2 + i * 9; line(q, i % 2 ? '#ffe08a' : '#eab13a', 6, (c) => { c.moveTo(x, h / 2 - 47); c.lineTo(x, h / 2 - 22); }); }
      fill(q, path((p) => p.rect(W2 / 2 - 13, -h / 2 - 6, 13, h + 12)), GOLD); fill(q, path((p) => p.rect(W2 / 2 - 13, -h / 2 - 6, 4, h + 12)), '#ffe89a');
    }, 0.9); g.restore();
  }
}
/** Kappen foroven, i buer med frynser og en stjerne i midten. */
function kappe(g: G, w: number) {
  sprite(g, 'kappe' + w, w + 20, 170, (q) => {
    const n = 6, f = (w + 20) / n; for (let i = 0; i < n; i++) { const x = -(w + 20) / 2 + i * f, bue = path((p) => { p.moveTo(x - 4, -84); p.lineTo(x + f + 4, -84); p.lineTo(x + f + 4, -26); p.quadraticCurveTo(x + f / 2, 70, x - 4, -26); p.closePath(); });
      q.save(); q.translate(0, 7); fill(q, bue, 'rgba(24,8,40,.3)'); q.restore(); clay(q, bue, i % 2 ? '#d94a80' : FLOEJL, -84, 24, 5); q.save(); q.clip(bue); for (const o of [0.25, 0.5, 0.75]) line(q, 'rgba(70,10,50,.22)', 7, (c) => { c.moveTo(x + f * o, -84); c.quadraticCurveTo(x + f * (0.5 + (o - 0.5) * 0.8), -20, x + f * (0.5 + (o - 0.5) * 0.5), 30); }); q.restore();
      line(q, GOLD, 8, (c) => { c.moveTo(x, -26); c.quadraticCurveTo(x + f / 2, 70, x + f, -26); }); }
    for (let i = 0; i <= n; i++) { const x = -(w + 20) / 2 + i * f; clay(q, path((p) => { p.moveTo(x - 9, -24); p.lineTo(x + 9, -24); p.lineTo(x + 14, 16); p.lineTo(x - 14, 16); p.closePath(); }), '#ffd968', -24, 16, 3); clay(q, circle(x, -28, 13), GOLD, -41, -15, 3); }
    clay(q, circle(0, -30, 32), GOLD, -62, 2, 5); star(q, 0, -29, 21, W);
  });
}

/** Lyskeglen med støv, der danser i lyset. a = styrke. */
export function spot(g: G, w: number, h: number, a: number, t: number) {
  if (a < 0.01) return; const x = w / 2, y = h * SAL.gulv - 30; g.save(); g.globalAlpha *= a; g.globalCompositeOperation = 'lighter';
  const gr = g.createLinearGradient(0, 0, 0, y); gr.addColorStop(0, 'rgba(255,196,96,.5)'); gr.addColorStop(1, 'rgba(255,170,90,.12)'); g.fillStyle = gr; g.beginPath(); g.moveTo(x - 46, -10); g.lineTo(x + 46, -10); g.lineTo(x + 236, y); g.bezierCurveTo(x + 200, y + 66, x - 200, y + 66, x - 236, y); g.fill();
  g.fillStyle = 'rgba(255,190,110,.18)'; g.beginPath(); g.ellipse(x, y, 236, 50, 0, 0, TAU); g.fill();
  g.fillStyle = '#fff6d8'; for (let i = 0; i < 16; i++) { const k = (i * 0.618 + t * 0.018 * (1 + (i % 3))) % 1, s = lerp(40, 200, k), px = x + Math.sin(i * 2.4 + t * 0.3) * s; g.globalAlpha = a * Math.sin(k * Math.PI) * 0.7; g.beginPath(); g.arc(px, k * y, 1.6 + (i % 3), 0, TAU); g.fill(); }
  g.restore();
}
/** Bløde stråler, som fader ud, inden de når noget andet på scenen. */
export function straaler(g: G, t: number, a: number) {
  if (a < 0.01) return; g.save(); g.globalAlpha *= a; g.rotate(t * 0.22);
  sprite(g, 'straaler', 820, 820, (q) => {
    const gr = q.createRadialGradient(0, 0, 60, 0, 0, 405); gr.addColorStop(0, 'rgba(255,240,190,0)'); gr.addColorStop(0.3, 'rgba(255,240,190,.8)'); gr.addColorStop(0.62, 'rgba(255,214,130,.34)'); gr.addColorStop(1, 'rgba(255,200,120,0)'); q.fillStyle = gr;
    for (let i = 0; i < 14; i++) { q.rotate(TAU / 14); q.beginPath(); q.moveTo(0, 0); q.lineTo(i % 2 ? -36 : -58, -410); q.lineTo(i % 2 ? 36 : 58, -410); q.fill(); }
  }, 0.5); g.restore();
}
/** Mørket. hul = hvor stort et lyst felt der er om podiet. Tegnes én gang, småt (det er kun et blødt forløb), og tones med alpha. */
export function moerke(g: G, w: number, h: number, a: number, hul: number) {
  if (a < 0.01) return; g.save(); g.globalAlpha *= a;
  g.translate(w / 2, h / 2); sprite(g, 'moerke' + hul, w, h, (q) => { q.translate(-w / 2, -h / 2); const gr = q.createRadialGradient(w / 2, h * 0.62, hul, w / 2, h * 0.62, hul + w * 0.4); gr.addColorStop(0, 'rgba(20,8,46,0)'); gr.addColorStop(0.55, 'rgba(20,8,46,.72)'); gr.addColorStop(1, 'rgba(20,8,46,.94)'); q.fillStyle = gr; q.fillRect(0, 0, w, h); }, 0.2); g.restore();
}

/** Gavepapirerne: papir, bånd og mønster. */
export const PAPIR = [['#ff7fae', '#fffaf0', 'prik'], ['#3fa3f0', '#ffd45e', 'stjerne'], ['#38bfae', '#ff8f5a', 'stribe'], ['#8f6be0', '#ffd45e', 'prik'], ['#ff8a4a', '#fffaf0', 'stribe'], ['#56bf62', '#ff8fba', 'stjerne']] as const;
export const GAVE = { w: 214, h: 262 };
/** Gaven. Origo ved bunden. laag = hvor højt låget er løftet, kig = øjnene i sprækken (0–1), fald = højde over gulvet, maerkat = tegner skyggen i et felt på 100. */
export function gave(g: G, papir: number, o: { t: number; laag: number; vip: number; kig: number; look: number; fald?: number; aaben?: boolean; maerkat?: (g: G) => void; key: string }) {
  const [c, b, m] = PAPIR[papir], f = o.fald ?? 0; shadow(g, 0, 6, 122 * (1 - Math.min(0.7, f / 900)), 0.42); g.translate(0, -f);
  // Mørket inde i æsken, med lys, der slipper ud, og et par øjne
  if (o.laag > 0.5 || o.aaben) {
    const up = o.aaben ? 0 : o.laag; fill(g, box(-88, -154 - up, 176, up + 14, 8), '#2c1748'); if (o.aaben) { fill(g, oval(0, -150, 90, 15), '#2c1748'); return krop(g, papir, c, b, m, o); }
    if (o.kig > 0.05) for (const s of [-1, 1]) { const y = -151 - up * 0.45, r = Math.min(13, up * 0.42) * o.kig, bl = o.t % 2.3 < 0.12 ? 0.12 : 1; g.save(); g.translate(s * 21, y); g.scale(1, bl); fill(g, circle(0, 0, r), '#fffaf0'); fill(g, circle(o.look * r * 0.35, 0, r * 0.56), '#3b2f4a'); fill(g, circle(o.look * r * 0.35 - r * 0.2, -r * 0.2, r * 0.18), '#ffffff'); g.restore(); }
  }
  krop(g, papir, c, b, m, o);
  g.save(); g.translate(0, -148 - o.laag); g.rotate(o.vip); laaget(g, papir, c, b, m); g.restore();
}
function moenster(q: G, m: string, c: string, x0: number, y0: number, w: number, h: number) {
  const f = light(c, 0.36); if (m === 'stribe') for (let x = x0 - h; x < x0 + w; x += 34) fill(q, poly(x, y0 + h, x + 15, y0 + h, x + 15 + h, y0, x + h, y0), alpha(f, 0.6));
  else for (let j = 0; j * 30 < h; j++) for (let i = 0; i * 38 < w + 38; i++) { const x = x0 + (i + (j % 2) / 2) * 38 - 6, y = y0 + 15 + j * 30; if (m === 'prik') fill(q, circle(x, y, 6.5), alpha(f, 0.8)); else star(q, x, y, 9.5, alpha(f, 0.85), i); }
}
function krop(g: G, papir: number, c: string, b: string, m: string, o: { t: number; maerkat?: (g: G) => void; key: string }) {
  g.save(); g.translate(0, -70); sprite(g, `gave${papir}${o.key}`, 250, 200, (q) => {
    q.translate(0, 70); const p = box(-96, -150, 192, 152, [8, 8, 22, 22]); clay(q, p, c, -150, 2, 9); q.save(); q.clip(p); moenster(q, m, c, -96, -150, 192, 152); fill(q, path((v) => v.rect(-96, -150, 192, 16)), 'rgba(50,15,60,.2)'); q.restore();
    clay(q, box(-18, -150, 36, 152, 0), b, -150, 2, 3);
    if (!o.maerkat) return;
    // Mærkaten sidder på forsiden: et rigtigt gavekort med hul og snor, så gaven ikke ligner et dyr med snude
    line(q, '#fffaf0', 3.5, (v) => { v.moveTo(-6, -152); v.quadraticCurveTo(-22, -146, -3, -133); }); q.save(); q.translate(0, -70); q.rotate(-0.045);
    const k = path((v) => { v.moveTo(-36, -66); v.lineTo(36, -66); v.lineTo(63, -42); v.lineTo(63, 48); v.quadraticCurveTo(63, 60, 51, 60); v.lineTo(-51, 60); v.quadraticCurveTo(-63, 60, -63, 48); v.lineTo(-63, -42); v.closePath(); });
    q.save(); q.translate(3, 6); fill(q, k, 'rgba(50,15,60,.3)'); q.restore(); clay(q, k, '#fff8e8', -66, 60, 3); q.save(); q.lineJoin = 'round'; q.setLineDash([5, 6]); q.strokeStyle = alpha(dark(c, 0.1), 0.6); q.lineWidth = 2.6; q.stroke(path((v) => { v.moveTo(-31, -58); v.lineTo(31, -58); v.lineTo(55, -37); v.lineTo(55, 52); v.lineTo(-55, 52); v.lineTo(-55, -37); v.closePath(); })); q.restore();
    fill(q, circle(0, -58, 6), dark(c, 0.3)); q.lineWidth = 2.5; q.strokeStyle = GOLD; q.stroke(circle(0, -58, 6.5)); q.translate(0, 2); o.maerkat(q); q.restore();
  }, 1.25); g.restore();
}
/** Låget alene (origo midt på underkanten), så det kan flyve af. Sløjfen er lang og hængende, ikke to runde ører. */
export function laaget(g: G, papir: number, c: string = PAPIR[papir][0], b: string = PAPIR[papir][1], m: string = PAPIR[papir][2]) {
  g.save(); g.translate(0, -44); sprite(g, `laag${papir}`, 270, 170, (q) => {
    q.translate(0, 44); const p = box(-107, -42, 214, 46, 12); clay(q, p, light(c, 0.1), -42, 4, 6); q.save(); q.clip(p); moenster(q, m, c, -107, -46, 214, 50); q.restore(); clay(q, box(-19, -42, 38, 46, 0), b, -42, 4, 3);
    for (const s of [-1, 1]) {
      clay(q, path((v) => { v.moveTo(s * 4, -48); v.bezierCurveTo(s * 34, -46, s * 60, -40, s * 88, -20); v.lineTo(s * 76, -14); v.lineTo(s * 80, -2); v.bezierCurveTo(s * 52, -24, s * 26, -34, 0, -40); v.closePath(); }), dark(b, 0.1), -48, 0, 3);
      clay(q, path((v) => { v.moveTo(0, -48); v.bezierCurveTo(s * 14, -78, s * 58, -104, s * 80, -86); v.bezierCurveTo(s * 98, -68, s * 60, -44, 0, -44); v.closePath(); }), b, -98, -44, 5); fill(q, path((v) => { v.moveTo(s * 16, -54); v.bezierCurveTo(s * 30, -72, s * 56, -84, s * 68, -76); v.bezierCurveTo(s * 74, -66, s * 48, -54, s * 16, -54); }), alpha(dark(b, 0.4), 0.32));
    }
    clay(q, box(-14, -62, 28, 25, 10), light(b, 0.2), -62, -37, 3); gloss(q, -58, -31, 24, 4, 0, 0.45);
  }, 1.25); g.restore();
}
/** Et blink af lys, når låget ryger af. k 0–1. */
export function glimt(g: G, k: number) { if (k <= 0 || k >= 1) return; const r = 60 + ease.out(k) * 520, a = (1 - k) ** 1.6; const q = g.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, `rgba(255,252,232,${0.95 * a})`); q.addColorStop(0.4, `rgba(255,236,170,${0.55 * a})`); q.addColorStop(1, 'rgba(255,220,150,0)'); g.fillStyle = q; g.beginPath(); g.arc(0, 0, clamp(r, 1, 900), 0, TAU); g.fill(); }
