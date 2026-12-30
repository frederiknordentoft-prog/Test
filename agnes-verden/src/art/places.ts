import type { G } from '../engine/scene';
import { TAU, dark, light, mix, seeded } from '../engine/util';
import type { GameId } from '../store';
import { animal, bear, monster } from './critters';
import { PAL, box, circle, clay, fill, gloss, line, oval, path, poly, shadow, sprite } from './kit';
import { bearThing, cake, candle, flame, loco } from './things';
import { drawWear } from './agnes';
import { folk } from './folk';
import { PONIES, pony } from './pony';

export type Part = 'dag' | 'aften' | 'nat';
export function dayPart(h = new Date().getHours()): Part { return h >= 20 || h < 6 ? 'nat' : h >= 17 ? 'aften' : 'dag'; }

const sky: Record<Part, [string, string, string]> = { dag: ['#8fd6f5', '#cdeef7', '#fdf3dc'], aften: ['#8f86d8', '#ffb79a', '#ffe3b0'], nat: ['#25235c', '#4a4796', '#8a7fc4'] };
const land: Record<Part, [string, string, string, string]> = { dag: ['#a9dfa0', '#8ed481', '#78c76d', '#f7e3b6'], aften: ['#b9c98a', '#a3c27a', '#8db56c', '#fbdcae'], nat: ['#4f7a86', '#456f76', '#3c646a', '#a79fb8'] };

export function grad(g: G, w: number, h: number, ...c: string[]) {
  const gr = g.createLinearGradient(0, 0, 0, h); c.forEach((v, i) => gr.addColorStop(i / (c.length - 1), v)); g.fillStyle = gr; g.fillRect(0, 0, w, h);
}
function hill(g: G, w: number, h: number, y: number, amp: number, n: number, ph: number, c: string) {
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

/** Steder i verdenen: skærmbredder fra venstre (verdenen er tre skærme bred) og brøk af højden. */
export const SPOTS: Record<GameId, [number, number]> = {
  bjorne: [0.335, 0.845], puslespil: [0.66, 0.93], mal: [1.02, 0.8], koekken: [1.19, 0.54], toj: [1.4, 0.8],
  musik: [1.8, 0.925], farver: [2.17, 0.925], kage: [2.43, 0.935], gaard: [2.47, 0.5], tog: [2.62, 0.74],
};
/** Her står Agnes, når hun er hjemme. */
export const AGNES_SPOT: [number, number] = [1.19, 0.775];

/** Engen på titelskærmen. Selve verdenen tegnes i src/hub/land.ts. */
export function hubBack(g: G, w: number, h: number, part: Part) {
  const [a, b, c] = land[part];
  grad(g, w, h * 0.42, ...sky[part]);
  const r = seeded(7);
  if (part === 'nat') for (let i = 0; i < 90; i++) { g.globalAlpha = 0.35 + r() * 0.6; fill(g, circle(r() * w, r() * h * 0.26, 1 + r() * 2.2), '#fff8dc'); }
  g.globalAlpha = 1;
  hill(g, w, h, h * 0.25, 26, 2.6, 0.6, mix(a, sky[part][1], 0.5));
  hill(g, w, h, h * 0.285, 20, 3.4, 2.4, a);
  for (let i = 0; i < 15; i++) { const x = (i + 0.3 + r() * 0.5) * (w / 15); tree(g, x, h * (0.292 + r() * 0.02), 0.36 + r() * 0.16, mix(b, '#2f8a5a', 0.35 + r() * 0.2), i % 3 !== 1); }
  hill(g, w, h, h * 0.33, 10, 2.2, 0.2, b);
  // Græstotter
  for (let i = 0; i < 70; i++) { const x = r() * w, y = h * (0.4 + r() * 0.58); g.globalAlpha = 0.45; line(g, dark(c, 0.16), 3, (q) => { q.moveTo(x - 6, y - 8); q.quadraticCurveTo(x - 2, y - 3, x, y); q.quadraticCurveTo(x + 1, y - 6, x + 6, y - 9); }); }
  g.globalAlpha = 1;
  const T: [number, number, number, boolean][] = [[0.025, 0.5, 0.8, false], [0.975, 0.51, 0.85, true], [0.255, 0.4, 0.62, true], [0.505, 0.375, 0.6, false], [0.752, 0.4, 0.66, true], [0.02, 0.87, 0.95, true], [0.985, 0.88, 0.9, false]];
  for (const [fx, fy, s, pine] of T) tree(g, fx * w, fy * h, s, mix(c, '#2f8a5a', pine ? 0.45 : 0.2), pine);
}
export const jig = (w: number, h: number, t: number, r: number, b: number, l: number, k = Math.min(w, h) * 0.17) => path((p) => {
  // Kanter med tapper: 0 = lige, 1 = ud, -1 = ind. Origo i midten.
  const x0 = -w / 2, y0 = -h / 2, x1 = w / 2, y1 = h / 2;
  const edge = (ax: number, ay: number, bx: number, by: number, s: number) => {
    if (s) {
      const mx = (ax + bx) / 2, my = (ay + by) / 2, L = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / L, uy = (by - ay) / L, nx = uy * s, ny = -ux * s;
      const P = (u: number, v: number): [number, number] => [mx + ux * u * k + nx * v * k, my + uy * u * k + ny * v * k];
      p.lineTo(...P(-0.55, 0)); p.bezierCurveTo(...P(-0.35, 0.35), ...P(-1, 0.55), ...P(-0.85, 1.05)); p.bezierCurveTo(...P(-0.65, 1.6), ...P(0.65, 1.6), ...P(0.85, 1.05)); p.bezierCurveTo(...P(1, 0.55), ...P(0.35, 0.35), ...P(0.55, 0));
    }
    p.lineTo(bx, by);
  };
  p.moveTo(x0, y0); edge(x0, y0, x1, y0, t); edge(x1, y0, x1, y1, r); edge(x1, y1, x0, y1, b); edge(x0, y1, x0, y0, l); p.closePath();
});

/** Vartegn, origo ved jorden, ca. 180 × 175. */
export function landmark(g: G, id: GameId, t: number, easel?: CanvasImageSource | null) {
  const s = (f: number, x: number, y: number, d: () => void) => { g.save(); g.translate(x, y); g.scale(f, f); d(); g.restore(); };
  shadow(g, 0, 0, 96, 0.2);
  // Alt, der ikke bevæger sig, tegnes én gang og genbruges
  const [bb, bh, by] = id === 'koekken' ? [262, 290, 105] : [250, 250, 90], still = (k: string, f: (q: G) => void) => { g.save(); g.translate(0, -by); sprite(g, 'lm' + id + k, bb, bh, (q) => { q.translate(0, by); f(q); }); g.restore(); };
  if (id === 'puslespil') {
    const c = [PAL.red, PAL.yellow, PAL.blue, PAL.green], z = 70, bob = Math.sin(t * 2.2) * 4;
    still('', (q) => { for (const [x, y, p, col] of [[-36, -38, jig(z, z, 1, 1, 0, 0), c[2]], [36, -38, jig(z, z, -1, 0, 0, -1), c[3]], [-36, -110, jig(z, z, 0, 1, -1, 0), c[0]]] as const) { q.save(); q.translate(x, y); clay(q, p, col, -35, 35, 5); q.restore(); } });
    g.save(); g.translate(42, -120 + bob); g.rotate(0.13 + Math.sin(t * 1.7) * 0.04); sprite(g, 'lmpz', 110, 110, (q) => clay(q, jig(z, z, 0, 0, 1, -1), c[1], -35, 35, 5)); g.restore();
  } else if (id === 'gaard') {
    still('', (q) => {
    clay(q, box(-76, -104, 152, 104, [4, 4, 8, 8]), '#e2504e', -104, 0, 6); for (const x of [-50, -25, 25, 50]) line(q, 'rgba(120,20,40,.18)', 3, (p) => { p.moveTo(x, -100); p.lineTo(x, -4); });
    clay(q, poly(-94, -96, -58, -146, 0, -172, 58, -146, 94, -96, 76, -92, 0, -92, -76, -92), '#6b5566', -172, -92, 5); fill(q, poly(-66, -98, -44, -132, 0, -152, 44, -132, 66, -98), '#ef6a63');
    clay(q, circle(0, -122, 15), '#fff6e6', -137, -107, 2); fill(q, circle(0, -122, 9.5), '#5a4a63');
    fill(q, box(-36, -80, 72, 80, [10, 10, 0, 0]), '#4a3a4f');
    });
    g.save(); g.beginPath(); g.rect(-36, -80, 72, 80); g.clip(); s(0.52, 0, 14, () => animal(g, 'ko', { t, open: 0 })); g.restore();
    still('d', (q) => {
    for (const d of [-1, 1]) { clay(q, box(d * 57 - 20, -80, 40, 80, 4), '#fff6e6', -80, 0, 2); fill(q, box(d * 57 - 14, -74, 28, 68, 3), '#e2504e'); line(q, '#fff6e6', 5, (p) => { p.moveTo(d * 57 - 14, -74); p.lineTo(d * 57 + 14, -6); p.moveTo(d * 57 + 14, -74); p.lineTo(d * 57 - 14, -6); }); }
    });
  } else if (id === 'tog') {
    for (let i = -4; i <= 4; i++) fill(g, box(i * 22 - 5, -7, 10, 15, 3), '#a9714b'); line(g, '#8d8798', 5, (q) => { q.moveTo(-100, -3); q.lineTo(100, -3); });
    s(0.68, 0, -4, () => loco(g, t * 0.9));
    for (let i = 0; i < 3; i++) { const p = (t * 0.45 + i / 3) % 1; g.globalAlpha *= 1; g.save(); g.globalAlpha *= (1 - p) * 0.8; fill(g, circle(53 - p * 46 + Math.sin(p * 6) * 6, -160 - p * 48, 8 + p * 13), '#ffffff'); g.restore(); }
  } else if (id === 'musik') {
    const cs = [PAL.red, PAL.orange, PAL.yellow, PAL.green, PAL.blue, PAL.purple];
    still('', (q) => {
    clay(q, box(-92, -34, 184, 24, 10), '#c98a55', -34, -10, 4); clay(q, box(-84, -96, 168, 20, 10), '#c98a55', -96, -76, 4);
    cs.forEach((c, i) => { const hh = 112 - i * 9; clay(q, box(-86 + i * 29, -52 - hh / 2, 26, hh, 9), c, -52 - hh / 2, -52 + hh / 2, 4); for (const y of [-86, -22]) fill(q, circle(-73 + i * 29, y, 3.4), '#fff6e6'); });
    });
    for (const d of [0, 1]) { const a = Math.max(0, Math.sin(t * 4 + d * Math.PI)) * 0.35; g.save(); g.translate(d ? 78 : -66, -150); g.rotate((d ? 0.6 : -0.6) - a * (d ? 1 : -1)); clay(g, box(-4, 0, 8, 62, 4), '#a9714b', 0, 62, 1); clay(g, circle(0, 62, 13), d ? PAL.pink : PAL.blue, 49, 75, 3); g.restore(); }
  } else if (id === 'farver') {
    // Farvemonstrene rører i troldmandens gryde
    const C = [PAL.red, PAL.orange, PAL.yellow, PAL.green, PAL.blue, PAL.purple], f = (t * 0.35) % 6, c = mix(C[Math.floor(f)], C[(Math.floor(f) + 1) % 6], f % 1);
    s(0.6, 62, -76, () => monster(g, 'blue', { t, seed: 3 })); s(0.68, -56, -82, () => monster(g, 'red', { t, open: 0.4 + Math.sin(t * 2) * 0.4, seed: 1 }));
    g.save(); g.translate(6, -96); g.rotate(Math.sin(t * 1.8) * 0.2); clay(g, box(-5, -62, 10, 82, 5), '#c98a55', -62, 20, 2); g.restore();
    still('g', (q) => { for (const x of [-34, 34]) clay(q, box(x - 7, -16, 14, 20, 6), '#4a3a63', -16, 4, 2); clay(q, path((p) => { p.moveTo(-58, -82); p.bezierCurveTo(-88, -30, -58, -6, 0, -6); p.bezierCurveTo(58, -6, 88, -30, 58, -82); p.closePath(); }), '#6b5a96', -82, -6, 7); gloss(q, -46, -48, 7, 17, 0.25, 0.3); clay(q, oval(0, -82, 68, 17), '#7d6bab', -99, -65, 3); });
    fill(g, oval(0, -83, 56, 11.5), dark(c, 0.12)); fill(g, oval(0, -81, 52, 9), c); g.save(); g.translate(40, -72); fill(g, path((p) => { p.moveTo(-9, -4); p.lineTo(-7, 18 + Math.sin(t) * 4); p.quadraticCurveTo(0, 27 + Math.sin(t) * 4, 7, 16 + Math.sin(t) * 4); p.lineTo(9, -6); p.closePath(); }), c); g.restore();
    for (let i = 0; i < 4; i++) { const p = (t * 0.5 + i * 0.27) % 1; g.save(); g.globalAlpha *= Math.min(1, (1 - p) * 2); const x = -32 + i * 21 + Math.sin(p * 7 + i) * 5, y = -84 - p * 46; fill(g, circle(x, y, 4 + p * 7), C[(i + Math.floor(t * 0.35)) % 6]); gloss(g, x - 2, y - 3, 2.4, 1.6); g.restore(); }
  } else if (id === 'toj') {
    for (const x of [-88, 88]) { clay(g, box(x - 7, -166, 14, 168, 6), '#a9714b', -166, 2, 3); clay(g, circle(x, -168, 10), '#ffcb3a', -178, -158, 2); }
    line(g, '#fffaf0', 4, (q) => { q.moveTo(-88, -152); q.quadraticCurveTo(0, -128, 88, -152); });
    const sw = Math.sin(t * 1.6) * 0.06;
    g.save(); g.translate(-46, -142); g.rotate(sw); s(0.62, 0, 48, () => sprite(g, 'lwj', 210, 190, (q) => drawWear(q, 'regnjakke'), 0.7)); g.restore(); g.save(); g.translate(42, -142); g.rotate(-sw); s(0.62, 0, 50, () => sprite(g, 'lwk', 210, 190, (q) => drawWear(q, 'sommerkjole'), 0.7)); g.restore();
    s(0.5, 0, -22, () => sprite(g, 'lwg', 230, 190, (q) => drawWear(q, 'gummistovler'), 0.6)); for (const x of [-62, -30, 26, 60]) clay(g, box(x - 4, -152, 8, 18, 3), PAL.pink, -152, -134, 1);
  } else if (id === 'bjorne') {
    s(0.66, -44, 0, () => bear(g, { t, seed: 2 }, '#a9714b')); s(0.5, 34, 2, () => bear(g, { t, seed: 4 }, '#c98a5a')); s(0.34, 84, 6, () => bear(g, { t, seed: 6 }, '#e0ae7c', () => { g.translate(0, -258); bearThing(g, 'hat', PAL.blue); }));
  } else if (id === 'mal') {
    for (const d of [-1, 1]) line(g, '#a9714b', 11, (q) => { q.moveTo(d * 14, -170); q.lineTo(d * 58, 0); }); line(g, '#8a5a3b', 9, (q) => { q.moveTo(0, -150); q.lineTo(0, -8); });
    clay(g, box(-78, -152, 156, 114, 10), '#c98a55', -152, -38, 4); fill(g, box(-68, -143, 136, 96, 5), '#fffdf6');
    if (easel) g.drawImage(easel, -68, -143, 136, 96);
    else { [PAL.red, PAL.orange, PAL.yellow, PAL.green, PAL.blue, PAL.purple].forEach((c, i) => line(g, c, 7, (q) => q.arc(0, -58, 64 - i * 7.2, Math.PI, 0))); }
    clay(g, box(-86, -42, 172, 12, 5), '#a9714b', -42, -30, 2); [PAL.red, PAL.yellow, PAL.blue].forEach((c, i) => clay(g, box(-40 + i * 32, -52, 24, 11, 4), c, -52, -41, 1));
  } else if (id === 'koekken') {
    // Røg af skorstenen, og sultne gæster i vinduet
    for (let i = 0; i < 4; i++) { const p = (t * 0.28 + i / 4) % 1; g.save(); g.globalAlpha *= Math.min(1, p * 6) * (1 - p) * 0.9; fill(g, circle(64 + Math.sin(p * 5 + i) * 9 + p * 16, -222 - p * 62, 9 + p * 17), '#ffffff'); g.restore(); }
    still('', (q) => {
      clay(q, box(48, -224, 32, 70, 5), '#d9785a', -224, -154, 3); for (const [x, y] of [[52, -208], [64, -196], [52, -184]]) fill(q, box(x, y, 12, 6, 2), 'rgba(255,240,220,.4)'); clay(q, box(42, -232, 44, 15, 6), '#fff0d8', -232, -217, 3);
      clay(q, box(-94, -122, 188, 122, [6, 6, 12, 12]), '#ffeccb', -122, 0, 6); fill(q, box(-94, -18, 188, 18, [0, 0, 12, 12]), '#d8b48c'); for (const x of [-74, -40, -4, 90]) fill(q, box(x - 18, -14, 26, 10, 4), 'rgba(255,250,240,.35)');
      fill(q, box(-80, -100, 106, 68, 8), '#8a4f3a'); const gl = q.createLinearGradient(0, -100, 0, -32); gl.addColorStop(0, '#ffb866'); gl.addColorStop(1, '#ffe9ad'); q.fillStyle = gl; q.fill(box(-75, -96, 96, 62, 6));
    });
    g.save(); g.beginPath(); g.rect(-75, -97, 96, 62); g.clip(); const op = (i: number) => 7 - Math.sin(t * 1.1 + i * 2.1) * 8, mums = (i: number) => (Math.sin(t * 1.1 + i * 2.1) > 0.4 ? 0.5 + Math.sin(t * 13) * 0.5 : 0);
    s(0.31, -53, -22 + op(0), () => monster(g, 'green', { t, seed: 2, open: mums(0) })); s(0.31, -13, -20 + op(1), () => folk(g, 'prinsesse', { t, seed: 4, open: mums(1) })); s(0.27, 0, -28 + op(2), () => pony(g, { t, seed: 1, open: mums(2) }, PONIES.enhjoerning)); g.restore();
    still('f', (q) => {
      // Tag af skæl, stribet markise, dør og urtekasse
      const tag = path((p) => { p.moveTo(-122, -112); p.quadraticCurveTo(-92, -146, -72, -190); p.quadraticCurveTo(-68, -200, -54, -200); p.lineTo(54, -200); p.quadraticCurveTo(68, -200, 72, -190); p.quadraticCurveTo(92, -146, 122, -112); p.quadraticCurveTo(118, -104, 104, -106); p.lineTo(-104, -106); p.quadraticCurveTo(-118, -104, -122, -112); });
      clay(q, tag, '#35b3ab', -200, -106, 6); q.save(); q.clip(tag); for (let j = 0; j < 5; j++) for (let i = -7; i < 8; i++) line(q, 'rgba(20,90,100,.2)', 3.5, (p) => p.arc(i * 22 + (j % 2) * 11, -194 + j * 21, 11, 0.1, Math.PI - 0.1)); q.restore(); clay(q, box(-62, -207, 124, 13, 6), '#ffcb3a', -207, -194, 3);
      clay(q, box(-88, -38, 122, 13, 6), '#c98a55', -38, -25, 3);
      for (let i = 0; i < 6; i++) clay(q, path((p) => { const x = -90 + i * 21; p.moveTo(x + 4, -118); p.lineTo(x + 25 - 4 + (i === 5 ? 0 : 4), -118); p.lineTo(x + 21, -92); p.arc(x + 10.5, -92, 10.5, 0, Math.PI); p.closePath(); }), i % 2 ? '#fffaf0' : '#ff6f78', -118, -82, 2);
      clay(q, box(42, -90, 44, 90, [22, 22, 3, 3]), '#c9764a', -90, 0, 4); fill(q, circle(64, -66, 11), '#ffe9ad'); line(q, '#a9603a', 3, (p) => { p.moveTo(64, -77); p.lineTo(64, -55); p.moveTo(53, -66); p.lineTo(75, -66); }); fill(q, circle(77, -38, 4), '#ffcb3a');
      for (let i = 0; i < 5; i++) { const x = -76 + i * 25; for (let k = 0; k < 5; k++) fill(q, circle(x + Math.cos(k * 1.257) * 5, -20 + Math.sin(k * 1.257) * 5, 4), i % 2 ? '#ff8fba' : '#fffaf0'); fill(q, circle(x, -20, 3.2), '#ffcb3a'); }
      // Skiltet: en pande med spejlæg
      q.save(); q.translate(0, -156); q.rotate(-0.5); clay(q, box(26, -6, 46, 12, 6), '#8a5a3b', -6, 6, 2); clay(q, circle(0, 0, 32), '#5a5570', -32, 32, 4); fill(q, circle(0, 0, 25), '#6d6886'); q.rotate(0.5); fill(q, path((p) => { p.moveTo(-18, -4); p.bezierCurveTo(-22, -20, 0, -22, 6, -16); p.bezierCurveTo(22, -16, 22, 2, 15, 8); p.bezierCurveTo(12, 22, -10, 18, -12, 12); p.bezierCurveTo(-20, 10, -20, 2, -18, -4); }), '#fffdf6'); clay(q, circle(0, 0, 9), '#ffc52e', -9, 9, 2); gloss(q, -3, -4, 3, 2); q.restore();
    });
  } else {
    still('', (q) => { q.scale(0.46, 0.46); cake(q); }); s(0.46, 0, -2, () => { for (const x of [-90, 0, 90]) { g.save(); g.translate(x, -250); sprite(g, 'lc' + x, 60, 140, (q) => candle(q, x ? PAL.blue : PAL.yellow), 0.6); g.translate(0, -56); flame(g, t + x); g.restore(); } });
  }
}

// ---- Baggrunde i spillene ----
const dots = (g: G, w: number, h: number, c: string, n = 60) => { const r = seeded(3); g.fillStyle = c; for (let i = 0; i < n; i++) { g.beginPath(); g.arc(r() * w, r() * h, 5 + r() * 12, 0, TAU); g.fill(); } };
function floor(g: G, w: number, h: number, y: number, c: string) {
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
export function gameBack(g: G, id: GameId, w: number, h: number) {
  if (id === 'farver') {
    grad(g, w, h, '#c9b8f2', '#f3d5ea', '#ffe9d2'); g.globalAlpha = 0.35; dots(g, w, h * 0.6, '#fffaf0', 50); g.globalAlpha = 1; hill(g, w, h, h * 0.62, 24, 3, 1, '#b79be0'); hill(g, w, h, h * 0.76, 16, 2.4, 3, '#9d7fd0');
    for (const [x, y, s, c] of [[0.05, 0.7, 1, PAL.pink], [0.96, 0.7, 1.15, PAL.orange], [0.2, 0.66, 0.6, PAL.yellow]] as const) { g.save(); g.translate(x * w, y * h); g.scale(s, s); clay(g, box(-14, -50, 28, 56, 10), '#fff6e6', -50, 6, 3); clay(g, path((p) => { p.moveTo(-58, -42); p.bezierCurveTo(-52, -118, 52, -118, 58, -42); p.quadraticCurveTo(0, -28, -58, -42); }), c, -102, -34, 5); for (const [a, b, r] of [[-26, -66, 8], [4, -80, 10], [28, -58, 7]]) fill(g, circle(a, b, r), 'rgba(255,250,240,.85)'); g.restore(); }
    shelf(g, w * 0.17, 306, w * 0.72, '#e0a56e');
  } else if (id === 'bjorne') {
    grad(g, w, h * 0.72, '#ffe2bd', '#ffd3a1'); g.globalAlpha = 0.3; for (let x = 0; x < w; x += 92) fill(g, box(x, 0, 46, h * 0.72, 0), '#ffeccf'); g.globalAlpha = 1; floor(g, w, h, h * 0.72, '#c98a5a'); clay(g, box(-10, h * 0.7, w + 20, 18, 4), '#fff6e6', h * 0.7, h * 0.7 + 18, 3);
    fill(g, oval(w * 0.57, h * 0.93, w * 0.4, 62), '#ff8f8a'); fill(g, oval(w * 0.57, h * 0.93, w * 0.36, 50), '#ffb3a6'); shelf(g, w * 0.17, 316, w * 0.72, '#b97a48');
  } else if (id === 'kage') {
    grad(g, w, h * 0.78, '#bfe6fb', '#fde2ef'); g.globalAlpha = 0.45; dots(g, w, h * 0.75, '#ffffff', 46); g.globalAlpha = 1; bunting(g, w, 62); shelf(g, w * 0.56 - 385, 326, 770, '#f0b7c9');
    clay(g, box(-40, h * 0.8, w + 80, h, 30), '#ff9fbf', h * 0.8, h * 1.1, 0); for (let x = 0; x < w + 60; x += 60) fill(g, circle(x, h * 0.8 + 4, 31), '#ffb7cf'); fill(g, box(-10, h * 0.76, w + 20, h * 0.045, 0), '#ffb7cf');
  } else if (id === 'tog') {
    grad(g, w, h * 0.6, '#9fdcf6', '#e4f6ee'); hill(g, w, h, h * 0.48, 34, 2.7, 0.4, '#b4e3a6'); hill(g, w, h, h * 0.6, 22, 3.3, 2, '#96d789'); for (const [x, y, s] of [[0.28, 0.6, 0.7], [0.62, 0.57, 0.6], [0.9, 0.61, 0.85]]) tree(g, x * w, y * h, s, '#5cb865', x < 0.5);
    hill(g, w, h, h * 0.72, 8, 2, 1, '#7fca72'); fill(g, box(-10, h - 74, w + 20, 90, 0), '#d8bd93'); for (let x = 6; x < w; x += 52) clay(g, box(x, h - 62, 26, 34, 5), '#a9714b', h - 62, h - 28, 2); clay(g, box(-10, h - 60, w + 20, 11, 3), '#9b95a8', h - 60, h - 49, 2);
  } else if (id === 'puslespil') {
    grad(g, w, h, '#cdeccd', '#e9f6d8', '#fdf4dc'); g.globalAlpha = 0.16; const r = seeded(9); for (let i = 0; i < 16; i++) { g.save(); g.translate(r() * w, r() * h); g.rotate(r() * 6); fill(g, jig(90, 90, 1, -1, 1, -1), i % 2 ? '#4fbf63' : '#3f9cf0'); g.restore(); } g.globalAlpha = 1; hill(g, w, h, h * 0.9, 8, 2, 0, '#a5dc9a');
  } else if (id === 'toj') {
    grad(g, w, h * 0.78, '#ffd9e6', '#ffe9dc'); g.globalAlpha = 0.5; const r = seeded(5); for (let i = 0; i < 40; i++) { const x = r() * w, y = r() * h * 0.75; fill(g, circle(x, y, 5), '#fffaf0'); } g.globalAlpha = 1; floor(g, w, h, h * 0.78, '#e3b581'); clay(g, box(-10, h * 0.765, w + 20, 16, 4), '#fffaf0', h * 0.765, h * 0.785, 2); fill(g, oval(w * 0.43, h * 0.925, 215, 46), '#9b8be0'); fill(g, oval(w * 0.43, h * 0.925, 185, 36), '#b9abf0');
    clay(g, box(w - 392, 104, 362, h - 210, 28), '#d9a066', 104, h - 106, 8); fill(g, box(w - 374, 122, 326, h - 246, 18), '#a8703f'); for (const y of [0.36, 0.63]) clay(g, box(w - 374, h * y + 24, 326, 13, 4), '#d9a066', h * y + 24, h * y + 37, 2);
  } else if (id === 'gaard') {
    grad(g, w, h * 0.55, '#8fd6f5', '#eaf7ea'); hill(g, w, h, h * 0.42, 22, 2.4, 1.2, '#b4e3a6');
    g.save(); g.translate(w * 0.79, h * 0.52); g.scale(1.35, 1.35); landmark(g, 'gaard', 0); g.restore(); tree(g, w * 0.6, h * 0.5, 0.9, '#5cb865'); tree(g, w * 0.96, h * 0.52, 1.1, '#4fae6a', true); hill(g, w, h, h * 0.53, 9, 2, 0, '#8ed481');
    for (let x = -10; x < w * 0.52; x += 62) clay(g, box(x, h * 0.42, 17, 104, [8, 8, 3, 3]), '#fff6e6', h * 0.42, h * 0.42 + 104, 2); for (const y of [0.45, 0.5]) clay(g, box(-10, h * y, w * 0.52, 14, 4), '#fff6e6', h * y, h * y + 14, 2);
  } else if (id === 'musik') {
    grad(g, w, h * 0.8, '#5b4a9e', '#a57fd0', '#ffb7c6'); const r = seeded(2); for (let i = 0; i < 40; i++) { g.globalAlpha = 0.3 + r() * 0.5; fill(g, circle(r() * w, r() * h * 0.5, 1.5 + r() * 3), '#fff3c4'); } g.globalAlpha = 1; floor(g, w, h, h * 0.76, '#d9925a');
    for (const d of [0, 1]) { g.save(); if (d) { g.translate(w, 0); g.scale(-1, 1); } for (let i = 0; i < 3; i++) clay(g, path((p) => { p.moveTo(i * 30 - 20, -10); p.lineTo(i * 30 + 34, -10); p.bezierCurveTo(i * 30 + 28, h * 0.4, 48 - i * 4, h * 0.5, 34 - i * 10, h * 0.78); p.lineTo(-20, h * 0.78); p.closePath(); }), i % 2 ? '#d8404f' : '#e85a62', 0, h * 0.78, 5); g.restore(); }
    for (let x = 0; x < w + 80; x += 82) clay(g, circle(x, -6, 52), '#e85a62', -50, 46, 5);
  } else { grad(g, w, h, '#ffe9c7', '#ffd9b0'); g.globalAlpha = 0.13; for (let y = 30; y < h; y += 54) line(g, '#a9714b', 3, (q) => { q.moveTo(0, y); q.bezierCurveTo(w * 0.3, y + 16, w * 0.6, y - 14, w, y + 6); }); g.globalAlpha = 1; }
}

export type Icon = 'home' | 'again' | 'check' | 'gear' | 'pages' | 'new' | 'stop';
/** Rund knap, 96 i diameter ved scale 1. */
export function button(g: G, k: Icon, c: string) {
  shadow(g, 0, 50, 52, 0.22); clay(g, circle(0, 0, 48), c, -48, 48, 7); const W = '#fffaf0';
  if (k === 'home') { fill(g, poly(-31, 0, 0, -30, 31, 0), W); line(g, W, 7, (q) => { q.moveTo(-28, -1); q.lineTo(0, -27); q.lineTo(28, -1); }); fill(g, box(-20, -4, 40, 28, 5), W); fill(g, box(-7, 7, 14, 17, [6, 6, 0, 0]), c); }
  else if (k === 'again') { line(g, W, 10, (q) => q.arc(0, 1, 22, -0.4, 4.6)); fill(g, poly(-6, -36, 18, -21, -6, -7), W); }
  else if (k === 'check') line(g, W, 12, (q) => { q.moveTo(-21, 2); q.lineTo(-5, 18); q.lineTo(23, -15); });
  else if (k === 'pages') { for (const [x, y, r] of [[-7, -5, -0.14], [6, 4, 0.08]]) { g.save(); g.translate(x, y); g.rotate(r); fill(g, box(-19, -23, 38, 46, 5), W); g.strokeStyle = c; g.lineWidth = 2.5; g.stroke(box(-19, -23, 38, 46, 5)); g.restore(); } g.save(); g.translate(8, 4); for (let i = 0; i < 5; i++) fill(g, circle(Math.cos(i * 1.257) * 8, Math.sin(i * 1.257) * 8, 5.5), PAL.pink); fill(g, circle(0, 0, 4.5), PAL.yellow); g.restore(); }
  else if (k === 'new') { fill(g, path((p) => { p.moveTo(-21, -28); p.lineTo(10, -28); p.lineTo(22, -15); p.lineTo(22, 28); p.lineTo(-21, 28); p.closePath(); }), W); line(g, c, 7, (q) => { q.moveTo(-10, 5); q.lineTo(11, 5); q.moveTo(0, -5); q.lineTo(0, 16); }); }
  gloss(g, -18, -31, 13, 5, -0.4, 0.35);
}
