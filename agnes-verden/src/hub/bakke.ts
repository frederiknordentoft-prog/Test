import type { Hub } from '../scenes/hub';
import { fx, starPath } from '../engine/particles';
import { bell, hiss, sfx } from '../engine/audio';
import { PAL, box, circle, clay, eyes, fill, gloss, line, mouth, oval, path, poly, shadow } from '../art/kit';
import { PONIES, pony } from '../art/pony';
import { TAU, clamp, ease, pick, rand } from '../engine/util';
import { store } from '../store';
import { busk, dyret, flok, liv, snak, titut, trae, type Liv } from '../liv';
import { fund } from '../hemmeligheder';
import { hue, kant, loev } from './land';
import { Z, husk, mere, still, ting } from './faelles';
import { RUND, snehat } from './skov';

/** Bakken: møllen, fårene, høstakken, fugleskræmslet og dragen, der sover bagved. */
export function bakke(h: Hub) {
  dragen(h); moellen(h); faarene(h); hoestakken(h); skraemslet(h); if (store.flowers >= 20) enhjoerningen(h); if (store.flowers >= 30) raketten(h);
  const L = (i: number) => loev({ aar: h.dag.aarstid, sne: h.dag.sne }, i), t = trae(h, 2.965 * h.w, 0.665 * h.h, 0.95, { c: L(1), z: Z(0.665 * h.h, h.h) }), b = busk(h, 2.64 * h.w, 0.965 * h.h, 1, { c: L(2), z: Z(0.965 * h.h, h.h), baer: '#8f7fe0' }), b2 = busk(h, 2.93 * h.w, 0.965 * h.h, 0.9, { c: L(0), z: Z(0.965 * h.h, h.h) });
  snehat(h, t, RUND); for (const q of [b, b2]) snehat(h, q, [[-48, -30, 26], [0, -48, 34], [48, -30, 26]]); h.optaget.push([2.965, 0.665], [2.64, 0.965], [2.93, 0.965]);
}

// ---- Møllen: pust, pust, pust, og så letter den ----
function moellen(h: Hub) {
  h.optaget.push([2.875, 0.47]); let v = 0, fart = 0.7, vil = 0; const st = { op: 0 }; let flyver = false; const y0 = 0.475 * h.h, n: Liv = ting(h, 'moelle', { u: 2.87, v: 0.475, k: 1.02, w: 170, h: 250, hy: -115 }, (g) => {
    if (st.op > 0) { g.save(); g.translate(0, st.op); shadow(g, 0, 2, 50, 0.12); g.restore(); } g.rotate(Math.sin(h.t * 5) * 0.05 * clamp(st.op / 40)); still(g, 'moelle' + h.dag.sne, 170, 250, 16, (q) => {
      shadow(q, 0, 3, 70, 0.22); clay(q, path((p) => { p.moveTo(-48, 0); p.lineTo(-32, -158); p.lineTo(32, -158); p.lineTo(48, 0); p.quadraticCurveTo(0, 12, -48, 0); }), '#fff3e0', -158, 6, 6); for (const y of [-40, -82, -122]) line(q, 'rgba(160,110,80,.2)', 3, (p) => { const b = 46 - (-y / 158) * 15; p.moveTo(-b, y); p.quadraticCurveTo(0, y + 7, b, y); });
      clay(q, path((p) => { p.moveTo(-42, -152); p.quadraticCurveTo(-34, -206, 0, -208); p.quadraticCurveTo(34, -206, 42, -152); p.quadraticCurveTo(0, -142, -42, -152); }), '#e2605a', -208, -148, 5); clay(q, box(-15, -44, 30, 48, [15, 15, 3, 3]), '#a8744e', -44, 4, 3); fill(q, circle(7, -18, 2.6), '#ffcb3a'); for (const [x, y] of [[0, -100]]) { fill(q, circle(x, y, 13), '#a8744e'); fill(q, circle(x, y, 9), '#8fd6f5'); } if (h.dag.sne === 1) hue(q, 0, -190, 32);
    });
    g.translate(0, -164); g.rotate(v); still(g, 'vinger', 280, 140, 140, (q) => { for (let i = 0; i < 4; i++) { q.rotate(TAU / 4); clay(q, box(-4, -128, 8, 128, 3), '#8a5a3b', -128, 0, 2); clay(q, box(4, -124, 30, 88, 4), i % 2 ? '#ffd9e6' : '#fffaf0', -124, -36, 3); for (const y of [-106, -86, -66, -48]) line(q, 'rgba(160,110,80,.25)', 2, (p) => { p.moveTo(6, y); p.lineTo(32, y); }); } clay(q, circle(0, 0, 11), '#ffcb3a', -11, 11, 2); });
  }, [() => pust(), () => pust(), () => pust()]);
  const pust = () => { sfx.blow(); vil = Math.min(vil + 3.4, 17); if (Math.random() < 0.25) flok(h, n.x, n.y - 170, 'fugl', 2, 30); if (vil > 12 && !flyver) { flyver = true; sfx.whoosh(); void h.tween(st, { op: 250 }, 1.7, ease.inOut).then(() => { if (!fund(h, 'hub.moelle', n.x, n.y - 100)) snak('hub.se'); return h.wait(2.2); }).then(() => { vil = 0.5; return h.tween(st, { op: 0 }, 1.9, ease.inOut); }).then(() => { flyver = false; sfx.snap(); fx.puff(n.x, y0, '#fff3dc', 10); n.poke(8); }); } };
  mere(n, (dt) => { const ro = h.dag.vejr === 'blaest' ? 2.2 : 0.7; if (!flyver) vil = Math.max(0, vil - dt * 1.1); fart += (Math.max(ro, vil) - fart) * Math.min(1, dt * 1.6); v += fart * dt; n.y = y0 - st.op; });
}

// ---- Fårene springer over hegnet. Når alle er over, sover de ----
function faarene(h: Hub) {
  h.optaget.push([2.6, 0.55], [2.67, 0.58], [2.74, 0.57], [2.8, 0.58]); const Y = 0.575 * h.h, X = 2.705 * h.w; let over = 0, sover = 0; const hegn = h.add((g) => still(g, 'hegn', 90, 74, 10, (q) => { for (const x of [-26, 26]) clay(q, box(x - 7, -64, 14, 68, [7, 7, 3, 3]), '#fff6e6', -64, 4, 2); for (const y of [-52, -28]) clay(q, box(-40, y, 80, 12, 4), '#fff6e6', y, y + 12, 2); if (h.dag.sne === 1) fill(q, box(-40, -56, 80, 7, 3), '#ffffff'); }), { x: X, y: Y, z: Z(Y, h.h) }); void hegn;
  [0, 1, 2, 3].forEach((i) => {
    let ovre = false, hop = false, glad = 0; const x0 = X - (54 + (i % 2) * 62 + Math.floor(i / 2) * 14), y0 = Y + (i < 2 ? -14 : 16), n: Liv = liv(h, 'faar', (g, l) => { if (sover > 0) { for (let j = 0; j < 2; j++) { const p = (h.t * 0.4 + j * 0.5 + i * 0.2) % 1; g.save(); g.globalAlpha *= Math.sin(p * Math.PI); g.translate(40 + p * 40, -190 - p * 70); const s = 9 + p * 9; line(g, '#fffaf0', 7, (q) => { q.moveTo(-s, -s); q.lineTo(s, -s); q.lineTo(-s, s); q.lineTo(s, s); }); g.restore(); } } dyret(g, 'hub.faar' + i, 'faar', { t: l.t, seed: i, happy: glad > 0, open: glad > 0 ? 0.5 : 0, asleep: sover > 0, air: hop }, 0.42); }, { x: x0, y: y0, s: 0.4, z: Z(y0, h.h), w: 150, h: 180, hy: -80 }, [() => spring(), () => spring(), () => { glad = 1.4; sfx.baa(); fx.hearts(n.x, n.y - 80, 3); }]);
    const spring = () => { if (hop || sover > 0) { sfx.baa(); return; } hop = true; sfx.baa(); const til = ovre ? x0 : X + (X - x0), s = { p: 0 }, a = n.x; void h.tween(s, { p: 1 }, 0.95, ease.inOut).then(() => { hop = false; ovre = !ovre; over += ovre ? 1 : -1; n.y = y0; n.rot = 0; sfx.boing(); fx.puff(n.x, n.y, '#fff3dc', 4); if (over === 4) { sover = 9; sfx.night(); if (!fund(h, 'hub.faar', n.x, n.y - 100)) snak('hub.sover'); } }); const f = () => { n.x = a + (til - a) * s.p; n.y = y0 - Math.sin(s.p * Math.PI) * 104; n.rot = Math.sin(s.p * TAU) * 0.2 * (ovre ? 1 : -1); }; styr = () => { if (hop) f(); }; }; let styr = () => {};
    mere(n, (dt) => { glad -= dt; styr(); if (i === 0) { sover -= dt; } });
  });
}
function hoestakken(h: Hub) {
  h.optaget.push([2.36, 0.62], [2.42, 0.64]); let r = 0; const n: Liv = ting(h, 'hoe', { u: 2.365, v: 0.625, k: 0.98, w: 130, h: 110, hy: -44 }, (g, l) => { g.rotate(Math.sin(l.t * 26) * 0.03 * l.glad); still(g, 'hoe' + h.dag.sne, 180, 110, 14, (q) => { shadow(q, 0, 2, 74, 0.22); clay(q, path((p) => { p.moveTo(-68, 2); p.quadraticCurveTo(-66, -84, 0, -92); p.quadraticCurveTo(66, -84, 68, 2); p.quadraticCurveTo(0, 10, -68, 2); }), '#f5cf5e', -92, 4, 7); for (let i = 0; i < 26; i++) { const x = -56 + ((i * 47) % 112), y = -8 - ((i * 31) % 66); if (Math.hypot(x / 66, y / 90) > 0.9) continue; line(q, i % 2 ? 'rgba(200,140,40,.45)' : 'rgba(255,250,210,.7)', 3, (p) => { p.moveTo(x, y); p.lineTo(x + 7, y - 13); }); } if (h.dag.sne === 1) hue(q, 0, -70, 44); }); }, [
    () => { titut(h, n.x, n.y - 62 * n.scale, pick(['hane', 'killing', 'gris'] as const), { s: 0.42, z: n.z - 0.01, op: 88 }); straa(); }, () => { straa(); sfx.whoosh(); }, () => { straa(); sfx.squeak(); titut(h, n.x + 40, n.y - 34 * n.scale, 'egern', { s: 0.34, z: n.z - 0.01, op: 70 }); }, () => { r++; straa(); sfx.crow(); },
  ]); const straa = () => { for (let i = 0; i < 12; i++) fx.emit({ x: n.x + rand(40, -40), y: n.y - 60, vx: rand(150, -150), vy: rand(-60, -240), g: 380, life: 1.1, size: 15, color: pick(['#f5cf5e', '#ffe9a0']), kind: 'confetti' }); };
}
function skraemslet(h: Hub) {
  h.optaget.push([2.79, 0.86], [2.79, 0.8]); let dans = 0, krage = 1, vink = 0; const n: Liv = ting(h, 'skraemsel', { u: 2.79, v: 0.87, k: 1, w: 150, h: 200, hy: -92 }, (g, l) => {
    shadow(g, 0, 2, 40, 0.2); g.rotate(Math.sin(l.t * (dans > 0 ? 9 : 1.1)) * (dans > 0 ? 0.16 : 0.02)); clay(g, box(-6, -80, 12, 84, 4), '#a8744e', -80, 4, 2); for (const s of [-1, 1]) { g.save(); g.translate(s * 26, -112); g.rotate(s * (-0.05 - vink * 0.9 - (dans > 0 ? Math.sin(l.t * 9 + s) * 0.5 : 0))); clay(g, box(s > 0 ? 0 : -56, -9, 56, 20, 8), '#3f9cf0', -9, 11, 3); for (const a of [-0.4, 0, 0.4]) line(g, '#f5cf5e', 5, (q) => { q.moveTo(s * 54, 1); q.lineTo(s * (72 + Math.cos(a) * 4), 1 + a * 26); }); g.restore(); }
    still(g, 'skraemsel', 130, 215, 0, (q) => { clay(q, path((p) => { p.moveTo(-30, -124); p.lineTo(30, -124); p.lineTo(38, -48); p.lineTo(-38, -48); p.closePath(); }), '#3f9cf0', -124, -48, 5); for (let x = -32; x < 38; x += 13) line(q, '#f5cf5e', 5, (p) => { p.moveTo(x, -50); p.lineTo(x + 2, -36); }); clay(q, box(8, -92, 24, 22, 4), '#ff9a3d', -92, -70, 2); q.setLineDash([4, 4]); line(q, '#fffaf0', 2, (p) => p.rect(11, -89, 18, 16)); q.setLineDash([]); clay(q, box(-24, -132, 48, 14, 7), PAL.red, -132, -118, 2); clay(q, circle(0, -152, 28), '#ffe2ae', -180, -124, 4); fill(q, circle(-16, -144, 5), 'rgba(255,120,110,.5)'); fill(q, circle(16, -144, 5), 'rgba(255,120,110,.5)'); clay(q, oval(0, -172, 44, 9), '#c98a55', -181, -163, 2); clay(q, path((p) => { p.moveTo(-24, -173); p.quadraticCurveTo(-14, -212, 4, -208); p.quadraticCurveTo(22, -204, 24, -173); p.closePath(); }), '#c98a55', -210, -172, 3); if (h.dag.sne === 1) hue(q, 2, -196, 20); }); eyes(g, 0, -154, 20, 4.6, { happy: dans > 0, blink: l.t % 4 < 0.14 ? 1 : 0 }); mouth(g, 0, -142, 14, dans > 0 ? 0.6 : 0);
    if (krage > 0) { g.save(); g.translate(0, -214); g.scale(0.92, 0.92); clay(g, oval(0, -2, 20, 15), '#5f5688', -17, 13, 3); clay(g, circle(13, -15, 11), '#5f5688', -26, -4, 2); fill(g, circle(16, -17, 3), '#fff'); fill(g, circle(17, -17, 1.6), '#3b2f4a'); fill(g, poly(22, -17, 37, -12, 22, -9), '#ffa445'); fill(g, poly(-16, -4, -34, -10, -32, 4), '#4a4270'); g.restore(); }
  }, [() => { dans = 2.4; [1, 3, 5, 3, 1].forEach((t, i) => void h.wait(i * 0.22).then(() => sfx.count(t))); h.a.react('cheer', 2); }, () => { vink = 1; sfx.boing(); void h.wait(1.2).then(() => { vink = 0; }); snak('hub.skraemsel'); }, () => { if (!krage) return; krage = 0; hiss(900, { dur: 0.2, vol: 0.2 }); sfx.crow(); flok(h, n.x, n.y - 210, 'fugl', 1, 4); void h.wait(4).then(() => { krage = 1; sfx.tweet(); }); }]); mere(n, (dt) => { dans -= dt; });
}

// ---- Dragen sover bag bakken. Tre tryk vækker den ----
function dragen(h: Hub) {
  const u = 2.69, st = { op: husk.drage ? 0.3 : 0.14 }; let tryk = 0, ild = 0, vaagen = 0; const y0 = kant(u) * h.h, n: Liv = liv(h, 'drage', (g, l) => {
    const sov = vaagen <= 0; g.translate(0, 235 * (1 - st.op)); g.rotate(Math.sin(l.t * (sov ? 1.2 : 2.4)) * 0.02); g.save(); g.scale(1.5, 1.5); dyret(g, 'hub.drage', 'drage', { t: l.t, asleep: sov, happy: vaagen > 0 && vaagen < 3.4, open: ild > 0 ? 1 : 0, seed: 2 }, 1.25); g.restore();
    if (sov && Math.random() < 0.05) fx.emit({ x: l.x + rand(26, -26), y: y0 - 54, vx: rand(12, -12), vy: -34, life: 2.4, size: 22, color: '#ffffff', kind: 'smoke' });
  }, { x: u * h.w, y: y0 + 12, s: 0.92, z: 0.62, w: 230, h: 150, hy: -60 }, [() => vaek(), () => vaek(), () => vaek()]);
  const vaek = () => {
    if (vaagen > 0) { ildhjerter(); return; } tryk++; n.poke(6); sfx.purr(); void h.tween(st, { op: 0.14 + tryk * 0.13 }, 0.3, ease.back).then(() => { if (tryk < 3) return h.tween(st, { op: 0.14 + tryk * 0.06 }, 0.5); });
    if (tryk >= 3) { tryk = 0; vaagen = 7; sfx.moo(); void h.tween(st, { op: 1 }, 0.8, ease.back).then(() => { if (!fund(h, 'hub.drage', n.x, n.y - 130)) snak('hub.dragen'); return h.wait(0.6); }).then(() => { ildhjerter(); return h.wait(4.4); }).then(() => { vaagen = 0; sfx.night(); return h.tween(st, { op: 0.14 }, 1.1, ease.inOut); }); } else if (tryk === 1) snak('hub.snork');
  };
  const ildhjerter = () => { ild = 1; sfx.blow(); for (let i = 0; i < 9; i++) void h.wait(i * 0.06).then(() => fx.emit({ x: n.x, y: n.y - 150, vx: rand(170, -170), vy: rand(-120, -260), life: 1.5, size: rand(30, 18), color: pick(['#ff6258', '#ff9a3d', '#ffcb3a', '#ff8fba']), kind: 'heart', drag: 0.4 })); };
  mere(n, (dt) => { ild -= dt; if (vaagen > 0) vaagen -= dt; n.hitH = 130 + st.op * 170; n.hitY = -50 - st.op * 60; });
}

// ---- Enhjørningen (20 blomster) og raketten (30) ----
function enhjoerningen(h: Hub) {
  h.optaget.push([2.62, 0.87], [2.7, 0.89]); let glad = 0, gang = 0, d = -1; const n: Liv = ting(h, 'enhjoerning', { u: 2.68, v: 0.885, k: 0.6, w: 230, h: 230, hy: -100 }, h.stempel(() => n, 290, 260, 40, (g) => { g.scale(d, 1); pony(g, { t: h.t, happy: glad > 0, walk: gang > 0 ? 1 : 0, open: glad > 0 ? 0.6 : 0 }, PONIES.enhjoerning); }, () => (gang > 0 || glad > 0 ? 2 : 4), 0.66), [
    () => { glad = 1.6; sfx.neigh(); fx.hearts(n.x, n.y - 110, 5); }, () => { const x = n.x; gang = 2; glad = 2; sfx.clop(); sfx.magic(); d = -1; void h.tween(n, { x: x - 190 }, 0.9, ease.inOut).then(() => { d = 1; return h.tween(n, { x }, 0.9, ease.inOut); }).then(() => { d = -1; }); }, () => { glad = 1.4; sfx.magic(); fx.sparkle(n.x - 60, n.y - 140, '#ff8fba', 14, 300); flok(h, n.x - 40, n.y - 120, 'sommerfugl', 4, 30); },
  ]);
  mere(n, (dt) => { glad -= dt; if (gang > 0) { gang -= dt; const c = pick(['#ff6258', '#ffcb3a', '#4fbf63', '#3f9cf0', '#9b6bdf']); fx.emit({ x: n.x, y: n.y - rand(70, 20), life: 0.9, size: 16, color: c, kind: 'star' }); } });
}
function raketten(h: Hub) {
  h.optaget.push([2.89, 0.74], [2.88, 0.8]); const st = { op: 0 }; let ild = 0, tid = -1, sidst = 0; const y0 = 0.755 * h.h, n: Liv = ting(h, 'raket', { u: 2.885, v: 0.755, k: 0.95, w: 120, h: 190, hy: -84 }, (g, l) => {
    if (st.op < 5) shadow(g, 0, 4, 54, 0.22); if (ild > 0) { g.rotate(Math.sin(l.t * 40) * 0.015); for (const [r, c] of [[1, '#ff9a3d'], [0.55, '#fff0a8']] as const) fill(g, path((p) => { p.moveTo(-20 * r, -14); p.quadraticCurveTo(-18 * r, 34 * r, Math.sin(l.t * 30) * 4, (64 + Math.sin(l.t * 44) * 14) * r); p.quadraticCurveTo(18 * r, 34 * r, 20 * r, -14); p.closePath(); }), c); }
    still(g, 'raket', 130, 200, 20, (q) => { for (const s of [-1, 1]) clay(q, path((p) => { p.moveTo(s * 26, -70); p.quadraticCurveTo(s * 58, -40, s * 54, 4); p.lineTo(s * 24, -18); p.closePath(); }), PAL.red, -70, 4, 4); clay(q, path((p) => { p.moveTo(-34, -20); p.bezierCurveTo(-42, -90, -34, -140, 0, -186); p.bezierCurveTo(34, -140, 42, -90, 34, -20); p.quadraticCurveTo(0, -10, -34, -20); }), '#fffaf0', -186, -14, 6); clay(q, path((p) => { p.moveTo(-23, -146); p.quadraticCurveTo(-12, -170, 0, -186); p.quadraticCurveTo(12, -170, 23, -146); p.quadraticCurveTo(0, -138, -23, -146); }), PAL.red, -186, -140, 3); clay(q, circle(0, -98, 21), PAL.yellow, -119, -77, 3); fill(q, circle(0, -98, 15), '#8fd6f5'); q.save(); q.translate(0, -48); starPath(q, 14); q.fillStyle = PAL.blue; q.fill(); q.restore(); }); g.save(); g.beginPath(); g.arc(0, -98, 15, 0, TAU); g.clip(); g.translate(0, -62); g.scale(0.2, 0.2); dyret(g, 'hub.rakmus', 'pingvin', { t: l.t, happy: ild > 0 }, 0.3); g.restore(); gloss(g, -6, -104, 4, 3);
  }, [() => af(), () => af(), () => af()]);
  const af = () => { if (tid > -1 || st.op > 1) return; tid = 3.2; sidst = 4; snak('hub.nedtael'); };
  mere(n, (dt) => { ild -= dt; if (tid > 0) { tid -= dt; if (Math.ceil(tid) < sidst) { sidst = Math.ceil(tid); bell(440 + (3 - sidst) * 110, 0.3); fx.puff(n.x, y0, '#ffffff', 4); } if (tid <= 0) { tid = -1; ild = 9; hiss(200, { to: 2400, dur: 1.6, vol: 0.4, q: 0.6 }); fx.puff(n.x, y0, '#ffffff', 14); void h.tween(st, { op: h.h * 1.15 }, 2, ease.in).then(() => { flok(h, n.x, 120, 'sommerfugl', 1, 10); return h.wait(1.2); }).then(() => { sfx.slide(false); return h.tween(st, { op: 0 }, 2, ease.out); }).then(() => { ild = 0; sfx.snap(); fx.puff(n.x, y0, '#ffffff', 12); n.poke(9); }); } } n.y = y0 - st.op; });
}
