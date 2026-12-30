import type { G } from '../engine/scene';
import { heartPath, starPath } from '../engine/particles';
import { PAL, box, circle, clay, fill, line, oval, path, sprite } from '../art/kit';
import { TAU, alpha, dark, light, mix, pick, rand } from '../engine/util';

export type Vaerktoej = 'pen' | 'spand' | 'glitter' | 'flowers' | 'spor' | 'stoev' | 'neon' | 'stamp' | 'klister' | 'eraser';
export const VAERKTOEJ: Vaerktoej[] = ['pen', 'spand', 'glitter', 'flowers', 'spor', 'stoev', 'neon', 'stamp', 'klister', 'eraser'];
/** Bakkens farver. 'rainbow' er alle på én gang. */
export const FARVER: [string, string][] = [['red', PAL.red], ['orange', PAL.orange], ['yellow', PAL.yellow], ['green', PAL.green], ['blue', PAL.blue], ['purple', PAL.purple], ['pink', PAL.pink], ['brown', PAL.brown], ['skin', '#ffcfa8'], ['black', '#3b2f4a'], ['white', '#ffffff'], ['rainbow', '']];
export const REGNBUE = [PAL.red, PAL.orange, PAL.yellow, PAL.green, PAL.blue, PAL.purple, PAL.pink];
/** Regnbuens farver i blød overgang, h = 0–360. */
export const regnbue = (h: number) => { const v = (((h % 360) + 360) % 360) / 360 * 7, i = Math.floor(v); return mix(REGNBUE[i % 7], REGNBUE[(i + 1) % 7], v - i); };
export const BREDDE: Record<Vaerktoej, [number, number, number]> = { pen: [12, 30, 56], spand: [12, 30, 56], glitter: [16, 34, 60], neon: [9, 18, 32], eraser: [34, 64, 104], flowers: [0.62, 1, 1.5], spor: [0.6, 1, 1.6], stoev: [0.7, 1, 1.5], stamp: [0.62, 1, 1.6], klister: [0.62, 1, 1.6] };

const GLIMMER = ['#ffd23f', '#ffffff', '#ff9ccb', '#7fe0ff', '#fff3a6', '#c9a6ff'];
/** Et fnug glimmer. Returnerer farven, hvis det er et af dem, der blinker bagefter. */
export function glimmer(g: G, x: number, y: number): string | null {
  const c = pick(GLIMMER), r = Math.random() < 0.28 ? rand(6.5, 4.4) : rand(3.4, 1.4); g.save(); g.translate(x, y); g.rotate(rand(TAU)); g.fillStyle = c; if (r > 4) starPath(g, r * 1.3); else { g.beginPath(); g.arc(0, 0, r * 0.7, 0, TAU); } g.fill(); g.restore(); return Math.random() < 0.16 ? c : null;
}

/** Fem slags blomster og et blad til blomsterpenslen, ca. 60 i diameter. */
export function groed(g: G, nr: number, c: string) {
  sprite(g, `mal-groed-${nr}-${c}`, 84, 84, (q) => {
    const rundt = (n: number, f: () => void) => { for (let i = 0; i < n; i++) { q.save(); q.rotate((i / n) * TAU); f(); q.restore(); } };
    if (nr < 0) { const b = path((p) => { p.moveTo(0, 0); p.bezierCurveTo(-17, -10, -15, -30, 0, -40); p.bezierCurveTo(15, -30, 17, -10, 0, 0); }); clay(q, b, nr === -1 ? '#5fc26c' : '#8ad46a', -40, 0, 3); line(q, 'rgba(40,110,60,.4)', 2.5, (p) => { p.moveTo(0, -4); p.lineTo(0, -30); }); return; }
    if (nr === 0) { rundt(5, () => clay(q, circle(0, -16, 13), c, -30, -2, 2)); clay(q, circle(0, 0, 9), c === PAL.yellow ? PAL.orange : PAL.yellow, -9, 9, 2); }
    else if (nr === 1) { rundt(8, () => fill(q, oval(0, -18, 7, 14), c)); rundt(8, () => fill(q, oval(0, -14, 2.4, 8), alpha(dark(c, 0.3), 0.35))); clay(q, circle(0, 0, 10), '#fff3b8', -10, 10, 2); }
    else if (nr === 2) { clay(q, path((p) => { p.moveTo(-20, -18); p.quadraticCurveTo(-24, 20, 0, 22); p.quadraticCurveTo(24, 20, 20, -18); p.lineTo(8, -6); p.lineTo(0, -22); p.lineTo(-8, -6); p.closePath(); }), c, -22, 22, 4); }
    else if (nr === 3) { rundt(5, () => { q.save(); q.translate(0, -15); q.beginPath(); heartPath(q, 12); q.fillStyle = c; q.fill(); q.restore(); }); fill(q, circle(0, 0, 7), '#fffaf0'); fill(q, circle(0, 0, 4), PAL.orange); }
    else { for (const [r, l] of [[26, 0], [18, 0.22], [10, 0.45]]) { q.save(); q.rotate(r); rundt(6, () => fill(q, circle(0, -r * 0.5, r * 0.55), light(c, l))); q.restore(); } fill(q, circle(0, 0, 5), PAL.yellow); }
  }, 1.4);
}
export const SPOR = ['kat', 'fugl', 'hov', 'bjoern', 'froe'] as const;
/** Ét fodspor, der peger opad, ca. 44 højt. s = venstre eller højre fod. */
export function fodspor(g: G, art: (typeof SPOR)[number], s: number, c: string) {
  g.fillStyle = g.strokeStyle = c; const o = (x: number, y: number, a: number, b: number, r = 0) => { g.beginPath(); g.ellipse(x * s, y, a, b, r * s, 0, TAU); g.fill(); };
  if (art === 'kat') { o(0, 8, 13, 11); o(-14, -6, 5.5, 7, -0.4); o(-5, -13, 5.5, 7.5, -0.1); o(6, -13, 5.5, 7.5, 0.1); o(15, -5, 5.5, 7, 0.4); }
  else if (art === 'bjoern') { o(0, 7, 17, 13); for (const [i, x] of [-16, -8, 0, 8, 16].entries()) { o(x, -11 - (i === 2 ? 4 : i % 4 ? 2.5 : 0), 4.6, 5.6); o(x * 1.12, -21 - (i === 2 ? 4 : i % 4 ? 2.5 : 0), 1.8, 3.4); } }
  else if (art === 'fugl') { g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); for (const x of [-14, 0, 14]) { g.moveTo(0, 12); g.lineTo(x, x ? -10 : -18); } g.moveTo(0, 12); g.lineTo(0, 21); g.stroke(); }
  else if (art === 'hov') for (const q of [-1, 1]) { g.beginPath(); g.moveTo(q * 3, -19); g.bezierCurveTo(q * 18, -14, q * 18, 14, q * 9, 18); g.quadraticCurveTo(q * 3, 18, q * 3, 8); g.closePath(); g.fill(); }
  else { g.lineWidth = 5; g.lineCap = 'round'; for (const x of [-17, -6, 7, 18]) { g.beginPath(); g.moveTo(0, 12); g.lineTo(x, -12 - (18 - Math.abs(x)) * 0.4); g.stroke(); o(x * s, -13 - (18 - Math.abs(x)) * 0.4, 4.6, 4.6); } o(0, 12, 8, 8); }
}
/** Glorien om neonstregen. Lægges tæt, så den bliver til ét blødt lys. */
export function neonskaer(g: G, c: string, r: number) {
  const k = r / 40; g.save(); g.scale(k, k); sprite(g, 'mal-neon-' + c, 84, 84, (q) => { const gr = q.createRadialGradient(0, 0, 0, 0, 0, 40); gr.addColorStop(0, alpha(c, 0.24)); gr.addColorStop(0.45, alpha(c, 0.08)); gr.addColorStop(1, alpha(c, 0)); q.fillStyle = gr; q.fillRect(-42, -42, 84, 84); }); g.restore();
}
export const STOEV = ['#ffd23f', '#fff3a6', '#ffffff', '#ffb0d6', '#a9e4ff', '#d3bcff'];

/** Værktøjets billede i bakken. c er den valgte farve ('' = regnbue). */
export function vaerktoejsbillede(g: G, k: Vaerktoej, c: string, t: number) {
  const farve = c || regnbue(t * 90), skaft = (f: string) => { clay(g, box(-11, -4, 22, 54, [4, 4, 11, 11]), f, -4, 50, 3); };
  if (k === 'pen') { g.rotate(0.35); clay(g, box(-13, -14, 26, 64, [5, 5, 10, 10]), '#fffaf0', -14, 50, 3); fill(g, box(-13, 14, 26, 24, 0), farve); clay(g, path((p) => { p.moveTo(-12, -14); p.lineTo(-6, -32); p.lineTo(6, -32); p.lineTo(12, -14); p.closePath(); }), '#e9dfd0', -32, -14, 2); fill(g, path((p) => { p.moveTo(-6, -32); p.quadraticCurveTo(-5, -47, 0, -48); p.quadraticCurveTo(5, -47, 6, -32); p.closePath(); }), farve); }
  else if (k === 'spand') { g.rotate(-0.4); line(g, '#9aa7bd', 5, (q) => q.arc(0, -16, 27, Math.PI * 1.05, Math.PI * 1.95)); clay(g, path((p) => { p.moveTo(-31, -16); p.lineTo(31, -16); p.lineTo(24, 38); p.quadraticCurveTo(0, 46, -24, 38); p.closePath(); }), '#c8d3e6', -16, 44, 5); fill(g, oval(0, -16, 31, 10), farve); fill(g, path((p) => { p.moveTo(-31, -16); p.bezierCurveTo(-38, 6, -44, 14, -36, 26); p.bezierCurveTo(-28, 26, -24, 6, -14, -7); p.closePath(); }), farve); }
  else if (k === 'glitter') { clay(g, box(-21, -18, 42, 64, 10), light(farve, 0.25), -18, 46, 5); fill(g, box(-21, 2, 42, 28, 0), 'rgba(255,255,255,.4)'); clay(g, box(-18, -36, 36, 20, [9, 9, 2, 2]), '#fffaf0', -36, -16, 3); for (const x of [-9, 0, 9]) fill(g, circle(x, -28, 2.4), '#9a8fb0'); for (let i = 0; i < 6; i++) { const a = Math.abs(Math.sin(t * 2.4 + i * 1.3)); g.save(); g.translate([-10, 9, -2, 14, -30, 30][i], [6, 14, 26, 34, -34, -18][i]); g.scale(a, a); starPath(g, 7, 0.34, 4); g.fillStyle = i > 3 ? '#ffcf3a' : '#fff'; g.fill(); g.restore(); } }
  else if (k === 'flowers') { skaft('#5fae5c'); clay(g, box(-13, -14, 26, 14, 3), PAL.yellow, -14, 0, 2); g.save(); g.translate(0, -28); g.scale(0.86, 0.86); g.rotate(Math.sin(t * 1.8) * 0.15); groed(g, 0, c || PAL.pink); g.restore(); }
  else if (k === 'spor') { for (const [x, y, s, r] of [[-15, 24, -1, 0.1], [15, 0, 1, 0.3], [-10, -26, -1, 0.2]]) { g.save(); g.translate(x, y); g.rotate(r); g.scale(0.86, 0.86); fodspor(g, 'kat', s, farve); g.restore(); } }
  else if (k === 'stoev') { for (let i = 0; i < 7; i++) { const p = (t * 0.45 + i / 7) % 1; g.save(); g.translate(Math.sin(i * 2.4) * 25, -14 + p * 58); g.globalAlpha *= Math.min(1, (1 - p) * 3); g.rotate(p * 3 + i); starPath(g, 6 + (i % 3) * 2); g.fillStyle = STOEV[i % 3 ? i % 6 : 0]; g.strokeStyle = 'rgba(190,130,20,.35)'; g.lineWidth = 1.5; g.fill(); g.stroke(); g.restore(); } g.save(); g.translate(0, -26); clay(g, path((p) => { p.moveTo(-28, 6); p.bezierCurveTo(-46, 2, -36, -20, -20, -14); p.bezierCurveTo(-14, -30, 14, -28, 16, -13); p.bezierCurveTo(34, -20, 44, 4, 26, 7); p.closePath(); }), '#e6dcff', -26, 7, 4); g.restore(); }
  else if (k === 'neon') { clay(g, box(-40, -40, 80, 80, 18), '#2d2350', -40, 40, 5); const f = c === '#3b2f4a' ? '#7fe0ff' : farve; g.save(); g.globalAlpha *= 0.75 + 0.25 * Math.sin(t * 5); for (const [w, a] of [[17, 0.22], [11, 0.4], [6, 1]]) line(g, alpha(f, a), w, (q) => { q.moveTo(-23, 9); q.bezierCurveTo(-14, -34, -2, -26, 0, 0); q.bezierCurveTo(3, 26, 16, 24, 23, -11); }); line(g, light(f, 0.75), 2.6, (q) => { q.moveTo(-23, 9); q.bezierCurveTo(-14, -34, -2, -26, 0, 0); q.bezierCurveTo(3, 26, 16, 24, 23, -11); }); g.restore(); }
  else if (k === 'eraser') { g.rotate(-0.5); clay(g, box(-40, -23, 80, 46, 12), '#ff9db8', -23, 23, 6); fill(g, box(-4, -23, 44, 46, [0, 12, 12, 0]), '#7fb5f2'); }
}
