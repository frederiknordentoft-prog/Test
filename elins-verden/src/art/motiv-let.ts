/** Motiver til de første puslespil: store figurer, klare farver og noget nyt i hvert hjørne. */
import { poly, shadow } from './kit';
import { candle, cake, flame, balloonRide, butterfly, flower, food, sun } from './things';
import { bloom, bricks, crown, glow, igloo, land, puff, snowPine, softTree, sprinkle, star, toadstool, tufts, wash } from './envs';
import { bunting } from './places';
import { motif } from './made';
import { dyr } from './dyr';
import { FARVER, MH, MW, PAL, TAU, at, ballon, box, circle, clay, dark, drys, festhat, fig, fill, fisk, flet, glimt, gloss, hjerte, hop, ik, kulisse, light, line, motiv, oval, path, vinddrage, type Motiv } from './motiv-hjaelp';

const RB = ['#ff6258', '#ff9a3d', '#ffcb3a', '#4fbf63', '#3f9cf0', '#9b6bdf'];

export const LET: Motiv[] = [
  motiv('enhjoerning', 1, (g) => {
    wash(g, MW, 0, MH, '#7fcdf6', '#c9ebfb', '#ffe3f0'); glow(g, 360, 330, 420, '#fff6fb', 0.8); puff(g, 200, 52, 0.52); puff(g, 500, 44, 0.46);
    RB.forEach((c, i) => line(g, c, 31, (q) => q.arc(360, 452, 345 - i * 29, Math.PI * 0.98, Math.PI * 2.02))); line(g, 'rgba(255,255,255,.4)', 7, (q) => q.arc(360, 452, 352, Math.PI * 1.08, Math.PI * 1.7));
    land(g, MW, MH, 402, 10, 2, 0.4, '#b9e8a6'); for (const [x, s] of [[250, 1], [292, 2], [455, 3], [496, 4]]) crown(g, x, 404, 26, 20, '#7fcb86', s, 2); puff(g, 82, 400, 1.02); puff(g, 622, 398, 1.05); land(g, MW, MH, 438, 8, 2, 2, '#93d981', '#62b964'); tufts(g, MW, 460, 535, '#67b75f', 30, 4); sprinkle(g, MW, 455, 530, ['#ffffff', '#ffe066', '#ff9fc0'], 22, 9);
    toadstool(g, 672, 522, 1.5, '#ff6258'); toadstool(g, 716, 536, 0.95, '#ff9a3d'); [[30, 0, PAL.pink, 1.5], [62, 1, PAL.purple, 1.25], [196, 2, PAL.yellow, 1.1], [525, 0, PAL.orange, 1.15]].forEach(([x, k, c, s]) => at(g, x as number, 530, s as number, () => flower(g, k as number, c as string)));
  }, (g, t) => {
    at(g, 74, 76, 0.86, () => sun(g, t, true)); at(g, 640, 92 + Math.sin(t) * 8, 0.92, () => balloonRide(g)); fig(g, 'enhjoerning', 358, 508, 1.72, t, 1, { look: { x: 0.3, y: 0 } });
    fig(g, 'kanin', 128, 526, 0.66, t, 2); fig(g, 'froe', 600, 528, 0.62, t, 0, { look: { x: -0.8, y: -0.4 } }, true); at(g, 205 + Math.sin(t) * 16, 300 + Math.cos(t * 1.4) * 14, 1.25, () => butterfly(g, t * 0.5, PAL.orange), 0.3);
    for (const [x, y, r, i] of [[470, 190, 20, 0], [500, 260, 15, 1.4], [232, 214, 17, 2.6], [415, 120, 13, 3.5]]) glimt(g, x, y, r, t * 1.8 + i);
  }),

  motiv('drage', 1, (g) => {
    wash(g, MW, 0, MH, '#8fcff2', '#ffe2b8', '#ffc98f'); glow(g, 360, 210, 380, '#fff3cf', 0.9); puff(g, 262, 54, 0.62, '#ffffff', '#f6d3c6'); puff(g, 470, 78, 0.5, '#ffffff', '#f6d3c6');
    for (const [x, c] of [[92, '#f0cf9c'], [628, '#f0cf9c']] as const) {
      const p = box(x - 72, 190, 144, 360, 6); clay(g, p, c, 190, 540, 9); bricks(g, p, x - 72, x + 72, 200, 540, c, 34, x);
      for (let i = 0; i < 4; i++) clay(g, box(x - 84 + i * 45, 168, 33, 40, 5), c, 168, 208, 3); clay(g, box(x - 84, 200, 168, 20, 7), dark(c, 0.06), 200, 220, 3);
      clay(g, path((q) => { q.moveTo(x - 66, 176); q.quadraticCurveTo(x - 20, 110, x, 42); q.quadraticCurveTo(x + 20, 110, x + 66, 176); q.quadraticCurveTo(x, 196, x - 66, 176); }), '#e8594f', 42, 190, 7);
      fill(g, box(x - 28, 244, 56, 84, [28, 28, 6, 6]), '#fff6e6'); fill(g, box(x - 21, 252, 42, 76, [21, 21, 4, 4]), '#6b4a7a'); glow(g, x, 300, 40, '#ffd76a', 0.8);
    }
  }, (g, t) => {
    for (const [x, c] of [[92, PAL.green], [628, PAL.blue]] as const) { const v = Math.sin(t * 3 + x) * 6; line(g, '#a9714b', 5, (q) => { q.moveTo(x, 46); q.lineTo(x, 6); }); fill(g, path((p) => { p.moveTo(x, 6); p.quadraticCurveTo(x + 26, 4 + v, x + 54, 18 + v * 0.6); p.quadraticCurveTo(x + 26, 26 + v, x, 32); p.closePath(); }), c); }
    fig(g, 'drage', 360, 436 + Math.sin(t * 2) * 3, 1.86, t, 0, { open: 0.35 + Math.sin(t * 1.5) * 0.3 });
    for (let i = 0; i < 4; i++) { const k = (t * 0.3 + i * 0.25 + 0.1) % 1; g.save(); g.globalAlpha *= Math.sin(k * Math.PI); hjerte(g, 430 + k * 96 + Math.sin(k * 9 + i) * 14, 250 - k * 190, 13 + k * 12, [PAL.red, PAL.pink, PAL.orange, PAL.pink][i]); g.restore(); }
  }, (g) => {
    const c = '#f9dfb0', p = box(150, 396, 420, 160, 0); for (let i = 0; i < 6; i++) clay(g, box(152 + i * 74, 362, 48, 44, 6), c, 362, 406, 4); clay(g, p, c, 396, 545, 7); bricks(g, p, 150, 570, 410, 540, c, 20, 3);
    fill(g, box(300, 424, 120, 130, [60, 60, 0, 0]), '#b98050'); clay(g, box(310, 434, 100, 120, [50, 50, 0, 0]), '#8a5a3b', 434, 540, 4); ik(g, 'skat', 360, 492, 0.98);
    for (const [x, k] of [[212, PAL.red], [508, PAL.blue]] as const) { fill(g, path((q) => { q.moveTo(x - 29, 414); q.lineTo(x + 29, 414); q.lineTo(x + 29, 458); q.quadraticCurveTo(x, 494, x - 29, 458); q.closePath(); }), '#fffaf0'); clay(g, path((q) => { q.moveTo(x - 23, 419); q.lineTo(x + 23, 419); q.lineTo(x + 23, 455); q.quadraticCurveTo(x, 485, x - 23, 455); q.closePath(); }), k, 419, 480, 3); if (k === PAL.red) hjerte(g, x, 444, 14, '#fffaf0'); else star(g, x, 444, 17, '#ffe066'); }
  }, (g, t) => { fig(g, 'ridder', 104, 530, 0.94, t, 1, { look: { x: 0.7, y: -0.5 } }); fig(g, 'prinsesse', 622, 530, 0.94, t, 2, { look: { x: -0.7, y: -0.5 } }); }),

  motiv('kanin', 1, (g) => {
    wash(g, MW, 0, 400, '#8fd6f5', '#d8f3f7', '#fff3d6'); glow(g, 360, 200, 360, '#fffbe6', 0.9); for (let i = 0; i < 9; i++) crown(g, i * 90, 338 + (i % 2) * 10, 62, 44, '#8bd191', i + 2, 3); land(g, MW, MH, 352, 6, 2, 1, '#a5e08d', '#74c56e'); sprinkle(g, MW, 366, 420, ['#ffffff', '#ffe066', '#ff9fc0'], 20, 3);
    bunting(g, MW, 8); softTree(g, 30, 372, 1.25, '#5cb865', 3); softTree(g, 694, 372, 1.25, '#6cc46f', 5);
  }, (g, t) => {
    [[64, 120, PAL.red, 1.25], [150, 92, PAL.blue, 1.05], [578, 96, PAL.yellow, 1.05], [660, 128, PAL.purple, 1.25]].forEach(([x, y, c, s]) => ballon(g, x as number, y as number, s as number, c as string, t, 150));
    fig(g, 'raev', 138, 446 + hop(t, 1, 8), 1.24, t, 0, { look: { x: 0.8, y: 0.2 } }); festhat(g, 130, 236 + hop(t, 1, 8), 0.82, PAL.blue, PAL.yellow, -0.06); fig(g, 'egern', 584, 446 + hop(t, 2, 8), 1.24, t, 2, { look: { x: -0.8, y: 0.2 } }); festhat(g, 576, 236 + hop(t, 2, 8), 0.8, PAL.green, '#fffaf0', 0.05);
    const y = 424 + hop(t, 0, 7); fig(g, 'kanin', 360, y, 1.62, t, 0, { happy: Math.sin(t * 0.9) < 0.4, open: 0.4, look: { x: 0, y: 0.6 } }); festhat(g, 360, y - 264, 0.86, PAL.pink, PAL.yellow);
    drys(g, t, 14, 46, (q, i) => fill(q, box(-7, -4, 14, 8, 2), FARVER[i % 7]), 400);
  }, (g) => {
    clay(g, box(-20, 404, 760, 160, 0), '#fffaf0', 404, 560, 6); for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) fill(g, box(i * 80, 436 + j * 52, 80, 52, 0), '#ffb3cc'); for (let i = 0; i < 10; i++) clay(g, oval(i * 80, 436, 41, 24), i % 2 ? '#ff8fba' : '#ffd1e0', 412, 460, 3); clay(g, box(-20, 398, 760, 26, 8), '#fff3f6', 398, 424, 4);
    shadow(g, 360, 470, 190, 0.2); at(g, 360, 476, 0.6, () => cake(g)); for (let i = 0; i < 5; i++) at(g, 296 + i * 32, 349 + Math.abs(i - 2) * 3, 0.56, () => candle(g, FARVER[i + 1])); ik(g, 'gave', 92, 470, 1.12); at(g, 640, 486, 0.9, () => { shadow(g, 0, 20, 70); ik(g, 'skaal', 0, 0, 1.2); for (const [x, y] of [[-30, -46], [6, -58], [36, -44]]) at(g, x, y, 0.42, () => food(g, 'jordbaer')); });
  }, (g, t) => { for (let i = 0; i < 5; i++) at(g, 296 + i * 32, 319 + Math.abs(i - 2) * 3, 0.46, () => flame(g, t + i, 1)); }),

  motiv('pingvin', 1, (g) => {
    wash(g, MW, 0, 330, '#6fc3f7', '#c6ebff', '#ffe6ef'); for (const [x, w, h, c] of [[330, 190, 150, '#cfe0fb'], [470, 220, 190, '#bcd3f7'], [200, 150, 110, '#dbe8fd']] as const) { fill(g, poly(x - w, 330, x - w * 0.25, 330 - h * 0.8, x, 330 - h, x + w * 0.3, 330 - h * 0.62, x + w, 330), c); fill(g, poly(x - w * 0.35, 330 - h * 0.72, x, 330 - h, x + w * 0.24, 330 - h * 0.7, x + w * 0.1, 330 - h * 0.56, x - w * 0.06, 330 - h * 0.68, x - w * 0.2, 330 - h * 0.54), '#ffffff'); }
    wash(g, MW, 316, MH, '#58bdf0', '#2f86d8'); for (let i = 0; i < 16; i++) { const x = (i * 131) % 740, y = 334 + i * 13; line(g, 'rgba(255,255,255,.45)', 4, (q) => { q.moveTo(x - 24, y); q.quadraticCurveTo(x - 12, y - 8, x, y); q.quadraticCurveTo(x + 12, y + 8, x + 24, y); }); }
    clay(g, path((p) => { p.moveTo(-20, 360); p.quadraticCurveTo(40, 300, 130, 306); p.quadraticCurveTo(250, 306, 262, 340); p.quadraticCurveTo(190, 378, -20, 384); p.closePath(); }), '#f3f9ff', 300, 384, 6); at(g, 118, 340, 0.9, () => igloo(g)); clay(g, path((p) => { p.moveTo(740, 350); p.quadraticCurveTo(650, 312, 560, 334); p.quadraticCurveTo(540, 352, 600, 364); p.lineTo(740, 372); p.closePath(); }), '#f3f9ff', 318, 372, 5); snowPine(g, 672, 346, 1.05); snowPine(g, 612, 348, 0.7);
    const f = path((p) => { p.moveTo(96, 452); p.quadraticCurveTo(120, 402, 250, 404); p.quadraticCurveTo(380, 390, 510, 408); p.quadraticCurveTo(646, 412, 640, 454); p.quadraticCurveTo(610, 506, 430, 500); p.quadraticCurveTo(250, 516, 150, 492); p.quadraticCurveTo(100, 480, 96, 452); }); at(g, 0, 26, 1, () => clay(g, f, '#8fc9f3', 400, 510, 4)); clay(g, f, '#f6fbff', 400, 505, 6);
    line(g, '#cfe3fa', 5, (q) => { q.moveTo(180, 440); q.lineTo(240, 462); q.lineTo(300, 450); q.moveTo(470, 480); q.lineTo(530, 458); });
  }, (g, t) => {
    at(g, 640, 74, 0.86, () => sun(g, t, Math.sin(t) > 0.9)); at(g, 84, 84 + Math.sin(t) * 7, 0.86, () => balloonRide(g)); at(g, 330 + Math.sin(t * 0.3) * 20, 62, 0.66, () => puff(g, 0, 0, 1));
    fig(g, 'pingvin', 236, 462 + hop(t, 0, 14), 1.22, t, 0, { look: { x: 0.7, y: 0 } }); fig(g, 'pingvin', 404, 480 + hop(t, 1, 10), 1.5, t, 2, {}); fig(g, 'pingvin', 578, 458 + hop(t, 2, 18), 0.96, t, 1, { look: { x: -0.8, y: -0.4 } });
    fig(g, 'sael', 92, 530, 0.98, t, 0, { look: { x: 0.9, y: -0.3 } }); const k = (t * 0.45) % 1.6, u = Math.min(1, k), x = 708 - u * 110, y = 524 - Math.sin(u * Math.PI) * 92;
    line(g, 'rgba(255,255,255,.8)', 5, (q) => q.ellipse(648, 522, 56, 12, 0, 0, TAU)); if (k < 1) at(g, x, y, 1, () => fisk(g, 0, 0, 0.95, '#ff9a3d', '#ffd166', t, true), (0.5 - u) * 1.6);
  }),

  motiv('killinger', 1, (g) => {
    wash(g, MW, 0, 380, '#ffe6c9', '#fff2e0'); for (let x = 0; x < MW; x += 72) { g.fillStyle = 'rgba(255,190,170,.32)'; g.fillRect(x, 0, 36, 380); }
    wash(g, MW, 372, MH, '#e2ab7a', '#c98c5c'); for (let i = -6; i < 8; i++) line(g, 'rgba(120,70,40,.25)', 3, (q) => { q.moveTo(360 + i * 76, 372); q.lineTo(360 + i * 130, MH); }); clay(g, box(-10, 352, 740, 26, 5), '#fffaf0', 352, 378, 4);
    clay(g, box(26, 24, 190, 196, 14), '#fffaf0', 24, 220, 6); g.save(); g.clip(box(40, 38, 162, 168, 8)); wash(g, 230, 38, 210, '#7fcdf6', '#dff4fb'); glow(g, 74, 66, 80, '#fff3a8', 1); fill(g, circle(76, 70, 24), '#ffd24a'); land(g, 220, 220, 158, 8, 2, 1, '#8fd47e'); g.restore(); line(g, '#fffaf0', 9, (q) => { q.moveTo(121, 34); q.lineTo(121, 210); q.moveTo(36, 124); q.lineTo(206, 124); });
    for (const d of [0, 1]) at(g, d ? 242 : 0, 0, 1, () => clay(g, path((p) => { p.moveTo(6, 8); p.lineTo(86, 8); p.quadraticCurveTo(74, 130, 20, 176); p.quadraticCurveTo(26, 210, 30, 246); p.lineTo(2, 246); p.closePath(); }), '#5fc3b2', 8, 246, 5), 0, !!d); clay(g, box(-6, 2, 254, 18, 9), '#c98a55', 2, 20, 3); clay(g, box(16, 214, 212, 16, 7), '#fffaf0', 214, 230, 3);
    clay(g, box(520, 34, 172, 148, 14), PAL.yellow, 34, 182, 6); fill(g, box(536, 50, 140, 116, 8), '#bfe8fb'); ik(g, 'fisk', 606, 108, 0.92); clay(g, box(290, 136, 176, 16, 7), '#c98a55', 136, 152, 3); ik(g, 'rose', 332, 58, 0.62); ik(g, 'krukke', 332, 106, 0.55); ik(g, 'bog', 414, 110, 0.62);
    const X = 360, Y = 458; for (const [k, c] of [[1, '#ff8fba'], [0.88, '#fff0f4'], [0.78, '#ffb3cc']] as const) clay(g, oval(X, Y, 345 * k, 84 * k), c, Y - 84, Y + 84, k === 1 ? 5 : 0);
    shadow(g, 360, 498, 240, 0.28); clay(g, oval(360, 362, 226, 50), '#a86f3e', 312, 412, 5); fill(g, oval(360, 366, 206, 40), '#7d5030');
  }, (g, t) => {
    const K = (x: number, y: number, s: number, f: number, i: number) => at(g, x, y + hop(t, i, 16, 2.3), s, () => { const l = { t: t + i * 1.3, seed: i, happy: i === 1 ? Math.sin(t * 0.9) < 0.3 : Math.sin(t * 0.9 + i * 2) > 0.55, look: { x: Math.sin(t * 0.7 + i) * 0.8, y: 0.1 } }; if (motif.kitten) motif.kitten(g, f, l); else dyr(g, 'killing', l); });
    K(228, 436, 1.28, 0, 0); K(496, 436, 1.28, 2, 2); K(362, 462, 1.5, 1, 1); at(g, 620 + Math.sin(t * 0.9) * 24, 246 + Math.cos(t * 1.3) * 16, 1.5, () => butterfly(g, t * 0.5, PAL.blue), 0.25);
  }, (g) => {
    const p = path((q) => { q.moveTo(132, 366); q.bezierCurveTo(190, 416, 530, 416, 588, 366); q.lineTo(540, 500); q.quadraticCurveTo(360, 532, 180, 500); q.closePath(); }); flet(g, p, 130, 600, 370, 520, '#dc9f5e'); line(g, '#b87a42', 24, (q) => { q.moveTo(134, 364); q.bezierCurveTo(200, 412, 520, 412, 586, 364); }); g.setLineDash([16, 14]); line(g, '#f0c080', 16, (q) => { q.moveTo(134, 362); q.bezierCurveTo(200, 410, 520, 410, 586, 362); }); g.setLineDash([]);
    for (const s of [-1, 1]) clay(g, path((v) => { v.moveTo(360, 424); v.bezierCurveTo(360 + s * 20, 384, 360 + s * 74, 384, 360 + s * 70, 426); v.bezierCurveTo(360 + s * 74, 462, 360 + s * 20, 458, 360, 424); }), PAL.pink, 390, 456, 5); clay(g, circle(360, 424, 17), '#ffb3cc', 407, 441, 3);
    at(g, 70, 470, 1.2, () => { shadow(g, 4, 40, 50); line(g, PAL.purple, 6, (q) => { q.moveTo(20, 34); q.bezierCurveTo(60, 60, 84, 24, 116, 50); }); clay(g, circle(0, 0, 42), PAL.purple, -42, 42, 6); for (const r of [-0.6, 0, 0.6, 1.4]) line(g, '#cdb0f5', 4, (q) => q.ellipse(0, 0, 37, 15, r, 0.2, 2.9)); });
    at(g, 640, 486, 1.2, () => { shadow(g, 0, 22, 66); clay(g, path((q) => { q.moveTo(-56, -14); q.quadraticCurveTo(-50, 26, -32, 26); q.lineTo(32, 26); q.quadraticCurveTo(50, 26, 56, -14); q.closePath(); }), PAL.blue, -14, 26, 5); clay(g, oval(0, -14, 57, 15), '#8fc9ff', -28, 0, 3); fill(g, oval(0, -12, 47, 11), '#ffffff'); hjerte(g, 0, 8, 10, '#ffffff'); });
  }),

  motiv('strand', 1, (g) => {
    wash(g, MW, 0, 250, '#54bdf3', '#b5e8fb', '#fff0cf'); puff(g, 318, 56, 0.72); wash(g, MW, 244, 380, '#35b0dd', '#7fdcec'); for (let i = 0; i < 12; i++) { const x = (i * 173) % 730, y = 262 + i * 7; line(g, 'rgba(255,255,255,.6)', 4, (q) => { q.moveTo(x - 20, y); q.quadraticCurveTo(x, y - 7, x + 20, y); }); }
    at(g, 190, 268, 1, () => { clay(g, path((p) => { p.moveTo(-64, -14); p.lineTo(64, -14); p.quadraticCurveTo(50, 22, 30, 22); p.lineTo(-34, 22); p.quadraticCurveTo(-54, 20, -64, -14); }), PAL.red, -14, 22, 4); line(g, '#a9714b', 7, (q) => { q.moveTo(0, -14); q.lineTo(0, -130); }); clay(g, poly(8, -126, 8, -26, 66, -26), '#fffaf0', -126, -26, 4); clay(g, poly(-8, -110, -8, -26, -50, -26), PAL.yellow, -110, -26, 4); });
    const sand = land(g, MW, MH, 366, 12, 2, 2.4, '#fbe0a6', '#efc27e'); g.save(); g.clip(sand); for (let i = 0; i < 70; i++) fill(g, circle((i * 97) % 720, 380 + ((i * 53) % 160), 2.5), i % 2 ? 'rgba(200,140,70,.35)' : 'rgba(255,255,255,.6)'); g.restore(); line(g, 'rgba(255,255,255,.9)', 9, (q) => { for (let x = -4; x < 730; x += 12) q.lineTo(x, 364 + Math.sin((x / MW) * Math.PI * 2 + 2.4) * 12 + Math.sin(x / 26) * 3); });
    // Palmen i højre side og parasollen i venstre
    clay(g, path((p) => { p.moveTo(700, 440); p.bezierCurveTo(660, 330, 640, 240, 648, 120); p.lineTo(672, 118); p.bezierCurveTo(672, 240, 700, 330, 748, 436); p.closePath(); }), '#b98050', 118, 440, 6); for (let i = 0; i < 7; i++) line(g, 'rgba(90,50,30,.3)', 4, (q) => { const y = 160 + i * 38; q.moveTo(650 + i * 3, y); q.quadraticCurveTo(666 + i * 4, y + 9, 680 + i * 6, y); });
    for (const [a, l] of [[-2.9, 170], [-2.35, 150], [-0.5, 130], [0.35, 120], [2.55, 165], [-1.5, 120], [1.9, 110]]) at(g, 660, 116, 1, () => { clay(g, path((p) => { p.moveTo(0, 0); p.quadraticCurveTo(l * 0.5, -52, l, 10); p.quadraticCurveTo(l * 0.5, -4, 0, 0); }), '#43b263', -40, 14, 4); }, a, false); for (const [x, y] of [[642, 132], [676, 136]]) clay(g, circle(x, y, 17), '#8a5a3b', y - 17, y + 17, 4);
    shadow(g, 104, 500, 110, 0.24); at(g, 100, 490, 1, () => { clay(g, box(-6, -260, 12, 262, 5), '#fffaf0', -260, 0, 3); const p = path((q) => { q.moveTo(-132, -218); q.bezierCurveTo(-110, -330, 110, -330, 132, -218); q.quadraticCurveTo(88, -240, 44, -218); q.quadraticCurveTo(0, -240, -44, -218); q.quadraticCurveTo(-88, -240, -132, -218); }); clay(g, p, PAL.red, -305, -218, 6); g.save(); g.clip(p); for (const s of [-1, 1]) fill(g, path((q) => { q.moveTo(0, -310); q.quadraticCurveTo(s * 64, -300, s * 88, -210); q.lineTo(s * 44, -210); q.quadraticCurveTo(s * 34, -290, 0, -310); }), '#fffaf0'); g.restore(); clay(g, circle(0, -304, 10), PAL.yellow, -314, -294, 2); }, -0.12);
    // Sandslottet
    at(g, 196, 528, 1, () => { shadow(g, 0, 0, 110, 0.22); const c = '#eebb72'; for (const [x, h] of [[-58, 84], [58, 84], [0, 118]]) { clay(g, box(x - 27, -h, 54, h, 5), c, -h, 0, 5); for (const k of [-1, 0, 1]) clay(g, box(x - 7 + k * 20, -h - 13, 14, 18, 3), c, -h - 13, -h + 5, 2); } clay(g, box(-86, -52, 172, 54, 6), light(c, 0.15), -52, 2, 5); fill(g, box(-17, -36, 34, 38, [17, 17, 0, 0]), '#a9714b'); for (const x of [-52, 52]) star(g, x, -26, 13, '#ff8fba'); line(g, '#a9714b', 4, (q) => { q.moveTo(0, -128); q.lineTo(0, -172); }); fill(g, poly(0, -172, 34, -160, 0, -148), PAL.blue); });
    at(g, 640, 490, 1, () => { shadow(g, 0, 32, 56); clay(g, circle(0, -10, 44), '#fffaf0', -54, 34, 7); const b = circle(0, -10, 44); g.save(); g.clip(b); [PAL.red, PAL.yellow, PAL.blue].forEach((c, i) => at(g, 0, -10, 1, () => fill(g, path((p) => { p.moveTo(0, 0); p.bezierCurveTo(16, -14, 14, -34, 6, -60); p.lineTo(54, -34); p.bezierCurveTo(36, -18, 20, -4, 0, 0); }), c), (i * TAU) / 3)); g.restore(); gloss(g, -16, -28, 10, 7); }); star(g, 556, 522, 22, '#ff9a6a', 0.2); star(g, 330, 528, 15, '#ffb3cc', 0.5);
  }, (g, t) => {
    at(g, 470, 62, 0.72, () => sun(g, t, true)); vinddrage(g, 92, 66, 0.86, t); fig(g, 'dryp', 430, 510, 1.5, t, 0, { happy: false, open: 0.2 + Math.max(0, Math.sin(t * 1.2)) * 0.5 });
    at(g, 430 + Math.sin(t * 0.8) * 3, 510 - 268 + Math.sin(t * 2) * 2, 1.5, () => { clay(g, oval(0, 0, 104, 21), '#f3c96b', -21, 21, 4); const d = path((p) => { p.moveTo(-62, -2); p.bezierCurveTo(-64, -96, 64, -96, 62, -2); p.quadraticCurveTo(0, 14, -62, -2); }); clay(g, d, '#f8d67f', -74, 4, 5); g.save(); g.clip(d); for (let y = -66; y < -20; y += 11) line(g, 'rgba(200,140,50,.35)', 2.5, (q) => { q.moveTo(-64, y); q.quadraticCurveTo(0, y + 12, 64, y); }); fill(g, path((p) => { p.moveTo(-66, -22); p.quadraticCurveTo(0, -6, 66, -22); p.lineTo(66, 0); p.quadraticCurveTo(0, 14, -66, 0); p.closePath(); }), PAL.pink); g.restore(); bloom(g, 44, -14, 13, '#fffaf0', PAL.yellow); }, Math.sin(t * 0.95) * 0.05);
    for (let i = 0; i < 2; i++) { const x = ((t * 16 + i * 260 + 250) % 800) - 40, y = 190 + i * 30 + Math.sin(t * 2 + i) * 6, v = Math.sin(t * 6 + i) * 7; line(g, '#ffffff', 5, (q) => { q.moveTo(x - 20, y - 6 - v); q.quadraticCurveTo(x - 8, y - 12, x, y); q.quadraticCurveTo(x + 8, y - 12, x + 20, y - 6 - v); }); }
  }),

  motiv('gaard', 1, (g) => { kulisse(g, 'gaard', 30, 34, 0.96, false, 1080, 820); tufts(g, MW, 440, 535, '#6fbf64', 24, 6); for (const [x, c, k] of [[24, PAL.red, 1], [56, PAL.yellow, 2], [690, PAL.pink, 0], [658, PAL.blue, 1]] as const) at(g, x, 536, 1.25, () => flower(g, k, c)); }, (g, t) => {
    at(g, 640, 76, 0.8, () => sun(g, t, true)); at(g, 88 + Math.sin(t * 0.8) * 10, 84 + Math.sin(t * 2.2) * 5, 0.9, () => ik(g, 'fugl', 0, 0, 1, Math.sin(t * 2.2 + 1) * 0.08, true)); fig(g, 'ko', 150, 512, 1.3, t, 0, { look: { x: 0.6, y: 0 } }); fig(g, 'faar', 578, 508, 1.2, t, 2, { look: { x: -0.6, y: 0 } }); fig(g, 'gris', 316, 528, 1.02, t, 1); fig(g, 'hane', 446, 522 + hop(t, 2, 8), 0.84, t, 1, { open: 0.5 + Math.sin(t * 3) * 0.5 }); fig(g, 'hund', 386, 392, 0.62, t, 2);
    at(g, 250 + Math.sin(t) * 20, 300 + Math.cos(t * 1.4) * 14, 1.3, () => butterfly(g, t * 0.5, PAL.purple));
  }),

  motiv('skovtur', 1, (g) => {
    wash(g, MW, 0, 330, '#93d8f2', '#e4f6ea', '#fff6d8'); for (let i = 0; i < 9; i++) crown(g, i * 92 - 8, 262 + (i % 2) * 12, 66, 52, '#94d79c', i + 3, 3); land(g, MW, MH, 288, 7, 2, 0.5, '#aee495', '#72c46c'); tufts(g, MW, 310, 535, '#67b75f', 40, 8);
    for (const d of [0, 1]) at(g, d ? 720 : 0, 0, 1, () => { clay(g, path((p) => { p.moveTo(-40, 380); p.quadraticCurveTo(14, 350, 8, 80); p.lineTo(66, 80); p.quadraticCurveTo(64, 340, 110, 380); p.quadraticCurveTo(30, 396, -40, 380); }), '#b07a50', 80, 384, 6); crown(g, 40, 60, 150, 92, d ? '#57b86a' : '#63c074', 4 + d, 7); for (const [x, y] of [[20, 96], [84, 30], [128, 88], [-4, 24], [70, 120]]) { clay(g, circle(x, y, 15), d ? PAL.orange : PAL.red, y - 15, y + 15, 3); gloss(g, x - 5, y - 5, 4, 3); } }, 0, !!d);
    const t = path((p) => { p.moveTo(90, 352); p.lineTo(630, 352); p.lineTo(730, 530); p.quadraticCurveTo(360, 556, -10, 530); p.closePath(); }); clay(g, t, '#fff6ee', 352, 545, 6); g.save(); g.clip(t); for (let i = -6; i < 7; i++) { const a = 360 + i * 62, b = 360 + i * 92; g.globalAlpha = 0.75; fill(g, poly(a, 350, a + 31, 350, b + 46, 560, b, 560), '#ff7a70'); } for (const [y, h] of [[366, 20], [412, 26], [470, 34], [536, 30]]) fill(g, box(-20, y, 760, h, 0), 'rgba(255,98,88,.45)'); g.restore();
  }, (g, t) => {
    fig(g, 'guli', 360, 446 + hop(t, 0, 9), 1.55, t, 0, { happy: Math.sin(t) > 0.95 }); fig(g, 'superbamse', 156, 440 + hop(t, 1, 9), 1.22, t, 1, { look: { x: 0.7, y: 0.3 } }); fig(g, 'isbjoern', 566, 440 + hop(t, 2, 9), 1.22, t, 2, { look: { x: -0.7, y: 0.3 } });
    at(g, 360 + Math.sin(t * 0.8) * 60, 96 + Math.sin(t * 1.9) * 16, 1.6, () => butterfly(g, t * 0.5, PAL.pink), 0.2); at(g, 250 + Math.sin(t * 0.6) * 20, 150, 1.1, () => butterfly(g, t * 0.45 + 1, PAL.blue), -0.3);
  }, (g) => { ik(g, 'te', 78, 486, 1.05); at(g, 360, 474, 0.38, () => { shadow(g, 0, 30, 260); cake(g); }); ik(g, 'broed', 650, 486, 1); ik(g, 'aeble', 212, 510, 0.52); ik(g, 'banan', 514, 508, 0.56); ik(g, 'appelsin', 262, 484, 0.4); at(g, 468, 484, 0.36, () => food(g, 'jordbaer')); }),
];
