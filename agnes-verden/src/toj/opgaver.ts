import type { Toj, Kort } from '../games/toj';
import type { G, Node, Target } from '../engine/scene';
import type { BotMove, Pt } from '../scenes/game';
import { fx } from '../engine/particles';
import { sfx } from '../engine/audio';
import { PAL, box, circle, clay, fill, line, live, oval, shadow, sprite } from '../art/kit';
import { snak } from '../liv';
import { fund } from '../hemmeligheder';
import type { Line } from '../lines';
import { clamp, ease, pick, rand, shuffle } from '../engine/util';
import { nyt } from '../store';
import { Dukke, HVEM, forstoer, maal, ramt, synligt, tegnToej } from './dukke';
import { FARVE, MOENSTRE, toej, type Farve, type Plads, type Slags as Snit } from './garderobe';
import { moenster, type Moenster } from './stof';
import { STEDER, SW, type Sted } from './steder';
import { FARVER, forkerte, karnevalstoej, lav, nytSted, rigtige, saet, varianter } from './udvalg';

/** Opgaverne i Klæd på. fra = det trin, hvor de begynder at komme. Bagefter går figuren altid ud og leger. */
export type Slags = 'passer' | 'ikke' | 'moenster' | 'raekke' | 'husk' | 'makker' | 'billede' | 'sorter';
const trin = <T>(p: Toj, ...l: T[]) => l[clamp(p.level - 1, 0, l.length - 1)];
const legested = (...l: (keyof typeof STEDER)[]) => STEDER[nyt('toj.leg', l.length ? l : (['strand', 'fest', 'cirkus', 'bold', 'ballet', 'helt', 'fisk'] as const))];

/** Se ud ad døren, og find det tøj, der passer til stedet. */
async function passer(p: Toj) {
  const s = STEDER[nytSted()], god = rigtige(s.id, trin(p, 2, 3, 3, 4, 4, 5, 5, 6)), n = trin(p, 1, 1, 3, 3, 4, 4, 4, 5), ond = forkerte(s.id, Math.min(n, 9 - god.length), p.level >= 4, p.level >= 6 ? god.map((t) => t.plads) : undefined);
  p.aabn(s); void p.ask(s.intro); await p.paaklaed(shuffle([...god.map((t) => ({ id: t.id, ok: true })), ...ond.map((t) => ({ id: t.id, ok: false, grund: 'toj.duer' as Line }))])); await p.cheer(); await p.ud(s);
}

/** Hvor er fingeren på figuren? I kroppens mål. */
const paaKroppen = (p: Toj) => { const f = p.finger!, F = p.fig; return [(f.x - F.x) / F.scale, (f.y - F.y) / F.scale] as const; };
/** Hat, paraply og kappe kan også trykkes på, men kun præcis der, hvor de er, så spejlet ved siden af stadig virker. Returnerer oprydningen. */
function trykbar(p: Toj, f: () => void) { const F = p.fig, foer = F.onDown, naa = F.hits.bind(F); F.onDown = f; F.hits = (x, y, pad) => naa(x, y, pad) || !!ramt(p.d, (x - F.x) / F.scale, (y - F.y) / F.scale); return () => { F.onDown = foer; delete (F as Partial<Node>).hits; }; }
/** Tøj, der ikke kan forveksles med noget andet. Kun det må være forkert på de lette trin. */
const TYDELIG: string[] = ['sne', 'strand', 'svoem', 'regn', 'brand', 'rum', 'cirkus', 'fisk', 'ridder'];
/** Figuren har taget noget helt forkert på. Tryk på det, så ryger det af, og det rigtige hopper på. */
async function ikke(p: Toj) {
  const s = STEDER[nytSted()], god = rigtige(s.id, trin(p, 3, 3, 4, 5, 5, 6, 6, 6)), antal = trin(p, 1, 1, 1, 2, 2, 2, 3, 3), F = p.fig, d = p.d, ind = new Map<Plads, string>(); for (const t of god) d.tag(t.id);
  // Kun tøj, der tydeligt kan ses, må være forkert. En lang kjole kan ellers skjule skoene
  const find = (tydelig: boolean, nok: number) => { for (const t of shuffle(god)) { if (ind.size >= nok || t.plads === 'ben' || t.plads === 'sok') continue; const foer = d.paa; for (const f of forkerte(s.id, 30, p.level >= 5, [t.plads]).filter((q) => !tydelig || q.til.some((k) => TYDELIG.includes(k)))) { d.tag(f.id); if ([...ind.keys(), t.plads].every((q) => synligt(d, q).n > 24)) { ind.set(t.plads, t.id); break; } d.paa = foer; } } };
  if (p.level < 5) find(true, antal); if (p.level >= 5 || !ind.size) find(false, p.level < 5 ? 1 : antal);
  if (!ind.size) return moensteropgave(p); // intet synligt at finde: så en anden opgave
  p.aabn(s); void p.ask(`toj.st.${s.id}` as Line, 'toj.ikke');
  await new Promise<void>((klar) => {
    const slip = trykbar(p, async () => {
      const k = ramt(d, ...paaKroppen(p)); if (!k) { sfx.giggle(); return; } const nyt = ind.get(k), id = d.paa[k]!; if (!nyt) { p.wrong('toj.passerfint'); F.poke(-3); return; }
      ind.delete(k); d.af(k); sfx.pop(); p.navn(id); const m = maal(id), x = F.x + m.x * F.scale, y = F.y + m.y * F.scale, v = p.add((g) => tegnToej(g, id, 1.3), { x, y, z: 40, scale: F.scale / forstoer(id) }); void p.tween(v, { x: F.x - 330, rot: -4 }, 0.7, ease.lin); void p.tween(v, { y: y - 130 }, 0.3, ease.out).then(() => p.tween(v, { y: p.h + 160 }, 0.4, ease.in)).then(() => { v.dead = true; });
      await p.wait(0.35); await p.tagPaa(p.stykke(nyt, { x: p.sk.x + 60, y: 200 }, 0.9, ''), nyt); p.right(x, y); if (!ind.size) { slip(); klar(); }
    });
    const sted = (k: Plads) => { const q = synligt(d, k); return { x: F.x + q.x * F.scale, y: F.y + q.y * F.scale }; }, en = () => [...ind.keys()][0]; p.visHint(() => { const k = en(); return k ? { from: sted(k) } : null; });
    p.robot = () => { const k = en(), o = god.find((t) => !ind.has(t.plads) && synligt(d, t.plads).n > 24); return k ? ({ tap: sted(k), ...(o ? { wrong: { tap: sted(o.plads) } } : {}) } as BotMove) : null; };
  });
  p.robot = null; p.visHint(null); await p.cheer(); await p.ud(s);
}

/** Sedlen viser farven, mønstret eller begge dele. På de svære trin skal hun huske den. */
const seddel = (g: G, c: string | null, m: Moenster | undefined, snit: Snit, v: number) => {
  shadow(g, 6, 118, 100, 0.2); g.scale(Math.abs(v) < 0.06 ? 0.06 : v, 1); clay(g, box(-104, -120, 208, 236, 16), '#fffaf0', -120, 116, 5); clay(g, circle(0, -112, 13), PAL.red, -125, -99, 3); if (v < 0) { line(g, '#d8cfe8', 9, (q) => { q.moveTo(-26, -20); q.bezierCurveTo(-26, -62, 34, -56, 26, -18); q.quadraticCurveTo(20, 2, 0, 12); q.lineTo(0, 26); }); fill(g, circle(0, 52, 7), '#d8cfe8'); return; }
  const p = box(-80, 10, 160, 88, 14); clay(g, p, c ?? '#b9b4c9', 10, 98, 5); if (m) moenster(g, p, m, '#fffaf0', 10, 98); const id = lav(snit, 'red'), t = maal(id), k = Math.min(120 / t.w, 96 / t.h); g.save(); g.translate(0, -48); g.scale(k / forstoer(id), k / forstoer(id)); g.globalAlpha *= 0.92; sprite(g, 'toj-snit' + snit, 176, 176, (q) => { tegnToej(q, id, 1); q.globalCompositeOperation = 'source-atop'; q.fillStyle = '#cfc6dd'; q.fillRect(-90, -90, 180, 180); q.globalCompositeOperation = 'source-over'; }, 1); g.restore();
};
async function moensteropgave(p: Toj) {
  const D = p.dr, antal = trin(p, 1, 2, 2, 2, 2, 3, 3, 3), snit = shuffle(['troeje', 'kjole', 'hue'] as Snit[]).filter((s, i, a) => !(s === 'kjole' && a.indexOf('troeje') < i) && !(s === 'troeje' && a.indexOf('kjole') < i)), ekstra: Snit[] = ['halstoerklaede', 'sokker'], vis = { v: 1 }; snit.push(...ekstra); let nu: { c: string | null; m?: Moenster; s: Snit } | null = null;
  const sed = p.add((g) => { if (nu) seddel(g, nu.c, nu.m, nu.s, vis.v); }, { x: D.x + D.w / 2, y: D.y + D.h * 0.45, z: 12, scale: 0, hitW: 210, hitH: 240, tag: 'seddel' });
  for (let i = 0; i < antal; i++) {
    const s = snit[i], f = pick(FARVER), m = pick(MOENSTRE), l = p.level, id = lav(s, f, l <= 2 ? undefined : m), kun = l <= 2 ? 'farve' : l <= 4 ? 'moenster' : 'begge', n = trin(p, 2, 3, 3, 4, 5, 6, 8, 8); nu = { c: l === 3 || l === 4 ? null : FARVE[f], m: l <= 2 ? undefined : m, s }; vis.v = 1;
    void p.tween(sed, { scale: 1.05 }, 0.4, ease.back); const L: Line[] = []; if (s === 'troeje' || s === 'kjole' || s === 'hue') { L.push(`toj.find.${s}` as Line); if (nu.c) L.push(`toj.er.${f}` as Line); if (nu.m) L.push(`toj.med.${m}` as Line); } else L.push('toj.seddel'); void p.ask(...L);
    if (l >= 7) { const vend = async () => { await p.tween(vis, { v: -1 }, 0.35, ease.inOut); }; void p.wait(3.2).then(vend); sed.onDown = () => { if (vis.v > 0) return; sfx.tick(); p.hjaelp(); void p.tween(vis, { v: 1 }, 0.3, ease.inOut).then(() => p.wait(1.4)).then(vend); }; } else sed.onDown = () => p.repeat();
    const and = kun === 'begge' ? [...new Set([...varianter(id, Math.ceil(n / 2), 'farve'), ...varianter(id, Math.ceil(n / 2), 'moenster')])].slice(0, n) : varianter(id, n, kun); await p.paaklaed(shuffle([{ id, ok: true }, ...and.map((v) => ({ id: v, ok: false, grund: 'toj.seddel' as Line }))])); if (i < antal - 1) { await p.wait(0.3); await p.tween(sed, { scale: 0 }, 0.2, ease.in); }
  }
  void p.tween(sed, { scale: 0 }, 0.3, ease.in).then(() => { sed.dead = true; }); await p.cheer(); await p.ud(legested());
}

/** Strømper før sko, trøje før jakke, bukser før støvler. */
async function raekke(p: Toj) {
  const l = p.level, f = () => pick(FARVER), m = () => pick(MOENSTRE), sokker = lav('sokker', f(), m()), troeje = lav('troeje', f(), m()), sko = l >= 5 ? 'vinterstoevler' : 'laksko', jakke = 'vinterjakke';
  const l1 = [sokker, sko, troeje, jakke], l2 = l >= 5 ? [...l1, 'skibukser', pick(['hue', 'vanter'])] : l1, foer: [string, string, Line][] = [[sokker, sko, 'toj.soksko'], [troeje, jakke, 'toj.blusejakke'], ...(l >= 5 ? [['skibukser', sko, 'toj.bukserstoevle'] as [string, string, Line]] : [])], ekstra = l >= 7 ? forkerte('sne', 3, true) : l >= 6 ? forkerte('sne', 1, true) : [];
  p.aabn(STEDER.sne); void p.ask('toj.raekke'); await p.paaklaed(shuffle([...l2.map((id) => ({ id, ok: true })), ...ekstra.map((t) => ({ id: t.id, ok: false, grund: 'toj.duer' as Line }))]), (id) => foer.find(([a, b]) => b === id && !Object.values(p.d.paa).includes(a))?.[2] ?? null); await p.cheer(); await p.ud(STEDER.sne);
}

// ---- Billedet på døren ----
/** Et fotografi af en figur med tøj på. v: 1 = vendt frem, −1 = vendt om. */
function foto(p: Toj, d: Dukke, vis: { v: number }, bag: string) {
  const D = p.dr, n = p.add((g) => { const q = Math.abs(vis.v) < 0.06 ? 0.06 : vis.v; g.scale(Math.abs(q), 1); clay(g, box(-118, -196, 236, 392, 20), '#d9a066', -196, 196, 8); fill(g, box(-102, -180, 204, 360, 10), q > 0 ? bag : '#e8cfa8'); if (q > 0) { g.save(); g.clip(box(-102, -180, 204, 360, 10)); fill(g, oval(0, 178, 130, 34), 'rgba(255,255,255,.4)'); g.translate(0, 150); g.scale(0.88, 0.88); g.translate(0, -170); live(g, 'toj-foto', 430, 490, (c) => { c.translate(0, 170); d.draw(c); }, 0.9); g.restore(); } else for (const s of [-1, 1]) line(g, '#b97a48', 10, (c) => { c.moveTo(-70 * s, -140); c.lineTo(70 * s, 140); }); }, { x: D.x + D.w / 2, y: D.y + D.h * 0.48, z: 12, scale: 0, hitW: 230, hitH: 380, tag: 'foto' }); void p.tween(n, { scale: Math.min(1.08, D.h / 440) }, 0.45, ease.back); return n;
}
async function husk(p: Toj) {
  const n = trin(p, 2, 2, 3, 3, 4, 4, 5, 5), ids = p.level >= 3 && Math.random() < 0.5 ? rigtige(nytSted(), n).map((t) => t.id) : saet(n), d = new Dukke(p.d.hvem), vis = { v: 1 }; p.flere = [d]; for (const id of ids) d.tag(id); const f = foto(p, d, vis, '#ffe3ee'); void p.ask('toj.husk'); await p.wait(2.6 + n * 0.8); const vend = () => { sfx.whoosh(); return p.tween(vis, { v: -1 }, 0.4, ease.inOut); }; await vend();
  f.onDown = () => { if (vis.v > 0) return; sfx.tick(); p.hjaelp(); void p.tween(vis, { v: 1 }, 0.3, ease.inOut).then(() => p.wait(1.5)).then(vend); }; // et kig er i orden, men så er opgaven ikke løst helt alene
  void p.ask('toj.husk2'); await p.paaklaed(huskekort(p, ids, 'toj.husk3')); void p.tween(vis, { v: 1 }, 0.4, ease.inOut); await p.cheer(); f.onDown = undefined; void p.tween(f, { scale: 0 }, 0.3, ease.in).then(() => { f.dead = true; }); await p.ud(sted(ids)); p.flere = [];
}
/** De rigtige og nogle, der ligner: samme slags tøj i en anden farve eller et andet mønster. */
function huskekort(p: Toj, ids: string[], grund: Line): Kort[] {
  const antal = Math.min(trin(p, 1, 2, 3, 3, 4, 5, 4, 7), 12 - ids.length), and: string[] = []; for (let i = 0; and.length < antal && i < 60; i++) { const id = ids[i % ids.length], v = id.includes(':') ? varianter(id, 1, p.level >= 5 && i % 2 ? 'moenster' : 'farve')[0] : forkerte(toej(id).til[0], 1, p.level >= 5, [toej(id).plads])[0]?.id ?? varianter(lav('hue', 'red', 'prikket'), 1, 'begge')[0]; if (v && !and.includes(v) && !ids.includes(v)) and.push(v); }
  return shuffle([...ids.map((id) => ({ id, ok: true })), ...and.map((id) => ({ id, ok: false, grund }))]);
}
/** Stedet, hvor det meste af tøjet hører til, ellers et sjovt sted. */
const sted = (ids: string[]): Sted => { const s = toej(ids[0]).til[0]; return s ? STEDER[s] : legested(); };
async function billede(p: Toj) {
  const n = trin(p, 2, 2, 3, 3, 4, 4, 5, 5), ids = Math.random() < 0.35 ? rigtige(nytSted(), n).map((t) => t.id) : saet(n), d = new Dukke(p.d.hvem), vis = { v: 1 }; p.flere = [d]; for (const id of ids) d.tag(id); if (p.level >= 7) d.dreje = -1; const f = foto(p, d, vis, '#d6ecfb'); f.onDown = () => p.repeat();
  void p.ask('toj.billede'); await p.paaklaed(huskekort(p, ids, 'toj.billede2')); await p.cheer(); void p.tween(f, { scale: 0 }, 0.3, ease.in).then(() => { f.dead = true; }); await p.ud(sted(ids)); p.flere = [];
}

/** Vanter og strømper ligger rodet. Træk den ene hen på makkeren, eller tryk på dem begge. */
async function makker(p: Toj) {
  const n = trin(p, 3, 3, 4, 5, 6, 6, 6, 6), snit = pick(['sokker', 'vante'] as Snit[]), m0 = pick(MOENSTRE), f0 = pick(FARVER), par = new Set<string>(); for (let i = 0; par.size < n && i < 200; i++) par.add(p.level <= 2 ? lav(snit, pick(FARVER), m0) : p.level >= 6 && i % 3 ? (i % 2 ? lav(snit, f0, pick(MOENSTRE)) : lav(snit, pick(FARVER), m0)) : lav(snit, pick(FARVER), pick(MOENSTRE)));
  const { p: pl, s } = p.hylder(n * 2), kort = shuffle([...par].flatMap((id) => [id, id])), nodes: { n: Node; id: string; t: Target }[] = [], hang = p.add((g) => snor(g, par.size, fundne), { x: p.fig.x, y: p.sk.y + 34, z: 3 }), fundne: string[] = []; let valgt: (typeof nodes)[0] | null = null;
  await new Promise<void>((klar) => {
    const par2 = async (a: (typeof nodes)[0], b: (typeof nodes)[0]) => { valgt = null; for (const q of [a, b]) { q.n.enabled = false; nodes.splice(nodes.indexOf(q), 1); } const i = fundne.length, x = p.fig.x + (i - (par.size - 1) / 2) * 66; p.right(b.n.x, b.n.y, '#ffd75e', i); await Promise.all([a, b].map((q, j) => p.tween(q.n, { x: x + j * 14 - 7, y: p.sk.y + 70, scale: 0.4, rot: 0 }, 0.45, ease.inOut))); a.n.dead = b.n.dead = true; fundne.push(a.id); if (!nodes.length) klar(); };
    kort.forEach((id, i) => { const nd = p.add((g) => enkelt(g, id), { ...pl[i], z: 20, scale: 0, rot: 0, hitW: Math.max(130, 92 / s), hitH: Math.max(130, 92 / s), tag: 'par' }), q = { n: nd, id, t: { get x() { return nd.x; }, get y() { return nd.y; }, r: 62, node: nd } as Target }; nodes.push(q); void p.tween(nd, { scale: s }, 0.35, ease.back, i * 0.04);
      const andre = () => nodes.filter((o) => o !== q && Math.hypot(o.n.x - q.n.x, o.n.y - q.n.y) < 999); nd.drag = { home: { ...pl[i], scale: s }, targets: () => andre().map((o) => o.t), accepts: (t) => andre().find((o) => o.t === t)?.id === id, onAccept: (t) => { const o = nodes.find((k) => k.t === t); if (o) void par2(q, o); }, onReject: () => p.wrong('toj.makker2') }; });
    const to = () => { const a = nodes[0], b = nodes.find((q) => q !== a && q.id === a?.id), c = nodes.find((q) => q.id !== a?.id); return a && b ? { a, b, c } : null; }; p.visHint(() => { const q = to(); return q ? { from: q.a.n, to: q.b.n } : null; }); p.robot = () => { const q = to(); return q && q.a.n.scale > s * 0.95 && q.b.n.scale > s * 0.95 ? { drag: [{ x: q.a.n.x, y: q.a.n.y }, { x: q.b.n.x, y: q.b.n.y }], ...(q.c ? { wrong: { drag: [{ x: q.a.n.x, y: q.a.n.y }, { x: q.c.n.x, y: q.c.n.y }] as [Pt, Pt] } } : {}) } : null; }; p.tryk2 = (nd) => { const q = nodes.find((o) => o.n === nd); if (!q) return; if (valgt && valgt !== q && nodes.includes(valgt)) { if (valgt.id === q.id) void par2(valgt, q); else { valgt = null; p.wrong('toj.makker2'); } } else valgt = q; }; void p.ask('toj.makker');
  });
  p.tryk2 = null; p.robot = null; p.visHint(null); await p.cheer(); void p.tween(hang, { y: -160 }, 0.4, ease.in).then(() => { hang.dead = true; }); const v = pick(fundne); p.d.tag(v); const [, f, m] = v.split(':') as [Snit, Farve, Moenster]; p.d.tag(lav('hue', f, m)); p.d.tag(lav('halstoerklaede', f, m)); p.d.tag('vinterjakke'); p.fig.poke(8); sfx.magic(); await p.wait(0.5); await p.ud(STEDER.sne);
}
/** Kun den ene vante eller strømpe. */
const enkelt = (g: G, id: string) => sprite(g, 'toj-1:' + id, 150, 150, (q) => { const t = toej(id); if (t.haand) { q.scale(2.9, 2.9); t.haand(q, 1); } else { q.scale(1.75, 1.75); q.translate(-25, 30); t.fod!(q, 1, 1); } });
function snor(g: G, n: number, l: string[]) { const w = n * 33 + 26; line(g, '#fffaf0', 5, (q) => { q.moveTo(-w, -8); q.quadraticCurveTo(0, 16, w, -8); }); for (const s of [-1, 1]) clay(g, circle(s * w, -8, 8), PAL.pink, -16, 0, 2); l.forEach((id, i) => { const x = (i - (n - 1) / 2) * 66; for (const s of [-1, 1]) { g.save(); g.translate(x + s * 13, 40); g.scale(0.42, 0.42); enkelt(g, id); g.restore(); clay(g, box(x + s * 13 - 3, -2, 6, 18, 3), PAL.yellow, -2, 16, 1); } }); }

/** To eller tre figurer skal hver sit sted hen. Hvem skal have hvad på? */
async function sorter(p: Toj) {
  const n = p.level >= 5 ? 3 : 2, hver = trin(p, 2, 2, 2, 3, 2, 3, 3, 3), F = p.fig, x0 = 26, x1 = p.sk.x - 26, bred = (x1 - x0) / n, S = Math.min(1.28, bred / 172), y = p.h - 34, steder: Sted[] = []; while (steder.length < n) { const s = STEDER[nytSted()]; if (!steder.includes(s) && !steder.some((o) => forkerte(o.id, 99, false).filter((t) => t.til.includes(s.id)).length < 4)) steder.push(s); }
  F.alpha = 0; F.enabled = false; p.agnesNode.alpha = 0; p.agnesNode.enabled = false; const folk = shuffle(HVEM).slice(0, n).map((h) => new Dukke(h)); p.flere = folk;
  const nodes = folk.map((d, i) => { const x = x0 + bred * (i + 0.5), nd = p.add((g) => { g.translate(0, -170); live(g, 'toj-s' + i, 430, 490, (q) => { q.translate(0, 170); d.draw(q); }, 1); }, { x, y: y + 500, z: 11, scale: S, hitW: 120, hitH: 260, hitY: -140, tag: 'figur' }); nd.onDown = () => { d.react('wave', 1); sfx.giggle(); }; void p.tween(nd, { y }, 0.5, ease.back, i * 0.1); return nd; });
  const skilte = steder.map((s, i) => { const nd = p.add((g) => { clay(g, circle(0, 0, 72), '#fffaf0', -72, 72, 7); g.save(); g.clip(circle(0, 0, 61)); sprite(g, 'toj-skilt' + s.id, 126, 126, (c) => { c.scale(0.2, 0.2); c.translate(-SW / 2, -580); s.bag(c); s.vis?.(c, 1); }); g.restore(); }, { x: x0 + bred * (i + 0.5), y: Math.max(p.h - Math.min(p.h, 860) + 176, y - 330 * S - 78), z: 9, scale: 0, hitW: 130, hitH: 130, tag: 'skilt' }); nd.onDown = () => { sfx.tap(); void p.ask(s.intro); }; void p.tween(nd, { scale: 1 }, 0.4, ease.back, 0.3 + i * 0.1); return nd; });
  const kort = shuffle(steder.flatMap((s, i) => { const nej = steder.filter((o) => o !== s); return shuffle(rigtige(s.id, 6).filter((t) => nej.every((o) => forkerte(o.id, 99, false).includes(t)))).slice(0, hver).map((t) => ({ id: t.id, i })); })), { p: pl, s } = p.hylder(kort.length), st = new Map<Node, { id: string; i: number }>(); void p.ask('toj.sorter');
  const maalene: Target[] = nodes.map((nd) => ({ x: nd.x, y: y - 150 * S, r: bred * 0.55, node: nd }));
  await new Promise<void>((klar) => {
    let k = 0; kort.forEach((q, j) => { const nd = p.stykke(q.id, pl[j], s, 'sort:' + q.i, j); st.set(nd, q); nd.drag = { home: { ...pl[j], scale: s }, targets: () => maalene, accepts: (t) => t === maalene[q.i], onPick: () => p.navn(q.id), onReject: () => { p.wrong('toj.sorter2'); }, onAccept: async () => { st.delete(nd); await p.tagPaa(nd, q.id, folk[q.i], nodes[q.i]); p.right(nodes[q.i].x, y - 160 * S, '#ffd75e', Math.min(7, k++)); if (!st.size) klar(); } }; });
    const en = () => [...st].find(([nd]) => nd.scale > s * 0.95); p.visHint(() => { const e = en(); return e ? { from: e[0], to: maalene[e[1].i] } : null; }); p.robot = () => { const e = en(); if (!e) return null; const a = { x: e[0].x, y: e[0].y }, g = maalene[e[1].i], o = maalene[(e[1].i + 1) % n]; return { drag: [a, { x: g.x, y: g.y }], wrong: { drag: [a, { x: o.x, y: o.y }] } }; };
  });
  p.robot = null; p.visHint(null); await p.cheer(); for (const q of skilte) void p.tween(q, { scale: 0 }, 0.3, ease.in).then(() => { q.dead = true; }); const i = Math.floor(Math.random() * n); p.d = folk[i]; F.x = nodes[i].x; F.y = y; F.scale = S; F.alpha = 1; for (const [j, nd] of nodes.entries()) { if (j === i) { nd.dead = true; continue; } folk[j].react('wave', 2); void p.tween(nd, { x: nd.x < p.w * 0.4 ? -260 : nd.x, y: p.h + 620 }, 0.6, ease.in).then(() => { nd.dead = true; }); } p.flere = []; await p.ud(steder[i]);
}

// ---- Karneval ----
/** Frit valg til sidst: alt kan kombineres, spejlet viser det, og figuren reagerer på de skøreste blandinger. */
export async function karneval(p: Toj) {
  const alt = karnevalstoej(), { p: pl, s } = p.hylder(9), D = p.dr, F = p.fig, hylde: (Node | null)[] = pl.map(() => null), g0 = p.d; p.sted = null; g0.paa = {}; g0.tunge = 0; let frem = false, paa = 0, lo = -9; F.enabled = true; F.alpha = 1;
  const spejl = p.add((g) => { g.save(); g.translate(D.x + D.w / 2, D.y + D.h / 2); g.beginPath(); g.roundRect(-D.w / 2, -D.h / 2, D.w, D.h, [D.w / 2, D.w / 2, 0, 0]); g.clip(); sprite(g, 'toj-spejl' + (D.h | 0), D.w + 4, D.h + 4, (q) => { const l = q.createLinearGradient(-D.w / 2, -D.h / 2, D.w / 2, D.h / 2); l.addColorStop(0, '#e6f6ff'); l.addColorStop(0.5, '#c4e2f4'); l.addColorStop(1, '#dff0fb'); q.fillStyle = l; q.fillRect(-D.w / 2, -D.h / 2, D.w, D.h); fill(q, box(-D.w / 2, D.h / 2 - 70, D.w, 72, 0), '#d9b48c'); }); g.save(); g.translate(0, D.h / 2 - 34); g.scale(-0.98, 0.98); g.translate(0, -170); live(g, 'toj-fig', 430, 490, (q) => { q.translate(0, 170); p.d.draw(q); }, 1.3); g.restore(); g.globalAlpha *= 0.4; line(g, '#ffffff', 16, (q) => { q.moveTo(-D.w / 2 + 10, 40); q.lineTo(60, -D.h / 2 + 20); }); line(g, '#ffffff', 7, (q) => { q.moveTo(-D.w / 2 + 10, 84); q.lineTo(100, -D.h / 2 + 24); }); g.restore(); }, { x: 0, y: 0, z: 1.5 }), felt = p.add(() => {}, { x: D.x + D.w / 2, y: D.y + D.h / 2 + 40, z: 2, hitW: D.w, hitH: D.h - 90, tag: 'spejl' });
  felt.onDown = () => { p.d.tunge = 1.1; [sfx.prut, sfx.giggle, sfx.burp][paa % 3](); }; void p.ask('toj.karneval');
  const t: Target = { x: F.x, y: F.y - 150 * F.scale, r: 210, node: F };
  const laeg = (i: number) => { const id = alt.shift(); if (!id) return; const n = p.stykke(id, pl[i], s, 'karneval:' + id, i % 3); hylde[i] = n; n.drag = { home: { ...pl[i], scale: s }, targets: () => [t], accepts: () => true, onPick: () => p.navn(id), onAccept: async () => { hylde[i] = null; const gl = p.d.paa[toej(id).plads]; await p.tagPaa(n, id); if (gl) { alt.push(gl); flyv(gl); } sfx.snap(); sfx.count(1 + (paa++ % 5)); fx.sparkle(F.x + maal(id).x * F.scale, F.y + maal(id).y * F.scale, toej(id).c, 14, 280); laeg(i); reager(); } }; };
  const flyv = (id: string) => { const m = maal(id), n = p.add((g) => tegnToej(g, id, 1), { x: F.x + m.x * F.scale, y: F.y + m.y * F.scale, z: 18, scale: F.scale / forstoer(id) }); void p.tween(n, { x: p.sk.x + p.sk.w / 2, y: p.sk.y - 90, scale: 0.4, rot: 3 }, 0.5, ease.in).then(() => { n.dead = true; }); };
  const reager = () => { const v = p.d.paa, ids = Object.values(v) as string[], steder = new Set(ids.map((k) => toej(k).til[0] ?? k)).size; p.d.react('cheer', 1); if (v.liv === 'badering' && v.hoved === 'ridderhjelm') { fund(p, 'toj.skoert', F.x, F.y - 300); snak('toj.skoert'); lo = p.t; } else if (steder >= 4 && p.t - lo > 9) { lo = p.t; sfx.giggle(); p.d.tunge = 1.2; snak('toj.skoert'); for (let k = 0; k < 3; k++) void p.wait(k * 0.25).then(() => fx.hearts(F.x + rand(120, -120), F.y - 420, 3)); } else if (v.hoved === 'paryk' || v.oejne === 'roednaese') sfx.toot(); else if (v.ryg === 'fevinger') sfx.magic(); else if (v.krop === 'dinodragt') sfx.burp(); else if (v.krop === 'robotdragt') sfx.count(5); };
  // Tryk på figuren: det stykke tøj, hun rammer, ryger af igen
  const slip = trykbar(p, () => { const k = ramt(p.d, ...paaKroppen(p)), id = k && p.d.paa[k]; if (!k || !id) { sfx.giggle(); p.d.react('wave', 1); return; } p.d.af(k); sfx.pop(); alt.push(id); flyv(id); });
  pl.forEach((_, i) => laeg(i)); const byt = p.button('again', PAL.purple, p.sk.x + p.sk.w / 2, p.h - 66, () => { sfx.slide(); hylde.forEach((n, i) => { if (!n?.enabled) return; n.enabled = false; hylde[i] = null; void p.tween(n, { scale: 0, rot: 1 }, 0.22, ease.in).then(() => { n.dead = true; }); void p.wait(0.2 + (i % 3) * 0.05).then(() => laeg(i)); }); if (alt.length < 12) alt.push(...karnevalstoej().filter((k) => !alt.includes(k) && !Object.values(p.d.paa).includes(k))); }, 0.95), ok = p.button('check', PAL.green, F.x + 168, p.h - 62, () => { frem = true; }, 0.95); for (const b of [byt, ok]) { const q = b.scale; b.scale = 0; b.z = 60; void p.tween(b, { scale: q }, 0.4, ease.back, 0.5); }
  p.robot = () => { const i = hylde.findIndex((n) => n?.enabled && n.scale > s * 0.95); if (paa >= 3) return { tap: { x: ok.x, y: ok.y } }; return i < 0 ? null : { drag: [{ x: hylde[i]!.x, y: hylde[i]!.y }, { x: t.x, y: t.y }] }; }; p.idle = 0; const t0 = p.t;
  while (!frem) { await p.wait(0.2); if ((p.idle > 16 && p.t - t0 > 22) || p.t - t0 > 240) break; }
  p.robot = null; p.visHint(null); byt.dead = ok.dead = true; slip(); for (const n of hylde) if (n) { n.enabled = false; void p.tween(n, { scale: 0 }, 0.25, ease.in).then(() => { n.dead = true; }); }
  // Optog: en lille dans for spejlet
  sfx.toot(); fx.confetti(p.w, 90); p.d.react('cheer', 3); for (let i = 0; i < 4; i++) { sfx.count(1 + (i % 5)); await p.tween(F, { x: t.x + (i % 2 ? -46 : 46), rot: i % 2 ? -0.08 : 0.08 }, 0.3, ease.inOut); } await p.tween(F, { x: t.x, rot: 0 }, 0.3, ease.inOut); felt.dead = true; spejl.dead = true;
}

export const TYPER: Record<Slags, { fra: number; spil: (p: Toj) => Promise<void> }> = { passer: { fra: 1, spil: passer }, moenster: { fra: 1, spil: moensteropgave }, billede: { fra: 1, spil: billede }, makker: { fra: 1, spil: makker }, ikke: { fra: 2, spil: ikke }, husk: { fra: 2, spil: husk }, sorter: { fra: 2, spil: sorter }, raekke: { fra: 3, spil: raekke } };
