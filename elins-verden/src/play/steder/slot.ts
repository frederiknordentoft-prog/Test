/** Prinsesseslottets steder. Springvandet står også i byens park. */
import type { G } from '../../engine/scene';
import { fx } from '../../engine/particles';
import { PAL, box, circle, clay, fill, gloss, line, oval, path, poly } from '../../art/kit';
import { arch, banquet, envSpots, fountain, jets, spot, throne } from '../../art/envs';
import { FIGS, type FigId } from '../../art/figures';
import { bell, hiss, sfx, tone } from '../../engine/audio';
import { clamp, ease, pick, rand } from '../../engine/util';
import type { Rum } from '../rum';
import type { Ting } from '../ting';
import { blok, doerEv, floej, mod, sluk, type Sted } from './faelles';

/** Sætter man sig på tronen, spiller fanfaren, og man får krone på. Alle i nærheden hilser. */
const trone: Sted = {
  env: 'slot', w: 200, h: 240, at: (w, h) => envSpots(w, h).slot.trone, hit: [-96, -236, 96, 14], z: -14, seats: [{ x: 0, y: -46, k: 0.62 }],
  draw(g, a, o) { blok(g, 'trone', [-112, -262, 112, 24], o, throne); if (o.nat) spot(g, 0, -110, 120, '#ffc861', 0.25); void a; },
  over(g, a, o) { if (a.load[0]) blok(g, 'tronarme', [-62, -104, 62, -30], o, (q) => { for (const d of [-1, 1]) { clay(q, box(d * 46 - 9, -84, 18, 44, 8), '#f2b52c', -84, -40, 3); clay(q, circle(d * 46, -86, 12), '#ffcb3a', -98, -74, 3); } }); },
  tap(r, a) { const b = a.load[0]; if (b) { r.do(a, 'fanfare'); r.do(b, 'hop'); hils(r, a, b); } else r.do(a, 'glimt'); },
  ev(r, a, k) { if (k === 'fanfare') { sfx.fanfare(); fx.sparkle(a.x, a.y - 180, '#ffd75e', 18, 300); } else if (k === 'glimt') { sfx.magic(); fx.sparkle(a.x, a.y - 120, '#ffd75e', 12, 220); } void r; },
  seated(r, a, b) { r.do(a, 'fanfare'); void r.wait(0.55).then(() => { if (b.on !== a) return; r.krone(b); hils(r, a, b); }); },
};
const hils = (r: Rum, a: Ting, b: Ting) => r.ting.filter((o) => o.alive && o !== b && !o.busy && Math.abs(o.x - a.x) < 420).slice(0, 5).forEach((o, i) => void r.wait(0.3 + i * 0.16).then(() => r.do(o, 'vink')));

/** Tårndøren: hver gang gemmer den på noget nyt. Går en ven ind, kommer han ud på balkonen. */
const HUL = arch(0, 0, 66, 108), BAG: (FigId | 'balloner' | 'konfetti')[] = ['balloner', 'spoegelse', 'konfetti', 'drage', 'froe', 'ridder'];
const taarndoer: Sted = {
  env: 'slot', w: 90, h: 130, at: (w, h) => envSpots(w, h).slot.taarn, hit: [-60, -132, 60, 8], doer: true, hul: HUL, seats: [{ x: 0, y: -4, k: 0.5, staa: true, inde: true }],
  draw(g, a, o) {
    if (a.v < 0.02 || a.load[0]) return; const b = BAG[a.n % BAG.length], k = ease.back(clamp(a.v * 1.3 - 0.2)); g.save(); g.clip(HUL); spot(g, 0, -40, 90, '#ffd98a', 0.5 * a.v);
    if (b in FIGS) { g.translate(0, 4 + (1 - k) * 120); g.scale(0.44, 0.44); FIGS[b as FigId].draw(g, { t: o.t, happy: true, open: 0.4 + Math.sin(o.t * 6) * 0.3 }); if (b === 'froe') { g.translate(0, -166); clay(g, path((p) => { p.moveTo(-34, 0); p.lineTo(-38, -40); p.lineTo(-16, -20); p.lineTo(0, -48); p.lineTo(16, -20); p.lineTo(38, -40); p.lineTo(34, 0); p.closePath(); }), PAL.yellow, -48, 0, 4); } }
    g.restore();
  },
  over(g, a, o) { g.save(); if (a.v < 0.45) g.clip(HUL); floej(g, -34, 1, a.v, () => { blok(g, 'taarndoer', [-2, -114, 72, 4], o, (q) => { clay(q, arch(34, 1, 68, 110), '#a9714b', -108, 0, 4); q.save(); q.clip(arch(34, 1, 68, 110)); for (const x of [17, 34, 51]) line(q, 'rgba(90,50,40,.3)', 3, (c) => { c.moveTo(x, -110); c.lineTo(x, 0); }); for (const y of [-78, -26]) clay(q, box(0, y, 46, 9, 4), '#7d6a94', y, y + 9, 2); q.restore(); clay(q, circle(54, -48, 6), '#ffcb3a', -54, -42, 2); }); }); g.restore(); },
  tap(r, a) { if (a.lit) return r.do(a, 'luk'); let n = a.n; do n++; while (r.has('fig:' + BAG[n % BAG.length])); r.do(a, 'aabn:' + (n % BAG.length)); a.rest = 5; },
  ev(r, a, k, v) {
    if (v) a.n = +v; doerEv(a, k); if (k !== 'aabn' || a.load[0] || !v) return; const b = BAG[a.n]; void r.wait(0.25).then(() => {
      if (b === 'konfetti') { sfx.fanfare(); for (let i = 0; i < 40; i++) fx.emit({ x: a.x, y: a.y - 60, vx: rand(330, -260), vy: rand(-160, -560), g: 520, life: rand(2, 1.1), size: rand(17, 10), vr: rand(9, -9), color: pick([PAL.red, PAL.yellow, PAL.blue, PAL.pink, PAL.green]), kind: 'confetti', drag: 0.5 }); }
      else if (b === 'balloner') { sfx.boing(); a.q = [0, 1, 2, 3, 4].map((i) => -i * 0.16); } else if (b === 'spoegelse') { tone(420, { to: 260, dur: 0.5, vol: 0.2, attack: 0.1 }); r.ting.filter((o) => o.alive && !o.busy && Math.abs(o.x - a.x) < 300 && o.id !== 'spoegelse').slice(0, 3).forEach((o) => r.do(o, 'gys')); }
      else if (b === 'drage') { sfx.strike(); for (let i = 0; i < 6; i++) fx.puff(a.x + 20 + i * 12, a.y - 50, '#cfc6dc', 1); fx.sparkle(a.x + 40, a.y - 50, '#ff9a3d', 10, 200); } else if (b === 'froe') sfx.magic(); else sfx.clop();
    });
  },
  step(r, a, dt) {
    mod(a, dt); if (BAG[a.n % BAG.length] === 'balloner') for (let i = 0; i < a.q.length; i++) a.q[i] += dt * 0.34; void r;
  },
  live(r, a, dt) { if (a.lit && !a.load[0] && a.glow <= 0 && (a.rest -= dt) < 0) r.do(a, 'luk'); a.glow = Math.max(0, a.glow - dt * 3); },
  seated(r, a, b) { void r.wait(0.3).then(() => { if (b.on !== a) return; r.do(a, 'luk'); a.rest = 9; for (let i = 0; i < 4; i++) void r.wait(0.35 + i * 0.22).then(() => sfx.clop()); void r.wait(1.5).then(() => { if (b.on !== a || b.held) return; r.flyt(b, a.x + (r.optager ? 0 : rand(40, -40)), a.y - 176); r.do(b, 'vink'); sfx.fanfare(); fx.confetti(0, 0); fx.sparkle(b.x, b.y - 60, '#ffd75e', 16, 260); }); }); },
};
/** Ballonerne fra døren flyver op foran tårnet. */
const balloner = (g: G, a: Ting, t: number) => { a.q.forEach((p, i) => { if (p <= 0 || p > 1.6) return; g.save(); g.translate(Math.sin(t * 1.4 + i * 2) * 16 + (i - 2) * 34 * Math.min(1, p * 2), -50 - p * 420); g.globalAlpha *= clamp((1.6 - p) * 3); const c = [PAL.red, PAL.yellow, PAL.blue, PAL.pink, PAL.green][i]; line(g, 'rgba(255,250,240,.9)', 2.5, (q) => { q.moveTo(0, 26); q.quadraticCurveTo(8, 50, -2, 74); }); clay(g, oval(0, 0, 21, 26), c, -26, 26, 4); clay(g, poly(-5, 31, 5, 31, 0, 24), c, 24, 31, 1); gloss(g, -7, -9, 5, 8, 0.4, 0.6); g.restore(); }); };
{ const d = taarndoer.over!; taarndoer.over = (g, a, o) => { d(g, a, o); balloner(g, a, o.t); }; }

/** Springvandet står altid og sprøjter. Et tryk, og strålerne går helt til vejrs. Man kan bade i det. */
export const springvand = (env: 'slot' | 'by', stone: string): Sted => ({
  env, w: 250, h: 190, at: (w, h) => { const [x, y] = env === 'slot' ? envSpots(w, h).slot.vand : envSpots(w, h).by.vand; return [x, y]; }, hit: [-150, -160, 150, 66], z: -46,
  draw(g, a, o) {
    const [rx, ry] = [a.rv || 147, a.px || 44], W: [number, number, number, number] = [0, 0, rx, ry]; blok(g, 'springvand' + env, [-rx - 60, -190, rx + 60, ry + 60], o, (q) => fountain(q, W, stone, '#8fdcf2', '#5cbbe8'), 9, 0.9); jets(g, W, o.t, o.nat, 1 + a.v * 2.6);
    if (a.v > 0.05) for (let i = 0; i < 5; i++) { const k = (o.t * 1.3 + i / 5) % 1, x = (i - 2) * 22; g.globalAlpha = a.v * (1 - k); line(g, o.nat ? 'rgba(190,220,255,.9)' : '#ffffff', 5, (q) => { q.moveTo(x * 0.3, -130); q.quadraticCurveTo(x * 0.7, -260 - 40 * Math.sin(i * 2), x * (1 + k), -150 + k * 160); }); } g.globalAlpha = 1;
  },
  tap(r, a) { r.do(a, 'sprojt'); r.ting.filter((b) => b.alive && b.water && Math.abs(b.x - a.x) < 200).forEach((b, i) => void r.wait(0.2 + i * 0.15).then(() => r.do(b, 'fryd'))); },
  ev(_r, a, k) { if (k !== 'sprojt') return; a.lit = true; a.onT = 3.2; sfx.splash(); hiss(1500, { to: 2600, dur: 1.6, vol: 0.14 }); [0, 4, 7, 12, 16].forEach((n, i) => bell(523 * 2 ** (n / 12), 0.16, i * 0.1, 0.7)); for (let i = 0; i < 16; i++) fx.emit({ x: a.x + rand(20, -20), y: a.y - 150, vx: rand(230, -230), vy: rand(-260, -480), g: 900, life: 1.2, kind: 'drop', size: rand(17, 9), color: i % 3 ? '#cdefff' : '#ffffff', drag: 0.95 }); },
  step(_r, a, dt) { const [, , rx, ry] = env === 'slot' ? envSpots(_r.w, _r.h).slot.vand : envSpots(_r.w, _r.h).by.vand; a.rv = rx; a.px = ry; mod(a, dt, 4); if ((a.onT -= dt) <= 0) a.lit = false; },
});

/** Vindebroen over voldgraven. Oppe (lit) kan ingen gå over, og de, der står på den, rutsjer af. Nede i vandet bor søslangen. */
const bro: Sted = {
  env: 'slot', w: 220, h: 100, at: (w, h) => envSpots(w, h).slot.bro, hit: [-100, -60, 100, 50], z: -60,
  draw(g, a, o) {
    const L = 184, v = ease.inOut(a.v), an = v * 1.32, X = -92, dx = Math.cos(an) * L, dy = -Math.sin(an) * L, y0 = -30, y1 = 36, P = (k: number, y: number): [number, number] => [X + dx * k, y + dy * k];
    if (v > 0.05) { // søslangen kigger op, når broen er oppe
      const u = clamp(v * 1.4 - 0.4) * (0.86 + Math.sin(o.t * 1.3) * 0.14), hy = 74 - u * 78; g.save(); g.beginPath(); g.rect(-60, -200, 130, 262); g.clip(); g.translate(8, 0); blok(g, 'slange', [-44, -20, 44, 130], { ...o }, (q) => { q.translate(0, 34); clay(q, path((p) => { p.moveTo(-15, 96); p.bezierCurveTo(-22, 50, -20, 20, -28, 0); p.bezierCurveTo(-34, -40, 34, -40, 28, 0); p.bezierCurveTo(22, 20, 24, 50, 17, 96); p.closePath(); }), '#4fc2a0', -34, 96, 6); fill(q, path((p) => { p.moveTo(-9, 96); p.bezierCurveTo(-13, 50, -11, 26, 0, 24); p.bezierCurveTo(12, 26, 14, 50, 11, 96); p.closePath(); }), '#c9f2d8'); for (const s of [-1, 1]) clay(q, path((p) => { p.moveTo(s * 12, -28); p.quadraticCurveTo(s * 14, -48, s * 26, -44); p.quadraticCurveTo(s * 26, -30, s * 20, -22); p.closePath(); }), '#ff9fc0', -46, -22, 2); clay(q, oval(0, 8, 24, 13), '#8fe0c0', -5, 21, 3); for (const s of [-1, 1]) fill(q, circle(s * 8, 4, 2.4), '#2f7f68'); line(q, '#2f7f68', 3, (c) => { c.moveTo(-9, 12); c.quadraticCurveTo(0, 18, 9, 12); }); }); void hy; g.restore();
    }
    for (const [y, w] of [[y0 - 4, 1]] as const) line(g, o.nat ? '#6d679a' : '#8d8798', 5 * w, (q) => { q.moveTo(-104, -172); const [ex, ey] = P(0.92, y); q.quadraticCurveTo((ex - 104) / 2, (ey - 172) / 2 + (1 - v) * 26, ex, ey); });
    const deck = path((p) => { p.moveTo(...P(0, y0)); p.lineTo(...P(1, y0)); p.lineTo(...P(1, y1)); p.lineTo(...P(0, y1)); p.closePath(); }), c = o.nat ? '#8a6088' : '#c98a55'; if (v < 0.5) fill(g, path((p) => { p.moveTo(X, y1); p.lineTo(X + dx, y1 + dy); p.lineTo(X + dx, y1 + dy + 13); p.lineTo(X, y1 + 13); p.closePath(); }), o.nat ? '#5f4470' : '#94602f');
    clay(g, deck, c, y0 + Math.min(0, dy), y1, 4); for (let i = 1; i < 8; i++) line(g, 'rgba(90,50,40,.3)', 3, (q) => { q.moveTo(...P(i / 8, y0 + 2)); q.lineTo(...P(i / 8, y1 - 2)); }); for (const y of [y0 + 5, y1 - 6]) line(g, o.nat ? '#a9789a' : '#e5b57c', 6, (q) => { q.moveTo(...P(0.02, y)); q.lineTo(...P(0.98, y)); });
  },
  tap(r, a) { r.do(a, a.lit ? 'ned' : 'op'); },
  ev(r, a, k) {
    a.lit = k === 'op'; for (let i = 0; i < 7; i++) tone(k === 'op' ? 200 + i * 22 : 360 - i * 24, { dur: 0.05, vol: 0.14, at: i * 0.13, type: 'square' }); if (k === 'ned') void r.wait(0.9).then(() => { sfx.snap(); fx.puff(a.x + 90, a.y, '#fff3df', 4); });
    else { void r.wait(0.9).then(() => { if (a.lit) { sfx.gulp(); for (let i = 0; i < 6; i++) fx.emit({ x: a.x + rand(50, -30), y: a.y + 50, vx: rand(60, -60), vy: rand(-90, -190), g: 700, life: 0.6, kind: 'drop', size: 12, color: '#dff5ff' }); } }); if (!r.kino) for (const b of r.ting) if (b.alive && !b.on && !b.held && !b.fly && Math.abs(b.x - a.x) < 100 && Math.abs(b.y - a.y) < 46) { r.do(b, 'fryd'); r.glid(b, [{ x: b.x, y: b.y }, { x: a.x - 130, y: b.y + 6 }], 0); } }
  },
  step: (_r, a, dt) => mod(a, dt, 2.6),
};

/** Tre klokker med reb. Hænger en ven i rebet, ringer klokken af sig selv. */
const REB = [-72, 0, 72], TONE = [523, 659, 784], KLANG = [PAL.pink, PAL.yellow, '#7fd0ff'];
const klokker: Sted = {
  env: 'slot', w: 230, h: 270, at: (w, h) => envSpots(w, h).slot.klokker, hit: [-112, -272, 112, 20],
  seats: REB.map((x) => ({ x, y: -34, k: 0.46 })), seatAt: (a, i, t) => { const s = Math.sin(t * 5.2) * (a.q[i] ?? 0); return { x: REB[i] + s * 10, y: -34 + s * 14, rot: s * 0.16 }; },
  draw(g, a, o) {
    REB.forEach((x, i) => { const s = Math.sin(o.t * 5.2) * (a.q[i] ?? 0); g.save(); g.translate(x, -262); g.rotate(s * 0.5); blok(g, 'klokke' + i, [-34, -6, 34, 78], o, (q) => { line(q, '#7d6a94', 6, (c) => { c.moveTo(0, -4); c.lineTo(0, 10); }); clay(q, circle(0, 66, 8), '#7d6a94', 58, 74, 2); clay(q, path((p) => { p.moveTo(-10, 8); p.quadraticCurveTo(0, 0, 10, 8); p.bezierCurveTo(26, 22, 16, 48, 32, 62); p.quadraticCurveTo(0, 70, -32, 62); p.bezierCurveTo(-16, 48, -26, 22, -10, 8); }), i === 1 ? '#ffcb3a' : '#f5b83d', 4, 66, 5); fill(q, path((p) => { p.moveTo(-23, 47); p.quadraticCurveTo(0, 53, 23, 47); p.lineTo(25, 54); p.quadraticCurveTo(0, 60, -25, 54); p.closePath(); }), KLANG[i]); gloss(q, -10, 24, 4, 11, 0.3, 0.6); }); g.restore(); });
  },
  over(g, a, o) { REB.forEach((x, i) => { const s = Math.sin(o.t * 5.2) * (a.q[i] ?? 0); if (!a.load[i]) { line(g, o.nat ? '#a99ac4' : '#e8cfa0', 5, (q) => { q.moveTo(x, -158); q.quadraticCurveTo(x + s * 14, -90, x + s * 12, -22 + s * 14); }); g.save(); g.translate(x + s * 12, -14 + s * 14); clay(g, circle(0, 0, 11), KLANG[i], -11, 11, 3); g.restore(); } else line(g, o.nat ? '#a99ac4' : '#e8cfa0', 5, (q) => { q.moveTo(x, -158); q.lineTo(x + s * 10, -100 + s * 14); }); }); },
  tap(r, a, x) { const i = x < -36 ? 0 : x < 36 ? 1 : 2; a.slot = i; r.do(a, 'kling:' + i); },
  rub(r, a, x) { const i = x < -36 ? 0 : x < 36 ? 1 : 2; if (i !== a.slot) { a.slot = i; r.do(a, 'kling:' + i); } },
  ev(_r, a, k, v) { if (k !== 'kling') return; const i = +v; a.q[i] = 1; bell(TONE[i], 0.42, 0, 2.2); bell(TONE[i] * 2.01, 0.1, 0.01, 1.2); fx.emit({ x: a.x + REB[i], y: a.y - 300, vx: rand(40, -40), vy: -90, life: 1.3, kind: 'note', size: 24, color: KLANG[i], rot: 0 }); const b = a.load[i]; if (b) b.happy = 1.4; },
  step: (_r, a, dt) => { for (let i = 0; i < 3; i++) a.q[i] = sluk(a.q[i] ?? 0, dt, a.load[i] ? 0.5 : 0.9); },
  live(r, a, dt) { for (let i = 0; i < 3; i++) if (a.load[i] && (a.q[i] ?? 0) < 0.42 && !a.load[i]!.asleep && (a.rest -= dt) < 0) { a.rest = 0.3; r.do(a, 'kling:' + i); } },
  seated: (r, a, b, i) => { r.do(b, 'fryd'); r.do(a, 'kling:' + i); },
};

/** Festbordet: et stykke kage til den nærmeste. */
const bord: Sted = {
  env: 'slot', w: 230, h: 180, at: (w, h) => envSpots(w, h).slot.bord, hit: [-116, -196, 116, 6],
  draw(g, a, o) { g.rotate(a.wob * 0.01); blok(g, 'bord', [-134, -200, 134, 20], o, banquet); },
  tap(r, a) { a.wobV = 5; const b = r.naer(a, 420, (o) => o.alive && !o.busy && !o.pony); if (b) r.do(b, 'spis:kage'); else r.do(a, 'klir'); },
  ev(_r, a, k) { if (k === 'klir') { [1568, 1865, 2093].forEach((f, i) => bell(f, 0.14, i * 0.09, 0.5)); fx.sparkle(a.x, a.y - 180, '#ffb3cc', 10, 180); } },
  step: (_r, a, dt) => { a.wobV += (-a.wob * 60 - a.wobV * 5) * dt; a.wob += a.wobV * dt; },
};
export const slot = { trone, taarndoer, springvand: springvand('slot', '#f3e7f5'), bro, klokker, bord } satisfies Record<string, Sted>;
