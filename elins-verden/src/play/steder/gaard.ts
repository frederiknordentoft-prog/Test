/** Bondegårdens steder. */
import type { G } from '../../engine/scene';
import { fx } from '../../engine/particles';
import { PAL, blinkAt, box, circle, clay, eyes, fill, gloss, line, oval, path, poly, shadow } from '../../art/kit';
import { APPLES, appleTree, arch, blobs, envSpots, lump, spot } from '../../art/envs';
import { hiss, sfx, tone } from '../../engine/audio';
import { TAU, clamp, lerp, pick, rand } from '../../engine/util';
import { gulerod } from '../pynt';
import type { Ting } from '../ting';
import { alle, blok, doer, doerEv, floej, gaester, mod, type Sted } from './faelles';

const PORT = box(-84, -168, 168, 170, [26, 26, 0, 0]);
/** Ladeporten: tre kan være inde i mørket. Om natten lyser øjnene gennem de runde huller. */
const lade: Sted = {
  env: 'gaard', w: 176, h: 170, at: (w, h) => envSpots(w, h).gaard.lade, hit: [-90, -172, 90, 6], doer: true, hul: PORT,
  seats: [{ x: -50, y: -6, k: 0.52, staa: true, inde: true }, { x: 50, y: -8, k: 0.52, staa: true, inde: true }, { x: 0, y: -2, k: 0.52, staa: true, inde: true }],
  draw(g, a, o) {
    if (a.v < 0.02 && !o.nat) return; g.save(); g.clip(PORT);
    // Musen kigger frem fra høet
    const m = Math.sin(o.t * 0.7) * Math.sin(o.t * 0.23); if (m > 0.2) { g.save(); g.translate(46, -58 - clamp((m - 0.2) * 4) * 22); for (const s of [-1, 1]) { clay(g, circle(s * 13, -9, 10), '#b9a7b8', -19, 1, 2); fill(g, circle(s * 13, -9, 5), '#ff9fc0'); } clay(g, oval(0, 4, 16, 15), '#c9bac8', -11, 19, 2); eyes(g, 0, 2, 13, 3.4, { blink: blinkAt(o.t, 5) }); fill(g, circle(0, 9, 2.6), '#ff7fa0'); g.restore(); lump(g, blobs(26, -44, 24, 52, -40, 26), '#f3c552', -70, -14, 4); }
    if (o.nat) [[-44, -92, 0], [34, -118, 3], [2, -62, 6]].forEach(([x, y, s], i) => { if (a.load[i]) return; const b = Math.sin(o.t * 0.6 + s) > -0.5 ? 1 - blinkAt(o.t, s) : 0; for (const d of [-8, 8]) { spot(g, x + d, y, 16, '#ffe27a', 0.5 * b); g.save(); g.translate(x + d, y); g.scale(1, Math.max(0.05, b)); fill(g, oval(0, 0, 5, 6), '#ffe98a'); fill(g, oval(Math.sin(o.t * 0.5) * 1.5, 0, 1.8, 5), '#4a3040'); g.restore(); } });
    g.restore();
  },
  over(g, a, o) {
    g.save(); if (a.v < 0.45) g.clip(PORT);
    for (const d of [-1, 1]) floej(g, -d * 85, d, a.v + Math.abs(a.wob) * 0.12, () => {
      blok(g, 'ladefloej', [-4, -172, 90, 6], o, (q) => { clay(q, box(0, -168, 85, 170, 5), '#fff6e6', -168, 2, 4); clay(q, box(9, -159, 67, 152, 4), '#d9443f', -159, -7, 3); for (const x of [25, 42, 59]) line(q, 'rgba(110,20,40,.2)', 2.5, (c) => { c.moveTo(x, -156); c.lineTo(x, -10); }); line(q, '#fff6e6', 8, (c) => { c.moveTo(12, -80); c.lineTo(73, -10); c.moveTo(73, -80); c.lineTo(12, -10); c.moveTo(8, -84); c.lineTo(77, -84); }); clay(q, circle(43, -122, 17), '#fff6e6', -139, -105, 2); fill(q, circle(43, -122, 11.5), '#4a3040'); });
      if (o.nat && a.v < 0.6) { const b = 1 - blinkAt(o.t, d); spot(g, 43, -122, 26, '#ffd75e', 0.4); for (const s of [-4.5, 4.5]) { g.save(); g.translate(43 + s, -122); g.scale(1, Math.max(0.05, b)); fill(g, oval(0, 0, 3.2, 4.4), '#ffe98a'); g.restore(); } }
      fill(g, circle(75, -92, 5), '#ffcb3a');
    });
    g.restore();
  },
  tap: (r, a) => doer(r, a),
  ev(r, a, k) { doerEv(a, k); if (k === 'aabn') { fx.puff(a.x, a.y - 10, '#f7dfa0', 5); if (!gaester(a).length) void r.wait(0.35).then(() => (r.time === 'nat' ? sfx.hoot() : tone(1900, { to: 2400, dur: 0.08, vol: 0.1 }))); } if (k === 'bank') { a.wobV = 4; for (const at of [0, 0.22]) tone(110, { to: 70, dur: 0.1, vol: 0.4, at }); } },
  step: (_r, a, dt) => { mod(a, dt); a.wobV += (-a.wob * 300 - a.wobV * 7) * dt; a.wob += a.wobV * dt; },
  // Er nogen lukket inde, banker de på
  live(r, a, dt) { if (!a.lit && gaester(a).length && (a.rest -= dt) < 0) { a.rest = rand(16, 9); if (!r.optager) r.do(a, 'bank'); } },
  seated: (r, _a, b) => r.do(b, 'hop'),
};

/** Traktoren kører en tur ned ad vejen og hjem igen med dem, der sidder på den og i vognen. */
const hjul = (g: G, x: number, r: number, a: number, o: Parameters<Sted['draw']>[2]) => { g.save(); g.translate(x, -r); g.rotate(a / r); blok(g, 'hjul' + r, [-r - 4, -r - 4, r + 4, r + 4], o, (q) => { clay(q, circle(0, 0, r), '#5a4a63', -r, r, 4); for (let i = 0; i < 12; i++) { const v = (i / 12) * TAU; line(q, '#463850', r * 0.15, (c) => { c.moveTo(Math.cos(v) * r * 0.8, Math.sin(v) * r * 0.8); c.lineTo(Math.cos(v + 0.12) * r * 0.94, Math.sin(v + 0.12) * r * 0.94); }); } clay(q, circle(0, 0, r * 0.58), PAL.yellow, -r * 0.58, r * 0.58, 3); for (let i = 0; i < 5; i++) fill(q, circle(Math.cos((i / 5) * TAU) * r * 0.36, Math.sin((i / 5) * TAU) * r * 0.36, r * 0.09), '#e0a01e'); fill(q, circle(0, 0, r * 0.17), '#fff6e6'); }); g.restore(); };
const traktor: Sted = {
  env: 'gaard', w: 360, h: 140, at: (w, h) => [w * 1.12, h * 0.605], hit: [-284, -130, 96, 6],
  seats: [{ x: -52, y: -66, k: 0.54 }, { x: -178, y: -50, k: 0.54 }, { x: -240, y: -50, k: 0.54 }],
  seatAt: (a, i, t) => ({ x: [-52, -178, -240][i], y: [-66, -50, -50][i] - (Math.abs(a.rv) > 20 ? Math.abs(Math.sin(t * 11 + i)) * 4 : 0), rot: 0 }),
  draw(g, a, o) {
    const j = Math.abs(a.rv) > 20 ? Math.sin(o.t * 30) * 1.2 : 0; g.translate(0, j);
    blok(g, 'trakbag', [-306, -130, 124, 38], o, (q) => { shadow(q, -205, 4, 92, 0.26); shadow(q, -6, 4, 120, 0.28); line(q, '#6b5566', 8, (c) => { c.moveTo(-136, -26); c.lineTo(-96, -30); }); clay(q, box(-282, -84, 150, 30, 6), '#b5783f', -84, -54, 3); lump(q, blobs(-262, -58, 18, -232, -62, 20, -200, -60, 20, -168, -62, 20, -146, -56, 14), '#f3c552', -84, -40, 4); clay(q, box(-92, -122, 16, 74, 7), '#c9434a', -122, -48, 4); clay(q, box(-92, -66, 60, 18, 8), '#e2504e', -66, -48, 3); });
  },
  over(g, a, o) {
    blok(g, 'trakfor', [-292, -150, 100, 10], o, (q) => {
      clay(q, box(-286, -58, 158, 38, 6), '#d9964f', -58, -20, 4); for (const y of [-46, -33]) line(q, 'rgba(110,60,25,.3)', 3, (c) => { c.moveTo(-280, y); c.lineTo(-134, y); }); for (const x of [-272, -207, -142]) clay(q, box(x - 6, -62, 12, 45, 3), '#b5783f', -62, -17, 2);
      clay(q, path((p) => { p.moveTo(-28, -30); p.lineTo(-28, -74); p.quadraticCurveTo(-24, -88, -8, -88); p.lineTo(56, -86); p.quadraticCurveTo(84, -82, 84, -58); p.lineTo(84, -30); p.closePath(); }), '#4a9fe8', -88, -30, 5); clay(q, box(72, -74, 15, 38, 6), '#fff6e6', -74, -36, 2); for (const y of [-66, -56, -46]) line(q, 'rgba(59,47,74,.25)', 3, (c) => { c.moveTo(75, y); c.lineTo(84, y); });
      clay(q, box(36, -134, 11, 50, 5), '#6b5566', -134, -84, 2); clay(q, box(31, -140, 21, 11, 5), '#6b5566', -140, -129, 2); gloss(q, 16, -78, 24, 4, 0, 0.4);
      line(q, '#4a3b57', 6, (c) => { c.moveTo(-20, -84); c.lineTo(-27, -104); }); line(q, '#4a3b57', 6, (c) => { c.moveTo(-38, -112); c.lineTo(-18, -98); });
    });
    hjul(g, -248, 21, a.spin, o); hjul(g, -168, 21, a.spin, o); hjul(g, -58, 44, a.spin, o); hjul(g, 58, 29, a.spin, o);
    blok(g, 'trakskaerm', [-112, -104, -4, -34], o, (q) => clay(q, path((p) => { p.moveTo(-108, -46); p.bezierCurveTo(-106, -108, -14, -108, -10, -46); p.lineTo(-24, -46); p.bezierCurveTo(-30, -84, -86, -84, -94, -46); p.closePath(); }), '#3a88d4', -96, -44, 4));
    if (o.nat) { spot(g, 92, -56, 70, '#ffe9a0', 0.7); fill(g, circle(86, -56, 6), '#fffbe0'); }
  },
  tap(r, a) { if (a.route.length) return r.do(a, 'dyt'); r.do(a, 'start'); r.koer(a, [{ x: r.w * 1.8, y: a.y }, { x: a.hx, y: a.hy }], 300); },
  ev(_r, a, k) { if (k === 'start') { sfx.toot(); for (let i = 0; i < 4; i++) tone(62, { to: 90, type: 'sawtooth', dur: 0.16, vol: 0.14, at: 0.2 + i * 0.17 }); alle(_r, a, 'fryd'); } else if (k === 'dyt') { sfx.toot(); alle(_r, a, 'fryd'); } },
  step(r, a, dt) {
    const v = (a.x - a.px) / Math.max(dt, 0.004); a.px = a.x; a.rv = lerp(a.rv, Math.abs(v) < 2000 ? v : 0, 1 - Math.exp(-12 * dt)); a.spin += Math.abs(a.rv) * dt;
    if (Math.abs(a.rv) > 30 && (a.yum -= dt) < 0) { a.yum = 0.24; tone(74, { to: 58, type: 'sawtooth', dur: 0.12, vol: 0.09 }); fx.puff(a.x + (a.flip ? -42 : 42), a.y - 146, '#f2edf5', 1); if (Math.random() < 0.3) for (const b of gaester(a)) b.happy = 1; void r; }
  },
  seated(r, a, b, i) { r.do(b, 'hop'); if (i === 0) void r.wait(0.7).then(() => { if (b.on === a && !b.held && !a.route.length) this.tap(r, a, 0, 0); }); },
};

/** Æbletræet: rusk i det, og et æble falder. Står nogen under, får de det i hovedet og spiser det. */
const aebletrae: Sted = {
  env: 'gaard', w: 230, h: 300, at: (w, h) => envSpots(w, h).gaard.trae, hit: [-120, -296, 120, 6], n: 9,
  draw(g, a, o) {
    g.rotate(a.wob * 0.03); blok(g, 'aebletrae', [-150, -330, 170, 40], o, (q) => appleTree(q, false), 13);
    APPLES.forEach(([x, y], i) => { if (i >= a.n) return; g.save(); g.translate(x, y); g.rotate(a.wob * 0.3); blok(g, 'aeble', [-16, -24, 16, 16], o, (q) => { line(q, '#7a5138', 3, (c) => { c.moveTo(0, -9); c.lineTo(3, -18); }); clay(q, circle(0, 0, 13), '#f04a45', -13, 13, 3); gloss(q, -4, -5, 3, 4, 0.4, 0.7); }, 5); g.restore(); });
  },
  tap(r, a) {
    r.do(a, 'rusk'); if (a.n < 1) return; const [x, y] = APPLES[a.n - 1]; r.do(a, 'fald'); const under = r.ting.find((b) => b.alive && !b.busy && !b.on && Math.abs(b.x - a.x) < 130 && b.y > a.y - 10 && b.y < a.y + 150);
    if (r.antal('ord:aeble') >= 5 && !under) return; const X = under ? under.x : a.x + x, b = r.ny('ord:aeble', X, a.y + y + 60, 0.55, under ? under.node.y - under.h * r.size(under) * 0.8 : a.y + rand(60, 24));
    if (under) void r.wait(0.45).then(() => { if (!r.ting.includes(b) || b.held) return; r.do(under, 'bonk'); void r.wait(0.35).then(() => { if (r.ting.includes(b) && !b.held) { r.drop(b); r.do(under, 'spis:aeble'); } }); });
  },
  ev(_r, a, k) { if (k === 'rusk') { a.wobV = 9; hiss(2400, { dur: 0.18, vol: 0.2 }); hiss(1800, { dur: 0.14, vol: 0.16, at: 0.14 }); for (let i = 0; i < 5; i++) fx.emit({ x: a.x + rand(110, -110), y: a.y - rand(260, 150), vx: rand(40, -40), vy: 50, g: 70, life: 1.4, size: rand(14, 9), color: '#7fcf78', kind: 'confetti', vr: rand(4, -4) }); } else if (k === 'fald') { a.n = Math.max(0, a.n - 1); a.rest = 14; } },
  step: (_r, a, dt) => { a.wobV += (-a.wob * 60 - a.wobV * 3.5) * dt; a.wob = clamp(a.wob + a.wobV * dt, -1.4, 1.4); },
  live(r, a, dt) { if (a.n < 9 && (a.rest -= dt) < 0) { a.rest = 14; a.n++; r.gem(); } },
};

/** Gulerødderne: træk dem op, og giv dem til nogen. De vokser ud igen. n er en maske over dem, der står i jorden. */
const RAD = (i: number) => -90 + i * 36;
const gulerodder: Sted = {
  env: 'gaard', w: 230, h: 60, at: (w, h) => envSpots(w, h).gaard.bed, hit: [-114, -56, 114, 20], n: 63, z: 30,
  draw(g, a, o) { for (let i = 0; i < 6; i++) { const k = a.q[i] ?? 1; if (!(a.n & (1 << i))) continue; g.save(); g.translate(RAD(i), -4); g.scale(k, k); g.rotate(Math.sin(o.t * 1.5 + i) * 0.05 + (a.wob && Math.abs(a.slot - i) < 1 ? a.wob * 0.4 : 0)); blok(g, 'gultop', [-24, -44, 24, 10], o, (q) => { q.save(); q.beginPath(); q.rect(-30, -60, 60, 62); q.clip(); q.translate(0, 58); q.scale(0.95, 0.95); gulerod(q); q.restore(); fill(q, oval(0, 2, 15, 4.5), '#8f5f42'); }, 6); g.restore(); } },
  tap() {},
  grab(r, a, x) { let best = -1, bd = 60; for (let i = 0; i < 6; i++) if (a.n & (1 << i)) { const d = Math.abs(x - RAD(i)); if (d < bd) { bd = d; best = i; } } if (best < 0) return null; r.do(a, 'ryk:' + best); return 'pynt:gulerod'; },
  ev(_r, a, k, v) { if (k === 'ryk') { a.n &= ~(1 << +v); a.q[+v] = 0; a.rest = 12; sfx.pop(); fx.puff(a.x + RAD(+v), a.y, '#c9976b', 5); } else if (k === 'gro') { a.n |= 1 << +v; a.q[+v] = 0; } },
  step: (_r, a, dt) => { for (let i = 0; i < 6; i++) if (a.n & (1 << i)) a.q[i] = Math.min(1, (a.q[i] ?? 1) + dt * 0.7); },
  live(r, a, dt) { if (a.n !== 63 && (a.rest -= dt) < 0) { a.rest = 12; const f = [0, 1, 2, 3, 4, 5].filter((i) => !(a.n & (1 << i))); r.do(a, 'gro:' + pick(f)); r.gem(); } },
};

/** Hønen i hønsehuset: klukker og lægger et æg, der ruller ned ad stigen. Inde i ægget bor en kylling. */
const hoene: Sted = {
  env: 'gaard', w: 150, h: 150, at: (w, h) => [w * 1.735, h * 0.52 + 26], hit: [-90, -190, 90, 6],
  draw(g, a, o) {
    const s = 0.8, up = a.v; g.save(); g.scale(s, s); g.save(); g.clip(arch(-34, -52, 56, 74)); g.translate(-34, -50 + (1 - up) * 24); g.rotate(Math.sin(o.t * 2.1) * 0.03 + a.wob * 0.2); g.scale(0.9, 0.9);
    blok(g, 'hoene', [-40, -76, 40, 14], o, (q) => { clay(q, path((p) => { p.moveTo(-34, 8); p.bezierCurveTo(-40, -26, -26, -60, 0, -60); p.bezierCurveTo(26, -60, 40, -26, 34, 8); p.closePath(); }), '#fffaf0', -60, 8, 5); for (const x of [-8, 0, 8]) clay(q, circle(x, -61 - (x ? 0 : 4), 6.5), '#ff5a52', -70, -55, 2); clay(q, poly(-9, -36, 9, -36, 0, -25), '#ffb52e', -36, -25, 1); fill(q, oval(0, -20, 5, 8), '#ff6f68'); });
    eyes(g, 0, -42, 22, 4.6, { blink: blinkAt(o.t, 2), happy: a.happy > 0 }); g.restore(); g.restore();
  },
  tap(r, a) { r.do(a, 'kluk'); if (r.antal('pynt:aeg') + r.antal('pynt:kylling') >= 4) return; void r.wait(0.45).then(() => { const b = r.ny('pynt:aeg', a.x - 34, a.y - 46, 1, a.y + 26); b.vx = -90; r.do(a, 'aeg'); }); },
  ev(_r, a, k) { if (k === 'kluk') { a.lit = true; a.onT = 2.6; a.happy = 1.4; a.wobV = 5; for (let i = 0; i < 5; i++) tone(i === 4 ? 620 : 440, { to: i === 4 ? 880 : 380, type: 'sawtooth', dur: i === 4 ? 0.24 : 0.07, vol: 0.09, at: i * 0.12 }); for (let i = 0; i < 4; i++) fx.emit({ x: a.x - 30, y: a.y - 70, vx: rand(70, -70), vy: rand(-20, -100), g: 90, life: 1.4, size: 12, color: '#fffaf0', kind: 'confetti' }); } else if (k === 'aeg') sfx.pop(); },
  step(_r, a, dt) { a.v += ((a.lit ? 1 : 0.35 + Math.sin(_r.t * 0.6) * 0.3) - a.v) * (1 - Math.exp(-7 * dt)); a.wobV += (-a.wob * 60 - a.wobV * 5) * dt; a.wob += a.wobV * dt; a.happy -= dt; if ((a.onT -= dt) <= 0) a.lit = false; },
};

/** Møllen er et pariserhjul med en kurv på hver vinge. Et tryk giver blæst. */
const NAV = -206, R = 128;
const kurv = (a: Ting, i: number) => { const v = a.spin + (i * TAU) / 4; return { x: Math.cos(v) * R, y: NAV + Math.sin(v) * R + 46, rot: Math.sin(a.spin * 2 + i) * clamp(a.rv, 0, 1.4) * 0.07 }; };
const moelle: Sted = {
  env: 'gaard', w: 280, h: 350, at: (w, h) => [w * 1.43, h * 0.52 + 14], hit: [-150, -350, 150, 6],
  seats: [0, 1, 2, 3].map(() => ({ x: 0, y: NAV, k: 0.4 })), seatAt: (a, i) => kurv(a, i),
  draw(g, a, o) {
    blok(g, 'moelle', [-90, -290, 104, 30], o, (q) => {
      shadow(q, 8, 2, 84, 0.26); const t = path((p) => { p.moveTo(-58, 2); p.lineTo(-34, -212); p.lineTo(34, -212); p.lineTo(58, 2); p.quadraticCurveTo(0, 12, -58, 2); }); clay(q, t, '#fff3dc', -212, 6, 7); q.save(); q.clip(t); for (const y of [-70, -140]) line(q, 'rgba(200,150,100,.25)', 4, (c) => { c.moveTo(-60, y); c.quadraticCurveTo(0, y + 8, 60, y); }); q.restore();
      clay(q, path((p) => { p.moveTo(-46, -204); p.quadraticCurveTo(-40, -272, 0, -274); p.quadraticCurveTo(40, -272, 46, -204); p.quadraticCurveTo(0, -192, -46, -204); }), '#d9665a', -274, -198, 6); clay(q, arch(0, 4, 48, 74), '#fff6e6', -70, 4, 2); clay(q, arch(0, 4, 36, 66), '#4fa887', -62, 4, 3); fill(q, circle(11, -28, 3.5), '#ffcb3a'); for (const y of [-100, -152]) { clay(q, circle(0, y, 15), '#fff6e6', y - 15, y + 15, 2); fill(q, circle(0, y, 10), o.nat ? '#ffd27a' : '#a8dcf5'); line(q, '#fff6e6', 3, (c) => { c.moveTo(-10, y); c.lineTo(10, y); c.moveTo(0, y - 10); c.lineTo(0, y + 10); }); }
    }, 12);
    g.save(); g.translate(0, NAV); g.rotate(a.spin); for (let i = 0; i < 4; i++) { blok(g, 'vinge', [-22, -8, 142, 38], o, (q) => { fill(q, box(20, 4, 104, 28, 4), '#fffaf0'); line(q, 'rgba(169,113,75,.55)', 2.4, (c) => { for (let j = 0; j < 8; j++) { c.moveTo(22 + j * 14.4, 4); c.lineTo(22 + j * 14.4, 32); } c.moveTo(20, 18); c.lineTo(124, 18); }); line(q, '#a9714b', 8, (c) => { c.moveTo(0, 0); c.lineTo(R, 0); }); }); g.rotate(TAU / 4); } clay(g, circle(0, 0, 14), PAL.yellow, -14, 14, 3); g.restore();
    for (let i = 0; i < 4; i++) { const k = kurv(a, i); g.save(); g.translate(k.x, k.y - 46); g.rotate(k.rot); line(g, o.nat ? '#6b5a86' : '#8a6a5a', 3.5, (c) => { c.moveTo(0, 0); c.lineTo(-26, 34); c.moveTo(0, 0); c.lineTo(26, 34); }); g.restore(); }
  },
  over(g, a, o) { for (let i = 0; i < 4; i++) { const k = kurv(a, i); g.save(); g.translate(k.x, k.y); g.rotate(k.rot); blok(g, 'moellekurv' + i, [-38, -18, 38, 32], o, (q) => { const c = [PAL.red, PAL.blue, PAL.yellow, PAL.green][i]; clay(q, path((p) => { p.moveTo(-32, -10); p.lineTo(32, -10); p.quadraticCurveTo(30, 26, 0, 27); p.quadraticCurveTo(-30, 26, -32, -10); }), c, -10, 27, 4); clay(q, box(-35, -15, 70, 10, 5), '#fff6e6', -15, -5, 2); fill(q, circle(0, 10, 6), 'rgba(255,250,240,.9)'); }, 4); g.restore(); } },
  tap: (r, a) => { r.do(a, 'blaes'); alle(r, a, 'fryd'); },
  ev(_r, a, k) { if (k === 'blaes') { a.lit = true; a.onT = 5; sfx.blow(); for (let i = 0; i < 8; i++) fx.emit({ x: a.x - 160 + rand(60), y: a.y + NAV + rand(120, -120), vx: rand(420, 260), vy: rand(20, -20), life: 0.8, size: rand(14, 8), color: '#ffffff', kind: 'smoke' }); } },
  step(r, a, dt) { a.rv = lerp(a.rv, a.glow > 0 ? 0 : a.lit ? 1.5 : 0.24, 1 - Math.exp(-(a.glow > 0 ? 6 : 1.2) * dt)); a.spin += a.rv * dt; a.glow = Math.max(0, a.glow - dt * 2); if ((a.onT -= dt) <= 0) a.lit = false; if (a.lit && (a.yum -= dt) < 0) { a.yum = 0.42; tone(150, { to: 200, dur: 0.1, vol: 0.05, type: 'triangle' }); } void r; },
  seated: (r, a, b) => { r.do(b, 'fryd'); void r.wait(0.5).then(() => b.on === a && r.do(a, 'blaes')); },
};
export const gaard = { lade, traktor, aebletrae, gulerodder, hoene, moelle } satisfies Record<string, Sted>;
