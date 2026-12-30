import type { G } from '../engine/scene';
import { starPath } from '../engine/particles';
import { PAL, box, circle, clay, eyes, fill, gloss, line, mouth, oval, path, poly, shadow, sprite } from '../art/kit';
import { dyr, type DyrId } from '../art/dyr';
import { dyret } from '../liv';
import { TAU, clamp, dark, dist, light } from '../engine/util';
import { halv, type Klang } from './lyd';

/** Instrumenterne på scenen: otte farvede tangenter hver, så farverne kan læses som noder på dem alle. */
export const FARVER = [PAL.red, PAL.orange, PAL.yellow, PAL.green, '#35bfc4', PAL.blue, PAL.purple, PAL.pink];
export const ANTAL = 8;
export interface Flade { x: number; y: number; w: number; h: number }
export interface Tilstand { t: number; /** 1 lige efter et anslag, falder til 0. */ lys: number[]; /** Laveste trin: 0 eller -3. */ lav: number; /** Hvilke tangenter der er med lige nu (bit pr. tangent). */ med: number }
/** Fra dybest til højest. Ingen af dem spiller i bandet. */
export const KOR: DyrId[] = ['isbjoern', 'ko', 'hund', 'faar', 'guli', 'killing', 'kanin', 'pindsvin'];
const KH = [1.02, 0.96, 0.92, 0.88, 0.84, 0.8, 0.74, 0.72];

const kol = (f: Flade, i: number) => f.x + (f.w / ANTAL) * (i + 0.5);
/** Trommernes pladser: [x, y, radius] som andele. To rækker med luft imellem. */
const TR: [number, number, number][] = [[0.135, 0.7, 1.12], [0.385, 0.74, 1], [0.625, 0.74, 0.9], [0.87, 0.72, 0.94], [0.11, 0.2, 0.82], [0.36, 0.23, 0.72], [0.61, 0.23, 0.76], [0.87, 0.2, 0.96]];
const tromme = (f: Flade, i: number) => { const r = Math.min(f.w / 8.3, f.h / 3.5), [x, y, k] = TR[i]; return { x: f.x + f.w * x, y: f.y + f.h * y, r: r * k }; };
/** De sorte tangenter sidder, hvor der er et helt trin imellem. */
const sort = (i: number, lav: number) => i < ANTAL - 1 && halv(lav + i + 1) - halv(lav + i) === 2;

/** Hvilken tangent er ramt? -1 = ingen. x,5 = den sorte tangent efter x. */
export function ramt(k: Klang, f: Flade, x: number, y: number, lav: number): number {
  if (k === 'trommer') { let b = -1, bd = 1.35; for (let i = 0; i < ANTAL; i++) { const p = tromme(f, i), d = dist(x, y * 1.15, p.x, p.y * 1.15) / p.r; if (d < bd) { bd = d; b = i; } } return b; }
  const u = ((x - f.x) / f.w) * ANTAL; if (u < -0.12 || u > ANTAL + 0.12 || y < f.y - 14 || y > f.y + f.h + 14) return -1;
  const i = clamp(Math.floor(u), 0, ANTAL - 1);
  if (k === 'klaver' && y > f.y + f.h * 0.28 && y < f.y + f.h * 0.64) { const r = Math.round(u); if (r > 0 && Math.abs(u - r) < 0.27 && sort(r - 1, lav)) return r - 0.5; }
  return i;
}
/** Hvor en finger, stjerne eller hånd skal pege. */
export function midt(k: Klang, f: Flade, i: number) {
  if (k === 'trommer') { const p = tromme(f, i); return { x: p.x, y: p.y }; }
  return { x: kol(f, i), y: f.y + f.h * (k === 'klaver' ? 0.82 : 0.55) };
}
/** Toppen af tangenten: her sidder stjernen, og her springer noderne ud. */
export function top(k: Klang, f: Flade, i: number) {
  if (k === 'trommer') { const p = tromme(f, i); return { x: p.x, y: p.y - p.r * 0.75 }; }
  return { x: kol(f, i), y: f.y + f.h * ({ xylofon: 0.06 + i * 0.022, klaver: 0.7, kor: 0.16 + i * 0.012, glas: 0.12, trut: 0.05 + i * 0.03, harpe: 0.3, robot: 0.48 } as Record<string, number>)[k] };
}
const slukket = (s: Tilstand, i: number) => !(s.med >> i & 1);

export function tegnInstrument(g: G, k: Klang, f: Flade, s: Tilstand) {
  g.save(); TEGN[k](g, f, s, f.w / ANTAL); g.restore();
}
/** Et billede med midten i (x, y). */
const paa = (g: G, x: number, y: number, key: string, w: number, h: number, fn: (q: G) => void) => { g.save(); g.translate(x, y); sprite(g, 'musik-' + key, w, h, fn); g.restore(); };
const glød = (g: G, p: Path2D, a: number) => { if (a <= 0.02) return; g.save(); g.globalAlpha *= a; fill(g, p, '#fff6c8'); g.restore(); };
/** Nedtonet, når tangenten ikke er med i opgaven. */
const dis = (g: G, s: Tilstand, i: number) => { if (slukket(s, i)) g.globalAlpha *= 0.28; };

const TEGN: Record<Klang, (g: G, f: Flade, s: Tilstand, b: number) => void> = {
  xylofon(g, f, s, b) {
    paa(g, f.x + f.w / 2, f.y + f.h / 2, 'xyl-ramme', f.w + 30, f.h + 30, (q) => { for (const [y0, y1] of [[-0.27, -0.2], [0.27, 0.2]]) clay(q, poly(-f.w / 2 - 6, f.h * y0 - 15, f.w / 2 + 6, f.h * y1 - 13, f.w / 2 + 6, f.h * y1 + 13, -f.w / 2 - 6, f.h * y0 + 15), '#c98a55', f.h * y0 - 15, f.h * y0 + 15, 5); });
    for (let i = 0; i < ANTAL; i++) {
      const hh = f.h * (0.96 - i * 0.052), l = s.lys[i]; g.save(); dis(g, s, i); g.translate(kol(f, i), f.y + f.h / 2 + l * 3); g.rotate(Math.sin(s.t * 40) * 0.008 * l);
      glød(g, box(-b / 2 - 4, -hh / 2 - 9, b + 8, hh + 18, 30), l);
      sprite(g, 'musik-xyl' + i, b, hh + 24, (q) => { shadow(q, 0, hh / 2, b / 2); clay(q, box(-b / 2 + 6, -hh / 2, b - 12, hh, 24), FARVER[i], -hh / 2, hh / 2, 9); gloss(q, -b * 0.2, -hh * 0.36, b * 0.07, hh * 0.09, 0.05, 0.3); for (const d of [-1, 1]) { const y = d * f.h * (0.265 - i * 0.0085); fill(q, circle(0, y, 11), dark(FARVER[i], 0.25)); fill(q, circle(0, y - 1.5, 8), '#fffaf0'); } });
      g.restore();
    }
  },
  klaver(g, f, s, b) {
    const top = f.h * 0.3, kh = f.h - top;
    paa(g, f.x + f.w / 2, f.y + f.h / 2, 'kla-krop', f.w + 40, f.h + 40, (q) => {
      const X = f.w / 2 + 10, Y = f.h / 2; shadow(q, 0, Y + 6, X, 0.2); clay(q, box(-X, -Y - 8, X * 2, f.h + 14, [34, 34, 14, 14]), '#7b4fc4', -Y - 8, Y + 6, 10); clay(q, box(-X + 24, -Y + 8, X * 2 - 48, top - 32, 16), '#8f63d8', -Y + 8, -Y + top - 24, 5);
      // Nodestativ med noder og to guldstager
      clay(q, box(-92, -Y - 4, 184, top - 18, 10), '#fffaf0', -Y - 4, -Y + top - 22, 3); for (let i = 0; i < 4; i++) line(q, 'rgba(59,47,74,.25)', 2, (p) => { p.moveTo(-78, -Y + 14 + i * 13); p.lineTo(78, -Y + 14 + i * 13); }); [0, 1, 2, 3, 4, 5].forEach((i) => { const y = -Y + 46 - ((i * 3) % 5) * 7; fill(q, oval(-60 + i * 24, y, 7, 5.5, -0.4), FARVER[(i * 3) % 7]); line(q, FARVER[(i * 3) % 7], 3, (p) => { p.moveTo(-54 + i * 24, y - 1); p.lineTo(-54 + i * 24, y - 20); }); });
      for (const d of [-1, 1]) { q.save(); q.translate(d * (X - 92), -Y + top * 0.42); q.beginPath(); starPath(q, 24); q.lineJoin = 'round'; q.lineWidth = 7; q.strokeStyle = q.fillStyle = PAL.yellow; q.stroke(); q.fill(); q.restore(); }
      fill(q, box(-X + 6, -Y + top - 12, X * 2 - 12, 14, 5), dark('#7b4fc4', 0.35)); fill(q, box(-X + 6, -Y + top - 12, X * 2 - 12, 6, 3), '#ff6258');
    });
    for (let i = 0; i < ANTAL; i++) {
      const l = s.lys[i], y = f.y + top + l * 7; g.save(); g.translate(kol(f, i), y + kh / 2 - 3);
      sprite(g, 'musik-kla' + i, b + 4, kh + 14, (q) => { clay(q, box(-b / 2 + 2, -kh / 2, b - 4, kh, [3, 3, 16, 16]), '#fffaf0', -kh / 2, kh / 2, 8); clay(q, circle(0, kh * 0.3, b * 0.25), FARVER[i], kh * 0.3 - b * 0.25, kh * 0.3 + b * 0.25, 4); gloss(q, -b * 0.08, kh * 0.3 - b * 0.12, 6, 3.5); });
      if (l > 0.02) { g.save(); g.globalAlpha *= l * 0.55; fill(g, box(-b / 2 + 2, -kh / 2, b - 4, kh, [3, 3, 16, 16]), FARVER[i]); g.restore(); }
      if (slukket(s, i)) { g.globalAlpha *= 0.62; fill(g, box(-b / 2 + 2, -kh / 2, b - 4, kh, [3, 3, 16, 16]), '#8f86a8'); }
      g.restore();
    }
    for (let i = 0; i < ANTAL - 1; i++) if (sort(i, s.lav)) { const l = s.lys[i + 0.5] ?? 0, h = kh * 0.5; paa(g, f.x + b * (i + 1), f.y + top + h / 2 - 2 + l * 6, 'kla-sort', b * 0.52, h + 10, (q) => { const w = b * 0.44; clay(q, box(-w / 2, -h / 2, w, h, [2, 2, 10, 10]), '#4a3d63', -h / 2, h / 2, 7); gloss(q, 0, h * 0.24, w * 0.24, 5, 0, 0.28); }); }
  },
  trommer(g, f, s) {
    for (const i of [4, 5, 6, 7, 0, 1, 2, 3]) {
      const p = tromme(f, i), r = p.r, l = s.lys[i], c = FARVER[i]; g.save(); dis(g, s, i); g.translate(p.x, p.y);
      if (l > 0.02) { g.save(); g.globalAlpha *= l * 0.8; g.strokeStyle = '#fff6c8'; g.lineWidth = 7; const k = 1.05 + (1 - l) * 0.35; g.beginPath(); g.ellipse(0, i > 3 ? 0 : -r * 0.2, r * k, r * k * (i > 3 ? 0.62 : 0.5), 0, 0, TAU); g.stroke(); g.restore(); }
      if (i < 4) {
        const q0 = 1 + l * 0.05; g.scale(q0, 1 / q0);
        sprite(g, 'musik-tro' + i, r * 2.3, r * 2.5, (q) => {
          shadow(q, 0, r * 0.86, r * 1.05, 0.28); const sh = path((o) => { o.moveTo(-r, -r * 0.22); o.lineTo(-r * 0.9, r * 0.6); o.quadraticCurveTo(0, r * 1.02, r * 0.9, r * 0.6); o.lineTo(r, -r * 0.22); o.closePath(); }); clay(q, sh, c, -r * 0.3, r * 0.9, 8);
          q.save(); q.clip(sh); if (i === 3) for (let n = -5; n <= 5; n++) line(q, 'rgba(255,250,240,.55)', 3, (o) => { o.moveTo(n * r * 0.18, r * 0.62); o.lineTo(n * r * 0.18, r); }); else for (let n = -3; n <= 3; n++) line(q, light(c, 0.55), 4, (o) => { o.moveTo((n - 0.5) * r * 0.32, r * 0.1); o.lineTo(n * r * 0.3, r * 0.85); o.lineTo((n + 0.5) * r * 0.32, r * 0.1); }); q.restore();
          clay(q, oval(0, -r * 0.2, r * 1.04, r * 0.46), dark(c, 0.12), -r * 0.66, r * 0.26, 4); clay(q, oval(0, -r * 0.23, r * 0.93, r * 0.38), '#fff6e6', -r * 0.6, r * 0.16, 3); fill(q, oval(0, -r * 0.23, r * 0.45, r * 0.18), 'rgba(201,138,85,.2)');
        });
        if (l > 0.15) { eyes(g, 0, -r * 0.26, r * 0.5, r * 0.09, { happy: l < 0.8 }); mouth(g, 0, -r * 0.14, r * 0.22, l); }
      } else {
        const wob = Math.sin(s.t * 34) * 0.12 * l; g.rotate(wob);
        if (i === 5) sprite(g, 'musik-tro5', r * 2.3, r * 2.3, (q) => { line(q, '#8d86a8', 8, (o) => { o.moveTo(0, r * 0.7); o.lineTo(0, r * 1.05); }); clay(q, path((o) => { o.moveTo(-r * 0.42, -r * 0.62); o.quadraticCurveTo(0, -r * 0.8, r * 0.42, -r * 0.62); o.lineTo(r * 0.78, r * 0.62); o.quadraticCurveTo(0, r * 0.86, -r * 0.78, r * 0.62); o.closePath(); }), c, -r * 0.75, r * 0.78, 7); fill(q, oval(0, r * 0.64, r * 0.7, r * 0.14), dark(c, 0.35)); line(q, dark(c, 0.2), 9, (o) => o.arc(0, -r * 0.72, r * 0.17, Math.PI, 0)); gloss(q, -r * 0.28, -r * 0.1, r * 0.09, r * 0.3, 0.2, 0.45); });
        else if (i === 6) sprite(g, 'musik-tro6', r * 2.4, r * 2.4, (q) => { clay(q, circle(0, 0, r), c, -r, r, 7); clay(q, circle(0, 0, r * 0.76), '#fff6e6', -r * 0.76, r * 0.76, 3); for (let n = 0; n < 6; n++) { const a = (n / 6) * TAU + 0.3; clay(q, circle(Math.cos(a) * r * 0.88, Math.sin(a) * r * 0.88, r * 0.17), '#ffd75e', Math.sin(a) * r * 0.88 - r * 0.17, Math.sin(a) * r * 0.88 + r * 0.17, 2); } q.save(); q.rotate(0.2); q.beginPath(); starPath(q, r * 0.34); q.fillStyle = light(c, 0.35); q.fill(); q.restore(); });
        else sprite(g, 'musik-tro' + i, r * 2.4, r * 2.4, (q) => { line(q, '#8d86a8', 9, (o) => { o.moveTo(0, 0); o.lineTo(0, r * 1.1); }); for (const d of i === 4 ? [r * 0.16, 0] : [0]) { clay(q, oval(0, d, r * 1.05, r * 0.48), d ? '#e0a52c' : '#ffd24a', d - r * 0.48, d + r * 0.48, 4); } for (const k of [0.8, 0.6, 0.4]) { q.strokeStyle = 'rgba(160,100,20,.28)'; q.lineWidth = 2; q.beginPath(); q.ellipse(0, 0, r * k, r * 0.46 * k, 0, 0, TAU); q.stroke(); } clay(q, oval(0, -r * 0.05, r * 0.24, r * 0.13), c, -r * 0.18, r * 0.08, 3); gloss(q, -r * 0.5, -r * 0.17, r * 0.24, r * 0.05, -0.25, 0.6); });
      }
      g.restore();
    }
  },
  kor(g, f, s, b) {
    for (let i = 0; i < ANTAL; i++) {
      const l = s.lys[i], up = f.h * (0.25 + i * 0.03), x = kol(f, i), y = f.y + f.h; g.save(); dis(g, s, i);
      paa(g, x, y - up / 2, 'kor-trin' + i, b + 6, up + 20, (q) => { clay(q, box(-b / 2 + 2, -up / 2, b - 4, up, [12, 12, 6, 6]), FARVER[i], -up / 2, up / 2, 7); q.save(); q.translate(0, 4); fill(q, oval(-5, 8, 10, 7.5, -0.4), '#fffaf0'); fill(q, box(2.4, -20, 4.5, 28, 2), '#fffaf0'); fill(q, path((p) => { p.moveTo(5, -20); p.quadraticCurveTo(20, -14, 15, 0); p.quadraticCurveTo(13, -8, 5, -10); }), '#fffaf0'); q.restore(); });
      g.translate(x, y - up + 6); const k = Math.min(b / 120, (f.h * 0.72) / 205) * KH[i]; g.scale(k * (1 - l * 0.05), k * (1 + l * 0.09));
      dyret(g, 'musik-kor' + i, KOR[i], { t: s.t, seed: i, open: l > 0.05 ? 0.35 + l * 0.65 : 0, happy: false }, 0.62); g.restore();
    }
  },
  glas(g, f, s, b) {
    paa(g, f.x + f.w / 2, f.y + f.h - 16, 'glas-bord', f.w + 40, 60, (q) => { clay(q, box(-f.w / 2 - 12, -14, f.w + 24, 32, 12), '#e0a56e', -14, 18, 6); });
    const w = b * 0.82, h = f.h * 0.78, y1 = f.y + f.h - 24;
    for (let i = 0; i < ANTAL; i++) {
      const l = s.lys[i], x = kol(f, i), fuld = 0.86 - i * 0.092, ry = w * 0.13; g.save(); dis(g, s, i); g.translate(x, y1);
      if (l > 0.02) { g.save(); g.globalAlpha *= l * 0.5; fill(g, oval(0, -h * 0.5, w * 0.75, h * 0.62), '#fff6c8'); g.restore(); }
      const sh = path((p) => { p.moveTo(-w / 2, -h); p.lineTo(-w * 0.37, -8); p.quadraticCurveTo(0, 6, w * 0.37, -8); p.lineTo(w / 2, -h); p.closePath(); });
      sprite(g, 'musik-glasbag' + i, w + 20, h * 2 + 40, (q) => { shadow(q, 0, 0, w * 0.55, 0.22); fill(q, sh, 'rgba(236,248,255,.5)'); });
      const vy = -h * fuld + h * 0.06, ww = (v: number) => w * 0.37 + (w * 0.13 * -v) / h, bølge = Math.sin(s.t * 26) * 6 * l;
      g.save(); g.clip(sh); const c = FARVER[i]; g.globalAlpha *= 0.88; fill(g, path((p) => { p.moveTo(-ww(vy), vy + bølge); p.quadraticCurveTo(0, vy - bølge * 1.4 + 2, ww(vy), vy + bølge); p.lineTo(w * 0.4, 10); p.lineTo(-w * 0.4, 10); p.closePath(); }), c); g.save(); g.translate(0, vy + bølge * 0.2); fill(g, oval(0, 0, ww(vy), ry * 0.8), light(c, 0.35)); g.restore();
      for (let n = 0; n < 3; n++) { const q = (s.t * 0.32 + n * 0.37 + i * 0.21) % 1, by = -10 + (vy + 16) * q; if (by > vy + 10) { g.globalAlpha = 0.45; fill(g, circle(Math.sin(n * 2 + i) * w * 0.2, by, 3 + n), '#ffffff'); } } g.restore();
      sprite(g, 'musik-glasfor' + i, w + 20, h * 2 + 40, (q) => { q.strokeStyle = 'rgba(255,255,255,.95)'; q.lineWidth = 5; q.lineJoin = 'round'; q.stroke(sh); q.strokeStyle = 'rgba(120,150,190,.35)'; q.lineWidth = 2; q.stroke(sh); q.strokeStyle = '#ffffff'; q.lineWidth = 5; q.beginPath(); q.ellipse(0, -h, w / 2, ry, 0, 0, TAU); q.stroke(); line(q, 'rgba(255,255,255,.75)', 7, (p) => { p.moveTo(-w * 0.35, -h * 0.84); p.lineTo(-w * 0.28, -h * 0.24); }); });
      if (l > 0.05) { eyes(g, 0, -h * 0.32, w * 0.34, w * 0.07, { happy: l < 0.75 }); mouth(g, 0, -h * 0.24, w * 0.18, l); }
      g.restore();
    }
  },
  trut(g, f, s, b) {
    paa(g, f.x + f.w / 2, f.y + f.h * 0.66, 'trut-stativ', f.w + 40, 60, (q) => { clay(q, box(-f.w / 2 - 10, -13, f.w + 20, 26, 13), '#c98a55', -13, 13, 5); });
    for (let i = 0; i < ANTAL; i++) {
      const l = s.lys[i], x = kol(f, i), h = f.h * (0.74 - i * 0.04), y1 = f.y + f.h * 0.76, W = b * (0.96 - i * 0.022); g.save(); dis(g, s, i); g.translate(x, y1);
      // Gummibolden klemmes sammen, og tragten blæser op
      g.save(); g.translate(0, f.h * 0.115); g.scale(1 + l * 0.22, 1 - l * 0.34); sprite(g, 'musik-trutbold' + i, b + 10, f.h * 0.3, (q) => { const r = f.h * 0.105; clay(q, oval(0, 0, b * 0.33, r), FARVER[i], -r, r, 7); gloss(q, -b * 0.12, -r * 0.42, b * 0.07, r * 0.16); clay(q, box(-b * 0.13, -r - 8, b * 0.26, 18, 5), dark(FARVER[i], 0.25), -r - 8, -r + 10, 2); }); g.restore();
      g.scale(1 + l * 0.1, 1 + l * 0.05);
      sprite(g, 'musik-trut' + i, b * 1.2, h * 2 + 60, (q) => {
        const horn = path((p) => { p.moveTo(-9, 0); p.lineTo(-11, -h * 0.5); p.bezierCurveTo(-13, -h * 0.76, -W * 0.34, -h * 0.84, -W / 2, -h); p.lineTo(W / 2, -h); p.bezierCurveTo(W * 0.34, -h * 0.84, 13, -h * 0.76, 11, -h * 0.5); p.lineTo(9, 0); p.closePath(); }); clay(q, horn, '#ffcb3a', -h, 0, 6);
        clay(q, oval(0, -h, W / 2 + 1, W * 0.2), '#ffdf7a', -h - W * 0.2, -h + W * 0.2, 3); fill(q, oval(0, -h + 1, W * 0.41, W * 0.14), '#7a4a1e'); gloss(q, -4, -h * 0.42, 3, h * 0.13, 0, 0.6); clay(q, box(-15, -h * 0.34, 30, 12, 5), FARVER[i], -h * 0.34, -h * 0.34 + 12, 2);
      });
      if (l > 0.05) { g.save(); g.globalAlpha *= l; line(g, '#fff6c8', 6, (q) => { for (const d of [-0.5, 0, 0.5]) { const r = W * 0.34, a = d - Math.PI / 2; q.moveTo(Math.cos(a) * r, -h - W * 0.1 + Math.sin(a) * r * 0.7); q.lineTo(Math.cos(a) * (r + 26 * (1.4 - l)), -h - W * 0.1 + Math.sin(a) * (r + 26 * (1.4 - l)) * 0.7); } }); g.restore(); }
      g.restore();
    }
  },
  harpe(g, f, s, b) {
    const X0 = f.x + b * 0.06, X1 = f.x + f.w - b * 0.06, hals = (x: number) => { const u = (x - X0) / (X1 - X0); return f.y + f.h * (0.05 + 0.2 * Math.sin(u * Math.PI * 1.05) ** 1.4); }, bund = (x: number) => f.y + f.h * (0.95 - 0.02 * Math.sin(((x - X0) / (X1 - X0)) * Math.PI));
    paa(g, f.x + f.w / 2, f.y + f.h / 2, 'harpe-ramme', f.w + 60, f.h + 60, (q) => {
      q.translate(-f.x - f.w / 2, -f.y - f.h / 2); shadow(q, f.x + f.w / 2, f.y + f.h + 4, f.w * 0.5, 0.2); fill(q, box(X0, f.y + 22, X1 - X0, f.h - 34, 20), 'rgba(255,246,230,.16)');
      clay(q, path((p) => { p.moveTo(X0 - 14, bund(X0) - 8); for (let x = X0; x <= X1; x += 20) p.lineTo(x, bund(x) - 10); p.lineTo(X1 + 14, bund(X1) - 8); p.lineTo(X1 + 14, f.y + f.h + 6); p.lineTo(X0 - 14, f.y + f.h + 6); p.closePath(); }), '#e8a93a', f.y + f.h * 0.9, f.y + f.h + 6, 6);
      clay(q, path((p) => { p.moveTo(X0 - 14, f.y - 4); for (let x = X0; x <= X1; x += 14) p.lineTo(x, hals(x) - 14); p.lineTo(X1 + 14, f.y + 4); p.lineTo(X1 + 14, f.y + 32); for (let x = X1; x >= X0; x -= 14) p.lineTo(x, hals(x) + 14); p.lineTo(X0 - 14, f.y + 26); p.closePath(); }), '#ffcb3a', f.y - 8, f.y + f.h * 0.33, 6);
      for (const x of [X0 - 4, X1 + 4]) { clay(q, box(x - 12, f.y, 24, f.h, 11), '#ffcb3a', f.y, f.y + f.h, 5); clay(q, circle(x, f.y - 1, 21), '#ffb52e', f.y - 22, f.y + 20, 4); gloss(q, x - 6, f.y - 8, 6, 4); }
    });
    for (let i = 0; i < ANTAL; i++) {
      const l = s.lys[i], x = kol(f, i), y0 = hals(x) + 10, y1 = bund(x) - 8, sv = Math.sin(s.t * 70) * 15 * l * l; g.save(); dis(g, s, i);
      if (l > 0.02) line(g, `rgba(255,246,200,${l * 0.7})`, 22, (q) => { q.moveTo(x, y0); q.quadraticCurveTo(x + sv, (y0 + y1) / 2, x, y1); });
      line(g, dark(FARVER[i], 0.3), 11, (q) => { q.moveTo(x + 2, y0); q.quadraticCurveTo(x + sv + 2, (y0 + y1) / 2, x + 2, y1); }); line(g, FARVER[i], 9, (q) => { q.moveTo(x, y0); q.quadraticCurveTo(x + sv, (y0 + y1) / 2, x, y1); }); line(g, 'rgba(255,255,255,.55)', 2.5, (q) => { q.moveTo(x - 2, y0); q.quadraticCurveTo(x + sv - 2, (y0 + y1) / 2, x - 2, y1); });
      paa(g, x + sv * 0.5, (y0 + y1) / 2 + 20, 'harpeperle' + i, 60, 60, (q) => { clay(q, circle(0, 0, 22), FARVER[i], -22, 22, 4); gloss(q, -7, -9, 6, 4); }); paa(g, x, y0 - 8, 'harpeskrue', 30, 30, (q) => clay(q, circle(0, 0, 10), '#fffaf0', -10, 10, 2)); g.restore();
    }
  },
  robot(g, f, s, b) {
    const top = f.h * 0.4, kh = f.h - top - 22, max = Math.max(...s.lys);
    paa(g, f.x + f.w / 2, f.y + f.h / 2, 'robot-krop', f.w + 60, f.h + 70, (q) => { const X = f.w / 2 + 8, Y = f.h / 2; shadow(q, 0, Y + 4, X, 0.2); for (const d of [-1, 1]) { line(q, '#8fa3b8', 9, (p) => { p.moveTo(d * f.w * 0.3, -Y + 10); p.lineTo(d * f.w * 0.33, -Y - 12); }); clay(q, circle(d * f.w * 0.33, -Y - 16, 13), PAL.red, -Y - 29, -Y - 3, 3); } clay(q, box(-X, -Y, X * 2, f.h + 2, 36), '#6fc4cf', -Y, Y + 2, 10); clay(q, box(-f.w * 0.36, -Y + 16, f.w * 0.72, top - 30, 24), '#3a4668', -Y + 16, -Y + top - 14, 5); });
    // Skærmen: øjne, der følger med, og en bølge, der spiller
    const cy = f.y + 16 + (top - 30) / 2, W = f.w * 0.34; line(g, '#5fe3ff', 5, (q) => { for (let x = -W; x <= W; x += 8) q.lineTo(f.x + f.w / 2 + x, cy + Math.sin(x * 0.06 + s.t * 14) * (4 + 26 * max) * Math.cos((x / W) * 1.5)); });
    for (const d of [-1, 1]) { const x = f.x + f.w / 2 + d * f.w * 0.13; fill(g, circle(x, cy, 21), '#3a4668'); fill(g, box(x - 14, cy - (max > 0.4 ? 4 : 16), 28, max > 0.4 ? 8 : 32, 14), '#7ff0ff'); }
    for (let i = 0; i < ANTAL; i++) { const l = s.lys[i]; g.save(); dis(g, s, i); g.translate(kol(f, i), f.y + top + kh / 2 + l * 5); glød(g, box(-b / 2 + 1, -kh / 2 - 7, b - 2, kh + 14, 24), l); sprite(g, 'musik-rob' + i, b, kh + 16, (q) => { clay(q, box(-b / 2 + 7, -kh / 2, b - 14, kh, 20), FARVER[i], -kh / 2, kh / 2, 10); clay(q, box(-b / 2 + 17, -kh / 2 + 11, b - 34, kh - 30, 13), light(FARVER[i], 0.28), -kh / 2 + 11, kh / 2 - 19, 3); eyes(q, 0, -8, b * 0.26, 6); mouth(q, 0, 8, b * 0.17, 0); }); g.restore(); }
  },
};

/** Små billeder af instrumenterne til kassen og gættekortene, ca. 130 × 120 omkring (0, 0). */
export function ikon(g: G, k: Klang) { sprite(g, 'musik-ikon-' + k, 180, 180, (q) => { const z = k === 'trut' ? 0.88 : k === 'kor' ? 0.92 : 1; q.scale(z, z); IKON[k](q); }); }
const IKON: Record<Klang, (g: G) => void> = {
  xylofon: (g) => { for (const y of [-20, 22]) clay(g, box(-62, y - 6, 124, 12, 6), '#c98a55', y - 6, y + 6, 2); for (let i = 0; i < 6; i++) { const h = 100 - i * 10; clay(g, box(-60 + i * 20.5, -h / 2, 17, h, 7), FARVER[i], -h / 2, h / 2, 3); for (const s of [-1, 1]) fill(g, circle(-51.5 + i * 20.5, s * 21, 3), '#fffaf0'); } g.save(); g.translate(18, 26); g.rotate(-0.7); line(g, '#a9714b', 7, (q) => { q.moveTo(0, 0); q.lineTo(62, 0); }); clay(g, circle(0, 0, 14), PAL.pink, -14, 14, 3); g.restore(); },
  klaver: (g) => { clay(g, box(-64, -54, 128, 104, [18, 18, 8, 8]), '#7b4fc4', -54, 50, 6); clay(g, box(-26, -48, 52, 32, 5), '#fffaf0', -48, -16, 1); line(g, PAL.pink, 4, (q) => { q.moveTo(-12, -28); q.lineTo(-12, -42); q.lineTo(8, -44); q.lineTo(8, -30); }); fill(g, oval(-16, -27, 6, 4.5), PAL.pink); fill(g, oval(4, -29, 6, 4.5), PAL.pink); for (let i = 0; i < 7; i++) clay(g, box(-58 + i * 16.6, -8, 15.6, 52, [1, 1, 5, 5]), '#fffaf0', -8, 44, 2); for (const i of [0, 1, 3, 4, 5]) fill(g, box(-47 + i * 16.6, -8, 9.5, 29, [0, 0, 3, 3]), '#4a3d63'); for (const x of [-54, 42]) clay(g, box(x, 48, 12, 14, 4), dark('#7b4fc4', 0.2), 48, 62, 2); },
  trommer: (g) => { shadow(g, 0, 50, 60, 0.2); clay(g, path((p) => { p.moveTo(-56, -14); p.lineTo(-50, 34); p.quadraticCurveTo(0, 58, 50, 34); p.lineTo(56, -14); p.closePath(); }), PAL.red, -16, 50, 6); for (let n = -2; n <= 2; n++) line(g, '#ffd98a', 5, (q) => { q.moveTo(n * 23 - 11, 4); q.lineTo(n * 22, 40); q.lineTo(n * 23 + 11, 4); }); clay(g, oval(0, -14, 58, 25), '#c9443d', -39, 11, 3); clay(g, oval(0, -16, 51, 20), '#fff6e6', -36, 4, 2); for (const s of [-1, 1]) { g.save(); g.translate(s * 14, -22); g.rotate(s * 0.75); line(g, '#c98a55', 8, (q) => { q.moveTo(0, 0); q.lineTo(0, -54); }); clay(g, circle(0, 0, 9), '#e0a56e', -9, 9, 2); g.restore(); } },
  kor: (g) => { for (const [x, y, k, id] of [[-34, 48, 0.4, 'isbjoern'], [34, 48, 0.36, 'killing'], [0, 58, 0.36, 'hund']] as const) { g.save(); g.translate(x, y); g.scale(k, k); dyretFast(g, id); g.restore(); } for (const [x, y, c] of [[-52, -52, PAL.pink], [4, -56, PAL.yellow], [52, -48, PAL.blue]] as const) node(g, x, y, c); },
  glas: (g) => { [[-42, 0.8, 0], [0, 0.55, 3], [42, 0.32, 5]].forEach(([x, v, i]) => { const sh = path((p) => { p.moveTo(x - 19, -48); p.lineTo(x - 14, 44); p.quadraticCurveTo(x, 50, x + 14, 44); p.lineTo(x + 19, -48); p.closePath(); }); fill(g, sh, 'rgba(236,248,255,.85)'); g.save(); g.clip(sh); fill(g, box(x - 22, 48 - v * 92, 44, 100, 0), FARVER[i]); fill(g, oval(x, 48 - v * 92, 20, 5), light(FARVER[i], 0.4)); g.restore(); g.strokeStyle = '#b9d3e6'; g.lineWidth = 3.5; g.stroke(sh); line(g, 'rgba(255,255,255,.9)', 4, (q) => { q.moveTo(x - 12, -34); q.lineTo(x - 9, 14); }); }); g.save(); g.translate(26, -48); g.rotate(0.6); line(g, '#b9b4c6', 6, (q) => { q.moveTo(0, 0); q.lineTo(0, 48); }); clay(g, oval(0, -4, 10, 15), '#d6d2e2', -19, 11, 2); g.restore(); },
  trut: (g) => { g.rotate(-0.25); clay(g, oval(-46, 14, 25, 21), PAL.red, -7, 35, 5); gloss(g, -54, 5, 8, 4); clay(g, path((p) => { p.moveTo(-24, 6); p.lineTo(8, 4); p.bezierCurveTo(28, 2, 34, -22, 52, -40); p.lineTo(60, 52); p.bezierCurveTo(40, 40, 28, 24, 8, 24); p.lineTo(-24, 22); p.closePath(); }), '#ffcb3a', -40, 52, 5); clay(g, oval(56, 6, 13, 47), '#ffdf7a', -41, 53, 3); fill(g, oval(57, 6, 8, 38), '#7a4a1e'); clay(g, box(-24, 2, 12, 24, 4), '#c9443d', 2, 26, 2); },
  harpe: (g) => { g.lineJoin = 'round'; for (let i = 0; i < 6; i++) line(g, FARVER[i], 4, (q) => { q.moveTo(-28 + i * 13, -34 + Math.sin(i * 0.7) * 12); q.lineTo(-28 + i * 13, 46 - i * 13); }); clay(g, path((p) => { p.moveTo(-50, -56); p.lineTo(-36, -56); p.lineTo(-36, 56); p.lineTo(-50, 56); p.closePath(); }), '#ffcb3a', -56, 56, 3); clay(g, path((p) => { p.moveTo(-50, -58); p.bezierCurveTo(-20, -70, 0, -20, 26, -34); p.bezierCurveTo(44, -44, 58, -40, 58, -24); p.lineTo(46, -18); p.bezierCurveTo(30, -28, 20, -6, 0, -20); p.bezierCurveTo(-16, -34, -26, -48, -50, -44); p.closePath(); }), '#ffcb3a', -62, -12, 4); clay(g, path((p) => { p.moveTo(-50, 44); p.lineTo(46, -26); p.lineTo(58, -18); p.lineTo(-34, 58); p.lineTo(-50, 58); p.closePath(); }), '#e8a93a', -26, 58, 4); },
  robot: (g) => { line(g, '#8fa3b8', 6, (q) => { q.moveTo(0, -40); q.lineTo(0, -58); }); clay(g, circle(0, -60, 9), PAL.red, -69, -51, 2); clay(g, box(-60, -44, 120, 100, 22), '#6fc4cf', -44, 56, 7); clay(g, box(-44, -34, 88, 40, 13), '#3a4668', -34, 6, 3); for (const s of [-1, 1]) fill(g, circle(s * 18, -15, 9), '#7ff0ff'); line(g, '#7ff0ff', 4, (q) => q.arc(0, -10, 9, 0.4, Math.PI - 0.4)); for (let i = 0; i < 4; i++) clay(g, box(-46 + i * 24, 16, 20, 28, 7), FARVER[i * 2], 16, 44, 3); },
};
const node = (g: G, x: number, y: number, c: string) => { fill(g, oval(x - 6, y + 10, 9, 7, -0.4), c); fill(g, box(x, y - 18, 4, 30, 2), c); fill(g, path((p) => { p.moveTo(x + 3, y - 18); p.quadraticCurveTo(x + 18, y - 12, x + 13, y + 2); p.quadraticCurveTo(x + 11, y - 6, x + 3, y - 8); }), c); };
const dyretFast = (g: G, id: DyrId) => dyr(g, id, { t: 1, open: 0.8, sit: true });
export { node as nodetegn };
