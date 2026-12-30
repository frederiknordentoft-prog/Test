/** Isslottets steder. */
import { fx } from '../../engine/particles';
import { PAL, blinkAt, box, circle, clay, eyes, fill, gloss, line, oval, path, shadow, sprite } from '../../art/kit';
import { AURORA, arch, curtain, envSpots, slide, slideCurve, spot } from '../../art/envs';
import { icon } from '../../art/icons';
import { bell, sfx, tone } from '../../engine/audio';
import { clamp, lerp, pick, rand } from '../../engine/util';
import type { Rum } from '../rum';
import type { Ting } from '../ting';
import { alle, blok, gaester, mod, sluk, type Sted } from './faelles';

/** Punkter langs rutsjebanen, målt på den samme kurve, som tegner den, og videre ud i vågen. */
function bane(w: number, h: number) {
  const { top: [x, y], fod: [ex, ey], vaage: [, v2] } = envSpots(w, h).is, pts = [{ x, y: y - 8 }], C: number[][] = []; slideCurve({ bezierCurveTo: (...c: number[]) => C.push(c) } as unknown as CanvasPath, x - 40, y, ex, ey); let px = x - 40, py = y; pts.push({ x: px, y: py - 8 });
  for (const [a, b, c, d, e, f] of C) { for (let i = 1; i <= 12; i++) { const k = i / 12, m = 1 - k; pts.push({ x: m ** 3 * px + 3 * m * m * k * a + 3 * m * k * k * c + k ** 3 * e, y: m ** 3 * py + 3 * m * m * k * b + 3 * m * k * k * d + k ** 3 * f - 8 }); } px = e; py = f; }
  pts.push({ x: lerp(ex, v2[0], 0.55), y: ey - 26 }, { x: v2[0] - 10, y: v2[1] + 4 }); return pts;
}
/** Rutsjebanen: sæt en ven øverst, og hui ned i vågen med et plask. */
const rutsje: Sted = {
  env: 'is', w: 300, h: 200, at: (w, h) => [envSpots(w, h).is.top[0], envSpots(w, h).is.by], hit: [-150, -200, 140, 50], z: 30, seats: [{ x: 6, y: -150, k: 0.6 }],
  draw(g, a, o) { const e = envSpots(a.rv || 1180, a.px || 820).is, [x, y] = e.top, [ex, ey] = e.fod; blok(g, 'rutsje' + a.rv, [ex - x - 60, y - e.by - 70, 180, 90], { ...o, v: o.v && { ...o.v, a: { ...o.v.a, sne: false }, b: { ...o.v.b, sne: false } } }, (q) => slide(q, 0, y - e.by, ex - x, ey - e.by, 0), 0, 0.85); },
  tap(r, a) { const e = envSpots(r.w, r.h).is, b = r.ny('pynt:snebold', e.top[0] - 10, e.top[1] - 12, 0.9, e.top[1] - 12); r.do(a, 'hui'); r.glid(b, bane(r.w, r.h), 0, () => { r.do(a, 'plask'); r.drop(b); }); },
  ev(_r, a, k) { const e = envSpots(_r.w, _r.h).is.vaage[1]; if (k === 'hui') { tone(900, { to: 320, dur: 0.9, vol: 0.16, type: 'triangle' }); sfx.whoosh(); } else if (k === 'plask') { sfx.splash(); for (let i = 0; i < 10; i++) fx.emit({ x: e[0] + rand(30, -30), y: e[1], vx: rand(150, -150), vy: rand(-140, -340), g: 800, life: 0.8, kind: 'drop', size: rand(17, 9), color: '#dff5ff' }); } void a; },
  step(r, a) { a.rv = r.w; a.px = r.h; },
  seated(r, a, b) { r.do(b, 'fryd'); void r.wait(0.5).then(() => { if (b.on !== a || b.held) return; r.do(a, 'hui'); b.flip = false; r.glid(b, bane(r.w, r.h), 0, () => { r.do(a, 'plask'); }); }); },
};

/** Igloen: varmt lys og plads til to, der kigger ud. */
const IG = arch(30, 12, 74, 72);
const iglo: Sted = {
  env: 'is', w: 230, h: 120, at: (w, h) => envSpots(w, h).is.iglo, hit: [-114, -112, 114, 16], hul: IG, seats: [{ x: 12, y: 30, k: 0.44, staa: true, inde: true }, { x: 50, y: 34, k: 0.44, staa: true, inde: true }], lit: true,
  draw(g, a, o) {
    const l = a.v * (0.85 + Math.sin(o.t * 3) * 0.08); g.save(); g.clip(IG); fill(g, box(-10, -64, 80, 80, 0), 'rgba(60,74,140,.35)'); if (l > 0.02) spot(g, 30, -10, 80, '#ffb54d', l); g.restore(); if (l > 0.02) { g.save(); g.scale(1, 0.34); spot(g, 34, 44, 110, '#ffd27a', l * 0.5); g.restore(); }
    if (!a.load[0] && !a.load[1] && a.v > 0.4) { g.save(); g.clip(IG); g.translate(30, 6); clay(g, box(-20, -8, 40, 10, 5), '#a9714b', -8, 2, 2); const f = 1 + Math.sin(o.t * 12) * 0.1; g.scale(1, f); clay(g, path((p) => { p.moveTo(0, -38); p.quadraticCurveTo(18, -18, 10, -6); p.quadraticCurveTo(0, 0, -10, -6); p.quadraticCurveTo(-18, -18, 0, -38); }), '#ffa03d', -38, -4, 3); clay(g, path((p) => { p.moveTo(0, -24); p.quadraticCurveTo(9, -12, 5, -5); p.quadraticCurveTo(0, -2, -5, -5); p.quadraticCurveTo(-9, -12, 0, -24); }), '#ffe27a', -24, -4, 1); g.restore(); }
  },
  tap(r, a) { r.do(a, 'skift'); alle(r, a, 'fryd'); },
  ev(_r, a, k) { if (k === 'skift') { a.lit = !a.lit; sfx.tap(); for (let i = 0; i < 6; i++) fx.emit({ x: a.x + rand(80, -80), y: a.y - rand(110, 80), vy: 50, vx: rand(20, -20), g: 160, life: 0.8, kind: 'snow', size: rand(13, 7), color: '#ffffff' }); } else if (k === 'hjem') { fx.hearts(a.x + 30, a.y - 100, 4); sfx.giggle(); } },
  step: (_r, a, dt) => mod(a, dt, 6),
  seated(r, a) { if (!a.lit) r.do(a, 'skift'); r.do(a, 'hjem'); },
};

/** Nordlyset er en harpe: stryg hen over det, og strengene klinger. */
const SKALA = [523, 587, 659, 784, 880, 1047, 1175, 1319];
const nordlys = (i: number): Sted => ({
  env: 'is', w: 600, h: 230, at: (w, h) => [w * (0.74 + i * 0.46), h * 0.27], hit: [-290, -210, 290, 6], z: -900,
  draw(g, a, o) {
    const [c, c2, sd] = AURORA[i]; g.save(); if (o.nat) g.globalCompositeOperation = 'lighter'; g.globalAlpha *= (o.nat ? 0.7 : 0.5) + Math.sin(o.t * 0.5 + i * 2.1) * 0.14 + (a.wob > 0 ? a.wob * 0.25 : 0); g.save(); g.translate(Math.sin(o.t * 0.13 + i * 2) * 10, -86); g.transform(0.78 * (1 + Math.sin(o.t * 0.17 + i) * 0.03), 0, Math.sin(o.t * 0.23 + i * 1.7) * 0.18, 0.84 + Math.sin(o.t * 0.41 + i * 2.3) * 0.08, 0, 0); sprite(g, 'nordlys' + i, 800, 260, (q) => curtain(q, c, c2, sd), 0.5); g.restore();
    for (let k = 0; k < 8; k++) { const v = a.q[k] ?? 0; if (v < 0.03) continue; const x = -252 + k * 72, b = Math.sin(o.t * 26) * v * 9; g.globalAlpha = v; const gr = g.createLinearGradient(0, -200, 0, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.55, k % 2 ? c : c2); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.strokeStyle = gr; for (const lw of [38, 9]) { g.lineWidth = lw * (0.6 + v * 0.4); g.beginPath(); g.moveTo(x, -200); g.quadraticCurveTo(x + b * 2, -100, x, 0); g.stroke(); } }
    g.restore();
  },
  tap: (r, a, x) => streng(r, a, x), rub: (r, a, x) => { const k = clamp(Math.floor((x + 288) / 72), 0, 7); if (k !== a.slot) streng(r, a, x); },
  ev(_r, a, k, v) { if (k !== 'streng') return; const n = +v; a.q[n] = 1; a.wob = 1; const f = SKALA[n] * [1, 1.5, 0.75][i]; bell(f, 0.22, 0, 1.8); bell(f * 2, 0.07, 0.02, 1.2); const x = a.x - 252 + n * 72; for (let j = 0; j < 3; j++) fx.emit({ x: x + rand(20, -20), y: a.y - rand(160, 40), vy: 30, life: 1.2, kind: 'star', size: rand(15, 8), color: pick(['#c9fff0', '#d9ccff', '#ffffff']) }); },
  step: (_r, a, dt) => { a.wob = sluk(a.wob, dt, 1.2); for (let k = 0; k < 8; k++) a.q[k] = sluk(a.q[k] ?? 0, dt, 1.7); },
});
const streng = (r: Rum, a: Ting, x: number) => { a.slot = clamp(Math.floor((x + 288) / 72), 0, 7); r.do(a, 'streng:' + a.slot); };

/** Fiskehullet: et tryk, og stangen bøjer. Af og til er det en fisk, af og til en støvle eller en nysgerrig sæl. */
const FANGST = ['fisk', 'stoevle', 'fisk', 'sael', 'fisk', 'stjerne'] as const;
const fiskehul: Sted = {
  env: 'is', w: 190, h: 150, at: (w, h) => [w * 1.2, h * 0.725], hit: [-90, -140, 120, 34], z: -14, n: -1,
  draw(g, a, o) {
    const b = a.lit ? Math.min(1, a.onT > 2 ? (2.8 - a.onT) * 2 : 1) : 0, bob = a.lit && a.onT > 2 ? Math.sin(o.t * 22) * 5 : Math.sin(o.t * 2.2) * 2, up = a.lit && a.onT <= 2 ? clamp((2 - a.onT) * 3) * clamp(a.onT * 3) : 0, v = FANGST[Math.max(0, a.n) % 6], tx = 0 + up * 6, ty = -92 + b * 18 - up * 26;
    blok(g, 'fiskehul', [-84, -24, 110, 40], o, (q) => { fill(q, oval(0, 8, 76, 28), 'rgba(110,140,220,.25)'); clay(q, oval(0, 2, 72, 25), '#f6fbff', -23, 27, 4); fill(q, oval(0, 0, 56, 17), '#2a6fb4'); fill(q, oval(0, 4, 54, 13), '#4fa8e2'); });
    if (v === 'sael' && up > 0) { g.save(); g.beginPath(); g.rect(-60, -140, 120, 142); g.clip(); g.translate(0, 62 - up * 62); blok(g, 'saelhoved', [-40, -70, 40, 10], o, (q) => { clay(q, path((p) => { p.moveTo(-32, 10); p.bezierCurveTo(-40, -30, -26, -62, 0, -62); p.bezierCurveTo(26, -62, 40, -30, 32, 10); p.closePath(); }), '#9aa7c4', -62, 10, 5); clay(q, oval(0, -22, 19, 13), '#dfe5f3', -35, -9, 3); fill(q, oval(0, -30, 6, 4.5), '#4a4763'); for (const s of [-1, 1]) line(q, 'rgba(74,71,99,.5)', 2, (c) => { c.moveTo(s * 14, -22); c.lineTo(s * 32, -26); c.moveTo(s * 14, -18); c.lineTo(s * 31, -16); }); }); eyes(g, 0, -40, 30, 6, { blink: blinkAt(o.t, 4), happy: a.onT < 1 }); g.restore(); }
    line(g, 'rgba(90,100,150,.7)', 2, (q) => { q.moveTo(tx, ty); q.lineTo(0, up > 0 && v !== 'sael' ? ty + 34 : -4 + bob); }); if (!up || v === 'sael') { clay(g, circle(0, -4 + bob, 7), PAL.red, -11 + bob, 3 + bob, 2); }
    else { g.save(); g.translate(0, ty + 54); g.rotate(Math.sin(o.t * 9) * 0.14); g.scale(0.62, 0.62); if (v === 'stoevle') blok(g, 'stoevle', [-46, -46, 50, 50], o, (q) => { clay(q, path((p) => { p.moveTo(-26, -40); p.lineTo(14, -40); p.lineTo(16, 4); p.quadraticCurveTo(44, 8, 44, 30); p.lineTo(44, 38); p.lineTo(-26, 38); p.closePath(); }), PAL.green, -40, 38, 6); clay(q, box(-30, -46, 50, 14, 6), '#fff6e6', -46, -32, 2); fill(q, box(-28, 34, 74, 8, 4), '#2f7a48'); }); else icon(g, v === 'stjerne' ? 'stjerne' : 'fisk'); g.restore(); }
    line(g, o.nat ? '#6b4d78' : '#a9714b', 8, (q) => { q.moveTo(98, 20); q.quadraticCurveTo(70 - b * 10, -86, tx, ty); }); clay(g, circle(84, -30, 10), PAL.blue, -40, -20, 2); shadow(g, 100, 22, 18, 0.2);
  },
  tap(r, a) { if (a.lit) return; const n = (a.n + 1) % 6; r.do(a, 'bid:' + n); void r.wait(1.7).then(() => { if (FANGST[n] !== 'fisk' || r.antal('ord:fisk') >= 3) return; const b = r.ny('ord:fisk', a.x + 4, a.y - 60, 0.6, a.y + 56); b.vx = 90; }); },
  ev(r, a, k, v) { if (k !== 'bid') return; a.n = +v; a.lit = true; a.onT = 2.8; sfx.gulp(); void r.wait(0.8).then(() => { sfx.splash(); for (let i = 0; i < 7; i++) fx.emit({ x: a.x, y: a.y, vx: rand(110, -110), vy: rand(-120, -260), g: 800, life: 0.6, kind: 'drop', size: 13, color: '#dff5ff' }); const f = FANGST[a.n % 6]; if (f === 'sael') sfx.woof(); else if (f === 'stoevle') sfx.no(); else if (f === 'stjerne') { sfx.magic(); fx.sparkle(a.x, a.y - 90, '#ffd75e', 14, 240); } }); },
  step: (_r, a, dt) => { if (a.lit && (a.onT -= dt) <= 0) a.lit = false; },
};

/** Kanen flyver gennem nordlyset med sine passagerer. */
const KS = [{ x: -64, y: -44, k: 0.52 }, { x: -4, y: -44, k: 0.52 }];
const kane: Sted = {
  env: 'is', w: 240, h: 110, at: (w, h) => [w * 1.62, h * 0.745], hit: [-130, -120, 130, 8], seats: KS,
  draw(g, a, o) { if (a.y > a.hy - 30) blok(g, 'kaneskygge', [-120, -20, 120, 20], o, (q) => shadow(q, 0, 4, 104, 0.24)); blok(g, 'kanebag', [-130, -120, 60, -10], o, (q) => { clay(q, path((p) => { p.moveTo(-108, -30); p.bezierCurveTo(-126, -70, -122, -106, -96, -112); p.quadraticCurveTo(-82, -80, -40, -78); p.lineTo(40, -78); p.lineTo(40, -30); p.closePath(); }), '#b93a4c', -112, -30, 5); }); },
  over(g, _a, o) {
    blok(g, 'kanefor', [-134, -124, 140, 12], o, (q) => {
      line(q, '#f2b52c', 8, (c) => { c.moveTo(-104, -2); c.lineTo(76, -2); c.bezierCurveTo(112, -2, 120, -34, 100, -44); c.bezierCurveTo(84, -50, 80, -30, 92, -28); }); for (const x of [-72, 40]) line(q, '#f2b52c', 7, (c) => { c.moveTo(x, -4); c.lineTo(x + 6, -26); });
      const b = path((p) => { p.moveTo(-112, -62); p.quadraticCurveTo(-84, -56, -40, -56); p.lineTo(30, -56); p.quadraticCurveTo(58, -58, 66, -92); p.quadraticCurveTo(84, -96, 86, -76); p.quadraticCurveTo(86, -24, 40, -20); p.lineTo(-78, -20); p.quadraticCurveTo(-112, -24, -112, -62); }); clay(q, b, '#e2504e', -92, -20, 6); line(q, '#ffcb3a', 5, (c) => { c.moveTo(-104, -50); c.quadraticCurveTo(-84, -45, -40, -45); c.lineTo(32, -45); c.quadraticCurveTo(62, -46, 72, -78); }); for (const x of [-76, -36, 4, 42]) { clay(q, circle(x, -33, 7), '#ffcb3a', -40, -26, 2); } gloss(q, -20, -52, 40, 3, 0, 0.4);
    });
  },
  tap(r, a) { if (a.route.length) return r.do(a, 'bjaeld'); const x = a.hx, y = a.hy, u = r.h * 0.3; r.do(a, 'afsted'); r.koer(a, [{ x: x + 90, y: y - 90 }, { x: x + 150, y: u + 60 }, { x: x - 20, y: u }, { x: x - r.w * 0.45, y: u + 50 }, { x: r.w * 0.62, y: u + 4 }, { x: r.w * 0.5, y: u + 90 }, { x: r.w * 0.7, y: u + 130 }, { x: x - 240, y: y - 130 }, { x, y }], 460, true); },
  ev(r, a, k) { [1568, 1976, 1568, 2349].forEach((f, i) => bell(f, 0.16, i * 0.11, 0.4)); if (k === 'afsted') sfx.whoosh(); alle(r, a, 'fryd'); },
  step(r, a, dt) {
    const d = Math.hypot(a.x - a.px, a.y - a.vy); if (a.y < a.hy - 20 && d > 0.4) { for (const c of ['#ffe27a', '#c9fff0']) if (Math.random() < 0.5) fx.emit({ x: a.x - (a.flip ? -1 : 1) * rand(110, 60), y: a.y - rand(40), vy: 30, g: 50, life: 1.1, kind: 'star', size: rand(17, 8), color: c }); if ((a.yum -= dt) < 0) { a.yum = 0.3; bell(2093, 0.05, 0, 0.2); for (const b of gaester(a)) b.happy = 1; } }
    a.px = a.x; a.vy = a.y; void r;
  },
  // Nordlyset synger, når kanen flyver igennem det
  live(r, a) { if (a.y > r.h * 0.5) return; for (const n of r.ting) if (n.S && n.id.startsWith('nordlys') && Math.abs(a.x - n.x) < 280) n.S.rub!(r, n, a.x - n.x, 0); },
  seated: (r, a, b) => { r.do(b, 'fryd'); void r.wait(0.9).then(() => { if (b.on === a && !b.held && !a.route.length) kane.tap(r, a, 0, 0); }); },
};

/** Snebolde: tag en, og kast den. */
const snebolde: Sted = {
  env: 'is', w: 110, h: 80, at: (w, h) => [w * 0.235, h * 0.765], hit: [-60, -84, 60, 6],
  draw: (g, _a, o) => blok(g, 'snebolde', [-70, -90, 70, 16], o, (q) => { shadow(q, 0, 3, 54, 0.2); for (const [x, y] of [[-32, -14], [0, -14], [32, -14], [-16, -38], [16, -38], [0, -61]]) clay(q, circle(x, y, 17), '#f4f9ff', y - 17, y + 17, 4); }),
  tap() {}, grab: (r) => (r.antal('pynt:snebold') < 6 ? 'pynt:snebold' : null),
};
export const is = { rutsje, iglo, nordlys0: nordlys(0), nordlys1: nordlys(1), nordlys2: nordlys(2), fiskehul, kane, snebolde } satisfies Record<string, Sted>;
