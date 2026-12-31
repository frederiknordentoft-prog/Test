/** Tegninger til Killingebussen og Lige mange til alle. */
import type { G } from '../engine/scene';
import { TAU, dark, light, seeded } from '../engine/util';
import { INK, PAL, box, circle, clay, fill, line, oval, path, poly, shadow, sprite } from './kit';
import { food } from './things';
import { at, cottage, crown, glow, land, puff, rose, softTree, sprinkle, star, tufts, wash } from './envs';

// ---- Killingebussen ----
/** Bussens mål. Origo på vejen midt under bussen. Ruderne er en tier: fem oppe og fem nede. */
export const BUS = { w: 790, hoej: 392, r: 52, dx: 116, x0: -314, oppe: -300, nede: -166, doer: 262 };
export const rude = (i: number) => ({ x: BUS.x0 + (i % 5) * BUS.dx, y: i < 5 ? BUS.oppe : BUS.nede });
export const BUSFARVER = ['#ff6f61', '#3fa7e8', '#4fbf83', '#f7b32e', '#a47be0'];
const krop = () => path((p) => { p.moveTo(-388, -346); p.lineTo(300, -346); p.quadraticCurveTo(332, -346, 338, -316); p.lineTo(352, -214); p.quadraticCurveTo(394, -204, 394, -160); p.lineTo(394, -62); p.quadraticCurveTo(394, -38, 370, -38); p.lineTo(-372, -38); p.quadraticCurveTo(-394, -38, -394, -62); p.lineTo(-394, -340); p.quadraticCurveTo(-394, -346, -388, -346); });
/** Bag ruderne: lyst tapet og sæder. */
export const busInde = (g: G) => sprite(g, 'bus-inde', 800, 340, (q) => {
  q.translate(0, 194); fill(q, box(-384, -340, 712, 280, 20), '#7a5a78'); for (let i = 0; i < 10; i++) { const { x, y } = rude(i); q.save(); q.beginPath(); q.rect(x - 52, y - 52, 104, 104); q.clip(); wash(q, 1, 0, 0, '#fff'); fill(q, box(x - 60, y - 60, 120, 120, 0), '#ffe9c9'); for (let k = -2; k < 3; k++) fill(q, box(x + k * 24 - 4, y - 60, 8, 120, 0), 'rgba(255,190,120,.35)'); clay(q, box(x - 34, y + 8, 68, 60, 18), '#8f7fd0', y + 8, y + 68, 4); q.restore(); }
  // Døråbningen og førerhuset
  fill(q, box(312, -204, 74, 90, 10), '#cdeaf3');
  fill(q, box(BUS.doer - 42, -214, 84, 166, 14), '#5b4668'); fill(q, box(BUS.doer - 30, -70, 60, 22, 6), '#8d7597');
});
/** Karossen med huller til ruder, dør og førerrude. */
export const busKrop = (g: G, c: string) => sprite(g, 'bus-krop' + c, 840, 380, (q) => {
  q.translate(0, 190); const k = krop(); clay(q, k, c, -346, -38, 10); q.save(); q.clip(k); fill(q, box(-400, -238, 760, 16, 0), light(c, 0.72)); fill(q, box(-400, -104, 800, 14, 0), light(c, 0.72)); fill(q, box(-400, -62, 800, 30, 0), dark(c, 0.2)); q.restore();
  const hul = (f: () => void) => { q.save(); q.globalCompositeOperation = 'destination-out'; f(); q.restore(); };
  for (let i = 0; i < 10; i++) { const { x, y } = rude(i); fill(q, box(x - 54, y - 52, 108, 104, 26), '#fffaf0'); hul(() => fill(q, box(x - 46, y - 45, 92, 90, 20), '#000')); }
  fill(q, box(BUS.doer - 48, -218, 92, 176, 20), '#fffaf0'); hul(() => fill(q, box(BUS.doer - 40, -210, 76, 164, 14), '#000'));
  fill(q, path((p) => { p.moveTo(318, -200); p.lineTo(346, -200); p.quadraticCurveTo(384, -198, 384, -160); p.lineTo(384, -118); p.lineTo(318, -118); p.closePath(); }), '#fffaf0'); hul(() => fill(q, path((p) => { p.moveTo(325, -192); p.lineTo(346, -192); p.quadraticCurveTo(377, -190, 377, -158); p.lineTo(377, -125); p.lineTo(325, -125); p.closePath(); }), '#000'));
  for (const [x, y, r] of [[381, -84, 14], [-386, -84, 9]]) { clay(q, circle(x, y, r), x > 0 ? '#fff0a8' : '#ff8a80', y - r, y + r, 3); }
  // Poteaftryk på siden
  for (const [x, y, a] of [[-200, -84, -0.2], [30, -80, 0.2]]) { q.save(); q.translate(x, y); q.rotate(a); q.globalAlpha = 0.5; const w = light(c, 0.8); fill(q, oval(0, 5, 11, 9), w); for (const [u, v] of [[-12, -5], [-4.5, -12], [4.5, -12], [12, -5]]) fill(q, circle(u, v, 4.2), w); q.restore(); }
});
/** Taget, som kan tages af. */
export const busTag = (g: G, c: string) => sprite(g, 'bus-tag' + c, 780, 90, (q) => { clay(q, path((p) => { p.moveTo(-372, 26); p.quadraticCurveTo(-374, -8, -330, -12); p.lineTo(270, -12); p.quadraticCurveTo(312, -10, 322, 26); p.closePath(); }), light(c, 0.35), -14, 26, 7); for (const x of [-190, 60]) clay(q, box(x, -26, 96, 18, 8), '#fffaf0', -26, -8, 3); });
export const gardin = (g: G, i: number, k: number) => { if (k <= 0.01) return; const { x, y } = rude(i), H = 94 * k; g.save(); g.beginPath(); g.rect(x - 50, y - 48, 100, H + 14); g.clip(); g.translate(x, y - 48 + H - 47); sprite(g, 'bus-gardin', 110, 130, (q) => { fill(q, box(-48, -52, 96, 99, 4), '#ffd9e6'); for (let n = 0; n < 6; n++) fill(q, box(-48 + n * 17, -52, 8, 99, 0), '#ffb9d2'); clay(q, box(-50, 40, 100, 9, 4), '#ff8fba', 40, 49, 2); line(q, '#c98a55', 2.5, (p) => { p.moveTo(0, 49); p.lineTo(0, 54); }); clay(q, circle(0, 57, 5), '#ffcb3a', 52, 62, 1); }); g.restore(); };
export const busHjul = (g: G, x: number, a: number) => { g.save(); g.translate(x, -BUS.r + 4); sprite(g, 'bus-hjulkasse', 150, 130, (q) => { fill(q, path((p) => { p.arc(0, 0, 62, Math.PI, 0); p.lineTo(62, 14); p.lineTo(-62, 14); p.closePath(); }), '#4b3a5a'); }); g.rotate(a); sprite(g, 'bus-hjul', 120, 120, (q) => { clay(q, circle(0, 0, BUS.r), '#51466b', -BUS.r, BUS.r, 5); clay(q, circle(0, 0, 29), '#fffaf0', -29, 29, 3); for (let i = 0; i < 5; i++) { q.save(); q.rotate((i / 5) * TAU); fill(q, circle(0, -17, 5), '#c9bfe0'); q.restore(); } clay(q, circle(0, 0, 9), '#ffcb3a', -9, 9, 2); }); g.restore(); };
/** Dørens to fløje. k = hvor åben den er. */
export const busDoer = (g: G, c: string, k: number) => { for (const s of [-1, 1]) { g.save(); g.translate(BUS.doer - 2 + s * 38, -128); g.scale(1 - k * 0.8, 1); g.translate(-s * 19, 0); sprite(g, 'bus-floej' + c, 44, 170, (q) => { clay(q, box(-19, -82, 38, 164, 6), light(c, 0.2), -82, 82, 3); fill(q, box(-12, -70, 24, 92, 8), '#bfe6f5'); fill(q, poly(-12, -30, 12, -62, 12, -44, -12, -12), 'rgba(255,255,255,.55)'); }); g.restore(); } };
/** Lastbilen, der holder foran døren, så man ikke kan se, hvor mange der stiger på. Origo på vejen. */
export const lastbil = (g: G, a: number) => {
  sprite(g, 'bus-lastbil', 460, 620, (q) => { shadow(q, 0, 2, 210, 0.3); clay(q, box(-150, -262, 330, 222, 20), '#fff0d6', -262, -40, 8); fill(q, box(-150, -84, 330, 18, 0), '#ffb347'); q.save(); q.translate(16, -166); for (const [x, y, r, c] of [[-52, 12, 40, '#ff8fba'], [8, -20, 44, '#7fc3f7'], [56, 22, 38, '#ffcb3a']] as const) { clay(q, circle(x, y, r), c, y - r, y + r, 4); for (let i = 0; i < 3; i++) line(q, dark(c, 0.16), 3, (p) => p.ellipse(x, y, r * 0.8, r * (0.25 + i * 0.22), 0.6, 0.2, 2.6)); } q.restore(); clay(q, path((p) => { p.moveTo(-158, -36); p.lineTo(-206, -36); p.quadraticCurveTo(-222, -36, -222, -56); p.lineTo(-218, -112); p.lineTo(-204, -164); p.quadraticCurveTo(-200, -176, -186, -176); p.lineTo(-158, -176); p.closePath(); }), '#62c9b0', -176, -36, 6); fill(q, path((p) => { p.moveTo(-168, -160); p.lineTo(-188, -160); p.lineTo(-203, -112); p.lineTo(-168, -112); p.closePath(); }), '#d8f3fb'); fill(q, box(-216, -52, 390, 16, 6), '#51466b'); });
  for (const x of [-172, 26, 120]) { g.save(); g.translate(x, -34); g.rotate(a); sprite(g, 'bus-lilhjul', 90, 90, (q) => { clay(q, circle(0, 0, 38), '#51466b', -38, 38, 4); clay(q, circle(0, 0, 19), '#fffaf0', -19, 19, 2); fill(q, circle(0, -11, 4), '#c9bfe0'); fill(q, circle(8, 8, 4), '#c9bfe0'); fill(q, circle(-8, 8, 4), '#c9bfe0'); }); g.restore(); }
};
export const klokke = (g: G) => sprite(g, 'bus-klokke', 150, 160, (q) => { shadow(q, 0, 62, 48, 0.2); clay(q, circle(0, 0, 56), '#5b9cf0', -56, 56, 7); fill(q, circle(0, 0, 44), '#fffaf0'); clay(q, path((p) => { p.moveTo(-28, 18); p.quadraticCurveTo(-18, 8, -18, -8); p.bezierCurveTo(-18, -34, 18, -34, 18, -8); p.quadraticCurveTo(18, 8, 28, 18); p.closePath(); }), '#ffcb3a', -30, 18, 4); clay(q, circle(0, 24, 7), '#f08a4b', 17, 31, 2); });
/** Himlen over bussen: morgen, dag, eftermiddag, solnedgang og stjerneaften. */
const HIMMEL = [['#a9d8f7', '#ffe3d3', '#fff0c9'], ['#6fc5f2', '#c9ecf5', '#eefbe6'], ['#7fc4ee', '#ffe9b8', '#ffd9a0'], ['#8d8be0', '#ff9fae', '#ffd08a'], ['#2f2f74', '#5a4fa8', '#a07fc9']];
export function busHimmel(g: G, w: number, h: number, k: number) {
  wash(g, w, 0, h * 0.72, ...HIMMEL[k]); const sol = [[0.85, 0.42], [0.78, 0.13], [0.55, 0.12], [0.3, 0.45]][k];
  if (sol) { glow(g, w * sol[0], h * sol[1], 260, '#fff3c0', 0.9); fill(g, circle(w * sol[0], h * sol[1], 46), k > 2 ? '#ffd27a' : '#fff3b8'); for (const [x, y, s] of [[0.3, 0.16, 0.7], [0.7, 0.24, 0.55], [0.95, 0.12, 0.8]]) puff(g, x * w, y * h, s, k > 2 ? '#ffd3dd' : '#ffffff', k > 2 ? '#d79ac0' : '#cfdcf2'); }
  else { const r = seeded(5); for (let i = 0; i < 60; i++) star(g, r() * w, r() * h * 0.45, 2 + r() * 4, 'rgba(255,248,210,' + (0.4 + r() * 0.6) + ')', r()); glow(g, w * 0.82, h * 0.16, 150, '#fff3c0', 0.6); clay(g, path((p) => { p.arc(w * 0.82, h * 0.16, 42, 0.5, 4.6); p.quadraticCurveTo(w * 0.82 - 6, h * 0.16 + 14, w * 0.82 + 37, h * 0.16 + 20); }), '#fff0b0', h * 0.1, h * 0.22, 4); }
}
/** Ting langs vejen. Bredden bruges, når de ruller forbi. */
export const LANGS = 8;
export const langs = (g: G, i: number) => { g.save(); g.translate(0, -180); sprite(g, 'bus-langs' + i, 330, 400, (q) => {
  q.translate(0, 180); if (i % 4 === 0) at(q, 0, 0, 1, () => cottage(q, ['#fff3dc', '#ffe0e6'][i >> 2], ['#e0705a', '#5b9cc9'][i >> 2], ['#4fa887', '#d96f8e'][i >> 2]));
  else if (i % 4 === 1) { softTree(q, -50, 0, 1.25, '#62bd6c', i); softTree(q, 66, 6, 0.9, '#7ecb74', i + 4); } else if (i % 4 === 2) { shadow(q, 0, 0, 120, 0.16); crown(q, 0, -40, 110, 56, '#6cc274', i); for (let k = 0; k < 6; k++) rose(q, -80 + k * 32, -40 + (k % 3) * 14, 11, ['#ff8fba', '#ffd166'][k % 2]); }
  else if (i === 3) { shadow(q, 0, 0, 90, 0.18); clay(q, poly(-46, 0, -30, -190, 30, -190, 46, 0), '#fff3dc', -190, 0, 6); clay(q, poly(-42, -186, 0, -240, 42, -186), '#e0705a', -240, -186, 5); fill(q, box(-14, -44, 28, 44, [14, 14, 0, 0]), '#a9714b'); q.save(); q.translate(0, -176); for (let k = 0; k < 4; k++) { q.rotate(TAU / 4); clay(q, box(-4, -118, 30, 104, 5), '#fffaf0', -118, -14, 3); line(q, '#a9714b', 5, (p) => { p.moveTo(-4, 0); p.lineTo(-4, -118); }); } clay(q, circle(0, 0, 12), '#ffcb3a', -12, 12, 2); q.restore(); }
  else { shadow(q, 0, 0, 100, 0.18); clay(q, box(-90, -96, 180, 96, 10), '#7fc3f7', -96, 0, 6); for (let k = 0; k < 6; k++) clay(q, path((p) => { p.moveTo(-100 + k * 33, -130); p.lineTo(-67 + k * 33, -130); p.lineTo(-67 + k * 33, -96); p.arc(-83.5 + k * 33, -96, 16.5, 0, Math.PI); p.closePath(); }), k % 2 ? '#fffaf0' : '#ff8a80', -130, -80, 2); fill(q, box(-70, -66, 140, 36, 8), '#fff6e6'); for (let k = 0; k < 4; k++) fill(q, circle(-48 + k * 32, -46, 12), ['#ff6258', '#ffcb3a', '#4fbf63', '#ff9a3d'][k]); }
}); g.restore(); };
export function busVej(g: G, w: number, h: number, y: number) {
  land(g, w, h, y - 118, 5, 2, 0.6, '#9bd97f', '#7cc96c'); tufts(g, w, y - 104, y - 60, '#72c064', 26, 4); sprinkle(g, w, y - 104, y - 62, ['#ffffff', '#ffe066', '#ff9fc0'], 16, 7);
  fill(g, box(-4, y - 50, w + 8, 20, 0), '#e9dfd0'); fill(g, box(-4, y - 34, w + 8, 74, 0), '#8f88a8'); fill(g, box(-4, y - 34, w + 8, 8, 0), 'rgba(46,31,71,.14)'); fill(g, box(-4, y + 36, w + 8, h, 0), '#f1e6d6'); fill(g, box(-4, y + 36, w + 8, 10, 0), '#cbbfae');
}
export const stopskilt = (g: G, tegn: (q: G) => void, k: string) => { g.save(); g.translate(0, -190); sprite(g, 'bus-stop' + k, 150, 420, (q) => { q.translate(0, 190); shadow(q, 0, 0, 30, 0.24); clay(q, box(-5, -300, 10, 300, 5), '#fffaf0', -300, 0, 2); clay(q, circle(0, -318, 56), PAL.blue, -374, -262, 6); fill(q, circle(0, -318, 45), '#fffaf0'); q.save(); q.translate(0, -318); q.scale(0.6, 0.6); tegn(q); q.restore(); }); g.restore(); };

// ---- Lige mange til alle: skovtur i haven ----
export const TAEPPE = ['#ff8a94', '#6fb4ee', '#7cc98f'];
/** Haven: stakit, roser og æbletræ bagest, og et ternet tæppe, der er dækket op på. */
export function have(g: G, w: number, h: number, c: string) {
  wash(g, w, 0, h * 0.42, '#8fd6f5', '#d9f2f3', '#fff4d9'); glow(g, w * 0.3, h * 0.1, 300, '#fff6cf', 0.9); for (const [x, y, s] of [[0.2, 0.19, 0.6], [0.93, 0.13, 0.75], [0.55, 0.24, 0.45]]) puff(g, x * w, y * h, s);
  land(g, w, h, h * 0.33, 18, 2, 1.4, '#bfe6c8'); for (let i = 0; i < 12; i++) crown(g, w * (i / 11), h * 0.385, 74, 42, ['#7fc98d', '#8fd193', '#74c083'][i % 3], i + 3, 3); const r = seeded(9); for (let i = 0; i < 26; i++) rose(g, r() * w, h * (0.35 + r() * 0.06), 6 + r() * 4, ['#ff8fba', '#fff0f4', '#ffd166'][i % 3]);
  land(g, w, h, h * 0.42, 5, 2, 0.3, '#9bd97f', '#6fbf63'); for (let x = 10; x < w; x += 44) { clay(g, path((p) => { p.moveTo(x - 13, h * 0.44); p.lineTo(x - 13, h * 0.35); p.lineTo(x, h * 0.335); p.lineTo(x + 13, h * 0.35); p.lineTo(x + 13, h * 0.44); p.closePath(); }), '#fffaf0', h * 0.335, h * 0.44, 3); } for (const y of [0.37, 0.41]) clay(g, box(-10, h * y, w + 20, 9, 4), '#f3e9da', h * y, h * y + 9, 2);
  softTree(g, 60, h * 0.5, 1.25, '#6cc274', 3); for (const [x, y] of [[20, 0.3], [84, 0.27], [110, 0.35], [50, 0.38]]) { clay(g, circle(x, h * y, 11), '#ff6258', h * y - 11, h * y + 11, 3); } tufts(g, w, h * 0.47, h - 6, '#72c064', 60, 12); sprinkle(g, w, h * 0.46, h - 10, ['#ffffff', '#ffe066', '#ff9fc0', '#c9a0ff'], 34, 23);
  // Tæppet
  const y0 = h * 0.505, y1 = h * 0.985, X = (u: number, v: number) => { const a = 236 + (196 - 236) * v, b = w - 44 + 34 * v; return a + (b - a) * u; }, Y = (v: number) => y0 + (y1 - y0) * v, p = path((q) => { q.moveTo(X(0, 0), Y(0)); q.lineTo(X(1, 0), Y(0)); q.lineTo(X(1, 1), Y(1)); q.lineTo(X(0, 1), Y(1)); q.closePath(); });
  g.save(); g.translate(0, 9); fill(g, p, 'rgba(46,31,71,.16)'); g.restore(); fill(g, p, '#fffaf0'); g.save(); g.clip(p); const n = 14, m = 7; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const k = (i % 2) + (j % 2); if (!k) continue; fill(g, poly(X(i / n, j / m), Y(j / m), X((i + 1) / n, j / m), Y(j / m), X((i + 1) / n, (j + 1) / m), Y((j + 1) / m), X(i / n, (j + 1) / m), Y((j + 1) / m)), k > 1 ? light(c, 0.3) : light(c, 0.62)); } g.restore();
}
export const tallerken = (g: G, W: number) => sprite(g, 'del-tallerken' + W, W + 50, 130, (q) => { shadow(q, 0, 18, W * 0.54, 0.26); clay(q, oval(0, 0, W / 2, 41), '#fffaf0', -41, 41, 6); fill(q, oval(0, -3, W / 2 - 17, 28), '#eaf3fb'); for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; fill(q, circle(Math.cos(a) * (W / 2 - 9), Math.sin(a) * 34 - 1, 3), i % 2 ? '#ff9fc0' : '#8fc7f5'); } });
export const fad = (g: G, W: number) => sprite(g, 'del-fad' + W, W + 60, 180, (q) => { shadow(q, 0, 50, W * 0.52, 0.28); clay(q, box(-W / 2, -58, W, 112, 34), '#d9a066', -58, 54, 8); fill(q, box(-W / 2 + 13, -48, W - 26, 86, 24), '#f0c48f'); for (const y of [-26, -4, 18]) line(q, 'rgba(160,100,50,.16)', 3, (p) => { p.moveTo(-W / 2 + 34, y); p.bezierCurveTo(-W / 6, y + 7, W / 6, y - 7, W / 2 - 34, y + 2); }); });
/** Det, der skal deles. Origo i midten, ca. 100 bred. */
export const GODT = ['fisk', 'garn', 'kiks', 'baer'] as const; export type Godt = (typeof GODT)[number];
const GARN = ['#ff8fba', '#7fc3f7', '#ffcb3a', '#a78be8', '#7fd1a0'];
export function godt(g: G, k: Godt, nr: number) {
  if (k === 'fisk') food(g, 'fisk'); else if (k === 'baer') food(g, 'jordbaer');
  else if (k === 'garn') { const c = GARN[nr % 5]; clay(g, circle(0, 0, 44), c, -44, 44, 7); g.save(); g.clip(circle(0, 0, 42)); for (let i = 0; i < 5; i++) line(g, dark(c, 0.16), 4, (p) => p.ellipse(-6, 4, 48, 8 + i * 11, 0.7, 0, TAU)); g.restore(); line(g, c, 7, (p) => { p.moveTo(30, 30); p.quadraticCurveTo(44, 50, 60, 38); }); }
  else { const f = path((p) => { p.ellipse(-8, 0, 42, 30, 0, 0.35, TAU - 0.35); p.lineTo(58, -28); p.quadraticCurveTo(50, 0, 58, 28); p.closePath(); }); clay(g, f, '#e8b46c', -32, 32, 7); for (const [x, y] of [[-30, -6], [-12, 12], [-8, -14], [12, 2]]) fill(g, circle(x, y, 4), '#b97f3f'); fill(g, circle(-36, 4, 3.4), INK); line(g, 'rgba(255,250,240,.5)', 5, (p) => { p.moveTo(-34, -16); p.quadraticCurveTo(-18, -26, 0, -24); }); }
}
/** En lille sok på en pote. Origo midt på poten. */
export const sok = (g: G, x: number, y: number, rot: number, c: string, s = 1) => { g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); sprite(g, 'del-sok' + c, 60, 70, (q) => { clay(q, box(-16, -20, 32, 38, [8, 8, 16, 16]), c, -20, 18, 4); for (const v of [-4, 6]) fill(q, box(-15, v, 30, 4.5, 2), 'rgba(255,250,240,.75)'); clay(q, box(-18, -25, 36, 11, 5), '#fffaf0', -25, -14, 2); }); g.restore(); };
export const pude = (g: G, c: string) => sprite(g, 'del-pude' + c, 260, 120, (q) => { shadow(q, 0, 30, 104, 0.26); clay(q, path((p) => { p.moveTo(-104, -18); p.quadraticCurveTo(0, -36, 104, -18); p.quadraticCurveTo(114, 6, 104, 30); p.quadraticCurveTo(0, 44, -104, 30); p.quadraticCurveTo(-114, 6, -104, -18); }), c, -34, 40, 7); for (const s of [-1, 1]) clay(q, circle(s * 106, 30, 8), '#ffcb3a', 22, 38, 2); });
/** Låget over tallerkenen. */
export const laag = (g: G, c: string) => sprite(g, 'del-laag' + c, 230, 170, (q) => { clay(q, path((p) => { p.moveTo(-88, 30); p.bezierCurveTo(-88, -68, 88, -68, 88, 30); p.quadraticCurveTo(0, 48, -88, 30); }), c, -46, 40, 9); line(q, 'rgba(255,255,255,.6)', 7, (p) => { p.moveTo(-62, 4); p.quadraticCurveTo(-52, -26, -26, -36); }); clay(q, circle(0, -52, 12), '#ffcb3a', -64, -40, 3); });
