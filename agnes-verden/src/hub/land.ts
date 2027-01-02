import type { G } from '../engine/scene';
import { alpha, clamp, dark, light, mix, seeded } from '../engine/util';
import { circle, clay, fill, line, oval, path, poly } from '../art/kit';
import { hue, tree } from '../art/places';
export { hue };
import type { Aarstid } from './tid';

/**
 * Verdenens kort. u = skærmbredder fra venstre (0–BRED), v = brøk af skærmens højde.
 * Skoven 0–1 · engen 1–2 · legepladsen 2–3 · søen 3–4 · bakken 4–5. Alt bliver tegnet i dagslys; aften og nat lægges over.
 * Tre lag: spillene står forrest på hver sin skive (v ca. 0,87), de sjove ting i grupper bagved (v under 0,58), og landet er stille kulisse.
 */
export const BRED = 5;
/** Så meget følger bjergene i det fjerne med, når verdenen ruller. */
export const FJERN = 0.21;
export const TOP = 0.185;
const bule = (x: number, c: number, b: number) => { const d = (x - c) / b; return Math.abs(d) < 1 ? (1 + Math.cos(d * Math.PI)) / 2 : 0; };
/** Landets overkant. */
export const kant = (u: number) => 0.372 + 0.007 * Math.sin(u * 5.3) - 0.018 * bule(u, 0.1, 0.8) + 0.012 * bule(u, 3.5, 0.5) - 0.075 * bule(u, 4.74, 0.5);
/** Størrelsen aftager op mod horisonten: det bageste er godt halvt så stort som spillene forrest. */
export const dyb = (v: number) => 0.6 + 1.02 * clamp(v - 0.45, -0.1, 0.5);
export const SOE = { u: 3.5, v: 0.502, a: 0.33, b: 0.083 };
/** Søens bred: vinkel rundt om midten, så den følger SOE. */
const SOEKANT: [number, number][] = ([[-1, -0.1], [-0.84, -0.67], [-0.45, -0.93], [0, -1.02], [0.45, -0.96], [0.84, -0.68], [1.02, -0.1], [0.86, 0.61], [0.41, 0.94], [-0.1, 1.02], [-0.59, 0.91], [-0.9, 0.5]] as const).map(([a, b]) => [SOE.u + a * SOE.a, SOE.v + b * SOE.b]);
export const iSoe = (u: number, v: number, luft = 1.08) => ((u - SOE.u) / SOE.a) ** 2 + ((v - SOE.v) / SOE.b) ** 2 < luft * luft;
/** Stien går fra det første spil til det sidste. */
const STI: [number, number][] = [[0.33, 0.865], [0.56, 0.89], [0.79, 0.865], [1.01, 0.845], [1.22, 0.865], [1.49, 0.89], [1.765, 0.87], [2.01, 0.85], [2.25, 0.865], [2.5, 0.89], [2.75, 0.865], [3, 0.845], [3.25, 0.865], [3.5, 0.89], [3.75, 0.865], [3.99, 0.85], [4.23, 0.865], [4.49, 0.89], [4.74, 0.865]];
/** Ligger et punkt på stien? Bruges, så blomster ikke gror på den. */
const paaSti = (u: number, v: number, m = 0.045) => STI.some(([a, b], i) => { const n = STI[i + 1]; if (!n || u < a || u > n[0]) return false; return Math.abs(v - b - ((n[1] - b) * (u - a)) / (n[0] - a)) < m; });
/** Stille småtræer i baggrunden, der skiller skærmene ad. De gør ingenting, så de er dæmpede og uden ansigt. */
const LUND: [number, number, number, boolean][] = [[0.94, 0.452, 0.86, true], [0.985, 0.437, 0.7, false], [1.035, 0.447, 0.8, true], [1.945, 0.44, 0.72, false], [1.99, 0.455, 0.9, false], [2.04, 0.44, 0.66, true], [2.96, 0.442, 0.74, true], [3.005, 0.457, 0.88, false], [3.05, 0.44, 0.64, false], [3.965, 0.44, 0.72, true], [4.01, 0.455, 0.84, true], [4.05, 0.438, 0.66, false]];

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

/** Disen, der lægger sig over alt bag spillene. */
export const dis = (o: Udseende) => mix(FARVE[o.aar].g[0], o.sne === 1 ? '#f2f6fd' : '#eef8f4', o.sne === 1 ? 0.95 : 0.55);

/** Blød kurve gennem punkter. */
export function kurve(p: Path2D | G, l: [number, number][], luk = false) {
  const n = l.length, P = (i: number) => (luk ? l[(i + n) % n] : l[clamp(i, 0, n - 1)]);
  p.moveTo(...P(0)); for (let i = 0; i < (luk ? n : n - 1); i++) { const [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)]; p.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]); }
  if (luk) p.closePath();
}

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
  for (let i = 0; i < 18; i++) { const x = r() * w * 0.62, y = h * (0.35 + r() * 0.02), s = 34 + r() * 40; fill(g, path((p) => { p.moveTo(x - s * 0.36, y); p.lineTo(x, y - s * 1.75); p.lineTo(x + s * 0.36, y); p.closePath(); }), mix(mix(f.gran, '#b9dbe6', 0.7 + r() * 0.1), '#f2f7ff', hv * 0.4)); }
  for (let i = 0; i < 12; i++) { const x = w * 0.66 + r() * (W - w * 0.66), y = h * (0.336 + r() * 0.02), s = 9 + r() * 9; fill(g, circle(x, y - s, s), mix(c, f.loev, 0.3)); fill(g, circle(x + s, y - s * 0.7, s * 0.8), mix(c, f.loev, 0.26)); }
}

/** Selve landet. Tegnes i skiver, så der aldrig ligger mere i hukommelsen, end der skal. */
export function land(g: G, w: number, h: number, o: Udseende) {
  const W = BRED * w, f = FARVE[o.aar], sne = o.sne === 1 ? 1 : 0, C = f.g.map((c, i) => mix(c, SNE[i], sne * 0.94)), r = seeded(12), X = (u: number) => u * w, Y = (v: number) => v * h;
  const flade = (dv: number) => path((p) => { p.moveTo(-10, h + 10); for (let u = -0.02; u <= BRED + 0.02; u += 0.02) p.lineTo(X(u), Y(kant(u) + dv)); p.lineTo(W + 10, h + 10); p.closePath(); });
  // Bagerste bakkekant med små træer
  const bag = mix(C[0], '#c5e6ee', 0.42); fill(g, path((p) => { p.moveTo(-10, h); for (let u = -0.02; u <= BRED + 0.02; u += 0.02) p.lineTo(X(u), Y(kant(u) - 0.02 - 0.012 * Math.sin(u * 9 + 1))); p.lineTo(W + 10, h); p.closePath(); }), bag);
  for (let i = 0; i < 20; i++) { const u = 1.1 + r() * 3.4, s = 0.2 + r() * 0.12; if (u > 2.9 && u < 4.1) continue; tree(g, X(u), Y(kant(u) + 0.004), s, mix(loev(o, i, i % 3 > 0), bag, 0.55), i % 3 > 0); }
  const krop = flade(0), gr = g.createLinearGradient(0, Y(0.3), 0, h); gr.addColorStop(0, C[0]); gr.addColorStop(0.42, C[1]); gr.addColorStop(1, C[2]); g.fillStyle = gr; g.fill(krop);
  g.save(); g.clip(krop);
  // Egnenes egne farver glider over i hinanden
  const toning = (c: string, a: number, u0: number, u1: number, u2: number, u3: number) => { const q = g.createLinearGradient(X(u0), 0, X(u3), 0), L = u3 - u0; q.addColorStop(0, alpha(c, u0 < 0 ? a : 0)); q.addColorStop((u1 - u0) / L, alpha(c, a)); q.addColorStop((u2 - u0) / L, alpha(c, a)); q.addColorStop(1, alpha(c, u3 > BRED ? a : 0)); g.fillStyle = q; g.fillRect(X(u0), 0, X(L), h); };
  toning(mix(f.skov, '#a9c0de', sne * 0.75), 0.4, -0.1, 0, 0.7, 1.2); toning(mix('#f7e5b0', '#dce6f5', sne), 0.3, 2.8, 3.15, 3.85, 4.2); toning(mix(f.bakke, '#ffffff', sne * 0.8), 0.5, 3.9, 4.3, BRED, BRED + 0.1);
  // Bløde terrasser giver dybde
  for (const [dv, a] of [[0.1, 0.16], [0.26, 0.13]] as const) { const p = path((q) => { q.moveTo(-10, h + 10); for (let u = -0.02; u <= BRED + 0.02; u += 0.02) q.lineTo(X(u), Y(0.37 + dv + 0.018 * Math.sin(u * (3.1 + dv * 6) + dv * 40))); q.lineTo(W + 10, h + 10); q.closePath(); }), q = g.createLinearGradient(0, Y(0.35 + dv), 0, Y(0.52 + dv)); q.addColorStop(0, `rgba(255,255,240,${a * 1.5})`); q.addColorStop(1, 'rgba(255,255,240,0)'); g.fillStyle = q; g.fill(p); }
  // Kornmarken på bakken
  if (!sne) { g.globalAlpha = 0.6; const p = path((q) => kurve(q, [[4.6, 0.4], [4.72, 0.345], [4.95, 0.35], [5.06, 0.4], [5.05, 0.47], [4.84, 0.49], [4.66, 0.46]].map(([a, b]) => [X(a), Y(b)] as [number, number]), true)); fill(g, p, o.aar === 'foraar' ? '#cbe57f' : '#f3d98f'); g.save(); g.clip(p); for (let i = -6; i < 30; i++) line(g, o.aar === 'foraar' ? 'rgba(120,180,80,.25)' : 'rgba(214,160,60,.25)', 5, (q) => { q.moveTo(X(4.52 + i * 0.022), Y(0.55)); q.quadraticCurveTo(X(4.56 + i * 0.022), Y(0.44), X(4.64 + i * 0.022), Y(0.32)); }); g.restore(); g.globalAlpha = 1; }
  g.restore();
  // Skovbrynet og lundene falder næsten i ét med engen
  const roligt = (i: number, gran: boolean) => mix(loev(o, i, gran), C[1], gran ? 0.42 : 0.5);
  for (const [i, u] of [0.262, 0.535, 0.59, 0.655, 0.725].entries()) { const v = kant(u) + 0.02 + (i % 2) * 0.014; tree(g, X(u), Y(v), 0.62 + r() * 0.2, roligt(i, true), true, sne > 0); }
  for (const [i, [u, v, k, gran]] of LUND.entries()) tree(g, X(u), Y(v), k, roligt(i, gran), gran, sne > 0);
  sti(g, w, h, sne, C[2]); vand(g, w, h, sne);
  // Nogle få totter, så engen ikke er helt glat
  for (let i = 0; i < 110; i++) {
    const u = r() * BRED, v = 0.46 + r() * 0.52, x = X(u), y = Y(v), k = 0.5 + v * 0.5; if (iSoe(u, v, 1.3) || paaSti(u, v, 0.05)) continue;
    g.globalAlpha = 0.24; line(g, sne ? '#9fb6d8' : dark(C[2], 0.2), 3 * k, (p) => { p.moveTo(x - 7 * k, y - 9 * k); p.quadraticCurveTo(x - 2, y - 3, x, y); p.quadraticCurveTo(x + 1, y - 7 * k, x + 7 * k, y - 10 * k); }); g.globalAlpha = 1;
  }
  // Tøsne ligger i pletter, og ny sne i driver
  if (o.sne) for (let i = 0; i < (sne ? 34 : 60); i++) { const u = r() * BRED, v = 0.42 + r() * 0.56; if (iSoe(u, v, 1.3) || paaSti(u, v, 0.06)) continue; g.globalAlpha = sne ? 0.4 : 0.8; fill(g, oval(X(u), Y(v), 46 + r() * 90, 9 + r() * 12), '#ffffff'); g.globalAlpha = 1; }
}
function sti(g: G, w: number, h: number, sne: number, eng: string) { const l = STI.map(([u, v]) => [u * w, v * h] as [number, number]); line(g, mix(mix('#f8e4b8', '#e4e6f2', sne), eng, 0.45), 40, (q) => kurve(q, l)); }
export const soepath = (w: number, h: number, k = 1) => path((p) => kurve(p, SOEKANT.map(([u, v]) => [(SOE.u + (u - SOE.u) * k) * w, (SOE.v + (v - SOE.v) * (1 + (k - 1) * 1.6)) * h] as [number, number]), true));
function vand(g: G, w: number, h: number, sne: number) {
  fill(g, soepath(w, h, 1.085), mix('#dcbf8b', '#c3cbdd', sne * 0.75)); fill(g, soepath(w, h, 1.07), mix('#fbecc6', '#f1f5fd', sne * 0.85)); const p = soepath(w, h), gr = g.createLinearGradient(0, (SOE.v - SOE.b) * h, 0, (SOE.v + SOE.b) * h); gr.addColorStop(0, sne ? '#bfe6f7' : '#a6e4f8'); gr.addColorStop(0.5, '#68c4ee'); gr.addColorStop(1, '#3fa6e2');
  fill(g, soepath(w, h, 1.018), '#d9f5fd'); g.fillStyle = gr; g.fill(p); g.save(); g.clip(p);
  const r = seeded(8); for (let i = 0; i < 18; i++) { const x = (SOE.u + (r() * 2 - 1) * SOE.a) * w, y = (SOE.v + (r() * 2 - 1) * SOE.b) * h, l = 14 + r() * 40; line(g, 'rgba(255,255,255,.3)', 3 + r() * 2, (q) => { q.moveTo(x - l, y); q.quadraticCurveTo(x, y - 5, x + l, y); }); }
  if (sne) for (let i = 0; i < 6; i++) { const x = (SOE.u + (r() * 1.7 - 0.85) * SOE.a) * w, y = (SOE.v + (r() * 1.5 - 0.75) * SOE.b) * h, a = 20 + r() * 26; clay(g, oval(x, y, a, a * 0.32), '#f4fbff', y - a * 0.3, y + a * 0.3, 4); }
  g.restore();
}

/** Blomsterbede: små totter på tre med god plads imellem. optaget er kasser [x0, y0, x1, y1], hvor der står noget. */
export function bede(w: number, h: number, optaget: Kasse[]) {
  const r = seeded(21), t: { x: number; y: number }[] = [];
  for (let i = 0; i < 9000 && t.length < 30; i++) {
    const u = 0.03 + r() * (BRED - 0.06), v = 0.6 + r() * 0.37, x = u * w, y = v * h;
    if (Math.abs(u - Math.round(u)) < 0.045 || paaSti(u, v, 0.055) || t.some((o) => Math.hypot(o.x - x, (o.y - y) * 1.3) < 120) || optaget.some(([a, b, c, d]) => x > a - 62 && x < c + 62 && y > b - 12 && y - 44 < d + 12)) continue;
    t.push({ x, y });
  }
  return t.flatMap(({ x, y }) => [{ x: x - 20, y: y - 9 }, { x: x + 20, y: y - 6 }, { x, y: y + 8 }]);
}
export type Kasse = [number, number, number, number];
