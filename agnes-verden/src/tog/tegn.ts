import type { G } from '../engine/scene';
import type { Agnes } from '../art/agnes';
import { TAU, clamp, dark, light, mix } from '../engine/util';
import { PAL, box, cheeks, circle, clay, eyes, fill, gloss, line, live, mouth, oval, path, poly, shadow, sprite } from '../art/kit';
import { loco, wheel } from '../art/things';
import { hul, type Form } from './former';

/** Alle vogne har origo ved skinnerne, midt under. a er hjulenes drejning. */
export const VOGN = 196, MELLEM = 216, LOK = 262;
const MOERK = '#5a4a63';
export const VOGNFARVER = [PAL.green, PAL.yellow, PAL.purple, PAL.pink, '#4fc2b4', '#ff9a6b'];
/** sprite() med origo i bunden af billedet i stedet for i midten. */
export const still = (g: G, key: string, w: number, h: number, f: (q: G) => void, bund = 20, zoom = 1) => { const y = h / 2 - bund; g.save(); g.translate(0, -y); sprite(g, 'tog.' + key, w, h, (q) => { q.translate(0, y); f(q); }, zoom); g.restore(); };
/** Det samme for noget, der lever. */
export const levende = (g: G, key: string, w: number, h: number, f: (q: G) => void, bund = 20, zoom = 1) => { const y = h / 2 - bund; g.save(); g.translate(0, -y); live(g, 'tog.' + key, w, h, (q) => { q.translate(0, y); f(q); }, zoom); g.restore(); };
/** Agnes' hoved og skuldre i et vindue (x, y = midt i vinduet). */
export function iVinduet(g: G, agnes: Agnes, r: Path2D, x: number, y: number, s: number) { g.save(); g.clip(r); g.translate(x, y); g.scale(s, s); g.translate(0, 196); agnes.draw(g); g.restore(); }

const hjul = (g: G, xs: number[], a: number, r = 27) => { for (const x of xs) wheel(g, x, -r + 1, r, a); };
const kobling = (g: G, b: number) => line(g, MOERK, 10, (q) => { q.moveTo(b, -46); q.lineTo(b + 24, -46); });

export function kassevogn(g: G, farve: string, a: number, o: { form?: Form; r?: number; ring?: string; naer?: boolean; b?: number; drej?: number } = {}) {
  const b = (o.b ?? VOGN) / 2;
  still(g, `kasse${farve}${o.form}${o.ring}${o.naer}${b}${o.drej ?? 0}${o.r}`, b * 2 + 74, 250, (q) => {
    shadow(q, 0, 4, b * 1.1); kobling(q, b - 2); clay(q, box(-b, -196, b * 2, 150, 24), farve, -196, -46, 8);
    for (const s of [-1, 1]) for (const y of [-180, -72]) fill(q, circle(s * (b - 15), y, 4.5), dark(farve, 0.25));
    if (o.form) { q.save(); q.translate(0, -122); q.rotate(((o.drej ?? 0) * Math.PI) / 4); hul(q, o.form, (o.r ?? 54) * (o.naer ? 1.05 : 1), { farve: o.ring, naer: o.naer }); q.restore(); }
    clay(q, box(-b - 6, -58, b * 2 + 12, 22, 9), MOERK, -58, -36, 3);
  }); hjul(g, [-b + 40, b - 40], a);
}
export function fladvogn(g: G, w: number, farve: string, a: number) {
  still(g, `flad${farve}${w}`, w + 74, 110, (q) => { shadow(q, 0, 4, w * 0.55); kobling(q, w / 2 - 2); clay(q, box(-w / 2, -78, w, 40, 12), farve, -78, -38, 6); for (let x = -w / 2 + 26; x < w / 2 - 10; x += 44) fill(q, box(x, -68, 22, 6, 3), light(farve, 0.4)); });
  hjul(g, w > 280 ? [-w / 2 + 40, -w / 2 + 104, w / 2 - 104, w / 2 - 40] : [-w / 2 + 40, w / 2 - 40], a);
}
/** Åben vogn til gæster. bag tegnes bag kanten (gæsterne), så de ser ud til at sidde i den. */
export function gaestevogn(g: G, farve: string, a: number, bag?: (g: G) => void, o: { tag?: boolean; skilt?: (g: G) => void; b?: number } = {}) {
  const b = (o.b ?? VOGN) / 2;
  if (o.tag) still(g, `gaest-bag${farve}${b}`, b * 2 + 60, 330, (q) => { for (const s of [-1, 1]) clay(q, box(s * (b - 12) - 6, -262, 12, 190, 5), '#fff6e6', -262, -72, 2); fill(q, box(-b + 14, -262, b * 2 - 28, 160, 8), 'rgba(90,74,99,.16)'); });
  if (bag) { g.save(); bag(g); g.restore(); }
  still(g, `gaest${farve}${o.tag}${b}`, b * 2 + 74, 330, (q) => {
    if (!o.tag) shadow(q, 0, 4, b * 1.1); kobling(q, b - 2); clay(q, box(-b, -122, b * 2, 76, [14, 14, 22, 22]), farve, -122, -46, 7); clay(q, box(-b - 6, -132, b * 2 + 12, 18, 9), light(farve, 0.35), -132, -114, 3);
    clay(q, box(-b - 6, -58, b * 2 + 12, 22, 9), MOERK, -58, -36, 3);
    if (o.tag) { clay(q, path((p) => { p.moveTo(-b - 14, -252); p.quadraticCurveTo(-b, -296, 0, -298); p.quadraticCurveTo(b, -296, b + 14, -252); p.closePath(); }), farve, -298, -252, 6); clay(q, box(-b - 16, -258, b * 2 + 32, 15, 7), '#fff6e6', -258, -243, 2); }
  });
  if (o.skilt) { g.save(); g.translate(0, -88); o.skilt(g); g.restore(); }
  hjul(g, [-b + 40, b - 40], a);
}

/** Lokomotivet. Med gaven bliver det til en venlig drage. */
export function lokomotiv(g: G, o: { a: number; glad?: boolean; t: number; agnes?: Agnes; drage?: boolean; ild?: number }) {
  if (o.drage) return dragelok(g, o);
  loco(g, o.a, !!o.glad);
  if (o.agnes) { const r = box(-104, -190, 72, 62, 14); iVinduet(g, o.agnes, r, -68, -152, 0.4); gloss(g, -88, -178, 12, 4, -0.5, 0.5); }
}
function dragelok(g: G, o: { a: number; glad?: boolean; t: number; agnes?: Agnes; ild?: number }) {
  const v = Math.sin(o.t * (o.glad ? 9 : 2.4)) * 0.25, C = '#58c98a';
  still(g, 'dragelok' + !!o.glad, 400, 310, (q) => {
    shadow(q, 0, 4, 150);
    clay(q, path((p) => { p.moveTo(-126, -56); p.quadraticCurveTo(-190, -60, -176, -118); p.quadraticCurveTo(-160, -88, -118, -96); p.closePath(); }), C, -118, -56, 4);
    for (const [x, y, s] of [[-6, -166, 1], [26, -170, 1.1], [58, -186, 1.1]]) clay(q, path((p) => { p.moveTo(x - 14 * s, y + 14); p.quadraticCurveTo(x - 4, y - 14, x + 2, y - 20 * s); p.quadraticCurveTo(x + 8, y - 6, x + 15 * s, y + 14); p.closePath(); }), '#ff9a3d', y - 20, y + 14, 2);
    clay(q, box(-30, -160, 130, 112, [22, 40, 40, 16]), C, -160, -48, 7); for (let i = 0; i < 5; i++) fill(q, box(-18 + i * 22, -64, 16, 12, 4), '#ffe9b0');
    clay(q, box(-124, -216, 112, 168, [18, 18, 8, 14]), '#3fae78', -216, -48, 7); clay(q, box(-138, -234, 140, 28, 14), '#ffcb3a', -234, -206, 4);
    fill(q, box(-104, -190, 72, 62, 14), '#d8f1fb');
    for (const x of [70, 116]) clay(q, path((p) => { p.moveTo(x - 9, -196); p.quadraticCurveTo(x - 8, -224, x + 10, -236); p.quadraticCurveTo(x + 14, -212, x + 9, -194); p.closePath(); }), '#fff1c9', -236, -194, 3);
    clay(q, path((p) => { p.moveTo(46, -160); p.bezierCurveTo(46, -216, 138, -216, 140, -166); p.bezierCurveTo(176, -164, 180, -106, 146, -104); p.quadraticCurveTo(100, -92, 62, -108); p.closePath(); }), light(C, 0.08), -210, -98, 7);
    for (const x of [140, 156]) fill(q, oval(x, -146, 4, 5.5), '#2f7d55');
    clay(q, box(-130, -58, 262, 26, 10), MOERK, -58, -32, 3);
    eyes(q, 98, -172, 42, 10.5, { happy: o.glad }, true); mouth(q, 126, -124, 40, o.glad ? 0.6 : 0); cheeks(q, 104, -140, 70, 13);
  });
  g.save(); g.translate(54, -92); g.rotate(-0.1 + v); clay(g, path((p) => { p.moveTo(8, 10); p.quadraticCurveTo(6, -64, -56, -96); p.quadraticCurveTo(-50, -66, -66, -52); p.quadraticCurveTo(-46, -44, -54, -20); p.quadraticCurveTo(-26, -24, -14, 10); p.closePath(); }), '#b48cf0', -96, 10, 5); g.restore();
  if (o.agnes) iVinduet(g, o.agnes, box(-104, -190, 72, 62, 14), -68, -152, 0.4);
  if (o.ild && o.ild > 0) { g.save(); g.translate(172, -132); g.scale(clamp(o.ild * 2), clamp(o.ild * 2)); for (const [r, c] of [[46, '#ff9a3d'], [32, '#ffcb3a'], [18, '#fff6d0']] as const) fill(g, path((p) => { p.moveTo(-6, 0); p.quadraticCurveTo(r * 0.6, -r * 0.75, r * 2.1 + Math.sin(o.t * 30) * 8, 0); p.quadraticCurveTo(r * 0.6, r * 0.75, -6, 0); }), c); g.restore(); }
  for (const x of [-84, 8, 88]) wheel(g, x, -26, 29, o.a);
}
/** Diskovognen (gave): kuglen drejer, og pletterne danser. */
export function diskovogn(g: G, a: number, t: number, bag?: (g: G) => void) {
  gaestevogn(g, '#7f6cc0', a, (q) => { bag?.(q); }, { tag: true }); g.save(); g.translate(0, -226);
  line(g, '#fff6e6', 3, (q) => { q.moveTo(0, -24); q.lineTo(0, -12); }); const p = circle(0, 6, 20); clay(g, p, '#d9e6f7', -14, 26, 3); g.save(); g.clip(p); for (let i = -4; i < 5; i++) { const x = ((i * 10 + t * 30) % 50) - 5; line(g, 'rgba(120,130,190,.5)', 2, (q) => { q.moveTo(x - 18, -14); q.lineTo(x - 18, 26); }); } for (let y = -8; y < 26; y += 9) line(g, 'rgba(120,130,190,.5)', 2, (q) => { q.moveTo(-20, y); q.lineTo(20, y); }); g.restore();
  for (let i = 0; i < 6; i++) { const v = t * 1.6 + (i / 6) * TAU; g.save(); g.globalAlpha *= 0.55; fill(g, circle(Math.cos(v) * 78, 50 + Math.sin(v * 1.3) * 50, 8), [PAL.pink, PAL.yellow, PAL.blue, PAL.green, PAL.orange, PAL.purple][i]); g.restore(); } g.restore();
}

/** Skinner og sveller i station, hvor alt er vandret. dx er rullet. */
export function skinner(g: G, w: number, y: number, dx: number, c: { bund: string; svelle?: string; skinne?: string }) {
  g.fillStyle = c.bund; g.fillRect(-10, y - 8, w + 20, 44); const o = ((dx % 52) + 52) % 52;
  for (let x = -60 - o; x < w + 60; x += 52) { g.save(); g.translate(x + 13, y + 9); sprite(g, 'tog.svelle' + (c.svelle ?? ''), 40, 34, (q) => clay(q, box(-13, -11, 27, 24, 5), c.svelle ?? '#a9714b', -11, 13, 2)); g.restore(); }
  g.fillStyle = dark(c.skinne ?? '#9b95a8', 0.18); g.fillRect(-10, y - 1, w + 20, 10); g.fillStyle = light(c.skinne ?? '#9b95a8', 0.35); g.fillRect(-10, y - 1, w + 20, 4);
}
/** Perronen forrest: fliser i let perspektiv med en lys kant. */
export function perron(g: G, w: number, y: number, h: number, dx: number, c: string, kant = '#fff6e6') {
  const gr = g.createLinearGradient(0, y, 0, h); gr.addColorStop(0, light(c, 0.16)); gr.addColorStop(1, dark(c, 0.06)); g.fillStyle = gr; g.fillRect(-10, y, w + 20, h - y);
  g.globalAlpha = 0.16; const R = [0, 0.2, 0.52, 1.02], F = 138;
  for (let r = 0; r < 3; r++) { const y0 = y + 16 + (h - y - 16) * R[r], y1 = y + 16 + (h - y - 16) * R[r + 1]; line(g, dark(c, 0.55), 3, (q) => { q.moveTo(-10, y1); q.lineTo(w + 10, y1); for (let x = -((dx % F) + F) % F + (r % 2) * F * 0.5 - F; x < w + F; x += F) { const k = (x - w / 2); q.moveTo(w / 2 + k * (1 + R[r] * 0.22), y0); q.lineTo(w / 2 + k * (1 + R[r + 1] * 0.22), y1); } }); }
  g.globalAlpha = 1; g.fillStyle = 'rgba(46,31,71,.18)'; g.fillRect(-10, y - 5, w + 20, 8); clay(g, box(-20, y - 2, w + 40, 18, 5), kant, y - 2, y + 16, 3);
}
/** Et skilt på en stang. f tegner billedet, ca. 80 × 80, omkring (0, 0). */
export function stangskilt(g: G, key: string, farve: string, f: (q: G) => void, h = 150) {
  still(g, 'skilt' + key, 150, h + 130, (q) => { shadow(q, 0, 2, 34, 0.22); clay(q, box(-6, -h, 12, h + 2, 5), '#8d86a8', -h, 2, 2); clay(q, box(-62, -h - 96, 124, 110, 24), farve, -h - 96, -h + 14, 6); fill(q, box(-52, -h - 86, 104, 90, 17), '#fffaf0'); q.save(); q.translate(0, -h - 41); f(q); q.restore(); });
}
/** Taleboble med en spids nedad. */
export function boble(g: G, w: number, h: number, spids = 0) { const p = path((q) => { q.roundRect(-w / 2, -h, w, h, 26); q.moveTo(spids - 14, -4); q.quadraticCurveTo(spids - 4, 14, spids + 2, 26); q.quadraticCurveTo(spids + 8, 10, spids + 18, -4); q.closePath(); }); g.save(); g.translate(0, 5); fill(g, p, 'rgba(46,31,71,.16)'); g.restore(); fill(g, p, '#fffdf8'); }

/** Bjerget med tunnel: forsiden set fra siden. Bruges til at skifte landskab. */
export function bjerg(g: G, w: number, h: number, c: string, key: string) {
  const top = mix(c, '#fffaf0', 0.5);
  still(g, 'bjerg' + key, w + 40, h + 30, (q) => {
    const p = path((r) => { r.moveTo(-w / 2, 20); r.bezierCurveTo(-w * 0.42, -h * 0.1, -w * 0.33, -h * 0.72, -w * 0.18, -h * 0.8); r.bezierCurveTo(-w * 0.1, -h * 0.86, -w * 0.07, -h, w * 0.02, -h); r.bezierCurveTo(w * 0.12, -h, w * 0.14, -h * 0.76, w * 0.25, -h * 0.7); r.bezierCurveTo(w * 0.38, -h * 0.6, w * 0.4, -h * 0.12, w / 2, 20); r.closePath(); });
    clay(q, p, c, -h, 20, 14); q.save(); q.clip(p); for (const [x, y, r] of [[-0.24, -0.5, 60], [0.2, -0.42, 74], [0.04, -0.74, 48], [-0.34, -0.2, 50], [0.36, -0.14, 44]]) fill(q, oval(x * w, y * h, r, r * 0.62, -0.2), dark(c, 0.07));
    fill(q, path((r) => { r.moveTo(-w * 0.26, -h * 0.72); for (let i = 0; i < 6; i++) r.quadraticCurveTo(-w * 0.21 + i * w * 0.09, -h * (i % 2 ? 0.74 : 0.62), -w * 0.17 + i * w * 0.09, -h * 0.75); r.lineTo(w * 0.4, -h * 1.1); r.lineTo(-w * 0.3, -h * 1.1); r.closePath(); }), top); q.restore();
  });
}
/** Tunnelåbningen: en bue af sten om et mørkt hul. */
export function aabning(g: G, h: number, dir = 1) {
  g.save(); g.scale(dir, 1); still(g, 'aabning' + h, 260, h + 60, (q) => {
    const hu = path((p) => { p.moveTo(-78, 12); p.lineTo(-78, -h + 78); p.arc(0, -h + 78, 78, Math.PI, 0); p.lineTo(78, 12); p.closePath(); });
    for (let i = 0; i <= 8; i++) { const a = Math.PI + (i / 8) * Math.PI; q.save(); q.translate(Math.cos(a) * 94, -h + 78 + Math.sin(a) * 94); q.rotate(a + Math.PI / 2); clay(q, box(-20, -18, 40, 36, 8), i % 2 ? '#c9c2d6' : '#b6aec6', -18, 18, 4); q.restore(); }
    for (const s of [-1, 1]) for (let y = -h + 100; y < 10; y += 38) clay(q, box(s * 94 - 18, y, 36, 35, 8), (y / 38) % 2 > 1 ? '#c9c2d6' : '#b6aec6', y, y + 35, 4);
    fill(q, hu, '#2b2140'); q.save(); q.clip(hu); const gr = q.createLinearGradient(-78, 0, 78, 0); gr.addColorStop(0, 'rgba(10,4,24,.7)'); gr.addColorStop(1, 'rgba(90,74,120,.35)'); q.fillStyle = gr; q.fillRect(-90, -h - 10, 180, h + 30); q.restore();
  }, 24); g.restore();
}
/** Togskinne på kortet: ret (vandret) eller bue (fra venstre til neden). 100 × 100. */
export function skinnebrik(g: G, k: 'ret' | 'bue', lys = false) {
  const G1 = lys ? '#ffe9a8' : '#ead3a4', bed = (q: G) => { if (k === 'ret') { q.moveTo(-50, 0); q.lineTo(50, 0); } else q.arc(-50, 50, 50, -Math.PI / 2, 0); };
  g.lineCap = 'butt'; for (const [c, w] of [[dark(G1, 0.14), 58], [G1, 50]] as const) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); bed(g); g.stroke(); }
  for (let i = 0; i < 4; i++) { g.save(); if (k === 'ret') g.translate(-37 + i * 25, 0); else { const a = -Math.PI / 2 + ((i + 0.5) / 4) * (Math.PI / 2); g.translate(-50 + Math.cos(a) * 50, 50 + Math.sin(a) * 50); g.rotate(a + Math.PI / 2); } fill(g, box(-4.5, -20, 9, 40, 3), '#a9714b'); g.restore(); }
  for (const d of [-12, 12]) for (const [c, w] of [['#6f6780', 8], [lys ? '#ffffff' : '#c9c4d6', 4]] as const) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); if (k === 'ret') { g.moveTo(-50, d); g.lineTo(50, d); } else g.arc(-50, 50, 50 - d, -Math.PI / 2, 0); g.stroke(); }
  g.lineCap = 'round';
}
/** Det lille tog på kortet, set fra siden og lidt oppefra. */
export function minitog(g: G, a: number) { still(g, 'mini', 100, 90, (q) => { shadow(q, 0, 0, 36, 0.25); clay(q, box(-34, -52, 28, 46, [8, 8, 4, 4]), PAL.blue, -52, -6, 4); clay(q, box(-8, -38, 42, 32, [8, 16, 14, 4]), PAL.red, -38, -6, 4); clay(q, box(12, -56, 12, 20, 3), MOERK, -56, -36, 2); clay(q, box(-39, -58, 38, 10, 5), PAL.yellow, -58, -48, 2); fill(q, box(-28, -44, 16, 14, 4), '#d8f1fb'); eyes(q, 17, -25, 15, 3.4); mouth(q, 17, -17, 8, 0); }); for (const x of [-20, 4, 22]) wheel(g, x, -5, 8, a); }
export { poly };
