/** Superheltebyens steder. */
import { fx, starPath } from '../../engine/particles';
import { PAL, box, circle, clay, fill, line, path, poly, shadow } from '../../art/kit';
import { envSpots, spot } from '../../art/envs';
import { FIGS, type FigId } from '../../art/figures';
import { bell, hiss, sfx, tone } from '../../engine/audio';
import { TAU, clamp, ease, light, pick, rand } from '../../engine/util';
import { mini, type Ting } from '../ting';
import { alle, blok, gaester, mod, sluk, type Sted } from './faelles';
import { springvand } from './slot';

/** Telefonboksen: ind som sig selv, ud som superhelt med kappe. */
const RUDE = box(-40, -168, 80, 160, 6);
const boks: Sted = {
  env: 'by', w: 116, h: 220, at: (w, h) => [w * 1.36, h * 0.745], hit: [-60, -222, 60, 8], hul: RUDE, lit: true, seats: [{ x: 0, y: -8, k: 0.6, staa: true, inde: true }],
  draw(g, a, o) { blok(g, 'boksbag', [-72, -230, 72, 18], o, (q) => { shadow(q, 6, 2, 72, 0.28); clay(q, box(-56, -196, 112, 198, 8), '#d93f4c', -196, 2, 4); fill(q, RUDE, '#8fc4e8'); fill(q, box(-40, -168, 80, 60, 6), '#b8e0f5'); clay(q, box(16, -122, 18, 34, 5), '#5a4a63', -122, -88, 2); }); if (a.wob > 0.02) { g.save(); g.clip(RUDE); for (let i = 0; i < 6; i++) { g.save(); g.translate(0, -88); g.rotate(o.t * 5 + (i * TAU) / 6); fill(g, poly(0, 0, -26, -150, 26, -150), i % 2 ? 'rgba(255,224,110,.9)' : 'rgba(255,143,186,.9)'); g.restore(); } g.restore(); } if (o.nat) spot(g, 0, -90, 90, '#ffe9a0', 0.55); },
  over(g, a, o) {
    if (a.wob > 0.3 && a.load[0]) { g.save(); g.globalAlpha *= clamp(a.wob * 1.2); fill(g, RUDE, '#fffbe0'); g.restore(); }
    blok(g, 'boksfor', [-72, -236, 72, 18], o, (q) => {
      for (const x of [-56, 40]) clay(q, box(x, -190, 16, 192, 4), '#e8505c', -190, 2, 3); clay(q, box(-56, -14, 112, 16, 4), '#e8505c', -14, 2, 3); clay(q, box(-62, -204, 124, 36, 8), '#ff6f78', -204, -168, 4); clay(q, path((p) => { p.moveTo(-54, -202); p.quadraticCurveTo(0, -238, 54, -202); p.closePath(); }), '#e8505c', -222, -200, 4); q.save(); q.translate(0, -186); q.beginPath(); starPath(q, 14); q.fillStyle = '#ffcb3a'; q.fill(); q.restore(); for (const x of [-32, 32]) { q.save(); q.translate(x, -186); q.beginPath(); starPath(q, 8); q.fillStyle = '#fffaf0'; q.fill(); q.restore(); }
      line(q, 'rgba(255,250,240,.95)', 4, (c) => { c.moveTo(0, -166); c.lineTo(0, -14); for (const y of [-128, -90, -52]) { c.moveTo(-40, y); c.lineTo(40, y); } }); fill(q, poly(-36, -40, -6, -164, 10, -164, -22, -20, -36, -20), 'rgba(255,255,255,.22)');
    }, 10);
  },
  tap(r, a) { r.do(a, 'ring'); if (gaester(a).length) return; void r.wait(0.9).then(() => { const b = r.naer(a, 260, (o) => o.alive && !o.busy); if (b) r.do(b, 'vink'); }); },
  ev(r, a, k) { if (k === 'ring') { for (let i = 0; i < 10; i++) bell(i % 2 ? 1320 : 1760, 0.12, (i > 4 ? 0.2 : 0) + i * 0.06, 0.12); a.node.poke(3); } else if (k === 'helt') { a.lit = false; a.onT = 1.4; a.wob = 1; for (let i = 0; i < 12; i++) bell(440 * 2 ** (i / 12), 0.12, i * 0.09, 0.3); void r.wait(1.35).then(() => { sfx.fanfare(); fx.sparkle(a.x, a.y - 90, '#ffd75e', 26, 420); }); } },
  step: (_r, a, dt) => { if ((a.onT -= dt) <= 0) { a.lit = true; a.wob = sluk(a.wob, dt, 6); } mod(a, dt, 12); },
  seated(r, a, b) { void r.wait(0.3).then(() => { if (b.on !== a) return; r.do(a, 'helt'); void r.wait(1.35).then(() => { if (b.on !== a || b.held) return; b.hero = !b.hero; r.flyt(b, a.x + (r.optager ? 60 : pick([-70, 70])), a.y + 34); if (b.hero) void r.wait(0.15).then(() => r.loop(b)); else r.do(b, 'vink'); }); }); },
};

/** Bussen tager passagerer med på en tur gennem byen. */
const RUDER = [-86, -34, 18, 72], BUSHUL = path((p) => { for (const x of RUDER) p.roundRect(x - 23, -106, 46, 50, 9); });
const bus: Sted = {
  env: 'by', w: 270, h: 140, at: (w, h) => [w * 0.62, envSpots(w, h).by.vej[1] - 4], hit: [-134, -142, 134, 6], hul: BUSHUL, lit: true, seats: RUDER.map((x) => ({ x, y: -34, k: 0.44, inde: true })), z: 8,
  draw(g, a, o) { blok(g, 'busbag', [-150, -150, 150, 20], o, (q) => { shadow(q, 4, 4, 136, 0.3); clay(q, box(-130, -132, 260, 114, [30, 34, 14, 14]), '#ffcb3a', -132, -18, 6); fill(q, BUSHUL, o.nat ? '#ffdf94' : '#7f95c4'); q.save(); q.clip(BUSHUL); for (const x of RUDER) { clay(q, box(x - 16, -72, 32, 30, 8), '#c9434a', -72, -42, 2); } q.restore(); }); void a; },
  over(g, a, o) {
    blok(g, 'busfor', [-150, -150, 150, 14], o, (q) => {
      const b = path((p) => { p.roundRect(-130, -132, 260, 114, [30, 34, 14, 14]); for (const x of RUDER) p.roundRect(x - 23, -106, 46, 50, 9); }); q.save(); q.clip(b, 'evenodd'); clay(q, box(-130, -132, 260, 114, [30, 34, 14, 14]), '#ffcb3a', -132, -18, 6); q.fillStyle = '#ff6f8f'; q.fillRect(-130, -50, 260, 12); q.restore(); for (const x of RUDER) { line(q, '#fff6e6', 5, (c) => c.roundRect(x - 23, -106, 46, 50, 9)); fill(q, poly(x - 18, -60, x - 4, -103, x + 4, -103, x - 10, -60), 'rgba(255,255,255,.3)'); }
      clay(q, box(120, -58, 14, 16, 5), '#fff6c8', -58, -42, 2); clay(q, box(-136, -36, 272, 14, 6), '#e0a01e', -36, -22, 2); q.save(); q.translate(-108, -122); q.restore(); clay(q, box(-52, -146, 104, 20, 8), '#fff6e6', -146, -126, 3); for (const x of [-28, 0, 28]) { q.save(); q.translate(x, -136); q.beginPath(); starPath(q, 7); q.fillStyle = '#ff6f8f'; q.fill(); q.restore(); }
    }, 7);
    for (const x of [-78, 76]) { g.save(); g.translate(x, -20); g.rotate(a.spin / 24); blok(g, 'bushjul', [-28, -28, 28, 28], o, (q) => { clay(q, circle(0, 0, 24), '#4d4160', -24, 24, 3); fill(q, circle(0, 0, 11), '#fff6e6'); for (let i = 0; i < 5; i++) fill(q, circle(Math.cos((i / 5) * TAU) * 7, Math.sin((i / 5) * TAU) * 7, 1.8), '#8d8798'); }); g.restore(); } if (o.nat) spot(g, 140, -50, 80, '#ffe9a0', 0.8);
  },
  tap(r, a) { if (a.route.length) return r.do(a, 'dyt'); r.do(a, 'start'); r.koer(a, [{ x: r.w * 1.78, y: a.y }, { x: a.hx, y: a.hy }], 380); },
  ev(r, a, k) { sfx.toot(); if (k === 'start') { hiss(900, { to: 300, dur: 0.4, vol: 0.2 }); alle(r, a, 'fryd'); } else alle(r, a, 'fryd'); },
  step(_r, a, dt) { const d = Math.abs(a.x - a.px); a.px = a.x; if (d < 200) a.spin += d; if (d > 0.4 && (a.yum -= dt) < 0) { a.yum = 0.3; tone(92, { to: 84, type: 'triangle', dur: 0.2, vol: 0.12 }); if (Math.random() < 0.6) fx.puff(a.x - (a.flip ? -1 : 1) * 140, a.y - 24, '#ece6f2', 1); } },
  seated: (r, a, b) => { r.do(b, 'fryd'); bell(1175, 0.2); bell(1568, 0.2, 0.12); void r.wait(1.6).then(() => { if (b.on === a && !b.held && !a.route.length && !a.glow) bus.tap(r, a, 0, 0); }); },
  live: (_r, a, dt) => { a.glow = Math.max(0, a.glow - dt * 0.7); },
};

/** Brandstangen: ud på etagen, klokken kimer, og ned! */
const stang: Sted = {
  env: 'by', w: 110, h: 190, at: (w, h) => envSpots(w, h).by.stang, hit: [-78, -196, 46, 8], seats: [{ x: -42, y: -110, k: 0.46, staa: true }],
  draw(g, a, o) { const al = a.lit ? 0.5 + Math.sin(o.t * 14) * 0.5 : 0; clay(g, box(4, -186, 9, 186, 4), o.nat ? '#b08f3a' : '#ffcb3a', -186, 0, 2); fill(g, box(6, -180, 2.6, 176, 1), 'rgba(255,255,255,.6)'); g.save(); g.translate(-178, -272); if (al) spot(g, 0, 0, 90, '#ff6f6f', al); g.restore(); g.save(); g.translate(-46, -168); g.rotate(a.wob * 0.2); blok(g, 'alarm', [-22, -20, 22, 20], o, (q) => { clay(q, circle(0, 0, 14), PAL.red, -14, 14, 3); fill(q, circle(0, 0, 5), '#ffcb3a'); }); g.restore(); if (al) { spot(g, -46, -168, 50, '#ffb03a', al); } },
  tap(r, a) { r.do(a, 'alarm'); }, ev(_r, a, k) { if (k === 'alarm') { a.lit = true; a.onT = 1.6; a.wobV = 20; for (let i = 0; i < 9; i++) bell(i % 2 ? 1175 : 988, 0.16, i * 0.1, 0.2); } else if (k === 'glid') tone(1100, { to: 380, dur: 0.6, vol: 0.14, type: 'triangle' }); },
  step: (_r, a, dt) => { a.wobV += (-a.wob * 700 - a.wobV * 3) * dt; a.wob += a.wobV * dt; if ((a.onT -= dt) <= 0) a.lit = false; },
  seated(r, a, b) { r.do(a, 'alarm'); r.do(b, 'fryd'); void r.wait(0.6).then(() => { if (b.on !== a || b.held) return; r.do(a, 'glid'); const x = a.x + 8, y = a.y; r.glid(b, [{ x: a.x - 42, y: y - 110 }, { x, y: y - 112 }, { x, y: y - 4 }, { x: x + 6, y: y + 30 }], 0, () => r.do(b, 'hop')); }); },
};

/** Kranens kurv: løfter op over tagene og svinger ud over byen. */
const kranX = (a: Ting) => ease.inOut(clamp(a.v * 1.5 - 0.5)) * (a.rv || 110), kranY = (a: Ting) => ease.inOut(clamp(a.v * 1.6)) * (a.px || 190);
const kran: Sted = {
  env: 'by', w: 130, h: 110, at: (w, h) => [envSpots(w, h).by.kran[0] + 62, envSpots(w, h).by.kran[2] + 2], hit: [-74, -150, 74, 10], skred: (a) => [kranX(a), -kranY(a)], z: 4,
  seats: [{ x: -26, y: -14, k: 0.48 }, { x: 26, y: -14, k: 0.48 }], seatAt: (a, i, t) => ({ x: (i ? 26 : -26) + kranX(a) + sving(a, t) * 60, y: -14 - kranY(a), rot: sving(a, t) }),
  draw(g, a, o) { const x = kranX(a), y = -kranY(a), top = -(a.glow || 300), s = sving(a, o.t); if (a.v < 0.2) blok(g, 'kranskygge', [-70, -12, 70, 18], o, (q) => shadow(q, 0, 2, 62, 0.24)); clay(g, box(x - 15, top - 14, 30, 13, 4), o.nat ? '#6d679a' : '#8d8798', top - 14, top - 1, 2); g.translate(x + s * 60, y); line(g, o.nat ? '#7a76b8' : '#8d8798', 4, (q) => { q.moveTo(-s * 60, top - y); q.lineTo(0, -104); }); g.rotate(s); line(g, o.nat ? '#7a76b8' : '#8d8798', 4, (q) => { q.moveTo(-54, -46); q.lineTo(0, -104); q.lineTo(54, -46); }); clay(g, circle(0, -104, 8), PAL.yellow, -112, -96, 2); },
  over(g, a, o) { const s = sving(a, o.t); g.translate(kranX(a) + s * 60, -kranY(a)); g.rotate(s); blok(g, 'krankasse', [-70, -56, 70, 8], o, (q) => { clay(q, box(-60, -48, 120, 50, 8), '#e0a05f', -48, 2, 5); for (const y of [-32, -16]) line(q, 'rgba(120,70,40,.3)', 3, (c) => { c.moveTo(-56, y); c.lineTo(56, y); }); clay(q, box(-64, -53, 128, 12, 5), '#ffb52e', -53, -41, 2); q.save(); q.translate(0, -20); q.beginPath(); starPath(q, 16); q.fillStyle = '#fff6e6'; q.fill(); q.restore(); }, 7); },
  tap: (r, a) => r.do(a, a.lit ? 'ned' : 'op'),
  ev(r, a, k) { a.lit = k === 'op'; for (let i = 0; i < 5; i++) tone(a.lit ? 130 + i * 18 : 210 - i * 18, { dur: 0.16, vol: 0.12, at: i * 0.2, type: 'triangle' }); bell(880, 0.12); alle(r, a, 'fryd'); },
  step(r, a, dt) { const e = envSpots(r.w, r.h).by.kran; a.glow = e[2] + 2 - e[1]; a.px = a.glow - 150; a.rv = r.w * 0.075; const d = (a.lit ? 1 : 0) - a.v; a.v += Math.sign(d) * Math.min(Math.abs(d), dt * 0.42); },
  seated: (r, a, b) => { r.do(b, 'fryd'); void r.wait(0.7).then(() => { if (b.on === a && !b.held && !a.lit) r.do(a, 'op'); }); },
};
const sving = (a: Ting, t: number) => Math.sin(t * 1.3) * (0.02 + a.v * 0.045);

/** Storskærmen på taget: et tryk, og en af vennerne er på. n er figurens nummer. */
const NAVNE = Object.keys(FIGS) as FigId[];
const skaerm: Sted = {
  env: 'by', w: 200, h: 150, at: (w, h) => envSpots(w, h).by.tag, hit: [-100, -150, 100, 4], z: 44,
  draw(g, a, o) {
    blok(g, 'skaerm', [-104, -156, 104, 8], o, (q) => { for (const x of [-52, 52]) clay(q, box(x - 5, -40, 10, 44, 3), '#8d8798', -40, 4, 2); clay(q, box(-94, -148, 188, 118, 14), '#5a4a7a', -148, -30, 5); }, 8);
    g.save(); g.beginPath(); g.roundRect(-84, -138, 168, 98, 8); g.clip(); const c = a.n ? [PAL.pink, '#7fd0ff', '#ffd86b', '#9be08a', '#c9b0ff'][a.n % 5] : '#7fd0ff'; g.fillStyle = c; g.fillRect(-84, -138, 168, 98); g.save(); g.translate(0, -89); g.rotate(o.t * 0.12); for (let i = 0; i < 10; i++) { g.rotate(TAU / 10); fill(g, poly(0, 0, -18, -150, 18, -150), light(c, 0.45)); } g.restore();
    const k = ease.back(clamp(1.2 - a.wob * 1.2)); g.translate(0, -34); if (a.n) { g.save(); g.scale(k, k); g.translate(0, 38); mini(g, 'fig:' + NAVNE[a.n - 1], 150); g.restore(); } else { g.translate(0, -52); g.scale(1 + Math.sin(o.t * 2) * 0.06, 1 + Math.sin(o.t * 2) * 0.06); g.beginPath(); starPath(g, 38); g.fillStyle = '#ffcb3a'; g.fill(); line(g, '#fffaf0', 5, (q) => starPath(q, 38)); } g.restore();
    if (a.wob > 0.6) { g.save(); g.globalAlpha *= (a.wob - 0.6) * 2.5; fill(g, box(-84, -138, 168, 98, 8), '#ffffff'); g.restore(); } for (let i = 0; i < 9; i++) { const l = Math.sin(o.t * 4 + i * 1.4) > 0; fill(g, circle(-80 + i * 20, -143, 3), l ? '#ffe98a' : '#8f7fb0'); } if (o.nat) spot(g, 0, -88, 150, c, 0.28);
  },
  tap(r, a) { const l = [...new Set(r.ting.filter((b) => b.kind === 'fig').map((b) => NAVNE.indexOf(b.id as FigId) + 1))].sort((p, q) => p - q), n = l.find((v) => v > a.n) ?? l[0] ?? 0; r.do(a, 'foto:' + n); const b = n && r.has('fig:' + NAVNE[n - 1]); if (b) void r.wait(0.5).then(() => { if (!b.busy) r.do(b, 'vink'); }); },
  ev(_r, a, k, v) { if (k !== 'foto') return; a.n = +v; a.wob = 1; hiss(4000, { dur: 0.06, vol: 0.3 }); tone(1400, { to: 700, dur: 0.05, vol: 0.2 }); [0, 4, 7].forEach((n, i) => bell(784 * 2 ** (n / 12), 0.16, 0.12 + i * 0.07, 0.5)); },
  step: (_r, a, dt) => { a.wob = sluk(a.wob, dt, 2.6); },
};

/** Bænken i parken. */
const baenk: Sted = {
  env: 'by', w: 150, h: 72, at: (w, h) => [w * 0.475, h * 0.75], hit: [-76, -78, 76, 6], seats: [{ x: -34, y: -26, k: 0.74 }, { x: 36, y: -26, k: 0.74 }],
  draw: (g, _a, o) => blok(g, 'baenk', [-88, -82, 88, 16], o, (q) => { shadow(q, 0, 4, 78, 0.22); for (const x of [-50, 50]) clay(q, box(x - 6, -36, 12, 40, 4), '#6b5f8c', -36, 4, 2); for (const y of [-68, -52]) clay(q, box(-68, y, 136, 13, 6), '#e0a05f', y, y + 13, 3); clay(q, box(-72, -34, 144, 15, 6), '#d08f4f', -34, -19, 3); }, 9),
  tap(r, a) { const l = gaester(a); if (l.length === 2) { r.do(l[0], 'hjerte'); void r.wait(0.4).then(() => r.do(l[1], 'hjerte')); } else r.do(a, 'fugl'); },
  ev(_r, a, k) { if (k === 'fugl') for (let i = 0; i < 4; i++) tone(rand(2900, 2200), { to: 3100, dur: 0.08, vol: 0.06, at: i * 0.12 }); void a; },
  seated(r, a, b) { r.do(b, 'vink'); const o = gaester(a).find((x) => x !== b); if (o) void r.wait(0.6).then(() => { if (b.on === a && o.on === a) { r.do(o, 'hjerte'); r.do(b, 'hjerte'); } }); },
};
export const by = { boks, bus, stang, kran, skaerm, springvand2: springvand('by', '#efe9fa'), baenk } satisfies Record<string, Sted>;
