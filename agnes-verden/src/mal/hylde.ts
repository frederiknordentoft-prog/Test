import type { G, Scene } from '../engine/scene';
import { fx, starPath } from '../engine/particles';
import { INK, PAL, blinkAt, box, circle, clay, eyes, fill, gloss, line, mouth, oval, path, poly, shadow, sprite } from '../art/kit';
import { bell, hiss, sfx, tone } from '../engine/audio';
import { TAU, clamp, dark, ease, light, pick, rand } from '../engine/util';
import { dyret, fald, flok, liv, type Liv, type Svar } from '../liv';
import { fund } from '../hemmeligheder';
import { REGNBUE, regnbue } from './pensler';

/** Hylden over papiret: alt på den lever, men ingenting på den kan røre tegningen. */
export function sneglen(g: G, t: number, regn: number, gaa: number) {
  const s = Math.sin(t * 5) * gaa, krop = path((p) => { p.moveTo(-38, 0); p.quadraticCurveTo(-30, -12, 6, -12); p.lineTo(20, -12); p.bezierCurveTo(24, -26, 20, -38, 32, -40); p.bezierCurveTo(48, -40, 48, -22, 44, -10); p.quadraticCurveTo(42, 0, 30, 0); p.closePath(); }); g.save(); g.scale(1 + s * 0.05, 1);
  for (const x of [30, 42]) { line(g, '#e8b98a', 4, (q) => { q.moveTo(x, -36); q.lineTo(x + (x - 34) * 0.6 + s * 2, -52); }); fill(g, circle(x + (x - 34) * 0.6 + s * 2, -53, 4.4), INK); fill(g, circle(x + (x - 34) * 0.6 + s * 2 - 1.4, -54.500, 1.5), '#fff'); }
  clay(g, krop, '#f0c89c', -40, 0, 4); line(g, INK, 2.6, (q) => { q.moveTo(35, -23); q.quadraticCurveTo(40, -18, 45, -24); }); fill(g, circle(32, -22, 4), 'rgba(255,120,140,.4)');
  clay(g, circle(-8, -27, 25), regn > 0.5 ? PAL.pink : '#b78be0', -52, -2, 5); if (regn > 0.5) REGNBUE.forEach((c, i) => fill(g, circle(-8, -27, 23 - i * 3.2), c)); else line(g, '#8d5fc0', 4, (q) => { for (let a = 0; a < 11; a += 0.3) q.lineTo(-8 + Math.cos(a) * a * 1.7, -27 + Math.sin(a) * a * 1.7); }); gloss(g, -17, -40, 6, 4, -0.6, 0.6); g.restore();
}
export function klatten(g: G, t: number, c: string, glad: number, look = { x: 0, y: 0 }) {
  const b = Math.sin(t * 3) * 1.6; shadow(g, 0, 1, 34, 0.2);
  const p = path((q) => { q.moveTo(-34, 0); q.bezierCurveTo(-44, -8, -34, -18, -26, -18); q.bezierCurveTo(-28, -40 - b, -14, -54 - b, 2, -50 - b); q.bezierCurveTo(20, -50 - b, 26, -32, 24, -20); q.bezierCurveTo(36, -22, 44, -6, 34, 0); q.closePath(); }); clay(g, p, c, -54, 0, 6); gloss(g, -10, -40 - b, 7, 4, -0.5, 0.7); eyes(g, 0, -28 - b * 0.6, 20, 6, { happy: glad > 0.1, blink: blinkAt(t, 2), look }, true); mouth(g, 0, -16, 13, glad);
}
const krukke = (g: G) => { const p = path((q) => { q.moveTo(-26, -42); q.lineTo(26, -42); q.lineTo(22, 0); q.quadraticCurveTo(0, 5, -22, 0); q.closePath(); }); clay(g, p, '#7fc4e8', -42, 2, 5); line(g, 'rgba(255,255,255,.75)', 4, (q) => { for (let i = 0; i <= 8; i++) q.lineTo(-22 + i * 5.5, i % 2 ? -26 : -18); }); };
const blyant = (g: G, c: string, op: number, glad: boolean) => { clay(g, box(-8, -36, 16, 60, 3), c, -36, 24, 3); fill(g, poly(-8, -36, 0, -56, 8, -36), '#f7dcb4'); fill(g, poly(-3.2, -48, 0, -56, 3.2, -48), dark(c, 0.1)); eyes(g, 0, -24, 8, 2.4, { happy: glad }); mouth(g, 0, -17, 5, op); };
const tuben = (g: G, c: string, klem: number) => { shadow(g, 0, 1, 24, 0.2); const w = 17 - klem * 7; clay(g, path((p) => { p.moveTo(-14, -12); p.bezierCurveTo(-w - 3, -26, -w, -44, -18, -58); p.lineTo(18, -58); p.bezierCurveTo(w, -44, w + 3, -26, 14, -12); p.closePath(); }), '#f4f1f8', -58, -12, 4); fill(g, path((p) => { p.moveTo(-15.5, -22); p.lineTo(-w - 0.5, -42); p.lineTo(w + 0.5, -42); p.lineTo(15.5, -22); p.closePath(); }), c); clay(g, box(-19, -64, 38, 9, 3), '#d7d2e2', -64, -55, 2); clay(g, box(-9, -12, 18, 12, 3), c, -12, 0, 2); };

/** Leddukke af træ, som tegnere har stående. v = arme, ben og hovedets hældning. */
function dukken(g: G, v: number[], glad: number) {
  const T = '#e2b27c', M = '#c98f55'; shadow(g, 0, 1, 24, 0.22); clay(g, box(-19, -7, 38, 8, 3), M, -7, 1, 2); line(g, '#a9714b', 3, (q) => { q.moveTo(0, -6); q.lineTo(0, -28); });
  const lem = (x: number, y: number, a: number, l: number, w: number) => { g.save(); g.translate(x, y); g.rotate(a); for (const k of [0, 1]) clay(g, box(-w / 2, k * l * 0.52, w, l * 0.5, w / 2), T, 0, l, 1); fill(g, circle(0, l * 0.51, w * 0.42), M); fill(g, circle(0, l * 1.06, w * 0.55), T); g.restore(); };
  lem(-6, -30, v[2], 22, 6.5); lem(6, -30, v[3], 22, 6.5); lem(-10, -51, v[0], 20, 5.5); lem(10, -51, v[1], 20, 5.5); clay(g, box(-11, -54, 22, 15, 7), T, -54, -39, 2); clay(g, box(-8.5, -39, 17, 11, 5), T, -39, -28, 2); fill(g, circle(0, -39.5, 4), M);
  g.save(); g.translate(0, -55); g.rotate(v[4]); clay(g, oval(0, -9, 8.5, 10), T, -19, 1, 2); eyes(g, 0, -10, 7, 1.7, { happy: glad > 0.1 }); if (glad > 0.1) mouth(g, 0, -5.5, 4, 0.5); g.restore();
}
export function hylde(s: Scene, x0: number, y: number, bred: number) {
  const X = (k: number) => x0 + bred * k, st = { regn: 0, klat: PAL.blue as string, kat: '', vand: '#bfe6f7', lys: 0 };
  const hop: Svar = (n) => { const y0 = n.y; sfx.boing(); void s.tween(n, { y: y0 - 26 }, 0.16).then(() => s.tween(n, { y: y0 }, 0.26, ease.bounce)); };
  const straale = (x: number, y1: number, c: () => string, n = 16) => { for (let i = 0; i < n; i++) void s.wait(i * 0.03).then(() => fx.emit({ x: x + rand(4, -4), y: y1, vx: rand(70, -70), vy: rand(-150, -260), g: 620, life: rand(0.9, 0.6), size: rand(17, 9), color: c(), kind: 'drop', drag: 0.8 })); };

  // Farveblyanterne i krukken: hver har sin tone
  const F = [PAL.red, PAL.yellow, PAL.green, PAL.purple], op = F.map(() => 0), syng = (i: number, at = 0) => { bell(523 * 2 ** ([0, 4, 7, 12][i] / 12), 0.3, at); void s.wait(at).then(() => { op[i] = 1; }); };
  const bl = liv(s, 'blyanter', (g, n) => { shadow(g, 0, 1, 34, 0.2); F.forEach((c, i) => { op[i] = Math.max(0, op[i] - 0.03); g.save(); g.translate((i - 1.5) * 12.5, -30 - op[i] * 15); g.rotate((i - 1.5) * 0.1); blyant(g, c, op[i], n.glad > 0); g.restore(); }); krukke(g); }, { x: X(0.06), y, z: 2, s: 0.86, w: 84, h: 88, hy: -42 }, [
    () => [0, 1, 2, 3].forEach((i) => syng(i, i * 0.14)), () => [3, 2, 1, 0, 3].forEach((i, k) => syng(i, k * 0.12)), (n) => { [0, 2, 3].forEach((i) => syng(i)); fx.sparkle(n.x, n.y - 80, '#ffd75e', 8, 160); }, (n) => { const c = pick(F); sfx.pop(); fald(s, n.x + rand(20, -20), n.y - 70, s.h * 0.98, (g) => { g.rotate(0.8); blyant(g, c, 0.4, true); }, () => sfx.giggle()); },
  ]); void bl;

  // Killingen, der sover på hylden
  liv(s, 'kat', (g, n) => { const vaagen = n.t < 1.2 || n.glad > 0 || n.on > n.t; g.save(); g.scale(0.4, 0.4); if (st.kat) { g.save(); g.translate(0, -90); g.scale(1.35, 1.35); g.globalAlpha *= 0.55; REGNBUE.forEach((c, i) => fill(g, circle(0, 0, 74 - i * 10), i % 2 ? light(c, 0.2) : c)); g.restore(); } dyret(g, 'mal-kat', 'killing', { t: n.t, sit: true, asleep: !vaagen, happy: n.glad > 0, open: n.glad > 0 ? 0.6 : 0, look: s.finger && vaagen ? { x: clamp((s.finger.x - n.x) / 200, -1, 1), y: clamp((s.finger.y - n.y) / 200, -1, 1) } : undefined }, 0.5); g.restore(); if (!vaagen && n.t % 2.6 < 1.4) { const p = (n.t % 2.6) / 1.4; g.save(); g.globalAlpha *= Math.sin(p * Math.PI); fill(g, circle(26 + p * 12, -58 - p * 14, 3 + p * 4), 'rgba(255,255,255,.95)'); g.restore(); } }, { x: X(0.18), y, z: 2, w: 84, h: 80, hy: -40 }, [
    (n) => { n.on = n.t + 5; sfx.meow(); }, (n) => { n.on = n.t + 5; sfx.purr(); fx.hearts(n.x, n.y - 60, 4); }, (n, q) => { n.on = n.t + 4; hop(n, q); }, (n) => { n.on = n.t + 5; sfx.giggle(); void s.tween(n, { rot: n.rot + TAU }, 0.6, ease.inOut).then(() => { n.rot = 0; }); },
  ], (n) => { n.on = n.t + 7; st.kat = '1'; void s.wait(6).then(() => { st.kat = ''; }); sfx.meow(); sfx.magic(); REGNBUE.forEach((c, i) => fx.sparkle(n.x, n.y - 44, c, 5, 160 + i * 34)); fund(s, 'mal.kat', n.x, n.y - 40); });

  // Tre tuber med maling
  ([['roed', PAL.red], ['gul', PAL.yellow], ['blaa', PAL.blue]] as const).forEach(([navn, c], i) => liv(s, 'tube-' + navn, (g, n) => { sprite(g, 'mal-tube' + c + Math.round(clamp(n.glad) * 6), 60, 90, (q) => { q.translate(0, 38); tuben(q, c, Math.round(clamp(n.glad) * 6) / 6); }); }, { x: X(0.295) + i * 44, y: y - 38, z: 2 + i * 0.01, w: 44, h: 76 }, [
    (n) => { sfx.prut(); straale(n.x, n.y - 30, () => c); }, (n) => { sfx.splash(); straale(n.x, n.y - 30, () => light(c, rand(0.5)), 26); }, (n, q) => { hop(n, q); fx.puff(n.x, n.y, light(c, 0.4), 5); }, (n) => { sfx.pop(); for (let k = 0; k < 4; k++) fx.emit({ x: n.x, y: n.y - 34, vx: rand(90, -90), vy: rand(-170, -240), life: 1.2, size: 24, color: c, kind: 'heart', drag: 0.5 }); },
  ], (n) => { sfx.prut(); sfx.giggle(); straale(n.x, n.y - 30, () => pick(REGNBUE), 34); }));

  // Farveklatten skifter farve, hver gang den bliver rørt
  liv(s, 'klat', (g, n) => klatten(g, n.t, st.klat, n.glad, s.finger ? { x: clamp((s.finger.x - n.x) / 200, -1, 1), y: clamp((s.finger.y - n.y) / 200, -1, 1) } : undefined), { x: X(0.545), y, z: 2, w: 84, h: 66, hy: -28 }, [
    (n) => { st.klat = pick([PAL.pink, PAL.green, PAL.orange]); sfx.plop(); fx.puff(n.x, n.y - 30, st.klat, 6); }, (n, q) => { st.klat = pick([PAL.purple, PAL.yellow]); hop(n, q); }, (n) => { st.klat = pick([PAL.blue, PAL.red]); sfx.burp(); fx.emit({ x: n.x, y: n.y - 50, vy: -80, life: 1.2, size: 30, color: light(st.klat, 0.3), kind: 'smoke' }); }, () => { st.klat = pick(REGNBUE); [0, 5, 9].forEach((k, i) => tone(300 * 2 ** (k / 12), { type: 'triangle', dur: 0.14, vol: 0.2, at: i * 0.11 })); },
  ], (n) => { sfx.pop(); sfx.giggle(); for (let i = 0; i < 5; i++) { const c = REGNBUE[(i * 2) % 7], m = s.add((g) => klatten(g, s.t + i, c, 1), { x: n.x, y: n.y, z: 3, scale: 0.2 }), v = (i - 2) * 46; void s.tween(m, { scale: 0.5 }, 0.3); void s.tween(m, { x: n.x + v, y: n.y - 34 }, 0.2).then(() => s.tween(m, { y: n.y }, 0.25, ease.bounce)).then(() => s.wait(1.6 + i * 0.1)).then(() => s.tween(m, { x: n.x, scale: 0.1 }, 0.3, ease.in)).then(() => { m.dead = true; sfx.gulp(); }); } fund(s, 'mal.klat', n.x, n.y - 30); });

  // Penslerne i vandglasset
  liv(s, 'glas', (g, n) => { shadow(g, 0, 1, 30, 0.2); for (const [i, c] of [PAL.pink, PAL.blue, PAL.orange].entries()) { g.save(); g.translate((i - 1) * 9, -18); g.rotate((i - 1) * 0.24 + Math.sin(n.t * 9 + i) * 0.14 * n.glad); clay(g, box(-3.5, -46, 7, 56, 3), '#d99a5c', -46, 10, 1); clay(g, box(-5, -54, 10, 10, 2), '#c8d3e6', -54, -44, 1); fill(g, path((p) => { p.moveTo(-5.5, -53); p.quadraticCurveTo(-8, -66, 0, -72); p.quadraticCurveTo(8, -66, 5.5, -53); p.closePath(); }), c); g.restore(); }
    const p = path((q) => { q.moveTo(-23, -44); q.lineTo(23, -44); q.lineTo(20, 0); q.lineTo(-20, 0); q.closePath(); }); fill(g, p, 'rgba(255,255,255,.42)'); g.save(); g.clip(p); g.globalAlpha *= 0.72; fill(g, box(-30, -30 + Math.sin(n.t * 2) * 1.5, 60, 40, 0), st.vand); g.restore(); line(g, 'rgba(255,255,255,.95)', 3, (q) => { q.moveTo(-23, -44); q.lineTo(-20, 0); q.lineTo(20, 0); q.lineTo(23, -44); }); gloss(g, -14, -26, 3, 11, 0.06, 0.7); }, { x: X(0.665), y, z: 2, s: 0.84, w: 80, h: 92, hy: -42 }, [
    (n) => { st.vand = light(pick([PAL.pink, PAL.purple, PAL.blue]), 0.25); sfx.splash(); straale(n.x, n.y - 44, () => st.vand, 9); }, (n) => { sfx.plop(); st.vand = light(pick([PAL.green, PAL.yellow]), 0.25); flok(s, n.x, n.y - 50, 'boble', 5, 20); }, (n) => { [0, 7, 12].forEach((k, i) => bell(880 * 2 ** (k / 12), 0.22, i * 0.1, 0.7)); fx.sparkle(n.x, n.y - 60, '#ffffff', 7, 150); }, (n) => { sfx.splash(); fald(s, n.x, n.y - 60, s.h * 0.98, (g) => { fill(g, oval(0, 0, 17, 11), PAL.orange); fill(g, poly(12, 0, 27, -10, 27, 10), PAL.orange); fill(g, circle(-8, -2, 3), INK); }, () => sfx.plop()); },
  ], (n) => { st.vand = '#ffd75e'; sfx.magic(); flok(s, n.x, n.y - 50, 'boble', 14, 60); });

  // Tegnedukken af træ stiller sig op i en ny stilling, hver gang hun bliver rørt
  const nu = [0.3, -0.3, 0.12, -0.12, 0], maal = [...nu], stil = (n: Liv, a: number[]) => { a.forEach((v, i) => { maal[i] = v; }); [0, 0.06, 0.13].forEach((at) => tone(rand(900, 620), { to: 420, dur: 0.05, vol: 0.2, at })); n.on = n.t; };
  liv(s, 'dukke', (g, n) => { const vild = n.on > n.t; nu.forEach((v, i) => { nu[i] += ((vild ? Math.sin(n.t * 13 + i * 1.9) * 1.7 : maal[i]) - v) * 0.2; }); dukken(g, nu, n.glad); }, { x: X(0.772), y, z: 2, w: 58, h: 78, hy: -38 }, [
    (n) => stil(n, [2.6, -2.6, 0.5, -0.5, 0]), (n) => stil(n, [1.5, 1.5, 0, -0.7, 0.3]), (n) => stil(n, [-0.8, 0.8, 0.9, -0.9, 0]), (n, q) => { stil(n, [2.8, -0.4, 0.1, -0.1, -0.25]); hop(n, q); }, (n) => stil(n, [0.6, -2.2, -0.2, -1.1, 0.35]),
  ], (n) => { n.on = n.t + 2.4; [0, 4, 7, 4, 0, 4, 7, 12].forEach((k, i) => bell(523 * 2 ** (k / 12), 0.2, i * 0.15, 0.4)); fx.sparkle(n.x, n.y - 50, '#ffd75e', 9, 200); });

  // Sneglen kravler frem og tilbage og efterlader et glimtende spor
  const sn = { v: 1, x: X(0.9), fart: 9, spor: [] as { x: number; t: number; c: string }[] }, snegl: Liv = liv(s, 'snegl', (g, n) => { for (const p of sn.spor) { g.save(); g.globalAlpha *= clamp((p.t - n.t + 3.2) / 3.2) * 0.8; fill(g, oval(p.x - n.x, 1, 7, 3), p.c); g.restore(); } g.scale(sn.v, 1); sneglen(g, n.t, st.regn, n.glad > 0.7 ? 0 : 1); }, { x: sn.x, y, z: 2.4, w: 92, h: 70, hy: -28 }, [
    () => { sn.v *= -1; sfx.giggle(); }, (n, q) => hop(n, q), (n) => { sfx.coo(); fx.hearts(n.x, n.y - 50, 3); }, () => { sn.fart = 130; hiss(500, { to: 1600, dur: 0.5, vol: 0.2 }); void s.wait(1.2).then(() => { sn.fart = 9; }); },
  ], (n) => { st.regn = 1; sn.fart = 190; sfx.magic(); sfx.neigh(); fx.sparkle(n.x, n.y - 30, '#ffd75e', 18, 300); void s.wait(3).then(() => { sn.fart = 9; }); void s.wait(14).then(() => { st.regn = 0; }); fund(s, 'mal.snegl', n.x, n.y - 30); });
  const trin = snegl.update; snegl.update = (dt) => { trin?.(dt); const a = X(0.865), b = X(0.955); if (snegl.glad < 0.75 || sn.fart > 20) snegl.x += sn.v * sn.fart * dt; if (snegl.x < a) { snegl.x = a; sn.v = 1; } if (snegl.x > b) { snegl.x = b; sn.v = -1; } const l = sn.spor.at(-1); if (!l || Math.abs(l.x - snegl.x) > 9) sn.spor.push({ x: snegl.x, t: snegl.t, c: st.regn ? regnbue(snegl.x * 2) : 'rgba(255,255,255,.9)' }); sn.spor = sn.spor.filter((p) => snegl.t - p.t < 3.2); };
}
/** Bordet, væggen og hylden bag det hele. */
export function vaerksted(g: G, w: number, h: number, y: number) {
  const gr = g.createLinearGradient(0, 0, 0, y); gr.addColorStop(0, '#cdeee6'); gr.addColorStop(1, '#e6f7ee'); g.fillStyle = gr; g.fillRect(0, 0, w, y + 10); for (let x = 18; x < w; x += 46) { g.globalAlpha = 0.5; g.fillStyle = '#ffffff'; g.save(); g.translate(x, 20 + ((x / 46) % 2 | 0) * 26); starPath(g, 6, 0.5); g.fill(); g.restore(); } g.globalAlpha = 1;
  const b = g.createLinearGradient(0, y, 0, h); b.addColorStop(0, '#ffe3bd'); b.addColorStop(1, '#ffd2a0'); g.fillStyle = b; g.fillRect(0, y + 8, w, h); g.globalAlpha = 0.16; for (let k = y + 40; k < h; k += 58) line(g, '#a9714b', 3, (q) => { q.moveTo(0, k); q.bezierCurveTo(w * 0.3, k + 16, w * 0.6, k - 14, w, k + 6); }); g.globalAlpha = 1;
  for (const [x, yy, r, c] of [[0.035, 0.52, 20, PAL.pink], [0.085, 0.6, 9, PAL.pink], [0.11, 0.47, 12, PAL.blue], [0.02, 0.7, 13, PAL.yellow]] as const) { g.globalAlpha = 0.35; fill(g, path((p) => { for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, q = r * (0.8 + ((i * 7) % 4) * 0.12); p.lineTo(w * x + Math.cos(a) * q, h * yy + Math.sin(a) * q); } p.closePath(); }), c); g.globalAlpha = 1; }
  g.fillStyle = 'rgba(110,64,28,.18)'; g.fillRect(0, y + 14, w, 12); clay(g, box(-12, y, w + 24, 16, 5), '#d99a5c', y, y + 16, 3);
}
