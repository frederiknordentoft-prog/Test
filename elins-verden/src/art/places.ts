import type { G } from '../engine/scene';
import { TAU, dark, light, mix, seeded } from '../engine/util';
import type { Env, PlaceId } from '../store';
import { PAL, box, circle, clay, fill, gloss, line, oval, path, poly, quality, shadow, sprite } from './kit';

export type Part = 'dag' | 'aften' | 'nat';
export function dayPart(h = new Date().getHours()): Part { return h >= 20 || h < 6 ? 'nat' : h >= 17 ? 'aften' : 'dag'; }

export const sky: Record<Part, [string, string, string]> = { dag: ['#8fd6f5', '#cdeef7', '#fdf3dc'], aften: ['#8f86d8', '#ffb79a', '#ffe3b0'], nat: ['#25235c', '#4a4796', '#8a7fc4'] };
export function grad(g: G, w: number, h: number, ...c: string[]) {
  const gr = g.createLinearGradient(0, 0, 0, h); c.forEach((v, i) => gr.addColorStop(i / (c.length - 1), v)); g.fillStyle = gr; g.fillRect(0, 0, w, h);
}
export function hill(g: G, w: number, h: number, y: number, amp: number, n: number, ph: number, c: string) {
  const p = path((q) => { q.moveTo(0, h); q.lineTo(0, y); for (let x = 0; x <= w + 20; x += 20) q.lineTo(x, y + Math.sin((x / w) * Math.PI * n + ph) * amp); q.lineTo(w, h); q.closePath(); });
  const gr = g.createLinearGradient(0, y - amp, 0, h); gr.addColorStop(0, light(c, 0.12)); gr.addColorStop(1, dark(c, 0.05)); g.fillStyle = gr; g.fill(p);
}
export function tree(g: G, x: number, y: number, s: number, c: string, pine = false) {
  g.save(); g.translate(x, y); g.scale(s, s); shadow(g, 0, 0, 46, 0.18);
  clay(g, box(-8, -42, 16, 44, 5), '#a9714b', -42, 2, 2);
  if (pine) for (const [yy, r] of [[-34, 42], [-66, 34], [-96, 25]]) clay(g, path((p) => { p.moveTo(-r, yy); p.quadraticCurveTo(-r * 0.3, yy - 24, 0, yy - 52); p.quadraticCurveTo(r * 0.3, yy - 24, r, yy); p.quadraticCurveTo(0, yy + 13, -r, yy); }), c, yy - 52, yy + 8, 4);
  else { clay(g, circle(-20, -62, 28), c, -90, -34, 4); clay(g, circle(22, -60, 27), c, -87, -33, 4); clay(g, circle(0, -84, 34), light(c, 0.08), -118, -50, 5); }
  g.restore();
}

// ---- Elins verden: to skærme bred ----
type Land = { far: string; mid: string; near: string; sand: string; tree: string; tree2: string };
const GREEN: Record<Part, Land> = {
  dag: { far: '#b5e2ae', mid: '#a0dc96', near: '#84cc78', sand: '#f7e3b6', tree: '#5cb865', tree2: '#3f9e63' },
  aften: { far: '#c9c795', mid: '#b3c684', near: '#97b873', sand: '#fbdcae', tree: '#86a758', tree2: '#6d9660' },
  nat: { far: '#56809a', mid: '#4c7788', near: '#426c78', sand: '#a79fb8', tree: '#3a6a74', tree2: '#305e6e' },
};
/** Legelandet er et stort, syet legetæppe, så det tydeligt er et andet sted. */
const QUILT: Record<Part, Land> = {
  dag: { far: '#e3cdf7', mid: '#d3bdf4', near: '#f9c6da', sand: '#fff3dc', tree: '#ff9cc0', tree2: '#7fd3cf' },
  aften: { far: '#d9b0d8', mid: '#cf9fd0', near: '#f2acb0', sand: '#ffe6c8', tree: '#f08fae', tree2: '#7dbcb8' },
  nat: { far: '#6d63a8', mid: '#675a9f', near: '#7a5f9c', sand: '#b9b0d0', tree: '#9a6fae', tree2: '#5a8fae' },
};
/** Hvor stederne ligger: x i skærmbredder (0–2), y i skærmhøjder. */
export const SPOTS: Record<Exclude<PlaceId, 'leg'> | Env, [number, number]> = {
  rim: [0.115, 0.43], lyd: [0.322, 0.405], vej: [0.532, 0.42], helt: [0.737, 0.405], venner: [0.11, 0.695], skriv: [0.7, 0.69], killing: [0.185, 0.945], tal: [0.418, 0.95], perler: [0.64, 0.94],
  is: [1.29, 0.415], slot: [1.49, 0.4], skov: [1.69, 0.415], by: [1.89, 0.405], pony: [1.305, 0.69], gaard: [1.885, 0.69], papir: [1.415, 0.945], rap: [1.645, 0.95], bog: [1.87, 0.945],
};
/** Hvor Elin står i hver halvdel. */
export const HOME: [number, number][] = [[0.42, 0.7], [1.595, 0.7]];
/** Regnbuebroen: halv bredde, fodens højde og buens højde. x regnes fra midten af verdenen. */
export const BRIDGE = { r: 218, y: 0.665, up: 0.15 };
export const bridgeY = (dx: number, h: number) => h * (BRIDGE.y - BRIDGE.up * (1 - Math.min(1, Math.abs(dx) / BRIDGE.r) ** 2));
/** Himlen følger kun lidt med, når verdenen rulles. Det giver dybde. */
export const DEPTH = 0.3;

const wave = (w: number, h: number, y: number, amp: number, n: number, ph: number) => path((q) => { q.moveTo(0, h); for (let x = 0; x <= w + 16; x += 16) q.lineTo(x, y + Math.sin((x / w) * Math.PI * n + ph) * amp + Math.sin((x / w) * Math.PI * n * 2.7 + ph) * amp * 0.25); q.lineTo(w, h); q.closePath(); });
function paintHill(g: G, p: Path2D, y0: number, y1: number, c: string) { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, light(c, 0.2)); gr.addColorStop(0.5, c); gr.addColorStop(1, dark(c, 0.07)); g.fillStyle = gr; g.fill(p); }

/** Himmel og fjerne bjerge. w er 1,3 skærm; bunden dækkes af landskabet. */
export function hubSky(g: G, w: number, h: number, part: Part) {
  grad(g, w, h * 0.46, ...sky[part]); const r = seeded(7);
  if (part === 'nat') for (let i = 0; i < 130; i++) { g.globalAlpha = 0.35 + r() * 0.6; fill(g, circle(r() * w, r() * h * 0.3, 0.9 + r() * 2.2), '#fff8dc'); } g.globalAlpha = 1;
  const rock = part === 'nat' ? '#5a5aa6' : part === 'aften' ? '#c49bc4' : '#b3cdec';
  for (const [n, y, s, k] of [[9, 0.335, 0.2, 0.28], [7, 0.35, 0.16, 0]] as const) for (let i = 0; i < n; i++) {
    const x = (i + 0.2 + r() * 0.6) * (w / n), mh = h * s * (0.6 + r() * 0.5), mw = mh * (1.5 + r() * 0.5), c = mix(rock, sky[part][2], k + 0.12), yy = h * y;
    const m = path((p) => { p.moveTo(x - mw, yy + 40); p.quadraticCurveTo(x - mw * 0.3, yy - mh * 0.62, x - mw * 0.08, yy - mh * 0.96); p.quadraticCurveTo(x, yy - mh * 1.06, x + mw * 0.09, yy - mh * 0.95); p.quadraticCurveTo(x + mw * 0.34, yy - mh * 0.58, x + mw, yy + 40); p.closePath(); });
    paintHill(g, m, yy - mh, yy + 40, c); g.save(); g.clip(m);
    fill(g, path((p) => { p.moveTo(x, yy - mh * 1.1); p.lineTo(x + mw, yy + 40); p.lineTo(x + mw * 0.12, yy + 40); p.quadraticCurveTo(x + mw * 0.16, yy - mh * 0.4, x, yy - mh * 1.1); }), 'rgba(70,60,140,.07)');
    fill(g, path((p) => { p.moveTo(x - mw, yy - mh * 1.2); p.lineTo(x + mw, yy - mh * 1.2); p.lineTo(x + mw * 0.3, yy - mh * 0.66); p.quadraticCurveTo(x + mw * 0.15, yy - mh * 0.5, x + mw * 0.07, yy - mh * 0.68); p.quadraticCurveTo(x - mw * 0.02, yy - mh * 0.46, x - mw * 0.09, yy - mh * 0.66); p.quadraticCurveTo(x - mw * 0.17, yy - mh * 0.54, x - mw * 0.3, yy - mh * 0.64); p.closePath(); }), part === 'nat' ? 'rgba(214,214,255,.6)' : 'rgba(255,255,255,.82)'); g.restore();
  }
}

/** Selve landet. w er hele verdenens bredde; gennemsigtigt over bakkerne. */
export function hubBack(g: G, w: number, h: number, part: Part) {
  const s = w / 2, m = s;   // én skærm; midten
  land(g, w, h, GREEN[part], part, false);
  // Legetæppet lægger sig over engen med en syet kant
  const edge = (q: Path2D, d: number) => { q.moveTo(m + s * 0.16 + d, h * 0.2); const n = 9; for (let i = 0; i < n; i++) { const y0 = h * (0.26 + (i * 0.76) / n), y1 = h * (0.26 + ((i + 1) * 0.76) / n), x = (y: number) => m + s * (0.165 + 0.13 * Math.max(0, y / h - 0.3) ** 0.8) + d; q.quadraticCurveTo(x((y0 + y1) / 2) - 26, (y0 + y1) / 2, x(y1), y1); } };
  const cloth = path((q) => { edge(q, 0); q.lineTo(w + 9, h * 1.05); q.lineTo(w + 9, h * 0.2); q.closePath(); });
  g.save(); g.shadowColor = 'rgba(46,31,71,.25)'; g.shadowBlur = 12; g.shadowOffsetX = -4; g.clip(wave(w, h, h * 0.285, 20, 5.4, 2.4)); fill(g, cloth, QUILT[part].near); g.restore();
  g.save(); g.clip(cloth); land(g, w, h, QUILT[part], part, true); g.restore();
  g.save(); g.clip(wave(w, h, h * 0.3, 20, 5.4, 2.4)); g.setLineDash([15, 12]); const e = new Path2D(); edge(e, 17); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 5; g.lineCap = 'round'; g.stroke(e); g.restore();
  mountain(g, m, h, part); hubPaths(g, s, h, part); lake(g, m, h, part); bridge(g, m, h);
  const L = GREEN[part], Q = QUILT[part];
  for (const [x, y, k, pine] of TREES) { const q = x > 1 ? Q : L; if (x > 1) lolly(g, x * s, y * h, k, pine ? q.tree2 : q.tree); else tree(g, x * s, y * h, k, pine ? q.tree2 : q.tree, pine); }
}
/** Træer, der kan rystes: x i skærme, y i højder, størrelse, gran (i Legelandet: slikpind i anden farve). */
export const TREES: [number, number, number, boolean][] = [[0.215, 0.375, 0.62, true], [0.428, 0.37, 0.58, false], [0.633, 0.375, 0.62, true], [0.012, 0.56, 0.85, true], [0.012, 0.9, 1, false], [0.245, 0.66, 0.72, false], [0.565, 0.72, 0.62, true], [0.835, 0.5, 0.7, false],
  [1.39, 0.365, 0.62, false], [1.59, 0.365, 0.62, true], [1.79, 0.37, 0.62, false], [1.985, 0.55, 0.85, true], [1.985, 0.86, 0.9, false], [1.445, 0.66, 0.7, true], [1.745, 0.69, 0.7, false]];
function lolly(g: G, x: number, y: number, s: number, c: string) {
  g.save(); g.translate(x, y); g.scale(s, s); shadow(g, 0, 0, 44, 0.18); clay(g, box(-5, -62, 10, 64, 5), '#fffaf0', -62, 2, 2);
  const p = circle(0, -86, 38); clay(g, p, c, -124, -48, 5); g.save(); g.clip(p); line(g, 'rgba(255,255,255,.7)', 7, (q) => { for (let a = 0; a < 13; a += 0.25) q.lineTo(Math.cos(a) * a * 2.9, -86 + Math.sin(a) * a * 2.9); }); g.restore(); gloss(g, -15, -104, 9, 5, -0.6, 0.6);
  g.restore();
}
function land(g: G, w: number, h: number, L: Land, part: Part, quilt: boolean) {
  const r = seeded(quilt ? 12 : 9), s = w / 2;
  const A = wave(w, h, h * 0.285, 20, 5.4, 2.4), B = wave(w, h, h * 0.335, 11, 4.2, 0.4);
  paintHill(g, A, h * 0.26, h * 0.42, L.far);
  if (!quilt) for (let i = 0; i < 30; i++) { const x = (i + 0.3 + r() * 0.5) * (w / 30); tree(g, x, h * (0.3 + r() * 0.02), 0.34 + r() * 0.16, mix(L.far, L.tree2, 0.55 + r() * 0.25), i % 3 !== 1); }
  else for (let i = 0; i < 16; i++) { const x = s * 1.2 + (i + 0.3 + r() * 0.4) * (s * 0.8 / 16); lolly(g, x, h * (0.302 + r() * 0.014), 0.26 + r() * 0.12, mix(L.far, i % 2 ? L.tree : L.tree2, 0.62)); }
  paintHill(g, B, h * 0.32, h * 1.05, L.near);
  if (quilt) {
    // Lapper med sting og prikker
    const cs = part === 'nat' ? ['#6c5a9c', '#5f6aa6', '#84639a'] : ['#ffd9a8', '#c9e8f7', '#d9c8fa', '#cdeed2', '#ffb9d2'];
    g.save(); g.clip(B);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) {
      const x = s * (1.1 + i * 0.165) + (j % 2) * s * 0.08, y = h * (0.34 + j * 0.175), W2 = s * 0.165, H2 = h * 0.175; if ((i + j * 2) % 3 === 0) continue;
      const p = box(x + 3, y + 3, W2 - 6, H2 - 6, 26); g.globalAlpha = part === 'nat' ? 0.6 : 0.92; fill(g, p, cs[(i * 2 + j * 3) % cs.length]); g.globalAlpha = 0.7;
      g.setLineDash([11, 10]); g.strokeStyle = '#ffffff'; g.lineWidth = 3.5; g.lineCap = 'round'; g.stroke(box(x + 12, y + 12, W2 - 24, H2 - 24, 18)); g.setLineDash([]);
      if ((i + j) % 2) { g.globalAlpha = 0.4; for (let k = 0; k < 9; k++) fill(g, circle(x + 34 + (k % 3) * (W2 - 68) / 2, y + 34 + Math.floor(k / 3) * (H2 - 68) / 2, 6), '#ffffff'); }
    }
    g.restore(); g.globalAlpha = 1;
  } else for (let i = 0; i < 90; i++) { const x = r() * w * 0.66, y = h * (0.4 + r() * 0.58); g.globalAlpha = 0.42; line(g, dark(L.near, 0.16), 3, (q) => { q.moveTo(x - 6, y - 8); q.quadraticCurveTo(x - 2, y - 3, x, y); q.quadraticCurveTo(x + 1, y - 6, x + 6, y - 9); }); }
  g.globalAlpha = 1;
}
/** Bjerget i midten, som vandfaldet kommer fra. */
function mountain(g: G, x: number, h: number, part: Part) {
  const c = part === 'nat' ? '#6a66ae' : part === 'aften' ? '#b993bd' : '#a9b8e2', top = h * 0.14, y = h * 0.42;
  const p = path((q) => { q.moveTo(x - 205, y); q.bezierCurveTo(x - 150, y - 40, x - 130, top + 66, x - 74, top + 22); q.quadraticCurveTo(x - 44, top - 8, x - 26, top + 14); q.quadraticCurveTo(x, top + 34, x + 28, top + 8); q.quadraticCurveTo(x + 52, top - 14, x + 84, top + 34); q.bezierCurveTo(x + 136, top + 84, x + 150, y - 40, x + 205, y); q.quadraticCurveTo(x, y + 34, x - 205, y); });
  shadow(g, x, y, 235, 0.2); clay(g, p, c, top, y, 7); g.save(); g.clip(p);
  fill(g, path((q) => { q.moveTo(x - 220, top - 40); q.lineTo(x + 220, top - 40); q.lineTo(x + 104, top + 56); q.quadraticCurveTo(x + 84, top + 84, x + 66, top + 58); q.quadraticCurveTo(x + 48, top + 88, x + 32, top + 48); q.lineTo(x - 30, top + 48); q.quadraticCurveTo(x - 48, top + 90, x - 66, top + 62); q.quadraticCurveTo(x - 84, top + 80, x - 104, top + 60); q.closePath(); }), part === 'nat' ? '#cfd0f4' : '#ffffff');
  for (const [a, b, r] of [[-120, 150, 16], [-92, 118, 11], [112, 160, 18], [92, 120, 10], [-150, 190, 13], [148, 196, 12]]) fill(g, box(x + a - r, top + b, r * 2, r * 0.9, 6), 'rgba(255,255,255,.2)');
  g.restore();
  const L = GREEN[part]; for (const [dx, dy, r] of [[-196, 0, 22], [-168, -6, 28], [-136, 2, 24], [-106, 6, 19], [192, 0, 20], [166, -6, 27], [134, 2, 24], [106, 6, 18]]) clay(g, circle(x + dx, y + dy + 6, r), dx % 4 ? L.tree : light(L.tree, 0.1), y + dy + 6 - r, y + dy + 6 + r, 4);
}
export const FALL = 0.235;
const water = (part: Part) => (part === 'nat' ? ['#6f8cd6', '#3c569e'] : part === 'aften' ? ['#c8b7ea', '#7f8fd6'] : ['#a9e6fa', '#54b9ea']);
function lake(g: G, x: number, h: number, part: Part) {
  const [a, b] = water(part), sand = GREEN[part].sand, y = h * 0.61;
  const shape = (d: number) => path((q) => { q.moveTo(x - 27 - d, h * FALL + 16); q.bezierCurveTo(x - 32 - d, h * 0.36, x - 42 - d, h * 0.42, x - 58 - d, h * 0.455); q.bezierCurveTo(x - 190 - d, h * 0.5, x - 205 - d, y + 62 + d * 0.6, x - 60, y + 66 + d * 0.8); q.bezierCurveTo(x + 40, y + 70 + d * 0.8, x + 214 + d, y + 64 + d * 0.6, x + 182 + d, y - 18); q.bezierCurveTo(x + 160 + d, h * 0.49, x + 50 + d, h * 0.47, x + 42 + d, h * 0.42); q.bezierCurveTo(x + 38 + d, h * 0.36, x + 32 + d, h * 0.3, x + 27 + d, h * FALL + 16); q.quadraticCurveTo(x + 25, h * FALL, x, h * FALL); q.quadraticCurveTo(x - 25, h * FALL, x - 27 - d, h * FALL + 16); q.closePath(); });
  g.save(); g.beginPath(); g.rect(x - 300, h * 0.405, 600, h); g.clip(); fill(g, shape(13), dark(sand, 0.1)); fill(g, shape(8), light(sand, 0.2)); g.restore();
  const gr = g.createLinearGradient(0, h * 0.2, 0, y + 66); gr.addColorStop(0, light(a, 0.55)); gr.addColorStop(0.45, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fill(shape(0));
  // Klipper ved faldets læbe og fod, og skum, hvor det rammer
  const stone = part === 'nat' ? '#7f7cc0' : part === 'aften' ? '#c9a5c8' : '#bcc8ea';
  for (const [dx, yy, r] of [[-38, FALL + 0.012, 15], [38, FALL + 0.01, 16], [-54, FALL + 0.03, 10], [55, FALL + 0.028, 10], [-62, 0.435, 17], [60, 0.432, 18], [-84, 0.45, 12], [84, 0.448, 13]]) clay(g, path((p) => p.ellipse(x + dx, h * yy, r * 1.15, r * 0.85, 0, 0, TAU)), stone, h * yy - r, h * yy + r, 3);
  for (let i = 0; i < 9; i++) fill(g, circle(x - 48 + i * 12, h * 0.437 + (i % 2) * 6 + Math.abs(i - 4) * 1.2, 11 - Math.abs(i - 4)), 'rgba(255,255,255,.8)');
  for (const [dx, yy, k] of [[-150, 0.6, 1], [150, 0.585, 0.9], [-118, 0.655, 0.8]]) { g.save(); g.translate(x + dx, h * yy + 8); g.scale(k, k); clay(g, path((p) => { p.ellipse(0, 0, 24, 10, 0, 0.3, TAU - 0.15); p.lineTo(0, 0); p.closePath(); }), '#5fbf74', -10, 10, 2); for (let i = 0; i < 6; i++) fill(g, circle(-4 + Math.cos(i) * 6, -7 + Math.sin(i) * 3.5, 4.4), '#ffc3da'); fill(g, circle(-4, -8, 3.4), '#ffe49a'); g.restore(); }
}
/** Regnbuebroen med rækværk og lygter. */
function bridge(g: G, x: number, h: number) {
  const { r } = BRIDGE, arc = (d: number, k = 1) => path((q) => { for (let i = -20; i <= 20; i++) q.lineTo(x + (i / 20) * (r + 8) * k, bridgeY((i / 20) * r, h) + d); });
  const st = (d: number, w: number, c: string) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'butt'; g.lineJoin = 'round'; g.stroke(arc(d)); };
  // Rækværket bagest
  const posts = (dy: number, c: string) => { for (let i = -3; i <= 3; i++) { const px = (i / 3) * (r - 22), py = bridgeY(px, h) + dy; clay(g, box(x + px - 5, py - 40, 10, 44, 5), c, py - 40, py + 4, 2); } };
  posts(-24, '#ffe3b0'); g.lineCap = 'round'; st(-58, 6, '#ffe3b0');
  st(34, 22, 'rgba(46,31,71,.16)');
  ['#9b6bdf', '#3f9cf0', '#4fbf63', '#ffcb3a', '#ff9a3d', '#ff6258'].forEach((c, i) => st(28 - i * 8, 9.5, c));
  st(-20, 11, '#fff3dc'); st(-24, 3, 'rgba(255,255,255,.9)'); st(33, 3, 'rgba(46,31,71,.18)');
  for (const s of [-1, 1]) for (const k of [0, 1]) { const px = x + s * (r + 10 - k * 4), py = h * BRIDGE.y + 6; if (k) continue; shadow(g, px, py + 6, 30, 0.25); clay(g, box(px - 13, py - 74, 26, 80, 9), '#fffaf0', py - 74, py + 6, 4); clay(g, circle(px, py - 80, 15), '#ffcb3a', py - 95, py - 65, 3); gloss(g, px - 5, py - 86, 4, 3); }
}
function hubPaths(g: G, s: number, h: number, part: Part) {
  const pads: [number, number, number][] = Object.values(SPOTS).map(([x, y]) => [x * s, y * h, x > 1 ? 1 : 0]);
  const foot = [s - BRIDGE.r - 6, s + BRIDGE.r + 6], fy = h * BRIDGE.y + 4;
  for (const [ww, d] of [[50, 1], [40, 0]] as const) {
    for (const [x, y, q] of pads) { const L = (q ? QUILT : GREEN)[part], cx = HOME[q][0] * s, cy = HOME[q][1] * h; line(g, d ? dark(L.sand, 0.1) : L.sand, ww, (c) => { c.moveTo(cx, cy); c.bezierCurveTo(cx + (x - cx) * 0.35, cy + (y - cy) * 0.05, cx + (x - cx) * 0.75, cy + (y - cy) * 1.02, x, y - 6); }); }
    for (const q of [0, 1]) { const L = (q ? QUILT : GREEN)[part], cx = HOME[q][0] * s, cy = HOME[q][1] * h; line(g, d ? dark(L.sand, 0.1) : L.sand, ww + 8, (c) => { c.moveTo(cx, cy); c.bezierCurveTo(cx + (foot[q] - cx) * 0.4, cy + h * 0.09, cx + (foot[q] - cx) * 0.7, cy + h * 0.09, foot[q], fy); }); }
  }
  for (const q of [0, 1]) { const L = (q ? QUILT : GREEN)[part], cx = HOME[q][0] * s, cy = HOME[q][1] * h; fill(g, oval(cx, cy, 104, 40), dark(L.sand, 0.1)); fill(g, oval(cx, cy - 4, 98, 36), light(L.sand, 0.25)); }
  const rim = ['#ff8fba', '#6cc4ef', '#ffcb3a', '#8bd48f', '#b79bf0'];
  pads.forEach(([x, y, q], i) => { const L = (q ? QUILT : GREEN)[part]; fill(g, oval(x, y + 1, 121, 36), q ? mix(rim[i % 5], part === 'nat' ? '#4a4796' : '#fffaf0', part === 'nat' ? 0.45 : 0.15) : dark(L.sand, 0.1)); fill(g, oval(x, y - 3, 114, 31), light(L.sand, 0.22)); });
  // Sne omkring isslottet
  const [rx, ry] = SPOTS.rim, white = part === 'nat' ? '#c4c9f0' : '#ffffff'; for (const [dx, dy, a, b] of [[0, -3, 124, 34], [-92, -12, 46, 18], [96, -10, 48, 17], [54, 14, 52, 16], [-50, 14, 56, 16]]) fill(g, oval(rx * s + dx, ry * h + dy, a, b), white);
}
/** Tegner en hel baggrund én gang i skærmens opløsning. */
export function sprite2(g: G, k: string, w: number, h: number, f: (q: G) => void) { g.save(); g.translate(w / 2, h / 2); sprite(g, k, w, h, (q) => { q.translate(-w / 2, -h / 2); f(q); }); g.restore(); }

/** Tegninger med mange streger har deres eget lærred, som fornyes på skift (ca. 20–30 gange i sekundet). */
export class Stamp {
  private c: HTMLCanvasElement | null = null; private at = -99;
  constructor(private w: number, private h: number, private foot: number, private zoom: number, private every: () => number, private f: (g: G) => void) {}
  draw(g: G, tick: number) {
    const q = quality * this.zoom, w = Math.ceil(this.w * q), h = Math.ceil(this.h * q); this.c ??= document.createElement('canvas');
    if (this.c.width !== w || this.c.height !== h) { this.c.width = w; this.c.height = h; this.at = -99; }
    const n = this.every(); if (tick - this.at >= n) { this.at = this.at < 0 ? tick - Math.floor(Math.random() * n) : tick; const m = this.c.getContext('2d')!; m.setTransform(1, 0, 0, 1, 0, 0); m.clearRect(0, 0, w, h); m.setTransform(q, 0, 0, q, (this.w / 2) * q, (this.h - this.foot) * q); m.save(); this.f(m); m.restore(); }
    g.drawImage(this.c, -this.w / 2, this.foot - this.h, this.w, this.h);
  }
  free() { if (this.c) this.c.width = this.c.height = 0; }
}

export { cast, landmark } from './marks';

// ---- Byggesten ----
export const dots = (g: G, w: number, h: number, c: string, n = 60) => { const r = seeded(3); g.fillStyle = c; for (let i = 0; i < n; i++) { g.beginPath(); g.arc(r() * w, r() * h, 5 + r() * 12, 0, TAU); g.fill(); } };
export function floor(g: G, w: number, h: number, y: number, c: string) {
  const gr = g.createLinearGradient(0, y, 0, h); gr.addColorStop(0, light(c, 0.12)); gr.addColorStop(1, dark(c, 0.08)); g.fillStyle = gr; g.fillRect(0, y, w, h - y);
  g.globalAlpha = 0.1; for (let i = 0; i < 5; i++) { const yy = y + (h - y) * ((i + 1) / 5.5); line(g, dark(c, 0.6), 3, (q) => { q.moveTo(0, yy); q.lineTo(w, yy); }); } g.globalAlpha = 1;
}
export function shelf(g: G, x: number, y: number, w: number, c = '#d9a066') {
  g.save(); g.globalAlpha *= 0.1; fill(g, box(x + 10, y + 16, w - 20, 26, 13), '#2e1f47'); g.restore(); for (const f of [0.12, 0.88]) clay(g, box(x + w * f - 9, y + 10, 18, 34, 6), dark(c, 0.15), y, y + 44, 2);
  clay(g, box(x, y, w, 22, 11), c, y, y + 22, 4);
}
export function bunting(g: G, w: number, y: number) {
  const n = Math.round(w / 74), cs = [PAL.red, PAL.yellow, PAL.blue, PAL.pink, PAL.green, PAL.purple], yy = (x: number) => y + Math.sin((x / w) * Math.PI * 3) ** 2 * 30;
  line(g, '#fffaf0', 4, (q) => { q.moveTo(0, yy(0)); for (let x = 0; x <= w; x += 12) q.lineTo(x, yy(x)); });
  for (let i = 0; i < n; i++) { const x = (i + 0.5) * (w / n); g.save(); g.translate(x, yy(x)); clay(g, poly(-23, 0, 23, 0, 0, 42), cs[i % 6], 0, 42, 3); g.restore(); }
}
export type Icon = 'home' | 'again' | 'check' | 'gear' | 'pages' | 'new' | 'stop' | 'play' | 'rec' | 'left' | 'right' | 'undo' | 'magic' | 'moon' | 'snow' | 'rainbow' | 'book' | 'trash' | 'big' | 'small' | 'flip';
/** Rund knap, 96 i diameter ved scale 1. */
export function button(g: G, k: Icon, c: string) {
  shadow(g, 0, 50, 52, 0.22); clay(g, circle(0, 0, 48), c, -48, 48, 7); const W = '#fffaf0';
  if (k === 'home') { fill(g, poly(-31, 0, 0, -30, 31, 0), W); line(g, W, 7, (q) => { q.moveTo(-28, -1); q.lineTo(0, -27); q.lineTo(28, -1); }); fill(g, box(-20, -4, 40, 28, 5), W); fill(g, box(-7, 7, 14, 17, [6, 6, 0, 0]), c); }
  else if (k === 'again') { line(g, W, 10, (q) => q.arc(0, 1, 22, -0.4, 4.6)); fill(g, poly(-6, -36, 18, -21, -6, -7), W); }
  else if (k === 'check') line(g, W, 12, (q) => { q.moveTo(-21, 2); q.lineTo(-5, 18); q.lineTo(23, -15); });
  else if (k === 'pages') { for (const [x, y, r] of [[-7, -5, -0.14], [6, 4, 0.08]]) { g.save(); g.translate(x, y); g.rotate(r); fill(g, box(-19, -23, 38, 46, 5), W); g.strokeStyle = c; g.lineWidth = 2.5; g.stroke(box(-19, -23, 38, 46, 5)); g.restore(); } g.save(); g.translate(8, 4); for (let i = 0; i < 5; i++) fill(g, circle(Math.cos(i * 1.257) * 8, Math.sin(i * 1.257) * 8, 5.5), PAL.pink); fill(g, circle(0, 0, 4.5), PAL.yellow); g.restore(); }
  else if (k === 'new') { fill(g, path((p) => { p.moveTo(-21, -28); p.lineTo(10, -28); p.lineTo(22, -15); p.lineTo(22, 28); p.lineTo(-21, 28); p.closePath(); }), W); line(g, c, 7, (q) => { q.moveTo(-10, 5); q.lineTo(11, 5); q.moveTo(0, -5); q.lineTo(0, 16); }); }
  else if (k === 'play') { g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = g.fillStyle = W; const t = poly(-12, -20, 22, 0, -12, 20); g.fill(t); g.stroke(t); }
  else if (k === 'rec') fill(g, circle(0, 0, 22), W);
  else if (k === 'stop') fill(g, box(-19, -19, 38, 38, 8), W);
  else if (k === 'left' || k === 'right') { const s = k === 'left' ? -1 : 1; line(g, W, 12, (q) => { q.moveTo(-s * 9, -20); q.lineTo(s * 13, 0); q.lineTo(-s * 9, 20); }); }
  else if (k === 'undo') { line(g, W, 10, (q) => { q.moveTo(-18, -6); q.bezierCurveTo(4, -24, 30, -6, 20, 20); }); fill(g, poly(-30, -4, -8, -24, -6, 8), W); }
  else if (k === 'magic') { line(g, W, 9, (q) => { q.moveTo(-20, 22); q.lineTo(6, -6); }); g.save(); g.translate(12, -13); g.beginPath(); for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2, r = i % 2 ? 8 : 18; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fillStyle = W; g.fill(); g.restore(); }
  else if (k === 'moon') fill(g, path((p) => { p.arc(0, 0, 25, 0.9, 5.2); p.quadraticCurveTo(-10, 0, 15.5, 19.6); }), W);
  else if (k === 'snow') { for (let i = 0; i < 3; i++) line(g, W, 6, (q) => { const a = (i * Math.PI) / 3; q.moveTo(Math.cos(a) * -25, Math.sin(a) * -25); q.lineTo(Math.cos(a) * 25, Math.sin(a) * 25); }); }
  else if (k === 'rainbow') { [W, 'rgba(255,250,240,.65)', W].forEach((v, i) => line(g, v, 7, (q) => q.arc(0, 14, 29 - i * 9, Math.PI, 0))); }
  else if (k === 'book') { clay(g, box(-28, -22, 27, 44, 5), W, -22, 22, 2); clay(g, box(1, -22, 27, 44, 5), W, -22, 22, 2); }
  else if (k === 'trash') { fill(g, path((p) => { p.moveTo(-17, -12); p.lineTo(17, -12); p.lineTo(13, 25); p.lineTo(-13, 25); p.closePath(); }), W); line(g, W, 7, (q) => { q.moveTo(-22, -19); q.lineTo(22, -19); q.moveTo(-6, -26); q.lineTo(6, -26); }); }
  else if (k === 'big' || k === 'small') line(g, W, 11, (q) => { q.moveTo(-20, 0); q.lineTo(20, 0); if (k === 'big') { q.moveTo(0, -20); q.lineTo(0, 20); } });
  else if (k === 'flip') { fill(g, poly(-6, -20, -6, 20, -30, 14), W); fill(g, poly(6, -20, 6, 20, 30, 14), W); }
  gloss(g, -18, -31, 13, 5, -0.4, 0.35);
}
