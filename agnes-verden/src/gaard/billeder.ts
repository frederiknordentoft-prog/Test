import type { G } from '../engine/scene';
import { PAL, box, circle, clay, fill, gloss, line, oval, path, sprite } from '../art/kit';
import { icon } from '../art/icons';
import { TOP, gdyr, type GK, type Voksen } from './dyr';
import * as L from './landskab';

/** Små billeder til skiltet, boblerne og medaljonerne. Alt er forhåndstegnet og centreret i (0, 0). */
export const glat = (g: G, key: string, w: number, h: number, f: (q: G) => void) => sprite(g, 'gb.' + key, w, h, f);
/** Dyrets hoved i en rund medaljon med radius r. */
export function portraet(g: G, k: GK, r: number, ring = '#fffaf0', glad = false) { glat(g, `po${k}${r}${ring}${glad}`, r * 2 + 16, r * 2 + 16, (q) => { clay(q, circle(0, 0, r), ring, -r, r, 4); fill(q, circle(0, 0, r - 6), '#d9f0e4'); q.save(); q.beginPath(); q.arc(0, 0, r - 6, 0, 7); q.clip(); const s = (r * 2) / 172; q.scale(s, s); q.translate(0, (TOP[k] ?? 164) - 66); gdyr(q, k, { t: 1, sit: true, happy: glad }); q.restore(); }); }
/** Hele dyret, h højt, stående i (0, h / 2). */
export function helt(g: G, k: GK, h: number) { glat(g, `he${k}${h}`, h * 1.5, h * 1.3, (q) => { q.translate(0, h / 2); q.scale(h / 185, h / 185); gdyr(q, k, { t: 1, sit: true }); }); }
/** Kun skyggen af dyret. */
export function skygge(g: G, k: GK, h: number) { glat(g, `sk${k}${h}`, h * 1.5, h * 1.3, (q) => { q.save(); q.translate(0, h / 2); q.scale(h / 185, h / 185); gdyr(q, k, { t: 1, sit: true }); q.restore(); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#5a4a63'; q.fillRect(-h, -h, h * 2, h * 2); }); }
/** Det sted på dyret, luppen viser. */
const KLIP: Record<Voksen, [x: number, y: number][]> = { ko: [[42, -36], [-28, -132], [-62, -130]], gris: [[74, -84], [0, -112], [-40, -168]], faar: [[-60, -60], [0, -172], [-66, -130]], hest: [[0, -138], [48, -20], [-54, -92]], ged: [[-32, -184], [0, -54], [66, -128]], aesel: [[-46, -196], [62, -66], [-30, -120]], hund: [[-58, -120], [0, -62], [30, -116]], kat: [[64, -44], [0, -150], [-52, -104]], kanin: [[-24, -188], [38, -20], [0, -92]], mus: [[-50, -152], [82, -24], [0, -92]], hoene: [[0, -152], [50, -90], [16, -2]], hane: [[80, -70], [0, -184], [0, -96]], and: [[-18, -136], [0, -72], [66, -52]], gaas: [[0, -92], [0, -150], [66, -48]], ugle: [[-24, -104], [50, -150], [0, -38]], froe: [[-34, -152], [0, -96], [-54, -12]], alpaka: [[0, -178], [0, -96], [-50, -60]], paafugl: [[-70, -112], [0, -170], [0, -110]] };
/** Lup på en lille bid af dyret. zoom gør det sværere. */
export function lup(g: G, k: Voksen, i: number, r: number, zoom: number) { glat(g, `lu${k}${i}${r}${zoom}`, r * 2 + 60, r * 2 + 60, (q) => { q.save(); q.rotate(-0.8); clay(q, box(-7, r - 2, 14, 30, 6), '#a9714b', r, r + 28, 3); q.restore(); clay(q, circle(0, 0, r), '#ffcb3a', -r, r, 4); q.save(); q.beginPath(); q.arc(0, 0, r - 7, 0, 7); q.fillStyle = '#d9f0e4'; q.fill(); q.clip(); const [x, y] = KLIP[k][i]; q.scale(zoom, zoom); q.translate(-x, -y); gdyr(q, k, { t: 1, sit: true }); q.restore(); gloss(q, -r * 0.4, -r * 0.5, r * 0.22, r * 0.12, -0.6, 0.6); }); }
/** Et øre, der lytter, med lydbølger. */
export function oere(g: G, t: number, spiller: boolean) {
  glat(g, 'oere', 90, 100, (q) => { clay(q, path((p) => { p.moveTo(-22, 34); p.bezierCurveTo(-34, 10, -38, -40, 2, -42); p.bezierCurveTo(38, -42, 40, -2, 20, 12); p.bezierCurveTo(8, 22, 14, 40, -4, 42); p.quadraticCurveTo(-16, 43, -22, 34); }), '#ffd3b8', -42, 42, 5); line(q, '#d99a7c', 6, (p) => { p.moveTo(-14, -4); p.bezierCurveTo(-18, -28, 20, -30, 18, -8); p.bezierCurveTo(16, 6, 2, 2, 0, 18); }); });
  for (let i = 0; i < 3; i++) { g.save(); g.globalAlpha *= spiller ? 0.35 + 0.65 * Math.max(0, Math.sin(t * 9 - i * 1.1)) : 0.3; g.strokeStyle = PAL.pink; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.arc(34, -4, 14 + i * 14, -0.75, 0.75); g.stroke(); g.restore(); }
}
/** En rød skråstreg: ikke her. */
export const ikke = (g: G, r: number) => { line(g, '#fffaf0', r * 0.42, (q) => { q.moveTo(-r, r); q.lineTo(r, -r); }); line(g, '#e2504e', r * 0.24, (q) => { q.moveTo(-r, r); q.lineTo(r, -r); }); };
export const pote = (g: G, r: number, c: string) => { fill(g, oval(0, r * 0.32, r * 0.5, r * 0.42), c); for (const [x, y] of [[-0.62, -0.1], [-0.24, -0.5], [0.24, -0.5], [0.62, -0.1]]) fill(g, oval(x * r, y * r, r * 0.2, r * 0.26, x * 0.5), c); };

export type StedId = 'trae' | 'lade' | 'traktor' | 'broend' | 'hoensehus' | 'hoestak' | 'stald' | 'moelle';
export const STEDER: StedId[] = ['trae', 'lade', 'traktor', 'broend', 'hoensehus', 'hoestak', 'stald', 'moelle'];
/** Gårdens ting i miniature, ca. 84 × 84. */
export function mini(g: G, id: StedId | 'klokke' | 'have') {
  glat(g, 'mi' + id, 96, 96, (q) => {
    const S = { trae: [0.27, 40], lade: [0.22, 40], traktor: [0.42, 32], broend: [0.5, 38], hoensehus: [0.3, 36], hoestak: [0.52, 30], stald: [0.31, 36], moelle: [0.58, 42], klokke: [0.5, 38], have: [0.33, 0] }[id]; q.translate(0, S[1]); q.scale(S[0], S[0]);
    if (id === 'trae') L.appleTree(q); else if (id === 'lade') { L.lade(q); for (const d of [-1, 1]) { clay(q, box(d * 42 - 42, -168, 84, 168, 5), '#fff6e6', -168, 0, 3); fill(q, box(d * 42 - 34, -160, 68, 152, 3), '#d9443f'); line(q, '#fff6e6', 10, (c) => { c.moveTo(d * 42 - 32, -158); c.lineTo(d * 42 + 32, -10); c.moveTo(d * 42 + 32, -158); c.lineTo(d * 42 - 32, -10); }); } } else if (id === 'traktor') L.traktor(q); else if (id === 'broend') { L.broendbag(q); L.broendfor(q); } else if (id === 'hoensehus') L.hoensehus(q); else if (id === 'hoestak') L.baller(q); else if (id === 'stald') { L.stald(q); L.stalddoere(q); } else if (id === 'moelle') { L.moellekrop(q); q.translate(0, -88); q.rotate(0.5); L.moellevinger(q); } else if (id === 'klokke') { q.translate(-28, 0); L.klokkepael(q); q.translate(50, -138); L.klokken(q); } else { q.translate(0, -10); for (const x of [-60, 0, 60]) { q.save(); q.translate(x, 0); q.scale(2.2, 2.2); L.guleroden(q, true); q.restore(); } }
  });
}

export type Mad = 'hoe' | 'gulerod' | 'ben' | 'fisk' | 'ost' | 'korn' | 'aeble' | 'salat' | 'majs';
export const MAD: Mad[] = ['hoe', 'gulerod', 'ben', 'fisk', 'ost', 'korn', 'aeble', 'salat', 'majs'];
/** Hvem spiser hvad. Det første er livretten. */
export const SPISER: Partial<Record<Voksen, Mad[]>> = { ko: ['hoe', 'salat', 'aeble'], hest: ['hoe', 'gulerod', 'aeble'], aesel: ['hoe', 'gulerod', 'aeble'], faar: ['hoe', 'salat'], ged: ['salat', 'hoe', 'aeble', 'gulerod'], gris: ['aeble', 'majs', 'salat', 'gulerod'], kanin: ['gulerod', 'salat'], hoene: ['korn', 'majs'], hane: ['korn', 'majs'], and: ['korn', 'salat'], mus: ['ost', 'korn', 'majs'], hund: ['ben'], kat: ['fisk'], alpaka: ['hoe', 'gulerod'] };
/** Foderet, ca. 90 × 90. */
export function mad(g: G, m: Mad, s = 1) {
  g.save(); g.scale(s, s); glat(g, 'ma' + m, 110, 110, (q) => {
    if (m === 'fisk' || m === 'aeble') { q.scale(0.86, 0.86); icon(q, m); return; }
    if (m === 'ost') { clay(q, path((c) => { c.moveTo(-42, 10); c.lineTo(26, -30); c.quadraticCurveTo(42, -20, 42, 0); c.lineTo(42, 10); c.closePath(); }), '#ffe27a', -30, 10, 3); clay(q, box(-42, 8, 84, 28, 5), '#ffcb3a', 8, 36, 4); for (const [x, y, r] of [[-22, 22, 6], [6, 26, 5], [28, 18, 6.5]]) fill(q, circle(x, y, r), '#e0a01e'); fill(q, oval(18, -6, 7, 4, -0.4), '#eec04a'); return; }
    if (m === 'gulerod') { q.translate(0, -8); q.rotate(0.35); q.scale(1.35, 1.35); L.guleroden(q, true); }
    else if (m === 'hoe') { L.lump(q, L.blobs(-22, 12, 22, 22, 12, 22, 0, -8, 24), '#f3c552', -32, 34, 4); for (let i = 0; i < 16; i++) { const a = (i * 2.4) % 6.28, r = 12 + (i % 4) * 7; line(q, i % 2 ? '#ffe894' : '#c98f2e', 3.5, (c) => { const x = Math.cos(a) * r, y = 6 + Math.sin(a) * r * 0.7; c.moveTo(x - 9, y + 4); c.lineTo(x + 9, y - 5); }); } line(q, PAL.red, 6, (c) => { c.moveTo(-38, 14); c.quadraticCurveTo(0, 26, 38, 14); }); }
    else if (m === 'ben') { q.rotate(-0.6); const p = path((c) => { c.moveTo(-24, -8); c.bezierCurveTo(-30, -26, -52, -18, -44, 0); c.bezierCurveTo(-52, 18, -30, 26, -24, 8); c.lineTo(24, 8); c.bezierCurveTo(30, 26, 52, 18, 44, 0); c.bezierCurveTo(52, -18, 30, -26, 24, -8); c.closePath(); }); clay(q, p, '#fff3e0', -24, 24, 5); }
    else if (m === 'korn') { for (const [a, x] of [[-0.5, -12], [0, 0], [0.5, 12]]) { q.save(); q.translate(x, 34); q.rotate(a); line(q, '#c9a24a', 4, (c) => { c.moveTo(0, 0); c.lineTo(0, -44); }); for (let i = 0; i < 4; i++) for (const d of [-1, 1]) clay(q, oval(d * 7, -34 - i * 10, 6.5, 9, d * 0.5), '#f5c84a', -44 - i * 10, -25 - i * 10, 2); clay(q, oval(0, -76, 6, 9), '#f5c84a', -85, -67, 2); q.restore(); } line(q, PAL.red, 6, (c) => { c.moveTo(-13, 20); c.lineTo(13, 20); }); }
    else if (m === 'salat') { L.lump(q, L.blobs(-22, 8, 20, 22, 8, 20, -12, -14, 20, 14, -14, 20, 0, 18, 22), '#7ecb74', -36, 40, 4); clay(q, circle(0, 2, 22), '#b6e39a', -20, 24, 4); for (const d of [-1, 0, 1]) line(q, '#8cc873', 3.5, (c) => { c.moveTo(0, 20); c.quadraticCurveTo(d * 8, 4, d * 13, -12); }); }
    else { q.rotate(0.4); for (const d of [-1, 1]) clay(q, path((c) => { c.moveTo(0, 42); c.bezierCurveTo(d * 34, 30, d * 30, -10, d * 22, -22); c.bezierCurveTo(d * 14, 4, d * 8, 20, 0, 42); }), '#6cc96a', -22, 42, 3); clay(q, path((c) => { c.moveTo(0, -46); c.bezierCurveTo(18, -44, 19, 0, 12, 26); c.lineTo(-12, 26); c.bezierCurveTo(-19, 0, -18, -44, 0, -46); }), '#ffd23f', -46, 26, 4); for (let y = -32; y < 22; y += 10) for (const x of [-8, 0, 8]) fill(q, circle(x, y, 3.6), '#f0ad1c'); }
  }); g.restore();
}
