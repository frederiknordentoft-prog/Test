import { Node, type G, type Scene } from './engine/scene';
import { fx } from './engine/particles';
import { say, sfx, speaking, type Line } from './engine/audio';
import { PAL, box, circle, clay, eyes, fill, gloss, line, live, mouth, oval, path, poly, shadow, sprite, type Color } from './art/kit';
import { dyr, type DyrId } from './art/dyr';
import type { Life } from './art/critters';
import { butterfly, cloud, flower, moon, sun } from './art/things';
import { dayPart } from './art/places';
import { TAU, clamp, dark, ease, light, pick, rand } from './engine/util';

/**
 * Levende kulisser: alt omkring spillene kan trykkes på, og der sker noget sjovt og nyt.
 * liv() er grundstenen. Resten er færdige ting (trae, busk, vindue, lampe …), der kan stilles op i alle scener.
 * Kulisser tager aldrig et tryk fra spillets egne ting (Node.bag), og de taler kun, når ingen anden gør.
 */
export type Svar = (n: Liv, s: Scene) => void;
export class Liv extends Node {
  bag = true;
  /** 1 lige efter et tryk, falder til 0 på et sekund. */ glad = 0;
  /** Antal tryk i alt og i træk (nulstilles efter fire sekunder). */ tryk = 0; traek = 0;
  /** Fri tilstand til tegningen, fx åben/lukket. */ on = 0;
  t = 0;
}
interface Hvor { x: number; y: number; s?: number; z?: number; /** Trykfelt. */ w: number; h: number; hy?: number; rot?: number }
/**
 * En ting, der svarer. svar: mindst tre forskellige; aldrig den samme to gange i træk.
 * sjaelden sker ved hvert femte hurtige tryk og ellers cirka hver tiende gang: her bor hemmelighederne.
 */
export function liv(s: Scene, id: string, draw: (g: G, n: Liv) => void, o: Hvor, svar: Svar[], sjaelden?: Svar): Liv {
  const n = new Liv((g) => draw(g, n), { x: o.x, y: o.y, scale: o.s ?? 1, z: o.z ?? 1, rot: o.rot ?? 0, hitW: o.w, hitH: o.h, hitY: o.hy ?? 0, tag: 'liv:' + id });
  let last = -1, at = -9;
  n.update = (dt) => { n.t += dt; n.glad = Math.max(0, n.glad - dt); };
  n.onDown = () => {
    n.traek = s.t - at < 4 ? n.traek + 1 : 1; at = s.t; n.tryk++; n.glad = 1;
    if (sjaelden && (n.traek % 5 === 0 || (n.tryk > 2 && Math.random() < 0.1))) { sjaelden(n, s); return; }
    let k = Math.floor(Math.random() * svar.length); if (k === last) k = (k + 1) % svar.length; last = k; svar[k](n, s);
  };
  s.nodes.push(n); return n;
}
/** Siger kun noget, hvis ingen andre taler. Opgaven må aldrig afbrydes af en busk. */
export const snak = (l: Line) => { if (!speaking) void say(l); };

/** Et dyr med fødderne i (0, 0), forhåndstegnet så det er billigt. key skal være ens hver gang. */
export function dyret(g: G, key: string, id: DyrId, l: Life, zoom = 0.6) { g.save(); g.translate(0, -120); live(g, key, 260, 290, (q) => { q.translate(0, 120); dyr(q, id, l); }, zoom); g.restore(); }

// ---- Små gæster ----
export function fugl(g: G, t: number, c: string, flap = true) {
  const f = flap ? Math.sin(t * 22) : -0.2;
  clay(g, path((p) => { p.moveTo(-20, 2); p.lineTo(-40, -5); p.lineTo(-38, 9); p.closePath(); }), dark(c, 0.15), -6, 10, 1); clay(g, oval(0, 0, 25, 19), c, -19, 19, 3); fill(g, oval(5, 6, 15, 11), light(c, 0.55));
  clay(g, poly(22, -7, 38, -1, 22, 4), '#ffa445', -7, 4, 1); fill(g, circle(12, -6, 4.2), '#3b2f4a'); fill(g, circle(10.8, -7.4, 1.4), '#fff');
  g.save(); g.translate(-3, -3); g.scale(1, f); clay(g, path((p) => { p.moveTo(-10, 0); p.quadraticCurveTo(-12, -34, 8, -36); p.quadraticCurveTo(14, -14, 9, 0); p.closePath(); }), dark(c, 0.08), -36, 0, 2); g.restore();
}
export function bi(g: G, t: number) {
  g.save(); g.globalAlpha *= 0.7; for (const s of [-1, 1]) { g.save(); g.translate(s * 4, -10); g.rotate(s * 0.5 + Math.sin(t * 50) * 0.3); fill(g, oval(0, -10, 7, 13), '#eaf6ff'); g.restore(); } g.restore();
  const b = oval(0, 0, 18, 13); clay(g, b, PAL.yellow, -13, 13, 2); g.save(); g.clip(b); for (const x of [-9, 1]) fill(g, box(x, -14, 5, 28, 0), '#5a4a63'); g.restore(); fill(g, circle(12, -3, 2.6), '#3b2f4a');
}
export function mariehoene(g: G) { clay(g, circle(12, 0, 9), '#4a3a4f', -9, 9, 1); const b = oval(0, 0, 18, 14); clay(g, b, PAL.red, -14, 14, 2); line(g, '#4a3a4f', 2.4, (q) => { q.moveTo(-17, 0); q.lineTo(14, 0); }); for (const [x, y] of [[-7, -6], [4, -7], [-7, 6], [4, 7]]) fill(g, circle(x, y, 3), '#4a3a4f'); }
function flagermus(g: G, t: number) { const f = 0.5 + Math.abs(Math.sin(t * 12)) * 0.6; for (const s of [-1, 1]) { g.save(); g.scale(s, f); clay(g, path((p) => { p.moveTo(6, 0); p.quadraticCurveTo(20, -26, 46, -14); p.quadraticCurveTo(40, 0, 34, 8); p.quadraticCurveTo(26, 0, 20, 10); p.quadraticCurveTo(12, 4, 6, 10); }), '#6a5aa0', -22, 10, 1); g.restore(); } clay(g, circle(0, 0, 14), '#7f6cc0', -14, 14, 2); eyes(g, 0, -2, 12, 3); }
export type Gaest = 'sommerfugl' | 'fugl' | 'bi' | 'mariehoene' | 'flagermus' | 'blad' | 'boble' | 'node' | 'ildflue';
const FARVER: Color[] = ['pink', 'yellow', 'blue', 'purple', 'orange', 'red', 'green'];
/** En flok flyver op fra (x, y) og ud af billedet. De kan selv fanges med et tryk. */
export function flok(s: Scene, x: number, y: number, k: Gaest, n = 4, spred = 60) {
  if (s.nodes.length > 170) n = Math.min(n, 2);
  for (let i = 0; i < n; i++) {
    const c = PAL[pick(FARVER)], d = rand() < 0.5 ? -1 : 1, v = rand(1.25, 0.8), ph = rand(TAU); let life = 0, vx = 0, vy = 0;
    const q = s.add((g) => {
      if (k === 'sommerfugl') butterfly(g, s.t + ph, c); else if (k === 'fugl') { g.scale(vx < 0 ? -1 : 1, 1); fugl(g, s.t + ph, c); } else if (k === 'bi') { g.scale(vx < 0 ? -1 : 1, 1); bi(g, s.t + ph); } else if (k === 'mariehoene') mariehoene(g); else if (k === 'flagermus') flagermus(g, s.t + ph);
      else if (k === 'blad') fill(g, path((p) => { p.moveTo(-14, 0); p.quadraticCurveTo(0, -14, 14, 0); p.quadraticCurveTo(0, 14, -14, 0); }), c);
      else if (k === 'boble') { g.globalAlpha *= 0.7; fill(g, circle(0, 0, 18), 'rgba(210,240,255,.55)'); line(g, '#ffffff', 3, (p) => p.arc(0, 0, 18, 0, TAU)); gloss(g, -7, -8, 5, 3); }
      else if (k === 'node') { g.fillStyle = c; fill(g, oval(-6, 10, 9, 7, -0.4), c); fill(g, box(0, -20, 4, 32, 2), c); fill(g, path((p) => { p.moveTo(4, -20); p.quadraticCurveTo(18, -14, 14, 0); p.quadraticCurveTo(12, -8, 4, -9); }), c); }
      else { fill(g, circle(0, 0, 14), 'rgba(255,240,150,.3)'); fill(g, circle(0, 0, 5), '#fff6b8'); }
    }, { x: x + rand(spred, -spred), y: y + rand(spred, -spred) * 0.5, z: 3 + rand(), scale: 0.1, hitW: 70, hitH: 70, bag: true });
    s.tween(q, { scale: rand(1.15, 0.8) }, 0.3, ease.back);
    q.update = (dt) => {
      life += dt; const w = Math.sin(life * 3 + ph);
      if (k === 'fugl') { vx = d * (150 + life * 160) * v; vy = -(110 + life * 90) * v + w * 30; } else if (k === 'blad') { vx = w * 90; vy = 90 * v; q.rot += dt * 2; } else if (k === 'boble') { vx = w * 30; vy = -90 * v; } else if (k === 'node') { vx = w * 50 + d * 26; vy = -130 * v; } else if (k === 'mariehoene') { vx = d * 70 * v; vy = -60 + w * 60; q.rot = Math.atan2(vy, vx); }
      else { vx = Math.sin(life * 1.7 + ph) * 130 + d * (20 + life * 26); vy = Math.cos(life * 2.3 + ph) * 80 - 50 - life * 16; }
      q.x += vx * dt; q.y += vy * dt; if (life > (k === 'blad' ? 4 : 5.5)) q.alpha -= dt * 1.5;
      if (q.alpha <= 0 || q.y < -80 || q.y > s.h + 60 || q.x < s.camX - 400 || q.x > s.camX + s.w + 400) q.dead = true;
    };
    q.onDown = () => { if (k === 'boble') { sfx.pop(); fx.puff(q.x, q.y, '#d9f2ff', 5); q.dead = true; return; } if (k === 'node') sfx.count(1 + Math.floor(rand(5))); else if (k === 'fugl') sfx.tweet(); else if (k === 'bi') sfx.buzz(); else sfx.giggle(); fx.sparkle(q.x, q.y, c, 8, 200); life = Math.max(life, 1.5); };
  }
  if (k === 'fugl') sfx.tweet(); else if (k === 'bi') sfx.buzz(); else if (k === 'boble') sfx.plop(); else if (k === 'blad') sfx.whoosh(); else sfx.magic();
}
const LYD: Partial<Record<DyrId, () => void>> = { ko: sfx.moo, gris: sfx.oink, faar: sfx.baa, hane: sfx.crow, killing: sfx.meow, hund: sfx.woof, sneugle: sfx.hoot, froe: () => sfx.quack(), kanin: sfx.squeak, egern: sfx.squeak, pindsvin: sfx.squeak, drage: sfx.whoosh, robot: sfx.zap, rumvaesen: sfx.zap, spoegelse: () => sfx.slide() };
/** Et dyr titter op bag en kant ved (x, y) og smutter igen. Tryk på det: det fniser. fra: 1 = op, -1 = ned. */
export function titut(s: Scene, x: number, y: number, id: DyrId, o: { s?: number; z?: number; op?: number; sek?: number } = {}) {
  const k = o.s ?? 0.5, H = o.op ?? 120; let up = 0, happy = 0;
  if (s.nodes.some((q) => q.tag === 'titut' && Math.abs(q.x - x) < 40)) return;
  const n = s.add((g) => { g.beginPath(); g.rect(-150, -260, 300, 260); g.clip(); g.translate(0, 210 - up * 210); dyret(g, 'tt' + id, id, { t: s.t, happy: happy > 0, open: happy > 0 ? 0.7 : 0.15 }); }, { x, y, z: o.z ?? 0.9, scale: k, hitW: 170, hitH: H / k, hitY: -H / k / 2, bag: true, tag: 'titut' });
  const st = { v: 0 }; n.update = (dt) => { up = st.v; happy -= dt; };
  n.onDown = () => { happy = 1; (LYD[id] ?? sfx.giggle)(); fx.hearts(n.x, n.y - H * 0.8, 3); };
  (LYD[id] ?? sfx.squeak)(); void s.tween(st, { v: 1 }, 0.4, ease.back).then(() => s.wait(o.sek ?? 1.9)).then(() => s.tween(st, { v: 0 }, 0.3, ease.in)).then(() => { n.dead = true; });
}
/** Noget falder ned, hopper og bliver liggende lidt. Et tryk mere spiser eller fanger det. jord = hvor det lander. */
export function fald(s: Scene, x: number, y: number, jord: number, draw: (g: G) => void, tryk: () => void = sfx.munch) {
  let vy = -120, vx = rand(60, -60), life = 7, hop = 0;
  const n = s.add(draw, { x, y, z: 2.6, hitW: 80, hitH: 80, bag: true });
  n.update = (dt) => { life -= dt; if (y < jord || vy < 0) { vy += 1300 * dt; y += vy * dt; n.x += vx * dt; n.rot += vx * dt * 0.05; if (y >= jord) { y = jord; if (vy > 140 && hop++ < 4) { vy *= -0.45; vx *= 0.7; sfx.tick(); n.poke(5); } else vy = vx = 0; } n.y = y; } if (life < 0) n.alpha -= dt * 2; if (n.alpha <= 0) n.dead = true; };
  n.onDown = () => { tryk(); fx.sparkle(n.x, n.y, '#ffd75e', 7, 190); n.dead = true; };
  return n;
}
/** En blomst skyder op af jorden og bliver stående et øjeblik. */
export function voks(s: Scene, x: number, y: number, z = 0.8) {
  const k = Math.floor(rand(3)), c = PAL[pick(FARVER)], n = s.add((g) => { g.rotate(Math.sin(s.t * 2 + x) * 0.08); flower(g, k, c, 1.1); }, { x, y, z, scale: 0, hitW: 50, hitH: 70, hitY: -25, bag: true });
  sfx.plop(); void s.tween(n, { scale: 1 }, 0.5, ease.elastic).then(() => s.wait(9)).then(() => s.tween(n, { scale: 0 }, 0.4, ease.in)).then(() => { n.dead = true; });
  n.onDown = () => { sfx.count(1 + (k % 5)); fx.sparkle(n.x, n.y - 40, c, 8, 180); n.poke(8); if (Math.random() < 0.4) flok(s, n.x, n.y - 40, 'bi', 1, 5); };
}

// ---- Ude ----
const rusk = (n: Liv, a = 0.09) => Math.sin(n.t * 26) * a * n.glad;
const BLADE = ['#5cb865', '#4fae6a', '#6cc46a', '#74c47e'];
/** Et træ. Fugle, sommerfugle, æbler, blade og et egern bor i det. s = 1 er ca. 230 højt. */
export function trae(s: Scene, x: number, y: number, k = 1, o: { gran?: boolean; c?: string; z?: number; id?: string; dyr?: DyrId; sjaelden?: Svar } = {}) {
  const c = o.c ?? BLADE[Math.floor(Math.abs(x)) % 4], key = `ltrae${o.gran ? 'g' : ''}${c}`, top = () => ({ x: n.x, y: n.y - 165 * k });
  const n = liv(s, o.id ?? 'trae', (g, l) => {
    shadow(g, 0, 0, 80, 0.18); g.rotate(Math.sin(l.t * 1.1 + x) * 0.012 + rusk(l, 0.05)); g.save(); g.translate(0, -120);
    sprite(g, key, 230, 280, (q) => {
      q.translate(0, 120); clay(q, path((p) => { p.moveTo(-17, 2); p.quadraticCurveTo(-10, -40, -13, -90); p.lineTo(13, -90); p.quadraticCurveTo(10, -40, 17, 2); p.closePath(); }), '#a9714b', -90, 2, 4);
      if (o.gran) for (const [yy, r] of [[-62, 84], [-122, 68], [-176, 48]]) clay(q, path((p) => { p.moveTo(-r, yy); p.quadraticCurveTo(-r * 0.3, yy - 44, 0, yy - 84); p.quadraticCurveTo(r * 0.3, yy - 44, r, yy); p.quadraticCurveTo(r * 0.5, yy + 20, 0, yy + 14); p.quadraticCurveTo(-r * 0.5, yy + 20, -r, yy); }), c, yy - 84, yy + 16, 7);
      else { for (const [X, Y, R, m] of [[-48, -122, 50, 0], [50, -120, 48, 0], [0, -170, 62, 0.08]]) clay(q, circle(X, Y, R), light(c, m), Y - R, Y + R, 7); fill(q, circle(-6, -112, 40), c); gloss(q, -24, -200, 18, 8, -0.5, 0.25); }
    }); g.restore();
    if (l.on) { const b = Math.sin(l.t * 3) * 2; g.save(); g.translate(0, -92 + b); eyes(g, 0, 0, 34, 7, { happy: l.glad > 0.4, blink: 0 }); mouth(g, 0, 12, 22, l.glad); g.restore(); }
  }, { x, y, s: k, z: o.z, w: 170, h: 250, hy: -120 }, [
    (_, q) => { flok(q, top().x, top().y, 'sommerfugl', 4); }, (_, q) => { flok(q, top().x, top().y, 'fugl', 3); }, (_, q) => { flok(q, top().x, top().y, 'blad', 9, 70); },
    (_, q) => { if (o.gran) fald(q, n.x + 30 * k, top().y, n.y + 14, kogle, sfx.pop); else for (const d of [-34, 26]) fald(q, n.x + d * k, top().y + 20, n.y + 14, aeble); sfx.slide(false); },
    (_, q) => titut(q, n.x + (Math.random() < 0.5 ? -1 : 1) * 24 * k, n.y - 60 * k, o.dyr ?? (o.gran ? 'sneugle' : 'egern'), { s: 0.42 * k, z: n.z - 0.05, op: 90 * k }),
    (l) => { l.on = 1; sfx.giggle(); fx.hearts(n.x, n.y - 120 * k, 3); void s.wait(3).then(() => { l.on = 0; }); },
  ], o.sjaelden);
  return n;
}
const aeble = (g: G) => { clay(g, circle(0, 0, 19), PAL.red, -19, 19, 3); line(g, '#8a5a3b', 4, (q) => { q.moveTo(0, -16); q.lineTo(3, -26); }); gloss(g, -7, -8, 5, 3); };
const kogle = (g: G) => { clay(g, oval(0, 0, 13, 19), '#a9714b', -19, 19, 2); for (const y of [-9, -1, 7]) line(g, '#7a4a30', 2.5, (q) => { q.moveTo(-9, y); q.quadraticCurveTo(0, y + 7, 9, y); }); };
/** En busk med dyr bagved. */
export function busk(s: Scene, x: number, y: number, k = 1, o: { c?: string; z?: number; dyr?: DyrId[]; id?: string; baer?: string; sjaelden?: Svar } = {}) {
  const c = o.c ?? '#5cb865', D = o.dyr ?? ['pindsvin', 'kanin', 'raev', 'killing'];
  const n = liv(s, o.id ?? 'busk', (g, l) => { shadow(g, 0, 2, 78, 0.16); g.rotate(rusk(l, 0.04)); g.save(); g.translate(0, -36); sprite(g, 'lbusk' + c + (o.baer ?? ''), 190, 120, (q) => { q.translate(0, 36); for (const [X, Y, R] of [[-48, -26, 32], [48, -26, 32], [0, -40, 42], [-22, -20, 28], [24, -20, 28]]) clay(q, circle(X, Y, R), c, Y - R, Y + R, 5); fill(q, box(-64, -14, 128, 16, 8), c); if (o.baer) for (const [X, Y] of [[-46, -34], [-14, -56], [20, -44], [50, -24], [-20, -20], [10, -16]]) clay(q, circle(X, Y, 8), o.baer, Y - 8, Y + 8, 1.5); }); g.restore(); },
    { x, y, s: k, z: o.z ?? 1.1, w: 170, h: 100, hy: -36 }, [
      (_, q) => titut(q, n.x, n.y - 26 * k, pick(D), { s: 0.5 * k, z: n.z - 0.05, op: 90 * k }), (_, q) => titut(q, n.x + rand(40, -40) * k, n.y - 26 * k, pick(D), { s: 0.5 * k, z: n.z - 0.05, op: 90 * k }),
      (_, q) => flok(q, n.x, n.y - 50 * k, 'mariehoene', 4, 40), (_, q) => flok(q, n.x, n.y - 50 * k, 'bi', 3, 40), (_, q) => flok(q, n.x, n.y - 40 * k, 'blad', 7, 50),
    ], o.sjaelden);
  return n;
}
/** En blomst, der synger sin egen tone. Fem på række giver en melodi. tone 1–5. */
export function sangblomst(s: Scene, x: number, y: number, tone: number, k = 1.5, c: Color = FARVER[tone % 7], sjaelden?: Svar) {
  const n = liv(s, 'blomst', (g, l) => { g.rotate(Math.sin(l.t * 1.6 + x) * 0.05 + rusk(l, 0.1)); flower(g, tone, PAL[c]); g.save(); g.translate(0, -38); eyes(g, 0, -2, 8, 1.8, { happy: l.glad > 0 }); if (l.glad > 0) mouth(g, 0, 2, 6, l.glad); g.restore(); }, { x, y, s: k, z: 1.2, w: 52, h: 66, hy: -26 }, [
    (_, q) => { sfx.count(tone); flok(q, n.x, n.y - 60, 'node', 1, 8); }, () => { sfx.count(tone); fx.sparkle(n.x, n.y - 50 * k, PAL[c], 8, 180); }, (_, q) => { sfx.count(tone); flok(q, n.x, n.y - 60, 'bi', 1, 6); },
  ], sjaelden);
  return n;
}
/** En sten. Under den bor der nogen. */
export function sten(s: Scene, x: number, y: number, k = 1, o: { c?: string; id?: string; under?: DyrId; sjaelden?: Svar } = {}) {
  const c = o.c ?? '#b9b4c6', n = liv(s, o.id ?? 'sten', (g, l) => { shadow(g, 0, 2, 52, 0.2); g.rotate(-l.on * 0.5); clay(g, path((p) => { p.moveTo(-46, 2); p.bezierCurveTo(-54, -34, -20, -52, 8, -46); p.bezierCurveTo(40, -44, 54, -16, 44, 2); p.closePath(); }), c, -50, 2, 6); if (l.glad > 0.2 && !l.on) { eyes(g, 0, -24, 26, 5, {}); mouth(g, 0, -14, 14, 0.3); } }, { x, y, s: k, z: 1.2, w: 96, h: 66, hy: -22 }, [
    (l, q) => { void q.tween(l, { on: 1 }, 0.3, ease.back).then(() => q.wait(1.2)).then(() => q.tween(l, { on: 0 }, 0.3)); flok(q, n.x, n.y - 10, 'mariehoene', 3, 20); }, () => { sfx.snap(); fx.puff(n.x, n.y - 20, '#e8e4ee', 5); }, (l, q) => { void q.tween(l, { on: 1 }, 0.3, ease.back).then(() => q.wait(2.3)).then(() => q.tween(l, { on: 0 }, 0.3)); titut(q, n.x, n.y, o.under ?? 'froe', { s: 0.34 * k, z: 1.15, op: 56 * k }); },
  ], o.sjaelden);
  return n;
}
/** En svamp, der er en trampolin. */
export function svamp(s: Scene, x: number, y: number, k = 1, c: Color = 'red', sjaelden?: Svar) {
  const n = liv(s, 'svamp', (g, l) => { shadow(g, 0, 2, 44, 0.2); sprite2(g, 'lsv' + c, 130, 130, 50, (q) => { clay(q, box(-15, -48, 30, 50, 10), '#fff6e6', -48, 2, 3); clay(q, path((p) => { p.moveTo(-54, -40); p.bezierCurveTo(-48, -112, 48, -112, 54, -40); p.quadraticCurveTo(0, -26, -54, -40); }), PAL[c], -96, -32, 5); for (const [a, b, r] of [[-24, -62, 8], [4, -78, 9], [27, -56, 7]]) fill(q, circle(a, b, r), 'rgba(255,250,240,.9)'); }); if (l.on) { eyes(g, 0, -28, 14, 3, {}); mouth(g, 0, -20, 8, l.glad); } }, { x, y, s: k, z: 1.2, w: 110, h: 110, hy: -48 }, [
    () => { sfx.boing(); n.poke(14); fx.puff(n.x, n.y - 80 * k, '#fff0c8', 6); }, (_, q) => { sfx.boing(); n.poke(14); hop(q, 'froe', n.x, n.y - 80 * k); }, (l, q) => { l.on = 1; sfx.squeak(); void q.wait(2.4).then(() => { l.on = 0; }); },
  ], sjaelden);
  return n;
}
/** Et dyr, der hopper højt i vejret og lander uden for billedet. */
function hop(s: Scene, id: DyrId, x: number, y: number) { let vy = -720, vx = rand(120, -120); const n = s.add((g) => { g.translate(0, 80); dyret(g, 'hop' + id, id, { t: s.t, happy: true, open: 0.8, air: true }, 0.5); }, { x, y, z: 4, scale: 0.4 }); n.update = (dt) => { vy += 1100 * dt; n.x += vx * dt; n.y += vy * dt; n.rot += vx * dt * 0.02; if (n.y > s.h + 100) n.dead = true; }; }
/** En sky, der driver. Regn, sne, regnbue, eller den bliver til et dyr. y er himlen; jord er, hvor dråberne standser. */
export function sky(s: Scene, x: number, y: number, k = 1, o: { fart?: number; bredde?: number; z?: number; sjaelden?: Svar } = {}) {
  let rain = 0, snow = 0, form = 0, bue = 0; const nat = dayPart() === 'nat', W = o.bredde ?? s.w;
  const n = liv(s, 'sky', (g, l) => {
    if (bue > 0) { g.save(); g.globalAlpha *= clamp(bue); [PAL.red, PAL.orange, PAL.yellow, PAL.green, PAL.blue, PAL.purple].forEach((c, i) => line(g, c, 9, (q) => q.arc(0, 26, 130 - i * 9, Math.PI, Math.PI * (1 + clamp((4 - bue) * 1.4))))); g.restore(); }
    if (form > 0) { fill(g, oval(0, 8, 74, 36), '#ffffff'); if (form < 2) { for (const d of [-1, 1]) fill(g, oval(56 + d * 9, -36, 8, 30, d * 0.2), '#ffffff'); } else fill(g, poly(-68, 8, -112, -24, -104, 34), '#ffffff'); fill(g, circle(56, -6, 26), '#ffffff'); }
    else cloud(g, 1, nat ? '#8d88cf' : rain > 0 ? '#c9d8ea' : '#ffffff');
    const fx0 = form > 0 ? 58 : 0; if (l.glad > 0 || rain > 0 || form > 0) { eyes(g, fx0, 0, form > 0 ? 18 : 40, form > 0 ? 4 : 6.5, { happy: l.glad > 0.3 }); mouth(g, fx0, 10, form > 0 ? 10 : 20, l.glad * 0.6); }
  }, { x, y, s: k, z: o.z ?? 0.4, w: 180, h: 110 }, [
    () => { rain = 2.4; sfx.splash(); }, () => { snow = 2.6; sfx.ice(); }, () => { bue = 4; sfx.magic(); }, () => { form = rand(3); void s.wait(3).then(() => { form = 0; }); sfx.slide(); }, (_, q) => { const v = n.x; sfx.blow(); void q.tween(n, { x: v + rand(180, 90) }, 0.8, ease.out); },
  ], o.sjaelden);
  const up = n.update!; n.update = (dt) => { up(dt); bue -= dt; rain -= dt; snow -= dt; n.x += (o.fart ?? 6) * dt; if (n.x > W + 160) n.x = -160; if (rain > 0 && Math.random() < 0.5) fx.emit({ x: n.x + rand(60, -60) * k, y: n.y + 25 * k, vy: 260, g: 500, life: 0.9, kind: 'drop', size: 14, color: '#6cc4ef', drag: 1 }); if (snow > 0 && Math.random() < 0.3) fx.emit({ x: n.x + rand(70, -70) * k, y: n.y + 20 * k, vx: rand(30, -30), vy: 80, life: 2.4, kind: 'snow', size: 10, color: '#ffffff', drag: 0.9 }); };
  return n;
}
/** Sol om dagen, måne om natten. */
export function sol(s: Scene, x: number, y: number, k = 0.9, o: { sjaelden?: Svar; nat?: boolean } = {}) {
  const nat = o.nat ?? dayPart() === 'nat'; let fart = 1, brille = 0, T = 0;
  const n = liv(s, 'sol', (g, l) => { if (nat) moon(g); else sun(g, T, l.glad > 0); if (brille > 0) { for (const d of [-1, 1]) clay(g, box(d * 20 - 17, -18, 34, 24, 9), '#4a3a5f', -18, 6, 3); line(g, '#4a3a5f', 5, (q) => { q.moveTo(-6, -10); q.lineTo(6, -10); }); } }, { x, y, s: k, z: 0.3, w: 150, h: 150 }, [
    (_, q) => { fart = 12; sfx.giggle(); void q.wait(1.6).then(() => { fart = 1; }); }, (_, q) => { brille = 1; sfx.boing(); void q.wait(3.5).then(() => { brille = 0; }); }, () => { sfx.magic(); fx.sparkle(n.x, n.y, '#ffd75e', 20, 420); }, (_, q) => { const v = n.y; sfx.slide(false); void q.tween(n, { y: v + 260 }, 0.7, ease.in).then(() => { sfx.slide(); return q.tween(n, { y: v }, 0.9, ease.back); }); },
  ], o.sjaelden);
  const up = n.update!; n.update = (dt) => { up(dt); T += dt * fart; }; return n;
}
/** Et muldvarpeskud. Nogen graver. */
export function skud(s: Scene, x: number, y: number, k = 1, id: DyrId = 'kanin', sjaelden?: Svar) {
  const n = liv(s, 'skud', (g) => { shadow(g, 0, 2, 56, 0.18); clay(g, path((p) => { p.moveTo(-52, 2); p.quadraticCurveTo(-34, -40, 0, -42); p.quadraticCurveTo(34, -40, 52, 2); p.closePath(); }), '#a9714b', -42, 2, 5); for (const [a, b] of [[-20, -14], [8, -24], [22, -8]]) fill(g, circle(a, b, 4), '#c98a5a'); }, { x, y, s: k, z: 1.2, w: 110, h: 60, hy: -20 }, [
    (_, q) => { titut(q, n.x, n.y - 30 * k, id, { s: 0.42 * k, z: 1.15, op: 76 * k }); for (let i = 0; i < 8; i++) fx.emit({ x: n.x, y: n.y - 34 * k, vx: rand(150, -150), vy: rand(-140, -300), g: 900, size: 14, color: '#a9714b', life: 0.7 }); }, () => { sfx.snap(); for (let i = 0; i < 12; i++) fx.emit({ x: n.x, y: n.y - 34 * k, vx: rand(200, -200), vy: rand(-160, -380), g: 900, size: 14, color: '#a9714b', life: 0.8 }); }, (_, q) => voks(q, n.x, n.y - 34 * k, 1.15),
  ], sjaelden);
  return n;
}

// ---- Inde ----
const sprite2 = (g: G, key: string, w: number, h: number, dy: number, f: (q: G) => void) => { g.save(); g.translate(0, -dy); sprite(g, key, w, h, (q) => { q.translate(0, dy); f(q); }); g.restore(); };
/** Et vindue med himmel, skyer og folk udenfor. */
export function vindue(s: Scene, x: number, y: number, k = 1, o: { c?: string; sjaelden?: Svar } = {}) {
  let ude: 'intet' | 'dyr' | 'regn' | 'nat' | 'fugl' = dayPart() === 'nat' ? 'nat' : 'intet', p = 0, id: DyrId = 'killing'; const c = o.c ?? '#fffaf0';
  const vis = (v: typeof ude, sek = 3.4) => { ude = v; p = 0; void s.wait(sek).then(() => { if (ude === v) ude = dayPart() === 'nat' ? 'nat' : 'intet'; }); };
  const n = liv(s, 'vindue', (g, l) => {
    clay(g, box(-92, -92, 184, 184, 22), c, -92, 92, 6); const r = box(-76, -76, 152, 152, 12); g.save(); g.clip(r); fill(g, r, ude === 'nat' ? '#35337a' : ude === 'regn' ? '#a9c2d6' : '#9fdcf6'); fill(g, oval(0, 96, 130, 56), ude === 'nat' ? '#456f76' : '#8ed481');
    if (ude === 'nat') { for (const [a, b] of [[-50, -50], [-10, -30], [40, -56], [20, -8], [-40, 6]]) fill(g, circle(a, b, 3), '#fff3c4'); g.save(); g.translate(44, -36); g.scale(0.4, 0.4); moon(g); g.restore(); } else { g.save(); g.translate(((l.t * 9 + 60) % 260) - 130, -40); cloud(g, 0.42); g.restore(); }
    if (ude === 'regn') for (let i = 0; i < 14; i++) { const q = (l.t * 1.8 + i * 0.37) % 1; line(g, '#e6f4ff', 3, (a) => { a.moveTo(-70 + i * 11, -80 + q * 160); a.lineTo(-72 + i * 11, -68 + q * 160); }); }
    if (ude === 'dyr') { g.save(); g.translate(-150 + p * 100, 86); g.scale(0.62, 0.62); dyret(g, 'vin' + id, id, { t: l.t, happy: l.glad > 0, walk: 1 }, 0.5); g.restore(); }
    if (ude === 'fugl') { g.save(); g.translate(0, 62); g.scale(1.3, 1.3); fugl(g, l.t, PAL.blue, false); g.restore(); }
    g.restore(); clay(g, box(-5, -76, 10, 152, 3), c, -76, 76, 1); clay(g, box(-76, -5, 152, 10, 3), c, -5, 5, 1); clay(g, box(-100, 84, 200, 20, 8), c, 84, 104, 3);
  }, { x, y, s: k, z: 0.5, w: 190, h: 200 }, [
    () => { id = pick(['killing', 'hund', 'gris', 'raev', 'pingvin'] as DyrId[]); vis('dyr'); (LYD[id] ?? sfx.squeak)(); }, () => { vis('regn'); sfx.splash(); }, () => { vis(ude === 'nat' ? 'intet' : 'nat'); sfx.night(); }, () => { vis('fugl'); sfx.tweet(); }, (_, q) => { flok(q, n.x, n.y, 'sommerfugl', 3, 30); },
  ], o.sjaelden);
  const up = n.update!; n.update = (dt) => { up(dt); p += dt; }; return n;
}
/** En lampe i en snor. Et tryk slukker lyset i rummet et øjeblik, og så kan man se øjne i mørket. */
export function lampe(s: Scene, x: number, laengde: number, k = 1, c: Color = 'yellow', sjaelden?: Svar) {
  let m = 0; const st = { v: 0 }, moerke = s.add((g) => { if (st.v < 0.01) return; g.globalAlpha = st.v * 0.72; g.fillStyle = '#1f1845'; g.fillRect(s.camX - 20, -20, s.w + 40, s.h + 40); g.globalAlpha = st.v; for (let i = 0; i < 6; i++) { const X = s.camX + s.w * (0.14 + ((i * 0.37) % 0.8)), Y = s.h * (0.3 + ((i * 0.29) % 0.55)); if ((s.t + i) % 3 > 0.25) eyes(g, X, Y, 26, 9, { look: { x: Math.sin(s.t + i), y: 0 } }, true); } }, { z: 880 }); void moerke;
  const n = liv(s, 'lampe', (g, l) => { g.rotate(Math.sin(l.t * 1.2) * 0.02 + Math.sin(l.t * 9) * 0.12 * l.glad); line(g, '#8d86a8', 5, (q) => { q.moveTo(0, 0); q.lineTo(0, laengde); }); g.translate(0, laengde); if (st.v < 0.5) fill(g, path((p) => { p.moveTo(-46, 44); p.lineTo(-110, 190); p.lineTo(110, 190); p.lineTo(46, 44); p.closePath(); }), 'rgba(255,240,170,.16)'); fill(g, circle(0, 44, 19), st.v < 0.5 ? '#fff3b0' : '#b9b4c6'); clay(g, path((p) => { p.moveTo(-14, 0); p.lineTo(14, 0); p.quadraticCurveTo(50, 8, 56, 46); p.lineTo(-56, 46); p.quadraticCurveTo(-50, 8, -14, 0); }), PAL[c], 0, 46, 4); }, { x, y: 0, s: k, z: 0.6, w: 130, h: laengde + 70, hy: laengde / 2 + 30 }, [
    (_, q) => { const id = ++m; sfx.tap(); void q.tween(st, { v: 1 }, 0.2).then(() => { sfx.hoot(); return q.wait(1.7); }).then(() => { if (id === m) { sfx.tap(); void q.tween(st, { v: 0 }, 0.25); } }); }, () => { sfx.creak(); n.glad = 1.6; }, (_, q) => { sfx.whoosh(); flok(q, n.x, laengde * k + 60, dayPart() === 'nat' ? 'flagermus' : 'ildflue', 5, 40); },
  ], sjaelden);
  return n;
}
/** Et kukur. Gøgen (eller en anden) kommer ud. Viserne går rigtigt. */
export function ur(s: Scene, x: number, y: number, k = 1, sjaelden?: Svar) {
  let gaest: DyrId | 'fugl' = 'fugl'; const st = { v: 0, r: 0 };
  const n = liv(s, 'ur', (g, l) => {
    const d = new Date(); line(g, '#c98a55', 4, (q) => { q.moveTo(0, 50); q.lineTo(Math.sin(l.t * 3) * 22, 112); }); clay(g, circle(Math.sin(l.t * 3) * 22, 116, 13), PAL.yellow, 103, 129, 2);
    clay(g, box(-54, -50, 108, 108, 14), '#c98a55', -50, 58, 5); clay(g, poly(-70, -42, 0, -104, 70, -42), '#a9714b', -104, -42, 5); clay(g, circle(0, 4, 40), '#fffaf0', -36, 44, 2);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; fill(g, circle(Math.sin(a) * 33, 4 - Math.cos(a) * 33, i % 3 ? 2 : 3.6), '#5a4a63'); }
    for (const [a, r, w] of [[((d.getHours() % 12) + d.getMinutes() / 60) / 12, 18, 6], [d.getMinutes() / 60, 28, 4]]) line(g, '#3b2f4a', w, (q) => { const v = a * TAU + st.r; q.moveTo(0, 4); q.lineTo(Math.sin(v) * r, 4 - Math.cos(v) * r); });
    fill(g, box(-15, -80, 30, 30, [15, 15, 3, 3]), '#4a3a4f'); if (st.v > 0.02) { g.save(); g.translate(st.v * 34, -66); if (gaest === 'fugl') { g.scale(0.9, 0.9); fugl(g, l.t, PAL.blue, l.glad > 0); } else { g.translate(0, 26); g.scale(0.34 * st.v, 0.34 * st.v); dyr(g, gaest, { t: l.t, happy: true, open: 0.6 }); } g.restore(); }
  }, { x, y, s: k, z: 0.5, w: 130, h: 230, hy: 4 }, [
    (_, q) => { gaest = 'fugl'; sfx.cuckoo(); void q.tween(st, { v: 1 }, 0.25, ease.back).then(() => q.wait(1.6)).then(() => q.tween(st, { v: 0 }, 0.2)); }, (_, q) => { sfx.slide(); void q.tween(st, { r: TAU * 3 }, 1.2, ease.inOut).then(() => { st.r = 0; sfx.ding(); }); }, (_, q) => { gaest = pick(['froe', 'killing', 'drage', 'robot'] as DyrId[]); sfx.boing(); (LYD[gaest as DyrId] ?? sfx.giggle)(); void q.tween(st, { v: 1 }, 0.25, ease.back).then(() => q.wait(1.6)).then(() => q.tween(st, { v: 0 }, 0.2)); },
  ], sjaelden);
  return n;
}
/** Et billede i ramme, hvor motivet lever. */
export function billede(s: Scene, x: number, y: number, k = 1, ids: DyrId[] = ['hund', 'pingvin', 'ko', 'drage'], sjaelden?: Svar) {
  let i = 0, skaev = 0; const st = { v: 1 };
  const n = liv(s, 'billede', (g, l) => { g.rotate(skaev); clay(g, box(-70, -84, 140, 168, 12), '#e0a56e', -84, 84, 6); const r = box(-56, -70, 112, 140, 6); fill(g, r, ['#cdeef7', '#ffe3ef', '#fff0c8', '#dff3d6'][i % 4]); g.save(); g.clip(r); g.translate(0, 74 + (1 - st.v) * 170); g.scale(0.62, 0.62); dyret(g, 'bil' + ids[i % ids.length], ids[i % ids.length], { t: l.t, happy: l.glad > 0, open: l.glad }); g.restore(); }, { x, y, s: k, z: 0.5, w: 146, h: 176 }, [
    () => { (LYD[ids[i % ids.length]] ?? sfx.giggle)(); }, (_, q) => { sfx.slide(false); void q.tween(st, { v: 0 }, 0.3, ease.in).then(() => { i++; sfx.slide(); return q.tween(st, { v: 1 }, 0.4, ease.back); }); }, () => { skaev = skaev ? 0 : rand() < 0.5 ? 0.16 : -0.16; sfx.creak(); },
  ], sjaelden);
  return n;
}
/** Et musehul i fodlisten. Musen løber tværs over gulvet. */
export function musehul(s: Scene, x: number, y: number, k = 1, sjaelden?: Svar) {
  const mus = (g: G, t: number, l = 0) => { line(g, '#c79aa8', 4, (q) => { q.moveTo(-24, -8); q.quadraticCurveTo(-40, -4 + Math.sin(t * 14) * 6, -50, -14); }); clay(g, oval(0, -14, 26, 16), '#b9b4c6', -30, 2, 3); for (const d of [8, 20]) clay(g, circle(d, -28, 8), '#e6b9c6', -36, -20, 1); fill(g, circle(20, -16, 2.8), '#3b2f4a'); fill(g, circle(27, -11, 3), '#ff8fba'); if (l) { clay(g, poly(-6, -34, 16, -34, 8, -48), PAL.yellow, -48, -34, 1); } };
  const n = liv(s, 'musehul', (g, l) => { clay(g, path((p) => { p.moveTo(-34, 0); p.lineTo(-34, -28); p.arc(0, -28, 34, Math.PI, 0); p.lineTo(34, 0); p.closePath(); }), '#e0a56e', -62, 0, 3); fill(g, path((p) => { p.moveTo(-26, 0); p.lineTo(-26, -27); p.arc(0, -27, 26, Math.PI, 0); p.lineTo(26, 0); p.closePath(); }), '#4a3a4f'); if (l.on) mus(g, l.t); else if (l.t % 7 < 6.6) eyes(g, 0, -24, 16, 4, { look: { x: Math.sin(l.t), y: 0 } }, true); }, { x, y, s: k, z: 0.7, w: 90, h: 80, hy: -30 }, [
    (l, q) => { l.on = 1; sfx.squeak(); void q.wait(1.6).then(() => { l.on = 0; }); }, (_, q) => { sfx.squeak(); const m = q.add((g) => mus(g, q.t, 1), { x: n.x, y: n.y + 8, z: 3, scale: k * 1.1, hitW: 90, hitH: 70, hitY: -16, bag: true }), d = n.x > q.camX + q.w / 2 ? -1 : 1; const w = m.draw; m.draw = (g, a) => { g.scale(d, 1); w(g, a); }; m.onDown = () => { sfx.squeak(); fald(q, m.x, m.y - 40, m.y, (g) => clay(g, poly(-16, 10, 16, 10, 10, -10), PAL.yellow, -10, 10, 2)); }; void q.tween(m, { x: q.camX + (d > 0 ? q.w + 90 : -90) }, 2.8, ease.lin).then(() => { m.dead = true; }); }, () => { sfx.giggle(); fx.hearts(n.x, n.y - 40, 3); },
  ], sjaelden);
  return n;
}
/** En potteplante, der vokser for hvert tryk og til sidst springer ud. */
export function plante(s: Scene, x: number, y: number, k = 1, c: Color = 'orange', sjaelden?: Svar) {
  const st = { v: 0.4 };
  const n = liv(s, 'plante', (g, l) => { shadow(g, 0, 2, 44, 0.2); g.save(); g.translate(0, -58); g.rotate(rusk(l, 0.06)); const h = 40 + st.v * 90; line(g, '#3f9e52', 8, (q) => { q.moveTo(0, 0); q.quadraticCurveTo(Math.sin(l.t) * 6, -h / 2, 0, -h); }); for (let i = 0; i < 2 + st.v * 5; i++) { const d = i % 2 ? 1 : -1; g.save(); g.translate(0, -14 - i * 15); g.rotate(d * (0.9 + Math.sin(l.t * 1.4 + i) * 0.06)); clay(g, oval(0, -22, 10, 24), '#4fbf63', -46, 2, 2); g.restore(); } if (st.v > 0.95) { g.translate(0, -h); for (let i = 0; i < 7; i++) { g.rotate(TAU / 7); clay(g, oval(0, -20, 11, 18), PAL.pink, -38, -2, 2); } fill(g, circle(0, 0, 12), PAL.yellow); eyes(g, 0, -2, 9, 2, { happy: l.glad > 0 }); } g.restore(); clay(g, path((p) => { p.moveTo(-36, -60); p.lineTo(36, -60); p.lineTo(26, 2); p.lineTo(-26, 2); p.closePath(); }), PAL[c], -60, 2, 4); clay(g, box(-42, -70, 84, 16, 7), light(PAL[c], 0.1), -70, -54, 2); }, { x, y, s: k, z: 0.9, w: 100, h: 170, hy: -70 }, [
    (_, q) => { sfx.grow(); void q.tween(st, { v: Math.min(1, st.v + 0.3) }, 0.6, ease.back); }, (_, q) => { sfx.plop(); void q.tween(st, { v: Math.min(1, st.v + 0.3) }, 0.6, ease.elastic); flok(q, n.x, n.y - 120 * k, 'mariehoene', 2, 20); }, (_, q) => { flok(q, n.x, n.y - 120 * k, st.v > 0.95 ? 'sommerfugl' : 'blad', 4, 30); if (st.v > 0.95) void q.tween(st, { v: 0.3 }, 0.8); },
  ], sjaelden);
  return n;
}
/** En lille radio. Alle Agneser danser med (kald dans, hvis scenen vil være med). */
export function radio(s: Scene, x: number, y: number, k = 1, dans?: (sek: number) => void, sjaelden?: Svar) {
  const SANG = [[1, 1, 5, 5, 4, 4, 3], [3, 3, 4, 5, 5, 4, 3, 2, 1], [1, 2, 3, 1, 1, 2, 3, 1], [5, 3, 5, 3, 1, 2, 4, 1]]; let i = 0, sang = 0;
  const n = liv(s, 'radio', (g, l) => { shadow(g, 0, 2, 60, 0.2); const b = l.on ? Math.abs(Math.sin(l.t * 9)) * 0.06 : 0; g.scale(1 + b, 1 - b); line(g, '#8d86a8', 5, (q) => { q.moveTo(34, -76); q.lineTo(58, -118); }); clay(g, box(-60, -80, 120, 80, 18), PAL.red, -80, 0, 5); clay(g, circle(-24, -40, 25), '#fff6e6', -65, -15, 2); for (let a = 0; a < 3; a++) line(g, 'rgba(90,74,99,.35)', 3, (q) => q.arc(-24, -40, 7 + a * 6, 0, TAU)); for (const [a, c] of [[20, PAL.yellow], [42, PAL.blue]] as const) clay(g, circle(a, -54, 8), c, -62, -46, 1); clay(g, box(12, -34, 38, 12, 5), '#fff6e6', -34, -22, 1); }, { x, y, s: k, z: 0.9, w: 130, h: 110, hy: -46 }, [0, 1, 2, 3].map((): Svar => (l, q) => { const m = SANG[i++ % 4]; l.on = 1; const nr = ++sang; m.forEach((v, j) => void q.wait(j * 0.24).then(() => { if (nr !== sang) return; sfx.count(v); if (j % 2 === 0) flok(q, n.x, n.y - 70 * k, 'node', 1, 20); })); dans?.(m.length * 0.24); void q.wait(m.length * 0.24).then(() => { if (nr === sang) l.on = 0; }); }), sjaelden);
  return n;
}
/** Svaret på et tryk ud i det blå: på jorden gror noget, i luften kommer en boble eller stjernestøv. */
export function tomt(s: Scene, x: number, y: number, jord: number) { if (y > jord && Math.random() < 0.6 && !s.nodes.some((n) => n.bag && Math.hypot(n.x - x, n.y - y) < 46)) voks(s, x, y); else if (Math.random() < 0.4) flok(s, x, y, 'boble', 1, 4); else { sfx.tick(); fx.sparkle(x, y, '#fff3c4', 6, 150); } }
