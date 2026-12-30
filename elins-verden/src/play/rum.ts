import { Play } from '../scenes/play';
import type { G, Node } from '../engine/scene';
import { fx, heartPath, starPath } from '../engine/particles';
import { PAL, blinkAt, box, cheeks, circle, clay, eyes, fill, gloss, line, mouth, oval, path, poly, quality, shadow, sprite } from '../art/kit';
import { flame, flower, hand } from '../art/things';
import { icon } from '../art/icons';
import { SADDLE, pony, seat as saddle } from '../art/pony';
import { button, landmark, sprite2 } from '../art/places';
import { ENV_GROUND, envBack, envFront, envLedges, envLife, isWater, lump, type Ledge } from '../art/envs';
import { FIGS, type Fig, type FigId } from '../art/figures';
import type { Life } from '../art/critters';
import { bell, hiss, say, sfx, speaking, tone, unlock } from '../engine/audio';
import { playSound, recorder } from '../engine/rec';
import { TAU, clamp, dark, dist, ease, lerp, light, mix, pick, rand, seeded } from '../engine/util';
import { ENVS, drawings, films, save, store, type Drawing, type Env, type Film, type Placed, type PonySpec, type Room } from '../store';
import { WORDS, word, type WordId } from '../words';
import { go } from '../app';
import { nav } from '../nav';

// ---- Levende lærreder -------------------------------------------------------------------------
/** Levende figurer er tunge at tegne. Hver har sit eget lærred, der fornyes på skift; flytning, hop og størrelse kører altid i fuld fart. */
export class Live {
  private c: HTMLCanvasElement | null = null;
  private q = 0;
  /** Billeder siden sidste fornyelse. */
  age = 1e4;
  /** base = afstanden fra lærredets overkant til fødderne. */
  constructor(readonly W: number, readonly H: number, readonly base: number) {}
  paint(q: number, f: (g: G) => void) {
    const c = (this.c ??= document.createElement('canvas'));
    if (this.q !== q) { this.q = q; c.width = Math.ceil(this.W * q); c.height = Math.ceil(this.H * q); }
    const m = c.getContext('2d')!; m.setTransform(1, 0, 0, 1, 0, 0); m.globalAlpha = 1; m.clearRect(0, 0, c.width, c.height);
    m.setTransform(q, 0, 0, q, (this.W / 2) * q, this.base * q); m.save(); f(m); m.restore();
    this.age = 0;
  }
  show(g: G) { if (this.c) g.drawImage(this.c, -this.W / 2, -this.base, this.W, this.H); }
  free() { if (this.c) this.c.width = this.c.height = 0; this.c = null; this.q = 0; this.age = 1e4; }
}
let scratch: HTMLCanvasElement | null = null;
function temp(w: number, h: number) {
  const c = (scratch ??= document.createElement('canvas'));
  if (c.width < w || c.height < h) { c.width = Math.max(c.width, w); c.height = Math.max(c.height, h); }
  const t = c.getContext('2d')!; t.setTransform(1, 0, 0, 1, 0, 0); t.globalAlpha = 1; t.globalCompositeOperation = 'source-over'; t.clearRect(0, 0, c.width, c.height);
  return t;
}
/** Vejr på et færdigt lærred: sne på alt, der vender opad, og aftenblåt lys om natten. */
function weathered(g: G, k: number, sne: number, nat: boolean) {
  const c = g.canvas; g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  if (sne > 0.05) {
    const t = temp(c.width, c.height), d = 11 * sne * k;
    t.drawImage(c, 0, 0); t.globalCompositeOperation = 'source-in'; t.fillStyle = '#f7fcff'; t.fillRect(0, 0, c.width, c.height);
    t.globalCompositeOperation = 'destination-out'; t.drawImage(c, 0, d);
    g.globalCompositeOperation = 'source-atop'; g.drawImage(t.canvas, 0, 0, c.width, c.height, 0, 0, c.width, c.height);
  }
  if (nat) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(38,34,108,.27)'; g.fillRect(0, 0, c.width, c.height); }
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
export const sticker = (g: G, w: WordId, zoom = 1) => sprite(g, `klm${w}${zoom}`, 152, 152, (q) => dieCut(q, 7, (r) => icon(r, w)), zoom);

// ---- Pynt: ting, der altid er i skuffen --------------------------------------------------------
interface Look { t: number; on: boolean; zoom: number; sne: number; nat: boolean; wob: number }
interface Pynt { w: number; h: number; /** Bliver hængende i luften. */ sky?: boolean; /** Ligger fladt på jorden. */ flat?: boolean; seats?: [number, number][]; draw: (g: G, o: Look) => void }
/** Stille tegning med origo ved bunden, gemt med vejr og lys. */
function still(g: G, key: string, w: number, h: number, o: Look, f: (q: G) => void) {
  const W = w + 60, H = h + 60; g.save(); g.translate(0, -h / 2);
  sprite(g, `py${key}|${o.zoom}${o.nat ? 'n' : ''}${o.sne}`, W, H, (q) => { q.save(); q.translate(0, h / 2); f(q); q.restore(); weathered(q, q.getTransform().a, o.sne, o.nat); }, o.zoom);
  g.restore();
}
const blobs = (...c: number[]) => path((p) => { for (let i = 0; i < c.length; i += 3) { p.moveTo(c[i] + c[i + 2], c[i + 1]); p.arc(c[i], c[i + 1], c[i + 2], 0, TAU); } });
const wood = '#c98a55';
const PYNT = {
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
  bold: { w: 84, h: 84, draw: (g, o) => { shadow(g, 0, 0, 40, 0.2); g.translate(0, -40); g.rotate(o.t); sprite(g, `pybold${o.zoom}${o.nat}`, 96, 96, (q) => { const b = circle(0, 0, 40); clay(q, b, '#fffaf0', -40, 40, 6); q.save(); q.clip(b); [PAL.red, PAL.yellow, PAL.blue].forEach((c, i) => { q.save(); q.rotate((i * TAU) / 3); fill(q, path((p) => { p.moveTo(0, 0); p.bezierCurveTo(16, -14, 14, -34, 6, -46); p.lineTo(44, -30); p.bezierCurveTo(34, -18, 20, -4, 0, 0); }), c); q.restore(); }); fill(q, circle(0, 0, 9), '#fffaf0'); q.restore(); weathered(q, 1, 0, o.nat); }, o.zoom); g.rotate(-o.t); gloss(g, -14, -20, 10, 6, -0.6, 0.6); } },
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
    const lit = o.nat !== o.on; still(g, 'lampe' + lit, 80, 220, lit ? { ...o, nat: false } : o, (q) => { shadow(q, 0, 0, 40, 0.24); clay(q, path((p) => { p.moveTo(-22, 0); p.quadraticCurveTo(-8, -10, -6, -30); p.lineTo(-5, -152); p.lineTo(5, -152); p.lineTo(6, -30); p.quadraticCurveTo(8, -10, 22, 0); p.closePath(); }), '#5f7f8f', -152, 0, 3); clay(q, poly(-20, -194, 20, -194, 15, -152, -15, -152), lit ? '#fff0a8' : '#dfeef5', -194, -152, 3); clay(q, path((p) => { p.moveTo(-28, -192); p.quadraticCurveTo(-8, -198, 0, -216); p.quadraticCurveTo(8, -198, 28, -192); p.closePath(); }), '#5f7f8f', -216, -192, 3); clay(q, box(-19, -156, 38, 9, 4), '#5f7f8f', -156, -147, 2); });
    if (lit) { const r = 150 + Math.sin(o.t * 3) * 3, gl = g.createRadialGradient(0, -172, 6, 0, -172, r); gl.addColorStop(0, 'rgba(255,232,150,.75)'); gl.addColorStop(0.3, 'rgba(255,220,130,.28)'); gl.addColorStop(1, 'rgba(255,220,130,0)'); g.fillStyle = gl; g.beginPath(); g.arc(0, -172, r, 0, TAU); g.fill(); fill(g, oval(0, -4, 96, 24), 'rgba(255,226,140,.2)'); } } },
  flag: { w: 150, h: 250, draw: (g, o) => {
    still(g, 'flag', 60, 250, o, (q) => { shadow(q, 0, 0, 34, 0.2); clay(q, box(-6, -240, 12, 240, 6), '#fffaf0', -240, 0, 3); clay(q, circle(0, -242, 10), PAL.yellow, -252, -232, 3); });
    const W = 116, H = 78, n = 24, wave = (u: number) => Math.sin(o.t * 4.2 - u * 4.4) * 9 * u;
    for (let i = 0; i < n; i++) { const u = i / n, x = 7 + u * W, y = -226 + wave(u), w = W / n + 0.8, sh = Math.cos(o.t * 4.2 - u * 4.4) * u * 0.2, tone = (c: string) => { const v = sh > 0 ? mix(c, '#ffffff', sh) : mix(c, '#2e1f47', -sh); return o.nat ? mix(v, '#26226c', 0.27) : v; }; g.fillStyle = tone('#e2384a'); g.fillRect(x, y, w, H); g.fillStyle = tone('#fffaf0'); if (u > 0.27 && u < 0.45) g.fillRect(x, y, w, H); else g.fillRect(x, y + 31, w, 16); } } },
  sky: { w: 220, h: 120, sky: true, draw: (g, o) => { g.scale(1 + o.wob * 0.03, 1 - o.wob * 0.03); still(g, 'sky' + o.on, 220, 120, { ...o, sne: 0 }, (q) => { lump(q, blobs(-66, -38, 34, -26, -66, 44, 28, -60, 40, 70, -36, 32, 0, -34, 34, 34, -32, 32, -34, -32, 32), o.on ? '#c4d3ea' : '#ffffff', -112, 0, 8); cheeks(q, 0, -38, 62, 12); eyes(q, 0, -50, 38, 6.5, { blink: o.on ? 1 : 0 }); mouth(q, 0, -38, 16, 0); }); } },
  lys: { w: 290, h: 90, sky: true, draw: (g, o) => {
    const yy = (x: number) => -84 + Math.cos((x / 140) * 1.4) * 46; line(g, '#5a4a7a', 3.5, (c) => { c.moveTo(-140, yy(-140)); for (let x = -140; x <= 140; x += 10) c.lineTo(x, yy(x)); });
    for (let i = 0; i < 8; i++) { const x = -126 + i * 36, y = yy(x) + 4, a = 0.35 + 0.65 * Math.abs(Math.sin(o.t * 1.6 + i * 1.9)), c = [PAL.yellow, PAL.pink, '#8fe0ff', PAL.green][i % 4]; g.save(); g.translate(x, y + 15); g.rotate(Math.sin(o.t * 1.3 + i) * 0.12); if (o.nat) { const gl = g.createRadialGradient(0, 0, 0, 0, 0, 40); gl.addColorStop(0, 'rgba(255,236,160,.8)'); gl.addColorStop(1, 'rgba(255,236,160,0)'); g.save(); g.globalAlpha *= a; g.fillStyle = gl; g.beginPath(); g.arc(0, 0, 40, 0, TAU); g.fill(); g.restore(); } g.beginPath(); starPath(g, 16); g.fillStyle = light(c, o.nat ? a * 0.6 : 0.1); g.fill(); g.restore(); } } },
  boble: { w: 110, h: 110, sky: true, draw: (g, o) => { g.translate(0, -52); bubble(g, 50, o.t); } },
} satisfies Record<string, Pynt>;
type PyntId = keyof typeof PYNT;
const PYNT_IDS = Object.keys(PYNT) as PyntId[];
const swing = (t: number, wob: number) => Math.sin(t * 2.1) * (0.1 + clamp(Math.abs(wob), 0, 1) * 0.3);
function bubble(g: G, r: number, t: number) {
  g.save(); g.scale(1 + Math.sin(t * 2.6) * 0.025, 1 - Math.sin(t * 2.6) * 0.025);
  const gr = g.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.3, 0, 0, r); gr.addColorStop(0, 'rgba(255,255,255,.04)'); gr.addColorStop(0.72, 'rgba(190,225,255,.16)'); gr.addColorStop(0.9, 'rgba(255,170,220,.32)'); gr.addColorStop(1, 'rgba(150,215,255,.6)');
  g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); line(g, 'rgba(255,255,255,.75)', 2.5, (q) => q.arc(0, 0, r - 1, 0, TAU));
  line(g, 'rgba(255,255,255,.85)', r * 0.09, (q) => q.arc(0, 0, r * 0.76, Math.PI * 1.08, Math.PI * 1.36)); gloss(g, r * 0.5, r * 0.46, r * 0.1, r * 0.06, -0.8, 0.8); g.restore();
}
function parachute(g: G, t: number) {
  line(g, 'rgba(255,250,240,.95)', 3, (q) => { for (const x of [-98, -50, 50, 98]) { q.moveTo(x, -84); q.lineTo(x * 0.16, 34); } });
  sprite(g, 'skaerm', 250, 260, (q) => { const p = path((c) => { c.moveTo(-106, -82); c.bezierCurveTo(-106, -204, 106, -204, 106, -82); for (let i = 0; i < 4; i++) { const x = 106 - i * 53; c.quadraticCurveTo(x - 26, -104, x - 53, -82); } }); clay(q, p, PAL.red, -174, -82, 8); q.save(); q.clip(p); fill(q, path((c) => { c.moveTo(-53, -70); c.quadraticCurveTo(-60, -160, 0, -178); c.quadraticCurveTo(-14, -140, 0, -70); }), PAL.yellow); fill(q, path((c) => { c.moveTo(53, -70); c.quadraticCurveTo(60, -160, 0, -178); c.quadraticCurveTo(14, -140, 0, -70); }), '#fffaf0'); q.restore(); gloss(q, -52, -140, 24, 9, -0.6, 0.35); });
  void t;
}

// ---- En ting i rummet -------------------------------------------------------------------------
type Kind = 'fig' | 'pony' | 'tegn' | 'ord' | 'pynt';
type Act = '' | 'hop' | 'snur' | 'dans' | 'vink' | 'gys' | 'salto' | 'smelt' | 'vip';
/** Et udsnit af en film: Film fra store.ts plus det, der skal til for at vise alt, som det skete. */
type Beat = Film['moves'][number] & { /** Tilstand som bits, se Ting.bits. */ p?: number; /** Sidder på nr. */ on?: number; slot?: number; l?: number; /** Lyd og reaktion, eller himlen (i = -1). */ ev?: string };
export interface Paper { c: HTMLCanvasElement; w: number; h: number }
/** En tegning fra papiret som udklip med hvid kant. */
export async function cutout(d: Drawing): Promise<Paper | null> {
  const im = new Image(), url = URL.createObjectURL(new Blob([d.png], { type: 'image/png' })); im.src = url;
  try { await im.decode(); } catch { return null; } finally { URL.revokeObjectURL(url); }
  const k = 215 / Math.max(d.w, d.h, 1), w = d.w * k, h = d.h * k, c = document.createElement('canvas'); c.width = Math.ceil((w + 26) * 2); c.height = Math.ceil((h + 26) * 2);
  const g = c.getContext('2d')!; g.setTransform(2, 0, 0, 2, c.width / 2, c.height / 2); dieCut(g, 6, (q) => q.drawImage(im, -w / 2, -h / 2, w, h));
  return { c, w, h };
}
const FOOD: Partial<Record<WordId, number>> = { is: 1, aeble: 1, banan: 1, broed: 1, groed: 1, rosin: 1, fisk: 1, svampe: 1 };
const HATS: Partial<Record<WordId, number>> = { krone: 0.6, hat: 0.72 };
const HUM: Partial<Record<WordId, () => void>> = { kat: () => sfx.meow(), gris: () => sfx.oink(), ko: () => sfx.moo(), hane: () => sfx.crow(), hest: () => sfx.neigh(), and: () => sfx.quack(), svane: () => sfx.quack(), ugle: () => sfx.hoot(), tog: () => sfx.toot(), bus: () => sfx.toot(), vand: () => sfx.splash(), baal: () => sfx.strike(), raev: () => sfx.woof(), fisk: () => sfx.gulp(), is: () => sfx.ice(), fest: () => sfx.fanfare(), stjerne: () => sfx.magic(), fe: () => sfx.magic(), ballon: () => sfx.boing(), kanin: () => sfx.boing(), kugle: () => sfx.ice(), noegle: () => sfx.ice() };
const hash = (s: string) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };

export class Ting {
  kind: Kind; id: string; F?: Fig; spec?: PonySpec; paper?: Paper; P?: Pynt;
  w = 130; h = 124; node!: Node; live?: Live;
  x = 0; y = 0; s = 1; flip = false;
  /** Der, hvor barnet stillede den. Den går aldrig langt derfra. */
  hx = 0; hy = 0;
  lift = 0; vl = 0; vx = 0; rot = 0; spin = 0;
  fly = false; water = false; held = false;
  on: Ting | null = null; slot = 0; load: (Ting | null)[] = [];
  act: Act = ''; at = 0; ad = 1;
  route: { x: number; y: number }[] = []; pace = 60; walk = 0; back = false; tour = false;
  wait = rand(9, 3); rest = 0; calm = 0;
  open = 0; yum = 0; happy = 0; asleep = false; glow = 0;
  fall: '' | 'skaerm' | 'boble' | 'plop' = ''; vy = 0; to = 0;
  lit = false; wob = 0; wobV = 0; onT = 0;
  /** Livet, som det sidst blev tegnet, så rytteren følger ponyens ryg. */
  last: Life = { t: 0 };
  look = { x: 0, y: 0 }; mate: Ting | null = null; mateT = 0;
  // Mål under afspilning af en film
  tx = 0; ty = 0; ts = 1; tl = 0;
  readonly seed: number;
  constructor(public ref: string, papers?: Map<string, Paper>) {
    const [k, id] = ref.split(':'); this.kind = k as Kind; this.id = id; this.seed = hash(ref) % 97;
    if (k === 'fig') { this.F = FIGS[id as FigId]; this.h = this.F.h; this.w = this.F.kind === 'pony' ? 190 : this.F.kind === 'folk' ? 130 : 150; }
    else if (k === 'pony') { this.spec = store.ponies[+id]; this.h = 200; this.w = 190; }
    else if (k === 'tegn') { this.paper = papers?.get(id); if (this.paper) { this.w = this.paper.w; this.h = this.paper.h; } }
    else if (k === 'pynt') { this.P = (PYNT as Record<string, Pynt>)[id]; this.w = this.P.w; this.h = this.P.h; }
    if (this.F || this.spec) { const W = this.pony ? 370 : this.F?.kind === 'folk' ? 330 : 290; this.live = new Live(W, this.h + 130, this.h + 92); }
  }
  static ok(ref: string) { const [k, id] = ref.split(':'); return k === 'fig' ? !!FIGS[id as FigId] : k === 'pony' ? !!store.ponies[+id] : k === 'ord' ? WORDS.includes(id as WordId) : k === 'pynt' ? id in PYNT : k === 'tegn'; }
  /** Figurer, ponyer og tegninger er i live. Klistermærker og pynt er ting. */
  get alive() { return this.kind === 'fig' || this.kind === 'pony' || this.kind === 'tegn'; }
  get pony() { return this.kind === 'pony' || this.F?.kind === 'pony'; }
  get folk() { return this.F?.kind === 'folk'; }
  get wings() { return this.F?.mode === 'flyv' || !!this.spec?.wings; }
  get swims() { return this.F?.mode === 'svoem'; }
  get floats() { return !!this.P?.sky || this.kind === 'ord' || this.id === 'elastik'; }
  get busy() { return this.held || !!this.act || !!this.route.length || !!this.fall || this.asleep; }
  is(...ids: string[]) { return ids.includes(this.id); }
  get bits() { return (this.walk > 0.3 ? 1 : 0) | (this.fly ? 2 : 0) | (this.water ? 4 : 0) | (this.asleep ? 8 : 0) | (this.fall === 'skaerm' ? 16 : 0) | (this.fall === 'boble' ? 32 : 0) | (this.held ? 64 : 0) | (this.lit ? 128 : 0) | (this.yum > 0 ? 256 : 0); }
  set bits(b: number) { this.walk = b & 1; this.fly = !!(b & 2); this.water = !!(b & 4); this.asleep = !!(b & 8); this.fall = b & 16 ? 'skaerm' : b & 32 ? 'boble' : ''; this.held = !!(b & 64); this.lit = !!(b & 128); this.yum = b & 256 ? 0.3 : 0; }
  /** Pladser på tingen: rytter, hovedbeklædning, ballon og sæder. */
  get slots(): { k: 'ryg' | 'hoved' | 'snor' | 'sæde'; x: number; y: number }[] {
    if (this.alive) {
      const hd = { x: this.pony ? 48 : 0, y: headTop(this) + 6 };
      return [...(this.pony ? [{ k: 'ryg' as const, x: SADDLE[0], y: SADDLE[1] }] : []), { k: 'hoved', ...hd }, { k: 'snor', x: this.pony ? -10 : this.w * 0.42, y: -this.h * (this.pony ? 1.02 : 0.72) }];
    }
    return (this.P?.seats ?? []).map(([x, y]) => ({ k: 'sæde' as const, x, y }));
  }
  fits(k: string) { return k === 'hoved' ? this.kind === 'ord' && this.id in HATS : k === 'snor' ? this.kind === 'ord' && this.id === 'ballon' : k === 'ryg' ? this.alive && !this.pony : this.alive || this.is('kage'); }
  react(a: Act, d: number) { this.act = a; this.at = 0; this.ad = d; }

  /** Kroppen med origo ved fødderne, uden lærred. */
  body(g: G, l: Life, o: Look) {
    if (this.F) this.F.draw(g, l); else if (this.spec) pony(g, l, this.spec);
    else if (this.P) this.P.draw(g, o);
    else if (this.kind === 'ord') { g.translate(0, -62); sticker(g, this.id as WordId, o.zoom); }
    else if (this.paper) { const p = this.paper, w = p.c.width / 2, h = p.c.height / 2; g.drawImage(p.c, -w / 2, -p.h / 2 - h / 2, w, h); }
  }
}

/** Hvor er toppen af hovedet? Måles én gang på figurens egen tegning, så hatte og kroner sidder rigtigt på alle. */
const tops = new Map<string, number>();
function headTop(a: Ting) {
  const key = a.ref + (a.id === 'guli' ? store.guli : ''); let v = tops.get(key); if (v !== undefined) return v; v = -a.h * 0.92;
  if (a.F || a.spec) {
    const c = document.createElement('canvas'), k = 0.4, W = 150, H = 130; c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true })!; g.setTransform(k, 0, 0, k, W / 2, H - 14); a.body(g, { t: 0.6 }, { t: 0, on: false, zoom: 1, sne: 0, nat: false, wob: 0 });
    const x = Math.round(W / 2 + (a.pony ? 48 : 0) * k), d = g.getImageData(x - 3, 0, 6, H).data; for (let y = 0; y < H; y++) { let n = 0; for (let i = 0; i < 6; i++) if (d[(y * 6 + i) * 4 + 3] > 120) n++; if (n > 3) { v = (y - (H - 14)) / k; break; } } c.width = 0;
  }
  tops.set(key, v); return v;
}

/** Den synlige højde, så små og store figurer kan stå pænt side om side i skuffen og bogen. */
export const bodyHeight = (a: Ting) => (a.F || a.spec ? Math.max(120, 14 - headTop(a)) : a.h);

/** Et stille billede af en ting til skuffe, plakater og miniaturer. Passer i en kasse på size × size med bunden i origo. */
export function mini(g: G, ref: string, size: number, papers?: Map<string, Paper>) {
  const a = new Ting(ref, papers), k = a.F || a.spec ? Math.min(size / bodyHeight(a), size / (a.pony ? 185 : 140)) : Math.min(size / (a.h + 8), size / Math.max(a.w, 90)), o: Look = { t: 0.6, on: false, zoom: 1, sne: 0, nat: false, wob: 0 };
  if (a.kind === 'fig' || a.kind === 'pony') { g.save(); g.translate(0, -size * 0.55); sprite(g, `mini${ref}${size}`, size * 1.7, size * 1.45, (q) => { q.translate(0, size * 0.55); q.scale(k, k); a.body(q, { t: 0.6, seed: 1 }, o); }); g.restore(); }
  else { g.save(); g.scale(k, k); if (a.kind === 'tegn' && !a.paper) fill(g, box(-50, -120, 100, 120, 10), '#fffaf0'); a.body(g, { t: 0.6 }, o); g.restore(); }
}

// ---- Rummet -----------------------------------------------------------------------------------
interface Grip { id: number; a: Ting; px: number; py: number; ox: number; oy: number; sx: number; sy: number; t: number; far: boolean; vx: number; vy: number; lx: number; ly: number; fresh: boolean }
interface Pinch { a: Ting; d: number; ang: number; s: number }
interface Scroll { id: number; sx: number; sy: number; x: number; i: number; from: number; mode: '' | 'rul'; lx: number; v: number }
type Seat = { h: Ting; i: number; x: number; y: number };
const DH = 142, TAB = 60, CELL = 128;
const TABS = [{ c: '#ff8fba', d: '#ffd6e6' }, { c: '#ffcb3a', d: '#fff0bf' }, { c: '#4fbf63', d: '#d2f2d4' }];
const TINT: Record<Env, string> = { gaard: '#a9dfa0', slot: '#f3c1dc', is: '#bfe6fb', skov: '#7fcf95', by: '#b9a3f0' };

export class Rum extends Play {
  id = 'leg' as const;
  ting: Ting[] = [];
  time: Room['time'] = 'dag'; weather: Room['weather'] = 'sol';
  papers = new Map<string, Paper>();
  private view: Env;
  private night = 0; private sne = 0; private bow = 0;
  private flakes = Array.from({ length: 80 }, () => ({ x: Math.random(), y: Math.random(), r: rand(5, 2), v: rand(1.2, 0.7), p: rand(TAU) }));
  // Skuffen
  tab = 0; private roll = [0, 0, 0]; private rollV = 0; open = true; private dr = 1; private duck = 0; private sc: Scroll | null = null; private jaw = 0; private jawY = 0; private bump = [0, 0, 0];
  // Fingre
  private grips = new Map<number, Grip>(); private pinch: Pinch | null = null; private snap: Seat | Ting | null = null;
  sel: Ting | null = null; private selT = 0; private tools: Node[] = [];
  private scan = 0; private turn = 0; private beatT = 0; private bar = 0;
  private sprout: { x: number; y: number; k: number; c: string; t: number; s: number }[] = [];
  private ice = { r: 0, on: false, x: 0, y: 0, m: null as HTMLCanvasElement | null };
  // Film
  rec: { film: Film; t: number; next: number; list: Ting[]; last: string[]; voice: boolean } | null = null;
  kino: Kino | null = null;
  private ui: Node[] = []; private recBtn!: Node; private filmBtn!: Node; private modal: Node[] = []; private count = 0; private clap = -1; private asked = false; private ghost = -1; private saveT = 0; private posters: { key: number; f: Film; c: HTMLCanvasElement | null }[] = [];

  constructor(w: number, h: number, public env: Env, public ref?: string) { super(w, h); this.view = env; this.ledges = envLedges(env, w, h); }
  get gy() { return this.h * ENV_GROUND[this.view]; }
  private get live() { return !this.kino; }
  private ledges: Ledge[] = [];
  /** Tage, borde og balkoner i miljøet: en afsats lige her, eller den første nedenunder. */
  private ledge(x: number, y: number, tol = 30) { return this.ledges.find((l) => x > l.x0 - 14 && x < l.x1 + 14 && Math.abs(l.y - y) < tol); }
  private below(x: number, y: number) { let b: Ledge | undefined; for (const l of this.ledges) if (x > l.x0 && x < l.x1 && l.y > y - 20 && (!b || l.y < b.y)) b = l; return b; }
  private aloft(x: number, y: number) { return y < this.gy - 4 && !this.ledge(x, y, 5); }
  /** Størrelse efter dybde: langt væk er lille. */
  depth(y: number) { return lerp(0.7, 1.06, clamp((y - this.gy) / (this.h - this.gy))); }
  private wet(x: number, y: number) { return y > this.gy - 30 && !(this.ice.r > 0.5) && isWater(this.view, x, y, this.w, this.h); }

  // ---- Ind og ud ----
  setup() {
    const r = store.rooms[this.env]; if (r) { this.time = r.time; this.weather = r.weather; }
    this.night = this.time === 'nat' ? 1 : 0; this.sne = this.weather === 'sne' ? 1 : 0; this.bow = this.weather === 'regnbue' ? 1 : 0;
    for (const p of r?.items ?? []) if (Ting.ok(p.ref)) this.put(p);
    this.settle();
    this.buttons(); document.addEventListener('visibilitychange', this.hide);
    void drawings.all().then(async (all) => {
      for (const { key, v } of all) { const p = await cutout(v); if (p) this.papers.set('' + key, p); }
      if (!this.alive) return;
      for (const a of [...this.ting]) if (a.kind === 'tegn') { const p = this.papers.get(a.id); if (p) { a.paper = p; a.w = p.w; a.h = p.h; } else this.drop(a); }
      if (this.ref?.startsWith('tegn:')) this.arrive(this.ref);
    });
    void films.all().then((l) => { if (this.alive) this.posters = l.map(({ key, v }) => ({ key, f: v, c: null })); });
    if (this.ref && !this.ref.startsWith('tegn:')) this.arrive(this.ref);
    else if (!this.ref) void this.wait(0.9).then(() => { if (!this.ting.length) void say(store.plays.leg === 1 ? 'leg.start' : 'leg.tom'); else for (const a of this.ting.filter((o) => o.alive && !o.busy).slice(0, 3)) this.do(a, 'vink'); });
  }
  /** Lægges iPad'en væk midt i en leg, står alt der endnu bagefter. */
  private hide = () => { if (document.hidden) { this.persist(); if (this.rec) this.stopFilm(true); } };
  leave() { document.removeEventListener('visibilitychange', this.hide); this.persist(); if (this.rec || this.count) recorder.close(); this.kino?.stop(); for (const a of this.ting) a.live?.free(); }
  private persist() { if (this.live) { store.rooms[this.env] = { items: this.ting.map((a) => this.place(a)), time: this.time, weather: this.weather }; save(); } }
  /** Gem om lidt: mange små ændringer bliver til én gemning. */
  private keep() { this.saveT = 0.4; }

  /** Stil en ting i rummet uden videre (genåbning, film). */
  put(p: Placed): Ting {
    const a = new Ting(p.ref, this.papers); a.x = a.hx = a.tx = clamp(p.x, 0, this.w); a.y = a.hy = a.ty = clamp(p.y, 20, this.h); a.s = a.ts = p.s; a.flip = p.flip; a.fly = a.alive && this.aloft(a.x, a.y);
    this.ting.push(a);
    a.node = this.add((g) => this.paint(g, a), { x: a.x, y: a.y, tag: a.ref });
    this.pose(a);
    return a;
  }
  /** Finder ud af, hvem der sad på hvad, ud fra hvor de står. */
  settle() {
    for (const pass of [0, 1]) for (const a of this.ting) { if (a.on || (a.P && !a.is('kage')) || (pass && a.alive)) continue; for (const h of this.ting) { if (h === a || a.on) continue; h.slots.forEach((s, i) => { if (a.on || h.load[i] || !a.fits(s.k)) return; const p = this.seat(h, i, true); if (dist(p.x, p.y, a.x, a.y) < 4) this.mount(a, h, i); }); } }
    for (const a of this.ting) if (a.alive && !a.on) { a.water = this.wet(a.x, a.y); if (a.fly && !a.wings && !this.lifted(a)) a.fly = false; }
  }
  private lifted(a: Ting) { return a.load.some((r) => r?.id === 'ballon'); }
  /** Hvor en ting står, når alt er i ro. Det er dét, der gemmes, så gynger og hop ikke flytter nogen. */
  private rest(a: Ting): { x: number; y: number; k: number } {
    if (!a.on) return { x: a.hx, y: a.hy, k: this.depth(a.hy) * a.s };
    const r = this.rest(a.on), s = a.on.slots[a.slot]; return { x: r.x + s.x * r.k * (a.on.flip ? -1 : 1), y: r.y + s.y * r.k, k: r.k * a.s * this.fit(a) };
  }
  /** Hvor meget mindre man er, når man sidder på noget. */
  private fit(a: Ting) { const k = a.on!.slots[a.slot]?.k; return (k === 'ryg' ? 0.8 : k === 'hoved' ? HATS[a.id as WordId] ?? 0.6 : k === 'snor' ? 0.9 : 0.92) * (a.on!.s > 1.2 ? 0.9 : 1); }
  private place(a: Ting): Placed { const r = this.rest(a); return { ref: a.ref, x: Math.round(r.x), y: Math.round(r.y), s: +a.s.toFixed(3), flip: a.flip }; }
  private seat(h: Ting, i: number, still = false) {
    const s = h.slots[i], k = this.depth(h.y) * h.s, f = h.flip ? -1 : 1; let x = s.x * f, y = s.y, rot = 0;
    if (i === 0 && h.pony && !still) { const p = saddle(h.last); x = p.x * f; y = p.y; rot = p.rot * f; }
    if (h.id === 'gynge' && !still) { const r = swing(this.t + h.seed, h.wob); x = -Math.sin(r) * 150; y = -210 + Math.cos(r) * 152; rot = r; }
    if (still) { const r = this.rest(h); return { x: r.x + s.x * r.k * f, y: r.y + s.y * r.k, rot: 0 }; }
    if (h.water) y += h.folk ? 72 : 40;
    const c = Math.cos(h.node.rot), n = Math.sin(h.node.rot);
    return { x: h.node.x + (x * c - y * n) * k, y: h.node.y + (x * n + y * c) * k, rot: rot + h.node.rot };
  }
  private mount(a: Ting, h: Ting, i: number) { if (a.on) this.unmount(a); a.on = h; a.slot = i; h.load[i] = a; a.fly = a.water = false; a.fall = ''; a.lift = 0; a.asleep = false; a.route = []; }
  private unmount(a: Ting) { if (a.on) a.on.load[a.slot] = null; a.on = null; }
  private drop(a: Ting) { for (const r of a.load) if (r) this.unmount(r); this.unmount(a); a.node.dead = true; a.live?.free(); this.ting = this.ting.filter((o) => o !== a); if (this.sel === a) this.select(null); if (this.rec) this.log(this.rec.list.indexOf(a), { gone: true }); this.keep(); }
  has(ref: string) { return this.ting.find((a) => a.ref === ref); }
  /** En ny ven kommer ind: flyvende, i faldskærm eller i en sæbeboble. Er den her allerede, springer den frem. */
  private arrive(ref: string) {
    if (!Ting.ok(ref) || (ref.startsWith('tegn:') && !this.papers.has(ref.slice(5)))) return;
    const old = this.has(ref); if (old) { void this.wait(0.7).then(() => { this.do(old, 'tap:hop'); fx.sparkle(old.x, old.y - 100); }); return; }
    const spot = this.free(ref), a = this.put({ ref, x: spot.x, y: -40, s: 1, flip: false });
    this.enter_(a); a.hy = spot.y; a.hx = spot.x; a.happy = 6;
    // De, der kan flyve, kommer selv; resten daler ned
    if (a.wings) { const l = spot.x > this.w / 2 ? -1 : 1; a.x = a.node.x = l < 0 ? this.w + 130 : -130; a.y = a.node.y = this.gy * 0.55; a.fly = a.tour = true; a.pace = 420; a.route = [{ x: this.w / 2 + l * 60, y: this.gy * 0.62 }, { x: spot.x - l * 60, y: this.gy * 0.8 }, spot]; }
    else { a.fall = a.pony || a.folk ? 'skaerm' : 'boble'; a.to = spot.y; a.vy = 190; } this.open = this.ting.length < 2;
    void this.wait(0.3).then(() => { sfx.magic(); });
  }
  private enter_(a: Ting) { if (this.rec) { this.rec.list.push(a); this.log(this.rec.list.length - 1, { add: a.ref }); } }
  /** Et ledigt sted på jorden, helst midt i billedet og ikke bag skuffen. */
  private free(ref: string) {
    const swim = FIGS[ref.slice(4) as FigId]?.mode === 'svoem'; let best = { x: this.w / 2, y: this.gy + 90 }, bs = -1e9;
    for (let i = 0; i < 40; i++) { const x = rand(this.w - 170, 170), y = rand(this.h - DH - TAB - 10, this.gy + 50), near = Math.min(300, ...this.ting.map((o) => dist(o.hx, o.hy, x, y))), s = near - Math.abs(x - this.w / 2) * 0.2 - (this.wet(x, y) !== swim ? 200 : 0); if (s > bs) { bs = s; best = { x, y }; } }
    return best;
  }

  // ---- Knapper ----
  private buttons() {
    this.add((g) => { if (this.live) this.front(g); }, { z: 490 }); this.add((g) => { if (this.live) this.drawDrawer(g); }, { z: 500 }); this.add((g) => { if (this.live) this.drawBox(g); }, { z: 510 });
    const { w } = this, B = (...a: Parameters<Play['button']>) => { const n = this.button(...a); this.ui.push(n); return n; };
    this.ui.push(this.nodes.find((n) => n.tag === 'btn-home')!);
    B('new', PAL.pink, 196, 66, () => this.askNew(), 0.82).hitW = 130;
    const sky = [B('moon', '#5b5fc7', w - 66, 66, () => this.sky(this.time === 'nat' ? 'dag' : 'nat'), 0.92), B('snow', '#58b4e8', w - 178, 66, () => this.sky(this.weather === 'sne' ? 'sol' : 'sne'), 0.92), B('rainbow', PAL.orange, w - 290, 66, () => this.sky(this.weather === 'regnbue' ? 'sol' : 'regnbue'), 0.92)];
    for (const n of sky) n.hitW = n.hitH = 122;
    this.recBtn = this.button('rec', PAL.red, w / 2, 70, () => { if (this.rec) this.stopFilm(); else if (!this.count) this.startFilm(); }, 1.12);
    const draw = this.recBtn.draw; this.recBtn.draw = (g, n) => { if (!this.rec) return draw(g, n); const l = recorder.level(); line(g, 'rgba(255,98,88,.45)', 6 + l * 16, (q) => q.arc(0, 0, 56 + l * 12, 0, TAU)); sprite(g, 'btnstop', 140, 140, (q) => button(q, 'stop', PAL.red), 1.12); };
    this.filmBtn = this.add((g) => this.reel(g), { x: w / 2 + 128, y: 66, z: 900, hitW: 116, hitH: 116, tag: 'btn-films' }); this.filmBtn.onDown = () => sfx.tap(); this.filmBtn.onTap = () => { if (this.posters.length) this.showFilms(); }; this.ui.push(this.filmBtn);
    // Skilte til de næste miljøer. Slip en ven på skiltet, så rejser den med.
    const at = ENVS.indexOf(this.env);
    ([[-1, 58], [1, w - 58]] as const).forEach(([d, x]) => {
      const e = ENVS[(at + d + ENVS.length) % ENVS.length], n = this.add((g) => { g.translate(Math.sin(this.t * 2) * 2.5 * d, 0); this.sign(g, e, d); }, { x, y: this.h * 0.36, z: 900, hitW: 116, hitH: 130, tag: d < 0 ? 'btn-left' : 'btn-right' });
      n.onDown = () => sfx.tap(); n.onTap = () => go(nav.room(e), n.x, n.y, TINT[e]); this.ui.push(n);
    });
    // Små knapper ved den valgte
    (['small', 'flip', 'big'] as const).forEach((k, i) => {
      const n = this.add((g) => sprite(g, 'tl' + k, 110, 110, (q) => { q.scale(0.86, 0.86); button(q, k, [PAL.blue, PAL.green, PAL.blue][i]); }), { z: 950, hitW: 100, hitH: 112, alpha: 0, enabled: false, tag: 'btn-' + k });
      n.onDown = () => { const a = this.sel; if (!a) return; this.selT = 4; sfx.pop(); a.node.poke(7); if (k === 'flip') a.flip = !a.flip; else void this.tween(a, { s: clamp(a.s * (k === 'big' ? 1.22 : 1 / 1.22), 0.5, 2) }, 0.25, ease.back).then(() => this.keep()); this.keep(); };
      this.tools.push(n);
    });
  }
  private sign(g: G, e: Env, d: number) {
    sprite(g, 'skilt' + e + d, 150, 160, (q) => {
      shadow(q, 0, 66, 60, 0.22); clay(q, path((p) => { p.moveTo(-d * 48, -52); p.lineTo(d * 18, -52); p.quadraticCurveTo(d * 24, -52, d * 30, -44); p.lineTo(d * 58, -6); p.quadraticCurveTo(d * 62, 0, d * 58, 6); p.lineTo(d * 30, 44); p.quadraticCurveTo(d * 24, 52, d * 18, 52); p.lineTo(-d * 48, 52); p.quadraticCurveTo(-d * 56, 52, -d * 56, 44); p.lineTo(-d * 56, -44); p.quadraticCurveTo(-d * 56, -52, -d * 48, -52); }), '#fff1d6', -52, 52, 7);
      q.save(); q.translate(-d * 10, 36); q.scale(0.4, 0.4); landmark(q, e, 1); q.restore();
    });
  }
  private reel(g: G) {
    const n = this.posters.length; if (!n) return;
    sprite(g, 'spole' + Math.min(1, n), 130, 130, (q) => { shadow(q, 0, 46, 48, 0.22); clay(q, box(-50, -36, 100, 76, 14), '#5a4a7a', -36, 40, 6); for (const y of [-29, 24]) for (let i = 0; i < 5; i++) fill(q, box(-42 + i * 18.5, y, 10, 9, 3), '#fffaf0'); fill(q, box(-42, -15, 84, 34, 6), '#bfe6fb'); fill(q, poly(-10, -9, 14, 2, -10, 13), '#fffaf0'); });
    for (let i = 0; i < Math.min(8, n); i++) { g.fillStyle = '#ffcb3a'; g.beginPath(); g.arc((i - (Math.min(8, n) - 1) / 2) * 13, 52, 4.6, 0, TAU); g.fill(); }
  }
  private select(a: Ting | null) { this.sel = a; this.selT = a ? 3.6 : 0; }
  private stepTools(dt: number) {
    this.selT -= dt; const a = this.sel, on = !!a && this.selT > 0 && !this.grips.size && !this.kino && !this.modal.length && !a.route.length; if (a && this.selT <= -0.4) this.sel = null;
    this.tools.forEach((n, i) => {
      n.alpha = lerp(n.alpha, on ? 1 : 0, 1 - Math.exp(-14 * dt)); n.enabled = on && n.alpha > 0.3; if (!a) return;
      const k = this.depth(a.y) * a.s, top = a.node.y - (a.h + 70) * k, y = top - 20 < 150 ? Math.min(this.h - 60, a.node.y + 62) : top - 14, x = clamp(a.x, 165, this.w - 165) + (i - 1) * 104;
      const e = on ? 1 : 0.5; n.x = x; n.y = y; n.scale = lerp(n.scale, e, 1 - Math.exp(-16 * dt));
    });
  }

  // ---- Himlen ----
  private sky(v: Room['time'] | Room['weather'], quiet = false) {
    if (this.rec) this.log(-1, { ev: 'himmel:' + v });
    if (v === 'dag' || v === 'nat') { this.time = v; if (!quiet) { if (v === 'nat') sfx.night(); else { sfx.magic(); if (this.has('fig:hane')) void this.wait(0.5).then(() => sfx.crow()); } } for (const a of this.ting) { a.calm = 0; if (v === 'dag' && a.asleep) { a.asleep = false; a.happy = 1.5; } } }
    else { this.weather = v; if (!quiet) { if (v === 'sne') sfx.ice(); else if (v === 'regnbue') sfx.grow(); else sfx.tap(); } for (const a of this.ting) if (a.alive) a.happy = Math.max(a.happy, 1.2); }
    this.keep();
  }

  // ---- Det, der sker: lyd, reaktion og drys. Alt går herigennem, så en film kan vise det igen ----
  do(a: Ting, ev: string) {
    if (this.rec) this.log(this.rec.list.indexOf(a), ev.startsWith('tap') ? { tap: true, ev } : { ev });
    const [k, v] = ev.split(':'), s = this.depth(a.y) * a.s, top = a.node.y - a.h * s, mid = a.node.y - a.h * s * 0.5;
    if (k === 'tap') { this.voice(a); return this.anim(a, v as Act); }
    if (k === 'vink') { a.happy = 1.6; this.anim(a, 'vink'); }
    else if (k === 'hjerte') { a.happy = 1.8; fx.hearts(a.x, top + 20, 4); this.anim(a, 'hop'); sfx.giggle(); }
    else if (k === 'hop' || k === 'dans' || k === 'snur' || k === 'gys' || k === 'salto') this.anim(a, k);
    else if (k === 'spis') this.eat(a, v);
    else if (k === 'land') { a.node.poke(6); fx.puff(a.x, a.y, this.sne > 0.5 ? '#ffffff' : '#fff3df', 4); sfx.snap(); }
    else if (k === 'plask') { sfx.splash(); for (let i = 0; i < 12; i++) fx.emit({ x: a.x + rand(40, -40), y: a.y, vx: rand(130, -130), vy: rand(-140, -330), g: 800, life: 0.7, kind: 'drop', size: rand(16, 9), color: '#bfeaff', drag: 0.9 }); }
    else if (k === 'pop') { sfx.pop(); fx.puff(a.x, mid, '#ffffff', 7); }
    else if (k === 'rid') { sfx.neigh(); fx.hearts(a.x, top, 4); a.happy = 3; }
    else if (k === 'trin') sfx.clop();
    else if (k === 'fart') { sfx.whoosh(); a.happy = 2.5; }
    else if (k === 'gro') { sfx.grow(); for (let i = 0; i < 7; i++) { const an = (i / 7) * TAU + rand(0.5); this.sprout.push({ x: clamp(a.x + Math.cos(an) * rand(130, 60), 30, this.w - 30), y: clamp(a.y + Math.sin(an) * 44, this.gy + 12, this.h - 8), k: i, c: pick([PAL.pink, PAL.red, PAL.yellow, PAL.purple, PAL.orange]), t: -i * 0.09, s: rand(1.35, 0.95) }); } fx.sparkle(a.x, mid, '#ffb3d9', 16, 240); this.anim(a, 'snur'); }
    else if (k === 'taend') { a.lit = true; sfx.strike(); sfx.blow(); fx.sparkle(a.x, top, '#ffb03a', 14, 220); }
    else if (k === 'sluk') { a.lit = false; sfx.blow(); fx.puff(a.x, top, '#efe9f7', 6); if (a.is('kage')) { sfx.fanfare(); fx.confetti(this.w, 50); } }
    else if (k === 'smelt') { this.anim(a, 'smelt'); for (let i = 0; i < 9; i++) fx.emit({ x: a.x + rand(34, -34) * s, y: mid + rand(30, -50), vy: rand(60, 10), g: 500, life: rand(1, 0.5), kind: 'drop', size: rand(17, 10), color: '#aee0fb', drag: 1 }); if (v) void say('dryp.4'); else sfx.gulp(); }
    else if (k === 'kys') { fx.hearts(a.x, top, 9); sfx.magic(); fx.sparkle(a.x, mid, '#ffd75e', 22, 320); this.anim(a, 'salto'); }
    else if (k === 'frys') { this.freeze(a.x, a.y); }
    else if (k === 'toe') { this.ice.on = false; sfx.splash(); }
    else if (k === 'musik') { a.lit = !a.lit; a.onT = a.lit ? 11 : 0; if (a.lit) { this.bar = 0; this.beatT = 0; } sfx.tap(); }
    else if (k === 'skift') { a.lit = !a.lit; sfx.tap(); }
    else if (k === 'regn') { a.lit = true; a.onT = 2.4; sfx.splash(); }
    else if (k === 'rasl') { a.wobV = 9; hiss(2400, { dur: 0.18, vol: 0.2 }); hiss(1800, { dur: 0.14, vol: 0.16, at: 0.14 }); }
    else if (k === 'spark') { a.vx = +v; a.vl = 420; sfx.boing(); }
    else if (k === 'glimt') { sfx.magic(); fx.sparkle(a.x, mid, '#ffd75e', 14, 260); }
    else if (k === 'ryst') { a.wobV = 7; sfx.tap(); }
    else if (k === 'bump') { a.wobV = 5; sfx.boing(); }
  }
  /** Lyden eller replikken. */
  private voice(a: Ting) {
    if (a.F) a.F.tap(); else if (a.kind === 'pony') sfx.neigh(); else if (a.kind === 'tegn') { bell(660 + (a.seed % 5) * 90, 0.3); sfx.giggle(); }
    else if (a.kind === 'ord') { HUM[a.id as WordId]?.(); void this.wait(HUM[a.id as WordId] ? 0.35 : 0).then(() => void say(word(a.id as WordId))); }
  }
  private anim(a: Ting, k: Act) {
    const d = { '': 0, hop: 0.75, snur: 0.8, dans: 2.2, vink: 1, gys: 0.6, salto: 0.85, smelt: 1.6, vip: 0.6 }[k]; if (!k) return;
    a.react(k, d); a.happy = Math.max(a.happy, d + 0.5); if (k === 'dans') { fx.emit({ x: a.x + 40, y: a.node.y - a.h * 0.7, vy: -70, vx: 20, life: 1.2, kind: 'note', size: 20, color: pick([PAL.pink, PAL.purple, PAL.blue]), rot: 0 }); }
  }

  // ---- Tryk ----
  private tap(a: Ting) {
    a.calm = 0; a.wait = rand(10, 5); if (a.on?.asleep) { a.on.asleep = false; a.on.calm = 0; }
    if (a.asleep) { a.asleep = false; a.happy = 2; sfx.boing(); return this.do(a, 'vink'); }
    if (a.fall === 'boble') { a.fall = 'plop'; a.vy = 60; return this.do(a, 'pop'); }
    this.select(a);
    if (a.alive) {
      const rider = a.pony ? a.load[0] : null, host = a.on;
      if (rider && !a.route.length) { this.voice(a); return this.ride(a); }
      if (host?.is('gynge')) { host.wobV = 6; }
      if (a.is('superpige', 'superdreng', 'superkat', 'superkanin', 'superbamse', 'superpony') && !host && !a.route.length && Math.random() < 0.6) { this.voice(a); return this.loop(a); }
      if (a.is('sol')) { if (this.weather === 'sne') { void this.wait(0.8).then(() => this.sky('sol')); } const o = this.near(a, 260, (b) => b.alive); if (o) { o.happy = 2.5; fx.sparkle(o.x, o.node.y - o.h * 0.4, '#ffd75e', 12, 200); } }
      if (a.is('prins')) { const o = this.near(a, 240, (b) => b.folk && !b.busy); if (o) this.do(o, 'dans'); return this.do(a, 'tap:dans'); }
      if (a.is('robot')) return this.do(a, 'tap:dans');
      const acts: Act[] = a.on ? ['vink', 'hop'] : ['hop', 'hop', 'snur', 'dans', 'vink', ...(a.is('froe', 'kanin', 'killing', 'egern') ? ['salto' as Act] : [])];
      this.do(a, 'tap:' + pick(acts.filter((x) => x !== a.act)));
      if (Math.random() < 0.35) void this.wait(0.3).then(() => fx.hearts(a.x, a.node.y - a.h * 0.8, 3));
      return;
    }
    if (a.kind === 'ord') {
      this.do(a, 'tap:vip');
      if (a.is('sol') && this.time === 'nat') this.sky('dag'); else if (a.is('maane') && this.time === 'dag') this.sky('nat');
      else if (a.is('baal')) this.do(a, 'skift');
      else if (a.is('ballon') && a.on) { const h = a.on; this.do(a, 'pop'); this.drop(a); this.land(h); }
      else if (a.is('tog', 'bus') && !a.route.length) { a.pace = 260; const x = a.hx, d = a.flip ? -1 : 1, far = clamp(x + d * 330, 90, this.w - 90); a.route = [{ x: far, y: a.hy }, { x, y: a.hy }]; a.tour = true; }
      return;
    }
    const p = a.id as PyntId;
    if (p === 'musik') this.do(a, 'musik'); else if (p === 'lampe') this.do(a, 'skift'); else if (p === 'sky') this.do(a, 'regn');
    else if (p === 'kage') this.do(a, a.lit ? 'sluk' : 'taend');
    else if (p === 'boble') { this.do(a, 'pop'); this.drop(a); }
    else if (p === 'bold') this.do(a, 'spark:' + Math.round((this.finger && this.finger.x > a.x ? -1 : 1) * rand(330, 200)));
    else if (p === 'busk') { this.do(a, 'rasl'); a.lit = true; a.onT = 1.6; }
    else if (p === 'trae') { this.do(a, 'rasl'); if (this.ting.filter((o) => o.ref === 'ord:aeble').length < 4) { const s = this.depth(a.y) * a.s, b = this.put({ ref: 'ord:aeble', x: clamp(a.x + rand(80, -80) * s, 40, this.w - 40), y: a.y - 150 * s, s: 0.62, flip: false }); this.enter_(b); b.fall = 'plop'; b.vy = 0; b.to = b.hy = Math.min(this.h - 20, a.y + 14 * s); b.hx = b.x; } }
    else if (p === 'gynge') { a.wobV = 6; sfx.whoosh(); } else if (p === 'trampolin') { this.do(a, 'bump'); for (const r of a.load) if (r) this.do(r, 'salto'); }
    else if (p === 'blomster') this.do(a, 'gro'); else if (p === 'lys') this.do(a, 'glimt'); else this.do(a, 'ryst');
  }
  private near(a: Ting, r: number, ok: (b: Ting) => boolean) { let best: Ting | null = null, bd = r; for (const b of this.ting) if (b !== a && !b.held && ok(b)) { const d = Math.hypot(b.x - a.x, (b.y - a.y) * 1.3); if (d < bd) { bd = d; best = b; } } return best; }
  /** Rytteren er oppe: en lille tur og hjem igen. Med vinger går turen gennem luften. */
  private ride(p: Ting) {
    const { x, y } = { x: p.hx, y: p.hy }, d = x > this.w / 2 ? -1 : 1, X = (v: number) => clamp(v, 130, this.w - 130); p.back = p.flip; p.tour = true;
    this.do(p, 'rid');
    if (p.wings || p.spec?.wings) { p.pace = 330; p.route = [{ x: X(x + d * 170), y: this.gy * 0.86 }, { x: X(x + d * 420), y: this.high(p, 0.6) }, { x: X(x + d * 250), y: this.high(p, 0.46) }, { x: X(x - d * 140), y: this.high(p, 0.62) }, { x: X(x - d * 100), y: this.gy }, { x, y }]; this.do(p, 'fart'); }
    else { p.pace = 215; p.route = [{ x: X(x + d * 250), y: clamp(y - 26, this.gy + 26, this.h - 30) }, { x: X(x + d * 330), y: clamp(y + 22, this.gy + 26, this.h - 30) }, { x: X(x - d * 90), y: clamp(y + 12, this.gy + 26, this.h - 30) }, { x, y }]; }
  }
  /** Flyvehøjde som andel af horisonten, men aldrig højere, end at hovedet (og rytterens) er med i billedet. */
  private high(a: Ting, f: number) { return Math.max(this.gy * f, (a.h + (a.load[0] ? 105 : 0)) * a.s * this.depth(this.gy) + 12); }
  /** Superhelteloop. */
  private loop(a: Ting) { const { hx: x, hy: y } = a, X = (v: number) => clamp(v, 110, this.w - 110), d = x > this.w / 2 ? -1 : 1; a.back = a.flip; a.tour = true; a.pace = 520; a.route = [{ x: X(x + d * 120), y: this.gy * 0.8 }, { x: X(x + d * 330), y: this.high(a, 0.4) }, { x: X(x + d * 120), y: this.high(a, 0.34) }, { x: X(x - d * 60), y: Math.min(y, this.gy * 0.9) }, { x, y }]; this.do(a, 'fart'); }

  // ---- Mad ----
  private mouthAt(a: Ting) { const k = this.depth(a.y) * a.s; return { x: a.x + (a.pony ? 78 * (a.flip ? -1 : 1) * k : 0), y: a.node.y - a.h * k * 0.54 }; }
  private eat(a: Ting, food: string) {
    const m = this.mouthAt(a), cake = food === 'kage'; a.yum = 1.1; a.happy = 2.8; sfx.munch(); const w = food as WordId;
    const n = this.add((g) => { const b = clamp(n.alpha); void b; g.save(); g.beginPath(); g.rect(-80, -80, 160, 160); for (let i = 0; i < bites; i++) { g.moveTo(...bite[i]); g.arc(bite[i][0], bite[i][1], 34, 0, TAU, true); } g.clip('evenodd'); if (cake) { g.translate(0, 62); mini(g, 'pynt:kage', 120); } else sticker(g, w); g.restore(); }, { x: m.x, y: m.y + 8, z: 690, scale: 0.6 });
    let bites = 0; const bite: [number, number][] = [[44, -30], [-40, -34], [38, 34], [-34, 38]];
    const crumbs = () => { for (let i = 0; i < 5; i++) fx.emit({ x: m.x + rand(26, -26), y: m.y + 14, vx: rand(70, -70), vy: rand(-30, -130), g: 600, life: 0.6, size: rand(11, 6), color: cake ? '#ffb3cc' : pick(['#ffe2ad', '#fff6e6']), kind: 'dot' }); };
    void (async () => { for (let i = 0; i < 3; i++) { await this.wait(0.2); bites++; n.poke(4); crumbs(); } await this.tween(n, { scale: 0 }, 0.16); n.dead = true; sfx.gulp(); fx.hearts(a.x, a.node.y - a.h * this.depth(a.y) * a.s, 3); })();
  }

  // ---- Hemmelige samspil ----
  /** Når noget slippes, ser det sig om efter naboer, det kan lave noget sjovt med. */
  private meet(a: Ting) {
    const R = 190 * Math.max(0.8, this.depth(a.y)), all = this.ting.filter((b) => b !== a && !b.on && Math.hypot(b.x - a.x, (b.y - a.y) * 1.25) < R).sort((p, q) => dist(p.x, p.y, a.x, a.y) - dist(q.x, q.y, a.x, a.y));
    const pair = (p: string[], q: string[]): [Ting, Ting] | null => { for (const b of all) { if (p.includes(a.ref) && q.includes(b.ref)) return [a, b]; if (q.includes(a.ref) && p.includes(b.ref)) return [b, a]; } return null; }; let m: [Ting, Ting] | null;
    if ((m = pair(['fig:blomsterfe', 'fig:stjernefe'], ['ord:blomst', 'pynt:busk', 'pynt:blomster', 'pynt:trae', 'ord:krukke']))) return this.do(m[0], 'gro');
    if ((m = pair(['fig:drage'], ['ord:baal', 'pynt:kage', 'ord:lanterne'])) && !m[1].lit) { this.do(m[0], 'tap:hop'); const b = m[1]; b.lit = false; void this.wait(0.35).then(() => this.do(b, 'taend')); return; }
    if ((m = pair(['fig:prinsesse', 'fig:prins', 'fig:elin'], ['fig:froe']))) { const [p, f] = m; this.do(p, 'hjerte'); void this.wait(0.5).then(() => { this.do(f, 'kys'); const i = f.slots.findIndex((s) => s.k === 'hoved'); if (!f.load[i] && !f.on) { const s = this.seat(f, i), k = this.put({ ref: 'ord:krone', x: s.x, y: s.y, s: 1, flip: false }); this.enter_(k); this.mount(k, f, i); this.keep(); } }); return; }
    if ((m = pair(['fig:superpige', 'fig:superdreng', 'fig:superkat', 'fig:superkanin', 'fig:superbamse', 'fig:superpony'], ['ord:hus', 'pynt:telt', 'pynt:trae', 'ord:bro'])) && !m[0].on) return this.loop(m[0]);
    if ((m = pair(['fig:spoegelse'], all.concat(a).filter((b) => b.folk && b.id !== 'dryp').map((b) => b.ref)))) { const o = m[1]; this.do(m[0], 'tap:vink'); void this.wait(0.7).then(() => this.do(o, 'gys')); return; }
    if ((m = pair(['fig:hund', 'fig:killing', 'fig:superkat', 'fig:elin', 'fig:sael'], ['pynt:bold']))) { const [d, b] = m; this.do(d, 'hop'); void this.wait(0.35).then(() => this.do(b, 'spark:' + (b.x > d.x ? 1 : -1) * 360)); return; }
    if ((m = pair(['fig:elin'], ['fig:guli', 'fig:pony']))) { this.do(m[0], 'hjerte'); this.do(m[1], 'hjerte'); return; }
    if (a.alive) { const b = all.find((o) => o.alive && !o.busy); if (b) this.greet(a, b); }
  }
  private greet(a: Ting, b: Ting) { a.mate = b; b.mate = a; a.mateT = b.mateT = 3; const love = Math.random() < 0.5; void this.wait(0.15).then(() => this.do(a, love ? 'hjerte' : 'vink')); void this.wait(0.5).then(() => { if (!b.held) this.do(b, love ? 'hop' : 'vink'); }); }
  private freeze(x: number, y: number) {
    const c = this.ice; c.on = true; c.x = x; c.y = y; sfx.ice(); sfx.magic(); if (c.m) return;
    const m = (c.m = document.createElement('canvas')), k = 2; m.width = Math.ceil(this.w / k); m.height = Math.ceil(this.h / k); const g = m.getContext('2d')!; g.fillStyle = '#eef8ff';
    for (let j = Math.floor((this.gy - 30) / k); j < m.height; j++) for (let i = 0, on = -1; i <= m.width; i++) { const v = i < m.width && isWater(this.view, i * k, j * k, this.w, this.h); if (v && on < 0) on = i; else if (!v && on >= 0) { g.fillRect(on, j, i - on, 1); on = -1; } }
    // Blanke striber og fine revner, så det ligner is
    g.globalCompositeOperation = 'source-atop'; const r = seeded(6); for (let i = 0; i < 60; i++) { const px = r() * m.width, py = r() * m.height, l = 10 + r() * 26; line(g, i % 3 ? 'rgba(255,255,255,.95)' : 'rgba(140,190,235,.55)', i % 3 ? 2.5 : 1, (q) => { q.moveTo(px, py); q.lineTo(px + l, py - l * 0.35); }); }
  }
  /** Vedvarende samspil, der ses efter et par gange i sekundet. */
  private look_() {
    const dryp = this.has('fig:dryp'), sun = this.has('ord:sol');
    if (dryp && !dryp.busy && sun && dist(sun.x, sun.y - 60, dryp.x, dryp.node.y - 100) < 230) { const first = !dryp.yum && dryp.calm < 900; this.do(dryp, 'smelt' + (first && !speaking ? ':1' : '')); dryp.calm = 1000; }
    const rim = this.has('fig:rim') ?? this.has('fig:ispony'), cold = !!rim && !rim.held && !rim.fall && [[0, 0], [-90, 0], [90, 0], [0, 50], [0, -40]].some(([x, y]) => isWater(this.view, rim.x + x, rim.y + y, this.w, this.h));
    if (cold && !this.ice.on) this.do(rim!, 'frys'); else if (!cold && this.ice.on) { const a = rim ?? this.ting[0]; if (a) this.do(a, 'toe'); else this.ice.on = false; }
    for (const a of this.ting) if (a.alive && !a.on && !a.held && !a.fall && !a.fly && !a.route.length) { const v = this.wet(a.x, a.y); if (v !== a.water) { a.water = v; if (v) this.do(a, 'plask'); else this.do(a, 'land'); } }
  }

  // ---- Fingre ----
  private hit(x: number, y: number, pad: number) {
    const l = [...this.ting].sort((a, b) => b.node.z - a.node.z); let best: Ting | null = null, bd = pad;
    for (const a of l) {
      const k = this.depth(a.y) * a.s * (a.on ? a.node.scale / (this.depth(a.y) * a.s) : 1), w = (a.w / 2) * k, t = a.node.y - a.h * k, dx = Math.max(0, Math.abs(x - a.node.x) - w), dy = Math.max(0, t - y, y - a.node.y - 6), d = Math.hypot(dx, dy);
      if (d === 0 && pad === 0) return a; if (d < bd) { bd = d; best = a; }
    }
    return best;
  }
  private drawerY() { return this.h - (DH + TAB) * (1 - this.duck) * this.dr - TAB * (1 - this.duck) * (1 - this.dr) + this.duck * 30; }
  rawDown(id: number, x: number, y: number) {
    if (this.kino || this.modal.length || this.count) return true;
    const top = this.drawerY();
    if (y > top && this.duck < 0.5) {
      if (y < top + TAB) {
        const i = Math.floor((x - 26) / 150);
        if (i >= 0 && i < 3) { sfx.tap(); this.bump[i] = 1; if (this.open && this.tab === i) this.open = false; else { this.tab = i; this.open = true; } this.rollV = 0; return true; }
        if (x > this.w - 176) { sfx.whoosh(); this.open = !this.open; return true; }
        if (!this.open) return this.scenePress(id, x, y);
        return this.scenePress(id, x, y);
      }
      if (this.open) { const i = Math.floor((x - 20 + this.roll[this.tab]) / CELL); this.sc = { id, sx: x, sy: y, x, i, from: this.roll[this.tab], mode: '', lx: x, v: 0 }; this.rollV = 0; return true; }
    }
    return this.scenePress(id, x, y);
  }
  private scenePress(id: number, x: number, y: number) {
    let a = this.hit(x, y, 0);
    // Finger nummer to på (eller lige ved) en ting, der holdes: stræk, gør mindre, eller drej om
    if (!this.pinch) for (const g of this.grips.values()) { const k = g.a.node.scale; if (a === g.a || ((!a || a.on === g.a) && dist(x, y, g.a.x, g.a.node.y - g.a.h * k * 0.5) < 130 + g.a.h * k * 0.5)) { this.hold(id, g.a, x, y); this.pinch = { a: g.a, d: Math.max(50, dist(x, y, g.px, g.py)), ang: Math.atan2(y - g.py, x - g.px), s: g.a.s }; g.far = true; return true; } }
    a ??= this.hit(x, y, 34);
    if (!a || a.held) { this.poke(x, y); return true; }
    this.hold(id, a, x, y); return true;
  }
  private hold(id: number, a: Ting, x: number, y: number, fresh = false) {
    const k = a.node.scale || 1; this.grips.set(id, { id, a, px: x, py: y, ox: (a.node.x - x) / k, oy: (a.node.y - y) / k, sx: x, sy: y, t: 0, far: fresh, vx: 0, vy: 0, lx: x, ly: y, fresh });
    a.node.poke(-2); a.calm = 0; if (fresh) sfx.pick();
  }
  private poke(x: number, y: number) {
    this.select(null);
    if (y > this.gy) { if (this.wet(x, y)) { sfx.splash(); for (let i = 0; i < 5; i++) fx.emit({ x, y, vx: rand(80, -80), vy: rand(-90, -200), g: 700, life: 0.5, kind: 'drop', size: 11, color: '#dff5ff' }); } else { sfx.tick(); fx.puff(x, y, this.sne > 0.4 ? '#ffffff' : light('#cfe8a8', 0.3), 3); } }
    else { sfx.tick(); fx.sparkle(x, y, this.time === 'nat' ? '#fff3b0' : '#ffffff', 5, 130); }
  }
  rawMove(id: number, x: number, y: number) {
    const s = this.sc;
    if (s?.id === id) {
      const dx = x - s.sx, dy = y - s.sy; s.x = x;
      // Vandret = rul, opad = tag tingen. Løftes fingeren over kanten midt i et rul, følger tingen også med.
      if ((!s.mode && -dy > 14 && -dy > Math.abs(dx) * 0.8) || (s.mode && y < this.drawerY() + TAB - 34)) { this.sc = null; const ref = this.list(this.tab)[s.i]; if (ref) this.pull(id, ref, x, y); }
      else if (!s.mode && Math.abs(dx) > 14) s.mode = 'rul';
      if (this.sc && s.mode) this.roll[this.tab] = this.bound(s.from - dx, true);
      return;
    }
    const g = this.grips.get(id); if (!g) return; g.px = x; g.py = y;
    if (!g.far && dist(x, y, g.sx, g.sy) > 16) { g.far = true; this.picked(g.a); }
  }
  private picked(a: Ting) { a.held = true; this.select(null); a.route = []; a.tour = false; a.asleep = false; a.fall = ''; a.vx = 0; a.act = ''; if (a.on) { const h = a.on; this.unmount(a); if (a.id === 'ballon' && h.fly && !h.wings) this.land(h); } sfx.pick(); }
  rawUp(id: number) {
    const s = this.sc;
    if (s?.id === id) { this.sc = null; if (s.mode) this.rollV = s.v; else this.tapDrawer(s.i); return; }
    const g = this.grips.get(id); if (!g) return; this.grips.delete(id); const a = g.a;
    if (this.pinch?.a === a) { this.pinch = null; for (const o of this.grips.values()) if (o.a === a) { const k = a.node.scale; o.ox = (a.node.x - o.px) / k; o.oy = (a.node.y - o.py) / k; o.far = true; } this.keep(); return; }
    if (!g.far && !g.fresh) { if (g.t < 0.6) this.tap(a); return; }
    this.let(a, g);
  }
  /** Sluppet. */
  private let(a: Ting, g: Grip) {
    a.held = false; const snap = this.snap; this.snap = null;
    // Tilbage i skuffen
    if (this.inBox(g)) { this.jaw = 1.4; this.jawY = 1; sfx.munch(); this.do(a, 'pop'); if (g.fresh) sfx.tick(); this.drop(a); return; }
    if (a.alive) for (const n of this.nodes) if ((n.tag === 'btn-left' || n.tag === 'btn-right') && n.alpha > 0.5 && !this.rec && dist(g.px, g.py, n.x, n.y) < 78) return this.travel(a, n);
    if (snap instanceof Ting) { this.do(snap, 'spis:' + a.id); this.drop(a); return; }
    if (snap) { this.mount(a, snap.h, snap.i); this.pose(a); this.seated(a, snap.h, snap.i); this.keep(); return; }
    a.x = clamp(a.x, 24, this.w - 24); a.y = Math.min(a.y, this.h - 8); this.uncover(a); a.hx = a.x;
    if (a.is('bold')) { a.vx = clamp(g.vx, -900, 900); a.vl = clamp(-g.vy, -200, 700); }
    this.land(a); this.keep();
    // Dækkede skuffen for tingen, bliver den nede, så barnet kan se, hvor den står
    if (this.open && a.y > this.h - DH - TAB + 40) this.open = false;
  }
  /** Intet må ende gemt bag skiltene eller knapperne foroven, for så kan det ikke gribes igen. */
  private uncover(a: Ting) {
    const half = a.h * this.depth(a.y) * a.s * 0.5; if (a.floats) a.y = Math.max(a.y, 158 + half);
    for (const n of this.nodes) if ((n.tag === 'btn-left' || n.tag === 'btn-right') && Math.abs(a.x - n.x) < 78 && Math.abs(a.y - half - n.y) < 74) a.x = n.x + (n.tag === 'btn-left' ? 108 : -108);
  }
  private inBox(g: Grip) { return this.duck > 0.4 && dist(g.px, g.py, this.w - 104, this.h - 64) < 112; }
  /** Find et sted at lande ud fra, hvor den er. */
  private land(a: Ting) {
    a.hx = a.x; a.hy = a.y;
    if (a.y < this.gy - 4) {
      if (a.floats) { a.lift = 0; return this.meet(a); }
      const l = this.ledge(a.x, a.y); if (l) { a.y = a.hy = l.y; a.fly = a.water = false; a.lift = 0; this.do(a, 'land'); return this.meet(a); }
      if (a.wings || this.lifted(a)) { a.y = a.hy = Math.max(a.y, 120 + a.h * this.depth(a.y) * a.s * 0.5); a.fly = true; a.lift = 0; sfx.whoosh(); return this.meet(a); }
      a.fly = false; const u = clamp(1 - a.y / this.gy); a.to = this.below(a.x, a.y)?.y ?? Math.min(this.gy + 34 + u * 70 + (a.seed % 5) * 9, this.h - DH - TAB); a.fall = a.alive ? (a.pony || a.folk ? 'skaerm' : 'boble') : 'plop'; a.vy = a.alive ? 60 : 0; a.lift = 0; a.hy = a.to;
      if (a.alive) sfx.whoosh(); return;
    }
    a.fly = false; const v = a.alive && this.wet(a.x, a.y); a.water = v;
    if (v) { a.lift = 0; this.do(a, 'plask'); } else if (a.floats && a.kind === 'ord') { a.lift = 0; a.node.poke(4); sfx.snap(); } else if (a.lift < 4) this.do(a, 'land');
    this.meet(a);
  }
  private seated(a: Ting, h: Ting, i: number) {
    const k = h.slots[i].k; a.happy = 3;
    if (k === 'ryg') { sfx.snap(); void this.wait(0.35).then(() => { if (a.on === h && !h.route.length && !h.held) this.ride(h); }); }
    else if (k === 'hoved') { this.do(h, 'glimt'); h.happy = 3; void this.wait(0.2).then(() => this.do(h, 'snur')); }
    else if (k === 'snor') { this.do(h, 'fart'); h.fly = true; h.water = false; const y = this.gy * 0.92 - (h.seed % 4) * 14; if (h.y > this.gy - 20) { h.tour = false; h.pace = 150; h.route = [{ x: h.x, y }]; h.hy = y; } else h.hy = h.y; }
    else if (h.is('gynge')) { h.wobV = 7; sfx.giggle(); } else if (h.is('trampolin')) this.do(h, 'bump'); else this.do(a, 'hop');
  }
  private travel(a: Ting, n: Node) {
    const e = ENVS[(ENVS.indexOf(this.env) + (n.tag === 'btn-left' ? -1 : 1) + ENVS.length) % ENVS.length], r = store.rooms[e]; n.poke(9); sfx.magic();
    void this.tween(a.node, { scale: 0 }, 0.3); this.drop(a); if (r) { r.items = r.items.filter((i) => i.ref !== a.ref); } this.persist(); go(nav.room(e, a.ref), n.x, n.y, TINT[e]);
  }
  /** Hvor ville tingen lande lige nu? En plads (rytter, hat, ballon, gynge) eller en sulten mund. */
  private target(a: Ting): Seat | Ting | null {
    const k = a.node.scale, cx = a.node.x, cy = a.node.y - a.h * k * 0.5; let best: Seat | Ting | null = null, bd = Infinity;
    const food = (a.kind === 'ord' && a.id in FOOD) || a.is('kage');
    for (const h of this.ting) {
      if (h === a || h.held || h.on === a || h.fall) continue;
      if (food && h.alive && !(a.is('kage') && h.pony)) { const m = this.mouthAt(h), d = dist(cx, cy, m.x, m.y); if (d < 96 * Math.max(0.8, h.node.scale) && d < bd) { bd = d; best = h; } if (d < 240) h.glow = 1; continue; }
      h.slots.forEach((s, i) => { if (h.load[i] || !a.fits(s.k) || (h.on && s.k !== 'hoved')) return; const p = this.seat(h, i), d = Math.min(dist(cx, a.node.y, p.x, p.y), dist(cx, cy, p.x, p.y)), r = (s.k === 'ryg' || s.k === 'sæde' ? 86 : 74) * Math.max(0.8, h.node.scale); if (d < r && d < bd) { bd = d; best = { h, i, x: p.x, y: p.y }; } });
    }
    return best;
  }
  private stepGrips(dt: number) {
    let any = false, want: Seat | Ting | null = null, box = false;
    if (this.pinch) {
      const [p, q] = [...this.grips.values()].filter((g) => g.a === this.pinch!.a);
      if (p && q) {
        const P = this.pinch, a = P.a, d = dist(p.px, p.py, q.px, q.py), ang = Math.atan2(q.py - p.py, q.px - p.px); a.s = clamp((P.s * d) / P.d, 0.5, 2);
        if (Math.cos(ang - P.ang) < -0.25) { P.ang = ang; a.flip = !a.flip; a.node.poke(6); sfx.whoosh(); }
        a.wobV = 0;
      } else this.pinch = null;
    }
    const seen = new Set<Ting>();
    for (const g of this.grips.values()) {
      const a = g.a; g.t += dt; const kv = 1 - Math.exp(-18 * dt); g.vx = lerp(g.vx, (g.px - g.lx) / Math.max(dt, 0.004), kv); g.vy = lerp(g.vy, (g.py - g.ly) / Math.max(dt, 0.004), kv); g.lx = g.px; g.ly = g.py;
      if (!g.far || seen.has(a)) continue; seen.add(a); any = true; a.held = true;
      const two = this.pinch?.a === a ? [...this.grips.values()].filter((o) => o.a === a) : [g], px = two.reduce((s, o) => s + o.px, 0) / two.length, py = two.reduce((s, o) => s + o.py, 0) / two.length;
      const k = this.depth(a.y) * a.s, up = 26, soft = Math.exp(-7 * g.t), ox = g.fresh || two.length > 1 ? 0 : g.ox, oy = g.fresh || two.length > 1 ? a.h * 0.45 : g.oy;
      let tx = px + ox * k, ty = py + oy * k - 16 * (1 - soft);
      const t = !g.fresh || g.t > 0.12 ? this.target(a) : null; if (t) { want = t; if (!(t instanceof Ting)) { tx = lerp(tx, t.x, 0.45); ty = lerp(ty, t.y, 0.45); } }
      const e = 1 - Math.exp(-28 * dt), vx = (tx - a.x) * e; a.x += vx; const fy = a.y - a.lift + (ty - (a.y - a.lift)) * e; a.lift = fy + up > this.gy && !a.floats ? up : 0; a.y = fy + a.lift;
      a.rot = lerp(a.rot, clamp(vx * 0.014, -0.35, 0.35), 1 - Math.exp(-10 * dt)); a.calm = 0; a.vl = 0; a.fly = a.alive && a.y < this.gy; a.water = false;
      if (this.inBox(g)) box = true;
      if (a.is('blomsterfe', 'stjernefe', 'enhjoerning', 'stjerne') && Math.hypot(vx, g.vy * dt) > 3 && Math.random() < 0.5) fx.emit({ x: a.x + rand(30, -30), y: a.node.y - a.h * 0.4, vy: 40, g: 90, life: 0.8, kind: 'star', size: rand(16, 8), color: pick(['#ffe27a', '#ffb3d9', '#c9b8ff']) });
      if (a.is('rim', 'ispony') && Math.random() < 0.25) fx.emit({ x: a.x + rand(40, -40), y: a.node.y - rand(a.h * 0.7), vy: 50, life: 1, kind: 'snow', size: rand(10, 5), color: '#ffffff' });
    }
    if (want !== this.snap && want) { const n = (want instanceof Ting ? want : (want as Seat).h); if (n !== (this.snap instanceof Ting ? this.snap : this.snap?.h)) { n.node.poke(4); sfx.tick(); } }
    this.snap = want;
    this.duck = lerp(this.duck, any && !this.rec ? 1 : any ? 1 : 0, 1 - Math.exp(-(any ? 14 : 8) * dt)); this.jawY = lerp(this.jawY, any || this.jaw > 0 ? 1 : 0, 1 - Math.exp(-10 * dt)); this.jaw = Math.max(box ? 1 : 0, this.jaw - dt * 2.4);
  }

  // ---- Skuffen ----
  list(tab: number): string[] {
    if (tab === 1) return [...store.stickers].reverse().map((w) => 'ord:' + w);
    if (tab === 2) return PYNT_IDS.map((p) => 'pynt:' + p);
    const first: FigId[] = ['elin', 'guli', 'dryp', 'pony'], own = [...store.ponies.map((_, i) => 'pony:' + i).reverse(), ...[...this.papers.keys()].map((k) => 'tegn:' + k)], rest = [...store.figs].reverse().filter((f) => !first.includes(f) && FIGS[f]);
    return [...rest.filter((f) => store.fresh.includes(f)), ...first].map((f) => 'fig:' + f).concat(own, rest.filter((f) => !store.fresh.includes(f)).map((f) => 'fig:' + f));
  }
  private bound(v: number, soft = false) { const max = Math.max(0, this.list(this.tab).length * CELL + 40 - this.w); if (!soft) return clamp(v, 0, max); return v < 0 ? v * 0.35 : v > max ? max + (v - max) * 0.35 : v; }
  private stepDrawer(dt: number) {
    this.dr = lerp(this.dr, this.open && !this.count ? 1 : 0, 1 - Math.exp(-11 * dt)); for (let i = 0; i < 3; i++) this.bump[i] = Math.max(0, this.bump[i] - dt * 3);
    const s = this.sc; if (s) { s.v = lerp(s.v, (s.lx - s.x) / Math.max(dt, 0.004), 1 - Math.exp(-16 * dt)); s.lx = s.x; return; }
    const r = this.roll[this.tab] + this.rollV * dt, b = this.bound(r); this.rollV *= Math.exp(-2.6 * dt); if (Math.abs(this.rollV) < 8) this.rollV = 0;
    this.roll[this.tab] = r === b ? r : lerp(r, b, 1 - Math.exp(-12 * dt)); if (r !== b) this.rollV *= Math.exp(-14 * dt);
  }
  /** Sidder der allerede en af de levende i rummet? Hver ven findes kun én gang. */
  private taken(ref: string) { return !/^(ord|pynt)/.test(ref) && !!this.has(ref); }
  private pull(id: number, ref: string, x: number, y: number) {
    if (this.taken(ref)) return this.here(ref);
    if (this.ting.length >= 60) { sfx.no(); return; }
    const a = this.put({ ref, x, y: y + 60, s: 1, flip: false }); this.enter_(a); a.held = true; a.node.scale = 0.5; this.hold(id, a, x, y, true); a.happy = 1.2;
    if (store.fresh.includes(a.id as FigId)) { store.fresh = store.fresh.filter((f) => f !== a.id); }
  }
  private here(ref: string) { const a = this.has(ref)!; if (a.asleep) a.asleep = false; this.do(a, 'tap:hop'); fx.sparkle(a.x, a.node.y - a.h * 0.6, '#ffd75e', 10, 200); }
  /** Et tryk i skuffen: vennen hopper selv op i billedet. */
  private tapDrawer(i: number) {
    const ref = this.list(this.tab)[i]; if (!ref) return; if (this.taken(ref)) return this.here(ref);
    const x = 20 + i * CELL + CELL / 2 - this.roll[this.tab], spot = this.free(ref), a = this.put({ ref, x, y: this.h - 20, s: 1, flip: false }); this.enter_(a); sfx.boing();
    const y = a.P?.sky ? rand(this.gy * 0.7, 190) : spot.y; a.hx = spot.x; a.hy = y; a.held = true;
    const o = { p: 0 }, x0 = a.x, y0 = a.y; void this.tween(o, { p: 1 }, 0.55, ease.inOut).then(() => { a.held = false; a.x = spot.x; a.y = y; a.lift = 0; this.land(a); this.keep(); });
    a.node.update = () => { if (o.p >= 1) { a.node.update = undefined; return; } a.x = lerp(x0, spot.x, o.p); a.y = lerp(y0, y, o.p); a.lift = Math.sin(o.p * Math.PI) * 170; };
  }
  private drawDrawer(g: G) {
    const top = this.drawerY(), { w } = this; if (this.duck > 0.98 || top > this.h) return;
    g.save(); g.translate(0, top);
    TABS.forEach((t, i) => {
      const on = this.tab === i && this.dr > 0.3, up = this.bump[i] * 8 + (on ? 6 : 0); g.save(); g.translate(26 + i * 150 + 71, TAB - up);
      sprite(g, `fane${i}${on}`, 170, 180, (q) => { shadow(q, 0, 0, 78, 0.16); clay(q, box(-71, -58, 142, 134, 26), on ? t.c : dark(t.c, 0.08), -58, 76, 6); q.save(); q.translate(0, -1); if (i === 0) { q.beginPath(); q.rect(-70, -62, 140, 68); q.clip(); q.translate(-22, 8); mini(q, 'fig:guli', 52); q.translate(44, 0); mini(q, 'fig:elin', 60); } else if (i === 1) { q.translate(-22, -28); q.rotate(-0.15); q.scale(0.46, 0.46); sticker(q, 'hjerte'); q.rotate(0.3); q.translate(100, 6); sticker(q, 'stjerne'); } else { q.translate(-20, 6); mini(q, 'pynt:trae', 56); q.translate(42, 0); mini(q, 'pynt:telt', 48); } q.restore(); });
      g.restore();
    });
    g.save(); g.translate(w - 88, TAB); sprite(g, 'fold', 170, 180, (q) => { shadow(q, 0, 0, 78, 0.16); clay(q, box(-66, -54, 132, 134, 26), '#e2b483', -54, 80, 6); }); g.translate(0, -28); g.scale(1, this.open ? 1 : -1); line(g, '#fffaf0', 11, (q) => { q.moveTo(-20, -8); q.lineTo(0, 11); q.lineTo(20, -8); }); g.restore();
    if (this.dr > 0.02) {
      g.translate(0, TAB); const t = TABS[this.tab];
      sprite2(g, 'skuffe' + this.tab, w, DH + 40, (q) => { clay(q, box(-20, 0, w + 40, DH + 80, 30), t.c, 0, DH + 60, 8); fill(q, box(12, 14, w - 24, DH + 60, 24), t.d); const s = q.createLinearGradient(0, 14, 0, 44); s.addColorStop(0, 'rgba(90,60,90,.16)'); s.addColorStop(1, 'rgba(90,60,90,0)'); q.fillStyle = s; q.fill(box(12, 14, w - 24, 60, 24)); });
      g.save(); g.beginPath(); g.rect(12, 6, w - 24, DH + 40); g.clip();
      const l = this.list(this.tab), r = this.roll[this.tab], i0 = Math.max(0, Math.floor((r - 20) / CELL)), i1 = Math.min(l.length, Math.ceil((r + w) / CELL));
      for (let i = i0; i < i1; i++) {
        const ref = l[i], x = 20 + i * CELL + CELL / 2 - r, gone = this.taken(ref), press = this.sc && !this.sc.mode && this.sc.i === i ? 1.1 : 1; g.save(); g.translate(x, DH - 16); g.scale(press, press);
        fill(g, oval(0, -2, 42, 8), 'rgba(90,60,90,.13)'); if (gone) g.globalAlpha = 0.22;
        if (this.tab === 1) { g.translate(0, -54); g.rotate(((i * 37) % 7 - 3) * 0.03); g.scale(0.84, 0.84); sticker(g, l[i].slice(4) as WordId); } else mini(g, ref, 106, this.papers);
        if (!gone && this.tab === 0 && store.fresh.includes(ref.slice(4) as FigId)) { g.save(); g.translate(40, -96); const p = 1 + Math.sin(this.t * 5) * 0.12; g.scale(p, p); g.beginPath(); starPath(g, 19); g.fillStyle = '#ffcb3a'; g.fill(); line(g, '#fffaf0', 3.5, (q) => starPath(q, 19)); g.restore(); }
        g.restore();
      }
      g.restore();
    }
    g.restore();
  }
  /** Kassen, der spiser det, man ikke vil have mere. Tingene kommer tilbage i skuffen. */
  private drawBox(g: G) {
    if (this.jawY < 0.02) return; const o = clamp(this.jaw), y = this.h - 8 + (1 - this.jawY) * 190; g.save(); g.translate(this.w - 104, y); g.scale(1 + o * 0.06, 1 + o * 0.06);
    sprite(g, 'mund', 230, 260, (q) => { shadow(q, 0, 6, 104, 0.25); clay(q, box(-88, -86, 176, 100, 24), '#e2a15f', -86, 14, 8); });
    const gap = 10 + o * 40; g.save(); fill(g, path((p) => { p.moveTo(-76, -78); p.quadraticCurveTo(0, -66 + o * 10, 76, -78); p.lineTo(76, -84 - gap); p.quadraticCurveTo(0, -84 - gap * 1.25, -76, -84 - gap); p.closePath(); }), '#7a3049'); g.restore();
    g.save(); g.beginPath(); g.rect(-76, -84 - gap, 152, gap + 16); g.clip(); fill(g, oval(0, -66, 40, 18), '#ff7f8f'); g.restore();
    g.save(); g.translate(0, -84 - gap); g.rotate(-o * 0.06); sprite(g, 'laag', 230, 130, (q) => { clay(q, path((p) => { p.moveTo(-90, 6); p.quadraticCurveTo(-90, -44, -58, -46); p.lineTo(58, -46); p.quadraticCurveTo(90, -44, 90, 6); p.quadraticCurveTo(0, 16, -90, 6); }), '#f0b877', -46, 12, 6); for (let i = -3; i <= 3; i++) fill(q, path((p) => { p.moveTo(i * 22 - 8, 7); p.lineTo(i * 22 + 8, 7); p.lineTo(i * 22, 19); p.closePath(); }), '#fffaf0'); });
    eyes(g, 0, -22, 64, 12, { look: this.finger ? { x: clamp((this.finger.x - this.w + 104) / 200, -1, 1), y: clamp((this.finger.y - this.h + 180) / 200, -1, 1) } : undefined, blink: blinkAt(this.t, 3), happy: this.jaw > 1 }, true); g.restore(); cheeks(g, 0, -44, 124, 17); g.restore();
  }

  // ---- Livet i rummet ----
  update(dt: number) {
    this.turn++; this.pressed = lerp(this.pressed, dt, 0.04);
    if (this.kino) { this.kino.step(dt); this.stepSky(dt); return; }
    this.stepGrips(dt); this.stepDrawer(dt); this.stepSky(dt);
    if ((this.saveT -= dt) < 0 && this.saveT > -dt * 2) this.persist();
    this.band(dt); this.ambient(dt);
    if ((this.scan -= dt) < 0) { this.scan = 0.5; if (!this.count) this.look_(); }
    for (const a of [...this.ting]) this.live_(a, dt);
    for (const a of this.ting) if (!a.on) this.pose(a); for (const a of this.ting) if (a.on) this.pose(a);
    for (const s of this.sprout) s.t += dt; if (this.sprout.length && this.sprout[0].t > 26) this.sprout.shift();
    this.stepTools(dt); this.stepRec(dt); this.stepUi(dt);
  }
  private stepSky(dt: number) {
    const e = (v: number, to: number, s: number) => clamp(v + Math.sign(to - v) * Math.min(Math.abs(to - v), dt * s)); this.night = e(this.night, this.time === 'nat' ? 1 : 0, 1.3); this.sne = e(this.sne, this.weather === 'sne' ? 1 : 0, this.weather === 'sne' ? 0.13 : 0.3); this.bow = e(this.bow, this.weather === 'regnbue' ? 1 : 0, 0.7);
    this.ice.r = clamp(this.ice.r + (this.ice.on ? 0.8 : -0.7) * dt);
  }
  private stepUi(dt: number) {
    const hide = !!this.rec || !!this.count; for (const n of this.ui) { const keep = !hide || /moon|snow|rainbow/.test(n.tag); n.alpha = lerp(n.alpha, keep ? 1 : 0, 1 - Math.exp(-10 * dt)); n.enabled = keep && !this.count; }
    this.recBtn.enabled = !this.count; this.recBtn.scale = this.rec ? 1.12 : 1.12 * (this.asked && this.idle < 30 ? 1 + Math.sin(this.t * 4) * 0.05 : 1);
    // Tomt rum: hånden viser, hvordan man trækker en ven ind. Senere en venlig invitation til at lave film.
    if (!this.ting.length && this.idle > 5 && this.ghost < 0 && this.open && !this.modal.length) { this.ghost = 0; this.idle = 0; } if (this.ghost >= 0) { this.ghost += dt / 2.2; if (this.ghost > 1 || this.grips.size) this.ghost = -1; }
    if (!this.asked && !this.posters.length && this.t > 40 && this.idle > 7 && this.ting.filter((a) => a.alive).length > 1 && !this.modal.length && !this.rec) { this.asked = true; void say('leg.film'); }
  }
  /** Stedets egne små lyde, langt væk og sjældent. Aldrig under en optagelse. */
  private hum = 5;
  private ambient(dt: number) {
    if ((this.hum -= dt) > 0 || this.rec || this.count || speaking) return; this.hum = rand(13, 6); const n = this.time === 'nat', e = this.env, v = 0.045;
    if (n && e !== 'by' && Math.random() < 0.5) { for (let i = 0; i < 6; i++) tone(4300, { dur: 0.03, vol: v * 0.7, at: i * 0.055 }); return; }
    if (e === 'gaard' || e === 'skov') { const f = rand(2900, 2100); for (let i = 0; i < 3 + Math.floor(rand(3)); i++) tone(f * rand(1.15, 0.9), { to: f * rand(1.4, 1.05), dur: 0.09, vol: v, at: i * 0.13 }); }
    else if (e === 'is') { hiss(500, { to: 900, dur: 2.2, vol: v * 0.9, q: 2 }); bell(1568, v * 0.6, 0.6); bell(2093, v * 0.5, 0.85); }
    else if (e === 'slot') [0, 4, 7, 12, 7].forEach((k, i) => bell(1046 * 2 ** (k / 12), v * 0.7, i * 0.24, 0.8)); else hiss(260, { to: 420, dur: 1.8, vol: v * 1.4, q: 1.2 });
  }
  /** Musikken fra ghettoblasteren: én takt ad gangen, og alle danser. */
  private band(dt: number) {
    const m = this.ting.find((a) => a.is('musik') && a.lit); if (!m) return;
    if ((this.beatT -= dt) <= 0) {
      this.beatT += 1.92; const c = [0, 5, 7, 3][this.bar++ % 4], f = (n: number) => 261.63 * 2 ** ((n + c) / 12);
      for (let i = 0; i < 8; i++) { const at = i * 0.24; if (i % 2 === 0) tone(110, { to: 48, dur: 0.14, vol: 0.4, at }); else hiss(5200, { dur: 0.05, vol: 0.13, at }); if (i % 4 === 2) hiss(1800, { dur: 0.12, vol: 0.22, at }); tone(f([-12, -12, 0, -12, -5, -12, 0, -5][i]), { type: 'triangle', dur: 0.2, vol: 0.2, at }); }
      const mel = [[12, 0], [16, 0.24], [19, 0.48], [16, 0.96], [24, 1.2], [19, 1.44]]; for (const [n, at] of mel) bell(f(n - 5), 0.13, at, 0.4);
    }
    for (const a of this.ting) if (a.alive && !a.held && !a.fall && (!a.act || (a.act === 'dans' && a.at > 1.9))) { a.asleep = false; a.route = a.tour ? a.route : []; this.anim(a, 'dans'); if (a.act === 'dans') a.at = 0; }
  }
  private live_(a: Ting, dt: number) {
    a.calm += dt; a.happy -= dt; a.yum -= dt; a.mateT -= dt; a.live && a.live.age++;
    a.wobV += (-a.wob * 60 - a.wobV * (a.is('gynge') ? 0.7 : 5)) * dt; a.wob = clamp(a.wob + a.wobV * dt, -1.4, 1.4);
    if (a.onT > 0 && (a.onT -= dt) <= 0) a.lit = false;
    if (a.act) { a.at += dt; if (a.at >= a.ad) a.act = ''; }
    const eatNear = this.snap === a || a.yum > 0; a.open = lerp(a.open, a.yum > 0 ? 0.35 + Math.abs(Math.sin(this.t * 15)) * 0.5 : eatNear ? 1 : a.glow > 0 ? 0.45 : a.act === 'dans' || a.act === 'salto' ? 0.4 : 0, 1 - Math.exp(-14 * dt)); a.glow = Math.max(0, a.glow - dt * 3);
    if (a.is('sky') && a.lit && Math.random() < 0.7) { const s = a.node.scale; fx.emit({ x: a.x + rand(80, -80) * s, y: a.y - 10, vy: 260, g: 500, life: 1, kind: 'drop', size: 14, color: '#6cc4ef', drag: 1 }); }
    if (a.held) return;
    if (a.on) { a.x = a.node.x; a.y = a.node.y; if (a.on.is('trampolin') && !a.on.held && !a.asleep) { a.happy = 1; const p = (this.t * 1.15 + a.slot * 0.5) % 1; a.lift = Math.sin(p * Math.PI) * 95; if (p < dt * 1.3) { a.on.node.poke(2); if (this.selT > 0) sfx.tick(); } } else a.lift = 0; return; }
    // Fald
    if (a.fall) {
      const soft = a.fall !== 'plop'; a.vy = soft ? lerp(a.vy, a.fall === 'boble' ? 120 : 165, 1 - Math.exp(-3 * dt)) : a.vy + 1900 * dt; a.y += a.vy * dt; if (soft) { a.x = clamp(a.hx + Math.sin(this.t * 1.7 + a.seed) * 16, 20, this.w - 20); a.rot = Math.sin(this.t * 1.7 + a.seed) * 0.08; }
      if (a.y >= a.to) { const hard = !soft && a.vy > 420; a.y = a.to; a.hx = a.x; a.hy = a.y; const f = a.fall; a.fall = ''; a.rot = 0; if (hard) a.vl = a.vy * 0.28; if (f === 'boble' || (f === 'skaerm' && a.folk)) this.do(a, 'pop'); this.land(a); this.keep(); }
      return;
    }
    a.rot = lerp(a.rot, 0, 1 - Math.exp(-9 * dt));
    // Tyngdekraft for det, der er løftet eller hopper
    if (a.lift > 0 || a.vl > 0) { a.vl -= 1900 * dt; a.lift += a.vl * dt; if (a.lift <= 0) { a.lift = 0; const b = a.is('bold') ? 0.72 : 0.22; if (-a.vl > 170) { a.vl *= -b; a.node.poke(a.is('bold') ? 5 : 4); if (a.is('bold')) tone(180, { to: 120, dur: 0.07, vol: 0.25 }); } else a.vl = 0; } }
    if (a.is('bold')) {
      a.x += a.vx * dt; a.spin += (a.vx / 40) * dt; a.vx *= Math.exp(-(a.lift > 1 ? 0.2 : 1.1) * dt); if (a.x < 40 || a.x > this.w - 40) { a.x = clamp(a.x, 40, this.w - 40); a.vx *= -0.8; sfx.tick(); } if (Math.abs(a.vx) < 6) a.vx = 0; else { a.hx = a.x; this.keep(); }
      if (Math.abs(a.vx) > 90 && a.lift < 60) { const o = this.near(a, 74, (b) => b.alive && !b.on && !b.busy); if (o && Math.sign(o.x - a.x) === Math.sign(a.vx)) { this.do(o, 'hop'); this.do(a, 'spark:' + Math.round(-Math.sign(a.vx) * Math.min(420, Math.abs(a.vx) + 120))); } }
      return;
    }
    // Rute: en tur, en flyvetur eller et par skridt
    const to = a.route[0];
    if (to) {
      const d = dist(a.x, a.y, to.x, to.y), sp = Math.min(a.pace, 60 + d * 5) * (a.tour ? 1 : this.depth(a.y)), st = sp * dt; if (d <= st + 1.5) { a.x = to.x; a.y = to.y; a.route.shift(); if (!a.route.length) { a.flip = a.tour || a.pony ? a.back : a.flip; a.tour = false; a.hx = a.x; a.hy = a.y; if (a.fly && !this.aloft(a.x, a.y)) { a.fly = false; this.do(a, 'land'); } } }
      else { const vx = ((to.x - a.x) / d) * st; a.x += vx; a.y += ((to.y - a.y) / d) * st; if ((a.pony || a.is('tog', 'bus')) && Math.abs(vx) > 0.2 * st) a.flip = vx < 0; if (a.tour && a.fly) a.rot = lerp(a.rot, clamp((vx / st) * 0.28, -0.4, 0.4), 1 - Math.exp(-5 * dt)); }
      if (a.tour && a.alive) { a.fly = this.aloft(a.x, a.y); a.happy = 1; if (!a.fly && (a.rest -= dt) < 0) { a.rest = 0.62; this.do(a, 'trin'); } if (a.fly && Math.random() < 0.4) fx.emit({ x: a.x, y: a.node.y - 60, vx: rand(30, -30), vy: 30, g: 60, life: 0.8, kind: 'star', size: rand(15, 8), color: pick(['#ffe27a', '#ffb3d9', '#c9b8ff']) }); }
      if (a.is('tog') && Math.random() < 0.2) fx.puff(a.x, a.node.y - 100, '#ffffff', 1);
      a.walk = lerp(a.walk, a.alive && !a.fly ? 1 : 0, 1 - Math.exp(-12 * dt)); return;
    }
    a.walk = lerp(a.walk, 0, 1 - Math.exp(-12 * dt));
    if (a.fly) a.lift = Math.sin(this.t * 1.9 + a.seed) * 9; else if (a.P?.sky || (a.kind === 'ord' && a.y < this.gy - 4)) a.lift = Math.sin(this.t * 1.1 + a.seed) * 4;
    if (!a.alive || this.rec || this.count || this.modal.length) return;
    // Egne idéer: vinke til naboen, gå et par skridt, sove om natten
    if (this.time === 'nat' && a.calm > 9 + (a.seed % 7) * 2 && !a.asleep && !a.act && !a.fly && !a.water && a.seed % 4 !== 0) { a.asleep = true; return; }
    if (a.asleep || a.act || this.sel === a) return;
    if ((a.wait -= dt) < 0) {
      a.wait = rand(15, 6); const b = this.near(a, 210, (o) => o.alive && !o.busy), r = Math.random();
      if (b && r < 0.4) this.greet(a, b);
      else if (r < 0.75 && !a.water && !a.load.some(Boolean)) { a.back = a.flip; a.pace = a.fly ? 40 : 62; const d = rand(80, 40) * (Math.random() < 0.5 ? -1 : 1), l = a.y < this.gy - 4 ? this.ledge(a.x, a.y, 5) : undefined, x = l ? clamp(a.hx + d, l.x0 + 6, l.x1 - 6) : clamp(a.hx + d, 70, this.w - 70), y = l ? a.hy : a.fly ? clamp(a.hy + rand(24, -24), 130, this.gy - 20) : clamp(a.hy + rand(14, -14), this.gy + 14, this.h - 16); if (!this.wet(x, y)) a.route = [{ x, y }, { x: x + rand(6, -6), y }, { x: a.hx, y: a.hy }]; }
      else this.anim(a, r < 0.88 ? 'vink' : 'hop');
    }
  }
  /** Fører tingens tilstand over på dens node. */
  pose(a: Ting) {
    const n = a.node, k = this.depth(a.y) * a.s; let sc = k;
    if (a.on) { const p = this.seat(a.on, a.slot), sk = a.on.slots[a.slot]?.k; sc = a.on.node.scale * a.s * this.fit(a); n.x = p.x; n.y = p.y - a.lift; n.rot = p.rot * 0.7 + (sk === 'snor' ? Math.sin(this.t * 1.5) * 0.08 : 0); if (sk === 'hoved') { n.y += 26 * sc; } n.z = a.on.node.z + 0.1 + a.slot * 0.01; }
    else { n.x = a.x; n.y = a.y - a.lift; n.rot = a.rot; n.z = a.held ? 600 + a.y * 0.01 : a.P?.flat ? a.y * 0.001 : a.y * 0.5; }
    const p = a.act ? a.at / a.ad : 0;
    if (a.act === 'hop') n.y -= Math.abs(Math.sin(p * TAU)) * 62 * k * (1 - p * 0.35); else if (a.act === 'snur' || a.act === 'salto') { n.y -= Math.sin(p * Math.PI) * 74 * k; if (a.act === 'salto') n.rot += ease.inOut(p) * TAU * (a.flip ? -1 : 1); }
    else if (a.act === 'dans') { const q = Math.sin(a.at * 6.545 * 2); n.rot += q * 0.1; n.y -= Math.abs(q) * 13 * k; } else if (a.act === 'vink') n.rot += Math.sin(p * TAU * 1.5) * 0.09; else if (a.act === 'gys') { n.x += Math.sin(p * 60) * 6; n.y -= Math.sin(p * Math.PI) * 36 * k; } else if (a.act === 'vip') n.rot += Math.sin(p * TAU * 2) * 0.16 * (1 - p);
    if (a.alive && a.walk > 0.3 && !a.pony) n.rot += Math.sin(this.t * 10) * 0.045;
    if (a.kind === 'tegn' && !a.act) { n.rot += Math.sin(this.t * 1.7 + a.seed) * 0.025; }
    n.scale = this.t < 0.02 ? sc : lerp(n.scale, sc * (a.held && !a.on ? 1.08 : 1), 0.35); n.hitW = Math.max(60, a.w); n.hitH = a.h; n.hitY = -a.h / 2;
  }
  /** Tegner en ting. Levende figurer fra deres eget lærred; de mest aktive først i køen til at blive fornyet. */
  private paint(g: G, a: Ting) {
    const n = a.node, k = n.scale, up = a.y - n.y, rides = !!a.on, sit = !!a.on && a.on.slots[a.slot]?.k !== 'hoved' && !a.on.is('trampolin', 'kasse');
    const air = a.fly || !!a.fall || up > 5 || a.held;
    if (!rides && !a.fly && !a.fall && up > 5 && a.y > this.gy - 4) { g.save(); g.rotate(-n.rot); g.translate(0, up / k); shadow(g, 0, 0, a.w * 0.5, 0.24 * clamp(1.15 - up / 260, 0.35, 1)); g.restore(); }
    if (a.fall === 'skaerm' && !a.folk) { g.save(); g.translate(0, -a.h * 0.86); g.scale(1.05, 1.05); parachute(g, this.t); g.restore(); }
    g.save(); let sx = a.flip ? -1 : 1; if (a.act === 'snur') sx *= Math.cos((a.at / a.ad) * TAU) || 0.01; if (a.act === 'smelt') { const m = Math.sin((a.at / a.ad) * Math.PI); g.scale(1 + m * 0.22, 1 - m * 0.26); } g.scale(sx, 1);
    const zoom = a.s > 1.25 ? 2 : 1, o: Look = { t: a.is('bold') ? a.spin : this.t + a.seed, on: a.lit, zoom, sne: a.P ? Math.round(this.sne * 3) / 3 : 0, nat: this.time === 'nat', wob: a.wob };
    if (a.live) {
      const q = quality * Math.max(0.75, Math.ceil(k * 1.6) / 2);
      if (a.live.age > 900 || this.due.has(a)) a.live.paint(q, (m) => { const l = this.life(a, sit, air, rides); if (l.sit && !sit && a.id !== 'dryp') m.translate(0, -41); a.body(m, l, o); weathered(m, q, this.sne * (a.held ? 0 : clamp(a.calm / 4)), this.time === 'nat'); });
      if (a.water) this.swim(g, a); a.live.show(g); if (a.water) this.swim(g, a, true);
    } else {
      if (a.kind === 'tegn' && a.water) { g.translate(0, a.h * 0.26 + Math.sin(this.t * 2 + a.seed) * 3); g.beginPath(); g.rect(-200, -400, 400, 400 - a.h * 0.26); g.clip(); } a.body(g, { t: this.t }, o);
      if (a.lit && a.kind === 'ord' && a.is('baal', 'lanterne')) for (const [x, y, s] of a.is('baal') ? [[-19, 14, 1.35], [20, 14, 1.4], [0, 18, 2]] : [[0, 12, 0.9]]) { g.save(); g.translate(x, y); flame(g, this.t + x, s); g.restore(); }
    }
    g.restore();
    if (a.fall === 'boble') { g.save(); g.translate(0, -a.h * 0.5); bubble(g, a.h * 0.72, this.t); g.restore(); }
    if (a.asleep) for (let i = 0; i < 3; i++) { const p = (this.t * 0.35 + i / 3 + a.seed) % 1; g.save(); g.globalAlpha *= Math.sin(p * Math.PI); g.translate(a.w * 0.3 + p * 34, -a.h * 0.92 - p * 60); g.scale(0.5 + p * 0.5, 0.5 + p * 0.5); line(g, '#fffaf0', 7, (q) => { q.moveTo(-10, -12); q.lineTo(10, -12); q.lineTo(-10, 12); q.lineTo(10, 12); }); g.restore(); }
    if (this.snap && !(this.snap instanceof Ting) && this.snap.h === a) { const s = a.slots[this.snap.i]; g.save(); g.globalAlpha *= 0.5 + Math.sin(this.t * 9) * 0.2; g.translate(s.x * (a.flip ? -1 : 1), s.y); g.beginPath(); starPath(g, 26); g.fillStyle = '#fff3b0'; g.fill(); g.restore(); }
  }
  private life(a: Ting, sit: boolean, air: boolean, rides: boolean): Life {
    const f = this.finger, m = a.mateT > 0 ? a.mate : null, fresh = f && this.t - f.t < 2.6; let lx = Math.sin(this.t * 0.5 + a.seed) * 0.5, ly = 0.1; const ey = a.node.y - a.h * a.node.scale * 0.7;
    if (fresh) { lx = (f.x - a.node.x) / 170; ly = (f.y - ey) / 170; } else if (m) { lx = (m.node.x - a.node.x) / 80; ly = (m.node.y - m.h * m.node.scale * 0.7 - ey) / 120; }
    lx = clamp(lx * (a.flip ? -1 : 1), -1, 1); ly = clamp(ly, -1, 1); a.look.x = lerp(a.look.x, lx, 0.35); a.look.y = lerp(a.look.y, ly, 0.35);
    // Folk uden vinger får en ballon i hånden, når de er 'air'. Løftes de blot, dingler benene i stedet, som når de sidder.
    const dangle = air && a.folk && !a.wings && !a.fall;
    return (a.last = { t: this.t + a.seed * 0.73, seed: a.seed, look: a.look, happy: a.happy > 0, open: a.open, walk: a.walk > 0.05 ? a.walk : a.act === 'dans' ? 0.6 : 0, air: air && !rides && !dangle, sit: sit || dangle, water: a.water, asleep: a.asleep });
  }
  /** I vandet. Figurerne tegner selv vandlinjen; dyr og ponyer, der ikke kan svømme, får en badering om maven. */
  private swim(g: G, a: Ting, front = false) {
    if (a.folk) return; if (!front) g.translate(0, 40 + Math.sin(this.t * 2 + a.seed) * 2.5); if (a.swims) return;
    const r = a.pony ? 92 : 72, x = a.pony ? -8 : 0, c = [PAL.red, PAL.yellow, PAL.green, PAL.purple, PAL.orange][a.seed % 5], k = front ? 0 : Math.PI;
    g.save(); g.translate(x, -46); sprite(g, `ring${r}${c}${front}`, r * 3, r * 1.6, (q) => { const e = (w: number, col: string, d = 0) => { q.strokeStyle = col; q.lineWidth = w; q.lineCap = 'butt'; q.beginPath(); q.ellipse(0, d, r, r * 0.24, 0, k, k + Math.PI); q.stroke(); }; e(30, dark(c, 0.16), 3); e(25, c); for (let i = 0; i < 3; i++) { const m = k + ((i + 0.5) / 3) * Math.PI; q.strokeStyle = '#fffaf0'; q.lineWidth = 25; q.beginPath(); q.ellipse(0, 0, r, r * 0.24, 0, m - 0.17, m + 0.17); q.stroke(); } q.lineCap = 'round'; q.strokeStyle = 'rgba(255,255,255,.4)'; q.lineWidth = 6; q.beginPath(); q.ellipse(-1, -7, r, r * 0.24, 0, k + 0.25, k + Math.PI - 0.25); q.stroke(); }); g.restore();
  }
  private due = new Set<Ting>(); private pressed = 0.016;
  /** Højst fire figurer fornyes pr. billede (tre, hvis iPad'en er presset): de aktive først, så de ældste. */
  private queue() {
    this.due.clear(); const f = this.finger, hot = (a: Ting) => (a.held || a.act || a.yum > 0 || a.walk > 0.1 || this.snap === a ? 3 : f && this.t - f.t < 0.6 && dist(f.x, f.y, a.x, a.node.y - 80) < 220 ? 2 : 0) + a.live!.age / 3;
    for (const a of this.ting.filter((o) => o.live).sort((p, q) => hot(q) - hot(p)).slice(0, this.pressed > 0.024 ? 3 : 4)) this.due.add(a);
  }

  // ---- Tegning ----
  drawBack(g: G) {
    const { w, h, t, view } = this; this.queue();
    if (this.night < 1) sprite2(g, 'env' + view + 'dag', w, h, (q) => envBack(q, view, w, h, 'dag'));
    if (this.night > 0) { g.save(); g.globalAlpha *= this.night; sprite2(g, 'env' + view + 'nat', w, h, (q) => envBack(q, view, w, h, 'nat')); g.restore(); }
    if (this.bow > 0) { g.save(); g.globalAlpha *= 0.55 * this.bow; g.beginPath(); g.rect(0, 0, w, this.gy + 4); g.clip(); const e = Math.PI + Math.PI * ease.inOut(this.bow); ['#ff6258', '#ff9a3d', '#ffcb3a', '#4fbf63', '#3f9cf0', '#9b6bdf'].forEach((c, i) => line(g, c, 15, (q) => q.arc(w * 0.5, this.gy + 60, 400 - i * 14, Math.PI, e))); g.restore(); }
    if (this.sne > 0 && view !== 'is') { g.save(); g.globalAlpha *= clamp(this.sne * 1.3); sprite2(g, 'sne' + view + (this.night > 0.5), w, h, (q) => this.snowfield(q)); g.restore(); }
    envLife(g, view, w, h, t, this.time);
    const c = this.ice; if (c.r > 0 && c.m) { g.save(); g.beginPath(); g.arc(c.x, c.y, ease.out(c.r) * w, 0, TAU); g.clip(); g.globalAlpha *= 0.86; g.imageSmoothingEnabled = true; g.drawImage(c.m, 0, 0, w, h); g.restore(); }
    for (const s of this.sprout) if (s.t > 0) { const k = ease.elastic(clamp(s.t / 0.8)) * clamp((26 - s.t) / 1.2) * s.s * this.depth(s.y); g.save(); g.translate(s.x, s.y); g.rotate(Math.sin(t * 1.6 + s.x) * 0.07); flower(g, s.k, s.c, k); g.restore(); }
  }
  /** Sne på jorden: et tyndt lag, bløde driver og en vold helt fremme. Aldrig på vandet. */
  private snowfield(g: G) {
    const { w, h, gy } = this, r = seeded(9), c = this.time === 'nat' ? '#b9bfe8' : '#ffffff', wash = g.createLinearGradient(0, gy, 0, h); wash.addColorStop(0, 'rgba(244,250,255,0)'); wash.addColorStop(0.12, 'rgba(244,250,255,.30)'); wash.addColorStop(1, 'rgba(244,250,255,.38)'); g.fillStyle = wash; g.globalAlpha = this.time === 'nat' ? 0.5 : 1; g.fillRect(0, gy, w, h - gy); g.globalAlpha = 1;
    const spots = Array.from({ length: 70 }, () => ({ x: r() * w, y: gy + 34 + r() * (h - gy - 40), k: 0.6 + r() * 1.1, n: 1 + Math.floor(r() * 3), a: r() })).sort((a, b) => a.y - b.y), rgb = this.time === 'nat' ? '188,196,236' : '255,255,255';
    for (const s of spots) {
      const k = s.k * this.depth(s.y); if ([[0, 0], [-100, 0], [100, 0], [0, 26], [0, -26]].some(([x, y]) => isWater(this.view, s.x + x * k, s.y + y * k, w, h))) continue;
      for (let i = 0; i < s.n; i++) { g.save(); g.translate(s.x + (i - (s.n - 1) / 2) * 54 * k, s.y + (i % 2 ? -7 : 3) * k); g.scale(1, 0.3); const R = (58 + s.a * 34 - i * 8) * k, q = g.createRadialGradient(0, 0, 0, 0, -R * 0.1, R); q.addColorStop(0, `rgba(${rgb},.95)`); q.addColorStop(0.55, `rgba(${rgb},.86)`); q.addColorStop(0.8, `rgba(${rgb},.4)`); q.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = q; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill(); g.restore(); }
    }
    const v = path((q) => { q.moveTo(-20, h + 40); for (let x = -20; x <= w + 60; x += 60) q.quadraticCurveTo(x + 30, h - 30 - Math.sin(x * 0.013) * 14 - Math.sin(x * 0.031) * 8, x + 60, h - 12 - Math.sin((x + 60) * 0.013) * 14); q.lineTo(w + 120, h + 40); q.closePath(); }); lump(g, v, c, h - 50, h + 30, 6);
  }
  drawFront(g: G) { if (!this.kino) this.hud(g); }
  /** Det forreste af scenen: forgrund og sne. */
  front(g: G) {
    const { w, h, t } = this; envFront(g, this.view, w, h, t, this.time);
    if (this.weather === 'sne' || this.sne > 0.05) { g.fillStyle = 'rgba(255,255,255,.92)'; g.beginPath(); const n = Math.round(80 * (this.weather === 'sne' ? clamp(this.sne * 3 + 0.3) : this.sne)); for (let i = 0; i < n; i++) { const f = this.flakes[i], y = ((f.y * h + t * 62 * f.v) % (h + 20)) - 10, x = (((f.x * w + Math.sin(t * 0.9 + f.p) * 30 + t * 9) % (w + 20)) + w + 20) % (w + 20) - 10; g.moveTo(x + f.r, y); g.arc(x, y, f.r, 0, TAU); } g.fill(); }
  }
  private hud(g: G) {
    const { w, h } = this;
    if (this.ghost >= 0) { const p = this.ghost, k = ease.inOut(clamp((p - 0.2) / 0.5)), a = clamp(Math.min(p * 6, (1 - p) * 6)); g.save(); g.globalAlpha = a; const x = lerp(20 + CELL / 2, w * 0.42, k), y = lerp(h - 90, h * 0.62, k); if (p > 0.16) { g.save(); g.translate(x, y + 40); mini(g, this.list(this.tab)[0], 130, this.papers); g.restore(); } g.translate(x + 6, y); sprite(g, 'hand', 200, 260, hand); g.restore(); }
    if (this.count) this.drawCount(g);
    if (this.rec) {
      const p = this.rec.t / 60; g.save(); g.globalAlpha = 0.75 + Math.sin(this.t * 4) * 0.2; g.strokeStyle = PAL.red; g.lineWidth = 12; g.beginPath(); g.roundRect(6, 6, w - 12, h - 12, 26); g.stroke(); g.globalAlpha = 1;
      fill(g, box(26, 12, w - 52, 16, 8), 'rgba(46,31,71,.28)'); clay(g, box(26, 12, Math.max(16, (w - 52) * p), 16, 8), PAL.red, 12, 28, 3); g.translate(26 + Math.max(16, (w - 52) * p), 20); g.rotate(this.t * 2); g.beginPath(); starPath(g, 19); g.fillStyle = '#ffcb3a'; g.fill(); line(g, '#fffaf0', 3, (q) => starPath(q, 19)); g.restore();
    }
  }

  // ---- "Begynd på en frisk" ----
  /** Et lille billede af et rum med det, der står i det. */
  private snapshot(env: Env, time: Room['time'], items: Placed[], W: number, H: number) {
    const c = document.createElement('canvas'), q = quality; c.width = W * q; c.height = H * q; const g = c.getContext('2d')!, k = Math.max(W / this.w, H / this.h); g.scale(q, q); g.translate((W - this.w * k) / 2, H - this.h * k); g.scale(k, k);
    g.save(); envBack(g, env, this.w, this.h, time); g.restore(); g.save(); envLife(g, env, this.w, this.h, 1, time); g.restore(); const gy = this.h * ENV_GROUND[env];
    for (const p of [...items].sort((a, b) => a.y - b.y)) { if (!Ting.ok(p.ref)) continue; const a = new Ting(p.ref, this.papers); if (a.kind === 'tegn' && !a.paper) continue; const s = p.s * lerp(0.7, 1.06, clamp((p.y - gy) / (this.h - gy))); g.save(); g.translate(p.x, p.y); g.scale(p.flip ? -s : s, s); try { a.body(g, { t: 1, seed: a.seed }, { t: 1, on: false, zoom: 1, sne: 0, nat: time === 'nat', wob: 0 }); } finally { g.restore(); } }
    return c;
  }
  private veil(close?: () => void) {
    const n = this.add((g) => fill(g, path((p) => p.rect(-9, -9, this.w + 18, this.h + 18)), 'rgba(46,31,71,.5)'), { x: 0, y: 0, z: 1400, alpha: 0, hitW: 9999, hitH: 9999, tag: '' }); void this.tween(n, { alpha: 1 }, 0.25); n.onDown = () => {}; if (close) n.onTap = close; this.modal.push(n); this.select(null); return n;
  }
  private closeModal() { const m = this.modal; this.modal = []; for (const n of m) { n.enabled = false; void this.tween(n, { alpha: 0 }, 0.18).then(() => (n.dead = true)); } }
  private card(c: () => HTMLCanvasElement | null, W: number, H: number, x: number, y: number, tag: string, f: () => void, badge?: (g: G) => void, i = 0) {
    const n = this.add((g) => {
      sprite(g, `kort${W}`, W + 60, H + 60, (q) => { q.shadowColor = 'rgba(30,18,50,.45)'; q.shadowBlur = 18; q.shadowOffsetY = 8; fill(q, box(-W / 2 - 12, -H / 2 - 12, W + 24, H + 24, 28), '#fffaf0'); });
      const im = c(); g.save(); g.beginPath(); g.roundRect(-W / 2, -H / 2, W, H, 18); g.clip(); if (im) g.drawImage(im, -W / 2, -H / 2, W, H); else { g.fillStyle = '#d9cfee'; g.fillRect(-W / 2, -H / 2, W, H); } g.restore(); badge?.(g);
    }, { x, y, z: 1450 + i, scale: 0, hitW: W + 20, hitH: H + 20, tag });
    n.onDown = () => sfx.tap(); n.onTap = f; void this.tween(n, { scale: 1 }, 0.4, ease.back, i * 0.05); this.modal.push(n); return n;
  }
  private askNew() {
    if (!this.ting.length) { void say('leg.tom'); return; }
    this.veil(() => this.closeModal()); void say('leg.ny'); const W = 370, H = 257, y = this.h * 0.48, now = this.snapshot(this.env, this.time, this.ting.map((a) => this.place(a)), W, H), empty = this.snapshot(this.env, 'dag', [], W, H);
    const mark = (k: 'check' | 'new', c: string) => (g: G) => { g.translate(0, H / 2 + 6); sprite(g, 'mrk' + k, 140, 140, (q) => button(q, k, c), 1); };
    this.card(() => now, W, H, this.w / 2 - 215, y, 'behold', () => { sfx.yes(); this.closeModal(); }, mark('check', PAL.green));
    this.card(() => empty, W, H, this.w / 2 + 215, y, 'frisk', () => { this.closeModal(); this.clear(); }, mark('new', PAL.pink), 1);
  }
  private clear() {
    sfx.grow(); const all = [...this.ting].sort((a, b) => a.x - b.x); this.time = 'dag'; this.weather = 'sol';
    all.forEach((a, i) => void this.wait(i * 0.06).then(() => { if (!this.ting.includes(a)) return; fx.puff(a.node.x, a.node.y - 50, '#ffffff', 5); sfx.tick(); this.drop(a); }));
    void this.wait(all.length * 0.06 + 0.5).then(() => { this.open = true; this.persist(); if (!this.ting.length) void say('leg.tom'); });
  }

  // ---- Filmen ----
  private startFilm() {
    // Skal kaldes direkte fra trykket, ellers spørger iPadOS ikke om mikrofonen
    const mic = store.mic ? recorder.open() : Promise.resolve(false); this.count = 0.01; this.select(null); this.open = false; this.asked = false;
    void Promise.all([this.after(mic.catch(() => false)), this.wait(0.05)]).then(async ([voice]) => {
      void say('leg.optager');
      for (let i = 0; i < 3; i++) { this.count = 1 + i; bell(520, 0.35, 0, 0.3); await this.wait(0.72); }
      this.count = 4; this.clap = 0; await this.wait(0.28); tone(900, { to: 300, dur: 0.05, vol: 0.5 }); hiss(2200, { dur: 0.08, vol: 0.5 }); await this.wait(0.42); this.count = 0; this.clap = -1;
      for (const a of this.ting) { a.asleep = false; a.calm = 0; }
      const start = this.ting.map((a) => this.place(a));
      this.rec = { film: { env: this.env, time: this.time, weather: this.weather, start, moves: [], dur: 0, voice: null }, t: 0, next: 0, list: [...this.ting], last: this.ting.map((a) => this.mark(a)), voice }; if (voice) recorder.start();
    });
  }
  private mark(a: Ting) { return [Math.round(a.x), Math.round(a.y), a.s.toFixed(2), a.flip ? 1 : 0, a.bits, a.on ? this.ting.indexOf(a.on) : -1, a.slot, Math.round(a.lift / 3)].join(); }
  private log(i: number, m: Partial<Beat>) { const r = this.rec; if (!r || (i < 0 && !m.ev?.startsWith('himmel'))) return; const a = r.list[i]; r.film.moves.push({ t: +r.t.toFixed(2), i, x: Math.round(a?.x ?? 0), y: Math.round(a?.y ?? 0), s: +(a?.s ?? 1).toFixed(2), flip: !!a?.flip, ...m } as Beat); }
  private stepRec(dt: number) {
    const r = this.rec; if (!r) return; r.t += dt; if (r.t >= 60) return this.stopFilm(true); if (r.t < r.next) return; r.next = r.t + 0.05;
    r.list.forEach((a, i) => { if (!this.ting.includes(a)) return; const k = this.mark(a); if (k === r.last[i]) return; r.last[i] = k; this.log(i, { p: a.bits, on: a.on ? r.list.indexOf(a.on) : -1, slot: a.slot, l: Math.round(a.lift) }); });
  }
  private stopFilm(auto = false) {
    const r = this.rec!; this.rec = null; r.film.dur = r.t; const v = r.voice ? recorder.stop() : null; r.film.voice = v; this.persist();
    // Mikrofonen ændrer lydvejen på iPadOS. Lydmotoren bygges om med det samme, mens vi stadig er inde i trykket; ellers ville næste tryk klippe filmens lyd over.
    if (r.voice) { recorder.close(); if (!auto) unlock(); } sfx.strike();
    if (r.t < 0.7) return;
    const p = { key: -1, f: r.film, c: null as HTMLCanvasElement | null }; this.posters = [p, ...this.posters].slice(0, 8); void films.add(r.film).then((k) => { if (k !== undefined) p.key = k; });
    this.show(r.film, auto ? 'vent' : 'ny');
  }
  private drawCount(g: G) {
    const { w, h } = this, n = Math.floor(this.count); g.fillStyle = 'rgba(46,31,71,.42)'; g.fillRect(0, 0, w, h); if (n < 1) return; g.save(); g.translate(w / 2, h * 0.46);
    if (n < 4) { const p = 1 + Math.sin(this.t * 14) * 0.02; g.scale(p, p); clay(g, circle(0, 0, 150), '#fffaf0', -150, 150, 10); line(g, 'rgba(59,47,74,.16)', 5, (q) => { q.arc(0, 0, 118, 0, TAU); q.moveTo(-146, 0); q.lineTo(146, 0); q.moveTo(0, -146); q.lineTo(0, 146); }); g.font = '700 190px Fredoka'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = [PAL.red, PAL.orange, PAL.green][n - 1]; g.fillText('' + (4 - n), 0, 14); }
    else { this.clap += 0.06; const a = -0.5 * (1 - clamp(this.clap * 1.1 - 0.2)); g.translate(0, 40); clay(g, box(-150, -60, 300, 190, 18), '#4a3d63', -60, 130, 8); for (const y of [0, 50, 96]) line(g, 'rgba(255,250,240,.25)', 4, (q) => { q.moveTo(-130, y); q.lineTo(130, y); }); g.save(); g.translate(0, 26); g.beginPath(); starPath(g, 40); g.fillStyle = '#ffcb3a'; g.fill(); g.restore(); const bar = () => { const b = box(0, -26, 300, 40, 8); fill(g, b, '#fffaf0'); g.save(); g.clip(b); for (let i = 0; i < 6; i++) fill(g, poly(i * 60 + 8, 14, i * 60 + 34, 14, i * 60 + 54, -26, i * 60 + 28, -26), '#3b2f4a'); g.restore(); }; g.translate(-150, -72); bar(); g.translate(0, -42); g.rotate(a); bar(); }
    g.restore();
  }
  /** Miniaturer af de gemte film. */
  private showFilms() {
    this.veil(() => this.closeModal()); const l = this.posters.slice(0, 8), cols = l.length > 4 ? 4 : l.length, W = l.length < 3 ? 360 : l.length < 5 ? 244 : 226, H = Math.round(W * 0.695), rows = Math.ceil(l.length / 4); let busy = 0;
    l.forEach((p, i) => { this.card(() => { if (!p.c && this.turn !== busy) { busy = this.turn; p.c = this.snapshot(p.f.env, p.f.time, p.f.start, W, H); } return p.c; }, W, H, this.w / 2 + ((i % 4) - (cols - 1) / 2) * (W + 34), this.h * 0.46 + (Math.floor(i / 4) - (rows - 1) / 2) * (H + 54), 'film' + i, () => { this.closeModal(); this.show(p.f); }, (g) => { g.translate(0, H / 2 + 2); sprite(g, 'kortplay', 110, 110, (q) => { q.globalAlpha = 0.92; q.scale(0.8, 0.8); button(q, 'play', PAL.green); }); }, i); });
    const n = this.button('home', PAL.purple, this.w - 72, 72, () => this.closeModal()); n.draw = (g) => sprite(g, 'lukfilm', 140, 140, (q) => button(q, 'check', PAL.green)); n.z = 1500; n.tag = 'btn-luk'; this.modal.push(n);
  }
  show(f: Film, how: 'ny' | 'vent' | '' = '') { this.persist(); const k = new Kino(this, f); this.kino = k; k.begin(how); }
  /** Filmen har sit eget rum imens; barnets rum står urørt bagved. */
  stage(env: Env, time: Room['time'], weather: Room['weather']) {
    const old = { ting: this.ting, view: this.view, time: this.time, weather: this.weather, ice: { ...this.ice }, sprout: this.sprout }; for (const a of old.ting) { this.nodes.splice(this.nodes.indexOf(a.node), 1); a.live?.free(); }
    const set = (v: typeof old) => { this.ting = v.ting; this.view = v.view; this.ledges = envLedges(v.view, this.w, this.h); this.time = v.time; this.weather = v.weather; this.ice = v.ice; this.sprout = v.sprout; this.night = v.time === 'nat' ? 1 : 0; this.sne = v.weather === 'sne' ? 1 : 0; this.bow = v.weather === 'regnbue' ? 1 : 0; };
    set({ ting: [], view: env, time, weather, ice: { r: 0, on: false, x: 0, y: 0, m: null }, sprout: [] });
    return () => { for (const a of this.ting) { a.node.dead = true; a.live?.free(); } set(old); this.nodes.push(...old.ting.map((a) => a.node)); };
  }
  skyTo(v: string) { this.sky(v as Room['time'], false); }
  add_(ref: string, x: number, y: number) { return this.put({ ref, x, y, s: 1, flip: false }); }
  attach(a: Ting, h: Ting | null, i: number) { if (a.on === h) return; if (h) this.mount(a, h, i); else this.unmount(a); }
  gone(a: Ting) { this.unmount(a); a.node.dead = true; a.live?.free(); this.ting = this.ting.filter((o) => o !== a); }
  dance(dt: number) { this.band(dt); }

  render(g: G) {
    if (!this.kino) return super.render(g);
    this.kino.render(g, (q) => { this.drawBack(q); for (const n of this.nodes) if (n.z < 700) this.node(q, n); this.front(q); fx.render(q); });
    for (const n of this.nodes) if (n.z >= 1400) this.node(g, n);
    this.held_ = fx.list; fx.list = []; // drysset er tegnet inde på lærredet; app.ts skal ikke tegne det igen
  }
  private held_: typeof fx.list | null = null;
  step(dt: number) { if (this.held_) { fx.list = this.held_; this.held_ = null; } super.step(dt); }
  private node(g: G, n: Node) { if (n.alpha <= 0.001 || n.scale === 0 || n.dead) return; g.save(); g.globalAlpha *= n.alpha; g.translate(n.x, n.y); g.rotate(n.rot); g.scale(n.scale * (1 + n.squash), n.scale * (1 - n.squash)); n.draw(g, n); g.restore(); }
}

// ---- Biografen --------------------------------------------------------------------------------
export class Kino {
  t = 0; private k = 0; private list: Ting[] = []; private phase: 'ind' | 'film' | 'slut' = 'ind'; private open = 0; private off!: () => void; private sound: { stop(): void } | null = null; private bs: Node[] = [];
  constructor(private r: Rum, private f: Film) {}
  /** ny = lige optaget. vent = optagelsen løb ud af sig selv, og iPadOS giver først lyd efter et tryk: barnet trækker selv tæppet fra. */
  begin(how: 'ny' | 'vent' | '') {
    const r = this.r; this.off = r.stage(this.f.env, this.f.time, this.f.weather); this.reset();
    const veil = r.add(() => {}, { x: 0, y: 0, z: 1399, hitW: 9999, hitH: 9999 }); veil.onDown = () => { if (this.phase === 'film') { sfx.tick(); } }; this.bs.push(veil);
    const done = r.button('check', PAL.green, r.w - 74, 72, () => this.finish(), 0.95); done.z = 1500; this.bs.push(done);
    const intro = how ? r.after(say('leg.se')) : r.wait(0.6);
    if (how === 'vent') { const go_ = r.button('play', PAL.green, r.w / 2, r.h * 0.46, () => { go_.dead = true; this.roll(); }, 1.9); go_.z = 1500; go_.update = () => { go_.scale = 1.9 + Math.sin(r.t * 4) * 0.08; }; this.bs.push(go_); }
    else void Promise.all([r.wait(1), intro]).then(() => this.roll());
  }
  private reset() { const r = this.r; for (const a of [...this.list]) r.gone(a); r.ting = []; this.list = this.f.start.filter((p) => Ting.ok(p.ref)).length === this.f.start.length ? this.f.start.map((p) => r.put(p)) : this.f.start.map((p) => (Ting.ok(p.ref) ? r.put(p) : r.put({ ...p, ref: 'pynt:boble' }))); r.settle(); this.t = 0; this.k = 0; if (r.time !== this.f.time) r.skyTo(this.f.time); if (r.weather !== this.f.weather) r.skyTo(this.f.weather); }
  private roll() { if (this.r.kino !== this) return; this.phase = 'film'; sfx.whoosh(); if (this.f.voice) this.sound = playSound(this.f.voice); }
  step(dt: number) {
    const r = this.r; this.open = clamp(this.open + (this.phase === 'film' ? 1.1 : -1.4) * dt);
    if (this.phase === 'film') {
      this.t += dt; const m = this.f.moves as Beat[];
      while (this.k < m.length && m[this.k].t <= this.t) this.apply(m[this.k++]);
      if (this.t > this.f.dur + 0.5) this.end();
    }
    r.dance(dt);
    for (const a of this.list) {
      if (!r.ting.includes(a)) continue; const e = 1 - Math.exp(-22 * dt); a.happy -= dt; a.yum = Math.max(0, a.yum - dt * 0.2); a.live && a.live.age++; if (a.act) { a.at += dt; if (a.at >= a.ad) a.act = ''; }
      a.wobV += (-a.wob * 60 - a.wobV * 4) * dt; a.wob += a.wobV * dt; a.s = lerp(a.s, a.ts, e); a.lift = lerp(a.lift, a.tl, e); a.open = lerp(a.open, a.yum > 0 ? 0.6 : 0, e);
      if (!a.on) { const vx = (a.tx - a.x) * e; a.x += vx; a.y += (a.ty - a.y) * e; a.rot = lerp(a.rot, clamp(vx * 0.014, -0.35, 0.35), 0.2); if (a.id === 'bold') a.spin += vx / 40; }
    }
    for (const a of r.ting) if (!a.on) r.pose(a); for (const a of r.ting) if (a.on) { r.pose(a); a.x = a.node.x; a.y = a.node.y; }
  }
  private apply(m: Beat) {
    const r = this.r; if (m.ev?.startsWith('himmel:')) return r.skyTo(m.ev.slice(7));
    if (m.add) { if (Ting.ok(m.add)) { const a = r.add_(m.add, m.x, m.y); this.list[m.i] = a; } return; }
    const a = this.list[m.i]; if (!a) return; if (m.gone) return r.gone(a);
    a.tx = m.x; a.ty = m.y; a.ts = m.s; a.flip = m.flip; if (m.p !== undefined) { a.bits = m.p; a.tl = m.l ?? 0; r.attach(a, m.on !== undefined && m.on >= 0 ? this.list[m.on] ?? null : null, m.slot ?? 0); }
    if (m.ev) r.do(a, m.ev);
  }
  private end() {
    this.phase = 'slut'; this.stopSound(); sfx.fanfare(); const r = this.r, y = r.h * 0.46;
    const again = r.button('again', PAL.yellow, r.w / 2 - 105, y, () => { hide(); this.reset(); void r.wait(0.5).then(() => this.roll()); }, 1.5), ok = r.button('check', PAL.green, r.w / 2 + 105, y, () => this.finish(), 1.5); const hide = () => { again.dead = ok.dead = true; };
    for (const n of [again, ok]) { n.z = 1500; n.scale = 0; void r.tween(n, { scale: 1.5 }, 0.5, ease.back, 0.6); this.bs.push(n); }
  }
  private stopSound() { this.sound?.stop(); this.sound = null; }
  stop() { this.stopSound(); }
  private finish() { this.stopSound(); for (const n of this.bs) n.dead = true; this.off(); this.r.kino = null; sfx.yes(); }
  render(g: G, scene: (g: G) => void) {
    const { w, h, t } = this.r, k = 0.77, W = w * k, H = h * k, x = (w - W) / 2, y = 46;
    sprite2(g, 'sal', w, h, (q) => { const b = q.createLinearGradient(0, 0, 0, h); b.addColorStop(0, '#2a1c42'); b.addColorStop(1, '#46264f'); q.fillStyle = b; q.fillRect(0, 0, w, h); const gl = q.createRadialGradient(w / 2, h * 0.45, 100, w / 2, h * 0.45, w * 0.62); gl.addColorStop(0, 'rgba(255,214,140,.30)'); gl.addColorStop(1, 'rgba(255,214,140,0)'); q.fillStyle = gl; q.fillRect(0, 0, w, h); clay(q, box(x - 22, y - 22, W + 44, H + 44, 26), '#ffcb3a', y - 22, y + H + 22, 8); });
    g.save(); g.beginPath(); g.roundRect(x, y, W, H, 12); g.clip(); g.translate(x, y); g.scale(k, k); scene(g); g.restore();
    // Tæppet går fra midten ud til siderne
    const o = ease.inOut(this.open), cw = (W / 2 + 60) * (1 - o * 0.8), yb = y + H + 14; for (const s of [-1, 1]) {
      g.save(); g.translate(w / 2 + s * (W / 2 + 46), 0); g.scale(-s, 1); g.save(); g.translate(0, y - 30); g.scale(cw / 520, 1);
      sprite2(g, 'taeppe', 520, H + 44, (q) => { for (let i = 0; i < 6; i++) { const c = i % 2 ? '#d93f56' : '#e85068', d = 520 / 6, gr = q.createLinearGradient(i * d, 0, i * d + d, 0); gr.addColorStop(0, dark(c, 0.24)); gr.addColorStop(0.42, light(c, 0.12)); gr.addColorStop(1, dark(c, 0.18)); q.fillStyle = gr; q.fillRect(i * d, 0, d + 1, H + 44); } }); g.restore();
      const n = Math.max(2, Math.round(cw / 62)), d = cw / n, hem = path((p) => { p.moveTo(0, yb - 2); for (let i = 0; i < n; i++) p.quadraticCurveTo(i * d + d / 2, yb + 26, i * d + d, yb - 2); p.closePath(); }); fill(g, hem, '#d93f56'); line(g, '#ffcb3a', 7, (c) => { c.moveTo(0, yb - 2); for (let i = 0; i < n; i++) c.quadraticCurveTo(i * d + d / 2, yb + 26, i * d + d, yb - 2); });
      if (o > 0.7) { g.globalAlpha *= (o - 0.7) / 0.3; const b = box(-4, y + H * 0.62, cw + 6, 20, 10); clay(g, b, '#ffcb3a', y + H * 0.62, y + H * 0.62 + 20, 3); } g.restore(); }
    sprite2(g, 'kappe', w, 110, (q) => { for (let i = 0; i < 9; i++) { const a = x - 50 + ((W + 100) / 9) * i, b = (W + 100) / 9; clay(q, path((p) => { p.moveTo(a, 0); p.lineTo(a + b, 0); p.lineTo(a + b, 40); p.quadraticCurveTo(a + b / 2, 92, a, 40); p.closePath(); }), i % 2 ? '#e85068' : '#d93f56', 0, 70, 6); } line(q, '#ffcb3a', 6, (c) => { for (let i = 0; i < 9; i++) { const a = x - 50 + ((W + 100) / 9) * i, b = (W + 100) / 9; c.moveTo(a, 40); c.quadraticCurveTo(a + b / 2, 92, a + b, 40); } }); });
    // Publikum
    const R = seeded(4), heads = 9; for (let i = 0; i < heads; i++) { const a = R(), px = w * (0.06 + (0.88 * i) / (heads - 1)), b = Math.sin(t * (1.6 + a) + i * 2) * 4 - (this.phase === 'slut' ? Math.abs(Math.sin(t * 7 + i)) * 22 : 0); g.save(); g.translate(px, h + 6 + b); crowd(g, i % 5); g.restore(); }
    if (this.phase === 'film') { fill(g, box(x + 20, y + H + 34, W - 40, 10, 5), 'rgba(255,250,240,.18)'); fill(g, box(x + 20, y + H + 34, Math.max(10, (W - 40) * clamp(this.t / this.f.dur)), 10, 5), '#ffcb3a'); }
  }
}
/** Tilskuere set bagfra: kat, kanin, bjørn, pige med fletninger og snemand. */
function crowd(g: G, k: number) {
  sprite(g, 'pub' + k, 170, 210, (q) => {
    const c = ['#5b3f73', '#6b4a80', '#54396b', '#614377', '#75538c'][k]; q.translate(0, 30);
    if (k === 0) for (const s of [-1, 1]) fill(q, poly(s * 12, -78, s * 50, -104, s * 52, -44), c); if (k === 1) for (const s of [-1, 1]) fill(q, oval(s * 20, -98, 13, 40, s * 0.14), c); if (k === 2) for (const s of [-1, 1]) fill(q, circle(s * 40, -74, 18), c);
    if (k === 3) for (const s of [-1, 1]) { fill(q, circle(s * 56, -34, 15), c); fill(q, circle(s * 62, -10, 12), c); fill(q, circle(s * 47, -46, 7), '#ff8fba'); } if (k === 4) { fill(q, box(-34, -114, 68, 40, 8), dark(c, 0.3)); fill(q, box(-48, -82, 96, 12, 6), dark(c, 0.3)); }
    clay(q, circle(0, -38, 48), c, -86, 10, 5); clay(q, path((p) => { p.moveTo(-68, 70); p.quadraticCurveTo(-66, 0, 0, 0); p.quadraticCurveTo(66, 0, 68, 70); p.closePath(); }), dark(c, 0.12), 0, 70, 5);
  });
}
