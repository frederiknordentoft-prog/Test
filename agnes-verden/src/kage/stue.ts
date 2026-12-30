/** Alt det levende i festrummet: flag med toner, piñata, balloner, gavetårn, kat og mus. */
import type { G, Node, Scene } from '../engine/scene';
import * as L from '../liv';
import { fx, starPath } from '../engine/particles';
import { bell, sfx } from '../engine/audio';
import { PAL, box, circle, clay, eyes, fill, gloss, line, mouth, oval, path, poly, shadow, sprite } from '../art/kit';
import type { DyrId } from '../art/dyr';
import { shelf } from '../art/places';
import { fund } from '../hemmeligheder';
import { TAU, clamp, dark, ease, light, pick, rand } from '../engine/util';

const st = (n: number) => 392 * 2 ** (n / 12);
/** Regnbuens farver, blandet: den, der trykker dem i regnbuens rækkefølge, får en overraskelse. */
const REGN = [PAL.red, PAL.orange, PAL.yellow, PAL.green, PAL.blue, PAL.purple], FLAG = [3, 0, 5, 2, 4, 1];
const SLIK = [(g: G) => { clay(g, circle(0, 0, 17), PAL.pink, -17, 17, 3); line(g, '#fffaf0', 4, (q) => { q.arc(0, 0, 9, 0, 4.4); }); }, (g: G) => { for (const s of [-1, 1]) clay(g, poly(s * 12, 0, s * 28, -11, s * 28, 11), PAL.yellow, -11, 11, 1); clay(g, circle(0, 0, 15), PAL.orange, -15, 15, 3); }, (g: G) => { clay(g, box(-17, -13, 34, 26, 8), '#7fd0f7', -13, 13, 3); gloss(g, -7, -6, 5, 3); }, (g: G) => clay(g, path((p) => { p.moveTo(0, 16); p.bezierCurveTo(-26, 0, -16, -20, 0, -8); p.bezierCurveTo(16, -20, 26, 0, 0, 16); }), PAL.red, -16, 16, 3)];
const slik = (s: Scene, x: number, y: number, jord: number, n: number) => { for (let i = 0; i < n; i++) L.fald(s, x + rand(40, -40), y + rand(20, -20), jord + rand(12, -12), pick(SLIK)); };

export interface Stue { dans: (sek: number) => void; skjulGaver: (v: boolean) => void }
/** bord = bordets bageste kant. dans kaldes, når radioen spiller. */
export function stue(s: Scene, bord: number, dans: (sek: number) => void): Stue {
  const { w } = s, hyx = w * 0.555, hyy = 236;
  L.vindue(s, w * 0.283, 214, 0.8);
  // ---- Vimpler: hver har sin tone. Regnbuens rækkefølge er en hemmelighed.
  let naeste = 0; const nf = Math.round((w - 260) / 92);
  s.add((g) => { line(g, '#fffaf0', 5, (q) => { for (let x = -10; x <= w + 10; x += 14) q.lineTo(x, vy(x)); }); }, { z: 0.35 });
  const vy = (x: number) => 74 + Math.sin(((x - 130) / (w - 130)) * Math.PI * 3) ** 2 * 18;
  for (let i = 0; i < nf; i++) {
    const x = 176 + (i + 0.5) * ((w - 190) / nf), k = FLAG[i % 6]; let sv = 0;
    const n = L.liv(s, 'flag', (g, l) => { g.rotate(Math.sin(l.t * 1.7 + x) * 0.05 + Math.sin(l.t * 16) * 0.3 * sv); sprite(g, 'kage-flag' + k, 90, 120, (q) => { q.translate(0, -44); clay(q, path((p) => { p.moveTo(-31, 0); p.lineTo(31, 0); p.lineTo(4, 66); p.quadraticCurveTo(0, 72, -4, 66); p.closePath(); }), REGN[k], 0, 70, 5); fill(q, circle(0, 21, 8), 'rgba(255,250,240,.65)'); }); }, { x, y: vy(x) + 44, s: 0.86, z: 0.4, w: 84, h: 92 }, [0, 1, 2].map((v): L.Svar => (_, q) => {
      sv = 1; bell(st([0, 2, 4, 5, 7, 9][k]), 0.42); if (v === 1) L.flok(q, n.x, n.y + 30, 'node', 1, 6); else if (v === 2) fx.sparkle(n.x, n.y + 24, REGN[k], 8, 200); else for (let j = 0; j < 7; j++) fx.emit({ x: n.x, y: n.y + 20, vx: rand(80, -80), vy: rand(60, -60), g: 160, life: 1.3, size: 12, kind: 'confetti', color: REGN[k] });
      naeste = k === naeste ? naeste + 1 : k === 0 ? 1 : 0;
      if (naeste === 6) { naeste = 0; regnbue(q); fund(q, 'kage.regnbue', n.x, n.y); }
    }));
    const up = n.update!; n.update = (dt) => { up(dt); sv = Math.max(0, sv - dt * 0.9); };
  }
  // ---- Hylden med radio, kat, flødeskål og musehul
  s.add((g) => { g.translate(hyx, hyy + 12); sprite(g, 'kage-hylde' + Math.round(w), 420, 90, (q) => shelf(q, -190, -12, 380, '#f0b7c9')); }, { z: 0.45 });
  L.radio(s, hyx - 124, hyy + 2, 0.72, dans);
  katOgMus(s, hyx, hyy);
  pinata(s, w * 0.8, bord);
  balloner(s, w - 74, 224);
  const gaver = gavetaarn(s, w * 0.243, bord + 10);
  return { dans, skjulGaver: (v) => { gaver.enabled = !v; void s.tween(gaver, { alpha: v ? 0 : 1 }, 0.3); } };
}
function regnbue(s: Scene) {
  const o = { v: 0, a: 1 }, n = s.add((g) => { g.globalAlpha *= o.a * 0.85; [...REGN].forEach((c, i) => line(g, c, 26, (q) => q.arc(s.w / 2, s.h * 0.72, s.w * 0.46 - i * 25, Math.PI, Math.PI * (1 + o.v)))); }, { z: 1.9 });
  REGN.forEach((_, i) => bell(st(12 + [0, 2, 4, 5, 7, 9][i]), 0.25, 0.1 + i * 0.09)); void s.tween(o, { v: 1 }, 1.2, ease.inOut).then(() => s.wait(4)).then(() => s.tween(o, { a: 0 }, 1)).then(() => { n.dead = true; });
}

// ---- Piñata: svinger som et pendul. Fem slag, så brister den.
function pinata(s: Scene, x: number, bord: number) {
  let v = 0, vv = 0, slag = 0, form = 0, hel = true; const sn = { y: 0 };
  const n = L.liv(s, 'pinata', (g, l) => {
    g.rotate(v); line(g, '#c98a55', 5, (q) => { q.moveTo(0, -40); q.lineTo(0, 112 + sn.y); }); g.translate(0, 158 + sn.y); if (!hel) return;
    g.save(); g.rotate(v * 0.6); sprite(g, 'kage-pin' + form, 200, 200, (q) => tegnPinata(q, form)); eyes(g, 0, -4, 34, 7.5, { happy: l.glad > 0.3, blink: 0 }); mouth(g, 0, 12, 18, l.glad * 0.8);
    if (slag > 1) line(g, 'rgba(59,47,74,.55)', 4, (q) => { q.moveTo(-34, -30); q.lineTo(-20, -16); q.lineTo(-30, 0); if (slag > 2) { q.moveTo(36, 26); q.lineTo(22, 14); q.lineTo(32, 2); } if (slag > 3) { q.moveTo(0, -46); q.lineTo(-7, -28); q.lineTo(5, -18); } }); g.restore();
  }, { x, y: 74, s: 0.78, z: 0.6, w: 150, h: 160, hy: 156 }, [0, 1, 2].map((k): L.Svar => (_, q) => slaa(q, k)), (_, q) => slaa(q, 0));
  const slaa = (q: Scene, k: number) => {
    if (!hel) return; slag++; vv += (Math.random() < 0.5 ? -1 : 1) * 5.5; const X = n.x, Y = n.y + 158 * 0.78; sfx.snap(); if (k === 1) sfx.boing(); else if (k === 2) sfx.giggle();
    if (slag < 5) { for (let i = 0; i < 8; i++) fx.emit({ x: X, y: Y, vx: rand(190, -190), vy: rand(60, -200), g: 380, life: 1.2, size: 13, kind: 'confetti', color: pick(REGN) }); slik(q, X, Y + 30, bord - 6, 1); return; }
    hel = false; slag = 0; sfx.pop(); sfx.fanfare(); fx.sparkle(X, Y, '#ffd75e', 26, 460); slik(q, X, Y, bord - 6, 9); fund(q, 'kage.pinata', X, Y);
    void q.wait(7).then(() => { form = (form + 1) % 3; sn.y = -190; hel = true; sfx.slide(false); return q.tween(sn, { y: 0 }, 0.9, ease.bounce); });
  };
  const up = n.update!; n.update = (dt) => { up(dt); for (let r = Math.min(dt, 0.1); r > 0; r -= 1 / 60) { const d = Math.min(r, 1 / 60); vv += (-v * 26 - vv * 1.1) * d; v = clamp(v + vv * d, -0.9, 0.9); } };
}
function tegnPinata(g: G, k: number) {
  const c = [PAL.pink, PAL.yellow, '#5fc4ee'][k];
  if (k === 0) { for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU - Math.PI / 2; g.save(); g.rotate(a); clay(g, poly(26, -17, 84, 0, 26, 17), REGN[i % 6], -17, 17, 2); fill(g, circle(84, 0, 6), '#fffaf0'); g.restore(); } clay(g, circle(0, 0, 50), c, -50, 50, 7); }
  else if (k === 1) { g.beginPath(); starPath(g, 82, 0.56); g.lineJoin = 'round'; g.lineWidth = 16; g.strokeStyle = c; g.stroke(); clay(g, path((p) => { for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2, r = i % 2 ? 46 : 82; p.lineTo(Math.cos(a) * r, Math.sin(a) * r); } p.closePath(); }), c, -82, 70, 7); }
  else { clay(g, path((p) => { p.moveTo(44, 0); p.lineTo(86, -34); p.quadraticCurveTo(74, 0, 86, 34); p.closePath(); }), PAL.orange, -34, 34, 4); clay(g, oval(-2, 0, 64, 48), c, -48, 48, 7); clay(g, oval(4, -46, 24, 13, 0.2), PAL.orange, -58, -34, 3); }
  g.save(); g.globalAlpha = 0.5; for (let y = -30; y <= 40; y += 14) for (let x = -34; x <= 34; x += 12) if (Math.hypot(x, y) < 44) line(g, light(c, 0.55), 3, (q) => { q.moveTo(x, y); q.lineTo(x - 3, y + 8); }); g.restore();
}

// ---- Balloner: brister, slipper luften og suser rundt, eller letter med en lille passager.
function balloner(s: Scene, x: number, y: number) {
  const B = [[-34, 24, PAL.red], [30, 30, PAL.blue], [-2, -38, PAL.yellow]].map(([dx, dy, c]) => ({ dx: dx as number, dy: dy as number, c: c as string, k: { v: 1 } }));
  const tegn = (g: G, c: string) => sprite(g, 'kage-bal' + c, 90, 120, (q) => { q.translate(0, -8); clay(q, oval(0, 0, 33, 40), c, -40, 40, 6); clay(q, poly(-7, 46, 7, 46, 0, 36), c, 36, 46, 1); gloss(q, -12, -16, 6, 12, 0.4); });
  const n = L.liv(s, 'balloner', (g, l) => { for (const b of B) { const X = b.dx + Math.sin(l.t * 1.3 + b.dx) * 4, Y = b.dy + Math.sin(l.t * 1.7 + b.dy) * 4; line(g, 'rgba(255,250,240,.9)', 3, (q) => { q.moveTo(X, Y + 38); q.quadraticCurveTo(X * 0.3, 100, 0, 178); }); if (b.k.v > 0.02) { g.save(); g.translate(X, Y); g.scale(b.k.v, b.k.v); tegn(g, b.c); g.restore(); } } }, { x, y, z: 0.55, w: 150, h: 170, hy: 0 }, [
    (_, q) => { const b = tag(q); sfx.pop(); const X = n.x + b.dx, Y = n.y + b.dy; for (let i = 0; i < 16; i++) fx.emit({ x: X, y: Y, vx: rand(220, -220), vy: rand(120, -260), g: 300, life: 1.5, size: 13, kind: 'confetti', color: pick(REGN) }); },
    (_, q) => { const b = tag(q); let a = -2, life = 2.6, X = n.x + b.dx, Y = n.y + b.dy; sfx.prut(); void q.wait(0.6).then(() => sfx.prut()); const m = q.add((g) => { g.scale(0.4 + life * 0.22, 0.4 + life * 0.22); tegn(g, b.c); }, { x: X, y: Y, z: 4 }); m.update = (dt) => { life -= dt; a += Math.sin(life * 9) * dt * 9; X += Math.cos(a) * 520 * dt; Y += Math.sin(a) * 420 * dt; X = clamp(X, 40, q.w - 40); Y = clamp(Y, 60, q.h - 260); m.x = X; m.y = Y; m.rot = a + 1.57; if (Math.random() < 0.6) fx.emit({ x: X, y: Y, life: 0.5, size: 12, color: '#ffffff', kind: 'smoke' }); if (life < 0) { fx.puff(X, Y, '#ffffff', 5); m.dead = true; } }; },
    (_, q) => { const b = tag(q), id = pick(['froe', 'pindsvin', 'kanin', 'killing'] as DyrId[]); sfx.slide(); const m = q.add((g) => { g.rotate(Math.sin(q.t * 2) * 0.08); line(g, '#fffaf0', 3, (c) => { c.moveTo(0, 30); c.lineTo(0, 92); }); tegn(g, b.c); g.translate(0, 172); g.scale(0.42, 0.42); L.dyret(g, 'kage-lift' + id, id, { t: q.t, happy: true, open: 0.5, air: true }, 0.5); }, { x: n.x + b.dx, y: n.y + b.dy, z: 3, hitW: 100, hitH: 200, hitY: 60, bag: true }); void q.tween(m, { x: q.w * 0.35, y: -260 }, 5.5, ease.lin).then(() => { m.dead = true; }); m.onDown = () => { sfx.giggle(); fx.hearts(m.x, m.y + 120, 4); m.poke(8); }; },
  ]);
  const tag = (q: Scene) => { const f = q.finger, X = f ? f.x - n.x : 0, Y = f ? f.y - n.y : 0, l = B.filter((b) => b.k.v > 0.9), b = (l.length ? l : B).reduce((a, c) => (Math.hypot(c.dx - X, c.dy - Y) < Math.hypot(a.dx - X, a.dy - Y) ? c : a)); b.k.v = 0; void q.wait(2.6).then(() => { sfx.blow(); return q.tween(b.k, { v: 1 }, 0.7, ease.back); }); return b; };
}

// ---- Gavetårnet: i hver gave ligger en mindre. Den mindste gemmer på en hemmelighed.
function gavetaarn(s: Scene, x: number, y: number) {
  let trin = 0, id: DyrId = 'froe'; const hop = { v: 0 }, fjeder = { v: 0 }, C = [PAL.purple, PAL.blue, PAL.green, PAL.orange, PAL.pink];
  const kasse = (g: G, k: number, laag = 0) => { const c = C[k % 5], b = 104 - k * 17, h = 84 - k * 14, d = k % 2 ? PAL.yellow : '#fffaf0'; sprite(g, 'kage-gave' + k, 140, 130, (q) => { q.translate(0, 50); shadow(q, 0, 0, b * 0.62, 0.22); clay(q, box(-b / 2, -h, b, h, 9), c, -h, 0, 5); clay(q, box(-b * 0.09, -h, b * 0.18, h, 0), d, -h, 0, 2); for (let i = 0; i < 4; i++) fill(q, circle(((i % 2) * 2 - 1) * b * 0.29, -h * (0.28 + (i > 1 ? 0.44 : 0)), 4.5 - k * 0.5), light(c, 0.5)); }); g.save(); g.translate(0, 50 - h - laag * 90); g.rotate(laag * 0.9); sprite(g, 'kage-gavl' + k, 150, 100, (q) => { q.translate(0, 26); clay(q, box(-b / 2 - 6, -17, b + 12, 19, 7), c, -17, 2, 3); clay(q, box(-b * 0.09, -17, b * 0.18, 19, 0), d, -17, 2, 1); for (const e of [-1, 1]) { q.save(); q.translate(0, -18); q.rotate(e * 0.85); clay(q, oval(0, -14, 9, 16), d, -30, 2, 2); q.restore(); } fill(q, circle(0, -20, 7), dark(d, 0.08)); }); g.restore(); };
  const n = L.liv(s, 'gaver', (g, l) => {
    g.translate(0, -50); const r = Math.sin(l.t * 30) * 0.05 * l.glad; g.rotate(r);
    if (fjeder.v > 0.02) { g.save(); g.translate(0, 40 - (84 - trin * 14)); line(g, '#b9b4c6', 6, (q) => { for (let i = 0; i <= 24; i++) q.lineTo(Math.sin(i * 1.05) * 15, -i * 3.4 * fjeder.v); }); g.translate(0, -76 * fjeder.v); g.scale(0.5, 0.5); L.dyret(g, 'kage-hop' + id, id, { t: l.t, happy: true, open: 0.8 }, 0.5); g.restore(); }
    kasse(g, trin, hop.v);
  }, { x, y, z: 0.9, w: 120, h: 130, hy: -50 }, [0, 1, 2].map((k): L.Svar => (_, q) => aabn(q, k)));
  let optaget = false;
  const aabn = (q: Scene, k: number) => {
    if (optaget) return; optaget = true; sfx.creak();
    if (k === 0 && trin < 4 && n.traek % 2 === 1) { id = pick(['froe', 'killing', 'pingvin', 'robot', 'spoegelse'] as DyrId[]); sfx.boing(); void q.tween(hop, { v: 1 }, 0.25, ease.out).then(() => q.tween(fjeder, { v: 1 }, 0.5, ease.elastic)).then(() => { sfx.giggle(); return q.wait(1); }).then(() => q.tween(fjeder, { v: 0 }, 0.2, ease.in)).then(() => q.tween(hop, { v: 0 }, 0.25, ease.bounce)).then(() => { optaget = false; }); return; }
    void q.tween(hop, { v: 1 }, 0.35, ease.out).then(() => {
      hop.v = 0; fx.sparkle(n.x, n.y - 60, C[(trin + 1) % 5], 12, 240); sfx.count(Math.min(5, trin + 1));
      if (++trin < 5) { n.poke(9); optaget = false; return; }
      trin = 4; fund(q, 'kage.gaver', n.x, n.y - 40); L.flok(q, n.x, n.y - 40, 'mariehoene', 5, 26); void q.wait(2).then(() => { trin = 0; n.poke(10); sfx.magic(); optaget = false; });
    });
  };
  return n as Node;
}

// ---- Katten sover ved flødeskålen. Musen bor i væggen. Er de ude samtidig, bliver der ballade.
function katOgMus(s: Scene, x: number, y: number) {
  let vaagen = 0, snude = 0, musUde = 0, jagt = false; const pote = { v: 0 }, mus = { v: 0 };
  const M = L.liv(s, 'mus', (g, l) => {
    fill(g, path((p) => { p.moveTo(-22, 0); p.lineTo(-22, -22); p.arc(0, -22, 22, Math.PI, 0); p.lineTo(22, 0); p.closePath(); }), '#6a4560'); line(g, 'rgba(255,250,240,.75)', 5, (q) => { q.moveTo(-24, 0); q.lineTo(-24, -22); q.arc(0, -22, 24, Math.PI, 0); q.lineTo(24, 0); });
    if (mus.v > 0.02) { g.save(); g.beginPath(); g.rect(-90, -60, 180, 60); g.clip(); g.translate(0, (1 - mus.v) * 40); lilleMus(g, l.t); g.restore(); } else if (l.t % 6 < 5.6) eyes(g, 0, -20, 14, 3.6, { look: { x: Math.sin(l.t), y: 0 } }, true);
  }, { x: x + 158, y: y + 1, s: 1.05, z: 0.6, w: 90, h: 84, hy: -26 }, [
    (_, q) => ud(q), (_, q) => { ud(q); fx.hearts(M.x, M.y - 50, 3); }, (_, q) => { ud(q); L.flok(q, M.x, M.y - 40, 'node', 2, 12); },
  ]);
  const ud = (q: Scene) => { sfx.squeak(); if (vaagen > 0 && !jagt) return jag(q); musUde = 5; void q.tween(mus, { v: 1 }, 0.3, ease.back); };
  const K = L.liv(s, 'kat', (g, l) => { if (jagt) return; kat(g, l.t, vaagen > 0, snude > 0, pote.v, l.glad); }, { x: x + 6, y: y + 1, z: 0.62, w: 150, h: 90, hy: -36 }, [
    (_, q) => { vaek(q, 2.6); sfx.meow(); },
    (_, q) => { vaek(q, 3.4); sfx.purr(); void q.tween(pote, { v: 1 }, 0.35, ease.out).then(() => { snude = 6; sfx.plop(); fx.puff(K.x + 72, K.y - 30, '#ffffff', 5); return q.tween(pote, { v: 0 }, 0.4); }); },
    (_, q) => { vaek(q, 2); sfx.purr(); fx.hearts(K.x - 20, K.y - 70, 4); },
  ]);
  const vaek = (q: Scene, sek: number) => { vaagen = sek; if (musUde > 0 && !jagt) jag(q); };
  /** Musen løber, katten løber, og de ender med at danse. */
  const jag = (q: Scene) => {
    jagt = true; musUde = 0; void q.tween(mus, { v: 0 }, 0.1); sfx.meow(); fund(q, 'kage.kat', K.x, K.y - 30);
    const lob = (d: number, f: (g: G) => void, x0: number) => { const n = q.add(f, { x: x0, y: K.y, z: 2.4 }); let t = -d; n.update = (dt) => { t += dt * 1.15; const u = Math.max(0, t), r = q.w * 0.3; n.x = x + Math.sin(u * 1.7) * r * Math.min(1, u); n.y = K.y + 90 - Math.cos(u * 1.7) * 90 - Math.abs(Math.sin(u * 9)) * 20; n.rot = Math.sin(u * 9) * 0.1; if (u > 7.4) { n.dead = true; } }; return n; };
    const vend = (u: () => number) => (g: G) => { if (Math.cos(u() * 1.7) < 0) g.scale(-1, 1); };
    const t0 = q.t, u = () => (q.t - t0) * 1.15;
    lob(0, (g) => { vend(u)(g); g.scale(1.1, 1.1); lilleMus(g, q.t * 2); }, x + 158); lob(0.45, (g) => { vend(() => u() - 0.45)(g); loebekat(g, q.t); }, K.x);
    void q.wait(2.2).then(() => { sfx.squeak(); return q.wait(2); }).then(() => { sfx.meow(); fx.hearts(x, K.y - 40, 6); return q.wait(2.7); }).then(() => { jagt = false; });
  };
  for (const n of [K, M]) { const up = n.update!; n.update = (dt) => { up(dt); if (n === K) { vaagen -= dt; snude -= dt; if (musUde > 0 && (musUde -= dt) <= 0) void s.tween(mus, { v: 0 }, 0.25); } }; }
}
const lilleMus = (g: G, t: number) => { line(g, '#c79aa8', 4, (q) => { q.moveTo(-22, -8); q.quadraticCurveTo(-38, -4 + Math.sin(t * 9) * 5, -46, -14); }); clay(g, oval(0, -14, 25, 15), '#b9b4c6', -29, 1, 3); for (const d of [7, 19]) clay(g, circle(d, -28, 8), '#e6b9c6', -36, -20, 1); fill(g, circle(19, -16, 2.8), '#3b2f4a'); fill(g, circle(26, -11, 3), '#ff8fba'); };
const RAV = '#ffab5e';
function kat(g: G, t: number, vaagen: boolean, floede: boolean, pote: number, glad: number) {
  const b = Math.sin(t * 1.8) * 1.5; shadow(g, -6, 0, 66, 0.2);
  // Skålen
  clay(g, path((p) => { p.moveTo(52, -24); p.lineTo(104, -24); p.quadraticCurveTo(100, 0, 78, 0); p.quadraticCurveTo(56, 0, 52, -24); }), '#7fd0f7', -24, 0, 3); fill(g, oval(78, -25, 25, 7), '#fffaf0'); fill(g, circle(72, -29, 8), '#fffaf0'); fill(g, circle(84, -30, 7), '#ffffff');
  line(g, dark(RAV, 0.1), 13, (q) => { q.moveTo(-54, -10); q.quadraticCurveTo(-84, -8 + Math.sin(t * 2.2) * 4, -72, -30 + Math.sin(t * 2.2) * 8); });
  clay(g, path((p) => { p.moveTo(-64, 0); p.bezierCurveTo(-74, -50 - b, -20, -58 - b, 18, -46); p.bezierCurveTo(44, -38, 46, -6, 38, 0); p.closePath(); }), RAV, -54, 0, 6); for (const x of [-44, -28, -12]) line(g, '#e8823a', 5, (q) => { q.moveTo(x, -45 - b); q.lineTo(x + 3, -32); });
  if (pote > 0.02) { line(g, RAV, 15, (q) => { q.moveTo(30, -14); q.quadraticCurveTo(48, -48 * pote, 30 + 44 * pote, -20 - 12 * pote); }); }
  g.save(); g.translate(26, -34 + b * 0.5 - (vaagen ? 12 : 0)); g.rotate(vaagen ? Math.sin(t * 3) * 0.05 : 0.1);
  for (const s of [-1, 1]) { clay(g, poly(s * 10, -18, s * 30, -38, s * 31, -8), RAV, -38, -8, 2); fill(g, poly(s * 16, -19, s * 27, -30, s * 27, -13), '#ffc0b0'); }
  clay(g, oval(0, 0, 34, 27), RAV, -27, 27, 5); for (const x of [-7, 0, 7]) line(g, '#e8823a', 4, (q) => { q.moveTo(x, -25); q.lineTo(x * 0.8, -16); });
  fill(g, oval(0, 11, 15, 10), '#fff1e2'); eyes(g, 0, -1, 30, 6, vaagen ? { happy: glad > 0.5 } : { blink: 1 }); fill(g, oval(0, 6, 4.4, 3.2), '#ff7f9a'); line(g, '#3b2f4a', 2, (q) => { q.moveTo(-6, 11); q.quadraticCurveTo(-3, 15, 0, 10); q.quadraticCurveTo(3, 15, 6, 11); });
  if (floede) { fill(g, circle(0, 5, 6.5), '#ffffff'); fill(g, circle(-7, 13, 5), '#ffffff'); fill(g, circle(6, 14, 4.5), '#ffffff'); } g.restore();
}
function loebekat(g: G, t: number) {
  for (const [x, f] of [[-26, 0], [-14, 2], [20, 1], [32, 3]]) line(g, dark(RAV, 0.08), 10, (q) => { q.moveTo(x, -20); q.lineTo(x + Math.sin(t * 16 + f) * 13, -2); }); line(g, RAV, 11, (q) => { q.moveTo(-36, -30); q.quadraticCurveTo(-62, -40, -66, -66 + Math.sin(t * 8) * 6); });
  clay(g, oval(0, -32, 42, 20), RAV, -52, -12, 5); g.save(); g.translate(40, -48); for (const s of [-1, 1]) clay(g, poly(s * 7, -14, s * 22, -30, s * 23, -6), RAV, -30, -6, 2); clay(g, oval(0, 0, 26, 22), RAV, -22, 22, 4); eyes(g, 3, -2, 22, 5, { happy: true }); fill(g, oval(5, 6, 3.6, 2.6), '#ff7f9a'); g.restore();
}
/** Bruges i bogen: katten og musen sammen. */
export function katmus(g: G, t: number) { g.save(); g.translate(-10, 34); g.scale(0.72, 0.72); kat(g, t, true, true, 0, 1); g.restore(); g.save(); g.translate(20, 62); lilleMus(g, t); g.restore(); }
export const pinataBillede = (g: G) => tegnPinata(g, 1);
