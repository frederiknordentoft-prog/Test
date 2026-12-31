/** Tegninger til talstedets nye spil: Dryps butik og Vippen. */
import type { G } from '../engine/scene';
import { TAU, dark, light, seeded } from '../engine/util';
import { INK, blinkAt, box, cheeks, circle, clay, eyes, fill, gloss, line, mouth, oval, path, poly, shadow, sprite } from './kit';
import { at, blobs, crown, glow, igloo, land, lump, mound, puff, snowPine, softTree, sprinkle, star, toadstool, tufts, wash } from './envs';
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

// ---- Vippen på legepladsen ----
export const VIPPE = { jord: 0.7, hoej: 104 };
/** Legepladsen: gynger og rutsjebane i det fjerne, sandkasse under vippen og græs forrest. */
export function legeplads(g: G, w: number, h: number) {
  const j = h * VIPPE.jord, x0 = (w + 190) / 2; wash(g, w, 0, h * 0.5, '#86d3f4', '#d3f0f5', '#fff2d2'); glow(g, w * 0.74, h * 0.12, 330, '#fff6cf', 0.95); for (const [x, y, s] of [[0.27, 0.2, 0.62], [0.86, 0.17, 0.8], [0.58, 0.27, 0.42]]) puff(g, x * w, y * h, s);
  land(g, w, h, h * 0.4, 22, 2.1, 2.2, '#bfe6c8'); land(g, w, h, h * 0.455, 14, 1.7, 0.2, '#a6dd9e'); for (let i = 0; i < 9; i++) crown(g, w * (0.2 + i * 0.1), h * 0.462 + (i % 3) * 4, 30, 24, ['#8fd193', '#7fc98d', '#9bd68f'][i % 3], i + 4, 2);
  land(g, w, h, h * 0.5, 6, 2, 1, '#9bd97f', '#6fbf63');
  // Gyngestativ og rutsjebane, små og blege, så de ikke stjæler billedet
  g.save(); g.globalAlpha = 0.9; at(g, w * 0.27, h * 0.545, 0.82, () => { shadow(g, 0, 2, 100, 0.16); for (const s of [-1, 1]) line(g, '#f29a7c', 9, (q) => { q.moveTo(s * 70, -126); q.lineTo(s * 94, 0); q.moveTo(s * 70, -126); q.lineTo(s * 48, 0); }); line(g, '#f6b49c', 10, (q) => { q.moveTo(-78, -126); q.lineTo(78, -126); }); for (const [x, a] of [[-30, 0.24], [30, -0.16]]) { const e = x + Math.sin(a) * 84, y = -124 + Math.cos(a) * 84; line(g, '#fff6e6', 3, (q) => { q.moveTo(x - 10, -124); q.lineTo(e - 10, y); q.moveTo(x + 10, -124); q.lineTo(e + 10, y); }); clay(g, box(e - 17, y - 3, 34, 9, 4), '#6cb8ea', y - 3, y + 6, 2); } });
  at(g, w * 0.9, h * 0.56, 0.86, () => { shadow(g, -20, 2, 110, 0.16); clay(g, box(24, -120, 12, 122, 4), '#8c9fe6', -120, 2, 2); clay(g, box(64, -120, 12, 122, 4), '#8c9fe6', -120, 2, 2); for (const y of [-24, -50, -76, -102]) clay(g, box(28, y, 44, 8, 4), '#fff6e6', y, y + 8, 2); clay(g, path((p) => { p.moveTo(30, -122); p.bezierCurveTo(-24, -116, -30, -24, -92, -14); p.lineTo(-98, 0); p.bezierCurveTo(-16, -4, -12, -92, 34, -102); p.closePath(); }), '#ffc94f', -122, 0, 4); clay(g, poly(14, -150, 50, -186, 86, -150), '#ff8f7d', -186, -150, 4); for (const x of [22, 72]) line(g, '#8c9fe6', 6, (q) => { q.moveTo(x, -150); q.lineTo(x, -118); }); }); g.restore();
  softTree(g, w * 0.985, h * 0.62, 1.2, '#62bd6c', 3); softTree(g, 34, h * 0.6, 1.1, '#62bd6c', 8);
  // Sandkassen, vippen står i
  shadow(g, x0, j + 18, 470, 0.14); clay(g, oval(x0, j + 10, 446, 62), '#d8a869', j - 52, j + 72, 7); clay(g, oval(x0, j + 6, 426, 52), '#fbe3b0', j - 46, j + 58, 4); const r = seeded(21); g.save(); g.clip(oval(x0, j + 6, 420, 48)); for (let i = 0; i < 90; i++) { const a = r() * TAU, k = Math.sqrt(r()); fill(g, oval(x0 + Math.cos(a) * k * 420, j + 6 + Math.sin(a) * k * 48, 3 + r() * 3, 2), i % 2 ? 'rgba(200,150,80,.35)' : 'rgba(255,255,255,.55)'); } g.restore();
  at(g, x0 + 372, j + 34, 0.8, () => { clay(g, path((p) => { p.moveTo(-26, -44); p.lineTo(26, -44); p.lineTo(20, 4); p.lineTo(-20, 4); p.closePath(); }), '#ff8fba', -44, 4, 4); line(g, '#ffd166', 4, (q) => q.arc(0, -44, 24, Math.PI, 0)); clay(g, oval(0, -44, 26, 6), '#fbe3b0', -50, -38, 1); });
  land(g, w, h, h * 0.845, 6, 1.4, 2.4, '#8fd676', '#62b45c'); tufts(g, w, h * 0.87, h - 6, '#72c064', 44, 6, (x) => x < 200); sprinkle(g, w, h * 0.87, h - 10, ['#ffffff', '#ffe066', '#ff9fc0', '#c9a0ff'], 20, 17, (x) => x < 200); sprinkle(g, w, h * 0.52, h * 0.6, ['#ffffff', '#ffe066'], 18, 4);
}
/** Skildpadden, vippen ligger på. a = hældningen: øjnene følger den tunge side. Origo på jorden. */
export function skildpadde(g: G, t: number, a: number, glad: boolean) {
  const b = Math.sin(t * 2) * 1.5; g.save(); g.translate(0, -80); sprite(g, 'tal-skild', 340, 200, (q) => {
    q.translate(0, 80); shadow(q, 6, 4, 130, 0.3); for (const [x, s] of [[-66, 1], [62, 1], [-30, 0.8], [30, 0.8]]) clay(q, oval(x, -8, 24 * s, 17), '#86cf7c', -25, 9, 4); clay(q, path((p) => { p.moveTo(-104, -20); p.quadraticCurveTo(-132, -14, -138, -2); p.quadraticCurveTo(-112, 2, -92, -8); p.closePath(); }), '#86cf7c', -22, 2, 2);
    const s = path((p) => { p.moveTo(-108, -16); p.bezierCurveTo(-104, -70, -46, -98, -16, -102); p.lineTo(16, -102); p.bezierCurveTo(46, -98, 104, -70, 108, -16); p.quadraticCurveTo(0, 4, -108, -16); }); clay(q, s, '#4fae8f', -102, -6, 8); q.save(); q.clip(s); for (const [x, y, k] of [[0, -58, 25], [-52, -46, 19], [52, -46, 19], [-86, -20, 13], [86, -20, 13], [-26, -18, 14], [26, -18, 14]]) { const h = path((p) => { for (let i = 0; i < 6; i++) { const v = (i / 6) * TAU + 0.52; p.lineTo(x + Math.cos(v) * k, y + Math.sin(v) * k * 0.84); } p.closePath(); }); clay(q, h, '#7fd0a4', y - k, y + k, 3); } q.restore(); clay(q, box(-110, -26, 220, 18, 9), '#f4d58c', -26, -8, 4);
    clay(q, circle(0, -103, 15), GULD, -118, -88, 3);
  }); g.restore();
  g.save(); g.translate(124, -44 + b); g.rotate(Math.sin(t * 1.1) * 0.04 + a * 0.25); clay(g, path((p) => { p.moveTo(-34, 26); p.quadraticCurveTo(-22, 6, -8, 4); p.lineTo(8, 24); p.quadraticCurveTo(-10, 30, -28, 40); p.closePath(); }), '#86cf7c', 0, 40, 3); clay(g, oval(10, -8, 33, 29), '#93d987', -37, 21, 5); const f = { look: { x: Math.max(-1, Math.min(1, a * 9)), y: -0.7 }, blink: blinkAt(t, 5), happy: glad }; eyes(g, 14, -14, 27, 7.5, f, true); cheeks(g, 14, -1, 44, 10); mouth(g, 15, 2, 15, glad ? 0.7 : 0); g.restore();
}
/** Selve vippen, vandret og med origo i omdrejningspunktet. L = armens længde. */
export function planke(g: G, L: number) {
  sprite(g, 'tal-planke' + (L | 0), L * 2 + 40, 130, (q) => {
    const p = box(-L, -13, L * 2, 27, 13); fill(q, box(-L + 4, -6, L * 2 - 4, 27, 13), 'rgba(80,45,25,.18)'); clay(q, p, '#f2796d', -13, 14, 6); q.save(); q.clip(p); for (let i = -3; i < 4; i++) fill(q, poly(i * 104 - 14, -14, i * 104 + 22, -14, i * 104 + 8, 16, i * 104 - 28, 16), 'rgba(255,246,230,.8)'); q.restore(); clay(q, circle(0, 0, 17), GULD, -17, 17, 3); fill(q, circle(0, 0, 6), '#e09a1c');
    for (const s of [-1, 1]) { const x = s * (L - 138), k = 140; clay(q, path((v) => { v.moveTo(x - k, -34); v.lineTo(x + k, -34); v.quadraticCurveTo(x + k, -10, x + k - 20, -10); v.lineTo(x - k + 20, -10); v.quadraticCurveTo(x - k, -10, x - k, -34); }), '#6cb8ea', -34, -10, 4); fill(q, box(x - 132, -33, 264, 6, 3), 'rgba(255,255,255,.55)'); }
  });
}
/** Pinden, der holder vippen, til der er svaret. */
export const pind = (g: G, H: number) => sprite(g, 'tal-pind' + (H | 0), 60, H + 40, (q) => { q.translate(0, H / 2); shadow(q, 0, 2, 24, 0.24); clay(q, box(-9, -H, 18, H + 2, 6), '#c98a55', -H, 2, 3); clay(q, path((p) => { p.moveTo(-20, -H - 2); p.lineTo(-9, -H + 16); p.lineTo(9, -H + 16); p.lineTo(20, -H - 2); p.lineTo(12, -H - 2); p.quadraticCurveTo(0, -H + 10, -12, -H - 2); p.closePath(); }), '#b87a4a', -H - 2, -H + 16, 2); });
const HATTE = ['', 'hat', 'krone', 'ballon', 'paraply'] as const; export type Hat = (typeof HATTE)[number];
/** En mus på vippen. Alle mus vejer det samme, også dem med store hatte. Origo ved fødderne, ca. 60 bred. */
export function mus(g: G, c: number, hat: Hat, t: number, glad: boolean) {
  const b = Math.sin(t * 3 + c * 2) * 0.8 - (glad ? Math.abs(Math.sin(t * 9 + c)) * 7 : 0); g.save(); g.translate(0, b);
  if (hat === 'ballon') { line(g, HVID, 2, (q) => { q.moveTo(6, -30); q.quadraticCurveTo(12, -50, 8 + Math.sin(t * 2 + c) * 4, -62); }); clay(g, oval(8 + Math.sin(t * 2 + c) * 4, -80, 17, 20), ['#ff8fba', '#6cb8ea', '#ffc94f'][c % 3], -100, -60, 3); }
  g.save(); g.translate(0, -26); sprite(g, 'tal-mus', 80, 76, (q) => { q.translate(0, 26); q.scale(0.6, 0.6); q.translate(0, -48); icon(q, 'mus'); }, 1.6); g.restore();
  if (hat === 'hat' || hat === 'krone') { g.save(); g.translate(-10, -56); g.rotate(-0.12); g.scale(0.5, 0.5); icon(g, hat); g.restore(); }
  if (hat === 'paraply') { line(g, '#8a6a5a', 3, (q) => { q.moveTo(4, -16); q.lineTo(4, -66); }); clay(g, path((p) => { p.moveTo(-26, -58); p.bezierCurveTo(-24, -88, 32, -88, 34, -58); p.quadraticCurveTo(24, -66, 14, -58); p.quadraticCurveTo(4, -66, -6, -58); p.quadraticCurveTo(-16, -66, -26, -58); }), ['#ff8f7d', '#a98cf0', '#5cc4b0'][c % 3], -84, -58, 3); }
  g.restore();
}
/** En indpakket gave med hemmelig vægt. Origo midt i, ca. 92 stor. */
export function pakke(g: G, i: number) {
  const [a, b] = [['#ff8fba', '#fff3df'], ['#6cb8ea', '#ffd166'], ['#8fd48a', '#ff8f7d'], ['#b79af2', '#ffd166']][i % 4]; sprite(g, 'tal-pakke' + (i % 4), 130, 140, (q) => { shadow(q, 0, 48, 50, 0.26); clay(q, box(-44, -30, 88, 78, 14), a, -30, 48, 7); if (i % 2) for (let k = 0; k < 9; k++) fill(q, circle(-30 + (k % 3) * 30, -8 + Math.floor(k / 3) * 22, 5), light(a, 0.45)); clay(q, box(-9, -30, 18, 78, 3), b, -30, 48, 2); clay(q, box(-49, -42, 98, 24, 10), light(a, 0.12), -42, -18, 4); clay(q, box(-10, -42, 20, 24, 3), b, -42, -18, 2); for (const s of [-1, 1]) clay(q, path((p) => { p.moveTo(0, -42); p.bezierCurveTo(s * 10, -72, s * 40, -72, s * 34, -50); p.quadraticCurveTo(s * 22, -38, 0, -42); }), b, -68, -40, 3); clay(q, circle(0, -44, 8), dark(b, 0.06), -52, -36, 2); });
}
/** Træstubbene, tingene stilles op på: den letteste ved fjeren, den tungeste ved stenen. */
export const stub = (g: G, H: number) => sprite(g, 'tal-stub' + H, 170, H + 70, (q) => { q.translate(0, H / 2); shadow(q, 0, 4, 78, 0.28); clay(q, path((p) => { p.moveTo(-60, -H); p.lineTo(60, -H); p.quadraticCurveTo(60, -12, 72, 4); p.quadraticCurveTo(0, 18, -72, 4); p.quadraticCurveTo(-60, -12, -60, -H); }), '#b87a4a', -H, 10, 5); clay(q, oval(0, -H, 61, 17), '#f0cf98', -H - 17, -H + 17, 3); for (const k of [0.68, 0.38]) { q.strokeStyle = 'rgba(160,100,50,.4)'; q.lineWidth = 2.5; q.stroke(oval(0, -H, 61 * k, 17 * k)); } });
export const fjer = (g: G) => sprite(g, 'tal-fjer', 90, 90, (q) => { q.rotate(0.6); clay(q, path((p) => { p.moveTo(0, 34); p.bezierCurveTo(-24, 14, -18, -26, 4, -38); p.bezierCurveTo(20, -20, 20, 14, 0, 34); }), '#ffffff', -38, 34, 4); line(q, '#c8d3ea', 3, (c) => { c.moveTo(2, -26); c.quadraticCurveTo(-3, 10, 0, 42); }); });
export const sten = (g: G) => sprite(g, 'tal-sten', 110, 90, (q) => { q.translate(0, 26); shadow(q, 0, 2, 46, 0.26); lump(q, blobs(-16, -20, 24, 14, -24, 26, 0, -14, 26), '#a9a6bd', -52, 10, 5); });

// ---- Hoppestiens andre steder ----
/** Stranden, sneen og aftenskoven bag talbrættet. Rolige farver, så stien og tallene står klart. */
export function stiBack(g: G, w: number, h: number, tema: string) {
  const r = seeded(31);
  if (tema === 'strand') {
    wash(g, w, 0, h * 0.24, '#8fdcf7', '#e3f7f4'); glow(g, w * 0.8, h * 0.08, 260, '#fff6cf', 0.95); for (const [x, y, s] of [[0.24, 0.12, 0.6], [0.6, 0.09, 0.45]]) puff(g, x * w, y * h, s);
    wash(g, w, h * 0.2, h * 0.34, '#4fb7e3', '#8fe0ea'); for (let i = 0; i < 16; i++) line(g, 'rgba(255,255,255,.5)', 3, (p) => { const x = r() * w, y = h * (0.215 + r() * 0.09); p.moveTo(x, y); p.quadraticCurveTo(x + 18, y - 6, x + 36, y); });
    at(g, w * 0.4, h * 0.225, 0.62, () => { clay(g, path((p) => { p.moveTo(-60, -14); p.lineTo(60, -14); p.quadraticCurveTo(44, 16, 20, 16); p.lineTo(-24, 16); p.quadraticCurveTo(-48, 14, -60, -14); }), '#ff8a80', -14, 16, 4); clay(g, box(-4, -96, 8, 84, 3), '#c98a55', -96, -12, 2); clay(g, poly(8, -92, 8, -24, 58, -24), HVID, -92, -24, 3); clay(g, poly(-8, -80, -8, -24, -44, -24), '#ffe08a', -80, -24, 3); });
    land(g, w, h, h * 0.325, 7, 1.6, 0.4, '#fff6df'); land(g, w, h, h * 0.338, 7, 1.6, 0.4, '#fbe3b0', '#efc987'); for (let i = 0; i < 170; i++) fill(g, oval(r() * w, h * (0.37 + r() * 0.63), 2.5 + r() * 2.5, 1.8), i % 2 ? 'rgba(200,150,80,.28)' : 'rgba(255,255,255,.55)');
    for (const [x, y, c] of [[0.3, 0.93, '#ff9fb4'], [0.94, 0.62, '#ffb978'], [0.04, 0.55, '#c9a0ff'], [0.72, 0.95, '#ffb978']] as const) at(g, x * w, y * h, 0.6, () => { shadow(g, 0, 12, 24, 0.16); star(g, 0, 0, 24, c, 0.3); });
    at(g, w * 0.93, h * 0.36, 0.85, () => { shadow(g, 0, 2, 60, 0.16); clay(g, box(-4, -120, 8, 122, 4), HVID, -120, 2, 2); for (let i = 0; i < 6; i++) { const a = -90 + i * 30, b = a + 30; clay(g, path((p) => { p.moveTo(0, -176); p.quadraticCurveTo(a * 0.95, -160, a, -108); p.quadraticCurveTo(a + 15, -118, b, -108); p.quadraticCurveTo(b * 0.95, -160, 0, -176); }), i % 2 ? HVID : '#ff7f8a', -176, -104, 3); } });
  } else if (tema === 'sne') {
    wash(g, w, 0, h * 0.34, '#a9cdf2', '#e6effc', '#fdeef2'); glow(g, w * 0.22, h * 0.12, 240, '#fff3df', 0.9); for (const [x, y, s] of [[0.5, 0.1, 0.6], [0.86, 0.13, 0.5]]) puff(g, x * w, y * h, s);
    for (const [x, rx, ry] of [[0.12, 260, 90], [0.52, 330, 110], [0.9, 280, 96]]) mound(g, x * w, h * 0.33, rx, ry); for (let i = 0; i < 15; i++) snowPine(g, w * (0.03 + i * 0.07) + r() * 18, h * (0.3 + r() * 0.03), 0.36 + r() * 0.22, ['#5fae9f', '#6fbbaa', '#4fa596'][i % 3]);
    land(g, w, h, h * 0.31, 10, 1.8, 0.7, '#f4f9ff', '#cfe0f6'); at(g, w * 0.86, h * 0.345, 0.42, () => igloo(g)); for (let i = 0; i < 12; i++) fill(g, oval(r() * w, h * (0.4 + r() * 0.58), 50 + r() * 70, 8), 'rgba(150,185,230,.18)'); for (let i = 0; i < 60; i++) fill(g, circle(r() * w, r() * h * 0.98, 2 + r() * 3.5), 'rgba(255,255,255,.85)');
  } else {
    wash(g, w, 0, h * 0.36, '#3b3a86', '#7d63b4', '#f0a5b4'); for (let i = 0; i < 46; i++) star(g, r() * w, r() * h * 0.2, 2 + r() * 4, 'rgba(255,248,210,.85)', r()); glow(g, w * 0.78, h * 0.1, 170, '#fff3c0', 0.7); clay(g, circle(w * 0.78, h * 0.1, 34), '#fff0b0', h * 0.1 - 34, h * 0.1 + 34, 4);
    land(g, w, h, h * 0.27, 20, 1.7, 1.9, '#5a5a9e'); for (let i = 0; i < 13; i++) crown(g, w * (i / 12), h * 0.31, 66, 44, ['#4b6a90', '#547a94', '#466088'][i % 3], i + 2, 3); land(g, w, h, h * 0.325, 8, 1.8, 0.4, '#6fae93', '#3f7f80'); tufts(g, w, h * 0.35, h - 6, '#5a9c88', 60, 9);
    for (const [x, y, s, c] of [[0.05, 0.6, 0.8, '#ff8fba'], [0.96, 0.64, 0.7, '#ffb347'], [0.3, 0.97, 0.7, '#a78be8'], [0.73, 0.98, 0.8, '#ff8fba']] as const) { glow(g, x * w, y * h - 20, 70, '#fff3c0', 0.4); toadstool(g, x * w, y * h, s, c); } for (let i = 0; i < 26; i++) { const x = r() * w, y = h * (0.3 + r() * 0.65); glow(g, x, y, 16, '#fff08a', 0.7); fill(g, circle(x, y, 2.6), '#fffbd0'); }
  }
}
