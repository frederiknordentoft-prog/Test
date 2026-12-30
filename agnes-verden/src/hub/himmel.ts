import type { Hub } from '../scenes/hub';
import type { G, Node } from '../engine/scene';
import { fx, starPath } from '../engine/particles';
import { bell, hiss, say, sfx, speaking, tone } from '../engine/audio';
import { PAL, box, circle, clay, eyes, fill, gloss, line, mouth, oval, path, poly, shadow, sprite } from '../art/kit';
import { balloonRide, cloud, moon, sun } from '../art/things';
import { TAU, clamp, ease, light, pick, rand, seeded } from '../engine/util';
import { store } from '../store';
import { dyret, flok, fugl, liv, snak, voks, type Liv } from '../liv';
import { fund } from '../hemmeligheder';
import { har } from '../gaver';
import { FJERN, iSoe } from './land';
import { engang, husk, ikon, mere, still, ting } from './faelles';

/** Ting på himlen følger kun lidt med kameraet: dybde 0 = står stille på skærmen, 1 = følger landet. */
function svaev(h: Hub, n: Node, dybde: number, bred?: number) { let c = h.camX; mere(n, () => { n.x += (h.camX - c) * (1 - dybde); c = h.camX; if (bred) { const r = n.x - h.camX * (1 - dybde); if (r > bred + 170) n.x -= bred + 330; else if (r < -170) n.x += bred + 330; } }); n.x += h.camX * (1 - dybde); return n; }
const REGNBUE = ['#ff6258', '#ff9a3d', '#ffcb3a', '#4fbf63', '#3f9cf0', '#9b6bdf'];

export function himmel(h: Hub) {
  stjerner(h); solen(h); slottet(h); skyer(h); regnbuen(h); luftskibe(h); fyrvaerkeri(h);
}

// ---- Sol og måne: et tryk får solen til at gå i seng, og så er det nat i et lille minut ----
function solen(h: Hub) {
  let fart = 1, brille = 0, T = 0, maane = h.maal === 2, skifter = false; const y0 = h.h * 0.135, st = { r: 0 };
  const skift = async () => {
    if (skifter) return; skifter = true; const nat = h.maal === 2; sfx.slide(false); if (!nat) sfx.night();
    await h.tween(n, { y: h.h * 0.5 }, 1, ease.in); maane = !nat; h.maal = nat ? 0 : 2; if (nat) sfx.crow(); await h.wait(0.35); sfx.slide(); await h.tween(n, { y: y0 }, 1.1, ease.back); skifter = false;
    if (!nat) { engang('hub.godnat'); fund(h, 'hub.nat', n.x, n.y); }
  };
  const n: Liv = liv(h, 'sol', (g, l) => {
    g.rotate(st.r); if (maane) { moon(g); if (l.glad > 0) { eyes(g, 0, -2, 36, 8, {}); mouth(g, 0, 12, 18, 0.5); } line(g, '#8f7fe0', 15, (q) => q.arc(0, 6, 54, Math.PI * 1.12, Math.PI * 1.75)); clay(g, path((p) => { p.moveTo(-52, -22); p.quadraticCurveTo(-20, -86, 40, -66); p.quadraticCurveTo(80, -58, 74, -18); p.quadraticCurveTo(52, -44, 44, -20); p.quadraticCurveTo(0, -46, -52, -22); }), '#8f7fe0', -80, -20, 4); clay(g, circle(74, -14, 10), '#fffaf0', -24, -4, 2); }
    else { sun(g, T, l.glad > 0); if (brille > 0) { for (const d of [-1, 1]) clay(g, box(d * 20 - 18, -20, 36, 26, 10), '#4a3a5f', -20, 6, 3); line(g, '#4a3a5f', 5, (q) => { q.moveTo(-6, -11); q.lineTo(6, -11); }); for (const d of [-1, 1]) gloss(g, d * 20 - 7, -13, 6, 3); } }
  }, { x: h.w * 0.7, y: y0, s: 0.84, z: 0.46, w: 160, h: 160 }, [
    () => { fart = 12; sfx.giggle(); void h.wait(1.6).then(() => { fart = 1; }); }, () => void skift(),
    () => { if (maane) { sfx.night(); fx.sparkle(n.x, n.y, '#fff3c4', 18, 380); } else { brille = 1; sfx.boing(); void h.wait(4).then(() => { brille = 0; }); } },
    () => { sfx.magic(); fx.sparkle(n.x, n.y, '#ffd75e', 22, 460); void h.tween(st, { r: TAU }, 0.9, ease.inOut).then(() => { st.r = 0; }); if (husk.sne && !maane) smelt(h); }, () => void skift(),
  ], () => void skift());
  mere(n, (dt) => { T += dt * fart; }); svaev(h, n, 0.1);
  // Den rigtige tid kommer igen af sig selv
  let v = 0; mere(n, (dt) => { v = h.maal === 2 && !maaneTid() ? v + dt : 0; if (v > 75) { v = 0; void skift(); } });
}
const maaneTid = () => { const t = new Date().getHours(); return t >= 20 || t < 6; };

// ---- Stjerner, og stjerneskud, der kan fanges ----
function stjerner(h: Hub) {
  const W = h.w * 1.15, H = h.h * 0.36, r = seeded(17), S = Array.from({ length: 9 }, () => ({ x: r() * W, y: 20 + r() * H * 0.8, k: r() * 9 })), n = h.add((g) => {
    if (h.moerkt < 0.05) return; g.globalAlpha = h.moerkt; g.translate(W / 2, H / 2); sprite(g, 'hub.stjerner', W, H, (q) => { const o = seeded(5); for (let i = 0; i < 110; i++) { q.globalAlpha = 0.35 + o() * 0.65; fill(q, circle((o() - 0.5) * W, (o() - 0.5) * H, 1 + o() * 2.2), '#fff8dc'); } }, 0.7); g.translate(-W / 2, -H / 2);
    for (const s of S) { const a = 0.5 + 0.5 * Math.sin(h.t * 2 + s.k); g.save(); g.globalAlpha = h.moerkt * (0.4 + a * 0.6); g.translate(s.x, s.y); g.rotate(s.k); starPath(g, 5 + a * 4, 0.4, 4); g.fillStyle = '#fffbe6'; g.fill(); g.restore(); }
  }, { z: 0.1 }); n.update = () => { n.x = h.camX * 0.97; };
  let naeste = 3; mere(n, (dt) => { if (!h.nat || h.leaving) return; naeste -= dt; if (naeste < 0) { naeste = rand(11, 6); skud(h); } });
}
function skud(h: Hub, x = h.camX + rand(h.w * 0.6), y = rand(h.h * 0.14, 30)) {
  let life = 0; const d = Math.random() < 0.7 ? 1 : -1, n = h.add((g) => {
    g.rotate(Math.atan2(0.5, d)); g.save(); const gr = g.createLinearGradient(-130, 0, 0, 0); gr.addColorStop(0, 'rgba(255,244,190,0)'); gr.addColorStop(1, 'rgba(255,244,190,.85)'); g.fillStyle = gr; g.beginPath(); g.moveTo(0, -11); g.lineTo(-130, 0); g.lineTo(0, 11); g.fill(); g.restore(); g.rotate(h.t * 5); starPath(g, 19); g.fillStyle = '#ffe27a'; g.fill(); starPath(g, 10); g.fillStyle = '#fffbe6'; g.fill();
  }, { x: x - d * 60, y, z: 885, hitW: 130, hitH: 120, bag: true, alpha: 0, tag: 'stjerneskud' });
  tone(1900, { to: 700, dur: 1.2, vol: 0.05 });
  n.update = (dt) => { life += dt; n.alpha = clamp(Math.min(life * 5, (3.1 - life) * 3)); n.x += d * 230 * dt; n.y += 74 * dt; if (Math.random() < 0.5) fx.emit({ x: n.x, y: n.y, vx: rand(20, -20), vy: rand(20), life: 0.7, size: 8, color: '#fff3c4', kind: 'star' }); if (life > 3.1) n.dead = true; };
  // Fanget: stjernen lander hos Agnes
  n.onDown = () => { n.enabled = false; n.update = () => { n.rot += 0.2; }; n.alpha = 1; sfx.magic(); fx.sparkle(n.x, n.y, '#ffe27a', 20, 380); const a = h.an; h.a.react('cheer', 2); void h.tween(n, { x: a.x, y: a.y - 220 }, 0.8, ease.inOut).then(() => { n.dead = true; fx.hearts(a.x, a.y - 200, 6); fund(h, 'hub.stjerneskud', a.x, a.y - 200); snak('hub.oenske'); }); };
}

// ---- Skyer: regn, sne, regnbue, og de ligner noget ----
function skyer(h: Hub) {
  const g0 = h.dag.vejr === 'regn' || h.dag.vejr === 'skyer';
  ([[0.12, 0.13, 0.95], [0.43, 0.085, 0.72], [0.98, 0.12, 0.85], [1.34, 0.1, 0.7]] as const).forEach(([x, y, k], i) => {
    let regn = 0, sne = 0, form = 0, sidst = 0;
    const n: Liv = liv(h, 'sky', (g, l) => {
      const c = regn > 0 ? '#bccbe2' : g0 ? '#e3ebf6' : '#ffffff', W = '#ffffff';
      if (form > 0) { // kanin, elefant, and
        if (form === 1) { fill(g, oval(-6, 10, 66, 34), W); fill(g, circle(-70, 4, 18), W); for (const d of [-1, 1]) fill(g, oval(54 + d * 12, -48, 9, 34, d * 0.2), W); fill(g, circle(54, -10, 30), W); }
        else if (form === 2) { fill(g, oval(-12, 4, 70, 42), W); for (const q of [-50, -8, 24]) fill(g, box(q - 12, 20, 26, 40, 10), W); fill(g, circle(56, -14, 34), W); line(g, W, 17, (q) => { q.moveTo(82, -10); q.bezierCurveTo(112, 0, 92, 44, 118, 36); }); fill(g, oval(36, -14, 20, 27, 0.2), '#e6eefb'); }
        else { fill(g, oval(-6, 14, 70, 32), W); fill(g, poly(-60, 8, -106, -22, -84, 32), W); fill(g, circle(50, -20, 27), W); fill(g, path((p) => { p.moveTo(70, -26); p.quadraticCurveTo(100, -26, 104, -14); p.quadraticCurveTo(84, -8, 68, -12); p.closePath(); }), '#ffe9c0'); }
        eyes(g, form === 3 ? 56 : 58, -18, form === 3 ? 12 : 20, 4, { happy: l.glad > 0.5 });
      } else { g.save(); sprite(g, 'hub.sky' + c, 200, 130, (q) => cloud(q, 1.12, c)); g.restore(); if (l.glad > 0 || regn > 0 || sne > 0) { eyes(g, 0, -2, 42, 7, { happy: l.glad > 0.3 }); mouth(g, 0, 10, 20, l.glad * 0.6); } }
    }, { x: x * h.w, y: y * h.h, s: k, z: 0.4 + i * 0.01, w: 190, h: 120 }, [
      () => { regn = 2.8; sfx.splash(); hiss(2600, { dur: 2.4, vol: 0.1, q: 0.4 }); void h.wait(1.4).then(() => { for (const d of [-70, 20, 90]) { const X = n.x + d, v = rand(0.95, 0.6); if (!iSoe(X / h.w, v, 1.1)) voks(h, X, v * h.h); } }); },
      () => { sne = 3; sfx.ice(); void h.wait(1.3).then(() => snemand(h, n.x)); }, () => { bue = 40; sfx.magic(); engang('hub.regnbue'); fx.sparkle(n.x, n.y, '#ffd75e', 14, 260); },
      () => { form = sidst = (sidst % 3) + 1; sfx.pop(); n.poke(8); void h.wait(4).then(() => { form = 0; }); }, () => { sfx.blow(); void h.tween(n, { x: n.x + rand(190, 110) * (Math.random() < 0.5 ? 1 : -1) }, 0.8, ease.out); },
    ], () => { sne = 3; sfx.ice(); void h.wait(1.3).then(() => snemand(h, n.x)); });
    mere(n, (dt) => { regn -= dt; sne -= dt; n.x += (h.dag.vejr === 'blaest' ? 16 : 5 + i * 1.5) * dt; if (regn > 0 && Math.random() < 0.6) fx.emit({ x: n.x + rand(64, -64) * k, y: n.y + 28 * k, vy: 300, g: 520, life: 1.2, kind: 'drop', size: 15, color: '#6cc4ef', drag: 1 }); if (sne > 0 && Math.random() < 0.45) fx.emit({ x: n.x + rand(70, -70) * k, y: n.y + 22 * k, vx: rand(30, -30), vy: 170, life: 2.8, kind: 'snow', size: 11, color: '#ffffff', drag: 0.95 }); });
    svaev(h, n, 0.45, h.w * 1.9);
  });
}
// Snemanden bygges, hver gang en sky får lov at sne
let bue = 0;
function snemand(h: Hub, x: number) {
  const ny = husk.sne < 3; if (!husk.sne) { const fri = [0.24, 0.56, 0.8, 0.92, 1.53, 2.04, 2.33, 2.86]; husk.sneX = fri.sort((a, b) => Math.abs(a * h.w - x) - Math.abs(b * h.w - x))[0]; }
  if (ny) husk.sne++; let n = h.nodes.find((q) => q.tag === 'liv:snemand'); if (!n) n = snemandNode(h); n.poke(9); fx.puff(n.x, n.y - 60, '#ffffff', 12); sfx.grow(); h.hen(n);
  if (husk.sne === 3 && ny) { snak('hub.snemand'); fund(h, 'hub.snemand', n.x, n.y - 100); }
}
export function snemandNode(h: Hub) {
  let hat = 0; const n: Liv = ting(h, 'snemand', { u: husk.sneX, v: husk.sneX > 1.9 && husk.sneX < 2.2 ? 0.82 : 0.68, k: 0.95, w: 130, h: 200, hy: -90 }, (g, l) => tegnSnemand(g, husk.sne, l.glad, h.t, hat), [
    () => { n.poke(12); sfx.boing(); if (husk.sne > 2) snak('hub.sne.kram'); }, () => { hat = 1; sfx.slide(); void h.wait(1.2).then(() => { hat = 0; sfx.pop(); }); }, () => { for (let i = 0; i < 6; i++) fx.emit({ x: n.x, y: n.y - 110, vx: rand(260, -260), vy: rand(-160, -360), g: 700, life: 1.2, kind: 'snow', size: 20, color: '#ffffff' }); sfx.snap(); },
  ]); return n;
}
export function tegnSnemand(g: G, trin: number, glad: number, t: number, hat = 0) {
  shadow(g, 0, 2, 62, 0.22); const W = '#fdfeff'; clay(g, circle(0, -40, 46), W, -86, 6, 7); if (trin > 1) { line(g, '#8a5a3b', 7, (q) => { for (const s of [-1, 1]) { q.moveTo(s * 30, -98); q.lineTo(s * 66, -118 - glad * 26); q.lineTo(s * 78, -114 - glad * 30); q.moveTo(s * 66, -118 - glad * 26); q.lineTo(s * 70, -134 - glad * 26); } }); clay(g, circle(0, -98, 35), W, -133, -63, 6); }
  if (trin < 3) return; for (const y of [-108, -92, -52]) fill(g, circle(0, y, 4.5), '#4a3a5f'); clay(g, circle(0, -148, 29), W, -177, -119, 5); clay(g, box(-28, -128, 56, 14, 7), PAL.red, -128, -114, 3); clay(g, box(8, -122, 14, 36, 6), PAL.red, -122, -86, 2);
  eyes(g, 0, -154, 24, 5, { happy: glad > 0.3, blink: t % 4 < 0.14 ? 1 : 0 }); fill(g, poly(-3, -149, 24, -143, -3, -140), '#ff9a3d'); mouth(g, 0, -136, 14, glad * 0.7); g.translate(0, -hat * 46 - glad * 5); g.rotate(-0.12 + hat * 0.4); clay(g, box(-27, -186, 54, 9, 4), '#5a4a78', -186, -177, 2); clay(g, box(-18, -216, 36, 32, 5), '#5a4a78', -216, -184, 3); fill(g, box(-18, -194, 36, 8, 0), PAL.yellow);
}
/** Solen skinner på snemanden: han smelter til en vandpyt. */
function smelt(h: Hub) { const n = h.nodes.find((q) => q.tag === 'liv:snemand'); if (!n) return; husk.sne = 0; n.enabled = false; void h.tween(n, { scale: 0.2, alpha: 0 }, 1.4, ease.in).then(() => { n.dead = true; }); for (let i = 0; i < 8; i++) fx.emit({ x: n.x + rand(40, -40), y: n.y - rand(90), vy: 60, g: 200, life: 1, kind: 'drop', size: 14, color: '#6cc4ef' }); if (!speaking) void say('hub.smelt'); }

// ---- Den store regnbue over søen, og skatten for enden af den ----
function regnbuen(h: Hub) {
  const fast = store.flowers >= 5, X = 2.0 * h.w, R = h.w * 0.3, st = { v: fast ? 1 : 0, laag: 0 };
  const n = h.add((g) => { if (st.v < 0.01 || h.moerkt > 0.6) return; g.globalAlpha = 0.62 * (1 - h.moerkt * 1.6) * Math.min(1, st.v * 2); g.lineCap = 'butt'; REGNBUE.forEach((c, i) => { g.strokeStyle = c; g.lineWidth = 14.5; g.beginPath(); g.ellipse(0, 0, R - i * 14, R * 0.88 - i * 14, 0, Math.PI, Math.PI * (1 + st.v)); g.stroke(); }); }, { x: X, y: h.h * 0.42, z: 0.36 });
  n.update = (dt) => { if (bue > 0) bue -= dt; st.v += clamp((fast || bue > 0 ? 1 : 0) - st.v, -dt, dt * 0.7); }; const base = n.draw; n.draw = (g, q) => { if (h.seen(X, R + 40)) base(g, q); };
  // Krukken står, hvor regnbuen rører jorden
  const k: Liv = ting(h, 'skat', { u: 2.31, v: 0.435, k: 0.72, w: 120, h: 110, hy: -40 }, (g, l) => {
    g.globalAlpha *= clamp(st.v * 3 - 2); shadow(g, 0, 2, 52, 0.22); still(g, 'krukke', 130, 90, 14, (q) => { clay(q, path((p) => { p.moveTo(-40, -62); p.bezierCurveTo(-66, -20, -40, 4, 0, 4); p.bezierCurveTo(40, 4, 66, -20, 40, -62); p.closePath(); }), '#5a4f86', -62, 4, 6); gloss(q, -34, -34, 6, 14, 0.3, 0.3); clay(q, oval(0, -63, 47, 12), '#7568a8', -75, -51, 3); for (const [x, y] of [[-26, -68], [-8, -74], [12, -73], [28, -67], [0, -66], [-16, -64], [18, -64]]) clay(q, circle(x, y, 10), '#ffcb3a', y - 10, y + 10, 2); });
    if (l.glad > 0) for (let i = 0; i < 2; i++) fx.emit({ x: l.x + rand(20, -20), y: l.y - 50, vx: rand(190, -190), vy: rand(-240, -480), g: 900, life: 1.3, size: 18, color: '#ffcb3a', kind: 'dot' }); if (Math.sin(h.t * 3) > 0.6) { g.translate(20, -78); g.rotate(h.t); starPath(g, 10, 0.35, 4); g.fillStyle = '#fffbe6'; g.fill(); }
  }, [() => guld(), () => guld(), () => guld()]);
  const guld = () => { [0, 4, 7, 12, 16].forEach((m, i) => bell(880 * 2 ** (m / 12), 0.2, i * 0.06, 0.6)); fx.sparkle(k.x, k.y - 60, '#ffcb3a', 18, 380); if (!fund(h, 'hub.regnbue', k.x, k.y - 60)) snak('hub.ih'); };
  mere(k, () => { k.enabled = st.v > 0.95; });
}

// ---- Slottet i det fjerne ----
function slottet(h: Hub) {
  let lys = 0, flag = 0; const X = h.w * 1.42, n: Liv = liv(h, 'slot', (g) => {
    still(g, 'slot', 210, 190, 20, (q) => {
      clay(q, path((p) => { p.moveTo(-104, 20); p.quadraticCurveTo(-70, -34, 0, -38); p.quadraticCurveTo(70, -34, 104, 20); p.closePath(); }), h.dag.sne ? '#e4ecf8' : '#a9cfa0', -38, 20, 0); const v = '#fbd7ea', t = '#a98be8';
      for (const [x, y, b, H] of [[-52, -22, 28, 66], [52, -22, 28, 66], [0, -26, 40, 104]] as const) { clay(q, box(x - b / 2, y - H, b, H, 3), v, y - H, y, 2); clay(q, path((p) => { p.moveTo(x - b * 0.72, y - H + 2); p.lineTo(x, y - H - b * 1.35); p.lineTo(x + b * 0.72, y - H + 2); p.closePath(); }), t, y - H - b, y - H, 2); }
      clay(q, box(-52, -62, 104, 42, 2), '#fde6f2', -62, -20, 2); for (let i = 0; i < 7; i++) clay(q, box(-52 + i * 15.6, -70, 10, 11, 1), '#fde6f2', -70, -59, 1); fill(q, path((p) => { p.moveTo(-11, -20); p.lineTo(-11, -38); p.arc(0, -38, 11, Math.PI, 0); p.lineTo(11, -20); p.closePath(); }), '#8a5a78');
    }, 0.9);
    for (const [i, x, y] of [[0, -52, -64], [1, 52, -64], [2, 0, -104], [3, 0, -80]]) fill(g, box(x - 4, y - 7, 8, 13, 4), lys > i * 0.2 || h.moerkt > 0.5 ? '#ffe27a' : '#9a7fc4');
    g.translate(0, -184); line(g, '#8a5a78', 2.5, (q) => { q.moveTo(0, 4); q.lineTo(0, -20); }); fill(g, path((p) => { const w = Math.sin(h.t * 5) * 3; p.moveTo(0, -20 - flag * 10); p.quadraticCurveTo(12, -24 + w - flag * 10, 25, -14 - flag * 10); p.lineTo(0, -8 - flag * 10); p.closePath(); }), PAL.red);
  }, { x: X, y: h.h * 0.36, s: 0.86, z: 0.37, w: 200, h: 200, hy: -80 }, [
    () => { lys = 1.6; sfx.magic(); }, () => { lys = 1; for (let i = 0; i < 3; i++) void h.wait(i * 0.35).then(() => brag(n.x + rand(80, -80), n.y - 170 - rand(50), 0.6)); }, () => { flag = 1; sfx.toot(); void h.wait(1).then(() => { flag = 0; }); flok(h, n.x, n.y - 110, 'fugl', 3, 30); },
    () => { lys = 1; sfx.toot(); snak('hub.slot'); fx.hearts(n.x, n.y - 120, 5); },
  ]);
  mere(n, (dt) => { lys -= dt; }); svaev(h, n, FJERN); mere(n, () => { n.enabled = h.seen(n.x, 0); });
}
/** Et stykke fyrværkeri. */
export function brag(x: number, y: number, k = 1) {
  const c = pick([PAL.red, PAL.yellow, PAL.blue, PAL.pink, PAL.green, PAL.purple]), n = Math.round(26 * k); hiss(900, { to: 160, dur: 0.4, vol: 0.3, q: 0.5 }); tone(140, { to: 55, dur: 0.3, vol: 0.3 }); for (let i = 0; i < 5; i++) hiss(5200, { dur: 0.03, vol: 0.08, at: 0.25 + i * 0.07 });
  for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) { const a = (i / n) * TAU, v = (r ? 170 : 330) * k; fx.emit({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 130, life: rand(1.5, 0.9), size: (r ? 13 : 16) * k, color: r ? '#fff6d8' : i % 3 ? c : light(c, 0.4), kind: i % 2 ? 'star' : 'dot', drag: 0.18 }); }
}
/** Nytår: et tryk på himlen sender en raket op. Om natten falder der stjerner i stedet. */
function fyrvaerkeri(h: Hub) {
  const blid = h.paaHimmel; h.paaHimmel = (x, y) => { if (h.dag.fest === 'nytaar') raket(h, x, y); else if (h.nat && Math.random() < 0.6) skud(h, x, y); else blid(x, y); };
}
export function raket(h: Hub, x: number, y: number, fra = h.h * 0.55) {
  const n = h.add((g) => { fill(g, box(-5, -18, 10, 30, 4), PAL.red); fill(g, poly(-8, -16, 0, -32, 8, -16), PAL.yellow); line(g, '#c98a55', 3, (q) => { q.moveTo(0, 10); q.lineTo(0, 34); }); }, { x: x + rand(30, -30), y: fra, z: 0.65 }); tone(500, { to: 1900, dur: 0.6, vol: 0.09 });
  n.update = () => { fx.emit({ x: n.x, y: n.y + 30, vx: rand(20, -20), vy: 60, life: 0.5, size: 10, color: '#ffd75e', kind: 'star' }); }; void h.tween(n, { x, y }, 0.6, ease.out).then(() => { n.dead = true; brag(x, y); });
}

// ---- Luftballon, papirdrage, fugle og en rumtallerken ----
function luftskibe(h: Hub) {
  if (store.flowers >= 8) {
    let op = 0, hvem = 0; const G = ['hund', 'gris', 'killing', 'pingvin'] as const, b: Liv = liv(h, 'ballon', (g, l) => {
      if (op > 5 || l.glad > 0) { g.save(); g.translate(0, 74); fill(g, path((p) => { p.moveTo(-7, 6); p.quadraticCurveTo(-9, -12, Math.sin(l.t * 30) * 3, -26); p.quadraticCurveTo(9, -12, 7, 6); p.closePath(); }), '#ff9a3d'); g.restore(); } g.save(); g.translate(0, 96); g.scale(0.27, 0.27); dyret(g, 'hub.bal' + hvem, G[hvem], { t: l.t, happy: l.glad > 0, open: l.glad }, 0.4); g.restore(); sprite(g, 'hub.ballon', 170, 240, (q) => { q.translate(0, -18); balloonRide(q); });
    }, { x: h.w * 0.95, y: h.h * 0.2, s: 0.82, z: 0.5, w: 160, h: 230 }, [
      () => { op = 60; sfx.blow(); }, () => { hvem = (hvem + 1) % 4; sfx.pop(); sfx.giggle(); fx.sparkle(b.x, b.y + 80, '#ffffff', 8, 160); }, () => { sfx.slide(false); for (const d of [-60, 0, 60]) faldskaerm(h, b.x + d, b.y + 90 + Math.abs(d) * 0.3); }, () => { flok(h, b.x, b.y + 40, 'fugl', 4, 40); },
    ]); mere(b, (dt) => { op = Math.max(0, op - dt * 13); b.y = h.h * 0.185 + Math.sin(h.t * 0.6) * 10 - op; b.rot = Math.sin(h.t * 0.8) * 0.03; b.x += 7 * dt; }); svaev(h, b, 0.6, h.w * 2.2);
  }
  if (har('hub.papirdrage')) {
    const st = { r: 0 }, d: Liv = liv(h, 'papirdrage', (g, l) => { g.rotate(0.25 + Math.sin(l.t * 2) * 0.12 + st.r); line(g, '#fffaf0', 3, (q) => { q.moveTo(0, 52); for (let i = 1; i < 7; i++) q.quadraticCurveTo(Math.sin(l.t * 5 + i) * 16, 46 + i * 18, Math.sin(l.t * 5 + i * 0.9) * 9, 54 + i * 18); }); for (let i = 1; i < 4; i++) { g.save(); g.translate(Math.sin(l.t * 5 + i * 1.8) * 9, 54 + i * 34); for (const s of [-1, 1]) fill(g, poly(0, 0, s * 15, -8, s * 15, 8), REGNBUE[i]); g.restore(); } sprite(g, 'hub.pdrage', 100, 130, (q) => { clay(q, poly(0, -58, 40, -8, 0, 54, -40, -8), PAL.pink, -58, 54, 4); fill(q, poly(0, -56, 38, -8, 0, -8), PAL.yellow); fill(q, poly(0, -8, 0, 52, -38, -8), PAL.blue); eyes(q, 0, -14, 26, 5); mouth(q, 0, -2, 16, 0.3); }); }, { x: h.w * 1.32, y: h.h * 0.2, s: 0.95, z: 0.55, w: 110, h: 160, hy: 10 }, [
      () => { sfx.whoosh(); void h.tween(st, { r: TAU }, 0.9, ease.inOut).then(() => { st.r = 0; }); }, () => { sfx.giggle(); d.poke(12); }, () => { flok(h, d.x, d.y, 'fugl', 3, 40); }, () => { sfx.blow(); void h.tween(d, { x: d.x + 120 }, 0.6, ease.out).then(() => h.tween(d, { x: d.x - 120 }, 0.9, ease.inOut)); },
    ]); mere(d, () => { d.y = h.h * 0.19 + Math.sin(h.t * 1.1) * 18; }); svaev(h, d, 0.8);
  }
  // Noget flyver forbi i ny og næ
  const n = h.add(() => {}, {}); let naeste = 22; n.update = (dt) => { if (h.leaving || h.drags.size) return; naeste -= dt; if (naeste > 0) return; naeste = rand(46, 28); if (Math.random() < (h.nat ? 0.75 : 0.45)) ufo(h); else fugletraek(h); };
}
function faldskaerm(h: Hub, x: number, y: number) {
  const c = pick(REGNBUE), y1 = h.h * rand(0.94, 0.62), hvad = pick(['is', 'banan', 'aeble', 'sok', 'gave', 'hjerte'] as const), n = h.add((g) => { g.rotate(Math.sin(h.t * 2 + x) * 0.18); line(g, '#fffaf0', 2, (q) => { for (const s of [-1, 1]) { q.moveTo(s * 34, -34); q.lineTo(0, 14); } }); clay(g, path((p) => { p.moveTo(-38, -32); p.quadraticCurveTo(-34, -74, 0, -74); p.quadraticCurveTo(34, -74, 38, -32); p.quadraticCurveTo(19, -42, 0, -32); p.quadraticCurveTo(-19, -42, -38, -32); }), c, -74, -32, 3); g.translate(0, 26); g.scale(0.42, 0.42); ikon(g, hvad, 0.5); }, { x, y, z: 2.4, scale: 0.2, hitW: 100, hitH: 140, hitY: -20, bag: true });
  void h.tween(n, { scale: 0.9 }, 0.4, ease.back); const f = () => { n.dead = true; sfx.pop(); fx.sparkle(n.x, n.y, c, 12, 260); if (hvad === 'gave') flok(h, n.x, n.y, 'sommerfugl', 5, 30); }; n.onDown = f; n.update = (dt) => { n.y += 74 * dt; n.x += Math.sin(h.t * 1.5 + x) * 26 * dt; if (n.y > y1) f(); };
}
function fugletraek(h: Hub) {
  const d = Math.random() < 0.5 ? 1 : -1, x0 = h.camX + (d > 0 ? -120 : h.w + 120), y = rand(h.h * 0.22, 70); for (let i = 0; i < 5; i++) { const r = Math.ceil(i / 2) * (i % 2 ? 1 : -1), n = h.add((g) => { g.scale(d * 0.72, 0.72); fugl(g, h.t + i * 0.2, i ? '#fffaf0' : PAL.blue); }, { x: x0 - d * Math.abs(r) * 52, y: y + r * 26, z: 0.56, hitW: 84, hitH: 74, bag: true }); n.update = (dt) => { n.x += d * 125 * dt; n.y += Math.sin(h.t * 2 + i) * 0.3; if (Math.abs(n.x - h.camX - h.w / 2) > h.w + 200) n.dead = true; }; n.onDown = () => { sfx.tweet(); // en fugleklat er det sjoveste i verden
      const k = h.add((g) => { fill(g, oval(0, 0, 9, 12), '#fffaf0'); }, { x: n.x, y: n.y, z: 2.4 }); let v = 0; k.update = (dt) => { v += 700 * dt; k.y += v * dt; if (k.y > h.h * 0.8) { k.dead = true; sfx.plop(); fx.puff(k.x, k.y, '#fffaf0', 5); snak('hub.klat'); } }; }; } sfx.tweet();
}
export function ufo(h: Hub) {
  const d = Math.random() < 0.5 ? 1 : -1, y = h.h * 0.24; let straale = 0, ko = 0, stop = false; const n = h.add((g) => {
    if (straale > 0) { g.save(); g.globalAlpha *= straale * 0.5; fill(g, poly(-26, 16, 26, 16, 96, h.h * 0.5, -96, h.h * 0.5), '#d6ff9a'); g.restore(); } if (ko > 0) { g.save(); g.translate(0, h.h * 0.5 - ko * (h.h * 0.5 - 30)); g.rotate(Math.sin(h.t * 4) * 0.3); const k = 0.5 * (1 - ko * 0.75); g.scale(k, k); g.translate(0, 60); dyret(g, 'hub.ufoko', 'ko', { t: h.t, open: 0.7, air: true }, 0.5); g.restore(); }
    g.rotate(Math.sin(h.t * 3) * 0.08); fill(g, oval(0, -16, 42, 40), 'rgba(190,240,255,.55)'); g.save(); g.translate(0, 0); g.scale(0.3, 0.3); dyret(g, 'hub.ufov', 'rumvaesen', { t: h.t, happy: ko > 0, open: ko > 0 ? 0.7 : 0.1 }, 0.4); g.restore(); clay(g, oval(0, 4, 78, 21), '#b9a5ee', -17, 25, 5); clay(g, oval(0, -5, 48, 10), '#d8cbfa', -15, 5, 2); for (let i = 0; i < 5; i++) { fill(g, circle(-54 + i * 27, 9 - Math.abs(i - 2) * -1.5, 5.5), Math.floor(h.t * 6 + i) % 3 ? '#ffe27a' : '#ff8fba'); }
  }, { x: h.camX + (d > 0 ? -110 : h.w + 110), y, z: 2.3, scale: 0.95, hitW: 170, hitH: 110, bag: true, tag: 'ufo' });
  for (let i = 0; i < 7; i++) tone(520 + (i % 2) * 130, { dur: 0.16, vol: 0.07, at: i * 0.16 }); n.update = (dt) => { if (!stop) n.x += d * 128 * dt; n.y = y + Math.sin(h.t * 2.2) * 12; if (Math.abs(n.x - h.camX - h.w / 2) > h.w * 0.5 + 180) n.dead = true; };
  n.onDown = async () => { if (stop) return; stop = true; sfx.zap(); const s = { s: 0, k: 0 }, f = () => { straale = s.s; ko = s.k; }; mere(n, f); await h.tween(s, { s: 1 }, 0.4); sfx.moo(); await h.tween(s, { k: 1 }, 1.9, ease.inOut); sfx.pop(); s.k = 0; await h.tween(s, { s: 0 }, 0.3); fund(h, 'hub.ufo', n.x, n.y); stop = false; };
}
