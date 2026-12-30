import type { G, Node, Target } from '../engine/scene';
import type { BotMove, Pt } from '../scenes/game';
import { fx, heartPath } from '../engine/particles';
import { sfx, type Line } from '../engine/audio';
import { ease, pick, sample, shuffle } from '../engine/util';
import { PAL, box, circle, clay, fill, line, oval, path, sprite } from '../art/kit';
import { nyt } from '../store';
import { har } from '../gaver';
import type { Gaard } from '../games/gaard';
import { STR, TOP, VOKSNE, type GK, type Unge, type Voksen } from './dyr';
import { Spiller } from './flok';
import { still, titter } from './ting';
import { morTil, stemme, varer } from './lyde';
import { MAD, SPISER, STEDER, ikke, mad, mini, portraet, type Mad, type StedId } from './billeder';
import { tryk } from './opgaver';
import * as L from './landskab';

const lig = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y) < 6;
/** Vis noget på skiltet, vent, og vend det om. Et tryk på skiltet viser det igen. */
const kortVis = (s: Gaard, sek: number) => { const o = { v: 1, nr: 0 }; return { o, vis: async () => { const n = ++o.nr; await s.tween(o, { v: 1 }, 0.3); await s.wait(sek); if (n === o.nr) { sfx.tick(); await s.tween(o, { v: 0 }, 0.3); } } }; };

// ---- Høvognen: oven på, i, under, bag og ved siden af ----
type Pos = 'paa' | 'i' | 'under' | 'bag' | 'ved'; const POS: Pos[] = ['paa', 'under', 'ved', 'i', 'bag'];
/** Hvor dyret står, når vognen har skala 1: x, y, størrelse og lag. */
const PL: Record<Pos, [x: number, y: number, s: number, z: number]> = { paa: [0, -354, 0.74, 27.5], i: [44, -140, 0.62, 26.4], under: [0, -4, 0.55, 26.6], bag: [-206, -26, 0.82, 25.5], ved: [306, 2, 0.86, 28] };
const vognbillede = (g: G, p: Pos, t: number, k?: GK) => {
  const m = 0.22, [x, y, s] = PL[p], q = 1 + Math.sin(t * 5) * 0.12, d = () => { g.save(); g.translate(Math.max(-44, Math.min(48, x * m)), (y - 72 * s) * m + 49); if (k) portraet(g, k, 20, '#ffd23f'); else { g.scale(q, q); sprite(g, 'gd.prikpos', 50, 50, (c) => { clay(c, circle(0, 0, 16), PAL.yellow, -16, 16, 3); fill(c, circle(0, 0, 7), '#fffaf0'); }); } g.restore(); };
  g.save(); g.translate(-2, 0); if (p === 'bag') d(); sprite(g, 'gd.mvogn', 110, 120, (c) => { c.translate(0, 49); c.scale(m, m); L.vognbag(c); L.vogntag(c); L.vognfor(c); }, 1.2); if (p !== 'bag') d(); g.restore();
};
function vogn(s: Gaard) {
  const x = s.w * 0.5 + 24, y = s.h * 0.945, m = 0.96, lag = (key: string, f: (q: G) => void, z: number) => { const n = s.add((g) => still(g, key, 440, 400, 20, f), { x: x + s.w, y, z, scale: m }); void s.tween(n, { x }, 0.9, ease.out); return n; }; sfx.creak();
  // Ingen af de andre må stå bag vognen og forvirre
  s.spaerret = [x - 260, x + 200]; for (const b of s.flok.values()) if (b.n.x > x - 260 && b.n.x < x + 200 && b.n.y > s.h * 0.55) b.gaaTil(b.n.x < x - 90 ? x - 290 : x + 260 + Math.random() * 60, s.h * 0.7, () => {});
  const l = [lag('vbag', L.vognbag, 26), lag('vtag', L.vogntag, 27), lag('vfor', L.vognfor, 26.8)];
  return { sted: (p: Pos) => ({ x: x + PL[p][0] * m, y: y + PL[p][1] * m, s: PL[p][2], z: PL[p][3] }), poke: () => l.forEach((n) => n.poke(3)), vaek: () => { s.spaerret = null; l.forEach((n) => void s.tween(n, { x: x - s.w * 1.2 }, 0.8, ease.in).then(() => { n.dead = true; })); } };
}
const SMAA: Voksen[] = ['kat', 'hund', 'kanin', 'mus', 'hoene', 'and', 'froe', 'gris', 'ugle', 'faar'];
async function hvemEr(s: Gaard) {
  const lv = s.level, ps = lv < 2 ? POS.slice(0, 3) : lv < 3 ? POS.slice(0, 4) : POS, V = vogn(s), ks = sample(SMAA, ps.length), l = await s.ind(ks, ps.map(V.sted)); l.forEach((q, i) => { q.n.z = V.sted(ps[i]).z; });
  for (const p of sample(ps, lv < 2 ? 2 : 3)) { s.skilt(210, (g) => vognbillede(g, p, s.t)); void s.ask(`gaard.hvem.${p}`); const q = await tryk(s, l, (x) => ps[l.indexOf(x)] === p); await q.sig(); await s.cheer(); }
  V.vaek(); s.ud(l);
}
async function saet(s: Gaard) {
  const lv = s.level, husk = lv >= 5, n = [1, 2, 2, 3, 2, 3, 4, 5][lv - 1], ps = sample(POS, n), ks = sample(SMAA, n), V = vogn(s), P = ks.map((_, i) => ({ x: i % 2 ? s.w - 72 : 258, y: s.h * (0.96 - Math.floor(i / 2) * 0.168), s: 0.68 }));
  // Til hver enkelt vises og siges én plads ad gangen. Fra trin 5 vises alle på én gang, og så vender billedet.
  const kv = kortVis(s, 3 + n), l = await s.ind(ks, P), faerdig = l.map(() => false); let nu = 0; const maal = (i: number): Target => { const q = V.sted(ps[i]); return { x: q.x, y: q.y - 60 * q.s, r: 92 }; };
  s.skilt(husk ? n * 126 + 34 : 210, (g) => { if (!husk) { vognbillede(g, ps[nu], s.t, ks[nu]); return; } ps.forEach((p, i) => { g.save(); g.translate((i - (n - 1) / 2) * 126, 0); if (kv.o.v > 0.5 || faerdig[i]) { g.save(); g.scale(Math.max(0.02, faerdig[i] ? 1 : kv.o.v * 2 - 1), 1); sprite(g, 'gd.vkort', 126, 116, (q) => clay(q, box(-58, -52, 116, 104, 14), '#ffffff', -52, 52, 3)); vognbillede(g, p, s.t, ks[i]); g.restore(); } else { g.scale(1 - kv.o.v * 2, 1); sprite(g, 'gd.bagside', 100, 104, (q) => { clay(q, box(-46, -47, 92, 94, 16), '#b18cf0', -47, 47, 4); for (const [x, y] of [[-20, -20], [20, -20], [0, 2], [-20, 24], [20, 24]]) fill(q, circle(x, y, 6), 'rgba(255,255,255,.6)'); }); } g.restore(); }); });
  const sig = async () => { if (husk) { void s.ask('gaard.saet.husk'); await kv.vis(); s.idle = 0; } else await s.ask(`gaard.saet.${ps[nu]}`); }; s.igen = () => { void sig(); };
  const klar = (i: number) => { const q = l[i]; q.baer(); q.n.drag = { home: { x: q.n.x, y: q.n.y, scale: 1 }, targets: () => POS.map((p) => { const a = V.sted(p); return { x: a.x, y: a.y - 60 * a.s, r: 92 }; }), accepts: (t) => lig(t, maal(i)) && (husk || i === nu), onPick: () => { stemme(q.k, 0, 0.6); q.tal = 0.7; }, onAccept: () => { q.n.drag = undefined; q.baer(false); faerdig[i] = true; const a = V.sted(ps[i]); q.n.z = a.z; void s.tween(q.n, { x: a.x, y: a.y, scale: a.s * STR[q.k] }, 0.25, ease.back); V.poke(); s.right(a.x, a.y - 60); q.glad = 2; }, onReject: () => { V.poke(); s.wrong(husk ? 'gaard.saet.nej' : `gaard.saet.${ps[i]}`); } }; };
  if (husk) l.forEach((_, i) => klar(i)); const vent = (i: number) => new Promise<void>((ok) => { const w = s.add(() => { if (faerdig[i]) { w.dead = true; ok(); } }, { x: -900, y: 0 }); });
  const naeste = () => (husk ? faerdig.findIndex((f) => !f) : nu), forkert = (i: number): Pt => { const a = V.sted(POS.find((p) => p !== ps[i])!); return { x: a.x, y: a.y - 60 * a.s }; };
  s.hint = () => { const i = naeste(); return i >= 0 && !faerdig[i] ? { from: l[i].midt, to: maal(i) } : null; }; s.robot = () => { const i = naeste(); return i < 0 || faerdig[i] || !l[i].n.drag || !l[i].n.enabled ? null : { drag: [l[i].midt, maal(i)], wrong: { drag: [l[i].midt, forkert(i)] } }; };
  if (husk) { void sig(); await Promise.all(l.map((_, i) => vent(i))); } else for (nu = 0; nu < n; nu++) { klar(nu); void sig(); l[nu].hop(30); await vent(nu); if (nu < n - 1) { sfx.yes(nu); await s.wait(0.5); } }
  nu = n - 1; s.hint = null; s.robot = () => null; await s.wait(0.3); await s.cheer(); V.poke(); for (const q of l) { stemme(q.k, 0, 0.5); q.hop(20); await s.wait(0.18); } await s.wait(0.5); V.vaek(); s.ud(l);
}

// ---- Gemmeleg på gården ----
const GEMMER: Voksen[] = ['kat', 'hund', 'gris', 'faar', 'kanin', 'mus', 'hoene'];
const ved = (s: Gaard, id: StedId): Pt => { const q = s.ting[id]; return { x: q.x, y: q.y + q.hitY * q.scale }; };
/** Dyret hopper frem fra sit gemmested og løber ned på engen. */
async function frem(s: Gaard, k: GK, id: StedId, til: Pt) { const p = ved(s, id), q = new Spiller(s, k, p.x, p.y + 40, 0.8, 21); q.n.scale = 0.08; q.n.enabled = false; sfx.boing(); void q.sig(); void s.tween(q.n, { scale: 0.55 * STR[k] }, 0.35, ease.back); await s.tween(q.n, { y: p.y - 60 }, 0.3, ease.out); await q.gaaTil(til.x, til.y, 0.8, 0.8); q.glad = 2; q.hop(30); return q; }
/** Kig et sted: rigtigt gemmested løser, og de andre svarer med noget småt. */
function kig(s: Gaard, rigtig: StedId, nej: (id: StedId) => void): Promise<void> {
  return new Promise((ok) => {
    s.idle = 0; s.fang = (id) => { const k = id as StedId; if (!STEDER.includes(k)) return false; if (k === rigtig) { s.fang = null; s.hint = null; s.robot = () => null; const p = ved(s, k); s.right(p.x, p.y); ok(); } else { s.ting[id].poke(-5); sfx.creak(); nej(k); } return true; };
    s.hint = () => ({ from: ved(s, rigtig) }); s.robot = () => ({ tap: ved(s, rigtig), wrong: { tap: ved(s, STEDER.find((q) => q !== rigtig)!) } });
  });
}
const kryds = (g: G, id: StedId, m: number, over: boolean) => { g.save(); g.scale(m, m); mini(g, id); g.restore(); if (over) { g.save(); g.scale(m, m); sprite(g, 'gd.ikke', 90, 90, (q) => ikke(q, 30)); g.restore(); } };
/** "Find katten. Kig bag træet." */
async function sted(s: Gaard) {
  const n = s.level < 4 ? 2 : 3, ud: Spiller[] = []; const ks = sample(GEMMER, n); for (const k of ks) { const b = s.flok.get(k); if (b) { b.gaaTil(s.w + 120, s.h * 0.7, () => { b.n.dead = true; if (s.flok.get(k) === b) s.flok.delete(k); }); } }
  for (const [i, k] of ks.entries()) { const id = nyt('gaard.sted', STEDER, 5); s.skilt(250, (g) => { g.save(); g.translate(-56, 0); portraet(g, k, 44); g.restore(); g.save(); g.translate(56, 0); g.scale(1.1, 1.1); mini(g, id); g.restore(); }); void s.ask(`gaard.find.${k}` as Line, `gaard.s.${id}`); await kig(s, id, (f) => { if (Math.random() < 0.5) titter(s, ved(s, f).x, ved(s, f).y + 30, pick(['mus', 'froe', 'and'] as GK[]), 0.4); s.wrong(`gaard.s.${id}`); }); ud.push(await frem(s, k, id, s.rk(3)[i])); await s.cheer(); }
  s.ud(ud);
}
/** Se, hvor de løber hen, og husk det. */
async function huskSted(s: Gaard) {
  const lv = s.level, n = [0, 0, 2, 2, 3, 4, 4, 5][lv - 1], ks = sample(GEMMER, n), hvor = sample(STEDER, n), l = await s.ind(ks, s.rk(n)); void s.ask('gaard.gem.kig'); s.skilt(170, (g) => { sprite(g, 'gd.oeje', 120, 80, (q) => { for (const d of [-1, 1]) { clay(q, oval(d * 26, 0, 22, 27), '#ffffff', -27, 27, 4); fill(q, circle(d * 26 + 4, 3, 11), '#3b2f4a'); fill(q, circle(d * 26 + 1, -2, 4), '#ffffff'); } }); }); await s.wait(1.4);
  const skjul = async (q: Spiller, id: StedId) => { const p = ved(s, id); q.n.enabled = false; void q.sig(0.7); await s.wait(0.2); await q.gaaTil(p.x, p.y + 46, 0.95, 0.5); await s.tween(q.n, { scale: 0.05 }, 0.25, ease.in); q.n.dead = true; s.ting[id].poke(8); sfx.creak(); }; for (const [i, q] of l.entries()) { await skjul(q, hvor[i]); await s.wait(0.25); }
  const ud: Spiller[] = [], P = s.rk(n); for (const [j, i] of shuffle(ks.map((_, i) => i)).entries()) { const k = ks[i]; s.skilt(170, (g) => { portraet(g, k, 48); }); void s.ask(`gaard.find.${k}` as Line); await kig(s, hvor[i], (f) => { const m = hvor.indexOf(f); if (m >= 0 && !ud.some((q) => q.k === ks[m])) { titter(s, ved(s, f).x, ved(s, f).y + 34, ks[m], 0.5); s.wrong('gaard.gem.tom'); } else s.wrong('gaard.gem.tom'); }); ud.push(await frem(s, k, hvor[i], P[j])); if (j === n - 1 || j % 2) await s.cheer(); else await s.wait(0.2); }
  s.ud(ud);
}
/** Stregen betyder: ikke her. Så er der kun få steder tilbage. */
async function udeluk(s: Gaard) {
  const lv = s.level, n = lv < 7 ? 5 : 6, k = pick(GEMMER), steder = sample(STEDER, n), id = pick(steder), rest = lv < 7 ? 1 : 2, over = new Set(steder.filter((q) => q !== id).slice(0, n - rest)); const orden = shuffle(steder);
  s.skilt(n * 82 + 120, (g) => { g.save(); g.translate(-n * 41 - 2, 0); portraet(g, k, 42); g.restore(); orden.forEach((q, i) => { g.save(); g.translate(-n * 41 + 96 + i * 82, 0); kryds(g, q, 0.86, over.has(q)); g.restore(); }); });
  void s.ask(`gaard.find.${k}` as Line, 'gaard.gem.streg'); await kig(s, id, (f) => { if (over.has(f) || !steder.includes(f)) s.wrong('gaard.gem.streg'); else { over.add(f); sfx.tick(); titter(s, ved(s, f).x, ved(s, f).y + 30, 'mus', 0.4); s.idle = 0; } }); const q = await frem(s, k, id, s.rk(1)[0]); await s.cheer(); s.ud([q]);
}
export async function gem(s: Gaard) {
  const lv = s.level, F = { hvemEr, saet, sted, huskSted, udeluk } as const, kan: (keyof typeof F)[] = lv < 2 ? ['hvemEr', 'saet'] : lv < 3 ? ['hvemEr', 'saet', 'sted'] : lv < 5 ? ['hvemEr', 'saet', 'sted', 'huskSted'] : lv < 6 ? ['saet', 'sted', 'huskSted'] : ['saet', 'huskSted', 'udeluk']; await F[nyt('gaard.gem', kan, kan.length - 1)](s);
}

// ---- Mor og unge ----
const BAAS = [PAL.red, PAL.blue, PAL.green, PAL.orange, PAL.purple];
export async function unger(s: Gaard) {
  const lv = s.level, n = [2, 3, 4, 4, 5, 3, 4, 5][lv - 1], skjult = lv >= 6, navn = lv === 4 || lv === 5, NAVNE: Unge[] = ['kalv', 'lam', 'foel', 'kid', 'hvalp', 'killing', 'kylling'], us = sample(navn ? NAVNE : ([...NAVNE, 'pattegris', 'aelling', 'kaninunge', 'gaesling'] as Unge[]).filter((u) => lv > 2 || !['foel', 'kid', 'gaesling'].includes(u)), n), ms = shuffle(us.map(morTil)), PM = s.rk(n, s.h * 0.8), PU = s.rk(n, s.h * 0.965).map((p) => ({ ...p, y: s.h * 0.965 }));
  const M = await s.ind(ms, PM.map((p) => ({ ...p, y: s.h * 0.8, s: p.s * (skjult ? 0.8 : 0.9) }))), baase: { op: number; vis: number }[] = ms.map(() => ({ op: 1, vis: 0 })), B: Node[] = [];
  const hjemme = us.map(() => false);
  if (skjult) { ms.forEach((_, i) => { const b = baase[i], q = M[i], m = PM[i].s * 0.98, x = PM[i].x, y = s.h * 0.8 + 4, c = BAAS[i % 5]; q.n.z = 25.1; const bag = s.add((g) => still(g, 'baasb' + i, 230, 220, 14, (k) => L.baasbag(k, c)), { x, y, z: 25, scale: 0 }), for_ = s.add((g) => { for (const d of [-1, 1]) { g.save(); g.translate(d * 66, 0); g.scale(1 - b.op * 0.82, 1); g.translate(-d * 33, 0); still(g, 'lem' + i, 76, 170, 10, (k) => L.baaslem(k, c)); g.restore(); } still(g, 'baast' + i, 220, 230, 12, (k) => L.baastag(k, c)); if (b.vis > 0) for (let j = 0; j < 3; j++) { g.save(); g.globalAlpha *= Math.max(0, Math.sin(s.t * 9 - j)); g.strokeStyle = PAL.pink; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.arc(70, -150, 14 + j * 13, -1.3, 0.3); g.stroke(); g.restore(); } }, { x, y, z: 25.2, scale: 0, hitW: 190, hitH: 200, hitY: -96, tag: 'baas' }); B.push(bag, for_); for (const o of [bag, for_]) void s.tween(o, { scale: m }, 0.4, ease.back, i * 0.08); for_.onDown = () => lyt(i); q.n.onDown = undefined; q.n.enabled = false; }); }
  const U = await s.ind(us, shuffle(PU).map((p) => ({ ...p, s: p.s * 1.02 }))); let nu = 0; const orden = shuffle(us.map((_, i) => i));
  /** Lågen går på klem, og man hører, hvem der bor der. */
  function lyt(i: number) { if (hjemme[us.findIndex((u) => morTil(u) === ms[i])]) { M[i].glad = 1.5; stemme(ms[i], 0, 0.6); return; } const b = baase[i]; b.vis = 1; stemme(ms[i]); s.idle = 0; void s.tween(b, { op: 0.3 }, 0.2, ease.out).then(() => s.wait(varer(ms[i]) + 0.1)).then(() => { b.vis = 0; if (!hjemme[us.findIndex((u) => morTil(u) === ms[i])]) void s.tween(b, { op: 0 }, 0.25); }); }
  if (skjult) { await s.wait(0.5); for (const b of baase) { void s.tween(b, { op: 0 }, 0.35, ease.in); sfx.creak(); await s.wait(0.12); } }
  s.skilt(navn ? 170 : 250, (g) => { if (navn) { const u = us[orden[Math.min(nu, n - 1)]]; g.translate(0, 0); portraet(g, u, 46); return; } g.save(); g.translate(-62, 0); if (skjult) { g.translate(0, 46); g.scale(0.46, 0.46); still(g, 'baasmini', 230, 230, 14, (k) => { L.baasbag(k, PAL.red); for (const d of [-1, 1]) { k.save(); k.translate(d * 33, 0); L.baaslem(k, PAL.red); k.restore(); } L.baastag(k, PAL.red); }); } else portraet(g, 'ko', 44); g.restore(); g.save(); g.translate(62, 14); portraet(g, 'kalv', 32); g.restore(); sprite(g, 'gd.hj', 40, 40, (q) => fill(q, path((p) => heartPath(p, 15)), PAL.red)); });
  const sig = () => s.ask(...(navn ? ([...(nu ? [] : ['gaard.unge']), `gaard.u.${us[orden[Math.min(nu, n - 1)]]}`] as Line[]) : ([skjult ? 'gaard.unge.gemt' : 'gaard.unge'] as Line[]))); s.igen = () => { void sig(); }; void sig();
  const mor = (i: number) => ms.indexOf(morTil(us[i])), maal = (j: number): Target => ({ x: PM[j].x, y: s.h * 0.8 - 66 * PM[j].s, r: Math.min(104, 88 * PM[j].s + 14) }), tur = () => (navn ? orden[nu] : hjemme.findIndex((h) => !h));
  await new Promise<void>((ok) => {
    U.forEach((q, i) => { q.baer(); q.n.drag = { home: { x: q.n.x, y: q.n.y, scale: 1 }, targets: () => ms.map((_, j) => maal(j)), accepts: (t) => lig(t, maal(mor(i))) && (!navn || i === orden[nu]), onPick: () => { stemme(q.k, 0, 0.7); q.tal = 0.6; },
      onAccept: () => { q.n.drag = undefined; q.baer(false); hjemme[i] = true; const j = mor(i); if (skjult) { void s.tween(baase[j], { op: 1 }, 0.35, ease.back); sfx.creak(); } q.n.z = 27; q.n.enabled = false; void q.gaaTil(PM[j].x + 46 * PM[j].s, s.h * 0.8 + 18, 0.35, PM[j].s * 0.9).then(() => { q.n.z = 27; }); s.right(PM[j].x, s.h * 0.8 - 100, undefined, hjemme.filter(Boolean).length); fx.hearts(PM[j].x, s.h * 0.8 - 140, 6); M[j].glad = 2.5; void s.wait(0.25).then(() => { stemme(ms[j], 0, 0.8); stemme(us[i], varer(ms[j]) * 0.7, 0.6); }); nu++; if (hjemme.every(Boolean)) ok(); else if (navn) { const nr = nu; void s.wait(0.9).then(() => { if (nu === nr) sig(); }); } },
      onReject: (t) => { const j = ms.findIndex((_, q2) => lig(t, maal(q2))); if (skjult) { lyt(j); s.wrong(); } else { stemme(ms[j], 0, 0.7); M[j].n.poke(-5); s.wrong(...(navn && i !== orden[nu] ? ([`gaard.u.${us[orden[nu]]}`] as Line[]) : [])); } } }; });
    if (!skjult) M.forEach((q) => { q.n.onDown = () => { q.sig(0.7); q.glad = 1; }; });
    s.hint = () => { const i = tur(); return i >= 0 && U[i] && !hjemme[i] ? { from: U[i].midt, to: maal(mor(i)) } : null; }; s.robot = () => { const i = tur(); return i === undefined || i < 0 || hjemme[i] || !U[i].n.drag ? null : { drag: [U[i].midt, maal(mor(i))], ...(n > 1 && { wrong: { drag: [U[i].midt, maal((mor(i) + 1) % n)] as [Pt, Pt] } }) }; };
  });
  s.hint = null; s.robot = () => null; await s.wait(1.2); await s.cheer(); for (const b of B) void s.tween(b, { scale: 0 }, 0.3, ease.in).then(() => { b.dead = true; }); s.ud([...M, ...U]);
}

// ---- Fodring ----
const perm = <T,>(l: T[]): T[][] => (l.length < 2 ? [l] : l.flatMap((x, i) => perm([...l.slice(0, i), ...l.slice(i + 1)]).map((r) => [x, ...r])));
interface Menu { ks: Voksen[]; ms: Mad[]; lide: Mad[][]; sol: number[]; antal: number[] }
/** Et menukort med netop én løsning. plan = flere kan lide det samme, så man skal tænke sig om. */
function menu(n: number, plan: boolean, tal: number): Menu {
  const alle = (Object.keys(SPISER) as Voksen[]).filter((k) => k !== 'hane' && (k !== 'alpaka' || har('gaard.alpaka')));
  for (let i = 0; i < 6000; i++) {
    const ks = sample(alle, n), ms = sample(MAD, n), lide = ks.map((k) => SPISER[k]!.filter((m) => ms.includes(m))); if (lide.some((l) => !l.length)) continue; const flere = lide.reduce((a, l) => a + l.length, 0) - n; if (plan ? flere < 2 : flere > 0) continue;
    const ok = perm(ms.map((_, j) => j)).filter((p) => p.every((j, a) => lide[a].includes(ms[j]))); if (ok.length === 1) return { ks, ms, lide, sol: ok[0], antal: shuffle([1, 2, 3, 4, 5].slice(0, Math.max(n, tal))).slice(0, n) };
  } return { ks: ['ko', 'kat'], ms: ['hoe', 'fisk'], lide: [['hoe'], ['fisk']], sol: [0, 1], antal: [2, 1] };
}
export async function foder(s: Gaard) {
  const lv = s.level, plan = lv >= 7, tal = lv === 5 || lv === 6, n = [2, 3, 4, 5, 3, 4, 4, 5][lv - 1], { ks, ms, lide, sol, antal } = menu(n, plan, lv === 5 ? 3 : 4), Y = s.h * 0.795, P = s.rk(n, Y).map((p) => ({ ...p, y: Y, s: p.s * 0.92 })), l = await s.ind(ks, P), vist: number[] = ks.map(() => (lv < 3 || lv >= 5 ? 1 : 0)), faaet = ks.map(() => 0), ligger: (number | null)[] = ks.map(() => null); let faerdig = false;
  // Tænkeboblerne: hvad drømmer de om?
  const bob = l.map((q, i) => { const b = s.add((g) => { const v = vist[i]; if (v <= 0.02) return; g.scale(v, v); const br = tal ? 128 : 26 + lide[i].length * 48; sprite(g, `gd.bob${br}`, br + 30, 110, (c) => { clay(c, box(-br / 2, -46, br, 70, 30), '#ffffff', -46, 24, 3); clay(c, circle(0, 34, 7), '#ffffff', 27, 41, 2); clay(c, circle(3, 46, 4), '#ffffff', 42, 50, 1); }); if (tal) { g.save(); g.translate(-32, -11); mad(g, lide[i][0], 0.52); g.restore(); const c = antal[i]; for (let j = 0; j < c; j++) { const [x, y] = [[[26, -11]], [[12, -11], [40, -11]], [[10, -22], [42, -22], [26, 2]], [[12, -23], [40, -23], [12, 1], [40, 1]], [[10, -25], [42, -25], [26, -11], [10, 3], [42, 3]]][c - 1][j]; fill(g, circle(x, y, 7.5), j < faaet[i] ? PAL.green : '#e6dccb'); } } else lide[i].forEach((m, j) => { g.save(); g.translate((j - (lide[i].length - 1) / 2) * 48, -11); mad(g, m, 0.48); g.restore(); }); }, { x: P[i].x, y: q.midt.y - 104 * P[i].s - 14, z: 31, scale: P[i].s }); return b; });
  const skaal = P.map((p, i) => s.add((g) => still(g, 'traug' + (i % 5), 150, 60, 12, (c) => { fill(c, oval(0, 4, 62, 10), 'rgba(46,31,71,.18)'); clay(c, path((q) => { q.moveTo(-58, -26); q.lineTo(58, -26); q.lineTo(46, 4); q.lineTo(-46, 4); q.closePath(); }), BAAS[i % 5], -26, 4, 4); clay(c, oval(0, -26, 60, 9), '#fff6e6', -35, -17, 2); }), { x: p.x, y: Y + 18, z: 30, scale: 0 })); skaal.forEach((q, i) => void s.tween(q, { scale: P[i].s }, 0.3, ease.back, i * 0.05));
  const orden = shuffle(ms.map((_, j) => j)), F = s.rk(n, s.h * 0.93), HJ = ms.map((_, j) => ({ x: F[orden.indexOf(j)].x, y: s.h * 0.925 })), maal = (i: number): Target => ({ x: P[i].x, y: Y - 40, r: Math.min(108, 96 * P[i].s + 8) }), SK = Math.min(1, F[0].s * 1.05);
  const M = ms.map((m, j) => { const q = s.add((g) => { if (tal) { still(g, 'kasse', 130, 70, 24, (c) => { clay(c, box(-54, -2, 108, 42, 8), '#c98a55', -2, 40, 4); line(c, 'rgba(90,50,30,.28)', 4, (p) => { p.moveTo(-48, 19); p.lineTo(48, 19); }); }); for (const d of [-22, 22]) { g.save(); g.translate(d, -8); mad(g, m, 0.66); g.restore(); } g.translate(0, -18); } mad(g, m, tal ? 0.8 : 1); }, { x: HJ[j].x, y: HJ[j].y, z: 34, scale: 0, hitW: 132, hitH: 122, tag: 'mad' }); void s.tween(q, { scale: SK }, 0.35, ease.back, 0.2 + j * 0.06); return q; });
  s.skilt(tal ? 210 : 190, (g) => { g.save(); g.translate(-46, 0); portraet(g, ks[0], 40); g.restore(); g.save(); g.translate(48, 0); if (plan || (!tal && lv > 2)) { sprite(g, 'gd.spm', 80, 80, (q) => { q.setLineDash([9, 8]); q.strokeStyle = '#b79a7a'; q.lineWidth = 5; q.stroke(circle(0, 0, 30)); }); } else mad(g, lide[0][0], 0.72); g.restore(); });
  const mig: Line = plan ? 'gaard.foder.plan' : tal ? 'gaard.foder.tal' : 'gaard.foder'; void s.ask(mig);
  l.forEach((q, i) => { q.n.onDown = () => { void q.sig(0.7); s.idle = 0; if (!vist[i]) void s.tween({ get v() { return vist[i]; }, set v(x: number) { vist[i] = x; } }, { v: 1 }, 0.25, ease.back).then(() => s.wait(2.6)).then(() => { if (!faerdig) vist[i] = 0; }); }; });
  const gumle = async (i: number) => { const q = l[i]; q.glad = 0; for (let k = 0; k < 3; k++) { sfx.munch(); q.n.poke(5); await s.wait(0.2); } q.glad = 2; };
  await new Promise<void>((ok) => {
    const faerdigt = () => (tal ? faaet.every((f, i) => f === antal[i]) : ligger.every((q) => q !== null));
    M.forEach((q, j) => { const hjem = { ...HJ[j], scale: SK }; q.drag = { home: hjem, targets: () => l.map((_, i) => maal(i)), accepts: (t) => { const i = l.findIndex((_, k) => lig(t, maal(k))); return lide[i].includes(ms[j]) && (!tal || faaet[i] < antal[i]); }, onPick: () => { l.forEach((x, i) => { if (lide[i].includes(ms[j]) && lv < 3) x.tal = 0.6; }); },
      onAccept: (t) => { const i = l.findIndex((_, k) => lig(t, maal(k)));
        if (tal) { faaet[i]++; q.enabled = true; q.x = HJ[j].x; q.y = HJ[j].y; q.scale = 0.2; void s.tween(q, { scale: SK }, 0.3, ease.back); sfx.yes(faaet[i] - 1); fx.sparkle(P[i].x, Y - 60); s.agnes.react('cheer', 0.6); void gumle(i); if (faaet[i] === antal[i]) fx.hearts(P[i].x, Y - 130, 5); if (faerdigt()) ok(); return; }
        const foer = ligger[i], fra = ligger.indexOf(j); if (fra >= 0) ligger[fra] = null; if (foer !== null && foer !== j) { M[foer].drag!.home = { ...HJ[foer], scale: SK }; void s.tween(M[foer], { ...HJ[foer], scale: SK }, 0.4, ease.back); } ligger[i] = j; const plads = { x: P[i].x, y: Y - 12, scale: 0.7 * P[i].s }; q.drag!.home = plads; q.enabled = plan; void s.tween(q, plads, 0.2, ease.out); if (!plan) { q.drag = undefined; s.right(P[i].x, Y - 60, undefined, ligger.filter((x) => x !== null).length); void gumle(i).then(() => s.tween(q, { scale: 0.05 }, 0.25)).then(() => { q.dead = true; }); } else { sfx.snap(); fx.sparkle(P[i].x, Y - 60); l[i].glad = 1; } if (faerdigt()) ok(); },
      onReject: (t) => { const i = l.findIndex((_, k) => lig(t, maal(k))); l[i].n.poke(-6); vist[i] = 1; if (lv === 3 || lv === 4) void s.wait(3).then(() => { if (!faerdig) vist[i] = 0; }); s.wrong(tal && lide[i].includes(ms[j]) ? 'gaard.foder.maet' : 'gaard.foder.nej'); } }; });
    const traek = (): { j: number; i: number } | null => { for (let i = 0; i < n; i++) if (tal ? faaet[i] < antal[i] : ligger[i] !== sol[i]) return { j: sol[i], i }; return null; };
    s.hint = () => { const t = traek(); return t ? { from: { x: M[t.j].x, y: M[t.j].y }, to: maal(t.i) } : null; }; s.robot = () => { const t = traek(); if (!t || !M[t.j].enabled || !M[t.j].drag || M[t.j].scale < 0.3) return null; const f = lide.findIndex((q) => !q.includes(ms[t.j])), a = { x: M[t.j].x, y: M[t.j].y }; return { drag: [a, maal(t.i)], ...(f >= 0 && { wrong: { drag: [a, maal(f)] } }) } as BotMove; };
  });
  s.hint = null; s.robot = () => null; faerdig = true; if (plan) { sfx.yes(3); const m = l[0].midt; s.right(m.x, m.y); await Promise.all(l.map((_, i) => s.wait(i * 0.15).then(() => gumle(i)))); } else await s.wait(0.7);
  for (const q of [...M, ...bob, ...skaal]) if (!q.dead) void s.tween(q, { scale: 0 }, 0.25, ease.in).then(() => { q.dead = true; }); await s.cheer(); if (Math.random() < 0.4) { sfx.burp(); pick(l).hop(24); } s.ud(l);
}

// ---- Aftenrunden: alle skal i seng ----
interface Regel { a: number; b: number; ja: boolean }
/** Bredden af én regel på skiltet. */
const RB = 212;
const SENG = [PAL.red, PAL.blue, PAL.yellow, PAL.green, PAL.purple];
export async function aften(s: Gaard) {
  const lv = s.level, regler = lv >= 6, husk = lv === 4 || lv === 5, n = [2, 3, 4, 4, 5, 3, 4, 4][lv - 1], ks = sample(VOKSNE.filter((k) => !['hane', 'ugle', 'alpaka', 'paafugl'].includes(k)), n), sol = shuffle(ks.map((_, i) => i)), YB = s.h * 0.785, PB = s.rk(n, YB).map((p) => ({ ...p, y: YB })), YD = s.h * 0.965; void s.tween(s.aften, { v: 1 }, 2.2);
  const nab = (p: number[], r: Regel) => { const d = Math.abs(p[r.a] - p[r.b]) === 1; return d === r.ja; }, R: Regel[] = []; // p[dyr] = seng
  if (regler) { const alle: Regel[] = []; for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) alle.push({ a, b, ja: Math.abs(sol[a] - sol[b]) === 1 }); const P = perm(ks.map((_, i) => i)), maks = lv === 6 ? 2 : lv === 7 ? 6 : 2; let g = shuffle(alle); if (lv === 6) { R.push(g.find((r) => r.ja)!, g.find((r) => !r.ja)!); g = []; } for (const r of g) { if (P.filter((p) => R.every((q) => nab(p, q))).length <= maks) break; const f = P.filter((p) => [...R, r].every((q) => nab(p, q))).length, u = P.filter((p) => R.every((q) => nab(p, q))).length; if (f < u) R.push(r); } }
  const kv = kortVis(s, 2.5 + n * 0.7), ligger: (number | null)[] = ks.map(() => null), B = PB.map((p, i) => { const c = SENG[i % 5], dyr = sol.indexOf(i), a = s.add((g) => { still(g, 'sengb' + i, 210, 150, 26, (q) => L.sengbag(q, c)); if (!regler && !sover) { g.save(); g.translate(0, -112); const v = husk ? kv.o.v : 1; g.scale(Math.max(0.02, Math.abs(v * 2 - 1)), 1); if (v > 0.5) portraet(g, ks[dyr], 34, '#fffaf0'); else sprite(g, 'gd.skjul', 80, 80, (q) => { clay(q, circle(0, 0, 34), '#8a76c9', -34, 34, 4); fill(q, path((k) => { k.arc(2, 0, 17, 0.6, 5.2); k.arc(9, -2, 13, 4.9, 0.9, true); k.closePath(); }), '#fff3b8'); }); g.restore(); } }, { x: p.x, y: YB, z: 25, scale: 0 }), f = s.add((g) => { const q = ligger[i]; if (q !== null && sover) { g.save(); g.translate(0, -6); still(g, 'taep' + i, 170, 90, 16, (k) => L.taeppe(k, c)); g.restore(); } still(g, 'sengf' + i, 190, 60, 16, (k) => L.sengfor(k, c)); }, { x: p.x, y: YB, z: 25.6, scale: 0 }); for (const q of [a, f]) void s.tween(q, { scale: p.s }, 0.4, ease.back, i * 0.07); return [a, f]; }); let sover = false, ryst = -1, rystT = 0;
  if (husk) for (const [i, [a]] of B.entries()) { a.hitW = 150; a.hitH = 150; a.hitY = -60; a.tag = 'seng'; a.onDown = () => { a.poke(5); if (kv.o.v < 0.5) void kv.vis(); void i; }; }
  const l = await s.ind(ks, s.rk(n, YD).map((p) => ({ ...p, y: YD, s: p.s * 0.82 })));
  s.skilt(regler ? R.length * RB + 34 : 180, (g) => { if (regler) { R.forEach((r, i) => { g.save(); g.translate((i - (R.length - 1) / 2) * RB, 0); if (ryst === i && s.t < rystT) g.rotate(Math.sin(s.t * 40) * 0.08); sprite(g, 'gd.regel', 214, 110, (q) => clay(q, box(-100, -49, 200, 98, 20), '#ffffff', -49, 49, 3)); g.save(); g.translate(-58, 0); portraet(g, ks[r.a], 37); g.restore(); g.save(); g.translate(58, 0); portraet(g, ks[r.b], 37); g.restore(); if (r.ja) sprite(g, 'gd.rhj', 70, 70, (q) => { fill(q, path((p) => heartPath(p, 29)), '#fffaf0'); fill(q, path((p) => heartPath(p, 23)), '#ee3f56'); }); else sprite(g, 'gd.rik', 70, 70, (q) => ikke(q, 23)); g.restore(); }); return; } sprite(g, 'gd.maane', 130, 100, (q) => { clay(q, path((k) => { k.arc(-20, 0, 36, 0.7, 5.4); k.arc(-4, -2, 29, 5, 1, true); k.closePath(); }), '#ffd84d', -36, 36, 4); }); g.save(); g.translate(34, 6); g.scale(0.42, 0.42); g.translate(0, 40); still(g, 'mseng', 210, 150, 26, (q) => { L.sengbag(q, PAL.blue); L.sengfor(q, PAL.blue); }); g.restore(); });
  // Et tryk på en af reglerne viser, hvem den handler om: de to hopper og får hjerter, eller de ryster på hovedet
  if (regler) s.vedSkilt = (x) => { const i = Math.round((x - s.w / 2) / RB + (R.length - 1) / 2), r = R[i]; if (!r) return; ryst = i; rystT = s.t + 0.7; s.idle = 0; for (const [k, d] of [r.a, r.b].entries()) { const q = l[d]; void s.wait(k * 0.35).then(() => { stemme(q.k, 0, 0.6); if (r.ja) fx.hearts(q.n.x, q.n.y - 100, 4); else q.n.poke(-9); }); } };
  const sig = async () => { void s.ask(regler ? 'gaard.aften.regel' : husk ? 'gaard.aften.husk' : 'gaard.aften'); if (husk) await kv.vis(); }; s.igen = () => { void sig(); }; void sig();
  const maal = (i: number): Target => ({ x: PB[i].x, y: YB - 56 * PB[i].s, r: Math.min(104, 92 * PB[i].s + 10) }), iseng = (d: number) => ligger.indexOf(d);
  await new Promise<void>((ok) => {
    const laeg = (d: number, i: number) => { const q = l[d]; q.sid = true; q.n.z = 25.3; const H = (TOP[q.k] ?? 164) * q.s0 * 0.86; q.n.drag!.home = { x: PB[i].x, y: YB - 14 * PB[i].s - Math.max(0, 100 * PB[i].s - H), scale: 0.86 }; };
    const HJ = l.map((q) => ({ x: q.n.x, y: q.n.y, scale: 1 })); l.forEach((q, d) => { q.baer(); q.n.drag = { home: HJ[d], targets: () => PB.map((_, i) => maal(i)), accepts: (t) => regler || lig(t, maal(sol[d])), onPick: () => { stemme(q.k, 0, 0.45); q.sid = false; },
      onAccept: (t) => { const i = PB.findIndex((_, k) => lig(t, maal(k))); if (!regler) { ligger[i] = d; laeg(d, i); const p = q.n.drag!.home; q.n.drag = undefined; void s.tween(q.n, { ...p }, 0.25, ease.out); s.right(PB[i].x, YB - 90, undefined, ligger.filter((x) => x !== null).length); q.sover = true; if (ligger.every((x) => x !== null)) ok(); return; }
        const foer = ligger[i], fra = iseng(d); if (fra >= 0) ligger[fra] = null; if (foer !== null && foer !== d) { const o = l[foer]; if (fra >= 0) { ligger[fra] = foer; laeg(foer, fra); } else { o.sid = false; o.n.drag!.home = { ...HJ[foer] }; o.n.z = 20 + YD / 100; } void s.sendHome(o.n); } ligger[i] = d; laeg(d, i); q.n.enabled = true; void s.tween(q.n, { ...q.n.drag!.home }, 0.25, ease.out); sfx.snap(); fx.sparkle(PB[i].x, YB - 70);
        if (ligger.every((x) => x !== null)) { const p = ks.map((_, k) => iseng(k)), b = R.findIndex((r) => !nab(p, r)); if (b < 0) { for (const x of l) x.n.drag = undefined; s.right(PB[i].x, YB - 90); ok(); } else { ryst = b; rystT = s.t + 1.4; const r = R[b]; l[r.a].n.poke(-6); l[r.b].n.poke(-6); s.wrong('gaard.aften.nej'); } } },
      onReject: () => { s.wrong(); } }; });
    s.hint = () => { const d = l.findIndex((_, k) => iseng(k) !== sol[k]); return d < 0 ? null : { from: l[d].midt, to: maal(sol[d]) }; }; s.robot = () => { const d = l.findIndex((q, k) => iseng(k) !== sol[k] && q.n.drag && q.n.enabled); return d < 0 ? null : { drag: [l[d].midt, maal(sol[d])], ...(!regler && { wrong: { drag: [l[d].midt, maal(sol[(d + 1) % n])] as [Pt, Pt] } }) }; };
  });
  // Så er her stille. Et tryk på en, der sover, får den til at mumle
  s.vedSkilt = null; s.hint = null; s.robot = () => null; s.skilt(0, null); await s.wait(0.3); sover = true; sfx.night(); l.forEach((q, i) => { q.sover = true; q.n.enabled = true; q.n.onDown = () => { stemme(q.k, 0, 0.3); q.n.poke(4); fx.hearts(q.n.x, q.n.y - 90, 2); }; q.n.z = 25.3; const z = ligger.indexOf(i); void z; }); void s.ask('gaard.godnat');
  for (let i = 0; i < 7; i++) { const q = l[i % n]; fx.emit({ x: q.n.x + 30, y: q.n.y - 110, vx: 14, vy: -46, life: 1.7, size: 20, color: '#fffaf0', kind: 'note' }); for (let j = 0; j < 4; j++) fx.emit({ x: 220 + Math.random() * (s.w - 240), y: s.h * (0.4 + Math.random() * 0.5), vx: Math.random() * 40 - 20, vy: -14, life: 1.8, size: 11, color: '#ffe57a', kind: 'dot' }); await s.wait(0.5); } await s.cheer();
  for (const q of l) { q.sover = false; q.sid = false; } sover = false; for (const [a, f] of B) for (const q of [a, f]) void s.tween(q, { scale: 0 }, 0.3, ease.in, 0.4).then(() => { q.dead = true; }); s.ud(l);
}
