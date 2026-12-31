/** Tegninger til talstedets nye spil: Dryps butik og Vippen. */
import type { G } from '../engine/scene';
import { TAU, dark, light, seeded } from '../engine/util';
import { INK, PAL, blinkAt, box, cheeks, circle, clay, eyes, fill, gloss, line, mouth, oval, path, poly, shadow, sprite } from './kit';
import { at, blobs, crown, glow, land, lump, pennant, puff, softTree, sprinkle, star, tufts, wash } from './envs';
import { icon } from './icons';
import type { WordId } from '../words';

const HVID = '#fffaf0', GULD = '#ffcb3a';
const ciffer = (g: G, s: string | number, x: number, y: number, size: number, c = INK) => { g.fillStyle = c; g.font = `700 ${size}px Fredoka, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(s), x, y + size * 0.04); };

// ---- Legetøjsmønter. Prikkerne på kanten er, hvad mønten er værd ----
export const MOENT: Record<number, { c: string; r: number }> = { 1: { c: '#ff9a5c', r: 36 }, 2: { c: '#48b9d6', r: 40 }, 5: { c: '#a77be6', r: 46 }, 10: { c: '#ffc63a', r: 52 }, 20: { c: '#ff7fae', r: 56 } };
export function moent(g: G, v: number) {
  const { c, r } = MOENT[v];
  sprite(g, 'tal-moent' + v, 140, 140, (q) => {
    shadow(q, 0, r * 0.82, r * 0.95, 0.24);
    // Hver slags har sin egen kant, så de også kan kendes på formen: rund, bølget, blomst og sol
    const n = v === 1 ? 0 : v === 2 ? 8 : v === 5 ? 5 : v === 10 ? 10 : 12, d = v === 2 ? 2.5 : v === 5 ? 5 : 3.5;
    const p = path((z) => { for (let i = 0; i <= 120; i++) { const a = (i / 120) * TAU - Math.PI / 2, k = r - d + (n ? Math.abs(Math.cos((a + Math.PI / 2) * n * 0.5)) * d * 1.6 : d); z.lineTo(Math.cos(a) * k, Math.sin(a) * k); } z.closePath(); });
    clay(q, p, c, -r, r, 6); fill(q, circle(0, 0, r * 0.74), light(c, 0.72)); q.strokeStyle = dark(c, 0.12); q.lineWidth = 2; q.stroke(circle(0, 0, r * 0.74));
    // Tallet, og lige så mange prikker som kroner
    ciffer(q, v, 0, v > 5 ? -5 : -r * 0.17, r * (v > 9 ? 0.72 : 0.88), dark(c, 0.42));
    const per = v > 10 ? 10 : 5, pr = v > 5 ? 2.7 : v > 2 ? 3.4 : 4.2, rows = Math.ceil(v / per); for (let i = 0; i < v; i++) { const k = Math.min(per, v - Math.floor(i / per) * per); fill(q, circle(((i % per) - (k - 1) / 2) * pr * 2.6, r * 0.42 + (Math.floor(i / per) - (rows - 1) / 2) * pr * 2.6, pr), dark(c, 0.22)); }
    gloss(q, -r * 0.45, -r * 0.72, r * 0.26, r * 0.1, -0.5, 0.6);
  });
}

// ---- Varer: alle ca. 110 store, centreret ----
export type Vare = 'aeble' | 'banan' | 'bolle' | 'fisk' | 'blomst' | 'gulerod';
export const VARER: Vare[] = ['aeble', 'banan', 'bolle', 'fisk', 'blomst', 'gulerod'];
export function vare(g: G, v: Vare | WordId, zoom = 1) {
  sprite(g, 'tal-vare' + v, 130, 130, (q) => {
    if (v === 'bolle') {
      clay(q, path((p) => { p.moveTo(-54, 18); p.bezierCurveTo(-58, -30, -30, -44, 0, -44); p.bezierCurveTo(30, -44, 58, -30, 54, 18); p.bezierCurveTo(50, 40, -50, 40, -54, 18); }), '#e8a558', -44, 36, 8); fill(q, path((p) => { p.moveTo(-52, 20); p.bezierCurveTo(-30, 30, 30, 30, 52, 20); p.bezierCurveTo(46, 40, -46, 40, -52, 20); }), '#f8dba6');
      for (const [x, y, r] of [[-26, -14, -0.5], [-6, -28, 0.2], [16, -20, 0.6], [32, -2, 0.3], [2, -6, -0.3], [-38, 4, 0.4]]) fill(q, oval(x, y, 5.5, 3, r), '#fff3d6'); gloss(q, -22, -30, 13, 5, -0.4, 0.45);
    } else if (v === 'gulerod') {
      q.rotate(0.5); for (const a of [-0.45, 0, 0.45]) { q.save(); q.translate(0, -30); q.rotate(a); clay(q, oval(0, -17, 7.5, 21), '#5cc46a', -38, 4, 2); q.restore(); }
      clay(q, path((p) => { p.moveTo(-21, -26); p.bezierCurveTo(-26, 0, -10, 40, 0, 56); p.bezierCurveTo(10, 40, 26, 0, 21, -26); p.bezierCurveTo(14, -37, -14, -37, -21, -26); }), '#ff9040', -35, 56, 6); for (const [x, y, w] of [[-10, -12, 12], [6, 2, 11], [-5, 18, 9]]) line(q, dark('#ff9040', 0.18), 3, (z) => { z.moveTo(x - w / 2, y); z.quadraticCurveTo(x, y + 3, x + w / 2, y); });
    } else icon(q, v as WordId);
  }, zoom);
}

// ---- Butikken ----
export const BUTIK = { disk: 0.545, kant: 0.735 };
/** Væg, vindue, hylder og markise. Disken for sig selv, så kunden kan stå bag den. */
export function butikBag(g: G, w: number, h: number) {
  const f = h * BUTIK.disk; wash(g, w, 0, h, '#fdf0d8', '#ffe7cf'); g.save(); g.globalAlpha = 0.55; for (let x = 0; x < w; x += 92) { g.fillStyle = '#ffdcc2'; g.fillRect(x, 0, 46, f + 30); } g.restore();
  // Vinduet ud mod gaden
  const [x0, y0, vw, vh] = VINDUE(w, h); clay(g, box(x0 - 14, y0 - 14, vw + 28, vh + 28, 22), '#58b7a6', y0 - 14, y0 + vh + 14, 6); g.save(); g.clip(box(x0, y0, vw, vh, 12)); g.translate(x0, y0); wash(g, vw, 0, vh, '#9fdcf6', '#e2f5ee'); puff(g, vw * 0.6, 40, 0.5); land(g, vw + 40, vh, vh * 0.7, 6, 1.6, 0.6, '#a9dd8d'); clay(g, box(20, vh * 0.42, 52, vh * 0.3, 5), '#ffb7a0', vh * 0.42, vh * 0.72, 3); clay(g, poly(10, vh * 0.43, 46, vh * 0.24, 82, vh * 0.43), '#e2706a', vh * 0.24, vh * 0.43, 3); fill(g, box(36, vh * 0.56, 18, vh * 0.16, 5), '#8a5a4a'); g.fillStyle = '#e9d6b4'; g.fillRect(0, vh * 0.8, vw, vh * 0.2); g.restore();
  // Hylder med krukker, brød og blomster
  const hx = w * 0.53, hw = w * 0.47 + 30; for (const [r, y] of [f - 34, f - 168, f - 302].entries()) {
    if (y < 110) continue; fill(g, box(hx + 6, y + 14, hw, 22, 8), 'rgba(120,70,40,.12)'); clay(g, box(hx, y, hw, 18, 8), '#d59a62', y, y + 18, 4); const rnd = seeded(7 + r), n = Math.floor((hw - 40) / 74);
    for (let i = 0; i < n; i++) { const x = hx + 42 + i * 74, c = ['#ff9fb6', '#8fd6c8', '#ffd166', '#b9a0ee', '#8ecbf4', '#ffb27a'][Math.floor(rnd() * 6)], k = (i + r) % 3;
      if (k === 0) { const j = box(x - 24, y - 62, 48, 62, [10, 10, 14, 14]); fill(g, j, 'rgba(255,255,255,.75)'); g.save(); g.clip(j); for (let m = 0; m < 16; m++) clay(g, circle(x - 18 + (m % 4) * 12 + rnd() * 3, y - 7 - Math.floor(m / 4) * 11, 7), m % 2 ? c : light(c, 0.3), y - 60, y, 1); g.restore(); clay(g, box(x - 26, y - 74, 52, 15, 6), dark(c, 0.06), y - 74, y - 59, 2); fill(g, box(x - 18, y - 52, 6, 36, 3), 'rgba(255,255,255,.7)'); }
      else if (k === 1) { clay(g, path((p) => { p.moveTo(x - 24, y - 40); p.lineTo(x + 24, y - 40); p.lineTo(x + 18, y); p.lineTo(x - 18, y); p.closePath(); }), c, y - 40, y, 4); for (const [a, b] of [[-13, -52], [4, -60], [16, -49]]) { line(g, '#5cb865', 4, (q) => { q.moveTo(x, y - 38); q.lineTo(x + a, y + b); }); for (let m = 0; m < 5; m++) fill(g, circle(x + a + Math.cos(m * 1.257) * 6, y + b + Math.sin(m * 1.257) * 6, 4.6), HVID); fill(g, circle(x + a, y + b, 3.6), GULD); } }
      else { clay(g, box(x - 27, y - 46, 54, 46, 8), light(c, 0.15), y - 46, y, 4); clay(g, box(x - 30, y - 56, 60, 15, 6), c, y - 56, y - 41, 2); clay(g, box(x - 6, y - 56, 12, 56, 2), HVID, y - 56, y, 1); }
    }
  }
  g.save(); g.globalAlpha = 0.34; g.fillStyle = '#fff0dc'; g.fillRect(w * 0.5, 0, w, f); g.restore();
  // Markisen
  const n = Math.round(w / 74), k = w / n; for (let i = 0; i < n; i++) clay(g, path((p) => { p.moveTo(i * k - 0.5, -10); p.lineTo((i + 1) * k + 0.5, -10); p.lineTo((i + 1) * k + 0.5, 62); p.arc((i + 0.5) * k, 62, k / 2 + 0.5, 0, Math.PI); p.closePath(); }), i % 2 ? '#fff3df' : '#f7a4a0', -10, 62 + k / 2, 4); fill(g, box(-10, 0, w + 20, 7, 0), 'rgba(120,50,50,.12)');
  glow(g, w * 0.4, f - 90, 330, '#fffdf0', 0.7);
}
/** Vinduet: venstre, top, bredde, højde. */
export const VINDUE = (_w: number, h: number): [number, number, number, number] => [152, 130, 168, h * BUTIK.disk - 190];
/** Disken set fra købmandens side: bordplade, kant og hylden under. Tegnes oven på kunden. */
export function disk(g: G, w: number, h: number) {
  const a = h * BUTIK.disk, b = h * BUTIK.kant; wash(g, w, b, h, '#6fc3b4', '#4fa596'); for (let x = -20; x < w; x += 128) { clay(g, box(x + 10, b + 34, 108, h - b, 16), '#7fd0c1', b + 34, h + 40, 5); }
  g.fillStyle = 'rgba(30,60,70,.2)'; g.fillRect(0, b + 14, w, 20); clay(g, path((p) => { p.moveTo(-20, a); p.lineTo(w + 20, a); p.lineTo(w + 20, b); p.lineTo(-20, b); p.closePath(); }), '#f0c78c', a, b, 5);
  g.save(); g.globalAlpha = 0.22; const r = seeded(9); for (let y = a + 14; y < b - 8; y += 17) { const d = r() * 14; line(g, '#a9714b', 2.6, (q) => { q.moveTo(-5, y); q.bezierCurveTo(w * 0.3, y + d - 7, w * 0.6, y - d + 7, w + 5, y + 2); }); } g.restore();
  clay(g, box(-20, b - 6, w + 40, 30, 12), '#dba263', b - 6, b + 24, 6); fill(g, box(-10, a, w + 20, 5, 0), 'rgba(255,255,255,.55)');
}
/** Kasseapparatet. vis = tallet i ruden, ud = hvor langt skuffen er ude (0–1). Origo ved bunden. */
export function kasse(g: G, vis: number | null, ud: number, t: number) {
  sprite(g, 'tal-kasse', 200, 220, (q) => {
    q.translate(0, 90); shadow(q, 0, 2, 92, 0.26); clay(q, box(-78, -58, 156, 58, 14), '#e8776f', -58, 0, 6); clay(q, path((p) => { p.moveTo(-66, -56); p.lineTo(-54, -112); p.quadraticCurveTo(-52, -120, -42, -120); p.lineTo(42, -120); p.quadraticCurveTo(52, -120, 54, -112); p.lineTo(66, -56); p.closePath(); }), '#f28b80', -120, -56, 5);
    for (let i = 0; i < 6; i++) clay(q, circle(-34 + (i % 3) * 34, -98 + Math.floor(i / 3) * 24, 9.5), ['#ffd166', '#fff3df', '#8fd6c8'][i % 3], -110, -60, 2);
    clay(q, box(-50, -172, 100, 56, 14), '#58b7a6', -172, -116, 5); fill(q, box(-40, -163, 80, 38, 8), '#2f4a5a');
  });
  if (vis !== null) { ciffer(g, vis, 0, -54, 34, '#b9ffd9'); } else { eyes(g, 0, -58, 30, 5.5, { blink: blinkAt(t, 3) }); g.save(); g.strokeStyle = '#b9ffd9'; g.restore(); for (const s of [-1, 1]) fill(g, circle(s * 15, -58, 6.4 * (1 - blinkAt(t, 3)) + 0.5), '#b9ffd9'); line(g, '#b9ffd9', 3, (c) => { c.moveTo(-6, -49); c.quadraticCurveTo(0, -45, 6, -49); }); }
  g.save(); g.translate(0, 90 - 24 + ud * 26); g.scale(1 + ud * 0.06, 1); clay(g, box(-64, -20, 128, 34, 9), '#ffd9c9', -20, 14, 4); clay(g, box(-16, -8, 32, 10, 5), '#c9665f', -8, 2, 2); g.restore();
}
/** Træbakken med plads til to rækker à fem. */
export function bakke(g: G, W: number, H: number, huller: [number, number, number][], filt: string) {
  sprite(g, `tal-bakke${W}${H}${filt}${huller.join('|')}`, W + 70, H + 70, (q) => { shadow(q, 0, H / 2 + 4, W * 0.56, 0.3); clay(q, box(-W / 2, -H / 2, W, H, 34), '#c98a55', -H / 2, H / 2, 9); fill(q, box(-W / 2 + 13, -H / 2 + 12, W - 26, H - 26, 24), dark(filt, 0.1)); fill(q, box(-W / 2 + 13, -H / 2 + 17, W - 26, H - 31, 22), filt); for (const [x, y, r] of huller) { fill(q, oval(x, y, r, r * 0.92), dark(filt, 0.13)); fill(q, oval(x, y + 3, r * 0.95, r * 0.85), light(filt, 0.25)); } });
}
/** Trækassen, varerne ligger i. Origo midt i. */
export function vareKasse(g: G, v: Vare) {
  sprite(g, 'tal-vk' + v, 260, 220, (q) => {
    shadow(q, 0, 74, 112, 0.34); clay(q, box(-100, -54, 200, 130, 16), '#b87a4a', -54, 76, 5); fill(q, box(-90, -46, 180, 70, 12), '#7d5236');
    for (const [x, y, r] of [[-58, -26, -0.3], [58, -28, 0.3], [-30, -40, 0.2], [32, -40, -0.2], [0, -46, 0], [-62, 6, 0.2], [62, 4, -0.25]]) { q.save(); q.translate(x, y); q.rotate(r); q.scale(0.62, 0.62); q.globalAlpha = 0.96; vare(q, v, 0.62); q.restore(); }
    for (const [y, c] of [[14, '#d59a62'], [46, '#cb8f58']] as const) { clay(q, box(-106, y, 212, 29, 9), c, y, y + 29, 4); for (const x of [-92, 92]) fill(q, circle(x, y + 14, 3.4), '#8d6a4c'); }
  });
}
/** Papirsposen med hank og et hjerte. Origo ved bunden. */
export function pose(g: G, k = 1) {
  g.save(); g.scale(2 - k, k); sprite(g, 'tal-pose', 200, 260, (q) => { q.translate(0, 100); shadow(q, 0, 2, 74, 0.28); line(q, '#e2706a', 7, (c) => { c.moveTo(-26, -150); c.bezierCurveTo(-26, -196, 26, -196, 26, -150); });
    clay(q, path((p) => { p.moveTo(-60, -156); for (let i = 0; i < 8; i++) p.lineTo(-60 + (i + 0.5) * 15, i % 2 ? -156 : -148), p.lineTo(-60 + (i + 1) * 15, -156); p.lineTo(66, -6); p.quadraticCurveTo(0, 10, -66, -6); p.closePath(); }), '#eec48e', -156, 4, 7); fill(q, poly(38, -152, 60, -156, 66, -6, 48, -2), 'rgba(140,90,50,.16)');
    fill(q, path((p) => { const y = -78, r = 25; p.moveTo(0, y + r); p.bezierCurveTo(-r * 1.8, y - r * 0.2, -r * 0.8, y - r * 1.4, 0, y - r * 0.4); p.bezierCurveTo(r * 0.8, y - r * 1.4, r * 1.8, y - r * 0.2, 0, y + r); }), '#ff8a94'); }); g.restore();
}
/** Prisskilt i snor: tallet og lige så mange prikker. Origo midt i. */
export function pris(g: G, n: number, zoom = 1) {
  sprite(g, 'tal-pris' + n, 130, 120, (q) => {
    const p = path((z) => { z.moveTo(-34, -34); z.lineTo(38, -34); z.quadraticCurveTo(50, -34, 50, -22); z.lineTo(50, 26); z.quadraticCurveTo(50, 38, 38, 38); z.lineTo(-34, 38); z.lineTo(-58, 2); z.closePath(); }); fill(q, path((z) => { z.addPath(p, new DOMMatrix([1, 0, 0, 1, 2, 5])); }), 'rgba(46,31,71,.18)'); clay(q, p, '#ffe08a', -34, 38, 4); fill(q, circle(-40, 2, 6), '#a9714b');
    ciffer(q, n, 8, n > 10 ? -9 : -7, 42); const r = n > 10 ? 2.6 : 3.6, rows = Math.ceil(n / 5); for (let i = 0; i < n; i++) { const k = Math.min(5, n - Math.floor(i / 5) * 5); fill(q, circle(8 + ((i % 5) - (k - 1) / 2) * r * 2.8, 24 + (Math.floor(i / 5) - (rows - 1) / 2) * r * 2.5, r), '#e2706a'); }
  }, zoom);
}
/** Talebobbel med hale ned mod (hx, hy). Origo midt i. */
export function boble(g: G, W: number, H: number, hx: number, hy: number) {
  sprite(g, `tal-boble${W}${H}${hx | 0}${hy | 0}`, W + 160, H + 160, (q) => {
    const p = path((z) => { z.roundRect(-W / 2, -H / 2, W, H, 46); }), b = path((z) => { z.moveTo(-W / 2 + 20, H / 2 - 74); z.quadraticCurveTo(-W / 2 - 4, H / 2 + 4, hx, hy); z.quadraticCurveTo(-W / 2 + 50, H / 2 + 14, -W / 2 + 96, H / 2 - 20); z.closePath(); });
    q.save(); q.translate(3, 9); q.globalAlpha = 0.16; for (const s of [b, p]) fill(q, s, '#7a4a50'); q.restore(); fill(q, b, '#fffdf8'); fill(q, p, '#fffdf8');
  });
}
