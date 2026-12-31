/** Tegninger til Smykkeskrinet: ædelsten, skilte med regler, skattekister med øjne og sommerfugle. */
import type { G } from '../engine/scene';
import { heartPath } from '../engine/particles';
import { TAU, dark, light } from '../engine/util';
import { box, blinkAt, cheeks, circle, clay, eyes, fill, gloss, line, path, shadow, sprite } from './kit';

// ---- Ædelsten: fire træk, der kan sorteres efter ----
/** c = farve (rød, blå, gul, grøn), s = form (rund, firkant, trekant, hjerte), z = størrelse (lille, stor), m = mønster (glat, striber, prikker). */
export interface Sten { c: number; s: number; z: number; m: number }
export type Traek = keyof Sten;
export const ANTAL: Record<Traek, number> = { c: 4, s: 4, z: 2, m: 3 };
export const FARVER = ['#f4465c', '#3f98f5', '#ffc526', '#41bb62'];
/** Stenens nummer på en kæde (perlerne selv er 0–6). */
export const kode = (a: Sten) => 100 + a.c + a.s * 4 + a.z * 16 + a.m * 32;
export const afkod = (k: number): Sten => { k -= 100; return { c: k % 4, s: (k >> 2) % 4, z: (k >> 4) % 2, m: k >> 5 }; };
/** Formen med radius r. */
export const form = (s: number, r: number) => path((p) => {
  if (s === 0) p.arc(0, 0, r, 0, TAU);
  else if (s === 1) p.roundRect(-r * 0.88, -r * 0.88, r * 1.76, r * 1.76, r * 0.24);
  else if (s === 2) { const y = r * 0.12; p.moveTo(-r * 0.17, -r * 0.95 + y); p.quadraticCurveTo(0, -r * 1.2 + y, r * 0.17, -r * 0.95 + y); p.lineTo(r * 1.02, r * 0.58 + y); p.quadraticCurveTo(r * 1.1, r * 0.84 + y, r * 0.85, r * 0.86 + y); p.lineTo(-r * 0.85, r * 0.86 + y); p.quadraticCurveTo(-r * 1.1, r * 0.84 + y, -r * 1.02, r * 0.58 + y); p.closePath(); }
  else heartPath(p, r * 1.05);
});
function moenster(g: G, m: number, r: number, c: string) {
  if (m === 1) for (let i = -3; i <= 3; i++) line(g, c, r * 0.2, (q) => { q.moveTo(i * r * 0.5 - r, r * 1.3); q.lineTo(i * r * 0.5 + r, -r * 1.3); });
  if (m === 2) for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) fill(g, circle((x + (y % 2 ? 0.5 : 0)) * r * 0.62, y * r * 0.5, r * 0.145), c);
}
export const RAD = (z: number) => (z ? 47 : 28);
/** En sten med slebne facetter. Store er 94 brede, små 56. */
export function sten(g: G, a: Sten) {
  sprite(g, 'sten' + kode(a), 130, 130, (q) => {
    const r = RAD(a.z), c = FARVER[a.c], p = form(a.s, r); q.save(); q.translate(0, r * 0.13); fill(q, p, 'rgba(46,31,71,.2)'); q.restore(); clay(q, p, c, -r, r, r * 0.16); q.save(); q.clip(p);
    // Den flade top og lyset i facetterne
    const y = a.s === 2 ? r * 0.24 : a.s === 3 ? -r * 0.04 : 0; q.save(); q.translate(0, y); fill(q, form(a.s, r * 0.6), light(c, 0.3)); q.save(); q.clip(form(a.s, r * 0.6)); fill(q, path((o) => { o.moveTo(-r, -r); o.lineTo(r * 0.5, -r); o.lineTo(-r, r * 0.6); o.closePath(); }), 'rgba(255,255,255,.34)'); q.restore(); q.restore();
    if (a.m) moenster(q, a.m, r, 'rgba(255,252,244,.94)'); q.restore(); gloss(q, -r * 0.34, a.s === 2 ? -r * 0.12 : -r * 0.56, r * 0.2, r * 0.12, -0.6, 0.85);
  });
}

// ---- Regler og skilte ----
/** "Røde", "runde", "store", "stribede" … ikke = alle andre. og = begge dele på én gang. */
export interface Regel { a: Traek; v: number; ikke?: boolean; og?: Regel }
export const passer = (x: Sten, r: Regel): boolean => (x[r.a] === r.v) !== !!r.ikke && (!r.og || passer(x, r.og));
const GRAA = '#b8adcd', klump = (r: number) => path((p) => { p.moveTo(-r * 0.95, r * 0.2); p.bezierCurveTo(-r * 1.1, -r * 0.7, -r * 0.3, -r * 1.1, r * 0.35, -r * 0.88); p.bezierCurveTo(r * 1.1, -r * 0.66, r * 1.12, r * 0.2, r * 0.7, r * 0.66); p.bezierCurveTo(r * 0.2, r * 1.1, -r * 0.8, r * 0.95, -r * 0.95, r * 0.2); });
/** Tegnet for en regel, ca. 80 × 80: en farveklat, en form, en størrelse eller et mønster, og intet andet. */
export function regel(g: G, r: Regel) {
  if (r.og) { const x: Partial<Sten> = { [r.a]: r.v, [r.og.a]: r.og.v }, c = x.c !== undefined ? FARVER[x.c] : GRAA, k = x.z === 0 ? 20 : x.z === 1 ? 39 : 32, p = x.s !== undefined ? form(x.s, k) : klump(k); if (x.z === 0) { g.setLineDash([6, 7]); line(g, '#9c90b6', 3.5, (q) => q.arc(0, 0, 37, 0, TAU)); g.setLineDash([]); } clay(g, p, c, -k, k, 4); if (x.m) { g.save(); g.clip(p); moenster(g, x.m, k, '#fffaf0'); g.restore(); } return; }
  if (r.a === 'c') { const c = FARVER[r.v]; clay(g, path((p) => { p.moveTo(-34, -4); p.bezierCurveTo(-38, -30, -8, -38, 4, -27); p.bezierCurveTo(16, -40, 40, -22, 33, -2); p.bezierCurveTo(44, 14, 26, 36, 8, 28); p.bezierCurveTo(-6, 42, -38, 26, -34, -4); }), c, -34, 34, 4); fill(g, circle(34, -29, 6), c); fill(g, circle(-32, 31, 5), c); gloss(g, -14, -17, 8, 5, -0.5, 0.7); }
  else if (r.a === 's') { const p = form(r.v, 31); g.save(); g.lineWidth = 9; g.strokeStyle = '#7d70a0'; g.lineJoin = 'round'; g.stroke(p); g.restore(); fill(g, p, '#fffaf0'); }
  else if (r.a === 'z') { for (const [z, x, k] of [[0, -23, 13], [1, 13, 25]] as const) { g.save(); g.translate(x, 25 - k); if (z === r.v) clay(g, klump(k), '#8f80b8', -k, k, 3); else { g.setLineDash([5, 6]); g.lineWidth = 3; g.strokeStyle = '#a99dc2'; g.stroke(klump(k)); g.setLineDash([]); } g.restore(); } }
  else { const p = klump(35); clay(g, p, GRAA, -35, 35, 4); g.save(); g.clip(p); moenster(g, r.v, 35, '#fffaf0'); g.restore(); if (!r.v) gloss(g, -11, -16, 11, 6, -0.5, 0.75); }
  if (r.ikke) { line(g, '#fffaf0', 15, (q) => { q.moveTo(-36, 34); q.lineTo(36, -34); }); line(g, '#7a4fd0', 9, (q) => { q.moveTo(-36, 34); q.lineTo(36, -34); }); }
}
const navn = (r: Regel): string => `${r.a}${r.v}${r.ikke ? 'i' : ''}${r.og ? navn(r.og) : ''}`;
/** Skiltet: en cremefarvet plade med guldkant, 104 × 104. */
export function skilt(g: G, r: Regel, lys = false) {
  sprite(g, 'skilt' + navn(r) + lys, 130, 134, (q) => { fill(q, box(-51, -46, 102, 104, 24), 'rgba(46,31,71,.22)'); clay(q, box(-52, -53, 104, 104, 24), lys ? '#ffe27a' : '#f3b93a', -53, 51, 5); clay(q, box(-44, -45, 88, 88, 18), '#fffaf0', -45, 43, 2); regel(q, r); });
}
/** Hvad der er anderledes: farven, formen, størrelsen eller mønstret. */
export function traek(g: G, a: Traek) {
  sprite(g, 'traek' + a, 150, 154, (q) => {
    fill(q, box(-61, -55, 122, 122, 30), 'rgba(46,31,71,.22)'); clay(q, box(-62, -63, 124, 122, 30), '#b48bea', -63, 59, 6); clay(q, box(-52, -53, 104, 102, 22), '#fffaf0', -53, 49, 2);
    if (a === 'c') FARVER.forEach((c, i) => clay(q, circle((i % 2 ? 1 : -1) * 21, (i < 2 ? -1 : 1) * 21 - 2, 17), c, (i < 2 ? -1 : 1) * 21 - 19, (i < 2 ? -1 : 1) * 21 + 15, 3));
    else if (a === 's') [0, 1, 2, 3].forEach((s) => { q.save(); q.translate((s % 2 ? 1 : -1) * 22, (s < 2 ? -1 : 1) * 22 - 2); const p = form(s, 14); q.lineWidth = 5; q.strokeStyle = '#7d70a0'; q.lineJoin = 'round'; q.stroke(p); q.restore(); });
    else if (a === 'z') for (const [x, k] of [[-28, 12], [14, 29]]) { q.save(); q.translate(x, 28 - k); clay(q, klump(k), '#8f80b8', -k, k, 3); q.restore(); }
    else for (const [x, m] of [[-23, 1], [23, 2]]) { q.save(); q.translate(x, -2); const p = klump(21); clay(q, p, GRAA, -21, 21, 3); q.clip(p); moenster(q, m, 23, '#fffaf0'); q.restore(); }
  });
}

// ---- Skattekisten ----
export const KISTER = ['#8f6be0', '#2fb3a4', '#ff8a4a', '#f06a9c'];
export interface Kiste { t: number; /** 0 lukket – 1 vidt åben. */ aaben: number; glad?: boolean; ryst?: number; look?: { x: number; y: number }; seed?: number }
/** Bagsiden og låget med øjne. Origo midt på kanten af underdelen; underdelen er 200 × 104 og tegnes for sig, så stenene kan ligge imellem. */
export function kisteBag(g: G, c: string, l: Kiste) {
  const op = 12 + l.aaben * 58; shadow(g, 0, 102, 128, 0.3); fill(g, path((p) => { p.moveTo(-90, 12); p.lineTo(-84, -op - 8); p.lineTo(84, -op - 8); p.lineTo(90, 12); p.closePath(); }), '#4a2a63');
  g.save(); g.translate(0, -op); g.rotate(Math.sin(l.t * 24) * 0.05 * (l.ryst ?? 0)); g.save(); g.translate(0, -42);
  sprite(g, 'kistelaag' + c, 236, 130, (q) => { q.translate(0, 42); const p = path((v) => { v.moveTo(-102, 6); v.lineTo(-98, -34); v.bezierCurveTo(-92, -88, -50, -96, 0, -96); v.bezierCurveTo(50, -96, 92, -88, 98, -34); v.lineTo(102, 6); v.quadraticCurveTo(0, 14, -102, 6); }); clay(q, p, c, -96, 10, 8); q.save(); q.clip(p); for (const x of [-74, 74]) clay(q, box(x - 10, -110, 20, 130, 0), '#ffcf4a', -96, 10, 3); for (const y of [-68, -42]) line(q, 'rgba(46,31,71,.13)', 4, (v) => { v.moveTo(-110, y + 6); v.quadraticCurveTo(0, y - 6, 110, y + 6); }); q.restore(); clay(q, box(-106, -8, 212, 18, 8), '#ffcf4a', -8, 10, 3); });
  g.restore(); eyes(g, 0, -46, 62, 14, { look: l.look, blink: blinkAt(l.t, l.seed), happy: l.glad }, true); cheeks(g, 0, -24, 108, 15); g.restore();
}
export function kisteFor(g: G, c: string) {
  g.save(); g.translate(0, 50); sprite(g, 'kistefor' + c, 236, 150, (q) => { q.translate(0, -50); clay(q, box(-100, 0, 200, 104, [12, 12, 24, 24]), c, 0, 104, 9); q.save(); q.clip(box(-100, 0, 200, 104, [12, 12, 24, 24])); for (const x of [-74, 74]) clay(q, box(x - 10, 0, 20, 110, 0), '#ffcf4a', 0, 104, 3); line(q, 'rgba(46,31,71,.13)', 4, (v) => { v.moveTo(-100, 56); v.lineTo(100, 56); }); q.restore(); clay(q, box(-106, -6, 212, 18, 8), '#ffcf4a', -6, 12, 3); for (const x of [-74, 74]) fill(q, circle(x, 86, 4), dark('#ffcf4a', 0.4)); }); g.restore();
}

// ---- Sommerfuglen og de andre spejlbilleder ----
/** En plet: c = farve, f = form. 3/4 er månen, der åbner sig mod højre/venstre, 5/6 et tag med spidsen op/ned, 7 en byggeklods. */
export interface Maling { c: number; f: number }
export const MAL = ['#f4465c', '#ff9330', '#ffc91f', '#3fb866', '#3f98f5', '#9a63dd'];
export const ensM = (a: Maling | null, b: Maling | null) => a === b || (!!a && !!b && a.c === b.c && a.f === b.f);
export function plet(g: G, m: Maling, r: number) {
  sprite(g, `plet${m.c}${m.f}x${Math.round(r)}`, r * 2 + 16, r * 2 + 16, (q) => {
    const c = MAL[m.c], p = m.f === 0 ? circle(0, 0, r * 0.96) : m.f === 1 ? path((o) => { heartPath(o, r * 1.02); }) : m.f === 2 ? path((o) => { for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2, k = i % 2 ? r * 0.56 : r * 1.06; o.lineTo(Math.cos(a) * k, Math.sin(a) * k + r * 0.05); } o.closePath(); })
      : m.f < 5 ? path((o) => { const s = m.f === 3 ? 1 : -1; o.moveTo(s * r * 0.5, -r * 0.9); o.bezierCurveTo(-s * r * 1.35, -r * 1.2, -s * r * 1.35, r * 1.2, s * r * 0.5, r * 0.9); o.bezierCurveTo(-s * r * 0.15, r * 0.4, -s * r * 0.15, -r * 0.4, s * r * 0.5, -r * 0.9); o.closePath(); })
      : m.f < 7 ? path((o) => { const s = m.f === 5 ? 1 : -1; o.moveTo(-r * 0.98, s * r * 0.94); o.lineTo(-r * 0.12, -s * r * 0.86); o.quadraticCurveTo(0, -s * r * 1.04, r * 0.12, -s * r * 0.86); o.lineTo(r * 0.98, s * r * 0.94); o.closePath(); }) : box(-r * 0.96, -r * 0.96, r * 1.92, r * 1.92, r * 0.2);
    if (m.f === 2) { q.lineJoin = 'round'; q.lineWidth = r * 0.16; q.strokeStyle = c; q.stroke(p); } clay(q, p, c, -r, r, r * 0.13); if (m.f === 7) fill(q, box(-r * 0.56, -r * 0.56, r * 1.12, r * 1.12, r * 0.14), light(c, 0.22)); gloss(q, m.f === 3 ? -r * 0.5 : m.f === 4 ? r * 0.12 : m.f > 4 && m.f < 7 ? 0 : -r * 0.36, m.f === 6 ? -r * 0.7 : m.f === 5 ? 0 : -r * 0.52, r * 0.2, r * 0.11, -0.5, 0.65);
  });
}
/** Pletternes pladser på højre vinge (x, y, r). 0–3 er på overvingen, 4–6 på undervingen; inderst først. */
export const PLET: [number, number, number][] = [[68, -92, 33], [140, -142, 32], [188, -70, 32], [112, -28, 26], [66, 52, 30], [136, 78, 32], [86, 130, 28]];
export const VINGE = [['#fff3d2', '#9a63dd'], ['#fff1e2', '#ff8a4a'], ['#eefbf0', '#2fb3a4'], ['#fdeaf4', '#ef5f98'], ['#eaf4ff', '#4a8df0']];
const over = path((p) => { p.moveTo(6, -14); p.bezierCurveTo(22, -110, 82, -206, 168, -204); p.bezierCurveTo(250, -200, 262, -112, 232, -52); p.bezierCurveTo(206, 0, 96, 14, 6, 8); p.closePath(); }), under = path((p) => { p.moveTo(6, 0); p.bezierCurveTo(70, -8, 168, 4, 186, 62); p.bezierCurveTo(200, 122, 150, 182, 92, 176); p.bezierCurveTo(44, 170, 14, 90, 6, 22); p.closePath(); });
/** Én vinge i højre udgave. Tegnes spejlvendt til venstre side. */
export function vinge(g: G, slags: number, m: (Maling | null)[], plads?: (i: number) => void) {
  g.save(); g.translate(130, -14); sprite(g, 'vinge' + slags, 290, 420, (q) => { q.translate(-130, 14); const [c, k] = VINGE[slags]; for (const [p, y0, y1] of [[under, 0, 180], [over, -206, 14]] as const) { clay(q, p, k, y0, y1, 8); q.save(); q.clip(p); q.translate(6, p === over ? -8 : 6); q.scale(0.86, 0.86); q.translate(p === over ? 14 : 6, p === over ? -14 : 14); clay(q, p, c, y0, y1, 4); q.restore(); } }); g.restore();
  PLET.forEach(([x, y, r], i) => { g.save(); g.translate(x, y); if (m[i]) plet(g, m[i]!, r); else plads?.(i); g.restore(); });
}
/** Kroppen med ansigt og følehorn, origo midt mellem vingerne. */
export function sommerkrop(g: G, t: number, happy: boolean, c: string) {
  for (const s of [-1, 1]) { const v = Math.sin(t * 2 + s) * 4; line(g, dark(c, 0.35), 6, (q) => { q.moveTo(s * 9, -128); q.quadraticCurveTo(s * 18, -172, s * 40 + v, -186); }); clay(g, circle(s * 41 + v, -188, 9), c, -197, -179, 2); }
  g.save(); g.translate(0, 10); sprite(g, 'sommerkrop' + c, 90, 280, (q) => { q.translate(0, -10); clay(q, path((p) => { p.moveTo(-19, -70); p.bezierCurveTo(-27, 0, -17, 90, 0, 128); p.bezierCurveTo(17, 90, 27, 0, 19, -70); p.closePath(); }), c, -80, 128, 6); for (const y of [-24, 16, 54]) line(q, 'rgba(255,250,240,.6)', 7, (o) => { o.moveTo(-17 + Math.abs(y) * 0.06, y); o.quadraticCurveTo(0, y + 8, 17 - Math.abs(y) * 0.06, y); }); clay(q, circle(0, -98, 34), light(c, 0.35), -132, -64, 6); }); g.restore();
  eyes(g, 0, -101, 29, 7.5, { blink: blinkAt(t, 1), happy }); cheeks(g, 0, -89, 43, 9); line(g, '#3b2f4a', 3.4, (q) => { q.moveTo(-6, -88); q.quadraticCurveTo(0, happy ? -78 : -83, 6, -88); });
}
/** flap: 1 = vingerne er slået helt ud. */
export function sommerfugl(g: G, slags: number, v: (Maling | null)[], h: (Maling | null)[] | null, t: number, flap = 1, happy = false, plads?: (i: number) => void) {
  g.save(); g.scale(-flap, 1); vinge(g, slags, v); g.restore(); if (h) { g.save(); g.scale(flap, 1); vinge(g, slags, h, plads); g.restore(); } sommerkrop(g, t, happy, VINGE[slags][1]);
}
/** Sommerfuglens nummer på en kæde: fire af pletternes farver og vingens slags. */
export const fuglKode = (slags: number, v: (Maling | null)[]) => 1000 + slags * 2401 + [0, 2, 4, 5].reduce((a, i, j) => a + (v[i] ? v[i]!.c + 1 : 0) * 7 ** j, 0);
export function fuglPerle(g: G, k: number) {
  sprite(g, 'fuglperle' + k, 116, 116, (q) => { k -= 1000; const s = Math.floor(k / 2401), v: (Maling | null)[] = Array(7).fill(null); [0, 2, 4, 5].forEach((i, j) => { const c = Math.floor(k / 7 ** j) % 7; if (c) v[i] = { c: c - 1, f: 0 }; }); q.translate(0, 2); q.scale(0.21, 0.21); sommerfugl(q, s, v, v, 0.4); });
}
/** Snefnugget på en kæde (900 + farve). */
export function fnugPerle(g: G, k: number) { sprite(g, 'fnugperle' + k, 116, 116, (q) => { clay(q, circle(0, 0, 39), '#6f8df0', -39, 39, 6); for (let i = 0; i < 6; i++) { q.save(); q.rotate((i * TAU) / 6); line(q, '#ffffff', 5, (o) => { o.moveTo(0, 0); o.lineTo(0, -29); o.moveTo(-8, -26); o.lineTo(0, -18); o.lineTo(8, -26); }); q.restore(); } fill(q, circle(0, 0, 7), MAL[k - 900] ?? '#fff'); }); }
