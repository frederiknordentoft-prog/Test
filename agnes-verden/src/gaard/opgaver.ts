import type { G } from '../engine/scene';
import type { Pt } from '../scenes/game';
import { fx } from '../engine/particles';
import { sfx, type Line } from '../engine/audio';
import { clamp, ease, pick, rand, sample, shuffle } from '../engine/util';
import { PAL, box, circle, clay, fill, line, oval, sprite } from '../art/kit';
import { nyt } from '../store';
import { har } from '../gaver';
import type { Gaard } from '../games/gaard';
import type { GK, Voksen } from './dyr';
import type { Spiller } from './flok';
import { stemme } from './lyde';
import { helt, ikke, lup, mini, oere, portraet, skygge } from './billeder';
import { aften, foder, gem, unger } from './lege';

export type Opgave = 'lyd' | 'gem' | 'to' | 'mangler' | 'raekke' | 'gaade' | 'unge' | 'foder' | 'aften';
/** Alle, der siger noget, man kan kende. Kaninen er stille og er derfor ikke med i lydlegene. */
const LYDDYR = (): Voksen[] => (['ko', 'gris', 'faar', 'hest', 'ged', 'aesel', 'hund', 'kat', 'mus', 'hoene', 'hane', 'and', 'gaas', 'ugle', 'froe', 'alpaka', 'paafugl'] as Voksen[]).filter((k) => (k !== 'alpaka' && k !== 'paafugl') || har('gaard.' + k));
const ALLE = (): Voksen[] => [...LYDDYR(), 'kanin'];
/** Dem, man let kommer til at blande sammen. */
const LIGNER: Voksen[][] = [['faar', 'ged'], ['and', 'gaas'], ['hest', 'aesel'], ['hoene', 'hane'], ['hund', 'gris'], ['kat', 'mus'], ['ko', 'ugle']];
const vaelg = (lv: number, n: number, fra = LYDDYR()) => { if (lv < 3) return sample((['ko', 'gris', 'hund', 'kat', 'and', 'faar', 'hest', 'hane'] as Voksen[]), n); const p = pick(LIGNER); return shuffle([...p, ...sample(fra.filter((k) => !p.includes(k)), n - 2)]).slice(0, n); };
/** Så mange prikker, som der er skridt i opgaven; de fyldes ud, efterhånden som det går godt. */
export const prikker = (g: G, n: number, fyldt: number, y = 0, nu = -1) => { const d = Math.min(44, 300 / n); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * d; g.save(); g.translate(x, y); g.scale(i === nu ? 1.25 : 1, i === nu ? 1.25 : 1); sprite(g, i < fyldt ? 'gd.prik1' : i === nu ? 'gd.prikn' : 'gd.prik0', 40, 40, (q) => clay(q, circle(0, 0, 14), i < fyldt ? PAL.green : i === nu ? PAL.yellow : '#e6dccb', -14, 14, 3)); g.restore(); } };

/** Venter, til hun har trykket på det rigtige dyr. Et forkert dyr siger først selv, hvem det er. */
export function tryk(s: Gaard, l: Spiller[], rigtig: (q: Spiller) => boolean, o: { nej?: Line; tavs?: boolean; ved?: (q: Spiller) => void } = {}): Promise<Spiller> {
  return new Promise((ok) => {
    s.idle = 0; for (const q of l) q.n.onDown = () => {
      s.stop(); if (rigtig(q)) { for (const x of l) x.n.onDown = undefined; s.hint = null; s.robot = () => null; const m = q.midt; s.right(m.x, m.y - 30); fx.hearts(m.x, m.y - 70, 5); q.glad = 2; o.ved?.(q); ok(q); return; }
      o.ved?.(q); q.n.poke(-5); if (!o.tavs) stemme(q.k, 0, 0.7); q.tal = 0.8; s.wrong(...(o.nej ? [o.nej] : []));
    };
    s.hint = () => { const q = l.find(rigtig); return q ? { from: q.midt } : null; };
    s.robot = () => { const q = l.find(rigtig), f = l.find((x) => !rigtig(x) && x.n.enabled); return q && q.n.enabled ? { tap: q.midt, ...(f && { wrong: { tap: f.midt } }) } : null; };
  });
}

// ---- 1. Hvem siger det? Senere: to på én gang, hvem tav, og hvem var først ----
async function lyd(s: Gaard) {
  const lv = s.level, n = [2, 3, 4, 5, 5, 4, 5, 6][lv - 1], slags = lv < 5 ? 'en' : lv === 5 ? 'to' : lv === 6 ? pick(['tavs', 'to'] as const) : pick(['tavs', 'foerst', 'sidst'] as const);
  const ks = vaelg(lv, n), l = await s.ind(ks, s.rk(n)); let nu = -1, igang = false, taget = 0;
  const spil = async (r: GK[]) => { igang = true; const f = await s.spil(r, (i) => { nu = i; }); if (f) { igang = false; nu = -1; } return f; };
  const runde = async (mig: Line, r: GK[], svar: (q: Spiller) => boolean, antal: number, vis: GK[]) => {
    taget = 0; const fejl0 = s.mistakes, h0 = s.t; s.skilt(r.length > 1 ? 330 : 250, (g) => { if (r.length > 1) prikker(g, r.length, 0, 32, nu); if (slags === 'foerst' || slags === 'sidst') { g.save(); g.translate(((r.length - 1) / 2) * Math.min(44, 300 / r.length) * (slags === 'foerst' ? -1 : 1), 32); sprite(g, 'gd.maalring', 50, 50, (q) => { q.strokeStyle = '#ee3f56'; q.lineWidth = 5; q.stroke(circle(0, 0, 20)); }); g.restore(); } const hjaelp = s.mistakes > fejl0 || s.t - h0 > 24 || lv === 1; g.save(); g.translate(hjaelp ? -56 : -12, r.length > 1 ? -18 : 0); if (r.length > 1) g.scale(0.72, 0.72); oere(g, s.t, igang); if (slags === 'tavs') sprite(g, 'gd.ikke2', 100, 100, (q) => ikke(q, 34)); g.restore(); if (hjaelp) vis.forEach((k, i) => { g.save(); g.translate(48 + i * 74, r.length > 1 ? -20 : 0); skygge(g, k, r.length > 1 ? 62 : 84); g.restore(); }); });
    const sig = async () => { await s.ask(mig); await spil(r); }; s.igen = () => { void sig(); }; void sig(); const klar: Spiller[] = [];
    for (; taget < antal; taget++) { const q = await tryk(s, l.filter((x) => !klar.includes(x)), (x) => svar(x) && !klar.includes(x)); klar.push(q); await q.sig(); }
  };
  if (slags === 'en') { let brugt: GK[] = []; for (let i = 0; i < (lv < 2 ? 1 : 2); i++) { const k = nyt('gaard.lyd', ks.filter((q) => !brugt.includes(q)), 6); brugt = [k]; await runde('gaard.lyd', [k], (q) => q.k === k, 1, [k]); await s.cheer(); } }
  else if (slags === 'to') { const r = sample(ks, 2); await runde('gaard.lyd.to', r, (q) => r.includes(q.k as Voksen), 2, r); await s.cheer(); }
  else { const tavs = pick(ks), r = shuffle(ks.filter((k) => k !== tavs)).slice(0, slags === 'tavs' ? 9 : lv < 8 ? 3 : 4), m = slags === 'tavs' ? tavs : slags === 'foerst' ? r[0] : r[r.length - 1]; await runde(`gaard.lyd.${slags}`, r, (q) => q.k === m, 1, [m]); await s.cheer(); }
  s.ud(l);
}

// ---- 2. Lydrækken: hør den, og gør den efter ----
const MAATTE = [PAL.red, PAL.yellow, PAL.green, PAL.blue, PAL.purple];
async function raekke(s: Gaard) {
  const lv = s.level, n = [3, 3, 4, 4, 4, 5, 5, 5][lv - 1], L = [2, 2, 3, 4, 4, 5, 5, 6][lv - 1], bag = lv === 8 && Math.random() < 0.5 || (lv === 7 && Math.random() < 0.3), len = bag ? L - 2 : L, ks = lv < 4 ? vaelg(1, n) : sample(LYDDYR().filter((k) => k !== 'hest' && k !== 'aesel' && k !== 'hane'), n);
  const P = s.rk(n), l = await s.ind(ks, P), r: number[] = []; while (r.length < len) { const i = Math.floor(rand(n)); if (r[r.length - 1] !== i && r.filter((q) => q === i).length < 2) r.push(i); } const facit = bag ? [...r].reverse() : r;
  const lys = l.map(() => 0), M = l.map((_, i) => s.add((g) => { fill(g, oval(0, 0, 84, 20), 'rgba(46,31,71,.16)'); g.save(); g.scale(1, 1); clay(g, oval(0, -3, 80, 18), MAATTE[i], -21, 15, 4); if (lys[i] > 0) { g.globalAlpha *= clamp(lys[i]); fill(g, oval(0, -5, 64, 13), '#fff6d8'); } g.restore(); }, { x: P[i].x, y: P[i].y + 6, z: 19, scale: 0 })); M.forEach((m, i) => { void s.tween(m, { scale: P[i].s }, 0.3, ease.back, i * 0.06); m.update = (dt) => { lys[i] = Math.max(0, lys[i] - dt * 1.6); }; });
  let naet = 0, vis = -1, lytter = false; s.skilt(Math.max(260, len * 46 + 60), (g) => { g.save(); g.translate(0, -26); g.scale(0.62, 0.62); g.translate(-10, 0); oere(g, s.t, !lytter); g.restore(); prikker(g, len, naet, 30, vis); });
  const hop = (i: number) => { lys[i] = 1.2; l[i].tal = 0.7; l[i].hop(26); };
  const spil = async () => { lytter = false; vis = -1; const f = await s.spil(r.map((i) => ks[i]), (j) => { vis = j; hop(r[j]); }, lv < 4 ? 0.3 : 0.12); if (f) { vis = -1; lytter = true; s.idle = 0; } };
  const sig = async () => { naet = 0; lytter = false; await s.ask(bag ? 'gaard.raekke.bag' : 'gaard.raekke'); await spil(); }; s.igen = () => { void sig(); }; void sig();
  await new Promise<void>((ok) => {
    l.forEach((q, i) => { q.n.onDown = () => {
      if (!lytter && naet === 0 && vis >= 0) { q.n.poke(4); return; } s.stop(); lytter = true; hop(i); stemme(q.k); s.idle = 0;
      if (facit[naet] === i) { naet++; sfx.tick(); if (naet === len) { s.robot = () => null; for (const x of l) x.n.onDown = undefined; const m = q.midt; s.right(m.x, m.y - 40); ok(); } }
      else { naet = 0; lytter = false; s.wrong('gaard.raekke.nej'); void s.wait(2.2).then(() => { if (!lytter && naet === 0) void spil(); }); }
    }; });
    s.hint = () => (lytter ? { from: l[facit[naet]].midt } : null); s.robot = () => (lytter && naet < len ? { tap: l[facit[naet]].midt, wrong: { tap: l[(facit[naet] + 1) % n].midt } } : null);
  });
  s.hint = null; await s.cheer(); for (const [j, i] of [...r, ...r].slice(0, 8).entries()) { hop(i); stemme(ks[i], 0, 0.7); if (j % 2 === 0) sfx.tick(); await s.wait(0.3); } for (const q of l) q.glad = 1.5; await s.wait(0.7);
  for (const m of M) void s.tween(m, { scale: 0 }, 0.3).then(() => { m.dead = true; }); s.ud(l);
}

// ---- 3. Kims leg: tæppet kommer ned, og nogen lister væk ----
async function mangler(s: Gaard) {
  const lv = s.level, n = [3, 4, 4, 5, 5, 6, 6, 7][lv - 1], ant = lv >= 7 ? 2 : 1, bland = lv >= 5, ks = sample(ALLE(), n), P = s.rk(n), l = await s.ind(ks, P), { w, h } = s;
  s.skilt(200, (g) => { sprite(g, 'gd.oeje', 120, 80, (q) => { for (const d of [-1, 1]) { clay(q, oval(d * 26, 0, 22, 27), '#ffffff', -27, 27, 4); fill(q, circle(d * 26 + 4, 3, 11), '#3b2f4a'); fill(q, circle(d * 26 + 1, -2, 4), '#ffffff'); } }); });
  await s.ask('gaard.kig'); for (const q of l) { q.hop(24); await s.wait(0.12); } await s.wait(lv < 4 ? 1.2 : 0.8);
  const H = h * 0.42, C = [PAL.pink, PAL.yellow, PAL.blue, PAL.green, PAL.orange, PAL.purple], tp = s.add((g) => { g.translate(Math.sin(s.t * 3) * 3, 0); sprite(g, 'gd.lappe' + w, w, H + 40, (q) => { const W = w - 190, k = W / 8; q.translate(-w / 2 + 190, -H / 2); for (let y = 0; y < 3; y++) for (let x = 0; x < 8; x++) { const c = C[(x * 2 + y * 3) % 6]; clay(q, box(x * k + 2, (y * H) / 3 + 2, k - 4, H / 3 - 4, 14), c, (y * H) / 3, ((y + 1) * H) / 3, 5); q.save(); q.translate((x + 0.5) * k, ((y + 0.5) * H) / 3); if ((x + y) % 2) for (const [a, b] of [[-20, -16], [20, -16], [0, 0], [-20, 18], [20, 18]]) fill(q, circle(a, b, 6), 'rgba(255,255,255,.55)'); else { q.globalAlpha = 0.75; q.scale(0.5, 0.5); portraet(q, (['ko', 'gris', 'faar', 'and', 'kat', 'hoene'] as GK[])[(x + y * 5) % 6], 42, '#fffaf0'); } q.restore(); q.setLineDash([9, 8]); q.strokeStyle = 'rgba(255,255,255,.8)'; q.lineWidth = 3; q.stroke(box(x * k + 9, (y * H) / 3 + 9, k - 18, H / 3 - 18, 10)); q.setLineDash([]); } }); }, { x: w / 2, y: -H, z: 42 }), ned = h - H / 2 + 14;
  sfx.whoosh(); await s.tween(tp, { y: ned }, 0.7, ease.bounce); const vaek = sample(l, ant); for (let i = 0; i < 3; i++) { sfx.giggle(); tp.poke(3); await s.wait(0.35); } for (const q of vaek) q.n.x = w + 400;
  if (bland) { const p = shuffle(P); let i = 0; for (const q of l) if (!vaek.includes(q)) { q.n.x = p[i].x; q.n.y = p[i].y; i++; } } sfx.whoosh(); await s.tween(tp, { y: -H }, 0.6, ease.in); tp.dead = true;
  // Svarene: den, der er væk, nogle, der aldrig var der, og fra trin 4 en, der stadig står der
  const der = l.filter((q) => !vaek.includes(q)).map((q) => q.k), fremmede = sample(ALLE().filter((k) => !ks.includes(k) && !s.flok.has(k)), lv < 7 ? 2 : 3), svar = shuffle([...vaek.map((q) => q.k), ...fremmede, ...(lv >= 4 ? sample(der, 1) : [])]), Y = h * 0.43, kort = svar.map((k, i) => { const x = w / 2 + (i - (svar.length - 1) / 2) * Math.min(158, (w - 160) / svar.length), c = s.add((g) => { portraet(g, k, 66, c.scale > 1.02 ? PAL.yellow : '#fffaf0'); }, { x, y: Y, z: 40, scale: 0, hitW: 142, hitH: 142, tag: 'portraet' }); void s.tween(c, { scale: 1 }, 0.4, ease.back, i * 0.07); return c; });
  s.skilt(ant > 1 ? 250 : 170, (g) => { for (let i = 0; i < ant; i++) { g.save(); g.translate((i - (ant - 1) / 2) * 104, 0); const t = fundne[i]; if (t) portraet(g, t, 42); else { g.setLineDash([10, 9]); g.strokeStyle = '#b79a7a'; g.lineWidth = 6; g.stroke(circle(0, 0, 38)); g.setLineDash([]); fill(g, circle(0, 0, 8), '#d9c2a5'); } g.restore(); } }); const fundne: GK[] = [];
  void s.ask('gaard.mangler');
  await new Promise<void>((ok) => {
    const rest = () => svar.map((k, i) => ({ k, i })).filter((q) => vaek.some((v) => v.k === q.k) && !fundne.includes(q.k));
    kort.forEach((c, i) => { c.onDown = () => { const k = svar[i]; if (rest().some((q) => q.k === k)) { fundne.push(k); c.enabled = false; stemme(k); s.right(c.x, c.y); void s.tween(c, { scale: 0 }, 0.3, ease.in); const v = vaek.find((q) => q.k === k)!, f = P.find((p) => !l.some((q) => q !== v && Math.abs(q.n.x - p.x) < 20)) ?? P[0]; v.n.y = f.y; v.n.x = w + 120; void v.gaaTil(f.x, f.y, 0.9).then(() => { v.glad = 1.5; }); if (!rest().length) ok(); } else { stemme(k, 0, 0.6); c.poke(-5); s.wrong(...(der.includes(k) ? (['gaard.mangler.nej'] as Line[]) : [])); if (der.includes(k)) l.find((q) => q.k === k)!.hop(34); } }; });
    const m = (i: number): Pt => ({ x: kort[i].x, y: Y }); s.hint = () => { const r = rest()[0]; return r ? { from: m(r.i) } : null; }; s.robot = () => { const r = rest()[0], f = svar.findIndex((k) => !vaek.some((v) => v.k === k)); return r && kort[r.i].scale > 0.95 ? { tap: m(r.i), wrong: { tap: m(f) } } : null; };
  });
  s.hint = null; s.robot = () => null; for (const c of kort) void s.tween(c, { scale: 0 }, 0.3, ease.in).then(() => { c.dead = true; }); await s.wait(0.9); await s.cheer(); s.ud(l);
}

// ---- 4. Gåder: hør efter, og kig i luppen ----
const GAADER = ['ko', 'gris', 'faar', 'hest', 'ged', 'aesel', 'kat', 'hund', 'hane', 'and', 'ugle', 'froe', 'mus'] as const satisfies readonly Voksen[];
async function gaade(s: Gaard) {
  const lv = s.level, n = [3, 3, 4, 4, 5, 5, 6, 6][lv - 1], ant = lv < 4 ? 1 : 2, svar: Voksen[] = []; for (let i = 0; i < ant; i++) svar.push(nyt('gaard.gaade', GAADER.filter((k) => !svar.includes(k)), 9));
  const lig = LIGNER.flatMap((p) => (p.some((k) => svar.includes(k)) ? p : [])).filter((k) => !svar.includes(k)), ks = shuffle([...svar, ...sample(lv > 4 ? lig : [], 1), ...sample(ALLE().filter((k) => !svar.includes(k) && !lig.includes(k)), n)].slice(0, n)), l = await s.ind(ks, s.rk(n)), zoom = lv < 4 ? 0.95 : lv < 6 ? 1.25 : 1.7;
  for (const k of svar) { const antal = lv < 5 ? 3 : 2; s.skilt(antal * 112 + 40, (g) => { for (let i = 0; i < antal; i++) { g.save(); g.translate((i - (antal - 1) / 2) * 112 + 4, -4); lup(g, k, i, 48, zoom); g.restore(); } }); void s.ask(`gaard.gaade.${k as (typeof GAADER)[number]}`); const q = await tryk(s, l, (x) => x.k === k, {}); q.hop(50); await q.sig(); await s.cheer(); }
  s.ud(l);
}

// ---- 5. To ting på én gang: gør det i den rigtige rækkefølge ----
const GOER = ['ko', 'gris', 'kat', 'trae', 'traktor', 'lade', 'klokke', 'moelle', 'broend', 'have'] as const; type Goer = (typeof GOER)[number];
async function toting(s: Gaard) {
  const lv = s.level, n = [2, 2, 2, 2, 3, 3, 3, 4][lv - 1], bag = lv >= 7 && Math.random() < 0.5, L: Goer[] = []; for (let i = 0; i < (bag ? Math.min(3, n) : n); i++) L.push(nyt('gaard.goer', GOER.filter((k) => !L.includes(k) && !(['ko', 'gris', 'kat'].includes(k) && L.some((q) => ['ko', 'gris', 'kat'].includes(q)))), 5));
  for (const k of L) if (k === 'ko' || k === 'gris' || k === 'kat') s.hav(k); const facit = bag ? [...L].reverse() : L, vendt = lv >= 4, kort = L.map(() => ({ v: 1, ok: false })); let nu = -1, naet = 0;
  s.skilt(L.length * 104 + 44, (g) => L.forEach((k, i) => { const c = kort[i]; g.save(); g.translate((i - (L.length - 1) / 2) * 104, 0); g.scale(nu === i ? 1.12 : 1, nu === i ? 1.12 : 1); g.scale(Math.max(0.02, Math.abs(c.v)), 1); sprite(g, `gd.kort${c.v > 0}`, 100, 104, (q) => { clay(q, box(-45, -47, 90, 94, 16), c.v > 0 ? '#ffffff' : '#b18cf0', -47, 47, 4); if (c.v <= 0) for (const [x, y] of [[-20, -20], [20, -20], [0, 2], [-20, 24], [20, 24]]) fill(q, circle(x, y, 6), 'rgba(255,255,255,.6)'); }); if (c.v > 0) { g.scale(0.92, 0.92); if (k === 'ko' || k === 'gris' || k === 'kat') helt(g, k, 74); else mini(g, k); } g.restore(); if (c.ok) { g.save(); g.translate((i - (L.length - 1) / 2) * 104 + 34, 34); sprite(g, 'gd.flueben', 44, 44, (q) => { clay(q, circle(0, 0, 17), PAL.green, -17, 17, 3); line(q, '#fffaf0', 5.5, (p) => { p.moveTo(-7, 0); p.lineTo(-2, 6); p.lineTo(8, -6); }); }); g.restore(); } }));
  const vend = (til: number) => { sfx.tick(); for (const c of kort) if (!c.ok) void s.tween(c, { v: til }, 0.35); }; let nr = 0;
  const sig = async (foerste: boolean) => { const mit = ++nr; if (vendt) vend(1); if (foerste) await s.ask('gaard.to'); for (let i = 0, sagt = 0; i < L.length; i++) { if (mit !== nr) return; if (kort[i].ok) continue; nu = i; await s.ask(...(sagt++ ? (['gaard.saa'] as Line[]) : []), `gaard.g.${L[i]}` as Line); await s.wait(0.15); } if (mit !== nr) return; nu = -1; if (bag) await s.ask('gaard.to.bag'); if (mit === nr && vendt) vend(-1); s.idle = 0; };
  s.igen = () => { void sig(false); }; await sig(true); const midt = (k: Goer): Pt => { const q = s.flok.get(k as GK)?.n ?? s.ting[k]; return { x: q.x, y: q.y + q.hitY * q.scale }; };
  await new Promise<void>((ok) => {
    s.vedTryk = (id) => { const k = id as Goer; if (k === facit[naet]) { const j = L.indexOf(k); naet++; kort[j].ok = true; void s.tween(kort[j], { v: 1 }, 0.3); const m = midt(k); s.right(m.x, m.y); nr++; s.idle = 0; if (naet === facit.length) { s.vedTryk = null; ok(); } } else if (L.includes(k) && facit.indexOf(k) > naet) { nr++; s.wrong(bag ? 'gaard.to.bag' : 'gaard.to.nej'); } else if (!L.includes(k) && GOER.includes(k) && lv >= 3) { nr++; s.wrong('gaard.to.nej'); } };
    s.hint = () => ({ from: midt(facit[naet]) }); s.robot = () => { const f = facit[naet + 1]; return { tap: midt(facit[naet]), ...(f && { wrong: { tap: midt(f) } }) }; };
  });
  s.hint = null; s.robot = () => null; await s.wait(1); await s.cheer(); await s.wait(0.6);
}

/** Opgaverne og de trin, de hører til på. */
export const OPGAVER: Record<Opgave, { fra: number; til?: number; hoejt?: boolean; f: (s: Gaard) => Promise<void> }> = { lyd: { fra: 1, f: lyd }, gem: { fra: 1, f: gem }, to: { fra: 2, f: toting }, mangler: { fra: 2, f: mangler }, raekke: { fra: 1, f: raekke }, gaade: { fra: 2, f: gaade }, unge: { fra: 1, hoejt: true, f: unger }, foder: { fra: 1, hoejt: true, f: foder }, aften: { fra: 2, hoejt: true, f: aften } };
