/** Dagens lille nyhed: én ting, der ikke var her i går. Hvilken det bliver, afgør dag.ts. */
import type { G } from '../../engine/scene';
import { fx, heartPath, starPath } from '../../engine/particles';
import { PAL, blinkAt, box, cheeks, circle, clay, eyes, fill, gloss, line, mouth, oval, path, poly, shadow } from '../../art/kit';
import { bloom, spot, toadstool } from '../../art/envs';
import { bell, hiss, say, sfx, tone } from '../../engine/audio';
import { TAU, clamp, ease, pick, rand, seeded } from '../../engine/util';
import { store } from '../../store';
import { mini, type Ting } from '../ting';
import { blok, sluk, type Sted } from './faelles';

/** To af vennerne på tegningen. Følger dagen, så brevet er det samme, til det er læst. */
const venner = (a: Ting) => { const l = store.figs, i = a.n % l.length; return ['fig:' + l[i], 'fig:' + l[(i * 3 + 1 + (l.length > 1 && (i * 3 + 1) % l.length === i ? 1 : 0)) % l.length]] as const; };
/** Papiret med farveblyant: sol, græs, hus og hjerte, som et barn ville tegne det. */
function tegning(g: G, a: Ting) {
  const r = seeded(a.n + 3), blyant = (c: string, w: number, f: (g: G) => void) => { g.save(); g.globalAlpha *= 0.75; for (let i = 0; i < 2; i++) { g.save(); g.translate(r() * 2.4 - 1.2, r() * 2.4 - 1.2); line(g, c, w, f); g.restore(); } g.restore(); };
  clay(g, box(-150, -112, 300, 224, 8), '#fffdf6', -112, 112, 3); g.save(); g.beginPath(); g.rect(-144, -106, 288, 212); g.clip();
  blyant('#8fd0f5', 5, (q) => { for (let i = 0; i < 9; i++) { q.moveTo(-150 + i * 34, -100 + (i % 2) * 8); q.lineTo(-128 + i * 34, -96 + (i % 3) * 6); } }); blyant('#ffc22e', 6, (q) => { q.arc(104, -64, 20, 0, TAU); for (let i = 0; i < 9; i++) { const v = (i / 9) * TAU; q.moveTo(104 + Math.cos(v) * 28, -64 + Math.sin(v) * 28); q.lineTo(104 + Math.cos(v) * 42, -64 + Math.sin(v) * 42); } });
  blyant('#6cc067', 6, (q) => { for (let i = 0; i < 26; i++) { const x = -146 + i * 11.6; q.moveTo(x, 104); q.lineTo(x + 5, 74 + r() * 10); q.lineTo(x + 9, 104); } });
  blyant('#ff7f73', 5, (q) => { q.moveTo(-132, 60); q.lineTo(-132, -4); q.lineTo(-72, -4); q.lineTo(-72, 60); q.moveTo(-142, -2); q.lineTo(-102, -44); q.lineTo(-62, -2); }); blyant('#7a6ad8', 4, (q) => { q.rect(-112, 24, 20, 36); });
  const [p, q] = venner(a); g.translate(-10, 88); mini(g, p, 118); g.translate(84, 4); g.save(); g.scale(-1, 1); mini(g, q, 108); g.restore(); g.translate(-42, -118); const h = new Path2D(); heartPath(h, 17); fill(g, h, '#ff6b8e'); g.restore();
  for (const x of [-150, 150]) { g.save(); g.translate(x * 0.9, -108); g.rotate(x > 0 ? 0.6 : -0.6); fill(g, box(-26, -9, 52, 18, 2), 'rgba(255,214,120,.8)'); g.restore(); }
}
/** Et brev med hjerte på. I isens rige er det en flaskepost. Åbnes det, folder en tegning sig ud. */
const brev: Sted = {
  dag: true, env: 'gaard', w: 120, h: 90, at: () => [0, 0], hit: [-62, -96, 62, 14],
  draw(g, a, o) {
    if (a.lit) return; const is = a.flip, b = Math.abs(Math.sin(o.t * 2.2)) * 6 * (Math.sin(o.t * 0.8) > 0 ? 1 : 0.2); shadow(g, 0, 2, 50, 0.24); spot(g, 0, -40, 90, '#fff0a8', 0.35 + Math.sin(o.t * 3) * 0.12); g.translate(0, -b);
    if (is) { g.scale(-1, 1); blok(g, 'flaskepost', [-70, -70, 70, 10], o, (q) => { q.rotate(-0.28); clay(q, path((p) => { p.moveTo(-50, -34); p.lineTo(14, -34); p.quadraticCurveTo(28, -32, 32, -24); p.lineTo(54, -24); p.lineTo(54, -8); p.lineTo(32, -8); p.quadraticCurveTo(28, 2, 14, 4); p.lineTo(-50, 4); p.quadraticCurveTo(-60, -15, -50, -34); }), '#9fe0c8', -34, 4, 4); clay(q, box(-38, -26, 46, 22, 9), '#fff6e0', -26, -4, 3); line(q, '#ff6b8e', 5, (c) => { c.moveTo(-15, -26); c.lineTo(-15, -4); }); clay(q, box(52, -26, 14, 20, 4), '#c98a55', -26, -6, 2); gloss(q, -20, -29, 24, 3, 0, 0.7); }); return; }
    g.rotate(-0.08); blok(g, 'brev', [-64, -84, 64, 10], o, (q) => { clay(q, box(-52, -72, 104, 72, 9), '#fffaf0', -72, 0, 5); line(q, 'rgba(190,130,120,.45)', 3.5, (c) => { c.moveTo(-46, -4); c.lineTo(-8, -38); c.moveTo(46, -4); c.lineTo(8, -38); }); clay(q, path((p) => { p.moveTo(-52, -66); p.quadraticCurveTo(-52, -72, -46, -72); p.lineTo(46, -72); p.quadraticCurveTo(52, -72, 52, -66); p.lineTo(6, -30); p.quadraticCurveTo(0, -26, -6, -30); p.closePath(); }), '#ffe3ec', -72, -28, 3); q.save(); q.translate(0, -36); const h = new Path2D(); heartPath(h, 14); clay(q, h, '#ff5f85', -14, 14, 3); q.restore(); });
  },
  over(g, a, o) { if (!a.lit) return; const k = ease.back(clamp(a.v * 1.1)); shadow(g, 0, 2, 90 * k, 0.2); g.translate(0, -150 * k + Math.sin(o.t * 1.6) * 4); g.rotate(Math.sin(o.t * 1.1) * 0.02 + (1 - k) * 0.5); g.scale(k, k); tegning(g, a); },
  tap(r, a) { if (!a.lit) return r.do(a, 'aabn'); if (a.v < 0.8) return; r.do(a, 'vaek'); void r.wait(0.35).then(() => { store.rooms[r.env]!.nyt = undefined; r.drop(a); }); },
  ev(r, a, k) { if (k === 'aabn') { a.lit = true; hiss(3000, { to: 1600, dur: 0.22, vol: 0.25 }); sfx.magic(); fx.hearts(a.x, a.y - 120, 9); const [p, q] = venner(a); for (const v of [p, q]) { const b = r.has(v); if (b) void r.wait(0.6).then(() => r.do(b, 'hjerte')); } if (!r.optager && !r.kino) void r.wait(0.4).then(() => void say('leg.brev')); } else if (k === 'vaek') { sfx.pop(); fx.hearts(a.x, a.y - 150, 14); fx.sparkle(a.x, a.y - 150, '#ffd75e', 18, 300); a.lit = false; } },
  step: (_r, a, dt) => { a.v += ((a.lit ? 1 : 0) - a.v) * (1 - Math.exp(-7 * dt)); },
};
/** Fodspor hen til døren (blå i sne, a.n = 1): her har nogen sovet i nat. rv er vejen fra første spor hen til døren, hero den sovende. */
const spor: Sted = {
  dag: true, env: 'gaard', w: 10, h: 10, at: () => [0, 0], z: -420,
  draw(g, a, o) { g.globalAlpha *= clamp(1 - a.wob); const n = 9, spf = o.nat ? 'rgba(30,20,70,.3)' : a.n ? 'rgba(96,124,190,.4)' : 'rgba(110,70,60,.26)'; for (let i = 0; i < n; i++) { const p = i / (n - 1), x = a.rv * (1 - p) * -1, y = (1 - (1 - p) ** 2) * -a.spin + a.spin; g.save(); g.translate(x + a.rv * 0, y); g.scale(1 - p * 0.25, (1 - p * 0.25) * 0.55); g.rotate((i % 2 ? 1 : -1) * 0.2 + Math.PI / 2); g.translate(0, i % 2 ? 15 : -15); fill(g, oval(0, 0, 15, 10), spf); for (const d of [-7, 0, 7]) fill(g, circle(17, d, 3.6), spf); g.restore(); } },
  tap() {},
  live(r, a, dt) {
    const b = r.ting.find((t) => t.ref === GAEST.get(a)), h = b?.on; if (!b || (!b.asleep && a.wob === 0)) { a.wob = 0.001; if (b) { r.do(b, 'vink'); if (!r.optager) void r.wait(0.3).then(() => void say('leg.sovet')); } store.rooms[r.env]!.nyt = undefined; return; }
    if (a.wob > 0) { a.wob += dt * 0.5; if (a.wob >= 1) r.drop(a); return; }
    if (h?.S?.doer && h.lit && h.v > 0.8) { b.asleep = false; b.happy = 3; sfx.boing(); return; }
    if ((a.rest -= dt) < 0) { a.rest = 1.1; const x = h!.x + 14, y = h!.y - (h!.S!.doer ? h!.h * 0.92 : 70); fx.emit({ x, y, vx: 14, vy: -46, life: 2, size: 1, color: '#fffaf0', kind: 'dot' }); a.q.push(0); }
  },
  over(g, a, o) { void o; a.q.forEach((p, i) => { if (p >= 1) return; g.save(); g.globalAlpha *= Math.sin(p * Math.PI); g.translate(a.px + 10 + p * 40, a.to - p * 90); g.rotate(Math.sin(p * 5 + i) * 0.2); g.scale(0.7 + p * 0.7, 0.7 + p * 0.7); const z = (q: G) => { q.moveTo(-10, -12); q.lineTo(10, -12); q.lineTo(-10, 12); q.lineTo(10, 12); }; line(g, 'rgba(70,50,110,.55)', 13, z); line(g, '#fffaf0', 7, z); g.restore(); }); },
  step: (_r, a, dt) => { a.q = a.q.map((p) => p + dt * 0.5).filter((p) => p < 1); },
};
/** Hvem der sover, for hvert sæt fodspor. */
export const GAEST = new WeakMap<Ting, string>();

/** Regnormen: prik på den, og den dykker og kommer op et andet sted. */
const ORM = [-86, 0, 84];
const orm: Sted = {
  dag: true, env: 'gaard', w: 260, h: 90, at: () => [0, 0], hit: [-130, -96, 130, 18],
  draw(g, a, o) {
    for (const x of ORM) { fill(g, oval(x, 2, 30, 8), o.nat ? '#4d3a5e' : '#a97650'); fill(g, oval(x, 0, 21, 5), o.nat ? '#32274a' : '#7a4f38'); }
    const u = ease.back(clamp(a.v)), x = ORM[a.n % 3], s = Math.sin(o.t * 2.4) * 7; if (a.v < 0.02) return; g.save(); g.beginPath(); g.rect(x - 70, -160, 140, 161); g.clip(); g.translate(x, (1 - u) * 96);
    const krop = (c: string, w: number) => line(g, c, w, (q) => { q.moveTo(0, 30); q.bezierCurveTo(-4, -8, 14 + s, -20, s, -56); }); krop(o.nat ? '#b9699a' : '#ef8fae', 31); krop(o.nat ? '#d98cb4' : '#ffb0c8', 22); for (const y of [-2, -14, -26]) line(g, 'rgba(200,90,130,.35)', 3, (q) => { q.moveTo(-9 + s * 0.4, y); q.quadraticCurveTo(4 + s * 0.5, y + 5, 17 + s * 0.5, y - 1); });
    g.translate(s, -60); eyes(g, 0, -2, 14, 4.6, { blink: blinkAt(o.t, 2), happy: a.happy > 0 }); cheeks(g, 0, 7, 24, 6); mouth(g, 0, 8, 9, a.happy > 0 ? 0.5 : 0); clay(g, path((p) => { p.moveTo(-17, -12); p.quadraticCurveTo(-15, -30, 0, -31); p.quadraticCurveTo(15, -30, 17, -12); p.quadraticCurveTo(0, -7, -17, -12); }), PAL.green, -31, -10, 3); clay(g, circle(0, -32, 5), PAL.yellow, -37, -27, 2); g.restore();
  },
  tap(r, a) { r.do(a, 'dyk:' + ((a.n + 1 + Math.floor(rand(2))) % 3)); },
  ev(_r, a, k, v) { if (k !== 'dyk') return; a.lit = false; a.onT = 0.42; a.q[0] = +v; sfx.gulp(); tone(500, { to: 240, dur: 0.16, vol: 0.2 }); },
  step(_r, a, dt) { a.happy -= dt; if (!a.lit && (a.onT -= dt) <= 0) { a.lit = true; if (a.q[0] !== undefined) { a.n = a.q[0]; a.happy = 1.4; sfx.pop(); fx.puff(a.x + ORM[a.n % 3], a.y, '#c9976b', 5); } } a.v += ((a.lit ? 1 : 0) - a.v) * (1 - Math.exp(-(a.lit ? 9 : 16) * dt)); }, lit: true,
};
/** Heksering: små lysende svampe i en ring. Træder nogen ind, eller prikker man, danser gnisterne, og blomsterne gror. */
const ring: Sted = {
  dag: true, env: 'skov', w: 280, h: 90, at: () => [0, 0], hit: [-140, -70, 140, 50], z: -70,
  draw(g, a, o) { g.save(); g.scale(1, 0.36); spot(g, 0, 0, 150, '#c9ffd8', 0.35 + a.wob * 0.5 + Math.sin(o.t * 1.6) * 0.08); g.restore(); blok(g, 'heksering', [-160, -80, 160, 70], o, (q) => { const C = ['#ff8fb0', '#a98bea', '#ffb52e', '#6fd0e8']; Array.from({ length: 11 }, (_, i) => (i / 11) * TAU).sort((p, r) => Math.sin(p) - Math.sin(r)).forEach((v, i) => toadstool(q, Math.cos(v) * 122, Math.sin(v) * 40, 0.62 + (i % 3) * 0.1, C[i % 4])); }, 5); for (let i = 0; i < 6; i++) { const v = o.t * (0.9 + a.wob * 3) + i, p = (o.t * 0.4 + i / 6) % 1; g.save(); g.globalAlpha *= Math.sin(p * Math.PI) * (0.6 + a.wob * 0.4); g.translate(Math.cos(v) * 90, Math.sin(v) * 28 - p * (50 + a.wob * 80)); starPath(g, 7); g.fillStyle = '#fff3a8'; g.fill(); g.restore(); } },
  tap(r, a) { r.do(a, 'dans'); r.ting.filter((b) => b.alive && !b.busy && !b.on && Math.abs(b.x - a.x) < 180 && Math.abs(b.y - a.y) < 90).forEach((b, i) => void r.wait(0.2 + i * 0.1).then(() => r.do(b, 'dans'))); },
  ev(_r, a, k) { if (k !== 'dans') return; a.wob = 1; [0, 4, 7, 11, 14, 12].forEach((n, i) => bell(659 * 2 ** (n / 12), 0.18, i * 0.11, 0.9)); fx.sparkle(a.x, a.y - 20, '#c9ffd8', 22, 320); },
  step: (_r, a, dt) => { a.wob = sluk(a.wob, dt, 0.8); },
};
/** Snemanden er kommet i nat. Prik, og han letter på hatten og kaster en snebold op. */
const snemand: Sted = {
  dag: true, env: 'is', w: 130, h: 200, at: () => [0, 0], hit: [-66, -206, 66, 8],
  draw(g, a, o) {
    const v = a.wob, b = Math.sin(o.t * 2) * 0.015; g.rotate(b + Math.sin(o.t * 12) * v * 0.04); blok(g, 'snemand', [-90, -196, 90, 20], o, (q) => { shadow(q, 0, 4, 62, 0.24); clay(q, circle(0, -44, 50), '#ffffff', -94, 6, 7); clay(q, circle(0, -116, 38), '#ffffff', -154, -78, 6); for (const y of [-60, -34]) clay(q, circle(0, y, 6), '#5a4a7a', y - 6, y + 6, 2); clay(q, path((p) => { p.moveTo(-36, -92); p.quadraticCurveTo(0, -74, 36, -92); p.lineTo(38, -80); p.quadraticCurveTo(0, -60, -38, -80); p.closePath(); }), PAL.pink, -92, -66, 3); clay(q, box(12, -80, 18, 40, 6), '#ff7fab', -80, -40, 3); });
    line(g, '#a9714b', 7, (q) => { q.moveTo(-44, -66); q.quadraticCurveTo(-66, -80, -76, -100); q.moveTo(-70, -90); q.lineTo(-84, -92); }); g.save(); g.translate(44, -66); g.rotate(-v * 1.5 + Math.sin(o.t * 9) * v * 0.3); line(g, '#a9714b', 7, (q) => { q.moveTo(0, 0); q.quadraticCurveTo(20, -8, 34, -26); q.moveTo(26, -18); q.lineTo(40, -14); }); g.restore();
    eyes(g, 0, -122, 26, 5, { blink: blinkAt(o.t, 3), happy: a.happy > 0 }); cheeks(g, 0, -108, 44, 9); clay(g, path((p) => { p.moveTo(-3, -118); p.quadraticCurveTo(26, -118, 34, -108); p.quadraticCurveTo(14, -106, -3, -108); p.closePath(); }), '#ff9a4d', -118, -106, 2); mouth(g, -2, -100, 16, a.happy > 0 ? 0.6 : 0);
    g.save(); g.translate(0, -146 - v * 30); g.rotate(-0.08 - v * 0.4); blok(g, 'snehat', [-46, -62, 46, 16], o, (q) => { clay(q, box(-26, -52, 52, 50, 8), '#7a5fb0', -52, -2, 5); fill(q, box(-26, -18, 52, 11, 0), '#ffcb3a'); clay(q, box(-42, -8, 84, 14, 7), '#8d70c4', -8, 6, 3); bloom(q, 18, -13, 9, '#ff9fc0'); }); g.restore();
  },
  tap(r, a) { r.do(a, 'hej'); if (r.antal('pynt:snebold') < 4) void r.wait(0.35).then(() => { const b = r.ny('pynt:snebold', a.x + 80, a.y - 90, 1, a.y + 10); b.vx = 120; }); },
  ev(_r, a, k) { if (k === 'hej') { a.wob = 1; a.happy = 2; sfx.giggle(); sfx.ice(); } }, step: (_r, a, dt) => { a.wob = sluk(a.wob, dt, 1.4); a.happy -= dt; },
};
/** En gave med sløjfe. Prik tre gange, så springer låget op. */
const gave: Sted = {
  dag: true, env: 'slot', w: 120, h: 110, at: () => [0, 0], hit: [-64, -116, 64, 8],
  draw(g, a, o) {
    const r = a.wob * Math.sin(o.t * 26) * 0.07; g.rotate(r); blok(g, 'gave', [-70, -86, 70, 16], o, (q) => { shadow(q, 0, 3, 62, 0.26); clay(q, box(-50, -74, 100, 76, 9), '#ff8fba', -74, 2, 6); for (const [x, y] of [[-34, -54], [-30, -20], [34, -50], [30, -16]]) fill(q, circle(x, y, 6), 'rgba(255,250,240,.8)'); clay(q, box(-11, -74, 22, 76, 2), '#ffcb3a', -74, 2, 3); });
    g.save(); if (a.v > 0.02) { g.translate(a.v * 74, -78 - Math.sin(a.v * Math.PI) * 90 + a.v * 82); g.rotate(a.v * 0.5); } else g.translate(0, -78 - a.wob * 7); blok(g, 'gavelaag', [-66, -56, 66, 16], o, (q) => { clay(q, box(-56, -12, 112, 24, 7), '#ff7fab', -12, 12, 4); clay(q, box(-11, -12, 22, 24, 2), '#ffcb3a', -12, 12, 2); for (const s of [-1, 1]) clay(q, path((p) => { p.moveTo(0, -12); p.bezierCurveTo(s * 10, -46, s * 48, -48, s * 42, -24); p.quadraticCurveTo(s * 36, -8, 0, -12); }), '#ffb52e', -44, -8, 4); clay(q, circle(0, -14, 9), '#ffcb3a', -23, -5, 3); }); g.restore();
  },
  tap(r, a) { if (a.lit) return r.do(a, 'ryst'); r.do(a, a.n >= 2 ? 'op' : 'ryst'); if (!a.lit) return; const l = (['ord:ballon', 'ord:krone', 'ord:stjerne'] as const).filter((x) => store.stickers.includes(x.slice(4) as never) && !r.has(x)), v = l.length ? pick(l) : 'pynt:kage'; void r.wait(0.25).then(() => { r.ny(v, a.x, a.y - 120, 0.9, a.y + 44); }); },
  ev(r, a, k) { a.wob = 1; if (k === 'ryst') { if (!a.lit) a.n++; hiss(2400, { dur: 0.14, vol: 0.2 }); for (const at of [0, 0.09]) tone(rand(700, 500), { dur: 0.05, vol: 0.15, at }); } else { a.lit = true; sfx.fanfare(); r.konfetti(40); fx.sparkle(a.x, a.y - 80, '#ffd75e', 22, 380); } },
  step: (_r, a, dt) => { a.wob = sluk(a.wob, dt, 4); a.v += ((a.lit ? 1 : 0) - a.v) * (1 - Math.exp(-5 * dt)); },
};
/** Papirdragen, der er landet i byen. Prik, og den flyver en runde. */
const FA = [PAL.red, PAL.yellow, PAL.green, PAL.blue];
const papirdrage: Sted = {
  dag: true, env: 'by', w: 130, h: 150, at: () => [0, 0], hit: [-66, -170, 66, 12],
  draw(g, a, o) {
    const v = a.v, x = Math.sin(a.spin) * 190 * v, y = -v * (210 + Math.sin(a.spin * 1.7) * 60), r = Math.cos(a.spin) * 0.5 * v + (1 - v) * 0.22 + Math.sin(o.t * 2) * 0.03; if (v < 0.4) shadow(g, 0, 2, 44, 0.2 * (1 - v)); g.translate(x, y - 74); g.rotate(r);
    for (let i = 0; i < 5; i++) { const p = (i + 1) * 21, s = Math.sin(o.t * 5 - i * 0.9) * 10 * (0.3 + v); g.save(); g.translate(s, 60 + p * (0.4 + v * 0.6)); g.rotate(s * 0.05); clay(g, poly(-13, -6, 0, 0, -13, 6), FA[i % 4], -6, 6, 1); clay(g, poly(13, -6, 0, 0, 13, 6), FA[i % 4], -6, 6, 1); g.restore(); }
    blok(g, 'papirdrage', [-62, -84, 62, 74], o, (q) => { const n = [[0, -74], [52, -14], [0, 66], [-52, -14]]; n.forEach(([px, py], i) => { const [nx, ny] = n[(i + 1) % 4]; clay(q, path((p) => { p.moveTo(0, -14); p.lineTo(px, py); p.lineTo(nx, ny); p.closePath(); }), FA[i], Math.min(py, ny, -14), Math.max(py, ny, -14), 3); }); line(q, 'rgba(255,250,240,.9)', 4, (c) => { c.moveTo(0, -72); c.lineTo(0, 62); c.moveTo(-50, -14); c.lineTo(50, -14); }); }, 5); eyes(g, 0, -24, 28, 6, { blink: blinkAt(o.t, 6), happy: a.lit }); mouth(g, 0, -8, 16, a.lit ? 0.6 : 0);
  },
  tap(r, a) { r.do(a, 'flyv'); r.ting.filter((b) => b.alive && !b.busy && Math.abs(b.x - a.x) < 320).slice(0, 3).forEach((b, i) => void r.wait(0.4 + i * 0.2).then(() => r.do(b, 'vink'))); },
  ev(_r, a, k) { if (k === 'flyv') { a.lit = true; a.onT = 6; sfx.whoosh(); sfx.giggle(); } },
  step(_r, a, dt) { if (a.lit && (a.onT -= dt) <= 0) a.lit = false; a.v += ((a.lit ? 1 : 0) - a.v) * (1 - Math.exp(-1.8 * dt)); a.spin += dt * 1.5; if (a.v < 0.03 && !a.lit) a.spin = 0; },
};
export const nyt = { brev, spor, orm, ring, snemand, gave, papirdrage } satisfies Record<string, Sted>;
export type Nyhed = Exclude<keyof typeof nyt, 'spor'> | 'sovet';
