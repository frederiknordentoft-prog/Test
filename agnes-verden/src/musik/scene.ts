import type { G } from '../engine/scene';
import { starPath } from '../engine/particles';
import { PAL, box, circle, clay, eyes, fill, gloss, line, mouth, oval, path, poly, shadow, sprite } from '../art/kit';
import type { DyrId } from '../art/dyr';
import { flower, moon, sun } from '../art/things';
import { dyret } from '../liv';
import { TAU, alpha, clamp, dark, light, seeded } from '../engine/util';
import type { Lag } from './lyd';

/** Spillestedet: tæppe, bagtæpper, lamper, publikum, bandet og de små maskiner. */
export type Tema = 'nat' | 'eng' | 'hav' | 'rum';
export const TEMAER: Tema[] = ['nat', 'eng', 'hav', 'rum'];
const ned = (g: G, y0: number, y1: number, ...c: string[]) => { const r = g.createLinearGradient(0, y0, 0, y1); c.forEach((v, i) => r.addColorStop(i / (c.length - 1), v)); return r; };

/** Det malede bagtæppe, w × h med øverste venstre hjørne i (0, 0). */
export function bagtaeppe(g: G, k: Tema, w: number, h: number) {
  g.save(); g.translate(w / 2, h / 2); sprite(g, 'musik-bag-' + k, w, h, (q) => {
    q.translate(-w / 2, -h / 2); const r = seeded(k.length * 7 + 3); q.beginPath(); q.rect(0, 0, w, h); q.clip();
    const S = (x: number, y: number, s: number, c: string, rot = 0) => { q.save(); q.translate(x, y); q.rotate(rot); starPath(q, s, 0.5); q.lineJoin = 'round'; q.lineWidth = s * 0.35; q.strokeStyle = q.fillStyle = c; q.stroke(); q.fill(); q.restore(); };
    const bakke = (y: number, a: number, n: number, ph: number, c: string) => { const p = path((o) => { o.moveTo(-10, h); for (let x = -10; x <= w + 10; x += 20) o.lineTo(x, y + Math.sin((x / w) * n + ph) * a); o.lineTo(w + 10, h); o.closePath(); }); clay(q, p, c, y - a, h, 5); };
    if (k === 'nat') {
      q.fillStyle = ned(q, 0, h, '#3b2f7a', '#6a4fb0', '#b57fce'); q.fillRect(0, 0, w, h); for (let i = 0; i < 46; i++) { q.globalAlpha = 0.4 + r() * 0.5; fill(q, circle(r() * w, r() * h * 0.75, 1.5 + r() * 2.4), '#fff3c4'); } q.globalAlpha = 1;
      for (const [x, y, s, c] of [[0.3, 0.42, 17, '#ffd75e'], [0.47, 0.3, 13, '#ffb3d4'], [0.62, 0.47, 15, '#9fdcf6'], [0.9, 0.52, 16, '#ffd75e']] as const) { line(q, 'rgba(255,246,230,.4)', 2.5, (o) => { o.moveTo(w * x, 0); o.lineTo(w * x, h * y); }); S(w * x, h * y, s, c, 0.1); }
      line(q, 'rgba(255,246,230,.4)', 2.5, (o) => { o.moveTo(w * 0.77, 0); o.lineTo(w * 0.77, h * 0.36); }); q.save(); q.translate(w * 0.77, h * 0.44); q.scale(0.95, 0.95); moon(q); q.restore();
      bakke(h * 0.8, 20, 7, 1, '#5b4aa3'); bakke(h * 0.92, 14, 10, 3, '#4a3b8c');
    } else if (k === 'eng') {
      q.fillStyle = ned(q, 0, h, '#8fd6f5', '#cdeef7', '#fff0c8'); q.fillRect(0, 0, w, h); q.save(); q.translate(w * 0.79, h * 0.42); q.scale(0.8, 0.8); sun(q, 1); q.restore();
      for (const [x, y, s] of [[0.32, 0.36, 1], [0.55, 0.5, 0.7]]) { q.save(); q.translate(w * x, h * y); q.scale(s, s); for (const [a, b, c] of [[-34, 6, 20], [0, -6, 28], [34, 6, 20]]) fill(q, circle(a, b, c), '#fffaf0'); fill(q, box(-54, 6, 108, 20, 10), '#fffaf0'); q.restore(); }
      bakke(h * 0.74, 22, 6, 0.5, '#9bd88f'); bakke(h * 0.86, 16, 9, 2.4, '#74c47e'); for (let i = 0; i < 9; i++) { q.save(); q.translate(w * (0.2 + i * 0.09 + r() * 0.03), h * (0.93 + r() * 0.05)); flower(q, i, [PAL.pink, PAL.yellow, PAL.purple][i % 3], 0.8); q.restore(); }
    } else if (k === 'hav') {
      q.fillStyle = ned(q, 0, h, '#5fd0dc', '#2f9fc4', '#2b6fb0'); q.fillRect(0, 0, w, h); q.globalAlpha = 0.16; for (let i = 0; i < 5; i++) fill(q, poly(w * (0.2 + i * 0.17), 0, w * (0.26 + i * 0.17), 0, w * (0.18 + i * 0.17), h, w * (0.04 + i * 0.17), h), '#ffffff'); q.globalAlpha = 1;
      for (const [x, y, s, c, d] of [[0.34, 0.45, 1.1, PAL.orange, 1], [0.56, 0.36, 0.8, PAL.yellow, -1], [0.72, 0.6, 1, PAL.pink, 1], [0.88, 0.42, 0.75, '#b48cf0', -1]] as const) { q.save(); q.translate(w * x, h * y); q.scale(s * d, s); clay(q, poly(-24, 0, -48, -20, -44, 20), dark(c, 0.1), -20, 20, 2); clay(q, oval(0, 0, 31, 21), c, -21, 21, 4); eyes(q, 14, -5, 1, 4.5); q.restore(); }
      for (let i = 0; i < 9; i++) { const x = w * (0.17 + i * 0.1); line(q, i % 2 ? '#3fae8c' : '#2f8f7c', 11, (o) => { o.moveTo(x, h); o.bezierCurveTo(x - 22, h * 0.9, x + 24, h * 0.82, x, h * (0.7 + r() * 0.1)); }); } bakke(h * 0.95, 8, 8, 1, '#ffe0a3');
    } else {
      q.fillStyle = ned(q, 0, h, '#1f1d4d', '#39307e', '#6b3f8f'); q.fillRect(0, 0, w, h); for (let i = 0; i < 70; i++) fill(q, circle(r() * w, r() * h, 1 + r() * 2.2), i % 4 ? '#ffffff' : '#ffd9a0');
      for (const [x, y, s, c, ring] of [[0.33, 0.46, 38, PAL.orange, 1], [0.57, 0.36, 24, '#7fe0c8', 0], [0.86, 0.5, 32, PAL.pink, 0]] as const) { const X = w * x, Y = h * y; if (ring) line(q, '#ffe08a', 7, (o) => o.ellipse(X, Y, s * 1.75, s * 0.42, -0.25, 0.25, Math.PI * 2 - 0.5)); clay(q, circle(X, Y, s), c, Y - s, Y + s, 6); fill(q, circle(X - s * 0.3, Y + s * 0.2, s * 0.2), dark(c, 0.14)); fill(q, circle(X + s * 0.32, Y - s * 0.3, s * 0.14), dark(c, 0.14)); if (ring) line(q, '#ffe08a', 7, (o) => o.ellipse(X, Y, s * 1.75, s * 0.42, -0.25, 0.2, Math.PI - 0.3)); }
      q.save(); q.translate(w * 0.72, h * 0.52); q.rotate(0.5); clay(q, path((o) => { o.moveTo(-16, 34); o.quadraticCurveTo(-24, -14, 0, -46); o.quadraticCurveTo(24, -14, 16, 34); o.closePath(); }), '#fffaf0', -46, 34, 4); clay(q, circle(0, -6, 9), PAL.blue, -15, 3, 2); for (const d of [-1, 1]) clay(q, poly(d * 14, 14, d * 32, 40, d * 13, 34), PAL.red, 14, 40, 2); fill(q, poly(-9, 36, 0, 62, 9, 36), PAL.yellow); q.restore(); bakke(h * 0.93, 9, 11, 2, '#8a7fb8');
    }
  }); g.restore();
}
/** Alt det faste: gulv, sidetæpper og salens mørke. gulv = bandets gulv, kant = scenens forkant. */
export function hus(g: G, w: number, h: number, gulv: number, kant: number) {
  g.save(); g.translate(w / 2, h / 2); sprite(g, 'musik-hus', w, h, (q) => {
    q.translate(-w / 2, -h / 2);
    q.fillStyle = ned(q, gulv - 34, kant, '#c98a5a', '#e8b67c'); q.fillRect(0, gulv - 34, w, kant - gulv + 40); fill(q, box(0, gulv - 34, w, 7, 0), 'rgba(90,50,40,.25)');
    for (let i = -8; i <= 8; i++) line(q, 'rgba(120,70,40,.2)', 3, (o) => { o.moveTo(w / 2 + i * 74, gulv - 30); o.lineTo(w / 2 + i * 132, kant); });
    clay(q, box(-20, kant - 10, w + 40, 34, 8), '#b5713f', kant - 10, kant + 24, 6); fill(q, box(-20, kant - 10, w + 40, 7, 0), '#ffd98a');
    q.fillStyle = ned(q, kant + 18, h, '#4a2f63', '#33224f'); q.fillRect(0, kant + 20, w, h - kant);
  }); g.restore();
}
export function sider(g: G, w: number, h: number, kant: number) { for (const s of [0, 1]) { const b = s ? 104 : 200; g.save(); g.translate(s ? w - b / 2 : b / 2, h / 2); sprite(g, 'musik-side' + s, b + 40, h, (q) => { if (s) q.scale(-1, 1); q.translate(-b / 2, -h / 2); forhaeng(q, 0, b - 6, kant + 4, s ? 58 : 150); }); g.restore(); } }
/** Et sidetæppe, bundet op om livet. */
function forhaeng(q: G, x: number, b: number, h: number, liv: number) {
  const p = path((o) => { o.moveTo(x - 30, -10); o.lineTo(x + b, -10); o.bezierCurveTo(x + b - 6, h * 0.4, x + liv + 8, h * 0.52, x + liv - 12, h * 0.6); o.bezierCurveTo(x + liv, h * 0.75, x + liv + 14, h * 0.9, x + liv + 6, h); o.lineTo(x - 30, h); o.closePath(); });
  q.save(); q.shadowColor = 'rgba(46,31,71,.35)'; q.shadowBlur = 20; fill(q, p, '#d94a5a'); q.restore(); clay(q, p, '#e0525f', 0, h, 6); q.save(); q.clip(p);
  for (let i = 0; i < 7; i++) { const u = i / 6; line(q, i % 2 ? 'rgba(120,20,50,.2)' : 'rgba(255,190,180,.22)', 13, (o) => { o.moveTo(x + b * u, -10); o.bezierCurveTo(x + b * u, h * 0.35, x + liv * u, h * 0.5, x + (liv - 14) * u, h * 0.6); o.lineTo(x + liv * u, h); }); }
  q.restore(); clay(q, box(x - 30, h * 0.585, liv + 24, 20, 10), PAL.yellow, h * 0.585, h * 0.585 + 20, 4); clay(q, circle(x + liv - 14, h * 0.6, 14), '#ffb52e', h * 0.6 - 14, h * 0.6 + 14, 3);
}
/** Kappen foroven med guldfrynser. */
export function kappe(g: G, w: number) {
  g.save(); g.translate(w / 2, 40); sprite(g, 'musik-kappe', w, 110, (q) => { const n = Math.round(w / 108), b = w / n; for (let i = 0; i < n; i++) { const x = -w / 2 + i * b, p = path((o) => { o.moveTo(x - 2, -55); o.lineTo(x + b + 2, -55); o.lineTo(x + b + 2, -14); o.quadraticCurveTo(x + b / 2, 40, x - 2, -14); o.closePath(); }); clay(q, p, i % 2 ? '#e0525f' : '#ea6470', -55, 22, 5); line(q, PAL.yellow, 7, (o) => { o.moveTo(x, -13); o.quadraticCurveTo(x + b / 2, 40, x + b, -13); }); } for (let i = 1; i < n; i++) clay(q, circle(-w / 2 + i * b, -6, 9), '#ffb52e', -15, 3, 2); }); g.restore();
}
/** Hovedtæppet. luk 0 = åbent, 1 = helt for. bul = noget rører sig bagved. */
export function hovedtaeppe(g: G, w: number, h: number, luk: number, t: number, bul = 0) {
  if (luk < 0.01) return; const W = w / 2 + 14;
  for (const s of [-1, 1]) {
    g.save(); g.translate(w / 2, 0); g.scale(s, 1); const b = W * clamp(luk) + 20; g.translate(W - b, 0); g.transform(1, 0, Math.sin(t * 5) * 0.004 * bul, 1, 0, 0); g.scale(b / W, 1); g.translate(W / 2, h / 2);
    sprite(g, 'musik-hovedt', W + 4, h + 20, (q) => {
      const p = path((o) => { o.moveTo(-W / 2, -h / 2 - 10); o.lineTo(W / 2, -h / 2 - 10); o.lineTo(W / 2, h / 2 - 4); const n = 12; for (let i = n - 1; i >= 0; i--) o.quadraticCurveTo(-W / 2 + (W * (i + 0.5)) / n, h / 2 + (i % 2 ? 9 : 3), -W / 2 + (W * i) / n, h / 2 - 4); o.closePath(); });
      fill(q, p, '#c93f52'); q.save(); q.clip(p); for (let i = 0; i < 12; i++) { const x = -W / 2 + ((i + 0.5) * W) / 12, gr = q.createLinearGradient(x - W / 24, 0, x + W / 24, 0); gr.addColorStop(0, '#a92f48'); gr.addColorStop(0.45, '#ee6a72'); gr.addColorStop(1, '#a92f48'); q.fillStyle = gr; q.fillRect(x - W / 24 - 1, -h, W / 12 + 2, h * 2); } fill(q, box(-W / 2, h / 2 - 40, W, 16, 0), PAL.yellow); for (let i = 0; i < 30; i++) line(q, '#ffb52e', 4, (o) => { o.moveTo(-W / 2 + (i * W) / 29, h / 2 - 26); o.lineTo(-W / 2 + (i * W) / 29, h / 2 - 12); }); q.restore();
    }); g.restore();
  }
  if (bul > 0) for (let i = 0; i < 2; i++) { const x = w / 2 + Math.sin(t * 3 + i * 3) * 60, y = h * 0.7, gr = g.createRadialGradient(x - 8, y - 14, 4, x, y, 84); gr.addColorStop(0, `rgba(255,200,190,${0.42 * bul})`); gr.addColorStop(0.7, `rgba(255,170,165,${0.12 * bul})`); gr.addColorStop(1, 'rgba(255,170,165,0)'); g.fillStyle = gr; g.fillRect(x - 90, y - 90, 180, 180); }
  // To små fødder stikker ud under kanten
  if (bul > 0) for (const s of [-1, 1]) clay(g, oval(w / 2 + s * 22 + Math.sin(t * 6) * 4, h - 1 - Math.max(0, Math.sin(t * 9 + s)) * 6, 17, 9), PAL.orange, h - 12, h + 8, 3);
}
/** En projektør på sin stang. farve er linsens. */
export function lampe(g: G, c: string, vink: number, on: number) {
  line(g, '#5b4a78', 7, (q) => { q.moveTo(0, -60); q.lineTo(0, -6); }); g.rotate(vink); sprite(g, 'musik-lampe' + c, 90, 100, (q) => { clay(q, path((p) => { p.moveTo(-16, -22); p.lineTo(16, -22); p.quadraticCurveTo(22, -20, 24, 18); p.lineTo(-24, 18); p.quadraticCurveTo(-22, -20, -16, -22); }), '#5b4a78', -22, 18, 4); clay(q, oval(0, 18, 26, 10), c, 8, 28, 2); fill(q, box(-20, -6, 40, 6, 3), 'rgba(255,255,255,.2)'); }); if (on > 0) { g.globalAlpha *= on; fill(g, oval(0, 19, 19, 6), '#ffffff'); }
}
export function straale(g: G, x: number, y: number, vink: number, l: number, c: string, a: number) {
  if (a <= 0.01) return; g.save(); g.translate(x, y); g.rotate(vink); const gr = g.createLinearGradient(0, 0, 0, l); gr.addColorStop(0, alpha(c, 0.62 * a)); gr.addColorStop(1, alpha(c, 0.03)); g.fillStyle = gr; g.beginPath(); g.moveTo(-16, 16); g.lineTo(16, 16); g.lineTo(l * 0.27, l); g.lineTo(-l * 0.27, l); g.fill(); g.restore();
}

// ---- Bandet ----
export const SPILLER: Record<Lag, { dyr: DyrId; navn: Lag }> = { trommer: { dyr: 'froe', navn: 'trommer' }, bas: { dyr: 'raev', navn: 'bas' }, harmonika: { dyr: 'gris', navn: 'harmonika' }, trompet: { dyr: 'hane', navn: 'trompet' }, rasler: { dyr: 'egern', navn: 'rasler' }, svaev: { dyr: 'rumvaesen', navn: 'svaev' } };
/** En musiker med fødderne i (0, 0), ca. 200 høj. on = spiller, slag = taktens gang i fjerdedele. */
export function musiker(g: G, k: Lag, t: number, on: boolean, slag: number, glad = 0) {
  const p = on ? slag : 0, hop = on ? Math.abs(Math.sin(p * Math.PI)) * 9 : 0, vip = on ? Math.sin(p * Math.PI) : 0;
  if (!on) shadow(g, 0, 0, 74, 0.2); g.save(); g.translate(0, -hop); g.rotate(vip * 0.05);
  if (k === 'bas') { g.save(); g.translate(52, 0); g.rotate(0.12 - vip * 0.04); bas(g, on ? Math.sin(t * 40) * 2 * (1 - (p % 1)) : 0); g.restore(); }
  dyret(g, 'musik-band-' + k, SPILLER[k].dyr, { t, asleep: !on && glad <= 0, happy: glad > 0, open: on ? (k === 'trompet' ? 0 : 0.2 + 0.3 * Math.abs(vip)) : 0, seed: k.length, sit: true }, 0.62);
  if (k === 'bas') { clay(g, circle(34, -62 + (on ? Math.sin(p * TAU) * 7 : 0), 13), '#6b4a4a', -75, -49, 3); }
  else if (k === 'harmonika') { const v = 34 + (on ? Math.sin(p * Math.PI) * 14 : -8); for (let i = 0; i < 7; i++) { const x = -v + (i + 0.5) * ((v * 2) / 7); clay(g, box(x - v / 7, -80 + (i % 2) * 2, (v * 2) / 7 + 1, 52, 2), i % 2 ? '#fffaf0' : '#ffb3c6', -80, -26, 1); } for (const s of [-1, 1]) { clay(g, box(s * (v + 13) - 15, -88, 30, 66, 9), PAL.blue, -88, -22, 4); for (let i = 0; i < 3; i++) fill(g, circle(s * (v + 13), -74 + i * 19, 5), '#fffaf0'); } }
  else if (k === 'trompet') { g.save(); g.translate(2, -112); g.rotate(-0.2 - Math.abs(vip) * 0.14); sprite(g, 'musik-trompet', 220, 110, (q) => { clay(q, path((o) => { o.moveTo(0, -5); o.lineTo(54, -6); o.bezierCurveTo(70, -8, 78, -20, 92, -26); o.lineTo(92, 26); o.bezierCurveTo(78, 20, 70, 8, 54, 6); o.lineTo(0, 5); o.closePath(); }), '#ffcb3a', -26, 26, 4); clay(q, oval(92, 0, 8, 27), '#ffe08a', -27, 27, 2); q.strokeStyle = '#e8a93a'; q.lineWidth = 7; q.stroke(box(18, 2, 38, 22, 10)); for (const x of [26, 37, 48]) clay(q, box(x - 4, -20, 8, 18, 3), '#fffaf0', -20, -2, 1); }); g.restore(); }
  else if (k === 'rasler') for (const s of [-1, 1]) { g.save(); g.translate(s * 58, -72 - (on ? Math.abs(Math.sin(p * TAU + (s > 0 ? 1.5 : 0))) * 24 : -10)); g.rotate(s * (0.5 + (on ? Math.sin(t * 22) * 0.16 : 0.5))); sprite(g, 'musik-rasle' + s, 70, 130, (q) => { clay(q, box(-5, 0, 10, 46, 5), '#e0a56e', 0, 46, 2); const c = s < 0 ? PAL.pink : PAL.yellow; clay(q, oval(0, -18, 21, 26), c, -44, 8, 4); line(q, '#fffaf0', 5, (o) => { o.moveTo(-19, -18); o.quadraticCurveTo(0, -10, 19, -18); }); gloss(q, -7, -30, 5, 7); }); g.restore(); }
  else if (k === 'svaev') { sprite(g, 'musik-svaev', 170, 230, (q) => { clay(q, box(-48, -34, 96, 36, 10), '#a9714b', -34, 2, 4); line(q, '#cfd6e6', 6, (o) => { o.moveTo(36, -34); o.lineTo(36, -104); }); clay(q, circle(36, -106, 8), PAL.red, -114, -98, 2); for (let i = 0; i < 3; i++) fill(q, circle(-28 + i * 18, -16, 6), [PAL.yellow, PAL.green, PAL.pink][i]); }); if (on) line(g, 'rgba(180,255,140,.8)', 4, (q) => { for (let i = 0; i <= 12; i++) q.lineTo(46 + i * 4, -84 + Math.sin(i * 1.1 - t * 14) * 9); }); }
  g.restore();
  if (k === 'trommer') {
    sprite(g, 'musik-saet', 230, 200, (q) => { line(q, '#8d86a8', 5, (o) => { o.moveTo(62, 0); o.lineTo(62, -84); o.moveTo(-62, 0); o.lineTo(-62, -58); }); clay(q, oval(62, -86, 34, 10), '#ffd24a', -96, -76, 2); clay(q, box(-88, -62, 52, 34, [6, 6, 12, 12]), PAL.blue, -62, -28, 4); clay(q, oval(-62, -62, 27, 9), '#fff6e6', -71, -53, 1.5); clay(q, circle(0, -36, 38), PAL.red, -74, 2, 5); clay(q, circle(0, -36, 30), '#fff6e6', -66, -6, 2); });
    eyes(g, 0, -42, 20, 3.6, { happy: on }); mouth(g, 0, -34, 12, on ? 0.4 : 0);
    for (const s of [-1, 1]) { const op = on ? Math.max(0, Math.sin(p * Math.PI * 2 + (s > 0 ? Math.PI : 0))) : 0.2; g.save(); g.translate(s * 40, -92); g.rotate(s * (0.95 - op * 0.9)); line(g, '#e0a56e', 7, (q) => { q.moveTo(0, 0); q.lineTo(0, -46); }); clay(g, circle(0, -46, 6), '#c98a55', -52, -40, 1); clay(g, circle(0, 0, 11), '#5fbf63', -11, 11, 3); g.restore(); }
  }
}
function bas(g: G, dirr: number) {
  sprite(g, 'musik-bas', 130, 430, (q) => { clay(q, box(-7, -196, 14, 120, 5), '#5a3a2a', -196, -76, 2); clay(q, path((p) => { p.arc(0, -198, 13, 0, TAU); }), '#8a5a3b', -211, -185, 3); clay(q, path((p) => { p.moveTo(0, -116); p.bezierCurveTo(36, -118, 38, -84, 24, -72); p.bezierCurveTo(18, -64, 20, -58, 30, -52); p.bezierCurveTo(50, -36, 44, 0, 0, 0); p.bezierCurveTo(-44, 0, -50, -36, -30, -52); p.bezierCurveTo(-20, -58, -18, -64, -24, -72); p.bezierCurveTo(-38, -84, -36, -118, 0, -116); }), '#c98a55', -116, 0, 6); for (const s of [-1, 1]) line(q, '#5a3a2a', 4, (p) => { p.moveTo(s * 18, -66); p.bezierCurveTo(s * 26, -56, s * 12, -48, s * 20, -38); }); });
  for (const x of [-3, 3]) line(g, '#fff6e6', 1.8, (q) => { q.moveTo(x, -190); q.quadraticCurveTo(x + dirr, -100, x, -20); });
}

/** Dirigenten på sin skammel. slag = takt, klar = noget spændende venter. */
export function dirigent(g: G, t: number, vink: number, glad: number) {
  sprite(g, 'musik-skammel', 170, 60, (q) => { shadow(q, 0, 22, 74, 0.2); clay(q, box(-60, -16, 120, 38, 10), PAL.purple, -16, 22, 5); fill(q, box(-60, -16, 120, 8, [10, 10, 0, 0]), PAL.yellow); });
  g.save(); g.translate(0, -14); g.scale(0.76, 0.76); dyret(g, 'musik-dirigent', 'pingvin', { t, happy: glad > 0, open: glad > 0 ? 0.6 : 0, look: { x: -0.7, y: 0.4 } }, 0.62);
  clay(g, poly(-18, -92, 0, -84, 18, -92, 18, -70, 0, -78, -18, -70), PAL.red, -92, -70, 2); g.save(); g.translate(-58, -76); g.rotate(-0.55 + vink); line(g, '#fffaf0', 7, (q) => { q.moveTo(0, 0); q.lineTo(0, -66); }); clay(g, circle(0, 4, 11), '#4a5fa0', -7, 15, 3); if (glad > 0 || vink) { g.translate(0, -70); g.beginPath(); starPath(g, 12); g.fillStyle = PAL.yellow; g.fill(); } g.restore(); g.restore();
}
/** En metronom med ansigt. sving −1…1. */
export function metronom(g: G, sving: number, fart: number, glad: number) {
  sprite(g, 'musik-metro' + fart, 130, 160, (q) => { q.translate(0, 60); shadow(q, 0, 2, 50, 0.22); clay(q, path((p) => { p.moveTo(-42, 0); p.lineTo(-20, -108); p.quadraticCurveTo(0, -120, 20, -108); p.lineTo(42, 0); p.closePath(); }), [PAL.blue, PAL.green, PAL.red][fart], -114, 0, 6); fill(q, path((p) => { p.moveTo(-21, -34); p.lineTo(-10, -96); p.lineTo(10, -96); p.lineTo(21, -34); p.closePath(); }), '#fffaf0'); });
  g.translate(0, 60); g.save(); g.translate(0, -30); g.rotate(sving * 0.42); line(g, '#5b4a78', 5, (q) => { q.moveTo(0, 0); q.lineTo(0, -92); }); clay(g, box(-11, -72 + fart * 18, 22, 16, 5), PAL.yellow, -72 + fart * 18, -56 + fart * 18, 2); g.restore(); eyes(g, 0, -20, 24, 4.6, { happy: glad > 0.3 }); mouth(g, 0, -10, 13, glad * 0.7);
}
/** Kufferten med instrumenter. Låget står på klem, og det valgte titter op. */
export function kuffert(g: G, t: number, ik: (g: G) => void) {
  g.save(); g.translate(0, -30 + Math.sin(t * 2) * 2); g.scale(0.72, 0.72); ik(g); g.restore();
  sprite(g, 'musik-kuffert', 180, 130, (q) => { q.translate(0, 22); shadow(q, 0, 34, 70, 0.22); clay(q, box(-62, -22, 124, 56, 13), '#c9743f', -22, 34, 6); for (const x of [-40, 40]) clay(q, box(x - 7, -22, 14, 56, 0), '#ffcb3a', -22, 34, 2); clay(q, box(-14, -10, 28, 16, 6), '#fffaf0', -10, 6, 2); q.save(); q.translate(0, 18); q.beginPath(); starPath(q, 9); q.fillStyle = '#ffcb3a'; q.fill(); q.restore(); });
}
/** Båndoptageren: rød knap til venstre, grøn til højre. rul drejer spolerne. */
export function optager(g: G, t: number, rul: number, rec: boolean, spiller: boolean, har: boolean) {
  sprite(g, 'musik-optager', 200, 160, (q) => { shadow(q, 0, 62, 88, 0.22); clay(q, box(-84, -64, 168, 124, 24), '#fff0d6', -64, 60, 7); clay(q, box(-68, -52, 136, 50, 14), '#5b4a78', -52, -2, 4); });
  for (const s of [-1, 1]) { g.save(); g.translate(s * 34, -27); g.rotate(rul); fill(g, circle(0, 0, 19), '#fffaf0'); fill(g, circle(0, 0, 16), har || rec ? '#ffb3c6' : '#d9d2e6'); g.fillStyle = '#5b4a78'; for (let i = 0; i < 3; i++) { g.rotate(TAU / 3); g.fillRect(-2.4, 3, 4.8, 10); } g.restore(); }
  line(g, '#ffb3c6', 3, (q) => { q.moveTo(-16, -10); q.lineTo(16, -10); });
  const puls = rec ? 1 + Math.sin(t * 9) * 0.1 : 1;
  for (const s of [-1, 1]) { g.save(); g.translate(s * 40, 29); const on = s < 0 ? rec : spiller; if (on) fill(g, circle(0, 0, 32), s < 0 ? 'rgba(255,98,88,.4)' : 'rgba(79,191,99,.4)'); g.scale(on ? puls : 1, on ? puls : 1); if (s > 0 && !har) g.globalAlpha *= 0.35; sprite(g, 'musik-knap' + s, 70, 70, (q) => { clay(q, circle(0, 0, 26), s < 0 ? PAL.red : PAL.green, -26, 26, 4); if (s > 0) fill(q, poly(-8, -12, 14, 0, -8, 12), '#fffaf0'); else fill(q, circle(0, 0, 10), '#fffaf0'); }); g.restore(); }
}

// ---- Salen ----
export const GAESTER: { dyr: DyrId; c: string; k: 'kat' | 'kanin' | 'raev' | 'gris' | 'hue' | 'drage' | 'ko' | 'bamse' }[] = [{ dyr: 'killing', c: '#cbbfd8', k: 'kat' }, { dyr: 'kanin', c: '#ecd0b4', k: 'kanin' }, { dyr: 'drage', c: '#6fcf9c', k: 'drage' }, { dyr: 'superbamse', c: '#b5835c', k: 'bamse' }, { dyr: 'sael', c: '#b5c3e0', k: 'hue' }, { dyr: 'guli', c: '#ffcf52', k: 'bamse' }, { dyr: 'superkat', c: '#8f7fc8', k: 'kat' }, { dyr: 'robot', c: '#6fc4cf', k: 'hue' }];
/** Et hoved set bagfra; med vend = 1 er det drejet om og kigger ud på Agnes. */
export function gaest(g: G, i: number, t: number, vend: number, l: { open: number; happy: boolean; arme: number; asleep?: boolean }) {
  const o = GAESTER[i % GAESTER.length], s = Math.cos(vend * Math.PI);
  if (l.arme > 0.02) for (const d of [-1, 1]) { const a = l.arme * (0.85 + 0.15 * Math.sin(t * 12 + d + i)); line(g, dark(o.c, 0.12), 15, (q) => { q.moveTo(d * 36, 40); q.quadraticCurveTo(d * 54, 0, d * (46 + Math.sin(t * 9 + i) * 5), 34 - a * 100); }); }
  g.save(); g.scale(Math.max(0.06, Math.abs(s)), 1);
  if (s < 0) { g.save(); g.beginPath(); g.rect(-90, -170, 180, 260); g.clip(); g.translate(0, 92); g.scale(0.66, 0.66); dyret(g, 'musik-gaest' + i, o.dyr, { t, sit: true, open: l.open, happy: l.happy, asleep: l.asleep, seed: i }, 0.6); g.restore(); }
  else sprite(g, 'musik-bagfra' + o.dyr, 150, 190, (q) => {
    const c = o.c, cl = (p: Path2D, a: number, b: number, d = 3) => clay(q, p, c, a, b, d); q.translate(0, 14);
    for (const d of [-1, 1]) { if (o.k === 'kat') cl(poly(d * 8, -40, d * 34, -68, d * 40, -18), -68, -18); else if (o.k === 'kanin') { q.save(); q.translate(d * 17, -40); q.rotate(d * 0.16); cl(oval(0, -24, 11, 32), -56, 8); q.restore(); } else if (o.k === 'bamse' || o.k === 'gris') cl(circle(d * 31, -36, 15), -51, -21); else if (o.k === 'drage') cl(oval(d * 44, -12, 14, 9, d * -0.5), -24, 0, 2); }
    cl(box(-48, 24, 96, 70, 32), 24, 94, 5); cl(circle(0, -6, 42), -48, 36, 5); if (o.k === 'drage') for (const y of [-50, -26, -2]) clay(q, poly(-9, y + 10, 0, y - 12, 9, y + 10), PAL.orange, y - 12, y + 10, 1.5); if (o.k === 'hue') { clay(q, path((p) => { p.moveTo(-43, -8); p.bezierCurveTo(-44, -62, 44, -62, 43, -8); p.closePath(); }), PAL.pink, -52, -8, 4); clay(q, circle(0, -54, 11), '#fffaf0', -65, -43, 2); }
    line(q, light(c, 0.5), 4, (p) => p.arc(0, -6, 38, Math.PI * 1.2, Math.PI * 1.8));
  });
  g.restore();
}
