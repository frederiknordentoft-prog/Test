/** Byggestenene i et rum: levende lærreder, vejr på ting, klistermærker og pynten, der altid er i skuffen. */
import type { G } from '../engine/scene';
import { heartPath, starPath } from '../engine/particles';
import { PAL, blinkAt, box, cheeks, circle, clay, eyes, fill, gloss, line, mouth, oval, path, poly, shadow } from '../art/kit';
import { flame, flower } from '../art/things';
import { icon } from '../art/icons';
import { lump } from '../art/envs';
import { TAU, clamp, light, mix } from '../engine/util';
import type { WordId } from '../words';
import { LOFT, billede } from './lager';

// ---- Levende lærreder -------------------------------------------------------------------------
/** Levende figurer er tunge at tegne. Hver har sit eget lærred, der fornyes på skift; flytning, hop og størrelse kører altid i fuld fart. */
export class Live {
  private c: HTMLCanvasElement | null = null;
  private q = 0;
  /** Billeder siden sidste fornyelse. */
  age = 1e4;
  /** base = afstanden fra lærredets overkant til fødderne. */
  constructor(readonly W: number, readonly H: number, readonly base: number) {}
  /** q er den ønskede opløsning; f får den, der blev plads til. */
  paint(q: number, f: (g: G, q: number) => void) {
    q = Math.min(q, Math.sqrt(LOFT / (this.W * this.H))); const c = (this.c ??= document.createElement('canvas'));
    if (this.q !== q) { this.q = q; c.width = Math.ceil(this.W * q); c.height = Math.ceil(this.H * q); }
    const m = c.getContext('2d')!; m.setTransform(1, 0, 0, 1, 0, 0); m.globalAlpha = 1; m.clearRect(0, 0, c.width, c.height);
    m.setTransform(q, 0, 0, q, (this.W / 2) * q, this.base * q); m.save(); f(m, q); m.restore();
    this.age = 0;
  }
  /** Så mange billedpunkter fylder den lige nu. */
  get area() { return this.c ? this.c.width * this.c.height : 0; }
  show(g: G) { if (this.c?.width) g.drawImage(this.c, -this.W / 2, -this.base, this.W, this.H); }
  free() { if (this.c) this.c.width = this.c.height = 0; this.c = null; this.q = 0; this.age = 1e4; }
}
let scratch: HTMLCanvasElement | null = null;
function temp(w: number, h: number) {
  const c = (scratch ??= document.createElement('canvas'));
  if (c.width < w || c.height < h) { c.width = Math.max(c.width, w); c.height = Math.max(c.height, h); }
  const t = c.getContext('2d')!; t.setTransform(1, 0, 0, 1, 0, 0); t.globalAlpha = 1; t.globalCompositeOperation = 'source-over'; t.clearRect(0, 0, c.width, c.height);
  return t;
}
export function freeTemp() { if (scratch) scratch.width = scratch.height = 0; scratch = null; }
/** Vejr på et færdigt lærred: sne på alt, der vender opad, og aftenblåt lys om natten. d er snelagets tykkelse i designenheder. */
export function weathered(g: G, k: number, sne: number, nat: number | boolean, d = 11, thick = false) {
  const c = g.canvas; g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  if (sne > 0.05) for (const [m, col] of thick ? [[1.4, '#bccdea'], [1, '#f9fcff']] as const : [[1, '#f7fcff']] as const) {
    const t = temp(c.width, c.height);
    t.drawImage(c, 0, 0); t.globalCompositeOperation = 'source-in'; t.fillStyle = col; t.fillRect(0, 0, c.width, c.height);
    t.globalCompositeOperation = 'destination-out'; t.drawImage(c, 0, d * m * sne * k); if (thick) { t.drawImage(c, d * 0.5 * k, d * m * k); t.drawImage(c, -d * 0.5 * k, d * m * k); }
    g.globalCompositeOperation = 'source-atop'; g.drawImage(t.canvas, 0, 0, c.width, c.height, 0, 0, c.width, c.height);
  }
  if (+nat > 0.02) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(38,34,108,${0.3 * +nat})`; g.fillRect(0, 0, c.width, c.height); }
  g.restore();
}
/** Udstanset klistermærke: hvid kant hele vejen rundt om motivet og en blød skygge. g skal have origo midt i sit eget lærred. */
export function dieCut(g: G, edge: number, f: (q: G) => void) {
  const c = g.canvas, m = g.getTransform(), a = document.createElement('canvas'), b = document.createElement('canvas'); a.width = b.width = c.width; a.height = b.height = c.height;
  const q = a.getContext('2d')!, r = b.getContext('2d')!; q.setTransform(m); f(q);
  r.drawImage(a, 0, 0); r.globalCompositeOperation = 'source-in'; r.fillStyle = '#ffffff'; r.fillRect(0, 0, b.width, b.height);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); const k = edge * m.a;
  const ring = (y: number) => { for (let i = 0; i < 20; i++) g.drawImage(b, Math.cos((i / 20) * TAU) * k, Math.sin((i / 20) * TAU) * k + y); };
  g.shadowColor = 'rgba(46,31,71,.30)'; g.shadowBlur = k * 0.7; g.shadowOffsetY = k * 0.45; g.drawImage(b, 0, 0); ring(0); g.shadowColor = 'transparent';
  ring(0); g.drawImage(b, 0, 0); g.drawImage(a, 0, 0); g.restore();
  a.width = b.width = 0;
}
export const sticker = (g: G, w: WordId, zoom = 1) => billede(g, `klm${w}${zoom}`, 152, 152, (q) => dieCut(q, 7, (r) => icon(r, w)), zoom);
/** Hoveder og små malerier ligner kun noget som klistermærker. Resten er ting: uden hvid kant, når de står i et rum. */
const FLAT: Partial<Record<WordId, 1>> = { kat: 1, gris: 1, hest: 1, bjoern: 1, kanin: 1, ko: 1, loeve: 1, nat: 1, mand: 1, aal: 1, tand: 1 };
export const thing = (g: G, w: WordId, zoom = 1) => (FLAT[w] ? sticker(g, w, zoom) : billede(g, `ting${w}${zoom}`, 136, 136, (q) => icon(q, w), zoom));

// ---- Pynt: ting, der altid er i skuffen --------------------------------------------------------
/** Vejret er på vej fra a til b; m er, hvor langt det er nået. */
export interface Vejr { a: { nat: boolean; sne: boolean }; b: { nat: boolean; sne: boolean }; m: number }
export interface Look { t: number; on: boolean; zoom: number; nat: boolean; wob: number; v?: Vejr; /** Bogen angiver altid 0. */ sne?: number }
export interface Pynt { w: number; h: number; /** Bliver hængende i luften. */ sky?: boolean; /** Ligger fladt på jorden. */ flat?: boolean; seats?: [number, number][]; /** Findes ude i rummene, ikke i skuffen. */ skjult?: boolean; draw: (g: G, o: Look) => void }
/** Kald f for det vejr, der er, og oven på det for det vejr, der er på vej. */
export function vejret(g: G, o: Look, f: (v: { nat: boolean; sne: boolean }) => void) {
  const v = o.v; if (!v) return f({ nat: o.nat, sne: false }); const same = v.a.nat === v.b.nat && v.a.sne === v.b.sne;
  if (v.m < 1 || same) f(v.a); if (v.m > 0 && !same) { g.save(); g.globalAlpha *= v.m; f(v.b); g.restore(); }
}
/** Stille tegning med origo ved bunden, gemt med vejr og lys. d er snelagets tykkelse. */
export function still(g: G, key: string, w: number, h: number, o: Look, f: (q: G) => void, d = 11) {
  const W = w + 60, H = h + 60; g.save(); g.translate(0, -h / 2);
  vejret(g, o, (v) => billede(g, `py${key}|${o.zoom}${v.nat ? 'n' : ''}${v.sne ? 's' : ''}`, W, H, (q) => { q.save(); q.translate(0, h / 2); f(q); q.restore(); weathered(q, q.getTransform().a, v.sne && d ? 1 : 0, v.nat, d, true); }, o.zoom));
  g.restore();
}
const blobs = (...c: number[]) => path((p) => { for (let i = 0; i < c.length; i += 3) { p.moveTo(c[i] + c[i + 2], c[i + 1]); p.arc(c[i], c[i + 1], c[i + 2], 0, TAU); } });
const wood = '#c98a55';
/** Gulerod med top. Origo ved spidsen. */
export function gulerod(q: G) { for (const a of [-0.6, -0.15, 0.3, 0.7]) line(q, a > 0 ? '#4fae5c' : '#6cc96a', 6, (c) => { c.moveTo(0, -60); c.quadraticCurveTo(a * 14, -78, a * 30, -92 + Math.abs(a) * 12); }); clay(q, path((p) => { p.moveTo(-16, -60); p.quadraticCurveTo(0, -72, 16, -60); p.quadraticCurveTo(13, -22, 2, 0); p.quadraticCurveTo(0, 2, -2, 0); p.quadraticCurveTo(-13, -22, -16, -60); }), '#ff8f3d', -68, 0, 4); for (const [x, y, w] of [[-11, -46, 10], [2, -34, 9], [-7, -22, 7]]) line(q, 'rgba(180,80,20,.4)', 2.5, (c) => { c.moveTo(x, y); c.lineTo(x + w, y); }); }
/** Tændte ting tegnes i dagslys, også om natten. */
const dag = (o: Look): Look => ({ ...o, nat: false, v: o.v && { a: { ...o.v.a, nat: false }, b: { ...o.v.b, nat: false }, m: o.v.m } });
export const PYNT = {
  trae: { w: 220, h: 270, draw: (g, o) => { g.rotate(o.wob * 0.02); still(g, 'trae', 220, 270, o, (q) => {
    shadow(q, 0, 0, 90, 0.24); clay(q, path((p) => { p.moveTo(-34, 0); p.quadraticCurveTo(-16, -14, -17, -60); p.quadraticCurveTo(-18, -100, -46, -128); p.lineTo(-30, -140); p.quadraticCurveTo(-8, -122, -4, -112); p.quadraticCurveTo(6, -128, 30, -146); p.lineTo(44, -130); p.quadraticCurveTo(18, -100, 17, -60); p.quadraticCurveTo(17, -14, 34, 0); p.quadraticCurveTo(0, -8, -34, 0); }), '#a9714b', -146, 0, 5);
    lump(q, blobs(-62, -134, 42, 62, -132, 42, 0, -122, 42), '#43a85a', -176, -84, 7); lump(q, blobs(-42, -184, 46, 44, -182, 45, 0, -160, 50), '#55bd66', -230, -110, 8); lump(q, blobs(2, -216, 46, -26, -196, 34), '#70cf78', -262, -162, 7);
    for (const [x, y] of [[-66, -128], [-24, -166], [30, -128], [66, -158], [8, -214]]) { clay(q, circle(x, y, 11), PAL.red, y - 11, y + 11, 3); line(q, '#7a5236', 3, (c) => { c.moveTo(x, y - 10); c.lineTo(x + 3, y - 17); }); gloss(q, x - 4, y - 4, 3, 2.4); }
  }); } },
  gran: { w: 170, h: 250, draw: (g, o) => { g.rotate(o.wob * 0.02); still(g, 'gran', 170, 250, o, (q) => {
    shadow(q, 0, 0, 74, 0.24); clay(q, box(-13, -44, 26, 46, 7), '#a9714b', -44, 2, 3);
    [[-30, 82, 84], [-88, 68, 76], [-144, 52, 70]].forEach(([y, r, hh], i) => clay(q, path((p) => { p.moveTo(0, y - hh); p.quadraticCurveTo(r * 0.3, y - hh * 0.4, r, y - 4); p.quadraticCurveTo(r * 0.86, y + 12, r * 0.62, y + 2); p.quadraticCurveTo(r * 0.44, y + 16, r * 0.2, y + 5); p.quadraticCurveTo(0, y + 18, -r * 0.2, y + 5); p.quadraticCurveTo(-r * 0.44, y + 16, -r * 0.62, y + 2); p.quadraticCurveTo(-r * 0.86, y + 12, -r, y - 4); p.quadraticCurveTo(-r * 0.3, y - hh * 0.4, 0, y - hh); }), ['#2f9a5c', '#3bac69', '#4fbf7a'][i], y - hh, y + 12, 6));
    q.translate(0, -222); q.rotate(0.12); clay(q, path((p) => { for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2, r = i % 2 ? 9 : 20; p.lineTo(Math.cos(a) * r, Math.sin(a) * r); } p.closePath(); }), PAL.yellow, -20, 18, 3);
  }); } },
  busk: { w: 170, h: 100, draw: (g, o) => {
    // Rasler man i busken, kigger nogen ud
    if (Math.abs(o.wob) > 0.02 || o.on) { g.save(); g.translate(0, -92 - (o.on ? 14 : 6)); eyes(g, 0, 0, 30, 9, { blink: blinkAt(o.t, 2) }, true); g.restore(); }
    g.rotate(o.wob * 0.05); still(g, 'busk', 170, 100, o, (q) => {
      shadow(q, 0, 0, 90, 0.22); lump(q, blobs(-52, -34, 34, 52, -34, 34, 0, -30, 34), '#3fa757', -70, 4, 6); lump(q, blobs(-24, -58, 36, 26, -56, 34, 0, -34, 34), '#57c069', -96, 0, 7);
      for (const [x, y] of [[-58, -36], [-30, -66], [-8, -30], [22, -62], [48, -32], [8, -82]]) { clay(q, circle(x, y, 7), PAL.pink, y - 7, y + 7, 2); }
    }); } },
  blomster: { w: 150, h: 80, draw: (g, o) => still(g, 'blomster', 150, 80, o, (q) => { shadow(q, 0, 0, 70, 0.16); [[-52, -4, 0, PAL.pink, 1], [-22, 2, 1, PAL.purple, 1.15], [8, -6, 2, PAL.yellow, 1.3], [34, 3, 0, PAL.orange, 1.05], [58, -3, 1, PAL.red, 0.95]].forEach(([x, y, k, c, s]) => { q.save(); q.translate(x as number, y as number); flower(q, k as number, c as string, s as number); q.restore(); }); }) },
  hegn: { w: 210, h: 96, draw: (g, o) => still(g, 'hegn', 210, 96, o, (q) => { shadow(q, 0, 0, 108, 0.18); for (const y of [-68, -34]) clay(q, box(-104, y, 208, 15, 7), '#f3e6d2', y, y + 15, 3); for (let i = -2; i <= 2; i++) clay(q, path((p) => { const x = i * 43; p.moveTo(x - 14, 0); p.lineTo(x - 14, -74); p.quadraticCurveTo(x - 12, -84, x, -94); p.quadraticCurveTo(x + 12, -84, x + 14, -74); p.lineTo(x + 14, 0); p.closePath(); }), '#fffaf0', -94, 0, 4); }) },
  sti: { w: 230, h: 60, flat: true, draw: (g, o) => still(g, 'sti', 230, 60, o, (q) => { for (const [x, y, r, k, c] of [[-84, -18, 30, 0.44, '#d9cbbd'], [-28, -32, 27, 0.42, '#cbbccb'], [22, -14, 31, 0.44, '#e3d5c2'], [80, -28, 29, 0.42, '#d2c4c8']] as const) { fill(q, oval(x, y + 5, r + 2, r * k + 2), 'rgba(46,31,71,.16)'); clay(q, oval(x, y, r, r * k), c, y - r * k, y + r * k, 4); } }) },
  telt: { w: 250, h: 210, draw: (g, o) => { still(g, 'telt', 250, 210, o, (q) => {
    shadow(q, 0, 0, 130, 0.26); line(q, '#a9714b', 7, (c) => { c.moveTo(-10, -186); c.lineTo(12, -206); c.moveTo(10, -186); c.lineTo(-12, -206); });
    const t = path((p) => { p.moveTo(0, -192); p.quadraticCurveTo(48, -96, 118, -6); p.quadraticCurveTo(0, 14, -118, -6); p.quadraticCurveTo(-48, -96, 0, -192); }); clay(q, t, PAL.orange, -192, 4, 8);
    q.save(); q.clip(t); for (const s of [-1, 1]) { fill(q, path((p) => { p.moveTo(0, -192); p.lineTo(s * 58, 20); p.lineTo(s * 88, 20); p.closePath(); }), 'rgba(255,250,240,.85)'); } q.restore();
    fill(q, path((p) => { p.moveTo(0, -142); p.quadraticCurveTo(20, -66, 46, 3); p.quadraticCurveTo(0, 8, -46, 3); p.quadraticCurveTo(-20, -66, 0, -142); }), '#7a3f52'); fill(q, oval(0, -4, 42, 9), 'rgba(255,220,160,.35)');
    for (const s of [-1, 1]) clay(q, path((p) => { p.moveTo(0, -146); p.quadraticCurveTo(s * 20, -66, s * 46, 3); p.quadraticCurveTo(s * 62, -10, s * 58, -30); p.quadraticCurveTo(s * 34, -60, 0, -146); }), '#ffb469', -146, 3, 4);
  }); if (o.nat) { const gl = g.createRadialGradient(0, -36, 0, 0, -36, 74); gl.addColorStop(0, 'rgba(255,214,120,.75)'); gl.addColorStop(1, 'rgba(255,214,120,0)'); g.fillStyle = gl; g.beginPath(); g.arc(0, -36, 74, 0, TAU); g.fill(); } } },
  kasse: { w: 130, h: 96, seats: [[0, -88]], draw: (g, o) => { g.rotate(o.wob * 0.04); still(g, 'kasse', 130, 96, o, (q) => { shadow(q, 0, 0, 74, 0.26); clay(q, box(-60, -78, 120, 78, 10), wood, -78, 0, 6); for (const y of [-52, -26]) line(q, 'rgba(92,58,34,.35)', 3, (c) => { c.moveTo(-54, y); c.lineTo(54, y); }); clay(q, path((p) => { p.moveTo(-60, -80); p.lineTo(-48, -96); p.lineTo(48, -96); p.lineTo(60, -80); p.closePath(); }), light(wood, 0.3), -96, -78, 2); fill(q, path((p) => { p.moveTo(0, -20); heartPath({ moveTo: (x: number, y: number) => p.moveTo(x, y - 38), bezierCurveTo: (a: number, b: number, c: number, d: number, e: number, f: number) => p.bezierCurveTo(a, b - 38, c, d - 38, e, f - 38), closePath: () => p.closePath() } as unknown as Path2D, 17); }), '#ff8fba'); for (const s of [-1, 1]) for (const y of [-70, -10]) fill(q, circle(s * 51, y, 3.4), 'rgba(92,58,34,.5)'); }); } },
  gynge: { w: 230, h: 230, seats: [[0, -58]], draw: (g, o) => {
    still(g, 'gyngeA', 230, 230, o, (q) => { shadow(q, 0, 0, 120, 0.2); for (const s of [-1, 1]) for (const d of [1, 0]) line(q, d ? '#a9714b' : wood, 13, (c) => { c.moveTo(s * 92, -214); c.lineTo(s * (d ? 78 : 112), d ? -10 : -2); }); clay(q, box(-108, -226, 216, 20, 10), PAL.red, -226, -206, 4); });
    g.save(); g.translate(0, -210); g.rotate(swing(o.t, o.wob)); for (const s of [-1, 1]) line(g, '#fffaf0', 4.5, (c) => { c.moveTo(s * 34, 0); c.lineTo(s * 34, 152); }); clay(g, box(-46, 148, 92, 15, 7), PAL.yellow, 148, 163, 3); g.restore(); } },
  trampolin: { w: 210, h: 72, seats: [[-46, -58], [46, -58]], draw: (g, o) => still(g, 'trampolin', 210, 72, o, (q) => { shadow(q, 0, 0, 110, 0.26); for (const x of [-82, -30, 30, 82]) line(q, '#8d86a8', 9, (c) => { c.moveTo(x, -50); c.lineTo(x * 1.06, -4 - Math.abs(x) * 0.06); }); clay(q, oval(0, -56, 106, 24), PAL.blue, -80, -32, 6); fill(q, oval(0, -59, 84, 16), '#5a4a7a'); fill(q, oval(0, -57, 84, 15), '#6d5c92'); gloss(q, -34, -63, 26, 4, -0.1, 0.25); }) },
  bold: { w: 84, h: 84, draw: (g, o) => { shadow(g, 0, 0, 40, 0.2); g.translate(0, -40); g.rotate(o.t); billede(g, `pybold${o.zoom}${o.nat}`, 96, 96, (q) => { const b = circle(0, 0, 40); clay(q, b, '#fffaf0', -40, 40, 6); q.save(); q.clip(b); [PAL.red, PAL.yellow, PAL.blue].forEach((c, i) => { q.save(); q.rotate((i * TAU) / 3); fill(q, path((p) => { p.moveTo(0, 0); p.bezierCurveTo(16, -14, 14, -34, 6, -46); p.lineTo(44, -30); p.bezierCurveTo(34, -18, 20, -4, 0, 0); }), c); q.restore(); }); fill(q, circle(0, 0, 9), '#fffaf0'); q.restore(); weathered(q, 1, 0, o.nat); }, o.zoom); g.rotate(-o.t); gloss(g, -14, -20, 10, 6, -0.6, 0.6); } },
  kage: { w: 170, h: 150, draw: (g, o) => {
    still(g, 'kage', 170, 150, o, (q) => {
      shadow(q, 0, 0, 92, 0.24); clay(q, oval(0, -8, 84, 12), '#cfe6f7', -20, 4, 3); clay(q, box(-66, -58, 132, 50, [12, 12, 18, 18]), '#f7cf93', -58, -8, 5); line(q, '#ff8fa8', 7, (c) => { c.moveTo(-64, -32); c.quadraticCurveTo(0, -24, 64, -32); }); clay(q, box(-46, -100, 92, 46, [12, 12, 10, 10]), '#f7cf93', -100, -54, 5);
      const drip = (w: number, y: number, c: string) => clay(q, path((p) => { p.moveTo(-w, y); p.quadraticCurveTo(-w, y - 12, 0, y - 12); p.quadraticCurveTo(w, y - 12, w, y); let x = w; const n = 5, d = (2 * w) / n; for (let i = 0; i < n; i++) { const hh = [16, 26, 14, 24, 17][i]; p.bezierCurveTo(x, y + hh, x - d, y + hh, x - d, y + 2); x -= d; } p.closePath(); }), c, y - 12, y + 24, 3);
      drip(69, -56, '#ffb3cc'); drip(49, -98, '#ffd0df'); for (const [x, y] of [[-54, -62], [54, -62]]) clay(q, circle(x, y - 6, 9), PAL.red, y - 15, y + 3, 2);
      [-28, 0, 28].forEach((x, i) => { const y = -126 - (i === 1 ? 4 : 0); clay(q, box(x - 5, y, 10, 24, 4), [PAL.blue, PAL.yellow, PAL.green][i], y, y + 24, 2); });
    });
    if (o.on) [-28, 0, 28].forEach((x, i) => { g.save(); g.translate(x, -130 - (i === 1 ? 4 : 0)); flame(g, o.t + i, 0.56); g.restore(); }); } },
  musik: { w: 160, h: 112, draw: (g, o) => { const b = o.on ? Math.abs(Math.sin(o.t * 6.54)) : 0; g.rotate(o.wob * 0.03); if (o.on) g.scale(1 + b * 0.03, 1 - b * 0.03); still(g, 'musik', 160, 112, o, (q) => { shadow(q, 0, 0, 84, 0.24); line(q, '#5a4a7a', 9, (c) => { c.moveTo(-46, -86); c.lineTo(-46, -104); c.lineTo(46, -104); c.lineTo(46, -86); }); clay(q, box(-76, -90, 152, 90, 20), PAL.purple, -90, 0, 7); fill(q, box(-24, -78, 48, 20, 8), '#fffaf0'); for (const s of [-1, 1]) { clay(q, circle(s * 44, -36, 27), '#5a4a7a', -63, -9, 4); fill(q, circle(s * 44, -36, 19), '#8d7bb5'); } for (const [x, c] of [[-12, PAL.red], [0, PAL.yellow], [12, PAL.green]] as const) fill(q, circle(x, -44, 4.5), c); });
    for (const s of [-1, 1]) { fill(g, circle(s * 44, -36, 9 + b * 5), '#ff8fba'); } if (o.on) for (let i = 0; i < 5; i++) fill(g, box(-19 + i * 8, -60 - Math.abs(Math.sin(o.t * 6 + i * 1.7)) * 14, 5, Math.abs(Math.sin(o.t * 6 + i * 1.7)) * 14 + 1, 2), PAL.pink); } },
  lampe: { w: 80, h: 220, draw: (g, o) => {
    const lit = o.nat !== o.on; still(g, 'lampe' + lit, 80, 220, lit ? dag(o) : o, (q) => { shadow(q, 0, 0, 40, 0.24); clay(q, path((p) => { p.moveTo(-22, 0); p.quadraticCurveTo(-8, -10, -6, -30); p.lineTo(-5, -152); p.lineTo(5, -152); p.lineTo(6, -30); p.quadraticCurveTo(8, -10, 22, 0); p.closePath(); }), '#5f7f8f', -152, 0, 3); clay(q, poly(-20, -194, 20, -194, 15, -152, -15, -152), lit ? '#fff0a8' : '#dfeef5', -194, -152, 3); clay(q, path((p) => { p.moveTo(-28, -192); p.quadraticCurveTo(-8, -198, 0, -216); p.quadraticCurveTo(8, -198, 28, -192); p.closePath(); }), '#5f7f8f', -216, -192, 3); clay(q, box(-19, -156, 38, 9, 4), '#5f7f8f', -156, -147, 2); });
    if (lit) { const r = 150 + Math.sin(o.t * 3) * 3, gl = g.createRadialGradient(0, -172, 6, 0, -172, r); gl.addColorStop(0, 'rgba(255,232,150,.75)'); gl.addColorStop(0.3, 'rgba(255,220,130,.28)'); gl.addColorStop(1, 'rgba(255,220,130,0)'); g.fillStyle = gl; g.beginPath(); g.arc(0, -172, r, 0, TAU); g.fill(); fill(g, oval(0, -4, 96, 24), 'rgba(255,226,140,.2)'); } } },
  flag: { w: 150, h: 250, draw: (g, o) => {
    still(g, 'flag', 60, 250, o, (q) => { shadow(q, 0, 0, 34, 0.2); clay(q, box(-6, -240, 12, 240, 6), '#fffaf0', -240, 0, 3); clay(q, circle(0, -242, 10), PAL.yellow, -252, -232, 3); });
    const W = 116, H = 78, n = 24, wave = (u: number) => Math.sin(o.t * 4.2 - u * 4.4) * 9 * u;
    for (let i = 0; i < n; i++) { const u = i / n, x = 7 + u * W, y = -226 + wave(u), w = W / n + 0.8, sh = Math.cos(o.t * 4.2 - u * 4.4) * u * 0.2, tone = (c: string) => { const v = sh > 0 ? mix(c, '#ffffff', sh) : mix(c, '#2e1f47', -sh); return o.nat ? mix(v, '#26226c', 0.27) : v; }; g.fillStyle = tone('#e2384a'); g.fillRect(x, y, w, H); g.fillStyle = tone('#fffaf0'); if (u > 0.27 && u < 0.45) g.fillRect(x, y, w, H); else g.fillRect(x, y + 31, w, 16); } } },
  sky: { w: 220, h: 120, sky: true, draw: (g, o) => { g.scale(1 + o.wob * 0.03, 1 - o.wob * 0.03); still(g, 'sky' + o.on, 220, 120, { ...o, v: o.v && { a: { nat: o.v.a.nat, sne: false }, b: { nat: o.v.b.nat, sne: false }, m: o.v.m } }, (q) => { lump(q, blobs(-66, -38, 34, -26, -66, 44, 28, -60, 40, 70, -36, 32, 0, -34, 34, 34, -32, 32, -34, -32, 32), o.on ? '#c4d3ea' : '#ffffff', -112, 0, 8); cheeks(q, 0, -38, 62, 12); eyes(q, 0, -50, 38, 6.5, { blink: o.on ? 1 : 0 }); mouth(q, 0, -38, 16, 0); }); } },
  lys: { w: 290, h: 90, sky: true, draw: (g, o) => {
    const yy = (x: number) => -84 + Math.cos((x / 140) * 1.4) * 46; line(g, '#5a4a7a', 3.5, (c) => { c.moveTo(-140, yy(-140)); for (let x = -140; x <= 140; x += 10) c.lineTo(x, yy(x)); });
    for (let i = 0; i < 8; i++) { const x = -126 + i * 36, y = yy(x) + 4, a = 0.35 + 0.65 * Math.abs(Math.sin(o.t * 1.6 + i * 1.9)), c = [PAL.yellow, PAL.pink, '#8fe0ff', PAL.green][i % 4]; g.save(); g.translate(x, y + 15); g.rotate(Math.sin(o.t * 1.3 + i) * 0.12); if (o.nat) { const gl = g.createRadialGradient(0, 0, 0, 0, 0, 40); gl.addColorStop(0, 'rgba(255,236,160,.8)'); gl.addColorStop(1, 'rgba(255,236,160,0)'); g.save(); g.globalAlpha *= a; g.fillStyle = gl; g.beginPath(); g.arc(0, 0, 40, 0, TAU); g.fill(); g.restore(); } g.beginPath(); starPath(g, 16); g.fillStyle = light(c, o.nat ? a * 0.6 : 0.1); g.fill(); g.restore(); } } },
  boble: { w: 110, h: 110, sky: true, draw: (g, o) => { g.translate(0, -52); bubble(g, 50, o.t); } },
  // Det, man kan finde, plukke og få af stederne i kulissen
  gulerod: { w: 60, h: 96, skjult: true, draw: (g, o) => { g.rotate(0.22 + o.wob * 0.2); still(g, 'gulerod', 60, 96, o, gulerod, 0); } },
  aeg: { w: 56, h: 62, skjult: true, draw: (g, o) => { g.rotate(o.wob * 0.5 + (o.on ? Math.sin(o.t * 9) * 0.06 : 0)); still(g, 'aeg' + o.on, 56, 62, o, (q) => { shadow(q, 0, 0, 26, 0.24); const e = path((p) => { p.moveTo(0, -60); p.bezierCurveTo(18, -60, 27, -38, 27, -24); p.bezierCurveTo(27, -6, 14, 0, 0, 0); p.bezierCurveTo(-14, 0, -27, -6, -27, -24); p.bezierCurveTo(-27, -38, -18, -60, 0, -60); }); clay(q, e, '#fff1dc', -60, 0, 5); for (const [x, y, r] of [[-12, -38, 3], [9, -20, 4], [12, -42, 2.5], [-8, -14, 2.5]]) fill(q, circle(x, y, r), 'rgba(214,160,110,.45)'); gloss(q, -9, -44, 5, 8, 0.4, 0.6); if (o.on) line(q, '#a9714b', 3.5, (c) => { c.moveTo(-25, -30); c.lineTo(-14, -24); c.lineTo(-7, -34); c.lineTo(2, -23); c.lineTo(11, -33); c.lineTo(25, -26); }); }, 0); } },
  kylling: { w: 74, h: 74, skjult: true, draw: (g, o) => { const b = Math.abs(Math.sin(o.t * 3)) * 2; still(g, 'kylling', 74, 74, o, (q) => { shadow(q, 0, 0, 30, 0.24); for (const s of [-1, 1]) line(q, '#ff9a3d', 5, (c) => { c.moveTo(s * 9, -14); c.lineTo(s * 9, -2); c.lineTo(s * 16, -1); }); clay(q, path((p) => { p.moveTo(0, -70); p.bezierCurveTo(24, -70, 32, -46, 31, -30); p.bezierCurveTo(30, -12, 16, -7, 0, -7); p.bezierCurveTo(-16, -7, -30, -12, -31, -30); p.bezierCurveTo(-32, -46, -24, -70, 0, -70); }), '#ffd84f', -70, -7, 5); line(q, '#ffc02e', 4, (c) => { c.moveTo(-3, -69); c.quadraticCurveTo(-8, -80, -14, -79); c.moveTo(1, -70); c.quadraticCurveTo(2, -82, 9, -83); }); cheeks(q, 0, -37, 38, 8); }, 0); for (const s of [-1, 1]) { g.save(); g.translate(s * 28, -36 - b); g.rotate(s * (0.5 + Math.abs(o.wob) + Math.sin(o.t * 5) * 0.08)); clay(g, oval(0, 8, 8, 14), o.nat ? '#c9a94f' : '#ffc93a', -6, 22, 2); g.restore(); } eyes(g, 0, -47, 25, 5, { blink: blinkAt(o.t, 3) }); clay(g, poly(-7, -40, 7, -40, 0, -31), '#ff9a3d', -40, -31, 1); } },
  snebold: { w: 54, h: 48, skjult: true, draw: (g, o) => still(g, 'snebold', 54, 48, o, (q) => { shadow(q, 0, 0, 24, 0.2); clay(q, circle(0, -23, 23), '#f6faff', -46, 0, 5); for (const [x, y] of [[-8, -30], [7, -18], [10, -32], [-6, -12]]) fill(q, circle(x, y, 2.4), 'rgba(150,180,230,.35)'); }, 0) },
} satisfies Record<string, Pynt>;
export type PyntId = keyof typeof PYNT;
export const PYNT_IDS = (Object.keys(PYNT) as PyntId[]).filter((k) => !(PYNT[k] as Pynt).skjult);
export const swing = (t: number, wob: number) => Math.sin(t * 2.1) * (0.1 + clamp(Math.abs(wob), 0, 1) * 0.3);
export function bubble(g: G, r: number, t: number) {
  g.save(); g.scale(1 + Math.sin(t * 2.6) * 0.025, 1 - Math.sin(t * 2.6) * 0.025);
  const gr = g.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.3, 0, 0, r); gr.addColorStop(0, 'rgba(255,255,255,.04)'); gr.addColorStop(0.72, 'rgba(190,225,255,.16)'); gr.addColorStop(0.9, 'rgba(255,170,220,.32)'); gr.addColorStop(1, 'rgba(150,215,255,.6)');
  g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); line(g, 'rgba(255,255,255,.75)', 2.5, (q) => q.arc(0, 0, r - 1, 0, TAU));
  line(g, 'rgba(255,255,255,.85)', r * 0.09, (q) => q.arc(0, 0, r * 0.76, Math.PI * 1.08, Math.PI * 1.36)); gloss(g, r * 0.5, r * 0.46, r * 0.1, r * 0.06, -0.8, 0.8); g.restore();
}
export function parachute(g: G, t: number) {
  line(g, 'rgba(255,250,240,.95)', 3, (q) => { for (const x of [-98, -50, 50, 98]) { q.moveTo(x, -84); q.lineTo(x * 0.16, 34); } });
  billede(g, 'skaerm', 250, 260, (q) => { const p = path((c) => { c.moveTo(-106, -82); c.bezierCurveTo(-106, -204, 106, -204, 106, -82); for (let i = 0; i < 4; i++) { const x = 106 - i * 53; c.quadraticCurveTo(x - 26, -104, x - 53, -82); } }); clay(q, p, PAL.red, -174, -82, 8); q.save(); q.clip(p); fill(q, path((c) => { c.moveTo(-53, -70); c.quadraticCurveTo(-60, -160, 0, -178); c.quadraticCurveTo(-14, -140, 0, -70); }), PAL.yellow); fill(q, path((c) => { c.moveTo(53, -70); c.quadraticCurveTo(60, -160, 0, -178); c.quadraticCurveTo(14, -140, 0, -70); }), '#fffaf0'); q.restore(); gloss(q, -52, -140, 24, 9, -0.6, 0.35); });
  void t;
}
