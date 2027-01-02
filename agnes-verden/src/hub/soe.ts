import type { Hub } from '../scenes/hub';
import { fx, starPath } from '../engine/particles';
import { sfx, tone } from '../engine/audio';
import { PAL, box, circle, clay, eyes, fill, gloss, line, mouth, oval, path, poly, sprite } from '../art/kit';
import { animal } from '../art/critters';
import { icon } from '../art/icons';
import { TAU, clamp, ease, rand } from '../engine/util';
import { store } from '../store';
import { dyret, flok, liv, snak, type Liv } from '../liv';
import { fund } from '../hemmeligheder';
import { har } from '../gaver';
import { BRED, SOE, dyb, soepath } from './land';
import { Z, gloed, husk, ikon, mere, still, ting } from './faelles';
import { krone } from './kunst';

const ringe = (h: Hub, x: number, y: number, k = 0.7) => { const s = { p: 0 }, n = h.add((g) => { g.globalAlpha *= 1 - s.p; for (const q of [1, 0.6]) line(g, '#ffffff', 4, (c) => c.ellipse(0, 0, 80 * s.p * q * k, 24 * s.p * q * k, 0, 0, TAU)); }, { x, y, z: 1.24 }); void h.tween(s, { p: 1 }, 1.1, ease.out).then(() => { n.dead = true; }); };
const plask = (h: Hub, x: number, y: number, n = 8) => { sfx.splash(); ringe(h, x, y); for (let i = 0; i < n; i++) fx.emit({ x, y, vx: rand(110, -110), vy: rand(-130, -280), g: 700, life: 0.7, kind: 'drop', size: rand(15, 9), color: '#d3f1fd', drag: 0.8 }); };

/** Søen er sin egen gruppe: øen, båden, anden, frøkoret, fiskestangen og flaskeposten. */
export function soe(h: Hub) {
  vandet(h); oeen(h); baaden(h); anden(h); froekor(h); flaskepost(h); fiskebroen(h); 
  // Svanen og ubåden deles om pladsen ved øen og skiftes fra dag til dag. Den, hun lige har fået, kommer først
  const s = store.flowers, ubaad = har('hub.ubaad') && (s < 12 || store.ting.at(-1) === 'hub.ubaad' || (s > 12 && h.dag.nr % 2 > 0)); if (ubaad) ubaaden(h); else if (s >= 12) svanen(h);
}
function vandet(h: Hub) {
  const { w, h: H } = h, p = soepath(w, H, 0.985), n: Liv = liv(h, 'soe', (g) => {
    g.translate(-n.x, -n.y); g.save(); g.clip(p); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < 15; i++) { const x = (SOE.u + (((i * 0.618) % 1) * 1.7 - 0.85) * SOE.a) * w, y = (SOE.v + (((i * 0.37) % 1) * 1.6 - 0.8) * SOE.b) * H, l = 10 + Math.sin(h.t * 1.5 + i * 2) * 10; if (l < 3) continue; g.moveTo(x - l, y); g.quadraticCurveTo(x, y - 3, x + l, y); } g.stroke();
    if (h.moerkt > 0.4) { g.globalAlpha = h.moerkt * 0.5; for (let i = 0; i < 6; i++) fill(g, oval((SOE.u + 0.13) * w + Math.sin(h.t * 1.3 + i) * 7, (0.45 + i * 0.02) * H, 24 - i * 2, 3), '#fff3c4'); } g.restore();
  }, { x: SOE.u * w, y: SOE.v * H, z: 1.21, w: SOE.a * 2 * w * 0.9, h: SOE.b * 2 * H * 0.86 }, [() => spring(), () => { const f = h.finger; plask(h, f?.x ?? n.x, f?.y ?? n.y, 10); void h.wait(0.4).then(() => spring()); }, () => { const f = h.finger; for (let i = 0; i < 4; i++) void h.wait(i * 0.22).then(() => { ringe(h, (f?.x ?? n.x) + i * 46, (f?.y ?? n.y) - i * 4, 0.6 - i * 0.08); sfx.plop(); }); }]);
  // Fisk springer af sig selv og viser, at der bor nogen
  let naeste = 4; const spring = (x = (h.finger && h.t - h.finger.t < 1 ? h.finger.x : rand(SOE.u + 0.22, SOE.u - 0.22) * w)) => { const d = Math.random() < 0.5 ? 1 : -1, stor = Math.random() < 0.12, y0 = clamp(h.finger && h.t - h.finger.t < 1 ? h.finger.y : rand(0.54, 0.5) * H, 0.47 * H, 0.56 * H), s = { p: 0 }, X = clamp(x, (SOE.u - 0.24) * w, (SOE.u + 0.24) * w), q = h.add((g) => { g.scale(-d, 1); g.rotate((s.p - 0.5) * -2); g.scale(stor ? 0.8 : 0.4, stor ? 0.8 : 0.4); ikon(g, stor ? 'delfin' : 'fisk'); }, { x: X, y: y0, z: Z(y0, H), hitW: 97, hitH: 97, bag: true }); plask(h, X, y0); q.onDown = () => { sfx.giggle(); fx.hearts(q.x, q.y, 3); }; q.update = () => { q.x = X + d * (stor ? 130 : 70) * (s.p - 0.2); q.y = y0 - Math.sin(s.p * Math.PI) * (stor ? 130 : 84); }; void h.tween(s, { p: 1 }, stor ? 1.2 : 0.9, ease.lin).then(() => { q.dead = true; plask(h, q.x, y0); }); };
  mere(n, (dt) => { if ((naeste -= dt) < 0) { naeste = rand(11, 6); if (h.seen(SOE.u * w, 0.1 * w) && !h.leaving) spring(rand(SOE.u + 0.22, SOE.u - 0.22) * w); } });
}

// ---- Øen med palmen og apekatten … nej, krabben ----
function oeen(h: Hub) {
  let abe = 0; const N: [number, number][] = [[-30, -148], [-12, -136], [4, -150]], n: Liv = ting(h, 'oe', { u: 3.52, v: 0.478, k: 1.1, w: 170, h: 190, hy: -78 }, (g, l) => {
    still(g, 'oe', 230, 30, 34, (q) => { fill(q, oval(0, 8, 108, 24), 'rgba(255,255,255,.55)'); clay(q, path((p) => { p.moveTo(-98, 8); p.quadraticCurveTo(-50, -22, 0, -24); p.quadraticCurveTo(50, -22, 98, 8); p.quadraticCurveTo(0, 28, -98, 8); }), '#fbe3a6', -24, 20, 5); });
    const v = Math.sin(l.t * 1.1) * 0.03 + Math.sin(l.t * 22) * 0.05 * l.glad; g.save(); g.rotate(v); still(g, 'palme', 220, 230, 6, (q) => {
      line(q, '#b57f52', 20, (p) => { p.moveTo(26, -12); p.quadraticCurveTo(18, -84, -12, -146); }); for (let i = 0; i < 7; i++) line(q, 'rgba(90,50,30,.3)', 3, (p) => { const t = i / 7, x = 26 + (18 - 26) * 2 * t * (1 - t) * 1 - 38 * t * t, y = -16 - 130 * t; p.moveTo(x - 8, y); p.quadraticCurveTo(x, y + 5, x + 8, y - 2); });
      for (const [a, L] of [[-2.9, 86], [-2.35, 92], [-1.75, 78], [-1.1, 88], [-0.5, 92], [0.05, 80], [0.4, 62]] as const) { q.save(); q.translate(-12, -150); q.rotate(a); clay(q, path((p) => { p.moveTo(0, 0); p.quadraticCurveTo(L * 0.5, -26, L, 14); p.quadraticCurveTo(L * 0.5, 4, 0, 0); }), a < -1.2 ? '#45ad62' : '#57c272', -26, 14, 3); q.restore(); }
    }); for (const [i, [x, y]] of N.entries()) if (!(faldne & (1 << i))) clay(g, circle(x, y, 10), '#8a5a3b', y - 10, y + 10, 2); if (abe > 0) { g.save(); g.translate(-12, -150 + 46 * (1 - clamp(Math.min(abe, 2.4 - abe) * 4))); g.scale(0.34, 0.34); dyret(g, 'hub.oeabe', 'superkat', { t: l.t, happy: true, open: 0.5 }, 0.4); g.restore(); } g.restore();
    // Krabben går frem og tilbage
    const kx = Math.sin(l.t * 0.8) * 50; g.save(); g.translate(kx, 6); clay(g, oval(0, -9, 15, 10), PAL.red, -19, 1, 2); for (const s of [-1, 1]) { clay(g, circle(s * 18, -17 - Math.abs(Math.sin(l.t * 5)) * 4, 6), PAL.red, -26, -10, 1.5); for (const k of [0, 1]) line(g, '#c84f52', 3, (q) => { q.moveTo(s * 10, -3); q.lineTo(s * (16 + k * 4), 3 + Math.sin(l.t * 12 + k) * 2); }); fill(g, circle(s * 5, -19, 3), '#3b2f4a'); } g.restore();
  }, [
    () => { const i = [0, 1, 2].find((k) => !(faldne & (1 << k))) ?? -1; if (i < 0) { faldne = 0; sfx.grow(); return; } faldne |= 1 << i; sfx.slide(false); const c = h.add((g) => { clay(g, circle(0, 0, 13), '#8a5a3b', -13, 13, 2); for (const x of [-4, 3]) fill(g, circle(x, -4, 2), '#5a3a2b'); }, { x: n.x + N[i][0] * n.scale, y: n.y - 160 * n.scale, z: n.z + 0.01, scale: n.scale }), Y = n.y + 20; let vy = 0; c.update = (dt) => { vy += 1100 * dt; c.y += vy * dt; c.x -= 40 * dt; if (c.y > Y && !c.dead) { c.dead = true; plask(h, c.x, Y); } }; }, () => { abe = 2.4; sfx.meow(); }, () => { flok(h, n.x, n.y - 100, 'fugl', 4, 40); }, () => { sfx.squeak(); fx.hearts(n.x, n.y - 30, 4); },
  ]); let faldne = 0; mere(n, (dt) => { abe -= dt; });
}

// ---- Båden sejler frem og tilbage foran øen ----
function baaden(h: Hub) {
  let hop = 0, dyk = 0, fart = 1, v = 2.4, pas = 0; const G = ['kanin', 'hund', 'pingvin', 'raev'] as const, n: Liv = ting(h, 'baad', { u: 3.3, v: 0.5, k: 0.86, w: 150, h: 170, hy: -64 }, (g, l) => {
    g.scale(clamp(-Math.sin(v) * 9, -1, 1) || 0.01, 1); g.rotate(Math.sin(l.t * 1.8) * 0.05 + (hop > 0 ? -0.3 * Math.sin(hop * Math.PI) : 0)); if (dyk > 0) g.translate(0, Math.sin(clamp(dyk / 1.6) * Math.PI) * 60);
    g.beginPath(); g.rect(-200, -260, 400, 264); g.clip(); line(g, '#a8744e', 7, (q) => { q.moveTo(4, -20); q.lineTo(4, -142); }); clay(g, path((p) => { const b = Math.sin(l.t * 1.4) * 5; p.moveTo(12, -136); p.quadraticCurveTo(76 + b, -88, 66 + b, -36); p.lineTo(12, -34); p.closePath(); }), '#ff6f78', -136, -34, 4); clay(g, poly(-4, -122, -46, -36, -4, -36), '#fffaf0', -122, -36, 3); g.save(); g.translate(40, -88); starPath(g, 12); g.fillStyle = '#fffaf0'; g.fill(); g.restore(); fill(g, poly(4, -154, 4, -136, 26, -145), PAL.yellow);
    g.save(); g.translate(-32, -14); g.scale(0.33, 0.33); dyret(g, 'hub.baad' + pas, G[pas], { t: l.t, happy: l.glad > 0, open: l.glad }, 0.4); g.restore(); still(g, 'baad', 180, 40, 30, (q) => { clay(q, path((p) => { p.moveTo(-76, -28); p.lineTo(76, -28); p.quadraticCurveTo(66, 16, 40, 16); p.lineTo(-44, 16); p.quadraticCurveTo(-66, 14, -76, -28); }), '#3f9cf0', -28, 16, 5); clay(q, box(-80, -34, 160, 11, 5), '#fffaf0', -34, -23, 2); for (const x of [-26, 6, 38]) { fill(q, circle(x, -8, 7), '#fffaf0'); fill(q, circle(x, -8, 4), '#8fd6f5'); } });
  }, [() => { sfx.toot(); fart = 6; void h.wait(2).then(() => { fart = 1; }); }, () => { pas = (pas + 1) % 4; sfx.pop(); plask(h, n.x, n.y, 5); }, () => { hop = 1; sfx.boing(); void h.wait(0.9).then(() => plask(h, n.x, n.y, 12)); }, () => { dyk = 1.6; plask(h, n.x, n.y, 12); void h.wait(1.4).then(() => sfx.pop()); }]);
  mere(n, (dt) => { v += dt * 0.09 * fart; hop -= dt * 1.1; dyk -= dt; const Y = SOE.v - 0.008; n.x = (3.355 + Math.cos(v) * 0.045) * h.w; n.y = Y * h.h - (hop > 0 ? Math.sin(hop * Math.PI) * 60 : 0); n.z = Z(Y * h.h, h.h); n.scale = 0.86 * dyb(Y); if (fart > 2 && Math.random() < 0.5) fx.emit({ x: n.x, y: n.y + 6, vx: rand(60, -60), vy: rand(-20, -80), g: 300, life: 0.5, kind: 'drop', size: 10, color: '#ffffff' }); });
}

// ---- Anden, der gerne vil være dronning ----
function anden(h: Hub) {
  let hop = 0, dyk = 0; const n: Liv = ting(h, 'and', { u: 3.7, v: 0.566, k: 0.5, w: 210, h: 230, hy: -96 }, (g, l) => {
    g.save(); g.beginPath(); g.rect(-120, -300, 240, 262); g.clip(); g.translate(0, dyk > 0 ? Math.sin(clamp(dyk / 1.3) * Math.PI) * 210 : 0); g.save(); g.translate(0, -110); sprite(g, 'hub.and' + (hop > 0), 220, 250, (q) => { q.translate(0, 110); animal(q, 'and', { t: 0.9, happy: hop > 0, open: hop > 0 ? 0.7 : 0 }); }, 0.6); g.restore(); if (husk.krone) { g.translate(0, -168); g.rotate(Math.sin(l.t * 2) * 0.05); krone(g, 0.9); } g.restore(); line(g, 'rgba(255,255,255,.7)', 6, (q) => q.ellipse(0, -38, 76 + Math.sin(l.t * 2.4) * 5, 12, 0, 0.1, Math.PI - 0.1));
  }, [() => ae(0), () => ae(1), () => ae(2)]);
  const ae = (k: number) => {
    if (dyk > 0) return; if (n.tryk >= 3 && !husk.krone) { dyk = 1.3; plask(h, n.x, n.y - 18, 12); void h.wait(0.65).then(() => { husk.krone = true; }); void h.wait(1.3).then(() => { sfx.quack(); sfx.magic(); fx.sparkle(n.x, n.y - 60, '#ffd75e', 18, 300); hop = 1.6; if (!fund(h, 'hub.krone', n.x, n.y - 80)) snak('hub.dronning'); }); return; }
    if (k === 0) { hop = 1; sfx.quack(); fx.puff(n.x, n.y - 20, '#9fe0f7', 5); } else if (k === 1) { dyk = 1.3; plask(h, n.x, n.y - 18); void h.wait(1.2).then(() => { sfx.quack(); ringe(h, n.x, n.y - 18); }); } else { hop = 1; for (let i = 0; i < 3; i++) aelling(i); sfx.tweet(); }
  };
  const aelling = (i: number) => { let t = -i * 0.4; const x0 = n.x + 46, a = h.add((g) => { g.scale(-0.15, 0.15); g.beginPath(); g.rect(-120, -300, 240, 262); g.clip(); g.translate(0, -110); sprite(g, 'hub.andtrue', 220, 250, (q) => { q.translate(0, 110); animal(q, 'and', { t: 0.9, happy: true, open: 0.7 }); }, 0.6); }, { x: x0, y: n.y - 4, z: n.z + 0.01, alpha: 0, hitW: 60, hitH: 60, hitY: -20, bag: true }); a.onDown = () => { sfx.tweet(); fx.hearts(a.x, a.y - 30, 2); }; a.update = (dt) => { t += dt; if (t < 0) return; a.alpha = clamp(Math.min(t * 3, (6 - t) * 2)); a.x -= 26 * dt; a.y = n.y - 4 + Math.sin(t * 5) * 2; if (t > 6) a.dead = true; }; };
  mere(n, (dt) => { hop -= dt; dyk -= dt; if (dyk <= 0) n.x = (3.715 + Math.sin(h.t * 0.35) * 0.01) * h.w; n.y = 0.566 * h.h + Math.sin(h.t * 2) * 1.5; });
}
function svanen(h: Hub) {
  let glad = 0, flyv = 0; const n: Liv = ting(h, 'svane', { u: 3.625, v: 0.49, k: 0.56, w: 190, h: 200, hy: -86 }, (g, l) => { g.scale(Math.cos(h.t * 0.25) > 0 ? 1 : -1, 1); if (flyv <= 0) { g.beginPath(); g.rect(-160, -330, 320, 330 - 12); g.clip(); } dyret(g, 'hub.svane', 'svane', { t: l.t, happy: glad > 0, open: glad > 0 ? 0.5 : 0, water: flyv <= 0, air: flyv > 0 }, 0.62); }, [() => { glad = 1.6; tone(520, { to: 760, dur: 0.3, vol: 0.14, type: 'triangle' }); fx.hearts(n.x, n.y - 100, 5); }, () => { if (flyv > 0) return; flyv = 1; glad = 3; sfx.whoosh(); const y = n.y; void h.tween(n, { y: y - 110 }, 1, ease.out).then(() => h.tween(n, { y }, 1.1, ease.in)).then(() => { flyv = 0; plask(h, n.x, y, 12); }); }, () => { glad = 1.2; flok(h, n.x, n.y - 70, 'blad', 6, 40); sfx.coo(); }]);
  mere(n, (dt) => { glad -= dt; n.x = (3.63 + Math.sin(h.t * 0.25) * 0.01) * h.w; });
}

// ---- Frøkoret: fire frøer med hver sin tone. Alle på én gang giver koncert ----
function froekor(h: Hub) {
  const sang = [-9, -9, -9, -9], kvaek = (i: number, at = 0) => { const f = [262, 330, 392, 523][i]; for (const d of [0, 0.13]) tone(f, { to: f * 0.86, type: 'sawtooth', dur: 0.11, vol: 0.1, at: at + d }); }; let koncert = 0;
  ([[3.315, 0.562, 0.94], [3.405, 0.575, 0.86], [3.495, 0.564, 0.8], [3.585, 0.577, 0.72]] as const).forEach(([u, v, k], i) => {
    const c = ['#4fae6a', '#6cc46a', '#8ad26a', '#a9dc6a'][i], n: Liv = ting(h, 'froe', { u, v, k, w: 80, h: 90, hy: -26 }, (g, l) => {
      const s = Math.max(clamp(1 - (h.t - sang[i]) * 1.4), koncert > 0 ? Math.max(0, Math.sin(h.t * 9 + i * 1.6)) : 0); still(g, 'aakande' + i, 110, 16, 18, (q) => { clay(q, path((p) => { p.ellipse(0, 2, 46, 13, 0, -0.3, TAU - 0.75); p.lineTo(0, 2); p.closePath(); }), '#3f9e63', -11, 15, 3); if (i % 2) { q.translate(34, -4); for (let j = 0; j < 5; j++) { q.save(); q.rotate(-1.1 + j * 0.55); clay(q, oval(0, -9, 5, 10), '#ffb3d0', -19, 1, 1.5); q.restore(); } fill(q, circle(0, -4, 4), '#ffd75e'); } });
      g.translate(0, -Math.abs(Math.sin(l.t * 8)) * 12 * l.glad); for (const d of [-1, 1]) clay(g, oval(d * 22, -5, 13, 8), c, -13, 3, 2); clay(g, oval(0, -17, 27, 20), c, -37, 3, 4); if (s > 0.05) clay(g, circle(0, -11, 9 + s * 12), '#e8f7c2', -30 - s * 8, 10, 2); else fill(g, oval(0, -11, 15, 11), '#e8f7c2'); for (const d of [-1, 1]) { clay(g, circle(d * 13, -36, 10), c, -46, -26, 2); fill(g, circle(d * 13, -36, 7), '#ffffff'); if (h.nat && s < 0.1 && l.t % 5 < 4) line(g, '#3b2f4a', 2.5, (q) => q.arc(d * 13, -38, 5, 0.2, Math.PI - 0.2)); else fill(g, circle(d * 13 + 1, -35, 3.6), '#3b2f4a'); } mouth(g, 0, -24, 18, s * 0.9);
    }, [() => syng(0), () => syng(1), () => syng(2)]);
    const syng = (m: number) => { sang[i] = h.t; kvaek(i); flok(h, n.x, n.y - 34, 'node', 1, 8); if (m === 2 && koncert <= 0) { const x = n.x, y = n.y; void h.tween(n, { y: y - 60 }, 0.35, ease.out).then(() => h.tween(n, { y }, 0.35, ease.in)).then(() => { n.x = x; plask(h, x, y, 5); }); } if (koncert <= 0 && sang.every((t) => h.t - t < 6)) koncertNu(); };
  });
  const koncertNu = () => { koncert = 4.4; for (let i = 0; i < 16; i++) void h.wait(0.5 + i * 0.22).then(() => { kvaek([0, 1, 2, 3, 2, 1, 0, 2][i % 8]); if (i % 2) flok(h, (3.315 + (i % 4) * 0.09) * h.w, 0.52 * h.h, 'node', 1, 20); }); void h.wait(3).then(() => { h.a.react('cheer', 2); if (!fund(h, 'hub.froekor', 3.45 * h.w, 0.52 * h.h)) snak('hub.sjovt'); }); };
  const t = h.add(() => {}, {}); t.update = (dt) => { koncert -= dt; };
}

// ---- Flaskeposten: et kort, der fører til et kryds et sted i verdenen ----
const KRYDS: [number, number][] = [[2.045, 0.95], [3.95, 0.95], [4.93, 0.95]];
function flaskepost(h: Hub) {
  const [ku, kv] = KRYDS[h.dag.nr % KRYDS.length]; let aaben = 0; const n: Liv = ting(h, 'flaske', { u: 3.785, v: 0.495, k: 0.84, w: 100, h: 90, hy: -16 }, (g, l) => { line(g, 'rgba(255,255,255,.7)', 4, (q) => q.ellipse(0, 8, 40 + Math.sin(l.t * 2) * 4, 8, 0, 0, TAU)); g.rotate(-0.5 + Math.sin(l.t * 1.6) * 0.12); still(g, 'flaske', 100, 30, 26, (q) => { clay(q, box(-34, -15, 52, 30, 12), '#8fe0c0', -15, 15, 4); clay(q, box(14, -8, 22, 16, 5), '#8fe0c0', -8, 8, 2); clay(q, box(32, -8, 11, 16, 4), '#c98a55', -8, 8, 2); fill(q, box(-24, -8, 34, 16, 4), '#fff3d6'); line(q, '#ff6258', 3, (p) => { p.moveTo(-10, -4); p.lineTo(-2, 4); p.moveTo(-2, -4); p.lineTo(-10, 4); }); gloss(q, -20, -9, 12, 3, 0, 0.6); }); }, [() => aabn(), () => aabn(), () => aabn()]);
  n.bag = false; mere(n, () => { n.y = 0.495 * h.h + Math.sin(h.t * 1.5) * 3; n.x = (3.785 + Math.sin(h.t * 0.2) * 0.008) * h.w; });
  const aabn = () => {
    if (aaben || h.leaving) return; aaben = 1; sfx.pop(); sfx.plop(); const X = h.camX + h.w / 2, k = h.add((g) => {
      sprite(g, 'hub.kort', 470, 330, (q) => { q.shadowColor = 'rgba(46,31,71,.35)'; q.shadowBlur = 18; q.shadowOffsetY = 8; const p = path((c) => { c.moveTo(-210, -138); for (let i = 1; i < 11; i++) c.lineTo(-210 + i * 42, -138 + (i % 2) * 8); c.lineTo(210, 138); for (let i = 1; i < 11; i++) c.lineTo(210 - i * 42, 138 - (i % 2) * 8); c.closePath(); }); fill(q, p, '#fbe6b8'); q.shadowColor = 'transparent'; q.save(); q.clip(p); for (const [a, b, r] of [[-190, -120, 60], [200, 130, 70]]) fill(q, circle(a, b, r), 'rgba(200,150,80,.16)');
        // Verdenen i lille: skov, eng, sø og bakke
        const M = (u: number, v: number): [number, number] => [-190 + (u / BRED) * 380, -120 + (v - 0.35) * 380]; for (const [u, v] of [[0.2, 0.5], [0.44, 0.47], [0.68, 0.5], [0.95, 0.52], [0.34, 0.62]]) { const [a, b] = M(u, v); fill(q, poly(a - 13, b, a, b - 34, a + 13, b), '#5cb07a'); } { const [a, b] = M(SOE.u, 0.55); fill(q, oval(a, b, 44, 24), '#7fcdf0'); } { const [a, b] = M(1.765, 0.66); q.save(); q.translate(a, b); q.scale(0.56, 0.56); icon(q, 'hus'); q.restore(); } { const [a, b] = M(4.6, 0.66); q.save(); q.translate(a, b); q.scale(0.56, 0.56); icon(q, 'tog'); q.restore(); }
        const [a, b] = M(ku, kv), [c, d] = M(SOE.u + 0.28, 0.58); q.setLineDash([9, 9]); line(q, '#b57f52', 5, (z) => { z.moveTo(c, d); z.quadraticCurveTo((a + c) / 2, d + 30, a, b); }); q.setLineDash([]); line(q, '#ff4d4d', 10, (z) => { z.moveTo(a - 13, b - 13); z.lineTo(a + 13, b + 13); z.moveTo(a + 13, b - 13); z.lineTo(a - 13, b + 13); }); q.restore(); });
    }, { x: n.x, y: n.y, z: 2600, scale: 0.05, rot: -0.6, hitW: 440, hitH: 300, tag: 'kort' }); h.fast(k, n.x - h.camX); k.update = undefined; void X; void h.tween(k, { x: h.camX + h.w / 2, y: h.h * 0.44, scale: 1.12, rot: -0.03 }, 0.7, ease.back); snak('hub.kort'); husk.flaske = true; if (!h.nodes.some((q) => q.tag === 'liv:kryds')) kryds();
    const vaek = () => { if (k.dead || !k.enabled) return; k.enabled = false; sfx.whoosh(); void h.tween(k, { y: -260, rot: 0.3 }, 0.5, ease.in).then(() => { k.dead = true; aaben = 0; }); }; k.onDown = vaek; void h.wait(7).then(vaek);
  };
  const kryds = () => {
    let hul = 0; const st = { k: 0 }, x: Liv = ting(h, 'kryds', { u: ku, v: kv, k: 1, w: 130, h: 100, hy: -20 }, (g) => { if (hul < 3) { g.save(); g.scale(1, 0.5); for (const c of ['#ffffff', '#ff4d4d']) line(g, c, c === '#ffffff' ? 24 : 14, (q) => { q.moveTo(-28, -28); q.lineTo(28, 28); q.moveTo(28, -28); q.lineTo(-28, 28); }); g.restore(); } if (hul) { const r = 24 + hul * 13; fill(g, oval(0, 0, r * 1.25, r * 0.5), '#7a5038'); fill(g, oval(0, 3, r, r * 0.36), '#5a3a2b'); clay(g, path((p) => { p.moveTo(r, 6); p.quadraticCurveTo(r + 26, -12 - hul * 8, r + 54, 6); p.closePath(); }), '#a8744e', -30, 6, 3); } if (st.k > 0) { g.save(); g.beginPath(); g.rect(-120, -220, 240, 222); g.clip(); g.translate(0, -30 + (1 - st.k) * 100); ikon(g, 'skat', 1.1); g.restore(); } }, [() => grav(), () => grav(), () => grav()]); x.bag = false; x.scale = 0; void h.tween(x, { scale: dyb(kv) }, 0.5, ease.back);
    const f = x.onDown!; x.onDown = () => { f(); h.hen(x); };
    const grav = () => { if (hul >= 3) { if (st.k >= 1) { sfx.magic(); for (let i = 0; i < 10; i++) fx.emit({ x: x.x + rand(24, -24), y: x.y - 60, vx: rand(210, -210), vy: rand(-240, -480), g: 900, life: 1.3, size: 18, color: '#ffcb3a' }); } return; } hul++; sfx.snap(); sfx.chop(); for (let i = 0; i < 12; i++) fx.emit({ x: x.x, y: x.y - 10, vx: rand(200, -200), vy: rand(-160, -380), g: 900, size: 14, color: '#a8744e', life: 0.8 }); if (hul === 3) { sfx.grow(); void h.tween(st, { k: 1 }, 0.8, ease.back).then(() => { sfx.magic(); fund(h, 'hub.flaskepost', x.x, x.y - 60); }); } };
  };
  if (husk.flaske) kryds();
}

// ---- Bådebroen med fiskestangen: først en støvle, så en sok, og til sidst guldfisken ----
function fiskebroen(h: Hub) {
  const st = { bid: 0, op: 0 }; let k = 0, i = 0; const F = ['sok', 'krukke', 'sko', 'guld'] as const, n: Liv = ting(h, 'fiskestang', { u: 3.155, v: 0.55, k: 0.9, w: 150, h: 170, hy: -60 }, (g, l) => {
    still(g, 'bro', 220, 60, 40, (q) => { for (const x of [-64, -8, 52]) clay(q, box(x - 6, -22, 12, 50, 5), '#8a5a3b', -22, 28, 2); clay(q, box(-96, -30, 176, 20, 6), '#d9a066', -30, -10, 4); for (let x = -78; x < 74; x += 19) line(q, 'rgba(120,70,40,.35)', 2.5, (p) => { p.moveTo(x, -28); p.lineTo(x, -13); }); clay(q, box(-52, -56, 36, 30, 6), PAL.red, -56, -26, 3); line(q, '#8d86a8', 3, (p) => p.arc(-34, -54, 15, Math.PI, 0)); if (h.dag.sne === 1) fill(q, box(-96, -34, 176, 8, 4), '#ffffff'); });
    const b = Math.sin(l.t * 1.4) * 3 + st.bid * 12; line(g, '#a8744e', 6, (q) => { q.moveTo(20, -26); q.quadraticCurveTo(44, -110 + b, 104, -132 + b * 2 - st.op * 20); }); const X = 104, Y = -132 + b * 2 - st.op * 20, bund = 20 - st.op * 96 + (st.bid ? Math.sin(l.t * 20) * 5 : Math.sin(l.t * 2) * 2); line(g, '#ffffff', 2, (q) => { q.moveTo(X, Y); q.lineTo(X, bund); });
    if (st.op > 0.03) { g.save(); g.translate(X, bund + 22); g.rotate(Math.sin(l.t * 9) * 0.2); g.scale(0.62, 0.62); if (F[i] === 'guld') { gloed(g, 0, 0, 120, 0.5); ikon(g, 'fisk'); g.translate(-24, -44); krone(g, 0.8); } else ikon(g, F[i] as 'sok'); g.restore(); } else { clay(g, circle(X, bund, 8), PAL.red, bund - 8, bund + 8, 2); fill(g, path((p) => p.arc(X, bund, 8, 0, Math.PI)), '#ffffff'); }
  }, [() => fisk(), () => fisk(), () => fisk()]);
  const fisk = () => { if (st.bid || st.op) { sfx.splash(); return; } st.bid = 1; i = Math.min(husk.fisk, 3); if (i === 3 && k) i = Math.floor(rand(3)); sfx.splash(); ringe(h, n.x + 104 * n.scale, n.y + 14, 0.5); void h.wait(0.9).then(() => { st.bid = 0; sfx.slide(); return h.tween(st, { op: 1 }, 0.6, ease.back); }).then(() => { plask(h, n.x + 104 * n.scale, n.y + 14, 6); if (F[i] === 'guld') { k = 1; sfx.magic(); if (!fund(h, 'hub.guldfisk', n.x + 60, n.y - 50)) snak('hub.ih'); } else { sfx.boing(); snak(i === 0 ? 'hub.sok' : 'hub.fangst'); husk.fisk++; } return h.wait(2); }).then(() => h.tween(st, { op: 0 }, 0.4, ease.in)).then(() => { st.op = 0; plask(h, n.x + 104 * n.scale, n.y + 14, 4); }); };
}
function ubaaden(h: Hub) {
  const st = { d: 0 }; let sprut = 0; const n: Liv = ting(h, 'ubaad', { u: 3.625, v: 0.498, k: 0.66, w: 170, h: 130, hy: -46 }, (g, l) => { g.scale(Math.cos(h.t * 0.2) > 0 ? 1 : -1, 1); g.beginPath(); g.rect(-200, -300, 400, 302); g.clip(); g.translate(0, st.d * 78 + Math.sin(l.t * 1.8) * 3); still(g, 'ubaad', 230, 130, 40, (q) => { clay(q, box(-24, -86, 46, 40, 9), '#ffb52e', -86, -46, 3); line(q, '#8d86a8', 8, (p) => { p.moveTo(6, -84); p.lineTo(6, -112); p.lineTo(26, -112); }); fill(q, circle(28, -112, 6), '#8fd6f5'); clay(q, path((p) => { p.moveTo(-84, -26); p.lineTo(-108, -48); p.lineTo(-108, 14); p.lineTo(-84, -8); p.closePath(); }), '#ff9a3d', -48, 14, 3); clay(q, oval(0, -18, 92, 38), '#ffcb3a', -56, 20, 7); for (const x of [-38, 8, 52]) { clay(q, circle(x, -22, 16), '#ff9a3d', -38, -6, 2); fill(q, circle(x, -22, 11), '#bfeaff'); } }); for (const [i, x] of [-38, 8, 52].entries()) { eyes(g, x + Math.sin(l.t + i) * 2, -23, 9, 2.6, { happy: l.glad > 0.3, blink: (l.t + i) % 4 < 0.15 ? 1 : 0 }); } if (sprut > 0) for (let i = 0; i < 2; i++) fx.emit({ x: l.x, y: l.y - 48, vx: rand(50, -50), vy: rand(-160, -240), g: 700, life: 0.9, kind: 'drop', size: 13, color: '#d3f1fd' }); }, [() => { sfx.plop(); void h.tween(st, { d: 1.6 }, 0.8, ease.in).then(() => { flok(h, n.x, n.y - 10, 'boble', 4, 40); return h.wait(1.3); }).then(() => { plask(h, n.x, n.y); return h.tween(st, { d: 0 }, 0.7, ease.back); }); }, () => { sprut = 1.5; sfx.splash(); }, () => { sfx.toot(); fx.hearts(n.x, n.y - 80, 4); }]);
  mere(n, (dt) => { sprut -= dt; n.x = (3.625 + Math.sin(h.t * 0.2) * 0.008) * h.w; });
}
