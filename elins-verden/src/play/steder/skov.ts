/** Feskovens steder. */
import { fx } from '../../engine/particles';
import { PAL, blinkAt, box, circle, clay, eyes, fill, line, oval, path, shadow } from '../../art/kit';
import { blobs, bloom, envSpots, lily, lump, spot } from '../../art/envs';
import { bell, hiss, sfx, tone } from '../../engine/audio';
import { TAU, clamp, ease, light, rand } from '../../engine/util';
import type { Rum } from '../rum';
import type { Ting } from '../ting';
import { alle, blok, gaester, sluk, type Sted } from './faelles';

/** Elevatoren op til træhuset: en kurv i et reb med en svingel. rv er vejen op til balkonen. */
const kurvY = (a: Ting) => ease.inOut(a.v) * (a.rv || 150);
const kurv: Sted = {
  env: 'skov', w: 130, h: 110, at: (w, h) => [envSpots(w, h).skov.kurv[0], envSpots(w, h).skov.kurv[2]], hit: [-66, -170, 66, 10], skred: (a) => [0, -kurvY(a)],
  seats: [{ x: -20, y: -16, k: 0.48, staa: true }, { x: 22, y: -16, k: 0.48, staa: true }], seatAt: (a, i) => ({ x: i ? 22 : -20, y: -16 - kurvY(a), rot: 0 }),
  draw(g, a, o) {
    const y = -kurvY(a), top = -(a.rv || 150) - 128, moves = Math.abs((a.lit ? 1 : 0) - a.v) > 0.03; if (a.v < 0.3) blok(g, 'kurvskygge', [-60, -14, 60, 18], o, (q) => shadow(q, 0, 2, 52, 0.24)); g.save(); g.translate(0, top); g.rotate(moves ? o.t * 5 : 0); clay(g, circle(0, 0, 13), o.nat ? '#a98a3a' : PAL.yellow, -13, 13, 3); for (let i = 0; i < 4; i++) { g.rotate(TAU / 4); line(g, '#8a5a3b', 3, (q) => { q.moveTo(0, 0); q.lineTo(9, 0); }); } g.restore();
    line(g, o.nat ? '#9d8f9a' : '#e8cfa0', 5, (q) => { q.moveTo(0, top + 12); q.lineTo(0, y - 96); q.moveTo(0, y - 96); q.lineTo(-46, y - 44); q.moveTo(0, y - 96); q.lineTo(46, y - 44); });
    g.translate(0, y); blok(g, 'kurvbag', [-60, -54, 60, 4], o, (q) => clay(q, oval(0, -42, 50, 9), '#a9714b', -51, -33, 2));
  },
  over(g, a, o) { g.translate(0, -kurvY(a)); blok(g, 'kurvfor', [-62, -56, 62, 8], o, (q) => { const b = path((p) => { p.moveTo(-50, -42); p.quadraticCurveTo(0, -28, 50, -42); p.quadraticCurveTo(46, -6, 34, 0); p.quadraticCurveTo(0, 8, -34, 0); p.quadraticCurveTo(-46, -6, -50, -42); }); clay(q, b, '#d9a066', -42, 4, 5); q.save(); q.clip(b); for (let j = 0; j < 4; j++) for (let i = -5; i < 6; i++) line(q, (i + j) & 1 ? 'rgba(120,70,40,.3)' : 'rgba(255,236,200,.45)', 5, (c) => { c.moveTo(i * 11 - 5, -30 + j * 10 + 3); c.lineTo(i * 11 + 5, -30 + j * 10); }); q.restore(); line(q, '#c08850', 9, (c) => { c.moveTo(-50, -42); c.quadraticCurveTo(0, -28, 50, -42); }); for (const x of [-26, 0, 26]) bloom(q, x, -35 + (x ? 0 : 3), 8, x ? '#ff9fc0' : '#ffdf8f'); }, 4); },
  tap: (r, a) => r.do(a, a.lit ? 'ned' : 'op'),
  ev(_r, a, k) { a.lit = k === 'op'; for (let i = 0; i < 6; i++) tone(a.lit ? 300 + i * 50 : 600 - i * 50, { dur: 0.06, vol: 0.12, at: i * 0.17, type: 'triangle' }); alle(_r, a, 'fryd'); },
  step(r, a, dt) { const e = envSpots(r.w, r.h).skov.kurv; a.rv = e[2] - e[1] + 4; const d = (a.lit ? 1 : 0) - a.v; a.v += Math.sign(d) * Math.min(Math.abs(d), dt * 0.7); },
  seated: (r, a, b) => { r.do(b, 'fryd'); void r.wait(0.7).then(() => { if (b.on === a && !b.held && !a.lit) r.do(a, 'op'); }); },
};

/** Gyngen i lianerne. */
const gyngeV = (a: Ting) => Math.sin(a.spin) * (0.07 + (a.q[0] ?? 0));
const gynge: Sted = {
  env: 'skov', w: 120, h: 260, at: (w, h) => [envSpots(w, h).skov.gynge[0], h * 0.5 + 34], hit: [-70, -130, 70, 24],
  seats: [{ x: 0, y: -22, k: 0.56 }], seatAt: (a) => { const v = gyngeV(a), L = 250; return { x: -Math.sin(v) * L, y: -276 + Math.cos(v) * L + 4, rot: v }; },
  draw(g, a, o) {
    blok(g, 'gyskygge', [-60, -12, 60, 16], o, (q) => shadow(q, 0, 2, 46, 0.16)); const L = 250; g.save(); g.translate(0, -276); g.rotate(gyngeV(a)); line(g, o.nat ? '#4a8a86' : '#6fbf6c', 5, (q) => { for (const d of [-32, 32]) { q.moveTo(d * 0.9, -4); q.quadraticCurveTo(d * 1.12, L / 2, d, L); } });
    blok(g, 'gyngeloev', [-56, -26, 56, 26], o, (q) => lump(q, blobs(-34, -4, 13, -16, 2, 12, 4, -3, 13, 22, 2, 12, 38, -4, 12), '#5fb87a', -16, 14, 4)); g.translate(0, L); blok(g, 'gyngebraet', [-60, -20, 60, 24], o, (q) => { clay(q, box(-46, -4, 92, 16, 8), '#e0a05f', -4, 12, 3); for (const d of [-34, 34]) bloom(q, d, -5, 10, '#ff9fc0'); }, 5); g.restore();
  },
  tap: (r, a) => { r.do(a, 'skub'); alle(r, a, 'fryd'); }, ev(_r, a, k) { if (k === 'skub') { a.q[0] = Math.min(0.42, (a.q[0] ?? 0) + 0.24); sfx.whoosh(); } },
  step: (_r, a, dt) => { a.spin += dt * 2.3; a.q[0] = sluk(a.q[0] ?? 0, dt, a.load[0] ? 0.09 : 0.3); if (a.load[0] && a.q[0] > 0.1) a.load[0].happy = 0.5; },
  seated: (r, a, b) => { r.do(b, 'fryd'); r.do(a, 'skub'); },
};

/** Åkanderne: hop fra blad til blad og i land. */
const BLAD = [{ x: -118, y: -6, s: 1.7, c: '#ff9fc0' }, { x: -6, y: 18, s: 2, c: undefined }, { x: 104, y: -4, s: 1.7, c: '#fff0f3' }];
const blad = (a: Ting, i: number, t: number) => ({ x: BLAD[i].x, y: BLAD[i].y + Math.sin(t * 1.5 + i * 2) * 2 + (a.q[i] ?? 0) * 9 });
const aakander: Sted = {
  env: 'skov', w: 330, h: 60, at: (w, h) => [w * 0.8, h * 0.755], hit: [-170, -34, 160, 48], z: -40,
  seats: BLAD.map((b) => ({ x: b.x, y: b.y - 2, k: 0.62, staa: true })), seatAt: (a, i, t) => ({ ...blad(a, i, t), rot: 0 }),
  draw(g, a, o) { BLAD.forEach((b, i) => { const p = blad(a, i, o.t); g.save(); g.translate(p.x, p.y); const k = a.q[i] ?? 0; if (k > 0.05) { g.globalAlpha *= k; line(g, '#ffffff', 3, (q) => q.ellipse(0, 6, 52 + (1 - k) * 40, 20 + (1 - k) * 14, 0, 0, TAU)); g.globalAlpha /= k; } g.rotate(Math.sin(o.t * 0.9 + i) * 0.04); blok(g, 'blad' + i, [-64, -62, 64, 34], o, (q) => lily(q, 0, 0, b.s, a.load[i] ? undefined : b.c)); g.restore(); }); },
  tap(r, a, x) { const i = x < -62 ? 0 : x < 50 ? 1 : 2, b = a.load[i]; r.do(a, 'blop:' + i); if (b) hopVidere(r, a, b, i); },
  ev(_r, a, k, v) { if (k !== 'blop') return; const i = +v; a.q[i] = 1; tone([392, 494, 587][i], { to: [523, 659, 784][i], dur: 0.12, vol: 0.3 }); hiss(900, { to: 400, dur: 0.14, vol: 0.12 }); for (let j = 0; j < 4; j++) fx.emit({ x: a.x + BLAD[i].x + rand(40, -40), y: a.y + BLAD[i].y, vx: rand(70, -70), vy: rand(-70, -150), g: 700, life: 0.5, kind: 'drop', size: 11, color: '#dff5ff' }); },
  step: (_r, a, dt) => { for (let i = 0; i < 3; i++) a.q[i] = sluk(a.q[i] ?? 0, dt, 2.4); },
  seated: (r, a, b, i) => { r.do(a, 'blop:' + i); r.do(b, 'fryd'); void r.wait(0.8).then(() => { if (b.on === a && b.slot === i && !b.held) hopVidere(r, a, b, i); }); },
};
/** Næste blad, og efter det sidste i land. Er bladet optaget, venter man på det, man står på. */
function hopVidere(r: Rum, a: Ting, b: Ting, i: number) {
  if (i < 2 && a.load[i + 1]) return; const p = r.seat(a, i), n = i < 2 ? r.seat(a, i + 1) : { x: a.x + 236, y: a.y + 44 };
  r.glid(b, [{ x: p.x, y: p.y }, { x: n.x, y: n.y }], 78, () => { if (i > 1) return r.do(b, 'hop'); r.mount(b, a, i + 1); r.do(a, 'blop:' + (i + 1)); void r.wait(0.45).then(() => { if (b.on === a && b.slot === i + 1 && !b.held) hopVidere(r, a, b, i + 1); }); });
}

/** Svampene er trommer. Står der nogen på dem, bliver de til et orkester. */
const HAT = [{ x: -146, y: 6, s: 1.9, c: '#ff7f73', f: 98 }, { x: -46, y: -12, s: 1.45, c: '#ffb52e', f: 147 }, { x: 44, y: 8, s: 1.7, c: '#a98bea', f: 131 }, { x: 142, y: -6, s: 1.3, c: '#4fc2b4', f: 196 }];
const svampe: Sted = {
  env: 'skov', w: 390, h: 120, at: (w, h) => [w * 1.47, h * 0.71], hit: [-206, -112, 192, 16], seats: HAT.map((s) => ({ x: s.x, y: s.y - 44 * s.s, k: 0.5, staa: true })),
  seatAt: (a, i) => ({ x: HAT[i].x, y: HAT[i].y - 44 * HAT[i].s + (a.q[i] ?? 0) * 13, rot: 0 }),
  draw(g, a, o) { HAT.forEach((s, i) => { const k = a.q[i] ?? 0; g.save(); g.translate(s.x, s.y); g.scale(1 + k * 0.1, 1 - k * 0.16); blok(g, 'svamp' + i, [-84, -122, 84, 18], o, (q) => { q.scale(s.s, s.s); shadow(q, 2, 2, 32, 0.22); clay(q, path((p) => { p.moveTo(-14, 2); p.quadraticCurveTo(-9, -14, -12, -30); p.lineTo(12, -30); p.quadraticCurveTo(9, -14, 14, 2); p.quadraticCurveTo(0, 7, -14, 2); }), '#fff3e0', -30, 4, 3); fill(q, oval(0, -26, 34, 7), '#f0d2ae'); clay(q, path((p) => { p.moveTo(-40, -28); p.bezierCurveTo(-40, -56, -22, -60, 0, -60); p.bezierCurveTo(22, -60, 40, -56, 40, -28); p.quadraticCurveTo(0, -16, -40, -28); }), s.c, -60, -20, 5); fill(q, oval(0, -48, 23, 6.5), light(s.c, 0.5)); for (const [x, y, r] of [[-27, -36, 4.5], [-9, -33, 3.5], [12, -35, 5], [28, -38, 3.5]]) fill(q, oval(x, y, r, r * 0.8), 'rgba(255,250,240,.92)'); }, 9); g.restore(); if (k > 0.1) { g.save(); g.globalAlpha *= k; line(g, '#fffaf0', 4, (q) => q.ellipse(s.x, s.y - 48 * s.s, (40 + (1 - k) * 44) * s.s, (12 + (1 - k) * 12) * s.s, 0, 0, TAU)); g.restore(); } }); },
  tap(r, a, x) { const i = naerHat(x); a.slot = i; r.do(a, 'slag:' + i); }, rub(r, a, x) { const i = naerHat(x); if (i !== a.slot) { a.slot = i; r.do(a, 'slag:' + i); } },
  ev(_r, a, k, v) { if (k !== 'slag') return; const i = +v, s = HAT[i]; a.q[i] = 1; tone(s.f * 1.7, { to: s.f, dur: 0.24, vol: 0.5 }); hiss(700, { dur: 0.05, vol: 0.2 }); fx.emit({ x: a.x + s.x, y: a.y + s.y - 60 * s.s, vx: rand(30, -30), vy: -80, life: 1, kind: 'note', size: 20, color: s.c, rot: 0 }); const b = a.load[i]; if (b) { b.happy = 1.2; b.node.poke(4); } },
  step: (_r, a, dt) => { for (let i = 0; i < 4; i++) a.q[i] = sluk(a.q[i] ?? 0, dt, 6); },
  live(r, a, dt) { if (!gaester(a).length || (a.onT -= dt) < 0) return; if ((a.rest -= dt) > 0) return; a.rest += 0.24; const b = (a.n = (a.n + 1) % 16), H = [[0, 6, 8], [4, 12, 14], [2, 7, 10], [3, 11, 15]]; H.forEach((l, i) => { if (a.load[i] && l.includes(b)) r.do(a, 'slag:' + i); }); },
  seated: (r, a, b, i) => { r.do(a, 'slag:' + i); r.do(b, 'fryd'); a.onT = 15.4; a.rest = 0.5; a.n = 15; },
};
const naerHat = (x: number) => HAT.reduce((b, s, i) => (Math.abs(s.x - x) < Math.abs(HAT[b].x - x) ? i : b), 0);

/** Rævehulen. Går man ind, kommer man ud af træstubben et helt andet sted. */
const GAB = path((p) => { p.moveTo(-62, 0); p.bezierCurveTo(-70, -60, -44, -96, 0, -96); p.bezierCurveTo(44, -96, 70, -60, 62, 0); p.quadraticCurveTo(0, 10, -62, 0); });
const hule: Sted = {
  env: 'skov', w: 170, h: 120, at: (w, h) => envSpots(w, h).skov.hule, hit: [-84, -118, 84, 14], hul: GAB, z: -4, seats: [{ x: 0, y: -4, k: 0.5, staa: true, inde: true }], lit: true,
  draw(g, a, o) {
    blok(g, 'hule', [-104, -134, 104, 22], o, (q) => { clay(q, path((p) => { p.moveTo(-90, 6); p.bezierCurveTo(-98, -84, -58, -126, 0, -126); p.bezierCurveTo(58, -126, 98, -84, 90, 6); p.closePath(); }), '#9d90ba', -126, 6, 7); for (const [x, y, r] of [[-72, -70, 15], [-44, -106, 13], [2, -118, 15], [48, -104, 13], [74, -66, 15]]) clay(q, oval(x, y, r, r * 0.76), '#bcb0d4', y - r, y + r, 3); fill(q, GAB, '#4a3a5e'); q.save(); q.clip(GAB); fill(q, oval(0, 4, 62, 18), '#6a567e'); q.restore(); for (const [x, s] of [[-92, 1], [90, 0.8]]) for (const v of [-0.5, 0, 0.5]) line(q, '#5fb56a', 7, (c) => { c.moveTo(x, 10); c.quadraticCurveTo(x + v * 12, -8, x + v * 34, -22 * s); }); }, 12);
    if (a.load[0]) return; const k = a.px, u = clamp(k); g.save(); g.clip(GAB); g.translate(Math.sin(o.t * 0.7) * 6, 10 + (1 - ease.out(u)) * 34); g.scale(0.92, 0.92); if (u > 0.02) { g.save(); g.globalAlpha *= clamp(u * 3); blok(g, 'raevsnude', [-52, -92, 52, 20], o, (q) => { for (const s of [-1, 1]) { clay(q, path((p) => { p.moveTo(s * 10, -58); p.quadraticCurveTo(s * 26, -92, s * 40, -82); p.quadraticCurveTo(s * 46, -60, s * 38, -40); p.closePath(); }), '#ff9350', -88, -40, 3); fill(q, path((p) => { p.moveTo(s * 20, -58); p.quadraticCurveTo(s * 30, -78, s * 36, -72); p.quadraticCurveTo(s * 38, -58, s * 34, -48); p.closePath(); }), '#7a5058'); } clay(q, path((p) => { p.moveTo(-42, -34); p.bezierCurveTo(-40, -70, 40, -70, 42, -34); p.bezierCurveTo(38, -10, 14, 8, 0, 8); p.bezierCurveTo(-14, 8, -38, -10, -42, -34); }), '#ff9350', -66, 8, 5); fill(q, path((p) => { p.moveTo(-41, -28); p.quadraticCurveTo(-14, -34, 0, -12); p.quadraticCurveTo(14, -34, 41, -28); p.bezierCurveTo(34, -8, 14, 8, 0, 8); p.bezierCurveTo(-14, 8, -34, -8, -41, -28); }), '#fff3e2'); clay(q, oval(0, -6, 7, 5.5), '#4a3a4e', -11, 0, 1); }); g.restore(); }
    eyes(g, 0, -34, 40, 6.5, { blink: blinkAt(o.t, 7), happy: a.happy > 0 }, u < 0.4); g.restore();
  },
  tap(r, a) { r.do(a, 'bu'); },
  ev(_r, a, k) { if (k === 'bu') { a.onT = 2.6; a.happy = 1.2; sfx.woof(); } else if (k === 'ind') { hiss(500, { dur: 0.6, vol: 0.2 }); for (let i = 0; i < 5; i++) tone(200 - i * 14, { dur: 0.06, vol: 0.2, at: 0.2 + i * 0.22 }); } },
  step: (_r, a, dt) => { a.v = 1; a.onT -= dt; a.happy -= dt; const to = a.onT > 0 ? 1 : 0.18 + Math.sin(_r.t * 0.5) * 0.2; a.px += (to - a.px) * (1 - Math.exp(-7 * dt)); },
  seated(r, a, b) { void r.wait(0.35).then(() => { if (b.on !== a) return; r.do(a, 'ind'); const o = { p: 0 }; void r.tween(o, { p: 1 }, 0.5).then(() => {}); a.lit = false; void r.wait(1.5).then(() => { a.lit = true; if (b.on !== a || b.held) return; const x = r.w * 1.57, y = r.h * 0.5 - 4; r.flyt(b, x, y); fx.puff(x, y, '#d9b98a', 9); fx.sparkle(x, y - 40, '#ffdf8f', 12, 240); sfx.pop(); r.do(b, 'salto'); if (Math.abs(x - r.camX - r.w / 2) > r.w * 0.42) r.se(x); }); }); },
};

/** Lanternetræet: hver lygte har sin farve og sin tone, og ildfluerne kommer flyvende. */
const LYGT = [{ x: -122, y: -196, c: '#ff9fd0', f: 523 }, { x: -66, y: -158, c: '#ffd86b', f: 659 }, { x: 70, y: -172, c: '#7fd0ff', f: 784 }, { x: 128, y: -208, c: '#9be08a', f: 1047 }];
const lygter: Sted = {
  env: 'skov', w: 310, h: 260, at: (w, h) => [w * 1.765, h * 0.5 + 40], hit: [-160, -250, 164, -100], n: 0,
  draw(g, a, o) { LYGT.forEach((l, i) => { if (!(a.n & (1 << i))) return; const p = 0.75 + Math.sin(o.t * 3 + i * 2) * 0.12; spot(g, l.x, l.y + 22, 110, l.c, p); g.save(); g.globalAlpha *= 0.9; fill(g, box(l.x - 11, l.y + 6, 22, 28, 5), light(l.c, 0.5)); g.restore(); for (let j = 0; j < 4; j++) { const v = o.t * (1.1 + j * 0.2) + j * 1.7 + i, r = 44 + Math.sin(o.t * 0.9 + j) * 12; spot(g, l.x + Math.cos(v) * r, l.y + 22 + Math.sin(v * 1.3) * r * 0.6, 13, '#fff08a', 0.5 + Math.sin(o.t * 4 + j * 2) * 0.5); } }); },
  tap(r, a, x) { let i = 0; LYGT.forEach((l, j) => { if (Math.abs(l.x - x) < Math.abs(LYGT[i].x - x)) i = j; }); a.slot = i; r.do(a, 'lygte:' + i); }, rub(r, a, x) { let i = 0; LYGT.forEach((l, j) => { if (Math.abs(l.x - x) < Math.abs(LYGT[i].x - x)) i = j; }); if (i !== a.slot) { a.slot = i; r.do(a, 'lygte:' + i); } },
  ev(_r, a, k, v) { if (k !== 'lygte') return; const i = +v, l = LYGT[i]; a.n ^= 1 << i; bell(l.f, 0.3, 0, 1.4); if (a.n & (1 << i)) fx.sparkle(a.x + l.x, a.y + l.y + 20, l.c, 9, 170); if (a.n === 15) { sfx.magic(); fx.sparkle(a.x, a.y - 190, '#fff08a', 26, 420); } },
};
export const skov = { kurv, gynge, aakander, svampe, hule, lygter } satisfies Record<string, Sted>;
