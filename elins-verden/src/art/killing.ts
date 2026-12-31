/** Tegninger til Killingebussen og Lige mange til alle. */
import type { G } from '../engine/scene';
import { TAU, dark, light, seeded } from '../engine/util';
import { PAL, box, circle, clay, fill, line, oval, path, poly, shadow, sprite } from './kit';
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
