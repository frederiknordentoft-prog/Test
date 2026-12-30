import type { G, Scene } from '../engine/scene';
import { fx, heartPath, starPath } from '../engine/particles';
import { bell, hiss, sfx, tone } from '../engine/audio';
import { TAU, clamp, dark, ease, light, pick, rand } from '../engine/util';
import { PAL, box, cheeks, circle, clay, eyes, fill, gloss, line, mouth, oval, path, poly, shadow } from '../art/kit';
import { bear } from '../art/critters';
import type { DyrId } from '../art/dyr';
import { folk, type FolkId } from '../art/folk';
import { flame, wheel } from '../art/things';
import { busk, dyret, fald, flok, fugl, liv, skud, sol, sten, svamp, titut, trae, ur, type Liv, type Svar } from '../liv';
import { fund } from '../hemmeligheder';
import { levende, still } from './tegn';
import type { LandId } from './land';

/**
 * Alt det levende langs banen. Hver ting stilles på jorden bag skinnerne (T er skinnernes højde) og kan både stå på en station og køre forbi på køreturen.
 * Tingene taler ikke: de har lyde og små historier.
 */
type Lav = (s: Scene, x: number, T: number) => Liv[];
const skaelv = (n: Liv, a = 0.06) => Math.sin(n.t * 26) * a * n.glad;
/** Lader v løbe op og tilbage igen. */
const op = (s: Scene, st: { v: number }, sek: number, ind = 0.35, ud = 0.3) => s.tween(st, { v: 1 }, ind, ease.back).then(() => s.wait(sek)).then(() => s.tween(st, { v: 0 }, ud, ease.in));

// ---- På stationen ----
/** Signalet. Grønt lys: en lille dræsine kører forbi i baggrunden. */
export const signal: Lav = (s, x, T) => {
  let lys = 0; const st = { v: 0 };
  const n = liv(s, 'signal', (g, l) => {
    g.rotate(skaelv(l, 0.02)); still(g, 'signal', 110, 330, (q) => { shadow(q, 0, 2, 40); clay(q, box(-7, -290, 14, 292, 5), '#8d86a8', -290, 2, 3); clay(q, box(-30, -10, 60, 14, 6), '#6b6484', -10, 4, 2); clay(q, box(-27, -286, 54, 120, 22), '#5a4a63', -286, -166, 5); });
    [PAL.red, PAL.yellow, PAL.green].forEach((c, i) => { const y = -262 + i * 36, on = l.on === 9 ? Math.floor(l.t * 8 + i) % 3 === 0 : lys === i; if (on) { g.save(); g.globalAlpha *= 0.35; fill(g, circle(0, y, 25), c); g.restore(); } clay(g, circle(0, y, 14), on ? c : dark(c, 0.55), y - 14, y + 14, 2); if (on) gloss(g, -4, y - 5, 4, 3); });
    g.save(); g.translate(0, -146); g.rotate(-0.7 + st.v * 0.7); clay(g, box(-4, -9, 76, 18, 6), '#fff6e6', -9, 9, 2); fill(g, box(46, -9, 12, 18, 0), PAL.red); clay(g, circle(0, 0, 10), '#8d86a8', -10, 10, 2); g.restore();
  }, { x, y: T - 14, z: 5, w: 100, h: 300, hy: -145 }, [
    (l, q) => { lys = 2; st.v = 0; void q.tween(st, { v: 1 }, 0.5, ease.back); sfx.ding(); draesine(q, T - 30); void q.wait(4).then(() => { lys = 0; void q.tween(st, { v: 0 }, 0.5, ease.bounce); }); void l; },
    (l) => { l.on = 9; [0, 1, 2, 3, 4, 5].forEach((i) => tone(660 + (i % 3) * 110, { type: 'triangle', dur: 0.12, vol: 0.2, at: i * 0.13 })); void s.wait(1.8).then(() => { l.on = 0; }); },
    (_, q) => { lys = (lys + 1) % 3; sfx.tap(); sfx.creak(); void q.tween(st, { v: st.v > 0.5 ? 0 : 1 }, 0.5, ease.elastic); flok(q, x, T - 300, 'fugl', 2, 10); },
  ]); return [n];
};
/** En lille vogn med pumpestang, som to dyr kører på. */
function draesine(s: Scene, y: number) {
  if (s.nodes.some((n) => n.tag === 'draesine')) return; const d = rand() < 0.5 ? 1 : -1, who = pick([['kanin', 'pindsvin'], ['raev', 'egern'], ['froe', 'killing']] as [DyrId, DyrId][]); let hop = 0;
  const n = s.add((g) => { g.translate(0, -Math.abs(Math.sin(hop * 6)) * 26 * clamp(hop)); const p = Math.sin(s.t * 7) * 0.28; for (const [i, k] of who.entries()) { g.save(); g.translate(i ? 40 : -40, -26 + Math.sin(s.t * 7 + i * Math.PI) * 5); g.scale(0.36, 0.36); dyret(g, 'tg.dr' + k, k, { t: s.t, happy: hop > 0, sit: true, open: hop > 0 ? 0.6 : 0 }, 0.4); g.restore(); } g.save(); g.translate(0, -52); g.rotate(p); clay(g, box(-42, -4, 84, 8, 4), PAL.yellow, -4, 4, 1); g.restore(); line(g, '#8d86a8', 7, (q) => { q.moveTo(0, -20); q.lineTo(0, -52); }); clay(g, box(-66, -28, 132, 15, 7), PAL.red, -28, -13, 3); for (const x of [-42, 42]) wheel(g, x, -11, 12, s.t * 9 * d); }, { x: d > 0 ? s.camX - 100 : s.camX + s.w + 100, y, z: 4, scale: 1.05, hitW: 150, hitH: 110, hitY: -40, bag: true, tag: 'draesine' });
  n.update = (dt) => { hop -= dt; }; n.onDown = () => { hop = 1; sfx.giggle(); fx.hearts(n.x, n.y - 90, 4); };
  void s.tween(n, { x: d > 0 ? s.camX + s.w + 110 : s.camX - 110 }, 5, ease.lin).then(() => { n.dead = true; });
}
/** Fem fugle på en telefontråd. Hver har sin tone: fra den dybe til den lyse. Alle fem i rækkefølge er en hemmelighed. */
export const fugle = (s: Scene, x0: number, x1: number, y: number, T: number): Liv[] => {
  let naeste = 1; const F = [PAL.red, PAL.orange, PAL.yellow, PAL.green, PAL.blue], haeng = (k: number) => y + Math.sin(k * Math.PI) * 26, ud: Liv[] = [];
  for (const [i, X] of [x0, x1].entries()) ud.push(liv(s, 'mast', (g, l) => { g.rotate(skaelv(l, 0.015)); still(g, 'mast', 120, T - y + 60, (q) => { shadow(q, 0, 0, 26); clay(q, box(-7, -(T - y) - 14, 14, T - y + 16, 4), '#a9714b', y - T - 14, 2, 3); clay(q, box(-40, -(T - y) + 2, 80, 10, 4), '#8a5a3b', y - T + 2, y - T + 12, 2); for (const d of [-32, 0, 32]) clay(q, box(d - 5, -(T - y) - 10, 10, 13, 4), '#d9e6f7', y - T - 10, y - T + 3, 1); }); if (!i) line(g, '#6b6484', 3.5, (q) => { for (let k = 0; k <= 1.001; k += 0.05) q.lineTo((x1 - x0) * k, haeng(k) - T + 28 + Math.sin(l.t * 30 + k * 9) * 5 * l.glad); }); }, { x: X, y: T - 28, z: 1.5, w: 60, h: T - y, hy: -(T - y) / 2 }, [
    () => { sfx.snap(); for (const f of ud) if (f.tag === 'liv:fugl') f.glad = 1; sfx.tweet(); }, () => { hiss(500, { to: 3000, dur: 0.4, vol: 0.12, q: 6 }); }, (_, q) => titut(q, X, T - 40, pick(['egern', 'froe', 'kanin']), { s: 0.4, z: 1.4, op: 70 }),
  ]));
  for (let i = 0; i < 5; i++) {
    const k = (i + 1) / 6, X = x0 + (x1 - x0) * k, Y = haeng(k); let gem = 0, rul = 0;
    const syng = (n: Liv) => { bell(523.25 * 2 ** ([0, 2, 4, 7, 9][i] / 12), 0.36); n.poke(7); if (i + 1 === naeste) { if (++naeste > 5) { naeste = 1; void kor(); } } else naeste = i === 0 ? 2 : 1; };
    const kor = async () => { for (const [j, t] of [0, 2, 4, 2, 0, 4, 0].entries()) { await s.wait(0.2); const f = ud.filter((q) => q.tag === 'liv:fugl')[t]; if (!f) return; f.glad = 1; f.poke(9); bell(523.25 * 2 ** ([0, 2, 4, 7, 9][t] / 12), 0.34); if (j === 6) fund(s, 'tog.fuglekor', X, Y); } };
    ud.push(liv(s, 'fugl', (g, l) => { if (gem > 0) return; g.translate(0, -13); g.rotate(rul); g.scale(1.12 + l.glad * 0.12, 1.12 + l.glad * 0.12); fugl(g, l.t * (l.glad > 0 ? 1 : 0.02), F[i], true); if (l.glad > 0.2) line(g, '#ffa445', 3, (q) => { q.moveTo(36, -3); q.lineTo(42, 5); }); }, { x: X, y: Y - 8, z: 1.7, w: 74, h: 84, hy: -10 }, [
      syng, (n, q) => { syng(n); void q.tween({ v: 0 }, { v: 1 }, 0.01).then(async () => { rul = Math.PI; await q.wait(0.9); rul = 0; }); }, (n, q) => { syng(n); flok(q, n.x, n.y - 20, 'node', 1, 6); }, (n, q) => { syng(n); void q.wait(0.25).then(() => { if (gem > 0) return; gem = 1; flok(q, n.x, n.y, 'fugl', 1, 2); void q.wait(2.6).then(() => { gem = 0; n.poke(10); sfx.tweet(); }); }); },
    ]));
  }
  return ud;
};
/** Den glemte kuffert. Der er altid noget nyt i den, og femte gang er der noget meget langt. */
export const kuffert: Lav = (s, x, y) => {
  const st = { v: 0 }, st2 = { v: 0 }; let hvad = 0;
  const n = liv(s, 'kuffert', (g, l) => {
    shadow(g, 0, 2, 58); g.rotate(skaelv(l, 0.03));
    if (st2.v > 0.01) { g.save(); g.beginPath(); g.rect(-120, -640, 240, 590); g.clip(); g.translate(0, (1 - st2.v) * 430); giraf(g, l.t); g.restore(); }
    if (st.v > 0.02) { g.save(); g.beginPath(); g.rect(-90, -260, 180, 212); g.clip(); g.translate(0, -48 + (1 - st.v) * 100); if (hvad < 3) { g.translate(0, 22); g.scale(0.62, 0.62); dyret(g, 'tg.kuf' + hvad, (['guli', 'pingvin', 'froe'] as DyrId[])[hvad], { t: l.t, happy: true, open: 0.5 }, 0.5); } else { for (const [a, c] of [[-34, PAL.pink], [0, PAL.blue], [34, PAL.yellow]] as const) { g.save(); g.translate(a, -10 - Math.abs(a) * 0.3); g.rotate(a * 0.012 + Math.sin(l.t * 9 + a) * 0.12); clay(g, path((p) => { p.moveTo(-11, 20); p.lineTo(-11, -42); p.lineTo(11, -42); p.lineTo(11, -4); p.quadraticCurveTo(30, -2, 30, 10); p.quadraticCurveTo(30, 20, 18, 20); p.closePath(); }), c, -42, 20, 3); fill(g, box(-11, -40, 22, 8, 2), '#fff6e6'); g.restore(); } } g.restore(); }
    const L = Math.max(st.v, st2.v); g.save(); g.translate(0, -56); g.scale(1, 1 - L * 1.5); clay(g, box(-54, -34, 108, 38, [16, 16, 2, 2]), '#c9754b', -34, 4, 4); g.restore(); if (L < 0.4) line(g, '#8a4a30', 7, (q) => { q.moveTo(-17, -90); q.quadraticCurveTo(-16, -106, 0, -106); q.quadraticCurveTo(16, -106, 17, -90); });
    clay(g, box(-56, -56, 112, 58, [3, 3, 14, 14]), '#d98a5c', -56, 2, 5); for (const d of [-34, 34]) fill(g, box(d - 6, -56, 12, 58, 0), '#8a4a30'); g.save(); g.translate(0, -26); g.beginPath(); starPath(g, 13); g.fillStyle = '#ffe49a'; g.fill(); g.restore();
  }, { x, y, z: 21, w: 120, h: 110, hy: -46 }, [
    ...[0, 1, 2, 3].map((k): Svar => (_, q) => { hvad = k; st.v = 0; sfx.creak(); k < 3 ? sfx.squeak() : sfx.boing(); void op(q, st, 1.7); }),
    (l, q) => { sfx.slide(); void q.tween(l, { y: y - 150 }, 0.8, ease.out).then(() => { flok(q, l.x, l.y, 'sommerfugl', 3, 20); return q.tween(l, { y }, 0.7, ease.bounce); }).then(() => sfx.snap()); },
  ], (_, q) => { if (st2.v > 0) return; sfx.slide(); void q.tween(st2, { v: 1 }, 1.1, ease.back).then(() => { fund(q, 'tog.giraf', x, y - 330); return q.wait(3.2); }).then(() => { sfx.slide(false); return q.tween(st2, { v: 0 }, 0.7, ease.in); }); });
  return [n];
};
/** Giraffen, der har plads i en kuffert. Fødderne findes ikke. */
export function giraf(g: G, t: number) {
  levende(g, 'giraf', 200, 440, (q) => {
    const w = Math.sin(t * 2.2) * 0.05; q.rotate(w); const hals = path((p) => { p.moveTo(-26, 10); p.quadraticCurveTo(-20, -160, -20, -290); p.lineTo(20, -290); p.quadraticCurveTo(20, -160, 26, 10); p.closePath(); }); clay(q, hals, '#ffd15c', -290, 10, 6); q.save(); q.clip(hals); for (const [a, b, r] of [[-14, -60, 13], [12, -96, 14], [-10, -140, 12], [14, -176, 12], [-12, -216, 13], [12, -24, 13], [10, -250, 10]]) fill(q, oval(a, b, r, r * 0.85), '#d98a45'); q.restore();
    for (const d of [-1, 1]) { line(q, '#e0a53a', 8, (c) => { c.moveTo(d * 14, -356); c.lineTo(d * 19, -384); }); clay(q, circle(d * 19, -388, 9), '#a9714b', -397, -379, 2); clay(q, oval(d * 50, -340, 21, 11, d * -0.3), '#ffd15c', -350, -328, 2); }
    clay(q, path((p) => p.roundRect(-40, -368, 80, 92, 38)), '#ffd15c', -368, -276, 5); clay(q, oval(0, -286, 34, 24), '#ffe9b8', -310, -262, 3); for (const d of [-1, 1]) fill(q, oval(d * 11, -294, 3.5, 5), '#b8743a'); eyes(q, 0, -330, 46, 9.5, { blink: Math.sin(t * 2) > 0.97 ? 1 : 0 }); mouth(q, 0, -280, 20, 0.4); cheeks(q, 0, -308, 70, 12);
    clay(q, oval(0, -372, 46, 9), PAL.red, -381, -363, 2); clay(q, box(-24, -412, 48, 42, [8, 8, 0, 0]), PAL.red, -412, -370, 3); fill(q, box(-24, -384, 48, 9, 0), '#ffcb3a');
  }, 14);
}
/** Stationsuret på sin stolpe. */
export const stationsur: Lav = (s, x, T) => { s.add((g) => still(g, 'urstolpe', 60, 210, (q) => { shadow(q, 0, 0, 30); clay(q, box(-7, -180, 14, 182, 5), '#8d86a8', -180, 2, 3); }), { x, y: T - 18, z: 0.45 }); const n = ur(s, x, T - 196, 0.9); return [n]; };

// ---- Skov ----
/** Det hule træ: bank på døren. */
const hultTrae: Lav = (s, x, T) => {
  const st = { v: 0 }; let hvem: DyrId = 'egern', fest = 0, lys = 0;
  const n = liv(s, 'hult', (g, l) => {
    g.rotate(skaelv(l, 0.012)); still(g, 'hult', 330, 390, (q) => {
      shadow(q, 0, 0, 110); for (const [a, b, r] of [[-78, -262, 66], [82, -258, 64], [0, -316, 74], [0, -240, 78]]) clay(q, circle(a, b, r), '#58b56a', b - r, b + r, 8);
      clay(q, path((p) => { p.moveTo(-78, 4); p.quadraticCurveTo(-48, -60, -52, -190); p.quadraticCurveTo(-76, -220, -88, -236); p.lineTo(-60, -244); p.quadraticCurveTo(-34, -226, -20, -226); p.lineTo(20, -226); p.quadraticCurveTo(44, -230, 62, -250); p.lineTo(86, -238); p.quadraticCurveTo(58, -210, 52, -180); p.quadraticCurveTo(48, -60, 80, 4); p.quadraticCurveTo(0, 16, -78, 4); }), '#a9714b', -246, 6, 7);
      for (const [a, b] of [[-30, -190], [34, -160], [-34, -40]]) line(q, 'rgba(90,50,30,.3)', 4, (c) => { c.moveTo(a, b); c.quadraticCurveTo(a + 4, b + 18, a, b + 34); }); clay(q, circle(0, -188, 21), '#e0a56e', -209, -167, 3); fill(q, circle(0, -188, 15), '#4a3040');
    });
    if (lys > 0) { g.save(); g.globalAlpha *= clamp(lys); fill(g, circle(0, -188, 15), '#ffe08a'); g.restore(); eyes(g, 0, -190, 14, 3, {}, true); }
    const d = path((p) => { p.moveTo(-34, 4); p.lineTo(-34, -84); p.arc(0, -84, 34, Math.PI, 0); p.lineTo(34, 4); p.closePath(); }); fill(g, d, fest > 0 ? ['#ffcb3a', '#ff8fba', '#8fd0ff'][Math.floor(l.t * 6) % 3] : '#4a3040');
    if (st.v > 0.02) { g.save(); g.clip(d); g.translate(Math.sin(l.t * 8) * (fest > 0 ? 6 : 0), 8); g.scale(0.48, 0.48); dyret(g, 'tg.hult' + hvem, hvem, { t: l.t, happy: true, open: 0.5 }, 0.5); g.restore(); }
    g.save(); g.translate(-34, 0); g.scale(1 - st.v * 0.82, 1); clay(g, path((p) => { p.moveTo(0, 4); p.lineTo(0, -84); p.arc(34, -84, 34, Math.PI, 0); p.lineTo(68, 4); p.closePath(); }), PAL.red, -118, 4, 4); clay(g, circle(56, -50, 5), PAL.yellow, -55, -45, 1); fill(g, path((p) => { heartPath(p, 0.01); p.addPath((() => { const h = new Path2D(); heartPath(h, 11); return h; })(), new DOMMatrix([1, 0, 0, 1, 34, -84])); }), '#ffe0e8'); g.restore();
  }, { x, y: T - 34, z: 1.1, w: 190, h: 330, hy: -160 }, [
    (_, q) => { hvem = pick(['egern', 'raev', 'kanin', 'pindsvin']); sfx.clop(); void q.wait(0.4).then(() => { sfx.creak(); sfx.squeak(); return op(q, st, 2); }); },
    (_, q) => { hvem = 'pindsvin'; fest = 3; sfx.creak(); [1, 3, 5, 3, 1, 3, 5].forEach((k, i) => void q.wait(0.25 + i * 0.22).then(() => { sfx.count(k); if (i % 2) flok(q, x, T - 120, 'node', 1, 16); })); void op(q, st, 2.2); void q.wait(3).then(() => { fest = 0; }); },
    (_, q) => { lys = 1; sfx.hoot(); void q.wait(2.2).then(() => { lys = 0; }); },
    (_, q) => { flok(q, x, T - 300, 'flagermus', 4, 40); },
  ]); return [n];
};
/** Bikuben og bjørnen, der elsker honning. */
const bikube: Lav = (s, x, T) => {
  const st = { v: 0 }; let slik = 0;
  const n = liv(s, 'bikube', (g, l) => {
    if (st.v > 0.02) { g.save(); g.translate(92 - st.v * 6, 0); g.globalAlpha *= clamp(st.v * 3); g.scale(0.86, 0.86 * clamp(st.v, 0.1, 1.1)); levende(g, 'bamse', 260, 290, (q) => bear(q, { t: l.t, happy: slik > 0, open: slik > 0 ? 0.5 + Math.sin(l.t * 10) * 0.4 : 0.1, look: { x: -1, y: 0.2 } }, '#b97a4a'), 24, 0.8); g.restore(); }
    g.rotate(skaelv(l, 0.05)); still(g, 'bikube', 170, 200, (q) => { shadow(q, 0, 0, 60); for (const d of [-38, 38]) clay(q, box(d - 7, -34, 14, 36, 4), '#a9714b', -34, 2, 2); clay(q, box(-58, -44, 116, 14, 5), '#c98a55', -44, -30, 2); for (let i = 0; i < 5; i++) { const r = [54, 58, 52, 40, 22][i]; clay(q, box(-r, -74 - i * 25, r * 2, 32, 16), i % 2 ? '#ffc23e' : '#ffd15c', -74 - i * 25, -42 - i * 25, 3); } fill(q, circle(0, -74, 14), '#6b4432'); }, 20);
    if (slik > 0) for (const [a, b] of [[-20, 26], [14, 36]]) line(g, '#ffb52e', 9, (q) => { q.moveTo(a, -92); q.lineTo(a, -92 + b * clamp(slik)); });
  }, { x, y: T - 30, z: 1.2, w: 130, h: 180, hy: -80 }, [
    (_, q) => { flok(q, x, T - 110, 'bi', 5, 40); }, (_, q) => { sfx.buzz(); slik = 3; void op(q, st, 3).then(() => { slik = 0; }); void q.wait(0.8).then(() => { sfx.munch(); fx.hearts(x + 80, T - 230, 5); }); }, (_, q) => { slik = 1.4; sfx.plop(); void q.wait(1.4).then(() => { slik = 0; }); fald(q, x, T - 90, T - 22, (g) => clay(g, path((p) => { p.moveTo(0, -20); p.quadraticCurveTo(18, 6, 0, 14); p.quadraticCurveTo(-18, 6, 0, -20); }), '#ffb52e', -20, 14, 2)); },
  ]); return [n];
};

// ---- By ----
const HUSFOLK: FolkId[] = ['prinsesse', 'konge', 'ridder', 'superpige', 'dronning', 'prins'];
/** Et højt hus. Hvert vindue gemmer på nogen. */
const hus = (farve: string, tag: string, etager: number, nr: number): Lav => (s, x, T) => {
  const V: { a: number; hvem: number; lys: boolean }[] = Array.from({ length: etager * 2 }, () => ({ a: 0, hvem: 0, lys: false })), H = etager * 84 + 96; let kat = 0;
  const n = liv(s, 'hus' + nr, (g, l) => {
    g.rotate(skaelv(l, 0.008));
    if (kat > 0) { g.save(); g.translate(Math.sin(l.t * 1.5) * 22, -H - 24); g.scale(0.34, 0.34); dyret(g, 'tg.tagkat', 'killing', { t: l.t, happy: true, open: 0.5 }, 0.4); g.restore(); }
    still(g, 'hus' + nr, 230, H + 120, (q) => {
      shadow(q, 0, 0, 100); clay(q, box(-84, -H, 168, H + 2, [8, 8, 3, 3]), farve, -H, 2, 6); clay(q, path((p) => { p.moveTo(-98, -H + 8); p.lineTo(-66, -H - 50); p.lineTo(66, -H - 50); p.lineTo(98, -H + 8); p.closePath(); }), tag, -H - 50, -H + 8, 5); clay(q, box(36, -H - 80, 22, 40, 3), '#c98a70', -H - 80, -H - 40, 2);
      clay(q, box(-24, -72, 48, 74, [22, 22, 2, 2]), dark(tag, 0.12), -72, 2, 3); fill(q, circle(13, -34, 4), '#ffcb3a'); clay(q, box(-92, -86, 184, 13, 5), '#fff6e6', -86, -73, 2); for (let i = 0; i < 6; i++) clay(q, path((p) => { const a = -84 + i * 28; p.moveTo(a, -74); p.lineTo(a + 28, -74); p.lineTo(a + 28, -62); p.quadraticCurveTo(a + 14, -48, a, -62); p.closePath(); }), i % 2 ? '#fffaf0' : tag, -74, -54, 1.5);
    });
    V.forEach((v, i) => { const a = i % 2 ? 40 : -40, b = -H + 48 + Math.floor(i / 2) * 84, r = box(a - 25, b - 28, 50, 56, 7); clay(g, box(a - 31, b - 34, 62, 68, 9), '#fffaf0', b - 34, b + 34, 2); fill(g, r, v.lys || v.a > 0 ? '#ffe49a' : '#8fc4e6'); if (v.a > 0) { g.save(); g.clip(r); g.translate(a, b + 92 + (1 - clamp(v.a * 3)) * 60); g.scale(0.44, 0.44); levende(g, 'husfolk' + v.hvem, 220, 330, (q) => folk(q, HUSFOLK[v.hvem], { t: l.t, happy: true, open: 0.5 }), 24, 0.45); g.restore(); } else gloss(g, a - 9, b - 13, 7, 4, -0.7, 0.5); clay(g, box(a - 33, b + 28, 66, 10, 4), '#fffaf0', b + 28, b + 38, 1.5); });
  }, { x, y: T - 90, z: 1, w: 176, h: H, hy: -H / 2 }, [
    (_, q) => { const v = pick(V); v.a = 1; v.hvem = Math.floor(rand(HUSFOLK.length)); sfx.creak(); sfx.giggle(); void q.tween(v, { a: 0.99 }, 2.2).then(() => q.tween(v, { a: 0 }, 0.35)); },
    (_, q) => { V.forEach((v, i) => void q.wait(i * 0.12).then(() => { v.lys = true; tone(440 * 2 ** (i / 12), { type: 'triangle', dur: 0.12, vol: 0.2 }); })); void q.wait(3).then(() => V.forEach((v) => (v.lys = false))); },
    (_, q) => { kat = 1; sfx.meow(); void q.wait(3).then(() => { kat = 0; }); }, (_, q) => { sfx.dingdong(); V.forEach((v, i) => { v.hvem = i % HUSFOLK.length; void q.wait(0.5 + i * 0.1).then(() => { v.a = 1; return q.tween(v, { a: 0.99 }, 1.6); }).then(() => q.tween(v, { a: 0 }, 0.3)); }); },
  ]); return [n];
};
/** Den lille røde bus: tryk, og den kører en tur og kommer igen fra den anden side. */
const bus: Lav = (s, x, T) => {
  let a = 0, koer = 0, X = x; const c = pick([PAL.yellow, PAL.red, '#4fc2b4']);
  const n = liv(s, 'bus', (g, l) => {
    g.rotate(skaelv(l, 0.015)); still(g, 'bus' + c, 230, 150, (q) => { shadow(q, 0, 0, 100); clay(q, box(-98, -108, 196, 94, [22, 34, 16, 12]), c, -108, -14, 6); fill(q, box(-98, -48, 196, 9, 0), '#fff6e6'); clay(q, box(94, -36, 9, 14, 4), '#fff3b0', -36, -22, 1); }, 18);
    for (const [i, k] of (['hund', 'gris', 'kanin'] as DyrId[]).entries()) { const r = box(-86 + i * 48, -96, 40, 40, 8); fill(g, r, '#cdeef9'); g.save(); g.clip(r); g.translate(-66 + i * 48, -24); g.scale(0.28, 0.28); dyret(g, 'tg.bus' + k, k, { t: l.t, happy: l.glad > 0, open: l.glad }, 0.35); g.restore(); } const f = box(60, -96, 30, 44, [6, 20, 5, 5]); fill(g, f, '#cdeef9'); gloss(g, 70, -84, 6, 3);
    for (const d of [-58, 58]) wheel(g, d, -13, 18, a);
  }, { x, y: T - 48, z: 1.4, w: 200, h: 120, hy: -56 }, [
    (l, q) => { if (koer) return; koer = 1; X = l.x; const t0 = X; tone(392, { type: 'triangle', dur: 0.12, vol: 0.2 }); tone(330, { type: 'triangle', dur: 0.24, vol: 0.2, at: 0.16 }); void q.tween(l, { x: q.camX + q.w + 160 }, 1.6, ease.in).then(() => { l.x = q.camX - 160; return q.tween(l, { x: t0 }, 1.8, ease.out); }).then(() => { koer = 0; }); },
    (l) => { l.poke(12); sfx.boing(); fx.puff(l.x - 100, T - 60, '#d9d3e6', 5); }, (l, q) => { sfx.giggle(); flok(q, l.x, T - 150, 'node', 3, 50); },
  ]); const up = n.update!; let foer = x; n.update = (dt) => { up(dt); if (koer) a += (n.x - foer) / 18; foer = n.x; }; return [n];
};
/** Lygtepælen: lyset tiltrækker natsværmere, og nogen har hængt en ballon op. */
const lygte: Lav = (s, x, T) => {
  let lys = 0, b = 1; const st = { y: 0 };
  return [liv(s, 'lygte', (g, l) => {
    g.rotate(skaelv(l, 0.015)); if (lys > 0) { g.save(); g.globalAlpha *= clamp(lys) * 0.5; const gr = g.createRadialGradient(0, -214, 0, 0, -214, 110); gr.addColorStop(0, '#fff0a8'); gr.addColorStop(1, 'rgba(255,240,168,0)'); g.fillStyle = gr; g.fillRect(-120, -330, 240, 240); g.restore(); }
    still(g, 'lygte' + (lys > 0), 110, 290, (q) => { shadow(q, 0, 0, 30); clay(q, box(-6, -190, 12, 192, 4), '#5f7f86', -190, 2, 3); clay(q, box(-18, -14, 36, 16, 6), '#5f7f86', -14, 2, 2); clay(q, box(-20, -196, 40, 10, 4), '#5f7f86', -196, -186, 1.5); fill(q, path((p) => { p.moveTo(-15, -196); p.lineTo(-21, -236); p.lineTo(21, -236); p.lineTo(15, -196); p.closePath(); }), lys > 0 ? '#fff3b0' : '#dfeaf2'); clay(q, path((p) => { p.moveTo(-28, -234); p.lineTo(0, -262); p.lineTo(28, -234); p.closePath(); }), '#5f7f86', -262, -234, 2); });
    if (b) { const y = -150 - st.y; line(g, 'rgba(59,47,74,.45)', 2.5, (q) => { q.moveTo(8, -110 - st.y); q.quadraticCurveTo(26, -130 - st.y, 28, y); }); g.save(); g.translate(28, y - 34); g.rotate(Math.sin(l.t * 1.7) * 0.08); clay(g, oval(0, 0, 25, 31), PAL.red, -31, 31, 4); gloss(g, -9, -12, 5, 8, 0.4); g.restore(); }
  }, { x, y: T - 88, z: 1.1, w: 90, h: 260, hy: -130 }, [
    (_, q) => { lys = 1; sfx.tap(); flok(q, x, T - 300, 'sommerfugl', 3, 20); void q.wait(3).then(() => { lys = 0; }); },
    (_, q) => { if (!b) { b = 1; st.y = 0; sfx.boing(); return; } sfx.slide(); void q.tween(st, { y: 700 }, 2.6, ease.in).then(() => { b = 0; st.y = 0; return q.wait(3); }).then(() => { b = 1; sfx.plop(); }); }, (_, q) => { if (b) { sfx.pop(); fx.sparkle(x + 28, T - 270, PAL.red, 12); b = 0; void q.wait(2.5).then(() => { b = 1; }); } else { lys = 1; sfx.ding(); void q.wait(1).then(() => { lys = 0; }); } },
  ])];
};

// ---- Strand ----
/** Hvalen ude i vandet. */
const hval: Lav = (s, x, T) => {
  const st = { v: 0, y: 0, s: 0 }, y = T - 124;
  const n = liv(s, 'hval', (g, l) => {
    g.beginPath(); g.rect(-190, -420, 380, 424); g.clip(); g.translate(0, 26 - st.y * 130 + Math.sin(l.t * 1.6) * 5); g.rotate(st.v * TAU); if (st.s > 0.02) for (let i = 0; i < 5; i++) line(g, 'rgba(255,255,255,.85)', 7, (q) => { q.moveTo(18, -104); q.quadraticCurveTo(18 + (i - 2) * 12, -190 * st.s, 18 + (i - 2) * 30, -140 * st.s - 10 * Math.sin(l.t * 9 + i)); });
    still(g, 'hval', 330, 190, (q) => { clay(q, path((p) => { p.moveTo(110, -40); p.quadraticCurveTo(150, -60, 142, -110); p.quadraticCurveTo(120, -108, 112, -88); p.quadraticCurveTo(96, -112, 76, -108); p.quadraticCurveTo(74, -64, 104, -44); p.closePath(); }), '#4f86d8', -112, -40, 4); clay(q, path((p) => { p.moveTo(-128, -10); p.bezierCurveTo(-140, -110, 0, -138, 60, -78); p.quadraticCurveTo(90, -46, 124, -52); p.bezierCurveTo(130, -10, 70, 26, 0, 26); p.bezierCurveTo(-70, 26, -122, 22, -128, -10); }), '#6fa8f0', -120, 26, 8); fill(q, path((p) => { p.moveTo(-126, -6); p.quadraticCurveTo(-60, 14, 40, 0); p.quadraticCurveTo(20, 26, -20, 26); p.bezierCurveTo(-80, 26, -120, 22, -126, -6); }), '#e8f4ff'); }, 36);
    eyes(g, -70, -44, 44, 8, { happy: l.glad > 0 }); mouth(g, -72, -26, 26, l.glad * 0.7); cheeks(g, -70, -28, 76, 12);
  }, { x, y, z: 0.35, w: 290, h: 150, hy: -50 }, [
    (_, q) => { sfx.blow(); sfx.splash(); void q.tween(st, { s: 1 }, 0.3, ease.back).then(() => q.wait(1.3)).then(() => q.tween(st, { s: 0 }, 0.3)); },
    (_, q) => { sfx.splash(); void q.tween(st, { y: 1 }, 0.5, ease.out).then(() => q.tween(st, { y: 0 }, 0.6, ease.in)).then(() => sfx.splash()); void q.tween(st, { v: 1 }, 1.1, ease.inOut).then(() => { st.v = 0; }); },
    () => { tone(180, { to: 420, dur: 0.7, vol: 0.3, attack: 0.1 }); tone(420, { to: 160, dur: 0.9, vol: 0.3, at: 0.7, attack: 0.1 }); fx.hearts(x - 60, y - 90, 4); },
  ]); return [n];
};
/** Krabben og sandslottet: den bor i det, og den er stolt af det. */
const slotOgKrabbe: Lav = (s, x, T) => {
  const st = { v: 1, kx: 0 }; let dans = 0;
  const slot = liv(s, 'sandslot', (g, l) => { g.rotate(skaelv(l, 0.02)); g.scale(1, st.v); still(g, 'sandslot', 240, 200, (q) => { const c = '#eec27a'; shadow(q, 0, 0, 100); for (const [a, b, h] of [[-66, 40, 92], [66, 40, 92], [0, 56, 128]]) { clay(q, box(a - b / 2, -h, b, h + 2, 4), c, -h, 2, 4); for (let i = 0; i < 3; i++) clay(q, box(a - b / 2 + i * (b / 3) + 1, -h - 13, b / 3 - 4, 16, 3), c, -h - 13, -h + 3, 1.5); } clay(q, box(-96, -48, 192, 50, 6), light(c, 0.12), -48, 2, 4); fill(q, path((p) => { p.moveTo(-16, 2); p.lineTo(-16, -22); p.arc(0, -22, 16, Math.PI, 0); p.lineTo(16, 2); p.closePath(); }), '#a8743a'); for (const a of [-66, 66]) fill(q, circle(a, -64, 7), '#a8743a'); line(q, '#a9714b', 4, (r) => { r.moveTo(0, -140); r.lineTo(0, -176); }); clay(q, poly(2, -176, 36, -165, 2, -153), PAL.pink, -176, -153, 2); }, 16); }, { x, y: T - 28, z: 1.2, w: 200, h: 160, hy: -70 }, [
    (_, q) => { sfx.whoosh(); fx.puff(x, T - 60, '#f7e0a8', 10); void q.tween(st, { v: 0.25 }, 0.4, ease.bounce).then(() => q.wait(0.9)).then(() => { sfx.grow(); return q.tween(st, { v: 1 }, 0.7, ease.elastic); }); }, (_, q) => { sfx.fanfare(); titut(q, x, T - 150, 'froe', { s: 0.36, z: 1.1, op: 64 }); }, (_, q) => { dans = 2.5; sfx.giggle(); void q.wait(2.5).then(() => { dans = 0; }); },
  ]);
  const krabbe = liv(s, 'krabbe', (g, l) => {
    const h = Math.max(l.glad, dans > 0 ? 1 : 0); g.translate(st.kx, -Math.abs(Math.sin(l.t * 10)) * 14 * h); shadow(g, 0, 2, 44); for (const d of [-1, 1]) { for (let i = 0; i < 3; i++) line(g, '#e2604e', 6, (q) => { q.moveTo(d * 24, -14); q.lineTo(d * (40 + i * 5), -4 + i * 2 - Math.max(0, Math.sin(l.t * 12 + i)) * 5); }); g.save(); g.translate(d * 38, -34); g.rotate(d * (0.5 + h * Math.sin(l.t * 12) * 0.4)); clay(g, path((p) => { p.moveTo(-6, 8); p.bezierCurveTo(-24, -14, -14, -34, 0, -34); p.lineTo(0, -16); p.lineTo(8, -34); p.bezierCurveTo(24, -28, 18, -4, 6, 8); p.closePath(); }), '#ff7a5e', -34, 8, 3); g.restore(); line(g, '#e2604e', 5, (q) => { q.moveTo(d * 10, -30); q.lineTo(d * 11, -48); }); }
    clay(g, oval(0, -20, 36, 23), '#ff7a5e', -43, 3, 5); eyes(g, 0, -52, 23, 7, { happy: h > 0 }, true); mouth(g, 0, -22, 20, h * 0.6);
  }, { x: x + 128, y: T - 16, z: 1.4, w: 110, h: 80, hy: -30 }, [
    (_, q) => { sfx.clop(); void q.tween(st, { kx: st.kx > 0 ? -60 : 70 }, 0.7, ease.inOut); }, () => { sfx.snap(); sfx.chop(); }, (_, q) => { dans = 2; sfx.giggle(); void q.wait(2).then(() => { dans = 0; }); flok(q, x + 128 + st.kx, T - 60, 'boble', 4, 30); },
  ]); return [slot, krabbe];
};
/** Sejlbåden: den duver, vender, og skipperen hilser. */
const baad: Lav = (s, x, T) => {
  const st = { v: 0 }; let vind = 0; const y = T - 172, c = pick([PAL.red, PAL.blue, PAL.orange]);
  return [liv(s, 'baad', (g, l) => {
    g.rotate(Math.sin(l.t * 1.5) * 0.05 + skaelv(l, 0.05)); line(g, '#a9714b', 7, (q) => { q.moveTo(0, -20); q.lineTo(0, -132); }); const b = 46 + vind * 22 + Math.sin(l.t * 2) * 4; clay(g, path((p) => { p.moveTo(6, -128); p.quadraticCurveTo(6 + b * 1.4, -80, 6, -34); p.closePath(); }), '#fffaf0', -128, -34, 4); clay(g, path((p) => { p.moveTo(-6, -112); p.quadraticCurveTo(-8 - b * 0.9, -70, -6, -36); p.closePath(); }), c, -112, -36, 4);
    if (st.v > 0.02) { g.save(); g.beginPath(); g.rect(-80, -120, 160, 100); g.clip(); g.translate(-28, -12 + (1 - st.v) * 80); g.scale(0.36, 0.36); dyret(g, 'tg.skip', 'pingvin', { t: l.t, happy: true, open: 0.6 }, 0.4); g.restore(); }
    clay(g, path((p) => { p.moveTo(-66, -28); p.lineTo(70, -28); p.quadraticCurveTo(56, 8, 24, 8); p.lineTo(-34, 8); p.quadraticCurveTo(-58, 4, -66, -28); }), c, -28, 8, 4); fill(g, box(-60, -22, 122, 6, 3), '#fffaf0'); fill(g, oval(0, 9, 78, 7), 'rgba(255,255,255,.65)');
  }, { x, y, z: 0.34, w: 150, h: 150, hy: -60 }, [
    (l, q) => { vind = 1; sfx.blow(); const x0 = l.x; void q.tween(l, { x: x0 + 90 }, 1.2, ease.inOut).then(() => q.tween(l, { x: x0 }, 1.6, ease.inOut)).then(() => { vind = 0; }); }, (_, q) => { sfx.toot(); void op(q, st, 2); }, (l, q) => { sfx.splash(); l.poke(12); flok(q, l.x, y - 120, 'fugl', 2, 10); },
  ])];
};

// ---- Sne ----
/** Snemanden skifter hat, mister næsen og ruller sammen igen. */
const snemand: Lav = (s, x, T) => {
  let hat = 0, naese = 1, hoved = 0; const st = { v: 1, h: 0 };
  return [liv(s, 'snemand', (g, l) => {
    shadow(g, 0, 0, 76); g.rotate(Math.sin(l.t * 1.3) * 0.02 + skaelv(l, 0.04)); g.scale(2 - st.v, st.v); clay(g, circle(0, -52, 56), '#fbfdff', -108, 4, 7); clay(g, circle(0, -132, 42), '#fbfdff', -174, -90, 6); for (const y of [-148, -126, -72]) fill(g, circle(0, y, 5), '#5a4a63');
    for (const d of [-1, 1]) line(g, '#8a5a3b', 7, (q) => { q.moveTo(d * 36, -134); q.lineTo(d * 78, -160 - l.glad * 30 * Math.abs(Math.sin(l.t * 9))); q.moveTo(d * 64, -152); q.lineTo(d * 72, -138); });
    g.save(); g.translate(0, -186 - st.h * 90); g.rotate(hoved); clay(g, circle(0, 0, 34), '#fbfdff', -34, 34, 5); eyes(g, 0, -6, 26, 5.5, { happy: l.glad > 0.3 }); mouth(g, 0, 10, 18, l.glad * 0.7); cheeks(g, 0, 8, 46, 9); if (naese) clay(g, poly(-2, -3, 30, 4, -2, 9), '#ff9a3d', -3, 9, 1.5);
    if (hat % 3 === 0) { clay(g, oval(0, -26, 38, 8), '#5a4a63', -34, -18, 2); clay(g, box(-23, -66, 46, 40, [6, 6, 0, 0]), '#5a4a63', -66, -26, 3); fill(g, box(-23, -38, 46, 9, 0), PAL.red); } else if (hat % 3 === 1) { clay(g, path((p) => { p.moveTo(-32, -18); p.bezierCurveTo(-30, -62, 30, -62, 32, -18); p.closePath(); }), PAL.blue, -54, -18, 3); clay(g, box(-35, -26, 70, 14, 7), '#fffaf0', -26, -12, 2); clay(g, circle(0, -56, 10), '#fffaf0', -66, -46, 2); } else { clay(g, poly(-26, -22, 0, -80, 26, -22), PAL.pink, -80, -22, 3); for (const [a, b] of [[-8, -34], [8, -40], [0, -56]]) fill(g, circle(a, b, 4), '#ffe49a'); }
    g.restore(); clay(g, path((p) => { p.moveTo(-30, -164); p.quadraticCurveTo(0, -150, 30, -164); p.lineTo(32, -150); p.quadraticCurveTo(0, -136, -32, -150); p.closePath(); }), PAL.red, -164, -138, 2); clay(g, box(12, -152, 16, 40, 5), PAL.red, -152, -112, 2);
  }, { x, y: T - 26, z: 1.2, w: 140, h: 240, hy: -116 }, [
    () => { hat++; sfx.boing(); fx.puff(x, T - 230, '#ffffff', 6); }, (_, q) => { if (!naese) return; naese = 0; sfx.pop(); fald(q, x, T - 210, T - 20, (g) => clay(g, poly(-14, -6, 18, 0, -14, 7), '#ff9a3d', -6, 7, 2)); void q.wait(2.6).then(() => { naese = 1; sfx.plop(); }); },
    (_, q) => { sfx.slide(); const o = { v: 0 }; void q.tween(st, { h: 1 }, 0.35, ease.out).then(() => q.tween(st, { h: 0 }, 0.4, ease.bounce)); void q.tween(o, { v: 1 }, 0.75).then(() => { hoved = 0; }); hoved = 0.001; }, (_, q) => { sfx.slide(false); void q.tween(st, { v: 0.45 }, 0.8, ease.in).then(() => q.wait(0.8)).then(() => { sfx.grow(); return q.tween(st, { v: 1 }, 0.8, ease.elastic); }); },
  ])];
};
/** Igloen med alt for mange pingviner. */
const iglo: Lav = (s, x, T) => {
  let ude = 0;
  return [liv(s, 'iglo', (g, l) => {
    g.rotate(skaelv(l, 0.015)); still(g, 'iglo', 270, 190, (q) => { shadow(q, 0, 0, 120); const p = path((c) => { c.moveTo(-110, 2); c.bezierCurveTo(-112, -178, 112, -178, 110, 2); c.closePath(); }); clay(q, p, '#dcebfd', -134, 2, 7); q.save(); q.clip(p); for (const [y, o] of [[-30, 0], [-62, 24], [-94, 0], [-122, 22]]) { line(q, '#b3cbec', 4, (c) => { c.moveTo(-112, y); c.quadraticCurveTo(0, y - 14, 112, y); }); for (let i = -3; i < 4; i++) line(q, '#b3cbec', 4, (c) => { c.moveTo(i * 44 + o, y - 8); c.lineTo(i * 42 + o, y + 24); }); } q.restore(); clay(q, path((c) => { c.moveTo(-46, 4); c.lineTo(-46, -40); c.arc(0, -40, 46, Math.PI, 0); c.lineTo(46, 4); c.closePath(); }), '#eef5ff', -86, 4, 4); fill(q, path((c) => { c.moveTo(-32, 4); c.lineTo(-32, -38); c.arc(0, -38, 32, Math.PI, 0); c.lineTo(32, 4); c.closePath(); }), '#54679a'); }, 16);
    if (l.t % 5 < 4.8) eyes(g, 0, -36, 20, 5, { look: { x: Math.sin(l.t), y: 0 } }, true);
  }, { x, y: T - 34, z: 1.1, w: 230, h: 150, hy: -64 }, [
    (_, q) => { if (ude > 0) return; const n = 5; ude = n; for (let i = 0; i < n; i++) void q.wait(i * 0.42).then(() => { sfx.squeak(); const d = i % 2 ? 1 : -1, p = q.add((g) => { g.scale(0.36, 0.36); dyret(g, 'tg.iglo' + (i % 2), 'pingvin', { t: q.t + i, walk: 1 }, 0.4); }, { x, y: T - 30, z: 1.3, hitW: 80, hitH: 90, hitY: -36, bag: true }); p.onDown = () => { sfx.giggle(); p.poke(12); fx.hearts(p.x, p.y - 80, 3); }; void q.tween(p, { x: x + d * (150 + i * 24) }, 1.1, ease.lin).then(() => q.wait(1.4)).then(() => q.tween(p, { x }, 1.1, ease.lin)).then(() => { p.dead = true; ude--; }); }); },
    (_, q) => { sfx.ice(); titut(q, x, T - 150, 'isbjoern', { s: 0.5, z: 1.05, op: 90 }); }, (l) => { sfx.boing(); l.poke(10); fx.puff(x, T - 160, '#ffffff', 12); }, (_, q) => { sfx.blow(); flok(q, x, T - 40, 'boble', 5, 40); },
  ])];
};

// ---- Nat ----
/** Teltet med skyggespil. */
const telt: Lav = (s, x, T) => {
  let lys = 0.4, skygge = 0;
  return [liv(s, 'telt', (g, l) => {
    const p = path((q) => { q.moveTo(-112, 2); q.lineTo(-8, -148); q.lineTo(8, -148); q.lineTo(112, 2); q.closePath(); }); g.rotate(skaelv(l, 0.015)); shadow(g, 0, 0, 118); clay(g, p, lys > 0.6 ? '#ffc76a' : '#d98a5c', -148, 2, 6); g.save(); g.clip(p); if (lys > 0.3) { const gr = g.createRadialGradient(0, -34, 0, 0, -34, 130); gr.addColorStop(0, `rgba(255,240,170,${lys})`); gr.addColorStop(1, 'rgba(255,200,110,0)'); g.fillStyle = gr; g.fillRect(-120, -150, 240, 154); }
    if (skygge > 0) { g.globalAlpha *= 0.62 * clamp(skygge * 3); const c = '#6b3f4a', m = Math.floor(l.tryk) % 3, a = Math.sin(l.t * 6) * 0.2; if (m === 0) { fill(g, oval(0, -14, 22, 34), c); for (const d of [-1, 1]) { g.save(); g.translate(d * 9, -50); g.rotate(d * 0.2 + a * d); fill(g, oval(0, -20, 7, 24), c); g.restore(); } fill(g, circle(0, -50, 17), c); } else if (m === 1) { fill(g, circle(-6, -44, 26), c); fill(g, path((q) => { q.moveTo(14, -54); q.lineTo(58, -46 + a * 40); q.lineTo(14, -38); q.closePath(); }), c); fill(g, box(-22, -26, 34, 50, 10), c); } else { for (const d of [-1, 1]) { g.save(); g.translate(d * 12, -40); g.rotate(d * (0.9 + a)); fill(g, path((q) => { q.moveTo(0, 0); q.quadraticCurveTo(d * 40, -40, d * 70, -6); q.quadraticCurveTo(d * 34, -6, 0, 14); }), c); g.restore(); } fill(g, circle(0, -40, 14), c); } } g.restore();
    line(g, '#8a5a3b', 6, (q) => { q.moveTo(0, -146); q.lineTo(0, -162); }); line(g, 'rgba(90,40,40,.35)', 4, (q) => { q.moveTo(0, -146); q.lineTo(0, 0); });
  }, { x, y: T - 32, z: 1.1, w: 210, h: 160, hy: -72 }, [
    (_, q) => { lys = 1; skygge = 1; sfx.tap(); sfx.giggle(); void q.wait(3).then(() => { lys = 0.4; skygge = 0; }); }, (_, q) => { lys = 1; skygge = 1; sfx.hoot(); void q.wait(2.6).then(() => { lys = 0.4; skygge = 0; }); }, (_, q) => { lys = 0; sfx.tap(); titut(q, x, T - 34, pick(['hund', 'killing', 'raev']), { s: 0.5, z: 1.3, op: 100 }); void q.wait(2).then(() => { lys = 0.4; }); }, (l) => { sfx.boing(); l.poke(10); },
  ])];
};
/** Bålet: gnister, skumfiduser og ildfluer. */
const baal: Lav = (s, x, T) => {
  let stor = 1; const st = { v: 0 };
  return [liv(s, 'baal', (g, l) => {
    g.save(); const gr = g.createRadialGradient(0, -30, 0, 0, -30, 150); gr.addColorStop(0, 'rgba(255,200,110,.4)'); gr.addColorStop(1, 'rgba(255,200,110,0)'); g.fillStyle = gr; g.fillRect(-160, -190, 320, 320); g.restore();
    for (const r of [-0.35, 0.35]) { g.save(); g.translate(0, -10); g.rotate(r); clay(g, box(-46, -8, 92, 16, 8), '#a9714b', -8, 8, 3); g.restore(); } g.save(); g.translate(0, -18); flame(g, l.t, 1.9 * stor); g.translate(-20, 4); flame(g, l.t + 2, 1.3 * stor); g.translate(40, 0); flame(g, l.t + 4, 1.3 * stor); g.restore();
    if (st.v > 0.01) { g.save(); g.translate(64, -20); g.rotate(-0.9 * st.v); line(g, '#8a5a3b', 5, (q) => { q.moveTo(20, 40); q.lineTo(-10, -56); }); clay(g, box(-25, -78, 28, 26, 8), stor > 1.2 ? '#e0a56e' : '#fff6e6', -78, -52, 3); eyes(g, -11, -67, 12, 2.6, { happy: true }); g.restore(); }
  }, { x, y: T - 26, z: 1.2, w: 130, h: 120, hy: -40 }, [
    (_, q) => { stor = 1.5; sfx.whoosh(); for (let i = 0; i < 14; i++) fx.emit({ x, y: T - 60, vx: rand(90, -90), vy: rand(-140, -320), life: 1.2, size: rand(9, 5), color: '#ffcb3a', kind: 'dot', drag: 0.6 }); void q.wait(1.4).then(() => { stor = 1; }); }, (_, q) => { sfx.sizzle(); void op(q, st, 2.6); }, (_, q) => { flok(q, x, T - 100, 'ildflue', 6, 60); },
  ])];
};
/** Stjernebilledet: hvert tryk tænder endnu en stjerne, og til sidst kan man se, hvad det er. */
const stjernebillede: Lav = (s, x, T) => {
  const P = [[-86, -10], [-44, -34], [-6, -22], [26, 4], [22, 44], [78, 50], [84, 8]], y = Math.max(108, T - 380); let n0 = 0, hel = 0;
  const n = liv(s, 'stjerner', (g, l) => {
    if (n0 > 1) line(g, `rgba(255,246,200,${0.5 + hel * 0.4})`, 4, (q) => { P.slice(0, n0).forEach(([a, b], i) => (i ? q.lineTo(a, b) : q.moveTo(a, b))); if (n0 === 7) q.lineTo(P[3][0], P[3][1]); });
    if (hel > 0) { g.save(); g.globalAlpha *= clamp(hel) * 0.9; g.translate(-14, 92); g.scale(0.62, 0.62); dyret(g, 'tg.bjoern', 'isbjoern', { t: l.t, happy: true, open: 0.6 }, 0.5); g.restore(); }
    P.forEach(([a, b], i) => { g.save(); g.translate(a, b); g.rotate(l.t * 0.3 + i); starPath(g, (i < n0 ? 15 : 8) + Math.sin(l.t * 3 + i * 2) * 1.6); g.fillStyle = i < n0 ? '#ffe49a' : 'rgba(255,248,220,.75)'; g.fill(); g.restore(); });
  }, { x, y, z: 0.4, w: 230, h: 150, hy: 14 }, []);
  n.onDown = () => { n.tryk++; n.glad = 1; if (hel > 0) return; bell(523 * 2 ** ([0, 2, 4, 5, 7, 9, 12][n0] / 12), 0.3); fx.sparkle(n.x + P[n0][0], y + P[n0][1], '#ffe49a', 8, 160); if (++n0 === 7) { hel = 1; sfx.magic(); void s.wait(4).then(() => { hel = 0; n0 = 0; }); } }; return [n];
};

// ---- Mark ----
/** Koen på marken. Tryk nok gange, og den opdager, at den kan flyve. */
const ko: Lav = (s, x, T) => {
  const st = { x: 0, y: 0, r: 0 }; let tygger = 0, optaget = false;
  return [liv(s, 'ko', (g, l) => { g.translate(st.x, st.y); g.rotate(st.r); if (st.y > -20) shadow(g, 0, 0, 60); dyret(g, 'tg.ko', 'ko', { t: l.t, happy: l.glad > 0.3 || st.y < -30, open: tygger > 0 ? 0.3 + Math.sin(l.t * 9) * 0.3 : l.glad * 0.7, air: st.y < -20 }, 0.8); }, { x, y: T - 30, z: 1.2, w: 150, h: 180, hy: -90 }, [
    () => sfx.moo(), (_, q) => { tygger = 2; sfx.munch(); fx.puff(x, T - 40, '#8fd67d', 5); void q.wait(2).then(() => { tygger = 0; }); }, (_, q) => { sfx.boing(); void q.tween(st, { y: -90 }, 0.3, ease.out).then(() => q.tween(st, { y: 0 }, 0.5, ease.bounce)); }, () => { sfx.prut(); fx.puff(x + 40, T - 60, '#d9f0c0', 6); },
  ], (_, q) => { if (optaget) return; optaget = true; sfx.moo(); sfx.slide(); void q.tween(st, { y: -330, r: -0.4 }, 0.9, ease.out).then(() => { fund(q, 'tog.flyveko', x, T - 330); return q.tween(st, { x: 170, y: -300, r: TAU }, 1.2, ease.inOut); }).then(() => { sfx.slide(false); return q.tween(st, { x: 0, y: 0 }, 1, ease.bounce); }).then(() => { st.r = 0; optaget = false; sfx.moo(); }); })];
};
/** Høstakken på marken: der bor en mus. */
const hoestak: Lav = (s, x, T) => [liv(s, 'hoestak', (g, l) => { g.rotate(skaelv(l, 0.03)); still(g, 'hoestak', 230, 180, (q) => { shadow(q, 0, 0, 104); clay(q, path((p) => { p.moveTo(-96, 2); p.bezierCurveTo(-100, -90, -50, -140, 0, -142); p.bezierCurveTo(50, -140, 100, -90, 96, 2); p.quadraticCurveTo(0, 12, -96, 2); }), '#f3c552', -142, 4, 8); for (let i = 0; i < 26; i++) { const a = -80 + ((i * 47) % 160), b = -18 - ((i * 31) % 96); if (Math.abs(a) > 84 + b * 0.5) continue; line(q, i % 2 ? 'rgba(160,105,30,.35)' : 'rgba(255,240,180,.8)', 3, (c) => { c.moveTo(a, b); c.lineTo(a + 13, b - 12); }); } }); }, { x, y: T - 28, z: 1.15, w: 190, h: 140, hy: -66 }, [
  (_, q) => titut(q, x + rand(30, -30), T - 130, pick(['kanin', 'hane', 'killing']), { s: 0.44, z: 1.1, op: 80 }), (_, q) => { flok(q, x, T - 120, 'blad', 9, 60); }, (l) => { sfx.boing(); l.poke(14); }, (_, q) => titut(q, x, T - 40, 'gris', { s: 0.5, z: 1.2, op: 80 }),
])];

// ---- Rummet ----
const ufo: Lav = (s, x, T) => {
  const st = { v: 0, x: 0 }; let hvem: DyrId = 'ko';
  return [liv(s, 'ufo', (g, l) => {
    g.translate(st.x, Math.sin(l.t * 1.8) * 9); g.rotate(Math.sin(l.t * 1.2) * 0.06 + skaelv(l, 0.05)); if (st.v > 0) { g.save(); g.globalAlpha *= 0.45 * st.v; fill(g, poly(-34, 20, 34, 20, 96, 210, -96, 210), '#c9ff9a'); g.restore(); g.save(); g.translate(Math.sin(l.t * 5) * 5, 196 - st.v * 110); g.scale(0.36, 0.36); g.rotate(Math.sin(l.t * 3) * 0.3); dyret(g, 'tg.ufo' + hvem, hvem, { t: l.t, happy: true, open: 0.7, air: true }, 0.4); g.restore(); }
    clay(g, path((p) => { p.moveTo(-44, -14); p.bezierCurveTo(-40, -76, 40, -76, 44, -14); p.closePath(); }), '#cdeef9', -62, -14, 3); g.save(); g.translate(0, 6); g.scale(0.3, 0.3); dyret(g, 'tg.pilot', 'rumvaesen', { t: l.t, happy: l.glad > 0, open: l.glad }, 0.4); g.restore(); clay(g, oval(0, 0, 92, 26), '#9b8bea', -26, 26, 5); for (let i = -2; i <= 2; i++) fill(g, circle(i * 32, 6 - Math.abs(i) * 3, 7), Math.floor(l.t * 4 + i) % 2 ? '#ffe49a' : '#ff8fba');
  }, { x, y: Math.max(150, T - 330), z: 0.6, w: 190, h: 120 }, [
    (_, q) => { hvem = pick(['ko', 'gris', 'faar', 'pingvin']); sfx.zap(); void op(q, st, 2.2, 0.8, 0.6); }, (_, q) => { sfx.slide(); void q.tween(st, { x: 130 }, 0.3, ease.back).then(() => q.tween(st, { x: -130 }, 0.4, ease.inOut)).then(() => q.tween(st, { x: 0 }, 0.4, ease.back)); }, () => { [0, 4, 7, 4, 9].forEach((k, i) => tone(523 * 2 ** (k / 12), { type: 'square', dur: 0.16, vol: 0.06, at: i * 0.17 })); },
  ])];
};
const planet: Lav = (s, x, T) => {
  let fart = 1, T0 = 0; const y = Math.max(130, T - 390);
  const n = liv(s, 'planet', (g, l) => { for (const bag of [true, false]) { if (!bag) { clay(g, circle(0, 0, 54), '#ffb35e', -54, 54, 6); g.save(); g.clip(circle(0, 0, 54)); for (let i = 0; i < 4; i++) line(g, 'rgba(255,250,230,.4)', 9, (q) => { const b = -40 + i * 27 + Math.sin(T0 + i) * 3; q.moveTo(-60, b + 8); q.quadraticCurveTo(0, b - 4, 60, b - 8); }); g.restore(); eyes(g, Math.sin(T0) * 8, -8, 34, 7, { happy: l.glad > 0.3 }); mouth(g, Math.sin(T0) * 8, 8, 20, l.glad * 0.7); cheeks(g, Math.sin(T0) * 8, 6, 56, 11); } g.save(); g.rotate(-0.25); g.strokeStyle = '#f0a8d0'; g.lineWidth = 11; g.beginPath(); g.ellipse(0, 4, 94, 24, 0, bag ? Math.PI : 0, bag ? TAU : Math.PI); g.stroke(); const a = T0 * 1.4, inde = Math.sin(a) > 0; if (inde !== bag) fill(g, circle(Math.cos(a) * 94, 4 + Math.sin(a) * 24, 10), '#fff3c4'); g.restore(); } }, { x, y, z: 0.4, w: 170, h: 130 }, [
    (_, q) => { fart = 8; sfx.giggle(); void q.wait(1.6).then(() => { fart = 1; }); }, () => { sfx.magic(); fx.sparkle(x, y, '#ffe49a', 20, 380); }, (_, q) => { sfx.whoosh(); komet(q); },
  ]); const up = n.update!; n.update = (dt) => { up(dt); T0 += dt * fart; }; return [n];
};
/** Et stjerneskud hen over himlen. */
export function komet(s: Scene) { const y = rand(180, 80), d = rand() < 0.5 ? 1 : -1, n = s.add((g) => { g.scale(d, 1); const gr = g.createLinearGradient(-190, -50, 0, 0); gr.addColorStop(0, 'rgba(255,240,180,0)'); gr.addColorStop(1, 'rgba(255,240,180,.8)'); fill(g, poly(0, -9, 0, 9, -190, -50), '#fff'); g.fillStyle = gr; g.globalAlpha *= 0.9; g.rotate(s.t * 4); starPath(g, 22); g.fillStyle = '#ffe49a'; g.fill(); }, { x: s.camX + (d > 0 ? -60 : s.w + 60), y, z: 0.7, alpha: 0.95 }); void s.tween(n, { x: s.camX + (d > 0 ? s.w + 240 : -240), y: y + 150 }, 1.7, ease.lin).then(() => { n.dead = true; }); }
/** Raketten, der altid er klar: tre, to, en! */
const raket: Lav = (s, x, T) => {
  const st = { y: 0 }; let ild = 0, travl = false;
  return [liv(s, 'raket', (g, l) => { if (st.y > -10) shadow(g, 0, 0, 60); g.translate(ild > 0 ? Math.sin(l.t * 60) * 2 : 0, st.y); if (ild > 0) { g.save(); g.translate(0, -6); g.scale(1, -1); flame(g, l.t, 2.2); g.restore(); } for (const d of [-1, 1]) clay(g, path((p) => { p.moveTo(d * 30, -86); p.quadraticCurveTo(d * 70, -56, d * 62, -4); p.quadraticCurveTo(d * 46, -26, d * 28, -26); p.closePath(); }), PAL.red, -86, -4, 4); clay(g, path((p) => { p.moveTo(0, -230); p.bezierCurveTo(56, -180, 50, -70, 32, -16); p.lineTo(-32, -16); p.bezierCurveTo(-50, -70, -56, -180, 0, -230); }), '#fffaf0', -230, -16, 7); clay(g, path((p) => { p.moveTo(0, -230); p.bezierCurveTo(26, -206, 36, -180, 40, -160); p.quadraticCurveTo(0, -148, -40, -160); p.bezierCurveTo(-36, -180, -26, -206, 0, -230); }), PAL.red, -230, -152, 4); clay(g, circle(0, -112, 25), PAL.yellow, -137, -87, 3); const r = circle(0, -112, 18); fill(g, r, '#8fd6f5'); g.save(); g.clip(r); g.translate(0, -74); g.scale(0.24, 0.24); dyret(g, 'tg.raket', 'killing', { t: l.t, happy: true, open: ild > 0 ? 0.9 : 0.1 }, 0.3); g.restore(); }, { x, y: T - 30, z: 1.2, w: 130, h: 240, hy: -112 }, [
    (_, q) => { if (travl) return; travl = true; [0, 1, 2].forEach((i) => tone(440, { type: 'triangle', dur: 0.16, vol: 0.25, at: i * 0.4 })); void q.wait(1.2).then(() => { ild = 1; sfx.blow(); sfx.whoosh(); fx.puff(x, T - 30, '#ffffff', 14); return q.tween(st, { y: -760 }, 1.4, ease.in); }).then(() => q.wait(1.2)).then(() => q.tween(st, { y: 0 }, 1.8, ease.out)).then(() => { ild = 0; travl = false; sfx.snap(); }); }, () => { ild = 0.6; sfx.prut(); fx.puff(x, T - 26, '#ffffff', 8); void s.wait(0.6).then(() => { if (!travl) ild = 0; }); }, (l) => { sfx.meow(); l.poke(8); fx.hearts(x, T - 180, 3); },
  ])];
};

// ---- Under vandet (gave) ----
const blaeksprutte: Lav = (s, x, T) => {
  let c: string = '#c98af0', blaek = 0;
  return [liv(s, 'blaeksprutte', (g, l) => { shadow(g, 0, 0, 80); for (let i = 0; i < 6; i++) { const d = i - 2.5, v = Math.sin(l.t * (l.glad > 0 ? 9 : 2) + i) * 9; line(g, dark(c, 0.06), 19, (q) => { q.moveTo(d * 17, -56); q.quadraticCurveTo(d * 30, -20, d * 36 + v, -8 - Math.abs(v)); }); } clay(g, path((p) => { p.moveTo(-58, -56); p.bezierCurveTo(-88, -190, 88, -190, 58, -56); p.quadraticCurveTo(0, -30, -58, -56); }), c, -158, -46, 8); eyes(g, 0, -104, 50, 12, { happy: l.glad > 0.3 }, true); mouth(g, 0, -80, 24, l.glad * 0.7); cheeks(g, 0, -84, 82, 13); for (const [a, b, r] of [[-26, -140, 7], [10, -146, 9], [34, -130, 6]]) fill(g, circle(a, b, r), light(c, 0.4)); if (blaek > 0) { g.globalAlpha *= clamp(blaek); fill(g, circle(-70, -60, 40), '#5a4a8a'); fill(g, circle(-108, -78, 30), '#5a4a8a'); fill(g, circle(-96, -36, 26), '#5a4a8a'); } }, { x, y: T - 28, z: 1.2, w: 170, h: 170, hy: -76 }, [
    () => { c = pick(['#ff8fba', '#4fc2b4', '#ffa552', '#6fa8f0', '#c98af0'].filter((q) => q !== c)); sfx.magic(); }, (_, q) => { blaek = 1; sfx.splash(); const v = { a: 1.6 }; void q.tween(v, { a: 0 }, 1.6).then(() => { blaek = 0; }); }, (_, q) => { sfx.giggle(); flok(q, x, T - 170, 'boble', 6, 50); }, (_, q) => { [0, 1, 2, 3, 4, 5].forEach((i) => void q.wait(i * 0.13).then(() => sfx.count((i % 5) + 1))); },
  ])];
};
const fiskestime: Lav = (s, x, T) => {
  let om = 1; const y = T - 330, F = [PAL.orange, PAL.yellow, PAL.pink, PAL.red, '#4fc2b4', PAL.purple], st = { r: 1 };
  return [liv(s, 'fisk', (g, l) => { F.forEach((c, i) => { const a = l.t * 0.7 * om + (i / 6) * TAU, X = Math.cos(a) * 96 * st.r, Y = Math.sin(a) * 38 * st.r; g.save(); g.translate(X, Y); g.scale(Math.sin(a) * om > 0 ? -1 : 1, 1); clay(g, poly(-20, 0, -42, -15, -42, 15), dark(c, 0.1), -15, 15, 2); clay(g, oval(0, 0, 26, 17), c, -17, 17, 3); fill(g, circle(12, -4, 4), '#3b2f4a'); fill(g, circle(11, -5, 1.4), '#fff'); g.restore(); }); }, { x, y, z: 0.6, w: 250, h: 130 }, [
    (_, q) => { sfx.plop(); void q.tween(st, { r: 2.3 }, 0.3, ease.out).then(() => q.tween(st, { r: 1 }, 1.1, ease.inOut)); }, () => { om = -om; sfx.whoosh(); }, (_, q) => { flok(q, x, y, 'boble', 7, 90); },
  ])];
};
const kiste: Lav = (s, x, T) => {
  const st = { v: 0 }; let i = 0;
  return [liv(s, 'kiste', (g, l) => { shadow(g, 0, 0, 80); if (st.v > 0.02) { for (const [a, b, c] of [[-34, -60, '#ffcb3a'], [0, -70, '#ffe08a'], [32, -60, '#ffcb3a'], [-14, -56, '#ff8fba'], [18, -58, '#7fd3f0']] as const) clay(g, circle(a, b, 15), c, b - 15, b + 15, 3); g.save(); g.beginPath(); g.rect(-90, -260, 180, 200); g.clip(); g.translate(0, -56 + (1 - st.v) * 90); g.scale(0.44, 0.44); const k = (['froe', 'spoegelse', 'sael'] as DyrId[])[i % 3]; dyret(g, 'tg.kiste' + k, k, { t: l.t, happy: true, open: 0.6 }, 0.45); g.restore(); } clay(g, box(-66, -58, 132, 60, 8), '#a9714b', -58, 2, 5); for (const d of [-44, 44]) fill(g, box(d - 7, -58, 14, 60, 0), '#ffcb3a'); g.save(); g.translate(0, -58); g.scale(1, 1 - st.v * 1.6); clay(g, path((p) => { p.moveTo(-68, 0); p.bezierCurveTo(-66, -52, 66, -52, 68, 0); p.closePath(); }), '#c98a55', -40, 0, 4); g.restore(); clay(g, box(-11, -64, 22, 24, 6), '#ffcb3a', -64, -40, 2); }, { x, y: T - 26, z: 1.2, w: 150, h: 120, hy: -46 }, [
    (_, q) => { i++; sfx.creak(); void op(q, st, 2.2); }, (_, q) => { i++; sfx.fanfare(); void op(q, st, 2); fx.sparkle(x, T - 90, '#ffd75e', 18, 300); }, (_, q) => { flok(q, x, T - 80, 'boble', 6, 40); sfx.plop(); },
  ])];
};

/** Hvad der bor i hvert land. De første passer på en station (fra venstre mod højre); hele listen bruges langs køreturen. */
export const BEBOERE: Record<LandId, Lav[]> = {
  skov: [hultTrae, bikube, (s, x, T) => [trae(s, x, T - 34, 1.05, { gran: true, c: '#4f9f74' })], (s, x, T) => [busk(s, x, T - 24, 1.1, { baer: '#ff6258' })], (s, x, T) => [svamp(s, x, T - 22, 1.2)], (s, x, T) => [trae(s, x, T - 34, 1.05)]],
  mark: [ko, hoestak, (s, x, T) => [trae(s, x, T - 34, 1.1)], (s, x, T) => [skud(s, x, T - 22, 1.2)], (s, x, T) => [busk(s, x, T - 24, 1.05)]],
  by: [hus('#ffd98a', '#e2705a', 3, 1), hus('#a9d8e8', '#7f7fc0', 2, 2), lygte, bus],
  strand: [hval, baad, slotOgKrabbe, (s, x, T) => [sten(s, x, T - 22, 1.2, { under: 'froe' })]],
  sne: [snemand, iglo, (s, x, T) => [trae(s, x, T - 34, 1.05, { gran: true, c: '#5fa89c' })], (s, x, T) => [sten(s, x, T - 22, 1.2, { c: '#dbe7f8', under: 'sael' })]],
  nat: [telt, baal, stjernebillede, (s, x, T) => [trae(s, x, T - 34, 1.1, { gran: true, c: '#3f7f7a', dyr: 'sneugle' })], (s, x, T) => [busk(s, x, T - 24, 1.05, { c: '#4a8a78' })]],
  rum: [raket, ufo, planet, (s, x, T) => [sten(s, x, T - 24, 1.3, { c: '#a297cc', under: 'rumvaesen' })]],
  vand: [blaeksprutte, kiste, fiskestime, (s, x, T) => [sten(s, x, T - 24, 1.3, { c: '#7fb0b8', under: 'sael' })]],
};
/** Hvor på bredden de står på stationen. */
export const PLADS: Record<LandId, number[]> = { skov: [0.13, 0.86, 0.36, 0.6], mark: [0.16, 0.85, 0.4, 0.63], by: [0.12, 0.86, 0.33, 0.6], strand: [0.22, 0.72, 0.85], sne: [0.14, 0.85, 0.4], nat: [0.15, 0.85, 0.56, 0.36], rum: [0.13, 0.8, 0.38, 0.66], vand: [0.15, 0.86, 0.5, 0.34] };
export const himmellys = (s: Scene, x: number, y: number, nat: boolean) => sol(s, x, y, 0.72, { nat });
