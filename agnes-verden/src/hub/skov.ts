import type { Hub } from '../scenes/hub';
import type { G, Node } from '../engine/scene';
import { fx, heartPath, starPath } from '../engine/particles';
import { bell, hiss, say, sfx, sigSom, speaking } from '../engine/audio';
import { PAL, box, circle, clay, eyes, fill, gloss, line, mouth, oval, path, poly, shadow } from '../art/kit';
import { flame } from '../art/things';
import { folk } from '../art/folk';
import { TAU, clamp, dark, ease, light, pick, rand } from '../engine/util';
import { busk, dyret, fald, flok, snak, sten, titut, trae, type Liv } from '../liv';
import type { DyrId } from '../art/dyr';
import { fund } from '../hemmeligheder';
import { dyb, hue, loev } from './land';
import { Z, husk, mere, still, ting } from './faelles';
import type { Dag } from './tid';

/** Skoven: trætophuset, uglen, hulen med ekko, bikuben, bålet, æbletræet med pindsvinet og de tre svampe. */
export function skov(h: Hub) {
  const L = (i: number, gran = false) => loev({ aar: h.dag.aarstid, sne: h.dag.sne }, i, gran);
  graner(h, L); traehus(h, L(0)); ugletrae(h, L(2)); hulen(h); bikuben(h); baalet(h); aebletraeet(h, L(1)); svampene(h);
  const b = busk(h, 0.495 * h.w, 0.965 * h.h, 1, { c: L(0), z: Z(0.965 * h.h, h.h), baer: '#ff6258', dyr: ['raev', 'kanin', 'killing', 'pindsvin'] }); snehat(h, b, BUSK);
  const s = sten(h, 0.795 * h.w, 0.7 * h.h, 0.95, { under: 'froe' }); s.z = Z(s.y, h.h); h.optaget.push([0.495, 0.965], [0.795, 0.7]);
}
/** Om vinteren ligger der sne på træer og buske. */
export function snehat(h: { dag: Dag }, n: Node, l: [number, number, number][]) { if (h.dag.sne < 1) return; const f = n.draw; n.draw = (g, q) => { g.save(); f(g, q); g.restore(); for (const [x, y, r] of l) hue(g, x, y, r); }; }
export const BUSK: [number, number, number][] = [[-48, -30, 26], [0, -48, 34], [48, -30, 26]];
export const RUND: [number, number, number][] = [[-50, -142, 40], [50, -140, 38], [0, -194, 50]], GRAN: [number, number, number][] = [[0, -232, 22], [-34, -150, 26], [34, -150, 26], [0, -92, 34]];
function graner(h: Hub, L: (i: number, g?: boolean) => string) {
  for (const [u, v, k, dyr] of [[0.6, 0.462, 0.82, 'egern'], [0.735, 0.49, 0.9, 'sneugle'], [0.035, 0.475, 0.85, 'egern']] as const) { const n = trae(h, u * h.w, v * h.h, k, { gran: true, c: L(1, true), z: Z(v * h.h, h.h), id: 'gran', dyr }); snehat(h, n, GRAN); h.optaget.push([u, v]); }
}

// ---- Trætophuset: Agnes kan kravle op ----
function traehus(h: Hub, c: string) {
  h.optaget.push([0.155, 0.6], [0.1, 0.6], [0.21, 0.6]); let lys = 0, hvem = 0; const GAESTER: DyrId[] = ['egern', 'killing', 'raev', 'kanin', 'superbamse'], st = { kig: 0, spand: 0 }, FARVER = [PAL.red, PAL.yellow, PAL.blue, PAL.pink, PAL.green];
  const kig = (sek = 1.9) => { hvem = (hvem + 1) % 5; sfx.squeak(); void h.tween(st, { kig: 1 }, 0.35, ease.back).then(() => h.wait(sek)).then(() => h.tween(st, { kig: 0 }, 0.3)); };
  const n: Liv = ting(h, 'traehus', { u: 0.155, v: 0.62, k: 1.02, w: 250, h: 380, hy: -195 }, (g, l) => {
    g.rotate(Math.sin(l.t * 0.8) * 0.004); still(g, 'traehus' + c, 400, 440, 30, (q) => {
      shadow(q, 0, 2, 130, 0.24); for (const [x, y, r, m] of [[-104, -300, 66, 0], [104, -306, 66, 0], [-52, -366, 62, 0.05], [54, -368, 62, 0.05], [0, -330, 80, 0]]) clay(q, circle(x, y, r), dark(light(c, m), 0.07), y - r, y + r, 8);
      clay(q, path((p) => { p.moveTo(-72, 8); p.quadraticCurveTo(-40, -20, -40, -90); p.lineTo(-44, -210); p.quadraticCurveTo(-60, -260, -96, -286); p.lineTo(-78, -300); p.quadraticCurveTo(-40, -280, -20, -250); p.lineTo(20, -250); p.quadraticCurveTo(44, -284, 84, -300); p.lineTo(96, -282); p.quadraticCurveTo(56, -256, 44, -210); p.lineTo(40, -90); p.quadraticCurveTo(42, -20, 78, 8); p.quadraticCurveTo(30, -6, 0, 8); p.quadraticCurveTo(-30, -6, -72, 8); }), '#a8744e', -300, 8, 8);
      for (const [x, y, k] of [[-14, -60, 1], [18, -120, 0.8], [-20, -170, 0.7]]) line(q, 'rgba(90,50,40,.25)', 4, (p) => { p.moveTo(x, y); p.quadraticCurveTo(x + 5 * k, y + 14, x - 2, y + 30 * k); });
      // Platform, hus og tag
      for (const s of [-1, 1]) line(q, '#8a5a3b', 11, (p) => { p.moveTo(s * 34, -148); p.lineTo(s * 88, -190); }); clay(q, box(-118, -200, 236, 18, 8), '#c98a55', -200, -182, 4);
      clay(q, box(-78, -296, 156, 98, 8), '#e2a96b', -296, -198, 6); for (const y of [-276, -256, -236, -216]) line(q, 'rgba(120,70,40,.18)', 3, (p) => { p.moveTo(-74, y); p.lineTo(74, y); });
      clay(q, path((p) => { p.moveTo(-104, -284); p.lineTo(-6, -352); p.quadraticCurveTo(0, -356, 6, -352); p.lineTo(104, -284); p.quadraticCurveTo(108, -272, 94, -272); p.lineTo(-94, -272); p.quadraticCurveTo(-108, -272, -104, -284); }), '#e2605a', -354, -272, 6); for (let j = 0; j < 3; j++) for (let i = -4; i < 5; i++) if (Math.abs(i * 20 + (j % 2) * 10) < 82 - (2 - j) * 26) line(q, 'rgba(120,20,40,.18)', 3, (p) => p.arc(i * 20 + (j % 2) * 10, -318 + j * 17, 9, 0.1, Math.PI - 0.1));
      fill(q, circle(-34, -240, 27), '#8a5a3b'); fill(q, circle(-34, -240, 22), '#6a4a5a'); clay(q, box(12, -266, 42, 68, [21, 21, 3, 3]), '#8f7fe0', -266, -198, 3); fill(q, circle(44, -230, 3.6), '#ffcb3a'); q.save(); q.translate(33, -246); q.beginPath(); heartPath(q, 7); q.fillStyle = '#fffaf0'; q.fill(); q.restore();
      for (let x = -112; x <= 116; x += 19) if (x < 6 || x > 64) clay(q, box(x - 3.5, -222, 7, 24, 3), '#fff0d8', -222, -198, 1); for (const [a, b] of [[-114, 8], [64, 116]]) clay(q, box(a, -227, b - a, 8, 4), '#fff0d8', -227, -219, 1.5);
      for (const x of [22, 52]) line(q, '#c98a55', 7, (p) => { p.moveTo(x, -186); p.lineTo(x + 8, 6); }); for (let y = -168; y < 0; y += 23) line(q, '#e0a56e', 6, (p) => { p.moveTo(24 + (y + 186) * 0.042, y); p.lineTo(54 + (y + 186) * 0.042, y); });
      for (const [x, y, r] of [[-128, -268, 40], [126, -266, 42], [-86, -336, 34], [96, -346, 32]]) clay(q, circle(x, y, r), light(c, 0.1), y - r, y + r, 6); if (h.dag.sne === 1) { hue(q, 0, -330, 56); hue(q, -128, -286, 34); hue(q, 126, -286, 36); hue(q, -56, -398, 44); hue(q, 58, -400, 44); }
    });
    // Gæsten i vinduet, lyskæden og spanden i rebet
    g.save(); g.beginPath(); g.arc(-34, -240, 22, 0, TAU); g.clip(); if (h.moerkt > 0.3) fill(g, circle(-34, -240, 22), '#ffdf8a'); g.translate(-34, -204 + (1 - st.kig) * 50); g.scale(0.36, 0.36); if (st.kig > 0.02) dyret(g, 'hub.th' + hvem, GAESTER[hvem], { t: l.t, happy: true, open: 0.5 }, 0.45); g.restore();
    line(g, '#8a6a5a', 2.5, (q) => { q.moveTo(-104, -276); q.quadraticCurveTo(0, -246, 104, -276); }); for (let i = 0; i < 9; i++) { const x = -88 + i * 22, y = -262 + (1 - (x / 104) ** 2) * 0 + 14 * (1 - (x / 104) ** 2), on = lys > 0 ? Math.floor(h.t * 9 + i) % 3 === 0 : h.moerkt > 0.4; if (on) fill(g, circle(x, y, 11), 'rgba(255,240,170,.5)'); clay(g, circle(x, y + 1, 5.5), on ? light(FARVER[i % 5], 0.4) : FARVER[i % 5], y - 5, y + 6, 1); }
    const sy = -34 - st.spand * 130; line(g, '#e8d2a8', 3.5, (q) => { q.moveTo(-98, -186); q.lineTo(-98, sy - 22); }); g.save(); g.translate(-98, sy); line(g, '#8d86a8', 3, (q) => q.arc(0, -6, 15, Math.PI, 0)); if (st.spand > 0.02) { g.save(); g.translate(0, 6); g.scale(0.2, 0.2); dyret(g, 'hub.thm', 'killing', { t: l.t, happy: true }, 0.3); g.restore(); } clay(g, poly(-16, -6, 16, -6, 12, 22, -12, 22), PAL.blue, -6, 22, 2.5); g.restore();
  }, [
    () => kig(), () => { lys = 2.2; [1, 3, 5, 4, 5].forEach((t, i) => void h.wait(i * 0.2).then(() => sfx.count(t))); }, () => { sfx.creak(); void h.tween(st, { spand: 1 }, 1, ease.inOut).then(() => { sfx.meow(); return h.wait(0.9); }).then(() => h.tween(st, { spand: 0 }, 0.8, ease.inOut)); },
    () => { sfx.whoosh(); for (let i = 0; i < 4; i++) papirfly(h, n.x + 30, n.y - 240 * n.scale, i); }, () => kravl(),
  ], () => kravl());
  mere(n, (dt) => { lys -= dt; }); h.lamper.push({ x: n.x - 34, y: n.y - 246, r: 110 }, { x: n.x, y: n.y - 260, r: 190 });
  /** Op ad stigen, vinke fra altanen og ned igen. Trykket kommer to gange i træk, for hen() vil også have fat i hende. */
  function kravl() {
    void h.wait(0.02).then(() => h.gaa(n.x + 42 * n.scale, n.y + 10, () => {
      const a = h.an, y0 = a.y, top = n.y - 196 * n.scale; let t = 0, trin = 0; a.z = n.z + 0.02; const s0 = a.scale;
      h.med((dt) => { t += dt; const op = clamp(t / 1.5), ned = clamp((t - 4.4) / 0.9); a.scale = s0 * (1 - 0.26 * Math.min(op, 1 - ned)); a.y = y0 + (top - y0) * op * (1 - ned); a.x = n.x + (36 + (op < 1 ? Math.sin(t * 16) * 3 : 0)) * n.scale - Math.min(1, clamp((t - 1.5) * 2)) * (1 - clamp((t - 4) * 3)) * 100 * n.scale; if (op < 1 || (ned > 0 && ned < 1)) { a.rot = Math.sin(t * 16) * 0.06; if (Math.floor(t * 6) !== trin) { trin = Math.floor(t * 6); sfx.tick(); } } else { a.rot = 0; if (t < 1.6 + dt) { h.a.react('wave', 2.4); snak('hub.hoejt'); kig(1.4); } } return ned >= 1; }, () => { a.scale = s0; h.a.react('cheer', 1); });
    }));
  }
}
function papirfly(h: Hub, x: number, y: number, i: number) { let t = -i * 0.25; const d = i % 2 ? -1 : 1, c = pick(['#ffffff', '#ffd6e4', '#cfeaff']), n = h.add((g) => { g.scale(d, 1); g.rotate(0.05 + Math.cos(t * 2.4 + i) * 0.22); clay(g, poly(38, 0, -30, -20, -20, 2), c, -20, 4, 1); fill(g, poly(38, 0, -20, 2, -26, 18), dark(c, 0.14)); }, { x, y, z: 2.4, hitW: 80, hitH: 60, bag: true, alpha: 0 }); n.update = (dt) => { t += dt; if (t < 0) return; n.alpha = clamp(Math.min(t * 6, (4.6 - t) * 2)); n.x += d * 200 * dt; n.y += (30 + Math.sin(t * 2.4 + i) * 80) * dt; if (t > 4.6) n.dead = true; }; n.onDown = () => { sfx.whoosh(); t = Math.max(0.2, t - 1.4); n.y -= 60; fx.sparkle(n.x, n.y, '#ffffff', 6, 160); }; }

// ---- Uglen: sover om dagen, er vågen om natten ----
export function ugle(g: G, t: number, vaagen: number, drej = 0, vinge = 0) {
  const c = '#a9744f'; for (const s of [-1, 1]) { g.save(); g.translate(s * 26, -36); g.rotate(s * (0.12 - vinge * 1.7) * -1); clay(g, oval(0, 14, 11, 27), dark(c, 0.14), -14, 42, 3); g.restore(); }
  clay(g, path((p) => { p.moveTo(0, -84); p.bezierCurveTo(44, -84, 38, -20, 28, -4); p.quadraticCurveTo(0, 6, -28, -4); p.bezierCurveTo(-38, -20, -44, -84, 0, -84); }), c, -84, 4, 5); fill(g, oval(0, -24, 19, 23), '#f3d9b4'); for (const [x, y] of [[-8, -34], [8, -34], [0, -24], [-8, -14], [8, -14]]) line(g, 'rgba(140,80,50,.4)', 2.5, (q) => q.arc(x, y, 5, 0.2, Math.PI - 0.2));
  for (const s of [-1, 1]) { clay(g, path((p) => { p.moveTo(s * 12, -80); p.lineTo(s * 34, -98); p.quadraticCurveTo(s * 34, -80, s * 28, -68); p.closePath(); }), c, -98, -68, 2); fill(g, oval(s * 9, 0, 9, 5), '#ffa445'); }
  g.save(); g.translate(Math.sin(drej) * 14, 0); g.scale(Math.max(0.25, Math.abs(Math.cos(drej / 2))), 1); for (const s of [-1, 1]) { fill(g, circle(s * 14, -60, 15.5), '#fff3dc'); if (vaagen > 0.1) { g.save(); g.translate(s * 14, -60); g.scale(1, vaagen); fill(g, circle(0, 0, 12), '#ffb52e'); fill(g, circle(Math.sin(t * 0.7) * 2, 0, 7.5), '#3b2f4a'); fill(g, circle(-3, -4, 2.8), '#fff'); g.restore(); } else line(g, '#7a5a4a', 3, (q) => q.arc(s * 14, -62, 8, 0.25, Math.PI - 0.25)); } clay(g, poly(-6, -54, 6, -54, 0, -40), '#ffa445', -54, -40, 1.5); g.restore();
}
function ugletrae(h: Hub, c: string) {
  let oeje = 0, tur = 0; const st = { d: 0, v: 0 }, x = 0.3 * h.w, y = 0.47 * h.h, k = 1.12 * dyb(0.47); h.optaget.push([0.3, 0.47]);
  const zz = (g: G) => { if (h.nat || oeje > 0) return; for (let i = 0; i < 2; i++) { const p = (h.t * 0.35 + i * 0.5) % 1; g.save(); g.globalAlpha *= Math.sin(p * Math.PI); g.translate(28 + p * 22, -88 - p * 40); const s = 5 + p * 5; line(g, '#fffaf0', 4, (q) => { q.moveTo(-s, -s); q.lineTo(s, -s); q.lineTo(-s, s); q.lineTo(s, s); }); g.restore(); } };
  const t = trae(h, x, y, k, { c, z: Z(y, h.h) }); snehat(h, t, RUND);
  const f = t.draw; t.draw = (g, q) => { f(g, q); fill(g, oval(0, -58, 22, 27), '#5a3f42'); };
  const n: Liv = ting(h, 'ugle', { u: 0.3, v: 0.47, k: 1.12, w: 90, h: 90, hy: -74, z: Z(y, h.h) + 0.01 }, (g) => { g.translate(tur ? Math.sin(tur * TAU) * 170 : 0, -36 - (tur ? Math.sin(tur * Math.PI) * 120 : 0)); g.scale(0.66, 0.66); ugle(g, h.t, h.nat ? 1 : oeje > 0 ? 0.55 : 0, st.d, tur ? 0.5 + Math.sin(h.t * 20) * 0.5 : st.v); zz(g); }, [
    () => svar(() => { sfx.hoot(); void h.tween(st, { d: TAU }, 1.1, ease.inOut).then(() => { st.d = 0; }); }), () => svar(() => { sfx.hoot(); const s = { p: 0 }; void h.tween(s, { p: 1 }, 2.4, ease.inOut).then(() => { tur = 0; }); mere(n, () => { if (s.p > 0 && s.p < 1) tur = s.p; }); }), () => svar(() => { sfx.hoot(); void h.tween(st, { v: 1 }, 0.2).then(() => h.tween(st, { v: 0 }, 0.4)); flok(h, n.x, n.y - 90, 'ildflue', 5, 50); }),
  ]);
  const svar = (vaagen: () => void) => { if (h.nat) { vaagen(); if (!fund(h, 'hub.ugle', n.x, n.y - 80)) { if (!speaking && Math.random() < 0.4) void say('hub.ugle.vaagen'); } } else { oeje = 2.2; sfx.hoot(); t.glad = 1; if (!speaking) void say('hub.ugle.sov'); } }; mere(n, (dt) => { oeje -= dt; });
}

// ---- Hulen med ekko ----
function hulen(h: Hub) {
  h.optaget.push([0.47, 0.49], [0.4, 0.49], [0.54, 0.49]); let oejne = 0, krystal = 0, kald = 0; const n: Liv = ting(h, 'hule', { u: 0.47, v: 0.475, k: 1.08, w: 250, h: 180, hy: -84 }, (g, l) => {
    still(g, 'hule' + (h.dag.sne === 1), 330, 210, 24, (q) => {
      shadow(q, 0, 4, 160, 0.24); const c = '#a7a3bd'; for (const [x, y, r] of [[-96, -46, 56], [98, -50, 58], [-44, -112, 62], [46, -118, 62], [0, -76, 84]]) clay(q, path((p) => { for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + x, R = r * (0.9 + ((i * 37) % 10) / 55); p.lineTo(x + Math.cos(a) * R, Math.min(4, y + Math.sin(a) * R)); } p.closePath(); }), c, y - r, y + r, 8);
      fill(q, box(-140, -26, 280, 30, 14), '#9793b0'); fill(q, path((p) => { p.moveTo(-66, 4); p.bezierCurveTo(-78, -60, -44, -112, 2, -112); p.bezierCurveTo(48, -112, 78, -58, 64, 4); p.closePath(); }), '#7a7698'); fill(q, path((p) => { p.moveTo(-54, 4); p.bezierCurveTo(-64, -54, -36, -98, 2, -98); p.bezierCurveTo(40, -98, 64, -52, 52, 4); p.closePath(); }), '#3d3558');
      for (const [x, y, r] of [[-112, -8, 24], [116, -6, 20], [-60, -164, 22]]) clay(q, circle(x, y, r), '#7fbf86', y - r, y + r, 3); if (h.dag.sne === 1) { hue(q, -46, -150, 46); hue(q, 50, -156, 46); hue(q, -112, -92, 34); hue(q, 116, -96, 34); }
    });
    for (const [i, x, y, a, c] of [[0, -84, 0, -0.3, '#8fe0f0'], [1, -70, 2, 0.1, '#ff9fcf'], [2, 80, 2, -0.1, '#c9a6ff'], [3, 95, 0, 0.35, '#8ff0c0']] as const) { g.save(); g.translate(x, y); g.rotate(a); if (krystal > 0) { g.globalAlpha = 0.5; fill(g, circle(0, -22, 26), c); g.globalAlpha = 1; } clay(g, poly(-9, 0, -11, -26, 0, -44 - (i % 2) * 8, 11, -26, 9, 0), krystal > 0 ? light(c, 0.35) : c, -46, 0, 2); g.restore(); }
    if (oejne > 0 || l.t % 9 > 6) for (const [x, y, s] of oejne > 0 ? [[0, -46, 1.2], [-28, -24, 0.7], [27, -26, 0.8]] : [[4, -40, 1]]) eyes(g, x + Math.sin(l.t * 2) * 3, y, 24 * s, 7 * s, { look: { x: Math.sin(l.t * 1.3), y: 0 }, happy: oejne > 0.6 && oejne < 1.2 }, true);
  }, [() => raab()], undefined);
  // Agnes råber, og ekkoet svarer. Tredje gang er det ikke kun et ekko
  const raab = () => {
    kald++; h.a.react('cheer', 0.8); if (kald % 4 === 2) { krystal = 2.5; [0, 7, 12, 16, 19].forEach((m, i) => bell(700 * 2 ** (m / 12), 0.18, i * 0.13, 1.4)); return; }
    if (kald % 5 === 4) { flok(h, n.x, n.y - 40, 'flagermus', 6, 40); sfx.squeak(); return; }
    if (speaking) { sfx.hoot(); oejne = 1.8; return; } void h.after(say('hub.hallo')).then(() => { sfx.hoot(); oejne = 2; if (kald < 3) return h.after(sigSom('trold', 'hub.hallo')); return h.after(say('hub.hvem')).then(() => { titut(h, n.x, n.y + 2, 'spoegelse', { s: 0.55, z: n.z + 0.01, op: 118, sek: 2.6 }); if (!fund(h, 'hub.ekko', n.x, n.y - 60)) snak('hub.boe'); }); });
  };
  mere(n, (dt) => { oejne -= dt; krystal -= dt; });
}

// ---- Bikuben: bierne har honning til bjørnene ----
function bikuben(h: Hub) {
  h.optaget.push([0.21, 0.79]); let hvor = 0; const st = { d: 0 }, n: Liv = ting(h, 'bikube', { u: 0.215, v: 0.8, k: 0.95, w: 110, h: 130, hy: -56 }, (g, l) => {
    still(g, 'bikube', 150, 130, 14, (q) => { shadow(q, 0, 2, 50, 0.22); clay(q, box(-36, -34, 72, 38, [12, 12, 8, 8]), '#a8744e', -34, 4, 4); fill(q, oval(0, -34, 36, 9), '#dba972'); for (const r of [24, 14]) line(q, 'rgba(120,70,40,.3)', 2, (p) => p.ellipse(0, -34, r, r * 0.25, 0, 0, TAU)); for (const [y, r] of [[-44, 38], [-62, 42], [-80, 36], [-97, 24]]) clay(q, box(-r, y - 12, r * 2, 22, 11), '#ffc64a', y - 12, y + 10, 3); fill(q, circle(0, -58, 10), '#6a4a3a'); if (h.dag.sne === 1) hue(q, 0, -98, 28); });
    if (st.d > 0) { clay(g, path((p) => { p.moveTo(-9, -48); p.lineTo(-7, -44 + st.d * 34); p.quadraticCurveTo(0, -34 + st.d * 38, 7, -44 + st.d * 34); p.lineTo(9, -48); p.closePath(); }), '#ffae1f', -48, -10, 2); } for (let i = 0; i < 2; i++) { g.save(); g.translate(Math.sin(l.t * 1.7 + i * 3) * 58, -76 + Math.cos(l.t * 2.3 + i * 2) * 26); g.scale(0.55 * (Math.cos(l.t * 1.7 + i * 3) < 0 ? -1 : 1), 0.55); biA(g, l.t); g.restore(); }
  }, [
    () => { sfx.buzz(); flok(h, n.x, n.y - 80, 'bi', 4, 30); },
    () => { sfx.buzz(); void h.tween(st, { d: 1 }, 0.7, ease.out).then(() => h.wait(1.6)).then(() => h.tween(st, { d: 0 }, 0.4)); const b = h.marks.get('bjorne')!; void h.wait(0.7).then(() => { b.poke(9); sfx.munch(); fx.hearts(b.x, b.y - 150, 6); snak('hub.honning'); }); },
    // Bierne danser et hjerte, en stjerne eller en ring
    () => { sfx.buzz(); hvor = (hvor + 1) % 3; const cx = n.x, cy = n.y - 190; for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU, [X, Y] = hvor === 0 ? [16 * Math.sin(a) ** 3 * 5, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * 5] : hvor === 1 ? [Math.sin(a) * (i % 2 ? 46 : 92), -Math.cos(a) * (i % 2 ? 46 : 92)] : [Math.sin(a) * 78, -Math.cos(a) * 78], b = h.add((g) => { g.scale(0.9, 0.9); biA(g, h.t + i); }, { x: n.x, y: n.y - 60, z: 2.4, scale: 0.3 }); void h.tween(b, { x: cx + X, y: cy + Y, scale: 1 }, 0.8, ease.back, i * 0.04).then(() => h.wait(1.8)).then(() => h.tween(b, { x: n.x, y: n.y - 60, scale: 0.2 }, 0.6, ease.in)).then(() => { b.dead = true; }); } },
  ]);
}
function biA(g: G, t: number) { g.save(); g.globalAlpha *= 0.75; for (const s of [-1, 1]) { g.save(); g.translate(s * 4, -10); g.rotate(s * 0.5 + Math.sin(t * 50) * 0.3); fill(g, oval(0, -10, 7, 13), '#eaf6ff'); g.restore(); } g.restore(); clay(g, oval(0, 0, 18, 13), PAL.yellow, -13, 13, 2); for (const x of [-9, 1]) fill(g, box(x, -11, 5, 22, 2), '#5a4a63'); fill(g, circle(12, -3, 2.6), '#3b2f4a'); }

// ---- Bålet: tænd, slukt, røgtegn og skumfiduser ----
function baalet(h: Hub) {
  h.optaget.push([0.5, 0.67], [0.56, 0.67]); let taendt = h.maal > 0, figur = 0, fidus = 0; const n: Liv = ting(h, 'baal', { u: 0.505, v: 0.665, k: 1, w: 130, h: 120, hy: -36 }, (g, l) => {
    still(g, 'baal', 190, 60, 26, (q) => { shadow(q, 0, 4, 84, 0.22); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, x = Math.cos(a) * 60, y = 2 + Math.sin(a) * 15; clay(q, oval(x, y, 15, 10), '#b9b4c6', y - 10, y + 10, 2); } for (const [r, x] of [[0.35, -4], [-0.35, 4], [0.05, 0]]) { q.save(); q.translate(x, -12); q.rotate(r); clay(q, box(-42, -9, 84, 17, 8), '#a8744e', -9, 8, 3); clay(q, oval(-40, -1, 6, 8), '#e8bd8a', -9, 7, 1); q.restore(); } });
    if (taendt) { for (const [x, s, o] of [[-16, 1.1, 1], [15, 1.2, 4], [0, 1.75, 0]]) { g.save(); g.translate(x, -18); flame(g, l.t + o, s * (1 + l.glad * 0.3)); g.restore(); } if (Math.random() < 0.06) fx.emit({ x: l.x + rand(20, -20), y: l.y - 60, vy: -120, vx: rand(30, -30), life: 1.1, size: 7, color: '#ffc04a' }); }
    if (fidus > 0) for (const s of [-1, 1]) { g.save(); g.translate(s * 66, -6); g.rotate(s * -0.9); line(g, '#8a5a3b', 4, (q) => { q.moveTo(0, 0); q.lineTo(0, -58); }); const c = fidus > 1.6 ? '#ffffff' : fidus > 0.7 ? '#f3cf9a' : '#c98a4a', p = 1 + (3 - fidus) * 0.12; g.translate(0, -62); g.scale(p, p); clay(g, box(-10, -9, 20, 19, 7), c, -9, 10, 2.5); eyes(g, 0, -1, 8, 1.8, { happy: fidus < 1.2 }); g.restore(); }
  }, [
    () => { taendt = !taendt; if (taendt) { sfx.strike(); sfx.blow(); } else { hiss(5000, { to: 900, dur: 0.6, vol: 0.2 }); fx.puff(n.x, n.y - 40, '#ffffff', 10); } },
    () => { if (!taendt) { taendt = true; sfx.strike(); } figur = (figur + 1) % 3; roeg(h, n.x, n.y - 70, figur); sfx.whoosh(); },
    () => { taendt = true; fidus = 3; sfx.sizzle(); void h.wait(2.9).then(() => { sfx.munch(); fx.hearts(n.x, n.y - 60, 4); snak('hub.fidus'); }); },
  ]);
  const lampe = { x: n.x, y: n.y - 30, r: 0 }; h.lamper.push(lampe); mere(n, (dt) => { fidus -= dt; lampe.r += ((taendt ? 190 : 0.1) - lampe.r) * Math.min(1, dt * 4); });
}
function roeg(h: Hub, x: number, y: number, k: number) { const n = h.add((g) => { g.globalAlpha *= 0.85; if (k === 1) { g.beginPath(); heartPath(g, 38); g.fillStyle = '#ffffff'; g.fill(); } else if (k === 2) { starPath(g, 46, 0.5); g.lineJoin = 'round'; g.lineWidth = 14; g.strokeStyle = g.fillStyle = '#ffffff'; g.stroke(); g.fill(); } else { fill(g, circle(0, 0, 32), '#ffffff'); for (const s of [-1, 1]) fill(g, poly(s * 30, -8, s * 28, -48, s * 6, -28), '#ffffff'); eyes(g, 0, -4, 24, 4); mouth(g, 0, 6, 12, 0); } }, { x, y, z: 2.3, scale: 0.1, hitW: 90, hitH: 90, bag: true }); void h.tween(n, { scale: 1.1, y: y - 150 }, 1.2, ease.out).then(() => h.tween(n, { scale: 1.7, y: y - 250, alpha: 0 }, 1.8, ease.lin)).then(() => { n.dead = true; }); n.onDown = () => { sfx.pop(); fx.puff(n.x, n.y, '#ffffff', 12); n.dead = true; }; }

// ---- Æbletræet og pindsvinet, der samler æbler ----
function aebletraeet(h: Hub, c: string) {
  h.optaget.push([0.665, 0.645], [0.57, 0.72]); const AE: [number, number][] = [[-56, -118], [-20, -166], [34, -178], [60, -116], [6, -122]], moden = AE.map(() => 1), y = 0.645 * h.h; let naeste = 0;
  const t = trae(h, 0.665 * h.w, y, 1, { c, z: Z(y, h.h), id: 'aebletrae' }); snehat(h, t, RUND);
  const f = t.draw; t.draw = (g, q) => { g.save(); f(g, q); g.restore(); AE.forEach(([x, Y], i) => { if (moden[i] < 0.05) return; g.save(); g.translate(x, Y); g.rotate(Math.sin(h.t * 1.4 + i) * 0.1); g.scale(moden[i], moden[i]); aeble(g); g.restore(); }); }; mere(t, (dt) => { for (const i in moden) moden[i] = Math.min(1, moden[i] + dt * 0.12); });
  const glad = t.onDown!; t.onDown = () => { if (t.tryk % 2) { glad(); return; } t.tryk++; t.glad = 1; const i = AE.findIndex((_, k) => moden[(k + naeste) % 5] > 0.7), k = i < 0 ? 0 : (i + naeste) % 5; naeste = k + 1; moden[k] = 0; sfx.slide(false); ned(t.x + AE[k][0] * t.scale, t.y + AE[k][1] * t.scale); };
  const ned = (x: number, y0: number) => { const a = fald(h, x, y0, 0.69 * h.h, aeble, () => { sfx.munch(); snak('hub.aeble'); }); void h.wait(1).then(() => { if (!a.dead) hent(a); }); };
  let ry = husk.aebler, travl = false, kugle = 0, dans = 0, d = 1; const hjem = { x: 0.575 * h.w, y: 0.735 * h.h }, p: Liv = ting(h, 'pindsvin', { u: 0.575, v: 0.735, k: 0.52, w: 170, h: 170, hy: -60 }, (g, l) => {
    if (kugle > 0) { g.translate(0, -48); g.rotate(h.t * 14 * d); clay(g, path((q) => { for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU, r = i % 2 ? 50 : 62; q.lineTo(Math.cos(a) * r, Math.sin(a) * r); } q.closePath(); }), '#8a645e', -60, 60, 5); fill(g, circle(12, 0, 15), '#ffe3c2'); return; }
    if (dans > 0) g.rotate(Math.sin(h.t * 12) * 0.2); g.scale(d, 1); dyret(g, 'hub.pind', 'pindsvin', { t: l.t, walk: travl ? 1 : 0, happy: dans > 0 || l.glad > 0.3, open: dans > 0 ? 0.5 : 0 }, 0.6); for (let i = 0; i < ry; i++) { g.save(); g.translate([-34, 0, -16][i], [-104, -128, -146][i]); g.scale(1.05, 1.05); aeble(g); g.restore(); }
  }, [() => { sfx.squeak(); snak('hub.pind'); fx.hearts(p.x, p.y - 80, 3); }, () => { kugle = 1.4; sfx.slide(); d = -d; void h.tween(p, { x: p.x + d * 90 }, 0.7, ease.inOut).then(() => { d = -d; return h.tween(p, { x: hjem.x }, 0.7, ease.inOut); }); }, () => { sfx.squeak(); dans = 1.4; }]);
  mere(p, (dt) => { kugle -= dt; dans -= dt; p.z = Z(p.y, h.h); });
  const hent = async (a: Node) => {
    if (travl) return; travl = true; d = a.x > p.x ? 1 : -1; sfx.squeak(); await h.tween(p, { x: a.x - d * 24, y: a.y + 8 }, clamp(Math.abs(a.x - p.x) / 190, 0.4, 1.4), ease.inOut); if (!a.dead) { a.dead = true; sfx.pop(); if (ry >= 3) ry = 0; ry++; husk.aebler = ry; }
    d = -d; await h.tween(p, { x: hjem.x, y: hjem.y }, 0.9, ease.inOut); travl = false; d = 1; if (ry === 3) { dans = 2.6; sfx.yes(); fx.hearts(p.x, p.y - 90, 7); if (!fund(h, 'hub.pindsvin', p.x, p.y - 80)) snak('hub.mums'); }
  };
}
export const aeble = (g: G) => { clay(g, circle(0, 0, 17), PAL.red, -17, 17, 3); line(g, '#8a5a3b', 4, (q) => { q.moveTo(0, -14); q.lineTo(3, -23); }); fill(g, oval(10, -20, 8, 4, -0.4), '#5fc36a'); gloss(g, -6, -7, 5, 3); };

// ---- Tre svampe: hop på dem alle tre hurtigt, så kommer feen ----
function svampene(h: Hub) {
  const slaaet = [-9, -9, -9]; ([[0.054, 0.9, 0.95, PAL.red], [0.13, 0.965, 1.08, PAL.orange], [0.202, 0.9, 0.85, PAL.purple]] as const).forEach(([u, v, k, c], i) => {
    h.optaget.push([u, v]); const n: Liv = ting(h, 'svamp', { u, v, k, w: 98, h: 120, hy: -50 }, (g, l) => { still(g, 'svamp' + i, 140, 120, 14, (q) => { shadow(q, 0, 2, 46, 0.22); clay(q, box(-17, -52, 34, 54, 11), '#fff6e6', -52, 2, 3); clay(q, path((p) => { p.moveTo(-58, -42); p.bezierCurveTo(-52, -118, 52, -118, 58, -42); p.quadraticCurveTo(0, -26, -58, -42); }), c, -100, -34, 6); for (const [a, b, r] of [[-26, -64, 9], [5, -82, 10], [30, -58, 8]]) fill(q, circle(a, b, r), 'rgba(255,250,240,.92)'); if (h.dag.sne === 1) hue(q, 0, -84, 34); }); eyes(g, 0, -26, 16, 3.4, { happy: l.glad > 0.2, blink: (l.t + i) % 4 < 0.14 ? 1 : 0 }); mouth(g, 0, -17, 9, l.glad * 0.8); }, [() => hop(0), () => hop(1), () => hop(2)]);
    const hop = (m: number) => {
      n.poke(15); sfx.boing(); sfx.count(1 + i * 2); slaaet[i] = h.t; if (m === 0) fx.puff(n.x, n.y - 90 * k, '#fff0c8', 6); else if (m === 1) springer(h, n.x, n.y - 80 * k); else flok(h, n.x, n.y - 80, 'node', 2, 14);
      if (slaaet.every((t) => h.t - t < 6)) { slaaet.fill(-9); fe(h, 0.128 * h.w, 0.8 * h.h); }
    };
  });
}
function springer(h: Hub, x: number, y: number) { let vy = -640, vx = rand(120, -120); const n = h.add((g) => { g.translate(0, 80); dyret(g, 'hub.hop', 'froe', { t: h.t, happy: true, open: 0.8, air: true }, 0.4); }, { x, y, z: 2.4, scale: 0.36 }), y1 = y + 100; sfx.quack(); n.update = (dt) => { vy += 1200 * dt; n.x += vx * dt; n.y += vy * dt; if (vy > 0 && n.y > y1) { n.dead = true; fx.puff(n.x, n.y, '#dff3c0', 6); } }; }
export function fe(h: Hub, x: number, y: number) {
  const n = h.add((g) => { g.translate(0, 130); folk(g, 'blomsterfe', { t: h.t, happy: true, open: 0.4, air: true }); }, { x, y, z: 2.5, scale: 0 }); sfx.magic(); void h.tween(n, { scale: 0.62, y: y - 120 }, 0.8, ease.back).then(() => { if (!fund(h, 'hub.fe', n.x, n.y)) snak('hub.ih'); return h.wait(2.6); }).then(() => h.tween(n, { y: -160, x: x + 160 }, 1.2, ease.in)).then(() => { n.dead = true; });
  n.update = () => { if (Math.random() < 0.6) fx.emit({ x: n.x + rand(60, -60), y: n.y + rand(60, -40), vy: 60, life: 1.1, size: 11, color: pick(['#ff8fba', '#ffd75e', '#b9f0a0']), kind: 'star' }); };
}
