import type { G } from '../engine/scene';
import { fx, heartPath, starPath } from '../engine/particles';
import { bell, hiss, sfx, tone } from '../engine/audio';
import { TAU, clamp, ease, lerp, light, rand } from '../engine/util';
import { PAL, box, circle, clay, fill, gloss, line, oval, path, poly, shadow, sprite } from '../art/kit';
import { FUR, type Mood } from '../art/venner';
import { store } from '../store';
import { ball, me, mini, shoutLines, zoom, type Sit, type Venner } from './venner';

/** Syv situationer mere: at turde, at ville det samme, at slå sig, at være ny, at sige undskyld, at begynde i skole og at stå i regnen. */
export type NyId = 'genert' | 'bamse' | 'slag' | 'ny' | 'undskyld' | 'skole' | 'regn';
export const NYE: Record<NyId, Sit> = {
  genert: { who: 'kanin', feel: ['bange'], good: ['foelg', 'vink'], bad: 'hej', treat: 'kanin' },
  bamse: { who: 'raev', feel: ['vred'], good: ['ur', 'te'], bad: 'riv', treat: 'raev' },
  slag: { who: 'hund', feel: ['ked'], good: ['plaster', 'puste'], bad: 'hop', treat: 'stjerne' },
  ny: { who: 'egern', feel: ['bange', 'ked'], good: ['bold', 'navn'], bad: 'kig', treat: 'egern' },
  undskyld: { who: 'raev', feel: ['ked'], good: ['okay', 'mal'], bad: 'ryg', treat: 'hjerte' },
  skole: { who: 'gris', feel: ['bange', 'glad'], good: ['foelg', 'med'], bad: 'gem', treat: 'bog' },
  regn: { who: 'killing', feel: ['ked', 'vred'], good: ['paraply', 'blad'], bad: 'sjask', treat: 'blomst' },
};
export const NY_EFTER: Partial<Record<NyId, Mood>> = { genert: 'bange', skole: 'bange' };

export function bygNy(v: Venner, id: NyId) {
  const x = v.cx, y = v.gy, A = v.air;
  if (id === 'genert') {
    v.actor('elin', x - 330); v.actor('kanin', x - 130, { mood: 'bange' }); for (const [w, o] of [['egern', 130], ['killing', 330]] as const) v.actor(w, x + o, { s: 1.25, y: y - 12, z: 20, face: o > 200 ? -1 : 1 }).l.happy = true;
    v.prop((g) => busk(g), { x: x - 130, y: y + 22, z: 27 }); const b = v.prop((g) => { g.scale(0.7, 0.7); ball(g, v.t * 3); }, { x: x + 230, y: y - 60, z: 21 }); b.update = () => { const k = (v.t * 0.8) % 2, u = k < 1 ? k : 2 - k; b.x = x + 180 + u * 100; b.y = y - 60 - Math.sin(u * Math.PI) * 90; };
    v.prop((g) => { if (A.shout > 0) shoutLines(g, v.t, A.shout); }, { x: x - 250, y: y - 200, z: 30 });
  } else if (id === 'bamse') {
    v.actor('elin', x - 385, { z: 20 }); v.actor('killing', x - 150, { mood: 'vred' }); v.actor('raev', x + 150, { mood: 'vred', face: -1 }); A.jerk = 1;
    v.prop((g) => { g.translate(Math.sin(v.t * 9) * 10 * A.jerk, 0); g.rotate(Math.sin(v.t * 9) * 0.1 * A.jerk); bamse(g, 1 + A.jerk * 0.12, A.split); }, { x, y: y - 78, z: 27, tag: 'bamsen' });
    v.prop((g) => { if (A.u > 0) { g.scale(A.u, A.u); timeglas(g, v.t); } }, { x: x + 330, y: y - 90, z: 26 }); v.prop((g) => { if (A.v > 0) { g.globalAlpha *= A.v; testel(g); } }, { x, y: y + 26, z: 28 });
  } else if (id === 'slag') {
    v.actor('elin', x - 230); const h = v.actor('hund', x + 90, { mood: 'ked' }); v.prop((g) => loebehjul(g), { x: x + 300, y: y + 4, z: 22 });
    v.prop((g) => { g.scale(1.3, 1.3); if (A.u < 0.5) { fill(g, oval(0, 0, 13, 9), '#ff9db0'); for (const o of [-5, 0, 5]) line(g, '#e0607a', 2.4, (q) => { q.moveTo(o - 3, 4); q.lineTo(o + 3, -4); }); } if (A.u > 0) { g.scale(2 - A.u, 2 - A.u); g.globalAlpha *= A.u; plaster(g); } }, { x: x + 64, y: y - 34, z: 27, tag: 'knaeet' }).update = function () { const p = v.props[1]; p.x = h.node.x - 34; p.y = h.node.y - 20; };
  } else if (id === 'ny') {
    v.prop((g) => maal(g), { x: x + 350, y: y - 30, z: 16 }); v.actor('kanin', x - 10, { s: 1.3 }).l.happy = true; v.actor('gris', x + 210, { s: 1.25, face: -1 }).l.happy = true; v.actor('egern', x - 300, { mood: 'bange', face: 1 });
    const b = v.prop((g) => ball(g, v.t * 4), { x: x + 100, y: y - 38, z: 26 }); b.update = () => { if (A.u > 0) return; const u = Math.sin(v.t * 2.2) * 0.5 + 0.5; b.x = lerp(x + 45, x + 150, u); b.y = y - 38 - Math.sin(u * Math.PI) * 46; };
    v.prop((g) => { if (A.v <= 0) return; g.rotate(Math.sin(v.t * 3) * 0.4); efteraarsblad(g); }, { x: x - 300, y: y - 420, z: 28 });
  } else if (id === 'undskyld') {
    v.prop((g) => staffeli(g, A.u, v.t), { x: x + 20, y: y - 6, z: 20 }); v.actor('raev', x - 215, { mood: 'ked' }); v.actor('pindsvin', x + 240, { s: 1.55, face: -1 }); v.prop((g) => { g.rotate(1.35); maling(g); }, { x: x - 95, y: y + 6, z: 26 });
  } else if (id === 'skole') {
    v.prop((g) => skole(g, v.t, A.v), { x: x + 290, y: y - 24, z: 15 }); v.actor('elin', x - 290); v.actor('gris', x - 60, { mood: 'bange' });
    v.prop((g) => taske(g, A.u, v.t), { x: x + 85, y: y + 10, z: 26, tag: 'tasken' });
  } else {
    A.cold = 0.4; v.prop((g) => { fill(g, oval(0, 0, 120, 22), 'rgba(110,180,235,.75)'); fill(g, oval(-20, -4, 60, 9), 'rgba(255,255,255,.5)'); }, { x: x - 90, y: y + 24, z: 19 });
    v.actor('elin', x - 285); v.actor('killing', x + 120, { mood: 'ked' }); const p = v.prop((g) => { g.scale(1 + A.u * 0.35, 1 + A.u * 0.35); paraply(g); }, { x: x - 235, y: y - 180, z: 27, tag: 'paraplyen' }); p.update = () => { p.x = v.acts[0].node.x + 50 + A.u * 34; p.y = v.acts[0].node.y - 150 - A.u * 36; };
    v.prop((g) => { if (A.v > 0) { g.rotate(-0.12 + Math.sin(v.t * 2) * 0.03); kaempeblad(g); } }, { x: x + 120, y: y - 700, z: 26 });
    v.prop((g) => { for (let i = 0; i < 46; i++) { const k = (v.t * 1.5 + i * 0.377) % 1, rx = 230 + ((i * 197) % (v.w - 240)), ry = 90 + k * (y - 90); if (A.u > 0.4 && ry > y - 330 && Math.abs(rx - v.props[1].x) < 175) continue; if (A.v > 0.6 && ry > y - 290 && Math.abs(rx - (x + 120)) < 170) continue; line(g, 'rgba(150,205,250,.85)', 4.5, (q) => { q.moveTo(rx, ry); q.lineTo(rx - 5, ry + 24); }); } }, { z: 29 });
    v.prop((g) => { for (const [o, s] of [[-250, 1.4], [60, 1.8], [330, 1.3]]) { g.save(); g.translate(x + o + Math.sin(v.t * 0.7 + o) * 10, 62); g.scale(s, s); fill(g, path((q) => { for (const [a, b, r] of [[-62, 6, 32], [-20, -12, 44], [34, -8, 40], [70, 10, 26], [0, 14, 36]]) { q.moveTo(a + r, b); q.arc(a, b, r, 0, TAU); } }), '#aab4d0'); g.restore(); } }, { z: 28 });
  }
}

export async function spilNy(v: Venner, key: string) {
  const A = v.air, [a, b, c, d] = v.acts, x = v.cx, y = v.gy, P = v.props;
  switch (key) {
    case 'genert.foelg':
      await v.walk(a, x - 215, 0.6); a.face = 1; v.calm(b); b.l.look = { x: 0.7, y: -0.5 }; sfx.coo(); await v.wait(0.4); void v.tween(P[0], { alpha: 0.35 }, 0.4); void v.walk(a, x - 130, 0.9); await v.walk(b, x - 5, 0.9); a.face = b.face = 1; void v.tween(P[0], { alpha: 1 }, 0.3);
      for (const q of [c, d]) { q.face = -1; q.node.poke(8); } sfx.pop(); P[1].update = undefined; void v.tween(P[1], { x: x + 385, y: y - 26 }, 0.3); void v.walk(c, x + 180, 0.4).then(() => { c.face = -1; }); await v.wait(0.5); d.face = -1; v.feelGood(b); a.e!.react('cheer', 9); await v.wait(0.6); break;
    case 'genert.vink':
      a.e!.react('wave', 9); sfx.pop(); await v.wait(0.7); P[1].update = undefined; void v.tween(P[1], { x: x + 330, y: y - 26 }, 0.4); for (const q of [c, d]) { q.face = -1; q.node.poke(9); } sfx.giggle(); await v.wait(0.4); void v.walk(c, x + 60, 0.9); await v.walk(d, x + 210, 1); v.calm(b); b.l.look = { x: 0.8, y: 0 }; await v.wait(0.4); void v.tween(P[0], { alpha: 0.3 }, 0.3); await v.walk(b, x - 60, 0.4); v.feelGood(b); break;
    case 'genert.hej':
      a.loud = true; void v.tween(A, { shout: 1.3 }, 0.2, ease.back); tone(420, { to: 560, type: 'sawtooth', dur: 0.5, vol: 0.12 }); await v.wait(0.35); b.node.poke(12); sfx.whoosh(); await v.tween(b.node, { scale: 0.86, y: y + 14 }, 0.16, ease.in); for (const q of [c, d]) { q.l.happy = false; q.node.poke(6); } await v.wait(0.5); void v.tween(A, { shout: 0 }, 0.3); a.loud = false; a.e!.react('think', 4);
      for (let i = 0; i < 2; i++) { await v.tween(b.node, { scale: 0.96 }, 0.35); await v.wait(0.25); sfx.boing(); await v.tween(b.node, { scale: 0.86 }, 0.12); } break;
    case 'bamse.ur':
      A.jerk = 0; v.calm(b, c); void v.tween(A, { u: 1 }, 0.4, ease.back); sfx.pop(); void v.walk(c, x + 200, 0.4).then(() => { c.face = 1; }); await v.tween(P[0], { x: x - 95, y: y - 70 }, 0.5); b.l.happy = true; sfx.coo(); await v.wait(0.9); sfx.ding(); await v.tween(P[1], { rot: Math.PI }, 0.4, ease.inOut); c.face = -1; b.l.happy = false; await v.tween(P[0], { x: x + 145, y: y - 70 }, 0.55, ease.inOut); v.feelGood(c); b.l.happy = true; await v.wait(0.6); break;
    case 'bamse.te':
      A.jerk = 0; v.calm(b, c); void v.walk(b, x - 175, 0.3).then(() => { b.face = 1; }); void v.walk(c, x + 175, 0.3).then(() => { c.face = -1; }); await v.tween(P[0], { y: y - 52 }, 0.35, ease.back); sfx.pop(); void v.tween(A, { v: 1 }, 0.4); bell(1050, 0.2); await v.wait(0.4); v.feelGood(b, c); for (let i = 0; i < 3; i++) { sfx.munch(); P[0].poke(5); await v.wait(0.4); } a.e!.react('cheer', 9); break;
    case 'bamse.riv':
      void v.tween(A, { jerk: 2 }, 0.4); for (let i = 0; i < 4; i++) { tone(160 + i * 40, { to: 220 + i * 50, dur: 0.12, vol: 0.25, type: 'sawtooth' }); await v.wait(0.16); } A.jerk = 0; hiss(900, { to: 300, dur: 0.25, vol: 0.5 }); void v.tween(A, { split: 1 }, 0.35, ease.out); for (let i = 0; i < 16; i++) fx.emit({ x: x + rand(30, -30), y: y - 90, vx: rand(260, -260), vy: rand(-120, -420), life: rand(1.4, 0.8), size: rand(22, 12), color: '#fffaf0', kind: 'smoke' });
      void v.tween(b.node, { x: x - 225, rot: -0.5 }, 0.35, ease.out); void v.tween(P[0], { y: y - 40 }, 0.4, ease.in); await v.tween(c.node, { x: x + 270, rot: 0.5 }, 0.35, ease.out); a.e!.react('think', 5); b.mood = c.mood = 'ked'; await v.wait(0.5); void v.tween(b.node, { rot: 0 }, 0.3); await v.tween(c.node, { rot: 0 }, 0.3); void v.tween(A, { cold: 0.7 }, 0.6); await v.wait(0.9); break;
    case 'slag.plaster': await v.walk(a, x - 60, 0.7); a.e!.react('point', 2); sfx.snap(); await v.tween(A, { u: 1 }, 0.5, ease.back); fx.sparkle(P[1].x, P[1].y, '#ffd75e', 10); a.e!.react('idle', 9); v.calm(b); b.l.look = { x: -0.3, y: 0.9 }; await v.wait(0.6); v.feelGood(b); sfx.woof(); await v.wait(0.5); break;
    case 'slag.puste': await v.walk(a, x - 65, 0.7); for (let i = 0; i < 2; i++) { hiss(900, { to: 500, dur: 0.7, vol: 0.25, q: 0.6 }); for (let j = 0; j < 7; j++) fx.emit({ x: a.node.x + 60, y: y - 120 + j * 5, vx: rand(120, 50), vy: rand(90, 40), life: 0.8, size: rand(15, 8), color: '#eaf6ff', kind: 'smoke' }); await v.wait(0.85); if (!i) v.calm(b); } v.feelGood(b); sfx.woof(); await v.wait(0.5); break;
    case 'slag.hop': a.e!.react('point', 9); await v.wait(0.3); for (let i = 0; i < 3; i++) { await v.hop(b, b.node.x + 34, y, 0.3, 60); b.node.rot = i % 2 ? -0.15 : 0.18; fx.sparkle(b.node.x - 30, y - 20, '#ff8a5e', 6, 180); tone(520, { to: 760, dur: 0.12, vol: 0.2 }); } await v.tween(b.node, { rot: 0 }, 0.2); b.l.sit = true; a.e!.react('think', 5); void v.tween(A, { cold: 0.7 }, 0.6); await v.wait(0.9); break;
    case 'ny.bold': {
      a.face = -1; a.node.poke(7); A.u = 1; sfx.boing(); const p = { k: 0 }, x0 = P[1].x; P[1].update = () => { P[1].x = lerp(x0, x - 235, p.k); P[1].y = y - 38 - Math.sin(p.k * Math.PI) * 70; }; await v.tween(p, { k: 1 }, 0.7, ease.lin); v.calm(c); c.l.look = { x: 0.6, y: 0.6 }; await v.wait(0.45); c.node.poke(12); tone(180, { to: 90, dur: 0.15, vol: 0.5 });
      p.k = 0; P[1].update = () => { P[1].x = lerp(x - 235, x + 350, p.k); P[1].y = y - 38 - Math.sin(p.k * Math.PI) * 250 - p.k * 40; }; void v.walk(b, x + 150, 0.4); a.face = b.face = 1; await v.tween(p, { k: 1 }, 0.8, ease.lin); P[1].update = undefined; P[1].z = 17; sfx.yes(); fx.confetti?.(x + 340, y - 160); v.feelGood(c); a.node.poke(8); b.node.poke(8); await v.walk(c, x - 170, 0.5); break;
    }
    case 'ny.navn': A.u = 1; void v.tween(P[1], { y: y - 38 }, 0.2); void v.walk(b, x - 25, 0.9); await v.walk(a, x - 185, 0.7); a.face = -1; sfx.coo(); a.node.poke(6); await v.wait(0.35); v.calm(c); c.node.poke(6); sfx.pop(); await v.wait(0.35); v.feelGood(c); for (let i = 0; i < 2; i++) { void v.hop(a, a.node.x, a.node.y, 0.35, 40); void v.hop(b, b.node.x, b.node.y, 0.35, 40); await v.hop(c, c.node.x, y, 0.35, 40); } break;
    case 'ny.kig': { c.l.look = { x: 0.8, y: 0.2 }; for (let i = 0; i < 4; i++) { sfx.boing(); (i % 2 ? b : a).node.poke(6); await v.wait(0.35); } A.v = 1; void v.tween(A, { cold: 0.8 }, 1); await v.tween(P[2], { y: y - 262, x: x - 292 }, 1.1, ease.inOut); c.node.poke(5); sfx.plop(); c.mood = 'ked'; await v.wait(0.9); break; }
    case 'undskyld.okay': await v.walk(b, x - 100, 1); b.face = -1; b.node.poke(6); sfx.coo(); await v.wait(0.3); v.calm(a); a.l.look = { x: 0.6, y: 0.8 }; await v.wait(0.4); fx.hearts(x - 155, y - 170, 6); b.l.happy = true; v.feelGood(a); for (let i = 0; i < 2; i++) { void v.hop(a, a.node.x, y, 0.36, 44); await v.hop(b, b.node.x, y, 0.36, 44); } break;
    case 'undskyld.mal': v.calm(a); void v.walk(a, x - 175, 0.4); await v.walk(b, x + 185, 0.4); b.face = -1; for (let i = 0; i < 4; i++) { (i % 2 ? a : b).node.poke(5); hiss(1700, { to: 2300, dur: 0.12, vol: 0.2 }); void v.tween(A, { u: (i + 1) / 4 }, 0.3, ease.back); await v.wait(0.4); } sfx.magic(); fx.sparkle(x + 20, y - 200, '#8fd0ff', 16); b.l.happy = true; v.feelGood(a); await v.wait(0.6); break;
    case 'undskyld.ryg': b.face = 1; b.node.poke(6); await v.walk(b, x + 340, 0.8); b.face = 1; void v.tween(A, { cold: 1 }, 0.8); a.l.sit = true; await v.wait(1.1); break;
    case 'skole.foelg': void v.tween(P[1], { alpha: 0 }, 0.3); await v.walk(a, x - 178, 0.6); v.calm(b); b.l.look = { x: 0.6, y: -0.4 }; v.hug = [b, a]; await v.tween(A, { arm: 1 }, 0.25); void v.tween(A, { v: 1 }, 0.8); bell(880, 0.5); bell(660, 0.5, 0.35); a.e!.react('walk', 9); b.l.walk = 1; void v.tween(a.node, { x: x + 80 }, 1.3, ease.inOut); await v.tween(b.node, { x: x + 200 }, 1.3, ease.inOut); v.hug = null; b.l.walk = 0; v.feelGood(b, a); await v.wait(0.5); break;
    case 'skole.med': a.e!.react('point', 2); await v.wait(0.3); sfx.pop(); P[1].poke(10); await v.tween(A, { u: 1 }, 0.5, ease.back); v.calm(b); b.face = 1; b.l.look = { x: 0.8, y: 0.4 }; await v.wait(0.4); sfx.giggle(); v.feelGood(b); fx.hearts(P[1].x, y - 130, 5); await v.wait(0.6); break;
    case 'skole.gem': {
      const q = P[1]; a.e!.react('think', 5); sfx.whoosh(); void v.tween(q, { x: x - 60, y: y - 250, scale: 2.35 }, 0.4, ease.out); await v.wait(0.4); await v.tween(q, { y: y - 12 }, 0.2, ease.in); tone(200, { to: 120, dur: 0.2, vol: 0.4 }); b.node.poke(8); q.poke(8); await v.wait(0.4);
      for (let i = 0; i < 4; i++) { const n = q.x + 55; sfx.tick(); void v.tween(b.node, { x: n }, 0.24); await v.tween(q, { x: n, rot: i % 2 ? 0.07 : -0.07 }, 0.24); } tone(150, { to: 70, dur: 0.25, vol: 0.6 }); fx.sparkle(q.x + 90, y - 150, '#ffcb3a', 12, 240); q.poke(12); void v.tween(b.node, { x: x + 100 }, 0.25, ease.out); await v.tween(q, { x: x + 100, rot: -0.2 }, 0.25, ease.out); await v.tween(q, { rot: 0 }, 0.3, ease.back); await v.wait(0.7); break;
    }
    case 'regn.paraply': await v.walk(a, x - 20, 0.9); a.face = 1; sfx.pop(); await v.tween(A, { u: 1 }, 0.5, ease.back); v.calm(b); b.l.look = { x: -0.3, y: -0.8 }; void v.tween(A, { cold: 0.1 }, 0.6); await v.wait(0.6); v.feelGood(b); await v.wait(0.5); break;
    case 'regn.blad': a.e!.react('point', 9); A.v = 0.5; sfx.slide(false); await v.tween(P[2], { y: y - 205 }, 0.8, ease.out); A.v = 1; b.node.poke(6); sfx.plop(); v.calm(b); b.l.look = { x: 0, y: -0.9 }; void v.tween(A, { cold: 0.15 }, 0.6); await v.wait(0.6); v.feelGood(b); await v.wait(0.4); break;
    case 'regn.sjask': await v.hop(a, x - 90, y + 6, 0.55, 190); hiss(700, { to: 2400, dur: 0.5, vol: 0.5 }); sfx.splash?.(); for (let i = 0; i < 30; i++) fx.emit({ x: x - 90 + rand(60, -60), y: y + 10, vx: rand(560, -260), vy: rand(-300, -760), life: rand(1.1, 0.6), size: rand(16, 7), color: '#7cc4f7', kind: 'dot' }); a.e!.react('cheer', 1.4); await v.wait(0.35); b.node.poke(14); b.mood = 'vred'; await v.wait(0.4); for (let i = 0; i < 8; i++) { await v.tween(b.node, { rot: i % 2 ? 0.1 : -0.1 }, 0.06); fx.emit({ x: b.node.x, y: y - 120, vx: rand(260, -260), vy: rand(-60, -260), life: 0.7, size: 8, color: '#a9dcfb', kind: 'dot' }); } await v.tween(b.node, { rot: 0 }, 0.1); b.mood = 'ked'; await v.wait(0.7); break;
  }
}

// ---- Rekvisitter ----
/** Et sprite med jorden som nulpunkt: dy er, hvor langt tegningen flyttes ned for at stå midt i billedet. */
const staa = (g: G, key: string, w: number, h: number, dy: number, f: (q: G) => void) => { g.save(); g.translate(0, -dy); sprite(g, key, w, h, (q) => { q.translate(0, dy); f(q); }); g.restore(); };
export const busk = (g: G) => staa(g, 'vnbusk', 260, 190, 40, (q) => { shadow(q, 0, 6, 100, 0.2); for (const [x, y, r, c] of [[-62, -34, 42, '#57b35f'], [60, -32, 42, '#4fa95a'], [0, -48, 50, '#66c06a'], [-26, -16, 34, '#5db865'], [34, -14, 34, '#66c06a']] as const) clay(q, circle(x, y, r), c, y - r, y + r, 6); for (const [x, y] of [[-50, -52], [26, -66], [66, -30], [-12, -26]]) fill(q, circle(x, y, 6), '#ff8fba'); });
/** Bamsen: s strækker armene, riv trækker den ene af. */
export function bamse(g: G, s = 1, riv = 0) {
  const c = '#c98f5a'; for (const k of [-1, 1]) { clay(g, oval(k * 20, 42, 15, 12), c, 30, 54, 3); g.save(); const af = k > 0 ? riv : 0; g.translate(k * (24 * s) + af * 74, 4 + af * 40); g.rotate(af * 1.4); if (af < 0.1) g.rotate(k * (1.12 - s) * 4); clay(g, box(k > 0 ? -4 : -40 * s, -11, 44 * s, 23, 11), c, -11, 12, 3); fill(g, circle(k * (40 * s - 9), 0, 7), '#f0d2a4'); if (af > 0.1) fill(g, circle(-6, 0, 9), '#fffaf0'); g.restore(); }
  clay(g, oval(0, 18, 27, 30), c, -12, 48, 5); fill(g, oval(0, 22, 16, 18), '#f0d2a4'); if (riv > 0.1) fill(g, circle(25, 6, 9), '#fffaf0'); for (const k of [-1, 1]) { clay(g, circle(k * 22, -46, 12), c, -58, -34, 3); fill(g, circle(k * 22, -45, 6), '#f0d2a4'); } clay(g, circle(0, -26, 30), c, -56, 4, 5); fill(g, oval(0, -16, 14, 11), '#f0d2a4'); for (const k of [-1, 1]) fill(g, circle(k * 11, -30, 4), '#3b2f4a'); fill(g, oval(0, -21, 5, 4), '#5a4358'); line(g, '#5a4358', 2.6, (q) => { q.moveTo(-5, -13); q.quadraticCurveTo(0, riv > 0.5 ? -17 : -9, 5, -13); });
}
function timeglas(g: G, t: number) { const k = (t * 0.35) % 1; for (const y of [-58, 46]) clay(g, box(-40, y, 80, 14, 7), '#d99a5f', y, y + 14, 3); const p = path((q) => { q.moveTo(-28, -46); q.lineTo(28, -46); q.bezierCurveTo(28, -14, 6, -8, 5, 0); q.bezierCurveTo(6, 8, 28, 14, 28, 46); q.lineTo(-28, 46); q.bezierCurveTo(-28, 14, -6, 8, -5, 0); q.bezierCurveTo(-6, -8, -28, -14, -28, -46); }); fill(g, p, 'rgba(225,244,255,.85)'); g.save(); g.clip(p); fill(g, box(-30, lerp(-34, -8, k), 60, 40 - k * 32, 0), '#ffcb3a'); fill(g, oval(0, 48, 30, 8 + k * 26), '#ffcb3a'); line(g, '#ffcb3a', 3, (q) => { q.moveTo(0, -4); q.lineTo(0, 46); }); g.restore(); gloss(g, -14, -30, 4, 10, 0.2, 0.7); }
function testel(g: G) { fill(g, oval(0, 6, 190, 26), 'rgba(255,170,190,.9)'); fill(g, oval(0, 4, 176, 21), '#ffe2ea'); for (const x of [-110, 0, 110]) { clay(g, oval(x, 2, 30, 8), '#ffffff', -6, 10, 2); clay(g, path((p) => { p.moveTo(x - 19, -24); p.lineTo(x + 19, -24); p.quadraticCurveTo(x + 17, 2, x, 2); p.quadraticCurveTo(x - 17, 2, x - 19, -24); }), '#8fd0ff', -24, 2, 3); fill(g, oval(x, -24, 17, 5), '#b9743f'); } }
function loebehjul(g: G) { shadow(g, 0, 4, 90, 0.2); g.rotate(-0.06); clay(g, box(-70, -26, 116, 13, 6), PAL.purple, -26, -13, 3); line(g, '#c3c9dc', 11, (q) => { q.moveTo(44, -20); q.lineTo(98, -48); }); line(g, '#5a4a63', 11, (q) => { q.moveTo(88, -74); q.lineTo(108, -26); }); for (const x of [-60, 44]) { clay(g, circle(x, -12, 18), '#5a4a63', -30, 6, 3); fill(g, circle(x, -12, 7), '#ffcb3a'); } }
function plaster(g: G) { g.save(); g.rotate(-0.35); clay(g, box(-27, -11, 54, 22, 11), '#ffc59a', -11, 11, 3); fill(g, box(-10, -9, 20, 18, 4), '#fff0dd'); g.beginPath(); starPath(g, 8); g.fillStyle = PAL.pink; g.fill(); g.restore(); }
function maal(g: G) { staa(g, 'vnmaal', 330, 280, 105, (q) => { for (let i = -5; i <= 5; i++) line(q, 'rgba(255,255,255,.65)', 3, (p) => { p.moveTo(i * 24, -210); p.lineTo(i * 24, 0); }); for (let i = 0; i < 9; i++) line(q, 'rgba(255,255,255,.65)', 3, (p) => { p.moveTo(-130, -i * 25); p.lineTo(130, -i * 25); }); line(q, '#d5dcec', 17, (p) => { p.moveTo(-132, 0); p.lineTo(-132, -212); p.lineTo(132, -212); p.lineTo(132, 0); }); line(q, '#ffffff', 12, (p) => { p.moveTo(-133, 0); p.lineTo(-133, -214); p.lineTo(131, -214); p.lineTo(131, 0); }); }); }
function efteraarsblad(g: G) { const p = path((q) => { q.moveTo(0, 26); q.bezierCurveTo(-38, 14, -36, -26, 0, -40); q.bezierCurveTo(36, -26, 38, 14, 0, 26); }); clay(g, p, '#f2994a', -40, 26, 4); line(g, '#b9602a', 4, (q) => { q.moveTo(0, 40); q.lineTo(0, -28); q.moveTo(0, 6); q.lineTo(-16, -8); q.moveTo(0, -4); q.lineTo(16, -18); }); }
function maling(g: G) { clay(g, path((p) => { p.moveTo(-26, -58); p.lineTo(26, -58); p.lineTo(21, 0); p.quadraticCurveTo(0, 8, -21, 0); p.closePath(); }), '#cfd8e6', -58, 4, 4); fill(g, oval(0, -58, 26, 9), '#4a93dc'); }
/** Tegningen på staffeliet. Pletten bliver til en hval, når u går mod 1. */
function staffeli(g: G, u: number, t: number) {
  staa(g, 'vnstaf', 330, 380, 165, (q) => { for (const s of [-1, 1]) line(q, '#c98f4f', 13, (p) => { p.moveTo(s * 46, -330); p.lineTo(s * 104, 0); }); clay(q, box(-134, -110, 268, 15, 7), '#d99a5f', -110, -95, 3); clay(q, box(-128, -306, 256, 196, 10), '#fffdf6', -306, -110, 4); fill(q, circle(88, -264, 22), '#ffcb3a'); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; line(q, '#ffcb3a', 5, (p) => { p.moveTo(88 + Math.cos(a) * 28, -264 + Math.sin(a) * 28); p.lineTo(88 + Math.cos(a) * 37, -264 + Math.sin(a) * 37); }); } fill(q, box(-122, -148, 244, 32, 6), '#8fd67d'); fill(q, box(-106, -208, 56, 62, 3), '#ff8f7a'); fill(q, poly(-114, -206, -78, -242, -42, -206), '#b5533f'); fill(q, box(-88, -176, 20, 30, 3), '#8a4a30'); });
  g.save(); g.translate(28, -190); const k = clamp(u); fill(g, path((p) => { const n = 28; for (let i = 0; i <= n; i++) { const a = (i / n) * TAU, plet = 44 + Math.sin(a * 5) * 11 + Math.sin(a * 3 + 1) * 7, rx = lerp(plet, 58, k), ry = lerp(plet * 0.86, 38 + (Math.sin(a) > 0 ? -6 : 0), k); p.lineTo(Math.cos(a) * rx, Math.sin(a) * ry); } }), '#4a93dc');
  if (k < 0.6) for (const [x, y, r] of [[62, 26, 8], [-58, 34, 7], [50, -40, 6], [-20, 58, 6]]) { g.save(); g.globalAlpha *= 1 - k * 1.6; fill(g, circle(x, y, r), '#4a93dc'); g.restore(); }
  if (k > 0.2) { const z = clamp((k - 0.2) * 1.6); g.globalAlpha *= z; fill(g, path((p) => { p.moveTo(48, -4); p.quadraticCurveTo(80, -8, 82, -36); p.quadraticCurveTo(94, -26, 104, -38); p.quadraticCurveTo(108, 8, 52, 20); }), '#4a93dc'); fill(g, oval(-12, 20, 38, 12), light('#4a93dc', 0.55)); fill(g, circle(-32, -6, 8), '#fff'); fill(g, circle(-33, -5, 4.5), '#3b2f4a'); line(g, '#244f86', 4, (q) => { q.moveTo(-50, 8); q.quadraticCurveTo(-40, 18, -26, 12); }); for (const s of [-1, 1]) line(g, '#8fd0ff', 6, (q) => { q.moveTo(-10, -40); q.quadraticCurveTo(-10 + s * 5, -66 - Math.sin(t * 6) * 4, -10 + s * 24, -58); }); } g.restore();
}
export function skole(g: G, t: number, aaben: number) {
  staa(g, 'vnskole', 420, 430, 175, (q) => { shadow(q, 0, 4, 180, 0.2); clay(q, box(-165, -230, 330, 232, 10), '#e07a5f', -230, 2, 7); for (let i = 0; i < 7; i++) for (let j = 0; j < 6; j++) if ((i * 3 + j) % 4 === 0) fill(q, box(-150 + j * 52 + (i % 2) * 18, -212 + i * 30, 26, 10, 3), 'rgba(150,50,40,.25)'); clay(q, poly(-190, -224, 0, -350, 190, -224), '#7a5aa8', -350, -224, 6); clay(q, circle(0, -262, 32), '#fffaf0', -294, -230, 4); line(q, '#5a4a63', 5, (p) => { p.moveTo(0, -262); p.lineTo(0, -282); p.moveTo(0, -262); p.lineTo(14, -254); }); for (const s of [-1, 1]) { clay(q, box(s * 108 - 34, -170, 68, 74, 10), '#fffaf0', -170, -96, 3); fill(q, box(s * 108 - 27, -163, 54, 60, 6), '#bfe6fb'); line(q, '#fffaf0', 5, (p) => { p.moveTo(s * 108, -163); p.lineTo(s * 108, -103); p.moveTo(s * 108 - 27, -133); p.lineTo(s * 108 + 27, -133); }); } clay(q, box(-50, -170, 100, 172, [50, 50, 0, 0]), '#fffaf0', -170, 2, 4); fill(q, box(-41, -160, 82, 162, [41, 41, 0, 0]), '#6a4a3a'); });
  if (aaben > 0) { const r = g.createLinearGradient(0, -160, 0, 0); r.addColorStop(0, '#fff3b8'); r.addColorStop(1, '#ffd98a'); g.save(); g.globalAlpha *= aaben; fill(g, box(-41, -160, 82, 160, [41, 41, 0, 0]), r as unknown as string); g.restore(); } clay(g, box(-41, -158, 82 * (1 - aaben * 0.78), 158, [40, 40 * (1 - aaben), 0, 0]), '#4fa7b8', -158, 0, 4); fill(g, circle(28 * (1 - aaben * 1.6), -76, 6), '#ffcb3a');
  line(g, '#c98f4f', 7, (q) => { q.moveTo(0, -346); q.lineTo(0, -404); }); clay(g, path((p) => { const b = Math.sin(t * 5) * 5; p.moveTo(3, -404); p.quadraticCurveTo(30, -412 + b, 60, -400 + b); p.lineTo(60, -368 + b); p.quadraticCurveTo(30, -378 + b, 3, -370); p.closePath(); }), '#ffcb3a', -410, -368, 3);
}
/** Skoletasken: når u er 1, kigger en lille bamse op af den. */
function taske(g: G, u: number, t: number) {
  shadow(g, 0, 2, 58, 0.2); if (u > 0.02) { g.save(); g.beginPath(); g.rect(-90, -260, 180, 172); g.clip(); g.translate(0, -100 + (1 - u) * 90 + Math.sin(t * 3) * 2); bamse(g); g.restore(); }
  line(g, '#3f7fc4', 9, (q) => { q.moveTo(-18, -96); q.quadraticCurveTo(0, u > 0.1 ? -100 : -124, 18, -96); }); clay(g, box(-52, -98, 104, 100, 26), '#4f9be8', -98, 2, 6); clay(g, box(-52, -98, 104, 44, [26, 26, 14, 14]), '#ff8fba', -98, -54, 4); clay(g, box(-36, -44, 72, 38, 12), '#6fb2f2', -44, -6, 3); clay(g, box(-8, -62, 16, 18, 5), '#ffcb3a', -62, -44, 2); g.save(); g.translate(0, -24); g.beginPath(); heartPath(g, 10); g.fillStyle = '#fffaf0'; g.fill(); g.restore();
}
function paraply(g: G) { line(g, '#c98f4f', 7, (q) => { q.moveTo(0, -80); q.lineTo(0, 58); q.arc(-11, 58, 11, 0, Math.PI); }); const C = [PAL.red, PAL.yellow, PAL.blue, PAL.green]; for (let i = 0; i < 4; i++) { const a = -120 + i * 60, b = a + 60; clay(g, path((p) => { p.moveTo(0, -158); p.bezierCurveTo(a * 0.75, -156, a, -110, a, -72); p.quadraticCurveTo((a + b) / 2, -90, b, -72); p.bezierCurveTo(b, -110, b * 0.75, -156, 0, -158); }), C[i], -158, -72, 3); } clay(g, circle(0, -160, 7), '#fffaf0', -167, -153, 2); }
function kaempeblad(g: G) { line(g, '#4f9a4a', 11, (q) => { q.moveTo(0, -52); q.quadraticCurveTo(10, 40, 40, 96); }); const p = path((q) => { q.moveTo(-160, -40); q.bezierCurveTo(-120, -130, 80, -150, 170, -52); q.bezierCurveTo(100, -24, -70, -8, -160, -40); }); clay(g, p, '#6cc65f', -130, -20, 7); line(g, '#4f9a4a', 6, (q) => { q.moveTo(-140, -46); q.quadraticCurveTo(10, -80, 148, -56); for (const x of [-80, -20, 40, 95]) { q.moveTo(x, -62); q.lineTo(x + 24, -96); } }); }

// ---- Kortene ----
const lille = (g: G, x: number, y: number, s: number, f: () => void, r = 0) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(s, s); f(); g.restore(); };
export function kortNy(g: G, key: string) {
  switch (key) {
    case 'genert.foelg': me(g, 'loeb', -34, 74, 0.5); mini(g, 'kanin', 42, 68, 0.66, { walk: 1 }); haand(g, -20, 24, 14, 32); zoom(g, -84, 50, -1); break;
    case 'genert.vink': me(g, 'wave', -52, 100, 0.62); for (const r of [20, 32]) line(g, '#ffcb3a', 6, (q) => q.arc(0, -22, r, -0.9, 0.5)); mini(g, 'egern', 56, 66, 0.5); mini(g, 'killing', 98, 68, 0.5); break;
    case 'genert.hej': me(g, 'aaben', -70, 88, 0.56); lille(g, -36, -6, 0.95, () => shoutLines(g, 0.3, 1)); lille(g, 84, 74, 0.62, () => busk(g)); break;
    case 'bamse.ur': lille(g, 0, 0, 0.95, () => timeglas(g, 1.4)); lille(g, -78, 30, 0.72, () => bamse(g)); for (const s of [0, 1]) lille(g, 82, 14, 1, () => { line(g, '#4fbf63', 9, (q) => q.arc(0, 0, 24, -2.7, -0.5)); fill(g, poly(11, -12, 35, -16, 27, 8), '#4fbf63'); }, s * Math.PI); break;
    case 'bamse.te': mini(g, 'killing', -76, 60, 0.62); mini(g, 'raev', 76, 60, 0.62, {}, null, -1); lille(g, 0, 26, 0.8, () => bamse(g)); lille(g, 0, 68, 0.6, () => testel(g)); break;
    case 'bamse.riv': mini(g, 'killing', -82, 68, 0.66, {}, null, 1, -0.18); mini(g, 'raev', 82, 68, 0.66, {}, null, -1, 0.18); lille(g, 0, 24, 0.86, () => bamse(g, 1.35)); for (const s of [-1, 1]) line(g, '#ffffff', 7, (q) => { q.moveTo(s * 24, -46); q.lineTo(s * 58, -46); q.lineTo(s * 46, -57); q.moveTo(s * 58, -46); q.lineTo(s * 46, -35); }); break;
    case 'slag.plaster': mini(g, 'hund', 46, 68, 0.76); lille(g, 25, 48, 0.9, () => plaster(g)); lille(g, -58, 0, 2.1, () => plaster(g)); break;
    case 'slag.puste': me(g, 'idle', -74, 78, 0.5); mini(g, 'hund', 68, 68, 0.72); for (const [y, l] of [[2, 30], [18, 44], [34, 26]]) line(g, '#ffffff', 7, (q) => { q.moveTo(-26, y); q.lineTo(-26 + l, y); q.arc(-26 + l, y - 7, 7, Math.PI / 2, -Math.PI * 0.6, true); }); break;
    case 'slag.hop': mini(g, 'hund', 8, 40, 0.7, {}, null, 1, 0.16); for (const x of [-34, 0, 34]) line(g, '#ffffff', 7, (q) => { q.moveTo(x + 4, 58); q.quadraticCurveTo(x + 14, 72, x + 26, 58); }); line(g, '#4fbf63', 10, (q) => { q.moveTo(-86, 40); q.lineTo(-86, -30); q.moveTo(-106, -10); q.lineTo(-86, -34); q.lineTo(-66, -10); }); break;
    case 'ny.bold': mini(g, 'kanin', -82, 68, 0.62); mini(g, 'egern', 82, 68, 0.66, {}, null, -1); lille(g, 12, 20, 0.62, () => ball(g, 0.5)); for (const [x, y] of [[-44, 34], [-28, 20], [-12, 14]]) fill(g, circle(x - 4, y, 5), '#fffaf0'); break;
    case 'ny.navn': mini(g, 'kanin', -58, 68, 0.72); mini(g, 'egern', 66, 68, 0.72, {}, null, -1); lille(g, 6, -44, 1, () => { fill(g, path((p) => { p.ellipse(0, 0, 44, 26, 0, 0, TAU); p.moveTo(-20, 18); p.lineTo(-34, 40); p.lineTo(-4, 24); }), '#ffffff'); lille(g, 0, 0, 0.2, () => mini(g, 'egern', 0, 100, 1)); }); break;
    case 'ny.kig': mini(g, 'kanin', 24, 60, 0.5); mini(g, 'gris', 96, 60, 0.46, {}, null, -1); lille(g, 60, 24, 0.4, () => ball(g, 0.5)); mini(g, 'egern', -84, 72, 0.62); line(g, 'rgba(255,255,255,.9)', 6, (q) => { q.moveTo(-34, 74); q.lineTo(-34, -60); }); break;
    case 'undskyld.okay': mini(g, 'raev', -46, 68, 0.76); mini(g, 'pindsvin', 52, 68, 0.86, {}, null, -1); line(g, FUR.raev!, 12, (q) => { q.moveTo(-28, 26); q.lineTo(6, 36); }); line(g, '#ffe3c2', 11, (q) => { q.moveTo(36, 46); q.lineTo(8, 36); }); break;
    case 'undskyld.mal': lille(g, 4, 100, 0.54, () => staffeli(g, 0, 1)); lille(g, -84, 20, 1, () => { line(g, '#c98a55', 9, (q) => { q.moveTo(-14, 44); q.lineTo(14, -26); }); clay(g, oval(20, -40, 10, 18, 0.35), '#4a93dc', -58, -22, 3); }); mini(g, 'pindsvin', 94, 72, 0.62, {}, null, -1); break;
    case 'undskyld.ryg': mini(g, 'raev', -66, 68, 0.7); mini(g, 'pindsvin', 70, 68, 0.8, { walk: 1 }, null, 1); zoom(g, 18, 50, -0.6); break;
    case 'skole.foelg': lille(g, 74, 66, 0.4, () => skole(g, 1, 1)); me(g, 'loeb', -84, 74, 0.44); mini(g, 'gris', -20, 68, 0.54, { walk: 1 }); haand(g, -72, 30, -44, 36); break;
    case 'skole.med': lille(g, 0, 70, 1.02, () => taske(g, 1, 0)); break;
    case 'skole.gem': mini(g, 'gris', 0, 72, 0.6); lille(g, 0, 54, 1.24, () => taske(g, 0, 0)); for (const s of [-1, 1]) line(g, '#ffffff', 7, (q) => { q.moveTo(s * 92, -50); q.lineTo(s * 92, -6); q.moveTo(s * 80, -18); q.lineTo(s * 92, -4); q.lineTo(s * 104, -18); }); break;
    case 'regn.paraply': me(g, 'idle', -38, 74, 0.42); mini(g, 'killing', 38, 68, 0.52); lille(g, 0, 40, 0.74, () => paraply(g)); regn(g); break;
    case 'regn.blad': mini(g, 'killing', 0, 70, 0.58); lille(g, 0, 18, 0.62, () => kaempeblad(g)); regn(g); break;
    case 'regn.sjask': me(g, 'cheer', -16, 44, 0.46); fill(g, oval(-14, 60, 74, 12), '#7cc4f7'); for (const [x, y] of [[-88, 30], [-76, 0], [54, 26], [40, -4], [76, 6]]) clay(g, circle(x, y, 8), '#7cc4f7', y - 8, y + 8, 2); mini(g, 'killing', 96, 70, 0.46); break;
  }
}
const haand = (g: G, x0: number, y0: number, x1: number, y1: number) => { line(g, store.skin, 10, (q) => { q.moveTo(x0, y0); q.lineTo(x1, y1); }); clay(g, circle(x1, y1, 8), store.skin, y1 - 8, y1 + 8, 1); };
const regn = (g: G) => { for (const [x, y] of [[-108, -60], [-104, 0], [-88, 40], [104, -56], [108, 6], [90, 44], [-70, -76], [72, -78]]) line(g, '#5fb0ee', 5, (q) => { q.moveTo(x, y); q.lineTo(x - 4, y + 18); }); };
