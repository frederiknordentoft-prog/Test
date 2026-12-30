import type { G } from '../engine/scene';
import { TAU, alpha, clamp, dark, light, mix, seeded } from '../engine/util';
import { box, circle, clay, fill, line, oval, path, poly, shadow } from '../art/kit';
import { SPOTS, tree } from '../art/places';
import type { Aarstid } from './tid';

/**
 * Verdenens kort. u = skærmbredder fra venstre (0–BRED), v = brøk af skærmens højde.
 * Skoven 0–0,8 · engen 0,8–1,7 · søen 1,7–2,3 · bakken 2,3–3. Alt bliver tegnet i dagslys; aften og nat lægges over.
 */
export const BRED = 3;
/** Så meget følger bjergene i det fjerne med, når verdenen ruller. */
export const FJERN = 0.42;
export const TOP = 0.185;
const bule = (x: number, c: number, b: number) => { const d = (x - c) / b; return Math.abs(d) < 1 ? (1 + Math.cos(d * Math.PI)) / 2 : 0; };
/** Landets overkant. */
export const kant = (u: number) => 0.372 + 0.007 * Math.sin(u * 5.3) - 0.018 * bule(u, 0.1, 0.8) + 0.014 * bule(u, 2, 0.45) - 0.075 * bule(u, 2.76, 0.5);
/** Størrelsen aftager op mod horisonten. */
export const dyb = (v: number) => 0.8 + 0.28 * clamp((v - 0.42) / 0.55);
export const SOE = { u: 2.0, v: 0.572, a: 0.29, b: 0.125 };
const SOEKANT: [number, number][] = [[1.71, 0.56], [1.755, 0.488], [1.87, 0.456], [2.0, 0.445], [2.13, 0.452], [2.245, 0.487], [2.295, 0.56], [2.25, 0.648], [2.12, 0.69], [1.97, 0.7], [1.83, 0.686], [1.74, 0.635]];
export const iSoe = (u: number, v: number, luft = 1.08) => ((u - SOE.u) / SOE.a) ** 2 + ((v - SOE.v) / SOE.b) ** 2 < luft * luft;
/** Stien gennem hele verdenen. */
const STI: [number, number][] = [[-0.1, 0.735], [0.12, 0.76], [0.335, 0.85], [0.5, 0.8], [0.66, 0.92], [0.86, 0.83], [1.02, 0.8], [1.19, 0.765], [1.4, 0.8], [1.6, 0.84], [1.8, 0.92], [1.99, 0.81], [2.17, 0.92], [2.34, 0.8], [2.6, 0.74], [2.82, 0.7], [3.1, 0.71]];
const GRENE: [number, number][][] = [[[1.19, 0.765], [1.2, 0.64], [1.19, 0.54]], [[2.34, 0.8], [2.4, 0.66], [2.47, 0.51]], [[2.34, 0.8], [2.37, 0.88], [2.43, 0.935]], [[0.335, 0.85], [0.37, 0.66], [0.47, 0.49]]];
/** Hvor langt er der til en sti? Bruges, så blomster ikke gror på den. */
export const paaSti = (u: number, v: number, m = 0.045) => [STI, ...GRENE].some((l) => l.some(([a, b], i) => { const n = l[i + 1]; if (!n) return false; for (let k = 0; k <= 6; k++) { const t = k / 6; if (Math.hypot(u - a - (n[0] - a) * t, (v - b - (n[1] - b) * t) * 0.8) < m) return true; } return false; }));

const FARVE: Record<Aarstid, { g: [string, string, string]; skov: string; bakke: string; loev: string; gran: string }> = {
  foraar: { g: ['#bdeaa6', '#98db85', '#7bc96e'], skov: '#5eb471', bakke: '#d3ea96', loev: '#6cc46a', gran: '#3f9e63' },
  sommer: { g: ['#b0e595', '#8ad676', '#6cc162'], skov: '#4fa866', bakke: '#d9e27f', loev: '#54b266', gran: '#358f5c' },
  efteraar: { g: ['#e0dd94', '#c8cf79', '#aabd68'], skov: '#a9a052', bakke: '#efd07a', loev: '#e79a45', gran: '#4f8f5e' },
  vinter: { g: ['#cfe6c0', '#b0d6a6', '#97c594'], skov: '#7db08d', bakke: '#d5dfb0', loev: '#8fbf8a', gran: '#4b8f6e' },
};
const SNE = ['#f8fbff', '#e8f0fb', '#d3dff2'];
export interface Udseende { aar: Aarstid; sne: number }
/** Løvets farve på træer og buske. */
export function loev(o: Udseende, i = 0, gran = false) { const f = FARVE[o.aar], c = gran ? f.gran : o.aar === 'foraar' && i % 3 === 1 ? '#f7b3cf' : o.aar === 'efteraar' ? ['#e79a45', '#dd6f4a', '#e9bd4e'][i % 3] : i % 3 === 2 ? light(f.loev, 0.1) : f.loev; return o.sne === 1 ? mix(c, '#dfeaf6', 0.28) : c; }

/** Blød kurve gennem punkter. */
export function kurve(p: Path2D | G, l: [number, number][], luk = false) {
  const n = l.length, P = (i: number) => (luk ? l[(i + n) % n] : l[clamp(i, 0, n - 1)]);
  p.moveTo(...P(0)); for (let i = 0; i < (luk ? n : n - 1); i++) { const [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)]; p.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]); }
  if (luk) p.closePath();
}
/** Sne på toppen af noget rundt: en hvid hætte. */
export const hue = (g: G, x: number, y: number, r: number) => { fill(g, path((p) => { p.moveTo(x - r, y); p.quadraticCurveTo(x - r * 0.9, y - r * 0.75, x, y - r * 0.8); p.quadraticCurveTo(x + r * 0.9, y - r * 0.75, x + r, y); p.quadraticCurveTo(x + r * 0.62, y + r * 0.22, x + r * 0.36, y - r * 0.05); p.quadraticCurveTo(x, y + r * 0.3, x - r * 0.34, y - r * 0.02); p.quadraticCurveTo(x - r * 0.66, y + r * 0.24, x - r, y); }), '#ffffff'); };

/** Bjerge, slotsbakke og fjerne skove. Fladen er (1 + (BRED − 1) · FJERN) skærme bred. */
export function fjernt(g: G, w: number, h: number, o: Udseende) {
  const W = w * (1 + (BRED - 1) * FJERN), hv = o.sne, r = seeded(4), B = h * 0.42;
  const bjerg = (x: number, y: number, b: number, c: string, top = 0.34) => {
    const p = poly(x - b, B, x - b * 0.42, y + (B - y) * 0.36, x - b * 0.2, y + (B - y) * 0.22, x, y, x + b * 0.24, y + (B - y) * 0.26, x + b * 0.5, y + (B - y) * 0.5, x + b, B), gr = g.createLinearGradient(0, y, 0, B); gr.addColorStop(0, light(c, 0.12)); gr.addColorStop(1, light(c, 0.55)); g.fillStyle = gr; g.fill(p);
    g.save(); g.clip(p); fill(g, poly(x, y, x + b * 0.24, y + (B - y) * 0.26, x + b * 0.5, y + (B - y) * 0.5, x + b, B, x + b * 0.1, B), 'rgba(80,80,150,.1)'); const s = y + (B - y) * (top + hv * 0.25); fill(g, poly(x - b, y - 5, x + b, y - 5, x + b * 0.32, s, x + b * 0.17, s - 16, x + b * 0.02, s + 9, x - b * 0.12, s - 14, x - b * 0.3, s + 4), 'rgba(255,255,255,.92)'); g.restore();
  };
  for (const [x, y, b] of [[0.62, 0.2, 0.2], [0.98, 0.15, 0.24], [1.24, 0.2, 0.2], [1.8, 0.16, 0.24]] as const) bjerg(x * w, y * h, b * w, '#a9b9e6');
  // Skovbryn til venstre og blide bakker resten af vejen
  const f = FARVE[o.aar], c = mix(mix(f.g[1], '#bfe0ee', 0.45), '#eef5ff', hv * 0.7);
  fill(g, path((p) => { p.moveTo(0, B); for (let x = 0; x <= W; x += 16) p.lineTo(x, h * (0.318 + 0.013 * Math.sin(x / 140) + 0.007 * Math.sin(x / 47))); p.lineTo(W, B); p.closePath(); }), c);
  for (let i = 0; i < 46; i++) { const x = r() * w * 0.62, y = h * (0.35 + r() * 0.02), s = 34 + r() * 40; fill(g, path((p) => { p.moveTo(x - s * 0.36, y); p.lineTo(x, y - s * 1.75); p.lineTo(x + s * 0.36, y); p.closePath(); }), mix(mix(f.gran, '#a9cfe0', 0.42 + r() * 0.16), '#f2f7ff', hv * 0.4)); }
  for (let i = 0; i < 26; i++) { const x = w * 0.66 + r() * (W - w * 0.66), y = h * (0.336 + r() * 0.02), s = 9 + r() * 9; fill(g, circle(x, y - s, s), mix(c, f.loev, 0.45)); fill(g, circle(x + s, y - s * 0.7, s * 0.8), mix(c, f.loev, 0.4)); }
}

/** Selve landet. Tegnes i skiver, så der aldrig ligger mere i hukommelsen, end der skal. */
export function land(g: G, w: number, h: number, o: Udseende) {
  const W = BRED * w, f = FARVE[o.aar], sne = o.sne === 1 ? 1 : 0, C = f.g.map((c, i) => mix(c, SNE[i], sne * 0.94)), r = seeded(12), X = (u: number) => u * w, Y = (v: number) => v * h;
  const flade = (dv: number) => path((p) => { p.moveTo(-10, h + 10); for (let u = -0.02; u <= BRED + 0.02; u += 0.02) p.lineTo(X(u), Y(kant(u) + dv)); p.lineTo(W + 10, h + 10); p.closePath(); });
  // Bagerste bakkekant med små træer
  const bag = mix(C[0], '#c5e6ee', 0.42); fill(g, path((p) => { p.moveTo(-10, h); for (let u = -0.02; u <= BRED + 0.02; u += 0.02) p.lineTo(X(u), Y(kant(u) - 0.02 - 0.012 * Math.sin(u * 9 + 1))); p.lineTo(W + 10, h); p.closePath(); }), bag);
  for (let i = 0; i < 40; i++) { const u = 0.74 + r() * 2.2, s = 0.24 + r() * 0.16; if (u > 1.7 && u < 2.3 && r() < 0.6) continue; tree(g, X(u), Y(kant(u) + 0.004), s, mix(loev(o, i, i % 3 > 0), bag, 0.35), i % 3 > 0); }
  const krop = flade(0), gr = g.createLinearGradient(0, Y(0.3), 0, h); gr.addColorStop(0, C[0]); gr.addColorStop(0.42, C[1]); gr.addColorStop(1, C[2]); g.fillStyle = gr; g.fill(krop);
  g.save(); g.clip(krop);
  // Egnenes egne farver glider over i hinanden
  const toning = (c: string, a: number, u0: number, u1: number, u2: number, u3: number) => { const q = g.createLinearGradient(X(u0), 0, X(u3), 0), L = u3 - u0; q.addColorStop(0, alpha(c, u0 < 0 ? a : 0)); q.addColorStop((u1 - u0) / L, alpha(c, a)); q.addColorStop((u2 - u0) / L, alpha(c, a)); q.addColorStop(1, alpha(c, u3 > BRED ? a : 0)); g.fillStyle = q; g.fillRect(X(u0), 0, X(L), h); };
  toning(mix(f.skov, '#a9c0de', sne * 0.75), sne ? 0.5 : 0.75, -0.1, 0, 0.62, 0.95); toning(mix('#f7e5b0', '#dce6f5', sne), 0.36, 1.5, 1.78, 2.22, 2.62); toning(mix(f.bakke, '#ffffff', sne * 0.8), 0.55, 2.2, 2.62, BRED, BRED + 0.1);
  // Bløde terrasser giver dybde
  for (const [dv, a] of [[0.1, 0.2], [0.25, 0.16], [0.42, 0.14]] as const) { const p = path((q) => { q.moveTo(-10, h + 10); for (let u = -0.02; u <= BRED + 0.02; u += 0.02) q.lineTo(X(u), Y(0.37 + dv + 0.022 * Math.sin(u * (3.1 + dv * 6) + dv * 40) + 0.008 * Math.sin(u * 13))); q.lineTo(W + 10, h + 10); q.closePath(); }), q = g.createLinearGradient(0, Y(0.35 + dv), 0, Y(0.52 + dv)); q.addColorStop(0, `rgba(255,255,240,${a * 1.5})`); q.addColorStop(1, 'rgba(255,255,240,0)'); g.fillStyle = q; g.fill(p); }
  // Kornmarken på bakken
  if (!sne) { const p = path((q) => kurve(q, [[2.72, 0.4], [2.84, 0.345], [3.04, 0.36], [3.06, 0.5], [2.9, 0.53], [2.76, 0.49]].map(([a, b]) => [X(a), Y(b)] as [number, number]), true)); fill(g, p, o.aar === 'foraar' ? '#cbe57f' : '#f3d271'); g.save(); g.clip(p); for (let i = -6; i < 26; i++) line(g, o.aar === 'foraar' ? 'rgba(120,180,80,.4)' : 'rgba(214,160,60,.45)', 5, (q) => { q.moveTo(X(2.66 + i * 0.022), Y(0.55)); q.quadraticCurveTo(X(2.7 + i * 0.022), Y(0.44), X(2.78 + i * 0.022), Y(0.32)); }); g.restore(); }
  // Skovbunden: skygge under kronerne, rødder og mos
  for (let i = 0; i < 22; i++) shadow(g, X(r() * 0.8), Y(0.42 + r() * 0.55), 110 + r() * 130, sne ? 0.06 : 0.11);
  g.restore();
  // Bageste skovrække står tæt
  for (let i = 0; i < 19; i++) { const u = -0.01 + i * 0.043 + r() * 0.014; if (u > 0.39 && u < 0.55) continue; const c = mix(loev(o, i, true), '#2b6b62', 0.16 + (i % 3) * 0.08); tree(g, X(u), Y(kant(u) + 0.022 + (i % 2) * 0.016), 0.72 + r() * 0.26, c, true); if (sne) for (const [y, q] of [[-137, 14], [-104, 19]]) hue(g, X(u), Y(kant(u) + 0.022 + (i % 2) * 0.016) + y * 0.84, q); }
  sti(g, w, h, sne); vand(g, w, h, sne);
  // Totter, småblomster og sten
  for (let i = 0; i < 330; i++) {
    const u = r() * BRED, v = 0.43 + r() * 0.56, x = X(u), y = Y(v), k = 0.6 + v * 0.6, q = r(); if (iSoe(u, v, 1.16) || paaSti(u, v, 0.04)) continue;
    if (q < 0.62) { g.globalAlpha = sne ? 0.3 : 0.42; line(g, sne ? '#9fb6d8' : dark(u < 0.8 ? f.skov : C[2], 0.2), 3 * k, (p) => { p.moveTo(x - 7 * k, y - 9 * k); p.quadraticCurveTo(x - 2, y - 3, x, y); p.quadraticCurveTo(x + 1, y - 7 * k, x + 7 * k, y - 10 * k); p.moveTo(x, y); p.lineTo(x, y - 12 * k); }); g.globalAlpha = 1; }
    else if (q < 0.86 && u > 0.8 && !sne) { for (let j = 0; j < 3; j++) { const a = x + (r() - 0.5) * 34, b = y + (r() - 0.5) * 14; fill(g, circle(a, b, 3.4 * k), '#ffffff'); fill(g, circle(a, b, 1.5 * k), '#ffd75e'); } }
    else if (q < 0.93) { shadow(g, x, y + 2, 13 * k, 0.2); clay(g, oval(x, y - 4 * k, 11 * k, 7 * k), sne ? '#dfe6f2' : '#c9c4d2', y - 11 * k, y + 3 * k, 2); }
    else if (u < 0.8) { clay(g, box(x - 3, y - 12, 6, 12, 3), '#fff6e6', y - 12, y, 1); clay(g, path((p) => { p.moveTo(x - 10, y - 10); p.quadraticCurveTo(x, y - 27, x + 10, y - 10); p.closePath(); }), i % 2 ? '#e2504e' : '#d9925a', y - 22, y - 10, 1.5); }
  }
  // Tøsne ligger i pletter, og ny sne i driver
  if (o.sne) for (let i = 0; i < (sne ? 60 : 46); i++) { const u = r() * BRED, v = 0.42 + r() * 0.56; if (iSoe(u, v, 1.3) || paaSti(u, v, 0.06)) continue; g.globalAlpha = sne ? 0.55 : 0.9; fill(g, oval(X(u), Y(v), 46 + r() * 90, 9 + r() * 14), '#ffffff'); g.globalAlpha = 1; }
}
function sti(g: G, w: number, h: number, sne: number) {
  const sand = mix('#f8e4b8', '#e9e6ea', sne * 0.75), rand = mix('#dcbf8b', '#c3cbdd', sne * 0.75), P = (l: [number, number][]) => l.map(([u, v]) => [u * w, v * h] as [number, number]), pads = Object.entries(SPOTS);
  for (const [b, c, dy] of [[50, rand, 3], [42, sand, 0]] as const) { for (const l of [STI, ...GRENE]) line(g, c, l === STI ? b : b * 0.78, (q) => { q.save(); q.translate(0, dy); kurve(q, P(l)); q.restore(); }); for (const [id, [u, v]] of pads) { const k = dyb(v) * (id === 'koekken' ? 1.32 : 1); fill(g, oval(u * w, v * h - 2 + dy, (b === 50 ? 116 : 110) * k, (b === 50 ? 34 : 30) * k), b === 50 ? rand : light(sand, 0.2)); } fill(g, oval(1.19 * w, 0.765 * h + dy, b * 2.2, b * 0.72), b === 50 ? rand : light(sand, 0.2)); }
  // Småsten i stien
  const r = seeded(31); for (let i = 0; i < 90; i++) { const l = STI, k = Math.floor(r() * (l.length - 1)), t = r(), u = l[k][0] + (l[k + 1][0] - l[k][0]) * t, v = l[k][1] + (l[k + 1][1] - l[k][1]) * t; g.globalAlpha = 0.35; fill(g, oval(u * w + r() * 20 - 10, v * h + r() * 18 - 9, 3 + r() * 5, 2 + r() * 3), rand); } g.globalAlpha = 1;
}
export const soepath = (w: number, h: number, k = 1) => path((p) => kurve(p, SOEKANT.map(([u, v]) => [(SOE.u + (u - SOE.u) * k) * w, (SOE.v + (v - SOE.v) * (1 + (k - 1) * 1.6)) * h] as [number, number]), true));
function vand(g: G, w: number, h: number, sne: number) {
  fill(g, soepath(w, h, 1.085), mix('#dcbf8b', '#c3cbdd', sne * 0.75)); fill(g, soepath(w, h, 1.07), mix('#fbecc6', '#f1f5fd', sne * 0.85)); const p = soepath(w, h), gr = g.createLinearGradient(0, h * 0.44, 0, h * 0.71); gr.addColorStop(0, sne ? '#bfe6f7' : '#a6e4f8'); gr.addColorStop(0.5, '#68c4ee'); gr.addColorStop(1, '#3fa6e2');
  fill(g, soepath(w, h, 1.018), '#d9f5fd'); g.fillStyle = gr; g.fill(p); g.save(); g.clip(p);
  const r = seeded(8); for (let i = 0; i < 30; i++) { const x = (1.72 + r() * 0.56) * w, y = (0.455 + r() * 0.24) * h, l = 14 + r() * 40; line(g, 'rgba(255,255,255,.3)', 3 + r() * 2, (q) => { q.moveTo(x - l, y); q.quadraticCurveTo(x, y - 5, x + l, y); }); }
  if (sne) for (let i = 0; i < 9; i++) { const x = (1.75 + r() * 0.5) * w, y = (0.47 + r() * 0.2) * h, a = 24 + r() * 30; clay(g, oval(x, y, a, a * 0.32), '#f4fbff', y - a * 0.3, y + a * 0.3, 4); }
  g.restore();
}

/** Blomsterbede: faste, spredte og aldrig oven i stier, steder eller vand. */
export function bede(w: number, h: number, optaget: [number, number][]) {
  const r = seeded(21), out: { x: number; y: number }[] = [];
  for (let i = 0; i < 9000 && out.length < 130; i++) {
    const u = 0.03 + r() * (BRED - 0.06), v = 0.47 + r() * 0.51, x = u * w, y = v * h;
    if (r() > (u > 0.8 && u < 1.7 ? 1 : 0.45) || iSoe(u, v, 1.2) || paaSti(u, v, 0.05)) continue;
    if (Object.values(SPOTS).some(([a, b]) => Math.abs(u - a) < 0.105 && v > b - 0.235 && v < b + 0.05) || optaget.some(([a, b]) => Math.abs(x - a * w) < 78 && y - b * h > -96 && y - b * h < 22) || out.some((o) => Math.hypot(o.x - x, (o.y - y) * 1.3) < 52)) continue;
    out.push({ x, y });
  }
  return out;
}
export { TAU };
