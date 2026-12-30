import type { Hub } from '../scenes/hub';
import type { Node } from '../engine/scene';
import { fx } from '../engine/particles';
import { bell, sfx, tone } from '../engine/audio';
import { PAL, box, circle, clay, eyes, fill, gloss, line, mouth, oval, path, shadow, sprite } from '../art/kit';
import { leaf } from '../art/things';
import { pony, PONIES } from '../art/pony';
import { TAU, clamp, ease, pick, rand } from '../engine/util';
import { store } from '../store';
import { busk, dyret, flok, liv, sangblomst, skud, snak, titut, trae, voks, type Liv } from '../liv';
import { fund } from '../hemmeligheder';
import { har } from '../gaver';
import { dyb, hue, loev } from './land';
import { Z, husk, ikon, mere, still, ting } from './faelles';
import { RUND, snehat } from './skov';

/** Engen: legepladsen, hvor Agnes selv er med, ønskebrønden, bønnestagen, sangblomsterne og alt det, hun får i gave. */
export function eng(h: Hub) {
  const L = (i: number) => loev({ aar: h.dag.aarstid, sne: h.dag.sne }, i);
  for (const [u, v, k, i] of [[0.865, 0.455, 0.78, 0], [1.325, 0.45, 0.72, 1], [1.675, 0.465, 0.8, 2]] as const) { const n = trae(h, u * h.w, v * h.h, k, { c: L(i), z: Z(v * h.h, h.h) }); snehat(h, n, RUND); h.optaget.push([u, v]); }
  gyngen(h); rutsjen(h); broenden(h); boennestagen(h); blomsterne(h); posten(h);
  const s = skud(h, 0.9 * h.w, 0.95 * h.h, 1, 'kanin'); s.z = Z(s.y, h.h); const b = busk(h, 1.665 * h.w, 0.97 * h.h, 1, { c: L(1), z: Z(0.97 * h.h, h.h), baer: '#ff8fba' }); snehat(h, b, [[-48, -30, 26], [0, -48, 34], [48, -30, 26]]); h.optaget.push([0.9, 0.95], [1.665, 0.97]);
  if (store.flowers >= 16) karrusellen(h); if (har('hub.trampolin')) trampolinen(h); if (har('hub.bobler')) boblemaskinen(h); if (har('hub.hund')) hunden(h);
}

// ---- Gyngen: tryk mere, og den går hele vejen rundt ----
function gyngen(h: Hub) {
  h.optaget.push([0.985, 0.55], [0.93, 0.55]); let v = 0.25, fart = 0, med = false, rundt = 0, forrige = 0; const R = 118, n: Liv = ting(h, 'gynge', { u: 0.975, v: 0.55, k: 0.98, w: 190, h: 190, hy: -88 }, (g) => {
    still(g, 'gynge', 260, 200, 20, (q) => { shadow(q, 0, 4, 110, 0.2); for (const s of [-1, 1]) { line(q, '#e2605a', 12, (p) => { p.moveTo(s * 72, -172); p.lineTo(s * 102, 4); }); line(q, '#c84f52', 10, (p) => { p.moveTo(s * 72, -172); p.lineTo(s * 56, 0); }); } clay(q, box(-92, -184, 184, 18, 9), '#ffcb3a', -184, -166, 4); for (const s of [-1, 1]) clay(q, circle(s * 92, -175, 12), '#4fbf63', -187, -163, 3); });
    g.save(); g.translate(0, -172); g.rotate(v); for (const s of [-1, 1]) line(g, '#b9b4c6', 4, (q) => { q.moveTo(s * 24, 0); q.lineTo(s * 24, R); }); clay(g, box(-32, R - 4, 64, 13, 6), '#3f9cf0', R - 4, R + 9, 3); g.restore();
  }, [() => op()]);
  const op = () => { fart += (fart >= 0 ? 1 : -1) * (med ? 2.5 : 1.7); sfx.creak(); if (!med) void h.wait(0.02).then(() => h.gaa(n.x + 50, n.y + 12, sidOp, 0.8)); };
  const sidOp = () => {
    if (h.optagetAf) return; med = true; let t = 0; const a = h.an; a.z = n.z + 0.01; fart += 1.6; h.a.react('cheer', 1.2);
    h.med((dt) => { t += dt; const k = n.scale, L = (R - 6) * k; a.x = n.x - Math.sin(v) * (L - 44); a.y = n.y - 172 * k + Math.cos(v) * (L + 22); a.rot = v; if (Math.abs(fart) > 5) h.a.react('cheer', 0.3); return (t > 5 && Math.abs(v) < 0.2 && Math.abs(fart) < 2.4) || t > 14; }, () => { med = false; a.y = n.y + 14; h.a.react('cheer', 1); sfx.boing(); fx.puff(a.x, a.y, '#fff3dc', 5); }, op);
  };
  mere(n, (dt) => {
    for (let r = dt; r > 0; r -= 0.012) { const d = Math.min(r, 0.012); fart += -Math.sin(v) * 9.5 * d; fart *= 1 - (med ? 0.12 : 0.35) * d; v += fart * d; } fart = clamp(fart, -9.5, 9.5);
    if (Math.floor((v + Math.PI) / TAU) !== rundt) { rundt = Math.floor((v + Math.PI) / TAU); if (Math.abs(fart) > 1) { sfx.whoosh(); fx.sparkle(n.x, n.y - 280, '#ffd75e', 10, 240); if (med && !fund(h, 'hub.gynge', n.x, n.y - 160)) snak('hub.rundt'); } } if (Math.abs(fart) < 3 && Math.abs(v) > 5) { v %= TAU; rundt = 0; }
    if (Math.sign(v) !== Math.sign(forrige) && Math.abs(fart) > 2.2) tone(Math.abs(fart) * 60 + 200, { to: 500, dur: 0.12, vol: 0.05 }); forrige = v;
  });
}

// ---- Rutsjebanen ----
function rutsjen(h: Hub) {
  h.optaget.push([1.42, 0.56], [1.36, 0.56], [1.48, 0.57]); let vand = 0; const P = (p: number): [number, number] => { const t = clamp(p); return [-34 + 128 * t, -148 + 146 * (t < 0.5 ? 1.5 * t * t + 0.22 * t : 0.485 + (t - 0.5) * (1.62 - (t - 0.5) * 1.18))]; };
  const n: Liv = ting(h, 'rutsje', { u: 1.425, v: 0.565, k: 1, w: 230, h: 200, hy: -88 }, (g, l) => {
    still(g, 'rutsje', 290, 220, 24, (q) => {
      shadow(q, 6, 4, 124, 0.22); for (const x of [-92, -58]) line(q, '#8f7fe0', 9, (p) => { p.moveTo(x, 0); p.lineTo(x + 4, -196); }); for (let y = -18; y > -150; y -= 24) line(q, '#c9bdf5', 7, (p) => { p.moveTo(-90, y); p.lineTo(-57, y); }); line(q, '#8f7fe0', 9, (p) => { p.moveTo(-26, 0); p.lineTo(-30, -150); });
      clay(q, box(-98, -158, 80, 14, 6), '#ffcb3a', -158, -144, 3); clay(q, path((p) => { p.moveTo(-104, -196); p.lineTo(-58, -226); p.quadraticCurveTo(-52, -230, -46, -226); p.lineTo(-10, -196); p.quadraticCurveTo(-8, -188, -18, -188); p.lineTo(-98, -188); p.quadraticCurveTo(-108, -188, -104, -196); }), '#ff6f78', -228, -188, 4); line(q, '#8f7fe0', 8, (p) => { p.moveTo(-24, -190); p.lineTo(-24, -150); });
      const kant = (o: number) => { const l: [number, number][] = []; for (let i = 0; i <= 20; i++) { const [x, y] = P(i / 20); l.push([x, y + o]); } return l; }, A = kant(0), B = kant(17); clay(q, path((p) => { A.forEach(([x, y]) => p.lineTo(x, y)); p.lineTo(108, -2); p.lineTo(108, 10); [...B].reverse().forEach(([x, y]) => p.lineTo(x, y)); p.closePath(); }), '#35b3e8', -148, 14, 5); line(q, 'rgba(255,255,255,.65)', 5, (p) => { A.forEach(([x, y], i) => (i ? p.lineTo(x, y - 1) : p.moveTo(x, y - 1))); });
    });
    if (vand > 0) for (let i = 0; i < 7; i++) { const [x, y] = P((l.t * 0.9 + i / 7) % 1); fill(g, oval(x, y - 5, 14, 6), 'rgba(190,240,255,.8)'); }
  }, [() => ned('agnes'), () => { vand = 4; sfx.splash(); void h.wait(0.7).then(() => ned('froe')); }, () => ned('agnes'), () => ned(pick(['pingvin', 'gris', 'kanin'] as const))]);
  mere(n, (dt) => { vand -= dt; if (vand > 0 && Math.random() < 0.3) fx.emit({ x: n.x + 100 * n.scale, y: n.y - 6, vx: rand(120, 20), vy: rand(-60, -180), g: 600, life: 0.6, kind: 'drop', size: 12, color: '#8fd6f5' }); });
  const glid = (a: Node, dt: number, s: { p: number; f: number }, fod = 0) => { s.f += (1.3 - s.p) * 1.5 * dt; s.p += s.f * dt; const [x, y] = P(s.p); a.x = n.x + (x + Math.max(0, s.p - 1) * 130) * n.scale; a.y = n.y + (Math.min(y, -2) + fod) * n.scale; a.rot = -0.42 * (1 - clamp(s.p - 0.75) * 4); };
  const ned = (hvem: 'agnes' | 'froe' | 'pingvin' | 'gris' | 'kanin') => {
    if (hvem !== 'agnes') { const s = { p: 0, f: 0.2 }, d = h.add((g) => { g.scale(0.44, 0.44); dyret(g, 'hub.rut' + hvem, hvem, { t: h.t, happy: true, open: 0.8, sit: true }, 0.45); }, { x: n.x, y: n.y - 150, z: n.z + 0.01 }); sfx.slide(false); d.update = (dt) => { glid(d, dt, s, 6); if (s.p > 1.35) { d.update = undefined; d.rot = 0; sfx.boing(); fx.puff(d.x, d.y, '#ffffff', 6); void h.wait(0.9).then(() => h.tween(d, { alpha: 0, scale: 0.4 }, 0.3)).then(() => { d.dead = true; }); } }; return; }
    void h.wait(0.02).then(() => h.gaa(n.x - 74 * n.scale, n.y + 8, () => {
      const a = h.an, s0 = a.scale, y0 = a.y; let t = 0, trin = 0; const s = { p: 0, f: 0.15 }; a.z = n.z + 0.01;
      h.med((dt) => { t += dt; if (t < 1.1) { const k = t / 1.1; a.scale = s0 * (1 - 0.22 * k); a.y = y0 + (n.y - 156 * n.scale - y0) * k; a.x = n.x - 74 * n.scale; a.rot = Math.sin(t * 17) * 0.07; if (Math.floor(t * 7) !== trin) { trin = Math.floor(t * 7); sfx.tick(); } return false; } if (t < 1.5) { a.rot = 0; a.x = n.x + (-74 + 40 * ((t - 1.1) / 0.4)) * n.scale; return false; } if (!s.p) { sfx.slide(false); h.a.react('cheer', 1.2); } glid(a, dt, s, 4); a.scale = s0 * (0.78 + 0.22 * clamp(s.p)); return s.p > 1.4; }, () => { a.scale = s0; a.y = n.y + 10; sfx.boing(); fx.puff(a.x, a.y, h.dag.sne ? '#ffffff' : '#fff3dc', 8); h.a.react('cheer', 1.4); snak('hub.igen'); });
    }));
  };
}

// ---- Ønskebrønden: en mønt i, et ønske op ----
function broenden(h: Hub) {
  h.optaget.push([0.865, 0.7]); const st = { m: 0, s: 0 }; let op: 'and' | 'froe' | 'gave' | 'sok' | 'fisk' = 'sok'; const n: Liv = ting(h, 'broend', { u: 0.885, v: 0.71, k: 0.96, w: 130, h: 170, hy: -76 }, (g, l) => {
    still(g, 'broend', 180, 190, 20, (q) => { shadow(q, 0, 3, 72, 0.24); for (const s of [-1, 1]) clay(q, box(s * 48 - 6, -140, 12, 110, 4), '#a8744e', -140, -30, 2); fill(q, oval(0, -50, 54, 14), '#4a4468'); clay(q, path((p) => { p.moveTo(-60, -52); p.quadraticCurveTo(0, -28, 60, -52); p.lineTo(56, -4); p.quadraticCurveTo(0, 14, -56, -4); p.closePath(); }), '#b9b4c6', -52, 8, 5); for (const [x, y] of [[-34, -28], [-4, -22], [28, -28], [-20, -8], [12, -6], [40, -12]]) line(q, 'rgba(90,80,120,.25)', 3, (p) => p.roundRect(x - 13, y - 7, 26, 14, 5)); });
    line(g, '#e8d2a8', 3.5, (q) => { q.moveTo(0, -128); q.lineTo(0, -62 + (1 - st.s) * 20 - st.s * 32); }); if (st.s > 0.02) { g.save(); g.beginPath(); g.rect(-80, -200, 160, 152); g.clip(); g.translate(0, -54 + (1 - st.s) * 62 - st.s * 14); if (op === 'gave' || op === 'sok' || op === 'fisk') { g.translate(0, -14); g.scale(0.52, 0.52); ikon(g, op, 0.6); } else { g.scale(0.3, 0.3); dyret(g, 'hub.br' + op, op === 'and' ? 'svane' : 'froe', { t: l.t, happy: true, open: 0.6 }, 0.4); } g.restore(); }
    still(g, 'broendtag', 180, 190, 0, (q) => { clay(q, path((p) => { p.moveTo(-76, -134); p.lineTo(-6, -180); p.quadraticCurveTo(0, -184, 6, -180); p.lineTo(76, -134); p.quadraticCurveTo(80, -124, 70, -124); p.lineTo(-70, -124); p.quadraticCurveTo(-80, -124, -76, -134); }), '#ff9a3d', -182, -124, 5); if (h.dag.sne === 1) hue(q, 0, -160, 40); });
    if (st.m > 0) { g.translate(0, -60 - Math.sin(st.m * Math.PI) * 110); g.scale(Math.cos(st.m * 20), 1); clay(g, circle(0, 0, 13), '#ffcb3a', -13, 13, 2); }
  }, (['froe', 'gave', 'sok', 'and', 'fisk'] as const).map((o) => () => moent(o)));
  const moent = (o: typeof op) => { if (st.s || st.m) { sfx.plop(); return; } sfx.pick(); void h.tween(st, { m: 1 }, 0.7, ease.lin).then(() => { st.m = 0; sfx.plop(); bell(1300, 0.2, 0.15); return h.wait(0.6); }).then(() => { op = o; if (o === 'froe') sfx.quack(); else sfx.magic(); return h.tween(st, { s: 1 }, 0.6, ease.back); }).then(() => { if (o === 'gave') { flok(h, n.x, n.y - 110, 'sommerfugl', 6, 40); snak('hub.oenske'); } else if (o === 'sok') snak('hub.sok'); return h.wait(1.8); }).then(() => h.tween(st, { s: 0 }, 0.4, ease.in)).then(() => { st.s = 0; }); };
}

// ---- Bønnestagen: vokser helt op i skyerne, og der bor en ----
function boennestagen(h: Hub) {
  h.optaget.push([1.6, 0.52]); const st = { v: husk.boenne, haand: 0 }, H = 0.52 * h.h, n: Liv = ting(h, 'boenne', { u: 1.6, v: 0.52, k: 1, w: 120, h: 150, hy: -50 }, (g, l) => {
    const k = 1 / n.scale, top = 34 + st.v * (H * k - 34), X = (y: number) => Math.sin(y * 0.026) * 13 * Math.min(1, y / 90) + Math.sin(l.t * 1.2 + y * 0.01) * (y / 160); shadow(g, 0, 3, 56, 0.22);
    line(g, '#3f9e52', 14, (q) => { q.moveTo(0, -10); for (let y = 10; y <= top; y += 12) q.lineTo(X(y), -y); }); line(g, '#5fc36a', 7, (q) => { q.moveTo(-2, -10); for (let y = 10; y <= top; y += 12) q.lineTo(X(y) - 2, -y); });
    for (let i = 0, y = 40; y < top; i++, y += 38) { const d = i % 2 ? 1 : -1; g.save(); g.translate(X(y), -y); g.scale(d, 1); leaf(g, 0, 0, -0.5 + Math.sin(l.t * 1.5 + i) * 0.1, 1.15, i % 3 ? '#4fbf63' : '#6cd07a'); if (i % 4 === 3) { g.translate(14, 16); for (let b = 0; b < 3; b++) clay(g, circle(4 + b * 3, b * 11, 7), '#8be07a', b * 11 - 7, b * 11 + 7, 2); } g.restore(); }
    if (st.v < 0.98) { g.save(); g.translate(X(top), -top); g.rotate(Math.sin(l.t * 2) * 0.1); leaf(g, 0, 0, -1.1, 1, '#6cd07a'); g.scale(-1, 1); leaf(g, 0, 0, -1.1, 1, '#6cd07a'); g.restore(); }
    // Øverst: skyen med den venlige kæmpes hånd
    if (st.v > 0.9) { g.save(); g.translate(X(top), -top + 34); if (st.haand > 0) { g.save(); g.translate(-6, 26 - 20 * st.haand); g.scale(st.haand, st.haand); g.rotate(Math.sin(l.t * 9) * 0.18); clay(g, box(-22, -8, 44, 64, 18), '#b48cf0', -8, 56, 4); for (const [a, b, r] of [[-26, 54, -0.5], [-10, 70, -0.15], [8, 72, 0.12], [24, 62, 0.4]]) { g.save(); g.translate(a * 0.7, b); g.rotate(-r); clay(g, box(-7, -8, 14, 34, 7), '#ffd2b0', -8, 26, 2); g.restore(); } clay(g, circle(0, 56, 23), '#ffd2b0', 33, 79, 4); g.restore(); } for (const [x, y, r] of [[-56, 0, 26], [-24, -12, 34], [18, -10, 36], [54, 2, 26], [0, 10, 30]]) fill(g, circle(x, y - 14, r), '#ffffff'); g.restore(); }
    still(g, 'boennejord', 130, 40, 16, (q) => { clay(q, path((p) => { p.moveTo(-56, 4); p.quadraticCurveTo(-34, -26, 0, -28); p.quadraticCurveTo(34, -26, 56, 4); p.closePath(); }), '#a8744e', -28, 4, 4); for (const [x, y] of [[-24, -10], [6, -18], [24, -6]]) fill(q, circle(x, y, 4), '#c9905f'); });
  }, [() => vand()]);
  const vand = () => {
    if (husk.boenne >= 1) { if (Math.random() < 0.3) { sfx.slide(false); husk.boenne = 0; void h.tween(st, { v: 0 }, 1.1, ease.in); return; } kaempe(); return; }
    husk.boenne = Math.min(1, husk.boenne + 0.25); sfx.grow(); for (let i = 0; i < 8; i++) fx.emit({ x: n.x + rand(40, -40), y: n.y - 150, vy: 200, g: 500, life: 0.5, kind: 'drop', size: 13, color: '#6cc4ef' }); void h.tween(st, { v: husk.boenne }, 1, ease.elastic).then(() => { if (husk.boenne === 1) kaempe(); });
  };
  const kaempe = () => { if (st.haand > 0) return; sfx.moo(); void h.tween(st, { haand: 1 }, 0.5, ease.back).then(() => { if (!fund(h, 'hub.boenne', n.x, 90)) snak('hub.kaempe'); for (let i = 0; i < 3; i++) void h.wait(0.3 + i * 0.3).then(() => { const x = n.x + rand(110, -110); fx.sparkle(x, 120, '#ffcb3a', 6, 120); voks(h, x, h.h * rand(0.66, 0.6)); }); return h.wait(2.4); }).then(() => h.tween(st, { haand: 0 }, 0.4, ease.in)); };
}

// ---- Fem blomster, der synger. I rækkefølge bliver de til en melodi ----
function blomsterne(h: Hub) {
  let naeste = 1, sidst = 0; for (let i = 1; i <= 5; i++) { const u = 1.075 + i * 0.043, v = 0.965 - (i % 2) * 0.018; h.optaget.push([u, v]); const n = sangblomst(h, u * h.w, v * h.h, i, 1.42); n.z = Z(n.y, h.h); const f = n.onDown!; n.onDown = () => { f(); if (h.t - sidst > 6) naeste = 1; sidst = h.t; if (i === naeste) { if (naeste++ === 5) { naeste = 1; sang(); } } else naeste = i === 1 ? 2 : 1; }; }
  const sang = () => { const B = h.nodes.filter((q) => q.tag === 'liv:blomst') as Liv[]; [1, 2, 3, 4, 5, 5, 3, 1].forEach((t, i) => void h.wait(0.5 + i * 0.22).then(() => { sfx.count(t); const b = B[t - 1]; b.poke(9); b.glad = 0.6; flok(h, b.x, b.y - 70, 'node', 1, 6); })); void h.wait(2.4).then(() => { h.a.react('cheer', 2); if (!fund(h, 'hub.melodi', 1.2 * h.w, 0.85 * h.h)) snak('hub.sang'); }); };
}

// ---- Postkassen og sneglen, der kommer med breve ----
function posten(h: Hub) {
  h.optaget.push([1.31, 0.66]); let flag = 0; const st = { l: 0 }, n: Liv = ting(h, 'postkasse', { u: 1.305, v: 0.665, k: 0.92, w: 90, h: 130, hy: -58 }, (g) => { still(g, 'post', 120, 130, 12, (q) => { shadow(q, 0, 2, 34, 0.22); clay(q, box(-7, -60, 14, 62, 4), '#a8744e', -60, 2, 3); clay(q, path((p) => { p.moveTo(-34, -56); p.lineTo(-34, -88); p.arc(-4, -88, 30, Math.PI, 0); p.lineTo(34, -88); p.lineTo(34, -56); p.closePath(); }), PAL.red, -118, -56, 5); fill(q, path((p) => { p.moveTo(-34, -56); p.lineTo(-34, -88); p.arc(-10, -88, 24, Math.PI, 0); p.lineTo(14, -56); p.closePath(); }), 'rgba(120,20,40,.2)'); fill(q, box(-26, -92, 32, 7, 3), '#5a2a40'); if (h.dag.sne === 1) hue(q, 0, -108, 28); }); g.save(); g.translate(34, -84); g.rotate(-flag * 1.5); clay(g, box(-3, -4, 26, 8, 3), PAL.yellow, -4, 4, 1.5); clay(g, box(14, -14, 14, 12, 3), PAL.yellow, -14, -2, 1.5); g.restore(); if (st.l > 0) { g.translate(-10, -92 - st.l * 40); g.rotate(st.l * 0.3); g.scale(st.l, st.l); brev(g); } }, [
    () => { flag = flag ? 0 : 1; sfx.creak(); }, () => { sfx.pop(); void h.tween(st, { l: 1 }, 0.5, ease.back).then(() => { fx.hearts(n.x, n.y - 130, 6); snak('hub.brev'); return h.wait(1.6); }).then(() => h.tween(st, { l: 0 }, 0.3)); }, () => { sfx.pop(); for (let i = 0; i < 3; i++) flyvebrev(i); }, () => { sfx.ding(); titut(h, n.x, n.y - 60 * n.scale, 'killing', { s: 0.36, z: n.z - 0.01, op: 92 }); },
  ]);
  const flyvebrev = (i: number) => { let t = 0; const b = h.add((g) => { for (const s of [-1, 1]) { g.save(); g.scale(s, 0.4 + Math.abs(Math.sin(h.t * 14)) * 0.6); clay(g, oval(30, -14, 18, 10, -0.5), '#ffffff', -26, 0, 2); g.restore(); } brev(g); }, { x: n.x, y: n.y - 90, z: 2.4, hitW: 80, hitH: 60, bag: true, scale: 0.2 }); void h.tween(b, { scale: 0.9 }, 0.3, ease.back); b.update = (dt) => { t += dt; b.x += Math.sin(t * 2 + i * 2) * 150 * dt; b.y -= (50 + i * 16) * dt; if (t > 5) b.alpha -= dt * 2; if (b.alpha <= 0) b.dead = true; }; b.onDown = () => { sfx.pop(); fx.hearts(b.x, b.y, 7); b.dead = true; }; };
  // Sneglen har travlt. Tryk, og den gemmer sig eller får turbo
  h.optaget.push([1.02, 0.88], [1.11, 0.88], [1.2, 0.88], [1.27, 0.88]); let skal = 0, turbo = 0; const s: Liv = ting(h, 'snegl', { u: 1.0, v: 0.895, k: 0.92, w: 100, h: 80, hy: -28 }, (g, l) => { const k = 1 - clamp(skal) * 0.9, w = Math.sin(l.t * 5) * 3; if (turbo > 0) g.rotate(-0.1); shadow(g, 0, 2, 42, 0.2); clay(g, path((p) => { p.moveTo(-44 * k, 2); p.quadraticCurveTo(-30, -16, 10, -14); p.quadraticCurveTo((34 + w) * k, -14, (36 + w) * k, -36 * k); p.quadraticCurveTo((60 + w) * k, -44 * k, (58 + w) * k, -14 * k); p.quadraticCurveTo((52 + w) * k, 4, 20, 4); p.closePath(); }), '#ffd9a8', -40, 4, 3); if (k > 0.5) { for (const d of [0, 14]) { line(g, '#ffd9a8', 4, (q) => { q.moveTo(40 + d + w, -36); q.lineTo(40 + d * 1.3 + w, -52); }); fill(g, circle(40 + d * 1.3 + w, -54, 4), '#3b2f4a'); } mouth(g, 50 + w, -22, 8, 0); } clay(g, circle(-8, -30, 27), '#ff9fc4', -57, -3, 4); line(g, 'rgba(180,60,110,.4)', 4.5, (q) => { for (let a = 0; a < 12; a += 0.3) q.lineTo(-8 + Math.cos(a) * (22 - a * 1.75), -30 + Math.sin(a) * (22 - a * 1.75)); }); g.translate(-10, -64); g.scale(0.72, 0.72); brev(g); }, [
    () => { skal = 1.6; sfx.squeak(); }, () => { turbo = 2.2; sfx.whoosh(); sfx.giggle(); }, () => { fx.hearts(s.x, s.y - 50, 4); sfx.coo(); snak('hub.ih'); },
  ]);
  mere(s, (dt) => { skal -= dt; turbo -= dt; if (skal > 0) return; s.x += (turbo > 0 ? 230 : 9) * dt; if (turbo > 0 && Math.random() < 0.5) fx.puff(s.x - 40, s.y - 6, '#fff3dc', 1); if (s.x > 1.66 * h.w) { s.x = 0.88 * h.w; s.alpha = 0; } s.alpha = Math.min(1, s.alpha + dt); });
}
const brev = (g: import('../engine/scene').G) => { clay(g, box(-24, -16, 48, 32, 4), '#fffaf0', -16, 16, 2); line(g, '#d8c9b8', 3, (q) => { q.moveTo(-21, -13); q.lineTo(0, 4); q.lineTo(21, -13); }); fill(g, circle(0, 3, 6), PAL.red); };

// ---- Karrusellen (16 blomster) ----
function karrusellen(h: Hub) {
  h.optaget.push([1.555, 0.76], [1.5, 0.76], [1.61, 0.76]); let fart = 0.35, vil = 0.35, v = 0, sang = 0; const N = Object.values(PONIES).slice(0, 5), kande = [PAL.red, PAL.yellow, PAL.blue, PAL.pink, PAL.green, PAL.purple], n: Liv = ting(h, 'karrusel', { u: 1.555, v: 0.74, k: 0.94, w: 210, h: 230, hy: -104 }, h.stempel(() => n, 270, 260, 34, (g) => {
    still(g, 'karbund', 260, 50, 30, (q) => { shadow(q, 0, 8, 126, 0.24); clay(q, oval(0, -4, 112, 28), '#ff8fba', -32, 24, 6); clay(q, oval(0, -14, 104, 24), '#fff0f6', -38, 10, 4); }); clay(g, box(-13, -176, 26, 164, 6), '#ffcb3a', -176, -12, 3);
    const R = N.map((p, i) => ({ p, i, a: v + (i / N.length) * TAU })).sort((a, b) => Math.sin(a.a) - Math.sin(b.a)); for (const { p, i, a } of R) { const x = Math.cos(a) * 82, y = -14 + Math.sin(a) * 16, op = Math.sin(v * 3 + i * 2) * 9 - 14, k = 0.27 + Math.sin(a) * 0.035; line(g, '#ffe9a8', 4, (q) => { q.moveTo(x, -172); q.lineTo(x, y); }); g.save(); g.translate(x, y + op); g.scale(k * (Math.sin(a) > 0 ? -1 : 1), k); const glad = fart > 1; g.translate(0, -90); sprite(g, `hub.karpony${i}${glad}`, 330, 300, (q) => { q.translate(0, 90); pony(q, { t: 1 + i, seed: i, happy: glad, air: true }, p); }, 0.42); g.restore(); }
    for (let i = 0; i < 8; i++) { const a0 = -118 + i * 29.5; clay(g, path((q) => { q.moveTo(a0, -166); q.lineTo(a0 + 29.5, -166); q.arc(a0 + 14.75, -164, 14.75, 0, Math.PI); q.closePath(); }), kande[(((i + Math.floor(v * 3)) % 6) + 6) % 6], -168, -148, 2); }
    still(g, 'kartag', 260, 260, 0, (q) => { clay(q, path((p) => { p.moveTo(-122, -164); p.quadraticCurveTo(-60, -196, 0, -238); p.quadraticCurveTo(60, -196, 122, -164); p.quadraticCurveTo(0, -150, -122, -164); }), '#ff6f78', -238, -158, 6); for (const s of [-1, 1]) fill(q, path((p) => { p.moveTo(s * 74, -160); p.quadraticCurveTo(s * 34, -196, 0, -236); p.quadraticCurveTo(s * 18, -196, s * 26, -157); p.closePath(); }), '#fffaf0'); clay(q, circle(0, -242, 11), '#ffcb3a', -253, -231, 3); });
  }, () => (fart > 0.6 ? 2 : 3)), [() => { vil = 2.8; sang = 3.4; }, () => { vil = -2.4; sang = 3.4; sfx.giggle(); }, () => { vil = 5; sang = 4; sfx.slide(); void h.wait(2.6).then(() => flok(h, n.x, n.y - 200, 'boble', 6, 80)); }]);
  let node = 0; mere(n, (dt) => { sang -= dt; if (sang <= 0) vil = 0.35; fart += (vil - fart) * Math.min(1, dt * 1.5); v += fart * dt; if (sang > 0 && Math.floor(sang * 5) !== node) { node = Math.floor(sang * 5); const M = [0, 4, 7, 4, 5, 9, 12, 9, 7, 4, 2, 7]; bell(523 * 2 ** (M[node % 12] / 12), 0.16, 0, 0.5); } }); h.lamper.push({ x: n.x, y: n.y - 130, r: 170 });
}

// ---- Gaver ----
function trampolinen(h: Hub) {
  h.optaget.push([1.42, 0.945], [1.35, 0.97], [1.47, 0.97]); let hop = 0; const st = { d: 0 }, n: Liv = ting(h, 'trampolin', { u: 1.41, v: 0.955, k: 0.92, w: 190, h: 90, hy: -30 }, (g) => { still(g, 'tramp', 230, 60, 24, (q) => { shadow(q, 0, 6, 108, 0.24); for (const x of [-78, -30, 30, 78]) clay(q, box(x - 5, -30, 10, 36 - Math.abs(x) * 0.12, 4), '#8d86a8', -30, 6, 2); clay(q, oval(0, -32, 100, 27), '#3f9cf0', -59, -5, 5); }); fill(g, oval(0, -32 + st.d * 7, 80, 19 + st.d * 6), '#4a3f73'); g.save(); g.globalAlpha *= 0.35; line(g, '#fff', 3, (q) => q.ellipse(0, -32 + st.d * 7, 56, 12 + st.d * 4, 0, 0, TAU)); g.restore(); }, [() => op()]);
  const op = () => { if (hop > 0) { hop = Math.min(hop + 1, 7); sfx.boing(); return; } void h.wait(0.02).then(() => h.gaa(n.x, n.y + 6, () => {
    const a = h.an, y0 = n.y - 28 * n.scale; let y = 0, v = -460, n1 = 0; hop = 1; a.z = n.z + 0.01; sfx.boing(); h.med((dt) => { v += 1250 * dt; y += v * dt; if (y > 0) { y = 0; n1++; st.d = 1; void h.tween(st, { d: 0 }, 0.35, ease.elastic); sfx.boing(); fx.puff(a.x, y0, '#fffaf0', 4); if (n1 > hop + 2) return true; v = -(430 + Math.min(hop, 7) * 95); h.a.react('cheer', 0.9); if (hop > 3) { void h.tween(a, { rot: a.rot + TAU }, 0.8, ease.inOut).then(() => { a.rot = 0; }); fx.sparkle(a.x, y0 - 160, '#ffd75e', 8, 220); } } a.x = n.x; a.y = y0 + y; return false; }, () => { hop = 0; a.x = n.x + 110; a.y = n.y + 8; h.a.react('cheer', 1); });
  })); };
}
function boblemaskinen(h: Hub) {
  h.optaget.push([1.675, 0.7]); let t = 0, stor = 0; const n: Liv = ting(h, 'boblemaskine', { u: 1.685, v: 0.7, k: 0.85, w: 120, h: 120, hy: -50 }, (g, l) => { const b = t > 0 ? Math.sin(l.t * 40) * 1.5 : 0; g.translate(b, 0); still(g, 'boble', 150, 120, 14, (q) => { shadow(q, 0, 2, 58, 0.22); clay(q, box(-50, -66, 100, 68, 16), '#ff8fba', -66, 2, 6); clay(q, box(-20, -92, 40, 32, 8), '#ffcb3a', -92, -60, 3); clay(q, path((p) => { p.moveTo(-12, -90); p.lineTo(12, -90); p.lineTo(30, -114); p.lineTo(-30, -114); p.closePath(); }), '#3f9cf0', -114, -90, 3); clay(q, circle(28, -20, 11), '#4fbf63', -31, -9, 2); }); eyes(g, -8, -38, 26, 6, { happy: t > 0 }); mouth(g, -8, -24, 14, t > 0 ? 0.6 : 0); }, [() => { t = 3; }, () => { stor = 1; t = 0.2; sfx.blow(); }, () => { t = 1; const p = pick(['gris', 'killing', 'kanin'] as const); iBoble(p); }]);
  mere(n, (dt) => { t -= dt; if (t > 0 && Math.random() < dt * 9) { flok(h, n.x, n.y - 118 * n.scale, 'boble', 1, 10); } if (stor) { stor = 0; iBoble(null); } });
  const iBoble = (id: 'gris' | 'killing' | 'kanin' | null) => { const b = h.add((g) => { if (id) { g.save(); g.translate(0, 34); g.scale(0.4, 0.4); dyret(g, 'hub.bob' + id, id, { t: h.t, happy: true, air: true }, 0.45); g.restore(); } const k = 1 + Math.sin(h.t * 3) * 0.04; g.scale(k, 2 - k); fill(g, circle(0, 0, 56), 'rgba(200,238,255,.35)'); line(g, 'rgba(255,255,255,.9)', 4, (q) => q.arc(0, 0, 56, 0, TAU)); gloss(g, -22, -26, 14, 8, -0.7, 0.8); }, { x: n.x, y: n.y - 118, z: 2.4, scale: 0.1, hitW: 130, hitH: 130, bag: true }); sfx.blow(); void h.tween(b, { scale: 1.1 }, 0.9, ease.back); let l = 0; b.update = (dt) => { l += dt; b.y -= 48 * dt; b.x += Math.sin(l * 1.4) * 40 * dt; if (b.y < -90) b.dead = true; }; b.onDown = () => { sfx.pop(); fx.puff(b.x, b.y, '#d9f2ff', 14); b.dead = true; if (id) { sfx.giggle(); const x = b.x, y = b.y, d = h.add((g) => { g.scale(0.4, 0.4); dyret(g, 'hub.bob' + id, id, { t: h.t, happy: true, air: true }, 0.45); }, { x, y: y + 34, z: 2.4 }); void h.tween(d, { y: Math.max(y + 60, h.h * 0.7) }, 0.6, ease.in).then(() => { sfx.boing(); fx.hearts(d.x, d.y - 60, 4); return h.tween(d, { alpha: 0 }, 0.6, ease.lin, 1); }).then(() => { d.dead = true; }); } }; };
}
/** Hundehvalpen følger Agnes overalt. */
function hunden(h: Hub) {
  let glad = 0, d = 1, gaar = false, grav = 0; const n = liv(h, 'hund', (g, l) => { g.scale(d, 1); if (grav > 0) g.rotate(Math.sin(l.t * 22) * 0.12); dyret(g, 'hub.hund', 'hund', { t: l.t, walk: gaar ? 1 : 0, happy: glad > 0, open: glad > 0 ? 0.6 : 0 }, 0.55); }, { x: h.an.x + 90, y: h.an.y + 24, s: 0.48, z: Z(h.an.y + 24, h.h), w: 170, h: 190, hy: -84 }, [
    () => { sfx.woof(); glad = 1.6; fx.hearts(n.x, n.y - 90, 4); }, () => { sfx.woof(); glad = 1.4; void h.tween(n, { rot: TAU }, 0.7, ease.inOut).then(() => { n.rot = 0; }); }, () => { grav = 1.6; sfx.snap(); void h.wait(1.5).then(() => { const b = h.add((g) => { g.rotate(0.5); clay(g, box(-16, -5, 32, 10, 5), '#fff6e6', -5, 5, 2); for (const x of [-16, 16]) for (const y of [-5, 5]) clay(g, circle(x, y, 7), '#fff6e6', y - 7, y + 7, 1.5); }, { x: n.x + 26, y: n.y - 10, z: 2.2, scale: 0.2 }); void h.tween(b, { scale: 1, y: n.y - 60 }, 0.4, ease.back).then(() => h.wait(1.4)).then(() => { b.dead = true; sfx.munch(); glad = 1; }); }); }, () => { glad = 1; sfx.woof(); snak('hub.se'); },
  ]);
  mere(n, (dt) => { glad -= dt; grav -= dt; if (grav > 0 && Math.random() < 0.5) fx.emit({ x: n.x, y: n.y - 6, vx: rand(160, -160), vy: rand(-120, -280), g: 900, size: 11, color: '#a8744e', life: 0.6 }); const a = h.an, tx = a.x + (n.x < a.x ? -92 : 92), ty = Math.max(a.y + 16, h.h * 0.47), l = Math.hypot(tx - n.x, ty - n.y); if (Math.abs(a.x - n.x) > h.w * 1.1) { n.x = a.x < n.x ? h.camX + h.w + 60 : h.camX - 60; } gaar = grav <= 0 && l > (gaar ? 8 : 70); if (gaar && !h.optagetAf) { const s = Math.min(l, clamp(l * 2.2, 160, 760) * dt); d = tx > n.x ? 1 : -1; n.x += ((tx - n.x) / l) * s; n.y += ((ty - n.y) / l) * s; } n.y = Math.min(n.y, h.h * 0.99); n.z = Z(n.y, h.h); n.scale = 0.48 * dyb(n.y / h.h); });
}
