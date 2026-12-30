/** Bjørnenes hytte: baggrunden og alt det, der kan åbnes, rystes, væltes og vækkes. */
import type { G, Scene } from '../engine/scene';
import * as L from '../liv';
import { fx, heartPath } from '../engine/particles';
import { sfx, tone, hiss } from '../engine/audio';
import { PAL, box, circle, clay, eyes, fill, gloss, line, mouth, oval, path, poly, shadow, sprite } from '../art/kit';
import { flame } from '../art/things';
import type { DyrId } from '../art/dyr';
import { fund } from '../hemmeligheder';
import { har } from '../gaver';
import { TAU, clamp, dark, ease, light, pick, rand } from '../engine/util';

const TRAE = '#b9784a', VAEG = '#a6d5c7';
export function hytte(g: G, w: number, h: number, fy: number) {
  // Malede bjælkevægge: grønblå, så de brune bjørne står tydeligt frem
  const gr = g.createLinearGradient(0, 0, 0, fy); gr.addColorStop(0, dark(VAEG, 0.12)); gr.addColorStop(1, light(VAEG, 0.12)); g.fillStyle = gr; g.fillRect(0, 0, w, fy + 2);
  for (let y = 56, k = 0; y < fy; y += 52, k++) { line(g, 'rgba(46,90,90,.16)', 7, (q) => { q.moveTo(-10, y); q.bezierCurveTo(w * 0.3, y + 5, w * 0.6, y - 5, w + 10, y + 2); }); line(g, 'rgba(255,255,255,.34)', 4, (q) => { q.moveTo(-10, y + 8); q.bezierCurveTo(w * 0.3, y + 13, w * 0.6, y + 3, w + 10, y + 10); }); for (let x = 60 + (k % 3) * 130; x < w; x += 390) { line(g, 'rgba(46,90,90,.13)', 3.5, (q) => { q.ellipse(x, y - 24, 15, 8, 0, 0, TAU); }); fill(g, oval(x, y - 24, 6, 3), 'rgba(46,90,90,.16)'); } }
  // Gulv af brede planker
  const f = g.createLinearGradient(0, fy, 0, h); f.addColorStop(0, '#eab986'); f.addColorStop(1, '#cf9159'); g.fillStyle = f; g.fillRect(0, fy, w, h - fy);
  for (let i = 0; i < 7; i++) { const y = fy + (h - fy) * (i / 7) ** 1.25 + 6; line(g, 'rgba(120,70,40,.2)', 3 + i * 0.5, (q) => { q.moveTo(0, y); q.lineTo(w, y); }); for (let x = ((i * 211) % 260) - 40; x < w; x += 330) line(g, 'rgba(120,70,40,.18)', 3, (q) => { q.moveTo(x, y); q.lineTo(x - 10, y + (h - fy) / 7); }); }
  clay(g, box(-20, fy - 14, w + 40, 20, 5), light(TRAE, 0.25), fy - 14, fy + 6, 3);
  // Det store kludetæppe, bjørnene står på
  const X = w * 0.57, Y = h - 168; for (const [r, c] of [[1, '#ef7f86'], [0.86, '#fff0dc'], [0.74, '#f6a35e'], [0.6, '#fff0dc'], [0.48, '#7fc6b4'], [0.32, '#fff0dc'], [0.2, '#ef7f86']] as const) fill(g, oval(X, Y, w * 0.41 * r, 100 * r), c);
  g.save(); g.globalAlpha = 0.18; g.lineWidth = 3; g.setLineDash([9, 9]); g.strokeStyle = '#7a4a3a'; for (const r of [0.93, 0.8, 0.67, 0.54, 0.4]) { g.beginPath(); g.ellipse(X, Y, w * 0.41 * r, 100 * r, 0, 0, TAU); g.stroke(); } g.restore();
  // Loftsbjælken
  clay(g, box(-20, -14, w + 40, 34, 8), TRAE, -14, 20, 5); for (let x = 50; x < w; x += 190) { fill(g, circle(x, 6, 3.5), 'rgba(70,40,30,.4)'); }
}
/** Lappetæppet forrest, hvor tingene ligger. */
export function lappe(g: G, w: number, h: number) {
  shadow(g, 0, h / 2, w * 0.52, 0.2); const p = box(-w / 2, -h / 2, w, h, 30), C = ['#f7d08a', '#f29a9a', '#9fd0ea', '#bfe0a4', '#d5b8f0', '#ffd9b8']; clay(g, p, C[0], -h / 2, h / 2, 7); g.save(); g.clip(p); const n = Math.round(w / 118), b = w / n, r = h / 2;
  for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) { const c = C[(i * 2 + k * 3) % 6], x = -w / 2 + i * b, y = -h / 2 + k * r; g.globalAlpha = 0.85; fill(g, box(x, y, b, r, 0), light(c, 0.3)); g.globalAlpha = 0.35; if ((i + k) % 3 === 0) for (let j = 0; j < 6; j++) fill(g, circle(x + b * (0.2 + (j % 3) * 0.3), y + r * (0.3 + (j > 2 ? 0.42 : 0)), 5), '#ffffff'); else if ((i + k) % 3 === 1) for (let j = 0; j < 4; j++) fill(g, box(x + 10 + j * (b / 4), y, 9, r, 0), '#ffffff'); g.globalAlpha = 0.7; g.setLineDash([8, 7]); line(g, '#fffaf0', 3, (q) => q.rect(x + 5, y + 5, b - 10, r - 10)); g.setLineDash([]); }
  g.globalAlpha = 1; g.restore(); g.lineWidth = 5; g.strokeStyle = 'rgba(255,250,240,.9)'; g.stroke(box(-w / 2 + 4, -h / 2 + 4, w - 8, h - 8, 26));
}

export interface Hytte { /** Slukker lyset i et par sekunder (gemmelegen). */ moerke: { v: number } }
export function hyttens(s: Scene, fy: number): Hytte {
  const { w } = s, moerke = { v: 0 };
  L.vindue(s, w * 0.404, 206, 0.74); L.ur(s, w * 0.752, 178, 0.74); L.musehul(s, w * 0.688, fy + 5, 0.86);
  doer(s, w * 0.262, fy + 8); pejs(s, w * 0.568, fy + 12); gyngestol(s, w * 0.772, fy + 40); skab(s, w - 84, fy + 14); lem(s, w * 0.404, (290 + fy) / 2 - 14); edderkop(s, w * 0.482); lampe(s, w * 0.662, moerke);
  if (har('bjorne.papegoeje')) papegoeje(s, w * 0.836, 58); if (har('bjorne.tromme')) tromme(s, w * 0.205, fy + 42);
  return { moerke };
}

// ---- Døren: nogen banker på. Der står altid en ny.
function doer(s: Scene, x: number, y: number) {
  const st = { v: 0 }; let id: DyrId = 'rensdyr', k = 0; const F: DyrId[] = ['rensdyr', 'isbjoern', 'pingvin', 'pindsvin', 'spoegelse', 'faar'];
  L.liv(s, 'doer', (g, l) => {
    sprite(g, 'bjorne-karm', 170, 260, (q) => { q.translate(0, 118); clay(q, path((p) => { p.moveTo(-68, 0); p.lineTo(-68, -140); p.bezierCurveTo(-68, -222, 68, -222, 68, -140); p.lineTo(68, 0); p.closePath(); }), TRAE, -204, 0, 6); });
    g.save(); g.translate(0, 118); const hul = path((p) => { p.moveTo(-54, 0); p.lineTo(-54, -138); p.bezierCurveTo(-54, -204, 54, -204, 54, -138); p.lineTo(54, 0); p.closePath(); });
    if (st.v > 0.01) { fill(g, hul, '#8fd6f5'); g.save(); g.clip(hul); fill(g, oval(0, 10, 120, 50), '#eaf4ff'); for (let i = 0; i < 9; i++) fill(g, circle(((i * 37 + l.t * 12) % 120) - 60, ((i * 53 + l.t * 40) % 190) - 180, 3.4), '#ffffff'); g.translate(0, 2); g.scale(0.66, 0.66); L.dyret(g, 'bjorne-doer' + id, id, { t: l.t, happy: l.glad > 0.2, open: 0.4 }, 0.5); g.restore(); }
    // Fløjen svinger om venstre kant
    g.save(); g.translate(-54, 0); g.transform(1 - st.v * 0.86, -st.v * 0.09, 0, 1, 0, 0); g.translate(54, 0); g.translate(0, -98); sprite(g, 'bjorne-doer', 150, 230, (q) => { q.translate(0, 98); clay(q, hul, '#ef8a6a', -186, 0, 6); for (const a of [-20, 18]) line(q, 'rgba(120,40,40,.2)', 4, (c) => { c.moveTo(a, -176); c.lineTo(a, -4); }); fill(q, path((p) => heartPath(p, 19)), 'rgba(0,0,0,0)'); q.save(); q.translate(0, -126); clay(q, path((p) => heartPath(p, 22)), '#9fdcf6', -20, 20, 3); q.restore(); clay(q, circle(36, -66, 8), PAL.yellow, -74, -58, 2); }, 1); g.restore(); g.restore();
  }, { x, y: y - 118, z: 0.5, w: 130, h: 215, hy: 14 }, [0, 1, 2].map((v): L.Svar => (_, q) => aabn(q, v)));
  const aabn = (q: Scene, v: number) => {
    if (st.v > 0.1) { void q.tween(st, { v: 0 }, 0.3, ease.in).then(() => sfx.snap()); return; } for (const a of [0, 0.16, 0.32]) hiss(420, { dur: 0.05, vol: 0.5, at: a, q: 3 }); id = F[k++ % F.length];
    void q.wait(0.5).then(() => { sfx.creak(); return q.tween(st, { v: 1 }, 0.4, ease.back); }).then(() => { if (v === 1) L.flok(q, x, y - 90, 'blad', 6, 30); else fx.hearts(x, y - 150, 3); sfx.giggle(); return q.wait(2.6); }).then(() => (st.v > 0.5 ? q.tween(st, { v: 0 }, 0.35, ease.in).then(() => sfx.snap()) : undefined));
  };
}
// ---- Pejsen og kedlen: ilden bliver blå, popper skumfiduser og sender sod op; kedlen fløjter, og dampen bliver til noget.
function pejs(s: Scene, x: number, y: number) {
  let farve = 0, stor = 0, mad = 0, damp = 0, form = 0, fugl = 0; const FL = ['', '#7fd0ff', '#b58cff', '#7fe39a'];
  const ild = L.liv(s, 'pejs', (g, l) => {
    sprite(g, 'bjorne-pejs', 300, 300, (q) => {
      q.translate(0, 130); shadow(q, 0, 0, 132, 0.25); clay(q, box(-64, -262, 128, 120, 4), '#d9cfd8', -262, -142, 5); clay(q, box(-108, -196, 216, 196, [20, 20, 6, 6]), '#cfc4d0', -196, 0, 8);
      for (const [a, b, r] of [[-84, -168, 20], [-88, -118, 18], [-86, -70, 21], [-88, -24, 17], [86, -168, 19], [88, -118, 21], [86, -68, 18], [88, -24, 19], [-44, -172, 17], [-2, -176, 20], [42, -172, 18], [-30, -230, 17], [20, -222, 19]]) clay(q, oval(a, b, r, r * 0.78, (a + b) * 0.1), ['#b9adc0', '#e4dbe4', '#c4b8ca'][Math.abs(a + b) % 3], b - r, b + r, 3);
      fill(q, path((p) => { p.moveTo(-66, 0); p.lineTo(-66, -92); p.bezierCurveTo(-60, -152, 60, -152, 66, -92); p.lineTo(66, 0); p.closePath(); }), '#4a3040'); clay(q, box(-126, -212, 252, 24, 9), TRAE, -212, -188, 4);
    });
    g.translate(0, 130); const gl = g.createRadialGradient(0, -30, 4, 0, -30, 120); gl.addColorStop(0, farve ? 'rgba(160,190,255,.55)' : 'rgba(255,170,80,.6)'); gl.addColorStop(1, 'rgba(255,170,80,0)'); g.fillStyle = gl; g.fillRect(-120, -150, 240, 160);
    for (const [a, r] of [[-26, 0.25], [24, -0.2], [0, 0.05]]) { g.save(); g.translate(a, -10); g.rotate(r); clay(g, box(-34, -9, 68, 17, 8), '#9a6240', -9, 8, 3); fill(g, circle(34, 0, 7), '#e8b884'); g.restore(); }
    const k = 1.15 + stor * 0.9; for (const [a, m, f] of [[-24, 0.9, 0], [22, 0.85, 2], [0, 1.25, 4]]) { g.save(); g.translate(a, -16); if (farve) { g.globalAlpha *= 0.95; g.scale(m * k, m * k); fill(g, path((p) => { const w0 = Math.sin(l.t * 13 + f) * 4; p.moveTo(0, 6); p.bezierCurveTo(-19, 0, -13, -22, w0, -42); p.bezierCurveTo(13, -22, 19, 0, 0, 6); }), FL[farve]); fill(g, oval(0, -4, 6, 10), '#ffffff'); } else flame(g, l.t + f, m * k); g.restore(); }
    if (l.glad > 0.2) { eyes(g, 0, -40, 18, 4, { happy: true }); mouth(g, 0, -32, 10, 0.6); }
    if (mad > 0) { line(g, '#a9714b', 5, (q) => { q.moveTo(110, -34); q.lineTo(18, -44); }); clay(g, box(4, -56, 26, 24, 8), light('#e8b070', clamp(mad / 3)), -56, -32, 3); }
  }, { x, y: y - 130, z: 0.52, w: 190, h: 100, hy: 84 }, [
    () => { stor = 1; sfx.whoosh(); for (let i = 0; i < 12; i++) fx.emit({ x: x + rand(30, -30), y: y - 40, vx: rand(60, -60), vy: rand(-160, -320), life: rand(1.2, 0.6), size: rand(9, 4), color: '#ffc04a', drag: 0.5 }); }, () => { farve = (farve % 3) + 1; sfx.magic(); void s.wait(4).then(() => { farve = 0; }); }, () => { mad = 3; sfx.sizzle(); void s.wait(2.6).then(() => { sfx.munch(); fx.hearts(x, y - 80, 3); }); },
    (_, q) => { sfx.blow(); for (let i = 0; i < 9; i++) fx.emit({ x: x + rand(40, -40), y: y - 60, vx: rand(70, -70), vy: rand(-40, -160), life: 1.3, size: rand(34, 18), color: '#6b6070', kind: 'smoke', drag: 0.3 }); fugl = 1; void q.wait(0.4).then(() => L.flok(q, x, y - 90, dagfugl(), 3, 20)); },
  ]);
  const up = ild.update!; ild.update = (dt) => { up(dt); stor = Math.max(0, stor - dt * 0.9); mad -= dt; if (Math.random() < dt * 2) fx.emit({ x: x + rand(24, -24), y: y - 50, vy: rand(-60, -120), life: 0.8, size: 5, color: '#ffc04a', drag: 0.6 }); }; void fugl;
  const kedel = L.liv(s, 'kedel', (g, l) => {
    const r = damp > 0 ? Math.sin(l.t * 40) * 0.05 : Math.sin(l.t * 1.6) * 0.03; line(g, '#5a4a63', 5, (q) => { q.moveTo(0, -78); q.lineTo(0, -36); }); g.rotate(r + l.glad * 0.1); g.lineWidth = 6; g.strokeStyle = '#5a4a63'; g.beginPath(); g.arc(0, -8, 27, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
    clay(g, path((p) => { p.moveTo(22, -2); p.quadraticCurveTo(42, -6, 44, -22); p.lineTo(52, -18); p.quadraticCurveTo(48, 10, 24, 16); p.closePath(); }), '#4aa8b8', -22, 16, 2); clay(g, oval(0, 4, 32, 25), '#5fc4d2', -21, 29, 5); g.save(); g.translate(0, -19 - (damp > 0 ? Math.abs(Math.sin(l.t * 22)) * 9 : 0)); clay(g, oval(0, 0, 17, 6), '#4aa8b8', -6, 6, 2); clay(g, circle(0, -8, 5), PAL.yellow, -13, -3, 1); g.restore(); gloss(g, -13, -4, 6, 9, 0.4);
    eyes(g, 0, 3, 18, 3.6, { happy: l.glad > 0 }); mouth(g, 0, 10, 9, damp > 0 ? 0.8 : 0);
  }, { x, y: y - 96, s: 0.92, z: 0.56, w: 96, h: 82, hy: -6 }, [0, 1, 2].map((f): L.Svar => (_, q) => { form = f; damp = 1.8; tone(900, { to: 2100, dur: 1.4, vol: 0.09, attack: 0.3 }); hiss(3400, { to: 6200, dur: 1.4, vol: 0.1 }); void q.wait(1).then(() => sky(q)); }));
  const uk = kedel.update!; kedel.update = (dt) => { uk(dt); damp -= dt; if (damp > 0 && Math.random() < 0.5) fx.emit({ x: x + 46, y: y - 118, vx: rand(50, 10), vy: rand(-70, -130), life: 1, size: rand(20, 9), color: '#ffffff', kind: 'smoke', drag: 0.4 }); };
  /** Dampen samler sig til et hjerte, en lille regnsky eller en fisk. */
  const sky = (q: Scene) => { let t = 0; const F = form, n = q.add((g) => { g.globalAlpha *= 0.85; if (F === 0) { g.beginPath(); heartPath(g, 34); g.fillStyle = '#ffffff'; g.fill(); } else { for (const [a, b, r] of [[-24, 4, 18], [0, -8, 25], [26, 2, 20], [2, 10, 22]]) fill(g, circle(a, b, r), '#ffffff'); if (F === 2) { fill(g, poly(38, 2, 66, -18, 62, 22), '#ffffff'); } } eyes(g, F === 2 ? -10 : 0, -2, 20, 4, { happy: true }); }, { x: x + 80, y: y - 160, z: 2.3, scale: 0, hitW: 90, hitH: 70, bag: true }); void q.tween(n, { scale: 1 }, 0.6, ease.back); n.onDown = () => { sfx.pop(); fx.puff(n.x, n.y, '#ffffff', 10); n.dead = true; }; n.update = (dt) => { t += dt; n.y -= dt * 16; n.x += Math.sin(t * 2) * dt * 22; if (F === 1 && Math.random() < 0.35) fx.emit({ x: n.x + rand(24, -24), y: n.y + 24, vy: 240, g: 300, life: 0.7, kind: 'drop', size: 11, color: '#6cc4ef', drag: 1 }); if (t > 4) n.alpha -= dt; if (n.alpha <= 0) n.dead = true; }; };
}
const dagfugl = () => pick(['fugl', 'flagermus'] as const);
// ---- Gyngestolen: garnnøglet ruller over gulvet, og killingen løber efter det.
function gyngestol(s: Scene, x: number, y: number) {
  let sv = 0, v = 0, rul = false; const G2 = '#ff8fba', noegle = (g: G) => { clay(g, circle(0, 0, 19), G2, -19, 19, 4); for (const a of [0.2, 0.9, 1.7]) line(g, dark(G2, 0.12), 3, (q) => q.ellipse(0, 0, 17, 8, a, 0, TAU)); };
  const n = L.liv(s, 'gyngestol', (g) => {
    shadow(g, 0, 2, 66, 0.2); g.save(); g.rotate(v); g.translate(0, -92); sprite(g, 'bjorne-stol', 170, 210, (q) => { q.translate(0, 92); line(q, dark(TRAE, 0.08), 11, (c) => { c.moveTo(-70, -14); c.quadraticCurveTo(0, 14, 70, -14); }); for (const [a, b] of [[-40, -44], [42, 40]]) line(q, TRAE, 11, (c) => { c.moveTo(a, -6); c.lineTo(b, -62); }); clay(q, box(-52, -74, 104, 18, 8), light(TRAE, 0.12), -74, -56, 4); for (const a of [-44, -22, 0, 22, 44]) line(q, light(TRAE, 0.05), a % 44 ? 7 : 10, (c) => { c.moveTo(a, -72); c.lineTo(a * 1.12, -158); }); clay(q, path((p) => { p.moveTo(-60, -150); p.quadraticCurveTo(0, -196, 60, -150); p.lineTo(56, -132); p.quadraticCurveTo(0, -170, -56, -132); p.closePath(); }), light(TRAE, 0.12), -180, -132, 4); clay(q, box(-44, -92, 88, 22, 11), '#7fc6ee', -92, -70, 4); clay(q, path((p) => { p.moveTo(-48, -152); p.quadraticCurveTo(0, -184, 30, -168); p.lineTo(24, -100); p.lineTo(8, -112); p.lineTo(-8, -98); p.lineTo(-24, -112); p.lineTo(-44, -100); p.closePath(); }), '#c9a4ef', -176, -98, 4); }); g.restore();
    if (!rul) { g.save(); g.translate(66, -14); noegle(g); g.restore(); }
  }, { x, y, s: 0.86, z: 0.8, w: 130, h: 180, hy: -78 }, [
    (l, q) => { sv = 1; sfx.creak(); void q.wait(0.6).then(() => sfx.creak()); l.on = 1; }, (_, q) => ruller(q, false), (_, q) => ruller(q, true), (_, q) => { sv = 0.8; sfx.meow(); L.titut(q, x, y - 60, 'killing', { s: 0.42, z: 0.75, op: 84 }); },
  ]);
  const up = n.update!; n.update = (dt) => { up(dt); sv = Math.max(0, sv - dt * 0.25); v = Math.sin(n.t * 3.6) * (0.03 + sv * 0.2); };
  const ruller = (q: Scene, kat: boolean) => {
    if (rul) return; rul = true; sv = 0.6; sfx.slide(false); const x0 = x + 56, X1 = 250, m = q.add((g) => { line(g, G2, 4, (c) => { c.moveTo(x0 - m.x, 6); for (let d = x0 - m.x; d > 0; d -= 18) c.lineTo(d, 8 + Math.sin(d * 0.07) * 7); c.lineTo(0, 14); }); g.rotate(-m.x * 0.05); noegle(g); }, { x: x0, y: y - 2, z: 2.4, hitW: 80, hitH: 80, bag: true }); m.onDown = () => { sfx.boing(); void q.tween(m, { y: y - 60 }, 0.2, ease.out).then(() => q.tween(m, { y: y - 2 }, 0.3, ease.bounce)); };
    void q.tween(m, { x: X1 }, 2.4, ease.out).then(() => q.wait(kat ? 1.2 : 1)).then(() => q.tween(m, { x: x0 }, 0.9, ease.in)).then(() => { m.dead = true; rul = false; });
    if (kat) { const k = q.add((g) => { g.scale(-0.5, 0.5); L.dyret(g, 'bjorne-kis', 'killing', { t: q.t, walk: 1, happy: true }, 0.5); }, { x: q.w + 60, y: y + 22, z: 2.5 }); sfx.meow(); void q.tween(k, { x: X1 + 46 }, 2.9, ease.inOut).then(() => { sfx.purr(); fx.hearts(k.x, k.y - 80, 4); return q.wait(1); }).then(() => q.tween(k, { x: -80 }, 1.4, ease.in)).then(() => { k.dead = true; }); }
  };
}
// ---- Skabet og honningkrukken ovenpå: krukken vipper længere og længere ud.
function skab(s: Scene, x: number, y: number) {
  const st = { v: 0 }; let ind = 0; const hylde = (g: G, t: number, glad: number) => {
    if (ind === 0) for (const [a, b, c] of [[-28, -130, '#e2504e'], [6, -130, '#9b6bdf'], [34, -130, '#ffb52e'], [-24, -66, '#4fbf63'], [20, -66, '#ff8fba']] as const) { clay(g, box(a - 13, b - 32, 26, 32, 7), c, b - 32, b, 3); clay(g, box(a - 14, b - 40, 28, 10, 4), '#fffaf0', b - 40, b - 30, 1); }
    else { g.save(); g.translate(0, -8); g.scale(0.56, 0.56); const id = (['raev', 'sneugle', 'robot'] as DyrId[])[ind - 1]; L.dyret(g, 'bjorne-skab' + id, id, { t, asleep: ind === 1 && glad < 0.1, happy: glad > 0, open: glad * 0.6 }, 0.5); g.restore(); }
  };
  L.liv(s, 'skab', (g, l) => {
    sprite(g, 'bjorne-skab', 200, 290, (q) => { q.translate(0, 120); shadow(q, 0, 0, 86, 0.22); clay(q, box(-74, -224, 148, 224, 14), '#f6c667', -224, 0, 7); fill(q, box(-60, -196, 120, 180, 8), '#8a5a3b'); for (const b of [-130, -66]) clay(q, box(-60, b, 120, 8, 2), '#c98a55', b, b + 8, 1); clay(q, box(-82, -238, 164, 24, 10), '#e8a94a', -238, -214, 4); }); g.translate(0, 120); if (st.v > 0.02) { g.save(); g.beginPath(); g.rect(-60, -196, 120, 180); g.clip(); hylde(g, l.t, l.glad); g.restore(); }
    for (const d of [-1, 1]) { g.save(); g.translate(d * 62, 0); g.transform(1 - st.v * 1.32, d * st.v * 0.12, 0, 1, 0, 0); g.translate(0, -105); sprite(g, 'bjorne-laage' + d, 80, 210, (q) => { q.translate(0, 105); q.translate(-d * 31, 0); clay(q, box(-31, -199, 62, 186, 7), '#ffd98a', -199, -13, 4); q.lineWidth = 4; q.strokeStyle = '#e8a94a'; q.stroke(box(-21, -188, 42, 74, 6)); q.stroke(box(-21, -104, 42, 80, 6)); q.save(); q.translate(0, -152); q.beginPath(); heartPath(q, 10); q.fillStyle = '#ef7f86'; q.fill(); q.restore(); clay(q, circle(-d * 22, -108, 6), '#c96a3a', -114, -102, 1.5); }); g.restore(); }
  }, { x, y: y - 120, z: 0.6, w: 150, h: 200, hy: 20 }, [0, 1, 2, 3].map((): L.Svar => (_, q) => { if (st.v > 0.5) { if (ind) (ind === 2 ? sfx.hoot : ind === 3 ? sfx.zap : sfx.giggle)(); else L.fald(q, x - 30, y - 150, y + 60, (g) => { clay(g, box(-13, -32, 26, 32, 7), PAL.red, -32, 0, 3); clay(g, box(-14, -40, 28, 10, 4), '#fffaf0', -40, -30, 1); }, sfx.munch); return; } ind = (ind + 1) % 4; sfx.creak(); void q.tween(st, { v: 1 }, 0.35, ease.back).then(() => { if (ind === 0) L.flok(q, x, y - 120, 'sommerfugl', 2, 20); return q.wait(3); }).then(() => q.tween(st, { v: 0 }, 0.3, ease.in)).then(() => sfx.snap()); }));
  // Honningen
  let tip = 0; const hs = { r: 0, flyd: 0 }; const n = L.liv(s, 'honning', (g, l) => {
    if (hs.flyd > 0.01) { g.save(); g.translate(-34, 0); clay(g, path((p) => { const H = hs.flyd * 170; p.moveTo(-14, -8); p.lineTo(16, -8); p.quadraticCurveTo(18, H * 0.5, 12, H); p.quadraticCurveTo(0, H + 22, -10, H); p.quadraticCurveTo(-20, H * 0.5, -14, -8); }), '#ffb52e', -8, 180, 4); gloss(g, -4, 40 * hs.flyd, 3.5, 24 * hs.flyd, 0, 0.6); g.restore(); }
    g.translate(-20, 0); g.rotate(hs.r + Math.sin(l.t * 24) * 0.05 * l.glad); g.translate(20, -52); sprite(g, 'bjorne-honning', 120, 130, (q) => { q.translate(0, 52); clay(q, path((p) => { p.moveTo(-30, -66); p.bezierCurveTo(-58, -44, -44, 0, -26, 0); p.lineTo(26, 0); p.bezierCurveTo(44, 0, 58, -44, 30, -66); p.closePath(); }), '#c96a3a', -66, 0, 6); clay(q, box(-34, -78, 68, 16, 7), '#e08a50', -78, -62, 3); fill(q, oval(0, -77, 27, 5), '#ffb52e'); clay(q, path((p) => { p.moveTo(-26, -76); p.quadraticCurveTo(-24, -44, -14, -46); p.quadraticCurveTo(-6, -50, -4, -70); p.quadraticCurveTo(4, -52, 12, -62); p.lineTo(24, -76); p.closePath(); }), '#ffb52e', -76, -44, 3); fill(q, oval(4, -28, 22, 14), '#fff3d6'); q.save(); q.translate(4, -28); q.scale(0.62, 0.62); L.bi(q, 1); q.restore(); });
  }, { x: x + 4, y: y - 236, s: 0.95, z: 0.62, w: 100, h: 96, hy: -40 }, [0, 1, 2].map((v): L.Svar => (_, q) => skub(q, v)));
  const skub = (q: Scene, v: number) => {
    if (hs.flyd > 0) { L.flok(q, x, y - 280, 'bi', 2, 30); return; } if (v === 1) L.flok(q, x, y - 280, 'bi', 3, 30); else sfx.plop(); tip++; void q.tween(hs, { r: -0.13 * tip }, 0.3, ease.back);
    if (tip >= 5) { tip = 0; sfx.slide(false); void q.tween(hs, { r: -1.5 }, 0.35, ease.bounce); void q.tween(hs, { flyd: 1 }, 1.6, ease.out).then(() => { fund(q, 'bjorne.honning', x, y - 250); L.flok(q, x, y - 230, 'bi', 6, 50); return q.wait(5); }).then(() => { void q.tween(hs, { flyd: 0 }, 0.8); return q.tween(hs, { r: 0 }, 0.5, ease.back); }); }
  };
  void n;
}
// ---- Den runde lem i væggen: bag den bor et helt orkester.
export function lemmen(g: G, v: number, hvem: DyrId[], t: number) {
  clay(g, circle(0, 0, 60), TRAE, -60, 60, 5); const hul = circle(0, 0, 49); fill(g, hul, '#4a3040');
  if (v > 0.02) { g.save(); g.clip(path((p) => { p.arc(0, 0, 49, 0, Math.PI); p.lineTo(-90, -130); p.lineTo(90, -130); p.closePath(); })); hvem.forEach((id, i) => { g.save(); g.translate((i - (hvem.length - 1) / 2) * 33, 128 - v * 84 + (i % 2 ? 0 : 6) + Math.sin(t * 9 + i * 2) * 4); g.scale(0.36, 0.36); L.dyret(g, 'bjorne-lem' + id, id, { t: t + i, happy: true, open: Math.abs(Math.sin(t * 6 + i)) }, 0.5); g.restore(); }); g.restore(); }
  g.save(); g.translate(-50, 0); g.transform(1 - v * 1.5, -v * 0.1, 0, 1, 0, 0); g.translate(50, 0); sprite(g, 'bjorne-lem', 116, 116, (q) => { clay(q, circle(0, 0, 51), '#f6a35e', -51, 51, 5); for (const d of [-18, 18]) line(q, 'rgba(120,60,30,.22)', 4, (c) => { c.moveTo(d, -44); c.lineTo(d, 44); }); q.save(); q.beginPath(); heartPath(q, 14); q.fillStyle = '#fff0dc'; q.fill(); q.restore(); clay(q, circle(32, 4, 6), PAL.yellow, -2, 10, 1.5); }); g.restore();
}
function lem(s: Scene, x: number, y: number) {
  const st = { v: 0 }; let k = 0, hvem: DyrId[] = []; const n = L.liv(s, 'lem', (g, l) => lemmen(g, st.v, hvem, l.t), { x, y, z: 0.58, w: 126, h: 126 }, [0, 1, 2].map((): L.Svar => (_, q) => op(q)));
  const op = (q: Scene) => {
    if (st.v > 0.1) { sfx.giggle(); return; } k++; hvem = k >= 4 ? ['froe', 'pindsvin', 'kanin'] : [(['pindsvin', 'kanin', 'froe'] as DyrId[])[k % 3]]; sfx.creak(); void q.tween(st, { v: 1 }, 0.4, ease.back).then(() => { if (k >= 4) { k = 0; [1, 3, 5, 3, 5, 1, 3, 5, 5].forEach((t, i) => void q.wait(i * 0.24).then(() => { sfx.count(t); if (i % 2 === 0) L.flok(q, x, y - 90, 'node', 2, 60); })); fund(q, 'bjorne.lem', x, y - 60); return q.wait(3.6); } sfx.squeak(); fx.hearts(x, y - 90, 2); return q.wait(1.8); }).then(() => q.tween(st, { v: 0 }, 0.3, ease.in)).then(() => sfx.snap());
  };
  void n;
}
// ---- Edderkoppen Otto hænger i sin tråd: elastikspring, kludespind og kilde.
function edderkop(s: Scene, x: number) {
  let y = 96, vy = 0, trin = 0; const n = L.liv(s, 'edderkop', (g, l) => {
    line(g, 'rgba(255,255,255,.85)', 3, (q) => { q.moveTo(0, -y + 18); q.lineTo(0, -16); }); for (const d of [-1, 1]) for (let i = 0; i < 4; i++) line(g, '#6a5a8a', 4, (q) => { const a = (i - 1.5) * 0.42, b = Math.sin(l.t * 9 + i) * 3 * (0.3 + l.glad); q.moveTo(d * 14, a * 14); q.quadraticCurveTo(d * 30, a * 40 - 12 + b, d * 34, a * 46 + 8 + b); });
    clay(g, circle(0, 0, 21), '#8f7ac0', -21, 21, 4); clay(g, path((p) => { p.moveTo(-16, -12); p.quadraticCurveTo(0, -42, 16, -12); p.quadraticCurveTo(0, -20, -16, -12); }), PAL.red, -30, -10, 2); clay(g, circle(0, -28, 5), '#fffaf0', -33, -23, 1); eyes(g, 0, -1, 17, 5, { happy: l.glad > 0.3 }, true); mouth(g, 0, 10, 10, l.glad * 0.7);
  }, { x, y, z: 0.7, w: 84, h: 84 }, [
    () => { vy = 620; sfx.boing(); }, () => { vy = -300; sfx.slide(); }, (_, q) => { sfx.giggle(); trin++; fx.sparkle(n.x, n.y, '#ffffff', 10, 220); vy = 250; void q; }, () => { vy = 480; sfx.giggle(); fx.hearts(n.x, n.y + 10, 3); },
  ]);
  const up = n.update!; n.update = (dt) => { up(dt); for (let r = Math.min(dt, 0.1); r > 0; r -= 1 / 60) { const d = Math.min(r, 1 / 60); vy += ((104 - y) * 34 - vy * 1.5) * d; y = clamp(y + vy * d, 52, 300); } n.y = y; }; void trin;
}
/** Lampen: et tryk slukker lyset, så kun ilden lyser. moerke styres også af gemmelegen. */
function lampe(s: Scene, x: number, moerke: { v: number }) {
  let id = 0; s.add((g) => { if (moerke.v < 0.01) return; g.globalAlpha = moerke.v * 0.8; g.fillStyle = '#1f1845'; g.fillRect(-20, -20, s.w + 40, s.h + 40); g.globalAlpha = clamp(moerke.v * 5 - 4); if (moerke.v > 0.8) for (let i = 0; i < 5; i++) if ((s.t + i) % 3 > 0.25) eyes(g, s.w * (0.24 + i * 0.16), s.h * (0.34 + ((i * 0.31) % 0.3)), 24, 8, { look: { x: Math.sin(s.t + i), y: 0 } }, true); }, { z: 40 });
  L.liv(s, 'lampe', (g, l) => { g.rotate(Math.sin(l.t * 1.2) * 0.02 + Math.sin(l.t * 9) * 0.14 * l.glad); line(g, '#8d6a55', 4, (q) => { q.moveTo(0, 0); q.lineTo(0, 44); }); g.translate(0, 44); const gl = g.createRadialGradient(0, 34, 6, 0, 34, 110); gl.addColorStop(0, `rgba(255,230,140,${0.5 * (1 - moerke.v)})`); gl.addColorStop(1, 'rgba(255,230,140,0)'); g.fillStyle = gl; g.fillRect(-110, -80, 220, 230); fill(g, box(-22, 10, 44, 46, 10), moerke.v < 0.5 ? '#fff0ac' : '#8d86a8'); for (const d of [-22, 0, 22]) clay(g, box(d - 3, 6, 6, 54, 2), '#c96a3a', 6, 60, 1); clay(g, poly(-32, 10, 32, 10, 16, -8, -16, -8), '#c96a3a', -8, 10, 3); clay(g, box(-30, 54, 60, 11, 5), '#c96a3a', 54, 65, 2); }, { x, y: 18, z: 0.6, w: 90, h: 110, hy: 62 }, [
    (_, q) => { const m = ++id; sfx.tap(); void q.tween(moerke, { v: 1 }, 0.25).then(() => { sfx.hoot(); return q.wait(1.8); }).then(() => { if (m === id) { sfx.tap(); void q.tween(moerke, { v: 0 }, 0.25); } }); }, (l) => { sfx.creak(); l.glad = 1.8; }, (_, q) => { sfx.magic(); L.flok(q, x, 110, 'ildflue', 6, 40); },
  ]);
}
// ---- Gaver: papegøjen og trommen
export function papegoejen(g: G, t: number, glad = 0) {
  g.save(); g.rotate(Math.sin(t * 2) * 0.05 + Math.sin(t * 16) * 0.1 * glad); clay(g, path((p) => { p.moveTo(-10, 30); p.lineTo(-16, 84); p.lineTo(0, 74); p.lineTo(12, 86); p.lineTo(12, 30); p.closePath(); }), PAL.blue, 30, 86, 3); clay(g, oval(0, 8, 31, 42), PAL.red, -34, 50, 6); fill(g, oval(0, 18, 18, 26), '#ffd86b'); for (const d of [-1, 1]) { g.save(); g.translate(d * 26, -4); g.rotate(-d * (0.1 + glad * (1.4 + Math.sin(t * 20) * 0.4))); clay(g, path((p) => { p.moveTo(-8, -10); p.quadraticCurveTo(d * 18, 6, d * 6, 46); p.quadraticCurveTo(-d * 10, 26, -8, -10); }), PAL.green, -10, 46, 3); g.restore(); } clay(g, circle(0, -38, 27), PAL.red, -65, -11, 5); for (const d of [-1, 1]) fill(g, oval(d * 12, -38, 11, 12), '#fffaf0'); eyes(g, 0, -38, 23, 5.4, { happy: glad > 0.2 }); clay(g, path((p) => { p.moveTo(-10, -32); p.quadraticCurveTo(0, -42, 10, -32); p.quadraticCurveTo(8, -12, 0, -8); p.quadraticCurveTo(-8, -12, -10, -32); }), '#ffb52e', -38, -8, 2.5); for (const a of [-0.4, 0, 0.4]) line(g, PAL.yellow, 5, (q) => { q.moveTo(0, -62); q.lineTo(Math.sin(a) * 20, -80); }); g.restore();
}
function papegoeje(s: Scene, x: number, y: number) {
  let sang: number[] = [1, 3, 5]; const n = L.liv(s, 'papegoeje', (g, l) => { line(g, '#c98a55', 4, (q) => { q.moveTo(-34, -40); q.lineTo(-34, 78); q.moveTo(34, -40); q.lineTo(34, 78); }); clay(g, box(-42, 74, 84, 10, 5), '#c98a55', 74, 84, 2); g.save(); g.translate(0, 44); g.scale(0.72, 0.72); papegoejen(g, l.t, l.glad); g.restore(); }, { x, y, z: 0.72, w: 100, h: 140, hy: 36 }, [
    (_, q) => { sang = Array.from({ length: 4 }, () => 1 + Math.floor(rand(5))); sang.forEach((v, i) => void q.wait(i * 0.2).then(() => { sfx.count(v); n.glad = 1; })); }, (_, q) => { sfx.tweet(); L.flok(q, n.x, n.y + 60, 'blad', 5, 20); }, (_, q) => { sang.forEach((v, i) => void q.wait(i * 0.2).then(() => { sfx.count(v); L.flok(q, n.x, n.y, 'node', 1, 14); n.glad = 1; })); },
  ]);
}
export function trommen(g: G) { clay(g, path((p) => { p.moveTo(-56, -52); p.lineTo(-46, 0); p.quadraticCurveTo(0, 18, 46, 0); p.lineTo(56, -52); p.closePath(); }), PAL.blue, -52, 10, 5); for (let i = -2; i < 3; i++) line(g, '#fffaf0', 4, (q) => { q.moveTo(i * 24 - 12, -46); q.lineTo(i * 22, 2); q.lineTo(i * 24 + 12, -46); }); clay(g, oval(0, -54, 60, 19), '#fff1dc', -73, -35, 4); }
function tromme(s: Scene, x: number, y: number) { let ned = 0; const n = L.liv(s, 'tromme', (g, l) => { shadow(g, 0, 6, 60, 0.2); g.save(); g.scale(1 + ned * 0.05, 1 - ned * 0.1); trommen(g); g.restore(); for (const d of [-1, 1]) { g.save(); g.translate(d * 40, -96); g.rotate(d * (0.6 - Math.max(0, Math.sin(l.t * 20 + d)) * l.glad)); line(g, '#c98a55', 7, (q) => { q.moveTo(0, 0); q.lineTo(-d * 26, 34); }); fill(g, circle(-d * 26, 34, 8), PAL.red); g.restore(); } }, { x, y, s: 0.8, z: 0.95, w: 120, h: 110, hy: -46 }, [[0, 0.2, 0.4], [0, 0.15, 0.3, 0.6], [0, 0.3, 0.45, 0.6, 0.9]].map((r): L.Svar => (_, q) => r.forEach((a, i) => { tone(i % 2 ? 150 : 105, { to: 60, dur: 0.2, vol: 0.6, at: a }); hiss(600, { dur: 0.06, vol: 0.3, at: a }); void q.wait(a).then(() => { ned = 1; if (i === 0) fx.puff(n.x, n.y - 60, '#fff1dc', 4); }); }))); const up = n.update!; n.update = (dt) => { up(dt); ned = Math.max(0, ned - dt * 6); }; }
